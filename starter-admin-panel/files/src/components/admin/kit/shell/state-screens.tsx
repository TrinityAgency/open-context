'use client';

import type { ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import { Button, buttonClass, Empty, Key } from '../ui/primitives';
import { useShell } from './shell-context';
import { paletteKeys, useApple } from './use-apple';

/** Nothing here, or nothing this person may know of: the page does not say which, and offers two ways on. */
export function MissingScreen() {
  const { frame, labels, Link } = useAdmin();
  const { openPalette } = useShell();
  const apple = useApple();
  return (
    <div className="flex flex-col items-start gap-4 border-t px-4 py-8 sm:px-6">
      <p className="max-w-[72ch] text-pretty text-adm-body">{labels.shellMissingText}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={frame.base || '/'} className={buttonClass('primary')}>{labels.shellMissingHome}</Link>
        <Button onClick={openPalette}>
          {labels.paletteOpen}
          <span aria-hidden="true" className="-mr-1 ml-1 hidden gap-0.5 sm:flex">
            {paletteKeys(apple, labels).map((key) => <Key key={key}>{key}</Key>)}
          </span>
        </Button>
      </div>
    </div>
  );
}

/** The page could not be loaded: what is known about it, and another try at the same address. */
export function FailedScreen({ screen }: { screen: ScreenOf<'failed'> }) {
  const { address, go, labels, pending } = useAdmin();
  const query = new URLSearchParams(address.query).toString();
  return (
    <div role="alert" className="border-t">
      <Empty title={screen.message} text={labels.shellFailedText}>
        <Button tone="primary" icon="refresh" busy={pending} onClick={() => go(query ? `${address.path}?${query}` : address.path)}>{labels.shellRetry}</Button>
      </Empty>
    </div>
  );
}
