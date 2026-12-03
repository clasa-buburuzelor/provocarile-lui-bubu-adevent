/* Calendarul de Advent al lui Bubu — the game.
   Stage of 1600×900 (scaled to the screen). A Christmas tree with one ornament
   for every day: a glass ball or a candy, with the number of the day on it.
   A child chooses the day and taps its ornament: Bubu climbs up the tree,
   hop by hop, taps the ornament, which swings, comes off the tree and flies
   to the middle of the screen, where it opens in two (the ball) or untwists
   (the candy). The folded ticket inside comes out and unfolds, with the
   challenge of the day, written by the teacher. "Arată răspunsul", "Bravo!"
   and "Înapoi la brad" work as in „Provocările lui Bubu”; an opened day gets
   a golden star, kept in the browser.

   What is written on a line (line 1 = day 1):
     text | answer      the answer is shown only when the teacher asks for it
     a lone ?           drawn as an empty box to fill in (3 + ? = 5)
     [buburuze 7]       drawn as 7 ladybugs (to count) */

const Game = (() => {
  const W = 1600;
  const H = 900;
  const $ = (id) => document.getElementById(id);

  const bubu = $('bubu');
  const body = $('bubuBody');
  const treeSvg = $('tree');
  const ornBox = $('ornaments');
  const hint = $('hint');
  const veil = $('veil');
  const bigOrn = $('bigOrn');
  const bigP1 = $('bigP1');
  const bigP2 = $('bigP2');
  const burst = $('burst');
  const paperFly = $('paperFly');
  const paper = $('paper');
  const flapTop = $('flapTop');
  const flaps = [$('flapTR'), $('flapBR')];
  const creases = $('creases');
  const stamp = $('stamp');
  const bravoBtn = $('bravoBtn');
  const closeBtn = $('closeBtn');
  const answerBtn = $('answerBtn');
  const answerBox = $('answer');
  const answerText = $('answerText');
  const counter = $('counter');
  const openedNum = $('openedNum');
  const totalNum = $('totalNum');

  /* pastel paper colours: [paper, darker edge / back] */
  const PAPERS = [
    ['#fff3a8', '#efd767'],
    ['#ffd6e0', '#f4a7bc'],
    ['#cff3dc', '#93d9ae'],
    ['#d4eaff', '#9cc8f1'],
    ['#e8dcff', '#c3aaf0'],
    ['#ffe0c2', '#f4b981'],
  ];

  const SIZE = 160;                     // Bubu's picture (square)
  const FEET = 152;                     // from the top of the picture to Bubu's feet
  const HOME = { x: 170, y: 608 };      // Bubu on the floor, left of the tree (top-left corner)
  const BALL = { x: 800, y: 454 };      // centre of the big ornament (#bigOrn)
  const PACKET = { x: 490, y: 615 };    // centre of the folded ticket inside #paperFly (stage coords)
  const PAPER_C = { x: 800, y: 440 };   // centre of the opened ticket
  const PAPER_UP = { x: 800, y: 330 };  // …moved up, when the answer is shown under it
  const OPENED_KEY = 'advent-bubu:opened';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  let scale = 1, ox = 0, oy = 0;
  let items = [];
  let opts = { letterCase: 'asis', font: 'print', order: 'mixed', onlyPast: false };
  let slots = [];             // the ornaments now on the tree (see js/tree.js)
  let state = 'off';          // off | idle | busy | reveal
  let idleAnim = null;        // promise of the idle animation running now
  let entered = false;
  let starred = false;
  let current = null;         // { day, text, answer, slot } on the opened ticket
  let paperT = 'none';        // transform of the opened ticket now
  let path = [];              // Bubu's hops up the tree, to come back the same way
  let returning = null;       // promise: Bubu is on his way down
  let typed = '';             // digits typed on the keyboard
  let typedTimer = 0;
  let hintTimer = 0;
  const B = { x: HOME.x, y: HOME.y };

  let opened = new Set();
  try { opened = new Set(JSON.parse(localStorage.getItem(OPENED_KEY) || '[]')); } catch (e) { /* nothing saved */ }
  const saveOpened = () => {
    try { localStorage.setItem(OPENED_KEY, JSON.stringify([...opened].sort((a, b) => a - b))); } catch (e) { /* private mode */ }
  };

  /* ================= layout ================= */

  function layout() {
    scale = Math.min(innerWidth / W, innerHeight / H);
    ox = (innerWidth - W * scale) / 2;
    oy = (innerHeight - H * scale) / 2;
    const r = document.documentElement.style;
    r.setProperty('--s', scale);
    r.setProperty('--ox', ox + 'px');
    r.setProperty('--oy', oy + 'px');
  }
  addEventListener('resize', layout);
  layout();

  const toScreen = (x, y) => [ox + x * scale, oy + y * scale];

  /* ================= animation helpers ================= */

  /* Runs a Web Animation; the element keeps whatever style was set before
     (set the final style first, then animate towards it). */
  function anim(el, frames, duration, easing = 'ease', extra = {}) {
    const a = el.animate(frames, { duration, easing, ...extra });
    return a.finished.catch(() => {});
  }

  function setBubu(x, y) {
    B.x = x;
    B.y = y;
    bubu.style.transform = `translate(${x}px, ${y}px)`;
  }

  /* the path of a jump: x moves evenly, y follows a curve */
  function arcFrames(x1, y1, x2, y2, yAt, n = 24) {
    const f = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      f.push({ transform: `translate(${x1 + (x2 - x1) * t}px, ${yAt(t, y1, y2)}px)`, offset: t });
    }
    return f;
  }
  const parabola = (h) => (t, y1, y2) => y1 + (y2 - y1) * t - h * 4 * t * (1 - t);

  function squash(dur = 110) {
    return anim(body, [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.18, .8)' }], dur, 'ease-out', { fill: 'forwards' });
  }

  async function land(sound = true) {
    if (sound) Sound.land();
    await anim(body, [
      { transform: 'scale(1.22, .76)' },
      { transform: 'scale(.94, 1.07)', offset: 0.5 },
      { transform: 'scale(1, 1)' },
    ], 280, 'ease-out');
  }

  /* a normal jump from where Bubu is to (x, y) */
  async function hop(x, y, { h = 120, dur = 520, pitch = 1, sound = true, gain } = {}) {
    await squash();
    if (sound) Sound.hop(pitch, gain);
    const x1 = B.x, y1 = B.y;
    setBubu(x, y);
    body.getAnimations().forEach((a) => a.cancel());
    await Promise.all([
      anim(bubu, arcFrames(x1, y1, x, y, parabola(h)), dur, 'linear'),
      anim(body, [
        { transform: 'scale(1.18, .8)' },
        { transform: 'scale(.88, 1.14)', offset: 0.2 },
        { transform: 'scale(1, 1)', offset: 0.6 },
        { transform: 'scale(1, 1)' },
      ], dur, 'linear'),
    ]);
    await land(sound);
  }

  async function wiggle(times = 2, deg = 9, dur = 520) {
    const f = [{ transform: 'rotate(0deg)' }];
    for (let i = 0; i < times; i++) {
      f.push({ transform: `rotate(${-deg}deg)` }, { transform: `rotate(${deg}deg)` });
    }
    f.push({ transform: 'rotate(0deg)' });
    await anim(body, f, dur, 'ease-in-out');
  }

  /* ================= the tree and its ornaments ================= */

  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.4l2.95 6.05 6.65.85-4.9 4.6 1.25 6.6L12 17.3l-5.95 3.2 1.25-6.6-4.9-4.6 6.65-.85z" fill="#ffc400" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="11" rx="2.5" fill="#fff" stroke="#7a4a1c" stroke-width="1.8"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="#fff" stroke-width="4.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="#7a4a1c" stroke-width="1.8"/><circle cx="12" cy="15.5" r="1.8" fill="#7a4a1c"/></svg>';

  /* today, if it is December (else 0) */
  function todayDay() {
    const d = new Date();
    return d.getMonth() === 11 ? d.getDate() : 0;
  }
  const isLocked = (day) => opts.onlyPast && todayDay() > 0 && day > todayDay();

  function buildTree(n, order) {
    slots = Tree.slots(n, order);
    ornBox.textContent = '';
    for (const s of slots) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'orn';
      b.dataset.day = s.day;
      b.style.left = s.x - 60 + 'px';
      b.style.top = s.y - 68 + 'px';
      b.innerHTML = Tree.ornamentSvg(s);
      b.addEventListener('click', () => choose(s.day));
      s.el = b;
      ornBox.appendChild(b);
    }
    showMarks();
  }

  /* gold star on the opened days, a lock on the days that have not come, a glow on today */
  function showMarks() {
    const today = todayDay();
    for (const s of slots) {
      const b = s.el;
      const isOpen = opened.has(s.day);
      const locked = isLocked(s.day);
      b.classList.toggle('opened', isOpen);
      b.classList.toggle('locked', locked && !isOpen);
      b.classList.toggle('today', s.day === today && !isOpen);
      b.querySelectorAll('.mark').forEach((m) => m.remove());
      if (isOpen) b.insertAdjacentHTML('beforeend', `<span class="mark star">${STAR}</span>`);
      else if (locked) b.insertAdjacentHTML('beforeend', `<span class="mark">${LOCK}</span>`);
      b.setAttribute('aria-label', `Ziua ${s.day}` + (isOpen ? ', deschisă' : locked ? ', încă nu a venit' : ''));
    }
    const n = slots.filter((s) => opened.has(s.day)).length;
    openedNum.textContent = n;
    totalNum.textContent = slots.length;
  }

  const slotOf = (day) => slots.find((s) => s.day === day);

  /* ================= the hint under the tree ================= */

  const EMPTY_DAY = 'Azi nu este nicio provocare: Bubu vă trimite o îmbrățișare!';
  const HINT = 'Alege o zi și apasă pe globul ei!';
  function setHint(html, { warn = false, ms = 0 } = {}) {
    clearTimeout(hintTimer);
    hint.innerHTML = html;
    hint.classList.toggle('warn', warn);
    hint.classList.remove('pop');
    void hint.offsetWidth;
    hint.classList.add('pop');
    if (ms) hintTimer = setTimeout(() => setHint(HINT), ms);
  }

  /* ================= what is written on the ticket ================= */

  const BUG = `<svg class="bug" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="14" r="10" fill="#2b2340"/>
    <ellipse cx="32" cy="38" rx="22" ry="22" fill="#ff5d5d" stroke="#2b2340" stroke-width="3"/>
    <path d="M32 16 V60" stroke="#2b2340" stroke-width="3"/>
    <circle cx="22" cy="32" r="4.5" fill="#2b2340"/><circle cx="42" cy="32" r="4.5" fill="#2b2340"/>
    <circle cx="23" cy="47" r="4" fill="#2b2340"/><circle cx="41" cy="47" r="4" fill="#2b2340"/>
    <circle cx="26" cy="11" r="2.4" fill="#fff"/><circle cx="38" cy="11" r="2.4" fill="#fff"/>
  </svg>`;

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOKENS = /\[buburuze\s+(\d+)\]|[^ \t\n]+/gi;

  function tokenHtml(tok) {
    const m = tok.match(/^\[buburuze\s+(\d+)\]$/i);
    if (m) {
      const n = Math.max(1, Math.min(20, +m[1]));
      return `<span class="bugs">${BUG.repeat(n)}</span>`;
    }
    if (tok === '?') return '<span class="blank">?</span>';
    return esc(tok);
  }
  const toHtml = (text) => (text.match(TOKENS) || []).map(tokenHtml).join(' ');

  function transformCase(text) {
    if (opts.letterCase === 'upper') return text.toLocaleUpperCase('ro-RO');
    if (opts.letterCase === 'lower') return text.toLocaleLowerCase('ro-RO');
    return text;
  }

  /* "text | answer" */
  function parseLine(line) {
    const i = line.indexOf('|');
    const text = transformCase((i < 0 ? line : line.slice(0, i)).trim());
    const answer = i < 0 ? '' : transformCase(line.slice(i + 1).trim());
    return { text: text || '?', answer };
  }

  const measure = document.createElement('div');
  measure.className = 'words';
  measure.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;';
  document.body.appendChild(measure);
  const measureWord = document.createElement('span');
  measureWord.className = 'words';
  measureWord.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:nowrap;';
  document.body.appendChild(measureWord);

  /* biggest font size at which the text fits in w×h: words are never cut */
  function fitSize(text, w, h, max) {
    const hand = opts.font === 'hand';
    measure.classList.toggle('hand', hand);
    measureWord.classList.toggle('hand', hand);
    measureWord.style.fontSize = '100px';
    let widest = 1;
    for (const tok of text.match(TOKENS) || []) {
      measureWord.innerHTML = tokenHtml(tok);
      widest = Math.max(widest, measureWord.offsetWidth);
    }
    let hi = Math.min(hand ? max * 0.8 : max, (w * 100) / widest);
    let lo = 20;
    measure.style.width = w + 'px';
    measure.innerHTML = toHtml(text);
    measure.style.fontSize = hi + 'px';
    if (measure.offsetHeight <= h) return Math.floor(hi);
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      measure.style.fontSize = mid + 'px';
      if (measure.offsetHeight <= h) lo = mid;
      else hi = mid;
    }
    return Math.floor(lo);
  }

  const MINI_BUG = BUG.replace('class="bug"', 'class="corner-bug"');

  function fillPaper(text, label, colors) {
    paper.style.setProperty('--pc', colors[0]);
    paper.style.setProperty('--pd', colors[1]);
    const size = fitSize(text, 1240 - 2 * 104, 700 - 84 - 150, 290);
    const sheet = document.createElement('div');
    sheet.className = 'sheet has-label';
    sheet.innerHTML = MINI_BUG.replace('corner-bug', 'corner-bug b1') + MINI_BUG.replace('corner-bug', 'corner-bug b2') +
      `<div class="label">${esc(label)}</div>`;
    const words = document.createElement('div');
    words.className = 'words' + (opts.font === 'hand' ? ' hand' : '');
    words.style.fontSize = size + 'px';
    words.innerHTML = toHtml(text);
    sheet.appendChild(words);
    paper.querySelectorAll('.face.front').forEach((f) => {
      f.textContent = '';
      f.appendChild(sheet.cloneNode(true));
    });
  }

  function resetPaper() {
    paperFly.hidden = true;
    paperFly.style.transform = '';
    paperFly.style.opacity = '';
    paperT = 'none';
    paper.className = 'paper folded';
    flapTop.style.transform = '';
    flaps.forEach((f) => (f.style.transform = ''));
    creases.classList.remove('on');
    stamp.hidden = true;
    stamp.classList.remove('go');
    answerBox.hidden = true;
    answerBtn.hidden = true;
  }

  /* transform of #paperFly that puts stage point P (of the opened paper) at T */
  function flyTransform(P, T, s, rotDeg) {
    const a = (rotDeg * Math.PI) / 180;
    const dx = (P.x - PACKET.x) * s, dy = (P.y - PACKET.y) * s;
    const rx = dx * Math.cos(a) - dy * Math.sin(a);
    const ry = dx * Math.sin(a) + dy * Math.cos(a);
    const tx = T.x - PACKET.x - rx;
    const ty = T.y - PACKET.y - ry;
    return `translate(${tx}px, ${ty}px) scale(${s}) rotate(${rotDeg}deg)`;
  }

  /* ================= Bubu climbs the tree ================= */

  /* where Bubu stands to reach an ornament: next to it, on the side of the trunk */
  function standBy(s) {
    const side = s.x > Tree.CX ? 1 : -1;
    const cx = s.x - side * 96;
    const feet = s.y + 30;
    return { x: cx - SIZE / 2, y: feet - FEET, side };
  }

  /* the hops from the floor to the ornament, zigzagging up the branches */
  function climbPath(target) {
    const homeFeet = HOME.y + FEET, feet = target.y + FEET;
    const n = Math.max(1, Math.ceil((homeFeet - feet) / 150));
    const pts = [];
    for (let k = 1; k < n; k++) {
      const u = k / n;
      const y = HOME.y + (target.y - HOME.y) * u;
      const lean = (k % 2 ? 1 : -1) * 60;
      const x = HOME.x + (target.x - HOME.x) * u + lean;
      pts.push({ x, y });
    }
    pts.push({ x: target.x, y: target.y });
    return pts;
  }

  async function climb(target) {
    path = climbPath(target);
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      await hop(p.x, p.y, { h: 70 + Math.min(80, Math.abs(B.y - p.y) * 0.3), dur: 400, pitch: 1 + i * 0.07 });
    }
  }

  /* back to the floor, the same way, quietly (the ticket is on screen) */
  async function comeDown() {
    await wait(300);
    const back = path.slice(0, -1).reverse().concat([{ ...HOME }]);
    for (const p of back) await hop(p.x, p.y, { h: 60, dur: 360, sound: false });
    path = [];
  }

  /* ================= the big moment ================= */

  function choose(day) {
    if (state !== 'idle') return;
    clearTyped();
    const s = slotOf(day);
    if (!s) return;
    if (isLocked(day) && !opened.has(day)) return notYet(s);
    openDay(s);
  }

  /* a day that has not come yet: the ornament shakes "no" */
  async function notYet(s) {
    Sound.locked();
    s.el.classList.remove('nope');
    void s.el.offsetWidth;
    s.el.classList.add('nope');
    const days = s.day - todayDay();
    setHint(`Ziua <b>${s.day}</b> vine ${days === 1 ? '<b>mâine</b>' : `peste <b>${days}</b> zile`}!`, { warn: true, ms: 2600 });
    if (!idleAnim) {
      idleAnim = wiggle(2, 12, 600).then(() => { idleAnim = null; });
    }
  }

  async function openDay(s) {
    state = 'busy';
    ornBox.classList.remove('live');
    if (idleAnim) await idleAnim;
    Sound.click();
    hint.classList.add('away');
    const line = (items[s.day - 1] || '').replace(/^\|$/, '');
    current = { day: s.day, slot: s, ...parseLine(line || EMPTY_DAY) };
    const colors = pick(PAPERS);

    // ready… Bubu wiggles, then climbs up the tree
    await wiggle(1, 8, 320);
    const target = standBy(s);
    await climb(target);

    // he taps the ornament: it rings and swings
    body.style.transformOrigin = '50% 95%';
    await anim(body, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${target.side * 22}deg) translateX(${target.side * 16}px)` }], 220, 'ease-out', { fill: 'forwards' });
    Sound.boop(s.kind === 'globe');
    s.el.classList.remove('swing');
    void s.el.offsetWidth;
    s.el.classList.add('swing');
    const [px, py] = toScreen(s.x - 60, s.y - 40);
    FX.sparkles(px, py, 120 * scale, 110 * scale, 14, Math.max(0.5, scale * 0.8));
    await anim(body, [{ transform: `rotate(${target.side * 22}deg) translateX(${target.side * 16}px)` }, { transform: 'rotate(0deg)' }], 300, 'ease-in');
    body.getAnimations().forEach((a) => a.cancel());
    await wait(650);
    s.el.classList.remove('swing');

    // the ornament comes off the tree and flies to the middle, growing
    bigOrn.className = 'big-orn ' + s.kind;
    const svg = Tree.ornamentSvg(s);
    bigP1.innerHTML = svg;
    bigP2.innerHTML = Tree.ornamentSvg(s);
    [bigP1, bigP2, burst].forEach((el) => { el.style.transform = ''; el.style.opacity = ''; });
    burst.style.opacity = '0';
    const fromT = `translate(${s.x - BALL.x}px, ${s.y - BALL.y}px) scale(${1 / 3})`;
    const midT = `translate(${(s.x - BALL.x) / 2}px, ${(s.y - BALL.y) / 2 - 140}px) scale(.7) rotate(-14deg)`;
    bigOrn.style.transform = 'none';
    bigOrn.hidden = false;
    s.el.classList.add('gone');
    veil.classList.add('on');
    Sound.lift();
    Sound.whoosh(0.7, true, 0.18);
    returning = comeDown();
    await anim(bigOrn, [{ transform: fromT }, { transform: midT, offset: 0.5 }, { transform: 'none' }], 850, 'cubic-bezier(.45,.05,.25,1)');

    // it wiggles…
    Sound.rustle();
    await anim(bigOrn, [
      { transform: 'none' }, { transform: 'rotate(-7deg) scale(1.03)' }, { transform: 'rotate(7deg) scale(1.03)' },
      { transform: 'rotate(-4deg)' }, { transform: 'none' },
    ], 460, 'ease-in-out');

    // …and opens: the ball in two, the candy untwists and comes apart
    resetPaper();
    fillPaper(current.text, `Ziua ${s.day}`, colors);
    if (s.kind === 'candy') {
      Sound.untwist();
      await anim(bigOrn, [
        { transform: 'none' }, { transform: 'scale(1.1, .9) rotate(-6deg)' }, { transform: 'scale(.92, 1.08) rotate(6deg)' },
        { transform: 'scale(1.12, .88) rotate(-4deg)' }, { transform: 'none' },
      ], 520, 'ease-in-out');
    } else {
      Sound.crack();
    }
    const glob = s.kind === 'globe';
    const out1 = glob ? 'translate(-40px, -190px) rotate(-30deg)' : 'translate(-260px, -30px) rotate(-30deg)';
    const out2 = glob ? 'translate(40px, 200px) rotate(24deg)' : 'translate(260px, 30px) rotate(30deg)';
    [bigP1, bigP2].forEach((el) => (el.style.opacity = '0'));
    anim(bigP1, [{ transform: 'none', opacity: 1 }, { transform: out1, opacity: 1, offset: 0.6 }, { transform: out1, opacity: 0 }], 800, 'cubic-bezier(.2,.7,.3,1)');
    anim(bigP2, [{ transform: 'none', opacity: 1 }, { transform: out2, opacity: 1, offset: 0.6 }, { transform: out2, opacity: 0 }], 800, 'cubic-bezier(.2,.7,.3,1)');
    anim(burst, [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.5) rotate(50deg)', opacity: 0 }], 1100, 'ease-out');
    const [bx, by] = toScreen(BALL.x, BALL.y);
    FX.confetti(bx, by, 40, { spread: 6.2, power: 0.55, scale: Math.max(0.6, scale) });

    // the folded ticket comes out of it and grows
    const startT = flyTransform(PACKET, BALL, 0.08, -20);
    const upT = flyTransform(PACKET, { x: BALL.x, y: BALL.y - 120 }, 0.5, 8);
    const endT = flyTransform(PACKET, PAPER_C, 1, 0);
    paperFly.hidden = false;
    paperFly.style.transform = endT;
    Sound.whoosh(0.6, true, 0.16);
    await anim(paperFly, [{ transform: startT }, { transform: upT, offset: 0.55 }, { transform: endT }], 760, 'cubic-bezier(.3,.6,.3,1)');
    bigOrn.hidden = true;

    // first fold opens (the top half comes up)
    const halfT = flyTransform({ x: 490, y: 440 }, PAPER_C, 1, 0);
    paper.className = 'paper half-open';
    paperFly.style.transform = halfT;
    Sound.unfold(0.55);
    await Promise.all([
      anim(flapTop, [{ transform: 'rotateX(-180deg) translateZ(-6px)' }, { transform: 'rotateX(8deg) translateZ(0px)', offset: 0.8 }, { transform: 'rotateX(0deg) translateZ(0px)' }], 620, 'cubic-bezier(.3,.6,.3,1)'),
      anim(paperFly, [{ transform: endT }, { transform: halfT }], 620, 'cubic-bezier(.3,.6,.3,1)'),
    ]);
    await wait(160);

    // second fold opens (the right half comes out)
    paper.className = 'paper';
    paperFly.style.transform = 'none';
    Sound.unfold(0.6);
    await Promise.all([
      ...flaps.map((fl) => anim(fl, [{ transform: 'rotateY(-180deg) translateZ(-2px)' }, { transform: 'rotateY(6deg) translateZ(0px)', offset: 0.8 }, { transform: 'rotateY(0deg) translateZ(0px)' }], 660, 'cubic-bezier(.3,.6,.3,1)')),
      anim(paperFly, [{ transform: halfT }, { transform: 'translate(0px, 0px)' }], 660, 'cubic-bezier(.3,.6,.3,1)'),
    ]);

    // flat, with a little bounce and sparkles
    creases.classList.add('on');
    Sound.reveal();
    anim(paperFly, [{ transform: 'scale(1)' }, { transform: 'scale(1.035)', offset: 0.4 }, { transform: 'scale(1)' }], 380, 'ease-out');
    const [sx, sy] = toScreen(180, 90);
    FX.sparkles(sx, sy, 1240 * scale, 700 * scale, 34, Math.max(0.6, scale));
    starred = false;
    await wait(300);
    bravoBtn.hidden = false;
    closeBtn.hidden = false;
    answerBtn.hidden = !current.answer;
    state = 'reveal';
  }

  /* ================= after reading ================= */

  /* the answer appears under the ticket, which moves up a little */
  async function showAnswer() {
    if (state !== 'reveal' || !current.answer || !answerBox.hidden) return;
    answerBtn.hidden = true;
    const upT = flyTransform(PAPER_C, PAPER_UP, 0.78, 0);
    paperFly.style.transform = upT;
    paperT = upT;
    anim(paperFly, [{ transform: 'none' }, { transform: upT }], 450, 'cubic-bezier(.3,.7,.3,1)');
    const size = fitSize(current.answer, 900, 150, 150);
    answerText.innerHTML = toHtml(current.answer);
    answerText.className = 'answer-text words' + (opts.font === 'hand' ? ' hand' : '');
    answerText.style.fontSize = size + 'px';
    await wait(250);
    answerBox.hidden = false;
    Sound.answer();
    const r = answerBox.getBoundingClientRect();
    FX.sparkles(r.left, r.top, r.width, r.height, 20, Math.max(0.6, scale));
  }

  async function bravo() {
    if (state !== 'reveal') return;
    Sound.bravo();
    const [lx, by] = toScreen(0, 900);
    const [rx] = toScreen(1600, 900);
    const sc = Math.max(0.7, scale * 1.3);
    FX.confetti(Math.max(0, lx), Math.min(innerHeight, by), 90, { angle: -Math.PI / 3, spread: 0.9, power: 1.25, scale: sc });
    FX.confetti(Math.min(innerWidth, rx), Math.min(innerHeight, by), 90, { angle: (-2 * Math.PI) / 3, spread: 0.9, power: 1.25, scale: sc });
    if (!starred) {
      starred = true;
      stamp.hidden = false;
      stamp.classList.remove('go');
      void stamp.offsetWidth;
      stamp.classList.add('go');
      setTimeout(() => Sound.stamp(), 250);
    }
    const base = paperT === 'none' ? '' : paperT + ' ';
    anim(paperFly, [
      { transform: paperT }, { transform: base + 'rotate(-2deg) scale(1.03)' },
      { transform: base + 'rotate(2deg) scale(1.03)' }, { transform: paperT },
    ], 600, 'ease-in-out');
    if (!happyRunning && !path.length) happyJumps(2);
  }

  let happyRunning = false;
  async function happyJumps(n) {
    happyRunning = true;
    for (let i = 0; i < n; i++) await hop(B.x, B.y, { h: 100, dur: 420, pitch: 1.3, sound: false });
    happyRunning = false;
  }

  function waitFor(cond) {
    return new Promise((res) => {
      const t = setInterval(() => { if (cond()) { clearInterval(t); res(); } }, 50);
    });
  }

  /* the ticket goes back on the tree, small, and the ornament gets a golden star */
  async function close() {
    if (state !== 'reveal') return;
    state = 'busy';
    Sound.click();
    bravoBtn.hidden = true;
    closeBtn.hidden = true;
    answerBtn.hidden = true;
    creases.classList.remove('on');
    if (!answerBox.hidden) anim(answerBox, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(60px) scale(.8)' }], 300).then(() => (answerBox.hidden = true));
    const s = current.slot;

    const endT = flyTransform(PAPER_C, { x: s.x, y: s.y }, 0.06, 20);
    const midT = flyTransform(PAPER_C, { x: (s.x + PAPER_C.x) / 2, y: Math.min(s.y, PAPER_C.y) - 120 }, 0.4, -8);
    const fromT = paperT;
    paperFly.style.transform = endT;
    paperFly.style.opacity = '0';
    veil.classList.remove('on');
    Sound.whoosh(0.6, false, 0.2);
    await anim(paperFly, [{ transform: fromT, opacity: 1 }, { transform: midT, opacity: 1, offset: 0.5 }, { transform: endT, opacity: 0.4, offset: 0.9 }, { transform: endT, opacity: 0 }], 760, 'cubic-bezier(.5,0,.4,1)');
    resetPaper();

    s.el.classList.remove('gone');
    anim(s.el, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)' }], 520, 'cubic-bezier(.3,1.4,.5,1)');
    opened.add(s.day);
    saveOpened();
    showMarks();
    Sound.ding();
    anim(counter, [{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(-3deg)', offset: 0.35 }, { transform: 'scale(1)' }], 500, 'ease-out');
    const [cx, cy] = toScreen(s.x, s.y);
    FX.confetti(cx, cy, 30, { spread: 1.4, power: 0.6, scale: Math.max(0.6, scale) });

    if (returning) await returning;
    if (happyRunning) await waitFor(() => !happyRunning);
    await wait(250);
    if (slots.every((x) => opened.has(x.day))) allOpened();
    hint.classList.remove('away');
    setHint(HINT);
    ornBox.classList.add('live');
    state = 'idle';
  }

  /* every day is open: a little party */
  function allOpened() {
    Sound.bravo();
    const [cx, cy] = toScreen(800, 900);
    const sc = Math.max(0.7, scale * 1.3);
    FX.confetti(cx - 300 * scale, cy, 100, { angle: -Math.PI / 2 - 0.3, spread: 1, power: 1.4, scale: sc });
    FX.confetti(cx + 300 * scale, cy, 100, { angle: -Math.PI / 2 + 0.3, spread: 1, power: 1.4, scale: sc });
    happyJumps(3);
    setTimeout(() => setHint('Ați deschis <b>toate</b> zilele! Crăciun fericit!', { ms: 6000 }), 50);
  }

  /* ================= choosing with the keyboard: type the number, then Enter ================= */

  function clearTyped() {
    clearTimeout(typedTimer);
    typed = '';
    ornBox.querySelectorAll('.orn.aim').forEach((o) => o.classList.remove('aim'));
  }

  function typeDigit(d) {
    let next = typed + d;
    if (+next > slots.length || next === '0' || next.length > 2) next = d === '0' ? '' : d;
    clearTyped();
    typed = next;
    if (!typed) return;
    const s = slotOf(+typed);
    if (s) s.el.classList.add('aim');
    setHint(`Ziua <b>${typed}</b>? Apăsați Enter`);
    typedTimer = setTimeout(() => { clearTyped(); setHint(HINT); }, 6000);
  }

  /* ================= Bubu while waiting ================= */

  setInterval(() => {
    if (state !== 'idle' || idleAnim || document.hidden) return;
    const r = Math.random();
    let p;
    if (r < 0.4) p = hop(B.x, B.y, { h: 50, dur: 360, sound: false });
    else if (r < 0.7) p = wiggle(2, 7, 700);
    else {
      // looks up at the tree
      body.style.transformOrigin = '50% 95%';
      p = anim(body, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(10deg) translateX(10px)', offset: 0.35 }, { transform: 'rotate(10deg) translateX(10px)', offset: 0.7 }, { transform: 'rotate(0deg)' }], 1300, 'ease-in-out');
    }
    idleAnim = p.then(() => { idleAnim = null; });
  }, 5200);

  /* ================= start / input ================= */

  function start(list, options) {
    items = list.slice(0, Tree.MAX);
    opts = { ...opts, ...options };
    buildTree(items.length, opts.order);
    resetPaper();
    veil.classList.remove('on');
    bigOrn.hidden = true;
    bravoBtn.hidden = true;
    closeBtn.hidden = true;
    clearTyped();
    setHint(HINT);
    if (!entered) {
      entered = true;
      enter();
    } else {
      hint.classList.remove('away');
      ornBox.classList.add('live');
      state = 'idle';
    }
  }

  /* Bubu hops in from the left */
  async function enter() {
    state = 'busy';
    hint.classList.add('away');
    setBubu(-260, HOME.y);
    await wait(350);
    await hop(-40, HOME.y, { h: 110, dur: 480, pitch: 0.95 });
    await hop(HOME.x, HOME.y, { h: 110, dur: 480, pitch: 1.05 });
    await wiggle(2, 10, 600);
    hint.classList.remove('away');
    ornBox.classList.add('live');
    state = 'idle';
  }

  bravoBtn.addEventListener('click', bravo);
  closeBtn.addEventListener('click', close);
  answerBtn.addEventListener('click', showAnswer);

  addEventListener('keydown', (e) => {
    if (state === 'off' || !$('setup').hidden) return;
    if (e.target.closest && e.target.closest('textarea, input, select')) return;
    if (/^[0-9]$/.test(e.key) && state === 'idle') {
      typeDigit(e.key);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (state === 'idle' && typed) {
        e.preventDefault();
        choose(+typed);
      } else if (state === 'reveal') {
        e.preventDefault();
        close();
      }
    } else if (e.key === 'Escape' && typed) {
      clearTyped();
      setHint(HINT);
    } else if (e.key === 'b' || e.key === 'B') {
      bravo();
    } else if (e.key === 'r' || e.key === 'R') {
      showAnswer();
    }
  });

  Tree.draw(treeSvg);
  setBubu(-300, HOME.y);
  buildTree(24, 'mixed');

  return {
    start,
    /* the teacher screen shows the tree behind it, as it will be */
    preview(n, options) {
      opts = { ...opts, ...options };
      if (state === 'off') buildTree(Math.max(1, Math.min(Tree.MAX, n || 24)), opts.order);
    },
    get busy() { return state === 'busy'; },
    stop() { if (state !== 'busy') { state = 'off'; ornBox.classList.remove('live'); clearTyped(); } },
    get openedDays() { return [...opened].sort((a, b) => a - b); },
    resetOpened() {
      opened.clear();
      saveOpened();
      showMarks();
    },
  };
})();
