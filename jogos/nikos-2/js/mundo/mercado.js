// Barracas do mercado da ágora (lugar "market" da Planta C), para os recados da missão de Hermes.
// Volumes simples: mesa, toldo de pano e a mercadoria de cada vendedor. A praça central fica livre (agora_core).
import { LOC } from './planta.js';
import { groundY, addOBB } from './colisao.js';
import { Batch } from './geometria.js';

// barracas em fila, de frente para o oeste (para a praça)
const BARRACAS = [
  { id: 'oleiro', nome: 'Barraca de vasos', dz: -11, toldo: 0xb4643c },
  { id: 'padeiro', nome: 'Barraca de pães', dz: -5, toldo: 0xd9c08a },
  { id: 'peixe', nome: 'Barraca de peixe', dz: 1, toldo: 0x6f8fa0 },
  { id: 'figos', nome: 'Barraca de figos e azeitonas', dz: 7, toldo: 0x8a9a5a }
];
export const MERCADO = {};   // id → {x, z (vendedor), frente: [x, z] (onde Nikos para)}

export function construirMercado(scene) {
  const L = LOC.market, bx = L.x + 7, bt = new Batch();
  for (const b of BARRACAS) {
    const x = bx, z = L.z + b.dz, y = groundY(x, z);
    bt.box(x, y, z, 1.0, .85, 2.4, 0, 0x9c7a58);                                    // mesa
    for (const [ox, oz] of [[-.55, -1.25], [-.55, 1.25], [1.55, -1.25], [1.55, 1.25]]) bt.box(x + ox, y, z + oz, .1, 2.3, .1, 0, 0x7a5a3a);   // postes
    bt.box(x + .5, y + 2.3, z, 2.4, .08, 2.9, 0, b.toldo);                          // toldo
    mercadoria(bt, b.id, x, y + .85, z);
    addOBB(x + .5, z, 1.1, 1.3, 0, 'barraca');
    MERCADO[b.id] = { x: x + 1.0, z, frente: [x - 1.8, z], nome: b.nome };
  }
  scene.add(bt.mesh());
}

function mercadoria(bt, id, x, y, z) {
  if (id === 'oleiro') for (let i = 0; i < 4; i++) { bt.box(x, y, z - .9 + i * .6, .32, .5, .32, 0, 0xb4643c); bt.box(x, y + .5, z - .9 + i * .6, .14, .14, .14, 0, 0x8a4e2e); }
  else if (id === 'padeiro') for (let i = 0; i < 6; i++) bt.box(x - .15 + (i % 2) * .3, y, z - .8 + Math.floor(i / 2) * .8, .26, .16, .4, 0, 0xc89a5a);
  else if (id === 'peixe') for (let i = 0; i < 5; i++) bt.box(x, y, z - .9 + i * .45, .6, .08, .16, 0, 0x9aa8b0);
  else for (let i = 0; i < 4; i++) bt.box(x, y, z - .9 + i * .6, .4, .18, .4, 0, i % 2 ? 0x5a4a6a : 0x6a7a3a);   // figos e azeitonas em cestos
}
