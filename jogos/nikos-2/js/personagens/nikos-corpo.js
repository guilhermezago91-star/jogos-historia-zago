// Corpo, roupa e cabeça de Nikos modelados no Blender (D-130), presos ao mesmo esqueleto animado das outras pessoas.
// Scripts de modelagem: docs/personagens/cabecas/. Se os arquivos não carregarem, Nikos continua com o corpo anterior.
import { carregarGLBLocal } from '../motor/assets.js';

const PASTA = 'modelos/jogo/pessoas/nikos/';
const ALTURA_OLHOS = 1.7;   // a origem do modelo da cabeça fica na altura dos olhos

export const carregarCorpoNovo = () => Promise.all(['corpo', 'cabeca'].map(n => carregarGLBLocal(PASTA + n + '.glb')))
  .then(([corpo, cabeca]) => ({ corpo, cabeca: cabeca.scene }))
  .catch(e => { console.warn('Nikos novo não carregado; fica o corpo anterior:', e && e.message); return null; });

// Chamar logo depois de trocarCorpo (animado.js), com Nikos na pose de repouso.
export function vestir(f, { corpo, cabeca }) {
  const antigas = []; f.man.traverse(o => { if (o.isSkinnedMesh) antigas.push(o); });
  const base = antigas[0], ossos = base.skeleton.bones, nomes = corpo.parser.json.extras.ossos;
  if (ossos.some((b, i) => b.name !== nomes[i])) throw new Error('Esqueleto diferente do esperado');
  corpo.scene.children.slice().forEach(o => {
    const mat = o.material.clone(); mat.skinning = true;
    const n = new THREE.SkinnedMesh(o.geometry, mat); n.frustumCulled = false;
    base.parent.add(n); n.bind(base.skeleton, base.bindMatrix);
  });
  // A cabeça segue o osso. A pose de repouso olha para o chão: mantém só o giro para o lado.
  const head = f.ossos.Head, c = cabeca.clone(true);
  new THREE.Matrix4().multiplyMatrices(base.skeleton.boneInverses[ossos.indexOf(head)], new THREE.Matrix4().makeTranslation(0, ALTURA_OLHOS, 0)).decompose(c.position, c.quaternion, c.scale);
  head.add(c); f.g.updateWorldMatrix(true, true);
  const qg = f.g.getWorldQuaternion(new THREE.Quaternion()).invert();
  const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg));
  const giro = Math.atan2(frente.x, frente.z), p = f.g.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  f.g.attach(c); c.rotation.set(.04, giro, 0);
  c.position.set(p.x + Math.sin(giro) * .022, p.y + .114, p.z + Math.cos(giro) * .022);
  c.updateWorldMatrix(true, true); head.attach(c);
  // só agora o corpo anterior sai de cena
  antigas.forEach(o => o.parent.remove(o));
  [...f.headItems, ...f.bodyItems].forEach(o => { o.visible = false; });
}
