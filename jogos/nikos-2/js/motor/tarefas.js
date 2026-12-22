// Trabalho em fatias (D-149): a cidade continua sendo montada depois que Nikos já anda, um pouco por quadro, sem travar a tela.
// Uma tarefa é uma função comum ou um gerador (function*), que para em cada yield e continua na fatia seguinte.
// Na abertura as fatias são compridas (ninguém está jogando); no jogo, main.js chama trabalhar() com poucos milissegundos por quadro.
export const RITMO = { jogando: false };
const ABERTURA_MS = 24;
const FILAS = [[], []];          // 0: chegada de modelos (um por fatia no jogo) · 1: obra, na ordem em que foi pedida
let ultima = 0, ligado = false;

export function agendar(tarefa, fila = 1) {
  return new Promise((ok, falha) => { FILAS[fila].push({ tarefa, ok, falha, g: null }); ligar(); });
}
// espera a vez na fila de modelos: quem recebe um GLB monta as peças dele logo em seguida, e duas montagens não caem no mesmo quadro
export const vez = () => agendar(() => { }, 0);

function passo(T) {   // devolve true quando a tarefa acabou
  try {
    if (!T.g) {
      const r = T.tarefa();
      if (!r || typeof r.next !== 'function') { T.ok(r); return true; }
      T.g = r;
    }
    const { done, value } = T.g.next();
    if (done) T.ok(value);
    return done;
  } catch (e) { T.falha(e); return true; }
}
export function trabalhar(ms) {
  const fim = performance.now() + ms; ultima = performance.now();
  if (FILAS[0].length) { do { passo(FILAS[0].shift()); } while (!RITMO.jogando && FILAS[0].length && performance.now() < fim); if (RITMO.jogando) return; }
  while (FILAS[1].length && performance.now() < fim) if (passo(FILAS[1][0])) FILAS[1].shift();
}
// Sem quadros (abertura, ou aba escondida, em que o navegador para o requestAnimationFrame) um relógio próprio continua a obra.
function ligar() {
  if (ligado) return; ligado = true;
  const canal = new MessageChannel();
  const bater = () => {
    if (!RITMO.jogando || performance.now() - ultima > 250) trabalhar(ABERTURA_MS);
    if (!FILAS[0].length && !FILAS[1].length) { ligado = false; return; }
    if (RITMO.jogando) setTimeout(bater, 120); else canal.port2.postMessage(0);
  };
  canal.port1.onmessage = bater; canal.port2.postMessage(0);
}
