// Último lote da Ágora (Fase 7.4, auditoria de paridade com o Nikos 1.0): o que o original tinha e ainda faltava, sem depender de outra região.
//   Marco da ágora: inscrição ΗΟΡΟΣ ΕΙΜΙ ΤΗΣ ΑΓΟΡΑΣ em canvas e a bacia de purificação com água (original, "Marco de pedra")
//   Heróis Epônimos: as 18 estacas de madeira dos dois lados; Tiranicidas: a espada de Harmódio
//   Pedras irregulares da praça (sem colisão), bancos de mármore diante do Pórtico Pintado, taças (kylix) na mesa da Tólos
//   Mercado: o edifício "market" do 0 A.D., caixotes e pilhas de sacos atrás das barracas
//   O armeiro no Cerâmico (oficina do 0 A.D., ferreiro martelando, aprendiz no fole, fogo, bigorna) e a atividade da panóplia
//   Um cão que passeia pela praça
// Modelos do 0 A.D. e o banco de mármore: os mesmos arquivos de ../nikos/modelos/ que o Nikos 1.0 usa (D-004, D-046), pelo cache de motor/assets.js.
import { P } from '../estado.js';
import { LOC, FP } from './planta.js';
import { groundY, addOBB, addCirc, canStand, linhaLivre } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { carregarModeloEmbutido, carregarGLB, criarKit, instanciarKit, matriz, colocarPeca } from '../motor/assets.js';
import { criarNpc } from '../personagens/npcs.js';
import { AGORA } from './agora.js';
import { noLoteEstoaZeus } from './estoa-zeus.js';
import { MOV } from '../config.js';
import { cortar } from '../missao/agora-conversas.js';

const PRAZA = { x0: -78, x1: 8, z0: -60, z1: 16 };
let semente = 4871;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

/* peça inteira de um GLB, na escala pedida (maior lado em unidades) e com a base no chão; null se não carregar */
export async function modelo(path, tamanho, no, { porAltura = false, inverter = false } = {}) {
  const h = await colocarPeca(path, no || null, new THREE.Group(), { s: 1 });
  if (!h) return null;
  const sz = new THREE.Box3().setFromObject(h, true).getSize(new THREE.Vector3());
  if (inverter) {
    h.children[0].rotation.x = Math.PI;
    h.children[0].position.y += sz.y;
  }
  h.scale.setScalar(tamanho / Math.max(porAltura ? sz.y : Math.max(sz.x, sz.z), 1e-6));
  return h;
}

export function ornamentosExtras(scene) {
  const B = new Batch();
  marco(scene, B); estacas(B); pedras(scene); bancos(scene); taças(scene);
  scene.add(tileMesh(B.mesh(), 40));
  mercado(scene); armeiro(scene); cao(scene); objetosDaPraca(scene);
}

