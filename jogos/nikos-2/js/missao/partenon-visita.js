// Visita livre ao interior do Partenon (D-073): vale a qualquer hora, dentro ou fora da missão de Atena.
// Sem perguntas, sem placar e sem avançar a missão; só o guarda do templo com três curiosidades (textos do Nikos 1.0).
// A visita da missão (etapa "Atena · dentro do Partenon", atena.js) continua separada: quando a etapa atual é a dela, este ponto some.
import { P } from '../estado.js';
import { $ } from '../util.js';
import { groundY } from '../mundo/colisao.js';
import { ACROPOLE, quadroInterior, prepararEstatua, mostrarInterior, interiorVisivel } from '../mundo/acropole.js';
import { PARTENON_NOVO } from '../config.js';
import { fixar, soltarFixo, reiniciarCamera } from '../jogador/camera.js';
import { dlg, sequencia, proxima, dialogoAberto, fecharDialogo } from '../ui/dialogo.js';
import { mostrarMissao } from '../ui/hud.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { MIS, etapa, soltar } from './missao.js';

let dentro = false;   // visita livre em andamento (interior ligado)
let carregando = 0;   // número do pedido que espera a estátua (0 = ninguém); cancelar zera
let pedido = 0;
export const visitaAtiva = () => dentro;
export const visitaCarregando = () => carregando > 0;

const camInterior = (a, b, corte) => fixar(...quadroInterior(a, b), corte);

// O ponto da visita livre some quando a etapa atual já oferece "Entrar no Partenon" (a da missão), para os dois não competirem.
function pontoVisita() {
  if (PARTENON_NOVO) return [];   // Partenon aberto: entra-se andando, sem botão (pedido do professor, 14/12/2026). A visita com botão só vale com ?partenon=antigo
  if (dentro || carregando || (!PARTENON_NOVO && interiorVisivel())) return [];
  const st = MIS.on ? etapa() : null;
  if (st && st.pontos && st.pontos().some(p => p.id === 'partenon')) return [];
  const [x, z] = PARTENON_NOVO ? ACROPOLE.guarda : ACROPOLE.porta;
  return [{ id: 'visita-partenon', x, z, r: PARTENON_NOVO ? 2.4 : 3, texto: PARTENON_NOVO ? 'Conversar com o guarda' : 'Visitar o Partenon', f: () => visitarPartenon() }];
}

function cancelarEspera() { carregando = 0; fecharDialogo(); }

export function sairDaVisita() {
  if (carregando) { cancelarEspera(); return; }
  if (!dentro) return;
  dentro = false;
  mostrarInterior(false); soltarFixo(); soltar();   // soltar(): fecha o quadro, destrava Nikos e solta o foco; não mexe na missão
  if (!PARTENON_NOVO) { [P.x, P.z] = ACROPOLE.porta; P.y = groundY(P.x, P.z); P.face = Math.PI / 2; }
  reiniciarCamera();
}

// `preparar` existe só para os testes (trocar a promessa da estátua por uma controlada).
export function visitarPartenon({ preparar = prepararEstatua } = {}) {
  if (dialogoAberto() || P.locked || (!PARTENON_NOVO && interiorVisivel()) || dentro || carregando) return Promise.resolve(false);
  const meu = carregando = ++pedido;
  dlg('Partenon', 'Carregando a estátua…', '<p>O guarda está abrindo a grande porta do templo. Um instante.</p>',
    [{ t: 'Carregando a estátua…', main: true, f: () => { } }, { t: 'Cancelar', ghost: true, f: cancelarEspera }]);
  const b = $('dBtns').querySelector('[data-main]'); if (b) b.disabled = true;
  return Promise.resolve(preparar()).catch(() => { }).then(() => {   // falhou? entra do mesmo jeito, com a estátua simples
    if (carregando !== meu) return false;   // cancelou enquanto esperava
    carregando = 0; dentro = true;
    P.locked = true; mostrarMissao(null); mostrarInterior(true);
    camInterior([9.2, 3.2, 1.2], [-6.4, 5.4, 0], true);
    const sair = { t: PARTENON_NOVO ? 'Voltar a passear' : 'Sair do Partenon', ghost: true, f: sairDaVisita }, seguir = { t: 'Continuar ▸', main: true, f: proxima };
    sequencia([
      () => dlg('Dentro do Partenon', 'O guarda do templo', '<p>' + (PARTENON_NOVO ? 'O guarda recebe você. Aqui dentro, a luz é pouca: a da porta e a dos <b>braseiros</b>.' : 'O guarda abre a grande porta. Lá dentro, só a luz das <b>lamparinas de azeite</b>.') + ' No fundo, a deusa brilha: <b>Atena Pártenos</b>, a Virgem, a protetora da cidade.</p><p>"Fale baixo, rapaz. Fique à vontade para olhar."</p>', [seguir, sair]),
      () => { camInterior([-2.2, 4.4, 3.4], [-6.3, 5.9, 1.2]); dlg('A estátua', 'Ouro e marfim', '<p>A estátua tem uns <b>12 metros</b> de altura. Foi feita pelo escultor <b>Fídias</b>.</p><p>Por dentro ela é de <b>madeira</b>. Por fora, o rosto e os braços são de <b>marfim</b>, e o vestido, o elmo e o escudo são cobertos por placas de <b>ouro</b>.</p>', [seguir, sair]); },
      () => { camInterior([4, 2.4, 2.8], [-6.4, 4.6, 0]); dlg('O guarda do templo', 'Um tesouro escondido', '<p>"As placas de ouro podem ser <b>tiradas</b>. Segundo o historiador <b>Tucídides</b>, o ouro pesava cerca de <b>40 talentos</b>, mais de uma tonelada: se Atenas precisasse, poderia usá-lo numa emergência."</p><p>"O Partenon também guarda o <b>tesouro</b> da cidade e das cidades aliadas."</p><p class="src">A Atena deste jogo foi feita a partir do escaneamento 3D da <b>Atena Varvakeion</b>, uma cópia pequena da estátua, que está no Museu Arqueológico Nacional de Atenas (Scan-the-World, CC BY-NC-SA 4.0).</p>', [{ t: PARTENON_NOVO ? 'Voltar a passear ▸' : 'Sair do Partenon ▸', main: true, f: sairDaVisita }]); }
    ]);
    return true;
  });
}

export function ligarVisitaPartenon() {
  registrarFonte(pontoVisita, { prio: 1 });
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || !(dentro || carregando)) return;
    e.preventDefault(); sairDaVisita();
  });
}
