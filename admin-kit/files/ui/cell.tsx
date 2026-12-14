'use client';

import { useState, type ReactNode } from 'react';

import type { Field, Row, Value } from '../admin-types';
import { Spark } from '../charts/parts';
import type { ScreenRow } from '../frame';
import type { AdminLabels } from '../labels';
import { say } from '../views/say';
import { useAdmin } from './context';
import type { Formats } from './format';
import { Icon } from './icon';
import { Initials, Tag, toneText } from './primitives';

const isEmpty = (value: Value | undefined): boolean => value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

const text = (value: Value | undefined): string => (value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value));

const optionOf = (field: Field, value: Value) => field.options?.find((option) => option.value === String(value));

export const isFigure = (field: Field): boolean => field.kind === 'number' || field.kind === 'money' || field.kind === 'percent';

/** In a line of a table the running year goes without saying; another one does not. */
const sameYear = (iso: string, now: string): boolean => iso.slice(0, 4) === now.slice(0, 4);

const fullValue = (field: Field, row: Row): number => {
  const max = typeof field.max === 'string' ? row[field.max] : field.max;
  return typeof max === 'number' && max > 0 ? max : 100;
};

/** A value in plain words, for a title, a label or a place too small for its drawing. */
export function cellText(field: Field, row: Row, format: Formats, labels: AdminLabels): string {
  const value = row[field.key];
  if (isEmpty(value) || value === undefined) return '';
  switch (field.kind) {
    case 'number': return typeof value === 'number' ? `${format.number(value)}${field.unit ? ` ${field.unit}` : ''}` : text(value);
    case 'money': return typeof value === 'number' ? format.money(value) : text(value);
    case 'percent': return typeof value === 'number' ? format.percent(value) : text(value);
    case 'date': return format.date(text(value));
    case 'datetime': return format.dateTime(text(value));
    case 'status': return optionOf(field, value)?.label ?? text(value);
    case 'boolean': return value === true ? labels.cellYes : labels.cellNo;
    case 'tags': return (Array.isArray(value) ? (value as readonly Value[]) : [value]).map((v) => optionOf(field, v)?.label ?? text(v)).join(', ');
    case 'progress': return say(labels.cellProgress, { n: format.number(Number(value)), total: format.number(fullValue(field, row)) });
    case 'trend': {
      const list = Array.isArray(value) ? (value as readonly Value[]).map(Number) : [];
      return say(labels.cellTrend, { first: format.number(list[0] ?? 0), last: format.number(list.at(-1) ?? 0) });
    }
    case 'lines': return say(labels.cellLines, { n: Array.isArray(value) ? value.length : 0 });
    default: return text(value);
  }
}

