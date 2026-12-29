// Draws the current line in whichever scene is active.
class LyricView {
  constructor(stage) { this.stage = stage; this.scene = 'glow'; this.lines = []; this.plain = null; this.track = {}; this.key = null; }
  set({ lines, plain, track }) { this.lines = lines; this.plain = plain; this.track = track; this.redraw(); }
  // New lines for the same song, for instance words that were just heard. What is on screen stays unless it changed.
  swap(lines) {
    const i = this.key && this.key[0] === 'l' ? +this.key.slice(1) : -1, was = this.lines, now = lines[i], same = this.lines.length && this.view && (i < 0 || now && was[i] && now.x === was[i].x && Math.abs(now.t - was[i].t) < 1.5) && was.every((l, k) => k > i || lines[k] && lines[k].x === l.x);
    this.lines = lines; if (!same) { this.redraw(); return; }
    if (this.stacks) { this.view.querySelector('.col')?.remove(); this.key = null; }
  }
  static CENTRED = ['aura', 'sumi', 'slash', 'circle', 'sea', 'mecha', 'shoujo', 'eyecatch', 'torii', 'idol', 'skyline', 'snowland', 'eclipse', 'vhs', 'magical', 'deep', 'comet', 'karaoke', 'storm',
    'aurora', 'galaxy', 'fireworks', 'lanterns', 'papercut', 'kaleido', 'train', 'koi', 'glass', 'ledboard', 'windows',
    'mcday', 'mcnight', 'mccherry', 'mccave', 'mcnether', 'mcend', 'mcsign', 'mctoast', 'mcenchant', 'mcsplash'];
  get stacks() { return ['glow', 'vinyl', 'ending'].includes(this.scene); }
  setScene(s) { if (s !== this.scene) { this.scene = s; this.redraw(); } }
  redraw() { for (const v of this.stage.querySelectorAll('.view:not(.out)')) this.leave(v, 600); this.view = null; this.key = null; this.last = null; }
  leave(el, ms) { el.classList.add('out'); setTimeout(() => el.remove(), ms); }

  // Seconds a line is really being sung, since the next one may be far away.
  sung(i) {
    const l = this.lines[i], next = this.lines[i + 1];
    const natural = Mood.count(l.x) * .42 + .9;
    return Math.min(next ? next.t - l.t : natural, natural);
  }
  static at(lines, t) { let lo = 0, hi = lines.length; while (lo < hi) { const m = lo + hi >> 1; lines[m].t <= t ? lo = m + 1 : hi = m; } return lo - 1; }

  // Which thing should be on screen at time t.
  want(t) {
    if (this.plain) return { kind: 'plain', key: 'plain' };
    const L = this.lines, i = LyricView.at(L, t + .12);
    if (!L.length) return { kind: 'card', key: 'card' };
    if (i < 0) return L[0].t - t > 2.5 ? { kind: 'card', key: 'card' } : { kind: 'none', key: 'wait' };
    const next = L[i + 1], gap = next ? next.t - L[i].t : 1e9, end = L[i].t + this.sung(i) + 2.2;
    const over = !L[i].x || (gap > 7 && t > end);
    if (over && gap > 14 && (!next || next.t - t > 3)) return { kind: 'card', key: 'card' + i };
    if (over) return { kind: 'none', key: 'rest' + i, i };
    return { kind: 'line', key: 'l' + i, i };
  }

