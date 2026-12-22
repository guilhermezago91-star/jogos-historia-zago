import { carregarGLBLocal } from '../motor/assets.js';

// D-148. A neblina distante ja esta incorporada na textura.
export async function instalarHorizonte(cena, plano) {
  const glb = await carregarGLBLocal('modelos/horizonte/Nikos-Atica.glb');
  if (plano.parent !== cena || cena.getObjectByName('horizonte-atica')) return;
  const fundo = glb.scene.clone();
  fundo.name = 'horizonte-atica';
  let pronto = false;
  fundo.traverse(obj => {
    if (!obj.isMesh) return;
    if (!obj.material.map?.image || !obj.geometry.attributes.uv) throw new Error('Textura ausente');
    obj.raycast = () => {};
    const mat = obj.material = obj.material.clone();
    mat.fog = false;
    // O renderizador do Nikos usa saida linear. A imagem ja tem as cores finais.
    mat.map.encoding = THREE.LinearEncoding;
    obj.onBeforeRender = () => {
      const cor = cena.fog.color;
      mat.color.setRGB(Math.min(1, cor.r * 1.34), Math.min(1, cor.g * 1.16), Math.min(1, cor.b * 1.07));
    };
    pronto = true;
  });
  if (!pronto) throw new Error('Horizonte vazio');
  cena.add(fundo);
  plano.visible = false;
}
