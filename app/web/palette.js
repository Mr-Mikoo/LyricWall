// Album art -> a small palette, worked out in OKLab so lightness is controllable.
const Palette = (() => {
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const gam = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)));
  const toLab = (r, g, b) => {
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b),
      m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b),
      s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const toRgb = ([L, a, b]) => {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)];
  };
  const css = lab => `rgb(${toRgb(lab).join(' ')})`;
  const chroma = c => Math.hypot(c[1], c[2]);
  const bgOf = (c, L, maxC, mono) => { // yellow turns olive when darkened, so lean it toward amber
    let h = Math.atan2(c[2], c[1]); const k = Math.min(maxC, chroma(c));
    if (h > .95 && h < 2.1) h = .95 + (h - .95) * .15;
    if (!mono) L -= .2 * Math.max(0, 1 - k / .06); // greys sit back when the cover has real colour
    return [L, Math.cos(h) * k, Math.sin(h) * k];
  };
  const at = (c, L, maxC) => { const k = chroma(c), f = k > maxC ? maxC / k : 1; return [L, c[1] * f, c[2] * f]; };

  function fromPixels(px) {
    const bins = new Map();
    for (let i = 0; i < px.length; i += 4) {
      const key = (px[i] >> 4) << 8 | (px[i + 1] >> 4) << 4 | px[i + 2] >> 4;
      const b = bins.get(key) || [0, 0, 0, 0];
      b[0]++; b[1] += px[i]; b[2] += px[i + 1]; b[3] += px[i + 2];
      bins.set(key, b);
    }
    const total = px.length / 4;
    const cands = [...bins.values()].map(([n, r, g, b]) => {
      const lab = toLab(r / n, g / n, b / n);
      return { lab, n, score: Math.sqrt(n / total) * (.15 + chroma(lab) * 5) };
    }).filter(c => c.n > total * .012).sort((a, b) => b.score - a.score);
    const picks = [];
    for (const min of [.16, .09, 0]) for (const c of cands) {
      if (picks.length === 4) break;
      if (!picks.includes(c.lab) && picks.every(p => Math.hypot(p[0] - c.lab[0], (p[1] - c.lab[1]) * 2, (p[2] - c.lab[2]) * 2) > min)) picks.push(c.lab);
    }
    for (let i = 0; picks.length < 4; i++) picks.push(picks[i] || [.4, 0, 0]);
    let L = 0, C = 0;
    for (const c of cands) { L += c.lab[0] * c.n / total; C += chroma(c.lab) * c.n / total; }
    return build(picks, L, C);
  }

  const far = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]) + chroma(a) * .3;

  function build(p, light, vivid) {
    // Backgrounds stay dark enough for pale lyrics and white icon labels.
    const pop = c => chroma(c) * (.3 + c[0]), accent = p.reduce((a, b) => pop(b) > pop(a) ? b : a);
    // A second colour that sits well away from the first in hue.
    const second = p.filter(c => c !== accent).reduce((a, b) => far(b, accent) > far(a, accent) ? b : a, accent);
    const mono = p.every(c => chroma(c) < .04), lift = Math.min(.08, light * .1);
    return {
      bg: [bgOf(p[0], .28 + lift, .13, mono), bgOf(p[1], .41 + lift, .17, mono), bgOf(p[2], .49 + lift, .18, mono), bgOf(p[3], .35 + lift, .15, mono)].map(c => toRgb(c).map(v => v / 255)),
      deep: css(at(p[0], .15, .04)), ink: css(at(accent, .96, .02)), accent: css(at(accent, .86, .15)), accent2: css(at(second, .8, .15)), paper: css(at(accent, .9, .035)), pen: css(at(second, .33, .1)),
      accentRgb: toRgb(at(accent, .82, .14)), glow: [at(accent, .78, .19), at(second, .62, .19)].map(c => toRgb(c).map(v => v / 255)),
      light, vivid: Math.min(1, vivid / .14)
    };
  }

  function fallback(seed) { // no artwork: a stable palette from the title
    let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const a = h % 360 * Math.PI / 180, mk = (d, c) => [.5, Math.cos(a + d) * c, Math.sin(a + d) * c];
    return build([mk(0, .1), mk(.7, .13), mk(1.5, .12), mk(-.5, .1)], .4, .09);
  }

  function fromHex(hex) { // the user's own colour, with neighbours around it
    const n = parseInt(hex.slice(1), 16), c = toLab(n >> 16, n >> 8 & 255, n & 255), k = Math.max(chroma(c), .02), a = Math.atan2(c[2], c[1]);
    const mk = (L, d, f) => [L, Math.cos(a + d) * k * f, Math.sin(a + d) * k * f];
    return build([mk(.5, -.35, .8), mk(c[0], 0, 1), mk(.6, .75, .9), mk(.45, -.8, .8)], .4, .11);
  }

  async function fromImage(src) {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 64, 64);
    return fromPixels(x.getImageData(0, 0, 64, 64).data);
  }
  return { fromImage, fromHex, fromPixels, fallback };
})();
if (typeof module !== 'undefined') module.exports = Palette;
