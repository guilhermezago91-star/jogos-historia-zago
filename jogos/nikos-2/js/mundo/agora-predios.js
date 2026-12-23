// Prédios e objetos da Ágora que o Nikos 1.0 tinha e a Ágora modular ainda não (Fase 7.1, lote 1B). Só o que existia no original, em volumes simples.
//   Casa da Moeda: sala aberta na frente, forja com fogo, bigorna e moedas de prata (original: linhas 1566–1575)
//   Prisão (desmotério): casa fechada com grade de bronze na frente e dois bancos (original: 1576–1585)
//   Mesa do cambista, barracas de azeite e de vinho (original: 2122, 1630–1647), braseiros na porta da Heliaia (original: cityProps)
// O Nikos 1.0 punha os dois prédios nas coordenadas do original; a Planta C não tem lote para eles (só activity_reservations, ancoradas
// em south_stoa e heliaia). Posições provisórias aqui, SEM mexer na Planta C: constantes abaixo, uma linha cada, à espera do professor.
import { colocarPeca } from '../motor/assets.js';
import { LOC } from './planta.js';
import { footprintBase } from './cidade.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { toldoPano } from './mercado.js';
import { montarCasaDaMoeda } from './casa-moeda.js';
import { montarStrategeion } from './strategeion.js';
import { montarPritaneu } from './pritaneu.js';

const PRISAO = { x: -77, z: 16, ry: Math.PI / 2, w: 8, d: 10 };      // a oeste da Heliaia, grade para o leste (ry: +z local → +x)
const PRATA = 0xd6d6cc, FOGO = 0xff8a2a;   // Casa da Moeda, Strategeion e Pritaneu têm módulos próprios (D-101)

export function construirPredios(scene, H) {
  const { ref, telhado, rect, COR, AGORA } = H;
  const B = new Batch(), F = new Batch();   // F: o que brilha (fogo), sem sombreamento
  montarCasaDaMoeda(scene, AGORA);   // casa-moeda.js (prancha, D-101)
  prisao(scene, B, H);
  montarStrategeion(scene, AGORA);   // strategeion.js (prancha, D-101)
  montarPritaneu(scene, AGORA);      // pritaneu.js (prancha, D-101)
  cambista(B, H);
  barracasExtras(B, H, scene);
  braseiros(B, F, H);
  const m = B.mesh(); m.material.side = THREE.DoubleSide; scene.add(tileMesh(m, 40));
  const f = F.mesh(); f.material = new THREE.MeshBasicMaterial({ vertexColors: true }); scene.add(f);
}

/* ---------- Prisão (desmotério): a casa fechada com a grade de bronze; Sócrates ficará aqui em 399 a.C. (só se vê por fora) ---------- */
function prisao(scene, B, { ref, COR, AGORA }) {
  const { x, z, ry, w, d } = PRISAO, b = footprintBase(x, z, d + 1, w + 1), y0 = b.hi, T = ref(B, x, z, ry, y0);
  T.box(0, b.lo - y0 - .6, 0, w + 1.2, (y0 - b.lo) + .6, d + 1.2, COR.pedra);
  T.box(0, 0, 0, w, .4, d, COR.pedra);
  T.box(0, .2, -d / 2 + .25, w, 3.6, .5, COR.reboco);                                                 // fundo (oeste)
  for (const s of [-1, 1]) T.box(s * (w / 2 - .25), .2, 0, .5, 3.6, d, COR.reboco);                   // lados
  for (const s of [-1, 1]) T.box(s * 2.8, .2, d / 2 - .25, 2.4, 3.6, .5, COR.reboco);                 // frente: dois pilares com a abertura no meio
  T.box(0, 2.8, d / 2 - .25, w - .6, 1.0, .5, COR.reboco);                                            // verga acima das grades
  for (let i = 0; i < 5; i++) T.col(-1.4 + i * .7, .2, d / 2 - .25, .06, .06, 2.6, COR.bronze, 6);    // grades
  T.box(0, 3.75, 0, w + .4, .5, d + .4, COR.telha);                                                   // telhado
  for (let i = 0; i < 2; i++) T.box(2.5 - i * 3, .4, -d / 2 + 1.4, .9, .45, 2, COR.madeira);           // bancos de madeira (vistos pela grade)
  T.solid(0, 0, w / 2, d / 2, 'prisao');                                                              // fechada: não se entra
  const oc = new Batch(); ref(oc, x, z, ry, y0).box(0, 0, 0, w + .4, 4.25, d + .4, 0);             // NIK-020: a câmera não entra no telhado
  const m = oc.mesh(); m.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(m); OCLUSORES.push(m);
  AGORA.entradas.prisao = { fora: T.W(0, d / 2 + 3) };
  AGORA.predios.prisao = { x, z, w: d, d: w };
}

