// Academia (D-062): o ginásio do 0 A.D. que o Nikos 1.0 já usava (0ad/gymnasium.glb, só leitura), na pegada `academy` da Planta C,
// com a frente voltada para o fim da estrada da Academia. Retira escudos, lanças cruzadas, relevo do frontão e ciprestes do modelo
// (leitura de quartel/templo; a vegetação é a do bosque da Planta C). O pátio interno é pequeno: o treino fica fora, numa palestra
// de areia e numa pista reta (dromos), livres de colisão. Forma do prédio em 415 a.C. desconhecida: reconstrução hipotética.
import { LOC, Hg } from './planta.js';
import { STRUCT } from './cidade.js';
import { addOBB, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB } from '../motor/assets.js';

const TAM = 22;                       // maior lado do prédio, como no Nikos 1.0 (soft0ad('gymnasium', {size: 22}))
const AFUNDA = .14 / .48;             // fração da altura enterrada (fundação abaixo do lajeado), também do Nikos 1.0
// malhas do GLB, sem nome: identificadas pelo número de triângulos (conferido no arquivo: 6 malhas, 5.311 triângulos)
const TIRAR = new Set([240, 322]);    // escudos; ciprestes
const COLUNAS = 1870, FRONTAO = 418;  // colunas e adereços (lanças cruzadas na fachada); frontões, capitéis e frisos (relevo do frontão)
export const ACADEMIA = { x: 0, z: 0, ry: 0, palestra: null, dromos: null, g: null, pronto: false };

// Reserva o chão do treino antes de a cidade plantar o bosque (chamar antes de construirCidade).
export function reservarAcademia() {
  const L = LOC.academy; ACADEMIA.x = L.x; ACADEMIA.z = L.z;
  ACADEMIA.palestra = { x: L.x - 24, z: L.z + 7, w: 18, d: 16 };     // a oeste do prédio, ao lado da frente
  ACADEMIA.dromos = { x: L.x - 4, z: L.z - 21, w: 60, d: 4 };        // ao norte, de leste a oeste
  STRUCT.palestra = ACADEMIA.palestra; STRUCT.dromos = ACADEMIA.dromos;
  STRUCT.academia_frente = { x: L.x, z: L.z + 15, w: 24, d: 10 };   // fachada à vista de quem chega pela estrada (sem árvore na frente)
}

// apaga triângulos cujo centro (no espaço do modelo) satisfaz fora(cx, cy, cz)
function tirarTriangulos(geo, fora) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, manter = [];
  for (let t = 0; t < P.count; t += 3) {
    const cx = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, cy = (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3, cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3;
    if (!fora(cx, cy, cz)) manter.push(t, t + 1, t + 2);
  }
  const n = new THREE.BufferGeometry();
  for (const k in g.attributes) {
    const a = g.attributes[k], arr = new a.array.constructor(manter.length * a.itemSize);
    manter.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.array[v * a.itemSize + c]; });
    n.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
  return n;
}

// o ginásio do 0 A.D. sem escudos, lanças, ciprestes e relevo do frontão
function ginasio(gl) {
  const o = gl.scene.clone(true), tirar = [];
  o.traverse(m => {
    if (!m.isMesh) return;
    const tris = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    if (TIRAR.has(tris)) tirar.push(m);
    else if (tris === COLUNAS) m.geometry = tirarTriangulos(m.geometry, (x, y, z) => z > .29 && Math.abs(x) > .18 && y > .04 && y < .14);   // lanças cruzadas
    else if (tris === FRONTAO) m.geometry = tirarTriangulos(m.geometry, (x, y) => y > .27);                                                  // relevo dos frontões
    m.castShadow = true; m.receiveShadow = true;
  });
  if (tirar.length !== TIRAR.size) console.warn('Academia: malhas a retirar não encontradas', tirar.length);
  tirar.forEach(m => m.parent.remove(m));
  return o;
}
// Liceu: o mesmo ginásio na pegada da Planta C; o volume simples só some quando o modelo chega
export function trocarPorGinasio(scene, volume, x, z, w, d) {
  carregarGLB('0ad/gymnasium.glb').then(gl => {
    const o = ginasio(gl), b0 = new THREE.Box3().setFromObject(o), s0 = b0.getSize(new THREE.Vector3());
    o.scale.setScalar(Math.min(w / s0.x, d / s0.z)); o.name = 'liceu'; o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
    o.position.set(x - c.x, Hg(x, z) - b.min.y - (b.max.y - b.min.y) * AFUNDA, z - c.z);
    scene.add(o); volume.material.visible = false;
  }).catch(e => console.warn('Liceu: fica o volume simples.', e && e.message));
}

