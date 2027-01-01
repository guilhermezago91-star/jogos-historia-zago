// Bairro do Cerâmico (zona "kerameikos" da Planta C): a oficina de cerâmica de Nikos na praça das Oficinas (lugar
// "workshops"), com torno, forno, prateleira de vasos, o mestre oleiro e o menino pintor, e o portão do Dípilo.
// Peças e proporções do original (index.html, "OFICINA DE CERÂMICA DE NIKOS"); posição e orientação adaptadas à Planta C:
// a praça aberta entre os quarteirões 042 e 043 (x -155 a -134, z -54 a -33), com a rua "oficinas" passando a oeste.
import { variar } from '../personagens/variantes.js';
import { D, LOC } from './planta.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB, colocarPeca, criarKit, instanciarKit, matriz, fundirMalhas } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc, permitirCorte } from '../personagens/npcs.js';
import { segNearest, pointInPoly } from '../util.js';
import { P } from '../estado.js';
import { luzFixa } from '../motor/cena.js';
import { RESID_V2, MURALHA_NOVA, CASAS_BAIRRO, CARPINTARIA_NOVA } from '../config.js';
import * as MURALHA from './muralha.js';

const MADEIRA = 0x9c7a58, TELHA = 0x9a6c5a, ARGILA = 0xb4643c;
const PECA = 'gregos/classical-pottery-set.glb';
// a oficina fica ao lado da rua; a frente (lado aberto) olha para oeste, para quem vem pela rua
const POS = { dx: 5, dz: -4 };   // deslocamento a partir do lugar "workshops" (-145, -44) → centro em (-140, -48)
const ROT = -Math.PI / 2;        // local +x → mundo +z; local +z → mundo -x

export const CERAMICO = { vasoFeito: null, x: 0, z: 0, g: null, mestre: null, pintor: null, roda: null, argila: null, fogo: null, frente: [0, 0], vasos: null, telhado: null, detalhes: [] };
const OFICINA_LONGE = 90, OFICINA_DETALHE = 30;   // u: a oficina some inteira / somem vasos, torno e argila (de lá, poucos pixels)

// mundo ← local da oficina
const mundo = (lx, lz) => {
  const c = Math.cos(ROT), s = Math.sin(ROT);
  return [CERAMICO.x + lx * c + lz * s, CERAMICO.z - lx * s + lz * c];
};

// local da oficina ← mundo (inversa de mundo)
const local = (x, z) => {
  const c = Math.cos(ROT), s = Math.sin(ROT), dx = x - CERAMICO.x, dz = z - CERAMICO.z;
  return [dx * c - dz * s, dx * s + dz * c];
};

// as casas só são desenhadas perto de Nikos (D-048: cada casa decide pela distância até ela); o telhado da oficina fica translúcido com Nikos embaixo
export function atualizarCeramico() {
  atualizarCasas();
  // custo da oficina por distância (D-036): longe, some inteira; a meia distância, somem os detalhes pequenos
  const d = Math.hypot(P.x - CERAMICO.x, P.z - CERAMICO.z), g = CERAMICO.g;
  if (g && g.visible !== (d < OFICINA_LONGE)) g.visible = d < OFICINA_LONGE;
  if (g && !g.visible) CERAMICO.luzForno.intensity = 0;   // a luz fica na cena e só apaga (D-149, luzFixa)
  const det = d < OFICINA_DETALHE;
  for (const o of CERAMICO.detalhes) if (o.visible !== det) o.visible = det;
  // corpos animados vêm com frustumCulled = false (seriam desenhados mesmo fora da tela): na oficina, com uma esfera folgada, podem ser cortados
  for (const f of [CERAMICO.mestre, CERAMICO.pintor]) permitirCorte(f);
  const t = CERAMICO.telhado; if (!t) return;
  const [lx, lz] = local(P.x, P.z), embaixo = Math.abs(lx) < 3.6 && Math.abs(lz) < 2.6;
  const mt = t.material, alvo = embaixo ? .25 : 1;
  if (mt.opacity === alvo) return;
  mt.opacity += Math.sign(alvo - mt.opacity) * Math.min(.08, Math.abs(alvo - mt.opacity));   // ~0,2 s
  const transp = mt.opacity < 1; if (mt.transparent !== transp) { mt.transparent = transp; mt.depthWrite = !transp; mt.needsUpdate = true; }
}

