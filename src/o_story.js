// ======= imagen y sonido: música por mazmorra y jefe, escenas de historia y jefes secretos =======
// ---- música propia para cada mazmorra y cada jefe; los jefes aceleran en su última fase ----
const TRK2 = {
  md1: { bpm: 96, root: 55, mode: [0, 2, 4, 5, 7, 9, 10], prog: [0, 3, 4, 3], seed: 71, lead: 'square', dens: .4, drum: 1, arp: 1 },
  md2: { bpm: 88, root: 53, mode: [0, 2, 3, 5, 7, 8, 10], prog: [0, 6, 5, 4], seed: 73, lead: 'triangle', dens: .38, drum: 1, arp: 1 },
  md3: { bpm: 92, root: 50, mode: [0, 1, 3, 5, 7, 8, 10], prog: [0, 5, 1, 4], seed: 77, lead: 'square', dens: .36, drum: 1, arp: 0 },
  md4: { bpm: 100, root: 48, mode: [0, 2, 3, 5, 7, 8, 11], prog: [0, 1, 5, 4], seed: 79, lead: 'square', dens: .45, drum: 2, arp: 1 },
  md5: { bpm: 80, root: 57, mode: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 6, 5], seed: 83, lead: 'triangle', dens: .3, drum: 0, arp: 1 },
  jb1: { bpm: 140, root: 60, mode: [0, 2, 4, 5, 7, 9, 10], prog: [0, 3, 4, 0], seed: 91, lead: 'square', dens: .72, drum: 2, arp: 1 },
  jb2: { bpm: 128, root: 57, mode: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], seed: 93, lead: 'triangle', dens: .7, drum: 2, arp: 1 },
  jb3: { bpm: 136, root: 55, mode: [0, 1, 3, 5, 7, 8, 10], prog: [0, 6, 5, 1], seed: 97, lead: 'square', dens: .75, drum: 2, arp: 0 },
  jb4: { bpm: 152, root: 52, mode: [0, 2, 3, 6, 7, 8, 11], prog: [0, 1, 4, 0], seed: 101, lead: 'square', dens: .8, drum: 2, arp: 1 },
  jb5: { bpm: 144, root: 62, mode: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], seed: 103, lead: 'triangle', dens: .74, drum: 2, arp: 1 },
  jb6: { bpm: 132, root: 49, mode: [0, 1, 3, 5, 6, 8, 10], prog: [0, 1, 6, 5], seed: 107, lead: 'square', dens: .82, drum: 2, arp: 1 },
  secreto: { bpm: 158, root: 54, mode: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], seed: 109, lead: 'square', dens: .8, drum: 2, arp: 1 },
  casa: { bpm: 76, root: 65, mode: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 5, 4], seed: 113, lead: 'triangle', dens: .35, drum: 0, arp: 1 },
};
function addTracks() { Object.assign(TRK, TRK2); for (const k of Object.keys(TRK)) if (k.startsWith('jb') || k === 'secreto' || k === 'jefe') TRK[k + '_f'] = Object.assign({}, TRK[k], { bpm: Math.round(TRK[k].bpm * 1.15), dens: Math.min(.92, TRK[k].dens + .1) }); }
const musDun = () => DUN && TRK2['md' + DUN.z] ? 'md' + DUN.z : 'mazmorra';
const musBoss = b => b.secret ? 'secreto' : b.id === 'b6' ? 'jb6' : TRK2['jb' + b.id.slice(1)] ? 'jb' + b.id.slice(1) : 'jefe';
function musicTick() {
  if (!boss || !AU.ctx) return; const base = musBoss(boss.b), want = boss.phase >= 3 ? base + '_f' : base;
  if (AU.want !== want && (AU.want === base || AU.want === base + '_f' || AU.want === 'jefe')) setMusic(want);
}

