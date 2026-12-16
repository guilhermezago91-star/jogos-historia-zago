// Altar e estátua de Zeus Libertador (Eleutherios), diante da estoa dele (D-111). Lugar e colisão são os de antes; aparência hipotética.
// Altar de calcário com dois degraus, placas em pé, cornija e muretas nas pontas; em cima, o leito de cinzas e as oferendas do cartão.
// Estátua: modelo próprio em bronze, gerado por docs/modelagem/zeus-eleutherios.py.
import { LOC, FP } from './planta.js';
import { addOBB, addCirc, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { COR, novaObra } from './agora-obra.js';

const TONS = [0xead7b6, 0xe2cca6, 0xeedfc2, 0xdcc6a0], JUNTA = 0x8f7d60;
const TOPO = 1.3, PEDESTAL = 1.75;   // a oferenda de Nikos (missao/agora-atividades.js) conta com o tampo a 1,3 u

export function montarZeus(scene, AGORA) {
  const L = LOC.zeus_stoa, x = L.x + FP.zeus_stoa.width / 2 + 3.2, z = L.z, O = novaObra();
  altar(O, x, groundY(x, z), z);
  addOBB(x, z, .9, 1.3, 0, 'zeus-altar'); AGORA.predios.zeus_altar = { x, z, w: 1.8, d: 2.6 };

  const ze = z + 5.5, ye = groundY(x, ze);
  pedestal(O, x, ye, ze);
  addCirc(x, ze, 1.1, 'zeus-estatua');
  O.fechar(scene, 'zeus').forEach(m => m.material.color.setRGB(.80, .80, .86));   // tom de calcário: o sol do jogo estoura o bege claro

  AGORA.zeusGLB = carregarGLBLocal('./modelos/agora/zeus-eleutherios.glb').then(({ scene: src }) => {
    const g = src.clone(true); g.name = 'zeus-estatua';
    g.position.set(x, ye + PEDESTAL, ze); g.rotation.y = Math.PI / 2; g.scale.setScalar(1.38);   // olha para leste, para a praça
    g.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true;   // a cena não tem correção de gama: sem isto o bronze fica quase preto
      m.color.setScalar(1.25); m.metalness = .3; m.roughness = .4; m.emissive.setHex(0x1c1207); m.needsUpdate = true;
    });
    scene.add(g); AGORA.detalhes.push(g);   // some de longe, como as outras estátuas
    return g;
  }).catch(e => console.warn('Estátua de Zeus indisponível (fica só o pedestal):', e.message));
}

// fiada de blocos com juntas: nx × nz pedras sobre um miolo escuro
function fiada(O, x, y, z, w, h, d, nx, nz, passo) {
  O.box('reboco', x, y, z, w - .03, h - .006, d - .03, JUNTA);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
    O.box('reboco', x - w / 2 + (i + .5) * w / nx, y, z - d / 2 + (j + .5) * d / nz, w / nx - .012, h, d / nz - .012, TONS[(i * 3 + j * 5 + passo) % 4]);
}