export function construirCeramico(scene) {
  const W = LOC.workshops;
  CERAMICO.x = W.x + POS.dx; CERAMICO.z = W.z + POS.dz;
  const y0 = groundY(CERAMICO.x, CERAMICO.z);
  const g = new THREE.Group(); g.position.set(CERAMICO.x, y0, CERAMICO.z); g.rotation.y = ROT; scene.add(g); CERAMICO.g = g;
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const B = new Batch();

  // telheiro de madeira e telhas
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) B.box(x, 0, z, .2, 2.6, .2, 0, MADEIRA);
  const BT = new Batch(); BT.box(0, 2.58, 0, 6.8, .16, 4.8, 0, TELHA);   // telhado à parte: fica translúcido com Nikos embaixo
  const telhado = BT.mesh(); g.add(telhado); CERAMICO.telhado = telhado;
  // base do torno de oleiro
  B.box(-1.2, 0, .4, .5, .55, .5, 0, MADEIRA);
  // forno (kámino): cúpula de barro com boca de fogo, a leste do telheiro
  B.parte(new THREE.SphereGeometry(1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a5a38, 4.8, .55, -.6);
  B.parte(new THREE.CylinderGeometry(1.35, 1.45, .55, 20), 0x8a4e30, 4.8, .27, -.6);
  // prateleira com vasos secando, monte de argila e lenha
  B.box(0, 1.16, -2.1, 3, .08, .5, 0, MADEIRA); B.box(0, .56, -2.1, 3, .08, .5, 0, MADEIRA);
  B.parte(new THREE.SphereGeometry(.6, 10, 8), 0x8a5a3c, 2, .12, 1.6, { sy: .45 });
  for (let i = 0; i < 6; i++) B.box(5.2 + (i % 3) * .15, .02 + Math.floor(i / 3) * .13, 1.6, .12, .12, 1.2, .1 * i, MADEIRA);
  // pés da prateleira e bancos do mestre e do menino (antes ficavam no ar)
  for (const x of [-1.42, 1.42]) B.box(x, 0, -2.1, .08, 1.16, .4, 0, MADEIRA);
  B.box(-1.2, 0, 1.05, .5, .5, .4, 0, MADEIRA); B.box(1.4, 0, .6, .4, .4, .4, 0, MADEIRA);
  g.add(B.mesh());

  // o torno gira com a argila em cima; o fogo do forno tremula
  const roda = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .07, 24), lam(MADEIRA)); roda.position.set(-1.2, .6, .4); g.add(roda);
  const argila = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .3, 18), lam(ARGILA)); argila.position.set(-1.2, .79, .4);
  // A distância oculta o grupo. A atividade controla a argila dentro dele.
  const detalheArgila = new THREE.Group(); detalheArgila.add(argila); g.add(detalheArgila);
  const fogo = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fogo.position.set(4.8, .32, -.6 + 1.32); g.add(fogo);
  const luzForno = new THREE.PointLight(0xff8030, 1.2, 6);
  luzForno.position.copy(fogo.position).z += .28;
  g.add(luzForno);
  Object.assign(CERAMICO, { roda, argila, fogo, luzForno: luzFixa(luzForno) }); CERAMICO.detalhes.push(roda, detalheArgila);

  // vasos do conjunto cerâmico do original (mesmo GLB do mercado e da casa), nas prateleiras e no chão
  const vasos = new THREE.Group(); g.add(vasos); CERAMICO.vasos = vasos; CERAMICO.detalhes.push(vasos);   // parados: depois de carregados, viram poucas malhas (fundirMalhas)
  Promise.all([
    ...[['Amphora_Tall', -1.1, .64], ['Vase_Wide', -.35, .64], ['Bowl_1', .4, .64], ['Amphora_Lidded', 1.1, .64], ['Oil_Lamp', -1, 1.24], ['Vase_Wide', -.2, 1.24], ['Bowl_1', .7, 1.24]]
      .map(([n, x, y]) => colocarPeca(PECA, n, vasos, { x, y, z: -2.1, s: .11 })),
    colocarPeca(PECA, 'Amphora_Tall', vasos, { x: .85, y: 0, z: .6, s: .13 })
  ]).then(() => fundirMalhas(vasos));

  // colisões por objeto (D-034): só o que está no chão bloqueia; entre os postes, Nikos anda sob o telheiro
  const circ = (lx, lz, r, tag) => addCirc(...mundo(lx, lz), r, tag);
  const caixa = (lx, lz, hx, hz, tag) => addOBB(...mundo(lx, lz), hx, hz, -ROT, tag);   // hx ao longo do x local
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) circ(x, z, .14, 'oficina-poste');
  circ(-1.2, .4, .45, 'oficina-torno');          // base e disco do torno
  circ(-1.2, 1.0, .42, 'oficina-mestre');        // mestre sentado de frente para o torno
  circ(1.4, .6, .36, 'oficina-menino');          // menino pintor sentado
  circ(.85, .6, .22, 'oficina-anfora');          // ânfora no chão
  circ(2, 1.6, .6, 'oficina-argila');            // monte de argila
  caixa(0, -2.1, 1.5, .25, 'oficina-prateleira');
  caixa(5.35, 1.6, .26, .66, 'oficina-lenha');
  circ(4.8, -.6, 1.5, 'forno');

  // o mestre oleiro no torno e o menino pintor ao lado (corpo animado vem de personagens/animado.js)
  const sentado = (f, lx, y, lz, rot, esc) => {
    f.seated = true; f.legs.forEach(l => { l.visible = false; });
    f.g.position.set(lx, y, lz); f.g.rotation.y = rot; f.g.scale.setScalar(esc); g.add(f.g);
    [f.x, f.z] = mundo(lx, lz); registrarNpc(f); return f;
  };
  const mestre = sentado(variar(criarFigura({ tunic: 0x8c6c4e, short: true, beard: true, hair: 0x9a948a }), 'oleiro'), -1.2, .55 - .72, 1.05, Math.PI, 1);
  const pintor = sentado(criarFigura({ tunic: 0xcfc0a0, short: true }), 1.4, .45 - .58, .6, -Math.PI / 2, .8);
  mestre.tarefa = t => {   // braços modelando a argila, torno girando, fogo tremendo
    mestre.arms[0].rotation.x = -1.1; mestre.arms[1].rotation.x = -1.1;
    roda.rotation.y = argila.rotation.y = t * 6;
    const chama = .8 + Math.sin(t * 9) * .15 + Math.sin(t * 23) * .08;
    fogo.scale.setScalar(chama);
    luzForno.intensity = chama * 1.5;
  };
  pintor.tarefa = () => { pintor.arms[1].rotation.x = -1.3; };
  CERAMICO.mestre = mestre; CERAMICO.pintor = pintor;

  // frente aberta da oficina (onde Nikos para para falar com o mestre): a oeste do telheiro, junto da rua
  CERAMICO.frente = mundo(-1.2, 3.6);
  construirDipilo(scene);
  construirFachadas(scene);
  return CERAMICO;
}

