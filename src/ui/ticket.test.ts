// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { encodeTicket } from '../core/codec';
import deckOrder from '../../data/ordered_sin_ids.json';
import { renderTicket } from './ticket';

const ORDER = deckOrder as string[];

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
});

function app(): HTMLElement {
  const n = document.getElementById('app');
  if (!n) throw new Error('no app');
  return n;
}

describe('ticket', () => {
  it('valid ticket: PNR + headline hell + QR svg', async () => {
    const param = encodeTicket(['repay-debt-no', 'take-back-gift'], ORDER);
    await renderTicket(app(), param);
    expect(app().textContent).toMatch(/YAMA-V1-[0-9A-V]{4}/);
    expect(app().textContent).toMatch(/Vaitara/);
    expect(app().querySelector('svg')).not.toBeNull();
  });

  it('deterministic PNR: same sins ⇒ same PNR', async () => {
    const a = encodeTicket(['repay-debt-no', 'take-back-gift'], ORDER);
    const b = encodeTicket(['take-back-gift', 'repay-debt-no'], ORDER);
    await renderTicket(app(), a);
    const pnrA = app().textContent?.match(/YAMA-V1-[0-9A-V]{4}/)?.[0];
    await renderTicket(app(), b);
    const pnrB = app().textContent?.match(/YAMA-V1-[0-9A-V]{4}/)?.[0];
    expect(pnrA).toBe(pnrB);
  });

  it('empty selection ⇒ Swarga Waiting List', async () => {
    await renderTicket(app(), encodeTicket([], ORDER));
    expect(app().textContent).toMatch(/Swarga Waiting List/);
  });

  it('invalid link ⇒ friendly error + CTA, no crash', async () => {
    await renderTicket(app(), 'garbage!!!');
    expect(app().textContent).toMatch(/Ticket fat gaya/);
    expect(app().querySelector('a[href]')).not.toBeNull();
  });

  it('unknown version ⇒ friendly error', async () => {
    await renderTicket(app(), 'v9.AYIBxx');
    expect(app().textContent).toMatch(/Ticket fat gaya/);
  });

  it('malicious ?d= renders inert (no script/img executes)', async () => {
    await renderTicket(app(), 'v1.<img src=x onerror=alert(1)>');
    expect(app().querySelector('img')).toBeNull();
    expect(app().querySelector('script')).toBeNull();
    expect(app().textContent).toMatch(/Ticket fat gaya/);
  });

  it('demo renders without storage', async () => {
    await renderTicket(app(), 'demo');
    expect(app().textContent).toMatch(/YAMA-V1-[0-9A-V]{4}/);
    expect(app().querySelector('svg')).not.toBeNull();
  });
});
