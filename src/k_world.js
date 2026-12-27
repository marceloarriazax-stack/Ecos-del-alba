// ======= mundo vivo: clima, pesca, pisos especiales y encargos de vecinos =======
const XTABS = [], XACTS = {}, XSAN = [];
// ---- peces y objetos nuevos ----
Object.assign(ITEMS, {
  pez_plata: { n: 'Pez plateado', d: 'Un pez pequeño de la pradera. Recupera 15 PV.', price: 0, heal: 15, sell: 12, fish: 1 },
  trucha: { n: 'Trucha moteada', d: 'Vive en los arroyos del bosque. Recupera 25 PV.', price: 0, heal: 25, sell: 25, fish: 1 },
  carpa: { n: 'Carpa dorada', d: 'Nada entre las ruinas sumergidas. Recupera 35 PV.', price: 0, heal: 35, sell: 45, fish: 1 },
  pez_ciego: { n: 'Pez ciego', d: 'No tiene ojos, pero siente cada ruido del agua. Recupera 40 PV.', price: 0, heal: 40, sell: 60, fish: 1 },
  pez_hielo: { n: 'Pez de escarcha', d: 'Frío al tacto incluso fuera del agua. Recupera 50 PV.', price: 0, heal: 50, sell: 80, fish: 1 },
  pez_magma: { n: 'Pez de magma', mat: { f: 4 }, d: 'Nada en la lava. Sirve como material de fuego.', price: 0, sell: 150, fish: 1 },
  pez_alba: { n: 'Pez del alba', mat: { l: 5 }, d: 'Brilla como el amanecer. Muy raro.', price: 0, sell: 300, fish: 1 },
  bota: { n: 'Bota vieja', d: 'Alguien la perdió en el agua hace mucho.', price: 0, sell: 1, fish: 1 },
});
const FISHT = { 0: [['pez_plata', 6], ['bota', 1]], 1: [['pez_plata', 8], ['bota', 2]], 2: [['trucha', 7], ['pez_plata', 2], ['bota', 1]], 3: [['carpa', 6], ['trucha', 2], ['bota', 1]], 4: [['pez_ciego', 7], ['bota', 1]], 5: [['pez_hielo', 7], ['trucha', 1], ['bota', 1]], 7: [['pez_plata', 3]] };
const FISHHARD = { pez_plata: [.32, 1], trucha: [.26, 1], carpa: [.22, 2], pez_ciego: [.2, 2], pez_hielo: [.18, 2], pez_magma: [.14, 3], pez_alba: [.12, 3], bota: [.4, 1] };
XSAN.push(s => { if (!s.quests || typeof s.quests !== 'object') s.quests = {}; if (!s.fishLog || typeof s.fishLog !== 'object') s.fishLog = {}; s.rod = !!s.rod; s.fishN = s.fishN | 0; });

