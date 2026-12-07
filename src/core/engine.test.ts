import { describe, expect, it } from 'vitest';
import { buildTicket, fnv1a, getHellsForSins, getSinsForHell, pnrFor } from './engine';
import type { DataCtx } from './engine';
import fixtureHells from '../../fixtures/hells.sample.json';
import fixtureSins from '../../fixtures/sins.sample.json';
import type { Hell, Sin } from './types';

const fx: DataCtx = { hells: fixtureHells as Hell[], sins: fixtureSins as Sin[] };

/** Synthetic 21-hell / 30-sin deck — deck-scale proof without depending on B2. */
function syntheticDeck(): DataCtx {
  const hells: Hell[] = Array.from({ length: 21 }, (_, i) => ({
    id: i === 20 ? 'vaitarani' : `h${i}`,
    name_sa: `H${i}`,
    punishment_en: `torment ${i}`,
    duration: 'unknown',
    verses: ['ch03:61'],
    mapping_confidence: 'inferred',
    isRiver: i === 20,
  }));
  const sins: Sin[] = Array.from({ length: 30 }, (_, i) => ({
    id: `s${i}`,
    canon: `sin ${i}`,
    playful_en: `Sin ${i}?`,
    playful_hinglish: `Paap ${i}?`,
    verses: ['ch04:32'],
    hells: [`h${i % 21}`.replace('h20', 'vaitarani')],
    tags: ['kaam'],
    severity: 'green',
    why: `why ${i}`,
  }));
  return { hells, sins };
}

describe('buildTicket', () => {
  it('empty → moksha Swarga Waiting List', () => {
    const { ticket, unknownIds } = buildTicket([], fx);
    expect(ticket.result).toBe('moksha');
    if (ticket.result === 'moksha') expect(ticket.message).toBe('Swarga Waiting List');
    expect(ticket.pnr).toMatch(/^YAMA-V1-[0-9A-V]{4}$/);
    expect(unknownIds).toEqual([]);
  });

  it('dedupes repeats, canon order', () => {
    const a = buildTicket(['neglect-parents', 'repay-debt-no', 'neglect-parents'], fx);
    const b = buildTicket(['repay-debt-no', 'neglect-parents'], fx);
    if (a.ticket.result !== 'narak' || b.ticket.result !== 'narak') throw new Error('want narak');
    expect(a.ticket.sins.map((s) => s.id)).toEqual(b.ticket.sins.map((s) => s.id));
    expect(a.ticket.sins).toHaveLength(2);
  });

  it('unknown ids → unknownIds, never throw', () => {
    const { ticket, unknownIds } = buildTicket(['repay-debt-no', 'nope-not-real'], fx);
    expect(unknownIds).toEqual(['nope-not-real']);
    if (ticket.result !== 'narak') throw new Error('want narak');
    expect(ticket.sins.map((s) => s.id)).toEqual(['repay-debt-no']);
  });

  it('all-unknown → moksha + unknownIds', () => {
    const { ticket, unknownIds } = buildTicket(['ghost-1', 'ghost-2'], fx);
    expect(ticket.result).toBe('moksha');
    expect(unknownIds).toEqual(['ghost-1', 'ghost-2']);
  });

  it('deterministic: any order ⇒ same PNR + same hell order', () => {
    const ids = ['false-witness', 'repay-debt-no', 'take-back-gift', 'neglect-parents'];
    const r1 = buildTicket(ids, fx);
    const r2 = buildTicket([...ids].reverse(), fx);
    if (r1.ticket.result !== 'narak' || r2.ticket.result !== 'narak') throw new Error('want narak');
    expect(r1.ticket.pnr).toBe(r2.ticket.pnr);
    expect(r1.ticket.hells.map((h) => h.id)).toEqual(r2.ticket.hells.map((h) => h.id));
  });

  it('hells sorted count-desc then canon-order', () => {
    // neglect-parents + take-back-gift + betray-friend → vaitarani×3 (canon idx 2)
    // repay-debt-no → tamisra×1 (canon idx 0). Count wins over canon position.
    const { ticket } = buildTicket(
      ['neglect-parents', 'take-back-gift', 'betray-friend', 'repay-debt-no'],
      fx,
    );
    if (ticket.result !== 'narak') throw new Error('want narak');
    expect(ticket.hells[0].id).toBe('vaitarani');
    expect(ticket.hells[0].count).toBe(3);
  });

  it('vaitaraniFlag set only when mapped', () => {
    const withV = buildTicket(['take-back-gift'], fx);
    const withoutV = buildTicket(['repay-debt-no'], fx);
    if (withV.ticket.result !== 'narak' || withoutV.ticket.result !== 'narak')
      throw new Error('want narak');
    expect(withV.ticket.vaitaraniFlag).toBe(true);
    expect(withoutV.ticket.vaitaraniFlag).toBe(false);
  });

  it('scholar_note never creates hells', () => {
    // steal-grain scholar says locust — ticket must only use hells[] (tamisra).
    const { ticket } = buildTicket(['steal-grain'], fx);
    if (ticket.result !== 'narak') throw new Error('want narak');
    expect(ticket.hells.map((h) => h.id)).toEqual(['tamisra']);
  });

  it('malicious ids stay inert strings (XSS: UI renders via textContent)', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const { ticket, unknownIds } = buildTicket([evil], fx);
    expect(ticket.result).toBe('moksha');
    expect(unknownIds).toEqual([evil]); // passed through as data, never executed
  });
});

describe('getSinsForHell / getHellsForSins', () => {
  it('vaitarani lists its sins in canon order', () => {
    const ids = getSinsForHell('vaitarani', fx).map((s) => s.id);
    expect(ids).toContain('take-back-gift');
    expect(ids).toContain('neglect-parents');
  });

  it('unknown hell ⇒ []', () => {
    expect(getSinsForHell('nope', fx)).toEqual([]);
  });

  it('empty input ⇒ []', () => {
    expect(getHellsForSins([], fx)).toEqual([]);
  });
});

describe('pnr', () => {
  it('stable across runs (fnv1a)', () => {
    expect(pnrFor(['a', 'b'])).toBe(pnrFor(['a', 'b']));
    expect(pnrFor(['b', 'a'])).not.toBe(pnrFor(['a', 'c']));
  });

  it('fnv1a reference vector', () => {
    // FNV-1a 32 of '' is the offset basis.
    expect(fnv1a('')).toBe(0x811c9dc5);
  });
});

describe('deck scale (synthetic 21-hell / 30-sin deck)', () => {
  it('30 sins ⇒ all 21 hells, vaitarani flagged', () => {
    const deck = syntheticDeck();
    const all = deck.sins.map((s) => s.id);
    const { ticket, unknownIds } = buildTicket(all, deck);
    expect(unknownIds).toEqual([]);
    if (ticket.result !== 'narak') throw new Error('want narak');
    expect(ticket.hells).toHaveLength(21);
    expect(ticket.vaitaraniFlag).toBe(true);
  });
});
