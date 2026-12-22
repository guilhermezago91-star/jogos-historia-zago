// Colina das Musas (D-121): desenho do relevo de musas-relevo.js. Uma malha fina cobre o morro e a trilha
// (o terreno da cidade, de 2 em 2 u, desce por baixo dela); calcário à mostra, pedras, mato baixo e poucas oliveiras.
// Nikos pisa em Hg, a mesma altura desta malha. Plantas: 0 A.D. (CC BY-SA 3.0), as mesmas da montanha da Acrópole. Sem modelo novo.
// Fora por serem posteriores a 415 a.C.: monumento de Filopapo, fortaleza de Demétrio e diateíchisma.
import { D, Hg, slopeAt } from './planta.js';
import { PE, TRILHA, noPe, naTrilha, ruido } from './musas-relevo.js';
import { hash2, smooth, pointInPoly, segNearest, polyDist } from '../util.js';
import { groundColor } from './cidade.js';
import { texturaLajedo } from './acropole-chao.js';
import { addCirc, canStand } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';

export const MUSAS = { ok: false, pedras: 0, plantas: {}, mirante: TRILHA[TRILHA.length - 1].slice(0, 2), trilha: TRILHA };
const PASSO = .7, FOLGA = 2.6, X0 = -119, X1 = -40, Z0 = 102, Z1 = 197;
const mistura = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const doMuro = (x, z) => polyDist(x, z, D.wall);
const perto = () => D.urban_blocks.filter(b => b.polygon.some(([x, z]) => x > -130 && x < -35 && z > 95 && z < 200)).map(b => b.polygon);

// quanto a malha cobre: > 0 dentro (pé do morro mais folga, ou faixa da trilha)
const cobre = (x, z) => Math.max(noPe(x, z) + FOLGA, 4.6 - naTrilha(x, z).d);