// ---- clima: sale del tiempo de juego, así en cooperativo los dos ven el mismo ----
let WX = 'clear', WXT = 0, RAIN = [];
const WXN = { rain: 'Empieza a llover. Los enemigos se mueven más lento y el rayo pega más fuerte', fog: 'Baja la niebla. Los enemigos te ven más tarde y dan más experiencia', snow: 'Empieza a nevar. Los enemigos van más lento', clear: 'El cielo se despeja' };
function weatherCalc() {
  if (!S || DUN || P.y >= WH * 16 || curZone === 4 || curZone === 6 || curZone === 7 || curZone < 0) return 'clear';
  const t = CO.on && CO.role === 'guest' && CO.htime != null ? CO.htime : S.time, h = hash2(Math.floor(t / 210), 7, 99);
  const k = h < .52 ? 'clear' : h < .8 ? 'rain' : 'fog';
  return k === 'rain' && curZone === 5 ? 'snow' : k;
}
function weatherTick(dt) {
  WXT -= dt; if (WXT > 0) return; WXT = 1; gardenTick(); secretTick(); musicTick(); townIntro();
  const k = weatherCalc(); if (k !== WX) { const old = WX; WX = k; if (started && !DUN && !(old === 'clear' && k === 'clear')) toast(WXN[k]); }
}
const wElem = k => WX === 'rain' ? (k === 'r' ? 1.3 : k === 'f' ? .75 : 1) : WX === 'snow' ? (k === 'h' ? 1.2 : k === 'f' ? .85 : 1) : 1;
const wxSpd = e => (WX === 'rain' || WX === 'snow') && !e.fly && !e.boss ? .85 : 1;
const aggroR = () => WX === 'fog' ? 95 : 155;
function xpMul() { return (WX === 'fog' ? 1.3 : 1) * (DUN && DUN.spec === 'horda' ? 1.4 : 1); }
function goldMul() { return DUN && DUN.spec === 'oscuro' ? 2 : 1; }
function dropMul() { return DUN && DUN.spec === 'maldito' ? 2 : 1; }
let FOGC = null;
function drawWeather() {
  if (!started || WX === 'clear') return;
  const vw = view.w, vh = view.h;
  if (WX === 'rain' || WX === 'snow') {
    const snow = WX === 'snow', want = Math.round((snow ? 90 : 120) * (PERF.eco ? .35 : 1));
    while (RAIN.length < want) RAIN.push({ x: rnd() * vw, y: rnd() * vh, s: .6 + rnd() * .6 });
    if (RAIN.length > want) RAIN.length = want;
    ctx.globalAlpha = snow ? .1 : .2; ctx.fillStyle = snow ? '#dfe8ff' : '#18263f'; ctx.fillRect(0, 0, vw, vh); ctx.globalAlpha = 1;
    const dt = 1 / 60;
    for (const d of RAIN) {
      if (snow) { d.y += 26 * d.s * dt; d.x += (Math.sin(T + d.s * 9) * 10 - 6) * dt; R(d.x, d.y, d.s > 1 ? 2 : 1, d.s > 1 ? 2 : 1, '#ffffff'); }
      else { d.y += 260 * d.s * dt; d.x -= 60 * d.s * dt; ctx.globalAlpha = .7; for (let k = 0; k < 7; k++) R(d.x + k * .3, d.y - k, 1, 1, k < 2 ? '#e8f0ff' : '#a8c0f0'); ctx.globalAlpha = 1; if (!PERF.eco && rnd() < .015) { R(d.x - 1, d.y + 1, 3, 1, '#cfe0ff'); d.y = vh + 9; } }
      if (d.y > vh + 6) { d.y = -6; d.x = rnd() * (vw + 60); } if (d.x < -6) d.x = vw + 4;
    }
  } else if (WX === 'fog') {
    if (!FOGC || FOGC.width !== vw || FOGC.height !== vh) { FOGC = mk(vw, vh); const v = FOGC.getContext('2d'), g = v.createRadialGradient(vw / 2, vh / 2 - 6, Math.min(vw, vh) * .12, vw / 2, vh / 2 - 6, Math.max(vw, vh) * .62); g.addColorStop(0, 'rgba(210,220,226,0)'); g.addColorStop(.45, 'rgba(210,220,226,.42)'); g.addColorStop(1, 'rgba(200,210,218,.8)'); v.fillStyle = g; v.fillRect(0, 0, vw, vh); }
    const ox = Math.round(P.x - cam.x - vw / 2), oy = Math.round(P.y - 8 - cam.y - vh / 2 + 6);
    ctx.drawImage(FOGC, ox, oy);
    ctx.fillStyle = 'rgba(200,210,218,.8)'; if (ox > 0) ctx.fillRect(0, 0, ox, vh); if (ox < 0) ctx.fillRect(vw + ox, 0, -ox, vh); if (oy > 0) ctx.fillRect(0, 0, vw, oy); if (oy < 0) ctx.fillRect(0, vh + oy, vw, -oy);
    if (!PERF.eco && CLOUD) { ctx.globalAlpha = .5; for (let i = 0; i < 3; i++) { const x = ((i * 173 + T * 9) % (vw + 200)) - 100, y = (i * 97 % vh) - 20; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .05; ctx.drawImage(CLOUD, x, y, 260, 130); ctx.restore(); } ctx.globalAlpha = 1; }
  }
}

