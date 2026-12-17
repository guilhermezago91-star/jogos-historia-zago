// Pritaneu segundo docs/referencia/"Pranchas do Pritaneu de Atenas.png" (D-101), no lote da Planta C (15 × 12 em 113, 53).
// A encosta da Acrópole toma o canto sudoeste do lote e a rua passa a nordeste; por isso o prédio ficou menor (8 × 9), na parte
// plana, com a entrada virada para leste: alpendre de duas colunas, sala das refeições oficiais com leitos (klinai), pátio com
// oliveira, sala do fogo de Héstia ao norte e depósito ao sul. A forma e o lugar exatos não são conhecidos: é reconstituição.
import { novaObra, telhas, colunaDorica, COR } from './agora-obra.js';
import { parede, pisoLajes, degraus, telhadoDuasAguas, sala } from './agora-casa.js';
import { addOBB, addCirc, groundY } from './colisao.js';
import { footprintBase } from './cidade.js';
import { vaso } from './tolos.js';
import { colocarPeca } from '../motor/assets.js';

const W = 110.5, E = 118.5, N = 44.5, S = 53.5, MEIO = 114.4, PORTA = 49, ALT = 3.0;
const P1 = 50.8, P2 = 47.2;                         // paredes que separam depósito (sul), pátio e sala do fogo (norte)
const ALPENDRE = 120.4;
const ALMOFADA = [0xa8402f, 0x8c3a2c, 0xb4623a], OCRE_PANO = 0xd0a04a;

