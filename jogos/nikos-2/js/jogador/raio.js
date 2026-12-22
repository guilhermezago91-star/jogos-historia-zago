// Raio da câmera contra as malhas que tapam a visão (D-149): mesmo resultado do Raycaster da r128, só que rápido.
// Cada malha grande ganha uma árvore de caixas (uma vez por geometria); sem árvore pronta, vale o Raycaster comum.
import { OCLUSORES } from '../mundo/colisao.js';

const MINIMO = 300, FOLHA = 8;       // malhas com menos triângulos que isto não precisam de árvore
const ARVORES = new WeakMap();
const _inv = new THREE.Matrix4(), _r = new THREE.Ray(), _e = new THREE.Sphere(), _p = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _lista = [];
const pilha = new Int32Array(128);

function serve(m) {
  const g = m.geometry;
  return m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.material && !Array.isArray(m.material) && g && g.isBufferGeometry &&
    g.attributes.position && !g.attributes.position.isInterleavedBufferAttribute && !g.attributes.position.normalized &&
    !(g.morphAttributes.position && m.morphTargetInfluences) && g.drawRange.start === 0 && g.drawRange.count === Infinity;
}
const quantos = g => Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3);

function plantar(g) {
  const pos = g.attributes.position, idx = g.index, n = quantos(g), P = pos.array, I = idx && idx.array;
  const cx = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ordem = new Uint32Array(n);
  for (let t = 0; t < n; t++) {
    ordem[t] = t;
    const a = 3 * (I ? I[3 * t] : 3 * t), b = 3 * (I ? I[3 * t + 1] : 3 * t + 1), c = 3 * (I ? I[3 * t + 2] : 3 * t + 2);
    for (let k = 0; k < 3; k++) {
      const l = Math.min(P[a + k], P[b + k], P[c + k]), h = Math.max(P[a + k], P[b + k], P[c + k]);
      lo[3 * t + k] = l; hi[3 * t + k] = h; cx[3 * t + k] = (l + h) / 2;
    }
  }
  const caixas = [], nos = []; // nó: [início, quantos, filho da direita]; o da esquerda é sempre o seguinte
  const no = (ini, fim) => {
    const id = nos.length / 3; nos.push(ini, fim - ini, 0);
    const m = [Infinity, Infinity, Infinity], M = [-Infinity, -Infinity, -Infinity], q = [Infinity, Infinity, Infinity], Q = [-Infinity, -Infinity, -Infinity];
    for (let i = ini; i < fim; i++) for (let k = 0, o = 3 * ordem[i]; k < 3; k++) {
      if (lo[o + k] < m[k]) m[k] = lo[o + k]; if (hi[o + k] > M[k]) M[k] = hi[o + k];
      if (cx[o + k] < q[k]) q[k] = cx[o + k]; if (cx[o + k] > Q[k]) Q[k] = cx[o + k];
    }
    caixas.push(...m, ...M);
    if (fim - ini <= FOLHA) return id;
    let e = 0; if (Q[1] - q[1] > Q[0] - q[0]) e = 1; if (Q[2] - q[2] > Q[e] - q[e]) e = 2;
    const corte = (q[e] + Q[e]) / 2; let i = ini, j = fim - 1;
    while (i <= j) { if (cx[3 * ordem[i] + e] < corte) i++; else { const t = ordem[i]; ordem[i] = ordem[j]; ordem[j] = t; j--; } }
    if (i === ini || i === fim) i = (ini + fim) >> 1;
    nos[3 * id + 1] = 0; no(ini, i); nos[3 * id + 2] = no(i, fim);
    return id;
  };
  no(0, n);
  const A = { pos, idx, versao: pos.version, caixas: new Float32Array(caixas), nos: new Int32Array(nos), ordem };
  ARVORES.set(g, A); return A;
}

