// Tochas e lamparinas de rua, trazidas do Nikos 1.0 (pedido do professor, 16/12/2026). Teste, só com ?tochas=teste.
// Poste, bacia, chama, brilho e mancha de luz no chão, cada um desenhado de uma vez (sem luzes de verdade, para não pesar).
// São montadas na primeira vez que anoitece; quem manda nelas é a hora do céu (ceu.js).
import { pointInPoly } from '../util.js';
import { D, LOC, Hg, riverDist } from './planta.js';
import { canStand } from './colisao.js';
import { pontoCasa } from './casa-nikos.js';

const LIGADO = new URLSearchParams(location.search).get('tochas') === 'teste';
let g = null, chama, brilho, poca;

// no leito de alguma rua (inclusive a que cruza): ali não se planta poste
function noLeito(x, z) {
  return D.roads.some(r => r.points.some((b, i) => {
    if (!i) return false;
    const a = r.points[i - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < (r.width || 3) / 2;
  }));
}

function lugares() {
  const L = [];
  const por = (x, z, rua) => {
    if (!canStand(x, z) || riverDist(x, z) < 2.2 || noLeito(x, z)) return;
    const [px, pz] = pontoCasa(14, 0); if (Math.hypot(px - x, pz - z) < 10) return;   // diante do portão de casa ficam só as duas tochas da porta
    if (rua && !pointInPoly(x, z, D.wall)) return;
    if (L.some(p => Math.hypot(p[0] - x, p[1] - z) < 7)) return;
    L.push([x, z]);
  };
  // lugares importantes primeiro
  L.push(pontoCasa(10.6, 2.7), pontoCasa(10.6, -2.7));
  const P = LOC.parthenon;
  if (P) for (const s of [-1, 1]) { por(P.x + 25, P.z + s * 6); por(P.x - 25, P.z + s * 7); }
  if (D.pnyx_i) { const [bx, bz] = D.pnyx_i.bema; por(bx + 4, bz - 3); por(bx - 3, bz + 4); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; por(-35 + Math.cos(a) * 30, -22 + Math.sin(a) * 26); }
  // ao longo das ruas, um lado e depois o outro
  for (const rua of D.roads) {
    const passo = rua.type === 'main' ? 16 : 21;
    let falta = passo / 2, lado = 1;
    for (let i = 1; i < rua.points.length; i++) {
      const a = rua.points[i - 1], b = rua.points[i], c = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = falta;
      for (; t < c; t += passo, lado = -lado) {
        const ux = (b[0] - a[0]) / c, uz = (b[1] - a[1]) / c;
        for (const s of [lado, -lado]) {
          const antes = L.length, af = (rua.width || 3) / 2 + .2;
          por(a[0] + ux * t - uz * af * s, a[1] + uz * t + ux * af * s, true);
          if (L.length > antes) break;
        }
      }
      falta = t - c;
    }
  }
  return L;
}

function montar(scene) {
  const L = lugares(), n = L.length;
  g = new THREE.Group(); g.name = 'tochas'; g.userData.quantas = n;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(.25, 'rgba(255,170,70,.6)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
  x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
  const luz = new THREE.CanvasTexture(c);
  const soma = { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending };
  const poste = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .08, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2e }), n);
  const bacia = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .1, .18, 10), new THREE.MeshLambertMaterial({ color: 0x8a6a2f }), n);
  chama = new THREE.InstancedMesh(new THREE.ConeGeometry(.13, .42, 7), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0 }), n);
  poca = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...soma, map: luz, color: 0xff9a50, polygonOffset: true, polygonOffsetFactor: -2 }), n);
  const o = new THREE.Object3D(), cima = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3(), p = new Float32Array(n * 3);
  L.forEach(([x, z], i) => {
    const y = Hg(x, z), por = (m, h) => { o.position.set(x, y + h, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
    o.quaternion.identity();
    por(poste, 1.1); por(bacia, 2.25); por(chama, 2.52);
    p.set([x, y + 2.55, z], i * 3);
    nor.set(Hg(x - 1, z) - Hg(x + 1, z), 2, Hg(x, z - 1) - Hg(x, z + 1)).normalize();   // a mancha deita no declive
    o.quaternion.setFromUnitVectors(cima, nor); por(poca, .12);
  });
  const pontos = new THREE.BufferGeometry(); pontos.setAttribute('position', new THREE.BufferAttribute(p, 3));
  brilho = new THREE.Points(pontos, new THREE.PointsMaterial({ ...soma, size: 2.6, map: luz, color: 0xffc070 }));
  g.add(poste, bacia, chama, poca, brilho);
  g.traverse(m => { m.frustumCulled = false; m.raycast = () => { }; });
  scene.add(g);
}

export function atualizarTochas(scene, hora) {
  if (!LIGADO) return;
  const k = Math.max(0, Math.min(1, hora - .75));   // acendem no fim do entardecer
  if (!g) { if (k < .01) return; montar(scene); }
  const t = performance.now() / 1000;
  chama.material.opacity = k; chama.visible = brilho.visible = poca.visible = k > .01;
  brilho.material.opacity = k * (.85 + Math.sin(t * 9) * .08);
  poca.material.opacity = k * .6 * (1 + Math.sin(t * 7) * .04);
}
