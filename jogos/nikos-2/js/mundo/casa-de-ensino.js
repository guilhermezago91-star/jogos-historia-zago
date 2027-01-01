// Casa de ensino (D-207, fase 5 do Atenas Viva): reconstrução HIPOTÉTICA de uma casa particular onde um mestre é pago para ensinar.
// Não é escola pública nem prédio escavado. Estrutura, telhado e móveis do GPT (modelos/escola/); gente e gestos já do jogo.
// Medidas locais iguais às do modelo (frente em +z). ?ensino=nao deixa o terreno vazio.
import { CASA_DE_ENSINO } from '../config.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addOBB, addCirc, addPisoOBB, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { variar, usar } from '../personagens/variantes.js';
import { criarConversas } from './gente-do-lugar.js';
import { faseDoDia } from './oficina.js';
import * as A from '../personagens/atividades.js';

export const LUGAR = { x: -110, z: -66, rot: -1.571 };   // terreno livre entre casas, na rua das oficinas (aguarda o ok do professor)
const ESCREVER = 'AV_M09_Escrever_Loop', MOSTRAR = 'AV_M09B_DemonstrarTabuleta_Loop', LIRA = 'AV_M09C_DedilharLira_Loop';
const ASSENTO = .4675, PISO = .08, PARTE = 9, LONGE = 90, LONGE_GENTE = 34;
export const CASA_ENSINO = { pronta: false, aula: false, centro: null, grupo: null, gente: [], conversas: [], viu: { mostrar: false, escrever: false }, t: 0, mundo: null };
const Q = CASA_ENSINO;

// colisores [cx, cz, meia largura, meia profundidade] do manifesto do modelo
const PAREDES = [[-4.65, 0, .18, 3.95], [4.65, 0, .18, 3.95], [0, -3.95, 4.65, .18], [-2.72, 3.95, 1.93, .18], [2.72, 3.95, 1.93, .18], [0, -2.3, .18, 1.65],
  [-4.225, -.65, .425, .18], [-.4, -.65, .4, .18], [.4, -.65, .4, .18], [4.225, -.65, .425, .18], [-.83, 3.95, .07, .18], [.83, 3.95, .07, .18],
  [-3.8, -.65, .075, .18], [-.8, -.65, .075, .18], [.8, -.65, .075, .18], [3.8, -.65, .075, .18]];
const MOVEIS = [[-2.7, -3.52, 1.325, .18], [2.7, -3.52, 1.325, .18], [-3.15, 2.75, .95, .18], [3.95, -3.27, .36, .25]];
// quem senta onde: [x, z], para onde olha, movimento, aparência, variante, escala
const CRIANCA = { short: true, tunic: 0xcabfa4, skin: 0xc79a74, hair: 0x2e2018 }, MESTRE = { tunic: 0xd9c9ad, himation: 0x84674e, beard: true, skin: 0xb4865f, hair: 0x79746a };
const LUGARES = [
  ['mestre', [-2.65, -2.78], [-1.55, -2], MOSTRAR, MESTRE, 'mestre', 1], ['aluno', [-1.55, -2], [-2.65, -2.78], ESCREVER, CRIANCA, 'estudante', .84], ['aluno2', [-3.6, -1.92], [-2.65, -2.78], ESCREVER, CRIANCA, 'estudante', .8],
  ['musico', [2.65, -2.78], [1.5, -2], LIRA, MESTRE, 'mestre', 1], ['ouvinte', [1.5, -2], [2.65, -2.78], ESCREVER, CRIANCA, 'estudante', .86], ['espera', [3.6, -1.91], [2.65, -2.78], ESCREVER, CRIANCA, 'estudante', .82]
];
const TEXTO = { mestre: { who: 'Mestre de letras', pages: [
  '<p>"Algumas famílias pagam por aulas. Aqui os meninos praticam a leitura, os sinais da escrita e a música."</p>',
  '<p>"Mas muita gente aprende em casa ou no trabalho, e nem todos podem pagar um mestre."</p>',
  '<p>Para pensar: por que aprender a ler não era uma oportunidade igual para todos?</p>',
  '<p class="src">Reconstrução hipotética. A principal imagem antiga de aulas assim é uma taça pintada por Dóuris (cerca de 490 a 480 a.C.); nenhum prédio de escola de Atenas dessa época foi identificado com segurança.</p>'] } };
