/**
 * theme
 * Light, dark, or whatever the system says - chosen per browser, not per
 * clock, so a phone can stay dark while the laptop beside it is light. Stored
 * in localStorage for that reason rather than in the clock's settings, which
 * would also have meant a fifth place to touch for one more field.
 *
 * Always writes a resolved data-theme="light"|"dark" onto <html>, "follow the
 * system" included. That is what lets app.css carry one dark block instead of
 * the same tokens twice, once under a media query and once under the
 * attribute.
 *
 * The accent is the clock's own colour, see accentFor() in colour.js. It has
 * to be recomputed when the theme changes, because each theme has its own
 * lightness for it - which is why the two live in one module.
 *
 * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
 * @version  1.0
 * @created  19.12.2026
 * @updated  19.12.2026
 */
import { accentFor, css } from './colour.js';

export const THEMES = ['light', 'dark', 'auto'];
const KEY = 'qlock-theme';

function stored() {
  try {
    const value = localStorage.getItem(KEY);
    if (THEMES.includes(value)) return value;
  } catch {
    // Storage switched off: the default it is.
  }
  return 'light';
}

let choice = $state(stored());
// What choice resolves to right now, for components that draw differently in
// the dark (the clock face in the colour tab).
let resolvedDark = $state(false);
let clockColour = null;
const system = window.matchMedia('(prefers-color-scheme: dark)');

const isDark = () => choice === 'dark' || (choice === 'auto' && system.matches);

function apply() {
  const root = document.documentElement;
  const dark = isDark();
  resolvedDark = dark;
  root.dataset.theme = dark ? 'dark' : 'light';
  if (clockColour) {
    root.style.setProperty('--accent', css(accentFor(clockColour.hue, clockColour.sat, dark)));
  }
}

system.addEventListener('change', apply);
apply();

/** Whether the page is dark right now, "follow the system" resolved. */
export const darkTheme = () => resolvedDark;

/** The stored choice: 'light', 'dark' or 'auto'. */
export const theme = () => choice;

export function setTheme(next) {
  if (!THEMES.includes(next)) return;
  choice = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Works for this visit, which is the most that can be had.
  }
  apply();
}

/** Takes the clock's hue and saturation as the page accent. */
export function setAccent(hue, sat) {
  clockColour = { hue, sat };
  apply();
}
