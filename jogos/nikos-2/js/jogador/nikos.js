// Nikos: figura, movimento pelo teclado (W/S andam, A/D/Q/E/setas viram, Shift corre), animação e silhueta.
import { MOV, NIKOS_NOVO } from '../config.js';
import { P } from '../estado.js';
import { tryMove, groundY } from '../mundo/colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { carregarCorpoNovo, vestir } from '../personagens/nikos-corpo.js';
import { pedirTurma, vestirPessoa } from '../personagens/pessoas-novas.js';
import { eixos } from './entrada.js';
import { CAM, retomarAcompanhamento } from './camera.js';

let fig = null, ritmo = 0;
const mats = [], ghosts = [];

// A roupa original conserva a silhueta ao passar para os ossos. A malha nova
// precisa da mesma deformação que o corpo para a silhueta acompanhar os membros.
function criarSilhueta(raiz) {
  const malhas = [];
  raiz.traverse(o => { if (o.isMesh) malhas.push(o); });
  for (const m of malhas) {
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      mat.transparent = true;
      // Marca os pixels em que o próprio Nikos passou no teste de profundidade.
      mat.stencilWrite = true;
      mat.stencilWriteMask = 1;
      mat.stencilRef = 1;
      mat.stencilZPass = THREE.ReplaceStencilOp;
      mats.push(mat);
    }
    const gm = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .55, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
    // A silhueta só aparece atrás de obstáculos, sem cobrir a roupa ou o corpo visível.
    gm.stencilWrite = true;
    gm.stencilFunc = THREE.NotEqualStencilFunc;
    gm.stencilFuncMask = 1;
    gm.stencilRef = 1;
    gm.skinning = !!m.isSkinnedMesh;
    const g = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, gm) : new THREE.Mesh(m.geometry, gm);
    g.renderOrder = 50;
    g.frustumCulled = m.frustumCulled;
    m.add(g);
    if (m.isSkinnedMesh) g.bind(m.skeleton, m.bindMatrix);
    ghosts.push(gm);
  }
}

export function criarNikos(scene) {
  fig = criarFigura({ tunic: 0xf2ead9, himation: 0x8c3b2a, skin: 0xc08a62, proprio: true });
  criarSilhueta(fig.g);
  let novo = null, turma = false;
  if (NIKOS_NOVO) fig.preparar = pedirTurma().then(ok => { turma = ok; return ok || carregarCorpoNovo().then(r => { novo = r; }); });   // animado.js espera antes de trocar o corpo
  fig.aoAnimar = () => {
    if (turma) try { vestirPessoa(fig, 'nikos'); } catch (e) { console.warn('Nikos novo não encaixou:', e); }   // D-186
    else if (novo) try { vestir(fig, novo); } catch (e) { console.warn('Nikos novo não encaixou:', e); }
    criarSilhueta(fig.man);
    setFade(CAM.foco ? 1 : CAM.fade);
  };
  scene.add(fig.g);
  return fig;
}

function setFade(o) {
  for (let i = 0; i < mats.length; i++) { mats[i].opacity = o; ghosts[i].opacity = 0.55 * o; }
  fig.g.visible = o > 0.03;
}

export const figuraNikos = () => fig;   // para objetos na mão (a ânfora)
export function virarPara(x, z) { P.face = Math.atan2(x - P.x, z - P.z); }

export function atualizarNikos(dt) {
  let vel = 0;
  let sentido = 1;
  if (!P.locked) {
    const { f, giro, correr } = eixos();
    P.face -= giro * MOV.GIRO * dt;
    if (f || giro) retomarAcompanhamento();
    if (f) {
      const mx = Math.sin(P.face) * f, mz = Math.cos(P.face) * f;
      sentido = Math.sign(f);
      const alvo = correr && f > 0 ? MOV.CORRER : MOV.ANDAR;
      // W responde desde o primeiro quadro. A aceleração atua na troca de marcha.
      if (!ritmo) ritmo = MOV.ANDAR;
      ritmo = THREE.MathUtils.clamp(alvo, ritmo - 24 * dt, ritmo + 18 * dt);
      if (sentido < 0) ritmo = MOV.RECUAR;
      const spd = ritmo * dt, steps = Math.ceil(spd / 0.3), ox = P.x, oz = P.z;
      for (let s = 0; s < steps; s++) tryMove(P, mx * spd / steps, mz * spd / steps);
      const d = Math.hypot(P.x - ox, P.z - oz); P.andou += d; vel = d / Math.max(dt, 1e-4);
    }
  }
  if (!vel) ritmo = 0;
  const gy = groundY(P.x, P.z, P.y);   // com a altura: escadas e sobrados das casas (Interiores 06/12/2026)
  P.y += (gy - P.y) * Math.min(1, dt * 14);
  fig.g.position.set(P.x, P.y, P.z); fig.g.rotation.y = P.face;
  fig.anim(dt, vel, sentido);
  setFade(CAM.foco ? 1 : CAM.fade);
}
