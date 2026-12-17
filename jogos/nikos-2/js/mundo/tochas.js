// Tochas do Nikos 1.0, trazidas para o 2.0 (pedido do professor, 16/12/2026). Ligadas por padrão; ?tochas=antigo desliga.
// Só nas portas e fracas (segundo pedido dele): presas na parede, ao lado da porta da casa de Nikos, dos prédios públicos da Ágora,
// das casas comuns que têm fachada com porta (a porta se acha com raios, na frente do modelo) e dos dois lados dos portões da muralha.
// São montadas na primeira vez que anoitece; quem manda nelas é a hora do céu (ceu.js). Sem luzes de verdade, para não pesar.
import { D, Hg } from './planta.js';
import { pointInPoly } from '../util.js';
import { LOTES } from './ceramico.js';
import { RESIDENCIAL_ESTADO } from './residencial.js';
import { Q022_ESTADO } from './quarteirao-experimental.js';
import { Q056_ESTADO } from './quarteirao-056.js';
import { OCLUSORES } from './colisao.js';
import { pontoCasa } from './casa-nikos.js';
import { AGORA } from './agora.js';

const LIGADO = new URLSearchParams(location.search).get('tochas') !== 'antigo';
let g = null, chama, brilho, poca, proxima = 0;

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

// Casas comuns (modelos H01 a H07, frente em +Z): a porta é o vão mais estreito da fachada; a tocha vai na parede ao lado dele.
function nasCasas(scene) {
  const raizes = [...(Q022_ESTADO.raizes || [])], T = [], ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
  scene.traverse(x => { if (/^H0\d_/.test(x.name) && !/^H0\d_/.test(x.parent.name)) raizes.push(x); });
  const caixa = new THREE.Box3(), t = new THREE.Box3(), inv = new THREE.Matrix4(), M = new THREE.Matrix4();
  for (const casa of raizes) {
    casa.updateWorldMatrix(true, true); inv.copy(casa.matrixWorld).invert(); caixa.makeEmpty();
    casa.traverse(m => { if (!m.isMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); caixa.union(t.copy(m.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld))); });
    const frente = caixa.max.z + 1.5;
    const raio = (x, y) => {
      o.set(x, y, frente).applyMatrix4(casa.matrixWorld); d.set(0, 0, -1).transformDirection(casa.matrixWorld);
      ray.set(o, d); ray.far = 6; return ray.intersectObject(casa, true)[0];
    };
    const xs = [], parede = [];
    for (let x = caixa.min.x + .1; x < caixa.max.x; x += .25) { const h = raio(x, 1.2); xs.push(x); parede.push(!!h && h.distance < 2.4); }
    let porta = null;
    for (let i = 0; i < xs.length; i++) {
      if (parede[i]) continue;
      let j = i; while (j + 1 < xs.length && !parede[j + 1]) j++;
      if (i > 0 && j < xs.length - 1 && j - i >= 2 && (!porta || j - i < porta[1] - porta[0])) porta = [i, j];
      i = j;
    }
    if (!porta) continue;
    for (const x of [xs[porta[0]] - .45, xs[porta[1]] + .45]) {
      const h = raio(x, 2.0); if (!h || h.distance > 2.6) continue;
      d.set(0, 0, -1).transformDirection(casa.matrixWorld); const m = Math.hypot(d.x, d.z);
      T.push({ x: h.point.x - d.x / m * .06, z: h.point.z - d.z / m * .06, y: h.point.y, n: [d.x / m, d.z / m] }); break;   // uma por porta
    }
  }
  // as casas do 0 A.D. no Cerâmico: uma no meio da fachada
  for (const c of LOTES.casas) {
    const [fx, fz] = c.f, x = c.x + fx * 6 - fz * 1.2, z = c.z + fz * 6 + fx * 1.2;
    o.set(x, Hg(x, z) + 2.0, z); d.set(-fx, 0, -fz); ray.set(o, d); ray.far = 12;
    const h = ray.intersectObjects(OCLUSORES, false)[0];
    if (h) T.push({ x: h.point.x + fx * .06, z: h.point.z + fz * .06, y: o.y, n: [-fx, -fz] });
  }
  return T;
}

// Portões da muralha: uma de cada lado do vão, por dentro e por fora, presas na pedra.
function nosPortoes(scene) {
  const alvos = scene.children.filter(x => x.name === 'muralha-0ad' || x.name === 'dipilo-0ad'), T = [];
  if (!alvos.length) return T;
  const ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), W = D.wall;
  for (const p of D.gates) {
    let ux = 1, uz = 0, perto = 1e9;   // direção do muro junto do portão
    for (let i = 0; i < W.length - 1; i++) {
      const a = W[i], b = W[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.min(Math.hypot(a[0] - p.x, a[1] - p.z), Math.hypot(b[0] - p.x, b[1] - p.z));
      if (m < perto) { perto = m; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; }
    }
    let nx = -uz, nz = ux;
    if (!pointInPoly(p.x + nx * 4, p.z + nz * 4, W)) { nx = -nx; nz = -nz; }   // n aponta para dentro da cidade
    for (const lado of [-1, 1]) for (const s of [-1, 1]) {
      for (let folga = .7; folga <= 3.2; folga += .5) {
        const k = s * (p.width / 2 + folga), dist = p.court ? p.court.profundidade + 8 : 9;
        const x = p.x + ux * k + nx * lado * dist, z = p.z + uz * k + nz * lado * dist;
        o.set(x, Hg(p.x, p.z) + 2.5, z); d.set(-nx * lado, 0, -nz * lado); ray.set(o, d); ray.far = dist + 1;
        const h = ray.intersectObjects(alvos, true)[0];
        if (!h || h.distance < dist - 5) continue;
        T.push({ x: h.point.x - d.x * .06, z: h.point.z - d.z * .06, y: o.y, n: [d.x, d.z] }); break;
      }
    }
  }
  return T;
}

// muda quando chega alguma coisa que ganha tocha (os modelos carregam aos poucos)
const prontos = scene => [RESIDENCIAL_ESTADO.pronto, Q022_ESTADO.pronto, Q056_ESTADO.pronto, LOTES.casas.length, scene.children.some(x => x.name === 'muralha-0ad'), scene.children.some(x => x.name === 'dipilo-0ad')].join();

function lugares(scene) {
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
  T.push(...nasCasas(scene), ...nosPortoes(scene));
  return T.filter((a, i) => !T.slice(0, i).some(b => Math.hypot(a.x - b.x, a.z - b.z) < .8));
}

function montar(scene) {
  const L = lugares(scene), n = L.length;
  g = new THREE.Group(); g.name = 'tochas'; g.userData.quantas = n; g.userData.onde = L; g.userData.prontos = prontos(scene);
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
  if (k > .01 && t > proxima) {   // de dois em dois segundos, confere se chegou casa ou muralha nova
    proxima = t + 2;
    if (g.userData.prontos !== prontos(scene)) { scene.remove(g); g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); montar(scene); }
  }
  chama.material.opacity = k; chama.visible = brilho.visible = poca.visible = k > .01;
  brilho.material.opacity = k * (.5 + Math.sin(t * 9) * .06);
  poca.material.opacity = k * .26 * (1 + Math.sin(t * 7) * .04);
}
