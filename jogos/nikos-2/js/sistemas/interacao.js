// Interação: entre os pontos disponíveis agora, o melhor ao alcance vira a ação de Enter (ou do botão na tela).
// Quem oferece pontos registra uma função fonte() que devolve [{id, x, z, r, texto, f}].
// Prioridade da fonte: a missão (2) ganha das conversas (1), que ganham dos cartões de lugar (0); na mesma prioridade, o mais perto.
// Fontes com vista = true só valem com linha de visada livre (sem parede entre Nikos e o ponto).
import { P } from '../estado.js';
import { linhaLivre } from '../mundo/colisao.js';
import { mostrarAcao } from '../ui/hud.js';

const fontes = [];
let atual = null;

export function registrarFonte(fn, { prio = 0, vista = false } = {}) { fontes.push({ fn, prio, vista }); }

export function atualizarInteracao(bloqueado) {
  let melhor = null, bp = -1, bd = 1e9;
  if (!bloqueado) for (const F of fontes) {
    if (F.prio < bp) continue;
    for (const p of F.fn()) {
      const d = Math.hypot(P.x - p.x, P.z - p.z);
      if (d >= p.r || (F.prio === bp && d >= bd)) continue;
      if (F.vista && !linhaLivre(P.x, P.z, p.x, p.z)) continue;
      melhor = p; bp = F.prio; bd = d;
    }
  }
  if ((melhor && melhor.id) !== (atual && atual.id)) mostrarAcao(melhor && melhor.texto, interagir);
  atual = melhor;
}
export function interagir() { if (!atual || P.locked) return false; const p = atual; atual = null; mostrarAcao(null); p.f(); return true; }
export function acaoAtual() { return atual; }
