// Eira de debulha e depósito no campo de trigo, ao norte da cidade (Lote 01, prancha B06; D-162).
// Anel de pedra, palha, depósito e feixes modelados no Blender (modelos/eira/). Aqui só há o encaixe, as barreiras e a rotina
// dos três lavradores. Ninguém abre diálogo e nada disto é missão. ?eira=nao deixa o campo como era.
import { variar, usar } from '../personagens/variantes.js';
import { EIRA_NOVA } from '../config.js';
import { P } from '../estado.js';
import { addCirc, addPisoOBB, removerColisores } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';

const GIRO = -.2236;   // a frente olha para a estrada dos campos
const O = criarOficina('eira', 134, -210.8, GIRO, 4.5, 3);
export const INICIO_EIRA = [...O.mundo(-.6, -7), GIRO + Math.PI];
export const EIRA = { ativo: EIRA_NOVA, pronto: false, falhou: false, grupo: null, batedor: null, peneirador: null, carregador: null, fase: null, mundo: O.mundo, centro: [-1.5, 0], raio: 3 };

const PAREDES = [[1.5, 4.6, -1.95, 2.15, 2.9]];   // o depósito é a única coisa alta
const CAIXAS = [...PAREDES, [2.42, 3.22, -2.82, -1.95]];   // escada
const CIRCULOS = [[3.72, -2.36, .28], [4.3, -2.32, .3], [1.42, -1.98, .3], [.55, -2.78, .26], [1.02, -2.5, .26],            // talhas e feixes da frente
  [-3.55, 2.62, .26], [-3.05, 2.98, .28], [-2.5, 3.22, .26], [-4.0, 2.45, .3], [-3.62, -2.72, .27], [-3.1, -3.12, .25], [-4.02, -2.2, .2],   // feixes, cestos e peneira
  [-4.75, -1.15, .3], [-1.2, 3.62, .26], [-.1, 3.45, .34], [4.9, 2.4, .2], [.95, 3.35, .3]];                               // pedras e oliveira
for (const Q of [[[-5.25, .55], [-5.05, 1.85], [-4.55, 3.05]], [[-1.95, 4.05], [-.75, 4.25], [.45, 4.2]]])                                    // cerca
  for (let i = 1; i < Q.length; i++) for (let k = 0; k <= 4; k++) CIRCULOS.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k / 4, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * k / 4, .1]);

const LUGAR = {   // [x, y, para onde olha]
  amanhecer: { batedor: [-2.35, 1.0, -1.5, 0], peneirador: [-3.35, -.95, -2.45, -1.45] }, dia: { batedor: [-2.35, 1.0, -1.5, 0], peneirador: [-3.35, -.95, -2.45, -1.45] },
  entardecer: { batedor: [-2.35, 1.0, -1.5, 0], peneirador: [-3.35, -.95, -2.45, -1.45], carregador: [2.82, -3.15, 2.82, 0] }
};
const LONGE = 170, LONGE_MIUDEZA = 60, LONGE_GENTE = 60;
let batedor, peneirador, carregador, miudezas, vara, peneira, saco;
const a = new THREE.Vector3(), b = new THREE.Vector3();

export function construirEira(scene) {
  if (!EIRA_NOVA) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  batedor = EIRA.batedor = O.pessoa({ short: true, tunic: 0xb08a5c, skin: 0x9c6b47, hair: 0x241a12 }, 1, 'batedor');
  peneirador = EIRA.peneirador = O.pessoa({ tunic: 0xd9c39a, skin: 0xc09068, hair: 0x3a2a1c }, .95, 'peneirador');
  carregador = EIRA.carregador = variar(O.pessoa({ short: true, tunic: 0xdccaa4, skin: 0xa87650, hair: 0x2e2018 }, .98, 'carregador'), 'agricultor'); usar(carregador, 'cesto', 'pelvis', [.27, -.12, 0]);
  carregador.rota = [[-1.6, -3.85], [1.2, -3.8], [2.82, -3.2]]; carregador.vel = .95; carregador.espera = 5;   // da eira ao pé da escada
  O.medirChao();
  return carregarGLBLocal('modelos/eira/eira.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = 'eira'; corrigirMateriais(g);
    g.position.set(O.cx, O.cota, O.cz); g.rotation.y = O.giro;
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); vara = parte(/^Vara/); peneira = parte(/^Peneira/); saco = parte(/^Saco/); g.remove(vara, peneira, saco); vara.visible = peneira.visible = saco.visible = false;
    const grupo = EIRA.grupo = new THREE.Group(); grupo.name = 'eira e gente'; grupo.add(g, vara, peneira, saco, batedor.g, peneirador.g, carregador.g);
    scene.add(grupo); grupo.updateMatrixWorld(true); O.barrar(CAIXAS, CIRCULOS); O.taparCamera(PAREDES, grupo);
    // o anel é baixo: Nikos passa por cima dele, pisando nas pedras
    const n = 32, L = Math.PI * 2.85 / n;
    for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2; addPisoOBB(...O.mundo(-1.5 + 2.85 * Math.cos(q), 2.85 * Math.sin(q)), .15, L, -(GIRO + q), O.cota + .25); }
    return EIRA.pronto = true;
  }).catch(e => { console.warn('Eira não carregada; o campo fica livre:', e && e.message); EIRA.falhou = true; return false; });
}