// ---- pesca ----
function fishSpot() {
  if (!S || P.y >= WH * 16 || enemies.some(e => !e.dead && dist(e.x, e.y, P.x, P.y) < 90)) return null;
  const ca = Math.cos(P.ang), sa = Math.sin(P.ang), pts = [[ca * 14, sa * 14 - 2], [0, 12], [0, -16], [-14, -4], [14, -4]];
  for (const [dx, dy] of pts) { const tx = (P.x + dx) / 16 | 0, ty = (P.y + dy) / 16 | 0; if (!inb(tx, ty)) continue; const g = G[idx(tx, ty)]; if (g === 4 || g === 12) return { k: 'fish', label: 'Pescar', px: tx * 16 + 8, py: ty * 16 - 2, wx: tx * 16 + 8, wy: ty * 16 + 8, lava: g === 12 }; }
  return null;
}
function startFish(n) {
  if (!S.rod) { dialog([{ n: 'Nilo', t: 'Si tuviera una caña podría pescar aquí. Tomasa, la pescadora de Alba, seguro me presta una.' }]); return; }
  P.fish = { st: 'wait', t: (1.6 + rnd() * 2.8) * (WX === 'rain' ? .6 : 1), x: n.wx, y: n.wy, lava: n.lava, z: Z[idx(n.wx / 16 | 0, n.wy / 16 | 0)] };
  P.ang = Math.atan2(n.wy - P.y, n.wx - P.x); setDir(); sfx('roll');
}
function pickFish(f) {
  const night = NIGHT > .5;
  if (f.lava) return rnd() < .7 ? 'pez_magma' : 'bota';
  if (rnd() < (WX === 'rain' ? .04 : .015) + (night ? .02 : 0) + .01 * skR('pes')) return 'pez_alba';
  const tb = FISHT[f.z] || FISHT[1]; let tot = 0; for (const [, w] of tb) tot += w; let r = rnd() * tot; for (const [id, w] of tb) { r -= w; if (r <= 0) return id; } return tb[0][0];
}
function fishTick(dt, len) {
  const f = P.fish;
  if (len > .3 || P.roll > 0 || P.hurt > 0 || P.dead || P.blk) { P.fish = null; return; }
  f.t -= dt;
  if (f.st === 'wait') { if (input.atk) { P.fish = null; toast('Recogiste el sedal'); return; } if (f.t <= 0) { f.st = 'bite'; f.t = .9; sfx('eshot'); burst(f.x, f.y - 2, '#cfe6ff', 5, 30); } }
  else if (f.st === 'bite') { if (input.atk) { if (secretFish(f)) return; const id = pickFish(f), [w, n] = FISHHARD[id]; Object.assign(f, { st: 'reel', id, w: w * (1 + .1 * skR('pes')), need: n, hits: 0, miss: 0, t: 6, ph: rnd() * 6, sp: 2.2 + n * .7, c: .2 + rnd() * .6 }); sfx('swing'); } else if (f.t <= 0) { P.fish = null; toast('Se escapó. Toca Atacar apenas pique'); } }
  else if (f.st === 'reel') {
    f.ph += dt * f.sp; const m = .5 + Math.sin(f.ph) * .5;
    if (input.atk) { if (Math.abs(m - f.c) < f.w / 2) { f.hits++; sfx('hit'); burst(f.x, f.y - 2, '#ffffff', 6, 40); f.c = .15 + rnd() * .7; if (f.hits >= f.need) { catchFish(f.id); return; } } else { f.miss++; sfx('ui'); if (f.miss >= 2) { P.fish = null; toast('El pez rompió el sedal y se fue'); return; } } }
    if (f.t <= 0) { P.fish = null; toast('El pez se cansó de esperar y se fue'); }
  }
}
function catchFish(id) {
  P.fish = null; addItem(id); S.fishN++; const first = !S.fishLog[id]; S.fishLog[id] = (S.fishLog[id] || 0) + 1;
  sfx(id === 'pez_alba' || id === 'pez_magma' ? 'evo' : 'item'); toast('Pescaste: ' + ITEMS[id].n + (first ? ' (nuevo)' : ''), first ? 'evo' : undefined); questCheckBring();
}
function drawFish(x, y) {
  const f = P.fish, hx = x + (P.dir === 1 ? -6 : P.dir === 2 ? 6 : 3), hy = y - 18;
  const bob = f.st === 'bite' ? 2 + Math.round(Math.sin(T * 30)) : Math.round(Math.sin(T * 3));
  ctx.globalAlpha = .75; const n = 10; for (let i = 0; i <= n; i++) { const t = i / n; R(lerp(hx, f.x, t), lerp(hy, f.y - 2, t) + Math.sin(t * Math.PI) * 5, 1, 1, '#e8e8e8'); } ctx.globalAlpha = 1;
  R(f.x - 1, f.y - 3 + bob, 3, 3, '#ff4a3a'); R(f.x - 1, f.y - 3 + bob, 3, 1, '#ffffff');
  if (f.st === 'bite') { R(x - 1, y - 34, 2, 5, '#ffe14a'); R(x - 1, y - 28, 2, 2, '#ffe14a'); }
  if (f.st === 'reel') {
    const bx = x - 22, by = y - 36, W2 = 44; R(bx - 1, by - 1, W2 + 2, 7, '#1a1410'); R(bx, by, W2, 5, '#3a4a5a');
    R(bx + (f.c - f.w / 2) * W2, by, f.w * W2, 5, '#5fd36a'); const m = .5 + Math.sin(f.ph) * .5; R(bx + m * W2 - 1, by - 2, 2, 9, '#ffffff');
    for (let i = 0; i < f.need; i++) R(bx + i * 5, by + 7, 3, 2, i < f.hits ? '#ffe14a' : '#5a5a5a');
  }
}