export function montarPritaneu(scene, AGORA) {
  const { lo, hi } = footprintBase(115.8, 49, 10.6, 9), C = hi + .22;
  const O = novaObra(), M = novaObra(), y = h => C + h;

  O.cx('pedra', W - .12, E + .12, lo - .6, C - .2, N - .12, S + .12, COR.calcarioEsc);
  pisoLajes(M, W, E, N, S, C, { passo: .95 });
  // alpendre e degraus da entrada
  O.cx('pedra', E, ALPENDRE + .1, lo - .6, C - .2, PORTA - 1.9, PORTA + 1.9, COR.calcarioEsc);
  pisoLajes(M, E, ALPENDRE, PORTA - 1.8, PORTA + 1.8, C, { passo: .65 });
  degraus(M, { lado: '+x', centro: PORTA, borda: ALPENDRE, largura: 3.6, topo: C, baixo: groundY(ALPENDRE + 1.3, PORTA) });
  for (const z of [PORTA - 1.55, PORTA + 1.55]) { colunaDorica(M, ALPENDRE - .3, C, z, 2.6, .2); addCirc(ALPENDRE - .3, z, .23, 'prytaneion-coluna'); }
  M.cx('madeira', ALPENDRE - .5, ALPENDRE - .1, y(2.6), y(2.84), PORTA - 1.9, PORTA + 1.9, COR.madeira);
  const alpendre = telhas(scene, 'pritaneu-alpendre', [[[E, y(3.15), PORTA + 2.2], [E, y(3.15), PORTA - 2.2], [ALPENDRE + .4, y(2.8), PORTA + 2.2], [ALPENDRE + .4, y(2.8), PORTA - 2.2]]]);

  const janela = c => ({ c, l: .7, de: 1.35, ate: 2.15, grade: true }), fora = { base: C, alt: ALT, tag: 'prytaneion', esp: .3 };
  parede(O, { ...fora, eixo: 'z', em: E - .15, de: N, ate: S, vaos: [janela(45.9), { c: PORTA, l: 1.9, ate: 2.45 }, janela(52.1)] });
  parede(O, { ...fora, eixo: 'z', em: W + .15, de: N, ate: S });
  parede(O, { ...fora, eixo: 'x', em: N + .15, de: W, ate: E, vaos: [janela(116.4)] });
  parede(O, { ...fora, eixo: 'x', em: S - .15, de: W, ate: E, vaos: [janela(116.4)] });
  // entre o salão e os fundos: vão largo para o pátio, com uma coluna de cada lado
  parede(O, { ...fora, eixo: 'z', em: MEIO, de: N + .3, ate: S - .3, esp: .24, moldura: false, vaos: [{ c: PORTA, l: 3.4, ate: 2.65 }] });
  for (const z of [PORTA - 1.6, PORTA + 1.6]) { colunaDorica(M, MEIO, C, z, 2.65, .19); addCirc(MEIO, z, .2, 'prytaneion-coluna'); }
  for (const em of [P1, P2]) parede(O, { ...fora, eixo: 'x', em, de: W + .3, ate: MEIO, esp: .22, vaos: [{ c: 112.8, l: 1.5, ate: 2.35 }] });
  for (const s of [-1, 1]) M.box('madeira', E - .72, C, PORTA + s * 1.02, .82, 2.38, .09, COR.madeiraEsc);   // porta aberta para dentro

  const salao = telhadoDuasAguas(scene, 'pritaneu-salao', O, { x0: MEIO - .1, x1: E, z0: N, z1: S, beiral: y(ALT), cume: y(ALT + 1.2), eixo: 'z', aba: .4, esp: .3 });
  const fundos = [
    ...telhadoDuasAguas(scene, 'pritaneu-deposito', O, { x0: W, x1: MEIO, z0: P1 - .1, z1: S, beiral: y(ALT), cume: y(ALT + .6), eixo: 'x', aba: .2, empenas: [true, false], esp: .3 }),
    ...telhadoDuasAguas(scene, 'pritaneu-hestia', O, { x0: W, x1: MEIO, z0: N, z1: P2 + .1, beiral: y(ALT), cume: y(ALT + .6), eixo: 'x', aba: .2, empenas: [true, false], esp: .3 })
  ];

  /* ---------- salão das refeições: quatro leitos (klinai) com mesinhas; o meio fica livre da porta ao pátio ---------- */
  const leito = (x, z, i) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) M.box('madeira', x + a * .32, C, z + b * .87, .11, .44, .11, COR.madeiraEsc);
    M.box('madeira', x, C + .34, z, .76, .11, 1.9, COR.madeira);
    M.box('liso', x, C + .45, z, .68, .12, 1.8, ALMOFADA[i % 3]);
    M.box('liso', x, C + .56, z + (z > PORTA ? .7 : -.7), .6, .18, .34, OCRE_PANO);
    addOBB(x, z, .38, .95, 0, 'prytaneion-leito');
  };
  const mesinha = (x, z, i) => {
    M.box('madeira', x, C + .36, z, .42, .07, .95, COR.madeiraClara);
    for (const a of [-.14, .14]) for (const b of [-.38, .38]) M.box('madeira', x + a, C, z + b, .07, .36, .07, COR.madeiraEsc);
    M.cil('liso', x, C + .43, z - .25, .13, .08, .05, COR.barro, 14);
    for (let k = 0; k < 5; k++) M.parte('liso', new THREE.SphereGeometry(.045, 6, 5), i % 2 ? 0x6a8a3a : 0x6a3454, x + Math.sin(k * 1.3) * .055, C + .5, z - .25 + Math.cos(k * 1.3) * .055);
    M.parte('liso', new THREE.SphereGeometry(.1, 10, 6), 0xc99a54, x, C + .47, z + .08, { sy: .55 });
    vaso(M, x - .05, C + .43, z + .32, .055, .14, 0x2a1c14);
    addOBB(x, z, .21, .48, 0, 'prytaneion-mesa');
  };
  [[114.93, 52], [114.93, 46], [117.8, 52], [117.8, 46]].forEach(([x, z], i) => { leito(x, z, i); mesinha(i < 2 ? 115.62 : 117.11, z, i); });

  /* ---------- pátio a céu aberto, com a oliveira no canteiro de pedra ---------- */
  M.cx('pedra', 110.8, 111.7, C, C + .3, 48.55, 49.45, COR.calcario);
  M.cx('terra', 110.92, 111.58, C + .26, C + .32, 48.67, 49.33, 0x8a6a42);
  addOBB(111.25, 49, .45, .45, 0, 'prytaneion-canteiro');
  colocarPeca('gregos/olive-grove-set.glb', 'OliveTree_A', scene, { x: 111.25, y: C + .3, z: 49, s: .2 });

  /* ---------- o fogo de Héstia: altar baixo sobre um estrado de pedra ---------- */
  const fx = 111.45, fz = 45.45;
  M.cx('pedra', fx - .6, fx + .6, C, C + .2, fz - .6, fz + .6, COR.calcario);
  M.cx('pedra', fx - .36, fx + .36, C + .2, C + .62, fz - .36, fz + .36, COR.marmore);
  M.cx('liso', fx - .26, fx + .26, C + .62, C + .66, fz - .26, fz + .26, 0x3a2a20);
  for (let i = 0; i < 4; i++) M.parte('madeira', new THREE.CylinderGeometry(.04, .04, .42, 6), COR.madeiraEsc, fx, C + .68 + (i % 2) * .04, fz - .13 + i * .09, { rz: Math.PI / 2, ry: (i - 1.5) * .4 });
  const fogo = new THREE.Group(), brasa = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), chama = new THREE.MeshBasicMaterial({ color: 0xffcf50 });
  for (let i = 0; i < 9; i++) {
    const h = .22 + ((i * 5) % 4) * .08, m = new THREE.Mesh(new THREE.ConeGeometry(.07, h, 7), i % 3 ? brasa : chama);
    m.position.set(fx + Math.cos(i * 2.4) * .12, C + .69 + h / 2, fz + Math.sin(i * 2.4) * .12); fogo.add(m);
  }
  fogo.name = 'prytaneion-fogo'; scene.add(fogo);
  addOBB(fx, fz, .6, .6, 0, 'prytaneion-fogo');
  M.cil('liso', 113.75, C + .5, 45.3, .26, .15, .13, COR.bronze, 18);
  for (let i = 0; i < 3; i++) M.box('liso', 113.75 + Math.cos(i * 2.1) * .15, C, 45.3 + Math.sin(i * 2.1) * .15, .05, .52, .05, 0x7a5a2a);
  addCirc(113.75, 45.3, .24, 'prytaneion-bacia');

  /* ---------- depósito: ânforas, estante de provisões e um saco ---------- */
  for (const [x, z, r] of [[111.1, 52.9, .26], [111.08, 52.3, .22], [111.1, 51.75, .26]]) { vaso(M, x, C, z, r, r * 2.9, COR.barro); addCirc(x, z, r, 'prytaneion-anfora'); }
  for (const h of [.5, 1.15, 1.8]) M.box('madeira', 112.9, C + h, 53.03, 1.4, .06, .34, COR.madeira);
  for (const x of [112.22, 113.58]) M.box('madeira', x, C, 53.03, .06, 1.9, .36, COR.madeiraEsc);
  for (const [h, x] of [[.56, 112.5], [.56, 113.1], [1.21, 112.7], [1.21, 113.35], [1.86, 112.9]]) vaso(M, x, C + h, 53.03, .12, .28, 0xa8603a);
  addOBB(112.9, 53.03, .7, .19, 0, 'prytaneion-estante');
  M.parte('liso', new THREE.SphereGeometry(.26, 10, 8), 0xc2a878, 113.95, C + .24, 52.9, { sy: 1.05 });
  addCirc(113.95, 52.9, .24, 'prytaneion-saco');

  O.fechar(scene, 'pritaneu');
  M.fechar(scene, 'pritaneu-moveis', { oclui: false });

  /* ---------- três pessoas à mesa da cidade ---------- */
  if (AGORA.gente) {
    const G = AGORA.gente.grupo(scene, 115.5, 49);
    AGORA.gente.poe(G, AGORA.gente.sentada({ tunic: 0xe4dac4, himation: 0x58627a, beard: true, hair: 0x8a8478 }, 115.05, C + .56, 51.9, Math.PI / 2));
    AGORA.gente.poe(G, AGORA.gente.sentada({ tunic: 0xcfc0a0, himation: 0x985c44, beard: true }, 115.05, C + .56, 46.2, Math.PI / 2));
    AGORA.gente.poe(G, AGORA.gente.emPe({ tunic: 0xb99a68, beard: false }, 116.4, C, 52.7, Math.PI));
    addCirc(116.4, 52.7, .26, 'prytaneion-servidor');
  }

  const cam = { dist: 3.6, pitch: .78 };
  sala(AGORA, 'prytaneion', { x0: MEIO, x1: E - .3, z0: N + .3, z1: S - .3, tetoY: y(ALT), materiais: [...salao, alpendre.material], cam });
  sala(AGORA, 'prytaneion-fundos', { x0: W + .3, x1: MEIO, z0: N + .3, z1: S - .3, tetoY: y(ALT), materiais: fundos, cam });
  AGORA.entradas.prytaneion = { fora: [123, PORTA], dentro: [116.4, PORTA], patio: [113, PORTA], fogo: [112.9, 45.9], deposito: [112.9, 52] };
  AGORA.predios.prytaneion = { x: 114.5, z: 49, w: 8, d: 9 };
}
