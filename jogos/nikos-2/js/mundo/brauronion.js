// Santuário de Ártemis Braurônia (D-119), quadro 5 da prancha da Acrópole: pórtico em U aberto para o norte, pátio, oferendas e o cavalo
// de Troia de bronze. Substitui o recinto pequeno da D-060.
// Documentado: o pórtico com duas alas, sem templo; o culto; as roupas oferecidas (inventários do século IV a.C.); o cavalo de Estrongilião
// (base IG I³ 895) e os heróis espiando (Pausânias 1.23.8). Hipótese: cores, telhado, móveis, objetos expostos e o lugar exato do cavalo.
// Cavalo: modelo próprio, docs/modelagem/cavalo-troia.py → modelos/acropole/cavalo-troia.glb.
import { Hg, LOC } from './planta.js';
import { addOBB, addCirc, addPiso } from './colisao.js';
import { novaObra, paredeFiadas, cobrirAguas, colunaDorica, salao, COR } from './agora-obra.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { texPano } from './familia.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { CAM } from '../jogador/camera.js';
import { P } from '../estado.js';

const X0 = 31.6, X1 = 49.4, Z0 = 88.4, Z1 = 98.6;   // volta externa: 17,8 × 10,2 u
const AL = 3.3, ZC = 95.2, E = .3;                  // largura das alas, linha das colunas do pórtico sul, paredes
const ALT = 3.0, PISO = .1, VERMELHO = 0x93392e, REBOCO = 0xd6c6a8, T = 'brauronion';
const XO = X0 + AL, XL = X1 - AL, XM = (X0 + X1) / 2;
export const BRAURONION = { cavalo: [XM, 91.7], patio: [XM, 94], teto: [], pessoas: [], modelo: null };

