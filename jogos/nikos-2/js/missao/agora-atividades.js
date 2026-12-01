// Atividades da Ágora do Nikos 1.0 (Fase 7.3): compras no mercado com a bolsa de óbolos, sorteio no klerotério, o julgamento da oliveira
// sagrada com relógio de água e voto, a oferenda a Zeus, a ânfora para segurar, os cartões "Sorteio de cidadãos" e "Quem pode entrar na assembleia?".
// Tudo entra como AÇÃO do cartão do lugar (o botão principal da última tela), como no original (act de PLACES). Textos copiados do original.
// Dependência de outra região: a oferenda a Zeus só aparece depois da assembleia, que é na Pnyx (ainda não existe no protótipo):
// feito('assembleia') é o gancho. Ostracismo: o original só tem o cartão informativo, sem votação (nada a migrar).
import { AGORA } from '../mundo/agora.js';
import { LOC } from '../mundo/planta.js';
import { groundY, addCirc } from '../mundo/colisao.js';
import { Batch } from '../mundo/geometria.js';
import { dlg, aviso, setBtns, sequencia, proxima } from '../ui/dialogo.js';
import { relogio } from '../ui/bolsa.js';
import { feito, marcarFeito, comprar, comprou, obolos, quandoMudar } from '../sistemas/descobertas.js';
import { figuraNikos, virarPara } from '../jogador/nikos.js';
import { prender, soltar } from './missao.js';
import { $ } from '../util.js';

export const ATIV = { ms: 140 };   // intervalo do sorteio do klerotério (os testes aceleram)
export const ACOES = {};         // id do cartão → (cartão) => {l, f} | null; lido por abrirCartao (agora-lugares.js)
export const PONTOS_ATIV = {};   // cartões novos: id → {p, foco, r}
const voltar = () => { relogio(false); soltar(); };
const fimDe = (role, quem, html) => dlg(role, quem, html, [{ t: 'Voltar a passear ▸', main: true, f: voltar }]);
const livre = (titulo, html) => dlg('Uma descoberta do cotidiano', titulo, html, [{ t: 'Voltar a explorar a cidade ▸', main: true, f: voltar }]);
const trocar = (html, botoes) => { $('dTxt').innerHTML = html; setBtns(botoes); };

export function ligarAtividadesAgora(scene) {
  compras(); klerotério(scene); julgamento(); zeus(scene); anfora(scene); direitos();
}

/* ---------- compras: vaso 4, azeite 3, pão 1, peixe 2 óbolos; bolsa de 12 óbolos; cada produto uma vez (buy do original) ---------- */
function compras() {
  const PRECO = { oleiro: ['vaso', 4, 'um vaso'], azeite: ['azeite', 3, 'azeite'], pao: ['pão', 1, 'pão'], peixe: ['peixe', 2, 'peixe'] };
  for (const id in PRECO) {
    const [item, preco, nome] = PRECO[id], ob = n => n + ' óbolo' + (n === 1 ? '' : 's');
    ACOES[id] = C => comprou(item) ? null : { l: 'Comprar ' + nome + ' (' + ob(preco) + ')', f: () => {
      const r = comprar(item, preco);
      if (r === 'falta') { aviso('Moedas insuficientes. Você pode continuar explorando.'); return; }
      aviso('Nikos comprou ' + item + ' por ' + ob(preco) + '. Veja as moedas que restaram.');
      const o = obolos(), dr = Math.floor(o / 6), r6 = o % 6;
      fimDe('Mercado da ágora', C.t, '<p>Nikos comprou <b>' + item + '</b> por ' + ob(preco) + '.</p><p>Na bolsa sobraram <b>' + dr + ' dracma' + (dr === 1 ? '' : 's') + (r6 ? ' e ' + ob(r6) : '') + '</b>. (1 dracma = 6 óbolos.)</p>');
    } };
  }
}

