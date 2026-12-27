// ======= pueblo vivo: amistad y regalos, tiendas que mejoran, casa propia y huerto con cultivos =======
XSAN.push(s => {
  if (!s.fr || typeof s.fr !== 'object') s.fr = {}; for (const k in s.fr) s.fr[k] = clamp(+s.fr[k] || 0, 0, 100);
  if (!s.gday || typeof s.gday !== 'object') s.gday = {}; if (!s.frRw || typeof s.frRw !== 'object') s.frRw = {};
  if (!s.home || typeof s.home !== 'object') s.home = {}; if (!s.home.d || typeof s.home.d !== 'object') s.home.d = {};
  if (!s.garden || typeof s.garden !== 'object') s.garden = {}; if (s.rest && typeof s.rest !== 'object') s.rest = null;
});
// ---- amistad ----
const hearts = id => Math.floor(((S.fr && S.fr[id]) || 0) / 10);
const heartStr = id => { const h = hearts(id); return '♥'.repeat(h) + '♡'.repeat(10 - h); };
const NFAV = {
  merel: ['sopa_carpa', 'hierbas', 'destello'], tobin: ['pez_alba', 'rubi', 'zafiro'], dalia: ['piedra', 'colmillo', 'afilar'], pipo: ['pescado_asado', 'pluma', 'chispa'], lia: ['destello', 'pez_plata', 'pluma'],
  tomasa: ['trucha', 'carpa', 'pez_alba'], fermin: ['hierbas', 'madera', 'pluma'], olga: ['carpa', 'perla', 'destello'], bruno: ['piedra', 'rubi', 'pez_frito'], runa: ['pez_hielo', 'caldo_escarcha', 'escarcha'],
};
const RLIKE = { elder: it => !!it.food || it.n.includes('Elixir'), shop: it => (it.sell || 0) >= 50 || (it.price || 0) >= 250, smith: it => !!it.mat || it === ITEMS.madera || it === ITEMS.piedra, kid: it => !!it.food || it === ITEMS.pluma, vecino: it => !!it.food || !!it.fish };
function giftScore(n, id) { if (id === 'bota') return -5; const it = ITEMS[id]; if ((NFAV[n.id] || []).includes(id)) return 12; if (RLIKE[n.role] && RLIKE[n.role](it)) return 7; return 3; }
const giftDay = () => Math.floor(S.time / 600);
let GIFTN = null, TALKN = null;
function friendPages(n, pages) {
  if (!pages.length) return pages;
  const last = pages[pages.length - 1], opt = ['Regalar algo', () => { GIFTN = n; openMenu('regalo'); }];
  if (last.o) { if (!last.o.some(o => o[0] === opt[0])) last.o.splice(Math.max(0, last.o.length - 1), 0, opt); }
  else pages.push({ n: n.n, t: friendLine(n), o: [opt, ['Adiós', null]] });
  return pages;
}
function friendLine(n) { const h = hearts(n.id); return h >= 8 ? 'Siempre es una alegría verte, Nilo.' : h >= 5 ? '¡Nilo! Justo pensaba en ti.' : h >= 2 ? 'Qué bueno verte por aquí.' : '¿Necesitas algo más?'; }
function giveGift(id) {
  const n = GIFTN; if (!n || !S.inv[id]) return;
  if (S.gday[n.id] === giftDay()) { toast(n.n + ' ya recibió un regalo hoy. Vuelve mañana'); return; }
  const sc = giftScore(n, id); S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; S.gday[n.id] = giftDay();
  const h0 = hearts(n.id); S.fr[n.id] = clamp((S.fr[n.id] || 0) + sc, 0, 100); const h1 = hearts(n.id);
  sfx(sc >= 12 ? 'evo' : sc > 0 ? 'item' : 'hurt'); for (let i = 0; i < (sc > 0 ? 6 : 0); i++) parts.push({ x: n.x + (rnd() - .5) * 10, y: n.y - 20, vx: (rnd() - .5) * 20, vy: -20 - rnd() * 20, life: .9, max: .9, col: '#ff7a9a', sz: 2, g: 0 });
  toast(sc >= 12 ? '¡A ' + n.n + ' le encantó!' : sc >= 7 ? 'A ' + n.n + ' le gustó mucho' : sc > 0 ? n.n + ' lo agradece' : n.n + ' no sabe qué hacer con eso...');
  for (const m of [3, 6, 10]) if (h0 < m && h1 >= m && !S.frRw[n.id + m]) { S.frRw[n.id + m] = 1; friendReward(n, m); }
}
function friendReward(n, m) {
  if (n.role === 'shop') { toast(n.n + ' ahora te hace un descuento y vende cosas nuevas', 'evo'); return; }
  if (n.role === 'smith') { toast(n.n + ' te cobra menos por reparar', 'evo'); if (m === 10) addItem('colmillo', 2); return; }
  const it = m === 10 ? pick(DRARE[clamp(n.town + 1, 1, 5)]) : m === 6 ? 'elixir' : 'pocion'; addItem(it, m === 3 ? 2 : 1);
  setTimeout(() => dialog([{ n: n.n, t: m === 10 ? 'Eres de las personas más importantes para mí. Quiero que tengas esto: ' + ITEMS[it].n + '.' : 'Toma, ' + ITEMS[it].n + '. Para que te cuides allá afuera.' }]), 300);
}
function tabRegalo() {
  const n = GIFTN; if (!n) return '<p class="mut">Habla con alguien del pueblo para hacerle un regalo.</p>';
  const ks = Object.keys(S.inv).filter(k => S.inv[k] > 0 && !k.startsWith('plano_')), done = S.gday[n.id] === giftDay();
  return `<h2>Regalo para ${esc(n.n)}</h2><p style="color:#ff7a9a;font-size:18px;letter-spacing:2px">${heartStr(n.id)}</p><p class="mut">${done ? 'Ya le diste un regalo hoy. Mañana puedes darle otro.' : 'Un regalo al día por persona. A cada uno le gustan cosas distintas: prueba y fíjate cómo reacciona.'} Con 3, 6 y 10 corazones te devuelve el cariño${n.role === 'shop' ? ' con descuentos y cosas nuevas en su tienda' : n.role === 'smith' ? ' con reparaciones más baratas' : ''}.</p>
  <div class="mats">${ks.map(k => `<div class="mat"><span>${esc(ITEMS[k].n)} ×${S.inv[k]}</span><button class="btn" data-a="gift:${k}" ${done ? 'disabled' : ''}>Regalar</button></div>`).join('') || '<p class="mut">Tu bolsa está vacía.</p>'}</div>`;
}
XTABS.push({ k: 'regalo', n: 'Regalo', f: tabRegalo, when: () => !!GIFTN });
XACTS.gift = v => giveGift(v);
function tabAmigos() {
  const rows = npcs.filter(n => n.role !== undefined && (n.town === 0 || S.bosses[BOSSES[n.town - 1].id])).map(n => `<div class="mat"><span><b>${esc(n.n)}</b> · ${esc(TOWNS[n.town].n)}<br><span style="color:#ff7a9a">${heartStr(n.id)}</span></span></div>`).join('');
  return `<h2>Amistades</h2><p class="mut">Habla con los vecinos y hazles regalos para ganar su cariño. Los mercaderes amigos bajan sus precios y venden más cosas.</p><div class="mats">${rows}</div>`;
}
XTABS.push({ k: 'amigos', n: 'Amistades', f: tabAmigos });

