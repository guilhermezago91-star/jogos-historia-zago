// Câmera automática de 3ª/1ª pessoa (map-lab, D-014 a D-018): acompanha a direção de Nikos, desvia de obstáculos,
// aproxima rápido e afasta devagar, sem saltos. Arrasto do mouse e roda são opcionais. Modo conversa: enquadra quem fala.
import { maisPerto, aoAlcance } from './raio.js';
import { OCULTA } from '../motor/juntar.js';
import { clamp, angDiff } from '../util.js';
import { P } from '../estado.js';
import { Hv } from '../mundo/planta.js';
import { OCLUSORES, solidHit } from '../mundo/colisao.js';
import { aoPerderFoco } from './entrada.js';

const DEFAULT_PITCH = 0.42, FIRST_PITCH = 0.12, FOLLOW_SPEED = 3.6, EYE = 1.55;
const OFFS = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.5], [0, -0.4]];
const FAN = [0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4], FAN_MAX = 0.5;
const MARGIN = 0.45, COMFORT = 5, AUTO_MAXPITCH = 1.35;
const INTERIOR_PITCH = 0.62, INTERIOR_DIST = 6.5;
const MIN_OK = 3.2, MAXYAW = 0.35, PULL_MAX = 50, PEN_MAX = 2.0;

export const CAM = {
  yaw: 0, pitch: DEFAULT_PITCH, dist: 9, first: false, freeLook: false,
  snap: true, cy: 0, cp: DEFAULT_PITCH, dcur: 9, oy: 0, op: 0, toy: 0, top: 0, allowed: 9, auto: false, acd: 0, fade: 1,
  foco: null, // {x,y,z}: em conversa, a câmera mira esse ponto
  fixo: null  // {pos, alvo} (THREE.Vector3): câmera parada num lugar, como dentro do Partenon
};
let drag = null, distAntesDoFoco = 9;
const ray = new THREE.Raycaster(), _co = new THREE.Vector3(), _cd = new THREE.Vector3();
ray.layers.enable(OCULTA);   // D-153: peças desenhadas em bloco continuam tapando a câmera

