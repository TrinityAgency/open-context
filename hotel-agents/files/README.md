# Hotel Agents

A hotel's agents as data. The tool catalogue says what each tool does (read, internal, write or forbidden), from
which phase it is allowed and which PMS operation it calls. The approval rules say who must approve a call before it
runs. `checkAgent` checks an agent you write yourself, and three phase-1 agents ship ready: a concierge, a review
reply and a daily report.

Plain TypeScript and zod; no runtime, no model, no channel. Your runtime runs the agents and asks `approvalFor`
before every tool call.

## What is in it

| File | |
|---|---|
| `hotel-types.ts` | `Phase`, `PmsReadOperation`, `PmsWriteOperation` |
| `tools.ts` | `TOOLS`, the catalogue; `ToolId`, `ForbiddenToolId`, `Tool` |
| `agents.ts` | `AGENTS`, the three phase-1 agents; `AgentDefinition`, `Approval` |
| `schema.ts` | `agentSchema`, strict: an agent from JSON with a key it does not hold, or a tool not in the catalogue, is refused |
| `check.ts` | `checkAgent(input, { phase })` and `approvalFor(agent, tool)` |

## The catalogue

| Tool | Kind | Phase | PMS operation |
|---|---|---|---|
| `context-read` | read | 1 | |
| `pms-availability` | read | 1 | `availability` |
| `pms-arrivals` | read | 1 | `arrivals` |
| `pms-departures` | read | 1 | `departures` |
| `pms-occupancy` | read | 1 | `occupancy` |
| `pms-reservation` | read | 1 | `reservation` |
| `pms-invoice-format` | read | 1 | `invoiceFormat` |
| `reviews-read` | read | 1 | |
| `log-read` | read | 1 | |
| `handover` | internal | 1 | |
| `message-owner` | internal | 1 | |
| `draft-save` | internal | 1 | |
| `pms-hold` | write | 2 | `holdOption` |
| `card-read` | forbidden (H3) | never | |
| `fiscal-receipt` | forbidden (H4) | never | |
| `pms-write-direct` | forbidden (H1) | never | |

A read changes nothing. An internal tool writes only into the hotel's own agent records: a handover to a person, a
message to the owner, a saved draft. A write changes a hotel system, and the only one is a hold in the PMS. The PMS
operations are those of the PMS contract (`hotel-pms-contract`): call them through its guard, never the adapter
directly.

The forbidden tools are not tools at all. They are listed so that an agent naming one is refused with the invariant it
would break, and `ToolId` leaves them out, so code cannot name one either. The catalogue has no tool for prices,
market prices, allotments, offers or payment links.

## The approval rules

| Approval | Meaning |
|---|---|
| `none` | the agent acts alone; for reading work |
| `human-before` | a person approves each action before it takes effect |
| `human-sample` | the agent acts alone, and a person checks a sample each day; only after the hotel has passed phase 1 |

`approvalFor(agent, tool)` answers for one call:
- `refused` for a tool outside the agent's list, a forbidden or unknown tool, or a tool of a later phase than the
  agent's;
- `none` for a read;
- the agent's own approval for an internal tool;
- `human-before` for a write, whatever the agent's own approval says.

## The three agents

| Agent | Tools | Approval | Measure |
|---|---|---|---|
| `concierge` | `context-read`, `pms-availability`, `handover` | `none` | the share of questions handed over, the time to an answer |
| `review-reply` | `context-read`, `reviews-read`, `draft-save` | `human-before` | the share of reviews answered, the share of drafts approved unchanged |
| `daily-report` | `pms-arrivals`, `pms-departures`, `pms-occupancy`, `log-read`, `message-owner` | `none` | the days the owner opened the report |

Each carries its `purpose` and its standing `instructions` in plain English, ready for a model's system text. The
concierge answers only from what it is given and hands over what it cannot answer; the review reply drafts, and a
person approves every draft before it is published; the daily report fits one screen, most important first.

## Checking an agent you add

```ts
import { checkAgent } from '@/src/modules/hotel-agents';
import groupOffer from './group-offer.agent.json';

const problems = checkAgent(groupOffer, { phase: 1 }); // the hotel's phase
// [{ path: 'phase', message: 'the agent is phase 2, but the hotel is in phase 1' }]
```

`checkAgent` returns every fault with its path, the schema's first:
- a forbidden tool, naming its invariant (`tools[3]`: `card-read is forbidden (H3)`);
- an unknown tool (`tools[3]`: `unknown tool (not in the catalogue)`);
- a missing key (`required`), a key the definition does not hold (`unknown key`), an empty text, a wrong value;

then the rules:
- a tool of a later phase than the agent's (`tools[3]`: `pms-hold is a phase 2 tool, but the agent is phase 1`);
- an agent of a later phase than the hotel's (`phase`);
- a write tool without `human-before` (`approval`: `pms-hold writes, so the approval must be human-before`);
- `human-sample` while the hotel is in phase 1 (`approval`).

An empty list means the agent may run. A message never repeats a value from the input.

## Asking before each call

Your runtime asks `approvalFor` before every tool call the model asks for, and records each approval:

```ts
import { approvalFor, type AgentDefinition } from '@/src/modules/hotel-agents';

export async function callTool(agent: AgentDefinition, tool: string, run: (approvalId?: string) => Promise<unknown>) {
  const approval = approvalFor(agent, tool);
  if (approval === 'refused') throw new Error(`${agent.id} may not use ${tool}`);
  if (approval === 'human-before') {
    // yours: ask a person, and record who approved what, and when
    const record = await askAPerson(agent.id, tool);
    if (!record.approved) return null;
    return run(record.id); // a PMS hold takes this id as its approvalId
  }
  return run(); // and for human-sample, log the call for the day's sample
}
```

The approval record is yours: this module holds no store. The id a write carries (a PMS hold's `approvalId`) comes
from that record, written when the person approved, and never from the model's tool arguments: an agent that could
name its own approval could approve its own write.

## The invariants it keeps

- **H1, the hotel's systems hold the truth.** The only write is `pms-hold`, from phase 2, and every write needs
  `human-before`; there is no tool that writes to the PMS past its contract.
- **H3, no card data.** There is no tool that reads a card; `card-read` is refused wherever it is named.
- **H4, fiscal records stay with certified devices.** There is no tool that issues a receipt or an invoice.

## Peer dependencies

`zod >=3` (proven with zod 3 and zod 4).
