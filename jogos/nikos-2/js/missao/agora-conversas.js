// Pessoas que conversam com Nikos na ágora (TALKS do original) e as seis perguntas de moradores (QUESTS: escravidão,
// mulheres, metecos). Textos sem alteração (agora-textos.js); as posições são novas, na Planta C (as do original não valem aqui).
// Os "dois cidadãos" de Olímpia são a primeira roda de conversa da praça (mundo/agora.js); os outros são pessoas novas,
// paradas, com a roupa do original. Fora da ágora ou dependentes de lugares ainda ausentes (ator, mineiro da Casa da Moeda):
// não migrados nesta etapa (HANDOFF-AGORA.md).
import { ceramicaPintada } from '../mundo/ceramica-pintada.js';
import { colocarPeca } from '../motor/assets.js';
import { AGORA } from '../mundo/agora.js';
import { criarNpc, permitirCorte } from '../personagens/npcs.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, setBtns } from '../ui/dialogo.js';
import { $ } from '../util.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { ouvida, marcarOuvida, respondida, marcarRespondida } from '../sistemas/descobertas.js';
import { criarSelo } from '../sistemas/marcadores.js';
import { prender, soltar } from './missao.js';
import { TALKS, QUESTS } from './agora-textos.js';
import { PESSOAS_NOVAS } from '../config.js';

// posição na Planta C: [x, z] da pessoa e [x, z] para onde ela olha (de onde Nikos chega)
const ONDE = {
  t_olimpia: 'roda',                                  // roda de conversa entre a Stoa Real e a de Zeus
  t_arauto: [[-47.5, -23], [-35, -22]],               // junto dos Heróis Epônimos (os avisos da assembleia), de frente para a praça
  t_manes: [[-14, 4.5], [-20, -2]],                   // diante da Stoa Sul
  t_atleta: [[5, 8], [-2, 4]],                        // na saída leste da praça, a caminho da fonte
  t_pedagogo: [[-36, -60], [-36, -52]],               // passando entre as estoas do norte, rumo à escola
  t_remador: [[-26, 28], [-28, 22]],                  // logo além do marco da ágora (sul)
  t_hoplita: [[-70, 12], [-60, 12]],                  // a oeste da Heliaia, na saída para a Pnyx
  q_cor: [[-8, -40], [-14, -40]],                     // menino de outra cidade, ao norte das barracas
  q_mercado: [[-13, -31], [-20, -31]],                // comerciante de passagem, perto do mercado
  q_como: [[-22, -57], [-22, -50]],                   // garoto curioso, diante da Stoa Pintada
  q_livre: [[-20, 2], [-24, -4]],                     // escravizado com a ânfora, diante da Stoa Sul
  q_mulher: [[6.5, 16], [6.5, 10]],                   // menina perto da fonte
  q_meteco: [[-30, 4], [-32, -3]]                     // estrangeiro que mora em Atenas, diante da Stoa Sul
};
const FRENTE = 1.3, R = 2.4;   // o ponto de conversa fica 1,3 u à frente da pessoa; alcance 2,4 u

export const CONVERSAS = [];   // {id, tipo: 'conversa'|'pergunta', dados, f (figura), x, z, ponto: [x, z]}
const NOVAS = [];             // pessoas criadas aqui: corpo animado cortado fora da tela (como as da ágora, D-039)

export const cortar = f => NOVAS.push(f);   // pessoas de outros módulos da ágora pedem o mesmo corte fora da tela
function pessoa(scene, o, [x, z], olhar, kid, extra) {
  const f = criarNpc(scene, o, x, z, olhar); NOVAS.push(f);
  if (kid) f.g.scale.setScalar(kid);
  if (extra) extra(f);
  return f;
}
const madeira = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .9 }), bronze = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, metalness: .3, roughness: .5 });
const barro = new THREE.MeshLambertMaterial({ color: 0xb8643a });
let geometriaAnfora;
// objetos na mão (do original): o bastão do arauto, o escudo do hoplita, a ânfora do escravizado
function bastao(f) { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, 2.2, .05), madeira); m.position.set(.3, 1.1, .1); f.g.add(m); }
function escudo(f) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .05, 20), bronze); m.rotation.z = Math.PI / 2; m.rotation.y = .3; m.position.set(-.35, .95, .2); f.g.add(m);
  f.arms[0].rotation.x = -1.2; f.tarefa = () => { f.arms[0].rotation.x = -1.2; };
}
export function anfora(f, naCabeca = false) {
  if (!geometriaAnfora) {
    const perfil = [[0, 0], [.06, .02], [.16, .25], [.22, .55], [.2, .8], [.1, .9], [.07, 1.05], [.1, 1.08], [0, 1.08]];
    geometriaAnfora = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 14);
  }
  const m = new THREE.Mesh(geometriaAnfora, naCabeca ? ceramicaPintada() : barro);
  if (naCabeca) {
    m.position.set(0, PESSOAS_NOVAS ? 1.81 : 1.87, 0);
    m.scale.setScalar(.52);
    f.headItems.push(m);
    f.arms[1].rotation.z = .25;
  } else {
    if (PESSOAS_NOVAS) m.position.set(.24, 1.54, -.2); else m.position.set(.2, 1.6, 0);   // D-186: apoiada nos ombros, atrás da nuca, sem tampar o rosto
    m.scale.setScalar(.8);
    m.rotation.z = 1.25;
    f.bodyItems.push(m);
  }
  f.g.add(m); f.mira = naCabeca ? [[.6, .78, .1], [.1, 1.95, .02]] : [[.78, .4, .15], [.1, 1.76, -.12]];
  f.tarefa = () => { f.arms[1].rotation.x = naCabeca ? -2.95 : -2.6; };
  f.tarefa();
}
const EXTRA = { t_arauto: bastao, t_hoplita: escudo, q_livre: anfora };

