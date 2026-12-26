'use strict';
// ================= utilidades =================
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v); }
function fbm(x, y, s, o = 3) { let t = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += vnoise(x * f, y * f, s + i * 17) * a; n += a; a *= .5; f *= 2; } return t / n; }
let rnd = Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ================= datos: elementos y armas =================
const ELS = ['f', 'h', 'r', 'v', 'l'];
const ELN = { f: 'Fuego', h: 'Hielo', r: 'Rayo', v: 'Viento', l: 'Luz' };
const ELC = { f: '#ff6a3d', h: '#6fd6ff', r: '#ffe14a', v: '#7de38f', l: '#fff1b8' };
const EFX = { f: 'Quemadura: daño extra durante unos segundos', h: 'Congelación: frena al enemigo', r: 'Cadena: el rayo salta a otro enemigo', v: 'Ráfaga: empuja muy lejos', l: 'Luz vital: te cura al golpear' };
const STN = { atq: 'Ataque', f: 'Fuego', h: 'Hielo', r: 'Rayo', v: 'Viento', l: 'Luz', lvl: 'Nivel' };
const TIERN = ['Básica', 'Forjada', 'Elemental', 'Maestra', 'Legendaria'];
const TCAP = [40, 70, 110, 160, 255], TMAXL = [10, 15, 20, 25, 30], TGROW = [1, 1, 2, 2, 3];

