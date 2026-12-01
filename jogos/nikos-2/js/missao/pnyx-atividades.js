// Pnyx I (Fase 8.2, D-053): cartões do lugar (colina, bema, prítanes). A assembleia jogável entra nos lotes seguintes.
// Mesma mecânica dos cartões da Ágora e do Cerâmico: PONTOS_PNYX é lido por agora-lugares.js; a ação do cartão da bema vira o botão principal.
import { PNYX } from '../mundo/pnyx.js';
import { CARTOES_TXT } from './agora-textos.js';
import { PNYX_TXT } from './pnyx-textos.js';
import { ACOES } from './agora-atividades.js';
import { abrirMenu } from './pnyx-assembleia.js';

export const PONTOS_PNYX = {};   // id → {p, foco, r, regiao}

export function ligarPnyx() {
  if (!PNYX.ok) return;
  Object.assign(CARTOES_TXT, PNYX_TXT);
  const { bema, banco, loc } = PNYX, f = (x, z, h = 1.6) => [x, z, h];
  PONTOS_PNYX.pnyx = { p: loc(-3, -8.5), foco: f(...loc(8, 0), 3), r: 2.2, regiao: 'Pnyx' };                         // no acesso oriental, na estrada
  PONTOS_PNYX.bema = { p: bema.L(0, 5.6), foco: f(bema.x, bema.z, 1.8), r: 2.4, regiao: 'Pnyx' };                      // de frente para a bema, no meio dos cidadãos
  ACOES.bema = () => ({ l: 'Assistir à assembleia', f: abrirMenu });   // a assembleia jogável (pnyx-assembleia.js)
  PONTOS_PNYX.prytanes = { p: bema.L(9.5, 3.4), foco: f(banco.x, banco.z, 1.2), r: 2.0, regiao: 'Pnyx' };              // diante do banco dos prítanes
}
