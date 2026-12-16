// Tochas do Nikos 1.0, trazidas para o 2.0 (pedido do professor, 16/12/2026). Ligadas por padrão; ?tochas=antigo desliga.
// Só nas portas e fracas (segundo pedido dele): presas na parede, ao lado da porta da casa de Nikos e das portas dos prédios públicos da Ágora.
// São montadas na primeira vez que anoitece; quem manda nelas é a hora do céu (ceu.js). Sem luzes de verdade, para não pesar.
import { Hg } from './planta.js';
import { OCLUSORES } from './colisao.js';
import { pontoCasa } from './casa-nikos.js';
import { AGORA } from './agora.js';

const LIGADO = new URLSearchParams(location.search).get('tochas') !== 'antigo';
let g = null, chama, brilho, poca;

// Cada porta vira [ponto de fora, direção para dentro, afastamentos laterais]. A parede se acha com um raio.
function portas() {
  const L = [];
  const por = (fora, para, lados, alcance = 7) => {
    const dx = para[0] - fora[0], dz = para[1] - fora[1], m = Math.hypot(dx, dz);
    if (m > .01) L.push({ fora, n: [dx / m, dz / m], lados, alcance });
  };
  por(pontoCasa(13, 0), pontoCasa(5, 0), [-2.75, 2.75]);
  const E = AGORA.entradas;
  for (const id of ['bouleuterio', 'heliaia', 'tolos', 'prytaneion', 'strategeion', 'moeda']) {
    const e = E[id]; if (e && e.fora && e.dentro) por(e.fora, e.dentro, id === 'prytaneion' ? [-2.3, 2.3] : [-1.5, 1.5]);
  }
  return L;
}

function lugares() {
  const ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), T = [];
  for (const { fora, n, lados, alcance } of portas()) {
    for (const s of lados) {
      const x = fora[0] - n[1] * s, z = fora[1] + n[0] * s;
      o.set(x, Hg(x, z) + 2.15, z); d.set(n[0], 0, n[1]); ray.set(o, d); ray.far = alcance;
      const hit = ray.intersectObjects(OCLUSORES, false)[0];
      if (!hit || hit.distance < .3) continue;   // sem parede ali: fica sem tocha
      T.push({ x: hit.point.x - n[0] * .06, z: hit.point.z - n[1] * .06, y: o.y, n });
    }
  }
  return T.filter((a, i) => !T.slice(0, i).some(b => Math.hypot(a.x - b.x, a.z - b.z) < .8));
}

function montar(scene) {
  const L = lugares(), n = L.length;
  g = new THREE.Group(); g.name = 'tochas'; g.userData.quantas = n; g.userData.onde = L;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,215,150,.9)'); gr.addColorStop(.3, 'rgba(255,165,70,.35)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
  x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
  const luz = new THREE.CanvasTexture(c);
  const soma = { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending };
  const cabo = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .03, .55, 6), new THREE.MeshLambertMaterial({ color: 0x5b3d24 }), n);
  chama = new THREE.InstancedMesh(new THREE.ConeGeometry(.075, .25, 7), new THREE.MeshBasicMaterial({ color: 0xffa538, transparent: true, opacity: 0 }), n);
  poca = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...soma, map: luz, color: 0xff9a50, polygonOffset: true, polygonOffsetFactor: -2 }), n);
  const q = new THREE.Object3D(), cima = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), p = new Float32Array(n * 3);
  L.forEach(({ x, z, y, n: [nx, nz] }, i) => {
    v.set(-nx * .5, 1, -nz * .5).normalize();   // o cabo se inclina para a rua
    q.quaternion.setFromUnitVectors(cima, v);
    q.position.set(x + v.x * .2, y + v.y * .2, z + v.z * .2); q.updateMatrix(); cabo.setMatrixAt(i, q.matrix);
    q.quaternion.identity();
    const cx = x + v.x * .52, cy = y + v.y * .52 + .07, cz = z + v.z * .52;
    q.position.set(cx, cy, cz); q.updateMatrix(); chama.setMatrixAt(i, q.matrix);
    p.set([cx, cy + .04, cz], i * 3);
    const px = x - nx * 1.3, pz = z - nz * 1.3;
    v.set(Hg(px - 1, pz) - Hg(px + 1, pz), 2, Hg(px, pz - 1) - Hg(px, pz + 1)).normalize();   // a mancha deita no declive
    q.quaternion.setFromUnitVectors(cima, v); q.position.set(px, Hg(px, pz) + .1, pz); q.updateMatrix(); poca.setMatrixAt(i, q.matrix);
  });
  const pontos = new THREE.BufferGeometry(); pontos.setAttribute('position', new THREE.BufferAttribute(p, 3));
  brilho = new THREE.Points(pontos, new THREE.PointsMaterial({ ...soma, size: 1.25, map: luz, color: 0xffb060 }));
  g.add(cabo, chama, poca, brilho);
  g.traverse(m => { m.frustumCulled = false; m.raycast = () => { }; });
  scene.add(g);
}

export function atualizarTochas(scene, hora) {
  if (!LIGADO) return;
  const k = Math.max(0, Math.min(1, hora - .75));   // acendem no fim do entardecer
  if (!g) { if (k < .01) return; montar(scene); }
  const t = performance.now() / 1000;
  chama.material.opacity = k; chama.visible = brilho.visible = poca.visible = k > .01;
  brilho.material.opacity = k * (.5 + Math.sin(t * 9) * .06);
  poca.material.opacity = k * .26 * (1 + Math.sin(t * 7) * .04);
}
