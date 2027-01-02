# Nikos 2.0 — arquitetura modular (Fases 3 e 5)

Entrada: `jogo.html` → `js/main.js`. Módulos ES nativos (sem build, sem npm), Three.js r128 e GLTFLoader como globais por CDN. Precisa de servidor HTTP (não abre por `file://`).

`index.html` (réplica completa do jogo) e `map-lab.html` (laboratório da Planta C) continuam como **referência funcional** até a migração terminar. Não editar os dois para mudar o protótipo.

## Módulos

| Arquivo | Responsabilidade | Depende de |
|---|---|---|
| `js/main.js` | inicialização em duas partes (`montarPerto`, `montarLonge`, D-149), loop (`atualizar` + desenho), as três entradas do menu (iniciar, continuar, explorar), atalhos, gancho `#teste` | todos abaixo |
| `js/config.js` | caminhos (`ASSETS`, `DATA_URL`), chave de salvamento, flags `#teste`/`?baixo`, velocidades de Nikos | — |
| `js/util.js` | matemática e `$` | — |
| `js/estado.js` | `P` (posição, direção, `locked`) | — |
| `js/motor/cena.js` | renderer, cena, câmera Three, luzes, redimensionar, `ajustarVista` (sobe a imagem com o quadro de texto aberto) | config |
| `js/motor/assets.js` | `carregarGLB`/`colocarGLB` com cache (falha não fica presa); `colocarPeca` (um nó do GLB), `criarKit`/`instanciarKit` (cópias instanciadas), `fundirMalhas` (vários vasos em poucas malhas; cores lisas numa malha só, com a cor por vértice) | config |
| `js/motor/tarefas.js` | montagem em fatias (D-149): `agendar`, `vez`, `trabalhar`; construção pesada nova pode ser `function*` com `yield` | — |
| `js/motor/estreia.js` | cada objeto novo só aparece depois de preparado na placa de vídeo, do mais perto ao mais longe (D-149) | estado |
| `js/motor/posicoes.js` | só recalcula a posição do que mudou e está à vista (D-153) | — |
| `js/motor/juntar.js` | desenha em blocos as peças paradas iguais; camada `OCULTA`, `vigiarJuntas` por quadro (D-153); miudezas muito longe não são desenhadas (D-154) | — |
| `js/mundo/planta.js` | carrega a Planta C; relevo `Hg`/`Hv`, rio, inclinação | util |
| `js/mundo/colisao.js` | colisores em grade, `canStand` (também bloqueia o fosso do Dípilo, `emFosso`), `tryMove`, `groundY`, pisos (`addPiso`), pontes, lista `OCLUSORES` da câmera | planta, config |
| `js/mundo/geometria.js` | `Batch` (muitas caixas numa malha), `tileMesh`, fitas (`ribbon`, `ribbonMesh`; `ribbonSecao` com seção de vários vértices, D-078) | — |
| `js/mundo/cidade.js` | terreno, rio/pontes, ruas, estruturas, muralha, quarteirões, árvores (igual ao map-lab) | planta, colisao, geometria |
| `js/mundo/muralha.js` | muralha da cidade em pedra, com ameias, torres e arcos (peças do 0 A.D., D-122); `?muralha=antiga` volta aos volumes simples | planta, colisao, assets, util |
| `js/mundo/casa-nikos.js` | Casa de Nikos no lote `house`, móveis, GLBs, avô, objetos da missão (`CASA`) |
| `js/mundo/casa-nikos-exterior.js` | exterior da Casa de Nikos (D-089): embasamento, reboco, janelas, porta e telhado que some com Nikos em casa (`EXTERIOR`, `atualizarCoberturaCasa`); só desenho, sem colisão | motor/assets |
| `js/mundo/familia.js` | família e trabalhadoras da casa (mãe, avó, filha, crianças, menino, moleira, cozinheira), teares, mó, roca | colisao, geometria, figura, npcs | planta, cidade, colisao, assets, figura |
| `js/mundo/rotulos.js` | nomes dos lugares, sem sobreposição (somem dentro do Partenon) | planta, cidade, colisao |
| `js/mundo/acropole.js` | oliveira sagrada cercada; interior do Partenon com a Atena Pártenos (GLB escaneado sob demanda), luz de lamparinas | planta, cidade, colisao, geometria, assets, cena, figura |
| `js/mundo/ceramico.js` | Cerâmico: oficina de cerâmica (torno, forno, vasos, mestre e menino), Dípilo como portão de pátio (`DIPILO`, medidas em `gates.dipylon.court`), casas do 0 A.D. nos lotes recortados (praça das Oficinas e frentes de rua; lotes em `kerameikos_lots` da Planta C v1.4; perto = casa, longe = bloco) | planta, colisao, geometria, assets, figura, npcs, estado |
| `js/mundo/ceramico-edificios.js` | Implantação D-087 dos três GLBs da D-086, medidas de circulação, pisos e cobertura dos interiores | assets, colisao, estado |
| `js/mundo/ceramico-gente.js` | Cerâmico: 3 oficinas do 0 A.D. fora do Dípilo (`OFICINAS`), 6 trabalhadores e 10 passantes que vão e voltam por trechos de estrada (`GENTE`) | planta, colisao, geometria, assets, figura, npcs, estado |
| `js/mundo/pecas-0ad.js` | 9 peças do 0 A.D. (santuários, armazéns, sítio, curral; D-072): `SITIOS`, `NATIVO`; colisão por posição, modelo perto e bloco simples longe | planta, colisao, geometria, assets, util |
| `js/mundo/via-panatenaica.js` | Via Panatenaica (D-078): textura procedural de cascalho 256 × 256, cor por vértice (faixa pisada, cascalho renovado, ombros que se fundem ao terreno) e malha própria `via-panatenaica`; só visual, montada por `buildRoads` | util, geometria |
| `js/motor/novos-modelos.js` | carrega e ajusta os modelos novos de `modelos/jogo/` (D-085): `colocarNovo` (objeto parado), `criarVivo` (esqueleto), `tocar` (animação) | assets |
| `js/mundo/vivos-novos.js` | animais e soldados com esqueleto: pasto, passeio curto, patrulha, parar com Nikos perto, corte por distância | colisao, novos-modelos |
| `js/mundo/novos-assets.js` | implantação dos modelos novos (`IMPLANTACAO` para testes) | planta, colisao, pecas-0ad, ceramico-gente, ceramico-povo, agora, pnyx, vivos-novos |
| `js/mundo/pnyx.js` | Pnyx I: muro de contenção (com a abertura do acesso oriental), bema, banco dos prítanes, pavimento (`PNYX`); o relevo trabalhado fica em `planta.js` (`PNYX_I`, `pnyxMasc`) | planta, colisao, geometria |
| `js/mundo/pnyx-povo.js` | Pnyx I: multidão instanciada com braços que levantam, 6 oradores que se revezam, 6 prítanes sentados, escriba (`POVO`, `falar`, `levantarMaos`) | pnyx, planta, colisao, figura, npcs |
| `js/mundo/teatro.js` | Teatro de Dioniso em 415 a.C.: arquibancada de madeira, orquestra, altar, skené, atores, aulo, coro, plateia, escada central (`TEATRO`, `atualizarTeatro`) | planta, colisao, geometria, figura, npcs, assets |
| `js/missao/teatro-atividades.js` · `teatro-textos.js` | cartões do teatro, a peça "As Troianas" (câmera parada, pergunta final) e o ator que conversa | teatro, camera, dialogo, agora-conversas |
| `js/missao/acropole-atividades.js` · `acropole-textos.js` | cartões da Acrópole (subida, Propileus, Erecteion, Prómacos) e a oração a Atena | planta, dialogo, descobertas |
| `js/missao/pnyx-assembleia.js` | motor da assembleia: UMA mecânica para três debates (vaga na multidão, oradores, voto por mãos, placar, resultado, saída) | pnyx-povo, camera, nikos, dialogo, missao, descobertas |
| `js/missao/pnyx-sicilia.js`, `pnyx-debates.js` | conteúdo dos debates: Sicília (histórico), trigo e ponte (simulações) | — |
| `js/missao/pnyx-atividades.js`, `pnyx-textos.js` | cartões da Pnyx (colina, bema, prítanes) e a ação "Assistir à assembleia" | pnyx, agora-lugares, agora-atividades |
| `js/mundo/agora.js` | Ágora: 4 estoas (0 A.D., instanciadas), Hefesteion, Tholos, Bouleutério, Heliaia, fonte, altares, Epônimos, Tiranicidas, marco, ostracismo; pessoas dos prédios por distância e pela tela (`AGORA`, `atualizarAgora`) | planta, cidade, colisao, geometria, assets, figura, npcs, cena, estado |
| `js/mundo/tolos.js` | Tólos segundo a prancha (D-096): parede redonda, porta a leste, colunas, mesas, estante, balança, cobertura cônica e entorno; `agora.js` senta os prítanes | planta, colisao, agora-obra |
| `js/mundo/tiranicidas.js` | Tiranicidas segundo a prancha (D-098): pedestal de calcário e o GLB de Harmódio e Aristogíton | planta, colisao, agora-obra, assets |
| `js/mundo/acropole-chao.js` | Chão do alto da Acrópole (D-112): rocha e caminhos de terra batida; só aparência | planta, partenon-aberto (pontos do caminho), util, config |
| `js/mundo/grande-altar.js` | Grande Altar de Atena (D-114): blocos, cinzas e guirlanda | agora-obra, util |
| `js/mundo/zeus-polieu.js` | Santuário de Zeus Polieu (D-118): muro, altar, casa de culto, cercado, boi e pessoas | agora-obra, colisao, flora-corredor, vivos-novos, npcs |
| `js/mundo/areopago-relevo.js` · `js/mundo/areopago.js` | Areópago (D-129): números do relevo, do patamar e da trilha (usados por `Hg`) · malha de rocha e trilha, degraus, rochas e plantas | util, musas-relevo · planta, cidade, acropole-chao, colisao, flora-corredor |
| `js/mundo/areopago-tribunal.js` | Areópago (D-145): bancos, pedras, altar, pessoas e o lugar das Veneráveis | planta, areopago-relevo, colisao, fogo, flora-corredor, figura, npcs |
| `js/mundo/musas-relevo.js` · `js/mundo/musas.js` | Colina das Musas (D-121): números do relevo e da trilha (usados por `Hg`) · malha de rocha e trilha, pedras e plantas | util · planta, cidade, acropole-chao, colisao, flora-corredor |
| `js/mundo/asclepio.js` · `js/missao/asclepio-atividades.js` | Santuário de Asclépio (D-120): muro em obra, templo, altar, fonte, abrigo, ex-votos e onze pessoas; cartão e três falas | agora-obra, fogo, erecteion, novos-assets, colisao, figura, npcs |
| `js/mundo/brauronion.js` | Santuário de Ártemis Braurônia (D-119): pórtico em U, oferendas, cavalo de Troia de bronze e pessoas | agora-obra, colisao, figura |
| `js/mundo/casa-arreforas.js` | Casa das arréforas (D-117): pórtico, sala do tear, pátio e as três pessoas | agora-obra, colisao, familia, npcs |
| `js/mundo/bronzes-acropole.js` | Três estátuas votivas de bronze (D-116) e suas bases | colisao, assets |
| `js/mundo/atena-nice.js` | Templo de Atena Nice (D-115): degraus, colunas, cela, friso em relevo e telhado | erecteion, colisao, assets |
| `js/mundo/fogo.js` | Fogo e fumaça de altar animados (D-114), reutilizáveis; só aparência | util |
| `js/mundo/zeus-agora.js` | Altar e estátua de Zeus Libertador (D-111): altar e pedestal de calcário e o GLB da estátua | planta, colisao, agora-obra, assets |
| `js/mundo/estoa-real-interior.js` | interior da Estoa Real (D-097): painéis de leis, colunas internas, paredes, lajes, bancos, escriba e leitores; montado por `agora-monumentos.js` depois do GLB | colisao, agora-obra, tolos |
| `js/mundo/estoa-zeus.js` | interior visitável da Estoa de Zeus (D-088): cópia do modelo sem o miolo, colunas jônicas internas tiradas do próprio modelo, paredes, madeiramento, bancos, pisos, colisões e câmera do salão (`ESTOA_ZEUS`) | planta, colisao, geometria, estado |
| `js/mundo/acropole-vida.js` | Acrópole (D-059): lamparinas do 1.0, estelas, votivas, Atena Hígia, memorial persa na muralha norte, canteiro do Erecteion, sacrifício no altar, visitantes (`VIDA_ACRO`, `lamparina`) | planta, colisao, geometria, assets, figura, npcs, acropole |
| `js/mundo/teatro-vida.js` | teatro (D-059): lamparinas, oferendas no altar, vendedores (`VIDA_TEATRO`) | colisao, geometria, npcs, acropole-vida, teatro |
| `js/mundo/teatro-santuario.js` | teatro (D-060): templo antigo de Dioniso na pegada `dionysus` da Planta C, Odeão de Péricles reduzido (`ODEAO`), pontos dos cartões `templo_dioniso`, `odeao` e `vendedores_teatro` (`SANTUARIO`) | cidade, colisao, geometria, teatro, teatro-vida |
| `js/mundo/agora-multidao.js` | Ágora (D-059): rodas de conversa, leitores dos Epônimos, jurados, fregueses e vendedores no chão (`MULTIDAO`); setores do mercado do D-060 (livros, perfumes, tecidos, barbearia, sapataria, fiscal, mapa da Sicília, adivinho; função `setores`); somem a mais de 55 u (`f.longe`) | colisao, geometria, assets, npcs, agora |
| `js/mundo/agora-marcos.js` | Ágora (D-060): quadros de Énoe, Amazonas e Troia e escudos no Pórtico Pintado, altar de Afrodite Urânia, horoi, estelas, Grande Dreno, plátanos (copas nos `OCLUSORES`) | planta, colisao, geometria, acropole-vida, agora-ornatos |
| `js/mundo/mercado.js` | 4 barracas do mercado (`MERCADO`: vendedor e ponto de parada) | planta, colisao, geometria |
| `js/mundo/hermas.js` | 20 hermas: nove em fila e onze dos dois lados da entrada noroeste (D-101); inteiras e quebradas | planta, colisao, geometria |
| `js/mundo/agora-casa.js` | parede com vãos, piso, degraus, telhado de duas águas e sala interior (D-101) | agora-obra, colisao |
| `js/mundo/casa-moeda.js` | oficina de cunhagem segundo a prancha (D-101) | agora-casa |
| `js/mundo/strategeion.js` | Strategeion com três salas segundo a prancha (D-101) | agora-casa |
| `js/mundo/pritaneu.js` | Pritaneu visitável, reconstituição hipotética (D-101) | agora-casa, assets |
| `js/personagens/figura.js` | figura humana procedural do Nikos original + animação; lista `FIGURAS` (todas, menos Nikos) | — |
| `js/personagens/animado.js` | troca o corpo de Nikos e dos NPCs elegíveis por esqueleto animado (Quaternius, `pessoas/UAL1_leve.glb`), seleciona clipes por velocidade e aplica poses; sem o GLB, ficam procedurais | motor/assets, motor/cena, figura |
| `js/personagens/gente-leve.js` | longe da câmera, cada pessoa vira uma peça só, sem os ossos dos dedos; fora da tela, não é desenhada; tira dos clipes as trilhas paradas (D-156); `?gente=antiga` desliga | figura |
| `js/personagens/gestos.js` | gesto de vez em quando com um movimento do UAL1 (uma vez só): vendedora de figos (`hermes.js`) e artesão do 056 (`gente-056.js`) | animado |
| `js/personagens/nikos-corpo.js` | corpo, roupa e cabeça de Nikos feitos no Blender, presos ao esqueleto do `animado.js` (D-130); `?nikos=antigo` ou falha na carga mantém o boneco anterior | motor/assets |
| `js/personagens/pessoas-novas.js` | veste as pessoas e Nikos com os corpos do MakeHuman e a roupa grega, uma peça só por pessoa (D-186); `f.quem`, `f.semCabelo`; `?pessoas=antigas` volta aos anteriores | config, motor/assets, figura |
| `js/personagens/npcs.js` | pessoas paradas (criarNpc, registrarNpc), colisor, escondidas a mais de 90 u, `f.tarefa(t)`; `permitirCorte` (corpo animado cortado fora da tela) | estado, colisao, figura |
| `js/jogador/entrada.js` | teclado: teclas seguradas, atalhos de uma pressão, limpar ao perder foco; também lê o botão de movimento do celular (`joy`, somado em `eixos()`) | — |
| `js/ui/joystick.js` | botão de movimento do celular (`#joy`, só em tela de toque): cima anda, lados viram, bem na borda corre; some quando Nikos está travado, em conversa, no livro ou na tela inicial | entrada |
| `js/jogador/camera.js` | câmera 3ª/1ª pessoa (D-014 a D-018), mouse opcional, modo conversa (`focar`), câmera parada (`fixar`) | estado, planta, colisao, entrada |
| `js/jogador/raio.js` | busca rápida de parede entre a câmera e Nikos (D-149) | colisao |
| `js/jogador/nikos.js` | figura de Nikos, movimento pelo teclado, silhueta compatível com o corpo animado | estado, colisao, figura, entrada, camera |
| `js/sistemas/interacao.js` | ponto de interação ao alcance → Enter/Espaço ou botão na tela; prioridade por fonte (missão 2, conversas 1, cartões 0) e linha de visada opcional | estado, colisao, hud |
| `js/sistemas/descobertas.js` | cartões lidos, conversas ouvidas, perguntas respondidas (gravados no salvamento da missão) | — |
| `js/sistemas/marcadores.js` | anéis no chão dos cartões (uma malha instanciada) e selos sobre quem conversa | estado, colisao, descobertas |
| `js/ui/dialogo.js` | quadro de diálogo, sequência de falas, perguntas, pôr em ordem, minijogo de tempo, avisos | entrada |
| `js/ui/voz.js` | vozes: leitura em voz alta dos quadros (speechSynthesis do navegador), botão e tecla O, corta a leitura anterior | util |
| `js/ui/livro.js` | painel do Livro dos Deuses (B / 📖) | — |
| `js/ui/hud.js` | painel da missão (com a distância até o destino), botão de ação, ajuda, FPS | — |
| `js/ui/minimapa.js` | minimapa e mapa grande (M) | planta, cidade, estado |
| `js/ui/onde.js` | aviso de lugar no alto da tela (D-097): prédio, via ou região | planta, agora, estado |
| `js/ui/abertura.js` | abertura em duas partes (D-157): introdução (`HISTORIA`), mapa (`LUGARES`) e verdadeiro ou falso (`FRASES`); botões "Ir para o menu" e "Entrar em Atenas"; `?abertura=rapida` desliga | minimapa |
| `js/ui/menu.js` | menu imediato sobre foto; as duas câmeras da abertura passam atrás dele quando a cidade fica pronta (D-149; paradas no `#teste`), menu principal, telas "em breve", configurações (`nikos2-config-v1`), créditos e Esc para voltar ao menu (D-132). Contrato: `#inicio` visível = jogo parado | camera, ceu, rotulos, voz, dialogo, livro, acropole, config |
| `js/missao/missao.js` | motor de etapas, luz dourada e seta, salvamento, `prender`/`soltar`, "Mostrar o caminho" | estado, colisao, camera, dialogo, hud, interacao |
| `js/missao/deuses.js` | os 15 deuses do livro e a página de recompensa | dialogo, livro, missao |
| `js/missao/hestia.js` | Héstia (casa) | casa-nikos, nikos, dialogo, missao, deuses |
| `js/missao/atena.js` | Atena (oliveira sagrada, Partenon, olival) | acropole, npcs, camera, dialogo, missao, deuses |
| `js/missao/partenon-visita.js` | visita livre ao interior do Partenon fora da missão (D-073): ponto "Visitar o Partenon", espera da estátua, guarda, saída por botão/Esc | acropole, camera, dialogo, missao, interacao |
| `js/mundo/residencial.js` | quarteirões-piloto 019, 065 e 067 (D-074): casas e implantações GLB de `modelos/residencial/`, colisões de `data/residencial/`, telhado que some por dentro, `?inicio=` | planta, colisao, cidade, assets, estado |
| `js/mundo/quarteirao-experimental.js` | quarteirão experimental block_022 (D-076, ligado por padrão; `?quarteirao=antigo` desliga): 7 casas de `modelos/residencial/casas-q022/`, muros e objetos dos pátios, troca segura do bloco antigo, colisores e oclusores, malhas juntadas por material | planta, colisao, geometria, vegetacao, assets |
| `js/missao/hermes.js` | Hermes (hermas, recados, compras) | mercado, npcs, dialogo, missao, deuses |
| `js/missao/agora-lugares.js` | cartões dos lugares da ágora (Enter, quadro de diálogo, telas) e cenas do Conselho e da Tólos | planta, agora, mercado, nikos, dialogo, interacao, descobertas, marcadores, missao |
| `js/missao/agora-conversas.js` | pessoas que conversam e perguntas de moradores na ágora (posições na Planta C) | agora, geometria, npcs, nikos, dialogo, interacao, descobertas, marcadores, missao |
| `js/missao/agora-textos.js` | textos do original (PLACES, TALKS, QUESTS, cenas), sem alteração | — |
| `js/missao/oficina.js` | atividade "Fazer um vaso com o mestre" (5 passos), fora do capítulo | ceramico, dialogo, missao, interacao |
| `js/missao/capitulo1.js` | junta as três missões, fim do capítulo, passeio livre, nomes das etapas | hestia, atena, hermes, livro, missao |
| `css/jogo.css` | estilo (cores e fontes do Nikos original) | — |
| `tests/fumaca.js` | teste que joga o capítulo 1 inteiro e confere o quarteirão 022 nos dois modos (286 verificações em 20/12/2026) | gancho `__nikos2` |
| `js/missao/academia-atividades.js` | Cartão «A palestra da Academia» do Nikos 1.0, com a ressalva (P) sobre a forma do prédio. | academia, academia-sagrado, agora-textos |
| `js/missao/agora-misterio-textos.js` | Textos do "Mistério das hermas" copiados sem alteração do Nikos 1.0 (index.html, hermMystery, linhas 3927–3946). | — |
| `js/missao/agora-povo.js` | Pessoas fixas da Ágora que o Nikos 1.0 tinha e a modular ainda não (Fase 7.2, lote 2): vendedores de azeite e de vinho, o cambista e seu. | agora, agora-conversas, agora-textos, assets, colisao, descobertas, dialogo, geometria, interacao, marcadores, missao, nikos, npcs, util |
| `js/missao/barracas-textos.js` | Falas dos vendedores das dez barracas (D-100). Textos novos, escritos para o Nikos 2.0, no mesmo formato das outras conversas. | — |
| `js/missao/ceramico-atividades.js` | Cartões e atividades do Cerâmico do Nikos 1.0 (Fase 8.1): a casa (planta, tear, crianças, pátio, cozinha, despensa, fuso, pano), a oficina. | agora-atividades, agora-textos, casa-detalhes, casa-nikos, ceramico, ceramico-povo, ceramico-textos, colisao, descobertas, dialogo, missao, nikos, util |
| `js/missao/ceramico-textos.js` | Cartões do Cerâmico copiados sem alteração do Nikos 1.0 (index.html, PLACES/addPlace dos ids abaixo). Gerado por script; não editar o conteúdo sem conferir o original. | — |
| `js/mundo/academia-atletas.js` | Academia, lote «atletas» (D-070): dois lutadores na palestra e um discóbolo. Pessoas sem colisão (a palestra continua livre para andar). | academia, agora-conversas, colisao, figura, npcs |
| `js/mundo/academia-sagrado.js` | Academia, lote «sagrado» (D-070): o marco de delimitação (horos), um ponto de água e três altares. Tudo em escala discreta. | academia, colisao, geometria, planta |
| `js/mundo/academia.js` | Academia (D-062): o ginásio do 0 A.D. que o Nikos 1.0 já usava (0ad/gymnasium.glb, só leitura), na pegada `academy` da Planta C. | assets, cidade, colisao, geometria, planta |
| `js/mundo/acropole-montanha.js` | Montanha da Acrópole modelada no Blender (docs/modelagem/acropole-montanha.py → modelos/acropole/montanha-<lado>.glb). | assets, config, flora-corredor, planta, teatro |
| `js/mundo/acropole-ornatos.js` | Ornamentos pintados da Acrópole (Fase 6.3B): texturas de canvas portadas do Nikos 1.0 (index.html, "RODADA 3": relief, horse. | — |
| `js/mundo/acropole-propileu.js` | Propileus reconstruídos (D-103). Modelo e medidas: docs/modelagem/propileu.py (mudou lá, mude aqui). | assets, colisao |
| `js/mundo/agora-extras.js` | Último lote da Ágora (Fase 7.4, auditoria de paridade com o Nikos 1.0): o que o original tinha e ainda faltava, sem depender de outra região. | agora, agora-conversas, assets, colisao, config, estado, estoa-zeus, geometria, npcs, planta |
| `js/mundo/agora-passantes.js` | Pessoas andando pela Ágora (walkers do Nikos 1.0): 22 cidadãos e mulheres, escravizados que seguem seus senhores, 6 clientes do mercado. | agora, agora-conversas, agora-extras, agora-povo, cena, colisao, estado, figura, npcs |
| `js/mundo/agora-predios.js` | Prédios e objetos da Ágora que o Nikos 1.0 tinha e a Ágora modular ainda não (Fase 7.1, lote 1B). Só o que existia no original, em volumes simples. | assets, casa-moeda, cidade, colisao, geometria, mercado, planta, pritaneu, strategeion |
| `js/mundo/altar-doze.js` | Altar dos Doze Deuses, segundo docs/referencia/"Prancha arquitetônica do Altar dos Doze Deuses.png" (D-095). | agora-obra, assets, colisao, planta |
| `js/mundo/barracas-prancha.js` | Barracas do mercado pela prancha "Ágora de Atenas: Dez Barracas Comerciais" (docs/referencia). Dez barracas (D-099). | agora-conversas, assets, barracas-textos, colisao, descobertas, geometria, interacao, marcadores, mercado, npcs |
| `js/mundo/bouleuterio-exterior.js` | Peças inclinadas no plano XY ou ZY, sem girar o referencial do edifício. | assets, colisao, geometria |
| `js/mundo/bouleuterio-interior.js` | Sala de arquivos (prancha "Arquivos Públicos no Bouleutérion Ateniense", D-101): canto sudoeste da sala do Conselho. | assets, colisao, geometria |
| `js/mundo/casa-detalhes.js` | Casa de Nikos: o que o Nikos 1.0 tinha e a casa modular ainda não (Fase 8.1, Cerâmico): cesto de azeitonas e azeitonas na mesa, cortes no pão. | assets, ceramica-pintada, colisao, figura |
| `js/mundo/casas-textura.js` | Acabamento das casas residenciais (pedido do professor, 09/12/2026): reboco manchado, pedra, telha e madeira desenhados em canvas. | assets |
| `js/mundo/ceramica-pintada.js` | Pintura de figuras vermelhas do Nikos 1.0, usada nas hídrias carregadas. | — |
| `js/mundo/estoa-pintada.js` | As pinturas e os escudos da D-060 continuam sendo gerados no jogo. | assets |
| `js/mundo/estoa-sul.js` | Estoa Sul I, visitável (D-095). Não há prancha do professor para ela: a forma segue o que a escavação da Ágora indica para a. | agora-obra, assets, colisao, planta |
| `js/mundo/fachadas-056.js` | Trechos curtos nas frestas. Os extremos entram ligeiramente nas paredes existentes. | assets, casas-textura, planta |
| `js/mundo/fonte-sudeste.js` | Fonte pública (Fonte Sudeste), segundo docs/referencia/"Prancha da Fonte Sudeste de Atenas.png" (D-095). | agora-obra, assets, colisao, planta |
| `js/mundo/gente-056.js` | Vida cotidiana do quarteirão experimental 056 (URB-02FG): seis pessoas com as figuras e animações que o jogo já tem. | agora-conversas, colisao, estado, figura, npcs |
| `js/mundo/heliaia.js` | Heliaia (tribunal do povo), segundo docs/referencia/"Helieia_ Tribunal Ateniense Reconstruído.png" (D-095). | agora-obra, assets, colisao, planta |
| `js/mundo/herois-eponimos.js` | Monumento dos Heróis Epônimos, segundo docs/referencia/"Infográfico do Monumento dos Heróis Epônimos.png" (D-095). | agora-obra, assets, colisao, planta |
| `js/mundo/partenon-exterior.js` | Lado de fora do Partenon (D-105): colunas dóricas caneladas, friso de tríglifos e métopas. | assets, colisao, config, geometria, planta |
| `js/mundo/pnyx-assembleia-3d.js` | D-139. Corpos e cabeças em lote estático, voto instanciado com cotovelo articulado. D-209: kit em `modelos/pnyx-pessoas/assembleia-v3/`. | — |
| `js/mundo/pnyx-viva.js` | D-210. A multidão animada: lê `modelos/pnyx-pessoas/viva/viva.bin.gz` (poses gravadas por `gerar-viva.js`), sorteia o que cada um faz e entrega a mesma interface do montador parado. A escolha entre os dois é `montarMultidao` em `pnyx-povo.js`. | — |
| `js/mundo/pnyx-pedra.js` | Pnyx I, D-140. Cantaria local em unidades do jogo. As fiadas são uma hipótese visual. | assets, colisao, flora-corredor, geometria, mercado, planta, util |
| `js/mundo/quarteirao-056.js` | O centro é o do envelope real. A frente dos GLBs V2 aponta para +Z local. | assets, casas-textura, colisao, config, fachadas-056, gente-056, planta, usos-056 |
| `js/mundo/casas-bairro.js` | casas dos demais quarteirões (D-151), geradas dentro do contorno da Planta C; `?casas=antigas` desliga | planta, colisao, assets, casas-visita |
| `js/mundo/casas-visita.js`, `js/mundo/casas-mobilia.js` | lugares abertos à visita (tabela `VISITAS`) e móveis (tabela `LUGARES`); textos em `js/missao/casas-visita-textos.js` | planta, colisao, assets, residencial |
| `js/mundo/santuarios.js` | nove santuários e fontes (D-152) e o trecho do Ilisso; textos em `js/missao/santuarios-textos.js` | planta, colisao, assets, agora-obra, areopago |
| `js/mundo/povo-bairros.js` | gente dos bairros (D-190): cenas nas portas, passantes, hoplitas em dupla, grupos nas estoas, pintores de vaso, banquete e atenienses conhecidos; textos em `js/missao/povo-textos.js`; `?povo=nao` desliga | casas-bairro, agora-passantes, agora-conversas, colisao, planta, agora-lugares |
| `js/mundo/gente-casas.js` | moradores das casas abertas (tabela `LISTA`) | casas-visita, figura, npcs |
| `js/mundo/quarteirao-024.js`, `js/mundo/gente-024.js` | quarteirão "Vida de bairro" e suas nove pessoas (D-150) | planta, colisao, assets, tarefas |
| `js/mundo/carpintaria.js` | carpintaria da praça das Oficinas e suas três pessoas (D-158); `?carpintaria=antiga` desliga; `?inicio=carpintaria` começa na porta | planta, colisao, assets, figura, ceu |
| `js/mundo/curtume.js` | curtume na beira do Ilisso e suas três pessoas (D-159); `?curtume=nao` desliga; `?inicio=curtume` começa na porta | oficina, colisao, assets, npcs |
| `js/mundo/patio-cargas.js` | pátio de cargas ao lado da estalagem, três pessoas e o burro que anda (D-160); `?patio=nao` desliga; `?inicio=patio` começa na entrada | oficina, planta, colisao, assets, npcs |
| `js/mundo/cantaria.js` | cantaria fora do portão leste, com dois canteiros (D-161); `?cantaria=nao` desliga; `?inicio=cantaria` começa na estrada | oficina, colisao, assets, npcs |
| `js/mundo/necropole.js` | necrópole e Demósion Sema: túmulos, lápides, beira da via, plantas, família e passantes (D-171); `?necropole=nao` desliga; `?inicio=necropole` começa ali | oficina, flora-corredor, colisao, assets, npcs |
| `js/mundo/eira.js` | eira e depósito no campo de trigo, com três lavradores (D-162); `?eira=nao` desliga; `?inicio=eira` começa na frente | oficina, colisao, assets, npcs |
| `js/mundo/sitio.js` | sítio de família na parcela `fazenda`: casa visitável, horta, campo, três pessoas com conversa e a carroça que vai até perto do portão norte (D-163); falas em `js/missao/sitio-textos.js`; `?sitio=nao` desliga; `?inicio=sitio` começa na frente | oficina, patio-cargas (burro), colisao, assets, npcs, interacao, marcadores, agora-conversas |
| `js/personagens/atividades.js` | biblioteca de animações Atenas Viva (D-206): carga sob demanda, instante do movimento, objetos nas mãos, passo de quem segue um caminho; `?atividades=antigas` desliga as cenas |
| `js/mundo/recepcao.js` | carregador do portão norte que guarda os sacos da carroça do sítio (D-206) |
| `js/mundo/agua-cena.js` | moradora que busca água na Fonte Sudeste; bica de fora e banco à porta (D-206) |
| `js/mundo/padaria-cena.js` | padeiro e freguesa: amassar, forno, balcão, entrega (D-206) |
| `js/mundo/escola-cena.js` | aula de tabuleta e lira na casa abastada (D-206) |
| `js/mundo/vinhas-e-olival.js` | vinhas com lagar na parcela `vinhedo` e casa do azeite ao lado do olival: nove pessoas, seis conversas, pisa, colheita e esmagador em movimento, câmera que se aproxima sob os telhados (D-164); falas em `js/missao/vinhas-e-olival-textos.js`; `?vinhas=nao` desliga; `?inicio=vinhas` e `?inicio=azeite` | oficina, colisao, assets, npcs, interacao, marcadores, descobertas, agora-conversas |
| `js/mundo/muralhas-longas.js` | Muralhas Longas, portão de madeira, estrada `pireu`, mar, obra de conserto, burro que vai e volta e três conversas (D-165); traçado e costa em `long_walls`, na Planta C v1.9; falas em `js/missao/muralhas-longas-textos.js`; `?longas=nao` desliga; `?inicio=longas` | oficina, patio-cargas, flora-corredor, planta, colisao, assets, interacao, marcadores, descobertas, agora-conversas |
| `js/mundo/rios.js` | água do Erídano e do Ilisso, encaixe das pontes, pedras e plantas das margens (D-166); a calha fina fica em `buildTerrain` (`cidade.js`); `?rio=nao` volta ao antigo | planta, colisao, assets |
| `js/mundo/cachorro.js` | os dois cães com esqueleto, Ágora e Cerâmico (D-168) | colisao, novos-modelos |
| `js/mundo/oficina.js` | apoio das oficinas do Lote 01: posição girada, barreiras, câmera, rotas e fases do dia | planta, colisao, figura, ceu |
| `js/mundo/tochas.js` | Tochas do Nikos 1.0, trazidas para o 2.0 (pedido do professor, 16/12/2026). Ligadas por padrão; ?tochas=antigo desliga. | agora, casa-nikos, ceramico, colisao, planta, quarteirao-056, quarteirao-experimental, residencial, util |
| `js/mundo/usos-056.js` | ver o comentário no início do arquivo. | assets, ceramico |
| `js/ui/bolsa.js` | Bolsa de óbolos (purse do original) e relógio de água (clock do original): elementos criados aqui, sem mexer no jogo.html. | descobertas |

Sem dependência circular. Regra: `mundo/` não importa `jogador/`, `ui/` nem `missao/`; `missao/` é a única camada que junta tudo.

## Onde mexer

| Quero mudar… | Arquivo |
|---|---|
| velocidade, giro, raio de Nikos | `config.js` (`MOV`) |
| comportamento da câmera | `jogador/camera.js` (constantes no topo) |
| teclas | `jogador/entrada.js` (andar) e `main.js` → `atalhos()`; Esc do menu em `ui/menu.js` → `teclado()` |
| abertura, menu, configurações | `ui/menu.js` (câmeras em `PLANOS` e `planoMenu`); estilo no fim de `css/jogo.css` ("abertura e menu principal") |
| algo da cidade (cor, altura, muralha, passagem do rio sob a muralha) | `mundo/cidade.js`; o desenho do mapa está no JSON `data/planta-c-v1.8.json` (o map-lab usa a v1.2) |
| pessoas da casa (posição, roupa, tarefa) | `mundo/familia.js` |
| oficina de cerâmica, Dípilo, casas do Cerâmico | `mundo/ceramico.js` (`POS`, `FACHADAS`, `construirDipilo`; medidas do pátio no JSON, `gates.dipylon.court`); atividade do vaso em `missao/oficina.js` |
| fachada, porta, janelas ou telhado da Casa de Nikos | `mundo/casa-nikos-exterior.js` (`TL` = medidas do telhado, `JANELAS`) |
| móveis ou planta da casa | `mundo/casa-nikos.js` (coordenadas locais; colisores com `addOBB`/`addCirc`) |
| textos ou etapas de uma missão | `missao/hestia.js`, `missao/atena.js`, `missao/hermes.js`; fim do capítulo em `missao/capitulo1.js` |
| onde fica uma pessoa da missão | no topo de `etapasAtena`/`etapasHermes` (coordenadas a partir dos lugares da Planta C) |
| deuses do livro | `missao/deuses.js` |
| interior do Partenon, oliveira sagrada | `mundo/acropole.js` |
| barracas do mercado | `mundo/mercado.js` |
| prédios e monumentos da ágora (posição vem da Planta C; medidas e peças em `agora.js`), estoas, pessoas dos prédios, distância em que aparecem (`PERTO_PESSOAS`) | `mundo/agora.js` (e `MONTADAS_FORA` em `mundo/cidade.js` para um lote novo) |
| cartão de um lugar ou conversa/pergunta da ágora | texto em `missao/agora-textos.js` (copiado do original); ponto em `missao/agora-lugares.js` (`pontos()`); posição da pessoa em `missao/agora-conversas.js` (`ONDE`) |
| casas e quarteirões residenciais 019, 065, 067 (posição, giro, cota, colisão, telhado, ponto de partida `?inicio=`) | dados em `data/residencial/*.json` (refeitos por `modelos/residencial/gerar-*.py`); código em `mundo/residencial.js`; blocos simples voltam com `?semresidencial` |
| quarteirão experimental 022 (casas, giros, muros, pátios, colisão; ligar/desligar) | tabelas `CASAS`, `MUROS`, `PATIOS` no topo de `mundo/quarteirao-experimental.js`; casas geradas por `modelos/residencial/fonte/gerar_q022.py`; padrão em `config.js` (`Q022_PADRAO`); `?quarteirao=novo` / `?quarteirao=antigo` |
| nova missão | novo arquivo em `missao/` no formato de `atena.js`, somado à lista de `capitulo1.js` (ou de um novo capítulo) |
| visual dos quadros | `css/jogo.css` |
| perfis de voz (tom e velocidade por falante) | `ui/voz.js` (`PERFIL`, `tipoDe`) |

Formato de etapa: `{m, titulo, desc(), alvo() → [x,z], pontos() → [{id,x,z,r,texto,f}], entrar()}`.

## Executar e testar

```powershell
python -m http.server 8765   # na raiz do repositório
```
Abrir `http://127.0.0.1:8765/jogos/nikos-2/jogo.html` (com `#teste` para o gancho `window.__nikos2`).

Teste automático, no console da página aberta com `#teste`:
```js
const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo
```
Usa `__nikos2.simular(n)` (lógica quadro a quadro), então funciona mesmo com a aba oculta. Custo de desenho: `__nikos2.renderer.render(...)` repetido com `gl.finish()` (ver TESTES.md).

## Migração

Migrado: **Ágora (Fase 6.1)**, **Cerâmico (Fase 6.2)**, estrutura, cena e luz, loop, Planta C (mundo inteiro do map-lab), colisões, Nikos, teclado, câmera automática, mouse opcional, rótulos, minimapa, Casa de Nikos, avô, interação, diálogos, perguntas, minijogo do fogo, motor de missão, salvamento, **capítulo 1 inteiro** (Héstia, Atena com o interior do Partenon e o olival, Hermes com hermas e mercado, desafio final), Livro dos Deuses, "Mostrar o caminho".

Migrado também: **cartões e conversas da Ágora (Fase 6.3, D-040; inventário em `INVENTARIO-AGORA.md`)**.

Falta migrar (do `index.html`): demais regiões, cartões e conversas dos outros lugares (Cerâmico, Acrópole...), atividades e minijogos da ágora, roteiro guiado, exploração livre, minijogos (cerâmica, remo, assembleia, julgamento, teatro, Olímpia); dia/noite; qualidade gráfica; demais controles de toque (o botão de movimento já foi migrado).

## Atenas Viva (D-207)
| arquivo | o que faz |
|---|---|
| `js/mundo/acontecimentos.js` | controlador do GPT: ordem, dependências, pausa e limite de cada passo (sem Three) |
| `js/mundo/acontecimentos-cidade.js` | liga cada um dos 12 acontecimentos às cenas; `FAZ` diz quem faz e o que conta como feito |
| `js/personagens/carga.js` | alguém que já existe busca um saco, leva e deposita |
| `js/personagens/variantes.js` | 12 receitas de habitante e acessórios presos ao osso |
| `js/mundo/casa-de-ensino.js` | casa de ensino; lugar em `LUGAR` |
| `js/mundo/som-atenas-viva.js`, `som-cidade.js` | módulo de som do GPT e a lista (vazia até haver arquivos) |

Figura emprestada a um acontecimento leva `f.ocupado = true`: a cena de origem não a move nem a anima.
