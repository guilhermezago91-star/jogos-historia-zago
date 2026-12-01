// Cartões e atividades do Cerâmico do Nikos 1.0 (Fase 8.1): a casa (planta, tear, crianças, pátio, cozinha, despensa, fuso, pano), a oficina,
// o Dípilo, o mensageiro, a taverna (com o jogo de astrágalos) e o jantar da família. Mesma mecânica da Ágora: cada atividade é a AÇÃO do
// cartão do lugar (ACOES, de agora-atividades.js). Textos copiados do original (ceramico-textos.js); a exceção é o cartão do Dípilo (ver abaixo).
// Dependências: o jantar do original vem depois da assembleia na Pnyx ("Como foi na Pnyx?"); aqui, até a Pnyx existir (D-053: agora o relato da mãe vem do voto de Nikos), a mãe ouve o relato
// genérico que o próprio original já tinha (voteTxt sem voto). Dia e noite: o jantar não escurece o céu (sistema global ainda não migrado).
import { canStand } from '../mundo/colisao.js';
import { CASA } from '../mundo/casa-nikos.js';
import { CERAMICO, DIPILO } from '../mundo/ceramico.js';
import { JANTAR, ligarJantar } from '../mundo/casa-detalhes.js';
import { TAVERNA, MENSAGEIRO } from '../mundo/ceramico-povo.js';
import { dlg, setBtns, sequencia, proxima } from '../ui/dialogo.js';
import { marcarFeito, feito } from '../sistemas/descobertas.js';
import { prender, soltar } from './missao.js';
import { virarPara } from '../jogador/nikos.js';
import { CARTOES_TXT } from './agora-textos.js';
import { CERAMICO_TXT } from './ceramico-textos.js';
import { ACOES } from './agora-atividades.js';
import { $ } from '../util.js';

export const PONTOS_CER = {};   // cartões do Cerâmico: id → {p, foco, r, regiao}; lido por agora-lugares.js
const voltar = () => soltar();
const livre = (titulo, html) => dlg('Uma descoberta do cotidiano', titulo, html, [{ t: 'Voltar a explorar a cidade ▸', main: true, f: voltar }]);
const trocar = (html, botoes) => { $('dTxt').innerHTML = html; setBtns(botoes); };
const continuar = [{ t: 'Continuar ▸', main: true, f: proxima }];

// ponto caminhável mais perto do pedido: o cartão nunca fica dentro de uma parede, de um móvel ou num canto fechado. Para os cartões da casa,
// a busca parte do portão e só vale o que se alcança andando (grade de 0,5 u, folga de 0,5 u).
let ALCANCA = null;
const ok = (a, b, f = .5) => canStand(a, b) && canStand(a + f, b) && canStand(a - f, b) && canStand(a, b + f) && canStand(a, b - f);
function alcancaveis() {
  if (ALCANCA) return ALCANCA;
  const S = .5, [gx, gz] = noMundo(9.6, 0), X0 = CASA.x - 11, Z0 = CASA.z - 10, W = 46, H = 40, vis = new Uint8Array(W * H), lista = [];
  const q = [[Math.round((gx - X0) / S), Math.round((gz - Z0) / S)]]; vis[q[0][1] * W + q[0][0]] = 1;
  while (q.length) {
    const [i, j] = q.pop(), x = X0 + i * S, z = Z0 + j * S; if (!canStand(x, z)) continue; if (ok(x, z, .35)) lista.push([x, z]);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || vis[v * W + u]) continue; vis[v * W + u] = 1; q.push([u, v]); }
  }
  return (ALCANCA = lista);
}
function perto(x, z, daCasa = false) {
  if (daCasa) { let m = 1e9, p = [x, z]; for (const q of alcancaveis()) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < m) { m = d; p = q; } } return p; }
  if (ok(x, z)) return [x, z];
  for (let r = .4; r < 4; r += .4) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return [px, pz]; }
  return [x, z];
}
const noMundo = (lx, lz) => [CASA.x + lx, CASA.z + lz];

