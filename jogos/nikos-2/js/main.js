// Inicialização e loop principal do protótipo modular (capítulo 1 do Livro dos Deuses na Planta C).
import { DATA_URL, TESTE, CASAS_BAIRRO, INICIO_PILOTO, RIO_NOVO } from './config.js';
import { $ } from './util.js';
import { P } from './estado.js';
import { criarCena, ajustarVista, renderer, scene, camera } from './motor/cena.js';
import { RITMO, agendar, trabalhar } from './motor/tarefas.js';
import { ESTREIA, estrear } from './motor/estreia.js';
import { soltarModelos, modelosEsperando } from './motor/assets.js';
import { iniciarCeu, atualizarCeu, porHora } from './mundo/ceu.js';
import { vestirChao, espalharSoltos } from './mundo/chao.js';
import { carregarPlanta, Hg, LOC } from './mundo/planta.js';
import { construirCidade, terminarCasasBairro, DEMOSION, BLOCO_022, BLOCO_056, BLOCO_024 } from './mundo/cidade.js';
import { construirCasasVisita, VISITAS, VISITAS_ESTADO } from './mundo/casas-visita.js';
import { atualizarMobilia } from './mundo/casas-mobilia.js';
import { atualizarCasasBairro, CASAS_ESTADO } from './mundo/casas-bairro.js';
import { construirQuarteirao022, Q022_ESTADO } from './mundo/quarteirao-experimental.js';
import { construirQuarteirao056, atualizarQuarteirao056, Q056_ESTADO, INICIO_056 } from './mundo/quarteirao-056.js';
import { construirCarpintaria, atualizarCarpintaria, CARPINTARIA, INICIO_CARPINTARIA } from './mundo/carpintaria.js';
import { construirCurtume, atualizarCurtume, CURTUME, INICIO_CURTUME } from './mundo/curtume.js';
import { construirPatio, atualizarPatio, PATIO, INICIO_PATIO } from './mundo/patio-cargas.js';
import { construirCantaria, atualizarCantaria, CANTARIA, INICIO_CANTARIA } from './mundo/cantaria.js';
import { construirEira, atualizarEira, EIRA, INICIO_EIRA } from './mundo/eira.js';
import { construirNecropole, atualizarNecropole, NECROPOLE, INICIO_NECROPOLE } from './mundo/necropole.js';
import { construirSitio, atualizarSitio, SITIO, INICIO_SITIO } from './mundo/sitio.js';
import { construirRecepcao, atualizarRecepcao, RECEPCAO } from './mundo/recepcao.js';
import { construirPadariaCena, atualizarPadariaCena, PADARIA } from './mundo/padaria-cena.js';
import { construirAguaCena, atualizarAguaCena, AGUA_CENA } from './mundo/agua-cena.js';
import { construirEscolaCena, atualizarEscolaCena, ESCOLA } from './mundo/escola-cena.js';
import { construirCasaDeEnsino, atualizarCasaDeEnsino, CASA_ENSINO } from './mundo/casa-de-ensino.js';
import { construirAcontecimentos, atualizarAcontecimentos, ACONTECE } from './mundo/acontecimentos-cidade.js';
import { atualizarAcessorios } from './personagens/variantes.js';
import { som } from './mundo/som-cidade.js';
import { faseDoDia } from './mundo/oficina.js';
import { construirRios, atualizarRios, RIOS } from './mundo/rios.js';
import { CACHORROS } from './mundo/cachorro.js';
import { construirLongas, atualizarLongas, LONGAS, INICIO_LONGAS } from './mundo/muralhas-longas.js';
import { construirVinhas, atualizarVinhas, VINHAS, AZEITE, INICIO_VINHAS, INICIO_AZEITE } from './mundo/vinhas-e-olival.js';
import { PORTO, INICIO_PORTO } from './mundo/pireu-comercio.js';
import { construirAldeia, atualizarAldeia, ALDEIA, INICIO_ALDEIA } from './mundo/aldeia.js';
import { construirCampo, atualizarCampo, CAMPO, INICIO_CAMPO, INICIO_CURRAL } from './mundo/campo.js';
import { construirQuarteirao024, atualizarQuarteirao024, Q024_ESTADO, INICIO_024 } from './mundo/quarteirao-024.js';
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
import { prepararRaios } from './jogador/raio.js';
import { animarNikos, animarPessoas, ESTADO as PESSOAS } from './personagens/animado.js';
import { turmaPronta } from './personagens/pessoas-novas.js';
import { dialogoAberto, tempoAtivo } from './ui/dialogo.js';
import { alternarAjuda, medirQuadro, mostrarMissao } from './ui/hud.js';
import { menuAberto, ligarMenu, abrirMenu, fecharMenu, mostrarCidade } from './ui/menu.js';
import { construirMinimapa, desenharMinimapa, alternarMapa, fecharMapa, definirPontosMapa } from './ui/minimapa.js';
import { ligarLugares, atualizarVisita } from './ui/lugares.js';
import { ligarLivro, alternarLivro, livroAberto } from './ui/livro.js';
import { ABERTURA_INTEIRA, abrirAbertura, fecharAbertura, mapaDaAbertura, esperarEntrar } from './ui/abertura.js';
import { atualizarOnde } from './ui/onde.js';
import { ligarVoz, alternarVoz } from './ui/voz.js';
import { atualizarInteracao, interagir } from './sistemas/interacao.js';
import { MIS, iniciarMotor, comecar, temSalvo, salvoLonge, apagarSalvo, atualizarMissao, etapa, levarPerto } from './missao/missao.js';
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
import { construirCenas, atualizarCenas, CENAS } from './mundo/cenas-vivas.js';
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
import { construirPovo, atualizarPovo, POVO } from './mundo/povo-bairros.js';
import { construirMoradores, atualizarMoradores } from './mundo/gente-casas.js';
import { construirSantuarios, atualizarSantuarios } from './mundo/santuarios.js';
import { construirAsclepio, atualizarAsclepio } from './mundo/asclepio.js';
import { ligarAsclepio } from './missao/asclepio-atividades.js';
import { construirZeusPolieu } from './mundo/zeus-polieu.js';
import { construirCasaArreforas, atualizarCasaArreforas } from './mundo/casa-arreforas.js';
import { construirVidaTeatro } from './mundo/teatro-vida.js';
import { construirSantuario } from './mundo/teatro-santuario.js';
import { ligarConversasAgora, atualizarConversasAgora, CONVERSAS } from './missao/agora-conversas.js';
import { atualizarMarcadores } from './sistemas/marcadores.js';
import { aliviarGente, soltarGente, LEVE } from './personagens/gente-leve.js';
import { juntarPecas, vigiarJuntas, JUNTAS } from './motor/juntar.js';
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
  if (feito.has('vivos')) { atualizarVivos(dt); atualizarCenas(dt); }
  if (feito.has('atletas')) atualizarAtletas();
  atualizarCeramico();
  atualizarResidencial(feito.has('edificios') && atualizarEdificiosCeramico());
  atualizarAgora(dt, t);
  atualizarAcropole(dt, t);
  atualizarMarcadores();
  if (feito.has('conversas')) atualizarConversasAgora();
  if (feito.has('passantes')) atualizarPassantes(dt);
  if (feito.has('multidao')) atualizarMultidao(dt);
  if (feito.has('povo')) atualizarPovo();
  if (feito.has('vidaAcropole')) { atualizarVidaAcropole(dt, t); atualizarBrauronion(); }
  if (feito.has('arreforas')) atualizarCasaArreforas();
  if (feito.has('asclepio')) atualizarAsclepio(t);
  if (feito.has('tribunal')) atualizarTribunal(t);
  if (feito.has('santuarios')) { atualizarSantuarios(t); atualizarMoradores(); }
  if (feito.has('extras')) atualizarExtrasAgora(dt, t);
  if (feito.has('ceramicoPovo')) atualizarCeramicoPovo(dt);
  if (feito.has('gente')) atualizarCeramicoGente(dt);
  atualizarQuarteirao056(dt);
  atualizarQuarteirao024(dt);
  atualizarCarpintaria(dt);
  atualizarCurtume(dt);
  atualizarPatio(dt);
  atualizarCantaria(dt);
  atualizarEira(dt);
  atualizarSitio(dt);
  atualizarRecepcao(dt);
  atualizarPadariaCena(dt);
  atualizarAguaCena(dt);
  atualizarEscolaCena(dt);
  atualizarCasaDeEnsino(dt);
  atualizarAcontecimentos(dt);
  atualizarAcessorios(P);
  som.atualizar(dt, P, { conversa: dialogoAberto(), noite: faseDoDia() === 'noite' });
  atualizarNecropole(dt);
  atualizarVinhas(dt);
  atualizarLongas(dt);
  atualizarAldeia(dt);
  atualizarCampo(dt);
  if (RIO_NOVO) atualizarRios(dt);
  if (feito.has('pecas')) atualizarPecas0ad();
  if (feito.has('pnyx')) atualizarPnyxPovo(dt);
  if (feito.has('teatro')) atualizarTeatro(dt);
  atualizarDecoracaoCasa(t);
  atualizarJantar(dt, t);
  atualizarCamera(camera, dt);
  atualizarCasasBairro(camera); atualizarMobilia();
  atualizarCoberturaCasa(P, camera);   // telhado da Casa de Nikos some quando ele entra (D-089)
  const alvo = atualizarMissao(t);
  atualizarInteracao(P.locked || livro || dialogoAberto() || !$('inicio').hidden);
  atualizarOnde();   // nome do lugar no alto da tela
  atualizarVisita(performance.now() / 1000);   // bairros já visitados, para a viagem rápida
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
  if (feito.has('pnyx')) prepararVistaPnyx(camera, rodando && !ASSEMBLEIA.ativa && !P.locked && !menuAberto() && !dialogoAberto() && !livroAberto() && !interiorVisivel());
  const folga = Math.max(5, Math.min(12, dtRaw * 250));   // um quarto do quadro, de 5 a 12 ms
  if (ESTREIA.esperando) estrear(folga);   // D-149: o que chegou entra em cena, sem passar do tempo do quadro
  aliviarGente(camera);
  vigiarJuntas(camera);   // D-153
  renderer.render(scene, camera);
  trabalhar(folga);
  medirQuadro(dtRaw, renderer.info.render);
  desenharMinimapa(alvo);
}

