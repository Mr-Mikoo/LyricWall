(() => {
  const $ = id => document.getElementById(id), root = document.documentElement.style;
  const view = new LyricView($('stage')), ear = new Mood.Ear();
  let cfg = { style: 'auto', offset: 0 }, track = null, prior = .45, art = { vivid: .5, light: .4 }, lines = [];
  let scene = 'glow', tier = 'glow', theme = 'dust', lastLook = null, picks = {}, since = 0, run = true, last = 0, lastAudio = 0;
  const clock = { pos: 0, at: 0, playing: false };
  const now = () => performance.now() / 1000;
  const position = () => clock.pos + (clock.playing ? now() - clock.at : 0);

  const memo = { // remembers how energetic a song turned out, so replays start right
    get(k) { try { return JSON.parse(localStorage.moods || '{}')[k]; } catch { } },
    set(k, v) { try { const m = JSON.parse(localStorage.moods || '{}'); delete m[k]; m[k] = +v.toFixed(2); const ks = Object.keys(m); if (ks.length > 400) delete m[ks[0]]; localStorage.moods = JSON.stringify(m); } catch { } }
  };
  const songKey = () => track ? track.artist + '|' + track.title : '';

  function setScene(s) { if (s === scene && since) return; scene = s; since = now(); document.body.dataset.scene = s; girl(); car(); Background.scene(s); view.setScene(s); }
  // Who stands beside the lyrics: the look's own character, one the user chose, or one of their pictures.
  const GIRLS = { girlwoods: 'silver', girlbeach: 'honey', girlblossom: 'coral', girlstreet: 'street', girlsky: 'shino', girlposter: 'doll', girlnight: 'street', girlrain: 'cardi', girlrose: 'rose', girldream: 'coral', girlcyber: 'cyber', girlmeadow: 'meadow', girlmanga: 'ink', girlduo: 'street', girlmoon: 'silver', girlmag: 'honey', girlecho: 'shino', girlcover: 'coral' };
  function girl() {
    document.body.classList.toggle('left', cfg.side === 'left');
    const img = document.querySelector('.girl img'); if (!GIRLS[scene]) { setTimeout(() => { if (!GIRLS[scene]) img.removeAttribute('src'); }, 1300); return; }
    const pick = cfg.girl || 'auto', own = (cfg.own || []).filter(f => !f.startsWith('car')); let src = `girls/${GIRLS[scene]}.webp`, mine = false;
    const at = f => { mine = true; src = 'https://lyricwall-pictures.example/' + encodeURIComponent(f); document.body.classList.toggle('framed', f.startsWith('pic-')); };
    if (pick === 'own' && own.length) { let h = 0; for (const c of songKey() + scene) h = h * 31 + c.charCodeAt(0) >>> 0; at(own[h % own.length]); } // a different one for each song
    else if (pick.startsWith('own:') && own.includes(pick.slice(4))) at(pick.slice(4));
    else if (/^[a-z]+$/.test(pick) && pick !== 'auto' && pick !== 'own') src = `girls/${pick}.webp`;
    if (!mine) document.body.classList.remove('framed'); if (img.getAttribute('src') !== src) img.src = src; document.documentElement.style.setProperty('--girl', `url("${src}")`);
  }
  // Which car drives past: one per song, one the user chose, or one of their pictures.
  let parked = '', coat = [255, 90, 138];
  function car() {
    const box = document.querySelector('.car'), B = document.body.classList, own = (cfg.own || []).filter(f => f.startsWith('car')), left = cfg.way === 'left'; B.toggle('lefty', left && scene.startsWith('car'));
    if (!scene.startsWith('car')) { setTimeout(() => { if (!scene.startsWith('car') && parked) { parked = ''; box.innerHTML = ''; } }, 1300); return; }
    let pick = cfg.car || 'auto', mine = pick.startsWith('own:') && own.includes(pick.slice(4)) ? pick.slice(4) : ''; if (pick === 'own' && own.length) mine = own[spread(own.length)];
    if (!Cars.LIST[pick]) pick = Cars.IDS[spread(Cars.IDS.length)];
    const hex = cfg.paint === 'cover' ? '#' + coat.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : '', key = mine || pick + hex; if (key === parked) return; parked = key;
    B.toggle('mycar', !!mine); B.toggle('carpic', mine.startsWith('carpic'));
    if (mine) { const src = 'https://lyricwall-pictures.example/' + encodeURIComponent(mine); box.innerHTML = ''; box.style.aspectRatio = '500/170'; for (const k of mine.startsWith('carpic') ? ['body'] : ['mirror', 'body']) { const i = document.createElement('img'); i.className = k; i.alt = ''; i.src = src; box.append(i); } }
    else Cars.park(box, pick, hex);
    const dial = document.querySelector('.dial'); if (!dial.firstChild) dial.innerHTML = Cars.dial(); dial.querySelector('.model').textContent = mine ? '' : Cars.LIST[pick].big; $('set').querySelector('.behind').dataset.car = mine ? '' : Cars.LIST[pick].big;
  }
  const spread = n => { let h = 7; for (const c of songKey()) h = h * 31 + c.charCodeAt(0) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ h >>> 15) >>> 0) % n; };
  let touring = false; // the demo walks through every look
  function guess() {
    const known = track.mood ?? memo.get(songKey()); // the demo states its mood outright
    prior = known ?? (lines.length ? Mood.density(lines) * .65 + art.vivid * .25 + art.light * .1 : .3 + art.vivid * .3);
  }
  function choose(first) {
    if (cfg.style !== 'auto') { setScene(cfg.style); return; }
    if (touring) return;
    const e = Mood.energy(prior, ear), next = Mood.sceneFor(e);
    const look = () => picks[next] ||= Mood.lookFor(next, songKey(), theme, lastLook, cfg.pool);
    if (cfg.mix && !first && next === tier && now() - since > 25) { setScene(Mood.lookFor(tier, 'mix' + Math.random(), 'dust', scene, cfg.pool)); return; }
    if (next === tier && !first) return;
    // Mid-song, only switch on a clear change and never in quick succession.
    if (!first && (now() - since < 22 || Mood.sceneFor(e - .04) !== next || Mood.sceneFor(e + .04) !== next)) return;
    tier = next; setScene(look());
  }

  async function paint(src) {
    const mine = track;
    let p; if (cfg.tint) p = Palette.fromHex(cfg.tint); else try { p = src ? await Palette.fromImage(src) : null; } catch { }
    if (mine !== track) return;
    p ||= Palette.fallback(songKey());
    art = p; Background.palette(p);
    root.setProperty('--ink', p.ink); root.setProperty('--accent', p.accent); root.setProperty('--deep', p.deep);
    for (const k of ['accent2', 'paper', 'pen']) root.setProperty('--' + k, p[k]);
    coat = p.accentRgb; car(); root.setProperty('--art', src ? `url("${src}")` : 'none'); document.body.classList.toggle('noart', !src); pixelate(src);
    src ? $('cover').src = src : $('cover').removeAttribute('src');
  }

  async function pixelate(src) { // the cover at game-console size
    if (!src) { root.setProperty('--artpx', 'none'); return; }
    try {
      const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 72;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 72, 72);
      const d = g.getImageData(0, 0, 72, 72); for (let k = 0; k < d.data.length; k++) if (k % 4 < 3) d.data[k] = Math.round(d.data[k] / 36) * 36; g.putImageData(d, 0, 0);
      root.setProperty('--artpx', `url("${c.toDataURL()}")`);
    } catch { }
  }
  let flashed = 0, revs = .1;
  function flash() {
    if (cfg.flash === false) return; // a soft pop on a new line; never more than about once a second
    if (!['edit', 'phonk', 'manga', 'title', 'aura', 'slash', 'eyecatch', 'eclipse', 'girlecho', 'girlduo', 'girlmanga', 'carsmoke', 'carposter'].includes(scene) || now() - flashed < .9) return;
    flashed = now(); $('flash').animate([{ opacity: scene === 'edit' ? .34 : .2 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' });
  }

  const on = {
    async track(m) {
      if (track && ear.heard > 30) memo.set(songKey(), Mood.energy(prior, ear));
      if (track) lastLook = scene;
      track = m; lines = []; picks = {}; ear.reset();
      document.documentElement.lang = /[ğışİĞŞ]/.test(m.title + m.artist) ? 'tr' : '';
      $('title').textContent = m.title; $('artist').textContent = m.artist;
      view.set({ lines, plain: null, track: m }); Background.theme(theme = Mood.theme(m.title, []));
      await paint(m.art); if (track !== m || lines.length) return; guess(); choose(true);
    },
    art(m) { if (track && m.id === track.id) { track.art = m.art; paint(m.art); } },
    lyrics(m) {
      if (!track || m.id !== track.id) return;
      lines = m.lines || []; const text = lines.length ? lines.map(l => l.x) : m.plain || [];
      if (/[ğışİĞŞ]/.test(text.join(''))) document.documentElement.lang = 'tr';
      const t = Mood.theme(track.title, text); if (t !== theme) picks = {}; Background.theme(theme = view.theme = t);
      guess(); choose(true); view.set({ lines, plain: !lines.length && m.plain ? m.plain : null, track });
    },
    more(m) { // lyrics found, timed or written by listening
      if (!track || m.id !== track.id || !m.lines || !m.lines.length) return;
      if (!lines.length) { on.lyrics(m); return; }
      lines = m.lines; view.swap(lines);
    },
    time(m) {
      const drift = m.pos - position();
      // Small differences are reporting jitter; ease into them rather than jumping.
      clock.pos = m.playing !== clock.playing || Math.abs(drift) > .4 ? m.pos : position() + drift * .25;
      clock.at = now(); clock.playing = m.playing; document.body.classList.toggle('paused', !m.playing);
    },
    audio(m) { const t = now(), dt = Math.min(.2, t - lastAudio || .033); lastAudio = t; ear.push(m.v, dt); },
    cfg(m) {
      const tint = cfg.tint, size = cfg.size, pool = JSON.stringify(cfg.pool || []); Object.assign(cfg, m);
      root.setProperty('--size', cfg.size || 1); root.setProperty('--dim', cfg.dim || 0); view.size = cfg.size || 1;
      Background.particles(cfg.particles !== false); $('now').classList.toggle('hide', cfg.info === false);
      if (track && tint !== cfg.tint) paint(track.art); if (size !== cfg.size) { view.planned = null; view.redraw(); }
      girl(); car(); if (pool !== JSON.stringify(cfg.pool || [])) picks = {};
      root.setProperty('--bottom', (m.bottom || 0) + 'px'); if (cfg.style === 'auto') choose(true); else choose(); },
    run(m) { if (m.on && !run) { run = true; last = 0; requestAnimationFrame(tick); } run = m.on; }
  };
  const receive = m => on[m.k] && on[m.k](m);

  function tick(ms) {
    if (!run) return;
    requestAnimationFrame(tick);
    const dt = Math.min(.1, (ms - last) / 1000); if (dt < .03) return; last = ms; // ~30 fps keeps the GPU cool
    if (now() - lastAudio > .3) { ear.beat *= .85; ear.level = ear.level.map(v => v * .9); }
    const beat = clock.playing ? Math.min(1.6, ear.beat * (cfg.beat ?? 1)) : 0;
    root.setProperty('--beat', beat.toFixed(3));
    if (scene === 'cartach') { revs += ((clock.playing ? .3 + .34 * Mood.energy(prior, ear) + Math.min(1, beat) * .3 : .1) - revs) * Math.min(1, dt * 11); root.setProperty('--revs', revs.toFixed(3)); }
    Background.frame(clock.playing ? dt : dt * .25, ear.level, beat, Mood.energy(prior, ear));
    if (!track) return;
    const before = view.key, w = view.update(position() + cfg.offset);
    root.setProperty('--prog', Mood.clamp(position() / (track.duration || 210)).toFixed(4));
    $('now').classList.toggle('off', w.kind === 'card'); // the card already says it
    if (view.key !== before && w.kind === 'line' && clock.playing) flash();
    if (view.key !== before) choose(); // scene changes land between lines
  }

  Promise.all([...document.fonts].map(f => f.load())).then(() => view.redraw(), () => { }); // sizes are measured, so fonts must be in
  document.documentElement.style.setProperty('--plank', `url("${Blocks.plank()}")`);
  requestAnimationFrame(tick);
  addEventListener('resize', () => view.redraw());
  window.LyricWall = { receive, tour(s) { touring = true; if (cfg.style === 'auto') setScene(s); }, state: () => ({ scene, energy: Mood.energy(prior, ear), ear: ear.energy, prior, pos: position(), key: view.key }) };
  if (location.search.includes('demo')) { const s = document.createElement('script'); s.src = 'demo.js'; document.body.append(s); }
  if (window.chrome?.webview && window === top) { chrome.webview.addEventListener('message', e => receive(e.data)); chrome.webview.postMessage('ready'); }
})();
