// Atividade da oficina de cerâmica (original: "A missão do vaso", index.html), na praça das Oficinas do Cerâmico.
// Não é missão do capítulo: fica disponível a qualquer hora, junto do mestre oleiro. Cinco passos: amassar a argila,
// centralizar no torno (minijogo de tempo), escolher a forma, escolher a pintura e a pergunta do forno; o mestre paga 3 óbolos.
// O mestre paga 3 óbolos na bolsa, uma vez por jogo salvo (D-049); o vaso feito vai para a prateleira e é restaurado ao continuar.
import { $, shuffle } from '../util.js';
import { CERAMICO } from '../mundo/ceramico.js';
import { colocarPeca } from '../motor/assets.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, setBtns, proxima, sequencia, aviso, htmlTempo, iniciarTempo, acertouTempo, pararTempo, facilitarTempo, tempoAtivo } from '../ui/dialogo.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { prender, soltar } from './missao.js';
import { vasoDaOficina, registrarVaso, quandoMudar } from '../sistemas/descobertas.js';

const PECA = 'gregos/classical-pottery-set.glb';
const ROLE = n => 'Oficina de cerâmica · ' + n + ' de 5';
let feito = null;   // {forma, tecnica} depois de fazer o vaso

// deixa a atividade pronta para fazer de novo (teste): argila de volta no torno, vaso tirado da prateleira
export function rearmarOficina() {
  feito = null; if (CERAMICO.argila) CERAMICO.argila.visible = true;
  const v = CERAMICO.vasoFeito; if (v) { v.parent && v.parent.remove(v); const i = CERAMICO.detalhes.indexOf(v); if (i >= 0) CERAMICO.detalhes.splice(i, 1); CERAMICO.vasoFeito = null; }
}

function atualizarVaso() {
  const vaso = vasoDaOficina();
  if (vaso === feito) return;
  rearmarOficina();
  if (!vaso) return;
  feito = vaso;
  CERAMICO.argila.visible = false;
  colocarPeca(PECA, vaso.forma, CERAMICO.g, { x: 1.25, y: 1.24, z: -2.1, s: .12 }).then(m => {
    if (!m) return;
    if (feito !== vaso) { CERAMICO.g.remove(m); return; }
    CERAMICO.vasoFeito = m;
    CERAMICO.detalhes.push(m);
  });
}

export function ligarOficina() {
  quandoMudar(atualizarVaso);
  registrarFonte(() => [{
    id: 'oficina', x: CERAMICO.frente[0], z: CERAMICO.frente[1], r: 3.2,
    texto: feito ? 'Ver o seu vaso na prateleira' : 'Fazer um vaso com o mestre',
    f: () => { if (feito) aviso('O seu vaso está na prateleira, secando para ir ao mercado. Bom trabalho!'); else fazerVaso(); }
  }], { prio: 1 });
}

