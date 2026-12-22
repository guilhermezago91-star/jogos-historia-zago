// Areópago (D-129, etapa 1: só o relevo): desenho do que areopago-relevo.js calcula. Uma malha fina cobre a colina e a trilha (o terreno da
// cidade, de 2 em 2 u, desce por baixo dela); por cima, rochas, degraus naturais, oliveiras e mato. Nikos pisa em Hg, a altura desta malha.
// Rochas: forma de gray_rock1 e highland2; plantas: as mesmas das outras colinas. Tudo do 0 A.D. (Wildfire Games, CC BY-SA 3.0).
// Bancos, pedras, altar e pessoas (etapa 2) ficam em areopago-tribunal.js.
import { D, Hg, slopeAt } from './planta.js';
import { C, TRILHA, TOPO, MEIA, noPe, doPatamar, daRua, ladoRua, naTrilha, blocos, quebra } from './areopago-relevo.js';
import { ruido } from './musas-relevo.js';
import { hash2, smooth, segNearest } from '../util.js';
import { groundColor } from './cidade.js';
import { texturaLajedo } from './acropole-chao.js';
import { addCirc } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';
import { construirTribunal } from './areopago-tribunal.js';

export const AREOPAGO = { ok: false, rochas: 0, plantas: {} };
const PASSO = .42, FOLGA = 1;
const mistura = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const distVia = (pts, x, z) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segNearest(x, z, ...pts[i - 1], ...pts[i]).d); return d; };
let via, eixo;   // Via Panatenaica (a malha para antes dela) e a trilha inteira da Planta C
// quanto a malha cobre: > 0 dentro (a colina mais uma folga, e a faixa da trilha até a Via Panatenaica)
const cobre = (x, z) => Math.min(Math.max(Math.min(noPe(x, z) + FOLGA, daRua(x, z) * ladoRua(x, z) - 1.7), x < 2 ? MEIA + 1.6 - distVia(eixo, x, z) : -1), distVia(via, x, z) - 2.4);

// rocha rachada onde aspero = 1, terra onde é 0; a beirada fica transparente e se funde ao chão da cidade
export function material(lajedo, rocha) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: !rocha, polygonOffset: !rocha, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = s => {
    s.uniforms.lajedo = lajedo;
    s.vertexShader = 'attribute vec2 aspero; varying vec2 vAsp; varying vec3 vPos, vLado;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAsp = ${rocha ? 'vec2(1.)' : 'aspero'}; mat4 m4 = modelMatrix;
      #ifdef USE_INSTANCING
        m4 = m4 * instanceMatrix;
      #endif
      vPos = (m4 * vec4(position, 1.)).xyz; vLado = mat3(m4) * normal;`);
    s.fragmentShader = 'uniform sampler2D lajedo; varying vec2 vAsp; varying vec3 vPos, vLado;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pl = pow(abs(normalize(vLado)), vec3(4.)); pl /= pl.x + pl.y + pl.z;
      #define LJ(e) (texture2D(lajedo, vPos.zy * e).r * pl.x + texture2D(lajedo, vPos.xz * e + .31).r * pl.y + texture2D(lajedo, vPos.xy * e).r * pl.z - .5)
      float g1 = LJ(.10), g2 = LJ(.27), g3 = LJ(.85);
      float b = smoothstep(.32, .62, vAsp.x + (g1 + g2) * .5);
      vec3 pedra = ${rocha ? 'diffuseColor.rgb' : 'mix(vec3(.74, .70, .61), diffuseColor.rgb, .35)'} * (1. + g1 * .9 + g2 * .75 + g3 * .35);
      vec3 terra = diffuseColor.rgb * (1. + g3 * .28 + g2 * .12 + g1 * .08);
      diffuseColor.rgb = mix(terra, pedra, b);
      diffuseColor.a = vAsp.y;`);
  };
  return mat;
}

