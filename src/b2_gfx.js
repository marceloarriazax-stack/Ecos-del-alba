// ================= gráficos extra: armas, mazmorras, contornos =================
function shade(hex, f) { const v = parseInt(hex.slice(1), 16); let r = v >> 16, g = v >> 8 & 255, b = v & 255; const t = f < 0 ? 0 : 255, k = Math.abs(f); r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
function nodeCols(n) {
  if (n.tier === 0) return ['#c9cfd6', '#8a5a2c'];
  const ks = ELS.filter(k => n.gain[k]).sort((a, b) => n.gain[b] - n.gain[a]);
  if (!ks.length) return ['#e6edf3', '#9aa4b0'];
  if (ks.length >= 5) return ['#fff1b8', '#e8a0ff'];
  return [ELC[ks[0]], ks[1] ? ELC[ks[1]] : '#ffffff'];
}
const WSC = {}, WURLC = {};
const WANCH = { espada: [4, 12], hacha: [4, 12], lanza: [5, 11], baculo: [5, 12], daga: [4, 12], estoque: [4, 12], mandoble: [4, 12], hachadoble: [4, 12], alabarda: [5, 11], martillo: [4, 12], guadana: [5, 11], arco: [5, 11], ballesta: [5, 11] };
function wSprite(id) {
  if (WSC[id]) return WSC[id];
  const n = WEAP[id], t = n.tier, [mc, ac] = nodeCols(n), c = mk(16, 16), P = painter(c, 900 + n.i);
  const dk = shade(mc, -.45), lt = shade(mc, .45), gold = t >= 2 ? '#e0b040' : t === 1 ? '#9aa4b0' : '#8a5a2c', wood = t >= 3 ? '#4a3a5a' : '#7a4e2c';
  if (n.type === 'espada') {
    const L = 5 + t * 2;
    for (let k = 1; k <= L; k++) { const x = 4 + k, y = 11 - k; if (x > 15 || y < 0) break; P.p(x, y, mc); P.p(x - 1, y, lt); if (t >= 2) P.p(x, y + 1, dk); }
    P.p(Math.min(15, 4 + L), Math.max(0, 11 - L), '#ffffff');
    const g = 1 + (t >= 2 ? 1 : 0) + (t >= 4 ? 1 : 0); for (let k = 1; k <= g; k++) { P.p(4 - k + 1, 11 - k + 1 - 1, gold); P.p(4 + k, 11 + k - 1 + 1, gold); }
    P.p(4, 11, gold); P.p(3, 12, '#5a3a22'); P.p(2, 13, '#5a3a22'); P.p(1, 14, t >= 3 ? ac : gold);
  } else if (n.type === 'hacha') {
    for (let k = 0; k < 11; k++) { P.p(2 + k * .8, 14 - k, wood); }
    const s = 2 + t, cx = 10, cy = 5;
    for (let dy = -s; dy <= s; dy++) { const w = Math.round((s + 1) * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((s + .5) * (s + .5))))); for (let dx = 1; dx <= w; dx++) { const x = cx + dx, y = cy + dy; if (x > 15 || y < 0 || y > 15) continue; P.p(x, y, dx === w ? lt : dx < 2 ? dk : mc); } }
    if (t >= 2) for (let k = 1; k <= 2 + (t >> 1); k++) P.p(cx - k, cy - (k >> 1), ac);
    if (t >= 4) { P.p(cx, cy - s - 1, '#ffffff'); P.p(cx + 2, cy + s + 1, '#ffffff'); }
  } else if (n.type === 'lanza') {
    for (let k = 0; k < 12; k++) P.p(1 + k, 15 - k, k > 9 ? gold : wood);
    const tl = 3 + (t >= 2 ? 1 : 0); for (let k = 0; k < tl; k++) { P.p(12 + k, 3 - k, k === tl - 1 ? '#ffffff' : mc); P.p(12 + k, 4 - k, dk); P.p(11 + k, 3 - k, lt); }
    if (t >= 1) { P.p(10, 3, ac); P.p(13, 6, ac); }
    if (t >= 3) { P.p(9, 2, ac); P.p(14, 7, ac); P.p(8, 6, mc); P.p(7, 7, mc); }
  } else if (n.type === 'daga') {
    const L = 3 + t;
    for (let k = 1; k <= L; k++) { const x = 5 + k, y = 10 - k; P.p(x, y, mc); P.p(x - 1, y, lt); if (t >= 2 && k > 1) P.p(x, y + 1, dk); }
    P.p(5 + L, 10 - L, '#ffffff'); P.p(5, 9, gold); P.p(6, 11, gold); P.p(5, 10, gold);
    P.p(4, 11, '#5a3a22'); P.p(3, 12, '#5a3a22'); P.p(2, 13, t >= 3 ? ac : '#3a2a1a');
    if (t >= 3) { P.p(4, 8, ac); P.p(7, 12, ac); }
  } else if (n.type === 'estoque') {
    const L = 8 + Math.min(3, t);
    for (let k = 1; k <= L; k++) { const x = 4 + k, y = 11 - k; if (x > 15 || y < 0) break; P.p(x, y, k > L - 2 ? '#ffffff' : lt); }
    P.ell(4, 11, 2, 2, gold); P.p(4, 11, mc); P.p(3, 12, '#5a3a22'); P.p(2, 13, '#5a3a22'); P.p(1, 14, t >= 3 ? ac : gold);
    if (t >= 2) { P.p(6, 10, ac); } if (t >= 4) { P.p(2, 9, ac); P.p(6, 13, ac); }
  } else if (n.type === 'mandoble') {
    const L = 8 + Math.min(3, t >> 1);
    for (let k = 1; k <= L; k++) { const x = 4 + k, y = 11 - k; if (x > 15 || y < 0) break; P.p(x, y, mc); P.p(x - 1, y, lt); P.p(x, y + 1, dk); P.p(x + 1, y + 1, k < L ? mc : dk); }
    P.p(Math.min(15, 5 + L), Math.max(0, 11 - L), '#ffffff');
    for (let k = -3; k <= 3; k++) P.p(4 + k, 11 + k, gold);
    P.p(3, 13, '#5a3a22'); P.p(2, 14, '#5a3a22'); P.p(1, 15, t >= 2 ? ac : gold);
    if (t >= 3) { P.p(7, 10, ac); P.p(9, 8, ac); }
  } else if (n.type === 'hachadoble') {
    for (let k = 0; k < 12; k++) P.p(2 + k * .8, 14 - k, wood);
    const s = 2 + Math.min(2, t), cx = 10, cy = 5;
    for (let dy = -s; dy <= s; dy++) { const w = Math.round((s + .5) * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((s + .5) * (s + .5))))); for (let dx = 1; dx <= w; dx++) { if (cx + dx <= 15 && cy + dy >= 0) P.p(cx + dx, cy + dy, dx === w ? lt : mc); if (cx - dx >= 0 && cy + dy >= 0) P.p(cx - dx, cy + dy, dx === w ? lt : dk); } }
    P.p(cx, cy, gold); if (t >= 3) { P.p(cx, cy - s - 1, ac); P.p(cx, cy + s + 1, ac); }
  } else if (n.type === 'alabarda') {
    for (let k = 0; k < 13; k++) P.p(1 + k, 15 - k, k > 10 ? gold : wood);
    P.p(14, 1, '#ffffff'); P.p(15, 0, mc);
    const s = 2 + (t >> 1); for (let dy = -s; dy <= s; dy++) for (let dx = 1; dx <= 3 + (t >= 2 ? 1 : 0) - Math.abs(dy) * .6; dx++) P.p(11 + dx, 4 + dy + dx, dx > 2 ? lt : mc);
    P.p(10, 3, dk); P.p(9, 4, dk); if (t >= 3) { P.p(8, 5, ac); P.p(13, 8, ac); }
  } else if (n.type === 'martillo') {
    for (let k = 0; k < 10; k++) P.p(2 + k * .8, 14 - k, wood);
    const hw = 3 + Math.min(1, t >> 1), cx = 10, cy = 6;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v <= 2; v++) { const x = cx + u + v, y = cy + u - v; if (x >= 0 && y >= 0 && x < 15 && y < 15) P.rect(x, y, 2, 2, Math.abs(u) === hw ? lt : v === 0 ? dk : mc); }
    if (t >= 2) { P.p(cx + 1, cy - 1, ac); P.p(cx + 2, cy - 1, ac); } if (t >= 4) { P.p(cx + hw + 2, cy + hw - 2, '#ffffff'); P.p(cx - hw, cy - hw, '#ffffff'); }
  } else if (n.type === 'guadana') {
    for (let k = 0; k < 13; k++) P.p(1 + k, 15 - k, wood);
    const L = 7 + Math.min(2, t >> 1); for (let k = 0; k < L; k++) { const a = k / L * 1.9, x = 13 - Math.sin(a) * 6 - k * .25, y = 1 + (1 - Math.cos(a)) * 3 + k * .2; P.p(x, y, k > L - 2 ? '#ffffff' : mc); P.p(x, y + 1, dk); }
    if (t >= 2) { P.p(13, 2, ac); P.p(12, 3, gold); } if (t >= 4) { P.p(5, 4, ac); P.p(4, 7, ac); }
  } else if (n.type === 'arco') {
    for (let k = -7; k <= 7; k++) { const u = k / 7, q = (1 - u * u) * 3.4, bx = 7 + k * .7 + q, by = 8 + k * .7 - q; P.p(bx, by, Math.abs(k) < 2 ? gold : t >= 2 ? mc : wood); P.p(bx - .6, by + .6, Math.abs(k) < 2 ? gold : t >= 2 ? dk : '#5a3a22'); if (t >= 3 && Math.abs(k) > 4) P.p(bx + 1, by - 1, ac); }
    for (let k = -6; k <= 6; k++) P.p(6.6 + k * .7, 8.4 + k * .7, '#e8e0c8');
    if (t >= 1) { P.p(12, 3, lt); } if (t >= 4) { P.p(3, 2, '#ffffff'); P.p(12, 13, '#ffffff'); }
  } else if (n.type === 'ballesta') {
    for (let k = 0; k < 10; k++) P.rect(2 + k, 13 - k, 1, 2, k < 4 ? '#5a3a22' : wood);
    for (let u = -5; u <= 5; u++) { P.p(11 + u, 4 + u, Math.abs(u) < 2 ? gold : mc); if (Math.abs(u) < 4) P.p(12 + u, 3 + u, Math.abs(u) < 2 ? gold : lt); }
    for (let u = -4; u <= 4; u++) P.p(9 + u * .9, 6 + u * .9 + Math.abs(u) * .3, '#e8e0c8');
    P.p(13, 1, '#ffffff'); P.p(12, 2, lt); if (t >= 3) { P.p(5, 10, ac); P.p(6, 9, ac); } if (t >= 4) { P.p(16 - 1, 9, '#ffffff'); P.p(6, 0, '#ffffff'); }
  } else {
    for (let k = 0; k < 10; k++) P.p(3 + k * .75, 15 - k, wood);
    const r = 1 + (t >= 2 ? 1 : 0) + (t >= 4 ? 1 : 0); P.ell(11, 4, r, r, mc); P.p(11 - 1, 3, '#ffffff');
    if (t >= 1) { P.p(11 - r - 1, 4, gold); P.p(11 + r + 1, 4, gold); P.p(11, 4 + r + 1, gold); }
    if (t >= 3) { P.p(11 - r - 2, 3, ac); P.p(11 + r + 2, 3, ac); P.p(11 - r - 2, 2, ac); P.p(11 + r + 2, 2, ac); }
    if (t >= 4) { P.p(11, 0, '#ffffff'); P.p(14, 1, '#ffffff'); }
  }
  WSC[id] = c; return c;
}
function wURL(id) { if (!WURLC[id]) { try { WURLC[id] = wSprite(id).toDataURL(); } catch (e) { WURLC[id] = ''; } } return WURLC[id]; }
let RUBBLE = null;
function genExtraSprites() {
  OSPR[19] = [0].map(() => { const c = mk(16, 16), P = painter(c, 950); P.rect(1, 1, 14, 14, '#1a1412'); for (let i = 0; i < 4; i++) { P.rect(2 + i, 2 + i * 3, 12 - i * 2, 2, shade('#7a6a5e', -i * .18)); } P.rect(0, 0, 16, 1, '#8a7a6c'); P.rect(0, 0, 1, 16, '#8a7a6c'); P.rect(15, 0, 1, 16, '#2a221e'); return { c, dx: 0, dy: 0 }; });
  OSPR[20] = [0].map(() => { const c = mk(16, 16), P = painter(c, 951); P.rect(1, 1, 14, 14, '#c9b88a'); for (let i = 0; i < 4; i++) P.rect(1, 2 + i * 3, 14, 2, shade('#e6d6a8', -i * .12)); P.rect(0, 0, 16, 1, '#fff2c8'); P.speck(['#fff6d8'], 6, 14, 6, 1, 1); return { c, dx: 0, dy: 0 }; });
  OSPR[21] = [0, 1].map(v => { const c = mk(12, 15), P = painter(c, 960 + v); P.ell(6, 13, 5, 1, 'rgba(0,0,0,.3)'); P.rect(1, 2, 10, 11, '#8a5a2c'); P.rect(1, 2, 3, 11, '#a06a34'); P.rect(9, 2, 2, 11, '#6e4826'); P.rect(1, 4, 10, 1, '#4a4a55'); P.rect(1, 10, 10, 1, '#4a4a55'); P.ell(6, 2, 5, 1, v ? '#b07c48' : '#9b6a3c'); return { c, dx: 2, dy: 2 }; });
  OSPR[22] = [0].map(() => {
    const c = mk(36, 34), P = painter(c, 970);
    P.ell(18, 31, 16, 2, 'rgba(0,0,0,.3)');
    P.rect(3, 8, 30, 24, '#8f8879'); P.speck(['#a29a8a', '#7d7668', '#b5ad9d'], 80, 30, 24, 3, 8);
    P.ell(18, 10, 15, 8, '#8f8879'); P.ell(18, 10, 13, 6, '#b5ad9d');
    for (let y = 12; y < 32; y += 5) { P.rect(3, y, 30, 1, '#6e685c'); }
    P.ell(18, 17, 8, 6, '#120c10'); P.rect(10, 17, 17, 15, '#120c10'); P.rect(12, 20, 13, 12, '#060406');
    P.rect(9, 9, 3, 3, '#e0b040'); P.rect(24, 9, 3, 3, '#e0b040'); P.p(18, 5, '#ffcf4a'); P.p(17, 6, '#ffcf4a'); P.p(19, 6, '#ffcf4a');
    P.rect(5, 14, 2, 4, '#5c9850'); P.rect(29, 20, 2, 5, '#5c9850');
    return { c, dx: -10, dy: -18 };
  });
  OSPR[24] = [0].map(() => { const c = mk(24, 26), P = painter(c, 980); P.ell(12, 23, 11, 2, 'rgba(0,0,0,.3)'); P.rect(3, 14, 18, 10, '#b5ad9d'); P.rect(3, 14, 18, 2, '#d6cfbf'); P.rect(1, 22, 22, 3, '#8f8879'); P.rect(6, 8, 12, 7, '#7a6a5e'); P.rect(5, 7, 14, 2, '#d9a13a'); P.rect(9, 17, 6, 4, '#8f8879'); P.p(11, 18, '#ffcf4a'); P.p(12, 18, '#ffcf4a'); return { c, dx: -4, dy: -10 }; });
  OSPR[25] = [0].map(() => { const c = mk(16, 20), P = painter(c, 985); P.ell(8, 18, 7, 2, 'rgba(0,0,0,.3)'); P.rect(4, 8, 8, 10, '#b5ad9d'); P.rect(4, 8, 2, 10, '#d6cfbf'); P.rect(2, 6, 12, 3, '#d6cfbf'); P.rect(2, 16, 12, 3, '#8f8879'); return { c, dx: 0, dy: -4 }; });
  { const c = mk(48, 50), P = painter(c, 990); P.ell(24, 47, 22, 3, 'rgba(0,0,0,.25)'); P.rect(3, 34, 42, 14, '#bfa882'); P.speck(['#a89474', '#d6c29a'], 40, 42, 14, 3, 34); P.rect(3, 26, 8, 22, '#d8c294'); P.rect(3, 26, 2, 22, '#7a5634'); P.rect(36, 30, 9, 18, '#d8c294'); P.rect(43, 30, 2, 18, '#7a5634'); for (let i = 0; i < 5; i++) P.rect(12 + i * 5, 36 + (i % 2) * 4, 7, 2, '#7a5634'); P.ell(16, 44, 4, 2, '#8d8a85'); P.ell(30, 45, 5, 2, '#6f6c68'); P.rect(20, 38, 9, 3, '#c0503a'); P.rect(22, 41, 6, 2, '#9b3e2c'); RUBBLE = { c, dx: 0, dy: -34 }; }
}
// ======= contorno oscuro alrededor de personajes =======
let NOSH = false; const OTS = {};
function outlined(x, y, size, draw, alpha) {
  if (!OTS[size]) OTS[size] = [mk(size, size), mk(size, size)];
  const [OT, OT2] = OTS[size];
  const tc = OT.getContext('2d'), oc = OT2.getContext('2d');
  tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, size, size);
  const ox = Math.round(x) - (size >> 1), oy = Math.round(y) - size + 10;
  tc.setTransform(1, 0, 0, 1, -ox, -oy);
  const m = ctx; ctx = tc; NOSH = true; try { draw(); } finally { ctx = m; NOSH = false; }
  oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, size, size); oc.drawImage(OT, 0, 0); oc.globalCompositeOperation = 'source-in'; oc.fillStyle = '#1c1220'; oc.fillRect(0, 0, size, size);
  const ga = ctx.globalAlpha; if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(OT2, ox - 1, oy); ctx.drawImage(OT2, ox + 1, oy); ctx.drawImage(OT2, ox, oy - 1); ctx.drawImage(OT2, ox, oy + 1);
  ctx.drawImage(OT, ox, oy); ctx.globalAlpha = ga;
}
