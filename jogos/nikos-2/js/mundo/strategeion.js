// Strategeion segundo docs/referencia/"Painel Infográfico do Strategeion em Atenas.png" (D-101): 10 (leste–oeste) × 8 (norte–sul),
// porta a leste, vestíbulo, sala administrativa e a sala de reunião com mesa, bancos de pedra, estantes de rolos e armas na parede.
// A identificação do prédio é incerta e o interior é reconstituição do jogo. Ficou de fora o mapa pendurado da prancha: não há
// base para um mapa de parede em Atenas em 415 a.C. A outra prancha (fachada com duas colunas) não foi seguida.
import { novaObra, COR } from './agora-obra.js';
import { parede, pisoLajes, degraus, telhadoDuasAguas, sala } from './agora-casa.js';
import { addOBB, addCirc, groundY } from './colisao.js';
import { footprintBase } from './cidade.js';
import { vaso } from './tolos.js';
import { mesaDeMadeira } from './estoa-real-interior.js';

const X = -82, Z = -4, W = -87, E = -77, N = -8, S = 0, ALT = 3.2;
const PAPIRO = 0xe2cc98, FERRO = 0x55555a;

export function montarStrategeion(scene, AGORA) {
  const { lo, hi } = footprintBase(X, Z, E - W, S - N), C = hi + .22;
  const O = novaObra(), M = novaObra();

  O.cx('pedra', W - .15, E + .15, lo - .5, C - .2, N - .15, S + .15, COR.calcarioEsc);
  pisoLajes(M, W, E, N, S, C);
  degraus(M, { lado: '+x', centro: -2, borda: E + .15, largura: 2.6, topo: C, baixo: groundY(E + 1.4, -2) });

  const janela = c => ({ c, l: .8, de: 1.6, ate: 2.5, grade: true }), fora = { base: C, alt: ALT, tag: 'strategeion' };
  parede(O, { ...fora, eixo: 'x', em: N + .2, de: W, ate: E, vaos: [janela(-85.2), janela(-82.4), janela(-78.4)] });
  parede(O, { ...fora, eixo: 'x', em: S - .2, de: W, ate: E, vaos: [janela(-85.2), janela(-82.4), janela(-78.4)] });
  parede(O, { ...fora, eixo: 'z', em: W + .2, de: N, ate: S, vaos: [janela(-5.6), janela(-2.4)] });
  parede(O, { ...fora, eixo: 'z', em: E - .2, de: N, ate: S, vaos: [{ c: -2, l: 1.7, ate: 2.45 }, janela(-6.2)] });
  // divisórias: sala de reunião a oeste; sala administrativa a nordeste; vestíbulo a sudeste
  parede(O, { ...fora, eixo: 'z', em: -80, de: N + .4, ate: S - .4, esp: .25, vaos: [{ c: -2, l: 1.7, ate: 2.45 }] });
  parede(O, { ...fora, eixo: 'x', em: -4.6, de: -79.9, ate: E - .4, esp: .25, vaos: [{ c: -78.6, l: 1.6, ate: 2.45 }] });
  // a porta de madeira aberta, encostada por dentro do vestíbulo
  M.box('madeira', E - .5, C, -.95, .1, 2.35, .78, COR.madeiraEsc);
  M.box('liso', E - .57, C + 1.05, -1.2, .05, .14, .14, COR.bronze);

  const telhado = telhadoDuasAguas(scene, 'strategeion', O, { x0: W, x1: E, z0: N, z1: S, beiral: C + ALT, cume: C + ALT + 1.1, eixo: 'x' });

  /* ---------- sala de reunião: mesa, rolos, bancos de pedra ---------- */
  const mx = -83.4, mz = -4;
  mesaDeMadeira(scene, mx, C, mz, 2.4, .82, 1.15);
  addOBB(mx, mz, 1.2, .58, 0, 'strategeion-mesa');
  const rolo = new THREE.CylinderGeometry(.06, .06, .52, 10).rotateX(Math.PI / 2);
  for (const [dx, dz, h] of [[-.7, -.1, 0], [-.55, .05, 0], [-.62, -.02, .1], [.75, .1, 0]]) M.parte('liso', rolo, PAPIRO, mx + dx, C + .88 + h, mz + dz);
  M.box('liso', mx + .05, C + .825, mz, .8, .012, .52, PAPIRO);
  for (const dx of [-.42, .42]) M.cil('liso', mx + .05 + dx, C + .825, mz, .035, .035, .045, COR.madeiraEsc, 8);
  vaso(M, mx + .85, C + .82, mz - .3, .09, .22, 0x2a1c14);
  for (const [sx, sz] of [[-84.3, -5.15], [-82.5, -5.15], [-84.3, -2.85], [-82.5, -2.85]]) {
    M.cil('madeira', sx, C + .42, sz, .23, .23, .07, COR.madeiraClara, 14);
    for (let i = 0; i < 3; i++) M.box('madeira', sx + Math.cos(i * 2.1) * .14, C, sz + Math.sin(i * 2.1) * .14, .06, .42, .06, COR.madeiraEsc);
    addCirc(sx, sz, .24, 'strategeion-banco');
  }
  const banco = (x0, x1, z0, z1) => {
    M.cx('pedra', x0, x1, C + .4, C + .52, z0, z1, COR.marmore);
    const ex = x1 - x0 > z1 - z0, n = Math.round((ex ? x1 - x0 : z1 - z0) / 1.6);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (ex) { const x = x0 + .12 + (x1 - x0 - .24) * t; M.cx('pedra', x - .09, x + .09, C, C + .4, z0 + .06, z1 - .06, COR.calcario); }
      else { const z = z0 + .12 + (z1 - z0 - .24) * t; M.cx('pedra', x0 + .06, x1 - .06, C, C + .4, z - .09, z + .09, COR.calcario); }
    }
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, 'strategeion-banco');
  };
  banco(-86.6, -80.6, N + .4, N + .85);
  banco(-86.6, -80.6, S - .85, S - .4);
  banco(W + .4, W + .85, N + 1.3, S - 1.3);

  // estante de rolos na parede da divisória, e o suporte de lanças com o escudo de bronze
  const estante = (x, z, larg) => {
    for (const h of [.35, .95, 1.55, 2.1]) M.box('madeira', x, C + h, z, .4, .06, larg, COR.madeira);
    for (const s of [-1, 1]) M.box('madeira', x, C, z + s * (larg / 2), .42, 2.18, .07, COR.madeiraEsc);
    const r = new THREE.CylinderGeometry(.055, .055, .34, 8).rotateZ(Math.PI / 2);
    for (const h of [.41, 1.01, 1.61]) for (let i = 0; i < Math.floor(larg / .16); i++) if ((i + Math.round(h * 3)) % 5) M.parte('liso', r, i % 3 ? PAPIRO : 0xd6b87e, x, C + h + .056, z - larg / 2 + .12 + i * .16);
    addOBB(x, z, .22, larg / 2, 0, 'strategeion-estante');
  };
  estante(-80.33, -6, 1.5);
  M.box('madeira', -80.25, C + 1.0, -.85, .14, .08, .9, COR.madeiraEsc);
  for (let i = 0; i < 4; i++) {
    const z = -1.15 + i * .22;
    M.cil('madeira', -80.27, C, z, .022, .022, 2.45, COR.madeiraClara, 6);
    M.parte('liso', new THREE.ConeGeometry(.05, .26, 6), FERRO, -80.27, C + 2.58, z);
  }
  M.parte('liso', new THREE.CylinderGeometry(.48, .48, .07, 24), COR.bronze, W + .46, C + 1.75, -4, { rz: Math.PI / 2 });
  M.parte('liso', new THREE.SphereGeometry(.14, 12, 8), 0x8a6a2e, W + .52, C + 1.75, -4, { sx: .5 });

  /* ---------- sala administrativa e vestíbulo ---------- */
  mesaDeMadeira(scene, -78.3, C, -6.9, 1.2, .76, .62);
  addOBB(-78.3, -6.9, .6, .31, 0, 'strategeion-mesa');
  for (const [dx, h] of [[-.3, 0], [-.16, 0], [-.23, .09]]) M.parte('liso', rolo, PAPIRO, -78.3 + dx, C + .815 + h, -6.9);
  M.box('madeira', -78.0, C + .76, -6.9, .34, .035, .26, COR.madeiraEsc);
  estante(-79.64, -6.4, 1.1);
  M.box('madeira', -77.75, C, -5.25, .5, .45, .85, COR.madeiraEsc);
  M.box('madeira', -77.75, C + .45, -5.25, .55, .08, .9, COR.madeira);
  addOBB(-77.75, -5.25, .27, .45, 0, 'strategeion-arca');
  for (const [x, z, r] of [[-79.5, -.85, .27], [-79.5, -4.15, .23]]) { vaso(M, x, C, z, r, r * 2.9, COR.barro); addCirc(x, z, r, 'strategeion-anfora'); }

  /* ---------- estela ao lado da porta, do lado de fora ---------- */
  const ex = E + .55, ey = groundY(ex, -.3);
  M.box('pedra', ex, ey - .05, -.3, .36, .22, .95, COR.calcarioEsc);
  M.box('pedra', ex, ey + .17, -.3, .2, 1.75, .7, COR.marmore);
  M.parte('liso', new THREE.CylinderGeometry(.35, .35, .2, 16, 1, false, 0, Math.PI), COR.marmore, ex, ey + 1.92, -.3, { rz: Math.PI / 2 });
  for (let i = 0; i < 9; i++) M.box('liso', ex + .105, ey + .55 + i * .14, -.3 - (i % 3) * .02, .006, .035, .5, 0x8a7a68);
  addOBB(ex, -.3, .18, .48, 0, 'strategeion-estela');

  O.fechar(scene, 'strategeion');
  M.fechar(scene, 'strategeion-moveis', { oclui: false });
  sala(AGORA, 'strategeion', { x0: W + .4, x1: E - .4, z0: N + .4, z1: S - .4, tetoY: C + ALT, materiais: telhado, cam: { dist: 4, pitch: .68 } });

  AGORA.entradas.strategeion = { fora: [-74.8, -2], dentro: [-81.6, -2], generais: [[-75.4, -5.9], [-75.2, -7.3]], escudos: [[E + .25, -3.6], [E + .25, -4.7]] };
  AGORA.predios.strategeion = { x: X, z: Z, w: E - W, d: S - N };
}
