// Cartões dos lugares da Ágora (PLACES do original): Nikos chega perto, aperta Enter e lê o cartão no quadro de diálogo.
// No original o cartão abria sozinho por proximidade; aqui segue a D-021 (o aluno chega e confirma). Textos sem alteração
// (agora-textos.js). Cada cartão fica num ponto caminhável diante do prédio ou monumento da Planta C, nunca no centro dele.
// Também aqui: as duas cenas dos prédios do governo (Conselho no Bouleutério, prítanes na Tólos), dentro de cada prédio.
// Cartões de lugares que o protótipo ainda não tem (Casa da Moeda, prisão...) não têm ponto: ver HANDOFF-AGORA.md.
import { LOC } from '../mundo/planta.js';
import { AGORA } from '../mundo/agora.js';
import { MERCADO } from '../mundo/mercado.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, proxima, aviso } from '../ui/dialogo.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { lido, marcarLido } from '../sistemas/descobertas.js';
import { criarAneis } from '../sistemas/marcadores.js';
import { prender, soltar } from './missao.js';
import { CARTOES_TXT, CENAS } from './agora-textos.js';
import { PONTOS_POVO, HOPLITA } from './agora-povo.js';
import { ACOES, PONTOS_ATIV } from './agora-atividades.js';
import { PONTOS_CER } from './ceramico-atividades.js';
import { PONTOS_PNYX } from './pnyx-atividades.js';
import { PONTOS_ACRO } from './acropole-atividades.js';
import { PONTOS_TEATRO } from './teatro-atividades.js';
import { CASAS_BAIRRO } from '../config.js';
import { VISITAS } from '../mundo/casas-visita.js';
import { VISITA_TXT } from './casas-visita-textos.js';
import { SANTUARIOS } from '../mundo/santuarios.js';
import { SANTUARIO_TXT } from './santuarios-textos.js';
import { pontosAcademia } from './academia-atividades.js';

// descobertas do "Caderno" do original (DISCOVERY_ITEMS) que pertencem à ágora: aviso na primeira leitura
const DESCOBERTA = { herois: '🏛 Descoberta: Governo', fonte: '🏺 Descoberta: Fonte pública', azeite: '🫒 Descoberta: Azeite', vinho: '🍇 Descoberta: Vinho', banco: '🪙 Descoberta: Moedas', armeiro: '🛡️ Descoberta: O armeiro', hermas_misterio: '🔍 Descoberta: Mistério das hermas', casa: '🏠 Descoberta: Casa ateniense', pnyx: '🙋 Descoberta: A Pnyx', bema: '🗣️ Descoberta: A bema', prytanes: '🏛 Descoberta: Os prítanes', tear: '🧶 Descoberta: Fiar e tecer', oficina: '🏺 Descoberta: Oficina de cerâmica', jantar: '🍲 Descoberta: Jantar em família', dipilo: '🏰 Descoberta: Dípilo', mensageiro: '🏃 Descoberta: Hemeródromo', taverna: '🎲 Descoberta: Taverna' };
const R = 2.8;   // alcance padrão de um cartão (u)

