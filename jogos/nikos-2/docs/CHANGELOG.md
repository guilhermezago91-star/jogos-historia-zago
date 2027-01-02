# Nikos 2.0 — histórico de mudanças

## 2.0-fase2 — 29/11/2026 (branch `nikos-2-development`, base `e50a94a`)

- `jogos/nikos-2/index.html`: cópia idêntica de `jogos/nikos/index.html` (commit "copia identica").
- Isolamento (commit "isola chaves de armazenamento…"):
  - `localStorage`: `atenas-nikos-progresso-v1` → `atenas-nikos2-progresso-v1`; `atenas-nikos-missao-v1` → `atenas-nikos2-missao-v1`; `atenas-qualidade` → `atenas-nikos2-qualidade`; `nikosVoz` → `nikos2Voz`.
  - Assets: `var NIKOS2_ASSETS="../nikos/"`; `glb()` e o fallback de `assetURL()` usam essa raiz; as duas imagens de mapa apontam para `../nikos/imagens/`.
  - `<title>` com "Nikos 2.0 (experimental)"; `<meta name="robots" content="noindex">`.
- Documentação: `README.md`, `CLAUDE.md`, `AGENTS.md` e `docs/` (auditoria, roadmap, bugs, changelog, decisões, testes, assets), incluindo os testes de referência (`docs/TESTES.md`).

### Não mudou
Lógica do jogo, visual, textos, Three.js (r128 por CDN), modelos, licenças, `jogos/nikos/` e qualquer outro jogo do repositório.

### Publicação
Publicada em 29/11/2026 com autorização do professor: branch `nikos-2-development` enviada e `main` avançado de `e50a94a` para `476aa33` (só arquivos de `jogos/nikos-2/`). Endereço: https://profzago.com.br/jogos/nikos-2/ (responde 200; jogo não aberto no Pages). Ver D-010 em [DECISOES.md](DECISOES.md).

## 2.0-mapa-base — 30/11/2026 (branch `nikos-2-map-lab`, a partir de `nikos-2-development`)

- Novo: `jogos/nikos-2/map-lab.html` (laboratório 3D, Three.js r128) e `jogos/nikos-2/data/planta-c-v1.2.json`.
- Terreno 600×500 com 7 colinas, rampa oeste da Acrópole (3 segmentos), Erídano com canal e 4 pontes, 24 ruas, muralha fechada com 5 vãos (saída sudoeste bloqueada), 27 volumes simples (28 pegadas), 108 quarteirões como envelopes, olivais/bosques/vinhas/trigais/fazenda/necrópole/Demosion Sema, marcadores de destino, rótulos, minimapa com norte correto, vista aérea de depuração, cronômetro de chegadas.
- Ajustes ao mapa: ver D-012 e `lab_revisions` no JSON.
- Não mudou: `index.html` do Nikos 2.0, `jogos/nikos/`, outros jogos, assets. Nada publicado.

- 30/11/2026 (branch `nikos-2-map-lab`): câmera de 3ª pessoa do `map-lab.html` não atravessa mais prédios, muralhas, pontes nem terreno; ajuste automático em lugares apertados; silhueta do Nikos; transição suave 1ª↔3ª; rotação suavizada; teclas Q/E. Ver D-014.

- 30/11/2026 (branch `nikos-2-map-lab`): correções da auditoria (D-015): câmera sem giro involuntário e com busca mais leve, colisores nos parapeitos das pontes, limpeza de teclas/mouse ao perder o foco, teclas de alternância sem repetição, rótulos sem sobreposição.

- 30/11/2026 (pacote experimental baseado em `ab311d0`): câmera de terceira pessoa acompanha a direção de Nikos, com arrasto opcional para observação e retorno suave ao seguir pelo teclado. Ver D-016.

- 30/11/2026 (branch `nikos-2-map-lab`): rodada final de câmera/movimentação só com teclado (D-017): desvio em quinas, antecipação do corte da câmera, Tab recentra, 1ª pessoa com os mesmos controles.

- 30/11/2026 (branch `nikos-2-map-lab`): D-018 — câmera sem saltos grandes (leque macio, antecipação, aproximação limitada), desvio de quina sem atravessar o colisor, V/Tab encerram o arrasto.

## 2.0-fase3 — 30/11/2026 (branch `nikos-2-modular`, a partir de `nikos-2-map-lab`)

- Novo protótipo modular: `jogo.html`, `css/jogo.css`, 22 módulos em `js/` (ver [ARQUITETURA.md](ARQUITETURA.md)) e `tests/fumaca.js`.
- Jogável: tela inicial → Nikos no portão de casa → falar com o avô → recolher lenha, água e panela → acender o fogo → história → 3 perguntas → página do livro (Héstia) → exploração livre da Planta C.
- Câmera e movimento do map-lab (D-014 a D-018) preservados; casa e textos do `index.html` (D-020, D-024).
- Decisões D-019 a D-024; testes na seção "Fase 3" de TESTES.md; NIK-013 e NIK-014 em BUGS.md.
- Não mudou: `index.html`, `map-lab.html`, `data/planta-c-v1.2.json`, `jogos/nikos/`, assets. Nada publicado.

## 2.0-fase5 — 30/11/2026 (branch `nikos-2-modular`)

- Capítulo 1 completo no protótipo `jogo.html`: Héstia → Atena (sacerdotisa na oliveira sagrada, sinais da deusa dentro do Partenon, colheita e azeite no olival) → Hermes (contador nas hermas, três recados, pagamento, compras com troco) → de volta ao avô (desafio do capítulo) → passeio livre.
- Livro dos Deuses: painel com os 15 deuses, página de cada deus descoberto com pergunta para relembrar (📖 ou B).
- Novos módulos: `missao/atena.js`, `missao/hermes.js`, `missao/capitulo1.js`, `missao/deuses.js`, `mundo/acropole.js`, `mundo/mercado.js`, `mundo/hermas.js`, `personagens/npcs.js`, `ui/livro.js`.
- "Mostrar o caminho" (C); Enter não responde mais perguntas; nomes dos lugares escondidos dentro do Partenon.
- Decisões D-025 a D-028; teste `tests/fumaca.js` com 68 verificações (TESTES.md, seção "Fase 5").
- Não mudou: `index.html`, `map-lab.html`, `data/planta-c-v1.2.json`, `jogos/nikos/`, arquivos de assets. Nada publicado.

## 2.0-modular — correções após a avaliação do capítulo 1 (30/11/2026, branch `nikos-2-modular`)

- NIK-013: bacia do pátio não prende mais Nikos de frente (`js/mundo/colisao.js`).
- NIK-014 e NIK-016: imagem sobe com o quadro de texto aberto (`js/motor/cena.js`, `js/main.js`); ajuda do rodapé some com o quadro aberto (`css/jogo.css`).
- NIK-017: painel mostra a distância até o destino e lembra da tecla C quando longe (`js/ui/hud.js`, `js/missao/missao.js`, `jogo.html`).
- `tests/fumaca.js`: de 68 para 73 verificações (bacia, parede reta, quadro de texto na casa, na cozinha e no Partenon).
- Documentação: BUGS, DECISOES (D-029), ARQUITETURA, TESTES, CLAUDE.md e AGENTS.md.

## 2.0-modular — família e personagens animados (30/11/2026, branch `nikos-2-modular`)

