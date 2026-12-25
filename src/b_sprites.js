// ================= gráficos en píxeles =================
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function painter(c, seed) {
  const x = c.getContext('2d'); const r = mulberry(seed);
  const P = {
    x, r,
    p(px, py, col) { x.fillStyle = col; x.fillRect(Math.floor(px), Math.floor(py), 1, 1); },
    rect(px, py, w, h, col) { x.fillStyle = col; x.fillRect(Math.floor(px), Math.floor(py), Math.round(w), Math.round(h)); },
    ell(cx, cy, rx, ry, col) { x.fillStyle = col; for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); x.fillRect(Math.round(cx - w), Math.round(cy + yy), w * 2 + 1, 1); } },
    speck(cols, n, w = 16, h = 16, ox = 0, oy = 0) { for (let i = 0; i < n; i++) P.p(ox + r() * w, oy + r() * h, cols[(r() * cols.length) | 0]); },
  };
  return P;
}
const TILE = [];
const GCOL = ['#5cb84a', '#5cb84a', '#d6b57c', '#bdb5a6', '#3f8fd6', '#e6d39a', '#3f9a45', '#b9b4a7', '#5a4e5e', '#3a3040', '#e9f1f7', '#a6d8f0', '#e8501f', '#9b6a3c', '#6b6f7a', '#c9d4dc', '#5e534b', '#3b322e', '#8a7d6c'];
function genTiles() {
  const mkT = (fn, n = 4, seed = 1) => { const a = []; for (let v = 0; v < n; v++) { const c = mk(16, 16); fn(painter(c, seed * 100 + v), v); a.push(c); } return a; };
  const grass = (P, base, sp, blade) => { P.rect(0, 0, 16, 16, base); P.speck(sp, 24); for (let i = 0; i < 3; i++) { const x = 1 + P.r() * 13 | 0, y = 3 + P.r() * 11 | 0; P.p(x, y, blade); P.p(x, y - 1, blade); P.p(x + 1, y - 2, blade); } };
  TILE[0] = mkT(P => grass(P, '#5cb84a', ['#6ccb55', '#52aa42', '#66c450'], '#7fd866'), 4, 1);
  TILE[1] = mkT(P => { grass(P, '#5cb84a', ['#6ccb55', '#52aa42'], '#7fd866'); const fc = ['#ffffff', '#ffe35a', '#8fd0ff', '#ff9ec7']; for (let i = 0; i < 3; i++) { const x = 2 + P.r() * 12, y = 2 + P.r() * 12, c = fc[P.r() * 4 | 0]; P.p(x, y, c); P.p(x + 1, y, c); P.p(x, y + 1, c); P.p(x + 1, y + 1, '#d9a13a'); } }, 4, 2);
  TILE[2] = mkT(P => { P.rect(0, 0, 16, 16, '#d6b57c'); P.speck(['#c7a56c', '#e2c48f', '#cfae73', '#bf9c62'], 30); }, 4, 3);
  TILE[3] = mkT(P => { P.rect(0, 0, 16, 16, '#958d80'); const st = [[4, 4, 3, 3], [11, 3, 3, 2], [3, 11, 3, 3], [11, 11, 3, 3], [8, 8, 2, 2]]; for (const [x, y, rx, ry] of st) { const jx = P.r() * 2 - 1, jy = P.r() * 2 - 1; P.ell(x + jx, y + jy + 1, rx, ry, '#7f786c'); P.ell(x + jx, y + jy, rx, ry, P.r() < .5 ? '#cfc8b9' : '#c2bbac'); P.p(x + jx - 1, y + jy - 1, '#e2ddd0'); } }, 4, 4);
  TILE[4] = [0, 1, 2].map(f => { const c = mk(16, 16), P = painter(c, 50 + f); P.rect(0, 0, 16, 16, '#3f8fd6'); P.speck(['#3a84c9', '#4a9be0'], 18); for (let i = 0; i < 3; i++) { const y = (i * 5 + f * 2) % 16, x = (i * 7 + f * 3) % 12; P.rect(x, y, 4, 1, '#79bdf0'); P.rect(x + 1, y - 1, 2, 1, '#a8d8fa'); } return c; });
  TILE[5] = mkT(P => { P.rect(0, 0, 16, 16, '#e6d39a'); P.speck(['#d8c489', '#f1e2b2', '#dcc98f'], 26); }, 4, 6);
  TILE[6] = mkT(P => grass(P, '#3f9a45', ['#4daa50', '#357f3a', '#46a14a'], '#5cb85a'), 4, 7);
  TILE[7] = mkT(P => { P.rect(0, 0, 16, 16, '#b9b4a7'); P.speck(['#aaa598', '#c7c2b6'], 20); P.rect(0, 0, 16, 1, '#8e8a7f'); P.rect(0, 0, 1, 16, '#8e8a7f'); P.rect(0, 8, 8, 1, '#8e8a7f'); P.rect(8, 8, 1, 8, '#8e8a7f'); if (P.r() < .4) P.rect(2 + P.r() * 10, 3 + P.r() * 10, 2, 1, '#6aa65a'); }, 4, 8);
  TILE[8] = mkT(P => { P.rect(0, 0, 16, 16, '#5a4e5e'); P.speck(['#4a3f4e', '#6a5e6d', '#52475a'], 30); }, 4, 9);
  TILE[9] = mkT(P => { P.rect(0, 0, 16, 16, '#3a3040'); P.speck(['#4d4255', '#2f2735', '#453a4c'], 30); P.rect(0, 0, 16, 1, '#55495e'); }, 4, 10);
  TILE[10] = mkT(P => { P.rect(0, 0, 16, 16, '#e9f1f7'); P.speck(['#d6e3ee', '#ffffff', '#dde8f2'], 26); }, 4, 11);
  TILE[11] = mkT(P => { P.rect(0, 0, 16, 16, '#a6d8f0'); P.speck(['#98cde8', '#b8e2f6'], 16); P.rect(3 + P.r() * 6, 3 + P.r() * 6, 5, 1, '#e4f7ff'); P.rect(5 + P.r() * 6, 9 + P.r() * 4, 3, 1, '#e4f7ff'); }, 4, 12);
  TILE[12] = [0, 1, 2].map(f => { const c = mk(16, 16), P = painter(c, 70 + f); P.rect(0, 0, 16, 16, '#d8401a'); P.speck(['#e8501f', '#c23515'], 26); for (let i = 0; i < 3; i++) { const x = (i * 5 + f * 4) % 14, y = (i * 6 + f * 3) % 14; P.ell(x + 1, y + 1, 1, 1, '#ffb238'); P.p(x + 1, y, '#ffe27a'); } return c; });
  TILE[13] = mkT(P => { P.rect(0, 0, 16, 16, '#3f8fd6'); P.rect(0, 1, 16, 14, '#9b6a3c'); for (let y = 1; y < 15; y += 4) { P.rect(0, y, 16, 1, '#6e4826'); } P.speck(['#b07c48', '#87592f'], 14); P.rect(0, 1, 16, 1, '#c08c58'); }, 2, 13);
  TILE[14] = mkT((P, v) => { P.rect(0, 0, 16, 16, '#6b6f7a'); P.speck(['#60646f', '#777b86'], 20); P.rect(0, 0, 16, 1, '#4e515a'); P.rect(0, 0, 1, 16, '#4e515a'); P.p(2, 2, '#d9b24a'); P.p(13, 13, '#d9b24a'); if (v === 0) P.rect(6, 6, 4, 4, '#83879a'); }, 4, 14);
  TILE[15] = mkT(P => { P.rect(0, 0, 16, 16, '#c9d4dc'); P.speck(['#b9c5cf', '#d8e2ea', '#aeb9c2'], 26); }, 4, 15);
  TILE[16] = mkT((P, v) => { P.rect(0, 0, 16, 16, '#5e534b'); P.speck(['#685c53', '#544a43', '#6f6259'], 30); P.rect(0, 0, 16, 1, '#463d37'); P.rect(0, 8, 16, 1, '#463d37'); P.rect(v % 2 ? 5 : 10, 0, 1, 8, '#463d37'); P.rect(v % 2 ? 12 : 3, 8, 1, 8, '#463d37'); if (v === 3) { P.rect(3, 4, 2, 1, '#5d7a4a'); P.p(4, 3, '#5d7a4a'); } if (v === 1) { P.p(9, 12, '#d8cfc0'); P.p(10, 12, '#d8cfc0'); P.p(9, 11, '#d8cfc0'); } }, 4, 16);
  TILE[18] = mkT((P, v) => { P.rect(0, 0, 16, 16, '#776b5c'); P.speck(['#8a7d6c', '#665b4e', '#9b8e7c', '#5a5045'], 46); P.ell(4 + v * 2, 5, 3, 2, '#8f826f'); P.p(3 + v * 2, 4, '#b0a28c'); P.ell(11, 11 - v, 2, 2, '#665b4e'); if (v % 2) { P.rect(3, 4, 4, 2, '#6aa65a'); P.p(4, 3, '#7fd866'); } if (v === 2) P.rect(9, 10, 3, 1, '#6e6355'); }, 4, 18);
  TILE[17] = mkT(P => { P.rect(0, 0, 16, 16, '#3b322e'); P.speck(['#453a35', '#322a26', '#4a3f39'], 30); P.rect(0, 0, 16, 1, '#54483f'); }, 4, 17);
}
// orillas de pasto sobre caminos
const FR = {};
function genFringes() {
  const cols = { 0: ['#5cb84a', '#7fd866'], 6: ['#3f9a45', '#5cb85a'], 10: ['#e9f1f7', '#ffffff'] };
  for (const k in cols) {
    FR[k] = [0, 1, 2, 3].map(side => {
      const c = mk(16, 16), P = painter(c, 300 + side + (+k) * 7), [col, hi] = cols[k];
      for (let i = 0; i < 16; i++) {
        const h = 1 + (P.r() * 3 | 0) + (i % 5 === 0 ? 1 : 0);
        if (side === 0) { P.rect(i, 0, 1, h, col); if (h > 2) P.p(i, h - 1, hi); }
        if (side === 1) { P.rect(i, 16 - h, 1, h, col); }
        if (side === 2) { P.rect(0, i, h, 1, col); }
        if (side === 3) { P.rect(16 - h, i, h, 1, col); }
      }
      return c;
    });
  }
}
const OSPR = []; // {c, dx, dy}: dibujar en (tx*16+dx, ty*16+dy)
function genObjSprites() {
  // árbol frondoso
  OSPR[1] = [0, 1].map(v => {
    const c = mk(30, 36), P = painter(c, 400 + v);
    P.ell(15, 33, 10, 2, 'rgba(0,0,0,.25)');
    P.rect(13, 22, 5, 12, '#7a4e2c'); P.rect(16, 22, 2, 12, '#5c3a20'); P.rect(11, 32, 9, 2, '#6a4326');
    P.ell(15, 14, 13, 11, '#24653a'); P.ell(14, 12, 12, 10, '#2f7d3a'); P.ell(12, 10, 9, 7, '#3f9a45'); P.ell(10, 8, 5, 4, '#58b552');
    P.speck(['#6cc85c', '#4caa4a'], 30, 22, 16, 4, 3); P.speck(['#1f5530'], 20, 24, 8, 3, 15);
    return { c, dx: -7, dy: -20 };
  });
  // ciprés
  OSPR[2] = [0, 1].map(v => {
    const c = mk(18, 38), P = painter(c, 420 + v);
    P.ell(9, 35, 6, 2, 'rgba(0,0,0,.25)'); P.rect(8, 31, 3, 5, '#5c3a20');
    for (let y = 2; y < 33; y++) { const t = y / 33, w = Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI * .5) * 7 + (y > 28 ? -2 : 0)); P.rect(9 - w, y, w * 2 + 1, 1, '#2b6b3e'); P.rect(9 + Math.max(0, w - 3), y, Math.min(3, w + 1), 1, '#22553a'); P.rect(9 - w, y, Math.max(1, w / 2), 1, '#3f8f4c'); }
    P.speck(['#4f9e56', '#2a5f5a', '#1d4a34'], 70, 12, 30, 3, 3);
    return { c, dx: -1, dy: -22 };
  });
  OSPR[7] = [0, 1].map(v => {
    const c = mk(18, 38), P = painter(c, 440 + v);
    P.ell(9, 35, 6, 2, 'rgba(0,0,0,.22)'); P.rect(8, 31, 3, 5, '#5c3a20');
    for (let y = 2; y < 33; y++) { const w = Math.round((y / 33) * 8); P.rect(9 - w, y, w * 2 + 1, 1, y % 7 < 2 ? '#ffffff' : '#25563f'); P.rect(9 + Math.max(0, w - 2), y, 2, 1, y % 7 < 2 ? '#d6e3ee' : '#1b4232'); }
    P.speck(['#ffffff', '#e4f0f7'], 30, 14, 28, 2, 4);
    return { c, dx: -1, dy: -22 };
  });
  OSPR[3] = [0, 1].map(v => { const c = mk(16, 13), P = painter(c, 460 + v); P.ell(8, 10, 7, 2, 'rgba(0,0,0,.25)'); P.ell(8, 7, 7, 5, '#6f6c68'); P.ell(7, 6, 6, 4, '#8d8a85'); P.ell(6, 5, 4, 2, '#a9a6a0'); P.p(5, 4, '#c6c3bd'); P.speck(['#7b7874', '#5f5c58'], 8, 12, 6, 2, 6); return { c, dx: 0, dy: 3 }; });
  OSPR[4] = [0].map(v => { const c = mk(14, 28), P = painter(c, 480); P.ell(7, 26, 6, 2, 'rgba(0,0,0,.28)'); P.rect(2, 5, 10, 20, '#b5ad9d'); P.rect(2, 5, 3, 20, '#cfc8b8'); P.rect(9, 5, 3, 20, '#8f8879'); P.ell(7, 5, 5, 2, '#d6cfbf'); P.rect(1, 22, 12, 3, '#9a9283'); P.rect(6, 10, 1, 4, '#7d7668'); P.rect(7, 13, 1, 3, '#7d7668'); P.rect(4, 18, 3, 1, '#7d7668'); P.speck(['#6aa65a'], 5, 10, 6, 2, 19); return { c, dx: 1, dy: -11 }; });
  OSPR[18] = [0].map(v => { const c = mk(14, 16), P = painter(c, 490); P.ell(7, 14, 6, 2, 'rgba(0,0,0,.28)'); P.rect(2, 4, 10, 9, '#b5ad9d'); P.rect(2, 4, 3, 9, '#cfc8b8'); P.rect(9, 4, 3, 9, '#8f8879'); P.ell(7, 4, 5, 2, '#d6cfbf'); P.rect(1, 11, 12, 3, '#9a9283'); P.p(5, 2, '#d6cfbf'); P.p(8, 3, '#d6cfbf'); return { c, dx: 1, dy: 1 }; });
  OSPR[5] = [0, 1].map(v => { const c = mk(16, 28), P = painter(c, 500 + v); P.rect(0, 0, 16, 11, '#c7c0b0'); P.speck(['#d6d0c3', '#b5ae9f'], 18, 16, 10); P.rect(0, 11, 16, 17, '#a29a8a'); for (let y = 13; y < 28; y += 4) { P.rect(0, y, 16, 1, '#857e70'); const o = (y / 4 | 0) % 2 ? 4 : 10; P.rect(o, y - 3, 1, 3, '#857e70'); } if (v) { P.rect(1, 0, 6, 2, '#6aa65a'); P.rect(2, 11, 3, 4, '#5c9850'); } P.rect(0, 10, 16, 1, '#8f8879'); return { c, dx: 0, dy: -12 }; });
  OSPR[6] = [0, 1].map(v => { const c = mk(16, 13), P = painter(c, 520 + v); P.ell(8, 11, 7, 2, 'rgba(0,0,0,.25)'); P.ell(8, 7, 7, 5, '#2f7d3a'); P.ell(7, 6, 6, 4, '#3f9a45'); P.speck(['#58b552', '#6cc85c'], 10, 10, 5, 3, 3); if (v) { P.p(5, 5, '#ff6b6b'); P.p(10, 7, '#ff6b6b'); } return { c, dx: 0, dy: 3 }; });
  OSPR[12] = [0, 1].map(v => { const c = mk(8, 8), P = painter(c, 540 + v); P.rect(3, 4, 2, 3, '#efe3cf'); P.ell(4, 3, 3, 2, v ? '#d9463a' : '#b866d9'); P.p(3, 2, '#fff'); return { c, dx: 4 + v * 2, dy: 6 }; });
  OSPR[16] = [0, 1, 2].map(v => { const c = mk(8, 6), P = painter(c, 560 + v); const col = v === 2 ? '#5cb85a' : '#7fd866'; P.rect(1, 3, 1, 3, col); P.rect(3, 1, 1, 5, col); P.rect(5, 2, 1, 4, col); P.p(2, 2, col); P.p(4, 0, col); return { c, dx: 3 + v * 2, dy: 8 }; });
  OSPR[17] = [0, 1, 2].map(v => { const c = mk(8, 6), P = painter(c, 580 + v); const fc = ['#ffffff', '#ffe35a', '#8fd0ff'][v]; P.rect(3, 3, 1, 3, '#4ea63e'); P.rect(2, 1, 3, 2, fc); P.p(3, 1, '#d9a13a'); P.rect(6, 4, 1, 2, '#4ea63e'); P.p(6, 3, fc); return { c, dx: 4, dy: 8 }; });
  OSPR[15] = [0].map(v => { const c = mk(12, 18), P = painter(c, 600); P.ell(6, 16, 5, 1, 'rgba(0,0,0,.3)'); P.rect(4, 3, 4, 13, '#7fe7ff'); P.rect(4, 3, 2, 13, '#c9f6ff'); P.rect(1, 8, 3, 8, '#5fc3e8'); P.rect(8, 6, 3, 10, '#4aa6d4'); P.p(5, 2, '#ffffff'); return { c, dx: 2, dy: -2 }; });
  OSPR[8] = [0, 1].map(v => {
    const c = mk(48, 50), P = painter(c, 620 + v); const roof = v ? ['#4a6fb3', '#3a5a96', '#6a8fd0'] : ['#c0503a', '#9b3e2c', '#de6e52'];
    P.ell(24, 47, 23, 3, 'rgba(0,0,0,.25)');
    P.rect(3, 22, 42, 26, '#e6d2a8'); P.speck(['#d8c294', '#f0dfba'], 40, 42, 24, 3, 23);
    P.rect(3, 22, 2, 26, '#7a5634'); P.rect(43, 22, 2, 26, '#7a5634'); P.rect(3, 34, 42, 2, '#7a5634');
    for (let y = 0; y < 24; y++) { const w = Math.min(25, 6 + y * 1.2); P.rect(24 - w, y, w * 2, 1, y % 4 === 3 ? roof[1] : roof[0]); P.p(24 - w, y, roof[2]); }
    P.rect(0, 22, 48, 2, roof[1]); P.rect(33, 0, 5, 9, '#8a7f74'); P.rect(33, 0, 5, 2, '#5f564e');
    P.rect(20, 36, 9, 12, '#6b4428'); P.rect(20, 36, 9, 1, '#4a2e1a'); P.p(27, 42, '#ffcf4a');
    for (const wx of [8, 33]) { P.rect(wx, 27, 8, 6, '#5a3a22'); P.rect(wx + 1, 28, 6, 4, '#8fd0ff'); P.rect(wx + 1, 28, 2, 2, '#d6f0ff'); P.rect(wx, 33, 8, 1, '#7a5634'); }
    return { c, dx: 0, dy: -34 };
  });
  OSPR[13] = [0].map(() => { const c = mk(32, 30), P = painter(c, 640); P.ell(16, 28, 15, 2, 'rgba(0,0,0,.25)'); P.rect(3, 6, 2, 20, '#6e4826'); P.rect(27, 6, 2, 20, '#6e4826'); for (let i = 0; i < 8; i++) P.rect(1 + i * 4, 3, 4, 7, i % 2 ? '#fff3e0' : '#d9463a'); P.rect(1, 9, 32, 1, '#9b3e2c'); P.rect(2, 17, 28, 10, '#9b6a3c'); P.rect(2, 17, 28, 2, '#b07c48'); P.rect(6, 14, 5, 3, '#ff9e8f'); P.rect(13, 14, 4, 3, '#7de38f'); P.rect(19, 13, 6, 4, '#ffe14a'); P.p(21, 13, '#fff'); return { c, dx: 0, dy: -14 }; });
  OSPR[14] = [0].map(() => { const c = mk(16, 14), P = painter(c, 660); P.ell(8, 12, 7, 2, 'rgba(0,0,0,.25)'); P.rect(5, 7, 6, 5, '#3c3c48'); P.rect(1, 3, 14, 4, '#5a5a6a'); P.rect(1, 3, 14, 1, '#8a8a9c'); P.rect(0, 4, 3, 2, '#5a5a6a'); P.rect(3, 11, 10, 2, '#2a2a33'); return { c, dx: 0, dy: 2 }; });
  OSPR[11] = [0, 1].map(v => { const c = mk(14, 13), P = painter(c, 680 + v); P.ell(7, 11, 6, 2, 'rgba(0,0,0,.25)'); P.rect(1, 4, 12, 7, '#8a5a2c'); P.rect(1, 4, 12, 1, '#b07c48'); if (!v) { P.rect(1, 1, 12, 4, '#a06a34'); P.rect(1, 1, 12, 1, '#c08c58'); P.rect(6, 4, 2, 3, '#ffcf4a'); } else { P.rect(1, 0, 12, 2, '#6e4826'); P.rect(2, 4, 10, 2, '#2a1a0e'); } P.rect(1, 6, 12, 1, '#d9a13a'); P.rect(0, 4, 1, 7, '#5a3a1a'); P.rect(13, 4, 1, 7, '#5a3a1a'); return { c, dx: 1, dy: 3 }; });
}

