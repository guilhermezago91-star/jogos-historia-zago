// Planta C: carregamento do JSON e relevo (altura do terreno, rio, inclinação).
// Coordenadas: x leste, z sul, y altura. Lógica idêntica ao map-lab.html.
import { smooth, segNearest } from '../util.js';

export let D = null;          // dados da planta
export const LOC = {};        // locations por id
export const FP = {};         // footprints por id
export let RIVER = null;      // pontos do Erídano
export let LIC = null;        // Licabeto (não explorável)
let RAMP = null;              // rampa oeste da Acrópole [{x,z,y}]
const RAMP_HW = 5, RAMP_FALL = 6;

export async function carregarPlanta(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  D = await r.json();
  D.locations.forEach(l => { LOC[l.id] = l; });
  D.footprints.forEach(f => { FP[f.id] = f; });
  RAMP = D.acropolis_access.western_ramp_control_points.map(p => ({ x: p[0], z: p[1], y: p[2] }));
  RIVER = D.rivers[0].points;
  LIC = D.terrain_hills.find(h => h.id === 'licabeto');
  return D;
}

function hillH(h, x, z) {
  const dx = (x - h.x) / h.rx, dz = (z - h.z) / h.rz;
  let t;
  if (h.id === 'acropole') { // superelipse: platô largo e escarpa
    t = Math.pow(Math.pow(Math.abs(dx), 3) + Math.pow(Math.abs(dz), 3), 1 / 3);
    if (t >= 1) return 0;
    return h.height * smooth(1, 0.8, t);
  }
  t = Math.sqrt(dx * dx + dz * dz);
  if (t >= 1) return 0;
  return h.height * (0.6 * smooth(1, 0, t) + 0.4 * (1 - t));
}
function rampNearest(x, z) {
  let best = null;
  for (let i = 0; i < RAMP.length - 1; i++) {
    const a = RAMP[i], b = RAMP[i + 1], s = segNearest(x, z, a.x, a.z, b.x, b.z);
    if (!best || s.d < best.d) best = { d: s.d, y: a.y + (b.y - a.y) * s.t };
  }
  return best;
}
// altura de jogo (sem o canal do rio)
export function Hg(x, z) {
  let h = 0;
  const H = D.terrain_hills;
  for (let i = 0; i < H.length; i++) { const v = hillH(H[i], x, z); if (v > h) h = v; }
  const r = rampNearest(x, z);
  if (r.d < RAMP_HW + RAMP_FALL) { const k = 1 - smooth(RAMP_HW, RAMP_HW + RAMP_FALL, r.d); h = h + (r.y - h) * k; }
  return h;
}
export function riverDist(x, z) {
  let m = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const s = segNearest(x, z, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]);
    if (s.d < m) m = s.d;
  }
  return m;
}
// altura visual (com o canal do rio)
export function Hv(x, z) {
  let h = Hg(x, z);
  const d = riverDist(x, z);
  if (d < 1.8) h += -1.0 * (d <= 1 ? 1 : (1 - smooth(1, 1.8, d)));
  return h;
}
export function slopeAt(x, z) {
  const e = 0.75;
  const gx = (Hg(x + e, z) - Hg(x - e, z)) / (2 * e), gz = (Hg(x, z + e) - Hg(x, z - e)) / (2 * e);
  return Math.sqrt(gx * gx + gz * gz);
}