/* ---------- klerotério: 40 plaquinhas de bronze numa malha instanciada; o sorteio acende uma de cada vez e a de Nikos fica dourada ---------- */
let plaquinhas = null;
const BRONZE = new THREE.Color(0x9a7a3a), VERMELHO = new THREE.Color(0xb6402e), OURO = new THREE.Color(0xffd070);
function klerotério(scene) {
  const kb = AGORA.kleroterio, n = 40;
  plaquinhas = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .12, .06), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), kb.ry);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) {
    const [x, z] = kb.W(-.5 + c * .25, .2), i = r * 5 + c;
    m.compose(new THREE.Vector3(x, kb.y0 + .4 + r * .22 + .06, z), q, new THREE.Vector3(1, 1, 1)); plaquinhas.setMatrixAt(i, m); plaquinhas.setColorAt(i, BRONZE);
  }
  scene.add(plaquinhas);
  const [kx, kz] = kb.W(0, 0);
  AGORA.entradas.klerotério = [kx, kz];
  // o cartão "Sorteio de cidadãos" (descoberta manual do original), do lado oeste do klerotério, sem tocar o alcance do cartão da Heliaia
  PONTOS_ATIV.sorteio_tocar = { p: [kx - 3.4, kz + .5], foco: [kx, kz, 1.2], r: 2.2 };
  const roda = depois => {
    prender(kx, kz, 1.2); virarPara(kx, kz); marcarFeito('jurado');
    dlg('Heliaia · klerotério', 'O sorteio dos jurados', '<p>As plaquinhas de bronze piscam, uma a uma, enquanto as bolinhas descem pelo tubo...</p>', []);
    let i = 0; const iv = setInterval(() => {
      for (let k = 0; k < n; k++) plaquinhas.setColorAt(k, BRONZE);
      plaquinhas.setColorAt((i * 7) % n, VERMELHO); i++;
      if (i > 14) { clearInterval(iv); plaquinhas.setColorAt(17, OURO); depois(); }
      plaquinhas.instanceColor.needsUpdate = true;
    }, ATIV.ms);
  };
  ACOES.heliaia = () => feito('jurado') ? null : { l: 'Colocar minha plaquinha no klerotério', f: () => roda(() => fimDe('Heliaia · klerotério', 'A fileira de Nikos foi sorteada!',
    '<p>As bolinhas brancas e pretas descem pelo tubo, uma por fileira... <b>A fileira com a plaquinha de Nikos foi sorteada!</b></p><p>Este ano ele faz parte dos jurados da cidade. Várias vezes por ano vai julgar casos e votar <b>em segredo</b>, jogando uma pedrinha numa das duas urnas.</p>')) };
  ACOES.sorteio_tocar = () => ({ l: 'Sortear uma plaquinha', f: () => roda(() => { const k = Math.floor(Math.random() * 9) + 1;
    livre('Você experimentou um sorteio', '<p>A plaquinha <b>' + k + '</b> saiu no sorteio. Não foi uma eleição: <b>ninguém escolheu o vencedor pelo voto</b>.</p>'); }) });
}

