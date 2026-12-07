import { buildTicket } from '../core/engine';
import type { Hell, Sin } from '../core/types';

const PAGE_SIZE = 15;
const STORE_KEY = 'bmn:selected:v1';

interface Deck {
  hells: Hell[];
  sins: Sin[];
  orderedIds: string[];
}

async function loadDeck(): Promise<Deck> {
  const [hellsMod, sinsMod, orderMod] = await Promise.all([
    import('../../data/hells.json'),
    import('../../data/sins.json'),
    import('../../data/ordered_sin_ids.json'),
  ]);
  const sins = sinsMod.default as Sin[];
  return {
    hells: hellsMod.default as Hell[],
    sins,
    orderedIds: (orderMod.default as string[]) ?? sins.map((s) => s.id),
  };
}

function loadSelected(): Set<string> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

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

/** Mount the questionnaire. All strings from data — no hard-coded sins. */
export async function renderQuiz(root: HTMLElement): Promise<void> {
  root.textContent = '';
  root.append(el('p', 'Paap load ho rahe hain…', 'muted bmn-loading'));

  const deck = await loadDeck();
  const ctx = { hells: deck.hells, sins: deck.sins };
  const selected = loadSelected();
  // Drop ids that no longer exist (deck edits).
  for (const id of [...selected]) {
    if (!deck.sins.some((s) => s.id === id)) selected.delete(id);
  }

  // Shuffle display order on every load (Fisher-Yates).
  // Display-only: codec/PNR still use canon orderedIds, engine is order-free.
  const display = [...deck.sins];
  for (let i = display.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [display[i], display[j]] = [display[j], display[i]];
  }

  let page = 0;

  root.textContent = '';
  root.append(el('h1', '🔥 BookMyNarak'));
  root.append(el('p', '2 min me apna Narak PNR nikalo. Tick your everyday paaps 👇', 'muted'));

  const listSec = el('section', '', 'bmn-list');
  listSec.setAttribute('aria-live', 'polite');
  root.append(listSec);

  // Pager
  const pager = el('div', '', 'bmn-pager');
  root.append(pager);

  // Sticky bottom bar
  const bar = el('div', '', 'card bmn-bar');
  bar.style.position = 'sticky';
  bar.style.bottom = '8px';
  const count = el('p', '', '');
  count.setAttribute('aria-live', 'polite');
  const cta = document.createElement('button');
  cta.type = 'button';
  cta.textContent = 'Get my Narak ticket 🎫';
  cta.addEventListener('click', async () => {
    const { encodeTicket } = await import('../core/codec');
    const param = encodeTicket([...selected], deck.orderedIds);
    window.location.assign(`${import.meta.env.BASE_URL}?d=${param}`);
  });
  bar.append(count, cta);
  root.append(bar);

  root.append(
    el(
      'p',
      'Satire inspired by Garuda Purana (1911). Not religious advice. Nothing leaves your phone. 13+ (hell descriptions).',
      'muted',
    ),
  );

  const persist = (): void => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify([...selected]));
    } catch {
      /* storage full/blocked — quiz still works for the session */
    }
  };

  function toggle(id: string, on: boolean): void {
    if (on) selected.add(id);
    else selected.delete(id);
    persist();
    updateBar();
  }

  function updateBar(): void {
    const { ticket } = buildTicket([...selected], ctx);
    const nHells = ticket.result === 'narak' ? ticket.hells.length : 0;
    const dest = ticket.result === 'narak' ? `${nHells} narak` : 'Swarga Waiting List';
    count.textContent = `${selected.size} paap → ${dest} 🔥`;
  }

  function visible(): Sin[] {
    return display;
  }

  function renderList(): void {
    listSec.textContent = '';
    pager.textContent = '';
    const items = visible();
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    page = Math.min(page, pages - 1);
    const slice = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    const progWrap = el('div', '', 'bmn-progress-wrap');
    const prog = el('p', `Paap ${items.length === 0 ? 0 : page * PAGE_SIZE + 1}–${page * PAGE_SIZE + slice.length} of ${items.length}`, 'muted');
    prog.id = 'bmn-progress';
    prog.setAttribute('aria-live', 'polite');
    progWrap.append(prog);
    const bar = document.createElement('progress');
    bar.max = Math.max(1, items.length);
    bar.value = page * PAGE_SIZE + slice.length;
    bar.setAttribute('aria-label', `Progress: ${prog.textContent}`);
    progWrap.append(bar);
    listSec.append(progWrap);

    if (slice.length === 0) {
      listSec.append(el('p', 'Koi paap nahi mila — search badlo ya filter hatao.', 'muted'));
    }
    slice.forEach((s, i) => {
      const n = page * PAGE_SIZE + i + 1;
      const row = el('label', '', 'card');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = selected.has(s.id);
      box.setAttribute('aria-label', `Question ${n} of ${items.length}: ${s.canon}`);
      box.addEventListener('change', () => toggle(s.id, box.checked));
      row.append(box);
      // All 90 share one layout: question line + e.g. examples.
      // Red grave entries keep scholarly wording (canon, no jokes) — same structure.
      const q = s.playful_hinglish || s.playful_en || s.canon;
      const warn = s.severity === 'yellow' ? '⚠️ ' : '';
      row.append(el('span', `${warn}${q}`));
      if (s.examples?.length) {
        const exList = document.createElement('ul');
        exList.className = 'bmn-examples muted';
        for (const ex of s.examples.slice(0, 2)) {
          const li = document.createElement('li');
          li.textContent = `e.g. ${ex}`;
          exList.append(li);
        }
        row.append(exList);
      }
      listSec.append(row);
    });

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.textContent = '← Back';
    prev.disabled = page === 0;
    prev.addEventListener('click', () => {
      page -= 1;
      renderList();
    });
    const next = document.createElement('button');
    next.type = 'button';
    next.textContent = items.length > 0 && page >= pages - 1 ? 'Done ✓' : 'Next →';
    next.disabled = items.length === 0;
    next.addEventListener('click', () => {
      if (page < pages - 1) {
        page += 1;
        renderList();
      } else {
        cta.focus();
      }
    });
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip all → ticket';
    skip.addEventListener('click', () => cta.click());
    pager.append(prev, next, skip);
    updateBar();
  }

  updateBar();
  renderList();
}
