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
    // #15 back + hint dead-end
    expect(app().textContent).toMatch(/Back to home/);
    expect(app().textContent).toMatch(/Hint:/);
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
    // #8 single headline (H2 only, no duplicate H3 for headline card)
    const h2s = [...app().querySelectorAll('h2')].map((h) => h.textContent ?? '');
    expect(h2s.filter((t) => t.startsWith('Headline Narak')).length).toBe(1);
    // #10 unified torment disclosure
    const sums = [...app().querySelectorAll('summary')].map((s) => s.textContent ?? '');
    expect(sums.filter((t) => t.includes('Punishment')).length).toBeGreaterThan(0);
    expect(sums.join('|')).not.toMatch(/Torment details/);
    // #9 copy/share + QR hooks
    expect(app().querySelector('.bmn-qr-art')).not.toBeNull();
    expect(app().textContent).toMatch(/Copy link/);
    // everyday examples replace scholarly why
    expect(app().querySelector('.bmn-examples')).not.toBeNull();
    expect(app().querySelector('.bmn-why')).toBeNull();
    expect(app().textContent).toMatch(/e\.g\./);
    expect(app().textContent).not.toMatch(/Pay up before the noose/);
  });

  it('grave entry shares ticket layout: canon + verse + plain e.g., no jokes', async () => {
    const param = encodeTicket(['slay-cow', 'repay-debt-no'], ORDER);
    await renderTicket(app(), param);
    expect(app().textContent).toMatch(/slays a cow/);
    expect(app().textContent).toMatch(/ch04:5/);
    expect(app().textContent).toMatch(/Gau ki hatya karna/);
    expect(app().querySelector('.bmn-examples')).not.toBeNull();
  });
});
