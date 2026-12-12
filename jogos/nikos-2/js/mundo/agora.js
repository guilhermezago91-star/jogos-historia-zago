// Ágora de Atenas (Fase 6.1): os prédios e monumentos do núcleo público, nos lugares e tamanhos da Planta C v1.3.
// Peças e proporções do original (index.html, "prédios da ágora"); posição, tamanho e orientação adaptados à Planta C.
// Antes, cidade.js desenhava só caixas nesses lotes: agora ela os pula (MONTADAS_FORA) e este módulo põe o prédio de verdade.
//   estoas (Real, Pintada, de Zeus, Sul I) · Hefesteion · Tholos · Bouleutério · Heliaia (tribunal) · Fonte pública
//   altares dos Doze Deuses e de Zeus · Heróis Epônimos · Tiranicidas · marco da ágora · klerotério · cacos de ostracismo
// As barracas do mercado ficam em mercado.js e as hermas em hermas.js (não mexem aqui).
// Custo: tudo o que é parado vai numa malha só (tileMesh, para a câmera), as estoas são o modelo do 0 A.D. instanciado e as
// pessoas de dentro (conselho, prítanes, jurados) só aparecem quando Nikos está perto (como a oficina do Cerâmico, D-036).
import { LOC, FP } from './planta.js';
import { footprintBase } from './cidade.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { carregarGLB, carregarGLBLocal, criarKit, instanciarKit, matriz, fundirMalhas } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { camera } from '../motor/cena.js';
import { P } from '../estado.js';
import { ornamentarAgora } from './agora-ornatos.js';
import { construirPredios } from './agora-predios.js';
import { cascaEstoaZeus, interiorEstoaZeus, atualizarEstoaZeus } from './estoa-zeus.js';
import { substituirEstoaPintada } from './estoa-pintada.js';
import { abrirEstoaPintada, montarHefesteion, montarEstoaReal } from './agora-monumentos.js';

const COR = { marmore: 0xece4d2, pedra: 0xbfb7a3, pedraEscura: 0xa9a79f, reboco: 0xe6d9bb, telha: 0xb5623a, azul: 0x3f6b9a, madeira: 0x8a6a45, bronze: 0x9a7a3a, agua: 0x6fb4d6, barro: 0xb4643c, vinho: 0x5a1f2a };
const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e];   // roupas das pessoas, do original
const PERTO_PESSOAS = 38;       // u: o conselho, os prítanes e os jurados só aparecem (e se mexem) a menos disto, e só com o prédio na tela
const PERTO_DETALHE = 80;       // u: estátuas e objetos pequenos somem além disto

export const AGORA = {
  estoas: [],          // {id, x, z, w, d, ry}
  conjuntosEstoa: [],  // malhas instanciadas de cada estoa, cortadas fora da tela {ims, x, y, z, r}
  grupos: [],          // pessoas de dentro dos prédios, ligadas por distância {g, x, z, r, figs}
  telhados: [],        // telhados que ficam translúcidos com Nikos embaixo {mesh, x0, x1, z0, z1}
  detalhes: [],        // estátuas e objetos pequenos, escondidos de longe
  entradas: {},        // por prédio: {fora, dentro, ...} em coordenadas do mundo (para o teste de circulação)
  predios: {},         // id → {x, z, w, d} do volume sólido
  rodas: [],           // rodas de conversa da praça {x, z, pontos, figs}
  pessoas: 0,
  estoasGLB: false
};

/* ---------- ajudantes ---------- */
// Referencial de um prédio: coordenadas locais (x ao lado, z para a frente, y para cima a partir de y0) → mundo. ry gira o prédio.
function ref(B, cx, cz, ry, y0) {
  const c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  return {
    W, ry, y0,
    box: (lx, y, lz, w, h, d, hex, rr = 0) => { const [x, z] = W(lx, lz); B.box(x, y0 + y, z, w, h, d, ry + rr, hex); },
    parte: (geo, hex, lx, y, lz, o = {}) => { const [x, z] = W(lx, lz); B.parte(geo, hex, x, y0 + y, z, { ...o, ry: (o.ry || 0) + ry }); },
    col: (lx, y, lz, r0, r1, h, hex, seg = 10) => { const [x, z] = W(lx, lz); B.parte(new THREE.CylinderGeometry(r0, r1, h, seg), hex, x, y0 + y + h / 2, z); },
    solid: (lx, lz, hx, hz, tag) => { const [x, z] = W(lx, lz); addOBB(x, z, hx, hz, -ry, tag); },
    circ: (lx, lz, r, tag) => { const [x, z] = W(lx, lz); addCirc(x, z, r, tag); }
  };
}
// frontão (empena): triângulo de largura span e altura h, estendido ao longo de z (a cumeeira corre de frente a fundo)
function empena(len, span, h) {
  const s = new THREE.Shape(); s.moveTo(-span / 2, 0); s.lineTo(span / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g;
}
const dentro = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const rect = (cx, cz, hx, hz) => ({ x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz });
// pessoa parada de pé, de frente para (ox, oz); registra a figura na lista do grupo (ou cria o NPC solto)
const pessoaSentada = (o, x, seatY, z, yaw) => {
  const f = criarFigura(o); f.seated = true; f.legs.forEach(l => { l.visible = false; });
  f.g.position.set(x, seatY - .72, z); f.g.rotation.y = yaw; AGORA.pessoas++; return f;
};
const pessoaEmPe = (o, x, y, z, yaw) => { const f = criarFigura(o); f.g.position.set(x, y, z); f.g.rotation.y = yaw; AGORA.pessoas++; return f; };
function grupoDePessoas(scene, x, z, r, raio = 10) {   // raio: tamanho do prédio, para o corte fora da tela
  const g = new THREE.Group(), G = { g, x, z, r, raio, figs: [] }; scene.add(g); AGORA.grupos.push(G); return G;
}
const poe = (G, f) => { G.g.add(f.g); G.figs.push(f); f.x = G.x; f.z = G.z; return f; };

// estátua: a figura humana do jogo com um material só (bronze ou pedra), junta numa malha no fim (fundirMalhas)
const BRONZE = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, metalness: .3, roughness: .45, emissive: 0x140c04 });
const PEDRA_BR = new THREE.MeshStandardMaterial({ color: 0xf3ecdf, roughness: .92, metalness: 0 });
function estatua(grupo, o, mat, esc, x, y, z, rot) {
  const f = criarFigura({ ...o, skin: 0xffffff, proprio: true });
  f.g.traverse(m => { if (m.isMesh) m.material = mat; });
  f.g.scale.setScalar(esc); f.g.position.set(x, y, z); f.g.rotation.y = rot; grupo.add(f.g); return f;
}

