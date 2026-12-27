// ================= audio 8 bits =================
const AU = { ctx: null, music: true, sfx: true, mg: null, sg: null, cur: null, want: null, step: 0, nextT: 0, tracks: {}, nb: null };
const TRK = {
  pueblo: { bpm: 92, root: 60, mode: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], seed: 3, lead: 'square', dens: .5, drum: 0, arp: 1 },
  campo: { bpm: 124, root: 62, mode: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], seed: 7, lead: 'square', dens: .62, drum: 1, arp: 0 },
  bosque: { bpm: 104, root: 57, mode: [0, 2, 3, 5, 7, 9, 10], prog: [0, 6, 5, 6], seed: 12, lead: 'triangle', dens: .5, drum: 1, arp: 1 },
  ruinas: { bpm: 96, root: 62, mode: [0, 2, 3, 5, 7, 8, 10], prog: [0, 3, 5, 4], seed: 21, lead: 'square', dens: .45, drum: 1, arp: 0 },
  cueva: { bpm: 78, root: 52, mode: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 0, 6], seed: 33, lead: 'triangle', dens: .3, drum: 0, arp: 1 },
  cumbres: { bpm: 88, root: 65, mode: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 0, 4], seed: 41, lead: 'triangle', dens: .4, drum: 0, arp: 1 },
  mazmorra: { bpm: 84, root: 50, mode: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], seed: 61, lead: 'triangle', dens: .35, drum: 1, arp: 1 },
  jefe: { bpm: 150, root: 60, mode: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 0], seed: 55, lead: 'square', dens: .78, drum: 2, arp: 0 },
};
const midiF = m => 440 * Math.pow(2, (m - 69) / 12);
function degM(d, deg, oct) { const n = d.mode.length, o = Math.floor(deg / n); return d.root + d.mode[((deg % n) + n) % n] + 12 * (o + oct); }
function buildTrack(d) {
  const r = mulberry(d.seed), lead = [], bass = [], arp = [], drum = []; const motif = [[], []];
  for (let b = 0; b < 2; b++) { let hold = 0; for (let s = 0; s < 16; s++) { if (hold > 0) { hold--; motif[b].push(null); continue; } if (r() < d.dens * (s % 2 ? .55 : 1)) { const off = [0, 2, 4, 4, 7, 2, 0, 5][(r() * 8) | 0] + (r() < .2 ? 1 : 0); const len = r() < .3 ? 4 : r() < .5 ? 2 : 1; hold = len - 1; motif[b].push({ off, len }); } else motif[b].push(null); } }
  for (let b = 0; b < 4; b++) { const cd = d.prog[b]; for (let s = 0; s < 16; s++) {
    const m = motif[b % 2][s]; lead.push(m ? { m: degM(d, cd + m.off, 1), len: m.len } : null);
    bass.push(s % 4 === 0 || (d.drum === 2 && s % 2 === 0) ? { m: degM(d, cd + (d.drum === 2 && s % 4 === 2 ? 4 : 0), -1), len: d.drum === 2 ? 1 : 3 } : null);
    arp.push(d.arp && s % 2 === 0 ? { m: degM(d, cd + [0, 2, 4, 7][(s / 2) % 4], 0), len: 1 } : null);
    drum.push(d.drum ? (s % 8 === 0 ? 'k' : s % 8 === 4 ? 's' : (s % 2 === 0 || d.drum === 2) ? 'h' : null) : (s % 16 === 0 ? 'k' : null));
  } }
  return { lead, bass, arp, drum, d };
}
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => { }); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; addTracks(); AU.ctx = new C();
    const m = AU.ctx.createGain(); m.gain.value = .55; m.connect(AU.ctx.destination);
    AU.mg = AU.ctx.createGain(); AU.mg.gain.value = AU.music ? .13 : 0; AU.mg.connect(m);
    AU.sg = AU.ctx.createGain(); AU.sg.gain.value = AU.sfx ? .32 : 0; AU.sg.connect(m);
    const nb = AU.ctx.createBuffer(1, AU.ctx.sampleRate * .5, AU.ctx.sampleRate), dd = nb.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; AU.nb = nb;
    for (const k in TRK) AU.tracks[k] = buildTrack(TRK[k]);
    AU.nextT = AU.ctx.currentTime + .1;
    setInterval(auTick, 25);
  } catch (e) { AU.ctx = null; }
}
function tone(t, f, dur, type, vol, dest, f2) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .03); }
function noise(t, dur, vol, dest, hp) { const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter(); s.buffer = AU.nb; fl.type = 'highpass'; fl.frequency.value = hp || 1000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + .02); }
function auTick() {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  while (AU.nextT < c.currentTime + .15) {
    if (AU.want !== AU.cur && AU.step % 16 === 0) { AU.cur = AU.want; AU.step = 0; }
    const tr = AU.tracks[AU.cur];
    const sd = tr ? 60 / tr.d.bpm / 4 : .1;
    if (tr && AU.music) {
      const s = AU.step % 64, t = AU.nextT;
      const l = tr.lead[s]; if (l) tone(t, midiF(l.m), sd * l.len * .95, tr.d.lead, .22, AU.mg);
      const b = tr.bass[s]; if (b) tone(t, midiF(b.m), sd * b.len * .9, 'triangle', .45, AU.mg);
      const a = tr.arp[s]; if (a) tone(t, midiF(a.m + 12), sd * .8, 'square', .06, AU.mg);
      const dr = tr.drum[s]; if (dr === 'k') tone(t, 140, .12, 'sine', .7, AU.mg, 40); else if (dr === 's') noise(t, .1, .35, AU.mg, 1500); else if (dr === 'h') noise(t, .03, .12, AU.mg, 6000);
    }
    AU.nextT += sd; AU.step++;
  }
}
function setMusic(k) { AU.want = k; }
function sfx(n) {
  const c = AU.ctx; if (!c || !AU.sfx || c.state !== 'running') return; const t = c.currentTime, d = AU.sg;
  switch (n) {
    case 'swing': noise(t, .08, .25, d, 2500); break;
    case 'heavy': noise(t, .16, .35, d, 800); tone(t, 180, .12, 'square', .15, d, 80); break;
    case 'magic': tone(t, 880, .14, 'triangle', .3, d, 1500); break;
    case 'hit': tone(t, 300, .07, 'square', .25, d, 120); noise(t, .05, .2, d, 1200); break;
    case 'hurt': tone(t, 220, .2, 'sawtooth', .25, d, 70); break;
    case 'die': tone(t, 500, .15, 'square', .2, d, 60); noise(t, .12, .2, d, 600); break;
    case 'bossdie': for (let i = 0; i < 6; i++) { noise(t + i * .12, .2, .35, d, 300); tone(t + i * .12, 200 - i * 20, .2, 'square', .2, d, 50); } break;
    case 'coin': tone(t, 988, .06, 'square', .18, d); tone(t + .06, 1319, .12, 'square', .18, d); break;
    case 'item': [660, 880, 1100].forEach((f, i) => tone(t + i * .06, f, .1, 'triangle', .3, d)); break;
    case 'lvl': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(t + i * .08, f, .14, 'square', .2, d)); break;
    case 'wlvl': [784, 988, 1175].forEach((f, i) => tone(t + i * .07, f, .12, 'triangle', .35, d)); break;
    case 'evo': [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(t + i * .09, f, .3, 'square', .18, d); tone(t + i * .09, f / 2, .3, 'triangle', .3, d); }); break;
    case 'mat': tone(t, 600, .08, 'triangle', .3, d, 1200); noise(t, .1, .15, d, 3000); break;
    case 'roll': noise(t, .15, .2, d, 400); break;
    case 'chest': [440, 554, 659, 880].forEach((f, i) => tone(t + i * .08, f, .16, 'square', .2, d)); break;
    case 'heal': [523, 784, 1047].forEach((f, i) => tone(t + i * .1, f, .2, 'sine', .35, d)); break;
    case 'eshot': tone(t, 400, .1, 'square', .1, d, 250); break;
    case 'boom': tone(t, 90, .35, 'sine', .7, d, 30); noise(t, .25, .3, d, 200); break;
    case 'dead': [392, 330, 262, 196].forEach((f, i) => tone(t + i * .18, f, .25, 'triangle', .35, d)); break;
    case 'ui': tone(t, 700, .04, 'square', .12, d); break;
    case 'parry': tone(t, 1320, .12, 'triangle', .35, d, 1760); tone(t + .05, 1980, .18, 'sine', .25, d); noise(t, .06, .25, d, 4000); break;
    case 'block': tone(t, 520, .06, 'square', .15, d, 380); noise(t, .05, .2, d, 2500); break;
    case 'charged': tone(t, 660, .08, 'triangle', .3, d, 990); tone(t + .07, 990, .12, 'triangle', .3, d, 1320); break;
    case 'crit': tone(t, 260, .09, 'square', .3, d, 90); noise(t, .09, .3, d, 900); tone(t, 1200, .05, 'triangle', .2, d, 600); break;
  }
}
function setAudioPrefs() { if (AU.mg) AU.mg.gain.value = AU.music ? .13 : 0; if (AU.sg) AU.sg.gain.value = AU.sfx ? .32 : 0; try { localStorage.setItem('ecosAlba_audio', JSON.stringify({ m: AU.music, s: AU.sfx })); } catch (e) { } }