function objetosDaPraca(scene) {
  const M = LOC.market;
  const x = M.x + 10.5, z = M.z - 1;
  const prensa = new THREE.Group();
  prensa.position.set(x, groundY(x, z), z);
  scene.add(prensa);
  const B = new Batch();
  B.box(0, .03, 0, 3.4, .24, 2.2, 0, 0xb5a48e);
  for (const lx of [-1.3, 1.3]) B.box(lx, .2, 0, .22, 2.6, .23, 0, 0x795438);
  B.box(0, 2.75, 0, 3.1, .2, .4, 0, 0x795438);
  B.parte(new THREE.CylinderGeometry(.78, .82, .31, 22), 0xb5a48e, 0, .55, 0);
  B.box(0, 1.03, 0, 1.9, .19, 1.4, 0, 0x795438);
  const reserva = B.mesh();
  prensa.add(reserva);
  carregarModeloEmbutido('modelos/prensa_azeite.glb').then(({ scene: modelo }) => {
    modelo.name = 'prensa-azeite-original';
    prensa.add(modelo);
    reserva.visible = false;
  }).catch(e => console.warn('Prensa de azeite:', e.message));
  addOBB(x, z, 1.7, 1.1, 0, 'prensa-azeite');
  criarNpc(scene, { tunic: 0x857452, short: true }, x + 2.1, z, [x, z]);

  const queijoX = M.x + 7, queijoZ = M.z + 17;
  const barraca = new THREE.Group();
  barraca.position.set(queijoX, groundY(queijoX, queijoZ), queijoZ);
  barraca.rotation.y = -Math.PI / 2;
  scene.add(barraca);
  colocarPeca('gregos/ancient-market-stall.glb', null, barraca, { s: .26 });
  const mesa = new Batch();
  mesa.box(0, .81, 1.55, 2.4, .1, .8, 0, 0x9c7a58);
  for (const lx of [-1.1, 1.1]) mesa.box(lx, 0, 1.55, .1, .85, .7, 0, 0x9c7a58);
  barraca.add(mesa.mesh());
  for (let i = 0; i < 4; i++) colocarPeca('comida/cheese.glb', null, barraca, { x: -.9 + i * .45, z: 1.45, y: .91, s: .42 });
  for (let i = 0; i < 3; i++) colocarPeca('comida/honey.glb', null, barraca, { x: .15 + i * .32, z: 1.75, y: .91, s: .55 });
  criarNpc(scene, { dress: true, tunic: 0x7c6a52, veil: 0xd8c6a4 }, queijoX - .45, queijoZ, [queijoX - 3, queijoZ]).gesture = 4;
  addOBB(queijoX - 1.55, queijoZ, .4, 1.2, 0, 'mesa-queijo');

  for (const lugar of ['tolos', 'heliaia']) {
    const e = AGORA.entradas[lugar];
    const [ex, ez] = e.fora;
    for (const deslocamento of lugar === 'tolos' ? [2.4] : [-2.4, 2.4]) {
      const px = ex + Math.cos(e.ry || 0) * deslocamento;
      const pz = ez - Math.sin(e.ry || 0) * deslocamento;
      if (!canStand(px, pz)) continue;
      colocarPeca('lowpoly/brazier.glb', null, scene, { x: px, y: groundY(px, pz), z: pz, s: .8 });
    }
  }
}

/* ---------- marco da ágora: inscrição em canvas e a bacia (perirrantério) cheia de água ---------- */
function marco(scene, B) {
  const L = LOC.horos, y = groundY(L.x, L.z);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#efe6d4'; c.fillRect(0, 0, 64, 128); c.fillStyle = '#5a3a2a'; c.font = 'bold 13px serif';
  ['ΗΟΡΟΣ', 'ΕΙΜΙ', 'ΤΕΣ', 'ΑΓΟ', 'ΡΑΣ'].forEach((t, i) => c.fillText(t, 6, 22 + i * 22));
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(.45, .95), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv) }));
  placa.position.set(L.x, y + .7, L.z + .3); scene.add(placa);
  const bx = L.x + 1.6;
  B.parte(new THREE.CylinderGeometry(.15, .15, .9, 10), 0xbfb7a3, bx, y + .45, L.z);
  const bacia = new THREE.LatheGeometry([[0, 0], [.22, 0], [.42, .08], [.58, .26], [.62, .3], [.56, .3], [.4, .12], [0, .08]].map(([r, h]) => new THREE.Vector2(r, h)), 24);
  const mb = new THREE.Mesh(bacia, new THREE.MeshStandardMaterial({ color: 0xf1eadc, roughness: .6, side: THREE.DoubleSide })); mb.position.set(bx, y + .88, L.z); scene.add(mb);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.55, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6fb4d6, emissive: 0x1a3a50, roughness: .3 })); agua.position.set(bx, y + 1.13, L.z); scene.add(agua);
  addCirc(bx, L.z, .65, 'horos-bacia');
}

/* ---------- Heróis Epônimos: estacas de madeira dos dois lados (col .06 × 1,1 em z a cada 1,9) ---------- */
function estacas(B) {
  const L = LOC.eponymous, y = groundY(L.x, L.z);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) B.parte(new THREE.CylinderGeometry(.06, .06, 1.1, 6), 0x8a6a45, L.x + s * 1.8, y + .55, L.z - 7.6 + i * 1.9);
}