function fecharTelaInicial() {
  fecharAbertura();
  $('inicio').hidden = true;
  $('btLivro').hidden = false;
  $('btVoz').hidden = false;
  P.locked = false;
  $('c').focus();
}

function atalhos() {
  const jogando = () => $('inicio').hidden && !livroAberto();
  atalho('enter', () => jogando() && interagir());
  atalho(' ', () => jogando() && interagir());
  atalho('b', () => { if ($('inicio').hidden && !P.locked) alternarLivro(); });
  atalho('c', () => { if (jogando()) caminho(); });
  atalho('v', () => { if (!P.locked) alternarPrimeiraPessoa(); });
  atalho('m', alternarMapa);
  atalho('l', alternarRotulos);
  atalho('h', alternarAjuda);
  atalho('o', () => { if ($('inicio').hidden) alternarVoz(); });   // O: liga/desliga as vozes
}

// ---------- carregamento progressivo (D-149) ----------
// 1. o menu já está na tela (jogo.html), sobre uma foto; 2. a casa, as ruas e tudo o que tem colisão no caminho são montados (perto);
// 3. Nikos já pode andar; 4. o resto da cidade é montado em fatias (longe), na mesma ordem de sempre, enquanto ele joga.
const feito = new Set();                 // construções prontas: só elas são atualizadas a cada quadro
const MARCAS = { };                      // ms desde que a página abriu (window.__nikos2.carga)
const marcar = n => { MARCAS[n] = Math.round(performance.now()); performance.mark('nikos:' + n); };
let abrirPerto, abrirMontada, abrirTudo, montadaOk = false, rodando = false, pertoOk = false, tudoOk = false, emPartes = false;
const perto = new Promise(r => { abrirPerto = r; }), montada = new Promise(r => { abrirMontada = r; }), tudo = new Promise(r => { abrirTudo = r; });
const RAIO_PERTO = 60;

