// ======= progreso: árbol de habilidades, cocina, bestiario y nueva partida+ =======
// ---- árbol de habilidades del héroe ----
const SKB = ['Guerrero', 'Guardián', 'Explorador'];
const SK = {
  fil: { n: 'Filo', b: 0, r: 0, max: 5, st: { atk: 4 }, d: '+4% de daño por punto' },
  bru: { n: 'Golpe certero', b: 0, r: 1, req: 'fil', max: 5, st: { crit: 2 }, d: '+2% de crítico por punto' },
  gir: { n: 'Furia cargada', b: 0, r: 1, req: 'fil', max: 3, d: 'cargas 20% más rápido y el golpe cargado pega 15% más, por punto' },
  cmb: { n: 'Remate', b: 0, r: 2, req: 'bru', max: 3, d: 'el tercer golpe del combo pega 15% más por punto' },
  vit: { n: 'Vigor', b: 1, r: 0, max: 5, st: { hp: 8 }, d: '+8 de vida máxima por punto' },
  esc: { n: 'Escudo firme', b: 1, r: 1, req: 'vit', max: 3, d: 'el bloqueo frena 5% más y la parada da más margen, por punto' },
  reg: { n: 'Respiro', b: 1, r: 1, req: 'vit', max: 3, st: { regen: 1 }, d: 'recuperas 1 de vida cada 5 segundos por punto' },
  rod: { n: 'Paso ligero', b: 1, r: 2, req: 'esc', max: 3, st: { spd: 2 }, d: 'ruedas 12% más seguido y caminas 2% más rápido, por punto' },
  oro: { n: 'Buen ojo', b: 2, r: 0, max: 5, st: { gold: 6 }, d: '+6% de oro por punto' },
  esp: { n: 'Lazo espiritual', b: 2, r: 1, req: 'oro', max: 5, st: { mdmg: 6 }, d: 'tu espíritu pega 6% más por punto' },
  pes: { n: 'Pescador', b: 2, r: 1, req: 'oro', max: 3, d: 'franja de pesca más ancha y peces raros más seguido' },
  coc: { n: 'Cocinero', b: 2, r: 2, req: 'pes', max: 3, st: { pot: 5 }, d: 'la comida dura 25% más y las pociones curan 5% más, por punto' },
};
const skR = k => (S && S.sk && S.sk[k]) | 0;
const skSpent = () => Object.values(S.sk || {}).reduce((a, b) => a + (b | 0), 0);
const skPts = () => S.lvl - 1 + (S.ng | 0) * 3 - skSpent();
function skStat(k) { if (!S || !S.sk) return 0; let v = 0; for (const id in S.sk) { const s = SK[id]; if (s && s.st && s.st[k]) v += s.st[k] * S.sk[id]; } return v; }
function skLearn(id) {
  const s = SK[id]; if (!s || skPts() <= 0 || skR(id) >= s.max || (s.req && !skR(s.req))) return;
  S.sk[id] = skR(id) + 1; sfx('wlvl'); toast(s.n + ' sube a ' + S.sk[id] + ' de ' + s.max); if (s.st && s.st.hp) S.hp = Math.min(maxHp(), S.hp + s.st.hp);
}
function skReset() { const c = 80 * S.lvl; if (S.gold < c || !skSpent()) return; S.gold -= c; S.sk = {}; S.hp = Math.min(S.hp, maxHp()); sfx('mat'); toast('Recuperaste todos tus puntos de habilidad'); }
function tabHabil() {
  const pts = skPts(), cols = SKB.map((bn, b) => {
    const nodes = Object.entries(SK).filter(([, s]) => s.b === b).sort((a, c) => a[1].r - c[1].r);
    return `<div class="card"><div class="wname">${bn}</div>${nodes.map(([id, s]) => { const r = skR(id), lock = s.req && !skR(s.req), can = pts > 0 && r < s.max && !lock; return `<div class="mat" style="${lock ? 'opacity:.5' : ''}"><span><b>${esc(s.n)}</b> ${r}/${s.max}${lock ? ' · pide ' + esc(SK[s.req].n) : ''}<br><span class="mut">${esc(s.d)}</span></span>${can ? `<button class="btn" data-a="skl:${id}">+1</button>` : ''}</div>`; }).join('')}</div>`;
  }).join('');
  return `<h2>Habilidades de Nilo</h2><p>Puntos libres: <b>${pts}</b>. Ganas uno por cada nivel${S.ng ? ' y tres por cada nueva partida+' : ''}.</p><div class="grid">${cols}</div>${skSpent() ? `<div class="btns" style="margin-top:8px"><button class="btn sec" data-a="skr:0">Reiniciar puntos por ${80 * S.lvl} de oro</button></div>` : ''}`;
}
XTABS.push({ k: 'habil', n: 'Habilidades', f: tabHabil });
XACTS.skl = v => skLearn(v); XACTS.skr = () => skReset();

