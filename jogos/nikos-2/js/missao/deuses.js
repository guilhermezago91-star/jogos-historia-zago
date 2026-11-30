// Os 15 deuses do Livro dos Deuses (textos do Nikos original, index.html, GODS) e a página que se ganha ao fim de cada missão.
import { dlg } from '../ui/dialogo.js';
import { abrirLivro } from '../ui/livro.js';
import { MIS, ganhar, soltar, avancar } from './missao.js';

export const DEUSES = [
  { id: 'hestia', n: 'Héstia', sym: '🔥', rw: 'Chama de Héstia', d: 'Deusa do <b>fogo do lar</b>. Irmã mais velha de Zeus.',
    m: 'Pediu a Zeus para nunca se casar e ficar cuidando do fogo. Por isso, recebia a <b>primeira oferenda</b> em cada casa.', l: 'A cozinha da casa de Nikos',
    r: { q: 'Onde Héstia era honrada todos os dias?', o: ['No fogo de cada casa', 'Só no alto da Acrópole', 'No porto do Pireu'], c: 0, e: 'Cada família tinha o seu fogo, e cada fogo era de Héstia.' } },
  { id: 'atena', n: 'Atena', sym: '🦉', rw: 'Coruja de Atena', d: 'Deusa da <b>sabedoria</b> e da <b>estratégia</b> na guerra. Protetora de Atenas.',
    m: 'Disputou a cidade com Poseidon. Ele fez brotar água salgada da rocha; ela deu a <b>oliveira</b>, e venceu.', l: 'A Acrópole, o Partenon e os olivais',
    r: { q: 'Que presente Atena deu à cidade?', o: ['A oliveira', 'Um cavalo', 'Uma fonte de água salgada'], c: 0, e: 'A oliveira dava azeitonas, azeite e madeira.' } },
  { id: 'hermes', n: 'Hermes', sym: '⚚', rw: 'Caduceu de Hermes', d: '<b>Mensageiro</b> dos deuses. Protege os <b>viajantes</b> e os <b>comerciantes</b>.',
    m: 'No dia em que nasceu, fez a primeira <b>lira</b> com o casco de uma tartaruga e roubou as vacas de Apolo, fazendo-as andar de costas.', l: 'A ágora e as hermas',
    r: { q: 'Quem Hermes protegia?', o: ['Viajantes e comerciantes', 'Só os soldados', 'Os peixes do mar'], c: 0, e: 'Por isso havia hermas nas portas, nas ruas e nos caminhos.' } },
  { id: 'hefesto', n: 'Hefesto', sym: '🔨', p: 'Onde o fogo e o martelo trabalham o bronze.' },
  { id: 'dionisio', n: 'Dionísio', sym: '🎭', p: 'Onde se usam máscaras para contar histórias.' },
  { id: 'zeus', n: 'Zeus', sym: '⚡', p: 'O rei dos deuses tem um grande altar e jogos famosos.' },
  { id: 'poseidon', n: 'Poseidon', sym: '🔱', p: 'Onde ficam os navios e o cheiro de mar.' },
  { id: 'hera', n: 'Hera', sym: '👑', p: 'A rainha dos deuses protege o casamento.' },
  { id: 'apolo', n: 'Apolo', sym: '🎵', p: 'Ouça a lira e procure quem prevê o futuro.' },
  { id: 'artemis', n: 'Ártemis', sym: '🏹', p: 'Siga as pegadas dos animais, longe da cidade.' },
  { id: 'demeter', n: 'Deméter', sym: '🌾', p: 'No trigal, uma mãe procura a filha.' },
  { id: 'afrodite', n: 'Afrodite', sym: '🍎', p: 'Uma maçã de ouro causou uma grande briga.' },
  { id: 'ares', n: 'Ares', sym: '🛡️', p: 'Onde os soldados treinam em formação.' },
  { id: 'asclepio', n: 'Asclépio', sym: '🐍', p: 'Um bastão com uma serpente cura os doentes.' },
  { id: 'hades', n: 'Hades', sym: '🗝️', p: 'No Cerâmico, onde ficam os túmulos.' }
];

// página do livro ao fim de uma missão; Continuar passa para a próxima etapa
export function recompensa(id) {
  ganhar(id);
  const g = DEUSES.find(x => x.id === id);
  dlg('Página do livro', 'Descoberta ' + MIS.got.length + ' de ' + DEUSES.length,
    '<section><span class="mis-reward">' + g.sym + '</span><span class="mgp">Você encontrou <b>' + g.n + '</b> e recebeu: <b>' + g.rw + '</b>.</span><span class="mgp">' + g.d + '</span></section>',
    [{ t: 'Continuar ▸', main: true, f: () => { soltar(); avancar(); } },
     { t: '📖 Ver a página', ghost: true, f: () => { soltar(); avancar(); abrirLivro(id); } }]);
}