/* ---------- pedras irregulares na praça: uma malha instanciada, sem colisão (320 no original; aqui 260 em chão livre) ---------- */
function pedras(scene) {
  const lista = [];
  for (let n = 0; n < 3000 && lista.length < 260; n++) {
    const x = PRAZA.x0 + rnd() * (PRAZA.x1 - PRAZA.x0), z = PRAZA.z0 + rnd() * (PRAZA.z1 - PRAZA.z0);
    const livre = (a, b) => canStand(a, b) && !noLoteEstoaZeus(a, b, MOV.RAIO);   // o salão da estoa de Zeus (D-088) conta como antes: sem pedras
    if (!livre(x, z) || !livre(x + .8, z) || !livre(x - .8, z) || !livre(x, z + .8) || !livre(x, z - .8)) continue;
    lista.push([x, z, .27 + rnd() * .8, .26 + rnd() * .7, rnd() * 6.28]);
  }
  const geo = new THREE.DodecahedronGeometry(.22, 0); geo.scale(1, .32, .8);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), lista.length), m = new THREE.Matrix4(), col = new THREE.Color();
  lista.forEach(([x, z, a, b, r], i) => {
    m.compose(new THREE.Vector3(x, groundY(x, z) + .02, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(a * 1.6, 1, b * 1.6));
    im.setMatrixAt(i, m); im.setColorAt(i, col.setHSL(.1, .12, .52 + rnd() * .16));
  });
  im.frustumCulled = false; scene.add(im);
}

/* ---------- dois bancos de mármore diante do Pórtico Pintado (lowpoly/marble_bench.glb) ---------- */
function bancos(scene) {
  const L = LOC.painted_stoa, f = FP.painted_stoa, z = L.z + f.depth / 2 + 1.5;
  for (const dx of [-6.5, 6.5]) {
    const x = L.x + dx; addOBB(x, z, 1, .35, 0, 'banco-marmore');
    colocarPeca('lowpoly/marble_bench.glb', 'marble_bench', scene, { x, y: groundY(x, z), z });
  }
}

/* ---------- quatro taças (kylix) na mesa dos prítanes da Tólos ---------- */
function taças(scene) {
  const e = AGORA.entradas.tolos, c = Math.cos(e.ry), s = Math.sin(e.ry), L = LOC.tholos, y = groundY(L.x, L.z);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + .8, lx = Math.cos(a) * .95, lz = -.5 + Math.sin(a) * .95;
    const x = L.x + lx * c + lz * s, z = L.z - lx * s + lz * c;
    colocarPeca('lowpoly/kylix_cup.glb', null, scene, { x, y: y + 1.06, z, s: .35 });
  }
}

