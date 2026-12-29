// Grows one cherry branch across the top corner, for the moon scene.
(() => {
  const c = document.querySelector('.branch'), g = c.getContext('2d'); let seed;
  const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  function grow() {
    seed = 4711; const W = c.width = innerWidth, H = c.height = innerHeight, k = Math.min(W, H * 1.7) / 1600, blooms = [];
    g.lineCap = 'round'; g.strokeStyle = '#0c090d';
    (function limb(x, y, a, len, w, depth) {
      const steps = 9; for (let i = 0; i < steps && (!depth || y < H * .46); i++) {
        const nx = x + Math.cos(a) * len / steps, ny = y + Math.sin(a) * len / steps; g.lineWidth = Math.max(1, w * (1 - i / steps * .55)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += R(-.13, .13);
        if (depth < 4 && i > 0 && R(0, 1) < (depth ? .45 : .85)) limb(x, y, a + (i % 2 ? -1 : 1) * R(.35, .85), len * R(depth ? .42 : .26, depth ? .62 : .44), w * .5, depth + 1);
        if (depth > 0 && R(0, 1) < .8) blooms.push([x + R(-9, 9) * k, y + R(-9, 9) * k, R(7, 15) * k, R(0, 6)]);
      }
    })(W + 20 * k, 90 * k, 3.06, 960 * k, 25 * k, 0);
    for (const [x, y, r, a] of blooms) {
      g.fillStyle = `hsl(${R(338, 352)} ${R(60, 85)}% ${R(74, 90)}%)`;
      for (let p = 0; p < 5; p++) { const q = a + p * 1.2566; g.beginPath(); g.ellipse(x + Math.cos(q) * r * .55, y + Math.sin(q) * r * .55, r * .56, r * .38, q, 0, 7); g.fill(); }
      g.fillStyle = '#b8325e'; g.beginPath(); g.arc(x, y, r * .17, 0, 7); g.fill();
    }
  }
  grow(); addEventListener('resize', grow);
})();
