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
  it('renders 15-per-page, progress, and sticky bar from data (no hard-coded sins)', async () => {
    await renderQuiz(app());
    const cards = app().querySelectorAll('section label.card');
    expect(cards.length).toBe(15);
    expect(app().textContent).toMatch(/Paap \d+–\d+ of \d+/);
    expect(app().textContent).toMatch(/0 paap → Swarga Waiting List/);
    expect(app().textContent).toMatch(/2 min me apna Narak PNR/);
    // #7 progress + polite live region
    expect(app().querySelector('progress')).not.toBeNull();
    expect(app().querySelector('#bmn-progress')?.getAttribute('aria-live')).toBe('polite');
    expect(app().querySelector('section.bmn-list')?.getAttribute('aria-live')).toBe('polite');
    // #5 sticky hook; no search/filter controls
    expect(app().querySelector('input[type="search"]')).toBeNull();
    expect(app().querySelector('.bmn-chips')).toBeNull();
    expect(app().querySelector('.bmn-bar')).not.toBeNull();
    // everyday examples replace scholarly why
    expect(app().querySelector('section label.card .bmn-examples')).not.toBeNull();
    expect(app().querySelector('section label.card .bmn-why')).toBeNull();
    expect(app().textContent).toMatch(/e\.g\./);
    expect(app().textContent).not.toMatch(/Dakshina, not loot/);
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
    expect(app().textContent).toMatch(/1 paap →/);
    await renderQuiz(app()); // re-mount = refresh (reshuffled, selection persists by id)
    expect(app().textContent).toMatch(/1 paap →/);
  });

  it('no search controls; grave entries share the same layout, paged', async () => {
    await renderQuiz(app());
    // no search/filter UI — straight shuffled list
    expect(app().querySelector('input[type="search"]')).toBeNull();
    expect(app().querySelector('.bmn-chips')).toBeNull();
    // grave scriptural entries share the same card layout — canon + plain e.g. examples, no jokes
    expect(app().querySelector('details')).toBeNull();
    expect(app().querySelectorAll('section label.card').length).toBe(15);
    expect(app().querySelectorAll('section label.card .bmn-examples').length).toBe(15);
    expect(app().textContent).toMatch(/e\.g\./);
    expect(app().textContent).not.toMatch(/Solemn entry/);
    // pager advances through the deck
    const next = [...app().querySelectorAll('.bmn-pager button')].find((b) =>
      b.textContent?.includes('Next'),
    ) as HTMLButtonElement;
    next.click();
    expect(app().querySelectorAll('section label.card').length).toBe(15);
    expect(app().textContent).toMatch(/Paap 16–30 of 90/);
    // grave entry appears somewhere across the shuffled pages
    let seen = app().textContent ?? '';
    for (let p = 0; p < 5 && !/slays a Brahmin/.test(seen); p += 1) {
      const nxt = [...app().querySelectorAll('.bmn-pager button')].find((b) =>
        b.textContent?.includes('Next'),
      ) as HTMLButtonElement;
      nxt.click();
      seen += app().textContent ?? '';
    }
    expect(seen).toMatch(/slays a Brahmin/);
  });
});
