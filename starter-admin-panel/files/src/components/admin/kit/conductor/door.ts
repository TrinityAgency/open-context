import { staleRecord, type ActionResult, type Row, type Tone, type TrailEntry, type Value } from '../admin-types';
import { parseHref, segmentsInside } from './address';
import type { ActionCall } from './conduct';
import { routeAt, type House, type Installed, type Step, type Visit } from './house';
import { checkInput } from './input';
import { insideHref, meets, titleOf } from './links';
import { keysFor } from './shown';
import { entryId } from './trail';

const MOST_ROWS = 500;
const MOST_NAMES = 5;

const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The call comes from a browser, so its type is a promise nobody kept yet. */
function isCall(call: unknown): call is ActionCall {
  if (!isPlain(call)) return false;
  const { module, action, ids, input, expect } = call;
  return typeof module === 'string' && typeof action === 'string'
    && Array.isArray(ids) && ids.every((id) => typeof id === 'string')
    && isPlain(input) && (expect === undefined || isPlain(expect));
}

const refuse = (message: string, fields?: Readonly<Record<string, string>>): ActionResult => ({ ok: false, message, ...(fields && { fields }) });

/** One value, whatever it is made of. A field that is not there is an empty one. */
const same = (a: Value | undefined, b: Value | undefined): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The one way to change anything: the module is the user's to read, the permission is granted, the rows are read fresh,
 * still allow it and still look as they did, the input is valid. Then it runs, and one line goes to the trail. Whoever is
 * refused learns no more than they could see before.
 */
export async function runAction(house: House, visit: Visit, call: ActionCall): Promise<ActionResult> {
  const { labels } = house;
  const installed = isCall(call) ? visit.find(call.module) : undefined;
  const step = installed?.steps.get(call.action);
  if (!installed || !step) return refuse(labels.notAvailable);
  const { module } = installed;
  const { action, form } = step;
  // The save of a page is part of it: where the page is not there for this user, neither is its save.
  if (form && !visit.opens(form)) return refuse(labels.notAvailable);
  if (!visit.can(action.access)) return refuse(labels.notAllowed);

  const ids = [...new Set(call.ids)];
  if (action.on === 'module' ? ids.length > 0 : ids.length > MOST_ROWS) return refuse(labels.notAvailable);
  if (action.on !== 'module' && ids.length === 0) return refuse(labels.pickRecords);
  if (action.on === 'row' && ids.length > 1) return refuse(labels.pickOne);

  // Only what stands on a page of theirs: the answer to any other question would tell a value they may not see.
  const expected = Object.entries(call.expect ?? {});
  const seen = keysFor(visit, installed);
  if (!expected.every(([key]) => seen.has(key))) return refuse(labels.notAvailable);

  const turn = action.on === 'module' ? [module.id] : ids.map((id) => `${module.id}/${id}`);
  return house.inTurn(turn, async () => {
    const unread = (what: string, error: unknown): ActionResult => {
      console.error(`[admin] ${module.id}: ${what} for "${action.id}" could not be read`, error);
      return refuse(labels.actionFailed);
    };
    let rows: Row[];
    try {
      rows = (await Promise.all(ids.map((id) => module.resource?.source.get(id) ?? null))).filter((row) => row !== null);
    } catch (error) {
      return unread('the records', error);
    }
    if (rows.length !== ids.length) return refuse(labels.gone);
    if (!rows.every((row) => meets(step, row) && expected.every(([key, value]) => same(row[key], value)))) return refuse(labels.changed);

    let stored: Awaited<ReturnType<typeof storedValues>>;
    try {
      stored = await storedValues(visit, step, rows);
    } catch (error) {
      return unread('the stored values', error);
    }
    const { values, problems } = checkInput(step.fields, call.input, { ...house, now: visit.ctx.now }, stored);
    if (Object.keys(problems).length > 0) return refuse(labels.checkFields, problems);
    if (stored && step.fields.length > 0 && Object.keys(values).length === 0) return refuse(labels.nothingChanged);
    return carryOut(house, visit, installed, step, rows, values);
  });
}

/** What the action's form started from, or undefined when it started empty. Of several rows, only what all of them have. */
async function storedValues({ ctx }: Visit, { action, form, fields }: Step, rows: readonly Row[]): Promise<Readonly<Record<string, Value>> | undefined> {
  if (form) return form.load(ctx);
  if (!action.prefill) return undefined;
  const has = (row: Row, key: string): boolean => ![undefined, null, ''].includes(row[key] as string | null | undefined);
  return Object.fromEntries(fields.filter(({ key }) => rows.length > 0 && rows.every((row) => has(row, key))).map(({ key }) => [key, rows[0]?.[key] ?? null]));
}