- Família da Casa de Nikos (`js/mundo/familia.js`): mãe, avó, filha, duas crianças, menino, moleira e cozinheira, com teares, roca, mó e astrágalos.
- Corpos animados Quaternius (`js/personagens/animado.js`) em 17 pessoas; `SkeletonUtils.js` incluído em `jogo.html`.
- `figura.js` guarda as peças de cada figura (`FIGURAS`); `npcs.js` ganhou `registrarNpc` e `f.tarefa`; `casa-nikos.js` chama a família.
- Testes: `tests/fumaca.js` de 73 para 81; novo `tests/custo.js` (custo de desenho antes e depois).
- Documentação: D-030, ARQUITETURA, ROADMAP, TESTES, ASSETS.

## 2.0-modular — vozes (30/11/2026, branch `nikos-2-modular`)

- `js/ui/voz.js`: leitura em voz alta dos quadros de texto (voz do navegador), botão "Vozes" e tecla O; corta a leitura anterior a cada fala.
- `js/ui/dialogo.js` para a voz ao fechar o quadro; `js/main.js`, `jogo.html` e `css/jogo.css` ganham o botão e a tecla.
- Testes: `tests/fumaca.js` de 81 para 90 verificações (voz). Documentação: D-031, ARQUITETURA, ROADMAP, TESTES.

## 2.0-modular — Fase 6.2: Cerâmico (30/11/2026, branch `nikos-2-modular`)

- `js/mundo/ceramico.js`: oficina de cerâmica (torno, forno, prateleira de vasos, mestre e menino pintor animados), portão do Dípilo (modelo 0 A.D.) e quatro casas nas fachadas da praça das Oficinas.
- `js/missao/oficina.js`: atividade "Fazer um vaso com o mestre" (5 passos do original), pelo teclado.
- `js/motor/assets.js`: `colocarPeca`, `criarKit`, `instanciarKit`, `fundirMalhas`. `main.js` e `css/jogo.css` ligam o bairro.
- Testes: `tests/fumaca.js` de 90 para 112 verificações; `tests/custo.js` ganhou 3 poses do Cerâmico.
- Documentação: D-032, ARQUITETURA, ROADMAP, TESTES, ASSETS.

## 2.0-modular — Dípilo com pátio e Planta C v1.3 (30/11/2026, branch `nikos-2-modular`)

- `data/planta-c-v1.3.json` (nova; a v1.2 fica para o map-lab): vão do Dípilo de 10 para 11 com o campo `court`, `block_009` removido, dois pontos novos na `panatenaica`. `js/config.js` aponta para a v1.3.
- `js/mundo/ceramico.js`: o Dípilo vira portão de pátio (muros, torres internas, duas passagens com pilar, portas abertas), com colisão e oclusão de câmera; o modelo `gate` do 0 A.D. saiu.
- Testes: `tests/fumaca.js` de 112 para 117 (saem 2 testes do portão antigo, entram 7 do pátio); `tests/custo.js`: a pose do Dípilo passa para dentro do pátio.
- Documentação: D-033, ARQUITETURA, ASSETS, ROADMAP, TESTES, CLAUDE.md, AGENTS.md, HANDOFF-FASE-05.

## 2.0-modular — Colisão da oficina por objeto (30/11/2026, branch `nikos-2-modular`)

- `js/mundo/ceramico.js`: colisão por objeto no lugar do telheiro inteiro (postes, torno, mestre, menino, ânfora, argila, prateleira, lenha, forno); telhado à parte, translúcido com Nikos embaixo.
- Testes: `tests/fumaca.js` de 117 para 119 (o teste antigo do telheiro vira 3: objetos bloqueiam; áreas abertas livres; caminhada sob o telheiro com câmera vigiada e telhado translúcido).
- Documentação: D-034, TESTES, ARQUITETURA, CLAUDE.md, AGENTS.md, HANDOFF-FASE-05.

## 2.0-modular — Casas do Cerâmico em lotes (30/11/2026, branch `nikos-2-modular`)

- `data/planta-c-v1.3.json`: dois lotes de 7 × 7 recortados em `block_042` e em `block_043`, de frente para a praça das Oficinas.
- `js/mundo/ceramico.js`: casas inteiras nos lotes, porta virada para a praça, colisão e caixa da câmera por casa, blocos simples no lugar quando longe (35 u).
- Testes: `tests/fumaca.js` de 119 para 123 (o teste antigo das casas vira 5).
- Documentação: D-035, TESTES, ARQUITETURA, CLAUDE.md, AGENTS.md, HANDOFF-FASE-05.

## 2.0-modular — Custo da oficina por distância (30/11/2026, branch `nikos-2-modular`)

- `js/motor/assets.js`: `fundirMalhas` junta os materiais de cor lisa numa malha só (cor por vértice); vasos de 6 para 3 chamadas.
- `js/mundo/ceramico.js`: detalhes da oficina somem a mais de 30 u, a oficina inteira a mais de 90 u; corpos animados da oficina cortados fora da tela.
- Testes: `tests/fumaca.js` de 123 para 125.
- Documentação: D-036, TESTES, ARQUITETURA, CLAUDE.md, AGENTS.md, HANDOFF-FASE-05.

## 2.0-modular — Revisão do Cerâmico: rio sob a muralha (30/11/2026, branch `nikos-2-modular`)

- `js/mundo/cidade.js`: onde o Erídano cruza a muralha, vão com verga por cima da água (antes a água entrava na pedra); colisão inalterada.
- Testes: `tests/fumaca.js` de 125 para 128 (muralha sem furos fora dos portões; Porta Sagrada atravessável; rio sob o arco com a colisão contínua).
- Documentação: D-037, TESTES, ARQUITETURA, HANDOFF-CERAMICO, CLAUDE.md, AGENTS.md, HANDOFF-FASE-05.

## 2.0-modular — Ágora (Fase 6.1) (30/11/2026, branch `nikos-2-modular`)

- `js/mundo/agora.js` (novo): estoas (modelo do 0 A.D.), Hefesteion, Tholos, Bouleutério, Heliaia, fonte, altares, Epônimos, Tiranicidas, marco, ostracismo e as pessoas dos prédios; `js/mundo/cidade.js` pula esses lotes (`MONTADAS_FORA`); `js/main.js` constrói e atualiza o módulo.
- `js/personagens/npcs.js`: `permitirCorte` (corte fora da tela dos corpos animados), tirado do Cerâmico; `js/mundo/ceramico.js` passa a usá-lo (mesmo efeito).
- Testes: `tests/fumaca.js` de 128 para 148 (20 da Ágora); `tests/custo.js` ganha 8 poses na ágora.
- Documentação: D-038, D-039, TESTES, ARQUITETURA, ASSETS, ROADMAP, CLAUDE.md, AGENTS.md, HANDOFF-AGORA; capturas em `docs/img/agora/`.

## 2.0-modular — Cartões e conversas da Ágora (Fase 6.3) (30/11/2026, branch `nikos-2-modular`)

