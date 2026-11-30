// Funções matemáticas e de DOM sem estado.

export const $ = id => document.getElementById(id);
export function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
export function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
export function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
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
export function polyDist(px, pz, poly) { // distância ao contorno
  let m = 1e9;
  for (let i = 0; i < poly.length - 1; i++) {
    const s = segNearest(px, pz, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
    if (s.d < m) m = s.d;
  }
  return m;
}