const WTYPES = {
  espada: { n: 'Espada', mul: 1, cd: .3, reach: 21, arc: 2.0, kb: 70, d: 'Rápida y equilibrada. Corte en arco frente a ti.' },
  estoque: { n: 'Estoque', mul: .9, cd: .22, reach: 30, arc: .4, kb: 50, line: true, d: 'Estocadas muy rápidas en línea recta. Ideal para golpear sin parar.' },
  mandoble: { n: 'Mandoble', mul: 1.75, cd: .72, reach: 27, arc: 2.8, kb: 170, slow: .45, rad: 22, th: 5, d: 'Espada enorme de dos manos. Lenta, pero barre todo lo que tiene enfrente.' },
  daga: { n: 'Daga', mul: .68, cd: .17, reach: 16, arc: 1.8, kb: 25, crit: .22, slow: .9, rad: 12, th: 2, d: 'Cuchillo veloz con muchos golpes críticos. Casi no frena tus pasos.' },
  hacha: { n: 'Hacha', mul: 1.55, cd: .62, reach: 23, arc: 3.6, kb: 150, slow: .45, rad: 18, th: 4, d: 'Lenta pero brutal. Barrido muy amplio que empuja lejos.' },
  hachadoble: { n: 'Hacha doble', mul: 1.35, cd: .58, reach: 22, arc: 6.28, kb: 110, slow: .5, rad: 19, th: 4, d: 'Giras sobre ti mismo y golpeas a todos los que te rodean.' },
  lanza: { n: 'Lanza', mul: 1.15, cd: .44, reach: 38, arc: .55, kb: 90, line: true, d: 'Estocada de largo alcance que atraviesa a varios enemigos.' },
  alabarda: { n: 'Alabarda', mul: 1.35, cd: .56, reach: 34, arc: 1.5, kb: 120, slow: .55, rad: 28, th: 3, d: 'Asta larga con hoja de hacha: barre de lejos frente a ti.' },
  martillo: { n: 'Martillo', mul: 1.9, cd: .82, reach: 21, arc: 2.4, kb: 200, slow: .4, rad: 18, th: 5, stun: true, d: 'Golpe aplastante que aturde y empuja muy lejos. El más lento de todos.' },
  guadana: { n: 'Guadaña', mul: 1.2, cd: .5, reach: 28, arc: 4.2, kb: 60, slow: .6, rad: 24, th: 2, leech: .04, d: 'Siega en un arco enorme y cada golpe te devuelve un poco de vida.' },
  arco: { n: 'Arco', mul: .95, cd: .5, reach: 0, arc: 0, kb: 30, proj: true, arrow: true, ps: 290, pl: .7, d: 'Dispara flechas rápidas y lejanas. Desde las formas maestras atraviesan enemigos.' },
  ballesta: { n: 'Ballesta', mul: 1.6, cd: .9, reach: 0, arc: 0, kb: 90, proj: true, arrow: true, ps: 360, pl: .65, pierce: true, slow: .5, d: 'Virotes lentos de cargar pero muy fuertes, que atraviesan a varios enemigos.' },
  baculo: { n: 'Báculo', mul: .9, cd: .4, reach: 0, arc: 0, kb: 40, proj: true, d: 'Lanza orbes mágicos a distancia. Ideal para no recibir golpes.' },
};
// plantilla de árbol: 14 nodos por tipo de arma
const TPL = [
  { t: 0, p: [], req: {}, g: {} },
  { t: 1, p: [0], req: { lvl: 4, atq: 14 }, g: { atq: 5 } },
  { t: 1, p: [0], req: { lvl: 4, f: 9 }, g: { atq: 3, f: 5 } },
  { t: 1, p: [0], req: { lvl: 4, h: 9 }, g: { atq: 3, h: 5 } },
  { t: 2, p: [1], req: { lvl: 7, atq: 24, r: 15 }, g: { atq: 6, r: 8 } },
  { t: 2, p: [1], req: { lvl: 7, atq: 24, v: 15 }, g: { atq: 6, v: 8 } },
  { t: 2, p: [2], req: { lvl: 7, f: 28 }, g: { atq: 6, f: 10 } },
  { t: 2, p: [2], req: { lvl: 7, f: 18, l: 12 }, g: { atq: 5, f: 5, l: 6 } },
  { t: 2, p: [3], req: { lvl: 7, h: 28 }, g: { atq: 6, h: 10 } },
  { t: 2, p: [3], req: { lvl: 7, h: 18, v: 12 }, g: { atq: 5, h: 5, v: 6 } },
  { t: 3, p: [4, 5], req: { lvl: 10, atq: 40, r: 35, v: 25 }, g: { atq: 12, r: 10, v: 10 } },
  { t: 3, p: [6, 7], req: { lvl: 10, atq: 40, f: 45, l: 25 }, g: { atq: 12, f: 10, l: 10 } },
  { t: 3, p: [8, 9], req: { lvl: 10, atq: 40, h: 45, v: 25 }, g: { atq: 12, h: 10, v: 10 } },
  { t: 4, p: [10, 11, 12], req: { lvl: 14, atq: 70, f: 30, h: 30, r: 30, v: 30, l: 30 }, g: { atq: 25, f: 15, h: 15, r: 15, v: 15, l: 15 } },
];
const TPOS = [[0, 3.5], [1, .5], [1, 3.5], [1, 6.5], [2, 0], [2, 1], [2, 3], [2, 4], [2, 6], [2, 7], [3, .5], [3, 3.5], [3, 6.5], [4, 3.5]];
const WNAMES = {
  espada: ['Espada de Rama', 'Espada de Hierro', 'Hoja Brasa', 'Hoja Escarcha', 'Filo Trueno', 'Filo Céfiro', 'Hoja Volcán', 'Hoja Aurora', 'Hoja Glaciar', 'Hoja Cierzo', 'Espada Tempestad', 'Espada Solar', 'Espada Ventisca', 'Espada del Alba'],
  hacha: ['Hacha de Leñador', 'Hacha de Acero', 'Hacha Ígnea', 'Hacha Gélida', 'Hacha Rugido', 'Hacha Torbellino', 'Hacha Magma', 'Hacha Fénix', 'Hacha Témpano', 'Hacha Avalancha', 'Gran Hacha Tronante', 'Hacha Sol Naciente', 'Hacha Invierno Eterno', 'Hacha de los Titanes'],
  lanza: ['Lanza de Caña', 'Lanza de Bronce', 'Lanza Fogata', 'Lanza Rocío Helado', 'Lanza Relámpago', 'Lanza Vendaval', 'Lanza Llamarada', 'Lanza Amanecer', 'Lanza Cristal', 'Lanza Nevisca', 'Pica de la Tormenta', 'Pica del Mediodía', 'Pica Boreal', 'Lanza Estelar'],
  daga: ['Daga de Hueso', 'Daga de Acero', 'Daga Ascua', 'Daga Escarcha', 'Daga Chispa', 'Daga Silbo', 'Daga Fogón', 'Daga Lucero', 'Daga Carámbano', 'Daga Ventisca', 'Colmillo de Tormenta', 'Colmillo del Sol', 'Colmillo Boreal', 'Daga del Eclipse'],
  estoque: ['Estoque de Práctica', 'Estoque Templado', 'Estoque Brasa', 'Estoque Rocío', 'Estoque Centella', 'Estoque Céfiro', 'Estoque Hoguera', 'Estoque Aurora', 'Estoque Cristal', 'Estoque Brisa Helada', 'Florete Tempestad', 'Florete Radiante', 'Florete Boreal', 'Estoque del Duelista'],
  mandoble: ['Mandoble Oxidado', 'Mandoble de Acero', 'Mandoble Brasero', 'Mandoble Escarcha', 'Mandoble Tronador', 'Mandoble Vendaval', 'Mandoble Volcánico', 'Mandoble Amanecer', 'Mandoble Glaciar', 'Mandoble Cellisca', 'Gran Hoja Tormenta', 'Gran Hoja Solar', 'Gran Hoja Boreal', 'Mandoble del Coloso'],
  hachadoble: ['Hacha Doble Tosca', 'Hacha Doble de Hierro', 'Bipenne Ígnea', 'Bipenne Gélida', 'Bipenne Trueno', 'Bipenne Remolino', 'Bipenne Magma', 'Bipenne Fénix', 'Bipenne Témpano', 'Bipenne Ventisca', 'Gran Bipenne Tronante', 'Gran Bipenne Solar', 'Gran Bipenne Boreal', 'Bipenne del Ciclón'],
  alabarda: ['Alabarda de Milicia', 'Alabarda de Acero', 'Alabarda Brasa', 'Alabarda Escarcha', 'Alabarda Relámpago', 'Alabarda Céfiro', 'Alabarda Llamarada', 'Alabarda del Alba', 'Alabarda Cristal', 'Alabarda Nevisca', 'Partesana Tormenta', 'Partesana Solar', 'Partesana Boreal', 'Alabarda del Guardián'],
  martillo: ['Mazo de Madera', 'Martillo de Hierro', 'Martillo Fragua', 'Martillo Escarcha', 'Martillo Trueno', 'Martillo Huracán', 'Martillo Magma', 'Martillo Lumbre', 'Martillo Glaciar', 'Martillo Alud', 'Gran Mazo Tronante', 'Gran Mazo Solar', 'Gran Mazo Boreal', 'Martillo de la Primera Forja'],
  guadana: ['Hoz de Campo', 'Guadaña de Acero', 'Guadaña Brasa', 'Guadaña Escarcha', 'Guadaña Centella', 'Guadaña Céfiro', 'Guadaña Ceniza', 'Guadaña Crepúsculo', 'Guadaña Cristal', 'Guadaña Nevisca', 'Segadora de Tormentas', 'Segadora del Ocaso', 'Segadora Boreal', 'Guadaña de la Última Luz'],
  arco: ['Arco de Rama', 'Arco de Tejo', 'Arco Ascua', 'Arco Escarcha', 'Arco Centella', 'Arco Céfiro', 'Arco Llamarada', 'Arco Aurora', 'Arco Glaciar', 'Arco Ventisca', 'Gran Arco Tempestad', 'Gran Arco Solar', 'Gran Arco Boreal', 'Arco del Horizonte'],
  ballesta: ['Ballesta de Caza', 'Ballesta de Hierro', 'Ballesta Ígnea', 'Ballesta Gélida', 'Ballesta Trueno', 'Ballesta Ráfaga', 'Ballesta Volcán', 'Ballesta Lumbre', 'Ballesta Témpano', 'Ballesta Cierzo', 'Arbalesta Tormenta', 'Arbalesta Solar', 'Arbalesta Boreal', 'Ballesta del Juicio'],
  baculo: ['Vara de Aprendiz', 'Báculo de Roble', 'Báculo Brasero', 'Báculo Niebla Fría', 'Báculo Centella', 'Báculo Brisa', 'Báculo Infierno', 'Báculo Candela', 'Báculo Escarcha Viva', 'Báculo Remolino', 'Cetro del Rayo Errante', 'Cetro del Sol', 'Cetro Boreal', 'Cetro del Firmamento'],
};
const WSTART = { espada: { atq: 6 }, hacha: { atq: 8 }, lanza: { atq: 6 }, baculo: { atq: 4, l: 2 }, daga: { atq: 4 }, estoque: { atq: 5 }, mandoble: { atq: 9 }, hachadoble: { atq: 7 }, alabarda: { atq: 7 }, martillo: { atq: 9 }, guadana: { atq: 6, l: 1 }, arco: { atq: 5 }, ballesta: { atq: 7 } };
const WEAP = {};
for (const t in WTYPES) {
  TPL.forEach((n, i) => { WEAP[t + i] = { id: t + i, type: t, i, tier: n.t, name: WNAMES[t][i], parents: n.p.map(p => t + p), children: [], req: n.req, gain: n.g }; });
  TPL.forEach((n, i) => n.p.forEach(p => WEAP[t + p].children.push(t + i)));
}

