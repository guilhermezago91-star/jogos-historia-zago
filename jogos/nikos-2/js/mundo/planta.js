// Planta C: carregamento do JSON e relevo (altura do terreno, rio, inclinação).
// Coordenadas: x leste, z sul, y altura. Lógica idêntica ao map-lab.html.
import { smooth, segNearest, pointInPoly, linhaDist } from '../util.js';
import { CLEPSIDRA_NOVA } from '../config.js';
import { musasAlt } from './musas-relevo.js';
import { areopagoAlt, montarAreopago } from './areopago-relevo.js';

export let D = null;          // dados da planta
export const LOC = {};        // locations por id
export const FP = {};         // footprints por id (dz: centro do lote deslocado do ponto do lugar)
export let RIVER = null;      // pontos do Erídano
export let LIC = null;        // Licabeto (não explorável)
let RAMP = null;              // rampa oeste da Acrópole [{x,z,y}]
const RAMP_HW = 5, RAMP_FALL = 6, RAMP_CX = [0, 0, 0, 0];   // RAMP_CX: caixa em que a rampa mexe no relevo (D-149)

export async function carregarPlanta(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  D = await r.json();
  D.locations.forEach(l => { LOC[l.id] = l; });
  D.footprints.forEach(f => { FP[f.id] = f; });
  RAMP = D.acropolis_access.western_ramp_control_points.map(p => ({ x: p[0], z: p[1], y: p[2] }));
  const rx = RAMP.map(p => p.x), rz = RAMP.map(p => p.z), folga = RAMP_HW + RAMP_FALL + .01;
  RAMP_CX.splice(0, 4, Math.min(...rx) - folga, Math.max(...rx) + folga, Math.min(...rz) - folga, Math.max(...rz) + folga);
  RIVER = D.rivers[0].points;
  LIC = D.terrain_hills.find(h => h.id === 'licabeto');
  montarFosso();
  montarPnyx();
  montarAreopago(D, Hg);
  return D;
}

// Fosso seco ao longo da muralha, fora dela, junto do Dípilo (D-050, Planta C v1.5, gates.dipylon.outworks). Referência: Theocharaki 2011
// (fosso da fase temistocliana; a água no fosso é hipótese não confirmada, por isso é seco). Eixo: origem no centro do vão do Dípilo, t ao longo
// da muralha, out para fora da cidade; d = posição ao longo de t, o = distância para fora. Nas estradas que cruzam o fosso ficam passagens de terra.
export const FOSSO = { cfg: null, g: null, t: [1, 0], out: [0, -1], trechos: [] };
function montarFosso() {
  const g = D.gates.find(x => x.id === 'dipylon'), O = g && g.outworks && g.outworks.fosso; if (!O) return;
  let t = null;
  for (let i = 0; i < D.wall.length - 1 && !t; i++) {
    const a = D.wall[i], b = D.wall[i + 1];
    if (segNearest(g.x, g.z, a[0], a[1], b[0], b[1]).d < 2) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  }
  if (!t) return;
  let out = [t[1], -t[0]];
  if (pointInPoly(g.x + out[0] * 3, g.z + out[1] * 3, D.wall)) out = [-out[0], -out[1]];   // out aponta para fora da cidade
  Object.assign(FOSSO, { cfg: O, g, t, out });
  // estradas que cruzam a faixa do fosso: passagem de terra do tamanho da estrada mais uma folga de cada lado
  const cortes = [];
  for (const r of D.roads) {
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5));
      for (let k = 0; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, dx = x - g.x, dz = z - g.z;
        const d = dx * t[0] + dz * t[1], o = dx * out[0] + dz * out[1];
        if (Math.abs(o - O.distancia) < O.largura / 2 + r.width / 2 && d > O.d_de - 8 && d < O.d_ate + 8) { lo = Math.min(lo, d); hi = Math.max(hi, d); }
      }
    }
    if (hi > lo - 1e8 && lo < 1e8) cortes.push([lo - r.width / 2 - 2.5, hi + r.width / 2 + 2.5]);
  }
  cortes.sort((a, b) => a[0] - b[0]);
  const junt = []; for (const c of cortes) { const u = junt[junt.length - 1]; if (u && c[0] <= u[1]) u[1] = Math.max(u[1], c[1]); else junt.push(c.slice()); }
  let ini = O.d_de;
  for (const [c0, c1] of junt) { if (c0 > ini + 4) FOSSO.trechos.push([ini, Math.min(c0, O.d_ate)]); ini = Math.max(ini, c1); if (ini >= O.d_ate) break; }
  if (ini < O.d_ate - 4) FOSSO.trechos.push([ini, O.d_ate]);
  FOSSO.passagens = junt;
}
// distância (no plano d-o) até o retângulo do fosso mais próximo; 0 dentro dele
function distFosso(x, z) {
  const O = FOSSO.cfg; if (!O) return 1e9;
  const dx = x - FOSSO.g.x, dz = z - FOSSO.g.z, d = dx * FOSSO.t[0] + dz * FOSSO.t[1], o = dx * FOSSO.out[0] + dz * FOSSO.out[1];
  const ey = Math.max(Math.abs(o - O.distancia) - O.largura / 2, 0); if (ey > O.talude) return 1e9;
  let m = 1e9;
  for (const [a, b] of FOSSO.trechos) m = Math.min(m, Math.hypot(Math.max(a - d, 0, d - b), ey));
  return m;
}
export const emFosso = (x, z) => distFosso(x, z) < .3;                 // dentro do fosso: Nikos não entra
export const fossoProf = (x, z) => { const m = distFosso(x, z), O = FOSSO.cfg; return O && m < O.talude ? O.profundidade * (1 - smooth(0, O.talude, m)) : 0; };

