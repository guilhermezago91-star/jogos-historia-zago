// Vozes (leitura em voz alta dos quadros de texto): portado do Nikos original (index.html, "vozes").
// Usa a voz do próprio navegador (speechSynthesis, pt-BR): não há arquivos de áudio. Começa desligada; a escolha fica em
// `nikos2Voz` (mesma chave da réplica). Liga e desliga pelo botão ou pela tecla O.
// Toda vez que o texto do quadro muda (nova fala, pergunta, resposta), a leitura anterior é cortada e a nova começa:
// duas vozes nunca tocam juntas. Fechar o quadro, desligar ou trocar de fala interrompe.
import { $ } from '../util.js';

const CHAVE = 'nikos2Voz';
export const VOZ = { ligada: false, voz: null, disponivel: typeof window !== 'undefined' && 'speechSynthesis' in window };

// [tom, velocidade] por tipo de falante (valores do original)
const PERFIL = { arauto: [.55, .82], homem: [.9, .95], velho: [.72, .8], mulher: [1.3, 1], crianca: [1.55, 1.05], escravo: [1, .72], socrates: [.82, .82], narrador: [1, .98] };
function tipoDe(quem) {
  const w = (quem || '').toLowerCase();
  if (/arauto/.test(w)) return 'arauto'; if (/sócrates/.test(w)) return 'socrates'; if (/manes|escraviz/.test(w)) return 'escravo';
  if (/menin[oa]|garot|crian/.test(w)) return 'crianca';
  if (/^uma |mulher|menina|senhora|avó|vendedora|sacerdotisa|mãe|filha/.test(w)) return 'mulher';
  if (/velh|veteran|pedagogo|general|magistrado|avô/.test(w)) return 'velho';
  if (/nícias|alcib|^um |^o |dois|ator|atleta|comerciante|hoplita|remador|cidadão|conselh|prítane|agricultor|contador|guarda|padeiro|oleiro|peixeiro/.test(w)) return 'homem';
  return 'narrador';
}
function escolherVoz() {
  const vs = speechSynthesis.getVoices();
  VOZ.voz = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
}
const limpar = html => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<div class="pg">[\s\S]*?<\/div>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function pararVoz() { if (VOZ.disponivel) speechSynthesis.cancel(); }

// quem: título e papel do quadro (o falante pode estar em qualquer um dos dois)
export function falar(html, quem, papel, forcar) {
  if (!(VOZ.ligada || forcar) || !VOZ.disponivel) return;
  speechSynthesis.cancel();
  const t = limpar(html); if (!t) return;
  try { speechSynthesis.resume(); } catch (e) { }
  const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; if (VOZ.voz) u.voice = VOZ.voz;
  let tipo = tipoDe(quem); if (tipo === 'narrador') tipo = tipoDe(papel);
  [u.pitch, u.rate] = PERFIL[tipo];
  speechSynthesis.speak(u);
}

function mostrar() {
  const b = $('btVoz'); if (!b) return;
  b.textContent = !VOZ.disponivel ? '🔊 Vozes: não disponíveis neste navegador' : VOZ.ligada ? '🔊 Vozes: ligadas (O)' : '🔊 Vozes: desligadas (O)';
  b.setAttribute('aria-pressed', String(VOZ.ligada));
}
function lerQuadro(forcar) { if (!$('dlg').hidden) falar($('dTxt').innerHTML, $('dWho').textContent, $('dRole').textContent, forcar); }

export function alternarVoz() {
  if (!VOZ.disponivel) { mostrar(); return; }
  VOZ.ligada = !VOZ.ligada; mostrar();
  if (!VOZ.ligada) pararVoz();
  else if (!$('dlg').hidden) lerQuadro();   // com um quadro aberto, já lê o que está na tela
  else falar('Vozes ligadas. Agora os quadros e as pessoas falam.', 'narrador', '', true);
  try { localStorage.setItem(CHAVE, VOZ.ligada ? '1' : '0'); } catch (e) { }
}

export function ligarVoz() {
  if (VOZ.disponivel) { escolherVoz(); speechSynthesis.onvoiceschanged = escolherVoz; }
  try { VOZ.ligada = VOZ.disponivel && localStorage.getItem(CHAVE) === '1'; } catch (e) { }
  mostrar();
  const b = $('btVoz'); if (b) b.onclick = alternarVoz;
  // o texto do quadro mudou (nova fala, pergunta, resposta): corta a leitura anterior e lê a nova
  new MutationObserver(() => lerQuadro()).observe($('dTxt'), { childList: true });
}
