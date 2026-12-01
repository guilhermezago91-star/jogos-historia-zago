// Colisões (grade espacial), caminhabilidade, pisos elevados e obstáculos da câmera.
// Lógica de tryMove/canStand idêntica ao map-lab.html (D-017, D-018).
import { clamp, pointInPoly, polyDist } from '../util.js';
import { MOV } from '../config.js';
import { Hg, slopeAt, riverDist, emFosso, LIC } from './planta.js';

const WALK_LIM = { x0: -294, x1: 294, z0: -244, z1: 244 }; // limite caminhável
export const RIVER_BLOCK = 1.5;                           // distância ao eixo do rio que bloqueia fora de ponte

const CELL = 20, GRID = {};
export const COLLIDERS = [];
export const BRIDGES = [];     // preenchido por cidade.js
export const OCLUSORES = [];   // malhas que bloqueiam a câmera (raycast); o terreno é testado por altura
const PISOS = [];              // retângulos com chão próprio (ex.: piso da casa) {x0,x1,z0,z1,y}

const gkey = (i, j) => i * 10007 + j;
function addCollider(c) {
  COLLIDERS.push(c);
  const i0 = Math.floor(c.x0 / CELL), i1 = Math.floor(c.x1 / CELL), j0 = Math.floor(c.z0 / CELL), j1 = Math.floor(c.z1 / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = gkey(i, j); (GRID[k] || (GRID[k] = [])).push(c); }
}
export function addOBB(cx, cz, hx, hz, ang, tag) {
  const c = Math.cos(ang), s = Math.sin(ang), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
  addCollider({ t: 'o', cx, cz, hx, hz, c, s, x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, tag });
}
export function addCirc(cx, cz, R, tag) { addCollider({ t: 'c', cx, cz, R, x0: cx - R, x1: cx + R, z0: cz - R, z1: cz + R, tag }); }
export function addPoly(poly, tag) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  poly.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
  addCollider({ t: 'p', poly, x0, x1, z0, z1, tag });
}
export function addPiso(x0, x1, z0, z1, y) { PISOS.push({ x0, x1, z0, z1, y }); }

function hitCollider(c, x, z, r) {
  if (c.t === 'o') {
    const dx = x - c.cx, dz = z - c.cz, u = dx * c.c + dz * c.s, v = -dx * c.s + dz * c.c;
    const qx = clamp(u, -c.hx, c.hx), qz = clamp(v, -c.hz, c.hz), ddx = u - qx, ddz = v - qz;
    return ddx * ddx + ddz * ddz < r * r;
  }
  if (c.t === 'c') { const a = x - c.cx, b = z - c.cz, R = c.R + r; return a * a + b * b < R * R; }
  if (pointInPoly(x, z, c.poly)) return true;
  return polyDist(x, z, c.poly) < r;
}
export function solidHit(x, z, r) {
  const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const L = GRID[gkey(i, j)]; if (!L) continue;
    for (let n = 0; n < L.length; n++) {
      const c = L[n];
      if (x + r < c.x0 || x - r > c.x1 || z + r < c.z0 || z - r > c.z1) continue;
      if (hitCollider(c, x, z, r)) return c;
    }
  }
  return null;
}
// Linha de visada no chão entre dois pontos: falso se uma parede (colisor retangular ou polígono) estiver no meio.
// Colisores redondos (pessoas, colunas, jarros) não contam: dá para falar entre colunas. As pontas (0,35 u) ficam de fora,
// porque o alvo pode estar encostado no próprio objeto.
export function linhaLivre(x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .3);
  for (let i = 1; i < n; i++) {
    const t = i / n; if (t * d < .35 || (1 - t) * d < .35) continue;
    const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, L = GRID[gkey(Math.floor(x / CELL), Math.floor(z / CELL))];
    if (L) for (const c of L) if (c.t !== 'c' && x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && hitCollider(c, x, z, .02)) return false;
  }
  return true;
}
export function inBridge(x, z) {
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i], dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.s, v = -dx * b.s + dz * b.c;
    if (Math.abs(u) <= b.hl && Math.abs(v) <= b.hw) return b;
  }
  return null;
}
function piso(x, z) {
  for (let i = 0; i < PISOS.length; i++) { const p = PISOS[i]; if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p; }
  return null;
}
export function canStand(x, z) {
  if (x < WALK_LIM.x0 || x > WALK_LIM.x1 || z < WALK_LIM.z0 || z > WALK_LIM.z1) return false;
  if (LIC) { const a = (x - LIC.x) / LIC.rx, b = (z - LIC.z) / LIC.rz; if (a * a + b * b < 1.0) return false; }
  if (!piso(x, z) && slopeAt(x, z) > MOV.INCLINACAO_MAX) return false;
  if (riverDist(x, z) < RIVER_BLOCK && !inBridge(x, z)) return false;
  if (emFosso(x, z)) return false;                  // fosso seco do Dípilo (D-050); só se cruza pelas passagens de terra
  if (solidHit(x, z, MOV.RAIO)) return false;
  return true;
}
export function groundY(x, z) {
  const p = piso(x, z); if (p) return p.y;
  const b = inBridge(x, z);
  return b ? b.deckY : Hg(x, z);
}
export function tryMove(p, mx, mz) {
  const nx = p.x + mx, nz = p.z + mz;
  if (canStand(nx, nz)) { p.x = nx; p.z = nz; return true; }
  const ml = Math.hypot(mx, mz);
  // deslizar por um eixo só vale se esse eixo tem componente real (senão "anda" 1e-17 e fica preso de frente)
  if (Math.abs(mx) > 0.2 * ml && canStand(nx, p.z)) { p.x = nx; return true; }
  if (Math.abs(mz) > 0.2 * ml && canStand(p.x, nz)) { p.z = nz; return true; }
  // preso de frente numa quina: desvia ±20°, ±40° e ±63° (parede reta continua parando); meio e fim do passo livres
  const ds = [0.35, -0.35, 0.7, -0.7, 1.1, -1.1];
  for (let i = 0; i < ds.length; i++) {
    const c = Math.cos(ds[i]), sn = Math.sin(ds[i]), rx = (mx * c - mz * sn) * 0.9, rz = (mx * sn + mz * c) * 0.9;
    if (canStand(p.x + rx * 0.5, p.z + rz * 0.5) && canStand(p.x + rx, p.z + rz)) { p.x += rx; p.z += rz; return true; }
  }
  // NIK-013: de frente contra um obstáculo redondo (bacia, jarro, pessoa) desliza pela tangente, sem atravessar.
  // Andar pela tangente nunca entra no círculo; paredes retas continuam parando.
  const c = solidHit(nx, nz, MOV.RAIO);
  if (c && c.t === 'c') {
    const rx = p.x - c.cx, rz = p.z - c.cz, rl = Math.hypot(rx, rz) || 1;
    let tx = -rz / rl, tz = rx / rl;
    if (tx * mx + tz * mz < 0) { tx = -tx; tz = -tz; }
    const sx = tx * ml * 0.8, sz = tz * ml * 0.8;
    if (canStand(p.x + sx, p.z + sz)) { p.x += sx; p.z += sz; return true; }
  }
  return false;
}
