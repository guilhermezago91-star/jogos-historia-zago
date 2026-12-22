// Motor de missão: etapas em sequência, luz dourada no destino, seta sobre Nikos, pontos de interação e salvamento.
// Uma etapa é {m, titulo, desc(), alvo() → [x,z] | null, pontos() → [{id,x,z,r,texto,f}], entrar(), chegada()}; chegada (opcional) diz onde "Mostrar o caminho" deixa Nikos.
import { KEY_MISSAO } from '../config.js';
import { P } from '../estado.js';
import { groundY, canStand } from '../mundo/colisao.js';
import { focar, soltarFoco, reiniciarCamera } from '../jogador/camera.js';
import { fecharDialogo, dialogoAberto, aviso } from '../ui/dialogo.js';
import { mostrarMissao, mostrarDistancia } from '../ui/hud.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { exportarDescobertas, importarDescobertas, aoDescobrir } from '../sistemas/descobertas.js';

export const MIS = { on: false, s: 0, got: [], right: 0, total: 0, itens: [] }; // itens: ids já recolhidos na etapa atual
let ETAPAS = [], cabecalho = '', NOMES = {}, beacon, arrow;

// titulo: cabeçalho do painel ("CAPÍTULO 1"); nomes: m da etapa → nome curto ("Missão 1 de 3")
export function iniciarMotor(scene, etapas, titulo, nomes = {}) {
  ETAPAS = etapas; cabecalho = titulo; NOMES = nomes;
  beacon = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  beacon.visible = false; scene.add(beacon);
  arrow = new THREE.Group();
  const a = new THREE.Mesh(new THREE.ConeGeometry(.28, .75, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a })); a.scale.y = .35; arrow.add(a);
  arrow.visible = false; scene.add(arrow);
  registrarFonte(() => { const st = etapa(); return MIS.on && st && st.pontos ? st.pontos() : []; }, { prio: 2 });   // a missão ganha dos cartões e das conversas
}

aoDescobrir(salvar);   // cartão lido, conversa ou pergunta: grava junto com a missão
export const etapa = () => ETAPAS[MIS.s] || null;
function entrar() { const st = etapa(); if (st && st.entrar) st.entrar(); salvar(); render(); }
export function avancar() { MIS.s++; MIS.itens = []; entrar(); }
export function placar(ok) { MIS.total++; if (ok) MIS.right++; salvar(); }
export function ganhar(id) { if (!MIS.got.includes(id)) MIS.got.push(id); salvar(); }
export function recolher(id) { if (!MIS.itens.includes(id)) MIS.itens.push(id); salvar(); render(); }

/* ---------- começar / continuar ---------- */
export function temSalvo() { try { return !!localStorage.getItem(KEY_MISSAO); } catch (e) { return false; } }
function ler() { try { return JSON.parse(localStorage.getItem(KEY_MISSAO)); } catch (e) { return null; } }
// onde o progresso salvo recomeça, se for longe de um ponto (D-149: a cidade precisa estar pronta lá)
export function salvoLonge([x, z], raio) { const d = ler(); return d && d.P && Math.hypot(d.P.x - x, d.P.z - z) > raio ? d.P : null; }
export function apagarSalvo() { try { localStorage.removeItem(KEY_MISSAO); } catch (e) { } }
export function salvar() {
  if (!MIS.on) return;
  try { localStorage.setItem(KEY_MISSAO, JSON.stringify({ v: 1, s: MIS.s, got: MIS.got, right: MIS.right, total: MIS.total, itens: MIS.itens, desc: exportarDescobertas(), P: { x: P.x, z: P.z, face: P.face } })); } catch (e) { }
}
export function comecar(continuar) {
  const d = continuar ? ler() : null;
  importarDescobertas(d && d.v === 1 ? d.desc : null);   // começar de novo apaga também os cartões lidos e as conversas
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
  mostrarMissao([cabecalho, NOMES[st.m], 'LIVRO: ' + MIS.got.length + ' DE 15'].filter(Boolean).join(' · '), st.titulo, st.desc ? st.desc() : '', !!st.alvo);
}

/* ---------- "Mostrar o caminho": leva Nikos para perto do destino (como no original) ---------- */
export function levarPerto() {
  const st = etapa(); if (!MIS.on || !st || !st.alvo || P.locked || dialogoAberto()) return;
  const t = st.alvo(); if (!t) return;
  const d = Math.hypot(P.x - t[0], P.z - t[1]);
  if (d < 12) { aviso('Você já está pertinho. Siga a luz dourada!'); return; }
  if (st.chegada) { const [x, z] = st.chegada(); P.x = x; P.z = z; P.y = groundY(x, z); P.face = Math.atan2(t[0] - x, t[1] - z); reiniciarCamera(); return; }
  const a0 = Math.atan2(P.x - t[0], P.z - t[1]);
  for (const r of [5, 4, 6, 3, 7]) for (const da of [0, .4, -.4, .8, -.8, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    const x = t[0] + Math.sin(a0 + da) * r, z = t[1] + Math.cos(a0 + da) * r;
    if (!canStand(x, z)) continue;
    P.x = x; P.z = z; P.y = groundY(x, z); P.face = Math.atan2(t[0] - x, t[1] - z); reiniciarCamera(); return;
  }
}

/* ---------- a cada quadro ---------- */
export function atualizarMissao(t) {
  const st = etapa(), ocupado = P.locked || dialogoAberto();
  const alvo = MIS.on && st && !ocupado && st.alvo ? st.alvo() : null;
  if (!alvo) { beacon.visible = arrow.visible = false; mostrarDistancia(null); return null; }
  const d = Math.hypot(P.x - alvo[0], P.z - alvo[1]); mostrarDistancia(d);
  beacon.visible = d > 2.5; beacon.position.set(alvo[0], groundY(alvo[0], alvo[1]) + 13, alvo[1]); beacon.material.opacity = .16 + Math.sin(t * 3) * .06;
  arrow.visible = d > 7; arrow.position.set(P.x, P.y + 2.75 + Math.sin(t * 4) * .06, P.z); arrow.rotation.y = Math.atan2(alvo[0] - P.x, alvo[1] - P.z);
  return alvo;
}