// ---- tiendas que mejoran ----
function shopTown() { const t = townHere(); return t >= 0 ? t : 0; }
function shopLv(ti = shopTown()) { const sk = TOWNS[ti].npc[1][1], h = hearts(sk), b = S.builds[ti] ? Object.keys(S.builds[ti]).length : 0; return Math.min(4, (h >= 3) + (h >= 6) + (h >= 10) + (b >= 2)); }
function shopDisc(ti = shopTown()) { const sk = TOWNS[ti].npc[1][1]; return Math.min(.25, .05 * ((hearts(sk) >= 3) + (hearts(sk) >= 6) + (hearts(sk) >= 10)) + .02 * (S.builds[ti] ? Object.keys(S.builds[ti]).length : 0)); }
const sp = p => Math.max(1, Math.round(p * (1 - shopDisc())));
Object.assign(ITEMS, { pocion_mayor: { n: 'Poción mayor', d: 'Recupera 100 PV.', price: 130, heal: 100, sell: 30 } });
function shopExtra() { const l = shopLv(), x = []; if (l >= 1) x.push('pocion_mayor'); if (l >= 2) x.push(...DRARE[clamp(shopTown() + 1, 1, 5)]); return x; }
const GEMPRICE = 650;
function itemPrice(k) { const it = ITEMS[k]; return sp(it.price || GEMPRICE); }
function repairDisc(ti) { const sm = TOWNS[ti].npc[2][1]; return 1 - .1 * ((hearts(sm) >= 3) + (hearts(sm) >= 6) + (hearts(sm) >= 10)); }

