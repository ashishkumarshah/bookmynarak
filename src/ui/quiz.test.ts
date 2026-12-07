// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { renderQuiz } from './quiz';

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
});

function app(): HTMLElement {
  const n = document.getElementById('app');
  if (!n) throw new Error('no app');
  return n;
}

describe('quiz', () => {
  it('renders 7-per-page, progress, and sticky bar from data (no hard-coded sins)', async () => {
    await renderQuiz(app());
    const cards = app().querySelectorAll('section label.card');
    expect(cards.length).toBe(7);
    expect(app().textContent).toMatch(/Paap \d+–\d+ of \d+/);
    expect(app().textContent).toMatch(/0 paap → Swarga Waiting List/);
    expect(app().textContent).toMatch(/2 min me apna Narak PNR/);
  });

  it('checking a sin updates the live count via engine', async () => {
    await renderQuiz(app());
    const first = app().querySelector('section label.card input') as HTMLInputElement;
    first.checked = true;
    first.dispatchEvent(new Event('change', { bubbles: true }));
    expect(app().textContent).toMatch(/1 paap → 1 narak/);
  });

  it('refresh resumes from localStorage', async () => {
    await renderQuiz(app());
    const first = app().querySelector('section label.card input') as HTMLInputElement;
    first.checked = true;
    first.dispatchEvent(new Event('change', { bubbles: true }));
    await renderQuiz(app()); // re-mount = refresh
    const again = app().querySelector('section label.card input') as HTMLInputElement;
    expect(again.checked).toBe(true);
    expect(app().textContent).toMatch(/1 paap →/);
  });

  it('search narrows; red solemn stays in explorer only', async () => {
    await renderQuiz(app());
    const search = app().querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'jhooth';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    const cards = app().querySelectorAll('section label.card');
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThanOrEqual(7);
    // default list never shows red solemn entries
    expect(app().querySelector('section')?.textContent).not.toMatch(/Solemn entry/);
    // explorer holds them behind opt-in
    expect(app().querySelector('details')?.textContent).toMatch(/Grave scriptural entries/);
  });
});