function fazerVaso() {
  const m = CERAMICO.mestre; prender(m.x, m.z, 1.2); virarPara(m.x, m.z); m.gesture = 1;
  let amassou = 0, tentativas = 0, forma = null, tecnica = null;
  const fim = () => { pararTempo(); m.gesture = 0; soltar(); };
  const numerar = (lista, f) => lista.map((t, i) => ({ t: (i + 1) + '. ' + t, f: () => f(i) }));

  sequencia([
    // 1 de 5 · amassar
    () => dlg(ROLE(1), 'Amassar a argila', '<section><span class="mgp">O mestre entrega um bloco de argila molhada. Antes de tudo, é preciso <b>amassar</b> bem para tirar as bolhas de ar. Se ficar ar dentro, o vaso <b>racha no forno</b>.</span><span class="tapcount" id="tapN">0 de 8</span></section>',
      [{ t: 'Amassar! 👐', main: true, f: () => { amassou++; $('tapN').textContent = amassou + ' de 8'; if (amassou >= 8) { aviso('Argila pronta, sem bolhas de ar.'); proxima(); } } }]),
    // 2 de 5 · centralizar no torno (minijogo de tempo)
    () => {
      dlg(ROLE(2), 'Centralizar no torno', htmlTempo('O menino gira o torno. Nikos precisa <b>centralizar</b> a argila: aperte quando o marcador estiver na <b>faixa verde</b>.', 'Botão, barra de espaço ou Enter.'),
        [{ t: 'Agora! 🎯', main: true, f: () => {
          tentativas++;
          if (acertouTempo()) { pararTempo(); aviso('A argila ficou bem no centro.'); proxima(); }
          else {
            $('tInfo').textContent = tentativas < 3 ? 'Quase! A argila ficou torta. Tente de novo.' : 'O mestre segura suas mãos e ajuda. Tente mais uma vez, agora mais devagar.';
            if (tentativas >= 3 && tempoAtivo()) facilitarTempo(.6, .3);
          }
        } }]);
      iniciarTempo({ speed: 1.15, zone: .2 });
    },
    // 3 de 5 · a forma
    () => dlg(ROLE(3), 'Que vaso fazer?', '<p>O mestre pergunta: "Que forma você vai dar ao vaso?"</p>',
      numerar(['Ânfora: guardar vinho ou azeite', 'Hídria: buscar água na fonte', 'Kílix: taça de beber vinho'], i => { forma = ['Amphora_Tall', 'Vase_Wide', 'Bowl_1'][i]; proxima(); })),
    // 4 de 5 · a pintura
    () => dlg(ROLE(4), 'Como pintar?', '<p>Depois de secar um pouco, o vaso é pintado com um <b>barro líquido</b> bem fino. Qual técnica Nikos vai usar?</p>',
      numerar(['Figuras negras: desenhos pretos no fundo laranja', 'Figuras vermelhas: fundo preto e figuras cor de barro'], i => { tecnica = i ? 'vermelhas' : 'negras'; proxima(); })),
    () => dlg(ROLE(4), 'Boa escolha', tecnica === 'vermelhas'
      ? '<p>As <b>figuras vermelhas</b> são a moda em Atenas agora. O pintor deixa as figuras na cor do barro e pinta o fundo. Assim, dá para desenhar músculos, dobras de roupa e rostos com pincel fino.</p>'
      : '<p>As <b>figuras negras</b> são a técnica mais antiga. O pintor desenha as figuras com barro líquido e risca os detalhes com uma ponta. Em 415 a.C., quase ninguém usa mais: a moda agora são as <b>figuras vermelhas</b>. Mas alguns vasos de festa ainda são feitos assim.</p>'),
    // 5 de 5 · o forno
    () => {
      const Q = { q: 'No forno, o barro líquido da pintura fica <b>preto e brilhante</b>, mas o resto do vaso fica <b>laranja</b>. Como o oleiro consegue isso?',
        o: ['Pinta de preto depois de queimar', 'Fecha a entrada de ar do forno por um tempo e depois abre de novo', 'Usa dois fornos diferentes'], c: 1,
        e: 'O forno passa por três fases. Com ar, tudo fica vermelho. Sem ar, com fumaça, tudo fica preto. Quando o ar volta, a parte grossa do vaso volta a ficar laranja, mas o barro fino da pintura continua preto e brilhante.' };
      const ordem = shuffle(Q.o.map((t, k) => ({ t, k })));
      dlg(ROLE(5), 'Queimar no forno', '<p>' + Q.q + '</p>', ordem.map((o, n) => ({ t: (n + 1) + '. ' + o.t, f: () => {
        const ok = o.k === Q.c;
        $('dTxt').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Isso mesmo.' : 'Não foi assim.') + '</b> ' + (ok ? '' : 'A resposta é: <b>' + Q.o[Q.c] + '</b>. ') + Q.e + '</div>';
        setBtns([{ t: 'Tirar o vaso do forno ▸', main: true, f: proxima }]);
      } })));
    },
    // pagamento
    () => {
      const paga = registrarVaso(forma, tecnica);
      dlg('Oficina de cerâmica', paga ? 'O mestre paga Nikos' : 'Mais um vaso para o mercado', '<p>O vaso saiu do forno inteiro! O mestre olha com cuidado e põe na prateleira para vender no mercado.</p>' + (paga
        ? '<p>Ele paga <b>3 óbolos</b> pelo trabalho de meio dia, e eles já estão na bolsa de Nikos. Um artesão com experiência ganha cerca de <b>1 dracma por dia</b> (6 óbolos).</p>'
        : '<p>O mestre já pagou o seu primeiro vaso. Este vai para a prateleira, e a bolsa de Nikos fica como está.</p>'),
        [{ t: 'Voltar a passear ▸', main: true, f: fim }]);
    }
  ]);
}
