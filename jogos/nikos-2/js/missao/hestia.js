// Missão-piloto: Héstia, o fogo do lar (Livro dos Deuses, capítulo 1). Textos do Nikos original (index.html, etapas 0 a 2).
import { $ } from '../util.js';
import { P } from '../estado.js';
import { CASA, pontoCasa } from '../mundo/casa-nikos.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, proxima, perguntas, aviso, htmlTempo, iniciarTempo, acertouTempo, pararTempo, facilitarTempo } from '../ui/dialogo.js';
import { MIS, avancar, placar, ganhar, recolher, prender, soltar } from './missao.js';

export const HESTIA = {
  id: 'hestia', n: 'Héstia', sym: '🔥', rw: 'Chama de Héstia', d: 'Deusa do <b>fogo do lar</b>. Irmã mais velha de Zeus.'
};

const PERGUNTAS = [
  { q: 'Quem era <b>Héstia</b>?', o: ['A deusa do fogo do lar e da casa', 'A deusa da caça', 'O deus do mar'], c: 0, h: 'Lembre do lugar onde o avô contou a história.', e: 'Héstia protegia o <b>fogo</b> que ficava no centro de cada casa.' },
  { q: 'Por que o fogo do lar era tão importante para a família?', o: ['Servia para cozinhar e aquecer, e era o centro da casa', 'Só servia para iluminar as ruas', 'Era aceso apenas nas grandes festas da cidade'], c: 0, h: 'Pense no que você acabou de fazer na cozinha.', e: 'Sem o fogo, não havia comida quente. Por isso ele era <b>sagrado</b>.' },
  { q: 'O que a família fazia antes de comer?', o: ['Dava um pouco de comida ou vinho a Héstia, no fogo', 'Apagava o fogo para economizar lenha', 'Ia até o Partenon pedir licença'], c: 0, h: 'O avô jogou uma coisa no fogo antes da refeição.', e: 'Essa pequena oferenda se chama <b>libação</b> quando é feita com vinho.' }
];