function progresso(frac, txt) {
  const b = $('carBarra'); if (b) b.style.width = Math.round(frac * 100) + '%';
  if (txt && $('carTxt')) $('carTxt').textContent = txt;
  const m = $('menuCarga'); if (m) m.textContent = frac < 1 ? 'Preparando Atenas… ' + Math.round(frac * 100) + '%' : '';
}

function* montarPerto(guardar) {
  const etapas = [
    ['Erguendo as ruas e as muralhas…', () => construirCidade(scene)],
    ['Varrendo as ruas…', () => vestirChao(scene)],   // terra, cascalho, capim e pedra (?chao=antigo desliga)
    ['Abrindo a casa de Nikos…', () => construirCasa(scene)],
    ['Subindo a Acrópole…', () => construirAcropole(scene)],
    ['Montando o mercado…', () => { construirMercado(scene); construirHermas(scene); }],
    ['Acendendo os fornos do Cerâmico…', () => construirCeramico(scene)],
    [null, () => {
      construirResidencial(scene);   // pilotos residenciais 019, 065 e 067 com as casas do Opus, no lugar dos blocos simples (D-074)
      construirQuarteirao022(scene, BLOCO_022);   // quarteirão experimental block_022 (?quarteirao=antigo desliga)
      if (CASAS_BAIRRO) construirCasasVisita(scene);   // casas abertas à visita nos quarteirões
      guardar.quarteirao056 = construirQuarteirao056(scene, BLOCO_056);
      guardar.quarteirao024 = construirQuarteirao024(scene, BLOCO_024);
      guardar.carpintaria = construirCarpintaria(scene);
      guardar.curtume = construirCurtume(scene);
      guardar.patio = construirPatio(scene);
      guardar.cantaria = construirCantaria(scene);
      guardar.eira = construirEira(scene);
      guardar.sitio = construirSitio(scene);
      construirRecepcao(scene);
      construirPadariaCena(scene);
      construirAguaCena(scene);
      construirEscolaCena(scene);
      guardar.ensino = construirCasaDeEnsino(scene);
      construirAcontecimentos(scene);
      guardar.necropole = construirNecropole(scene, DEMOSION.antigo);
      guardar.vinhas = construirVinhas(scene);
      guardar.longas = construirLongas(scene);
      guardar.aldeia = construirAldeia(scene);
      guardar.campo = construirCampo(scene);
    }],
    ['Desenhando a ágora…', () => construirAgora(scene)],
    [null, () => {
      construirRotulos(scene);
      guardar.nikos = criarNikos(scene);
      construirMinimapa();
      ligarMouse($('c'));
      ligarJoystick();
      atalhos();
      iniciarMotor(scene, etapasCapitulo1(scene), 'CAPÍTULO 1', NOMES);
      ligarLivro(DEUSES, () => MIS.got);
      ligarVoz();
      $('btLivro').onclick = () => { if (!P.locked) alternarLivro(); };
      $('btCaminho').onclick = caminho;
      posicionarNoPortao();
    }]
  ];
  for (let i = 0; i < etapas.length; i++) {
    progresso(.12 + (ABERTURA_INTEIRA ? .28 : .6) * i / etapas.length, etapas[i][0]); yield;
    const r = etapas[i][1](); if (r && r.next) yield* r;
    yield;
  }
}

