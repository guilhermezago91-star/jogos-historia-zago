// Santuário de Zeus Polieu (D-118), quadro 8 da prancha da Acrópole: recinto aberto e irregular a nordeste do Partenon, com muro baixo,
// altar com os grãos, casa de culto simples a sudoeste, oliveira e um cercado para os animais.
// Documentado: o culto, a festa (Dipólia) e o rito do boi e do machado (Pausânias 1.24.4 e 1.28.10); os cortes na rocha neste lado.
// Hipótese: muro, casa, altar, cercado e oliveira. A morte do boi não é encenada: ele aparece vivo, e o machado, em repouso.
import { Hg, LOC } from './planta.js';
import { addOBB, addCirc, OCLUSORES } from './colisao.js';
import { novaObra, paredeFiadas, telhadoQuatroAguas, colunaDorica, COR } from './agora-obra.js';
import { plantar } from './flora-corredor.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { criarVivoNoMundo } from './vivos-novos.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';

// muro: volta completa a partir do lado norte do portão (portão a oeste, de frente para o Grande Altar)
const MURO = [[94.8, 63.4], [95, 61], [98.2, 60.5], [101.4, 61.1], [104.6, 62.6], [107.6, 65.2], [106.6, 69.4], [104.9, 69.4], [104.9, 71], [103.4, 71], [103.4, 72.4], [94.8, 72.4], [94.8, 65.6]];
const ALT_MURO = 1.45, ESP = .4, VERMELHO = 0x93392e, REBOCO = 0xd6c6a8, T = 'zeus-polieu';
export const ZEUS_POLIEU = { altar: [101.6, 67.4], portao: [94.8, 64.5], boi: null, pessoas: [] };

