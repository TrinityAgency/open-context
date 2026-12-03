import type { Phase } from './hotel-types';
import type { ToolId } from './tools';

/**
 * Who approves an agent's work. `none`: the agent acts alone, for reading work. `human-before`: a person approves
 * each action before it takes effect. `human-sample`: the agent acts alone and a person checks a sample each day;
 * allowed only after the hotel has passed phase 1.
 */
export type Approval = 'none' | 'human-before' | 'human-sample';

/** One agent, as data: what it is for, the phase it belongs to, the only tools it has, and who approves its work. */
export type AgentDefinition = {
  id: string; phase: Phase; purpose: string; tools: ToolId[]; approval: Approval; measure: string;
  instructions: string[]; // the standing rules, plain English
};

/** The three phase-1 agents. Each reads and drafts; none writes to a hotel system. */
export const AGENTS: readonly AgentDefinition[] = [
  {
    id: 'concierge',
    phase: 1,
    purpose: "Answer guests' questions on the hotel's channels, in the guest's language, only from the hotel's facts and its live data.",
    tools: ['context-read', 'pms-availability', 'handover'],
    approval: 'none',
    measure: 'The share of questions handed over to a person, and the time to an answer.',
    instructions: [
      "Answer in the guest's language, and only from the packet you are given: the hotel's own entries, or live rows from its systems.",
      "Give a price or an availability only from live rows or as the booking link; never from the hotel's facts and never from memory.",
      'Write every figure in digits: times, dates, amounts and counts.',
      'Never ask for, accept or repeat card data or bank details: payment runs on the payment provider\'s own pages.',
      'When the packet does not hold the answer, hand over to a person, and tell the guest who will answer, on which channel and when.',
      'Promise nothing that changes a booking: hand it over to a person.',
    ],
  },
  {
    id: 'review-reply',
    phase: 1,
    purpose: "Draft replies to the hotel's reviews, in the hotel's tone, for a person to approve.",
    tools: ['context-read', 'reviews-read', 'draft-save'],
    approval: 'human-before',
    measure: 'The share of reviews answered, and the share of drafts approved unchanged.',
    instructions: [
      "Draft each reply in the review's language and in the hotel's tone.",
      'A public reply holds no guest data: no name, no dates of stay, no booking details, no contact.',
      'When a review raises safety, health or discrimination, write no draft: flag it for management.',
      'Nothing is published until a person approves the draft.',
    ],
  },
  {
    id: 'daily-report',
    phase: 1,
    purpose: 'Each morning, tell the owner what matters today: handovers, reviews, deadlines, arrivals, departures and occupancy.',
    tools: ['pms-arrivals', 'pms-departures', 'pms-occupancy', 'log-read', 'message-owner'],
    approval: 'none',
    measure: 'The days on which the owner opened the report.',
    instructions: [
      'Send the owner one message each morning, and keep it to one screen.',
      'Put what needs a person first: open handovers, flagged reviews, deadlines due.',
      'Without a PMS, report only handovers, reviews and deadlines, and leave the PMS sections out rather than showing zero.',
      'Read only: the message to the owner is the one thing the report writes.',
    ],
  },
];