// o que a tela de abertura diz enquanto cada parte é montada
const DIZERES = {
  extras: 'Abrindo as barracas da Ágora…', pnyx: 'Subindo a colina da Pnyx…', teatro: 'Preparando o Teatro de Dioniso…', atletas: 'Chamando os atletas da Academia…',
  passantes: 'Enchendo as ruas de gente…', vidaAcropole: 'Acendendo as lamparinas da Acrópole…', tribunal: 'Subindo o Areópago…', santuarios: 'Visitando os santuários…',
  vivos: 'Soltando os animais…', conversas: 'Puxando conversa na Ágora…'
};

// A ordem é a de sempre: vários lugares escolhem o próprio espaço olhando o que já foi montado antes deles.
function* montarLonge(guardar) {
  const etapas = [
    ['', () => terminarCasasBairro()],   // casas dos quarteirões distantes (D-151)
    ['', () => ligarOficina()],   // atividade da oficina de cerâmica (Cerâmico)
    ['', () => construirPovoAgora(scene)],    // vendedores, cambista, Sócrates, sofista, citas e o trabalhador da Casa da Moeda (Fase 7.2)
    ['extras', () => ornamentosExtras(scene)],      // marco, pedras, bancos, mercado, armeiro e cão da ágora (Fase 7.4)
    ['ceramicoPovo', () => construirCeramicoPovo(scene)],  // taverna do bairro e mensageiro (Fase 8.1)
    ['', () => construirPnyx(scene)],          // Pnyx I: terraço, muro de contenção, bema e banco dos prítanes (D-053)
    ['pnyx', () => { guardar.pessoasPnyx = construirPnyxPovo(scene); }],      // multidão, oradores, prítanes e escriba da Pnyx
    ['teatro', () => construirTeatro(scene)],        // Teatro de Dioniso: arquibancada de madeira, skené, atores, coro e plateia (D-058)
    ['', () => construirAcademia(scene)],      // ginásio da Academia (0 A.D. do Nikos 1.0), palestra e pista (D-062)
    ['', () => construirAcademiaSagrada(scene)], // horos, água e altares (D-070)
    ['atletas', () => construirAtletas(scene)],       // lutadores e discóbolo na palestra (D-070)
    ['gente', () => construirCeramicoGente(scene)], // oficinas do 0 A.D. fora do Dípilo, gente trabalhando e passando pelas ruas (D-051)
    ['pecas', () => construirPecas0ad(scene)],      // santuários, armazéns, sítio e curral do 0 A.D., em chão livre (D-072)
    ['passantes', () => construirPassantes(scene)],    // 43 pessoas andando pela ágora (Fase 7.2), 14 pelas vias principais e 6 pela praça (D-059)
    ['multidao', () => construirMultidao(scene)],     // rodas de conversa, leitores dos Epônimos, jurados, fregueses e vendedores no chão (D-059)
    ['', () => construirBarracasPrancha(scene)], // D-099: as dez barracas da prancha
    ['', () => construirMarcos(scene)],      // Pórtico Pintado (Énoe, Amazonas, Troia, escudos), Afrodite Urânia, horoi, estelas, Grande Dreno, plátanos (D-060)
    ['vidaAcropole', () => construirVidaAcropole(scene)], // lamparinas, estelas, votivas, memorial persa, canteiro do Erecteion e sacrifício no altar (D-059)
    ['arreforas', () => construirCasaArreforas(scene)], // casa das arréforas, junto da muralha norte (D-117)
    ['', () => construirZeusPolieu(scene)],   // recinto de Zeus Polieu, a nordeste do Partenon (D-118)
    ['', () => construirVidaTeatro(scene)],   // lamparinas, oferendas no altar e vendedores do teatro (D-059)
    ['', () => construirSantuario(scene)],    // templo antigo de Dioniso (pegada da Planta C) e Odeão de Péricles reduzido (D-060)
    ['', () => construirMusas(scene)],   // Colina das Musas: rocha, mato e trilha (D-121)
    ['tribunal', () => construirAreopago(scene)],   // Areópago: rocha e trilha (D-129), tribunal no patamar (D-145)
    ['', () => { if (CASAS_BAIRRO) construirMoradores(scene); }],   // gente nas casas abertas (D-152)
    ['santuarios', () => construirSantuarios(scene)],   // nove santuários, fontes e a rua dos Trípodes (D-152)
    ['asclepio', () => construirAsclepio(scene)],   // santuário de Asclépio em obras, a oeste do teatro
    ['vivos', () => { construirNovosAssets(scene); construirCenas(scene); }],   // objetos, soldados e animais dos modelos novos (D-085)
    ['edificios', () => { guardar.edificiosCeramico = construirEdificiosCeramico(scene); }],
    ['', () => ligarAtividadesAgora(scene)],  // compras, sorteio no klerotério, julgamento, oferenda a Zeus, ânfora, direitos (Fase 7.3)
    ['', () => {
      ligarPnyx();                   // cartões da Pnyx (colina, bema, prítanes)
      ligarAcropole();               // cartões da Acrópole e a oração a Atena (D-057)
      ligarAsclepio(scene);   // cartão e três falas do santuário de Asclépio
      ligarVisitaPartenon();         // visita livre ao interior do Partenon, fora da missão de Atena (D-073)
      ligarTeatro(scene);            // cartões do teatro, a peça "As Troianas" e o ator que conversa (D-058)
    }],
    ['', () => ligarCeramico()],               // cartões e atividades do Cerâmico: casa, oficina, Dípilo, mensageiro, taverna, jantar (Fase 8.1)
    ['', () => ligarBolsa()],                 // bolsa de óbolos e relógio de água (Fase 7.3)
    ['', () => ligarCartoesAgora(scene)],     // cartões dos lugares da ágora (Enter perto do prédio)
    ['conversas', () => ligarConversasAgora(scene)],   // pessoas que conversam e perguntas de moradores
    ['povo', () => construirPovo(scene)],   // gente dos bairros, estoas, pintores e atenienses reais (D-190); depois dos cartões, para não ficar em cima deles
    ['', () => definirPontosMapa(() => CARTOES.map(C => [C.x, C.z, lido(C.id)]))],
    ['', () => ligarLugares(() => CARTOES, viajar)],   // lugares por bairro e viagem rápida no mapa (D-189)
    ['', () => { if (RIO_NOVO) guardar.rios = construirRios(scene); }],   // pontes, pedras e plantas dos rios (D-166)
    ['', () => espalharSoltos(scene)]   // tufos de capim e pedras: por último, porque desviam de tudo o que tem colisão
  ];
  for (let i = 0; i < etapas.length; i++) {
    const r = etapas[i][1](); if (r && r.next) yield* r;
    if (etapas[i][0]) feito.add(etapas[i][0]);
    if (ABERTURA_INTEIRA) progresso(.5 + .5 * i / etapas.length, DIZERES[etapas[i + 1] && etapas[i + 1][0]]); else progresso(Math.min(.99, .8 + .19 * i / etapas.length));
    yield;
  }
}

