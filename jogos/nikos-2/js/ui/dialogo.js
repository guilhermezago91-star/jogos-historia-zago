// Quadro de diálogo, sequências de falas, perguntas com nova tentativa, minijogo de tempo e avisos.
// Teclado: Enter ou Espaço = botão principal; 1, 2, 3 = alternativas (Enter nunca responde uma pergunta). Mouse e toque também funcionam.
import { $, shuffle } from '../util.js';
import { teclaUsada } from '../jogador/entrada.js';
import { pararVoz } from './voz.js';

let seq = [], si = 0, toastT = 0;
// Uma mesma pressão de Enter/Espaço não pode abrir o quadro E clicar o botão que acabou de aparecer:
// botões novos só aceitam o teclado depois que a tecla for solta.
let teclaAbaixo = false, esperaSoltar = false;
const ehConfirma = k => k === 'Enter' || k === ' ';
window.addEventListener('keydown', e => { if (ehConfirma(e.key)) teclaAbaixo = true; }, true);
window.addEventListener('keyup', e => { if (ehConfirma(e.key)) { teclaAbaixo = false; setTimeout(() => { esperaSoltar = false; }, 0); } }, true);

export function dialogoAberto() { return !$('dlg').hidden; }

// btns: [{t, f, main, ghost}]; sem botões, "Continuar" passa para a próxima fala da sequência
export function dlg(role, who, html, btns) {
  $('dRole').textContent = role; $('dWho').textContent = who; $('dTxt').innerHTML = html;
  setBtns(btns || [{ t: 'Continuar ▸', main: true, f: proxima }]);
  $('dlg').hidden = false; $('dlg').scrollTop = 0;
}
export function setBtns(list) {
  const B = $('dBtns'); B.innerHTML = '';
  esperaSoltar = teclaAbaixo;
  list.forEach(b => {
    const e = document.createElement('button'); e.textContent = b.t;
    if (b.ghost) e.className = 'ghost'; if (b.main) e.dataset.main = '1';
    e.onclick = ev => { if (esperaSoltar && ev.detail === 0) return; b.f(); }; // detail 0 = clique vindo do teclado
    B.appendChild(e);
  });
  // foco só no botão principal: numa pergunta (sem principal) Enter não pode escolher a 1ª alternativa sem querer
  const m = B.querySelector('[data-main]');
  if (m) m.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
export function fecharDialogo() { $('dlg').hidden = true; pararTempo(); pararVoz(); }

export function sequencia(passos) { seq = passos; si = 0; seq[0](); }
export function proxima() { si++; if (seq[si]) seq[si](); }

export function aviso(txt, ms = 2600) {
  const el = $('toast'); el.textContent = txt; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms);
}

// perguntas: alternativas embaralhadas; errar dá dica e nova tentativa. placar conta só a primeira tentativa.
export function perguntas(titulo, qs, placar, aoFim) {
  let i = 0;
  const ask = primeira => {
    const Q = qs[i], opts = shuffle(Q.o.map((t, k) => ({ t, k })));
    dlg(titulo + ' · pergunta ' + (i + 1) + ' de ' + qs.length, Q.who || 'O que você descobriu?', '<p>' + Q.q + '</p>',
      opts.map((o, n) => ({ t: (n + 1) + '. ' + o.t, f: () => {
        const ok = o.k === Q.c;
        if (primeira) placar(ok);
        if (ok) {
          $('dTxt').innerHTML = '<div class="fb ok"><b>Isso mesmo!</b> ' + Q.e + '</div>';
          setBtns([{ t: 'Continuar ▸', main: true, f: () => { i++; if (i < qs.length) ask(true); else aoFim(); } }]);
        } else {
          $('dTxt').innerHTML = '<div class="fb no"><b>Ainda não.</b> <b>Dica:</b> ' + Q.h + '</div>';
          setBtns([{ t: 'Tentar de novo ↺', main: true, f: () => ask(false) }]);
        }
      } })));
  };
  ask(true);
}

// pôr etapas em ordem: errar não apaga o que já está certo (orderTask do original)
export function ordenar(titulo, who, intro, etapas, aoFim) {
  const feitas = [];
  const draw = msg => {
    const resto = shuffle(etapas.filter(s => !feitas.includes(s)));
    dlg(titulo, who, '<section><span class="mgp">' + intro + '</span><span class="mis-list">' +
      etapas.map((s, k) => '<span>' + (k + 1) + 'ª etapa: ' + (feitas[k] ? '<b class="mis-done">' + feitas[k] + ' ✓</b>' : '...') + '</span>').join('') +
      '</span><span class="src mgp" id="ordInfo">' + (msg || 'Escolha a etapa que vem agora.') + '</span></section>',
      resto.map((s, n) => ({ t: (n + 1) + '. ' + s, f: () => {
        if (s !== etapas[feitas.length]) { $('ordInfo').innerHTML = '<b>Ainda não.</b> Pense no que precisa acontecer <b>antes</b> disso.'; return; }
        feitas.push(s);
        if (feitas.length === etapas.length) { aviso('Tudo na ordem certa!'); aoFim(); } else draw('Certo! E depois?');
      } })));
  };
  draw();
}

/* ---------- minijogo de tempo: marcador vai e volta; acerte a faixa verde ---------- */
let TEMPO = null;
export function htmlTempo(txt, legenda) {
  return '<section><span class="mgp">' + txt + '</span><span class="tbar" aria-hidden="true"><span class="tz"></span><span class="tm"></span></span><span class="src mgp" id="tInfo">' + legenda + '</span></section>';
}
export function iniciarTempo({ speed = 1.1, zone = .18 } = {}) {
  pararTempo();
  const T = { pos: 0, dir: 1, speed, zone }; TEMPO = T;
  ajustarFaixa(zone);
  let last = performance.now();
  const loop = () => {
    if (TEMPO !== T) return;
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    T.pos += T.dir * T.speed * dt;
    if (T.pos > 1) { T.pos = 1; T.dir = -1; } if (T.pos < 0) { T.pos = 0; T.dir = 1; }
    const m = document.querySelector('#dTxt .tm'); if (m) m.style.left = (T.pos * 100) + '%';
    requestAnimationFrame(loop);
  };
  loop();
}
export function facilitarTempo(speed, zone) { if (!TEMPO) return; TEMPO.speed = speed; TEMPO.zone = zone; ajustarFaixa(zone); }
function ajustarFaixa(zone) { const z = document.querySelector('#dTxt .tz'); if (z) { z.style.left = (50 - zone * 50) + '%'; z.style.width = (zone * 100) + '%'; } }
export function acertouTempo() { return TEMPO ? Math.abs(TEMPO.pos - .5) <= TEMPO.zone / 2 : false; }
export function pararTempo() { TEMPO = null; }
export function tempoAtivo() { return TEMPO; }

/* ---------- teclado no diálogo ---------- */
window.addEventListener('keydown', e => {
  if (!dialogoAberto() || e.repeat || teclaUsada(e)) return;
  const B = [...$('dBtns').querySelectorAll('button')];
  if (e.key === 'Enter' || e.key === ' ') {
    // o foco já está num botão: o navegador clica nele sozinho com Enter/Espaço
    if (document.activeElement && B.includes(document.activeElement)) return;
    const m = B.find(b => b.dataset.main); if (m) { e.preventDefault(); m.click(); }
  } else if (/^[1-9]$/.test(e.key)) {
    const b = B[+e.key - 1]; if (b && /^\d\. /.test(b.textContent)) { e.preventDefault(); b.click(); }
  }
});