/* ---------- mercado: edifício do 0 A.D., caixotes e sacos atrás das barracas ---------- */
const BARRACAS_Z = [-48, -42, -36, -30, -24, -18, -12];
// Triângulos dos 13 barris no nó market de agora0ad.glb, em intervalos [início, fim).
// O exportador agrupou barris, barracas, vasos e caixotes na mesma malha.
const FACES_BARRIS = [
  [36, 70], [98, 126], [1430, 1458], [1486, 1520], [1822, 1850],
  [1995, 2029], [2357, 2391], [2419, 2447], [3396, 3430], [3575, 3637],
  [4553, 4581], [4609, 4643], [4847, 4853], [5085, 5091], [5284, 5290],
  [5304, 5310], [5445, 5451], [5478, 5484], [5764, 5770]
];
function retirarBarris(kit) {
  const parte = kit.parts.find(p => !p.geo.index && p.geo.attributes.position.count === 18702);
  if (!parte) return;
  const original = parte.geo;
  const indices = [];
  let inicio = 0;
  for (const [primeira, depois] of FACES_BARRIS) {
    for (let i = inicio; i < primeira * 3; i++) indices.push(i);
    inicio = depois * 3;
  }
  for (let i = inicio; i < original.attributes.position.count; i++) indices.push(i);
  // Mantém o GLB compartilhado, a caixa, a escala e o material do mercado.
  parte.geo = original.clone().setIndex(indices);
}
function mercado(scene) {
  const L = LOC.market, bx = L.x + 7;
  // sacos: pilhas de seis (três na fileira de baixo, três por cima), como sackPile do original
  const sacos = [];
  BARRACAS_Z.forEach((z, i) => { if (i % 2) return; const x0 = bx + 2.4, ry = Math.PI / 2;
    const c = Math.cos(ry), s = Math.sin(ry), y = groundY(x0, z);
    for (let k = 0; k < 6; k++) { const lx = (k % 3 - 1) * .66, lz = Math.floor(k / 3) * .55; sacos.push([x0 + lx * c + lz * s, y, z - lx * s + lz * c, ry + k * .3]); }
    for (let k = 0; k < 2; k++) { const lx = (k - .5) * .66; sacos.push([x0 + lx * c + .27 * s, y + .38, z - lx * s + .27 * c, ry + k]); }
    addCirc(x0, z, 1.0, 'sacos');
  });
  const geo = new THREE.SphereGeometry(.32, 10, 8); geo.scale(1, .72, .8); geo.translate(0, .2, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xc9b48a }), sacos.length), m = new THREE.Matrix4();
  sacos.forEach(([x, y, z, r], i) => { m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); });
  im.frustumCulled = false; scene.add(im);
  carregarGLB('0ad/carga.glb').then(g => {
    const k = criarKit(g, 'crates'), sc = 1.6 / Math.max(k.size.x, k.size.z), mats = [];
    BARRACAS_Z.forEach((z, i) => { const x = bx + 2.4, zz = z + (i % 2 ? 1.6 : -1.6); mats.push(matriz(x, groundY(x, zz), zz, i, sc, sc, sc)); addCirc(x, zz, .8, 'caixotes'); });
    instanciarKit(k, mats, scene);
  }).catch(e => console.warn('Caixotes do 0 A.D. não carregados:', e && e.message));
  carregarGLB('0ad/agora0ad.glb').then(g => {
    const k = criarKit(g, 'market', true), x = bx + 10, z = L.z - 5, sc = 12 / Math.max(k.size.x, k.size.z), w = k.size.x * sc * .8, d = k.size.z * sc * .8;
    retirarBarris(k);
    instanciarKit(k, [matriz(x, groundY(x, z) + .05, z, -Math.PI / 2, sc, sc, sc)], scene); addOBB(x, z, d / 2, w / 2, 0, 'mercado-0ad');
    AGORA.predios.mercado0ad = { x, z, w: d, d: w };
  }).catch(e => console.warn('Edifício do mercado (0 A.D.) não carregado:', e && e.message));
}

