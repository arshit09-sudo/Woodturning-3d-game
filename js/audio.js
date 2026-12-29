/* Turner's Row: every sound is synthesised here, so there are no audio files to load */
(function () {
  'use strict';
  const TR = window.TR;
  let ctx = null, sfx, mus, noise;
  const loops = {};
  const A = (TR.audio = {});

  A.start = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    sfx = ctx.createGain(); mus = ctx.createGain();
    sfx.connect(comp); mus.connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buildLoops();
    A.apply();
    setInterval(music, 150);
  };
  A.apply = function () {
    if (!ctx) return;
    sfx.gain.setTargetAtTime(TR.settings.sfx ? 0.9 * TR.settings.sfxVol : 0, ctx.currentTime, 0.03);
    mus.gain.setTargetAtTime(TR.settings.music ? 0.35 * TR.settings.musicVol : 0, ctx.currentTime, 0.4);
  };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  function filt(type, f, q) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q || 0.7;
    return b;
  }
  function noiseSrc() {
    const s = ctx.createBufferSource();
    s.buffer = noise; s.loop = true; s.start(0, Math.random() * 1.5);
    return s;
  }
  /* noise -> filter -> tremolo -> level */
  function noiseLoop(type, f, q, trem, depth) {
    const g = ctx.createGain(), t = ctx.createGain(), fl = filt(type, f, q);
    g.gain.value = 0; t.gain.value = 1 - depth / 2;
    noiseSrc().connect(fl); fl.connect(t); t.connect(g); g.connect(sfx);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.value = trem; og.gain.value = depth / 2;
    o.connect(og); og.connect(t.gain); o.start();
    return { g, fl };
  }
  function buildLoops() {
    const m = ctx.createGain(), lp = filt('lowpass', 260, 1);
    m.gain.value = 0; lp.connect(m); m.connect(sfx);
    const pitch = [];
    [[58, 'sawtooth', 0.5], [116.7, 'triangle', 0.4], [29, 'square', 0.14]].forEach(([f, t, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = t; o.frequency.value = f; g.gain.value = v;
      o.connect(g); g.connect(lp); o.start(); pitch.push(o);
    });
    loops.motor = { g: m, pitch };
    loops.cut = noiseLoop('bandpass', 1700, 0.8, 24, 0.75);
    loops.scrape = noiseLoop('bandpass', 420, 2, 24, 0.6);
    loops.sand = noiseLoop('highpass', 3200, 0.5, 9, 0.7);
    loops.spray = noiseLoop('bandpass', 6200, 0.6, 40, 0.15);
    loops.brush = noiseLoop('bandpass', 1100, 0.6, 5, 0.6);
    loops.purr = noiseLoop('lowpass', 190, 1, 24, 1);
    const sq = ctx.createOscillator(), sg = ctx.createGain(), sm = ctx.createOscillator(), smg = ctx.createGain();
    sq.type = 'sawtooth'; sq.frequency.value = 2350; sg.gain.value = 0; sm.frequency.value = 31; smg.gain.value = 60;
    sm.connect(smg); smg.connect(sq.frequency); const sf = filt('bandpass', 2600, 3); sq.connect(sf); sf.connect(sg); sg.connect(sfx); sq.start(); sm.start();
    loops.squeal = { g: sg };
    loops.crowd = noiseLoop('bandpass', 480, 1.1, 3.3, 0.5);
  }
  A.loop = function (name, level) {
    if (!ctx || !loops[name]) return;
    loops[name].g.gain.setTargetAtTime(level, ctx.currentTime, 0.04);
  };
  A.motor = function (speed) {
    if (!ctx) return;
    A.loop('motor', speed * 0.2);
    [58, 116.7, 29].forEach((f, i) => loops.motor.pitch[i].frequency.setTargetAtTime(f * (0.45 + speed * 0.55), ctx.currentTime, 0.2));
  };
  A.cut = function (v, metal) {
    if (!ctx) return;
    A.loop('cut', v * (metal ? 0.42 : 0.5)); A.loop('scrape', v * (metal ? 0.25 : 0.6)); A.loop('squeal', metal ? v * 0.05 : 0);
    loops.cut.fl.frequency.setTargetAtTime((metal ? 3600 : 1500) + v * 1300, ctx.currentTime, 0.05);
  };
  A.quiet = () => ['cut', 'scrape', 'squeal', 'sand', 'spray', 'brush', 'purr', 'crowd'].forEach((k) => A.loop(k, 0));

  function tone(f, t, len, vol, type, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(sfx); o.start(at); o.stop(at + len + 0.05);
  }
  function burst(type, f, t, len, vol, q) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), fl = filt(type, f, q), at = ctx.currentTime + t;
    s.buffer = noise; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(fl); fl.connect(g); g.connect(sfx); s.start(at, Math.random()); s.stop(at + len + 0.05);
  }
  const S = {
    click() { tone(420, 0, 0.06, 0.16, 'triangle', 300); burst('bandpass', 2400, 0, 0.03, 0.12); },
    pick() { tone(620, 0, 0.07, 0.14, 'triangle', 780); },
    no() { tone(200, 0, 0.18, 0.18, 'triangle', 130); },
    bell() { [2093, 2637, 3520].forEach((f, i) => { tone(f, i * 0.05, 1.1, 0.09); tone(f * 1.005, 0.28 + i * 0.05, 0.9, 0.05); }); },
    step() { burst('lowpass', 320, 0, 0.09, 0.22); },
    cash() { burst('highpass', 4000, 0, 0.06, 0.2); tone(1568, 0.05, 0.12, 0.13, 'triangle'); tone(2093, 0.13, 0.7, 0.15, 'triangle'); tone(4186, 0.13, 0.5, 0.05); for (let i = 0; i < 5; i++) burst('bandpass', 5000 + i * 500, 0.2 + i * 0.05, 0.05, 0.09, 4); },
    gavel() { burst('lowpass', 900, 0, 0.12, 0.9); tone(190, 0, 0.13, 0.5, 'triangle', 85); burst('bandpass', 1500, 0, 0.04, 0.5); },
    tick() { burst('bandpass', 1300, 0, 0.05, 0.35, 3); },
    bid() { tone(740, 0, 0.1, 0.14, 'triangle'); tone(988, 0.07, 0.16, 0.12, 'triangle'); },
    stamp() { burst('lowpass', 600, 0, 0.12, 0.7); tone(150, 0, 0.1, 0.3, 'sine', 80); burst('highpass', 3000, 0.09, 0.14, 0.12); },
    clunk() { burst('lowpass', 700, 0, 0.1, 0.55); tone(320, 0.01, 0.18, 0.12, 'square', 240); },
    happy() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.45, 0.14, 'triangle')); },
    ok() { [523, 659].forEach((f, i) => tone(f, i * 0.12, 0.35, 0.13, 'triangle')); },
    sad() { [392, 349, 294].forEach((f, i) => tone(f, i * 0.17, 0.4, 0.13, 'triangle')); },
    clap() { for (let i = 0; i < 46; i++) burst('bandpass', 900 + Math.random() * 1500, Math.random() * 1.6, 0.045, 0.22, 1.2); },
    meow() { tone(560, 0, 0.17, 0.11, 'sawtooth', 860); tone(860, 0.16, 0.34, 0.1, 'sawtooth', 470); },
    snap() { burst('bandpass', 1900, 0, 0.09, 0.9, 1); burst('lowpass', 500, 0.02, 0.2, 0.7); },
    thud() { burst('lowpass', 380, 0, 0.16, 0.7); tone(120, 0, 0.14, 0.3, 'sine', 70); },
    clang() { [610, 1530, 2710, 3920].forEach((f, i) => tone(f, 0, 0.7 - i * 0.13, 0.12 - i * 0.022)); burst('highpass', 2500, 0, 0.04, 0.3); },
    geiger() { burst('bandpass', 3400, 0, 0.012, 0.55, 2); },
    ding(n) { tone(1760 * Math.pow(1.06, n || 0), 0, 0.9, 0.16); tone(4420 * Math.pow(1.06, n || 0), 0, 0.4, 0.05); burst('highpass', 5000, 0, 0.02, 0.2); },
    quack() { [0, 0.17].forEach((t) => { tone(470, t, 0.12, 0.13, 'sawtooth', 300); tone(940, t, 0.1, 0.06, 'square', 620); }); },
    gem() { [1568, 2093, 2637, 3136, 4186].forEach((f, i) => tone(f, i * 0.07, 0.6, 0.09)); },
    knock() { [0, 0.13].forEach((t) => { burst('lowpass', 700, t, 0.07, 0.6); tone(260, t, 0.08, 0.2, 'triangle', 180); }); },
    streak(n) { const k = Math.pow(2, Math.min(n || 1, 7) / 12); [523, 659, 784, 1047].forEach((f, i) => tone(f * k, 0.5 + i * 0.08, 0.5, 0.11, 'triangle')); },
    crack() { for (let i = 0; i < 5; i++) burst('bandpass', 2200 + i * 300, i * 0.06, 0.05, 0.6, 1.5); },
    paper() { burst('highpass', 2500, 0, 0.16, 0.16); },
  };
  A.play = function (n, v) { if (ctx && TR.settings.sfx && S[n]) S[n](v); };
  /* mumbled chatter, pitched to the speaker */
  A.talk = function (pitch, words) {
    if (!ctx || !TR.settings.sfx) return;
    for (let i = 0; i < Math.min(12, words || 7); i++) {
      const f = pitch * (0.85 + Math.random() * 0.4);
      tone(f, i * 0.085, 0.085, 0.09, 'triangle', f * (0.85 + Math.random() * 0.3));
    }
  };

  /* Quiet ambient music: slow warm chords, a few soft piano notes, long rests.
     Chords and notes are chosen as it plays, so it never repeats as a loop. */
  const CHORDS = [
    { bass: 36, pad: [55, 59, 62, 64], next: [1, 2, 4] }, /* C maj9 */
    { bass: 33, pad: [55, 57, 60, 64], next: [2, 4, 3] }, /* A minor 7 */
    { bass: 41, pad: [53, 57, 60, 64], next: [0, 5, 3] }, /* F maj7 */
    { bass: 40, pad: [55, 59, 62, 64], next: [2, 1] }, /* E minor 7 */
    { bass: 38, pad: [53, 57, 60, 64], next: [5, 2] }, /* D minor 9 */
    { bass: 43, pad: [55, 57, 62, 64], next: [0, 1] }, /* G 6/9 */
  ];
  const SCALE = [67, 69, 72, 74, 76, 79, 81]; /* pentatonic: no note can clash */
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const SPAN = 9.6, BEAT = 1.2;
  let room = null, dry = null, nextT = 0, chord = 0, step = 3, count = 0;
  function buildRoom() {
    const len = Math.floor(ctx.sampleRate * 3.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let k = 0; k < len; k++) { const q = k / len; lp += (Math.random() * 2 - 1 - lp) * (0.35 - q * 0.28); d[k] = lp * Math.pow(1 - q, 2.6) * Math.min(1, k / 900); } }
    const cv = ctx.createConvolver(), wet = ctx.createGain(); cv.buffer = ir; wet.gain.value = 0.9; cv.connect(wet); wet.connect(mus);
    dry = ctx.createGain(); dry.gain.value = 0.55; dry.connect(mus); room = cv;
  }
  function pad(n, at, vol, pan) {
    const g = ctx.createGain(), lp = filt('lowpass', 520, 0.3), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (p.pan) p.pan.value = pan;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 3.4); g.gain.setValueAtTime(vol, at + SPAN - 1.5); g.gain.linearRampToValueAtTime(0, at + SPAN + 3);
    lp.frequency.setValueAtTime(380, at); lp.frequency.linearRampToValueAtTime(820, at + SPAN * 0.5); lp.frequency.linearRampToValueAtTime(380, at + SPAN + 3);
    [-3, 3].forEach((det) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n); o.detune.value = det; o.connect(lp); o.start(at); o.stop(at + SPAN + 3.1); });
    lp.connect(g); g.connect(p); p.connect(dry); p.connect(room);
  }
  function piano(n, at, vol) {
    const out = ctx.createGain(), lp = filt('lowpass', 1500, 0.3);
    [[1, 1, 3.2], [2, 0.22, 1.9], [3, 0.06, 1.1]].forEach(([m, v, len]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(n) * m;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * v, at + 0.03); g.gain.setTargetAtTime(0, at + 0.03, len / 3.5);
      o.connect(g); g.connect(lp); o.start(at); o.stop(at + len * 1.9);
    });
    lp.connect(out); out.connect(dry); out.connect(room);
  }
  function music() {
    if (!ctx || ctx.state !== 'running') return;
    if (!TR.settings.music || !TR.settings.musicVol) { nextT = 0; return; }
    if (!room) buildRoom();
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.2;
    while (nextT < ctx.currentTime + 1) {
      const c = CHORDS[chord], at = nextT;
      c.pad.forEach((n, k) => pad(n, at + k * 0.25, 0.05, -0.5 + k * 0.33));
      pad(c.bass + 12, at, 0.06, 0);
      /* every third chord breathes on its own, with no melody */
      if (count % 3 !== 2) for (let b = 1; b < SPAN / BEAT; b++) {
        if (Math.random() > 0.42) continue;
        step = Math.max(0, Math.min(SCALE.length - 1, step + Math.round(Math.random() * 4 - 2)));
        piano(SCALE[step], at + b * BEAT + Math.random() * 0.07, 0.085 + Math.random() * 0.04);
      }
      chord = c.next[Math.floor(Math.random() * c.next.length)]; count++; nextT += SPAN;
    }
  }
})();
