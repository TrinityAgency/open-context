'use client';

import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import type { IconName } from '../admin-types';
import type { Command, Hit } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Layer } from '../ui/layer';
import { Key } from '../ui/primitives';
import type { Choice } from './choices';
import { rank } from './rank';
import { recentPages } from './recent';
import { fill } from './text';

/** Records are asked for from here on. */
const LETTERS = 2;
const PAUSE = 150;

type Line = { id: string; title: string; icon: IconName; note?: string; marks?: ReadonlySet<number>; act(): void };
type Group = { title: string; lines: Line[] };

/** The letters that matched, heavier than the rest. */
function Marked({ text, marks }: { text: string; marks?: ReadonlySet<number> }) {
  if (!marks || marks.size === 0) return text;
  const parts: { text: string; on: boolean }[] = [];
  text.split('').forEach((letter, index) => {
    const on = marks.has(index);
    const open = parts.at(-1);
    if (open && open.on === on) open.text += letter;
    else parts.push({ text: letter, on });
  });
  return parts.map((part, index) => (part.on ? <mark key={index} className="bg-transparent font-semibold text-adm-ink">{part.text}</mark> : <Fragment key={index}>{part.text}</Fragment>));
}

type Found = { words: string; hits: readonly Hit[]; failed: boolean };