function mudarFase(fase) {
  const L = LUGAR[fase]; if (L && Object.values(L).some(([x, y]) => { const [mx, mz] = O.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1; })) return;   // Nikos está no lugar de alguém: espera
  EIRA.fase = fase; removerColisores('eira:gente'); if (!L) return;
  for (const n in L) { const f = EIRA[n]; O.por(f, ...L[n]); addCirc(f.x, f.z, .24, 'eira:gente'); }
  if (!L.carregador) O.reiniciar(carregador);
}

export function atualizarEira(dt, t = performance.now() / 1000) {
  if (!EIRA.pronto) return;
  const d = Math.hypot(P.x - O.cx, P.z - O.cz); EIRA.grupo.visible = d < LONGE; miudezas.visible = d < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== EIRA.fase) mudarFase(fase);
  const gente = d < LONGE_GENTE && fase !== 'noite' && EIRA.fase !== 'noite' && EIRA.fase !== null;
  batedor.g.visible = peneirador.g.visible = gente; if (!carregador.ocupado) carregador.g.visible = gente; vara.visible = peneira.visible = saco.visible = false;
  if (!gente) return;

  // bate a palha com a vara: levanta devagar, desce depressa; de tarde só junta a palha com a ponta
  batedor.anim(dt, 0);
  { const tarde = EIRA.fase === 'entardecer', c = (t * (tarde ? .5 : .75)) % 1, sobe = tarde ? .12 * Math.sin(t * 1.6) : c < .62 ? Math.sin(c / .62 * Math.PI / 2) : Math.max(0, 1 - (c - .62) / .16), r = batedor.g.rotation.y;
    braco(batedor, 0, -.25 - sobe * .3); braco(batedor, 1, -.85 - sobe * 1.35);
    if (mao(batedor, 1, a)) { vara.visible = true; vara.position.copy(a); vara.rotation.set(2.3 - sobe * 2, r, 0, 'YXZ'); } }
  // sacode a peneira sobre o monte de grão
  peneirador.anim(dt, 0);
  { const s = Math.sin(t * 5) * (t % 9 < 6.5 ? 1 : 0), r = peneirador.g.rotation.y; braco(peneirador, 0, -.95 + s * .07); braco(peneirador, 1, -.95 - s * .07);
    if (mao(peneirador, 0, a) && mao(peneirador, 1, b)) { peneira.visible = true; peneira.position.addVectors(a, b).multiplyScalar(.5); peneira.position.x += Math.sin(r) * .16 + Math.cos(r) * s * .03; peneira.position.z += Math.cos(r) * .16 - Math.sin(r) * s * .03; peneira.rotation.set(.10, r, s * .07, 'YXZ'); } }
  // leva o grão ensacado até o pé da escada e volta
  if (carregador.ocupado) { /* D-207: num acontecimento, quem o move é acontecimentos-cidade.js */ }
  else if (EIRA.fase === 'entardecer') { carregador.anim(dt, 0); const s = Math.sin(t * 1.5) * .16; braco(carregador, 0, -.95 + s); braco(carregador, 1, -.95 - s); }
  else {
    const v = O.andar(carregador, dt), leva = carregador.ida ? carregador.i > 0 || carregador.para < 1.5 : carregador.i === carregador.rota.length - 1 && carregador.para > 3.5; carregador.anim(dt, v);
    if (leva) { braco(carregador, 0, -1.05); braco(carregador, 1, -1.05); const r = carregador.g.rotation.y; saco.visible = true; saco.position.set(carregador.x + Math.sin(r) * .4, carregador.g.position.y + 1, carregador.z + Math.cos(r) * .4); saco.rotation.y = r; }
    else if (!v) { const s = Math.sin(t * 1.5) * .2; braco(carregador, 0, -.75 + s); braco(carregador, 1, -.75 - s); }
  }
  permitirCorte(batedor); permitirCorte(peneirador); permitirCorte(carregador);
}
