// Fonte pública (Fonte Sudeste), segundo docs/referencia/"Prancha da Fonte Sudeste de Atenas.png" (D-095).
// Lote da Planta C: 10 × 7 u, fachada para o norte, base 0,5, paredes 4,2 acima da base, cumeeira ~5,2 acima das paredes-base.
// Sala central seca, bacia de cada lado, bicas de cabeça de leão nas paredes laterais (como na planta e na vista interna).
import { LOC, FP } from './planta.js';
import { addOBB, addCirc, addPisoOBB, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { COR, novaObra, telhas, cumeeira, colunaDorica, salao } from './agora-obra.js';

const AGUA = [];   // texturas das bacias, para o brilho andar

export function montarFonte(scene, AGORA) {
  const { x, z } = LOC.fountain, f = FP.fountain, y0 = groundY(x, z);
  const hx = f.width / 2, hz = f.depth / 2;
  const zN = z - hz, zS = z + hz, yp = y0 + .5, yt = yp + 3.7;        // piso e topo das paredes (4,2 acima do chão)
  const xW = x - hx, xE = x + hx, E = .42, zCol = zN + .95;
  const O = novaObra();

  // base: dois degraus na frente e o embasamento de calcário
  O.cx('pedra', xW, xE, y0 - .3, y0 + .17, zN, zN + .3, COR.calcario);
  O.cx('pedra', xW, xE, y0 - .3, y0 + .34, zN + .3, zN + .6, COR.calcario);
  O.cx('pedra', xW, xE, y0 - .3, yp, zN + .6, zS, COR.calcarioEsc);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) O.box('pedra', xW + .9 + i * 1.02, yp, zN + .9 + j * .73, 1.0, .012, .71, (i + j) % 3 ? COR.calcario : 0xdfc9a6);

  // paredes (sul, leste e oeste): soco de blocos, faixa ocre pintada, reboco claro
  const parede = (x0, x1, z0, z1) => {
    O.cx('pedra', x0, x1, yp, yp + .45, z0, z1, COR.calcario);
    O.cx('reboco', x0, x1, yp + .45, yp + 1.5, z0, z1, COR.ocre);
    O.cx('reboco', x0, x1, yp + 1.5, yt, z0, z1, COR.reboco);
  };
  parede(xW, xE, zS - E, zS);
  parede(xW, xW + E, zN + .6, zS - E);
  parede(xE - E, xE, zN + .6, zS - E);
  for (const px of [xW + .26, xE - .26]) O.box('pedra', px, yp, zCol, .52, 3.7, .6, COR.calcario);   // antas na frente
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) O.box('pedra', xW + .5 + i + (s > 0 ? 0 : .02), yp + .02, s > 0 ? zS + .012 : zS - E - .012, .97, .4, .025, COR.calcario);

  // quatro colunas dóricas na fachada e duas atrás, na beira das bacias
  const colunas = [-4.3, -1.75, 1.75, 4.3];
  for (const dx of colunas) colunaDorica(O, x + dx, yp, zCol, 3.3, .34, COR.calcario);
  for (const dx of [-1.6, 1.6]) colunaDorica(O, x + dx, yp, zS - 1.55, 3.3, .28, COR.calcario);

  // madeiramento: arquitrave, tirantes, pendurais e caibros
  O.cx('madeira', xW, xE, yp + 3.3, yp + 3.7, zCol - .24, zCol + .24, COR.madeira);
  for (let i = 0; i < 21; i++) O.box('madeira', xW + .25 + i * .475, yp + 3.42, zN + .66, .18, .2, .2, COR.madeiraClara);
  const yBeiral = yt + .02, yCume = yt + 1.3;
  for (const px of [xW + .3, x - 1.75, x + 1.75, xE - .3]) {
    O.cx('madeira', px - .11, px + .11, yt - .24, yt, zCol, zS - E, COR.madeira);
    O.cx('madeira', px - .09, px + .09, yt, yCume - .2, z - .09, z + .09, COR.madeiraClara);
    for (const [za, s] of [[zN + .1, 1], [zS - .1, -1]]) O.viga('madeira', [px, yBeiral - .08, za], [px, yCume - .12, z - s * .1], .15, COR.madeiraClara);
  }
  O.cx('madeira', xW, xE, yCume - .28, yCume - .08, z - .11, z + .11, COR.madeiraEsc);
  // empenas laterais (triângulo de reboco)
  const tri = new THREE.Shape(); tri.moveTo(-hz, 0); tri.lineTo(hz, 0); tri.lineTo(0, 1.26); tri.closePath();
  const empena = new THREE.ExtrudeGeometry(tri, { depth: E, bevelEnabled: false }); empena.translate(0, 0, -E / 2).rotateY(Math.PI / 2);
  for (const px of [xW + E / 2, xE - E / 2]) O.parte('reboco', empena, COR.reboco, px, yt, z);

  // bacias: parapeitos de calcário com capeamento, fundo escuro e água
  const zb0 = zN + 1.5, zb1 = zS - E, hAg = yp + .52;
  for (const s of [-1, 1]) {
    const xa = x + s * 1.75, xb = x + s * (hx - E), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), xi = s > 0 ? x0 : x1 - .3;
    O.cx('pedra', xi, xi + .3, yp, yp + .68, zb0, zb1, COR.calcario);
    O.cx('pedra', xi - .04, xi + .34, yp + .68, yp + .8, zb0 - .04, zb1, COR.marmore);
    for (const [a, b] of [[zb0, zb0 + .3], [zb1 - .16, zb1]]) {
      O.cx('pedra', x0, x1, yp, yp + .68, a, b, COR.calcario);
      O.cx('pedra', x0 - .02, x1 + .02, yp + .68, yp + .8, a - .03, b + .03, COR.marmore);
    }
    O.cx('liso', x0 + .05, x1 - .05, yp + .02, yp + .08, zb0 + .1, zb1 - .1, 0x46675f);
    agua(scene, (x0 + x1) / 2 + s * .14, hAg, (zb0 + zb1) / 2, x1 - x0 - .34, zb1 - zb0 - .34);
    addOBB((x0 + x1) / 2, (zb0 + zb1) / 2, (x1 - x0) / 2 + .03, (zb1 - zb0) / 2 + .02, 0, 'fonte-bacia', [-1e9, yp + .9]);
  }
  // banco de pedra no fundo
  O.cx('pedra', x - 1.3, x + 1.3, yp + .42, yp + .54, zS - E - .55, zS - E, COR.marmore);
  for (const dx of [-1.1, 0, 1.1]) O.box('pedra', x + dx, yp, zS - E - .28, .2, .42, .45, COR.calcario);

  const malhas = O.fechar(scene, 'fonte');
  const R = xW - .25, S = xE + .25;
  const cobertura = telhas(scene, 'fonte', [
    [[R, yCume, z], [S, yCume, z], [R, yBeiral, zN - .05], [S, yBeiral, zN - .05]],
    [[R, yCume, z], [S, yCume, z], [R, yBeiral, zS + .35], [S, yBeiral, zS + .35]]
  ]);
  const OT = novaObra(); cumeeira(OT, [R, yCume + .08, z], [S, yCume + .08, z]);
  const [capas] = OT.fechar(scene, 'fonte-cumeeira', { oclui: false });
  AGORA.telhados.push({ id: 'fountain', mesh: cobertura, materiais: [cobertura.material, capas.material], x0: xW - .2, x1: xE + .2, z0: zN - .2, z1: zS + .2, tetoY: yt });

  // colisões e pisos
  addOBB(x, zS - E / 2, hx, E / 2, 0, 'fonte-parede');
  for (const s of [-1, 1]) {
    addOBB(x + s * (hx - E / 2), (zN + zS) / 2, E / 2, hz, 0, 'fonte-parede');
    addOBB(x + s * (hx - .26), zCol, .26, .3, 0, 'fonte-anta');
  }
  for (const dx of colunas) addCirc(x + dx, zCol, .34, 'fonte-coluna');
  for (const dx of [-1.6, 1.6]) addCirc(x + dx, zS - 1.55, .28, 'fonte-coluna');
  addOBB(x, zS - E - .28, 1.3, .28, 0, 'fonte-banco', [-1e9, yp + .6]);
  addPisoOBB(x, zN + .15, hx, .16, 0, y0 + .17);
  addPisoOBB(x, zN + .45, hx, .16, 0, y0 + .34);
  addPisoOBB(x, (zN + .6 + zS) / 2, hx, (zS - zN - .6) / 2, 0, yp);
  salao({ x0: xW + E, x1: xE - E, z0: zCol, z1: zS - E, cam: { dist: 4.4, pitch: .3 } });

  AGORA.fonteGLB = bicasEJarros(scene, { x, z, hx, E, yp, hAg, zS, zN });
  AGORA.entradas.fonte = { fora: [x, zN - 3], porta: [x, zCol], dentro: [x, z + .4] };
  AGORA.predios.fountain = { x, z, w: f.width, d: f.depth };
  return malhas;
}

