// Decides how a song should look: which scene, and which particles.
const Mood = (() => {
  // Whole words (English, Turkish, Spanish). A trailing * matches any ending.
  const THEMES = {
    rain: 'rain* storm* thunder* tear tears cry crying cried umbrella yağmur* gözyaş* ağla* lluvia llorar lágrimas',
    embers: 'fire* burn* flame* hell blaze ash ashes ateş* yan* alev* fuego arder llamas',
    stars: 'star stars night* moon* midnight sky galaxy space dream* gece* yıldız* gökyüzü rüya* noche* luna estrella* cielo sueño*',
    snow: 'snow* winter* cold ice frozen christmas kar kış* soğuk* nieve invierno frío',
    petals: 'love* heart* kiss* rose* flower* bloom* baby darling aşk* sev* kalp* kalb* çiçek* gül amor corazón beso* flor*',
    bubbles: 'ocean* sea wave* water river* swim* drown* blue deniz* dalga* mavi mar agua olas'
  };
  const rules = Object.entries(THEMES).map(([k, v]) => {
    const words = v.split(' ');
    return [k, new Set(words.filter(w => !w.endsWith('*'))), words.filter(w => w.endsWith('*')).map(w => w.slice(0, -1))];
  });
  function theme(title, lines) {
    const score = {};
    const add = (text, weight) => {
      for (const w of text.toLowerCase().match(/[\p{L}\p{M}]+/gu) || [])
        for (const [k, set, pre] of rules) if (set.has(w) || pre.some(p => w.startsWith(p))) score[k] = (score[k] || 0) + weight;
    };
    add(title, 4); lines.forEach(l => add(l, 1));
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] >= Math.min(3, Math.max(2, lines.length * .1)) ? best[0] : 'dust';
  }

  // Words per second while someone is singing: ballads ~1, rap 4+.
  function density(lines) {
    let words = 0, secs = 0;
    for (let i = 0; i + 1 < lines.length; i++) {
      const n = count(lines[i].x); if (!n) continue;
      words += n; secs += Math.min(lines[i + 1].t - lines[i].t, 6);
    }
    return secs > 5 ? clamp((words / secs - .7) / 2.8) : .45;
  }
  const count = s => /[\u3040-\u30ff\u4e00-\u9fff]/.test(s) ? s.length / 2.2 : (s.match(/\S+/g) || []).length;
  const width = s => [...s].reduce((n, c) => n + (c > '\u2e80' ? 2 : 1), 0);
  const clamp = v => Math.min(1, Math.max(0, v));

  // Follows the sound itself. Everything is relative to recent peaks, so volume doesn't matter.
  class Ear {
    constructor() { this.peak = [.02, .02, .02]; this.slow = [0, 0, 0]; this.reset(); this.beat = 0; this.level = [0, 0, 0]; }
    reset() { this.heard = 0; this.punch = 0; this.bright = 0; }
    push(bands, dt) {
      const n = bands.map((v, i) => { this.peak[i] = Math.max(v, this.peak[i] * Math.exp(-dt / 25), .002); return v / this.peak[i]; });
      const sum = bands[0] + bands[1] + bands[2];
      const hit = clamp((n[0] - this.slow[0]) * 1.8 - .12), snap = clamp((n[2] - this.slow[2]) * 1.5 - .15);
      n.forEach((v, i) => this.slow[i] += (v - this.slow[i]) * Math.min(1, dt / .13));
      this.beat = Math.max(hit, this.beat * Math.exp(-dt / .16));
      this.level = n;
      if (sum < .003) return;
      this.heard += dt;
      const k = Math.min(1, dt / Math.min(12, Math.max(1, this.heard)));
      this.punch += (hit + snap * .7 - this.punch) * k;
      this.bright += (bands[2] / sum - this.bright) * k;
    }
    get energy() { return clamp(this.punch * 2.6 + this.bright * 1.5); }
  }

  const sceneFor = e => e < .4 ? 'calm' : e < .6 ? 'glow' : 'bold';
  // Each energy level has a few looks; a song keeps its own, nudged by what it is about.
  const LOOKS = { calm: ['calm', 'cardawn', 'carblue', 'girlwoods', 'girlblossom', 'girlrain', 'girlmoon', 'girlsky', 'aurora', 'lanterns', 'train', 'koi', 'galaxy', 'typewriter', 'film', 'notebook', 'lofi', 'velvet', 'sakura', 'sumi', 'sea', 'snowland', 'deep', 'comet', 'ending', 'skyline', 'mccherry', 'mcnight', 'mctoast', 'mcsign'], glow: ['glow', 'carnight', 'carcoast', 'cartokyo', 'cargarage', 'girlbeach', 'girlstreet', 'girlnight', 'girldream', 'girlmeadow', 'girlposter', 'girlcover', 'girlmag', 'fireworks', 'papercut', 'glass', 'windows', 'receipt', 'chat', 'vinyl', 'neon', 'opening', 'y2k', 'game', 'shoujo', 'torii', 'idol', 'magical', 'karaoke', 'vhs', 'eyecatch', 'mcday', 'mccave', 'mcenchant', 'mcend'],
    bold: ['edit', 'cartunnel', 'carsmoke', 'carposter', 'cartach', 'girlecho', 'girlcyber', 'girlmanga', 'girlrose', 'girlduo', 'kaleido', 'ledboard', 'terminal', 'phonk', 'manga', 'cyber', 'title', 'warp', 'bold', 'cutout', 'retro', 'aura', 'slash', 'circle', 'mecha', 'eclipse', 'storm', 'mcnether', 'mcsplash'] };
  const HINT = { rain: ['girlrain', 'cartokyo', 'girlstreet', 'lofi', 'skyline', 'neon', 'vhs', 'cyber', 'storm'], stars: ['galaxy', 'aurora', 'girlmoon', 'fireworks', 'sakura', 'comet', 'mcnight', 'mcend', 'skyline', 'opening', 'magical', 'warp', 'circle'], petals: ['girlblossom', 'girldream', 'girlrose', 'girlsky', 'velvet', 'sakura', 'chat', 'shoujo', 'karaoke', 'mccherry', 'edit'],
    snow: ['girlwoods', 'aurora', 'snowland', 'mctoast', 'film', 'opening', 'storm'], embers: ['lanterns', 'carsmoke', 'torii', 'phonk', 'aura', 'eclipse', 'slash', 'mcnether'], bubbles: ['girlbeach', 'koi', 'deep', 'sea', 'vinyl'] };
  function lookFor(tier, key, theme, avoid, allowed) {
    let h = 5381; for (const c of key) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
    h = Math.imul(h ^ h >>> 16, 0x45d9f3b) >>> 0; h = (h ^ h >>> 15) >>> 0; // spread similar titles apart
    const ok = l => !allowed || !allowed.length || allowed.includes(l); let pool = LOOKS[tier].filter(ok); if (!pool.length) pool = Object.values(LOOKS).flat().filter(ok); if (!pool.length) pool = LOOKS[tier];
    const fits = (HINT[theme] || []).filter(l => pool.includes(l)), hint = fits[(h >>> 9) % (fits.length || 1)];
    if (hint && hint !== avoid && h % 5 < 2) return hint;
    const i = (h >>> 4) % pool.length; return pool[i] === avoid ? pool[(i + 1) % pool.length] : pool[i];
  }
  function energy(prior, ear) { // trust the audio more the longer we've listened
    const w = clamp((ear.heard - 3) / 12) * .68;
    return prior * (1 - w) + ear.energy * w;
  }
  return { theme, density, Ear, sceneFor, lookFor, LOOKS, energy, count, width, clamp };
})();
if (typeof module !== 'undefined') module.exports = Mood;
