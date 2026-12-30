// Carregamento de modelos GLB da versão estável (D-004: ../nikos/modelos/, somente leitura).
import { ASSETS } from '../config.js';
import { P } from '../estado.js';
import { vez } from './tarefas.js';

const LOADER = THREE.GLTFLoader ? new THREE.GLTFLoader() : null;
const CACHE = {};

// Fila de modelos (D-149): Nikos e a casa passam na frente; o resto espera a casa ficar pronta e vem poucos de cada vez.
// Os maiores (interiores e esculturas) vêm quando Nikos se aproxima ou, por último, quando a fila esvazia.
const NA_FRENTE = /UAL1_leve|pessoas\/nikos\/|pessoas\/turma\/adultos|0ad\/casas\.glb|flora-trees-olive|varvakeion|pithos_jar|comida\//;
const GRANDES = [   // [arquivo, x, z, distância]
  [/estoa-pintada\.glb/, -12, -65, 95], [/estoa-real\.glb/, -73, -65, 75], [/hefesteion-cela\.glb/, -92, -38, 60],
  [/partenon-(relevos|frontoes|esculturas)/, 75, 88, 110], [/acropole\/(cavalo-troia|bronzes)\.glb/, 50, 75, 90]
];
const espera = [];
let abertos = 0, liberada = false, calmaria = 0;
function pedir(caminho, buscar) {
  if (NA_FRENTE.test(caminho)) return buscar();
  return new Promise((ok, falha) => {
    const g = GRANDES.find(q => q[0].test(caminho));
    espera.push({ g, ir: () => { abertos++; buscar().then(ok, falha).finally(() => { abertos--; proximos(); }); } });
    proximos();
  });
}
const deLonge = e => e.g && Math.hypot(e.g[1] - P.x, e.g[2] - P.z) > e.g[3];
function proximos() {
  if (!liberada) return;
  while (abertos < 5) {
    let i = espera.findIndex(e => !deLonge(e));
    if (i < 0) { if (!espera.length || abertos || performance.now() < calmaria) return; i = 0; }   // só sobraram os grandes: um de cada vez
    if (!espera[i].g) calmaria = performance.now() + 4000;
    espera.splice(i, 1)[0].ir();
  }
}
export function soltarModelos() { if (liberada) return; liberada = true; proximos(); setInterval(proximos, 500); }
export const modelosEsperando = () => espera.length + abertos;
let paginaOriginal;

// Os modelos embutidos são lidos como dados, sem executar o HTML da versão estável.
export async function carregarEmbutido(chave) {
  if (!paginaOriginal) {
    paginaOriginal = fetch(ASSETS + 'index.html').then(res => {
      if (!res.ok) throw new Error('Página original indisponível');
      return res.text();
    }).catch(erro => { paginaOriginal = null; throw erro; });
  }
  const pagina = await paginaOriginal;
  const marcador = '"' + chave + '":';
  const inicio = pagina.indexOf(marcador);
  const valor = inicio < 0 ? null : pagina.slice(inicio + marcador.length).match(/^\s*((?:"data:[^"]+"|"[A-Za-z0-9+/=]+")(?:\s*\+\s*"[A-Za-z0-9+/=]+")*)/);
  if (!valor) throw new Error('Recurso embutido ausente: ' + chave);
  return [...valor[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).join('');
}

export async function carregarModeloEmbutido(chave) {
  if (!LOADER) throw new Error('GLTFLoader ausente');
  const url = await carregarEmbutido(chave);
  return new Promise((res, rej) => LOADER.load(url, g => res(suavizarMetal(g)), undefined, rej));
}

// D-144: o jogo não tem mapa de reflexos (envMap), então metal quase puro (metalness > 0,3) sai PRETO na tela
// (ânforas, vasos, lamparinas, moedas, prensa de azeite...). Ao carregar qualquer GLB, o metal vira "bronze fosco".
// Feito uma vez por arquivo, antes de o cache entregar (as cópias dividem os mesmos materiais). Quem usa envMap de propósito
// (estátua de Atena Promachos, ouro do Partenon) cria o material em código e não passa por aqui.
function suavizarMetal(gltf) {
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.metalness > .3 && !m.envMap) m.metalness = .3; });
  });
  return gltf;
}

// Promise do GLB, com cache. Falha não fica guardada: uma nova tentativa volta a pedir o arquivo.
export function carregarGLB(path) {
  if (!CACHE[path]) {
    CACHE[path] = pedir(path, () => new Promise((res, rej) => {
      if (!LOADER) return rej(new Error('GLTFLoader ausente'));
      LOADER.load(ASSETS + 'modelos/' + path, g => vez().then(() => res(suavizarMetal(g))), undefined, rej);
    })).catch(e => { delete CACHE[path]; throw e; });
  }
  return CACHE[path];
}

