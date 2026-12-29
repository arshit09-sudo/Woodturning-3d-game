/* Turner's Row: the lathe. Carve, sand, paint, stencil, varnish, score. */
(function () {
  'use strict';
  const TR = window.TR, T = window.THREE, N = TR.N, L = TR.L, RB = TR.RB, { clamp, rnd } = TR.util;
  const { box, cyl, ball, add, mat } = TR;
  const C = (TR.Craft = { active: false });
  const CUT = 0.045; /* thinner than this and the piece parts */
  const xi = (x) => (x / L + 0.5) * (N - 1); /* world x -> sample index */

  C.build = function (env) {
    const s = (C.scene = new T.Scene()); s.environment = env; s.background = new T.Color('#6f716b');
    s.add(new T.HemisphereLight('#fff8ea', '#86705a', 1.0));
    const d = TR.sun(s, '#fff1d6', 1.85, -3.5, 6, 6.5, 6); d.target.position.set(0, -0.5, 0);
    /* wall, pegboard and hanging tools */
    box(s, 26, 12, 0.2, '#8c8f87', 0, 2, -3.6).material = TR.surface('#8c8f87', 'plaster', 0.95); box(s, 7.6, 2.3, 0.1, '#b3936a', 0, 2.35, -3.42, 0.95); box(s, 7.8, 0.1, 0.16, '#8a5a32', 0, 3.52, -3.4); box(s, 7.8, 0.1, 0.16, '#8a5a32', 0, 1.18, -3.4);
    for (let i = 0; i < 8; i++) {
      const x = -3.1 + i * 0.52; cyl(s, 0.07, 0.05, 0.66, ['#9b4d25', '#c1702f', '#6c3a1e'][i % 3], x, 2.78, -3.28, 0.5); cyl(s, 0.05, 0.05, 0.08, '#e4b23c', x, 2.42, -3.28, 0.3, 0.8);
      box(s, 0.05 + (i % 3) * 0.03, 0.72, 0.02, '#bcc3c9', x, 2.05, -3.28, 0.3, 0.8);
    }
    const saw = new T.Group(); saw.position.set(2.15, 2.4, -3.3); s.add(saw); box(saw, 1.5, 0.36, 0.02, '#c4cacf', -0.2, 0, 0, 0.3, 0.8).rotation.z = 0.08; box(saw, 0.44, 0.5, 0.07, '#9b4d25', 0.72, 0.05, 0.02, 0.5);
    add(s, new T.BoxGeometry(26, 0.3, 5), TR.planks(5, 1, 5, '#8f6844', '#785334'), 0, -2.75, -1.2); box(s, 26, 0.5, 0.2, '#5a3d27', 0, -3.1, 1.3, 0.8);
    /* lathe body */
    const G = '#3f5560', ST = '#aeb5bb';
    box(s, 7.6, 0.22, 0.34, ST, 0, -1.95, -0.32, 0.35, 0.75); box(s, 7.6, 0.22, 0.34, ST, 0, -1.95, 0.32, 0.35, 0.75);
    [-3.3, 3.2].forEach((x) => box(s, 0.8, 0.6, 1.2, '#2b3438', x, -2.33, 0, 0.6));
    box(s, 1.25, 2.6, 1.35, G, -3.5, -0.62, -0.05, 0.45); cyl(s, 0.675, 0.675, 1.25, G, -3.5, 0.68, -0.05, 0.45).rotation.z = Math.PI / 2;
    box(s, 0.62, 0.44, 0.03, '#2b3438', -3.5, -0.75, 0.64, 0.5); ball(s, 0.075, '#6fd07a', -3.65, -0.7, 0.66, 0.4); ball(s, 0.075, '#f2b134', -3.38, -0.7, 0.66, 0.4);
    /* cupboard under the bench, seen on tall screens */
    box(s, 26, 6, 0.1, '#6b4a30', 0, -6.3, 1.2, 0.8); for (let i = -4; i < 5; i++) { box(s, 1.7, 2.3, 0.06, '#7d5839', i * 1.9, -4.7, 1.27, 0.75); cyl(s, 0.06, 0.06, 0.08, '#d9b04a', i * 1.9 + 0.62, -4.0, 1.33, 0.3, 0.8).rotation.x = Math.PI / 2; }
    TR.merge(s);
    C.chuck = new T.Group(); C.chuck.position.x = -L / 2; s.add(C.chuck);
    const c1 = cyl(C.chuck, 0.36, 0.42, 0.34, ST, -0.36, 0, 0, 0.25, 0.9); c1.rotation.z = -Math.PI / 2; const c2 = cyl(C.chuck, 0.15, 0.3, 0.2, '#8d959b', -0.1, 0, 0, 0.25, 0.9); c2.rotation.z = -Math.PI / 2;
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; box(C.chuck, 0.22, 0.13, 0.13, '#5d666c', -0.34, Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.3, 0.8); }
    box(s, 0.85, 1.75, 0.95, G, 3.42, -1.0, 0, 0.45); const q = cyl(s, 0.36, 0.36, 1.15, G, 3.3, 0, 0, 0.45); q.rotation.z = Math.PI / 2;
    const qi = cyl(s, 0.17, 0.17, 0.34, ST, 2.6, 0, 0, 0.25, 0.9); qi.rotation.z = Math.PI / 2; const cone = add(s, new T.ConeGeometry(0.15, 0.3, 24), mat('#8d959b', 0.25, 0.9), L / 2 + 0.1, 0, 0); cone.rotation.z = Math.PI / 2;
    C.quill = cyl(s, 0.15, 0.15, 1, ST, 0, 0, 0, 0.25, 0.9); C.quill.rotation.z = Math.PI / 2; C.shaft = cyl(s, 0.2, 0.2, 1, ST, 0, 0, 0, 0.25, 0.9); C.shaft.rotation.z = Math.PI / 2;
    C.tail = new T.Group(); s.add(C.tail); C.tail.add(cone, qi); C.off = [0, 0]; C.offT = [0, 0]; C.falling = [];
    s.traverse((m) => { if (m.isMesh && m.material.color && m.material.color.getHexString() === '3f5560') m.material = TR.surface('#3f5560', 'cast', 0.42, 0.25); });
    C.wheel = new T.Group(); C.wheel.position.set(4.0, 0, 0); s.add(C.wheel); add(C.wheel, new T.TorusGeometry(0.4, 0.055, 10, 32), mat(ST, 0.25, 0.9)).rotation.y = Math.PI / 2; box(C.wheel, 0.05, 0.74, 0.07, ST, 0, 0, 0, 0.3, 0.8); box(C.wheel, 0.05, 0.07, 0.74, ST, 0, 0, 0, 0.3, 0.8);

    /* tools, each with its working tip at the origin */
    const t = (C.tools = {}); const grp = (k) => { const g = new T.Group(); g.visible = false; s.add(g); return (t[k] = g); };
    const chis = grp('carve'); C.blades = {};
    Object.keys(TR.CHISELS).forEach((k) => { const g = new T.Group(); C.blades[k] = g; chis.add(g); add(g, bladeGeo(k), mat('#e6ebee', 0.3, 0.35)); });
    const ferr = cyl(chis, 0.085, 0.075, 0.16, '#e4b23c', 0, -0.68, 0.04, 0.3, 0.85); ferr.castShadow = true;
    const hp = [[0.07, 0], [0.1, 0.12], [0.085, 0.4], [0.13, 0.85], [0.12, 1.25], [0.06, 1.42], [0, 1.44]].map(([r, y]) => new T.Vector2(r, -y));
    add(chis, new T.LatheGeometry(hp, 24), new T.MeshStandardMaterial({ color: '#9b4d25', roughness: 0.35, side: T.DoubleSide }), 0, -0.75, 0.04);
    const sd = grp('sand'); C.block = add(sd, new T.BoxGeometry(1, 0.05, 0.6), mat('#b5552d', 1), 0, -0.03, 0); C.blockTop = add(sd, new T.BoxGeometry(1, 0.26, 0.52), mat('#e3c493', 0.8), 0, -0.18, 0);
    const pt = grp('paint'); C.can = new T.MeshStandardMaterial({ roughness: 0.35 }); add(pt, new T.CylinderGeometry(0.2, 0.2, 0.85, 28), C.can, 0, -1.15, 0.35); cyl(pt, 0.13, 0.2, 0.12, '#dfe3e6', 0, -0.67, 0.35, 0.3, 0.7); cyl(pt, 0.07, 0.08, 0.13, '#23232a', 0, -0.55, 0.35, 0.5); C.cone = add(pt, new T.ConeGeometry(1, 1, 24, 1, true), new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide }), 0, -0.24, 0.17, true);
    const st = grp('stencil'); C.ringM = new T.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }); C.ring = add(st, new T.CylinderGeometry(1, 1, TR.BAND, 48, 1, true), C.ringM, 0, 0, 0, true); C.ring.rotation.z = Math.PI / 2;
    const vb = grp('varnish'); C.bristle = add(vb, new T.BoxGeometry(1, 0.34, 0.14), mat('#e9d8b5', 0.95), 0, -0.15, 0); C.brushTop = add(vb, new T.BoxGeometry(1, 0.16, 0.18), mat('#c4cacf', 0.25, 0.85), 0, -0.4, 0); cyl(vb, 0.065, 0.09, 1.1, '#2b6cb0', 0, -1.02, 0, 0.4);
    C.rest = new T.Group(); s.add(C.rest); box(C.rest, 4.5, 0.1, 0.16, ST, 0, -1.22, 0.5, 0.3, 0.85); [-1.3, 1.3].forEach((x) => cyl(C.rest, 0.07, 0.07, 0.75, ST, x, -1.6, 0.5, 0.3, 0.85));

    /* guide ribbons */
    const gm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, depthTest: false, depthWrite: false });
    C.guide = [-1, 1].map((sg) => { const m = ribbon(gm); m.userData.s = sg; s.add(m); return m; });
    C.strip = new T.Group(); s.add(C.strip);

    /* flying chips, dust and spray */
    const mk = (geo, n, op) => { const m = new T.InstancedMesh(geo, op, n); m.frustumCulled = false; m.count = n; s.add(m); return { m, p: Array.from({ length: n }, () => ({ l: 0 })), i: 0 }; };
    const curl = new T.TorusGeometry(0.055, 0.017, 4, 12, 4.6); curl.scale(1, 1, 1.9);
    C.chips = mk(curl, 170, new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide })); C.chips.m.castShadow = true;
    C.gem = add(s, new T.OctahedronGeometry(0.17, 0), new T.MeshStandardMaterial({ roughness: 0.08, metalness: 0.35, flatShading: true }), 0, 0, 0, true); C.gem.visible = false; C.gemT = 0;
    C.dust = mk(new T.SphereGeometry(0.016, 6, 5), 140, new T.MeshBasicMaterial({ transparent: true, opacity: 0.75 }));
    [C.chips, C.dust].forEach(park);
  };
  function bladeGeo(k) {
    const c = TR.CHISELS[k], sh = new T.Shape(), n = 16;
    for (let i = 0; i <= n; i++) { const q = -1 + (2 * i) / n; if (i) sh.lineTo(q * c.half, -c.f(q)); else sh.moveTo(-c.half, -c.f(-1)); }
    const w = Math.min(c.half, 0.11);
    sh.lineTo(c.half, -0.3); sh.lineTo(w * 0.7, -0.45); sh.lineTo(w * 0.7, -0.66); sh.lineTo(-w * 0.7, -0.66); sh.lineTo(-w * 0.7, -0.45); sh.lineTo(-c.half, -0.3);
    const g = new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.012, bevelSegments: 1 });
    g.translate(0, 0, 0.01);
    return g;
  }
  C.toolModel = function (k) { /* one chisel with its handle, for shop pictures */
    const g = new T.Group();
    C.tools.carve.children.forEach((c) => { if (!Object.values(C.blades).includes(c)) g.add(c.clone()); });
    const b = C.blades[k].clone(true); b.visible = true; g.add(b); return g;
  };
  function ribbon(m) {
    const g = new T.BufferGeometry(), idx = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 6), 3));
    for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx); const r = new T.Mesh(g, m); m.side = T.DoubleSide; r.renderOrder = 9; r.frustumCulled = false; return r;
  }
  const CW = new T.Color('#ffffff'), CG = new T.Color('#5fe08a'), CR = new T.Color('#ff4d3d');
  function drawGuide() {
    if (!C.target) return;
    const dx = L / (N - 1), W = 0.018;
    C.guide.forEach((m) => {
      const s = m.userData.s, p = m.geometry.attributes.position.array, c = m.geometry.attributes.color.array;
      for (let i = 0; i < N; i++) {
        const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), sl = ((C.target[b] - C.target[a]) * RB) / ((b - a) * dx), l = Math.hypot(1, sl);
        const x = -L / 2 + i * dx, y = C.target[i] * RB, nx = (-sl / l) * W, ny = (1 / l) * W, e = C.err(i);
        p.set([x - nx, s * (y - ny), 0, x + nx, s * (y + ny), 0], i * 6);
        const k = C.stepId() !== 'carve' && C.stepId() !== 'sand' ? CW : e > 0.035 ? CW : e < -0.035 ? CR : CG;
        c.set([k.r, k.g, k.b, k.r, k.g, k.b], i * 6);
      }
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
    });
  }
  /* signed error with a little forgiveness along the length, for steep shoulders */
  C.err = function (i) {
    const r = C.piece.r[i]; let best = 9, lo = 9, hi = -9; if (r === 0) return -C.target[i];
    for (let j = Math.max(0, i - 2); j <= Math.min(N - 1, i + 2); j++) { const t = C.target[j]; lo = Math.min(lo, t); hi = Math.max(hi, t); }
    best = r > hi ? r - hi : r < lo ? r - lo : 0;
    return best;
  };

  /* ---------- lifecycle ---------- */
  C.start = function (o) {
    C.end();
    C.job = o; C.active = true; C.studio = !!o.studio;
    C.piece = new TR.Piece(o.wood); C.scene.add(C.piece.mesh);
    C.target = o.shape ? TR.profile(o.shape) : null;
    C.steps = ['carve', 'sand'];
    if (C.studio || o.bands.length) C.steps.push('paint');
    if (C.studio || o.stencils.length) C.steps.push('stencil');
    C.steps.push('varnish');
    C.si = 0; C.tool = 'gouge'; C.size = 1; C.thinner = false;
    C.color = C.studio ? TR.state.paints[0] : (o.bands[0] || { c: TR.state.paints[0] }).c;
    C.stColor = C.studio ? TR.state.paints[0] : (o.stencils[0] || { c: 'white' }).c; C.stencil = C.studio ? TR.state.stencils[0] : (o.stencils[0] || { p: 'dots' }).p;
    C.time = 0; C.dose = 0; C.doseSaid = false; C.wear = 0; C.wearSaid = false; C.over = []; C.sp = o.sp && !o.sp.done ? Object.assign({ found: false, show: 0 }, o.sp) : null; C.limit = o.rush ? TR.rushTime(o) : 0; C.mat = TR.WOODS[o.wood]; dropAll(); C.lateSaid = false;
    C.ptr = { x: 0, r: 1.35, gap: 0, down: false }; C.tip = { x: 0, r: 1.35 }; C.spin = 0; C.spinT = 1; C.press = 0;
    const w = TR.WOODS[o.wood], tint = new T.Color(w.a).lerp(new T.Color(w.b), 0.25);
    C.chips.m.material.color.copy(tint); C.chips.m.material.metalness = w.metal ? 0.9 : 0; C.chips.m.material.roughness = w.metal ? 0.3 : 0.9; park(C.chips); park(C.dust);
    buildStrip(); C.enter();
  };
  function dropAll() { C.falling.forEach((f) => { f.piece.dispose(); C.scene.remove(f.g); }); C.falling = []; C.off = [0, 0]; C.offT = [0, 0]; }
  /* cut right through and the shorter end drops off the lathe */
  function part() {
    const p = C.piece, seg = []; let a = -1;
    for (let i = 0; i <= N; i++) {
      const on = i < N && p.r[i] > CUT;
      if (i < N && !on) p.r[i] = 0;
      if (on && a < 0) a = i; if (!on && a >= 0) { seg.push([a, i - 1]); a = -1; }
    }
    if (!seg.length) return;
    const keep = seg.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x));
    let fell = false;
    seg.forEach((q) => {
      if (q === keep) return;
      if (q[1] - q[0] > 3) {
        const f = new TR.Piece(p.wood, 40, 4); let m = 0;
        for (let i = 0; i < N; i++) { const k = i >= q[0] && i <= q[1]; f.r[i] = k ? p.r[i] : 0; f.rough[i] = p.rough[i]; if (k) m = Math.max(m, p.r[i]); }
        f.refresh();
        const cx = ((q[0] + q[1]) / 2 / (N - 1) - 0.5) * L, g = new T.Group(); g.position.set(cx, 0, 0); f.mesh.position.x = -cx; g.add(f.mesh); C.scene.add(g);
        f.mesh.rotation.x = p.mesh.rotation.x;
        C.falling.push({ piece: f, g, rad: m * RB, half: ((q[1] - q[0]) / (N - 1)) * L * 0.5, vx: Math.sign(cx || 1) * 0.25, vy: 0.5, vz: 1.5, wx: 17 * C.spin, wz: Math.sign(cx || 1) * -1.1, hits: 0 });
        fell = true;
      }
      for (let i = q[0]; i <= q[1]; i++) p.r[i] = 0;
    });
    C.offT = [(keep[0] / (N - 1)) * L, (1 - keep[1] / (N - 1)) * L];
    if (fell) { TR.audio.play('snap'); if (C.onPart) C.onPart(); }
  }
  function tumble(dt) {
    C.falling.forEach((f) => {
      if (f.rest) return;
      const g = f.g; f.vy -= 9 * dt; g.position.x += f.vx * dt; g.position.y += f.vy * dt; g.position.z += f.vz * dt;
      f.piece.mesh.rotation.x += f.wx * dt; g.rotation.z += f.wz * dt;
      const fl = (g.position.z < 0.7 ? -1.84 : -2.6) + f.rad + Math.abs(Math.sin(g.rotation.z)) * f.half * 0.8;
      if (g.position.y < fl && f.vy < 0) {
        g.position.y = fl; f.hits++; if (f.hits < 5) TR.audio.play(C.mat.metal ? 'clang' : 'thud');
        f.vy = -f.vy * 0.3; f.vz *= 0.55; f.vx *= 0.7; f.wx *= 0.35; f.wz = -g.rotation.z * 3;
        if (f.hits > 14) f.rest = true;
      }
      g.position.z = Math.min(g.position.z, 1.05);
    });
    for (let i = 0; i < 2; i++) C.off[i] += (C.offT[i] - C.off[i]) * Math.min(1, dt * 3);
    C.chuck.position.x = -L / 2 + C.off[0]; C.tail.position.x = -C.off[1];
    C.shaft.scale.y = C.off[0] + 0.3; C.shaft.position.x = -L / 2 - 0.65 + C.off[0] / 2; C.quill.scale.y = C.off[1] + 0.3; C.quill.position.x = L / 2 + 0.55 - C.off[1] / 2;
  }
  C.end = function () {
    if (!C.active) return;
    C.active = false; C.gem.visible = false; C.gemT = 0; dropAll(); TR.audio.quiet(); TR.audio.motor(0);
    if (C.piece) { C.piece.dispose(); C.piece = null; }
  };
  /* hands the finished piece over without destroying it */
  C.take = function () { const p = C.piece; C.scene.remove(p.mesh); C.piece = null; C.end(); return p; };
  C.stepId = () => C.steps[C.si];
  C.enter = function () {
    const id = C.stepId();
    Object.keys(C.tools).forEach((k) => (C.tools[k].visible = k === id));
    C.rest.visible = id === 'carve'; C.guide.forEach((g) => (g.visible = !!C.target && (id === 'carve' || id === 'sand')));
    C.strip.visible = id === 'paint' || id === 'stencil'; C.ptr.down = false;
    /* fast for cutting and sanding, then slow enough to see the design clearly */
    C.spinT = { paint: 0.07, stencil: 0.014, varnish: 0.024 }[id] || 1;
    C.ptr.x = clamp(C.ptr.x, -L * 0.42, L * 0.42); C.ptr.r = 1.35; C.ptr.gap = 0; if (id === 'paint') C.ptr.x = 0;
    drawGuide(); C.applyTool(); TR.audio.play('clunk');
  };
  /* tools move by how far the hand moves, never to where it is */
  C.nudge = function (dx, dr) {
    const P = C.ptr; P.x = clamp(P.x + dx, -L / 2 - 0.25, L / 2 + 0.25);
    if (C.stepId() === 'carve') P.r = clamp(P.r + dr, 0, 1.5); else P.gap = clamp(P.gap + dr, 0, 0.6);
  };
  /* the spray can waits at the bottom. Pressing slides it under the finger, letting go sends it back to the middle. */
  C.floor = -2.4;
  C.sprayTo = function (x, start) { C.ptr.x = clamp(x, -L / 2 - 0.25, L / 2 + 0.25); if (start) { C.ptr.down = true; C.slide = 0.25; } };
  C.sprayHome = function () { C.ptr.x = 0; };
  const DOWN = new T.Vector3(0, -1, 0), aim = new T.Vector3();
  /* the moment a cut reaches what is hidden */
  function reveal() {
    const q = C.sp, p = C.piece; if (!q || q.found || !p.r[q.i] || p.r[q.i] > q.r) return;
    q.found = true; if (q.t !== 'gem') p.mark(q, 0);
    else { C.gem.material.color.set(TR.GEMS[q.g].hex); C.gem.position.set((q.i / (N - 1) - 0.5) * L, -q.r * RB, 0.4); C.gem.visible = true; C.gemT = 2.2; }
    if (C.onSurprise) C.onSurprise(q);
  }
  function showSurprise(dt) {
    const q = C.sp;
    if (q && q.found && q.t !== 'gem' && q.show < 1) { q.show = Math.min(1, q.show + dt * 1.5); C.piece.mark(q, q.show); }
    if (C.gemT > 0) {
      C.gemT -= dt; const k = 2.2 - C.gemT; C.gem.position.y += (0.55 - C.gem.position.y) * Math.min(1, dt * 2.5); C.gem.position.z += (2.1 - C.gem.position.z) * Math.min(1, dt * 2.5);
      C.gem.rotation.set(0.3, k * 5, 0); C.gem.scale.setScalar(Math.min(1, k * 4, C.gemT * 3)); if (C.gemT <= 0) C.gem.visible = false;
    }
  }
  C.fill = function () { if (!C.sp || C.sp.t !== 'crack' || !C.sp.found || C.sp.fill) return; C.sp.fill = true; C.piece.mark(C.sp, 1); };
  C.release = function () { if (!C.ptr) return; C.ptr.down = false; if (C.active && C.stepId() === 'carve') { C.ptr.r = C.tip.r; C.ptr.x = C.tip.x; } };
  C.swap = function (k) { C.tool = k; C.applyTool(); C.ptr.r = Math.max(C.ptr.r, contact(C.tip.x, TR.CHISELS[k]) + 0.05); };
  C.next = function () { if (C.si < C.steps.length - 1) { C.si++; C.enter(); return true; } return false; };
  C.blank = function () { /* fresh wood after a spoiled piece */
    const w = C.piece.wood; dropAll(); C.sp = null; C.wear = 0; C.wearSaid = false; C.over = []; C.piece.dispose(); C.piece = new TR.Piece(w); C.scene.add(C.piece.mesh); C.si = 0; C.enter();
  };
  C.applyTool = function () {
    Object.keys(C.blades).forEach((k) => (C.blades[k].visible = k === C.tool));
    const bw = C.padWidth() * 2; C.block.scale.x = C.blockTop.scale.x = C.bristle.scale.x = C.brushTop.scale.x = bw;
    C.can.color.set(C.thinner ? '#dfe3e6' : TR.PAINTS[C.color].hex); C.cone.material.color.set(C.thinner ? '#ffffff' : TR.PAINTS[C.color].hex);
    C.ringM.color.set(TR.PAINTS[C.stColor].hex);
  };
  C.padWidth = () => 0.3 + 0.1 * (TR.state.up.block || 0);
  C.sprayHalf = () => [0.09, 0.2, 0.42][C.size];
  function buildStrip() {
    while (C.strip.children.length) { const m = C.strip.children[0]; m.geometry.dispose(); C.strip.remove(m); }
    if (C.studio) return;
    const o = C.job, bm = (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthTest: false });
    const bar = (a, b, c, h, z) => { const m = new T.Mesh(new T.PlaneGeometry((b - a) * L, h), bm(c)); m.position.set(((a + b) / 2 - 0.5) * L, -1.2, 0); m.renderOrder = z; C.strip.add(m); };
    bar(-0.007, 1.007, '#fffdf7', 0.21, 10); bar(0, 1, TR.WOODS[o.wood].a, 0.15, 11);
    o.bands.forEach((b) => bar(b.a, b.b, TR.PAINTS[b.c].hex, 0.15, 12));
    o.stencils.forEach((s) => { bar(s.u - BANDU / 2 - 0.004, s.u + BANDU / 2 + 0.004, '#fffdf7', 0.21, 13); bar(s.u - BANDU / 2, s.u + BANDU / 2, TR.PAINTS[s.c].hex, 0.15, 14); const m = new T.Mesh(new T.CircleGeometry(0.075, 3), bm('#fffdf7')); m.position.set((s.u - 0.5) * L, -1.05, 0); m.rotation.z = -Math.PI / 2; m.renderOrder = 15; C.strip.add(m); });
  }
  const BANDU = TR.BAND / L;

  /* ---------- particles ---------- */
  const o3 = new T.Object3D();
  function park(s) { o3.scale.setScalar(0); o3.updateMatrix(); s.p.forEach((q, i) => { q.l = 0; s.m.setMatrixAt(i, o3.matrix); }); s.m.instanceMatrix.needsUpdate = true; }
  function emit(s, x, y, z, vx, vy, vz, l, k) { const q = s.p[(s.i = (s.i + 1) % s.p.length)]; Object.assign(q, { x, y, z, vx, vy, vz, l, k, a: rnd(0, 6), b: rnd(0, 6), w: rnd(-9, 9), rest: false }); }
  function flow(s, dt, floor, g) {
    let live = false;
    s.p.forEach((q, i) => {
      if (q.l <= 0) return; live = true; q.l -= dt;
      if (!q.rest) { q.vy -= g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.w * dt; if (q.y < floor) { q.y = floor + rnd(0, 0.04); q.rest = true; } }
      o3.position.set(q.x, q.y, q.z); o3.rotation.set(q.a, q.b, q.a * 0.7); o3.scale.setScalar(q.l <= 0 ? 0 : q.k * Math.min(1, q.l * 2)); o3.updateMatrix(); s.m.setMatrixAt(i, o3.matrix);
    });
    if (live) s.m.instanceMatrix.needsUpdate = true;
  }

  /* ---------- per-frame work ---------- */
  C.radiusAt = (x) => C.piece.r[clamp(Math.round(xi(x)), 0, N - 1)];
  function contact(x, ch) { /* how deep the tip can sit before meeting wood */
    const a = Math.max(0, Math.ceil(xi(x - ch.half))), b = Math.min(N - 1, Math.floor(xi(x + ch.half))); let m = 0;
    for (let i = a; i <= b; i++) m = Math.max(m, C.piece.r[i] - ch.f(((i / (N - 1) - 0.5) * L - x) / ch.half) / RB);
    return m;
  }
  C.update = function (dt) {
    if (!C.active || !C.piece) return;
    const id = C.stepId(), p = C.piece, P = C.ptr, tip = C.tip;
    C.time += dt; tumble(dt); showSurprise(dt);
    if (C.mat.rad) {
      const d = C.mat.rad * Math.pow(0.65, TR.state.up.shield || 0) * (P.down ? 1.3 : 0.8);
      C.dose = Math.min(100, C.dose + d * dt); if (Math.random() < dt * (3 + C.mat.rad * 9)) TR.audio.play('geiger');
    }
    C.spin += (C.spinT - C.spin) * Math.min(1, dt * 3);
    p.mesh.rotation.x += C.spin * 21 * dt; C.chuck.rotation.x = p.mesh.rotation.x; C.wheel.rotation.x = p.mesh.rotation.x * 0.25;
    p.material.userData.u.uSpin.value = clamp(C.spin * 1.1 - 0.1, 0, 1); TR.audio.motor(C.spin);
    const lim = L / 2 + 0.25, k = Math.min(1, dt * 20);
    tip.x += (clamp(P.x, -lim, lim) - tip.x) * k;
    let act = 0;
    if (id === 'carve') {
      const ch = TR.CHISELS[C.tool], want = P.down ? P.r : Math.max(P.r, contact(tip.x, ch));
      if (P.down) {
        const knot = C.sp && C.sp.t === 'knot' ? (C.sp.i / (N - 1) - 0.5) * L : 99, rate = ch.rate * Math.pow(C.mat.hard, 0.6) * (C.mat.metal ? 1 + 0.3 * (TR.state.up.carbide || 0) : 1) * (1 + 0.25 * (TR.state.up.steel || 0)) * dt, stop = C.target ? [1, 0.45, 0.12][TR.state.up.stop || 0] : 1;
        const a = Math.max(0, Math.ceil(xi(tip.x - ch.half))), b = Math.min(N - 1, Math.floor(xi(tip.x + ch.half)));
        for (let i = a; i <= b; i++) {
          const q = ((i / (N - 1) - 0.5) * L - tip.x) / ch.half, w = Math.max(0, want + ch.f(q) / RB), over = p.r[i] - w;
          if (over > 0) { const c = Math.min(over, rate * (Math.abs((i / (N - 1) - 0.5) * L - knot) < 0.17 ? 0.4 : 1) * (C.target && p.r[i] <= C.target[i] ? stop : 1) * (C.target ? 1 + 1.6 * clamp((p.r[i] - C.target[i] - 0.04) / 0.14, 0, 1) : 1.8)); /* waste comes off fast, then the cut slows near the line for control */ p.r[i] -= c; p.rough[i] = Math.min(1, p.rough[i] + c * 12); act += c; }
        }
        if (act > 0) { part(); reveal(); p.refresh(); drawGuide(); }
      }
      const depth = P.down ? Math.max(want, contact(tip.x, ch)) : want; tip.r += (depth - tip.r) * Math.min(1, dt * 26); if (P.down && tip.r < contact(tip.x, ch)) tip.r = contact(tip.x, ch);
      const f = clamp((act / dt) / (9 * C.mat.hard), 0, 1); C.press += (f - C.press) * Math.min(1, dt * 14); TR.audio.cut(C.press, C.mat.metal);
      const sh = C.press * 0.008; C.tools.carve.position.set(tip.x + rnd(-sh, sh), -tip.r * RB + rnd(-sh, sh), 0.05); C.tools.carve.rotation.set(-0.22, 0, clamp(tip.x * 0.035, -0.1, 0.1));
      if (act > 0) { C.acc = (C.acc || 0) + act * 9; while (C.acc > 1) { C.acc -= 1; emit(C.chips, tip.x + rnd(-0.1, 0.1), -tip.r * RB, 0.15, rnd(-1.3, 1.3), rnd(0.4, 2.3), rnd(0.7, 2.4), rnd(2.2, 5), rnd(0.6, 1.25)); if (C.mat.metal && C.mat.hard < 0.6) { C.dust.m.material.color.set('#ffb04a'); emit(C.dust, tip.x, -tip.r * RB, 0.2, rnd(-2.4, 2.4), rnd(-0.5, 2), rnd(1, 3), rnd(0.15, 0.4), rnd(0.5, 1)); } } }
    } else {
      if (C.slide > 0) { C.slide -= dt; if (Math.abs(tip.x - P.x) < 0.05) C.slide = 0; }
      const on = P.down && (id === 'paint' ? !(C.slide > 0) : P.gap < 0.1) && Math.abs(tip.x) < L / 2 + 0.15, h = id === 'paint' ? C.sprayHalf() : C.padWidth(), r = C.radiusAt(tip.x);
      let y = -(r + P.gap) * RB;
      const a = Math.max(0, Math.ceil(xi(tip.x - h * 1.3))), b = Math.min(N - 1, Math.floor(xi(tip.x + h * 1.3)));
      if (id === 'sand' || id === 'varnish') { let m = 0; for (let i = a; i <= b; i++) if (Math.abs((i / (N - 1) - 0.5) * L - tip.x) < h) m = Math.max(m, p.r[i]); y = -(m + P.gap) * RB; }
      const g = C.tools[id];
      if (id === 'sand') {
        if (on) { let worn = 0; for (let i = a; i <= b; i++) { const d = Math.abs((i / (N - 1) - 0.5) * L - tip.x); if (d > h || !p.r[i]) continue; const was = p.rough[i];
          if (was <= 0 && (C.over[i] = (C.over[i] || 0) + dt) < 0.6) continue; /* a moment's grace for a relaxed hand */
          if (was <= 0) { /* already smooth, so the paper now wears the piece away: quickly in soft wood, slowly in metal */
            const c = Math.min(Math.max(0, p.r[i] - 0.07), dt * 0.05 * C.mat.hard * clamp((h - d) / 0.08, 0, 1)); p.r[i] -= c; worn += c; act += c; if (C.target) C.wear = Math.max(C.wear, C.target[i] - p.r[i]); continue;
          }
          const c = Math.min(was, dt * 3.6); p.rough[i] -= c; act += c; const m = (p.r[Math.max(0, i - 1)] + p.r[Math.min(N - 1, i + 1)]) / 2; if (p.r[i - 1] && p.r[i + 1]) p.r[i] += clamp(m - p.r[i], -0.004, 0.004) * 0.35; }
          if (worn) { reveal(); drawGuide(); if (C.wear > 0.015 && !C.wearSaid) { C.wearSaid = true; if (C.onWear) C.onWear(); } } p.refresh(); }
        TR.audio.loop('sand', on ? (act > 0 ? 0.4 : 0.16) : 0);
        if (act > 0) for (let i = 0; i < 2; i++) emit(C.dust, tip.x + rnd(-h, h), y, 0.2, rnd(-0.6, 0.6), rnd(-0.2, 0.9), rnd(0.3, 1.2), rnd(0.4, 1.1), rnd(0.6, 1.5));
        C.dust.m.material.color.set(TR.WOODS[p.wood].a); g.position.set(tip.x + (on ? Math.sin(C.time * 30) * 0.02 : 0), y, 0.05);
      } else if (id === 'paint') {
        const soft = (TR.state.up.nozzle ? 0.022 : 0.05) * (0.5 + C.size * 0.4), col = C.thinner ? null : TR.rgb(C.color);
        if (on) {
          for (let i = a; i <= b; i++) {
            const d = Math.abs((i / (N - 1) - 0.5) * L - tip.x), k2 = clamp((h - d) / soft, 0, 1) * Math.min(1, dt * 9); if (k2 <= 0) continue;
            if (!col) { p.pa[i] = Math.max(0, p.pa[i] - k2 * 1.3); if (p.pa[i] < 0.03) p.pa[i] = 0; continue; }
            if (p.pa[i] === 0) p.pc[i] = col.slice(); else for (let c = 0; c < 3; c++) p.pc[i][c] += (col[c] - p.pc[i][c]) * Math.min(1, k2 * 1.25);
            p.pa[i] = Math.min(1, p.pa[i] + k2 * 1.2);
          }
          act = 1; p.refreshPaint();
          C.dust.m.material.color.set(C.thinner ? '#ffffff' : TR.PAINTS[C.color].hex); emit(C.dust, tip.x + rnd(-h, h), y, 0.3, rnd(-0.7, 0.7), rnd(-0.4, 0.5), rnd(0.2, 1), rnd(0.2, 0.5), rnd(0.5, 1.2));
        }
        TR.audio.loop('spray', on ? 0.24 : 0); C.cone.visible = on; g.position.set(tip.x, clamp(C.floor + 1.6, -1.6, -0.94), 0.1);
        aim.set(0, y - g.position.y + 0.48, -0.2); const far = aim.length(), pw = C.sprayHalf(); /* the mist reaches from the nozzle to the surface */
        C.cone.scale.set(pw, far, pw * 0.7); C.cone.position.set(0, -0.48 + aim.y / 2, 0.25); C.cone.quaternion.setFromUnitVectors(DOWN, aim.normalize());
      } else if (id === 'varnish') {
        if (on) { for (let i = a; i <= b; i++) { const d = Math.abs((i / (N - 1) - 0.5) * L - tip.x); if (d > h || p.gloss[i] >= 1) continue; const c = Math.min(1 - p.gloss[i], dt * 3.6); p.gloss[i] += c; act += c; } p.refresh(); }
        TR.audio.loop('brush', on ? (act > 0 ? 0.42 : 0.16) : 0); g.position.set(tip.x, y, 0.12); g.rotation.x = -0.25;
      } else if (id === 'stencil') {
        const x = clamp(tip.x, -L / 2 + TR.BAND / 2, L / 2 - TR.BAND / 2); g.position.set(x, 0, 0); let m = 0; for (let i = Math.round(xi(x - 0.25)); i <= xi(x + 0.25); i++) m = Math.max(m, p.r[clamp(i, 0, N - 1)]); C.ring.scale.set(m * RB + 0.02, 1, m * RB + 0.02);
      }
    }
    C.working = act > 0;
    flow(C.chips, dt, -2.58, 6); flow(C.dust, dt, -2.58, 1.6);
  };
  C.stamp = function () {
    if (C.stepId() !== 'stencil') return;
    const lim = L / 2 - TR.BAND / 2, u = clamp(C.ptr.x, -lim, lim) / L + 0.5;
    if (Math.abs(C.ptr.x) > L / 2 + 0.3 || C.piece.stamps.length >= 6 || !C.radiusAt(C.ptr.x)) { TR.audio.play('no'); return; }
    C.piece.stamps.push({ p: C.stencil, c: C.stColor, u }); C.piece.refreshDecals(); TR.audio.play('stamp');
  };
  C.undoStamp = function () { if (C.piece.stamps.pop()) { C.piece.refreshDecals(); TR.audio.play('paper'); } };

  /* ---------- scoring, every part 0..100 ---------- */
  /* finish is judged on the wood that is left; missing lengths already cost carving points */
  const mean = (a) => { let s = 0, n = 0; for (let i = 0; i < N; i++) if (C.piece.r[i] > 0) { s += a[i]; n++; } return n ? s / n : 0; };
  C.scoreOf = function (part) {
    const p = C.piece, o = C.job;
    if (part === 'carve') {
      if (!C.target) { /* freehand: reward varied outlines, up to a point */
        let v = 0; for (let i = 1; i < N; i++) if (p.r[i] && p.r[i - 1]) v += Math.abs(p.r[i] - p.r[i - 1]); return Math.round(clamp(v / 1.6, 0, 1) * 100);
      }
      let e = 0, e0 = 0;
      for (let i = 0; i < N; i++) { const q = C.err(i); e += q < 0 ? Math.max(0, -q - 0.012) * 1.7 : Math.max(0, q - 0.012); e0 += 1 - C.target[i]; }
      return Math.round(clamp(1 - e / Math.max(e0, N * 0.2), 0, 1) * 100);
    }
    if (part === 'sand') return Math.round((1 - mean(p.rough)) * 100);
    if (part === 'varnish') return Math.round(mean(p.gloss) * 100);
    if (part === 'paint') {
      if (C.studio) return Math.round(clamp(mean(p.pa) * 2, 0, 1) * 100);
      let s = 0, live = 0;
      for (let i = 0; i < N; i++) {
        if (!p.r[i]) continue; live++; let best = 0;
        for (let j = Math.max(0, i - 4); j <= Math.min(N - 1, i + 4); j += 2) {
          const want = TR.bandAt(o.bands, j / (N - 1)); let v;
          if (!want) v = 1 - p.pa[i]; else { const c = TR.rgb(want), d = Math.hypot(c[0] - p.pc[i][0], c[1] - p.pc[i][1], c[2] - p.pc[i][2]); v = p.pa[i] * clamp(1.08 - d / 130, 0, 1); }
          best = Math.max(best, v);
        }
        s += best;
      }
      return Math.round((s / Math.max(1, live)) * 100);
    }
    if (part === 'stencil') {
      if (C.studio) return p.stamps.length ? 100 : 0;
      const left = p.stamps.slice(); let s = 0;
      o.stencils.forEach((q) => {
        let b = 0, bi = -1;
        left.forEach((z, i) => { const d = Math.abs(z.u - q.u), v = (z.p === q.p ? 0.4 : 0.1) + (z.c === q.c ? 0.3 : 0) + 0.3 * clamp(1.25 - d / 0.12, 0, 1); if (v > b) { b = v; bi = i; } });
        if (bi >= 0) { left.splice(bi, 1); s += b; }
      });
      return Math.round(clamp(s / o.stencils.length - left.length * 0.2, 0, 1) * 100);
    }
    return 0;
  };
  const WT = { carve: 5, sand: 1.2, paint: 2, stencil: 1.2, varnish: 1 };
  C.report = function () {
    const parts = {}; let s = 0, w = 0;
    C.steps.forEach((k) => { parts[k] = C.scoreOf(k); const x = C.studio && (k === 'paint' || k === 'stencil') ? 0.5 : WT[k]; s += parts[k] * x; w += x; });
    const hot = C.dose >= 100, q = C.sp && C.sp.found ? C.sp : null, split = !!q && q.t === 'crack' && !q.fill;
    return { parts, hot, split, sp: !q ? null : q.t === 'knot' ? 'knot' : q.fill ? 'gold' : null, total: Math.max(0, Math.round(s / w) - (hot ? 15 : 0) - (split ? 8 : 0)), late: !!C.limit && C.time > C.limit };
  };
})();
