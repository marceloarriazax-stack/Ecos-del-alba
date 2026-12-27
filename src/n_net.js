// ======= copia de partida, reconexión del cooperativo e intercambio de objetos =======
// ---- copia de partida por código o archivo ----
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function zip(str, dir) {
  if (!window.CompressionStream) return null;
  const st = new Blob([str]).stream().pipeThrough(dir ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
async function saveCode() {
  saveGame(); const js = JSON.stringify(S), z = await zip(js).catch(() => null);
  return z ? 'EA1-' + b64e(z) : 'EA0-' + b64e(new TextEncoder().encode(js));
}
async function readCode(code) {
  code = String(code || '').replace(/\s+/g, ''); const p = code.slice(0, 4), body = code.slice(4);
  if (p === 'EA1-') { const u = await zip(b64d(body), true); return JSON.parse(new TextDecoder().decode(u)); }
  if (p === 'EA0-') return JSON.parse(new TextDecoder().decode(b64d(body)));
  if (code[0] === '{') return JSON.parse(code);
  throw new Error('code');
}
let SCODE = '', SMSG = '';
function askLoad(d) {
  const s = sanitize(d); if (!s) { SMSG = 'Esa copia no es una partida de Ecos del Alba.'; renderMenu(); return; }
  closeMenu();
  dialog([{ n: 'Copia de partida', t: 'Esta copia tiene a Nilo en nivel ' + s.lvl + ', con ' + s.gold + ' de oro y ' + Object.keys(s.bosses).length + ' guardianes vencidos. Si la cargas, reemplaza tu partida actual en este teléfono.', o: [['Cargar esta partida', () => { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { } S = null; location.reload(); }], ['Cancelar', null]] }]);
}
XACTS.svcode = async () => { try { SCODE = await saveCode(); SMSG = ''; try { await navigator.clipboard.writeText(SCODE); SMSG = 'Código copiado. Guárdalo en una nota o mándatelo por mensaje.'; } catch (e) { SMSG = 'Copia el código de abajo y guárdalo en una nota.'; } } catch (e) { SMSG = 'No se pudo crear el código.'; } renderMenu(); };
XACTS.svfile = async () => {
  saveGame(); const d = new Date(), name = 'ecos-del-alba-nv' + S.lvl + '-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json';
  const url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  SMSG = 'Se descargó ' + name + '. Guárdalo donde quieras.'; renderMenu();
};
XACTS.svload = () => { const el = document.getElementById('svIn'), v = el ? el.value.trim() : ''; if (!v) { SMSG = 'Pega primero un código de partida.'; renderMenu(); return; } readCode(v).then(askLoad).catch(() => { SMSG = 'Ese código no se pudo leer. Revisa que esté completo.'; renderMenu(); }); };
XACTS.svpick = () => { const f = document.getElementById('svFile'); if (f) f.click(); };
document.addEventListener('change', e => {
  if (e.target.id !== 'svFile' || !e.target.files || !e.target.files[0]) return;
  const r = new FileReader(); r.onload = () => { try { askLoad(JSON.parse(r.result)); } catch (er) { SMSG = 'Ese archivo no es una partida de Ecos del Alba.'; renderMenu(); } }; r.readAsText(e.target.files[0]);
});
function saveBox() {
  const inp = 'background:#0c141a;border:2px solid #f0dfae66;color:var(--ink);padding:6px 8px;font:12px monospace;width:100%;min-height:64px;user-select:text;-webkit-user-select:text;box-sizing:border-box';
  return `<h3>Copia de partida</h3><p class="mut">Guarda una copia para no perder tu partida o para pasarla a otro teléfono o navegador.</p>
  <div class="btns"><button class="btn" data-a="svcode:0">Copiar código</button>${APP_OK ? '<button class="btn sec" data-a="svfile:0">Descargar archivo</button>' : ''}</div>
  ${SCODE ? `<textarea readonly style="${inp}" onclick="this.select()">${esc(SCODE)}</textarea>` : ''}${SMSG ? `<p style="color:var(--acc)">${esc(SMSG)}</p>` : ''}
  <p class="mut">Para cargar una copia, pega el código o elige el archivo:</p><textarea id="svIn" placeholder="Pega aquí el código" style="${inp}"></textarea>
  <div class="btns"><button class="btn sec" data-a="svload:0">Cargar código</button>${APP_OK ? '<button class="btn sec" data-a="svpick:0">Elegir archivo</button>' : ''}</div>${APP_OK ? '' : '<p class="mut">En la versión de GitHub también puedes guardar y cargar la copia como archivo.</p>'}<input type="file" id="svFile" accept=".json,application/json" style="display:none">`;
}

// ---- reconexión automática ----
function coopLost() {
  const name = CO.R ? CO.R.n : 'tu compañero';
  if (CO.role === 'host') {
    clearInterval(CO.timer); CO.timer = 0; const c = CO.conn; CO.conn = null; try { if (c) c.close(); } catch (e) { }
    CO.on = false; CO.R = null; CO.RM = null; CO.pend = {}; CO.fx = []; CO.br = []; CO.pb = {}; applyGates();
    const open = CO.peer && !CO.peer.destroyed; CO.st = open ? 'waiting' : 'idle'; if (!open) CO.role = null;
    toast('Se cortó la conexión con ' + name + (open ? '. Tu sala ' + CO.code + ' sigue abierta para que vuelva' : ''), 'evo'); saveGame(); coopRefresh(); return;
  }
  const code = CO.code; coopEnd('Se cortó la conexión con ' + name + '. Intentando volver a la sala ' + code + '...');
  CO.reco = { code, n: 0 }; setTimeout(coopRetry, 2500);
}
function coopRetry() {
  const r = CO.reco; if (!r || CO.on || CO.st !== 'idle') return;
  if (r.n++ >= 6) { CO.reco = null; CO.err = 'No pude volver a la sala ' + r.code + '. Revisen su internet y vuelve a unirte.'; coopRefresh(); return; }
  CO.codeIn = r.code; coopJoin();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && CO.reco && CO.st === 'idle') setTimeout(coopRetry, 800); });
