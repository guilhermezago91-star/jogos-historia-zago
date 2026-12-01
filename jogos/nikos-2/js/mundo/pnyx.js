// Pnyx I (D-053, lote 1): a colina da assembleia, em 415 a.C. Encosta natural parcialmente trabalhada que sobe para sudoeste (relevo em planta.js,
// campo pnyx_i da Planta C v1.6), terraço baixo com muro de contenção de pedra, bema modesta voltada para os cidadãos, banco dos prítanes e o acesso
// oriental (a estrada da Ágora entra pela abertura do muro). Nada da Pnyx III (tribuna monumental, grande muro semicircular, estoa): são posteriores.
// Peças e medidas da bema, do degrau e do banco: do original (index.html, bloco "Bema, relógio de água e banco dos prítanes"), sem o relógio de água.
// Coordenadas locais da bema: x = lado (eixo v), z = para cima da encosta (eixo u), como no original (os cidadãos ficam em +z).
import { PNYX_I, pnyxUV } from './planta.js';
import { groundY, addOBB, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';

const PEDRA = 0xcfc3a8, PEDRA2 = 0xbfb293, PAVIM = 0xb8ab8c;
export const PNYX = { ok: false, B: [0, 0], up: [0, 1], v: [1, 0], rot: 0, bema: null, tribuna: null, banco: null, orador: null, muro: [], loc: null, local: null };

export function construirPnyx(scene) {
  const P = PNYX_I, c = P.cfg; if (!c) return PNYX;
  const loc = (u, v) => [P.bx + u * P.ux + v * P.vx, P.bz + u * P.uz + v * P.vz];   // mundo ← (u, v)
  const rot = Math.atan2(P.ux, P.uz);                                                  // giro em Y que leva o +z local para a subida
  const nivel = c.nivel, B = new Batch();
  Object.assign(PNYX, { ok: true, B: [P.bx, P.bz], up: [P.ux, P.uz], v: [P.vx, P.vz], rot, loc, local: pnyxUV });

  // muro de contenção: segmentos de 2 u no limite do terraço, com a abertura do acesso oriental
  const uw = P.uw, ac = c.acesso, T = c.terraco, topo = nivel + T.muro_altura;
  for (let vc = -T.largura + 1; vc <= T.largura - 1 + 1e-6; vc += 2) {
    if (Math.abs(vc - ac.v) < ac.largura / 2 + 1.1) continue;
    const [x, z] = loc(uw - .9, vc), base = Math.min(...[[-1.2, -1], [-1.2, 1], [1.2, -1], [1.2, 1]].map(([a, b]) => groundY(...loc(uw - .9 + a, vc + b)))) - .9;
    B.box(x, base, z, 2.05, topo - base, 1.2, rot, ((vc / 2 | 0) & 1) ? PEDRA : PEDRA2);
    addOBB(x, z, 1.025, .6, -rot, 'pnyx-muro'); PNYX.muro.push({ x, z, v: vc });
  }
  // pavimento de lajes diante da bema (8 lajes do original, com leve giro)
  const bx = 3, [cx, cz] = loc(0, bx);    // a bema fica um pouco de lado, para a estrada passar livre do outro lado (v < 0)
  const L = (lx, lz) => [cx + lx * P.vx + lz * P.ux, cz + lx * P.vz + lz * P.uz];
  for (let i = 0; i < 8; i++) { const [x, z] = L(-6.6 + i * 1.9, 3.9); B.box(x, groundY(x, z) + .02, z, 1.58, .09, 1.0, rot + .06 * Math.sin(i * 2.4), PAVIM); }
  // a bema: degrau grande, bloco do orador e degrau de subida (original: 7×.8×5, 4×1.0×3, 2.2×.6×1)
  const y0 = groundY(cx, cz), blk = (lx, y, lz, w, h, d, hex) => { const [x, z] = L(lx, lz); B.box(x, y0 + y - h / 2 - .02, z, w, h + .02, d, rot, hex); };
  blk(0, .4, 0, 7, .8, 5, PEDRA); blk(0, 1.3, -.4, 4, 1.0, 3, PEDRA2); blk(0, .3, 3, 2.2, .6, 1, PEDRA);
  addOBB(cx, cz, 3.6, 2.6, -rot, 'pnyx-bema');
  PNYX.bema = { x: cx, z: cz, y: y0, L };
  PNYX.tribuna = { x: L(0, -.4)[0], z: L(0, -.4)[1], y: y0 + 1.8 };            // onde o orador pisa (topo do bloco)
  // banco de pedra dos prítanes (original: 10×.6×1), ao lado da bema, voltado para a encosta
  { const [x, z] = L(9.5, 1); B.box(x, y0 + .0, z, 10, .6, 1, rot, PEDRA); addOBB(x, z, 5, .5, -rot, 'pnyx-banco'); PNYX.banco = { x, z, y: y0 + .6, L }; }
  const m = B.mesh(); scene.add(m); OCLUSORES.push(m);
  return PNYX;
}
