// Little block worlds for the Minecraft-style looks. The worlds, their light and every texture are made here in code.
const Blocks = (() => {
  const N = 128, HT = 32, TAU = Math.PI * 2;
  const M = { grass: 1, dirt: 2, stone: 3, sand: 4, water: 5, log: 6, leaves: 7, birch: 8, pink: 9, planks: 10, cobble: 11, window: 12, coal: 13, diamond: 14, redstone: 15, gold: 16, rack: 17, lava: 18, glow: 19, obsidian: 20, endstone: 21, crystal: 22, snow: 23, books: 24, slate: 25, black: 26, bricks: 27, roof: 28, cherry: 30, pumpkin: 31, table: 32, trail: 33, carpet: 34, portal: 36, spruce: 37, cactus: 38, sandstone: 39, torch: 40, poppy: 41, dandelion: 42, tuft: 43, petals: 44, shroom: 45 };
  const EMIT = { 12: 13, 18: 15, 19: 15, 22: 15, 31: 15, 36: 11, 40: 14, 45: 7, 14: 8, 15: 6 };
  const passes = m => !m || m >= 40, sheer = m => m === 7 || m === 9 || m === 37;
  const path = z => 64 + 9 * Math.sin(z * TAU / N) + 4 * Math.sin(z * 3 * TAU / N + 1);
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- textures: 16x16 pixels, drawn once ---------- */
  function atlas() {
    const A = new Uint8Array(256 * 256 * 4), R = rng(77);
    const hex = c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
    const put = (id, x, y, c, a = 255) => { const i = (((id >> 4) * 16 + y) * 256 + (id & 15) * 16 + x) * 4; A[i] = c[0]; A[i + 1] = c[1]; A[i + 2] = c[2]; A[i + 3] = a; };
    const paint = (id, f) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = f(x, y); if (v) put(id, x, y, typeof v[0] === 'string' ? hex(v[0]) : v[0], v[1] ?? 255); } };
    const pick = (...c) => c[Math.floor(R() * c.length)];
    const all = (m, f) => { paint(m, f); for (const k of [64, 128]) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const s = ((m >> 4) * 16 + y) * 1024 + ((m & 15) * 16 + x) * 4, id = m + k, d = ((id >> 4) * 16 + y) * 1024 + ((id & 15) * 16 + x) * 4; A.copyWithin(d, s, s + 4); } };
    const top = (m, f, bottom) => { paint(m + 64, f); if (bottom !== false) paint(m + 128, bottom || f); };
    // soft clumps, so stone and dirt look like more than static
    const clump = () => { const g = Array.from({ length: 64 }, R); return (x, y) => g[(y >> 1) % 8 * 8 + (x >> 1) % 8] * .6 + R() * .4; };
    const shades = (...c) => { const k = clump(); return (x, y) => [c[Math.min(c.length - 1, Math.floor(k(x, y) * c.length))]]; };
    const dirt = shades('5b3f29', '6f4e33', '7f5a3b', '8d6846', '7a5637'), green = shades('4b7f2c', '57913a', '63a03f', '70ad48'), snowy = shades('dfe9f2', 'eef4f9', 'fafdff', 'e8f0f7');
    const rock = shades('686868', '757575', '7f7f7f', '8a8a8a'), slate = shades('35353a', '404046', '4a4a51', '55555c');
    all(M.dirt, dirt); all(M.stone, rock); all(M.slate, slate);
    const lip = Array.from({ length: 16 }, () => 12 + Math.floor(R() * 3));
    paint(M.grass, (x, y) => y >= lip[x] ? green(x, y) : dirt(x, y)); top(M.grass, green, dirt);
    paint(M.snow, (x, y) => y >= lip[15 - x] ? snowy(x, y) : dirt(x, y)); top(M.snow, snowy, dirt);
    all(M.sand, shades('d3c28c', 'dccc98', 'e4d6a6', 'dacb95')); all(M.trail, shades('8a6d42', '98794b', 'a58656', '8f7246'));
    paint(M.sandstone, (x, y) => y > 12 ? ['e0d3a2'] : y === 12 || y === 4 ? ['b9a56c'] : [pick('d6c68f', 'dccd99', 'd0bf86')]); top(M.sandstone, shades('dccd99', 'e2d5a6'));
    all(M.water, (x, y) => [((x + y * 3 + (y >> 2) * 5) % 13 < 3) ? '5b8fe6' : pick('2f62c4', '356bcf', '3a72d6')]);
    const bark = (m, a, b, c, rings) => { const col = Array.from({ length: 16 }, () => pick(a, b, c)); paint(m, (x, y) => [R() < .22 ? pick(a, b, c) : col[x]]); top(m, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return [d > 7 ? a : (Math.floor(d) % 2 ? rings[0] : rings[1])]; }); };
    bark(M.log, '4a3822', '5e482b', '6d5534', ['a98a54', 'bd9c62']); bark(M.cherry, '33202a', '432b36', '553744', ['c98f8c', 'dba6a0']);
    paint(M.birch, () => [pick('dcdcd2', 'e8e8e0', 'cfd0c5')]); for (let i = 0; i < 9; i++) { const y = Math.floor(R() * 16), x = Math.floor(R() * 13); for (let k = 0; k < 2 + R() * 3; k++) put(M.birch, Math.min(15, x + k), y, hex('3a3a36')); } top(M.birch, (x, y) => [Math.floor(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5))) % 2 ? 'c4b27c' : 'd6c591']);
    const leaf = (m, holes, ...c) => all(m, (x, y) => R() < holes ? ['000000', 0] : [pick(...c)]);
    leaf(M.leaves, .2, '2f6320', '3a7527', '478a30', '569b3b'); leaf(M.pink, .16, 'e58bb4', 'f0a3c6', 'f8bcd6', 'fcd3e4', 'd9739f'); leaf(M.spruce, .16, '1f4030', '284f3b', '326048', '3b6d53');
    const board = (a, b, c, line) => (x, y) => [y % 4 === 0 || (x === ((y >> 2) * 7 + 3) % 16) ? line : pick(a, b, c)];
    all(M.planks, board('a98650', 'b5915a', 'bf9c64', '94743f')); all(M.roof, board('4e3520', '5a3e26', '65472c', '36240f'));
    all(M.cobble, (x, y) => { const cx = (x + ((y >> 2) % 2) * 3) % 6, cy = y % 4; return [cx === 0 || cy === 0 ? '4d4d4d' : pick('7a7a7a', '8b8b8b', '979797', '828282')]; });
    all(M.bricks, (x, y) => [y % 4 === 0 || (x + ((y >> 2) % 2) * 4) % 8 === 0 ? '190b0e' : pick('351a20', '3f2027', '2d161b')]);
    all(M.window, (x, y) => x < 1 || y < 1 || x > 14 || y > 14 || x === 7 || y === 8 ? ['5b4426'] : [pick('ffd98a', 'ffe3a1', 'ffcf73'), 128]);
    const ore = (m, a, b, base, lit) => { const spots = []; for (let i = 0; i < 6; i++) spots.push([2 + Math.floor(R() * 11), 2 + Math.floor(R() * 11)]); all(m, (x, y) => { for (const [u, v] of spots) { const d = Math.abs(x - u) + Math.abs(y - v); if (d < 2) return [d ? a : b, lit ? 128 : 255]; } return base(x, y); }); };
    ore(M.coal, '262626', '3a3a3a', rock); ore(M.diamond, '3fd8d6', 'c4fffb', slate, 1); ore(M.redstone, 'd01a12', 'ff6a55', slate, 1); ore(M.gold, 'f0c23a', 'fff0a0', rock);
    all(M.rack, shades('4f1717', '642020', '772a2a', '8a3734')); all(M.black, shades('1c191f', '26222a', '312c36', '221e26'));
    all(M.lava, (x, y) => { const v = Math.sin(x * .8 + Math.sin(y * .6) * 1.6) + Math.sin(y * .9 + x * .3); return [v > .9 ? 'ffe17a' : v > .1 ? 'ff9d2a' : v > -.8 ? 'f2701a' : 'cf4a10', 128]; });
    all(M.glow, (x, y) => [(x * 7 + y * 5) % 11 < 3 ? 'a86f35' : pick('ffd98a', 'fff0bd', 'f3bd66'), 128]);
    all(M.obsidian, shades('0d0915', '161022', '20172f', '2d2142')); all(M.endstone, shades('cfd19a', 'dadca6', 'e5e7b8', 'd5d69f'));
    all(M.crystal, (x, y) => [Math.abs(x - 7.5) + Math.abs(y - 7.5) < 4 ? 'ffffff' : pick('f3a6ff', 'd67bff', 'ffc8ff'), 128]);
    paint(M.books, (x, y) => { const b = y % 8; if (b === 0 || b === 7 && y > 8 || x === 0 && y > 14) return [pick('a98650', 'b5915a')]; if (b > 5) return ['2b1c0e']; const k = (x * 5 + (y >> 3) * 3) >> 3; return [['8c2f2a', '2f5d8c', '3d7a3c', 'b08a35', '6b3d86', '9a5a2e'][(k * 7 + (y >> 3)) % 6]]; }); top(M.books, board('a98650', 'b5915a', 'bf9c64', '7c6036'));
    paint(M.table, (x, y) => y > 11 ? ['a01f2c'] : (x === 2 || x === 13) && y > 7 ? ['56e0dc', 128] : [pick('161022', '20172f', '0d0915')]); top(M.table, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 7 ? ['7a141f'] : d < 3 ? ['f3e9cf'] : [pick('a01f2c', 'b02836')]; });
    all(M.carpet, (x, y) => [x === 0 || x === 15 ? 'd9a441' : pick('7d1f33', '8b263c', '731b2e')]);
    paint(M.pumpkin, (x, y) => { const eye = y > 8 && y < 12 && (x > 2 && x < 6 || x > 9 && x < 13), mouth = y > 2 && y < 6 && x > 2 && x < 13 && (y > 3 || x % 3); return eye || mouth ? ['ffe27a', 128] : [x % 4 === 0 ? 'b8610f' : pick('d97a1a', 'e2851f')]; }); top(M.pumpkin, (x, y) => [x % 4 === 0 ? 'b8610f' : pick('d97a1a', 'cf7217')]);
    all(M.portal, (x, y) => { const v = Math.sin(x * .9 + y * .5) + Math.sin(y * .8 - x * .4); return [v > .6 ? 'd58bff' : v > -.4 ? '9a35e8' : '6a17b8', 128]; });
    paint(M.cactus, (x, y) => [x % 4 === 1 ? '2f5a1c' : (x % 4 === 3 && y % 3 === 0) ? 'e6e8c0' : pick('4d8a2c', '579634')]); top(M.cactus, () => [pick('64a53f', '71b24a')]);
    // thin things
    all(M.torch, (x, y) => y > 7 ? [y > 8 ? 'fff3b0' : 'ffc04a', 128] : [pick('6d5534', '84683f')]);
    const flower = (m, a, b) => paint(m, (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 9.5); return d < 1.1 ? [b] : d < 3.1 ? [a] : (x === 7 && y < 8) || (y === 3 && x > 7 && x < 10) || (y === 4 && x > 4 && x < 7) ? ['3f7f2b'] : ['000000', 0]; });
    flower(M.poppy, 'd8261c', '3a0d0a'); flower(M.dandelion, 'ffd92e', 'f0a81a');
    const blade = Array.from({ length: 16 }, () => 3 + Math.floor(R() * 11)); paint(M.tuft, (x, y) => y < blade[x] && (x + (y >> 2)) % 3 ? [pick('4b7f2c', '63a03f', '7cb850')] : ['000000', 0]);
    paint(M.petals, (x, y) => y < 3 && R() < .55 ? [pick('f8bcd6', 'fcd3e4', 'f0a3c6')] : ['000000', 0]);
    paint(M.shroom, (x, y) => y > 4 && y < 9 && x > 3 && x < 12 && !(y === 8 && (x < 5 || x > 10)) ? [(x + y) % 5 === 0 ? 'ffe9d0' : 'ff5a2e', 128] : y < 5 && x > 6 && x < 9 ? ['e8d9c0'] : ['000000', 0]);
    // the average colour of every tile, used far away so the ground doesn't shimmer
    for (let id = 0; id < 192; id++) { const s = [0, 0, 0, 0, 0]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = (((id >> 4) * 16 + y) * 256 + (id & 15) * 16 + x) * 4; if (A[i + 3]) { s[0] += A[i]; s[1] += A[i + 1]; s[2] += A[i + 2]; s[3]++; s[4] += A[i + 3] < 200; } } if (s[3]) put(255, id & 15, id >> 4, [s[0] / s[3], s[1] / s[3], s[2] / s[3]], s[4] > s[3] / 2 ? 128 : 255); }
    return A;
  }

  /* ---------- worlds: 128 x 32 x 128 blocks that repeat for ever ---------- */
  function world(kind) {
    const V = new Uint8Array(N * N * HT), R = rng(kind.length * 991 + kind.charCodeAt(0) * 37 + kind.charCodeAt(1)), w = v => (v % N + N) % N;
    const at = (x, y, z) => (y * N + w(z)) * N + w(x), get = (x, y, z) => y < 0 || y >= HT ? 0 : V[at(x, y, z)];
    const set = (x, y, z, m) => { if (y >= 0 && y < HT) V[at(x, y, z)] = m; };
    const noise = c => { const g = Array.from({ length: c * c }, R); return (x, z) => { x = w(x) * c / N; z = w(z) * c / N; const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j), q = (a, b) => g[(b % c) * c + a % c]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
    const n1 = noise(6), n2 = noise(14), n3 = noise(30), hill = (x, z) => n1(x, z) * .62 + n2(x, z) * .28 + n3(x, z) * .1;
    const off = (x, z) => { let d = Math.abs(w(x) - path(w(z))); return Math.min(d, N - d); };
    const each = f => { for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) f(x, z, off(x, z)); };
    const box = (x0, y0, z0, x1, y1, z1, m) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, m); };
    const col = new Int16Array(N * N), top = (x, z) => col[w(z) * N + w(x)];

    if (['day', 'night', 'cherry', 'sunset', 'snow', 'desert'].includes(kind)) {
      const cold = kind === 'snow', dry = kind === 'desert', skin = cold ? M.snow : dry ? M.sand : M.grass;
      each((x, z, d) => {
        const y = Math.floor(7 + smooth(5, 34, d) * (dry ? 8 : 19) * hill(x, z) * 1.25 + smooth(3, 7, d) * 1.2); col[z * N + x] = y;
        const wet = !dry && d < 3.2 + n3(x, z);
        for (let k = 0; k <= y; k++) set(x, k, z, k === y ? (wet || !cold && d < 5 ? M.sand : skin) : k > y - 4 ? (dry ? M.sandstone : M.dirt) : M.stone);
        if (wet) { set(x, 7, z, M.water); set(x, 8, z, 0); col[z * N + x] = 7; } else if (dry && d < 2) set(x, y, z, M.trail);
        // bare rock on steep, high ground
        if (!dry && !wet && y > 20 - n3(x, z) * 4) { set(x, y, z, cold || y > 23 ? M.snow : M.stone); for (let k = y - 3; k < y; k++) set(x, k, z, M.stone); }
      });
      const homes = [];
      if (kind !== 'cherry' && !dry) for (const [z, side] of kind === 'night' ? [[8, 1], [30, -1], [44, 1], [66, -1], [84, 1], [108, -1]] : [[22, 1], [60, -1], [100, 1]]) { // cottages with lit windows
        const x = Math.round(path(z)) + side * 12, y = top(x - side * 3, z); homes.push([x, z]);
        for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { for (let k = y + 1; k < HT; k++) set(x + a, k, z + b, 0); box(x + a, Math.max(1, y - 6), z + b, x + a, y - 1, z + b, M.dirt); set(x + a, y, z + b, skin); col[w(z + b) * N + w(x + a)] = y; }
        box(x - 3, y, z - 3, x + 3, y, z + 3, M.cobble); box(x - 3, y + 1, z - 3, x + 3, y + 4, z + 3, M.planks); box(x - 2, y + 1, z - 2, x + 2, y + 4, z + 2, 0);
        for (const a of [-3, 3]) for (const b of [-3, 3]) box(x + a, y + 1, z + b, x + a, y + 4, z + b, cold ? M.cherry : M.log);
        for (const b of [-1, 1]) { box(x - 3, y + 2, z + b, x - 3, y + 3, z + b, M.window); box(x + 3, y + 2, z + b, x + 3, y + 3, z + b, M.window); }
        box(x - 1, y + 2, z - 3, x + 1, y + 3, z - 3, M.window); box(x, y + 1, z + 3, x, y + 2, z + 3, M.roof);
        for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) box(Math.min(x + s * (4 - k), x + s * (4 - k)), y + 4 + k, z - 4, x + s * (4 - k), y + 4 + k, z + 4, M.roof);
        for (let k = 1; k < 4; k++) for (const b of [-3, 3]) box(x - 3 + k, y + 4 + k, z + b, x + 3 - k, y + 4 + k, z + b, M.planks); box(x - 3, y + 5, z - 2, x + 3, y + 5, z + 2, 0);
        if (cold) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let k = HT - 2; k > y; k--) if (get(x + a, k, z + b)) { set(x + a, k, z + b, M.snow); break; }
      }
      const free = (x, z, r) => homes.every(([a, b]) => Math.max(Math.abs(x - a), Math.abs(z - b)) > 5 + r);
      const placed = [], want = dry ? 90 : kind === 'cherry' ? 74 : 120;
      for (let i = 0; i < 2600 && placed.length < want; i++) {
        const x = Math.floor(R() * N), z = Math.floor(R() * N), d = off(x, z), y = top(x, z), r = kind === 'cherry' ? 4 : 2;
        if (d < r + 5 || !free(x, z, r + 1) || get(x, y, z) !== skin || y > 20 || placed.some(([a, b]) => Math.hypot(a - x, b - z) < r * 2)) continue; placed.push([x, z]);
        if (dry) { const k = 2 + Math.floor(R() * 3); box(x, y + 1, z, x, y + k, z, M.cactus); continue; }
        if (cold) { const k = 6 + Math.floor(R() * 3); for (let j = 2; j <= k + 1; j++) { const s = j > k ? 0 : Math.min(3, Math.ceil((k + 1 - j) / 2) + (j % 2)); for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (Math.abs(a) + Math.abs(b) <= s + (s > 1 ? 1 : 0)) set(x + a, y + j, z + b, M.spruce); } box(x, y + 1, z, x, y + k - 1, z, M.log); set(x, y + k + 2, z, M.snow); continue; }
        if (kind === 'cherry') { const k = 5 + Math.floor(R() * 3); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let j = -2; j <= 2; j++) if (a * a + b * b + j * j * 5 < 18 + R() * 4 - (j < 0 ? 3 : 0)) set(x + a, y + k + j, z + b, M.pink); box(x, y + 1, z, x, y + k, z, M.cherry); continue; }
        const k = 4 + Math.floor(R() * 3), birch = R() < .3;
        for (let j = k - 2; j <= k + 1; j++) { const s = j < k ? 2 : 1; for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) if (!(Math.abs(a) === s && Math.abs(b) === s && (j > k || R() < .5))) set(x + a, y + j, z + b, M.leaves); }
        box(x, y + 1, z, x, y + k, z, birch ? M.birch : M.log);
      }
      if (dry) for (const [z, s, q] of [[40, 1, 9], [98, -1, 11]]) { const x = Math.round(path(z)) + s * (q + 9), y = 8; for (let k = 0; k <= q; k++) box(x - q + k, y + k, z - q + k, x + q - k, y + k, z + q - k, M.sandstone); }
      each((x, z, d) => { const y = top(x, z), m = get(x, y, z); if (get(x, y + 1, z) || m !== M.grass || d < 4) return; const r = R(); if (kind === 'cherry') { if (r < .4) set(x, y + 1, z, r < .3 ? M.petals : M.tuft); } else if (r < .2) set(x, y + 1, z, r < .025 ? M.poppy : r < .05 ? M.dandelion : M.tuft); });
      const lamp = kind === 'night' ? 9 : kind === 'cherry' || cold ? 16 : 0;
      if (lamp) for (let z = 3; z < N; z += lamp) for (const s of [-1, 1]) { const zz = z + (s > 0 ? lamp >> 1 : 0), x = Math.round(path(zz)) + s * 6, y = top(x, zz); if (!free(x, zz, 0)) continue; set(x, y + 1, zz, M.log); if (lamp === 9 && z % 2) set(x, y + 2, zz, M.pumpkin); else { set(x, y + 2, zz, M.log); set(x, y + 3, zz, M.torch); } }
    }
    if (kind === 'cave') {
      V.fill(M.stone); const side = noise(10), roof = noise(16);
      each((x, z, d) => { for (let y = 0; y < HT; y++) { if (y < 9 + n2(x, z) * 4) set(x, y, z, M.slate); const a = d / (6.5 + side(x, z) * 9), b = (y - 12) / (5 + roof(x, z) * 8); if (y > 3 + n2(x, z) * 6 && a * a + b * b < 1) set(x, y, z, 0); } });
      for (let i = 0; i < 3400; i++) { const x = Math.floor(R() * N), y = 3 + Math.floor(R() * 26), z = Math.floor(R() * N), r = R(), m = r < .3 ? M.coal : r < .55 ? M.gold : r < .84 ? M.diamond : M.redstone; for (let k = 0; k < 5; k++) { const a = x + Math.floor(R() * 2), b = y + Math.floor(R() * 2), c = z + Math.floor(R() * 2); if (get(a, b, c)) set(a, b, c, m); } }
      const bare = []; for (let y = 5; y < 27; y++) each((x, z) => { if (get(x, y, z) && (!get(x + 1, y, z) || !get(x - 1, y, z) || !get(x, y + 1, z) || !get(x, y, z - 1))) bare.push([x, y, z]); });
      for (const [x, y, z] of bare) if (R() < .02) { const r = R(), m = r < .5 ? M.diamond : r < .75 ? M.gold : M.redstone; for (let k = 0; k < 4; k++) { const a = x + Math.floor(R() * 2), b = y + Math.floor(R() * 2), c = z + Math.floor(R() * 2); if (get(a, b, c)) set(a, b, c, m); } }
      each((x, z) => { for (let y = 1; y < 6; y++) if (!get(x, y, z)) set(x, y, z, M.lava); });
      for (let z = 4; z < N; z += 7) { const x = Math.round(path(z)) + (z % 2 ? 4 : -4); for (let y = 6; y < 14; y++) if (!get(x, y, z) && ![0, M.lava].includes(get(x, y - 1, z))) { set(x, y, z, M.torch); break; } }
      for (let i = 0; i < 9; i++) { const z = Math.floor(R() * N), x = Math.round(path(z)) + (i % 2 ? 1 : -1) * (6 + Math.floor(R() * 3)); for (let y = HT - 1; y > 1; y--) if (!get(x, y, z)) set(x, y, z, M.lava); }
    }
    if (kind === 'nether') {
      const roof = noise(12);
      each((x, z, d) => { const y = Math.floor(2 + smooth(5, 30, d) * hill(x, z) * 24 + n3(x, z) * 3 - (d < 5 ? 2 : 0)), c = Math.floor(29 - roof(x, z) * 9 * smooth(2, 12, d) - n3(x, z) * 3); col[z * N + x] = Math.max(y, 5); for (let k = 0; k < HT; k++) if (k <= y || k >= c) set(x, k, z, n2(x + 40, z) > .68 ? M.black : M.rack); else if (k <= 5) set(x, k, z, M.lava);
        if (d > 4 && get(x, c - 1, z) === 0 && n3(x + 9, z + 31) > .8) for (let k = 1; k < 2 + R() * 3; k++) set(x, c - k, z, M.glow); });
      for (let i = 0; i < 13; i++) { const z = Math.floor(R() * N), x = Math.round(path(z)) + (i % 2 ? 1 : -1) * (9 + Math.floor(R() * 14)); for (let y = HT - 1; y > 4; y--) for (const a of [0, 1]) if (!get(x + a, y, z)) set(x + a, y, z, M.lava); }
      for (const z of [34, 96]) { for (let x = 0; x < N; x++) { box(x, 17, z, x, 17, z + 4, M.bricks); if (x % 2) { set(x, 18, z, M.bricks); set(x, 18, z + 4, M.bricks); } if (x % 14 === 4) for (const b of [0, 4]) if (off(x, z) > 6) box(x, 1, z + b, x + 1, 16, z + b, M.bricks); if (x % 14 === 11) set(x, 18, z + (x % 4 ? 1 : 3), M.torch); } }
      { const z = 66, x = Math.round(path(z)) + 11; box(x - 4, 7, z - 2, x + 4, 8, z + 2, M.black); for (let a = -2; a <= 2; a++) for (let y = 9; y < 16; y++) for (let k = -3; k < 4; k++) if (y > 8) set(x + a, y, z + k, 0); box(x - 2, 9, z, x + 2, 15, z, M.obsidian); box(x - 1, 10, z, x + 1, 14, z, M.portal); }
      each((x, z, d) => { const y = top(x, z); if (y > 5 && !get(x, y + 1, z) && d > 4 && R() < .03) set(x, y + 1, z, M.shroom); });
    }
    if (kind === 'end') {
      each((x, z, d) => { const v = n1(x, z) * .55 + n2(x, z) * .45, e = v - .4 + (d < 7 ? -.12 : 0); if (e < 0) return; const y = Math.floor(8 + Math.min(d < 7 ? 2 : 4, e * 22)); col[z * N + x] = y; for (let k = Math.max(0, Math.floor(y - 2 - e * 38)); k <= y; k++) set(x, k, z, M.endstone); });
      for (let i = 0; i < 9; i++) { const z = 6 + i * 14, s = i % 2 ? 1 : -1, x = Math.round(path(z)) + s * (12 + (i * 5) % 9), k = 17 + (i * 7) % 11, r = 2 + i % 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r + 1) box(x + a, 0, z + b, x + a, k, z + b, M.obsidian); set(x, k + 1, z, M.black); set(x, k + 2, z, M.crystal); }
      for (let i = 0; i < 60; i++) { const x = Math.floor(R() * N), z = Math.floor(R() * N), y = top(x, z); if (!y || off(x, z) < 7 || get(x, y, z) !== M.endstone || get(x, y + 1, z)) continue; const k = 3 + Math.floor(R() * 5); box(x, y + 1, z, x, y + k, z, M.cherry); set(x, y + k + 1, z, M.pink); if (R() < .6) { set(x + 1, y + k - 1, z, M.cherry); set(x + 1, y + k, z, M.pink); } }
    }
    if (kind === 'library') {
      each((x, z, d) => { const bay = z % 16, deep = bay > 4 && bay < 13 ? 9 : 5; for (let y = 0; y < HT; y++) { let m = 0; if (y < 7) m = M.roof; else if (y === 7) m = d < 1.6 ? M.carpet : M.planks; else if (y > 17) m = M.roof; else if (d > deep) m = y === 12 || y === 17 ? M.log : M.books; else if (y === 17 && (bay === 4 || bay === 13)) m = M.log; set(x, y, z, m); } });
      for (let z = 0; z < N; z += 16) for (const s of [-1, 1]) { const zz = z + 8, x = Math.round(path(zz)) + s * 6; box(x, 8, zz, x, 8, zz, M.table); set(x + s, 8, zz + 2, M.log); set(x + s, 9, zz + 2, M.torch); const c = Math.round(path(z)); set(c + s * 3, 17, z, M.glow); set(c + s * 3, 16, z, M.glow); box(c + s * 4, 8, z, c + s * 4, 17, z, M.log); }
    }
    return bake(V, kind);
  }

  // Light spreads from torches, lava and the sky one block at a time, as it does in the game.
  function bake(V, kind) {
    const S = N * N, T = V.length, out = new Uint8Array(1024 * 512 * 4), light = [new Uint8Array(T), new Uint8Array(T)], open = !['cave', 'nether', 'library'].includes(kind);
    const spread = (L, q) => { for (let i = 0; i < q.length; i++) { const p = q[i], v = L[p] - 1; if (v < 1) continue; const x = p & 127, z = p >> 7 & 127, b = p - x; const go = k => { if (L[k] < v && (passes(V[k]) || sheer(V[k]))) { L[k] = v; q.push(k); } }; go(b + (x + 1 & 127)); go(b + (x - 1 & 127)); const c = p - (z << 7); go(c + ((z + 1 & 127) << 7)); go(c + ((z - 1 & 127) << 7)); if (p >= S) go(p - S); if (p + S < T) go(p + S); } };
    const a = [], s = []; for (let i = 0; i < T; i++) { const e = EMIT[V[i]]; if (e) { light[0][i] = e; a.push(i); } }
    if (open) for (let i = 0; i < S; i++) for (let p = T - S + i, v = 15; p >= 0 && v > 0; p -= S) { if (sheer(V[p])) v -= 2; else if (!passes(V[p])) break; if (v > 0) { light[1][p] = v; s.push(p); } }
    spread(light[0], a); spread(light[1], s);
    for (let y = 0; y < HT; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const p = (y * N + z) * N + x, o = (((y >> 3) * N + z) * 1024 + (y & 7) * N + x) * 4, m = V[p], air = passes(m); out[o] = m; out[o + 1] = air ? light[0][p] * 17 : 0; out[o + 2] = air ? light[1][p] * 17 : 0; out[o + 3] = 255; }
    return out;
  }

  /* ---------- the picture ---------- */
  const SUN = v => `vec3 sd=normalize(${v}),sx=normalize(cross(vec3(0,1,0),sd)),sy=cross(sd,sx); float sk=dot(d,sd); vec2 su=sk>0.?vec2(dot(d,sx),dot(d,sy))/sk:vec2(9.);`;
  const CLOUDS = (c, a) => `if(d.y>.02){vec2 p=(o.xz+d.xz*(46.-o.y)/d.y+vec2(t*.9,0.))/7.; float k=step(.6,n(floor(p)*.31+3.))*smoothstep(.02,.16,d.y); c=mix(c,${c},k*${a});}`;
  const STARS = a => `{vec3 s=abs(d); vec2 p=s.y>max(s.x,s.z)?d.xz/s.y:s.x>s.z?d.zy/s.x+3.:d.xy/s.z+7.; vec2 i=floor(p*90.); float k=step(.991,h(i)); c+=k*(.35+.65*h(i+5.))*${a}*(.75+.25*sin(t*1.5+h(i+9.)*40.));}`;
  const day = `c=mix(mix(vec3(.72,.84,.98),g0,.22),mix(vec3(.3,.52,.92),c1,.2),smoothstep(-.02,.55,d.y));`;
  const KIND = { // sky, sunlight, lowest light, torch strength, camera height, tilt, view distance
    day: [day + SUN('vec3(.42,.5,1.)') + `c+=vec3(1.,.9,.6)*exp(-length(su)*5.)*.35; c=mix(c,vec3(1.,.97,.8),step(max(abs(su.x),abs(su.y)),.085));` + CLOUDS('vec3(.97)', '.8'), 'vec3(1.,.97,.9)', .05, .7, 13.5, -.1, 62],
    sunset: [`c=mix(mix(vec3(1.,.55,.28),g0,.35),mix(vec3(.23,.2,.45),c1,.3),smoothstep(-.04,.42,d.y));` + SUN('vec3(-.3,.14,1.)') + `c+=vec3(1.,.5,.2)*exp(-length(su)*2.6)*.55; c=mix(c,vec3(1.,.9,.6),step(max(abs(su.x),abs(su.y)),.1));` + CLOUDS('mix(vec3(1.,.62,.5),g0,.25)', '.7'), 'vec3(1.,.74,.56)*.85', .05, .85, 13.5, -.1, 60],
    cherry: [`c=mix(mix(vec3(1.,.78,.84),g0,.25),mix(vec3(.42,.55,.92),c1,.25),smoothstep(-.02,.5,d.y));` + SUN('vec3(.35,.36,1.)') + `c+=vec3(1.,.8,.75)*exp(-length(su)*4.)*.3; c=mix(c,vec3(1.,.97,.9),step(max(abs(su.x),abs(su.y)),.085));` + CLOUDS('vec3(1.,.93,.95)', '.8'), 'vec3(1.,.93,.93)', .05, .75, 13.5, -.08, 60],
    desert: [`c=mix(mix(vec3(.98,.88,.68),g0,.2),mix(vec3(.28,.55,.85),c1,.15),smoothstep(-.02,.5,d.y));` + SUN('vec3(-.4,.55,1.)') + `c+=vec3(1.,.9,.6)*exp(-length(su)*4.)*.4; c=mix(c,vec3(1.,.98,.85),step(max(abs(su.x),abs(su.y)),.09));` + CLOUDS('vec3(1.,.98,.94)', '.5'), 'vec3(1.,.95,.84)', .05, .7, 14.5, -.1, 62],
    snow: [`c=mix(mix(vec3(.3,.36,.56),g0,.2),mix(vec3(.05,.07,.18),c0,.25),smoothstep(-.02,.45,d.y));` + STARS('1.') + `if(d.y>.05){vec2 p=d.xz/d.y*1.4; float b=fb(vec2(floor(p.x*9.)/9.*.9+t*.03,floor(p.y*3.)/3.*.35)); c+=mix(mix(vec3(.2,1.,.6),g0,.35),mix(vec3(.5,.3,1.),g1,.4),smoothstep(.1,.6,d.y))*smoothstep(.44,.8,b)*smoothstep(.05,.2,d.y)*(.55+bass*.5);}`, 'vec3(.36,.44,.7)', .05, 1.05, 13.5, -.06, 58],
    night: [`c=mix(mix(vec3(.09,.12,.26),g0,.12),mix(vec3(.015,.02,.06),c0,.2),smoothstep(-.02,.5,d.y));` + STARS('1.') + SUN('vec3(.38,.42,1.)') + `c+=vec3(.5,.6,.9)*exp(-length(su)*5.)*.22; vec2 mp=floor(su*62.); c=mix(c,vec3(.86,.9,.98)*(.84+.16*step(.35,h(mp))),step(max(abs(su.x),abs(su.y)),.08));` + CLOUDS('vec3(.12,.15,.26)', '.6'), 'vec3(.24,.31,.56)', .05, 1.35, 13.5, -.1, 58],
    cave: ['c=vec3(.012,.012,.018);', 'vec3(0.)', .2, 1.6, 12.5, -.02, 46],
    nether: ['c=mix(vec3(.3,.045,.025),g0*.4,.22);', 'vec3(0.)', .12, 1., 11.5, .04, 58],
    end: [`{vec3 s=abs(d); vec2 p=s.y>max(s.x,s.z)?d.xz/s.y:s.x>s.z?d.zy/s.x+3.:d.xy/s.z+7.; float k=h(floor(p*46.)); c=mix(vec3(.05,.03,.085),g1*.2,.3)*(.7+1.2*k*k)+mix(vec3(.5,.2,.9),g0,.3)*.2*smoothstep(.45,.8,fb(floor(p*24.)/9.+t*.02));}`, 'vec3(.85,.76,.95)', .16, 1.3, 13.5, -.1, 60],
    library: ['c=vec3(.03,.018,.03);', 'vec3(0.)', .1, 1.4, 11.2, -.01, 60]
  };
  const lib = kind => { const [sky, sun, amb, torch, , , far] = KIND[kind]; return `
uniform sampler2D wt,at;
float PZ(float z){z*=.0490873852;return 64.+9.*sin(z)+4.*sin(3.*z+1.);}
vec4 cell(vec3 c){if(c.y<0.||c.y>31.)return vec4(0.,0.,c.y<0.?0.:1.,1.);return texture2D(wt,(vec2(mod(c.y,8.),floor(c.y/8.))*128.+mod(c.xz,128.)+.5)/vec2(1024.,512.));}
vec4 tile(float id,vec2 u){return texture2D(at,(vec2(mod(id,16.),floor(id/16.))*16.+floor(clamp(u,0.,.9999)*16.)+.5)/256.);}
vec4 mean(float id){return texture2D(at,(vec2(240.)+vec2(mod(id,16.),floor(id/16.))+.5)/256.);}
vec3 sky(vec3 o,vec3 d){vec3 c; ${sky} return c;}
vec3 look(vec3 o,vec3 d){
  vec3 m=floor(o),s=sign(d),dl=1./max(abs(d),vec3(1e-5)),sd=(s*(m-o)+s*.5+.5)*dl,nm=vec3(0,1,0); float T=0.,id=0.,thin=0.; vec4 c,k=vec4(0.); vec2 uv=vec2(0.); bool hit=false;
  for(int i=0;i<150;i++){
    nm=step(sd,sd.yzx)*step(sd,sd.zxy); T=dot(min(sd,vec3(1e4)),nm)/max(1.,nm.x+nm.y+nm.z); sd+=nm*dl; m+=nm*s;
    if(T>${far}.||(m.y>31.&&s.y>0.)||(m.y<0.&&s.y<0.))break;
    c=cell(m); id=floor(c.r*255.+.5); if(id<.5)continue;
    vec3 l=clamp(o+d*T-m,0.,1.);
    if(id>39.5){
      if(id<40.5){vec3 a=(vec3(.4375,0.,.4375)-l)/d,b=(vec3(.5625,.625,.5625)-l)/d,e=min(a,b),f=max(a,b); float x=max(max(e.x,e.y),e.z),y=min(min(f.x,f.y),f.z); if(x<y&&y>0.){vec3 p=l+d*x; uv=vec2(.5,p.y); k=tile(id,uv); thin=1.; T+=x; hit=true;}}
      else{float a=(l.z-l.x)/(d.x-d.z),b=(1.-l.x-l.z)/(d.x+d.z); vec3 p=l+d*a,q=l+d*b; bool A=a>0.&&all(greaterThan(p,vec3(0.)))&&all(lessThan(p,vec3(1.))),B=b>0.&&all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))); vec4 u=A?tile(id,p.xy):vec4(0.),v=B?tile(id,q.xy):vec4(0.);
        if(u.a>.2&&(v.a<.2||a<b)){k=u;thin=1.;hit=true;}else if(v.a>.2){k=v;thin=1.;hit=true;}}
      if(hit)break; continue;
    }
    uv=nm.y>.5?l.xz:nm.x>.5?l.zy:l.xy; if(id==5.||id==18.)uv=fract(floor((uv+(nm.y>.5?vec2(t*.05,t*.03):vec2(0.,t*(id==5.?.5:.22))))*16.)/16.+.001);
    float f=id+(nm.y>.5?(s.y<0.?64.:128.):0.); k=tile(f,uv); if(k.a<.2){if(T<26.)continue; k=mean(f);} 
    vec4 av=mean(f); k=mix(k,vec4(av.rgb,k.a),smoothstep(12.,44.,T)); hit=true; break;
  }
  vec3 back=sky(o,d); if(!hit)return back;
  vec2 L; float face=1.;
  if(thin>.5)L=c.gb; else{ // smooth corners: average the light of the four blocks that meet there
    vec3 a=m-nm*s,U=nm.x>.5?vec3(0,0,1):vec3(1,0,0),W=nm.y>.5?vec3(0,0,1):vec3(0,1,0); vec3 l=o+d*T-m; vec2 g=clamp(vec2(dot(l,U),dot(l,W)),0.,1.);
    vec2 C=cell(a).gb,l0=cell(a-U).gb,l1=cell(a+U).gb,b0=cell(a-W).gb,b1=cell(a+W).gb,q0=cell(a-U-W).gb,q1=cell(a+U-W).gb,q2=cell(a-U+W).gb,q3=cell(a+U+W).gb;
    L=mix(mix(C+l0+b0+q0,C+l1+b0+q1,g.x),mix(C+l0+b1+q2,C+l1+b1+q3,g.x),g.y)*.25; face=nm.y>.5?(s.y<0.?1.:.55):nm.z>.5?.82:.66;}
  vec3 lit=${sun}*pow(L.y,1.5)*face+vec3(1.,.74,.44)*pow(L.x,1.7)*${torch.toFixed(2)}*(1.+bass*.3)*mix(1.,face,.5)+${amb.toFixed(2)}*face;
  vec3 col=k.rgb*lit; if(k.a<.75)col=k.rgb*(.92+bass*.25);
  if(id==5.&&nm.y>.5){vec3 rf=reflect(d,vec3(0,1,0)); col=mix(col,sky(o,rf),.2+.6*pow(1.-max(-d.y,0.),4.));}
  return mix(col,back,smoothstep(${far}.*.42,${far}.*.98,T));
}
`; };
  const scene = kind => { const k = KIND[kind]; return `float z=t*1.6; vec3 o=vec3(PZ(z)+.5,${k[4].toFixed(2)}+.35*sin(t*.31),z); vec3 f=normalize(vec3(PZ(z+13.)-PZ(z)+1.6*sin(t*.11),13.*${k[5].toFixed(3)},13.)),u=normalize(cross(vec3(0,1,0),f)),v=cross(f,u); return look(o,normalize(f*1.05+q.x*u+q.y*v))*.9;`; };
  // CSS needs the wooden boards too
  function plank() { const A = atlas(), c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), d = g.createImageData(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) for (let k = 0; k < 4; k++) d.data[((15 - y) * 16 + x) * 4 + k] = A[(y * 256 + M.planks * 16 + x) * 4 + k]; g.putImageData(d, 0, 0); return c.toDataURL(); }
  return { path, camera: k => KIND[k][4], atlas, world, lib, scene, plank, kinds: Object.keys(KIND) };
})();
