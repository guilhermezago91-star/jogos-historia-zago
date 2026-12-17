// Teatro de Dioniso: o cartão da entrada, o lugar da peça (cartão com a ação "Sentar e assistir à peça"), o ator que conversa e a encenação de
// "As Troianas" (Nikos 1.0, watchPlay). Mesma mecânica dos cartões da Ágora: PONTOS_TEATRO é lido por agora-lugares.js e a ação vira o botão principal.
// A encenação esconde Nikos na plateia (câmera parada, como no Partenon), mostra uma fala por tela com quem fala em destaque, termina com a pergunta
// do original e devolve Nikos ao lado da orquestra. Textos copiados do original (teatro-textos.js); nenhuma atividade nova.
import { P } from '../estado.js';
import { TEATRO } from '../mundo/teatro.js';
import { SANTUARIO } from '../mundo/teatro-santuario.js';
import { groundY } from '../mundo/colisao.js';
import { criarNpc } from '../personagens/npcs.js';
import { cortar, CONVERSAS } from './agora-conversas.js';
import { CARTOES_TXT, TALKS } from './agora-textos.js';
import { TEATRO_TXT, PECA } from './teatro-textos.js';
import { ACOES } from './agora-atividades.js';
import { ouvida, marcarFeito } from '../sistemas/descobertas.js';
import { criarSelo } from '../sistemas/marcadores.js';
import { fixar, soltarFixo, soltarFoco, reiniciarCamera } from '../jogador/camera.js';
import { dlg, sequencia, setBtns, aviso } from '../ui/dialogo.js';
import { mostrarMissao } from '../ui/hud.js';
import { soltar } from './missao.js';
import { $ } from '../util.js';

export const PONTOS_TEATRO = {};   // id → {p, foco, r, regiao}

export function ligarTeatro(scene) {
  if (!TEATRO.ok) return;
  Object.assign(CARTOES_TXT, TEATRO_TXT);   // o cartão "peca"; o cartão "teatro" já vem de agora-textos.js
  const T = TEATRO, foco = [T.cx, T.oz, 1.4];
  PONTOS_TEATRO.teatro = { p: T.pontoCartao, foco, r: 2.6, regiao: 'Acrópole' };   // no acesso oeste, de frente para a orquestra
  PONTOS_TEATRO.peca = { p: T.pontoPeca, foco, r: 2.4, regiao: 'Acrópole' };        // na beira da orquestra
  ACOES.peca = () => ({ l: 'Sentar e assistir à peça', f: assistir });
  // D-060: templo antigo de Dioniso, Odeão de Péricles e vendedores do teatro (pontos em teatro-santuario.js)
  for (const [id, q] of Object.entries(SANTUARIO.pontos)) PONTOS_TEATRO[id === 'templo' ? 'templo_dioniso' : id === 'vendedores' ? 'vendedores_teatro' : id] = { ...q, regiao: 'Acrópole' };

  // o ator que conversa (t_ator do original): fora de cena, no acesso leste; sem máscara
  const t = TALKS.find(x => x.id === 't_ator'), [x, z] = T.pontoAtor, olhar = [T.cx, z], f = criarNpc(scene, t.o, x, z, olhar);
  cortar(f); f.gesture = 2;
  const a = Math.atan2(olhar[0] - x, olhar[1] - z);
  criarSelo(scene, x, z, 2.45, 'conversa', () => ouvida(t.id));
  CONVERSAS.push({ id: t.id, tipo: 'conversa', dados: t, f, foco: [f], x, z, ponto: [x + Math.sin(a) * 1.3, z + Math.cos(a) * 1.3] });
}

const fala = id => { for (const a of TEATRO.atores) a.gesture = 0; if (id) TEATRO[id].gesture = 1; };

function fim() {
  const T = TEATRO;
  fala(null); soltarFixo(); soltar();
  [P.x, P.z] = T.saida; P.y = groundY(P.x, P.z); P.face = Math.PI / 2; reiniciarCamera();   // Nikos se levanta e volta para a beira da orquestra
  T.ativo = false;
}

function pergunta() {
  const Q = PECA.pergunta;
  fala(null);
  dlg('Pergunta', 'Você reparou?', '<p>' + Q.q + '</p>', Q.o.map((t, i) => ({ t: (i + 1) + '. ' + t, ghost: true, f: () => {
    const ok = i === Q.c;
    $('dTxt').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Isso mesmo.' : 'Ainda não.') + '</b> ' + (ok ? '' : 'A resposta é: <b>' + Q.o[Q.c] + '</b>. ') + Q.e + '</div>';
    setBtns([{ t: 'Levantar e voltar a passear ▸', main: true, f: fim }]);
  } })));
}

// a peça: uma fala por tela; quem fala levanta o braço (gesto) e o nome aparece no quadro
export function assistir() {
  const T = TEATRO; if (T.ativo) return;
  T.ativo = true; if (marcarFeito('peca')) aviso('🎭 Descoberta: Teatro');
  soltarFoco(); P.locked = true; mostrarMissao(null);   // sem foco de conversa, a câmera parada esconde Nikos, sentado no meio da plateia
  [P.x, P.z] = T.assento; P.y = groundY(P.x, P.z);
  fixar(new THREE.Vector3(T.cam.pos[0], T.cam.pos[1], T.cam.pos[2]), new THREE.Vector3(T.cam.alvo[0], T.cam.alvo[1], T.cam.alvo[2]), true);
  sequencia([...PECA.passos.map(p => () => { fala(p.fala); dlg(p.papel, p.titulo, p.html); }), pergunta]);
}
