import { describe, expect, it } from 'vitest';
import { b64urlDecode, b64urlEncode, crc16ccitt, decodeTicket, encodeTicket } from './codec';

/** Deterministic PRNG (mulberry32) — fuzz without flakes. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N90 = Array.from({ length: 90 }, (_, i) => `s${i}`);

describe('codec', () => {
  it('round-trips empty / one / all', () => {
    for (const sel of [[], ['s0'], N90] as string[][]) {
      const p = encodeTicket(sel, N90);
      const d = decodeTicket(p, N90);
      expect(d).toEqual({ version: 1, sinIds: sel, unknownBits: [] });
    }
  });

  it('90-sin payload is tiny (<900ch guard)', () => {
    const p = encodeTicket(N90, N90);
    expect(p.length).toBeLessThan(900);
    expect(p.length).toBeLessThan(60); // ~23 chars expected
  });

  it('order-independent encode (bitmask, not list)', () => {
    expect(encodeTicket(['s1', 's2'], N90)).toBe(encodeTicket(['s2', 's1'], N90));
  });

  it('fuzz: 1k random subsets + edges round-trip', () => {
    const rand = rng(1234);
    for (let k = 0; k < 1000; k += 1) {
      const sel = N90.filter(() => rand() < 0.3);
      const p = encodeTicket(sel, N90);
      const d = decodeTicket(p, N90);
      expect(d).toEqual({ version: 1, sinIds: sel, unknownBits: [] });
    }
    // edges
    for (const sel of [['s89'], ['s0', 's89'], N90.slice(0, 8), N90.slice(83)] as string[][]) {
      expect(decodeTicket(encodeTicket(sel, N90), N90)).toEqual({
        version: 1,
        sinIds: sel,
        unknownBits: [],
      });
    }
  });

  it('rejects: garbage, bad version, flipped CRC, oversize', () => {
    expect(decodeTicket('', N90)).toEqual({ error: 'invalid' });
    expect(decodeTicket('garbage!!!', N90)).toEqual({ error: 'invalid' });
    expect(decodeTicket('v9.AYIBxx', N90)).toEqual({ error: 'invalid-version' });
    expect(decodeTicket('x'.repeat(5000), N90)).toEqual({ error: 'invalid' });
    // flip last char → CRC mismatch (or decode failure — either is a rejection)
    const good = encodeTicket(['s3', 's10'], N90);
    const bad = good.slice(0, -1) + (good.endsWith('A') ? 'B' : 'A');
    const d = decodeTicket(bad, N90);
    expect('error' in d).toBe(true);
  });

  it('future bits → unknownBits, known decode intact', () => {
    // Encode with a LONGER deck (future sins appended), decode with current 90.
    const future = [...N90, 's90', 's91', 's92'];
    const p = encodeTicket(['s1', 's91'], future);
    const d = decodeTicket(p, N90);
    expect(d).toEqual({ version: 1, sinIds: ['s1'], unknownBits: [91] });
  });

  it('never throws on hostile input', () => {
    const hostile = ['', 'v', 'v1.', 'v1.!!!', 'V1.AB', 'v01.AB', null as never, undefined as never, 42 as never];
    for (const h of hostile) expect(() => decodeTicket(h, N90)).not.toThrow();
  });

  it('crc16 reference: empty input is 0xFFFF', () => {
    expect(crc16ccitt(new Uint8Array([]))).toBe(0xffff);
  });

  it('base64url round-trip incl padding edges', () => {
    for (const len of [0, 1, 2, 3, 4, 5, 15]) {
      const b = Uint8Array.from({ length: len }, (_, i) => (i * 37 + 11) & 255);
      expect(b64urlDecode(b64urlEncode(b))).toEqual(b);
    }
    expect(b64urlDecode('A')).toBeNull(); // length % 4 === 1 invalid
  });
});