// o relato da mãe depende do que Nikos fez na Pnyx: votou pela guerra, votou contra, ou ainda nem foi (as outras reuniões também entram)
function relatoDaPnyx() {
  const viu = feito('assembleia'), guerra = feito('voto_sicilia_guerra');
  const outras = [feito('assembleia_trigo') && 'o preço do pão', feito('assembleia_ponte') && 'a ponte do Erídano'].filter(Boolean);
  const extra = outras.length ? '<p>Ele conta também que acompanhou outra reunião, sobre ' + outras.join(' e sobre ') + '.</p>' : '';
  const fim = '<p>A mãe fica em silêncio por um momento. "Se a frota partir, vão precisar de <b>remadores</b>..."</p>';
  if (!viu) return '<p>"Então, meu filho? Você foi à Pnyx hoje?"</p><p>Nikos ainda não assistiu à assembleia da Sicília. "Não fui, mãe. Mas na ágora só se fala disso: se a frota vai ou não vai."</p>' + extra + fim;
  return '<p>"Então, meu filho? A cidade decidiu ir à guerra na Sicília?"</p><p>Nikos conta como foi a assembleia: Nícias falou contra, Alcibíades falou a favor, e a grande maioria levantou a mão pela frota. ' + (guerra ? 'Ele mesmo levantou a mão <b>pela guerra</b>, com a maioria.' : 'Ele levantou a mão <b>contra a guerra</b>, com os poucos que queriam ficar, mas perdeu: agora a decisão vale para todos.') + '</p>' + extra + fim;
}

export function ligarCeramico() {
  Object.assign(CARTOES_TXT, CERAMICO_TXT);
  casa(); oficina(); dipilo(); mensageiro(); taverna(); jantar();
}

function cartao(id, p, foco, r = 1.2, daCasa = false) { PONTOS_CER[id] = { p: perto(p[0], p[1], daCasa), foco, r, regiao: 'Cerâmico' }; }

/* ---------- a casa de Nikos: oito cartões e três ações (planta, fiar e tecer, tecer) ---------- */
const PLANTA = '<div class="house-plan" role="img" aria-label="Planta de uma casa ateniense: pátio central, cozinha, quartos, tear e entrada"><span class="room">🛏️<br>Quartos</span><span class="room courtyard">🌿<br>Pátio sem teto</span><span class="room">🧵<br>Tear</span><span class="room">🍞<br>Cozinha</span><span class="room">🏺<br>Depósito</span><span class="room entrance">🚪<br>Entrada</span></div>';
function casa() {
  const foco = (lx, lz, h = 1.2) => [...noMundo(lx, lz), h];
  cartao('casa', noMundo(11, 0), foco(0, 0, 2), 1.8);
  cartao('tear', noMundo(-4.2, .6), foco(-5.75, 1.6, 1.4), 1.2, true);
  cartao('fuso_tocar', noMundo(-6.2, -3.2), foco(-7, -2.6, 1), 1.2, true);
  cartao('pano_tocar', noMundo(-5.7, 3.3), foco(-5.75, 1.6, 1.4), 1.2, true);
  cartao('criancas', noMundo(1.2, 1.9), foco(1.1, 2.6, .8), 1.0, true);
  cartao('patio', noMundo(1.0, -3.8), foco(1, 0, 1.2), 1.0, true);   // fora do alcance do avô (3,2 / -1,6; r 2,6): a missão ganha dos cartões e escondia este
  cartao('cozinha', noMundo(5.6, -5.9), foco(5.4, -6.2, 1.2), 1.2, true);
  cartao('despensa', noMundo(5.2, 5.8), foco(5.3, 6.2, 1), 1.2, true);
  ACOES.casa = () => ({ l: 'Observar os cômodos da casa', f: () => livre('Casa ateniense', PLANTA + '<p>A casa tem um <b>pátio central</b>. Em volta ficam os espaços para dormir, cozinhar, guardar alimentos e tecer roupas.</p>') });
  ACOES.fuso_tocar = () => ({ l: 'Ver a diferença entre fiar e tecer', f: () => livre('Fiar e tecer', '<p>🧶 <b>Fiar:</b> transformar lã em fio.</p><p>🪡 <b>Tecer:</b> cruzar os fios no tear e formar o tecido da roupa.</p>') });
  ACOES.pano_tocar = () => ({ l: 'Observar como se faz um tecido', f: () => livre('Tear da casa', '<p>A mulher passa os fios de um lado ao outro. A menina aprende a ajudar. <b>Tecer é fazer tecido com os fios.</b></p>') });
}

