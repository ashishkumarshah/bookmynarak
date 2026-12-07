// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { renderLanding } from './landing';

describe('landing', () => {
  it('explains in 15s: hero + 3 steps + start + demo + disclaimer', () => {
    document.body.innerHTML = '<div id="app"></div>';
    const app = document.getElementById('app') as HTMLElement;
    renderLanding(app);
    const text = app.textContent ?? '';
    expect(text).toMatch(/We are all going to hell/);
    expect(text).toMatch(/Kaise kaam karta hai/);
    expect(app.querySelector('a[href*="?quiz=1"]')).not.toBeNull();
    expect(app.querySelector('a[href*="?demo=1"]')).not.toBeNull();
    expect(text).toMatch(/Not religious advice/);
    expect(text).toMatch(/Nothing leaves your phone/);
    // #2 no hard-coded double numbering inside <ol>
    const items = [...app.querySelectorAll('ol li')].map((li) => li.textContent ?? '');
    expect(items.length).toBe(3);
    for (const t of items) expect(t).not.toMatch(/^[123]\.\s/);
    // #6 no inline margin hack on demo CTA
    const demo = app.querySelector('a[href*="?demo=1"]') as HTMLAnchorElement;
    expect(demo.style.marginLeft).toBe('');
  });
});
