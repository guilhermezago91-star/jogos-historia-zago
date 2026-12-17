// Inicialização e loop principal do protótipo modular (capítulo 1 do Livro dos Deuses na Planta C).
import { DATA_URL, TESTE, INICIO_PILOTO } from './config.js';
import { $ } from './util.js';
import { P } from './estado.js';
import { criarCena, ajustarVista, renderer, scene, camera } from './motor/cena.js';
import { iniciarCeu, atualizarCeu, porHora } from './mundo/ceu.js';
import { vestirChao } from './mundo/chao.js';
import { carregarPlanta, Hg, LOC } from './mundo/planta.js';
import { construirCidade, BLOCO_022, BLOCO_056 } from './mundo/cidade.js';
import { construirQuarteirao022, Q022_ESTADO } from './mundo/quarteirao-experimental.js';
import { construirQuarteirao056, atualizarQuarteirao056, Q056_ESTADO, INICIO_056 } from './mundo/quarteirao-056.js';
import { reservarAcademia, construirAcademia } from './mundo/academia.js';
import { construirAcademiaSagrada } from './mundo/academia-sagrado.js';
import { construirAtletas, atualizarAtletas } from './mundo/academia-atletas.js';
import { construirCasa, CASA, pontoCasa } from './mundo/casa-nikos.js';
import { atualizarCoberturaCasa, EXTERIOR } from './mundo/casa-nikos-exterior.js';
import { construirAcropole, atualizarAcropole, interiorVisivel } from './mundo/acropole.js';
import { construirMercado } from './mundo/mercado.js';
import { construirHermas } from './mundo/hermas.js';
import { construirCeramico, atualizarCeramico } from './mundo/ceramico.js';
import { construirResidencial, atualizarResidencial, RESIDENCIAL_ESTADO, INICIOS } from './mundo/residencial.js';
import { construirAgora, atualizarAgora } from './mundo/agora.js';
import { construirRotulos, atualizarRotulos, alternarRotulos } from './mundo/rotulos.js';
import * as colisao from './mundo/colisao.js';
import { atalho, teclas, limparEntrada } from './jogador/entrada.js';
import { ligarJoystick, atualizarJoystick } from './ui/joystick.js';
import { CAM, ligarMouse, atualizarCamera, alternarPrimeiraPessoa, reiniciarCamera, camFree } from './jogador/camera.js';
import { criarNikos, atualizarNikos } from './jogador/nikos.js';
import { atualizarNpcs } from './personagens/npcs.js';
import { animarPessoas, ESTADO as PESSOAS } from './personagens/animado.js';
import { dialogoAberto, tempoAtivo } from './ui/dialogo.js';
import { alternarAjuda, medirQuadro, mostrarMissao } from './ui/hud.js';
import { ligarMenu, abrirMenu } from './ui/menu.js';
import { construirMinimapa, desenharMinimapa, alternarMapa, definirPontosMapa } from './ui/minimapa.js';
import { ligarLivro, alternarLivro, livroAberto } from './ui/livro.js';
import { atualizarOnde } from './ui/onde.js';
import { ligarVoz, alternarVoz } from './ui/voz.js';
import { atualizarInteracao, interagir } from './sistemas/interacao.js';
import { MIS, iniciarMotor, comecar, temSalvo, apagarSalvo, atualizarMissao, etapa, levarPerto } from './missao/missao.js';
import { etapasCapitulo1, NOMES } from './missao/capitulo1.js';
import { ligarOficina } from './missao/oficina.js';
import { ligarCartoesAgora, CARTOES, abrirCartao } from './missao/agora-lugares.js';
import { construirPovoAgora } from './missao/agora-povo.js';
import { ligarAtividadesAgora } from './missao/agora-atividades.js';
import { ligarBolsa } from './ui/bolsa.js';
import { ornamentosExtras, atualizarExtrasAgora } from './mundo/agora-extras.js';
import { construirCeramicoPovo, atualizarCeramicoPovo } from './mundo/ceramico-povo.js';
import { construirEdificiosCeramico, atualizarEdificiosCeramico, inicioEdificioCeramico } from './mundo/ceramico-edificios.js';
import { construirCeramicoGente, atualizarCeramicoGente } from './mundo/ceramico-gente.js';
import { construirPecas0ad, atualizarPecas0ad, PECAS_0AD } from './mundo/pecas-0ad.js';
import { construirPnyx } from './mundo/pnyx.js';
import { construirNovosAssets } from './mundo/novos-assets.js';
import { atualizarVivos } from './mundo/vivos-novos.js';
import { construirPnyxPovo, atualizarPnyxPovo, prepararVistaPnyx } from './mundo/pnyx-povo.js';
import { ASSEMBLEIA } from './missao/pnyx-assembleia.js';
import { ligarPnyx } from './missao/pnyx-atividades.js';
import { construirTeatro, atualizarTeatro } from './mundo/teatro.js';
import { ligarTeatro } from './missao/teatro-atividades.js';
import { ligarAcropole } from './missao/acropole-atividades.js';
import { ligarVisitaPartenon } from './missao/partenon-visita.js';
import { atualizarDecoracaoCasa, atualizarJantar } from './mundo/casa-detalhes.js';
import { ligarCeramico } from './missao/ceramico-atividades.js';
import { construirPassantes, atualizarPassantes } from './mundo/agora-passantes.js';
import { construirMultidao, atualizarMultidao } from './mundo/agora-multidao.js';
import { construirBarracasPrancha } from './mundo/barracas-prancha.js';
import { construirMarcos } from './mundo/agora-marcos.js';
import { construirVidaAcropole, atualizarVidaAcropole } from './mundo/acropole-vida.js';
import { atualizarBrauronion } from './mundo/brauronion.js';
import { construirMusas } from './mundo/musas.js';
import { construirAreopago } from './mundo/areopago.js';
import { atualizarTribunal } from './mundo/areopago-tribunal.js';
import { construirAsclepio, atualizarAsclepio } from './mundo/asclepio.js';
import { ligarAsclepio } from './missao/asclepio-atividades.js';
import { construirZeusPolieu } from './mundo/zeus-polieu.js';
import { construirCasaArreforas, atualizarCasaArreforas } from './mundo/casa-arreforas.js';
import { construirVidaTeatro } from './mundo/teatro-vida.js';
import { construirSantuario } from './mundo/teatro-santuario.js';
import { ligarConversasAgora, atualizarConversasAgora, CONVERSAS } from './missao/agora-conversas.js';
import { atualizarMarcadores } from './sistemas/marcadores.js';
import { exportarDescobertas, lido } from './sistemas/descobertas.js';
import { DEUSES } from './missao/deuses.js';

