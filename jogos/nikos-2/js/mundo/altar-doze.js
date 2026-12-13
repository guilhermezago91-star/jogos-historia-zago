// Altar dos Doze Deuses, segundo docs/referencia/"Prancha arquitetônica do Altar dos Doze Deuses.png" (D-095).
// Lote 5 × 5: recinto baixo de placas (ortóstatos) de calcarenito entre postes, entrada única a oeste, altar com volutas no
// meio, chão de terra batida, vasos votivos e, do lado de fora, a base de Leagros. Reconstrução hipotética.
import { LOC, FP } from './planta.js';
import { addOBB, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { COR, novaObra } from './agora-obra.js';

const PEDRA = 0xe6cd9e;
export const TOPO_ALTAR = .8;   // tampo do altar acima do chão (para a fumaça e as oferendas)

export function montarAltar(scene, AGORA) {
  const { x, z } = LOC.altar, f = FP.altar, y0 = groundY(x, z), h = f.width / 2 - .17;
  const O = novaObra();

  // chão de terra batida dentro do recinto
  O.cx('terra', x - h, x + h, y0 - .2, y0 + .025, z - h, z + h, 0x9c7a50);   // terra batida, mais escura que a praça
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = .4 + (i * .618 % 1) * 1.7;
    O.box('liso', x + Math.cos(a) * r, y0 + .02, z + Math.sin(a) * r, .05 + (i % 3) * .02, .02, .05, i % 2 ? 0x9d8563 : 0xb39a75, a);
  }

  // placas e postes: três lados inteiros e o oeste com o vão de 1,3 u no meio
  const poste = (px, pz) => {
    O.box('pedra', px, y0 - .1, pz, .34, 1.12, .34, PEDRA);
    O.box('pedra', px, y0 + 1.02, pz, .42, .09, .42, COR.marmore);
  };
  const placas = (ax, az, bx, bz) => {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), ns = Math.abs(bx - ax) < .01;
    const n = Math.max(1, Math.round(len / .95)), passo = len / n;
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + (i + .5) * passo;
      O.box('reboco', ns ? mx : mx + t, y0 - .1, ns ? mz + t : mz, ns ? .16 : passo - .025, .92, ns ? passo - .025 : .16, i % 2 ? PEDRA : 0xe0c592);
    }
    O.box('pedra', mx, y0 + .82, mz, ns ? .24 : len, .09, ns ? len : .24, COR.marmore);   // capeamento
    O.box('pedra', mx, y0, mz, ns ? .22 : len, .12, ns ? len : .22, COR.calcarioEsc);    // rodapé
  };
  const vao = .72;
  for (const [a, b] of [[-h, 0], [0, h]]) {
    placas(x + a, z - h, x + b, z - h); placas(x + a, z + h, x + b, z + h); placas(x + h, z + a, x + h, z + b);
  }
  placas(x - h, z - h, x - h, z - vao); placas(x - h, z + vao, x - h, z + h);
  for (const [px, pz] of [[-h, -h], [0, -h], [h, -h], [-h, h], [0, h], [h, h], [h, 0], [-h, -vao], [-h, vao]]) poste(x + px, z + pz);
  O.cx('pedra', x - h - .18, x - h + .18, y0 - .1, y0 + .06, z - vao + .17, z + vao - .17, COR.marmore);   // soleira

  // o altar: degrau, bloco, moldura, mesa e duas volutas (o lado comprido corre de norte a sul; as volutas olham para a entrada)
  O.box('pedra', x, y0, z, 1.15, .13, 1.75, COR.calcario);
  O.box('pedra', x, y0 + .13, z, .86, .47, 1.3, COR.marmore);
  O.box('pedra', x, y0 + .6, z, .96, .07, 1.4, COR.marmore);
  O.box('pedra', x, y0 + .67, z, .92, .13, 1.16, COR.marmore);
  for (const s of [-1, 1]) {
    const cz = z + s * .66, cy = y0 + .72;
    O.parte('liso', new THREE.CylinderGeometry(.14, .14, .94, 20), COR.marmore, x, cy, cz, { rz: Math.PI / 2 });
    for (const lado of [-1, 1]) {
      for (const [r, e] of [[.115, .016], [.062, .014]]) O.parte('liso', new THREE.TorusGeometry(r, e, 6, 22), 0xbda67c, x + lado * .475, cy, cz, { ry: Math.PI / 2 });
      O.parte('liso', new THREE.SphereGeometry(.028, 8, 6), 0xbda67c, x + lado * .48, cy, cz);
    }
  }
  // oferendas sobre a mesa: tigela, taça, ramo de oliveira, bolos de mel, frutas e o incensário
  const topo = y0 + TOPO_ALTAR;
  O.cil('liso', x - .05, topo, z - .28, .17, .09, .1, COR.barro, 14);
  O.cil('liso', x - .05, topo + .09, z - .28, .135, .135, .012, 0x5a1f2a, 14);
  O.cil('liso', x + .1, topo, z - .02, .055, .07, .09, COR.bronze, 10);
  for (let i = 0; i < 14; i++) O.parte('liso', new THREE.SphereGeometry(.06, 6, 4), i % 4 ? 0x5f7040 : 0x71834a, x - .1 + (i % 2) * .09, topo + .02, z + .14 + i * .028, { sx: .45, sy: .25, sz: 1.4, ry: (i % 2 ? .7 : -.7) });
  for (let i = 0; i < 3; i++) O.cil('liso', x - .25, topo, z - .1 + i * .19, .085, .095, .045, 0xc98a3a, 10);
  for (let i = 0; i < 4; i++) O.parte('liso', new THREE.SphereGeometry(.045, 6, 5), 0x5a3550, x + .22 + (i % 2) * .07, topo + .04, z + .2 + i * .05);
  // guirlanda na frente (oeste) e o vinho derramado no chão
  for (let i = 0; i <= 14; i++) {
    const t = i / 14 - .5, caida = .13 * (1 - 4 * t * t);
    O.parte('liso', new THREE.SphereGeometry(.052, 6, 5), i % 3 ? 0x5f7a3a : 0xe8c35a, x - .475, y0 + .52 - caida, z + t * 1.1);
  }
  O.cil('liso', x - 1.0, y0 + .02, z + .25, .32, .32, .012, 0x5a1f2a, 16);
  O.cil('liso', x + 1.75, y0 + .025, z + 1.7, .19, .13, .11, COR.barro, 14);   // tigela no canto sudeste

  // base de Leagros, fora, ao lado da entrada
  const bx = x - h - .8, bz = z + 1.35;
  O.box('pedra', bx, y0 - .05, bz, .72, .14, .9, COR.calcario);
  O.box('pedra', bx, y0 + .09, bz, .55, .5, .72, COR.marmore);
  O.box('pedra', bx, y0 + .59, bz, .66, .09, .84, COR.marmore);
  O.fechar(scene, 'altar');
  inscricao(scene, bx - .278, y0 + .36, bz);

  // colisões: placas (o vão fica livre), altar e base
  const baixo = [-1e9, y0 + 1.2];   // quem olha por cima (a câmera) não está dentro da parede
  addOBB(x, z - h, h + .17, .14, 0, 'altar-recinto', baixo); addOBB(x, z + h, h + .17, .14, 0, 'altar-recinto', baixo);
  addOBB(x + h, z, .14, h + .17, 0, 'altar-recinto', baixo);
  for (const s of [-1, 1]) addOBB(x - h, z + s * (h + vao) / 2, .14, (h - vao) / 2, 0, 'altar-recinto', baixo);
  addOBB(x, z, .52, .84, 0, 'altar-mesa', baixo);
  addOBB(bx, bz, .33, .42, 0, 'altar-leagros', baixo);

  vasosEOliveiras(scene, x, y0, z, h);
  AGORA.entradas.altar = { fora: [x - h - 1.6, z], porta: [x - h, z], dentro: [x - 1.45, z] };
  AGORA.predios.altar = { x, z, w: f.width, d: f.depth };
}