  update(t) {
    const w = this.want(t);
    if (w.kind === 'plain') { this.credits(t); return w; }
    if (this.scene === 'chat') this.typing(t, w);
    if (w.key === this.key) return w;
    this.key = w.key;
    if (!this.view) { this.view = this.el('div', 'view ' + this.scene + (LyricView.CENTRED.includes(this.scene) ? ' c' : '') + (this.scene.startsWith('mc') ? ' mc' : '') + (this.scene.startsWith('girl') ? ' g' : '') + (this.scene.startsWith('car') ? ' k' : '')); this.stage.append(this.view); }
    const stack = this.stacks, keeps = this.scene === 'chat' || this.scene === 'notebook';
    if (keeps) { this.pile(w, t); return w; }
    for (const c of this.view.querySelectorAll(stack ? '.card:not(.out)' : '.line:not(.out),.card:not(.out)')) this.scene === 'calm' || stack ? this.leave(c, 1200) : c.remove(); // only calm dissolves; elsewhere two lines would collide
    if (stack) this.stackTo(w);
    if (w.kind === 'card') this.card();
    if (w.kind === 'line' && !stack) ({ bold: () => this.poster(w.i, t), cutout: () => this.scraps(w.i, t), title: () => this.poster(w.i, t), edit: () => this.slams(w.i, t) }[this.scene] || (() => this.single(w.i, t)))();
    return w;
  }