async function carryOut(house: House, visit: Visit, installed: Installed, { action }: Step, rows: readonly Row[], input: Readonly<Record<string, Value>>): Promise<ActionResult> {
  // Written down as text: a source in memory may hand out the very rows it changes later.
  const before = rows.map((row) => JSON.stringify(row));
  let result: ActionResult;
  try {
    result = await action.run({ ...visit.ctx, rows, input });
  } catch (error) {
    return endHalfway(house, visit, installed, { action, rows, before, error });
  }
  // A refusal comes before the first write (admin-types.ts, ActionResult), so there is nothing to look after.
  if (!result.ok) return refuse(result.message, result.fields);

  const note = await writeLine(house, visit, installed, action, await targetsOf(installed, rows, result.href), result.summary, action.tone === 'danger' ? 'bad' : 'neutral');
  const href = insideHref(visit, installed, result.href);
  return { ok: true, summary: result.summary + note, ...(href !== undefined && { href }) };
}

type Halfway = { action: Step['action']; rows: readonly Row[]; before: readonly string[]; error: unknown };

/**
 * It threw, which does not mean that nothing happened: of five orders two may be shipped. So the rows are read again, and
 * what reads differently now gets its line in the trail and its names in the answer. The line says no more than that: in
 * the same moment somebody else may have changed a record too, and nobody here can tell.
 */
async function endHalfway(house: House, visit: Visit, installed: Installed, { action, rows, before, error }: Halfway): Promise<ActionResult> {
  const { labels } = house;
  const { module } = installed;
  // By its name: every module brings its own copy of `staleRecord`.
  const stale = isPlain(error) && error.name === 'StaleRecord' ? error : null;
  // That record is not ours: somebody else changed it, and that is why it stopped.
  const theirs = stale && (rows.find((row) => staleRecord(row.id).message === stale.message) ?? (rows.length === 1 ? rows[0] : null));
  if (!stale) console.error(`[admin] ${module.id}: the action "${action.id}" failed`, error);

  let changed: Row[] | null = [];
  try {
    const now = await Promise.all(rows.map((row) => module.resource?.source.get(row.id) ?? null));
    changed = rows.filter((row, i) => row !== theirs && JSON.stringify(now[i]) !== before[i]);
  } catch (again) {
    console.error(`[admin] ${module.id}: the records of "${action.id}" could not be read again`, again);
    changed = null;
  }

  if (changed && changed.length > 0) {
    const names = changed.slice(0, MOST_NAMES).map((row) => titleOf(installed, row)).join(', ');
    const summary = labels.stopped.replace('{names}', changed.length > MOST_NAMES ? `${names} (+${changed.length - MOST_NAMES})` : names);
    const note = await writeLine(house, visit, installed, action, changed.map((row) => ({ id: row.id, title: titleOf(installed, row) })), summary, 'warn');
    return refuse(`${summary} ${labels.lookAgain}${note}`);
  }
  if (stale) return refuse(labels.changed);
  if (changed && rows.length > 0) return refuse(labels.actionFailed);
  // Without a record to look at, or with none that can be read, nobody knows how far it got. The trail says that too.
  const targets = rows.map((row) => ({ id: row.id, title: titleOf(installed, row) }));
  return refuse(labels.outcomeUnknown + (await writeLine(house, visit, installed, action, targets, labels.stoppedUnknown, 'warn')));
}

/** Puts one line into the trail. When that fails, answers with a note for the person: what is done stays done. */
async function writeLine(house: House, visit: Visit, { module }: Installed, action: Step['action'], targets: TrailEntry['targets'], summary: string, tone: Tone): Promise<string> {
  const { user, ctx } = visit;
  try {
    await house.trail.add({
      id: entryId(), at: ctx.now, userId: user.id, userName: user.name,
      module: module.id, moduleTitle: module.title, action: action.id, actionLabel: action.label,
      targets, summary, tone,
    });
    return '';
  } catch (error) {
    console.error(`[admin] ${module.id}: "${action.id}" ran, but the audit trail could not be written`, error);
    return ` ${house.labels.notRecorded}`;
  }
}

/** The records an entry is about: the rows it ran on, or the record a module action has just made and points to. */
async function targetsOf(installed: Installed, rows: readonly Row[], href: string | undefined): Promise<TrailEntry['targets']> {
  if (rows.length > 0) return rows.map((row) => ({ id: row.id, title: titleOf(installed, row) }));
  const hit = href ? routeAt(installed, segmentsInside('', parseHref(href).path) ?? []) : null;
  if (hit?.route.page.view !== 'record' || !hit.params.id) return [];
  // The line must be written even when the new record cannot be read back.
  const row = await installed.module.resource?.source.get(hit.params.id).catch(() => null);
  return row ? [{ id: row.id, title: titleOf(installed, row) }] : [];
}
