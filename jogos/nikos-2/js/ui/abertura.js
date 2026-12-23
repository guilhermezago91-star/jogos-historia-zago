// Carregamento em duas partes, para Nikos só andar com a cidade inteira pronta:
//   parte 1, antes do menu: a cidade é montada, com a introdução ("Estamos em 415 a.C.") e um mapa para tocar;
//   parte 2, depois do clique: moradores e últimos detalhes, com um verdadeiro ou falso. Ela adianta sozinha enquanto o menu está aberto.
// Os textos vêm das curiosidades já aprovadas (D-134, D-146). ?abertura=rapida volta a entrar com a cidade ainda chegando (D-149).
import { $ } from '../util.js';
import { LOC } from '../mundo/planta.js';
import { desenharBase } from './minimapa.js';

export const ABERTURA_INTEIRA = new URLSearchParams(location.search).get('abertura') !== 'rapida';

// ajuste: [dx, dz] do botão no mapa, para dois lugares vizinhos não ficarem um por cima do outro
const LUGARES = [
  { id: 'house', nome: 'Casa de Nikos', img: 'casa', texto: 'Nikos mora no Cerâmico, o bairro dos ceramistas. É de lá que vem a palavra “cerâmica”.' },
  { id: 'herms', nome: 'Hermas', img: 'hermas', ajuste: [0, -8], texto: 'Em 415 a.C., numa só noite, as estátuas de Hermes das ruas de Atenas amanheceram com o rosto quebrado. Ninguém sabia quem tinha feito aquilo.' },
  { id: 'agora', nome: 'Ágora', img: 'agora', texto: 'Ágora quer dizer “lugar de reunião”. Ali se comprava peixe, se fazia política e se fofocava, tudo ao mesmo tempo.' },
  { id: 'pnyx', nome: 'Pnyx', img: 'pnyx', texto: 'Nesta colina, quem tinha direito a voto levantava a mão. Mas só os cidadãos homens votavam: mulheres, estrangeiros e escravizados ficavam de fora.' },
  { id: 'parthenon', nome: 'Partenon', img: 'partenon', ajuste: [-4, -8], texto: 'Ainda era quase novo em 415 a.C.: tinha pouco mais de vinte anos. Lá dentro ficava uma Atena enorme, de ouro e marfim.' },
  { id: 'theatre', nome: 'Teatro de Dioniso', img: 'teatro', ajuste: [4, 8], texto: 'Nas tragédias, os atores usavam máscaras, e todos os papéis, até os de mulher, eram feitos por homens.' },
  { id: 'prytaneion', nome: 'Pritaneu', img: 'pritaneu', texto: 'Na casa da cidade ficava uma chama que não podia se apagar. Era o fogo comum de todos os atenienses.' },
  { id: 'long_walls', nome: 'Portão dos Muros Longos', img: 'muros', texto: 'Daqui saíam dois muros enormes, que ligavam Atenas ao porto do Pireu. Assim, mesmo cercada por terra, a cidade recebia comida pelo mar.' }
];
// introdução: [título, foto, texto]
const HISTORIA = [
  ['Estamos em 415 a.C.', 'partenon', 'Atenas é uma das cidades mais ricas e poderosas da Grécia. No alto da Acrópole fica o Partenon, inaugurado há pouco mais de vinte anos.'],
  ['Uma cidade que decide votando', 'pnyx', 'Os cidadãos se reúnem na colina da Pnyx e decidem juntos os rumos da cidade: é a democracia. Mas nem todos participam. Mulheres, estrangeiros e escravizados não podem votar.'],
  ['Uma paz por um fio', 'agora', 'Atenas e Esparta lutaram por dez anos e fizeram um acordo de paz, mas a desconfiança continua. Agora só se fala de outra coisa: mandar ou não uma enorme frota para a Sicília, uma ilha distante.'],
  ['Este é Nikos', 'nikos', 'Nikos é um jovem ateniense. Ele mora com a família no Cerâmico, o bairro dos ceramistas. Hoje, bem cedo, o avô vai entregar a ele um livro em branco. E você vai ajudar a completar as páginas.']
];
const FRASES = [
  ['Todos os moradores de Atenas podiam votar na Assembleia.', false, 'Só votavam os cidadãos homens. Mulheres, estrangeiros e escravizados ficavam de fora.'],
  ['Os jurados dos tribunais de Atenas eram sorteados.', true, 'O sorteio era feito entre os cidadãos que se apresentavam. Um dia de julgamento rendia três óbolos.'],
  ['No teatro, os papéis de mulher eram feitos por atrizes.', false, 'Todos os papéis eram feitos por homens, que usavam máscaras.'],
  ['Os templos gregos eram pintados com cores vivas.', true, 'O mármore branco que vemos hoje é o que sobrou, depois que a tinta se perdeu.'],
  ['Os atenienses podiam votar para mandar um político embora da cidade.', true, 'Escreviam o nome dele num caco de cerâmica, o óstrakon. Daí vem a palavra “ostracismo”.'],
  ['A Grécia era um país só, com capital em Atenas.', false, 'Cada cidade, a pólis, tinha as suas próprias leis.'],
  ['Em 415 a.C., o Partenon já era uma construção de muitos séculos.', false, 'Ele tinha sido inaugurado pouco mais de vinte anos antes, em 438 a.C.'],
  ['A Ágora servia só para fazer compras.', false, 'Além do mercado, ficavam ali tribunais, prédios do governo e muita conversa.'],
  ['Atenas podia receber comida mesmo cercada por terra.', true, 'Os Muros Longos ligavam a cidade ao porto do Pireu, e a comida chegava pelo mar.'],
  ['As moedas de prata de Atenas tinham uma coruja.', true, 'De um lado aparecia a deusa Atena. Do outro, a coruja, a ave dela.'],
  ['No tribunal, cada um podia falar pelo tempo que quisesse.', false, 'Um relógio de água marcava o tempo. Quando a água acabava, era preciso parar.'],
  ['Muitos cargos de Atenas eram sorteados, e não eleitos.', true, 'Os atenienses achavam o sorteio mais democrático.']
];
// pedaço da Planta C que aparece no mapa (a cidade, sem os campos em volta)
const X0 = -215, Z0 = -190, LARG = 420, ALT = 370;

