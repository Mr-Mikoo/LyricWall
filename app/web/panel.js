(() => {
  const $ = id => document.getElementById(id);
  // name, demo song that suits it
  const GROUPS = {
    'Cars': { carnight: ['Night highway', 1], cartunnel: ['Tunnel run', 2], carcoast: ['Coast road', 1], cartokyo: ['Neon street', 1], cardawn: ['Mountain pass', 0], cargarage: ['Showroom', 1], carsmoke: ['Burnout', 2], carposter: ['Racing poster', 2], carblue: ['Blueprint', 0], cartach: ['Rev counter', 2] },
    'Anime girls': { girlwoods: ['Snowy evening', 0], girlblossom: ['Cherry lane', 0], girlbeach: ['Sunset beach', 1], girlstreet: ['Rainy street', 1], girlsky: ['After school', 0], girlnight: ['Night city', 1], girlrain: ['Rain on glass', 0], girldream: ['Daydream', 1], girlecho: ['Echo edit', 2], girlmoon: ['Under the moon', 0], girlrose: ['Dark roses', 2], girlcyber: ['Cyber girl', 2], girlmeadow: ['Meadow', 1], girlmanga: ['Manga panel', 2], girlposter: ['Pastel poster', 1], girlduo: ['Two-tone', 2], girlmag: ['Magazine cover', 1], girlcover: ['Out of the cover', 1] },
    'New scenery': { aurora: ['Northern lights', 0], galaxy: ['Galaxy', 0], fireworks: ['Fireworks', 1], lanterns: ['Sky lanterns', 0], train: ['Last train home', 0], koi: ['Koi pond', 0], papercut: ['Paper cut', 1], kaleido: ['Kaleidoscope', 2] },
    'Anime action': { edit: ['Anime edit', 2], aura: ['Power up', 2], slash: ['Blade slash', 2], circle: ['Magic circle', 2], manga: ['Manga page', 2], mecha: ['Mecha cockpit', 2], eclipse: ['Black sun', 2], storm: ['Thunderstorm', 2], title: ['Title card', 2] },
    'Anime scenery': { sakura: ['Sakura moon', 0], torii: ['Shrine gates', 1], comet: ['Comet lake', 0], sea: ['Summer sea', 0], sumi: ['Ink painting', 0], skyline: ['Midnight city', 0], snowland: ['Snow country', 0], deep: ['Deep sea', 0], lofi: ['Rainy window', 0] },
    'Anime show': { opening: ['Anime opening', 1], ending: ['Anime ending', 0], karaoke: ['Fansub karaoke', 1], eyecatch: ['Eyecatch', 1], idol: ['Idol stage', 1], shoujo: ['Shoujo dream', 1], magical: ['Transformation', 1] },
    'Minecraft style': { mcday: ['Block world', 1], mcnight: ['Village night', 0], mccherry: ['Cherry grove', 0], mccave: ['Diamond cave', 1], mcnether: ['Nether', 2], mcend: ['The End', 1], mcenchant: ['Enchanting library', 1], mcsign: ['Wooden sign', 0], mctoast: ['Achievement', 0], mcsplash: ['Splash text', 2] },
    'Edits': { phonk: ['Phonk', 2], cyber: ['Cyber city', 2], warp: ['Hyperspace', 2], vhs: ['Old tape', 1] },
    'Mood': { velvet: ['Velvet', 0], y2k: ['Y2K chrome', 1], game: ['Game dialogue', 1], neon: ['Neon sign', 1], retro: ['Retro sunset', 2] },
    'Objects': { glass: ['Glass player', 1], windows: ['Old desktop', 1], receipt: ['Receipt', 1], typewriter: ['Typewriter', 0], terminal: ['Terminal', 2], ledboard: ['LED board', 2], chat: ['Text bubbles', 1], notebook: ['Notebook', 0], cutout: ['Cut-out letters', 2], vinyl: ['Vinyl', 1], film: ['Film subtitles', 0] },
    'Simple': { calm: ['Calm', 0], glow: ['Glow', 1], bold: ['Bold poster', 2] }
  };
  const ALL = Object.values(GROUPS).flatMap(g => Object.keys(g)), song = Object.assign({}, ...Object.values(GROUPS));
  let st = { style: 'auto', pool: [], size: 1, beat: 1, dim: 0, particles: true, flash: true, info: true, mix: false, tint: '', browsers: true, monitors: true, startup: false, offset: 0, girl: 'auto', side: 'right', own: [], car: 'auto', paint: 'real', way: 'right', write: true, ears: { state: 'off', model: '', progress: 0, problem: '' }, on: true, demo: false, now: null }, shown = null;
  const post = m => window.chrome?.webview?.postMessage(m);
  const set = (key, value) => { st[key] = value; post({ k: 'set', key, value }); draw(); };
  const inPool = l => !st.pool.length || st.pool.includes(l);

  for (const [name, looks] of Object.entries(GROUPS)) {
    const h = document.createElement('h2'); h.textContent = name; const g = document.createElement('div'); g.className = 'grid';
    for (const [id, [label]] of Object.entries(looks)) {
      const d = document.createElement('div'); d.className = 'look'; d.dataset.id = id;
      d.innerHTML = `<button class="pick" aria-label="Use ${label}"><img src="thumbs/${id}.jpg" alt=""></button><div class="foot"><b>${label}</b><button class="use" title="Let Match the song pick this look">In mix</button></div>`;
      d.querySelector('.pick').onclick = () => set('style', id);
      d.querySelector('.use').onclick = () => {
        const p = new Set(st.pool.length ? st.pool : ALL); p.has(id) ? p.delete(id) : p.add(id);
        if (!p.size) return; // something has to be left to pick from
        set('pool', p.size === ALL.length ? [] : ALL.filter(l => p.has(l)));
      };
      g.append(d);
    }
    $('groups').append(h, g);
  }
  $('auto').onclick = () => set('style', 'auto');
  document.querySelectorAll('[data-ears]').forEach(b => b.onclick = () => { const m = b.dataset.ears; if (m === st.ears.model && st.ears.state !== 'failed') return; st.ears = { state: m ? 'loading' : 'off', model: m, progress: 0, problem: '' }; post({ k: 'set', key: 'ears', value: m }); draw(); });
  function ears() {
    const e = st.ears, pc = Math.round(e.progress * 100);
    $('earsText').textContent = {
      off: 'Let LyricWall hear the song, so lyrics start at the right moment in any video, and songs without lyrics get them anyway. Needs one download. The sound never leaves this PC.',
      downloading: `Downloading, ${pc}%. You can keep playing music.`, loading: 'Getting ready…',
      ready: 'On. Timing is set by ear, usually within half a minute of singing.', failed: `Not working: ${e.problem || 'something went wrong'}. Pick a size to try again.`
    }[e.state] || '';
    $('earsBar').hidden = e.state !== 'downloading'; $('earsBar').firstElementChild.style.width = pc + '%';
    document.querySelectorAll('[data-ears]').forEach(b => { const on = b.dataset.ears === e.model; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); $('writeRow').hidden = e.state === 'off';
  }
  const GIRLS = { shino: 'Shino', coral: 'Coral', cardi: 'Cardigan', silver: 'Silver', street: 'Street', honey: 'Honey', ink: 'Ink', rose: 'Rose', doll: 'Doll', cyber: 'Cyber', meadow: 'Meadow' };
  const CAST = { // only names to search for; the pictures are the user's to choose
    'The Quintessential Quintuplets': ['Miku Nakano', 'Nino Nakano', 'Ichika Nakano', 'Yotsuba Nakano', 'Itsuki Nakano'], 'My Dress-Up Darling': ['Marin Kitagawa', 'Sajuna Inui'], 'Blue Box': ['Chinatsu Kano', 'Hina Chono'], 'Horimiya': ['Kyoko Hori', 'Yuki Yoshikawa', 'Remi Ayasaki'],
    'The Fragrant Flower Blooms with Dignity': ['Kaoruko Waguri', 'Subaru Hoshina'], 'Rich Girl Caretaker': ['Hinako Konohana'], 'Cold Sato-san Is Sweet Only to Me': ['Koharu Sato'], 'The Angel Next Door Spoils Me Rotten': ['Mahiru Shiina'], 'Rent-a-Girlfriend': ['Chizuru Mizuhara', 'Ruka Sarashina', 'Sumi Sakurasawa'],
    'Too Many Losing Heroines': ['Anna Yanami', 'Lemon Yakishio', 'Chika Komari'], 'The 100 Girlfriends': ['Hakari Hanazono', 'Karane Inda'], 'A Sign of Affection': ['Yuki Itose'], 'Komi Can\'t Communicate': ['Shoko Komi'], 'Shikimori\'s Not Just a Cutie': ['Shikimori'], 'Nagatoro': ['Hayase Nagatoro'], 'My Happy Marriage': ['Miyo Saimori'], 'Toradora': ['Taiga Aisaka'], 'Mushoku Tensei': ['Sylphiette', 'Roxy Migurdia', 'Eris Greyrat'],
    'Kaguya-sama': ['Kaguya Shinomiya', 'Chika Fujiwara', 'Ai Hayasaka'], 'Re:Zero': ['Rem', 'Emilia', 'Ram'], 'Demon Slayer': ['Nezuko Kamado', 'Shinobu Kocho', 'Mitsuri Kanroji'], 'Chainsaw Man': ['Makima', 'Power', 'Reze'], 'Jujutsu Kaisen': ['Nobara Kugisaki', 'Maki Zenin'],
    'Oshi no Ko': ['Ai Hoshino', 'Ruby Hoshino', 'Kana Arima'], 'Frieren': ['Frieren', 'Fern'], 'Spy x Family': ['Yor Forger'], 'Bunny Girl Senpai': ['Mai Sakurajima'], 'Attack on Titan': ['Mikasa Ackerman'], 'Naruto': ['Hinata Hyuga'], 'One Piece': ['Nami', 'Nico Robin'], 'Darling in the Franxx': ['Zero Two'], 'Sword Art Online': ['Asuna'], 'Alya Sometimes Hides Her Feelings': ['Alya'], 'Dandadan': ['Momo Ayase'], 'Bocchi the Rock!': ['Hitori Gotoh', 'Ryo Yamada'] };
  for (const [show, names] of Object.entries(CAST)) { const g = document.createElement('optgroup'); g.label = show; for (const n of names) { const o = document.createElement('option'); o.value = n + ' ' + show; o.textContent = n; g.append(o); } $('who2').append(g); }
  $('find').onclick = () => { post({ k: 'set', key: 'find', value: $('who2').value }); $('girlHint').textContent = 'Now right-click a picture in your browser and choose Copy image. It appears here by itself. Copy as many as you like in the next 5 minutes.'; };
  document.querySelectorAll('[data-side]').forEach(b => b.onclick = () => set('side', b.dataset.side));
  for (const [id, c] of Object.entries(Cars.LIST)) { const o = document.createElement('option'); o.value = c.name; o.textContent = c.name; $('which').append(o); }
  for (const n of ['BMW M4 Competition', 'BMW M8 Competition', 'Mercedes-AMG GT Black Series', 'Mercedes-AMG G63', 'Volkswagen Golf R', 'Lamborghini Revuelto', 'Bugatti Divo', 'Bugatti Tourbillon', 'Koenigsegg Agera RS', 'Koenigsegg Gemera', 'Ferrari F40', 'Ferrari SF90', 'McLaren P1', 'Pagani Huayra', 'Audi R8', 'Porsche Taycan', 'Nissan GT-R R35', 'Mazda RX-7', 'Ford Mustang GT', 'Dodge Challenger Hellcat', 'Range Rover Sport']) { const o = document.createElement('option'); o.value = o.textContent = n; $('which').append(o); }
  $('findCar').onclick = () => { post({ k: 'set', key: 'findCar', value: $('which').value }); $('carHint').textContent = 'Now right-click a picture in your browser and choose Copy image. It appears here by itself. Pictures taken straight from the side look best.'; };
  document.querySelectorAll('[data-way]').forEach(b => b.onclick = () => set('way', b.dataset.way)); document.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => set('paint', b.dataset.paint));
  let shownCars = '';
  function cars() {
    for (const k of ['way', 'paint']) document.querySelectorAll(`[data-${k}]`).forEach(b => { const on = b.dataset[k] === st[k]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    const own = st.own.filter(f => f.startsWith('car')), key = JSON.stringify([st.car, own]); if (key === shownCars) return; const first = !shownCars; shownCars = key; const box = $('cars'); const top = box.scrollTop; box.textContent = '';
    const chip = (id, label, src) => { const b = document.createElement('button'); b.className = 'carpick' + (st.car === id ? ' sel' : ''); b.setAttribute('aria-pressed', st.car === id); if (src) { const i = document.createElement('img'); i.src = src; i.alt = ''; i.loading = 'lazy'; b.append(i); } const t = document.createElement('span'); t.textContent = label; b.append(t); b.onclick = () => { set('car', id); if (!st.style.startsWith('car')) set('style', 'carnight'); }; box.append(b); return b; };
    chip('auto', 'A different car for each song').classList.add('wide'); if (own.length > 1) chip('own', 'My car pictures, by song').classList.add('wide');
    own.forEach(f => { const w = document.createElement('div'); w.className = 'mine'; const b = chip('own:' + f, 'Your picture', 'https://lyricwall-pictures.example/' + encodeURIComponent(f)); b.replaceWith(w); const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove this picture'); x.onclick = () => post({ k: 'set', key: 'removePicture', value: f }); w.append(b, x); });
    for (const id of Cars.IDS) chip(id, Cars.LIST[id].name, 'data:image/svg+xml,' + encodeURIComponent(Cars.svg(id)));
    box.scrollTop = top;
  }
  let shownGirls = '';
  function girls() {
    const key = JSON.stringify([st.girl, st.own]); if (key === shownGirls) return; shownGirls = key; const box = $('girls'); box.textContent = '';
    const chip = (id, label, src) => { const b = document.createElement('button'); b.className = 'girlpick' + (st.girl === id ? ' sel' : ''); b.title = label; b.setAttribute('aria-pressed', st.girl === id); if (src) { const i = document.createElement('img'); i.src = src; i.alt = label; i.loading = 'lazy'; b.append(i); } else b.textContent = label; b.onclick = () => { set('girl', id); if (!st.style.startsWith('girl')) set('style', 'girlsky'); }; box.append(b); return b; };
    const own = st.own.filter(f => !f.startsWith('car')); chip('auto', 'Fits the look'); if (own.length > 1) chip('own', 'My pictures, by song');
    own.forEach(f => { const w = document.createElement('div'); w.className = 'mine'; const b = chip('own:' + f, 'Your picture', 'https://lyricwall-pictures.example/' + encodeURIComponent(f)); b.replaceWith(w); const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove this picture'); x.onclick = () => post({ k: 'set', key: 'removePicture', value: f }); w.append(b, x); });
    for (const [id, name] of Object.entries(GIRLS)) chip(id, name, `girls/${id}.jpg`);
  }
  for (const id of ['on', 'particles', 'flash', 'info', 'mix', 'browsers', 'monitors', 'startup', 'write']) $(id).onchange = e => set(id, e.target.checked);
  for (const id of ['size', 'beat', 'dim']) $(id).oninput = e => set(id, +e.target.value);
  $('fromCover').onclick = () => set('tint', ''); $('tint').oninput = e => set('tint', e.target.value); $('tint').onclick = e => { if (!st.tint) set('tint', e.target.value); };
  document.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => post({ k: 'cmd', name: b.dataset.cmd }));

  const told = s => s ? Math.abs(s) + ' s ' + (s > 0 ? 'early' : 'late') : '0 s';
  function draw() {
    $('auto').classList.toggle('sel', st.style === 'auto');
    const n = st.pool.length || ALL.length; $('autoText').textContent = n === ALL.length ? `Picks from all ${n} looks by energy and lyrics` : n === 1 ? 'Picks from the 1 look you left in the mix' : `Picks from the ${n} looks you left in the mix`;
    document.querySelectorAll('.look').forEach(d => {
      const sel = d.dataset.id === st.style, u = d.querySelector('.use'), p = inPool(d.dataset.id);
      d.classList.toggle('sel', sel); d.querySelector('.pick').setAttribute('aria-pressed', sel); u.setAttribute('aria-pressed', p); u.textContent = p ? 'In mix' : 'Skipped';
    });
    for (const id of ['on', 'particles', 'flash', 'info', 'mix', 'browsers', 'monitors', 'startup', 'write']) $(id).checked = !!st[id];
    $('onText').textContent = st.on ? 'Lyrics on' : 'Lyrics off';
    for (const id of ['size', 'beat', 'dim']) { if (document.activeElement !== $(id)) $(id).value = st[id]; $(id).parentElement.querySelector('output').textContent = Math.round(st[id] * 100) + '%'; }
    $('fromCover').classList.toggle('sel', !st.tint); $('own').classList.toggle('sel', !!st.tint); if (st.tint) $('tint').value = st.tint;
    $('allOffset').textContent = told(st.offset); $('demo').textContent = st.demo ? 'Stop demo' : 'Play demo on desktop';
    const w = st.now; $('songNudge').classList.toggle('off', !w); $('songOffset').textContent = told(w ? w.offset : 0);
    $('title').textContent = w ? w.title : 'Nothing playing'; $('who').textContent = w ? [w.artist, w.source, w.found].filter(Boolean).join(' · ') : 'Play something in Spotify or YouTube';
    w && w.art ? $('art').src !== w.art && ($('art').src = w.art) : $('art').removeAttribute('src');
    document.querySelectorAll('[data-side]').forEach(b => { const on = b.dataset.side === st.side; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    ears(); girls(); cars(); preview();
  }

  // The preview is the real wallpaper playing a demo song.
  const frame = $('frame');
  function preview() {
    const want = st.hidden ? '' : st.style === 'auto' ? 'index.html?demo' : `index.html?demo=${song[st.style][1]}&look=${st.style}&at=5&stay`;
    if (want !== shown) { shown = want; frame.src = want || 'about:blank'; } else tune();
  }
  function tune() {
    const f = frame.contentWindow; if (!shown || !f || !f.LyricWall) return;
    f.LyricWall.receive({ k: 'cfg', style: st.style, pool: st.pool, size: st.size, beat: st.beat, dim: st.dim, particles: st.particles, flash: st.flash, info: st.info, tint: st.tint, girl: st.girl, side: st.side, own: st.own, car: st.car, paint: st.paint, way: st.way, bottom: 0 });
  }
  frame.onload = tune;
  const fit = () => frame.style.transform = `scale(${$('preview').clientWidth / 1280})`; new ResizeObserver(fit).observe($('preview'));

  if (window.chrome?.webview) { chrome.webview.addEventListener('message', e => { if (e.data.k === 'state') { Object.assign(st, e.data); draw(); } }); post({ k: 'cmd', name: 'ready' }); }
  else window.Panel = { state: s => { Object.assign(st, s); draw(); }, get: () => st };
  draw();
})();
