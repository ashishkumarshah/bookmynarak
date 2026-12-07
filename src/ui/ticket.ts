/**
 * STUB — full ticket view lands in D2 (Closes #12) which replaces this file.
 * Exists so the D1 router typechecks and ?d= cold-loads keep working.
 */
export async function renderTicket(root: HTMLElement, param: string): Promise<void> {
  root.textContent = '';
  const h = document.createElement('h1');
  h.textContent = '🎫 BookMyNarak — ticket';
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = `Ticket payload: ${param.slice(0, 64)}${param.length > 64 ? '…' : ''}. Full view lands in D2.`;
  root.append(h, p);
}