function hillH(h, x, z) {
  const dx = (x - h.x) / h.rx, dz = (z - h.z) / h.rz;
  if (dx >= 1 || dx <= -1 || dz >= 1 || dz <= -1) return 0;   // fora da caixa do morro (D-149)
  let t;
  if (h.id === 'acropole') { // superelipse: platô largo e escarpa
    t = Math.pow(Math.pow(Math.abs(dx), 3) + Math.pow(Math.abs(dz), 3), 1 / 3);
    if (t >= 1) return 0;
    return h.height * smooth(1, 0.8, t);
  }
  t = Math.sqrt(dx * dx + dz * dz);
  if (t >= 1) return 0;
  const base = h.height * (0.6 * smooth(1, 0, t) + 0.4 * (1 - t));
  if (h.id !== 'hephaestus') return base;
  // O terreno chega perto do crepidoma e acompanha o acesso em degraus a leste.
  const u = x - h.x, v = Math.abs(z - h.z);
  const borda = Math.hypot(Math.max(0, Math.abs(u) - 10) / 5.6, Math.max(0, v - 4.45) / 6.2);
  const talude = base + (1 - smooth(0, 1, borda)) * (h.height - .07 - base);
  if (u <= 8 || u >= 17.3 || v >= 3.9) return Math.max(base, talude);
  const tPe = 17.3 / h.rx;
  const pe = h.height * (0.6 * smooth(1, 0, tPe) + 0.4 * (1 - tPe));
  const topo = h.height - .20;
  const rampa = topo + (pe - topo) * Math.max(0, (u - 10) / 7.3);
  const corte = smooth(8, 10, u) * (1 - smooth(2, 3.9, v));
  return Math.max(base, talude + corte * (Math.min(talude, rampa) - talude));
}
function rampNearest(x, z) {
  let best = null;
  for (let i = 0; i < RAMP.length - 1; i++) {
    const a = RAMP[i], b = RAMP[i + 1], s = segNearest(x, z, a.x, a.z, b.x, b.z);
    if (!best || s.d < best.d) best = { d: s.d, y: a.y + (b.y - a.y) * s.t };
  }
  return best;
}
// Pnyx I (D-053, Planta C v1.6, campo pnyx_i): a encosta da colina da Pnyx é trabalhada só dentro de uma elipse local. u = distância da bema
// para cima (sudoeste), v = para o lado. Atrás do terraço o terreno volta ao natural num degrau curto (o muro de contenção esconde o degrau),
// menos no acesso oriental, onde a subida é uma rampa comprida. Valores do JSON são estimativas do jogo, não planta arqueológica.
export const PNYX_I = { cfg: null };
function montarPnyx() {
  const c = D.pnyx_i; if (!c) return;
  const [bx, bz] = c.bema, [ux, uz] = c.subida, A = c.area;
  Object.assign(PNYX_I, { cfg: c, bx, bz, ux, uz, vx: uz, vz: -ux, uw: -c.terraco.profundidade, R2: Math.pow(Math.hypot(A.u0 + A.a * 1.2, A.b * 1.2) + 2, 2) });
}
export function pnyxUV(x, z) { const P = PNYX_I, dx = x - P.bx, dz = z - P.bz; return [dx * P.ux + dz * P.uz, dx * P.vx + dz * P.vz]; }
// 0..1: quanto o relevo da Pnyx manda naquele ponto (1 = dentro da área trabalhada)
export function pnyxMasc(x, z) {
  const P = PNYX_I; if (!P.cfg) return 0;
  const dx = x - P.bx, dz = z - P.bz; if (dx * dx + dz * dz > P.R2) return 0;
  const [u, v] = pnyxUV(x, z), A = P.cfg.area, ac = P.cfg.acesso, m = 1 - smooth(0.7, 1.2, Math.hypot((u - A.u0) / A.a, v / A.b)); if (m <= 0) return 0;
  const g = 1 - smooth(ac.largura / 2, ac.largura / 2 + 1.6, Math.abs(v - ac.v)), w = 2 + (ac.rampa - 2) * g;
  return m * smooth(P.uw - w, P.uw, u);
}
function pnyxAlt(u, v) {   // altura de projeto: terraço plano, depois a encosta sobe e achata; as laterais sobem (superfície côncava)
  const c = PNYX_I.cfg, s = Math.min(Math.max(u, 0), 26);
  return c.nivel + c.declive * s + c.curvatura * s * s + c.concavidade * v * v * smooth(0, 8, u);
}
// altura de jogo (sem o canal do rio)
export function Hg(x, z) {
  let h = 0;
  const H = D.terrain_hills;
  for (let i = 0; i < H.length; i++) { const v = hillH(H[i], x, z); if (v > h) h = v; }
  h = musasAlt(x, z, h);   // Colina das Musas (D-121)
  const r = x > RAMP_CX[0] && x < RAMP_CX[1] && z > RAMP_CX[2] && z < RAMP_CX[3] ? rampNearest(x, z) : null;
  if (r && r.d < RAMP_HW + RAMP_FALL) { const k = 1 - smooth(RAMP_HW, RAMP_HW + RAMP_FALL, r.d); h = h + (r.y - h) * k; }
  // pátio da Clepsidra: a saia da rampa cobria as lajes do lado oeste; ali o chão fica plano, com um corte curto atrás da mureta (D-178)
  if (CLEPSIDRA_NOVA && x > 9.6 && x < 18 && z > 48.6 && z < 55.6) h *= 1 - smooth(9.6, 11, x) * smooth(48.6, 50, z) * (1 - smooth(54.3, 55.6, z)) * (1 - smooth(16.6, 18, x));
  h = areopagoAlt(x, z, h);   // Areópago (D-129): depois da rampa, porque a trilha chega pela sela com a Acrópole
  if (PNYX_I.cfg) { const m = pnyxMasc(x, z); if (m > 0) { const [u, v] = pnyxUV(x, z), L = PNYX_I.cfg.limite; h += (Math.min(Math.max(pnyxAlt(u, v), h - L.corte), h + L.aterro) - h) * m; } }
  return h;
}
// Mar do Pireu (D-165): distância até a linha da costa, positiva dentro da água. Fora do canto sudoeste nem se faz a conta.
export function marDist(x, z) {
  if (!D.long_walls || x > -205 || z < 135) return -99;
  const C = D.long_walls.costa; let m = 1e9, dentro = false;
  for (let i = 0; i < C.length - 1; i++) {
    const a = C[i], b = C[i + 1], s = segNearest(x, z, a[0], a[1], b[0], b[1]);
    if (s.d < m) { m = s.d; dentro = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0; }
  }
  return dentro ? m : -m;
}
export const riverDist = (x, z) => linhaDist(x, z, RIVER);
// altura visual (com o canal do rio)
export function Hv(x, z) {
  let h = Hg(x, z);
  const d = riverDist(x, z);
  if (d < 1.8) h += -1.0 * (d <= 1 ? 1 : (1 - smooth(1, 1.8, d)));
  if (FOSSO.cfg) h -= fossoProf(x, z);
  const mar = marDist(x, z); if (mar > 0) h -= 1.3 * smooth(0, 5, mar);
  return h;
}
export function slopeAt(x, z) {
  const e = 0.75;
  const gx = (Hg(x + e, z) - Hg(x - e, z)) / (2 * e), gz = (Hg(x, z + e) - Hg(x, z - e)) / (2 * e);
  return Math.sqrt(gx * gx + gz * gz);
}