const ABAS = ['Hist', 'Mapa', 'VF'];
let pagina = 0;
let raiz = null, comMapa = false, vistos = new Set(), ordem = [], vez = 0, certas = 0;

function criar() {
  raiz = document.createElement('div'); raiz.id = 'aberJogo';
  raiz.innerHTML =
    '<div class="ab-abas" role="tablist"><button role="tab" id="abaHist" aria-controls="abHist">A história</button><button role="tab" id="abaMapa" aria-controls="abMapa">Mapa</button><button role="tab" id="abaVF" aria-controls="abVF">Verdadeiro ou falso</button></div>' +
    '<div id="abHist" class="ab-folha" role="tabpanel" aria-labelledby="abaHist"><div class="ab-foto"><img alt=""></div><div class="ab-texto" aria-live="polite"><h3></h3><p></p></div>' +
    '<div class="ab-passos"><button class="ghost" data-p="-1">Voltar</button><span class="ab-conta"></span><button data-p="1"></button></div></div>' +
    '<div id="abMapa" class="ab-folha" role="tabpanel" aria-labelledby="abaMapa"><div class="ab-planta"><canvas width="840" height="740" aria-hidden="true"></canvas></div>' +
    '<div class="ab-cartao" aria-live="polite"><div class="ab-foto"><img alt=""></div><h3></h3><p></p></div><div class="ab-conta"></div></div>' +
    '<div id="abVF" class="ab-folha" role="tabpanel" aria-labelledby="abaVF" hidden><p class="ab-frase"></p><div class="ab-resp"><button data-r="1">Verdadeiro</button><button data-r="0">Falso</button></div>' +
    '<div class="ab-volta" aria-live="polite"></div><button class="ab-prox ghost">Próxima</button><div class="ab-conta"></div></div>';
  $('carFrase').before(raiz);
  for (const n of ABAS) $('aba' + n).onclick = () => aba(n);
  raiz.querySelectorAll('.ab-passos button').forEach(b => { b.onclick = () => virar(+b.dataset.p); });
  raiz.querySelector('.ab-abas').addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { const i = ABAS.findIndex(n => !$('ab' + n).hidden), n = ABAS[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; aba(n); $('aba' + n).focus(); } });
  raiz.querySelectorAll('.ab-resp button').forEach(b => { b.onclick = () => responder(b.dataset.r === '1'); });
  raiz.querySelector('.ab-prox').onclick = () => { vez++; perguntar(); raiz.querySelector('.ab-resp button').focus(); };
  cartao(null); contar(); perguntar(); contarHistoria();
}
function aba(q) {
  for (const n of ABAS) { const sim = n === q, b = $('aba' + n); $('ab' + n).hidden = !sim; b.setAttribute('aria-selected', sim); b.tabIndex = sim ? 0 : -1; }
}

/* ---------- introdução ---------- */
function contarHistoria() {
  const h = $('abHist'), [titulo, foto, texto] = HISTORIA[pagina], fim = pagina === HISTORIA.length - 1, im = h.querySelector('img'), [volta, segue] = h.querySelectorAll('.ab-passos button');
  im.src = 'imagens/abertura/' + foto + '.jpg'; h.querySelector('h3').textContent = titulo; h.querySelector('p').textContent = texto;
  h.querySelector('.ab-conta').textContent = (pagina + 1) + ' de ' + HISTORIA.length;
  volta.style.visibility = pagina ? '' : 'hidden'; segue.textContent = fim ? 'Ver o mapa' : 'Continuar';
}
function virar(p) {
  if (p > 0 && pagina === HISTORIA.length - 1) { aba('Mapa'); $('abaMapa').focus(); return; }
  pagina += p; contarHistoria();
  if (!pagina) $('abHist').querySelector('[data-p="1"]').focus();
}