export function construirZeusPolieu(scene) {
  const y = Hg(LOC.parthenon.x, LOC.parthenon.z), O = novaObra(), [ax, az] = ZEUS_POLIEU.altar;

  // ---------- muro baixo, em três fiadas de pedras desencontradas e capa ----------
  const TOM = [0xc9bca2, 0xbfb196, 0xd2c6ad, 0xb8a98c];
  MURO.slice(0, -1).forEach(([x0, z0], s) => {
    const [x1, z1] = MURO[s + 1], L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    O.box('liso', (x0 + x1) / 2, y - .1, (z0 + z1) / 2, L + ESP * .8, ALT_MURO + .1, ESP - .05, 0x8d8068, ry);
    for (let k = 0; k < 4; k++) {
      const n = Math.max(1, Math.round(L / .85)), w = L / n, desl = k % 2 ? w / 2 : 0;
      for (let i = 0; i <= n; i++) {
        const p = Math.max(-ESP * .4, i * w - desl), q = Math.min(L + ESP * .4, (i + 1) * w - desl); if (q - p < .12) continue;
        O.box('liso', x0 + ux * (p + q) / 2, y + k * .34 + .01, z0 + uz * (p + q) / 2, q - p - .025, .32, ESP + ((i + k) % 3) * .02, TOM[(i * 3 + k * 5 + s) % 4], ry);
      }
    }
    O.box('liso', (x0 + x1) / 2, y + 1.36, (z0 + z1) / 2, L + ESP, .1, ESP + .12, 0xb5a88e, ry);
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, L / 2 + ESP * .4, ESP / 2, -ry, T);
  });
  for (const z of [63.35, 65.65]) { O.box('liso', 94.8, y - .1, z, .56, 2.0, .56, 0xc4b79c); O.box('liso', 94.8, y + 1.9, z, .7, .14, .7, 0xb5a88e); addOBB(94.8, z, .28, .28, 0, T); }   // pilares do portão

  // ---------- altar de Zeus: degrau, corpo e tampo; em cima, a cevada e o trigo ----------
  const bloco = (w, d, y0, h, cor) => O.box('liso', ax, y + y0, az, w, h, d, cor);
  bloco(2.5, 1.8, -.05, .2, 0xb5a88e); bloco(1.95, 1.2, .15, .14, 0xc9bca2); bloco(1.75, 1.0, .29, .56, 0xbfb196); bloco(2.0, 1.24, .85, .13, 0xc9bca2);
  for (const l of [-.36, 0, .36]) O.box('liso', ax + l * 1.5, y + .33, az + .505, .02, .48, .012, 0x8d8068);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 90), px = ax + Math.cos(a) * r * .62, pz = az + Math.sin(a) * r * .34;
    O.parte('liso', new THREE.SphereGeometry(.052, 5, 4), [0xc99a3e, 0xb9842c, 0xd9b261][i % 3], px, y + .99 + (1 - r) * .12, pz, { sy: .7 });
  }
  addOBB(ax, az, 1.05, .7, 0, T + '-altar');

  // ---------- casa de culto, a sudoeste, aberta para o altar (leste) ----------
  const X0 = 95.3, X1 = 98.5, Z0 = 68.2, Z1 = 71.95, E = .28, topo = y + 2.85, yp = y + .12, pf = (...p) => paredeFiadas(O, ...p, y);
  O.cx('liso', X0, X1 + .25, y - .1, yp, Z0, Z1, 0xa5987d);
  pf(X0, X0 + E, y, topo, Z0, Z1); pf(X0 + E, X1, y, topo, Z0, Z0 + E); pf(X0 + E, X1, y, topo, Z1 - E, Z1);
  const faixa = (x0, x1, z0, z1) => { O.cx('liso', x0, x1, yp, yp + .95, z0, z1, VERMELHO); O.cx('liso', x0, x1, yp + .95, topo, z0, z1, REBOCO); };
  faixa(X0 + E, X0 + E + .03, Z0 + E, Z1 - E); faixa(X0 + E, X1 - .02, Z0 + E, Z0 + E + .03); faixa(X0 + E, X1 - .02, Z1 - E - .03, Z1 - E);
  for (const z of [Z0 + E / 2, Z1 - E / 2]) O.box('liso', X1 + .015, yp, z, .03, .95, E, VERMELHO);
  const zm = (Z0 + Z1) / 2, hc = 2.85 - .12 - .34;
  for (const d of [-.62, .62]) colunaDorica(O, X1 - .2, yp, zm + d, hc, .16, COR.calcario);
  O.cx('liso', X1 - .4, X1, topo - .34, topo, Z0 + E, Z1 - E, 0xc9bca2); O.cx('liso', X1, X1 + .035, topo - .1, topo - .04, Z0 + E, Z1 - E, VERMELHO);
  for (let z = Z0 + .5; z < Z1 - .3; z += .62) O.box('madeira', (X0 + X1) / 2, topo - .2, z, X1 - X0 - .3, .16, .12, COR.madeiraEsc);
  O.cx('madeira', X0 + .1, X1 - .1, topo - .04, topo, Z0 + .1, Z1 - .1, COR.madeira);
  const xm = (X0 + X1) / 2, teto = telhadoQuatroAguas(O, scene, T, { x0: X0 - .3, x1: X1 + .42, z0: Z0 - .35, z1: Z1 + .3, y: topo, alto: 1.05, ra: [xm, zm - .5], rb: [xm, zm + .5] });
  teto.name = T + '-telhado';
  addOBB(xm, zm, (X1 - X0) / 2, (Z1 - Z0) / 2, 0, T + '-casa');   // só se olha de fora: a sala é rasa
  // dentro: mesa com bacia de bronze e jarros de água; cestos de grãos no chão
  O.box('madeira', 96.7, yp + .62, zm, .6, .07, 1.7, COR.madeiraClara);
  for (const a of [-.22, .22]) for (const c of [-.76, .76]) O.box('madeira', 96.7 + a, yp, zm + c, .07, .62, .07, COR.madeira);
  O.cil('liso', 96.7, yp + .69, zm, .16, .3, .14, COR.bronze, 18);
  for (const [z, r] of [[zm - .55, .15], [zm + .56, .16]]) { O.parte('liso', new THREE.SphereGeometry(r, 12, 9), COR.barro, 96.7, yp + .69 + r * 1.05, z, { sy: 1.2 }); O.cil('liso', 96.7, yp + .69 + r * 2.1, z, r * .6, r * .5, .1, 0x8a4a2c); }
  for (const z of [Z0 + .75, Z1 - .75]) { O.cil('liso', 97.75, yp, z, .2, .25, .3, 0xa87c48, 16); O.parte('liso', new THREE.SphereGeometry(.22, 12, 6), 0xc99a3e, 97.75, yp + .28, z, { sy: .4 }); }

  // ---------- o machado do rito, em repouso sobre uma pedra ----------
  const mx = 101.2, mz = 70.5, ym = y + .5;
  O.box('liso', mx, y - .05, mz, 1.35, .48, .62, 0xbfb196); O.box('liso', mx, y + .43, mz, 1.5, .07, .74, 0xc9bca2);
  O.parte('madeira', new THREE.CylinderGeometry(.026, .032, 1.15, 8), COR.madeira, mx, ym + .06, mz, { rz: Math.PI / 2 });
  const lamina = new THREE.Shape(); lamina.moveTo(-.05, -.05); lamina.quadraticCurveTo(-.06, -.2, -.17, -.3); lamina.quadraticCurveTo(0, -.36, .17, -.3); lamina.quadraticCurveTo(.06, -.2, .05, -.05); lamina.closePath();
  for (const r of [0, Math.PI]) O.parte('liso', new THREE.ExtrudeGeometry(lamina, { depth: .035, bevelEnabled: false, curveSegments: 8 }), 0x8f7238, mx + .42, ym + (r ? .078 : .042), mz, { rx: r ? -Math.PI / 2 : Math.PI / 2 });
  O.box('liso', mx + .42, ym + .02, mz, .12, .08, .12, 0x7a5f2c);
  addOBB(mx, mz, .72, .35, 0, T + '-pedra');

  // ---------- cercado dos animais, a leste, com cocho e palha ----------
  const cerca = [[103.9, 63.7], [103.9, 66.6], [106.6, 66.6]];
  cerca.slice(0, -1).forEach(([x0, z0], s) => {
    const [x1, z1] = cerca[s + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .95);
    for (let i = s ? 1 : 0; i <= n; i++) O.cil('madeira', x0 + (x1 - x0) * i / n, y - .1, z0 + (z1 - z0) * i / n, .05, .065, 1.2, COR.madeiraEsc, 7);
    for (const h of [.42, .86]) O.viga('madeira', [x0, y + h, z0], [x1, y + h + .03, z1], .07, COR.madeira);
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + .06, Math.abs(z1 - z0) / 2 + .06, 0, T + '-cerca');
  });
  O.box('madeira', 105.4, y + .22, 64.3, 1.1, .08, .42, COR.madeira); for (const d of [-.19, .19]) O.box('madeira', 105.4, y + .28, 64.3 + d, 1.1, .22, .05, COR.madeiraClara);
  for (const d of [-.42, .42]) O.box('madeira', 105.4 + d, y - .02, 64.3, .08, .26, .4, COR.madeiraEsc);
  for (let i = 0; i < 26; i++) O.box('liso', 104.9 + (i * .37) % 1.2, y + .03 + (i % 4) * .035, 65.2 + (i * .23) % .9, .5, .025, .03, i % 2 ? 0xcaa75a : 0xb8923f, i * 1.3);
  O.fechar(scene, T);

  // ---------- oliveira (0 A.D., já usada no jogo) ----------
  const ox = 99.2, oz = 63.1;
  carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => plantar(scene, gl, [[ox, oz, 1, 2.1, y]], 4.2, 0x10160a)).catch(e => console.warn('Oliveira de Zeus Polieu não carregada:', e && e.message));
  addCirc(ox, oz, .5, T + '-oliveira');

  // ---------- o boi diante do altar e duas pessoas ----------
  criarVivoNoMundo(scene, 'bull', 101.9, 65.4, { s: .82, olhar: [ax, az], pasto: true, colisor: .75, tag: 'boi-de-zeus' }).then(v => {
    ZEUS_POLIEU.boi = v; if (!v) return;
    v.g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive.setHex(0x3a2213); } });   // pelo castanho: o preto do modelo some na luz do jogo
  });
  const por = (o, x, z, olhar, tarefa) => {
    const f = criarFigura(o); f.g.position.set(x, y, z); f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z); scene.add(f.g);
    f.x = x; f.z = z; f.longe = 50; f.tarefa = t => tarefa(f, t); addCirc(x, z, .3, T + '-pessoa'); registrarNpc(f); ZEUS_POLIEU.pessoas.push(f); return f;
  };
  por({ tunic: 0xf0e9da, himation: 0xe2d5b8, beard: true, hair: 0x8d867c }, 99.8, 67.6, [ax, az], (f, t) => { f.arms[1].rotation.x = -1.15 + Math.sin(t * 1.4) * .14; f.arms[0].rotation.x = -.2; });   // sacerdote espalha os grãos
  const moca = por({ dress: true, tunic: 0xd9cdb2, hair: 0x2e2018 }, 100.2, 69.1, [ax, az], f => { f.arms[0].rotation.x = f.arms[1].rotation.x = -1.0; });   // moça com o cesto de cevada
  const cesto = new THREE.Mesh(new THREE.CylinderGeometry(.22, .15, .16, 14), new THREE.MeshLambertMaterial({ color: 0xa87c48 })), graos = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 6), new THREE.MeshLambertMaterial({ color: 0xc99a3e }));
  cesto.position.set(0, 1.12, .44); graos.position.set(0, 1.18, .44); graos.scale.y = .35; moca.g.add(cesto, graos);
}