const conversas = criarConversas(Q, 'ensino_', TEXTO);
let centro, cota = 0, rot = 0, telhado = null, objetos = null, cena = null;

export function construirCasaDeEnsino(scene, lugar = LUGAR) {
  if (!CASA_DE_ENSINO || !lugar) return Promise.resolve(false);
  cena = scene; rot = lugar.rot;
  const c = Math.cos(rot), s = Math.sin(rot), M = (a, b) => [lugar.x + a * c + b * s, lugar.z - a * s + b * c];
  Q.mundo = M; centro = Q.centro = M(0, 0); cota = -1e9;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) cota = Math.max(cota, Hg(...M(i * 1.2, j * 1.05)));
  cota += .12;
  for (const [id, [x, z], [ox, oz], clipe, ap, variante, escala] of LUGARES) {
    const f = variar(criarFigura(ap), variante), [ax, az] = M(x, z), [bx, bz] = M(ox, oz), r = Math.atan2(bx - ax, bz - az);
    f.g.name = 'ensino · ' + id; f.g.scale.setScalar(escala); f.g.visible = false; f.clipe = clipe; f.fixo = true;
    A.por(f, ax + Math.sin(r) * .05, az + Math.cos(r) * .05, r, cota + PISO + ASSENTO - .5 * escala);
    scene.add(f.g); Q.gente.push(f); addCirc(ax, az, .24, 'ensino', [-1e9, cota + 1.6]);
  }
  usar(Q.gente[3], 'rolo', 'hand_l', [0, -.03, .03], [0, 0, 1.4]);
  return carregarGLBLocal('modelos/escola/AV-ESCOLA-ESTRUTURA.glb').then(est => Promise.all([est, carregarGLBLocal('modelos/escola/AV-ESCOLA-TELHADO.glb'), carregarGLBLocal('modelos/escola/AV-ESCOLA-MOBILIARIO.glb')])).then(gls => {
    const g = Q.grupo = new THREE.Group(); g.name = 'casa de ensino'; g.position.set(lugar.x, cota, lugar.z); g.rotation.y = rot;
    gls.forEach((gl, i) => { const o = gl.scene.clone(true); g.add(o); if (i === 1) telhado = o; });   // sem corrigirMateriais: sob o sol do jogo ficaria quase branco
    scene.add(g); g.updateMatrixWorld(true);
    for (const [x, z, hx, hz] of PAREDES) addOBB(...M(x, z), hx, hz, -rot, 'ensino', [-1e9, cota + 3.2]);
    for (const [x, z, hx, hz] of MOVEIS) addOBB(...M(x, z), hx, hz, -rot, 'ensino', [-1e9, cota + 1]);
    addPisoOBB(lugar.x, lugar.z, 4.9, 4.15, -rot, cota); addPisoOBB(...M(0, -2.18), 4.5, 1.725, -rot, cota + PISO);
    // a câmera não atravessa as paredes altas
    for (const [x, z, hx, hz] of PAREDES.slice(0, 5)) { const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 2.6, hz * 2), new THREE.MeshBasicMaterial({ visible: false })); const [wx, wz] = M(x, z); m.position.set(wx, cota + 1.3, wz); m.rotation.y = rot; g.parent.add(m); m.updateMatrixWorld(true); OCLUSORES.push(m); }
    conversas.ligar(scene, { mestre: Q.gente[0] });
    return Q.pronta = true;
  }).catch(e => { console.warn('Casa de ensino não carregada:', e && e.message); return false; });
}

