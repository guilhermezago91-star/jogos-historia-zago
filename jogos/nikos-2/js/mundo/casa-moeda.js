// Casa da Moeda (Argyrokopeion) segundo docs/referencia/"Infográfico Argyrokópeion_ Casa da Moeda Ateniense.png" (D-101).
// Oficina de 7 (leste–oeste) × 9 (norte–sul), aberta a oeste sobre três pilares de madeira; fornalha de cúpula, mesa dos discos de
// prata, bigorna, bancada dos cunhos, balança de dois pratos, estante, arca e ânforas. A forma e o lugar são uma hipótese de jogo.
// A outra prancha (o prédio arqueológico de 28,9 × 27,2 m, de c. 400 a.C.) não foi seguida: é posterior a 415 e não cabe no lugar.
import { novaObra, COR } from './agora-obra.js';
import { parede, pisoLajes, degraus, telhadoDuasAguas, sala } from './agora-casa.js';
import { addOBB, addCirc, groundY } from './colisao.js';
import { footprintBase } from './cidade.js';
import { vaso } from './tolos.js';

const X = 6.5, Z = -11.5, W = 3.0, E = 10.0, N = -16.0, S = -7.0, ALT = 3.4;
const PRATA = 0xdedbd0, FERRO = 0x4a4a4e, ARGILA = 0xa9714c;

