/* Calendarul de Advent al lui Bubu — the Christmas tree and its ornaments.
   Everything is drawn in stage pixels (1600×900): the tree stands in the middle,
   from the star (y ≈ 10) down to the floor (y = 860), almost as wide as the screen.
   Every day has an ornament: a glass ball, drop, star, bell, oval or heart,
   or a candy in a twisted wrapper (salon/bomboană), with the number of the day on it.
   Where the ornaments hang, their kind and colour are the same every time for
   the same number of days (a seeded random), so the tree looks the same each morning. */

const Tree = (() => {
  const CX = 800;
  const TOP = 92;         // where the outline of the tree starts (the star is above it)
  const BASE = 850;
  const HALF = 640;       // half of the width at the base: the tree fills the screen
  /* The ornaments hang on staggered rows: every row is moved sideways by a
     different amount (0.38 of a step more than the row above), so no ornament
     hangs under another one, neither on the next row nor further down. */
  const ROWS = [185, 285, 385, 485, 585, 685, 785];
  const TIERS = ROWS;                            // a layer of branches for every row (its edge is 50 px lower)
  const STEP = 150;                              // between two ornaments on the same row
  const CAPS = ROWS.map((y, i) => spots(i).length);   // 37 places: room to spare, so the ornaments are not crowded
  const MAX = 25;

  function halfWidth(y) { return (HALF * (y - TOP)) / (BASE - TOP); }

  /* the places on row i, the ones nearest the trunk first */
  function spots(i) {
    const hw = halfWidth(ROWS[i]);
    let shift = ((i * 0.38) % 1) * STEP;
    if (shift > STEP / 2) shift -= STEP;
    const out = [];
    for (let m = -6; m <= 6; m++) {
      const dx = m * STEP + shift;
      if (Math.abs(dx) + 42 <= hw + 24) out.push(dx);
    }
    return out.sort((a, b) => Math.abs(a) - Math.abs(b));
  }

  
  /* a small seeded random generator (mulberry32) */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ================= the tree ================= */

  const BULBS = ['#ff4d4d', '#ffd23f', '#4dd97a', '#4db8ff', '#ff8adf'];

  function tierPath(i) {
    const b = TIERS[i] + 50 - (i === TIERS.length - 1 ? 10 : 0);
    const W = halfWidth(b) + 34;
    const n = Math.max(3, Math.round((2 * W) / 72));
    let d;
    if (i === 0) d = `M${CX},${TOP - 20} L${CX + W},${b}`;
    else {
      const ty = TIERS[i - 1] + 5;
      const tw = halfWidth(ty) * 0.75;
      d = `M${CX - tw},${ty} L${CX + tw},${ty} L${CX + W},${b}`;
    }
    // scalloped bottom edge, from right to left
    const step = (2 * W) / n;
    for (let k = 0; k < n; k++) {
      const x1 = CX + W - k * step, x2 = x1 - step;
      d += ` Q${(x1 + x2) / 2},${b + 26} ${x2},${b}`;
    }
    return { d: d + ' Z', b, W };
  }

  function draw(svg) {
    let s = `<defs>
      <linearGradient id="tg" x1="0" x2="1">
        <stop offset="0" stop-color="#145a2b"/><stop offset=".45" stop-color="#2fa356"/>
        <stop offset=".55" stop-color="#2b9a50"/><stop offset="1" stop-color="#145a2b"/>
      </linearGradient>
      <linearGradient id="tshade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".08"/>
      </linearGradient>
      <radialGradient id="starGlow"><stop offset="0" stop-color="#fff6a8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6a8" stop-opacity="0"/></radialGradient>
      <linearGradient id="starFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset="1" stop-color="#ffb400"/></linearGradient>
      <filter id="bulbGlow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>`;

    // shadow on the floor, trunk
    s += `<ellipse cx="${CX}" cy="866" rx="680" ry="22" fill="#3d1a08" opacity=".35"/>`;
    s += `<rect x="${CX - 42}" y="810" width="84" height="60" rx="8" fill="#7d4a1e"/><rect x="${CX - 42}" y="810" width="30" height="60" rx="8" fill="#9a5f2a"/>`;

    // the tiers, from the bottom up (each one covers the top of the one below)
    for (let i = TIERS.length - 1; i >= 0; i--) {
      const t = tierPath(i);
      s += `<path d="${t.d}" fill="url(#tg)" stroke="#0f4a22" stroke-width="4" stroke-linejoin="round"/>`;
      s += `<path d="${t.d}" fill="url(#tshade)"/>`;
      // a string of lights across the tier, drooping, every other one the other way
      if (i > 0) {
        const y0 = t.b - 70, x0 = CX - t.W * 0.8, x1 = CX + t.W * 0.8;
        const dip = i % 2 ? 46 : 36;
        const yL = i % 2 ? y0 : y0 + 20, yR = i % 2 ? y0 + 20 : y0;
        const at = (u) => [x0 + (x1 - x0) * u, yL + (yR - yL) * u + dip * 4 * u * (1 - u)];
        let pts = '';
        for (let u = 0; u <= 1.001; u += 0.05) pts += at(u).map((v) => v.toFixed(1)).join(',') + ' ';
        s += `<polyline points="${pts}" fill="none" stroke="#0b3a1a" stroke-width="3"/>`;
        const count = Math.round((x1 - x0) / 46);
        for (let k = 0; k <= count; k++) {
          const [x, y] = at(k / count);
          const c = BULBS[(k + i) % BULBS.length];
          s += `<g class="bulb d${(k + i) % 4}"><circle cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" r="11" fill="${c}" filter="url(#bulbGlow)"/><circle cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" r="7" fill="${c}"/></g>`;
        }
      }
    }

    // the star on top
    let star = '';
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 22 : 50;
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      star += `${(CX + Math.cos(a) * r).toFixed(1)},${(54 + Math.sin(a) * r).toFixed(1)} `;
    }
    s += `<circle class="star-glow" cx="${CX}" cy="54" r="100" fill="url(#starGlow)"/>`;
    s += `<polygon class="top-star" points="${star}" fill="url(#starFill)" stroke="#e08a00" stroke-width="5" stroke-linejoin="round"/>`;

    svg.innerHTML = s;
  }

  /* ================= where the ornaments hang ================= */

  const GLOBES = [
    ['#e63946', '#8e1b25'], ['#ffb703', '#a86a00'], ['#3a86ff', '#1b4ea8'], ['#8e5cf0', '#4f2aa3'],
    ['#ff5d8f', '#a8264f'], ['#2ec4b6', '#127a70'], ['#c0cbd8', '#5d6b80'], ['#ff7a1a', '#a84500'],
  ];
  const CANDIES = [
    ['#e63946', '#8e1b25'], ['#2fb36b', '#17693a'], ['#3a86ff', '#1b4ea8'],
    ['#ff5d8f', '#a8264f'], ['#ffb703', '#a86a00'], ['#8e5cf0', '#4f2aa3'],
  ];

  const KINDS = ['candy', 'globe', 'drop', 'star', 'candy', 'bell', 'oval', 'heart'];

  /* the glass shapes, in the 120×120 drawing: outline, where the string ends,
     the number (y, size) and the shine; all of them split at y = 68 when they open */
  const SHAPES = {
    drop: { d: 'M60,22 C70,40 95,58 95,82 A35,35 0 0 1 25,82 C25,58 50,40 60,22 Z', loop: 17, ny: 96, ns: 40, shine: [46, 72] },
    star: { d: starPath(60, 72, 52, 28), loop: 15, ny: 85, ns: 32, shine: [44, 58] },
    bell: { d: 'M60,30 C80,30 86,52 86,78 C86,90 92,96 100,100 L20,100 C28,96 34,90 34,78 C34,52 40,30 60,30 Z', loop: 24, ny: 84, ns: 36, shine: [46, 52], clapper: true },
    oval: { d: 'M60,24 C78,24 90,46 90,72 C90,98 78,118 60,118 C42,118 30,98 30,72 C30,46 42,24 60,24 Z', loop: 13, cap: 16, ny: 87, ns: 38, shine: [46, 50], ribs: true },
    heart: { d: 'M60,108 C20,82 14,60 22,46 C30,32 52,32 60,48 C68,32 90,32 98,46 C106,60 100,82 60,108 Z', loop: 40, ny: 82, ns: 34, shine: [34, 52] },
  };
  function starPath(cx, cy, R, r) {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const rr = k % 2 ? r : R;
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      d += (k ? ' L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ',' + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + ' Z';
  }

  /* n ornaments (1…25): [{ day, x, y, kind, color }], x/y = centre of the ball */
  function slots(n, order = 'mixed') {
    n = Math.max(1, Math.min(MAX, n));
    const r = rng(n * 7919 + 1224);
    // fill the rows evenly, the lower (wider) rows first
    const counts = CAPS.map(() => 0);
    for (let k = 0; k < n; k++) {
      let best = -1;
      for (let i = ROWS.length - 1; i >= 0; i--) {
        if (counts[i] >= CAPS[i]) continue;
        if (best < 0 || counts[i] / CAPS[i] < counts[best] / CAPS[best]) best = i;
      }
      counts[best]++;
    }
    const out = [];
    ROWS.forEach((y, i) => {
      const k = counts[i];
      if (!k) return;
      // the k places nearest the trunk; when two are as near, a random one of them
      const all = spots(i);
      const chosen = [];
      let j = 0;
      while (chosen.length < k) {
        const group = all.filter((dx) => Math.abs(Math.abs(dx) - Math.abs(all[j])) < 1);
        const need = k - chosen.length;
        chosen.push(...(group.length <= need ? group : shuffle(group.slice(), r).slice(0, need)));
        j += group.length;
      }
      chosen.sort((a, b) => a - b).forEach((dx) => {
        out.push({
          x: Math.round(CX + dx + (r() - 0.5) * 8),
          y: Math.round(y + (r() - 0.5) * 10),
        });
      });
    });
    // all the shapes, mixed (a few more candies, they are the easiest to read)
    const kinds = shuffle(out.map((_, i) => KINDS[i % KINDS.length]), r);
    let last = -1;
    out.forEach((o, i) => {
      o.kind = kinds[i];
      const pal = o.kind === 'candy' ? CANDIES : GLOBES;
      let c = Math.floor(r() * pal.length);
      if (c === last) c = (c + 1) % pal.length;
      last = c;
      o.color = pal[c];
      o.pattern = Math.floor(r() * 3);
    });
    // the numbers: in reading order, or mixed
    const days = out.map((_, i) => i + 1);
    if (order !== 'ordered') shuffle(days, r);
    out.forEach((o, i) => (o.day = days[i]));
    return out;
  }

  /* ================= one ornament (120×120, the ball centred at 60, 68) ================= */

  let uid = 0;
  function ornamentSvg(o) {
    const id = 'o' + ++uid;
    const [c, dark] = o.color;
    const num = o.day;
    const shape = SHAPES[o.kind];
    if (shape) {
      const [hx, hy] = shape.shine;
      return `<svg class="art" viewBox="0 0 120 120">
        <defs><radialGradient id="${id}" cx=".36" cy=".32" r=".8">
          <stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".2" stop-color="${c}"/><stop offset="1" stop-color="${dark}"/>
        </radialGradient>
        <clipPath id="${id}k"><path d="${shape.d}"/></clipPath></defs>
        <line x1="60" y1="-34" x2="60" y2="${shape.loop - 5}" stroke="#ffd23f" stroke-width="2.5"/>
        <circle cx="60" cy="${shape.loop}" r="5" fill="none" stroke="#e0b030" stroke-width="3"/>
        ${shape.clapper ? `<circle cx="60" cy="103" r="8" fill="#ffd23f" stroke="#9a7008" stroke-width="2"/>` : ''}
        <path d="${shape.d}" fill="url(#${id})" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/>
        <g clip-path="url(#${id}k)">
          ${shape.ribs ? `<ellipse cx="60" cy="72" rx="14" ry="48" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/><line x1="60" y1="20" x2="60" y2="120" stroke="#fff" stroke-width="3" opacity=".3"/>` : ''}
          ${o.pattern === 1 ? `<path d="M10,62 L110,62 M10,100 L110,100" stroke="#ffe08a" stroke-width="4" opacity=".8"/>` : ''}
          ${o.pattern === 2 ? [[38, 50], [82, 52], [36, 96], [84, 98], [60, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".45"/>`).join('') : ''}
        </g>
        <ellipse cx="${hx}" cy="${hy}" rx="8" ry="5" fill="#fff" opacity=".55" transform="rotate(-35 ${hx} ${hy})"/>
        ${shape.cap ? `<rect x="51" y="${shape.cap}" width="18" height="10" rx="3" fill="#ffd23f" stroke="#9a7008" stroke-width="1.5"/>` : ''}
        <text class="num" x="60" y="${shape.ny}" text-anchor="middle" fill="#fff" stroke="${dark}" stroke-width="7" style="font-size:${num > 9 ? shape.ns : shape.ns + 4}px">${num}</text>
      </svg>`;
    }
    if (o.kind === 'globe') {
      const deco = [
        // a wavy band
        `<path d="M19,64 Q29,54 39,64 T59,64 T79,64 T99,64 L101,74 Q91,84 81,74 T61,74 T41,74 T21,74 Z" fill="#fff" opacity=".28"/>`,
        // little dots
        [[30, 48], [88, 50], [26, 86], [94, 88], [60, 32], [60, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" opacity=".4"/>`).join(''),
        // two thin golden lines
        `<path d="M22,56 Q60,46 98,56 M22,84 Q60,94 98,84" fill="none" stroke="#ffe08a" stroke-width="3.5" opacity=".8"/>`,
      ][o.pattern];
      return `<svg class="art" viewBox="0 0 120 120">
        <defs><radialGradient id="${id}" cx=".36" cy=".32" r=".75">
          <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".18" stop-color="${c}"/><stop offset="1" stop-color="${dark}"/>
        </radialGradient>
        <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs>
        <line x1="60" y1="-34" x2="60" y2="16" stroke="#ffd23f" stroke-width="2.5"/>
        <circle cx="60" cy="14" r="5.5" fill="none" stroke="#e0b030" stroke-width="3"/>
        <circle cx="60" cy="68" r="42" fill="url(#${id})"/>
        ${deco}
        <ellipse cx="43" cy="47" rx="10" ry="6" fill="#fff" opacity=".55" transform="rotate(-35 43 47)"/>
        <rect x="49" y="19" width="22" height="12" rx="3" fill="url(#${id}c)" stroke="#9a7008" stroke-width="1.5"/>
        <text class="num" x="60" y="85" text-anchor="middle" fill="#fff" stroke="${dark}" stroke-width="8">${num}</text>
      </svg>`;
    }
    // candy (salon): body with stripes and two twisted ends
    const stripes = [
      `<pattern id="${id}p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="16" height="16" fill="${c}"/><rect width="7" height="16" fill="#fff" opacity=".85"/></pattern>`,
      `<pattern id="${id}p" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${c}"/><circle cx="7" cy="7" r="3" fill="#fff" opacity=".8"/></pattern>`,
      `<pattern id="${id}p" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><rect width="18" height="18" fill="${c}"/><rect width="4" height="18" fill="#ffe08a"/><rect x="9" width="4" height="18" fill="#fff" opacity=".7"/></pattern>`,
    ][o.pattern];
    const end = (s) => `<path d="M${60 - s * 30},68 L${60 - s * 54},44 Q${60 - s * 47},68 ${60 - s * 54},92 Z" fill="${c}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M${60 - s * 34},66 L${60 - s * 48},52 M${60 - s * 34},70 L${60 - s * 48},84 M${60 - s * 35},68 L${60 - s * 50},68" stroke="#fff" stroke-width="2.5" opacity=".6"/>`;
    return `<svg class="art" viewBox="0 0 120 120">
      <defs>${stripes}
        <radialGradient id="${id}s" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
      </defs>
      <line x1="60" y1="-34" x2="60" y2="38" stroke="#ffd23f" stroke-width="2.5"/>
      ${end(1)}${end(-1)}
      <ellipse cx="60" cy="68" rx="33" ry="30" fill="url(#${id}p)" stroke="${dark}" stroke-width="3"/>
      <ellipse cx="60" cy="68" rx="33" ry="30" fill="url(#${id}s)"/>
      <ellipse cx="60" cy="69" rx="25" ry="21" fill="#fff" stroke="${dark}" stroke-width="2.5"/>
      <text class="num" x="60" y="83" text-anchor="middle" fill="${dark}" stroke="#fff" stroke-width="2" style="font-size:${num > 9 ? 38 : 44}px">${num}</text>
    </svg>`;
  }

  return { draw, slots, ornamentSvg, MAX, CX };
})();
