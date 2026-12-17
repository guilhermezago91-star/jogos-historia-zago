// Cartão e três falas do Santuário de Asclépio (D-120). Mesma mecânica dos cartões da Acrópole.
import { ASCLEPIO } from '../mundo/asclepio.js';
import { PONTOS_ACRO } from './acropole-atividades.js';
import { CARTOES_TXT } from './agora-textos.js';
import { virarPara } from '../jogador/nikos.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { marcarOuvida, ouvida } from '../sistemas/descobertas.js';
import { criarSelo } from '../sistemas/marcadores.js';
import { dlg } from '../ui/dialogo.js';
import { prender, soltar } from './missao.js';

const FALAS = [
  { id: 'asclepio_muleta', f: 'muleta', quem: 'Homem de muleta', papel: 'Doente', txt: 'O médico tratou minha perna, mas ela ainda dói. Trouxe um bolo para Asclépio. Hoje vou dormir aqui e esperar que o deus apareça no meu sonho.' },
  { id: 'asclepio_velho', f: 'velho', quem: 'Velho de olhos enfaixados', papel: 'Doente', txt: 'Perdi um irmão na peste. Já faz mais de dez anos, mas Atenas não esqueceu. Agora são os meus olhos que estão doentes.' },
  { id: 'asclepio_escultor', f: 'escultor', quem: 'Escultor', papel: 'Artesão', txt: 'Estou só começando. Nesta pedra vou contar como Telêmaco trouxe o deus Asclépio para a cidade, há uns cinco anos.' }
];

export function ligarAsclepio(scene) {
  if (!ASCLEPIO.ok) return;
  CARTOES_TXT.asclepio = {
    t: 'Santuário de Asclépio', sub: 'O deus da cura 🐍',
    txt: '<p>Este santuário é novo: tem uns <b>cinco anos</b>, e o muro ainda está em obras. Aqui se honra <b>Asclépio</b>, o deus da cura, com sua filha <b>Higeia</b>, a saúde. O símbolo dele é o <b>bastão com uma serpente</b>.</p><p>Quem está doente faz uma oferenda e <b>dorme aqui</b>, esperando que o deus apareça em sonho. Isso se chama <b>incubação</b>.</p><p>Quem se cura pode deixar um <b>ex-voto</b>: um pé, uma mão ou um olho de barro, para agradecer.</p><p>Na mesma época, médicos como <b>Hipócrates</b> observavam o corpo e buscavam causas naturais para as doenças. Muita gente procurava <b>os dois</b>.</p><p>(P) O lugar e o altar são conhecidos. O tamanho, o templo, o abrigo e os objetos são uma reconstrução.</p><p class="hoje">A serpente no bastão ainda é o <b>símbolo da medicina</b>.</p><p class="src">Fonte — Inscrição de Telêmaco, IG II³ 4, 665.</p>'
  };
  PONTOS_ACRO.asclepio = { p: ASCLEPIO.cartao, foco: [52.6, 126.2, 1.6], r: 1.6, regiao: 'Encosta sul' };
  const gente = FALAS.map(F => ({ ...F, p: ASCLEPIO.pessoas[F.f] }));
  for (const G of gente) criarSelo(scene, G.p.x, G.p.z, G.f === 'velho' ? 1.75 : 2.3, 'conversa', () => ouvida(G.id));
  registrarFonte(() => gente.map(G => ({ id: 'fala:' + G.id, x: G.p.x, z: G.p.z, r: 1.9, texto: 'Conversar: ' + G.quem, f: () => {
    prender(G.p.x, G.p.z); virarPara(G.p.x, G.p.z); marcarOuvida(G.id);
    dlg(G.papel, G.quem, '<p>“' + G.txt + '”</p>', [{ t: 'Voltar a passear ▸', main: true, f: soltar }]);
  } })), { prio: 1, vista: true });
}
