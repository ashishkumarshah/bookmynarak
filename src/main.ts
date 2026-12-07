import './styles.css';

/**
 * A1 router stub — proves the deep-link contract before C1/C2/D2 exist.
 * - `?d=<payload>` primary, `#d=<payload>` fallback (see CONTRACTS.md / A2).
 * - `?demo=1` renders the demo stub without storage.
 * - Ticket rendering itself lands in D2; here we only prove cold-load routing
 *   works from URL alone and that heavy modules stay lazy (dynamic import).
 */

function getTicketParam(): string | null {
  const url = new URL(window.location.href);
  const q = url.searchParams.get('d');
  if (q) return q;
  // #d= fallback (e.g. clients that strip query on scan)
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
  n.textContent = text; // textContent-only rule: never innerHTML for data fields
  if (cls) n.className = cls;
  return n;
}

async function boot(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;
  const params = new URLSearchParams(window.location.search);
  const ticket = getTicketParam();
  const demo = params.get('demo') === '1';

  if (ticket) {
    app.append(el('h1', '🎫 BookMyNarak — ticket'));
    app.append(el('p', `Ticket payload: ${ticket.slice(0, 64)}${ticket.length > 64 ? '…' : ''} (${ticket.length} chars)`, 'muted'));
    app.append(el('p', 'Full ticket view lands in D2 (engine + codec + QR). This stub proves ?d= / #d= cold-load routing works.', 'muted'));
    // Prove laziness: codec + data load ONLY on the ticket route.
    const info = el('p', 'Loading ticket modules…', 'muted');
    app.append(info);
    try {
      await import('./core/engine');
      info.textContent = 'Ticket modules reachable (engine present).';
    } catch {
      info.textContent = 'Ticket modules not yet built (expected until C1/C2 land).';
    }
    const cta = document.createElement('a');
    cta.href = import.meta.env.BASE_URL;
    cta.textContent = 'Make yours →';
    app.append(cta);
    return;
  }

  if (demo) {
    app.append(el('h1', '🎫 Demo ticket (stub)'));
    app.append(el('p', 'Full demo ticket lands in D3 (?demo=1 fixed sin set).', 'muted'));
    return;
  }

  // Landing / quiz placeholder (D1/D3 flesh this out).
  app.append(el('h1', '🔥 BookMyNarak'));
  app.append(el('p', 'We are all going to hell — find yours. 2 min me apna Narak PNR nikalo.'));
  const start = document.createElement('a');
  start.href = `${import.meta.env.BASE_URL}?demo=1`;
  const btn = document.createElement('button');
  btn.textContent = 'View demo ticket';
  start.append(btn);
  app.append(start);
  app.append(el('p', 'Scaffold (A1): routing + CSP + lazy modules proven. Quiz in D1, ticket in D2.', 'muted'));
}

void boot();