// Mesma ideia, para um arquivo desta pasta (relativo a jogo.html), como modelos/residencial/... (D-074). Mesmo cache.
// D-185: estes arquivos trazem as mesmas imagens (pedra, telha, madeira…); cada imagem fica uma vez só na memória. ?imagens=repetidas desliga.
const DIVIDEM = /imagens=repetidas/.test(location.search) ? /^$/ : /^modelos\/(santuarios|clepsidra|aldeia|campo|pireu-comercio)\//, IMAGENS = new Map();
async function dividirImagens(g) {
  const p = g.parser, J = p && p.json, chaves = new Map(), sobra = new Set(); if (!J || !J.images) return g;
  for (let i = 0; i < J.images.length; i++) {   // a chave é o próprio conteúdo da imagem
    if (J.images[i].bufferView === undefined) continue;
    const d = new Uint8Array(await p.getDependency('bufferView', J.images[i].bufferView)); let h = 2166136261, k = 5381; for (let j = 0; j < d.length; j++) { h = Math.imul(h ^ d[j], 16777619); k = Math.imul(k, 33) + d[j] | 0; }
    chaves.set(i, d.length + ':' + h + ':' + k);
  }
  g.scene.traverse(o => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    const t = m.map, a = t && p.associations.get(t), q = a && a.type === 'textures' && J.textures[a.index], k = q && chaves.get(q.source); if (!k) continue;
    const chave = [k, JSON.stringify((J.samplers || [])[q.sampler] || {}), t.encoding].join('|'), ja = IMAGENS.get(chave);
    if (!ja) IMAGENS.set(chave, t); else if (ja !== t) { m.map = ja; sobra.add(t); }
  } });
  for (const t of sobra) { if (t.image && t.image.close) t.image.close(); t.dispose(); }
  return g;
}
// Árvores próprias (D-195): oliveira e plátano de modelos/flora/ no lugar das do 0 A.D., com o mesmo tamanho e a mesma origem. ?arvores=antigas volta.
export const ARVORES_NOVAS = new URLSearchParams(location.search).get('arvores') !== 'antigas';
const FLORA_NOVA = { olive: 'oliveira', carob: 'platano' };
export function carregarGLBLocal(url) {
  if (ARVORES_NOVAS) url = url.replace(/0ad\/flora-trees-(olive|carob)\.glb$/, (_, n) => 'flora/' + FLORA_NOVA[n] + '.glb');
  const chave = 'local:' + url;
  if (!CACHE[chave]) {
    CACHE[chave] = pedir(url, () => new Promise((res, rej) => {
      if (!LOADER) return rej(new Error('GLTFLoader ausente'));
      LOADER.load(url, g => vez().then(() => DIVIDEM.test(url) ? dividirImagens(g) : g).then(g => res(suavizarMetal(g))), undefined, rej);
    })).catch(e => { delete CACHE[chave]; throw e; });
  }
  return CACHE[chave];
}

// Coloca uma cópia do modelo em parent. Se falhar, o objeto procedural que já existe continua no lugar.
export function colocarGLB(path, parent, { x = 0, y = 0, z = 0, s = 1, rot = 0 } = {}) {
  return carregarGLB(path).then(g => {
    const o = g.scene.clone(true);
    o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s);
    parent.add(o); return o;
  }).catch(e => { console.warn('GLB não carregado:', path, e && e.message); return null; });
}

// ---------- peças e kits (portado do original: fixMaterials, putModel, kitFrom, placeKit) ----------
// Sem textura, a cor do GLB vem em espaço linear: converte uma vez (a marca userData.fixed evita converter de novo).
export function corrigirMateriais(raiz) {
  raiz.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || m.userData.fixed) return; m.userData.fixed = 1;
      if (m.map) { m.map.encoding = THREE.LinearEncoding; m.needsUpdate = true; } else if (m.color) m.color.convertLinearToSRGB();
    });
  });
  return raiz;
}

// Coloca UMA peça (nó pelo nome) de um GLB com a base no chão e o centro em (x,z) de parent. Falha: devolve null, sem quebrar.
export function colocarPeca(path, node, parent, { x = 0, y = 0, z = 0, s = 1, rot = 0, inclinarZ = 0 } = {}) {
  let modelo = null;
  if (ARVORES_NOVAS && path === 'lowpoly/laurel_bush.glb') modelo = carregarGLBLocal('modelos/flora/loureiro.glb');
  if (ARVORES_NOVAS && /^OliveTree_/.test(node || '')) { modelo = carregarGLBLocal('modelos/flora/oliveira.glb'); node = null; s *= 1.115; }   // mesma altura da antiga
  return (modelo || carregarGLB(path)).then(g => {
    const src = node ? g.scene.getObjectByName(node) : g.scene; if (!src) throw new Error('peça ' + node + ' não encontrada');
    const inner = src.clone(true); inner.position.set(0, 0, 0);
    if (inclinarZ) inner.rotateZ(inclinarZ);
    const w = new THREE.Group(); w.add(inner); inner.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(inner), c = b.getCenter(new THREE.Vector3());
    inner.position.set(-c.x, -b.min.y, -c.z);
    const h = new THREE.Group(); h.add(w); h.scale.setScalar(s); h.position.set(x, y, z); h.rotation.y = rot;
    parent.add(h); corrigirMateriais(h); return h;
  }).catch(e => { console.warn('Peça não carregada:', path, node, e && e.message); return null; });
}