export function montarCasaDaMoeda(scene, AGORA) {
  const { lo, hi } = footprintBase(X, Z, E - W, S - N), C = hi + .25;
  const O = novaObra(), M = novaObra();
  const y = h => C + h;

  O.cx('pedra', W - .15, E + .15, lo - .5, C - .2, N - .15, S + .15, COR.calcarioEsc);   // embasamento
  pisoLajes(M, W, E, N, S, C, { passo: 1.0 });
  degraus(M, { lado: '-x', centro: Z, borda: W, largura: S - N - .4, topo: C, baixo: groundY(W - 1.3, Z) });

  const base = C;
  parede(O, { eixo: 'x', em: N + .2, de: W, ate: E, base, alt: ALT, tag: 'moeda-lado', vaos: [{ c: 5.4, l: .8, de: 1.7, ate: 2.6, grade: true }] });
  parede(O, { eixo: 'x', em: S - .2, de: W, ate: E, base, alt: ALT, tag: 'moeda-lado', vaos: [{ c: 5.4, l: .8, de: 1.7, ate: 2.6, grade: true }] });
  parede(O, { eixo: 'z', em: E - .2, de: N, ate: S, base, alt: ALT, tag: 'moeda-fundo' });

  // frente aberta: três pilares de madeira sobre bases de pedra e a viga que recebe o telhado
  for (const z of [-14.0, -11.5, -9.0]) {
    M.cil('pedra', W + .25, C, z, .24, .27, .22, COR.calcario, 12);
    M.box('madeira', W + .25, C + .22, z, .26, ALT - .42, .26, COR.madeira);
    M.box('madeira', W + .25, C + ALT - .22, z, .42, .14, .6, COR.madeiraEsc);
    addCirc(W + .25, z, .2, 'moeda-pilar');
  }
  O.cx('madeira', W + .1, W + .42, y(ALT - .1), y(ALT + .14), N, S, COR.madeiraEsc);

  const telhado = telhadoDuasAguas(scene, 'moeda', O, { x0: W, x1: E, z0: N, z1: S, beiral: y(ALT), cume: y(ALT + 1.15), eixo: 'z' });

  /* ---------- fornalha de cúpula, com a boca para o oeste, e o fole ao lado ---------- */
  const fx = 8.75, fz = -13.4;
  M.box('pedra', fx, C, fz, 1.5, .62, 1.7, COR.calcarioEsc);
  M.parte('terra', new THREE.SphereGeometry(.8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), ARGILA, fx, C + .62, fz, { sy: 1.15 });
  M.cil('terra', fx + .1, C + 1.4, fz, .17, .34, 1.55, ARGILA, 12);
  M.cil('liso', fx + .1, C + 2.9, fz, .21, .21, .14, 0x6e4630, 12);
  M.parte('liso', new THREE.TorusGeometry(.34, .07, 8, 16, Math.PI), 0x6e4630, fx - .74, C + .66, fz, { ry: -Math.PI / 2 });
  M.parte('liso', new THREE.CircleGeometry(.31, 16, 0, Math.PI), 0x1c0e08, fx - .755, C + .66, fz, { ry: -Math.PI / 2 });
  const fogo = new THREE.Group(), brasa = new THREE.MeshBasicMaterial({ color: 0xff8a2a }), chama = new THREE.MeshBasicMaterial({ color: 0xffd060 });
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(.07 + (i % 2) * .03, .2 + (i % 3) * .07, 6), i % 2 ? chama : brasa);
    m.position.set(fx - .78, C + .75 + (i % 3) * .02, fz - .18 + i * .09); fogo.add(m);
  }
  fogo.name = 'moeda-fogo'; scene.add(fogo);
  const fole = new THREE.CylinderGeometry(.05, .34, .8, 4);
  M.parte('madeira', fole, COR.madeira, fx, C + .42, fz - 1.45, { rx: Math.PI / 2, sy: 1, sz: .55 });
  M.box('madeira', fx, C, fz - 1.75, .5, .26, .3, COR.madeiraEsc);
  addOBB(fx, fz, .8, .9, 0, 'moeda-forja');
  addOBB(fx, fz - 1.45, .35, .45, 0, 'moeda-fole');

  /* ---------- mesa dos discos de prata (os "blanques") ---------- */
  const mesaDe = (x, z, w, d, h, tag) => {
    M.box('madeira', x, C + h - .09, z, w, .09, d, COR.madeiraClara);
    for (const a of [-1, 1]) for (const b of [-1, 1]) M.box('madeira', x + a * (w / 2 - .09), C, z + b * (d / 2 - .09), .1, h - .09, .1, COR.madeiraEsc);
    M.box('madeira', x, C + .2, z, w - .2, .06, .1, COR.madeiraEsc);
    addOBB(x, z, w / 2, d / 2, 0, tag);
  };
  const disco = new THREE.CylinderGeometry(.075, .075, .028, 12);
  mesaDe(6.3, -13.7, 1.7, .9, .86, 'moeda-mesa');
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) M.parte('liso', disco, PRATA, 5.7 + i * .2, C + .875, -13.95 + k * .22);
  for (const [x, z, n] of [[6.95, -13.9, 6], [6.95, -13.65, 4], [6.75, -13.45, 3]]) for (let i = 0; i < n; i++) M.parte('liso', disco, PRATA, x, C + .875 + i * .03, z);

  /* ---------- bigorna sobre o toco (o trabalhador bate aqui) ---------- */
  M.cil('madeira', 7.0, C, -10.3, .33, .38, .56, COR.madeira, 14);
  M.box('liso', 7.0, C + .56, -10.3, .3, .14, .26, FERRO);
  M.box('liso', 7.0, C + .7, -10.3, .62, .13, .32, FERRO);
  M.parte('liso', new THREE.ConeGeometry(.1, .28, 8), FERRO, 7.43, C + .765, -10.3, { rz: -Math.PI / 2 });
  M.parte('liso', disco, PRATA, 6.95, C + .85, -10.3);
  addCirc(7.0, -10.3, .4, 'moeda-bigorna');

  /* ---------- bancada dos cunhos, martelos e tenazes, junto da parede sul ---------- */
  mesaDe(7.3, -7.75, 2.4, .62, .84, 'moeda-bancada');
  for (let i = 0; i < 4; i++) M.cil('liso', 6.4 + i * .24, C + .84, -7.7, .065, .08, .2 + (i % 2) * .06, COR.bronze, 10);
  for (const x of [7.6, 8.0]) { M.box('madeira', x, C + .84, -7.75, .06, .05, .42, COR.madeiraClara); M.box('liso', x, C + .84, -7.95, .2, .1, .12, FERRO); }
  for (const s of [-1, 1]) M.box('liso', 8.35 + s * .04, C + .85, -7.75, .025, .025, .5, FERRO, s * .09);

  /* ---------- balança de dois pratos, na mesinha do fundo ---------- */
  mesaDe(9.05, -10.5, .62, 1.3, .8, 'moeda-balanca');
  M.cil('liso', 9.05, C + .8, -10.5, .035, .12, .82, COR.bronze, 10);
  M.box('liso', 9.05, C + 1.6, -10.5, .05, .045, .98, COR.bronze);
  for (const s of [-1, 1]) {
    for (const a of [-.11, .11]) M.cil('liso', 9.05 + a, C + 1.12, -10.5 + s * .47, .006, .006, .5, 0x8a7038, 4);
    M.cil('liso', 9.05, C + 1.08, -10.5 + s * .47, .19, .13, .05, COR.bronze, 16);
  }
  for (let i = 0; i < 4; i++) M.parte('liso', disco, PRATA, 9.05, C + 1.145 + i * .02, -10.97);

  /* ---------- estante de potes no fundo, arca, ânforas e cesto de discos ---------- */
  for (const h of [1.15, 1.75, 2.35]) M.box('madeira', 9.42, C + h, -11.95, .34, .06, 1.2, COR.madeira);
  for (const z of [-12.52, -11.38]) M.box('madeira', 9.42, C + .95, z, .3, 1.5, .06, COR.madeiraEsc);
  for (const [h, z, r] of [[1.21, -12.25, .13], [1.21, -11.75, .1], [1.81, -12.1, .11], [1.81, -11.6, .14], [2.41, -11.9, .1]]) vaso(M, 9.42, C + h, z, r, r * 2.4, COR.barro);
  M.box('madeira', 9.05, C, -8.55, .66, .5, .95, COR.madeiraEsc);
  M.box('madeira', 9.05, C + .5, -8.55, .72, .1, 1.0, COR.madeira);
  for (const z of [-8.9, -8.2]) M.box('liso', 9.05, C + .02, z, .7, .6, .05, COR.bronze);
  addOBB(9.05, -8.55, .36, .5, 0, 'moeda-arca');
  for (const [x, z, r] of [[4.1, -15.2, .3], [4.8, -15.25, .26], [8.9, -15.25, .32]]) { vaso(M, x, C, z, r, r * 2.9, COR.barro); addCirc(x, z, r, 'moeda-anfora'); }
  M.cil('terra', 4.1, C, -7.85, .3, .22, .34, 0xa07c48, 14);
  for (let i = 0; i < 14; i++) M.parte('liso', disco, PRATA, 4.1 + Math.cos(i * 2.4) * .18, C + .35 + (i % 3) * .02, -7.85 + Math.sin(i * 2.4) * .18);
  addCirc(4.1, -7.85, .3, 'moeda-cesto');

  O.fechar(scene, 'moeda');
  M.fechar(scene, 'moeda-moveis', { oclui: false });
  sala(AGORA, 'moeda', { x0: W, x1: E - .4, z0: N + .4, z1: S - .4, tetoY: y(ALT), materiais: telhado, cam: { dist: 4.4, pitch: .62 } });

  AGORA.entradas.moeda = { fora: [0, Z], dentro: [5.3, Z], bigorna: [7.0, -10.3], operario: [6.05, -10.3], ry: -Math.PI / 2 };
  AGORA.predios.moeda = { x: X, z: Z, w: E - W, d: S - N };
}