// ponto [x, z] de cada cartão e o que a câmera enquadra (foco [x, z, altura]); calculado depois que a ágora existe
function pontos() {
  const p = AGORA.predios, e = AGORA.entradas, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const frente = id => [MERCADO[id].frente[0], MERCADO[id].frente[1]], vend = id => [MERCADO[id].x, MERCADO[id].z, 1.5];
  const ps = p.painted_stoa, b = p.bouleuterio, h = p.heliaia, a = p.altar, z = p.zeus_altar, t = p.tyrannicides;
  const [ox, oz] = e.ostraka;
  return {
    ...PONTOS_PNYX,   // colina, bema e prítanes (pnyx-atividades.js)
    ...PONTOS_ACRO,   // subida, Propileus, Erecteion e Atena Prómacos (acropole-atividades.js, D-057)
    ...PONTOS_TEATRO, // entrada e peça do Teatro de Dioniso (teatro-atividades.js, D-058)
    ...pontosAcademia(), // cartão da palestra da Academia (academia-atividades.js)
    ...pontosVisita(),
    ...pontosSantuarios(),
    ...PONTOS_CER,    // casa, tear, oficina, Dípilo, mensageiro, taverna, jantar (ceramico-atividades.js)
    ...PONTOS_ATIV,   // direitos, sorteio e ânfora (agora-atividades.js)
    ...PONTOS_POVO,   // vendedores de azeite e vinho, cambista, Casa da Moeda, prisão, Sócrates, sofista, senhor e escravizado, corda vermelha (agora-povo.js)
    poikile: { p: [ps.x, ps.z + ps.d / 2 + 2.2], foco: [ps.x, ps.z, 3] },                        // diante da colunata (sul)
    herois: { p: [p.eponymous.x + p.eponymous.w / 2 + 2, p.eponymous.z], foco: [p.eponymous.x, p.eponymous.z, 2] },   // diante das estátuas (leste)
    boule: { p: [b.x + b.w / 2 + 3, b.z], foco: [b.x, b.z, 3] },                                  // fora da sala aberta (leste)
    tolos: { p: mix(e.tolos.porta, e.tolos.fora, .8), foco: [p.tolos.x, p.tolos.z, 3] },          // diante da porta
    heliaia: { p: [h.x - 2.6, h.z - h.d / 2 - 2.7], foco: [h.x - 3.5, h.z - h.d / 2 - 2, 1.5] },   // entre a porta (norte) e o klerotério
    julgamento: { p: [h.x, h.z - .9], foco: [h.x, h.z + 3, 1.2], r: 2.4 },                        // dentro, no corredor dos bancos
    doze: { p: [a.x, a.z + a.d / 2 + 1.2], foco: [a.x, a.z, 1.5] },                              // lado da praça (sul)
    zeus: { p: [z.x + z.w / 2 + 1.5, z.z], foco: [z.x, z.z + 2, 1.8], r: 2.6 },                   // diante do altar (leste)
    tiranicidas: { p: [t.x, t.z + 3.4], foco: [t.x, t.z, 1.7] },                                  // de frente para as estátuas (sul, lado da praça)
    horos: { p: [p.horos.x, p.horos.z - 1.6], foco: [p.horos.x, p.horos.z, 1], r: 2.2 },          // do lado de dentro da ágora (norte)
    ostra: { p: [ox - 1.6, oz + 1.6], foco: [ox, oz, .5], r: 2.4 },
    fonte: { p: [p.fountain.x, p.fountain.z - p.fountain.d / 2 - 3.3], foco: [p.fountain.x, p.fountain.z, 2] },   // diante do pórtico (norte)
    hermas: { p: [LOC.herms.x - 2.6, LOC.herms.z + 3], foco: [LOC.herms.x, LOC.herms.z, 1.6], r: 2.2 },   // longe do contador de histórias (Hermes)
    oleiro: { p: frente('oleiro'), foco: vend('oleiro'), r: 2.2 },                                // mesmas barracas da missão de Hermes:
    pao: { p: frente('padeiro'), foco: vend('padeiro'), r: 2.2 },                                 // a missão tem prioridade no mesmo ponto
    peixe: { p: frente('peixe'), foco: vend('peixe'), r: 2.2 }
  };
}
// casas abertas, banhos do bairro e recinto de Ártemis: o cartão fica na rua, diante da porta
function pontosVisita() {
  if (!CASAS_BAIRRO) return {};
  Object.assign(CARTOES_TXT, VISITA_TXT);
  return Object.fromEntries(VISITAS.filter(v => v.e && !v.fechada && !v.recinto).map(v => [v.id, { p: v.porta, foco: [v.x, v.z, 1.6], r: 1.7, regiao: VISITA_TXT[v.id].regiao }]));
}
// Teseion, Dióscuros, Aglauro, Clepsidra, Pândemos, Trípodes, Ninfa, Calírroe e Agrótera (D-152)
function pontosSantuarios() { Object.assign(CARTOES_TXT, SANTUARIO_TXT); return SANTUARIOS.cartoes; }
export let CARTOES = [];   // {id, x, z, r, foco, t, sub, txt}

// divide o texto em telas (como o splitPages do original, mas com telas maiores, porque o quadro é maior que o cartão)
const visivel = h => /^<div/.test(h) ? 150 : h.replace(/<[^>]+>/g, '').length;
export function paginas(html) {
  const blocos = html.match(/<(p|div)\b[^>]*>[\s\S]*?<\/\1>/g) || [html], out = [];
  let cur = '', n = 0;
  for (const b of blocos) {
    if (cur && n + visivel(b) > 430) { out.push(cur); cur = ''; n = 0; }
    cur += b; n += visivel(b);
  }
  if (cur) out.push(cur);
  return out;
}