// ---- casa de Nilo en Alba ----
const HOME = HOUSES.find(h => h[3] === 0 && h[4] === 0);
const DECO = {
  flores: { n: 'Macetas con flores', cost: { gold: 80 }, c: 1, d: 'Flores bajo las ventanas.' },
  farol: { n: 'Farol de la entrada', cost: { gold: 120, piedra: 2 }, c: 1, d: 'Ilumina la puerta de noche.' },
  bandera: { n: 'Banderín', cost: { gold: 100, madera: 2 }, c: 1, d: 'Ondea sobre el techo.' },
  buzon: { n: 'Buzón', cost: { gold: 60, madera: 1 }, c: 1, d: 'Para las cartas de los vecinos.' },
  banco: { n: 'Banco de madera', cost: { madera: 4 }, c: 1, d: 'Para descansar al sol.' },
  cerca: { n: 'Cerca del jardín', cost: { madera: 6 }, c: 1, d: 'Cierra el jardín de la casa.' },
  gato: { n: 'Cama para un gato', cost: { pez_plata: 3 }, c: 2, d: 'Con tres peces, un gato del pueblo decide quedarse.' },
  trofeo: { n: 'Trofeo de guardián', cost: { gold: 300 }, c: 2, d: 'Un recuerdo de tus victorias. Pide haber vencido a 3 guardianes.', req: () => fragCount() >= 3 },
};
const DOORC = ['#6b4428', '#3a6a8a', '#8a3a3a', '#3a7a4a', '#7a5aa8', '#e0b040'];
const comfort = () => Object.keys(S.home.d).reduce((a, k) => a + (DECO[k] ? DECO[k].c : 0), 0);
function homeSpot() {
  if (!HOME || !S) return null; const X = HOME[0] * 16, Y = HOME[1] * 16, dx = X + 24, dy = Y + 20;
  return dist(P.x, P.y, dx, dy) < 18 ? { k: 'casa', label: 'Entrar', px: dx, py: Y - 2 } : null;
}
function homeTalk() {
  const c = comfort();
  dialog([{ n: 'Casa de Nilo', t: 'Tu casa en Alba. ' + (c ? 'Comodidad ' + c + ': al dormir aquí despiertas con +' + Math.min(12, 2 + c) + '% de daño por 6 minutos.' : 'Está algo vacía. Decórala para que dormir aquí te dé fuerzas.'), o: [['Dormir', () => { S.hp = maxHp(); S.spawn = 0; if (c) S.rest = { v: Math.min(12, 2 + c), until: S.time + 360 }; saveGame(); sfx('heal'); burst(P.x, P.y - 8, '#ffcf4a', 16); toast(c ? 'Descansaste en casa: vida completa y +' + Math.min(12, 2 + c) + '% de daño por 6 minutos' : 'Descansaste en casa: vida completa'); }], ['Decorar', () => openMenu('casa')], ['Salir', null]] }]);
}
function canDeco(k) { const d = DECO[k]; if (S.home.d[k] || (d.req && !d.req())) return false; return Object.entries(d.cost).every(([it, n]) => it === 'gold' ? S.gold >= n : (S.inv[it] || 0) >= n); }
function buyDeco(k) { if (!canDeco(k)) return; for (const [it, n] of Object.entries(DECO[k].cost)) { if (it === 'gold') S.gold -= n; else { S.inv[it] -= n; if (S.inv[it] <= 0) delete S.inv[it]; } } S.home.d[k] = 1; sfx('evo'); toast('Pusiste ' + DECO[k].n + ' en tu casa'); saveGame(); }
const costTxt = c => Object.entries(c).map(([it, n]) => it === 'gold' ? n + ' oro' : n + ' ' + ITEMS[it].n).join(', ');
function tabCasa() {
  return `<h2>Tu casa</h2><p class="mut">Comodidad ${comfort()}. Cada adorno suma comodidad. Al dormir en casa despiertas con más daño por unos minutos.</p>
  <h3>Adornos</h3><div class="mats">${Object.entries(DECO).map(([k, d]) => `<div class="mat"><span><b>${esc(d.n)}</b> · +${d.c}<br><span class="mut">${esc(d.d)} ${S.home.d[k] ? '· Ya está puesto' : '· ' + esc(costTxt(d.cost))}</span></span>${S.home.d[k] ? '' : `<button class="btn" data-a="deco:${k}" ${canDeco(k) ? '' : 'disabled'}>Poner</button>`}</div>`).join('')}</div>
  <h3>Color de la puerta</h3><div class="btns">${DOORC.map((c, i) => `<button class="btn${(S.home.door | 0) === i ? '' : ' sec'}" data-a="door:${i}" style="background:${c};color:#fff;min-width:44px">${(S.home.door | 0) === i ? '✓' : ' '}</button>`).join('')}</div><p class="mut">Pintar la puerta cuesta 30 de oro.</p>`;
}
XTABS.push({ k: 'casa', n: 'Casa', f: tabCasa, when: () => !!homeSpot() || (HOME && dist(P.x, P.y, HOME[0] * 16 + 24, HOME[1] * 16 + 20) < 60) });
XACTS.deco = v => buyDeco(v);
XACTS.door = v => { v = +v; if ((S.home.door | 0) === v || S.gold < 30 || !DOORC[v]) return; S.gold -= 30; S.home.door = v; sfx('mat'); };
function drawHomeDeco(X, Y) {
  if (!S) return; const d = S.home.d;
  R(X + 20, Y + 2, 9, 12, DOORC[S.home.door | 0]); R(X + 20, Y + 2, 9, 1, shade(DOORC[S.home.door | 0], -.3)); R(X + 27, Y + 8, 1, 1, '#ffcf4a');
  if (d.flores) for (const wx of [8, 33]) { R(wx + X, Y - 1, 8, 2, '#8a5a2c'); for (let k = 0; k < 4; k++) R(X + wx + k * 2, Y - 3, 2, 2, ['#ff6a8a', '#ffe14a', '#d59cff', '#ff8a3d'][k]); }
  if (d.farol) { R(X + 15, Y - 2, 1, 10, '#3a3a3a'); R(X + 13, Y - 4, 4, 4, '#2a2a2a'); R(X + 14, Y - 3, 2, 2, NIGHT > .2 ? '#ffe27a' : '#c8b48a'); if (NIGHT > .2) LIGHTS.push([X + 15, Y - 2, 34]); }
  if (d.bandera) { R(X + 4, Y - 46, 1, 14, '#5a3a22'); const w = Math.round(Math.sin(T * 5) * 1); R(X + 5, Y - 46, 7, 4 + w, '#d9463a'); R(X + 5, Y - 44, 7, 1, '#ffcf4a'); }
  if (d.buzon) { R(X + 50, Y + 4, 1, 10, '#5a3a22'); R(X + 47, Y + 1, 7, 4, '#3a6a8a'); R(X + 47, Y + 1, 7, 1, '#5a8aaa'); }
  if (d.banco) { R(X - 14, Y + 8, 12, 2, '#a06a34'); R(X - 13, Y + 10, 1, 4, '#6b4428'); R(X - 4, Y + 10, 1, 4, '#6b4428'); R(X - 14, Y + 5, 12, 1, '#a06a34'); }
  if (d.cerca) { for (let k = 0; k < 6; k++) { R(X - 18 + k * 4, Y + 18, 1, 5, '#c8a06a'); R(X + 34 + k * 4, Y + 18, 1, 5, '#c8a06a'); } R(X - 18, Y + 19, 21, 1, '#c8a06a'); R(X + 34, Y + 19, 21, 1, '#c8a06a'); }
  if (d.gato) { const s = (T * 1.5 | 0) % 6 === 0; R(X - 10, Y + 15, 9, 3, '#8a5a3a'); R(X - 9, Y + 12, 7, 4, '#ffb070'); R(X - 3, Y + 11, 3, 3, '#ffb070'); R(X - 3, Y + 10, 1, 1, '#ffb070'); R(X - 1, Y + 10, 1, 1, '#ffb070'); if (!s) R(X - 2, Y + 12, 1, 1, '#2a1a1a'); R(X - 11, Y + 13, 2, 1, '#ffb070'); }
  if (d.trofeo) { R(X + 22, Y - 30, 5, 4, '#ffcf4a'); R(X + 23, Y - 26, 3, 2, '#c8a020'); R(X + 21, Y - 31, 1, 2, '#ffcf4a'); R(X + 27, Y - 31, 1, 2, '#ffcf4a'); if ((T * 3 | 0) % 4 === 0) R(X + 23, Y - 30, 1, 1, '#ffffff'); }
}

