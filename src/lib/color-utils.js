/** Calculating with colors: how different two look, and what a mix of them gives. */

/**
 * @param {string} hex - e.g. "FF0000"
 * @returns {{ r: number, g: number, b: number }}
 */
export function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

/** The amount of light, from 0 to 1, behind an sRGB channel. @param {number} channel - 0 to 255 */
function toLinear(channel) {
  const value = channel / 255;
  return value > 0.04045 ? Math.pow((value + 0.055) / 1.055, 2.4) : value / 12.92;
}

/**
 * @param {string} hex
 * @returns {{ L: number, a: number, b: number }}
 */
export function hexToLab(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rr = toLinear(r);
  const gg = toLinear(g);
  const bb = toLinear(b);

  let x = (rr * 0.4124564 + gg * 0.3575761 + bb * 0.1804375) / 0.95047;
  let y = (rr * 0.2126729 + gg * 0.7151522 + bb * 0.0721750) / 1.00000;
  let z = (rr * 0.0193339 + gg * 0.1191920 + bb * 0.9503041) / 1.08883;

  /** @param {number} t */
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x);
  y = f(y);
  z = f(z);

  return {
    L: 116 * y - 16,
    a: 500 * (x - y),
    b: 200 * (y - z),
  };
}

/**
 * Delta E 2000 (CIEDE2000) color difference between two LAB colors.
 * More perceptually accurate than CIE76, especially for blues and low-chroma colors.
 * Based on public domain implementation by Michel Leonard.
 * @param {{ L: number, a: number, b: number }} lab1
 * @param {{ L: number, a: number, b: number }} lab2
 * @param {number} [k_l] - How much to discount lightness: 2 makes it count half
 * @returns {number}
 */
export function deltaE(lab1, lab2, k_l = 1.0) {
  const k_c = 1.0, k_h = 1.0;
  let n = (Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b) + Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b)) * 0.5;
  n = n * n * n * n * n * n * n;
  n = 1.0 + 0.5 * (1.0 - Math.sqrt(n / (n + 6103515625.0)));
  const c_1 = Math.sqrt(lab1.a * lab1.a * n * n + lab1.b * lab1.b);
  const c_2 = Math.sqrt(lab2.a * lab2.a * n * n + lab2.b * lab2.b);
  let h_1 = Math.atan2(lab1.b, lab1.a * n), h_2 = Math.atan2(lab2.b, lab2.a * n);
  h_1 += 2.0 * Math.PI * (h_1 < 0.0);
  h_2 += 2.0 * Math.PI * (h_2 < 0.0);
  n = Math.abs(h_2 - h_1);
  if (Math.PI - 1E-14 < n && n < Math.PI + 1E-14) n = Math.PI;
  let h_m = (h_1 + h_2) * 0.5, h_d = (h_2 - h_1) * 0.5;
  if (Math.PI < n) {
    h_d += Math.PI;
    h_m += Math.PI;
  }
  const p = 36.0 * h_m - 55.0 * Math.PI;
  n = (c_1 + c_2) * 0.5;
  n = n * n * n * n * n * n * n;
  const r_t = -2.0 * Math.sqrt(n / (n + 6103515625.0))
    * Math.sin(Math.PI / 3.0 * Math.exp(p * p / (-25.0 * Math.PI * Math.PI)));
  n = (lab1.L + lab2.L) * 0.5;
  n = (n - 50.0) * (n - 50.0);
  const l = (lab2.L - lab1.L) / (k_l * (1.0 + 0.015 * n / Math.sqrt(20.0 + n)));
  const t = 1.0 + 0.24 * Math.sin(2.0 * h_m + Math.PI * 0.5)
    + 0.32 * Math.sin(3.0 * h_m + 8.0 * Math.PI / 15.0)
    - 0.17 * Math.sin(h_m + Math.PI / 3.0)
    - 0.20 * Math.sin(4.0 * h_m + 3.0 * Math.PI / 20.0);
  n = c_1 + c_2;
  const h = 2.0 * Math.sqrt(c_1 * c_2) * Math.sin(h_d) / (k_h * (1.0 + 0.0075 * n * t));
  const c = (c_2 - c_1) / (k_c * (1.0 + 0.0225 * n));
  return Math.sqrt(l * l + h * h + c * c + c * h * r_t);
}

/**
 * Even black paint reflects about this much light. Without it, a color channel of zero would
 * win over any amount of other paint.
 */
const SURFACE = 0.04;

/**
 * Estimate the color of mixed paint, with the Kubelka-Munk model on each of red, green and
 * blue. Unlike an average, this lets dark paint dominate, as it does on the palette. It is
 * only a rough guide: real paints differ in strength, and a hex does not record that.
 * @param {{ hex: string, parts: number }[]} paints
 * @returns {string}
 */
export function mixHex(paints) {
  const total = paints.reduce((sum, paint) => sum + paint.parts, 0);
  const colors = paints.map(({ hex, parts }) => ({ rgb: hexToRgb(hex), share: parts / total }));

  return /** @type {const} */ (['r', 'g', 'b']).map((channel) => {
    let absorption = 0;
    for (const { rgb, share } of colors) {
      const reflectance = SURFACE + (1 - SURFACE) * toLinear(rgb[channel]);
      absorption += share * (1 - reflectance) ** 2 / (2 * reflectance);
    }
    const reflectance = 1 + absorption - Math.sqrt(absorption ** 2 + 2 * absorption);
    const linear = Math.max(0, (reflectance - SURFACE) / (1 - SURFACE));
    const value = linear > 0.0031308 ? 1.055 * Math.pow(linear, 1 / 2.4) - 0.055 : linear * 12.92;
    return Math.round(value * 255).toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}

/**
 * Get contrast-safe text color for a background hex.
 * @param {string} hex
 * @returns {string}
 */
export function getContrastColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? "#111111" : "#FFFFFF";
}