/* ---------- a oficina de cerâmica: o cartão (a atividade do vaso já é a ação da oficina, missao/oficina.js) ---------- */
function oficina() {
  const [fx, fz] = CERAMICO.frente, [cx, cz] = [CERAMICO.x, CERAMICO.z];
  // ao lado do ponto do mestre (que tem prioridade na atividade): meio caminho entre a frente e o canto da rua
  cartao('oficina', [fx, fz + 4.2], [cx, cz, 1.4], 1.6);
}

/* ---------- o Dípilo: o texto do original descreve o portão da fase helenística (dois portões em série); para 415 a.C. o jogo mostra o portão de
   pátio com duas passagens lado a lado (D-033). Nome e texto decididos na D-052: Portas Triásias, o futuro Dípilo. ---------- */
function dipilo() {
  CARTOES_TXT.dipilo = { t: 'As Portas Triásias, o futuro Dípilo', sub: 'A principal entrada de Atenas',
    txt: '<p>Esta é a maior entrada de Atenas. Em 415 a.C. ela se chama <b>Portas Triásias</b>. O nome <b>Dípilo</b>, "portão duplo", só vai aparecer mais de cem anos depois, quando o portão for reconstruído com dois portões, um atrás do outro.</p><p>Por enquanto, o portão tem um <b>pátio</b> recuado para dentro da muralha, cercado de muros e torres, com <b>duas passagens lado a lado</b> no fundo. Se um inimigo forçasse a entrada, ficaria preso no pátio, cercado pelos soldados nas torres e nos muros.</p><p>Por aqui passam a estrada para a <b>Academia</b> e o caminho da procissão das Panateneias. Lá fora fica o <b>Cerâmico</b>, o bairro dos oleiros, com o cemitério da cidade.</p><p>Do lado de fora da muralha há um <b>fosso seco</b>, que só se cruza pelas estradas, e, diante da torre oeste, um <b>muro de proteção</b> (<i>proteichisma</i>) que deixa um corredor para os guardas. Os arqueólogos encontraram esse muro e o fosso no Cerâmico; se o fosso tinha água, ninguém sabe ao certo.</p><p class="src">Os arqueólogos discutem como era o portão exatamente no tempo de Nikos. A forma que você vê é uma reconstrução provável.</p><p class="hoje">As ruínas do Dípilo ainda podem ser visitadas em Atenas, no sítio arqueológico do Cerâmico.</p>' };
  const C = DIPILO.c; if (!C) return;
  const [tx, tz] = DIPILO.t, [nx, nz] = DIPILO.n, h = C.profundidade / 2;
  cartao('dipilo', [DIPILO.x + tx * 3.6 + nx * h, DIPILO.z + tz * 3.6 + nz * h], [DIPILO.x + nx * h, DIPILO.z + nz * h, 2], 2.2);
}

/* ---------- o mensageiro ---------- */
function mensageiro() {
  const [x, z] = MENSAGEIRO.ponto; cartao('mensageiro', [x, z], [x - 2.2, z + 1.2, 1.4], 2.2);
}

