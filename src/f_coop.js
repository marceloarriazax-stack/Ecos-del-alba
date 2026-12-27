// ================= cooperativo en línea (2 jugadores, conexión directa) =================
// El anfitrión simula el mundo (enemigos, jefes, botín, mazmorras). El invitado mueve a su héroe,
// manda sus golpes y recibe una foto del mundo varias veces por segundo. Cada uno guarda su partida.
const HERO2 = { skin: '#d9a27a', hair: '#2a1a12', shirt: '#7a4fb0', acc: '#ffd24a', belt: '#3a2a22', pants: '#4a3b2b', boots: '#3a2a22', spike: 1, cape: '#2f6fa8' };
const CODECH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PEER_PRE = 'ecosdelalba-';
const PEER_SRC = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'];
const CO = { RM: null, on: false, role: null, st: 'idle', err: '', peer: null, conn: null, code: '', codeIn: '', name: '', R: null, pb: {}, pend: {}, fx: [], br: [], muteFx: false, swId: 0, htime: null, lastRx: 0, timer: 0, tries: 0, joinT: 0 };
try { CO.name = localStorage.getItem('ecosAlba_name') || ''; } catch (e) { }
const coopR = () => CO.on && CO.role === 'host' && CO.R ? CO.R : null;
function coopName() { return (CO.name || '').trim().slice(0, 12) || (CO.role === 'host' ? 'Jugador 1' : 'Jugador 2'); }
function tgFor(e) { if (e.tUntil > T && e.tBy && e.tBy === MIN && MIN && !safeAt(MIN.x, MIN.y)) return MIN; const q = coopR(); if (!q || q.dead) return P; if (P.dead) return q; if (!e.dun) { const sp = safeAt(P.x, P.y), sq = safeAt(q.x, q.y); if (sp && !sq) return q; if (sq && !sp) return P; } return dist(e.x, e.y, q.x, q.y) < dist(e.x, e.y, P.x, P.y) ? q : P; }
function tgList() { const q = coopR(); return q && !q.dead ? [P, q] : [P]; }
function hurtTG(dmg, fx, fy, q) { q = q || TG; if (q === P) hurtPlayer(dmg, fx, fy); else coopHurtR(dmg, fx, fy); }
function coopHurtR(dmg, fx, fy) {
  const q = coopR(); if (!q || q.dead || q.inv > 0 || q.roll > 0) return false;
  q.inv = .65; coopSend({ t: 'hurt', d: Math.round(dmg * 10) / 10, fx: Math.round(fx), fy: Math.round(fy) }); return true;
}
function coopSend(m) { const c = CO.conn; if (!c || !c.open) return; try { c.send(m); } catch (e) { } }
function coopRefresh() { if (menuOpen && mTab === 'coop') renderMenu(); }

