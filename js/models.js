/* Turner's Row: workpiece, wood shader, people and thumbnail rendering */
(function () {
  'use strict';
  const TR = window.TR, T = window.THREE, N = TR.N, { clamp, rnd } = TR.util;
  const L = (TR.L = 4.4), RB = (TR.RB = 0.95);

  /* ---------- small building blocks ---------- */
  /* fine procedural surfaces: woven cloth, plaster, cast metal */
  const bumps = {};
  function bump(kind) {
    if (bumps[kind]) return bumps[kind];
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = Math.random();
      if (kind === 'cloth') v = 0.45 + 0.3 * Math.sin((x * Math.PI) / 2) * Math.sin((y * Math.PI) / 2) + v * 0.25;
      if (kind === 'plaster') v = 0.5 + 0.18 * Math.sin((x * Math.PI * 6) / n + 2 * Math.sin((y * Math.PI * 4) / n)) + v * 0.3;
      const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (kind === 'plaster') { /* soft trowel marks instead of grain */
      g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 420; i++) { const x = Math.random() * n, y = Math.random() * n, r = 8 + Math.random() * 26, v = Math.random() < 0.5 ? 255 : 0; [0, -n, n].forEach((ox) => [0, -n, n].forEach((oy) => { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${v},${v},${v},.1)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(0, 0, n, n); })); }
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; const r = { cloth: 5, plaster: 2, cast: 3 }[kind]; t.repeat.set(r, r);
    return (bumps[kind] = t);
  }
  TR.surface = function (c, kind, rough, metal) {
    const k = c + kind;
    return mats[k] || (mats[k] = new T.MeshStandardMaterial({ color: c, roughness: rough === undefined ? 0.92 : rough, metalness: metal || 0, bumpMap: bump(kind), bumpScale: { cloth: 1.2, plaster: 1.6, cast: 1 }[kind] }));
  };
  const mats = {};
  const mat = (TR.mat = (c, rough, metal) => {
    const k = c + '|' + rough + '|' + metal;
    return mats[k] || (mats[k] = new T.MeshStandardMaterial({ color: c, roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 }));
  });
  TR.add = function (parent, geo, material, x, y, z, noShadow) {
    const m = new T.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  };
  TR.box = (p, w, h, d, c, x, y, z, r, me) => TR.add(p, new T.BoxGeometry(w, h, d), mat(c, r, me), x, y, z);
  TR.cyl = (p, a, b, h, c, x, y, z, r, me, seg) => TR.add(p, new T.CylinderGeometry(a, b, h, seg || 24), mat(c, r, me), x, y, z);
  TR.ball = (p, r, c, x, y, z, ro, me) => TR.add(p, new T.SphereGeometry(r, r < 0.05 ? 14 : 24, r < 0.05 ? 10 : 16), mat(c, ro, me), x, y, z);

  /* join still scenery that shares a material, so the phone draws a few big pieces instead of hundreds of small ones */
  TR.merge = function (root, deep) {
    const sets = new Map(); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
    const take = (m) => {
      if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || m.children.length || m.geometry.attributes.aRough || !m.geometry.index || !m.visible || m.userData.keep) return;
      const k = [m.material.uuid, m.castShadow, m.receiveShadow].join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m);
    };
    if (deep) root.traverse(take); else root.children.forEach(take);
    sets.forEach((list) => {
      if (list.length < 2) return; let nv = 0, ni = 0; list.forEach((m) => { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; });
      const at = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), uv: new Float32Array(nv * 2) }, ix = new Uint32Array(ni); let v = 0, i = 0;
      list.forEach((m) => {
        const g = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)); Object.keys(at).forEach((k) => at[k].set(g.attributes[k].array, v * g.attributes[k].itemSize));
        for (let q = 0; q < g.index.count; q++) ix[i++] = g.index.array[q] + v; v += g.attributes.position.count; g.dispose(); m.geometry.dispose(); m.parent.remove(m);
      });
      const g = new T.BufferGeometry(); Object.keys(at).forEach((k) => g.setAttribute(k, new T.BufferAttribute(at[k], k === 'uv' ? 2 : 3))); g.setIndex(new T.BufferAttribute(ix, 1));
      const o = new T.Mesh(g, list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; root.add(o);
    });
  };

  /* soft studio reflections, generated rather than loaded */
  TR.makeEnv = function (renderer, studio) {
    const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1);
    const put = (c, k, x, y, z, w, h, d) => {
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m);
    };
    put('#a39a8c', 0.42, 0, 0, 0, 20, 12, 20); put('#2a2622', 1, 0, -5.9, 0, 19, 0.1, 19); put('#1c1a18', 1, 0, 0.4, 9.8, 5, 6, 0.1); put('#1c1a18', 1, -4, 5.7, -3, 3, 0.1, 5);
    put('#fff3dc', 7, 0, 5.8, 2, 8, 0.1, 3);
    put('#dbeaff', 5, -9.8, 1.5, 2, 0.1, 5, 6);
    put('#ffe2b8', 3, 9.8, 2, -3, 0.1, 4, 5);
    if (studio) { put('#ffffff', 2.6, -4.5, 1, 9.6, 8, 9, 0.1); put('#ffffff', 1.5, 7, 0, 9.6, 3, 9, 0.1); put('#ffffff', 1.1, 0, -5.7, 6, 12, 0.1, 6); }
    const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
    pm.dispose();
    return rt.texture;
  };

  /* ---------- solid wood: grain is a function of 3D position, so cuts reveal it ---------- */
  const VERT_HEAD = `
    attribute float aRough; attribute float aGloss;
    varying vec3 vP; varying float vR; varying float vG; varying float vU; varying vec2 vDecal; varying vec3 vAx;
    #include <common>`;
  const FRAG_HEAD = `
    uniform vec3 uA; uniform vec3 uB; uniform float uF; uniform float uSpin; uniform float uMetal; uniform vec3 uGlow; uniform vec4 uSp; uniform float uFill; uniform sampler2D uPaint; uniform sampler2D uDecal;
    varying vec3 vP; varying float vR; varying float vG; varying float vU; varying vec2 vDecal; varying vec3 vAx;
    float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec3 woodCol(vec3 p){
      float w=ns(vec3(p.x*.7,p.yz*1.6)+7.)*.32+ns(vec3(p.x*1.9,p.yz*3.)+3.)*.1;
      float d=length(p.yz+vec2(.42,.75))+w;
      float g=fract(d*uF);
      float ring=smoothstep(0.,.72,g)*(1.-smoothstep(.86,1.,g));
      float fib=ns(vec3(p.x*4.,p.yz*70.));
      float blot=ns(vec3(p.x*1.1,p.yz*2.4)+19.);
      float k=ring*.62*(1.-uSpin*.6)+uSpin*.2+fib*.24*(1.-uSpin*.7)+(blot-.5)*.25;
      return mix(uA,uB,clamp(k,0.,1.));
    }
    #include <common>`;
  TR.woodMaterial = function (wood, paintTex, decalTex) {
    const w = TR.WOODS[wood];
    const m = new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: w.metal ? 1.25 : 0.8 });
    m.userData.u = {
      uA: { value: new T.Color(w.a) }, uB: { value: new T.Color(w.b) }, uF: { value: w.f }, uSpin: { value: 0 }, uMetal: { value: w.metal ? 1 : 0 }, uGlow: { value: new T.Color(w.glow || '#000000') }, uSp: { value: new T.Vector4(0, 0, 0, 0) }, uFill: { value: 0 },
      uPaint: { value: paintTex }, uDecal: { value: decalTex },
    };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, m.userData.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>',
        `#include <begin_vertex>
        vP=position; vR=aRough; vG=aGloss; vU=uv.x; vDecal=uv; vAx=normalize(normalMatrix*vec3(1.,0.,0.));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_HEAD)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float tool=(h31(vec3(floor(vP.x*85.),2.,5.))-.5)*vR;
          vec3 wc;
          if(uMetal>.5){ float br=ns(vec3(vP.x*95.,3.,1.))*.55+ns(vec3(vP.x*2.,vP.yz*2.2))*.45; wc=mix(uA,uB,br*(1.-vG*.6)); }
          else wc=woodCol(vP);
          if(uMetal<.5) wc=mix(wc,wc*wc*.9+wc*.12,vG*.45);
          vec4 pt=texture2D(uPaint,vec2(vU,.5)); vec4 dc=texture2D(uDecal,vDecal);
          float fillM=0.;
          if(uSp.x>.5&&uSp.w>0.){
            vec3 rd=vec3(0.,cos(uSp.z),sin(uSp.z)); float along=dot(vP,rd); vec3 q=vP-vec3(uSp.y,0.,0.);
            if(uSp.x<1.5){ /* knot: a branch growing out from the centre */
              float d=length((q-rd*along)*vec3(.8,1.,1.))+(ns(vP*6.)-.5)*.05;
              if(along>0.){ float m=(1.-smoothstep(.13,.2,d))*uSp.w; vec3 kc=mix(uB*.5,uB*.22,.5+.5*sin(d*95.)); kc=mix(kc,uB*.1,1.-smoothstep(.0,.045,d)); wc=mix(wc,kc,m); }
            } else { /* crack along the grain */
              float ang=atan(vP.z,vP.y)-uSp.z; ang=atan(sin(ang),cos(ang)); float off=ang*length(vP.yz)+(ns(vec3(vP.x*5.,1.,2.))-.5)*.2+(ns(vec3(vP.x*19.,4.,2.))-.5)*.06;
              float wd=.034*(1.-smoothstep(.15,.5,abs(q.x)))*uSp.w; float m=wd>.001?1.-smoothstep(wd*.6,wd,abs(off)):0.;
              wc=mix(wc,mix(uB*.07,vec3(1.,.62,.13),uFill),m); fillM=m*uFill;
            }
          }
          wc=mix(wc,pt.rgb*(1.-.05*(1.-vG)),pt.a);
          wc=mix(wc,dc.rgb,dc.a); float cover=max(pt.a,dc.a);
          wc*=1.+tool*(.42-uMetal*.3)-vR*.06;
          diffuseColor.rgb=wc;`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(.62,.95,vR),.13,vG); float bareMetal=max(uMetal,fillM*.45)*(1.-cover); roughnessFactor=mix(roughnessFactor,mix(mix(.3,.5,vR),.1,vG),bareMetal);`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor=bareMetal;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance+=vec3(.42,.23,.03)*fillM*(1.-cover);
          totalEmissiveRadiance+=uGlow*(1.-cover);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal=normalize(normal+vAx*(tool*(.55-uMetal*.3)+uMetal*(1.-cover)*(1.-vG)*(ns(vec3(vP.x*140.,1.,1.))-.5)*.16));`);
    };
    m.customProgramCacheKey = () => 'tr-wood';
    return m;
  };

  /* ---------- stencil artwork, drawn in a unit tile with up = -y ---------- */
  const PATTERN = {
    dots(c) { c.beginPath(); c.arc(0, 0, 0.27, 0, 7); c.fill(); [-0.42, 0.42].forEach((y) => { c.beginPath(); c.arc(0.5, y, 0.07, 0, 7); c.arc(-0.5, y, 0.07, 0, 7); c.fill(); }); },
    waves(c) {
      [-0.24, 0.12].forEach((o) => {
        c.beginPath();
        for (let i = 0; i <= 20; i++) c.lineTo(-0.51 + i * 0.051, o + Math.sin((i / 20) * Math.PI * 2) * 0.13);
        for (let i = 20; i >= 0; i--) c.lineTo(-0.51 + i * 0.051, o + 0.16 + Math.sin((i / 20) * Math.PI * 2) * 0.13);
        c.fill();
      });
    },
    diamonds(c) {
      c.beginPath(); c.moveTo(0, -0.42); c.lineTo(0.36, 0); c.lineTo(0, 0.42); c.lineTo(-0.36, 0); c.closePath();
      c.moveTo(0, -0.2); c.lineTo(-0.17, 0); c.lineTo(0, 0.2); c.lineTo(0.17, 0); c.closePath(); c.fill('evenodd');
      c.fillRect(-0.51, -0.05, 0.1, 0.1); c.fillRect(0.41, -0.05, 0.1, 0.1);
    },
    stars(c) { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.42, a = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); },
    leaves(c) { [-1, 1].forEach((s) => { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(0.02, 0.36); c.quadraticCurveTo(0.06, -0.12, 0.42, -0.36); c.quadraticCurveTo(0.5, 0.16, 0.02, 0.36); c.fill(); c.restore(); }); c.fillRect(-0.51, 0.36, 1.02, 0.07); },
    hearts(c) { c.beginPath(); c.moveTo(0, 0.38); c.bezierCurveTo(-0.62, -0.05, -0.3, -0.5, 0, -0.2); c.bezierCurveTo(0.3, -0.5, 0.62, -0.05, 0, 0.38); c.fill(); },
    key(c) {
      [[-0.51, 0.32, 1.02, 0.11], [-0.51, -0.43, 1.02, 0.11], [-0.36, -0.22, 0.11, 0.54], [-0.36, -0.22, 0.62, 0.11], [0.16, -0.22, 0.11, 0.36], [-0.12, 0.04, 0.38, 0.11]].forEach((r) => c.fillRect(...r));
    },
    chevron(c) { [-0.3, 0.02].forEach((o) => { c.beginPath(); [[-0.51, o + 0.16], [0, o - 0.16], [0.51, o + 0.16], [0.51, o + 0.34], [0, o + 0.02], [-0.51, o + 0.34]].forEach((q) => c.lineTo(q[0], q[1])); c.fill(); }); },
    checks(c) { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) c.fillRect(-0.5 + x * 0.25, -0.44 + y * 0.22, 0.255, 0.225); },
    flowers(c) { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.beginPath(); c.ellipse(Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.17, 0.1, a, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, 0.075, 0, 7); c.fill(); },
    moons(c) { c.beginPath(); c.arc(0, 0, 0.36, 0.62, Math.PI * 2 - 0.62); c.arc(0.17, 0, 0.25, Math.PI * 2 - 1.02, 1.02, true); c.fill(); c.beginPath(); c.arc(0.42, -0.3, 0.05, 0, 7); c.fill(); },
    snow(c) { for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3); c.fillRect(-0.03, -0.42, 0.06, 0.42); [-1, 1].forEach((s) => { c.save(); c.translate(0, -0.24); c.rotate(s * 0.9); c.fillRect(-0.025, -0.16, 0.05, 0.16); c.restore(); }); c.restore(); } },
    paws(c) { c.beginPath(); c.ellipse(0, 0.17, 0.2, 0.16, 0, 0, 7); c.fill(); [[-0.27, -0.03], [-0.1, -0.21], [0.1, -0.21], [0.27, -0.03]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 0.075, 0.11, x, 0, 7); c.fill(); }); },
    rope(c) { [-1, 0, 1].forEach((k) => { c.beginPath(); [[-0.45, 0.26], [0.05, -0.26], [0.35, -0.26], [-0.15, 0.26]].forEach((q) => c.lineTo(q[0] + k * 0.5, q[1])); c.fill(); }); c.fillRect(-0.51, -0.4, 1.02, 0.07); c.fillRect(-0.51, 0.33, 1.02, 0.07); },
    scales(c) { [[-0.5, 0], [0.5, 0], [0, 0.34], [0, -0.34], [-0.5, -0.68], [0.5, -0.68]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y + 0.16, 0.44, Math.PI * 1.05, Math.PI * 1.95); c.arc(x, y + 0.16, 0.3, Math.PI * 1.95, Math.PI * 1.05, true); c.fill(); }); },
  };
  const BAND = (TR.BAND = 0.5); /* stencil height in world units */
  function drawStamp(ctx, S, st, radius) {
    const n = Math.max(3, Math.round((2 * Math.PI * radius * RB) / BAND));
    const h = (BAND / L) * S, w = S / n;
    ctx.fillStyle = TR.PAINTS[st.c].hex;
    ctx.save();
    ctx.beginPath(); ctx.rect(st.u * S - h / 2, 0, h, S); ctx.clip();
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(st.u * S, (i + 0.5) * w);
      ctx.rotate(Math.PI / 2);
      ctx.scale(w, h);
      PATTERN[st.p](ctx);
      ctx.restore();
    }
    ctx.restore();
  }
  TR.stencilIcon = function (id, color) {
    const c = document.createElement('canvas'); c.width = 132; c.height = 66;
    const g = c.getContext('2d'); g.fillStyle = color || '#2a1e17';
    [0, 1].forEach((i) => { g.save(); g.beginPath(); g.rect(0, 5, 132, 56); g.clip(); g.translate(33 + i * 66, 33); g.scale(66, 56); PATTERN[id](g); g.restore(); });
    return c.toDataURL();
  };

  /* ---------- the workpiece ---------- */
  class Piece {
    constructor(wood, seg, decalSize) {
      this.wood = wood; this.seg = seg || 56; this.ds = decalSize || 1024;
      this.r = new Float32Array(N).fill(1);
      this.rough = new Float32Array(N).fill(0.75);
      this.gloss = new Float32Array(N);
      this.pc = new Array(N).fill(null).map(() => [0, 0, 0]);
      this.pa = new Float32Array(N);
      this.stamps = [];
      this.pdata = new Uint8Array(N * 4);
      this.ptex = new T.DataTexture(this.pdata, N, 1, T.RGBAFormat);
      this.ptex.colorSpace = T.SRGBColorSpace;
      this.ptex.minFilter = this.ptex.magFilter = T.LinearFilter;
      this.dcan = document.createElement('canvas');
      this.dcan.width = this.dcan.height = 4;
      this.dtex = new T.CanvasTexture(this.dcan);
      this.dtex.colorSpace = T.SRGBColorSpace; this.dtex.wrapT = T.RepeatWrapping;
      this.material = TR.woodMaterial(wood, this.ptex, this.dtex);
      this.build();
      this.mesh = new T.Mesh(this.geo, this.material);
      this.mesh.castShadow = this.mesh.receiveShadow = true;
      this.mesh.frustumCulled = false;
      this.refresh(); this.refreshPaint();
    }
    build() {
      /* rows: centre + rim at each end give crisp caps */
      const S = this.seg + 1, R = N + 4, idx = [];
      this.pos = new Float32Array(R * S * 3); this.nor = new Float32Array(R * S * 3);
      this.ar = new Float32Array(R * S); this.ag = new Float32Array(R * S);
      const uv = new Float32Array(R * S * 2);
      for (let j = 0; j < R; j++) for (let k = 0; k < S; k++) {
        const q = j * S + k;
        uv[q * 2] = clamp((j - 2) / (N - 1), 0.001, 0.999); uv[q * 2 + 1] = k / this.seg;
        if (j < R - 1 && k < S - 1 && j !== 1 && j !== R - 3) idx.push(q, q + 1, q + S, q + 1, q + S + 1, q + S);
      }
      this.cs = []; for (let k = 0; k < S; k++) { const a = (k / this.seg) * Math.PI * 2; this.cs.push([Math.cos(a), Math.sin(a)]); }
      const g = (this.geo = new T.BufferGeometry());
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(this.nor, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.setAttribute('aRough', new T.BufferAttribute(this.ar, 1));
      g.setAttribute('aGloss', new T.BufferAttribute(this.ag, 1));
      g.setIndex(idx);
    }
    refresh() {
      const S = this.seg + 1, dx = L / (N - 1);
      for (let j = 0; j < N + 4; j++) {
        const i = clamp(j - 2, 0, N - 1), cap = j < 2 ? -1 : j > N + 1 ? 1 : 0;
        const x = -L / 2 + i * dx, r = j === 0 || j === N + 3 ? 0 : this.r[i] * RB;
        let nx, nr;
        if (cap) { nx = cap; nr = 0; } else {
          const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), s = ((this.r[b] - this.r[a]) * RB) / ((b - a) * dx), l = Math.hypot(s, 1);
          nx = -s / l; nr = 1 / l;
        }
        for (let k = 0; k < S; k++) {
          const q = j * S + k, c = this.cs[k];
          this.pos[q * 3] = x; this.pos[q * 3 + 1] = r * c[0]; this.pos[q * 3 + 2] = r * c[1];
          this.nor[q * 3] = nx; this.nor[q * 3 + 1] = nr * c[0]; this.nor[q * 3 + 2] = nr * c[1];
          this.ar[q] = this.rough[i]; this.ag[q] = this.gloss[i];
        }
      }
      ['position', 'normal', 'aRough', 'aGloss'].forEach((k) => (this.geo.attributes[k].needsUpdate = true));
    }
    refreshPaint() {
      const d = this.pdata;
      for (let i = 0; i < N; i++) {
        let c = this.pc[i];
        if (this.pa[i] === 0) { /* borrow a neighbour's colour so edges do not darken */
          if (i > 0 && this.pa[i - 1] > 0) c = this.pc[i - 1]; else if (i < N - 1 && this.pa[i + 1] > 0) c = this.pc[i + 1];
        }
        d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = Math.round(this.pa[i] * 255);
      }
      this.ptex.needsUpdate = true;
    }
    refreshDecals() {
      if (this.stamps.length && this.dcan.width !== this.ds) {
        this.dcan.width = this.dcan.height = this.ds;
        this.dtex.dispose();
      }
      const S = this.dcan.width, g = this.dcan.getContext('2d');
      g.clearRect(0, 0, S, S);
      this.stamps.forEach((s) => drawStamp(g, S, s, this.r[clamp(Math.round(s.u * (N - 1)), 0, N - 1)]));
      this.dtex.needsUpdate = true;
    }
    /* show a knot or crack in the surface */
    mark(sp, amount) {
      this.sp = sp ? { t: sp.t, i: sp.i, a: sp.a, fill: !!sp.fill } : null; const u = this.material.userData.u;
      u.uSp.value.set(!sp ? 0 : sp.t === 'knot' ? 1 : sp.t === 'crack' ? 2 : 0, sp ? (sp.i / (N - 1) - 0.5) * L : 0, sp ? sp.a : 0, amount === undefined ? 1 : amount); u.uFill.value = sp && sp.fill ? 1 : 0;
    }
    dispose() { this.geo.dispose(); this.material.dispose(); this.ptex.dispose(); this.dtex.dispose(); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
    /* length missing from the base end, after a cut-off */
    low() { let i = 0; while (i < N - 1 && this.r[i] < 0.03) i++; return (i / (N - 1)) * L; }
    left() { let n = 0; for (let i = 0; i < N; i++) if (this.r[i] > 0.03) n++; return n / N; }
    /* compact form for the save file */
    pack() {
      const hex = [];
      let run = null;
      for (let i = 0; i < N; i++) {
        const key = this.pa[i] < 0.02 ? '' : this.pc[i].map((v) => Math.round(v)).join(',') + ',' + this.pa[i].toFixed(2);
        if (run && run[0] === key) run[1]++; else hex.push((run = [key, 1]));
      }
      const av = (a) => Math.round((a.reduce((x, y) => x + y, 0) / N) * 100) / 100;
      return { sp: this.sp || undefined, wood: this.wood, r: Array.from(this.r, (v) => Math.round(v * 500)), p: hex, st: this.stamps.map((s) => ({ p: s.p, c: s.c, u: +s.u.toFixed(3) })), ro: av(this.rough), gl: av(this.gloss) };
    }
    static unpack(o, seg, ds) {
      const p = new Piece(o.wood, seg, ds);
      o.r.forEach((v, i) => (p.r[i] = v / 500));
      p.rough.fill(o.ro); p.gloss.fill(o.gl);
      let i = 0;
      o.p.forEach(([k, n]) => { const v = k ? k.split(',').map(Number) : null; for (let j = 0; j < n && i < N; j++, i++) if (v) { p.pc[i] = v.slice(0, 3); p.pa[i] = v[3]; } });
      p.stamps = o.st; if (o.sp) p.mark(o.sp);
      p.refresh(); p.refreshPaint(); p.refreshDecals();
      return p;
    }
    /* the ideal result for an order */
    static target(o, seg, ds) {
      const p = new Piece(o.wood, seg, ds);
      p.r.set(TR.profile(o.shape)); p.rough.fill(0); p.gloss.fill(0.8);
      for (let i = 0; i < N; i++) { const c = TR.bandAt(o.bands, i / (N - 1)); if (c) { p.pc[i] = TR.rgb(c); p.pa[i] = 1; } }
      p.stamps = o.stencils.slice();
      p.refresh(); p.refreshPaint(); p.refreshDecals();
      return p;
    }
  }
  TR.Piece = Piece;
  TR.rgb = (id) => { const n = parseInt(TR.PAINTS[id].hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

  /* ---------- thumbnails ---------- */
  let th = null;
  TR.thumb = function (piece) {
    if (!th) {
      const r = new T.WebGLRenderer({ alpha: true, antialias: true });
      r.setSize(240, 400, false); r.setClearColor(0, 0);
      const s = new T.Scene(), c = new T.PerspectiveCamera(24, 0.6, 1, 40);
      s.environment = TR.makeEnv(r, true);
      s.add(new T.HemisphereLight("#ffffff", "#a08a70", 0.7));
      const d = new T.DirectionalLight('#fff4e0', 2.1); d.position.set(-3, 4, 6); s.add(d);
      c.position.set(0, 1.6, 11.6); c.lookAt(0, 0, 0);
      th = { r, s, c };
    }
    const m = piece.mesh, par = m.parent, q = m.quaternion.clone(), p = m.position.clone(), sc = m.scale.clone();
    th.s.add(m); m.position.set(0, 0, 0); m.scale.setScalar(1); m.rotation.set(0, 0, Math.PI / 2);
    th.r.render(th.s, th.c);
    const url = th.r.domElement.toDataURL();
    th.s.remove(m); m.quaternion.copy(q); m.position.copy(p); m.scale.copy(sc);
    if (par) par.add(m);
    return url;
  };
  /* square picture of any model, framed to fit */
  TR.objThumb = function (g, turn) {
    if (!th) { const p = new Piece('pine', 12, 4); TR.thumb(p); p.dispose(); }
    const h = new T.Group(); g.rotation.set(turn[0], turn[1], turn[2]); h.add(g); h.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(h), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), k = 4.1 / Math.max(s.x, s.y, 0.01);
    h.scale.setScalar(k); h.position.set(-c.x * k, -c.y * k, -c.z * k); th.s.add(h);
    th.r.setSize(260, 260, false); th.c.aspect = 1; th.c.updateProjectionMatrix(); th.r.render(th.s, th.c);
    const url = th.r.domElement.toDataURL(); th.s.remove(h);
    th.r.setSize(240, 400, false); th.c.aspect = 0.6; th.c.updateProjectionMatrix();
    return url;
  };
  const thumbs = new Map();
  TR.orderThumb = function (o) {
    const k = 'o' + o.id;
    if (!thumbs.has(k)) { const p = Piece.target(o, 40, 512); thumbs.set(k, TR.thumb(p)); p.dispose(); }
    return thumbs.get(k);
  };
  TR.shapeThumb = function (shape, wood) {
    const k = 's' + shape + wood;
    if (!thumbs.has(k)) { const p = Piece.target({ wood, shape, bands: [], stencils: [] }, 40); thumbs.set(k, TR.thumb(p)); p.dispose(); }
    return thumbs.get(k);
  };
  TR.stockThumb = function (it) {
    const k = 'k' + it.id;
    if (!thumbs.has(k)) { const p = Piece.unpack(it.piece, 40, 512); thumbs.set(k, TR.thumb(p)); p.dispose(); }
    return thumbs.get(k);
  };
  TR.blankThumb = function (wood) {
    const k = 'b' + wood;
    if (!thumbs.has(k)) { const p = new Piece(wood, 40); p.rough.fill(0); p.refresh(); thumbs.set(k, TR.thumb(p)); p.dispose(); }
    return thumbs.get(k);
  };
  TR.clearThumbs = () => thumbs.clear();

  /* ---------- people ---------- */
  class Person {
    constructor(k) {
      this.k = k; this.t = rnd(0, 9); this.path = []; this.speed = 1.9; this.cheer = 0; this.stepT = 0;
      const g = (this.group = new T.Group()), sk = k.skin;
      const body = (this.body = new T.Group()); g.add(body);
      this.legL = this.limb(body, 0.082, 0.84, k.legs, -0.1 * k.w, 0.9, 0);
      this.legR = this.limb(body, 0.082, 0.84, k.legs, 0.1 * k.w, 0.9, 0);
      [this.legL, this.legR].forEach((l) => { const s = TR.add(l, new T.CapsuleGeometry(0.052, 0.15, 4, 12), mat('#2c211b', 0.5), 0, -0.85, 0.055); s.rotation.x = Math.PI / 2; });
      const pr = [[0, 0.8], [0.15, 0.81], [0.175, 0.9], [0.168, 1.02], [0.185, 1.16], [0.205, 1.28], [0.19, 1.37], [0.12, 1.435], [0.066, 1.46], [0.062, 1.475]].map(([r, y]) => new T.Vector2(r, y));
      const torso = TR.add(body, new T.LatheGeometry(new T.SplineCurve(pr).getPoints(36), 28), TR.surface(k.top, 'cloth'), 0, 0, 0);
      torso.scale.set(k.w * 1.06, 1, 0.66 * Math.sqrt(k.w));
      const col = TR.add(body, new T.TorusGeometry(0.068, 0.013, 8, 24), TR.surface(k.top, 'cloth'), 0, 1.452, 0); col.rotation.x = Math.PI / 2 - 0.12; col.scale.set(1.05, 0.86, 1);
      for (let i = 0; i < 4; i++) TR.ball(body, 0.008, '#e9e4d8', 0, 1.02 + i * 0.1, 0.112 * Math.sqrt(k.w) + i * 0.008, 0.4);
      this.armL = this.limb(body, 0.056, 0.36, k.top, -0.222 * k.w, 1.36, 0);
      this.armR = this.limb(body, 0.056, 0.36, k.top, 0.222 * k.w, 1.36, 0);
      [this.armL, this.armR].forEach((a) => {
        TR.add(a, new T.CylinderGeometry(0.042, 0.03, 0.28, 16), mat(sk, 0.62), 0, -0.45, 0.005);
        const h = TR.ball(a, 0.048, sk, 0, -0.64, 0.012, 0.62); h.scale.set(0.62, 1.15, 0.95);
        for (let i = 0; i < 4; i++) { const f = TR.add(a, new T.CapsuleGeometry(0.009, 0.045, 3, 6), mat(sk, 0.62), 0, -0.71 + Math.abs(i - 1.5) * 0.005, -0.017 + i * 0.019); f.rotation.x = 0.1 - i * 0.05; }
        const th = TR.add(a, new T.CapsuleGeometry(0.01, 0.035, 3, 6), mat(sk, 0.62), 0, -0.655, 0.058); th.rotation.x = -0.5;
      });
      const h = (this.head = new T.Group()); h.position.set(0, 1.5, 0.012); h.scale.set(0.6, 0.71, 0.66); body.add(h);
      TR.cyl(h, 0.095, 0.11, 0.24, sk, 0, 0, -0.02, 0.62);
      const hg = new T.SphereGeometry(0.235, 36, 28), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) { /* one smooth skull: narrow jaw, forward chin */
        const y = hp.getY(i) / 0.235, d = Math.max(0, -y), z = hp.getZ(i);
        hp.setX(i, hp.getX(i) * (1 - 0.3 * d * d)); hp.setY(i, y * 0.235 * (y < 0 ? 1.12 : 1.06)); hp.setZ(i, z * (z > 0 ? 0.93 : 1) + 0.045 * d * d);
      }
      hg.computeVertexNormals(); TR.add(h, hg, mat(sk, 0.62), 0, 0.27, 0);
      const nose = TR.add(h, new T.ConeGeometry(0.038, 0.105, 14), mat(sk, 0.62), 0, 0.262, 0.238); nose.rotation.x = -0.16;
      TR.ball(h, 0.029, sk, 0, 0.215, 0.25, 0.62); [-1, 1].forEach((s) => TR.ball(h, 0.018, sk, s * 0.024, 0.213, 0.238, 0.62));
      [-1, 1].forEach((s) => { TR.ball(h, 0.05, sk, s * 0.23, 0.255, -0.01, 0.62).scale.set(0.45, 1.15, 0.8); });
      this.eyes = [-1, 1].map((s) => {
        const e = new T.Group(); e.position.set(s * 0.085, 0.302, 0.196); h.add(e);
        TR.ball(e, 0.031, '#f1eee8', 0, 0, 0, 0.25).scale.set(1.15, 0.72, 0.8);
        TR.ball(e, 0.0165, k.iris || '#4b3423', 0, 0, 0.0165, 0.2).scale.z = 0.6; TR.ball(e, 0.0085, '#0b0908', 0, 0, 0.0245, 0.1).scale.z = 0.5;
        const lid = TR.add(h, new T.SphereGeometry(0.037, 16, 8, 0, 7, 0, 1.2), mat(sk, 0.62), s * 0.085, 0.302, 0.192); lid.rotation.x = 0.12; lid.scale.set(1.12, 0.82, 0.95);
        return e;
      });
      this.brows = [-1, 1].map((s) => { const b = TR.add(h, new T.CapsuleGeometry(0.0085, 0.062, 3, 8), mat(k.style === 'bald' ? '#5a4030' : k.hair, 0.95), s * 0.088, 0.356, 0.21); const g2 = new T.Group(); h.add(g2); g2.position.copy(b.position); b.position.set(0, 0, 0); b.rotation.z = Math.PI / 2; b.rotation.y = -s * 0.3; g2.add(b); return g2; });
      const lip = '#' + new T.Color(sk).lerp(new T.Color('#8e2f2c'), 0.5).getHexString(), mm = mat(lip, 0.5), arc = new T.TorusGeometry(0.052, 0.0105, 8, 18, Math.PI); arc.scale(1, 0.55, 1);
      this.mouths = {
        happy: TR.add(h, arc, mm, 0, 0.152, 0.213, true), sad: TR.add(h, arc, mm, 0, 0.118, 0.21, true),
        flat: TR.add(h, new T.CapsuleGeometry(0.012, 0.07, 4, 8), mm, 0, 0.135, 0.213, true),
      };
      this.mouths.happy.rotation.z = Math.PI; this.mouths.flat.rotation.z = Math.PI / 2;
      this.hair(h, k);
      if (k.glasses) [-1, 1].forEach((s) => { TR.add(h, new T.TorusGeometry(0.063, 0.01, 8, 20), mat('#2b2b30', 0.4), s * 0.09, 0.3, 0.238, true); });
      g.scale.setScalar(k.h);
      Object.values(this.mouths).forEach((m) => (m.userData.keep = true));
      [body, h, this.legL, this.legR, this.armL, this.armR].forEach((q) => TR.merge(q));
      this.mood('flat');
    }
    limb(p, r, len, c, x, y, z) {
      const g = new T.Group(); g.position.set(x, y, z); p.add(g);
      TR.add(g, new T.CapsuleGeometry(r, len - r, 6, 16), TR.surface(c, 'cloth'), 0, -len / 2, 0);
      return g;
    }
    hair(h, k) {
      const c = k.hair, cap = (s, th) => { const m = TR.add(h, new T.SphereGeometry(0.252 * (s || 1), 24, 14, 0, 7, 0, th || 1.5), mat(c, 0.9), 0, 0.285, -0.018); m.rotation.x = -0.32; return m; };
      if (k.style === 'short') cap();
      if (k.style === 'bun') { cap(); TR.ball(h, 0.11, c, 0, 0.56, -0.1, 0.9); }
      if (k.style === 'long') { cap(1.03); const b = TR.add(h, new T.CapsuleGeometry(0.17, 0.26, 6, 16), mat(c, 0.9), 0, 0.12, -0.13); b.scale.set(1.3, 1, 0.6); }
      if (k.style === 'curly') { for (let i = 0; i < 15; i++) { const a = i * 2.4, y = 0.33 + (i / 15) * 0.2, r = Math.sqrt(Math.max(0, 0.064 - Math.pow(y - 0.28, 2))); TR.ball(h, 0.092, c, Math.cos(a) * r, y, Math.sin(a) * r - 0.045, 0.95); } }
      if (k.style === 'cap' || k.style === 'beanie') {
        cap(0.99); const t = k.top === '#2b6cb0' ? '#e8a21c' : '#2b6cb0';
        const m = TR.add(h, new T.SphereGeometry(0.268, 24, 12, 0, 7, 0, 1.35), mat(t, 0.85), 0, 0.31, -0.01); m.rotation.x = -0.12;
        if (k.style === 'cap') { const b = TR.cyl(h, 0.17, 0.17, 0.022, t, 0, 0.385, 0.2, 0.85); b.scale.z = 0.95; } else { TR.ball(h, 0.06, '#f6f3ea', 0, 0.59, -0.03, 0.95); }
      }
    }
    mood(m) {
      this.m = m;
      Object.keys(this.mouths).forEach((k) => (this.mouths[k].visible = k === m));
      const b = m === 'sad' ? 0.32 : m === 'happy' ? -0.12 : 0;
      this.brows[0].rotation.z = b; this.brows[1].rotation.z = -b;
    }
    walk(pts, done) { this.path = pts.slice(); this.done = done || null; }
    update(dt) {
      this.t += dt;
      const g = this.group, t = this.t;
      let sw = 0, wantY = this.faceY || 0;
      if (this.path.length) {
        const [tx, tz] = this.path[0], dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz), st = this.speed * dt;
        if (d <= st) {
          g.position.x = tx; g.position.z = tz; this.path.shift();
          if (!this.path.length && this.done) { const f = this.done; this.done = null; f(); }
        } else {
          g.position.x += (dx / d) * st; g.position.z += (dz / d) * st; wantY = Math.atan2(dx, dz);
          sw = Math.sin(t * 9.5);
          this.stepT += dt; if (this.stepT > 0.33) { this.stepT = 0; if (this.loud) TR.audio.play('step'); }
        }
      }
      let da = wantY - g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da));
      g.rotation.y += da * Math.min(1, dt * 9);
      this.legL.rotation.x = sw * 0.6; this.legR.rotation.x = -sw * 0.6;
      this.body.position.y = Math.abs(sw) * 0.035 + (sw ? 0 : Math.sin(t * 2) * 0.006);
      if (this.cheer > 0) {
        this.cheer -= dt; this.body.position.y = Math.abs(Math.sin(t * 9)) * 0.12;
        this.armL.rotation.set(0, 0, -2.6 + Math.sin(t * 14) * 0.2); this.armR.rotation.set(0, 0, 2.6 - Math.sin(t * 14) * 0.2);
      } else {
        const up = this.raise ? -2.9 : 0;
        this.armL.rotation.set(-sw * 0.5, 0, -0.12);
        this.armR.rotation.x += ((up || sw * 0.5) - this.armR.rotation.x) * Math.min(1, dt * 12);
        this.armR.rotation.z = 0.12;
      }
      this.head.rotation.set(Math.sin(t * 0.9) * 0.035, Math.sin(t * 0.55) * 0.12, Math.sin(t * 0.7) * 0.03);
      const bl = t % 3.7 < 0.12 ? 0.08 : 1; this.eyes.forEach((e) => (e.scale.y = bl));
    }
    dispose() { this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (this.group.parent) this.group.parent.remove(this.group); }
  }
  TR.Person = Person;
})();