function* malha(scene, lajedo) {
  const X0 = C.x - C.rx - 3, X1 = 2, Z0 = C.z - C.rz - 3, Z1 = C.z + C.rz + 3, NX = Math.ceil((X1 - X0) / PASSO), NZ = Math.ceil((Z1 - Z0) / PASSO);
  const on = new Int32Array((NX + 1) * (NZ + 1)).fill(-1), pos = [], cor = [], asp = [], nor = [], idx = [];
  for (let j = 0; j <= NZ; j++, yield) for (let i = 0; i <= NX; i++) {   // yield: uma fatia por linha (D-149)
    const x = X0 + i * PASSO, z = Z0 + j * PASSO, c = cobre(x, z); if (c < 0) continue;
    const h = Hg(x, z), e = .3, gx = (Hg(x - e, z) - Hg(x + e, z)) / (2 * e), gz = (Hg(x, z - e) - Hg(x, z + e)) / (2 * e), inc = Math.hypot(gx, gz), n = new THREE.Vector3(gx, 1, gz).normalize();
    const t = distVia(eixo, x, z), dp = doPatamar(x, z), q = blocos(x, z), k = Math.max(quebra(x, z), smooth(.45, 1, inc) * smooth(MEIA, MEIA + .7, t) * smooth(.2, 2, noPe(x, z)) * (dp > 0 ? 1 : 0)), naColina = dp > 0 ? t : 9;
    // terra clara com mato seco nas beiradas; trilha, patamar e rua do teatro de terra batida; rocha no resto
    const mato = smooth(.48, .7, ruido(x + 11, z - 5, 5) * .7 + ruido(x, z, 2.1) * .3) * (1 - smooth(3, 9, noPe(x, z)) * .6);
    let co = mistura([.70, .61, .44], [.55, .54, .31], mato * .8);
    const batida = Math.max(1 - smooth(MEIA - .15, MEIA + .7, naColina + (ruido(x, z, 1.3) - .5) * .8), 1 - smooth(-.3, 1, dp + (ruido(x, z, 1.8) - .5) * 1.8));
    co = mistura(co, mistura([.70, .59, .40], [.85, .75, .55], ruido(x, z, 2.7) * .6 + ruido(x, z, .9) * .4), batida);
    const rocha = Math.max(smooth(.25, .9, k * (.35 + inc * .45 + q.tom * .35 + (ruido(x + 60, z, 6) - .5) * .9)), (dp < 1.5 ? .8 * smooth(.56, .74, ruido(x - 30, z + 9, 2.6) * .75 + .5 * smooth(2.4, .2, Math.min(6 - Math.abs(x - C.x), 4 - Math.abs(z - C.z)))) * smooth(MEIA, MEIA + 1.2, t) : 0), k * smooth(.5, .9, inc) * (1 - batida));
    co = mistura(co, mistura([.50, .475, .42], [.80, .755, .65], q.tom * .75 + ruido(x, z, 1.1) * .25), rocha);
    co = co.map(v => v * (1 - .62 * q.fenda * k * rocha));   // fundo das fendas mais escuro
    co = mistura(groundColor(x, z, h), co, smooth(0, 1.6, c));
    on[j * (NX + 1) + i] = pos.length / 3; pos.push(x, h + .015, z); nor.push(n.x, n.y, n.z); cor.push(...co); asp.push(rocha, smooth(0, 1.5, c));
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = on[j * (NX + 1) + i], b = on[j * (NX + 1) + i + 1], c = on[(j + 1) * (NX + 1) + i], d = on[(j + 1) * (NX + 1) + i + 1];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b); if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, v, t] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['aspero', asp, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, t));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material(lajedo)); m.name = 'Areópago: encosta, trilha e patamar'; scene.add(m);
  // o terreno de 2 em 2 u desce só onde a malha fina cobre com sobra
  const p = scene.getObjectByName('terreno').geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { if (i % 301 === 0) yield; const x = p.getX(i), z = p.getZ(i); if (x < X0 || x > X1 || z < Z0 || z > Z1) continue; const c = cobre(x, z); if (c < .5) continue;
    let y = p.getY(i); for (const r of [.7, 1.4, 2]) for (let a = 0; a < 8; a++) y = Math.min(y, Hg(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r)); p.setY(i, p.getY(i) + (y - p.getY(i)) * smooth(.5, 1.4, c) - .12 * smooth(.5, 1.4, c) - 1.2 * smooth(2, 4.5, c)); }   // abaixo do ponto mais baixo em volta: nada fura a malha nova
  p.needsUpdate = true;
  return idx.length / 3;
}

