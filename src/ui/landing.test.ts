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
  });
});