const esperar = ms => new Promise(r => setTimeout(r, ms));
// compila, sobe e mostra tudo o que está até `raio` de Nikos; durante a abertura não há quadros para respeitar
async function estrearAte(raio, prazo = 15000) {
  const fim = performance.now() + prazo;
  while (estrear(30, raio, true) > 0 && performance.now() < fim) await esperar(4);
}

// "Mostrar o caminho" para um lugar distante espera os prédios e as paredes da cidade; sem isso Nikos chegaria antes deles
async function caminho() {
  if (!montadaOk) {
    const st = etapa(), t = MIS.on && st && st.alvo && !P.locked && !dialogoAberto() ? st.alvo() : null;
    if (t && Math.hypot(P.x - t[0], P.z - t[1]) > RAIO_PERTO) {
      P.locked = true;
      await comTela(montada.then(() => { P.locked = false; levarPerto(); P.locked = true; return estrearAte(RAIO_PERTO); }));
      P.locked = false; return;
    }
  }
  levarPerto();
}
// viagem rápida do mapa (D-189): põe Nikos num ponto livre perto da chegada do bairro
async function viajar([ax, az]) {
  if (P.locked || dialogoAberto() || livroAberto()) return;
  fecharMapa();
  const pousar = () => {
    for (const r of [0, 1.5, 3, 5, 7, 9]) for (let a = 0; a < 6.2; a += r ? .5 : 7) {
      const x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r; if (!colisao.canStand(x, z)) continue;
      P.x = x; P.z = z; P.y = colisao.groundY(x, z); reiniciarCamera(); return;
    }
  };
  if (tudoOk) { pousar(); return; }
  P.locked = true; await comTela(montada.then(() => { pousar(); return estrearAte(RAIO_PERTO); })); P.locked = false;
}
async function comTela(promessa, abertura = false) {
  if (abertura) abrirAbertura(2);
  $('carregando').hidden = false; RITMO.jogando = false;
  await promessa;
  if (abertura) await esperarEntrar('Atenas está pronta!', 'Entrar em Atenas');
  if (rodando) RITMO.jogando = true;
  $('carregando').hidden = true;
}