// ---- pisos especiales en mazmorras (con la semilla del piso, igual en cooperativo) ----
const SPECS = { oscuro: ['Piso a oscuras', 'apenas ves, pero el oro vale el doble'], horda: ['Piso de la horda', 'más monstruos y más experiencia'], tesoro: ['Piso del tesoro', 'pocos monstruos y oro por el suelo'], maldito: ['Piso maldito', 'monstruos más fuertes que sueltan más botín'] };
function specFor(f) {
  if (f.last || f.relic || f.elite || DUN.fl < 2) return null;
  const h = hash2(DUN.seed & 65535, DUN.fl, 17); if (h > .3) return null;
  return ['oscuro', 'horda', 'tesoro', 'maldito'][Math.floor(h / .3 * 4)];
}
function specTxt() { return DUN && DUN.spec ? ' · ' + SPECS[DUN.spec][0] + ': ' + SPECS[DUN.spec][1] : ''; }
function specStart(d) {
  const sp = DUN.spec; if (!sp) return;
  const z = DUN.z, zd = ZONES[ZK[z]], nF = DFL[z - 1], lv = zd.lv[0] + Math.round((DUN.fl - 1) / Math.max(1, nF - 1) * (zd.lv[1] - zd.lv[0] + 2));
  const spot = r => { for (let t = 0; t < 14; t++) { const x = r.x + 1 + Math.floor(rnd() * (r.w - 2)), y = r.y + 1 + Math.floor(rnd() * (r.h - 2)); if (!solidT(x, y) && !O[idx(x, y)]) return [x * 16 + 8, y * 16 + 12]; } return null; };
  if (sp === 'horda') for (const r of d.rooms.slice(1)) for (let k = 0; k < ri(1, 2); k++) { const p = spot(r); if (p) { const e = mkEnemy(pick(zd.en), lv, p[0], p[1]); e.dun = true; enemies.push(e); } }
  if (sp === 'tesoro') { enemies = enemies.filter((e, i) => e.key || e.elite || i % 2 === 0); for (const r of d.rooms.slice(1)) if (rnd() < .7) { const p = spot(r); if (p) drops.push({ x: p[0], y: p[1], kind: 'gold', v: ri(8, 20) * z, t: 0, z: 0, vz: 0 }); } }
  if (sp === 'maldito') for (const e of enemies) { e.max = e.hp = Math.round(e.hp * 1.3); e.atk *= 1.3; e.cursed = 1; }
}

