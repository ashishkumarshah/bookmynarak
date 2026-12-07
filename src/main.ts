import './styles.css';

/**
 * Router (D1): quiz by default; ticket (?d= / #d=) and demo (?demo=1) routes
 * lazy-load their heavy modules. Cold-scan ticket must work from URL alone.
 */

function getTicketParam(): string | null {
  const url = new URL(window.location.href);
  const q = url.searchParams.get('d');
  if (q) return q;
  const m = window.location.hash.match(/#d=([^&]+)/);
  if (m) {
    try {
      return decodeURIComponent(m[1]);
    } catch {
      return m[1];
    }
  }
  return null;
}

function el(tag: string, text: string, cls = ''): HTMLElement {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

async function boot(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;
  const params = new URLSearchParams(window.location.search);
  const ticket = getTicketParam();

  if (ticket || params.get('demo') === '1') {
    // Full ticket view lands in D2 — stub keeps ?d= cold-load routing proven.
    app.append(el('h1', '🎫 BookMyNarak — ticket'));
    app.append(el('p', 'Ticket view is loading…', 'muted'));
    try {
      const { renderTicket } = await import('./ui/ticket');
      await renderTicket(app, ticket ?? 'demo');
    } catch {
      app.append(el('p', 'Ticket view lands in D2. Your link is safe — come back soon.', 'muted'));
      const cta = document.createElement('a');
      cta.href = import.meta.env.BASE_URL;
      cta.textContent = 'Make yours →';
      app.append(cta);
    }
    return;
  }

  const { renderQuiz } = await import('./ui/quiz');
  await renderQuiz(app);
}

void boot();