/** Only these lead anywhere; a "javascript:" in the data stays a text. */
function safeHref(kind: Field['kind'], value: string): string | null {
  if (kind === 'email') return /^[^\s@?&]+@[^\s@?&]+$/.test(value) ? `mailto:${value}` : null;
  if (kind === 'phone') {
    const digits = value.replace(/[^+\d]/g, '');
    return digits.length > 2 ? `tel:${digits}` : null;
  }
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** In running text a link is underlined; in a table, where every line has some, only under the pointer. */
const linkClass = (dense: boolean): string => `relative z-[1] text-adm-ink underline-offset-[3px] ${dense ? 'hover:underline' : 'underline decoration-adm-line-strong hover:decoration-current'}`;

/** Nothing here, said quietly and read out. */
export function Nothing() {
  const { labels } = useAdmin();
  return (
    <span className="text-adm-muted">
      <span aria-hidden="true">–</span>
      <span className="adm-sr">{labels.cellEmpty}</span>
    </span>
  );
}

/**
 * One value, drawn as its field's kind says. `dense` is the table's one-line form. `plain` draws it without any link of
 * its own, for a value that stands inside a link already.
 */
export function Cell({ field, row, dense = false, plain = false }: { field: Field; row: ScreenRow; dense?: boolean; plain?: boolean }) {
  const { Link } = useAdmin();
  if (isEmpty(row.row[field.key])) return <Nothing />;
  const href = plain ? undefined : row.links[field.key];
  const link = href ? (children: ReactNode) => <Link href={href} className={`${linkClass(dense)} ${dense ? 'min-w-0 truncate' : ''}`}>{children}</Link> : undefined;
  if (link && field.kind !== 'person') return link(<Drawn field={field} row={row.row} dense={dense} plain />);
  return <Drawn field={field} row={row.row} dense={dense} plain={plain} link={link} />;
}

function Drawn({ field, row, dense, plain, link }: { field: Field; row: Row; dense: boolean; plain: boolean; /** A person's name is the link, the initials beside it are not. */ link?: (children: ReactNode) => ReactNode }) {
  const { format, labels, frame } = useAdmin();
  const value = row[field.key];
  if (value === undefined || value === null) return null;
  const words = cellText(field, row, format, labels);
  const line = (children: ReactNode, className = '') => <span className={`${dense ? 'block truncate' : ''} ${className}`} title={dense ? words : undefined}>{children}</span>;

  switch (field.kind) {
    case 'number':
      return <span className="whitespace-nowrap">{typeof value === 'number' ? format.number(value) : words}{field.unit ? <span className="text-adm-muted"> {field.unit}</span> : null}</span>;
    case 'money':
    case 'percent':
      return <span className="whitespace-nowrap">{words}</span>;
    case 'date':
      return <time dateTime={text(value)} title={dense ? words : undefined} className="whitespace-nowrap">{dense && sameYear(text(value), frame.now) ? format.dateShort(text(value)) : words}</time>;
    case 'datetime':
      return <time dateTime={text(value)} title={`${format.date(text(value))}, ${format.time(text(value))}`} className="whitespace-nowrap">{!dense ? `${format.date(text(value))}, ${format.time(text(value))}` : sameYear(text(value), frame.now) ? words : format.date(text(value))}</time>;
    case 'status': {
      // A tone makes it a state. Without one it only says what kind of thing this is, and that is a word like any other.
      const tone = optionOf(field, value)?.tone;
      return tone ? <Tag tone={tone}>{words}</Tag> : line(words);
    }
    case 'person':
      return (
        <span className={`flex items-center gap-2 ${dense ? '' : 'min-h-5'}`} title={dense ? words : undefined}>
          <Initials name={words} />
          {link ? link(words) : <span className={dense ? 'truncate' : ''}>{words}</span>}
        </span>
      );
    case 'tags': {
      const tags = (Array.isArray(value) ? (value as readonly Value[]) : [value]).map((v) => ({ label: optionOf(field, v)?.label ?? text(v), tone: optionOf(field, v)?.tone }));
      const shown = dense ? tags.slice(0, 2) : tags;
      const rest = tags.slice(shown.length).map((tag) => tag.label).join(', ');
      return (
        <span className={`flex gap-1 ${dense ? 'min-w-0 overflow-hidden' : 'flex-wrap'}`} title={dense ? words : undefined}>
          {shown.map((tag, i) => <Tag key={i} tone={tag.tone} dot={false}>{tag.label}</Tag>)}
          {rest ? <span className="text-[12px] leading-5 text-adm-muted"><span aria-hidden="true">+{tags.length - shown.length}</span><span className="adm-sr">{say(labels.cellMore, { n: tags.length - shown.length, names: rest })}</span></span> : null}
        </span>
      );
    }
    case 'boolean':
      return <span className={`inline-flex items-center gap-1 ${value === true ? toneText.good : 'text-adm-muted'}`}><Icon name={value === true ? 'check' : 'minus'} size={14} /><span className={value === true ? 'text-adm-body' : ''}>{words}</span></span>;
    case 'progress': {
      const part = Math.min(1, Math.max(0, Number(value) / fullValue(field, row)));
      return (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span aria-hidden="true" className={`h-1.5 shrink-0 bg-adm-sunk ${dense ? 'w-12' : 'w-28'}`}><span className="block h-full" style={{ width: `${part * 100}%`, background: 'var(--adm-series-2)' }} /></span>
          {words}
        </span>
      );
    }
    case 'trend': {
      const list = Array.isArray(value) ? (value as readonly Value[]).map(Number) : [];
      return <span className="block" title={words}><Spark values={list} className={dense ? 'h-5 w-20' : 'h-8 w-40'} /><span className="adm-sr">{words}</span></span>;
    }
    case 'email':
    case 'phone':
    case 'url': {
      const href = plain ? null : safeHref(field.kind, words);
      const short = field.kind === 'url' ? words.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : words;
      if (!href) return line(short, dense ? '' : 'break-words');
      const away = field.kind === 'url';
      return (
        <a href={href} className={`${linkClass(dense)} ${dense ? 'block truncate' : 'break-words'}`} title={dense ? words : undefined} {...(away ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {short}
          {away ? <><Icon name="external" size={12} className="ml-1 inline align-[-1px] text-adm-muted" /><span className="adm-sr"> ({labels.cellNewTab})</span></> : null}
        </a>
      );
    }
    case 'code':
      return dense || plain
        ? line(words, 'font-mono text-[12px]')
        : <span className="flex min-w-0 items-center gap-1"><span className="font-mono text-[12px] break-all">{words}</span><Copy what={field.label} value={words} /></span>;
    case 'longtext':
      return dense ? line(words) : <span className="block max-w-[68ch] break-words whitespace-pre-line">{words}</span>;
    case 'lines':
      return line(words);
    default:
      return dense ? line(words) : <span className="break-words">{words}</span>;
  }
}

/** Puts an id or a key on the clipboard, and says so in its own place. */
function Copy({ what, value }: { what: string; value: string }) {
  const { labels } = useAdmin();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return; // No access to the clipboard: the text is there to be marked by hand.
    }
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  };
  const label = say(labels.cellCopy, { what });
  return (
    <button type="button" onClick={copy} aria-label={label} title={label} className="inline-flex size-6 shrink-0 items-center justify-center rounded-adm text-adm-muted hover:bg-adm-sunk hover:text-adm-ink pointer-coarse:size-10">
      <Icon name={done ? 'check' : 'copy'} size={14} />
      <span role="status" className="adm-sr">{done ? labels.cellCopied : ''}</span>
    </button>
  );
}
