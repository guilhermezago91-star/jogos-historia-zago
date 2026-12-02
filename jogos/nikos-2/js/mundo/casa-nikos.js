// Casa de Nikos (ambiente-piloto) no lote "house" da Planta C. Planta e móveis vêm da moradia do Nikos original
// (index.html, "uma moradia ateniense visitável"): 18 × 16, pátio central, portão a leste, sem telhado.
// Coordenadas locais: x leste, z sul, a partir do centro da casa.
import { LOC } from './planta.js';
import { footprintBase } from './cidade.js';
import { addOBB, addCirc, addPiso, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { ceramicaPintada } from './ceramica-pintada.js';
import { colocarGLB } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { construirFamilia } from './familia.js';
import { detalhesDaCasa } from './casa-detalhes.js';

const C = { mud: 0xd4c4a3, piso: 0xb9a186, patio: 0xc4b99f, pedra: 0xc8bba2, madeira: 0x9c7a58, ocre: 0xb47a53, linho: 0xe7d4b1, brasa: 0x6d3826, barro: 0xb4643c, preto: 0x2a1d15, telha: 0x9a6c5a };
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 14);
const AMPH = [[0, 0], [.06, .02], [.16, .25], [.22, .55], [.2, .8], [.1, .9], [.07, 1.05], [.1, 1.08], [0, 1.08]];

export const CASA = { x: 0, z: 0, y: 0, g: null, avo: null, itens: [] };
// mundo ← local
const W = (lx, lz) => [CASA.x + lx, CASA.z + lz];