// ---- cocina y comida con efectos ----
Object.assign(ITEMS, {
  hierbas: { n: 'Hierbas silvestres', d: 'Para cocinar. Las vende el mercader y crecen en el huerto.', price: 20, sell: 4 },
  pescado_asado: { n: 'Pescado asado', d: 'Cura 50 PV y da +10% de daño por 3 minutos.', price: 0, heal: 50, food: ['atk', 10, 180], sell: 30 },
  trucha_hierbas: { n: 'Trucha a las hierbas', d: 'Cura 70 PV y da +4 de defensa por 4 minutos.', price: 0, heal: 70, food: ['def', 4, 240], sell: 50 },
  sopa_carpa: { n: 'Sopa de carpa', d: 'Cura 100 PV y regenera 2 de vida cada 5 s por 4 minutos.', price: 0, heal: 100, food: ['regen', 2, 240], sell: 80 },
  pez_frito: { n: 'Pez ciego frito', d: 'Cura 90 PV y da +8% de crítico por 4 minutos.', price: 0, heal: 90, food: ['crit', 8, 240], sell: 90 },
  caldo_escarcha: { n: 'Caldo de escarcha', d: 'Cura 120 PV y da +10% de velocidad por 5 minutos.', price: 0, heal: 120, food: ['spd', 10, 300], sell: 120 },
  banquete: { n: 'Banquete del alba', d: 'Cura toda la vida y da +25% de experiencia por 10 minutos.', price: 0, heal: 99999, food: ['xp', 25, 600], sell: 400 },
});
SHOP.push('hierbas');
const RECIPES = [
  ['pescado_asado', [['pez_plata', 2]]], ['trucha_hierbas', [['trucha', 1], ['hierbas', 1]]], ['sopa_carpa', [['carpa', 1], ['hierbas', 2]]],
  ['pez_frito', [['pez_ciego', 1], ['madera', 1]]], ['caldo_escarcha', [['pez_hielo', 1], ['hierbas', 1]]], ['banquete', [['pez_alba', 1], ['pez_plata', 2], ['hierbas', 2]]],
];
const BUFN = { atk: 'Daño', def: 'Defensa', regen: 'Regeneración', crit: 'Crítico', spd: 'Velocidad', xp: 'Experiencia' };
function buffStat(k) { const b = S && S.buff, r = S && S.rest; return (b && b.k === k && S.time < b.until ? b.v : 0) + (k === 'atk' && r && S.time < r.until ? r.v : 0); }
function eatFood(id) { const f = ITEMS[id].food; if (!f) return; const dur = f[2] * (1 + .25 * skR('coc')); S.buff = { k: f[0], v: f[1], until: S.time + dur, id }; toast(ITEMS[id].n + ': ' + BUFN[f[0]] + ' +' + f[1] + (f[0] === 'def' || f[0] === 'regen' ? '' : '%') + ' por ' + Math.round(dur / 60) + ' min', 'evo'); }
const canCook = r => r[1].every(([id, n]) => (S.inv[id] || 0) >= n);
function cook(id) {
  const r = RECIPES.find(x => x[0] === id); if (!r || !canCook(r) || curZone !== 0) return;
  for (const [it, n] of r[1]) { S.inv[it] -= n; if (S.inv[it] <= 0) delete S.inv[it]; }
  addItem(id); S.cooked = (S.cooked | 0) + 1; sfx('heal'); burst(P.x, P.y - 10, '#ffb238', 12, 40); toast('Cocinaste ' + ITEMS[id].n);
}
function tabCocina() {
  return `<h2>Cocina</h2><p class="mut">Cocina en cualquier pueblo con lo que pescas y compras. Una comida cura y da un efecto por unos minutos, solo uno a la vez. Cómela desde la Bolsa.</p><div class="mats">${RECIPES.map(r => { const it = ITEMS[r[0]], ok = canCook(r); return `<div class="mat"><span><b>${esc(it.n)}</b><br><span class="mut">${esc(it.d)}</span><br><span class="mut">Pide: ${r[1].map(([i, n]) => esc(ITEMS[i].n) + ' ×' + n + ' (' + (S.inv[i] || 0) + ')').join(', ')}</span></span>${ok ? `<button class="btn" data-a="cook:${r[0]}">Cocinar</button>` : ''}</div>`; }).join('')}</div>${S.buff && S.time < S.buff.until ? `<p>Efecto activo: ${esc(ITEMS[S.buff.id] ? ITEMS[S.buff.id].n : '')}, ${Math.ceil((S.buff.until - S.time) / 60)} min más.</p>` : ''}`;
}
XTABS.push({ k: 'cocina', n: 'Cocina', f: tabCocina, when: () => curZone === 0 });
XACTS.cook = v => cook(v);
function buffHud() { const b = S && S.buff; if (!b || S.time >= b.until) return ''; return BUFN[b.k] + ' +' + b.v + ' · ' + Math.ceil((b.until - S.time) / 60) + ' min'; }

