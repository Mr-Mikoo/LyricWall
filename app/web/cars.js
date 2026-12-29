// Cars drawn from scratch, side on, in centimetres and to each model's real length, height and wheelbase. No badges, no photos.
// Points run from the nose over the roof to the tail; a third value of 1 marks a hard corner.
const Cars = (() => {
  const LIST = {
    m5: { name: 'BMW M5 Competition', big: 'M5', col: '#1f4fa8', len: 497, wb: 298, fo: 88, r: 35.5, rim: 'twin', cal: '#c9a23a',
      top: [[5,20,1],[1,38],[0,58],[4,72],[16,80],[48,88],[100,96],[150,102,1],[200,125],[242,141],[282,147],[322,145],[366,134],[412,115],[444,111],[484,110,1],[492,100],[497,78],[495,52],[488,32],[478,24,1]],
      glass: [[166,103,1],[205,123],[245,137],[283,141.5],[322,139],[362,128],[398,111,1],[392,107,1],[280,104]], cuts: [286, 372], line: [[70,84],[170,88],[300,91],[430,96],[488,96]], low: [[96,34],[220,36],[380,42]], doors: [[172,286],[286,386]],
      head: [[5,70,1],[30,79],[58,83,1],[50,74,1],[18,66,1]], tail: [[494,93,1],[470,95,1],[444,90,1],[462,84,1],[496,80,1]], vent: [[132,60,1],[152,66,1],[150,57,1],[134,53,1]], kidney: 1 },
    m3: { name: 'BMW M3 Competition', big: 'M3', col: '#3f8f3c', len: 479, wb: 286, fo: 86, r: 34.5, rim: 'v', cal: '#2b63c4',
      top: [[6,18,1],[1,34],[0,58],[3,74],[14,81],[48,89],[98,96],[144,101,1],[192,123],[232,138],[270,143.5],[308,142],[350,131],[396,113],[426,109],[464,111,1],[473,101],[479,78],[477,52],[470,32],[460,23,1]],
      glass: [[160,102,1],[197,121],[235,134.5],[271,138.5],[308,136],[346,125],[380,109,1],[374,105,1],[270,103]], cuts: [273, 354], line: [[70,82],[170,86],[290,90],[410,97],[470,95]], low: [[92,33],[210,34],[368,42]], doors: [[166,273],[273,368]],
      head: [[5,71,1],[28,80],[56,84,1],[48,75,1],[16,67,1]], tail: [[476,93,1],[452,95,1],[424,89,1],[444,83,1],[478,80,1]], vent: [[126,58,1],[146,66,1],[144,54,1],[128,50,1]], kidney: 2 },
    e63: { name: 'Mercedes-AMG E63 S', big: 'E63S', col: '#8d949c', len: 499, wb: 294, fo: 87, r: 35, rim: 'multi', cal: '#c9a23a',
      top: [[6,20,1],[1,38],[0,56],[4,71],[18,80],[52,89],[104,97],[152,102,1],[200,125],[244,141],[286,146.5],[328,144],[374,132],[418,115],[450,110],[486,107,1],[495,97],[499,76],[497,52],[490,33],[480,24,1]],
      glass: [[166,103,1],[206,123],[247,137],[287,141],[328,138],[368,127],[406,110,1],[398,106,1],[284,104]], cuts: [290, 378], line: [[62,86],[170,92],[300,93],[430,92],[490,88]], low: [[98,36],[220,34],[384,46]], doors: [[172,290],[290,390]],
      head: [[5,68,1],[26,80],[56,85],[60,79,1],[36,70],[14,64,1]], tail: [[497,92,1],[474,94],[448,90,1],[456,81,1],[498,78,1]], vent: [[134,62,1],[156,65,1],[154,60,1],[136,57,1]] },
    c63: { name: 'Mercedes-AMG C63 S Coupé', big: 'C63S', col: '#2a2c30', len: 475, wb: 284, fo: 84, r: 34, rim: 'star', cal: '#c8281e',
      top: [[6,18,1],[1,36],[0,55],[4,69],[16,78],[50,87],[102,95],[150,99,1],[196,121],[238,136],[274,140],[312,137],[356,124],[402,108],[434,103],[462,104,1],[471,94],[475,74],[473,50],[466,32],[456,23,1]],
      glass: [[164,100,1],[202,119],[240,132],[274,135],[312,131],[352,117],[374,104,1],[284,101]], cuts: [306], line: [[60,84],[170,90],[290,90],[410,89],[466,86]], low: [[94,35],[210,33],[362,45]], doors: [[168,308]],
      head: [[5,67,1],[26,78],[54,83],[58,77,1],[34,68],[14,62,1]], tail: [[473,90,1],[450,92],[426,88,1],[434,80,1],[474,77,1]], vent: [[130,60,1],[152,63,1],[150,58,1],[132,55,1]] },
    golf: { name: 'Volkswagen Golf GTI', big: 'GTI', col: '#c4171c', len: 429, wb: 263, fo: 85, r: 32.5, rim: 'five', cal: '#c8281e',
      top: [[5,20,1],[1,38],[0,58],[4,72],[16,80],[48,89],[92,97],[126,103,1],[174,127],[214,142],[254,146.5],[300,145],[346,140],[384,134,1],[400,118],[414,104,1],[424,92],[429,72],[427,48],[420,30],[412,23,1]],
      glass: [[140,104,1],[180,125],[217,137],[254,140.5],[300,139],[344,133],[368,126,1],[366,109,1],[252,105]], cuts: [250, 336], line: [[50,83],[150,92],[260,94],[360,95],[416,94]], low: [[90,34],[200,33],[340,38]], doors: [[146,250],[250,344]],
      head: [[4,70,1],[24,80],[52,86,1],[50,78,1],[24,71],[8,65,1]], tail: [[425,95,1],[406,99,1],[382,94,1],[388,84,1],[428,80,1]], strip: '#ff3a30', lip: [[372,137,1],[398,133,1],[400,130,1],[380,132,1]] },
    rs6: { name: 'Audi RS6 Avant', big: 'RS6', col: '#5f666b', len: 500, wb: 293, fo: 96, r: 37, rim: 'five', cal: '#c8281e',
      top: [[6,18,1],[1,36],[0,58],[4,74],[18,83],[54,92],[108,100],[154,105,1],[204,129],[248,144],[296,149],[350,147.5],[404,142],[444,135,1],[462,118],[478,106,1],[492,98],[500,78],[498,52],[491,32],[480,23,1]],
      glass: [[168,106,1],[209,127],[250,139.5],[296,143],[350,141],[402,134],[432,126,1],[424,111,1],[296,107]], cuts: [292, 384], line: [[70,88],[180,94],[300,96],[420,97],[492,95]], low: [[106,34],[230,33],[390,38]], doors: [[174,292],[292,392]],
      head: [[5,73,1],[30,83],[60,87,1],[54,78,1],[20,69,1]], tail: [[498,96,1],[472,99,1],[438,94,1],[446,87,1],[499,84,1]], lip: [[430,139,1],[462,133,1],[464,130,1],[440,133,1]] },
    urus: { name: 'Lamborghini Urus', big: 'URUS', col: '#e0a800', len: 511, wb: 300, fo: 98, r: 39.5, rim: 'y', cal: '#1c1c1c', lift: 8,
      top: [[8,28,1],[2,44],[0,64],[6,82],[22,93],[64,103],[116,111],[156,117,1],[206,143],[250,158],[296,163.5],[346,160],[398,148],[444,130],[470,122],[498,121,1],[506,108],[511,84],[508,58],[500,40],[488,31,1]],
      glass: [[172,118,1],[212,140],[253,153],[297,157],[344,153],[392,140],[428,124,1],[410,119,1],[296,116]], cuts: [298, 392], line: [[70,96],[190,101],[310,106],[430,113],[500,110]], low: [[112,44],[240,42],[400,56]], doors: [[180,298],[298,398]],
      head: [[8,82,1],[34,95,1],[64,99,1],[44,89,1],[20,78,1]], tail: [[508,106,1],[476,110,1],[446,103,1],[470,99,1],[510,94,1]], vent: [[146,70,1],[172,80,1],[166,66,1],[150,62,1]] },
    huracan: { name: 'Lamborghini Huracán', big: 'HURACÁN', col: '#5fb41c', len: 452, wb: 262, fo: 98, r: 34.5, rim: 'y', cal: '#1c1c1c', lift: -5,
      top: [[4,13,1],[0,24],[4,36],[26,49],[66,64],[104,74],[126,79,1],[170,101],[206,113],[236,116.5],[268,114],[312,104],[360,95],[408,90],[438,86,1],[446,76],[452,58],[449,38],[442,22],[434,16,1]],
      glass: [[138,79,1],[174,98],[208,108.5],[237,111],[262,108],[288,96,1],[270,82,1],[200,78]], cuts: [256], line: [[60,58],[160,66],[270,74],[380,82],[444,78]], low: [[104,26],[220,28],[340,40]], doors: [[140,268]],
      head: [[14,44,1],[40,57,1],[62,61,1],[54,52,1],[28,42,1]], tail: [[449,76,1],[428,79,1],[412,74,1],[432,71,1],[451,66,1]], intake: [[272,34,1],[300,70,1],[330,82,1],[322,60,1],[296,34,1]], slats: [[318,101],[392,90]] },
    svj: { name: 'Lamborghini Aventador SVJ', big: 'SVJ', col: '#e2570c', len: 494, wb: 270, fo: 112, r: 35.5, rim: 'y', cal: '#1c1c1c', lift: -6,
      top: [[4,11,1],[0,20],[4,31],[30,45],[76,61],[118,72],[142,78,1],[190,100],[226,111],[256,113.5],[290,110],[336,100],[390,92],[440,88],[474,85,1],[484,76],[494,60],[488,40],[480,24],[470,17,1]],
      glass: [[156,78,1],[194,97],[228,106.5],[257,108],[282,104],[304,93,1],[286,80,1],[220,77]], cuts: [276], line: [[70,54],[180,62],[290,72],[410,82],[484,76]], low: [[116,24],[240,26],[366,40]], doors: [[158,286]],
      head: [[16,39,1],[46,53,1],[72,58,1],[60,48,1],[32,37,1]], tail: [[487,74,1],[464,79,1],[446,73,1],[468,70,1],[490,63,1]], intake: [[292,30,1],[318,68,1],[354,84,1],[346,58,1],[318,31,1]], wing: [[424,88],[462,117],[494,119],[486,113]], slats: [[340,97],[424,88]] },
    chiron: { name: 'Bugatti Chiron', big: 'CHIRON', col: '#1766c2', two: '#0d1626', len: 454, wb: 271, fo: 94, r: 36, rim: 'multi', cal: '#2f8fe0', lift: -4,
      top: [[5,15,1],[0,28],[2,46],[14,60],[48,72],[92,82],[122,88,1],[166,108],[202,119],[234,121.5],[270,118],[316,107],[366,99],[412,95],[440,90,1],[449,78],[454,60],[451,40],[444,24],[436,18,1]],
      glass: [[136,89,1],[170,105],[204,114],[235,116],[258,113],[276,98,1],[262,87,1],[200,86]], cuts: [], line: [[56,68],[130,74],[180,74]], low: [[96,28],[200,28],[262,32]], doors: [[142,264]],
      head: [[12,54,1],[42,66,1],[58,68,1],[56,63,1],[16,49,1]], tail: [[449,79,1],[432,81,1],[430,77,1],[451,74,1]], sweep: 1 },
    veyron: { name: 'Bugatti Veyron', big: 'VEYRON', col: '#b9bec5', two: '#7a1016', len: 446, wb: 271, fo: 86, r: 36, rim: 'multi', cal: '#1c1c1c', lift: -3,
      top: [[7,16,1],[1,30],[1,48],[12,63],[42,76],[84,85],[114,91,1],[158,109],[196,119],[230,120.5],[266,117],[314,108],[366,101],[408,95],[430,86],[442,72,1],[446,56],[443,38],[436,25],[428,19,1]],
      glass: [[130,92,1],[163,106],[198,114],[230,115],[256,111],[272,99,1],[256,90,1],[196,89]], cuts: [], line: [[50,70],[140,76],[260,78],[380,82],[436,74]], low: [[88,30],[200,30],[330,36]], doors: [[136,258]],
      head: [[12,58,1],[34,72],[54,74,1],[46,64],[22,55,1]], tail: [[441,74,1],[426,79,1],[422,72,1],[443,67,1]], sweep: 2 },
    jesko: { name: 'Koenigsegg Jesko', big: 'JESKO', col: '#e8e9ea', len: 461, wb: 270, fo: 92, r: 35, rim: 'tri', cal: '#e06a10', lift: -6,
      top: [[2,11,1],[0,20],[8,34],[36,50],[76,64],[108,75],[126,84,1],[164,106],[200,118],[232,121],[270,116],[322,105],[374,96],[418,90],[442,84,1],[452,72],[461,56],[456,38],[448,24],[438,16,1]],
      glass: [[130,83,1],[166,102],[202,113],[233,116],[266,110],[298,96,1],[270,84,1],[190,79]], cuts: [], line: [[60,56],[160,62],[270,68],[380,80],[450,74]], low: [[96,25],[220,26],[340,38]], doors: [[136,276]],
      head: [[16,40,1],[44,56],[76,63,1],[62,52],[34,40,1]], tail: [[452,72,1],[430,76,1],[424,71,1],[454,64,1]], intake: [[284,32,1],[304,66,1],[336,78,1],[326,54,1],[306,32,1]], wing: [[384,95],[424,128],[474,131],[462,124]], accent: '#e06a10' },
    regera: { name: 'Koenigsegg Regera', big: 'REGERA', col: '#8a0f1c', len: 456, wb: 266, fo: 93, r: 34.5, rim: 'tri', cal: '#c9a23a', lift: -6,
      top: [[3,12,1],[0,23],[8,37],[36,52],[76,65],[108,74],[126,81,1],[164,101],[200,111],[232,113.5],[270,109],[322,100],[374,93],[418,88],[440,84,1],[449,73],[456,56],[452,38],[444,24],[436,16,1]],
      glass: [[130,80,1],[166,97],[202,106.5],[233,108.5],[266,103],[298,91,1],[270,81,1],[190,77]], cuts: [], line: [[60,57],[160,63],[270,68],[380,79],[446,74]], low: [[96,26],[220,27],[340,38]], doors: [[136,276]],
      head: [[14,43,1],[44,58],[72,63,1],[60,54],[32,42,1]], tail: [[448,74,1],[430,77,1],[424,72,1],[450,67,1]], intake: [[284,32,1],[304,64,1],[334,76,1],[324,53,1],[306,32,1]] },
    gt3: { name: 'Porsche 911 GT3 RS', big: 'GT3RS', col: '#d9dcdf', len: 457, wb: 246, fo: 103, r: 35, rim: 'multi', cal: '#c9a23a', lift: -4,
      top: [[4,13,1],[0,28],[3,46],[16,62],[40,76],[70,84],[112,87],[138,91,1],[176,114],[212,128],[246,132],[286,128],[334,115],[384,100],[422,88],[442,80,1],[452,68],[457,54],[453,38],[446,24],[436,17,1]],
      glass: [[152,92,1],[182,112],[215,123.5],[247,127],[284,123],[322,111],[348,96,1],[270,90]], cuts: [262], line: [[70,70],[180,74],[290,76],[400,78],[450,68]], low: [[106,30],[220,28],[318,34]], doors: [[156,272]],
      head: [[24,62,1],[36,74],[54,80],[64,75],[52,64],[34,58,1]], tail: [[453,71,1],[432,76,1],[414,74,1],[434,69,1],[455,65,1]], wing: [[410,92],[438,132],[474,134],[466,126]], accent: '#c8281e' },
    r34: { name: 'Nissan Skyline GT-R R34', big: 'R34', col: '#2256c8', len: 460, wb: 266, fo: 93, r: 33, rim: 'six', cal: '#c9a23a',
      top: [[6,15,1],[1,30],[0,52],[4,66],[14,74,1],[60,84],[106,91],[140,94,1],[186,118],[220,131],[254,135],[298,133],[342,122],[380,104,1],[410,101],[444,100,1],[454,92],[460,70],[457,48],[450,30],[440,22,1]],
      glass: [[156,95,1],[190,115],[222,126],[254,129.5],[296,127],[332,116],[352,98,1],[270,94]], cuts: [278], line: [[60,72],[170,78],[290,80],[400,82],[454,82]], low: [[98,32],[210,31],[338,36]], doors: [[158,284]],
      head: [[4,64,1],[16,73,1],[48,80,1],[46,69,1],[10,58,1]], tail: [[457,90,1],[440,93,1],[430,89,1],[436,76,1],[459,74,1]], wing: [[400,101],[414,126],[452,130],[448,123]] },
    supra: { name: 'Toyota Supra Mk4', big: 'SUPRA', col: '#e8641a', len: 451, wb: 255, fo: 95, r: 33, rim: 'five', cal: '#c8281e',
      top: [[7,16,1],[1,30],[1,46],[10,60],[34,72],[72,82],[112,88],[142,91,1],[184,113],[220,125],[250,127],[290,124],[338,112],[386,99],[420,94],[440,88,1],[448,76],[451,58],[447,40],[440,27],[430,20,1]],
      glass: [[156,92,1],[188,110],[222,120.5],[250,122],[290,118],[330,107],[350,95,1],[270,90]], cuts: [280], line: [[60,68],[170,74],[290,76],[400,80],[446,74]], low: [[100,30],[210,30],[330,36]], doors: [[158,286]],
      head: [[14,60,1],[36,71],[58,76],[60,69,1],[38,62],[18,55,1]], tail: [[447,78,1],[430,84],[418,80,1],[424,70],[450,66,1]], wing: [[396,97],[414,122],[446,122],[446,115]] }
  };
  const IDS = Object.keys(LIST); let uid = 0;
  for (const c of Object.values(LIST)) { // the bodywork has to clear the front wheel
    const need = x => c.r * 2 + 10 - Math.pow(Math.abs(x - c.fo) / 52, 2) * 26; let over = false;
    c.top.forEach(p => { if (p[0] > 20 && p[0] < 180 && p[1] < need(p[0])) { p[1] = need(p[0]); over = true; } });
    if (over && !c.top.some(p => Math.abs(p[0] - c.fo) < 6)) { const i = c.top.findIndex(p => p[0] > c.fo); c.top.splice(i, 0, [c.fo, need(c.fo)]); }
  }
  const f1 = n => (+n).toFixed(1);
  // Smooth curve through the points, breaking at hard corners. y is measured up from the road.
  function curve(P, H, closed) {
    const n = P.length, at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]; let d = `M${f1(P[0][0])} ${f1(H - P[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), k = 1 / 6;
      const a = p1[2] ? [p1[0] + (p2[0] - p1[0]) / 3, p1[1] + (p2[1] - p1[1]) / 3] : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k], b = p2[2] ? [p2[0] - (p2[0] - p1[0]) / 3, p2[1] - (p2[1] - p1[1]) / 3] : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
      d += `C${f1(a[0])} ${f1(H - a[1])} ${f1(b[0])} ${f1(H - b[1])} ${f1(p2[0])} ${f1(H - p2[1])}`;
    }
    return d + (closed ? 'Z' : '');
  }
  const mix = (hex, to, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - k) + parseInt(to.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#05060a', k);

  const SPOKES = { twin: [10, 'M-1.6 -6L-3.6 -22M1.6 -6L3.6 -22', 1.9], v: [10, 'M0 -6L-3.4 -22.4M0 -6L3.4 -22.4', 1.7], multi: [16, 'M0 -5L0 -22.4', 1.5], star: [10, 'M-1 -5L-2.6 -22.4L2.6 -22.4L1 -5Z', .8], five: [5, 'M-3 -5L-5.4 -22.4M3 -5L5.4 -22.4M-4.4 -14L4.4 -14', 2.6], y: [5, 'M0 -5L0 -13L-6 -21.6M0 -13L6 -21.6', 3], tri: [7, 'M-1.4 -5L-4 -22.4M1.4 -5L1 -22.4', 2], six: [6, 'M-1.6 -5L-3 -22.2L3 -22.2L1.6 -5Z', 1.6] };
  function spokes(key) {
    const c = LIST[key], [n, d, w] = SPOKES[c.rim], silver = metal(c); let s = ''; for (let i = 0; i < n; i++) s += `<path d="${d}" transform="rotate(${360 / n * i})"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48"><g fill="${silver}" stroke="${silver}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${s}</g><circle r="5.2" fill="${dark(silver, .35)}"/><circle r="2.6" fill="#17181b"/></svg>`;
  }
  const metal = c => ['multi', 'six', 'star'].includes(c.rim) ? '#c3c8ce' : '#8b9097';
  function wheel(x, y, c, id, still) {
    const R = c.r, k = R / 33, [n, d, w] = SPOKES[c.rim], silver = metal(c); let s = '';
    for (let i = 0; i < n; i++) s += `<path d="${d}" transform="rotate(${360 / n * i})"/>`;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})"><circle r="33" fill="#0b0b0e"/><circle r="31" fill="none" stroke="#24252a" stroke-width="1.4"/><circle r="25" fill="#08080a"/><circle r="17.5" fill="url(#${id}d)"/><circle r="17.5" fill="none" stroke="#1a1a1d" stroke-width=".8" stroke-dasharray="1 3.2"/><path d="M-17.8 -5A18.5 18.5 0 0 0 -13.4 12.6L-8.6 8.4A12 12 0 0 1 -11.4 -3.4Z" fill="${c.cal}"/>
      ${still ? `<g fill="${silver}" stroke="${silver}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${s}</g><circle r="5.2" fill="${dark(silver, .35)}"/><circle r="2.6" fill="#17181b"/>` : ''}
      <circle r="24" fill="none" stroke="${silver}" stroke-width="2.2"/><path d="M-20 -13.5A24 24 0 0 1 20 -13.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.3"/><circle r="24" fill="url(#${id}w)"/></g>`;
  }

  /** The drawing as SVG text. The nose points right. */
  function svg(key, colour, still = true) {
    const c = LIST[key], id = 'c' + ++uid, col = colour || c.col, H = 170, L = c.len, lift = c.lift || 0, fx = c.fo, rx = c.fo + c.wb, sill = 21 + lift * .5, wy = H - c.r, rr = c.r;
    const body = curve(c.top, H) + `L${f1(rx + rr + 6)} ${f1(H - sill)}L${f1(fx - rr - 6)} ${f1(H - sill)}Z`, roof = curve(c.top.slice(3, -4), H), glass = curve(c.glass, H, true), g = P => curve(P, H, true), belt = c.glass[c.glass.length - 1][1], peak = Math.max(...c.top.map(p => p[1])), last = c.top[c.top.length - 1][0];
    const door = ([a, b]) => { const roofY = x => { const G = c.glass; for (let i = 0; i + 1 < G.length; i++) if ((G[i][0] - x) * (G[i + 1][0] - x) <= 0 && G[i][0] < G[i + 1][0]) return G[i][1] + (G[i + 1][1] - G[i][1]) * (x - G[i][0]) / (G[i + 1][0] - G[i][0]); return belt; }; const rear = Math.min(b, rx - rr - 5); return `<path d="M${a + 3} ${f1(H - belt)}C${a - 4} ${f1(H - belt + 22)} ${a - 2} ${f1(H - sill - 22)} ${a + 5} ${f1(H - sill - 8)}L${f1(rear - 5)} ${f1(H - sill - 8)}C${f1(rear + 3)} ${f1(H - sill - 24)} ${b} ${f1(H - belt + 24)} ${b} ${f1(H - Math.min(roofY(b), belt + 3))}"/>`; };
    const handle = ([a, b]) => { const x = b - 25; return `<rect x="${x}" y="${f1(H - belt + 9)}" width="17" height="2.8" rx="1.4" fill="${dark(col, .35)}"/><rect x="${x}" y="${f1(H - belt + 8.4)}" width="17" height="1.1" rx=".5" fill="${lite(col, .55)}" opacity=".8"/>`; };
    const w = c.wing, dk = '#0f1013';
    const wing = w ? `<path d="M${w[0][0]} ${H - w[0][1]}L${w[1][0] + 6} ${H - w[1][1]}L${w[1][0] + 13} ${H - w[1][1]}L${w[0][0] + 12} ${H - w[0][1] + 2}Z" fill="${dk}"/><path d="M${w[1][0]} ${H - w[1][1] - 1}Q${(w[1][0] + w[2][0]) / 2} ${H - w[2][1] - 1} ${w[2][0]} ${H - w[2][1] - 3}L${w[2][0] + 1} ${H - w[3][1] + 3}Q${(w[1][0] + w[2][0]) / 2} ${H - w[1][1] + 6} ${w[1][0]} ${H - w[1][1] + 4}Z" fill="${dk}"/><path d="M${w[1][0]} ${H - w[1][1] - 1}Q${(w[1][0] + w[2][0]) / 2} ${H - w[2][1] - 1} ${w[2][0]} ${H - w[2][1] - 3}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>` : '';
    const sweep = c.sweep === 1 ? `<path d="M${rx - 6} ${H - 107}C${rx - 60} ${H - 128} 236 ${H - 122} 262 ${H - 96}C292 ${H - 72} 296 ${H - 40} 256 ${H - sill - 3}L${L} ${H - sill}L${L} ${H - 130}Z" fill="${c.two}" opacity=".94" clip-path="url(#${id}b)"/><path d="M150 ${H - 99}C190 ${H - 121} 238 ${H - 122} 264 ${H - 104}C300 ${H - 78} 300 ${H - 36} 252 ${H - sill - 5}L172 ${H - sill - 4}" fill="none" stroke="#dfe5ec" stroke-width="3.2" stroke-linecap="round"/>`
      : c.sweep === 2 ? `<path d="M108 ${H - 96}C170 ${H - 112} 250 ${H - 104} 268 ${H - 84}C286 ${H - 62} 262 ${H - 40} 214 ${H - 38}L128 ${H - 42}C96 ${H - 48} 60 ${H - 60} 6 ${H - 40}L0 ${H - 10}L${L} ${H - 10}L${L} ${H - 60}C400 ${H - 82} 340 ${H - 92} 296 ${H - 116}L200 ${H - 124}L120 ${H - 100}Z" fill="${c.two}" clip-path="url(#${id}b)" opacity=".96"/>` : '';
    return `<svg class="car" viewBox="-14 0 ${L + 28} ${H}" data-car="${key}" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="${id}p" gradientUnits="userSpaceOnUse" x1="0" y1="${H - peak}" x2="0" y2="${f1(H - sill)}"><stop offset="0" stop-color="${lite(col, .42)}"/><stop offset=".2" stop-color="${lite(col, .1)}"/><stop offset=".36" stop-color="${lite(col, .3)}"/><stop offset=".47" stop-color="${col}"/><stop offset=".68" stop-color="${dark(col, .46)}"/><stop offset=".86" stop-color="${dark(col, .72)}"/><stop offset="1" stop-color="${dark(col, .58)}"/></linearGradient>
      <linearGradient id="${id}e" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".1" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#5d6f86"/><stop offset=".3" stop-color="#1d2632"/><stop offset="1" stop-color="#07090d"/></linearGradient>
      <radialGradient id="${id}d"><stop offset="0" stop-color="#2a2b2f"/><stop offset=".55" stop-color="#6b6e74"/><stop offset="1" stop-color="#3a3c41"/></radialGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
      <filter id="${id}s" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="3.4"/></filter><filter id="${id}h" x="-100%" y="-200%" width="300%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
      <clipPath id="${id}b"><path d="${body}"/></clipPath><clipPath id="${id}i"><path d="${glass}"/></clipPath></defs>
      <g transform="translate(${L} 0) scale(-1 1)">
      <ellipse cx="${L / 2}" cy="${H - 1}" rx="${L * .5}" ry="6" fill="#000" opacity=".75" filter="url(#${id}s)"/>
      <path d="M${fx - rr} ${H - sill - 14}H${rx + rr}V${f1(H - sill + 9)}H${fx - rr}Z" fill="#050507"/>
      ${w && w[0][0] < 1 ? '' : wing}<path d="${body}" fill="url(#${id}p)"/>
      <g clip-path="url(#${id}b)">
        ${sweep}
        <path d="${curve(c.line, H)}L${L} ${H - 40}L${L} ${H}L0 ${H}L0 ${H - 50}Z" fill="#000" opacity=".17"/>
        <path d="${curve(c.line, H)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7" filter="url(#${id}s)"/><path d="${curve(c.line, H)}" fill="none" stroke="${lite(col, .75)}" stroke-opacity=".75" stroke-width="1.1"/><path d="${curve(c.line.map(p => [p[0], p[1] - 1.8]), H)}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.5"/>
        <path d="${curve(c.low, H)}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" filter="url(#${id}s)"/><path d="${curve(c.low, H)}" fill="none" stroke="${lite(col, .5)}" stroke-opacity=".5" stroke-width="1"/>
        <rect x="0" y="${f1(H - sill - 6)}" width="${L}" height="12" fill="${dk}"/><path d="M0 ${H - sill - 10}L${fx - rr - 8} ${H - sill - 8}L${fx - rr - 8} ${H}L0 ${H}ZM${L} ${H - sill - 20}L${rx + rr + 14} ${H - sill - 12}L${rx + rr + 6} ${H}L${L} ${H}Z" fill="${dk}"/>
        ${c.accent ? `<rect x="0" y="${f1(H - sill - 7)}" width="${L}" height="1.8" fill="${c.accent}"/>` : ''}
        <rect width="${L}" height="${H}" fill="url(#${id}e)"/>
        <circle cx="${fx}" cy="${wy}" r="${rr + 5}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.6"/><circle cx="${rx}" cy="${wy}" r="${rr + 5}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.6"/>
        <circle cx="${fx}" cy="${wy}" r="${rr + 3.5}" fill="#040406"/><circle cx="${rx}" cy="${wy}" r="${rr + 3.5}" fill="#040406"/>
      </g>
      ${c.intake ? `<path d="${g(c.intake)}" fill="#060709"/><path d="${g(c.intake)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".9"/>` : ''}${c.vent ? `<path d="${g(c.vent)}" fill="#08090b"/>` : ''}
      ${c.kidney ? `<path d="M1 ${H - 70}L5 ${H - 73}L${c.kidney > 1 ? 8 : 7} ${H - (c.kidney > 1 ? 38 : 50)}L1 ${H - (c.kidney > 1 ? 36 : 50)}Z" fill="#050506"/>` : `<path d="M0 ${H - 46 - lift}L8 ${H - 44 - lift}L12 ${H - 28 - lift}L2 ${H - 26 - lift}Z" fill="#050506" clip-path="url(#${id}b)"/>`}
      <path d="${glass}" fill="url(#${id}g)" stroke="#08090b" stroke-width="3" stroke-linejoin="round"/>
      <g clip-path="url(#${id}i)">${c.cuts.map(x => `<path d="M${x - 3} ${H}L${x - 7} 0H${x + 1}L${x + 4} ${H}Z" fill="#07080a"/>`).join('')}<path d="M${c.glass[1][0] + 26} 0L${c.glass[0][0] + 28} ${H}h24L${c.glass[1][0] + 62} 0Z" fill="#fff" opacity=".1"/><path d="${curve(c.glass.slice(0, -1).map(p => [p[0], p[1] - 5]), H)}" fill="none" stroke="#dfe9f7" stroke-opacity=".22" stroke-width="2"/></g>
      ${c.slats ? [0, 1, 2, 3].map(i => { const [[a, b], [e, f]] = c.slats, t = i / 4; return `<path d="M${a + (e - a) * t} ${H - (b + (f - b) * t) + 2}l17 1.5l-3 3.4l-15 -1Z" fill="#08090b"/>`; }).join('') : ''}
      <g fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.15">${c.doors.map(door).join('')}<path d="M${c.head[2][0] + 6} ${H - c.head[2][1] + 1}Q${(fx + c.glass[0][0]) / 2} ${H - belt + 9} ${c.glass[0][0] - 2} ${H - c.glass[0][1] + 6}"/></g>
      ${c.doors.map(handle).join('')}
      <path d="${roof}" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5"/>
      ${c.lip ? `<path d="${g(c.lip)}" fill="${dk}"/>` : ''}
      <path d="M${c.glass[0][0] + 16} ${H - belt + 1}l-3 -7q-1 -7 7 -8q11 0 12 7q0 6 -6 7l-5 1Z" fill="${col}" stroke="#000" stroke-opacity=".5" stroke-width=".8"/><path d="M${c.glass[0][0] + 14} ${H - belt - 11}q9 -3 16 2" stroke="#fff" stroke-opacity=".6" fill="none"/>
      ${c.strip ? `<path d="M2 ${H - 66}L10 ${H - 65}" stroke="${c.strip}" stroke-width="2"/>` : ''}
      <path d="${g(c.head)}" fill="#11151b"/><g class="lamp"><path d="${g(c.head)}" fill="#e9f3ff" opacity=".85" filter="url(#${id}h)"/><path d="${g(c.head.map(p => [c.head[0][0] + (p[0] - c.head[0][0]) * .86 + 2, c.head[0][1] + (p[1] - c.head[0][1]) * .8 + 1, p[2]]))}" fill="#f4f9ff"/></g>
      <path d="${g(c.tail)}" fill="#3a0508"/><g class="stop"><path d="${g(c.tail)}" fill="#ff1d22" opacity=".95" filter="url(#${id}h)"/><path d="${g(c.tail)}" fill="#ff3034" stroke="#ff9a8e" stroke-width=".7"/></g>
      <path d="M${last - 16} ${H - sill - 4}h11v4.5h-11Z" fill="#c9ccd1"/>
      ${wheel(fx, wy, c, id, still)}${wheel(rx, wy, c, id, still)}
      </g></svg>`;
  }
  const url = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  /** The same car as a technical line drawing. */
  function plan(key) {
    const c = LIST[key], H = 170, L = c.len, sill = 21 + (c.lift || 0) * .5, rx = c.fo + c.wb, [n, d] = SPOKES[c.rim], g = (p, w = 1.1, o = .8) => `<path d="${curve(p, H, true)}" stroke-width="${w}" opacity="${o}"/>`; let r = ''; for (let i = 0; i < n; i++) r += `<path d="${d}" transform="rotate(${360 / n * i})"/>`;
    const w = x => `<g transform="translate(${x} ${H - c.r}) scale(${(c.r / 33).toFixed(3)})" stroke-width="1"><circle r="33" stroke-width="1.8"/><circle r="24"/><circle r="17.5" opacity=".5"/><circle r="5.2"/>${r}<path d="M-44 0H44M0 -44V44" opacity=".45" stroke-dasharray="9 3 2 3"/></g>`, a = c.r + 1;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 0 ${L + 28} ${H}"><g transform="translate(${L} 0) scale(-1 1)" fill="none" stroke="#d9eaff" stroke-linejoin="round" stroke-linecap="round"><path d="${curve(c.top, H)}L${f1(rx + a)} ${f1(H - sill)}A${c.r + 5} ${c.r + 5} 0 1 0 ${f1(rx - a)} ${f1(H - sill)}L${f1(c.fo + a)} ${f1(H - sill)}A${c.r + 5} ${c.r + 5} 0 1 0 ${f1(c.fo - a)} ${f1(H - sill)}Z" fill="#9cc6ff" fill-opacity=".09" stroke-width="1.9"/>${g(c.glass, 1.4, .95)}${g(c.head)}${g(c.tail)}${c.intake ? g(c.intake) : ''}${c.vent ? g(c.vent) : ''}<path d="${curve(c.line, H)}" stroke-width=".9" opacity=".6"/><path d="${curve(c.low, H)}" stroke-width=".8" opacity=".4"/>${c.doors.map(([p, q]) => `<path d="M${p + 3} ${H - c.glass[0][1]}C${p - 4} ${H - 76} ${p - 2} ${H - 46} ${p + 5} ${f1(H - sill - 8)}H${f1(Math.min(q, rx - c.r - 5) - 5)}" stroke-width=".9" opacity=".7"/><path d="M${q - 25} ${H - c.glass[0][1] + 10}h17" opacity=".8"/>`).join('')}${c.cuts.map(x => `<path d="M${x} ${H - c.glass[0][1]}L${x - 4} ${H - Math.max(...c.glass.map(p => p[1])) + 2}" opacity=".8"/>`).join('')}${c.wing ? `<path d="M${c.wing.map(p => p[0] + ' ' + (H - p[1])).join('L')}" stroke-width="1.4"/>` : ''}${w(c.fo)}${w(rx)}</g></svg>`;
  }
  /** Puts a car in the box as still pictures plus two turning rims, which is cheap to animate. */
  function park(box, key, colour) {
    const c = LIST[key], W = c.len + 28, body = url(svg(key, colour, false)), rim = url(spokes(key)), at = x => `left:${f1((c.len - x + 14) / W * 100)}%;top:${f1((170 - c.r) / 170 * 100)}%;width:${(48 * c.r / 33 / W * 100).toFixed(2)}%`;
    box.style.aspectRatio = W + '/170'; box.innerHTML = `<img class="mirror" src="${body}" alt=""><i class="beam"></i><i class="trail"></i><img class="body" src="${body}" alt=""><img class="plan" src="${url(plan(key))}" alt=""><img class="rim" src="${rim}" alt="" style="${at(c.fo)}"><img class="rim" src="${rim}" alt="" style="${at(c.fo + c.wb)}"><div class="dims"><b>${c.len / 100} m</b><b>${c.wb / 100} m</b></div>`;
    const mid = p => f1((170 - p.reduce((s, q) => s + q[1], 0) / p.length) / 170 * 100) + '%'; box.style.setProperty('--hy', mid(c.head)); box.style.setProperty('--ty', mid(c.tail)); box.style.setProperty('--shape', `url("${body}")`); box.style.setProperty('--fw', f1((c.len - c.fo + 14) / W * 100) + '%'); box.style.setProperty('--rw', f1((c.len - c.fo - c.wb + 14) / W * 100) + '%');
  }
  /** The rev counter for the dashboard look. */
  function dial() {
    let s = ''; for (let i = 0; i <= 40; i++) { const a = (-215 + i * 5.75) * Math.PI / 180, big = i % 5 === 0, r = big ? 78 : 84, hot = i >= 32; s += `<path d="M${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}L${f1(Math.cos(a) * 92)} ${f1(Math.sin(a) * 92)}" stroke="${hot ? '#ff3a35' : '#eef1f5'}" stroke-width="${big ? 2.6 : 1.1}"/>`; if (big) s += `<text x="${f1(Math.cos(a) * 65)}" y="${f1(Math.sin(a) * 65 + 5)}" fill="${hot ? '#ff5a52' : '#eef1f5'}">${i / 5}</text>`; }
    return `<svg viewBox="-110 -110 220 220"><circle r="107" fill="#08090c"/><circle r="107" fill="none" stroke="#2c2f36" stroke-width="3"/><circle r="99" fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="1.2"/><g font-family="Chakra" font-size="15" text-anchor="middle">${s}</g><text y="-26" text-anchor="middle" font-family="Chakra" font-size="7.5" fill="#9aa1ab">x1000 r/min</text><text class="model" y="50" text-anchor="middle" font-family="Chakra" font-size="13" fill="#eef1f5"></text></svg><i class="needle"></i>`;
  }
  return { LIST, IDS, svg, park, dial };
})();
if (typeof module !== 'undefined') module.exports = Cars;