// tabuletas, estilete e lira: cada um num só lugar
function carregarObjetos() {
  if (objetos) return; objetos = {};
  Promise.all([carregarGLBLocal('modelos/atenas-viva/AV-ESCOLA-TABULETA-ESTILO.glb'), carregarGLBLocal('modelos/jogo/objetos/lyre.glb')]).then(([esc, ly]) => {
    const parte = re => { let o = null; esc.scene.traverse(n => { if (!o && re.test(n.name)) o = n; }); const c = o.clone(true); cena.add(c); c.visible = false; return c; };
    objetos.tabMestre = parte(/^Tabuleta/); objetos.tab1 = parte(/^Tabuleta/); objetos.tab2 = parte(/^Tabuleta/);
    objetos.estilete1 = parte(/^Estilete/); objetos.estilete2 = parte(/^Estilete/);
    objetos.lira = ly.scene.clone(true); corrigirMateriais(objetos.lira); objetos.lira.visible = false; cena.add(objetos.lira); objetos.ok = true;
  }).catch(e => console.warn('Objetos da casa de ensino:', e && e.message));
}
export function atualizarCasaDeEnsino(dt) {
  if (!Q.mundo) return;
  const d = Math.hypot(P.x - centro[0], P.z - centro[1]), fase = faseDoDia();
  if (Q.grupo) Q.grupo.visible = d < LONGE;
  // o telhado sai da frente quando Nikos está dentro
  if (telhado) { const c = Math.cos(rot), s = Math.sin(rot), dx = P.x - centro[0], dz = P.z - centro[1], a = dx * c - dz * s, b = dx * s + dz * c; telhado.visible = !(Math.abs(a) < 4.8 && Math.abs(b) < 4.1); }
  const aula = Q.aula = d < LONGE_GENTE && fase === 'dia';
  const gente = d < LONGE_GENTE && (fase === 'dia' || fase === 'entardecer' || fase === 'amanhecer');
  for (const f of Q.gente) f.g.visible = gente;
  if (objetos && objetos.ok) for (const k in objetos) if (k !== 'ok') objetos[k].visible = aula;
  conversas.acompanhar();
  if (!gente) return;
  A.carregarAtividade('EDUCACAO'); carregarObjetos();
  if (!A.AV.clipes[LIRA] || !Q.gente.every(f => f.animado)) return;
  if (aula) Q.t += dt;
  const [mestre, a1, a2, musico] = Q.gente, parte = Math.floor(Q.t / PARTE) % 2;   // 0: o mestre mostra; 1: os meninos escrevem
  if (aula && d < 14) { if (parte === 0 && Q.t % PARTE > 4) Q.viu.mostrar = true; if (parte === 1 && Q.viu.mostrar && Q.t % PARTE > 4) Q.viu.escrever = true; }
  for (const f of Q.gente) {
    const toca = aula && (f === mestre ? parte === 0 : f === a1 || f === a2 ? parte === 1 : f === musico);
    A.posar(f, f.clipe, toca ? (Q.t + (f === a2 ? 1.7 : 0)) % PARTE : 0); f.anim(dt, 0); permitirCorte(f);
  }
  if (!(aula && objetos && objetos.ok)) return;
  const seg = (o, f, id) => A.segurar(o, f, f.clipe, id, parte === (f === mestre ? 0 : 1) ? (Q.t + (f === a2 ? 1.7 : 0)) % PARTE : 0);
  seg(objetos.tabMestre, mestre, 'tabuleta'); seg(objetos.tab1, a1, 'tabuleta'); seg(objetos.estilete1, a1, 'estilete'); seg(objetos.tab2, a2, 'tabuleta'); seg(objetos.estilete2, a2, 'estilete');
  A.segurar(objetos.lira, musico, LIRA, 'lira', Q.t % PARTE);
}