// ---- escenas de historia: franjas de cine, cámara que se mueve y diálogo con retratos ----
let SCENE = null, CAMT = null;
function scene(pages, cam, onEnd) {
  SCENE = { a: 0, out: false }; CAMT = cam || null; document.body.classList.add('scene');
  dialog(pages, () => { SCENE.out = true; CAMT = null; document.body.classList.remove('scene'); if (onEnd) onEnd(); });
}
function sceneTick(dt) { if (!SCENE) return; SCENE.a = clamp(SCENE.a + (SCENE.out ? -dt * 3 : dt * 3), 0, 1); if (SCENE.out && SCENE.a <= 0) SCENE = null; }
function drawScene() {
  if (!SCENE || SCENE.a <= 0) return; const h = Math.round(view.h * .11 * SCENE.a);
  ctx.fillStyle = '#050304'; ctx.fillRect(0, 0, view.w, h); ctx.fillRect(0, view.h - h, view.w, h);
}
const BINTRO = {
  b1: [['Rey Gelatino', '¡Glup! Esta pradera es mi reino. Todo lo que pisa mi charco termina dentro de mí.'], ['Nilo', 'Eras el guardián más alegre del valle. Voy a sacarte esa sombra, aunque sea a cucharadas.']],
  b2: [['Raízmadre', 'Las raíces... duelen. La sombra canta entre mis hojas y no me deja dormir.'], ['Nilo', 'Recuerda quién eras: la que cuidaba el primer árbol. Aguanta un poco más.']],
  b3: [['Coloso de Caelmor', 'INTRUSO. LA LLAMA DEBE PROTEGERSE. NADIE CRUZA.'], ['Nilo', 'Yo también vengo a protegerla. Pero primero tengo que despertarte.']],
  b4: [['Sierpe de Magma', 'Sssí... el calor de la fragua ahora es solo mío. Ven, forjador, y arde conmigo.'], ['Nilo', 'La fragua era para todos. Vengo a apagar tu fiebre.']],
  b5: [['Nivaria', 'Pequeño forjador... ¿vienes a romper mis cadenas o a quedarte congelado en ellas?'], ['Nilo', 'A romperlas. El valle te necesita de vuelta.']],
  b6: [['Umbra', 'Así que tú eres la última chispa. Apagué la Llama una vez. Apagarte a ti será más fácil.'], ['Nilo', 'No estoy solo. Traigo la luz de los cinco pueblos conmigo.']],
};
function bossIntro(b, x, y) {
  if (!S.seenB) S.seenB = {}; if (S.seenB[b.id] || (CO.on && CO.role === 'guest')) return;
  const lines = BINTRO[b.id] || (b.secret ? b.intro : null); if (!lines) return; S.seenB[b.id] = 1;
  setTimeout(() => { if (!boss) return; scene(lines.map(([n, t]) => ({ n, t })), [x, y - 20]); }, 500);
}
const TINTRO = [null,
  [['Abuelo Ramiro', 'Bienvenido a la Aldea Musgosa, muchacho. Hace semanas que nadie cruzaba el sello. Aquí todo huele a musgo y a miel.']],
  [['Sabia Ilse', 'El Puerto de Caelmor te saluda. Antes llegaban barcos de todo el mar; ahora solo llega la niebla de las ruinas.']],
  [['Capataz Gus', 'Villa Hondura, la ciudad bajo la montaña. Si escuchas golpes en las paredes, no te asustes: somos nosotros picando.']],
  [['Ermitaño Sol', 'Llegaste al Refugio Nivaria. Arriba, en el palacio de hielo, la dragona llora de noche. Su frío nos está matando.']]];
function townIntro() {
  if (!S || DUN || (CO.on && CO.role === 'guest')) return; const ti = townHere(); if (ti <= 0) return;
  if (!S.seenT) S.seenT = {}; if (S.seenT[ti]) return; S.seenT[ti] = 1; const t = TOWNS[ti];
  scene(TINTRO[ti].map(([n, t]) => ({ n, t })), [t.x * 16 + 8, t.y * 16]);
}

