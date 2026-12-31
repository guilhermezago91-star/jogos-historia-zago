// Aula em casa (D-206, etapa E): no pátio da casa abastada, o mestre mostra as letras na tabuleta de cera, o menino escreve com o
// estilete e depois ouve a lira. Cada objeto está num só lugar: nas mãos ou na mesinha ao lado do mestre. Sem som.
import { ATIVIDADES_AV } from '../config.js';
import { P } from '../estado.js';
import { addCirc } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { VISITAS } from './casas-visita.js';
import { faseDoDia } from './oficina.js';
import * as A from '../personagens/atividades.js';

const ESCREVER = 'AV_M09_Escrever_Loop', MOSTRAR = 'AV_M09B_DemonstrarTabuleta_Loop', LIRA = 'AV_M09C_DedilharLira_Loop';
const CASA = 'v_rica', CHAO = .255, ASSENTO = .5, PARTE = 8;   // segundos de cada parte da aula
const MESTRE = [1.95, 3.35, -Math.PI / 2], ALUNO = [.65, 3.35, Math.PI / 2];   // x, z e rumo nas medidas do lote (frente em +z)
export const ESCOLA = { mestre: null, aluno: null, grupo: null, pronto: false, montado: false, t: 0, parte: 0, ciclos: 0 };
const Q = ESCOLA, mesa = new THREE.Vector3();
let tabMestre, tabAluno, estilete, lira, centro, chao = 0;

export function construirEscolaCena(scene) {
  if (!ATIVIDADES_AV) return;
  Q.mestre = criarFigura({ tunic: 0xe4dac4, himation: 0x76764f, beard: true, skin: 0xb4865f, hair: 0x6a5a4a }); Q.mestre.g.name = 'escola · mestre';
  Q.aluno = criarFigura({ short: true, tunic: 0xcfc0a0, skin: 0xc79a74, hair: 0x2e2018 }); Q.aluno.g.name = 'escola · menino'; Q.aluno.g.scale.setScalar(.86);
  Q.mestre.g.visible = Q.aluno.g.visible = false;
  Q.grupo = new THREE.Group(); Q.grupo.name = 'escola · objetos'; Q.grupo.visible = false; scene.add(Q.mestre.g, Q.aluno.g, Q.grupo);
}

function montar() {
  const v = VISITAS.find(q => q.id === CASA); if (!v || !v.e) return false;
  Q.montado = true;
  const c = Math.cos(v.rot), s = Math.sin(v.rot), M = (a, b) => [v.x + a * c + b * s, v.z - a * s + b * c];
  chao = v.cota + CHAO; centro = M(1.3, 3.35);
  const madeira = new THREE.MeshLambertMaterial({ color: 0x7d5532 });
  const banco = (f, [x, z, rumo]) => {
    const [wx, wz] = M(x, z); A.por(f, wx, wz, v.rot + rumo, chao);
    const h = ASSENTO * f.g.scale.y, b = new THREE.Group(), tampo = new THREE.Mesh(new THREE.BoxGeometry(.36, .05, .3), madeira); tampo.position.y = h - .025; b.add(tampo);
    for (const px of [-.14, .14]) for (const pz of [-.11, .11]) { const pe = new THREE.Mesh(new THREE.BoxGeometry(.04, h - .05, .04), madeira); pe.position.set(px, (h - .05) / 2, pz); b.add(pe); }
    b.position.set(wx - Math.sin(v.rot + rumo) * .05, chao, wz - Math.cos(v.rot + rumo) * .05); b.rotation.y = v.rot + rumo; Q.grupo.add(b);
    addCirc(wx, wz, .26, 'escola', [-1e9, chao + 1.6]);
  };
  banco(Q.mestre, MESTRE); banco(Q.aluno, ALUNO);
  A.diante(Q.mestre, .62, .5, .12, mesa);   // mesinha à esquerda do mestre
  const tampo = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .34), madeira), pe = new THREE.Mesh(new THREE.BoxGeometry(.08, .45, .08), madeira);
  tampo.position.set(mesa.x, mesa.y - .025, mesa.z); tampo.rotation.y = Q.mestre.g.rotation.y; pe.position.set(mesa.x, mesa.y - .275, mesa.z); Q.grupo.add(tampo, pe);
  Promise.all([carregarGLBLocal('modelos/atenas-viva/AV-ESCOLA-TABULETA-ESTILO.glb'), carregarGLBLocal('modelos/jogo/objetos/lyre.glb')]).then(([esc, ly]) => {
    const parte = re => { let o = null; esc.scene.traverse(n => { if (!o && re.test(n.name)) o = n; }); return o.clone(true); };
    tabMestre = parte(/^Tabuleta/); tabAluno = parte(/^Tabuleta/); estilete = parte(/^Estilete/); lira = ly.scene.clone(true); corrigirMateriais(lira);
    Q.grupo.add(tabMestre, tabAluno, estilete, lira); Q.pronto = true;
  }).catch(e => console.warn('Objetos da escola indisponíveis:', e && e.message));
  return true;
}
function naMesa(obj, dx, y, deitado) {
  const r = Q.mestre.g.rotation.y; obj.position.set(mesa.x + Math.cos(r) * dx, mesa.y + y, mesa.z - Math.sin(r) * dx);
  obj.rotation.set(deitado ? -Math.PI / 2 : 0, r, 0, 'YXZ'); obj.scale.setScalar(1);
}

export function atualizarEscolaCena(dt) {
  if (!Q.mestre || (!Q.montado && !montar())) return;
  const d = Math.hypot(P.x - centro[0], P.z - centro[1]), fase = faseDoDia(), aula = d < 40 && (fase === 'dia' || fase === 'amanhecer');
  Q.mestre.g.visible = Q.aluno.g.visible = Q.grupo.visible = aula;
  if (!aula) return;
  A.carregarAtividade('EDUCACAO');
  const m = Q.mestre, a = Q.aluno;
  if (!Q.pronto || !A.pronta(m, a) || !A.AV.clipes[LIRA]) return;
  const antes = Q.parte; Q.t += dt; Q.parte = Math.floor(Q.t / PARTE) % 3; if (antes === 2 && Q.parte === 0) Q.ciclos++;
  const t = Q.t % PARTE;
  // parte 0: o mestre mostra; 1: o menino escreve; 2: o mestre toca e o menino ouve
  const nm = Q.parte === 2 ? LIRA : MOSTRAR, tm = Q.parte === 1 ? 0 : t, ta = Q.parte === 1 ? t : 0;
  A.posar(m, nm, tm); A.posar(a, ESCREVER, ta);
  A.segurar(tabAluno, a, ESCREVER, 'tabuleta', ta); A.segurar(estilete, a, ESCREVER, 'estilete', ta);
  if (Q.parte === 2) { A.segurar(lira, m, LIRA, 'lira', t); naMesa(tabMestre, 0, .005, false); }
  else { A.segurar(tabMestre, m, MOSTRAR, 'tabuleta', tm); naMesa(lira, .06, 0, false); }
  m.anim(dt, 0); a.anim(dt, 0); permitirCorte(m); permitirCorte(a);
}
