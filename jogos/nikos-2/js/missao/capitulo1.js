// Capítulo 1 "Minha cidade": Héstia → Atena → Hermes → de volta ao avô (Livro dos Deuses do Nikos original).
import { shuffle } from '../util.js';
import { CASA, pontoCasa } from '../mundo/casa-nikos.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, proxima, perguntas } from '../ui/dialogo.js';
import { abrirLivro } from '../ui/livro.js';
import { MIS, placar, avancar, prender, soltar } from './missao.js';
import { etapasHestia } from './hestia.js';
import { etapasAtena } from './atena.js';
import { etapasHermes } from './hermes.js';

export const NOMES = { intro: 'Começo', hestia: 'Missão 1 de 3', atena: 'Missão 2 de 3', hermes: 'Missão 3 de 3', fim: 'Fim do capítulo', livre: 'Capítulo concluído' };

export function etapasCapitulo1(scene) {
  const AVO = pontoCasa(3.2, -1.6), avo = CASA.avo;
  return [
    ...etapasHestia(),
    ...etapasAtena(scene),
    ...etapasHermes(scene),
    // ---------- fim do capítulo: de volta ao avô ----------
    {
      m: 'fim', titulo: 'De volta para casa', desc: () => 'Mostre o livro ao avô, no pátio de casa.', alvo: () => AVO,
      pontos: () => [{ id: 'avo', x: AVO[0], z: AVO[1], r: 2.6, texto: 'Mostrar o livro ao avô', f: () => {
        prender(AVO[0], AVO[1]); virarPara(AVO[0], AVO[1]); avo.gesture = 1;
        sequencia([
          () => dlg('Em casa', 'O avô de Nikos', '<p>O avô folheia o livro devagar. "Héstia, Atena e Hermes... Três deuses num só dia! Antes de descansar, vamos ver se você lembra."</p>'),
          () => perguntas('Desafio do capítulo', shuffle([
            { who: 'O avô pergunta', q: 'Qual deus combina com cada lugar? Onde você encontrou <b>Hermes</b>?', o: ['Nas hermas e no mercado', 'Na cozinha de casa', 'Dentro do Partenon'], c: 0, h: 'Lembre dos recados que você levou.', e: 'Hermes protege as <b>ruas</b> e o <b>comércio</b>.' },
            { who: 'O avô pergunta', q: 'O que Poseidon fez brotar da rocha na disputa com Atena?', o: ['Uma fonte de água salgada', 'Uma oliveira', 'Uma lira'], c: 0, h: 'Poseidon é o deus do mar.', e: 'Água <b>salgada</b>, como a do mar. A oliveira foi mais útil.' },
            { who: 'O avô pergunta', q: 'Por que a família dá a primeira oferenda a Héstia?', o: ['Porque ela protege o fogo e a casa', 'Porque ela é a deusa da guerra', 'Porque ela cuida dos navios'], c: 0, h: 'Lembre do fogo da cozinha.', e: 'O fogo é o <b>coração da casa</b>.' }
          ]), placar, proxima),
          () => {
            avo.gesture = 0; const pct = MIS.total ? Math.round(MIS.right / MIS.total * 100) : 0;
            dlg('Capítulo 1 concluído', 'Minha cidade', '<p>Você descobriu <b>3 de 15</b> deuses: Héstia, Atena e Hermes.</p><p><b>Acertos de primeira:</b> ' + MIS.right + ' de ' + MIS.total + ' (' + pct + '%). Errar faz parte: o importante é tentar de novo.</p><p>O avô fecha o livro: "Amanhã tem mais. Ainda faltam doze deuses... e a cidade inteira para entender."</p><p class="hoje">O <b>capítulo 2</b> ainda está sendo construído. Enquanto isso, passeie à vontade e abra o Livro dos Deuses para relembrar.</p>',
              [{ t: 'Passear por Atenas ▸', main: true, f: () => { soltar(); avancar(); } },
               { t: '📖 Abrir o livro', ghost: true, f: () => { soltar(); avancar(); abrirLivro(); } }]);
          }
        ]);
      } }]
    },
    // ---------- depois do capítulo: passeio livre ----------
    { m: 'livre', titulo: 'Passeie por Atenas', desc: () => 'O capítulo 2 ainda está sendo construído. Explore a cidade e abra o Livro dos Deuses (B) para relembrar.' }
  ];
}