/** Everything in one line of typing: pages, actions, and the records of every module this person may read. */
export function Palette({ choices, onClose }: { /** Commands of the shell itself: theme, rows, navigation. */ choices: readonly Choice[]; onClose(): void }) {
  const acts = useAdmin();
  const { frame, labels } = acts;
  const desk = useActionDesk();
  const id = useId();
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(0);
  const [found, setFound] = useState<Found>({ words: '', hits: [], failed: false });
  const wait = useRef<number | undefined>(undefined);
  /** The words asked for last; an answer to any other comes too late and is dropped. */
  const asked = useRef('');
  const list = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      window.clearTimeout(wait.current);
      asked.current = '';
    },
    [],
  );

  const words = typed.trim();
  const searching = words.length >= LETTERS && found.words !== words;

  const groups = useMemo<Group[]>(() => {
    const leave = (then: () => void) => () => {
      // Closed first: the focus is back in the page before the next layer opens or the page changes.
      onClose();
      then();
    };
    const open = (href: string) => leave(() => acts.go(href));
    // "Calendar" alone does not say whose: a module's further page carries the module's name.
    const owners = new Map(frame.nav.flatMap((group) => group.items.flatMap((item) => (item.children ?? []).map((page) => [page.href, item.title] as const))));
    const commandLine = (command: Command): Line => ({
      id: command.id,
      title: command.title,
      note: 'href' in command ? owners.get(command.href) : undefined,
      icon: command.icon,
      act: 'href' in command ? open(command.href) : leave(() => desk.start(command.run)),
    });
    const choiceLine = (choice: Choice): Line => ({ id: choice.id, title: choice.title, icon: choice.icon, act: leave(choice.choose) });

    if (words === '') {
      const here = acts.address.path;
      const recent = recentPages(frame.base, frame.user.id).filter((page) => page.href !== here).slice(0, 5);
      const out: Group[] = recent.length > 0 ? [{ title: labels.paletteRecent, lines: recent.map((page) => ({ id: `recent:${page.href}`, title: page.title, note: page.note, icon: page.icon, act: open(page.href) })) }] : [];
      for (const command of frame.commands) {
        // Once is enough: what stands under "Recent" is not listed again.
        if ('href' in command && recent.some((page) => page.href === command.href)) continue;
        const group = out.find(({ title }) => title === command.group);
        if (group) group.lines.push(commandLine(command));
        else out.push({ title: command.group, lines: [commandLine(command)] });
      }
      return out;
    }

    type Scored = { title: string; best: number; lines: (Line & { score: number })[] };
    const add = (groups: Scored[], title: string, line: Line & { score: number }) => {
      const group = groups.find((g) => g.title === title);
      if (!group) groups.push({ title, best: line.score, lines: [line] });
      else {
        group.lines.push(line);
        group.best = Math.max(group.best, line.score);
      }
    };
    const inOrder = (groups: Scored[], most: number): Group[] =>
      groups.sort((a, b) => b.best - a.best).map(({ title, lines }) => ({ title, lines: lines.sort((a, b) => b.score - a.score).slice(0, most) }));

    const known: Scored[] = [];
    const offer = (title: string, line: Line, also: string) => {
      const match = rank(words, line.title, also);
      if (match) add(known, title, { ...line, ...match });
    };
    for (const command of frame.commands) offer(command.group, commandLine(command), `${command.words ?? ''} ${command.group}`);
    for (const choice of choices) offer(labels.paletteLook, choiceLine(choice), choice.words);

    const records: Scored[] = [];
    const titles = new Map(frame.nav.flatMap((group) => group.items.map((item) => [item.id, item.title] as const)));
    for (const hit of found.hits) {
      // A source also looks where nothing is shown (the owner of a deal), so a hit may match in nothing one can see:
      // it stays, at the end.
      const match = rank(words, hit.title, hit.note);
      // While the next answer is on its way the last one stays, as far as it still fits: the list does not flicker.
      if (!match && searching) continue;
      add(records, titles.get(hit.module) ?? hit.module, { id: `hit:${hit.href}`, title: hit.title, note: hit.note, icon: hit.icon, act: open(hit.href), marks: match?.marks, score: match?.score ?? 0 });
    }
    return [...inOrder(known, 6), ...inOrder(records, 20)];
  }, [words, frame, acts, desk, choices, found, searching, labels, onClose]);

  const lines = groups.flatMap((group) => group.lines);
  const current = Math.min(active, lines.length - 1);
  const optionId = (index: number) => `${id}o${index}`;

  const type = (text: string) => {
    setTyped(text);
    setActive(0);
    window.clearTimeout(wait.current);
    const next = text.trim();
    asked.current = next;
    if (next.length < LETTERS) {
      setFound({ words: '', hits: [], failed: false });
      return;
    }
    wait.current = window.setTimeout(() => {
      const answer = (hits: readonly Hit[], failed: boolean) => {
        if (asked.current === next) setFound({ words: next, hits, failed });
      };
      acts.search(next).then((hits) => answer(hits, false), () => answer([], true));
    }, PAUSE);
  };

  const moveTo = (index: number) => {
    if (lines.length === 0) return;
    const next = (index + lines.length) % lines.length;
    setActive(next);
    // The first line brings its group's head into sight with it.
    if (next === 0) list.current?.scrollTo({ top: 0 });
    else document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter that ends an input method's word is not ours.
    if (event.nativeEvent.isComposing) return;
    const to = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: lines.length - 1, PageDown: Math.min(current + 8, lines.length - 1), PageUp: Math.max(current - 8, 0) }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      moveTo(to);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      lines[current]?.act();
    }
  };

  const nothing = words !== '' && lines.length === 0 && !searching;
  const status = searching ? labels.paletteSearching : nothing ? fill(labels.paletteNone, { name: words }) : words === '' ? '' : lines.length === 1 ? labels.paletteCountOne : fill(labels.paletteCountMany, { count: lines.length });

  return (
    <Layer place="top" label={labels.paletteTitle} onLeave={onClose}>
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex h-12 shrink-0 items-center gap-2.5 border-b px-4 pointer-coarse:h-14">
          <Icon name="search" className="text-adm-muted" />
          <input
            data-autofocus=""
            role="combobox"
            aria-label={labels.paletteTitle}
            aria-expanded={lines.length > 0}
            aria-controls={`${id}l`}
            aria-autocomplete="list"
            aria-activedescendant={lines.length > 0 ? optionId(current) : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={labels.palettePlaceholder}
            value={typed}
            onChange={(event) => type(event.target.value)}
            onKeyDown={onKeyDown}
            className="h-full min-w-0 flex-1 text-[15px] text-adm-ink outline-none placeholder:text-adm-muted pointer-coarse:text-[16px]"
          />
          <button type="button" onClick={onClose} className="relative inline-flex items-center justify-center rounded-[3px] pointer-coarse:size-10">
            <span className="adm-sr">{labels.shellClose}</span>
            <span aria-hidden="true" className="pointer-coarse:hidden"><Key>{labels.paletteKeyEscape}</Key></span>
            <Icon name="close" className="hidden text-adm-muted pointer-coarse:block" />
          </button>
        </div>
        <div ref={list} role="listbox" id={`${id}l`} aria-label={labels.paletteResults} className="adm-scroll min-h-0">
          {groups.map((group, g) => (
            <div key={`${group.title}${g}`} role="group" aria-labelledby={`${id}g${g}`} className={`p-1.5 ${g > 0 ? 'border-t' : ''}`}>
              <div id={`${id}g${g}`} role="presentation" className="adm-label px-2.5 pt-1.5 pb-1">{group.title}</div>
              {group.lines.map((line) => {
                const own = lines.indexOf(line);
                const on = own === current;
                return (
                  <div
                    key={line.id}
                    id={optionId(own)}
                    role="option"
                    aria-selected={on}
                    // Moving the mouse chooses; a list that scrolls under a still mouse does not.
                    onPointerMove={() => {
                      if (!on) setActive(own);
                    }}
                    onClick={line.act}
                    className={`flex h-9 cursor-pointer items-center gap-3 rounded-[calc(var(--adm-radius)*0.75)] px-2.5 text-[13px] pointer-coarse:h-11 ${on ? 'bg-adm-sunk text-adm-ink' : 'text-adm-body'}`}
                  >
                    <Icon name={line.icon} className={on ? 'text-adm-ink' : 'text-adm-muted'} />
                    <span className="min-w-0 flex-1 truncate"><Marked text={line.title} marks={line.marks} /></span>
                    {line.note ? <span className="max-w-[45%] truncate text-[12px] text-adm-muted">{line.note}</span> : null}
                    {on ? <Icon name="arrow-right" size={14} className="text-adm-muted" /> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {nothing ? (
          <div className="px-4 py-8">
            <p className="text-[14px] font-semibold text-adm-ink [overflow-wrap:anywhere]">{fill(labels.paletteNone, { name: words })}</p>
            <p className="mt-1 text-adm-muted">{labels.paletteNoneText}</p>
          </div>
        ) : null}
        {found.failed && words !== '' ? <p className="border-t px-4 py-3 text-[12px] text-adm-muted">{labels.paletteFailed}</p> : null}
        <p role="status" className="adm-sr">{status}</p>
        {/* For the eye; the line above is read out. A phone has no keys to name, so there it goes when it says nothing. */}
        <div aria-hidden="true" className={`flex h-9 shrink-0 items-center justify-between gap-4 border-t bg-adm-alt px-4 text-[12px] text-adm-muted ${status === '' || nothing ? 'max-sm:hidden' : ''}`}>
          <span className="truncate">{nothing ? '' : status}</span>
          <span className="hidden shrink-0 items-center gap-3 sm:flex">
            <Hint keys={['↑', '↓']}>{labels.paletteKeyMove}</Hint>
            <Hint keys={['↵']}>{labels.paletteKeyOpen}</Hint>
          </span>
        </div>
      </div>
    </Layer>
  );
}

function Hint({ keys, children }: { keys: readonly string[]; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key) => <Key key={key}>{key}</Key>)}
      <span className="ml-0.5">{children}</span>
    </span>
  );
}
