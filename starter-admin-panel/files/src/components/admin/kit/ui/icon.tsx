import type { IconName } from '../admin-types';

/** The kit's own icons: strokes on a 16 px grid, drawn for this kit. `d` holds one or more open or closed paths. */
const PATHS: Record<IconName, string> = {
  alert: 'M8 2.5 14.5 13.5H1.5ZM8 6.5v3.2M8 11.6v.1',
  archive: 'M2 3h12v3H2ZM3 6v7h10V6M6.5 8.8h3',
  'arrow-down': 'M8 3v10M4 9l4 4 4-4',
  'arrow-left': 'M13 8H3M7 4 3 8l4 4',
  'arrow-right': 'M3 8h10M9 4l4 4-4 4',
  'arrow-up': 'M8 13V3M4 7l4-4 4 4',
  bell: 'M4 11V7a4 4 0 0 1 8 0v4l1.2 1.2H2.8ZM6.8 14h2.4',
  board: 'M2.5 2.5h3v11h-3ZM6.5 2.5h3v7h-3ZM10.5 2.5h3v9h-3Z',
  box: 'M8 1.8 13.7 5v6L8 14.2 2.3 11V5ZM2.3 5 8 8.2 13.7 5M8 8.2v6',
  calendar: 'M2.5 3.5h11v10h-11ZM2.5 6.8h11M5.5 2v2.5M10.5 2v2.5',
  chart: 'M2.5 2.5v11h11M5.5 11V8M8.5 11V5M11.5 11V7',
  check: 'M3 8.5 6.5 12 13 4.5',
  'chevron-down': 'M4 6l4 4 4-4',
  'chevron-right': 'M6 4l4 4-4 4',
  clock: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM8 4.8V8l2.3 1.5',
  close: 'M4 4l8 8M12 4l-8 8',
  copy: 'M5.5 5.5h8v8h-8ZM10.5 5.5v-3h-8v8h3',
  'credit-card': 'M1.8 3.5h12.4v9H1.8ZM1.8 6.5h12.4M4.5 10h2.5',
  download: 'M8 2.5v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11',
  edit: 'M10.8 2.7 13.3 5.2 5.5 13H3v-2.5ZM9.2 4.3l2.5 2.5',
  external: 'M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4',
  eye: 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8ZM8 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z',
  file: 'M3.5 1.8h6l3 3v9.4h-9ZM9.5 1.8v3h3',
  filter: 'M2 3.5h12M4.5 8h7M6.8 12.5h2.4',
  flag: 'M3.5 14V2.5h9l-2 3 2 3h-9',
  globe: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM2 8h12M8 2c2.2 2 2.8 4 2.8 6S10.2 12 8 14C5.8 12 5.2 10 5.2 8S5.8 4 8 2Z',
  grid: 'M2.5 2.5h4.5v4.5h-4.5ZM9 2.5h4.5v4.5H9ZM2.5 9h4.5v4.5h-4.5ZM9 9h4.5v4.5H9Z',
  home: 'M2.5 7 8 2.3 13.5 7v6.5h-4v-4h-3v4h-4Z',
  inbox: 'M2 9.5 4 3h8l2 6.5v4H2ZM2 9.5h3.5l1 1.8h3l1-1.8H14',
  key: 'M5 6.8a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM7.2 7.7 13 2M10.8 4.2l2 2',
  layers: 'M8 2 14 5.2 8 8.4 2 5.2ZM2.5 8.3 8 11.2l5.5-2.9M2.5 11.1 8 14l5.5-2.9',
  list: 'M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.1M2.5 8h.1M2.5 12h.1',
  lock: 'M3.5 7h9v6.5h-9ZM5.5 7V5a2.5 2.5 0 0 1 5 0v2',
  'log-out': 'M6.5 2.5h-4v11h4M6 8h8M11 5l3 3-3 3',
  mail: 'M2 3.5h12v9H2ZM2 4l6 5 6-5',
  menu: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11',
  minus: 'M3.5 8h9',
  moon: 'M13.2 9.6A5.7 5.7 0 0 1 6.4 2.8 5.7 5.7 0 1 0 13.2 9.6Z',
  more: 'M3.5 8h.1M8 8h.1M12.5 8h.1',
  phone: 'M3 2.5h3l1 3-1.6 1.2a8 8 0 0 0 3.9 3.9L10.5 9l3 1v3a.8.8 0 0 1-.8.8A10.5 10.5 0 0 1 2.2 3.3.8.8 0 0 1 3 2.5Z',
  plus: 'M8 3v10M3 8h10',
  receipt: 'M3.5 1.8h9v12.4l-1.8-1.2-1.4 1.2L8 13l-1.3 1.2L5.3 13l-1.8 1.2ZM6 5.3h4M6 8.2h4',
  refresh: 'M13 3v3.5H9.5M13 6.5A5.5 5.5 0 1 0 13.5 9',
  search: 'M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM10.3 10.3 14 14',
  send: 'M14 2 1.8 6.8 7 9l2.2 5.2ZM7 9l7-7',
  settings: 'M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6M10 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM6 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  shield: 'M8 1.8 13 3.8V8c0 3-2 5-5 6.2C5 13 3 11 3 8V3.8ZM5.8 8l1.6 1.6 2.9-3',
  sort: 'M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5',
  star: 'M8 2l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 11.4l-3.7 2.1.8-4.2L2 6.4l4.2-.5Z',
  sun: 'M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM8 1.5v1.2M8 13.3v1.2M1.5 8h1.2M13.3 8h1.2M3.4 3.4l.9.9M11.7 11.7l.9.9M12.6 3.4l-.9.9M4.3 11.7l-.9.9',
  tag: 'M2.5 2.5H8l5.8 5.8-5.5 5.5L2.5 8ZM5.5 5.5h.1',
  trash: 'M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.6 6.8v4M9.4 6.8v4',
  trend: 'M2 12l4-4.5 3 2.5 5-6M10.5 4H14v3.5',
  truck: 'M1.5 3.5h8v7h-8ZM9.5 6h2.8L14.5 8.5v2h-5M4.5 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM11.5 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  undo: 'M5.5 3 2.5 6l3 3M2.5 6H9.5a4 4 0 0 1 0 8H6',
  upload: 'M8 10.5v-8M4.5 6 8 2.5 11.5 6M2.5 13.5h11',
  user: 'M8 2.5a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM2.8 13.8a5.3 5.3 0 0 1 10.4 0',
  users: 'M6 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM1.5 13.5a4.6 4.6 0 0 1 9 0M10.5 3.2a2.4 2.4 0 0 1 0 4.6M12 10a4.5 4.5 0 0 1 2.5 3.5',
  zap: 'M9 1.8 3 9h4l-1 5.2L13 7H8.5Z',
};

/** Always decorative: the word beside it, or the control's label, says what it is. */
export function Icon({ name, size = 16, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={size <= 12 ? 1.75 : 1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