export function construirBrauronion(scene) {
  const y = Hg(LOC.parthenon.x, LOC.parthenon.z), yp = y + PISO, topo = y + ALT, O = novaObra(), C = novaObra();
  const solido = (x0, x1, z0, z1, tag = T) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, tag);

  // ---------- pisos das alas e do pórtico ----------
  for (const [a, b, c, d] of [[X0, XO, Z0, ZC], [XL, X1, Z0, ZC], [X0, X1, ZC, Z1]]) { O.cx('liso', a, b, y - .1, yp, c, d, 0x8f8163); addPiso(a, b, c, d, yp); }
  for (let x = X0 + 1.5; x < X1 - .5; x += 1.5) O.box('liso', x, yp - .05, (ZC + Z1) / 2, .025, .053, Z1 - ZC, 0x6c614c);
  for (const x of [(X0 + XO) / 2, (XL + X1) / 2]) for (let z = Z0 + 1.4; z < ZC; z += 1.4) O.box('liso', x, yp - .05, z, AL, .053, .025, 0x6c614c);

  // ---------- paredes de fora: pedra por fora, estuque com barra vermelha por dentro ----------
  const parede = (x0, x1, z0, z1, lado) => {
    paredeFiadas(O, x0, x1, y, topo, z0, z1, y); solido(x0, x1, z0, z1);
    const f = .03, pele = (a, b, cor) => {
      if (lado === 'x+') O.cx('liso', x1, x1 + f, a, b, z0, z1, cor); else if (lado === 'x-') O.cx('liso', x0 - f, x0, a, b, z0, z1, cor);
      else if (lado === 'z+') O.cx('liso', x0, x1, a, b, z1, z1 + f, cor); else O.cx('liso', x0, x1, a, b, z0 - f, z0, cor);
    };
    pele(yp, yp + 1.0, VERMELHO); pele(yp + 1.0, topo, REBOCO);
  };
  parede(X0, X0 + E, Z0, Z1, 'x+'); parede(X1 - E, X1, Z0, Z1, 'x-'); parede(X0 + E, X1 - E, Z1 - E, Z1, 'z-');
  parede(X0 + E, XO, Z0, Z0 + E, 'z+'); parede(XL, X1 - E, Z0, Z0 + E, 'z+');             // pontas das alas, ao norte

  // ---------- colunas dóricas em volta do pátio e pilares pintados nas quinas ----------
  const hc = ALT - PISO - .36, col = (x, z) => { colunaDorica(O, x, yp, z, hc, .17, COR.calcario, { alt: .75, cor: VERMELHO }); addCirc(x, z, .17, T + '-coluna'); };
  const pilar = (x, z) => { O.box('liso', x, yp, z, .42, 1.0, .42, VERMELHO); O.box('liso', x, yp + 1.0, z, .4, hc - 1.12, .4, 0xd2c6ad); O.box('liso', x, yp + hc - .12, z, .52, .12, .52, 0xc9bca2); solido(x - .2, x + .2, z - .2, z + .2, T + '-coluna'); };
  const n = 5, passo = (XL - XO + .4) / (n + 1), xa = XO - .2, xb = XL + .2, zf = ZC + .2;
  for (let i = 1; i <= n; i++) col(xa + passo * i, zf);
  for (const x of [xa, xb]) { pilar(x, zf); for (const z of [91.9, 93.65]) col(x, z); pilar(x, 90.15); }
  for (const x of [xa, xb]) { const [a, b] = [x - .2, x + .2]; O.cx('liso', a, b, yp, yp + 1, Z0 + E, 89.95, VERMELHO); O.cx('liso', a, b, yp + 1, topo, Z0 + E, 89.95, REBOCO); solido(a, b, Z0, 89.95); }
  const viga = (x0, x1, z0, z1) => { O.cx('liso', x0, x1, topo - .36, topo, z0, z1, 0xc9bca2); O.cx('liso', x0 - .03, x1 + .03, topo - .12, topo - .05, z0 - .03, z1 + .03, VERMELHO); };
  viga(xa - .2, xb + .2, zf - .2, zf + .2); for (const x of [xa, xb]) viga(x - .2, x + .2, 89.95, zf - .2);

  // ---------- madeiramento e telhado em U, com as águas se encontrando nas quinas ----------
  for (let x = X0 + .8; x < X1 - .4; x += 1.05) C.box('madeira', x, topo - .16, (zf + Z1) / 2, .14, .16, Z1 - zf, COR.madeiraEsc);
  for (const x of [(X0 + XO) / 2, (XL + X1) / 2]) for (let z = Z0 + .7; z < ZC; z += 1.05) C.box('madeira', x, topo - .16, z, AL - .2, .16, .14, COR.madeiraEsc);
  for (const [a, b, c, d] of [[X0 + .05, X1 - .05, ZC, Z1 - .05], [X0 + .05, XO, Z0 + .05, ZC], [XL, X1 - .05, Z0 + .05, ZC]]) C.cx('madeira', a, b, topo, topo + .05, c, d, COR.madeira);
  const b = .4, yb = topo + .06, yr = topo + 1.15, p = (x, z, h = yb) => [x, h, z];
  const xe0 = X0 - b, xe1 = X1 + b, ze1 = Z1 + b, zn = Z0 - b, xi0 = XO + b, xi1 = XL - b, zi = ZC - b;
  const cx0 = (xe0 + xi0) / 2, cx1 = (xe1 + xi1) / 2, cz = (ze1 + zi) / 2, zq = zn + (xi0 - xe0) / 2;
  const A = p(cx0, cz, yr), B = p(cx1, cz, yr), N0 = p(cx0, zq, yr), N1 = p(cx1, zq, yr);
  const SO = p(xe0, ze1), SE = p(xe1, ze1), NO = p(xe0, zn), NE = p(xe1, zn), I0 = p(xi0, zi), I1 = p(xi1, zi), J0 = p(xi0, zn), J1 = p(xi1, zn);
  const aguas = [[A, B, SO, SE], [A, B, I0, I1], [N0, A, NO, SO], [N0, A, J0, I0], [N0, N0, NO, J0], [N1, B, NE, SE], [N1, B, J1, I1], [N1, N1, J1, NE]];
  const teto = cobrirAguas(C, scene, T, aguas, [[A, B], [N0, A], [N1, B], [A, SO], [B, SE], [N0, NO], [N0, J0], [N1, NE], [N1, J1]]);
  teto.name = 'Pórtico do Brauronion';
  const forros = C.fechar(scene, T + '-teto');
  BRAURONION.teto = [teto, ...forros];

  oferendas(scene, O, yp, solido);

  // ---------- pátio: altar pequeno e a base do cavalo ----------
  const [hx, hz] = BRAURONION.cavalo, base = (w, d, y0, h, cor) => O.box('liso', hx, y + y0, hz, w, h, d, cor);
  base(3.9, 1.75, -.1, .26, 0xaea187); base(3.55, 1.4, .16, .07, 0xb3a78c); base(3.4, 1.25, .23, .62, 0xb9ad92); base(3.55, 1.4, .85, .1, 0xa99d83);
  solido(hx - 1.95, hx + 1.95, hz - .88, hz + .88, T + '-cavalo');
  const ax = 44.6, az = 89.6;
  O.box('liso', ax, y - .1, az, 1.15, .24, .95, 0xb5a88e); O.box('liso', ax, y + .14, az, .85, .62, .65, 0xbfb196); O.box('liso', ax, y + .76, az, 1.02, .12, .8, 0xc9bca2); solido(ax - .57, ax + .57, az - .47, az + .47, T + '-altar');
  for (let i = 0; i < 14; i++) O.parte('liso', new THREE.SphereGeometry(.05, 6, 5), [0xb8473a, 0xe6dcc2, 0xc99a3e][i % 3], ax + Math.cos(i * 2.4) * .26 * Math.sqrt(i / 14), y + .91, az + Math.sin(i * 2.4) * .2 * Math.sqrt(i / 14));
  O.fechar(scene, 'Brauronion');

  carregarGLBLocal('modelos/acropole/cavalo-troia.glb').then(({ scene: src }) => {
    const o = src.getObjectByName('cavalo') || src, g = o.clone(); g.name = 'Cavalo de Troia de bronze';
    g.position.set(hx + .12, y + .95, hz); g.rotation.set(0, -Math.PI / 2, 0); g.scale.setScalar(.9);   // olha para oeste; a portinhola fica para o norte, de frente para quem chega
    g.traverse(m => { if (!m.isMesh) return; const t = m.material; t.map.encoding = THREE.LinearEncoding; t.map.needsUpdate = true; t.color.setScalar(1.25); t.metalness = .3; t.roughness = .4; t.emissive.setHex(0x1c1207); t.needsUpdate = true; });
    scene.add(g); BRAURONION.modelo = g;
  }).catch(e => console.warn('Cavalo de bronze não carregado (fica a base):', e && e.message));

  // ---------- pessoas: mãe e filha trazem uma roupa dobrada para a sacerdotisa ----------
  const por = (o, x, z, yy, olhar, esc, tarefa) => {
    const f = criarFigura(o); f.g.position.set(x, yy, z); f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z); f.g.scale.setScalar(esc); scene.add(f.g);
    f.x = x; f.z = z; f.longe = 50; if (tarefa) f.tarefa = t => tarefa(f, t); addCirc(x, z, .28, T + '-pessoa'); registrarNpc(f); BRAURONION.pessoas.push(f); return f;
  };
  por({ dress: true, tunic: 0xf0e9da, veil: 0xc9a24a }, 41.5, 96.75, yp, [40, 96.5], 1, (f, t) => { f.arms[0].rotation.x = f.arms[1].rotation.x = -.95 + Math.sin(t * 1.1) * .06; });
  const mae = por({ dress: true, tunic: 0x7a5568, veil: 0xd9cbb0 }, 39.9, 96.5, yp, [41.5, 96.75], 1, f => { f.arms[0].rotation.x = f.arms[1].rotation.x = -1.05; });
  por({ dress: true, tunic: 0xd9a441, hair: 0x2e2018 }, 39.35, 97.15, yp, [41.5, 96.75], .7, f => { f.arms[0].rotation.x = -.25; });
  const dobrada = new THREE.Mesh(new THREE.BoxGeometry(.4, .12, .28), new THREE.MeshLambertMaterial({ color: 0xb8473a })); dobrada.position.set(0, 1.14, .46); mae.g.add(dobrada);

  // telhado some e a câmera sobe quando Nikos está sob o pórtico (como na D-117)
  const cam = { dist: 4.4, pitch: .85 };
  salao({ x0: X0 + E, x1: X1 - E, z0: ZC + .1, z1: Z1 - E, cam, aviso: 'SANTUÁRIO DE ÁRTEMIS BRAURÔNIA · a deusa das meninas e das mulheres no parto' });
  salao({ x0: X0 + E, x1: XO - .1, z0: Z0 + E, z1: ZC + .1, cam }); salao({ x0: XL + .1, x1: X1 - E, z0: Z0 + E, z1: ZC + .1, cam });
}