/* ---------- construção ---------- */
export function construirAgora(scene) {
  const B = new Batch();
  const templo = new Batch();
  hefesteion(B, templo);
  tolos(B, scene);
  bouleuterio(B, scene);
  heliaia(B, scene);
  fonte(B, scene);
  monumentos(B, scene);
  estoas(B, scene);
  const m = B.mesh(); m.material.side = THREE.DoubleSide;   // o muro do Tholos é uma casca aberta: visível por dentro
  const t = tileMesh(m, 40); scene.add(t); OCLUSORES.push(...t.children);
  pessoasDaPraca(scene);
  const ornatosTemplo = ornamentarAgora(scene);
  const reservaTemplo = templo.mesh();
  scene.add(reservaTemplo); OCLUSORES.push(reservaTemplo);
  AGORA.hefesteionGLB = montarHefesteion(scene, [reservaTemplo, ...ornatosTemplo], AGORA);
  construirPredios(scene, { ref, telhado, rect, COR, AGORA });   // Casa da Moeda, prisão, cambista, barracas de azeite e vinho, braseiros (Fase 7.1)
  return AGORA;
}

/* ---------- Hefesteion: templo dórico (6 × 13 colunas) na colina a oeste da ágora; frente para leste, para a praça ---------- */
function hefesteion(B, reserva) {
  const L = LOC.hephaestus, f = FP.hephaestus, b = footprintBase(L.x, L.z, f.width, f.depth), T = ref(reserva, L.x, L.z, Math.PI / 2, b.hi);
  const Wl = f.depth, Dl = f.width;   // girado 90°: o lado largo do lote (x, 20) é o comprimento do templo
  B.box(L.x, b.lo - .6, L.z, Dl, b.hi - b.lo + .6, Wl, 0, COR.pedra); // fundação comum aos dois modelos
  T.box(0, 0, 0, Wl, .25, Dl, COR.pedra);
  T.box(0, .25, 0, Wl - .6, .25, Dl - .6, COR.marmore); T.box(0, .5, 0, Wl - 1.2, .25, Dl - 1.2, COR.marmore);   // três degraus
  const y = .75, ch = 4.2, ax = 3.2, az = Dl / 2 - 1.3;   // piso, altura das colunas, eixo das colunas (lado e frente)
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) T.col(-ax + i * (2 * ax / 5), y, s * az, .27, .34, ch, COR.marmore, 10);
  for (let j = 1; j < 12; j++) for (const s of [-1, 1]) T.col(s * ax, y, -az + j * (2 * az / 12), .27, .34, ch, COR.marmore, 10);
  T.box(0, y, 0, 3.6, ch, Dl - 7.4, COR.reboco);                                                   // cela
  const yt = y + ch;
  for (const s of [-1, 1]) { T.box(0, yt, s * az, 2 * ax + .8, .5, .7, COR.marmore); T.box(s * ax, yt, 0, .7, .5, 2 * az + .7, COR.marmore); }   // arquitrave
  for (const s of [-1, 1]) { T.box(0, yt + .5, s * (az + .02), 2 * ax + .9, .45, .72, COR.azul); T.box(s * (ax + .02), yt + .5, 0, .72, .45, 2 * az + .8, COR.azul); }   // friso
  T.box(0, yt + .95, 0, Wl - 1.2, .25, Dl - 1.2, COR.marmore);                                      // cornija
  T.parte(empena(Dl - 1.0, Wl - 1.0, 1.7), COR.marmore, 0, yt + 1.2, 0);                            // frontão de mármore (as pontas aparecem)
  T.parte(empena(Dl - 1.4, Wl - .6, 1.7), COR.telha, 0, yt + 1.32, 0);                               // telhas
  addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, 'hephaestus');
  AGORA.predios.hephaestus = { x: L.x, z: L.z, w: f.width, d: f.depth };
}