let last = 0, perfLog = null;
const INICIO_PROMACHOS = TESTE && new URLSearchParams(location.search).get('inicio') === 'promachos';

function posicionarNoPortao() {
  [P.x, P.z] = pontoCasa(12, 0);     // na rua, diante do portão leste
  P.face = -Math.PI / 2;             // de frente para a casa (oeste)
  if (INICIO_PILOTO) [P.x, P.z, P.face] = INICIOS[INICIO_PILOTO];   // ?inicio=019|065|067: começa na rua do quarteirão-piloto
  P.y = colisao.groundY(P.x, P.z);
  reiniciarCamera();
}

// lógica de um quadro (separada do desenho para poder ser simulada nos testes)
function atualizar(dt, t) {
  const livro = livroAberto();
  if (livro) limparEntrada();   // com o livro aberto, Nikos fica parado
  atualizarNikos(dt);
  CASA.avo.anim(dt, 0);
  atualizarNpcs(dt);
  atualizarVivos(dt);
  atualizarAtletas();
  atualizarCeramico();
  atualizarResidencial(atualizarEdificiosCeramico());
  atualizarAgora(dt, t);
  atualizarAcropole(dt, t);
  atualizarMarcadores();
  atualizarConversasAgora();
  atualizarPassantes(dt);
  atualizarMultidao(dt);
  atualizarVidaAcropole(dt, t); atualizarCasaArreforas(); atualizarBrauronion(); atualizarAsclepio(t); atualizarTribunal(t);
  atualizarExtrasAgora(dt, t);
  atualizarCeramicoPovo(dt);
  atualizarCeramicoGente(dt);
  atualizarQuarteirao056(dt);
  atualizarPecas0ad();
  atualizarPnyxPovo(dt);
  atualizarTeatro(dt);
  atualizarDecoracaoCasa(t);
  atualizarJantar(dt, t);
  atualizarCamera(camera, dt);
  atualizarCoberturaCasa(P, camera);   // telhado da Casa de Nikos some quando ele entra (D-089)
  const alvo = atualizarMissao(t);
  atualizarInteracao(P.locked || livro || dialogoAberto() || !$('inicio').hidden);
  atualizarOnde();   // nome do lugar no alto da tela
  return alvo;
}
// altura do quadro de texto aberto (0 se fechado) → sobe a imagem
function vista() {
  const aberto = dialogoAberto();
  document.body.classList.toggle('dlg-aberto', aberto);   // a ajuda do rodapé some, para não aparecer atrás do quadro
  ajustarVista(aberto ? $('dlg').offsetHeight + 16 : 0);
}
// Durante a reunião a caixa pode mudar de altura (síntese opcional ou rotação da tela).
let vistaDaSessao = false;
function enquadrarSessao() {
  if (ASSEMBLEIA.ativa || vistaDaSessao) {
    document.body.classList.toggle('pnyx-sessao', ASSEMBLEIA.ativa);
    vista();
    vistaDaSessao = ASSEMBLEIA.ativa;
  }
}
function quadro(now) {
  requestAnimationFrame(quadro);
  const dtRaw = (now - last) / 1000; last = now;
  if (perfLog) perfLog.push(dtRaw * 1000);
  const alvo = atualizar(Math.min(dtRaw, 0.05), now / 1000);
  enquadrarSessao();
  atualizarRotulos(camera, ASSEMBLEIA.ativa || interiorVisivel());
  atualizarJoystick(P.locked || livroAberto() || dialogoAberto() || !$('inicio').hidden);
  atualizarCeu(Math.min(dtRaw, 0.05), camera, interiorVisivel());
  prepararVistaPnyx(camera);
  renderer.render(scene, camera);
  medirQuadro(dtRaw, renderer.info.render);
  desenharMinimapa(alvo);
}

