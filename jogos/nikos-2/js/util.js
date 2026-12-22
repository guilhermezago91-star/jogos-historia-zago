// Funções matemáticas e de DOM sem estado.

export const $ = id => document.getElementById(id);
export function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
export function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
// Memória curta (D-149): o relevo e as texturas pedem os mesmos cantos de grade muitas vezes seguidas, e o seno é a parte cara. Mesmo resultado.
const HN = 16384, HX = new Float64Array(HN).fill(NaN), HZ = new Float64Array(HN), HV = new Float64Array(HN);
export function hash2(x, z) {
  const k = (Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) & (HN - 1);
  if (HX[k] === x && HZ[k] === z) return HV[k];
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  HX[k] = x; HZ[k] = z;
  return (HV[k] = s - Math.floor(s));
}
export function angDiff(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}
export function segNearest(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
  const qx = ax + t * dx, qz = az + t * dz;
  return { t, x: qx, z: qz, d: Math.hypot(px - qx, pz - qz) };
}
// menor distância de um ponto a uma linha de vários pontos, sem criar objetos (D-149): compara ao quadrado e só mede o vencedor
export function linhaDist(px, pz, pts) {
  let m2 = Infinity, mx = 0, mz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0, ex = px - (ax + t * dx), ez = pz - (az + t * dz), d2 = ex * ex + ez * ez;
    if (d2 < m2) { m2 = d2; mx = ex; mz = ez; }
  }
  return m2 < Infinity ? Math.hypot(mx, mz) : 1e9;
}
export const polyDist = linhaDist;   // distância ao contorno