function inscricao(scene, x, y, z) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = '#5a4332'; c.font = '46px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ΛΕΑΓΡΟΣ', 128, 50);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.66, .25), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
  m.position.set(x, y, z); m.rotation.y = -Math.PI / 2; m.name = 'altar-leagros-inscricao'; scene.add(m);
}

// vasos votivos no canto noroeste e oliveiras atrás do recinto (norte e leste)
function vasosEOliveiras(scene, x, y0, z, h) {
  const barro = new THREE.MeshLambertMaterial({ color: COR.barro, emissive: 0x3a1a08 });
  const colocar = (arquivo, pontos, vaso) => carregarGLBLocal(`./modelos/${arquivo}.glb`).then(({ scene: src }) => {
    const caixa = new THREE.Box3().setFromObject(src), c = caixa.getCenter(new THREE.Vector3());
    for (const [px, pz, alt] of pontos) {
      const g = new THREE.Group(), o = src.clone(true);
      if (vaso) o.traverse(m => { if (m.isMesh) m.material = barro; });
      else o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive?.setHex(0x26301a); } });   // copa mais clara
      o.position.set(-c.x, -caixa.min.y, -c.z); g.add(o);
      g.position.set(px, vaso ? y0 + .02 : groundY(px, pz), pz); g.scale.setScalar(alt / (caixa.max.y - caixa.min.y));
      g.rotation.y = px * 1.3; g.name = vaso ? 'altar-vaso' : 'altar-oliveira'; scene.add(g);
    }
  });
  Promise.all([
    colocar('jogo/objetos/ancient_greek_jar', [[x - h + .45, z - h + .45, .78]], true),
    colocar('jogo/objetos/greek_jar', [[x - h + .95, z - h + .38, .48]], true),
    colocar('0ad/flora-trees-olive', [[x + 3.9, z - 2.6, 3.6], [x - 2.2, z - 4.4, 3.9], [x + 1.2, z - 4.8, 3.3], [x + 4.4, z + 1.2, 3.4]], false)
  ]).catch(e => console.warn('Detalhes do Altar dos Doze Deuses:', e.message));
}
