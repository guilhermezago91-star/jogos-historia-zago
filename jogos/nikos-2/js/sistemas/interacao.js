// Interação: entre os pontos disponíveis agora, o mais próximo ao alcance vira a ação de Enter (ou do botão na tela).
// Quem oferece pontos (a missão) registra uma função fonte() que devolve [{id, x, z, r, texto, f}].
import { P } from '../estado.js';
import { mostrarAcao } from '../ui/hud.js';

const fontes = [];
let atual = null;

export function registrarFonte(fn) { fontes.push(fn); }

export function atualizarInteracao(bloqueado) {
  let melhor = null, bd = 1e9;
  if (!bloqueado) for (const fn of fontes) for (const p of fn()) {
    const d = Math.hypot(P.x - p.x, P.z - p.z);
    if (d < p.r && d < bd) { bd = d; melhor = p; }
  }
  if ((melhor && melhor.id) !== (atual && atual.id)) mostrarAcao(melhor && melhor.texto, interagir);
  atual = melhor;
}
export function interagir() { if (!atual || P.locked) return false; const p = atual; atual = null; mostrarAcao(null); p.f(); return true; }
export function acaoAtual() { return atual; }
