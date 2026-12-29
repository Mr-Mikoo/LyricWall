// Three invented songs, one per mood, so the wallpaper can be seen without playing anything.
(() => {
  const art = draw => { const c = document.createElement('canvas'); c.width = c.height = 300; draw(c.getContext('2d')); return c.toDataURL(); };
  const L = (...a) => a.map(([t, x]) => ({ t, x }));
  const songs = [
    { looks: ['cardawn', 'carblue', 'girlwoods', 'girlblossom', 'girlrain', 'girlmoon', 'girlsky', 'aurora', 'lanterns', 'train', 'koi', 'galaxy', 'typewriter', 'mccherry', 'mcnight', 'mctoast', 'mcsign', 'sumi', 'comet', 'sea', 'skyline', 'snowland', 'deep', 'ending', 'velvet', 'sakura', 'lofi', 'calm', 'film', 'notebook'], mood: .25, title: 'Harbour Lights', artist: 'Demo · calm', bpm: 62, amp: [.3, .5, .06], dur: 27,
      art: art(g => { const a = g.createLinearGradient(0, 0, 0, 300); a.addColorStop(0, '#22335c'); a.addColorStop(.55, '#c98a86'); a.addColorStop(1, '#22495a'); g.fillStyle = a; g.fillRect(0, 0, 300, 300); g.fillStyle = '#f6dcae'; g.beginPath(); g.arc(195, 150, 34, 0, 7); g.fill(); }),
      lines: L([4, 'The night came softly over the water'], [9, 'and every star leaned in to listen'], [14, 'I kept a little light for you'], [18.5, 'out where the sky forgets its name'], [23.5, '']) },
    { looks: ['carnight', 'carcoast', 'cartokyo', 'cargarage', 'girlbeach', 'girlstreet', 'girlnight', 'girldream', 'girlmeadow', 'girlposter', 'girlcover', 'girlmag', 'fireworks', 'papercut', 'glass', 'windows', 'receipt', 'mcday', 'mccave', 'mcenchant', 'mcend', 'torii', 'idol', 'shoujo', 'magical', 'karaoke', 'vhs', 'eyecatch', 'opening', 'y2k', 'game', 'chat', 'vinyl', 'neon', 'glow'], mood: .5, title: 'Paper Planets', artist: 'Demo · mid', bpm: 104, amp: [.6, .5, .16], dur: 25,
      art: art(g => { g.fillStyle = '#3b1f73'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#ef6f91'; g.beginPath(); g.arc(90, 200, 120, 0, 7); g.fill(); g.fillStyle = '#29b8b0'; g.beginPath(); g.arc(230, 80, 70, 0, 7); g.fill(); }),
      lines: L([3.5, 'We folded up the morning into something we could fly'], [7.2, 'Your heart was on the table'], [9.6, 'and my hands were in the sky'], [12.4, 'Love, we never needed gravity'], [15.6, 'just a window and a song'], [18.4, 'Paper planets, turning all night long'], [23, '']) },
    { looks: ['cartunnel', 'carsmoke', 'carposter', 'cartach', 'girlecho', 'girlcyber', 'girlmanga', 'girlrose', 'girlduo', 'kaleido', 'ledboard', 'terminal', 'mcnether', 'mcsplash', 'aura', 'slash', 'circle', 'mecha', 'eclipse', 'storm', 'edit', 'phonk', 'manga', 'cyber', 'title', 'warp', 'cutout', 'retro', 'bold'], mood: .85, title: 'Redline', artist: 'Demo · loud', bpm: 148, amp: [1, .7, .55], dur: 22,
      art: art(g => { g.fillStyle = '#d5281b'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#17120f'; g.fillRect(0, 0, 130, 300); g.fillStyle = '#ffc526'; g.fillRect(130, 190, 170, 34); }),
      lines: L([3, 'Light it up'], [4.6, 'Burn the map and take the wheel'], [6.8, 'Louder than the engine, faster than you feel'], [9.4, 'Fire on the skyline'], [11, "Nobody's sleeping tonight"], [13.2, 'We run, we run the redline'], [15.6, 'Light it up'], [17.2, 'Light it up again'], [20, '']) }
  ];
  const at = +(new URLSearchParams(location.search).get('at') || 0), stay = location.search.includes('stay');
  let n = +(new URLSearchParams(location.search).get('demo') || 0), t0, s;
  const send = LyricWall.receive;
  const only = new URLSearchParams(location.search).get('look');
  let uid = 0;
  function next() {
    if (stay && s) n--; s = songs[n++ % songs.length]; LyricWall.tour(only || s.looks[Math.floor((n - 1) / songs.length) * 3 % s.looks.length]); t0 = performance.now() - at * 1000; const id = ++uid;
    send({ k: 'track', id, mood: s.mood, title: s.title, artist: s.artist, duration: s.dur, art: s.art });
    send({ k: 'time', pos: at, playing: true }); setTimeout(() => send({ k: 'lyrics', id, lines: s.lines }), 250);
  }
  next();
  setInterval(() => {
    const t = (performance.now() - t0) / 1000; if (t > s.dur) return next();
    const per = 3, lap = Math.floor((n - 1) / songs.length); LyricWall.tour(only || s.looks[(lap * per + Math.min(per - 1, Math.floor(t / s.dur * per))) % s.looks.length]);
    const b = t * s.bpm / 60 % 1, off = (t * s.bpm / 60 + .5) % 1;
    send({ k: 'audio', v: [s.amp[0] * (.12 + Math.exp(-b * 7)) * .3, s.amp[1] * (.7 + .3 * Math.sin(t * 2)) * .3, s.amp[2] * (.25 + Math.exp(-off * 9)) * .3] });
  }, 33);
})();
