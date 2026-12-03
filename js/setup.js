/* Calendarul de Advent al lui Bubu — the teacher's screen: one challenge for every day, the options.
   Line 1 is day 1, line 2 is day 2… (at most 25 days). Everything is written
   by the teacher and kept in localStorage, so it is there the next morning;
   "Copiază linkul" puts it in the address (#…), to open it on another computer.
   Which days were opened is kept too (in js/game.js), on this computer only. */

(() => {
  const $ = (id) => document.getElementById(id);
  const setup = $('setup');
  const list = $('list');
  const gutter = $('gutter');
  const count = $('count');
  const msg = $('setupMsg');
  const hud = $('hud');
  const onlyPast = $('onlyPast');
  const KEY = 'advent-bubu:settings';
  const MAX = Tree.MAX;

  const state = { order: 'mixed', font: 'print', letterCase: 'asis' };

  /* ----- segmented buttons (numbers on the tree, font, letter case) ----- */
  document.querySelectorAll('.seg').forEach((seg) => {
    seg.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        state[seg.dataset.name] = b.dataset.value;
        show();
        save();
        preview();
      })
    );
  });

  function show() {
    document.querySelectorAll('.seg').forEach((seg) => {
      seg.querySelectorAll('button').forEach((b) => {
        const on = state[seg.dataset.name] === b.dataset.value;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
      });
    });
  }

  /* the days: one per line (empty lines at the end do not count, empty lines in between are empty days) */
  function lines() {
    const all = list.value.split('\n').map((l) => l.trim().replace(/[ \t]+/g, ' '));
    while (all.length && (!all[all.length - 1] || all[all.length - 1] === '|')) all.pop();
    return all;
  }

  function settings() {
    return {
      list: list.value,
      order: state.order,
      font: state.font,
      letterCase: state.letterCase,
      onlyPast: onlyPast.checked,
    };
  }

  function apply(s) {
    if (typeof s.list === 'string') list.value = s.list;
    if (s.order === 'mixed' || s.order === 'ordered') state.order = s.order;
    if (s.font === 'print' || s.font === 'hand') state.font = s.font;
    if (['asis', 'upper', 'lower'].includes(s.letterCase)) state.letterCase = s.letterCase;
    if (typeof s.onlyPast === 'boolean') onlyPast.checked = s.onlyPast;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(settings())); } catch (e) { /* private mode */ }
  }

  function preview() {
    Game.preview(Math.min(MAX, lines().length) || 24, { order: state.order, onlyPast: onlyPast.checked });
  }

  /* the day numbers in front of the lines */
  function drawGutter() {
    const n = Math.max(list.value.split('\n').length, 1);
    let html = '';
    for (let i = 1; i <= n; i++) html += i <= MAX ? `<span>${i}</span>` : '<span class="over">–</span>';
    gutter.innerHTML = html;
    syncGutter();
  }
  const syncGutter = () => (gutter.style.transform = `translateY(${-list.scrollTop}px)`);

  function showOpened() {
    const days = Game.openedDays;
    $('openedInfo').textContent = days.length ? days.join(', ') : 'niciuna';
    $('resetOpened').disabled = !days.length;
  }

  function update() {
    const all = lines();
    const n = all.length;
    const empty = all.slice(0, MAX).filter((l) => !l || l === '|').length;
    count.textContent = (n === 1 ? '1 zi' : `${Math.min(n, MAX)} zile`) + (empty ? ` (${empty} ${empty === 1 ? 'rând gol' : 'rânduri goale'})` : '');
    msg.style.color = '';
    msg.textContent = n > MAX ? `Bradul are loc pentru ${MAX} de zile: rândurile de după ziua ${MAX} nu apar.` : '';
    drawGutter();
    save();
    preview();
  }

  /* ----- link with the list (base64 of UTF-8 JSON, in the #hash) ----- */
  function encode(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // load: the link wins over what was saved on this computer
  let loaded = false;
  const m = location.hash.match(/lista=([\w-]+)/);
  if (m) {
    try {
      const s = decode(m[1]);
      apply({ list: (s.l || []).join('\n'), order: s.o, letterCase: s.c, font: s.f, onlyPast: s.d === 1 });
      loaded = true;
    } catch (e) { /* bad link: ignore */ }
  }
  if (!loaded) {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s) apply(s);
    } catch (e) { /* nothing saved */ }
  }
  list.placeholder = 'Ziua 1: o provocare…\nZiua 2: altă provocare… | răspunsul, dacă vreți\n…';
  show();
  update();
  showOpened();

  list.addEventListener('input', update);
  list.addEventListener('scroll', syncGutter);
  onlyPast.addEventListener('change', () => { save(); preview(); });
  $('clearList').addEventListener('click', () => {
    if (list.value.trim() && !confirm('Ștergeți toată lista?')) return;
    list.value = '';
    update();
    list.focus();
  });
  $('resetOpened').addEventListener('click', () => {
    if (!confirm('Închideți la loc toate globurile? Toate zilele vor arăta ca nedeschise.')) return;
    Game.resetOpened();
    showOpened();
  });

  $('copyLink').addEventListener('click', async () => {
    const s = settings();
    const code = encode({ l: lines(), o: s.order, c: s.letterCase, f: s.font, d: s.onlyPast ? 1 : 0 });
    const url = location.href.split('#')[0] + '#lista=' + code;
    history.replaceState(null, '', '#lista=' + code);
    msg.style.color = '#1d8a4e';
    try {
      await navigator.clipboard.writeText(url);
      msg.textContent = 'Linkul a fost copiat. Deschideți-l pe calculatorul de la tablă.';
    } catch (e) {
      msg.textContent = 'Linkul cu lista este acum în bara de adrese: copiați-l de acolo.';
    }
  });

  /* ----- start ----- */
  function start() {
    const items = lines().slice(0, MAX);
    if (!items.some((l) => l && l !== '|')) {
      msg.style.color = '';
      msg.textContent = 'Scrieți cel puțin o provocare (rândul 1 este ziua 1).';
      list.focus();
      return;
    }
    Sound.init();
    Sound.click();
    const s = settings();
    setup.hidden = true;
    hud.hidden = false;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    const fontReady = document.fonts && document.fonts.load
      ? Promise.all([
          document.fonts.load('700 100px "Andika"'),
          document.fonts.load('400 100px "Playwrite RO"'),
          document.fonts.load('800 60px "Baloo 2"'),
        ]).catch(() => {})
      : Promise.resolve();
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).then(() =>
      Game.start(items, { order: s.order, letterCase: s.letterCase, font: s.font, onlyPast: s.onlyPast })
    );
  }
  $('startBtn').addEventListener('click', start);

  /* ----- HUD ----- */
  $('btnSetup').addEventListener('click', () => {
    if (Game.busy) return;
    Game.stop();
    showOpened();
    setup.hidden = false;
    hud.hidden = true;
  });

  const soundBtn = $('btnSound');
  const SPEAKER = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
  const showSound = () => {
    soundBtn.innerHTML = '<svg viewBox="0 0 24 24">' + SPEAKER +
      (Sound.muted ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>') + '</svg>';
  };
  showSound();
  soundBtn.addEventListener('click', () => {
    Sound.init();
    Sound.setMuted(!Sound.muted);
    showSound();
  });

  $('btnFullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  });

  // the first click anywhere wakes up the sound
  addEventListener('pointerdown', () => Sound.init(), { once: true });
})();