// Casas do 0 A.D. (o mesmo kit do original, "casas.glb") nos lotes de 7 × 7 recortados dos quarteirões, de frente para a rua ou para a
// praça (D-035 e D-048, Planta C v1.4: campo kerameikos_lots). Só fachada: não há interior. {x, z} = meio da fachada; f = para onde a
// frente olha; porta = lado do modelo onde fica a porta (eixo local, conferido numa prancha das 4 casas pelos 4 lados).
// Cada casa decide pela distância até Nikos: perto, aparece a casa do 0 A.D. (um InstancedMesh por parte de cada modelo, no máximo 24
// chamadas de desenho, sejam quantas casas forem); longe, um bloco simples do tamanho do lote (todos numa malha instanciada só): sem buraco no quarteirão.
const LOTE = 7, FUNDO = 6.6, PERTO_CASAS = CASAS_BAIRRO ? 95 : 50, COR_LOTE = 0xbf9b77;   // 50 u: da porta da casa de Nikos (41 u) ficam os blocos da praça. Com as casas de bairro (D-151), 95: a caixa destoa das vizinhas.
const PORTAS = { houseA: [-1, 0], houseC: [0, 1], houseB: [0, -1], houseD: [-1, 0] }, KITS = Object.keys(PORTAS);
const FACHADAS = [
  { x: -133.6, z: -46.5, f: [-1, 0], k: 'houseA' }, { x: -133.6, z: -39.5, f: [-1, 0], k: 'houseC' },
  { x: -155.8, z: -46.5, f: [1, 0], k: 'houseB' }, { x: -155.8, z: -39.5, f: [1, 0], k: 'houseD' }
];
export const CASAS = [];         // malhas instanciadas das casas (uma por parte do modelo; visíveis só se há casa perto)
export const LOTES = { blocos: null, casas: [], longe: 0, kits: {} };   // blocos de longe; {x, z, hx, hz, ry, fundo, k, f, porta, perto} de cada casa colocada (hx, hz no eixo do modelo)
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const angDe = f => Math.atan2(f[0], f[1]);   // giro em Y que leva o eixo +z local para f

