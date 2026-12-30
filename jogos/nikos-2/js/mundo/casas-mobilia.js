// Móveis e objetos das casas de visita (casas-visita.js): camas, teares, fogareiros, mesas, baús, prateleiras de vasos e o que é próprio de
// cada ofício. Tudo encostado nas paredes para sobrar passagem. Coordenadas da casa: x para a direita e z para a rua; g = giro em graus
// (0: costas para o fundo; 90: costas para a esquerda; -90: costas para a direita). Uma malha por casa, desenhada só de perto.
import { Batch } from './geometria.js';
import { addOBB } from './colisao.js';
import { P } from '../estado.js';

const MAD = 0x7d5532, ESC = 0x5b3b22, BARRO = 0xb9653a, NEGRO = 0x33231c, LINHO = 0xe6d8b8, PALHA = 0xc2a25c, LA = 0xeadfc9, PEDRA = 0xb9ad97, COURO = 0x8a4e2a, BRONZE = 0xa8783a, VERM = 0x9c3b2c, AZUL = 0x3f5f7a;
const CIL = {}, cil = (a, b, n = 10) => CIL[a + '/' + b + '/' + n] || (CIL[a + '/' + b + '/' + n] = new THREE.CylinderGeometry(a, b, 1, n));
let ESF = null;