// ================= HUD, avisos y diálogos =================
let bannerT = null;
function banner(t, s) { const b = $('banner'); b.innerHTML = esc(t) + (s ? '<small>' + esc(s) + '</small>' : ''); b.style.opacity = 1; clearTimeout(bannerT); bannerT = setTimeout(() => b.style.opacity = 0, 2300); }
function toast(t, kind) { const box = $('toasts'); while (box.children.length > 3) box.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast'; if (kind === 'evo') d.style.borderColor = '#7de38f'; if (kind === 'lvl') d.style.borderColor = '#6fd6ff'; d.textContent = t; box.appendChild(d); setTimeout(() => d.remove(), 2700); }
const hc = {};
function setTxt(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
function setW(id, v) { v = Math.round(clamp(v, 0, 1) * 1000) / 10 + '%'; if (hc[id] !== v) { hc[id] = v; $(id).style.width = v; } }
let miniT = 0;
function hud(dt) {
  if (!S) return; const w = W(), n = node(w);
  setTxt('hLv', 'Nv ' + S.lvl); setW('hpF', S.hp / maxHp()); setTxt('hpT', Math.max(0, Math.ceil(S.hp)) + ' / ' + maxHp());
  setW('xpF', S.xp / xpNeed(S.lvl)); setTxt('hWn', n.name); setTxt('hWl', 'Nv ' + w.lvl + ' · ' + (w.dur > 0 ? w.dur + '/' + wMaxDur(w) : 'ROTA') + (w.pm ? ' · ' + w.pm + ' PM' : '')); { const hw = $('hW'); const col = w.dur <= 0 ? '#ff7a6a' : w.dur <= wMaxDur(w) * .2 ? '#ffb238' : ''; if (hc.hwc !== col) { hc.hwc = col; hw.style.color = col; } }
  setW('wxpF', w.lvl >= TMAXL[n.tier] ? 1 : w.xp / wNeed(w)); setTxt('hGold', S.gold + ' oro');
  setTxt('bPn', String((S.inv.pocion || 0) + (S.inv.elixir || 0)));
  setTxt('bA', P.near ? P.near.label : 'Atacar');
  if (boss) setW('bossF', boss.hp / boss.max);
  const hint = $('hint'); const showH = !touchUI && P.near && !paused; if (showH) setTxt('hint', 'Pulsa E o Espacio: ' + P.near.label); hint.classList.toggle('hidden', !showH);
  miniT -= dt; if (miniT <= 0) { miniT = .25; drawMini(); }
  coopHud();
  { const m = curMin(); setTxt('mHud', [m ? MF[m.f].n + ' · Nv ' + m.lvl : '', buffHud()].filter(Boolean).join(' · ')); }
}
let dq = [], dEnd = null, dlgOpen = false;
function dialog(pages, onEnd) { if (TALKN) { pages = friendPages(TALKN, pages.slice()); TALKN = null; } dq = pages.slice(); dEnd = onEnd || null; dlgOpen = true; input.atkHeld = false; showPage(); updPause(); }
function showPage() {
  const p = dq[0]; if (!p) { $('dlg').classList.add('hidden'); dlgOpen = false; updPause(); const f = dEnd; dEnd = null; if (f) f(); return; }
  $('dlg').classList.remove('hidden'); $('dlgName').textContent = p.n || ''; setPortrait(p.n); $('dlgText').textContent = p.t; const o = $('dlgOpts'); o.innerHTML = '';
  $('dlgMore').classList.toggle('hidden', !!p.o);
  if (p.o) p.o.forEach(([lab, fn], i) => { const b = document.createElement('button'); b.className = 'btn' + (i ? ' sec' : ''); b.textContent = lab; b.onclick = ev => { ev.stopPropagation(); dq = []; $('dlg').classList.add('hidden'); dlgOpen = false; dEnd = null; updPause(); sfx('ui'); if (fn) fn(); }; o.appendChild(b); });
}
function advDialog() { const p = dq[0]; if (!p || p.o) return; dq.shift(); sfx('ui'); showPage(); }
$('dlg').addEventListener('click', advDialog);

// ================= menú =================
let menuOpen = false, mTab = 'armas', menuW = 0, treeType = 'espada', menuNode = null, delArm = false;
function updPause() { paused = !started || menuOpen || dlgOpen; }
function tabs() { const t = [['armas', 'Armas'], ['arbol', 'Árbol'], ['equipo', 'Equipo'], ['esp', 'Espíritus'], ['bolsa', 'Bolsa'], ['heroe', 'Héroe'], ['mapa', 'Mapa']]; const th = townHere(); if (th >= 0) { t.push(['pueblo', 'Construir']); if (built(th, 'taller')) t.push(['forja', 'Forja']); } if (curZone === 0) t.push(['tienda', 'Tienda']); for (const x of XTABS) if (!x.when || x.when()) t.push([x.k, x.n]); t.push(['coop', 'Cooperativo'], ['ajustes', 'Ajustes']); return t; }
function openMenu(tab) {
  if (!started || P.dead) return; menuOpen = true; input.atkHeld = false; if (tab) mTab = tab; if ((mTab === 'tienda' && curZone !== 0) || ((mTab === 'pueblo' || mTab === 'forja') && townHere() < 0)) mTab = 'armas';
  menuW = clamp(menuW, 0, S.weapons.length - 1); if (tab === 'arbol' || !menuNode) { treeType = node(S.weapons[menuW]).type; menuNode = S.weapons[menuW].id; }
  delArm = false; $('menu').classList.remove('hidden'); renderMenu(); updPause(); sfx('ui');
}
function closeMenu() { GIFTN = null; menuOpen = false; $('menu').classList.add('hidden'); updPause(); }
function statRows(w) { const cap = TCAP[node(w).tier]; return ['atq', ...ELS].map(k => `<div class="stat"><span>${STN[k]}</span><div class="bar"><i style="width:${w.s[k] / cap * 100}%;background:${k === 'atq' ? '#c8ccd2' : ELC[k]}"></i></div><span>${w.s[k]}</span></div>`).join(''); }
function wCard(w, i) {
  const n = node(w), mx = TMAXL[n.tier], dom = domEl(w), ready = evoReady(w).length;
  return `<div class="card${i === S.eq ? ' eq' : ''}${i === menuW ? ' sel' : ''}"><div class="wname"><img class="wico" src="${wURL(w.id)}" alt="">${esc(n.name)}</div><div class="mut">${WTYPES[n.type].n} · ${TIERN[n.tier]}${i === S.eq ? ' · equipada' : ''}</div>
  <div class="stat"><span>Nivel ${w.lvl}/${mx}</span><div class="bar"><i style="width:${w.lvl >= mx ? 100 : w.xp / wNeed(w) * 100}%;background:#ffcf4a"></i></div><span>${w.pm} PM</span></div><div class="stat"><span>Desgaste</span><div class="bar"><i style="width:${w.dur / wMaxDur(w) * 100}%;background:${w.dur <= wMaxDur(w) * .2 ? '#ff7a6a' : '#9fd8ff'}"></i></div><span>${w.dur > 0 ? w.dur : 'rota'}</span></div>${statRows(w)}
  <div class="mut">Efecto: ${dom ? esc(EFX[dom]) : 'ninguno (llega a 20 en un elemento)'}${ready ? ' · <b style="color:#7de38f">puede evolucionar</b>' : ''}</div>
  <div class="btns">${i !== S.eq ? `<button class="btn" data-a="eq:${i}">Equipar</button>` : ''}${i !== menuW ? `<button class="btn sec" data-a="sel:${i}">Mejorar esta</button>` : ''}${w.dur < wMaxDur(w) && S.inv.polvo ? `<button class="btn sec" data-a="fix:${i}">Reparar (polvo)</button>` : ''}<button class="btn sec" data-a="tree:${i}">Ver en el árbol</button></div></div>`;
}
function evoBox(w) {
  const n = node(w); if (!n.children.length) return '<p class="mut">Esta arma ya alcanzó su forma legendaria.</p>';
  return n.children.map(cid => { const c = WEAP[cid], rows = reqCheck(w, cid), ok = rows.every(r => r.ok); return `<div class="card"><div class="wname"><img class="wico" src="${wURL(cid)}" alt="">${esc(c.name)}</div><div class="mut">${TIERN[c.tier]} · al evolucionar: ${matDesc(c.gain)}</div><ul class="req">${rows.map(r => `<li class="${r.ok ? 'y' : 'n'}">${r.ok ? '✓' : '✗'} ${STN[r.k]} ${r.need} (tienes ${r.have})</li>`).join('')}</ul>${ok ? `<button class="btn" data-a="evo:${cid}">Evolucionar</button>` : ''}</div>`; }).join('');
}
function tabArmas() {
  const w = S.weapons[menuW], mats = Object.keys(S.inv).filter(k => ITEMS[k].mat);
  return `<h2>Tus armas</h2><p class="mut">Cada arma sube de nivel al golpear y cada nivel da 1 punto de mejora (PM) para fundir un material. Cada golpe la desgasta: si se rompe pega muy flojo. Puedes llevar hasta ${MAXW} armas.</p>
  <div class="grid">${S.weapons.map(wCard).join('')}</div>
  <h3>Fundir materiales en ${esc(node(w).name)} · ${w.pm} PM disponibles</h3>
  ${mats.length ? `<div class="mats">${mats.map(k => `<div class="mat"><span><span class="dot" style="background:${matCol(ITEMS[k].mat)}"></span>${esc(ITEMS[k].n)} ×${S.inv[k]}<br><span class="mut">${matDesc(ITEMS[k].mat)}</span></span><button class="btn" data-a="mat:${k}" ${w.pm < 1 ? 'disabled' : ''}>Fundir</button></div>`).join('')}</div>` : '<p class="mut">No tienes materiales. Los sueltan algunos enemigos, salen de cofres y de mazmorras, y Tobin vende los básicos.</p>'}
  <h3>Evoluciones posibles de ${esc(node(w).name)}</h3><div class="grid">${evoBox(w)}</div>`;
}
function tabArbol() {
  const sel = S.weapons[menuW], cmp = node(sel).type === treeType ? sel : null;
  const own = S.weapons.map((w, i) => [w, i]).filter(([w]) => node(w).type === treeType);
  let lines = '', nodes = '';
  for (let i = 0; i < 14; i++) {
    const id = treeType + i, n = WEAP[id], x = TPOS[i][0] * 160, y = TPOS[i][1] * 58;
    for (const ch of n.children) { const c = WEAP[ch], x2 = TPOS[c.i][0] * 160, y2 = TPOS[c.i][1] * 58; const col = cmp && cmp.id === id ? (canEvolve(cmp, ch) ? '#7de38f' : '#7fb3ff') : (S.seen[id] && S.seen[ch] ? '#f0dfae' : '#3d4a4a'); lines += `<path d="M${x + 132} ${y + 25}H${x + 146}V${y2 + 25}H${x2}" stroke="${col}" stroke-width="2" fill="none"/>`; }
    let cls = 'node'; if (S.seen[id]) cls += ' seen'; if (cmp && cmp.id === id) cls += ' cur'; else if (cmp && node(cmp).children.includes(id)) cls += canEvolve(cmp, id) ? ' ok' : ' next'; if (menuNode === id) cls += ' pick';
    const rq = i === 0 ? 'Arma inicial' : Object.entries(n.req).map(([k, v]) => (k === 'lvl' ? 'Nv ' : STN[k].slice(0, 3) + ' ') + v).join(' · ');
    nodes += `<button class="${cls}" style="left:${x}px;top:${y}px" data-a="node:${id}"><img src="${wURL(id)}" alt=""><b>${esc(n.name)}</b>${rq}</button>`;
  }
  const n = WEAP[menuNode] && WEAP[menuNode].type === treeType ? WEAP[menuNode] : WEAP[treeType + '0'];
  let det = `<div class="card detail"><div class="wname"><img class="wico big" src="${wURL(n.id)}" alt="">${esc(n.name)}</div><div class="mut">${WTYPES[n.type].n} · ${TIERN[n.tier]} · nivel máximo ${TMAXL[n.tier]} · atributos hasta ${TCAP[n.tier]}</div>`;
  if (n.i === 0) det += `<p>${esc(WTYPES[n.type].d)}</p>`;
  else {
    det += `<p>Al evolucionar suma ${matDesc(n.gain)} y vuelve a nivel 1 conservando todo lo ganado.</p><p class="mut">Viene de: ${n.parents.map(p => esc(WEAP[p].name)).join(' o ')}</p>`;
    if (cmp && node(cmp).children.includes(n.id)) { const rows = reqCheck(cmp, n.id); det += `<ul class="req">${rows.map(r => `<li class="${r.ok ? 'y' : 'n'}">${r.ok ? '✓' : '✗'} ${STN[r.k]} ${r.need} (tu ${esc(node(cmp).name)}: ${r.have})</li>`).join('')}</ul>`; if (canEvolve(cmp, n.id)) det += `<button class="btn" data-a="evo:${n.id}">Evolucionar ahora</button>`; }
    else det += `<ul class="req">${Object.entries(n.req).map(([k, v]) => `<li>${STN[k]} ${v}</li>`).join('')}</ul>${cmp ? `<p class="mut">Tu ${esc(node(cmp).name)} no evoluciona directo a esta arma.</p>` : ''}`;
  }
  if (n.children.length) det += `<p class="mut">Evoluciona a: ${n.children.map(c => esc(WEAP[c].name)).join(', ')}</p>`;
  det += '</div>';
  return `<h2>Árbol evolutivo</h2><div class="btns" style="margin:0 0 6px">${Object.keys(WTYPES).map(t => `<button class="chip${t === treeType ? ' on' : ''}" data-a="ttype:${t}">${WTYPES[t].n}</button>`).join('')}</div>
  <div class="mut">${own.length ? 'Comparando con: ' : `Aún no tienes ningún arma de tipo ${WTYPES[treeType].n.toLowerCase()}. ${shopWhere(treeType)}`}${own.map(([w, i]) => `<button class="chip${i === menuW ? ' on' : ''}" style="margin:2px" data-a="tw:${i}">${esc(node(w).name)} Nv ${w.lvl}</button>`).join('')}</div>
  <div class="legend"><span class="lg-cur">tu arma</span><span class="lg-ok">lista para evolucionar</span><span class="lg-next">siguiente paso</span><span class="lg-seen">ya forjada</span><span class="lg-lock">por descubrir</span></div>
  <div class="treewrap"><div class="tree"><svg width="772" height="456">${lines}</svg>${nodes}</div></div>${det}`;
}
function tabBolsa() {
  const ks = Object.keys(S.inv), rel = RELICS.map((r, i) => S.relics[i + 1] ? `<div class="mat"><span><span class="dot" style="background:#ffe14a"></span>${esc(r.n)}<br><span class="mut">${esc(r.d)}</span></span></div>` : '').join('');
  const relH = `<h3>Objetos clave · ${relicCount()} de 5</h3>${rel ? `<div class="mats">${rel}</div>` : '<p class="mut">Aún no tienes reliquias. Hay una escondida en cada mazmorra.</p>'}`;
  if (!ks.length) return '<h2>Bolsa</h2><p class="mut">Tu bolsa está vacía.</p>' + relH;
  return relH + `<h2 style="margin-top:12px">Bolsa</h2><div class="mats">${ks.map(k => { const it = ITEMS[k]; return `<div class="mat"><span><span class="dot" style="background:${it.mat ? matCol(it.mat) : '#ff8a7a'}"></span>${esc(it.n)} ×${S.inv[k]}<br><span class="mut">${it.mat ? 'Material: ' + matDesc(it.mat) : esc(it.d)}</span></span>${it.heal || it.repair ? `<button class="btn" data-a="use:${k}">${it.repair ? 'Reparar arma' : 'Usar'}</button>` : ''}${it.sell && curZone === 0 ? `<button class="btn sec" data-a="sell:${k}">Vender ${it.sell}</button>` : ''}</div>`; }).join('')}</div>`;
}
function tabHeroe() {
  const t = Math.floor(S.time), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
  return `<h2>Nilo · nivel ${S.lvl}</h2><div class="grid"><div class="card"><div class="stat"><span>Vida</span><div class="bar"><i style="width:${S.hp / maxHp() * 100}%;background:#ff7a6a"></i></div><span>${Math.ceil(S.hp)}</span></div><div class="stat"><span>Experiencia</span><div class="bar"><i style="width:${S.xp / xpNeed(S.lvl) * 100}%;background:#6fd6ff"></i></div><span>${S.xp}</span></div>
  <p>Fuerza ${fuerza()} · Defensa ${defensa().toFixed(1)} · Oro ${S.gold}</p><p class="mut">Siguiente nivel en ${xpNeed(S.lvl) - S.xp} de experiencia. Enemigos vencidos: ${S.kills}. Tiempo de juego: ${h}h ${m}m.</p></div>
  <div class="card"><div class="wname">El camino del Alba</div><ul class="req">${BOSSES.map((b, i) => `<li class="${S.bosses[b.id] ? 'y' : 'n'}">${S.bosses[b.id] ? '✓' : '·'} ${esc(TOWNS[i].n)} · ${esc(DNAMES[i + 1])} (${DFL[i]} pisos, llegaste al ${Math.min(S.dun[i + 1] || 0, DFL[i])}) · ${esc(b.n)} · Nv ${b.lv} · reliquia ${S.relics[i + 1] ? '✓' : 'piso ' + RELICS[i].fl}</li>`).join('')}<li class="${S.bosses[FINALB.id] ? 'y' : 'n'}">${S.bosses[FINALB.id] ? '✓' : '·'} Santuario del Alba</li></ul><p class="mut">Fragmentos ${fragCount()} de 5 · Reliquias ${relicCount()} de 5</p></div></div>${ngBox()}`;
}
function tabMapa() { return `<h2>Mapa del valle</h2>${DUN ? '<p class="mut">Estás en una mazmorra. El mapa del valle muestra dónde entraste.</p>' : ''}<canvas id="mapC" width="${MW * 4}" height="${WH * 4}"></canvas><p class="mut">Amarillo: pueblo. Morado: mazmorra por superar. Verde: mazmorra superada. Rojo: sello cerrado. Blanco: tú. Lo que no has explorado sigue oscuro.</p>`; }
function drawBigMap() {
  const c = $('mapC'); if (!c) return; const m = c.getContext('2d'); m.imageSmoothingEnabled = false; m.drawImage(mapC, 0, 0, MW * 4, WH * 4); m.drawImage(fogC, 0, 0, MW * 4, WH * 4);
  m.font = 'bold 22px "Pixelify Sans",sans-serif'; m.textAlign = 'center';
  for (const z in ZONES) { }
  m.strokeStyle = '#000'; m.lineWidth = 2; GATES.forEach((g, k) => { if (!S.bosses[BOSSES[k].id]) { m.fillStyle = '#ff4a3a'; m.fillRect(g.x * 4 - 6, g.y * 4 - 6, 12, 12); m.strokeRect(g.x * 4 - 6, g.y * 4 - 6, 12, 12); } });
  TOWNS.forEach(t => { m.fillStyle = '#ffcf4a'; m.fillRect(t.x * 4 - 7, t.y * 4 - 7, 14, 14); m.strokeRect(t.x * 4 - 7, t.y * 4 - 7, 14, 14); });
  ENTR.forEach(e => { if (fogC && S.explored[(e.y >> 3) * CHW + (e.x >> 3)] === '1') { m.fillStyle = S.bosses[BOSSES[e.z - 1].id] ? '#7de38f' : '#c084ff'; m.beginPath(); m.arc(e.x * 4, e.y * 4, 7, 0, TAU); m.fill(); m.stroke(); } });
  const ppx = DUN ? DUN.ret[0] : P.x, ppy = DUN ? DUN.ret[1] : P.y; m.fillStyle = '#fff'; m.fillRect(ppx / 4 - 5, ppy / 4 - 5, 10, 10); m.strokeRect(ppx / 4 - 5, ppy / 4 - 5, 10, 10);
}
function shopWhere(t) { const s = SHOPW.find(x => WEAP[x[0]].type === t); return s ? 'Tobin la vende desde ' + TOWNS[s[2]].n + '.' : ''; }
function tabTienda() {
  return `<h2>Tienda de ${esc(TOWNS[shopTown()].npc[1][2])}</h2><p class="mut">Tienes ${S.gold} de oro. Tienda nivel ${shopLv() + 1} de 5${shopDisc() ? ', ' + Math.round(shopDisc() * 100) + '% de descuento por amistad y obras' : ''}. Comprar un arma nueva te deja explorar otra rama de su árbol. Hazte amigo del mercader y construye en el pueblo para que la tienda mejore: más descuento, Poción mayor y, más adelante, gemas raras.</p>
  <h3>Armas</h3><div class="mats">${SHOPW.filter(x => x[2] <= Math.max(0, TOWNMAP[idx(P.x / 16 | 0, P.y / 16 | 0)] - 1)).map(([id, pr]) => `<div class="mat"><span>${esc(WEAP[id].name)}<br><span class="mut">${WTYPES[WEAP[id].type].n} · ${sp(pr)} oro</span></span><button class="btn" data-a="buyw:${id}" ${S.gold < sp(pr) || S.weapons.length >= MAXW ? 'disabled' : ''}>Comprar</button></div>`).join('')}</div>
  ${SHOPW.some(x => x[2] > Math.max(0, TOWNMAP[idx(P.x / 16 | 0, P.y / 16 | 0)] - 1)) ? '<p class="mut">En los pueblos que siguen en el camino, Tobin vende más tipos de armas.</p>' : ''}
  <h3>Equipo</h3><div class="mats">${SHOPG.map(id => `<div class="mat"><span><span class="dot" style="background:${GEAR[id].col}"></span>${esc(GEAR[id].n)} · ${sp(GEAR[id].price)} oro<br><span class="mut">${SLOTN[GEAR[id].slot]}: ${gearDesc(id)}</span></span><button class="btn" data-a="buyg:${id}" ${S.gold < sp(GEAR[id].price) ? 'disabled' : ''}>Comprar</button></div>`).join('')}</div>
  <h3>Objetos y materiales</h3><div class="mats">${SHOP.concat(shopExtra()).map(k => { const it = ITEMS[k]; return `<div class="mat"><span><span class="dot" style="background:${it.mat ? matCol(it.mat) : '#ff8a7a'}"></span>${esc(it.n)} · ${itemPrice(k)} oro<br><span class="mut">${it.mat ? matDesc(it.mat) : esc(it.d)} · tienes ${S.inv[k] || 0}</span></span><button class="btn" data-a="buy:${k}" ${S.gold < itemPrice(k) ? 'disabled' : ''}>Comprar</button></div>`; }).join('')}</div>`;
}
function tabAjustes() {
  return `<h2>Ajustes</h2><div class="btns"><button class="btn${AU.music ? '' : ' sec'}" data-a="mus">Música: ${AU.music ? 'sí' : 'no'}</button><button class="btn${AU.sfx ? '' : ' sec'}" data-a="sfxt">Efectos: ${AU.sfx ? 'sí' : 'no'}</button><button class="btn sec" data-a="save">Guardar ahora</button><button class="btn sec" data-a="fire">Volver a la hoguera</button><button class="btn sec" data-a="rep">Mantener Atacar: ${CTL.rep ? 'repite' : 'carga'}</button><button class="btn${PERF.eco ? '' : ' sec'}" data-a="eco">Ahorro de batería: ${PERF.eco ? 'sí' : 'no'}</button></div>
  <p class="mut">Volver a la hoguera te lleva junto al fuego del último pueblo donde descansaste, sin perder nada. Úsalo si quedas atrapado.</p>
  <p class="mut">El ahorro de batería limita el juego a 30 imágenes por segundo, acerca un poco la cámara y quita contornos, brillos y parte de las partículas. Se nota menos fluido pero gasta menos y va más parejo en celulares.</p>
  <h3>Controles</h3><p>Pantalla táctil: arrastra en la mitad izquierda para moverte. Atacar sirve también para hablar y abrir cofres. Tres toques seguidos hacen un combo y el tercero pega más fuerte. Mantén Atacar hasta que brille y suelta para un golpe cargado (giro o disparo que atraviesa). Bloquear reduce el daño, y si lo tocas justo antes del golpe haces una parada: aturde al enemigo, devuelve proyectiles y tu siguiente ataque es un contraataque crítico. Rodar esquiva y Poción cura.</p><p>Teclado: WASD o flechas para moverte, Espacio o J para atacar e interactuar, F o U para bloquear, K o Mayús para rodar, Q para poción, Tab o I para el menú, M para la música.</p>
  <p class="mut">La partida se guarda sola cada minuto, al descansar en la fogata y al vencer a un guardián. Se guarda solo en este navegador. Si sales del juego dentro de una mazmorra, vuelves a su entrada.</p>
  ${!APP_OK ? '' : '<h3>App</h3>'}${!APP_OK ? '' : isApp() ? '<p class="mut">Estás jugando en la app instalada. Funciona sin internet, salvo el cooperativo.</p>' : `<p class="mut">Instala el juego para abrirlo desde un ícono, en pantalla completa y sin internet. Tu partida se mantiene.</p><div class="btns"><button class="btn${installEvt ? '' : ' sec'}" data-a="install">Instalar como app</button></div>`}
  ${saveBox()}<h3>Partida</h3><button class="btn sec" style="border-color:#ff7a6a" data-a="${delArm ? 'del2' : 'del'}">${delArm ? 'Toca otra vez para borrar todo' : 'Borrar partida'}</button>`;
}
function renderMenu() {
  $('tabs').innerHTML = tabs().map(([k, n]) => `<button class="${k === mTab ? 'on' : ''}" data-a="tab:${k}">${n}</button>`).join('');
  const f = { armas: tabArmas, arbol: tabArbol, bolsa: tabBolsa, heroe: tabHeroe, mapa: tabMapa, tienda: tabTienda, coop: tabCoop, esp: tabEsp, equipo: tabEquipo, pueblo: tabPueblo, forja: tabForja, ajustes: tabAjustes }[mTab] || (XTABS.find(x => x.k === mTab) || {}).f || tabArmas;
  const body = $('mBody'), st = body.scrollTop, tw = body.querySelector('.treewrap'), tsl = tw ? tw.scrollLeft : 0, tst = tw ? tw.scrollTop : 0;
  body.innerHTML = f(); body.scrollTop = st; const tw2 = body.querySelector('.treewrap'); if (tw2) { tw2.scrollLeft = tsl; tw2.scrollTop = tst; }
  if (mTab === 'mapa') drawBigMap();
}
function menuAct(a) {
  const [k, v] = a.split(':'); sfx('ui');
  if (k === 'tab') { mTab = v; delArm = false; if (v === 'arbol') { treeType = node(S.weapons[menuW]).type; menuNode = S.weapons[menuW].id; } $('mBody').scrollTop = 0; }
  else if (k === 'eq') { S.eq = +v; menuW = +v; toast('Equipaste ' + node(W()).name); }
  else if (k === 'sel') menuW = +v;
  else if (k === 'tree') { menuW = +v; treeType = node(S.weapons[menuW]).type; menuNode = S.weapons[menuW].id; mTab = 'arbol'; $('mBody').scrollTop = 0; }
  else if (k === 'mat') applyMat(S.weapons[menuW], v);
  else if (k === 'evo') { const w = S.weapons[menuW]; if (evolve(w, v)) { menuNode = v; } }
  else if (k === 'ttype') { treeType = v; const i = S.weapons.findIndex(w => node(w).type === v); if (i >= 0) menuW = i; menuNode = i >= 0 ? S.weapons[i].id : v + '0'; }
  else if (k === 'tw') { menuW = +v; menuNode = S.weapons[menuW].id; }
  else if (k === 'node') menuNode = v;
  else if (k === 'use') useItem(v, S.weapons[menuW]);
  else if (k === 'fix') useItem('polvo', S.weapons[+v]);
  else if (k === 'buy') { const it = ITEMS[v], pr = itemPrice(v); if (S.gold >= pr) { S.gold -= pr; addItem(v); sfx('coin'); toast('Compraste ' + it.n); } }
  else if (k === 'buyw') { const pr = sp(SHOPW.find(x => x[0] === v)[1]); if (S.gold >= pr && S.weapons.length < MAXW) { S.gold -= pr; S.weapons.push(newWeapon(v)); S.seen[v] = 1; sfx('chest'); toast('Compraste ' + WEAP[v].name + '. Equípala en Armas'); } }
  else if (k === 'mus') { AU.music = !AU.music; setAudioPrefs(); }
  else if (k === 'sfxt') { AU.sfx = !AU.sfx; setAudioPrefs(); }
  else if (k === 'save') { saveGame(); toast('Partida guardada'); }
  else if (k === 'rep') { CTL.rep = !CTL.rep; try { localStorage.setItem('ecosAlba_perf', JSON.stringify({ eco: PERF.eco, rep: CTL.rep })); } catch (e) { } }
  else if (k === 'eco') { PERF.eco = !PERF.eco; try { localStorage.setItem('ecosAlba_perf', JSON.stringify({ eco: PERF.eco, rep: CTL.rep })); } catch (e) { } resize(); snapCam(); }
  else if (k === 'coop') coopAct(v);
  else if (k === 'install') doInstall();
  else if (k === 'fire') { closeMenu(); goToFire(); return; }
  else if (XACTS[k]) XACTS[k](v);
  else if (SYSACTS.includes(k)) sysAct(k, v);
  else if (k[0] === 'm' && ['msel', 'mlead', 'mfeed', 'mnode', 'mevo'].includes(k)) espAct(k, v);
  else if (k === 'del') delArm = true;
  else if (k === 'del2') { try { localStorage.removeItem(SKEY); localStorage.removeItem(OLDKEY); } catch (e) { } location.reload(); return; }
  renderMenu();
}
$('mBody').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) menuAct(b.dataset.a); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) menuAct(b.dataset.a); });
$('mClose').onclick = closeMenu;
$('menuBtn').onclick = () => openMenu();