/* ---------- a taverna e o jogo de astrágalos (knucklebones do original) ---------- */
function taverna() {
  const [fx, fz] = TAVERNA.frente; cartao('taverna', [fx, fz], [TAVERNA.x, TAVERNA.z, 1.4], 2.2);
  ACOES.taverna = () => ({ l: 'Jogar astrágalos ▸', f: astragalos });
}
function astragalos() {
  marcarFeito('taverna');
  const FACES = [1, 3, 4, 6], rola = () => [0, 0, 0, 0].map(() => FACES[Math.floor(Math.random() * 4)]);
  const nome = r => { if (new Set(r).size === 4) return 'o lance de Afrodite!'; if (r.every(v => v === 1)) return 'o "cão"! (o pior lance)'; return null; };
  const pontos = r => new Set(r).size === 4 ? 100 : r.every(v => v === 1) ? 0 : r.reduce((a, b) => a + b, 0);
  let eu = 0, ele = 0, rodada = 0;
  const mostra = r => r.map(v => '<b style="display:inline-block;min-width:34px;text-align:center;border:2px solid var(--clay);border-radius:6px;margin:2px;font-size:24px">' + v + '</b>').join('');
  const fim = () => dlg('Na taverna', 'Fim do jogo', (eu > ele ? '<p>Nikos ganhou! O remador paga a próxima rodada de vinho... bem misturado com água.</p>' : eu < ele ? '<p>O remador ganhou e ri alto. "Na assembleia você pode até ter sorte, rapaz, mas nos ossinhos, não!"</p>' : '<p>Empate! Os dois brindam e voltam a discutir sobre a Sicília.</p>') +
    '<p>Cada <b>astrágalo</b> tem quatro lados que valem <b>1, 3, 4 e 6</b>. O melhor lance era o de <b>Afrodite</b>, com os quatro lados diferentes. O pior era o <b>cão</b>, com quatro uns.</p><p class="hoje">Muitas crianças brasileiras jogam <b>cinco-marias</b> (ou <b>saquinhos</b>), um jogo que vem desses ossinhos antigos.</p>', [{ t: 'Sair da taverna ▸', main: true, f: voltar }]);
  const vez = () => {
    rodada++; const a = rola(), b = rola(), sa = pontos(a), sb = pontos(b); if (sa > sb) eu++; else if (sb > sa) ele++;
    dlg('Astrágalos · rodada ' + rodada + ' de 3', 'Os ossinhos rolam na mesa', '<section><span class="mgp">Nikos: ' + mostra(a) + (nome(a) ? ' <b>' + nome(a) + '</b>' : '') + '</span><span class="mgp">O remador: ' + mostra(b) + (nome(b) ? ' <b>' + nome(b) + '</b>' : '') + '</span><span class="mgp">Placar: Nikos <b>' + eu + '</b> × <b>' + ele + '</b> remador</span></section>',
      [{ t: rodada < 3 ? 'Jogar de novo 🎲' : 'Ver o resultado ▸', main: true, f: rodada < 3 ? vez : fim }]);
  };
  dlg('Na taverna', 'Um desafio', '<p>Um remador da frota chama Nikos para a mesa: "Uma partida de <b>astrágalos</b>? Três rodadas, quem somar mais ganha!"</p>', [{ t: 'Jogar 🎲', main: true, f: vez }, { t: 'Agora não', ghost: true, f: voltar }]);
}