export function ligarConversasAgora(scene) {
  for (const t of TALKS) {
    const onde = ONDE[t.id]; if (!onde) continue;   // ator e mineiro: lugares ainda ausentes
    let f, x, z, ponto, foco;
    if (onde === 'roda') {
      const r = AGORA.rodas[0], [a, b] = r.pontos, nx = -(b[1] - a[1]), nz = b[0] - a[0], l = Math.hypot(nx, nz), s = nz > 0 ? 1 : -1;   // de lado, pelo sul (praça)
      f = r.figs[0]; x = r.x; z = r.z; ponto = [x + s * nx / l * 1.6, z + s * nz / l * 1.6]; foco = r.figs;
    } else {
      const [pos, olhar] = onde; f = pessoa(scene, t.o, pos, olhar, 0, EXTRA[t.id]); [x, z] = pos;
      const a = Math.atan2(olhar[0] - x, olhar[1] - z); ponto = [x + Math.sin(a) * FRENTE, z + Math.cos(a) * FRENTE]; foco = [f];
      if (t.pair) {   // segunda pessoa (o menino do pedagogo), ao lado e virada para a primeira
        const p2 = pessoa(scene, t.pair.o, [x + t.pair.dx, z + t.pair.dz], pos, t.pair.kid ? .66 : 0); p2.gesture = 5; foco.push(p2);
        if (t.id === 't_pedagogo') {
          colocarPeca('gregos/ancient-greek-items-set.glb', 'Lyre', p2.g, { x: .62, z: .15, s: .36, rot: .5 });
        }
      }
    }
    f.gesture = 2;
    criarSelo(scene, x, z, 2.45, 'conversa', () => ouvida(t.id));
    CONVERSAS.push({ id: t.id, tipo: 'conversa', dados: t, f, foco, x, z, ponto });
  }
  for (const q of QUESTS) {
    const [pos, olhar] = ONDE[q.id], f = pessoa(scene, q.o, pos, olhar, q.kid ? .72 : 0, EXTRA[q.id]), [x, z] = pos;
    const a = Math.atan2(olhar[0] - x, olhar[1] - z);
    f.gesture = 3;
    criarSelo(scene, x, z, q.kid ? 1.85 : 2.45, 'pergunta', () => respondida(q.id));
    CONVERSAS.push({ id: q.id, tipo: 'pergunta', dados: q, f, foco: [f], x, z, ponto: [x + Math.sin(a) * FRENTE, z + Math.cos(a) * FRENTE] });
  }
  registrarFonte(() => CONVERSAS.map(c => ({
    id: 'conversa:' + c.id, x: c.ponto[0], z: c.ponto[1], r: R,
    texto: c.tipo === 'conversa' ? (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who : (respondida(c.id) ? 'Responder de novo: ' : 'Responder: ') + c.dados.who,
    f: () => (c.custom || (c.tipo === 'conversa' ? conversar : perguntar))(c)
  })), { prio: 1, vista: true });
  return CONVERSAS;
}

// por quadro: quem já ganhou o corpo animado passa a ser cortado fora da tela (permitirCorte só age uma vez por pessoa)
let faltam = true;
export function atualizarConversasAgora() { if (faltam) faltam = NOVAS.some(f => !permitirCorte(f) && !f.cortavel); }

export function comecar(c) { prender(c.x, c.z); virarPara(c.x, c.z); }
export const voltar = c => () => { c.f.gesture = c.tipo === 'conversa' ? 2 : 3; soltar(); };

// conversa (talkDialog do original): uma fala por tela; no fim, volta a passear
export function conversar(c) {
  comecar(c); marcarOuvida(c.id); c.f.gesture = 1;
  const pg = c.dados.pages, fim = voltar(c);
  sequencia(pg.map((h, k) => () => dlg('Na rua · conversa' + (pg.length > 1 ? ' · ' + (k + 1) + ' de ' + pg.length : ''), h.who || c.dados.who, h.h || h,
    k < pg.length - 1 ? undefined : [{ t: 'Voltar a passear ▸', main: true, f: fim }])));
}

// pergunta (askDialog do original): uma resposta só; depois mostra a certa e a explicação
function perguntar(c) {
  comecar(c); c.f.gesture = 1;
  const q = c.dados, fim = voltar(c);
  dlg('Uma pergunta para Nikos', q.who, '<p>' + q.ask + '</p><p class="src">Ajude Nikos a responder:</p>',
    q.opts.map((t, k) => ({ t: (k + 1) + '. ' + t, ghost: true, f: () => {
      const ok = k === q.c; marcarRespondida(q.id, ok);
      $('dTxt').innerHTML = '<p>' + q.ask + '</p><div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Isso mesmo!' : 'Não é bem assim.') + '</b> A resposta é: <b>' + q.opts[q.c] + '</b></div>' + q.ex;
      $('dlg').scrollTop = 0;
      setBtns([{ t: 'Voltar a passear ▸', main: true, f: fim }]);
    } })));
}