// Rochas soltas: [x, z, escala, giro, qual, topo]. As da beirada, do lado contrário à trilha, chegam a y = 10; as outras ficam meio enterradas.
// oliveiras na encosta baixa e média, fora da vista do patamar para a Acrópole (leste) e da chegada
const OLIVAS = [[-18.5, -4.5], [-15, 7.6], [-5, 12.2], [6.5, 11], [-9, -11.4], [1.5, -12.4], [-20.3, 3], [13.5, 3.5]];
function lugares() {
  const L = [], longe = (x, z, r) => L.every(q => Math.hypot(q[0] - x, q[1] - z) > r + q[2] * 1.1);
  for (const [dx, dz, s, g, qual, topo] of [[-8.4, 1.2, 1.05, .4, 0, 9.7], [-8.2, 4.7, 1.25, 2.2, 1, TOPO], [-5.0, 6.5, 1.2, 1.1, 0, 9.8], [-1.6, 6.4, .9, 3.5, 0, 9.3], [-8.6, -1.9, .85, 5.1, 0, 9.0]]) L.push([C.x + dx, C.z + dz, s, g, qual, topo]);
  for (let n = 0; n < 900 && L.length < 62; n++) {
    const x = C.x + (hash2(n, 3) * 2 - 1) * C.rx, z = C.z + (hash2(5, n) * 2 - 1) * C.rz, s = .28 + hash2(n, 7) ** 2 * .75;
    if (noPe(x, z) < 1.5 + s || doPatamar(x, z) < 1 + s * 1.7 || naTrilha(x, z).d < MEIA + .5 + s * 1.9 || daRua(x, z) < 2.4 + s * 1.9 || !longe(x, z, s * 1.2) || OLIVAS.some(([a, b]) => Math.hypot(C.x + a - x, C.z + b - z) < .8 + s * 1.5)) continue;
    if (ruido(x + 60, z, 6) < .38 && s > .4) continue;
    L.push([x, z, s, hash2(n, 11) * 6.28, n % 2, null]);
  }
  return L;
}
function rochas(scene, lajedo, L) {
  L.forEach(([x, z, s]) => { if (s > .5) addCirc(x, z, s * 1.35, 'areopago-rocha'); });
  return carregarGLBLocal('modelos/0ad/geology-rocks.glb').then(gl => {
    const mat = material(lajedo, true), o = new THREE.Object3D(), c = new THREE.Color();
    ['rocha-a', 'rocha-c'].forEach((nome, qual) => {
      let g = gl.scene.getObjectByName(nome).geometry; g = g.index ? g.toNonIndexed() : g.clone(); if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      g.computeBoundingBox(); const alt = g.boundingBox.max.y, v = L.filter(q => q[4] === qual), im = new THREE.InstancedMesh(g, mat, v.length);
      v.forEach(([x, z, s, giro, , topo], i) => {
        // as da beirada descem até enterrar a base no lado mais baixo da encosta
        let pe = 99; for (let a = 0; topo && a < 12; a++) pe = Math.min(pe, Hg(x + Math.cos(a * .5236) * s * 1.7, z + Math.sin(a * .5236) * s * 1.7));
        const e = topo ? Math.max(s * .95, (topo - pe + .25) / alt) : s * .7, tom = .9 + hash2(x, z) * .2;
        o.position.set(x, topo ? topo - alt * e : Hg(x, z) - alt * e * .42, z); o.rotation.set(0, giro, 0); o.scale.set(s, e, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(.70 * tom, .655 * tom, .56 * tom));
      });
      im.name = 'Areópago: rochas ' + nome; im.castShadow = true; im.frustumCulled = false; scene.add(im);
    });
  }).catch(e => console.warn('Rochas do Areópago não carregadas:', e && e.message));
}