// ---- jefes secretos ----
const SECRETB = [
  { id: 'sb1', n: 'Rey de la Tormenta', secret: 1, lv: 12, hp: 900, atk: 20, r: 15, kind: 'slimeking', aff: { f: 2, r: .25 }, pat: ['jump', 'ring', 'summon', 'jump', 'ring'], minion: 'babosa', drops: ['chispa', 'zafiro', 'rubi'], col: '#6fb8ff', hue: 190, gear: 'corona_tormenta', where: 'Pradera Verdeluz', hint: 'Tomasa dice que en días de lluvia algo enorme muerde los anzuelos de la pradera.', intro: [['Rey de la Tormenta', '¡GLUUUP! ¿Quién se atreve a pescar bajo MI lluvia?'], ['Nilo', 'Eso no es un pez...']] },
  { id: 'sb2', n: 'Sombra de Caelmor', secret: 1, lv: 18, hp: 1600, atk: 28, r: 13, kind: 'colossus', aff: { l: 2.5, r: 1 }, pat: ['charge', 'ring', 'aimed', 'summon', 'charge'], minion: 'esqueleto', drops: ['topacio', 'perla', 'destello'], col: '#a070ff', hue: 230, gear: 'manto_sombra', where: 'Ruinas de Caelmor', hint: 'Olga jura que en las ruinas, de noche y con niebla, una armadura vacía camina sola.', intro: [['Sombra de Caelmor', 'Soy lo que quedó del rey cuando la corona se rompió. La niebla es mi reino.'], ['Nilo', 'Entonces voy a despejarla.']] },
  { id: 'sb3', n: 'Wyrm del Abismo', secret: 1, lv: 22, hp: 2200, atk: 32, r: 12, kind: 'serpent', aff: { h: 2, f: 0 }, pat: ['aimed', 'ring', 'charge', 'aimed', 'ring'], minion: 'salamandra', drops: ['rubi', 'topacio', 'zafiro'], col: '#7aff9a', hue: 110, gear: 'escama_abismo', where: 'Cavernas Hondas', hint: 'Bruno cuenta que los que pescan en la lava a veces sacan algo que no es un pez.', intro: [['Wyrm del Abismo', 'Llevo mil años durmiendo bajo la lava. Tu anzuelo me hizo cosquillas.'], ['Nilo', 'Perdón por despertarte... más o menos.']] },
  { id: 'sb4', n: 'Eco de Umbra', secret: 1, lv: 28, hp: 4200, atk: 44, r: 14, kind: 'umbra', aff: { l: 2.5, f: 1, h: 1, r: 1, v: 1 }, pat: ['spiral', 'aimed', 'summon', 'ring', 'charge', 'breath'], minion: 'espectro', drops: ['perla', 'prisma', 'esmeralda'], col: '#ff4a8a', hue: 300, gear: 'eco_alba', where: 'Santuario del Alba', hint: 'El Ermitaño Sol dice que, aun con la Llama encendida, el brasero guarda un último eco.', intro: [['Eco de Umbra', 'La Llama arde... pero toda luz deja una sombra. Yo soy la tuya.'], ['Nilo', 'Entonces te venceré otra vez.']] },
];
Object.assign(GEAR, {
  corona_tormenta: { n: 'Corona de la Tormenta', slot: 'ring', st: { crit: 8, spd: 6 }, col: '#6fb8ff' },
  manto_sombra: { n: 'Manto de la Sombra', slot: 'armor', st: { def: 12, hp: 40 }, col: '#5a3a8a' },
  escama_abismo: { n: 'Escama del Abismo', slot: 'amulet', st: { mdmg: 25, regen: 2 }, col: '#4ac87a' },
  eco_alba: { n: 'Eco del Alba', slot: 'amulet', st: { atk: 15, xp: 15, hp: 20 }, col: '#ff7aa8' },
});
const secretById = id => SECRETB.find(b => b.id === id);
function spawnSecret(id, x, y) {
  const b = secretById(id); if (!b || boss || S.bosses[id] || (CO.on && CO.role === 'guest')) return false;
  if (!boxFree(x, y, 6)) { const Q = { x, y }; unstick(Q); x = Q.x; y = Q.y; }
  boss = mkBoss(b, x, y + 30); boss.home = [x, y + 30]; enemies = enemies.filter(e => dist(e.x, e.y, x, y) > 6 * 16);
  $('bossbar').classList.remove('hidden'); $('bossN').textContent = b.n + ' · Nv ' + b.lv; banner(b.n, 'Guardián secreto'); setMusic('secreto'); sfx('boom'); shake = .5; FLASH = .6;
  bossIntro(b, x, y); return true;
}
function secretWin(b) {
  setMusic(DUN ? musDun() : ZONES[ZK[Math.max(0, curZone)]] ? ZONES[ZK[Math.max(0, curZone)]].mus : 'campo');
  setTimeout(() => { giveGear(b.gear, true); S.gold += b.lv * 40; scene([{ n: b.n, t: 'La sombra se deshace en mil chispas. Por un momento, el aire huele a amanecer.' }, { n: 'Guardián secreto vencido', t: 'Obtuviste ' + GEAR[b.gear].n + ' (' + gearDesc(b.gear) + ') y ' + b.lv * 40 + ' de oro. Míralo en Menú, Equipo.' }]); saveGame(); }, 900);
}
// disparadores
function secretFish(f) {
  if (f.lava && S.bosses.b4 && !S.bosses.sb3 && rnd() < .15) { P.fish = null; spawnSecret('sb3', P.x + (P.x - f.x) * 1.5, P.y + (P.y - f.y) * 1.5); return true; }
  if (!f.lava && f.z === 1 && WX === 'rain' && S.bosses.b1 && !S.bosses.sb1 && rnd() < .14) { P.fish = null; spawnSecret('sb1', P.x + (P.x - f.x) * 1.5, P.y + (P.y - f.y) * 1.5); return true; }
  return false;
}
function secretTick() {
  if (!S || boss || DUN || P.dead) return;
  if (WX === 'fog' && NIGHT > .5 && curZone === 3 && S.bosses.b3 && !S.bosses.sb2 && rnd() < .03) { const a = rnd() * TAU; spawnSecret('sb2', P.x + Math.cos(a) * 70, P.y + Math.sin(a) * 50); }
}
function rumors() { return `<h3>Rumores · guardianes secretos ${SECRETB.filter(b => S.bosses[b.id]).length} de ${SECRETB.length}</h3><p class="mut">${SECRETB.map(b => S.bosses[b.id] ? esc(b.n) + ' (vencido)' : esc(b.hint)).join('<br>')}</p>`; }
XSAN.push(s => { if (!s.seenB || typeof s.seenB !== 'object') s.seenB = {}; if (!s.seenT || typeof s.seenT !== 'object') s.seenT = {}; });