// ======== dibujo en tiempo real ========
let ctx = null;
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function pell(cx, cy, rx, ry, c) { ctx.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); for (let yy = -ry; yy <= ry; yy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); ctx.fillRect(cx - w, cy + Math.round(yy), w * 2 + 1, 1); } }
const DIG = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '!': '010010010000010', '-': '000000111000000' };
function drawTxt(s, x, y, col) {
  const w = s.length * 4 - 1; const sx = Math.round(x - w / 2); y = Math.round(y);
  for (let pass = 0; pass < 2; pass++) for (let k = 0; k < s.length; k++) { const g = DIG[s[k]]; if (!g) continue; for (let i = 0; i < 15; i++) if (g[i] === '1') { const px = sx + k * 4 + i % 3, py = y + (i / 3 | 0); if (pass === 0) R(px - 1, py - 1, 3, 3, '#1a0f0a'); else R(px, py, 1, 1, col); } }
}
// humanoide genérico (pies en x,y)
function hum(x, y, dir, fr, pal, fl, opt) {
  const c = k => fl ? '#ffffff' : pal[k];
  x = Math.round(x); y = Math.round(y);
  if (!NOSH && (!opt || !opt.noShadow)) pell(x, y, 4, 1, 'rgba(0,0,0,.28)');
  const b = (fr === 1 || fr === 3) ? 1 : 0, ox = x - 4, oy = y - 15 - b;
  R(ox + 2, y - 5 - (fr === 1 ? 1 : 0), 2, 5, c('pants')); R(ox + 4, y - 5 - (fr === 3 ? 1 : 0), 2, 5, c('pants'));
  R(ox + 2, y - 1 - (fr === 1 ? 1 : 0), 2, 1, c('boots')); R(ox + 4, y - 1 - (fr === 3 ? 1 : 0), 2, 1, c('boots'));
  if (pal.cape && dir !== 3) { if (dir === 0) { R(ox, oy + 6, 1, 6, c('cape')); R(ox + 7, oy + 6, 1, 6, c('cape')); } else R(dir === 1 ? ox + 6 : ox, oy + 6, 2, 7, c('cape')); }
  if (pal.robe) R(ox + 1, oy + 9, 6, 4, c('shirt'));
  R(ox + 1, oy + 6, 6, 5, c('shirt')); R(ox + 1, oy + 9, 6, 1, c('belt')); R(ox + 1, oy + 6, 6, 1, c('acc'));
  const sw = fr === 1 ? 1 : fr === 3 ? -1 : 0;
  if (dir === 0 || dir === 3) { R(ox, oy + 7 + sw, 1, 3, c('shirt')); R(ox + 7, oy + 7 - sw, 1, 3, c('shirt')); R(ox, oy + 10 + sw, 1, 1, c('skin')); R(ox + 7, oy + 10 - sw, 1, 1, c('skin')); }
  else { const ax = dir === 1 ? ox + 3 + sw : ox + 4 - sw; R(ax, oy + 7, 1, 3, c('shirt')); R(ax, oy + 10, 1, 1, c('skin')); }
  R(ox + 1, oy, 6, 6, c('skin'));
  const h = c('hair');
  if (dir === 0) { R(ox + 1, oy - 1, 6, 2, h); R(ox + 1, oy + 1, 1, 3, h); R(ox + 6, oy + 1, 1, 3, h); R(ox + 2, oy + 3, 1, 1, fl ? '#fff' : '#1b1b2a'); R(ox + 5, oy + 3, 1, 1, fl ? '#fff' : '#1b1b2a'); }
  else if (dir === 3) { R(ox + 1, oy - 1, 6, 6, h); R(ox, oy + 1, 1, 3, h); R(ox + 7, oy + 1, 1, 3, h); }
  else if (dir === 1) { R(ox + 1, oy - 1, 6, 2, h); R(ox + 5, oy + 1, 2, 4, h); R(ox + 2, oy + 3, 1, 1, fl ? '#fff' : '#1b1b2a'); }
  else { R(ox + 1, oy - 1, 6, 2, h); R(ox + 1, oy + 1, 2, 4, h); R(ox + 5, oy + 3, 1, 1, fl ? '#fff' : '#1b1b2a'); }
  if (pal.cape && dir === 3) { R(ox + 1, oy + 6, 6, 7, c('cape')); R(ox + 1, oy + 12, 1, 1, c('cape')); R(ox + 6, oy + 12, 1, 1, c('cape')); R(ox + 2, oy + 6, 4, 1, c('acc')); }
  if (pal.spike) { R(ox + 2, oy - 2, 1, 1, h); R(ox + 5, oy - 2, 1, 1, h); R(ox + 3, oy - 3, 1, 2, h); }
  if (pal.hat) { R(ox, oy - 2, 8, 2, c('hat')); R(ox + 2, oy - 4, 4, 2, c('hat')); }
  if (pal.bun) { R(ox + 3, oy - 3, 3, 2, h); }
  if (pal.visor && dir !== 3) R(ox + 1, oy + 3, 6, 1, pal.visor);
}