// degraus naturais: lajes baixas atravessadas no trecho mais íngreme. Só desenho: Nikos anda na rampa, e cada laje passa dela poucos centímetros
function degraus(scene, lajedo) {
  const g0 = new THREE.BoxGeometry(1, 1, 1, 5, 1, 2), p = g0.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (hash2(Math.round(x * 10), Math.round(z * 10)) - .5); p.setXYZ(i, x * (1 + k * .06), y, z + k * .14); }
  const g = g0.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  const L = []; let resto = 0;
  for (let i = 1; i < TRILHA.length; i++) { const a = TRILHA[i - 1], b = TRILHA[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; resto < d; resto += .86) { const x = a[0] + (b[0] - a[0]) * resto / d, z = a[1] + (b[1] - a[1]) * resto / d, y = Hg(x, z); if (x < C.x + 14.5 && y > 2.3 && y < 7.95) L.push([x, z, Math.atan2(b[0] - a[0], b[1] - a[1])]); } resto -= d; }
  const im = new THREE.InstancedMesh(g, material(lajedo, true), L.length), o = new THREE.Object3D(), c = new THREE.Color();
  L.forEach(([x, z, ang], i) => {
    const desvio = (hash2(i, 2) - .5) * .25, tom = .92 + hash2(i, 6) * .16;
    o.position.set(x + Math.cos(ang) * desvio, Hg(x, z) - .18, z - Math.sin(ang) * desvio); o.rotation.set(0, ang + (hash2(i, 3) - .5) * .22, 0); o.scale.set(1.7 + hash2(i, 4) * .5, .4, .56 + hash2(4, i) * .14); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(.74 * tom, .68 * tom, .57 * tom));
  });
  im.name = 'Areópago: degraus naturais'; im.frustumCulled = false; scene.add(im); return L.length;
}

function verde(scene, pedras) {
  const mato = [], capim = [], oliva = [], livre = (x, z, t, r) => noPe(x, z) > .8 && doPatamar(x, z) > 1 && naTrilha(x, z).d > t && daRua(x, z) > 1.9 + r && pedras.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] * 1.2 + r);
  for (let n = 0; n < 900 && mato.length < 46; n++) { const x = C.x + (hash2(n, 21) * 2 - 1) * C.rx, z = C.z + (hash2(22, n) * 2 - 1) * C.rz; if (livre(x, z, 1.9, .5) && ruido(x + 11, z - 5, 5) > .42) mato.push([x, z, .5 + hash2(n, 5) * .65, hash2(5, n) * 6.28, Hg(x, z) - .07]); }
  for (let n = 0; n < 1500 && capim.length < 120; n++) { const x = C.x + (hash2(n, 31) * 2 - 1) * C.rx, z = C.z + (hash2(32, n) * 2 - 1) * C.rz; if (livre(x, z, 1.35, .1) && ruido(x, z, 3) > .4) capim.push([x, z, .5 + hash2(n, 6) * .6, hash2(6, n) * 6.28, Hg(x, z) - .05]); }
  for (const [x, z] of OLIVAS.map(([dx, dz]) => [C.x + dx, C.z + dz])) oliva.push([x, z, .8 + hash2(x, z) * .4, hash2(z, x) * 6.28, Hg(x, z) - .18]);
  oliva.forEach(([x, z]) => addCirc(x, z, .4, 'areopago-oliveira'));
  const base = 'modelos/0ad/';
  const prontas = [['flora-bushes-medit-scrub-01', mato, .95, 0x5f7a3f], ['flora-bushes-medit-scrub-01', capim, .5, 0x8a7d35], ['flora-trees-olive', oliva, 3.2, 0x3c4a2a]].map(([arq, pts, alt, claro]) => carregarGLBLocal(base + arq + '.glb').then(g => plantar(scene, g, pts, alt, claro)).catch(e => console.warn('Planta do Areópago não carregada:', e && e.message)));
  AREOPAGO.plantas = { mato: mato.length, capim: capim.length, oliveiras: oliva.length };
  return prontas;
}

export function* construirAreopago(scene) {
  via = D.roads.find(r => r.id === 'panatenaica').points; eixo = D.roads.find(r => r.id === 'areopago').points;
  eixo = [[8, 55], ...TRILHA.map(p => p.slice(0, 2))];
  const lajedo = { value: texturaLajedo() }, L = lugares();
  yield; AREOPAGO.triangulos = yield* malha(scene, lajedo); yield; AREOPAGO.degraus = degraus(scene, lajedo); AREOPAGO.rochas = L.length;
  AREOPAGO.pronto = Promise.all([rochas(scene, lajedo, L), ...verde(scene, L)]); AREOPAGO.ok = true; yield;
  construirTribunal(scene, material(lajedo, true));
}
