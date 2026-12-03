import type { AgentDefinition, Approval } from './agents';
import type { Phase } from './hotel-types';
import { APPROVALS, agentSchema } from './schema';
import { TOOLS, forbiddenTool, usableTool } from './tools';

/** One fault and where it is: keys joined with `.`, indexes as `[n]`, e.g. `tools[3]`. */
export type Problem = { path: string; message: string };

type Segment = string | number;

function formatPath(segments: readonly Segment[]): string {
  if (segments.length === 0) return '(the agent)';
  return segments.map((s, i) => (typeof s === 'number' ? `[${s}]` : i === 0 ? s : `.${s}`)).join('');
}

/** The value at a path of the raw input, to tell a missing key from a wrong one (any zod version). */
function valueAt(input: unknown, segments: readonly Segment[]): unknown {
  let value = input;
  for (const s of segments) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<Segment, unknown>)[s];
  }
  return value;
}

/**
 * The schema's faults, in words that never repeat a value of the input: a tool by the catalogue's own id when it is
 * forbidden, and zod's message cut before any "received …" (where zod 3 repeats a refused value).
 */
function shapeProblems(
  input: unknown,
  issues: readonly { code: string; path: readonly PropertyKey[]; message: string }[],
): Problem[] {
  const problems: Problem[] = [];
  for (const issue of issues) {
    const path = issue.path.filter((s): s is Segment => typeof s === 'string' || typeof s === 'number');
    const keys = 'keys' in issue && Array.isArray(issue.keys) ? (issue.keys as string[]) : null;
    const value = valueAt(input, path);
    if (issue.code === 'unrecognized_keys' && keys) {
      for (const key of keys) problems.push({ path: formatPath([...path, key]), message: 'unknown key' });
    } else if (path.length > 0 && value === undefined) {
      problems.push({ path: formatPath(path), message: 'required' });
    } else if (path.length === 2 && path[0] === 'tools' && typeof path[1] === 'number') {
      const forbidden = forbiddenTool(value);
      const message = forbidden ? `${forbidden.id} is forbidden (${forbidden.invariant})` : 'unknown tool (not in the catalogue)';
      problems.push({ path: formatPath(path), message });
    } else {
      const text = issue.message.split(', received')[0] ?? issue.message;
      problems.push({ path: formatPath(path), message: text.charAt(0).toLowerCase() + text.slice(1) });
    }
  }
  return problems;
}

/** The rules that read across fields, over every field that has the right shape (the others are the schema's). */
function ruleProblems(input: unknown, hotel: Phase): Problem[] {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return [];
  const raw = input as Record<string, unknown>;
  const phase = raw.phase === 1 || raw.phase === 2 ? raw.phase : null;
  const approval = APPROVALS.find((a) => a === raw.approval) ?? null;
  const tools = (Array.isArray(raw.tools) ? raw.tools : []).map(usableTool);
  const problems: Problem[] = [];
  if (phase !== null) {
    tools.forEach((tool, i) => {
      if (tool && tool.phase > phase) {
        problems.push({ path: `tools[${i}]`, message: `${tool.id} is a phase ${tool.phase} tool, but the agent is phase ${phase}` });
      }
    });
    if (phase > hotel) problems.push({ path: 'phase', message: `the agent is phase ${phase}, but the hotel is in phase ${hotel}` });
  }
  if (approval !== null && approval !== 'human-before') {
    const writes = new Set(tools.flatMap((tool) => (tool?.kind === 'write' ? [tool.id] : [])));
    for (const id of writes) problems.push({ path: 'approval', message: `${id} writes, so the approval must be human-before` });
  }
  if (approval === 'human-sample' && hotel === 1) {
    problems.push({ path: 'approval', message: 'human-sample is allowed only after phase 1, and the hotel is in phase 1' });
  }
  return problems;
}

/**
 * Every fault of an agent's definition (from JSON or code), for a hotel in `options.phase`: the schema's faults
 * first (a forbidden tool names its invariant, an id in neither list is unknown), then the rules: a tool of a later
 * phase than the agent's, an agent of a later phase than the hotel's, a write without `human-before`, and
 * `human-sample` while the hotel is in phase 1. Empty when the agent may run.
 */
export function checkAgent(input: unknown, options: { phase: Phase }): Problem[] {
  const parsed = agentSchema.safeParse(input);
  const shape = parsed.success ? [] : shapeProblems(input, parsed.error.issues);
  return [...shape, ...ruleProblems(input, options.phase)];
}

/**
 * Who must approve `agent`'s call of `tool` before it runs: `none` for a read, the agent's own approval for an
 * internal tool, `human-before` for a write. `refused` for a tool outside the agent's list, a forbidden or unknown
 * tool, and a tool of a later phase than the agent's. A runtime asks this before every call and never runs a
 * refused one.
 */
export function approvalFor(agent: AgentDefinition, tool: string): Approval | 'refused' {
  const entry = TOOLS.find((t) => t.id === tool);
  if (entry === undefined || entry.kind === 'forbidden') return 'refused';
  if (!agent.tools.some((id) => id === tool)) return 'refused';
  if (entry.phase > agent.phase) return 'refused';
  if (entry.kind === 'read') return 'none';
  if (entry.kind === 'internal') return agent.approval;
  return 'human-before';
}