// prepara as árvores aos poucos, para nenhuma nascer no meio do passeio
export function* prepararRaios() {
  for (const m of [...OCLUSORES]) if (serve(m) && quantos(m.geometry) >= MINIMO && !ARVORES.has(m.geometry)) { plantar(m.geometry); yield; }
}

function naArvore(A, m, ray, melhor) {
  const g = m.geometry, M = m.matrixWorld;
  if (g.boundingSphere === null) g.computeBoundingSphere();
  _e.copy(g.boundingSphere).applyMatrix4(M);
  if (!ray.ray.intersectsSphere(_e)) return melhor;
  _inv.copy(M).invert(); _r.copy(ray.ray).applyMatrix4(_inv);
  const o = _r.origin, d = _r.direction, el = M.elements;
  const escala = Math.hypot(el[0] * d.x + el[4] * d.y + el[8] * d.z, el[1] * d.x + el[5] * d.y + el[9] * d.z, el[2] * d.x + el[6] * d.y + el[10] * d.z);
  const ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z, C = A.caixas, N = A.nos, P = A.pos.array, I = A.idx && A.idx.array;
  const verso = m.material.side === THREE.BackSide, corta = m.material.side !== THREE.DoubleSide, eps = 1e-4;
  let topo = 0; pilha[topo++] = 0;
  while (topo) {
    const id = pilha[--topo], q = id * 6, lim = melhor / escala + eps;
    // NaN (raio paralelo e encostado na face) não descarta a caixa: as comparações abaixo dão falso
    let a = (C[q] - eps - o.x) * ix, b = (C[q + 3] + eps - o.x) * ix, t0 = 0, t1 = lim, s;
    if (a > b) { s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b;
    a = (C[q + 1] - eps - o.y) * iy; b = (C[q + 4] + eps - o.y) * iy; if (a > b) { s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b;
    a = (C[q + 2] - eps - o.z) * iz; b = (C[q + 5] + eps - o.z) * iz; if (a > b) { s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b;
    if (t0 > t1) continue;
    const n = N[3 * id + 1];
    if (!n) { pilha[topo++] = N[3 * id + 2]; pilha[topo++] = id + 1; continue; }
    for (let i = N[3 * id], f = i + n; i < f; i++) {
      const t = 3 * A.ordem[i];
      _a.fromArray(P, 3 * (I ? I[t] : t)); _b.fromArray(P, 3 * (I ? I[t + 1] : t + 1)); _c.fromArray(P, 3 * (I ? I[t + 2] : t + 2));
      if (!(verso ? _r.intersectTriangle(_c, _b, _a, true, _p) : _r.intersectTriangle(_a, _b, _c, corta, _p))) continue;
      const w = _p.applyMatrix4(M).distanceTo(ray.ray.origin);
      if (w >= ray.near && w <= ray.far && w < melhor) melhor = w;
    }
  }
  return melhor;
}

// só as malhas que um raio de até `alcance` saindo de `o` pode tocar (conta feita uma vez para todos os raios da câmera)
export function aoAlcance(malhas, o, alcance) {
  return malhas.filter(m => {
    const g = m.geometry; if (m.isInstancedMesh || !g) return true;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    _e.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
    return !(_e.center.distanceTo(o) > _e.radius + alcance + 0.01);
  });
}

// distância até a primeira malha tocada (Infinity se nenhuma)
export function maisPerto(ray, malhas) {
  let melhor = Infinity;
  for (const m of malhas) {
    if (!m.layers.test(ray.layers)) continue;
    const g = m.geometry, A = g && ARVORES.get(g);
    if (A && A.pos === g.attributes.position && A.versao === A.pos.version && A.idx === g.index && serve(m)) {
      melhor = naArvore(A, m, ray, Math.min(melhor, ray.far + 1e-3));
      if (melhor > ray.far) melhor = Infinity;
    } else {
      _lista.length = 0; m.raycast(ray, _lista);
      for (const h of _lista) if (h.distance < melhor) melhor = h.distance;
    }
  }
  return melhor;
}