- Novos: `js/missao/agora-lugares.js` (16 cartões de lugar e as cenas do Conselho e da Tólos), `js/missao/agora-conversas.js` (7 conversas e 6 perguntas de moradores), `js/missao/agora-textos.js` (textos do `index.html`, sem alteração), `js/sistemas/descobertas.js` (lidos, ouvidas, respondidas; no salvamento), `js/sistemas/marcadores.js` (anéis no chão e selos).
- `js/sistemas/interacao.js`: prioridade por fonte e linha de visada; `js/mundo/colisao.js`: `linhaLivre`; `js/missao/missao.js`: prioridade da missão e descobertas no salvamento; `js/missao/oficina.js`: prioridade 1; `js/mundo/agora.js`: `AGORA.rodas`; `js/ui/minimapa.js`: pontos dos cartões; `js/main.js`.
- Testes: `tests/fumaca.js` de 148 para 160.
- Documentação: D-040, INVENTARIO-AGORA (novo), HANDOFF-AGORA (seções 4 e 8), TESTES, ARQUITETURA, ROADMAP, CLAUDE.md, AGENTS.md.

## Cerâmico fechado — 01/12/2026 (branch `nikos-2-paridade`, local)

- Lotes 1 a 5 (D-047 a D-051) e fechamento (D-052): cartões e vida cotidiana do bairro; 11 casas do 0 A.D. (Planta C v1.4); correções da oficina; fosso seco e muro de proteção do Dípilo (Planta C v1.5); 3 oficinas do 0 A.D., trabalhadores e passantes; o portão passa a se chamar Portas Triásias (Dípilo), como em 415 a.C.
- Planta C v1.5 (`data/planta-c-v1.5.json`) é a que o protótipo usa; v1.2 (map-lab), v1.3 e v1.4 ficam intactas.
- Testes: 188 de 188. Nada enviado ao GitHub.

## Pnyx I — 01/12/2026 (branch `nikos-2-paridade`)

- Lotes 1 a 5 (D-053): Planta C v1.6 (campo `pnyx_i`), relevo trabalhado, terraço, muro de contenção, bema, banco dos prítanes; multidão de 254 cidadãos, oradores, prítanes e escriba; assembleia da Sicília jogável; debates do trigo e da ponte (simulações); relato do jantar com o voto de Nikos; oferenda a Zeus depois da assembleia.
- Planta C v1.6 (`data/planta-c-v1.6.json`) é a que o protótipo usa; v1.2 (map-lab) a v1.5 ficam intactas.
- Testes: 229 de 229. Push na branch `nikos-2-paridade`; nada na `main`.

## Paridade gráfica dos personagens — 01/12/2026 (D-054)

- Nikos recebe o corpo animado original, com silhueta compatível com o esqueleto. Recuperados os clipes por velocidade e o braço levantado durante o voto.
- A patrulha da Ágora usa os GLBs originais do elmo, do escudo e da lança, com peças procedurais de reserva.
- Recuperados gorros, diferenciação do cabelo, calças da figura procedural dos citas, forma e pintura dos recipientes carregados e dobras das túnicas da Pnyx.

## Cerâmica e decoração das regiões já migradas — 01/12/2026 (D-055)

- Vasos pintados, peças do mercado e taças da Ágora e da taverna. Ânfora decorativa, prensa de azeite e seus objetos e personagens associados.
- Decoração doméstica, oliveiras e ciprestes, alguns arbustos, galinhas, porco e cão recuperados com os modelos e as texturas da versão estável.

## Mercadorias e oficina do Cerâmico — 01/12/2026 (D-056)

- Modelos originais dos alimentos da Ágora e dos cestos de azeitonas.
- O vaso feito por Nikos reaparece na prateleira ao continuar a partida. O forno ilumina os objetos próximos.

## Acrópole e Teatro de Dioniso — 02/12/2026 (D-057, D-058)

- Acrópole: voltam os quatro cartões do Nikos 1.0 (subida, Propileus, Erecteion em obras, Atena Prómacos e o Partenon) e a oração a Atena, depois da oferenda a Zeus.
- Teatro de Dioniso refeito para 415 a.C.: arquibancada de madeira, orquestra de terra batida, altar de Dioniso, skené de madeira com a pintura de Troia em chamas, atores mascarados, aulo, coro, plateia lotada e escada central.
- A peça "As Troianas" e a conversa com o ator voltam, com o cartão do teatro. A Acrópole continua com acesso só pelos Propileus.

## Acrópole, Teatro e Ágora mais vivos — 02/12/2026 (D-059)

- Acrópole: voltam as lamparinas do Nikos 1.0; novos: estelas com decretos, estátuas votivas e Atena Hígia ao longo da Via Sagrada, tambores de coluna do templo queimado pelos persas na muralha norte, pedreiros no canteiro do Erecteion e um sacrifício no Grande Altar (fogo, sacerdotisa, ovelha, fiéis), visitantes que vão e voltam.
- Teatro: voltam as lamparinas da skené; novos: oferendas no altar de Dioniso e vendedores de figos secos e de vinho junto das entradas.
- Ágora: de 118 para 196 pessoas (rodas de conversa diante dos prédios públicos e no meio da praça, leitores dos Epônimos, jurados esperando o sorteio, fregueses e vendedores no chão no mercado, gente atravessando pelas vias principais). As pessoas paradas novas somem a mais de 55 u.
- Corrigido: passantes da Ágora não cortam mais a quina de estátuas e barracas.

## D-060 — 02/12/2026 (branch `nikos-2-paridade`)

- Ágora, cartões: notas curtas sobre o Conselho novo, o tribunal, a Casa da Moeda, o voto com pedrinhas (e os discos de bronze, posteriores) e a plaquinha do sorteio com letras de Α a Κ.
- Acrópole, cartão do Erecteion: as cariátides aparecem como previstas, ainda não colocadas.
- Ágora, mercado: livros, perfumes, tecidos e sandálias, barbearia, sapataria, fiscal dos pesos e medidas, jovens desenhando o mapa da Sicília e um adivinho. O meio da praça ficou livre (as duas rodas do centro foram para os setores).
- Ágora, marcos (etapa 3): quadros de Énoe, Amazonas e Troia e escudos de Esfactéria no Pórtico Pintado; o quadro de Maratona, que estava escondido atrás da parede, agora aparece; altar de Afrodite Urânia; dois marcos de limite; estelas diante da Estoa Real e do Bouleutério; lajes do Grande Dreno; três plátanos.
- Ágora: Strategeion, a sede dos dez generais, a sudoeste da Tólos, com dois generais na porta e cartão novo (53 cartões).
- Teatro (etapa 4): o Santuário de Dioniso virou um templo pequeno de verdade (antes era uma caixa); Odeão de Péricles, menor que o real, a leste do teatro; três cartões novos: "Teatro e religião", "Odeão de Péricles" e "Vendedores do teatro" (56 cartões).

## Oficina do armeiro no Cerâmico — 02/12/2026

- A migração D-046 (commit `a3d6030`) fixou a oficina em (-86, -24), atrás do Bouleutério. O protótipo volta a situá-la na praça das Oficinas, 4,2 unidades a oeste e 9,8 ao norte da referência `workshops` da Planta C v1.6.
- O prédio e os deslocamentos da oficina foram ajustados à faixa noroeste da praça. Bigorna, forja, ferreiro, aprendiz, colisores e ponto da atividade usam a mesma origem. Os textos da interação situam a oficina no Cerâmico.

## D-060, etapa 5 — Acrópole (02/12/2026)