// Roupas penduradas e dobradas, caixas, espelhos de bronze, figurinhas de barro e fusos: o que os inventários e as escavações citam.
function oferendas(scene, O, yp, solido) {
  const zp = Z1 - E - .08;
  // vara de madeira na parede do fundo, com os vestidos
  for (const [a, b] of [[35.6, 39.6], [41.6, 45.6]]) {
    O.viga('madeira', [a, yp + 2.12, zp - .12], [b, yp + 2.12, zp - .12], .06, COR.madeira);
    for (const x of [a + .05, (a + b) / 2, b - .05]) O.box('madeira', x, yp + 2.06, zp - .04, .06, .1, .2, COR.madeiraEsc);
  }
  const PANOS = [['#d9a441', '#7b2f3a'], ['#e9dfc8', '#4d2a55'], ['#8c4a3a', '#e0cfa0'], ['#e6dcc2', '#2f4a6a'], ['#5f7a86', '#e9dcc0'], ['#e9dfc8', '#8c3b2a']];
  [36.3, 37.6, 38.9, 42.3, 43.6, 44.9].forEach((x, i) => {
    const g = new THREE.PlaneGeometry(1.0, 1.5, 26, 8), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) {          // vestido pendurado: mangas em cima, cintura marcada e pregas até a barra
      const u = q.getX(k) / .5, v = (.75 - q.getY(k)) / 1.5, larg = v < .2 ? 1 - v * .6 : .72 + .3 * Math.max(0, v - .35);
      q.setX(k, u * .5 * larg); q.setZ(k, (Math.sin(u * 15 + i) * .035 + Math.sin(u * 6 + i * 2) * .02) * (.35 + v)); q.setY(k, q.getY(k) - Math.abs(u) ** 2 * .06 * (1 - v));
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texPano(...PANOS[i]), side: THREE.DoubleSide, emissive: 0x181208 }));
    m.position.set(x, yp + 1.36, zp - .2); m.rotation.y = Math.PI; m.name = 'roupa oferecida'; scene.add(m);
  });
  const mesa = (x, z, w, d) => {
    O.box('madeira', x, yp + .68, z, w, .07, d, COR.madeiraClara);
    for (const a of [-1, 1]) for (const c of [-1, 1]) O.box('madeira', x + a * (w / 2 - .07), yp, z + c * (d / 2 - .07), .07, .68, .07, COR.madeira);
    solido(x - w / 2, x + w / 2, z - d / 2, z + d / 2, T + '-mesa');
  };
  const dobra = (x, yy, z, cores) => cores.forEach((c, i) => O.box('liso', x, yy + i * .07, z, .42 - i * .02, .065, .3 - i * .015, c));
  const caixa = (x, yy, z) => {   // caixa aberta, com a roupa dentro
    for (const [a, c, w, d] of [[0, -.17, .62, .04], [0, .17, .62, .04], [-.29, 0, .04, .34], [.29, 0, .04, .34]]) O.box('madeira', x + a, yy, z + c, w, .26, d, COR.madeira);
    O.box('madeira', x, yy, z, .6, .03, .36, COR.madeiraEsc); dobra(x, yy + .08, z, [0xe6dcc2, 0x8c4a3a, 0xd9a441]);
  };
  const espelho = (x, yy, z) => { O.parte('liso', new THREE.CylinderGeometry(.13, .13, .015, 22), 0xb08d3e, x, yy + .42, z, { rx: Math.PI / 2 - .12 }); O.parte('liso', new THREE.TorusGeometry(.13, .012, 6, 22), 0x7a5f2c, x, yy + .42, z, { rx: -.12 }); O.cil('liso', x, yy + .04, z, .012, .015, .27, 0x7a5f2c, 8); O.cil('liso', x, yy, z, .05, .07, .04, 0x7a5f2c, 14); };
  const figurinha = (x, yy, z, cor) => {   // mulher de terracota, de pé
    O.parte('liso', new THREE.CylinderGeometry(.035, .062, .2, 12), cor, x, yy + .1, z); O.parte('liso', new THREE.CylinderGeometry(.04, .036, .09, 10), cor, x, yy + .24, z);
    O.parte('liso', new THREE.SphereGeometry(.032, 10, 8), cor, x, yy + .32, z); O.parte('liso', new THREE.SphereGeometry(.026, 8, 6), 0x6b3520, x, yy + .34, z + .012);
    for (const l of [-1, 1]) O.parte('liso', new THREE.CylinderGeometry(.011, .014, .13, 6), cor, x + l * .045, yy + .22, z - .02, { rx: -.5, rz: l * .25 });
  };
  // ala oeste: caixas e roupas dobradas; ala leste: espelhos, figurinhas e fusos
  mesa(X0 + E + .42, 92.4, .55, 2.6); const xo = X0 + E + .42, yt = yp + .75;
  for (const z of [91.6, 93.2]) { O.box('madeira', xo, yt, z, .44, .22, .62, COR.madeira); dobra(xo, yt + .22, z, [0xe6dcc2, 0x5f7a86, 0xb8473a]); }
  dobra(xo, yt, 92.4, [0xd9a441, 0xe6dcc2, 0x7a5568, 0xe6dcc2]);
  mesa(X1 - E - .42, 92.4, .55, 2.6); const xl = X1 - E - .42;
  [91.35, 91.7, 92.05, 92.4].forEach((z, i) => figurinha(xl + (i % 2 ? .1 : -.06), yt, z, [0xb5653c, 0xc07a4c, 0xa85a36][i % 3]));
  for (const z of [92.85, 93.25]) { O.parte('liso', new THREE.CylinderGeometry(.14, .14, .015, 22), 0xb08d3e, xl, yt + .40, z, { rz: Math.PI / 2 - .12 }); O.cil('liso', xl, yt + .04, z, .012, .015, .25, 0x7a5f2c, 8); O.cil('liso', xl, yt, z, .05, .07, .04, 0x7a5f2c, 14); }
  // fundo do pórtico: bancos baixos com caixas abertas, espelho e figurinhas, no meio das roupas
  mesa(40.6, zp - .3, 1.5, .46); caixa(40.2, yt, zp - .3); espelho(40.75, yt, zp - .3); figurinha(41.05, yt, zp - .32, 0xb5653c); figurinha(41.22, yt, zp - .24, 0xc07a4c);
}

// Sob o telhado, o forro e as telhas somem para a câmera ver de cima; em 1ª pessoa, ficam.
export function atualizarBrauronion() {
  const x = P.x, z = P.z, dentro = !CAM.first && x > X0 && x < X1 && z > Z0 && z < Z1 && (z > ZC || x < XO || x > XL);
  for (const m of BRAURONION.teto) m.visible = !dentro;
}