function altar(O, x, y0, z) {
  fiada(O, x, y0 - .2, z, 1.8, .36, 2.6, 2, 3, 0);             // degraus
  fiada(O, x, y0 + .16, z, 1.62, .13, 2.42, 2, 3, 2);
  O.box('reboco', x, y0 + .29, z, 1.46, .08, 2.26, COR.calcarioEsc);
  fiada(O, x, y0 + .37, z, 1.36, .62, 2.16, 2, 3, 1);          // placas em pé
  O.box('reboco', x, y0 + .99, z, 1.46, .07, 2.26, COR.calcario);   // cornija, em três saliências
  O.box('reboco', x, y0 + 1.06, z, 1.56, .07, 2.36, COR.marmore);
  O.box('reboco', x, y0 + 1.13, z, 1.68, TOPO - 1.13, 2.48, COR.calcario);
  const topo = y0 + TOPO;
  for (const s of [-1, 1]) {                                    // muretas das pontas, com o topo em frontão baixo
    const zp = z + s * 1.15;
    O.box('reboco', x, topo, zp, 1.6, .12, .16, COR.calcario);
    const f = new THREE.Shape(); f.moveTo(-.8, 0); f.lineTo(.8, 0); f.lineTo(0, .2); f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: .16, bevelEnabled: false }); g.translate(0, 0, -.08);
    O.parte('reboco', g, COR.calcario, x, topo + .12, zp);
  }
  // leito de cinzas com tições, no meio
  O.box('liso', x, topo, z, .68, .025, .92, 0x6f675d);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, r = .06 + .34 * Math.sqrt(i / 26);
    O.parte('liso', new THREE.DodecahedronGeometry(.05 + (i % 3) * .018, 0), [0x3a3430, 0x8d867b, 0x59524a][i % 3], x + Math.cos(a) * r * .72, topo + .03, z + Math.sin(a) * r, { sy: .5, ry: a });
  }
  for (const [dx, dz, a] of [[-.1, .05, .5], [.12, -.08, -.7], [.02, .16, 1.5]]) O.box('liso', x + dx, topo + .05, z + dz, .46, .06, .07, 0x2e2621, a);
  // as oferendas do cartão: bolos de mel, figos, jarro de vinho e incensário (o lugar do bolo de Nikos fica livre)
  for (let i = 0; i < 3; i++) O.cil('liso', x + .28 + (i % 2) * .22, topo, z + .58 + i * .13, .10, .115, .055, 0xc98a3a, 14);
  O.cil('liso', x - .28, topo, z + .78, .20, .13, .05, COR.barro, 16);                                   // prato de figos
  for (let i = 0; i < 6; i++) O.parte('liso', new THREE.SphereGeometry(.052, 8, 6), 0x5a3550, x - .28 + Math.cos(i * 1.257) * (i < 5 ? .095 : 0), topo + (i < 5 ? .08 : .13), z + .78 + Math.sin(i * 1.257) * (i < 5 ? .095 : 0));
  const jarro = [[0, 0], [.06, 0], [.065, .02], [.115, .10], [.125, .17], [.095, .25], [.05, .30], [.048, .345], [.075, .38], [.06, .38], [.03, .34]].map(([r, y]) => new THREE.Vector2(r, y));
  O.parte('liso', new THREE.LatheGeometry(jarro, 16), COR.barro, x + .34, topo, z - .80);
  O.parte('liso', new THREE.TorusGeometry(.075, .014, 6, 14), COR.barro, x + .34, topo + .25, z - .68, { ry: Math.PI / 2 });
  O.cil('liso', x - .25, topo, z - .80, .03, .085, .16, COR.bronze, 12); O.cil('liso', x - .25, topo + .16, z - .80, .105, .05, .08, COR.bronze, 14);
  O.parte('liso', new THREE.ConeGeometry(.095, .12, 14), COR.bronze, x - .25, topo + .30, z - .80); O.parte('liso', new THREE.SphereGeometry(.02, 8, 6), COR.bronze, x - .25, topo + .37, z - .80);
  // guirlanda de folhas e flores na frente (leste), em duas curvas
  for (let c = 0; c < 2; c++) for (let i = 0; i <= 16; i++) {
    const t = i / 16 - .5, caida = .17 * (1 - 4 * t * t), flor = i % 4 === 2;
    O.parte('liso', new THREE.SphereGeometry(flor ? .048 : .058, 7, 5), flor ? 0xe8c35a : i % 2 ? 0x5f7a3a : 0x4f6a34, x + .70, y0 + .93 - caida, z - .5 + c + t, { sx: .7, sz: flor ? 1 : 1.35 });
  }
}

function pedestal(O, x, y0, z) {
  fiada(O, x, y0 - .2, z, 1.6, .38, 1.6, 2, 2, 1);
  O.box('reboco', x, y0 + .18, z, 1.42, .10, 1.42, COR.calcarioEsc);
  fiada(O, x, y0 + .28, z, 1.28, .56, 1.28, 2, 2, 0);
  fiada(O, x, y0 + .84, z, 1.28, .56, 1.28, 1, 1, 2);
  O.box('reboco', x, y0 + 1.40, z, 1.38, .09, 1.38, COR.calcario);
  O.box('reboco', x, y0 + 1.49, z, 1.52, PEDESTAL - 1.49, 1.52, COR.marmore);
}