// ---- bestiario ----
const BESTPIC = {};
function enemyPic(k) {
  if (BESTPIC[k]) return BESTPIC[k];
  const r = EN[k].r || 6, sz = Math.max(20, r * 4 + 8), c = mk(sz, sz), c0 = ctx; ctx = c.getContext('2d'); NOSH = true;
  try { const e = mkEnemy(k, 1, sz / 2, sz - 3); e.face = 1; e.t = 0; e.hurt = 0; drawEnemy(e); } catch (er) { } finally { ctx = c0; NOSH = false; }
  return (BESTPIC[k] = c.toDataURL());
}
const ELNL = { f: 'fuego', h: 'hielo', r: 'rayo', v: 'viento', l: 'luz' };
function tabBest() {
  const ks = Object.keys(EN), seen = ks.filter(k => S.best[k]).length;
  const zoneOf = k => { for (const z in ZONES) if (ZONES[z].en.includes(k)) return ZONES[z].n; return 'Mazmorras'; };
  const cards = ks.map(k => {
    const n = S.best[k] | 0, d = EN[k];
    if (!n) return `<div class="card" style="opacity:.55"><div class="wname">???</div><p class="mut">Aún no lo vences.</p></div>`;
    const wk = Object.keys(d.aff || {}).filter(e => d.aff[e] >= 2).map(e => ELNL[e]), rs = Object.keys(d.aff || {}).filter(e => d.aff[e] <= .25).map(e => ELNL[e]);
    return `<div class="card"><div style="display:flex;gap:8px;align-items:center"><img src="${enemyPic(k)}" width="64" height="64" style="image-rendering:pixelated"><div><div class="wname">${esc(d.n)}</div><span class="mut">${esc(zoneOf(k))} · vencidos ${n}</span></div></div><p class="mut">${wk.length ? 'Débil a ' + wk.join(', ') + '. ' : ''}${rs.length ? 'Resiste ' + rs.join(', ') + '. ' : ''}Suelta: ${d.dr.map(x => esc(ITEMS[x[0]] ? ITEMS[x[0]].n : x[0])).join(', ')}.</p>${n >= 25 ? '<p style="color:#7de38f">Dominado: le haces 10% más de daño.</p>' : `<p class="mut">Vence a ${25 - n} más para dominarlo (+10% de daño).</p>`}</div>`;
  }).join('');
  const fishes = Object.keys(ITEMS).filter(k => ITEMS[k].fish && k !== 'bota');
  return `<h2>Bestiario · ${seen} de ${ks.length}</h2><div class="grid">${cards}</div><h3>Guardianes</h3><p class="mut">${BOSSES.concat([FINALB]).map(b => S.bosses[b.id] ? esc(b.n) : '???').join(' · ')}</p>${rumors()}<h3>Peces · ${fishes.filter(k => S.fishLog[k]).length} de ${fishes.length}</h3><p class="mut">${fishes.map(k => S.fishLog[k] ? esc(ITEMS[k].n) + ' ×' + S.fishLog[k] : '???').join(' · ')}</p>`;
}
XTABS.push({ k: 'best', n: 'Bestiario', f: tabBest });
function bestKill(k) { if (!S || !EN[k]) return; S.best[k] = (S.best[k] | 0) + 1; if (S.best[k] === 1) toast('Nuevo en el bestiario: ' + EN[k].n); if (S.best[k] === 25) toast('Dominaste a ' + EN[k].n + ': le haces 10% más de daño', 'evo'); }
const bestMul = e => !e.boss && S.best[e.k] >= 25 ? 1.1 : 1;

