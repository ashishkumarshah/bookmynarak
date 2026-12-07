import type { DecodedTicket, OrderedSinIds } from './types';

/**
 * Ticket codec (CONTRACTS.md §3) — pure, no DOM.
 * param = "v1." + base64url( ver_byte(0x01) || bitmask_LE || crc16_CCITT(ver || mask) )
 * Hells are recomputed on load, never encoded.
 */

const VER = 1;
const VER_BYTE = 0x01;
const MAX_PARAM_LEN = 4096;

export function crc16ccitt(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

const B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function b64urlEncode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64URL[(n >>> 18) & 63] + B64URL[(n >>> 12) & 63] + B64URL[(n >>> 6) & 63] + B64URL[n & 63];
  }
  const rem = bytes.length - i;
  if (rem === 1) {
    const n = bytes[i] << 16;
    out += B64URL[(n >>> 18) & 63] + B64URL[(n >>> 12) & 63];
  } else if (rem === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += B64URL[(n >>> 18) & 63] + B64URL[(n >>> 12) & 63] + B64URL[(n >>> 6) & 63];
  }
  return out;
}

export function b64urlDecode(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const vals = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) {
    const c = B64URL.indexOf(s[i]);
    if (c < 0) return null;
    vals[i] = c;
  }
  const out: number[] = [];
  let i = 0;
  for (; i + 3 < s.length; i += 4) {
    const n = (vals[i] << 18) | (vals[i + 1] << 12) | (vals[i + 2] << 6) | vals[i + 3];
    out.push((n >>> 16) & 255, (n >>> 8) & 255, n & 255);
  }
  const rem = s.length - i;
  if (rem === 2) {
    const n = (vals[i] << 18) | (vals[i + 1] << 12);
    out.push((n >>> 16) & 255);
  } else if (rem === 3) {
    const n = (vals[i] << 18) | (vals[i + 1] << 12) | (vals[i + 2] << 6);
    out.push((n >>> 16) & 255, (n >>> 8) & 255);
  }
  return Uint8Array.from(out);
}

/** Encode selected sins. Unknown ids ignored (engine separates them). Never throws for valid input. */
export function encodeTicket(sinIds: string[], orderedSinIds: OrderedSinIds): string {
  const idx = new Map(orderedSinIds.map((id, i) => [id, i]));
  const nBytes = Math.ceil(orderedSinIds.length / 8);
  const mask = new Uint8Array(nBytes);
  for (const id of sinIds) {
    const bit = idx.get(id);
    if (bit === undefined) continue;
    mask[bit >> 3] |= 1 << (bit & 7);
  }
  const body = new Uint8Array(1 + nBytes);
  body[0] = VER_BYTE;
  body.set(mask, 1);
  const crc = crc16ccitt(body);
  const out = new Uint8Array(body.length + 2);
  out.set(body, 0);
  out[body.length] = (crc >>> 8) & 255;
  out[body.length + 1] = crc & 255;
  return `v${VER}.${b64urlEncode(out)}`;
}

/** Decode a ?d= payload. Returns {error} — never throws uncaught. */
export function decodeTicket(param: string, orderedSinIds: OrderedSinIds): DecodedTicket {
  try {
    if (typeof param !== 'string' || param.length === 0 || param.length > MAX_PARAM_LEN) {
      return { error: 'invalid' };
    }
    const m = /^v(\d+)\.([A-Za-z0-9_-]+)$/.exec(param);
    if (!m) return { error: 'invalid' };
    const version = Number(m[1]);
    if (version !== VER) return { error: 'invalid-version' };
    const bytes = b64urlDecode(m[2]);
    if (!bytes || bytes.length < 1 + 1 + 2) return { error: 'invalid' };
    if (bytes[0] !== VER_BYTE) return { error: 'invalid' };

    const n = orderedSinIds.length;
    const nBytes = Math.ceil(n / 8);
    // Absurd-length guard: bits beyond 4× deck size ⇒ invalid (not forward-compat).
    if ((bytes.length - 3) * 8 > Math.max(n * 4, 64)) return { error: 'invalid' };
    if (bytes.length - 3 < nBytes) return { error: 'invalid' }; // truncated mask

    const body = bytes.subarray(0, bytes.length - 2);
    const want = (bytes[bytes.length - 2] << 8) | bytes[bytes.length - 1];
    if (crc16ccitt(body) !== want) return { error: 'invalid-crc' };

    const mask = body.subarray(1);
    const sinIds: string[] = [];
    const unknownBits: number[] = [];
    const totalBits = mask.length * 8;
    for (let bit = 0; bit < totalBits; bit += 1) {
      if (mask[bit >> 3] & (1 << (bit & 7))) {
        if (bit < n) sinIds.push(orderedSinIds[bit]);
        else unknownBits.push(bit);
      }
    }
    return { version, sinIds, unknownBits };
  } catch {
    return { error: 'invalid' };
  }
}
