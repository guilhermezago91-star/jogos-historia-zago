// Monumento dos Heróis Epônimos, segundo docs/referencia/"Infográfico do Monumento dos Heróis Epônimos.png" (D-095).
// Lote da Planta C: 3 × 12 u (comprido de norte a sul). Pedestal de mármore com as dez estátuas de bronze, seis quadros caiados
// (leukomata) do lado leste, onde fica o ponto de leitura, e a cerca baixa de madeira em volta. Quadros e cerca são hipótese.
import { LOC, FP } from './planta.js';
import { addOBB, groundY, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, fundirMalhas } from '../motor/assets.js';
import { COR, novaObra } from './agora-obra.js';

const AVISOS = [   // grego e português como na prancha
  [['ΝΟΜΟΣ', 'ΠΡΟΤΑΣΙΣ'], 'Projeto de lei'], [['ΣΤΡΑΤΕΙΑ', 'ΚΛΗΣΙΣ'], 'Convocação militar'],
  [['ΔΗΜΟΣΙΟΝ', 'ΟΦΕΙΛΕΤΩΝ', 'ΚΑΤΑΛΟΓΟΣ'], 'Lista de devedores'], [['ΨΗΦΙΣΜΑ'], 'Decreto'],
  [['ΑΓΓΕΛΜΑΤΑ'], 'Notícias'], [['ΑΛΛΑ', 'ΔΗΜΟΣΙΑ'], 'Outros avisos públicos']
];
const BRONZE = new THREE.MeshStandardMaterial({ color: 0x5b6248, metalness: .45, roughness: .42, emissive: 0x16180c });

export function montarHerois(scene, AGORA) {
  const { x, z } = LOC.eponymous, f = FP.eponymous, y0 = groundY(x, z);
  const xp = x - .42, len = 10.2, topo = y0 + 1.2;
  const O = novaObra();

  // pedestal: degrau, soco, corpo com juntas, moldura e tampo
  O.box('pedra', xp, y0 - .2, z, 1.66, .34, len + .3, COR.calcario);
  O.box('pedra', xp, y0 + .14, z, 1.46, .14, len + .14, COR.marmore);
  for (let i = 0; i < 8; i++) O.box('pedra', xp, y0 + .28, z - len / 2 + (i + .5) * len / 8, 1.28, .72, len / 8 - .014, i % 2 ? COR.marmore : 0xe9dfc9);
  O.box('pedra', xp, y0 + 1.0, z, 1.42, .1, len + .1, COR.marmore);
  O.box('pedra', xp, y0 + 1.1, z, 1.52, .1, len + .18, COR.marmore);
  for (let i = 0; i < 10; i++) O.box('pedra', xp, topo, z - 4.59 + i * 1.02, .6, .06, .6, COR.calcario);

  // quadros: dois esteios, travessas e o painel
  const xq = x + .92;
  for (let i = 0; i < 6; i++) {
    const zq = z - 4.25 + i * 1.7;
    for (const s of [-1, 1]) O.box('madeira', xq, y0 - .1, zq + s * .74, .13, 1.92, .13, COR.madeira);
    for (const y of [.62, 1.7]) O.box('madeira', xq, y0 + y, zq, .1, .1, 1.52, COR.madeiraClara);
    O.box('liso', xq, y0 + .7, zq, .06, 1.02, 1.36, COR.branco);
  }

  // cerca baixa em volta do lote: mourões, duas travessas e xis
  const hx = f.width / 2 - .06, hz = f.depth / 2 - .06;
  const trecho = (ax, az, bx, bz) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.25));
    for (let i = 0; i <= n; i++) O.box('madeira', ax + (bx - ax) * i / n, y0 - .15, az + (bz - az) * i / n, .1, .92, .1, COR.madeiraEsc);
    for (const y of [.22, .66]) O.viga('madeira', [ax, y0 + y, az], [bx, y0 + y, bz], .06, COR.madeira);
    for (let i = 0; i < n; i++) {
      const p = [ax + (bx - ax) * i / n, az + (bz - az) * i / n], q = [ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n];
      O.viga('madeira', [p[0], y0 + .22, p[1]], [q[0], y0 + .66, q[1]], .045, COR.madeira);
      O.viga('madeira', [p[0], y0 + .66, p[1]], [q[0], y0 + .22, q[1]], .045, COR.madeira);
    }
  };
  trecho(x - hx, z - hz, x + hx, z - hz); trecho(x + hx, z - hz, x + hx, z + hz);
  trecho(x + hx, z + hz, x - hx, z + hz); trecho(x - hx, z + hz, x - hx, z - hz);
  const malhas = O.fechar(scene, 'herois', { oclui: false });
  OCLUSORES.push(...malhas.filter(m => m.name.endsWith('pedra')));
  AVISOS.forEach((a, i) => painel(scene, xq + .034, y0 + 1.21, z - 4.25 + i * 1.7, a));

  addOBB(x, z, f.width / 2, f.depth / 2, 0, 'eponymous');
  AGORA.predios.eponymous = { x, z, w: f.width, d: f.depth };

  // dez estátuas (três poses), viradas para o leste
  AGORA.heroisGLB = carregarGLBLocal('./modelos/agora/estatuas-agora.glb').then(({ scene: src }) => {
    const grupo = new THREE.Group(); grupo.name = 'herois-estatuas';
    const poses = ['heroi_a', 'heroi_b', 'heroi_c'].map(n => src.getObjectByName(n));
    for (let i = 0; i < 10; i++) {
      const o = poses[(i * 2 + Math.floor(i / 3)) % 3].clone(true);
      o.traverse(m => { if (m.isMesh) m.material = BRONZE; });
      o.position.set(xp, topo + .06, z - 4.59 + i * 1.02); o.rotation.y = Math.PI / 2; o.scale.setScalar(.92);
      grupo.add(o);
    }
    fundirMalhas(grupo); scene.add(grupo); AGORA.detalhes.push(grupo);   // somem de longe, como as outras estátuas
    return grupo;
  }).catch(e => console.warn('Estátuas dos heróis indisponíveis:', e.message));
}

function painel(scene, x, y, z, [grego, portugues]) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const c = cv.getContext('2d');
  c.fillStyle = '#f4efe2'; c.fillRect(0, 0, 256, 192);
  c.fillStyle = '#3a2a1c'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'bold 27px serif';
  grego.forEach((t, i) => c.fillText(t, 128, 30 + i * 32));
  c.fillRect(72, 30 + grego.length * 32 - 6, 112, 2);
  c.font = '23px serif'; c.fillText('(' + portugues + ')', 128, 162, 244);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.0), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(x, y, z); m.rotation.y = Math.PI / 2; m.name = 'herois-aviso'; scene.add(m);
}