// ---- nueva partida+ ----
const ngF = () => 1 + .6 * ((S && S.ng) | 0);
const ngA = () => 1 + .45 * ((S && S.ng) | 0);
const ngR = () => 1 + .5 * ((S && S.ng) | 0);
let ngArm = false;
function ngPlus() {
  if (!S.final) return; if (!ngArm) { ngArm = true; return; } ngArm = false;
  S.ng = (S.ng | 0) + 1; S.bosses = {}; S.relics = {}; S.dun = {}; S.chests = {}; S.altarLit = false; S.final = false; S.spawn = 0;
  const t = TOWNS[0]; P.x = S.x = t.x * 16 + 8; P.y = S.y = (t.y + 2) * 16 + 8; DUN = null; S.hp = maxHp();
  saveGame(); toast('Nueva partida+ ' + S.ng + ': los monstruos son más fuertes y dan más premios'); setTimeout(() => location.reload(), 900);
}
XACTS.ngp = () => ngPlus();
function ngBox() {
  if (!S.final && !S.ng) return '';
  return `<h3>Nueva partida+</h3><p class="mut">${S.ng ? 'Vas en la nueva partida+ ' + S.ng + '. ' : ''}${S.final ? 'Vuelve a empezar el camino con tu nivel, armas, equipo, espíritus, bolsa, oro y habilidades. Los guardianes, sellos y reliquias vuelven, y los monstruos son mucho más fuertes, pero dan más experiencia y oro. Ganas 3 puntos de habilidad.' : 'Vence otra vez a Umbra para abrir la siguiente.'}</p>${S.final ? `<button class="btn" data-a="ngp:0">${ngArm ? 'Toca otra vez para empezar' : 'Empezar nueva partida+ ' + ((S.ng | 0) + 1)}</button>` : ''}`;
}
XSAN.push(s => { if (!s.sk || typeof s.sk !== 'object') s.sk = {}; for (const k in s.sk) if (!SK[k]) delete s.sk[k]; else s.sk[k] = clamp(s.sk[k] | 0, 0, SK[k].max); if (!s.best || typeof s.best !== 'object') s.best = {}; s.ng = clamp(s.ng | 0, 0, 99); if (s.buff && (typeof s.buff !== 'object' || !BUFN[s.buff.k])) s.buff = null; });