function fecharTelaInicial() {
  $('inicio').hidden = true;
  $('btLivro').hidden = false;
  $('btVoz').hidden = false;
  P.locked = false;
  $('c').focus();
}

// abertura e menu principal (D-132): os três jeitos de entrar no jogo
function telaInicial() {
  P.locked = true;   // nada se move atrás da tela inicial
  ligarMenu({
    temSalvo,
    iniciar: () => { fecharTelaInicial(); apagarSalvo(); posicionarNoPortao(); comecar(false); },
    continuar: () => { fecharTelaInicial(); posicionarNoPortao(); comecar(true); reiniciarCamera(); },
    // passeio livre: a missão fica desligada (sem luz dourada, sem gravar progresso); cartões e conversas continuam
    explorar: () => { fecharTelaInicial(); MIS.on = false; mostrarMissao(null); posicionarNoPortao(); },
  });
  abrirMenu(TESTE);   // no modo #teste vai direto ao menu, sem a abertura
}

function atalhos() {
  const jogando = () => $('inicio').hidden && !livroAberto();
  atalho('enter', () => jogando() && interagir());
  atalho(' ', () => jogando() && interagir());
  atalho('b', () => { if ($('inicio').hidden && !P.locked) alternarLivro(); });
  atalho('c', () => { if (jogando()) levarPerto(); });
  atalho('v', () => { if (!P.locked) alternarPrimeiraPessoa(); });
  atalho('m', alternarMapa);
  atalho('l', alternarRotulos);
  atalho('h', alternarAjuda);
  atalho('o', () => { if ($('inicio').hidden) alternarVoz(); });   // O: liga/desliga as vozes
}

// barra de carregamento (D-134): enche a barra, troca o texto e deixa o navegador desenhar antes do próximo trecho pesado
const quadroLivre = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
async function faseCarga(frac, txt) {
  const b = $('carBarra'); if (b) b.style.width = Math.round(frac * 100) + '%';
  if (txt && $('carTxt')) $('carTxt').textContent = txt;
  await quadroLivre();
}