const ITEMS = {
  pocion: { n: 'Poción', d: 'Recupera 40 PV.', price: 45, heal: 40 },
  elixir: { n: 'Elixir', d: 'Recupera todos los PV.', price: 320, heal: 99999 },
  polvo: { n: 'Polvo de reparación', d: 'Repara por completo el arma que estás mejorando.', price: 70, repair: 1 },
  afilar: { n: 'Piedra de afilar', mat: { atq: 2 }, price: 110 },
  colmillo: { n: 'Colmillo de bestia', mat: { atq: 5 }, price: 480 },
  ascua: { n: 'Ascua', mat: { f: 3 }, price: 150 },
  escarcha: { n: 'Cristal de escarcha', mat: { h: 3 }, price: 150 },
  chispa: { n: 'Chispa', mat: { r: 3 }, price: 150 },
  pluma: { n: 'Pluma de céfiro', mat: { v: 3 }, price: 150 },
  destello: { n: 'Destello', mat: { l: 3 }, price: 150 },
  rubi: { n: 'Rubí ardiente', mat: { f: 7 }, price: 280 },
  zafiro: { n: 'Zafiro gélido', mat: { h: 7 }, price: 280 },
  topacio: { n: 'Topacio tronador', mat: { r: 7 }, price: 280 },
  esmeralda: { n: 'Esmeralda de céfiro', mat: { v: 7 }, price: 280 },
  perla: { n: 'Perla del alba', mat: { l: 7 }, price: 280 },
  prisma: { n: 'Prisma arcoíris', mat: { f: 3, h: 3, r: 3, v: 3, l: 3 }, price: 0 },
  madera: { n: 'Madera', d: 'Para construir en los pueblos. Sale de barriles y cofres.', price: 40 },
  piedra: { n: 'Piedra labrada', d: 'Para construir en los pueblos. Sale de cofres de mazmorra.', price: 60 },
  plano_fuente: { n: 'Plano de fuente', d: 'Permite construir una Fuente del Alba en un pueblo.', price: 0 },
  plano_huerto: { n: 'Plano de huerto', d: 'Permite construir un Huerto en un pueblo.', price: 0 },
  plano_torre: { n: 'Plano de torre', d: 'Permite construir una Torre del vigía en un pueblo.', price: 0 },
  plano_taller: { n: 'Plano de taller', d: 'Permite construir un Taller de forja en un pueblo.', price: 0 },
};
const PLANOS = ['plano_fuente', 'plano_huerto', 'plano_torre', 'plano_taller'];
const SHOP = ['pocion', 'elixir', 'polvo', 'afilar', 'ascua', 'escarcha', 'chispa', 'pluma', 'destello', 'colmillo', 'madera', 'piedra'];
// [arma, precio, desde qué pueblo se vende (0 = Alba)]
const SHOPW = [['espada0', 300, 0], ['daga0', 240, 0], ['hacha0', 450, 0], ['lanza0', 520, 0], ['arco0', 460, 0], ['baculo0', 650, 0], ['estoque0', 400, 1], ['alabarda0', 580, 1], ['mandoble0', 620, 2], ['martillo0', 640, 2], ['hachadoble0', 600, 3], ['ballesta0', 720, 3], ['guadana0', 700, 4]];
const MAXW = 12;
function matDesc(m) { return Object.entries(m).map(([k, v]) => '+' + v + ' ' + STN[k]).join(', '); }
function matCol(m) { const k = Object.keys(m); return k.length > 1 ? '#e8a0ff' : k[0] === 'atq' ? '#c8ccd2' : ELC[k[0]]; }

