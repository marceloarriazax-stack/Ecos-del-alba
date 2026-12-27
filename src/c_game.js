// ================= estado del juego =================
let S = null;
const view = { w: 320, h: 180, s: 4 };
const cam = { x: 0, y: 0 };
let T = 0, paused = true, started = false, shake = 0;
const P = { x: 0, y: 0, ang: Math.PI / 2, dir: 0, fr: 0, ft: 0, moving: false, swing: null, cd: 0, roll: 0, rollCd: 0, rvx: 0, rvy: 0, inv: 0, hurt: 0, kx: 0, ky: 0, dead: false, near: null };
let enemies = [], projs = [], parts = [], nums = [], drops = [], npcs = [], amb = [], boss = null, curZone = -1, spawnT = 0, saveT = 0;
const input = { mx: 0, my: 0, atk: false, atkHeld: false, roll: false, pot: false, keys: {} };
const HERO1 = { skin: '#f2c39b', hair: '#6b3b22', shirt: '#2f8f8a', acc: '#ff8a3d', belt: '#5a3a22', pants: '#3b4a6b', boots: '#5a3a22', spike: 1, cape: '#9b3e2c' };
const CHESTMAP = {};
let EID = 0, NID = 0, TG = null;
// ======= pueblos: zona segura =======
// distancia (en baldosas) al borde del pueblo más cercano; negativa = dentro del pueblo
function townD(x, y) { if (y >= WH * 16) return 99; let b = 99; for (const t of TOWNS) { const d = Math.hypot(x / 16 - t.x - .5, (y / 16 - t.y - .5) * 1.15) - 13; if (d < b) b = d; } return b; }
const safeAt = (x, y) => townD(x, y) < .3;
const chestOpen = c => c.dun ? c.opened : !!(S && S.chests[c.id]);

const maxHp = () => 60 + (S.lvl - 1) * 12 + gearStat('hp') + builtCount('fuente') * 4;
const fuerza = () => 2 + S.lvl;
const defensa = () => 1 + (S.lvl - 1) * .8 + gearStat('def');
const xpNeed = l => Math.floor(20 * Math.pow(l, 1.55));
const W = () => S.weapons[S.eq];
const node = w => WEAP[w.id];
const fragCount = () => BOSSES.filter(b => S.bosses[b.id]).length;
const relicCount = () => RELICS.filter((r, i) => S.relics[i + 1]).length;

const MAXDUR = [70, 95, 125, 160, 220];
const wMaxDur = w => MAXDUR[node(w).tier];
function newWeapon(id) { const n = WEAP[id]; return { id, lvl: 1, xp: 0, pm: 0, dur: MAXDUR[n.tier], s: Object.assign({ atq: 0, f: 0, h: 0, r: 0, v: 0, l: 0 }, WSTART[n.type]) }; }
function newSave() {
  return { v: 1, x: CX * 16 + 8, y: (CY + 2) * 16 + 8, lvl: 1, xp: 0, hp: 60, gold: 20, weapons: [newWeapon('espada0')], eq: 0, inv: { pocion: 2, polvo: 1 }, dun: {}, relics: {}, spawn: 0, final: false, bosses: {}, chests: {}, seen: { espada0: 1 }, explored: '', time: 0, kills: 0, intro: false, dalia: false, ended: false, minions: [], mq: -1, mseen: {}, gear: { armor: null, ring: null, amulet: null }, gearInv: [], builds: {}, harv: {} };
}
// ======= armas =======
const wNeed = w => Math.floor(28 * Math.pow(w.lvl, 1.55) * (1 + .4 * node(w).tier));
function domEl(w) { let best = null, bv = 19; for (const k of ELS) if (w.s[k] > bv) { bv = w.s[k]; best = k; } return best; }
function wColor(w) { const d = domEl(w); return d ? ELC[d] : '#e6edf3'; }
function reqCheck(w, cid) { const c = WEAP[cid], rows = []; for (const k in c.req) { const have = k === 'lvl' ? w.lvl : w.s[k]; rows.push({ k, need: c.req[k], have, ok: have >= c.req[k] }); } return rows; }
function canEvolve(w, cid) { return node(w).children.includes(cid) && reqCheck(w, cid).every(r => r.ok); }
function evoReady(w) { return node(w).children.filter(c => canEvolve(w, c)); }
function addWXP(w, a) {
  const n = node(w), max = TMAXL[n.tier]; if (w.lvl >= max) { w.xp = 0; return; }
  const before = evoReady(w).length;
  w.xp += a;
  while (w.lvl < max && w.xp >= wNeed(w)) {
    w.xp -= wNeed(w); w.lvl++; w.s.atq = Math.min(TCAP[n.tier], w.s.atq + TGROW[n.tier]); const g = 1; w.pm += g;
    toast(n.name + ' sube a Nv ' + w.lvl + ' (+' + g + ' punto' + (g > 1 ? 's' : '') + ' de mejora)'); sfx('wlvl');
    burst(P.x, P.y - 8, wColor(w), 14);
  }
  if (w.lvl >= max) w.xp = 0;
  if (evoReady(w).length > before) toast('¡' + n.name + ' ya puede evolucionar! Abre el Árbol en el menú', 'evo');
}
function evolve(w, cid) {
  if (!canEvolve(w, cid)) return false;
  const c = WEAP[cid], old = node(w).name; w.id = cid; w.lvl = 1; w.xp = 0; w.dur = MAXDUR[c.tier];
  for (const k in c.gain) w.s[k] = Math.min(TCAP[c.tier], w.s[k] + c.gain[k]);
  S.seen[cid] = 1; sfx('evo'); shake = .3;
  for (let i = 0; i < 3; i++) burst(P.x, P.y - 8, wColor(w), 24);
  toast(old + ' evolucionó a ' + c.name, 'evo'); saveGame(); return true;
}
function applyMat(w, id) {
  const it = ITEMS[id]; if (!it || !it.mat || !S.inv[id] || w.pm < 1) return;
  const cap = TCAP[node(w).tier]; if (!Object.keys(it.mat).some(k => w.s[k] < cap)) { toast('Ese atributo ya llegó al máximo de esta arma'); return; }
  for (const k in it.mat) w.s[k] = Math.min(cap, w.s[k] + it.mat[k]);
  w.pm--; S.inv[id]--; if (S.inv[id] <= 0) delete S.inv[id]; sfx('mat');
  if (evoReady(w).length) toast('¡' + node(w).name + ' cumple los requisitos para evolucionar!', 'evo');
}
function addItem(id, n = 1) { S.inv[id] = (S.inv[id] || 0) + n; }
function usePotion() {
  if (P.dead) return; if (P.potCd > 0) { toast('Espera un momento para otra poción'); return; } const id = S.inv.pocion ? 'pocion' : S.inv.elixir ? 'elixir' : null;
  if (!id) { toast('No te quedan pociones'); return; }
  if (S.hp >= maxHp()) { toast('Ya tienes la vida completa'); return; }
  useItem(id);
}
function repairW(w) { w.dur = wMaxDur(w); sfx('mat'); toast(node(w).name + ' quedó como nueva'); }
function useItem(id, w) {
  const it = ITEMS[id]; if (!S.inv[id]) return;
  if (it.repair) { w = w || W(); if (w.dur >= wMaxDur(w)) { toast('Esa arma no necesita reparación'); return; } repairW(w); S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; return; }
  if (!it.heal) return; P.potCd = 2; S.hp = Math.min(maxHp(), S.hp + it.heal * (1 + gearStat('pot') / 100)); if (it.food) eatFood(id); S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; sfx('heal'); burst(P.x, P.y - 8, '#7de38f', 16); }
function addXP(a) {
  a = Math.round(a * (1 + (gearStat('xp') + 5 * builtCount('torre')) / 100));
  S.xp += a;
  while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; S.hp = maxHp(); toast('¡Subiste a nivel ' + S.lvl + '! Ganas un punto de habilidad (Menú, Habilidades)', 'lvl'); sfx('lvl'); for (let i = 0; i < 2; i++) burst(P.x, P.y - 8, '#ffcf4a', 22); }
}

// ======= colisión y movimiento =======
function boxFree(x, y, r) { const pts = [[x - r, y - r], [x + r, y - r], [x - r, y - 1], [x + r, y - 1]]; for (const [px, py] of pts) if (solidT(Math.floor(px / 16), Math.floor(py / 16))) return false; return true; }
function moveE(e, dx, dy, r) {
  if (dx) { const nx = e.x + dx; if (boxFree(nx, e.y, r)) e.x = nx; else { e.kx = 0; e.hitWall = true; } }
  if (dy) { const ny = e.y + dy; if (boxFree(e.x, ny, r)) e.y = ny; else { e.ky = 0; e.hitWall = true; } }
}
// ======= partículas =======
function burst(x, y, col, n = 10, sp = 60) { if (PERF.eco) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = sp * (.3 + rnd()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: .4 + rnd() * .4, max: .8, col, sz: rnd() < .3 ? 2 : 1, g: 80 }); } }
function num(x, y, txt, col) { nums.push({ x, y, txt, col, life: .9 }); }