// ================= guardado =================
const SKEY = 'ecosAlba_v3', OLDKEY = 'ecosAlba_v1';
function saveGame() { if (!S) return; if (DUN) { S.x = DUN.ret[0]; S.y = DUN.ret[1]; } else if (!P.dead) { S.x = P.x; S.y = P.y; } try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { } }
function readSave() {
  try {
    const s = localStorage.getItem(SKEY); if (s) return JSON.parse(s);
    const o = localStorage.getItem(OLDKEY); if (!o) return null; const d = JSON.parse(o);
    // partida del mapa anterior: conserva nivel, armas y bolsa; el camino empieza de nuevo
    return { lvl: d.lvl, xp: d.xp, hp: d.hp, gold: d.gold, weapons: d.weapons, eq: d.eq, inv: d.inv, seen: d.seen, kills: d.kills, time: d.time, dalia: d.dalia, intro: false, migrated: true };
  } catch (e) { return null; }
}
function sanitize(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.weapons)) return null;
  const s = Object.assign(newSave(), d);
  s.weapons = s.weapons.filter(w => w && WEAP[w.id]).map(w => ({ id: w.id, lvl: w.lvl | 0 || 1, xp: +w.xp || 0, pm: w.pm | 0, dur: w.dur === undefined ? MAXDUR[WEAP[w.id].tier] : clamp(w.dur | 0, 0, MAXDUR[WEAP[w.id].tier]), s: Object.assign({ atq: 0, f: 0, h: 0, r: 0, v: 0, l: 0 }, w.s) }));
  if (!s.weapons.length) s.weapons = [newWeapon('espada0')];
  s.eq = clamp(s.eq | 0, 0, s.weapons.length - 1); for (const k in s.inv) if (!ITEMS[k]) delete s.inv[k];
  for (const k of ['dun', 'relics', 'bosses', 'chests', 'seen']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  s.spawn = clamp(s.spawn | 0, 0, TOWNS.length - 1);
  if (!s.gear || typeof s.gear !== 'object') s.gear = {}; for (const sl of ['armor', 'ring', 'amulet']) if (!GEAR[s.gear[sl]] || GEAR[s.gear[sl]].slot !== sl) s.gear[sl] = null; s.gearInv = Array.isArray(s.gearInv) ? s.gearInv.filter(id => GEAR[id]) : []; for (const k of ['builds', 'harv']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  if (!Array.isArray(s.minions)) s.minions = []; s.minions = s.minions.filter(m => m && MF[m.f]).map(m => ({ f: m.f, lvl: clamp(m.lvl | 0 || 1, 1, MLVLMAX), xp: Math.max(0, +m.xp || 0) })); if (!s.mseen || typeof s.mseen !== 'object') s.mseen = {}; s.mq = s.minions.length ? clamp(s.mq | 0, 0, s.minions.length - 1) : -1;
  const rg = inb(s.x / 16 | 0, s.y / 16 | 0) && s.y < WH * 16 ? cellReg(s.x / 16 | 0, s.y / 16 | 0) : -1, okReg = rg === 0 || (rg > 0 && s.bosses[BOSSES[rg - 1].id]);
  if (!okReg || !inb(s.x / 16 | 0, s.y / 16 | 0) || s.y >= WH * 16 || solidT(s.x / 16 | 0, s.y / 16 | 0)) { const t = TOWNS[s.spawn]; s.x = t.x * 16 + 8; s.y = (t.y + 2) * 16 + 8; }
  XSAN.forEach(f => f(s));
  return s;
}

// ================= entrada =================
let touchUI = false;
function enableTouch() { if (touchUI) return; touchUI = true; if (started) $('touch').classList.remove('hidden'); }
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) touchUI = true;
const KEYMAP = { KeyF: 'blk', KeyU: 'blk', Space: 'atk', KeyJ: 'atk', KeyE: 'atk', Enter: 'atk', KeyK: 'roll', ShiftLeft: 'roll', ShiftRight: 'roll', KeyL: 'roll', KeyQ: 'pot' };
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { if (e.code === 'Enter') e.target.blur(); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  auInit();
  if (dlgOpen) { if (['Space', 'Enter', 'KeyJ', 'KeyE'].includes(e.code) && !e.repeat) advDialog(); return; }
  if (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyI') { if (menuOpen) closeMenu(); else openMenu(); return; }
  if (e.code === 'KeyM') { AU.music = !AU.music; setAudioPrefs(); toast('Música: ' + (AU.music ? 'sí' : 'no')); return; }
  if (menuOpen || !started) return;
  input.keys[e.code] = true; const a = KEYMAP[e.code];
  if (a === 'atk') { if (!e.repeat) input.atk = true; input.atkHeld = true; } else if (a === 'blk') input.blk = true; else if (a === 'roll') input.roll = true; else if (a === 'pot' && !e.repeat) input.pot = true;
});
addEventListener('keyup', e => { input.keys[e.code] = false; if (KEYMAP[e.code] === 'atk') input.atkHeld = false; if (KEYMAP[e.code] === 'blk') input.blk = false; });
addEventListener('blur', () => { input.keys = {}; input.atkHeld = false; input.blk = false; input.mx = input.my = 0; });
// joystick táctil
let joyId = null, jbx = 0, jby = 0;
const jz = $('joyZone'), joy = $('joy'), knob = $('knob');
jz.addEventListener('pointerdown', e => { e.preventDefault(); auInit(); if (joyId !== null) return; joyId = e.pointerId; jbx = e.clientX; jby = e.clientY; joy.style.left = jbx + 'px'; joy.style.top = jby + 'px'; joy.style.opacity = 1; knob.style.transform = ''; try { jz.setPointerCapture(e.pointerId); } catch (er) { } });
jz.addEventListener('pointermove', e => { if (e.pointerId !== joyId) return; let dx = e.clientX - jbx, dy = e.clientY - jby; const L = Math.hypot(dx, dy), M = 42; if (L > M) { dx = dx / L * M; dy = dy / L * M; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.mx = dx / M; input.my = dy / M; if (Math.hypot(input.mx, input.my) < .18) input.mx = input.my = 0; });
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; input.mx = input.my = 0; joy.style.opacity = 0; };
jz.addEventListener('pointerup', joyEnd); jz.addEventListener('pointercancel', joyEnd);
function tbtn(id, down, up) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); auInit(); b.classList.add('on'); down(); }); const u = e => { b.classList.remove('on'); if (up) up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('pointerleave', u); b.addEventListener('contextmenu', e => e.preventDefault()); }
tbtn('bA', () => { if (dlgOpen) { advDialog(); return; } input.atk = true; input.atkHeld = true; }, () => { input.atkHeld = false; });
tbtn('bB', () => { input.roll = true; });
tbtn('bG', () => { if (dlgOpen) return; input.blk = true; }, () => { input.blk = false; });
tbtn('bP', () => { input.pot = true; });
addEventListener('touchstart', () => enableTouch(), { passive: true });
document.addEventListener('contextmenu', e => { if (e.target.closest('#touch')) e.preventDefault(); });

