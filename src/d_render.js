// ================= render =================
const FRT = new Uint8Array(16); [2, 3, 5, 7, 14, 15].forEach(g => FRT[g] = 1);
const fkey = n => (n === 0 || n === 1) ? 0 : n === 6 ? 6 : n === 10 ? 10 : -1;
let darkC = null, dctx = null;
function snapCam() { cam.x = P.x - view.w / 2; cam.y = P.y - 8 - view.h / 2; clampCam(); }
function clampCam() { cam.x = clamp(cam.x, 0, MW * 16 - view.w); const dn = started && P.y >= WH * 16; cam.y = clamp(cam.y, dn ? WH * 16 : 0, (dn ? MH : WH) * 16 - view.h); }
const CHX = Math.ceil(MW / 16), CHY = Math.ceil(MH / 16), CHUNKS = new Map();
function getChunk(a, b) {
  const key = b * 64 + a; let ch = CHUNKS.get(key);
  if (ch) { CHUNKS.delete(key); CHUNKS.set(key, ch); return ch; }
  ch = buildChunk(a, b); CHUNKS.set(key, ch); if (CHUNKS.size > 30) CHUNKS.delete(CHUNKS.keys().next().value); return ch;
}
function dropDunChunks() { for (const k of [...CHUNKS.keys()]) if ((k >> 6) * 16 + 15 >= WH) CHUNKS.delete(k); }
function buildChunk(a, b) {
  const c = mk(256, 256), anim = [], torch = [], m = ctx; ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.setTransform(1, 0, 0, 1, -a * 256, -b * 256);
  try {
  for (let ty = b * 16; ty < Math.min(MH, b * 16 + 16); ty++) for (let tx = a * 16; tx < Math.min(MW, a * 16 + 16); tx++) {
    const i = idx(tx, ty), g = G[i], arr = TILE[g];
    const c = (g === 4 || g === 12) ? arr[0] : arr[(hash2(tx, ty, 9) * arr.length) | 0]; if (g === 4 || g === 12) anim.push([tx, ty, g]);
    const X = tx * 16, Y = ty * 16; ctx.drawImage(c, X, Y);
    if (FRT[g]) {
      if (ty > 0) { const k = fkey(G[i - MW]); if (k >= 0) ctx.drawImage(FR[k][0], X, Y); }
      if (ty < MH - 1) { const k = fkey(G[i + MW]); if (k >= 0) ctx.drawImage(FR[k][1], X, Y); }
      if (tx > 0) { const k = fkey(G[i - 1]); if (k >= 0) ctx.drawImage(FR[k][2], X, Y); }
      if (tx < MW - 1) { const k = fkey(G[i + 1]); if (k >= 0) ctx.drawImage(FR[k][3], X, Y); }
    }
    if (g === 4 && ty > 0 && G[i - MW] !== 4 && G[i - MW] !== 13) { R(X, Y, 16, 3, 'rgba(20,40,30,.35)'); R(X, Y + 3, 16, 1, 'rgba(180,230,255,.5)'); }
    if (g === 12 && ty > 0 && G[i - MW] !== 12) R(X, Y, 16, 2, '#7a2a10');
    if (g === 18 && ty < MH - 1 && G[i + MW] !== 18) { R(X, Y + 7, 16, 9, '#6e6355'); R(X, Y + 7, 16, 1, '#a89a86'); R(X + 2 + (tx % 3) * 4, Y + 9, 1, 5, '#5a5045'); R(X + 9, Y + 11, 4, 1, '#5a5045'); R(X, Y + 15, 16, 1, 'rgba(0,0,0,.25)'); }
    if (g === 17 && ty < MH - 1 && G[i + MW] !== 17) { R(X, Y + 6, 16, 10, '#4a3f38'); for (let by = Y + 6; by < Y + 16; by += 4) { R(X, by, 16, 1, '#2e2622'); R(X + ((by >> 2) % 2 ? 4 : 11), by, 1, 4, '#2e2622'); } R(X, Y + 6, 16, 1, '#655649'); if (hash2(tx, ty, 77) < .18) { R(X + 7, Y + 8, 2, 5, '#5a3a22'); torch.push([tx, ty]); } }
    if (g === 9 && ty < MH - 1 && G[i + MW] !== 9) { R(X, Y + 9, 16, 7, '#221c27'); R(X, Y + 9, 16, 1, '#2c2433'); R(X + 3, Y + 11, 1, 3, '#2c2433'); R(X + 11, Y + 12, 1, 2, '#2c2433'); }
    const o = O[i]; if (ODECO[o]) { const a = OSPR[o], s = a[(hash2(tx, ty, 13) * a.length) | 0]; ctx.drawImage(s.c, X + s.dx, Y + s.dy); }
  }
  } finally { ctx = m; }
  return { c, anim, torch };
}
function render() {
  const vw = view.w, vh = view.h;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0f1a14'; ctx.fillRect(0, 0, vw, vh);
  let sx = 0, sy = 0; if (shake > 0) { sx = (rnd() - .5) * 6 * Math.min(1, shake * 4); sy = (rnd() - .5) * 6 * Math.min(1, shake * 4); }
  const cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sy);
  ctx.setTransform(1, 0, 0, 1, -cx, -cy);
  LIGHTS.length = 0;
  const tx0 = Math.max(0, Math.floor(cx / 16) - 1), ty0 = Math.max(0, Math.floor(cy / 16) - 1), tx1 = Math.min(MW - 1, Math.ceil((cx + vw) / 16) + 1), ty1 = Math.min(MH - 1, Math.ceil((cy + vh) / 16) + 3);
  const af = Math.floor(T * 2.5) % 3;
  const C0x = Math.max(0, Math.floor(cx / 256)), C1x = Math.min(CHX - 1, Math.floor((cx + vw) / 256)), C0y = Math.max(0, Math.floor(cy / 256)), C1y = Math.min(CHY - 1, Math.floor((cy + vh + 32) / 256));
  for (let b = C0y; b <= C1y; b++) for (let a = C0x; a <= C1x; a++) {
    const ch = getChunk(a, b); ctx.drawImage(ch.c, a * 256, b * 256);
    for (const [tx, ty, g] of ch.anim) {
      if (tx < tx0 || tx > tx1 || ty < ty0 || ty > ty1) continue; const X = tx * 16, Y = ty * 16, i = idx(tx, ty);
      ctx.drawImage(TILE[g][(af + ((tx + ty) & 1)) % 3], X, Y);
      if (g === 4 && ty > 0 && G[i - MW] !== 4 && G[i - MW] !== 13) { R(X, Y, 16, 3, 'rgba(20,40,30,.35)'); R(X, Y + 3, 16, 1, 'rgba(180,230,255,.5)'); }
      if (g === 12 && ty > 0 && G[i - MW] !== 12) R(X, Y, 16, 2, '#7a2a10');
    }
    for (const [tx, ty] of ch.torch) { if (tx < tx0 || tx > tx1 || ty < ty0 || ty > ty1) continue; const X = tx * 16, Y = ty * 16; const fh = 3 + Math.round(Math.sin(T * 14 + tx) * 1.2); R(X + 7, Y + 8 - fh, 2, fh, '#ffb238'); R(X + 7, Y + 8 - fh, 1, 1, '#ffe27a'); LIGHTS.push([X + 8, Y + 6, 46]); }
  }
  // botín
  for (const d of drops) {
    const x = Math.round(d.x), y = Math.round(d.y), z = Math.round(d.z), bob = Math.round(Math.sin(d.t * 5) * 1);
    pell(x, y, 3, 1, 'rgba(0,0,0,.3)');
    if (d.kind === 'key') { const yy = y - 9 - z + bob; R(x - 3, yy, 4, 4, '#ffcf4a'); R(x - 2, yy + 1, 2, 2, '#1a1410'); R(x + 1, yy + 1, 5, 2, '#ffcf4a'); R(x + 4, yy + 3, 1, 2, '#ffcf4a'); LIGHTS.push([x, yy, 22]); }
    else if (d.kind === 'gold') { R(x - 2, y - 5 - z + bob, 4, 4, '#d9a13a'); R(x - 1, y - 5 - z + bob, 2, 1, '#fff2a0'); R(x - 2, y - 2 - z + bob, 4, 1, '#a8741f'); }
    else { const it = ITEMS[d.id], col = it.mat ? matCol(it.mat) : '#ff8a7a'; R(x - 3, y - 7 - z + bob, 6, 6, '#1a1410'); R(x - 2, y - 6 - z + bob, 4, 4, col); R(x - 2, y - 6 - z + bob, 1, 1, '#fff'); if ((T * 4 | 0) % 2) R(x + 2, y - 8 - z + bob, 1, 1, '#fff'); }
  }
  if (MARKS.length) drawMarks();
  // entidades y objetos ordenados por profundidad
  const ents = npcs.slice(); for (const e of enemies) ents.push(e); if (boss) ents.push(boss); if (started) ents.push(P); if (started && CO.on && CO.R) ents.push(CO.R); if (started && MIN) ents.push(MIN); if (started && CO.on && CO.RM) ents.push(CO.RM);
  ents.sort((a, b) => a.y - b.y);
  let k = 0;
  for (let ty = ty0; ty <= ty1; ty++) {
    const base = ty * 16 + 13;
    while (k < ents.length && ents[k].y < base) { const e = ents[k++]; if (e.x > cx - 90 && e.x < cx + vw + 90 && e.y > cy - 40 && e.y < cy + vh + 140) drawEnt(e); }
    for (let tx = tx0; tx <= tx1; tx++) { const o = O[idx(tx, ty)]; if (o && !ODECO[o] && o !== 9) drawObj(o, tx, ty); }
  }
  while (k < ents.length) { const e = ents[k++]; if (e.x > cx - 90 && e.x < cx + vw + 90 && e.y > cy - 40 && e.y < cy + vh + 140) drawEnt(e); }
  // proyectiles
  if (CO.on && CO.R && CO.R.pr) for (const [x, y, col, r] of CO.R.pr) { ctx.globalAlpha = .35; pell(x, y, r + 2, r + 2, col); ctx.globalAlpha = 1; pell(x, y, r, r, col); LIGHTS.push([x, y, 20]); }
  for (const p of projs) { if (p.arrow) { const a = Math.atan2(p.vy, p.vx), ca = Math.cos(a), sa = Math.sin(a); for (let k = 0; k < 7; k++) R(p.x - ca * k, p.y - sa * k, 1, 1, k === 0 ? '#ffffff' : k > 4 ? p.col : '#c8b48a'); LIGHTS.push([p.x, p.y, 12]); continue; } ctx.globalAlpha = .35; pell(p.x, p.y, p.r + 2, p.r + 2, p.col); ctx.globalAlpha = 1; pell(p.x, p.y, p.r, p.r, p.col); R(p.x - 1, p.y - 1, 2, 2, '#ffffff'); LIGHTS.push([p.x, p.y, 20]); }
  for (const p of parts) { ctx.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1); R(p.x, p.y, p.sz, p.sz, p.col); }
  ctx.globalAlpha = 1;
  drawFx(); drawClouds(cx, cy);
  for (const n of nums) { ctx.globalAlpha = clamp(n.life * 2, 0, 1); if (n.big) { const s = n.big * (1 + Math.max(0, n.life - .8) * 2.5); ctx.save(); ctx.translate(Math.round(n.x), Math.round(n.y)); ctx.scale(s, s); drawTxt(n.txt, 0, 0, n.col); ctx.restore(); } else drawTxt(n.txt, n.x, n.y, n.col); }
  ctx.globalAlpha = 1;
  // indicador de interacción
  if (P.near && !paused) { const n = P.near; let x, y; if (n.k === 'npc') { x = n.ref.x; y = n.ref.y - 24; } else if (n.k === 'chest') { x = n.ref.x * 16 + 8; y = n.ref.y * 16 - 4; } else if (n.k === 'dun') { x = n.ref.x * 16 + 8; y = n.ref.y * 16 - 22; } else if (n.k === 'down' || n.k === 'up') { x = P.x; y = P.y - 28; } else if (n.px) { x = n.px; y = n.py; } else { x = CX * 16 + 8; y = CY * 16 - 8; } const b = Math.round(Math.sin(T * 6)); R(x - 3, y - 7 + b, 7, 9, '#1a1410'); R(x - 2, y - 6 + b, 5, 7, '#ffcf4a'); R(x, y - 5 + b, 1, 3, '#1a1410'); R(x, y - 1 + b, 1, 1, '#1a1410'); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawAmbient();
  drawLight(cx, cy); drawWeather(); drawGrade(); drawFlash(); drawScene();
}
function drawEnt(e) {
  if (e === P || (CO.R && e === CO.R)) { drawPlayer(e); return; }
  if (e.isMin) { drawMinionEnt(e); return; }
  if (e.npc) { pell(e.x, e.y, 4, 1, 'rgba(0,0,0,.28)'); if (PERF.eco) hum(e.x, e.y, e.dir, e.fr, e.pal, false, { noShadow: 1 }); else outlined(e.x, e.y, 40, () => hum(e.x, e.y, e.dir, e.fr, e.pal, false)); questMark(e); return; }
  if (e.boss) { if (e.phase >= 2) { ctx.globalAlpha = .18 + Math.sin(T * 6) * .07 + (e.st === 'phase' ? .25 : 0); pell(e.x, e.y - e.r - (e.z || 0), e.r + 6 + e.phase * 3, e.r + 4 + e.phase * 2, e.phase >= 3 ? '#ff3a2a' : e.b.col); ctx.globalAlpha = 1; } pell(e.x, e.y, e.r, 3, 'rgba(0,0,0,.32)'); outlined(e.x, e.y, 128, () => { if (e.b.hue) ctx.filter = 'hue-rotate(' + e.b.hue + 'deg) saturate(1.3)'; drawBoss(e); ctx.filter = 'none'; }, e.st === 'charge' && e.wt > 0 && (T * 12 | 0) % 2 ? .7 : 1); return; }
  const sz = e.elite || e.k === 'yeti' || e.k === 'golem' || e.k === 'armadura' ? 64 : 44;
  pell(e.x, e.y, Math.max(3, e.r - 1), 1, 'rgba(0,0,0,.28)');
  if (e.elite) { ctx.globalAlpha = .25 + Math.sin(T * 5) * .1; pell(e.x, e.y - e.r, e.r + 6, e.r + 4, '#ff4a3a'); ctx.globalAlpha = 1; }
  const sq = !PERF.eco && e.hurt > 0; if (sq) { const k = e.hurt / .14; ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.scale(1 + .14 * k, 1 - .14 * k); ctx.translate(-Math.round(e.x), -Math.round(e.y)); }
  if (PERF.eco && !e.elite) { const ga = ctx.globalAlpha; if (e.slow > 0 && (T * 6 | 0) % 2) ctx.globalAlpha = .6; NOSH = true; drawEnemy(e); NOSH = false; ctx.globalAlpha = ga; } else outlined(e.x, e.y, sz, () => { if (e.elite) { ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); ctx.scale(1.35, 1.35); ctx.translate(-Math.round(e.x), -Math.round(e.y)); drawEnemy(e); ctx.restore(); } else drawEnemy(e); }, e.slow > 0 && (T * 6 | 0) % 2 ? .6 : 1);
  if (sq) ctx.restore();
  const top = Math.round(e.y - e.r * (e.elite ? 2.7 : 2) - 4 - (e.z || 0));
  if (e.key) { const b = Math.round(Math.sin(T * 5)); R(e.x - 4, top - 10 + b, 4, 4, '#ffcf4a'); R(e.x - 3, top - 9 + b, 2, 2, '#1a1410'); R(e.x, top - 9 + b, 5, 2, '#ffcf4a'); R(e.x + 3, top - 7 + b, 1, 2, '#ffcf4a'); }
  if (e.elite) for (let i = 0; i < 5; i++) R(e.x - 5 + i * 2, top - 8 - (i % 2) * 2, 2, 3, '#ffcf4a');
  if (e.st === 'lwind' || e.st === 'wind') R(e.x - 1, top - 7, 2, 4, '#ff4a3a');
  if (e.stun > 0) stunStars(e, top);
  hpBar(e, Math.round(e.x), top - 2);
}
function drawObj(o, tx, ty) {
  if (o >= 26 && drawSysObj(o, tx, ty)) return;
  const X = tx * 16, Y = ty * 16;
  if (o === 10) { // fogata
    pell(X + 8, Y + 13, 7, 2, 'rgba(0,0,0,.3)');
    for (let a = 0; a < 8; a++) R(X + 8 + Math.cos(a / 8 * TAU) * 6 - 1, Y + 11 + Math.sin(a / 8 * TAU) * 3 - 1, 3, 2, a % 2 ? '#8d8a85' : '#a9a6a0');
    R(X + 3, Y + 10, 10, 2, '#6e4826'); R(X + 5, Y + 9, 6, 2, '#8a5a2c');
    const big = S && S.bosses[FINALB.id] && TOWNMAP[idx(tx, ty)] === 1; LIGHTS.push([X + 8, Y + 4, big ? 110 : 80]);
    for (let i = 0; i < 5; i++) { const h = (big ? 8 : 4) + Math.round(Math.sin(T * 13 + i * 1.7) * 2 + (i === 2 ? 4 : i % 2 ? 1 : 2)); R(X + 5 + i, Y + 10 - h, 1, h, i === 2 ? (big ? '#ffffff' : '#ffe27a') : (big ? '#7fe7ff' : '#ff9a2a')); R(X + 5 + i, Y + 10 - h, 1, 1, big ? '#ffcf4a' : '#ff5a2a'); }
    ctx.globalAlpha = .12 + Math.sin(T * 9) * .03; pell(X + 8, Y + 8, 18, 12, '#ffb238'); ctx.globalAlpha = 1;
    if (rnd() < .2) parts.push({ x: X + 6 + rnd() * 4, y: Y + 4, vx: (rnd() - .5) * 8, vy: -24, life: .6, max: .6, col: '#ffb238', sz: 1, g: 0 });
    return;
  }
  if (o === 11) { const c = CHESTMAP[idx(tx, ty)]; const s = OSPR[11][c && chestOpen(c) ? 1 : 0]; ctx.drawImage(s.c, X + s.dx, Y + s.dy); if (c && !chestOpen(c) && (T * 3 | 0) % 4 === 0) R(X + 3 + (T * 7 % 9), Y + 3, 1, 1, '#fff'); return; }
  if (o === 8) { const h = HOUSES.find(h => h[0] === tx && h[1] === ty); const built = !S || !h || h[4] === 0 || (h[4] === 1 && h[3] === 0) || S.bosses[BOSSES[h[3]].id]; const s = built ? OSPR[8][h ? h[2] : 0] : RUBBLE; ctx.drawImage(s.c, X + s.dx, Y + s.dy); if (h === HOME && built) drawHomeDeco(X, Y); if (built && NIGHT > .2) { ctx.globalAlpha = NIGHT; R(X + 9, Y - 6, 6, 4, '#ffd27a'); R(X + 34, Y - 6, 6, 4, '#ffd27a'); ctx.globalAlpha = 1; LIGHTS.push([X + 24, Y - 4, 40]); } return; }
  if (o === 23) { const g = GATES.find(g => g.tiles.includes(idx(tx, ty))); const k = Math.sin(T * 3 + tx + ty) * .5 + .5; ctx.globalAlpha = .55 + k * .25; R(X + 1, Y - 12, 14, 26, '#2a1240'); ctx.globalAlpha = .7; for (let yy = -12; yy < 14; yy += 3) R(X + 2 + ((yy + (T * 20 | 0)) % 6 + 6) % 6 * 2, Y + yy, 2, 2, '#b06cff'); ctx.globalAlpha = 1; R(X + 6, Y - 4, 4, 4, '#e0b0ff'); R(X + 7, Y - 3, 2, 2, '#2a1240'); LIGHTS.push([X + 8, Y, 26]); return; }
  if (o === 24) { const s = OSPR[24][0]; ctx.drawImage(s.c, X + s.dx, Y + s.dy); if (S && S.altarLit) { const big = S.bosses[FINALB.id]; for (let i = 0; i < 5; i++) { const h = (big ? 9 : 5) + Math.round(Math.sin(T * 13 + i * 1.7) * 2); R(X + 3 + i * 2, Y - 3 - h, 2, h, i === 2 ? '#ffffff' : big ? '#ffcf4a' : '#b06cff'); } LIGHTS.push([X + 8, Y - 6, big ? 120 : 60]); } return; }
  if (o === 25) { const s = OSPR[25][0]; ctx.drawImage(s.c, X + s.dx, Y + s.dy); if (DUN && !S.relics[DUN.z]) { const b = Math.round(Math.sin(T * 3) * 2); ctx.globalAlpha = .35; pell(X + 8, Y - 2 + b, 7, 7, '#ffe14a'); ctx.globalAlpha = 1; R(X + 5, Y - 5 + b, 6, 6, '#ffe14a'); R(X + 6, Y - 4 + b, 2, 2, '#ffffff'); LIGHTS.push([X + 8, Y, 60]); } return; }
  if (o === 22) { const s = OSPR[22][0]; ctx.drawImage(s.c, X + s.dx, Y + s.dy); const f = Math.round(Math.sin(T * 10) * 1); for (const fx of [X - 6, X + 22]) { R(fx, Y - 6, 2, 5, '#5a3a22'); R(fx, Y - 10 + f, 2, 4, '#ffb238'); R(fx, Y - 10 + f, 1, 1, '#ffe27a'); LIGHTS.push([fx + 1, Y - 8, 40]); } return; }
  const a = OSPR[o]; if (!a) return; const s = a[(hash2(tx, ty, 13) * a.length) | 0];
  ctx.drawImage(s.c, X + s.dx, Y + s.dy);
  if (o === 15) { ctx.globalAlpha = .18 + Math.sin(T * 3 + tx) * .06; pell(X + 8, Y + 6, 10, 8, '#7fe7ff'); ctx.globalAlpha = 1; }
}
function drawHeld(w, x, y, Q = P) {
  const n = node(w), sp = wSprite(w.id), [ax, ay] = WANCH[n.type], dir = Q.dir;
  const hx = dir === 0 ? x + 4 : dir === 3 ? x - 4 : dir === 1 ? x - 2 : x + 2, hy = y - 5 - ((Q.fr === 1 || Q.fr === 3) ? 1 : 0);
  ctx.save(); ctx.translate(hx, hy); if (dir === 1 || dir === 3) ctx.scale(-1, 1); ctx.drawImage(sp, -ax, -ay); ctx.restore();
  if (n.tier >= 3 && (T * 3 | 0) % 3 === 0) parts.push({ x: hx + (rnd() - .5) * 8, y: hy - 6 - rnd() * 6, vx: 0, vy: -10, life: .4, max: .4, col: wColor(w), sz: 1, g: 0 });
}
function drawPlayer(Q = P) {
  const x = Math.round(Q.x), y = Math.round(Q.y), w = Q === P ? W() : Q.w, HERO = Q === P ? HERO1 : HERO2;
  if (Q.dead) { pell(x, y, 5, 1, 'rgba(0,0,0,.3)'); R(x - 7, y - 4, 14, 4, HERO.shirt); R(x - 9, y - 5, 5, 5, HERO.skin); R(x - 10, y - 6, 4, 3, HERO.hair); return; }
  const blink = Q.inv > 0 && Q.roll <= 0 && (T * 20 | 0) % 2; if (blink) ctx.globalAlpha = .45;
  if (Q.roll > 0) { pell(x, y, 4, 1, 'rgba(0,0,0,.28)'); const a = T * 28; pell(x, y - 5, 5, 4, HERO.shirt); R(x - 2 + Math.cos(a) * 2, y - 7 + Math.sin(a) * 2, 3, 3, HERO.hair); R(x - 1 - Math.cos(a) * 2, y - 6 - Math.sin(a) * 2, 3, 2, HERO.acc); }
  else { pell(x, y, 4, 1, 'rgba(0,0,0,.28)'); outlined(x, y, 48, () => { if (Q.dir === 3 && !Q.swing) drawHeld(w, x, y, Q); hum(x, y, Q.dir, Q.fr, HERO, Q.hurt > 0); if (Q.dir !== 3 && !Q.swing) drawHeld(w, x, y, Q); if (Q.moving) { const sx = Q.dir === 1 ? x + 4 : Q.dir === 2 ? x - 5 : x + 3; R(sx, y - 9 - (Q.fr % 2), 2, 1, HERO.acc); R(sx + (Q.dir === 1 ? 1 : -1), y - 8, 1, 1, HERO.acc); } }); }
  // bufanda al viento
  ctx.globalAlpha = 1;
  if (Q.swing) drawSwing(Q.swing, x, y - 7, w);
  if (Q === P) { drawCombatHero(x, y); if (P.fish) drawFish(x, y); }
  if (Q === P && P.shield > 0) { ctx.globalAlpha = .25 + Math.sin(T * 10) * .08; pell(x, y - 9, 9, 11, '#fff1b8'); ctx.globalAlpha = 1; }
}
function drawSwing(sw, cx, cy, w = W()) {
  const p = sw.t / sw.dur, e = 1 - Math.pow(1 - p, 2.2), wt = WTYPES[sw.type], sp = wSprite(w.id), [ax, ay] = WANCH[sw.type], tier = node(w).tier;
  if (sw.spin) {
    const rad = (wt.rad || 16) * 1.35 + tier, a0 = sw.ang, aEnd = a0 + TAU * 1.15 * e, aStart = Math.max(a0, aEnd - TAU * .7);
    ctx.globalAlpha = 1 - p * .4;
    for (let a = aStart; a <= aEnd; a += .05) { const t = (a - aStart) / (aEnd - aStart + .001); for (let r = rad - 5; r <= rad; r++) R(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8, 1, 1, t > .85 ? '#ffffff' : t > .4 ? sw.col : shade(sw.col.length === 7 ? sw.col : '#e6edf3', -.3)); }
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(cx, cy); ctx.rotate(aEnd + Math.PI / 4); ctx.drawImage(sp, -ax, -ay); ctx.restore(); return;
  }
  if (!wt.proj && !wt.line) {
    const rad = (wt.rad || 16) + tier + (sw.big ? 3 : 0), th = (wt.th || 3) + (tier >> 1) + (sw.big ? 2 : 0), a0 = sw.ang - wt.arc / 2, aEnd = a0 + wt.arc * e, aStart = Math.max(a0, aEnd - wt.arc * .8);
    ctx.globalAlpha = 1 - p * .5;
    for (let a = aStart; a <= aEnd; a += .06) { const t = (a - aStart) / (aEnd - aStart + .001); for (let r = rad - th; r <= rad; r++) R(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, t > .8 ? '#ffffff' : t > .4 ? sw.col : shade(sw.col.length === 7 ? sw.col : '#e6edf3', -.3)); }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(aEnd + Math.PI / 4); ctx.drawImage(sp, -ax, -ay); ctx.restore();
  } else if (wt.line) {
    const ext = 4 + wt.reach * Math.sin(p * Math.PI) * .8;
    ctx.save(); ctx.translate(cx + Math.cos(sw.ang) * ext, cy + Math.sin(sw.ang) * ext); ctx.rotate(sw.ang + Math.PI / 4); ctx.drawImage(sp, -ax, -ay); ctx.restore();
    ctx.globalAlpha = .55; for (let r = 6; r < ext + 10; r += 2) R(cx + Math.cos(sw.ang) * r - Math.sin(sw.ang) * 3, cy + Math.sin(sw.ang) * r + Math.cos(sw.ang) * 3, 1, 1, sw.col); ctx.globalAlpha = 1;
  } else {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sw.ang + Math.PI / 4); ctx.drawImage(sp, -ax, -ay); ctx.restore();
    if (!wt.arrow) { ctx.globalAlpha = 1 - p; pell(cx + Math.cos(sw.ang) * 12, cy + Math.sin(sw.ang) * 12, 4 + (tier >> 1), 4 + (tier >> 1), sw.col); ctx.globalAlpha = 1; }
  }
}
function hpBar(e, x, y) { if (e.hp >= e.max || e.boss) return; R(x - 7, y, 14, 3, '#1a0f0a'); R(x - 6, y + 1, Math.max(1, Math.round(12 * e.hp / e.max)), 1, '#ff5a4a'); }
function drawEnemy(e) {
  const fl = e.hurt > 0, c = v => fl ? '#ffffff' : v, x = Math.round(e.x), y = Math.round(e.y), z = Math.round(e.z || 0), f = e.face, fr = (e.t * 8 | 0) % 4;
  const top = y - e.r * 2 - 4 - z;
  switch (e.k) {
    case 'babosa': { const sq = z > 0 ? -1 : (fr % 2); pell(x, y - 4 - z, 6 + sq, 4 - sq, c('#3f8f3a')); pell(x, y - 5 - z, 5 + sq, 3 - sq, c('#7fd35a')); R(x - 3, y - 7 - z, 2, 1, c('#c9f5a8')); R(x - 2 + f, y - 5 - z, 1, 2, '#1b2a1a'); R(x + 1 + f, y - 5 - z, 1, 2, '#1b2a1a'); break; }
    case 'liebre': { const b = fr % 2; R(x - 5, y - 6 - b, 9, 5, c('#d8c8a8')); R(x - 5, y - 2, 9, 1, c('#b8a888')); R(x + (f > 0 ? 2 : -6), y - 9 - b, 4, 4, c('#e8d8b8')); R(x + (f > 0 ? 3 : -5), y - 13 - b, 1, 4, c('#e8d8b8')); R(x + (f > 0 ? 5 : -3), y - 12 - b, 1, 3, c('#f3c0c0')); R(x + (f > 0 ? 5 : -6), y - 11 - b, 1, 2, c('#f6f0e0')); R(x + (f > 0 ? 4 : -5), y - 8 - b, 1, 1, '#1b1b2a'); R(x + (f > 0 ? -6 : 4), y - 6 - b, 2, 2, c('#ffffff')); break; }
    case 'lobo': { const l = fr % 2; R(x - 7, y - 9, 13, 5, c('#4a4a5e')); R(x - 7, y - 9, 13, 1, c('#6a6a80')); for (const lx of [-6, -3, 2, 4]) R(x + lx, y - 4, 2, 4 - (((lx > 0) === !!l) ? 1 : 0), c('#3a3a4c')); const hx = f > 0 ? x + 4 : x - 9; R(hx, y - 12, 5, 5, c('#55556a')); R(hx + (f > 0 ? 4 : -1), y - 10, 2, 2, c('#3a3a4c')); R(hx + (f > 0 ? 1 : 3), y - 14, 1, 2, c('#3a3a4c')); R(hx + (f > 0 ? 3 : 1), y - 11, 1, 1, '#ff4a3a'); R(f > 0 ? x - 10 : x + 6, y - 10 + l, 4, 2, c('#4a4a5e')); break; }
    case 'hongo': { const b = fr % 2; R(x - 2, y - 6 + b, 5, 6 - b, c('#efe3cf')); pell(x, y - 8 + b, 6, 3, c('#9a4ad0')); pell(x, y - 9 + b, 5, 2, c('#b866d9')); R(x - 3, y - 10 + b, 2, 1, c('#f3d8ff')); R(x + 2, y - 9 + b, 1, 1, c('#f3d8ff')); R(x - 1, y - 4 + b, 1, 1, '#1b1b2a'); R(x + 1, y - 4 + b, 1, 1, '#1b1b2a'); break; }
    case 'esqueleto': hum(x, y, f < 0 ? 1 : 2, fr, { skin: '#f3ecd8', hair: '#e2d9c0', shirt: '#cfc6ae', acc: '#a89f88', belt: '#7a705a', pants: '#cfc6ae', boots: '#a89f88' }, fl, { noShadow: 1 }); R(x - 2, y - 13, 1, 1, '#2a1a1a'); R(x + 1, y - 13, 1, 1, '#2a1a1a'); break;
    case 'armadura': { ctx.save(); ctx.translate(x, y); ctx.scale(1.25, 1.25); hum(0, 0, f < 0 ? 1 : 2, fr, { skin: '#7a8090', hair: '#5a6070', shirt: '#8a90a0', acc: '#c8ccd2', belt: '#4a5060', pants: '#6a7080', boots: '#3a4050', visor: '#ff4a3a' }, fl, { noShadow: 1 }); ctx.restore(); R(x + (f > 0 ? 5 : -7), y - 18, 2, 12, c('#c8ccd2')); break; }
    case 'murcielago': { const wv = fr % 2 ? 3 : -1; pell(x, y - 8 - z, 3, 3, c('#4a3a5e')); R(x - 9, y - 9 - z + wv, 6, 2, c('#3a2a4e')); R(x + 4, y - 9 - z + wv, 6, 2, c('#3a2a4e')); R(x - 7, y - 10 - z + wv * 1.5, 3, 1, c('#3a2a4e')); R(x + 5, y - 10 - z + wv * 1.5, 3, 1, c('#3a2a4e')); R(x - 1, y - 9 - z, 1, 1, '#ff4a3a'); R(x + 1, y - 9 - z, 1, 1, '#ff4a3a'); R(x - 2, y - 12 - z, 1, 2, c('#4a3a5e')); R(x + 2, y - 12 - z, 1, 2, c('#4a3a5e')); break; }
    case 'golem': { const b = fr % 2; R(x - 8, y - 16 + b, 16, 12, c('#6f6c68')); R(x - 8, y - 16 + b, 16, 3, c('#8d8a85')); R(x - 11, y - 14 + b, 4, 9, c('#5f5c58')); R(x + 7, y - 14 + b, 4, 9, c('#5f5c58')); R(x - 6, y - 4, 4, 4, c('#5f5c58')); R(x + 2, y - 4, 4, 4, c('#5f5c58')); R(x - 4, y - 21 + b, 8, 6, c('#7b7874')); R(x - 2 + f, y - 19 + b, 1, 1, '#7fe7ff'); R(x + 1 + f, y - 19 + b, 1, 1, '#7fe7ff'); R(x - 3, y - 11 + b, 6, 1, c('#5a8a4a')); break; }
    case 'salamandra': { const l = fr % 2; R(x - 7, y - 6, 13, 4, c('#e86a2a')); R(x - 7, y - 6, 13, 1, c('#ffa24a')); R(f > 0 ? x + 5 : x - 10, y - 8, 5, 4, c('#e86a2a')); R(f > 0 ? x + 8 : x - 9, y - 7, 1, 1, '#1b1b2a'); R(f > 0 ? x - 11 : x + 6, y - 5 + l, 5, 2, c('#c84a1a')); for (const lx of [-5, 3]) R(x + lx, y - 2 - l, 2, 2, c('#c84a1a')); if ((T * 5 | 0) % 2) R(x - 2, y - 8, 1, 1, '#ffe27a'); break; }
    case 'espectro': { const w = Math.sin(e.t * 5) * 1.5; ctx.globalAlpha *= .85; pell(x, y - 12 - z, 5, 5, c('#bfeeff')); R(x - 5, y - 12 - z, 10, 6, c('#9fe6ff')); for (let i = 0; i < 5; i++) R(x - 5 + i * 2, y - 6 - z + ((i + (fr)) % 2), 2, 2, c('#9fe6ff')); R(x - 2, y - 14 - z, 1, 2, '#1b3a5a'); R(x + 2, y - 14 - z, 1, 2, '#1b3a5a'); R(x - 7 + w, y - 10 - z, 2, 3, c('#d9f6ff')); R(x + 6 - w, y - 10 - z, 2, 3, c('#d9f6ff')); ctx.globalAlpha = 1; break; }
    case 'yeti': { ctx.save(); ctx.translate(x, y); ctx.scale(1.4, 1.4); hum(0, 0, f < 0 ? 1 : 2, fr, { skin: '#9fb6c8', hair: '#f3f6fa', shirt: '#e9f1f7', acc: '#ffffff', belt: '#d6e3ee', pants: '#d6e3ee', boots: '#9fb6c8' }, fl, { noShadow: 1 }); ctx.restore(); if (e.st === 'wind') R(x - 1, y - 30, 2, 4, '#ff4a3a'); break; }
  }
  ctx.globalAlpha = 1;
}
function drawBoss(e) {
  const b = e.b, fl = e.hurt > 0, c = v => fl ? '#ffffff' : v, x = Math.round(e.x), y = Math.round(e.y), z = Math.round(e.z || 0), f = e.face, fr = (e.t * 6 | 0) % 4;
  if (b.kind === 'slimeking') {
    const sq = z > 2 ? -2 : (fr % 2) * 2;
    pell(x, y - 12 - z, 16 + sq, 12 - sq, c('#3f8f3a')); pell(x, y - 13 - z, 15 + sq, 10 - sq, c('#7fd35a')); pell(x - 6, y - 18 - z, 4, 2, c('#c9f5a8'));
    R(x - 6, y - 15 - z, 3, 4, '#1b2a1a'); R(x + 4, y - 15 - z, 3, 4, '#1b2a1a'); R(x - 3, y - 8 - z, 7, 1, '#1b2a1a');
    const cy = y - 28 - z + sq; R(x - 7, cy, 14, 5, '#d9a13a'); for (let i = 0; i < 4; i++) R(x - 7 + i * 4, cy - 3, 2, 3, '#d9a13a'); R(x - 1, cy + 1, 2, 2, '#ff4a6a'); R(x - 7, cy, 14, 1, '#fff2a0');
  } else if (b.kind === 'tree') {
    R(x - 9, y - 30, 18, 30, c('#6e4826')); R(x - 9, y - 30, 4, 30, c('#8a5a2c')); R(x + 5, y - 30, 4, 30, c('#5c3a20'));
    for (const [dx, w] of [[-14, 6], [9, 6]]) R(x + dx, y - 6, w, 6, c('#5c3a20'));
    pell(x, y - 44, 24, 17, c('#24653a')); pell(x - 2, y - 47, 21, 14, c('#2f7d3a')); pell(x - 6, y - 51, 13, 8, c('#3f9a45')); pell(x - 9, y - 54, 6, 4, c('#58b552'));
    const gl = e.st !== 'idle' ? '#ffe14a' : '#9ef07a'; R(x - 6, y - 24, 4, 3, gl); R(x + 2, y - 24, 4, 3, gl); R(x - 4, y - 15, 8, 2 + (fr % 2), '#2a1a0e');
    for (let i = 0; i < 4; i++) { const a = e.t * .8 + i * 1.6; R(x + Math.cos(a) * 22, y - 40 + Math.sin(a) * 10, 2, 2, '#ff9ec7'); }
  } else if (b.kind === 'colossus') {
    ctx.save(); ctx.translate(x, y); ctx.scale(2.2, 2.2); hum(0, 0, f < 0 ? 1 : 2, fr, { skin: '#8a8270', hair: '#6a6252', shirt: '#a89f88', acc: '#ffe14a', belt: '#5a5242', pants: '#7a7262', boots: '#4a4232', visor: '#ffe14a' }, fl, { noShadow: 1 }); ctx.restore();
    R(x + (f > 0 ? 9 : -13), y - 40, 4, 34, c('#c8ccd2')); R(x + (f > 0 ? 7 : -15), y - 12, 8, 3, c('#8a5a2c'));
  } else if (b.kind === 'serpent') {
    for (let i = e.trail.length - 1; i > 0; i -= 6) { const [sx, sy] = e.trail[i], rr = Math.max(3, 9 - i / 9); pell(sx, sy - 7, rr, rr * .8, c(i % 12 < 6 ? '#c84a1a' : '#e86a2a')); R(sx - 1, sy - 7 - rr * .8, 2, 2, c('#ffb238')); }
    pell(x, y - 10, 10, 8, c('#e86a2a')); pell(x, y - 12, 9, 5, c('#ff8a3a')); R(x + f * 4 - 2, y - 14, 3, 3, '#ffe27a'); R(x + f * 4 - 1, y - 13, 1, 1, '#1b1b2a'); R(x + f * 9 - 2, y - 9, 5, 2, '#ffe27a');
    if ((T * 8 | 0) % 2) R(x + f * 11, y - 8, 2, 1, '#ff4a2a');
  } else if (b.kind === 'umbra') {
    const wv = Math.sin(e.t * 4) * 3;
    for (let i = 0; i < 9; i++) { const a = e.t * 1.5 + i / 9 * TAU; R(x + Math.cos(a) * 18, y - 22 - z + Math.sin(a) * 8, 2, 2, c('#b06cff')); }
    pell(x, y - 18 - z, 11, 14, c('#1a0d26')); pell(x, y - 20 - z, 9, 11, c('#2a1240'));
    for (let i = -2; i <= 2; i++) R(x + i * 4 - 1, y - 6 - z + Math.abs(i) * 2 + wv * (i % 2), 3, 5, c('#1a0d26'));
    R(x - 5, y - 26 - z, 3, 2, '#ff4ad0'); R(x + 3, y - 26 - z, 3, 2, '#ff4ad0'); R(x - 3, y - 19 - z, 7, 1, '#ff4ad0');
    R(x - 14, y - 22 - z + wv, 4, 10, c('#2a1240')); R(x + 11, y - 22 - z - wv, 4, 10, c('#2a1240'));
  } else if (b.kind === 'dragon') {
    const wv = Math.sin(e.t * 6) * 6;
    ctx.fillStyle = c('#b8e2f6');
    for (const s of [-1, 1]) { for (let i = 0; i < 18; i++) R(x + s * (8 + i), y - 30 - z - wv * (i / 18) + i * .5, 1, 14 - i * .6, c(i % 4 === 0 ? '#9fc6dc' : '#d9f2ff')); }
    pell(x, y - 18 - z, 13, 9, c('#e9f1f7')); pell(x, y - 16 - z, 10, 5, c('#bfdcee'));
    R(x + f * 10 - 4, y - 32 - z, 9, 7, c('#f3f6fa')); R(x + f * 15 - 2, y - 29 - z, 5, 3, c('#d6e3ee')); R(x + f * 11, y - 30 - z, 1, 1, '#2a6aa8'); R(x + f * 8 - 1, y - 35 - z, 2, 3, c('#9fc6dc'));
    R(x - f * 12 - 5, y - 14 - z, 10, 3, c('#d6e3ee')); R(x - f * 20 - 2, y - 12 - z, 6, 2, c('#bfdcee'));
    if (e.st === 'breath') { ctx.globalAlpha = .4; pell(x + f * 17, y - 28 - z, 4, 3, '#d9f6ff'); ctx.globalAlpha = 1; }
  }
  ctx.globalAlpha = 1;
}
function drawAmbient() {
  const z = curZone, vw = view.w, vh = view.h;
  const want = Math.round((z === 5 ? 70 : z === 2 ? 18 : z === 3 ? 14 : z === 1 ? 8 : 0) * (PERF.eco ? .4 : 1));
  while (amb.length < want) amb.push({ x: rnd() * vw, y: rnd() * vh, s: rnd(), t: rnd() * 10 });
  if (amb.length > want) amb.length = want;
  const dt = 1 / 60;
  for (const a of amb) {
    if (z === 5) { a.y += (20 + a.s * 25) * dt; a.x += (-8 + Math.sin(T + a.t) * 6) * dt; R(a.x, a.y, a.s > .7 ? 2 : 1, a.s > .7 ? 2 : 1, '#ffffff'); }
    else if (z === 2) { a.y += (10 + a.s * 8) * dt; a.x += Math.sin(T * 2 + a.t) * 14 * dt; R(a.x, a.y, 2, 1, a.s > .5 ? '#d98a3a' : '#7fd866'); }
    else if (z === 3 || z === 1) { a.y -= 4 * dt; a.x += Math.sin(T + a.t) * 5 * dt; ctx.globalAlpha = .4 + Math.sin(T * 3 + a.t) * .3; R(a.x, a.y, 1, 1, z === 1 ? '#fff6a0' : '#f3ecd8'); ctx.globalAlpha = 1; }
    if (a.y > vh + 4) { a.y = -4; a.x = rnd() * vw; } if (a.y < -6) { a.y = vh + 4; } if (a.x < -4) a.x = vw + 2; if (a.x > vw + 4) a.x = -2;
  }
}
const LIGHTS = []; let NIGHT = 0, vigC = null, LSPR = null, GSPR = null;
const PERF = { eco: false };
function genLightSprites() {
  LSPR = mk(64, 64); let v = LSPR.getContext('2d'), g = v.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); v.fillStyle = g; v.fillRect(0, 0, 64, 64);
  GSPR = mk(64, 64); v = GSPR.getContext('2d'); g = v.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffb24a'); g.addColorStop(1, 'rgba(255,178,74,0)'); v.fillStyle = g; v.fillRect(0, 0, 64, 64);
}
function dayState() {
  if (!S) return { a: 0, c: '#000' };
  const t = ((CO.on && CO.role === 'guest' && CO.htime != null ? CO.htime : S.time) / 600 + .3) % 1; // 10 minutos por día
  if (t < .5) { NIGHT = 0; return { a: 0, c: '#000' }; }
  if (t < .6) { const k = (t - .5) / .1; NIGHT = k * .5; return { a: k * .3, c: '#3a1a40' }; }
  if (t < .88) { NIGHT = 1; return { a: .55, c: '#0a1030' }; }
  const k = 1 - (t - .88) / .12; NIGHT = k; return { a: k * .55, c: '#0a1030' };
}
function drawLight(cx, cy) {
  const vw = view.w, vh = view.h, ds = dayState();
  let a = ds.a, col = ds.c;
  if (curZone === 4) { a = .72; col = '#06030e'; } else if (curZone === 6) { a = DUN && DUN.spec === 'oscuro' ? .96 : .8; col = '#0a0604'; }
  if (!started) a = 0;
  if (a > 0) {
    if (!darkC || darkC.width !== vw || darkC.height !== vh) { darkC = mk(vw, vh); dctx = darkC.getContext('2d'); }
    dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, vw, vh); dctx.globalAlpha = a; dctx.fillStyle = col; dctx.fillRect(0, 0, vw, vh); dctx.globalAlpha = 1;
    dctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { if (x < -r || y < -r || x > vw + r || y > vh + r) return; dctx.drawImage(LSPR, x - r, y - r, r * 2, r * 2); };
    hole(P.x - cx, P.y - 8 - cy, (curZone === 6 ? (DUN && DUN.spec === 'oscuro' ? 46 : 95) : curZone === 4 ? 115 : 70) + Math.sin(T * 4) * 2);
    if (CO.on && CO.R) hole(CO.R.x - cx, CO.R.y - 8 - cy, (curZone === 6 ? 80 : 60) + Math.sin(T * 4 + 1) * 2);
    for (const [x, y, r] of LIGHTS) hole(x - cx, y - cy, r);
    if (curZone === 4) { const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16); for (let ty = ty0; ty <= ty0 + vh / 16 + 1; ty++) for (let tx = tx0; tx <= tx0 + vw / 16 + 1; tx++) { if (!inb(tx, ty)) continue; const i = idx(tx, ty); if (O[i] === 15) hole(tx * 16 + 8 - cx, ty * 16 + 4 - cy, 34); else if (G[i] === 12 && (tx + ty) % 3 === 0) hole(tx * 16 + 8 - cx, ty * 16 + 8 - cy, 30); } }
    if (boss) hole(boss.x - cx, boss.y - 12 - cy, 50);
    ctx.drawImage(darkC, 0, 0);
    // brillo cálido de las luces
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1 * Math.min(1, a * 2);
    if (!PERF.eco) for (const [x, y, r] of LIGHTS) { const rr = r * .7; if (x - cx < -rr || y - cy < -rr || x - cx > vw + rr || y - cy > vh + rr) continue; ctx.drawImage(GSPR, x - cx - rr, y - cy - rr, rr * 2, rr * 2); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // tono cálido de aventura y viñeta
  if (!vigC || vigC[0].width !== vw || vigC[0].height !== vh) { vigC = [0, 1].map(w => { const c = mk(vw, vh), v = c.getContext('2d'); if (w) { v.fillStyle = 'rgba(255,170,90,.08)'; v.fillRect(0, 0, vw, vh); } const g = v.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .45, vw / 2, vh / 2, Math.max(vw, vh) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,4,.45)'); v.fillStyle = g; v.fillRect(0, 0, vw, vh); return c; }); }
  ctx.drawImage(vigC[started && NIGHT < .5 && curZone !== 6 && curZone !== 4 && curZone !== 5 ? 1 : 0], 0, 0);
}
// ======= minimapa =======
let mapC = null, fogC = null;
function genMap() {
  mapC = mk(MW, WH); const m = mapC.getContext('2d'); const im = m.createImageData(MW, WH);
  const oc = { 1: '#24653a', 2: '#22553a', 7: '#25563f', 5: '#857e70', 4: '#9a9283', 8: '#c0503a', 9: '#c0503a', 3: '#6f6c68' };
  for (let i = 0; i < MW * WH; i++) { const col = oc[O[i]] || (PATH[i] && !GSOLID[G[i]] ? '#e2c48f' : GCOL[G[i]]); const v = parseInt(col.slice(1), 16); im.data[i * 4] = v >> 16; im.data[i * 4 + 1] = v >> 8 & 255; im.data[i * 4 + 2] = v & 255; im.data[i * 4 + 3] = 255; }
  m.putImageData(im, 0, 0);
  fogC = mk(MW, WH); const f = fogC.getContext('2d'); f.fillStyle = '#05080a'; f.fillRect(0, 0, MW, WH);
}
const CHW = MW / 8, CHH = WH / 8;
function explore() {
  const tx = P.x / 16 | 0, ty = P.y / 16 | 0, cx = tx >> 3, cy = ty >> 3; let arr = S.explored.split(''); if (arr.length !== CHW * CHH) arr = new Array(CHW * CHH).fill('0');
  let ch = false; const f = fogC.getContext('2d');
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 2; x++) { if (x < 0 || y < 0 || x >= CHW || y >= CHH) continue; const i = y * CHW + x; if (arr[i] !== '1') { arr[i] = '1'; ch = true; f.clearRect(x * 8, y * 8, 8, 8); } }
  if (ch) S.explored = arr.join('');
}
function applyFog() { const f = fogC.getContext('2d'); f.globalCompositeOperation = 'source-over'; f.fillStyle = '#05080a'; f.fillRect(0, 0, MW, WH); const s = S.explored; for (let i = 0; i < s.length; i++) if (s[i] === '1') f.clearRect((i % CHW) * 8, (i / CHW | 0) * 8, 8, 8); }
function drawMini() {
  const mc = $('mini').getContext('2d'); const px = P.x / 16, py = P.y / 16;
  if (DUN) { mc.fillStyle = '#0a0604'; mc.fillRect(0, 0, 96, 72); const sx = Math.round(px - 48), sy = Math.round(py - 36); for (let y = 0; y < 72; y++) for (let x = 0; x < 96; x++) { const X = sx + x, Y = sy + y; if (!inb(X, Y) || Y < WH || Math.hypot(X - px, Y - py) > 22) continue; const i = idx(X, Y); if (G[i] === 16) { mc.fillStyle = O[i] === 19 ? '#7de38f' : O[i] === 20 ? '#ffcf4a' : '#6e6258'; mc.fillRect(x, y, 1, 1); } } for (const e of enemies) { if (dist(e.x, e.y, P.x, P.y) < 22 * 16) { mc.fillStyle = e.key || e.elite ? '#ffcf4a' : '#ff4a3a'; mc.fillRect(Math.round(e.x / 16 - sx) - 1, Math.round(e.y / 16 - sy) - 1, 2, 2); } } mc.fillStyle = '#ffffff'; mc.fillRect(47, 35, 3, 3); if (CO.on && CO.R) { mc.fillStyle = '#9fe0ff'; mc.fillRect(Math.round(CO.R.x / 16 - sx) - 1, Math.round(CO.R.y / 16 - sy) - 1, 3, 3); } return; }
  mc.fillStyle = '#000'; mc.fillRect(0, 0, 96, 72);
  const sx = clamp(Math.round(px - 48), 0, MW - 96), sy = clamp(Math.round(py - 36), 0, WH - 72);
  mc.drawImage(mapC, sx, sy, 96, 72, 0, 0, 96, 72); mc.drawImage(fogC, sx, sy, 96, 72, 0, 0, 96, 72);
  for (const e of ENTR) { const x = e.x - sx, y = e.y - sy; if (x >= 0 && y >= 0 && x < 96 && y < 72) { mc.fillStyle = S.bosses[BOSSES[e.z - 1].id] ? '#7de38f' : '#c084ff'; mc.fillRect(x - 1, y - 1, 3, 3); } }
  GATES.forEach((g, k) => { if (!S.bosses[BOSSES[k].id]) { mc.fillStyle = '#ff4a3a'; mc.fillRect(g.x - sx - 1, g.y - sy - 1, 3, 3); } });
  for (const t of TOWNS) { mc.fillStyle = '#ffcf4a'; mc.fillRect(t.x - sx - 1, t.y - sy - 1, 3, 3); }
  if (CO.on && CO.R && CO.R.y < WH * 16) { mc.fillStyle = '#9fe0ff'; mc.fillRect(clamp(Math.round(CO.R.x / 16 - sx), 1, 94) - 1, clamp(Math.round(CO.R.y / 16 - sy), 1, 70) - 1, 3, 3); }
  mc.fillStyle = (T * 4 | 0) % 2 ? '#ffffff' : '#ff8a3d'; mc.fillRect(Math.round(px - sx) - 1, Math.round(py - sy) - 1, 3, 3);
}
