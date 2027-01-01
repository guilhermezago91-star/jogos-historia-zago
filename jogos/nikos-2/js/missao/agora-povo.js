// Pessoas fixas da Ágora que o Nikos 1.0 tinha e a modular ainda não (Fase 7.2, lote 2): vendedores de azeite e de vinho, o cambista e seu
// ajudante, o trabalhador da Casa da Moeda, Sócrates e o general, o sofista e os alunos, o senhor e seu escravizado, os arqueiros citas
// com a corda vermelha, o hoplita de patrulha (cartão). Mesma regra das outras pessoas: criarNpc, corpo animado cortado fora da tela.
// As posições do original não valem (a Planta C é outra): cada grupo fica perto do lugar que o original lhe dava, em ponto livre.
// Vendedores de vasos, pão, peixe e figos já existem (missao/hermes.js); as conversas e perguntas anteriores ficam em agora-conversas.js.
import { variar, usar } from '../personagens/variantes.js';
import { AGORA } from '../mundo/agora.js';
import { addCirc, groundY } from '../mundo/colisao.js';
import { colocarPeca } from '../motor/assets.js';
import { Batch } from '../mundo/geometria.js';
import { criarNpc } from '../personagens/npcs.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, proxima, setBtns } from '../ui/dialogo.js';
import { $ } from '../util.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { ouvida, marcarOuvida } from '../sistemas/descobertas.js';
import { criarSelo } from '../sistemas/marcadores.js';
import { prender, soltar } from './missao.js';
import { CONVERSAS, cortar, comecar, anfora } from './agora-conversas.js';
import { TALKS, CARTOES_TXT } from './agora-textos.js';

export const PONTOS_POVO = {};   // id do cartão → {p: [x, z], foco: [x, z, altura], r}; lido por agora-lugares.js
export const HOPLITA = { f: null, equipamento: null };   // preenchido por agora-passantes.js (o cartão do hoplita segue a pessoa)

// pontos escolhidos na Planta C (conferidos com canStand nos testes): [x, z] do centro de cada grupo
const OBJETOS = "gregos/ancient-greek-items-set.glb";
const SOCRATES = [-30, -6], SOFISTA = [-46, -34], SENHOR = [-24, -12], CITAS = [[-40, 27.5], [-40, 33.5]], PRISAO_CARTAO = [-70, 17];

const gente = (scene, o, [x, z], olhar, gesto = 0, extra) => {
  const f = criarNpc(scene, o, x, z, olhar); cortar(f); f.gesture = gesto; if (extra) extra(f); return f;
};
const pedra = new THREE.MeshLambertMaterial({ color: 0xbfb7a3 });

export function construirPovoAgora(scene) {
  vendedores(scene); cambista(scene); moeda(scene); socrates(scene); sofista(scene); senhor(scene); citas(scene); prisao(); strategeion(scene);
}

/* ---------- vendedores de azeite e de vinho, atrás das barracas novas (os de vasos, pão, peixe e figos são de hermes.js) ---------- */
function vendedores(scene) {
  const E = AGORA.entradas;
  gente(scene, { tunic: 0x6f7d55, beard: true, hair: 0x3a2a1e }, [E.azeite.x, E.azeite.z], E.azeite.frente, 2, f => { variar(f, 'mercador'); usar(f, 'bolsa', 'pelvis', [.24, -.05, .08]); });
  gente(scene, { tunic: 0x7a3b4a, short: true, beard: true, hair: 0x2e2018 }, [E.vinho.x, E.vinho.z], E.vinho.frente, 3);
  for (const id of ['azeite', 'vinho']) PONTOS_POVO[id] = { p: E[id].frente, foco: [E[id].x, E[id].z, 1.5], r: 2.2 };
}