- Recinto reduzido do Brauronion ao sul das estelas, com pátio caminhável e pórtico, sobre a Planta C v1.6.
- Três cartões da Acrópole ligados ao sistema de leitura e descobertas: Estelas, Sacrifícios e Construção do Erecteion. O protótipo passa de 56 para 59 cartões.

## Encerramento da oficina de cerâmica — 02/12/2026

- A argila consumida permanece oculta no torno depois de fazer o vaso, inclusive após sair e voltar à oficina.

## Acrópole — D-061 (02/12/2026)

- Estelas, Sacrifícios e Construção do Erecteion receberam referências nos próprios cartões e marcação (P) para as representações interpretativas.
- A verificação da etapa 5 agora inclui a cobertura do Brauronion entre os oclusores da câmera e a aproximação pelo motor de movimento para abrir os três cartões.

## Academia — D-062 (03/12/2026)

- Ginásio do 0 A.D. do Nikos 1.0 na pegada `academy`, voltado para o fim da estrada da Academia. Foram retirados escudos, lanças cruzadas, relevo dos frontões e ciprestes do modelo.
- Palestra de areia a oeste e pista reta ao norte, livres para andar. A caixa genérica da Academia saiu de `cidade.js`.
- `tests/fumaca.js`: quatro verificações novas (montagem, colisão e áreas livres, orientação, rota a pé).

## Caminho Dípilo → Academia, Piloto A (D-063) — 03/12/2026 (branch `nikos-2-paridade`)

- `js/mundo/cidade.js`: terra batida mais clara na saída do Dípilo; bosque da Academia com oliveiras e plátanos (mesmas geometrias, outra escala e cor); ciprestes só nos cantos do Demosion Sema.
- `js/mundo/ceramico-gente.js`: três viajantes entram pelo pátio do Dípilo e seguem até o bairro (recomeçam fora da vista de Nikos); o oleiro da primeira oficina leva o vaso até uma pilha de ânforas; os dois passantes da estrada da Academia viraram jovens que vão à palestra e correm a pista (diaulo); pedótriba na palestra, sem colisão.
- `tests/fumaca.js`: 8 passantes e 5 viajantes. `tests/custo.js`: três vistas do corredor.
- Testes (1366 × 768): fumaça 238 de 238; custo antes → depois: saída do Dípilo 182 → 219 chamadas, oficinas de fora 132 → 167, chegada à Academia 77 → 86.
- Sem asset novo (`classical-pottery-set.glb` e `basket.glb` já eram do acervo). Pendente: medida num notebook escolar.

## Flora do corredor Dípilo → Academia (D-064) — 03/12/2026 (branch `nikos-2-paridade`)

- Novo `js/mundo/flora-corredor.js`: 6 ciprestes e 17 arbustos do 0 A.D. (Wildfire Games, CC BY-SA 3.0), instanciados, sem colisão, nas margens da estrada da Academia. Arquivos novos em `modelos/0ad/` (449 KB). Pinheiro-de-alepo examinado e não usado.
- `js/mundo/cidade.js`: chama a flora depois do bosque. `js/ui/livro.js`: linha de créditos no Livro dos Deuses.
- `tests/fumaca.js`: 2 verificações novas; o teste dos GLBs aceita só esses dois arquivos de `nikos-2/modelos/0ad/`.
- Custo: +3 chamadas de desenho e +2.900 triângulos por vista. FPS em notebook escolar: PENDENTE.

## Teatro de Dioniso — revisão (D-065) — 04/12/2026 (branch `nikos-2-teatro`)

- `js/mundo/teatro-santuario.js`: as paredes do templo antigo de Dioniso e do Odeão voltam a barrar a câmera (regressão da D-060, etapa 4). Antes, de costas para esses prédios, a câmera entrava na parede.
- `tests/acropole-teatro.js`: 1 verificação nova (câmera junto do templo e do Odeão).
- `js/mundo/teatro.js`: coro de 15 em vez de 12, como diz o texto da peça (D-066). `tests/acropole-teatro.js` pede 15.
- `tests/acropole-teatro.js`: o teste da câmera do templo e do Odeão (D-065) olha o corpo do prédio, não a folga dos degraus do colisor (a câmera em cima do degrau, fora da parede, dava falha falsa).
- `js/missao/agora-textos.js`: três frases do teatro ajustadas (bancos de madeira, pouco mais de 100 anos, vários dias) (D-067). `tests/acropole-teatro.js`: 1 verificação nova.
- `js/mundo/teatro.js` e `js/mundo/cidade.js`: a plateia senta só nos bancos; nada de gente nem prancha dentro do morro; 12 de corpo inteiro mantidos; multidão 88 → 95 (D-068). `tests/acropole-teatro.js`: 1 verificação nova.

### D-070 — Academia: marco, água, altares e atletas (05/12/2026, branch `nikos-2-paridade`)

- Novos: `js/mundo/academia-sagrado.js`, `js/mundo/academia-atletas.js`, `tests/academia-sagrado.js`. Alterados: `js/main.js`, `js/missao/academia-atividades.js` (cartão «O marco da Academia»), `tests/fumaca.js` (cartões 60 → 61; descobertas 62 → 63).
- Testes: academia-sagrado 20/20, fumaça 240/240, acropole-teatro 40/40 (Chrome automatizado). Teclado físico, celular e FPS em notebook escolar: não testados.
### D-072 — Cinco peças do 0 A.D. (05/12/2026, branch `nikos-2-paridade`)

- `js/mundo/pecas-0ad.js` (novo) e `js/main.js`: 9 peças do 0 A.D. (2 santuários pequenos, 2 redondos, 3 armazéns, sítio e curral) com colisão independente do modelo e bloco simples de longe (D-072). `tests/pecas-0ad.js`: 28 verificações. Sem push.

### D-073 — Visita livre ao Partenon (06/12/2026, branch `nikos-2-visita-partenon`)

- `js/mundo/acropole.js`: `prepararEstatua()` devolve uma Promise (resolve ao carregar ou falhar; repetidas chamadas = mesma promessa). `js/missao/partenon-visita.js` (novo) e `js/main.js`: ponto "Visitar o Partenon" na porta leste fora da etapa do Partenon; interior só liga depois da estátua; guarda com 3 curiosidades; sai por botão ou Esc. `tests/fumaca.js`: verificações novas da visita. Missão de Atena (`atena.js`) e salvamento sem mudança.

### D-074 — Quarteirões-piloto residenciais (06/12/2026, branch `nikos-2-residencial-pilotos`, experimental)

- Novos: `js/mundo/residencial.js`, `modelos/residencial/` (21 casas + 3 implantações + `gerar-colisoes.py` e `gerar-pilotos.py`), `data/residencial/pilotos.json` e `colisoes.json`, `tests/residencial.js` (28 verificações), `docs/img/residencial-pilotos/` (21 capturas 1366 × 768). Alterados: `js/config.js` (`RESIDENCIAL`, `BLOCOS_PILOTO`, `INICIO_PILOTO`), `js/motor/assets.js` (`carregarGLBLocal`; `corrigirMateriais` exportada), `js/mundo/cidade.js` (blocos-piloto não viram envelope simples), `js/main.js` (chamadas e `?inicio=`), `tests/fumaca.js` (origem permitida de GLB).
- Testes: residencial 28/28, fumaça 250/250, pecas-0ad 28/28, acropole-teatro 40/40, academia-sagrado 20/20; com `?semresidencial` fumaça 250/250 e pecas-0ad 28/28. Sem push.

