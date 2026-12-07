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

/** Landing (D3): 15-second explainer + Start + demo. No storage needed. */
export function renderLanding(root: HTMLElement): void {
  root.textContent = '';
  const base = import.meta.env.BASE_URL;

  root.append(el('h1', '🔥 BookMyNarak'));
  root.append(el('p', 'We are all going to hell — find yours. 2 min me apna Narak PNR nikalo.'));

  const steps = el('div', '', 'card');
  steps.append(el('h2', 'Kaise kaam karta hai?'));
  const ol = document.createElement('ol');
  for (const s of [
    '1. Apne everyday paap tick karo (90 paap, 2 min)',
    '2. Narak ticket + QR pao — kaunsa narak, kyun, kitni muddat',
    '3. QR share karo — scanner seedha ticket kholega, no app needed',
  ]) {
    const li = document.createElement('li');
    li.textContent = s;
    ol.append(li);
  }
  steps.append(ol);
  root.append(steps);

  const ctaRow = el('div', '', 'card no-print');
  const start = document.createElement('a');
  start.href = `${base}?quiz=1`;
  const startBtn = document.createElement('button');
  startBtn.textContent = 'Start — mere paap gino 😈';
  start.append(startBtn);
  const demo = document.createElement('a');
  demo.href = `${base}?demo=1`;
  demo.style.marginLeft = '8px';
  const demoBtn = document.createElement('button');
  demoBtn.textContent = 'View demo ticket 🎫';
  demo.append(demoBtn);
  ctaRow.append(start, demo);
  root.append(ctaRow);

  root.append(
    el(
      'p',
      'Satire inspired by the Garuda Purana (1911 Wood/Subrahmanyam translation). Not religious advice — full text in GarudaPurana/. Nothing leaves your phone. 13+: hell torments (gore).',
      'muted',
    ),
  );
}