// cada peça desenha em torno de (0,0), com as costas em -z; c: meia largura e meio fundo da colisão (sem c, passa-se por cima)
const vaso = (q, x, y, z, k = 1, cor = BARRO) => {   // pé, bojo, ombro, gargalo e boca
  for (const [a, b, h, dy, cc] of [[.05, .045, .05, 0, cor], [.13, .06, .14, .05, cor], [.13, .13, .05, .19, NEGRO], [.06, .13, .1, .24, cor], [.05, .055, .08, .34, NEGRO], [.075, .055, .025, .42, cor]]) q.cil(a * k, b * k, h * k, x, y + dy * k, z, cc);
};
const PECAS = {
  cama: { c: [.95, .42], f(q) {   // kline simples: pés, estrado, colchão, almofada e manta listrada
    for (const x of [-.86, .86]) for (const z of [-.34, .34]) q.cx(x, 0, z, .09, x < 0 ? .72 : .5, .09, ESC);
    q.cx(0, .34, 0, 1.8, .08, .78, MAD); q.cx(.02, .42, 0, 1.7, .12, .74, LINHO); q.cx(-.66, .54, 0, .34, .13, .6, VERM);
    q.cx(.35, .53, 0, .95, .03, .78, AZUL); for (const x of [-.02, .3, .62]) q.cx(x, .535, 0, .07, .035, .79, LINHO); q.cx(-.86, .6, 0, .06, .1, .72, MAD);
  } },
  esteira: { f(q) { q.cx(0, .015, 0, 1.7, .035, .75, PALHA); for (const z of [-.3, -.1, .1, .3]) q.cx(0, .02, z, 1.68, .035, .03, 0xa4843f); q.cx(-.62, .05, 0, .32, .1, .5, LINHO); q.cx(.4, .05, 0, .75, .04, .7, 0x8c6d4d); } },
  tear: { c: [.68, .16], f(q) {   // tear vertical, com o pano começado em cima e os pesos de barro embaixo
    for (const x of [-.6, .6]) q.cx(x, 0, -.02, .08, 1.8, .08, ESC); q.cx(0, 1.7, -.02, 1.4, .08, .08, ESC); q.cx(0, .85, .06, 1.25, .05, .05, MAD);
    q.cx(0, 1.12, .02, 1, .58, .025, LINHO); for (const y of [1.18, 1.3, 1.52]) q.cx(0, y, .035, 1, .05, .015, y === 1.3 ? AZUL : VERM);
    for (let i = 0; i < 12; i++) { const x = -.46 + i * .084; q.cx(x, .3, .02, .012, .84, .012, LA); q.cx(x, .22, .02, .06, .1, .05, BARRO); }
  } },
  la: { c: [.2, .2], f(q) { q.cil(.22, .16, .3, 0, 0, 0, PALHA); q.bola(.12, -.05, .32, .02, LA); q.bola(.1, .08, .33, -.03, LA); q.bola(.09, .02, .36, .08, VERM); } },
  fogao: { c: [.33, .33], f(q) {   // fogareiro de barro com brasa e panela
    q.cil(.34, .38, .07, 0, 0, 0, PEDRA); q.cil(.27, .22, .34, 0, .07, 0, 0xa9552f, 14); q.cil(.22, .22, .02, 0, .4, 0, 0x2a1a14); for (const [x, z] of [[.1, .05], [-.09, .08], [.02, -.11]]) q.bola(.055, x, .43, z, 0xff7a2a);
    for (let i = 0; i < 3; i++) q.cx(Math.cos(i * 2.1) * .2, .4, Math.sin(i * 2.1) * .2, .06, .1, .06, 0xa9552f); q.cil(.2, .14, .2, 0, .5, 0, NEGRO, 14); q.cil(.21, .21, .025, 0, .7, 0, 0x4a352a, 14);
  } },
  lenha: { c: [.36, .18], f(q) { for (const [x, y] of [[-.22, .08], [0, .08], [.22, .08], [-.11, .22], [.11, .22], [0, .36]]) q.b.parte(cil(.075, .075, 7), y > .2 ? ESC : MAD, x, y, 0, { rx: Math.PI / 2, sy: .42 }); } },
  mesa: { c: [.52, .3], f(q) {   // mesinha de três pés com pão, azeitonas, queijo e taça
    q.cx(0, .56, 0, 1.02, .06, .58, MAD); for (const [x, z] of [[-.42, -.2], [-.42, .2], [.42, 0]]) q.cx(x, 0, z, .07, .56, .07, ESC);
    q.bola(.12, -.28, .64, .02, 0xc08a48, .5); q.bola(.1, -.08, .64, -.1, 0xc99a58, .5); q.cil(.12, .07, .06, .16, .62, .06, BARRO); for (let i = 0; i < 6; i++) q.bola(.026, .16 + Math.cos(i) * .05, .69, .06 + Math.sin(i) * .05, 0x4c5a2a); q.cil(.09, .04, .05, .38, .66, -.08, NEGRO); q.cil(.02, .05, .05, .38, .62, -.08, NEGRO);
  } },
  banco: { c: [.2, .17], f(q) { q.cx(0, .36, 0, .44, .05, .34, MAD); for (const x of [-.17, .17]) for (const z of [-.12, .12]) q.cx(x, 0, z, .05, .36, .05, ESC); } },
  bau: { c: [.46, .26], f(q) { q.cx(0, .06, 0, .9, .4, .5, MAD); q.cx(0, .46, 0, .96, .07, .56, ESC); for (const x of [-.3, .3]) q.cx(x, .06, .255, .06, .4, .02, BRONZE); q.cx(0, .53, 0, .55, .07, .36, VERM); q.cx(.03, .6, 0, .5, .05, .33, LINHO); } },
  vasos: { c: [.62, .2], f(q) {   // prateleira com vasos
    for (const x of [-.58, .58]) q.cx(x, 0, 0, .07, 1.5, .36, ESC); for (const y of [.42, .92, 1.42]) q.cx(0, y, 0, 1.2, .05, .38, MAD);
    [[-.4, .47, .9, BARRO], [-.1, .47, .8, NEGRO], [.2, .47, .95, BARRO], [.43, .47, .75, 0xc98a54], [-.38, .97, .85, NEGRO], [-.05, .97, .95, BARRO], [.32, .97, .85, 0xc98a54], [-.25, 1.47, .7, BARRO], [.15, 1.47, .7, NEGRO]].forEach(v => vaso(q, v[0], v[1], 0, v[2], v[3]));
    for (const x of [-.3, .1, .42]) q.cil(.13, .07, .1, x, 0, 0, BARRO);
  } },
  anforas: { c: [.55, .22], f(q) { [-.38, 0, .38].forEach((x, i) => { vaso(q, x, 0, 0, 1.75, i === 1 ? 0xc98a54 : BARRO); for (const s of [-1, 1]) q.cx(x + s * .13, .5, 0, .03, .2, .03, BARRO); }); } },
  sacos: { c: [.42, .26], f(q) { q.bola(.24, -.18, .2, 0, 0xcdb487, .95); q.bola(.22, .22, .18, .05, 0xbfa273, .95); q.bola(.2, .02, .45, -.03, 0xd6c096, .8); for (const [x, y, z] of [[-.18, .42, 0], [.22, .37, .05]]) q.cil(.09, .04, .07, x, y, z, 0xcdb487); } },
  cesto: { c: [.2, .2], f(q) { q.cil(.24, .17, .26, 0, 0, 0, PALHA); q.cil(.25, .25, .03, 0, .24, 0, 0xa4843f); [[.08, .05], [-.09, .04], [0, -.09], [.02, .02]].forEach(([x, z], i) => q.bola(.08, x, .28, z, [0x6d2f45, 0x7f8c3c, 0xb0793a, 0x6d2f45][i])); } },
  torno: { c: [.4, .36], f(q) { q.cil(.1, .14, .5, 0, 0, 0, ESC); q.cil(.36, .36, .06, 0, .5, 0, MAD, 16); q.cil(.06, .16, .12, 0, .56, 0, 0x9c5a38); q.cil(.17, .07, .16, 0, .66, 0, 0x9c5a38, 14); q.cil(.12, .12, .02, 0, .82, 0, 0x6b3a24); q.cil(.16, .13, .16, .36, 0, .22, BARRO); q.bola(.13, -.36, .1, .2, 0x9c5a38, .8); } },
  sapateiro: { c: [.68, .3], f(q) {   // bancada com sandálias, couro, forma de madeira e faca curva
    q.cx(0, .54, 0, 1.34, .08, .56, MAD); for (const x of [-.58, .58]) q.cx(x, 0, 0, .1, .54, .48, ESC);
    sandalia(q, -.45, .62, .02, .1); sandalia(q, -.24, .62, .04, -.08); q.cx(.16, .62, .02, .4, .02, .4, COURO); q.cx(.2, .64, .05, .24, .02, .24, 0xa86a3c); q.cx(.5, .62, -.1, .12, .09, .27, 0xb58a55); q.cx(.48, .62, .14, .2, .02, .035, ESC); q.cx(.35, .62, .17, .1, .02, .07, 0x8d8f92);
    for (let i = 0; i < 7; i++) q.cil(.012, .012, .02, -.02 + i * .03, .62, .2 - (i % 2) * .04, 0x55565a);
  } },
  couros: { f(q) { q.cx(0, 1.5, -.02, 1.3, .06, .06, ESC); [[-.42, .7, COURO], [0, .85, 0x6e3c20], [.42, .62, 0xa86a3c]].forEach(([x, h, c]) => { q.cx(x, 1.52 - h, .01, .34, h, .025, c); q.cx(x, 1.52 - h - .06, .01, .16, .08, .025, c); }); } },
  sandalias: { c: [.6, .18], f(q) { for (const x of [-.56, .56]) q.cx(x, 0, 0, .06, 1.2, .32, ESC); for (const y of [.3, .72, 1.14]) { q.cx(0, y, 0, 1.16, .04, .34, MAD); for (let i = 0; i < (y > 1 ? 2 : 4); i++) for (const s of [-.055, .055]) sandalia(q, -.4 + i * .27 + s, y + .04, 0, 0); } } },
  balcao: { c: [.62, .27], f(q) {   // balcão com balança e mercadoria
    q.cx(0, 0, 0, 1.24, .74, .5, 0xc9a26c); q.cx(0, .74, 0, 1.32, .06, .56, MAD); q.cil(.02, .06, .5, -.32, .8, 0, BRONZE); q.cx(-.32, 1.26, 0, .5, .025, .025, BRONZE); for (const x of [-.55, -.09]) { q.cx(x, 1.0, 0, .008, .26, .008, BRONZE); q.cil(.1, .05, .03, x, .98, 0, BRONZE); }
    vaso(q, .2, .8, -.06, .9, NEGRO); vaso(q, .44, .8, .04, .8, BARRO); q.cil(.1, .06, .05, .12, .8, .15, BARRO);
  } },
  cratera: { c: [.3, .3], f(q) { q.cil(.15, .22, .1, 0, 0, 0, NEGRO, 14); q.cil(.07, .12, .1, 0, .1, 0, NEGRO); q.cil(.32, .1, .22, 0, .2, 0, NEGRO, 16); q.cil(.3, .32, .16, 0, .42, 0, BARRO, 16); q.cil(.36, .3, .07, 0, .58, 0, NEGRO, 16); q.cil(.29, .29, .01, 0, .645, 0, 0x5a1a2a, 16); for (const s of [-1, 1]) q.cx(s * .35, .4, 0, .05, .2, .08, NEGRO); } },
  lira: { f(q) { q.bola(.17, 0, 1.1, 0, 0x9a6a38, 1, .45); for (const s of [-1, 1]) q.cx(s * .13, 1.18, 0, .035, .42, .035, MAD); q.cx(0, 1.58, 0, .36, .035, .035, MAD); for (const x of [-.06, -.02, .02, .06]) q.cx(x, 1.12, .07, .006, .47, .006, LINHO); } },
  lamparina: { f(q) { q.cx(0, 1.25, .02, .22, .04, .2, MAD); q.cil(.07, .05, .05, 0, 1.29, .03, BARRO); q.cx(.08, 1.31, .03, .07, .025, .04, BARRO); q.bola(.025, .12, 1.36, .03, 0xffc04a, 1.7); } }
};
function sandalia(q, x, y, z, g) { q.cx(x, y, z, .09, .02, .25, COURO, g); q.cx(x, y + .02, z - .05, .095, .035, .025, ESC, g); q.cx(x, y + .02, z + .06, .095, .025, .02, ESC, g); }

