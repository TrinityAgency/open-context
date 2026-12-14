'use client';

import { useEffect, useRef, useState } from 'react';

import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Key } from '../ui/primitives';
import { lettersOn } from './keys';

/** Writes what is typed into the address after a pause of 200 ms. `/` anywhere on the page leads here. */
export function SearchBox({ label, onDown }: { label: string; /** Arrow down: into the rows. */ onDown: () => void }) {
  const { address, setQuery } = useAdmin();
  const query = address.query.q ?? '';
  const [known, setKnown] = useState(query);
  const [text, setText] = useState(query);
  const [typing, setTyping] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The address changed elsewhere (a cleared filter, the back button). While someone types, their words win: the address
  // still brings older ones.
  if (known !== query) {
    setKnown(query);
    if (!typing) setText(query);
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const on = event.target instanceof HTMLElement ? event.target : null;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || on?.closest('input, textarea, select, [contenteditable], dialog') || !lettersOn(input.current)) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const write = (words: string, wait: number) => {
    setText(words);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuery({ q: words.trim() || null }), wait);
  };

  return (
    <div role="search" className="relative min-w-0 flex-1 basis-40 @2xl:max-w-72">
      <Icon name="search" size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-adm-muted" />
      <input
        ref={input}
        type="search"
        value={text}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        onFocus={() => setTyping(true)}
        onBlur={() => setTyping(false)}
        onChange={(event) => write(event.target.value, 200)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') write(text, 0);
          else if (event.key === 'ArrowDown') {
            event.preventDefault();
            onDown();
          } else if (event.key === 'Escape' && text) {
            event.preventDefault();
            event.stopPropagation();
            write('', 0);
          } else if (event.key === 'Escape') input.current?.blur();
        }}
        className="adm-field peer !pr-8 !pl-8 [&::-webkit-search-cancel-button]:hidden"
      />
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 peer-placeholder-shown:block peer-focus:hidden pointer-coarse:!hidden in-data-[keys=off]:!hidden"><Key>/</Key></span>
    </div>
  );
}
