import type { Hell, OrderedSinIds, Sin, Ticket, TicketHell } from './types';

export interface DataCtx {
  hells: Hell[];
  sins: Sin[];
  /** Canon order of sin ids. Defaults to sins array order (append-only). */
  orderedSinIds?: OrderedSinIds;
}

function orderOf(ctx: DataCtx): string[] {
  return ctx.orderedSinIds ? [...ctx.orderedSinIds] : ctx.sins.map((s) => s.id);
}

function indexOf(ctx: DataCtx): Map<string, Sin> {
  return new Map(ctx.sins.map((s) => [s.id, s]));
}

/** FNV-1a 32-bit. PNR input: canonically-ordered known ids joined by '|'. */
export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const B32HEX = '0123456789ABCDEFGHIJKLMNOPQRSTUV';

/** YAMA-V1-XXXX — deterministic: same sins (any order) ⇒ same PNR. */
export function pnrFor(sortedKnownIds: string[]): string {
  const h = fnv1a(sortedKnownIds.join('|'));
  let out = '';
  for (let i = 0; i < 4; i += 1) out += B32HEX[(h >>> (i * 5)) & 31];
  return `YAMA-V1-${out}`;
}

export interface BuildResult {
  ticket: Ticket;
  /** Ids not present in the deck — ignored, never thrown. */
  unknownIds: string[];
}

/**
 * Pure sin→hell engine (CONTRACTS.md §2). Data injected via ctx so tests run on
 * fixtures and UI lazy-loads the real deck. scholar_note is ignored for tickets.
 */
export function buildTicket(selectedIds: string[], ctx: DataCtx): BuildResult {
  const byId = indexOf(ctx);
  const order = orderOf(ctx);
  const rank = new Map(order.map((id, i) => [id, i]));

  const seen = new Set<string>();
  const unknownIds: string[] = [];
  for (const id of selectedIds) {
    if (typeof id !== 'string' || !byId.has(id)) {
      if (!seen.has(id)) {
        unknownIds.push(id);
        seen.add(id);
      }
      continue;
    }
    seen.add(id);
  }
  const knownIds = [...seen].filter((id) => byId.has(id));
  knownIds.sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0));

  const pnr = pnrFor(knownIds);
  if (knownIds.length === 0) {
    return {
      ticket: { result: 'moksha', pnr, message: 'Swarga Waiting List' },
      unknownIds,
    };
  }

  const sins = knownIds.map((id) => byId.get(id) as Sin);
  const hellCanon = new Map(ctx.hells.map((h, i) => [h.id, { hell: h, canonIdx: i }]));
  const counts = new Map<string, string[]>();
  for (const sin of sins) {
    for (const hid of sin.hells) {
      if (!hellCanon.has(hid)) continue; // data validated; tolerate stale refs
      if (!counts.has(hid)) counts.set(hid, []);
      counts.get(hid)?.push(sin.id);
    }
  }
  const hells: TicketHell[] = [...counts.entries()]
    .map(([hid, matchedSinIds]) => {
      const entry = hellCanon.get(hid) as { hell: Hell; canonIdx: number };
      return { ...entry.hell, count: matchedSinIds.length, matchedSinIds };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const ai = hellCanon.get(a.id) as { canonIdx: number };
      const bi = hellCanon.get(b.id) as { canonIdx: number };
      return ai.canonIdx - bi.canonIdx;
    });

  return {
    ticket: {
      result: 'narak',
      pnr,
      sins,
      hells,
      vaitaraniFlag: counts.has('vaitarani'),
    },
    unknownIds,
  };
}

/** Sins mapping to a hell, in canon sin order. Empty array for unknown hells. */
export function getSinsForHell(hellId: string, ctx: DataCtx): Sin[] {
  const order = orderOf(ctx);
  const rank = new Map(order.map((id, i) => [id, i]));
  return ctx.sins
    .filter((s) => s.hells.includes(hellId))
    .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

/** Hells for sins — count-desc then canon-order. Empty input ⇒ []. */
export function getHellsForSins(selectedIds: string[], ctx: DataCtx): TicketHell[] {
  const { ticket } = buildTicket(selectedIds, ctx);
  return ticket.result === 'narak' ? ticket.hells : [];
}