// ================= enemigos, zonas y jefes =================
const EN = {
  babosa: { n: 'Babosa', hp: 18, atk: 6, spd: 24, xp: 6, g: [0, 2], ai: 'hop', r: 6, aff: { f: 2 }, dr: [['pocion', .06], ['afilar', .05], ['ascua', .05], ['escarcha', .04]] },
  liebre: { n: 'Liebrecuerno', hp: 14, atk: 6, spd: 50, xp: 7, g: [0, 2], ai: 'chase', r: 5, aff: { v: 2 }, dr: [['pluma', .07], ['afilar', .05], ['chispa', .03]] },
  lobo: { n: 'Lobo sombrío', hp: 30, atk: 9, spd: 54, xp: 12, g: [1, 3], ai: 'chase', r: 7, aff: { f: 2, h: .25 }, dr: [['colmillo', .04], ['pluma', .06], ['ascua', .05]] },
  hongo: { n: 'Hongo saltarín', hp: 26, atk: 8, spd: 22, xp: 10, g: [1, 3], ai: 'shoot', r: 6, shot: { c: '#d59cff', s: 70 }, aff: { f: 2, v: .25 }, dr: [['destello', .06], ['pocion', .08]] },
  esqueleto: { n: 'Esqueleto', hp: 40, atk: 12, spd: 34, xp: 18, g: [1, 4], ai: 'shoot', r: 6, shot: { c: '#f3ecd8', s: 85 }, aff: { l: 2, h: .25 }, dr: [['destello', .08], ['chispa', .05], ['afilar', .06]] },
  armadura: { n: 'Armadura errante', hp: 72, atk: 15, spd: 24, xp: 24, g: [2, 5], ai: 'chase', r: 7, aff: { r: 2, f: .25 }, dr: [['chispa', .08], ['topacio', .02], ['colmillo', .04]] },
  murcielago: { n: 'Murciélago', hp: 30, atk: 12, spd: 62, xp: 18, g: [1, 4], ai: 'fly', r: 5, aff: { v: 2 }, dr: [['pluma', .08], ['esmeralda', .02]] },
  golem: { n: 'Gólem de roca', hp: 115, atk: 20, spd: 18, xp: 36, g: [2, 6], ai: 'chase', r: 9, aff: { h: 2, v: .25, r: .25 }, dr: [['escarcha', .06], ['zafiro', .025], ['colmillo', .05]] },
  salamandra: { n: 'Salamandra', hp: 52, atk: 16, spd: 36, xp: 28, g: [2, 5], ai: 'shoot', r: 6, shot: { c: '#ff7a2a', s: 95 }, aff: { h: 2, f: 0 }, dr: [['ascua', .1], ['rubi', .03]] },
  espectro: { n: 'Espectro helado', hp: 62, atk: 18, spd: 38, xp: 34, g: [2, 6], ai: 'flyshoot', r: 6, shot: { c: '#9fe6ff', s: 90 }, aff: { f: 2, h: 0, l: 1.5 }, dr: [['escarcha', .1], ['perla', .025], ['destello', .06]] },
  yeti: { n: 'Yeti', hp: 125, atk: 24, spd: 30, xp: 46, g: [3, 7], ai: 'charge', r: 9, aff: { f: 2, h: 0 }, dr: [['zafiro', .03], ['colmillo', .06], ['elixir', .03]] },
};
const ZK = ['pueblo', 'pradera', 'bosque', 'ruinas', 'cueva', 'cumbres', 'mazmorra', 'santuario'];
const ZONES = {
  pueblo: { n: 'Pueblo de Alba', s: 'Un refugio seguro', lv: [1, 1], en: [], mus: 'pueblo' },
  pradera: { n: 'Pradera Verdeluz', s: 'Nivel recomendado 1 a 5', lv: [1, 4], en: ['babosa', 'liebre', 'babosa'], mus: 'campo' },
  bosque: { n: 'Bosque Susurro', s: 'Nivel recomendado 5 a 9', lv: [4, 8], en: ['lobo', 'hongo', 'lobo'], mus: 'bosque' },
  ruinas: { n: 'Ruinas de Caelmor', s: 'Nivel recomendado 9 a 13', lv: [8, 12], en: ['esqueleto', 'armadura', 'esqueleto'], mus: 'ruinas' },
  cueva: { n: 'Cavernas Hondas', s: 'Nivel recomendado 13 a 17', lv: [12, 16], en: ['murcielago', 'golem', 'salamandra'], mus: 'cueva' },
  cumbres: { n: 'Cumbres Nivaria', s: 'Nivel recomendado 17 a 22', lv: [16, 21], en: ['espectro', 'yeti', 'espectro'], mus: 'cumbres' },
  mazmorra: { n: 'Mazmorra', s: '', lv: [1, 1], en: [], mus: 'mazmorra' },
  santuario: { n: 'Santuario del Alba', s: 'El final del camino', lv: [1, 1], en: [], mus: 'pueblo' },
};
const DNAMES = { 1: 'Madriguera Musgosa', 2: 'Raíces Huecas', 3: 'Cripta de Caelmor', 4: 'Fragua Abismal', 5: 'Palacio de Escarcha' };
const DFL = [12, 10, 11, 12, 14];
const RELICS = [
  { n: 'Brasa Dormida', fl: 6, d: 'Una brasa tibia que nunca se apaga. Guarda el primer calor de la Llama del Alba.' },
  { n: 'Semilla del Primer Árbol', fl: 5, d: 'De este árbol se tallaron los primeros mangos de las armas del valle.' },
  { n: 'Corona Rota de Caelmor', fl: 6, d: 'La corona del último rey de Caelmor, que juró proteger la Llama.' },
  { n: 'Martillo del Forjador', fl: 6, d: 'Con este martillo se forjó el brasero de la Llama del Alba.' },
  { n: 'Lágrima de Escarcha', fl: 7, d: 'Una lágrima helada de Nivaria, de cuando aún era guardiana y no prisionera.' },
];
const ENTR = [];
const TOWNS = [
  { n: 'Pueblo de Alba', x: 22, y: 100, npc: [['elder', 'merel', 'Anciana Merel'], ['shop', 'tobin', 'Tobin el mercader'], ['smith', 'dalia', 'Dalia la herrera']] },
  { n: 'Aldea Musgosa', x: 88, y: 92, npc: [['elder', 'ramiro', 'Abuelo Ramiro'], ['shop', 'nia', 'Nía la buhonera'], ['smith', 'brom', 'Brom el leñador']] },
  { n: 'Puerto de Caelmor', x: 152, y: 102, npc: [['elder', 'ilse', 'Sabia Ilse'], ['shop', 'fenn', 'Fenn el anticuario'], ['smith', 'tova', 'Tova la cantera']] },
  { n: 'Villa Hondura', x: 158, y: 46, npc: [['elder', 'gus', 'Capataz Gus'], ['shop', 'mara', 'Mara la minera'], ['smith', 'orrin', 'Orrin el fundidor']] },
  { n: 'Refugio Nivaria', x: 100, y: 40, npc: [['elder', 'sol', 'Ermitaño Sol'], ['shop', 'kiri', 'Kiri la pastora'], ['smith', 'hald', 'Hald el herrero']] },
];
TOWNS.forEach((t, i) => t.i = i);
const CX = TOWNS[0].x, CY = TOWNS[0].y;
const BOSSES = [
  { id: 'b1', n: 'Rey Gelatino', z: 1, pos: [122, 77], lv: 5, hp: 280, atk: 12, r: 15, kind: 'slimeking', aff: { f: 2 }, pat: ['jump', 'summon', 'ring'], minion: 'babosa', drops: ['ascua', 'escarcha', 'rubi'], col: '#ff6a3d' },
  { id: 'b2', n: 'Raízmadre', z: 2, pos: [16, 72], lv: 9, hp: 560, atk: 16, r: 15, kind: 'tree', aff: { f: 2, h: .25 }, pat: ['ring', 'aimed', 'summon', 'aimed'], minion: 'hongo', fixed: true, drops: ['esmeralda', 'perla', 'pluma'], col: '#9ef07a' },
  { id: 'b3', n: 'Coloso de Caelmor', z: 3, pos: [176, 70], lv: 13, hp: 950, atk: 22, r: 13, kind: 'colossus', aff: { r: 2, l: 1.5 }, pat: ['charge', 'ring', 'aimed', 'charge'], minion: 'esqueleto', drops: ['topacio', 'perla', 'colmillo'], col: '#ffe14a' },
  { id: 'b4', n: 'Sierpe de Magma', z: 4, pos: [96, 133], lv: 17, hp: 1450, atk: 28, r: 12, kind: 'serpent', aff: { h: 2, f: 0 }, pat: ['aimed', 'ring', 'charge', 'aimed'], minion: 'salamandra', drops: ['zafiro', 'rubi', 'topacio'], col: '#ff7a2a' },
  { id: 'b5', n: 'Nivaria, la Dragona Blanca', z: 5, pos: [96, 10], lv: 22, hp: 2300, atk: 34, r: 16, kind: 'dragon', aff: { f: 2, h: 0 }, pat: ['breath', 'ring', 'charge', 'summon', 'breath'], minion: 'espectro', drops: ['rubi', 'perla', 'esmeralda'], col: '#9fe6ff' },
];

