// D-156: gente mais leve (?gente=antiga desliga). Cada pessoa custa uns 7 pedidos de desenho e 65 ossos. Aqui:
//   1. quem está fora da tela não é desenhado nem tem os ossos recalculados;
//   2. a mais de LONGE passos da câmera, corpo, cabelo e roupa viram uma peça só, com 25 ossos (sem os dos dedos), nas mesmas cores e no mesmo movimento;
//   3. as trilhas de animação que nunca saem do lugar não são calculadas (podarClipes).
// Peças com imagem ou transparência continuam soltas. Se uma peça some, muda de lugar ou de cor, a peça única é refeita.
import { FIGURAS } from './figura.js';

export const LEVE = { ligada: new URLSearchParams(location.search).get('gente') !== 'antiga', longe: 18, leves: 0, foraDaTela: 0, total: 0, refeitas: 0 };
const VOLTA = 2, RAIO = 3, POR_QUADRO = 2, CONFERIR = 12, TEIMOSA = 3;
const DEDO = /^(index|middle|ring|pinky|thumb)_|_leaf(_|$)/;

let material = null;
function materialUnico() {
  if (material) return material;
  material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, side: THREE.DoubleSide, skinning: true });
  material.onBeforeCompile = s => {   // o brilho de cada peça (pele, cabelo, tecido) vai em cada ponto
    s.vertexShader = 'attribute float brilho; varying float vBrilho;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vBrilho = brilho;');
    s.fragmentShader = 'varying float vBrilho;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vBrilho;');
  };
  return material;
}

// ---------- trilhas paradas ----------
export function podarClipes(clipes, base) {
  const saida = {}, repouso = {};
  base.traverse(o => { repouso[o.name] = o; });
  for (const [nome, c] of Object.entries(clipes)) {
    saida[nome] = new THREE.AnimationClip(c.name, c.duration, c.tracks.filter(t => {
      const i = t.name.lastIndexOf('.'), o = repouso[t.name.slice(0, i)], v = o && o[t.name.slice(i + 1)];
      if (!v || !v.toArray) return true;
      const r = v.toArray(), n = r.length, giro = v.isQuaternion;
      for (let k = 0; k < t.values.length; k += n) {
        let sinal = 1;
        if (giro) { let p = 0; for (let j = 0; j < n; j++) p += t.values[k + j] * r[j]; if (p < 0) sinal = -1; }
        for (let j = 0; j < n; j++) if (Math.abs(t.values[k + j] * sinal - r[j]) > 1e-5) return true;
      }
      return false;
    }));
  }
  return saida;
}

// ---------- peça única ----------
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _t = new THREE.Vector3();
const simples = m => !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshLambertMaterial) && !m.map && !m.normalMap && !m.transparent && m.visible && !m.alphaTest &&
  !m.metalness && !m.vertexColors && !m.wireframe && !m.flatShading && (!m.emissive || m.emissive.getHex() === 0);

function preparar(f) {
  const peles = [], ossos = [];
  f.man.traverse(o => { if (o.isSkinnedMesh) peles.push(o); });
  const S = peles[0] && peles[0].skeleton;
  if (!S || peles.some(p => Array.isArray(p.material) || p.skeleton.bones.length !== S.bones.length || p.skeleton.bones.some((b, i) => b !== S.bones[i]))) return null;
  const novo = new Map(), dono = [], dedos = [];
  S.bones.forEach(b => { if (!DEDO.test(b.name)) { novo.set(b, ossos.length); ossos.push(b); } });
  for (const b of S.bones) { let p = b; while (p && !novo.has(p)) p = p.parent; if (!p) return null; dono.push(p); if (DEDO.test(b.name) && novo.has(b.parent)) dedos.push(b); }
  if (dedos.some(d => { let tem = false; d.traverse(o => { if (!o.isBone) tem = true; }); return tem; })) return null;
  return { peles, S, ossos, novo, dono, dedos, malha: null, ligada: false, pecas: [], marca: 0, conta: 0, mudancas: new Map(), soltas: new Set(), quadro: Math.floor(Math.random() * CONFERIR) };
}

// peças presas aos ossos, com o lugar de cada uma em relação ao osso
function presas(L) {
  const r = [];
  const andar = (o, osso, mat) => {
    if (!o.visible) return;
    o.updateMatrix(); const local = mat.clone().multiply(o.matrix);
    if (o.isMesh && !o.isSkinnedMesh) r.push({ o, osso, local });
    for (const f of o.children) if (!f.isBone) andar(f, osso, local);
  };
  for (const b of L.ossos) for (const f of b.children) if (!f.isBone) andar(f, b, new THREE.Matrix4());
  return r;
}
const cabe = (L, o) => !L.soltas.has(o) && !o.isInstancedMesh && simples(o.material) && !Object.keys(o.geometry.morphAttributes).length && o.geometry.attributes.normal &&
  !o.geometry.attributes.position.isInterleavedBufferAttribute && o.geometry.drawRange.count === Infinity && (o.layers.mask === 1 || L.pecas.some(p => p.o === o));