async function iniciar() {
  try { await carregarPlanta(DATA_URL); }
  catch (err) {
    $('carregando').innerHTML = 'Não foi possível carregar a Planta C (' + err.message + ').<br>Abra por um servidor local, por exemplo <code>python -m http.server 8765</code> na raiz do repositório.';
    console.error(err); return;
  }
  await faseCarga(.1, 'Lendo o mapa de Atenas…');
  criarCena($('c'));
  iniciarCeu(scene);   // céu e passar do dia (D-125); ?ceu=antigo desliga
  reservarAcademia();           // chão da palestra e da pista, antes de a cidade plantar o bosque (D-062)
  construirCidade(scene);
  await faseCarga(.2, 'Erguendo as ruas e as muralhas…');
  construirCasa(scene);
  construirAcropole(scene);
  await faseCarga(.3, 'Subindo a Acrópole…');
  construirMercado(scene);
  construirHermas(scene);
  construirCeramico(scene);
  await faseCarga(.4, 'Acendendo os fornos do Cerâmico…');
  construirResidencial(scene);   // pilotos residenciais 019, 065 e 067 com as casas do Opus, no lugar dos blocos simples (D-074)
  construirQuarteirao022(scene, BLOCO_022);   // quarteirão experimental block_022, só com ?quarteirao=novo (aguarda aprovação)
  const quarteirao056 = construirQuarteirao056(scene, BLOCO_056);
  construirAgora(scene);
  construirRotulos(scene);
  const nikos = criarNikos(scene);
  construirMinimapa();
  ligarMouse($('c'));
  ligarJoystick();
  atalhos();
  iniciarMotor(scene, etapasCapitulo1(scene), 'CAPÍTULO 1', NOMES);
  ligarLivro(DEUSES, () => MIS.got);
  ligarOficina();   // atividade da oficina de cerâmica (Cerâmico)
  construirPovoAgora(scene);    // vendedores, cambista, Sócrates, sofista, citas e o trabalhador da Casa da Moeda (Fase 7.2)
  await faseCarga(.5, 'Chamando o povo para a ágora…');
  ornamentosExtras(scene);      // marco, pedras, bancos, mercado, armeiro e cão da ágora (Fase 7.4)
  construirCeramicoPovo(scene);  // taverna do bairro e mensageiro (Fase 8.1)
  construirPnyx(scene);          // Pnyx I: terraço, muro de contenção, bema e banco dos prítanes (D-053)
  const pessoasPnyx = construirPnyxPovo(scene);      // multidão, oradores, prítanes e escriba da Pnyx
  construirTeatro(scene);        // Teatro de Dioniso: arquibancada de madeira, skené, atores, coro e plateia (D-058)
  await faseCarga(.62, 'Montando a Pnyx e o teatro…');
  construirAcademia(scene);      // ginásio da Academia (0 A.D. do Nikos 1.0), palestra e pista (D-062)
  construirAcademiaSagrada(scene); // horos, água e altares (D-070)
  construirAtletas(scene);       // lutadores e discóbolo na palestra (D-070)
  construirCeramicoGente(scene); // oficinas do 0 A.D. fora do Dípilo, gente trabalhando e passando pelas ruas (D-051)
  construirPecas0ad(scene);      // santuários, armazéns, sítio e curral do 0 A.D., em chão livre (D-072)
  construirPassantes(scene);    // 43 pessoas andando pela ágora (Fase 7.2), 14 pelas vias principais e 6 pela praça (D-059)
  construirMultidao(scene);     // rodas de conversa, leitores dos Epônimos, jurados, fregueses e vendedores no chão (D-059)
  construirBarracasPrancha(scene); // D-099: as dez barracas da prancha
  construirMarcos(scene);      // Pórtico Pintado (Énoe, Amazonas, Troia, escudos), Afrodite Urânia, horoi, estelas, Grande Dreno, plátanos (D-060)
  await faseCarga(.74, 'Pintando os pórticos e as estátuas…');
  construirVidaAcropole(scene); // lamparinas, estelas, votivas, memorial persa, canteiro do Erecteion e sacrifício no altar (D-059)
  construirCasaArreforas(scene); // casa das arréforas, junto da muralha norte (D-117)
  construirZeusPolieu(scene);   // recinto de Zeus Polieu, a nordeste do Partenon (D-118)
  construirVidaTeatro(scene);   // lamparinas, oferendas no altar e vendedores do teatro (D-059)
  construirSantuario(scene);    // templo antigo de Dioniso (pegada da Planta C) e Odeão de Péricles reduzido (D-060)
  construirMusas(scene);   // Colina das Musas: rocha, mato e trilha (D-121)
  construirAreopago(scene);   // Areópago: rocha e trilha (D-129), tribunal no patamar (D-130)
  construirAsclepio(scene);   // santuário de Asclépio em obras, a oeste do teatro
  await faseCarga(.86, 'Preparando o santuário de Asclépio…');
  construirNovosAssets(scene);   // objetos, soldados e animais dos modelos novos (D-085)
  const edificiosCeramico = construirEdificiosCeramico(scene);
  ligarAtividadesAgora(scene);  // compras, sorteio no klerotério, julgamento, oferenda a Zeus, ânfora, direitos (Fase 7.3)
  ligarPnyx();                   // cartões da Pnyx (colina, bema, prítanes)
  ligarAcropole();               // cartões da Acrópole e a oração a Atena (D-057)
  ligarAsclepio(scene);   // cartão e três falas do santuário de Asclépio
  ligarVisitaPartenon();         // visita livre ao interior do Partenon, fora da missão de Atena (D-073)
  ligarTeatro(scene);            // cartões do teatro, a peça "As Troianas" e o ator que conversa (D-058)
  ligarCeramico();               // cartões e atividades do Cerâmico: casa, oficina, Dípilo, mensageiro, taverna, jantar (Fase 8.1)
  ligarBolsa();                 // bolsa de óbolos e relógio de água (Fase 7.3)
  await faseCarga(.95, 'Quase pronto…');
  ligarCartoesAgora(scene);     // cartões dos lugares da ágora (Enter perto do prédio)
  ligarConversasAgora(scene);   // pessoas que conversam e perguntas de moradores (antes de animarPessoas: ganham corpo animado)
  vestirChao(scene);   // terra, cascalho, capim e pedra (?chao=antigo desliga)
  definirPontosMapa(() => CARTOES.map(C => [C.x, C.z, lido(C.id)]));
  ligarVoz();
  $('btLivro').onclick = () => { if (!P.locked) alternarLivro(); };
  $('btCaminho').onclick = levarPerto;
  posicionarNoPortao();
  await pessoasPnyx;
  prepararVistaPnyx(camera);
  renderer.render(scene, camera);   // aquece: compila os materiais e sobe as texturas agora, com a tela de carregamento ainda visível
  const inicio056 = new URLSearchParams(location.search).get('inicio') === '056' && await quarteirao056;
  $('carregando').hidden = true;
  const visita = new URLSearchParams(location.search).get('visita');
  if (visita) await edificiosCeramico;
  const inicioVisita = visita && inicioEdificioCeramico(visita);
  if (inicioVisita && colisao.canStand(inicioVisita[0], inicioVisita[1])) {
    [P.x, P.z, P.face] = inicioVisita;
    P.y = colisao.groundY(P.x, P.z);
    reiniciarCamera();
    fecharTelaInicial();
  } else if (inicio056 && colisao.canStand(INICIO_056[0], INICIO_056[1])) {
    [P.x, P.z, P.face] = INICIO_056;
    P.y = colisao.groundY(P.x, P.z);
    reiniciarCamera();
    fecharTelaInicial();
  } else if (INICIO_PROMACHOS) {
    const { x, z } = LOC.promachos;
    Object.assign(P, { x: x - 6.5, z: z + 4, face: Math.atan2(6.5, -4) });
    P.y = colisao.groundY(P.x, P.z);
    reiniciarCamera();
    fecharTelaInicial();
  } else {
    telaInicial();
  }
  animarPessoas(nikos);   // troca o corpo das pessoas por esqueletos animados, aos poucos; sem o GLB, ficam procedurais
  requestAnimationFrame(t => { last = t; quadro(t); });
  if (TESTE) expor();
}