export function construirAcademia(scene) {
  const g = new THREE.Group(); scene.add(g); ACADEMIA.g = g;
  // frente do modelo = +z, isto é, para o sul, onde termina a estrada da Academia (ry = 0)
  treino(g);
  carregarGLB('0ad/gymnasium.glb').then(gl => {
    const o = ginasio(gl);
    const b0 = new THREE.Box3().setFromObject(o), sz = b0.getSize(new THREE.Vector3()), s = TAM / Math.max(sz.x, sz.z);
    o.scale.setScalar(s); o.rotation.y = ACADEMIA.ry;
    const y = Hg(ACADEMIA.x, ACADEMIA.z);
    o.position.set(ACADEMIA.x, y, ACADEMIA.z); o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
    o.position.x += ACADEMIA.x - c.x; o.position.z += ACADEMIA.z - c.z;
    o.position.y += y - b.min.y - (b.max.y - b.min.y) * AFUNDA;
    g.add(o); o.updateMatrixWorld(true);
    // colisão e câmera: só o corpo do prédio (paredes e colunata); o lajeado e os degraus da frente ficam livres
    const meio = (b.max.x - b.min.x) / 2, prof = (b.max.z - b.min.z), fundo = ACADEMIA.z - prof / 2, corpo = prof * .78;
    ACADEMIA.corpo = { x: ACADEMIA.x, z: fundo + corpo / 2, hx: meio * .92, hz: corpo / 2 };
    addOBB(ACADEMIA.corpo.x, ACADEMIA.corpo.z, ACADEMIA.corpo.hx, ACADEMIA.corpo.hz, 0, 'academia');
    const occ = new Batch(); occ.box(ACADEMIA.corpo.x, y, ACADEMIA.corpo.z, meio * 1.5, 7, corpo * .8, 0, 0);   // menor que a colisão (ver ceramico-gente.js)
    const m = occ.mesh(); m.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(m); OCLUSORES.push(m);
    ACADEMIA.pronto = true;
  }).catch(e => console.warn('Ginásio da Academia não carregado:', e && e.message));
}

// palestra de areia e pista reta, coladas ao relevo (o chão aqui é plano)
function treino(g) {
  const bt = new Batch(), A = ACADEMIA.palestra, R = ACADEMIA.dromos, AREIA = 0xc4a97c, PEDRA = 0xb9b19c;
  bt.box(A.x, Hg(A.x, A.z) - .05, A.z, A.w, .1, A.d, 0, AREIA);
  for (const sx of [-1, 1]) bt.box(A.x + sx * A.w / 2, Hg(A.x, A.z) - .05, A.z, .3, .18, A.d + .3, 0, PEDRA);   // meio-fio de pedra
  for (const sz of [-1, 1]) bt.box(A.x, Hg(A.x, A.z) - .05, A.z + sz * A.d / 2, A.w + .3, .18, .3, 0, PEDRA);
  bt.box(R.x, Hg(R.x, R.z) - .05, R.z, R.w, .1, R.d, 0, AREIA);
  for (const sx of [-1, 1]) bt.box(R.x + sx * (R.w / 2 - .4), Hg(R.x, R.z), R.z, .25, .9, R.d - .6, 0, PEDRA);    // linhas de partida e chegada
  const m = bt.mesh(); m.receiveShadow = true; g.add(m);
}