/* ---------- Tholos: prédio redondo dos prítanes, porta para a praça; dentro, a mesa, os pesos oficiais e os prítanes ---------- */
function tolos(B, scene) {
  const L = LOC.tholos, c = LOC.agora, R = 5.7, GAP = .6;
  const ry = Math.atan2(c.x - L.x, c.z - L.z), y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, ry, y0);   // porta (+z local) olha para o centro da ágora
  T.parte(new THREE.CylinderGeometry(6.2, 6.3, .3, 32), COR.pedra, 0, .15, 0);
  T.parte(new THREE.CylinderGeometry(R, R + .05, 4.6, 32, 1, true, GAP / 2, Math.PI * 2 - GAP), COR.reboco, 0, 2.6, 0);   // parede com vão (a porta)
  T.parte(new THREE.CylinderGeometry(6.4, 6.4, .35, 32), COR.marmore, 0, 4.9, 0);                                         // cornija e teto
  for (const s of [-1, 1]) T.box(s * (Math.sin(GAP / 2) * R + .12), .3, Math.cos(GAP / 2) * R, .3, 3.9, .5, COR.madeira);   // batentes
  T.box(0, 4.2, R, 2 * Math.sin(GAP / 2) * R + .6, .7, .5, COR.reboco);                                                   // verga
  // mesa redonda com pão, queijo, azeitonas e taças
  const mx = 0, mz = -.5;
  T.parte(new THREE.CylinderGeometry(1.7, 1.7, .1, 20), COR.madeira, mx, 1.0, mz); T.col(mx, .3, mz, .18, .18, .75, COR.madeira, 8);
  for (let i = 0; i < 4; i++) T.parte(new THREE.SphereGeometry(.24, 8, 6), 0xc99656, mx + Math.cos(i * 1.6) * .9, 1.15, mz + Math.sin(i * 1.6) * .9, { sy: .55 });
  T.parte(new THREE.CylinderGeometry(.3, .3, .14, 10), 0xf1e7c2, mx, 1.12, mz);
  for (let i = 0; i < 8; i++) T.parte(new THREE.SphereGeometry(.07, 5, 4), 0x4b5a2a, mx + Math.cos(i * .8) * .55, 1.1, mz + Math.sin(i * .8) * .55);
  for (let i = 0; i < 6; i++) T.col(mx + Math.cos(i * 1.05 + .4) * 1.3, 1.05, mz + Math.sin(i * 1.05 + .4) * 1.3, .1, .13, .26, 0x6a3a28, 8);
  // prateleira dos pesos e medidas oficiais, ao fundo; balança ao lado
  T.box(0, 1.5, -5.0, 2.6, .08, .6, COR.madeira); T.box(0, 2.3, -5.0, 2.6, .08, .6, COR.madeira);
  for (let i = 0; i < 5; i++) T.col(-1 + i * .5, 1.58, -5.0, .09 + i * .05, .1 + i * .05, .16 + i * .07, COR.bronze, 8);
  for (let i = 0; i < 3; i++) T.col(-.8 + i * .8, 2.38, -5.0, .1, .16, .4, COR.barro, 8);
  T.col(3.2, .35, -3.6, .04, .04, 1.3, COR.bronze, 6); T.box(3.2, 1.5, -3.6, 1.4, .04, .04, COR.bronze);
  for (const s of [-.6, .6]) T.col(3.2 + s, 1.12, -3.6, .22, .16, .06, COR.bronze, 8);
  // bancos redondos para os prítanes (e camas simples: alguns dormem aqui)
  const lugares = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2; if (Math.abs(a) < .55 || Math.abs(a - Math.PI * 2) < .55) continue;   // não senta na frente da porta
    const px = mx + Math.sin(a) * 2.5, pz = mz + Math.cos(a) * 2.5;
    T.col(px, .3, pz, .27, .27, .5, COR.madeira, 8); lugares.push([px, pz]);
  }
  for (const a of [2.4, 3.4]) { const bx = Math.sin(a) * 4, bz = Math.cos(a) * 4 - .3; T.box(bx, .3, bz, 2.2, .3, .9, COR.madeira, -a); T.box(bx, .6, bz, 1.9, .1, .8, 0xe7d4b1, -a); }
  // telhado cônico: malha à parte, fica translúcida com Nikos dentro
  const BR = new Batch(); const Tr = ref(BR, L.x, L.z, ry, y0);
  Tr.parte(new THREE.ConeGeometry(6.8, 2.8, 32), COR.telha, 0, 5.07 + 1.4, 0);
  telhado(scene, BR, rect(L.x, L.z, R + .3, R + .3), 'tolos');
  // colisões: a parede em pedaços (o vão da porta fica livre), a mesa, a prateleira e a balança
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a0 = GAP / 2 + (Math.PI * 2 - GAP) * i / N, a1 = GAP / 2 + (Math.PI * 2 - GAP) * (i + 1) / N;
    const [x0, z0] = T.W(Math.sin(a0) * R, Math.cos(a0) * R), [x1, z1] = T.W(Math.sin(a1) * R, Math.cos(a1) * R);
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + .08, .32, Math.atan2(z1 - z0, x1 - x0), 'tolos-parede');
  }
  T.circ(mx, mz, 1.9, 'tolos-mesa'); T.solid(0, -5.0, 1.4, .4, 'tolos-prateleira'); T.circ(3.2, -3.6, .45, 'tolos-balanca');
  // os prítanes sentados à mesa
  const G = grupoDePessoas(scene, L.x, L.z, PERTO_PESSOAS, 9);
  lugares.forEach(([px, pz], i) => {
    const [x, z] = T.W(px, pz), yaw = ry + Math.atan2(mx - px, mz - pz);
    const f = poe(G, pessoaSentada({ tunic: TUN[i % TUN.length], himation: i % 2 ? 0x6a3b2b : null, beard: true }, x, y0 + .5, z, yaw));
    if (i % 3 === 0) f.gesture = i + 2;
    addCirc(x, z, .45, 'tolos-pritane');
  });
  AGORA.entradas.tolos = { fora: T.W(0, R + 3), porta: T.W(0, R), dentro: T.W(0, 2.6), ry, R };
  AGORA.predios.tolos = { x: L.x, z: L.z, w: 2 * R, d: 2 * R };
}

// telhado separado (cor por vértice): entra na lista de translúcidos (atualizarAgora). Não é oclusor da câmera.
function telhado(scene, Bt, area, id) {
  const m = Bt.mesh(); m.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  scene.add(m); AGORA.telhados.push({ mesh: m, ...area, id }); return m;
}