/* ---------- o armeiro, na praça das Oficinas do Cerâmico ---------- */
export const ARMEIRO = { x: null, z: null, rot: 0, ponto: null };
const ESCALA_OFICINA = .5;
const local = (lx, lz) => { const { x, z, rot } = ARMEIRO; return [x + ESCALA_OFICINA * (lx * Math.cos(rot) + lz * Math.sin(rot)), z + ESCALA_OFICINA * (-lx * Math.sin(rot) + lz * Math.cos(rot))]; };
const tickers = [];
function armeiro(scene) {
  // A faixa noroeste da praça deixa a rua central livre e a olaria a leste.
  ARMEIRO.x = LOC.workshops.x - 4.2; ARMEIRO.z = LOC.workshops.z - 9.8;
  const { x, z, rot } = ARMEIRO; ARMEIRO.ponto = local(0, 18);
  addOBB(x, z, 5.5 * ESCALA_OFICINA, 5 * ESCALA_OFICINA, 0, 'armeiro');
  carregarGLB('0ad/ferreiro.glb').then(g => {
    const k = criarKit(g, 'blacksmith', true), sc = 12 * ESCALA_OFICINA / Math.max(k.size.x, k.size.z), ka = criarKit(g, 'anvil'), [ax, az] = local(1.4, 7.2), sa = .85 / ka.size.y;
    instanciarKit(k, [matriz(x, groundY(x, z) + .05, z, rot, sc, sc, sc)], scene); instanciarKit(ka, [matriz(ax, groundY(ax, az), az, rot, sa, sa, sa)], scene);
  }).catch(e => console.warn('Oficina do armeiro (0 A.D.) não carregada:', e && e.message));
  const [ax, az] = local(1.4, 7.2); addCirc(ax, az, .5, 'armeiro-bigorna');
  const quente = new THREE.Mesh(new THREE.BoxGeometry(.45, .06, .18), new THREE.MeshBasicMaterial({ color: 0xff7a2a })); quente.position.set(ax, groundY(ax, az) + .9, az); scene.add(quente);
  const [fx, fz] = local(-2.8, 6.6), fy = groundY(fx, fz), B = new Batch(); B.box(fx, fy, fz, 1.3, .9, 1.1, rot, 0xbfb7a3); scene.add(B.mesh()); addCirc(fx, fz, .8, 'armeiro-forja');
  const brasa = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); brasa.position.set(fx, fy + .9, fz); scene.add(brasa);
  const [sx, sz] = local(0, 7.2), [px, pz] = local(-4.8, 6.6);
  const ferreiro = criarNpc(scene, { tunic: 0x6b4a2a, short: true, beard: true, hair: 0x2e2018 }, sx, sz, [ax, az]);
  const martelo = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .3), new THREE.MeshStandardMaterial({ color: 0x3a3a3a })); martelo.position.set(0, -.62, .12); ferreiro.arms[1].add(martelo);
  const aprendiz = criarNpc(scene, { tunic: 0xb99a68, short: true }, px, pz, [fx, fz]); aprendiz.g.scale.setScalar(.85);
  cortar(ferreiro); cortar(aprendiz); AGORA.armeiro = { ferreiro, aprendiz };
  ferreiro.tarefa = tt => { ferreiro.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(tt * 4.2)) * 1.3; };
  aprendiz.tarefa = tt => { aprendiz.arms[0].rotation.x = aprendiz.arms[1].rotation.x = -.9 - Math.max(0, Math.sin(tt * 2.5)) * .5; };
  tickers.push(tt => { quente.material.color.setHSL(.06, 1, .45 + Math.sin(tt * 3) * .05); brasa.scale.setScalar(1 + Math.sin(tt * 7) * .04); });
}

/* ---------- um cão passeando pela praça (dog.glb, 1,05 u) ---------- */
const CAES = [];
function cao(scene) {
  const c = { h: null, x: -20, z: -30, tx: -20, tz: -30, rot: 0, espera: 1 };
  [c.x, c.z] = [-24, -40]; CAES.push(c);
  modelo('0ad/dog.glb', 1.05).then(h => { if (h) { c.h = h; scene.add(h); } });
}
export function atualizarExtrasAgora(dt, t) {
  tickers.forEach(f => f(t));
  for (const c of CAES) {
    if (!c.h) continue;
    const longe = Math.hypot(c.x - P.x, c.z - P.z) > 80; c.h.visible = !longe; if (longe) continue;
    let sp = 0; const d = Math.hypot(c.tx - c.x, c.tz - c.z);
    if (c.espera > 0) c.espera -= dt;
    else if (d < .3) { c.espera = 1 + rnd() * 2; for (let k = 0; k < 12; k++) { const x = PRAZA.x0 + rnd() * (PRAZA.x1 - PRAZA.x0), z = PRAZA.z0 + rnd() * (PRAZA.z1 - PRAZA.z0); if (canStand(x, z) && linhaLivre(c.x, c.z, x, z)) { c.tx = x; c.tz = z; break; } } }
    else sp = 2.2;
    if (sp && d > .01) { c.x += (c.tx - c.x) / d * sp * dt; c.z += (c.tz - c.z) / d * sp * dt; let da = Math.atan2(c.tx - c.x, c.tz - c.z) - c.rot; da = Math.atan2(Math.sin(da), Math.cos(da)); c.rot += da * Math.min(1, dt * 4); }
    c.h.position.set(c.x, groundY(c.x, c.z) + (sp ? Math.abs(Math.sin(t * 15)) * .05 : 0), c.z); c.h.rotation.y = c.rot;
  }
}
