// Bairro do Cerâmico (zona "kerameikos" da Planta C): a oficina de cerâmica de Nikos na praça das Oficinas (lugar
// "workshops"), com torno, forno, prateleira de vasos, o mestre oleiro e o menino pintor, e o portão do Dípilo.
// Peças e proporções do original (index.html, "OFICINA DE CERÂMICA DE NIKOS"); posição e orientação adaptadas à Planta C:
// a praça aberta entre os quarteirões 042 e 043 (x -155 a -134, z -54 a -33), com a rua "oficinas" passando a oeste.
import { D, LOC } from './planta.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB, colocarPeca, criarKit, instanciarKit, matriz, fundirMalhas } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { segNearest, pointInPoly } from '../util.js';
import { P } from '../estado.js';

const MADEIRA = 0x9c7a58, TELHA = 0x9a6c5a, ARGILA = 0xb4643c;
const PECA = 'gregos/classical-pottery-set.glb';
// a oficina fica ao lado da rua; a frente (lado aberto) olha para oeste, para quem vem pela rua
const POS = { dx: 5, dz: -4 };   // deslocamento a partir do lugar "workshops" (-145, -44) → centro em (-140, -48)
const ROT = -Math.PI / 2;        // local +x → mundo +z; local +z → mundo -x

export const CERAMICO = { x: 0, z: 0, g: null, mestre: null, pintor: null, roda: null, argila: null, fogo: null, frente: [0, 0], vasos: null, telhado: null, detalhes: [] };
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

// as casas só são desenhadas perto de Nikos (a praça das Oficinas); o telhado da oficina fica translúcido com Nikos embaixo
export function atualizarCeramico() {
  const perto = CASAS.length > 0 && Math.hypot(P.x + 145, P.z + 43) < PERTO_CASAS;
  for (const m of CASAS) if (m.visible !== perto) m.visible = perto;
  if (LOTES.blocos && LOTES.blocos.visible === perto) LOTES.blocos.visible = !perto;
  // custo da oficina por distância (D-036): longe, some inteira; a meia distância, somem os detalhes pequenos
  const d = Math.hypot(P.x - CERAMICO.x, P.z - CERAMICO.z), g = CERAMICO.g;
  if (g && g.visible !== (d < OFICINA_LONGE)) g.visible = d < OFICINA_LONGE;
  const det = d < OFICINA_DETALHE;
  for (const o of CERAMICO.detalhes) if (o.visible !== det) o.visible = det;
  // corpos animados vêm com frustumCulled = false (seriam desenhados mesmo fora da tela): na oficina, com uma esfera folgada, podem ser cortados
  for (const f of [CERAMICO.mestre, CERAMICO.pintor]) if (f && f.man && !f.cortavel) {
    f.g.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const geo = o.geometry;   // pode ser a mesma de outros corpos: a folga é aplicada uma vez só (quem não corta não é afetado)
      if (!geo.userData.esferaFolgada) { if (!geo.boundingSphere) geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6; geo.userData.esferaFolgada = true; }
      o.frustumCulled = true;
    });
    f.cortavel = true;
  }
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
  g.add(B.mesh());

  // o torno gira com a argila em cima; o fogo do forno tremula
  const roda = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .07, 24), lam(MADEIRA)); roda.position.set(-1.2, .6, .4); g.add(roda);
  const argila = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .3, 18), lam(ARGILA)); argila.position.set(-1.2, .79, .4); g.add(argila);
  const fogo = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fogo.position.set(4.8, .32, -.6 + 1.32); g.add(fogo);
  Object.assign(CERAMICO, { roda, argila, fogo }); CERAMICO.detalhes.push(roda, argila);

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
  const mestre = sentado(criarFigura({ tunic: 0x8c6c4e, short: true, beard: true, hair: 0x9a948a }), -1.2, .55 - .72, 1.05, Math.PI, 1);
  const pintor = sentado(criarFigura({ tunic: 0xcfc0a0, short: true }), 1.4, .45 - .58, .6, -Math.PI / 2, .8);
  mestre.tarefa = t => {   // braços modelando a argila, torno girando, fogo tremendo
    mestre.arms[0].rotation.x = -1.1; mestre.arms[1].rotation.x = -1.1;
    roda.rotation.y = argila.rotation.y = t * 6;
    fogo.scale.setScalar(.8 + Math.sin(t * 9) * .15 + Math.sin(t * 23) * .08);
  };
  pintor.tarefa = () => { pintor.arms[1].rotation.x = -1.3; };
  CERAMICO.mestre = mestre; CERAMICO.pintor = pintor;

  // frente aberta da oficina (onde Nikos para para falar com o mestre): a oeste do telheiro, junto da rua
  CERAMICO.frente = mundo(-1.2, 3.6);
  construirDipilo(scene);
  construirFachadas(scene);
  return CERAMICO;
}