## Interiores dos pilotos residenciais — D-075 (06/12/2026, branch `nikos-2-residencial-pilotos`)

- Novo: `modelos/residencial/casas-v2/` (13 casas revisadas + `niveis.json`), `modelos/residencial/fonte/` (gerador e `revisar_interiores.py`), `data/residencial/colisoes-v2.json`, `tests/residencial-interiores.js`.
- `js/mundo/colisao.js`: colisores e pisos por faixa de altura (térreo, escada, sobrado); `groundY` e `podeFicar` com a altura de Nikos.
- `js/jogador/nikos.js`: Nikos acompanha a altura do chão onde está (escadas e sobrado).
- `js/jogador/camera.js`: câmera de interior a ~35°.
- `js/mundo/residencial.js`: casas revisadas (`?casasv1` volta às do Opus), pisos e guardas, sobrado e corte das paredes no andar de cima, muros dos miolos visíveis, casas da biblioteca nos dois lotes antigos do 019.
- `js/mundo/ceramico.js`: não monta as duas casas antigas do 019 quando as revisadas estão ligadas. `js/motor/cena.js`: corte por plano ligado no renderizador.
- `modelos/residencial/gerar-colisoes.py`: modo `v2`.
- Testes: `fumaca.js` e `residencial.js` ajustados às casas revisadas.

## Quarteirão experimental block_022 — D-076 (06/12/2026, branch `nikos-2-quarteirao-experimental`, aprovada em 06/12/2026)

- Novo: `js/mundo/quarteirao-experimental.js` (só com `?quarteirao=novo`), `modelos/residencial/casas-q022/` (6 casas na escala do Nikos), `modelos/residencial/fonte/gerar_q022.py`, `docs/img/quarteirao-022/` (propostas da Etapa 0, capturas 01–06, medições em `fonte/`).
- Alterados: `js/config.js` (`Q022_NOVO`, `Q022_PADRAO`), `js/mundo/cidade.js` (block_022 em malha própria com o quarteirão novo), `js/main.js` (chamada e `q022` no gancho de teste), `js/mundo/colisao.js` (`removerColisores`), `modelos/residencial/fonte/arquitetura.py` (alturas ajustáveis em `ESCALA`; padrão igual ao de antes), `tests/fumaca.js` (9 verificações do quarteirão; origem `casas-q022` permitida).
- Testes: fumaça 259/259 no modo normal e com `?quarteirao=novo`. Sem push.
- Aprovada pelo professor (06/12/2026): o quarteirão novo passa a ser o padrão (`Q022_PADRAO = 'novo'`); `?quarteirao=antigo` volta ao bloco simples. Fumaça 259/259 sem nada no endereço. Sem push.

## 2.0 — Atena Prómacos (06/12/2026) · D-077

- A Acrópole ganhou a Atena Prómacos em bronze e seu pedestal de calcário lavrado, no ponto previsto pela Planta C v1.6. A base bloqueia Nikos e a câmera usa o pedestal como obstáculo.
- A prévia `jogo.html?inicio=promachos#teste` começa diretamente na Acrópole. A aprovação visual do professor está pendente.

## 07/12/2026 — D-078 Via Panatenaica (branch `nikos-2-via-panatenaica`, a partir de `nikos-2-paridade` em `c4cb8b8`)

- `js/mundo/via-panatenaica.js` (novo): textura procedural de cascalho 256 × 256, cor por vértice e malha da via (`construirViaPanatenaica`).
- `js/mundo/geometria.js`: nova `ribbonSecao` (fita com seção de vários vértices, cor e altura por vértice, UV planar). `ribbon` e `ribbonMesh` não mudaram.
- `js/mundo/cidade.js`: `buildRoads` monta a Panatenaica à parte; `buildTerrain` guarda as cores dos vértices (`COR_TERRENO`) e `corTerreno` as interpola para os ombros da via. As outras ruas, o terreno e a Planta C não mudaram.
- `tests/via-panatenaica.js` (novo): 24 verificações. `docs/img/via-panatenaica/`: capturas antes e depois.
- Não mudou: traçado, largura, posição, colisões, `jogos/nikos/`, outros jogos, assets.

## Taverna do Cerâmico — 08/12/2026 (D-080)

- A taverna modular ocupa o lote existente no Cerâmico. Nova arquitetura, toldo e mobiliário, com a construção procedural como reserva durante carregamento ou falha do GLB.
- Continuam disponíveis o cartão de descoberta, as três rodadas de astrágalos e os seis personagens. A cobertura e o pano ficam translúcidos na entrada e as paredes orientam a câmera.
- 26 modelos novos integrados (19 objetos, 3 soldados com esqueleto, 4 animais com esqueleto); 4 não usados (ver D-078 e a coluna dórica, repetiria colunas dos prédios). Cópias otimizadas em `modelos/jogo/` (de ~60 mil para 3 a 9 mil triângulos cada; texturas até 1024 px).
- Novos: `js/motor/novos-modelos.js` (carregador, ajuste de materiais, animações), `js/mundo/vivos-novos.js` (animais e soldados: pasto, passeio curto, patrulha, parar com Nikos perto), `js/mundo/novos-assets.js` (implantações), `tests/novos-assets.js` (20 verificações), `ferramentas/preparar_assets_novos.py`.
- Editados: `js/main.js` (chamada e atualização), `js/mundo/acropole-vida.js` (ovelha nova no lugar da do 0 A.D. e uma novilha no Grande Altar), `js/ui/livro.js` (créditos).
- Onde entraram: barraca de vasos do mercado (troca dos 5 vasos pintados provisórios), taverna, três oficinas do Cerâmico, 4 santuários de rua (altar de mármore e braseiro), estelas funerárias no cemitério, lira e aulo no Odeão, escudos no Strategeion, tear ao lado de uma oficina, hoplitas no Dípilo, arqueiros na ágora, estratego na Pnyx, touro no santuário de Dioniso, ovelhas/cordeiros/vacas/boi no campo e no Grande Altar.
- Testes: ver `TESTES.md`. Sem push.

## 07/12/2026 — D-079: peças do campo
- Mesa, poço, enxada, picareta e alfarrobeiras no sítio a nordeste; três oliveiras na borda do olival.
- Olival e Academia passam a usar a oliveira do 0 A.D. (`?olival=antigo` volta).

## Acabamento das casas residenciais — 09/12/2026 (D-081)

- Reboco manchado, pedra, telha e madeira nas casas dos quarteirões 019, 065 e 067 (`js/mundo/casas-textura.js`, desenhado na hora, sem imagem nova). `?casaslisas` volta às cores chapadas.

## Casas novas com as fotos do 0 A.D. — 09/12/2026 (D-082)

- As casas dos quarteirões 019, 065 e 067 usam recortes das fotos de parede, pedra, telha e madeira do `0ad/casas.glb` (`js/mundo/casas-textura.js`), sem arquivo novo. `?casasdesenho` volta aos desenhos da D-081.
- Antes e depois em `docs/img/teste-textura-0ad/`.

## Mercado da Ágora — 09/12/2026 (D-084)