function lotesDoJson() {
  FACHADAS.length = 4;
  // RESID_V2: os dois lotes do quarteirão 019 recebem casas da biblioteca residencial (residencial.js), não o 0 A.D. (RES-07)
  (D.kerameikos_lots || []).forEach((l, i) => { if (!(RESID_V2 && l.block === 'block_019') && !(CARPINTARIA_NOVA && l.block === 'block_051')) FACHADAS.push({ x: l.x, z: l.z, f: l.f, k: KITS[(i + 1) % KITS.length], bloco: l.block }); });
  FACHADAS.forEach(c => { c.porta = PORTAS[c.k]; });
}
// cubo unitário com telhado de duas águas, para as casas vistas de longe
function casinhaDeLonge() {
  const b = new Batch(), t = new THREE.CylinderGeometry(.62, .62, 1.06, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 3);
  t.computeBoundingBox(); const q = t.boundingBox; t.translate(-(q.min.x + q.max.x) / 2, -q.min.y, 0); t.scale(1.1 / (q.max.x - q.min.x), .3 / (q.max.y - q.min.y), 1);
  b.box(0, 0, 0, 1, .68, 1, 0, 0xc79c68); b.geom(t.toNonIndexed().translate(0, .67, 0), 0x9a5236);
  return b.mesh().geometry;
}
function construirFachadas(scene) {
  lotesDoJson();
  const centro = c => [c.x - c.f[0] * FUNDO / 2, c.z - c.f[1] * FUNDO / 2];
  // blocos de longe: um cubo instanciado por lote (as casas de perto zeram a própria instância)
  const geo = CASAS_BAIRRO ? casinhaDeLonge() : new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const blocos = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(CASAS_BAIRRO ? { vertexColors: true } : { color: COR_LOTE }), FACHADAS.length);
  const Mb = FACHADAS.map(c => { const [x, z] = centro(c); return matriz(x, groundY(x, z) - .3, z, angDe(c.f), LOTE - .4, 4.8, FUNDO); });
  Mb.forEach((M, i) => blocos.setMatrixAt(i, M)); blocos.frustumCulled = false; blocos.receiveShadow = true; scene.add(blocos); LOTES.blocos = blocos; LOTES.longe = FACHADAS.length;
  LOTES.Mb = Mb;
  const solido = (x, z, hx, hz, ry) => addOBB(x, z, hx, hz, -ry, 'casa');
  carregarGLB('0ad/casas.glb').then(g => {
    const occ = new Batch();
    for (const k of KITS) {
      const lista = FACHADAS.map((c, i) => [c, i]).filter(([c]) => c.k === k); if (!lista.length) continue;
      const kit = criarKit(g, k, true), sc = FUNDO / Math.max(kit.size.x, kit.size.z), mats = [];
      for (const [c, i] of lista) {
        const ry = angDe(c.f) - angDe(c.porta), portaEmX = Math.abs(c.porta[0]) > 0, fundo = (portaEmX ? kit.size.x : kit.size.z) * sc;
        const x = c.x - c.f[0] * fundo / 2, z = c.z - c.f[1] * fundo / 2, y = groundY(x, z), hx = kit.size.x * sc / 2, hz = kit.size.z * sc / 2;
        const M = matriz(x, y, z, ry, sc, sc, sc); mats.push(M); solido(x, z, hx, hz, ry);
        LOTES.casas.push({ x, z, hx, hz, ry, fundo, k, f: c.f, porta: c.porta, bloco: c.bloco, i, M, perto: null });
        occ.box(x, y, z, hx * 2 + .1, kit.size.y * sc * .9, hz * 2 + .1, ry, 0);   // um pouco maior que a colisão: a câmera não para na folga
      }
      const ims = instanciarKit(kit, mats, scene); ims.forEach(im => { im.visible = false; im.count = 0; });
      LOTES.kits[k] = { ims, kit, casas: LOTES.casas.filter(c => c.k === k) }; CASAS.push(...ims);
    }
    const m = occ.mesh(); m.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(m); OCLUSORES.push(m);   // a câmera não entra nas casas
    atualizarCasas();
  }).catch(e => {   // sem o modelo, os blocos simples ficam para sempre, com colisão do lote
    console.warn('Casas do Cerâmico não carregadas:', e && e.message);
    for (const c of FACHADAS) { const [x, z] = centro(c); solido(x, z, (LOTE - .4) / 2, FUNDO / 2, angDe(c.f)); }
  });
}

