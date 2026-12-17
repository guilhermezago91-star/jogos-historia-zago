// Peças comuns das casas percorríveis da Ágora (Casa da Moeda, Strategeion, Pritaneu; D-101): paredes com vãos e faixa ocre,
// pisos de lajes, telhado de duas águas com tesouras e o registro do telhado que fica transparente com Nikos dentro.
// Tudo alinhado aos eixos do mundo: x para leste, z para sul; alturas absolutas.
import { novaObra, telhas, cumeeira, salao, COR } from './agora-obra.js';
import { addOBB, addPisoOBB } from './colisao.js';

export const OCRE = 0xb4553c, REBOCO = 0xf0dcb8;
const LAJE = [0xd8c7a4, 0xcbb995, 0xe0d0ad, 0xc4b290];

// Parede reta. eixo 'x': corre de leste a oeste, no z = em; eixo 'z': corre de norte a sul, no x = em.
// vaos: {c: centro ao longo da parede, l: largura, de: altura do peitoril, ate: altura da verga, grade: true para janela}
export function parede(O, { eixo, em, de, ate, base, alt, esp = .4, vaos = [], tag, faixa = 1.0, moldura = true, colide = true }) {
  const bloco = (k, a, b, ya, yb, cor, e = esp) => {
    if (b - a < .01 || yb - ya < .01) return;
    if (eixo === 'x') O.cx(k, a, b, base + ya, base + yb, em - e / 2, em + e / 2, cor);
    else O.cx(k, em - e / 2, em + e / 2, base + ya, base + yb, a, b, cor);
  };
  const trecho = (a, b, ya, yb) => {
    bloco('reboco', a, b, ya, Math.min(yb, faixa), OCRE);
    bloco('reboco', a, b, Math.max(ya, faixa), yb, REBOCO);
  };
  const solido = (a, b) => {
    if (!colide || b - a < .01) return;
    const m = (a + b) / 2, h = (b - a) / 2;
    if (eixo === 'x') addOBB(m, em, h, esp / 2, 0, tag); else addOBB(em, m, esp / 2, h, 0, tag);
  };
  let ini = de, iniSolido = de;
  for (const v of [...vaos].sort((p, q) => p.c - q.c)) {
    const a = v.c - v.l / 2, b = v.c + v.l / 2, ya = v.de ?? 0, yb = v.ate ?? 2.35;
    trecho(ini, a, 0, alt);
    trecho(a, b, 0, ya); trecho(a, b, yb, alt);
    if (ya === 0) { solido(iniSolido, a); iniSolido = b; }   // porta: a colisão abre; janela: continua fechada
    if (v.grade) {                                           // treliça de madeira na janela
      const passo = v.l / 4;
      for (let i = 1; i < 4; i++) bloco('madeira', a + i * passo - .025, a + i * passo + .025, ya, yb, COR.madeiraEsc, .07);
      for (const h of [.33, .66]) bloco('madeira', a, b, ya + (yb - ya) * h - .025, ya + (yb - ya) * h + .025, COR.madeiraEsc, .07);
    }
    if (moldura) {
      bloco('pedra', a - .16, a, ya, yb, COR.calcario, esp + .1);
      bloco('pedra', b, b + .16, ya, yb, COR.calcario, esp + .1);
      bloco('pedra', a - .24, b + .24, yb, yb + .2, COR.calcario, esp + .14);
      if (ya > 0) bloco('pedra', a - .22, b + .22, ya - .1, ya, COR.calcario, esp + .14);
    }
    ini = b;
  }
  trecho(ini, ate, 0, alt);
  solido(iniSolido, ate);
  // soco de pedra por fora e por dentro, interrompido nas portas
  let s = de;
  for (const v of [...vaos].filter(v => !v.de).sort((p, q) => p.c - q.c)) { bloco('pedra', s, v.c - v.l / 2, 0, .2, COR.calcarioEsc, esp + .08); s = v.c + v.l / 2; }
  bloco('pedra', s, ate, 0, .2, COR.calcarioEsc, esp + .08);
}

// Piso de lajes com juntas; registra a altura para Nikos andar em cima.
export function pisoLajes(M, x0, x1, z0, z1, y, { passo = 1.15, cores = LAJE } = {}) {
  M.cx('liso', x0, x1, y - .2, y - .012, z0, z1, 0x8a7a5c);
  for (let j = 0, z = z0; z < z1 - .05; j++, z += passo) {
    for (let i = 0, x = x0 - (j % 2) * passo * .5; x < x1 - .05; i++, x += passo * 1.3) {
      M.cx('pedra', Math.max(x, x0) + .015, Math.min(x + passo * 1.3, x1) - .015, y - .03, y, z + .015, Math.min(z + passo, z1) - .015, cores[(i * 3 + j * 5 + i * j) % cores.length]);
    }
  }
  addPisoOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y);
}

