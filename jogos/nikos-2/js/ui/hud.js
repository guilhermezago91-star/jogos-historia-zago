// Painel da missão, aviso de interação ("Enter — Falar com o avô"), ajuda e indicador de desempenho.
import { $ } from '../util.js';

// caminho: mostra o botão "Mostrar o caminho" (a etapa tem destino)
export function mostrarMissao(cabecalho, titulo, desc, caminho) {
  const el = $('missao');
  if (!titulo) { el.hidden = true; return; }
  $('mCab').textContent = cabecalho; $('mTit').textContent = titulo; $('mDesc').textContent = desc; $('btCaminho').hidden = !caminho; el.hidden = false;
}
// NIK-017: distância até o destino; de longe, lembra da tecla C. Só mexe no texto quando o número muda (de 5 em 5).
let distMostrada = -1;
export function mostrarDistancia(d) {
  const el = $('mDist');
  if (d == null || d < 12) { el.hidden = true; distMostrada = -1; return; }
  const r = Math.round(d / 5) * 5; if (r === distMostrada) return;
  distMostrada = r; el.hidden = false;
  el.textContent = 'Destino a cerca de ' + r + ' metros.' + (d > 100 ? ' Longe? Aperte C: Nikos vai até perto.' : '');
}
export function esconderMissao(sim) { $('missao').classList.toggle('oculto', !!sim); }

// texto da ação disponível; o botão também funciona com mouse e toque
const TOQUE = matchMedia('(pointer:coarse)').matches;   // no celular não há tecla Enter
export function mostrarAcao(texto, fn) {
  const b = $('acao');
  if (!texto) { b.hidden = true; b.onclick = null; return; }
  b.innerHTML = '<kbd>' + (TOQUE ? 'Toque' : 'Enter') + '</kbd> ' + texto; b.onclick = fn; b.hidden = false;
}

export function alternarAjuda() { const h = $('ajuda'); h.hidden = !h.hidden; }

let acc = 0, n = 0;
export function medirQuadro(dtRaw, info) {
  acc += dtRaw; n++;
  if (acc >= 0.5) {
    $('perf').textContent = (n / acc).toFixed(0) + ' FPS · ' + (acc / n * 1000).toFixed(1) + ' ms · ' + info.calls + ' chamadas · ' + (info.triangles / 1000).toFixed(0) + ' mil triângulos';
    acc = 0; n = 0;
  }
}