/* ---------- o jantar da família (DINNER do original) ---------- */
function jantar() {
  const [mx, mz] = noMundo(...JANTAR.mesa);
  cartao('jantar', noMundo(JANTAR.mesa[0] + 2.8, JANTAR.mesa[1] + 2.2), [mx, mz, .9], 1.2, true);
  const fala = (quem) => { for (const k in JANTAR.familia) JANTAR.familia[k].gesture = 0; if (quem) quem.gesture = 1; };
  const F = JANTAR.familia;
  const quiz = (role, who, Q, f) => () => { fala(f); dlg(role, who, '<p>' + Q.q + '</p>', Q.o.map((t, i) => ({ t, f: () => {
    const ok = Q.c === undefined || i === Q.c, fb = Q.fb ? Q.fb[i] : Q.e;
    trocar('<div class="fb ' + (ok ? 'ok' : 'no') + '">' + (Q.c !== undefined ? '<b>' + (ok ? 'Isso mesmo.' : 'Não poderia.') + '</b> ' + (ok ? '' : 'A resposta é: <b>' + Q.o[Q.c] + '</b>. ') : '') + fb + '</div>', continuar); } }))); };
  const fim = () => { fala(null); ligarJantar(false); soltar(); };
  ACOES.jantar = () => ({ l: 'Jantar com a família', f: () => {
    marcarFeito('jantar'); ligarJantar(true); prender(mx, mz, .9); virarPara(mx, mz); fala(null);
    sequencia([
      () => dlg('Em casa, à noite', 'O jantar da família', '<p>Já é noite. Em casa, a mãe de Nikos acendeu a <b>lamparina de azeite</b>. A família se senta em volta da mesa baixa, no pátio: a mãe, a irmã mais nova e o avô.</p><p>No jantar tem <b>pão de cevada</b>, <b>lentilhas</b>, <b>azeitonas</b>, <b>figos secos</b>, <b>queijo</b> e <b>cebola</b>. Para beber, vinho bem misturado com <b>água</b> num vaso grande, o <b>krater</b>.</p>'),
      quiz('Pergunta rápida', 'O que não poderia estar nesta mesa?', { q: 'Qual destes alimentos uma família de Atenas <b>nunca</b> poderia comer em 415 a.C.?', o: ['Pão de cevada', 'Lentilhas', 'Batata e tomate', 'Azeitonas e figos'], c: 2,
        e: 'A batata e o tomate são plantas da <b>América</b>. Eles só chegaram à Europa depois de 1492, quase dois mil anos depois desta noite.' }),
      () => { fala(F.mae); dlg('A mãe pergunta', 'Como foi na Pnyx?', relatoDaPnyx(), continuar); },
      quiz('A mãe pergunta', '"Você vai remar?"', { q: 'O que Nikos responde?', o: ['"Vou: pagam uma dracma por dia, e a cidade precisa de mim."', '"Prefiro ficar na oficina e cuidar da família."'],
        fb: ['A mãe segura a mão dele. "Uma dracma por dia é muito dinheiro para nós. Mas a Sicília é longe, do outro lado do mar." Muitas famílias pobres de Atenas pensavam assim: a frota dava <b>salário</b>, mas também levava os filhos para longe.',
          'O avô concorda com a cabeça: "Alguém precisa fazer os vasos." Mas, se a cidade convocar, Nikos não poderá escolher: os cidadãos tinham o <b>dever</b> de servir.'] }, F.mae),
      quiz('A irmã pergunta', '"E por que eu não posso votar?"', { q: 'A irmã de Nikos tem 12 anos. Ela quer saber por que nunca vai poder ir à assembleia. O que Nikos explica?', o: ['"Só os homens adultos, filhos de pai e mãe atenienses, são cidadãos."', '"Porque você ainda é criança. Quando crescer, vai poder votar."'], c: 0,
        e: 'Em Atenas, mulheres <b>nunca</b> votavam, em nenhuma idade. Também ficavam de fora os metecos e as pessoas escravizadas. A irmã responde: "Mas sou eu que fio a lã das suas túnicas! E as moças de Atenas é que tecem o manto novo de Atena para a grande festa." <span class="hoje" style="display:block;margin-top:8px">No Brasil, as mulheres só conquistaram o direito de votar em <b>1932</b>.</span>' }, F.irma),
      () => { fala(F.avo); dlg('O avô se lembra', 'Quem já viveu muitas guerras', '<p>O avô bebe um gole e fala devagar:</p><p>"Eu era moço quando a nossa frota foi destruída no <b>Egito</b>. Depois veio a guerra contra Esparta, e a <b>peste</b> levou metade da nossa rua e até o grande Péricles."</p><p>"Na assembleia, todo mundo grita vitória. Mas quem paga é quem rema e quem fica esperando em casa."</p>', continuar); },
      () => { fala(F.avo); dlg('Antes de dormir', 'Uma oferenda a Héstia', '<p>Antes de dormir, o avô derrama um pouco de vinho no fogo da casa: é uma <b>libação</b> para <b>Héstia</b>, a deusa do lar. Ele pede proteção para a família e para a cidade.</p><p>A mãe apaga a lamparina. Amanhã Nikos volta à oficina... e a frota começa a ser preparada no Pireu.</p>', [{ t: 'Boa noite ▸', main: true, f: fim }]); }
    ]);
  } });
}

