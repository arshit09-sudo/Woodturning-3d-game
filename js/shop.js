/* Turner's Row: the shop floor, the queue, the counter, and the auction room */
(function () {
  'use strict';
  const TR = window.TR, T = window.THREE, { rnd, pick, clamp } = TR.util;
  const { box, cyl, ball, add, mat } = TR;

  function sun(scene, col, k, x, y, z, size) {
    const d = new T.DirectionalLight(col, k);
    d.position.set(x, y, z); d.castShadow = true;
    const px = TR.touch ? 1024 : 2048; d.shadow.mapSize.set(px, px); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03; d.shadow.radius = 5;
    const c = d.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 40;
    scene.add(d, d.target);
    return d;
  }
  TR.sun = sun;
  function planks(w, h, n, a, b, vert) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'); const s = 512 / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = new T.Color(a).lerp(new T.Color(b), Math.random()).getStyle(); g.fillRect(0, i * s, 512, s);
      g.globalAlpha = 0.09; g.strokeStyle = '#000';
      for (let k = 0; k < 7; k++) { const y = i * s + Math.random() * s; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + rnd(-5, 5), 340, y + rnd(-5, 5), 512, y); g.stroke(); }
      g.globalAlpha = 0.32; g.fillStyle = '#1b100a'; g.fillRect(0, i * s, 512, 2); g.fillRect(((i * 197) % 512), i * s, 2, s); g.globalAlpha = 1;
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w, h); t.anisotropy = 8;
    if (vert) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
    return new T.MeshStandardMaterial({ map: t, roughness: 0.72 });
  }
  TR.planks = planks;
  function sign(text, w, h, bg, fg, px) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${px}px Bricolage, sans-serif`;
      g.fillText(text, 512, c.height / 2 + px * 0.05); t.needsUpdate = true;
    };
    draw(); if (document.fonts) document.fonts.load('800 40px Bricolage').then(draw, () => {});
    return new T.MeshStandardMaterial({ map: t, roughness: 0.6 });
  }

  /* ================= shop ================= */
  const Shop = (TR.Shop = { people: [], leaving: [] });
  const COUNTER = 1.02;
  const spot = (i) => [-0.2 - 0.68 * i, -1.0 - 0.78 * i];
  const DOOR = [-4.35, -7.8];

  Shop.build = function (env) {
    const s = (Shop.scene = new T.Scene()); s.environment = env; s.background = new T.Color('#bcd3de');
    Shop.hemi = new T.HemisphereLight('#fff7e6', '#7c6a55', 1.05); s.add(Shop.hemi);
    Shop.sun = sun(s, '#fff0d2', 1.95, 5, 8, 5.5, 9); Shop.sun.target.position.set(-1, 0, -3);

    const fl = add(s, new T.PlaneGeometry(13, 12), planks(2.4, 2.4, 9, '#8d6440', '#755032'), 0, 0, -3); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
    const W = '#5f7a70', TRIM = '#e6dcc8';
    /* back wall with a doorway (x -5.1..-3.6) and a window (x -2.4..1.1) */
    const Z = -7;
    box(s, 0.9, 4.4, 0.2, W, -5.55, 2.2, Z); box(s, 1.2, 4.4, 0.2, W, -3.0, 2.2, Z); box(s, 1.5, 1.5, 0.2, W, -4.35, 3.65, Z);
    box(s, 3.5, 1.05, 0.2, W, -0.65, 0.52, Z); box(s, 3.5, 1.2, 0.2, W, -0.65, 3.8, Z); box(s, 5, 4.4, 0.2, W, 3.6, 2.2, Z);
    box(s, 0.2, 4.4, 11, W, -6, 2.2, -2); box(s, 0.2, 4.4, 11, W, 6, 2.2, -2);
    box(s, 13, 1.8, 0.2, W, 0, 5.2, Z); box(s, 0.2, 1.8, 11, W, -6, 5.2, -2); box(s, 0.2, 1.8, 11, W, 6, 5.2, -2); box(s, 13, 0.16, 0.3, TRIM, 0, 4.4, Z + 0.06);
    [[-5.55, 0.9], [-3, 1.2], [-0.65, 3.5], [3.6, 5]].forEach(([x, w]) => box(s, w, 0.95, 0.06, '#4a6158', x, 0.47, Z + 0.12));
    [[-0.65, 3.7, 1.06], [-0.65, 3.7, 3.2]].forEach(([x, w, y]) => box(s, w, 0.12, 0.34, TRIM, x, y, Z));
    [-2.44, -1.23, 0, 1.14].forEach((x) => box(s, 0.1, 2.2, 0.26, TRIM, x, 2.1, Z));
    [-5.12, -3.58].forEach((x) => box(s, 0.12, 2.96, 0.32, TRIM, x, 1.48, Z)); box(s, 1.66, 0.12, 0.32, TRIM, -4.35, 2.94, Z);
    s.traverse((m) => { if (m.isMesh && m.material.color && !m.material.map && ['#5f7a70', '#4a6158'].includes('#' + m.material.color.getHexString())) m.material = TR.surface('#' + m.material.color.getHexString(), 'plaster', 0.95); });
    /* street outside */
    const st = new T.Group(); s.add(st);
    const road = add(st, new T.PlaneGeometry(40, 14), mat('#8b8f93', 0.95), 0, -0.03, -14.5); road.rotation.x = -Math.PI / 2;
    const pave = add(st, new T.PlaneGeometry(40, 2.6), mat('#cbbfa9', 0.95), 0, -0.02, -8.2); pave.rotation.x = -Math.PI / 2;
    [['#c2a06a', -9], ['#96574a', -5.4], ['#d9cfba', -1.6], ['#7f97a6', 2.2], ['#b48a74', 6]].forEach(([c, x], i) => {
      const h = 5 + (i % 3) * 0.9; box(st, 3.7, h, 2, c, x, h / 2, -19);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) box(st, 0.6, 0.8, 0.1, b === 0 && a === 1 ? '#5b3a26' : '#dff0f5', x - 1.1 + a * 1.1, 0.9 + b * 1.45, -17.96);
    });
    [-6.4, 0.6, 4].forEach((x) => { cyl(st, 0.1, 0.14, 1.8, '#6b4a2e', x, 0.9, -11.6); ball(st, 0.95, '#4d6f3c', x, 2.5, -11.6); ball(st, 0.6, '#5b7d45', x + 0.55, 2.1, -11.3); });
    /* wall sign */
    const bd = add(s, new T.BoxGeometry(2.9, 0.72, 0.09), [mat('#1f1712'), mat('#1f1712'), mat('#1f1712'), mat('#1f1712'), sign("Turner's Row", 2.9, 0.72, '#26352f', '#f4c04a', 150), mat('#1f1712')], 3.0, 3.35, Z + 0.17); bd.castShadow = false; Shop.board = bd;
    /* shelves with sample work */
    [1.35, 2.35].forEach((y) => box(s, 3.4, 0.08, 0.5, '#8a5a32', 3.2, y, Z + 0.36));
    const demo = [['vase', 'maple', 'teal'], ['pawn', 'walnut', null], ['egg', 'pine', 'red'], ['bottle', 'cherry', null], ['mill', 'oak', 'yellow'], ['goblet', 'walnut', null], ['pin', 'maple', 'blue'], ['rocket', 'pine', 'orange']];
    demo.forEach(([sh, w, c], i) => {
      const p = TR.Piece.target({ shape: sh, wood: w, bands: c ? [{ a: 0, b: TR.SHAPES[sh].cuts[1], c }] : [], stencils: [] }, 24);
      p.mesh.rotation.z = Math.PI / 2; p.mesh.scale.setScalar(0.17);
      p.mesh.position.set(1.85 + (i % 4) * 0.88, (i < 4 ? 1.39 : 2.39) + TR.L * 0.085, Z + 0.4); s.add(p.mesh);
    });
    /* counter */
    const top = add(s, new T.BoxGeometry(7.4, 0.12, 1.0), planks(1.5, 0.5, 4, '#9a6a3f', '#84562f'), 0.3, COUNTER - 0.06, 0.2); top.castShadow = true;
    box(s, 7.1, 0.9, 0.75, '#5b3526', 0.3, 0.45, 0.2);
    for (let i = 0; i < 9; i++) box(s, 0.05, 0.9, 0.03, '#43261a', -3.1 + i * 0.85, 0.45, -0.19);
    /* tall phone screens see further up and down: more wall above, and floor on this side of the counter */
    box(s, 13, 5, 0.2, W, 0, 8.6, Z); box(s, 0.2, 5, 11, W, -6, 8.6, -2); box(s, 0.2, 5, 11, W, 6, 8.6, -2);
    s.children.slice(-3).forEach((m) => (m.castShadow = false));
    const near = add(s, new T.PlaneGeometry(13, 12), fl.material, 0, 0, 9); near.rotation.x = -Math.PI / 2; near.castShadow = false;
    TR.merge(st); TR.merge(s);
    /* till, bell, jar of brushes */
    const till = new T.Group(); till.position.set(1.95, COUNTER, 0.05); till.rotation.y = -0.25; s.add(till);
    box(till, 0.6, 0.2, 0.45, '#3b3f45', 0, 0.1, 0, 0.5); const k = box(till, 0.54, 0.2, 0.3, '#f1e4c8', 0, 0.27, -0.03, 0.5); k.rotation.x = 0.4; box(till, 0.4, 0.17, 0.05, '#25302c', 0, 0.48, -0.15, 0.3);
    Shop.bell = []; const bellAt = s.children.length;
    cyl(s, 0.13, 0.15, 0.025, '#3b2a20', -0.62, COUNTER + 0.013, 0.4); const bl = add(s, new T.SphereGeometry(0.11, 24, 12, 0, 7, 0, 1.57), mat('#e4b23c', 0.25, 0.9), -0.62, COUNTER + 0.03, 0.4); ball(s, 0.022, '#e4b23c', -0.62, COUNTER + 0.15, 0.4, 0.3, 0.9); bl.castShadow = true; Shop.bell = s.children.slice(bellAt); buildEgg(s);
    /* turntable where finished work is shown */
    Shop.table = new T.Group(); Shop.table.position.set(0.55, COUNTER, 0.12); s.add(Shop.table);
    cyl(Shop.table, 0.26, 0.3, 0.05, '#4a3020', 0, 0.025, 0, 0.5);

    /* decor, shown once bought */
    const D = (Shop.decor = {}); const grp = (id) => { const g = new T.Group(); g.visible = false; s.add(g); return (D[id] = g); };
    let g = grp('rug'); const rug = new T.Group(); rug.position.set(-1.6, 0.012, -2.9); rug.rotation.y = 0.85; g.add(rug);
    [['#c9432c', 4.6, 1.7, 0], ['#f3dfb4', 4.3, 1.42, 0.004], ['#2b6f86', 4.05, 1.18, 0.008], ['#f0b63c', 3.3, 0.5, 0.012]].forEach(([c, w, d, y]) => { box(rug, w, 0.012, d, c, 0, y, 0, 1).castShadow = false; });
    g = grp('plants'); [[-5.2, -4.2, 1.2], [5.1, -5.9, 1.35], [2.9, 0.0, 0.42]].forEach(([x, z, q], i) => {
      const y = i === 2 ? COUNTER : 0; cyl(g, 0.26 * q, 0.19 * q, 0.4 * q, i === 1 ? '#f1e4c8' : '#c8623c', x, y + 0.2 * q, z);
      for (let a = 0; a < 11; a++) { const l = add(g, new T.SphereGeometry(0.16 * q, 10, 8), mat(a % 2 ? '#3f8f4c' : '#57a852', 0.8), x + Math.cos(a * 2.4) * 0.2 * q, y + (0.6 + a * 0.075) * q, z + Math.sin(a * 2.4) * 0.2 * q); l.scale.set(0.55, 1.5, 0.55); l.rotation.set(Math.sin(a * 2.4) * 0.7, 0, -Math.cos(a * 2.4) * 0.7); }
    });
    g = grp('radio'); const ra = new T.Group(); ra.position.set(-2.25, COUNTER, 0.05); ra.rotation.y = 0.3; g.add(ra);
    box(ra, 0.6, 0.36, 0.22, '#7d4a28', 0, 0.18, 0, 0.5); const gr = cyl(ra, 0.12, 0.12, 0.02, '#e7cf9b', -0.13, 0.18, 0.115); gr.rotation.x = Math.PI / 2; box(ra, 0.2, 0.09, 0.02, '#f7edd2', 0.16, 0.24, 0.112); [0.1, 0.22].forEach((x) => { const n = cyl(ra, 0.025, 0.025, 0.04, '#e4b23c', x, 0.1, 0.12, 0.3, 0.8); n.rotation.x = Math.PI / 2; });
    const an = cyl(ra, 0.007, 0.007, 0.5, '#c9ccd1', 0.24, 0.58, -0.05, 0.3, 0.9); an.rotation.z = -0.3;
    g = grp('lamps'); [-2.6, 0.2, 3].forEach((x) => {
      cyl(g, 0.01, 0.01, 1.1, '#222', x, 3.95, -3.4); const sh = add(g, new T.CylinderGeometry(0.09, 0.34, 0.3, 24, 1, true), new T.MeshStandardMaterial({ color: '#e8a21c', side: T.DoubleSide, roughness: 0.5 }), x, 3.3, -3.4); sh.castShadow = false;
      add(g, new T.SphereGeometry(0.1, 16, 12), new T.MeshBasicMaterial({ color: '#fff3c8' }), x, 3.2, -3.4, true); const pl = new T.PointLight('#ffd58a', 5, 7, 1.8); pl.position.set(x, 3.0, -3.4); g.add(pl);
    });
    g = grp('cat'); Shop.cat = buildCat(); Shop.cat.scale.setScalar(0.85); Shop.cat.position.set(-1.35, COUNTER, 0.12); Shop.cat.rotation.y = 0.45; g.add(Shop.cat);
    g = grp('sign'); const fr = add(g, new T.BoxGeometry(3.2, 1.0, 0.07), mat('#f0b92f', 0.22, 0.85), 3.0, 3.35, Z + 0.12); fr.castShadow = false;
    [-1.55, 1.55].forEach((x) => ball(g, 0.11, '#f0b92f', 3 + x, 3.35, Z + 0.2, 0.22, 0.85));

    /* confetti */
    const cn = 140, cm = new T.InstancedMesh(new T.PlaneGeometry(0.05, 0.03), new T.MeshBasicMaterial({ side: T.DoubleSide }), cn);
    Shop.conf = { m: cm, p: [], t: 0 }; cm.visible = false; cm.frustumCulled = false; s.add(cm);
    for (let i = 0; i < cn; i++) { Shop.conf.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0 }); cm.setColorAt(i, new T.Color(pick(['#d9482b', '#f2b134', '#2b6cb0', '#3c8d5a', '#e27396', '#ffffff']))); }
  };
  function buildCat() {
    const c = new T.Group(), O = '#e08a3a', W = '#fbf0df';
    const b = add(c, new T.SphereGeometry(0.19, 20, 16), mat(O, 0.95), 0, 0.17, 0); b.scale.set(1, 0.95, 1.15);
    const ch = ball(c, 0.12, W, 0, 0.17, 0.13, 0.95); ch.scale.set(1, 1.2, 0.8);
    const h = new T.Group(); h.position.set(0, 0.4, 0.1); c.add(h); c.userData.head = h;
    ball(h, 0.135, O, 0, 0, 0, 0.95).scale.set(1.1, 0.95, 0.95); ball(h, 0.06, W, 0, -0.04, 0.1, 0.95).scale.set(1.2, 0.8, 0.8);
    [-1, 1].forEach((s) => { const e = add(h, new T.ConeGeometry(0.055, 0.1, 4), mat(O, 0.95), s * 0.085, 0.135, 0); e.rotation.z = -s * 0.25; const y = ball(h, 0.02, '#1c2b1e', s * 0.052, 0.02, 0.122, 0.2); y.scale.y = 1.4; ball(c, 0.05, W, s * 0.08, 0.035, 0.2, 0.95); });
    ball(h, 0.014, '#d9788a', 0, -0.018, 0.155);
    const t = new T.Group(); t.position.set(0.12, 0.06, -0.14); c.add(t); c.userData.tail = t;
    const tt = add(t, new T.TorusGeometry(0.16, 0.035, 10, 18, 2.6), mat(O, 0.95), 0.1, 0.02, 0); tt.rotation.x = Math.PI / 2;
    return c;
  }
  /* easter egg: ring the counter bell seven times in a row */
  function buildEgg(s) {
    const e = (Shop.egg = { g: new T.Group(), rings: 0, last: 0, t: -1 }), gold = mat('#f3bd3a', 0.18, 0.95);
    e.g.position.set(-0.05, COUNTER, 0.42); e.g.visible = false; s.add(e.g);
    const half = (top) => { const g = new T.SphereGeometry(0.13, 28, 14, 0, Math.PI * 2, top ? 0 : Math.PI / 2, Math.PI / 2); g.scale(1, top ? 1.4 : 1.05, 1); const h = new T.Group(); h.position.y = 0.137; add(h, g, gold, 0, 0, 0).material.side = T.DoubleSide; e.g.add(h); return h; };
    e.low = half(false); e.top = half(true);
    const d = (Shop.duck = new T.Group()); d.position.copy(e.g.position); d.visible = false; s.add(d);
    const Y = '#f2c22e', b = ball(d, 0.1, Y, 0, 0.085, 0, 0.35); b.scale.set(0.95, 0.8, 1.2); const tl = ball(d, 0.045, Y, 0, 0.125, -0.11, 0.35); tl.scale.set(0.8, 0.7, 1.2); tl.rotation.x = 0.7;
    ball(d, 0.068, Y, 0, 0.195, 0.05, 0.35); const bk = ball(d, 0.032, '#e2671d', 0, 0.185, 0.118, 0.4); bk.scale.set(1.1, 0.45, 1.1);
    [-1, 1].forEach((q) => { ball(d, 0.0125, '#15110f', q * 0.034, 0.212, 0.104, 0.15); const w = ball(d, 0.05, '#e6b11f', q * 0.088, 0.1, -0.01, 0.4); w.scale.set(0.35, 0.7, 1.2); });
  }
  Shop.tryBell = function (ray) {
    if (Shop.duck.visible && ray.intersectObject(Shop.duck, true).length) { TR.audio.play('quack'); Shop.hop = 0.5; return 'duck'; }
    if (!ray.intersectObjects(Shop.bell, false).length) return null;
    const e = Shop.egg, now = performance.now();
    e.rings = now - e.last < 1600 ? e.rings + 1 : 1; e.last = now;
    TR.audio.play('ding', Math.min(6, e.rings - 1)); Shop.press = 0.12;
    if (e.rings < 7 || TR.state.duck || e.t >= 0) return 'bell';
    e.rings = 0; e.t = 0; e.g.visible = true; e.top.position.set(0, 0.137, 0); e.top.rotation.set(0, 0, 0); return 'egg';
  };
  function updateEgg(dt, t) {
    const e = Shop.egg, d = Shop.duck;
    if (Shop.press > 0) Shop.press -= dt; Shop.bell[2].position.y = COUNTER + (Shop.press > 0 ? 0.138 : 0.15);
    if (Shop.hop > 0) Shop.hop -= dt;
    if (e.t < 0) d.visible = !!TR.state.duck;
    else {
      const was = e.t; e.t += dt; const q = e.t;
      e.g.position.y = COUNTER + Math.max(0, 1.6 - q * q * 5) + (q > 0.57 && q < 0.85 ? Math.sin(((q - 0.57) / 0.28) * Math.PI) * 0.09 : 0);
      e.g.rotation.z = q > 0.9 && q < 2 ? Math.sin(q * 32) * 0.09 : 0; e.g.scale.setScalar(1);
      if (was < 0.57 && q >= 0.57) TR.audio.play('clang');
      if (was < 2 && q >= 2) { TR.audio.play('crack'); d.visible = true; Shop.confetti(); Shop.people.forEach((p) => { p.mood('happy'); p.cheer = 2; }); }
      if (was < 2.4 && q >= 2.4) { TR.audio.play('quack'); Shop.hop = 0.5; }
      if (q > 2) { const k = q - 2; e.top.position.set(k * 0.5, 0.137 + k * 1.5 - k * k * 3, k * 0.35); e.top.rotation.z = -k * 6; d.visible = true; const f = clamp(1 - (q - 3) * 1.5, 0.001, 1); e.low.scale.setScalar(f); e.top.scale.setScalar(clamp(1 - k * 0.9, 0.001, 1)); d.scale.setScalar(clamp(0.6 + k * 0.6, 0.6, 1)); }
      if (q > 4) { e.t = -1; e.g.visible = false; e.low.scale.setScalar(1); e.top.scale.setScalar(1); d.scale.setScalar(1); }
    }
    d.position.y = COUNTER + (Shop.hop > 0 ? Math.sin((1 - Shop.hop / 0.5) * Math.PI) * 0.12 : 0); d.rotation.y = 0.15 + Math.sin(t * 0.6) * 0.35;
  }
  Shop.refreshDecor = () => Object.keys(Shop.decor).forEach((k) => (Shop.decor[k].visible = TR.state.decor.includes(k)));
  Shop.dusk = function (on) {
    Shop.scene.background.set(on ? '#39466b' : '#bcd3de');
    Shop.hemi.intensity = on ? 0.65 : 1.05; Shop.hemi.color.set(on ? '#ffd9a8' : '#fff7e6');
    Shop.sun.intensity = on ? 0.9 : 1.95; Shop.sun.color.set(on ? '#ffb469' : '#fff0d2');
  };
  Shop.clear = function () { Shop.people.concat(Shop.leaving).forEach((p) => p.dispose()); Shop.people = []; Shop.leaving = []; };
  Shop.setQueue = function (looks, instant) {
    Shop.clear();
    looks.forEach((k, i) => {
      const p = new TR.Person(k), [x, z] = spot(i);
      if (instant) p.group.position.set(x, 0, z);
      else { p.group.position.set(DOOR[0], 0, DOOR[1] - i * 0.9); p.speed = 2.7; p.walk([[DOOR[0], -6.2], [x, z]], () => { p.speed = 1.9; }); }
      p.loud = i === 0; p.faceY = i ? 0.35 : 0.05; Shop.scene.add(p.group); Shop.people.push(p);
    });
  };
  Shop.advance = function (mood) {
    const p = Shop.people.shift();
    if (p) {
      p.mood(mood); p.loud = true; Shop.leaving.push(p);
      p.walk([[1.7, -2.0], [1.0, -5.6], [-4.35, -6.0], [-4.35, -9.5]], () => { p.dispose(); Shop.leaving = Shop.leaving.filter((q) => q !== p); });
    }
    Shop.people.forEach((q, i) => { q.walk([spot(i)]); q.faceY = i ? 0.35 : 0.05; });
  };
  Shop.head = () => Shop.people[0];
  Shop.show = function (piece) {
    Shop.unshow(); Shop.piece = piece;
    const m = piece.mesh; m.scale.setScalar(0.235); m.rotation.set(0, 0, Math.PI / 2);
    m.position.set(0, 0.05 + TR.L * 0.1175 - piece.low() * 0.235, 0); piece.material.userData.u.uSpin.value = 0;
    Shop.table.add(m);
  };
  Shop.unshow = function () { if (Shop.piece) { Shop.piece.dispose(); Shop.piece = null; } };
  Shop.confetti = function () {
    Shop.conf.t = 3.2; Shop.conf.m.visible = true;
    Shop.conf.p.forEach((q) => Object.assign(q, { x: rnd(-0.2, 1.2), y: rnd(1.3, 1.9), z: rnd(-0.5, 0.4), vx: rnd(-1.4, 1.4), vy: rnd(1, 3.4), vz: rnd(-0.8, 0.8), a: rnd(0, 6) }));
  };
  const o3 = new T.Object3D();
  Shop.update = function (dt, t) {
    Shop.people.concat(Shop.leaving).forEach((p) => p.update(dt));
    Shop.table.rotation.y += dt * (Shop.piece ? 0.4 : 0);
    const c = Shop.cat.userData; c.head.rotation.set(Math.sin(t * 0.7) * 0.08 + (Shop.pet > 0 ? -0.35 : 0), Math.sin(t * 0.4) * 0.45, Shop.pet > 0 ? 0.25 : 0); c.tail.rotation.y = Math.sin(t * 1.6) * 0.4;
    updateEgg(dt, t);
    if (Shop.pet > 0) { Shop.pet -= dt; if (Shop.pet <= 0) TR.audio.loop('purr', 0); }
    const k = Shop.conf;
    if (k.t > 0) {
      k.t -= dt; k.p.forEach((q, i) => { q.vy -= 4.5 * dt; q.vx *= 0.985; q.vy = Math.max(q.vy, -1.1); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += dt * 6; o3.position.set(q.x, q.y, q.z); o3.rotation.set(q.a, q.a * 1.3, 0); o3.updateMatrix(); k.m.setMatrixAt(i, o3.matrix); });
      k.m.instanceMatrix.needsUpdate = true; if (k.t <= 0) k.m.visible = false;
    }
  };
  Shop.tryPet = function (ray) {
    if (!Shop.decor.cat.visible || !ray.intersectObject(Shop.cat, true).length) return false;
    Shop.pet = 2.6; TR.audio.play('meow'); TR.audio.loop('purr', 0.9); return true;
  };

  /* ================= auction room ================= */
  const Hall = (TR.Hall = { bidders: [] });
  Hall.build = function (env) {
    const s = (Hall.scene = new T.Scene()); s.environment = env; s.background = new T.Color('#4a1d24');
    s.add(new T.HemisphereLight('#ffe9cf', '#5a3a34', 1.0));
    const d = sun(s, '#ffe6bf', 1.6, 2.5, 7, 6, 7); d.target.position.set(0, 0, -2);
    const sp = new T.SpotLight('#fff1cf', 60, 12, 0.36, 0.6, 1.8); sp.position.set(-1.3, 5.6, 0.6); sp.target.position.set(-1.3, 1.4, -3.3); s.add(sp, sp.target);
    const fl = add(s, new T.PlaneGeometry(14, 14), planks(2.6, 2.6, 9, '#7d4c2e', '#673c22'), 0, 0, 0); fl.rotation.x = -Math.PI / 2;
    box(s, 14, 5.4, 0.2, '#7d2b33', 0, 2.7, -5); box(s, 14, 1.1, 0.12, '#4b2417', 0, 0.55, -4.86); box(s, 14, 0.09, 0.2, '#d8a441', 0, 1.13, -4.84, 0.4, 0.6);
    for (let i = 0; i < 27; i++) { const x = -6.5 + i * 0.5; if (Math.abs(x) > 3.1) cyl(s, 0.27, 0.3, 5.2, i % 2 ? '#a53340' : '#96303b', x, 2.6, -4.7, 0.95); }
    box(s, 7.6, 0.3, 2.6, '#5d3822', 0, 0.15, -3.6); box(s, 7.6, 0.05, 0.05, '#d8a441', 0, 0.3, -2.3, 0.4, 0.6);
    add(s, new T.BoxGeometry(3.6, 0.62, 0.07), [mat('#2a1712'), mat('#2a1712'), mat('#2a1712'), mat('#2a1712'), sign('Auction house', 3.6, 0.62, '#3b1a1f', '#f4c04a', 118), mat('#2a1712')], 0, 3.75, -4.8);
    TR.merge(s);
    /* plinth */
    cyl(s, 0.45, 0.5, 0.95, '#f1e4c8', -1.3, 0.77, -3.3, 0.6); Hall.table = new T.Group(); Hall.table.position.set(-1.3, 1.25, -3.3); s.add(Hall.table); cyl(Hall.table, 0.36, 0.38, 0.06, '#2a1712', 0, 0.03, 0, 0.4);
    /* lectern and auctioneer */
    box(s, 0.95, 1.05, 0.55, '#7a4a2b', 1.35, 0.82, -3.2, 0.5); const lt = box(s, 1.1, 0.08, 0.72, '#99623a', 1.35, 1.4, -3.2, 0.5); lt.rotation.x = 0.14;
    cyl(s, 0.1, 0.11, 0.05, '#3a2016', 1.58, 1.47, -3.1);
    const au = (Hall.man = new TR.Person({ skin: '#c68a5a', hair: '#8d8d92', style: 'short', top: '#26324d', legs: '#222838', glasses: true, h: 1.05, w: 1.08 })); au.group.position.set(1.35, 0.3, -3.75); s.add(au.group); au.mood('happy');
    const gv = (Hall.gavel = new T.Group()); gv.position.set(1.95, 1.48, -3.1); s.add(gv); const hd = cyl(gv, 0.065, 0.065, 0.2, '#8a4f2a', -0.36, 0.06, 0, 0.4); hd.rotation.x = Math.PI / 2; const hn = cyl(gv, 0.02, 0.02, 0.36, '#8a4f2a', -0.18, 0.06, 0, 0.4); hn.rotation.z = Math.PI / 2; Hall.gt = 0;
    /* a crate for mystery lots, a pot for leaf paint */
    Hall.crate = new T.Group(); box(Hall.crate, 0.7, 0.6, 0.6, '#b98549', 0, 0.36, 0); [-0.27, 0.27].forEach((y) => box(Hall.crate, 0.74, 0.07, 0.64, '#8a5c2e', 0, 0.36 + y, 0)); [-0.33, 0.33].forEach((x) => box(Hall.crate, 0.07, 0.6, 0.64, '#8a5c2e', x, 0.36, 0));
    Hall.pot = new T.Group(); cyl(Hall.pot, 0.24, 0.24, 0.42, '#c9ccd1', 0, 0.27, 0, 0.3, 0.8); Hall.potLid = add(Hall.pot, new T.CylinderGeometry(0.22, 0.22, 0.03, 24), new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.6 }), 0, 0.49, 0);
  };
  const SEATS = [[-2.7, -0.2], [-1.35, -0.45], [0, -0.55], [1.35, -0.45], [2.7, -0.2]];
  Hall.seat = function (names) {
    Hall.bidders.forEach((b) => b.p.dispose()); Hall.bidders = [];
    names.forEach((n, i) => {
      const p = new TR.Person(TR.makeLook()); p.group.position.set(SEATS[i][0], -0.32, SEATS[i][1]); p.faceY = Math.PI + SEATS[i][0] * 0.12; p.group.rotation.y = p.faceY;
      box(p.group, 0.62, 0.6, 0.07, '#6b3d22', 0, 1.02, -0.32);
      const pd = new T.Group(); pd.position.set(0, -0.6, 0.02); p.armR.add(pd); pd.position.y = -0.64; cyl(pd, 0.015, 0.015, 0.26, '#8a5a32', 0, -0.12, 0);
      const f = add(pd, new T.CylinderGeometry(0.17, 0.17, 0.025, 24), [mat('#f6f3ea'), sign(String(i + 1), 1, 1, '#f6f3ea', '#a22c22', 700), sign(String(i + 1), 1, 1, '#f6f3ea', '#a22c22', 700)], 0, -0.36, 0); f.rotation.set(Math.PI / 2, -Math.PI / 2, 0); pd.visible = false;
      Hall.scene.add(p.group); Hall.bidders.push({ p, pd, name: n, no: i + 1 });
    });
  };
  Hall.raise = function (i) {
    Hall.bidders.forEach((b, j) => { b.p.raise = j === i; b.pd.visible = j === i; });
  };
  Hall.bang = () => { Hall.gt = 0.35; };
  Hall.show = function (kind, obj) {
    Hall.clearShow();
    if (kind === 'piece') { const m = obj.mesh; m.scale.setScalar(0.32); m.rotation.set(0, 0, Math.PI / 2); m.position.set(0, 0.06 + TR.L * 0.16 - obj.low() * 0.32, 0); Hall.table.add(m); Hall.piece = obj; }
    if (kind === 'crate') Hall.table.add(Hall.crate);
    if (kind === 'pot') { Hall.potLid.material.color.set(obj); Hall.table.add(Hall.pot); }
  };
  Hall.clearShow = function () { if (Hall.piece) { Hall.piece.dispose(); Hall.piece = null; } Hall.table.remove(Hall.crate, Hall.pot); };
  Hall.update = function (dt) {
    Hall.bidders.forEach((b) => { b.p.update(dt); });
    Hall.man.update(dt); Hall.table.rotation.y += dt * 0.7;
    if (Hall.gt > 0) Hall.gt -= dt;
    const w = Hall.gt > 0 ? Math.sin(clamp(1 - Hall.gt / 0.35, 0, 1) * Math.PI) : 0; Hall.gavel.rotation.z = -w * 0.7;
  };
})();
