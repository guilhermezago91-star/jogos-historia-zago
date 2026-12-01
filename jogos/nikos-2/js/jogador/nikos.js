// Nikos: figura, movimento pelo teclado (W/S andam, A/D/Q/E/setas viram, Shift corre), animação e silhueta.
import { MOV } from '../config.js';
import { P } from '../estado.js';
import { tryMove, groundY } from '../mundo/colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { eixos } from './entrada.js';
import { CAM, retomarAcompanhamento } from './camera.js';

let fig = null;
const mats = [], ghosts = [];

export function criarNikos(scene) {
  fig = criarFigura({ tunic: 0xf2ead9, himation: 0x8c3b2a, skin: 0xc08a62, proprio: true });
  // silhueta dourada: só aparece onde algo está na frente de Nikos (D-014)
  const meshes = []; fig.g.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(m => {
    m.material.transparent = true; mats.push(m.material);
    const gm = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
    const g = new THREE.Mesh(m.geometry, gm); g.renderOrder = 50; m.add(g); ghosts.push(gm);
  });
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
  if (!P.locked) {
    const { f, giro, correr } = eixos();
    P.face -= giro * MOV.GIRO * dt;
    if (f || giro) retomarAcompanhamento();
    if (f) {
      const mx = Math.sin(P.face) * f, mz = Math.cos(P.face) * f;
      const spd = (correr ? MOV.CORRER : MOV.ANDAR) * dt, steps = Math.ceil(spd / 0.3), ox = P.x, oz = P.z;
      for (let s = 0; s < steps; s++) tryMove(P, mx * spd / steps, mz * spd / steps);
      const d = Math.hypot(P.x - ox, P.z - oz); P.andou += d; vel = d / Math.max(dt, 1e-4);
    }
  }
  const gy = groundY(P.x, P.z); P.y += (gy - P.y) * Math.min(1, dt * 14);
  fig.g.position.set(P.x, P.y, P.z); fig.g.rotation.y = P.face;
  fig.anim(dt, vel);
  setFade(CAM.foco ? 1 : CAM.fade);
}
