// Marcas do passeio (do Nikos original): anel no chão de cada cartão de lugar (laranja: ainda não lido; verde: lido) e
// selo sobre quem quer conversar ("…") ou tem uma pergunta ("?"), que vira "✓" depois.
// Custo: todos os anéis são uma malha instanciada só (1 chamada de desenho); cada selo é um sprite, mostrado só a menos de PERTO_SELO.
import { P } from '../estado.js';
import { camera } from '../motor/cena.js';
import { groundY } from '../mundo/colisao.js';
import { quandoMudar } from './descobertas.js';

const PERTO_SELO = 45, TELA_SELO = 8,   // TELA_SELO: mais perto da câmera que isto, o selo encolhe para não crescer na tela (D-196)
   COR_NOVO = new THREE.Color(0xf0a060), COR_LIDO = new THREE.Color(0x9fae5c);
let aneis = null;
export const selos = [];   // {s (sprite), x, z, tipo, feito}

function textura(txt, bg) {   // qMark do original
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); c.lineWidth = 8; c.strokeStyle = '#f4e7d3'; c.stroke();
  c.fillStyle = '#fff'; c.font = 'bold 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 64, 70);
  return new THREE.CanvasTexture(cv);
}
let MAT = null;
const mats = () => MAT || (MAT = {
  conversa: new THREE.SpriteMaterial({ map: textura('…', '#4f5f7a') }),
  pergunta: new THREE.SpriteMaterial({ map: textura('?', '#c8693a') }),
  feito: new THREE.SpriteMaterial({ map: textura('✓', '#6f7d3a') })
});

// lista: [{x, z, feito()}]; chamado uma vez, depois que todos os cartões existem
export function criarAneis(scene, lista) {
  const geo = new THREE.TorusGeometry(1.1, .08, 6, 32); geo.rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), lista.length), o = new THREE.Object3D();
  lista.forEach((a, i) => {
    const y = groundY(a.x,a.z);
    o.position.set(a.x, y + (a.pnyx ? .072 : .12), a.z);
    o.scale.setScalar(a.pnyx ? .59 : 1);
    o.quaternion.identity();
    if (a.pnyx) {
      const dx = groundY(a.x-.5,a.z) - groundY(a.x+.5,a.z);
      const dz = groundY(a.x,a.z-.5) - groundY(a.x,a.z+.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,1,dz).normalize());
    }
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    if (a.pnyx) a.passeio = o.matrix.clone();
  });
  scene.add(im); aneis = { im, lista };
  pintarAneis(); quandoMudar(pintarAneis);
}
// Durante a sessão os três marcadores da encosta ficam fora de quadro.
export function aneisDaPnyx(visiveis) {
  if (!aneis) return;
  const fora = new THREE.Matrix4().makeTranslation(0,-10000,0);
  aneis.lista.forEach((a,i) => { if (a.passeio) aneis.im.setMatrixAt(i,visiveis ? a.passeio : fora); });
  aneis.im.instanceMatrix.needsUpdate = true;
}
function pintarAneis() {
  if (!aneis) return;
  aneis.lista.forEach((a, i) => aneis.im.setColorAt(i, a.feito() ? COR_LIDO : COR_NOVO));
  aneis.im.instanceColor.needsUpdate = true;
}

// selo sobre a cabeça de uma pessoa; tipo 'conversa' ou 'pergunta'; feito() troca para ✓
export function criarSelo(scene, x, z, altura, tipo, feito) {
  const s = new THREE.Sprite(mats()[tipo]); s.position.set(x, groundY(x, z) + altura, z); s.scale.set(.7, .7, 1); s.renderOrder = 5;
  scene.add(s); selos.push({ s, x, z, tipo, feito });
  return s;
}
export function atualizarMarcadores() {
  const M = mats();
  for (const e of selos) {
    const v = Math.hypot(P.x - e.x, P.z - e.z) < PERTO_SELO;
    if (e.s.visible !== v) e.s.visible = v;
    if (v) { const m = e.feito() ? M.feito : M[e.tipo]; if (e.s.material !== m) e.s.material = m; const k = .7 * Math.max(.12, Math.min(1, camera.position.distanceTo(e.s.position) / TELA_SELO)); e.s.scale.set(k, k, 1); }
  }
}