// Kit: as partes de um nó, já em torno da origem (base em y=0; soChao: o y=0 original do 0 A.D. vira o chão), para instanciar.
export function criarKit(gltf, nome, soChao = false) {
  const node = gltf.scene.getObjectByName(nome); if (!node) throw new Error('peça ' + nome + ' ausente');
  corrigirMateriais(node); gltf.scene.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), parts = [], b = new THREE.Box3();
  node.traverse(o => {
    if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.union(o.geometry.boundingBox.clone().applyMatrix4(m));
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => { mt.side = THREE.DoubleSide; });
    // oliveiras: o tronco saía quase preto do lado da sombra; um pouco de luz própria, pelo desenho da textura (D-192)
    let mat = o.material; if (nome === 'olival-0ad' && mat.emissive && mat.map) { mat = mat.clone(); mat.emissiveMap = mat.map; mat.emissive.setHex(0x34342f); mat.side = THREE.DoubleSide; }
    parts.push({ geo: o.geometry, mat, m });
  });
  const c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
  const norm = new THREE.Matrix4().makeTranslation(-c.x, soChao ? 0 : -b.min.y, -c.z); parts.forEach(p => p.m.premultiply(norm));
  if (soChao) size.y = b.max.y;
  return { parts, size };
}
// mats: Matrix4[] (uma por cópia). Um InstancedMesh por parte do modelo: poucas chamadas de desenho, mesmo com muitas cópias.
export function instanciarKit(kit, mats, parent) {
  const out = [], t = new THREE.Matrix4();
  for (const p of kit.parts) {
    const im = new THREE.InstancedMesh(p.geo, p.mat, mats.length);
    mats.forEach((M, i) => { t.multiplyMatrices(M, p.m); im.setMatrixAt(i, t); });
    im.receiveShadow = true; im.frustumCulled = false; parent.add(im); out.push(im);
  }
  return out;
}
export const matriz = (x, y, z, ry, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));

// Funde todas as malhas estáticas de um grupo (ex.: vários vasos) em poucas malhas: de ~50 chamadas de desenho para ~3.
// Materiais de cor lisa (sem textura, sem brilho próprio, não metálicos) viram UM material, com a cor gravada em cada vértice;
// os outros (com textura, metálicos ou que brilham) ficam uma malha por material. Só para peças que não mexem.
// Usa só os atributos que todas têm (posição, normal, uv e, nas de cor lisa, a cor).
const corLisa = m => m && !Array.isArray(m) && m.isMeshStandardMaterial && !m.map && !m.metalness && !(m.emissive && m.emissive.getHex()) && !m.transparent;
export function fundirMalhas(grupo) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), porMat = new Map(), velhas = [], lisas = [];
  let rough = 0;
  grupo.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(m); velhas.push(o);
    if (corLisa(o.material)) {
      const c = o.material.color, n = g.attributes.position.count, cor = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { cor[3 * i] = c.r; cor[3 * i + 1] = c.g; cor[3 * i + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); lisas.push(g); rough += o.material.roughness * n;
      return;
    }
    if (!porMat.has(o.material)) porMat.set(o.material, []); porMat.get(o.material).push(g);
  });
  if (lisas.length) {
    const n = lisas.reduce((s, g) => s + g.attributes.position.count, 0);
    porMat.set(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough / n, metalness: 0, side: THREE.DoubleSide }), lisas);
  }
  velhas.forEach(o => { o.parent.remove(o); });
  grupo.children.filter(c => !c.isMesh).forEach(c => grupo.remove(c));   // sobram os suportes vazios de cada peça
  for (const [mat, lista] of porMat) {
    const nomes = ['position', 'normal', 'uv', 'color'].filter(n => lista.every(g => g.attributes[n])), out = new THREE.BufferGeometry();
    nomes.forEach(n => {
      const size = lista[0].attributes[n].itemSize, total = lista.reduce((s, g) => s + g.attributes[n].count, 0), arr = new Float32Array(total * size);
      let k = 0; lista.forEach(g => { arr.set(g.attributes[n].array, k); k += g.attributes[n].array.length; });
      out.setAttribute(n, new THREE.BufferAttribute(arr, size));
    });
    const mesh = new THREE.Mesh(out, mat); mesh.receiveShadow = true; grupo.add(mesh);
  }
  return grupo;
}
