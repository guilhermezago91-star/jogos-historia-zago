// Motor de missão: etapas em sequência, luz dourada no destino, seta sobre Nikos, pontos de interação e salvamento.
// Uma etapa é {m, titulo, desc(), alvo() → [x,z] | null, pontos() → [{id,x,z,r,texto,f}], entrar()}.
import { KEY_MISSAO } from '../config.js';
import { P } from '../estado.js';
import { groundY, canStand } from '../mundo/colisao.js';
import { focar, soltarFoco } from '../jogador/camera.js';
import { fecharDialogo, dialogoAberto } from '../ui/dialogo.js';
import { mostrarMissao } from '../ui/hud.js';
import { registrarFonte } from '../sistemas/interacao.js';

export const MIS = { on: false, s: 0, got: [], right: 0, total: 0, itens: [] }; // itens: ids já recolhidos na etapa atual
let ETAPAS = [], cabecalho = '', beacon, arrow;

export function iniciarMotor(scene, etapas, titulo) {
  ETAPAS = etapas; cabecalho = titulo;
  beacon = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  beacon.visible = false; scene.add(beacon);
  arrow = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(.28, .75, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a })); a.scale.y = .35; arrow.add(a);
  arrow.visible = false; scene.add(arrow);
  registrarFonte(() => { const st = etapa(); return MIS.on && st && st.pontos ? st.pontos() : []; });
}

export const etapa = () => ETAPAS[MIS.s] || null;
function entrar() { const st = etapa(); if (st && st.entrar) st.entrar(); salvar(); render(); }
export function avancar() { MIS.s++; MIS.itens = []; entrar(); }
export function placar(ok) { MIS.total++; if (ok) MIS.right++; salvar(); }
export function ganhar(id) { if (!MIS.got.includes(id)) MIS.got.push(id); salvar(); }
export function recolher(id) { if (!MIS.itens.includes(id)) MIS.itens.push(id); salvar(); render(); }

/* ---------- começar / continuar ---------- */
export function temSalvo() { try { return !!localStorage.getItem(KEY_MISSAO); } catch (e) { return false; } }
function ler() { try { return JSON.parse(localStorage.getItem(KEY_MISSAO)); } catch (e) { return null; } }
export function apagarSalvo() { try { localStorage.removeItem(KEY_MISSAO); } catch (e) { } }
export function salvar() {
  if (!MIS.on) return;
  try { localStorage.setItem(KEY_MISSAO, JSON.stringify({ v: 1, s: MIS.s, got: MIS.got, right: MIS.right, total: MIS.total, itens: MIS.itens, P: { x: P.x, z: P.z, face: P.face } })); } catch (e) { }
}
export function comecar(continuar) {
  const d = continuar ? ler() : null;
  Object.assign(MIS, { on: true, s: 0, got: [], right: 0, total: 0, itens: [] });
  if (d && d.v === 1) {
    Object.assign(MIS, { s: Math.min(d.s | 0, ETAPAS.length - 1), got: d.got || [], right: d.right | 0, total: d.total | 0, itens: d.itens || [] });
    if (d.P && isFinite(d.P.x) && canStand(d.P.x, d.P.z)) { P.x = d.P.x; P.z = d.P.z; P.face = d.P.face || 0; P.y = groundY(P.x, P.z); }
  }
  entrar();
}

/* ---------- diálogo: prende Nikos e enquadra quem fala ---------- */
export function prender(x, z, altura = 1.5) { P.locked = true; focar(x, groundY(x, z) + altura, z); mostrarMissao(null); }
export function soltar() { fecharDialogo(); P.locked = false; soltarFoco(); render(); }

function render() {
  const st = etapa();
  if (!MIS.on || !st || P.locked) { mostrarMissao(null); return; }
  mostrarMissao(cabecalho + ' · LIVRO: ' + MIS.got.length + ' DE 15', st.titulo, st.desc ? st.desc() : '');
}

/* ---------- a cada quadro ---------- */
export function atualizarMissao(t) {
  const st = etapa(), ocupado = P.locked || dialogoAberto();
  const alvo = MIS.on && st && !ocupado && st.alvo ? st.alvo() : null;
  if (!alvo) { beacon.visible = arrow.visible = false; return null; }
  const d = Math.hypot(P.x - alvo[0], P.z - alvo[1]);
  beacon.visible = d > 2.5; beacon.position.set(alvo[0], groundY(alvo[0], alvo[1]) + 13, alvo[1]); beacon.material.opacity = .16 + Math.sin(t * 3) * .06;
  arrow.visible = d > 7; arrow.position.set(P.x, P.y + 2.75 + Math.sin(t * 4) * .06, P.z); arrow.rotation.y = Math.atan2(alvo[0] - P.x, alvo[1] - P.z);
  return alvo;
}
