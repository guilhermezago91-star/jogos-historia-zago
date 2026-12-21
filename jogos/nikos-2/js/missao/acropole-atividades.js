// Cartões da Acrópole do Nikos 1.0 (D-057): a subida, os Propileus, o Erecteion em obras e Atena Prómacos com o Partenon, e a oração a Atena.
// Mesma mecânica dos cartões da Ágora: PONTOS_ACRO é lido por agora-lugares.js; a ação do cartão da Prómacos vira o botão principal.
// A oração só aparece depois da oferenda a Zeus (como no original: S.zeus && !S.athena). Textos copiados do original (acropole-textos.js).
import { LOC } from '../mundo/planta.js';
import { ALTAR } from '../mundo/acropole.js';
import { CARTOES_TXT } from './agora-textos.js';
import { ACROPOLE_TXT } from './acropole-textos.js';
import { ACOES } from './agora-atividades.js';
import { feito, marcarFeito } from '../sistemas/descobertas.js';
import { figuraNikos } from '../jogador/nikos.js';
import { dlg } from '../ui/dialogo.js';
import { ERECTEION_NOVO } from '../config.js';
import { soltar } from './missao.js';

export const PONTOS_ACRO = {};   // id → {p, foco, r, regiao}

export function ligarAcropole() {
  Object.assign(CARTOES_TXT, ACROPOLE_TXT);
  const pr = LOC.propylaea, er = LOC.erechtheion, pm = LOC.promachos;
  PONTOS_ACRO.subida = { p: [2.6, 50.5], foco: [2.2, 57, 2], r: 3, regiao: 'Acrópole' };                       // no começo da rampa, de frente para a subida
  PONTOS_ACRO.propileus = { p: [17.2, 77], foco: [pr.x - 2.6, pr.z, 4], r: 3, regiao: 'Acrópole' };              // D-147: no eixo da entrada; ao lado da ala sul a câmera ficava tapada pelas colunas
  PONTOS_ACRO.erecteion = { p: [er.x - 1, er.z + 8], foco: [er.x, er.z, 3], r: 3, regiao: 'Acrópole' };          // ao sul do canteiro de obras
  PONTOS_ACRO.atena = { p: [pm.x - 3.4, pm.z + 3.6], foco: [pm.x, pm.z, 3.5], r: 3.2, regiao: 'Acrópole' };      // diante da estátua, no caminho da Procissão
  PONTOS_ACRO.estelas = { p: [42, 80], foco: [38.6, 81.8, 1.2], r: 2.2, regiao: 'Acrópole' };
  PONTOS_ACRO.sacrificios = { p: [88, 70.5], foco: [ALTAR.x + 2.4, ALTAR.z, 1.5], r: 2.2, regiao: 'Acrópole' };
  PONTOS_ACRO.construcao_erecteion = { p: [er.x - 10, er.z + 12], foco: [er.x - 8.5, er.z + 6.9, 1.2], r: 2.2, regiao: 'Acrópole' };
  PONTOS_ACRO.arreforas = { p: [37.8, 65.2], foco: [39.5, 61, 1.5], r: 1.9, regiao: 'Acrópole' };                 // diante do pórtico da casa (D-117)
  PONTOS_ACRO.zeus_polieu = { p: [97.4, 65.9], foco: [101.4, 66.8, 1.2], r: 1.7, regiao: 'Acrópole' };              // dentro do recinto, diante do altar (D-118)
  PONTOS_ACRO.cavalo_troia = { p: [40.5, 88.6], foco: [40.5, 91.7, 2.4], r: 1.7, regiao: 'Acrópole' };            // ao norte do cavalo, do lado da portinhola (D-119)
  PONTOS_ACRO.brauronion = { p: [40.5, 94.1], foco: [40.5, 97.6, 1.4], r: 1.5, regiao: 'Acrópole' };               // no pátio, diante das roupas oferecidas (D-119)
  if (ERECTEION_NOVO) {   // prédio maior para o sul (D-108): os dois cartões recuam e o texto fala das Cariátides prontas
    PONTOS_ACRO.erecteion = { p: [er.x - 5.2, er.z + 13.6], foco: [er.x - 5.2, er.z + 9, 3], r: 3, regiao: 'Acrópole' };
    PONTOS_ACRO.construcao_erecteion = { p: [er.x + 11.6, er.z + 13.8], foco: [er.x + 5, er.z + 9.5, 2], r: 2.2, regiao: 'Acrópole' };
    CARTOES_TXT.erecteion = ACROPOLE_TXT.erecteion_novo; CARTOES_TXT.construcao_erecteion = ACROPOLE_TXT.construcao_erecteion_novo;
  }
  delete CARTOES_TXT.erecteion_novo; delete CARTOES_TXT.construcao_erecteion_novo;
  ACOES.atena = () => feito('zeus') && !feito('atena') ? { l: 'Rezar a Atena', f: rezar } : null;
}

function rezar() {
  marcarFeito('atena');
  const nikos = figuraNikos(); nikos.raiseT = 1; setTimeout(() => { nikos.raiseT = 0; }, 2500);
  dlg('Acrópole · Estátuas da deusa protetora', 'Nikos reza a Atena', '<p>Nikos ergue os braços para o céu, como os gregos faziam ao rezar, e pede a Atena que ajude a cidade a vencer a guerra.</p><p>O sol está se pondo. <b>Hora de voltar para casa</b>, no Cerâmico: desça a Acrópole e siga a rua larga até o grande portão da muralha, o Dípilon.</p>',
    [{ t: 'Voltar a passear ▸', main: true, f: soltar }]);
}
