import { carregarGLBLocal } from '../motor/assets.js';

const ARTE = 'pinturas-e-escudos-estoa-pintada';
const PAREDE_ATUAL = -64.98;
const FACE_NOVA_LOCAL = -2.46;

// As pinturas e os escudos da D-060 continuam sendo gerados no jogo.
export function arteEstoaPintada(scene) {
  let grupo = scene.getObjectByName(ARTE);
  if (!grupo) {
    grupo = new THREE.Group();
    grupo.name = ARTE;
    scene.add(grupo);
  }
  return grupo;
}

export async function substituirEstoaPintada(scene, lote, conjunto) {
  try {
    const { scene: fonte } = await carregarGLBLocal('./modelos/agora/estoa-pintada.glb');
    const modelo = fonte.clone(true);
    if (!modelo.getObjectByName('Fachada_dorica') || !modelo.getObjectByName('Cobertura_removivel')) {
      throw new Error('Modelo da Estoa Pintada incompleto');
    }
    modelo.name = 'estoa-pintada-modular';
    modelo.position.set(lote.x, lote.y0, lote.z);
    modelo.visible = conjunto.ims[0].visible;
    modelo.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    const arte = arteEstoaPintada(scene);
    // O plano da pintura fica à frente da face interna para evitar z-fighting.
    arte.position.z = lote.z + FACE_NOVA_LOCAL + .049 - PAREDE_ATUAL;
    conjunto.ims.forEach(o => scene.remove(o));
    conjunto.ims = [modelo];
    scene.add(modelo);
  } catch (erro) {
    console.warn('Estoa Pintada modular indisponível; mantido o modelo anterior:', erro.message);
  }
}
