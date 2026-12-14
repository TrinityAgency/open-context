'use client';

import type { ReactNode } from 'react';

import type { Screen } from '../frame';
import { FormScreen } from '../shell/form-screen';
import { MatrixScreen } from '../shell/matrix-screen';
import { FailedScreen, MissingScreen } from '../shell/state-screens';
import { useAdmin } from '../ui/context';
import { BoardView } from './board';
import { CalendarView } from './calendar';
import { FeedView } from './feed';
import { ListView } from './list';
import { PanelsView } from './panels';
import { RecordView } from './record';

/** The page under the head: one view per kind of screen. A host draws a module's own component into `slot`. */
export function ScreenView(props: { screen: Screen; slot?: ReactNode }) {
  // Another page starts afresh: no selection, no open history and no half-typed search of the one before.
  return <View key={useAdmin().address.path} {...props} />;
}

function View({ screen, slot }: { screen: Screen; slot?: ReactNode }) {
  switch (screen.view) {
    case 'overview':
    case 'metrics': return <PanelsView screen={screen} />;
    case 'list': return <ListView screen={screen} />;
    case 'record': return <RecordView screen={screen} />;
    case 'board': return <BoardView screen={screen} />;
    case 'calendar': return <CalendarView screen={screen} />;
    case 'feed': return <FeedView screen={screen} />;
    case 'form': return <FormScreen screen={screen} />;
    case 'matrix': return <MatrixScreen screen={screen} />;
    case 'custom': return <div className="border-t border-adm-line">{slot}</div>;
    case 'missing': return <MissingScreen />;
    case 'failed': return <FailedScreen screen={screen} />;
  }
}