// ---- vecinos y encargos ----
const NEIGH = [
  { id: 'tomasa', town: 0, n: 'Tomasa la pescadora', pal: { skin: '#e0a87a', hair: '#8a8a94', shirt: '#3a6a8a', acc: '#e8d080', belt: '#4a3a22', pants: '#5a4a3a', boots: '#3a2a1a', bun: 1 } },
  { id: 'fermin', town: 1, n: 'Fermín el apicultor', pal: { skin: '#f2c39b', hair: '#3a2a1a', shirt: '#e0b040', acc: '#ffffff', belt: '#5a3a22', pants: '#6a5a3a', boots: '#4a3a22' } },
  { id: 'olga', town: 2, n: 'Olga la cartógrafa', pal: { skin: '#a8714f', hair: '#1a1010', shirt: '#7a3a5a', acc: '#f0dfae', belt: '#3a2a1a', pants: '#3a3a5a', boots: '#2a1a1a', bun: 1 } },
  { id: 'bruno', town: 3, n: 'Bruno el picapedrero', pal: { skin: '#c88a64', hair: '#6a3a1a', shirt: '#7a7a82', acc: '#c8b48a', belt: '#3a2a1a', pants: '#4a4a52', boots: '#2a2a2a' } },
  { id: 'runa', town: 4, n: 'Runa la pastora', pal: { skin: '#f2d2b8', hair: '#e8e0c8', shirt: '#b8c8e0', acc: '#7a5aa8', belt: '#5a4a3a', pants: '#6a6a7a', boots: '#4a3a2a' } },
];
const QUESTS = [
  { id: 'alba1', by: 'tomasa', kind: 'bring', it: 'pez_plata', n: 3, gold: 120, items: [['pocion', 2]], ask: 'Mis rodillas ya no me dejan llegar al río. ¿Me traerías 3 Peces plateados? Se pescan en los ríos de la pradera.', done: '¡Qué buenos peces! Esta noche cenamos bien. Toma, por la molestia.' },
  { id: 'alba2', by: 'tomasa', after: 'alba1', kind: 'bring', it: 'trucha', n: 2, gold: 250, items: [['plano_torre', 1]], ask: 'Mi difunto marido decía que las truchas del Bosque Susurro son las más sabrosas. ¿Me traes 2? Te daré algo que él guardaba.', done: 'Huelen igual que antes... Gracias. Él guardaba este plano de una torre de vigía. Ahora es tuyo.' },
  { id: 'pipo1', by: 'pipo', kind: 'kill', k: 'babosa', n: 10, gold: 80, items: [['afilar', 1]], ask: '¡Las babosas se comieron mis zanahorias! ¿Vences a 10 por mí? ¡Porfa!', done: '¡Eres el mejor! Toma, encontré esta piedra brillante.' },
  { id: 'lia1', by: 'lia', kind: 'kill', k: 'liebre', n: 6, gold: 90, items: [['pluma', 2]], ask: 'Las liebrecuerno asustan a mi gato. Si vences a 6, te doy mis plumas más lindas.', done: 'Mi gato ya sale a pasear. ¡Aquí tienes las plumas!' },
  { id: 'mus1', by: 'fermin', kind: 'kill', k: 'lobo', n: 8, gold: 260, items: [['colmillo', 1]], ask: 'Los lobos sombríos rondan mis colmenas por la noche. Vence a 8 y te pago bien.', done: 'Las abejas ya están tranquilas. Toma esto, me lo dejó un cazador.' },
  { id: 'mus2', by: 'fermin', after: 'mus1', kind: 'bring', it: 'madera', n: 5, gold: 120, gear: 'trebol', ask: 'Quiero hacer colmenas nuevas. ¿Me consigues 5 de madera? La sueltan los barriles de las mazmorras.', done: 'Con esto tengo para tres colmenas. Lleva este trébol, da suerte.' },
  { id: 'cae1', by: 'olga', kind: 'kill', k: 'esqueleto', n: 10, gold: 420, items: [['plano_taller', 1]], ask: 'No puedo dibujar las ruinas con tanto esqueleto suelto. Vence a 10 y te regalo un plano que encontré.', done: 'Por fin terminé el mapa de Caelmor. Este plano de taller es tuyo.' },
  { id: 'cae2', by: 'olga', after: 'cae1', kind: 'bring', it: 'carpa', n: 2, gold: 500, gear: 'sabio', ask: 'Dicen que las carpas doradas solo viven en el agua de las ruinas. Tráeme 2 para dibujarlas.', done: 'Son preciosas. Toma este anillo, lo hallé bajo una estatua.' },
  { id: 'hon1', by: 'bruno', kind: 'bring', it: 'piedra', n: 8, gold: 600, items: [['rubi', 1]], ask: 'Necesito 8 de piedra para reforzar el túnel antes de que se venga abajo.', done: 'El túnel aguanta. Encontré este rubí mientras picaba, quédatelo.' },
  { id: 'hon2', by: 'bruno', after: 'hon1', kind: 'kill', k: 'golem', n: 6, gold: 800, gear: 'yunque', ask: 'Los gólems de las cavernas aplastan a mis picadores. Vence a 6, por favor.', done: 'Ya podemos trabajar tranquilos. Toma este amuleto de los viejos forjadores.' },
  { id: 'niv1', by: 'runa', kind: 'kill', k: 'yeti', n: 5, gold: 900, items: [['prisma', 1]], ask: 'Los yetis se llevan a mis ovejas. Vence a 5 y te daré algo que brilla con todos los colores.', done: 'Mis ovejas vuelven a balar tranquilas. El prisma es tuyo.' },
  { id: 'niv2', by: 'runa', after: 'niv1', kind: 'bring', it: 'pez_hielo', n: 3, gold: 1200, gear: 'lucero', ask: 'Para el invierno necesito 3 Peces de escarcha de los lagos de las cumbres.', done: 'Con esto pasamos el invierno. Este lucero te guiará en la oscuridad.' },
];
const QBY = id => QUESTS.filter(q => q.by === id);
const qSt = q => S.quests[q.id] || null;
const qOpen = q => !qSt(q) && (!q.after || (S.quests[q.after] && S.quests[q.after].st === 2));
const qReady = q => { const s = qSt(q); if (!s || s.st !== 1) return false; return q.kind === 'kill' ? s.n >= q.n : (S.inv[q.it] || 0) >= q.n; };
function addNeighbors() {
  for (const nb of NEIGH) {
    const t = TOWNS[nb.town]; let px = null;
    for (const [dx, dy] of [[3, 5], [4, 5], [2, 6], [5, 4], [1, 6], [6, 6], [-2, 6], [3, 7], [0, 5]]) {
      const x = t.x + dx, y = t.y + dy; if (!inb(x, y) || solidT(x, y) || O[idx(x, y)]) continue;
      if (BSPOTS[nb.town] && BSPOTS[nb.town].some(s => Math.abs(s[0] - x) < 4 && Math.abs(s[1] - y) < 4)) continue;
      px = [x * 16 + 8, y * 16 + 12]; break;
    }
    if (!px) px = [(t.x + 2) * 16 + 8, (t.y + 4) * 16 + 12];
    npcs.push({ id: nb.id, role: 'vecino', town: nb.town, n: nb.n, x: px[0], y: px[1], dir: 0, pal: nb.pal, npc: true, hx: px[0], hy: px[1], t: rnd() * 3, fr: 0 });
  }
}
function questMark(n) {
  if (!S) return; const qs = QBY(n.id); let m = null;
  if (n.id === 'tomasa' && !S.rod) m = '!'; else if (qs.some(qReady)) m = '?'; else if (qs.some(qOpen)) m = '!';
  if (!m) return; const b = Math.round(Math.sin(T * 5)), x = Math.round(n.x), y = Math.round(n.y) - 30 + b;
  R(x - 2, y - 1, 5, 9, '#1a1410'); R(x - 1, y, 3, 7, m === '?' ? '#7de38f' : '#ffe14a'); R(x, y + 1, 1, 3, '#1a1410'); R(x, y + 5, 1, 1, '#1a1410');
}
function giveRewards(q) {
  if (q.gold) { S.gold += q.gold; } for (const [id, k] of q.items || []) addItem(id, k); if (q.gear) giveGear(q.gear, true);
  const parts = []; if (q.gold) parts.push(q.gold + ' de oro'); for (const [id, k] of q.items || []) parts.push(ITEMS[id].n + (k > 1 ? ' ×' + k : '')); if (q.gear) parts.push(GEAR[q.gear].n);
  return parts.join(', ');
}
function questTalk(n) {
  const qs = QBY(n.id); if (!qs.length && n.role !== 'vecino') return false; const nm = n.n;
  if (n.id === 'tomasa' && !S.rod) { S.rod = true; dialog([{ n: nm, t: 'Tú debes de ser Nilo. Toma esta caña vieja, yo ya no la uso. Acércate a un río o a un lago, toca Pescar, y cuando el corcho se hunda toca Atacar.' }, { n: nm, t: 'Luego, aprieta Atacar cuando la marca blanca pase por la franja verde. Los peces grandes piden más de un tirón.' }]); sfx('item'); return true; }
  for (const q of qs) if (qReady(q)) { if (q.kind === 'bring') { S.inv[q.it] -= q.n; if (S.inv[q.it] <= 0) delete S.inv[q.it]; } S.quests[q.id].st = 2; const r = giveRewards(q); sfx('chest'); dialog([{ n: nm, t: q.done }, { n: 'Encargo cumplido', t: 'Recibiste ' + r + '.' }]); saveGame(); return true; }
  for (const q of qs) { const s = qSt(q); if (s && s.st === 1) { dialog([{ n: nm, t: q.kind === 'kill' ? 'Vas ' + Math.min(s.n, q.n) + ' de ' + q.n + '. ¡Ánimo!' : 'Recuerda: ' + q.n + ' de ' + ITEMS[q.it].n + '. Tienes ' + (S.inv[q.it] || 0) + '.' }]); return true; } }
  for (const q of qs) if (qOpen(q)) { dialog([{ n: nm, t: q.ask, o: [['Aceptar encargo', () => { S.quests[q.id] = { st: 1, n: 0 }; toast('Nuevo encargo. Míralo en Menú, Encargos'); questCheckBring(); }], ['Ahora no', null]] }]); return true; }
  if (n.role === 'vecino') { dialog([{ n: nm, t: qs.length && qs.every(q => qSt(q) && qSt(q).st === 2) ? 'Gracias por todo lo que hiciste por mí. Este pueblo te debe mucho.' : 'Buenos días, viajero.' }]); return true; }
  return false;
}
function questKill(k) {
  if (!S) return;
  for (const q of QUESTS) { const s = qSt(q); if (!s || s.st !== 1 || q.kind !== 'kill' || q.k !== k) continue; s.n++; if (s.n === q.n) toast('Encargo listo: vuelve con ' + NEIGHN(q.by), 'evo'); else if (s.n < q.n && (s.n % 2 === 0 || q.n - s.n <= 2)) toast('Encargo: ' + s.n + ' de ' + q.n + ' ' + EN[k].n.toLowerCase()); }
}
function questCheckBring() { for (const q of QUESTS) { const s = qSt(q); if (s && s.st === 1 && q.kind === 'bring' && !s.told && (S.inv[q.it] || 0) >= q.n) { s.told = 1; toast('Encargo listo: vuelve con ' + NEIGHN(q.by), 'evo'); } } }
function NEIGHN(id) { const n = npcs.find(x => x.id === id); return n ? n.n : id; }
function tabEncargos() {
  const act = QUESTS.filter(q => qSt(q) && qSt(q).st === 1), done = QUESTS.filter(q => qSt(q) && qSt(q).st === 2), open = QUESTS.filter(q => { if (!qOpen(q)) return false; const nb = NEIGH.find(x => x.id === q.by), tw = nb ? nb.town : 0; return tw === 0 || !!S.bosses[BOSSES[tw - 1].id]; });
  const town = q => { const nb = NEIGH.find(x => x.id === q.by); return TOWNS[nb ? nb.town : 0].n; };
  const row = q => { const s = qSt(q), prog = q.kind === 'kill' ? 'Vence a ' + q.n + ' ' + EN[q.k].n.toLowerCase() + ' (' + Math.min(s.n, q.n) + ' de ' + q.n + ')' : 'Lleva ' + q.n + ' de ' + ITEMS[q.it].n + ' (tienes ' + (S.inv[q.it] || 0) + ')'; return `<div class="card"><div class="wname">${esc(NEIGHN(q.by))} · ${esc(town(q))}</div><p>${esc(prog)}</p>${qReady(q) ? '<p style="color:#7de38f">Listo: vuelve a hablarle.</p>' : ''}</div>`; };
  return `<h2>Encargos de los vecinos</h2>${act.length ? `<div class="grid">${act.map(row).join('')}</div>` : '<p class="mut">No tienes encargos activos. Los vecinos con un signo ! sobre la cabeza tienen algo que pedirte.</p>'}
  ${open.length ? `<h3>Quién pide ayuda</h3><p class="mut">${open.map(q => esc(NEIGHN(q.by)) + ' en ' + esc(town(q))).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}</p>` : ''}
  <h3>Cumplidos · ${done.length} de ${QUESTS.length}</h3><p class="mut">${done.map(q => esc(NEIGHN(q.by))).join(' · ') || 'Todavía ninguno.'}</p>
  <h3>Pesca</h3><p class="mut">${S.rod ? 'Peces atrapados: ' + S.fishN + '. Especies: ' + Object.keys(S.fishLog).filter(k => k !== 'bota').length + ' de 7. Llueve: pican más rápido. De noche y con lluvia aparece el raro Pez del alba.' : 'Tomasa, la pescadora de Alba, tiene una caña para ti.'}</p>`;
}
XTABS.push({ k: 'encargos', n: 'Encargos', f: tabEncargos });
// vender peces en los pueblos
XACTS.sell = v => { const it = ITEMS[v]; if (!it || !it.sell || !S.inv[v] || curZone !== 0) return; S.inv[v]--; if (!S.inv[v]) delete S.inv[v]; S.gold += it.sell; sfx('coin'); toast('Vendiste ' + it.n + ' por ' + it.sell + ' de oro'); };
