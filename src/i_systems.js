// ================= sistemas: construcción, equipo, forja, trampas, salas secretas y fases de jefe =================
// ---------- construcción del pueblo ----------
const BKEYS = ['fuente', 'huerto', 'torre', 'taller'];
const BTYPES = {
  fuente: { n: 'Fuente del Alba', act: 'Beber', d: 'Bebe de ella para recuperar toda tu vida. Cada fuente construida te da 4 de vida máxima.', cost: { gold: 120, madera: 2, piedra: 3 } },
  huerto: { n: 'Huerto', act: 'Cosechar', d: 'Cada 6 minutos de juego puedes cosechar materiales.', cost: { gold: 90, madera: 4, piedra: 1 } },
  torre: { n: 'Torre del vigía', act: 'Mirar', d: 'Desde arriba ves la región. Cada torre te da 5% más de experiencia.', cost: { gold: 160, madera: 3, piedra: 4 } },
  taller: { n: 'Taller de forja', act: 'Forja', d: 'Aquí puedes fusionar armas. Cada taller baja 10% el costo de fusión.', cost: { gold: 200, madera: 3, piedra: 3 } },
};
const BSPOTS = []; // por pueblo: [[x, y, tipo]]
const BLDAT = {}; // índice de baldosa ancla -> {ti, k}
function findBuildSpots() {
  TOWNS.forEach((t, ti) => {
    const got = [], avoid = [[t.x, t.y, 5], [t.x - 3, t.y - 2, 3], [t.x + 6, t.y + 3, 3], [t.x - 5, t.y + 3, 3]];
    HOUSES.filter(h => h[3] === ti).forEach(h => avoid.push([h[0] + 1, h[1] - 1, 4.5]));
    const ok = (x, y) => { for (const [dx, dy] of [[0, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]]) { const X = x + dx, Y = y + dy; if (!inb(X, Y)) return false; const i = idx(X, Y); if (TOWNMAP[i] !== ti + 1 || solidT(X, Y) || O[i] || (dy >= 0 && PATH[i])) return false; } return true; };
    for (let r = 5; r <= 11 && got.length < 4; r++) for (let a = 0; a < 20 && got.length < 4; a++) {
      const an = a / 20 * TAU + r * .7, x = Math.round(t.x + Math.cos(an) * r * 1.2), y = Math.round(t.y + Math.sin(an) * r * .85);
      if (!ok(x, y)) continue; if (avoid.some(([ax, ay, d]) => Math.hypot(x - ax, y - ay) < d)) continue; if (got.some(([gx, gy]) => Math.hypot(x - gx, y - gy) < 4.5)) continue;
      got.push([x, y]);
    }
    BSPOTS[ti] = got.map(([x, y], k) => [x, y, BKEYS[k]]);
    BSPOTS[ti].forEach(([x, y, k]) => BLDAT[idx(x, y)] = { ti, k });
  });
}
const built = (ti, k) => !!(S && S.builds[ti] && S.builds[ti][k]);
const builtCount = k => S ? Object.values(S.builds).filter(b => b && b[k]).length : 0;
// si el héroe quedó dentro de algo sólido (por ejemplo, una obra recién construida), lo lleva al lugar libre más cercano
function unstick(Q = P) {
  if (!S || boxFree(Q.x, Q.y, 4)) return false;
  for (let r = 4; r <= 160; r += 4) for (let a = 0; a < 16; a++) { const x = Q.x + Math.cos(a / 16 * TAU) * r, y = Q.y + Math.sin(a / 16 * TAU) * r; if (boxFree(x, y, 4) && !solidT(x / 16 | 0, y / 16 | 0)) { Q.x = x; Q.y = y; Q.kx = Q.ky = 0; return true; } }
  return false;
}
// botón de emergencia: lleva al héroe a la hoguera del último pueblo donde descansó
function goToFire() {
  if (!S || P.dead) return;
  if (CO.on && CO.role === 'guest' && CO.R) { P.x = CO.R.x; P.y = CO.R.y; unstick(); P.kx = P.ky = 0; P.inv = 1.5; snapCam(); toast('Volviste junto a ' + CO.R.n); return; }
  const t = TOWNS[S.spawn || 0];
  DUN = null; enemies = []; projs = []; drops = []; MARKS = []; if (boss) { boss = null; $('bossbar').classList.add('hidden'); }
  P.x = t.x * 16 + 8; P.y = (t.y + 2) * 16 + 8; P.kx = P.ky = 0; P.roll = 0; P.inv = 1.5; unstick(); MIN = null;
  curZone = -1; snapCam(); saveGame(); sfx('heal'); burst(P.x, P.y - 8, '#ffcf4a', 16); toast('Volviste a la hoguera de ' + t.n);
}
function applyBuilds() {
  BSPOTS.forEach((sp, ti) => sp.forEach(([x, y, k]) => { const i = idx(x, y), b = built(ti, k); O[i] = b ? 29 : 31; O[i + 1] = b ? 30 : 0; }));
}
function bCost(ti, k) { const c = BTYPES[k].cost, m = 1 + ti * .5, o = { gold: Math.round(c.gold * m) }; o.madera = c.madera + (ti >> 1); o.piedra = c.piedra + (ti >> 1); o['plano_' + k] = 1; return o; }
function canBuild(ti, k) { const c = bCost(ti, k); return !built(ti, k) && S.gold >= c.gold && Object.keys(c).every(it => it === 'gold' || (S.inv[it] || 0) >= c[it]); }
function doBuild(ti, k) {
  if (!canBuild(ti, k)) return; const c = bCost(ti, k); S.gold -= c.gold; for (const it in c) if (it !== 'gold') { S.inv[it] -= c[it]; if (S.inv[it] <= 0) delete S.inv[it]; }
  (S.builds[ti] = S.builds[ti] || {})[k] = 1; applyBuilds(); if (unstick()) snapCam(); if (MIN && !boxFree(MIN.x, MIN.y, 3)) { MIN.x = P.x; MIN.y = P.y; } sfx('evo'); shake = .25;
  const sp = BSPOTS[ti].find(s => s[2] === k); if (sp) for (let i = 0; i < 3; i++) burst(sp[0] * 16 + 16, sp[1] * 16, '#ffcf4a', 20, 80);
  toast('Construiste ' + BTYPES[k].n + ' en ' + TOWNS[ti].n, 'evo');
  if (BKEYS.every(x => built(ti, x))) { const g = TOWNG[ti]; S.gold += 250 + ti * 150; giveGear(g, true); setTimeout(() => dialog([{ n: TOWNS[ti].n, t: '¡El pueblo está completo! Los vecinos te regalan ' + (250 + ti * 150) + ' de oro y ' + GEAR[g].n + '.' }]), 500); }
  saveGame();
}
function townHere() { const t = TOWNMAP[idx(clamp(P.x / 16 | 0, 0, MW - 1), clamp(P.y / 16 | 0, 0, MH - 1))]; return t && !DUN ? t - 1 : -1; }
function useBuilding(ti, k) {
  if (k === 'fuente') { S.hp = maxHp(); sfx('heal'); burst(P.x, P.y - 8, '#6fd6ff', 18); toast('El agua de la fuente te devuelve toda la vida'); }
  else if (k === 'huerto') {
    const last = S.harv[ti] ?? -1e9, left = Math.ceil((360 - (S.time - last)) / 60);
    if (S.time - last < 360) { toast('El huerto aún está creciendo. Vuelve en unos ' + left + ' min'); return; }
    S.harv[ti] = S.time; const got = []; for (let i = 0; i < 2 + (ti >> 1); i++) { const it = pick(['ascua', 'escarcha', 'chispa', 'pluma', 'destello', 'madera', 'madera', 'pocion', 'hierbas', 'hierbas']); addItem(it); got.push(ITEMS[it].n); }
    sfx('item'); toast('Cosechaste: ' + got.join(', ')); saveGame();
  }
  else if (k === 'torre') {
    let arr = S.explored.split(''); if (arr.length !== CHW * CHH) arr = new Array(CHW * CHH).fill('0'); const t = TOWNS[ti];
    for (let y = 0; y < CHH; y++) for (let x = 0; x < CHW; x++) if (Math.hypot(x * 8 + 4 - t.x, y * 8 + 4 - t.y) < 48) arr[y * CHW + x] = '1';
    S.explored = arr.join(''); applyFog(); sfx('ui'); toast('Desde la torre ves toda la región. Mira el mapa en el menú');
  }
  else if (k === 'taller') openMenu('forja');
}
// ---------- equipo ----------
const SLOTN = { armor: 'Armadura', ring: 'Anillo', amulet: 'Amuleto' };
const STATN = { def: 'Defensa', hp: 'Vida', atk: '% daño', crit: '% crítico', spd: '% velocidad', xp: '% experiencia', regen: 'Vida cada 5 s', pot: '% curación de pociones', mdmg: '% daño de espíritus', gold: '% oro', dur: '% menos desgaste' };
const GEAR = {
  tunica: { n: 'Túnica de lino', slot: 'armor', st: { def: 1, hp: 5 }, col: '#c8b48a', price: 180 },
  jubon: { n: 'Jubón de cuero', slot: 'armor', st: { def: 2, hp: 10 }, col: '#8a5a2c', price: 420 },
  cota: { n: 'Cota de anillas', slot: 'armor', st: { def: 4, hp: 12, spd: -4 }, col: '#9aa4b0' },
  coraza: { n: 'Coraza de bronce', slot: 'armor', st: { def: 6, hp: 20, spd: -6 }, col: '#c8963a' },
  escamas: { n: 'Peto de escamas', slot: 'armor', st: { def: 5, hp: 18, regen: 1 }, col: '#4a8a6a' },
  vigia: { n: 'Armadura del vigía', slot: 'armor', st: { def: 8, hp: 28, crit: 3 }, col: '#4a5a8a' },
  manto: { n: 'Manto de bruma', slot: 'armor', st: { def: 5, hp: 15, spd: 8 }, col: '#6a5a8a' },
  egida: { n: 'Égida del Alba', slot: 'armor', st: { def: 11, hp: 45, regen: 2 }, col: '#e6c86a' },
  cobre: { n: 'Anillo de cobre', slot: 'ring', st: { atk: 4 }, col: '#c87a4a', price: 380 },
  halcon: { n: 'Anillo del halcón', slot: 'ring', st: { crit: 6 }, col: '#d9c9a8' },
  brasa: { n: 'Anillo de brasa', slot: 'ring', st: { atk: 8, def: -1 }, col: '#ff6a3d' },
  ligera: { n: 'Sortija del viento', slot: 'ring', st: { spd: 10 }, col: '#7de38f' },
  sabio: { n: 'Anillo del sabio', slot: 'ring', st: { xp: 12 }, col: '#7fb3ff' },
  sangre: { n: 'Anillo de luna roja', slot: 'ring', st: { atk: 6, regen: 1 }, col: '#c0303a' },
  coloso: { n: 'Anillo del coloso', slot: 'ring', st: { hp: 30, def: 2 }, col: '#8a8a7a' },
  vientos: { n: 'Anillo de los cinco vientos', slot: 'ring', st: { atk: 10, crit: 5, spd: 5 }, col: '#e8a0ff' },
  bellota: { n: 'Amuleto de bellota', slot: 'amulet', st: { regen: 1 }, col: '#a8743a', price: 300 },
  eco: { n: 'Colgante del eco', slot: 'amulet', st: { mdmg: 25 }, col: '#d59cff' },
  peregrino: { n: 'Amuleto del peregrino', slot: 'amulet', st: { pot: 40, hp: 10 }, col: '#ff8a7a' },
  trebol: { n: 'Trébol de la suerte', slot: 'amulet', st: { gold: 30, crit: 2 }, col: '#4ac87a' },
  yunque: { n: 'Dije del yunque', slot: 'amulet', st: { dur: 40, def: 2 }, col: '#9aa4b0' },
  lucero: { n: 'Medallón del lucero', slot: 'amulet', st: { xp: 8, regen: 1, hp: 15 }, col: '#ffe14a' },
  raiz: { n: 'Amuleto de raíz antigua', slot: 'amulet', st: { hp: 25, regen: 2 }, col: '#6a9a4a' },
  corazon: { n: 'Corazón del Alba', slot: 'amulet', st: { regen: 3, hp: 30, def: 3, atk: 5 }, col: '#ff5a4a' },
};
const GEARDROP = { 1: ['jubon', 'cota', 'halcon', 'cobre', 'bellota', 'trebol'], 2: ['cota', 'escamas', 'ligera', 'sabio', 'eco', 'peregrino'], 3: ['coraza', 'manto', 'brasa', 'sangre', 'yunque', 'lucero'], 4: ['vigia', 'coraza', 'coloso', 'sangre', 'raiz', 'lucero'], 5: ['vigia', 'egida', 'vientos', 'coloso', 'corazon', 'raiz'] };
const TOWNG = ['halcon', 'eco', 'manto', 'vientos', 'corazon'];
const SHOPG = ['tunica', 'jubon', 'cobre', 'bellota'];
function gearStat(k) { if (!S || !S.gear) return 0; let v = 0; for (const s in S.gear) { const g = GEAR[S.gear[s]]; if (g && g.st[k]) v += g.st[k]; } return v + skStat(k) + buffStat(k); }
function gearDesc(id) { const g = GEAR[id]; return Object.entries(g.st).map(([k, v]) => (v > 0 ? '+' : '') + v + (STATN[k][0] === '%' ? '' : ' ') + STATN[k]).join(', '); }
function giveGear(id, quiet) { if (!GEAR[id]) return; S.gearInv.push(id); if (!quiet) toast('Obtuviste ' + GEAR[id].n + '. Equípalo en Menú, Equipo', 'evo'); }
const HERO_BASE = { shirt: HERO1.shirt, cape: HERO1.cape };
function applyGearLook() { const a = S && GEAR[S.gear.armor]; HERO1.shirt = a ? a.col : HERO_BASE.shirt; HERO1.cape = a ? shade(a.col, -.35) : HERO_BASE.cape; }
function equipGear(i) {
  const id = S.gearInv[i], g = GEAR[id]; if (!g) return; const cur = S.gear[g.slot];
  S.gearInv.splice(i, 1); if (cur) S.gearInv.push(cur); S.gear[g.slot] = id; S.hp = Math.min(S.hp, maxHp()); applyGearLook(); sfx('mat'); toast('Te pusiste ' + g.n);
}
function unequipGear(slot) { const cur = S.gear[slot]; if (!cur) return; S.gearInv.push(cur); S.gear[slot] = null; S.hp = Math.min(S.hp, maxHp()); applyGearLook(); sfx('ui'); }
// ---------- forja (fusión de armas) ----------
let forjaFod = -1;
function fuseCost(f) { return Math.round((60 + 50 * node(f).tier + f.lvl * 4) * Math.max(.5, 1 - .1 * builtCount('taller'))); }
function fuseGain(b, f) { const cap = TCAP[node(b).tier], o = {}; for (const k of ['atq', ...ELS]) { const add = Math.round((f.s[k] || 0) * .3); const nv = Math.min(cap, b.s[k] + add); if (nv > b.s[k]) o[k] = nv - b.s[k]; } return o; }
function doFuse(bi, fi) {
  const b = S.weapons[bi], f = S.weapons[fi]; if (!b || !f || bi === fi || fi === S.eq) return; const cost = fuseCost(f); if (S.gold < cost) { toast('No te alcanza el oro'); return; }
  const g = fuseGain(b, f); for (const k in g) b.s[k] += g[k]; b.pm += 1; S.gold -= cost;
  S.weapons.splice(fi, 1); if (S.eq > fi) S.eq--; if (menuW > fi) menuW--; menuW = clamp(menuW, 0, S.weapons.length - 1); forjaFod = -1;
  sfx('evo'); shake = .2; toast(node(f).name + ' se fundió en ' + node(b).name + ' (+1 PM)', 'evo'); saveGame();
}
// ---------- menús ----------
function tabEquipo() {
  const slot = s => { const g = GEAR[S.gear[s]]; return `<div class="card${g ? ' eq' : ''}"><div class="wname"><span class="dot" style="background:${g ? g.col : '#3d4a4a'}"></span>${SLOTN[s]}: ${g ? esc(g.n) : 'nada'}</div><div class="mut">${g ? gearDesc(S.gear[s]) : 'Busca equipo en cofres de mazmorras, guardianes y en la tienda.'}</div>${g ? `<div class="btns"><button class="btn sec" data-a="gun:${s}">Quitar</button></div>` : ''}</div>`; };
  const tot = Object.keys(STATN).map(k => [k, gearStat(k)]).filter(([, v]) => v).map(([k, v]) => (v > 0 ? '+' : '') + v + (STATN[k][0] === '%' ? '' : ' ') + STATN[k]).join(' · ');
  const inv = S.gearInv.map((id, i) => [id, i]).sort((a, b) => GEAR[a[0]].slot.localeCompare(GEAR[b[0]].slot));
  return `<h2>Equipo</h2><p class="mut">Llevas una armadura, un anillo y un amuleto. ${tot ? 'En total: ' + tot + '.' : ''}</p><div class="grid">${['armor', 'ring', 'amulet'].map(slot).join('')}</div>
  <h3>Guardado</h3>${inv.length ? `<div class="mats">${inv.map(([id, i]) => `<div class="mat"><span><span class="dot" style="background:${GEAR[id].col}"></span>${esc(GEAR[id].n)} · ${SLOTN[GEAR[id].slot]}<br><span class="mut">${gearDesc(id)}</span></span><button class="btn" data-a="geq:${i}">Equipar</button></div>`).join('')}</div>` : '<p class="mut">No tienes más equipo guardado.</p>'}`;
}
function tabPueblo() {
  const ti = townHere(); if (ti < 0) return '<h2>Construir</h2><p class="mut">Ve a un pueblo para construir.</p>';
  const rows = BSPOTS[ti].map(([, , k]) => { const b = BTYPES[k], c = bCost(ti, k), done = built(ti, k);
    const need = Object.entries(c).map(([it, v]) => { const have = it === 'gold' ? S.gold : (S.inv[it] || 0); return `<li class="${have >= v ? 'y' : 'n'}">${have >= v ? '✓' : '✗'} ${it === 'gold' ? 'Oro' : esc(ITEMS[it].n)} ${v} (tienes ${have})</li>`; }).join('');
    return `<div class="card${done ? ' eq' : ''}"><div class="wname">${esc(b.n)}${done ? ' · construido' : ''}</div><p class="mut">${esc(b.d)}</p>${done ? '' : `<ul class="req">${need}</ul><button class="btn" data-a="bld:${k}" ${canBuild(ti, k) ? '' : 'disabled'}>Construir</button>`}</div>`; }).join('');
  const n = BKEYS.filter(k => built(ti, k)).length;
  return `<h2>Construir en ${esc(TOWNS[ti].n)} · ${n} de 4</h2><p class="mut">Cada obra necesita su plano, madera, piedra y oro. Los planos aparecen en cofres de mazmorras, salas secretas y guardianes; la madera sale de barriles y la piedra de cofres, y Tobin vende ambas. Si completas las 4 obras, los vecinos te dan un premio. Los cimientos con estacas marcan dónde va cada una.</p><div class="grid">${rows}</div>`;
}
function tabForja() {
  if (S.weapons.length < 2) return '<h2>Forja</h2><p class="mut">Necesitas al menos dos armas: una que mejora y otra que se funde en ella.</p>';
  menuW = clamp(menuW, 0, S.weapons.length - 1); const b = S.weapons[menuW];
  if (forjaFod === menuW || forjaFod >= S.weapons.length || forjaFod === S.eq) forjaFod = -1;
  const opts = S.weapons.map((w, i) => [w, i]).filter(([, i]) => i !== menuW && i !== S.eq);
  let det = '';
  if (forjaFod >= 0) { const f = S.weapons[forjaFod], g = fuseGain(b, f), cost = fuseCost(f);
    det = `<div class="card detail"><p>Fundir <b>${esc(node(f).name)}</b> en <b>${esc(node(b).name)}</b>.</p><p>${Object.keys(g).length ? 'Gana: ' + Object.entries(g).map(([k, v]) => '+' + v + ' ' + STN[k]).join(', ') : 'No gana atributos (ya está en el máximo de su forma)'} y 1 punto de mejora.</p><p class="mut">${esc(node(f).name)} desaparece. Cuesta ${cost} de oro (tienes ${S.gold}).</p><button class="btn" data-a="fuse:${forjaFod}" ${S.gold >= cost ? '' : 'disabled'}>Fusionar</button></div>`; }
  return `<h2>Forja</h2><p class="mut">Funde un arma en otra: la que mejora gana un 30% de los atributos de la otra (hasta el máximo de su forma) y un punto de mejora. No se puede fundir el arma que llevas equipada.</p>
  <h3>Arma que mejora</h3><div class="btns">${S.weapons.map((w, i) => `<button class="chip${i === menuW ? ' on' : ''}" data-a="fbase:${i}">${esc(node(w).name)} Nv ${w.lvl}</button>`).join('')}</div>
  <h3>Arma que se funde</h3>${opts.length ? `<div class="btns">${opts.map(([w, i]) => `<button class="chip${i === forjaFod ? ' on' : ''}" data-a="ffod:${i}">${esc(node(w).name)} · Ata ${w.s.atq}</button>`).join('')}</div>` : '<p class="mut">No hay otra arma para fundir (no puede ser la equipada).</p>'}${det}`;
}
function sysAct(k, v) {
  if (k === 'geq') equipGear(+v);
  else if (k === 'gun') unequipGear(v);
  else if (k === 'bld') doBuild(townHere(), v);
  else if (k === 'fbase') { menuW = +v; forjaFod = -1; }
  else if (k === 'ffod') forjaFod = +v;
  else if (k === 'fuse') doFuse(menuW, +v);
  else if (k === 'buyg') { const g = GEAR[v]; if (g && g.price && S.gold >= g.price) { S.gold -= g.price; giveGear(v); sfx('coin'); } }
}
const SYSACTS = ['geq', 'gun', 'bld', 'fbase', 'ffod', 'fuse', 'buyg'];
// ---------- trampas y grietas ----------
let trapT = 0, crackHint = 0;
const spikeUp = (tx, ty) => ((T + (tx * 7 + ty * 3) % 5 * .3) % 2.2) < .8;
const ventOn = (tx, ty) => ((T + (tx + ty) % 3) % 3.2) < 1.1;
function updTraps(dt) {
  if (!DUN || P.dead) return; trapT -= dt; crackHint -= dt;
  const tx = P.x / 16 | 0, ty = (P.y - 2) / 16 | 0, dmg = 5 + DUN.z * 4 + DUN.fl * .6;
  if (P.roll <= 0 && O[idx(tx, ty)] === 27 && spikeUp(tx, ty)) hurtPlayer(dmg, P.x, P.y + 10);
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) { if (!inb(x, y)) continue; const o = O[idx(x, y)];
    if (o === 28 && ventOn(x, y) && dist(P.x, P.y - 4, x * 16 + 8, y * 16 + 6) < 15) hurtPlayer(dmg * 1.2, x * 16 + 8, y * 16 + 8);
    if (o === 26 && crackHint <= 0 && !S.crackSeen) { crackHint = 999; S.crackSeen = 1; toast('Esa pared se ve agrietada... quizá se rompa a golpes'); } }
}
function breakCrack(x, y) {
  O[idx(x, y)] = 0; burst(x * 16 + 8, y * 16 + 8, '#8a7a6c', 24, 80); shake = .2; sfx('boom');
  if (CO.on && CO.role === 'guest') { coopSend({ t: 'barrel', x, y }); return; } if (CO.on && CO.role === 'host') CO.br.push([x, y]);
  toast('¡Encontraste una sala secreta!', 'evo');
}
// ---------- marcas de impacto de los jefes ----------
let MARKS = [];
function updMarks(dt) {
  for (const m of MARKS) { m.t -= dt; if (m.t <= 0 && !m.done) { m.done = true; burst(m.x, m.y, m.col, 14, 90); sfx('boom'); for (const q of tgList()) if (dist(q.x, q.y, m.x, m.y) < m.r) hurtTG(m.dmg, m.x, m.y, q); } }
  MARKS = MARKS.filter(m => m.t > -.15);
}
function drawMarks() {
  for (const m of MARKS) { const k = clamp(1 - m.t / m.t0, 0, 1); ctx.globalAlpha = .18 + k * .3; pell(m.x, m.y, m.r, Math.round(m.r * .55), m.t > 0 ? '#ff3a2a' : '#ffffff'); ctx.globalAlpha = .7; pell(m.x, m.y, Math.max(1, Math.round(m.r * k)), Math.max(1, Math.round(m.r * .55 * k)), m.col); ctx.globalAlpha = 1; }
}
// ---------- dibujo de objetos nuevos ----------
const BSPR = {};
function genSysSprites() {
  { const c = mk(34, 28), P = painter(c, 1201); P.ell(17, 25, 15, 3, 'rgba(0,0,0,.3)'); P.rect(3, 14, 28, 11, '#a8a296'); P.rect(3, 14, 28, 2, '#d6cfbf'); P.rect(3, 23, 28, 2, '#6f6a62'); P.rect(6, 16, 22, 5, '#3a8ab8'); P.rect(6, 16, 22, 1, '#9fe8ff'); P.rect(15, 4, 4, 12, '#a8a296'); P.rect(15, 4, 4, 1, '#d6cfbf'); P.ell(17, 4, 5, 2, '#a8a296'); P.rect(16, 1, 2, 3, '#6fd6ff'); BSPR.fuente = { c, dx: 0, dy: -12 }; }
  { const c = mk(34, 24), P = painter(c, 1202); P.ell(17, 22, 16, 2, 'rgba(0,0,0,.25)'); P.rect(2, 8, 30, 14, '#6e4826'); for (let r = 0; r < 3; r++) { P.rect(4, 10 + r * 4, 26, 2, '#4a2e18'); for (let k = 0; k < 6; k++) { P.rect(5 + k * 4, 8 + r * 4, 2, 3, k % 2 ? '#4ac87a' : '#7de38f'); if ((k + r) % 3 === 0) P.p(6 + k * 4, 8 + r * 4, '#ff6a3d'); } } for (let k = 0; k <= 8; k++) P.rect(1 + k * 4, 5, 1, 17, '#c8a06a'); P.rect(1, 6, 33, 1, '#c8a06a'); P.rect(1, 20, 33, 1, '#c8a06a'); BSPR.huerto = { c, dx: 0, dy: -8 }; }
  { const c = mk(26, 50), P = painter(c, 1203); P.ell(13, 47, 11, 2, 'rgba(0,0,0,.3)'); P.rect(5, 12, 16, 36, '#9a948a'); P.rect(5, 12, 3, 36, '#c9c2b6'); P.rect(18, 12, 3, 36, '#6f6a62'); for (let y = 16; y < 46; y += 5) P.rect(5, y, 16, 1, '#7a746a'); P.rect(10, 38, 6, 10, '#3a2a1a'); P.rect(11, 20, 4, 5, '#2a1a12'); P.rect(11, 21, 4, 3, '#ffcf4a'); P.rect(3, 8, 20, 5, '#8a847a'); for (let k = 0; k < 5; k++) P.rect(3 + k * 4, 5, 2, 3, '#8a847a'); P.rect(12, 0, 1, 6, '#5a3a22'); P.rect(13, 0, 5, 3, '#c0503a'); BSPR.torre = { c, dx: 3, dy: -34 }; }
  { const c = mk(34, 34), P = painter(c, 1204); P.ell(17, 32, 16, 2, 'rgba(0,0,0,.3)'); P.rect(2, 14, 30, 18, '#8a5a2c'); P.rect(2, 14, 30, 2, '#b07c48'); for (let x = 4; x < 32; x += 5) P.rect(x, 16, 1, 16, '#6e4826'); P.rect(0, 8, 34, 7, '#7a3a2a'); P.rect(0, 8, 34, 2, '#a05a3a'); P.rect(25, 0, 5, 10, '#6f6a62'); P.rect(25, 0, 5, 1, '#9a948a'); P.rect(6, 22, 9, 10, '#2a1a12'); P.rect(7, 23, 7, 3, '#ff8a3d'); P.rect(19, 24, 9, 4, '#4a4a54'); P.rect(21, 28, 5, 4, '#3a3a44'); P.rect(19, 24, 9, 1, '#9aa4b0'); BSPR.taller = { c, dx: 0, dy: -18 }; }
}
function drawSysObj(o, tx, ty) {
  const X = tx * 16, Y = ty * 16;
  if (o === 30) return true;
  if (o === 29) { const b = BLDAT[idx(tx, ty)]; if (!b) return true; const s = BSPR[b.k]; ctx.drawImage(s.c, X + s.dx, Y + s.dy);
    if (b.k === 'fuente' && (T * 4 | 0) % 2) R(X + 10 + (T * 9 % 12), Y + 4 - s.dy - 12, 1, 1, '#ffffff');
    if (b.k === 'taller') { const f = Math.round(Math.sin(T * 12)); R(X + 8, Y + 4 + f, 5, 2, '#ffb238'); LIGHTS.push([X + 10, Y + 6, 40]); if (rnd() < .15) parts.push({ x: X + 27, y: Y - 18, vx: 4, vy: -12, life: 1.2, max: 1.2, col: '#8a8480', sz: 2, g: 0 }); }
    if (b.k === 'torre') LIGHTS.push([X + 16, Y - 14, 36]);
    return true; }
  if (o === 31) { const ga = ctx.globalAlpha; ctx.globalAlpha = .55; for (let k = 0; k < 8; k++) { R(X + k * 4, Y + 2, 2, 1, '#e6dcc0'); R(X + k * 4, Y + 14, 2, 1, '#e6dcc0'); } R(X, Y + 2, 1, 13, '#e6dcc0'); R(X + 31, Y + 2, 1, 13, '#e6dcc0'); ctx.globalAlpha = ga; R(X + 2, Y - 4, 2, 9, '#8a5a2c'); R(X + 28, Y - 4, 2, 9, '#8a5a2c'); R(X + 12, Y - 6, 8, 6, '#c8a06a'); R(X + 13, Y - 5, 6, 1, '#6e4826'); R(X + 13, Y - 3, 4, 1, '#6e4826'); R(X + 15, Y, 2, 6, '#8a5a2c'); return true; }
  if (o === 26) { R(X, Y, 16, 16, '#3a302a'); R(X, Y, 16, 2, '#5a4c42'); const c = '#120c0a'; R(X + 7, Y + 2, 1, 4, c); R(X + 6, Y + 6, 1, 3, c); R(X + 8, Y + 8, 1, 4, c); R(X + 4, Y + 9, 2, 1, c); R(X + 9, Y + 12, 2, 1, c); R(X + 10, Y + 5, 3, 1, c); if ((T * 2 | 0) % 5 === 0) R(X + 5, Y + 4, 1, 1, '#c8b48a'); return true; }
  if (o === 27) { const up = spikeUp(tx, ty); R(X + 1, Y + 1, 14, 14, '#2a221e'); for (let k = 0; k < 9; k++) { const sx = X + 2 + (k % 3) * 5, sy = Y + 3 + (k / 3 | 0) * 5; if (up) { R(sx + 1, sy - 2, 1, 3, '#d6dce4'); R(sx, sy + 1, 3, 1, '#8a94a0'); } else R(sx + 1, sy + 1, 1, 1, '#5a5a62'); } return true; }
  if (o === 28) { R(X + 2, Y + 2, 12, 12, '#3a2a22'); for (let k = 0; k < 4; k++) R(X + 3, Y + 4 + k * 3, 10, 1, '#1a1210'); if (ventOn(tx, ty)) { for (let i = 0; i < 5; i++) { const h = 6 + Math.round(Math.sin(T * 17 + i * 1.9) * 3 + (i === 2 ? 6 : 2)); R(X + 4 + i * 2, Y + 8 - h, 2, h, i === 2 ? '#ffe27a' : '#ff8a3d'); } LIGHTS.push([X + 8, Y, 34]); } else if ((T * 3 | 0) % 2) R(X + 7, Y + 6, 2, 1, '#ff6a3d'); return true; }
  return false;
}
