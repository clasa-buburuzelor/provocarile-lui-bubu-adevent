/* Calendarul de Advent al lui Bubu — confetti and sparkles, drawn on the full-screen canvas #fx.
   Positions are in screen pixels; the loop runs only while something is moving. */

const FX = (() => {
  const canvas = document.getElementById('fx');
  const g = canvas.getContext('2d');
  const COLORS = ['#ff5d73', '#ffb400', '#2fb36b', '#4aa3df', '#9b6bd6', '#ff8a3c', '#ff7c98', '#3cc6c0'];
  let parts = [];
  let running = false;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  }
  addEventListener('resize', resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function start() {
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  /* confetti shot from (x, y) towards angle (radians, 0 = right, -π/2 = up) */
  function confetti(x, y, count = 80, { angle = -Math.PI / 2, spread = 1, power = 1, scale = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = angle + rnd(-0.5, 0.5) * spread;
      const v = rnd(9, 22) * power * scale;
      parts.push({
        kind: 'confetti',
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.3, 0.3),
        flip: rnd(0, Math.PI * 2),
        vf: rnd(0.08, 0.25),
        w: rnd(10, 18) * scale,
        h: rnd(6, 11) * scale,
        shape: pick(['rect', 'rect', 'circle', 'star']),
        color: pick(COLORS),
        life: rnd(160, 240),
        age: 0,
        scale,
      });
    }
    start();
  }

  /* twinkling stars around a rectangle (the opened ticket) */
  function sparkles(x, y, w, h, count = 26, scale = 1) {
    for (let i = 0; i < count; i++) {
      const side = Math.random();
      let px, py;
      if (side < 0.5) { px = x + rnd(0, w); py = side < 0.25 ? y : y + h; }
      else { px = side < 0.75 ? x : x + w; py = y + rnd(0, h); }
      parts.push({
        kind: 'spark',
        x: px, y: py,
        vx: rnd(-1.5, 1.5) * scale,
        vy: rnd(-2.5, 0.5) * scale,
        size: rnd(10, 26) * scale,
        color: pick(['#fff6a8', '#ffffff', '#ffd75e', '#ffe9f0']),
        life: rnd(40, 80),
        delay: Math.floor(rnd(0, 25)),
        age: 0,
      });
    }
    start();
  }

  function star(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  function loop() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    parts = parts.filter((p) => p.age < p.life + (p.delay || 0));
    for (const p of parts) {
      p.age++;
      if (p.kind === 'confetti') {
        p.vy += 0.42 * p.scale;
        p.vx *= 0.975;
        p.vy *= 0.975;
        p.x += p.vx + Math.sin(p.age / 9 + p.flip) * 0.8;
        p.y += p.vy;
        p.rot += p.vr;
        p.flip += p.vf;
        const fade = Math.min(1, (p.life - p.age) / 30);
        g.save();
        g.globalAlpha = Math.max(0, fade);
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.scale(1, Math.cos(p.flip));
        g.fillStyle = p.color;
        if (p.shape === 'rect') g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else if (p.shape === 'circle') { g.beginPath(); g.arc(0, 0, p.h * 0.7, 0, Math.PI * 2); g.fill(); }
        else star(g, p.w * 0.6);
        g.restore();
      } else {
        if (p.age < p.delay) continue;
        const a = (p.age - p.delay) / p.life;
        p.x += p.vx;
        p.y += p.vy;
        const s = Math.sin(a * Math.PI);
        g.save();
        g.globalAlpha = s;
        g.translate(p.x, p.y);
        g.rotate(a * 2);
        g.fillStyle = p.color;
        g.shadowColor = '#fff3a0';
        g.shadowBlur = 12;
        star(g, p.size * (0.5 + s * 0.5));
        g.restore();
      }
    }
    if (parts.length) requestAnimationFrame(loop);
    else {
      running = false;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return { confetti, sparkles };
})();
