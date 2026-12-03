import type { Phase, PmsReadOperation, PmsWriteOperation } from './hotel-types';

/** A tool an agent may be given. */
export type ToolId =
  | 'context-read' | 'pms-availability' | 'pms-arrivals' | 'pms-departures' | 'pms-occupancy' | 'pms-reservation'
  | 'pms-invoice-format' | 'reviews-read' | 'log-read' | 'handover' | 'message-owner' | 'draft-save' | 'pms-hold';

/** A tool no agent is ever given: it is listed only so that a definition naming one is refused with its reason. */
export type ForbiddenToolId = 'card-read' | 'fiscal-receipt' | 'pms-write-direct';

/**
 * One entry of the catalogue. A read changes nothing. An internal tool writes only inside the hotel's own agent
 * records (a handover, a message to the owner, a saved draft). A write changes a hotel system: the PMS, through its
 * contract's operation. A forbidden tool would break the invariant it names.
 */
export type Tool =
  | { id: ToolId; kind: 'read'; phase: Phase; operation?: PmsReadOperation }
  | { id: ToolId; kind: 'internal'; phase: Phase }
  | { id: ToolId; kind: 'write'; phase: 2; operation?: PmsWriteOperation }
  | { id: ForbiddenToolId; kind: 'forbidden'; invariant: 'H1' | 'H3' | 'H4' };

/** The catalogue: every tool a hotel's agent may be given, from the phase it is allowed in, then the forbidden ones. */
export const TOOLS: readonly Tool[] = [
  { id: 'context-read', kind: 'read', phase: 1 },
  { id: 'pms-availability', kind: 'read', phase: 1, operation: 'availability' },
  { id: 'pms-arrivals', kind: 'read', phase: 1, operation: 'arrivals' },
  { id: 'pms-departures', kind: 'read', phase: 1, operation: 'departures' },
  { id: 'pms-occupancy', kind: 'read', phase: 1, operation: 'occupancy' },
  { id: 'pms-reservation', kind: 'read', phase: 1, operation: 'reservation' },
  { id: 'pms-invoice-format', kind: 'read', phase: 1, operation: 'invoiceFormat' },
  { id: 'reviews-read', kind: 'read', phase: 1 },
  { id: 'log-read', kind: 'read', phase: 1 },
  { id: 'handover', kind: 'internal', phase: 1 },
  { id: 'message-owner', kind: 'internal', phase: 1 },
  { id: 'draft-save', kind: 'internal', phase: 1 },
  { id: 'pms-hold', kind: 'write', phase: 2, operation: 'holdOption' },
  { id: 'card-read', kind: 'forbidden', invariant: 'H3' },
  { id: 'fiscal-receipt', kind: 'forbidden', invariant: 'H4' },
  { id: 'pms-write-direct', kind: 'forbidden', invariant: 'H1' },
];

/** Whether `value` names a tool an agent may be given: a tool of the catalogue that is not forbidden. */
export function isToolId(value: unknown): value is ToolId {
  return TOOLS.some((tool) => tool.kind !== 'forbidden' && tool.id === value);
}

/** The forbidden tool `value` names, or undefined. */
export function forbiddenTool(value: unknown): Extract<Tool, { kind: 'forbidden' }> | undefined {
  for (const tool of TOOLS) if (tool.kind === 'forbidden' && tool.id === value) return tool;
  return undefined;
}

/** The tool an agent may be given under `value`, or undefined (an unknown or a forbidden id). */
export function usableTool(value: unknown): Exclude<Tool, { kind: 'forbidden' }> | undefined {
  if (!isToolId(value)) return undefined;
  for (const tool of TOOLS) if (tool.kind !== 'forbidden' && tool.id === value) return tool;
  return undefined;
}
