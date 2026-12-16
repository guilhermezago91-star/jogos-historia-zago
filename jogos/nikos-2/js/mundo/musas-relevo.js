// Relevo da Colina das Musas (D-121): cume de cerca de 20, crista alongada para o lado da Pnyx, encosta que
// continua do lado de fora da muralha e trilha cortada na encosta norte. Só números: quem desenha é musas.js; quem usa a altura é planta.js (Hg).
// O contorno PE foi traçado para não encostar em nenhum quarteirão nem na elipse da Pnyx: fora dele o chão é exatamente o de antes.
// Documentado: a colina é a mais alta depois da Acrópole e a muralha de Temístocles subia por ela (Theocharaki 2011, p. 83).
// Hipótese: forma exata, distância entre a muralha e o cume, trilha.
import { smooth, hash2, pointInPoly, segNearest, polyDist } from '../util.js';

export const CRISTA = [[-91, 143, 16.6], [-83, 146.5, 18.9], [-76, 149, 20.2], [-69, 151, 18.2]];   // x, z, altura
export const PE = [[-52, 131.5], [-58.5, 126.5], [-67.5, 122.8], [-74, 117.5], [-86, 117.5], [-98, 124], [-105.5, 131.5], [-106.5, 142], [-106.5, 151], [-112, 163], [-109, 177],
  [-96, 187], [-76, 192], [-58, 191], [-49.5, 184], [-50, 175], [-50.5, 158], [-47, 150], [-46.5, 145], [-47.5, 139.5], [-52, 131.5]];
// trilha: sai da rua ao norte, sobe em três lances e termina num mirante ao lado da muralha [x, z, altura do chão]
export const TRILHA = [[-71.5, 104.5, 0], [-74, 113, 0], [-78, 119, .9], [-87, 125.5, 4.1], [-94.5, 133.5, 7.4], [-94.7, 136.5, 8.2], [-91.5, 137.7, 9.1], [-81, 136.4, 12], [-71.5, 138.8, 14.2], [-69.6, 141.5, 14.9], [-72, 144.4, 15.8], [-80, 146, 18.1],
  [-79, 149.6, 18.9], [-79.5, 155.5, 17.9]];
const MEIA = 1.35, TALUDE = 2.3;
const CX = [-116, -44, 102, 196];

export function ruido(x, z, esc) {
  const u = x / esc, v = z / esc, i = Math.floor(u), j = Math.floor(v), f = smooth(0, 1, u - i), g = smooth(0, 1, v - j);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
}
export const noPe = (x, z) => pointInPoly(x, z, PE) ? polyDist(x, z, PE) : -polyDist(x, z, PE);   // > 0 dentro do contorno
export function naTrilha(x, z) {   // distância ao eixo e altura da trilha naquele ponto (média dos lances próximos, sem degrau nas curvas)
  let d = 1e9, s = 0, w = 0;
  for (let i = 1; i < TRILHA.length; i++) {
    const a = TRILHA[i - 1], b = TRILHA[i], q = segNearest(x, z, a[0], a[1], b[0], b[1]); if (q.d < d) d = q.d;
    const k = Math.max(0, 1 - q.d / (MEIA + TALUDE + .6)) ** 3; s += k * (a[2] + (b[2] - a[2]) * q.t); w += k;
  }
  return { d, y: w ? s / w : 0 };
}
export function morro(x, z, antes) {
  const b = noPe(x, z); if (b <= 0) return antes;
  let r = 1e9, H = 0;
  for (let i = 1; i < CRISTA.length; i++) { const a = CRISTA[i - 1], c = CRISTA[i], q = segNearest(x, z, a[0], a[1], c[0], c[1]); if (q.d < r) { r = q.d; H = a[2] + (c[2] - a[2]) * smooth(0, 1, q.t); } }
  const t = r / (r + b), meio = smooth(0, .22, t) * smooth(0, 6, b);
  let h = H * (.5 * smooth(1, 0, t) + .5 * (1 - t));
  h += ((ruido(x + 40, z, 11) - .5) * 2.6 + (ruido(x, z + 70, 5) - .5) * 1.1) * meio;                // lombadas e grotas
  const p = h / 2.7 + (ruido(x, z, 9) - .5) * 3 + (ruido(z, x, 4) - .5) * .9, f = p - Math.floor(p);                                // bancos de calcário: degraus irregulares
  h += (smooth(.25, .8, f) - f) * 1.1 * meio * smooth(.48, .72, ruido(x - 90, z + 20, 9));
  return Math.max(antes, h);
}
export function musasAlt(x, z, antes) {
  if (x < CX[0] || x > CX[1] || z < CX[2] || z > CX[3]) return antes;
  const h = morro(x, z, antes), c = naTrilha(x, z); if (c.d > MEIA + TALUDE) return h;
  return h + (c.y - h) * (1 - smooth(MEIA, MEIA + TALUDE, c.d));
}
