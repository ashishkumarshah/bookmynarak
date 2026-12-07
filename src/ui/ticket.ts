import { buildTicket } from '../core/engine';
import { decodeTicket } from '../core/codec';
import type { Hell, Sin, TicketHell } from '../core/types';

/** Fixed demo set (?demo=1) — no storage needed. Must exist in the deck. */
const DEMO_SINS = ['repay-debt-no', 'take-back-gift', 'false-witness', 'destroy-well', 'feast-no-share'];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = '',
  cls = '',
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

function verseLink(verse: string): HTMLAnchorElement {
  // ch04:18 → GarudaPurana/ch04.md anchor. File + line unknown; link the chapter.
  const a = document.createElement('a');
  const ch = verse.split(':')[0];
  a.href = `${import.meta.env.BASE_URL}GarudaPurana/${ch}.md`;
  a.textContent = verse;
  a.rel = 'noopener';
  return a;
}

/** Full ticket view (D2). Cold-load safe: everything derives from the URL param. */
export async function renderTicket(root: HTMLElement, param: string): Promise<void> {
  root.textContent = '';
  root.append(el('p', 'Ticket nikal raha hai… 🎫', 'muted'));

  const [hellsMod, sinsMod, orderMod] = await Promise.all([
    import('../../data/hells.json'),
    import('../../data/sins.json'),
    import('../../data/ordered_sin_ids.json'),
  ]);
  const hells = hellsMod.default as Hell[];
  const sins = sinsMod.default as Sin[];
  const orderedIds = orderMod.default as string[];
  const ctx = { hells, sins };
  const byId = new Map(sins.map((s) => [s.id, s]));

  root.textContent = '';

  // Resolve selection: demo set or decoded payload.
  let selected: string[];
  let unknownBits: number[] = [];
  if (param === 'demo') {
    selected = DEMO_SINS.filter((id) => byId.has(id));
  } else {
    const decoded = decodeTicket(param, orderedIds);
    if ('error' in decoded) {
      root.append(el('h1', '🎫 Ticket fat gaya!'));
      root.append(
        el(
          'p',
          decoded.error === 'invalid-version'
            ? 'Ye ticket naye ya purane version ka hai. Naya ticket banao 👇'
            : 'Ye link samajh nahi aaya (galat ya adhoora QR). Naya ticket banao 👇',
        ),
      );
      root.append(
        el(
          'p',
          'Hint: QR smudged ho, screenshot purana ho, ya link aadha copy hua ho — to naya ticket banao. Pura link hi scan/share karo.',
          'muted',
        ),
      );
      const nav = el('div', '', 'card no-print bmn-pager');
      const back = document.createElement('a');
      back.href = `${import.meta.env.BASE_URL}`;
      const backBtn = document.createElement('button');
      backBtn.textContent = '← Back to home';
      back.append(backBtn);
      nav.append(back);
      const cta = document.createElement('a');
      cta.href = `${import.meta.env.BASE_URL}?quiz=1`;
      const btn = document.createElement('button');
      btn.textContent = 'Make my own ticket 🔥';
      cta.append(btn);
      nav.append(cta);
      root.append(nav);
      root.append(
        el('p', 'Satire inspired by Garuda Purana (1911). Not religious advice.', 'muted'),
      );
      return;
    }
    selected = decoded.sinIds;
    unknownBits = decoded.unknownBits;
  }

  const { ticket, unknownIds } = buildTicket(selected, ctx);

  // --- Swarga / zero state ---
  if (ticket.result === 'moksha') {
    root.append(el('h1', '🦢 Swarga Waiting List'));
    root.append(el('p', `PNR ${ticket.pnr} — koi paap nahi mila?! Yama confused, Chitragupta impressed.`));
    root.append(el('p', 'Moksha Express me seat pakki. Wapas aao jab koi kaand karo 😇', 'muted'));
    root.append(makeCta());
    root.append(makeDisclaimer());
    return;
  }

  // --- Narak ticket ---
  root.append(el('h1', '🎫 YAMA EXPRESS — Narak Ticket'));
  root.append(el('p', `PNR ${ticket.pnr} · Paapi No. 1 · ${ticket.sins.length} paap`, 'muted'));
  if (unknownBits.length > 0 || unknownIds.length > 0) {
    root.append(
      el('p', `Note: ${unknownBits.length + unknownIds.length} entry naye deck ki hai — ignore ki gayi.`, 'muted'),
    );
  }

  const [headline, ...rest] = ticket.hells;
  root.append(el('h2', `Headline Narak: ${headline.name_sa} (${headline.count} paap)`));
  root.append(hellCard(headline, byId, true, true));
  if (rest.length > 0) {
    root.append(el('h2', `Supporting Narak (${rest.length})`));
    const shown = rest.slice(0, 2);
    for (const h of shown) root.append(hellCard(h, byId, false));
    if (rest.length > 2) {
      const more = document.createElement('details');
      const sum = document.createElement('summary');
      sum.textContent = `Aur ${rest.length - 2} narak dekho — Saza + kyun (gore 🔞)`;
      more.append(sum);
      for (const h of rest.slice(2)) more.append(hellCard(h, byId, false));
      root.append(more);
    }
  }

  // QR (lazy — ticket-only chunk)
  const qrBox = el('div', '', 'card bmn-qr-box');
  qrBox.append(el('h2', 'Share karo, darao 😈'));
  const qrEl = el('div', '', 'bmn-qr-art');
  qrBox.append(qrEl);
  const linkP = el('p', '', 'muted');
  const link = document.createElement('a');
  link.href = window.location.href;
  link.textContent = window.location.href.slice(0, 80) + (window.location.href.length > 80 ? '…' : '');
  linkP.append(link);
  qrBox.append(linkP);
  const shareRow = el('div', '', 'bmn-share-row no-print');
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = 'Copy link 🔗';
  copyBtn.addEventListener('click', async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = 'Copied ✓';
    } catch {
      // clipboard blocked — select the link text as fallback
      const range = document.createRange();
      range.selectNodeContents(linkP);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      copyBtn.textContent = 'Select karke copy karo';
    }
  });
  shareRow.append(copyBtn);
  if ('share' in navigator) {
    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.textContent = 'Share… 📤';
    shareBtn.addEventListener('click', () => {
      const nav = navigator as Navigator & { share: (d: { title: string; url: string }) => Promise<void> };
      void nav.share({ title: 'BookMyNarak ticket', url: window.location.href }).catch(() => undefined);
    });
    shareRow.append(shareBtn);
  }
  qrBox.append(shareRow);
  root.append(qrBox);
  try {
    const { render } = await import('../qr/render');
    render(qrEl, window.location.href);
  } catch {
    qrEl.append(el('p', 'QR load nahi hua — link share karo.', 'muted'));
  }

  root.append(makeCta());
  root.append(makeDisclaimer());

  function hellCard(h: TicketHell, sinsById: Map<string, Sin>, expanded: boolean, hideTitle = false): HTMLElement {
    const card = el('div', '', 'card');
    if (!hideTitle) {
      const title = h.isRiver ? `${h.name_sa} 🌊 (Vaitarani river — foremost among hells)` : h.name_sa;
      card.append(el('h3', `${title} — ${h.count} paap`));
    }
    const gate = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = 'Saza + kyun dekho (gore 🔞)';
    gate.open = expanded;
    gate.append(sum);
    gate.append(el('p', `Saza: ${h.punishment_en}.`));
    gate.append(el('p', `Muddat: ${h.duration} (scriptural, vague).`, 'muted'));
    for (const sid of h.matchedSinIds) {
      const s = sinsById.get(sid);
      if (!s) continue;
      const line = el('p', '');
      const warn = s.severity === 'yellow' ? '⚠️ ' : '';
      const q = s.playful_hinglish || s.playful_en || s.canon;
      line.textContent = `${warn}${q} `;
      line.append(verseLink(s.verses[0]));
      gate.append(line);
      if (s.examples?.length) {
        gate.append(el('p', `e.g. ${s.examples.slice(0, 2).join(' • ')}`, 'muted bmn-examples'));
      }
    }
    card.append(gate);
    return card;
  }

  function makeCta(): HTMLElement {
    const wrap = el('div', '', 'card no-print');
    wrap.append(el('p', 'What is this? Apne paap gin ke apna Narak PNR nikalo 👇'));
    const a = document.createElement('a');
    a.href = `${import.meta.env.BASE_URL}?quiz=1`;
    const btn = document.createElement('button');
    btn.textContent = 'Make yours 🔥';
    a.append(btn);
    wrap.append(a);
    return wrap;
  }

  function makeDisclaimer(): HTMLElement {
    return el(
      'p',
      'Satire inspired by Garuda Purana (1911). Not religious advice. Nothing leaves your phone. Parody — no affiliation with any booking brand. 🔥',
      'muted',
    );
  }
}