export function construirCasa(scene) {
  const L = LOC.house;
  CASA.x = L.x; CASA.z = L.z;
  const b = footprintBase(L.x, L.z, 18, 16);
  CASA.y = b.hi;
  const g = new THREE.Group(); g.position.set(L.x, b.hi, L.z); scene.add(g); CASA.g = g;
  const bt = new Batch(), paredes = new Batch();
  const caixa = (B, w, h, d, x, y0, z, c) => B.box(x, y0, z, w, h, d, 0, c);
  const parede = (w, d, x, z, h = 3.4) => { caixa(paredes, w, h, d, x, .2, z, C.mud); addOBB(CASA.x + x, CASA.z + z, w / 2, d / 2, 0, 'casa'); };

  // base de pedra (desce até o terreno mais baixo), piso e pátio
  caixa(bt, 18, .35 + (b.hi - b.lo), 16, 0, -(b.hi - b.lo) - .2, 0, C.pedra);
  caixa(bt, 16.4, .08, 14.4, 0, .14, 0, C.piso);
  caixa(bt, 10.8, .10, 7.1, 2.3, .19, 0, C.patio);
  addPiso(CASA.x - 9, CASA.x + 9, CASA.z - 8, CASA.z + 8, CASA.y + .29);

  // paredes externas: portão de 4,6 m a leste, para a rua
  parede(18, .55, 0, -8); parede(18, .55, 0, 8); parede(.55, 16, -9, 0);
  parede(.55, 5.7, 9, -5.15); parede(.55, 5.7, 9, 5.15);
  caixa(bt, .8, .55, 4.6, 9, 3.125, 0, C.madeira);                           // verga (não bloqueia a câmera: evita corte brusco no portão)
  for (const z of [-2.3, 2.3]) caixa(bt, .7, 3.2, .25, 9, 0, z, C.madeira);  // batentes
  // divisões internas (portas abertas para o pátio)
  parede(.48, 2.65, -3.4, -2.35, 2.6); parede(.48, 2.65, -3.4, 2.35, 2.6);
  parede(8, .48, -5.0, -4.0, 2.5); parede(5.3, .48, 6.2, -4.0, 2.5);
  parede(8, .48, -5.0, 4.0, 2.5); parede(5.3, .48, 6.2, 4.0, 2.5);
  // quartos: camas de madeira e arca
  for (const [x, z] of [[-6.5, -5.7], [-6.5, 5.7]]) {
    caixa(bt, 2.5, .35, 1.3, x, .355, z, C.madeira); caixa(bt, 1.9, .15, 1.1, x, .705, z, C.linho); caixa(bt, .6, .24, 1.0, x - .7, .85, z, C.ocre);
  }
  caixa(bt, 1.6, 1.1, .8, -4.4, .2, 6.6, C.madeira);
  // cozinha: fogareiro com brasas, prateleira
  caixa(bt, 2.5, .75, 1.2, 5.4, .205, -6.2, C.pedra); addOBB(CASA.x + 5.4, CASA.z - 6.2, 1.25, .6, 0, 'fogareiro');
  caixa(bt, .85, .15, .75, 5.3, .965, -6.2, C.brasa);
  caixa(bt, 3, .17, .65, 5, 1.915, -7.35, C.madeira);
  // pátio: bacia de água, banco, colunas
  addCirc(CASA.x + .5, CASA.z + .1, 1.0, 'bacia');
  caixa(bt, 2.6, .26, .7, 4.6, .32, 2.15, C.madeira);
  for (const z of [-2.9, 2.9]) { caixa(bt, .36, 2.4, .36, -2.5, .2, z, C.pedra); addOBB(CASA.x - 2.5, CASA.z + z, .22, .22, 0, 'coluna'); }
  // mesa com pão e tábua
  caixa(bt, 2.3, .15, 1.35, 4.5, .955, -1.55, C.madeira);
  for (const x of [3.55, 5.45]) for (const z of [-2.0, -1.1]) caixa(bt, .16, .91, .16, x, .075, z, C.madeira);
  addOBB(CASA.x + 4.5, CASA.z - 1.55, 1.15, .675, 0, 'mesa');
  caixa(bt, .94, .055, .72, 4.85, 1.105, -1.55, C.madeira);

  const estat = bt.mesh(); g.add(estat);
  const pm = paredes.mesh(); g.add(pm); OCLUSORES.push(pm); // só as paredes bloqueiam a câmera; móveis, não

  // peças que não são caixas
  const add = (geo, cor, x, y, z, s = 1) => { const m = new THREE.Mesh(geo, lam(cor)); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  const amph = lathe(AMPH);
  add(amph, C.barro, 7, .3, -5.9, 1.3);                                  // pote de água da cozinha
  add(amph, C.barro, 5.3, .28, 6.2, 1.7); add(amph, C.preto, 7, .28, 6.0, 1.4); add(amph, C.ocre, 3.8, .28, 6.4, 1.6); // despensa
  add(amph, C.barro, 1.65, .3, 5.7, .85); add(amph, C.ocre, 10.45, .1, 3.2, 1.45).material = ceramicaPintada();                                      // pátio e portão
  add(new THREE.CylinderGeometry(.92, 1.0, .45, 20), C.pedra, .5, .49, .1);
  add(new THREE.CylinderGeometry(.8, .8, .06, 24), 0x6fa8c9, .5, .73, .1);
  add(new THREE.CylinderGeometry(.45, .37, .10, 18), C.barro, 3.97, 1.17, -1.52);
  add(new THREE.SphereGeometry(.16, 10, 8), 0xc99656, 4.83, 1.28, -1.55).scale.set(1.67, .70, 1.18); // pão
  const telhado = add(new THREE.BoxGeometry(6.0, .22, 2.6), C.telha, -6.0, 3.0, -6.2); telhado.rotation.x = .22;
  // modelos da versão estável (D-004), como no Nikos original
  colocarGLB('lowpoly/pithos_jar.glb', g, { x: 7.7, z: 4.2, y: .2, s: .75 }); addCirc(CASA.x + 7.7, CASA.z + 4.2, .6, 'pithos');
  colocarGLB('comida/cheese.glb', g, { x: 4.3, z: -1.95, y: 1.11, s: .32 });
  for (let i = 0; i < 2; i++) colocarGLB('comida/onion.glb', g, { x: 5.35 + i * .18, z: -1.95, y: 1.11, s: .28 });

  // o avô, no pátio
  const avo = criarFigura({ tunic: 0xcfc0a0, himation: 0x6a6a64, beard: true, hair: 0xbdb6aa, skin: 0xb4865f });
  avo.g.position.set(3.2, .29, -1.6); avo.g.rotation.y = Math.atan2(9 - 3.2, 0 + 1.6); g.add(avo.g);
  addCirc(...W(3.2, -1.6), .4, 'avo');
  CASA.avo = avo;

  detalhesDaCasa(g, CASA.x, CASA.z);   // azeitonas, lamparina, esteira, banquinhos e a mesa do jantar (Fase 8.1)
  construirFamilia(g, CASA.x, CASA.z);   // mãe, avó, filha, crianças e trabalhadoras (do original)

  // objetos da missão de Héstia (aparecem só na etapa de coleta)
  CASA.itens = [
    item(g, 'lenha', 'a lenha', 7.0, -2.7, gi => { for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .9, 6), lam(0x6b4a2e)); c.position.set((i % 2) * .14 - .07, .1 + Math.floor(i / 2) * .13, 0); c.rotation.z = Math.PI / 2; gi.add(c); } }),
    item(g, 'hidria', 'a hídria com água', 1.7, 2.7, gi => { const m = new THREE.Mesh(amph, lam(C.barro)); m.scale.setScalar(.75); gi.add(m); }),
    item(g, 'panela', 'a panela de barro', -1.7, -2.4, gi => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.28, .22, .32, 12), lam(0x8a4e2e)); p.position.y = .16; gi.add(p);
      const a = new THREE.Mesh(new THREE.TorusGeometry(.27, .03, 6, 16).rotateX(Math.PI / 2), lam(0x6e3c22)); a.position.y = .32; gi.add(a);
    })
  ];
  return CASA;
}

let brilho = null;
function texBrilho() {
  if (brilho) return brilho;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,176,1)'); gr.addColorStop(1, 'rgba(255,240,176,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (brilho = new THREE.CanvasTexture(c));
}
function item(parent, id, nome, lx, lz, montar) {
  const gi = new THREE.Group(); gi.position.set(lx, .3, lz); parent.add(gi); montar(gi);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrilho(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.scale.setScalar(1.4); gl.position.y = .5; gi.add(gl);
  gi.visible = false;
  const [x, z] = W(lx, lz);
  return { id, nome, x, z, g: gi, pego: false };
}

// pontos usados pela missão (mundo)
export const pontoCasa = (lx, lz) => W(lx, lz);