// ---------- conexión ----------
function loadPeer(cb) {
  if (window.Peer) { cb(true); return; }
  const list = (window.ECOS_PEER_SRC ? [window.ECOS_PEER_SRC] : []).concat(PEER_SRC); let i = 0;
  const next = () => {
    if (window.Peer) { cb(true); return; } if (i >= list.length) { cb(false); return; }
    const sc = document.createElement('script'); sc.src = list[i++]; sc.async = true;
    sc.onload = () => window.Peer ? cb(true) : next(); sc.onerror = () => { sc.remove(); next(); }; document.head.appendChild(sc);
  };
  next();
}
function peerOpts() { return Object.assign({ debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } }, window.ECOS_PEER_OPTS || {}); }
function newCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODECH[Math.floor(Math.random() * CODECH.length)]; return s; }
function coopFail(msg) { coopClose(); CO.st = 'idle'; if (CO.reco) { CO.err = ''; setTimeout(coopRetry, 4000); } else CO.err = msg; coopRefresh(); }
function coopClose() {
  clearInterval(CO.timer); CO.timer = 0; clearTimeout(CO.joinT);
  const c = CO.conn, p = CO.peer; CO.conn = null; CO.peer = null;
  try { if (c) c.close(); } catch (e) { } try { if (p) p.destroy(); } catch (e) { }
}
function coopHost() {
  if (!navigator.onLine) { CO.err = 'No hay conexión a internet.'; coopRefresh(); return; }
  CO.role = 'host'; CO.st = 'opening'; CO.err = ''; CO.tries = 0; coopRefresh();
  loadPeer(ok => { if (!ok) { coopFail('No se pudo cargar la conexión en línea. Revisa tu internet y vuelve a intentar.'); return; } openHost(); });
}
function openHost() {
  CO.code = newCode(); let p;
  try { p = new Peer(PEER_PRE + CO.code.toLowerCase(), peerOpts()); } catch (e) { coopFail('Este navegador no permite el modo en línea.'); return; }
  CO.peer = p;
  p.on('open', () => { if (CO.peer !== p) return; CO.st = 'waiting'; coopRefresh(); });
  p.on('connection', c => {
    if (CO.conn && CO.conn.open) { c.on('open', () => { try { c.send({ t: 'full' }); } catch (e) { } setTimeout(() => c.close(), 400); }); return; }
    setupConn(c);
  });
  p.on('error', err => {
    if (CO.peer !== p) return;
    if (err && err.type === 'unavailable-id' && CO.tries++ < 4) { try { p.destroy(); } catch (e) { } openHost(); return; }
    if (CO.on) return; coopFail('No se pudo abrir la sala. Revisa tu internet y vuelve a intentar.');
  });
  p.on('disconnected', () => { if (CO.peer === p && !p.destroyed) try { p.reconnect(); } catch (e) { } });
}
function coopJoin() {
  const code = (CO.codeIn || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 4) { CO.err = 'El código tiene 4 letras o números.'; coopRefresh(); return; }
  if (!navigator.onLine) { CO.err = 'No hay conexión a internet.'; coopRefresh(); return; }
  CO.role = 'guest'; CO.st = 'joining'; CO.err = ''; CO.code = code; coopRefresh();
  loadPeer(ok => {
    if (!ok) { coopFail('No se pudo cargar la conexión en línea. Revisa tu internet y vuelve a intentar.'); return; }
    let p; try { p = new Peer(peerOpts()); } catch (e) { coopFail('Este navegador no permite el modo en línea.'); return; }
    CO.peer = p;
    p.on('open', () => { if (CO.peer !== p) return; setupConn(p.connect(PEER_PRE + code.toLowerCase(), { reliable: true, serialization: 'json' })); });
    p.on('error', err => { if (CO.peer !== p || CO.on) return; coopFail(err && err.type === 'peer-unavailable' ? 'No encontré la sala ' + code + '. Revisa el código y que tu compañero la tenga abierta.' : 'No se pudo conectar. Revisa tu internet y vuelve a intentar.'); });
    CO.joinT = setTimeout(() => { if (CO.st === 'joining') coopFail('No se pudo conectar con la sala ' + code + '. Prueben los dos con wifi; en algunas redes móviles la conexión directa no funciona.'); }, 20000);
  });
}
function setupConn(c) {
  CO.conn = c;
  c.on('open', () => { if (CO.conn !== c) return; CO.lastRx = performance.now(); coopSend(helloMsg()); });
  c.on('data', m => { if (CO.conn !== c) return; CO.lastRx = performance.now(); try { onMsg(m); } catch (e) { console.warn(e); } });
  c.on('close', () => { if (CO.conn !== c) return; if (CO.on) coopLost(); else if (CO.role === 'host') { CO.conn = null; } else coopFail('Se cortó la conexión.'); });
  c.on('error', () => { });
}
function helloMsg() { return { t: 'hi', v: 1, tm: Math.round(S.time), n: coopName(), lv: S.lvl, pb: Object.keys(S.bosses), x: Math.round(P.x), y: Math.round(P.y), dun: !!DUN }; }
function newRemote(m) { return { n: String(m.n || 'Compañero').slice(0, 12), lv: m.lv | 0, x: m.x || P.x, y: m.y || P.y, tx: m.x || P.x, ty: m.y || P.y, dir: 0, fr: 0, ft: 0, moving: false, dead: false, inv: 0, roll: 0, hurt: 0, swing: null, swId: -1, w: { id: 'espada0', s: { atq: 0, f: 0, h: 0, r: 0, v: 0, l: 0 } }, hp: 1, mh: 1, pr: null }; }
function setPB(list) { const pb = {}; for (const k of list || []) pb[k] = 1; const ch = JSON.stringify(pb) !== JSON.stringify(CO.pb); CO.pb = pb; if (ch) applyGates(); }
function coopStart(m) {
  CO.on = true; CO.st = 'on'; CO.err = ''; CO.R = newRemote(m); setPB(m.pb); clearTimeout(CO.joinT);
  clearInterval(CO.timer); CO.timer = setInterval(coopTick, 80);
  if (CO.role === 'guest') { CO.htime = m.tm != null ? m.tm : null; if (!m.dun && !DUN) placeNear(m.x, m.y); }
  toast(CO.R.n + (CO.role === 'host' ? ' se unió a tu partida' : CO.reco ? ': ¡volvieron a conectarse!' : ': ¡conectados!'), 'lvl'); CO.reco = null; sfx('evo'); coopRefresh();
}
function coopEnd(msg) {
  const wasGuest = CO.role === 'guest', name = CO.R ? CO.R.n : 'Tu compañero';
  coopClose(); CO.on = false; CO.R = null; CO.RM = null; CO.pb = {}; CO.pend = {}; CO.fx = []; CO.br = []; CO.htime = null; CO.st = 'idle'; CO.err = msg || ''; CO.role = null;
  if (wasGuest) {
    if (DUN) { P.x = DUN.ret[0]; P.y = DUN.ret[1]; DUN = null; }
    enemies = []; projs = []; drops = []; boss = null; $('bossbar').classList.add('hidden');
    applyGates();
    const tx = P.x / 16 | 0, ty = P.y / 16 | 0, rg = inb(tx, ty) && P.y < WH * 16 ? cellReg(tx, ty) : -1;
    if (!(rg === 0 || (rg > 0 && S.bosses[BOSSES[rg - 1].id])) || solidT(tx, ty)) { const t = TOWNS[S.spawn || 0]; P.x = t.x * 16 + 8; P.y = (t.y + 2) * 16 + 8; }
    P.inv = 1.5; curZone = -1; snapCam(); setMusic('pueblo');
  } else applyGates();
  saveGame(); if (msg) toast(msg); else toast('Saliste del cooperativo. ' + name + ' sigue en su partida.'); coopRefresh();
}
function placeNear(x, y) {
  const opts = [[14, 0], [-14, 0], [0, 12], [0, -12], [0, 0]];
  for (const [dx, dy] of opts) if (boxFree(x + dx, y + dy, 4)) { P.x = x + dx; P.y = y + dy; break; }
  P.kx = P.ky = 0; P.inv = 1; curZone = -1; snapCam();
}
function coopAct(v) {
  const nm = document.getElementById('coName'); if (nm) { CO.name = nm.value.slice(0, 12); try { localStorage.setItem('ecosAlba_name', CO.name); } catch (e) { } }
  const cd = document.getElementById('coCode'); if (cd) CO.codeIn = cd.value;
  if (v === 'host') coopHost();
  else if (v === 'join') coopJoin();
  else if (v === 'cancel') { CO.reco = null; coopClose(); CO.st = 'idle'; CO.role = null; CO.err = ''; }
  else if (v === 'leave') { CO.reco = null; coopSend({ t: 'bye' }); setTimeout(() => coopEnd(''), 150); }
}
function tabCoop() {
  const st = CO.st, er = CO.err ? `<p style="color:var(--bad)">${esc(CO.err)}</p>` : '';
  const inp = 'background:#0c141a;border:2px solid #f0dfae66;color:var(--ink);padding:6px 8px;font:inherit;min-height:42px;user-select:text;-webkit-user-select:text';
  if (st === 'on' && CO.R) {
    return `<h2>Cooperativo</h2><p>Juegas con <b>${esc(CO.R.n)}</b> (Nv ${CO.R.lv}).</p>
    <p class="mut">${CO.role === 'host' ? 'Tú creaste la sala: los monstruos, los jefes y las mazmorras siguen tu partida. Cuando entras a una mazmorra o bajas un piso, tu compañero va contigo.' : 'Estás en la partida de tu compañero. Cuando entra a una mazmorra o baja un piso, tú vas con él. Tu nivel, tus armas, tu oro y tu bolsa se guardan en tu propia partida.'}</p>
    <p class="mut">La experiencia de cada monstruo la ganan los dos. El oro y los objetos son de quien los recoge. Si un guardián cae, los dos reciben su fragmento.</p>
    ${tradeBox()}<div class="btns"><button class="btn sec" data-a="coop:leave">Salir del cooperativo</button></div>`;
  }
  if (st === 'opening') return `<h2>Cooperativo</h2><p>Abriendo la sala...</p><div class="btns"><button class="btn sec" data-a="coop:cancel">Cancelar</button></div>`;
  if (st === 'waiting') return `<h2>Cooperativo</h2><p>Código de tu sala:</p><p style="font-size:44px;font-weight:700;letter-spacing:10px;margin:4px 0;color:var(--acc)">${CO.code}</p>
    <p>Pásale este código a tu compañero. Él abre Menú, Cooperativo, escribe el código y toca Unirse.</p><p class="mut">Puedes cerrar el menú y seguir jugando mientras se une.</p>
    <div class="btns"><button class="btn sec" data-a="coop:cancel">Cerrar la sala</button></div>`;
  if (st === 'joining') return `<h2>Cooperativo</h2><p>Buscando la sala ${esc(CO.code)}...</p><div class="btns"><button class="btn sec" data-a="coop:cancel">Cancelar</button></div>`;
  return `<h2>Cooperativo en línea</h2>
  <p>Juega con alguien en otro teléfono o computador. Uno crea la sala y el otro se une con el código. Cada uno conserva su nivel, sus armas y su bolsa.</p>${er}${recoBox()}
  <h3>Tu nombre</h3><input id="coName" maxlength="12" placeholder="Jugador" value="${esc(CO.name)}" style="${inp};width:min(240px,70vw)">
  <div class="btns"><button class="btn" data-a="coop:host">Crear sala</button></div>
  <h3>Unirse a una sala</h3><div class="btns" style="align-items:center"><input id="coCode" maxlength="4" placeholder="CÓDIGO" autocapitalize="characters" autocomplete="off" value="${esc(CO.codeIn)}" style="${inp};width:140px;text-transform:uppercase;letter-spacing:4px;font-size:20px"><button class="btn" data-a="coop:join">Unirse</button></div>
  <p class="mut">Necesitan internet los dos. Funciona mejor con wifi: en algunas redes de datos móviles la conexión directa entre teléfonos no se logra. Quien crea la sala elige cuándo entrar y bajar en las mazmorras, y su compañero lo sigue.</p>`;
}
$('mBody').addEventListener('input', e => {
  if (e.target.id === 'coName') { CO.name = e.target.value.slice(0, 12); try { localStorage.setItem('ecosAlba_name', CO.name); } catch (er) { } }
  else if (e.target.id === 'coCode') CO.codeIn = e.target.value;
});