export function abrirCartao(C) {
  prender(C.foco[0], C.foco[1], C.foco[2]); virarPara(C.foco[0], C.foco[1]);
  if (marcarLido(C.id) && DESCOBERTA[C.id]) aviso(DESCOBERTA[C.id]);
  const pgs = paginas(C.txt);
  // última tela: se o cartão tem uma ação (comprar, sortear, assistir...), ela vira o botão principal (ACOES, agora-atividades.js)
  sequencia(pgs.map((h, k) => () => {
    const A = k === pgs.length - 1 && ACOES[C.id] ? ACOES[C.id](C) : null;
    dlg((C.regiao || 'Ágora') + ' · ' + C.sub + (pgs.length > 1 ? ' · ' + (k + 1) + ' de ' + pgs.length : ''), C.t, h,
      k < pgs.length - 1 ? [{ t: 'Mais ▸', main: true, f: proxima }, { t: 'Voltar a passear', ghost: true, f: soltar }]
        : A ? [{ t: A.l, main: true, f: A.f }, { t: 'Voltar a passear', ghost: true, f: soltar }] : [{ t: 'Voltar a passear ▸', main: true, f: soltar }]);
  }));
}

// cena dentro de um prédio do governo: falas em sequência, a última devolve Nikos ao passeio
function cena(id, foco) {
  prender(...foco); virarPara(foco[0], foco[1]); marcarLido('cena_' + id);
  const falas = CENAS[id];
  sequencia(falas.map(([papel, quem, txt], k) => () => dlg(papel, quem, txt, k < falas.length - 1 ? undefined : [{ t: 'Voltar a passear ▸', main: true, f: soltar }])));
}

export function ligarCartoesAgora(scene) {
  const P0 = pontos();
  CARTOES = Object.entries(P0).map(([id, q]) => ({ id, x: q.p[0], z: q.p[1], r: q.r || R, foco: q.foco, regiao: q.regiao, ...CARTOES_TXT[id] }));
  registrarFonte(() => CARTOES.map(C => ({ id: 'lugar:' + C.id, x: C.x, z: C.z, r: C.r, texto: (lido(C.id) ? 'Reler: ' : 'Ler sobre: ') + C.t, f: () => abrirCartao(C) })), { prio: 0, vista: true });
  // as cenas ficam dentro dos prédios (o cartão de fora convida a entrar)
  const e = AGORA.entradas, pb = AGORA.predios.bouleuterio;
  const CENA_PTS = [
    { id: 'cena:boule', x: e.bouleuterio.dentro[0], z: e.bouleuterio.dentro[1], r: 2.5, texto: 'Ouvir o Conselho', f: () => cena('boule', [pb.x - 2, pb.z, 2.2]) },
    { id: 'cena:tolos', x: e.tolos.dentro[0], z: e.tolos.dentro[1], r: 2.2, texto: 'Ver os prítanes almoçando', f: () => cena('tolos', [...e.tolos.mesa, 1.4]) }
  ];
  registrarFonte(() => CENA_PTS, { prio: 1, vista: true });
  // o hoplita de patrulha anda: o cartão acompanha a pessoa (descoberta manual "hoplita_patrulha" do original)
  const HOP = { id: 'hoplita_patrulha', t: 'Um hoplita ateniense', sub: 'Soldado com escudo, lança e elmo', txt: '<p>Este é um <b>hoplita</b>, soldado de infantaria de Atenas. Ele usa um <b>elmo de bronze</b>, uma <b>couraça</b>, um grande <b>escudo redondo</b> e uma <b>lança</b>. Observe-o caminhando pela rua.</p><p>Os hoplitas combatiam em formação, protegendo uns aos outros com os escudos. Muitas vezes, precisavam comprar o próprio equipamento.</p>' };
  registrarFonte(() => HOPLITA.f ? [{ id: 'lugar:hoplita_patrulha', x: HOPLITA.f.x, z: HOPLITA.f.z, r: 2.4, texto: (lido(HOP.id) ? 'Reler: ' : 'Ler sobre: ') + HOP.t, f: () => abrirCartao({ ...HOP, foco: [HOPLITA.f.x, HOPLITA.f.z, 1.5] }) }] : [], { prio: 0, vista: true });
  criarAneis(scene, CARTOES.map(C => ({ x: C.x, z: C.z, pnyx: C.regiao === 'Pnyx', feito: () => lido(C.id) })));
  return CARTOES;
}