/* ---------- entrada opcional do mouse ---------- */
export function ligarMouse(canvas) {
  canvas.addEventListener('mousedown', e => { drag = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('mouseup', () => { drag = null; });
  window.addEventListener('mousemove', e => {
    if (!drag) return; if (e.buttons === 0) { drag = null; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
    if ((dx === 0 && dy === 0) || CAM.foco) return;
    CAM.yaw -= dx * 0.005; CAM.pitch = clamp(CAM.pitch + dy * 0.004, -0.5, 1.3); CAM.freeLook = true;
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (!CAM.foco) CAM.dist = clamp(CAM.dist * (e.deltaY > 0 ? 1.12 : 0.89), 3, 40); }, { passive: false });
  aoPerderFoco(() => { drag = null; });
}
export function alternarPrimeiraPessoa() { CAM.first = !CAM.first; CAM.freeLook = false; drag = null; }
export function arrastando() { return !!drag; }

/* ---------- conversa ---------- */
export function focar(x, y, z) { if (!CAM.foco) distAntesDoFoco = CAM.dist; CAM.foco = { x, y, z }; CAM.freeLook = false; drag = null; }
export function soltarFoco() { if (CAM.foco) CAM.dist = distAntesDoFoco; CAM.foco = null; }
// câmera parada (interior do Partenon): desliza até pos olhando para alvo; corte=true pula direto
export function fixar(pos, alvo, corte) { CAM.fixo = { pos: pos.clone(), alvo: alvo.clone(), corte: !!corte }; drag = null; }
export function soltarFixo() { CAM.fixo = null; CAM.snap = true; }
const _fl = new THREE.Vector3(), _fa = new THREE.Vector3();

/* ---------- câmera livre de obstáculos ---------- */
// dentro de uma casa dos pilotos (P.interior), as paredes residenciais não empurram a câmera para o alto (RES-06):
// o telhado some e o contorno de Nikos aparece através das paredes
function occVisible() { return OCLUSORES.filter(o => o.visible && o.parent && o.parent.visible && !(P.interior && o.userData.residencial)); }
// distância livre (0..dist) a partir do alvo T na direção (yaw,pitch)
function camFree(tx, ty, tz, yaw, pitch, dist, full) {
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp, N = 14;
  let allowed = dist, i;
  for (i = 1; i <= N; i++) { const s = dist * i / N; if (ty + dy * s < Hv(tx + dx * s, tz + dz * s) + 0.45) { allowed = dist * (i - 1) / N; break; } }
  const occ = aoAlcance(occVisible(), _co.set(tx, ty, tz), dist + 1), n = full ? OFFS.length : 1, rx = Math.cos(yaw), rz = -Math.sin(yaw);
  _co.set(tx, ty, tz);
  for (i = 0; i < n && allowed > 0.05; i++) {
    _cd.set(dx * dist + rx * OFFS[i][0], dy * dist + OFFS[i][1], dz * dist + rz * OFFS[i][0]);
    const len = _cd.length(); _cd.divideScalar(len); ray.set(_co, _cd); ray.far = len;
    const hit = maisPerto(ray, occ);
    if (hit < Infinity) { const a = hit / len * dist - MARGIN; if (a < allowed) allowed = a; }
  }
  if (full && allowed > 0.05) { // leque horizontal macio (D-018)
    for (i = 0; i < FAN.length; i++) {
      const ph = FAN[i];
      _cd.set(Math.sin(yaw + ph) * cp, dy, Math.cos(yaw + ph) * cp); ray.set(_co, _cd); ray.far = dist;
      const h2 = maisPerto(ray, occ);
      if (h2 < Infinity) { const b2 = h2 - MARGIN; let w2 = Math.min(1, Math.abs(ph) / FAN_MAX); w2 *= w2; const a2 = b2 + (dist - b2) * w2; if (a2 < allowed) allowed = a2; }
    }
  }
  return Math.max(0, allowed);
}
// D-199: a câmera cairia dentro de algo sólido? Vale para o que tem colisão mas não está na lista que barra o raio (divisórias, vasos, moinho)
// e para a parede que ela atravessaria enquanto se aproxima.
const RECUO_MAX = 2.4;   // u por quadro: acima disso a aproximação vira salto
function dentroDeSolido(tx, ty, tz, dx, dy, dz, d) {
  const x = tx + dx * d, z = tz + dz * d, c = solidHit(x, z, 0.1); if (!c) return false;
  const y = Math.max(ty + dy * d, Hv(x, z) + 0.5);
  return y < P.y + 3.25 && (c.y1 === undefined || y <= c.y1 + 0.05);
}
function foraDeSolido(tx, ty, tz, dx, dy, dz, d) {
  if (!dentroDeSolido(tx, ty, tz, dx, dy, dz, d)) return d;
  const min = Math.max(0.3, d - RECUO_MAX);
  for (let a = d, b = d - 0.1; b >= min; a = b, b -= 0.1) {
    if (dentroDeSolido(tx, ty, tz, dx, dy, dz, b)) continue;
    for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (dentroDeSolido(tx, ty, tz, dx, dy, dz, m)) a = m; else b = m; }   // para junto da parede, sem tremer
    return b;
  }
  return d;
}
// procura visão livre: A) só subir; B) se ainda apertado, giro pequeno (até ~20°) com subida (D-015)
function camSearch(tx, ty, tz, yaw, pitch, dist) {
  const want = Math.min(dist, COMFORT), good = want * 0.9;
  let best = { oy: 0, op: 0, a: -1 };
  const tryC = (oy, p) => { const a = camFree(tx, ty, tz, yaw + oy, p, dist, false); if (a > best.a + 0.05) best = { oy, op: p - pitch, a }; return a; };
  const lift = [0, 0.2, 0.4, 0.6, 0.8, 1.0]; let last = -1;
  for (let i = 0; i < lift.length; i++) { const p = Math.min(AUTO_MAXPITCH, pitch + lift[i]); if (p <= last + 1e-6) break; last = p; if (tryC(0, p) >= good) break; }
  if (best.a < MIN_OK) {
    const oys = [0.2, -0.2, MAXYAW, -MAXYAW], ps = [Math.min(AUTO_MAXPITCH, pitch + best.op), Math.min(AUTO_MAXPITCH, pitch + 0.5), AUTO_MAXPITCH];
    let found = false;
    for (let i = 0; i < oys.length && !found; i++) for (let j = 0; j < ps.length; j++) if (tryC(oys[i], ps[j]) >= good) { found = true; break; }
  }
  return best;
}

// Ângulo pedido: atrás de Nikos (ou, em conversa, atrás de Nikos olhando para quem fala).
function direcaoPedida() {
  if (CAM.foco) {
    const F = CAM.foco, base = Math.atan2(P.x - F.x, P.z - F.z); // atrás de Nikos, olhando para quem fala
    CAM.pitch = 0.62; CAM.dist = 6; // mais alta: a casa não tem telhado, então a câmera enxerga por cima das paredes
    if (F.lado === undefined) { // ao abrir, escolhe o lado (por cima do ombro) com mais espaço livre
      const tx = (P.x + F.x) / 2, tz = (P.z + F.z) / 2;
      let melhor = -1;
      for (const l of [0.45, -0.45, 0.9, -0.9]) { const a = camFree(tx, F.y, tz, base + l, CAM.pitch, CAM.dist, true); if (a > melhor + 0.3) { melhor = a; F.lado = l; } }
    }
    CAM.yaw = base + F.lado;
    return;
  }
  // Interiores 06/12/2026: dentro das casas, câmera a ~35° e no máximo a 6,5 u (devolve a distância de antes ao sair)
  // Estoa de Zeus (D-088): salão alto e aberto na frente; P.interiorCam pede câmera mais baixa e mais perto (fica sob o madeiramento)
  const ic = P.interior && P.interiorCam;
  if (P.interior && !CAM.first && ic?.aproximacao === undefined) { if (CAM.distRua === undefined) { CAM.distRua = CAM.dist; CAM.dist = Math.min(CAM.dist, ic ? ic.dist : INTERIOR_DIST); } }
  else if (CAM.distRua !== undefined) { CAM.dist = CAM.distRua; CAM.distRua = undefined; }
  if (!CAM.freeLook) {
    CAM.yaw = P.face - Math.PI;
    const pitch = ic?.aproximacao === undefined
      ? (P.interior ? (ic?.pitch ?? INTERIOR_PITCH) : DEFAULT_PITCH)
      : DEFAULT_PITCH + (ic.pitch - DEFAULT_PITCH) * ic.aproximacao;
    CAM.pitch = CAM.first ? FIRST_PITCH : pitch;
  }
}
// andar ou virar pelo teclado encerra o olhar livre (D-016)
export function retomarAcompanhamento() { if (!drag) CAM.freeLook = false; }

/* ---------- atualização por quadro ---------- */
export function atualizarCamera(camera, dt) {
  if (CAM.fixo) {
    const F = CAM.fixo, k = F.corte ? 1 : 1 - Math.exp(-dt * 3);
    if (F.corte) { _fl.copy(F.alvo); camera.position.copy(F.pos); F.corte = false; }
    camera.position.lerp(F.pos, k); _fa.copy(F.alvo); _fl.lerp(_fa, k); camera.lookAt(_fl);
    CAM.fade = 0; return;
  }
  direcaoPedida();
  const ic = P.interiorCam;
  const dist = !CAM.foco && ic?.aproximacao
    ? CAM.dist - Math.max(0, CAM.dist - ic.dist) * ic.aproximacao
    : CAM.dist;
  const snap = CAM.snap; CAM.snap = false;
  const first = CAM.first && !CAM.foco;
  const kA = snap ? 1 : 1 - Math.exp(-dt * 16);
  let yawStep = angDiff(CAM.yaw - CAM.cy) * kA, pitchStep = (CAM.pitch - CAM.cp) * kA;
  if (!snap && !first && !CAM.freeLook) { const m = FOLLOW_SPEED * dt; yawStep = clamp(yawStep, -m, m); pitchStep = clamp(pitchStep, -m, m); }
  CAM.cy += yawStep; CAM.cp += pitchStep;
  const tx = CAM.foco ? (P.x + CAM.foco.x) / 2 : P.x, ty = CAM.foco ? CAM.foco.y : P.y + EYE, tz = CAM.foco ? (P.z + CAM.foco.z) / 2 : P.z;
  CAM.acd -= dt;
  if (first) { CAM.toy = 0; CAM.top = 0; CAM.auto = false; }
  else if (CAM.acd <= 0 || snap) {
    CAM.acd = 0.12;
    const a0 = camFree(tx, ty, tz, CAM.cy, CAM.cp, dist, true);
    if (a0 >= Math.min(dist, COMFORT) * 0.88) { CAM.toy = 0; CAM.top = 0; CAM.auto = false; }
    else {
      const sk = CAM.sk; let b;
      if (!snap && sk && Math.hypot(sk.x - tx, sk.z - tz) < 0.25 && Math.abs(sk.ty - ty) < 0.2 && Math.abs(angDiff(sk.cy - CAM.cy)) < 0.03 && Math.abs(sk.cp - CAM.cp) < 0.03 && sk.d === dist) b = sk.res;
      else { b = camSearch(tx, ty, tz, CAM.cy, CAM.cp, dist); CAM.sk = { x: tx, z: tz, ty, cy: CAM.cy, cp: CAM.cp, d: dist, res: b }; }
      CAM.toy = b.oy; CAM.top = b.op; CAM.auto = (b.oy !== 0 || b.op !== 0);
    }
  }
  const kO = snap ? 1 : 1 - Math.exp(-dt * 5);
  CAM.oy += (CAM.toy - CAM.oy) * kO; CAM.op += (CAM.top - CAM.op) * kO;
  const yaw = CAM.cy + CAM.oy, pitch = clamp(CAM.cp + CAM.op, -0.6, 1.4);
  const al = first ? 0 : camFree(tx, ty, tz, yaw, pitch, dist, true);
  CAM.allowed = al;
  // antecipa o obstáculo na direção final e no caminho da rotação (D-017, D-018)
  const alT = first ? dist : camFree(tx, ty, tz, CAM.yaw + CAM.toy, clamp(CAM.pitch + CAM.top, -0.6, 1.4), dist, false);
  const dyaw = angDiff(CAM.yaw + CAM.toy - yaw);
  const alL = first ? dist : Math.min(camFree(tx, ty, tz, yaw + clamp(dyaw, -0.36, 0.36), pitch, dist, false), camFree(tx, ty, tz, yaw + clamp(dyaw, -0.9, 0.9), pitch, dist, false));
  const tgt = first ? 0 : Math.min(dist, al, alT, alL);
  if (snap) CAM.dcur = tgt;
  else if (tgt < CAM.dcur) { const stp = (CAM.dcur - tgt) * (first ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 28)); CAM.dcur -= first ? stp : Math.min(stp, PULL_MAX * dt); }
  else CAM.dcur += (tgt - CAM.dcur) * (1 - Math.exp(-dt * 3.5));
  if (!first && CAM.dcur > al + PEN_MAX) CAM.dcur = al + PEN_MAX;
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
  if (!first) CAM.dcur = foraDeSolido(tx, ty, tz, dx, dy, dz, CAM.dcur);
  const px = tx + dx * CAM.dcur, pz = tz + dz * CAM.dcur;
  let py = ty + dy * CAM.dcur; const gmin = Hv(px, pz) + 0.5; if (py < gmin) py = gmin;
  CAM.fade = clamp((CAM.dcur - 0.6) / 1.0, 0, 1);
  camera.position.set(px, py, pz);
  // olha ao longo de -direção: igual a olhar para o alvo em 3ª pessoa e contínuo até a 1ª pessoa
  camera.lookAt(px - dx, py - dy, pz - dz);
}

// para teste e para posicionar no início
export function reiniciarCamera() { CAM.yaw = P.face - Math.PI; CAM.cy = CAM.yaw; CAM.cp = CAM.pitch; CAM.snap = true; }
export { camFree };