function recoBox() { return CO.reco ? `<p style="color:var(--acc)">Intentando volver a la sala ${esc(CO.reco.code)} (intento ${CO.reco.n} de 6)...</p><div class="btns"><button class="btn sec" data-a="coop:cancel">Dejar de intentar</button></div>` : ''; }

// ---- intercambio de objetos ----
let TRQ = 1;
function tradeBox() {
  const ks = Object.keys(S.inv).filter(k => S.inv[k] > 0);
  return `<h3>Dar objetos a ${esc(CO.R.n)}</h3><p class="mut">Lo que das sale de tu bolsa y llega a la de tu compañero. Para intercambiar, cada uno da lo suyo.</p>
  <div class="btns"><span class="mut">Cantidad:</span>${[1, 5].map(n => `<button class="btn${TRQ === n ? '' : ' sec'}" data-a="trq:${n}">${n}</button>`).join('')}<button class="btn sec" data-a="trg:50">Dar 50 de oro</button><button class="btn sec" data-a="trg:200">Dar 200 de oro</button></div>
  <div class="mats">${ks.map(k => `<div class="mat"><span>${esc(ITEMS[k].n)} ×${S.inv[k]}</span><button class="btn" data-a="tri:${k}">Dar</button></div>`).join('')}${S.gearInv.map((g, i) => `<div class="mat"><span>${esc(GEAR[g].n)}<br><span class="mut">Equipo guardado</span></span><button class="btn" data-a="trq2:${i}">Dar</button></div>`).join('')}</div>`;
}
XACTS.trq = v => { TRQ = +v === 5 ? 5 : 1; };
XACTS.tri = v => { if (!CO.on || !S.inv[v]) return; const n = Math.min(TRQ, S.inv[v]); S.inv[v] -= n; if (!S.inv[v]) delete S.inv[v]; coopSend({ t: 'give', k: 'item', id: v, n }); sfx('item'); toast('Le diste ' + ITEMS[v].n + (n > 1 ? ' ×' + n : '') + ' a ' + CO.R.n); saveGame(); };
XACTS.trg = v => { v = +v; if (!CO.on || S.gold < v) { toast('No te alcanza el oro'); return; } S.gold -= v; coopSend({ t: 'give', k: 'gold', n: v }); sfx('coin'); toast('Le diste ' + v + ' de oro a ' + CO.R.n); saveGame(); };
XACTS.trq2 = v => { const g = S.gearInv[+v]; if (!CO.on || !g) return; S.gearInv.splice(+v, 1); coopSend({ t: 'give', k: 'gear', id: g }); sfx('item'); toast('Le diste ' + GEAR[g].n + ' a ' + CO.R.n); saveGame(); };
function coopGot(m) {
  const who = CO.R ? CO.R.n : 'Tu compañero';
  if (m.k === 'item' && ITEMS[m.id]) { const n = clamp(m.n | 0, 1, 99); addItem(m.id, n); toast(who + ' te dio ' + ITEMS[m.id].n + (n > 1 ? ' ×' + n : ''), 'evo'); }
  else if (m.k === 'gold') { const n = clamp(m.n | 0, 0, 100000); S.gold += n; toast(who + ' te dio ' + n + ' de oro', 'evo'); }
  else if (m.k === 'gear' && GEAR[m.id]) { S.gearInv.push(m.id); toast(who + ' te dio ' + GEAR[m.id].n + '. Míralo en Menú, Equipo', 'evo'); }
  else return;
  sfx('item'); saveGame(); if (menuOpen) renderMenu();
}