// ================= mundo =================
const TS = 16, MW = 192, WH = 144, DH = 60, MH = WH + DH;
const G = new Uint8Array(MW * MH), O = new Uint8Array(MW * MH), Z = new Uint8Array(MW * MH), REACH = new Uint8Array(MW * MH), PATH = new Uint8Array(MW * MH);
// suelo: 0 pasto,1 pasto flores,2 tierra,3 adoquín,4 agua,5 arena,6 pasto oscuro,7 losas,8 suelo cueva,9 muro cueva,10 nieve,11 hielo,12 lava,13 puente,14 suelo de jefe,15 senda nevada
const GSOLID = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1];
// 16 suelo de mazmorra, 17 muro de mazmorra, 18 risco
// 23 sello, 24 altar, 25 pedestal de reliquia
// objetos: 19 escalera abajo, 20 escalera de salida, 21 barril, 22 entrada de mazmorra, 1 árbol,2 ciprés,3 roca,4 pilar,5 muro ruina,6 arbusto,7 pino nevado,8 casa,9 relleno,10 fogata,11 cofre,12 hongo deco,13 puesto,14 yunque,15 cristal,16 matojo,17 flores,18 pilar roto
const OSOLID = [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0];
const ODECO = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const idx = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
function solidT(tx, ty) { if (!inb(tx, ty)) return true; const i = idx(tx, ty); return GSOLID[G[i]] || OSOLID[O[i]]; }
const HOUSES = []; TOWNS.forEach((t, i) => HOUSES.push([t.x - 10, t.y - 6, i % 2, i, 0], [t.x + 7, t.y - 7, (i + 1) % 2, i, 1], [t.x - 11, t.y + 5, (i + 1) % 2, i, 2], [t.x + 8, t.y + 6, i % 2, i, 3]));
const CHESTS = []; // {id,x,y,z,gold,items}