// Embasamento até o chão mais baixo e degraus diante de uma porta. lado: para onde se desce (+x, -x, +z, -z).
export function degraus(M, { lado, centro, borda, largura, topo, baixo, piso = .42 }) {
  const n = Math.max(1, Math.ceil((topo - baixo) / .24)), alt = (topo - baixo) / n;
  const s = lado[0] === '+' ? 1 : -1, emX = lado[1] === 'x';
  for (let i = 1; i < n; i++) {
    const y = topo - alt * i, a = borda + s * piso * (i - 1), b = borda + s * piso * i;
    const m = (a + b) / 2, meia = piso / 2;
    if (emX) { M.cx('pedra', m - meia, m + meia, baixo - .4, y, centro - largura / 2, centro + largura / 2, COR.calcario); addPisoOBB(m, centro, meia, largura / 2, 0, y); }
    else { M.cx('pedra', centro - largura / 2, centro + largura / 2, baixo - .4, y, m - meia, m + meia, COR.calcario); addPisoOBB(centro, m, largura / 2, meia, 0, y); }
  }
}

// Telhado de duas águas sobre o retângulo. eixo: direção da cumeeira. empenas: quais pontas ganham frontão de alvenaria.
// Devolve os materiais que ficam transparentes com Nikos embaixo.
export function telhadoDuasAguas(scene, nome, O, { x0, x1, z0, z1, beiral, cume, eixo, aba = .45, empenas = [true, true], esp = .4 }) {
  const ex = eixo === 'x', u0 = ex ? x0 : z0, u1 = ex ? x1 : z1, v0 = ex ? z0 : x0, v1 = ex ? z1 : x1, vm = (v0 + v1) / 2;
  const P = (u, y, v) => ex ? [u, y, v] : [v, y, u];
  const queda = (cume - beiral) * aba / ((v1 - v0) / 2);
  const tm = telhas(scene, nome, [
    [P(u0 - aba, cume, vm), P(u1 + aba, cume, vm), P(u0 - aba, beiral - queda, v0 - aba), P(u1 + aba, beiral - queda, v0 - aba)],
    [P(u0 - aba, cume, vm), P(u1 + aba, cume, vm), P(u0 - aba, beiral - queda, v1 + aba), P(u1 + aba, beiral - queda, v1 + aba)]
  ]);
  const T = novaObra();
  cumeeira(T, P(u0 - aba, cume + .09, vm), P(u1 + aba, cume + .09, vm), .14);
  const n = Math.max(2, Math.round((u1 - u0) / 2.6));
  for (let i = 0; i <= n; i++) {
    const u = u0 + .2 + (u1 - u0 - .4) * i / n;
    T.viga('madeira', P(u, beiral, v0 + .1), P(u, beiral, v1 - .1), .16, COR.madeira);
    T.viga('madeira', P(u, beiral + .05, v0 + .1), P(u, cume - .14, vm), .13, COR.madeiraClara);
    T.viga('madeira', P(u, beiral + .05, v1 - .1), P(u, cume - .14, vm), .13, COR.madeiraClara);
    T.viga('madeira', P(u, beiral, vm), P(u, cume - .14, vm), .12, COR.madeira);
  }
  for (const v of [v0 + (vm - v0) * .5, vm + (v1 - vm) * .5]) {
    const y = beiral + (cume - beiral) * .46;
    T.viga('madeira', P(u0 - aba * .5, y, v), P(u1 + aba * .5, y, v), .09, COR.madeiraEsc);
  }
  const meio = (v1 - v0) / 2;
  [u0 + esp / 2, u1 - esp / 2].forEach((u, i) => {
    if (!empenas[i]) return;
    const s = new THREE.Shape(); s.moveTo(-meio, 0); s.lineTo(meio, 0); s.lineTo(0, cume - beiral - .1); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false }); g.translate(0, 0, -esp / 2);
    if (ex) g.rotateY(Math.PI / 2);
    const p = P(u, beiral, vm);
    O.parte('reboco', g, REBOCO, p[0], p[1], p[2]);
  });
  const madeiras = T.fechar(scene, nome + '-armacao', { oclui: false });
  return [tm.material, ...madeiras.map(m => m.material)];
}

// Registra o telhado: transparente quando Nikos está embaixo e a câmera olha de cima; e a câmera chega mais perto (modo de salão).
export function sala(AGORA, id, { x0, x1, z0, z1, tetoY, materiais, cam = { dist: 4.2, pitch: .62 } }) {
  if (materiais) AGORA.telhados.push({ id, x0, x1, z0, z1, tetoY, materiais, mesh: { material: materiais[0] }, opacidade: .07 });
  salao({ x0, x1, z0, z1, cam });
}