// casa → [peça, x, z, giro, altura do chão (se não for .2), 'alto' (andar de cima)]
const LUGARES = {
  v_popular: [['esteira', -1.0, -2.55, 0], ['esteira', -1.0, -1.62, 0], ['fogao', 1.3, -.35, 0], ['tear', -1.72, -.62, 90], ['cesto', -1.35, .98, 0], ['banco', 1.35, .5, 0], ['lamparina', 1.72, -1.0, -90]],
  v_artesao: [['torno', -2.7, 3.2, 0], ['vasos', .32, 2.7, -90], ['cama', -2.05, -2.9, 0], ['mesa', -.52, -3.0, 0], ['bau', -2.6, -1.62, 90], ['fogao', -2.95, -.1, 0], ['tear', 2.0, -2.98, 0], ['la', 2.85, -1.6, 0]],
  v_media: [['cama', -2.1, -3.2, 0, .5], ['tear', -.45, -3.42, 0, .5], ['la', -.45, -1.5, 0, .5], ['bau', 2.45, -2.6, -90, .5], ['fogao', -2.7, 2.9, 0], ['lenha', -1.75, 3.05, 0], ['vasos', -2.92, 1.35, 90], ['mesa', -2.75, -.05, 90], ['lamparina', -3.02, -2.2, 90, .5]],
  v_simao: [['sapateiro', -1.95, 2.0, 90], ['banco', -1.4, 2.0, 0], ['sandalias', .32, 2.1, -90], ['couros', -2.42, 2.0, 90], ['esteira', .45, -2.1, 0], ['fogao', -2.0, -1.35, 0], ['cesto', .9, -1.35, 0]],
  v_rica: [['cama', -2.15, -5.2, 180], ['cama', -4.5, -3.3, -90], ['cama', -.1, -5.2, 180], ['mesa', -1.1, -4.35, 0], ['mesa', -3.7, -3.6, 90], ['cratera', -2.6, -3.3, 0], ['lira', -2.4, -5.62, 0], ['tear', 2.2, -5.35, 0], ['la', 1.75, -4.55, 0], ['bau', 4.75, -3.6, -90], ['banco', 2.4, -4.5, 0], ['fogao', -4.4, 3.7, 0], ['lenha', -3.3, 3.95, 0], ['vasos', -4.72, .6, 90], ['mesa', -4.65, 2.1, 90], ['cama', 4.22, -.95, 0, 2.58, 'alto'], ['bau', 4.7, .33, 180, 2.58, 'alto']],
  v_loja: [['balcao', -.1, 2.3, -90], ['anforas', -2.6, 2.75, 90], ['sacos', -1.7, .1, 0], ['anforas', -2.55, .1, 90], ['cama', -1.85, -3.05, 0], ['mesa', .0, -3.0, 0], ['bau', 1.35, -3.2, 0], ['fogao', -2.55, -2.2, 0]],
  v_sobrado: [['mesa', -2.2, -1.6, 90], ['anforas', -1.7, -3.05, 0], ['cesto', 1.9, -1.3, 0], ['fogao', 1.45, .95, 0], ['lenha', 1.4, 1.55, 0], ['tear', -2.32, -2.7, 90, 2.58, 'alto'], ['cama', 1.97, -2.42, -90, 2.58, 'alto']],
  v_familia: [['cama', -2.2, -3.3, 0], ['bau', -2.9, -2.0, 90], ['mesa', -.7, -3.1, 0], ['cama', 2.2, -3.15, 0], ['tear', 3.05, -1.95, -90], ['la', 2.55, -1.7, 0], ['fogao', -2.6, 2.7, 0], ['lenha', -2.95, 1.6, 90], ['vasos', -3.05, .1, 90]],
  v_avos: [['esteira', -1.0, -2.5, 0], ['bau', -1.55, -1.3, 90], ['fogao', 1.3, -.35, 0], ['cesto', -1.35, .98, 0], ['banco', 1.35, .5, 0], ['lamparina', 1.72, -1.0, -90]],
  v_meteco: [['esteira', -1.72, -1.4, 0], ['tear', -2.68, -.2, 90], ['fogao', .45, -.55, 0], ['cesto', 1.1, 1.4, 0], ['banco', .95, .45, 0], ['la', -2.15, .25, 0]],
  v_leste: [['cama', -2.2, -1.88, 0], ['bau', -2.95, -.55, 90], ['tear', 3.15, 1.8, -90], ['mesa', .14, -1.62, 90], ['vasos', 1.8, -2.1, 0], ['fogao', .2, .0, 0]],
  v_patio: [['cama', -1.25, -2.75, 0], ['tear', 1.15, -3.02, 0], ['la', 1.7, -2.2, 0], ['fogao', -1.8, 2.05, 0], ['cesto', -1.95, 1.2, 0], ['bau', -2.05, -1.55, 90]]
};
const MOBILIA = [];   // {m, x, z, sup}