// ================= bucle principal =================
let last = 0;
function separate() {
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j]; if (a.fly || b.fly) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = a.r + b.r - 2;
    if (d < m) { const p = (m - d) / 2, ux = dx / d, uy = dy / d; moveE(a, -ux * p, -uy * p, 4); moveE(b, ux * p, uy * p, 4); }
  }
}
function zoneCheck() {
  const z = Z[idx(clamp(P.x / 16 | 0, 0, MW - 1), clamp(P.y / 16 | 0, 0, MH - 1))];
  if (z !== curZone) { curZone = z; if (z === 6) return; const zd = ZONES[ZK[z]], ti = TOWNMAP[idx(clamp(P.x / 16 | 0, 0, MW - 1), clamp(P.y / 16 | 0, 0, MH - 1))]; if (z === 0 && ti) banner(TOWNS[ti - 1].n, 'Un refugio seguro'); else banner(zd.n, zd.s); if (!boss) setMusic(zd.mus); if (menuOpen) renderMenu(); }
}
let expT = 0, fpsAcc = 0, fpsN = 0, fpsHint = false;
function frame(ts) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = ts; return; }
  if (PERF.eco && ts - last < 30) return;
  const raw = (ts - last) / 1000 || 0, rdt = Math.min(PERF.eco ? .07 : .05, raw); last = ts; T += rdt;
  let dt = rdt; if (HS > 0) { HS -= rdt; dt = rdt * .06; }
  if (started && !paused && !PERF.eco && !fpsHint && raw > 0 && raw < 1) { fpsAcc += raw; fpsN++; if (fpsN >= 240) { if (fpsAcc / fpsN > .026) { fpsHint = true; toast('Si el juego va lento, activa Ahorro de batería en Menú, Ajustes'); } fpsAcc = 0; fpsN = 0; } }
  const guest = CO.on && CO.role === 'guest', sim = started && (!paused || (CO.on && CO.role === 'host'));
  if (started && !paused) { S.time += dt; updPlayer(dt); updMinion(dt); }
  if (sim) {
    if (!guest) {
      for (const e of enemies) if (!e.dead) updEnemy(e, dt);
      enemies = enemies.filter(e => !e.dead);
      if (boss) updBoss(boss, dt);
      separate();
    }
    updProjs(dt); updDrops(dt);
    if (!guest) { spawnMgr(dt); bossMgr(); updMarks(dt); }
  }
  if (CO.on) coopFrame(dt);
  if (started && !paused) {
    zoneCheck(); updNpcs(dt); weatherTick(rdt);
    expT -= dt; if (expT <= 0) { expT = .5; explore(); }
    saveT += dt; if (saveT > 60) { saveT = 0; saveGame(); }
  }
  updParts(dt); sceneTick(rdt); shake = Math.max(0, shake - rdt);
  if (started) { const tx = (CAMT ? CAMT[0] : P.x) - view.w / 2, ty = (CAMT ? CAMT[1] : P.y - 8) - view.h / 2, k = 1 - Math.exp(-rdt * (CAMT ? 2.5 : 9)); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; clampCam(); }
  else { cam.x = CX * 16 - view.w / 2 + Math.sin(T * .07) * 160; cam.y = CY * 16 - view.h / 2 + Math.cos(T * .05) * 70; clampCam(); }
  render(); if (started) hud(dt);
}
function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  const s = Math.max(1, Math.round(Math.min(w, h) * dpr / (PERF.eco ? 175 : 205)));
  view.w = Math.ceil(w * dpr / s); view.h = Math.ceil(h * dpr / s); view.s = s;
  const c = $('c'); c.width = view.w; c.height = view.h; ctx.imageSmoothingEnabled = false;
  amb = [];
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveGame(); if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend().catch(() => { }); } else if (AU.ctx && started) AU.ctx.resume().catch(() => { }); });