/* ---------- Bouleutério: sala do Conselho dos 500, aberta para a praça (leste), com arquibancadas de pedra ---------- */
function bouleuterio(B, scene) {
  const L = LOC.bouleuterion, f = FP.bouleuterion, ry = Math.PI / 2, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, ry, y0);
  const Wl = f.depth, Dl = f.width;   // largura da sala (lado) = 15, fundura (frente-fundo) = 13
  T.box(0, 0, 0, Wl, .1, Dl, COR.pedra);
  const zf = Dl / 2 - .5, zb = -Dl / 2 + .25;   // colunas da frente; parede do fundo
  T.box(0, .1, zb, Wl, 6, .5, COR.reboco);
  for (const s of [-1, 1]) T.box(s * (Wl / 2 - .25), .1, 0, .5, 6, Dl, COR.reboco);
  for (let i = 0; i < 5; i++) T.col(-6 + i * 3, .1, zf, .33, .38, 5.4, COR.marmore, 10);
  T.box(0, 5.5, zf, Wl, .5, .9, COR.marmore);
  // arquibancadas (3 degraus, o mais alto junto da parede), tribuna do orador e mesa do escriba
  const degraus = [[zb + 1.0, 1.5], [zb + 2.3, 1.0], [zb + 3.6, .5]];   // [z do degrau, altura do assento]
  acabarBouleuterio(T, scene, L, ry, y0, degraus);
  // telhado: laje de mármore e telhas; translúcido com Nikos na sala
  const BR = new Batch(), Tr = ref(BR, L.x, L.z, ry, y0);
  Tr.box(0, 6.0, 0, Wl + .8, .5, Dl + .6, COR.marmore);
  Tr.parte(empena(Dl + .4, Wl + .6, 2.0), COR.telha, 0, 6.5, 0);
  for (const z of [-4.9, -2.8, -.7, 1.4, 3.5, 5.6]) Tr.box(0, 5.76, z, 14, .24, .17, 0x755136);
  telhado(scene, BR, { ...rect(L.x, L.z, Dl / 2 + .3, Wl / 2 + .3), tetoY: y0 + 6 }, 'bouleuterio');
  // colisões: paredes, colunas, degraus (um bloco só), tribuna e mesa
  T.solid(0, zb, Wl / 2, .3, 'boule-fundo'); for (const s of [-1, 1]) T.solid(s * (Wl / 2 - .25), 0, .3, Dl / 2, 'boule-lado');
  for (let i = 0; i < 5; i++) T.circ(-6 + i * 3, zf, .42, 'boule-coluna');
  T.solid(0, zb + 2.3, 6.6, 2.2, 'boule-degraus'); T.solid(0, 1.6, .85, .65, 'boule-tribuna'); T.solid(4.6, 2.4, .8, .5, 'boule-mesa');
  // o Conselho nos degraus, o orador na tribuna e o escriba à mesa
  const G = grupoDePessoas(scene, L.x, L.z, PERTO_PESSOAS, 11);
  degraus.forEach(([z, h], t) => {
    for (let i = 0; i < 4; i++) {
      const [x, zz] = T.W(-4.2 + i * 2.8, z), n = i + t * 3;
      const f2 = poe(G, pessoaSentada({ tunic: TUN[n % TUN.length], himation: (i + t) % 2 ? TUN[(n + 4) % TUN.length] : null, beard: (i + t) % 3 !== 0 }, x, y0 + h, zz, ry));
      if ((i + t) % 4 === 0) f2.gesture = i + t + 1;
    }
  });
  { const [x, z] = T.W(0, 1.6); const o = poe(G, pessoaEmPe({ tunic: 0xf2ead9, himation: 0x2f4a6a, beard: true }, x, y0 + .6, z, ry + Math.PI)); o.gesture = 2; }
  { const [x, z] = T.W(4.6, 3.2); const e = poe(G, pessoaSentada({ tunic: 0xd8c6a4, beard: false }, x, y0 + .9, z, ry + Math.PI)); e.arms[1].rotation.x = -1.4; e.tarefa = () => { e.arms[1].rotation.x = -1.4; }; }
  AGORA.entradas.bouleuterio = { fora: T.W(0, Dl / 2 + 3), dentro: T.W(0, 3.8), ry };
  AGORA.predios.bouleuterio = { x: L.x, z: L.z, w: f.width, d: f.depth };
}

function acabarBouleuterio(T, scene, L, ry, y0, degraus) {
  const cantaria = [0xb3a18a, 0xa89783, 0xb8a891, 0xae9c87];
  const madeira = [0x7e583b, 0x8b6242];
  const lajes = [0xb8ab95, 0xc3b49e, 0xbeb09a, 0xc1b39c];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
    T.box((i - 3.5) * 1.8, .101, (j - 2.5) * 2.02, 1.789, .005, 2.008, lajes[(i * 3 + j * 5) % lajes.length]);
  }
  // Rodapé de cantaria e faixa ocre contínua nas três faces internas.
  for (let i = 0; i < 10; i++) T.box((i - 4.5) * 1.44, .1, -5.983, 1.426, 1.0, .03, cantaria[i % 4]);
  T.box(0, 1.1, -5.98, 14.4, .075, .035, 0x854d36);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) T.box(s * 6.982, .1, (i - 3.5) * 1.55, .03, 1.0, 1.536, cantaria[(i + 1) % 4]);
    T.box(s * 6.98, 1.1, 0, .035, .075, 12.4, 0x854d36);
  }
  for (const [z, h] of degraus) {
    // O piso da fileira fica abaixo dos assentos, com espaço para as pernas dos conselheiros.
    const piso = h - .32;
    T.box(0, .1, z - .034, 13, piso - .125, 1.23, 0x948572);
    for (let i = 0; i < 13; i++) {
      T.box(i - 6, .1, z + .614, .981, piso - .125, .072, cantaria[i % cantaria.length]);
    }
    T.box(0, piso - .025, z, 13, .025, 1.3, 0xb9a990);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) {
      for (const dx of [-1.13, 1.13]) T.box(x + dx, piso, z - .08, .16, .265, .43, 0x6c482e);
      for (let i = 0; i < 2; i++) {
        const bancoZ = z - .19 + i * .208;
        T.box(x, h - .078, bancoZ, 2.70, .056, .20, madeira[i]);
        T.box(x, h - .022, bancoZ, 2.64, .022, .171, madeira[i]);
      }
    }
  }

  // Três perfis, com a mesma base e o mesmo topo da tribuna anterior.
  T.box(0, .1, 1.6, 1.6, .11, 1.2, 0xb4a389);
  T.box(0, .21, 1.6, 1.49, .30, 1.09, 0xcebea2);
  T.box(0, .51, 1.6, 1.6, .035, 1.2, 0x9d8b74);
  T.box(0, .545, 1.6, 1.56, .055, 1.16, 0xd2c0a1);

  const lx = 4.6, lz = 2.4;
  // O assento fica sob o escriba, dentro da margem que o colisor da mesa já protege.
  T.box(lx, .84, 3.12, .55, .06, .43, madeira[0]);
  for (const a of [-.21, .21]) for (const b of [-.15, .15]) {
    T.box(lx + a, .1, 3.12 + b, .075, .74, .075, 0x6c482e);
  }
  // Díptico de cera e estilete na mesa ao lado do orador.
  for (const a of [-.18, .18]) {
    T.box(lx + a, 1.082, lz, .345, .042, .41, 0xaf8050);
    T.box(lx + a, 1.124, lz, .285, .005, .337, 0x56443a);
  }
  T.box(lx + .19, 1.132, lz + .02, .27, .025, .029, 0xe7cf9c, .47);

  const B = new Batch(), R = ref(B, L.x, L.z, ry, y0);
  R.box(lx, 1, lz, 1.4, .08, .8, COR.madeira);
  for (const dx of [-.6, .6]) for (const dz of [-.3, .3]) {
    R.box(lx + dx, .1, lz + dz, .08, .90, .08, COR.madeira);
  }
  const reserva = B.mesh(); reserva.name = 'boule-mesa-reserva'; scene.add(reserva);
  carregarGLBLocal('modelos/0ad/props-table-rect.glb').then(gl => {
    // O comprimento do tampo corre em Z no modelo original.
    const k = criarKit(gl, 'table_rectangle-Pivot');
    const [x, z] = T.W(lx, lz);
    const mesas = instanciarKit(k, [matriz(x, y0 + .1, z, ry + Math.PI / 2, .8 / k.size.x, .98 / k.size.y, 1.4 / k.size.z)], scene);
    for (const mesa of mesas) mesa.name = 'boule-mesa-escriba';
    scene.remove(reserva);
  }).catch(e => console.warn('Mesa do escriba indisponível; mantida a reserva:', e.message));
}

