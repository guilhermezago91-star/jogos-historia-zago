// Barracas do mercado da ágora (lugar "market" da Planta C), para os recados da missão de Hermes.
// Mesa, postes, toldo de pano com caimento, listras e franjas (do original, stall()) e a mercadoria de cada vendedor (vasos, pães, peixes, figos).
// A praça central fica livre (agora_core). Fase 7.4: toldo e mercadoria recuperados do Nikos 1.0; posições e ids iguais (a missão de Hermes usa MERCADO).
import { LOC } from './planta.js';
import { groundY, addOBB } from './colisao.js';
import { carregarModeloEmbutido, colocarPeca } from '../motor/assets.js';
import { ceramicaPintada } from './ceramica-pintada.js';
import { Batch } from './geometria.js';

// barracas em fila, de frente para o oeste (para a praça)
const BARRACAS = [
  { id: 'oleiro', nome: 'Barraca de vasos', dz: -11, toldo: 0xb4643c },
  { id: 'padeiro', nome: 'Barraca de pães', dz: -5, toldo: 0xd9c08a },
  { id: 'peixe', nome: 'Barraca de peixe', dz: 1, toldo: 0x6f8fa0 },
  { id: 'figos', nome: 'Barraca de figos e azeitonas', dz: 7, toldo: 0x8a9a5a }
];
export const MERCADO = {};

// toldo de tecido: plano com caimento no meio e ondas leves, listras bege (canopyClothTexture do original); franja na borda da frente (lado da praça)
let PANO = null;
function texturaPano() {
  if (PANO) return PANO;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#efe1c6'; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#dec6a0' : '#f6e7ca'; c.fillRect(i * 16, 0, 16, 128); c.fillStyle = 'rgba(95,62,39,.065)'; c.fillRect(i * 16 + 1, 0, 1, 128); }
  return (PANO = new THREE.CanvasTexture(cv));
}
export function toldoPano(scene, bt, x, y, z, cor) {
  const g = new THREE.PlaneGeometry(2.4, 2.9, 10, 8); g.rotateX(-Math.PI / 2);
  const v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const px = v.getX(i), pz = v.getZ(i), sag = .16 * Math.sin(Math.PI * (px + 1.2) / 2.4) + .11 * Math.cos(Math.PI * pz / 2.9);
    v.setY(i, -sag + .05 * Math.sin(px * 4.3 + pz * 2.8));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cor, map: texturaPano(), roughness: 1, side: THREE.DoubleSide }));
  m.position.set(x + .5, y + 2.4, z); scene.add(m);
  bt.box(x - .7, y + 2.3, z, .07, .07, 2.95, 0, 0x7a5a3a);                                  // vara da frente
  for (let i = 0; i < 9; i++) bt.box(x - .72, y + 2.17, z - 1.3 + i * .325, .03, .13, .21, i % 2 ? .12 : -.12, cor);   // franja
}

// peças de barro (vaso e ânfora) por revolução, como as do original
const PERFIL_VASO = [[0, 0], [.12, .01], [.2, .12], [.2, .25], [.12, .38], [.09, .46], [.13, .52]].map(([r, h]) => new THREE.Vector2(r, h));
const PERFIL_ANFORA = [[0, 0], [.1, .02], [.2, .22], [.22, .46], [.17, .7], [.08, .86], [.1, .96], [.13, 1.0]].map(([r, h]) => new THREE.Vector2(r, h));
let VASO = null, ANFORA = null;
export const vaso = () => VASO || (VASO = new THREE.LatheGeometry(PERFIL_VASO, 12));
export const anforaGeo = () => ANFORA || (ANFORA = new THREE.LatheGeometry(PERFIL_ANFORA, 12));   // id → {x, z (vendedor), frente: [x, z] (onde Nikos para)}

export function construirMercado(scene) {
  const L = LOC.market, bx = L.x + 7, bt = new Batch();
  for (const b of BARRACAS) {
    const x = bx, z = L.z + b.dz, y = groundY(x, z);
    bt.box(x, y, z, 1.0, .85, 2.4, 0, 0x9c7a58);                                    // mesa
    for (const [ox, oz] of [[-.55, -1.25], [-.55, 1.25], [1.55, -1.25], [1.55, 1.25]]) bt.box(x + ox, y, z + oz, .1, 2.3, .1, 0, 0x7a5a3a);   // postes
    toldoPano(scene, bt, x, y, z, b.toldo);                          // toldo
    mercadoria(scene, b.id, x, y + .85, z);
    addOBB(x + .5, z, 1.1, 1.3, 0, 'barraca');
    MERCADO[b.id] = { x: x + 1.0, z, frente: [x - 1.8, z], nome: b.nome };
  }
  scene.add(bt.mesh());
}