/* ---------- cambista (trapezita) atrás da mesa e o ajudante, que anota; a moeda de prata para examinar fica na mesa ---------- */
function cambista(scene) {
  const { mesa, frente } = AGORA.entradas.cambista, d = Math.hypot(mesa[0] - frente[0], mesa[1] - frente[1]), ux = (mesa[0] - frente[0]) / d, uz = (mesa[1] - frente[1]) / d;
  gente(scene, { tunic: 0x9e5a3c, himation: 0x4f5f7a, beard: true }, [mesa[0] + ux * 1.0, mesa[1] + uz * 1.0], frente, 1);
  gente(scene, { tunic: 0xe9e1cf, beard: true }, [mesa[0] + ux * .8 - uz * 1.4, mesa[1] + uz * .8 + ux * 1.4], mesa, 7);
  colocarPeca(OBJETOS, "CoinPile", scene, { x: mesa[0], y: groundY(...mesa) + .95, z: mesa[1], s: .3 });
  PONTOS_POVO.banco = { p: frente, foco: [mesa[0], mesa[1], 1.4], r: 2.2 };
  // moeda para examinar (descoberta manual "moeda_tocar" do original): ao lado da mesa
  const q = [mesa[0] + uz * 2.2 - ux * .6, mesa[1] - ux * 2.2 - uz * .6], svg = (CARTOES_TXT.banco.txt.match(/<svg[\s\S]*?<\/svg>/) || [''])[0];
  registrarFonte(() => [{ id: 'moeda_tocar', x: q[0], z: q[1], r: 1.8, texto: 'Examinar a moeda de perto', f: () => {
    prender(mesa[0], mesa[1], 1.2); virarPara(mesa[0], mesa[1]);
    dlg('Uma descoberta do cotidiano', 'A moeda com a coruja', '<div class="guided-visual">' + svg + '</div><p>Em Atenas circulavam moedas de prata. A <b>coruja</b> ajudava a reconhecer as moedas da cidade.</p>',
      [{ t: 'Voltar a explorar a cidade ▸', main: true, f: soltar }]);
  } }], { prio: 1, vista: true });
}

/* ---------- Casa da Moeda: o trabalhador bate a prata na bigorna (martelo no braço, como o armeiro do original) e conversa ---------- */
function moeda(scene) {
  const E = AGORA.entradas.moeda, t = TALKS.find(x => x.id === 't_mineiro'), [bx, bz] = E.bigorna, [x, z] = E.operario;
  const f = gente(scene, t.o, [x, z], [bx, bz], 0, f => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .3), new THREE.MeshStandardMaterial({ color: 0x3a3a3a })); m.position.set(0, -.62, .12); f.arms[1].add(m);
    f.tarefa = tt => { f.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(tt * 4.2)) * 1.3; f.arms[0].rotation.x = -.5; };
  });
  criarSelo(scene, x, z, 2.45, 'conversa', () => ouvida('t_mineiro'));
  CONVERSAS.push({ id: 't_mineiro', tipo: 'conversa', dados: t, f, foco: [f], x, z, ponto: E.dentro });
  const c = AGORA.predios.moeda;   // do lado sul da casa, longe da conversa do trabalhador e da mesa do cambista
  PONTOS_POVO.moeda = { p: [c.x, c.z + c.d / 2 + 1.6], foco: [bx, bz, 1.2], r: 2.2 };
}