/* ---------- Heliaia: pátio murado do tribunal do povo; porta para a praça (norte); jurados nos bancos ---------- */
function heliaia(B, scene) {
  const L = LOC.heliaia, f = FP.heliaia, ry = Math.PI, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, ry, y0);
  const Wl = f.width, Dl = f.depth, hx = Wl / 2, hz = Dl / 2, porta = 2.1;   // meia largura da porta
  T.box(0, 0, 0, Wl, .1, Dl, COR.pedra);
  T.box(0, .1, -hz + .3, Wl, 3.6, .6, COR.reboco);
  for (const s of [-1, 1]) { T.box(s * (hx - .3), .1, 0, .6, 3.6, Dl, COR.reboco); T.box(s * (porta + (hx - porta) / 2), .1, hz - .3, hx - porta, 3.6, .6, COR.reboco); }
  for (const s of [-1, 1]) T.box(s * (porta + .1), .1, hz - .3, .35, 3.9, .7, COR.madeira);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) T.box(s * 3.4, .1, -.9 + r * 1.5, 4.6, .45, .7, COR.madeira);   // bancos, com corredor no meio
  for (const s of [-1, 1]) T.box(s * 2.4, .1, -3.0, 1.4, .9, 1.2, COR.pedraEscura);                               // tribunas do acusador e do acusado
  T.box(0, .1, -4.0, 1, .5, 1, COR.madeira); T.box(0, .1, -4.4, 1, 1.0, .15, COR.madeira);                        // cadeira do magistrado
  // relógio de água (dois potes, um escorrendo no outro) e urnas de votação (bronze: culpado; madeira: inocente)
  T.box(5.4, 1.6, -3.4, 1, .08, 1, COR.madeira); for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) T.col(5.4 + a, .1, -3.4 + b, .04, .04, 1.5, COR.madeira, 6);
  T.parte(new THREE.SphereGeometry(.4, 8, 6), COR.barro, 5.4, 1.95, -3.4, { sy: 1.2 }); T.parte(new THREE.SphereGeometry(.4, 8, 6), COR.barro, 5.4, .55, -3.4, { sy: 1.2 });
  T.col(5.4, 1.0, -3.4, .025, .025, .9, 0x9fd0ea, 5);
  T.col(-5.0, .1, -3.3, .36, .42, .95, COR.bronze, 12); T.col(-6.0, .1, -3.3, .36, .42, .95, COR.madeira, 12);
  // colisões
  T.solid(0, -hz + .3, hx, .3, 'heliaia-fundo'); for (const s of [-1, 1]) { T.solid(s * (hx - .3), 0, .3, hz, 'heliaia-lado'); T.solid(s * (porta + (hx - porta) / 2), hz - .3, (hx - porta) / 2, .3, 'heliaia-frente'); }
  for (const s of [-1, 1]) { T.solid(s * 3.4, .6, 2.4, 1.6, 'heliaia-bancos'); T.solid(s * 2.4, -3.0, .75, .65, 'heliaia-tribuna'); }
  T.circ(0, -4.1, .65, 'heliaia-cadeira'); T.circ(5.4, -3.4, .7, 'heliaia-relogio'); T.solid(-5.5, -3.3, 1.0, .5, 'heliaia-urnas');
  // klerotério (máquina de sorteio dos jurados): lajota de mármore com fileiras de plaquinhas de bronze, fora da porta
  const KX = 5.2, KZ = hz + 2.2, kb = ref(B, ...T.W(KX, KZ), ry + .25, y0);
  kb.box(0, 0, 0, 1.4, 2.2, .35, COR.marmore);
  AGORA.kleroterio = kb;   // as 40 plaquinhas de bronze são desenhadas por missao/agora-atividades.js (uma malha instanciada, para o sorteio acender uma de cada vez)
  kb.col(.6, 0, .22, .06, .06, 2, COR.bronze, 6); kb.solid(0, 0, .75, .3, 'kleroterion');
  // jurados nos bancos (de costas para a porta, de frente para os juízes), acusador, acusado e magistrado
  const G = grupoDePessoas(scene, L.x, L.z, PERTO_PESSOAS - 8, 10);
  for (let r = 0; r < 2; r++) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const [x, z] = T.W(s * (2.5 + i * 1.9), -.9 + r * 1.5 + .05), n = i * 2 + r + (s > 0 ? 3 : 0);
    poe(G, pessoaSentada({ tunic: TUN[n % TUN.length], himation: (i + r) % 3 ? TUN[(n + 2) % TUN.length] : null, beard: (i + r) % 4 !== 1 }, x, y0 + .55, z, ry + Math.PI));
  }
  { const [x, z] = T.W(-2.4, -3.0); const a = poe(G, pessoaEmPe({ tunic: 0xe9e1cf, himation: 0x9e2f25, beard: true }, x, y0 + 1.0, z, ry + Math.PI * .15)); a.gesture = 3; }
  { const [x, z] = T.W(2.4, -3.0); const d = poe(G, pessoaEmPe({ tunic: 0xd8c6a4, beard: true, hair: 0x6a6a64 }, x, y0 + 1.0, z, ry - Math.PI * .15)); d.arms[1].rotation.x = -.9; d.tarefa = () => { d.arms[1].rotation.x = -.9; }; }
  { const [x, z] = T.W(0, -4.0); poe(G, pessoaSentada({ tunic: 0xf2ead9, himation: 0x2f4a6a, beard: true, hair: 0x8a8a84 }, x, y0 + .95, z, ry)); }
  AGORA.entradas.heliaia = { fora: T.W(0, hz + 3), porta: T.W(0, hz), dentro: T.W(0, 1.5), ry };
  AGORA.predios.heliaia = { x: L.x, z: L.z, w: f.width, d: f.depth };
}

