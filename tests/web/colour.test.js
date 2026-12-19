/**
 * The page accent, built from the clock's colour by accentFor().
 *
 * The promise is that every hue reads equally well, which is the reason the
 * accent is built in OKLCH at all. The surfaces below are the tokens in
 * web/src/app.css; change one there and this has to change with it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { accentFor, luminance, ACCENT_MIN_SAT } from '../../web/src/lib/colour.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const THEMES = {
  light: { dark: false, surfaces: ['#ffffff', '#f3f2ef', '#e9e8e4'], onAccent: '#ffffff' },
  dark: { dark: true, surfaces: ['#0f1114', '#181b20', '#1f2329'], onAccent: '#10131a' }
};

for (const [name, { dark, surfaces, onAccent }] of Object.entries(THEMES)) {
  test(`${name}: every hue meets WCAG AA against the page and its own text`, () => {
    let worst = Infinity;
    for (let hue = 0; hue < 360; hue++) {
      const accent = accentFor(hue, 100, dark);
      for (const s of [...surfaces, onAccent]) worst = Math.min(worst, contrast(accent, hex(s)));
    }
    assert.ok(worst >= 4.5, `worst contrast ${worst.toFixed(2)}`);
  });
}

test('the accent follows the hue', () => {
  const [r, , b] = accentFor(0, 100, false);
  assert.ok(r > b, 'red clock, reddish accent');
  const [r2, , b2] = accentFor(240, 100, false);
  assert.ok(b2 > r2, 'blue clock, bluish accent');
});

test('a white clock gives a neutral accent rather than its leftover hue', () => {
  const [r, g, b] = accentFor(0, ACCENT_MIN_SAT - 1, false);
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 2);
});

test('every channel stays a valid colour', () => {
  for (const dark of [false, true]) {
    for (let hue = 0; hue < 360; hue += 7) {
      for (const c of accentFor(hue, 100, dark)) assert.ok(c >= 0 && c <= 255);
    }
  }
});

test('a lit letter follows the hue and stays a valid colour in both themes', async () => {
  const { ledFor } = await import('../../web/src/lib/colour.js');
  for (const dark of [false, true]) {
    for (let hue = 0; hue < 360; hue += 7) {
      for (const c of ledFor(hue, dark)) assert.ok(c >= 0 && c <= 255);
    }
    const [r, , b] = ledFor(0, dark);
    assert.ok(r > b, 'red clock, red letters');
  }
});