const conta = p => { const e = p.local.elements; let s = p.o.material.color.getHex() * 1e-3 + p.o.geometry.id * 7; for (let i = 0; i < 16; i++) s += Math.round(e[i] * 1000) * (i * 1.37 + 1); return s; };

// Corpo sem dedos: os pontos dos dedos passam a seguir a mão, já na posição dobrada em que estão agora. Um por animação, dividido por todos.
const corpos = new Map();
function corpo(f, L) {
  const chave = f.cur; if (corpos.has(chave)) return corpos.get(chave);
  const S = L.S, partes = [], ajuste = S.bones.map((b, i) => {
    if (L.dono[i] === b) return null;
    const d = S.bones.indexOf(L.dono[i]), a = new THREE.Matrix4().multiplyMatrices(L.dono[i].matrixWorld, S.boneInverses[d]).invert();
    return a.multiply(b.matrixWorld).multiply(S.boneInverses[i]);
  });
  const B0 = L.peles[0].bindMatrix.clone().invert();
  for (const sk of L.peles) {
    const g = sk.geometry, p = g.attributes.position, nn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, N = p.count;
    const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), ind = new Uint8Array(N * 4), pes = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const js = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], ws = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], soma = ws[0] + ws[1] + ws[2] + ws[3] || 1;
      _s.set(0, 0, 0); _t.set(0, 0, 0); const juntos = new Map();
      for (let k = 0; k < 4; k++) {
        const w = ws[k] / soma; if (!w) continue; const a = ajuste[js[k]];
        _v.fromBufferAttribute(p, i).applyMatrix4(sk.bindMatrix); if (a) _v.applyMatrix4(a); _s.addScaledVector(_v, w);
        _v.fromBufferAttribute(nn, i).transformDirection(sk.bindMatrix); if (a) _v.transformDirection(a); _t.addScaledVector(_v, w);
        const n = L.novo.get(L.dono[js[k]]); juntos.set(n, (juntos.get(n) || 0) + w);
      }
      _s.applyMatrix4(B0).toArray(pos, i * 3); _t.transformDirection(B0); nor[i * 4] = _t.x * 127; nor[i * 4 + 1] = _t.y * 127; nor[i * 4 + 2] = _t.z * 127;
      // a soma dos pesos tem de dar exatamente 1, senão o ponto foge do corpo
      const l = [...juntos].sort((a, b) => b[1] - a[1]); let resto = 255;
      l.forEach(([n, w], k) => { ind[i * 4 + k] = n; if (k) { const q = Math.round(w * 255); pes[i * 4 + k] = q; resto -= q; } }); pes[i * 4] = resto;
    }
    partes.push({ pos, nor, ind, pes, N, idx: g.index ? g.index.array : null });
  }
  corpos.set(chave, partes); return partes;
}

