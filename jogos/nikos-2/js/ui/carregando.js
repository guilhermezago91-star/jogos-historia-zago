// Tela de carregamento (pedido do professor, 19/12/2026, D-131): animação, etapa em andamento, barra e curiosidades.
// A animação é só CSS (transform e opacidade), que continua rodando mesmo quando a página está ocupada montando a cidade.
// A montagem é dividida em etapas (main.js chama passo() entre elas): em cada uma o navegador respira, pinta e troca o texto.
import { $ } from '../util.js';

// As curiosidades ficam em carregando-fatos.js (script comum, já carregado pelo jogo.html): a ordem é sorteada a cada abertura.
const TROCA_MS = 6000;   // tempo mínimo de cada curiosidade na tela

let quando = 0, feitos = 0, total = 1, relogio = 0;

function trocarFato() {
  if (window.CARREGANDO_FATOS) window.CARREGANDO_FATOS.proximo();
  quando = performance.now();
}

// Deixa o navegador pintar. Se a aba estiver escondida o rAF não roda: o tempo limite evita que a abertura fique parada.
function respirar() {
  return new Promise(ok => {
    let feito = false;
    const seguir = () => { if (!feito) { feito = true; setTimeout(ok, 0); } };
    requestAnimationFrame(seguir);
    setTimeout(seguir, 120);
  });
}

export function iniciarCarregando(totalEtapas) {
  total = totalEtapas; feitos = 0; quando = performance.now();
  clearInterval(relogio);
  relogio = setInterval(() => { if (performance.now() - quando >= TROCA_MS) trocarFato(); }, 1000);   // roda nos momentos em que a página está livre
}

// Anuncia a etapa que vai começar, atualiza a barra e dá a vez ao navegador.
export async function passo(rotulo) {
  const e = $('carEtapa'), b = $('carBarra');
  if (e) e.textContent = rotulo + '…';
  if (b) b.style.transform = 'scaleX(' + Math.min(feitos / total, 1).toFixed(3) + ')';
  feitos++;
  if (performance.now() - quando >= TROCA_MS) trocarFato();
  await respirar();
}

export function fimCarregando() {
  clearInterval(relogio);
  const b = $('carBarra'); if (b) b.style.transform = 'scaleX(1)';
}
