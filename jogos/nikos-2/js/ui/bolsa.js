// Bolsa de óbolos (purse do original) e relógio de água (clock do original): elementos criados aqui, sem mexer no jogo.html.
// A bolsa mostra dracmas e óbolos (1 dracma = 6 óbolos) e o que Nikos já comprou. O relógio de água esvazia em N segundos (julgamento).
import { obolos, produtos, quandoMudar } from '../sistemas/descobertas.js';

let bolsa = null, rel = null, agua = null;
const MOEDA = '<svg viewBox="0 0 20 20" width="18" height="18" style="vertical-align:-3px;margin-right:4px" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#cfd3d4" stroke="#8d9296" stroke-width="1.5"/><circle cx="7.5" cy="9" r="2" fill="#fff" stroke="#444"/><circle cx="12.5" cy="9" r="2" fill="#fff" stroke="#444"/></svg>';

function pintar() {
  const o = obolos(), dr = Math.floor(o / 6), ob = o % 6, it = produtos();
  bolsa.innerHTML = MOEDA + 'Bolsa: <b>' + dr + ' dracma' + (dr === 1 ? '' : 's') + (ob ? ' e ' + ob + ' óbolo' + (ob === 1 ? '' : 's') : '') + '</b>' + (it.length ? '<small>Comprou: ' + it.join(', ') + '</small>' : '');
}
export function ligarBolsa() {
  bolsa = document.createElement('div'); bolsa.id = 'bolsa'; bolsa.className = 'panel';
  rel = document.createElement('div'); rel.id = 'relogio'; rel.className = 'panel'; rel.hidden = true;
  rel.innerHTML = '<div class="lbl">Relógio de água</div><div class="vaso"><div class="agua"></div></div><small>Quando acabar, o orador para.</small>';
  agua = rel.querySelector('.agua');
  document.body.append(bolsa, rel); pintar(); quandoMudar(pintar);
}
export function relogio(ligado, segundos = 30) {
  if (!rel) return;
  rel.hidden = !ligado; agua.style.transition = 'none'; agua.style.height = '100%';
  if (ligado) { void agua.offsetHeight; agua.style.transition = 'height ' + segundos + 's linear'; agua.style.height = '0%'; }
}
