/**
 * CONTRACTS.md §1–§2 — frozen TypeScript types (A2).
 * Pure: no DOM imports. Engine (C1) + codec (C2) implement these exactly.
 */

export type Severity = 'green' | 'yellow' | 'red';
export type MappingConfidence = 'direct' | 'inferred';

export interface Hell {
  id: string;
  name_sa: string;
  punishment_en: string;
  /** Scriptural vague only, e.g. "until the end of the age" or "unknown". Never invented. */
  duration: string;
  verses: string[];
  mapping_confidence: MappingConfidence;
  isRiver: boolean;
}

export interface Sin {
  id: string;
  canon: string;
  /** Quiz question; "" for red scholarly (inline, no jokes — canon + why quoted as-is). */
  playful_en: string;
  /** ≤60ch Hinglish; "" for red scholarly. */
  playful_hinglish: string;
  verses: string[];
  /** ≥1 hell id, must exist in hells.json. */
  hells: string[];
  tags: string[];
  severity: Severity;
  /** ≤140 chars. */
  why: string;
  /** 1–2 everyday Hinglish examples; shown in quiz + ticket instead of scholarly why. Red scholarly never has these. */
  examples?: string[];
  /** ch05 rebirth note; never ticket output in MVP. */
  scholar_note?: string;
}

export interface TicketHell extends Hell {
  /** Number of selected sins mapping to this hell. */
  count: number;
  /** Matched sin ids (canon sin order). */
  matchedSinIds: string[];
}

export type Ticket =
  | { result: 'narak'; pnr: string; sins: Sin[]; hells: TicketHell[]; vaitaraniFlag: boolean }
  | { result: 'moksha'; pnr: string; message: string };

export type DecodedTicket =
  | { version: number; sinIds: string[]; unknownBits: number[] }
  | { error: 'invalid' | 'invalid-version' | 'invalid-crc' };

/** Append-only. Never reorder, never rename shipped ids. */
export type OrderedSinIds = readonly string[];
