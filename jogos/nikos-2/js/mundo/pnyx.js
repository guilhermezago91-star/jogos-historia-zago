// Pnyx I (D-053, lote 1): a colina da assembleia, em 415 a.C. Encosta natural parcialmente trabalhada que sobe para sudoeste (relevo em planta.js,
// campo pnyx_i da Planta C v1.6), terraço baixo com muro de contenção de pedra, bema modesta voltada para os cidadãos, banco dos prítanes e o acesso
// oriental (a estrada da Ágora entra pela abertura do muro). Nada da Pnyx III (tribuna monumental, grande muro semicircular, estoa): são posteriores.
// D-140. Blocos, degraus e utensílios são hipóteses dentro dos volumes de jogo.
// Coordenadas locais da bema: x = lado (eixo v), z = para cima da encosta (eixo u), como no original (os cidadãos ficam em +z).
import { PNYX_I, pnyxUV } from './planta.js';
import { groundY, addOBB, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';

import { cantaria, acabamento, bordas, pedestal } from './pnyx-pedra.js';

const PEDRA = 0xcbbca5, PEDRA2 = 0xae9d88;
export const PNYX = { ok: false, B: [0, 0], up: [0, 1], v: [1, 0], rot: 0, bema: null, tribuna: null, banco: null, orador: null, muro: [], loc: null, local: null };

export function construirPnyx(scene) {
  const P = PNYX_I, c = P.cfg; if (!c) return PNYX;
  const loc = (u, v) => [P.bx + u * P.ux + v * P.vx, P.bz + u * P.uz + v * P.vz];   // mundo ← (u, v)
  const rot = Math.atan2(P.ux, P.uz);                                                  // giro em Y que leva o +z local para a subida
  const nivel = c.nivel, B = new Batch();
  Object.assign(PNYX, { ok: true, B: [P.bx, P.bz], up: [P.ux, P.uz], v: [P.vx, P.vz], rot, loc, local: pnyxUV });

  const { fiada, rnd } = cantaria(B, loc, rot);
  // muro de contenção: segmentos de 2 u no limite do terraço, com a abertura do acesso oriental
  const uw = P.uw, ac = c.acesso, T = c.terraco, topo = nivel + T.muro_altura;
  for (let vc = -T.largura + 1; vc <= T.largura - 1 + 1e-6; vc += 2) {
    if (Math.abs(vc - ac.v) < ac.largura / 2 + 1.1) continue;
    const [x, z] = loc(uw - .9, vc), base = Math.min(...[[-1.2, -1], [-1.2, 1], [1.2, -1], [1.2, 1]].map(([a, b]) => groundY(...loc(uw - .9 + a, vc + b)))) - .9;
    // O arremate acompanha o terreno onde o terraço se desfaz nas pontas.
    const cota = Math.min(topo, groundY(...loc(uw+.48, vc))+.48);
    const h = cota - base;
    B.box(x, base, z, 1.999, h - .12, 1.08, rot, 0x736654);
    const filas = Math.max(1, Math.ceil((h - .16) / .46)), passo = (h - .16) / filas;
    for (let j = 0; j < filas; j++) {
      fiada(vc, uw - .9, base + j * passo, 2, passo, 1.16, j % 2 ? 1 : 2, j % 2 ? PEDRA2 : 0xb4a58f);
    }
    fiada(vc, uw - .9, cota - .16, 2, .16, 1.2, 1, PEDRA);
    addOBB(x, z, 1.025, .6, -rot, 'pnyx-muro'); PNYX.muro.push({ x, z, v: vc });
  }
  // A praça permanece em terra batida.
  const bx = 3, [cx, cz] = loc(0, bx);    // a bema fica um pouco de lado, para a estrada passar livre do outro lado (v < 0)
  const L = (lx, lz) => [cx + lx * P.vx + lz * P.ux, cz + lx * P.vz + lz * P.uz];
  const y0 = groundY(cx, cz);
  // Base de 7 x 5, mesa do orador de 4 x 3. A escada cabe no volume já bloqueado.
  const curso = (v, u, y, w, h, d, n, cor) => fiada(bx + v, u, y0 + y, w, h, d, n, cor);
  curso(0, 0, -.76, 6.96, .88, 4.96, 5, PEDRA2);
  curso(0, 0, .12, 6.96, .46, 4.96, 6, 0xb6a58c);
  curso(0, 0, .58, 6.96, .30, 4.96, 5, PEDRA2);
  curso(0, 0, .88, 7, .12, 5, 7, PEDRA);
  curso(0, -.4, 1, 3.94, .34, 2.94, 4, PEDRA2);
  curso(0, -.4, 1.34, 3.94, .30, 2.94, 3, 0xbbaa92);
  curso(0, -.4, 1.64, 4, .169, 3, 4, 0xe1d4ba);
  for (let j = 0; j < 4; j++) {
    curso(0, 2.31 - .35*j, 1, 2.26 - j*.07, .16*(j+1), .35, 2, j%2 ? PEDRA : 0xc4b69e);
  }
  pedestal(B, L, y0 + .991, rot);
  addOBB(cx, cz, 3.6, 2.6, -rot, 'pnyx-bema');
  PNYX.bema = { x: cx, z: cz, y: y0, L };
  PNYX.tribuna = { x: L(0, -.4)[0], z: L(0, -.4)[1], y: y0 + 1.8 };            // onde o orador pisa (topo do bloco)
  // banco de pedra dos prítanes (original: 10×.6×1), ao lado da bema, voltado para a encosta
  const [x, z] = L(9.5, 1);
  const bancoY = Math.max(...[-4.8, 0, 4.8].map(a => groundY(...L(9.5+a,1)))) + .49;
  // A parte oriental do banco cruza uma queda de quase quatro unidades.
  for (let i = 0; i < 8; i++) {
    const v = bx + 9.5 + (i-3.5)*1.23;
    const fundo = Math.min(...[-.62,.62].flatMap(a=>[.51,1.49].map(u=>groundY(...loc(u,v+a))))) - .18;
    for (let t = bancoY-.17; t > fundo; t -= .39) {
      fiada(v, 1, t-.39, 1.23, .39, .95, 1, PEDRA2);
    }
  }
  fiada(bx+9.5, 1, bancoY-.17, 10, .179, 1, 6, PEDRA);
  addOBB(x, z, 5, .5, -rot, 'pnyx-banco');
  // O referencial do assento é o centro do próprio banco, deslocado em relação à tribuna.
  PNYX.banco = { x, z, y: bancoY, L: (a,b) => L(9.5+a,1+b) };
  const m = acabamento(B); scene.add(m); OCLUSORES.push(m);
  PNYX.bordas = bordas(scene,loc,rnd);
  return PNYX;
}