function comecarQuadros() {
  if (rodando) return; rodando = true; RITMO.jogando = true;
  soltarModelos();
  requestAnimationFrame(t => { last = t; quadro(t); });
}

// null: já dá para entrar. Quem continua de um ponto longe da casa espera a cidade montada e o lugar dele à vista.
function preparar(qual) {
  if (emPartes) return tudoOk ? null : comTela(tudo, true);
  const longe = qual === 'continuar' && salvoLonge(pontoCasa(12, 0), RAIO_PERTO);
  if (longe ? tudoOk : pertoOk) return null;
  if (!longe) return comTela(perto);
  return comTela(montada.then(() => { P.x = longe.x; P.z = longe.z; return estrearAte(RAIO_PERTO); }));
}

async function iniciar() {
  marcar('codigo');
  P.locked = true;   // nada se move atrás do menu
  ligarMenu({
    temSalvo, preparar,
    iniciar: () => { fecharTelaInicial(); apagarSalvo(); posicionarNoPortao(); comecar(false); marcar('controle'); comecarQuadros(); },
    continuar: () => { fecharTelaInicial(); posicionarNoPortao(); comecar(true); reiniciarCamera(); marcar('controle'); comecarQuadros(); },
    // passeio livre: a missão fica desligada (sem luz dourada, sem gravar progresso); cartões e conversas continuam
    explorar: () => { fecharTelaInicial(); MIS.on = false; mostrarMissao(null); posicionarNoPortao(); marcar('controle'); comecarQuadros(); },
  });
  abrirMenu();
  const busca = new URLSearchParams(location.search), visita = busca.get('visita'), atalho056 = busca.get('inicio') === '056', atalho024 = /^(024|carpintaria|curtume|patio|cantaria|eira|sitio|vinhas|azeite|longas|necropole|aldeia|campo|curral|porto)$/.test(busca.get('inicio') || '');
  const direto = visita || atalho056 || atalho024 || INICIO_PROMACHOS;   // endereços que já começam num lugar da cidade
  emPartes = ABERTURA_INTEIRA && !direto;
  if (emPartes) abrirAbertura(1); else fecharAbertura();
  const cedo = window.__menuCedoFim && window.__menuCedoFim();   // clique dado antes de o jogo chegar
  if (cedo && $(cedo)) $(cedo).click();
  if (!emPartes) marcar('menu');
  try { await carregarPlanta(DATA_URL); }
  catch (err) {
    $('carregando').hidden = false;
    $('carregando').innerHTML = 'Não foi possível carregar a Planta C (' + err.message + ').<br>Abra por um servidor local, por exemplo <code>python -m http.server 8765</code> na raiz do repositório.';
    console.error(err); return;
  }
  mapaDaAbertura();
  progresso(.1, 'Lendo o mapa de Atenas…');
  await esperar(0);
  criarCena($('c'));
  iniciarCeu(scene);   // céu e passar do dia (D-125); ?ceu=antigo desliga
  reservarAcademia();           // chão da palestra e da pista, antes de a cidade plantar o bosque (D-062)
  const G = {};
  await agendar(() => montarPerto(G));
  marcar('perto');
  progresso(ABERTURA_INTEIRA ? .42 : .74, 'Vestindo Nikos…');
  await animarNikos(G.nikos);
  G.nikos.g.position.set(P.x, P.y, P.z);   // já no portão: a estreia mostra primeiro o que está perto
  progresso(ABERTURA_INTEIRA ? .46 : .78, 'Abrindo o portão…');
  await estrearAte(RAIO_PERTO);
  pertoOk = true; marcar('pronto');
  if (!direto) { abrirPerto(); await esperar(0); }          // quem já clicou entra agora
  if (TESTE) window.__nikos2cedo = { P, colisao, ESTREIA, carga: MARCAS };   // para medir o jogo enquanto a cidade ainda chega
  soltarModelos();
  const longe = agendar(() => montarLonge(G));
  await longe;
  await G.pessoasPnyx;
  montadaOk = true; marcar('montada'); abrirMontada();
  if (emPartes) {   // fim da parte 1; a parte 2 começa já, sem esperar o clique
    esperarEntrar('A cidade está de pé!', 'Ir para o menu').then(() => { abrirMenu(); marcar('menu'); });
    progresso(.02, 'Pintando casas e templos…');
  }
  agendar(() => prepararRaios());   // câmera: procura rápida de parede
  const gente = turmaPronta().then(() => agendar(() => animarPessoas()));   // troca o corpo das pessoas por esqueletos animados, dos mais perto para os mais longe
  await fimDaEstreia(.02, .5, 'Pintando casas e templos…');
  let juntas = null;
  if (emPartes) {   // Nikos só anda com as pessoas prontas, as peças juntadas e a placa de vídeo aquecida
    progresso(.5, 'Acordando os moradores…');
    await gente; await fimDaEstreia();
    progresso(.8, 'Arrumando as últimas pedras…');
    juntas = agendar(() => juntarPecas(scene)); await juntas;
    await aquecer();
  }
  tudoOk = true; marcar('tudo'); progresso(1); abrirTudo();
  if (!juntas) agendar(() => juntarPecas(scene));   // D-153: não entra na conta da abertura
  if (direto) await entradaDireta(visita, atalho056, G);
  if (direto) abrirPerto();
  if (!$('inicio').hidden && !rodando) mostrarCidade(TESTE);
  comecarQuadros();
  if (TESTE) expor();
}
// com o jogo rodando, quadro() faz a estreia; no menu, é aqui
async function fimDaEstreia(de = 0, ate = 0, texto) {
  const total = ESTREIA.esperando;
  while (ESTREIA.esperando > 0) { if (ate && ABERTURA_INTEIRA) progresso(de + (ate - de) * Math.max(0, 1 - ESTREIA.esperando / total), texto); if (!RITMO.jogando) estrear(20, Infinity, true); await esperar(rodando ? 60 : 4); }
}