/* ---------- mesa do cambista (trapezita): moedas de prata e o cofre; sem o cambista (as pessoas ficam para o lote das personagens) ---------- */
function cambista(B, { ref, AGORA }) {
  const L = LOC.market, x = L.x + 7, z = L.z + 13, T = ref(B, x, z, -Math.PI / 2, groundY(x, z));
  T.box(0, .85, 0, 2.2, .1, 1, 0x8a6a45);
  for (const [a, c] of [[-1, -.4], [1, -.4], [-1, .4], [1, .4]]) T.col(a, 0, c, .05, .05, .9, 0x8a6a45, 6);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3 + i % 3; k++) T.parte(new THREE.CylinderGeometry(.09, .09, .025, 12), PRATA, -.7 + i * .35, .98 + k * .027, -.1);
  for (let i = 0; i < 3; i++) T.parte(new THREE.CylinderGeometry(.16, .16, .03, 14), PRATA, -.55 + i * .55, .99, .25);
  T.box(.8, .95, .1, .4, .25, .3, 0x6b4a2a);                                                           // cofre
  T.solid(0, 0, 1.2, .6, 'cambista');
  AGORA.entradas.cambista = { mesa: T.W(0, 0), frente: T.W(0, 2) };
}

/* ---------- barracas de azeite e de vinho (as do original que a missão de Hermes não usa); mesma receita de mercado.js ---------- */
function barracasExtras(B, { ref, COR, AGORA }, scene) {
  const L = LOC.market, bx = L.x + 7;
  for (const [id, dz, toldo] of [['azeite', -17, 0x6f7d55], ['vinho', -23, 0x8b4a52]]) {
    const x = bx, zz = L.z + dz, y = groundY(x, zz), T = ref(B, x, zz, 0, y);
    T.box(0, 0, 0, 1.0, .85, 2.4, 0x9c7a58);
    for (const [ox, oz] of [[-.55, -1.25], [-.55, 1.25], [1.55, -1.25], [1.55, 1.25]]) T.box(ox, 0, oz, .1, 2.3, .1, 0x7a5a3a);
    toldoPano(scene, B, x, y, zz, toldo);
    if (id === 'azeite') {   // ânforas de barro, cesto de azeitonas verdes e pretas
      for (let i = 0; i < 3; i++) { T.col(.1, .85, -.9 + i * .9, .17, .12, .5, COR.barro, 8); T.parte(new THREE.SphereGeometry(.22, 8, 6), COR.barro, .1, 1.5, -.9 + i * .9, { sy: .8 }); }
      for (let i = 0; i < 2; i++) T.col(1.2, 0, -.7 + i * 1.4, .28, .2, .8, COR.barro, 8);
      T.col(-.2, .85, .5, .22, .2, .12, COR.madeira, 8); for (let i = 0; i < 8; i++) T.parte(new THREE.SphereGeometry(.07, 5, 4), i % 4 ? 0x536329 : 0x403d26, -.2 + Math.cos(i * 2.4) * .12, 1.0 + (i % 3) * .04, .5 + Math.sin(i * 2.4) * .12);
    } else {                 // ânforas escuras de vinho e um cesto de uvas
      for (const [a, c] of [[1.2, -.8], [1.4, .1], [1.2, .9]]) { T.col(a, 0, c, .26, .2, .8, 0x4a2a1c, 8); T.parte(new THREE.SphereGeometry(.3, 8, 6), 0x4a2a1c, a, .8, c, { sy: .8 }); }
      T.col(-.2, .85, .3, .26, .22, .14, COR.madeira, 8); for (let i = 0; i < 14; i++) T.parte(new THREE.SphereGeometry(.08, 5, 4), 0x573448, -.2 + Math.cos(i * 2.4) * .2, 1.0 + (i % 3) * .05, .3 + Math.sin(i * 2.4) * .2);
    }
    const mercadoria = id === 'azeite'
      ? [['gregos/olive-grove-set.glb', 'Basket_Olives_Low', -.72, .25], ['gregos/olive-grove-set.glb', 'Basket_Olives_Tall', .72, .25]]
      : [-1.2, -.4, .4, 1.2].map(dz => ['comida/grapes.glb', null, dz, .55]);
    for (const [arquivo, no, dz, s] of mercadoria) {
      const px = x - 1.28, pz = zz + dz;
      colocarPeca(arquivo, no, scene, { x: px, y: groundY(px, pz), z: pz, s });
    }
    T.solid(.5, 0, 1.1, 1.3, 'barraca-' + id);
    AGORA.entradas[id] = { x: x + 1.0, z: zz, frente: [x - 1.8, zz] };
  }
}

/* ---------- braseiros na porta da Heliaia (do original): bacia de bronze sobre pé fino, brasas por cima ---------- */
function braseiros(B, F, { AGORA }) {
  const pontos = [];
  const h = AGORA.entradas.heliaia;   // a Tólos não tem braseiros na prancha (D-096)
  for (const [e, lado, avanco] of [[h, 2.8, 0]]) {
    const [px, pz] = e.porta, c = Math.cos(e.ry), s = Math.sin(e.ry);
    for (const k of [-1, 1]) pontos.push([px + k * lado * c + avanco * s, pz - k * lado * s + avanco * c]);
  }
  for (const [x, z] of pontos) {
    const y = groundY(x, z);
    B.parte(new THREE.CylinderGeometry(.05, .09, .75, 6), 0x3a3a3a, x, y + .38, z);
    B.parte(new THREE.CylinderGeometry(.32, .18, .22, 10), 0x9a7a3a, x, y + .85, z);
    F.parte(new THREE.SphereGeometry(.26, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xff6a1a, x, y + .93, z);
    F.parte(new THREE.ConeGeometry(.12, .35, 6), FOGO, x, y + 1.15, z);
    addCirc(x, z, .4, 'braseiro');
  }
}