// água: plano translúcido com ondulação desenhada em canvas
function agua(scene, x, y, z, w, d) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#4f93a6'; c.fillRect(0, 0, 64, 64);
  c.strokeStyle = 'rgba(214,244,250,.55)'; c.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) { const a = (i * 29) % 64, b = (i * 47) % 64; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 6, b - 3, a + 13, b + 1); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.6, d / 1.6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .86, roughness: .2, emissive: 0x0c2a34 }));
  m.name = 'fonte-agua'; m.position.set(x, y, z); scene.add(m); AGUA.push(t);
}
export function atualizarFonte(t) { for (const a of AGUA) a.offset.set(t * .015, Math.sin(t * .5) * .02); }

// bicas de cabeça de leão (Blender, modelos/agora/estatuas-agora.glb) com o fio d'água, e hídrias e ânforas já usadas no jogo
function bicasEJarros(scene, { x, z, hx, E, yp, hAg, zS, zN }) {
  const xBica = hx - E - .02, yb = yp + 1.55, zb = z + .9;
  const fio = new THREE.MeshBasicMaterial({ color: 0xcfeaf2, transparent: true, opacity: .75 });
  for (const s of [-1, 1]) {
    const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + s * (xBica - .46), yb - .2, zb),
      new THREE.Vector3(x + s * (xBica - .92), yb - .18, zb), new THREE.Vector3(x + s * (xBica - 1.04), hAg, zb));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 14, .032, 6), fio));
  }
  const leoes = carregarGLBLocal('./modelos/agora/estatuas-agora.glb').then(({ scene: src }) => {
    const leao = src.getObjectByName('leao');
    for (const s of [-1, 1]) {
      const o = leao.clone(true);
      o.name = 'fonte-leao'; o.position.set(x + s * xBica, yb, zb); o.rotation.y = -s * Math.PI / 2; o.scale.setScalar(2.15);
      o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setHex(0xc4a56f); m.material.emissive.setHex(0x1c150c); } });
      scene.add(o);
    }
  });
  const barro = new THREE.MeshLambertMaterial({ color: COR.barro, emissive: 0x3a1a08 });
  const jarros = [['ancient_greek_jar', [[-hx + .95, zN + 1.05, .95], [hx - .95, zN + 1.05, .95]]], ['greek_jar', [[-.85, zS - E - .28 - z, .5], [.75, zS - E - .28 - z, .44]]]];
  const vasos = jarros.map(([arquivo, pontos], k) => carregarGLBLocal(`./modelos/jogo/objetos/${arquivo}.glb`).then(({ scene: src }) => {
    const caixa = new THREE.Box3().setFromObject(src), c = caixa.getCenter(new THREE.Vector3());
    for (const [dx, pz, alt] of pontos) {
      const g = new THREE.Group(), o = src.clone(true);
      o.traverse(m => { if (m.isMesh) m.material = barro; });
      o.position.set(-c.x, -caixa.min.y, -c.z); g.add(o);
      const wz = k === 0 ? pz : z + pz;
      g.position.set(x + dx, k === 0 ? yp : yp + .54, wz); g.scale.setScalar(alt / (caixa.max.y - caixa.min.y)); g.name = 'fonte-vaso';
      scene.add(g);
      if (k === 0) addCirc(x + dx, wz, .34, 'fonte-anfora');
    }
  }));
  return Promise.all([leoes, ...vasos]).catch(e => console.warn('Detalhes da fonte:', e.message));
}
