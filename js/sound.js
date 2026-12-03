/* Calendarul de Advent al lui Bubu — sounds.
   Every sound is made on the spot with the Web Audio API (no sound files):
   the paper is filtered noise cut into many tiny crackles, the bowl is a few
   ringing sine waves, the music is short notes on soft oscillators.
   The audio starts only after a click (browsers require it).
   Taken from „Provocările lui Bubu”, with the sounds of the tree added:
   Bubu taps an ornament, a glass ball opens, a candy wrapper untwists. */

const Sound = (() => {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = localStorage.getItem('advent-bubu:muted') === '1';
  let kind = 'bells';   // 'glass', 'fabric' or 'bells': the tree has little bells

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp).connect(ctx.destination);

    // 2 seconds of white noise, reused by every paper sound
    const len = ctx.sampleRate * 2;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  const ok = () => ctx && !muted;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* one short noise burst through a filter */
  function burst(t, dur, freq, q, gain, type = 'bandpass') {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, rnd(0, 1.8), dur + 0.05);
  }

  /* a tone with a pitch slide */
  function tone(t, f1, f2, dur, gain, type = 'sine') {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /* a bell-like note: a few partials that ring and fade */
  function bell(t, freq, gain, dur = 1.2) {
    [[1, 1], [2.01, 0.35], [3.02, 0.12]].forEach(([m, a]) => {
      tone(t, freq * m, freq * m, dur / m * 1.2, gain * a, m === 1 ? 'triangle' : 'sine');
    });
  }

  /* Paper: many tiny crackles of different pitch and loudness, like a sheet
     being bent. `shape` gives the loudness over time (0..1 → 0..1). */
  function paper(dur, { lo = 1800, hi = 7500, rate = 70, gain = 0.32, shape = (x) => Math.sin(Math.PI * x) ** 0.6, t0 } = {}) {
    if (!ok()) return;
    const start = t0 ?? ctx.currentTime + 0.01;
    const n = Math.round(dur * rate);
    for (let i = 0; i < n; i++) {
      const x = Math.random();
      const t = start + x * dur;
      const env = 0.25 + 0.75 * shape(x);
      if (Math.random() < 0.12) {
        // a sharp crack
        burst(t, rnd(0.004, 0.012), rnd(hi * 0.6, hi), rnd(0.6, 1.5), gain * 1.6 * env);
      } else {
        burst(t, rnd(0.008, 0.045), rnd(lo, hi), rnd(0.7, 3), gain * rnd(0.25, 1) * env);
      }
    }
    // the soft rustle under the crackles
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = lo * 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain * 0.22, start + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f).connect(g).connect(master);
    src.start(start, rnd(0, 1), dur + 0.1);
  }

  /* the glass bowl rings softly */
  function clink(t, gain = 0.06) {
    const base = rnd(2100, 2600);
    tone(t, base, base, 0.6, gain);
    tone(t, base * 2.76, base * 2.76, 0.35, gain * 0.5);
    tone(t, base * 5.4, base * 5.4, 0.2, gain * 0.25);
  }

  /* small sleigh bells */
  function jingle(t, gain = 0.05, hits = 5) {
    for (let i = 0; i < hits; i++) {
      const tt = t + i * rnd(0.05, 0.09);
      const base = rnd(2600, 3400);
      [1, 1.47, 2.09, 2.76].forEach((m, k) => tone(tt, base * m, base * m, 0.25 - k * 0.04, gain / (k + 1)));
      burst(tt, 0.03, 7000, 1.5, gain * 0.8);
    }
  }

  /* soft fabric: low rustle and dull thumps */
  function fabric(t, dur, gain = 0.3) {
    paper(dur, { lo: 250, hi: 2200, rate: 55, gain, shape: (x) => 0.6 + 0.4 * Math.sin(x * Math.PI * 5) ** 2, t0: t });
    for (let i = 0; i < Math.round(dur * 3); i++) tone(t + rnd(0, dur), 120, 60, 0.12, 0.12);
  }

  return {
    init,
    setKind(k) { kind = k || 'glass'; },
    get muted() { return muted; },
    setMuted(m) {
      muted = m;
      localStorage.setItem('advent-bubu:muted', m ? '1' : '0');
      if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
    },

    /* Bubu hops: a springy "boing" */
    hop(pitch = 1, gain = 0.18) {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 260 * pitch, 620 * pitch, 0.2, gain);
      tone(t, 130 * pitch, 310 * pitch, 0.2, gain * 0.35, 'triangle');
    },

    /* Bubu lands */
    land() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 180, 70, 0.12, 0.25);
      burst(t, 0.05, 600, 0.8, 0.12, 'lowpass');
    },

    /* a quick swish through the air */
    whoosh(dur = 0.5, up = true, gain = 0.22) {
      if (!ok()) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(up ? 400 : 2400, t);
      f.frequency.exponentialRampToValueAtTime(up ? 2400 : 350, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(master);
      src.start(t, rnd(0, 1), dur + 0.1);
    },

    /* Bubu dives into the tickets */
    dive() {
      if (!ok()) return;
      const t = ctx.currentTime;
      if (kind === 'glass') {
        tone(t, 520, 140, 0.18, 0.22);
        paper(0.35, { lo: 1200, hi: 5500, rate: 90, gain: 0.4, shape: (x) => 1 - x, t0: t + 0.03 });
        clink(t + 0.05, 0.05);
      } else {
        tone(t, 260, 70, 0.22, 0.32);
        fabric(t + 0.02, 0.35, 0.4);
        paper(0.3, { lo: 1200, hi: 5000, rate: 60, gain: 0.22, shape: (x) => 1 - x, t0: t + 0.05 });
        if (kind === 'bells') jingle(t + 0.05, 0.05, 4);
      }
    },

    /* Bubu searches in the bowl */
    rummage(dur) {
      if (!ok()) return;
      const t = ctx.currentTime;
      paper(dur, { lo: 900, hi: 5000, rate: kind === 'glass' ? 85 : 55, gain: kind === 'glass' ? 0.26 : 0.18, shape: (x) => 0.6 + 0.4 * Math.sin(x * Math.PI * 6) ** 2, t0: t });
      if (kind === 'glass') for (let i = 0; i < 4; i++) clink(t + rnd(0.1, dur - 0.1), rnd(0.03, 0.06));
      else fabric(t, dur, 0.26);
      if (kind === 'bells') for (let i = 0; i < 3; i++) jingle(t + rnd(0.1, dur - 0.4), 0.035, 3);
    },

    /* out of the bowl with a ticket: "pop!" */
    pop() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 380, 1500, 0.09, 0.25);
      burst(t, 0.02, 3000, 1, 0.15);
      paper(0.18, { lo: 2000, hi: 6000, rate: 80, gain: 0.25, t0: t + 0.02 });
    },

    /* the folded ticket wiggles in the air */
    rustle() {
      paper(0.25, { lo: 2500, hi: 7000, rate: 40, gain: 0.16 });
    },

    /* one fold of the ticket opens: crinkle, then the paper snaps flat */
    unfold(dur = 0.55) {
      if (!ok()) return;
      const t = ctx.currentTime;
      paper(dur, { gain: 0.36, rate: 85, shape: (x) => Math.min(1, x * 2.2) * (1 - x * 0.5), t0: t });
      burst(t + dur * 0.92, 0.07, 1500, 0.6, 0.38);
      burst(t + dur * 0.92, 0.12, 300, 0.7, 0.3, 'lowpass');
    },

    /* the text is there: a little sparkling chime */
    reveal() {
      if (!ok()) return;
      const t = ctx.currentTime + 0.02;
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(t + i * 0.09, f, 0.09));
      [2637, 3136].forEach((f, i) => bell(t + 0.42 + i * 0.07, f, 0.04, 0.8));
      if (kind !== 'glass') jingle(t + 0.35, 0.03, 4);
    },

    /* the answer appears: "ta-da!" */
    answer() {
      if (!ok()) return;
      const t = ctx.currentTime + 0.02;
      tone(t, 784, 784, 0.16, 0.12, 'triangle');
      tone(t + 0.14, 1046.5, 1046.5, 0.6, 0.13, 'triangle');
      tone(t + 0.14, 1318.5, 1318.5, 0.6, 0.06, 'triangle');
      bell(t + 0.3, 2093, 0.05, 0.8);
    },

    /* "Bravo!": a short fanfare and clapping */
    bravo() {
      if (!ok()) return;
      const t = ctx.currentTime + 0.02;
      const notes = [[523.3, 0], [659.3, 0.12], [784, 0.24], [1046.5, 0.36]];
      notes.forEach(([f, d]) => {
        tone(t + d, f, f, d === 0.36 ? 0.9 : 0.2, 0.11, 'triangle');
        tone(t + d, f * 2, f * 2, d === 0.36 ? 0.7 : 0.15, 0.03, 'square');
      });
      [659.3, 784].forEach((f) => tone(t + 0.36, f, f, 0.9, 0.06, 'triangle'));
      // applause: lots of claps, thicker in the middle
      const dur = 2.2;
      for (let i = 0; i < 150; i++) {
        const x = Math.random() ** 1.3;
        burst(t + 0.15 + x * dur, rnd(0.02, 0.05), rnd(900, 2600), rnd(0.8, 1.6), rnd(0.08, 0.28) * (1 - x * 0.7));
      }
    },

    /* the ticket lands in the basket and the counter goes up */
    ding() {
      if (!ok()) return;
      const t = ctx.currentTime;
      bell(t, 1318.5, 0.1, 0.6);
      bell(t + 0.08, 1975.5, 0.07, 0.6);
    },

    /* the star is stamped on the ticket */
    stamp() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 200, 90, 0.12, 0.3);
      bell(t + 0.05, 1568, 0.08, 0.8);
      bell(t + 0.12, 2349, 0.06, 0.8);
    },

    /* Bubu looks into an empty bowl: "hmm?" */
    empty() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 440, 330, 0.25, 0.12, 'triangle');
      tone(t + 0.28, 330, 495, 0.35, 0.12, 'triangle');
    },

    /* tickets fall back into the bowl */
    refill() {
      if (!ok()) return;
      const t = ctx.currentTime;
      paper(1.2, { lo: 1200, hi: 6000, rate: 70, gain: 0.25, t0: t + 0.1 });
      if (kind === 'glass') for (let i = 0; i < 6; i++) clink(t + 0.15 + i * 0.18, 0.035);
      else fabric(t + 0.3, 0.9, 0.25);
      if (kind === 'bells') jingle(t + 0.6, 0.04, 6);
    },

    /* Bubu taps an ornament: it rings and swings */
    boop(glass = true) {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 520, 820, 0.08, 0.14);
      if (glass) { clink(t + 0.03, 0.08); clink(t + 0.2, 0.05); }
      else paper(0.25, { lo: 1500, hi: 6000, rate: 70, gain: 0.25, t0: t + 0.02 });
      jingle(t + 0.08, 0.04, 4);
    },

    /* the ornament flies off the tree and grows */
    lift() {
      if (!ok()) return;
      const t = ctx.currentTime;
      [784, 988, 1175, 1568].forEach((f, i) => bell(t + i * 0.07, f, 0.05, 0.7));
    },

    /* a glass ball opens in two: a soft crack and a puff of sparkle */
    crack() {
      if (!ok()) return;
      const t = ctx.currentTime;
      burst(t, 0.03, 4200, 1.2, 0.3);
      clink(t, 0.09);
      clink(t + 0.04, 0.06);
      tone(t + 0.02, 300, 1400, 0.16, 0.18);
      jingle(t + 0.12, 0.05, 6);
    },

    /* a candy wrapper untwists: crinkly paper, then "pop" */
    untwist() {
      if (!ok()) return;
      const t = ctx.currentTime;
      paper(0.5, { lo: 2200, hi: 8000, rate: 110, gain: 0.34, t0: t });
      tone(t + 0.45, 380, 1500, 0.09, 0.22);
      jingle(t + 0.5, 0.04, 4);
    },

    /* a day that has not come yet: "not yet!" */
    locked() {
      if (!ok()) return;
      const t = ctx.currentTime;
      tone(t, 392, 392, 0.14, 0.12, 'triangle');
      tone(t + 0.16, 330, 330, 0.3, 0.12, 'triangle');
    },

    /* soft click for the teacher's buttons */
    click() {
      if (!ok()) return;
      tone(ctx.currentTime, 700, 900, 0.06, 0.1);
    },
  };
})();