// desenha em volta da casa e da Ágora atrás da tela de abertura: o que a placa de vídeo só prepararia no primeiro olhar já fica pronto
async function aquecer() {
  for (let i = 0; i <= JUNTAS.blocos.length; i += 6) { vigiarJuntas(); if (i % 60 === 0) await esperar(0); }
  const p = camera.position.clone(), q = camera.quaternion.clone();
  for (const [x, z] of [[P.x, P.z], [LOC.agora.x, LOC.agora.z]]) for (let g = 0; g < 8; g++) {
    const a = g * Math.PI / 4; camera.position.set(x, Hg(x, z) + 4, z); camera.lookAt(x + Math.sin(a), Hg(x, z) + 3.9, z + Math.cos(a));
    vigiarJuntas(camera); renderer.render(scene, camera); await esperar(0);
  }
  camera.position.copy(p); camera.quaternion.copy(q);
}

async function entradaDireta(visita, atalho056, G) {
  const edificio = visita && (await G.edificiosCeramico, inicioEdificioCeramico(visita));
  const pronto056 = atalho056 && await G.quarteirao056;
  const pronto024 = new URLSearchParams(location.search).get('inicio') === '024' && await G.quarteirao024;
  const prontaCarpintaria = new URLSearchParams(location.search).get('inicio') === 'carpintaria' && await G.carpintaria;
  const prontoCurtume = new URLSearchParams(location.search).get('inicio') === 'curtume' && await G.curtume;
  const prontoPatio = new URLSearchParams(location.search).get('inicio') === 'patio' && await G.patio;
  const prontaCantaria = new URLSearchParams(location.search).get('inicio') === 'cantaria' && await G.cantaria;
  const prontaEira = new URLSearchParams(location.search).get('inicio') === 'eira' && await G.eira;
  const prontoSitio = new URLSearchParams(location.search).get('inicio') === 'sitio' && await G.sitio;
  const inicioCampo = { vinhas: INICIO_VINHAS, azeite: INICIO_AZEITE }[new URLSearchParams(location.search).get('inicio')], prontasVinhas = inicioCampo && await G.vinhas;
  const prontasLongas = new URLSearchParams(location.search).get('inicio') === 'longas' && await G.longas;
  const prontaNecropole = new URLSearchParams(location.search).get('inicio') === 'necropole' && await G.necropole;
  const inicioNorte = { aldeia: INICIO_ALDEIA, campo: INICIO_CAMPO, curral: INICIO_CURRAL, porto: INICIO_PORTO }[new URLSearchParams(location.search).get('inicio')], prontoNorte = inicioNorte && await G[inicioNorte === INICIO_ALDEIA ? 'aldeia' : inicioNorte === INICIO_PORTO ? 'longas' : 'campo'];
  let lugar = prontoNorte ? inicioNorte : prontaNecropole ? INICIO_NECROPOLE : pronto024 ? INICIO_024 : prontaCarpintaria ? INICIO_CARPINTARIA : prontoCurtume ? INICIO_CURTUME : prontoPatio ? INICIO_PATIO : prontaCantaria ? INICIO_CANTARIA : prontaEira ? INICIO_EIRA : prontoSitio ? INICIO_SITIO : prontasVinhas ? inicioCampo : prontasLongas ? INICIO_LONGAS : null;
  if (edificio && colisao.canStand(edificio[0], edificio[1])) lugar = edificio;
  else if (pronto056 && colisao.canStand(INICIO_056[0], INICIO_056[1])) lugar = INICIO_056;
  else if (INICIO_PROMACHOS) lugar = [LOC.promachos.x - 6.5, LOC.promachos.z + 4, Math.atan2(6.5, -4)];
  if (prontasLongas && ['blocos','amostra','completo'].includes(new URLSearchParams(location.search).get('pireu')) && !location.search.includes('portao=1')) lugar = [-248,170,-.5];
  if (!lugar) return;
  fecharMenu();
  [P.x, P.z, P.face] = lugar;
  P.y = colisao.groundY(P.x, P.z);
  reiniciarCamera();
  fecharTelaInicial();
}