Retirados 13 barris de madeira das barracas do mercado da Ágora. Vasos, caixotes, mercadorias e toldos conservam suas malhas.

## 10/12/2026 — D-085 e D-079 · Objetos, pessoas, animais e campo

- D-085: 26 GLBs leves no catálogo, com cerâmica no mercado e nas oficinas, altares e braseiros nos santuários, estelas, instrumentos no Odeão, escudos, tear, soldados e animais. A taverna modular mantém os utensílios próprios. Os acessórios da branch de origem são usados pela construção de reserva.
- D-079: mesa, poço, enxada, picareta e alfarrobeiras no sítio a nordeste, mais três oliveiras na borda oeste do olival. O olival e a Academia passam a usar a oliveira do 0 A.D. A opção `?olival=antigo` ativa as oliveiras antigas nos bosques.
- Créditos acrescentados no Livro dos Deuses. As capturas de referência são da branch de origem.

## 10/12/2026 — D-086 · Padaria e moinho, estalagem e banhos isolados

Os três modelos aprovados, suas fontes editáveis e seus verificadores foram trazidos da branch `nikos-2-padaria-moinho`. A padaria e os moinhos fazem parte da mesma montagem. Os arquivos ficam disponíveis para inspeção e para futura implantação, após comparação visual e aprovação do professor. Créditos e autorizações em `ASSETS.md` e `DECISOES.md`.

## 10/12/2026 — D-087 · Prévia jogável no Cerâmico

Padaria com moinho, estalagem e banhos colocados nos três locais aprovados. Os interiores têm pisos e colisores; as coberturas abrem para a câmera. A estalagem inclui acesso ao andar superior. A implantação está em branch de teste local.

## 10/12/2026 — D-088 · Interior da Estoa de Zeus Eleutherios

Dá para entrar na Estoa de Zeus pelos vãos da colunata. O salão ganhou fileira central de colunas jônicas, reboco com soco e faixa de meandro, madeiramento à vista com forro, e bancos de pedra nas três paredes. Saíram o painel de mosaico, a porta de bronze, o quadro e o escudo de dentro do modelo (fora de 415 a.C.). Fachada, telhado, medidas e posição não mudaram. Branch local `nikos-2-estoa-interior`.

- 11/12/2026 (pedido do professor): ao entrar no salão da Stoa de Zeus aparece no alto da tela, por 6 s, o aviso "STOA DE ZEUS · pórtico público, onde os atenienses conversavam e se protegiam do sol". Não repete se Nikos sair e voltar em menos de 30 s. `aviso()` ganhou tempo opcional (padrão 2,6 s, igual ao de antes).

## 11/12/2026 — D-089 · Casa de Nikos reformada por fora

A casa ganhou telhado de telhas de barro, paredes rebocadas com marcas do tempo, base de pedras, janelas pequenas com portadas e porta de madeira de duas folhas. O telhado some quando Nikos entra, e por dentro nada mudou.

## 11/12/2026 · D-090 · Estoa Pintada

- Nova fachada dórica, colunata jônica interna e cobertura de terracota no mesmo lote da Ágora.
- Os quatro quadros e os três escudos da D-060 continuam disponíveis. O GLB anterior permanece como reserva de carregamento.

## 11/12/2026 · D-091 · Hefesteion e Estoa Real

- Hefesteion dórico de 6 × 13 colunas, com porta oriental aberta para a cela pintada.
- Estoa Real de oito colunas entre antas. Entrada pelos vãos da fachada e salão visitável no lote da Planta C.

## 11/12/2026 · D-092 · Acabamento da Ágora

- Estoa Real mais clara e Hefesteion apoiado em talude que acompanha a escadaria.
- Quatro pinturas novas no Pórtico Pintado. O cartão de lugar permite ampliar o painel de Maratona.

## 11/12/2026 · D-093 · Interior do Bouleutério

- Arquibancadas com cantaria e assentos de madeira, tribuna de pedra perfilada e mesa do escriba com tábua de cera e estilete. A cena do Conselho segue acessível na sala.

## 12/12/2026 · D-094 · Bouleutério e Estoa Pintada

- Bouleutério com lajes, rodapé de cantaria, faixa ocre, bancos com bordas trabalhadas e vigas no teto.
- O salão da Estoa Pintada fica acessível pela colunata para observar os quatro painéis de perto.

## 13/12/2026 · D-099 · Dez barracas na Ágora

- Barracas novas: cereais, verduras, queijos, carne, mel, tecidos, calçados e couro, cestaria, ferramentas e perfumes, cada uma com vendedor.
- A prensa de azeite saiu do meio do mercado.

## 13/12/2026 · D-100 · Falas dos vendedores

- Os dez vendedores das barracas novas conversam com Nikos.

## D-101 — 13/12/2026 (branch `nikos-2-agora-final`)

- Ágora: arquivo do Bouleutério, Casa da Moeda e Strategeion com interior, Pritaneu visitável, 20 hermas, marcos com inscrição e bacia na entrada noroeste. Detalhes e limites em [DECISOES.md](DECISOES.md), comparação em `docs/img/agora-final/`.
- Fumaça: 283 de 283 (1366x768). Sem teste em celular, no computador da escola nem de desempenho. Enviado a `nikos-2-paridade` com o ok do professor; não está no site.

## URB-02B — Implantação experimental do 056 (14/12/2026)

- Seis casas V2 no quarteirão 056, com uma viela pública de 3 u entre as ruas norte e sul. A implantação é ativada por `?urb056=1`. Com `&inicio=056`, Nikos começa diante da entrada norte para a visita livre.
- O modo padrão conserva o prisma. No modo experimental ele permanece até que as seis casas estejam carregadas e conferidas. Em caso de falha, o prisma continua com seu colisor e oclusor.

## URB-02C — Fachadas do 056 (14/12/2026)

- Cinco ligações de adobe e pedra entre casas e dois pisos baixos diante da loja e da oficina. Geometrias reaproveitadas dos GLBs de implantação dos pilotos 019 e 065.
- `?urb056=1` mostra o acabamento. Acrescente `&fachadas056=02b` para comparar com a implantação visualmente aprovada na URB-02B.

## URB-02DE — Comércio e circulação no 056 (14/12/2026)

- O 056 experimental recebe balcão de venda, oficina de acabamento de cerâmica e banco no recuo leste, com objetos reaproveitados. As salas de frente da loja e da oficina tornam-se acessíveis.
- `?urb056=1` ativa a prova. `&uso056=02c` mostra as fachadas aprovadas antes da ambientação.

## URB-02FG — Vida cotidiana no 056 (15/12/2026)

- Seis pessoas no 056 experimental: comerciante, artesão, dois moradores no recuo do banco, mulher com hídria e freguês. Figuras, animações e hídria já existentes. Nenhuma abre diálogo.
- O piso das salas de frente da loja e da oficina passa a coincidir com o piso visível. Os pés de Nikos afundavam 12 cm.
- `?urb056=1` ativa a prova. `&gente056=02de` mostra o quarteirão sem as pessoas. O modo padrão não muda.

## D-120 — Santuário de Asclépio (15/12/2026, branch `nikos-2-asclepio`)