// perto: a casa do 0 A.D. no lugar do bloco; longe: o bloco. Só mexe nas matrizes quando alguma casa muda de lado (a cada passagem pela fronteira).
function atualizarCasas() {
  const cs = LOTES.casas; if (!cs.length) return;
  let mudou = false;
  for (const c of cs) { const p = Math.hypot(P.x - c.x, P.z - c.z) < PERTO_CASAS; if (p !== c.perto) { c.perto = p; mudou = true; } }
  if (!mudou) return;
  const t = new THREE.Matrix4();
  for (const k in LOTES.kits) {
    const { ims, kit, casas } = LOTES.kits[k], ativas = casas.filter(c => c.perto);
    ims.forEach((im, pi) => { ativas.forEach((c, j) => { t.multiplyMatrices(c.M, kit.parts[pi].m); im.setMatrixAt(j, t); }); im.count = ativas.length; im.visible = ativas.length > 0; im.instanceMatrix.needsUpdate = true; });
  }
  for (const c of cs) LOTES.blocos.setMatrixAt(c.i, c.perto ? ZERO : LOTES.Mb[c.i]);
  LOTES.blocos.instanceMatrix.needsUpdate = true; LOTES.longe = FACHADAS.length - cs.filter(c => c.perto).length;
}

// Dípilo como portão de pátio (D-033, Planta C v1.3, campo gates.dipylon.court): o vão da muralha é a boca do pátio, com as
// duas torres externas que a muralha já põe (cidade.js); o pátio fica recuado para dentro da cidade, cercado por dois muros
// laterais e, no fundo, um muro com DUAS passagens lado a lado (pilar no meio) entre duas torres internas.
// Medidas em DIPILO.pecas: d = ao longo da muralha, h = para dentro da cidade, a partir do centro do vão.
const COR_MURO = 0xd0c19c, COR_TORRE = 0xbfae84, COR_PORTA = 0x6e4a2e, ALTURA_MURO = 6.5;
export const DIPILO = { x: 0, z: 0, t: [1, 0], n: [0, 1], c: null, pecas: [], passagens: [] };
function construirDipilo(scene) {
  const gate = D.gates.find(x => x.id === 'dipylon'), C = gate && gate.court; if (!C) return;
  let t = null;
  for (let i = 0; i < D.wall.length - 1 && !t; i++) {
    const a = D.wall[i], b = D.wall[i + 1];
    if (segNearest(gate.x, gate.z, a[0], a[1], b[0], b[1]).d < 2) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  }
  if (!t) return;
  let n = [-t[1], t[0]];
  if (!pointInPoly(gate.x + n[0] * 3, gate.z + n[1] * 3, D.wall)) n = [-n[0], -n[1]];   // n aponta para dentro da cidade
  Object.assign(DIPILO, { x: gate.x, z: gate.z, t, n, c: C });
  const W = (d, h) => [gate.x + t[0] * d + n[0] * h, gate.z + t[1] * d + n[1] * h];
  const ang = Math.atan2(t[1], t[0]), B = new Batch();
  const pedra = MURALHA_NOVA ? MURALHA.conjunto() : null, BP = pedra ? new Batch() : B;   // muros e torres vestem a pedra da muralha (D-122); as portas ficam
  // peça retangular: centro (d, h), comprimento ao longo da muralha (cd) e para dentro (ch)
  const peca = (d, h, cd, ch, alt, cor, tag) => {
    const [x, z] = W(d, h), y0 = groundY(x, z) - 1.2;
    BP.box(x, y0, z, cd, alt + 1.2, ch, -ang, cor);
    if (pedra && cor === COR_TORRE) pedra.torre(x, y0, z, ang, cd, alt + 1.2);
    else if (pedra) pedra.muro(x, y0, z, Math.max(cd, ch), alt + 1.2, cd >= ch ? ang : ang + Math.PI / 2, Math.min(cd, ch));
    if (tag) { addOBB(x, z, cd / 2, ch / 2, ang, tag); DIPILO.pecas.push({ d, h, cd, ch, tag }); }
  };
  const L = C.largura_interna / 2, P = C.profundidade, ml = C.muro_lateral, mf = C.muro_fundo, pa = C.passagem, pi = C.pilar, ti = C.torre_interna;
  const hFundo = P + mf / 2, borda = pi / 2 + pa;   // centro do muro do fundo; d onde acaba cada passagem
  for (const s of [-1, 1]) {
    peca(s * (L + ml / 2), (2 + P) / 2, ml, P - 2, ALTURA_MURO, COR_MURO, 'dipilo-lateral');                         // muro lateral (começa atrás da torre externa)
    peca(s * (borda + (L + ml - borda) / 2), hFundo, L + ml - borda, mf, ALTURA_MURO, COR_MURO, 'dipilo-fundo');      // muro do fundo, entre passagem e torre
    peca(s * (L + ml / 2), P + ti / 2, ti, ti, 11, COR_TORRE, 'dipilo-torre');                                      // torre interna
    DIPILO.passagens.push(W(s * (pi / 2 + pa / 2), hFundo));
    // portas de duas folhas, abertas a 90° para o lado da cidade, presas nos batentes (com colisão fina)
    for (const dd of [pi / 2 + .08, borda - .08]) {
      const [px, pz] = W(s * dd, P + mf + pa / 4);
      B.box(px, groundY(px, pz), pz, .12, 3.9, pa / 2, -ang, COR_PORTA); addOBB(px, pz, .06, pa / 4, ang, 'dipilo-porta');
    }
  }
  peca(0, hFundo, pi, mf, ALTURA_MURO, COR_MURO, 'dipilo-pilar');                                                     // pilar entre as passagens
  // verga sobre as duas passagens (só visual: fica acima da cabeça)
  { const [x, z] = W(0, hFundo); BP.box(x, groundY(x, z) + 4.3, z, 2 * borda, ALTURA_MURO - 4.3, mf, -ang, COR_MURO); if (pedra) pedra.muro(x, groundY(x, z) + 4.3, z, 2 * borda, ALTURA_MURO - 4.3, ang, mf); }
  const m = B.mesh(); scene.add(m); OCLUSORES.push(m);
  if (pedra) { const r = BP.mesh(); scene.add(r); OCLUSORES.push(r); pedra.vestir(scene, r, 'dipilo-0ad'); }
  construirProteichisma(scene, gate, t, n);
}