// gancho de teste (só com #teste no endereço)
function expor() {
  window.__nikos2 = {
    carga: MARCAS, ESTREIA, RITMO, modelosEsperando, juntas: JUNTAS, LEVE, soltarGente, POVO,
    porHora, PESSOAS, P, CAM, MIS, CASA, EXTERIOR, residencial: RESIDENCIAL_ESTADO, rios: RIOS, necropole: NECROPOLE, atenasViva: ACONTECE, ensino: CASA_ENSINO, som, cachorros: CACHORROS, q022: Q022_ESTADO, q056: Q056_ESTADO, q024: Q024_ESTADO, carpintaria: CARPINTARIA, curtume: CURTUME, patio: PATIO, cantaria: CANTARIA, eira: EIRA, sitio: SITIO, recepcao: RECEPCAO, padaria: PADARIA, agua: AGUA_CENA, escola: ESCOLA, vinhas: VINHAS, azeite: AZEITE, longas: LONGAS, porto: PORTO, aldeia: ALDEIA, campo: CAMPO, bairro: CASAS_ESTADO, visitas: VISITAS, visitasEstado: VISITAS_ESTADO, pecas: PECAS_0AD, CARTOES, CONVERSAS, abrirCartao, exportarDescobertas, etapa, teclas, levarPerto, livroAberto, interiorVisivel, colisao, Hg, camFree, interagir, limparEntrada, tempoAtivo,
    get renderer() { return renderer; }, get scene() { return scene; }, get camera() { return camera; },
    // simula n quadros de lógica com passo dt (independe do requestAnimationFrame, que trava com a aba oculta)
    simular(n, dt = 1 / 60) { let t = performance.now() / 1000; for (let i = 0; i < n; i++) { t += dt; atualizar(dt, t); } },
    desenhar(dt = 1 / 60) { vista(); enquadrarSessao(); atualizarRotulos(camera, ASSEMBLEIA.ativa || interiorVisivel()); atualizarCeu(dt, camera, interiorVisivel()); prepararVistaPnyx(camera); for (let i = 0; i < 6 && ESTREIA.esperando; i++) estrear(50, Infinity, true); aliviarGente(camera); vigiarJuntas(camera, true); renderer.render(scene, camera); },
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