/* ---------- Sócrates e o velho general (e dois jovens) numa roda; a conversa é a do original (baseada no Laques, de Platão) ---------- */
function socrates(scene) {
  const [cx, cz] = SOCRATES, roupas = [{ tunic: 0xbfb4a0, himation: 0x7a6e5a, beard: true, hair: 0x8a8a84 }, { tunic: 0xe9e1cf, himation: 0x2f4a6a },
    { tunic: 0xd8c6a4, himation: 0x6f7d55, beard: true }, { tunic: 0xe9e1cf, beard: false }], fs = [];
  roupas.forEach((o, i) => { const a = i / 4 * Math.PI * 2; fs.push(gente(scene, o, [cx + Math.sin(a) * 1.6, cz + Math.cos(a) * 1.6], [cx, cz], i % 2 === 0 ? i * 3 + 1 : 0)); });
  criarSelo(scene, cx, cz + 1.6, 2.45, 'conversa', () => ouvida('t_socrates'));
  const falas = [
    ['Na ágora · conversa', 'Sócrates', '"General, você já lutou em muitas batalhas. Então me diga: <b>o que é a coragem?</b>"'],
    ['Responde o general', 'Um velho general', '"Isso é fácil, Sócrates! Corajoso é o soldado que <b>fica no seu lugar na fila</b> e <b>não foge</b> do inimigo."'],
    ['Na ágora · conversa', 'Sócrates', '"Mas e os cavaleiros citas, que lutam <b>fugindo</b> e atirando flechas para trás? E os espartanos na batalha de Plateias, que <b>recuaram de propósito</b>, fizeram os persas desmanchar a fila e depois venceram? Eles não foram corajosos?"'],
    ['Responde o general', 'Um velho general', '"...Foram. Então a coragem é <b>aguentar firme</b>, não desistir."'],
    ['Na ágora · conversa', 'Sócrates', '"E quem aguenta firme numa coisa tola, como gastar todo o seu dinheiro numa aposta que sabe que vai perder? Isso também é coragem?"'],
    ['Responde o general', 'Um velho general', '"Não... Agora eu já não sei o que responder! Eu achava que sabia o que era a coragem."']
  ];
  const conversa = c => {
    comecar(c); marcarOuvida('t_socrates'); fs.forEach(f => { f.gesture = 1; });
    const fim = () => { fs.forEach((f, i) => { f.gesture = i % 2 === 0 ? i * 3 + 1 : 0; }); soltar(); };
    const resp = txt => () => { $('dTxt').innerHTML = '<p>' + txt + '</p>'; setBtns([{ t: 'Continuar ▸', main: true, f: proxima }]); };
    sequencia([...falas.map(([a, b, h]) => () => dlg(a, b, '<p>' + h + '</p>')),
      () => dlg('Sócrates olha para Nikos', 'E você, jovem, o que acha?', '<p>"<b>O que é a coragem</b>, para você?"</p>', [
        { t: 'Não ter medo de nada', f: resp('"Então quem pula num rio cheio de correnteza sem saber nadar é corajoso? Ou é só imprudente? Pense nisso..."') },
        { t: 'Fazer o que é certo, mesmo com medo', f: resp('"Boa resposta! Mas então precisamos saber <b>o que é o certo</b>. E isso, você sabe? Essa conversa vai longe..."') }]),
      () => dlg('O jeito de Sócrates', 'Perguntar até pensar melhor', '<p>Era assim que Sócrates conversava: fazia perguntas até as pessoas perceberem que não sabiam tão bem quanto pensavam. Ele dizia que só sabia uma coisa: <b>que não sabia</b>. E dizia que <b>uma vida sem refletir sobre ela mesma não vale a pena ser vivida</b>.</p><p class="src">Essa conversa é baseada no diálogo <i>Laques</i>, escrito por Platão, aluno de Sócrates. Sócrates nunca escreveu nada: o que sabemos dele vem dos seus alunos.</p>',
        [{ t: 'Voltar a passear ▸', main: true, f: fim }])]);
  };
  CONVERSAS.push({ id: 't_socrates', tipo: 'conversa', custom: conversa, dados: { who: 'Sócrates e um velho general' }, f: fs[0], foco: fs, x: cx, z: cz, ponto: [cx, cz + 3.4] });
  PONTOS_POVO.socrates = { p: [cx - 3.4, cz], foco: [cx, cz, 1.6], r: 2.2 };
}

