/* Turner's Row: small 3D models and rendered pictures for everything sold in the game */
(function () {
  'use strict';
  const TR = window.TR, T = window.THREE, { box, cyl, ball, add, mat } = TR;
  const flat = Math.PI / 2, ST = '#b9bfc4', DK = '#3a4147', WD = '#9b5a30';

  const BUILD = {
    steel(g) { /* chisel on a sharpening stone */
      box(g, 1.7, 0.22, 0.62, '#8d9297', 0, 0, 0, 0.9); box(g, 1.7, 0.16, 0.62, '#b9663c', 0, -0.19, 0, 0.9); box(g, 2, 0.12, 0.8, WD, 0, -0.33, 0, 0.6);
      const b = box(g, 1.1, 0.05, 0.3, '#e6ebee', 0.25, 0.2, 0, 0.2, 0.7); b.rotation.z = 0.16; const h = cyl(g, 0.11, 0.09, 0.9, WD, 1.2, 0.36, 0, 0.4); h.rotation.z = flat + 0.16;
    },
    stop(g) { /* collar clamped on a tool shaft */
      const s = cyl(g, 0.12, 0.12, 2.6, ST, 0, 0, 0, 0.25, 0.85); s.rotation.z = flat; const c = cyl(g, 0.4, 0.4, 0.34, '#c93c22', 0.1, 0, 0, 0.4); c.rotation.z = flat;
      const e = cyl(g, 0.44, 0.44, 0.07, ST, -0.12, 0, 0, 0.25, 0.85); e.rotation.z = flat; cyl(g, 0.07, 0.07, 0.42, ST, 0.1, 0.5, 0, 0.25, 0.85); cyl(g, 0.17, 0.17, 0.16, DK, 0.1, 0.74, 0, 0.6, 0, 8);
    },
    block(g) { box(g, 1.8, 0.5, 0.95, '#d9b888', 0, 0.12, 0, 0.8); box(g, 1.84, 0.09, 1, '#a34d29', 0, -0.17, 0, 1); [-0.93, 0.93].forEach((x) => box(g, 0.05, 0.4, 1, '#a34d29', x, 0, 0, 1)); },
    nozzle(g) {
      cyl(g, 0.42, 0.42, 1.3, '#2560c4', 0, -0.3, 0, 0.35); cyl(g, 0.24, 0.42, 0.2, ST, 0, 0.45, 0, 0.3, 0.8); cyl(g, 0.15, 0.17, 0.26, DK, 0, 0.68, 0, 0.5); const n = cyl(g, 0.025, 0.05, 0.34, '#e4b23c', 0.28, 0.72, 0, 0.3, 0.8); n.rotation.z = -flat;
      const m = new T.MeshBasicMaterial({ color: '#7fa6e8', transparent: true, opacity: 0.55 }); const c = add(g, new T.ConeGeometry(0.16, 0.8, 20, 1, true), m, 0.85, 0.72, 0); c.rotation.z = flat;
    },
    carbide(g) { /* gold-coated cutting insert on its holder */
      box(g, 1.5, 0.32, 0.42, '#50585f', 0.45, 0, 0, 0.35, 0.6); const i = add(g, new T.CylinderGeometry(0.46, 0.4, 0.2, 3), mat('#e3b33a', 0.22, 0.9), -0.4, 0.14, 0); i.rotation.y = -flat; cyl(g, 0.1, 0.1, 0.06, DK, -0.4, 0.27, 0, 0.3, 0.8);
    },
    shield(g) {
      box(g, 1.6, 1.7, 0.12, '#7f868c', 0, 0.3, 0, 0.5, 0.4); [-0.84, 0.84].forEach((x) => { box(g, 0.1, 2, 0.16, DK, x, 0.2, 0, 0.5); box(g, 0.14, 0.1, 0.8, DK, x, -0.8, 0, 0.5); });
      const d = cyl(g, 0.52, 0.52, 0.04, '#f4bf1d', 0, 0.35, 0.08, 0.5); d.rotation.x = flat; const h = cyl(g, 0.1, 0.1, 0.05, '#15110f', 0, 0.35, 0.09, 0.5); h.rotation.x = flat;
      for (let i = 0; i < 3; i++) { const a = add(g, new T.RingGeometry(0.16, 0.44, 24, 1, flat - Math.PI / 6 + (i * 2 * Math.PI) / 3 + Math.PI, Math.PI / 3), new T.MeshBasicMaterial({ color: '#15110f' }), 0, 0.35, 0.106); a.castShadow = false; }
    },
    motor(g) {
      const b = cyl(g, 0.55, 0.55, 1.3, '#3f5560', 0, 0, 0, 0.45); b.rotation.z = flat; for (let i = 0; i < 6; i++) { const f = cyl(g, 0.61, 0.61, 0.05, '#4d6673', -0.5 + i * 0.2, 0, 0, 0.45); f.rotation.z = flat; }
      const s = cyl(g, 0.09, 0.09, 0.5, ST, 0.85, 0, 0, 0.2, 0.9); s.rotation.z = flat; const e = cyl(g, 0.45, 0.5, 0.14, DK, -0.72, 0, 0, 0.5); e.rotation.z = flat; box(g, 0.5, 0.3, 0.34, DK, 0, 0.66, 0, 0.5); box(g, 1.2, 0.12, 1, DK, 0, -0.62, 0, 0.5);
    },
  };
  function tins(g, ids) {
    ids.forEach((id, i) => {
      const x = (i - (ids.length - 1) / 2) * 0.95, z = i === 1 ? 0.25 : 0, hx = TR.PAINTS[id].hex, sp = TR.PAINTS[id].special;
      cyl(g, 0.4, 0.4, 0.72, '#cfd4d8', x, 0, z, 0.35, 0.6); cyl(g, 0.408, 0.408, 0.4, hx, x, -0.02, z, sp ? 0.25 : 0.5, sp ? 0.7 : 0); cyl(g, 0.42, 0.42, 0.05, '#aeb5bb', x, 0.37, z, 0.3, 0.8); cyl(g, 0.35, 0.35, 0.03, hx, x, 0.39, z, 0.25, sp ? 0.7 : 0);
    });
  }
  /* decor pictures reuse the very models that appear in the shop */
  function decor(id) {
    const src = TR.Shop.decor[id].children, g = new T.Group(), take = { lamps: [0, 3], plants: [0, 12] }[id] || [0, src.length];
    src.slice(take[0], take[1]).forEach((c) => { if (!c.isLight) g.add(c.clone(true)); });
    if (id === 'sign') g.add(TR.Shop.board.clone(true));
    return g;
  }
  const TURN = { rug: [0.95, 0, 0], sign: [0, 0.2, 0], lamps: [0.1, 0.4, 0], cat: [0.1, -0.25, 0], stop: [0.3, 0.5, 0.15], carbide: [0.6, 0.5, 0], chisel: [0.1, 0.35, -0.95], shield: [0.05, -0.4, 0], nozzle: [0.1, 0.2, 0] };
  const cache = {};
  TR.itemPic = function (kind, id) {
    const key = kind + id; if (cache[key]) return cache[key];
    if (kind === 'stencil') { const p = TR.Piece.target({ wood: 'maple', shape: 'egg', bands: [], stencils: [{ p: id, c: 'blue', u: 0.32 }, { p: id, c: 'red', u: 0.52 }] }, 40, 512); cache[key] = TR.thumb(p); p.dispose(); return cache[key]; }
    let g;
    if (kind === 'chisel') g = TR.Craft.toolModel(id); else if (kind === 'decor') g = decor(id);
    else { g = new T.Group(); if (kind === 'up') BUILD[id](g); else if (kind === 'crate') g.add(TR.Hall.crate.clone(true)); else tins(g, kind === 'pack' ? TR.PAINT_PACKS[id].items : [id]); }
    return (cache[key] = TR.objThumb(g, TURN[kind === 'chisel' ? 'chisel' : id] || [0.35, 0.55, 0]));
  };
})();
