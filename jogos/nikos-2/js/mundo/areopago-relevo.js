// Relevo do Areópago (D-129, etapa 1): a colina da Planta C deixa de ser um cone liso e vira um dorso de calcário quebrado, com um
// patamar plano de 12 × 8 em y = 8,3 e a trilha da Planta C cortada na encosta nordeste. Só números: quem desenha é areopago.js;
// quem usa a altura é planta.js (Hg). Centro, tamanho e trilha vêm do JSON, que não muda; fora da elipse o chão é exatamente o de antes.
// Documentado: colina de calcário nu a noroeste da Acrópole. Hipótese: patamar, quebras da rocha e perfil da trilha.
import { clamp, smooth, hash2, segNearest } from '../util.js';
import { ruido } from './musas-relevo.js';

export const PATAMAR = { hx: 6, hz: 4, y: 8.3 };   // meia largura, meia profundidade, altura
export const TOPO = 10;                            // altura das rochas mais altas, a mesma da colina na Planta C
export const MEIA = 1;                             // trilha de 2 u
const TALUDE = 2.5;
export let C = null;                               // elipse da Planta C {x, z, rx, rz, height}
export let TRILHA = [];                            // [x, z, y] da beira da colina até o patamar
let TEATRO = [];                                   // a rua do teatro passa pela ponta leste da colina: ali nada muda

const t01 = (x, z) => Math.hypot((x - C.x) / C.rx, (z - C.z) / C.rz);
export const noPe = (x, z) => { const t = t01(x, z); return (1 - t) * (t < .01 ? C.rz : Math.hypot(x - C.x, z - C.z) / t); };   // > 0 dentro da elipse, em u
export const doPatamar = (x, z) => Math.hypot(Math.max(0, Math.abs(x - C.x) - PATAMAR.hx), Math.max(0, Math.abs(z - C.z) - PATAMAR.hz));
export const daRua = (x, z) => { let d = 1e9; for (let i = 1; i < TEATRO.length; i++) d = Math.min(d, segNearest(x, z, ...TEATRO[i - 1], ...TEATRO[i]).d); return d; };
export const ladoRua = (x, z) => { for (let i = 1; i < TEATRO.length; i++) { const a = TEATRO[i - 1], b = TEATRO[i]; if (z >= a[1] && z <= b[1]) return x < a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) ? 1 : -1; } return 1; };   // 1 do lado da colina
export const oposto = (x, z) => { const a = x - C.x, b = z - C.z; return smooth(.15, .75, (a * -.78 + b * .62) / (Math.hypot(a, b) || 1)); };   // 1 no sudoeste, do lado contrário à chegada

// chao: altura do terreno sem este relevo (a chegada fica na sela com a Acrópole, que não é plana)
export function montarAreopago(D, chao) {
  C = null; const y0 = new Map(), colina = D.terrain_hills.find(h => h.id === 'areopago');
  TEATRO = D.roads.find(r => r.id === 'teatro').points;
  const r = D.roads.find(q => q.id === 'areopago').points, pts = [];
  for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]), n = Math.ceil(L / .25); for (let k = 0; k < n; k++) pts.push([0, 1].map(q => r[i - 1][q] + (r[i][q] - r[i - 1][q]) * k / n)); }
  // a quina do traçado vira curva (média corrida de 3 u): o eixo sai menos de meia unidade do da Planta C
  const leve = pts.map((_, i) => { const v = pts.slice(Math.max(0, i - 6), i + 7); return [0, 1].map(q => v.reduce((s, p) => s + p[q], 0) / v.length); });
  leve.forEach(p => y0.set(p, chao(...p))); C = colina;
  const eixo = leve.filter(p => noPe(...p) > 0 && doPatamar(...p) > 0), s = [0];
  for (let i = 1; i < eixo.length; i++) s.push(s[i - 1] + Math.hypot(eixo[i][0] - eixo[i - 1][0], eixo[i][1] - eixo[i - 1][1]));
  // perfil: entra na altura da sela com a Acrópole, desce um pouco na baixada que já existe entre as duas e sobe por igual, com as pontas suaves
  const pe = y0.get(eixo[0]), baixa = 1.7, s0 = 3, L = s[s.length - 1], a = .09, subir = u => (u < a ? u * u / (2 * a) : u > 1 - a ? 1 - a - (1 - u) ** 2 / (2 * a) : u - a / 2) / (1 - a);
  TRILHA = eixo.map((p, i) => [...p, s[i] < s0 ? pe + (baixa - pe) * smooth(0, s0, s[i]) : baixa + (PATAMAR.y - baixa) * subir((s[i] - s0) / (L - s0))]).filter((_, i, v) => i % 3 === 0 || i === v.length - 1);
}
export function naTrilha(x, z) {
  let d = 1e9, y = 0;
  for (let i = 1; i < TRILHA.length; i++) { const a = TRILHA[i - 1], b = TRILHA[i], q = segNearest(x, z, a[0], a[1], b[0], b[1]); if (q.d < d) { d = q.d; y = a[2] + (b[2] - a[2]) * q.t; } }
  return { d, y };
}
// blocos de calcário: cada um com altura e inclinação próprias, separados por fendas. fenda: 1 no fundo da racha, 0 no meio do bloco
export function blocos(x, z) {
  const u = (x * .95 + z * .31 + (ruido(x, z, 3) - .5) * 1.8) / 3.9, v = (z * .95 - x * .31 + (ruido(z, x, 3) - .5) * 1.8) / 2.3, I = Math.floor(u), J = Math.floor(v);
  let d1 = 9, d2 = 9, h1 = 0, h2 = 0, tom = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = I + i, b = J + j, du = u - a - .15 - .7 * hash2(a + 3, b), dv = v - b - .15 - .7 * hash2(b, a + 8), d = Math.hypot(du, dv); if (d >= d2) continue;
    const h = (hash2(a, b + 5) - .42) * 1.9 + du * (hash2(a + 1, b) - .5) * 1.7 + dv * (hash2(a, b + 1) - .5) * 1.7;
    if (d < d1) { d2 = d1; h2 = h1; d1 = d; h1 = h; tom = hash2(a + 9, b + 2); } else { d2 = d; h2 = h; }
  }
  const fenda = 1 - smooth(0, .2, d2 - d1);
  return { h: h1 + (h2 - h1) * .5 * (1 - smooth(0, .3, d2 - d1)) - .42 * fenda, fenda, tom };
}
// quanto a rocha quebrada aparece: nada na beira da colina, no patamar, na trilha e na rua do teatro
export const quebra = (x, z) => smooth(.3, 3.4, noPe(x, z)) * smooth(.1, 1.7, doPatamar(x, z)) * smooth(MEIA + .2, MEIA + 1.4, naTrilha(x, z).d) * smooth(1.8, 4, daRua(x, z));

export function areopagoAlt(x, z, antes) {
  if (!C || Math.abs(x - C.x) >= C.rx || Math.abs(z - C.z) >= C.rz) return antes;
  const b = noPe(x, z); if (b <= 0) return antes;
  const dp = doPatamar(x, z); if (dp === 0) return PATAMAR.y;
  let h = antes + blocos(x, z).h * quebra(x, z);
  h += (PATAMAR.y - h) * (1 - smooth(0, 3.3, dp));
  h += 1.15 * oposto(x, z) * smooth(.2, 1.7, dp) * (1 - smooth(2.8, 5.6, dp));   // beirada de rocha do lado contrário à trilha
  const c = naTrilha(x, z); h += (c.y - h) * (1 - smooth(MEIA + .1, MEIA + TALUDE, c.d));
  return antes + (h - antes) * smooth(0, 1.6, b);
}