function material() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), lajedo = { value: texturaLajedo() };
  mat.onBeforeCompile = s => {   // aspero: 1 = rocha rachada; 0 = terra
    s.uniforms.lajedo = lajedo;
    s.vertexShader = 'attribute float aspero; varying float vAsp; varying vec3 vPos;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAsp = aspero; vPos = position;');
    s.fragmentShader = 'uniform sampler2D lajedo; varying float vAsp; varying vec3 vPos;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vPos.xz + vPos.y * vec2(.35, .8);                                           // a encosta íngreme não estica o desenho
      float g1 = texture2D(lajedo, q * .07).r - .5, g2 = texture2D(lajedo, mat2(.8, .6, -.6, .8) * q * .21 + .37).r - .5, g3 = texture2D(lajedo, q * .8).r - .5;
      float b = smoothstep(.32, .62, vAsp + (g1 + g2) * .55);
      vec3 pedra = vec3(.70, .665, .59) * (1. + g1 * .9 + g2 * .6 + g3 * .25);
      diffuseColor.rgb = mix(diffuseColor.rgb * (1. + g3 * .16 + g2 * .10), pedra, b);`);
  };
  return mat;
}

function* malha(scene) {
  const NX = Math.ceil((X1 - X0) / PASSO), NZ = Math.ceil((Z1 - Z0) / PASSO), on = new Int32Array((NX + 1) * (NZ + 1)).fill(-1), pos = [], cor = [], asp = [], nor = [], idx = [];
  for (let j = 0; j <= NZ; j++, j % 2 || (yield)) for (let i = 0; i <= NX; i++) {   // yield: uma fatia a cada duas linhas (D-149)
    const x = X0 + i * PASSO, z = Z0 + j * PASSO, c = cobre(x, z); if (c < 0) continue;
    const h = Hg(x, z), e = .7, n = new THREE.Vector3((Hg(x - e, z) - Hg(x + e, z)) / (2 * e), 1, (Hg(x, z - e) - Hg(x, z + e)) / (2 * e)), inc = Math.hypot(n.x, n.z); n.normalize();
    const t = naTrilha(x, z).d, dentro = pointInPoly(x, z, D.wall), borda = smooth(0, 2.4, c), chao = groundColor(x, z, h);
    // terra clara, manchas de mato seco (mais verde do lado do campo), trilha batida; as cores se fundem às do chão em volta na borda
    const mato = smooth(.46, .68, ruido(x + 17, z - 8, 7) * .7 + ruido(x, z, 2.6) * .3) * smooth(1.4, 3, t) * smooth(0, 3, noPe(x, z) + 1);
    let k = mistura([.69, .60, .43], dentro ? [.53, .53, .31] : [.50, .55, .30], dentro ? mato * .75 : .35 + mato * .6);
    k = mistura(k, [.79, .69, .49], 1 - smooth(1.0, 1.9, t + (ruido(x, z, 1.7) - .5) * .9));
    k = mistura(chao, k, borda);
    const rocha = smooth(.30, 1.0, inc * .55 + .28 + .26 * smooth(13, 18, h) + (ruido(x + 60, z, 5.5) - .5) * 1.0 + (ruido(x, z + 31, 13) - .5) * .9) * smooth(1.3, 2.4, t) * smooth(2, 6, c);
    on[j * (NX + 1) + i] = pos.length / 3; pos.push(x, h + .03 * borda + .012, z); nor.push(n.x, n.y, n.z); cor.push(...k); asp.push(rocha);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = on[j * (NX + 1) + i], b = on[j * (NX + 1) + i + 1], c = on[(j + 1) * (NX + 1) + i], d = on[(j + 1) * (NX + 1) + i + 1];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b); if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, v, t] of [['position', pos, 3], ['normal', nor, 3], ['color', cor, 3], ['aspero', asp, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, t));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, material()); m.name = 'Colina das Musas: encosta e trilha'; scene.add(m);
  // o terreno de 2 em 2 u desce só onde a malha fina cobre com sobra
  const p = scene.getObjectByName('terreno').geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (x < X0 || x > X1 || z < Z0 || z > Z1) continue; const c = cobre(x, z); if (c > 1.2) p.setY(i, p.getY(i) - 1.6 * smooth(1.2, 4, c)); }
  p.needsUpdate = true;
  return idx.length / 3;
}

// blocos de calcário meio enterrados, em grupos nas partes íngremes; os grandes barram Nikos
function pedras(scene, blocos) {
  const geo = new THREE.IcosahedronGeometry(1, 1), q = geo.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = .78 + .34 * hash2(Math.round(x * 50), Math.round(y * 50) + Math.round(z * 50) * 3); q.setXYZ(i, x * k * 1.25, Math.min(y * k, .62) * .8, z * k); }
  geo.computeVertexNormals();
  const L = [];
  for (let n = 0; n < 900 && L.length < 110; n++) {
    const x = -112 + hash2(n, 3) * 66, z = 116 + hash2(5, n) * 72; if (noPe(x, z) < 3 || Hg(x, z) < 2) continue;
    if (naTrilha(x, z).d < 3.2 || doMuro(x, z) < 3 || blocos.some(b => pointInPoly(x, z, b) || polyDist(x, z, b) < 2.5)) continue;
    if (ruido(x + 60, z, 5.5) < .52 || slopeAt(x, z) < .25) continue;
    for (let k = 0; k < 3; k++) { const a = hash2(n, k + 9) * 6.28, r = k * .9, s = (k ? .3 : .55) + hash2(k, n) * (k ? .45 : .85); L.push([x + Math.cos(a) * r, z + Math.sin(a) * r, s, a]); }
  }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), L.length), o = new THREE.Object3D(), c = new THREE.Color();
  L.forEach(([x, z, s, a], i) => {
    o.position.set(x, Hg(x, z) + s * .05, z); o.rotation.set((hash2(i, 1) - .5) * .5, a, (hash2(1, i) - .5) * .5); o.scale.set(s * (1 + hash2(i, 4) * .5), s * (.8 + hash2(4, i) * .5), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, c.setRGB(.80, .765, .68).multiplyScalar(.88 + hash2(i, 8) * .24)); if (s > .75) addCirc(x, z, s * .95, 'musas-pedra');
  });
  im.name = 'Colina das Musas: pedras'; scene.add(im); return L.length;
}

function verde(scene, blocos) {
  const mato = [], oliva = [], livre = (x, z, t) => noPe(x, z) > 1.5 && naTrilha(x, z).d > t && doMuro(x, z) > 2.6 && !blocos.some(b => pointInPoly(x, z, b) || polyDist(x, z, b) < 1.8);
  for (let n = 0; n < 700 && mato.length < 95; n++) { const x = -112 + hash2(n, 21) * 66, z = 116 + hash2(22, n) * 72; if (livre(x, z, 2.3) && ruido(x + 17, z - 8, 7) > .45) mato.push([x, z, .55 + hash2(n, 5) * .65, hash2(5, n) * 6.28, Hg(x, z) - .06]); }
  // poucas oliveiras, na parte baixa, longe da vista do mirante para a Acrópole
  for (const [x, z] of [[-84, 119.8], [-98.5, 127.5], [-62, 129.5], [-101, 144], [-56, 137], [-53.5, 152], [-57, 161], [-100, 172], [-84, 182], [-62, 179], [-72, 186]]) if (livre(x, z, 2.6) && slopeAt(x, z) < .75) oliva.push([x, z, .8 + hash2(x, z) * .4, hash2(z, x) * 6.28, Hg(x, z) - .12]);
  oliva.forEach(([x, z]) => addCirc(x, z, .4, 'musas-oliveira'));
  const base = 'modelos/0ad/';
  for (const [arq, pts, alt, claro] of [['flora-bushes-medit-scrub-01', mato, .95, 0x5f7a3f], ['flora-trees-olive', oliva, 3.2, 0x3c4a2a]]) carregarGLBLocal(base + arq + '.glb').then(g => plantar(scene, g, pts, alt, claro)).catch(e => console.warn('Planta da Colina das Musas não carregada:', e && e.message));
  MUSAS.plantas = { mato: mato.length, oliveiras: oliva.length };
}

export function* construirMusas(scene) {
  const blocos = perto();
  MUSAS.triangulos = yield* malha(scene); yield; MUSAS.pedras = pedras(scene, blocos); yield; verde(scene, blocos); MUSAS.ok = true;
}