function montar(f, L) {
  f.g.updateMatrixWorld();
  const todas = presas(L);
  L.vistas = todas.length; const pecas = todas.filter(p => cabe(L, p.o)), partes = corpo(f, L);
  let N = 0, I = 0;
  for (const p of partes) { N += p.N; I += p.idx ? p.idx.length : p.N; }
  for (const p of pecas) { const g = p.o.geometry, n = g.attributes.position.count; N += n; I += g.index ? g.index.count : n; }
  const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), ind = new Uint8Array(N * 4), pes = new Uint8Array(N * 4), cor = new Uint8Array(N * 4), bri = new Uint8Array(N), idx = new Uint16Array(I);
  let b = 0, k = 0;
  const pintar = (m, n) => { for (let i = b; i < b + n; i++) { cor[i * 4] = Math.round(m.color.r * 255); cor[i * 4 + 1] = Math.round(m.color.g * 255); cor[i * 4 + 2] = Math.round(m.color.b * 255); cor[i * 4 + 3] = 255; bri[i] = Math.round((m.roughness ?? 1) * 255); } };
  const indices = (a, n, vira) => { const t = a ? a.length : n; for (let i = 0; i < t; i++) { const q = vira && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; idx[k++] = b + (a ? a[q] : q); } };
  partes.forEach((p, i) => { pos.set(p.pos, b * 3); nor.set(p.nor, b * 4); ind.set(p.ind, b * 4); pes.set(p.pes, b * 4); pintar(L.peles[i].material, p.N); indices(p.idx, p.N); b += p.N; });
  const B0 = L.peles[0].bindMatrix.clone().invert();
  for (const p of pecas) {
    const g = p.o.geometry, A = g.attributes.position, C = g.attributes.normal, n = A.count, i0 = L.S.bones.indexOf(p.osso), novo = L.novo.get(p.osso);
    _m.copy(L.S.boneInverses[i0]).invert().premultiply(B0).multiply(p.local); _n.getNormalMatrix(_m);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(A, i).applyMatrix4(_m).toArray(pos, (b + i) * 3);
      _v.fromBufferAttribute(C, i).applyMatrix3(_n).normalize(); nor[(b + i) * 4] = _v.x * 127; nor[(b + i) * 4 + 1] = _v.y * 127; nor[(b + i) * 4 + 2] = _v.z * 127;
      ind[(b + i) * 4] = novo; pes[(b + i) * 4] = 255;
    }
    pintar(p.o.material, n); indices(g.index && g.index.array, n, _m.determinant() < 0); b += n;
  }
  const G = new THREE.BufferGeometry(), por = (nome, a, t, norm) => G.setAttribute(nome, new THREE.BufferAttribute(a, t, norm));
  por('position', pos, 3); por('normal', nor, 4, true); por('skinIndex', ind, 4); por('skinWeight', pes, 4, true); por('color', cor, 4, true); por('brilho', bri, 1, true);
  G.setIndex(new THREE.BufferAttribute(idx, 1)); const e = f.g.matrixWorld.elements;
  G.boundingSphere = new THREE.Sphere(new THREE.Vector3(e[12], e[13] + 1, e[14]), RAIO).applyMatrix4(_m.copy(L.peles[0].matrixWorld).invert());   // folgada, para não sumir nas bordas da tela
  if (L.malha) { L.malha.geometry.dispose(); L.malha.geometry = G; }
  else {
    const m = L.malha = new THREE.SkinnedMesh(G, materialUnico());
    m.name = 'pessoa numa peça só'; m.raycast = () => { }; m.visible = false;
    const o = L.peles[0]; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.bind(new THREE.Skeleton(L.ossos, L.ossos.map(q => L.S.boneInverses[L.S.bones.indexOf(q)])), o.bindMatrix);
    o.parent.add(m);
  }
  const antes = L.pecas; L.pecas = pecas.map(p => ({ o: p.o, conta: conta(p) }));
  if (L.ligada) { for (const p of antes) if (!L.pecas.some(q => q.o === p.o)) p.o.layers.mask = 1; for (const p of L.pecas) p.o.layers.mask = 0; }
}

function trocar(L, sim) {
  if (L.ligada === sim) return;
  L.ligada = sim; L.malha.visible = sim;
  for (const p of L.peles) p.visible = !sim;
  for (const d of L.dedos) d.visible = !sim;
  for (const p of L.pecas) p.o.layers.mask = sim ? 0 : 1;
}

function mudou(L) {
  const agora = presas(L); let r = agora.length !== L.vistas;
  for (const p of L.pecas) {
    const q = agora.find(a => a.o === p.o);
    if (q && conta(q) === p.conta) continue;
    r = true;
    if (q) { const n = (L.mudancas.get(p.o) || 0) + 1; L.mudancas.set(p.o, n); if (n >= TEIMOSA) L.soltas.add(p.o); }   // vive se mexendo: fica solta
  }
  return r;
}

const _f = new THREE.Frustum(), _b = new THREE.Sphere(), _p = new THREE.Matrix4();
// a cada quadro, antes de desenhar
export function aliviarGente(camera) {
  if (!LEVE.ligada) return;
  camera.updateMatrixWorld();
  _f.setFromProjectionMatrix(_p.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let vagas = POR_QUADRO; LEVE.leves = LEVE.foraDaTela = LEVE.total = 0;
  for (const f of FIGURAS) {
    if (!f.animado || !f.g.visible || (f.g.parent && !f.g.parent.visible)) continue;
    LEVE.total++;
    f.g.updateWorldMatrix(true, false);
    const e = f.g.matrixWorld.elements;
    _b.center.set(e[12], e[13] + 1, e[14]); _b.radius = RAIO;
    const dentro = _f.intersectsSphere(_b);
    if (dentro !== f.man.visible) { f.man.visible = dentro; if (dentro) f.slow = Math.max(f.slow, .1); }
    if (!dentro) { LEVE.foraDaTela++; continue; }
    let L = f.leve; if (L === null) continue;   // corpo diferente do comum: fica como sempre
    const d = _b.center.distanceTo(camera.position);
    if (d < LEVE.longe - (L && L.ligada ? VOLTA : 0)) { if (L && L.ligada) trocar(L, false); continue; }
    if (!L) { if (vagas <= 0) continue; vagas--; L = f.leve = preparar(f); if (!L) continue; montar(f, L); continue; }
    if (++L.quadro % CONFERIR === 0 && vagas > 0 && mudou(L)) { vagas--; montar(f, L); LEVE.refeitas++; }
    if (!L.ligada && L.malha.layers.mask === 1) trocar(L, true);   // mask 0: ainda na estreia
    if (L.ligada) LEVE.leves++;
  }
}
// só para teste: volta todo mundo ao corpo de sempre
export function soltarGente() { for (const f of FIGURAS) { if (f.man) f.man.visible = true; if (f.leve && f.leve.malha) trocar(f.leve, false); } }
