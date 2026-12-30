// Colisões (grade espacial), caminhabilidade, pisos elevados e obstáculos da câmera.
// Lógica de tryMove/canStand idêntica ao map-lab.html (D-017, D-018).
import { clamp, pointInPoly, polyDist } from '../util.js';
import { MOV, PIREU } from '../config.js';
import { marDist, Hg, slopeAt, riverDist, emFosso, LIC } from './planta.js';

const portoAtivo = PIREU === 'completo';
const WALK_LIM = { x0: -294, x1: 294, z0: -244, z1: 244 }; // limite caminhável
export const RIVER_BLOCK = 1.5;                           // distância ao eixo do rio que bloqueia fora de ponte

const CELL = 20, GRID = {};
export const COLLIDERS = [];
export const BRIDGES = [];     // preenchido por cidade.js
export const OCLUSORES = [];   // malhas que bloqueiam a câmera (raycast); o terreno é testado por altura
const PISOS = [];              // retângulos com chão próprio (ex.: piso da casa) {x0,x1,z0,z1,y}
// Casas de dois andares (Interiores 06/12/2026): colisores e pisos podem valer só numa faixa de altura. Y_MOV é a altura dos pés
// de quem está se movendo (tryMove) ou pedindo o chão (groundY com y); sem altura, vale o térreo.
let Y_MOV = null;
const yMov = () => (Y_MOV === null ? -1e9 : Y_MOV);

const gkey = (i, j) => i * 10007 + j;
function addCollider(c) {
  COLLIDERS.push(c);
  const i0 = Math.floor(c.x0 / CELL), i1 = Math.floor(c.x1 / CELL), j0 = Math.floor(c.z0 / CELL), j1 = Math.floor(c.z1 / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = gkey(i, j); (GRID[k] || (GRID[k] = [])).push(c); }
}
export function addOBB(cx, cz, hx, hz, ang, tag, faixa) {
  const c = Math.cos(ang), s = Math.sin(ang), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
  const o = { t: 'o', cx, cz, hx, hz, c, s, x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, tag };
  if (faixa) { o.y0 = faixa[0]; o.y1 = faixa[1]; }   // só barra quem está com os pés entre y0 e y1
  addCollider(o);
}
// Tira os colisores de uma etiqueta (quarteirão experimental 022: o bloco antigo sai só depois que as casas novas carregaram).
export function removerColisores(tag) {
  let n = 0;
  for (let i = COLLIDERS.length - 1; i >= 0; i--) if (COLLIDERS[i].tag === tag) { COLLIDERS.splice(i, 1); n++; }
  for (const k in GRID) GRID[k] = GRID[k].filter(c => c.tag !== tag);
  return n;
}
export function addCirc(cx, cz, R, tag, faixa, raioMaximo = Infinity) {
  const c = { t: 'c', cx, cz, R, raioMaximo, x0: cx - R, x1: cx + R, z0: cz - R, z1: cz + R, tag };
  if (faixa) { c.y0 = faixa[0]; c.y1 = faixa[1]; }
  addCollider(c);
}
export function addPoly(poly, tag) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  poly.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
  addCollider({ t: 'p', poly, x0, x1, z0, z1, tag });
}
export function addPiso(x0, x1, z0, z1, y) { PISOS.push({ x0, x1, z0, z1, y }); }
// Piso girado com altura mínima de uso (Interiores 06/12/2026): só vale para quem já está a partir de min (degrau, sobrado).
// Entre vários pisos válidos no mesmo ponto, vale o mais alto.
export function addPisoOBB(cx, cz, hx, hz, ang, y, min = -1e9) {
  const c = Math.cos(ang), s = Math.sin(ang), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
  PISOS.push({ o: true, cx, cz, hx, hz, c, s, x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, y, min });
}