/* ---------- o julgamento de hoje: oliveira sagrada, relógio de água e voto dos jurados (trialDialog do original) ---------- */
function julgamento() {
  ACOES.julgamento = () => ({ l: 'Assistir ao julgamento', f: () => {
    marcarFeito('julgamento');
    const voto = (txt) => () => trocar('<p>Você votou <b>' + txt + '</b>. O arauto conta as pedrinhas: <b>312 inocente, 189 culpado</b>. ' + (txt === 'culpado' ? 'A maioria não achou provas suficientes' : 'A maioria pensou como você') + ': o fazendeiro está absolvido.</p><p>Em Atenas a decisão é dos cidadãos sorteados, e é <b>final</b>: não existe um juiz acima deles.</p>', [{ t: 'Continuar ▸', main: true, f: proxima }]);
    sequencia([
      () => dlg('Heliaia · tribunal do povo', 'O caso de hoje', '<p>O arauto anuncia: "<b>Um fazendeiro é acusado de ter arrancado uma oliveira sagrada de Atena</b> do seu terreno, para vender a madeira." As oliveiras sagradas pertencem à deusa. Se for condenado, ele será <b>expulso de Atenas</b> e perderá todos os bens.</p><p>Nos bancos, <b>501 jurados</b> sorteados hoje de manhã. Nenhum é juiz de profissão: são cidadãos comuns, como Nikos.</p>', [{ t: 'Continuar ▸', main: true, f: proxima }]),
      () => { relogio(true, 25); dlg('Fala o acusador', 'Com o relógio de água correndo', '<p>"Jurados! No terreno dele havia uma oliveira sagrada, cercada por uma grade. Hoje só há um <b>buraco no chão</b>. Ele cortou a árvore da deusa para ganhar dinheiro com a madeira!"</p><p>A água escorre do pote de cima para o de baixo. <b>Quando acabar, ele tem de parar de falar.</b></p>', [{ t: 'Continuar ▸', main: true, f: proxima }]); },
      () => { relogio(true, 25); dlg('Fala o acusado', 'Sem advogado, por si mesmo', '<p>"Jurados, comprei esse terreno há três anos. <b>Já não havia oliveira ali</b>: um raio a derrubou durante a guerra, antes de mim. Perguntem aos vizinhos! Por que eu arriscaria perder tudo o que tenho por um pouco de lenha?"</p>', [{ t: 'Continuar ▸', main: true, f: proxima }]); },
      () => { relogio(false); dlg('Hora de votar', 'Pedrinhas nas urnas', '<p>Cada jurado recebe uma <b>pedrinha</b> e passa pelas duas urnas: a de bronze para "culpado", a de madeira para "inocente". Ninguém vê o voto de ninguém.</p><p><b>Se você fosse jurado, como votaria?</b></p>',
        [{ t: 'Culpado', f: voto('culpado') }, { t: 'Inocente', f: voto('inocente') }]); },
      () => dlg('O que Nikos aprende', 'Justiça feita pelo povo', '<p>Nem o Conselho nem os generais mandam no tribunal. Quem julga são <b>cidadãos sorteados</b>, centenas de cada vez, para que ninguém consiga subornar todos. Por isso Atenas dizia que o seu governo era <b>do povo</b>: o povo faz as leis, decide a guerra e também julga.</p><p class="src">O caso é baseado num discurso verdadeiro escrito por Lísias, uns 20 anos depois, para um ateniense acusado exatamente disso.</p>', [{ t: 'Voltar a passear ▸', main: true, f: voltar }])
    ]);
  } });
}

/* ---------- oferenda a Zeus: bolo de mel e incenso; fogo, fumaça e bolo de Nikos no altar. Só depois da assembleia (na Pnyx) ---------- */
function zeus(scene) {
  const a = AGORA.predios.zeus_altar, topo = groundY(a.x, a.z) + 1.3;
  const chama = new THREE.Mesh(new THREE.ConeGeometry(.25, .6, 8), new THREE.MeshBasicMaterial({ color: 0xffa040 })); chama.position.set(a.x, topo + .3, a.z);
  const fumaca = new THREE.Mesh(new THREE.ConeGeometry(.22, 1.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfd4d8, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false })); fumaca.rotation.x = Math.PI; fumaca.position.set(a.x + .6, topo + 1.3, a.z + .3);
  const bolo = new THREE.Mesh(new THREE.CylinderGeometry(.17, .19, .07, 12), new THREE.MeshLambertMaterial({ color: 0xd9a04a })); bolo.position.set(a.x + .55, topo + .04, a.z - .1);
  const g = new THREE.Group(); g.add(chama, fumaca, bolo); scene.add(g);
  const mostrar = () => { g.visible = feito('zeus'); }; mostrar(); quandoMudar(mostrar);
  ACOES.zeus = () => feito('assembleia') && !feito('zeus') ? { l: 'Fazer a oferenda a Zeus', f: () => { marcarFeito('zeus');
    fimDe('Altar de Zeus', 'A oferenda', '<p>Nikos deixa um <b>bolo de mel</b> e queima um pouco de <b>incenso</b> no altar. Ele pede a Zeus que proteja os soldados e os remadores que vão partir para a Sicília.</p><p><b>Agora suba à Acrópole</b>, a leste, pela rua larga: entre pelos Propileus e procure a grande estátua de Atena.</p>'); } } : null;
}

