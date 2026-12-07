// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from './render';

describe('qr/render', () => {
  it('renders an SVG QR for a ticket URL', () => {
    const el = document.createElement('div');
    render(el, 'https://example.com/bookmynarak/?d=v1.AYIBxx');
    const svg = el.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-label')).toBe('Narak ticket QR code');
  });

  it('renders a 90-sin-scale URL (still low QR version)', () => {
    const el = document.createElement('div');
    const url = `https://ashishkumarshah.github.io/bookmynarak/?d=${'v1.' + 'A'.repeat(23)}`;
    expect(url.length).toBeLessThan(100);
    render(el, url);
    expect(el.querySelector('svg')).not.toBeNull();
  });

  it('oversize (>2000ch) → link-only fallback, no QR', () => {
    const el = document.createElement('div');
    render(el, 'x'.repeat(2001));
    expect(el.querySelector('svg')).toBeNull();
    expect(el.textContent).toMatch(/share the link/);
  });

  it('empty → hint, no throw', () => {
    const el = document.createElement('div');
    expect(() => render(el, '')).not.toThrow();
    expect(el.querySelector('svg')).toBeNull();
  });
});
