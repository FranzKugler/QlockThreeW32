/**
 * colour
 * The clock's hue and saturation, as a colour a browser can paint.
 *
 * Extracted from Color.svelte when a second screen needed it: the brightness
 * screen draws the colour each calibration point was taught in, and two copies
 * of a colour conversion is exactly the kind of thing that drifts apart and
 * then makes two screens disagree about the same clock.
 *
 * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
 * @version  2.2
 * @created  24.8.2026
 * @updated  24.8.2026
 */

/**
 * The same model the firmware uses: CHSV(hue, sat, 255) scaled by brightness,
 * which is a plain per-channel multiply - so brightness maps onto HSV value.
 *
 * Hue in degrees, saturation and value in per cent. Returns three floats in
 * 0..255, unrounded, because callers blend with them before painting.
 */
export function hsvRgb(h, s, v) {
  const S = s / 100;
  const V = v / 100;
  const c = V * S;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = V - c;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((part) => (part + m) * 255);
}

export const css = (rgb) => `rgb(${rgb.map(Math.round).join(' ')})`;

/*
 * The page's accent follows the clock's colour, so a clock set to amber gets
 * an amber page. That cannot be the clock's own RGB: full-value yellow on
 * white is unreadable, while full-value blue on the dark theme is nearly
 * invisible. Equal HSV lightness is wildly unequal *perceived* lightness.
 *
 * So the hue is taken over and the lightness is not: the accent is built in
 * OKLCH, whose L tracks perception, at one fixed L per theme. Every hue then
 * contrasts with the page by the same amount (tests/web/colour.test.js checks
 * all 360 against WCAG AA). Done here rather than with oklch() in the CSS
 * because a custom property cannot carry a fallback for a browser that does not
 * know oklch(): it is not validated until it is used, and then it is too late.
 */

/** Below this the clock is white, and its hue is a leftover nobody chose. */
export const ACCENT_MIN_SAT = 20;

const ACCENT = {
  light: { L: 0.5, C: 0.14 },
  dark: { L: 0.78, C: 0.12 }
};

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB in 0..255 to OKLab. Björn Ottosson's matrices. */
function oklab([r, g, b]) {
  const [R, G, B] = [r, g, b].map((c) => toLinear(c / 255));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}

/** OKLCH to linear sRGB, unclamped - out of gamut shows as a part outside 0..1. */
function linearFromOklch(L, C, hRad) {
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}

const inGamut = (rgb) => rgb.every((c) => c >= -1e-6 && c <= 1 + 1e-6);

/**
 * The accent for a clock colour and a theme, as an sRGB triple in 0..255.
 * Hue in degrees and saturation in per cent, as the clock stores them; `dark`
 * picks the theme. A chroma the screen cannot show is reduced until it can,
 * keeping lightness and hue - which is what keeps the contrast promise.
 */
export function accentFor(hue, sat, dark) {
  const { L, C } = dark ? ACCENT.dark : ACCENT.light;
  return fromHue(hue, L, sat < ACCENT_MIN_SAT ? 0 : C);
}

/*
 * A lit letter in the preview: the same hue, but as bright and saturated as
 * the face it sits on allows. Not the accent - that is held to text contrast,
 * and a letter that reads like body text does not look lit. Not the raw LED
 * colour either: full-value yellow on the white face of the light theme is
 * a letter nobody can find. Callers handle white (low saturation) themselves,
 * since what white looks like depends on the face.
 */
const LED = {
  light: { L: 0.62, C: 0.2 },
  dark: { L: 0.8, C: 0.17 }
};

export function ledFor(hue, dark) {
  const { L, C } = dark ? LED.dark : LED.light;
  return fromHue(hue, L, C);
}

/** The clock hue at an OKLCH lightness and chroma, chroma reduced into gamut. */
function fromHue(hue, L, C) {
  const [, a, b] = oklab(hsvRgb(((hue % 360) + 360) % 360, 100, 100));
  const h = Math.atan2(b, a);

  let chroma = C;
  if (!inGamut(linearFromOklch(L, chroma, h))) {
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(linearFromOklch(L, mid, h))) lo = mid;
      else hi = mid;
    }
    chroma = lo;
  }
  return linearFromOklch(L, chroma, h).map((c) => 255 * toGamma(Math.min(1, Math.max(0, c))));
}

/** WCAG relative luminance of an sRGB triple in 0..255. */
export function luminance(rgb) {
  const [R, G, B] = rgb.map((c) => toLinear(c / 255));
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}