/* ---------- mapa ---------- */
// chamado quando a Planta C chegou
export function mapaDaAbertura() { comMapa = true; if (raiz) desenhar(); }
function desenhar() {
  const p = raiz.querySelector('.ab-planta'), c = p.firstChild;
  if (p.children.length > 1) return;
  const e = c.width / LARG, g = document.createElement('canvas'); g.width = Math.round(600 * e); g.height = Math.round(500 * e);
  desenharBase(g.getContext('2d'), g.width, g.height, false);
  c.getContext('2d').drawImage(g, (X0 + 300) * e, (Z0 + 250) * e, c.width, c.height, 0, 0, c.width, c.height);
  LUGARES.forEach((L, i) => {
    const l = LOC[L.id], [dx, dz] = L.ajuste || [0, 0], b = document.createElement('button');
    b.className = 'ab-pino'; b.textContent = i + 1; b.setAttribute('aria-label', L.nome); b.title = L.nome;
    b.style.left = 100 * (l.x + dx - X0) / LARG + '%'; b.style.top = 100 * (l.z + dz - Z0) / ALT + '%';
    b.onclick = () => { vistos.add(i); b.classList.add('visto'); p.querySelectorAll('.atual').forEach(q => q.classList.remove('atual')); b.classList.add('atual'); cartao(L); contar(); };
    p.append(b);
  });
}
function cartao(L) {
  const k = raiz.querySelector('.ab-cartao'), im = k.querySelector('img');
  k.classList.toggle('vazio', !L);
  if (L) { im.src = 'imagens/abertura/' + L.img + '.jpg'; im.alt = L.nome + ' no jogo'; } else im.removeAttribute('src');
  k.querySelector('h3').textContent = L ? L.nome : 'Aonde Nikos pode ir?';
  k.querySelector('p').textContent = L ? L.texto : 'Toque num número do mapa para conhecer o lugar.';
}
function contar() { $('abMapa').querySelector('.ab-conta').textContent = vistos.size === LUGARES.length ? 'Você já conhece os ' + LUGARES.length + ' lugares!' : 'Lugares descobertos: ' + vistos.size + ' de ' + LUGARES.length; }

/* ---------- verdadeiro ou falso ---------- */
function perguntar() {
  if (vez % FRASES.length === 0) { ordem = FRASES.map((_, i) => i); for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; } vez = 0; certas = 0; }
  const v = $('abVF'); v.querySelector('.ab-frase').textContent = FRASES[ordem[vez]][0];
  v.querySelector('.ab-volta').textContent = ''; v.querySelector('.ab-prox').style.visibility = 'hidden';
  v.querySelectorAll('.ab-resp button').forEach(b => { b.disabled = false; b.className = ''; });
  v.querySelector('.ab-conta').textContent = 'Frase ' + (vez + 1) + ' de ' + FRASES.length + ' · Acertos: ' + certas;
}
function responder(r) {
  const v = $('abVF'), [, certo, porque] = FRASES[ordem[vez]]; if (r === certo) certas++;
  v.querySelectorAll('.ab-resp button').forEach(b => { const deste = b.dataset.r === '1'; b.disabled = true; b.className = deste === certo ? 'certa' : deste === r ? 'errada' : ''; });
  const volta = v.querySelector('.ab-volta'), t = document.createElement('b'); t.textContent = r === certo ? 'Isso mesmo! ' : 'Não foi dessa vez. ';
  volta.replaceChildren(t, porque);
  const x = v.querySelector('.ab-prox'); x.style.visibility = ''; x.focus();
  v.querySelector('.ab-conta').textContent = 'Frase ' + (vez + 1) + ' de ' + FRASES.length + ' · Acertos: ' + certas;
}

/* ---------- entrada ---------- */
export function abrirAbertura(parte) {
  const c = $('carregando'); c.classList.add('abertura'); c.hidden = false;
  if (!raiz) criar();
  if (comMapa) desenhar();
  $('carParte').textContent = parte === 1 ? 'Parte 1 de 2: a cidade' : 'Parte 2 de 2: os moradores';
  aba(parte === 1 ? 'Hist' : 'VF');
  if (parte === 1) $('abHist').querySelector('[data-p="1"]').focus();
}
// o menu ou o jogo aparece (ou o endereço já leva direto a um lugar): o menu aparece
export function fecharAbertura() {
  const c = $('carregando'), b = $('btEntrar'); if (b) b.remove();
  c.hidden = true; c.classList.remove('abertura', 'pronta'); $('carParte').textContent = '';
  $('inicio').inert = false;
}
// parte pronta: quem está lendo termina com calma e segue quando quiser
export function esperarEntrar(aviso, botao) {
  return new Promise(r => {
    const c = $('carregando'), b = document.createElement('button'); b.id = 'btEntrar'; b.textContent = botao;
    c.classList.add('pronta'); $('carParte').textContent = aviso; $('carTxt').after(b);
    if (!raiz.contains(document.activeElement)) b.focus();   // quem está respondendo não perde o lugar
    b.onclick = () => { fecharAbertura(); r(); };
  });
}