// gancho de teste (só com #teste no endereço)
function expor() {
  window.__nikos2 = {
    porHora, PESSOAS, P, CAM, MIS, CASA, EXTERIOR, residencial: RESIDENCIAL_ESTADO, q022: Q022_ESTADO, q056: Q056_ESTADO, pecas: PECAS_0AD, CARTOES, CONVERSAS, abrirCartao, exportarDescobertas, etapa, teclas, levarPerto, livroAberto, interiorVisivel, colisao, Hg, camFree, interagir, limparEntrada, tempoAtivo,
    get renderer() { return renderer; }, get scene() { return scene; }, get camera() { return camera; },
    // simula n quadros de lógica com passo dt (independe do requestAnimationFrame, que trava com a aba oculta)
    simular(n, dt = 1 / 60) { let t = performance.now() / 1000; for (let i = 0; i < n; i++) { t += dt; atualizar(dt, t); } },
    desenhar(dt = 1 / 60) { vista(); enquadrarSessao(); atualizarRotulos(camera, ASSEMBLEIA.ativa || interiorVisivel()); atualizarCeu(dt, camera, interiorVisivel()); prepararVistaPnyx(camera); renderer.render(scene, camera); },
    perf(ms = 3000) {
      perfLog = [];
      return new Promise(res => setTimeout(() => {
        const a = perfLog; perfLog = null;
        const s = a.reduce((x, y) => x + y, 0) / a.length, srt = a.slice().sort((x, y) => x - y), inf = renderer.info;
        res({ frames: a.length, avgMs: s, fps: 1000 / s, p95Ms: srt[Math.floor(srt.length * 0.95)], calls: inf.render.calls, triangles: inf.render.triangles, geometries: inf.memory.geometries, textures: inf.memory.textures });
      }, ms));
    }
  };
}

iniciar();
