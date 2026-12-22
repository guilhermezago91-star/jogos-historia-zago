// Chão do alto da Acrópole (D-112): rocha calcária irregular, com rachas, e caminhos de terra batida.
// Só aparência: é uma malha fina por cima do terreno. Onde se pisa (Hg), a inclinação e a colisão não mudam.
// O relevo de verdade tem no máximo 6 cm; o que faz a rocha parecer áspera é a luz (normais exageradas) e o desenho das rachas.
// Os dois caminhos da Planta C no platô saem daqui; antes eram fitas de uma cor só em cidade.js ("faixas amarelas").
import { D as PLANTA, LOC, FP, Hg } from './planta.js';
import { hash2, segNearest, smooth } from '../util.js';
import { CAMINHO_LESTE, RAMAL_OESTE } from './partenon-aberto.js';
import { PARTENON_NOVO } from '../config.js';

export const CAMINHOS_PLATO = ['acropole_topo', 'acesso_oliveira'];   // ids em roads, na Planta C
const PASSO = .8, BORDA = .815, RELEVO = .06;
const mistura = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);

function ruido(x, z, esc) {
  const u = x / esc, v = z / esc, i = Math.floor(u), j = Math.floor(v), f = smooth(0, 1, u - i), g = smooth(0, 1, v - j);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
}
const crista = (x, z, e) => 1 - Math.abs(2 * ruido(x, z, e) - 1);
// altura da rocha, de 0 a 1: lombadas largas na direção leste-oeste (as camadas do calcário) e quebras menores
const rocha = (x, z) => { const a = x * .94 + z * .34, b = z * .94 - x * .34; return .50 * crista(a * .6 + 31, b * 1.25 + 7, 4.6) + .32 * crista(a + 5, b * 1.2 - 9, 2.1) + .18 * ruido(x, z, 1.1); };

