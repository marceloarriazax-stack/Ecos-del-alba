// ======= combate avanzado: bloqueo, parada, contraataque, cargado, combos, impacto =======
// letras para los avisos sobre la cabeza (misma fuente 3x5 de los números)
Object.assign(DIG, { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111', L: '100100100100111', M: '101111101101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101101', V: '101101101101010', X: '101101010101101', Y: '101101010010010', 'x': '000101010101000' });
let HS = 0, FLASH = 0, FX = [];
const CTL = { rep: false };
function hitStop(t) { if (CO.on) t *= .5; HS = Math.max(HS, PERF.eco ? t * .6 : t); }
function word(x, y, txt, col, big = 1.3) { nums.push({ x, y, txt, col, life: 1.1, big }); }
function ringFx(x, y, col, r1 = 16, d = .25) { if (PERF.eco && FX.length > 6) return; FX.push({ k: 'ring', x, y, col, r1, t: 0, d }); }
function sparkFx(x, y, ang, col, n = 5) { if (PERF.eco) n = 3; const rays = []; for (let i = 0; i < n; i++) rays.push(ang + (rnd() - .5) * 2.2, 5 + rnd() * 7); FX.push({ k: 'star', x, y, col, rays, t: 0, d: .16 }); }
function updFx(dt) { for (const f of FX) f.t += dt; FX = FX.filter(f => f.t < f.d); FLASH = Math.max(0, FLASH - dt * 3); }
function drawFx() {
  for (const f of FX) {
    const p = f.t / f.d;
    if (f.k === 'ring') { const r = 3 + (f.r1 - 3) * (1 - Math.pow(1 - p, 2)), n = Math.max(10, r * 3 | 0); ctx.globalAlpha = 1 - p; for (let i = 0; i < n; i++) { const a = i / n * TAU; R(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * .8, 1, 1, f.col); } }
    else { ctx.globalAlpha = 1 - p * .7; for (let i = 0; i < f.rays.length; i += 2) { const a = f.rays[i], L = f.rays[i + 1] * (p < .4 ? p / .4 : 1), s = f.rays[i + 1] * Math.max(0, p - .4) * 1.4, ca = Math.cos(a), sa = Math.sin(a); for (let r = s; r < L; r++) R(f.x + ca * r, f.y + sa * r, 1, 1, r < L - 2 ? '#ffffff' : f.col); } }
  }
  ctx.globalAlpha = 1;
}
// impacto al golpear: chispas, anillo, pausa breve
function impact(e, ang, col, crit, big) {
  const x = e.x, y = e.y - e.r - (e.z || 0);
  sparkFx(x, y, ang, col, crit || big ? 7 : 4);
  if (crit || big) { ringFx(x, y, crit ? '#ffe14a' : col, crit ? 18 : 14, .22); hitStop(big >= 2 ? .11 : .07); shake = Math.max(shake, big >= 2 ? .22 : .12); }
  else hitStop(.035);
}
// ---- bloqueo y parada ----
function blockTick(dt) {
  const want = input.blk && !P.dead && P.roll <= 0;
  if (want && !P.blk) { P.blk = true; P.blkT = 0; P.chg = 0; }
  else if (!want) P.blk = false;
  if (P.blk) P.blkT += dt;
  P.ctr = Math.max(0, (P.ctr || 0) - dt); P.pcd = Math.max(0, (P.pcd || 0) - dt);
}
const parryOn = () => P.blk && P.blkT < .24 + .03 * skR('esc') && !P.pcd;
function doParry(fx, fy) {
  P.inv = Math.max(P.inv, .45); P.ctr = 1.6; P.pcd = .35; FLASH = .5;
  word(P.x, P.y - 30, 'PARADA', '#9fe8ff', 1.4); ringFx(P.x, P.y - 9, '#bff0ff', 22, .3); sfx('parry'); hitStop(.12); shake = Math.max(shake, .14);
  const all = boss ? enemies.concat([boss]) : enemies; let tg = null, bd = 70;
  for (const e of all) { if (e.hp <= 0) continue; const d = Math.min(dist(e.x, e.y, fx, fy), dist(e.x, e.y, P.x, P.y)); if (d < bd) { bd = d; tg = e; } }
  if (tg) { const a = Math.atan2(tg.y - P.y, tg.x - P.x); if (tg.boss) { tg.cd = Math.max(tg.cd || 0, .8); } else { tg.stun = 1.6; tg.kx += Math.cos(a) * 140; tg.ky += Math.sin(a) * 140; if (CO.on && CO.role === 'guest') coopSend({ t: 'hit', id: tg.id, b: 0, d: 0, kx: Math.round(Math.cos(a) * 140), ky: Math.round(Math.sin(a) * 140), bu: 0, sl: 1 }); } }
}
// devuelve true si el golpe quedó anulado (parada); si no, el daño ya viene reducido
function blockHit(dmg, fx, fy) {
  if (!P.blk || P.dead) return dmg;
  if (parryOn()) { doParry(fx, fy); return -1; }
  burst(P.x, P.y - 9, '#cfe6ff', 5, 40); sparkFx(P.x + Math.cos(Math.atan2(fy - P.y, fx - P.x)) * 6, P.y - 9, Math.atan2(fy - P.y, fx - P.x), '#cfe6ff', 3); sfx('block');
  const a = Math.atan2(P.y - fy, P.x - fx); P.kx += Math.cos(a) * 60; P.ky += Math.sin(a) * 60;
  return dmg * (.3 - .05 * skR('esc'));
}
// proyectil enemigo contra el escudo: en la parada se devuelve
function blockProj(p) {
  if (!P.blk || P.dead) return false;
  if (parryOn()) { p.owner = 'p'; p.vx *= -1.25; p.vy *= -1.25; p.life = 1.2; p.w = W(); p.m = 1.6; p.col = '#bff0ff'; p.refl = 1; word(P.x, P.y - 30, 'PARADA', '#9fe8ff', 1.4); ringFx(P.x, P.y - 9, '#bff0ff', 20, .3); sfx('parry'); hitStop(.08); P.ctr = 1.6; P.pcd = .35; P.inv = Math.max(P.inv, .3); return true; }
  return false;
}
// ---- ataque: toque, combo, carga ----
function combatInput(dt) {
  const can = P.cd <= 0 && P.roll <= 0 && !P.blk;
  if (input.atk) { if (can) attack(false); else P.buf = .28; P.held = 0; P.chg = 0; }
  else if (P.buf > 0 && can) { P.buf = 0; attack(false); }
  P.buf = (P.buf || 0) - dt;
  if (input.atkHeld && !P.blk) {
    P.held = (P.held || 0) + dt;
    if (CTL.rep) { if (can) attack(false); }
    else if (P.held > .28 && P.roll <= 0) { const was = P.chg || 0; P.chg = Math.min(1.1, was + dt * (1 + .2 * skR('gir'))); if (was < .9 && P.chg >= .9) { sfx('charged'); ringFx(P.x, P.y - 9, wColor(W()), 14, .25); } if (!PERF.eco && rnd() < dt * 30) { const a = rnd() * TAU, r = 14; parts.push({ x: P.x + Math.cos(a) * r, y: P.y - 8 + Math.sin(a) * r, vx: -Math.cos(a) * 50, vy: -Math.sin(a) * 50, life: .25, max: .25, col: P.chg >= .9 ? '#ffffff' : wColor(W()), sz: 1, g: 0 }); } }
  } else {
    if ((P.chg || 0) >= .9 && P.roll <= 0 && !P.blk && P.cd < .15) { P.cd = 0; attack(true); }
    P.chg = 0; P.held = 0;
  }
}
// polvo al caminar y brillo de carga
function footDust(dt) {
  if (PERF.eco || !P.moving) return;
  P.dustT = (P.dustT || 0) - dt; if (P.dustT > 0) return; P.dustT = .22;
  const i = idx(clamp(P.x / 16 | 0, 0, MW - 1), clamp(P.y / 16 | 0, 0, MH - 1)), g = G[i];
  const col = g === 4 ? '#bfe6ff' : curZone === 5 ? '#ffffff' : curZone === 3 ? '#d8c49a' : DUN ? '#8a7a6a' : '#c8b890';
  for (let k = 0; k < 2; k++) parts.push({ x: P.x + (rnd() - .5) * 5, y: P.y - 1, vx: (rnd() - .5) * 14, vy: -6 - rnd() * 6, life: .35, max: .35, col, sz: 1, g: 10 });
}
function drawCombatHero(x, y) {
  if (P.blk) {
    const pr = parryOn(), a = P.ang, ca = Math.cos(a), sa = Math.sin(a), cx = x + ca * 7, cy = y - 9 + sa * 5;
    ctx.globalAlpha = pr ? .85 : .55;
    for (let t = -5; t <= 5; t++) { const px = cx - sa * t, py = cy + ca * t * .8; R(px, py, 2, 2, pr ? '#ffffff' : '#9fd8ff'); }
    ctx.globalAlpha = .18; pell(x, y - 9, 10, 11, pr ? '#e8f8ff' : '#9fd8ff'); ctx.globalAlpha = 1;
  }
  if (P.chg > .28) { const full = P.chg >= .9; ctx.globalAlpha = full ? .35 + Math.sin(T * 20) * .15 : .15 + P.chg * .15; pell(x, y - 8, 9 + (full ? 2 : 0), 10 + (full ? 2 : 0), full ? '#ffffff' : wColor(W())); ctx.globalAlpha = 1; }
  if (P.ctr > 0 && (T * 10 | 0) % 2) { R(x - 1, y - 30, 3, 3, '#ffe14a'); }
}
function stunStars(e, top) { for (let i = 0; i < 3; i++) { const a = T * 6 + i * 2.1; R(e.x + Math.cos(a) * 6, top - 6 + Math.sin(a) * 2, 2, 2, i ? '#ffe14a' : '#ffffff'); } }
// aviso de debilidad o resistencia elemental (una vez cada tanto por enemigo)
function elemHint(e, dom) {
  if (!dom || (e.wkT || 0) > T) return; const a = e.aff[dom] ?? .5;
  if (a >= 2) { e.wkT = T + 2.5; word(e.x, e.y - e.r * 2 - 16 - (e.z || 0), 'DEBIL', ELC[dom], 1.2); }
  else if (a <= .25) { e.wkT = T + 2.5; word(e.x, e.y - e.r * 2 - 16 - (e.z || 0), 'RESISTE', '#9a9aa8', 1.1); }
}
// ---- campeones en el campo ----
function maybeChampion(e) {
  if (enemies.some(x => x.elite && !x.dun) || rnd() > .055) return false;
  e.elite = true; e.ow = true; e.max = e.hp = Math.round(e.hp * 4); e.atk *= 1.4; e.r = Math.round(e.r * 1.15); return true;
}
function championLoot(e) {
  toast('¡Venciste a un campeón ' + e.d.n.toLowerCase() + '!', 'evo');
  const zi = clamp(curZone, 1, 5), gz = GEARDROP[clamp(Math.ceil(e.lvl / 5), 1, 5)] || GEARDROP[1];
  const r = rnd(), push = (kind, id) => drops.push({ x: e.x + (rnd() - .5) * 10, y: e.y + (rnd() - .5) * 6, kind, id, t: 0, z: 0, vz: 80 });
  if (r < .3 && gz) { const id = pick(gz); S.gearInv.push(id); toast('Obtuviste equipo: ' + GEAR[id].n + '. Míralo en Menú, Equipo', 'evo'); }
  else if (r < .55) push('item', pick(PLANOS));
  else push('item', pick(DRARE[zi]));
  push('item', 'pocion');
}
// ---- retrato en los diálogos ----
let porCtx = null;
function setPortrait(name) {
  const cv = $('dlgPor'); if (!cv) return; if (!porCtx) porCtx = cv.getContext('2d');
  let pal = null; if (name === 'Nilo' || (S && name === S.name)) pal = HERO1; else { const n = npcs.find(q => q.n === name); if (n) pal = n.pal; }
  cv.classList.toggle('hidden', !pal); if (!pal) return;
  const c0 = ctx; ctx = porCtx; ctx.clearRect(0, 0, 14, 14); ctx.fillStyle = '#20303a'; ctx.fillRect(0, 0, 14, 14); ctx.fillStyle = '#2c4250'; ctx.fillRect(0, 9, 14, 5);
  try { hum(7, 19, 0, 0, pal, false, { noShadow: 1 }); } catch (er) { }
  ctx = c0;
}
// ---- calidad gráfica: sombras de nubes y tono por zona ----
let CLOUD = null;
function drawClouds(cx, cy) {
  if (PERF.eco || DUN || !started || NIGHT > .4 || curZone === 4 || curZone === 6 || P.y >= WH * 16) return;
  if (!CLOUD) { CLOUD = mk(190, 96); const v = CLOUD.getContext('2d'), g = v.createRadialGradient(95, 48, 6, 95, 48, 90); g.addColorStop(0, 'rgba(10,25,30,.16)'); g.addColorStop(.6, 'rgba(10,25,30,.09)'); g.addColorStop(1, 'rgba(10,25,30,0)'); v.fillStyle = g; v.save(); v.scale(1, .5); v.fillRect(0, 0, 190, 192); v.restore(); }
  const vw = view.w, vh = view.h, L = vw + 380, M = vh + 260;
  for (let i = 0; i < 4; i++) { const sx = (((i * 331 + T * (5 + i)) - cx) % L + L) % L - 190, sy = (((i * 227 + T * 2) - cy) % M + M) % M - 96; ctx.drawImage(CLOUD, sx + cx, sy + cy); }
}
const GRADE = { 1: ['#ffd27a', .045], 2: ['#1f6a4a', .06], 3: ['#e0b878', .05], 5: ['#9fc8ff', .06], 7: ['#ffb070', .05] };
function drawGrade() {
  if (PERF.eco || !started) return; const g = DUN ? ['#5a3a6a', .05] : GRADE[curZone]; if (!g) return;
  ctx.globalAlpha = g[1]; ctx.fillStyle = g[0]; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1;
}
function drawFlash() { if (FLASH > 0) { ctx.globalAlpha = Math.min(.35, FLASH * .5); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, view.w, view.h); ctx.globalAlpha = 1; } }