export function etapasHestia() {
  const AVO = pontoCasa(3.2, -1.6), COZINHA = pontoCasa(2.6, -5.4), FOGO = pontoCasa(5.3, -6.2);
  const avo = CASA.avo;
  const falarComAvo = (texto, f) => ({ id: 'avo', x: AVO[0], z: AVO[1], r: 2.6, texto, f });
  const conversa = () => { prender(AVO[0], AVO[1]); virarPara(AVO[0], AVO[1]); avo.gesture = 1; };

  return [
    // ---------- 0. o avô e o livro ----------
    {
      m: 'intro', titulo: 'O presente do avô', desc: () => 'Fale com o avô, no pátio de casa.', alvo: () => AVO,
      pontos: () => [falarComAvo('Falar com o avô', () => { conversa(); sequencia([
        () => dlg('Em casa, no Cerâmico', 'O avô de Nikos', '<p>De manhã cedo, o avô chama Nikos no pátio. Ele segura um livro feito de folhas de <b>papiro</b>, ainda em branco.</p><p>"Nikos, você conhece <b>todos</b> os nossos deuses? Explore Atenas, descubra as histórias deles e complete este livro."</p>'),
        () => dlg('O Livro dos Deuses', 'Como funciona', '<p>Em cada missão, siga a <b>luz dourada</b> e a <b>seta</b> sobre a cabeça de Nikos. O painel mostra o que fazer agora.</p><p>Ao terminar uma missão, uma página do <b>Livro dos Deuses</b> fica pronta.</p><p class="hoje">Os gregos não tinham um livro assim: ele é uma ideia do jogo para guardar o que você aprende.</p>'),
        () => dlg('O avô de Nikos', 'A primeira pista', '<p>"Comece por quem cuida da nossa própria casa. Procure o lugar onde a família <b>prepara a comida</b>... Mas antes, traga o que falta: a <b>lenha</b>, a <b>água</b> e a <b>panela</b>."</p>',
          [{ t: 'Procurar ▸', main: true, f: () => { avo.gesture = 0; soltar(); avancar(); } }])
      ]); })]
    },
    // ---------- 1. recolher lenha, água e panela ----------
    {
      m: 'hestia', titulo: 'Héstia · o fogo do lar',
      desc: () => 'Recolha a lenha, a água e a panela no pátio. Faltam ' + CASA.itens.filter(i => !MIS.itens.includes(i.id)).length + '.',
      entrar: () => CASA.itens.forEach(i => { i.g.visible = !MIS.itens.includes(i.id); }),
      alvo: () => { let b = null, bd = 1e9; for (const i of CASA.itens) if (!MIS.itens.includes(i.id)) { const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < bd) { b = [i.x, i.z]; bd = d; } } return b; },
      pontos: () => CASA.itens.filter(i => !MIS.itens.includes(i.id)).map(i => ({ id: 'item:' + i.id, x: i.x, z: i.z, r: 1.7, texto: 'Pegar ' + i.nome, f: () => {
        i.g.visible = false; recolher(i.id); aviso('Nikos pegou ' + i.nome + '.');
        if (CASA.itens.every(q => MIS.itens.includes(q.id))) { aviso('Tudo pronto! Agora leve para a cozinha.'); avancar(); }
      } }))
    },
    // ---------- 2. acender o fogo, a história e as perguntas ----------
    {
      m: 'hestia', titulo: 'Héstia · o fogo do lar', desc: () => 'Leve tudo para a cozinha e acenda o fogo.', alvo: () => COZINHA,
      entrar: () => CASA.itens.forEach(i => { i.g.visible = false; }),
      pontos: () => [{ id: 'fogo', x: COZINHA[0], z: COZINHA[1], r: 2.2, texto: 'Acender o fogo', f: () => {
        prender(FOGO[0], FOGO[1], 1.0); virarPara(FOGO[0], FOGO[1]);
        let hits = 0, miss = 0;
        sequencia([
          () => {
            dlg('Na cozinha', 'Acender o fogo', htmlTempo('Nikos coloca a lenha sobre as brasas da noite. Sopre na hora certa: toque quando o marcador estiver na <b>faixa verde</b>. <b id="fireN">0 de 3</b>', 'Botão, barra de espaço ou Enter.'),
              [{ t: 'Soprar! 💨', main: true, f: () => {
                if (acertouTempo()) {
                  hits++; $('fireN').textContent = hits + ' de 3'; aviso('A brasa ficou mais vermelha!');
                  if (hits >= 3) { pararTempo(); proxima(); }
                } else {
                  miss++; $('tInfo').textContent = miss < 3 ? 'Quase! Espere o marcador chegar no verde.' : 'O avô sopra junto com você. Agora fica mais fácil.';
                  if (miss >= 3) facilitarTempo(.6, .32);
                }
              } }]);
            iniciarTempo({ speed: 1, zone: .22 });
          },
          () => { avo.gesture = 1; dlg('O fogo pegou!', 'O avô conta uma história', '<p>"Muito bem. Agora escute. <b>Héstia</b> é a filha mais velha de Cronos e Reia, irmã de Zeus. Ela pediu a Zeus para <b>nunca se casar</b> e ficar cuidando do fogo."</p><p>"Por isso, em toda casa, o fogo do centro é dela. E ela recebe a <b>primeira oferenda</b>: antes de comer, damos um pouco a Héstia."</p>'); },
          () => dlg('O avô de Nikos', 'O fogo da família', '<p>O avô joga um pedaço de pão e algumas gotas de vinho no fogo.</p><p>"Quando um bebê nasce, alguns dias depois nós o levamos <b>em volta do fogo</b>. É assim que ele passa a fazer parte da família."</p><p>"A cidade também tem um fogo comum, que nunca se apaga. Quem parte para fundar uma cidade nova leva uma chama dele."</p>'),
          () => perguntas('Missão de Héstia', PERGUNTAS, placar, () => {
            avo.gesture = 0; ganhar(HESTIA.id);
            dlg('Página do livro', 'Descoberta ' + MIS.got.length + ' de 15', '<section><span class="mis-reward">' + HESTIA.sym + '</span><span class="mgp">Você encontrou <b>' + HESTIA.n + '</b> e recebeu: <b>' + HESTIA.rw + '</b>.</span><span class="mgp">' + HESTIA.d + '</span><span class="mgp">Acertos de primeira: <b>' + MIS.right + ' de ' + MIS.total + '</b>.</span></section>',
              [{ t: 'Continuar ▸', main: true, f: () => { soltar(); avancar(); } }]);
          })
        ]);
      } }]
    },
    // ---------- 3. missão concluída (fim do protótipo) ----------
    { m: 'fim', titulo: 'Missão de Héstia concluída', desc: () => 'Explore Atenas à vontade. As missões de Atena e Hermes ainda serão migradas para esta versão.' }
  ];
}