/* ---------- Fonte pública (Casa da Fonte): pórtico com bacia e três bicas; as mulheres vêm buscar água ---------- */
function fonte(B, scene) {
  const L = LOC.fountain, f = FP.fountain, ry = Math.PI, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, ry, y0);
  const Wl = f.width, Dl = f.depth;
  T.box(0, 0, 0, Wl, .5, Dl, COR.pedra);
  T.box(0, .5, -Dl / 2 + .3, Wl, 4.2, .5, COR.reboco); for (const s of [-1, 1]) T.box(s * (Wl / 2 - .25), .5, 0, .5, 4.2, Dl - .4, COR.reboco);
  for (let i = 0; i < 4; i++) T.col(-3 + i * 2, .5, Dl / 2 - .75, .24, .28, 3.8, COR.marmore, 10);
  T.box(0, 4.3, 0, Wl + .4, .5, Dl + .4, COR.marmore);
  T.parte(empena(Wl + .6, Dl + .6, 1.3), COR.telha, 0, 4.8, 0, { ry: Math.PI / 2 });
  T.box(0, .5, -1.9, 8, .7, 1.4, COR.pedra); T.box(0, 1.17, -1.9, 7.6, .05, 1.1, COR.agua);       // bacia com água
  for (let i = 0; i < 3; i++) {
    T.parte(new THREE.SphereGeometry(.22, 8, 6), COR.bronze, -2 + i * 2, 2.1, -2.62);
    T.col(-2 + i * 2, 1.2, -2.5, .04, .04, .9, 0x9fd0ea, 5);                                      // fio de água
  }
  for (const [x, z, c] of [[-3.6, .8, COR.barro], [3.6, .9, 0x6a3a28]]) { T.col(x, .5, z, .26, .2, .5, c, 10); T.parte(new THREE.SphereGeometry(.34, 10, 8), c, x, 1.25, z, { sy: .9 }); T.col(x, 1.5, z, .12, .1, .3, c, 8); }
  addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, 'fountain');
  AGORA.predios.fountain = { x: L.x, z: L.z, w: f.width, d: f.depth };
  // as mulheres que buscam água, na frente (norte) da fonte
  const G = grupoDePessoas(scene, L.x, L.z + f.depth / 2 + 2, PERTO_PESSOAS, 8);
  [[-2.7, 1.7, 0x6a4a3a, 1], [2.5, 1.9, 0xd8c6a4, 0], [-.4, 2.6, 0x4f5f7a, 1]].forEach(([lx, lz, veil, gesto], i) => {   // [lado, frente, véu, gesticula]
    const [x, z] = T.W(lx, Dl / 2 + 1.0 + lz * .3);
    const m = poe(G, pessoaEmPe({ dress: true, tunic: TUN[(i * 3 + 1) % TUN.length], veil }, x, y0, z, Math.atan2(L.x - x, L.z - z)));
    if (gesto) m.gesture = i * 2 + 2; addCirc(x, z, .4, 'npc');
  });
  AGORA.entradas.fonte = { fora: T.W(0, Dl / 2 + 3) };
}

