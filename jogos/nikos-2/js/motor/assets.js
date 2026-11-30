// Carregamento de modelos GLB da versão estável (D-004: ../nikos/modelos/, somente leitura).
import { ASSETS } from '../config.js';

const LOADER = THREE.GLTFLoader ? new THREE.GLTFLoader() : null;
const CACHE = {};

// Promise do GLB, com cache. Falha não fica guardada: uma nova tentativa volta a pedir o arquivo.
export function carregarGLB(path) {
  if (!CACHE[path]) {
    CACHE[path] = new Promise((res, rej) => {
      if (!LOADER) return rej(new Error('GLTFLoader ausente'));
      LOADER.load(ASSETS + 'modelos/' + path, res, undefined, rej);
    }).catch(e => { delete CACHE[path]; throw e; });
  }
  return CACHE[path];
}

// Coloca uma cópia do modelo em parent. Se falhar, o objeto procedural que já existe continua no lugar.
export function colocarGLB(path, parent, { x = 0, y = 0, z = 0, s = 1, rot = 0 } = {}) {
  return carregarGLB(path).then(g => {
    const o = g.scene.clone(true);
    o.position.set(x, y, z); o.rotation.y = rot; o.scale.setScalar(s);
    parent.add(o); return o;
  }).catch(e => { console.warn('GLB não carregado:', path, e && e.message); return null; });
}