// ======= enemigos =======
function mkEnemy(k, lvl, x, y) {
  const d = EN[k], m = 1.5 * (1 + .38 * (lvl - 1)) * ngF();
  return { id: ++EID, k, d, lvl, x, y, kx: 0, ky: 0, hp: Math.round(d.hp * m), max: Math.round(d.hp * m), atk: d.atk * 1.35 * (1 + .22 * (lvl - 1)) * ngA(), r: d.r, aff: d.aff, t: rnd() * 3, cd: 1 + rnd() * 2, hurt: 0, slow: 0, burn: 0, burnD: 0, burnT: 0, face: 1, z: 0, wx: 0, wy: 0, wt: 0, st: 'idle', fly: d.ai === 'fly' || d.ai === 'flyshoot' };
}
function mkBoss(b, hx, hy) {
  return { id: ++EID, k: 'boss', b, boss: true, d: { n: b.n, spd: 26, ai: 'boss' }, lvl: b.lv, x: hx, y: hy - (b.fixed ? 0 : 30), home: [hx, hy], kx: 0, ky: 0, hp: Math.round(b.hp * 1.9 * ngF()), max: Math.round(b.hp * 1.9 * ngF()), atk: b.atk * 1.25 * ngA(), r: b.r, aff: b.aff, t: 0, pi: 0, pt: 2.2, st: 'idle', st2: 0, hurt: 0, slow: 0, burn: 0, burnD: 0, burnT: 0, face: 1, z: 0, trail: [], fly: b.kind === 'dragon' || b.kind === 'umbra' };
}
function shootAt(e, tx, ty, spd, col, dmgM, spread = 0, n = 1, r = 3) {
  const a0 = Math.atan2(ty - (e.y - e.r), tx - e.x);
  for (let i = 0; i < n; i++) { const a = a0 + (n > 1 ? (i / (n - 1) - .5) * spread : 0); projs.push({ x: e.x, y: e.y - e.r, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, life: 3, owner: 'e', dmg: e.atk * dmgM, col }); }
}
function ring(e, n, spd, col, off = 0, dmgM = .8) { for (let i = 0; i < n; i++) { const a = i / n * TAU + off; projs.push({ x: e.x, y: e.y - e.r, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 3, life: 3.5, owner: 'e', dmg: e.atk * dmgM, col }); } }
function wander(e, dt) { e.wt -= dt; if (e.wt <= 0) { e.wt = 1.5 + rnd() * 2; const a = rnd() * TAU; const s = rnd() < .35 ? 0 : 1; e.wx = Math.cos(a) * s; e.wy = Math.sin(a) * s; } return [e.wx, e.wy]; }
function commonStatus(e, dt) {
  e.t += dt; e.hurt -= dt; e.slow -= dt;
  if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (rnd() < dt * 12) parts.push({ x: e.x + (rnd() - .5) * e.r * 2, y: e.y - e.r, vx: 0, vy: -30, life: .4, max: .4, col: rnd() < .5 ? '#ffb238' : '#ff6a3d', sz: 1, g: 0 }); if (e.burnT <= 0) { e.burnT = .5; damageEnemy(e, Math.max(1, Math.round(e.burnD)), '#ffb238'); } }
}
function damageEnemy(e, d, col) { if (e.hp <= 0) return; e.hp -= d; num(e.x, e.y - e.r * 2 - 6, String(d), col); if (e.hp <= 0) killEnemy(e); }
function updEnemy(e, dt) {
  commonStatus(e, dt); if (e.hp <= 0) return; if (e.stun > 0) { e.stun -= dt; e.z = 0; e.st = 'idle'; e.kx *= Math.pow(.002, dt); e.ky *= Math.pow(.002, dt); moveE(e, e.kx * dt, e.ky * dt, Math.min(6, e.r * .7)); return; } TG = tgFor(e);
  const sf = (e.slow > 0 ? .45 : 1) * wxSpd(e), dx = TG.x - e.x, dy = TG.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  e.calm = (e.calm || 0) - dt; const aggro = d < aggroR() && !TG.dead && e.calm <= 0 && !safeAt(TG.x, TG.y); let mvx = 0, mvy = 0; const sp = e.d.spd * sf, ai = e.d.ai;
  if (ai === 'hop') {
    const ph = e.t % 1.1;
    if (ph < .45) { e.z = Math.sin(ph / .45 * Math.PI) * 5; let vx, vy; if (aggro) { vx = ux; vy = uy; } else[vx, vy] = wander(e, dt); mvx = vx * sp * 2.2; mvy = vy * sp * 2.2; } else e.z = 0;
  } else if (ai === 'chase') {
    if (e.st === 'lwind') { e.wt -= dt; if (e.wt <= 0) { e.st = 'lunge'; e.wt = .28; e.dvx = ux; e.dvy = uy; } }
    else if (e.st === 'lunge') { mvx = e.dvx * sp * 3.4; mvy = e.dvy * sp * 3.4; e.wt -= dt; if (e.wt <= 0 || e.hitWall) { e.st = 'idle'; e.cd = 1.4 + rnd(); } }
    else if (aggro) { mvx = ux * sp; mvy = uy * sp; e.cd -= dt; if (d < 48 && e.cd <= 0) { e.st = 'lwind'; e.wt = .28; } } else { const [vx, vy] = wander(e, dt); mvx = vx * sp * .4; mvy = vy * sp * .4; }
  } else if (ai === 'shoot' || ai === 'flyshoot') {
    if (aggro) {
      if (d > 85) { mvx = ux * sp; mvy = uy * sp; } else if (d < 50) { mvx = -ux * sp; mvy = -uy * sp; } else { mvx = -uy * sp * .5 * Math.sin(e.t); mvy = ux * sp * .5 * Math.sin(e.t); }
      e.cd -= dt; if (e.cd <= 0 && d < 160) { e.cd = 1.2 + rnd() * .8; const n3 = e.lvl >= 7 || e.elite ? 3 : 1; shootAt(e, TG.x, TG.y - 6, e.d.shot.s * 1.1, e.d.shot.c, .8, .5, n3); sfx('eshot'); }
    } else { const [vx, vy] = wander(e, dt); mvx = vx * sp * .4; mvy = vy * sp * .4; }
    if (ai === 'flyshoot') e.z = 6 + Math.sin(e.t * 3) * 2;
  } else if (ai === 'fly') {
    e.z = 6 + Math.sin(e.t * 6) * 2;
    if (aggro) { mvx = ux * sp + Math.cos(e.t * 4) * 30; mvy = uy * sp + Math.sin(e.t * 5) * 30; } else { const [vx, vy] = wander(e, dt); mvx = vx * sp * .5; mvy = vy * sp * .5; }
  } else if (ai === 'charge') {
    if (e.st === 'wind') { e.wt -= dt; if (e.wt <= 0) { e.st = 'dash'; e.wt = .5; e.dvx = ux; e.dvy = uy; } }
    else if (e.st === 'dash') { mvx = e.dvx * sp * 4.2; mvy = e.dvy * sp * 4.2; e.wt -= dt; if (e.wt <= 0 || e.hitWall) { e.st = 'idle'; e.cd = 2.2; } }
    else { if (aggro) { mvx = ux * sp * .8; mvy = uy * sp * .8; } else { const [vx, vy] = wander(e, dt); mvx = vx * sp * .4; mvy = vy * sp * .4; } e.cd -= dt; if (aggro && d < 110 && e.cd <= 0) { e.st = 'wind'; e.wt = .5; } }
  }
  e.hitWall = false;
  e.kx *= Math.pow(.002, dt); e.ky *= Math.pow(.002, dt);
  const still = e.st === 'wind' || e.st === 'lwind'; let vx = (still ? 0 : mvx) + e.kx, vy = (still ? 0 : mvy) + e.ky;
  if (!e.dun) { const d0 = townD(e.x, e.y), d1 = townD(e.x + vx * dt, e.y + vy * dt); if (d1 < 1.2 && d1 < d0) {
    // el pueblo es zona segura: se detiene en el borde y se da vuelta
    let tw = TOWNS[0], bd = 1e9; for (const t of TOWNS) { const dd = Math.hypot(e.x / 16 - t.x, e.y / 16 - t.y); if (dd < bd) { bd = dd; tw = t; } }
    const a = Math.atan2(e.y / 16 - tw.y, e.x / 16 - tw.x) + (rnd() - .5) * .8; e.wx = Math.cos(a); e.wy = Math.sin(a); e.wt = 1.6 + rnd(); e.calm = 2.2; e.kx = e.ky = 0;
    if (e.st === 'lunge' || e.st === 'dash' || e.st === 'lwind' || e.st === 'wind') { e.st = 'idle'; e.cd = 1.5; }
    vx = 0; vy = 0; if (Math.abs(e.wx) > .1) e.face = e.wx < 0 ? -1 : 1;
  } }
  if (e.fly) { e.x = clamp(e.x + vx * dt, 40, MW * 16 - 40); e.y = clamp(e.y + vy * dt, 40, MH * 16 - 40); } else moveE(e, vx * dt, vy * dt, Math.min(6, e.r * .7));
  if (Math.abs(mvx) > 1) e.face = mvx < 0 ? -1 : 1;
  for (const q of tgList()) if (dist(q.x, q.y, e.x, e.y) < e.r + 6 && (e.z || 0) < 4) hurtTG(e.atk, e.x, e.y, q);
}
function startPat(e, p) {
  const b = e.b, ph2 = e.hp < e.max * .5;
  if (p === 'summon' && enemies.length > 7) p = 'ring';
  e.st = p; e.st2 = 0; e.wt = 0;
  if (p === 'spiral') { e.wt = e.hp < e.max * .3 ? 2 : 1.6; e.bt = 0; e.sa = rnd() * TAU; sfx('boom'); return; }
  if (p === 'ring') { ring(e, ph2 ? 18 : 12, 62, b.col, e.t); sfx('boom'); e.wt = ph2 ? .45 : 0; }
  else if (p === 'aimed') { e.st2 = ph2 ? 3 : 2; e.wt = 0; }
  else if (p === 'charge') { e.wt = .7; e.tx = TG.x; e.ty = TG.y; }
  else if (p === 'jump') { e.wt = .9; e.jx = e.x; e.jy = e.y; e.tx = TG.x; e.ty = TG.y; }
  else if (p === 'summon') { const n = ph2 ? 4 : 3; for (let i = 0; i < n; i++) { const a = i / n * TAU; const m = mkEnemy(b.minion, Math.max(1, b.lv - 3), e.x + Math.cos(a) * 28, e.y + Math.sin(a) * 20); if (!m.fly && !boxFree(m.x, m.y, 4)) { m.x = e.x; m.y = e.y + 4; } enemies.push(m); burst(m.x, m.y - 4, '#d59cff', 10); } sfx('boom'); }
  else if (p === 'wall') { e.wt = .2; e.st2 = e.phase >= 3 ? 3 : 2; }
  else if (p === 'rain') { e.wt = 1.1; const n = 4 + e.phase; for (let i = 0; i < n; i++) { const q = i % 2 && coopR() ? coopR() : TG, a = rnd() * TAU, r = i < 2 ? 0 : 16 + rnd() * 40; MARKS.push({ x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r * .7, t: .95 + i * .08, t0: .95 + i * .08, r: 18, dmg: e.atk * .9, col: b.col }); } sfx('eshot'); }
  else if (p === 'breath') { e.wt = 1.1; e.ba = Math.atan2(TG.y - 6 - (e.y - e.r), TG.x - e.x); e.bt = 0; }
}
function updBoss(e, dt) {
  commonStatus(e, dt); if (e.hp <= 0) return; e.slow = Math.min(e.slow, .5); TG = tgFor(e);
  if (!e.phase) e.phase = 1;
  if ((e.phase === 1 && e.hp < e.max * .66) || (e.phase === 2 && e.hp < e.max * .33)) {
    e.phase++; e.st = 'phase'; e.wt = 1.4; e.invul = 1.4; e.kx = e.ky = 0; shake = .5; sfx('boom'); ring(e, 16, 60, e.b.col);
    banner(e.b.n, e.phase === 2 ? 'Segunda fase' : 'Última fase'); $('bossN').textContent = e.b.n + ' · Nv ' + e.b.lv + ' · Fase ' + e.phase;
    if (e.b.minion && enemies.length < 8) for (let i = 0; i < e.phase; i++) { const a = i / e.phase * TAU + 1, m = mkEnemy(e.b.minion, Math.max(1, e.b.lv - 2), e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 22); if (!m.fly && !boxFree(m.x, m.y, 4)) { m.x = e.x; m.y = e.y + 4; } m.dun = !!DUN; enemies.push(m); }
  }
  if (e.st === 'phase') { e.wt -= dt; e.invul = e.wt; if (rnd() < .6) burst(e.x, e.y - e.r - (e.z || 0), e.b.col, 2, 60); if (e.wt <= 0) { e.st = 'idle'; e.pt = .6; } if (e.b.kind === 'serpent') { e.trail.unshift([e.x, e.y]); if (e.trail.length > 60) e.trail.pop(); } return; }
  const b = e.b, ph2 = e.hp < e.max * .5, dx = TG.x - e.x, dy = TG.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  let mvx = 0, mvy = 0;
  if (e.st === 'idle') {
    if (!b.fixed) { const sp = (ph2 ? 34 : 24) * (e.slow > 0 ? .6 : 1); mvx = ux * sp; mvy = uy * sp; }
    const ph3 = e.hp < e.max * .3;
    e.pt -= dt * (ph3 ? 2 : ph2 ? 1.55 : 1.15);
    if (e.pt <= 0 && !TG.dead) { if (!e.furia && ph3) { e.furia = true; banner(b.n, '¡Furia!'); shake = .4; } const pl = b.pat.concat(e.phase >= 2 ? ['wall'] : [], e.phase >= 3 ? ['rain', 'rain'] : []); startPat(e, ph2 && e.pi % 3 === 2 ? (e.pi++, 'spiral') : pl[e.pi++ % pl.length]); }
  } else if (e.st === 'ring') { if (e.wt > 0) { e.wt -= dt; if (e.wt <= 0) ring(e, 18, 70, b.col, e.t + .17); } else { e.st = 'idle'; e.pt = 2.1; } }
  else if (e.st === 'aimed') { e.wt -= dt; if (e.wt <= 0) { if (e.st2 > 0) { shootAt(e, TG.x, TG.y - 6, 110, b.col, .8, .8, ph2 ? 7 : 5); sfx('eshot'); e.st2--; e.wt = .38; } else { e.st = 'idle'; e.pt = 1.8; } } }
  else if (e.st === 'charge') {
    if (e.wt > 0) { e.wt -= dt; e.x += (rnd() - .5) * 2; if (e.wt <= 0) { const a = Math.atan2(TG.y - e.y, TG.x - e.x); e.dvx = Math.cos(a); e.dvy = Math.sin(a); e.st2 = .6; sfx('roll'); } }
    else { mvx = e.dvx * 215; mvy = e.dvy * 215; e.st2 -= dt; if (rnd() < .5) parts.push({ x: e.x, y: e.y, vx: 0, vy: -10, life: .3, max: .3, col: '#d9c9a8', sz: 2, g: 0 }); if (e.st2 <= 0 || e.hitWall) { if (e.hitWall) { shake = .25; ring(e, 8, 55, b.col); } e.st = 'idle'; e.pt = 1.7; } }
  }
  else if (e.st === 'jump') {
    e.wt -= dt; const p = 1 - e.wt / .9; e.z = Math.sin(clamp(p, 0, 1) * Math.PI) * 34;
    const nx = lerp(e.jx, e.tx, clamp(p, 0, 1)), ny = lerp(e.jy, e.ty, clamp(p, 0, 1)); if (boxFree(nx, ny, 8)) { e.x = nx; e.y = ny; }
    if (e.wt <= 0) { e.z = 0; shake = .35; ring(e, ph2 ? 14 : 10, 70, b.col); sfx('boom'); burst(e.x, e.y, '#7fd35a', 20); e.st = 'idle'; e.pt = 1.9; for (const q of tgList()) if (dist(q.x, q.y, e.x, e.y) < 30) hurtTG(e.atk * 1.2, e.x, e.y, q); }
  }
  else if (e.st === 'summon') { e.st = 'idle'; e.pt = 2.2; }
  else if (e.st === 'spiral') {
    e.wt -= dt; e.bt -= dt; e.sa += dt * 4.2;
    if (e.bt <= 0) { e.bt = .085; const arms = e.hp < e.max * .3 ? 3 : 2; for (let k = 0; k < arms; k++) { const a = e.sa + k / arms * TAU; projs.push({ x: e.x, y: e.y - e.r, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, r: 3, life: 3, owner: 'e', dmg: e.atk * .65, col: b.col }); } }
    if (e.wt <= 0) { e.st = 'idle'; e.pt = 1.6; }
  }
  else if (e.st === 'wall') { e.wt -= dt; if (e.wt <= 0) { if (e.st2 > 0) { const n = 26, ga = Math.atan2(TG.y - e.y, TG.x - e.x) + (rnd() - .5) * 1.2, gap = 3; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (Math.abs(angDiff(a, ga)) < gap / n * TAU / 2 + .05) continue; projs.push({ x: e.x, y: e.y - e.r, vx: Math.cos(a) * 66, vy: Math.sin(a) * 66, r: 3, life: 4, owner: 'e', dmg: e.atk * .75, col: b.col }); } sfx('boom'); e.st2--; e.wt = .7; } else { e.st = 'idle'; e.pt = 1.6; } } }
  else if (e.st === 'rain') { e.wt -= dt; if (e.wt <= 0) { e.st = 'idle'; e.pt = 1.4; } }
  else if (e.st === 'breath') {
    e.wt -= dt; e.bt -= dt;
    if (e.bt <= 0) { e.bt = .07; const k = 1 - e.wt / 1.1, a = e.ba + (k - .5) * 1.4; projs.push({ x: e.x + Math.cos(a) * 10, y: e.y - e.r + Math.sin(a) * 10, vx: Math.cos(a) * 115, vy: Math.sin(a) * 115, r: 4, life: 2, owner: 'e', dmg: e.atk * .7, col: b.col }); }
    if (e.wt <= 0) { e.st = 'idle'; e.pt = 2; }
  }
  e.hitWall = false;
  // correa: no sale de su arena
  const hd = dist(e.x, e.y, e.home[0], e.home[1]); if (hd > 6.5 * 16) { mvx += (e.home[0] - e.x) / hd * 60; mvy += (e.home[1] - e.y) / hd * 60; }
  e.kx *= Math.pow(.002, dt); e.ky *= Math.pow(.002, dt);
  if (!b.fixed) { if (e.fly) { e.x += (mvx + e.kx) * dt; e.y += (mvy + e.ky) * dt; } else moveE(e, (mvx + e.kx) * dt, (mvy + e.ky) * dt, 8); }
  if (Math.abs(mvx) > 1) e.face = mvx < 0 ? -1 : 1; else if (Math.abs(dx) > 4) e.face = dx < 0 ? -1 : 1;
  if (b.kind === 'serpent') { e.trail.unshift([e.x, e.y]); if (e.trail.length > 60) e.trail.pop(); }
  if (b.kind === 'dragon' || b.kind === 'umbra') e.z = 8 + Math.sin(e.t * 2) * 3;
  for (const q of tgList()) if (dist(q.x, q.y, e.x, e.y) < e.r + 7 && e.z < 10) hurtTG(e.atk * (e.st === 'charge' ? 1.3 : 1), e.x, e.y, q);
}
function killEnemy(e) {
  if (e.dead) return; e.dead = true; e.hp = 0;
  burst(e.x, e.y - e.r, e.boss ? e.b.col : '#ffffff', e.boss ? 60 : 12, e.boss ? 120 : 60); ringFx(e.x, e.y - e.r, e.boss ? e.b.col : '#ffffff', e.boss ? 60 : e.r + 12, e.boss ? .6 : .25); if (e.boss) { FLASH = .8; hitStop(.25); }
  sfx(e.boss ? 'bossdie' : 'die');
  const xp = e.boss ? Math.round(e.lvl * 45 * ngR()) : Math.round(e.d.xp * (1 + .25 * (e.lvl - 1)) * (e.elite ? 4 : 1) * xpMul() * ngR());
  addXP(xp); addWXP(W(), Math.round(xp * .8)); addMXP(Math.round(xp * .6)); S.kills++; if (!e.boss) { questKill(e.k); bestKill(e.k); } if (CO.on && CO.role === 'host') coopSend({ t: 'kill', xp, k: e.boss ? '' : e.k });
  if (e.boss) { bossDefeated(e); return; }
  if (e.key) { drops.push({ x: e.x, y: e.y, kind: 'key', t: 0, z: 0, vz: 90 }); }
  if (e.ow) championLoot(e);
  if (e.elite && DUN) { DUN.elite = false; toast('¡Venciste al guardián de la mazmorra! El cofre del tesoro ya se puede abrir', 'evo'); }
  const g = Math.round(ri(e.d.g[0], e.d.g[1]) * (1 + e.lvl * .08) * (e.elite ? 6 : 1) * goldMul() * ngR()); if (g > 0 && (rnd() < .7 || e.elite)) drops.push({ x: e.x, y: e.y, kind: 'gold', v: g, t: 0, z: 0, vz: 60 });
  for (const [id, ch] of e.d.dr) if (rnd() < ch * (e.elite ? 4 : .45) * dropMul()) { drops.push({ x: e.x + (rnd() - .5) * 8, y: e.y + (rnd() - .5) * 6, kind: 'item', id, t: 0, z: 0, vz: 70 }); break; }
}
function bossDefeated(e) {
  const b = e.b; if (CO.on && CO.role === 'host') { coopSend({ t: 'boss', id: b.id }); CO.pb[b.id] = 1; } S.bosses[b.id] = 1; boss = null; $('bossbar').classList.add('hidden');
  drops.push({ x: e.x, y: e.y, kind: 'gold', v: b.lv * 25, t: 0, z: 0, vz: 80 });
  [b.drops[0], b.drops[2], 'prisma', PLANOS[BOSSES.indexOf(b) % 4] || 'plano_torre'].forEach((id, i) => drops.push({ x: e.x + Math.cos(i * 1.3) * 14, y: e.y + Math.sin(i * 1.3) * 10, kind: 'item', id, t: 0, z: 0, vz: 90 }));
  enemies.forEach(m => { m.dead = true; burst(m.x, m.y - 4, '#fff', 6); }); enemies = []; projs = projs.filter(p => p.owner === 'p');
  shake = .6;
  if (b.secret) { applyGates(); secretWin(b); return; }
  if (b.id === FINALB.id) { setMusic('pueblo'); setTimeout(() => { S.final = true; saveGame(); scene(STORY.final.map(x => Array.isArray(x) ? { n: x[0], t: x[1] } : x), [ALTAR[0] * 16 + 8, ALTAR[1] * 16], () => showEnding()); }, 1200); return; }
  applyGates();
  if (DUN && DUN.bossRoom) { const tx = DUN.bossRoom[0] / 16 | 0, ty = (DUN.bossRoom[1] / 16 | 0) - 1; O[idx(tx, ty)] = 20; dropDunChunks(); }
  setMusic(musDun()); const f = fragCount(), k = BOSSES.indexOf(b), next = TOWNS[k + 1];
  setTimeout(() => {
    const pages = [{ n: b.n, t: STORY.freed[k] }, { n: 'Fragmento del Alba', t: 'Recuperaste un Fragmento del Alba (' + f + ' de 5). Una escalera de luz aparece en el centro de la sala.' }];
    pages.push({ n: 'Sello', t: next ? 'A lo lejos se oye un crujido: el sello del camino hacia ' + next.n + ' se rompió.' : 'El último sello se rompió. El camino al Santuario del Alba está abierto.' });
    { const gid = pick(GEARDROP[k + 1] || GEARDROP[5]); giveGear(gid, true); pages.push({ n: 'Botín del guardián', t: 'Entre los restos encuentras ' + GEAR[gid].n + ' (' + gearDesc(gid) + '). Equípalo en Menú, Equipo.' }); }
    if (MBOSS[k] && giveMin(MBOSS[k], true)) pages.push({ n: 'Espíritu liberado', t: 'Del cuerpo del guardián brota una luz pequeña: ' + MF[MBOSS[k] + '0'].n + ', un ' + MT[MBOSS[k]].n.toLowerCase() + ', quiere acompañarte. Míralo en Menú, Espíritus.' });
    if (!S.relics[k + 1]) pages.push({ n: 'Nilo', t: 'Todavía no encontré la ' + RELICS[k].n + ' de esta mazmorra. Está en el piso ' + RELICS[k].fl + '.' });
    dialog(pages); toast(TOWNS[k].n + ' se reconstruye: las familias vuelven a sus casas', 'lvl');
    saveGame();
  }, 900);
}
function hurtPlayer(dmg, fx, fy) {
  if (P.inv > 0 || P.dead || paused) return;
  dmg = blockHit(dmg, fx, fy); if (dmg < 0) return;
  let d = Math.max(1, Math.round(dmg * (.9 + rnd() * .2) - defensa() * .45)); if (P.shield > 0) { d = Math.max(1, Math.round(d * .6)); burst(P.x, P.y - 10, '#fff1b8', 5, 30); }
  S.hp -= d; P.inv = .65; P.hurt = .18; shake = Math.max(shake, P.blk ? .06 : .18); if (!P.blk) { hitStop(.06); P.chg = 0; }
  const a = Math.atan2(P.y - fy, P.x - fx); if (!P.blk) { P.kx = Math.cos(a) * 150; P.ky = Math.sin(a) * 150; }
  num(P.x, P.y - 22, String(d), '#ff5a4a'); sfx('hurt');
  if (S.hp <= 0) die();
}
function die() {
  S.hp = 0; P.dead = true; sfx('dead');
  const t = TOWNS[S.spawn || 0];
  if (CO.on && CO.role === 'guest' && CO.R) { setTimeout(() => dialog([{ n: 'Nilo', t: 'Todo se vuelve negro... ' + CO.R.n + ' te ayuda a levantarte. Perdiste una cuarta parte de tu oro.' }], () => {
    const lost = Math.floor(S.gold * .25); S.gold -= lost; S.hp = maxHp(); P.dead = false; P.inv = 2; P.kx = P.ky = 0; if (CO.on && CO.R) { P.x = CO.R.x; P.y = CO.R.y; } snapCam(); if (lost) toast('Perdiste ' + lost + ' de oro');
  }), 1100); return; }
  setTimeout(() => dialog([{ n: 'Nilo', t: 'Todo se vuelve negro... Despiertas junto a la fogata de ' + t.n + '. Perdiste una cuarta parte de tu oro.' }], () => {
    const lost = Math.floor(S.gold * .25); S.gold -= lost; S.hp = maxHp(); P.dead = false; P.x = t.x * 16 + 8; P.y = (t.y + 2) * 16 + 8; P.inv = 1.5; DUN = null; drops = [];
    enemies = []; projs = []; if (boss) { boss = null; $('bossbar').classList.add('hidden'); }
    curZone = -1; snapCam(); if (lost) toast('Perdiste ' + lost + ' de oro');
  }), 1100);
}
// ======= jugador =======
function attack(chg) {
  const w = W(), n = node(w), wt = WTYPES[n.type], col = wColor(w);
  let tgt = null, best = wt.proj ? 150 : wt.reach + 30;
  const all = boss ? enemies.concat([boss]) : enemies;
  for (const e of all) { const d = dist(P.x, P.y - 6, e.x, e.y - e.r * .8 - (e.z || 0)); if (d < best) { best = d; tgt = e; } }
  if (tgt) P.ang = Math.atan2(tgt.y - tgt.r * .8 - (tgt.z || 0) - (P.y - 6), tgt.x - P.x);
  setDir();
  // combo de 3 golpes, golpe cargado y contraataque tras una parada
  let m = 1, fc = false, kbm = 1, big = 0;
  if (chg) { m = (wt.proj ? 2.5 : 2.2) * (1 + .15 * skR('gir')); kbm = 2; big = 2; P.combo = 0; word(P.x, P.y - 30, 'CARGA', '#ffffff', 1.1); }
  else { P.combo = T - (P.lastA || -9) < wt.cd + .5 ? (P.combo || 0) % 3 + 1 : 1; if (P.combo === 3) { m = 1.45 + .15 * skR('cmb'); kbm = 1.8; big = 1; } }
  P.lastA = T;
  if (P.ctr > 0) { m *= 2.5; fc = true; P.ctr = 0; big = 2; word(P.x, P.y - 30, 'CONTRA', '#ffe14a', 1.4); }
  P.cd = wt.cd * (domEl(w) === 'v' ? .88 : 1) * (chg ? 1.25 : 1);
  const spin = chg && !wt.proj;
  CO.swId++; P.swing = { t: 0, dur: spin ? .34 : wt.proj ? .2 : Math.min(.26, wt.cd * .75), ang: P.ang, type: n.type, col, spin, big };
  sfx(n.type === 'baculo' ? 'magic' : wt.mul >= 1.5 || big ? 'heavy' : 'swing');
  const ca = Math.cos(P.ang), sa = Math.sin(P.ang);
  if (wt.proj) { const sp = (wt.ps || 210) * (chg ? 1.2 : 1); projs.push({ x: P.x + ca * 8, y: P.y - 7 + sa * 8, vx: ca * sp, vy: sa * sp, r: (wt.arrow ? 2 : 3 + (n.tier >= 3 ? 1 : 0)) + (chg ? 2 : 0), life: (wt.pl || .75) * (chg ? 1.3 : 1), owner: 'p', col: chg ? '#ffffff' : col, w, arrow: !!wt.arrow && !chg, pierce: !!wt.pierce || (n.type === 'arco' && n.tier >= 3) || chg, m, fc, kbm }); if (chg) ringFx(P.x + ca * 8, P.y - 7 + sa * 8, col, 12, .2); wearW(w); return; }
  const reach = wt.reach * (spin ? 1.45 : 1);
  const bx = spin ? P.x : P.x + ca * 14, by = spin ? P.y - 4 : P.y - 4 + sa * 14, br = spin ? 30 : 18;
  for (let yy = (by / 16 | 0) - 2; yy <= (by / 16 | 0) + 2; yy++) for (let xx = (bx / 16 | 0) - 2; xx <= (bx / 16 | 0) + 2; xx++) if (inb(xx, yy) && O[idx(xx, yy)] === 21 && dist(bx, by, xx * 16 + 8, yy * 16 + 10) < br) breakBarrel(xx, yy); else if (inb(xx, yy) && O[idx(xx, yy)] === 26 && dist(bx, by, xx * 16 + 8, yy * 16 + 8) < br + 2) breakCrack(xx, yy);
  if (spin) { ringFx(P.x, P.y - 6, col, reach + 4, .3); shake = Math.max(shake, .15); }
  for (const e of all) {
    const ex = e.x - P.x, ey = e.y - e.r * .8 - (e.z || 0) - (P.y - 6), d = Math.hypot(ex, ey);
    let hit = false;
    if (spin) hit = d < reach + e.r;
    else if (wt.line) { const pr = ex * ca + ey * sa, pp = Math.abs(-ex * sa + ey * ca); hit = pr > -4 && pr < wt.reach + e.r && pp < e.r + 5; }
    else hit = d < wt.reach + e.r && (Math.abs(angDiff(Math.atan2(ey, ex), P.ang)) < wt.arc / 2 || d < e.r + 7);
    if (hit) hitEnemy(e, w, spin ? Math.atan2(ey, ex) : P.ang, m, false, fc, kbm, big);
  }
}
function breakBarrel(x, y) {
  O[idx(x, y)] = 0; burst(x * 16 + 8, y * 16 + 8, '#a06a34', 14, 70); sfx('heavy');
  if (CO.on && CO.role === 'guest') { coopSend({ t: 'barrel', x, y }); return; } if (CO.on && CO.role === 'host') CO.br.push([x, y]);
  if (rnd() < .3) drops.push({ x: x * 16 + 4, y: y * 16 + 12, kind: 'item', id: 'madera', t: 0, z: 0, vz: 60 });
  if (rnd() < .3) drops.push({ x: x * 16 + 8, y: y * 16 + 12, kind: 'gold', v: ri(1, 4), t: 0, z: 0, vz: 60 });
  else if (rnd() < .12) drops.push({ x: x * 16 + 8, y: y * 16 + 12, kind: 'item', id: pick(['pocion', 'polvo', 'afilar']), t: 0, z: 0, vz: 60 });
}
function wearW(w) {
  if (w.dur <= 0 || rnd() > .6 * (1 - gearStat('dur') / 100)) return; w.dur--;
  if (w.dur === Math.floor(wMaxDur(w) * .2)) toast(node(w).name + ' está por romperse. Repárala con Polvo de reparación o con Dalia');
  if (w.dur === 0) { toast('¡' + node(w).name + ' se rompió! Hace muy poco daño hasta que la repares'); sfx('hurt'); }
}
function hitEnemy(e, w, ang, mult = 1, noFx = false, fc = false, kbm = 1, big = 0) {
  if (e.hp <= 0 || e.invul > 0) return;
  const wt = WTYPES[node(w).type]; let d = (fuerza() + w.s.atq) * wt.mul;
  for (const k of ELS) { const a = e.aff[k] ?? .5; d += w.s[k] * a * .6 * wt.mul * wElem(k); }
  d *= (.9 + rnd() * .2) * mult * (w.dur <= 0 ? .3 : 1) * (1 + gearStat('atk') / 100) * bestMul(e); const crit = fc || rnd() < (wt.crit || .08) + gearStat('crit') / 100; if (crit) d *= 1.6; d = Math.max(1, Math.round(d));
  const dom = domEl(w), weak = dom && (e.aff[dom] ?? .5) >= 2;
  e.hp -= d; e.hurt = .14; if (wt.stun) e.slow = Math.max(e.slow, 1); if (wt.leech && !noFx) S.hp = Math.min(maxHp(), S.hp + Math.max(1, Math.round(d * wt.leech)));
  const kb = wt.kb * kbm * (dom === 'v' ? 2 : 1) / (e.boss ? 7 : 1); e.kx += Math.cos(ang) * kb; e.ky += Math.sin(ang) * kb;
  num(e.x, e.y - e.r * 2 - 6 - (e.z || 0), String(d) + (crit ? '!' : ''), crit ? '#ffe14a' : weak ? (ELC[dom]) : '#ffffff');
  if (crit) nums[nums.length - 1].big = 1.5; burst(e.x, e.y - e.r - (e.z || 0), dom ? ELC[dom] : '#ffffff', 6, 50); sfx(crit || big ? 'crit' : 'hit'); if (crit) shake = Math.max(shake, .1);
  if (!noFx) { impact(e, ang, dom ? ELC[dom] : '#ffffff', crit, big); elemHint(e, dom); }
  if (!noFx && dom) {
    if (dom === 'f') { e.burn = 2; e.burnD = d * .12; e.burnT = .5; }
    else if (dom === 'h') { e.slow = 2; burst(e.x, e.y - e.r, '#d9f6ff', 4, 30); }
    else if (dom === 'r') { let o = null, bd = 64; for (const x of enemies) if (x !== e && x.hp > 0) { const dd = dist(x.x, x.y, e.x, e.y); if (dd < bd) { bd = dd; o = x; } } if (o) { zap(e, o); hitEnemy(o, w, ang, .5, true); } }
    else if (dom === 'l') { const h = Math.max(1, Math.round(d * .04)); S.hp = Math.min(maxHp(), S.hp + h); }
  }
  if (CO.on && CO.role === 'guest') coopSend({ t: 'hit', id: e.id, b: e.boss ? 1 : 0, d, kx: Math.round(Math.cos(ang) * kb), ky: Math.round(Math.sin(ang) * kb), bu: !noFx && dom === 'f' ? Math.round(d * .12 * 10) / 10 : 0, sl: !noFx && dom === 'h' ? 1 : 0 });
  addWXP(w, 1 + (e.lvl / 3 | 0)); if (!noFx) wearW(w);
  if (e.hp <= 0 && !(CO.on && CO.role === 'guest')) killEnemy(e);
}
function zap(a, b) { const n = 8; for (let i = 0; i <= n; i++) parts.push({ x: lerp(a.x, b.x, i / n) + (rnd() - .5) * 4, y: lerp(a.y - a.r, b.y - b.r, i / n) + (rnd() - .5) * 4, vx: 0, vy: 0, life: .2, max: .2, col: '#ffe14a', sz: 2, g: 0 }); }
function setDir() { const a = P.ang, c = Math.cos(a), s = Math.sin(a); P.dir = Math.abs(c) > Math.abs(s) ? (c < 0 ? 1 : 2) : (s < 0 ? 3 : 0); }
function findNear() {
  let best = null, bd = 22;
  for (const n of npcs) { const d = dist(P.x, P.y, n.x, n.y); if (d < bd) { bd = d; best = { k: 'npc', ref: n, label: 'Hablar' }; } }
  const tx = P.x / 16 | 0, ty = P.y / 16 | 0;
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) {
    if (!inb(x, y)) continue; const o = O[idx(x, y)];
    if (o === 23) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 8); if (d < 24) { bd = d; best = { k: 'gate', ref: GATES.findIndex(g => g.tiles.includes(idx(x, y))), label: 'Mirar' }; } }
    if (o === 24) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 12); if (d < 28) { bd = d; best = { k: 'altar', label: 'Altar' }; } }
    if (o === 25 && DUN && !S.relics[DUN.z]) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 12); if (d < 24) { bd = d; best = { k: 'relic', label: 'Tomar' }; } }
    if (o === 22) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 14); if (d < 26) { bd = d; best = { k: 'dun', ref: ENTR.find(e => e.x === x && e.y === y), label: 'Entrar' }; } }
    if ((o === 19 || o === 20) && DUN) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 8); if (d < 20) { bd = d; best = { k: o === 19 ? 'down' : 'up', label: o === 19 ? 'Bajar' : 'Salir' }; } }
    if (o === 11) { const c = CHESTMAP[idx(x, y)]; if (c && !chestOpen(c)) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 10); if (d < bd + 2) { bd = d; best = { k: 'chest', ref: c, label: 'Abrir' }; } } }
    if (o === 10) { const d = dist(P.x, P.y, x * 16 + 8, y * 16 + 10); if (d < 26) { bd = d; best = { k: 'fire', label: 'Descansar' }; } }
    if ((o === 29 || o === 31) && BLDAT[idx(x, y)]) { const b = BLDAT[idx(x, y)], d = dist(P.x, P.y, x * 16 + 16, y * 16 + 10); if (d < 30) { bd = d; best = { k: o === 29 ? 'bld' : 'spot', ref: b, label: o === 29 ? BTYPES[b.k].act : 'Construir', px: x * 16 + 16, py: y * 16 - 14 }; } }
  }
  if (!best && !DUN) best = homeSpot() || fishSpot();
  return best;
}
function interact(n) {
  if (n.k === 'fish') { startFish(n); return; }
  if (n.k === 'casa') { homeTalk(); return; }
  if (n.k === 'npc') talk(n.ref);
  else if (n.k === 'bld') useBuilding(n.ref.ti, n.ref.k);
  else if (n.k === 'spot') openMenu('pueblo');
  else if (n.k === 'dun' && CO.on && CO.role === 'guest') { coopSend({ t: 'req', k: 'dun', z: n.ref.z }); toast('En cooperativo entra primero ' + CO.R.n + ' y tú lo sigues. Ya le avisé que quieres entrar a ' + DNAMES[n.ref.z]); }
  else if ((n.k === 'down' || n.k === 'up') && CO.on && CO.role === 'guest') { if (n.k === 'down' && !DUN.key) toast('La escalera está cerrada. Un monstruo de este piso tiene la llave'); else { coopSend({ t: 'req', k: n.k }); toast(n.k === 'down' ? 'Bajando con ' + CO.R.n + '...' : 'Le avisé a ' + CO.R.n + ' que quieres salir de la mazmorra'); } }
  else if (n.k === 'dun') {
    const z = n.ref.z, zd = ZONES[ZK[z]], deep = Math.min(S.dun[z] || 1, DFL[z - 1]), b = BOSSES[z - 1];
    const o = [['Entrar al piso 1', () => enterDungeon(n.ref, 1)]]; if (deep > 1) o.push(['Ir al piso ' + deep, () => enterDungeon(n.ref, deep)]); o.push(['Ahora no', null]);
    dialog([{ n: DNAMES[z], t: DFL[z - 1] + ' pisos. ' + zd.s + '. En cada piso un monstruo guarda la llave de la escalera, y en el fondo espera ' + (S.bosses[b.id] ? 'la sala vacía de ' + b.n : b.n) + '.', o }]);
  }
  else if (n.k === 'gate') { const k = n.ref, b = BOSSES[k]; dialog([{ n: 'Sello de Umbra', t: k < 4 ? 'Una barrera de sombra cierra el camino hacia ' + TOWNS[k + 1].n + '. Se romperá cuando liberes a ' + b.n + ', en lo más hondo de ' + DNAMES[k + 1] + '.' : 'Una barrera de sombra cierra el camino al Santuario del Alba. Se romperá cuando liberes a ' + b.n + '.' }]); }
  else if (n.k === 'relic') { const z = DUN.z, r = RELICS[z - 1]; S.relics[z] = 1; sfx('evo'); shake = .2; burst(P.x, P.y - 10, '#ffe14a', 40, 90); saveGame(); dialog([{ n: r.n, t: 'Obtuviste la ' + r.n + '. ' + r.d }, { n: 'Nilo', t: STORY.relic[z - 1] }]); }
  else if (n.k === 'altar') altarTalk();
  else if (n.k === 'down') { if (!DUN.key) toast('La escalera está cerrada. Un monstruo de este piso tiene la llave'); else { DUN.fl++; DUN.key = false; startFloor(); } }
  else if (n.k === 'up') dialog([{ n: DNAMES[DUN.z], t: 'Si sales, la mazmorra cambiará la próxima vez que entres.', o: [['Salir', () => exitDungeon()], ['Seguir aquí', null]] }]);
  else if (n.k === 'chest') {
    const c = n.ref; if (c.elite && DUN && DUN.elite) { toast('El guardián de la mazmorra protege este cofre'); return; }
    if (c.dun) c.opened = true; else S.chests[c.id] = 1; S.gold += c.gold; c.items.forEach(id => addItem(id)); if (c.gear) giveGear(c.gear, true); sfx('chest'); burst(c.x * 16 + 8, c.y * 16 + 4, '#ffcf4a', 20);
    toast('Cofre: ' + c.gold + ' de oro, ' + c.items.map(id => ITEMS[id].n).concat(c.gear ? [GEAR[c.gear].n] : []).join(', ')); if (!c.dun) saveGame();
  } else if (n.k === 'fire') {
    const ti = Math.max(0, TOWNMAP[idx(P.x / 16 | 0, P.y / 16 | 0)] - 1); S.spawn = ti;
    S.hp = maxHp(); saveGame(); sfx('heal'); burst(P.x, P.y - 8, '#ffcf4a', 16);
    dialog([{ n: 'Fogata de ' + TOWNS[ti].n, t: 'Descansas junto al fuego. Recuperas toda tu vida y la partida queda guardada.' }]);
  }
}
function updPlayer(dt) {
  if (P.dead) return;
  let mx = input.mx, my = input.my; const k = input.keys;
  if (k.ArrowLeft || k.KeyA) mx -= 1; if (k.ArrowRight || k.KeyD) mx += 1; if (k.ArrowUp || k.KeyW) my -= 1; if (k.ArrowDown || k.KeyS) my += 1;
  let len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; len = 1; }
  let vx = 0, vy = 0;
  if (P.roll > 0) { P.roll -= dt; vx = P.rvx; vy = P.rvy; if (rnd() < .5) parts.push({ x: P.x, y: P.y, vx: 0, vy: -8, life: .3, max: .3, col: '#e6dcc0', sz: 1, g: 0 }); }
  else {
    const slow = (P.swing ? (WTYPES[P.swing.type].slow || .7) : 1) * (P.blk ? .45 : P.chg > .28 ? .6 : 1);
    const gs = 1 + gearStat('spd') / 100; vx = mx * 74 * slow * gs; vy = my * 74 * slow * gs;
    if (len > .15 && !P.swing && !P.blk) { P.ang = Math.atan2(my, mx); setDir(); }
  }
  P.moving = len > .15 && P.roll <= 0;
  P.kx *= Math.pow(.001, dt); P.ky *= Math.pow(.001, dt);
  moveE(P, (vx + P.kx) * dt, (vy + P.ky) * dt, 4);
  if (P.moving) { P.ft += dt * 9; P.fr = (P.ft | 0) % 4; } else { P.fr = 0; P.ft = 0; }
  P.cd -= dt; P.potCd = (P.potCd || 0) - dt; P.rollCd -= dt; P.inv -= dt; P.hurt -= dt;
  if (P.swing) { P.swing.t += dt; if (P.swing.t >= P.swing.dur) P.swing = null; }
  if (input.roll && P.rollCd <= 0 && !P.blk) { P.roll = .24; P.inv = Math.max(P.inv, .3); const a = len > .15 ? Math.atan2(my, mx) : P.ang; P.rvx = Math.cos(a) * 190; P.rvy = Math.sin(a) * 190; P.rollCd = .7 * (1 - .12 * skR('rod')); sfx('roll'); }
  input.roll = false;
  P.rg = (P.rg || 0) + dt; if (P.rg >= 5) { P.rg = 0; const rg = gearStat('regen'); if (rg > 0 && S.hp < maxHp()) S.hp = Math.min(maxHp(), S.hp + rg); }
  updTraps(dt); blockTick(dt); footDust(dt);
  if (!boxFree(P.x, P.y, 4)) { P.stuck = (P.stuck || 0) + dt; if (P.stuck > .4) { P.stuck = 0; unstick(); } } else P.stuck = 0;
  if (P.fish) { fishTick(dt, len); P.near = null; input.atk = false; input.atkHeld = false; }
  else { P.near = findNear();
  if (input.atk && P.near) { input.atk = false; input.atkHeld = false; interact(P.near); }
  else combatInput(dt); }
  input.atk = false;
  if (input.pot) { input.pot = false; usePotion(); }
}
// ======= proyectiles, botín y partículas =======
function updProjs(dt) {
  for (const p of projs) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (solidT(Math.floor(p.x / 16), Math.floor((p.y + 6) / 16)) && G[idx(Math.floor(p.x / 16), Math.floor((p.y + 6) / 16))] !== 4 && G[idx(Math.floor(p.x / 16), Math.floor((p.y + 6) / 16))] !== 12) { p.life = 0; burst(p.x, p.y, p.col, 4, 30); continue; }
    if (p.owner === 'x') continue;
    if (p.owner === 'e' && !DUN && safeAt(p.x, p.y)) { p.life = 0; burst(p.x, p.y, '#fff1b8', 5, 30); continue; }
    if (p.owner === 'e') { if (CO.on && CO.role === 'guest') continue; if (!P.dead && P.inv <= 0 && dist(p.x, p.y, P.x, P.y - 6) < p.r + 5) { if (blockProj(p)) continue; hurtPlayer(p.dmg, p.x - p.vx, p.y - p.vy); p.life = 0; } else { const q = coopR(); if (q && dist(p.x, p.y, q.x, q.y - 6) < p.r + 5 && coopHurtR(p.dmg, p.x - p.vx, p.y - p.vy)) p.life = 0; } }
    else { const all = boss ? enemies.concat([boss]) : enemies; for (const e of all) if (e.hp > 0 && dist(p.x, p.y, e.x, e.y - e.r * .8 - (e.z || 0)) < p.r + e.r) { if (p.mi) { if (p.hit && p.hit.includes(e)) continue; minionHit(e, p.dmg, p.el, Math.atan2(p.vy, p.vx), p.kb); if (p.pierce) { (p.hit = p.hit || []).push(e); continue; } p.life = 0; break; } if (p.pierce) { if (p.hit && p.hit.includes(e)) continue; (p.hit = p.hit || []).push(e); hitEnemy(e, p.w, Math.atan2(p.vy, p.vx), p.m || 1, false, p.fc, p.kbm || 1, p.m > 1.4 ? 1 : 0); continue; } hitEnemy(e, p.w, Math.atan2(p.vy, p.vx), p.m || 1, false, p.fc, p.kbm || 1, p.m > 1.4 ? 1 : 0); p.life = 0; break; } if (rnd() < .6) parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: .25, max: .25, col: p.col, sz: 1, g: 0 }); }
  }
  projs = projs.filter(p => p.life > 0);
}
function updDrops(dt) {
  for (const d of drops) {
    d.t += dt; d.vz -= 260 * dt; d.z = Math.max(0, d.z + d.vz * dt); if (d.z === 0) d.vz = 0;
    const dd = dist(d.x, d.y, P.x, P.y - 4);
    if (d.t > .5 && dd < 40 && !P.dead) { const a = Math.atan2(P.y - 4 - d.y, P.x - d.x); d.x += Math.cos(a) * 130 * dt; d.y += Math.sin(a) * 130 * dt; }
    if (d.t > .5 && dd < 8 && CO.on && CO.role === 'guest') { if (!d.req) { d.req = true; CO.pend[d.nid] = 1; coopSend({ t: 'pick', id: d.nid }); } continue; }
    if (d.t > .5 && dd < 8) { d.got = true; if (d.kind === 'key') { if (DUN) DUN.key = true; sfx('chest'); toast('¡Tienes la llave! Busca la escalera para bajar', 'evo'); } else if (d.kind === 'gold') { S.gold += Math.round(d.v * (1 + gearStat('gold') / 100)); sfx('coin'); } else { addItem(d.id); sfx('item'); toast('Obtuviste: ' + ITEMS[d.id].n); } }
    if (d.t > 60) d.got = true;
  }
  drops = drops.filter(d => !d.got);
}
function updParts(dt) {
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0); const pc = PERF.eco ? 180 : 450; if (parts.length > pc) parts.splice(0, parts.length - pc);
  updFx(dt); for (const n of nums) { n.y -= 22 * dt; n.life -= dt; } nums = nums.filter(n => n.life > 0);
}
// ======= aparición de enemigos =======
function nearTown(tx, ty, r) { return TOWNS.some(t => Math.hypot(t.x - tx, t.y - ty) < r); }
function spawnMgr(dt) {
  spawnT -= dt; if (spawnT > 0) return; spawnT = .7;
  const Q = coopR(), C0 = Q && !Q.dead && (P.dead || rnd() < .5) ? Q : P;
  enemies = enemies.filter(e => { if (e.dead) return false; if (!boss && !e.dun && dist(e.x, e.y, P.x, P.y) > 30 * 16 && !(Q && dist(e.x, e.y, Q.x, Q.y) < 30 * 16)) return false; return true; });
  if (DUN || boss || enemies.length >= (Q ? 18 : 13) || C0.dead) return;
  for (let tr = 0; tr < 8; tr++) {
    const a = rnd() * TAU, dd = (13 + rnd() * 9) * 16, x = C0.x + Math.cos(a) * dd, y = C0.y + Math.sin(a) * dd, tx = x / 16 | 0, ty = y / 16 | 0;
    if (!inb(tx, ty) || (Q && Math.min(dist(x, y, P.x, P.y), dist(x, y, Q.x, Q.y)) < 12 * 16)) continue; const i = idx(tx, ty);
    if (!REACH[i] || Z[i] === 0 || Z[i] === 7 || solidT(tx, ty) || nearTown(tx, ty, 16)) continue;
    const zd = ZONES[ZK[Z[i]]], n = rnd() < .4 ? (rnd() < .4 ? 3 : 2) : 1;
    for (let j = 0; j < n; j++) { const k = pick(zd.en), lv = ri(zd.lv[0], zd.lv[1]), e = mkEnemy(k, lv, tx * 16 + 8 + j * 10, ty * 16 + 12); enemies.push(e); if (n === 1 && S.lvl >= 3) maybeChampion(e); }
    return;
  }
}
function bossMgr() {
  if (P.dead) return;
  if (!boss) {
    let b = null, hx = 0, hy = 0;
    if (DUN && DUN.bossRoom) { b = BOSSES[DUN.z - 1]; [hx, hy] = DUN.bossRoom; }
    else if (!DUN && DUN === null && S.altarLit && !S.bosses[FINALB.id]) { b = FINALB; hx = ALTAR[0] * 16 + 8; hy = (ALTAR[1] + 3) * 16; }
    const Q = coopR(), need = b && (!S.bosses[b.id] || (DUN && Q && !CO.pb[b.id]));
    if (need && (dist(P.x, P.y, hx, hy) < 8 * 16 || (Q && dist(Q.x, Q.y, hx, hy) < 8 * 16))) {
      boss = mkBoss(b, hx, hy); enemies = enemies.filter(e => dist(e.x, e.y, hx, hy) > 8 * 16);
      $('bossbar').classList.remove('hidden'); $('bossN').textContent = b.n + ' · Nv ' + b.lv; banner(b.n, b === FINALB ? 'El eco sin alba' : 'Guardián corrompido'); setMusic(musBoss(b)); sfx('boom'); shake = .4; bossIntro(b, hx, hy);
    }
  } else if (dist(P.x, P.y, boss.home[0], boss.home[1]) > 16 * 16 && !(coopR() && dist(CO.R.x, CO.R.y, boss.home[0], boss.home[1]) < 16 * 16)) { boss = null; $('bossbar').classList.add('hidden'); setMusic(DUN ? musDun() : ZONES[ZK[Math.max(0, curZone)]].mus); toast('El guardián vuelve a su guarida'); }
}
// ======= NPC =======
const NPAL = [
  { skin: '#e8b996', hair: '#e8e8f0', shirt: '#7a5aa8', acc: '#d9c27a', belt: '#4a3a5a', pants: '#5a4a7a', boots: '#3a2a3a', robe: 1, bun: 1 },
  { skin: '#d9a27a', hair: '#3a2a1a', shirt: '#c8963a', acc: '#7a3a2a', belt: '#5a3a22', pants: '#4a4a5a', boots: '#3a2a1a', hat: '#7a3a2a' },
  { skin: '#c98a62', hair: '#c0503a', shirt: '#5a5a6a', acc: '#3a3a44', belt: '#7a5634', pants: '#3a3a44', boots: '#2a2a33', bun: 1 },
];
const TSHIRT = ['#7a5aa8', '#4a7a3a', '#a8a08a', '#6a4a3a', '#4a6a9a'];
function initNpcs() {
  npcs = [];
  TOWNS.forEach((t, i) => {
    const pos = { elder: [(t.x - 3) * 16 + 8, (t.y - 2) * 16 + 4, 0], shop: [(t.x + 6) * 16, (t.y + 3) * 16 + 2, 0], smith: [(t.x - 5) * 16 + 6, (t.y + 3) * 16 + 12, 1] };
    t.npc.forEach(([role, id, n], k) => { const pal = Object.assign({}, NPAL[k]); if (i) { pal.shirt = shade(TSHIRT[i], k * .15); pal.hair = ['#e8e8f0', '#3a2a1a', '#8a5a2c'][(i + k) % 3]; } const [x, y, dir] = pos[role]; npcs.push({ id, role, town: i, n, x, y, dir, pal }); });
  });
  npcs.push({ id: 'pipo', role: 'kid', town: 0, n: 'Pipo', x: (CX + 2) * 16, y: (CY + 7) * 16, dir: 0, wander: 1, pal: { skin: '#f2c39b', hair: '#e0b040', shirt: '#d9463a', acc: '#ffffff', belt: '#5a3a22', pants: '#3b4a6b', boots: '#5a3a22' } });
  npcs.push({ id: 'lia', role: 'kid', town: 0, n: 'Lía', x: (CX - 6) * 16, y: (CY - 5) * 16, dir: 0, wander: 1, pal: { skin: '#a8714f', hair: '#2a1a1a', shirt: '#7de38f', acc: '#ffe14a', belt: '#4a3a22', pants: '#5a4a7a', boots: '#3a2a1a', bun: 1 } });
  npcs.forEach(n => { n.npc = true; n.hx = n.x; n.hy = n.y; n.t = rnd() * 3; n.fr = 0; });
}
function updNpcs(dt) {
  for (const n of npcs) {
    n.t += dt;
    if (n.wander) { if (n.t > 2.5) { n.t = 0; const a = rnd() * TAU; n.vx = rnd() < .4 ? 0 : Math.cos(a) * 18; n.vy = rnd() < .4 ? 0 : Math.sin(a) * 18; } const vx = n.vx || 0, vy = n.vy || 0; if (dist(n.x + vx * dt, n.y + vy * dt, n.hx, n.hy) < 50) moveE(n, vx * dt, vy * dt, 3); if (Math.abs(vx) + Math.abs(vy) > 1) { n.fr = (n.t * 8 | 0) % 4; n.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 1 : 2) : (vy < 0 ? 3 : 0); } else n.fr = 0; }
    else if (dist(n.x, n.y, P.x, P.y) < 40) { const a = Math.atan2(P.y - n.y, P.x - n.x), c = Math.cos(a), s = Math.sin(a); n.dir = Math.abs(c) > Math.abs(s) ? (c < 0 ? 1 : 2) : (s < 0 ? 3 : 0); }
  }
}
function talk(n) {
  TALKN = n; if (questTalk(n)) { TALKN = null; return; }
  const nm = n.n, ti = n.town, b = BOSSES[ti], free = S.bosses[b.id];
  if (n.role === 'elder') {
    const pages = [];
    if (ti === 0 && fragCount() === 0) pages.push(...STORY.intro.map(t => ({ n: nm, t })));
    pages.push({ n: nm, t: STORY.lore[ti] });
    if (!free) pages.push({ n: nm, t: 'Baja a ' + DNAMES[ti + 1] + ', junto al pueblo. Tiene ' + DFL[ti] + ' pisos y en el fondo espera ' + b.n + '. ' + STORY.hint[ti] });
    else pages.push({ n: nm, t: 'Liberaste a ' + b.n + '. ' + (ti < 4 ? 'El camino hacia ' + TOWNS[ti + 1].n + ' está abierto.' : 'El camino al Santuario del Alba está abierto, al oeste.') });
    if (!S.relics[ti + 1]) pages.push({ n: nm, t: 'La reliquia de esta tierra, la ' + RELICS[ti].n + ', descansa en el piso ' + RELICS[ti].fl + ' de la mazmorra. Sin ella no podrás reencender la Llama.' });
    if (fragCount() >= 5 && relicCount() >= 5) pages.push({ n: nm, t: 'Tienes los cinco fragmentos y las cinco reliquias. Ve al Santuario del Alba y ponlas en el altar.' });
    if (ti === 0 && !S.gotPlan) { S.gotPlan = 1; addItem('plano_fuente'); addItem('madera', 2); addItem('piedra', 3); pages.push({ n: nm, t: 'Los vecinos quieren levantar el pueblo otra vez. Toma este Plano de fuente, algo de madera y piedra. Con un poco de oro puedes construirla donde están las estacas: abre Menú, Construir.' }); }
    if (ti === 0 && giveMin('golem', true)) pages.push({ n: nm, t: 'Antes de que te vayas, toma este cristal de pacto. Dentro duerme Guijarro, un pequeño gólem de piedra que te seguirá y peleará a tu lado. Crece con cada batalla, puedes darle materiales y evolucionará a formas nuevas. Míralo en Menú, Espíritus.' });
    dialog(pages); return;
  }
  if (n.role === 'shop') { dialog([{ n: nm, t: ti === 0 ? '¡Bienvenido! Pociones, materiales y armas nuevas para empezar otra rama del árbol. ¿Qué te llevas?' : 'Llegaste hasta ' + TOWNS[ti].n + '. Tengo lo mismo que en Alba, aunque el camino encareció el viaje. ¿Qué te llevas?', o: [['Ver la tienda', () => openMenu('tienda')], ['Ahora no', null]] }]); return; }
  if (n.role === 'smith') {
    const w = W(), cost = Math.round((15 * (node(w).tier + 1) + Math.round((wMaxDur(w) - w.dur) * .6)) * repairDisc(ti));
    if (w.dur < wMaxDur(w)) { dialog([{ n: nm, t: 'Tu ' + node(w).name + ' está gastada (' + w.dur + ' de ' + wMaxDur(w) + '). Te la dejo como nueva por ' + cost + ' de oro.', o: [['Reparar por ' + cost, () => { if (S.gold < cost) { toast('No te alcanza el oro'); return; } S.gold -= cost; repairW(w); }], ['Ahora no', null]] }]); return; }
    const pages = [];
    if (ti === 0 && !S.dalia) { S.dalia = true; addItem('afilar', 1); pages.push({ n: nm, t: 'Así que tú eres Nilo, mi aprendiz más terco. Toma esta Piedra de afilar, invita la casa. La próxima te la cobro.' }); }
    pages.push({ n: nm, t: 'Cada arma gana experiencia propia al golpear. Al subir de nivel te da un punto de mejora para fundir un material.' });
    pages.push({ n: nm, t: 'Cada golpe la desgasta. Si se rompe pega muy flojo: repárala con Polvo de reparación o tráemela.' });
    pages.push({ n: nm, t: 'Cuando cumple el nivel y los atributos que pide, evoluciona a una forma nueva y conserva todo lo ganado.', o: [['Ver el árbol', () => openMenu('arbol')], ['Mis armas', () => openMenu('armas')], ['Gracias', null]] });
    dialog(pages); return;
  }
  const lines = n.id === 'pipo' ? ['¿Sabías que las babosas odian el fuego? ¡Se derriten!', 'Dicen que en las ruinas los esqueletos le temen a la luz.', 'Si ruedas en el momento justo, ¡no te pegan!'] : ['Mi abuela dice que el hielo frena hasta a los gólems.', 'Tobin vende lanzas y báculos. Cada arma tiene su propio árbol.', 'La fogata del centro te cura y guarda tu viaje.'];
  dialog([{ n: nm, t: pick(lines) }]);
}
function altarTalk() {
  const f = fragCount(), r = relicCount();
  if (S.bosses[FINALB.id]) { dialog([{ n: 'Llama del Alba', t: 'La Llama arde alta sobre el altar. El valle duerme tranquilo.' + (S.bosses.sb4 ? '' : ' Pero en el fondo del brasero algo oscuro se mueve.'), o: S.bosses.sb4 ? undefined : [['Tocar el brasero', () => spawnSecret('sb4', ALTAR[0] * 16 + 8, (ALTAR[1] + 2) * 16)], ['Dejarlo', null]] }]); return; }
  if (S.altarLit) { dialog([{ n: 'Altar', t: 'Umbra sigue aquí. Acércate al altar y enfréntalo.' }]); return; }
  if (f < 5 || r < 5) { const miss = RELICS.map((x, i) => S.relics[i + 1] ? null : x.n + ' (' + DNAMES[i + 1] + ', piso ' + x.fl + ')').filter(Boolean); dialog([{ n: 'Altar del Alba', t: 'El brasero está frío. Tiene cinco huecos para fragmentos y cinco para reliquias.' }, { n: 'Nilo', t: 'Tengo ' + f + ' de 5 fragmentos y ' + r + ' de 5 reliquias.' + (miss.length ? ' Me falta: ' + miss.join('; ') + '.' : '') }]); return; }
  dialog(STORY.altar.map(t => ({ n: t[0], t: t[1] })), () => { S.altarLit = true; saveGame(); shake = .6; sfx('boom'); });
}
const FINALB = { id: 'b6', n: 'Umbra, el Eco sin Alba', z: 7, lv: 26, hp: 3200, atk: 40, r: 14, kind: 'umbra', aff: { l: 2.5, f: 1, h: 1, r: 1, v: 1 }, pat: ['spiral', 'aimed', 'summon', 'ring', 'charge', 'breath'], minion: 'espectro', drops: ['perla', 'prisma', 'rubi'], col: '#b06cff' };
const STORY = {
  intro: ['Nilo, despierta. Anoche Umbra, el eco de la noche sin fin, apagó la Llama del Alba.', 'Umbra corrompió a los cinco guardianes que protegían el valle y cerró con sellos de sombra los caminos entre los pueblos.', 'Cada guardián se llevó un Fragmento de la Llama a lo más hondo de su mazmorra.'],
  lore: [
    'Hace siglos, los forjadores del valle encendieron la Llama del Alba con cinco reliquias. Mientras ardía, Umbra no podía tocar nuestro mundo.',
    'Las raíces del bosque recuerdan el primer árbol, de cuya madera salieron los primeros mangos de las armas. Raízmadre lo cuidaba antes de enloquecer.',
    'Caelmor fue el reino que juró proteger la Llama. Su coloso de piedra sigue de guardia, aunque ya no recuerda a quién sirve.',
    'En estas minas se forjó el brasero de la Llama. La sierpe de magma dormía en la fragua para mantenerla caliente.',
    'Nivaria era la guardiana más antigua. Umbra la encadenó en su palacio de hielo, y su frío ahora congela las cumbres.',
  ],
  hint: ['El Rey Gelatino odia el fuego.', 'Raízmadre no se mueve, pero llena la sala de espinas. El fuego la quema.', 'El coloso embiste con fuerza; el rayo atraviesa su armadura.', 'La sierpe escupe fuego; el hielo la debilita.', 'La dragona respira escarcha; el fuego es tu mejor aliado.'],
  relic: ['Esta brasa sigue tibia después de tantos siglos. Tal vez la Llama no se ha perdido del todo.', 'Huele a bosque después de la lluvia. Dalia diría que de aquí salió el mango de su primer martillo.', 'Pesa más de lo que parece. Caelmor no olvidó su juramento.', 'El martillo vibra cuando lo acerco a mi arma, como si la reconociera.', 'La lágrima no se derrite en mis manos. Nivaria aún recuerda quién era.'],
  freed: ['Gracias... Umbra me llenó de sombra. Toma el fragmento que guardaba y sigue al bosque.', 'Mis raíces vuelven a respirar. El camino a Caelmor ya no tiene sello.', 'Recuerdo mi juramento. Lleva el fragmento a la Llama, joven forjador.', 'La fragua vuelve a dormir tranquila. Sube a las cumbres; Nivaria te necesita.', 'Por fin libre... El santuario está al oeste. Umbra te esperará allí, Nilo. Ten cuidado.'],
  altar: [['Altar del Alba', 'Colocas los cinco Fragmentos en el brasero y las cinco reliquias a su alrededor.'], ['Altar del Alba', 'La Brasa Dormida se enciende, la Semilla brota, la Corona brilla, el Martillo golpea solo y la Lágrima se convierte en lluvia tibia.'], ['Umbra', 'Pequeño forjador... ¿crees que una chispa basta contra la noche eterna? Ven, que yo mismo apago tu llama.']],
  final: [['Umbra', 'No... la luz... otra vez...'], ['Llama del Alba', 'La Llama del Alba vuelve a arder, más alta que nunca. Su luz llega a los cinco pueblos.'], ['Anciana Merel', 'Lo lograste, Nilo. Los guardianes descansan y los caminos están abiertos para siempre.'], ['Nilo', 'Todavía quedan armas por forjar en el árbol. Creo que seguiré un rato más.']],
};
// ======= mazmorras =======
let DUN = null;
function enterDungeon(en, fl) {
  DUN = { z: en.z, fl: fl || 1, key: false, ret: [en.x * 16 + 8, (en.y + 1) * 16 + 12], elite: false };
  saveGame(); startFloor();
}
function floorMode(z, fl) { const nF = DFL[z - 1], last = fl >= nF, relic = !last && fl === RELICS[z - 1].fl, elite = !last && !relic && fl % 4 === 0; return { nF, last, relic, elite, mode: last ? 'boss' : elite ? 'elite' : relic ? 'relic' : 'normal' }; }
function buildFloor() {
  const z = DUN.z, f = floorMode(z, DUN.fl), b = BOSSES[z - 1];
  if (DUN.seed == null) DUN.seed = (Math.random() * 2147483647) | 0;
  rnd = mulberry(DUN.seed); let d; try { d = genDungeon(z, DUN.fl, f.mode); } finally { rnd = Math.random; }
  enemies = []; projs = []; drops = []; boss = null; $('bossbar').classList.add('hidden'); DUN.bossRoom = null; DUN.elite = false; DUN.key = false;
  P.x = d.start[0]; P.y = d.start[1]; P.inv = 1; P.kx = P.ky = 0;
  if (f.relic && S.relics[z]) O[idx(d.relic.cx, d.relic.cy)] = 0;
  if (f.last) { DUN.bossRoom = [d.end.cx * 16 + 8, d.end.cy * 16 + 12]; if (S.bosses[b.id] || (CO.on && CO.pb[b.id])) O[idx(d.end.cx, d.end.cy - 1)] = 20; }
  DUN.spec = specFor(f); S.dun[z] = Math.max(S.dun[z] || 0, DUN.fl); dropDunChunks();
  curZone = 6; snapCam(); setMusic(musDun()); sfx('boom');
  banner(DNAMES[z], 'Piso ' + DUN.fl + ' de ' + f.nF + (f.last ? ' · guarida de ' + b.n : f.elite ? ' · un guardián tiene la llave' : f.relic && !S.relics[z] ? ' · se siente una reliquia cerca' : ' · busca la llave') + specTxt());
  return { d, f };
}
function startFloor() {
  DUN.seed = null; const { d, f } = buildFloor(), z = DUN.z, nF = f.nF, last = f.last, elite = f.elite, zd = ZONES[ZK[z]];
  const lv = zd.lv[0] + Math.round((DUN.fl - 1) / Math.max(1, nF - 1) * (zd.lv[1] - zd.lv[0] + 2)), cand = [];
  for (const r of d.rooms.slice(1)) { if (last && r === d.end) continue; const n = (DUN.fl >= nF * .6 ? ri(1, 3) : ri(1, 2)) + (coopR() && rnd() < .5 ? 1 : 0); for (let k = 0; k < n; k++) { for (let t = 0; t < 12; t++) { const x = r.x + 1 + Math.floor(rnd() * (r.w - 2)), y = r.y + 1 + Math.floor(rnd() * (r.h - 2)); if (solidT(x, y)) continue; const e = mkEnemy(pick(zd.en), lv, x * 16 + 8, y * 16 + 12); e.dun = true; e.fly = false; enemies.push(e); if (r !== d.end) cand.push(e); break; } } }
  if (elite) { const r = d.end, e = mkEnemy(pick(zd.en), lv + 2, r.cx * 16 + 8, (r.cy + 1) * 16 + 12); e.dun = true; e.fly = false; e.elite = true; e.key = true; e.hp = e.max = e.max * 4; e.atk *= 1.4; e.r = Math.round(e.r * 1.3); enemies.push(e); DUN.elite = true; }
  else if (!last && cand.length) pick(cand).key = true;
  specStart(d);
}
function exitDungeon() {
  if (!DUN) return; P.x = DUN.ret[0]; P.y = DUN.ret[1]; DUN = null; enemies = []; projs = []; drops = []; boss = null; $('bossbar').classList.add('hidden'); curZone = -1; snapCam(); saveGame();
}
function applyGates() {
  GATES.forEach((g, k) => { const open = S && (S.bosses[BOSSES[k].id] || (CO.on && CO.pb[BOSSES[k].id])); for (const i of g.tiles) O[i] = open ? 0 : 23; });
}