// ---- huerto con cultivos ----
const CROPS = {
  hierbas: { n: 'Hierbas', t: 180, y: [['hierbas', 3]], col: '#5fd36a' },
  bayas: { n: 'Bayas de fuego', t: 360, y: [['ascua', 2]], col: '#ff6a3d' },
  escarcha: { n: 'Flor de escarcha', t: 360, y: [['escarcha', 2]], col: '#9fe8ff' },
  chispa: { n: 'Cardo de chispa', t: 360, y: [['chispa', 2]], col: '#ffe14a' },
  luz: { n: 'Hongo de luz', t: 480, y: [['destello', 2]], col: '#fff6c0' },
  dorada: { n: 'Semilla dorada', t: 900, y: [], col: '#ffcf4a' },
};
function gardenUse(ti) {
  const g = S.garden[ti];
  const plant = () => dialog([{ n: 'Huerto de ' + TOWNS[ti].n, t: '¿Qué siembras? Cada cultivo tarda distinto en crecer. Si llueve mientras crece, rinde más.', o: Object.entries(CROPS).slice(0, 5).map(([k, c]) => [c.n + ' · ' + Math.round(c.t / 60) + ' min', () => { S.garden[ti] = { c: k, t: S.time, rain: 0 }; sfx('item'); toast('Sembraste ' + c.n); saveGame(); }]).concat(ti >= 2 || fragCount() >= 2 ? [[CROPS.dorada.n + ' · 15 min', () => { S.garden[ti] = { c: 'dorada', t: S.time, rain: 0 }; sfx('item'); toast('Sembraste la Semilla dorada'); saveGame(); }]] : []).concat([['Nada por ahora', null]]) }]);
  if (!g || !CROPS[g.c]) { plant(); return; }
  const c = CROPS[g.c], left = c.t - (S.time - g.t);
  if (left > 0) { toast(c.n + ' sigue creciendo. Faltan unos ' + Math.ceil(left / 60) + ' min'); return; }
  const got = [], bonus = g.rain ? 1 : 0;
  for (const [it, n] of c.y) { addItem(it, n + bonus); got.push(ITEMS[it].n + ' ×' + (n + bonus)); }
  if (g.c === 'dorada') { const it = pick(DRARE[clamp(ti + 1, 1, 5)]); addItem(it); got.push(ITEMS[it].n); }
  if (rnd() < .5) { const it = pick(['madera', 'pocion', 'hierbas']); addItem(it); got.push(ITEMS[it].n); }
  delete S.garden[ti]; sfx('chest'); toast('Cosechaste: ' + got.join(', ') + (bonus ? ' (la lluvia ayudó)' : ''), 'evo'); saveGame(); setTimeout(plant, 400);
}
function gardenTick() { if (WX !== 'rain' || !S) return; for (const k in S.garden) S.garden[k].rain = 1; }
function drawCrop(ti, X, Y) {
  const g = S && S.garden[ti]; if (!g || !CROPS[g.c]) return; const c = CROPS[g.c], p = clamp((S.time - g.t) / c.t, 0, 1);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = X + 5 + k * 4, y = Y + 2 + r * 4, h = 1 + Math.round(p * 3); R(x, y - h, 1, h, '#3a9a4a'); if (p >= 1) R(x - 1 + ((T * 2 + k) | 0) % 2 * 0, y - h - 1, 2, 2, c.col); else if (p > .5) R(x, y - h, 1, 1, shade(c.col, -.3)); }
  if (p >= 1 && (T * 3 | 0) % 2) R(X + 15, Y - 12, 2, 5, '#ffe14a');
}
