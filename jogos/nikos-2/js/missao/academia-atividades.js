// Cartão «A palestra da Academia» do Nikos 1.0, com a ressalva (P) sobre a forma do prédio
// e o aviso de que nem todos os jovens tinham o mesmo acesso. Mesma mecânica dos cartões do Cerâmico (agora-lugares.js).
import { ACADEMIA } from '../mundo/academia.js';
import { SAGRADO } from '../mundo/academia-sagrado.js';
import { CARTOES_TXT } from './agora-textos.js';

export const ACAD_TXT = {
  palestra: { t: 'A palestra da Academia', sub: 'Ginásio e bosque fora das muralhas',
    txt: '<p>Fora das muralhas, na estrada que sai do Dípilo, fica o bosque sagrado do herói <b>Academo</b>, com <b>oliveiras</b> protegidas pela lei. No meio das árvores há um <b>ginásio</b>: ali os rapazes treinam <b>corrida</b>, <b>luta</b> e <b>arremesso de disco</b>, untados com <b>azeite</b>, que depois raspam com o <b>estrígil</b>. A areia onde se luta é a <b>palestra</b>.</p>'
      + '<p>O <b>pedótriba</b>, o treinador, corrige os movimentos. Exercitar o corpo era parte de preparar os jovens para a vida adulta: lutar, marchar e participar da cidade.</p>'
      + '<p class="src"><b>Atenção:</b> ninguém sabe como era este prédio em 415 a.C. O desenho do jogo é uma <b>reconstrução imaginada</b>. Que havia ginásio e bosque na Academia, as fontes dizem; a forma do edifício, não.</p>'
      + '<p class="hoje">Nem todos os jovens treinavam aqui. Passar os dias no ginásio pedia <b>tempo livre e dinheiro</b>: filhos de famílias mais pobres trabalhavam. As mulheres e as pessoas escravizadas ficavam de fora. O treino lembra a <b>educação física</b> da escola, mas só para uma parte dos jovens.</p>' },
  horos_academia: { t: 'O marco da Academia', sub: 'Pedra, altares e água no bosque sagrado',
    txt: '<p>Na entrada do bosque há uma pedra baixa com letras gregas: <b>HOROS</b>, que quer dizer <b>limite</b>. Era um <b>marco</b> (<i>horos</i>) que mostrava onde começava o terreno sagrado da Academia. Um marco assim, de uns 500 a.C., foi mesmo encontrado pelos arqueólogos, no lugar onde ficou.</p>'
      + '<p>O bosque era sagrado porque ali havia <b>altares</b> para deuses e heróis. Um autor grego muito posterior, <b>Pausânias</b>, cita os de <b>Eros</b>, <b>Prometeu</b> e <b>Atena</b>. Os arqueólogos também sabem que o general <b>Címon</b> levou <b>água</b> ao lugar e fez caminhos de corrida e sombra.</p>'
      + '<p class="src"><b>Atenção:</b> o marco é real, mas <b>o lugar exato dele, os altares e o bebedouro neste jogo são imaginados</b>. As fontes dizem que existiam altares e água; não dizem onde ficavam nem como eram. Pausânias escreveu mais de 500 anos depois de 415 a.C.</p>'
      + '<p class="hoje">Hoje ainda usamos marcos para mostrar limites: placas de rua, divisas de terreno, marcos de fronteira. O que muda é o sentido: aqui o limite separava o lugar <b>sagrado</b> do resto, e quem entrava seguia regras religiosas.</p>' }
};
Object.assign(CARTOES_TXT, ACAD_TXT);

// Nikos lê o cartão na borda leste da palestra, olhando para a areia. CONFERIR com canStand antes de aplicar.
export function pontosAcademia() {
  const A = ACADEMIA.palestra; if (!A) return {};
  const H = SAGRADO.horos, ap = H ? { horos_academia: { p: [H.x + Math.sin(H.ry) * 1.9, H.z + Math.cos(H.ry) * 1.9], foco: [H.x, H.z, 1], r: 2.2, regiao: 'Academia' } } : {};
  return { ...ap, palestra: { p: [A.x + A.w / 2 + 1.5, A.z], foco: [A.x, A.z, 1.2], r: 3, regiao: 'Academia' } };
}