// ======= camino de pueblos: 6 regiones en zigzag separadas por riscos =======
const REG = [{ cx: 0, cy: 1, z: 1 }, { cx: 1, cy: 1, z: 2 }, { cx: 2, cy: 1, z: 3 }, { cx: 2, cy: 0, z: 4 }, { cx: 1, cy: 0, z: 5 }, { cx: 0, cy: 0, z: 7 }];
const DPOS = [[40, 124], [110, 122], [176, 128], [180, 20], [76, 14]];
const GATES = [{ x: 64, y: 96, v: 1 }, { x: 128, y: 110, v: 1 }, { x: 168, y: 72, v: 0 }, { x: 128, y: 30, v: 1 }, { x: 64, y: 48, v: 1 }];
GATES.forEach(g => g.tiles = []);
const ALTAR = [30, 34];
const TOWNMAP = new Uint8Array(MW * MH);
const cellReg = (x, y) => { const cx = Math.min(2, x / 64 | 0), cy = Math.min(1, y / 72 | 0); return REG.findIndex(r => r.cx === cx && r.cy === cy); };
function genWorld() {
  const wr = mulberry(20261225);
  const ridgeTh = (x, y) => 2.6 + fbm(x * .15, y * .15, 41) * 3.2;
  for (let y = 0; y < WH; y++) for (let x = 0; x < MW; x++) {
    const i = idx(x, y), rg = cellReg(x, y); let z = REG[rg].z;
    let ti = -1; TOWNS.forEach((t, k) => { if (Math.hypot(x - t.x, (y - t.y) * 1.15) < 13) ti = k; });
    if (ti >= 0) { z = 0; TOWNMAP[i] = ti + 1; }
    Z[i] = z;
    const n1 = fbm(x * .08, y * .08, 1), n2 = fbm(x * .15, y * .15, 2), r = hash2(x, y, 3), r2 = hash2(x, y, 4);
    let g = 0, o = 0;
    if (z === 0) { g = REG[cellReg(x, y)].z === 5 ? 10 : REG[cellReg(x, y)].z === 4 ? 8 : r < .06 ? 1 : 0; if (r2 < .05 && g < 2) o = 17; else if (r2 < .1 && g < 2) o = 16; }
    else if (z === 1) {
      g = r < .07 ? 1 : 0;
      if (n1 > .69) g = 4; else if (n1 > .655) g = 5; else if (n2 > .72) g = 2;
      if (g < 2) { if (r2 < .028) o = 1; else if (r2 < .045) o = 2; else if (r2 < .055) o = 6; else if (r2 < .062) o = 3; else if (r2 < .16) o = 16; else if (r2 < .2) o = 17; }
    } else if (z === 2) {
      g = 6; if (n1 > .72) g = 4;
      const d = .22 + (n2 - .5) * .9;
      if (g === 6) { if (r2 < d * .5) o = 1; else if (r2 < d) o = 2; else if (r2 < d + .02) o = 6; else if (r2 < d + .06) o = 12; else if (r2 < d + .15) o = 16; }
    } else if (z === 3) {
      g = n2 > .55 ? 7 : (r < .05 ? 1 : 0);
      if (n1 > .74) g = 4;
      const bx = Math.floor(x / 14), by = Math.floor(y / 12), gx = x % 14, gy = y % 12, hb = hash2(bx, by, 11);
      if (g !== 4 && hb < .65 && gx >= 2 && gx <= 11 && gy >= 2 && gy <= 9) {
        const edge = gx === 2 || gx === 11 || gy === 2 || gy === 9;
        const door = (gy === 9 && (gx === 6 || gx === 7)) || (gx === 2 && gy === 5 && hb < .3) || (gx === 11 && gy === 6 && hb > .4);
        if (edge && !door && r2 > .22) o = 5; else if (!edge) { g = 7; if (r2 < .04) o = 4; }
      } else if (g !== 4) { if (r2 < .025) o = 4; else if (r2 < .04) o = 18; else if (r2 < .06) o = 2; else if (r2 < .07) o = 3; else if (r2 < .14) o = 16; }
    } else if (z === 4) {
      g = 8; if (n1 > .72) g = 12; if (r2 < .012) o = 15; else if (r2 < .02) o = 3;
    } else if (z === 5) {
      g = 10; if (n1 > .69) g = 11;
      const d = .1 + (n2 - .5) * .5;
      if (g === 10) { if (r2 < d) o = 7; else if (r2 < d + .015) o = 3; }
    } else {
      g = n2 > .5 ? 7 : (r < .15 ? 1 : 0); if (g !== 7) { if (r2 < .03) o = 2; else if (r2 < .1) o = 17; else if (r2 < .14) o = 16; }
    }
    G[i] = g; O[i] = o;
  }
  // cuevas al aire libre
  let cw = new Uint8Array(MW * WH);
  for (let i = 0; i < MW * WH; i++) cw[i] = Z[i] === 4 ? (hash2(i % MW, i / MW | 0, 21) < .45 ? 1 : 0) : 0;
  for (let it = 0; it < 4; it++) {
    const nw = new Uint8Array(MW * WH);
    for (let y = 0; y < WH; y++) for (let x = 0; x < MW; x++) {
      let c = 0; for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { if (!xx && !yy) continue; const X = x + xx, Y = y + yy; c += (X < 0 || Y < 0 || X >= MW || Y >= WH || cw[idx(X, Y)]) ? 1 : 0; }
      nw[idx(x, y)] = Z[idx(x, y)] === 4 ? (c >= 5 ? 1 : 0) : 0;
    }
    cw = nw;
  }
  for (let i = 0; i < MW * WH; i++) if (Z[i] === 4 && cw[i]) { G[i] = 9; O[i] = 0; }
  // riscos entre regiones y en los bordes
  for (let y = 0; y < WH; y++) for (let x = 0; x < MW; x++) {
    const th = ridgeTh(x, y), i = idx(x, y);
    if (Math.abs(x - 64 + .5) < th || Math.abs(x - 128 + .5) < th || Math.abs(y - 72 + .5) < th || x < th || y < th || x >= MW - th || y >= WH - th) { G[i] = 18; const h = hash2(x, y, 61), rz = REG[cellReg(x, y)].z; O[i] = h < .22 ? 3 : h < .42 ? (rz === 5 ? 7 : rz === 4 ? 15 : rz === 3 ? 18 : 2) : 0; }
  }
  // pueblos
  for (const t of TOWNS) {
    for (let y = t.y - 15; y <= t.y + 15; y++) for (let x = t.x - 15; x <= t.x + 15; x++) {
      if (!inb(x, y) || y >= WH) continue; const i = idx(x, y); if (TOWNMAP[i] !== t.i + 1) continue; const d = Math.hypot(x - t.x, (y - t.y) * 1.2);
      if (O[i] && !ODECO[O[i]]) O[i] = 0; if (GSOLID[G[i]] && G[i] !== 18) G[i] = 0;
      if (d < 5.5) { G[i] = 3; O[i] = 0; }
    }
  }
  // caminos
  const carve = (x, y, rad, force) => {
    for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) {
      const X = Math.round(x + xx), Y = Math.round(y + yy); if (!inb(X, Y) || X < 2 || Y < 2 || X >= MW - 2 || Y >= WH - 2) continue;
      if (Math.hypot(X - x, Y - y) > rad) continue; const i = idx(X, Y), z = Z[i];
      if (G[i] === 18 && !force) continue;
      if (![8, 9, 10, 13, 14, 22, 24].includes(O[i])) O[i] = 0;
      PATH[i] = 1;
      if (G[i] === 4 || G[i] === 12) { G[i] = 13; continue; }
      if (G[i] === 3 || G[i] === 13) continue;
      const rz = REG[cellReg(X, Y)].z;
      if (rz === 4) G[i] = 8; else if (rz === 5) G[i] = 15; else if (rz === 3 || rz === 7) G[i] = fbm(X * .2, Y * .2, 31) > .42 ? 3 : 2; else G[i] = (z === 0 || fbm(X * .2, Y * .2, 33) > .66) ? 3 : 2;
    }
  };
  const road = (x0, y0, x1, y1, rad) => {
    let pts = [[x0, y0], [x1, y1]];
    for (let lv = 0; lv < 4; lv++) {
      const np = [pts[0]];
      for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; const L = Math.hypot(bx - ax, by - ay); const off = (wr() - .5) * L * .25; const nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1); np.push([(ax + bx) / 2 + nx * off, (ay + by) / 2 + ny * off], pts[i]); }
      pts = np;
    }
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; const L = Math.hypot(bx - ax, by - ay) || 1; for (let s = 0; s <= L; s += .5) carve(lerp(ax, bx, s / L), lerp(ay, by, s / L), rad); }
  };
  // pasos por los riscos y sellos
  const inner = [];
  GATES.forEach((g, k) => {
    if (g.v) { for (let x = g.x - 8; x <= g.x + 8; x++) for (let y = g.y - 1; y <= g.y + 1; y++) carve(x, y, .6, true); for (let y = g.y - 1; y <= g.y + 1; y++) g.tiles.push(idx(g.x, y)); O[idx(g.x, g.y - 2)] = 4; O[idx(g.x, g.y + 2)] = 4; G[idx(g.x, g.y - 2)] = 18; G[idx(g.x, g.y + 2)] = 18; inner.push([[g.x - 9, g.y], [g.x + 9, g.y]]); }
    else { for (let y = g.y - 8; y <= g.y + 8; y++) for (let x = g.x - 1; x <= g.x + 1; x++) carve(x, y, .6, true); for (let x = g.x - 1; x <= g.x + 1; x++) g.tiles.push(idx(x, g.y)); O[idx(g.x - 2, g.y)] = 4; O[idx(g.x + 2, g.y)] = 4; G[idx(g.x - 2, g.y)] = 18; G[idx(g.x + 2, g.y)] = 18; inner.push([[g.x, g.y + 9], [g.x, g.y - 9]]); }
  });
  // inner[k][0] pertenece a la región k y inner[k][1] a la región k+1 (comprobado por posición)
  inner.forEach((pr, k) => { if (cellReg(pr[0][0], pr[0][1]) !== k) pr.reverse(); });
  for (let r = 0; r < 5; r++) {
    const t = TOWNS[r], [dx, dy] = DPOS[r];
    if (r > 0) road(inner[r - 1][1][0], inner[r - 1][1][1], t.x, t.y, 1.6);
    road(t.x, t.y, dx, dy + 2, 1.5);
    road(t.x, t.y, inner[r][0][0], inner[r][0][1], 1.6);
    const ox = REG[r].cx * 64, oy = REG[r].cy * 72;
    for (let k = 0; k < 3; k++) road(t.x, t.y, ox + 10 + wr() * 44, oy + 10 + wr() * 52, 1.1);
    for (let a = 0; a < TAU; a += .02) carve(t.x + Math.cos(a) * 9.5, t.y + Math.sin(a) * 7.5, 1.1);
  }
  road(inner[4][1][0], inner[4][1][1], ALTAR[0], ALTAR[1] + 3, 1.7);
  for (let k = 0; k < 3; k++) road(ALTAR[0], ALTAR[1] + 3, 10 + wr() * 44, 10 + wr() * 52, 1.1);
  // santuario
  for (let y = ALTAR[1] - 9; y <= ALTAR[1] + 9; y++) for (let x = ALTAR[0] - 9; x <= ALTAR[0] + 9; x++) { const d = Math.hypot(x - ALTAR[0], y - ALTAR[1]), i = idx(x, y); if (d < 8.5) { O[i] = 0; G[i] = d < 4.5 ? 14 : 7; } }
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; O[idx(Math.round(ALTAR[0] + Math.cos(a) * 7), Math.round(ALTAR[1] + Math.sin(a) * 6))] = 4; }
  O[idx(ALTAR[0], ALTAR[1])] = 24;
  // edificios de cada pueblo
  for (const [hx, hy] of HOUSES) { const rz = REG[cellReg(hx, hy)].z, base = rz === 4 ? 8 : rz === 5 ? 10 : 0; for (let yy = -1; yy <= 0; yy++) for (let xx = 0; xx < 3; xx++) { const i = idx(hx + xx, hy + yy); O[i] = 9; G[i] = base; PATH[i] = 0; } O[idx(hx, hy)] = 8; G[idx(hx + 1, hy + 1)] = rz === 4 ? 8 : rz === 5 ? 15 : 2; }
  for (const t of TOWNS) { O[idx(t.x, t.y)] = 10; O[idx(t.x + 5, t.y + 3)] = 13; O[idx(t.x + 6, t.y + 3)] = 9; O[idx(t.x - 6, t.y + 3)] = 14; }
  // entradas de mazmorra
  DPOS.forEach(([x, y], r) => {
    for (let y2 = y - 1; y2 <= y + 1; y2++) for (let x2 = x - 1; x2 <= x + 1; x2++) { const j = idx(x2, y2); O[j] = 0; if (GSOLID[G[j]]) G[j] = REG[r].z === 4 ? 8 : 2; }
    const j = idx(x, y + 1); O[j] = 0; if (GSOLID[G[j]]) G[j] = 2;
    O[idx(x, y)] = 22; ENTR.push({ z: r + 1, x, y });
  });
  floodReach();
  // cofres
  const loot = { 1: ['afilar', 'ascua', 'escarcha', 'chispa', 'pocion', 'pluma'], 2: ['pluma', 'destello', 'pocion', 'colmillo', 'ascua'], 3: ['chispa', 'destello', 'topacio', 'perla', 'colmillo'], 4: ['rubi', 'zafiro', 'esmeralda', 'elixir', 'topacio'], 5: ['perla', 'zafiro', 'prisma', 'elixir', 'rubi'] };
  for (let z = 1; z <= 5; z++) {
    let n = 5, tries = 0;
    while (n > 0 && tries++ < 8000) {
      const x = 3 + Math.floor(wr() * (MW - 6)), y = 3 + Math.floor(wr() * (WH - 6)), i = idx(x, y);
      if (Z[i] !== z || !REACH[i] || PATH[i] || O[i] || GSOLID[G[i]] || G[i] === 14) continue;
      if (CHESTS.some(c => Math.hypot(c.x - x, c.y - y) < 12)) continue;
      let free = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!solidT(x + dx, y + dy)) free++;
      if (free < 3) continue;
      CHESTS.push({ id: 'c' + CHESTS.length, x, y, z, gold: Math.round((12 + z * 20) * (1 + wr())), items: [loot[z][Math.floor(wr() * loot[z].length)]] });
      O[i] = 11; n--;
    }
  }
  for (let y = WH; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); G[i] = 17; Z[i] = 6; O[i] = 0; }
  floodReach();
}
function floodReach() {
  REACH.fill(0); const q = [idx(CX, CY + 2)]; REACH[q[0]] = 1;
  while (q.length) { const i = q.pop(), x = i % MW, y = i / MW | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!inb(X, Y)) continue; const j = idx(X, Y); if (REACH[j] || solidT(X, Y)) continue; REACH[j] = 1; q.push(j); } }
}

