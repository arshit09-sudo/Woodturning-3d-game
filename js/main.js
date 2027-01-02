/* Turner's Row: game flow, camera, input and interface */
(function () {
  'use strict';
  const TR = window.TR, T = window.THREE, $ = (id) => document.getElementById(id), { rnd, pick, clamp, shuffle } = TR.util;
  const Shop = TR.Shop, Hall = TR.Hall, C = TR.Craft, A = TR.audio;
  const el = { hud: $('hud'), ref: $('ref'), hint: $('hint'), card: $('card'), dock: $('dock'), pal: $('pal'), title: $('title'), talk: $('talk'), coach: $('coach'), modal: $('modal'), toast: $('toast'), fade: $('fade'), view: $('view') };
  const svg = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    coin: svg('<circle cx="12" cy="12" r="10" fill="#f4bf1d" stroke="#8f6a00" stroke-width="2"/><path d="M12 7v10M9 9.5h4.5a1.7 1.7 0 010 3.4H10.5a1.7 1.7 0 000 3.4H15" transform="translate(0 -1)" fill="none" stroke="#6b4f00" stroke-width="1.8" stroke-linecap="round"/>'),
    fire: svg('<path d="M12.500 2c.6 3.600 5.500 5.600 5.500 11a6 6 0 01-12 0c0-2.600 1.400-4.200 2.600-5.600.3 1.600 1 2.500 1.900 2.900C10.300 7.200 10.800 4.300 12.500 2z" fill="#ee6a1f" stroke="#8a2f08" stroke-width="1.400" stroke-linejoin="round"/><path d="M12.200 12c.3 1.500 2.100 2.200 2.100 4.100a2.300 2.300 0 01-4.600 0c0-1.700 1.700-2.400 2.500-4.100z" fill="#ffd34d"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
    star: svg('<path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.400-6.700-5-4.600 6.700-.8z" fill="#f4bf1d" stroke="#8f6a00" stroke-width="1.500" stroke-linejoin="round"/>'),
    gear: svg('<path d="M4 7h9m5 0h2M4 17h2m5 0h9" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><circle cx="15.500" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="8.500" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/>'),
    check: svg('<path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  };
  const money = (n) => I.coin + '<span>' + n + '</span>';
  let au = null, mode = 'title', order = null, result = null, renderer, cam, clockT = 0;
  const S = () => TR.state;
  TR.speed = 1; /* multiplies waiting times; tests set it low */
  const wait = (ms) => new Promise((r) => setTimeout(r, ms * TR.speed));

  /* ---------- camera ---------- */
  const VIEW = { pos: new T.Vector3(), look: new T.Vector3() }, cur = { pos: new T.Vector3(), look: new T.Vector3() };
  let snapCam = true;
  function place() {
    const w = innerWidth, h = innerHeight, small = w <= 760; if (!w || !h) return; /* a hidden or still-loading frame on a game site */
    cam.aspect = w / h;
    let ox = 0, oy = 0; const tan = Math.tan(((cam.fov = 38) * Math.PI) / 360);
    const cr = el.card.hidden ? null : el.card.getBoundingClientRect();
    if (cr) { if (small) oy = (h - cr.top) / 2; else ox = (w - cr.left) / 2; }
    if (mode === 'craft') {
      const dk = el.dock.hidden ? 0 : h - el.dock.getBoundingClientRect().top, top = 58, side = el.dock.hidden || el.pal.hidden ? 0 : w - el.pal.getBoundingClientRect().left; oy = (dk - top) / 2; ox = side / 2;
      if (side) { const p = small ? 7 : 9, step = 44 + (small ? 8 : 9), rows = Math.ceil(el.pal.children.length / (small ? 1 : 2)), fit = (h - dk - 78 - p) / step; /* a half-shown colour says there are more below */
        el.pal.style.height = Math.round(rows <= fit ? rows * step + p * 2 - (step - 44) : (Math.floor(fit - 0.5) + 0.5) * step + p) + 'px'; }
      const free = Math.max(0.25, (h - dk - top) / h), d = Math.max((small ? 2.75 : 3.7) / (tan * cam.aspect * (1 - side / w)), 1.95 / (tan * free));
      C.floor = 0.24 - (d - 0.45) * tan * free; /* the height of the panel's edge, where the spray can stands */
      VIEW.pos.set(0, 0.34 - 0.1, d); VIEW.look.set(0, -0.1, 0);
    } else if (mode === 'hall') {
      const fw = Math.max(0.35, (w - ox * 2) / w), fh = Math.max(0.35, (h - oy * 2) / h), d = Math.max(3.3 / (tan * cam.aspect * fw), 2.3 / (tan * fh));
      VIEW.pos.set(0, 2.5, -2.8 + d); VIEW.look.set(0, 1.55, -3);
    } else if (mode === 'show') {
      const fw = Math.max(0.35, (w - ox * 2) / w), fh = Math.max(0.35, (h - oy * 2) / h), d = Math.max(1.05 / (tan * cam.aspect * fw), 0.88 / (tan * fh));
      VIEW.pos.set(0.3, 1.75, 0.1 + d); VIEW.look.set(0.18, 1.5, 0);
    } else {
      const fh = Math.max(0.4, (h - oy * 2) / h), fw = Math.max(0.4, (w - ox * 2) / w), d = Math.max((small && !cr && mode !== 'title' ? 1.35 : 1.75) / (tan * cam.aspect * fw), 1.15 / (tan * fh));
      const title = mode === 'title'; if (title) { ox = small ? 0 : -w * 0.2; oy = small ? h * 0.18 : 0; }
      VIEW.pos.set(0.15, 1.9, d - 0.6); VIEW.look.set(-0.72, 1.5, -2.6);
    }
    cam.setViewOffset(w, h, Math.round(ox), Math.round(oy), w, h); cam.updateProjectionMatrix();
  }
  function setMode(m) { mode = m; uncoach(); snapCam = true; place(); }
  /* sharpness starts lower on phones, and drops a step whenever the game cannot keep up */
  const SHARP = [2, 1.5, 1.2, 1, 0.8]; let level = TR.touch ? 1 : 0, slow = 0, seen = 0, ticks = 0, lastSc = null;
  function pace(ms) {
    if (document.hidden || !innerWidth || ms > 250) { slow = seen = 0; return; } /* a pause, not a slow frame */
    slow += ms; if (++seen < 50) return; const avg = slow / seen; slow = seen = 0;
    if (avg > 23 && level < SHARP.length - 1) { level++; resize(); }
  }
  function resize() { if (!innerWidth || !innerHeight) return; snapCam = true; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SHARP[level])); renderer.setSize(innerWidth, innerHeight, false); place(); }
  async function fadeTo(fn) { el.fade.classList.add('on'); await wait(280); fn(); await wait(60); el.fade.classList.remove('on'); }

  /* ---------- small interface helpers ---------- */
  const ACT = {};
  let toastT = 0;
  function toast(m, ms) { el.toast.textContent = m; el.toast.classList.add('on'); document.body.classList.add('toasting'); clearTimeout(toastT); toastT = setTimeout(() => { el.toast.classList.remove('on'); document.body.classList.remove('toasting'); }, ms || 2400); }
  function hint(m) { el.hint.hidden = !m; el.hint.textContent = m || ''; }
  /* the text scrolls, the buttons stay pinned, so no window size can hide the way out */
  const cardHtml = (html, foot) => `<div class="cbody">${html}</div>${foot ? `<div class="cfoot">${foot}</div>` : ''}`;
  function card(html, foot) { uncoach(); el.card.hidden = true; el.talk.hidden = true; void el.card.offsetWidth; el.card.innerHTML = cardHtml(html, foot); el.card.hidden = false; place(); }
  function hideCard() { uncoach(); el.card.hidden = true; el.talk.hidden = true; place(); }
  /* one small tip at a time, the first time something matters */
  const TIPS = {
    offer: ['Your first customer. Look at the shape, the material and the price, then choose Accept or Decline.', '#card .tri'],
    haggle: ['You can ask for a better price once per customer. They may agree, refuse, or walk out.', '[data-a=haggle]'],
    low: ['This offer is low. You can decline and see what the next person wants.', '#card .price'],
    last: ['This is the last customer in line, so you cannot decline. Take the order or restart the line.', '#card .tri'],
    supplies: ['You have some money saved. Open Supplies at any time for better tools, paints and stencils.', '#hud [data-a=supplies]'],
    auction: ['The auction house is always open. Sell pieces you kept, or bid on materials.', '#hud [data-a=hall]'],
    rush: ['This customer is in a rush. Finish before the timer ends to earn 40% more for your work.', '#card .price'],
    vip: ['Collectors pay well, but only pay in full for a score of 80 or more.', '#card .price'],
    metal: ['Metal cuts more slowly than wood. Carbide tips from Supplies speed it up.', '#card .spec'],
    rad: ['Radioactive metal fills your badge while you work. Finish before it reaches 100%.', '#card .spec'],
    tools: ['Try the other chisels. The narrow flat one makes straight steps, and the pointed one reaches fine detail.', '#dock .opts'],
    cut: ['Be careful near the middle. If you cut right through, the short end falls off.', '#dock .meter'],
    enough: ['The first mark on the bar is good enough: full price, so you can move on. Or take your time. 90 builds a streak and 97 earns a masterpiece bonus.', '.meter'],
    remover: ['Sprayed the wrong place? Paint remover takes it off again.', '[data-a=thinner]'],
    score: ['Your score sets the pay. A higher score also earns tips and a better reputation.', '#card .big'],
    streak: ['That is a perfect streak. Keep scoring 90 or more and each order pays 10% extra, up to 50%.', '#hud .streak'],
    keep: ['Proud of this one? You can keep a piece and sell it at auction instead.', '[data-a=keep]'],
    lines: ['Line finished. The next line has richer customers.', '[data-a=nextline]'],
    studio: ['You can also make a piece of your own design here, then sell it at auction.', '[data-a=studio]'],
    hall: ['Sell from your stock, or bid on a lot. Pieces in the style that is in demand sell for more.', '#card h2'],
    pitch: ['You can talk the piece up once per sale. It may raise the bids, or bore the room.', '[data-a=pitch]'],
    bid: ['Press Bid to lead. If nobody beats you after two calls, the lot is yours.', '[data-a=bid]'],
  };
  let marked = null;
  function uncoach() { el.coach.hidden = true; if (marked) marked.classList.remove('mark'); marked = null; }
  function coach(...ids) {
    uncoach(); if (!TR.settings.tips || !el.modal.hidden) return;
    const id = ids.find((k) => k && !S().seen[k]); if (!id) return;
    const a = document.querySelector(TIPS[id][1]); if (!a) return;
    S().seen[id] = 1; TR.save();
    el.coach.innerHTML = `<p>${TIPS[id][0]}</p><button class="btn go" data-a="gotit">Got it</button>`; el.coach.hidden = false; marked = a; a.classList.add('mark');
    const box = a.closest('#card, #dock'), r = (box || a).getBoundingClientRect(), q = a.getBoundingClientRect(), w = el.coach.offsetWidth, h = el.coach.offsetHeight; let x, y;
    if (box && box.id === 'card' && r.left > w + 24) { x = r.left - w - 14; y = q.top + q.height / 2 - h / 2; } else if (box) { x = q.left; y = r.top - h - 12; } else { x = q.left; y = r.bottom + 12; }
    const nav = el.hud.querySelector('.go2'), top = Math.max(56, a.closest('#hud') || !nav || !nav.children.length ? 0 : nav.getBoundingClientRect().bottom);
    el.coach.style.left = clamp(x, 10, innerWidth - w - 10) + 'px'; el.coach.style.top = clamp(y, top + 10, Math.max(top + 10, innerHeight - h - 10)) + 'px';
  }
  ACT.gotit = uncoach;
  ACT.hide = () => { if (mode !== 'shop' || !order) return; hideCard(); el.talk.textContent = 'Talk to ' + order.name; el.talk.hidden = false; };
  ACT.talk = () => { if (mode === 'shop' && order) offer(); };
  let lastFocus = null;
  function modal(title, html, o) {
    uncoach();
    o = o || {}; if (el.modal.hidden) lastFocus = document.activeElement;
    const sc = o.keep ? (el.modal.querySelector('.body') || {}).scrollTop : 0;
    el.modal.innerHTML = `<div class="sheet" style="--w:${o.w || 780}px"><header><h2>${title}</h2>${o.side || ''}</header>${o.tabs || ''}<div class="body">${html}</div></div>`;
    if (o.keep) { el.modal.firstChild.style.animation = 'none'; el.modal.querySelector('.body').scrollTop = sc; }
    el.modal.hidden = false; C.ptr && (C.ptr.down = false);
    const f = el.modal.querySelector('button:not(:disabled), input'); if (f && !o.keep) f.focus({ preventScroll: true });
  }
  function closeModal() { el.modal.hidden = true; el.modal.innerHTML = ''; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    A.start(); if (!b.dataset.q) A.play('click');
    const f = ACT[b.dataset.a]; if (f) f(b.dataset.v, b);
    if (e.detail > 0 && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
  });

  function hud() {
    const s = S(); el.hud.hidden = mode === 'title'; el.hud.className = mode === 'craft' ? 'atlathe' : '';
    const pips = s.phase === 'day' && s.line ? `<span class="pips" aria-label="Customer ${Math.min(s.idx + 1, s.line.length)} of ${s.line.length}">${s.line.map((o, i) => `<i class="${i < s.idx ? (o.served ? 'done' : 'no') : i === s.idx ? 'now' : ''}"></i>`).join('')}</span>` : '';
    el.hud.innerHTML = `<div><span class="chip">Day ${s.day}, line ${s.lineNo}${pips}${pips ? `<span class="cnt">${Math.min(s.idx + 1, s.line.length)}/${s.line.length}</span>` : ''}</span><span class="go2">${mode === 'shop' && s.phase === 'day' ? '<button class="chip wide" data-a="hall">Auction</button>' : ''}${['shop', 'craft'].includes(mode) || (mode === 'hall' && !au) ? '<button class="chip wide" data-a="supplies">Supplies</button>' : ''}${s.streak ? `<span class="chip streak" title="Scores of 90 or more in a row" aria-label="Perfect streak ${s.streak}">${I.fire}${s.streak}</span>` : ''}</span></div><div><span class="chip" title="Money" id="cash">${money(s.money)}</span><span class="chip" title="Reputation">${I.star}<span>${s.rep.toFixed(1)}</span></span><button class="chip" data-a="settings" aria-label="Settings">${I.gear}</button></div>`;
  }
  const swatch = (c) => `<span class="sw" style="background:${TR.PAINTS[c].hex}"></span>`;

  /* ---------- the line of customers ---------- */
  function openDay(instant) {
    const s = S(); order = null; result = null; Shop.dusk(s.lineNo >= TR.LINES); Shop.unshow(); Shop.refreshDecor(); hideCard();
    setMode('shop'); hud(); Shop.setQueue(s.line.slice(s.idx).map((o) => o.look), instant); A.play('bell'); TR.save();
    setTimeout(() => offer(), (instant ? 500 : 1500) * TR.speed);
  }
  const isLast = () => S().idx === S().line.length - 1;
  function offer(line) {
    if (mode !== 'shop' || S().phase !== 'day' || !S().line || !S().line[S().idx]) return;
    const s = S(), o = (order = s.line[s.idx]), last = isLast(), k = o.k || 1, w = TR.WOODS[o.wood], pay = TR.pay(o);
    const cols = [...new Set(o.bands.map((b) => b.c))];
    A.talk(o.look.voice, (line || o.say).split(' ').length);
    if (Shop.head()) Shop.head().mood(line && /^No/.test(line) ? 'sad' : 'flat');
    card(`<div class="who"><h2>${o.name}</h2><span>${o.vip ? '<span class="tag vip">Collector</span>' : ''}${o.rush ? '<span class="tag bad">In a rush</span>' : ''}</span><button class="x" data-a="hide" aria-label="Hide this order">${I.x}</button></div>
      <p>“${line || o.say}”</p>
      <div class="job"><img class="pic" src="${TR.orderThumb(o)}" alt="${TR.SHAPES[o.shape].name} as ordered">
        <ul class="spec"><li><b>${TR.SHAPES[o.shape].name}</b></li><li><span class="sw" style="background:linear-gradient(135deg,${w.a},${w.b})"></span>${w.name}${w.metal ? `<span class="kind">${w.kind}</span>` : ''}</li>
        <li>${cols.length ? cols.map(swatch).join('') : w.metal ? 'No paint, just polish' : 'No paint, just varnish'}</li>
        ${o.stencils.map((q) => `<li>${swatch(q.c)} ${TR.STENCILS[q.p]}</li>`).join('')}</ul></div>
      <div class="price">${money(pay)}<span class="tag ${k < 0.8 ? 'bad' : k > 1.15 ? 'good' : ''}">${k < 0.8 ? 'Low offer' : k > 1.15 ? 'Generous' : 'Fair price'}</span></div>
      <p class="note">${w.cost ? `${w.name} costs you ${w.cost}, so about ${pay - w.cost} is for your work.` : 'The wood is free, so it is all for your work.'}</p>
      ${w.rad ? '<p class="warn">Radioactive. Work quickly, before your badge reaches 100%.</p>' : ''}
      ${o.vip ? '<p class="note">Pays in full only for a score of 80 or more.</p>' : o.rush ? `<p class="note">Pays 40% extra for your work if you finish in ${TR.rushTime(o)} seconds.</p>` : ''}
`,
      `${last ? '<p class="note"><b>Last in line.</b> Take this order or restart the line.</p>' : ''}<div class="row tri"><button class="btn go" data-a="accept">Accept</button>${last ? '<button class="btn" data-a="restart">Restart line</button>' : '<button class="btn" data-a="reject">Decline</button>'}<button class="btn" data-a="haggle" ${o.haggled ? 'disabled' : ''}>${o.haggled ? 'Price settled' : 'Ask for more'}</button></div>`);
    const sn = s.seen;
    coach('offer', s.streak && 'streak', last && 'last', w.rad && 'rad', o.rush && 'rush', o.vip && 'vip', w.metal && 'metal', s.idx > 0 && 'haggle', k < 0.8 && 'low', s.money >= 250 && sn.haggle && 'supplies', (s.stock.length || s.lineNo > 1) && 'auction');
  }
  ACT.accept = () => { const o = order; if (!o || mode !== 'shop' || el.card.hidden) return; if (Shop.head()) Shop.head().mood('happy'); fadeTo(() => startCraft(o)); el.card.hidden = true; };
  ACT.reject = () => { if (!order || isLast() || el.card.hidden) return; order.served = false; step('sad', 'Declined'); };
  function step(mood) { /* move the line on by one */
    const s = S(); hideCard(); Shop.advance(mood); s.idx++; order = null;
    if (s.idx >= s.line.length) { s.phase = 'evening'; TR.save(); hud(); setTimeout(() => { if (S().phase === 'evening' && mode === 'shop') evening(); }, 2100 * TR.speed); return; }
    TR.save(); hud(); setTimeout(() => offer(), 1000 * TR.speed);
  }
  ACT.haggle = () => {
    const o = order; if (!o || o.haggled) return; o.haggled = true;
    const ok = Math.random() < clamp(0.45 + S().rep * 0.06 - ((o.k || 1) - 1) * 0.6, 0.12, 0.85);
    if (ok) { { const c = TR.WOODS[o.wood].cost, up = rnd(1.15, 1.35); o.price = c + Math.ceil(Math.max(1, o.price - c) * up); o.k = (o.k || 1) * up; } A.play('ok'); TR.save(); offer(pick(['Fine. You drive a hard bargain.', 'All right, your work is worth it.'])); }
    else if (!isLast() && Math.random() < 0.35) { A.play('sad'); toast(o.name + ' walked out over the price'); order.served = false; step('sad'); }
    else { A.play('no'); TR.save(); offer('No, that is all I can pay.'); }
  };
  ACT.restart = () => modal('Restart this line?', `<p>New customers will arrive. Everything goes back to how it was when this line walked in, so you lose the ${S().today.earned - S().lineBase} you earned from it.</p><div class="row"><button class="btn red" data-a="restartYes">Restart line</button><button class="btn" data-a="close">Keep playing</button></div>`, { w: 460 });
  ACT.restartYes = () => { closeModal(); fadeTo(() => { C.end(); el.dock.hidden = el.ref.hidden = true; hint(''); TR.rewindLine(); openDay(); }); };
  ACT.close = closeModal;

  /* ---------- at the lathe ---------- */
  const STEP = {
    carve: ['Carve', 'Hold and drag anywhere: the chisel moves as far as you drag. Drag up to cut, down to pull away. Stop at the white line.'],
    sand: ['Sand', 'Hold and drag left and right until the piece is smooth. Then stop: extra sanding wears it away.'],
    paint: ['Paint', 'Press the piece and slide to spray. Match the coloured bar below it.'],
    stencil: ['Stencil', 'Pick a pattern, then click the piece above the arrow.'],
    varnish: ['Varnish', 'Hold and drag left and right until the piece shines.'],
  };
  const stepName = (k) => (k === 'varnish' && TR.WOODS[(C.job || { wood: 'pine' }).wood].metal ? 'Polish' : STEP[k][0]);
  C.onWear = () => { A.play('no'); toast('Too much sanding! It is wearing the shape away.', 3200); };
  C.onPart = () => { toast('Cut through. The short end fell off.'); meterT = 0; };
  let redock = false;
  C.onSurprise = (q) => {
    if (q.t === 'gem') { const g = TR.GEMS[q.g]; A.play('gem'); C.job.sp.done = true; S().today.earned += g.coins; earn(g.coins); toast(`You found ${g.name}! ${g.coins} coins.`, 3800); }
    else if (q.t === 'knot') { A.play('knock'); toast('A natural knot! It is hard to cut, but customers pay extra for it.', 3800); }
    else { A.play('crack'); toast('There is a crack inside. Fill it with gold, or lose 8 points.', 4200); redock = true; }
    TR.save();
  };
  ACT.fill = () => { const c = Math.min(10, S().money); if (!C.sp || C.sp.fill) return; S().money -= c; S().today.earned -= c; C.fill(); A.play('gem'); TR.save(); hud(); dock(); toast('Repaired with gold. It is worth more than before.', 3000); };
  function startCraft(o) {
    order = o; Shop.unshow(); C.start(o); el.card.hidden = true;
    el.ref.innerHTML = o.studio && !o.shape ? '' : `<img class="pic" src="${o.studio ? TR.shapeThumb(o.shape, o.wood) : TR.orderThumb(o)}" alt="Target piece">${TR.SHAPES[o.shape].name}${o.studio ? '' : `<div class="sws">${[...new Set(o.bands.map((b) => b.c).concat(o.stencils.map((q) => q.c)))].map(swatch).join('')}</div>`}`;
    el.ref.hidden = !el.ref.innerHTML; el.dock.hidden = false; dock(); setMode('craft'); hud(); if (S().seen.hcarve > 1) coach('tools', S().seen.hcarve > 2 && 'cut');
  }
  /* pictures for the tool selector: each chisel is drawn from its real cutting edge */
  const pic = (d) => `<svg class="tool" viewBox="0 0 40 64" aria-hidden="true">${d}</svg>`;
  function chiselIcon(k) {
    const c = TR.CHISELS[k], s = 50, w = c.half * s, neck = Math.min(w, 4); let edge = '';
    for (let i = 0; i <= 16; i++) { const q = i / 8 - 1; edge += `${i ? 'L' : 'M'}${(20 + q * w).toFixed(1)} ${(3 + c.f(q) * s).toFixed(1)}`; }
    return pic(`<path d="${edge}L${20 + w} 20L${20 + neck} 27V35H${20 - neck}V27L${20 - w} 20Z" fill="#e6ebee" stroke="#1d2b29" stroke-width="1.6" stroke-linejoin="round"/><rect x="14" y="34" width="12" height="6" rx="1.5" fill="#e4b23c" stroke="#1d2b29" stroke-width="1.4"/><path d="M15 40H25C23 45 28 48 27 55C26 61 23 62 20 62S14 61 13 55C12 48 17 45 15 40Z" fill="#9b4d25" stroke="#1d2b29" stroke-width="1.4"/>`);
  }
  function sprayIcon(size, hex) {
    const w = [4, 10, 18][size];
    return pic(`<path d="M18.5 22L${20 - w} 4Q20 0 ${20 + w} 4L21.500 22Z" fill="${hex}" fill-opacity=".8" stroke="#1d2b29" stroke-width="1.2" stroke-dasharray="2 2"/><rect x="17" y="22" width="6" height="5" fill="#23232a"/><path d="M11 36Q11 28 20 27Q29 28 29 36Z" fill="#dfe3e6" stroke="#1d2b29" stroke-width="1.5"/><rect x="11" y="36" width="18" height="26" rx="2.5" fill="#dfe3e6" stroke="#1d2b29" stroke-width="1.5"/><rect x="11.8" y="42" width="16.400" height="14" fill="${hex}"/>`);
  }
  const removerIcon = pic('<rect x="15" y="6" width="10" height="9" rx="2" fill="#c93c22" stroke="#1d2b29" stroke-width="1.5"/><path d="M16 15H24V21Q32 24 32 32V58Q32 62 28 62H12Q8 62 8 58V32Q8 24 16 21Z" fill="#eef4f7" stroke="#1d2b29" stroke-width="1.5"/><rect x="8.8" y="34" width="22.400" height="21" fill="#9fd0e8"/><path d="M20 36.500C23 41 25.500 44 25.500 47A5.500 5.500 0 0114.500 47C14.500 44 17 41 20 36.500Z" fill="#fff"/><path d="M13 53L27 37" stroke="#c93c22" stroke-width="3" stroke-linecap="round"/>');
  function dock() {
    const id = C.stepId(), s = S(), o = C.job, last = C.si === C.steps.length - 1; let op = '';
    if (id === 'carve') op = s.chisels.map((k) => `<button class="opt pick ${C.tool === k ? 'on' : ''}" data-a="tool" data-v="${k}" aria-pressed="${C.tool === k}" title="${TR.CHISELS[k].name}: ${TR.CHISELS[k].note}" aria-label="${TR.CHISELS[k].name}, ${TR.CHISELS[k].note}">${chiselIcon(k)}</button>`).join('');
    const wanted = id === 'paint' ? (o.bands || []).map((b) => b.c) : (o.stencils || []).map((q) => q.c);
    const cols = (on) => [...new Set(wanted.filter((c) => s.paints.includes(c)).concat(s.paints))].map((c) => `<button class="col ${on === c ? 'on' : ''} ${wanted.includes(c) ? 'want' : ''}" style="background:${TR.PAINTS[c].hex}" data-a="color" data-v="${c}" title="${TR.PAINTS[c].name}" aria-label="${TR.PAINTS[c].name}${wanted.includes(c) ? ', in this order' : ''}" aria-pressed="${on === c}"></button>`).join('');
    if (id === 'paint') op = ['Narrow', 'Medium', 'Wide'].map((n, i) => `<button class="opt pick ${C.size === i ? 'on' : ''}" data-a="size" data-v="${i}" aria-pressed="${C.size === i}" title="${n} spray" aria-label="${n} spray">${sprayIcon(i, TR.PAINTS[C.color].hex)}</button>`).join('') + `<button class="opt pick ${C.thinner ? 'on' : ''}" data-a="thinner" aria-pressed="${C.thinner}" title="Paint remover" aria-label="Paint remover">${removerIcon}</button>`;
    if (id === 'stencil') op = s.stencils.map((k) => `<button class="opt ${C.stencil === k ? 'on' : ''}" data-a="stencil" data-v="${k}" title="${TR.STENCILS[k]}" aria-label="${TR.STENCILS[k]}" aria-pressed="${C.stencil === k}"><img src="${icon(k)}" alt=""></button>`).join('');
    const pal = id === 'paint' ? cols(C.thinner ? '' : C.color) : id === 'stencil' ? cols(C.stColor) : '';
    if (palFor !== o.id + id) { palFor = o.id + id; el.pal.innerHTML = ''; }
    const at = el.pal.scrollTop; el.pal.innerHTML = pal; el.pal.hidden = !pal; el.pal.scrollTop = at; document.body.classList.toggle('haspal', !!pal);
    const cost = TR.WOODS[o.wood].cost || 0;
    el.dock.innerHTML = `<div class="dtop t"><ol class="steps">${C.steps.map((k, i) => `<li class="${i === C.si ? 'on' : i < C.si ? 'ok' : ''}" ${i === C.si ? 'aria-current="step"' : ''}>${i < C.si ? I.check : ''}${stepName(k)}</li>`).join('')}</ol>${C.limit ? '<span class="clock" id="clk"></span>' : ''}${C.mat.rad ? '<span class="clock" id="rad"></span>' : ''}
        <div class="dend">${id === 'carve' ? `<button class="btn" data-a="blank" ${cost > s.money ? 'disabled' : ''}>New blank${cost ? ' (' + cost + ')' : ''}</button>` : ''}${C.sp && C.sp.found && C.sp.t === 'crack' && !C.sp.fill ? `<button class="btn" data-a="fill">Fill crack (${Math.min(10, s.money)})</button>` : ''}${id === 'stencil' ? '<button class="btn" data-a="undo">Undo</button>' : ''}<button class="btn go" data-a="next">${last ? 'Finish' : 'Next: ' + stepName(C.steps[C.si + 1])}</button></div></div>
      ${op ? `<div class="opts">${op}</div>` : ''}<div class="dtop"><div class="meter"><i id="bar"></i><s style="left:60%"></s><s style="left:90%"></s></div><span class="rate" id="rate"></span><span class="pct" id="pct"></span></div>`;
    hint(C.studio && id === 'carve' && !C.target ? 'Carve any shape you like. Varied outlines score higher.' : C.studio && id === 'paint' ? 'Press the piece and slide to spray. Or leave it bare.' : C.studio && id === 'stencil' ? 'Click the piece to add a pattern, or skip this.' : STEP[id][1]);
    /* the instruction bar retires once a step has been done three times */
    if (hintFor !== C.job.id + id) { hintFor = C.job.id + id; s.seen['h' + id] = (s.seen['h' + id] || 0) + 1; }
    if (s.seen['h' + id] > 3 && TR.settings.tips) hint('');
    meterT = 0; place();
  }
  let hintFor = '', palFor = '';
  const icons = {}; const icon = (k) => icons[k] || (icons[k] = TR.stencilIcon(k));
  ACT.tool = (v) => { C.swap(v); dock(); };
  ACT.size = (v) => { C.size = +v; C.applyTool(); dock(); };
  ACT.thinner = () => { C.thinner = !C.thinner; C.applyTool(); dock(); };
  ACT.color = (v) => { if (C.stepId() === 'paint') { C.color = v; C.thinner = false; } else C.stColor = v; C.applyTool(); keepScroll(); };
  ACT.stencil = (v) => { C.stencil = v; keepScroll(); };
  function keepScroll() { const o = el.dock.querySelector('.opts'), x = o ? o.scrollLeft : 0; dock(); const n = el.dock.querySelector('.opts'); if (n) n.scrollLeft = x; }
  ACT.undo = () => { C.undoStamp(); meterT = 0; };
  ACT.blank = () => { const c = TR.WOODS[C.job.wood].cost || 0; if (c > S().money) return; S().money -= c; S().today.earned -= c; TR.save(); hud(); C.blank(); dock(); };
  ACT.next = () => {
    if (mode !== 'craft') return; uncoach(); const id = C.stepId();
    if (id === 'carve' && C.scoreOf('carve') < 25) { A.play('no'); toast('Carve closer to the shape first'); return; }
    if (C.next()) { dock(); if (C.stepId() === 'paint' && S().seen.hpaint > 1) coach('remover'); } else { mode = 'busy'; finish(); }
  };
  let meterT = 0;
  function meter(dt) {
    meterT -= dt; if (meterT > 0) return; meterT = 0.12;
    const v = C.scoreOf(C.stepId()), b = $('bar'), p = $('pct'); if (!b) return; b.style.transform = `scaleX(${v / 100})`; p.textContent = v + '%';
    const ok = v >= 60 || C.studio, w = $('rate'); el.dock.querySelector('[data-a=next]').classList.toggle('go', ok); b.className = v >= 97 ? 'top' : v >= 60 ? '' : 'low'; if (w) w.textContent = C.studio ? '' : v >= 97 ? 'Masterpiece' : v >= 90 ? 'Great' : v >= 75 ? 'Good' : v >= 60 ? 'Good enough' : 'Keep going';
    if (ok && !C.studio && v < 97 && !S().seen.enough && !C.ptr.down) coach('enough');
    const rd = $('rad'); if (rd) { rd.textContent = 'Badge ' + Math.floor(C.dose) + '%'; rd.classList.toggle('late', C.dose >= 70); if (C.dose >= 100 && !C.doseSaid) { C.doseSaid = true; A.play('no'); toast('Too much radiation. This piece loses 15 points.'); } }
    const k = $('clk'); if (k) { const r = Math.ceil(C.limit - C.time); k.textContent = r > 0 ? r + ' s' : 'Late'; k.classList.toggle('late', r <= 15); if (r <= 0 && !C.lateSaid) { C.lateSaid = true; A.play('no'); toast('Out of time. No rush bonus.'); } }
  }

  /* ---------- results ---------- */
  function finish() {
    const rep = C.report(), o = order, studio = C.studio, piece = C.take();
    fadeTo(() => {
      el.dock.hidden = el.ref.hidden = true; hint(''); Shop.show(piece); result = { rep, piece, o, pay: null };
      const parts = Object.keys(rep.parts).map((k) => `<div>${stepName(k)}<span class="meter"><i style="transform:scaleX(${rep.parts[k] / 100})"></i></span><b>${rep.parts[k]}</b></div>`).join('');
      const head = `<div class="who"><span class="big">${rep.total}</span><span class="note">out of 100</span></div><div class="bars">${parts}</div>${rep.hot ? '<p class="note">15 points lost to radiation.</p>' : ''}${rep.split ? '<p class="note">8 points lost to the open crack.</p>' : ''}`;
      if (studio) {
        const it = (result.item = stockItem(piece, o, rep.total, rep.sp));
        card(`<h2>${rep.total >= 85 ? 'Lovely piece' : rep.total >= 60 ? 'Good work' : 'A bit rough'}</h2>${head}<div class="price">${money(TR.pieceValue(it))}<span class="tag">Auction estimate</span></div>`, '<button class="btn go" data-a="store">Put it in stock</button>');
        A.play(rep.total >= 60 ? 'happy' : 'ok'); if (rep.total >= 85) Shop.confetti();
      } else {
        const cost = TR.WOODS[o.wood].cost, p = (result.pay = payout(o, rep)), h = Shop.head(), t = rep.total, good = t >= 75, bad = t < 50;
        const say = p.refused ? 'I am not paying for that. Sorry.' : t >= 92 ? pick(['It is perfect! Thank you!', 'Wow. Better than I pictured!']) : good ? pick(['Lovely. Just what I wanted.', 'Very nice work.']) : bad ? 'Hmm. That is not quite it.' : 'That will do nicely.';
        if (h) { h.mood(good ? 'happy' : bad ? 'sad' : 'flat'); if (good) h.cheer = 1.6; }
        A.play(good ? 'happy' : bad ? 'sad' : 'ok'); A.talk(o.look.voice, 5); if (t >= 85) Shop.confetti();
        card(`<div class="who"><h2>${o.name}</h2>${p.refused ? '<span class="tag bad">Refused</span>' : ''}</div><p>“${say}”</p>${head}
          ${p.refused ? `<p class="note">${cost ? `You can buy the ${TR.WOODS[o.wood].name.toLowerCase()} for ${cost} and sell the piece at auction, or give it back.` : 'You can still sell the piece at auction.'}</p>` : `<div class="bill">${p.rows.map(([a, b]) => `<div><span>${a}</span><span>${b > 0 ? '+' : ''}${b}</span></div>`).join('')}<div class="sum"><span>You earn</span><span>${p.total}</span></div></div>`}
          ${p.refused ? '' : cost ? `<p class="note">Keeping it for auction costs ${cost} for the material.</p>` : ''}${t < 90 && S().streak > 1 ? `<p class="note">This ends your perfect streak of ${S().streak}.</p>` : ''}`,
          `<div class="row">${p.refused ? '<button class="btn" data-a="give">Give it back</button>' : '<button class="btn go" data-a="hand" data-q="1">Hand it over</button>'}<button class="btn ${p.refused ? 'go' : ''}" data-a="keep" ${cost > S().money ? 'disabled' : ''}>Keep for auction</button></div>`);
      }
      setMode('show'); hud(); if (!studio) coach('score', rep.total >= 60 && 'keep');
    });
  }
  function payout(o, rep) {
    const t = rep.total, rows = [], cost = TR.WOODS[o.wood].cost || 0;
    if (t < 35) return { refused: true, rows, total: 0, rep: -0.25 };
    const k = o.vip ? (t >= 80 ? 1 : 0.5) : t >= 60 ? 1 : t >= 45 ? 0.6 : 0.3, price = TR.pay(o), base = Math.round(price * k); rows.push([k < 1 ? 'Reduced price' : 'Agreed price', base]);
    let tip = t >= 95 ? 0.3 : t >= 85 ? 0.15 : t >= 75 ? 0.05 : 0; if (t >= 60) tip += TR.tipBonus() / 100; const tp = Math.round(Math.max(0, base - cost) * tip); if (tp) rows.push(['Tip', tp]);
    const wk = Math.max(0, base - cost); if (rep.sp && t >= 60) rows.push([rep.sp === 'knot' ? 'Natural knot' : 'Gold repair', Math.max(3, Math.round(wk * (rep.sp === 'knot' ? 0.15 : 0.25)))]);
    const run = S().streak + 1; if (t >= 90 && run > 1) rows.push([`Perfect streak, ${run} in a row`, Math.max(1, Math.round(wk * TR.streakBonus(run)))]);
    if (t >= 97) rows.push(['Masterpiece bonus', Math.max(2, Math.round(wk * 0.25))]);
    let rs = 0; if (o.rush && !rep.late && t >= 60) { rs = Math.round((price - cost) * 0.4); rows.push(['Rush bonus', rs]); }
    const sum = rows.reduce((a, r) => a + r[1], 0), wc = Math.min(cost, sum); if (wc) rows.push([TR.WOODS[o.wood].name + ' blank', -wc]);
    return { rows, total: sum - wc, rep: t >= 90 ? 0.2 : t >= 75 ? 0.12 : t >= 60 ? 0.04 : t >= 45 ? -0.06 : -0.15 };
  }
  const addRep = (d) => { S().rep = clamp(Math.round((S().rep + d) * 100) / 100, 0, 5); };
  function earn(n) { S().money += n; hud(); if (n > 0) A.play('cash'); }
  function stockItem(piece, o, score, sp) {
    const pt = new Set(); piece.pa.forEach((a, i) => { if (a > 0.6) { const c = piece.pc[i]; let b = null, bd = 60; S().paints.forEach((k) => { const q = TR.rgb(k), d = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]); if (d < bd) { bd = d; b = k; } }); if (b) pt.add(b); } });
    return { id: S().nid++, sp: sp || undefined, left: +piece.left().toFixed(2), wood: o.wood, shape: o.shape || null, score, paints: [...pt], stencils: [...new Set(piece.stamps.map((q) => q.p))], piece: piece.pack() };
  }
  const itemName = (it) => `${TR.WOODS[it.wood].name} ${it.shape ? TR.SHAPES[it.shape].name.toLowerCase() : 'freehand piece'}`;
  const FULL = 12;
  ACT.hand = () => {
    if (!result || !result.pay) return; const s = S(), r = result; result = null; order.served = true;
    s.today.served++; TR.session.served++; s.today.earned += r.pay.total; s.today.best = Math.max(s.today.best, r.rep.total); s.made++; addRep(r.pay.rep); const was = s.streak; s.streak = r.rep.total >= 90 ? was + 1 : 0; s.bestStreak = Math.max(s.bestStreak, s.streak); if (s.streak > 1) { A.play('streak', s.streak); toast(s.streak % 5 === 0 ? `${s.streak} perfect pieces in a row. Incredible!` : `Perfect streak: ${s.streak} in a row!`); if (s.streak % 5 === 0) Shop.confetti(); } earn(r.pay.total); if (!r.pay.total) A.play('click');
    Shop.unshow(); setMode('shop'); step(r.rep.total >= 60 ? 'happy' : 'sad');
  };
  ACT.keep = () => {
    if (!result) return; const s = S(), r = result; if (s.stock.length >= FULL) { toast('Your stock shelf is full'); return; }
    result = null; const cost = TR.WOODS[r.o.wood].cost; if (cost > s.money) { result = r; return; } s.money -= cost; s.today.earned -= cost; if (s.stock.length < FULL) s.stock.push(stockItem(r.piece, r.o, r.rep.total, r.rep.sp));
    order.served = false; if (r.pay.refused) { s.streak = 0; addRep(r.pay.rep); } Shop.unshow(); setMode('shop'); step('sad');
  };
  ACT.give = () => { if (!result || !result.pay.refused) return; const r = result; result = null; order.served = false; S().streak = 0; addRep(r.pay.rep); Shop.unshow(); setMode('shop'); step('sad'); };
  ACT.store = () => { if (!result) return; S().stock.push(result.item); S().made++; result = null; TR.save(); Shop.unshow(); evening(); };

  /* ---------- evening ---------- */
  function evening() {
    const s = S(); C.end(); Hall.clearShow(); A.loop('crowd', 0); el.dock.hidden = el.ref.hidden = true; hint(''); Shop.clear(); Shop.dusk(s.lineNo >= TR.LINES); Shop.refreshDecor(); if (!s.lots) s.lots = TR.makeLots(); TR.save();
    order = null; mode = 'evening';
    const more = s.lineNo < TR.LINES;
    card(`<h2>${more ? `Line ${s.lineNo} is done` : `Day ${s.day} is done`}</h2><div class="bill"><div><span>Orders delivered</span><span>${(s.line || []).filter((o) => o.served).length} of ${s.line ? s.line.length : 0}</span></div><div><span>Best perfect streak</span><span>${s.bestStreak}</span></div><div class="sum"><span>Earned today</span><span>${s.today.earned}</span></div></div>
      <p class="note">${more ? 'The next line has richer customers.' : 'A new day begins with a new line of customers.'}</p>
      <p class="note">In demand at auction: <b>${TR.trendText()}</b>.</p>
      <button class="btn teal" data-a="hall">Auction house<small>${s.stock.length} in stock, ${s.lots.filter((l) => !l.done).length} lots for sale</small></button>
      <div class="row"><button class="btn" data-a="studio">Make a piece<small>To sell at auction</small></button><button class="btn" data-a="supplies">Supplies<small>Tools and decor</small></button></div>`,
      more ? `<button class="btn go" data-a="nextline">Open for line ${s.lineNo + 1}</button><button class="btn" data-a="tomorrow">End the day</button>` : `<button class="btn go" data-a="tomorrow">Open for day ${s.day + 1}</button>`);
    setMode('evening'); hud(); coach(more && 'lines', s.seen.lines && 'studio');
  }
  ACT.nextline = () => { if (mode !== 'evening' || S().lineNo >= TR.LINES) return; mode = 'busy'; fadeTo(() => { TR.nextLine(); openDay(); }); };
  ACT.tomorrow = () => { if (mode !== 'evening') return; mode = 'busy'; fadeTo(() => { S().day++; TR.startDay(); openDay(); }); };

  /* ---------- supplies ---------- */
  let tab = 'tools';
  ACT.supplies = (v) => { if (au || mode === 'busy' || mode === 'title') return; tab = v || tab; supplies(!!v); };
  function supplies(keep) {
    const s = S(), own = (t) => `<span class="own">${I.check}${t || 'Owned'}</span>`, buy = (k, id, c) => `<button class="btn go" data-a="buy" data-q="1" data-v="${k}:${id}:${c}" ${c > s.money ? 'disabled' : ''}>${money(c)}</button>`;
    const pic = (k, id) => `<img class="shot" src="${TR.itemPic(k, id)}" alt="">`, it = (h, n, b, x) => `<div class="item">${x || ''}<h3>${h}</h3>${n ? `<p class="note">${n}</p>` : ''}${b}</div>`; let g = '';
    if (tab === 'tools') {
      g += Object.entries(TR.CHISELS).filter(([, c]) => c.unlock).map(([k, c]) => it(c.name, c.note, s.chisels.includes(k) ? own() : buy('chisel', k, c.unlock), pic('chisel', k))).join('');
      g += Object.entries(TR.UPGRADES).map(([k, u]) => { const l = s.up[k] || 0; return it(u.name, `${u.note}. Level ${l} of ${u.costs.length}.`, l >= u.costs.length ? own('Fully upgraded') : buy('up', k, u.costs[l]), pic('up', k)); }).join('');
    } else if (tab === 'paint') {
      g += Object.entries(TR.PAINT_PACKS).map(([k, p]) => it(p.name, '', s.paints.includes(p.items[0]) ? own() : buy('pack', k, p.cost), pic('pack', k))).join('');
      g += Object.entries(TR.STENCIL_COST).map(([k, c]) => it(TR.STENCILS[k] + ' stencil', '', s.stencils.includes(k) ? own() : buy('stencil', k, c), pic('stencil', k))).join('');
    }
    else g += Object.entries(TR.DECOR).map(([k, d]) => it(d.name, `Tips go up by ${d.tip}% of your work. ${d.note || ''}`, s.decor.includes(k) ? own('In the shop') : buy('decor', k, d.cost), pic('decor', k))).join('');
    modal('Supplies', `<div class="grid">${g}</div>`, { keep, w: 880, side: `<div class="row"><span class="chip" style="box-shadow:none">${money(s.money)}</span><button class="btn" data-a="close">Done</button></div>`, tabs: `<div class="tabs">${[['tools', 'Tools'], ['paint', 'Paint and stencils'], ['decor', 'Decor']].map(([k, n]) => `<button class="opt ${tab === k ? 'on' : ''}" data-a="supplies" data-v="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div>` });
  }
  ACT.buy = (v) => {
    const s = S(), [k, id, c] = v.split(':'), cost = +c; if (cost > s.money) return; s.money -= cost;
    if (k === 'chisel') s.chisels.push(id); if (k === 'up') s.up[id] = (s.up[id] || 0) + 1; if (k === 'pack') s.paints.push(...TR.PAINT_PACKS[id].items); if (k === 'stencil') s.stencils.push(id); if (k === 'decor') { s.decor.push(id); Shop.refreshDecor(); }
    A.play('cash'); TR.save(); hud(); if (mode === 'craft') { C.applyTool(); dock(); } supplies(true);
  };

  /* ---------- studio pieces ---------- */
  let stW = 'pine', stS = '';
  ACT.studio = () => { if (S().stock.length >= FULL) { toast('Your stock shelf is full. Sell something first.'); return; } if (TR.WOODS[stW].cost > S().money && !S().blanks[stW]) stW = 'pine'; studio(false); };
  function studio(keep) {
    const s = S(), kinds = [['wood', 'Wood'], ['metal', 'Metal'], ['precious metal', 'Precious metal'], ['rare earth', 'Rare earth metal'], ['radioactive', 'Radioactive metal']];
    const b = (a, v, on, img, n, sm, dis) => `<button class="item ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${on}" ${dis ? 'disabled' : ''}><img class="pic" src="${img}" alt="">${n}${sm ? `<small>${sm}</small>` : ''}</button>`;
    modal('Make a piece to sell', `<p>In demand at auction: <b>${TR.trendText()}</b></p>
      <h3>Shape</h3><div class="grid s">${b('sts', '', stS === '', TR.blankThumb('pine'), 'Freehand', 'no guide')}${TR.openShapes().map((k) => b('sts', k, stS === k, TR.shapeThumb(k, 'pine'), TR.SHAPES[k].name)).join('')}</div>
      ${kinds.map(([kd, n]) => `<h3>${n}</h3><div class="grid s">${Object.keys(TR.WOODS).filter((k) => TR.WOODS[k].kind === kd).map((k) => { const w = TR.WOODS[k], own = s.blanks[k] || 0; return b('stw', k, stW === k, TR.blankThumb(k), w.name, own ? own + ' in store' : w.cost ? 'costs ' + w.cost : 'free', !own && w.cost > s.money); }).join('')}</div>`).join('')}`,
      { keep, w: 820, side: `<div class="row"><button class="btn" data-a="close">Cancel</button><button class="btn go" data-a="stgo">Carve ${TR.WOODS[stW].name.toLowerCase()}</button></div>` });
  }
  ACT.stw = (v) => { stW = v; studio(true); }; ACT.sts = (v) => { stS = v; studio(true); };
  ACT.stgo = () => {
    const s = S(), w = TR.WOODS[stW]; if (s.blanks[stW] > 0) s.blanks[stW]--; else { if (w.cost > s.money) return; s.money -= w.cost; } TR.save();
    closeModal(); mode = 'busy'; fadeTo(() => startCraft({ studio: true, wood: stW, shape: stS || null, bands: [], stencils: [], sp: TR.makeSurprise(stW, stS, 0.35) }));
  };

  /* ---------- auction house ---------- */
  const PEOPLE = ['Mrs. Pell', 'Mr. Okoro', 'Dr. Vance', 'Ms. Iyer', 'Old Tobias', 'Mr. Lund', 'Miss Frost', 'Mrs. Das', 'Captain Reyes', 'Ms. Quill'];
  ACT.hall = () => { if (mode !== 'evening' && !(mode === 'shop' && S().phase === 'day')) return; mode = 'busy'; hideCard(); el.talk.hidden = true; fadeTo(() => { Hall.seat(shuffle(PEOPLE).slice(0, 5)); A.loop('crowd', 0.12); hallMenu(); }); };
  const lotName = (l) => (l.k === 'blank' ? TR.WOODS[l.id].name + ' blank' : l.k === 'paint' ? TR.PAINTS[l.id].name + ' paint' : 'Mystery crate');
  const lotPic = (l) => (l.k === 'blank' ? `<img class="pic" src="${TR.blankThumb(l.id)}" alt="">` : `<img class="pic" src="${TR.itemPic(l.k === 'paint' ? 'tin' : 'crate', l.id)}" alt="">`);
  function hallMenu() {
    const s = S(); au = null; if (!s.lots) s.lots = TR.makeLots(); Hall.clearShow(); Hall.raise(-1);
    card(`<h2>Auction house</h2><h3>Sell from your stock</h3><p class="note">${s.salesLeft ? `You can sell ${s.salesLeft} more before the next line. In demand: ${TR.trendText()}.` : 'You have used your selling slots. You get 3 more with the next line.'}</p>
      ${s.stock.length ? `<div class="lots">${s.stock.map((it) => `<div class="lot"><img class="pic" src="${TR.stockThumb(it)}" alt=""><div><b>${itemName(it)}</b><div class="note">Score ${it.score}, worth about ${TR.pieceValue(it)}</div></div><button class="btn" data-a="sell" data-v="${it.id}" ${s.salesLeft ? '' : 'disabled'}>Sell</button></div>`).join('')}</div>` : '<p>Nothing in stock. Keep a piece from an order, or make one between lines.</p>'}
      <h3>Buy a lot</h3><div class="lots">${s.lots.map((l, i) => `<div class="lot">${lotPic(l)}<div><b>${lotName(l)}</b><div class="note">${l.done ? 'Sold' : 'Worth about ' + l.value}</div></div><button class="btn" data-a="bidlot" data-v="${i}" ${l.done ? 'disabled' : ''}>Bid</button></div>`).join('')}</div>
`, '<button class="btn go" data-a="leave">Back to the shop</button>');
    setMode('hall'); hud(); TR.save(); coach('hall');
  }
  ACT.leave = () => { if (au) return; mode = 'busy'; fadeTo(() => { Hall.clearShow(); A.loop('crowd', 0); if (S().phase === 'day') openDay(true); else evening(); }); };
  ACT.sell = (id) => {
    const it = S().stock.find((q) => q.id === +id); if (!it || !S().salesLeft) return; const v = TR.pieceValue(it); Hall.show('piece', TR.Piece.unpack(it.piece, 48));
    const r = (k, n, t) => `<button class="btn" data-a="sellgo" data-v="${id}:${Math.round(v * k)}">${n}<small>${t}</small></button>`;
    card(`<h2>${itemName(it)}</h2><p>Worth about <b>${v}</b>. Set the lowest price you will take. If bidding stops below it, you keep the piece but lose the slot.</p>${r(0, 'No minimum', 'It will sell, whatever the price')}${r(0.75, 'Minimum ' + Math.round(v * 0.75), 'Likely to sell')}${r(1.05, 'Minimum ' + Math.round(v * 1.05), 'Risky')}`, '<button class="btn" data-a="hallback">Back</button>');
  };
  ACT.hallback = () => { if (!au) hallMenu(); };
  function begin(o) {
    uncoach(); au = Object.assign({ cur: 0, lead: null, log: [], count: 0, id: Math.random() }, o); au.inc = Math.max(1, Math.round(au.value * 0.06)); au.next = Math.max(1, Math.round(au.value * 0.35));
    say(`Opening at ${au.next}.`); A.play('gavel'); Hall.bang(); auCard(); hud(); coach(au.buy ? 'bid' : 'pitch'); loop(au);
  }
  const say = (m) => { au.log.push(m); if (au.log.length > 3) au.log.shift(); };
  function auCard() {
    const a = au, you = a.lead === 'you';
    const html = `<div class="who"><h2>${a.name}</h2><span class="tag">Worth ${a.value}</span></div><div class="who"><span class="big">${a.cur || a.next}</span><span class="tag ${you ? 'good' : ''}">${a.cur ? (you ? 'You lead' : a.lead + ' leads') : 'Opening price'}</span></div>
      ${a.reserve ? `<p class="note">${a.cur >= a.reserve ? 'Your minimum of ' + a.reserve + ' is met.' : 'Your minimum is ' + a.reserve + '.'}</p>` : ''}<div class="log" aria-live="polite">${a.log.map((l) => `<div>${l}</div>`).join('')}</div>
      ${a.over ? '<button class="btn go" data-a="auend">Continue</button>' : a.buy ? `<div class="row"><button class="btn go" data-a="bid" data-q="1" ${you || a.next > S().money ? 'disabled' : ''}>${you ? 'You are leading' : a.next > S().money ? 'Not enough money' : 'Bid ' + a.next}</button><button class="btn" data-a="pass" ${you || a.pass ? 'disabled' : ''}>${a.pass ? 'You passed' : 'Pass'}</button></div>` : `<button class="btn" data-a="pitch" ${a.pitched ? 'disabled' : ''}>${a.pitched ? 'You made your pitch' : 'Talk it up'}<small>One try. It may win over the room or bore it.</small></button>`}`;
    if (el.card.hidden || a.fresh !== true) { card(html); a.fresh = true; } else {
      /* keep live buttons in the page, so a rival bid mid-press cannot swallow a click */
      const t = document.createElement('div'); t.innerHTML = html;
      const key = (r) => [...r.querySelectorAll('[data-a]')].map((b) => b.dataset.a).join();
      if (key(t) !== key(el.card)) { el.card.innerHTML = cardHtml(html); return; }
      [...t.children].forEach((n, i) => {
        const old = el.card.firstChild.children[i];
        if (!n.matches('[data-a]') && !n.querySelector('[data-a]')) { if (old.outerHTML !== n.outerHTML) old.replaceWith(n.cloneNode(true)); return; }
        const nb = n.matches('[data-a]') ? [n] : [...n.querySelectorAll('[data-a]')], ob = old.matches('[data-a]') ? [old] : [...old.querySelectorAll('[data-a]')];
        nb.forEach((b, k) => { if (ob[k].innerHTML !== b.innerHTML) ob[k].innerHTML = b.innerHTML; ob[k].disabled = b.disabled; });
      });
    }
  }
  function placeBid(who, i) {
    au.cur = au.next; au.lead = who; au.next = au.cur + au.inc; au.count = 0; au.beat = (au.beat || 0) + 1; Hall.raise(i); A.play('bid'); say(who === 'you' ? `You bid ${au.cur}.` : `${who} bids ${au.cur}.`); auCard();
  }
  async function loop(a) {
    while (au === a && !a.over) {
      const beat = a.beat; await wait(a.pass ? 350 : rnd(700, 1500) + (a.buy && a.count ? 500 : 0)); if (au !== a) return; if (a.beat !== beat) continue;
      const can = Hall.bidders.map((b, i) => i).filter((i) => Hall.bidders[i].name !== a.lead && a.max[i] >= a.next);
      if (can.length && Math.random() < 0.88) { const i = pick(can); placeBid(Hall.bidders[i].name, i); continue; }
      if (can.length) continue;
      a.count++; Hall.raise(-1);
      if (a.count < 3) { A.play('tick'); say(a.count === 1 ? 'Going once...' : 'Going twice...'); auCard(); }
      else { a.over = true; A.play('gavel'); Hall.bang(); settle(a); auCard(); }
    }
  }
  function settle(a) {
    const s = S();
    if (!a.buy) {
      s.salesLeft--;
      if (a.cur && a.cur >= a.reserve) { s.stock = s.stock.filter((q) => q.id !== a.it.id); s.today.earned += a.cur; say(`Sold to ${a.lead} for ${a.cur}!`); setTimeout(() => { earn(a.cur); A.play('clap'); }, 300 * TR.speed); }
      else { say('Not sold. The piece stays with you.'); A.play('sad'); }
    } else {
      a.lot.done = true;
      if (a.lead === 'you') {
        s.money -= a.cur; A.play('clap'); let m = `Yours for ${a.cur}.`;
        if (a.lot.k === 'blank') s.blanks[a.lot.id] = (s.blanks[a.lot.id] || 0) + 1; if (a.lot.k === 'paint') s.paints.push(a.lot.id);
        if (a.lot.k === 'crate') { const r = Math.random(); if (r < 0.45) { const w = pick(((t) => Object.keys(TR.WOODS).filter((k) => TR.WOODS[k].tier === t))(Math.random() < 0.85 ? 2 : 3)); s.blanks[w] = (s.blanks[w] || 0) + 1; m += ` Inside: a ${TR.WOODS[w].name.toLowerCase()} blank.`; } else { const c = Math.round(r < 0.75 ? rnd(15, 45) : rnd(90, 170)); s.money += c; m += ` Inside: ${c} in old coins.`; } }
        say(m);
      } else say(a.lead ? `Sold to ${a.lead} for ${a.cur}.` : 'No bids. The lot is withdrawn.');
    }
    TR.save(); hud();
  }
  ACT.sellgo = (v) => {
    if (au) return; const [id, r] = v.split(':').map(Number), it = S().stock.find((q) => q.id === id); if (!it) return; const val = TR.pieceValue(it), md = rnd(0.85, 1.2);
    begin({ it, name: itemName(it), value: val, reserve: r, buy: false, max: Hall.bidders.map(() => val * md * rnd(0.6, 1.15)) });
  };
  ACT.pitch = () => {
    const a = au; if (!a || a.over || a.pitched) return; a.pitched = true; const ok = Math.random() < 0.65; a.count = 0; a.beat = (a.beat || 0) + 1;
    a.max = a.max.map((m) => m * (ok ? rnd(1.05, 1.25) : rnd(0.88, 1))); say(ok ? 'The room leans in. Interest is up.' : 'Someone yawns. That did not help.'); A.play(ok ? 'ok' : 'no'); auCard();
  };
  ACT.bidlot = (i) => {
    const l = S().lots[+i]; if (!l || l.done || au) return;
    if (l.k === 'blank') { const p = new TR.Piece(l.id, 48); p.rough.fill(0.1); p.refresh(); Hall.show('piece', p); } else if (l.k === 'crate') Hall.show('crate'); else Hall.show('pot', TR.PAINTS[l.id].hex);
    begin({ lot: l, name: lotName(l), value: l.value, reserve: 0, buy: true, max: Hall.bidders.map(() => l.value * rnd(0.55, 1.12)) });
  };
  ACT.bid = () => { const a = au; if (a && a.buy && !a.over && a.lead !== 'you' && a.next <= S().money) placeBid('you', -1); };
  ACT.pass = () => { if (au && au.lead !== 'you') { au.pass = true; auCard(); } };
  ACT.auend = () => { if (au && au.over) hallMenu(); };

  /* ---------- settings and title ---------- */
  ACT.settings = () => modal('Settings', `<button class="btn" data-a="help">How to play</button><label class="set">Sound effects<input type="checkbox" data-set="sfx" ${TR.settings.sfx ? 'checked' : ''}></label><label class="set">Music<input type="checkbox" data-set="music" ${TR.settings.music ? 'checked' : ''}></label><label class="set">Sound volume<input type="range" min="0" max="1" step="0.05" value="${TR.settings.sfxVol}" data-vol="sfxVol"></label><label class="set">Music volume<input type="range" min="0" max="1" step="0.05" value="${TR.settings.musicVol}" data-vol="musicVol"></label><label class="set">Show tips<input type="checkbox" data-set="tips" ${TR.settings.tips ? 'checked' : ''}></label>
    ${S().phase === 'day' && mode !== 'title' ? '<button class="btn" data-a="restart">Restart this line</button>' : ''}<button class="btn" data-a="newgame">Start a new game</button><p class="note">At the lathe you can also use the arrow keys to move the tool and hold Space to press.</p>`, { w: 440, side: '<button class="btn" data-a="close">Done</button>' });
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.vol; if (k) { TR.settings[k] = +e.target.value; A.start(); A.apply(); TR.save(); } });
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.set; if (k) { TR.settings[k] = e.target.checked; A.start(); A.apply(); TR.save(); } });
  const HELP = [
    ['Taking orders', 'Each customer shows a shape, a material and a price. Accept, decline, or ask for more once. You must take the last order or restart the line.'],
    ['Moving the tools', 'Hold and drag anywhere. Chisels, sandpaper and brush move as far as you drag, and stay put when you let go. Up is towards the piece. Arrow keys and Space also work.'],
    ['Carving', 'Stop at the guide line. White means keep cutting, green is right, red is too deep. If you cut right through, the short end falls off.'],
    ['Painting', 'Pick a colour from the side. Colours in the order come first and have a dot. Press the piece and slide left or right: the can sprays from below, right where your finger is.'],
    ['Finishing', 'Sand until smooth and no more, because sanding a smooth spot wears it away and spoils the shape. Match the paint to the coloured bar, stamp stencils above the arrow, then varnish or polish.'],
    ['Pay and reputation', 'Your score sets the pay, tips and reputation. Collectors want 80 or more. Rushed customers pay extra if you beat the timer.'],
    ['Lines and days', 'Each day has four lines, and each line pays more than the last. Every order you deliver in one sitting also raises what the next customers pay. Reloading the game brings prices back to normal. New shapes arrive until day 11.'],
    ['Auction', 'Sell pieces you kept or made yourself. Set a minimum price if you like. You can also bid on materials, special paint and crates.'],
    ['Supplies', 'Buy tools, paints, stencils and decor at any time. Customers only ask for stencils and paints you own, so buying more brings new designs.'],
    ['Quick or perfect', 'A score of 60 earns the full price, so quick work is fine. 75 adds tips. 90 or more builds a streak, and 97 or more is a masterpiece that pays 25% extra for your work. Only rushed customers have a timer.'],
    ['Perfect streaks', 'Score 90 or more on customer orders in a row. From the second one, each adds 10% to the pay for your work, up to 50%. A lower score resets it. Declining does not.'],
    ['Surprises', 'Some blanks hide something. A knot is hard to cut but pays extra. A crack costs 8 points unless you fill it with gold, which then pays extra. Gems and coins are yours to keep.'],
    ['Radioactive metals', 'Your badge fills while you work. At 100% the piece loses 15 points. The Lead screen slows it down.'],
  ];
  ACT.help = () => modal('How to play', HELP.map(([h, t], i) => `<details class="help" ${i ? '' : 'open'}><summary>${h}</summary><p>${t}</p></details>`).join(''), { w: 520, side: '<button class="btn" data-a="close">Done</button>' });
  ACT.newgame = () => modal('Start a new game?', '<p>This erases your shop, money and stock.</p><div class="row"><button class="btn red" data-a="newYes">Erase and start again</button><button class="btn" data-a="close">Cancel</button></div>', { w: 440 });
  ACT.newYes = () => { closeModal(); au = null; mode = 'busy'; fadeTo(() => { C.end(); A.loop('crowd', 0); Hall.clearShow(); el.dock.hidden = el.ref.hidden = el.title.hidden = true; hint(''); TR.newGame(); TR.clearThumbs(); TR.startDay(); openDay(); }); };
  function title() {
    el.title.innerHTML = `<h1>Turner's<br>Row</h1><p>Run a woodturning shop. Choose your orders, shape them on the lathe, and sell your best work at auction.</p><div class="row"><button class="btn go" data-a="play">${TR.hasSave ? 'Continue day ' + S().day : 'Open the shop'}</button><button class="btn" data-a="help">How to play</button>${TR.hasSave ? '<button class="btn" data-a="newgame">New game</button>' : ''}</div>`;
    el.title.hidden = false; Shop.refreshDecor(); Shop.setQueue([0, 1, 2, 3].map(TR.makeLook), true); Shop.people.forEach((p) => p.mood('happy')); setMode('title');
  }
  ACT.play = () => {
    if (mode !== 'title') return; mode = 'busy';
    fadeTo(() => { el.title.hidden = true; const s = S(); if (s.phase === 'evening' && s.line) evening(); else { if (!s.line || s.idx >= s.line.length) TR.startDay(); openDay(); } });
  };

  /* ---------- input ---------- */
  const ray = new T.Raycaster(), v2 = new T.Vector2(), pl = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3(), keys = {};
  const grab = new T.Vector3();
  function toWorld(e) { v2.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)); ray.setFromCamera(v2, cam); return !!ray.ray.intersectPlane(pl, hit); }
  let pid = null;
  el.view.addEventListener('pointerdown', (e) => {
    A.start(); if (e.button > 1 || pid !== null) return; e.preventDefault(); const ok = toWorld(e);
    if (mode === 'craft') {
      pid = e.pointerId; try { el.view.setPointerCapture(pid); } catch (x) { /* synthetic pointer */ }
      grab.copy(hit); if (C.stepId() === 'stencil') { if (ok) C.ptr.x = hit.x; } else if (C.stepId() === 'paint') { if (ok) C.sprayTo(hit.x, true); } else C.ptr.down = true;
    } else if (mode === 'shop' || mode === 'evening' || mode === 'show') { if (!Shop.tryPet(ray)) { const r = Shop.tryBell(ray); if (r === 'egg') { S().duck = true; earn(100); TR.save(); toast('You found the golden egg! 100 coins and a new friend.'); } } }
  });
  el.view.addEventListener('pointermove', (e) => {
    if (mode !== 'craft' || !toWorld(e)) return;
    if (C.stepId() === 'stencil') { if (pid === null || e.pointerId === pid) C.ptr.x = hit.x; return; }
    if (e.pointerId !== pid) return; /* hovering leaves the tool where it is */
    if (C.stepId() === 'paint') { C.sprayTo(hit.x); return; }
    C.nudge(hit.x - grab.x, -(hit.y - grab.y) / TR.RB); grab.copy(hit);
  });
  const up = (e) => { if (e.pointerId !== pid) return; pid = null; if (mode !== 'craft') return; if (C.stepId() !== 'stencil') { C.release(); if (C.stepId() === 'paint') C.sprayHome(); } else if (e.type === 'pointerup') { C.stamp(); meterT = 0; } };
  el.view.addEventListener('pointerup', up); el.view.addEventListener('pointercancel', up); el.view.addEventListener('contextmenu', (e) => e.preventDefault()); el.view.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
  addEventListener('blur', () => { pid = null; C.release(); Object.keys(keys).forEach((k) => delete keys[k]); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.modal.hidden) { closeModal(); return; }
    if (e.key === 'Tab' && !el.modal.hidden) { const f = [...el.modal.querySelectorAll('button:not(:disabled), input')]; if (f.length) { const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } return; }
    if (mode !== 'craft' || !el.modal.hidden || (e.code === 'Space' && document.activeElement && document.activeElement.tagName === 'BUTTON')) return;
    if (/^Arrow/.test(e.key) || e.code === 'Space') { e.preventDefault(); if (e.code === 'Space' && !e.repeat) { A.start(); if (C.stepId() === 'stencil') { C.stamp(); meterT = 0; } else C.ptr.down = true; } keys[e.code === 'Space' ? 'Space' : e.key] = true; }
  });
  addEventListener('keyup', (e) => { delete keys[e.key]; if (e.code === 'Space') { delete keys.Space; C.release(); } });

  /* ---------- main loop ---------- */
  let lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (TR.touch && t - lastT < 10) return; /* 60 pictures a second is plenty on a 120 Hz phone, and keeps it cool */
    pace(t - lastT); const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t; clockT += dt;
    const k = snapCam ? 1 : Math.min(1, dt * 5); snapCam = false; if (k === 1) { cur.pos.copy(VIEW.pos); cur.look.copy(VIEW.look); } else { cur.pos.lerp(VIEW.pos, k); cur.look.lerp(VIEW.look, k); } cam.position.copy(cur.pos); cam.lookAt(cur.look);
    let sc = Shop.scene;
    if (C.active && C.piece && !el.dock.hidden) {
      sc = C.scene;
      if (mode === 'craft' && el.modal.hidden) { const v = dt * 1.5, k = (q) => (keys[q] ? 1 : 0); C.nudge((k('ArrowRight') - k('ArrowLeft')) * v, (k('ArrowDown') - k('ArrowUp')) * v * 0.6); C.update(dt); if (C.piece) meter(dt); if (redock && !C.ptr.down) { redock = false; dock(); } }
      else A.quiet();
    } else if (mode === 'hall') { sc = Hall.scene; Hall.update(dt); } else Shop.update(dt, clockT);
    /* shadows are the second-dearest part: phones redraw them every second or third picture */
    if (level) { renderer.shadowMap.autoUpdate = false; if (sc !== lastSc || ++ticks % (level > 1 ? 3 : 2) === 0) renderer.shadowMap.needsUpdate = true; } lastSc = sc;
    renderer.render(sc, cam);
  }
  /* prepare the lathe while the title shows, so the first order opens without a hitch */
  function warm() { if (C.piece) return; const p = new TR.Piece('pine', 8, 4); C.scene.add(p.mesh); renderer.compile(C.scene, cam); C.scene.remove(p.mesh); renderer.compile(Hall.scene, cam); warm.keep = p; }
  function boot() {
    try { renderer = new T.WebGLRenderer({ canvas: el.view, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.body.innerHTML = '<p style="color:#fff;padding:40px;font-size:18px">This game needs WebGL. Turn on hardware acceleration in your browser settings, then reload the page.</p>'; return; }
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; cam = new T.PerspectiveCamera(38, 1, 0.1, 80);
    TR.load(); const env = TR.makeEnv(renderer); Shop.build(env); Hall.build(env); C.build(env); addEventListener('resize', resize); resize(); title(); requestAnimationFrame(frame); setTimeout(warm, 600);
    TR.debug = { get mode() { return mode; }, get au() { return au; }, get level() { return level; }, pace, renderer, cam, ACT, evening };
  }
  boot();
})();
