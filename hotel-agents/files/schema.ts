import { z } from 'zod';
import type { AgentDefinition, Approval } from './agents';
import { isToolId, type ToolId } from './tools';

/**
 * An agent's definition in zod. It is strict, so a key the definition does not hold is refused like a typo, and
 * `tools` takes only the catalogue's ids: a forbidden or unknown tool is refused even in an agent loaded from JSON.
 * `checkAgent` (check.ts) names each fault and adds the rules that read across fields.
 */
const filled = z.string().refine((value) => value.trim() !== '', { message: 'empty (a value is required)' });
const toolId = z.custom<ToolId>(isToolId, { message: 'unknown tool (not in the catalogue)' });

/** Every approval rule. */
export const APPROVALS = ['none', 'human-before', 'human-sample'] as const satisfies readonly Approval[];

export const agentSchema: z.ZodType<AgentDefinition> = z
  .object({
    id: filled,
    phase: z.union([z.literal(1), z.literal(2)]),
    purpose: filled,
    tools: z.array(toolId),
    approval: z.enum(APPROVALS),
    measure: filled,
    instructions: z.array(filled),
  })
  .strict();
