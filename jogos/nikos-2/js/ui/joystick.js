// Botão de movimento do celular: círculo na esquerda da tela (some no computador, ver css/jogo.css).
// Só mexe nos números de `joy` (jogador/entrada.js); quem anda é `atualizarNikos`.
import { joy, aoPerderFoco } from '../jogador/entrada.js';
import { $ } from '../util.js';

let base, bolinha;

function soltar() {
  joy.id = null; joy.x = joy.y = 0;
  if (bolinha) bolinha.style.transform = '';
}

function mover(e) {
  const r = base.getBoundingClientRect();
  const raio = r.width / 2 - 20;
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy);
  if (m > raio) { dx *= raio / m; dy *= raio / m; }
  joy.x = dx / raio; joy.y = dy / raio;
  bolinha.style.transform = `translate(${dx}px,${dy}px)`;
}

export function ligarJoystick() {
  base = $('joy'); bolinha = $('knob');
  if (!base || !bolinha) return;
  base.addEventListener('pointerdown', e => {
    if (joy.id !== null) return;   // um dedo só
    joy.id = e.pointerId;
    base.setPointerCapture(e.pointerId);
    mover(e);
    e.preventDefault();
  });
  base.addEventListener('pointermove', e => { if (e.pointerId === joy.id) mover(e); });
  const fim = e => { if (e.pointerId === joy.id) soltar(); };
  base.addEventListener('pointerup', fim);
  base.addEventListener('pointercancel', fim);
  base.addEventListener('lostpointercapture', fim);
  base.addEventListener('contextmenu', e => e.preventDefault());   // toque longo não abre menu
  aoPerderFoco(soltar);
}

// Esconde o botão quando Nikos não pode andar (tela inicial, conversa, livro, cena parada).
export function atualizarJoystick(escondido) {
  if (!base) return;
  if (escondido && joy.id !== null) soltar();
  base.classList.toggle('joy-off', !!escondido);
}