// Casas do 0 A.D. (o mesmo kit do original, "casas.glb") em quatro lotes de 7 × 7 recortados nos quarteirões 042 e 043, de frente
// para a praça das Oficinas (D-035, Planta C v1.3). Só fachada: não há interior. {x, z} = meio da fachada; f = para onde a frente
// olha (a praça); porta = lado do modelo onde fica a porta (eixo local, conferido numa prancha das 4 casas pelos 4 lados).
// Longe de Nikos, cada casa troca por um bloco simples do tamanho do lote (todos numa malha só): sem buraco no quarteirão.
const LOTE = 7, FUNDO = 6.6, PERTO_CASAS = 35, COR_LOTE = 0xbf9b77;   // 35 u: da porta da casa de Nikos (41 u) ficam os blocos
const FACHADAS = [
  { x: -133.6, z: -46.5, f: [-1, 0], k: 'houseA', porta: [-1, 0] }, { x: -133.6, z: -39.5, f: [-1, 0], k: 'houseC', porta: [0, 1] },
  { x: -155.8, z: -46.5, f: [1, 0], k: 'houseB', porta: [0, -1] }, { x: -155.8, z: -39.5, f: [1, 0], k: 'houseD', porta: [-1, 0] }
];
export const CASAS = [];         // malhas instanciadas das casas (só perto: cada uma é uma chamada de desenho)
export const LOTES = { blocos: null, casas: [] };   // blocos de longe; {x, z, hx, hz, ry} de cada casa colocada
function construirFachadas(scene) {
  const B = new Batch();
  for (const c of FACHADAS) { const x = c.x - c.f[0] * FUNDO / 2, z = c.z - c.f[1] * FUNDO / 2; B.box(x, groundY(x, z) - .3, z, Math.abs(c.f[0]) ? FUNDO : LOTE - .4, 4.5, Math.abs(c.f[0]) ? LOTE - .4 : FUNDO, 0, COR_LOTE); }
  LOTES.blocos = B.mesh(); scene.add(LOTES.blocos);
  const solido = (x, z, hx, hz) => addOBB(x, z, hx, hz, 0, 'casa');
  carregarGLB('0ad/casas.glb').then(g => {
    const occ = new Batch();
    for (const k of [...new Set(FACHADAS.map(c => c.k))]) {
      const kit = criarKit(g, k, true), sc = FUNDO / Math.max(kit.size.x, kit.size.z), mats = [];
      for (const c of FACHADAS.filter(c => c.k === k)) {
        const ry = Math.atan2(c.f[0], c.f[1]) - Math.atan2(c.porta[0], c.porta[1]);
        const portaEmX = Math.abs(c.porta[0]) > 0, fundo = (portaEmX ? kit.size.x : kit.size.z) * sc, largura = (portaEmX ? kit.size.z : kit.size.x) * sc;
        const x = c.x - c.f[0] * fundo / 2, z = c.z - c.f[1] * fundo / 2, y = groundY(x, z);
        const hx = (Math.abs(c.f[0]) ? fundo : largura) / 2, hz = (Math.abs(c.f[0]) ? largura : fundo) / 2;
        mats.push(matriz(x, y, z, ry, sc, sc, sc)); solido(x, z, hx, hz); LOTES.casas.push({ x, z, hx, hz, ry, k, f: c.f, porta: c.porta });
        occ.box(x, y, z, hx * 2 + .1, kit.size.y * sc * .9, hz * 2 + .1, 0, 0);   // um pouco maior que a colisão: a câmera não para na folga
      }
      CASAS.push(...instanciarKit(kit, mats, scene));
    }
    const m = occ.mesh(); m.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(m); OCLUSORES.push(m);   // a câmera não entra nas casas
    CASAS.forEach(im => { im.visible = false; });
  }).catch(e => {   // sem o modelo, os blocos simples ficam para sempre, com colisão do lote
    console.warn('Casas do Cerâmico não carregadas:', e && e.message);
    for (const c of FACHADAS) solido(c.x - c.f[0] * FUNDO / 2, c.z - c.f[1] * FUNDO / 2, (Math.abs(c.f[0]) ? FUNDO : LOTE - .4) / 2, (Math.abs(c.f[0]) ? LOTE - .4 : FUNDO) / 2);
  });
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
  // peça retangular: centro (d, h), comprimento ao longo da muralha (cd) e para dentro (ch)
  const peca = (d, h, cd, ch, alt, cor, tag) => {
    const [x, z] = W(d, h), y0 = groundY(x, z) - 1.2;
    B.box(x, y0, z, cd, alt + 1.2, ch, -ang, cor);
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
  { const [x, z] = W(0, hFundo); B.box(x, groundY(x, z) + 4.3, z, 2 * borda, ALTURA_MURO - 4.3, mf, -ang, COR_MURO); }
  const m = B.mesh(); scene.add(m); OCLUSORES.push(m);
}