export function mobiliar(v, casa) {
  const lista = LUGARES[v.id]; if (!lista) return;
  const terreo = new Batch(), alto = new Batch(), corte = casa.cota + 1.98, cs = Math.cos(v.rot), sn = Math.sin(v.rot);
  for (const [nome, x, z, graus, chao = .2, andar] of lista) {
    const giro = graus * Math.PI / 180, c = Math.cos(giro), s = Math.sin(giro), L = (u, w) => [x + u * c + w * s, z - u * s + w * c], peca = PECAS[nome], b = andar ? alto : terreo;
    peca.f({
      b: { parte: (g, cor, u, y, w, o) => { const [a, d] = L(u, w); b.parte(new THREE.BufferGeometry().copy(g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, 0, 0)), new THREE.Vector3(1, o.sy || 1, 1))), cor, a, chao + y, d, { ry: giro }); } },
      cx: (u, y, w, l, h, p, cor, g = 0) => { const [a, d] = L(u, w); b.box(a, chao + y, d, l, h, p, giro + g, cor); },
      cil: (r1, r0, h, u, y, w, cor, n) => { const [a, d] = L(u, w); b.parte(cil(r1, r0, n), cor, a, chao + y + h / 2, d, { sy: h }); },
      bola: (r, u, y, w, cor, sy = 1, sz = 1) => { ESF = ESF || new THREE.SphereGeometry(1, 9, 7); const [a, d] = L(u, w); b.parte(ESF, cor, a, chao + y, d, { ry: giro, sx: r, sy: r * sy, sz: r * sz }); }
    });
    if (peca.c) addOBB(v.x + x * cs + z * sn, v.z - x * sn + z * cs, peca.c[0], peca.c[1], -(v.rot + giro), 'residencial-movel', casa.sup ? (andar ? [corte, 1e9] : [-1e9, corte]) : undefined);
  }
  for (const b of [terreo, alto]) if (b.p.length) {
    const m = b.mesh(); m.name = 'móveis ' + v.id; m.position.set(v.x, casa.cota, v.z); m.rotation.y = v.rot; m.castShadow = m.receiveShadow = true;
    casa.grupo.parent.add(m); MOBILIA.push({ m, x: v.x, z: v.z, sup: b === alto ? casa.sup : null });
  }
}
// só de perto; o que está no andar de cima some junto com ele quando Nikos anda no térreo
export function atualizarMobilia() { for (const { m, x, z, sup } of MOBILIA) m.visible = Math.hypot(P.x - x, P.z - z) < 34 && (!sup || sup.visible); }