- Santuário de Asclépio em obras, a oeste do Teatro de Dioniso, com cartão e três falas. Detalhes e hipóteses em [DECISOES.md](DECISOES.md), imagens em `docs/img/asclepio/`. Teatro, ruas e quarteirões não mudaram.

## D-121 — Colina das Musas (15/12/2026, branch `nikos-2-asclepio`)

- Colina das Musas com cume de cerca de 20, rocha à mostra, muralha subindo em degraus e trilha até um mirante. Detalhes e hipóteses em [DECISOES.md](DECISOES.md), imagens em `docs/img/musas/`. Pnyx, Areópago, Hefesteion e casas não mudaram.

## 19/12/2026 — Pnyx, D-139

- Os 290 cidadãos assistem sentados e levantam a mão com o cotovelo articulado. O orador geral usa modelo próprio com gesto de fala. A câmera seleciona os níveis de detalhe.

## 19/12/2026 — Pnyx I (D-140)

- Refeitos o piso da tribuna, os degraus, a contenção e o apoio do banco. Corrigida a posição dos assentos. Pedra exposta e vegetação nas bordas ajudam a identificar a colina.
- Abertura ritual, câmera mais próxima, leitura em telas pequenas e revisão dos argumentos antes do voto. Duas verificações novas em tests/fumaca.js.

## 20/12/2026 — D-141, Nikos V5

Nova postura de repouso, passada de 85 cm, corrida com menor oscilação vertical e recuo com animação invertida. Ajustes nas mãos, antebraços, pernas, sandálias e barra do manto. A ânfora sinaliza a mão ocupada. O controle mantém W/S, A/D e Shift. A alteração vale para jogo.html.

## 20/12/2026 — D-142, ajuste após avaliação no jogo

O trote da V5 passa para W. Ajuste do repouso para reduzir a inclinação para a frente e a abertura dos braços. Shift acelera e o recuo conserva a velocidade anterior.

## Entradas que faltavam (completado na revisão de 21/12/2026)

Estas decisões já estavam em `DECISOES.md` e no jogo, mas não tinham entrada aqui. A lista é só o índice: o que mudou, por quê e como foi testado está na decisão de mesmo número. As datas são as da própria decisão.

- **D-102** — Montanha da Acrópole modelada no Blender (13/12/2026)
- **D-103** — Propileus reconstruídos, no tamanho maior (14/12/2026)
- **D-104** — Partenon aberto: Nikos entra andando (14/12/2026)
- **D-105** — Partenon: lado de fora (14/12/2026)
- **D-106** — Partenon: esculturas com escaneamentos antigos (14/12/2026)
- **D-107** — Partenon: todas as esculturas refeitas (14/12/2026)
- **D-108** — Erecteion em obras com as Cariátides, e Acrópole nova ligada por padrão (14/12/2026)
- **D-109** — Partenon: entrar só andando, sem botão de visita (14/12/2026)
- **D-110** — Partenon: caminho até a porta leste (14/12/2026)
- **D-111** — Zeus Libertador e o altar, diante da Estoa de Zeus (15/12/2026)
- **D-112** — Chão do alto da Acrópole: rocha irregular e caminhos de terra (15/12/2026)
- **D-113** — Muralha norte: tambores e friso reconhecíveis (15/12/2026)
- **D-114** — Grande Altar assentado na rocha, com fogo e fumaça naturais (15/12/2026)
- **D-115** — Templo de Atena Nice com o acabamento dos Propileus novos (15/12/2026)
- **D-116** — Três bronzes da Acrópole com modelos próprios (15/12/2026)
- **D-117** — Casa das arréforas na Acrópole (15/12/2026)
- **D-118** — Santuário de Zeus Polieu na Acrópole (15/12/2026)
- **D-119** — Ártemis Braurônia e o cavalo de Troia de bronze na Acrópole (15/12/2026)
- **D-122** — Muralha da cidade com as peças do 0 A.D. (16/12/2026)
- **D-123** — Quarteirão 056 ligado por padrão (16/12/2026)
- **D-125** — Céu e passar do dia, teste (16/12/2026)
- **D-126** — Tochas nas portas (16/12/2026)
- **D-127** — Chão da cidade e dos arredores (16/12/2026)
- **D-128** — Quatro acertos: fogo de Zeus, tochas, abrigo do Asclépio e quarteirão 067 (16/12/2026)
- **D-130** — Nikos com rosto, corpo e roupa novos (17/12/2026)
- **D-131** — Nikos anda no passo de uma pessoa e corre em trote (18/12/2026)
- **D-132** — Abertura e menu principal (18/12/2026)
- **D-133** — Nikos trota no W e corre no Shift, com animações feitas para ele (19/12/2026)
- **D-134** — Frases e barra de carregamento de verdade (18/12/2026)
- **D-135** — As pernas de Nikos voltam a ser as do Nikos 1.0 (19/12/2026)
- **D-136** — Pnyx: câmera do orador, câmera da votação e braços que levantam (17/12/2026)
- **D-137** — Pnyx: os cones saem e a multidão ganha uma borda de gente (19/12/2026)
- **D-138** — Chão mais rápido (19/12/2026)

## D-129 — Areópago, etapa 1: relevo (16/12/2026, branch `nikos-2-areopago-relevo`)

- O cone liso virou uma colina de calcário com patamar, rochas na beirada, trilha com degraus, oliveiras e mato. Sem bancos, altar, pedras, pessoas ou falas. Detalhes e hipóteses em [DECISOES.md](DECISOES.md), imagens em `docs/img/areopago/`. Fora da elipse da colina, o chão não mudou. Aprovado em 21/12/2026 (D-145).

## D-145 — Areópago, etapa 2: o tribunal sem falas (17/12/2026, branch `nikos-2-areopago-relevo`)

- No alto da colina há bancos, duas pedras, o altar de Atena Areia com fogo, nove conselheiros, o acusador e o acusado. Ao pé, o lugar das Veneráveis. Detalhes e hipóteses em [DECISOES.md](DECISOES.md), imagens em `docs/img/areopago/`. Aprovado em 21/12/2026 (D-145).

## HOR-05 - 21/12/2026

D-148. Horizonte experimental da Atica em jogo.html?horizonte=1. A abertura normal continua com o plano. O modelo usa textura propria e acompanha a cor da neblina. Sem colisao ou raycast.

## HOR-06 - 21/12/2026

Validacao do horizonte opcional. A suite verifica o fundo selecionado e admite apenas o caminho D-148 quando ativado.

- 22/12/2026 (branch `nikos-2-abre-rapido`): menu imediato, controle antes de a cidade terminar, cidade montada aos poucos, fim das travadas de 2 a 4 s e câmera mais leve. Ver D-149.

- 22/12/2026 (branch `nikos-2-quarteirao-024`): quarteirão 024 com poço, casa da tecelã, pátio do escultor e gente. Ver D-150.

- 22/12/2026 (branch `nikos-2-casas-bairro`): casas em todos os quarteirões, oito casas de visita mobiliadas, banhos do bairro, Eleusínion, Ártemis Aristóbule, Liceu e fazenda. Ver D-151.

- 22/12/2026 (branch `nikos-2-santuarios`): nove santuários e fontes com cartão, moradores nas oito casas abertas e objetos nas portas do caminho. Ver D-152.

## D-155 — câmera e a Prisão (23/12/2026, publicado com o ok do professor)