// ---------- estado que se envía ----------
function myState() {
  const w = W(), sw = P.swing;
  const o = { t: 'st', x: Math.round(P.x), y: Math.round(P.y), d: P.dir, m: P.moving ? 1 : 0, dd: P.dead ? 1 : 0, i: P.inv > 0 ? 1 : 0, ro: P.roll > 0 ? 1 : 0, h: P.hurt > 0 ? 1 : 0, w: { id: w.id, s: w.s }, hp: Math.max(0, Math.ceil(S.hp)), mh: maxHp(), lv: S.lvl, n: coopName() };
  if (sw) o.sw = [sw.type, Math.round(sw.ang * 100) / 100, sw.col, sw.dur, CO.swId];
  if (MIN) o.mi = [MIN.f, Math.round(MIN.x), Math.round(MIN.y), MIN.face, MIN.atkT > 0 ? 1 : 0, Math.round(MIN.z || 0), MIN.fr || 0];
  if (CO.role === 'guest') { o.pb = Object.keys(S.bosses); const pr = projs.filter(p => p.owner === 'p'); if (pr.length) o.pr = pr.slice(0, 8).map(p => [Math.round(p.x), Math.round(p.y), p.col, p.r]); }
  return o;
}
function readState(m) {
  const q = CO.R; if (!q) return;
  q.tx = m.x; q.ty = m.y; if (dist(q.x, q.y, m.x, m.y) > 80) { q.x = m.x; q.y = m.y; }
  q.dir = m.d | 0; q.moving = !!m.m; q.dead = !!m.dd; if (m.i) q.inv = Math.max(q.inv, .1); q.roll = m.ro ? .2 : 0; q.hurt = m.h ? .1 : 0;
  if (m.w && WEAP[m.w.id]) q.w = m.w; q.hp = m.hp; q.mh = m.mh; q.lv = m.lv; if (m.n) q.n = String(m.n).slice(0, 12);
  if (m.sw && m.sw[4] !== q.swId && WTYPES[m.sw[0]]) { q.swId = m.sw[4]; q.swing = { type: m.sw[0], ang: m.sw[1], col: m.sw[2], dur: m.sw[3], t: 0 }; }
  q.pr = m.pr || null;
  if (m.mi && MF[m.mi[0]]) { const a = m.mi; let r = CO.RM; if (!r || dist(r.x, r.y, a[1], a[2]) > 120) r = CO.RM = { isMin: true, x: a[1], y: a[2], t: 0 }; r.f = a[0]; r.tx = a[1]; r.ty = a[2]; r.face = a[3]; r.atkT = a[4] ? .15 : 0; r.z = a[5]; r.fr = a[6]; } else CO.RM = null;
  if (CO.role === 'host' && m.pb) setPB(m.pb);
}
function snapshot() {
  const q = CO.R, near = (x, y, r) => DUN || !q || dist(x, y, q.x, q.y) < r;
  const en = enemies.filter(e => !e.dead && e.hp > 0 && near(e.x, e.y, 26 * 16)).slice(0, 40).map(e => [e.id, e.k, e.lvl, Math.round(e.x), Math.round(e.y), Math.ceil(e.hp), e.max, e.face, Math.round(e.z || 0), e.st, e.hurt > 0 ? 1 : 0, (e.elite ? 1 : 0) | (e.key ? 2 : 0) | (e.slow > 0 ? 4 : 0) | (e.burn > 0 ? 8 : 0) | (e.fly ? 16 : 0), e.r]);
  const b = boss && boss.hp > 0 ? [boss.id, boss.b.id, Math.round(boss.x), Math.round(boss.y), Math.ceil(boss.hp), boss.max, boss.face, Math.round(boss.z || 0), boss.st, boss.hurt > 0 ? 1 : 0, Math.round((boss.wt || 0) * 100) / 100, boss.furia ? 1 : 0, boss.phase || 1] : 0;
  const pr = projs.filter(p => near(p.x, p.y, 22 * 16)).slice(0, 90).map(p => [Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), p.r, p.col, p.owner === 'e' ? 1 : 0]);
  const dr = drops.filter(d => !d.got && near(d.x, d.y, 26 * 16)).slice(0, 40).map(d => { if (!d.nid) d.nid = ++NID; return [d.nid, Math.round(d.x), Math.round(d.y), d.kind, d.kind === 'gold' ? d.v : d.kind === 'item' ? d.id : 0]; });
  const m = Object.assign(myState(), { t: 'ws', en, b, pr, dr, dz: DUN ? [DUN.z, DUN.fl, DUN.seed] : 0, dret: DUN ? DUN.ret : 0, key: DUN && DUN.key ? 1 : 0, el: DUN && DUN.elite ? 1 : 0, pb: Object.keys(S.bosses), tm: Math.round(S.time * 10) / 10 });
  if (MARKS.length) m.mk = MARKS.filter(k => k.t > 0).map(k => [Math.round(k.x), Math.round(k.y), k.r, Math.round(k.t * 100) / 100, k.t0, k.col]);
  if (CO.fx.length) { m.fx = CO.fx.slice(0, 30); CO.fx = []; }
  if (CO.br.length) { m.br = CO.br; CO.br = []; }
  return m;
}
function coopTick() {
  if (CO.on && performance.now() - CO.lastRx > 12000) { coopLost(); return; }
  if (!CO.conn || !CO.conn.open) return;
  if (!CO.on || !started || !S) return;
  const dc = CO.conn.dataChannel; if (dc && dc.bufferedAmount > 200000) return;
  coopSend(CO.role === 'host' ? snapshot() : myState());
}
// número de daño del anfitrión que también ve el invitado
const _num = num;
num = function (x, y, txt, col) { _num(x, y, txt, col); if (CO.on && CO.role === 'host' && !CO.muteFx && CO.fx.length < 60) CO.fx.push([Math.round(x), Math.round(y), txt, col]); };