// Muro de proteção (proteichisma) diante da torre oeste do Dípilo, a poucos passos da muralha, com o corredor da estrada de ronda entre os dois
// (Theocharaki 2011: a evidência mais antiga está na frente da torre oeste, 2ª metade do séc. V). Só esse trecho; o fosso fica mais para fora (planta.js).
export const PROTEICHISMA = { x: 0, z: 0, hx: 0, hz: 0, ang: 0, alt: 0 };
function construirProteichisma(scene, gate, t, n) {
  const O = gate.outworks && gate.outworks.proteichisma; if (!O) return;
  const out = [-n[0], -n[1]], dc = (O.d_de + O.d_ate) / 2, len = O.d_ate - O.d_de, ang = Math.atan2(t[1], t[0]);
  let reservaDepois = null;
  const x = gate.x + t[0] * dc + out[0] * O.distancia, z = gate.z + t[1] * dc + out[1] * O.distancia, B = new Batch(), y0 = groundY(x, z) - 1.2;
  B.box(x, y0, z, len, O.altura + 1.2, O.espessura, -ang, COR_MURO);
  if (MURALHA_NOVA) { const pedra = MURALHA.conjunto(), n6 = Math.ceil(len / 5); for (let k = 0; k < n6; k++) { const u = (k + .5) * len / n6 - len / 2; pedra.muro(x + t[0] * u, y0, z + t[1] * u, len / n6, O.altura + 1.2, ang, O.espessura); } reservaDepois = pedra; }
  else B.box(x, y0 + O.altura + 1.2, z, len + .3, .22, O.espessura + .3, -ang, COR_TORRE);   // capa de pedra por cima
  addOBB(x, z, len / 2, O.espessura / 2, ang, 'proteichisma');
  Object.assign(PROTEICHISMA, { x, z, hx: len / 2, hz: O.espessura / 2, ang, alt: O.altura });
  const m = B.mesh(); scene.add(m); OCLUSORES.push(m);
  if (reservaDepois) reservaDepois.vestir(scene, m, 'proteichisma-0ad');
}
