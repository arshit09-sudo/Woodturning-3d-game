/* Turner's Row: game data, saved state and order generation */
(function () {
  'use strict';
  const TR = (window.TR = window.TR || {});

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  TR.util = { rnd, pick, clamp, shuffle };

  /* number of profile samples along a piece */
  const N = (TR.N = 240);

  /* Materials. cost = price of one blank, tier = which line asks for it (1 poorest, 4 richest),
     hard = cutting speed compared with pine, rad = radiation dose per second. */
  const wood = (name, cost, tier, hard, a, b, f) => ({ name, kind: 'wood', cost, tier, hard, a, b, f });
  const metal = (name, kind, cost, tier, hard, a, b, x) => Object.assign({ name, kind, metal: true, cost, tier, hard, a, b, f: 8 }, x);
  TR.WOODS = {
    pine: wood('Pine', 0, 1, 1, '#dcb67c', '#b07f45', 7),
    birch: wood('Birch', 5, 1, 0.95, '#ecd9b4', '#cfae7c', 5),
    ash: wood('Ash', 7, 1, 0.9, '#dcc59c', '#a98a5c', 12),
    beech: wood('Beech', 7, 1, 0.9, '#d9a97c', '#b98357', 6),
    oak: wood('Oak', 8, 1, 0.85, '#bf9560', '#855d34', 11),
    maple: wood('Maple', 12, 1, 0.85, '#ecd6ae', '#c9a471', 5),
    cherry: wood('Cherry', 14, 1, 0.9, '#ad6540', '#793d23', 8),
    walnut: wood('Walnut', 20, 2, 0.88, '#745038', '#3d281a', 9),
    mahogany: wood('Mahogany', 24, 2, 0.9, '#8c4429', '#562415', 7),
    teak: wood('Teak', 28, 2, 0.85, '#a5743f', '#664321', 9),
    padauk: wood('Padauk', 45, 2, 0.8, '#b5441f', '#651f11', 12),
    rosewood: wood('Rosewood', 50, 2, 0.78, '#6a3024', '#2c1310', 10),
    olive: wood('Olivewood', 60, 3, 0.8, '#cba95f', '#6a4820', 6),
    zebra: wood('Zebrawood', 75, 3, 0.78, '#d0ab6f', '#392516', 16),
    lignum: wood('Lignum vitae', 85, 3, 0.6, '#6f6a3a', '#33301a', 9),
    purple: wood('Purpleheart', 90, 3, 0.72, '#713a6c', '#401a43', 7),
    ebony: wood('Ebony', 130, 3, 0.65, '#342e2a', '#131010', 10),
    aluminium: metal('Aluminium', 'metal', 15, 1, 0.75, '#d3d6d9', '#b9bdc1'),
    steel: metal('Stainless steel', 'metal', 30, 2, 0.5, '#b4b7ba', '#94989c'),
    brass: metal('Brass', 'metal', 40, 2, 0.68, '#d9b75e', '#b8923c'),
    copper: metal('Copper', 'metal', 45, 2, 0.66, '#d98a63', '#b56843'),
    bronze: metal('Bronze', 'metal', 48, 2, 0.62, '#b5824a', '#8d6032'),
    titanium: metal('Titanium', 'metal', 140, 3, 0.45, '#a9a6a1', '#8b8884'),
    silver: metal('Silver', 'precious metal', 220, 3, 0.72, '#eceae4', '#d2d0ca'),
    cerium: metal('Cerium', 'rare earth', 110, 3, 0.72, '#b3b0a4', '#8f8c80'),
    lanthanum: metal('Lanthanum', 'rare earth', 120, 3, 0.74, '#bfc0bd', '#9a9c9a'),
    neodymium: metal('Neodymium', 'rare earth', 190, 3, 0.62, '#b4aebb', '#8b8494'),
    samarium: metal('Samarium', 'rare earth', 210, 3, 0.62, '#c0b9a6', '#998f7a'),
    yttrium: metal('Yttrium', 'rare earth', 230, 3, 0.6, '#c3c8cb', '#9da3a7'),
    gadolinium: metal('Gadolinium', 'rare earth', 240, 3, 0.6, '#bcc0b8', '#969b92'),
    dysprosium: metal('Dysprosium', 'rare earth', 420, 4, 0.58, '#c6c8cf', '#a0a3ac'),
    europium: metal('Europium', 'rare earth', 480, 4, 0.8, '#cdbf8e', '#a59564'),
    terbium: metal('Terbium', 'rare earth', 560, 4, 0.6, '#bfcac2', '#97a59b'),
    lutetium: metal('Lutetium', 'rare earth', 900, 4, 0.52, '#cfd0d3', '#a8aaae'),
    palladium: metal('Palladium', 'precious metal', 1100, 4, 0.62, '#dad7cf', '#bab7af'),
    platinum: metal('Platinum', 'precious metal', 1200, 4, 0.58, '#e2e0da', '#c5c3bd'),
    gold: metal('Gold', 'precious metal', 1400, 4, 0.75, '#ffcf57', '#e0a52c'),
    thorium: metal('Thorium', 'radioactive', 620, 4, 0.62, '#9c9d9b', '#6f7170', { rad: 0.45 }),
    uranium: metal('Uranium', 'radioactive', 700, 4, 0.5, '#7f837c', '#54584f', { rad: 0.55 }),
    radium: metal('Radium', 'radioactive', 1600, 4, 0.75, '#c9cfcb', '#9aa39e', { rad: 0.95, glow: '#063529' }),
    plutonium: metal('Plutonium', 'radioactive', 2200, 4, 0.6, '#a9a39c', '#77716a', { rad: 1.1, glow: '#240802' }),
  };
  TR.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  TR.LINES = 4; /* lines of customers in one day */
  /* Every order delivered in one sitting raises what the next customers pay for your work.
     It is deliberately not saved, so a reload or a new game starts from normal prices again. */
  const PAY_STEP = 0.06;
  TR.session = { served: 0, atLine: 0 };
  TR.pay = (o) => { const c = TR.WOODS[o.wood].cost; return c + Math.round((o.price - c) * (1 + TR.session.served * PAY_STEP)); };
  TR.rushTime = (o) => Math.round(110 * (1 + (1 - TR.WOODS[o.wood].hard) * 0.9) + 25 * (TR.state.up.motor || 0));

  TR.PAINTS = {
    white: { name: 'White', hex: '#f6f3ea' },
    red: { name: 'Red', hex: '#cf2f2b' },
    blue: { name: 'Blue', hex: '#2560c4' },
    yellow: { name: 'Yellow', hex: '#f4bf1d' },
    green: { name: 'Green', hex: '#2f8f4a' },
    black: { name: 'Black', hex: '#23232a' },
    orange: { name: 'Orange', hex: '#ee7420' },
    teal: { name: 'Teal', hex: '#159a96' },
    pink: { name: 'Pink', hex: '#ee7fa6' },
    navy: { name: 'Navy', hex: '#1c2c5e' },
    plum: { name: 'Plum', hex: '#7c2c69' },
    mint: { name: 'Mint', hex: '#9adbb8' },
    brown: { name: 'Brown', hex: '#7a4a2a' },
    purple: { name: 'Purple', hex: '#7d3fc0' },
    sky: { name: 'Sky blue', hex: '#6cbcf0' },
    grey: { name: 'Grey', hex: '#83888f' },
    cream: { name: 'Cream', hex: '#f0d9a4' },
    peach: { name: 'Peach', hex: '#ffb08a' },
    lilac: { name: 'Lilac', hex: '#c0a2e8' },
    terracotta: { name: 'Terracotta', hex: '#b4553a' },
    olive: { name: 'Olive', hex: '#7d7f2e' },
    sand: { name: 'Sand', hex: '#c9a56c' },
    crimson: { name: 'Crimson', hex: '#8e1230' },
    emerald: { name: 'Emerald', hex: '#0b6148' },
    turquoise: { name: 'Turquoise', hex: '#3fd6d0' },
    hotpink: { name: 'Hot pink', hex: '#ff2f9a' },
    lime: { name: 'Lime', hex: '#a4e622' },
    electric: { name: 'Electric blue', hex: '#1f8fff' },
    gold: { name: 'Gold leaf', hex: '#d9a520', special: true },
    silver: { name: 'Silver leaf', hex: '#b9c0c7', special: true },
    copperleaf: { name: 'Copper leaf', hex: '#c8693a', special: true },
  };

  TR.STENCILS = {
    dots: 'Dots', waves: 'Waves', diamonds: 'Diamonds', stars: 'Stars',
    leaves: 'Leaves', hearts: 'Hearts', key: 'Greek key', scales: 'Scales',
    chevron: 'Chevrons', checks: 'Checks', rope: 'Rope', flowers: 'Flowers', moons: 'Moons', snow: 'Snowflakes', paws: 'Paw prints',
  };

  /* Points run from the base (0) to the top (1); radius is a share of the blank. */
  TR.SHAPES = {
    rollingpin: { name: 'Rolling pin', lv: 1, value: 26, cuts: [0.18, 0.4, 0.6, 0.82],
      p: [[0, .24], [.03, .32], [.12, .3], [.17, .3], [.2, .8], [.5, .84], [.8, .8], [.83, .3], [.88, .3], [.97, .32], [1, .24]] },
    pawn: { name: 'Chess pawn', lv: 1, value: 28, cuts: [0.16, 0.3, 0.62],
      p: [[0, .84], [.1, .86], [.14, .8], [.18, .6], [.3, .46], [.5, .32], [.6, .3], [.62, .52], [.66, .52], [.68, .34], [.74, .5], [.83, .58], [.92, .48], [1, .16]] },
    bat: { name: 'Baseball bat', lv: 1, value: 24, cuts: [0.3, 0.55, 0.86],
      p: [[0, .5], [.05, .66], [.25, .7], [.45, .58], [.65, .4], [.85, .3], [.93, .3], [.95, .46], [.99, .46], [1, .4]] },
    egg: { name: 'Easter egg', lv: 1, value: 22, cuts: [0.25, 0.42, 0.6, 0.78],
      p: [[0, .2], [.05, .5], [.15, .76], [.32, .92], [.5, .88], [.7, .74], [.86, .54], [.95, .34], [1, .14]] },
    vase: { name: 'Bud vase', lv: 1, value: 32, cuts: [0.14, 0.32, 0.55, 0.8],
      p: [[0, .5], [.05, .54], [.12, .52], [.32, .86], [.48, .8], [.68, .42], [.8, .32], [.9, .38], [1, .58]] },
    pin: { name: 'Bowling pin', lv: 2, value: 30, cuts: [0.45, 0.62, 0.72],
      p: [[0, .46], [.1, .62], [.3, .86], [.48, .7], [.65, .36], [.72, .34], [.84, .48], [.93, .44], [1, .16]] },
    top: { name: 'Spinning top', lv: 2, value: 30, cuts: [0.24, 0.42, 0.6],
      p: [[0, .12], [.06, .2], [.24, .56], [.4, .9], [.5, .92], [.58, .7], [.64, .26], [.7, .2], [.9, .2], [.93, .3], [1, .24]] },
    bottle: { name: 'Bottle', lv: 2, value: 34, cuts: [0.12, 0.46, 0.66, 0.88],
      p: [[0, .66], [.03, .72], [.45, .74], [.56, .62], [.66, .34], [.86, .28], [.88, .38], [.96, .38], [1, .32]] },
    mill: { name: 'Pepper mill', lv: 2, value: 38, cuts: [0.14, 0.34, 0.6, 0.74],
      p: [[0, .7], [.1, .72], [.14, .56], [.34, .4], [.52, .5], [.6, .64], [.63, .64], [.66, .4], [.74, .62], [.84, .64], [.92, .4], [.95, .24], [1, .18]] },
    goblet: { name: 'Goblet', lv: 3, value: 44, cuts: [0.1, 0.46, 0.76],
      p: [[0, .7], [.04, .7], [.09, .4], [.18, .22], [.3, .28], [.34, .28], [.4, .2], [.46, .3], [.58, .7], [.76, .8], [.92, .74], [1, .7]] },
    lamp: { name: 'Lamp base', lv: 3, value: 42, cuts: [0.12, 0.5, 0.68],
      p: [[0, .88], [.08, .88], [.11, .6], [.2, .66], [.35, .8], [.5, .56], [.6, .3], [.66, .34], [.69, .56], [.74, .56], [.77, .3], [.92, .26], [1, .26]] },
    mushroom: { name: 'Mushroom', lv: 3, value: 36, cuts: [0.22, 0.5, 0.74],
      p: [[0, .36], [.08, .46], [.25, .42], [.46, .32], [.5, .34], [.53, .88], [.6, .92], [.74, .78], [.88, .5], [.96, .26], [1, .12]] },
    leg: { name: 'Table leg', lv: 4, value: 50, cuts: [0.1, 0.3, 0.62, 0.78],
      p: [[0, .3], [.07, .44], [.12, .28], [.16, .46], [.2, .46], [.24, .34], [.45, .5], [.62, .66], [.66, .4], [.7, .64], [.75, .64], [.79, .42], [.82, .8], [1, .8]] },
    hourglass: { name: 'Hourglass', lv: 4, value: 48, cuts: [0.12, 0.5, 0.88],
      p: [[0, .84], [.09, .84], [.12, .6], [.24, .7], [.36, .5], [.5, .16], [.64, .5], [.76, .7], [.88, .6], [.91, .84], [1, .84]] },
    bishop: { name: 'Chess bishop', lv: 4, value: 54, cuts: [0.14, 0.26, 0.6, 0.7],
      p: [[0, .8], [.09, .82], [.13, .58], [.17, .64], [.22, .46], [.4, .3], [.56, .26], [.59, .5], [.63, .5], [.66, .3], [.75, .46], [.86, .34], [.91, .16], [.95, .2], [1, .14]] },
    rocket: { name: 'Toy rocket', lv: 4, value: 46, cuts: [0.16, 0.36, 0.62, 0.78],
      p: [[0, .5], [.08, .36], [.14, .36], [.17, .74], [.26, .72], [.4, .72], [.62, .68], [.78, .5], [.92, .24], [1, .12]] },
    dipper: { name: 'Honey dipper', lv: 5, value: 52, cuts: [0.12, 0.44],
      p: [[0, .4], [.06, .62], [.09, .62], [.115, .34], [.145, .34], [.17, .7], [.2, .7], [.225, .36], [.255, .36], [.28, .7], [.31, .7], [.335, .34], [.365, .34], [.39, .58], [.42, .54], [.46, .2], [.9, .2], [.95, .3], [1, .2]] },
    queen: { name: 'Chess queen', lv: 5, value: 62, cuts: [0.12, 0.24, 0.62, 0.74],
      p: [[0, .84], [.08, .86], [.12, .62], [.16, .7], [.2, .5], [.4, .3], [.58, .25], [.61, .5], [.64, .5], [.67, .32], [.7, .42], [.73, .32], [.86, .56], [.9, .52], [.92, .24], [.96, .24], [1, .12]] },
    pear: { name: 'Pear', lv: 1, value: 24, cuts: [0.3, 0.55, 0.88],
      p: [[0, .2], [.05, .56], [.2, .88], [.36, .86], [.55, .56], [.72, .46], [.84, .34], [.88, .14], [1, .12]] },
    acorn: { name: 'Acorn', lv: 2, value: 26, cuts: [0.3, 0.56, 0.86],
      p: [[0, .12], [.06, .3], [.2, .6], [.4, .74], [.54, .74], [.56, .9], [.68, .86], [.8, .56], [.86, .2], [1, .16]] },
    candle: { name: 'Candlestick', lv: 2, value: 34, cuts: [0.14, 0.4, 0.8],
      p: [[0, .86], [.07, .86], [.12, .4], [.2, .26], [.3, .34], [.4, .5], [.5, .32], [.68, .24], [.8, .3], [.84, .56], [.88, .56], [.9, .36], [1, .36]] },
    mallet: { name: 'Mallet', lv: 2, value: 30, cuts: [0.3, 0.54],
      p: [[0, .26], [.04, .32], [.2, .28], [.38, .24], [.52, .26], [.545, .8], [.6, .86], [.92, .86], [.97, .8], [1, .7]] },
    snowman: { name: 'Snowman', lv: 3, value: 34, cuts: [0.44, 0.72, 0.9],
      p: [[0, .4], [.05, .68], [.2, .9], [.36, .72], [.44, .42], [.5, .58], [.59, .66], [.68, .48], [.72, .3], [.77, .42], [.84, .46], [.89, .4], [.9, .5], [.92, .5], [.93, .3], [1, .3]] },
    bell: { name: 'Hand bell', lv: 3, value: 36, cuts: [0.12, 0.44, 0.56],
      p: [[0, .92], [.06, .9], [.14, .74], [.3, .62], [.42, .5], [.48, .22], [.53, .2], [.62, .3], [.78, .32], [.9, .24], [.94, .32], [1, .2]] },
    dumbbell: { name: 'Dumbbell', lv: 3, value: 32, cuts: [0.28, 0.72],
      p: [[0, .66], [.03, .76], [.24, .76], [.27, .7], [.29, .24], [.5, .3], [.71, .24], [.73, .7], [.76, .76], [.97, .76], [1, .66]] },
    spool: { name: 'Thread spool', lv: 3, value: 30, cuts: [0.2, 0.5, 0.8],
      p: [[0, .84], [.13, .84], [.2, .5], [.3, .46], [.7, .46], [.8, .5], [.87, .84], [1, .84]] },
    bulb: { name: 'Light bulb', lv: 4, value: 40, cuts: [0.34, 0.5],
      p: [[0, .2], [.04, .34], [.08, .4], [.12, .36], [.16, .42], [.2, .36], [.24, .42], [.28, .38], [.34, .44], [.5, .7], [.68, .9], [.84, .78], [.95, .44], [1, .16]] },
    rook: { name: 'Chess rook', lv: 4, value: 50, cuts: [0.14, 0.28, 0.72],
      p: [[0, .82], [.1, .84], [.14, .62], [.18, .68], [.24, .5], [.45, .4], [.68, .4], [.73, .58], [.78, .62], [.98, .62], [1, .56]] },
    finial: { name: 'Curtain finial', lv: 5, value: 48, cuts: [0.18, 0.34, 0.8],
      p: [[0, .44], [.1, .44], [.13, .26], [.18, .52], [.23, .52], [.27, .24], [.34, .36], [.5, .82], [.62, .8], [.76, .46], [.86, .2], [.92, .24], [1, .12]] },
    doll: { name: 'Nesting doll', lv: 5, value: 46, cuts: [0.1, 0.4, 0.62],
      p: [[0, .62], [.03, .7], [.22, .84], [.42, .8], [.58, .58], [.63, .52], [.7, .6], [.8, .64], [.9, .52], [.97, .28], [1, .14]] },
    king: { name: 'Chess king', lv: 6, value: 66, cuts: [0.12, 0.24, 0.6, 0.8],
      p: [[0, .84], [.08, .86], [.12, .62], [.16, .7], [.2, .5], [.4, .32], [.56, .28], [.59, .52], [.62, .52], [.65, .34], [.8, .54], [.82, .46], [.86, .2], [.89, .16], [.92, .26], [.96, .26], [1, .14]] },
    baluster: { name: 'Stair baluster', lv: 6, value: 58, cuts: [0.14, 0.34, 0.66, 0.86],
      p: [[0, .7], [.12, .7], [.15, .4], [.19, .56], [.23, .36], [.36, .6], [.5, .34], [.64, .6], [.77, .36], [.81, .56], [.85, .4], [.88, .7], [1, .7]] },
    microphone: { name: 'Microphone', lv: 6, value: 48, cuts: [0.5, 0.68],
      p: [[0, .22], [.04, .3], [.3, .34], [.6, .44], [.66, .48], [.68, .6], [.71, .6], [.73, .5], [.82, .66], [.9, .62], [.97, .4], [1, .2]] },
    lighthouse: { name: 'Lighthouse', lv: 7, value: 60, cuts: [0.12, 0.3, 0.48, 0.66],
      p: [[0, .84], [.08, .84], [.11, .66], [.4, .5], [.66, .4], [.68, .58], [.72, .58], [.74, .34], [.84, .34], [.86, .48], [.92, .28], [1, .12]] },
    trophy: { name: 'Trophy cup', lv: 7, value: 68, cuts: [0.16, 0.42, 0.7],
      p: [[0, .76], [.12, .76], [.15, .5], [.2, .3], [.28, .2], [.32, .34], [.36, .2], [.42, .3], [.54, .7], [.7, .8], [.9, .72], [.93, .84], [1, .84]] },
    urn: { name: 'Urn', lv: 7, value: 64, cuts: [0.14, 0.4, 0.62, 0.8],
      p: [[0, .56], [.06, .56], [.1, .34], [.16, .3], [.28, .62], [.46, .92], [.6, .84], [.68, .52], [.72, .6], [.76, .66], [.84, .5], [.9, .2], [.94, .26], [1, .14]] },
    pagoda: { name: 'Pagoda', lv: 8, value: 76, cuts: [0.24, 0.5, 0.74],
      p: [[0, .6], [.14, .56], [.16, .94], [.2, .84], [.26, .5], [.38, .46], [.4, .8], [.44, .7], [.5, .42], [.6, .38], [.62, .66], [.66, .56], [.73, .32], [.8, .3], [.82, .5], [.88, .26], [.94, .14], [1, .12]] },
    planet: { name: 'Ringed planet', lv: 9, value: 74, cuts: [0.22, 0.52, 0.62],
      p: [[0, .6], [.06, .6], [.1, .24], [.2, .18], [.25, .34], [.36, .6], [.5, .68], [.53, .68], [.55, .97], [.59, .97], [.61, .68], [.64, .68], [.78, .58], [.92, .34], [1, .14]] },
    sceptre: { name: 'Royal sceptre', lv: 10, value: 88, cuts: [0.1, 0.5, 0.66, 0.86],
      p: [[0, .2], [.03, .36], [.07, .36], [.1, .2], [.28, .24], [.31, .36], [.34, .24], [.5, .22], [.53, .4], [.57, .4], [.6, .24], [.65, .46], [.74, .72], [.82, .5], [.86, .28], [.9, .38], [.95, .34], [1, .12]] },
    totem: { name: 'Totem', lv: 11, value: 92, cuts: [0.16, 0.36, 0.56, 0.78],
      p: [[0, .7], [.13, .74], [.16, .46], [.19, .8], [.26, .88], [.33, .78], [.36, .44], [.39, .66], [.52, .72], [.56, .4], [.59, .82], [.68, .9], [.75, .7], [.78, .4], [.82, .58], [.92, .54], [1, .2]] },
  };

  /* monotone cubic interpolation, so shoulders never overshoot */
  const profCache = {};
  TR.profile = function (id) {
    if (profCache[id]) return profCache[id];
    const p = TR.SHAPES[id].p, n = p.length, d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    const out = new Float32Array(N);
    let k = 0;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      while (k < n - 2 && t > p[k + 1][0]) k++;
      const h = p[k + 1][0] - p[k][0], s = clamp((t - p[k][0]) / h, 0, 1), s2 = s * s, s3 = s2 * s;
      out[i] = clamp((2 * s3 - 3 * s2 + 1) * p[k][1] + (s3 - 2 * s2 + s) * h * m[k] +
        (-2 * s3 + 3 * s2) * p[k + 1][1] + (s3 - s2) * h * m[k + 1], 0.1, 1);
    }
    return (profCache[id] = out);
  };

  /* half = half width; f(q) = how far the edge sits behind the tip, q in -1..1 */
  TR.CHISELS = {
    gouge: { name: 'Gouge', note: 'Round, for curves', half: 0.2, f: (q) => 0.2 * (1 - Math.sqrt(Math.max(0, 1 - q * q))), rate: 1.1 },
    skew: { name: 'Skew', note: 'Pointed, for detail', half: 0.09, f: (q) => 0.09 * Math.abs(q), rate: 1.0 },
    parting: { name: 'Parting tool', note: 'Narrow and flat', half: 0.055, f: () => 0, rate: 0.95 },
    rougher: { name: 'Roughing gouge', note: 'Clears wood quickly', half: 0.36, f: (q) => 0.05 * q * q, rate: 1.7, unlock: 900 },
    bead: { name: 'Beading tool', note: 'Leaves a round bead', half: 0.15, f: (q) => 0.11 * (1 - q * q), rate: 1.0, unlock: 1600 },
  };

  TR.UPGRADES = {
    steel: { name: 'Sharper steel', note: 'Chisels cut 25% faster per level', costs: [400, 2200, 7500] },
    stop: { name: 'Depth stop', note: 'Slows the chisel once you reach the line', costs: [1200, 6000] },
    block: { name: 'Bigger sanding block', note: 'Sands and varnishes a wider strip', costs: [350, 2500] },
    nozzle: { name: 'Fine paint nozzle', note: 'Crisper paint edges', costs: [1800] },
    carbide: { name: 'Carbide tips', note: 'Metals cut 30% faster per level', costs: [2000, 8000, 24000] },
    shield: { name: 'Lead screen', note: 'Radiation builds up 35% slower per level', costs: [4000, 15000] },
    motor: { name: 'Rush-hour motor', note: '25 more seconds on rush orders', costs: [1500, 6500] },
  };
  TR.DECOR = {
    rug: { name: 'Woven rug', cost: 600, tip: 3 },
    plants: { name: 'Potted plants', cost: 1400, tip: 4 },
    radio: { name: 'Old radio', cost: 2800, tip: 5 },
    lamps: { name: 'Pendant lamps', cost: 5000, tip: 6 },
    cat: { name: 'Shop cat', cost: 9000, tip: 9, note: 'Click the cat to pet it.' },
    sign: { name: 'Gilded sign', cost: 18000, tip: 12 },
  };
  TR.PAINT_PACKS = {
    warm: { name: 'Orange, pink and plum', items: ['orange', 'pink', 'plum'], cost: 500 },
    cool: { name: 'Teal, navy and mint', items: ['teal', 'navy', 'mint'], cost: 900 },
    pastel: { name: 'Cream, peach and lilac', items: ['cream', 'peach', 'lilac'], cost: 1500 },
    earth: { name: 'Terracotta, olive and sand', items: ['terracotta', 'olive', 'sand'], cost: 2400 },
    jewel: { name: 'Crimson, emerald and turquoise', items: ['crimson', 'emerald', 'turquoise'], cost: 3800 },
    neon: { name: 'Hot pink, lime and electric blue', items: ['hotpink', 'lime', 'electric'], cost: 6000 },
  };
  TR.STENCIL_COST = { diamonds: 250, stars: 400, leaves: 600, hearts: 850, key: 1200, rope: 1600, flowers: 2100, scales: 2700, moons: 3400, snow: 4200, paws: 5200 };

  /* ---------- saved state ---------- */
  const KEY = 'turnersrow.v1';
  const BASIC = ['white', 'red', 'blue', 'yellow', 'green', 'black', 'brown', 'purple', 'sky', 'grey'];
  const fresh = () => ({
    v: 1, day: 1, money: 40, rep: 1, phase: 'day', line: null, idx: 0,
    lineNo: 1, lineMax: 0, lineBase: 0, blanks: {}, paints: BASIC.slice(),
    stencils: ['dots', 'waves', 'chevron', 'checks'], chisels: ['gouge', 'skew', 'parting'],
    up: {}, decor: [], stock: [], trend: null, lots: null, salesLeft: 3,
    today: { earned: 0, served: 0, turned: 0, best: 0 }, made: 0, duck: false, streak: 0, bestStreak: 0, seen: {}, snap: null, nid: 1,
  });
  TR.settings = { sfx: true, music: true, tips: true, sfxVol: 0.8, musicVol: 0.6 };
  TR.state = fresh();
  TR.hasSave = false;
  TR.save = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(TR.state));
      localStorage.setItem(KEY + '.set', JSON.stringify(TR.settings));
    } catch (e) { /* storage blocked or full: the game still runs */ }
  };
  TR.load = function () {
    try {
      const st = JSON.parse(localStorage.getItem(KEY + '.set') || 'null');
      if (st) Object.assign(TR.settings, st);
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.v === 1 && typeof s.day === 'number') {
        TR.state = Object.assign(fresh(), s);
        ['chevron', 'checks'].forEach((k) => { if (!TR.state.stencils.includes(k)) TR.state.stencils.push(k); });
        BASIC.forEach((k) => { if (!TR.state.paints.includes(k)) TR.state.paints.push(k); });
        TR.hasSave = true;
      }
    } catch (e) { /* unreadable save: start fresh */ }
  };
  TR.newGame = function () { TR.state = fresh(); TR.session.served = TR.session.atLine = 0; TR.save(); };

  /* a snapshot taken as each line arrives lets a player swap that line for a new one */
  TR.snapshot = function () {
    TR.state.snap = null;
    TR.state.snap = JSON.stringify(TR.state);
  };
  TR.rewindLine = function () {
    const keepId = TR.state.nid, seen = TR.state.seen, snap = TR.state.snap;
    if (snap) TR.state = Object.assign(fresh(), JSON.parse(snap));
    TR.state.nid = keepId; TR.state.seen = seen;
    TR.session.served = TR.session.atLine; /* a restarted line gives back its pay rise too */
    TR.startLine();
  };
  TR.startDay = function () { /* a new day: prices drop back to the first line's level */
    const s = TR.state;
    s.lineNo = 1; s.lineMax = 0;
    s.today = { earned: 0, served: 0, asked: 0, best: 0 };
    TR.startLine();
  };
  TR.nextLine = function () { /* same day, richer customers */
    const s = TR.state;
    s.lineMax = Math.max(s.lineMax, ...s.line.map((o) => o.price));
    s.lineNo++;
    TR.startLine();
  };
  TR.startLine = function () {
    const s = TR.state;
    TR.session.atLine = TR.session.served;
    s.phase = 'day'; s.idx = 0; s.line = null; s.lineBase = s.today.earned;
    s.salesLeft = 3; s.lots = TR.makeLots(); s.trend = makeTrend();
    TR.snapshot();
    s.line = makeLine();
    TR.save();
  };

  function makeTrend() {
    const s = TR.state, k = pick(['paint', 'shape', 'stencil']);
    if (k === 'paint') return { k, id: pick(s.paints) };
    if (k === 'stencil') return { k, id: pick(s.stencils) };
    return { k, id: pick(openShapes()) };
  }
  TR.trendText = function () {
    const t = TR.state.trend;
    if (!t) return '';
    if (t.k === 'paint') return TR.PAINTS[t.id].name + ' paint';
    if (t.k === 'stencil') return TR.STENCILS[t.id] + ' stencils';
    return TR.SHAPES[t.id].name + ' shapes';
  };
  const openShapes = (TR.openShapes = () => Object.keys(TR.SHAPES).filter((k) => TR.SHAPES[k].lv <= TR.state.day));

  /* ---------- customers and orders ---------- */
  const NAMES = ['Asha', 'Milo', 'Priya', 'Tom', 'Noor', 'Greta', 'Ravi', 'June', 'Kofi', 'Lena', 'Arjun', 'Bea', 'Hugo', 'Meera', 'Otis', 'Yuki', 'Dev', 'Clara', 'Ines', 'Sam', 'Farah', 'Theo', 'Rosa', 'Kiran', 'Wen', 'Paola', 'Idris', 'Maud'];
  const SAY = [
    'Could you turn me a {s}? I was thinking {w}.', 'My sister needs a {s} by the weekend.',
    'I saw your window. Do you make a {s} in {w}?', "It's a gift. One {s}, please.",
    'My old {s} snapped. Can you make a new one?', 'I have a spot at home that needs a {s}.',
    'I drew this {s} myself. Can you make it real?', 'One {s} in {w}, just like the picture.',
  ];
  const SAYMAT = {
    metal: ['I want a {s} that lasts. Solid {w}, please.', 'Can your lathe handle {w}? I need a {s}.'],
    'precious metal': ['Money is no problem. A {s} in solid {w}.', 'It is for our anniversary: a {s} in {w}.'],
    'rare earth': ['Our lab needs a {s} turned from {w}.', 'I collect the elements. Next is a {s} in {w}.'],
    radioactive: ['We need a {s} in {w}. Please wear your badge.', 'It is for a sealed museum case: a {s} in {w}.'],
  };
  const SAYVIP = ['I collect fine work. Impress me with this {s}.', 'Only a flawless {s} will do. I pay well for it.'];
  const SAYRUSH = ['I need a {s} fast! My bus is nearly here.', 'Quick, a {s}! The party has already started.'];
  TR.makeLook = () => ({
    skin: pick(['#e6b78c', '#e0ac7e', '#c68a5a', '#9a6239', '#6e4327', '#ecc09c']),
    hair: pick(['#2b1d16', '#4a2c1a', '#8a5325', '#d9a441', '#a83f22', '#8d8d92', '#1b1b22']),
    iris: pick(['#4b3423', '#6b4a2a', '#4f6b7d', '#54693f', '#2f2018']), style: pick(['short', 'bun', 'long', 'curly', 'bald', 'cap', 'beanie']),
    top: pick(['#8c3b30', '#3f5f82', '#b58a3a', '#4e6b52', '#67506f', '#a86a72', '#33415c', '#5f7f80', '#d8d2c4', '#4a4a4d']),
    legs: pick(['#2f3b52', '#4b3a2f', '#37474a', '#5b4a6b']),
    glasses: Math.random() < 0.25, h: rnd(0.9, 1.08), w: rnd(0.9, 1.2), voice: rnd(170, 420),
  });

  function makeBands(shape, day) {
    const own = TR.state.paints.filter((c) => !TR.PAINTS[c].special);
    const cuts = TR.SHAPES[shape].cuts;
    const n = clamp(1 + Math.floor(Math.random() * Math.min(3, 1 + day / 2)), 1, cuts.length);
    const use = shuffle(cuts).slice(0, n).sort((a, b) => a - b);
    const ed = [0].concat(use, [1]), cols = shuffle(own), out = [];
    const bare = Math.random() < 0.35 ? Math.floor(Math.random() * (n + 1)) : -1;
    let ci = 0, prev = null;
    for (let i = 0; i < ed.length - 1; i++) {
      if (i === bare) { prev = null; continue; }
      let c = cols[ci++ % Math.min(3, cols.length)];
      if (c === prev) c = cols[ci++ % Math.min(3, cols.length)];
      out.push({ a: ed[i], b: ed[i + 1], c });
      prev = c;
    }
    return out;
  }
  /* evenly spaced rings in two colours, over part of the piece */
  function makeStripes(shape) {
    const own = shuffle(TR.state.paints.filter((c) => !TR.PAINTS[c].special)), cuts = [0].concat(TR.SHAPES[shape].cuts, [1]);
    const opts = []; for (let i = 0; i < cuts.length; i++) for (let j = i + 1; j < cuts.length; j++) if (cuts[j] - cuts[i] >= 0.28) opts.push([cuts[i], cuts[j]]);
    const [a, b] = pick(opts), n = clamp(Math.floor((b - a) / 0.09), 3, 7), w = (b - a) / n, bare = Math.random() < 0.4, out = [];
    for (let i = 0; i < n; i++) if (!(bare && i % 2)) out.push({ a: a + i * w, b: a + (i + 1) * w, c: own[i % 2] });
    return out;
  }
  function bandAt(bands, u) {
    const b = bands.find((q) => u >= q.a && u <= q.b);
    return b ? b.c : null;
  }
  TR.bandAt = bandAt;
  /* a stencil needs a gently curved, fairly thick stretch to read well */
  function stencilSpot(shape, taken) {
    const r = TR.profile(shape), c = [];
    for (let i = 24; i < N - 24; i += 4) {
      const u = i / (N - 1);
      if (taken.some((t) => Math.abs(t - u) < 0.17)) continue;
      let lo = 9, hi = 0;
      for (let j = i - 13; j <= i + 13; j++) { lo = Math.min(lo, r[j]); hi = Math.max(hi, r[j]); }
      c.push({ u, s: lo - (hi - lo) * 1.6 + Math.random() * 0.08 });
    }
    c.sort((a, b) => b.s - a.s);
    return c.length ? c[0].u : 0.5;
  }

  /* Something hidden in the blank. It is fixed when the order is made, so reloading cannot reroll it. */
  TR.GEMS = [
    { name: 'an amber bead', coins: 35, hex: '#e08a1c', w: 5 }, { name: 'an old gold coin', coins: 60, hex: '#f0c040', w: 4 },
    { name: 'a ruby', coins: 120, hex: '#d0163c', w: 2 }, { name: 'a diamond', coins: 260, hex: '#dff4ff', w: 1 },
  ];
  TR.makeSurprise = function (wood, shape, chance) {
    if (Math.random() > chance) return null;
    const roll = Math.random(), t = TR.WOODS[wood].metal || roll < 0.15 ? 'gem' : roll < 0.6 ? 'knot' : 'crack';
    if (TR.WOODS[wood].metal && Math.random() < 0.8) return null;
    const prof = shape ? TR.profile(shape) : null, ok = [];
    /* only where the design needs real cutting, so careful work always finds it */
    for (let i = 30; i < N - 30; i++) if (!prof || prof[i] < 0.8) ok.push(i);
    if (!ok.length) return null;
    const i = pick(ok), lo = prof ? prof[i] : 0.5, sp = { t, i, r: lo + (1 - lo) * rnd(0.25, 0.7), a: rnd(0, 6.28) };
    if (t === 'gem') { let n = Math.random() * 12; sp.g = TR.GEMS.findIndex((g) => (n -= g.w) < 0); if (sp.g < 0) sp.g = 0; }
    return sp;
  };
  TR.streakBonus = (n) => Math.min(0.5, Math.max(0, n - 1) * 0.1);
  function makeOrder(day, slot, line) {
    const s = TR.state;
    const shapes = openShapes(), newest = shapes.filter((k) => TR.SHAPES[k].lv >= day - 1);
    const shape = Math.random() < 0.5 && newest.length ? pick(newest) : pick(shapes);
    const late = day >= 2 || line >= 2, vip = late && Math.random() < 0.13, rush = !vip && late && Math.random() < 0.18;
    const tier = line > 1 && Math.random() < 0.15 ? line - 1 : line;
    const wood = day === 1 && line === 1 && slot === 0 ? 'pine' : pick(Object.keys(TR.WOODS).filter((k) => TR.WOODS[k].tier === tier));
    const bands = day === 1 && slot === 0 ? [] : Math.random() < (TR.WOODS[wood].metal ? (line > 2 ? 0 : 0.3) : 0.8) ? ((day >= 2 || line >= 2) && Math.random() < 0.28 ? makeStripes(shape) : makeBands(shape, day)) : [];
    const stencils = [];
    const ns = day === 1 ? (slot >= 2 ? 1 : 0) : Math.random() < 0.65 ? (day > 1 && Math.random() < 0.4 ? (day > 4 && Math.random() < 0.4 ? 3 : 2) : 1) : 0;
    const own = s.paints.filter((c) => !TR.PAINTS[c].special);
    for (let i = 0; i < ns; i++) {
      const u = stencilSpot(shape, stencils.map((q) => q.u)), under = bandAt(bands, u);
      stencils.push({ p: pick(s.stencils), c: pick(own.filter((c) => c !== under)), u });
    }
    const w = TR.WOODS[wood], sh = TR.SHAPES[shape];
    /* the price is the material plus your work; harder material and richer lines pay more for the work */
    const work = (sh.value + Math.min(6, bands.length) * 4 + stencils.length * 8) * (1 + s.rep * 0.07) * (1 + (1 - w.hard) * 1.2) * [1, 1.3, 1.6, 2][line - 1] * (vip ? 1.9 : 1) + (rush ? 10 : 0) + w.cost * 0.07;
    const roll = Math.random(), k = roll < 0.28 ? rnd(0.5, 0.75) : roll < 0.78 ? rnd(0.88, 1.12) : rnd(1.2, 1.5);
    const list = vip ? SAYVIP : rush ? SAYRUSH : SAYMAT[w.kind] || SAY;
    return {
      id: s.nid++, name: '', look: TR.makeLook(), shape, wood, bands, stencils, vip, rush, k, sp: day === 1 && line === 1 && slot === 0 ? null : TR.makeSurprise(wood, shape, 0.35),
      price: Math.max(12, Math.round(w.cost + work * k)), work: Math.round(work), haggled: false,
      say: pick(list).replace('{s}', sh.name.toLowerCase()).replace('{w}', w.name.toLowerCase()),
    };
  }
  function makeLine() {
    const s = TR.state, d = s.day, n = Math.min(7, 4 + Math.floor(d / 2)), out = [], names = shuffle(NAMES);
    for (let i = 0; i < n; i++) {
      let o = makeOrder(d, i, s.lineNo);
      /* everyone in this line must pay more than anyone in the line before */
      for (let t = 0; t < 40 && o.price <= s.lineMax; t++) o = makeOrder(d, i, s.lineNo);
      if (o.price <= s.lineMax) { o.price = Math.ceil(s.lineMax * rnd(1.04, 1.2)) + 1; o.k = (o.price - TR.WOODS[o.wood].cost) / o.work; }
      o.name = names[i]; out.push(o);
    }
    return out;
  }

  /* what a finished piece should fetch at auction */
  TR.pieceValue = function (it) {
    const q = Math.pow(it.score / 100, 2), c = TR.WOODS[it.wood].cost;
    let v = (20 + (it.shape ? TR.SHAPES[it.shape].value : 26) * 1.3) * (0.3 + q * 1.2) * (1 + Math.log10(1 + c) * 0.45);
    v += Math.min(4, it.paints.length) * 4 + Math.min(4, it.stencils.length) * 6;
    if (it.paints.some((c) => TR.PAINTS[c] && TR.PAINTS[c].special)) v *= 1.25;
    if (it.sp === 'knot') v *= 1.1; if (it.sp === 'gold') v *= 1.2;
    const t = TR.state.trend;
    if (t && ((t.k === 'paint' && it.paints.includes(t.id)) || (t.k === 'stencil' && it.stencils.includes(t.id)) || (t.k === 'shape' && it.shape === t.id))) v *= 1.4;
    return Math.max(8, Math.round(v + c * (it.left === undefined ? 1 : it.left) * (0.55 + 0.3 * q)));
  };
  TR.tipBonus = () => TR.state.decor.reduce((a, d) => a + TR.DECOR[d].tip, 0);

  TR.makeLots = function () {
    const lim = Math.max(70, TR.state.money * 1.5);
    const rares = shuffle(Object.keys(TR.WOODS).filter((k) => TR.WOODS[k].tier > 1 && TR.WOODS[k].cost <= lim));
    const lots = rares.slice(0, 2).map((w) => ({ k: 'blank', id: w, value: Math.round(TR.WOODS[w].cost * rnd(0.85, 1.15)), done: false }));
    const leaf = ['gold', 'silver', 'copperleaf'].filter((c) => !TR.state.paints.includes(c));
    if (leaf.length && Math.random() < 0.6) lots.push({ k: 'paint', id: leaf[0], value: leaf[0] === 'gold' ? 170 : 130, done: false });
    else lots.push({ k: 'crate', id: 'crate', value: Math.round(rnd(45, 80)), done: false });
    return lots;
  };
})();