// ================= mazmorras por pisos =================
const DCHEST = { 1: ['ascua', 'escarcha', 'chispa', 'pluma', 'afilar', 'pocion', 'polvo', 'madera', 'piedra'], 2: ['pluma', 'destello', 'ascua', 'afilar', 'pocion', 'polvo', 'madera', 'piedra'], 3: ['chispa', 'destello', 'escarcha', 'afilar', 'polvo', 'pocion', 'piedra'], 4: ['ascua', 'escarcha', 'chispa', 'colmillo', 'polvo', 'elixir', 'piedra'], 5: ['destello', 'escarcha', 'pluma', 'colmillo', 'polvo', 'elixir', 'piedra'] };
const DRARE = { 1: ['rubi', 'zafiro'], 2: ['esmeralda', 'perla'], 3: ['topacio', 'perla'], 4: ['rubi', 'zafiro', 'topacio'], 5: ['perla', 'esmeralda', 'prisma'] };
function genDungeon(z, fl, mode) {
  for (let y = WH; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); G[i] = 17; O[i] = 0; Z[i] = 6; PATH[i] = 0; }
  for (const k in CHESTMAP) if (+k >= WH * MW) delete CHESTMAP[k];
  const rooms = []; let tries = 0; const boss = mode === 'boss';
  if (boss) rooms.push({ x: 8, y: WH + 6, w: 8, h: 7 }, { x: 40, y: WH + 20, w: 21, h: 15 });
  const want = boss ? 4 : 8 + Math.min(3, fl >> 2);
  while (rooms.length < want && tries++ < 500) {
    const w = ri(6, 11), h = ri(5, 8), x = ri(3, 110 - w), y = ri(WH + 3, MH - 4 - h);
    if (rooms.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && y < r.y + r.h + 3 && y + h + 3 > r.y)) continue;
    rooms.push({ x, y, w, h });
  }
  rooms.forEach(r => { r.cx = r.x + (r.w >> 1); r.cy = r.y + (r.h >> 1); });
  const floor = (x, y) => { if (x > 1 && y > WH && x < MW - 2 && y < MH - 1) G[idx(x, y)] = 16; };
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) floor(x, y);
  let chain;
  if (boss) { chain = [rooms[0], ...rooms.slice(2), rooms[1]]; }
  else { const ord = rooms.slice(1).sort((a, b) => Math.hypot(a.cx - rooms[0].cx, a.cy - rooms[0].cy) - Math.hypot(b.cx - rooms[0].cx, b.cy - rooms[0].cy)); chain = [rooms[0], ...ord]; }
  for (let k = 1; k < chain.length; k++) {
    let best = chain[0], bd = 1e9; for (let j = 0; j < k; j++) { const d = Math.hypot(chain[j].cx - chain[k].cx, chain[j].cy - chain[k].cy); if (d < bd) { bd = d; best = chain[j]; } }
    if (boss && k === chain.length - 1) best = chain[k - 1];
    const a = chain[k], b = best, hz = rnd() < .5;
    const hline = (x0, x1, y) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { floor(x, y); floor(x, y + 1); } };
    const vline = (y0, y1, x) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1) + 1; y++) { floor(x, y); floor(x + 1, y); } };
    if (hz) { hline(a.cx, b.cx, a.cy); vline(a.cy, b.cy, b.cx); } else { vline(a.cy, b.cy, a.cx); hline(a.cx, b.cx, b.cy); }
  }
  const start = rooms[0], end = chain[chain.length - 1];
  O[idx(start.cx, start.cy)] = 20;
  const out = { start: [start.cx * 16 + 8, (start.cy + 2) * 16 + 4], rooms: chain, end };
  if (!boss) O[idx(end.cx, end.cy)] = 19;
  const placeChest = (r, items, gold, elite) => {
    for (let t = 0; t < 30; t++) { const x = r.x + 1 + Math.floor(rnd() * (r.w - 2)), y = r.y + 1 + Math.floor(rnd() * (r.h - 2)), i = idx(x, y); if (O[i] || (x === r.cx && Math.abs(y - r.cy) < 2)) continue; O[i] = 11; CHESTMAP[i] = { id: 'd' + i, x, y, z, gold, items, dun: true, elite, opened: false }; return; }
  };
  if (mode === 'elite') placeChest(end, [pick(DRARE[z]), pick(DCHEST[z])].concat(rnd() < .6 ? [pick(PLANOS)] : []), 25 * z + 30, true);
  if (mode === 'relic') { const r = chain[Math.max(1, chain.length - 2)]; out.relic = r; O[idx(r.cx, r.cy)] = 25; }
  if (!boss) { const nC = ri(1, 2); for (let c = 0; c < nC; c++) { const r = chain[1 + Math.floor(rnd() * (chain.length - 1))]; placeChest(r, [rnd() < .08 + z * .03 ? pick(DRARE[z]) : rnd() < .1 ? pick(PLANOS) : pick(DCHEST[z])], ri(4, 12) * z, false); } }
  for (const r of chain) { if (boss && r === end) continue; for (let n = 0; n < 2; n++) if (rnd() < .5) { const x = r.x + 1 + Math.floor(rnd() * (r.w - 2)), y = r.y + 1 + Math.floor(rnd() * (r.h - 2)), i = idx(x, y); if (!O[i] && !(x === r.cx && Math.abs(y - r.cy) < 2)) O[i] = 21; } }
  // trampas: pinchos que suben y bajan, y rejillas de fuego
  for (const r of chain) {
    if (r === start || (boss && r === end)) continue;
    const okT = (X, Y) => { const i = idx(X, Y); return G[i] === 16 && !O[i] && !(X === r.cx && Math.abs(Y - r.cy) < 2); };
    if (rnd() < .25 + Math.min(.35, fl * .03) + z * .02) { const n = ri(2, 4 + (fl >> 2)), hz = rnd() < .5, x0 = r.x + 1 + Math.floor(rnd() * Math.max(1, r.w - 2 - (hz ? n : 0))), y0 = r.y + 1 + Math.floor(rnd() * Math.max(1, r.h - 2 - (hz ? 0 : n))); for (let k = 0; k < n; k++) { const X = hz ? x0 + k : x0, Y = hz ? y0 : y0 + k; if (okT(X, Y)) O[idx(X, Y)] = 27; } }
    if (fl >= 3 && rnd() < .2 + z * .03) { const X = r.x + 1 + Math.floor(rnd() * (r.w - 2)), Y = r.y + 1 + Math.floor(rnd() * (r.h - 2)); if (okT(X, Y)) O[idx(X, Y)] = 28; }
  }
  // sala secreta tras una pared agrietada
  if (!boss && rnd() < .55) for (let tries = 0; tries < 40; tries++) {
    const r = chain[1 + Math.floor(rnd() * (chain.length - 1))], side = Math.floor(rnd() * 4), w = ri(4, 6), h = ri(3, 5); let cx2, cy2, sx, sy;
    if (side < 2) { cy2 = r.y + 1 + Math.floor(rnd() * Math.max(1, r.h - 2)); cx2 = side ? r.x + r.w : r.x - 1; sx = side ? cx2 + 1 : cx2 - w; sy = cy2 - (h >> 1); }
    else { cx2 = r.x + 1 + Math.floor(rnd() * Math.max(1, r.w - 2)); cy2 = side === 3 ? r.y + r.h : r.y - 1; sy = side === 3 ? cy2 + 1 : cy2 - h; sx = cx2 - (w >> 1); }
    let ok = sx > 2 && sy > WH + 1 && sx + w < MW - 3 && sy + h < MH - 2;
    for (let y = sy - 1; ok && y <= sy + h; y++) for (let x = sx - 1; ok && x <= sx + w; x++) if (G[idx(x, y)] !== 17) ok = false;
    if (!ok || G[idx(cx2, cy2)] !== 17) continue;
    for (let y = sy; y < sy + h; y++) for (let x = sx; x < sx + w; x++) floor(x, y);
    G[idx(cx2, cy2)] = 16; O[idx(cx2, cy2)] = 26;
    const qx = sx + (w >> 1), qy = sy + (h >> 1), qi = idx(qx, qy); O[qi] = 11;
    CHESTMAP[qi] = { id: 's' + qi, x: qx, y: qy, z, gold: ri(20, 40) * z, items: [pick(PLANOS), pick(DRARE[z])], dun: true, elite: false, opened: false, gear: rnd() < .55 ? pick(GEARDROP[z]) : null };
    out.secret = [cx2, cy2]; break;
  }
  if (boss) for (const [dx, dy] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) O[idx(end.cx + dx, end.cy + dy)] = 4;
  return out;
}
