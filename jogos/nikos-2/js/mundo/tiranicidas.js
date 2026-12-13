// Tiranicidas (Harmódio e Aristogíton), segundo docs/referencia/"Infográfico dos Tiranicidas em Atenas.png" (D-098).
// Grupo de bronze de Crítio e Nesiotes (477/476 a.C.) no lote da Planta C (4 × 3 u), avançando para leste, de frente para a praça (sul).
// Pedestal de calcário de 3,6 × 2,6 × 0,8 u, o único que bloqueia. Estátuas: modelo próprio, gerado por docs/modelagem/tiranicidas.py.
import { LOC } from './planta.js';
import { addOBB, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { novaObra } from './agora-obra.js';

const W = 3.6, D = 2.6, H = .8, SOCO = .56;
const TONS = [0xead7b6, 0xe2cca6, 0xeedfc2, 0xdcc6a0];

export function montarTiranicidas(scene, AGORA) {
  const { x, z } = LOC.tyrannicides, y0 = groundY(x, z), O = novaObra();
  // miolo escuro: aparece como junta entre os blocos
  O.box('pedra', x, y0 - .2, z, W - .03, SOCO + .19, D - .03, 0x8f7d60);
  O.box('pedra', x, y0 + SOCO - .02, z, W - .27, H - SOCO + .01, D - .27, 0x8f7d60);
  const fiada = (y, h, w, d, nx, nz, passo) => {   // blocos só na borda do degrau e no tampo
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) O.box('reboco', x - w / 2 + (i + .5) * w / nx, y, z - d / 2 + (j + .5) * d / nz, w / nx - .012, h, d / nz - .012, TONS[(i * 3 + j * 5 + passo) % 4]);
  };
  fiada(y0 - .2, SOCO + .2, W, D, 4, 2, 0);
  fiada(y0 + SOCO + .008, H - SOCO - .008, W - .24, D - .24, 3, 2, 1);
  const malhas = O.fechar(scene, 'tiranicidas');
  malhas.forEach(m => m.material.color.setRGB(.80, .80, .86));   // tom de calcário da prancha: o sol do jogo estoura o bege claro
  addOBB(x, z, W / 2, D / 2, 0, 'tyrannicides');
  AGORA.predios.tyrannicides = { x, z, w: W, d: D };

  AGORA.tiranicidasGLB = carregarGLBLocal('./modelos/agora/tiranicidas.glb').then(({ scene: src }) => {
    const g = src.clone(true); g.name = 'tiranicidas-estatuas';
    g.position.set(x, y0 + H, z); g.scale.setScalar(1.03);   // cabeça a 1,9 u e espada a 2,2 u do pedestal
    g.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true;   // a cena não tem correção de gama: sem isto o bronze fica quase preto
      m.color.setScalar(1.15); m.metalness = .3; m.roughness = .4; m.emissive.setHex(0x120a04); m.needsUpdate = true;
    });
    scene.add(g); AGORA.detalhes.push(g);   // somem de longe, como as outras estátuas
    return g;
  }).catch(e => console.warn('Tiranicidas indisponíveis (fica só o pedestal):', e.message));
}
