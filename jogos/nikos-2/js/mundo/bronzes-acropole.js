// Três estátuas votivas de bronze da Acrópole (D-116): cidadão em oração, jovem atleta com o disco e Atena Hígia.
// Lugar e colisão são os de antes (D-059). Modelos próprios: docs/modelagem/bronzes-acropole.py. A de Atena Hígia fica em base redonda.
import { Batch } from './geometria.js';
import { addCirc, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';

const CLARO = 0xd3c8ae, MEIO = 0xc3b89d, ESCURO = 0xaea187, ALTURA = 1.1;

// lista: { nome, x, z, rot, escala, redonda }. antiga(item): desenha a figura simples se o modelo não carregar.
export function montarBronzes(scene, lista, antiga) {
  const B = new Batch();
  for (const b of lista) { base(B, b.x, groundY(b.x, b.z), b.z, b.rot, b.redonda); addCirc(b.x, b.z, .7, 'votiva'); }
  const m = B.mesh(); m.name = 'Bronzes: bases'; scene.add(m);
  return carregarGLBLocal('modelos/acropole/bronzes.glb').then(({ scene: src }) => {
    for (const b of lista) {
      const o = src.getObjectByName(b.nome); if (!o) throw new Error('estátua ausente: ' + b.nome);
      const g = o.clone(); g.name = 'Bronze: ' + b.nome;
      g.position.set(b.x, groundY(b.x, b.z) + ALTURA, b.z); g.rotation.set(0, b.rot, 0); g.scale.setScalar(b.escala);
      const t = g.material;
      t.map.encoding = THREE.LinearEncoding; t.map.needsUpdate = true;   // como no Zeus da Ágora: sem isto o bronze fica quase preto
      t.color.setScalar(1.25); t.metalness = .3; t.roughness = .4; t.emissive.setHex(0x1c1207); t.needsUpdate = true;
      scene.add(g);
    }
  }).catch(e => { console.warn('Bronzes novos não carregaram; ficam as figuras simples.', e && e.message); lista.forEach(b => antiga(b, groundY(b.x, b.z) + ALTURA)); });
}

// base de mármore, com degrau, corpo e borda; o tampo fica a 1,1 u
function base(B, x, y, z, rot, redonda) {
  const camada = (r, y0, h, cor) => redonda ? B.parte(new THREE.CylinderGeometry(r, r, h, 36), cor, x, y + y0 + h / 2, z) : B.box(x, y + y0, z, r * 2, h, r * 2, rot, cor);
  const R = redonda ? .68 : .5;
  camada(R + .04, -.3, .42, ESCURO); camada(R - .02, .12, .05, CLARO); camada(R - .06, .17, .76, MEIO); camada(R - .03, .93, .05, CLARO); camada(R + .01, .98, ALTURA - .98, CLARO);
}