/* ---------- monumentos: altares, heróis epônimos, tiranicidas, marco, cacos de ostracismo ---------- */
function oferendas(B, T, topo, w) {   // bolos de mel, frutas, jarro de vinho e incensário num altar
  for (let i = 0; i < 3; i++) T.col(-w * .3 + i * .28, topo, .35, .16, .18, .07, 0xc98a3a, 10);
  for (let i = 0; i < 5; i++) T.parte(new THREE.SphereGeometry(.07, 6, 5), 0x5a3550, w * .25 + Math.cos(i * 1.3) * .16, topo + .06, -.3 + Math.sin(i * 1.3) * .14);
  T.col(-w * .35, topo, -.35, .12, .09, .35, COR.barro, 8);
  T.col(w * .38, topo, .3, .08, .08, .35, COR.bronze, 6); T.parte(new THREE.ConeGeometry(.12, .18, 8), COR.bronze, w * .38, topo + .45, .3);
}
function monumentos(B, scene) {
  const det = new THREE.Group(); scene.add(det); AGORA.detalhes.push(det);   // estátuas (somem de longe)
  // Altar dos Doze Deuses: base de pedra, bloco de mármore, oferendas e vinho derramado
  { const L = LOC.altar, f = FP.altar, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, 0, y0);
    T.box(0, 0, 0, f.width, .9, f.depth, COR.pedra); T.box(0, .9, 0, f.width - .4, .2, f.depth - .4, COR.marmore); T.box(0, 1.1, -.2, 2, 1.2, 1.3, COR.marmore);
    oferendas(B, T, 2.3, 2); T.col(-.9, 1.1, 1.5, .5, .5, .02, COR.vinho, 14);
    addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, 'altar'); AGORA.predios.altar = { x: L.x, z: L.z, w: f.width, d: f.depth }; }
  // Altar de Zeus Libertador e a estátua, diante da estoa de Zeus (que olha para leste)
  { const z0 = LOC.zeus_stoa, ax = z0.x + FP.zeus_stoa.width / 2 + 3.2, y0 = groundY(ax, z0.z), T = ref(B, ax, z0.z, 0, y0);
    T.box(0, 0, 0, 1.8, 1.1, 2.6, COR.pedra); T.box(0, 1.1, 0, 2.0, .2, 2.8, COR.marmore); oferendas(B, T, 1.3, 2.6);
    addOBB(ax, z0.z, .9, 1.3, 0, 'zeus-altar'); AGORA.predios.zeus_altar = { x: ax, z: z0.z, w: 1.8, d: 2.6 };
    const sz = z0.z + 5.5, sy = groundY(ax, sz), P2 = ref(B, ax, sz, 0, sy);
    P2.box(0, 0, 0, 1.4, 1.6, 1.4, COR.pedra); P2.box(0, 1.6, 0, 1.6, .15, 1.6, COR.marmore);
    const e = estatua(det, { beard: true, himation: 0xffffff }, PEDRA_BR, 1.5, ax, sy + 1.75, sz, Math.PI / 2); e.arms[1].rotation.x = -2.4;
    addCirc(ax, sz, 1.1, 'zeus-estatua'); }
  // Heróis Epônimos: base comprida com as dez estátuas dos heróis das tribos e os quadros de avisos
  { const L = LOC.eponymous, f = FP.eponymous, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, 0, y0);
    T.box(0, 0, 0, f.width - 1.2, 1.3, f.depth, COR.pedra);
    for (let i = 0; i < 10; i++) { const z = -5.4 + i * 1.2; estatua(det, { beard: i % 3 !== 1, himation: 0xffffff }, BRONZE, 1.15, L.x, y0 + 1.3, L.z + z, Math.PI / 2); }
    for (let i = 0; i < 6; i++) T.box(.75, 1.3, -4.4 + i * 1.7, .08, .7, 1.4, 0x8a6a45);
    addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, 'eponymous'); AGORA.predios.eponymous = { x: L.x, z: L.z, w: f.width, d: f.depth }; }
  // Tiranicidas: Harmódio e Aristogíton, heróis da liberdade, em bronze sobre o pedestal
  { const L = LOC.tyrannicides, f = FP.tyrannicides, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, 0, y0), c = LOC.agora, yaw = Math.atan2(c.x - L.x, c.z - L.z);
    T.box(0, 0, 0, f.width - .8, 1.3, f.depth - .8, COR.pedra); T.box(0, 1.3, 0, f.width - .6, .15, f.depth - .6, COR.marmore);
    const a = estatua(det, { beard: false }, BRONZE, 1.15, L.x - .5, y0 + 1.45, L.z, yaw + .3); a.arms[1].rotation.x = -2.7; { const esp = new THREE.Mesh(new THREE.BoxGeometry(.05, .55, .08), BRONZE); esp.position.set(0, -.85, 0); a.arms[1].add(esp); } a.legs[0].rotation.x = -.4; a.legs[1].rotation.x = .3;
    const e = estatua(det, { beard: true, himation: 0xffffff }, BRONZE, 1.15, L.x + .6, y0 + 1.45, L.z + .2, yaw - .3); e.arms[0].rotation.x = -1.5; e.legs[0].rotation.x = .35; e.legs[1].rotation.x = -.3;
    addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, 'tyrannicides'); AGORA.predios.tyrannicides = { x: L.x, z: L.z, w: f.width, d: f.depth }; }
  // marco da ágora: pilar de pedra com a inscrição "Eu sou o limite da ágora"
  { const L = LOC.horos, y0 = groundY(L.x, L.z), T = ref(B, L.x, L.z, 0, y0);
    T.box(0, 0, 0, .55, 1.3, .55, 0x8f8c84); T.box(0, 1.3, 0, .62, .1, .62, COR.pedraEscura); for (let i = 0; i < 4; i++) T.box(0, .5 + i * .2, .28, .36, .04, .02, 0x4a4640);
    addCirc(L.x, L.z, .5, 'horos'); AGORA.predios.horos = { x: L.x, z: L.z, w: 1, d: 1 }; }
  // cacos de ostracismo (ostraka) e a ânfora, num canto da praça: pequenos e rasos, sem colisão (a praça fica livre)
  { const ox = LOC.agora.x + 9, oz = LOC.agora.z - 9, y0 = groundY(ox, oz), T = ref(B, ox, oz, 0, y0);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .3 + i * .03; T.box(Math.cos(a) * r, 0, Math.sin(a) * r, .35, .05 + (i % 3) * .02, .25, 0xa4552f, a); }
    T.col(1.0, 0, .7, .3, .22, .8, COR.barro, 10); addCirc(ox + 1.0, oz + .7, .35, 'ostraka-anfora'); AGORA.entradas.ostraka = [ox, oz]; }
  // junta as estátuas numa malha (bronze), como os vasos da oficina
  fundirMalhas(det);
}

