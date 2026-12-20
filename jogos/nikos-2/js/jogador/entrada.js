// Teclado: teclas seguradas (andar/girar) e atalhos de uma pressão só (D-015: sem repetição automática).
// O mouse é opcional e fica em camera.js (arrasto e roda).

export const teclas = {};
const atalhos = {};        // tecla → função (só na primeira pressão)
const aoLimpar = [];       // chamados quando a janela perde o foco

const ROLAGEM = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];

export function atalho(tecla, fn) { atalhos[tecla] = fn; }
export function aoPerderFoco(fn) { aoLimpar.push(fn); }
export function limparEntrada() { for (const k in teclas) teclas[k] = false; aoLimpar.forEach(f => f()); }

// Botão de movimento do celular (ui/joystick.js): x e y de -1 a 1, id do dedo que o segura.
export const joy = { x: 0, y: 0, id: null };
const ZONA_MORTA = 0.15;

function emCampoDeTexto(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); }

window.addEventListener('keydown', e => {
  if (emCampoDeTexto(e)) return;
  const k = e.key.toLowerCase();
  teclas[k] = true;
  if (ROLAGEM.includes(k) && !(e.target && e.target.tagName === 'BUTTON')) e.preventDefault(); // Espaço num botão continua clicando
  if (e.repeat) return;
  if (atalhos[k] && atalhos[k](e) === true) { e.preventDefault(); usadas.add(e); }
});
const usadas = new WeakSet();
// a tecla já foi usada por um atalho (ex.: Enter que abriu um diálogo)
export function teclaUsada(e) { return usadas.has(e); }
window.addEventListener('keyup', e => { teclas[e.key.toLowerCase()] = false; });
window.addEventListener('blur', limparEntrada);
document.addEventListener('visibilitychange', () => { if (document.hidden) limparEntrada(); });

// eixos do teclado: f = avançar(+1)/recuar(-1); giro = direita(+1)/esquerda(-1); A/D, setas e Q/E viram Nikos (D-016)
export function eixos() {
  let f = (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0);
  let giro = (teclas.d || teclas.arrowright || teclas.e ? 1 : 0) - (teclas.a || teclas.arrowleft || teclas.q ? 1 : 0);
  const forca = Math.hypot(joy.x, joy.y);
  if (joy.id !== null && forca > ZONA_MORTA) {   // empurrar para cima anda; para os lados vira (igual ao jogo estável)
    f = Math.max(-1, Math.min(1, f - joy.y));
    giro = Math.max(-1, Math.min(1, giro + joy.x));
  }
  return { f, giro, correr: !!teclas.shift || (joy.id !== null && forca > 0.95) };
}