function mercadoria(scene, id, x, y, z) {
  const bt = new Batch();
  const modelos = new THREE.Group();
  const comida = (nome, dx, dz, altura, s, rot = 0, inclinarZ = 0) =>
    colocarPeca('comida/' + nome + '.glb', null, modelos, { x: x + dx, y: altura, z: z + dz, s, rot, inclinarZ });
  const pedidos = [];
  const giro = i => (i * 2.399) % (Math.PI * 2);
  if (id === 'oleiro') {          // cinco vasos na mesa (figuras negras e vermelhas) e três ânforas no chão, ao lado
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(vaso(), ceramicaPintada(i % 2 === 1));
      m.position.set(x, y, z - 1 + i * .5);
      m.scale.setScalar(1.1);
      m.rotation.y = i;
      m.name = 'vaso-pintado-mercado';
      scene.add(m);
    }
    const ax = x + .24, az = z - 1.63;
    carregarModeloEmbutido('modelos/anfora_decorada.glb').then(({ scene: modelo }) => {
      modelo.position.set(ax, groundY(ax, az), az);
      modelo.scale.setScalar(.68);
      modelo.name = 'anfora-decorativa-original';
      scene.add(modelo);
    }).catch(e => console.warn('Ânfora decorativa:', e.message));

    const pecas = ['Amphora_Lidded', 'Vase_Wide', 'Bowl_1', 'Amphora_Tall', 'Oil_Lamp'];
    pecas.forEach((nome, i) => {
      const px = x - 1.4, pz = z - 1.5 + i * .82;
      colocarPeca('gregos/classical-pottery-set.glb', nome, scene, { x: px, y: groundY(px, pz), z: pz, s: .22 });
    });
    for (const [dx, dz, s] of [[.3, -1.45, 1.4], [1.0, 1.5, 1.3], [-.4, 1.55, 1.0]]) bt.parte(anforaGeo(), 0xb4643c, x + dx, y - .85, z + dz, { sx: s, sy: s, sz: s });
  } else if (id === 'padeiro') {
    for (let i = 0; i < 8; i++) pedidos.push(comida('loaf-round', -.26 + Math.floor(i / 4) * .41, -.95 + i % 4 * .51, y, .36, giro(i)));
    for (const dz of [-1.02, 1.02]) pedidos.push(comida('honey', .35, dz, y, .6));   // nove pães redondos em duas fileiras e dois potes de mel
    for (let i = 0; i < 9; i++) bt.parte(new THREE.SphereGeometry(.18, 8, 6), 0xc48a4a, x - .2 + Math.floor(i / 5) * .4, y + .1, z - 1.0 + (i % 5) * .5, { sx: 1.3, sy: .7 });
    for (let i = 0; i < 2; i++) bt.parte(new THREE.CylinderGeometry(.1, .09, .16, 8), 0xd9a93c, x + .3, y + .08, z - 1.1 + i * 2.2);
  } else if (id === 'peixe') {
    for (let i = 0; i < 7; i++) pedidos.push(comida('fish', -.26 + Math.floor(i / 4) * .4, -1 + i % 4 * .53, y, .75, Math.PI / 2 + .3 * (i % 2 ? 1 : -1), Math.PI / 2));
    pedidos.push(colocarPeca('gregos/classical-pottery-set.glb', 'Bowl_1', modelos, { x: x + .31, y, z: z + .91, s: .16 }));
    for (let i = 0; i < 9; i++) pedidos.push(comida('mussel', .31 + Math.cos(i * 2.4) * .13, .91 + Math.sin(i * 2.4) * .13, y + .12 + (i % 3) * .03, .55, giro(i)));      // oito peixes deitados e uma tigela de mexilhões
    for (let i = 0; i < 8; i++) bt.parte(new THREE.SphereGeometry(.17, 8, 6), 0x9aa3a6, x - .1 + Math.floor(i / 4) * .4, y + .07, z - 1.05 + (i % 4) * .55, { sx: 1.0, sy: .45, sz: 2.4, ry: .3 * (i % 2 ? 1 : -1) });
    bt.parte(new THREE.CylinderGeometry(.22, .15, .14, 10), 0x6a4a3a, x + .3, y + .07, z + .9);
  } else {                          // figos e azeitonas: vinte e duas bolinhas na mesa, e cachos de uvas no chão, na frente
    for (let i = 0; i < 22; i++) bt.parte(new THREE.SphereGeometry(.09, 6, 5), i % 2 ? 0x5a3550 : 0x4a5a2a, x - .2 + Math.floor(i / 11) * .35, y + .08, z - 1.3 + (i % 11) * .26);
    const itens = [['grapes', .5], ['grapes', .5], ['pear', .38], ['pear', .38], ['pear', .38], ['onion', .32], ['onion', .32], ['onion', .32],
      ['leek', .48], ['leek', .48], ['cabbage', .55], ['radish', .4], ['radish', .4], ['mushroom', .7], ['mushroom', .7]];
    itens.forEach(([nome, s], i) => {
      const dx = -1.13 - Math.floor(i / 8) * .43, dz = -1.44 + (i % 8) * .41;
      pedidos.push(comida(nome, dx, dz, groundY(x + dx, z + dz) + .02, s, giro(i)));
    });
    scene.add(bt.mesh());  // os figos e as azeitonas continuam expostos na mesa
    scene.add(modelos);
    return;
  }
  const reserva = bt.mesh();
  scene.add(reserva);
  if (pedidos.length) Promise.all(pedidos).then(pecas => {
    if (!pecas.every(Boolean)) return;
    scene.add(modelos);
    reserva.visible = false;
  });
}