/* ---------- estoas: o modelo do 0 A.D. (agora0ad.glb, nó "stoa") instanciado nos quatro lotes ---------- */
const ESTOAS = [   // id, lado da frente (colunata), altura; ry: a frente do modelo é +z local; girar para olhar a praça
  { id: 'royal_stoa', ry: 0, h: 6.5 },               // lado norte, frente para o sul
  { id: 'painted_stoa', ry: 0, h: 7 },               // lado norte, frente para o sul
  { id: 'zeus_stoa', ry: Math.PI / 2, h: 7 },        // lado oeste, frente para o leste
  { id: 'south_stoa', ry: Math.PI, h: 7.5 }          // lado sul, frente para o norte
];
function estoas(B, scene) {
  const blocos = new Batch();
  for (const s of ESTOAS) {
    const L = LOC[s.id], f = FP[s.id], y0 = groundY(L.x, L.z);
    const ao = Math.abs(Math.sin(s.ry)) > .5, comp = ao ? f.depth : f.width, prof = ao ? f.width : f.depth;   // comprimento e fundura no modelo
    blocos.box(L.x, y0 - .2, L.z, f.width, s.h + .2, f.depth, 0, 0xd8cfb4);   // enquanto o modelo não chega (e se falhar)
    if (s.id !== 'zeus_stoa') addOBB(L.x, L.z, f.width / 2, f.depth / 2, 0, s.id);   // a estoa é sólida (a colunata fica só para ver, como no original)
    AGORA.estoas.push({ id: s.id, x: L.x, z: L.z, w: f.width, d: f.depth, ry: s.ry, comp, prof, y0 });   // y0: chão antes do piso do salão de Zeus
    AGORA.predios[s.id] = { x: L.x, z: L.z, w: f.width, d: f.depth };
  }
  const mb = blocos.mesh(); scene.add(mb);
  // a câmera não entra nas estoas: caixa invisível do tamanho de cada uma
  interiorEstoaZeus(scene);   // a de Zeus tem salão visitável (D-088): paredes, bancos, colunata e piso com colisão própria
  const reservasCamera = new Map();
  for (const e of AGORA.estoas) {
    if (e.id === 'zeus_stoa') continue;
    const B = new Batch(); B.box(e.x, e.y0, e.z, e.w, ESTOAS.find(s => s.id === e.id).h, e.d, 0, 0);
    const reserva = B.mesh(); reserva.material.visible = false;
    scene.add(reserva); OCLUSORES.push(reserva); reservasCamera.set(e.id, reserva);
  }
  carregarGLB('0ad/agora0ad.glb').then(g => {
    const kit = criarKit(g, 'stoa', true);
    for (const e of AGORA.estoas) {   // um conjunto por estoa: o que está fora da tela não é desenhado (atualizarAgora)
      const h = ESTOAS.find(s => s.id === e.id).h, n = Math.max(1, Math.round(e.comp / e.prof / (kit.size.x / kit.size.z))), mod = e.comp / n;   // módulos de proporção parecida com a do modelo
      const c = Math.cos(e.ry), sn = Math.sin(e.ry), mats = [];
      for (let i = 0; i < n; i++) {
        const lx = -e.comp / 2 + (i + .5) * mod, x = e.x + lx * c, z = e.z - lx * sn;
        mats.push(matriz(x, (e.id === 'zeus_stoa' ? e.y0 : groundY(x, z)) + .05, z, e.ry, mod / kit.size.x, h / kit.size.y, e.prof / kit.size.z));
      }
      const ims = e.id === 'zeus_stoa' ? cascaEstoaZeus(kit, mats[0], scene) : instanciarKit(kit, mats, scene);   // um módulo só (20 : 8)
      const conjunto = { ims, x: e.x, y: groundY(e.x, e.z) + h / 2, z: e.z, r: Math.hypot(e.w / 2, e.d / 2, h / 2) + 1 };
      AGORA.conjuntosEstoa.push(conjunto);
      if (e.id === 'painted_stoa') AGORA.estoaPintadaGLB = substituirEstoaPintada(scene, e, conjunto).then(modelo => {
        if (modelo) abrirEstoaPintada(scene, e, modelo, reservasCamera.get(e.id), AGORA);
        return modelo;
      });
      if (e.id === 'royal_stoa') AGORA.estoaRealGLB = montarEstoaReal(scene, e, conjunto, reservasCamera.get(e.id), AGORA);
    }
    mb.visible = false; AGORA.estoasGLB = true;
  }).catch(err => console.warn('Estoas do 0 A.D. não carregadas (ficam os blocos):', err && err.message));
}

/* ---------- gente da praça: grupos conversando junto das estoas e do altar (figura parada, como as outras pessoas da cidade) ---------- */
// A primeira roda são os "dois cidadãos" que falam de Olímpia (TALKS do original, roupas de lá); a conversa é de missao/agora-conversas.js.
const RODAS = [   // cada roda: pessoas [x, z] de frente uma para a outra; roupa opcional (senão, a da lista TUN)
  [[-58, -56], [-56.6, -55.4], [{ tunic: 0xe4dac4, himation: 0x58627a, beard: true }, { tunic: 0xb99a68, beard: true }]],
  [[-8, -57], [-6.6, -56.2]], [[-45, 2], [-43.8, 1.2]]
];
function pessoasDaPraca(scene) {
  let k = 0;
  AGORA.rodas = RODAS.map(([a, b, roupas]) => {
    const roda = [a, b], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, G = grupoDePessoas(scene, mx, mz, PERTO_PESSOAS, 5);
    const figs = roda.map(([x, z], j) => {
      const o = roda[1 - j], roupa = roupas ? roupas[j] : { tunic: TUN[k % TUN.length], himation: k % 2 ? TUN[(k + 3) % TUN.length] : null, beard: k % 3 !== 0 };
      const f = poe(G, pessoaEmPe(roupa, x, groundY(x, z), z, Math.atan2(o[0] - x, o[1] - z)));
      if (j === 0) f.gesture = k + 1; addCirc(x, z, .4, 'npc'); k++;
      return f;
    });
    return { x: mx, z: mz, pontos: roda, figs };
  });
}

/* ---------- por quadro: telhados translúcidos com Nikos dentro; pessoas e estátuas por distância ---------- */
const _fr = new THREE.Frustum(), _pv = new THREE.Matrix4(), _esf = new THREE.Sphere(), _c = new THREE.Vector3();
export function atualizarAgora(dt, t) {
  camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv);
  for (const r of AGORA.telhados) {
    const sobOTeto = Number.isFinite(r.tetoY) && camera.position.y < r.tetoY && dentro(camera.position.x, camera.position.z, r);
    const alvo = dentro(P.x, P.z, r) && !sobOTeto ? .25 : 1;
    for (const m of r.materiais || [r.mesh.material]) {
      if (m.opacity === alvo) continue;
      m.opacity += Math.sign(alvo - m.opacity) * Math.min(.08, Math.abs(alvo - m.opacity));
      const transp = m.opacity < 1; if (m.transparent !== transp) { m.transparent = transp; m.depthWrite = !transp; m.needsUpdate = true; }
    }
  }
  // pessoas de dentro dos prédios: só perto de Nikos e só com o prédio na tela (cada corpo animado custa ~5 desenhos)
  for (const G of AGORA.grupos) {
    const perto = Math.hypot(P.x - G.x, P.z - G.z) < G.r && _fr.intersectsSphere(_esf.set(_c.set(G.x, 2, G.z), G.raio));
    if (G.g.visible !== perto) G.g.visible = perto;
    if (perto) for (const f of G.figs) { permitirCorte(f); f.anim(dt, 0); if (f.tarefa) f.tarefa(t); }
  }
  // as estoas do 0 A.D. são instanciadas (sem corte automático): cada uma só é desenhada na tela
  for (const c of AGORA.conjuntosEstoa) {
    const v = _fr.intersectsSphere(_esf.set(_c.set(c.x, c.y, c.z), c.r));
    if (c.ims[0].visible !== v) for (const im of c.ims) im.visible = v;
  }
  atualizarEstoaZeus();
  const longe = Math.hypot(P.x - LOC.agora.x, P.z - LOC.agora.z) >= PERTO_DETALHE;
  for (const d of AGORA.detalhes) if (d.visible === longe) d.visible = !longe;
}
