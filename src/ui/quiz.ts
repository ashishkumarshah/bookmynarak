import { buildTicket } from '../core/engine';
import type { Hell, Sin } from '../core/types';

const PAGE_SIZE = 15;
const STORE_KEY = 'bmn:selected:v1';
const NAV_TAGS = [
  { id: 'paisa', label: '💰 Paisa' },
  { id: 'khana', label: '🍛 Khana' },
  { id: 'dost', label: '👯 Dost' },
  { id: 'kaam', label: '💼 Kaam' },
  { id: 'bakwaas', label: '🗣️ Bakwaas' },
] as const;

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

  let query = '';
  let activeTag: string | null = null;
  let page = 0;

  root.textContent = '';
  root.append(el('h1', '🔥 BookMyNarak'));
  root.append(el('p', '2 min me apna Narak PNR nikalo. Tick your everyday paaps 👇', 'muted'));

  // Search + tag chips
  const controls = el('div', '', 'card');
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Search paap… (e.g. jhooth, daan, shaadi)';
  search.setAttribute('aria-label', 'Search sins');
  search.addEventListener('input', () => {
    query = search.value.trim().toLowerCase();
    page = 0;
    renderList();
  });
  controls.append(search);
  const chips = el('div', '', 'bmn-chips');
  const mkChip = (id: string | null, label: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(activeTag === id));
    b.addEventListener('click', () => {
      activeTag = id;
      page = 0;
      chips.querySelectorAll('button').forEach((c) => c.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      renderList();
    });
    return b;
  };
  chips.append(mkChip(null, '✨ Sab'));
  for (const t of NAV_TAGS) chips.append(mkChip(t.id, t.label));
  controls.append(chips);
  root.append(controls);

  const listSec = el('section', '', 'bmn-list');
  listSec.setAttribute('aria-live', 'polite');
  root.append(listSec);

  // Pager
  const pager = el('div', '', 'bmn-pager');
  root.append(pager);

  // Grave explorer (Red solemn, 2nd tap only)
  const reds = deck.sins.filter((s) => s.severity === 'red');
  const explorer = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = `Grave scriptural entries — no jokes, scholarly (${reds.length})`;
  explorer.append(summary);
  explorer.append(
    el('p', 'Solemn as-is from the Garuda Purana. Shown only on explicit opt-in, never joked.', 'muted'),
  );
  for (const s of reds) {
    const row = el('label', '', 'card');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = selected.has(s.id);
    box.setAttribute('aria-label', s.canon);
    box.addEventListener('change', () => {
      toggle(s.id, box.checked);
    });
    row.append(box);
    const txt = el('span', `${s.canon} — ${s.why} [${s.verses.join(', ')}]`);
    row.append(txt);
    explorer.append(row);
  }
  root.append(explorer);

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
    return deck.sins.filter((s) => {
      if (s.severity === 'red') return false;
      if (activeTag && !s.tags.includes(activeTag)) return false;
      if (query) {
        const hay = `${s.canon} ${s.playful_en} ${s.playful_hinglish} ${(s.examples ?? []).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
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