  el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  words(text) {
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(text) && !/\s/.test(text.trim())) return text.match(/.{1,2}/gu) || [];
    return text.trim().split(/\s+/);
  }
  // Appends word spans, each timed across the part of the line being sung.
  fill(parent, words, i, t, from = 0, total = words.join('').length) {
    const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(this.lines[i].x), span = this.sung(i) * .8, late = Math.max(0, t - this.lines[i].t);
    let seen = from;
    words.forEach((w, k) => {
      const s = this.el('span', 'w', w); s.style.setProperty('--d', (seen / Math.max(1, total) * span - late).toFixed(2) + 's');
      parent.append(s); if (!cjk && k < words.length - 1) parent.append(' ');
      seen += w.length;
    });
    return seen;
  }

  single(i, t) {
    const l = this.el('div', 'line'); l.dir = 'auto';
    const [min, max] = { calm: [3.1, 6.2], neon: [3.6, 7.6], film: [2.5, 3.1], retro: [3.2, 6.8], manga: [2.9, 5.6], opening: [3, 5.4], phonk: [4.6, 10], cyber: [3, 6], y2k: [3.6, 7.4], sakura: [4, 7.6], warp: [3, 6.4], lofi: [2.9, 5], velvet: [2.9, 5.2], game: [2.4, 2.8],
      aura: [3.8, 8], sumi: [3.4, 6.6], slash: [3.8, 8.4], circle: [2.8, 5], sea: [3.6, 6.4], mecha: [2.8, 5.4], shoujo: [3.4, 6.4], eyecatch: [3, 5.6], torii: [3.4, 6.4], idol: [3.6, 6.8], skyline: [2.8, 4.8], snowland: [2.8, 4.8], eclipse: [3.4, 6.6], vhs: [3, 5.4], magical: [3.6, 7], deep: [2.8, 5], comet: [2.8, 5], karaoke: [2.8, 4.4], storm: [3.8, 8],
      aurora: [3, 5.6], galaxy: [2.8, 5.2], fireworks: [3.2, 6], lanterns: [3, 5.4], papercut: [3.4, 6], kaleido: [3.6, 7], train: [2.8, 4.6], koi: [3, 5.4], glass: [2.9, 5], ledboard: [4.4, 8.6], terminal: [2.5, 3.4], windows: [2.3, 3.3], receipt: [2.1, 2.8], typewriter: [2.7, 3.8],
      carnight: [3.2, 6], cartunnel: [3.8, 7.6], carcoast: [3.8, 7.4], cartokyo: [3.4, 6.2], cardawn: [3.2, 5.8], cargarage: [3, 5.2], carsmoke: [4, 8.4], carposter: [3.2, 5.8], carblue: [2.9, 5], cartach: [2.9, 5.2],
      girlwoods: [3, 5], girlbeach: [3, 5], girlblossom: [3, 5], girlstreet: [3, 5],
      girlsky: [3.4, 6.4], girlposter: [3.4, 6.4], girlnight: [3, 5.4], girlrain: [2.7, 4.6], girlrose: [3.2, 6], girldream: [3.4, 6.4], girlcyber: [2.8, 5.2], girlmeadow: [3.4, 6.2], girlmanga: [3.2, 6], girlduo: [4, 8.4], girlmoon: [3.2, 6], girlmag: [3.4, 6], girlecho: [4.2, 9], girlcover: [3, 5.2],
      mcday: [3, 5.4], mcnight: [2.8, 5], mccherry: [2.8, 5], mccave: [2.8, 5], mcnether: [3.2, 6.2], mcend: [2.8, 5], mcsign: [2.8, 4.8], mctoast: [2.4, 3.4], mcenchant: [2.8, 5], mcsplash: [3, 5.6] }[this.scene];
    l.style.setProperty('--fs', Math.max(min, Math.min(max, max * (1.32 - this.lines[i].x.length * .0105))));
    if (i % 2) l.classList.add('alt');
    this.fill(l, this.words(this.lines[i].x), i, t); this.dress(l, i); this.view.append(l);
  }
  // Extra touches some looks add to a finished line.
  dress(l, i) {
    const text = this.lines[i].x, s = this.scene, ws = [...l.querySelectorAll('.w')];
    if (['cyber', 'phonk', 'slash', 'vhs'].includes(s)) l.dataset.x = text;
    if (s === 'velvet' && ws.length > 1 && !/[^\u0000-\u024f\u2000-\u206f]/.test(text)) { // the weightiest word goes into script
      const best = ws.reduce((a, b) => b.textContent.length >= a.textContent.length ? b : a); best.classList.add('em'); best.textContent = best.textContent.toLocaleLowerCase(document.documentElement.lang || undefined);
    }
    if (s === 'opening') { const g = this.el('div', 'ghost', ws.map(w => w.textContent).reduce((a, b) => b.length > a.length ? b : a, '').replace(/[^\p{L}\p{M}\p{N}'’]/gu, '')); g.style.setProperty('--gs', Math.min(26, 118 / Math.max(3, Mood.width(g.textContent)))); l.append(g); }
    if (s === 'manga') {
      const pick = { petals: 'ドキドキ', embers: 'ゴゴゴゴ', rain: 'ザーッ', stars: 'キラッ' }[this.theme] || ['ドドドド', 'バーン', 'ゴゴゴゴ', 'ズキュン'][i % 4];
      const f = this.el('div', 'sfx', pick); l.prepend(f); l.classList.add('p' + i % 3);
    }
    if (['girlwoods', 'girlbeach', 'girlblossom', 'girlstreet'].includes(s)) { l.classList.add('edit1'); if (this.track.title) l.append(this.el('small', 'name', '_ ' + this.track.title + ' _')); }
    if (s === 'windows') l.prepend(this.bar(this.track.title));
    if (s === 'terminal') l.prepend(this.el('b', 'ps', 'song@' + ((this.track.artist || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'desktop').slice(0, 18) + ':~$ '));
    if (s === 'receipt') { l.prepend(this.el('b', 'shop', this.track.artist || this.track.title || ''), this.el('i', 'item', this.track.title || '')); l.append(this.el('i', 'total', '\u2116 ' + String(i + 1).padStart(3, '0') + ' / ' + this.lines.length), this.el('i', 'bars')); }
    if (s === 'sumi') l.append(this.el('div', 'seal', ([...(this.track.title || '♪').trim()][0] || '♪').toUpperCase()));
    if (s === 'mctoast') l.prepend(this.el('b', 'who', this.track.title || ''));
    if (s === 'mcenchant') for (const w of ws) w.dataset.r = [...w.textContent].map((c, k) => 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'[(c.codePointAt(0) * 7 + k * 5) % 24]).join('');
    if (s === 'game') { l.prepend(this.el('b', 'who', this.track.artist || this.track.title || '')); l.append(this.el('i', 'more')); }
  }

  bar(text) { const b = this.el('b', 'bar', text || ''); b.append(this.el('i'), this.el('i'), this.el('i')); return b; }

  // One or two words at a time, filling the screen: the classic edit.
  slams(i, t) {
    const words = this.words(this.lines[i].x), l = this.el('div', 'line'), span = this.sung(i) * .86, late = Math.max(0, t - this.lines[i].t), total = words.join('').length;
    const groups = []; let g = [], len = 0;
    words.forEach((w, k) => { g.push(w); len += w.length; const time = len / total * span; if (time > .34 && (len > 3 || k === words.length - 1) || k === words.length - 1) { groups.push([g, len]); g = []; len = 0; } });
    if (groups.length > 1 && groups[groups.length - 1][1] / total * span < .25) { const [a, n] = groups.pop(), p = groups[groups.length - 1]; p[0].push(...a); p[1] += n; }
    this.view.append(l); const W = l.clientWidth, H = this.stage.clientHeight * .5, cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(this.lines[i].x); let seen = 0;
    groups.forEach(([ws, n], k) => {
      const e = this.el('span', 'slam v' + (i + k) % 4, ws.join(cjk ? '' : ' ')); e.dir = 'auto'; e.style.fontSize = '100px'; l.append(e);
      e.style.fontSize = Math.min(H, 100 * W / e.offsetWidth) + 'px'; const start = seen / total * span; seen += n;
      e.style.setProperty('--d', (start - late).toFixed(2) + 's'); e.style.setProperty('--len', (n / total * span).toFixed(2) + 's'); if (k === groups.length - 1) e.classList.add('stay');
    });
  }

  poster(i, t) {
    const words = this.words(this.lines[i].x), l = this.el('div', 'line'), chars = words.join(' ').length;
    const n = Math.min(words.length, chars < 9 ? 1 : chars < 26 ? 2 : chars < 48 ? 3 : 4);
    // Split into rows of similar length, then scale each row to the full width.
    const rows = []; let rest = words.slice();
    for (let r = n; r > 0; r--) {
      const goal = rest.join(' ').length / r, row = [rest.shift()];
      while (rest.length > r - 1 && Math.abs((row.join(' ') + ' ' + rest[0]).length - goal) <= Math.abs(row.join(' ').length - goal)) row.push(rest.shift());
      rows.push(row);
    }
    const tall = /[\u00c0-\u024f\u0400-\u04ff\u1e00-\u1eff]/.test(words.join('')) ? 1.24 : 1.02; // room for accents
    l.style.lineHeight = tall; if (this.scene === 'title') l.classList.add('k' + i % 4);
    this.view.append(l);
    let seen = 0; const total = words.join('').length;
    const els = rows.map(row => { const e = this.el('span', 'row'); e.dir = 'auto'; e.style.fontSize = '100px'; seen = this.fill(e, row, i, t, seen, total); l.append(e); return e; });
    const box = l.clientWidth, maxH = this.stage.clientHeight * .74, cap = this.stage.clientHeight * .4;
    let sizes = els.map(e => Math.min(cap, 100 * box / e.offsetWidth));
    const k = Math.min(1, maxH / (sizes.reduce((a, b) => a + b, 0) * (tall + .04)));
    els.forEach((e, j) => e.style.fontSize = sizes[j] * k + 'px');
  }

  stackTo(w) {
    let col = this.view.querySelector('.col');
    if (!col) {
      col = this.el('div', 'col');
      this.lines.forEach((l, i) => { const e = this.el('div', 'line'); e.dir = 'auto'; if (l.x) this.fill(e, this.words(l.x), i, l.t); col.append(e); });
      this.view.append(col); col.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => col.style.transition = ''));
    }
    const i = w.i ?? -1, rows = col.children;
    for (let k = 0; k < rows.length; k++) {
      rows[k].classList.toggle('on', k === i && w.kind === 'line'); rows[k].classList.toggle('rest', k === i && w.kind !== 'line');
      rows[k].style.setProperty('--dist', Math.min(4, Math.abs(k - i)));
    }
    const target = rows[Math.max(0, i)];
    if (target) col.style.transform = `translateY(${-(target.offsetTop + target.offsetHeight / 2)}px)`;
    col.style.opacity = w.kind === 'card' ? 0 : 1; col.style.visibility = w.kind === 'card' ? 'hidden' : '';
  }

  card() {
    const c = this.el('div', 'card', this.track.title || ''), len = (this.track.title || '').length; c.dir = 'auto';
    const big = { calm: 7, glow: 6.4, bold: 13, neon: 8, film: 5, retro: 7.5, chat: 4.4, vinyl: 4.6, notebook: 6.4, cutout: 8, edit: 11, manga: 6, opening: 6.4, phonk: 11, cyber: 7, y2k: 8, sakura: 8, warp: 7, lofi: 5.6, velvet: 6.4, title: 9, game: 3.4, aura: 9, sumi: 7.4, slash: 9, circle: 6, ending: 4.6, karaoke: 6, storm: 9, eyecatch: 6, mecha: 6, mcsign: 5, mctoast: 4, glass: 4.6, windows: 3.8, receipt: 3, typewriter: 4.4, terminal: 3.6, train: 5, ledboard: 8, girlrain: 5, girlecho: 9, girlduo: 8 }[this.scene] || 6.4;
    c.style.setProperty('--fs', Math.max(big * .4, Math.min(big, big * 20 / Math.max(12, len))));
    if (this.scene === 'cutout') { c.textContent = ''; this.cut(c, this.words(this.track.title || ''), () => 0); }
    if (this.track.artist) c.append(this.el('small', '', this.track.artist));
    if (this.scene === 'windows') c.prepend(this.bar('Now playing'));
    this.view.append(c);
  }

  // ---- cut-out letters, like a ransom note ----
  cut(parent, words, delay) {
    let n = 0;
    words.forEach((w, wi) => {
      const word = this.el('span', 'word');
      // Scripts whose letters join up stay whole.
      const bits = /[\u0590-\u08ff\u0900-\u0dff]/.test(w) ? [w] : w.match(/\P{M}\p{M}*/gu) || [w];
      bits.forEach(ch => {
        const r = k => { const x = Math.sin((n + 1) * 91.7 + w.length * 13.1 + wi * 37.3 + k * 57.9) * 43758.5; return x - Math.floor(x); };
        const s = this.el('span', 'w scrap f' + Math.floor(r(1) * 4) + ' c' + Math.floor(r(2) * 5), r(3) > .62 ? ch.toLocaleLowerCase(document.documentElement.lang || undefined) : ch.toLocaleUpperCase(document.documentElement.lang || undefined));
        s.style.cssText = `--r:${((r(4) - .5) * 13).toFixed(1)}deg;--y:${((r(5) - .5) * .14).toFixed(3)}em;--z:${(.88 + r(6) * .26).toFixed(2)};--d:${delay(n).toFixed(2)}s;--a:${(r(7) * 7).toFixed(1)}%;--b:${(r(8) * 7).toFixed(1)}%`;
        word.append(s); n++;
      });
      parent.append(word, ' ');
    });
  }
  scraps(i, t) {
    const text = this.lines[i].x, l = this.el('div', 'line'), words = this.words(text), total = words.join('').length; l.dir = 'auto';
    l.style.setProperty('--fs', Math.max(3.4, Math.min(8.4, 10.6 - text.length * .13)));
    const span = this.sung(i) * .7, late = Math.max(0, t - this.lines[i].t);
    this.cut(l, words, n => n / Math.max(1, total) * span - late); this.view.append(l);
  }

  // ---- looks that keep earlier lines on screen: chat and notebook ----
  plan() { // who says what, how often a line has come back, and which page it is on
    if (this.planned === this.lines) return; this.planned = this.lines;
    let side = 0, run = 0, page = 0, onPage = 0; const seen = {};
    this.info = this.lines.map((l, i) => {
      const p = this.lines[i - 1];
      if (!l.x) return { page };
      const pause = p && (!p.x || l.t - p.t > 7), echo = /^\(.*\)$/.test(l.x);
      if (i && (pause || run >= 2 || /\?$/.test(p.x))) { side ^= 1; run = 0; } run++;
      const rows = Math.ceil(Mood.width(l.x) / (36 / Math.max(1, this.size || 1))); // long lines wrap on the paper
      if (onPage && onPage + rows > 7 || pause && onPage >= 4) { page++; onPage = 0; } onPage += rows;
      const k = l.x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); seen[k] = (seen[k] || 0) + 1;
      return { side: echo ? side ^ 1 : side, again: seen[k], page };
    });
  }
  pile(w, t) {
    this.plan(); const chat = this.scene === 'chat';
    for (const c of this.view.querySelectorAll('.card:not(.out)')) this.leave(c, 600);
    if (w.kind === 'card') { this.clearPile(); this.card(); return; }
    if (w.i == null) { this.clearPile(); return; }
    const info = this.info[w.i], next = this.last != null && w.i > this.last && this.lines.slice(this.last + 1, w.i).every(l => !l.x);
    const same = next && this.box && (chat || info.page === this.info[this.last].page);
    if (w.i === this.last) return;
    if (!same) {
      this.clearPile(); this.box = this.el('div', chat ? 'thread' : 'sheet'); this.view.append(this.box);
      // After a skip or a style change, fill in what came just before.
      for (let k = chat ? Math.max(0, w.i - 6) : 0; k < w.i; k++) if (this.lines[k].x && (chat || this.info[k].page === info.page)) this.add(k, null);
    }
    this.last = w.i; this.box.querySelector('.new')?.classList.remove('new');
    if (this.lines[w.i].x) this.add(w.i, t);
    if (chat) while (this.box.children.length > 9) this.box.firstChild.remove();
  }
  clearPile() { if (this.box) this.leave(this.box, 600); this.box = null; this.last = null; }
  add(i, t) {
    const chat = this.scene === 'chat', f = this.info[i], live = t != null, e = this.el('div', (chat ? 'bub s' + f.side : 'line') + (live ? ' new' : ' old')); e.dir = 'auto';
    if (live) this.fill(e, this.words(this.lines[i].x), i, t); else e.textContent = this.lines[i].x;
    if (chat) {
      this.box.querySelector('.typing')?.remove();
      const p = this.box.lastElementChild; if (p && p.classList.contains('s' + f.side)) p.classList.add('joined'); else e.classList.add('turn');
      if (f.again > 1) { const h = this.el('span', 'heart', '\u2665 ' + f.again); h.style.setProperty('--d', live ? Math.min(1.4, this.sung(i) * .7) + 's' : '0s'); e.append(h); }
    }
    this.box.append(e);
    if (chat && live) { // slide the thread up by the height of the new bubble
      const h = e.offsetHeight; this.box.animate([{ transform: `translateY(${h}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
    }
  }
  typing(t, w) {
    if (!this.box || w.i == null) return;
    const n = this.lines[w.i + 1], on = n && n.x && n.t - t < 1.7 && n.t - this.lines[w.i].t > 2.2 && t > this.lines[w.i].t + Math.min(this.sung(w.i) * .85, 4), had = this.box.querySelector('.typing');
    if (on && !had) { const e = this.el('div', 'bub typing s' + this.info[w.i + 1].side); e.append(this.el('i'), this.el('i'), this.el('i')); this.box.append(e); }
    else if (!on && had) had.remove();
  }

  credits(t) {
    if (!this.view) {
      this.view = this.el('div', 'view plain'); const col = this.el('div', 'col');
      for (const x of this.plain) { const e = this.el('div', x ? 'line' : 'gap', x); e.dir = 'auto'; col.append(e); }
      this.view.append(col); this.stage.append(this.view);
    }
    const col = this.view.firstChild, d = this.track.duration || 210;
    col.style.transform = `translateY(${-col.offsetHeight * Mood.clamp((t - d * .04) / (d * .92))}px)`;
  }
}