// lajedo rachado, repetível: placas irregulares (Voronoi com volta nas bordas) iluminadas de lado; em cinza, só clareia e escurece
// D-149: a mesma imagem serve à Acrópole, ao Areópago e à Colina das Musas; é feita uma vez, com as grades de ruído calculadas antes do desenho.
let lajedoPronto = null;
export function texturaLajedo() {
  if (lajedoPronto) return lajedoPronto;
  const N = 384, G = 6, h = new Float32Array(N * N), m = (a, n) => ((a % n) + n) % n;
  const grades = {};
  for (const n of [5, 7, 13, 23, 31, 80]) {
    const q = new Float64Array(n * n), i0 = new Int32Array(N), i1 = new Int32Array(N), s = new Float64Array(N);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) q[b * n + a] = hash2(a + n * 3, b);
    for (let p = 0; p < N; p++) { const w = p / N * n, i = Math.floor(w); i0[p] = m(i, n); i1[p] = m(i + 1, n); s[p] = smooth(0, 1, w - i); }
    grades[n] = { q, i0, i1, s, n };
  }
  const { 5: g5, 7: g7, 13: g13, 23: g23, 31: g31, 80: g80 } = grades;
  const val = (x, y, { q, i0, i1, s, n }) => { const f = s[x], g = s[y], a = i0[x], b = i1[x], c = i0[y] * n, d = i1[y] * n; return (q[c + a] * (1 - f) + q[c + b] * f) * (1 - g) + (q[d + a] * (1 - f) + q[d + b] * f) * g; };
  const desvX = new Float64Array(G * G), desvY = new Float64Array(G * G), porPlaca = [];
  for (let cj = 0; cj < G; cj++) for (let ci = 0; ci < G; ci++) {
    desvX[cj * G + ci] = .7 * hash2(ci + 11, cj + 3); desvY[cj * G + ci] = .7 * hash2(ci + 5, cj + 17);
    const id = ci * 7 + cj * 13; porPlaca[id] = [hash2(id, 2) * .5, hash2(id, 5) - .5, hash2(id, 9) - .5];
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, X = (u + (val(x, y, g7) - .5) * .20 + (val(x, y, g23) - .5) * .05) * G, Y = (v + (val(y, x, g7) - .5) * .20 + (val(y, x, g23) - .5) * .05) * G, I = Math.floor(X), J = Math.floor(Y);
    let d1 = 9, d2 = 9, id = 0, rx = 0, ry = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const ci = m(I + a, G), cj = m(J + b, G), px = I + a + .15 + desvX[cj * G + ci], py = J + b + .15 + desvY[cj * G + ci], d = Math.hypot(X - px, (Y - py) * 1.9);
      if (d < d1) { d2 = d1; d1 = d; id = ci * 7 + cj * 13; rx = X - px; ry = Y - py; } else if (d < d2) d2 = d;
    }
    const pl = porPlaca[id], placa = pl[0] + rx * pl[1] * .9 + ry * pl[2] * .9;   // cada placa tem altura e inclinação próprias
    h[y * N + x] = placa + val(x, y, g13) * .22 + val(x, y, g31) * .20 + val(x, y, g80) * .14 - (1 - smooth(0, .09 + .10 * val(x, y, g5), d2 - d1)) * .34 * smooth(.42, .72, val(y, x, g5));   // a racha some em alguns trechos
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), H = (x, y) => h[m(y, N) * N + m(x, N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const luz = (H(x + 1, y + 1) - H(x - 1, y - 1)) * 150, fundo = Math.min(0, H(x, y) + .02) * 120, k = Math.max(30, Math.min(186, 132 + luz + fundo + (H(x, y) - .3) * 26)), i = (y * N + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (lajedoPronto = t);
}
function material() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), lajedo = { value: texturaLajedo() };
  mat.onBeforeCompile = s => {   // dois tamanhos do mesmo desenho, girados, para a repetição não aparecer; aspero = 1 na rocha e 0 na terra
    s.uniforms.lajedo = lajedo;
    s.vertexShader = 'attribute float aspero, tom; varying float vAsp, vTom; varying vec2 vPos;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAsp = aspero; vTom = tom; vPos = position.xz;');
    s.fragmentShader = 'uniform sampler2D lajedo; varying float vAsp, vTom; varying vec2 vPos;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float g1 = texture2D(lajedo, vPos * .085).r - .5, g2 = texture2D(lajedo, mat2(.8, .6, -.6, .8) * vPos * .23 + .37).r - .5, g3 = texture2D(lajedo, vPos * .9).r - .5;
      float borda = smoothstep(.25, .75, vAsp + g1 * .8);                                   // a terra entra pelas rachas, sem linha reta
      vec3 terra = vec3(.545, .45, .335) * (1. + g3 * .30 + (vTom - .5) * .22);
      vec3 pedra = diffuseColor.rgb * (1. + g1 * 1.0 + g2 * .65 + g3 * .22);
      pedra = mix(pedra, terra * .80, smoothstep(.10, .34, -g1) * .55);                     // terra no fundo das rachas
      diffuseColor.rgb = mix(terra, pedra, borda);`);
  };
  return mat;
}

export function construirChaoAcropole(scene) {
  const h = PLANTA.terrain_hills.find(q => q.id === 'acropole'), k = (x, z) => Math.cbrt(Math.abs((x - h.x) / h.rx) ** 3 + Math.abs((z - h.z) / h.rz) ** 3);
  const vias = PLANTA.roads.filter(r => CAMINHOS_PLATO.includes(r.id)).map(r => [r.points, r.width / 2 + .25]);
  if (PARTENON_NOVO) vias.push([CAMINHO_LESTE, 1.3], [RAMAL_OESTE, 1.3], [[[99.5, 86.5], [99.5, 89.5]], 2.2]);       // terra batida também embaixo das pedras que levam à porta leste (D-110)
  const daVia = (x, z) => { let m = 1e9; for (const [p, meia] of vias) for (let i = 1; i < p.length; i++) m = Math.min(m, segNearest(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]).d - meia); return m; };
  const predios = ['parthenon', 'erechtheion', 'propylaea'].map(id => [LOC[id].x, LOC[id].z + (FP[id].dz || 0), FP[id].width / 2, FP[id].depth / 2]);
  const doPredio = (x, z) => Math.min(...predios.map(([px, pz, w, d]) => Math.max(Math.abs(x - px) - w, Math.abs(z - pz) - d)));   // < 0: embaixo do prédio

  // pontos: grade de 0,8 u tremida; y, aspereza, cor e normal (a inclinação é calculada com o relevo exagerado)
  const X0 = h.x - h.rx * BORDA, Z0 = h.z - h.rz * BORDA, NX = Math.ceil(2 * h.rx * BORDA / PASSO), NZ = Math.ceil(2 * h.rz * BORDA / PASSO);
  const pos = [], nor = [], cor = [], asp = [], tom = [], idx = [], onde = new Int32Array((NX + 1) * (NZ + 1)).fill(-1);
  const aspereza = (x, z) => smooth(-.35, 1.3, daVia(x, z) + (ruido(x, z, 2.3) - .5) * 1.3), alto = (x, z) => rocha(x, z) * aspereza(x, z);
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + (i + (hash2(i, j) - .5) * .6) * PASSO, z = Z0 + (j + (hash2(j + 50, i) - .5) * .6) * PASSO;
    if (k(x, z) > BORDA || doPredio(x, z) < -1.2 || Hg(x, z) < h.height - .6 || x < LOC.propylaea.x - 6) continue;
    const a = aspereza(x, z), r = rocha(x, z), e = .45, f = 1.5;
    const n = new THREE.Vector3((alto(x - e, z) - alto(x + e, z)) * f / (2 * e) * .34, 1, (alto(x, z - e) - alto(x, z + e)) * f / (2 * e) * .34).normalize();
    const c = mistura(mistura([.49, .47, .435], [.63, .605, .555], smooth(.22, .75, r)), [.58, .49, .40], smooth(.5, .85, ruido(x + 90, z, 8)) * .55);   // cinza no fundo, claro no alto, manchas avermelhadas
    onde[j * (NX + 1) + i] = pos.length / 3;
    pos.push(x, Math.max(Hg(x, z), h.height - .6) + .012 + RELEVO * r * a * smooth(0, 1, doPredio(x, z)), z); nor.push(n.x, n.y, n.z); cor.push(...c); asp.push(a); tom.push(ruido(x, z, 3.2));
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = onde[j * (NX + 1) + i], b = onde[j * (NX + 1) + i + 1], c = onde[(j + 1) * (NX + 1) + i], d = onde[(j + 1) * (NX + 1) + i + 1];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b); if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, v, t] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['aspero', asp, 1], ['tom', tom, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, t));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material()); m.name = 'Acrópole: rocha e caminhos'; scene.add(m);
  return m;
}
