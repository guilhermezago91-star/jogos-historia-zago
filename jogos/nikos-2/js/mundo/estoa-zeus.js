// Estoa de Zeus Eleutherios: interior visitável (pedido do professor, 10/12/2026, D-088).
// A casca continua a mesma: o modelo "stoa" do 0 A.D. (agora0ad.glb), no mesmo lote da Planta C (8 × 20 u, centro −68; −49, frente
// para o leste). Muda só o que fica por dentro da colunata:
//   · sai o painel interno do modelo (paredinha solta no meio do salão, com quadros, porta e escudo: pinturas de Eufranor e escudos
//     dedicados são do séc. IV a.C. em diante, fora de 415 a.C.); a fachada, o telhado e as paredes de fora não mudam
//   · o salão fica inteiro, de 6 u de fundo: soco de calcário, reboco claro e faixa de meandro (hipótese) nas três paredes
//   · fileira central de 4 colunas jônicas, com o dobro do vão da colunata da frente, feitas com a própria coluna do modelo
//   · madeiramento do telhado à vista (viga de cumeeira sobre as colunas, vigas transversais, frechais e caibros)
//   · bancos corridos de pedra junto às paredes norte, oeste e sul
// Medidas internas tiradas do modelo já montado (raios no jogo, 10/12/2026), relativas ao lote; valem enquanto o lote e o modelo forem
// os mesmos (o teste de fumaça confere entrada, paredes, bancos e colunas).
import { LOC, FP } from './planta.js';
import { addOBB, addCirc, addPisoOBB, groundY, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { P } from '../estado.js';
import { aviso } from '../ui/dialogo.js';
import { paredesEstoaZeus } from './estoa-paredes.js';

const COR = { calcario: 0xdcd2bc, socco: 0xbcae92, reboco: 0xf4ecd9, madeira: 0x8a6440, madeiraEsc: 0x6e4e31, tabua: 0xa07a52, banco: 0xd6ccb5, bancoPe: 0xc2b79e, vermelho: 0x9c3b2a };

// o salão, em coordenadas do mundo (lote −72…−64 em x, −59…−39 em z)
export function medidasEstoaZeus() {
  const L = LOC.zeus_stoa, f = FP.zeus_stoa, x0 = L.x - f.width / 2, x1 = L.x + f.width / 2, z0 = L.z - f.depth / 2, z1 = L.z + f.depth / 2;
  return {
    L, x0, x1, z0, z1,
    piso: .68,                 // altura do piso (topo do embasamento) acima do chão
    fundo: x0 + .64,           // face interna da parede de trás (oeste)
    colunata: x1 - 1.05,       // eixo da colunata da frente
    norte: z1 - 3.5,           // face interna da parede norte (com o revestimento novo; o modelo é centrado em z = −50)
    sul: z0 + 1.45,            // face interna da parede sul (com o revestimento novo)
    meio: L.x,                 // cumeeira do telhado e eixo da fileira interna de colunas
    // o telhado do modelo é uma superfície só (telhas por cima e por baixo), de duas águas: 6,15 u na cumeeira, caindo 0,222 u por u
    // (5,44 u junto à parede de trás). Nada do interior passa dele (senão apareceria por cima das telhas).
    telhado: x => 6.15 - .222 * Math.abs(x - L.x),
    topoColuna: 5.0            // topo das colunas internas (sob a viga longitudinal)
  };
}

// o lote como era antes (sólido, D-038): para quem sorteia pontos na praça continuar com o mesmo resultado (pedras da praça)
export function noLoteEstoaZeus(x, z, r) {
  const m = medidasEstoaZeus(), dx = Math.max(m.x0 - x, 0, x - m.x1), dz = Math.max(m.z0 - z, 0, z - m.z1);
  return dx * dx + dz * dz < r * r;
}

export const ESTOA_ZEUS = { y0: 0, pronto: false, dentro: false, colunas: [], area: null, entrada: null };

/* ---------- casca: o modelo sem o painel solto do meio (só para esta estoa; as outras três continuam instanciadas) ---------- */
// kit: criarKit do nó "stoa"; M: a matriz da cópia desta estoa. Devolve as malhas (uma por material), já no mundo.
export function cascaEstoaZeus(kit, M, scene) {
  const m = medidasEstoaZeus(), y0 = ESTOA_ZEUS.y0;   // chão do lote, medido antes do piso do salão
  const caixa = { x0: m.fundo + .12, x1: m.colunata - .45, z0: m.z0 + .9, z1: m.z1 - 1.3, y0: y0 + m.piso + .015, y1: y0 + 5.5 };   // o que sai (o piso, a 0,68, fica)
  const out = [], t = new THREE.Matrix4();
  for (const p of kit.parts) {
    t.multiplyMatrices(M, p.m);
    const g = (p.geo.index ? p.geo.toNonIndexed() : p.geo.clone()); g.applyMatrix4(t);
    const keep = filtrar(g, (a, b, c) => {
      const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
      if (cx < m.fundo && cx > m.fundo - .15 && cy > y0 + .75 && cy < y0 + 1.4 && Math.abs(cz - (m.L.z - .7)) < .55) return false;
      return !(cx > caixa.x0 && cx < caixa.x1 && cz > caixa.z0 && cz < caixa.z1 && cy > caixa.y0 && cy < caixa.y1);
    });
    const mesh = new THREE.Mesh(keep, p.mat); mesh.receiveShadow = true; scene.add(mesh); out.push(mesh);
    ESTOA_ZEUS._fonte = ESTOA_ZEUS._fonte || []; ESTOA_ZEUS._fonte.push({ g, mat: p.mat });   // para tirar a coluna (abaixo)
  }
  colunasInternas(scene);
  return out;
}

// triângulos que passam no teste, numa geometria nova (todos os atributos)
function filtrar(g, passa) {
  const P0 = g.attributes.position, n = P0.count / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fica = [];
  for (let t = 0; t < n; t++) { a.fromBufferAttribute(P0, 3 * t); b.fromBufferAttribute(P0, 3 * t + 1); c.fromBufferAttribute(P0, 3 * t + 2); if (passa(a, b, c)) fica.push(t); }
  const ng = new THREE.BufferGeometry();
  for (const nome in g.attributes) {
    const A = g.attributes[nome], k = A.itemSize, arr = new Float32Array(fica.length * 3 * k), ler = ['getX', 'getY', 'getZ', 'getW'];
    fica.forEach((t, i) => { for (let v = 0; v < 3; v++) for (let j = 0; j < k; j++) arr[(i * 3 + v) * k + j] = A[ler[j]](3 * t + v); });   // getX… já desfaz a compressão (normalized) e o intercalado do GLB
    ng.setAttribute(nome, new THREE.BufferAttribute(arr, k));
  }
  return ng;
}

/* ---------- colunas jônicas internas: a coluna da frente do próprio modelo, com o fuste alongado até a viga de cumeeira ---------- */
function colunasInternas(scene) {
  const m = medidasEstoaZeus(), y0 = ESTOA_ZEUS.y0, zc = m.L.z - 1, R = .95;   // a coluna da colunata em z = −50 (raio que pega as volutas; a arquitrave, comprida, fica de fora)
  const yPiso = m.piso, yCap = 3.88, yTopo = 4.29, alvoTopo = m.topoColuna;   // no modelo: base 0,82–1,11, fuste até 4,28, capitel 3,90–4,21; topo pedido: sob a viga
  const extra = alvoTopo - yTopo, yA = yPiso + .55;   // estica só o fuste, entre a base e o capitel
  const zs = [-6, -2, 2, 6].map(d => m.L.z - 1 + d);  // o dobro do vão da frente (2 u), centrado na colunata
  for (const F of ESTOA_ZEUS._fonte) {
    const col = filtrar(F.g, (a, b, c) => [a, b, c].every(v => Math.hypot(v.x - m.colunata, v.z - zc) < R && v.y - y0 > yPiso - .02 && v.y - y0 < yTopo + .01));
    const Pp = col.attributes.position; if (!Pp || !Pp.count) continue;
    col.computeBoundingBox(); const bb = col.boundingBox, b0 = bb.min.y - y0, b1 = bb.max.y - y0, fuste = b0 < 1 && b1 > 4;
    // o fuste é uma peça só, do pé ao topo: estica inteiro, com o pé descido para dentro da base (a faixa escura do pé da
    // textura, que no modelo fica escondida no toro, continua escondida depois de esticada)
    const pe = .74, kF = (alvoTopo - pe) / (b1 - b0);
    for (let i = 0; i < Pp.count; i++) {
      let y = Pp.getY(i) - y0;   // altura acima do chão do lote
      if (fuste) y = pe + (y - b0) * kF;
      else if (y > yCap) y += extra; else if (y > yA) y = yA + (y - yA) * (yCap + extra - yA) / (yCap - yA);
      Pp.setXYZ(i, Pp.getX(i) - m.colunata, y0 + y, Pp.getZ(i) - zc);
    }
    const im = new THREE.InstancedMesh(col, F.mat, zs.length), M = new THREE.Matrix4();
    zs.forEach((z, i) => im.setMatrixAt(i, M.makeTranslation(m.meio, 0, z)));
    im.receiveShadow = true; scene.add(im); ESTOA_ZEUS.colunas.push(im);
  }
  ESTOA_ZEUS._fonte = null;
  for (const z of zs) addCirc(m.meio, z, .36, 'estoa-zeus-coluna');
  ESTOA_ZEUS.zsColunas = zs;
}

/* ---------- paredes por dentro, madeiramento, bancos, pisos e colisões (não depende do modelo carregar) ---------- */
export function interiorEstoaZeus(scene) {
  const m = medidasEstoaZeus(), y0 = ESTOA_ZEUS.y0 = groundY(m.L.x, m.L.z), yp = y0 + m.piso, comp = m.norte - m.sul, zm = (m.norte + m.sul) / 2;
  const W = new Batch(), D = new Batch();   // W: paredes (bloqueiam a câmera); D: madeira e bancos
  const fx = m.colunata - .3, lx = fx - m.fundo, cx = (fx + m.fundo) / 2, T = x => y0 + m.telhado(x) - .03;   // T: logo abaixo das telhas
  // parede oeste (fundo): reboco até o telhado, soco de calcário e uma faixa vermelha sob o meandro
  W.box(m.fundo + .06, yp, zm, .12, T(m.fundo + .12) - yp, comp, 0, COR.reboco);
  W.box(m.fundo + .14, yp, zm, .06, .95, comp, 0, COR.socco);
  W.box(m.fundo + .15, yp + .95, zm, .06, .06, comp, 0, COR.vermelho);
  // paredes norte e sul: da parede de trás até a colunata, com o oitão acompanhando as duas águas do telhado
  const oitao = new THREE.Shape(); oitao.moveTo(m.fundo, yp); oitao.lineTo(fx, yp); oitao.lineTo(fx, T(fx)); oitao.lineTo(m.meio, T(m.meio)); oitao.lineTo(m.fundo, T(m.fundo)); oitao.closePath();
  const gOitao = new THREE.ExtrudeGeometry(oitao, { depth: .12, bevelEnabled: false });
  for (const [z, s] of [[m.norte, 1], [m.sul, -1]]) {
    W.parte(gOitao, COR.reboco, 0, 0, s > 0 ? z : z - .12);
    W.box(cx, yp, z - s * .02, lx, .95, .06, 0, COR.socco);
    W.box(cx, yp + .95, z - s * .03, lx, .06, .06, 0, COR.vermelho);
  }
  // madeiramento (hipótese, como na prancha): viga longitudinal sobre as colunas internas, vigas transversais (tirantes) a cada 2 u
  // entre as colunas, pendural sobre cada coluna sustentando a viga da cumeeira, caibros a cada 1 u e forro de tábuas
  const yEp = y0 + m.topoColuna, yTir = y0 + 5.04, yCum = T(m.meio) - .3;
  D.box(m.meio, yEp, zm, .38, .32, comp, 0, COR.madeiraEsc);                                   // viga longitudinal (epistílio de madeira)
  for (let z = m.L.z - 8; z < m.norte - .3; z += 2) if (z > m.sul + .3) D.box(cx + .02, yTir, z, lx - .04, .22, .2, 0, COR.madeira);   // tirantes
  for (const z of [-6, -2, 2, 6].map(d => m.L.z - 1 + d)) D.box(m.meio, yEp + .32, z, .2, yCum - yEp - .32, .2, 0, COR.madeira);      // pendurais
  D.box(m.meio, yCum, zm, .26, .26, comp, 0, COR.madeiraEsc);                                   // viga da cumeeira
  D.box(m.fundo + .27, T(m.fundo + .27) - .32, zm, .26, .24, comp, 0, COR.madeira);               // frechal na parede de trás
  const inclinada = (xa, xb, desce, alt, larg, cor, z, prof) => {   // peça que acompanha a água do telhado, de xa a xb
    const ya = T(xa) - desce, yb = T(xb) - desce, len = Math.hypot(xb - xa, yb - ya);
    D.parte(new THREE.BoxGeometry(len, alt, prof), cor, (xa + xb) / 2, (ya + yb) / 2 - alt / 2, z, { rz: Math.atan2(yb - ya, xb - xa) });
  };
  inclinada(m.fundo, m.meio, 0, .03, 0, COR.tabua, zm, comp); inclinada(m.meio, fx + .3, 0, .03, 0, COR.tabua, zm, comp);   // forro
  for (let z = m.sul + .5; z < m.norte - .2; z += 1) { inclinada(m.fundo + .12, m.meio, .03, .12, 0, COR.madeiraEsc, z, .1); inclinada(m.meio, fx + .3, .03, .12, 0, COR.madeiraEsc, z, .1); }
  // bancos corridos de pedra (assento a 0,45 u): oeste em três trechos (vãos diante das colunas internas não importam: ficam longe),
  // norte e sul inteiros; tampo e apoios
  const banco = (x, z, cl, ao) => {   // ao: ao longo de z (parede oeste) ou de x (norte/sul)
    const w = ao ? .5 : cl, d = ao ? cl : .5;
    D.box(x, yp + .36, z, w, .09, d, 0, COR.banco);
    const n = Math.max(2, Math.round(cl / 1.6));
    for (let i = 0; i < n; i++) { const t = -cl / 2 + .25 + i * (cl - .5) / (n - 1); D.box(x + (ao ? 0 : t), yp, z + (ao ? t : 0), ao ? .4 : .18, .36, ao ? .18 : .4, 0, COR.bancoPe); }
    addOBB(x, z, w / 2, d / 2, 0, 'estoa-zeus-banco');
  };
  const xb = m.fundo + .12 + .3, trecho = (comp - 2.4) / 3;
  for (let i = 0; i < 3; i++) banco(xb, m.sul + .6 + trecho / 2 + i * (trecho + .6), trecho, true);
  for (const [z, s] of [[m.norte, -1], [m.sul, 1]]) banco((m.fundo + 1.3 + fx - .6) / 2, z + s * .37, fx - .6 - m.fundo - 1.3, false);
  const mw = W.mesh(), md = D.mesh(); scene.add(mw, md); OCLUSORES.push(mw);
  OCLUSORES.push(...paredesEstoaZeus(scene, mw, y0));   // por fora, cantaria no lugar do reboco liso (D-167)
  // faixa de meandro (azul, vermelho e ocre, hipótese), pintada nas três paredes a ~3,6 u do piso
  scene.add(faixaMeandro(m, yp + 3.45, cx, lx, comp, zm));
  // colisões: paredes, colunata da frente (uma coluna a cada 2 u), e o lote fora do salão (antas, pontas)
  // (tudo dentro do lote: quem andava fora dele continua andando igual)
  addOBB((m.x0 + m.fundo + .12) / 2, m.L.z, (m.fundo + .12 - m.x0) / 2, (m.z1 - m.z0) / 2, 0, 'estoa-zeus-parede');
  addOBB(m.L.x, (m.norte + m.z1) / 2, (m.x1 - m.x0) / 2, (m.z1 - m.norte) / 2 - .06, 0, 'estoa-zeus-parede');
  addOBB(m.L.x, (m.sul + m.z0) / 2, (m.x1 - m.x0) / 2, (m.sul - m.z0) / 2 - .06, 0, 'estoa-zeus-parede');
  for (let z = m.L.z - 9; z <= m.L.z + 7.01; z += 2) if (z > m.sul && z < m.norte) addCirc(m.colunata, z, .34, 'estoa-zeus-colunata');
  // a câmera desvia das colunas (da frente e de dentro), como das do Hefesteion: cilindros invisíveis na lista de oclusores
  const occ = new Batch(), cil = new THREE.CylinderGeometry(.3, .3, 4.3, 8);
  for (let z = m.L.z - 9; z <= m.L.z + 7.01; z += 2) occ.parte(cil, 0, m.colunata, yp + 2.15, z);
  for (const d of [-6, -2, 2, 6]) occ.parte(cil, 0, m.meio, yp + 2.15, m.L.z - 1 + d);
  const om = occ.mesh(); om.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(om); OCLUSORES.push(om);
  // piso do salão e os dois degraus da frente
  addPisoOBB((m.colunata + .45 + m.fundo) / 2, zm, (m.colunata + .45 - m.fundo) / 2, comp / 2, 0, y0 + m.piso);
  addPisoOBB(m.x1 - .3, zm, .15, comp / 2, 0, y0 + .47);
  addPisoOBB(m.x1 - .1, zm, .1, comp / 2, 0, y0 + .26);
  ESTOA_ZEUS.area = { x0: m.fundo, x1: m.colunata + .3, z0: m.sul, z1: m.norte };
  ESTOA_ZEUS.entrada = { fora: [m.x1 + 2, m.L.z], dentro: [m.meio + 1.4, m.L.z - 1] };
  ESTOA_ZEUS.pronto = true;
  return ESTOA_ZEUS;
}

// faixa pintada: textura de meandro desenhada uma vez (canvas), num plano por parede
function faixaMeandro(m, y, cx, lx, comp, zm) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 16; const g = cv.getContext('2d');
  g.fillStyle = '#9c3b2a'; g.fillRect(0, 0, 64, 16);
  g.fillStyle = '#e6d5ad'; g.fillRect(0, 3, 64, 10);
  g.strokeStyle = '#2f5d8a'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i < 4; i++) { const o = i * 16; g.moveTo(o + 1, 12); g.lineTo(o + 1, 5); g.lineTo(o + 11, 5); g.lineTo(o + 11, 10); g.lineTo(o + 6, 10); g.lineTo(o + 6, 7.5); g.moveTo(o + 11, 12); g.lineTo(o + 17, 12); }
  g.stroke();
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.magFilter = THREE.NearestFilter; tx.anisotropy = 4;
  const h = .4, grupo = new THREE.Group(), mat = (rep) => { const t = tx.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); return new THREE.MeshLambertMaterial({ map: t }); };
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(comp, h), mat(comp / 1.6)); fundo.rotation.y = Math.PI / 2; fundo.position.set(m.fundo + .125, y, zm); grupo.add(fundo);
  const n = new THREE.Mesh(new THREE.PlaneGeometry(lx, h), mat(lx / 1.6)); n.rotation.y = Math.PI; n.position.set(cx, y, m.norte - .005); grupo.add(n);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(lx, h), mat(lx / 1.6)); s.position.set(cx, y, m.sul + .005); grupo.add(s);
  return grupo;
}

/* ---------- por quadro: com Nikos no salão, a câmera usa o modo de interior, mais baixa que nas casas (fica sob as vigas, ~3,5 u) ---------- */
const CAM_SALAO = { dist: 4.5, pitch: .3 };
let avisoEm = -1e9;
export function atualizarEstoaZeus() {
  const a = ESTOA_ZEUS.area; if (!a) return;
  const d = P.x > a.x0 && P.x < a.x1 && P.z > a.z0 && P.z < a.z1;
  // aviso no alto da tela ao entrar (pedido do professor, 11/12/2026); não repete se Nikos sair e voltar logo
  if (d && !ESTOA_ZEUS.dentro && performance.now() - avisoEm > 30000) {
    avisoEm = performance.now();
    aviso('STOA DE ZEUS · pórtico público, onde os atenienses conversavam e se protegiam do sol', 6000);
  }
  ESTOA_ZEUS.dentro = d;
  if (d) P.interior = true;
  P.interiorCam = d ? CAM_SALAO : null;
}