/* ---------- sofista numa plataforma de pedra, de frente para três alunos ---------- */
function sofista(scene) {
  const [x, z] = SOFISTA, B = new Batch();
  colocarPeca(OBJETOS, 'ScrollStand', scene, { x: x + 1.5, y: groundY(x + 1.5, z + .3) + .4, z: z + .3, s: .38, rot: -.4 });
  colocarPeca(OBJETOS, 'WaxTablet', scene, { x: x - .4, y: groundY(x - .4, z - 1.2) + .4, z: z - 1.2, s: .38, rot: .6 });
  B.box(x, groundY(x, z), z, 1.4, .4, 1.4, 0, 0xbfb7a3); const m = B.mesh(); scene.add(m); addCirc(x, z, .9, 'sofista');
  const s = gente(scene, { tunic: 0xf2ead9, himation: 0x7a2f5a, beard: true, hair: 0x3a2a20 }, [x, z], [x, z - 5], 2); s.g.position.y += .4;
  [[-1.6, -2], [0, -2.4], [1.6, -2]].forEach(([dx, dz], i) => gente(scene, { tunic: [0xb99a68, 0x8c6c4e, 0xe4dac4][i], himation: i === 1 ? 0xc9b48a : null }, [x + dx, z + dz], [x, z]));
  PONTOS_POVO.sofista = { p: [x + .5, z + 3.6], foco: [x, z, 1.6], r: 2.4 };
}

/* ---------- cidadão com o escravizado que leva a ânfora (original: parados, de frente para o caminho) ---------- */
function senhor(scene) {
  const [x, z] = SENHOR, olhar = [x + Math.sin(-2) * 5, z + Math.cos(-2) * 5];
  gente(scene, { tunic: 0xe9e1cf, himation: 0x4f5f7a, beard: true }, [x, z], olhar);
  gente(scene, { tunic: 0x8a7a62, short: true, beard: false, hair: 0x4a3424, skin: 0xd2a682 }, [x + 1.4, z + 1], olhar, 0, anfora);
  PONTOS_POVO.escravo = { p: [x + Math.sin(-2) * 2.8, z + Math.cos(-2) * 2.8], foco: [x + .7, z + .5, 1.5], r: 2.4 };
}

/* ---------- arqueiros citas com a corda vermelha, no caminho da Pnyx (a hora da assembleia; a assembleia ainda não está no protótipo) ---------- */
function citas(scene) {
  const [a, b] = CITAS;
  for (const [x, z] of CITAS) gente(scene, { tunic: 0x7a3b2b, trousers: 0x4a6a6a, cap: 0x6a3b2b, beard: true }, [x, z], [x + 4, (a[1] + b[1]) / 2], 0, f => {
    const arco = new THREE.Mesh(new THREE.TorusGeometry(.4, .015, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); arco.rotation.z = Math.PI / 2; arco.position.set(0, -.62, .12); f.arms[0].add(arco);
    f.tarefa = () => { f.arms[1].rotation.x = -1.1; f.arms[0].rotation.x = -.7; };
  });
  const p0 = new THREE.Vector3(a[0], groundY(...a) + 1.2, a[1]), p1 = new THREE.Vector3(b[0], groundY(...b) + 1.2, b[1]);
  const corda = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, p0.distanceTo(p1), 6), new THREE.MeshStandardMaterial({ color: 0xb6402e }));
  corda.position.copy(p0).lerp(p1, .5); corda.lookAt(p1); corda.rotateX(Math.PI / 2); scene.add(corda);
  PONTOS_POVO.corda = { p: [a[0] + 2.6, (a[1] + b[1]) / 2], foco: [a[0], (a[1] + b[1]) / 2, 1.3], r: 2.8 };
}

/* ---------- Strategeion: dois generais conversando diante do alpendre (o cartão fica diante da porta) ---------- */
function strategeion(scene) {
  const E = AGORA.entradas.strategeion, [g1, g2] = E.generais;
  gente(scene, { tunic: 0xe4dac4, himation: 0x9e2f25, beard: true, hair: 0x8a8478 }, g1, g2, 1);
  gente(scene, { tunic: 0xcfc0a0, himation: 0x58627a, beard: true }, g2, g1, 0);
  PONTOS_POVO.strategeion = { p: E.fora, foco: [AGORA.predios.strategeion.x, AGORA.predios.strategeion.z, 2], r: 2.4 };
}

function prisao() { PONTOS_POVO.prisao = { p: PRISAO_CARTAO, foco: [AGORA.predios.prisao.x, AGORA.predios.prisao.z, 1.8], r: 2.4 }; }