function hitCollider(c, x, z, r) {
  if (c.t === 'o') {
    const dx = x - c.cx, dz = z - c.cz, u = dx * c.c + dz * c.s, v = -dx * c.s + dz * c.c;
    const qx = clamp(u, -c.hx, c.hx), qz = clamp(v, -c.hz, c.hz), ddx = u - qx, ddz = v - qz;
    return ddx * ddx + ddz * ddz < r * r;
  }
  if (c.t === 'c') { const a = x - c.cx, b = z - c.cz, R = c.R + Math.min(r, c.raioMaximo); return a * a + b * b < R * R; }
  if (c.furos && c.furos.some(f => { const dx = x - f.x, dz = z - f.z, u = dx * f.c - dz * f.s, v = dx * f.s + dz * f.c; return Math.abs(u) <= f.hw && v >= f.z0 && v <= f.z1; })) return false;   // lote aberto à visita (casas-visita.js)
  if (pointInPoly(x, z, c.poly)) return true;
  return polyDist(x, z, c.poly) < r;
}
// Pessoas em movimento não podem deixar uma barreira para trás na grade.
const moveis = [];
export function registrarCorpoMovel(f,R) {
  moveis.push({f,t:'c',R,get cx(){return f.x;},get cz(){return f.z;}});
}
export function solidHit(x, z, r, ignorar = null) {
  if(x < -190 && z > 100) for(const c of moveis) {
    if (c.f !== ignorar && c.f.g.visible && (x-c.cx)**2+(z-c.cz)**2 < (r+c.R)**2) return c;
  }
  const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const L = GRID[gkey(i, j)]; if (!L) continue;
    for (let n = 0; n < L.length; n++) {
      const c = L[n];
      if (ignorar instanceof Set && ignorar.has(c)) continue;
      if (x + r < c.x0 || x - r > c.x1 || z + r < c.z0 || z - r > c.z1) continue;
      if (c.y0 !== undefined) { const y = yMov(); if (y < c.y0 || y > c.y1) continue; }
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
    if (Math.abs(u - v * (b.k || 0)) <= b.hl && Math.abs(v) <= b.hw) return b;   // k: as pontas acompanham a direção do rio (D-166)
  }
  return null;
}
function piso(x, z) {
  let leg = null, alto = null;
  for (let i = 0; i < PISOS.length; i++) {
    const p = PISOS[i]; if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
    if (p.min === undefined) { if (!leg) leg = p; continue; }   // pisos antigos: o primeiro que contém o ponto
    const dx = x - p.cx, dz = z - p.cz; if (Math.abs(dx * p.c + dz * p.s) > p.hx || Math.abs(-dx * p.s + dz * p.c) > p.hz) continue;
    if (yMov() < p.min) continue;
    if (!alto || p.y > alto.y) alto = p;
  }
  return alto && (!leg || alto.y > leg.y) ? alto : leg;
}
export function canStand(x, z, ignorar = null) {
  if (x < WALK_LIM.x0 || x > WALK_LIM.x1 || z < WALK_LIM.z0 || z > WALK_LIM.z1) return false;
  // Impede também um destino direto no mar, para além da barreira da costa.
  if (portoAtivo && x < -205 && z > 135 && marDist(x,z)>.8 && !piso(x,z)) return false;
  if (LIC) { const a = (x - LIC.x) / LIC.rx, b = (z - LIC.z) / LIC.rz; if (a * a + b * b < 1.0) return false; }
  if (!piso(x, z) && slopeAt(x, z) > MOV.INCLINACAO_MAX) return false;
  if (riverDist(x, z) < RIVER_BLOCK && !inBridge(x, z)) return false;
  if (emFosso(x, z)) return false;                  // fosso seco do Dípilo (D-050); só se cruza pelas passagens de terra
  if (solidHit(x, z, MOV.RAIO, ignorar)) return false;
  return true;
}
// canStand para quem está com os pés na altura y (teste de exploração das casas de dois andares)
export function podeFicar(x, z, y) { Y_MOV = y; try { return canStand(x, z); } finally { Y_MOV = null; } }
export function groundY(x, z, y) {
  if (y !== undefined) Y_MOV = y;
  const p = piso(x, z); Y_MOV = null; if (p) return p.y;
  const b = inBridge(x, z);
  return b ? b.deckY : Hg(x, z);
}
export function tryMove(p, mx, mz) {
  Y_MOV = typeof p.y === 'number' ? p.y : null;
  try { return mover(p, mx, mz); } finally { Y_MOV = null; }
}
// NIK-021: quem desce pela borda de uma base alta cai encostado na parede dela, que só barra quem está embaixo, e ficava preso.
// Já encostado, pode se afastar dessa parede (nunca chegar mais perto); quem vem de fora continua barrado.
function longeDaParede(c, x, z) {
  const dx = x - c.cx, dz = z - c.cz;
  return Math.hypot(Math.max(0, Math.abs(dx * c.c + dz * c.s) - c.hx), Math.max(0, Math.abs(-dx * c.s + dz * c.c) - c.hz));
}
function desprender(p, nx, nz) {
  const presas = new Set(); let c;
  while ((c = solidHit(p.x, p.z, MOV.RAIO, presas))) { if (c.t !== 'o' || c.y0 === undefined) return false; presas.add(c); }
  if (!presas.size || !canStand(nx, nz, presas)) return false;
  for (const q of presas) if (longeDaParede(q, nx, nz) < longeDaParede(q, p.x, p.z)) return false;
  p.x = nx; p.z = nz; return true;
}
function mover(p, mx, mz) {
  const nx = p.x + mx, nz = p.z + mz;
  if (canStand(nx, nz)) { p.x = nx; p.z = nz; return true; }
  if (desprender(p, nx, nz)) return true;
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