// ================= inicio =================
function beginPlay(save) {
  auInit();
  S = save || newSave(); XSAN.forEach(f => f(S)); DUN = null; P.x = S.x; P.y = S.y; P.dead = false; P.inv = 1; S.hp = clamp(S.hp, 1, maxHp());
  applyGates(); applyFog(); explore(); started = true; curZone = -1; enemies = []; projs = []; drops = []; boss = null; MIN = null; MARKS = []; applyBuilds(); applyGearLook(); unstick();
  BOSSES.forEach((b, k) => { if (MBOSS[k] && S.bosses[b.id] && giveMin(MBOSS[k], true)) setTimeout(() => toast(MF[MBOSS[k] + '0'].n + ' se unió a ti por vencer a ' + b.n + '. Míralo en Menú, Espíritus', 'evo'), 1500 + k * 600); });
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); if (touchUI) $('touch').classList.remove('hidden');
  snapCam(); updPause(); zoneCheck();
  if (!S.intro) {
    S.intro = true;
    scene([
      ...STORY.intro.map(t => ({ n: 'Anciana Merel', t })),
      { n: 'Anciana Merel', t: 'Los caminos forman una ruta de cinco pueblos. Cada uno tiene su mazmorra, y el sello hacia el siguiente pueblo solo se rompe al liberar a su guardián.' },
      { n: 'Anciana Merel', t: 'En cada mazmorra hay también una reliquia de los antiguos forjadores. Las cinco son necesarias para reencender la Llama en el Santuario del Alba.' },
      ...(S.migrated ? [{ n: 'Anciana Merel', t: 'El valle cambió, pero tú conservas tu nivel, tus armas y tu bolsa. El camino empieza otra vez desde Alba.' }] : []),
      { n: 'Anciana Merel', t: touchUI ? 'Arrastra en la mitad izquierda de la pantalla para moverte. Toca Atacar para golpear, Rodar para esquivar y Poción para curarte.' : 'Muévete con WASD o las flechas. Espacio ataca y sirve para hablar, F bloquea, K o Mayús rueda y Q usa una poción. Tab abre el menú.' },
      { n: 'Anciana Merel', t: 'Un consejo de vieja guerrera: mantén Atacar para cargar un golpe fuerte, y bloquea justo cuando te vayan a golpear. Esa parada deja al enemigo aturdido y abierto a un contraataque.' },
      { n: 'Anciana Merel', t: 'Tu Espada de Rama crecerá contigo. Habla con Dalia, la herrera, para aprender a hacerla evolucionar.' },
      { n: 'Anciana Merel', t: 'Y no irás solo: te entrego a Guijarro, un pequeño gólem de piedra. Pelea a tu lado, crece contigo y puede evolucionar. Míralo en Menú, Espíritus.' },
      { n: 'Anciana Merel', t: 'Ten cuidado: los monstruos de ahora no perdonan. Esquiva rodando, cuida tus pociones y repara tu arma antes de que se rompa.' },
    ], null);
    giveMin('golem', true); saveGame();
  } else if (!S.minions.some(m => MF[m.f].type === 'golem')) setTimeout(() => toast('La Anciana Merel de Alba tiene un regalo para ti', 'evo'), 1200);
}
function showEnding() {
  const el = $('ending'); el.classList.remove('hidden');
  el.innerHTML = `<div class="panel" style="padding:20px;max-width:520px"><h2 style="font-size:30px">La Llama del Alba vuelve a arder</h2><p>Derrotaste a Umbra y reencendiste la Llama con los cinco fragmentos y las cinco reliquias. Los cinco pueblos están a salvo.</p><p class="mut">Nivel ${S.lvl} · ${S.kills} enemigos vencidos · ${Object.keys(S.seen).length} de 56 armas forjadas</p><p>Aún quedan armas legendarias por forjar en el árbol.</p><button class="btn" id="endOk">Seguir explorando</button></div>`;
  $('endOk').onclick = () => { el.classList.add('hidden'); saveGame(); };
}
function boot(hd) {
  ctx = $('c').getContext('2d');
  try { const a = JSON.parse(localStorage.getItem('ecosAlba_audio') || 'null'); if (a) { AU.music = a.m !== false; AU.sfx = a.s !== false; } } catch (e) { }
  try { const pf = JSON.parse(localStorage.getItem('ecosAlba_perf') || 'null'); if (pf) { PERF.eco = !!pf.eco; CTL.rep = !!pf.rep; } } catch (e) { }
  genWorld(); CHESTS.forEach(c => CHESTMAP[idx(c.x, c.y)] = c); findBuildSpots(); applyBuilds();
  genTiles(); genFringes(); genObjSprites(); genExtraSprites(); genSysSprites(); genLightSprites(); genMap(); initNpcs(); addNeighbors(); resize();
  const hot = hd && hd.save ? sanitize(hd.save) : null, ls = sanitize(readSave()), sv = hot || ls;
  const tc = $('tCont'); if (!sv) tc.classList.add('hidden'); else tc.textContent = 'Continuar (Nv ' + sv.lvl + ')';
  $('tNew').onclick = () => { if (sv && !$('tNew').dataset.sure) { $('tNew').dataset.sure = 1; $('tNew').textContent = 'Toca otra vez: se borra tu partida'; return; } beginPlay(null); };
  tc.onclick = () => beginPlay(sv);
  $('tInstall').onclick = () => doInstall(); updInstallBtn();
  $('tHelp').innerHTML = touchUI ? '<span>Mejor en horizontal. Arrastra a la izquierda para moverte.</span><span>Atacar, Bloquear, Rodar y Poción a la derecha.</span>' : '<span>WASD o flechas: moverse · Espacio: atacar y hablar · F: bloquear</span><span>K: rodar · Q: poción · Tab: menú · M: música</span>';
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => S ? { save: JSON.parse(JSON.stringify(Object.assign({}, S, DUN ? { x: DUN.ret[0], y: DUN.ret[1] } : { x: P.x, y: P.y }))) } : {});
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
