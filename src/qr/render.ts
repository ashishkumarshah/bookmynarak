import qrcode from 'qrcode-generator';

export type QrEcLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrOpts {
  /** Default 'M'. Near-limit payloads auto-retry with 'L'. */
  ecLevel?: QrEcLevel;
  /** SVG cell size in px. Default 6. */
  cellSize?: number;
}

/**
 * QR wrapper (CONTRACTS.md §4) — the ONLY file that knows the QR library.
 * Takes a final URL string; knows nothing about sins/hells. Swapping libs =
 * edit this file only. Callers must lazy `import()` this module (ticket-only)
 * so the lib never lands in the initial bundle (A1 perf guard).
 *
 * Oversize (>2000ch) URLs refuse QR and render a link-only fallback message
 * (should never fire — 90 sins encode to ~23 payload chars per C2).
 */
export function render(el: HTMLElement, text: string, opts: QrOpts = {}): void {
  el.textContent = '';
  const note = (msg: string): void => {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = msg;
    el.append(p);
  };

  if (typeof text !== 'string' || text.length === 0) {
    note('No link to encode.');
    return;
  }
  if (text.length > 2000) {
    note('Too many sins — share the link instead of a QR.');
    return;
  }

  const levels: QrEcLevel[] = [];
  for (const lv of [opts.ecLevel ?? 'M', 'L' as QrEcLevel]) {
    if (!levels.includes(lv)) levels.push(lv);
  }
  for (const level of levels) {
    try {
      const qr = qrcode(0, level);
      qr.addData(text);
      qr.make();
      // SVG = crisp at any size (screen + A5 print). Parsed via DOMParser —
      // never innerHTML — honoring the textContent-only rule for data fields.
      const doc = new DOMParser().parseFromString(
        qr.createSvgTag({ cellSize: opts.cellSize ?? 6, margin: 2, scalable: true }),
        'image/svg+xml',
      );
      const svg = doc.documentElement;
      if (!svg || svg.tagName.toLowerCase() !== 'svg') continue;
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Narak ticket QR code');
      el.append(document.importNode(svg, true));
      return;
    } catch {
      // typeNumber 0 overflow → retry with lower EC level.
    }
  }
  note('Could not render QR — share the link instead.');
}