- `js/mundo/agora-predios.js`: a Prisão passa a barrar a câmera; corrige a placa laranja que cobria a tela ao lado dela (NIK-020).
- `tests/fumaca.js`: nova conferência em volta da Prisão.

## Pessoas mais leves — 23/12/2026 (D-156)

- Pessoas longe da câmera são desenhadas como uma peça só, e quem está fora da tela não é desenhado. Mesma aparência e mais quadros por segundo.

## Abertura em duas partes — 23/12/2026 (D-157)

- Novo `js/ui/abertura.js`: introdução "Estamos em 415 a.C.", mapa de Atenas para tocar e verdadeiro ou falso, enquanto o jogo carrega.
- `js/main.js`: cidade antes do menu; moradores, peças juntadas e aquecimento antes de Nikos andar. `?abertura=rapida` desliga.
- Conferido: teste geral 290 de 290; desempenho 25 de 25; "Iniciar", "Continuar", endereço direto e teclado; telas de computador e de celular em pé e deitado (simuladas).

- 23/12/2026 (branch `nikos-2-carpintaria`): carpintaria na praça das Oficinas, com três pessoas. Ver D-158.
- 23/12/2026 (branch `nikos-2-curtume`): curtume na beira do Ilisso, com três pessoas; braço do carregador da carpintaria corrigido. Ver D-159.
- 24/12/2026 (branch `nikos-2-patio-de-cargas`): pátio de cargas ao lado da estalagem, com três pessoas e o burro. Ver D-160.
- 24/12/2026 (branch `nikos-2-cantaria-e-eira`): cantaria na estrada do portão leste, com dois canteiros, e eira com depósito no campo de trigo, com três lavradores. Ver D-161 e D-162.
- 24/12/2026 (branch `nikos-2-sitio`): sítio de família a nordeste da cidade, com casa visitável, poço, horta, videiras e cevada; três conversas curtas; carroça que Nikos pode seguir até perto do portão norte. Ver D-163.
- 24/12/2026 (branch `nikos-2-vinhas-e-olival`): vinhas com lagar e casa do azeite ao lado do olival, com seis conversas curtas. Ver D-164.
- 24/12/2026 (branch `nikos-2-muralhas-longas`): Muralhas Longas, saída para o Pireu aberta, estrada até a praia, mar e três conversas curtas. Ver D-165.
- 25/12/2026 (branch `nikos-2-rio`): rios Erídano e Ilisso com água corrente, fundo de seixos, margens, plantas e pontes novas. Ver D-166.

## Estoas: fundos e laterais (25/12/2026, D-167, não publicado)

- As quatro estoas ganharam blocos de pedra e relevo por fora (a Sul, com reboco e pilares no fundo). Ver D-167.

- 25/12/2026 (branch `nikos-2-cachorro`): os cachorros andam com as pernas. Ver D-168.
- 25/12/2026 (branch `nikos-2-cachorro`): os cachorros andam com as pernas. Ver D-167.
- 26/12/2026 (branch `nikos-2-calirroe`): fonte Calírroe refeita pela prancha C08. Ver D-169.
- 27/12/2026 (branch `nikos-2-rochedo`): rochedo da Acrópole em calcário bege; muralha continua clara. Ver D-170.
- 26/12/2026 (estudo/pireu-blocos) — Planta do Pireu aprovada. Prévia opcional em jogo.html?inicio=longas&pireu=blocos, com portao=1 para sair do portão. Volumes de escala, sem novos GLBs. Rampas 1:14 reservadas, cais caminhável. Sem acabamento.
- 26/12/2026 — Pireu, amostra opcional de um abrigo e 12 unidades do cais. Prévia local em avaliação.
- 26/12/2026 — Estudo local do Pireu, etapa 4. Acabamento externo, navios, bancas, mapa e localização opcionais com pireu=completo.
- 26/12/2026 — Pireu etapa 5, prévia com trabalhadores, soldados, altares, mercadorias, sete novas conversas e som ambiente opcional.
- 28/12/2026 (branch `nikos-2-necropole`): necrópole do Cerâmico e Demósion Sema pela prancha (D-171) e montanhas da Ática no jogo normal (D-172).
- 29/12/2026 (branch `nikos-2-gestos`): a vendedora de figos e o artesão do 056 pegam algo da mesa de vez em quando. Ver D-173.
- 30/12/2026 (publicado na main no mesmo dia): gente nos bairros, 21 conversas, quatro casas abertas, banquete e pintura de vasos (D-190); pessoas variadas e postura solta (D-191).

## Árvores e capim com aparência natural (30/12/2026, D-192, publicado no mesmo dia)

- Ciprestes apoiados no chão e verde-escuros; plátanos com folhas no lugar das formas lisas; oliveiras e arbustos com menos brilho chapado; capim cor de palha.

## Campo de treino da Academia (30/12/2026, D-193, publicado no mesmo dia)

- Terra batida irregular com pedras, mato, bancos e ânforas, no lugar da laje de areia com moldura.

## Árvores próprias, plateia com rosto e gente nas estoas (30/12/2026, D-195 a D-198, publicado no mesmo dia)

- Oliveiras, plátanos e loureiros novos; plateia do Teatro com rosto, barba e manto; 11 pessoas da praça à sombra das estoas; fundo do palco, balões e pedras consertados. O arranque suave (D-194) ficou fora.

## D-206 — Atenas Viva (31/12/2026)
- Lícon ergue os sacos no depósito, deixa três na carroça e eles vão até o portão norte, onde um carregador os leva para dentro.
- A carga largada na estrada continua à vista depois que a carroça vai embora.
- Uma moradora busca água na Fonte Sudeste e volta com a hídria; o padeiro amassa, leva o pão ao balcão e entrega à freguesa; o carpinteiro ajusta a tábua com a enxó; há uma aula na casa abastada; na necrópole, a tigela fica no túmulo.

## D-207 — Atenas Viva completo (31/12/2026)
- A cidade reage: o grão vai da eira à barraca de pães e à padaria; a água vai da fonte para dentro de uma casa; carga no Pireu; carpintaria, encontro, notícia da assembleia, oferenda e aula.
- Doze jeitos de habitante com roupas, cores e pequenos objetos (cesto, corda, bolsa, fuso, rede, rolo).
- Casa de ensino perto das oficinas, para entrar e ver a aula.
- Necrópole: mãe e menina não aparecem mais cortadas ao meio.
- Som: preparado, ainda mudo (faltam os arquivos).

## D-208 — Vasos dos pintores no colo (01/01/2027)
- Os três pintores de vasos do Cerâmico seguravam os vasos no ar; agora eles ficam apoiados no colo.

## D-209 — Pnyx: pessoas novas (01/01/2027)

A multidão sentada da Pnyx usa os corpos novos, gravados em `assembleia-v3/assembleia.glb`. Conversas com gestos pelo cotovelo. `?pnyx=antiga` volta.

## D-210 — Pnyx animada (02/01/2027)
- Os 290 cidadãos gritam, levantam, sentam, conversam, cochicham, aplaudem e vaiam (17 ações), com balões de grito (frases inventadas).
- Mãos apoiadas no corpo, sem a pose de "segurar um volante".
- Poses prontas em `modelos/pnyx-pessoas/viva/viva.bin.gz`; qualidade "Leve" mantém a multidão parada.