// ---------- mensajes ----------
function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  const t = m.t;
  if (t === 'full') { coopFail('Esa sala ya tiene dos jugadores.'); return; }
  if (t === 'hi') { if (!CO.on) coopStart(m); return; }
  if (t === 'give') { if (CO.on) coopGot(m); return; }
  if (!CO.on) return;
  if (t === 'bye') { coopEnd((CO.R ? CO.R.n : 'Tu compañero') + ' salió del cooperativo.'); return; }
  if (t === 'st') { readState(m); return; }
  if (t === 'ws' && CO.role === 'guest') { applyWorld(m); return; }
  if (CO.role === 'host') {
    if (t === 'hit') hostHit(m);
    else if (t === 'pick') hostPick(m);
    else if (t === 'barrel') { const i = idx(m.x | 0, m.y | 0); if (inb(m.x | 0, m.y | 0) && O[i] === 21) breakBarrel(m.x | 0, m.y | 0); else if (inb(m.x | 0, m.y | 0) && O[i] === 26) breakCrack(m.x | 0, m.y | 0); }
    else if (t === 'req') {
      if (m.k === 'down') { if (DUN && DUN.key && !P.dead) { DUN.fl++; DUN.key = false; startFloor(); } else coopSend({ t: 'msg', s: 'La escalera está cerrada. Un monstruo de este piso tiene la llave' }); }
      else if (m.k === 'up') toast(CO.R.n + ' quiere salir de la mazmorra. Usa la escalera de salida si estás de acuerdo');
      else if (m.k === 'dun' && DNAMES[m.z]) toast(CO.R.n + ' quiere entrar a ' + DNAMES[m.z] + '. Ve a la entrada y entra: tu compañero irá contigo');
    }
    return;
  }
  // invitado
  if (t === 'hurt') { if (!P.dead) hurtPlayer(+m.d || 1, +m.fx || P.x, +m.fy || P.y); }
  else if (t === 'kill') { if (m.k && EN[m.k]) { questKill(m.k); bestKill(m.k); } const xp = Math.max(0, m.xp | 0); addXP(xp); addWXP(W(), Math.round(xp * .8)); addMXP(Math.round(xp * .6)); S.kills++; }
  else if (t === 'got') guestGot(m);
  else if (t === 'gone') delete CO.pend[m.id];
  else if (t === 'boss') guestBoss(m.id);
  else if (t === 'msg' && m.s) toast(String(m.s).slice(0, 120));
}
function hostHit(m) {
  const e = m.b ? (boss && boss.id === m.id ? boss : null) : enemies.find(x => x.id === m.id);
  if (!e || e.hp <= 0 || e.dead || e.invul > 0) return;
  const d = Math.max(1, Math.min(99999, m.d | 0));
  e.hp -= d; e.hurt = .14; e.kx += clamp(+m.kx || 0, -400, 400); e.ky += clamp(+m.ky || 0, -400, 400);
  if (m.bu > 0) { e.burn = 2; e.burnD = +m.bu; e.burnT = .5; } if (m.sl) e.slow = 2;
  CO.muteFx = true; num(e.x, e.y - e.r * 2 - 6 - (e.z || 0), String(d), '#cfe8ff'); CO.muteFx = false; burst(e.x, e.y - e.r - (e.z || 0), '#ffffff', 4, 40);
  if (e.hp <= 0) killEnemy(e);
}
function hostPick(m) {
  const d = drops.find(x => x.nid === m.id && !x.got);
  if (!d) { coopSend({ t: 'gone', id: m.id }); return; }
  d.got = true; coopSend({ t: 'got', id: m.id, k: d.kind, v: d.v, it: d.id });
  if (d.kind === 'key' && DUN) { DUN.key = true; toast(CO.R.n + ' encontró la llave. Ya pueden bajar', 'evo'); }
}
function guestGot(m) {
  delete CO.pend[m.id]; drops = drops.filter(d => d.nid !== m.id);
  if (m.k === 'key') { if (DUN) DUN.key = true; sfx('chest'); toast('¡Tienes la llave! Busca la escalera para bajar', 'evo'); }
  else if (m.k === 'gold') { S.gold += Math.round(Math.max(0, m.v | 0) * (1 + gearStat('gold') / 100)); sfx('coin'); }
  else if (m.k === 'item' && ITEMS[m.it]) { addItem(m.it); sfx('item'); toast('Obtuviste: ' + ITEMS[m.it].n); }
}
function guestBoss(id) {
  const b = bossById(id); if (!b) return;
  const e = boss && boss.b === b ? boss : mkBoss(b, P.x, P.y);
  bossDefeated(e);
}
function bossById(id) { return id === FINALB.id ? FINALB : BOSSES.find(x => x.id === id) || secretById(id); }
function applyWorld(m) {
  readState(m); setPB(m.pb); if (m.tm != null) CO.htime = m.tm;
  // mazmorra: seguir al anfitrión
  const hd = m.dz ? m.dz.join(',') : '', gd = DUN ? [DUN.z, DUN.fl, DUN.seed].join(',') : '';
  if (hd !== gd) {
    if (m.dz) { const [z, fl, seed] = m.dz; if (!DFL[z - 1]) return; DUN = { z, fl, key: false, ret: m.dret || [P.x, P.y], elite: false, seed, guest: true }; CO.pend = {}; buildFloor(); toast('Con ' + CO.R.n + ' en ' + DNAMES[z] + ', piso ' + fl); }
    else { DUN = null; enemies = []; projs = []; drops = []; boss = null; $('bossbar').classList.add('hidden'); placeNear(m.x, m.y); saveGame(); }
  }
  if (DUN) { DUN.key = !!m.key; DUN.elite = !!m.el; }
  // enemigos
  const old = new Map(enemies.map(e => [e.id, e]));
  enemies = (m.en || []).filter(a => EN[a[1]]).map(a => {
    let e = old.get(a[0]); if (!e) { e = mkEnemy(a[1], a[2], a[3], a[4]); e.id = a[0]; e.t = Math.random() * 3; }
    e.tx = a[3]; e.ty = a[4]; e.hp = a[5]; e.max = a[6]; e.face = a[7]; e.z = a[8]; e.st = a[9]; if (a[10]) e.hurt = Math.max(e.hurt, .12);
    const f = a[11]; e.elite = !!(f & 1); e.key = !!(f & 2); e.slow = f & 4 ? 1 : 0; e.burn = f & 8 ? 1 : 0; e.fly = !!(f & 16); e.r = a[12]; e.dun = !!DUN; return e;
  });
  // jefe
  if (m.b) {
    const bb = bossById(m.b[1]);
    if (bb && (!boss || boss.id !== m.b[0])) {
      boss = mkBoss(bb, m.b[2], m.b[3]); boss.id = m.b[0]; boss.x = m.b[2]; boss.y = m.b[3];
      $('bossbar').classList.remove('hidden'); $('bossN').textContent = bb.n + ' · Nv ' + bb.lv; banner(bb.n, bb === FINALB ? 'El eco sin alba' : bb.secret ? 'Guardián secreto' : 'Guardián corrompido'); setMusic(musBoss(bb)); sfx('boom'); shake = .4;
    }
    if (boss) { boss.tx = m.b[2]; boss.ty = m.b[3]; boss.hp = m.b[4]; boss.max = m.b[5]; boss.face = m.b[6]; boss.z = m.b[7]; boss.st = m.b[8]; if (m.b[9]) boss.hurt = Math.max(boss.hurt, .12); boss.wt = m.b[10]; if (m.b[11] && !boss.furia) { boss.furia = true; banner(boss.b.n, '¡Furia!'); } const ph = m.b[12] || 1; if (ph > (boss.phase || 1)) { banner(boss.b.n, ph === 2 ? 'Segunda fase' : 'Última fase'); shake = .5; $('bossN').textContent = boss.b.n + ' · Nv ' + boss.b.lv + ' · Fase ' + ph; } boss.phase = ph; }
  } else if (boss) { boss = null; $('bossbar').classList.add('hidden'); setMusic(DUN ? musDun() : ZONES[ZK[Math.max(0, curZone)]] ? ZONES[ZK[Math.max(0, curZone)]].mus : 'pueblo'); }
  // proyectiles: los míos quedan, los del anfitrión se reemplazan
  projs = projs.filter(p => p.owner === 'p').concat((m.pr || []).map(a => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], r: a[4], col: a[5], owner: a[6] ? 'e' : 'x', life: .4, dmg: 0 })));
  // botín
  const od = new Map(drops.map(d => [d.nid, d]));
  drops = (m.dr || []).filter(a => !CO.pend[a[0]] && (a[3] !== 'item' || ITEMS[a[4]])).map(a => {
    let d = od.get(a[0]); if (!d) { d = { nid: a[0], x: a[1], y: a[2], kind: a[3], t: 0, z: 0, vz: 0 }; if (a[3] === 'gold') d.v = a[4]; else if (a[3] === 'item') d.id = a[4]; }
    else if (!d.req) { d.x = a[1]; d.y = a[2]; }
    return d;
  });
  for (const [x, y, txt, col] of m.fx || []) _num(x, y, String(txt).slice(0, 8), col);
  for (const [x, y] of m.br || []) if (inb(x, y) && (O[idx(x, y)] === 21 || O[idx(x, y)] === 26)) { const cr = O[idx(x, y)] === 26; O[idx(x, y)] = 0; burst(x * 16 + 8, y * 16 + 8, cr ? '#8a7a6c' : '#a06a34', 14, 70); if (cr) toast('¡Se abrió una sala secreta!', 'evo'); }
  MARKS = (m.mk || []).map(a => ({ x: a[0], y: a[1], r: a[2], t: a[3], t0: a[4], col: a[5], done: false }));
}
// ---------- cada cuadro ----------
function coopFrame(dt) {
  const q = CO.R; if (!q) return;
  const k = 1 - Math.exp(-dt * 14);
  q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k;
  if (q.moving && q.roll <= 0) { q.ft += dt * 9; q.fr = (q.ft | 0) % 4; } else { q.fr = 0; q.ft = 0; }
  if (q.swing) { q.swing.t += dt; if (q.swing.t >= q.swing.dur) q.swing = null; }
  q.inv -= dt; q.hurt -= dt;
  const r = CO.RM; if (r) { r.t += dt; r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; }
  if (CO.role === 'guest') {
    if (CO.htime != null) CO.htime += dt;
    for (const e of enemies) {
      e.t += dt; e.hurt -= dt; if (e.tx == null) continue;
      if (dist(e.x, e.y, e.tx, e.ty) > 64) { e.x = e.tx; e.y = e.ty; } else { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; }
      if (Math.abs(e.tx - e.x) > 1) e.face = e.tx < e.x ? -1 : 1;
    }
    if (boss && boss.tx != null) {
      boss.t += dt; boss.hurt -= dt;
      if (dist(boss.x, boss.y, boss.tx, boss.ty) > 80) { boss.x = boss.tx; boss.y = boss.ty; } else { boss.x += (boss.tx - boss.x) * k; boss.y += (boss.ty - boss.y) * k; }
      if (boss.b.kind === 'serpent') { boss.trail.unshift([boss.x, boss.y]); if (boss.trail.length > 60) boss.trail.pop(); }
      if (boss.hp > 0) setW('bossF', boss.hp / boss.max);
    }
  }
}
function coopHud() {
  const box = $('coopHud'), tag = $('coTag'), q = CO.on && CO.R;
  box.classList.toggle('hidden', !q); if (!q) { tag.classList.add('hidden'); return; }
  setTxt('coopHud', q.n + ' · Nv ' + q.lv + ' · ' + (q.dead ? 'caído' : q.hp + '/' + q.mh));
  const sx = innerWidth / view.w, sy = innerHeight / view.h, X = (q.x - cam.x) * sx, Y = (q.y - 30 - cam.y) * sy;
  const vis = X > -40 && X < innerWidth + 40 && Y > -20 && Y < innerHeight + 20 && !menuOpen;
  tag.classList.toggle('hidden', !vis);
  if (vis) { setTxt('coTag', q.n); tag.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px) translate(-50%,-100%)`; }
}
