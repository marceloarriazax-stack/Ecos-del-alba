// ================= espíritus aliados (siguen al héroe, pelean y evolucionan) =================
const MT = {
  golem: { n: 'Gólem', role: 'Guardián', d: 'Golpea fuerte de cerca y cada tanto da un pisotón que daña a todos alrededor y hace que los enemigos lo ataquen a él.', dmg: 1.35, cd: 1.25, melee: true, range: 20, spd: 60, kb: 110, fly: false, size: 48 },
  hada: { n: 'Hada', role: 'Sanadora', d: 'Te cura cuando estás herido y lanza destellos pequeños desde lejos.', dmg: .55, cd: 1.15, melee: false, range: 110, spd: 95, kb: 20, fly: true, size: 40 },
  diablillo: { n: 'Diablillo', role: 'Tirador', d: 'Se queda cerca de ti y dispara bolas mágicas a los enemigos.', dmg: .95, cd: 1.0, melee: false, range: 130, spd: 90, kb: 35, fly: true, size: 44 },
  zorro: { n: 'Zorro de bruma', role: 'Cazador', d: 'Corre hacia los enemigos y los muerde muy rápido, con golpes críticos.', dmg: .78, cd: .55, melee: true, range: 16, spd: 112, kb: 45, fly: false, size: 44 },
};
const MTIER = ['Cría', 'Despertado', 'Ancestral'], MMUL = [1, 1.6, 2.5], MLVLMAX = 40;
// [nombre, elemento, requisitos, paleta {b cuerpo, d oscuro, a detalle, g brillo}, descripción]
const MDEF = {
  golem: [
    ['Guijarro', null, null, { b: '#9a948a', d: '#5f5a54', a: '#c9c2b6', g: '#ffd27a' }, 'Un gólem pequeño de piedra del río. Lento pero muy firme.'],
    ['Gólem de Brasa', 'f', { lvl: 8, it: { ascua: 3 } }, { b: '#6b4a3a', d: '#3a2620', a: '#ff7a3d', g: '#ffb238' }, 'Grietas de magma. Su pisotón deja a los enemigos ardiendo.'],
    ['Gólem de Escarcha', 'h', { lvl: 8, it: { escarcha: 3 } }, { b: '#9fc8d8', d: '#4f7a8a', a: '#e6fbff', g: '#6fd6ff' }, 'Cubierto de hielo. Su pisotón frena a los enemigos.'],
    ['Coloso Volcánico', 'f', { lvl: 20, it: { rubi: 1, ascua: 2 } }, { b: '#4a2a24', d: '#24120e', a: '#ff5a2a', g: '#ffe14a' }, 'Un volcán con piernas. Golpes de fuego enormes.'],
    ['Gólem Tronador', 'r', { lvl: 20, it: { topacio: 1, chispa: 2 } }, { b: '#5a5a6a', d: '#2a2a3a', a: '#ffe14a', g: '#fff6a0' }, 'Hierro cargado de rayos que saltan de enemigo en enemigo.'],
    ['Titán Glaciar', 'h', { lvl: 20, it: { zafiro: 1, escarcha: 2 } }, { b: '#c8e8f4', d: '#6a98b0', a: '#ffffff', g: '#9fe8ff' }, 'Un muro de hielo antiguo. Congela todo a su alrededor.'],
    ['Centinela del Alba', 'l', { lvl: 20, it: { perla: 1, destello: 2 } }, { b: '#e6dcc0', d: '#9a8a62', a: '#fff1b8', g: '#ffe9a0' }, 'Piedra bendita. Cada golpe suyo te devuelve algo de vida.'],
  ],
  hada: [
    ['Chispilla', null, null, { b: '#ffd9ef', d: '#c87aa8', a: '#ffffff', g: '#fff1b8' }, 'Un hada diminuta y curiosa. Te cura de a poco.'],
    ['Hada del Rocío', 'v', { lvl: 8, it: { pluma: 3 } }, { b: '#c8f5c8', d: '#4a9a5a', a: '#7de38f', g: '#c8ffd0' }, 'Cura más seguido que las demás.'],
    ['Hada de Luz', 'l', { lvl: 8, it: { destello: 3 } }, { b: '#fff6c8', d: '#c8a84a', a: '#ffe14a', g: '#fff6c8' }, 'Además te cubre con un escudo que baja el daño.'],
    ['Sílfide del Céfiro', 'v', { lvl: 20, it: { esmeralda: 1, pluma: 2 } }, { b: '#a8f0d8', d: '#2a7a6a', a: '#7de3c8', g: '#d8fff0' }, 'Curación fuerte y ráfagas que empujan lejos a los enemigos.'],
    ['Hada de Tormenta', 'r', { lvl: 20, it: { topacio: 1, chispa: 2 } }, { b: '#d8d0ff', d: '#5a4a9a', a: '#ffe14a', g: '#fff6a0' }, 'Sus destellos saltan de un enemigo a otro.'],
    ['Dama Aurora', 'l', { lvl: 20, it: { perla: 1, destello: 2 } }, { b: '#fff0f8', d: '#d89ac8', a: '#ffd24a', g: '#fff9e0' }, 'La mejor curación y un escudo más largo.'],
    ['Hada de Escarcha', 'h', { lvl: 20, it: { zafiro: 1, escarcha: 2 } }, { b: '#d8f4ff', d: '#5a8ab0', a: '#9fe8ff', g: '#e6fbff' }, 'Escudo de hielo y fragmentos que frenan a los enemigos.'],
  ],
  diablillo: [
    ['Tizón', null, null, { b: '#7a3a8a', d: '#3a1a44', a: '#ffcf4a', g: '#d59cff' }, 'Un diablillo travieso que dispara bolas mágicas.'],
    ['Diablillo Ígneo', 'f', { lvl: 8, it: { ascua: 3 } }, { b: '#b8402a', d: '#5a1a12', a: '#ffb238', g: '#ff8a3d' }, 'Sus bolas de fuego dejan a los enemigos ardiendo.'],
    ['Diablillo Eléctrico', 'r', { lvl: 8, it: { chispa: 3 } }, { b: '#3a4a9a', d: '#1a2044', a: '#ffe14a', g: '#fff6a0' }, 'Dispara chispas que saltan a otro enemigo.'],
    ['Archidiablillo Infernal', 'f', { lvl: 20, it: { rubi: 1, ascua: 2 } }, { b: '#8a1a1a', d: '#3a0808', a: '#ffcf4a', g: '#ff5a2a' }, 'Dispara tres bolas de fuego a la vez.'],
    ['Bufón Prismático', 'x', { lvl: 20, it: { prisma: 1, destello: 1 } }, { b: '#5a3a7a', d: '#2a1a3a', a: '#ff8ad8', g: '#e8a0ff' }, 'Cada disparo es de un elemento distinto.'],
    ['Rey del Trueno', 'r', { lvl: 20, it: { topacio: 1, chispa: 2 } }, { b: '#2a2a5a', d: '#10102a', a: '#ffe14a', g: '#ffffff' }, 'Rayos dobles que saltan entre enemigos.'],
    ['Diablillo Vendaval', 'v', { lvl: 20, it: { esmeralda: 1, pluma: 2 } }, { b: '#2a7a5a', d: '#103a2a', a: '#c8ffd0', g: '#7de38f' }, 'Sus ráfagas atraviesan a varios enemigos.'],
  ],
  zorro: [
    ['Zorrito', null, null, { b: '#d98a4a', d: '#8a4a22', a: '#fff2e0', g: '#ffcf4a' }, 'Un zorro de niebla, rápido y juguetón.'],
    ['Zorro Fatuo', 'f', { lvl: 8, it: { ascua: 3 } }, { b: '#e86a2a', d: '#8a2a10', a: '#ffe0b0', g: '#ffb238' }, 'La punta de su cola es una llama. Sus mordiscos queman.'],
    ['Zorro del Viento', 'v', { lvl: 8, it: { pluma: 3 } }, { b: '#cfd8c0', d: '#6a7a5a', a: '#ffffff', g: '#7de38f' }, 'Más veloz y empuja lejos con cada mordisco.'],
    ['Zorro Solar', 'l', { lvl: 20, it: { perla: 1, destello: 2 } }, { b: '#f0c860', d: '#a8782a', a: '#fff8e0', g: '#fff1b8' }, 'Cada mordisco te devuelve algo de vida.'],
    ['Zorro Infernal', 'f', { lvl: 20, it: { rubi: 1, ascua: 2 } }, { b: '#3a1a1a', d: '#1a0808', a: '#ff5a2a', g: '#ffcf4a' }, 'Pelaje negro y tres colas de fuego.'],
    ['Zorro Huracán', 'v', { lvl: 20, it: { esmeralda: 1, pluma: 2 } }, { b: '#e8f0e0', d: '#5a8a6a', a: '#7de3c8', g: '#d8fff0' }, 'El más veloz de todos: muerde dos veces seguidas.'],
    ['Zorro Fantasma', 'h', { lvl: 20, it: { zafiro: 1, escarcha: 2 } }, { b: '#c8e0f8', d: '#5a7aa8', a: '#ffffff', g: '#9fe8ff' }, 'Medio transparente. Sus mordiscos congelan.'],
  ],
};
const MPARENT = [null, 0, 0, 1, 1, 2, 2], MKIDS = [[1, 2], [3, 4], [5, 6], [], [], [], []];
const MF = {};
for (const ty in MDEF) MDEF[ty].forEach(([n, el, req, pal, d], i) => { MF[ty + i] = { id: ty + i, type: ty, i, n, el, req, pal, d, tier: i === 0 ? 0 : i < 3 ? 1 : 2 }; });
const MBOSS = ['hada', 'diablillo', 'zorro']; // espíritu que aparece al vencer a cada uno de los tres primeros guardianes
const MELS = ['f', 'h', 'r', 'v', 'l'];
let MIN = null;
const mNeed = l => Math.floor(18 * Math.pow(l, 1.5));
const curMin = () => S && S.mq >= 0 && S.minions[S.mq] ? S.minions[S.mq] : null;
const mDmg = m => (5 + m.lvl * 1.8) * MT[MF[m.f].type].dmg * MMUL[MF[m.f].tier] * (1 + gearStat('mdmg') / 100);
const mShield = f => f.type === 'hada' && (f.el === 'l' || f.el === 'h' || f.tier === 2);
function giveMin(ty, quiet) {
  if (!S || S.minions.some(m => MF[m.f] && MF[m.f].type === ty)) return false;
  S.minions.push({ f: ty + '0', lvl: 1, xp: 0 }); S.mseen[ty + '0'] = 1; if (S.mq < 0) S.mq = S.minions.length - 1;
  if (!quiet) toast(MF[ty + '0'].n + ' se unió a ti. Míralo en Menú, Espíritus', 'evo'); return true;
}
function addMXP(a, m) {
  m = m || curMin(); if (!m || a <= 0 || m.lvl >= MLVLMAX) return;
  const before = mEvoReady(m).length; m.xp += a;
  while (m.lvl < MLVLMAX && m.xp >= mNeed(m.lvl)) { m.xp -= mNeed(m.lvl); m.lvl++; toast(MF[m.f].n + ' sube a Nv ' + m.lvl, 'lvl'); if (MIN && MIN.f === m.f) burst(MIN.x, MIN.y - 10, MF[m.f].pal.g, 14); }
  if (m.lvl >= MLVLMAX) m.xp = 0;
  if (mEvoReady(m).length > before) toast('¡' + MF[m.f].n + ' puede evolucionar! Menú, Espíritus', 'evo');
}
function mReq(m, cid) { const c = MF[cid], rows = [{ k: 'Nivel', need: c.req.lvl, have: m.lvl }]; for (const it in c.req.it) rows.push({ k: ITEMS[it].n, need: c.req.it[it], have: S.inv[it] || 0 }); rows.forEach(r => r.ok = r.have >= r.need); return rows; }
function mCanEvo(m, cid) { const f = MF[m.f], c = MF[cid]; return c && c.type === f.type && MPARENT[c.i] === f.i && mReq(m, cid).every(r => r.ok); }
function mEvoReady(m) { const f = MF[m.f]; return MKIDS[f.i].map(i => f.type + i).filter(c => mCanEvo(m, c)); }
function mEvolve(m, cid) {
  if (!mCanEvo(m, cid)) return false; const old = MF[m.f].n, c = MF[cid];
  for (const it in c.req.it) { S.inv[it] -= c.req.it[it]; if (S.inv[it] <= 0) delete S.inv[it]; }
  m.f = cid; S.mseen[cid] = 1; sfx('evo'); shake = .3;
  if (MIN && S.minions[S.mq] === m) { MIN.f = cid; for (let i = 0; i < 3; i++) burst(MIN.x, MIN.y - 10, c.pal.g, 24); }
  toast(old + ' evolucionó a ' + c.n, 'evo'); saveGame(); return true;
}
function mFeedXP(id) { const it = ITEMS[id]; if (!it || !it.mat) return 0; return Object.values(it.mat).reduce((a, b) => a + b, 0) * 14; }
function mFeed(m, id) {
  if (!m || !S.inv[id] || !mFeedXP(id)) return; if (m.lvl >= MLVLMAX) { toast(MF[m.f].n + ' ya está en el nivel máximo'); return; }
  const xp = mFeedXP(id); S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; sfx('mat'); addMXP(xp, m); toast(MF[m.f].n + ' recibe ' + ITEMS[id].n + ' (+' + xp + ' exp)');
}
// ---------- en el mundo ----------
function spawnMin() {
  const m = curMin(); if (!m) { MIN = null; return; }
  MIN = { isMin: true, f: m.f, x: P.x - 14, y: P.y + 3, face: 1, t: 0, cd: 1, sk: 4, heal: 3, atkT: 0, z: 0, stuck: 0, moving: false, fr: 0 };
  if (!MT[MF[m.f].type].fly && !boxFree(MIN.x, MIN.y, 3)) { MIN.x = P.x; MIN.y = P.y; }
}
function minTargets() { return boss && boss.hp > 0 ? enemies.concat([boss]) : enemies; }
function updMinion(dt) {
  P.shield = Math.max(0, (P.shield || 0) - dt);
  const m = curMin(); if (!m) { MIN = null; return; }
  if (!MIN || MIN.f !== m.f) spawnMin();
  const M = MIN, f = MF[m.f], ty = MT[f.type];
  M.t += dt; M.cd -= dt; M.sk -= dt; M.heal -= dt; M.atkT -= dt;
  const dP = dist(M.x, M.y, P.x, P.y);
  if (dP > 220 || (M.y >= WH * 16) !== (P.y >= WH * 16)) { M.x = P.x - 12; M.y = P.y + 2; if (!ty.fly && !boxFree(M.x, M.y, 3)) M.x = P.x; burst(M.x, M.y - 8, f.pal.g, 8); }
  if (P.dead) { M.moving = false; return; }
  let tg = null, bd = 1e9;
  for (const e of minTargets()) { if (e.hp <= 0 || e.dead) continue; if (dist(e.x, e.y, P.x, P.y) > 150) continue; const d2 = dist(e.x, e.y, M.x, M.y); if (d2 < bd) { bd = d2; tg = e; } }
  const fx = P.x - Math.cos(P.ang) * 16, fy = P.y - Math.sin(P.ang) * 10 + 2;
  let gx = fx, gy = fy, near = 10;
  if (tg && ty.melee) { gx = tg.x - Math.sign(tg.x - M.x || 1) * (tg.r + 5); gy = tg.y + 1; near = 2; }
  const dx = gx - M.x, dy = gy - M.y, d = Math.hypot(dx, dy); let vx = 0, vy = 0;
  if (d > near) { const s = Math.min(ty.spd * (f.type === 'zorro' && f.el === 'v' ? 1.25 : 1) * (dP > 70 && !tg ? 1.7 : 1), d / Math.max(dt, .001)); vx = dx / d * s; vy = dy / d * s; }
  if (ty.fly) { M.x += vx * dt; M.y += vy * dt; M.z = (f.type === 'hada' ? 8 : 5) + Math.sin(M.t * 5) * 2; }
  else { const ox = M.x, oy = M.y; moveE(M, vx * dt, vy * dt, 3); if (Math.abs(vx) + Math.abs(vy) > 20 && Math.hypot(M.x - ox, M.y - oy) < .3) { M.stuck += dt; if (M.stuck > .9) { M.x = P.x; M.y = P.y; M.stuck = 0; } } else M.stuck = 0; }
  M.moving = Math.abs(vx) + Math.abs(vy) > 6; if (M.moving) M.fr = (M.t * 10 | 0) % 4; else M.fr = 0;
  if (Math.abs(vx) > 3) M.face = vx < 0 ? -1 : 1; else if (tg) M.face = tg.x < M.x ? -1 : 1;
  const dmg = mDmg(m);
  if (tg && M.cd <= 0) {
    const sy = M.y - (M.z || 0) - 8, ang = Math.atan2(tg.y - tg.r * .8 - (tg.z || 0) - sy, tg.x - M.x);
    if (ty.melee) {
      if (bd < tg.r + 11) {
        M.cd = ty.cd; M.atkT = .2; sfx(f.type === 'golem' ? 'heavy' : 'swing');
        minionHit(tg, dmg, f.el, ang, ty.kb * (f.el === 'v' ? 2 : 1), f.type === 'zorro' && rnd() < .22);
        if (f.id === 'zorro5' && tg.hp > 0) minionHit(tg, dmg * .6, f.el, ang, 20, false);
      }
    } else if (bd < ty.range) {
      M.cd = ty.cd; M.atkT = .2; sfx('magic');
      const n = f.id === 'diablillo3' ? 3 : f.id === 'diablillo5' ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const a = ang + (n > 1 ? (i / (n - 1) - .5) * .5 : 0), el = f.el === 'x' ? pick(MELS) : f.el, col = el ? ELC[el] : f.pal.g;
        projs.push({ x: M.x + Math.cos(a) * 6, y: sy + Math.sin(a) * 6, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: f.type === 'hada' ? 2 : 3 + (f.tier >> 1), life: .9, owner: 'p', col, mi: true, dmg: dmg * (n > 1 ? .75 : 1), el, kb: ty.kb * (el === 'v' ? 2.5 : 1), pierce: f.id === 'diablillo6' });
      }
    }
  }
  if (f.type === 'golem' && M.sk <= 0 && tg && bd < 46) {
    M.sk = 9 - f.tier * 1.5; M.atkT = .35; shake = Math.max(shake, .15); sfx('boom');
    burst(M.x, M.y, f.el ? ELC[f.el] : '#d9c9a8', 22, 90);
    for (const e of minTargets()) if (e.hp > 0 && dist(e.x, e.y, M.x, M.y) < 46 + f.tier * 8) { minionHit(e, dmg * 1.3, f.el, Math.atan2(e.y - M.y, e.x - M.x), 140, false); e.tUntil = T + (e.boss ? 2 : 4); e.tBy = M; }
  }
  if (f.type === 'hada') {
    if (M.heal <= 0 && S.hp < maxHp() * .92) {
      const h = Math.round(maxHp() * (.08 + .03 * f.tier) + m.lvl * .5 + (f.id === 'hada5' ? maxHp() * .04 : 0));
      S.hp = Math.min(maxHp(), S.hp + h); M.heal = Math.max(3.5, 7 - f.tier * 1.2 - (f.el === 'v' ? 1.5 : 0)); burst(P.x, P.y - 8, '#7de38f', 12); num(P.x, P.y - 22, '+' + h, '#7de38f'); sfx('heal');
    }
    if (mShield(f) && M.sk <= 0 && (tg || S.hp < maxHp() * .6)) { P.shield = 4 + f.tier * 1.5 + (f.id === 'hada5' ? 2 : 0); M.sk = 14; burst(P.x, P.y - 8, f.pal.g, 14); }
  }
  if (!PERF.eco && f.tier >= 1 && rnd() < dt * (f.tier * 4)) parts.push({ x: M.x + (rnd() - .5) * 8, y: M.y - (M.z || 0) - 6 - rnd() * 8, vx: 0, vy: -14, life: .5, max: .5, col: f.pal.g, sz: 1, g: 0 });
}
function minionHit(e, base, el, ang, kb, crit) {
  if (e.hp <= 0 || e.dead || e.invul > 0) return;
  let d = base; if (el) { const a = e.aff[el] ?? .5; d *= a >= 2 ? 1.6 : a <= .25 ? .55 : 1; }
  d *= .9 + rnd() * .2; if (crit) d *= 1.7; d = Math.max(1, Math.round(d)); kb = (kb || 30) / (e.boss ? 7 : 1);
  const kx = Math.cos(ang) * kb, ky = Math.sin(ang) * kb;
  e.hp -= d; e.hurt = .14; e.kx += kx; e.ky += ky;
  num(e.x, e.y - e.r * 2 - 6 - (e.z || 0), String(d) + (crit ? '!' : ''), crit ? '#ffe14a' : el ? ELC[el] : '#e8d8ff'); burst(e.x, e.y - e.r - (e.z || 0), el ? ELC[el] : '#e8d8ff', 5, 45); sfx('hit');
  const bu = el === 'f' ? Math.round(d * .1 * 10) / 10 : 0, sl = el === 'h' ? 1 : 0;
  if (bu) { e.burn = 2; e.burnD = bu; e.burnT = .5; } if (sl) e.slow = 1.6;
  if (el === 'l') S.hp = Math.min(maxHp(), S.hp + Math.max(1, Math.round(d * .04)));
  if (CO.on && CO.role === 'guest') coopSend({ t: 'hit', id: e.id, b: e.boss ? 1 : 0, d, kx: Math.round(kx), ky: Math.round(ky), bu, sl });
  if (el === 'r') { let o = null, bd = 60; for (const x of enemies) if (x !== e && x.hp > 0) { const dd = dist(x.x, x.y, e.x, e.y); if (dd < bd) { bd = dd; o = x; } } if (o) { zap(e, o); minionHit(o, base * .5, null, ang, 10, false); } }
  addMXP(1);
  if (e.hp <= 0 && !(CO.on && CO.role === 'guest')) killEnemy(e);
}
// ---------- dibujo ----------
function drawMinion(fid, x, y, face, t, atk, z, fr) {
  const f = MF[fid]; if (!f) return; const p = f.pal, tr = f.tier; x = Math.round(x); y = Math.round(y); z = Math.round(z || 0); fr = fr || 0;
  const Rf = (dx, dy, w, h, c) => R(face > 0 ? x + dx : x - dx - w, y + dy, w, h, c);
  const sc = [1, 1.12, 1.3][tr];
  if (sc !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); }
  const bob = Math.round(Math.sin(t * 6)), hi = shade(p.b, .25), lo = shade(p.b, -.25);
  if (f.type === 'golem') {
    const l1 = fr === 1 ? -1 : 0, l2 = fr === 3 ? -1 : 0, ar = atk ? -4 : 0;
    Rf(-5, -4 + l1, 4, 4, p.d); Rf(1, -4 + l2, 4, 4, p.d);
    Rf(-7, -14 + bob, 14, 11, p.b); Rf(-7, -14 + bob, 14, 2, hi); Rf(-7, -5 + bob, 14, 2, lo);
    Rf(-10, -12 + bob, 3, 8, p.d); Rf(7, -12 + bob + ar, 3, 8, p.d); Rf(7, -5 + bob + ar, 4, 3, p.a);
    Rf(-4, -19 + bob, 8, 6, p.b); Rf(-4, -19 + bob, 8, 1, hi); Rf(0, -17 + bob, 2, 2, p.g); Rf(3, -17 + bob, 1, 2, p.g);
    if (tr >= 1) { Rf(-5, -12 + bob, 2, 5, p.a); Rf(1, -9 + bob, 4, 1, p.a); Rf(2, -10 + bob, 1, 3, p.a); Rf(-10, -15 + bob, 3, 3, p.a); Rf(7, -15 + bob + ar, 3, 3, p.a); }
    if (tr >= 2) { Rf(-4, -22 + bob, 2, 3, p.a); Rf(-1, -23 + bob, 2, 4, p.g); Rf(2, -22 + bob, 2, 3, p.a); Rf(-2, -11 + bob, 4, 4, p.g); Rf(-1, -10 + bob, 2, 2, '#ffffff'); }
  } else if (f.type === 'hada') {
    const cy = y - 9 - z, fl = Math.round(Math.abs(Math.sin(t * 16)) * 2), ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * .7; const wc = tr ? p.a : '#e8f4ff';
    pell(x - 4, cy - 3, 3 + (tr ? 1 : 0), 2 + fl, wc); pell(x + 4, cy - 3, 3 + (tr ? 1 : 0), 2 + fl, wc);
    if (tr >= 2) { pell(x - 4, cy + 1, 2, 1 + fl, p.g); pell(x + 4, cy + 1, 2, 1 + fl, p.g); }
    ctx.globalAlpha = ga;
    pell(x, cy + 1, 2, 3, p.b); R(x - 2, cy + 3, 5, 1, p.d);
    pell(x, cy - 4, 2, 2, '#ffe4d0'); Rf(-2, cy - y - 7, 5, 2, p.d); Rf(1, cy - y - 4, 1, 1, '#3a2a3a');
    if (tr >= 1) { Rf(2, cy - y, 1, 4, p.a); R(face > 0 ? x + 3 : x - 4, cy - 1, 1, 1, '#ffffff'); }
    if (tr >= 2) { R(x - 3, cy - 9, 7, 1, p.g); R(x - 2, cy - 10, 1, 1, p.g); R(x + 2, cy - 10, 1, 1, p.g); R(x, cy - 11, 1, 1, '#ffffff'); }
  } else if (f.type === 'diablillo') {
    const cy = y - 7 - z, fl = Math.round(Math.sin(t * 12) * 1.5), ar = atk ? 1 : 0;
    Rf(-8, cy - y - 4 + fl, 3, 3, p.d); Rf(-9, cy - y - 5 + fl, 2, 2, p.d); Rf(-6, cy - y + 3, 3, 1, p.d); Rf(-8, cy - y + 2, 2, 2, p.a);
    pell(x, cy, 4, 4, p.b); pell(x + face, cy + 1, 2, 2, hi);
    Rf(-3, cy - y - 6, 1, 2, '#f0e6d0'); Rf(2, cy - y - 6, 1, 2, '#f0e6d0');
    Rf(0, cy - y - 2, 1, 1, p.g); Rf(2, cy - y - 2, 1, 1, p.g); Rf(1, cy - y + 1, 2, 1, p.d);
    Rf(3 + ar, cy - y, 2, 2, p.a);
    if (tr >= 1) { Rf(-1, cy - y - 8 + ((t * 8 | 0) % 2), 3, 2, p.a); Rf(0, cy - y - 9, 1, 1, p.g); Rf(-10, cy - y - 6 + fl, 2, 2, p.d); }
    if (tr >= 2) { Rf(-4, cy - y - 8, 1, 3, '#f0e6d0'); Rf(3, cy - y - 8, 1, 3, '#f0e6d0'); Rf(-5, cy - y - 9, 1, 1, '#f0e6d0'); Rf(4, cy - y - 9, 1, 1, '#f0e6d0'); Rf(-5, cy - y + 1, 3, 4, p.d); Rf(-2, cy - y - 11, 5, 1, p.g); }
  } else {
    const sw = Math.round(Math.sin(t * 7)), lg = fr % 2, ar = atk ? 2 : 0;
    Rf(-5 + ar, -4 + lg, 1, 3, p.d); Rf(-3 + ar, -4 - lg, 1, 3, p.d); Rf(2 + ar, -4 - lg, 1, 3, p.d); Rf(4 + ar, -4 + lg, 1, 3, p.d);
    const tails = tr === 0 ? 1 : tr === 1 ? 2 : 3;
    for (let k = 0; k < tails; k++) { const ty2 = -9 + sw + k * 2 - (tails - 1); Rf(-10 + ar, ty2, 5, 3, p.b); Rf(-12 + ar, ty2 - 1, 3, 3, tr ? p.g : p.a); }
    Rf(-5 + ar, -8, 10, 4, p.b); Rf(-5 + ar, -8, 10, 1, hi); Rf(-3 + ar, -5, 7, 1, p.a);
    Rf(4 + ar, -11, 5, 4, p.b); Rf(8 + ar, -9, 2, 2, p.a); Rf(4 + ar, -13, 1, 2, p.b); Rf(7 + ar, -13, 1, 2, p.b); Rf(6 + ar, -10, 1, 1, '#1a1410'); Rf(9 + ar, -9, 1, 1, '#1a1410');
    if (tr >= 1) { Rf(4 + ar, -13, 1, 1, p.g); Rf(7 + ar, -13, 1, 1, p.g); }
    if (tr >= 2) { Rf(2 + ar, -10, 2, 4, p.a); Rf(-1 + ar, -9, 2, 1, p.g); }
  }
  if (sc !== 1) ctx.restore();
}
function drawMinionEnt(e) {
  const f = MF[e.f]; if (!f) return; const ty = MT[f.type];
  pell(e.x, e.y, f.type === 'golem' ? 7 : 4, 1, 'rgba(0,0,0,.28)');
  const fn = () => drawMinion(e.f, e.x, e.y, e.face, e.t || T, e.atkT > 0, e.z || 0, e.fr || 0);
  const ghost = e.f === 'zorro6', ga = ctx.globalAlpha; if (ghost) ctx.globalAlpha = .7;
  if (PERF.eco) { NOSH = true; fn(); NOSH = false; } else outlined(e.x, e.y, ty.size + (f.tier >= 2 ? 16 : 0), fn);
  ctx.globalAlpha = ga;
  if (ty.fly || f.tier >= 2) LIGHTS.push([e.x, e.y - 10 - (e.z || 0), 20 + f.tier * 6]);
}
const MURLC = {};
function mURL(fid) {
  if (MURLC[fid] === undefined) { try { const c = mk(32, 32), old = ctx; ctx = c.getContext('2d'); try { drawMinion(fid, 16, 30, 1, .3, false, 0, 0); } finally { ctx = old; } MURLC[fid] = c.toDataURL(); } catch (e) { MURLC[fid] = ''; } }
  return MURLC[fid];
}
// ---------- menú ----------
let mSel = 0, mNode = null;
function mElName(el) { return el === 'x' ? 'Todos (cambia en cada disparo)' : el ? ELN[el] : 'Sin elemento'; }
function tabEsp() {
  if (!S.minions.length) return `<h2>Espíritus</h2><p>Aún no tienes espíritus aliados.</p><p class="mut">Habla con la Anciana Merel en Alba: tiene un cristal de pacto para ti. Los guardianes de las tres primeras mazmorras también liberan un espíritu al ser vencidos.</p>`;
  mSel = clamp(mSel, 0, S.minions.length - 1); const m = S.minions[mSel], f = MF[m.f], ty = MT[f.type];
  if (!mNode || !MF[mNode] || MF[mNode].type !== f.type) mNode = m.f;
  const card = (x, i) => { const g = MF[x.f]; return `<div class="card${i === S.mq ? ' eq' : ''}${i === mSel ? ' sel' : ''}" data-a="msel:${i}" style="cursor:pointer"><div class="wname"><img class="wico big" src="${mURL(x.f)}" alt="">${esc(g.n)}</div><div class="mut">${MT[g.type].n} · ${MT[g.type].role} · ${MTIER[g.tier]} · ${mElName(g.el)}</div>
    <div class="stat"><span>Nivel ${x.lvl}</span><div class="bar"><i style="width:${x.lvl >= MLVLMAX ? 100 : x.xp / mNeed(x.lvl) * 100}%;background:#d59cff"></i></div><span>${Math.round(mDmg(x))}</span></div>
    <div class="btns">${i === S.mq ? '<button class="btn sec" disabled>Te acompaña</button>' : `<button class="btn" data-a="mlead:${i}">Llevar</button>`}</div></div>`; };
  const mats = Object.keys(S.inv).filter(k => mFeedXP(k));
  let tree = '';
  const node = i => { const id = f.type + i, g = MF[id], seen = S.mseen[id]; let cls = 'mnode'; if (id === m.f) cls += ' cur'; else if (MPARENT[i] === f.i) cls += mCanEvo(m, id) ? ' ok' : ' next'; if (seen) cls += ' seen'; if (mNode === id) cls += ' pick';
    return `<button class="${cls}" data-a="mnode:${id}"><img src="${mURL(id)}" alt=""><b>${esc(g.n)}</b><span>${g.req ? 'Nv ' + g.req.lvl + ' · ' + mElName(g.el) : 'Forma inicial'}</span></button>`; };
  tree = `<div class="mtree"><div class="mcol">${node(0)}</div><div class="mcol">${node(1)}${node(2)}</div><div class="mcol">${node(3)}${node(4)}${node(5)}${node(6)}</div></div>`;
  const g = MF[mNode];
  let det = `<div class="card detail"><div class="wname"><img class="wico big" src="${mURL(g.id)}" alt="">${esc(g.n)}</div><div class="mut">${MTIER[g.tier]} · ${mElName(g.el)} · daño ×${MMUL[g.tier]}</div><p>${esc(g.d)}</p>`;
  if (g.req && MPARENT[g.i] === f.i && g.id !== m.f) {
    const rows = mReq(m, g.id); det += `<ul class="req">${rows.map(r => `<li class="${r.ok ? 'y' : 'n'}">${r.ok ? '✓' : '✗'} ${esc(r.k)} ${r.need} (tienes ${r.have})</li>`).join('')}</ul>`;
    if (mCanEvo(m, g.id)) det += `<button class="btn" data-a="mevo:${g.id}">Evolucionar ahora</button>`;
  } else if (g.req && g.id !== m.f) det += `<ul class="req"><li>Nivel ${g.req.lvl}</li>${Object.entries(g.req.it).map(([k, v]) => `<li>${esc(ITEMS[k].n)} ×${v}</li>`).join('')}</ul><p class="mut">Viene de ${esc(MF[f.type + MPARENT[g.i]].n)}.</p>`;
  else if (g.id === m.f) det += `<p class="mut">Es la forma actual de tu espíritu.</p>`;
  det += '</div>';
  return `<h2>Espíritus</h2><p class="mut">Te acompaña uno a la vez. Ganan experiencia peleando y con los materiales que les das. Al llegar al nivel pedido evolucionan con materiales a una forma nueva, más fuerte y con elemento. No pierden su nivel al evolucionar.</p>
  <div class="grid">${S.minions.map(card).join('')}</div>
  <h3>${esc(f.n)} · ${ty.role}</h3><p class="mut">${esc(ty.d)}</p>
  <h3>Potenciar a ${esc(f.n)}</h3>${mats.length ? `<div class="mats">${mats.map(k => `<div class="mat"><span><span class="dot" style="background:${matCol(ITEMS[k].mat)}"></span>${esc(ITEMS[k].n)} ×${S.inv[k]}<br><span class="mut">+${mFeedXP(k)} exp</span></span><button class="btn" data-a="mfeed:${k}" ${m.lvl >= MLVLMAX ? 'disabled' : ''}>Dar</button></div>`).join('')}</div>` : '<p class="mut">No tienes materiales para darle.</p>'}
  <h3>Árbol de ${esc(ty.n.toLowerCase())}</h3><div class="treewrap" style="max-height:none">${tree}</div>${det}`;
}
function espAct(k, v) {
  if (k === 'msel') { mSel = +v; mNode = null; }
  else if (k === 'mlead') { S.mq = +v; mSel = +v; mNode = null; MIN = null; toast(MF[S.minions[S.mq].f].n + ' te acompaña'); }
  else if (k === 'mfeed') mFeed(S.minions[mSel], v);
  else if (k === 'mnode') mNode = v;
  else if (k === 'mevo') { if (mEvolve(S.minions[mSel], v)) mNode = v; }
}