/* ---------- ânfora para carregar (anfora_tocar): três ânforas no chão; Nikos pode segurar uma, ao lado do braço ---------- */
function anfora(scene) {
  const perfil = [[0, 0], [.1, .02], [.2, .22], [.22, .46], [.17, .7], [.08, .86], [.1, .96], [.13, 1.0]].map(([r, y]) => new THREE.Vector2(r, y)), geo = new THREE.LatheGeometry(perfil, 14);
  const barro = new THREE.MeshStandardMaterial({ color: 0xb4643c, roughness: .9 });
  const mk = (x, z, s) => { const m = new THREE.Mesh(geo, barro); m.position.set(x, groundY(x, z), z); m.scale.setScalar(s); scene.add(m); };
  const bx = LOC.market.x + 5.2, bz = LOC.market.z - 28;   // fim da fileira de barracas, depois da de vinho
  [[0, 0, 1.4], [.9, .5, 1.2], [-.8, .7, 1.3]].forEach(([dx, dz, s]) => mk(bx + dx, bz + dz, s)); addCirc(bx, bz, 1.4, 'anforas');
  PONTOS_ATIV.anfora_tocar = { p: [bx - 2.4, bz - .2], foco: [bx, bz, .8], r: 2.2 };
  let nas = null;
  const pegar = () => { const f = figuraNikos(); if (!nas) { nas = new THREE.Mesh(geo, barro); nas.scale.setScalar(.68); nas.position.set(.42, .6, .26); f.g.add(nas); } nas.visible = true; };
  ACOES.anfora_tocar = () => nas && nas.visible ? { l: 'Examinar a ânfora novamente', f: () => livre('Ânfora de barro', '<p>A ânfora podia armazenar <b>azeite</b> ou <b>vinho</b>, muito usados no cotidiano ateniense.</p>') }
    : { l: 'Pegar a ânfora', f: () => { pegar(); livre('Nikos pegou a ânfora!', '<p>Olhe a ânfora ao lado do braço de Nikos! Ela é feita de <b>barro</b>. Servia para guardar e transportar azeite, vinho e outros produtos.</p>'); } };
}

/* ---------- "Quem pode entrar na assembleia?": comparar quatro pessoas (citizenChoices do original) ---------- */
function direitos() {
  PONTOS_ATIV.direitos = { p: [-6, -1], foco: [-6, -1, 1.5], r: 2.4 };
  const PESSOAS = [
    { n: 'Homem adulto cidadão', i: '👨', sim: true, why: 'Podia participar: era reconhecido como cidadão ateniense adulto.' },
    { n: 'Mulher ateniense', i: '👩', sim: false, why: 'As mulheres atenienses não votavam, mesmo fazendo parte da vida da cidade.' },
    { n: 'Estrangeiro residente', i: '🧳', sim: false, why: 'Os estrangeiros residentes trabalhavam e comerciavam, mas não votavam na assembleia.' },
    { n: 'Pessoa escravizada', i: '⛓', sim: false, why: 'As pessoas escravizadas eram excluídas dos direitos políticos.' }
  ];
  ACOES.direitos = () => ({ l: 'Comparar quatro pessoas', f: () => {
    const base = '<p>Toque em cada personagem para descobrir se podia entrar na assembleia.</p>';
    dlg('Cidadão e democracia', 'Quem podia votar em Atenas?', base, [...PESSOAS.map(x => ({ t: x.i + ' ' + x.n, ghost: true, f: () => {
      $('dTxt').innerHTML = base + '<div class="fb ' + (x.sim ? 'ok' : 'no') + '"><b>' + x.i + ' ' + x.n + ': ' + (x.sim ? 'PODIA' : 'NÃO PODIA') + '</b> votar. ' + x.why + '</div><p>Todos viviam na cidade, mas os direitos políticos eram diferentes.</p>'; } })),
      { t: 'Voltar a passear ▸', main: true, f: voltar }]);
  } });
}
