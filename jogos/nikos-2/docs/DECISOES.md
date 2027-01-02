# Nikos 2.0 — decisões

Formato: contexto → decisão → consequência.

Numeração: as decisões seguem a ordem do número. Os números D-071, D-083 e D-124 não aparecem aqui: D-083 (módulos residenciais) e D-124 (fachadas leves) existem só em branches de teste que ainda não entraram nesta main, e D-071 não chegou a ser registrada. Não reutilizar esses números. A etapa 2 do Areópago, chamada de D-130 na branch dele, entrou aqui como D-145, porque a D-130 da main é o corpo de Nikos. Próximo número livre: D-149.

## D-001 — Pasta irmã em vez de substituir (29/11/2026)
A versão experimental fica em `jogos/nikos-2/`, ao lado de `jogos/nikos/`. Nada em `jogos/nikos/` é alterado (confirmado com `git diff` contra o commit `e50a94a`). Consequência: a versão estável continua no endereço atual.

## D-002 — Branch `nikos-2-development` a partir de `origin/main` (29/11/2026)
A branch parte do commit `e50a94a`, o mesmo da auditoria. O `main` local do computador estava um commit atrás do GitHub (`cde7c09`), então a branch foi criada diretamente de `origin/main`, sem mexer no `main` local.

## D-003 — Primeiro commit é cópia idêntica (29/11/2026)
`index.html` foi copiado sem alterações (verificado com `cmp`) e commitado sozinho; as adaptações vêm num segundo commit, para o `git diff` entre os dois mostrar exatamente o que mudou.

## D-004 — Assets compartilhados por caminho relativo `../nikos/` (29/11/2026)
Evita duplicar ~54 MB de GLBs (48 arquivos). Alternativas descartadas: copiar os GLBs (duplica o repositório); `<base href>` (mudaria também links como `./?modo=guiado`). Ver [ASSETS.md](ASSETS.md).

## D-005 — Chaves de `localStorage` com prefixo `nikos2` (29/11/2026)
As duas versões ficam na mesma origem (`profzago.com.br`), então compartilhariam o `localStorage`. Renomeadas as quatro chaves existentes; **nenhuma migração** do progresso da versão estável (a versão 2.0 começa vazia). Tabela em [README.md](../README.md).

## D-006 — Sem mudanças visuais nem de lógica (29/11/2026)
Só foram tocadas as linhas necessárias para isolamento: assets, armazenamento, título e `noindex`. O texto do jogo e a interface não mudaram. Não há marca visual de "experimental" dentro do jogo, só o título da aba.

## D-007 — `noindex` na versão experimental (29/11/2026)
Para o buscador não indexar duas cópias do jogo. Não impede acesso por link.

## D-008 — Three.js continua r128 por CDN (29/11/2026)
Exigência da fase. Atualização de versão fica para depois de existir teste de regressão visual.

## D-009 — Nenhuma correção de bug nesta fase (29/11/2026)
NIK-001 a NIK-007 só foram registrados e verificados no código ([BUGS.md](BUGS.md)). Corrigir antes de ter linha de base de testes misturaria regressão com correção.

## D-010 — Publicação só com autorização expressa (29/11/2026; autorizada e feita no mesmo dia)
O `CLAUDE.md` da raiz do repositório proíbe `git push` sem "pode subir" do professor. A publicação no GitHub Pages foi tratada como etapa a confirmar, não automática. Ver [TESTES.md](TESTES.md) e [CHANGELOG.md](CHANGELOG.md).

## D-011 — Laboratório do mapa-base isolado: `map-lab.html` (30/11/2026)
A Planta C v1.2 (aprovada) foi implementada como página separada, `jogos/nikos-2/map-lab.html`, com o JSON em `data/planta-c-v1.2.json` (cópia da `NIKOS-PLANTA-C-v1.2.json` da Memória Central). `index.html` e `jogos/nikos/` não foram tocados. Só volumes simples, sem GLB, NPC ou missão; Pireu e Olímpia fora. Three.js r128 por CDN, como no jogo.

## D-012 — Ajustes locais ao mapa, registrados no JSON (30/11/2026)
Em `data/planta-c-v1.2.json`, campo `lab_revisions`: LAB-001 (rua `teatro` passa a sair de (2,50), pois o ramal em (5,66) ficava no talude da rampa), LAB-002 (rua `campos` ganhou um ponto para não raspar na torre do Acesso norte), LAB-003 (relevo: platô da Acrópole em superelipse; Propileus com passagem central), LAB-004 (parâmetros do laboratório). O original da Memória Central não foi alterado.

## D-013 — Sem viagem rápida nem teletransporte (30/11/2026)
Cumpre a decisão 19 da planta. Único recurso de teste: `#inicio=<marcador>` na URL define o ponto de partida (ex.: `#inicio=agora`). A vista aérea (Tab) só move a câmera.

## D-014 — Câmera do laboratório: colisão, ajuste automático e silhueta (30/11/2026)
Aproveitado do Nikos original: raycast do olho até a câmera desejada, recuando com folga e suavizando (`jogos/nikos/index.html`, loop do jogo). Acrescentado só no `map-lab.html`: 5 raios (centro, lados, cima, baixo) contra as malhas simples e teste de altura contra o terreno; em lugar apertado a câmera primeiro sobe (até ~1,35 rad) e gira no máximo ~50° até achar visão livre; aproxima rápido e afasta devagar; Nikos ganha uma silhueta dourada que só aparece quando algo está na frente; a transição 1ª↔3ª pessoa é a mesma câmera com distância indo a zero (sem corte). Q/E giram a câmera. Não mexe na planta cartográfica nem no `index.html`.

## D-015 — Correções após a auditoria independente do map-lab (30/11/2026)
Só no `map-lab.html`; planta, assets, missões e viagem rápida intocados.
1. **Rotação automática desacoplada**: andar (W/A/S/D) usa sempre o giro pedido pelo jogador (`CAM.cy`); o ajuste automático (`CAM.oy`) só muda o que se vê, nunca o rumo de Nikos.
2. **Prioridade da câmera apertada**: primeiro aproximar (camFree), depois só subir; giro automático só em último caso (limite caiu de ~52° para ~20°).
3. **Busca enxuta**: etapa A (subir, até 6 avaliações) e etapa B (giro pequeno, até 12); antes eram até 49. Resultado reaproveitado se Nikos e a câmera quase não se moveram.
4. **Parapeitos das 4 pontes** ganharam colisor (2 por ponte).
5. **Foco**: ao perder o foco da janela, esconder a aba ou soltar o mouse fora da página, teclas e arrasto são zerados.
6. **Repetição de tecla**: V, Tab, M, L, H e Z só atuam na primeira pressão; andar e girar continuam contínuos.
7. **Rótulos na vista aérea**: antes de desenhar, rótulos que cobririam outro mais importante (marcadores > portões > rurais/colinas > monumentos > pontes) são ocultados.

## D-016 — Acompanhamento direcional em terceira pessoa (30/11/2026)

A direção do corpo passou a comandar a caminhada e o ângulo padrão da câmera. W/S e as setas verticais avançam e recuam. A/D, as setas horizontais e Q/E viram Nikos. O arrasto muda apenas a visão. Ao soltar e voltar a andar ou virar, a câmera retoma o acompanhamento atrás do personagem com velocidade de rotação limitada. O ajuste de visão por obstáculos da D-015 continua atuando sobre a posição da câmera.

## D-017 — Rodada final de câmera e movimentação, só teclado (30/11/2026)
Base: pacote D-016 (commit "incorpora o pacote experimental D-016"). Correções pontuais no `map-lab.html`, comprovadas em teste de teclado:
1. **Preso de frente em quina** (ex.: canto noroeste da fonte, curva da Panatenaica junto ao rio): o deslize por eixo "andava" ~1e-17 e retornava sucesso, então o desvio nunca ocorria. Agora o deslize por eixo exige componente real (>20% do passo) e, se falhar, Nikos desvia ±20° e ±40°. Parede reta continua parando.
2. **Corte brusco da câmera** (9 → 2,1 em um quadro, perto de x -79, z -42): a câmera agora também verifica o obstáculo na direção final da rotação e começa a se aproximar antes.
3. **Tab** limpa o olhar livre como o V (antes a câmera voltava de lado depois de arrastar o mouse).
4. **1ª pessoa com os mesmos controles da 3ª** (A/D viram Nikos, W/S andam, Q/E viram): antes A/D andavam de lado e giravam o corpo ~140°. Inclinação padrão em 1ª pessoa 0,12 (3ª: 0,42).
Não alterado: planta, assets, rótulos, pontes, nenhum outro sistema. O relatório do "GPT Work" não estava disponível nesta sessão; as correções vêm dos testes descritos em TESTES.md.

## D-018 — Correção pontual da D-017: salto de câmera, quina e arrasto (30/11/2026)
Apenas câmera e movimentação em `map-lab.html`, a partir de três achados da auditoria independente:
1. **Salto residual de câmera.** Causa: um obstáculo próximo de Nikos entrava de repente no raio da câmera (9 → 2 unidades) e o limite `al + 0,3` encolhia a distância em um quadro só. Mudanças: (a) leque horizontal "macio" de 8 raios (±0,1 a ±0,4 rad) em que o limite sobe continuamente do obstáculo até a distância total em 0,5 rad (peso quadrático), então a câmera começa a se aproximar antes de o raio central tocar a quina; (b) antecipação do caminho da rotação (~0,1 s e ~0,25 s à frente), além do destino final que já existia; (c) aproximação limitada a 50 u/s e limite duro de 2,0 unidades de penetração (antes 0,3), para diluir um corte grande em poucos quadros sem perder a proteção.
2. **Penetração intermediária em quina.** O desvio de `tryMove` só conferia o ponto final; agora o ponto médio do passo também precisa estar livre. Acrescentado desvio de ±63° (além de ±20° e ±40°) para não perder a saída de quinas depois do rigor extra.
3. **Arrasto persistia ao trocar de modo.** V e Tab agora encerram o arrasto (`drag=null`); o botão ainda pressionado só volta a girar a visão em um novo clique.
Também exposto `tryMove` em `window.__lab` (apenas para teste). Não alterado: planta, assets, pontes, rótulos, demais sistemas.

Acréscimo à D-018: as malhas que bloqueiam a câmera (estruturas, muralha, pontes, quarteirões) foram divididas em ladrilhos de 80 unidades (`tileMesh`). O visual é o mesmo, mas o raycast da câmera só testa os ladrilhos que o raio atravessa: o custo de `camUpdate` na cidade caiu de ~4,5–5,4 ms (com o leque novo) e ~2,8–3,1 ms (D-017) para ~0,5 ms. Efeito colateral: mais chamadas de desenho (aérea total 110, a pé na cidade ~48; antes ~82 e ~23–60), ainda abaixo da meta de 300.

## D-019 — Protótipo modular em `jogo.html` + `js/` (30/11/2026)
Fase 3. Módulos ES nativos, sem build e sem npm; Three.js r128 e GLTFLoader por CDN, como no jogo. Branch `nikos-2-modular` (a partir de `nikos-2-map-lab`). `index.html` (réplica completa) e `map-lab.html` ficam intocados como referência funcional até a migração terminar; quando o protótipo cobrir o jogo, `jogo.html` passa a ser o `index.html` (decisão futura). Mapa dos módulos em [ARQUITETURA.md](ARQUITETURA.md). Só foram criados módulos com uso imediato.

## D-020 — Mundo da Planta C e Casa de Nikos no lote `house` (30/11/2026)
`mundo/cidade.js` é o código do map-lab em módulos, sem mudar a cartografia (verificado: caminhabilidade idêntica em 74.352 pontos). A pegada `house` deixou de ser uma caixa: `mundo/casa-nikos.js` monta a planta da casa do Nikos original (18 × 16, pátio, portão a leste), que cabe no recorte que a Planta C deixa entre os quarteirões 020 e 032. Piso próprio (`addPiso`). Só as paredes bloqueiam a câmera; verga e móveis não (a verga causava corte de 4,6 u). Móveis em cores simples, sem as texturas de canvas e a luz pontual do original (custo). Fogareiro e bacia ganharam colisor. GLBs reaproveitados de `../nikos/modelos/`: `lowpoly/pithos_jar.glb`, `comida/cheese.glb`, `comida/onion.glb`.

## D-021 — Interação por Enter/Espaço (30/11/2026)
`E` já vira Nikos (D-016), então interagir é Enter ou Espaço, com botão na tela para mouse e toque. Nos quadros: Enter/Espaço = botão principal, 1/2/3 = alternativas. Um botão que acabou de aparecer só aceita o teclado depois que a tecla for solta (evita pular falas). Coleta e gatilhos da missão deixaram de ser por simples proximidade: o aluno chega e confirma.

## D-022 — Salvamento próprio do protótipo (30/11/2026)
Chave `atenas-nikos2-modular-missao-v1`, separada da chave da réplica (`atenas-nikos2-missao-v1`), porque o formato e as etapas diferem. Guarda etapa, deuses, placar, objetos recolhidos e posição.

## D-023 — Câmera de conversa = câmera de 3ª pessoa com foco (30/11/2026)
Em vez da `talkCam` do original, a mesma câmera da D-014/D-018 mira o ponto entre Nikos e quem fala, mais alta (inclinação 0,62, distância 6; a casa não tem telhado) e, ao abrir, escolhe o lado por cima do ombro com mais espaço livre. Herda o desvio de paredes e a aproximação sem saltos.

## D-024 — Protótipo termina em Héstia; textos preservados (30/11/2026)
Textos de Héstia copiados do `index.html`. Única mudança: a fala "Como funciona" não cita o botão 📖, porque o painel do Livro dos Deuses ainda não foi migrado. Atena, Hermes e o fim do capítulo não foram migrados (o ROADMAP manda validar a base antes).

## D-025 — Capítulo 1 inteiro no protótipo, nos lugares da Planta C (30/11/2026)
Fase 5. Atena, Hermes, o fim do capítulo e o Livro dos Deuses foram migrados com os textos do `index.html`, usando os `mission_targets` da Planta C: a sacerdotisa fica junto da oliveira sagrada (`sacred_olive`, Pandroseion; só se observa, como pede `mission_rules.athena`), o guarda dentro do Partenon (porta leste), o agricultor na borda norte do olival (`olives`), o contador de histórias nas hermas (`herms`) e os vendedores em quatro barracas novas no lado leste do `market` (a praça central fica livre). Pessoas paradas não aparecem a mais de 90 u de Nikos (custo de desenho). Os passos da missão continuam numerados: um salvo antigo da Fase 3 que parou em "Héstia concluída" (etapa 3) continua direto em Atena.

## D-026 — Interior do Partenon dentro do volume da Planta C, com câmera parada (30/11/2026)
O interior do original (cela, colunata, espelho d'água, lamparinas, guarda e Atena Pártenos) foi montado dentro da caixa do Partenon da Planta C; de dentro, as faces da caixa não aparecem, então não foi preciso mexer na cidade. Ao entrar, a luz do dia baixa e as lamparinas acendem; os nomes dos lugares somem. A câmera fica parada em cada enquadramento do original (`fixar`/`soltarFixo` em `jogador/camera.js`). A Atena escaneada (`estatuas/athena-varvakeion.glb`, 733 KB, Scan-the-World, CC BY-NC-SA 4.0, já usada no jogo estável) só é baixada quando a missão chega ao Partenon; sem ela fica a estátua simples.

## D-027 — Hermas com pilares e nota sobre a mutilação de 415 a.C. (30/11/2026)
O lote `herms` da Planta C era uma caixa cinza de 2,2 m; o contador fala de "pilares com a cabeça de Hermes". A caixa virou uma base baixa (só a altura em `STYLE`; o colisor e a planta não mudaram) e ganhou três hermas do original (`mundo/hermas.js`). Atendendo a `mission_rules.herms` da Planta C, a primeira fala do contador ganhou uma nota curta, marcada como fonte (Tucídides): neste ano muitas hermas "seriam" quebradas numa noite. O verbo no futuro não fixa o dia nem mostra o ataque. **Texto novo, aprovado pelo professor em 30/11/2026.**

## D-028 — "Mostrar o caminho", tecla B e Enter que não responde (30/11/2026)
Na Planta C os destinos ficam longe (casa → olival: uns 380 u). O botão "Mostrar o caminho" do original voltou (tecla C): leva Nikos para uns 5 u do destino, num ponto livre, e ele faz o resto a pé. O Livro dos Deuses abre no botão 📖 ou na tecla B e fecha com B ou Esc (L continua sendo nomes). Nos quadros, Enter e Espaço só apertam o botão principal: numa pergunta, que não tem principal, Enter não faz nada, e a resposta é com 1, 2, 3 ou clique. Antes, Enter escolhia a 1ª alternativa e isso contava no placar.

## D-029 — Correções de jogabilidade após a avaliação do capítulo 1 (30/11/2026)
O professor aprovou a continuidade do capítulo 1. Escolhas pela menor solução: (1) **bacia (NIK-013):** em vez de mexer na bacia ou no raio de Nikos, `tryMove` ganhou um último recurso, que só vale para colisores redondos: andar pela tangente (nunca entra no círculo); paredes retas seguem iguais (D-017/D-018). (2) **Quadro de texto (NIK-014, NIK-016):** uma regra só para todos os diálogos, em `ajustarVista`: a imagem sobe pela metade da altura do quadro (`camera.setViewOffset`). Não muda posição, ângulo nem enquadramento da câmera, portanto os enquadramentos do Partenon (D-026) ficam como estão; o preço é perder uma faixa do alto da imagem enquanto o quadro está aberto. (3) **Olival (NIK-017):** sem mexer na Planta C nem aproximar lugares. O trecho longo medido é Partenon → olival (442 m por caminho real, ≈ 40 s correndo); a tecla C da D-028 basta, e o painel passou a mostrar a distância e lembrar da tecla C acima de 100 m. Ficou de fora: seta de bússola na borda da tela e caminho desenhado no chão; incluir se, no teste com alunos, a luz dourada e a seta sobre Nikos não bastarem.

## D-030 — Família da casa e corpos animados (Quaternius) (30/11/2026)
Migrado do `index.html`, na arquitetura modular: (1) **Família** (`mundo/familia.js`): mãe tecendo, avó fiando (fuso girando), filha no segundo tear, duas crianças com astrágalos, menino com o pião, escravizada moendo trigo e mulher cozinhando, nas mesmas posições, roupas e tarefas do original; os dois teares, a roca, a mó e os astrágalos vieram junto. As crianças e a moleira ficaram mais altas que no original (y .04 e 0) porque o piso desta casa é outro (conferido: pés em .18 a .24). Colisores: pessoas, bancos, mó e teares. (2) **Corpos animados** (`personagens/animado.js`): o esqueleto do `pessoas/UAL1_leve.glb` (o mesmo arquivo do original, pelo cache de `motor/assets.js`, sem cópia) substitui o corpo e as pernas da figura procedural; cabelo, véu, barba e túnica ficam presos aos ossos; as poses de tarefa (tecer, fiar) continuam dirigidas pelos braços procedurais, como no original. Animações usadas: parado, falando (quando `gesture`), sentado e agachado. 17 pessoas: família (8), avô, sacerdotisa, agricultor, contador, 4 vendedores e o guarda do Partenon. (3) **Distância:** pessoas a mais de 90 u de Nikos não são desenhadas nem animadas (regra que já existia); entre 32 e 90 u a animação atualiza só a cada 0,1 s (como no original). (4) **Troca aos poucos:** 12 ms por passo, com `setTimeout`, para a tela não travar; se o GLB ou o `SkeletonUtils` falharem, tudo continua procedural. (5) O `SkeletonUtils.js` (mesma CDN e versão r128 do original) entrou em `jogo.html`: não é dependência nova, é o utilitário do próprio Three.js que o original já usa.
Ficou de fora: **Nikos** continua procedural (a silhueta dourada atrás de paredes usa uma cópia da malha que não vale para o corpo animado; trocar exige redesenhar esse efeito); andar e correr animados dos NPCs (eles só ficam parados); vozes. Incluir o Nikos animado quando o professor quiser ver Nikos caminhando de verdade.

## D-031 — Vozes (leitura em voz alta) no protótipo modular (30/11/2026)
O sistema original (`index.html`, "vozes") usa a **voz do próprio navegador** (`speechSynthesis`, pt-BR): não há arquivos de áudio, então não há o que copiar nem duplicar. Foi portado para `js/ui/voz.js` com as mesmas regras: começa **desligado**; perfil de tom e velocidade por falante (velho, mulher, criança, homem, arauto, escravizado, Sócrates, narrador; o falante vem do título ou do papel do quadro); a escolha fica na chave `nikos2Voz` (a mesma da réplica, prefixo permitido pela regra 3). **Integração:** em vez de mexer em cada diálogo, um `MutationObserver` no texto do quadro (`#dTxt`) lê qualquer texto novo: falas, perguntas, dica do erro e explicação do acerto das três missões e do desafio final, sem alterar nenhuma fala. **Sem sobreposição:** toda leitura começa com `speechSynthesis.cancel()`; avançar de fala, responder, fechar o quadro ou desligar interrompe a leitura anterior. **Só teclado:** a tecla **O** liga e desliga (com um quadro aberto, já lê o que está na tela); o botão "🔊 Vozes" (abaixo do Livro) também funciona com mouse e toque; a tecla O entrou na ajuda (H). **Sem voz no navegador:** o botão avisa "não disponíveis" e o jogo segue normal.
Ficou de fora: o botão 🔊 "Ouvir este texto" de cada quadro e dos cartões de lugar do original (repetir uma fala; os cartões de lugar ainda não existem no protótipo); as vozes continuam sendo as do sistema do aluno, que variam entre computadores e celulares (tom e velocidade são pedidos, o navegador pode ignorar). Incluir o "ouvir de novo" se, no teste com alunos, quem não lê bem pedir.

## D-032 — Fase 6.2: bairro do Cerâmico (30/11/2026)
**Pré-requisito:** a migração da Ágora (Fase 6.1) **não existe** neste repositório (nenhum commit, módulo ou teste além das 4 barracas do capítulo 1). O professor decidiu seguir com o Cerâmico mesmo assim; a Ágora continua pendente. O Cerâmico não usa código da Ágora.
**O que veio do original e como ficou na Planta C v1.2:** (1) **Oficina de cerâmica de Nikos** (`mundo/ceramico.js`): telheiro, torno que gira, forno em cúpula com fogo que tremula, prateleiras com os vasos do `classical-pottery-set.glb`, monte de argila, lenha, mestre oleiro e menino pintor (corpos animados, sentados, braços modelando). Peças e medidas são as do original. Posição: **praça das Oficinas**, o único espaço aberto do lugar `workshops` (x -155 a -134, z -54 a -33, entre os quarteirões 042 e 043), com o telheiro a 5 u a leste e 4 u ao norte do ponto (-145, -44) e a frente aberta para a rua "oficinas", que fica livre. Colisões: telheiro inteiro (como no original) e forno. (2) **Atividade "Fazer um vaso"** (`missao/oficina.js`): os 5 passos do original (amassar, centralizar no torno, forma, pintura, pergunta do forno), mesmos textos; tecla Enter perto da frente da oficina; as escolhas são numeradas para o teclado; as perguntas ficam embaralhadas; fora do capítulo. O pagamento (3 óbolos) é só narrado porque o protótipo ainda não tem bolsa. O vaso feito aparece no torno até recarregar a página (não é salvo). (3) **Portão do Dípilo:** o modelo `gate` do 0 A.D. no vão de 10 u da Planta C, na direção da muralha. O vão continua livre e as torres da Planta C ficam como estão. O Dípilo **duplo** do original (dois portões com pátio de 15 u) não foi feito: exigiria mudar a muralha da Planta C. (4) **Casas:** quatro casas do 0 A.D. (`casas.glb`) nas fachadas dos quarteirões 042 e 043 que dão para a praça, com o fundo dentro do envelope; só fachada, sem interior, e só desenhadas a menos de 38 u (cada uma custa chamadas de desenho). Os outros quarteirões do Cerâmico seguem como envelopes da Planta C. (5) Vasos fundidos em poucas malhas (`fundirMalhas`): de ~55 para 6 chamadas.
**Ficou de fora:** casas e oficinas 0 A.D. em todos os quarteirões do Cerâmico (infill completo: ~100 casas × 2,6 mil triângulos exigiria desenhar só as de perto, como o original; fazer numa fase própria); o Dípilo duplo; o jantar da família (`family_dinner`: depende da Pnyx e da assembleia, ainda não migradas); NPCs andando pelas ruas e os oleiros do mercado da Ágora; luz de ponto do forno (cada luz nova pesa em todas as superfícies; o fogo é um volume que brilha); salvar o vaso feito.

## D-033 — Dípilo como portão de pátio; Planta C v1.3 (30/11/2026)
**Aprovado pelo professor** depois da auditoria do Cerâmico. Substitui o item (3) da D-032 (portão 0 A.D. no vão de 10 u, só visual, que deixava Nikos entrar nas torres de pedra do modelo).
**História (o que é evidência e o que não é):** *evidência* — o Dípilo já era um portão de pátio na fase de Temístocles (478 a.C.; Theocharaki 2011, Hesperia 80, citando Gruben 1964), com quatro torres escavadas; o muro externo de proteção mais antigo, diante da torre oeste, é da 2ª metade do séc. V; a reconstrução toda em pedra é de 307–304 a.C.; havia um banho diante do Dípilo no fim do séc. V (DAI, Stroszeck 2014). *Fonte secundária, a verificar* (Wikipédia/Knigge 1988) — pátio recuado para dentro da muralha, com as portas no lado da cidade, lado a lado; c. 1.800 m²; o nome "Dípilo" é do séc. III a.C. (antes, "Portas Triásias"). *Hipótese* — o pilar entre as passagens em 415 a.C.; as torres internas ao lado das portas. *O original estava errado:* dois portões um atrás do outro com o pátio para fora corresponde só ao portão externo do fim do período helenístico.
**O que mudou (Planta C v1.3, `data/planta-c-v1.3.json`; a v1.2 fica intacta para o `map-lab.html`):** (1) `gates.dipylon.width` de 10 para 11 e o campo novo `court` com as medidas; (2) `block_009` removido: ocupava justamente o pátio e o acesso interno; (3) `roads.panatenaica` ganhou dois pontos, (-149,9; -118,1) e (-136; -114,4): sai pelas portas e volta à linha antiga antes do rio, então a ponte não muda. A muralha continua contínua; as duas torres externas são as que o código da muralha já põe no vão.
**Construção (`mundo/ceramico.js`, `construirDipilo`):** pátio de 11 × 9,5 recuado para dentro (*adaptação de escala*: o real tem cerca de 22 × 41 m; aqui o mapa é comprimido e o Erídano limita a profundidade), muros laterais de 2,5, muro do fundo de 2,5 com duas passagens de 3 u e pilar de 1,2, verga sobre as passagens, duas torres internas de 3,5, portas de duas folhas abertas para o lado da cidade. Tudo numa malha só (1 chamada de desenho, 144 triângulos), mesma cor da muralha, com colisão em cada peça e na lista de oclusores da câmera. O modelo `gate` do 0 A.D. saiu.
**Ficou de fora:** o nome e o texto do lugar (Portas Triásias × Dípilo; o texto do original descreve a forma helenística) — decidir com o professor; o muro externo de proteção e o fosso (atrapalhariam as estradas; conteúdo pendente); a forma de trapézio do pátio real.

## D-034 — Colisão da oficina de cerâmica por objeto (30/11/2026)
Pedido do professor depois da auditoria. Substitui, na D-032, "colisões: telheiro inteiro (como no original) e forno": o bloco de 6,4 × 4,6 deixava a área coberta inteira proibida, e a lenha, que é um obstáculo de verdade, era atravessável. **Agora só bloqueia o que está no chão** (`mundo/ceramico.js`): os 4 postes (r 0,14), o torno (r 0,45), o mestre sentado (r 0,42), o menino (r 0,36), a ânfora do chão (r 0,22), o monte de argila (r 0,6), a prateleira (3 × 0,5), a lenha (0,52 × 1,32) e o forno (r 1,5). Entre eles, Nikos anda sob o telheiro (corredor entre a prateleira e o torno, e a frente aberta). **Câmera:** o telhado não é oclusor (de cima dele a câmera veria só telha), então virou uma malha à parte que fica translúcida (opacidade 0,25, em cerca de 0,2 s) enquanto Nikos está embaixo, e volta ao normal quando ele sai: +1 chamada de desenho. A atividade do vaso continua no mesmo ponto (frente aberta).

## D-035 — Casas do Cerâmico em lotes recortados (30/11/2026)
Pedido do professor depois da auditoria. Substitui o item (4) da D-032: as quatro casas do 0 A.D. ficavam com o fundo dentro do volume dos quarteirões 042 e 043 e apareciam só 0 a 1 u para fora (duas, praticamente nada), uma delas de lado; a porta de três das quatro não dava para a praça (o código supunha a porta sempre no mesmo lado do modelo), e duas casas se sobrepunham.
**Planta C v1.3 (ajuste local):** em cada quarteirão, um recorte de 7 u de fundo por 14 u de frente (z de -50 a -36) do lado da praça das Oficinas, com dois lotes de 7 × 7. O resto dos envelopes não muda (`block_042` de 538,7 para 441,8; `block_043` de 337,0 para 233,8 de área).
**Casas (`mundo/ceramico.js`, `FACHADAS`):** uma casa inteira por lote, com 6,6 u no lado maior, a frente na linha da praça. O lado da porta de cada modelo foi conferido numa prancha das 4 casas pelos 4 lados (A e D: lado −x do modelo; B: −z; C: +z) e a casa é girada para a porta olhar para a praça. Cada casa tem colisão do seu tamanho e uma caixa invisível um pouco maior que barra a câmera. Perto de Nikos (menos de 35 u do centro da praça) aparecem as casas (24 chamadas de desenho, como antes); longe, quatro blocos simples do tamanho dos lotes, numa malha só (1 chamada), para não ficar buraco no quarteirão. Se o modelo não carregar, os blocos ficam, com a colisão do lote.
**Ficou de fora:** interior das casas; casas nos outros quarteirões do Cerâmico (o infill completo continua pendente).

## D-036 — Custo da oficina de cerâmica por distância (30/11/2026)
Pedido do professor depois da auditoria (a oficina nunca era ocultada: só o mestre e o menino sumiam a mais de 90 u). Medido parte por parte (1366 × 768), vista da rua da casa de Nikos (34 u): oficina 20 chamadas de desenho — vasos 6, mestre 5, menino 4, torno, argila, fogo, telhado e estrutura 1 cada; fora da tela, os dois corpos animados ainda custavam 4 (vêm com `frustumCulled = false`).
**O que mudou:** (1) `fundirMalhas` (`motor/assets.js`) junta os materiais de cor lisa (sem textura, sem brilho próprio, não metálicos) numa malha só, com a cor gravada em cada vértice; dourado (metálico) e fogo da lamparina (brilha) ficam à parte para não mudar a aparência: vasos de 6 para 3 chamadas (comparação lado a lado em tela: iguais). (2) `mundo/ceramico.js`: a mais de 30 u somem vasos, torno e argila (de lá, poucos pixels); a mais de 90 u some a oficina inteira (antes, vista de longe, por exemplo da Acrópole, ela era desenhada). (3) Os corpos animados do mestre e do menino passam a ser cortados fora da tela, com a esfera de corte 1,6 vez maior (a pose sentada sai do lugar da pose de pé); os outros corpos animados do jogo não mudam.
**Resultado:** rua da casa de Nikos 20 → 12; fora da tela 4 → 0; praça 20 → 17; Acrópole: 0. **Não atingiu a meta da auditoria** (no máximo +5 na casa de Nikos): as 9 chamadas restantes são as duas pessoas, visíveis de lá (cerca de 30 pixels de altura); escondê-las a 30 u faria as pessoas "aparecerem" de repente. **Decisão do professor (30/11/2026): deixar como está** (as pessoas continuam visíveis até 90 u).

## D-037 — Erídano passa sob a muralha (30/11/2026)
Achado na revisão do Cerâmico. **Falha técnica:** onde o rio da Planta C cruza a muralha (a oeste, junto da quina (-190; -115), 12 u ao sul da Porta Sagrada; e a leste da cidade), a água entrava numa muralha maciça e sumia dentro da pedra, dos dois lados. **Correção (`mundo/cidade.js`, `buildWallAndGates`):** em cada cruzamento entre um trecho da muralha e o rio, a muralha ganha um vão de 4 u (medido de través ao rio; mais largo ao longo da muralha quando o cruzamento é oblíquo) com verga a 1,8 u do chão e soleira sob a água. É só visual: a colisão da muralha continua inteira ali (e a do rio também), então Nikos não passa. Vale para os dois cruzamentos, porque o código da muralha é um só. **Dúvida histórica, não resolvida:** segundo fonte secundária (Wikipédia), o Erídano atravessava a muralha pela própria Porta Sagrada, num canal; na Planta C ele cruza 12 u ao sul dela. O traçado não foi mudado (seria redesenhar a Planta C sem decisão do professor).

## D-038 — Migração da Ágora (Fase 6.1) (30/11/2026)
Pedido do professor ("Fase 6.1: Migração da Ágora"). Antes, o núcleo público tinha só as quatro barracas do mercado (D-027), as hermas e caixas coloridas da Planta C nos outros lotes. Agora cada lote tem o prédio ou monumento do original, no lugar, no tamanho e na orientação da Planta C v1.3 (que **não foi alterada**: as coordenadas do original são outras, então só as peças e as proporções vieram do `index.html`).
**Onde:** `js/mundo/agora.js` (novo). `cidade.js` passa a pular os 13 lotes da ágora (`MONTADAS_FORA`: Hefesteion, Tholos, Bouleutério, quatro estoas, altar, Epônimos, Tiranicidas, fonte, Heliaia e o marco) e o cilindro do Tholos saiu; só a pegada continua em `STRUCT`, para os rótulos e as árvores.
**O que foi posto:** (1) **Quatro estoas** (Real, Pintada, de Zeus, Sul I) com o nó `stoa` de `0ad/agora0ad.glb`, o mesmo modelo do original: um módulo por estoa, dois na Sul (a proporção do modelo é 2,95 : 1); a frente do modelo é o +z local (conferido numa prancha pelos dois lados) e cada estoa foi girada para olhar a praça (Real e Pintada para o sul, de Zeus para o leste, Sul para o norte). (2) **Hefesteion** dórico 6 × 13 colunas sobre embasamento que acompanha a colina, frente para a praça (leste). (3) **Tholos**, **Bouleutério** e **Heliaia** com interior: mesa, pesos e medidas oficiais e prítanes; arquibancadas, tribuna e escriba com o Conselho; bancos, tribunas, relógio de água, urnas e jurados, mais o klerotério junto da porta. (4) **Fonte pública** com bacia e bicas. (5) **Altares** dos Doze Deuses e de Zeus (com a estátua), **Heróis Epônimos** com dez estátuas e quadros de avisos, **Tiranicidas**, **marco da ágora** e os **cacos de ostracismo** com a ânfora. (6) Pessoas: prítanes, Conselho, orador, escriba, jurados, acusador, acusado, magistrado, mulheres da fonte e três rodas de conversa na praça.
**Entra-se ou não:** Tholos (porta), Bouleutério (frente aberta) e Heliaia (porta) são enteráveis, com colisão por peça (parede em pedaços, colunas, degraus, bancos, mesa). Hefesteion, estoas, fonte, altares e monumentos são sólidos em todo o lote (como no original: a colunata das estoas só se vê). O telhado do Tholos e o do Bouleutério ficam translúcidos com Nikos embaixo (mesma técnica do telheiro da oficina, D-034); as paredes entram na lista de oclusores da câmera, os telhados não.
**Praça central:** continua livre (nenhum prédio a menos de 14 u do centro; teste). **Barracas e missão de Hermes:** intocadas.
**Ficou de fora (não migrado):** ver `HANDOFF-AGORA.md`, seção 4 (cartões dos lugares, conversas, atividades e minijogos).

## D-039 — Custo das pessoas e das estoas da Ágora (30/11/2026)
Medido na primeira versão (1366 × 768, contagem de chamadas de desenho): diante do Bouleutério 106 → 353 e no Tholos 110 → 370, quase tudo dos corpos animados (cada pessoa custa 6 chamadas e uns 4 mil triângulos) e das estoas instanciadas (sem corte automático, sempre desenhadas). **Corrigido, só onde havia custo concreto:** (1) as pessoas de dentro dos prédios (`AGORA.grupos`) só são desenhadas e animadas a menos de 38 u de Nikos **e** com o prédio na tela (esfera do prédio contra o campo de visão da câmera); (2) os corpos animados delas usam a esfera de corte folgada (a rotina saiu do Cerâmico para `permitirCorte`, em `personagens/npcs.js`, e o Cerâmico passou a chamá-la: mesmo efeito); (3) cada estoa é um conjunto instanciado à parte, desenhado só se estiver no campo de visão; (4) as estátuas (bronze e pedra, 16 mil triângulos) viram duas malhas (`fundirMalhas`) e somem a mais de 80 u do centro da ágora; (5) o Conselho caiu de 21 para 12 pessoas e os jurados de 18 para 8 (o original tinha cerca de 30 e 32).
**Resultado (chamadas de desenho, antes → depois):** centro da praça 82 → 94; estoas do norte 61 → 68; fonte 60 → 84; Hefesteion 150 → 155; diante do Bouleutério 106 → 238; no Tholos 110 → 245. As duas últimas são a pior pose (Nikos a 15–20 u de dois prédios cheios, olhando para eles); a meta era não passar do que o Cerâmico já custa (203 a 209). **Não atingida nessas duas poses** (+30 a +40 chamadas); quem decide o limite é o professor (a constante `PERTO_PESSOAS` e o número de pessoas em `agora.js`).
**Não foi feito (sem benefício medido):** fundir as pessoas sentadas numa malha só (perderia a animação), nível de detalhe por distância nos corpos, instanciar os bancos e as colunas.

## D-040 — Cartões dos lugares e conversas da Ágora (Fase 6.3) (30/11/2026)
Pedido do professor ("migrar os cartões de descoberta e as conversas da Ágora"). Inventário em `INVENTARIO-AGORA.md`; passagem em `HANDOFF-AGORA.md`, seção 8.
**Interface:** o cartão abre pelo sistema de interação de sempre (Enter, D-021) e aparece no quadro de diálogo de sempre, em telas; não há painel de cartão nem estado novo de controles. No original o cartão abria sozinho por proximidade; aqui o aluno chega e confirma.
**Prioridade:** cada fonte de pontos tem prioridade (missão 2; conversas, cenas e a oficina 1; cartões 0); vence a maior ao alcance e, empatando, a mais perto. Assim nenhum cartão ou conversa tira o lugar de uma etapa da missão (nas barracas, o recado de Hermes ganha).
**Paredes:** as fontes novas só valem com linha de visada livre no chão (`linhaLivre`, só colisores retangulares e polígonos: colunas e pessoas não bloqueiam). A missão continua sem essa verificação (comportamento do capítulo 1 inalterado).
**Lugar:** cada ponto fica em chão caminhável diante do prédio da Planta C, nunca no centro do volume; nenhum alcance encosta em outro. Conteúdo de lugares que não existem (Casa da Moeda, prisão, corda vermelha, cambista, barracas de azeite e vinho) **não** ganhou ponto em outro prédio: fica guardado e listado como pendência com a dependência concreta.
**Pessoas:** os dois cidadãos de Olímpia reaproveitam a roda de conversa junto da Stoa Real; as outras 15 pessoas são novas (paradas, roupa do original). População não reduzida; corpos animados delas cortados fora da tela (como D-039).
**Salvamento:** lidos, ouvidas e respondidas entram no mesmo salvamento da missão (campo `desc`, mesma chave da D-022, mesma versão: salvos antigos continuam valendo, sem descobertas). Começar de novo apaga; continuar recupera. As perguntas guardam a primeira resposta e não entram no placar do capítulo (como no original).

## D-041 — Reconstrução da Acrópole (Fase 6.3) (30/11/2026)
Pedido do professor ("Fase 6.3: Reconstrução da Acrópole"). Alternativa A do prompt: mapa e perímetro da colina mantidos; modelos adaptados aos lotes da Planta C v1.3. **Não verificado no navegador** (ver TESTES.md).
**Rampa ocidental (`planta-c-v1.3.json`, `planta.js`):** os 4 pontos viraram uma curva suave de 25 pontos (3,46 → 25,77), 58 u de comprimento, inclinação média 0,44 (≈ 24°; o limite de movimento continua 0,78), faixa plana de 10 u (`RAMP_HW` 4 → 5) e pátio plano a 24 u diante dos Propileus (antes terminava a 22 u, 2 u abaixo do platô, depois de uma curva fechada em (8,84)). A via Panatenaica e a `acropole_topo` foram refeitas sobre o mesmo traçado: a subida continua a via. Largura livre medida ao longo do eixo: 7,5 a 13 u.
**Recinto (`acropole.js`):** muralha baixa (1,9 u) na borda do platô, com colisão, aberta só no pátio dos Propileus (ligada à ala norte dos Propileus e ao bastião de Nice). Sem ela, a borda suave do platô era caminhável por fora.
**Peças (tudo procedural, sem GLB novo; não existe modelo de Partenon no acervo):** Propileus com 6 colunas dóricas na fachada, frontão, alas sólidas e passagem de 8 u (livre, com 6 colunas jônicas de colisão pequena); Partenon com 3 degraus, 8 × 17 colunas, cela, pórtico e **porta leste visível** (vão escuro com moldura dourada), piso alinhado ao interior existente; Erecteion **em obras** (hipótese: obras retomadas em 421 a.C., paradas em 413; fundação, paredes parciais, blocos, andaimes e guindaste); Pandroseion murado com portão ao sul e a oliveira dentro; bastião e templo jônico de Atena Nice; Atena Promacos de bronze (só formas simples); **Grande Altar** em (82,65) com área ritual livre de ≈ 200 u² a leste (x 83–97, z 58–72).
**Duplicatas removidas:** `cidade.js` não monta mais Propileus, oliveira e as caixas dos 6 lotes da Acrópole (`MONTADAS_FORA`); a oliveira existia nos dois módulos. A sacerdotisa foi afastada para fora do muro (`atena.js`); textos, perguntas e interior do Partenon não mudaram.
**Procissão (só espaço, nada implementado):** corredor livre de 9,4 u (menor ponto, junto da Promacos) entre o pátio dos Propileus e o altar, ao longo de z ≈ 74; nenhum colisor na área ritual; a porta do Partenon (x = 100) fica do outro lado, ao sul.
**Ficou de fora:** Brauronion, Arrefórion, Zeus Polieus, Pandion, templo antigo de Atena, degraus visuais na rampa (a rampa é superfície contínua), teto da passagem dos Propileus. Incluir quando houver pedido e tempo.

## D-042 — Riqueza gráfica recuperada do Nikos 1.0 (Fase 6.3B) (30/11/2026)
Pedido do professor, depois de uma auditoria que achou perdas visuais na migração. Sem modelo novo, sem mudar a Planta C, a movimentação, a câmera, o interior do Partenon, as missões e os diálogos. Código novo: `js/mundo/acropole-ornatos.js` (texturas pintadas e faixas) e mudanças em `acropole.js`. Capturas antes/depois em `docs/img/acropole/` (`antes-*`, `depois-*`, `nikos1-*`).
**Recuperado (portado de `jogos/nikos/index.html`, "RODADA 3"):** `relief()`, `horse()`, `canvasTex()` (texturas `DORIC`, `PROCESSION`, `MEANDER`) e `band4()` (virou `Faixas.quatro`: as faixas de uma textura saem numa malha só); `pedimentStatues()` (nove figuras coloridas em cada frontão, Atena com elmo e lança ao centro) e `acroterion()` (palmetas douradas, nas pontas e no ápice).
**Partenon:** tríglifos azuis e métopas vermelhas com combates, meandro dourado sob o telhado, friso das Panateneias no alto da cela (quatro lados), tímpano azul com as estátuas sobre um geison, acrotérios, anéis vermelho e azul nos capitéis das 46 colunas, folhas de madeira da porta abertas para fora com verga e cravos dourados (o vão escuro continua sendo a entrada).
**Atena Nice:** cela aberta para leste com a estátua de culto de madeira (sem asas, elmo numa mão, romã na outra), volutas azuis nas oito colunas, entablamento com friso **próprio** (textura `NICE`: assembleia de deuses a leste, combate de gregos nos outros três lados; não é a procissão do Partenon; é hipótese inspirada no friso real, não cópia dele), meandro, tímpano azul e acrotérios.
**Propileus:** tríglifos e métopas e meandro na fachada, tímpano azul, acrotérios, anéis nos capitéis e **cobertura da passagem** (laje com forro azul). Para não atrapalhar a câmera, a cobertura é uma malha à parte, **sem colisão e fora dos oclusores**, e fica translúcida (25%) com Nikos embaixo, como os telhados da Ágora (D-034, D-038). A circulação não mudou (mesmas colisões; passagem de 8 u).
**Atena Promacos:** a figura humana do jogo (`criarFigura`) em bronze sobre o pedestal, com elmo, penacho, lança com ponta e escudo redondo, fundida numa malha (`fundirMalhas`). Substitui os cilindros soltos.
**Descartado, com motivo:** (1) `addPediment()` do Nikos 1.0, estátuas cinzentas por cima das coloridas: era duplicata; ficou só o conjunto colorido. (2) Telhado de telhas vermelhas do Nikos 1.0: o Partenon tinha telhas de mármore; o telhado continua branco. (3) Portas fechadas de bronze do Nikos 1.0: aqui a entrada precisa parecer aberta e reconhecível. (4) Procissão no friso da Nice. (5) Escultura em relevo detalhada no friso: são desenhos de canvas pequenos, como no original, sem ambição arqueológica. (6) Cobertura opaca da passagem dos Propileus (atrapalharia a câmera).
**Custo medido (mesmo método, `renderer.info` depois de `desenhar()`, 1366 × 768, antes = commit `b2f03bf`):** chamadas de desenho 132 → 131 (porta do Partenon), 43 → 46 (Propileus), 52 → 52 (altar), 58 → 58 (Nice); triângulos 206 mil → 218 mil, 180 mil → 190 mil, 181 mil → 191 mil, 182 mil → 194 mil (≈ +6%, quase todo nos frontões, nos anéis das colunas e na Promacos). **FPS não medido** (painel do navegador oculto).

## D-043 — Ágora: lote de paridade 1 (01/12/2026, branch `nikos-2-paridade`)
**Recuperado do Nikos 1.0, sem asset novo:** Hefesteion (friso dórico, meandro, estátuas e acrotérios nos frontões, anéis das colunas, portas) e quadros de Maratona em canvas (`agora-ornatos.js`); Casa da Moeda, Prisão, mesa do cambista, barracas de azeite e de vinho, braseiros das portas da Tólos e da Heliaia (`agora-predios.js`). Fumaça no altar dos Doze Deuses e guirlandas nos altares.
**Posições provisórias (a decidir pelo professor, Planta C intacta):** Casa da Moeda em (6,5; −11,5), de frente para o oeste; Prisão em (−77; 16), grade para o leste. A Planta C só tem as reservas `mint` e `prison`, sem lote. Constantes no topo de `agora-predios.js`.
**Fora deste lote:** cambista, trabalhador da Casa da Moeda, armeiro (sem lote), cartões `moeda`, `prisao`, `banco`, `azeite` e `vinho` (lote 2, personagens e atividades). Prisão é fechada (só se vê por fora, como no original).
**Verificação:** `tests/fumaca.js` 160 de 160; paredes bloqueiam, frente da Casa da Moeda livre; capturas feitas na Casa da Moeda e na Prisão. FPS e custo de desenho **não medidos**; teclado físico e celular não testados.

## D-044 — Ágora: lote de paridade 2, pessoas e atividades (01/12/2026, branch `nikos-2-paridade`)
**Recuperado do Nikos 1.0 (sem asset novo; mesmo sistema de NPCs, corpo animado cortado fora da tela):**
- Vendedores de azeite e de vinho (o de vinho não existia no original: a barraca não tinha vendedor; criado porque o cartão `vinho` o pede), cambista e ajudante, trabalhador da Casa da Moeda batendo a prata (martelo no braço) com a conversa `t_mineiro`.
- Sócrates e o general (roda de quatro, conversa completa baseada no *Laques*, com a pergunta a Nikos), sofista com três alunos numa plataforma de pedra, senhor com o escravizado que leva a ânfora, dois arqueiros citas com a corda vermelha.
- 43 pessoas andando (22 cidadãos e mulheres, 9 escravizados que seguem os senhores, 6 clientes do mercado, 5 mulheres com hídria, 1 hoplita de patrulha com elmo, couraça, escudo e lança). Andam só por linha livre de colisão, param perto de Nikos.
- 9 cartões novos (azeite, vinho, cambista, Casa da Moeda, prisão, senhor e escravizado, Sócrates, sofista, corda vermelha), o cartão do hoplita que acompanha a pessoa, e a moeda para examinar (`moeda_tocar`).
**Fora deste lote:** ânfora para segurar (`anfora_tocar`: exige objeto na mão de Nikos, sistema já funcional), compras e bolsa de óbolos, armeiro (sem lote), ator (Acrópole), assembleia e a votação do ostracismo, júri e klerotério (atividades).
**Posições:** todas escolhidas na Planta C, em chão livre (`canStand`); Sócrates (−30; −6), sofista (−46; −34), senhor (−24; −12), citas (−40; 27,5 e 33,5). Alcances de cartões e conversas não se sobrepõem (teste).
**Desempenho:** população **não foi reduzida**. A única otimização nova é a distância: quem está a mais de 55 u de Nikos ou fora da tela continua andando, mas não é desenhado nem animado. Cada pessoa animada custa cerca de 6 chamadas de desenho; com 35 a 37 delas na tela (vista geral da praça) a ágora chega a ~430 chamadas na vista geral e ~290 no centro (sem elas: ~240 e ~150). FPS real **não medido**; notebook escolar, teclado físico e celular não testados.

## D-045 — Ágora: lote de paridade 3, atividades e conteúdo pedagógico (01/12/2026, branch `nikos-2-paridade`)
Conferido contra o código do Nikos 1.0 (`PLACES`, `buy`, `kleroterion`, `trialDialog`, `offerZeus`, `socDialog`, `citizenChoices`, `clock`). Tudo entra como **ação do cartão do lugar** (botão principal da última tela, `ACOES` em `missao/agora-atividades.js`), como o `act` do original; sem minijogo novo.
**Migrado:** bolsa de óbolos (12 no começo; 1 dracma = 6 óbolos; HUD no canto, `ui/bolsa.js`); compras (vaso 4, azeite 3, pão 1, peixe 2; cada produto uma vez; sem moedas, avisa); sorteio no klerotério (40 plaquinhas numa malha instanciada, uma acende por vez, a de Nikos fica dourada); cartão "Sorteio de cidadãos" (sorteia de novo); julgamento da oliveira sagrada com relógio de água, voto Culpado/Inocente e apuração 312 × 189; oferenda a Zeus (fogo, fumaça e bolo no altar); ânfora para pegar e examinar (fica ao lado de Nikos); cartão "Quem pode entrar na assembleia?" (compara quatro pessoas); avisos de descoberta Azeite, Vinho e Moedas. Bolsa, produtos e atividades feitas vão no mesmo salvamento das descobertas.
**Dependências registradas (outra região):** a **oferenda a Zeus só aparece depois da assembleia, que é na Pnyx** (no original `S.assembly`); o gancho é `feito('assembleia')` (nenhum código a marca ainda; o teste a marca à mão). Assembleia, bema, votação da guerra e Nícias na tribuna ficam com a Pnyx. Teatro e ator: Acrópole.
**Sem nada a migrar:** ostracismo. O original só tem o cartão informativo "Cacos do ostracismo" (já migrado); não existe votação.
**Fora do escopo/ainda ausente:** missão de Hermes mantém o troco e a bolsa próprios (1 dracma narrado), sem ligar à bolsa nova; "O mistério das hermas" (capítulo posterior do original); roteiro guiado do professor, Caderno de descobertas e "Para onde olhar?" (interfaces do modo professor, ainda sem painel).
**Verificação:** `tests/fumaca.js` 166 de 166 (7 novas verificações: compras, sorteio, julgamento, Zeus, ânfora e direitos, salvamento). FPS não medido; teclado físico e celular não testados.

## D-046 — Ágora: auditoria final de paridade (01/12/2026, branch `nikos-2-paridade`)
Comparação item a item com o Nikos 1.0 em [PARIDADE-AGORA.md](PARIDADE-AGORA.md). Recuperado nesta etapa: nove hermas detalhadas (eram três) e o **mistério das hermas**; **armeiro** (oficina do 0 A.D., ferreiro, aprendiz, panóplia e preço); marco da ágora com inscrição e bacia; estacas dos Epônimos; espada dos Tiranicidas; pedras da praça; bancos de mármore; taças da Tólos; edifício `market`, caixotes e sacos; toldo de pano com franja e mercadoria nas barracas; carregador com carrinho, homem com burro e cão.
**Assets (D-004, só leitura, os mesmos do Nikos 1.0, licença 0 A.D. em `modelos/0ad/LICENCA-0AD.txt`):** `0ad/ferreiro.glb`, `0ad/carga.glb`, `0ad/handcart.glb`, `0ad/donkey.glb`, `0ad/dog.glb`, `0ad/agora0ad.glb` (nó `market`, já carregado pela ágora) e `lowpoly/marble_bench.glb`. Nenhum arquivo copiado. O professor pediu "recuperar o que ainda falta do original".
**Posições novas escolhidas na Planta C (sem alterá-la):** armeiro (−86; −24), edifício do mercado (≈ 8; −30), nove hermas em fila de x −52 a −40 (z −68,6), cartão do mistério (−38; −66,6).
**Diferenças aceitas e dependências:** ver PARIDADE-AGORA.md (chão e vegetação do original, dia e noite, assembleia na Pnyx, modo professor).
**Testes:** 168 de 168. Custo de desenho subiu (centro 340, vista geral 456 chamadas); FPS real não medido.

## D-047 — Cerâmico: paridade, lote 1 (01/12/2026, branch `nikos-2-paridade`)
Recuperado do Nikos 1.0, com a mesma mecânica dos cartões da Ágora (cartão do lugar + ação): **13 cartões** (casa, tear, fuso, pano, crianças, pátio, cozinha, despensa, oficina, Dípilo, mensageiro, taverna, jantar), com o nome da região "Cerâmico" no quadro; detalhes da casa de Nikos (azeitonas, pão, vasinho, lamparina, esteira, banquinhos); **jantar da família** (mesa baixa, mãe, irmã e avô sentados, lamparina acesa, perguntas e libação a Héstia; sem a Pnyx, a mãe ouve o relato genérico do original); **taverna** do bairro com o jogo de **astrágalos** em três rodadas; **mensageiro** (hemeródromo) correndo pela estrada do Dípilo. O texto do cartão do Dípilo descreve o portão de pátio de 415 a.C. (D-033) e **continua proposto, aguardando o professor** (HANDOFF-CERAMICO, seção 6, item 1).
**Correção feita ao fechar o lote:** o cartão do pátio ficava dentro do alcance do avô (a missão ganha dos cartões), então o teste abria o diálogo do avô no lugar do cartão e avançava a missão, derrubando as verificações seguintes. O cartão foi para (1,0; −3,8) da casa, fora do alcance do avô; nenhuma regra de prioridade mudou. No jogo, o pátio só podia ser lido depois da primeira etapa da missão.
**Testes:** `tests/fumaca.js` **172 de 172** (1366 × 768, página recém-aberta; a escolha de vozes salva em `nikos2Voz` de uma rodada anterior faz falhar "Vozes começam desligadas": limpar o `localStorage` antes). FPS e custo de desenho do bairro **não medidos**; teclado físico e celular não testados. Nada enviado ao GitHub.

## D-048 — Cerâmico: casas nas frentes de rua, Planta C v1.4 (01/12/2026, branch `nikos-2-paridade`)
**Decisão do professor (lote 2, 01/12/2026):** recortar lotes só nos quarteirões do caminho (Dípilo, casa de Nikos, praça das Oficinas), como na D-035; todos os 17 quarteirões ficaram para depois.
**Planta C v1.4** (`data/planta-c-v1.4.json`; `js/config.js` aponta para ela; a v1.3 e a v1.2 ficam intactas): em cinco quarteirões (`block_010`, `019`, `031`, `050`, `051`) um recorte de 7 u de fundo na frente de rua, com 1 ou 2 lotes de 7 × 7; campo novo `kerameikos_lots` ({block, x, z = meio da frente, f = para onde a frente olha}) e revisão `PC-1.4` em `lab_revisions`. As áreas dos envelopes caem de 49 u² por lote e o resto do desenho não muda. Total: **7 casas novas** + 4 da praça = 11.
**Como os lotes foram escolhidos** (script feito fora do repositório; critérios): frente de pelo menos 11 u voltada para a rua; recorte inteiro dentro do quarteirão, sem cruzar outra aresta, longe das estruturas, com pelo menos 3 u de quarteirão sobrando atrás; frente livre até 6 u (sem o Erídano a menos de 4,5 u, sem outro quarteirão); no máximo 45 u do percurso Dípilo → casa de Nikos → praça das Oficinas. Isso tirou os quarteirões `020` e `034` (o rio ficava na frente das portas e o `034` ficava com um fio de parede atrás) e os quarteirões `010`, `051`, `031` ficaram com 1 lote cada.
**Código** (`mundo/ceramico.js`): as casas giram com a frente de cada lote (não só 0° ou 90°), com colisão e caixa da câmera giradas junto. Cada casa troca pela distância até Nikos (50 u): perto, a casa do 0 A.D.; longe, um bloco simples (uma malha instanciada). As casas de perto são instâncias de poucos modelos: **no máximo 24 chamadas de desenho, sejam quantas casas forem**. Antes, as casas só apareciam perto da praça das Oficinas.
**Ficou de fora:** oficinas (o kit do 0 A.D. só tem as quatro casas `houseA` a `houseD`); casas nos demais quarteirões do Cerâmico; interior das casas; muro externo e fosso do Dípilo.
**Testes:** `tests/fumaca.js` **174 de 174** (1366 × 768, página recém-aberta; 2 novos: o fundo de cada casa nova toca o quarteirão do lote, e de 3 u da frente Nikos anda até a porta de cada casa das ruas). As verificações das casas passaram a valer para 11 casas giradas. FPS e custo de desenho **não medidos**; teclado físico e celular não testados. Nada enviado ao GitHub.

## D-049 — Cerâmico: correções da oficina de cerâmica (lote 3, 01/12/2026)
**Decisão do professor (01/12/2026):** as 11 casas do lote 2 estão aprovadas; seguir com o lote 3, as correções comprovadas da auditoria da oficina (HANDOFF-CERAMICO, seção 6, item 3).
**Corrigido:** (1) o vaso feito agora vai para a **prateleira**, como o texto dizia (no andar de cima, no lugar livre), e o aviso diz "na prateleira"; antes aparecia no torno. (2) O mestre **paga de verdade 3 óbolos na bolsa** (`receber` em `sistemas/descobertas.js`); só uma vez por jogo salvo (atividade `vaso`); um segundo vaso vai para a prateleira sem novo pagamento, e o texto diz isso. (3) A hídria usa a peça `Vase_Wide` (de duas alças, a mais próxima de uma hídria no conjunto); antes usava `Amphora_Lidded`, que é uma ânfora com tampa. A kílix continua com `Bowl_1` (o conjunto não tem uma taça de pé com duas alças). (4) Banco sob o mestre e sob o menino e **pés na prateleira** (antes ficavam no ar). (5) `rearmarOficina()` deixa a atividade pronta de novo; o teste da oficina agora pode rodar duas vezes na mesma página.
**Limite que continua:** o teste inteiro ainda não repete na mesma página por causa da ânfora da Ágora e da escolha de vozes (efeitos guardados fora da oficina).
**Testes:** `tests/fumaca.js` **176 de 176** em página recém-aberta (2 novos: óbolos na bolsa e vaso na prateleira; rearmar). FPS e custo de desenho não medidos; teclado físico e celular não testados. Nada enviado ao GitHub.

## D-050 — Dípilo: fosso seco e muro de proteção, Planta C v1.5 (lote 4, 01/12/2026)
**Pedido do professor (01/12/2026):** "muro e fosso do Dípilo", priorizando conteúdo e fidelidade histórica; medir FPS e chamadas de desenho **só quando o Cerâmico estiver integralmente concluído**, não a cada lote.
**O que a fonte diz** (Theocharaki 2011, *Hesperia* 80, pp. 71-156, texto lido na íntegra do PDF): a muralha de Temístocles foi reforçada por um **fosso**, na construção ou logo depois, com uma estrada de ronda por fora, de início do séc. V, entre o Dípilo e a Porta Sagrada; trechos do fosso foram achados entre as duas portas, a leste do Dípilo e em Dipylou 5-7-9. O **muro de proteção** (proteichisma) mais antigo documentado está **diante da torre oeste do Dípilo**, na 2ª metade do séc. V (as obras da "fase 2" são atribuídas ao tempo de Nícias, 421-416 a.C., depois do terremoto de 426). O fosso com **água** é só uma proposta de Gruben, não confirmada por outras escavações; a ampliação do fosso e o muro de contenção externo são do tempo de Cônon (c. 395-391 a.C.), **posteriores a 415 a.C.**, e por isso não foram feitos. A Wikipédia (Knigge) dá o muro a cerca de 6 m da muralha (a altura de 8 m que ela cita é da reconstrução helenística).
**Planta C v1.5** (`data/planta-c-v1.5.json`; `js/config.js` aponta para ela; v1.4 e anteriores intactas): só um campo novo, `gates.dipylon.outworks` (fonte, `fosso` e `proteichisma`), e a revisão `PC-1.5`; nenhum polígono muda. Medidas em unidades do jogo (comprimidas): fosso seco a 13,5 do eixo da muralha para fora, 5 de largura, 1,7 de fundo, talude de 1,6, de d = −31 a +33 ao longo da muralha; muro de proteção a 8,3 do eixo (6 da face da muralha), 1,6 de espessura, 4,2 de altura, de d = −24 a −9,5 (só diante da torre oeste). **Largura, profundidade e altura não vêm de medida publicada: são estimativas para o jogo.**
**Código:** `planta.js` calcula o fosso (`FOSSO`) a partir da muralha e das estradas: onde uma estrada o cruza, o código deixa uma **passagem de terra** (hoje uma, de 16 u, para as estradas da Academia e do cemitério); o relevo visual (`Hv`) é cavado e o fundo fica de terra escura; `colisao.js` não deixa Nikos entrar (`emFosso`; como o rio, não vira colisor, então a câmera não é afetada). `ceramico.js` desenha o muro de proteção (`PROTEICHISMA`) com colisão e deixa o corredor de ronda livre entre ele e a muralha. O cartão do Dípilo ganhou um parágrafo sobre o fosso seco e o muro (texto do cartão continua **proposto, aguardando o professor**).
**Ficou de fora:** o fosso e o muro no resto do contorno da muralha; o muro de contenção do fosso (tempo de Cônon); a água no fosso.
**Testes:** `tests/fumaca.js` **183 de 183** (7 novos: fosso, profundidade, Nikos não entra, estradas atravessam, andar pela estrada da Academia, muro bloqueia, corredor livre). FPS e custo de desenho **não medidos** (por decisão do professor, ficam para o fim do Cerâmico); teclado físico e celular não testados. Nada enviado ao GitHub.

## D-051 — Cerâmico: oficinas do 0 A.D. e gente do bairro (lote 5, 01/12/2026)
**Pedido do professor (01/12/2026):** seguir com o que falta do Cerâmico; a quantidade de 11 casas (D-048) ficou aprovada e **não muda**. Do Nikos 1.0, ainda faltavam as oficinas do 0 A.D. ("oleiros e ferreiros perto do Cerâmico", modelo `workshop` de `bairros.glb`) e a gente nas ruas.
**Oficinas** (`mundo/ceramico-gente.js`, `OFICINAS`): três, com 9 u no lado maior, fora da muralha e depois do fosso, às margens das estradas da Academia e do cemitério, cada uma com a frente virada para a estrada mais próxima (o oleiro e o ferreiro se instalavam fora das portas, perto do Erídano; o original as sorteava). Posições escolhidas na Planta C v1.5 em terreno livre (sem quarteirão, estrada, rio, fosso ou casa, com folga de 5,5 u); a terceira saiu de um ponto espremido entre as duas estradas. Uma instância por parte do modelo (poucas chamadas de desenho), colisão por oficina, caixa da câmera menor que a colisão (a câmera deu um salto de 3 u quando Nikos contornava a oficina). Somem a mais de 110 u. **Assets:** `0ad/bairros.glb` (já usado pelo Nikos 1.0, só leitura, mesma origem e licença do 0 A.D.; nenhum arquivo copiado).
**Gente:** seis trabalhadores (dois por oficina, um bate no ferro e o outro segura um vaso) e dez passantes que vão e voltam por trechos das estradas (a das Oficinas em dois pedaços, a da casa de Nikos, a do cemitério e a da Academia); andam só por onde Nikos pode pisar (`canStand`), param quando Nikos chega perto e só são desenhados a menos de 60 u. Os do original eram "walkers" sorteados na cidade toda.
**Ficou de fora:** armazéns (`storehouse`) e santuários (`shrine`) do original, que são da cidade inteira e não só do Cerâmico; luz de ponto do forno; salvar o vaso feito no jogo salvo; oleiros do mercado da Ágora (já na D-044); nomes e texto do Dípilo (aguardam o professor).
**Testes:** `tests/fumaca.js` **188 de 188** (5 novos: oficinas montadas, bloqueio e frente livre, frente para a estrada, chegar a pé do portão do Dípilo até cada oficina pela passagem do fosso, passantes andando sem pisar onde Nikos não pode). O teste da estrada da Academia agora anda pelo eixo da estrada (antes ia em linha reta e esbarrava numa oficina) e os testes novos devolvem Nikos ao ponto de partida. FPS e custo de desenho **não medidos** (ficam para o fim do Cerâmico, por decisão do professor); teclado físico e celular não testados. Nada enviado ao GitHub.

## D-052 — Cerâmico fechado: nome do Dípilo e Erídano na Porta Sagrada (01/12/2026)
**Decisão (o professor deixou a escolha com o Claude, 01/12/2026), por fidelidade histórica e pelas regras da pasta:**
1. **Nome do portão:** em 415 a.C. o portão se chama **Portas Triásias**; o nome Dípilo ("portão duplo") só aparece no séc. III a.C., na reconstrução com dois portões em série (fonte secundária: Knigge 1988, via Wikipedia "Dipylon"; **a conferir** na bibliografia primária). O rótulo do mapa passa a **"Portas Triásias (Dípilo)"** (o aluno acha o nome dos livros) e o cartão passa a **"As Portas Triásias, o futuro Dípilo"**, com o texto reescrito para o portão de pátio de 415 a.C. (duas passagens lado a lado), mais o parágrafo do fosso seco e do muro de proteção (D-050). O texto do original (`ceramico-textos.js`, "dois portões, um atrás do outro") **não é usado**: descreve a forma tardia; ele fica no arquivo como referência.
2. **Erídano e Porta Sagrada: o rio não muda.** A fonte secundária diz que o rio passava pela própria Porta Sagrada; na Planta C ele cruza a muralha 12 u ao sul dela (com arcos, D-037). A Planta C é a referência cartográfica e não se redesenha Atenas sem decisão do professor (regra 6 desta pasta). **Diferença conhecida e aceita**; reabrir só se o professor pedir.
**Cerâmico fechado** (D-032 a D-052): oficina e atividade do vaso, Portas Triásias com pátio, fosso e muro de proteção, 11 casas, 3 oficinas do 0 A.D., taverna, mensageiro, jantar, 13 cartões, trabalhadores e passantes. Pendências do bairro que **não** impedem fechá-lo: ver HANDOFF-CERAMICO, seção 0 (parte "Fechamento").
**Testes:** `tests/fumaca.js` 188 de 188. Nada enviado ao GitHub.

## D-053 — Pnyx I: arquitetura, vida política e três debates jogáveis (01/12/2026, branch `nikos-2-paridade`)
**Pedido do professor** ("Nikos 2.0 — Implementação da Pnyx I", cinco lotes, push na branch autorizado). Detalhes e comparação com o original em [HANDOFF-PNYX.md](HANDOFF-PNYX.md).
**Planta C v1.6** (`data/planta-c-v1.6.json`; `js/config.js` aponta para ela; v1.5 e anteriores intactas): campo novo `pnyx_i` (bema em −94,4; 64,4; subida para sudoeste; nível 5; declive 0,26; área elíptica; terraço de 6,5 u; acesso oriental) e revisão `PC-1.6`. Nenhum polígono, rio ou estrada muda, e a colina da Pnyx (centro −110; 80, raios 33 × 46, altura 14) fica como estava. O relevo é trabalhado só dentro da elipse (corte máximo 4,5 u, aterro máximo 1,2 u sobre o natural): `Hg` e `Hv` coincidem e nenhum declive passa de 38° na área trabalhada. A estrada Ágora–Pnyx entra pela abertura do muro de contenção; a das Muralhas Longas não ganhou nenhum bloqueio.
**Pnyx I, não III:** encosta de terra batida, muro de contenção, bema modesta (as peças do original), banco dos prítanes. Fora: tribuna monumental, grande muro semicircular e estoa (posteriores a 415 a.C.). A forma exata é **hipótese** apoiada em Kourouniotes e Thompson (1932); a imagem de IA do professor não foi usada como planta.
**Conteúdo:** multidão de 254 cidadãos instanciada (reaproveitado o sistema do original; corredores livres nas estradas e vaga para Nikos), 6 oradores (geral, arauto, Nícias, Alcibíades e dois dos debates), 6 prítanes, escriba com tábua, 3 cartões, arco decorativo ao fundo.
**Assembleia:** uma só mecânica para três reuniões: **Sicília** (fato histórico, Tucídides VI; o resultado histórico vale seja qual for o voto de Nikos; nota sobre as duas assembleias que o jogo condensa) e, como **única ampliação autorizada**, **trigo** e **ponte** (simulações, marcadas como tais, sem "certo" nem "errado"; a multidão decide). Dá para revisitar e escolher outra reunião; o último voto vale. `feito('assembleia')` só é marcado pela Sicília e destrava a oferenda a Zeus; o jantar da família conta o voto de Nikos (ou diz que ele ainda não foi).
**Diferença aprovada pelo professor:** o relógio de água **não** entra como instrumento habitual da assembleia (o jarro de bronze e a urna do original ficaram de fora); o primeiro quadro diz "alguns milhares" em vez de 6.000.
**Não feito:** desempenho (FPS, chamadas de desenho), teste humano e celular, sons e dia e noite. **Testes:** `tests/fumaca.js` **229 de 229** (188 anteriores + 41 novos).

## D-054 — Paridade gráfica dos personagens (01/12/2026, branch `nikos-2-paridade`)

**Autorização:** “ok recupere”, após a auditoria de paridade sobre `1b2e5e0`. Escopo: personagens das regiões já migradas e sistemas de animação diretamente envolvidos.

- Nikos recebe o mesmo corpo Quaternius do original, com materiais próprios e silhueta presa ao esqueleto. O sistema recupera repouso, caminhada, trote, corrida e cadência por velocidade. Na Pnyx, o gesto do voto funciona com o corpo animado e com o procedural.
- O hoplita de patrulha usa elmo, escudo e lança do 0 A.D. nos ossos correspondentes, com as medidas do original. A couraça continua procedural. A troca ocorre somente com o conjunto carregado. O escudo simples do hoplita da conversa continua como no 1.0.
- Foram recuperados a variedade de cabelo, gorros, a opção de calças procedurais, a forma dos recipientes e a pose de carregamento. A pintura da hídria é gerada a partir do código do 1.0. A multidão da Pnyx recupera as dobras das túnicas com a geometria original, na disposição da Planta C.
- Os modelos e as texturas compartilhados são lidos da pasta estável. A recuperação não introduz arquivos de asset. Palestra, teatro e Pireu continuam no cronograma de migração regional.

## D-055 — Cerâmica e decoração nas regiões já migradas (01/12/2026)

Origem: solicitação do professor para recuperar o conteúdo identificado na segunda auditoria, após a Pnyx e a correção da Panatenaica. Na Ágora entram a pintura dos cinco vasos, as cinco peças do chão da barraca, as taças da Tólos, o conjunto de queijo e mel com a vendedora, os braseiros, os objetos de escrita, a lira, a ânfora decorativa e a prensa com o trabalhador. A localização dos elementos acrescentados foi adaptada à Planta C.

Na Casa: pinturas no vaso do portão e na mesa, piso e tapete com as texturas originais, varal com tecidos estáticos, tripé, potes e árvore em vaso. Na taverna: taças sobre as mesas. Na oficina: a composição da prateleira foi verificada de perto e continua usando o conjunto original. Galinhas, porco e cão usam os modelos compartilhados com deslocamento ambiental simples.

Pomares e bosques reutilizam as geometrias de oliveira e cipreste nas posições da Planta C. Foram acrescentados exemplares dos modelos de oliveira, loureiro e mato. Os GLBs e as texturas embutidos são lidos da página original como dados, sem executar seus scripts nem duplicar os arquivos.

## D-056 — Mercadorias da Ágora e vaso da oficina (01/12/2026)

Recuperadas as mercadorias de pão, mel, peixe, mexilhão, frutas, legumes, uvas e cestos de azeitonas dos conjuntos originais, com posições adaptadas à orientação das barracas na Planta C. As peças usam os arquivos compartilhados. A padaria e a peixaria mantêm a mercadoria procedural enquanto o conjunto carrega ou se uma peça falhar.

A oficina guarda forma e técnica do último vaso no mesmo salvamento da missão. Ao continuar, o modelo volta à prateleira. A recompensa de três óbolos continua limitada ao primeiro vaso da partida. Partidas antigas conservam a recompensa registrada e aceitam refazer o vaso quando não há forma salva. O forno recupera uma luz quente local que acompanha a chama.

## D-057 — Acrópole: cartões e oração a Atena recuperados (02/12/2026, branch `nikos-2-paridade`)

Comparação com o Nikos 1.0: a arquitetura da Acrópole do 2.0 já superava a do original (D-041, D-042), mas faltavam os quatro cartões do lugar (subida, Propileus, Erecteion em obras, Atena Prómacos e o Partenon) e a oração a Atena, a ação que fecha a sequência depois da oferenda a Zeus. A oferenda mandava subir à Acrópole e lá não havia nada para fazer.

Recuperado: os quatro cartões, com os textos do original copiados por script, nos pontos da Planta C (início da rampa, pátio dos Propileus, ao sul do canteiro do Erecteion, no caminho da Procissão diante da Promacos) e a ação "Rezar a Atena", que só aparece depois da oferenda a Zeus (como no original, `S.zeus && !S.athena`); registra `feito('atena')`, levanta os braços de Nikos e manda voltar para casa. Nada na arquitetura, no relevo, na rampa, nas missões ou no interior do Partenon foi alterado. O dia e a noite (o pôr do sol do original) continuam para a etapa própria.

Acesso: verificado por busca de caminho que, sem a rampa dos Propileus, nenhuma célula do alto da Acrópole é alcançável (escarpas e recinto bloqueiam); o teatro, ao pé da escarpa sul, não dá acesso ao alto.

## D-058 — Teatro de Dioniso em 415 a.C. (02/12/2026, branch `nikos-2-paridade`)

Substitui as caixas de pedra de `cidade.js` por `js/mundo/teatro.js`, dentro da pegada 26 × 18 da Planta C v1.6 (85; 121). A Planta C não foi alterada.

**Configuração histórica (hipótese de trabalho, não planta arqueológica):** em 415 a.C. o teatro ainda não é o de pedra de Licurgo (c. 330 a.C.). Por isso: bancos de madeira sobre terraços de terra batida, com muros de pedra nas pontas (analemmata); orquestra de terra batida, com uma borda de pedra e o altar de Dioniso no centro; skené de madeira com cobertura plana de tábuas e o cenário pintado do original (Troia em chamas); duas alas laterais baixas de madeira (paraskénia, mantidas do original como hipótese, sem telhas). Não há tronos nem assentos de mármore, proscênio de pedra, estoa, monumento corágico nem nada romano.

**Relevo:** a escarpa da Acrópole fica a poucos passos do lote. A arquibancada (6 fileiras em semicírculo, voltada para o sul) é montada no chão plano e encosta na escarpa; as pranchas que a escarpa engole não são desenhadas nem recebem gente. Escada central de 2,4 u (as pranchas viram degraus; só as fileiras livres da escarpa). O resto da arquibancada, o altar, a skené, as alas e os muros bloqueiam; os acessos laterais (párodos) e a orquestra são caminháveis.

**Recuperado do 1.0:** os três atores mascarados (Hécuba ajoelhada, Taltíbio com bastão, Andrômaca), o tocador de aulo, o coro de 12 mulheres dançando em roda (muda de sentido a cada estrofe), 12 espectadores com corpo inteiro e a plateia instanciada, o ator que conversa (`t_ator`, seis telas), os loureiros e as oliveiras da entrada, o cartão do teatro e o cartão "Uma peça em cartaz agora". A peça "As Troianas" (8 telas e a pergunta final, textos copiados por script) usa câmera parada na arquibancada, esconde Nikos na plateia, destaca quem fala e devolve Nikos à beira da orquestra.

**Fora deste lote (pendências):** luzes das lamparinas (dia e noite), nome flutuante de quem fala, arquibancada com 6 fileiras (a escarpa limita; decidido pelo professor em 02/12/2026: a Planta C não será alterada para ampliá-la), (decididos pelo professor em 02/12/2026: o texto dos cartões passou de "círculo de pedra" para "círculo de terra batida", e as alas laterais ficam).

## D-059 — Acrópole, Teatro e Ágora: paridade, enriquecimento e densidade humana (02/12/2026, branch `nikos-2-paridade`)

Pedido do professor (02/12/2026): comparar Acrópole e Teatro com o Nikos 1.0, enriquecer os espaços vazios com fundamento histórico e dar mais vida à Ágora, que ficou pouco povoada depois da ampliação da praça na Planta C. Planta C v1.6, câmera, movimento, colisões dos prédios, missões, acesso pelos Propileus, oliveira no Pandroseion, corredor da Procissão e área ritual livre de colisores: inalterados.

**Comparação com o 1.0.** Acrópole: arquitetura, Prómacos, cartões e oração já estavam migrados (D-041, D-042, D-057). Faltavam as **lamparinas** do 1.0 (poste e bacia de bronze; `lampAt` diante do Partenon, da Nice e dos Propileus) e as duas da skené do teatro: recuperadas, só a forma (a luz acesa fica para o ciclo de dia e noite). O pórtico das Cariátides com 6 colunas do 1.0 continua fora por decisão (D-041: obra parada em 415, sem colunas). Teatro: tudo o que o 1.0 tinha já estava no 2.0 (D-058).

**Novo na Acrópole (`js/mundo/acropole-vida.js`):**
- Estelas com decretos em letras gregas em grade (estilo *stoichedon*; abertura ΕΔΟΧΣΕΝ, "o povo decidiu") e estátuas votivas de bronze (um cidadão, um jovem atleta com o disco) ao longo da Via Sagrada. Decretos e dedicatórias se acumulavam na Acrópole no século V (Hurwit, *The Athenian Acropolis*, 1999; IG I³).
- **Atena Hígia** de bronze junto da coluna sul do pórtico leste dos Propileus: a base assinada pelo escultor Pirro (c. 430 a.C.) continua no lugar; Plutarco, *Péricles* 13, liga a dedicatória à obra dos Propileus.
- **Memorial das Guerras Médicas**: tambores de coluna do Pré-Partenon e blocos de entablamento (tríglifos e métopas) do templo antigo embutidos na face externa da muralha norte, visíveis da Ágora (Hurwit 1999). Existiam desde a muralha de Temístocles/Címon.
- **Canteiro do Erecteion**: dois pedreiros com o cinzel, um carregador e o supervisor (*epistates*) com a tábua, nas pontas do canteiro (o cartão fica livre). As contas da obra (IG I³ 474–479, 409/8 a.C.) listam cidadãos, metecos e escravizados lado a lado; em 415 as obras estavam em andamento (hipótese de D-041).
- **Sacrifício no Grande Altar**: fogo e fumaça, a sacerdotisa, a jovem com o cesto (*kanoun*), um homem com a ovelha (`0ad/sheep.glb`, asset compartilhado já existente) e dois fiéis de braços erguidos, **sem colisor** (a área ritual continua livre). Dois visitantes vão e voltam pela Via Sagrada, um deles com um bolo de oferenda.
- Vazio justificado, não preenchido: o alto da Acrópole era rocha e lajes, sem árvores além da oliveira sagrada; o corredor da Procissão e a área ritual ficam livres.

**Novo no teatro (`js/mundo/teatro-vida.js`):** oferendas no altar de Dioniso (bolos, coroa de hera, taça) e, fora da arquibancada, uma vendedora de figos secos e nozes e um vendedor de vinho, sentados com os cestos: a plateia comia durante os espetáculos (Filócoro em Ateneu 11.464f; Aristóteles, *Ética a Nicômaco* 1175b). Nada posterior a 415 (sem pedra de Licurgo, monumento corágico ou proscênio). As lamparinas ficam encostadas por fora das alas: o párodo continua livre.

**Ágora (`js/mundo/agora-multidao.js` e `agora-passantes.js`):** contagem com o mesmo critério (pessoas paradas dentro da caixa x −80…10, z −62…18, mais todas as que andam): **antes 118 (73 paradas + 45 andando), depois 196 (131 + 65)**. Novas: 11 rodas de conversa diante do Pórtico de Zeus, do Bouleutério, da Heliaia (jurados com o bastão esperando o sorteio), do Pórtico Pintado e no meio da praça (quem fala muda a cada 3 a 7 s); 3 cidadãos lendo os avisos dos Heróis Epônimos; um casal no altar dos Doze Deuses; 7 fregueses diante das barracas; 4 vendedores sentados no chão (coroas de flores, alho e cebola, lentilhas, pão) com um freguês cada e galinhas à venda; um carregador com a ânfora junto da Estoa Sul; 14 pessoas que atravessam pelas vias Panatenaica e norte, nos dois sentidos (escravizados com ânfora, mulher com hídria, um trácio de gorro), e 6 que andam pela praça. Pontos escolhidos fora dos alcances de cartões e conversas (≥ 1,2 u), das estradas e das entradas.

**Problema corrigido:** os passantes da Ágora podiam cortar a quina de uma estátua ou barraca, porque `linhaLivre` não olha os primeiros 0,35 u do trajeto; agora o passo seguinte não entra em colisor retangular ou polígono (se entrar, o passante escolhe outro destino). Colisores redondos (pessoas, colunas) continuam ignorados, como antes.

**Custo:** pessoas novas usam o mesmo sistema (somem a mais de 90 u; corpo animado cortado fora da tela). Medição em `docs/TESTES.md`. FPS real não medido aqui (painel do navegador em segundo plano).

**Para aprovação do professor (não feito):** templo antigo de Dioniso Eleutério e o Odeão de Péricles junto do teatro (fora da pegada da Planta C), Brauronion e Calcoteca, pórtico das Cariátides, procissão animada, luzes acesas das lamparinas à noite, novos cartões sobre estelas, sacrifício e vendedores.

## D-060 — Ágora: textos com ressalvas históricas e setores novos do mercado (02/12/2026, branch `nikos-2-paridade`)

Origem: pacote `NIKOS-2-AGORA-TEATRO-ACROPOLE` (02/12/2026), avaliado item a item contra o jogo atual. O professor aprovou ("Sim, comece") os itens 1 (textos) e 2 (mercado) da ordem proposta. Planta C v1.6 (= v1.5 + Pnyx I) inalterada; nenhum prédio, via, acesso, colisão de prédio ou ponto de missão mudou de lugar.

**Textos (só acréscimos; nada do texto do 1.0 foi apagado, exceto a frase das cariátides):**
- Bouleutério: nota de que é o Conselho novo, considerado pronto em 415 a.C. (AG-01, adaptação autorizada); o antigo passou a guardar os documentos.
- Heliaia: nota de que a identificação do tribunal na Ágora é discutida (escolha do jogo).
- Casa da Moeda: nota de que o prédio é do fim do século V a.C., talvez posterior ao tempo de Nikos.
- Julgamento: o voto continua com pedrinhas (procedimento do século V, Aristófanes, *Vespas*); nota sobre os discos de bronze de eixo oco e maciço, posteriores (AG-02 usado só como explicação, sem mudar a mecânica).
- Sorteio de cidadãos: a plaquinha (*pinákion*) com nome, pai, demo e letra de Α a Κ, marcada como adaptação de um sistema descrito no século IV (AG-03).
- Erecteion (Acrópole): "As colunas em forma de mulher se chamam cariátides" passou a "o projeto prevê... que ainda não foram colocadas" (o pórtico não deve aparecer como pronto em 415).
- Klerotério de pedra: mantido como no 1.0, com a nota que já tinha (decisão do professor, 02/12/2026).

**Mercado (`js/mundo/agora-multidao.js`, função `setores`):** livros (rolos de papiro) na ponta leste do Pórtico Pintado; perfumes (alabastros e aríbalos) e tecidos, couro e sandálias entre o mercado e a Casa da Moeda; barbearia entre o Pórtico de Zeus e o Pórtico Pintado; sapataria junto do canto sudoeste (perto da Tólos, onde se achou a oficina de um sapateiro, talvez a de Simão: hipótese); fiscal dos pesos e medidas com a balança diante das barracas; jovens desenhando o mapa da Sicília na areia (Plutarco, *Nícias* 12 e *Alcibíades* 17, fonte tardia: ambientação, P); um adivinho lendo profecias para dois ouvintes (Tucídides VIII, 1). A posição das bancas é direção de arte (P), não planta arqueológica. Peças em lote único (Batch), sem colisor novo além das pessoas; pontos fora dos alcances de cartões e conversas, das vias (≥ 1,5 u), das entradas e de outras pessoas.

**Centro aberto:** as duas rodas de conversa do meio da praça (D-059) foram tiradas e suas pessoas reaparecem nos setores (o pacote pede a área central livre, como a orchestra). Pessoas paradas do `MULTIDAO`: 58 → 71 (−6 do centro, +19 nos setores).

**Não feito nesta etapa (fica para a ordem aprovada):** marcos da Ágora (Afrodite Urânia, horoi, estelas, painéis e escudos da Estoa Pintada, dreno, plátanos, Strategeion), Teatro (templo antigo de Dioniso na pegada `dionysus`, Odeão reduzido, cartões) e Acrópole (Brauronion reduzido, cartões).

### D-060, etapa 3 — marcos da Ágora (02/12/2026; aprovado pelo professor: "Sim, siga")

Novo módulo `js/mundo/agora-marcos.js` (`construirMarcos`, chamado em `main.js` depois da multidão). Planta C inalterada; pontos livres medidos no jogo.
- **Pórtico Pintado — problema antigo corrigido:** os dois quadros de Maratona (Fase 7.1) ficavam em z −68, atrás da parede do fundo do modelo (face interna em z −65,1), e não apareciam para quem estava na praça. Agora há um quadro de Maratona, maior, encostado na parede (`PAREDE_POIKILE`, `agora-ornatos.js`), abaixo da viga da colunata (a parede só é vista até ~4,3 u). **Mudança em relação ao 1.0:** os dois quadros iguais de Maratona viraram um só; o tema continua, agora como o último dos quatro quadros de Pausânias (1.15).
- Três quadros novos, na ordem de Pausânias: Énoe (atenienses e espartanos), Amazonas (os atenienses de Teseu contra as amazonas) e Troia tomada (muralhas, fogo e os reis gregos), em canvas no estilo do quadro de Maratona. Reconstrução simples, não cópia das pinturas originais, que se perderam.
- Três escudos de bronze de Esfactéria (425 a.C.; Tucídides IV, 38; um deles achado na Ágora), pregados na parede nas pontas. Hipótese plausível: a data em que foram pendurados não é conhecida.
- Altar de Afrodite Urânia a oeste do Pórtico Pintado (−31; −69), com guirlanda e oferenda (Pausânias 1.14.7; altar achado em 1981).
- Dois horoi a mais, com a inscrição ΗΟΡΟΣ ΕΙΜΙ ΤΕΣ ΑΓΟΡΑΣ: canto sudoeste perto da Tólos (−72,5; 9,5), onde um marco foi achado no lugar, e acesso noroeste (−58; −72).
- Quatro estelas (textura de decreto da Acrópole, `texEstela` agora exportada): duas diante da Estoa Real e duas diante do Bouleutério.
- Grande Dreno: lajes de pedra em x −54,9, de z 3,4 a −59, com dois trechos abertos mostrando o canal; só piso, sem colisão, fora dos anéis dos cartões.
- Três plátanos (Plutarco, *Címon* 13, fonte tardia): dois na borda leste e um junto ao Erídano. Tronco alto e copa a partir de ~5,9 u, acima da câmera do jogo (≈ 5,2 u): no teste, uma copa baixa tapava metade da tela quando a árvore ficava atrás de Nikos; com a copa alta, a câmera passa por baixo. As copas também estão nos `OCLUSORES`. O plátano planejado no caminho sul (Heliaia → Pnyx) foi tirado.
- ~~Não feito: Strategeion~~ **Feito a pedido do professor (02/12/2026):** o Strategeion, sede dos dez generais, ficou a sudoeste da Tólos, em (−82; −4), entre a Tólos e as quadras de casas, porta para o leste. A sapataria continua onde estava (a 8 u). Volume simples como a prisão: casa fechada, alpendre de duas colunas, estela ao lado da porta, dois generais conversando diante dela. Sem lote na Planta C (Planta C intacta): constante `STRATEGEION` no topo de `agora-predios.js`. Cartão `strategeion` (generais **eleitos**, não sorteados; prestação de contas; Nícias, Alcibíades e Lâmaco escolhidos para a Sicília, Tucídides VI, 8); a identificação do prédio é hipótese (P) e o cartão diz isso.

### D-060, etapa 4 — Teatro (02/12/2026)

- **Templo antigo de Dioniso Eleutério** na pegada `dionysus` da Planta C (14 × 6 u, (90; 141), ao sul da skené), sem mudar a pegada: a caixa genérica de `cidade.js` deu lugar a um templo pequeno (três degraus, cela fechada, duas colunas entre as antas, porta escura, telhado de duas águas com frontões), de frente para o leste (`js/mundo/teatro-santuario.js`; `dionysus` entrou em `MONTADAS_FORA`). Só existia o templo antigo em 415; o novo é do século IV (dito no cartão). Forma: reconstrução simples (P).
- **Odeão de Péricles reduzido** (14 × 14 u, centro (113; 122)), na área livre a leste do teatro medida na avaliação, fora de qualquer pegada (Planta C intacta): sala quadrada, telhado em pirâmide com lanternim, pórtico de seis colunas voltado para o teatro, porta escura (só por fora). O prédio real era bem maior; o cartão diz isso.
- **Três cartões** (região Acrópole, como os do teatro): "Teatro e religião" (diante do templo; Pausânias 1.20.3), "Odeão de Péricles" (diante do pórtico; concursos de música e proágon; Plutarco, *Péricles* 13, fonte tardia; Pausânias 1.20.4) e "Vendedores do teatro" (perto da vendedora de figos; só Filócoro em Ateneu 11.464f e Aristóteles, *Ética a Nicômaco* 1175b). Telhados nos `OCLUSORES`.
- Ponto do cartão dos vendedores a 3,8 u da vendedora (o teste do D-059 pede que nenhuma pessoa nova fique a menos de 1,2 u do anel).

### D-060, etapa 5 — Acrópole (02/12/2026)

- Autorizada pelo professor após a pausa ao fim da etapa do Teatro. Base de retomada `11787e8`.
- Brauronion: recinto caminhável de Ártemis Braurônia, reduzido a 12 × 8 u, centro (42; 91), ao sul das estelas. Entrada ao norte, pátio, pequena base votiva e pórtico ao sul. Forma e escala são escolhas de representação do jogo. O [Museu da Acrópole](https://www.theacropolismuseum.gr/en/5o-century-bc-end-antiquity/sanctuary-artemis-brauronia-brauronion) registra o recinto e a stoa na configuração final do santuário. A geometria do jogo não pretende reconstruir essa configuração nem datá-la em 415 a.C.
- Cartões da Acrópole: **Estelas**, **Sacrifícios** e **Construção do Erecteion**. O cartão das estelas também apresenta o recinto vizinho. O texto do canteiro distingue as contas sobreviventes da data do jogo (IG I³ 474–479, referência da D-059).
- A Planta C v1.6, o acesso pelos Propileus, a Via Sagrada e a área ritual mantêm as condições anteriores. O pátio fica aberto para circulação. As colisões correspondem aos muros, às colunas e à base votiva.

## D-061 — Revisão histórica e de acesso da etapa 5 do D-060 (02/12/2026)

A etapa 5 já está implementada em `dd026f0`, presente na base local `5273eb3`. Mantidos o recinto existente, os três cartões, os textos anteriores do 1.0 e a Planta C v1.6.

**Evidência**

- Estelas. [IG I³ 104](https://telota.bbaw.de/ig/digitale-edition/inschrift/IG%20I%C2%B3%20104), de 409/8 a.C., exemplifica a fórmula que cita o Conselho e o povo e manda gravar o decreto em pedra. A [ficha epigráfica da Universidade Estadual de Ohio](https://epigraphy.osu.edu/collections/greek-squeeze/ig-i3) identifica a disposição das letras em grade (*stoichedon*).
- Brauronion. O [Museu da Acrópole](https://www.theacropolismuseum.gr/en/5o-century-bc-end-antiquity/sanctuary-artemis-brauronia-brauronion) identifica o santuário junto dos Propileus, a associação de Ártemis Braurônia ao parto e à infância e o recinto com stoa em sua configuração final.
- Sacrifícios. O [bloco I do friso norte do Partenon](https://www.theacropolismuseum.gr/en/parthenon-north-frieze-block-1-i-fragments) mostra animais para o sacrifício. O Museu associa a procissão à festa de Atena e ao sacrifício no Grande Altar.
- Erecteion. [IG I³ 476](https://www.atticinscriptions.com/inscription/IGI3/476), contas de 408/7 a.C., documenta o trabalho de cidadãos, metecos e pessoas escravizadas. A data é indicada no cartão.

**Hipóteses e escolhas de representação (P)**

- Brauronion de 12 × 8 unidades, com pátio e pórtico, centrado em (42; 91) ao sul das estelas. A configuração final documentada pelo Museu serve de referência formal. Em 02/12/2026, o professor aprovou manter o pórtico e a pequena base votiva como escolhas interpretativas (P). O recinto é apresentado no cartão Estelas.
- O professor aprovou manter a cena com sacerdotisa, cesto e ovelha como composição didática (P) e representar o Erecteion em obras em 415 a.C. (P). As contas de 408/7 a.C. não estabelecem o estado exato da obra em 415 a.C., nem a distribuição das tarefas nesse ano.
- A inscrição das estelas do cenário é decorativa. A inscrição publicada serve de exemplo de leitura, com sua data própria.

## D-062 — Ginásio da Academia: o ateniense do acervo, sem escudos nem frontão (03/12/2026, branch `nikos-2-paridade`)

**Escolha aprovada pelo professor em 03/12/2026 («faça suas sugestões»):** usar o ginásio ateniense do 0 A.D. que o Nikos 1.0 já usava (`../nikos/modelos/0ad/gymnasium.glb`, só leitura, nenhum arquivo copiado ou importado). O helênico `structures-hellenes-gymnasium` (dataset `rxr1/0ad-art-glb`, variante `engine`) foi descartado. O arquivo tem 3,46 MB contra 1,62 MB, apesar de ter 1.924 triângulos contra 5.311, e chega com piso, colunas e escudos girados 90°. Também seria um asset novo. Isolar só pátio e pórtico exigiria cortar a malha única de paredes e telhado no Blender.

**Código:** `js/mundo/academia.js`.
- O prédio fica na pegada `academy` da Planta C v1.6, em (−253, −207), com 22 u no lado maior, como no 1.0. A frente olha para o sul, onde termina a estrada da Academia.
- Retirados do modelo: escudos e ciprestes (malhas inteiras), lanças cruzadas da fachada e relevo dos frontões (triângulos filtrados em memória). Sem as armas, o prédio não parece um quartel; sem o relevo, não parece um templo. A vegetação é a do bosque da Planta C.
- O pátio interno tem cerca de 5 a 7 u e não comporta a atividade. Por isso o treino fica fora, em áreas reservadas antes de a cidade plantar o bosque e livres de colisão: uma palestra de areia de 18 × 16 u a oeste e uma pista reta (dromos) de 60 × 4 u ao norte. A fachada fica sem árvores na frente.
- A colisão e o oclusor da câmera cobrem só o corpo do prédio. O lajeado e os degraus ficam livres.
- `cidade.js` não desenha mais a caixa genérica de `academy` (`MONTADAS_FORA`).

**Fontes e hipóteses:**
- Fontes da função (ginásio e bosque do herói Academo, fora das muralhas, na estrada do Dípilo):
  - Aristófanes, *Nuvens* 1005–1008 (423 a.C.): corrida sob as oliveiras sagradas;
  - Plutarco, *Címon* 13.7, fonte tardia: bosque irrigado, passeios e pistas;
  - Tucídides 2.34;
  - marco IG I³ 1091.
- A forma do prédio em 415 a.C. é desconhecida (P). Os edifícios escavados na Academia são posteriores e não serviram de planta; as datas exatas ainda precisam ser confirmadas na bibliografia. A escola de Platão, de cerca de 387 a.C., não aparece.

**Pendente (paridade com o 1.0):**
- atletas (corredores, lutadores, pedótriba e discóbolo);
- cartão «A palestra da Academia», cujo texto precisa da ressalva sobre a forma hipotética;
- vista do Dípilo à Academia com a mesma câmera e qualidade;
- desempenho em notebook escolar.

## D-063 — Corredor Dípilo → Academia, Piloto A (03/12/2026, branch `nikos-2-paridade`)

**Pedido do professor em 03/12/2026 («faça tudo», sobre a proposta de paisagem e vida por trecho):** fazer o Piloto A, só T1, T5 e a parte de T3 que não pede modelo novo. Ficam fora: arbusto, pinheiro-de-alepo, burro, colhedores do olival e conversas opcionais. Nenhum asset novo: só arquivos que o acervo já tinha (`gregos/classical-pottery-set.glb`, `0ad/basket.glb`), lidos de `../nikos/modelos/`.

**Código:** `js/mundo/cidade.js` e `js/mundo/ceramico-gente.js`; `tests/custo.js` ganhou três vistas do corredor.
- T1: terra batida mais clara num raio de 12 u em volta da saída do Dípilo. Três viajantes (dois com ânfora, uma mulher com cesto) vêm pela estrada da Academia, param na boca do pátio e numa das duas passagens (uma pessoa por passagem, nenhuma fica parada nelas) e seguem até o bairro. Só recomeçam na estrada quando Nikos não vê nem o começo nem o fim (nada de "teleporte" à vista).
- T3: o oleiro da primeira oficina leva o vaso até uma pilha de ânforas entre a oficina e a estrada, fora da faixa da estrada, e volta.
- T5: no bosque da Academia, oliveiras (Aristófanes, *Nuvens* 1005–1008) e plátanos; os ciprestes ficam só nos cantos do Demosion Sema (Tucídides 2.34 cita ataúdes de cipreste; a confirmar). A faixa diante da fachada continua sem árvore. Os dois passantes que davam meia-volta no fim da estrada viraram jovens que vão da cidade à palestra, correm a pista ida e volta (diaulo) e voltam à palestra. Um pedótriba fica na palestra.

**Escolha de representação (P):** número de pessoas, rotas e mistura de árvores são composição didática. No máximo 8 pessoas visíveis no corredor ao mesmo tempo.

O pedótriba não tem colisão, para a palestra continuar livre para andar.

**Conferido em 03/12/2026 (1366 × 768):** a estrada da Academia e as duas passagens do pátio ficam livres a pé; um viajante prendia na folha da porta aberta e o ponto depois da passagem foi levado para além dela (4,5 u). `fumaca.js`: 238 de 238, incluindo o trajeto a pé até a fachada, a palestra e a pista com a câmera vigiada. `custo.js`: saída do Dípilo, 219 chamadas; oficinas de fora, 167; chegada à Academia, 86 (meta: 300).

**Pendente:** medida num notebook escolar.

**Autorização registrada (03/12/2026, no chat):** o professor autorizou implementar o ginásio ateniense já existente no acervo do Nikos 1.0, só na Academia e no trecho Dípilo → Academia, só em commits locais. Não autorizados: push, merge, PR, vegetação nova, assets novos do 0 A.D., ginásio helênico, Liceu, Olímpia. A implementação já estava feita (D-062) e foi conferida contra esse escopo. Elementos que o modelo tinha e não foram copiados: escudos com lanças cruzadas e relevo do frontão (leitura de quartel/templo), ciprestes. A Academia **não está concluída**: faltam atletas, cartão da palestra com a ressalva (P), captura antes/depois e FPS em notebook escolar.

## D-064 — Flora do corredor Dípilo → Academia: cipreste e arbusto do 0 A.D., sem pinheiro (03/12/2026, branch `nikos-2-paridade`)

**Autorização do professor (03/12/2026, no chat):** vegetação só do corredor Dípilo → Academia, no máximo 3 peças (cipreste mediterrâneo, arbusto baixo e, se justificado, pinheiro-de-alepo). Em seguida o professor **aprovou a tabela da Etapa 1: cipreste e arbusto, sem o pinheiro**, e pediu os créditos **no Livro dos Deuses**. Sem push, merge nem PR. O professor ainda não mediu FPS em notebook escolar e não quer medir agora: **desempenho continua PENDENTE**, não aprovado.

**Assets novos (decisão exigida pela regra 2 do `CLAUDE.md`):** dois arquivos do acervo `rxr1/0ad-art-glb`, variante `engine` (sem Meshopt), copiados para `jogos/nikos-2/modelos/0ad/`:
- `flora-trees-mediterranean-cypress.glb` (305.324 bytes, 268 triângulos);
- `flora-bushes-medit-scrub-01.glb` (144.380 bytes, 76 triângulos).
Autor: Wildfire Games (https://www.wildfiregames.com/), licença CC BY-SA 3.0. Fonte no repositório do 0 A.D.: `art/actors/flora/trees/mediterranean_cypress.xml` e `art/actors/flora/bushes/medit_scrub_01.xml` (gitea.wildfiregames.com/0ad/0ad). `LICENCA-0AD.txt` copiado junto. Carregam no GLTFLoader r128 sem aviso.

**Pinheiro-de-alepo descartado** (`flora-trees-aleppo-pine.glb`, 1.064 triângulos, 10,8 u de altura, 2,5× a oliveira do jogo, folhagem recortada). Não foi copiado para o repositório. Fica como possibilidade futura, só reduzido, com poucas unidades, e depende de conferir a presença na Ática de 415 a.C.

**Código:** `js/mundo/flora-corredor.js` (novo, uma responsabilidade); `cidade.js` chama depois do bosque e passa as posições já plantadas; `livro.js` ganhou a linha de créditos.
- 6 ciprestes e 17 arbustos, em `InstancedMesh` (uma chamada de desenho por parte do modelo; materiais clonados uma vez por peça). Sem colisão.
- Ciprestes a 3,8–4,8 u da borda do leito, de ~14 em ~14 u, alternando os lados; arbustos em grupos de 2–3 a cada ~6,5 u. Nada a menos de 15 u da saída do Dípilo (viajantes e passagens do pátio), nada diante da fachada do ginásio, na palestra, na pista, no rio ou em declive, nada onde Nikos não pisa nem a menos de 2,8 u (cipreste) ou 1,4 u (arbusto) de outra planta.
- A textura do 0 A.D. é muito escura: um brilho verde-oliva (emissivo) a clareia. Recorte das folhas por `alphaTest`.
- Quantidade, lugar e mistura são composição didática **(P)**. Cipreste na beira de estrada é consistente com a paisagem mediterrânea; não há fonte que fixe cada árvore em 415 a.C. O cipreste continua com a mesma ressalva da D-063 (confirmar a fonte de Tucídides 2.34).

**Limites:** o corredor tem só 111 u de estrada e 15 u ficam livres na saída do Dípilo; por isso saíram 6 ciprestes e 17 arbustos, menos que os 8–10 e 20–30 da proposta.

**A Academia continua não concluída:** faltam atletas (corredores, lutadores, pedótriba e discóbolo), o cartão «A palestra da Academia», atividades, Liceu e necrópoles.

## D-065 — Teatro: paredes do templo de Dioniso e do Odeão barram a câmera (04/12/2026, branch `nikos-2-teatro`)

Revisão do Teatro de Dioniso (pedido do professor, 04/12/2026). **Regressão da D-060, etapa 4 (`b22cea0`):** o templo antigo de Dioniso e o Odeão substituíram a caixa genérica de `cidade.js`, que barrava a câmera (`add(..., true)`); no módulo novo só os telhados entraram nos `OCLUSORES`. Com Nikos de costas para o templo ou para o Odeão (por exemplo, entre a skené e o templo, olhando para o teatro), a câmera entrava na parede e a tela ficava toda bege.

Correção mínima (`js/mundo/teatro-santuario.js`): degraus, paredes e colunas (a mesma malha já desenhada) também entram nos `OCLUSORES`. Nada mudou de lugar; sem asset, colisor ou texto novo. Teste novo em `tests/acropole-teatro.js` (quatro posições encostadas no templo e no Odeão): falhou antes (3 de 4 com a câmera dentro do prédio) e passa depois.

## D-066 — Teatro: coro de 15 (04/12/2026, branch `nikos-2-teatro`)

**Autorizado pelo professor (04/12/2026, no chat: "Coro e frases").** A tela 8 da peça diz que "o coro de uma tragédia tinha 15 membros", mas a orquestra mostrava 12 (número herdado do Nikos 1.0, que é o do tempo de Ésquilo). Agora são 15 (`CORO_N` em `js/mundo/teatro.js`), na mesma roda de raio 2,2 u, com as mesmas cores e máscaras. **Mudança em relação ao 1.0, aprovada.** A dança continua em roda (a forma em fileiras do coro trágico ficou de fora, por decisão do professor). Fonte do número 15 (Sófocles teria aumentado o coro): a verificar na fonte antiga. Conferido em tela: Hécuba ajoelhada continua visível no meio do coro.

## D-067 — Teatro: três frases do 1.0 ajustadas para 415 a.C. (04/12/2026, branch `nikos-2-teatro`)

**Autorizado pelo professor (04/12/2026, no chat: "Coro e frases").** Mudança de texto em relação ao 1.0, aprovada (`js/missao/agora-textos.js`):
- Cartão `teatro`: "A plateia senta nos degraus do morro" → "A plateia senta em bancos de madeira na encosta do morro" (em 415 os lugares eram de madeira, D-058).
- Cartão `teatro`: "há menos de 100 anos" → "há pouco mais de 100 anos" (a tradição põe Téspis por volta de 534 a.C., uns 120 anos antes de 415; Mármore de Paros, a verificar a passagem).
- Conversa `t_ator`: "Quatro dias de teatro" → "Vários dias de teatro" (a duração da festa durante a guerra é discutida).
Nada mais nos textos mudou.

## D-068 — Teatro: a plateia senta só nos bancos, nunca no morro (04/12/2026, branch `nikos-2-teatro`)

**Pedido do professor (04/12/2026):** "as pessoas estão sentadas nos lugares? Elas estavam sentadas no morro" e, depois do diagnóstico, "corrija tudo e suba".

**Diagnóstico (medido por raio vertical sobre cada pessoa):** de 100 pessoas, 98 estavam sobre uma prancha; 2 (uma de corpo inteiro, uma da multidão instanciada) afundavam até 0,39 u no morro, no alto do meio da arquibancada. Causa: a escolha dos lugares usava `Hg` (chão de andar), e a malha do terreno, feita de triângulos com vértices a cada 2 u, fica acima de `Hg` na escarpa da Acrópole. Além disso, pranchas parcialmente cobertas pelo morro eram desenhadas e ficavam escondidas, e quem sentava na última prancha antes da encosta parecia sentado no morro.

**Correção:**
- `js/mundo/cidade.js`: nova `alturaDesenhada(x, z)`, a mesma interpolação dos triângulos de `buildTerrain` (constantes num só lugar, `TERRENO`). Nada muda no terreno.
- `js/mundo/teatro.js`: o chão considerado é o maior entre `Hg` e o desenhado. A prancha (e o terraço) só é desenhada se o morro desenhado não passa do topo dela (antes: até 0,3 u acima). Pessoa só senta onde a prancha daquela fileira existe e o morro desenhado fica abaixo do assento num raio de 0,3 u. As 12 pessoas de corpo inteiro, se o lugar original cair no morro, procuram o banco livre mais próximo na mesma fileira (continuam 12, como no 1.0). A multidão ficou um pouco mais junta (0,7 u entre pessoas em vez de 0,8) para repor os lugares perdidos: **antes 88 + 12 = 100; depois 95 + 12 = 107**.
- Colisões, escada central, Planta C e pegada: inalteradas. Pranchas por fileira: 15, 18, 21, 19, 19, 18 → 15, 18, 21, 18, 17, 17.

**Teste:** `tests/acropole-teatro.js` ganhou "toda a plateia senta em prancha de madeira; ninguém afundado no morro" (raio de cima para baixo em cada pessoa, confere a cor da prancha e a altura). Falhou antes (as 2 pessoas), passa depois. Capturas antes e depois em `docs/img/teatro-plateia-*.jpg`.

## D-069 — Academia: cartão "A palestra da Academia" (05/12/2026, branch `nikos-2-paridade`)

**Pedido do professor (05/12/2026):** depois da auditoria da Academia (somente leitura), "Patch 01 (cartão)". Só o cartão; os horos e os atletas (patches 02 e 03) **não** foram aplicados.

O cartão do 1.0 sobre a palestra não tinha vindo para o 2.0. Agora existe, no lado leste da palestra (`js/missao/academia-atividades.js`, ligado em `agora-lugares.js`). O texto traz duas ressalvas: (1) **ninguém sabe como era este prédio em 415 a.C.**; a construção é reconstrução imaginada (hipótese, marcada como (P)); (2) **nem todos os jovens treinavam ali**: exigia tempo livre e dinheiro; mulheres e pessoas escravizadas ficavam de fora. Citações antigas não foram conferidas na fonte (a verificar).

## D-070 — Academia: marco, água, altares, lutadores e discóbolo (05/12/2026, branch `nikos-2-paridade`)

**Autorização do professor (05/12/2026, no chat):** lote seguinte da Academia — marco de delimitação (horos), lutadores e discóbolo, ponto de água e altares. O ginásio importado do 0 A.D. **fica**, como reconstrução hipotética (decisão do professor de 05/12, mantida; não foi reduzido nem trocado). Só commit local: sem push, merge, PR nem asset novo. Planta C, demais regiões, Nikos 1.0 e `main` intactos.

**O que entrou (todo em escala discreta e marcado (P) quando é composição didática):**
- `js/mundo/academia-sagrado.js` (novo): **marco** de pedra baixo à beira do fim da estrada, voltado a quem chega do Dípilo, com placa de texto «ΗΟΡΟΣ ΤΕΣ ΗΕΚΑΔΕΜΕΙΑΣ» (transcrição tradicional de IG I³ 1091; **a conferir na edição epigráfica**, regra do arquivo de revisão). **Três altares** (Eros junto à entrada; Prometeu na ponta leste do dromos; Atena ao lado oeste do prédio) sem volutas nem relevos, porque a forma é desconhecida. **Bebedouro de pedra com água** ao lado da palestra. Todos com colisor (OBB) e fora da palestra, da pista e do prédio.
- `js/mundo/academia-atletas.js` (novo): **dois lutadores** de frente na areia (braços e inclinação animados) e um **discóbolo** que balança, gira, lança o disco em arco por cima da palestra (uns 7 u), o disco cai na areia, some, e o ciclo recomeça (6,5 s). Sem colisão (a palestra continua livre). Túnicas curtas como convenção didática (nota 5 da revisão); o disco é uma peça simples, sem modelo novo.
- `js/missao/academia-atividades.js`: cartão novo «O marco da Academia» (`horos_academia`), com a ressalva em destaque: o marco é real; **o lugar dele, os altares e o bebedouro são imaginados**. Texto no nível do 6º ano (HOROS = limite; Pausânias escreveu mais de 500 anos depois).
- `js/main.js`: três linhas (construção do conjunto sagrado, dos atletas e `atualizarAtletas`, que esconde o disco junto com o discóbolo quando Nikos se afasta).

**Evidência por elemento (revisão `NIKOS-ACADEMIA-415-REVISAO`):** marco IG I³ 1091, grau A (achado in situ, c. 500 a.C.; **a posição no jogo é composição**). Água e caminhos, Plutarco, *Címon* 13.8, grau B. Altares de Eros, Prometeu e Atena, Pausânias 1.30, grau B (tradição arcaica; Pausânias escreve no século II d.C.). Luta e disco, grau B (modalidades conhecidas; prática no local não demonstrada). Nada de estrutura posterior (Tetragonos Peristylos, escola de Platão) foi reproduzido.

**Testes:** `tests/academia-sagrado.js` (novo, 20 verificações: marco, cartão, altares, água, palestra livre, atletas, ciclo do disco, disco some quando Nikos sai) **20 de 20**. `tests/fumaca.js` **240 de 240** (contagens ajustadas, sem enfraquecer: cartões 60 → 61 e descobertas gravadas 62 → 63, pelo cartão novo). `tests/acropole-teatro.js` **40 de 40**. Ambiente: Chrome de desktop automatizado (SwiftShader, 1366 × 768), servidor local, Three.js r128 local equivalente ao do CDN. **Não testado:** teclado físico, celular, FPS em notebook escolar (desempenho **não medido**; o professor adiou). Capturas antes e depois (mesmo enquadramento): `docs/img/academia-lote2-antes.png` e `docs/img/academia-lote2-depois.png`.

**Fica pendente na Academia:** conferir a grafia do marco na edição epigráfica; fontes de Pausânias 1.30 e Plutarco 13.8 lidas na tradução, não conferidas no grego; disposição dos altares é hipótese; lampadedromia (corrida de tochas) e atividades/diálogos só se o professor pedir. Liceu, necrópole, Areópago, Pireu e Olímpia ficam para etapas próprias.
A pista e a palestra estavam vazias. Entram, em `js/mundo/academia-gente.js` (ligado em `main.js`): dois pares de lutadores (empurrando, como no 1.0), dois pugilistas treinando um diante do outro, um lançador de disco parado com o disco de bronze (lançamento animado exigiria movimento novo) e três jovens sentados no chão do bosque, dois conversando. Pessoas sem colisão: a palestra continua livre para andar. **É composição didática (hipótese), não reconstrução de fonte.** Os pares de lutadores foram afastados entre si na conferência (estavam colados). Não há cartão nem conversa ligados a essas pessoas.

## D-072 — Cinco peças do 0 A.D. que faltavam: santuários, armazéns, sítio e curral (05/12/2026, branch `nikos-2-paridade`)

**Pedido do professor (05/12/2026):** trazer do Nikos 1.0 as peças `shrine1`, `shrine2`, `storehouse` (de `bairros.glb`) e `farm`, `corral` (de `campo.glb`), depois de inspecionar cada uma. O pedido citava "D-071" e uma seção "Inventário visual para arquitetura" do ASSETS.md; **nenhum dos dois existe** (a última decisão era a D-070). Seguiu-se o texto do pedido, com o número D-072.

**Inspeção (etapa 1):** as cinco foram aprovadas (ver `ASSETS.md`); **nenhuma foi rejeitada**.

**O que entrou (etapa 2):** `js/mundo/pecas-0ad.js`, ligado em `main.js`. 9 peças: 2 santuários pequenos, 2 redondos, 3 armazéns, 1 sítio, 1 curral (os máximos pedidos). Mesmo desenho do Cerâmico: modelo completo perto de Nikos; armazém, sítio e curral viram um bloco simples de longe; santuários nunca viram bloco; além de ~400 u, nada. Colisão por posição da peça, registrada antes e sem depender do modelo: funciona mesmo se o GLB falhar (então aparece o bloco simples no lugar).

**Onde ficaram:**
- Santuário pequeno: norte da Ágora (13,5; -94) e pé da Acrópole a oeste (-3,5; 101).
- Santuário redondo: norte da Ágora, junto à estrada (-4; -118), e pé da Acrópole ao sul do teatro (137; 157).
- Armazéns: só no pé da Acrópole (leste e sul). **Não coube nenhum perto da Ágora**: os quarteirões da Planta C ocupam tudo e a Ágora é região consolidada. Interpretei "encostas da Acrópole" como o pé dela, fora da região consolidada.
- Sítio (190; -150) e curral (205; -150): campo a nordeste, fora da muralha (17 u ou mais), em chão plano, fora das parcelas rurais.
- Um santuário redondo planejado a oeste da Ágora (-93; 1) foi descartado: entrava na região da Ágora. Outros pontos ali ficavam apertados contra a rua das Oficinas.

**Escalas:** reduzidas em relação às nativas para ficar de acordo com Nikos e as casas vizinhas (armazém ~0,38, sítio 0,43, curral 0,41, santuário pequeno 0,65, redondo 0,33).

**Intocado:** muralha, portões, Muralhas Longas; sem NPCs, missões, diálogos nem interiores; Planta C v1.6 e regiões consolidadas sem mudança; `jogos/nikos/` sem alteração.

**Desempenho (medido, não é FPS):** ver `TESTES.md`. Custo perto de uma peça: +6 a +10 chamadas de desenho e +7 a +15 mil triângulos; de longe, quase nada.

**D-072, complemento — como a peça chegou ao GitHub (06/12/2026).** O push foi recusado porque o GitHub já tinha 3 commits novos (`5f13b33`, `7949af4` e `4c12d47`, este com outra versão da Academia da D-070). Com autorização do professor ("opção 1"): branch de segurança local `seguranca-nikos2-pecas-0ad` (guarda os dois commits locais `1cb2e5b`, Academia local, e `0c403e3`, as cinco peças); branch temporária a partir de `origin/nikos-2-paridade`; `cherry-pick` só do `0c403e3`; os três commits remotos preservados; push normal, sem force. Conflitos: apenas nos três documentos em que os dois lados acrescentaram texto no fim (`CHANGELOG.md`, `DECISOES.md`, `TESTES.md`); resolvidos mantendo os dois textos. `main.js` juntou sozinho. Commit resultante no GitHub: `3ae8f64`. Nenhum arquivo da Academia, da Planta C, do Cerâmico, da Ágora, do Pnyx, do teatro ou da Acrópole foi alterado; `jogos/nikos` sem diferença contra `e50a94a`.

**Academia: o que só a versão local (`1cb2e5b`, `academia-gente.js`) tinha e NÃO foi integrado** (para decidir depois): 2 pugilistas treinando um diante do outro (Punch_Jab/Cross); 3 jovens sentados no chão do bosque, 2 conversando; 2 pares de lutadores com a animação pronta Push_Loop. A versão do GitHub (`academia-atletas.js`) tem lutadores e discóbolo animados à mão, com disco em arco, além de marco, altares e bebedouro; por isso a local sobrepõe lutadores e discóbolo e acrescenta só pugilistas e jovens sentados.

## D-073 — Visita livre ao interior do Partenon (06/12/2026, branch `nikos-2-visita-partenon`)

**Pedido do professor (06/12/2026):** poder entrar no Partenon fora da missão de Atena, como no Nikos 1.0, com um botão de espera enquanto a estátua escaneada baixa.

**Decisão:** (1) `prepararEstatua()` devolve uma `Promise` que resolve quando a estátua escaneada carrega **ou falha** (na falha fica a estátua simples e a próxima visita tenta de novo); chamadas repetidas devolvem a mesma promessa; a missão continua chamando como antes. (2) Arquivo novo `js/missao/partenon-visita.js` com `visitarPartenon()`: mostra "Carregando a estátua…" (botão desativado, com "Cancelar") e só então liga o interior, trava Nikos e usa a câmera parada com os enquadramentos da missão; o guarda dá três curiosidades do Nikos 1.0 (o guarda e a deusa; ouro e marfim; as placas de ouro, ~40 talentos segundo Tucídides, e o tesouro da cidade), **sem perguntas, sem `placar()`, sem `avancar()`**. Saída por "Sair do Partenon" ou Esc: desliga o interior, solta a câmera, devolve a luz, põe Nikos em `ACROPOLE.porta` virado para leste e destrava; não reaproveita a saída da missão. (3) Segunda fonte de interação (`registrarFonte`, prioridade 1): "Visitar o Partenon" na porta leste, raio 3, que **some quando a etapa atual é a do ponto `partenon`** (a missão tem prioridade 2 e continua igual). Vale antes da missão começar, se Nikos já estiver no mundo.

**Confirmado sem mudar nada:** salvamento (o interior não é gravado e Nikos fica parado na porta; fechar a aba dentro do templo reabre fora dele); nomes de lugares continuam escondidos dentro do Partenon (`atualizarRotulos(camera, interiorVisivel())` vale também na visita livre).

**Intocado:** `atena.js`, Planta C, mapa, `jogos/nikos/`.

## D-074 — Quarteirões-piloto residenciais: 019 Cerâmico, 067 Kydathenaion, 065 Melite (06/12/2026, branch `nikos-2-residencial-pilotos`)

**Pedido do professor (06/12/2026):** integrar ao jogo, e só ao jogo, os três pilotos residenciais revisados pelo Claude Opus (21 casas gregas em GLB e três implantações em fileiras geminadas), para avaliar a qualidade arquitetônica, urbana e técnica dentro do jogo antes de qualquer expansão a outros quarteirões. **Experimental: aguarda avaliação do professor.** Nada subiu ao GitHub.

**Decisão:**
1. **Biblioteca residencial reutilizável** em `modelos/residencial/`: `casas/` (21 GLBs, cópia fiel da revisão do Opus, sem regenerar nem simplificar) e `pilotos/implantacao-019|065|067.glb` (muros, fundações, degraus, terraços, pátios e portões já em coordenadas do mundo; exportados dos `.blend` do Opus, coleção "Pátios, muros e transições"). **Exceção à regra 2** (assets só leitura em `../nikos/`): os arquivos não existem na versão estável. Carregados por `carregarGLBLocal(url)` (novo em `js/motor/assets.js`, mesmo cache do `carregarGLB`).
2. **`js/mundo/residencial.js`** (novo): lê `data/residencial/pilotos.json` (casa, centro, giro e cota de cada lote, vindos do `catalogo/implantacao-*.json` do Opus por `modelos/residencial/gerar-pilotos.py`) e `data/residencial/colisoes.json` (paredes, muros, bancadas, portões e degraus, lidos dos próprios GLBs por `modelos/residencial/gerar-colisoes.py`). Cada casa é posta com `position (x, cota, z)` e `rotation.y`, como no Opus.
3. **Os três quarteirões deixam de ser blocos simples** (`cidade.js`: `buildBlocks` pula os blocos-piloto quando `RESIDENCIAL` está ligado). Planta C, ruas, polígonos e relevo não mudaram.
4. **Parede compartilhada:** lotes vizinhos se sobrepõem 0,40–0,44 u. Visualmente as faces não são coplanares (nada pisca). Na colisão, um retângulo inteiro dentro de outro de casa diferente não vira colisor de novo, e vãos de até 3 células (0,3 u) entre retângulos são fechados.
5. **Colisão:** gerada a 0,1 u de resolução na faixa de altura 0,35–1,60. Fundações, degraus, escadas e canteiros **não** são paredes: viram pisos (`addPiso`). Casas de interior previsto (H03, H04, H06) têm a porta alargada para 1,8 u livres (a porta original, ~1,2–1,4 u, é quase o diâmetro de Nikos, 1,1 u). Só o pátio atrás da porta é percorrível; cômodos e alas internas não.
6. **Portões:** só o do pátio de secagem do 019 fica aberto (folhas escondidas, sem colisão); os demais ficam fechados com colisão.
7. **Miolos privados:** onde o perímetro do quarteirão fica aberto por 3 u ou mais, entra um muro invisível (OBB de 0,3 u de espessura) para Nikos não andar pelo miolo.
8. **Telhado:** some com Nikos dentro do lote da casa (histerese 0,3 / −0,2 u) e volta ao sair, para a câmera ver o pátio. Paredes e telhados entram nos oclusores da câmera.
9. **Casas legadas do 019 (0 A.D.)** continuam em `ceramico.js`, intocadas, junto das casas novas (a diferença de estilo é conhecida; decisão do professor pendente).
10. **Chaves de segurança e exploração:** `?semresidencial` volta aos três blocos simples; `?inicio=019|065|067` começa Nikos na rua daquele quarteirão (padrão inalterado).

**Intocado:** Planta C (`data/planta-c-v1.6.json`), ruas, relevo, personagens, missões, Ágora, Acrópole, Pnyx, Teatro, Academia, `jogos/nikos/`. `git diff --stat e50a94a -- jogos/nikos` vazio.

**Consequência para outros quarteirões:** nada foi expandido. Reaproveitar a biblioteca exige nova decisão do professor.

## D-075 — Interiores percorríveis dos pilotos residenciais (06/12/2026, branch `nikos-2-residencial-pilotos`)

**Pedido do professor (06/12/2026):** corrigir e consolidar os pilotos 019, 065 e 067 sem expandir nada: todas as casas devem deixar Nikos entrar, circular pelos cômodos, subir aos sobrados e sair; resolver RES-01 a RES-09.

**Decisão:**
1. **Casas revisadas à parte**, geradas no Blender aberto pelo Blender MCP: `modelos/residencial/casas-v2/` (13 GLBs + `niveis.json`) a partir de `modelos/residencial/fonte/` (cópia do gerador do Opus; mudanças marcadas "Interiores 06/12" em `arquitetura.py`; `revisar_interiores.py` gera). Os GLBs do Opus (`casas/`) e o `.blend` original ficam intocados; cópia do `.blend` revisado em `Codex/2026-12-06/.../Revisao-Interiores-2026-12-06/blender/casas-interiores-v2.blend`. `?casasv1` volta às casas do Opus.
2. **Plantas:** portas de 1,35 u (sem alargar a colisão, RES-02) sempre onde o lado de fora é livre (não abrem para a parede de outra ala, longe da divisória e dos pilares da galeria); folhas abertas rebatidas contra a parede; portão no trecho livre do muro; móveis do pátio (bancadas, forno, altar, poço, pithos) fora da frente das portas e do caminho do portão até elas; balcão da loja e bancada da oficina encostados no fundo quando ficariam atrás da abertura da rua; sem janela em parede de divisa (RES-04).
3. **Sobrados (H02_C, H04_C, H06_C):** escada interna de madeira de 1,2 u de largura, a 1 u da parede do lado alto (patamar para sair), com corrimão; a laje ganha o vão da escada; o pavimento de cima tem chão e paredes próprios no jogo (faixas de altura na colisão, `colisao.js`).
4. **Colisão `colisoes-v2.json`:** térreo e andar de cima separados; degraus da soleira e das escadas são chão; borda de fundação ou piso elevado não é parede.
5. **No jogo:** telhado some com Nikos dentro; no térreo o sobrado some; no andar de cima as paredes são cortadas à altura do joelho (corte por plano, materiais próprios da casa); câmera de interior a ~35° (RES-06); muros dos miolos visíveis e fora da frente dos lotes (RES-09); materiais corrigidos (RES-05).
6. **019 (RES-07):** os dois lotes das casas antigas do 0 A.D. recebem H01_B e H01_C da biblioteca, no mesmo recorte de lote da Planta C (D-048), sem missão ligada.

**Intocado:** Planta C, ruas, terreno, iluminação global, vegetação, personagens, missões, outras regiões, `jogos/nikos/`. Nenhum quarteirão novo.

**Integração (06/12/2026):** D-074 e D-075 incorporadas à branch principal do Nikos 2.0, `nikos-2-paridade` (avanço direto: a branch residencial partia da ponta dela, sem conflito). `main` intocado; sem push.

## D-076 — Quarteirão experimental block_022 (06/12/2026, branch `nikos-2-quarteirao-experimental`) — **aprovada pelo professor em 06/12/2026**

**Pedido do professor (06/12/2026):** criar no block_022 (entre o Dípilo e a Ágora, junto ao Erídano) um quarteirão residencial que sirva de referência de qualidade para a futura reconstrução residencial de Atenas, em etapas com aprovação: Etapa 0 (propostas), 1A (implantação só visual), 1C (colisão e câmera), 2 (testes), 3 (documentação). Só o block_022 muda.

**Decisão (alternativa B, aprovada na Etapa 0; capturas aprovadas na 1B):**
1. **Sete casas contíguas** da biblioteca residencial: B1 loja H06_A (esquina sudeste, de frente para a margem do Erídano), B2 e B4 H01_A (B4 girada 26,6°, paralela ao chanfro), B3 sobrado H02_C, B5 H03_C (frente para a ruela oeste), B6 sobrado H04_C e B7 oficina H05_B (frente para a ruela norte). Giros de ±1° a 2° e recuos de 0,4 a 0,8 u para a fachada não ficar alinhada; viela sem saída V1 (2,2 u) da margem até um largo nos fundos da B6; pátios privados P1–P5 com muros de 2,4 u na rua e poucos objetos (poço, oliveira, lenha, cestos, ânforas, horta, forno). Planta, áreas e medidas: `docs/img/quarteirao-022/propostas-etapa0.html`.
2. **Escala do Nikos (1,72 u):** as casas candidatas eram baixas (beiral 1,9–2,5; porta 1,7–2,0). Foram geradas de novo no Blender, com as mesmas plantas e lotes, mudando só alturas: `modelos/residencial/casas-q022/` (6 GLBs), por `modelos/residencial/fonte/gerar_q022.py` (Blender 4.5 em segundo plano). `arquitetura.py` ganhou o dicionário `ESCALA` (porta, peitoril, térreo do sobrado, muro, divisória); os valores padrão são os de antes, então `casas/` e `casas-v2/` continuam reproduzíveis iguais. Medido nos GLBs (`docs/img/quarteirao-022/fonte/medidas-q022.json`): porta 2,30; peitoril 1,10 (sobrado 1,00 do piso de cima); beiral do térreo 3,00–3,24; beiral do sobrado 5,99 e 6,33; cumeeira 3,95–6,91.
3. **Interruptor:** `?quarteirao=antigo` mostra o bloco simples; sem nada no endereço (ou com `?quarteirao=novo`) aparece o quarteirão novo: `Q022_PADRAO = 'novo'` em `js/config.js`, desde a aprovação (06/12/2026).
4. **Troca segura (NIK-006/NIK-007):** o prisma do block_022 vira uma malha própria (`cidade.js`) e ele e o colisor `block:block_022` só saem depois que todos os GLBs carregaram; se a carga falhar, nada é tirado; se a troca falhar no meio, tudo é desfeito e o bloco antigo volta inteiro.
5. **Colisão:** 13 colisores (uma caixa por lote de casa, porque as portas são cenográficas; caixas e polígonos nos pátios); só a viela e o largo ficam livres. `colisao.js` ganhou `removerColisores(tag)`.
6. **Câmera e custo:** paredes, telhados, andar de cima e muros entram em `OCLUSORES`. As malhas das sete casas são juntadas por material para desenhar (146 → 34 malhas; 254 → 141 chamadas de desenho na vista medida, contra 107 do bloco antigo; +72 mil triângulos); a câmera testa as malhas de cada casa, que ficam fora da cena (0,1 ms por raio; com as malhas juntas seria 6,1 ms).

**Para reaproveitar em outros quarteirões (não implementado):** a parte específica do 022 está só nas tabelas do topo de `js/mundo/quarteirao-experimental.js` (`CASAS`, `MUROS`, `PATIOS`); carga, troca segura, colisão, junção de malhas e muros/objetos não dependem do lugar. As casas vêm do gerador com `ESCALA`/`ALTURAS` da escala do Nikos (`gerar_q022.py`), e as faixas de altura e as medidas são conferidas por `medir_q022.py` e pelo teste (f) de `fumaca.js`. Critérios de implantação usados: casas contíguas com giros e recuos pequenos, portas para as ruas vizinhas, pátios privados murados (≥ 2,2 u) com algo à vista, viela só onde leva a algum lugar, sem espaço vazio sem função. Gerador de bairros, distribuição automática de casas, outros quarteirões, interiores, NPCs e missões ficam fora.

**Pendências e riscos:** as casas trazem no nó "Vida doméstica" cópias da ânfora, da taça e do braseiro do pacote reodesuxz (licença MIT, livre, conforme o professor em 06/12/2026; vale também para as casas da D-074/D-075, ver ASSETS); a escada interna dos sobrados ficou mais íngreme (sem efeito: ninguém entra nas casas do 022); a área coberta é ~45% (meta de 60% inalcançável com este catálogo, aceito pelo professor).

**Intocado:** Planta C, vias, Casa de Nikos, Ágora, missões, os outros 107 quarteirões, `casas/`, `casas-v2/`, `jogos/nikos/`. Sem push, merge ou PR (D-071).

## D-077 — Atena Prómacos na Acrópole (06/12/2026, branch `nikos-2-atena-promachos`)

O professor autorizou a adaptação do modelo de Hephaistos e a exportação e integração locais antes da aprovação visual definitiva. Base de trabalho: `nikos-2-paridade` em `c4cb8b8`. A publicação depende de autorização separada.

- **Implantação.** Centro em `LOC.promachos` (x=43, z=67) e base de 4 × 4 unidades da Planta C v1.6. A peça fica ao norte da passagem de quem sai dos Propileus, a oeste do Erecteion e a noroeste do Partenon. A face oeste conserva a escolha cenográfica anterior. A orientação exata da figura é incerta. O pedestal tem 2 unidades de altura e a figura 7 até a ponta da lança. O conjunto aproxima a escala histórica de 9 m citada pelo Ministério da Cultura grego. As dimensões do jogo foram ajustadas ao lote da Planta C e à arquitetura do cenário.
- **Evidência.** A plataforma arqueológica tem cerca de 5,47 × 5,58 m, parcialmente talhada na rocha, com encaixe central. Olga Palagia descreve propostas de altura total de 9 m (Stevens) e 16,4 m (Dinsmoor) e discute um bloco de calcário de Elêusis atribuído ao dado do pedestal. A extensão do pedestal sobre a plataforma é incerta. O jogo adota um soclo, dado e coroamento de pedra lavrada, com molduras simples e sem o friso romano de óvulos contestado no estudo. [Palagia, 2013, pp. 124–127](https://www.academia.edu/3505173/Not_from_the_spoils_of_Marathon_Pheidias_bronze_Athena_on_the_Acropolis_In_K_Buraselis_and_E_Koulakiotis_eds_Marathon_The_Day_After_Athens_2013_) · [Planta de Travlos, n.º 4](https://etickets.tap.gr/webengines/images/places/000000002/acropolis_en.pdf#page=2) · [Ministério da Cultura grego](https://greekunescomonuments.s3.eu-central-1.amazonaws.com/wp-content/uploads/2025/05/03_%CE%91%CE%9A%CE%A1%CE%9F%CE%A0%CE%9F%CE%9B%CE%97-eng.pdf#page=26).
- **Iconografia.** Pausânias (1.28.2) descreve uma Atena de bronze atribuída a Fídias, menciona lança, elmo e escudo, e transmite a tradição da visibilidade pelo mar. As miniaturas e moedas não fixam inequivocamente a postura, os adornos, o relevo do escudo ou a posição dos atributos em 415 a.C. O modelo atual apresenta lança erguida, escudo circular, elmo com crista e vestimenta drapeada como interpretação contemporânea. A Atena Pártenos é a estátua de ouro e marfim do interior do Partenon. [Pausânias 1.28.2](https://www.perseus.tufts.edu/hopper/text?doc=Paus.+1.28.2) · [Museu da Acrópole, estatueta de Atena Prómacos](https://www.theacropolismuseum.gr/en/node/22616).
- **Implementação.** O monumento usa `carregarGLBLocal`, com substituição da representação procedural após o carregamento. A pegada retangular funciona durante a carga e em caso de falha. O pedestal fornece a oclusão para a câmera. O bronze recebe um reflexo ambiente local de céu e solo para conservar a leitura do rosto sob a iluminação do jogo. O ponto de observação local `jogo.html?inicio=promachos#teste` abre na Acrópole em exploração livre, sem acionar a missão ou apagar o salvamento.

## D-078 — Via Panatenaica: terra batida e cascalho por material procedural (07/12/2026, branch `nikos-2-via-panatenaica`) — **aguarda avaliação do professor**

**Pedido do professor (07/12/2026):** melhorar a aparência da Via Panatenaica (415 a.C.) por materiais e texturas, sem novos modelos 3D, sem tocar em traçado, geometria da Planta C nem colisões; preservar o desempenho em notebook escolar; reaproveitar o que existe antes de importar. Em 07/12 o professor autorizou a opção A (material procedural) e que a via fosse a primeira frente.

**Diagnóstico (paridade `c4cb8b8`):** a via era uma faixa de cor sólida `e6d6a8` (sem textura, sem UV, seção de 2 vértices), igual em todo o percurso; dentro da Ágora ficava a +0,005 do chão e quase da mesma cor do chão do núcleo (`0.87, 0.80, 0.62`), por isso mal se via. Não há textura de imagem reaproveitável no repositório (só `colormap.png` da comida); o jogo já gera texturas por `CanvasTexture` (horos, estelas, vasos).

**Decisão (opção A):**
1. **Malha própria** da Panatenaica (`via-panatenaica`), por `construirViaPanatenaica` em `js/mundo/via-panatenaica.js`, ligada em `buildRoads` (`cidade.js`). As outras 23 ruas ficam exatamente como estavam, na malha comum. +1 chamada de desenho.
2. **Seção de 13 vértices** (`ribbonSecao`, novo em `geometria.js`): pista de 4 u (a da Planta C, vértices em |d| ≤ 2) mais **ombros de 0,8 u de cada lado** que descem a +0,005 e terminam **na cor do terreno** (calculada nos mesmos triângulos da malha do terreno, `corTerreno`), sem transparência. Bordas orgânicas sem degrau de cor. O eixo e a pista têm a mesma altura de antes (+0,14 fora da praça; +0,005 na praça).
3. **Cor por vértice:** cascalho ocre com trechos de cascalho renovado (mais claro), manchas de tom em duas escalas (7 u e 3 u), faixa central pisada (mais clara) e terra acumulada nas bordas. Seção a cada 1,5 u.
4. **Textura procedural 256 × 256** em tons de cinza, repetível (desenho com volta nas bordas), gerada por código com semente fixa: grão fino, manchas largas e pedrinhas claras e escuras; UV planar no mundo, repete a cada 6 u. **Nenhum arquivo novo, nenhum asset importado** (ASSETS.md inalterado).
5. **Só visual.** Planta C (`data/planta-c-v1.6.json`), traçado, posição, largura da pista, colisões e `LOC` não mudaram.

**Desvio do pedido, com a evidência:** o pedido citava "eventuais marcas de roda de carroças". Não as fiz: o relatório das escavações de 1994–1995 no canto noroeste da Ágora (cortes da Via Panatenaica até o Altar dos Doze Deuses) diz que não há marcas de roda nem outros indícios de uso regular por carroças, só desgaste de quem andava a pé. Em lugar delas há a **faixa central pisada**. Limite desta conferência: li só um trecho do relatório, cortado, e o intervalo de datas dos pisos descritos não ficou claro; generalizar para todo o percurso é inferência. Se o professor quiser sulcos discretos, entram como mais um fator de cor, sem geometria.

**Fidelidade histórica (conferida):** camadas sobrepostas de cascalho compactado, renovadas várias vezes na época clássica (34 camadas em um trecho, Hesperia); lajes grandes são da época romana e não aparecem. Fontes: https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf e https://www.ascsa.edu.gr/uploads/media/hesperia/148377.pdf. A cor ocre/bege é escolha de direção de arte, não dado arqueológico.

**Alternativas descartadas:** importar textura de cascalho (arquivo e licença novos, sem ganho claro); Blender (só valeria para relevo real); shader de ruído no mundo (`onBeforeCompile`) fica como **plano B** se a repetição da textura incomodar. Não há sulcos nem pedras em geometria.

**Numeração:** a D-077 é a Atena Prómacos (já integrada na paridade); esta é a D-078.

**Pendências:** avaliação visual do professor (capturas em `docs/img/via-panatenaica/`); FPS em notebook escolar e celular (não medidos); ruas secundárias e pedestres seguem lisas (não foram pedidas).

## D-079 — Peças do 0 A.D. no campo (07/12/2026) — olival aprovado em 07/12 e peças do campo em 10/12

- **Decisão.** Entram 6 peças convertidas do 0 A.D. (CC BY-SA 3.0, crédito já no Livro): mesa, poço, enxada, picareta, alfarrobeira e oliveira, em `modelos/0ad/` (mesma exceção da D-064).
- **Onde.** Sítio a nordeste, fora da muralha (mesa, ferramentas junto dela, poço, duas alfarrobeiras) e borda oeste do olival (três oliveiras). Código: `campo()` em `js/mundo/novos-assets.js`. Escala 0,4.
- **Não entrou.** Figueira (tronco parece baobá), ânforas, foice (gadanha), caixotes, toldo, rede.
- **Pendências.** Testar em computador de escola e celular.
- **Olival — aprovado pelo professor em 07/12/2026.** A oliveira do 0 A.D. é o padrão nos olivais e na Academia, nas mesmas posições; `?olival=antigo` volta às antigas. O teatro e os cestos da Ágora seguem com o pacote antigo.

## D-080 — Taverna do Cerâmico montada a partir do kit modular (08/12/2026)

Com autorização do professor, a entrada modular carrega `modelos/ceramico/taverna.glb` no lugar da taverna procedural. A construção anterior permanece como reserva até o carregamento e a validação dos grupos do modelo. A posição (X −131; Z −67), a abertura sul, o acesso, os cinco fregueses, a taverneira, as interações e a partida de astrágalos preservam o fluxo existente. Paredes são registradas na câmera. Tecido e cobertura seguem a transição de opacidade da taverna, com materiais próprios. O GLB embute os utensílios da montagem. Os postes do toldo são visuais para manter livre a rota dos passantes.

O arquivo é a montagem da biblioteca modular validada em Three.js r128. Mantém as lajes da prancha como hipótese visual. O tecido deriva da arte de Wildfire Games para 0 A.D. (CC BY-SA 3.0) e a louça e estante são de vinish.dev (CC BY 4.0), com créditos no Livro. Os demais modelos da biblioteca e a Planta C ficam nas versões existentes.
- **Decisão.** Entram 6 peças convertidas do 0 A.D. (CC BY-SA 3.0, crédito já no Livro): mesa, poço, enxada, picareta, alfarrobeira e oliveira, em `modelos/0ad/` (mesma exceção da D-064).
- **Onde.** Sítio a nordeste, fora da muralha (mesa, ferramentas junto dela, poço, duas alfarrobeiras) e borda oeste do olival (três oliveiras). Código: `campo()` em `js/mundo/novos-assets.js`. Escala 0,4.
- **Não entrou.** Figueira (tronco parece baobá), ânforas, foice (gadanha), caixotes, toldo, rede.
- **Pendências.** Testar em computador de escola e celular.
- **Olival — aprovado pelo professor em 07/12/2026.** A oliveira do 0 A.D. é o padrão nos olivais e na Academia, nas mesmas posições; `?olival=antigo` volta às antigas. O teatro e os cestos da Ágora seguem com o pacote antigo.

## D-081 — Acabamento com textura nas casas residenciais (09/12/2026)

O professor comparou a oficina do 0 A.D. com as casas novas, viu o antes e depois (`docs/img/teste-textura/`) e aprovou. O formato das casas não muda; as texturas são desenhadas em canvas e projetadas pela direção de cada face. Pendências: testar em celular e computador de escola; Casa de Nikos, blocos simples e barris da oficina ficam como estão.

## D-082 — Casas novas com as fotos de parede e telha do 0 A.D. (09/12/2026, branch `nikos-2-casas-como-0ad`)

Pedido do professor: aproximar as casas novas das casas do 0 A.D., porque a diferença entre as duas estava muito grande. Ele viu o antes e depois (`docs/img/teste-textura-0ad/`) e aprovou em 09/12/2026. O formato das casas não muda. Muda só o acabamento da D-081: quando `0ad/casas.glb` termina de carregar, os desenhos em canvas são trocados por recortes das próprias fotos dele (reboco, pedra irregular, cantaria clara, telha e madeira), com repetição espelhada. A cor de cada material das casas vira só um tom leve por cima. **Nenhum arquivo novo:** o `casas.glb` já é usado desde a D-032, é só leitura e tem a mesma licença do 0 A.D. Se ele não carregar, ficam os desenhos da D-081. `?casasdesenho` mostra só os desenhos e `?casaslisas` continua voltando às cores chapadas. Pendências: a telha fica esticada nas beiradas do telhado; muros lisos dos lotes, janelas e quinas de pedra ficam como estão; teste em celular e computador de escola.

## D-084 — Retirada dos barris do mercado da Ágora (09/12/2026)

Pedido do professor. O mercado do 0 A.D. agrupa barris, vasos, caixotes e barracas numa malha do nó `market` de `agora0ad.glb`. A montagem no Nikos 2.0 deixa de desenhar os 448 triângulos dos 13 barris. Os demais triângulos e a colocação do mercado são preservados. O arquivo compartilhado é mantido como fonte de leitura, inclusive pelas estoas.

## D-085 — Modelos novos: objetos, pessoas e animais (10/12/2026)

- **Decisão.** Entram no jogo 26 dos 29 modelos 3D que o professor colocou em `modelos/objetos/`, `pessoas/` e `animais/` (originais intactos). Cópias leves para o jogo ficam em `modelos/jogo/` (exceção à regra 2 do `CLAUDE.md`, como D-064 e D-074), geradas com Blender 4.5 na branch `nikos-2-novos-assets-objetos-pessoas-animais`. Aprovação visual do professor em 10/12/2026. A Via Panatenaica mantém D-078.
- **Licença não comercial aprovada.** `ancient_greek_vase.glb` (baemar06, **CC BY-NC-SA 4.0**) entra por autorização do professor (07/12/2026), como a Atena Varvakeion; crédito no Livro. O professor confirmou (07/12/2026) que o jogo nunca será comercial: sem pendência. A licença exige crédito e compartilhamento pela mesma licença (o crédito está no Livro).
- **Não entraram.** `Barrel.glb` (barril de aduelas: anacrônico para Atenas de 415 a.C., que usava pítoi e ânforas; sem licença registrada); `FireTorch01_Art.glb` (2 triângulos, um cartão plano; sem licença registrada).
- **Licenças.** Todos os demais são CC BY 4.0 (vinish.dev, Davide Specchi, dimitryzub, WoodwindsRock, Albert Gregl) ou CC0 (Cleveland Museum of Art, MKG Hamburg). Créditos no Livro dos Deuses (`js/ui/livro.js`) e nos metadados dos GLBs originais.
- **Regras de implantação.** Nada sobre via, muralha, relevo ou missão; objetos soltos a 1,5 u ou mais das vias; seres vivos só em chão livre, sem colisor fantasma, longe de Nikos nem desenhados; quem anda para quando Nikos chega a menos de 3 u. Troca de objeto provisório só depois de o modelo novo carregar.
- **Materiais.** O jogo não tem mapa de reflexos; metalicidade limitada a 0,3 e rugosidade mínima 0,45 (senão o metal sai preto). Verniz (clearcoat) removido dos animais.
- **Pendências.** Definir o local definitivo do tear (hoje ao ar livre, ao lado de uma oficina do Cerâmico; os teares de Nikos não foram trocados: estão ligados à mãe tecendo e a um cartão da missão).
- A taverna modular da D-080 já contém utensílios. O mobiliário da branch de origem é adicionado apenas se a construção retornar à reserva procedural.

## D-086 — Padaria e moinho, estalagem e banhos como modelos isolados (10/12/2026)

O professor aprovou a inclusão dos três modelos isolados na coleção da paridade, com base nas capturas da branch `nikos-2-padaria-moinho` em `57021aa`. A cópia local parte de `4b2a606` e preserva o GLB, a fonte Blender e os dados e scripts de verificação de cada montagem. A padaria inclui os dois moinhos em um mesmo GLB.

As montagens ficam disponíveis em `modelos/padaria/`, `modelos/hospedaria/` e `modelos/banhos/`, sem vínculo com o carregamento do jogo. Qualquer implantação no Cerâmico depende de comparação visual no mesmo local e aprovação específica do professor.

**Permissão registrada.** Em 10/12/2026, após ser informado da divergência entre o registro MIT no projeto e a restrição pública do pacote de reodesuxz, o professor confirmou que possui permissão para a redistribuição das peças incorporadas às montagens isoladas. A confirmação cobre os jarros dos três modelos e o banco de pedra da estalagem. O texto da licença do pacote de origem foi preservado, e a atribuição consta em `ASSETS.md`. A inclusão local e o envio ao GitHub são autorizações distintas.

## D-087 — Prévia jogável da padaria, da estalagem e dos banhos no Cerâmico (10/12/2026)

O professor aprovou no chat os três locais apresentados no antes e depois da Etapa 4. A implantação local usa os modelos e medidas da D-086 na Planta C v1.6, sobre a paridade `ef735af`.

| Edifício | X | Z | Orientação aproximada em Y |
|---|---:|---:|---:|
| Padaria e moinho | −199,17 | −131,13 | −159° |
| Estalagem | −152,58 | −167,13 | −46° |
| Banhos | −206,96 | −147,84 | 21° |

As três posições ficam fora da muralha. Padaria e banhos ladeiam o caminho da Necrópole. A estalagem fica recuada do caminho. As posições da padaria e da estalagem são escolhas cenográficas. Os banhos diante do Dípilo têm referência arqueológica, com posição adaptada à Planta C. [Relatório do Instituto Arqueológico Alemão](https://publications.dainst.org/journals/index.php/efb/article/view/1749)

A cobertura abre quando Nikos entra e volta ao sair. A estalagem tem piso de cima e escada. Os pontos de visita `?visita=padaria`, `?visita=estalagem` e `?visita=banhos` facilitam a inspeção. Planta C, vias, missões, população e os três GLBs existentes foram preservados. A aprovação da posição autorizou a prévia jogável local. O envio à paridade exige aprovação específica.

## D-088 — Interior visitável da Estoa de Zeus Eleutherios (10/12/2026)

Pedido do professor: melhorar só o interior da Estoa de Zeus já existente (lote `zeus_stoa` da Planta C v1.6, 8 × 20 u, centro −68; −49, frente para o leste), sem reconstruir o prédio, sem mexer na fachada, nas medidas externas, na posição, nas missões, nos diálogos e sem pessoas novas. Referência: a prancha `docs/referencia/Interior da Stoa de Zeus Eleutherios.png`.

**Como era.** O modelo `stoa` do 0 A.D. (`0ad/agora0ad.glb`) é oco, mas o lote inteiro era um bloco sólido (D-038): ninguém entrava. Por dentro, o modelo tinha um corredor de 3,5 u e, no meio do salão, uma parede solta com um painel de mosaico, uma porta de bronze, um quadro com Pégaso e um escudo.

**O que mudou (só dentro da colunata).**
- A estoa de Zeus usa uma cópia própria do mesmo modelo, sem o que estava dentro do salão (parede solta, painéis, porta, escudo e um vaso). Telhado, colunata, degraus, empenas e paredes de fora são os mesmos triângulos, no mesmo lugar e na mesma altura (as outras três estoas continuam instanciadas como antes).
- Salão inteiro de 6 u de fundo e 15 u de comprimento, com piso de lajes (o do próprio modelo) a 0,68 u.
- Fileira central de 4 colunas jônicas, com o dobro do vão da colunata da frente (8 colunas da frente para 4 de dentro), feitas com a própria coluna do modelo (base, fuste e capitel), com o fuste alongado até a viga. Nenhum GLB novo.
- Paredes por dentro: reboco claro, soco de calcário, filete vermelho e faixa de meandro azul e vermelha (hipótese de policromia, como na prancha). As paredes norte e sul acompanham as duas águas do telhado.
- Madeiramento à vista (hipótese): viga longitudinal sobre as colunas internas, tirantes a cada 2 u, pendurais, viga da cumeeira, frechal, caibros a cada 1 u e forro de tábuas (por dentro não aparecem mais as telhas do modelo). Nada passa do telhado: a superfície do modelo foi medida no jogo (6,15 u na cumeeira, caindo 0,222 u por u).
- Bancos corridos de pedra junto às paredes oeste (três trechos), norte e sul, como na prancha.
- Colisões por peça: paredes, bancos, colunas internas e da frente; entra-se pelos vãos da colunata, subindo os dois degraus. Tudo dentro do lote: quem anda fora dele anda igual. As pedrinhas soltas da praça continuam no mesmo lugar (o sorteio trata o lote como antes).
- Câmera: dentro do salão vale o modo de interior das casas (P.interior), mais baixo e mais perto (4,5 u, inclinação 0,3) para ficar sob as vigas; as colunas e as paredes novas desviam a câmera.

**Fora, de propósito.** Pinturas de Eufranor (séc. IV a.C.), escudos dedicados (o de Cídias é de 279 a.C.) e estátuas internas: posteriores a 415 a.C. Nada de altar, mesas de comércio ou móveis de casa: a estoa continua um pórtico público, aberto para a praça. A estátua e o altar de Zeus Libertador continuam diante da estoa, como estavam.

**Fontes.** Thompson, H. A. "Buildings on the West Side of the Agora", *Hesperia* 6 (1937): planta com a fileira interna jônica e as alas salientes; Camp, J. M. *The Athenian Agora* (1986); Pausânias 1.3.3–4 (pinturas de Eufranor e escudos, posteriores). Policromia, madeiramento, bancos e número exato de suportes são hipóteses de representação, como diz a prancha.

**Arquivos.** `js/mundo/estoa-zeus.js` (novo); `js/mundo/agora.js` (a estoa de Zeus deixa de ser bloco sólido e de ser oclusor inteiro; a altura do modelo é a do chão antes do piso novo); `js/jogador/camera.js` (`P.interiorCam` opcional); `js/mundo/agora-extras.js` (pedrinhas fora do salão); `tests/fumaca.js` (a estoa de Zeus sai da checagem de lote sólido e ganha a sua).

## D-089 — Reforma do exterior da Casa de Nikos (11/12/2026)

Pedido do professor, com execução e publicação em `nikos-2-paridade` autorizadas no próprio pedido. Direção: casa ateniense comum de 415 a.C., sóbria, bem conservada e habitada, sem ar monumental. Substitui, só para esta casa, o "Casa de Nikos fica como está" da D-081. Comparação em `docs/img/casa-nikos-exterior/`.

**O que entrou (só por fora).**
- Embasamento de pedras irregulares em três fiadas, com pedras maiores nas quinas, soleira e degrau gastos.
- Paredes rebocadas (#D8CBB2) com manchas, trincas, falhas que mostram o adobe, escorridos, barro respingado e sombra sob o beiral; leve ondulação.
- Sete janelas pequenas e altas, com moldura de madeira, peitoril de pedra e portadas de tábuas (a casa não tinha nenhuma).
- Porta: batentes em dois degraus, verga de madeira, duas folhas de tábuas com travessas, pregos e argola, abertas para dentro; pequeno beiral de telhas sobre a entrada.
- Telhado de telhas lacônias (canais e capas, fiadas sobrepostas, variação de tom) em três alas em volta do pátio, com cumeeiras, espigões, rincões, empenas na frente, forro de tábuas e caibros aparentes. Sai o retângulo solto que fazia de telhado num quarto.
- Terra escurecida, pedrinhas e tufos secos junto aos muros.

**Cobertura que some.** Telhado, verga e beiral da porta somem quando Nikos está em casa, quando a câmera passa sobre ela ou quando ficariam entre a câmera e Nikos. Dentro, a casa é vista como antes.

**O que não mudou.** Planta C, lote, cômodos, pátio, móveis, família, avô, missões, diálogos, objetos, colisões, pisos, oclusores da câmera (continuam sendo só as paredes antigas) e todas as outras construções.

**Reaproveitamento.** INVENTARIO-ASSETS atualizado e consultado, junto com o GREEK-ARCHITECTURE-MODULAR-KIT. Aproveitado: a foto de reboco do `0ad/casas.glb` (a mesma da D-082), como grão sobre as paredes. Os módulos residenciais do kit (`res-telhas`, `res-porta_dupla`, `res-janela_alta`, `res-embasamento_pedra`, 12 a 804 triângulos, em vãos de 2,2 u) ficaram de fora: são mais simples que o pedido e não encaixam nas medidas desta casa. Nenhum GLB ou imagem novos; o resto é geometria e canvas feitos no código (`js/mundo/casa-nikos-exterior.js`).

**Referências de forma.** Nevett, *Ancient Greek Housing*; Camp, *The Athenian Agora*; Tsakirgis sobre casas e oficinas atenienses (Casa de Simão, casas do Areópago); Olinto como comparação: soco de pedra, adobe rebocado, poucas aberturas altas para a rua, pátio central, telha de barro. São referências gerais citadas no pedido, não conferidas página a página nesta rodada; posição das janelas, forma do telhado e beiral da porta são hipóteses de representação.

**Custo.** Cerca de 75 mil triângulos e uns 20 desenhos a mais, perto da casa. FPS não medido em notebook escolar (o professor pediu prioridade à qualidade).

## D-090 — Estoa Pintada da Ágora (11/12/2026)

O professor autorizou testar e subir a Estoa Pintada. A entrada modular usa `modelos/agora/estoa-pintada.glb` no lote existente (X −12, Z −65, 29 × 7 u). O edifício de bancada mede 28,98 × 6,98 × 6,00 u. A fachada dórica tem 24 vãos e o interior tem 12 colunas jônicas lisas. A relação entre os vãos e os tríglifos usa a Estoa Pintada como referência. [ASCSA, relatório de escavação](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=9)

Os quatro quadros e os três escudos das funções da D-060 são reposicionados juntos, mantendo os recursos procedurais. O modelo do 0 A.D. fica como reserva em caso de falha do GLB novo. O cartão, os bancos, o colisor do lote, o oclusor de câmera e as demais estoas conservam a lógica anterior. A coluna interna e as telhas são adaptações de MMC Works, CC BY 4.0, com créditos no Livro e junto do modelo.

## D-091 — Hefesteion e Estoa Real visitáveis (11/12/2026)

Integração autorizada pelo professor em `nikos-2-paridade`. O Hefesteion ocupa o lote X −92, Z −38 (20 × 9 u, fachada para leste) e retoma os materiais e ornamentos do Nikos 1.0 em um períptero dórico de 6 × 13 colunas. Uma escadaria de acesso sobe a encosta existente até a porta oriental, aberta para a visita. A cela sem colunata segue a proposta de Miles e Lynch. Os temas dos murais, Atena no tear e Hefesto na forja, foram escolhidos para o jogo. [Estudo em Hesperia, 2024](https://ascsa.edu.gr/publications/hesperia/article/93/2/191-250)

A Estoa Real ocupa o lote X −73, Z −65 (20 × 6 u, pórtico para sul). O modelo de estudo para 415 a.C. tem oito colunas dóricas entre duas antas e um salão coberto. Pisos, paredes e colunas recebem colisores próprios. As coberturas ficam translúcidas com Nikos por dentro. Cada construção conserva sua versão e colisão anteriores como reserva de carregamento. [Créditos dos modelos](../modelos/agora/LICENCAS.md)

## D-092 — Acabamento da Ágora e painéis da Estoa Pintada (11/12/2026)

Revisão local dos pedidos do professor. O talude do Hefesteion aproxima o terreno do crepidoma e acompanha a escadaria oriental, mantendo a Planta C v1.6 e a implantação D-091. A Estoa Real ganha luz difusa nos materiais de calcário e reboco do GLB existente.

Os quatro painéis da Estoa Pintada ganham ilustrações de Énoe, Amazonas, tomada de Troia e Maratona. São reconstituições modernas no estilo dos murais do Hefesteion, baseadas nos temas e na ordem de Pausânias. O cartão permite ampliar Maratona e propõe uma leitura para a aula. Os escudos e os quadros antigos de reserva permanecem. [Pausânias, 1.15](https://digmill.perseids.org/commentary/116)

## D-093 — Acabamento interno do Bouleutério (11/12/2026)

Acabamento na sala da Planta C, centro X −68, Z −21, lote de 13 × 15 u, frente para leste. Mantém as três fileiras retas, os doze conselheiros, o orador, o escriba, as colisões e as quatro falas da cena. Assentos de madeira sobre o escalonamento de cantaria deixam espaço para as pernas dos conselheiros. A tribuna ganhou soco, corpo e tampo de pedra. A mesa retangular do 0 A.D. já usada no Níkos (D-079) foi reaproveitada nas mesmas dimensões da reserva, com díptico de cera e estilete em cima. Um assento baixo fica na posição do escriba.

As plantas publicadas mostram hipóteses distintas para a posição e o arranjo dos assentos do Novo Bouleutério. A madeira é uma escolha plausível. As dimensões da Planta C, as três fileiras, a tribuna e a mesa são a configuração didática do jogo. [Plantas de Travlos e Dinsmoor, acervo Perseus](https://perseus-aa.github.io/items/aa_57.html) · [Planta alternativa, ASCSA](https://agathe.gr/id/agora/image/1997.03.0395)

## D-094 — Revisão do Bouleutério e acesso à Estoa Pintada (12/12/2026)

O acabamento cênico do Bouleutério incorpora juntas nas lajes, rodapé de cantaria, faixa ocre, perfis dos bancos e vigas internas. O teto fica opaco para a câmera sob as vigas e translúcido quando visto de cima com Nikos na sala. A cena do Conselho usa os mesmos pontos e diálogos.

O GLB da Estoa Pintada ganha pisos escalonados e colisões de paredes e colunas, medidos pelo modelo existente. O salão fica disponível depois que o GLB modular carrega. Se o modelo de reserva for usado, seu colisor continua valendo. A Estoa Sul segue com o lote sólido da montagem legada.

## D-095 — Estoa Sul visitável; Fonte Sudeste, Altar, Heróis Epônimos e Heliaia segundo as pranchas (12/12/2026)

Branch `nikos-2-estoa-sul-monumentos`, a partir de `nikos-2-paridade` (1073901). Planta C v1.6 sem mudança. Pedido do professor.

- **Estoa Sul** (`js/mundo/estoa-sul.js`): o lote deixa de ser um bloco sólido. Colunata, colunas internas e oito salas no fundo, com refeitórios, sala dos pesos e medidas, arquivo e depósito. **Não há prancha.** A base é a Estoa Sul I (c. 430–420 a.C.). O número de salas (8, contra cerca de 16 nas reconstituições) é adaptação do jogo, assim como a distribuição dos usos. Com Nikos numa sala, a parede da frente fica transparente.
- **Fonte Sudeste, Altar dos Doze Deuses, Heróis Epônimos e Heliaia**: refeitos pelas pranchas de `docs/referencia/`, num módulo para cada um. Onde a prancha se contradiz: os leões da fonte seguem a planta e a vista interna (paredes laterais); os bancos da Heliaia seguem a planta; a base de Leagros fica a oeste, como no texto; o monumento dos heróis tem o eixo norte–sul da Planta C.
- **Modelo novo** `modelos/agora/estatuas-agora.glb` (três heróis e a cabeça de leão), gerado por `docs/modelagem/estatuas-agora.py` no Blender 4.5. O inventário de assets não tinha peça aprovada para reaproveitar. Vasos, oliveiras, telhas e materiais já existentes no jogo foram reaproveitados.
- **Desvios conhecidos:** abertura do altar com cerca de 1,3 u (a prancha pede 1,0; Nikos precisa passar); guirlanda e vinho derramado mantidos no altar; na Heliaia, a mesa das urnas fica um pouco ao fundo do centro e há duas tribunas baixas para acusador e acusado; a fonte tem cerca de 31 mil triângulos (a prancha pede 5 a 10 mil).

## D-096 — Tólos segundo a prancha (13/12/2026)

Branch `nikos-2-tolos-prancha`, a partir de `nikos-2-paridade` (073754b). Planta C v1.6 sem mudança (Ø 12 u em −64, −3). Módulo novo `js/mundo/tolos.js`; nenhum GLB ou imagem novos (reaproveitados: textura e telhas da Ágora, oliveira do 0 A.D.). Comparação em `docs/img/tolos/`.

- Porta a leste, base de dois degraus, faixa ocre, friso de pedra, cobertura cônica com caibros e anel de madeira, seis colunas, cinco mesas com banquinhos, estante a oeste, balança e ânforas a norte, mato, pedras e duas oliveiras. Sete prítanes, como antes, agora sentados às mesas.
- **Decisões do professor:** sem camas (a prancha não as mostra; saiu "Veja as camas" da fala e "da mesa" virou "das mesas"); telhas em fiadas curvas, como nos desenhos da prancha, e não em losango como no quadrinho de materiais.
- **Saíram** os dois pares de braseiros da porta (a prancha não os mostra).
- **Adaptações:** porta com 1,7 u de vão (Nikos tem 1,1); mesas vazias do leste a 40° (planta: 36°) e com um banquinho só, para a entrada ficar livre; parede com 4,2 u (a prancha propõe ~4,0–4,5); colunas e telhado seguram a câmera.
- **Peso:** a prancha não dá meta. Perto do Tólos, cerca de +42 mil triângulos (+3 a +5%) e as mesmas chamadas de desenho; dentro dele, menos do que antes. FPS em celular real não medido.

## D-097 — Aviso de lugar, interior da Estoa Real e estátuas do Hefesteion (13/12/2026)

Pedidos do professor. Planta C v1.6 sem mudança.

- **Aviso de lugar** (`js/ui/onde.js`): no alto da tela, sempre, o prédio em que Nikos está, ou a via histórica em que pisa (Via Panatenaica, Via Sagrada, Academia, Necrópole, Muros Longos), ou a região. Feito para computador; abaixo de 900 px de largura ou 500 de altura fica escondido, até o professor decidir o celular. O aviso rápido (toast) desceu para baixo dele.
- **Estoa Real** (`js/mundo/estoa-real-interior.js`), pela prancha "Leis expostas na Estoa Real": oito painéis de leis entre as colunas da frente (texto dos dois lados), quatro colunas internas, paredes de reboco liso, lajes, vigas, bancos de madeira, mesa do escriba, duas mesinhas com rolos, o escriba e três leitores. A pedra do juramento vem da prancha geral. As colunas da frente ficaram mais claras. A fachada continua com 8 colunas (a planta da prancha nova mostra 10).
- **Grafia dos painéis:** a da prancha (ΤΗΣ ΠΟΛΕΩΣ), que é posterior a 403 a.C. Em 415 a.C. a escrita ática seria ΤΕΣ ΠΟΛΕΟΣ. Trocar só se o professor pedir.
- **Hefesteion:** só as estátuas de Hefesto e Atena em bronze, no fundo da cela (pedido do professor: o resto da prancha do interior fica como está, inclusive as pinturas). Modelos próprios e leves (`modelos/agora/estatuas-hefesteion.glb`, cerca de 7,8 mil triângulos). Dentro da cela a câmera chega mais perto e mais baixa, para as estátuas aparecerem. O inventário não tinha Hefesto; a Atena Prómacos do jogo passaria de 90 mil triângulos.

## D-098 — Tiranicidas segundo a prancha (13/12/2026)

Branch `nikos-2-tiranicidas`, a partir de `nikos-2-paridade`. Pedido do professor. Planta C v1.6 sem mudança: centro X −18, Z −43, sem rotação. Comparação em `docs/img/tiranicidas/`.

- **Lugar:** o pedido citava a Acrópole. O monumento fica na **Ágora**, como na prancha, na Planta C e no cartão do jogo.
- **Modelo próprio** `modelos/agora/tiranicidas.glb` (cerca de 1,2 MB, 19.715 triângulos), com `harmodio` e `aristogiton` como objetos separados, gerado por `docs/modelagem/tiranicidas.py` no Blender 4.5. O inventário de assets não tinha corpo humano adequado. Pedestal feito no jogo (`js/mundo/tiranicidas.js`), 3,6 × 2,6 × 0,8 u, único volume que bloqueia.
- **O que se sabe:** grupo de bronze de Crítio e Nesiotes, 477/476 a.C., em lugar do grupo de Antenor levado pelos persas. Os originais se perderam. A forma vem das cópias romanas de Nápoles, em que braços e a cabeça de Aristogíton são restauros. [Harmodius and Aristogeiton (sculpture)](https://en.wikipedia.org/wiki/Harmodius_and_Aristogeiton_(sculpture)) · [Museu de moldes de Cambridge](https://museum.classics.cam.ac.uk/collections/casts/harmodios-and-aristogeiton-tyrant-slayers)
- **Escolhas:** a prancha chama a vista principal de "leste", mas a planta dela mostra o grupo avançando para leste, o que põe essa vista ao sul. Segue-se a planta. Por isso o ponto do cartão passou para o sul do monumento. As duas pranchas divergem no braço do manto: vale a principal (braço estendido).
- **Nudez heroica**, como na prancha e nas cópias antigas, resolvida de modo discreto.
- **Desvio conhecido:** nos desenhos da prancha as figuras parecem maiores em relação ao pedestal do que nas medidas escritas nela (cabeça a 1,8–1,9 u). Valem as medidas.

## D-099 — Dez barracas na Ágora, pela prancha (13/12/2026)

Branch `nikos-2-barracas-teste`, a partir de `nikos-2-paridade`. Pedido do professor. Planta C sem mudança. Prancha: `docs/referencia/Ágora de Atenas_ Dez Barracas Comerciais.png`. Comparação em `docs/img/barracas-prancha/`.

- **Barracas** (`js/mundo/barracas-prancha.js`): cereais, verduras, carne, cestaria e ferramentas numa segunda fileira em X −18; queijos, mel, perfumes (X −24), tecidos e calçados (X −18) numa ruazinha ao sul da Via Panatenaica. O centro livre da praça e as vias continuam livres. Cada uma tem vendedor e colisão.
- **Porta da Estoa Sul:** a coluna de X −24 não passa de Z 1. Mais ao sul ela tapa a entrada (a fumaça acusou isso na primeira posição).
- **Prensa de azeite:** saiu do meio das barracas, de (1,5; −26) para (7; −40).
- **Sem modelo novo:** peças feitas no próprio jogo, mais GLBs de comida que já existiam.
- **O que se sabe:** a própria prancha diz que as formas exatas das barracas são hipotéticas.
- **Ainda diferente da prancha:** trançado dos cestos pouco visível; ferramentas mais quadradas; tecidos lisos, sem estampa nem caimento; sandálias simplificadas; toldos e madeira com menos textura.
- **Falta:** falas e cartões das barracas novas; teste em celular e no computador da escola; medir o desempenho.

## D-100 — Falas dos vendedores das dez barracas (13/12/2026)

Branch `nikos-2-barracas-teste`. Pedido do professor. Textos em `js/missao/barracas-textos.js`, no formato das outras conversas (uma ideia por tela e a comparação com hoje).

- **Como funciona:** "Conversar" bem na frente de cada banca, com o selo "…" que vira "✓". Alcance curto (1,1 u), para não tomar o lugar das pessoas que já conversavam. Ficam fora de `CONVERSAS`: a contagem das 10 conversas e 6 perguntas não muda.
- **Conferidos por busca:** os plateenses na banca de queijo fresco no último dia do mês ([Lísias 23.6](https://atlas.perseus.tufts.edu/library/passage/urn:cts:greekLit:tlg0540.tlg023.perseus-eng2:6/text/)); a oficina do sapateiro Simão, que é tradição posterior e discutida ([Simon the Shoemaker](https://en.wikipedia.org/wiki/Simon_the_Shoemaker), por isso a fala diz "dizem"); o corte do couro em volta do pé ([vaso do sapateiro, Ashmolean](https://ashmolean.org/node/178701)); a piada de Aristófanes com moedas na boca (achada em *Assembleia das Mulheres*, que é posterior a 415; a de *Vespas*, de 422, não foi reconferida).
- **De conhecimento corrente, não reconferidos agora:** maza e importação de trigo; a mãe de Eurípides (*Acarnenses*); Prometeu e a divisão do sacrifício (Hesíodo); mel do Himeto; roupa tecida em casa; forjas perto do Hefesteion; perfume à base de azeite, lécitos e conversa nas perfumarias.
- **Testes:** fumaça 282 de 283 na rodada completa (1366x768); a única falha era a contagem de selos, ajustada para 16 + 10 vendedores e conferida à parte. Não testado: celular, computador da escola e FPS.

## D-101 — Fecho da Ágora por ora: os cinco itens das pranchas (13/12/2026)

Branch `nikos-2-agora-final`, a partir de `nikos-2-paridade`. Pedido do professor: aprovou as pranchas e pediu os cinco itens, com liberdade para não copiar tudo. Planta C v1.6 sem mudança. Comparação em `docs/img/agora-final/`. Sem modelo novo: tudo feito no jogo (`js/mundo/agora-casa.js` reúne parede, piso, degraus e telhado), mais a mesa e a oliveira que já existiam.

- **Arquivo do Bouleutério** (`bouleuterio-interior.js`): salinha no canto sudoeste, com porta, estantes de rolos, tabuinhas, mesa, arca e ânfora. O banco do fundo e o banco sul ficaram mais curtos; o primeiro assento do fundo andou 0,25 u. A fachada dessa prancha não vale.
- **Casa da Moeda** (`casa-moeda.js`): a prancha menor. 7 × 9 u no mesmo lugar, aberta a oeste, fornalha, bigorna, mesa dos discos, cunhos, balança. A prancha do prédio de 28,9 × 27,2 m não foi seguida (é posterior e não cabe).
- **Strategeion** (`strategeion.js`): prancha "Painel". 10 × 8 u, porta a leste, três salas. Sem o mapa de parede da prancha (sem base para 415 a.C.). O texto do cartão passou a dizer que o interior é reconstrução do jogo.
- **Entrada noroeste** (`hermas.js`, `agora-marcos.js`): 20 hermas (9 na fila antiga e 11 dos dois lados da rua, três delas sobre uma base comum), marcos com a inscrição em L, dois marcos a leste da Tólos e uma bacia de água. A base das três não imita texto: são riscos.
- **Pritaneu** (`pritaneu.js`): 8 × 9 u (o lote tem 15 × 12, mas a encosta da Acrópole toma o canto sudoeste e a rua passa a nordeste), entrada virada para leste, salão com quatro leitos, pátio com oliveira, fogo de Héstia e depósito. Sem cartão nem conversa novos. **Lugar e forma são hipótese.**
- **Ainda diferente das pranchas:** sem textura de foto nem pintura; cabeças das hermas, lanças, rolos e móveis simplificados; pessoas paradas; salas menores e mais vazias que nos desenhos.

## D-102 — Montanha da Acrópole modelada no Blender (13/12/2026)

O professor escolheu a montanha inteira no Blender e aprovou o estilo de rocha e muralha da face norte. Aprovada inteira em 14/12/2026 e ligada por padrão; `?montanha=antiga` volta à encosta anterior.

- **Aprovados pelo professor:** norte, leste e sul (13/12/2026) e oeste (14/12/2026): arrimo do pátio dos Propileus, muro e mureta na borda de fora da rampa, torre de Atena Nice em blocos, lajes na borda do piso.
- **Arquivos:** `modelos/acropole/montanha-{norte,leste,sul,oeste}.glb` (63.124 triângulos, 4,1 MB), `mato.json` (200 plantas que o jogo já tinha) e `chao-oeste.json` (101 vértices do terreno que recuam para trás do arrimo).
- **Acabamento aprovado em 14/12/2026:** grão da pedra desenhado no próprio jogo (sem arquivo novo), 200 plantas (eram 140) e lajes refeitas.
- **Falta:** medir em computador escolar.
- **Não muda:** Planta C v1.6, altura de 24 u, chão onde se pisa, inclinação e colisão.
- **Teatro:** a rocha recua e sobe atrás da última fila; nenhuma arquibancada mudou.
- **Hipóteses:** posição e tamanho das grutas; a grande gruta a leste segue a localização do santuário de Aglauro. Tambores em pé no muro norte: as fontes consultadas confirmam o reaproveitamento, não a posição. Contrafortes do sul ficaram de fora: data não confirmada para 415 a.C.
- `jogo.html` ganhou um ícone de aba embutido, para o navegador não pedir um arquivo que não existe.
- Oeste, hipótese do jogo: altura e desenho do muro da rampa, mureta em degraus e lajes. Ficaram de fora a porta Beulé, o pedestal de Agripa e a escadaria romana, posteriores a 415 a.C.

## D-103 — Propileus reconstruídos, no tamanho maior (14/12/2026, branch `nikos-2-propileus`)

O professor autorizou a peça de teste ("Sim, pode fazer") e, vendo os dois tamanhos, escolheu o maior ("Quero o B"). Forma das alas pela maquete do Museu da Acrópole; o resto pela prancha própria (`referencia/propileus/LEIA-ME.md`).

- **Modelo:** `docs/modelagem/propileu.py` → `modelos/acropole/propileu.glb` (35 mil triângulos, 2,7 MB). Coluna dórica do acervo (`modelos/jogo/objetos/doric-column.glb`), reduzida. Sem esculturas nem pintura na fachada; antes o jogo mostrava métopas vermelhas e tímpano azul, que o prédio não tinha.
- **Planta C v1.7** = v1.6 + lote dos Propileus de 9 × 18 para 14,4 × 22 (mesmo centro).
- **Colisões e pisos:** `js/mundo/acropole-propileu.js`, com as medidas do modelo. Nikos cruza a passagem do meio, passa entre as colunas e pelas cinco portas. As alas são fechadas.
- **Mudaram de lugar:** Atena Hígia, as duas lamparinas da saída e o começo da rota dos visitantes.
- **Volta atrás:** `?propileu=antigo`, ou sozinho se o modelo não carregar.
- **Diferenças da prancha:** sem a escadaria (em 415 a.C. a subida era rampa; a escada de mármore é romana, séc. I d.C.), piso leste sem o desnível de 1,75 m, alas sem interior.
- **Testes:** `acropole-teatro` 40 de 40; `fumaca` 282 de 283, a falha era a lista de GLBs autorizados, que ganhou `propileu.glb` e foi conferida à parte. Não testado: celular, computador da escola e FPS.

## D-104 — Partenon aberto: Nikos entra andando (peça de teste, 14/12/2026)

- **Pedido do professor:** o interior não estava acessível; abrir o Partenon, arrumar o interior e depois o exterior.
- **Onde:** só com `?partenon=novo` (`js/mundo/partenon-aberto.js`). Sem a chave, o jogo não muda. Aguarda o ok dele.
- **Disposição:** pela planta dele: pórtico leste, sala da deusa com colunata em U e espelho d'água, parede, sala do tesouro com 4 colunas jônicas, pórtico oeste.
- **Missão e visita:** acontecem lá dentro, falando com o guarda. Três falas e três perguntas mantidas.
- **Diferenças da prancha:** teto de madeira hipotético, sem os painéis pintados com figuras do corte, sem grades no pórtico oeste.
- **Testes:** `partenon` 27 de 27 (modo novo); `acropole-teatro` 40 de 40 (modo novo); `fumaca` 283 de 283 (modo atual). Peso de desenho diante da estátua parecido com o do jogo atual. Não testado: celular, computador da escola e FPS.

## D-105 — Partenon: lado de fora (peça de teste, 14/12/2026)

- **Aprovado pelo professor:** o interior (D-104); pediu o lado de fora.
- **Onde:** só com `?partenon=novo` (`js/mundo/partenon-exterior.js`). Sem a chave, o jogo não muda.
- **Feito:** colunas dóricas caneladas, tríglifos em relevo, 92 métopas, friso das Panateneias, cornija, dois frontões esculpidos, telhado de mármore com telhas, acrotérios e antefixas.
- **GLB novo:** `modelos/acropole/partenon-esculturas.glb` (35 mil triângulos, 0,7 MB), modelo próprio gerado por `docs/modelagem/partenon-esculturas.py`, sem malha nem textura de terceiros.
- **Temas (tradição antiga):** frontão leste, nascimento de Atena; oeste, disputa com Poseidon, com a oliveira; métopas: gigantes (leste), amazonas (oeste), centauros (sul), Troia (norte). A posição de cada figura é hipotética; as métopas repetem 4 cenas e o friso, 2 trechos.
- **Prancha não copiada:** o telhado de barro dos cortes (o do Partenon era de mármore).
- **Câmera:** no pórtico oeste, as colunas daquele lado ficam translúcidas.
- **Testes:** `partenon` 30 de 30; `acropole-teatro` 40 de 40 (modo novo). Não testado: celular, computador da escola e FPS.

## D-106 — Partenon: esculturas com escaneamentos antigos (peça de teste, 14/12/2026)

- **Pedido do professor:** refazer as esculturas, com rostos, anatomia e panos de verdade. Ele autorizou baixar três modelos do Zenodo (Scan the World, CC BY-NC-SA 4.0, a mesma licença da Atena Varvakeion).
- **Onde:** só com `?partenon=novo&esculturas=novas`. Sem a segunda chave, ficam as esculturas da D-105.
- **Feito:** centro do frontão leste (Hefesto, Zeus e Atena) e uma métopa (Sul II do Partenon, a original), no lado sul, perto do canto leste.
- **GLB:** `modelos/acropole/partenon-esculturas-teste.glb`, 2,6 MB, 33,7 mil triângulos, relevo fino em textura. Roteiro: `docs/modelagem/partenon-esculturas-antigas.py`. Fontes, licença e partes completadas: `modelos/acropole/LICENCA-esculturas-antigas.txt`.
- **Hipotético:** o centro do frontão se perdeu; a cena é montagem de estátuas de épocas diferentes. Na métopa, cabeça, braço e pé do guerreiro e partes do centauro foram completados.
- **Sem cor nas roupas:** segue a prancha (figuras claras sobre fundo azul). As originais eram pintadas.
- **Falta, se ele aprovar:** o resto dos dois frontões, as outras métopas e o friso; crédito no Livro antes de ligar por padrão.
- **Testes (14/12/2026, 1366 × 768):** `partenon` 30 de 30 (com as duas chaves); `fumaca` 283 de 283 (sem chave). `acropole-teatro` não foi rodado de novo. Não testado: celular, computador da escola e FPS.

## D-107 — Partenon: todas as esculturas refeitas (14/12/2026)

- **Pedido do professor:** aprovou a peça da D-106 e pediu para terminar no mesmo estilo ("não precisa ser perfeito").
- **Onde:** só com `?partenon=novo&esculturas=novas`. Se algum arquivo falhar, ficam as esculturas da D-105.
- **Feito:** os dois frontões inteiros; 12 cenas de métopa (3 por lado: gigantes a leste, amazonas a oeste, centauros ao sul, Troia ao norte); 8 trechos de friso (cavaleiros, carros, homens com jarros e lira, bois, moças, entrega do manto, deuses sentados). A procissão sai do oeste pelos dois lados e termina nos deuses, a leste.
- **Como:** corpo articulado a partir do Bronze de Artemísio e a Atena Varvakeion; cavalos, boi e mulheres vindos do 0 A.D. Nada novo foi baixado.
- **Licenças separadas:** `partenon-*-figuras.glb` é CC BY-NC-SA 4.0; `partenon-*-cavalos.glb` é CC BY-SA 4.0. Não fundir as malhas dos dois. Textos em `modelos/acropole/LICENCA-partenon-*.txt`.
- **Peso:** quatro GLBs, de 1,4 a 3,1 MB e até 39 mil triângulos cada (8,4 MB no total, somente com a chave ligada). O lado que a câmera não vê fica desligado, e o friso some a mais de 75 unidades. Triângulos na vista dos frontões: leste 1,06 milhão antes, 0,86 depois; oeste 0,91 antes, 0,69 depois; do chão, no canto, 2,02 antes, 2,06 depois.
- **Hipotético:** poses e composições são reconstrução didática, não cópia das cenas originais. Cada lado repete 3 métopas; no original as 92 eram diferentes. Gigantes usam saiote para a sala de aula.
- **Roteiros:** `docs/modelagem/partenon-figuras.py` e `partenon-esculturas-completas.py`.
- **Falta antes de ligar por padrão:** crédito no Livro, teste em computador da escola e celular.
- **Testes (1366 × 768):** com as duas chaves, `partenon` 30 de 30 e `acropole-teatro` 40 de 40. Sem chave, só foi conferido que o jogo abre sem erro; o `fumaca` foi interrompido a pedido do professor. Antes de subir, rodar o `fumaca`.

## D-108 — Erecteion em obras com as Cariátides, e Acrópole nova ligada por padrão (14/12/2026)

- **Aprovado pelo professor em 14/12/2026**, junto com as esculturas. O Partenon aberto (D-104, D-105), as esculturas (D-106, D-107) e o Erecteion passam a valer **por padrão**. Voltam atrás com `?partenon=antigo`, `?esculturas=antigas` e `?erecteion=antigo`. Arquivo: `js/mundo/erecteion.js`.
- **Tamanho:** os pórticos não cabiam no lote 18 × 10 da Planta C. O professor viu duas maquetes e escolheu a **opção B**: lote 18 × 15, crescendo para o sul (z de 55 a 69,8). **Planta C v1.8** = v1.7 + esse lote; o campo `dz` desloca o centro do lote 2,5 para o sul, sem mexer no ponto do lugar.
- **Pronto na peça:** pórtico sul com seis Cariátides; pórtico leste com 6 colunas jônicas e norte com 4; paredes altas de blocos, com o topo em degraus onde a obra segue; andaimes, guindaste, blocos e operários; Pandroseion refeito com a oliveira.
- **Cariátides:** escaneamento de uma estátua original (Scan-the-World, CC BY-NC-SA 4.0, baixado com o ok do professor). Capitel e antebraços completados. 8 mil triângulos, 0,8 MB, repetida seis vezes.
- **Diferenças da prancha:** as seis Cariátides estão prontas (pedido do professor; a prancha mostra uma ainda em bloco); sem telhas de barro (o telhado era de mármore); terreno plano, sem o desnível; interior só para ver de fora.
- **Hipotético:** o estágio da obra em 415 a.C. Está dito nos dois cartões, que ganharam texto novo.
- **Conteúdo:** o cartão "Erecteion (em obras)" deixa de dizer que as Cariátides não foram colocadas. O cartão "Construção do Erecteion" diz que as obras continuavam. A missão de Atena não mudou.
- **Testes (modo padrão):** `partenon` 30 de 30, `erecteion` 8 de 8 (novo), `acropole-teatro` 40 de 40; Livro, mapa e aviso de lugar conferidos à parte. `fumaca` 283 de 283 (adaptado ao Partenon aberto, 1366 × 768). **Falta:** computador da escola, celular e FPS.
- **Corrigido ao ligar por padrão:** na etapa do Partenon, "Mostrar o caminho" deixava Nikos atrás da parede lateral e a luz apontava através dela. Agora a luz aponta primeiro para a porta leste e depois para o guarda (`rumoAoGuarda`), e o atalho deixa Nikos diante da porta (`chegada`, opcional na etapa).

## D-109 — Partenon: entrar só andando, sem botão de visita (14/12/2026)

- **Pedido do professor:** tirar a entrada que se abre com Enter; quer entrar no Partenon andando.
- **Feito:** no Partenon aberto, o ponto "Conversar com o guarda" (visita livre, D-073) não aparece mais. A etapa da missão da Atena ("Falar com o guarda", com as perguntas) continua.
- **Deixa de aparecer:** as três falas de curiosidades do guarda na visita livre. O código fica, usado por `?partenon=antigo`.

## D-110 — Partenon: caminho até a porta leste (14/12/2026)

- **Aprovado pelo professor:** guiar até a porta leste, mantendo a planta (a entrada em frente aos Propileus leva só à sala do tesouro).
- **Feito:** pedras no chão dos Propileus, pelo lado norte, até a porta leste; ramal até o lado oeste, onde aparece o aviso "A deusa olha para o nascer do sol". Sem colisão e sem Planta C nova.
- **Hipotético:** o caminho é sinalização do jogo, não um piso documentado.

## D-111 — Zeus Libertador e o altar, diante da Estoa de Zeus (15/12/2026, branch `nikos-2-zeus-agora`)

- **Pedido do professor:** trocar o boneco pintado de branco por modelo próprio e melhorar o altar. Imagens aprovadas pelo professor em 15/12/2026.
- **Reaproveitamento:** o INVENTARIO-ASSETS não tem Zeus; o altar de lá (`marble-altar`) é pequeno e de outro formato. O modelo adapta `docs/modelagem/tiranicidas.py` (corpo, cabeça, redução e cozimento).
- **Feito:** `modelos/agora/zeus-eleutherios.glb` (12.946 triângulos, 1 malha, 1 material, 0,9 MB): barba, himácion, cetro na mão esquerda e raio na direita (o cartão do lugar diz que a estátua segura um raio). Altar de calcário com degraus, placas, cornija, muretas e leito de cinzas; as oferendas do cartão continuam. Pedestal novo. Tudo em `js/mundo/zeus-agora.js`.
- **Mantido:** lugar e colisão da estátua e do altar, altura do tampo (1,3 u), oferenda da missão e textos. A guirlanda que ficava em volta do altar (`agora-ornatos.js`) passou para a frente dele.
- **Documentado:** Pausânias (1.3.2) cita, junto à estoa, uma estátua de Zeus chamado da Liberdade.
- **Hipotético:** aparência, pose, tamanho, data e material (bronze com raio e cetro dourados) da estátua; forma e decoração do altar e do pedestal. Bronze também porque a estátua clara sumia contra as colunas brancas.

## D-112 — Chão do alto da Acrópole: rocha irregular e caminhos de terra (15/12/2026, branch `nikos-2-acropole-chao`)

- **Pedido do professor:** tirar o topo liso e as faixas amarelas; rocha irregular e caminhos de terra batida. Imagens aprovadas pelo professor em 15/12/2026.
- **Causa das faixas:** os caminhos `acropole_topo` e `acesso_oliveira` da Planta C, desenhados por `buildRoads` (`cidade.js`) como fita de uma cor só. Havia ainda um retângulo da mesma família diante da escada leste do Partenon (`acropole.js`).
- **Feito:** `js/mundo/acropole-chao.js`, uma malha fina (11.620 triângulos, uma chamada de desenho) com textura gerada no próprio jogo, sem arquivo novo. Os dois caminhos têm o mesmo traçado, agora em terra batida com borda irregular. A terra passa também por baixo das pedras que levam à porta leste (D-110), que continuam.
- **Não muda:** Planta C, onde se pisa, inclinação e colisão (D-102). O relevo novo tem no máximo 6 cm e é só aparência.
- **Documentado:** o topo da Acrópole é rocha calcária natural, irregular. **Hipotético:** o desenho das rachas, os tons e o aspecto dos caminhos.
- **Fica para outra tarefa:** o quadrado claro junto do Grande Altar.

## D-113 — Muralha norte: tambores e friso reconhecíveis (15/12/2026, branch `nikos-2-muralha-norte`)

- **Pedido do professor:** os blocos dos templos destruídos pelos persas pareciam janelas. Imagens aprovadas pelo professor em 15/12/2026.
- **Causa:** o próprio modelo `montanha-norte.glb`. Os tambores saíam pouco do muro e pareciam quadrados; os tríglifos eram blocos azulados soltos. As peças desenhadas em `acropole-vida.js` não apareciam: ficam escondidas com a montanha nova e só voltam com `?montanha=antiga`.
- **Feito, em `docs/modelagem/acropole-montanha.py`:** 11 tambores (eram 14) mais largos e salientes, com sombra na curva, alturas diferentes e ressalto de içamento; entablamento em três fiadas (eram duas), com arquitrave, filete, tríglifos de três barras, métopas lisas e cornija. Fundo das caneluras azul-escuro.
- **Não muda:** lugar das peças, altura da muralha e colisão. Os arquivos leste, sul e oeste saíram idênticos byte a byte.
- **Documentado:** tambores do templo inacabado anterior ao Partenon e entablamento do templo antigo de Atena reaproveitados na muralha norte; o entablamento, na ordem em que ficava no templo.
- **Hipotético:** quantidade, medidas e posição exata das peças; tambores em pé (as fontes divergem entre em pé e deitados); restos de azul.
- **Fontes:** https://en.wikipedia.org/wiki/Older_Parthenon e https://en.wikipedia.org/wiki/Old_Temple_of_Athena (consulta por resumo de busca); Hurwit 1999, já citado na D-059.

## D-114 — Grande Altar assentado na rocha, com fogo e fumaça naturais (15/12/2026, branch `nikos-2-grande-altar`)

- **Pedido do professor:** tirar o quadrado claro do chão, assentar o altar na rocha e trocar o fogo em cone. Imagens enviadas e subida autorizada pelo professor em 15/12/2026.
- **Prancha:** `docs/referencia/03_Acropole_Culto_a_Atena.png`.
- **Feito:** saíram as lajes de 14 × 14 u; a área ritual é a própria rocha (D-112). `js/mundo/grande-altar.js`: degrau, três fiadas de blocos, borda saliente, leito de cinzas afundado com carvão e lenha, guirlanda de folhas nos lados sul e leste. `js/mundo/fogo.js`: línguas de fogo e rolos de fumaça animados, calculados no jogo, sem arquivo novo; dá para usar em outros altares.
- **Diferenças para a prancha:** o degrau continua com 7 × 4,6 u, para manter a colisão; o corpo tem 5,84 × 3,44 u (prancha: cerca de 6 × 4). Altura de 1,55 u (prancha: cerca de 1,5).
- **Não muda:** lugar e colisão do altar, pessoas e animais do sacrifício e área livre para andar.
- **Hipotético:** forma, medidas e decoração do altar.
- **Não feito:** o altar de Zeus, na Ágora, continua com o fogo em cone.

## D-115 — Templo de Atena Nice com o acabamento dos Propileus novos (15/12/2026, branch `nikos-2-atena-nike`)

- **Pedido do professor:** dar ao templo, que era de caixas, o acabamento dos Propileus. Imagens aprovadas e subida autorizada pelo professor em 15/12/2026.
- **Prancha:** `docs/referencia/73542a26-1f50-491c-9f01-ea8a7b43e2a5.png`, quadro 3. Comparação em `docs/img/atena-nice/`.
- **Feito, em `js/mundo/atena-nice.js`:** três degraus, 4 + 4 colunas jônicas caneladas, cela de blocos com dois pilares na entrada, arquitrave em três faixas, friso em relevo nos quatro lados, frontões lisos, telhas, acrotérios dourados, estátua refeita e piso de lajes no bastião. Saíram o tímpano azul, a faixa de meandro e o friso pintado.
- **Sem GLB novo:** a coluna é a do Erecteion (`erecteion.js`); as figuras são as de `partenon-relevos-figuras.glb` (crédito já no Livro). Se esse arquivo falhar, o friso fica liso.
- **Bastião:** a caixa antiga duplicava a torre de blocos da montanha (D-102). Agora fica escondida, só para a câmera, e volta se a montanha nova não carregar ou com `?montanha=antiga`.
- **Não muda:** lugar do templo e colisão do bastião. Nikos continua sem subir nele.
- **Diferenças para a prancha:** plataforma de 6,6 × 4,5 u (prancha: 8,27 × 5,44 m); estátua de madeira sem asas, com romã e elmo, em vez da figura dourada alada (D-042); piso de lajes em vez de rocha; sem meias-colunas nas paredes.
- **Fora:** a mureta das Vitórias, posterior a 415 a.C.
- **Hipotético:** aparência da estátua, azul do friso, disposição das figuras, forma dos acrotérios e piso do bastião. As cenas são adaptadas das do Partenon, não cópias do friso original.

## D-116 — Três bronzes da Acrópole com modelos próprios (15/12/2026, branch `nikos-2-bronzes`)

- **Pedido do professor:** trocar os bonecos pintados de bronze por estátuas de verdade. Imagens aprovadas e subida autorizada pelo professor em 15/12/2026.
- **Acervo e pranchas:** nada que servisse no inventário; não há prancha destas três estátuas.
- **Feito:** `docs/modelagem/bronzes-acropole.py` → `modelos/acropole/bronzes.glb` (24 mil triângulos, 1,9 MB), com as ferramentas de `tiranicidas.py` e o manto de `zeus-eleutherios.py`. Cidadão de barba, com manto e bastão, mão erguida em oração; jovem atleta com coroa de folhas, disco e pano na cintura; Atena Hígia com peplo, égide, elmo, lança e tigela de oferendas. Montagem em `js/mundo/bronzes-acropole.js`.
- **Bases:** com degrau e borda; a de Atena Hígia passou a ser redonda.
- **Não muda:** lugar, altura das bases e colisão. **Mudou a direção:** o cidadão e o atleta olham para a Via Sagrada; Atena fica de costas para a coluna.
- **Volta atrás:** se o modelo não carregar, aparecem as figuras simples de antes.
- **Documentado:** a base de Atena Hígia, assinada por Pirro, junto da coluna sul do pórtico leste (D-059).
- **Hipotético:** a aparência das três estátuas. O cidadão e o atleta são tipos genéricos, não obras conhecidas. Atletas costumavam ser representados nus; o pano na cintura é escolha para uso em sala de aula.

## D-117 — Casa das arréforas na Acrópole (15/12/2026, branch `nikos-2-espacos-vazios`)

- **Pedido do professor:** nos espaços vazios da Acrópole, fazer a casa das arréforas, Zeus Polieu e Ártemis Braurônia mais completa, com o sentido de cada lugar explicado. Ruínas do templo antigo e Pandíon ficam de fora. Um lugar por vez; este é o primeiro. Imagens aprovadas e subida autorizada pelo professor em 15/12/2026.
- **Prancha:** `docs/referencia/73542a26-1f50-491c-9f01-ea8a7b43e2a5.png`, quadro 7. Mapa da proposta em `docs/img/espacos-acropole/mapa-proposta.jpg`.
- **Feito:** `js/mundo/casa-arreforas.js`: casa de 7 × 6,2 u com pórtico de quatro colunas ao sul, sala com tear, banco com vasos, mesa com cesto fechado e cesto de lã, pátio murado a oeste. Uma mulher tece, uma menina ajuda e outra joga bola no pátio. Cartão "Casa das arréforas" diante do pórtico.
- **Diferenças da prancha:** uma sala só, sem as divisões internas da planta; quatro colunas, como na planta (o desenho da fachada mostra duas); janelas com grade de madeira, sem vidro; pórtico revestido por dentro e pedra aparente por fora; tamanho reduzido (a prancha dá cerca de 11 × 11 m).
- **Câmera:** com Nikos na sala, o telhado e o forro somem para a câmera ver de cima, como nas casas do Cerâmico. Em primeira pessoa, ficam.
- **Documentado:** alicerces de prédio quadrado com colunata e pátio junto da muralha norte; as arréforas e o rito dos cestos (Pausânias 1.27.3); a participação delas no peplo (Harpocrácio); o campo de bola das arréforas na Acrópole (Pseudo-Plutarco, Vida de Isócrates, https://www.attalus.org/translate/orators1.html).
- **Hipotético:** que o prédio fosse a casa delas; paredes, cores, telhado, móveis, as roupas e as cores do peplo no tear.
- **Planta C:** não mudou. A casa é cenário acrescentado, como o recinto de Ártemis (D-060).
- **Acervo:** o `greco-roman_loom.glb` traz uma parede de exposição junto, por isso o tear foi montado com peças simples.

## D-118 — Santuário de Zeus Polieu na Acrópole (15/12/2026, branch `nikos-2-zeus-polieu`)

- **Pedido do professor:** segundo dos três lugares novos (ver D-117). Imagens aprovadas e subida autorizada pelo professor em 15/12/2026.
- **Prancha:** `docs/referencia/73542a26-1f50-491c-9f01-ea8a7b43e2a5.png`, quadro 8.
- **Feito:** `js/mundo/zeus-polieu.js`: recinto irregular de cerca de 13 × 12 u, com o canto sudeste em degraus como na planta da prancha, muro baixo, portão a oeste (de frente para o Grande Altar), altar com cevada e trigo, casa de culto com duas colunas a sudoeste, oliveira, cercado com cocho. Boi vivo diante do altar, sacerdote e moça com cesto. O machado repousa sobre uma pedra. Cartão "Zeus Polieu".
- **Cuidado para a sala de aula:** a morte do boi é contada em uma frase e não é encenada.
- **Diferenças da prancha:** tamanho reduzido (ela estima 42 × 35 m); muro mais baixo, para ver o altar de fora; sem os ciprestes; a casa de culto só se olha de fora.
- **Documentado:** o culto, o rito do boi e do machado (Pausânias 1.24.4 e 1.28.10); os cortes na rocha a nordeste do Partenon.
- **Hipotético:** forma e altura do muro, portão, altar, casa, cercado, oliveira, aparência do machado. O sentido do rito é discutido; o cartão dá uma explicação e avisa da discordância.
- **Planta C:** não mudou; cenário acrescentado, como em D-060 e D-117.
- **Código:** a parede de pedra em fiadas e o telhado de quatro águas da D-117 passaram para `agora-obra.js` (`paredeFiadas`, `telhadoQuatroAguas`) e servem aos dois prédios. A casa das arréforas ficou igual.

## D-119 — Ártemis Braurônia e o cavalo de Troia de bronze na Acrópole (15/12/2026, branch `nikos-2-artemis-brauronia`)

- **Pedido do professor:** terceiro dos três lugares novos (ver D-117), mais completo que o recinto da D-060, com o cavalo de Troia de bronze. Imagens aprovadas e subida autorizada pelo professor em 15/12/2026.
- **Prancha:** `docs/referencia/73542a26-1f50-491c-9f01-ea8a7b43e2a5.png`, quadro 5.
- **Feito:** `js/mundo/brauronion.js` substitui o recinto de 12 × 8 u da D-060 por um pórtico em U de 17,8 × 10,2 u, aberto para o norte: colunas com o pé vermelho, estuque com barra vermelha, madeiramento à vista, telhado de telhas com as águas unidas nas quinas. No pátio, altar e cavalo de bronze sobre base. Roupas penduradas e dobradas, caixas, espelhos e figurinhas de barro. Sacerdotisa, mãe e filha. Cartões "Ártemis Braurônia" e "O cavalo de Troia"; o parágrafo sobre o santuário saiu do cartão das estelas.
- **Modelo novo:** `modelos/acropole/cavalo-troia.glb` (15.911 triângulos, 1,5 MB), próprio, gerado por `docs/modelagem/cavalo-troia.py`. Não havia cavalo parado aproveitável no inventário. Se não carregar, fica só a base.
- **Diferenças da prancha:** tamanho reduzido (ela dá 39,4 × 16,9 m); 5 colunas no fundo, uma a menos que na planta dela, para passar com folga; parede fechada do lado de fora das alas; sem os arbustos. O cavalo não está na prancha.
- **Documentado:** pórtico com duas alas, sem templo; culto; cavalo de Estrongilião oferecido por Queredemo (IG I³ 895, c. 420–415 a.C.); Menesteu, Teucro e os filhos de Teseu espiando (Pausânias 1.23.8). As listas de roupas (IG II² 1514–1531) são do século IV a.C., posteriores ao jogo; o cartão avisa.
- **Hipotético:** cores, telhado, móveis, objetos expostos, altar, forma do cavalo e das portinholas, lugar exato do cavalo no pátio.
- **Planta C:** não mudou.
- **Código:** `cobrirAguas` em `agora-obra.js` faz telhado, fundo e cumeeiras de qualquer conjunto de águas; `telhadoQuatroAguas` passou a usá-la.

## URB-02B — Implantação experimental do 056 (14/12/2026)

O professor autorizou uma prova jogável em worktree próprio. O contorno da Planta C v1.7 continua com 28 × 22 u, e a faixa entre X 41,5 e 44,5 fica reservada à viela. Os centros da URB-02A foram mantidos. Os pivôs são compensados com o envelope de cada GLB V2, à escala original.

P1 e P2 ficam voltadas ao norte, R1 ao sul e a loja C1 à rua leste. M1 e A1 ficam voltadas à viela. Um colisor por casa mantém os vãos cenográficos. A implantação aguarda avaliação visual do professor na opção `?urb056=1`.

## URB-02C — Fachadas do 056 (14/12/2026)

O professor aprovou visualmente a implantação URB-02B no commit `a3d70b2`. Para melhorar a integração, a URB-02C trata três frestas estreitas e o encontro a oeste do lote com ligações localizadas. A loja abre para o piso de pedra no recuo leste e a oficina para o piso de terra junto à viela. Permanecem as seis casas nas posições, dimensões, alturas e orientações aprovadas, com circulação pública na faixa X 41,5 a 44,5. A prévia da URB-02C aguarda avaliação visual.

## URB-02DE — Comércio e circulação no 056 (14/12/2026)

O professor aprovou visualmente as fachadas da URB-02C no commit `aaa8880` e autorizou executar as duas etapas em conjunto. A loja fica voltada para leste, com atendimento na sala de frente. A oficina de acabamento de cerâmica aproveita a sala voltada à viela, com a soleira disponível para circulação. No recuo de 2,5 × 4 u optou-se por um banco que deixa passagem livre. Vale o perímetro e as casas da Planta C já aprovados. Os pedestres usados no ensaio são temporários e removidos ao final da sessão de teste. A prévia aguarda avaliação do professor.

## URB-02FG — Vida cotidiana no 056 (15/12/2026)

O professor informou a conclusão da URB-02DE e pediu para prosseguir com a população. Quatro pessoas ficam paradas em atividade e duas caminham: a mulher com hídria pela viela e o freguês pela rua leste, com parada no balcão. Quem caminha contorna Nikos pelo lado com espaço, aceita uma esquina ocupada como alcançada e desiste da loja se Nikos ocupar a entrada por 3 s. Não há agenda, missão nem modelo novo. A quantidade é experimental. Visual aprovado pelo professor em 15/12/2026 (commit `3a7d1bc`).

## D-120 — Santuário de Asclépio, a oeste do Teatro de Dioniso (15/12/2026, branch `nikos-2-asclepio`)

- **Pedido do professor:** santuário pequeno na encosta sul da Acrópole. Plano e imagens aprovados por ele em 15/12/2026 (`docs/img/asclepio/`). Envio ainda não autorizado.
- **Feito:** `js/mundo/asclepio.js`: recinto de 21 × 14,6 u (x 45 a 66, z 118,4 a 133) junto à rocha, muro pela metade, portão de madeira ao sul, templo pequeno com telhas, Asclépio e Higeia, altar, bica, abrigo com esteiras, ex-votos, andaime e onze pessoas. `js/missao/asclepio-atividades.js`: cartão "Santuário de Asclépio" e três falas.
- **Documentado:** inscrição de Telêmaco, IG II³ 4, 665, com trechos restaurados: fundação e altar em 420/19 a.C., muro a partir do portão de madeira em 415/4, portões em 414/3.
- **Hipotético:** medidas de tudo, forma do templo, da fonte e do abrigo, aparência e posição das estátuas e dos objetos. Os ex-votos datados que encontramos são do século IV a.C. A ligação entre a chegada do culto e a peste é contestada (Wickkiser); o cartão não a afirma e a fala do velho só lembra a peste.
- **Estela de Telêmaco:** a pedra é de cerca de 400 a.C., posterior ao jogo. Em vez dela pronta, um escultor começa a talhar. É uma hipótese, aprovada pelo professor.
- **Fora:** a estoa dórica de dois andares (cerca de 300 a.C.) e o poço sagrado (data discutida).
- **Planta C:** não mudou; cenário acrescentado, como em D-060 e D-118. Nenhum quarteirão, rua ou peça do teatro foi alterado.
- **Código:** `andaime` de `erecteion.js` passou a ser exportada. Nenhum modelo novo.
- **Limite conhecido:** no abrigo, a câmera de trás fica sobre o telhado do templo e Nikos aparece em silhueta.

## D-121 — Colina das Musas mais alta, com a muralha subindo e trilha (15/12/2026, branch `nikos-2-asclepio`)

- **Pedido do professor:** a colina era um cone liso de altura 13, sem caminho. Peça de teste e imagens aprovadas por ele em 15/12/2026 (`docs/img/musas/`). Envio à `nikos-2-paridade` autorizado por ele em 16/12/2026.
- **Relevo:** `js/mundo/musas-relevo.js`, usado por `Hg` em `planta.js`. Cume de cerca de 20 (a Acrópole tem 24), crista de (-91; 143) a (-69; 151) na direção da Pnyx, contorno `PE` traçado para não encostar em quarteirão nem na elipse da Pnyx. Fora do contorno e da trilha, o chão é exatamente o de antes.
- **Muralha:** traçado em planta igual. A base acompanha o relevo, em degraus de até 4 u no trecho da colina (antes, 6 u), e a encosta continua do lado de fora.
- **Trilha:** sai da rua ao norte, em (-71,5; 104,5), sobe em zigue-zague por cerca de 90 u, cortada na encosta, e termina num mirante ao lado da muralha, em (-79,5; 155,5). Inclinação máxima medida de 0,37 (cerca de 20°).
- **Desenho:** `js/mundo/musas.js`: malha fina sobre o morro, calcário rachado (o mesmo desenho do chão da Acrópole), pedras, mato e oliveiras do 0 A.D. que o jogo já usa. Nenhum modelo novo.
- **Documentado:** é a colina mais alta da cidade depois da Acrópole; a muralha de Temístocles subia por ela e descia a sudoeste (Theocharaki 2011, p. 83).
- **Hipotético:** forma exata, distância entre a muralha e o cume, trilha, posição de pedras e plantas.
- **Fora, por serem posteriores a 415 a.C.:** monumento de Filopapo, fortaleza de Demétrio e diateíchisma. Casas na rocha e estrada de Koile ficam para etapas futuras.
- **Planta C:** o JSON (v1.8) não mudou. A entrada `musas` continua com altura 13 e serve de base; o ajuste local fica no código.
- **Limites conhecidos:** a muralha segue lisa, como no resto da cidade. No mirante ela é mais alta que Nikos; o campo aparece pela câmera de trás.

## D-122 — Muralha da cidade com as peças do 0 A.D. (16/12/2026, branch `nikos-2-muralhas`)

**Pedido do professor:** trazer as muralhas do Nikos 1.0. Aprovou o trecho de teste do Portão Norte (antes e depois) e pediu a muralha inteira.

- **O que muda:** a volta inteira da muralha veste o modelo `../nikos/modelos/0ad/muralha.glb` (muro com ameias, torres, arco de portão). Arco nos portões Norte, Leste, Porta Sagrada e na saída para o Pireu. O Dípilo continua portão de pátio (D-033), com muros e torres de pedra e as portas de antes; o muro de proteção (D-050) também. A verga sobre o Erídano (D-037) é de pedra.
- **Código:** `js/mundo/muralha.js`, chamado por `cidade.js` e `ceramico.js`. `?muralha=antiga` volta aos volumes simples; se o GLB falhar, eles também ficam.
- **Colisão:** traçado e colisores do muro sem mudança. Entram colisores nas torres novas, que avançam para fora da cidade.
- **Conferido no navegador:** sem furos ao longo do muro (amostra de 0,5 u), portões Norte, Leste e Sagrado atravessáveis, saída do Pireu continua fechada, as duas passagens do Dípilo e o corredor do muro de proteção livres, sem erro no console.
- **Teste completo antes de subir:** `tests/fumaca.js` 283 de 283 (1440 × 900, página recém-aberta). Envio autorizado pelo professor em 16/12/2026.
- **Não feito:** FPS no computador da escola, celular. As Muralhas Longas até o Pireu não entram nesta decisão.

## D-123 — Quarteirão 056 ligado por padrão (16/12/2026, branch `nikos-2-liga-056`)

- **Pedido do professor:** ligar no jogo o quarteirão que ele já tinha aprovado (URB-02B a URB-02FG).
- **O que muda:** só o padrão em `js/config.js`. `?urb056=0` volta ao bloco simples; se as casas não carregarem, o bloco simples continua no lugar.
- **Teste completo antes de subir:** `tests/fumaca.js` 283 de 283 (1440 × 900, página recém-aberta). Envio autorizado pelo professor em 16/12/2026. FPS no computador da escola e celular não testados.

## D-125 — Céu e passar do dia, teste (16/12/2026, branch `nikos-2-ceu-teste`)

- **Pedido do professor:** trazer o céu e o passar do dia, como já havia no Nikos 1.0, antes das fachadas do resto da cidade.
- **O que muda:** com `?ceu=teste`, `js/mundo/ceu.js` põe céu em degradê, sol, nuvens, lua e estrelas, e muda a cor da luz e da neblina. A etapa da missão define a hora (amanhecer em casa, dia na Acrópole, entardecer na volta ao avô, noite no passeio livre); um botão troca à mão. Sem o parâmetro, nada muda.
- **Situação:** o professor viu as imagens e autorizou o envio em 16/12/2026; ligado por padrão (`?ceu=antigo` desliga). `tests/fumaca.js` 283 de 283 (1440 × 900). Sem lamparinas de rua ainda. Celular e computador da escola não testados.

## D-126 — Tochas nas portas (16/12/2026)

- **Pedido do professor:** trazer as tochas e lamparinas de rua do Nikos 1.0.
- **O que muda:** `js/mundo/tochas.js` põe 12 tochas fracas presas na parede, só ao lado das portas (casa de Nikos e prédios públicos da Ágora e o Pritaneu); acendem com o anoitecer do céu (D-125). A primeira versão, com 113 postes pelas ruas, o professor pediu para trocar. `?tochas=antigo` desliga. Casas comuns e portões da muralha ficaram sem: os modelos não dão a posição da porta.
- **Nota histórica:** Atenas clássica não tinha iluminação pública; as tochas de rua são liberdade do jogo, herdada do 1.0.
- **Situação:** o professor viu as imagens e autorizou testar e subir (16/12/2026); ligadas por padrão. Falta ver no celular e no computador da escola.

## D-127 — Chão da cidade e dos arredores (16/12/2026)

- **Pedido do professor:** fazer o chão, pensando bem para ficar bom.
- **O que muda:** `js/mundo/chao.js` troca a aparência do terreno: terra batida na cidade, ruas de cascalho desenhadas no próprio chão (saem as fitas lisas), praça da Ágora de cascalho claro (em 415 a.C. não era calçada de laje), capim seco fora da muralha, calcário nas encostas, margem verde no rio, sombra no pé das paredes, tufos e pedras soltas. Texturas feitas na hora, nenhum arquivo novo.
- **O que não muda:** relevo, altura em que se pisa e colisão. `?chao=antigo` volta ao chão anterior.
- **Situação:** o professor viu o antes e depois e autorizou testar e subir (16/12/2026); ligado por padrão. Falta ver o desempenho no computador da escola e no celular.

## D-128 — Quatro acertos: fogo de Zeus, tochas, abrigo do Asclépio e quarteirão 067 (16/12/2026)

- **Pedido do professor:** arrumar as quatro pendências abaixo.
- **Fogo do altar de Zeus:** o cone laranja e o cone de fumaça dão lugar ao fogo de `js/mundo/fogo.js`.
- **Tochas:** `js/mundo/tochas.js` passa de 12 para 70, ainda só em portas e fracas: casas comuns com fachada (a porta se acha com raios na frente do modelo), casas do Cerâmico e os cinco portões da muralha, por dentro e por fora. Sem postes de rua.
- **Abrigo do Asclépio:** a palha é uma malha à parte e some em 3ª pessoa enquanto Nikos está debaixo dela.
- **Quarteirão 067:** a casa `H03_A_Intermediaria` encurta 0,2 u no fundo (`kz` em `pilotos.json`, aplicado ao modelo, às colisões e aos pisos) e deixa de entrar nas duas vizinhas.
- **Situação:** testado em Edge no notebook, antes e depois; `tests/residencial.js` 28 de 28 e `tests/residencial-interiores.js` 52 de 52. `tests/fumaca.js` 283 de 283 (o teste de Zeus passou a achar o fogo pelo nome). O professor viu o antes e depois e autorizou o envio em 16/12/2026. Falta ver no celular e no computador da escola.

## D-129 — Areópago, etapa 1: só o relevo (16/12/2026, branch `nikos-2-areopago-relevo`)

- **Pedido do professor:** trocar o cone liso por uma colina de calcário, com patamar, rochas na borda, trilha e plantas. Caminho escolhido no estudo: B (Nikos assiste a um julgamento de homicídio). O julgamento, os bancos, o altar, as pedras e as pessoas **não** entram nesta etapa. Aprovado em 17/12/2026; entrou na main em 21/12/2026.
- **Relevo:** `js/mundo/areopago-relevo.js`, usado por `Hg` em `planta.js`. Patamar plano de 12 × 8 em y = 8,3, centrado em (-25; 62); blocos de calcário com fendas; rochas na beirada sudoeste, com a mais alta em y = 10. Fora da elipse da Planta C o chão é exatamente o de antes (1,2 milhão de pontos comparados, nenhuma diferença).
- **Trilha:** segue o traçado `areopago` da Planta C, com a quina arredondada, 2 u de largura. Sai da Via Panatenaica, passa pela baixada que já existia entre as duas colinas e sobe até o patamar. Inclinação na subida: 0,56; na descida da sela, 0,68 (já era assim). Limite do jogo: 0,78.
- **Desenho:** `js/mundo/areopago.js`: malha fina, 11 degraus naturais (só desenho: Nikos anda na rampa), 62 rochas, 8 oliveiras, 46 arbustos e 120 tufos. Plantas do 0 A.D. que o jogo já usava.
- **Arquivo novo:** `modelos/0ad/geology-rocks.glb` (5,6 KB, 117 triângulos), a forma de `gray_rock1` e `highland2` do 0 A.D., CC BY-SA 3.0, sem textura. `gray1` foi examinada e ficou de fora por ser simples demais. Roteiro: `docs/modelagem/rochas-0ad.py`.
- **Planta C:** o JSON (v1.8) não mudou.
- **Muda para o jogador:** a encosta quebrada é mais íngreme, então sobe-se pela trilha. A parte da colina por onde dá para andar cai de cerca de 91% para cerca de 58%.
- **Documentado:** colina de calcário nu, separada da Acrópole por uma sela. **Hipotético:** patamar, forma das rochas, degraus e posição das plantas. A escada antiga conhecida fica a sudeste; a trilha do jogo vem do nordeste, como na Planta C.
- **Imagens:** `docs/img/areopago/`.

## D-130 — Nikos com rosto, corpo e roupa novos (17/12/2026, branch `nikos-2-nikos-novo`)

- **Pedido do professor:** os personagens estavam feios, "parecem bonecos". Ele viu o rosto em peça de teste ("ficou melhor"), depois o corpo, e autorizou pôr no jogo e enviar ao GitHub.
- **O que muda:** só Nikos. Cabeça com cabelo em cachos, mãos com dedos, pés, túnica com dobras, cinto e manto sobre o ombro esquerdo, modelados no Blender (cerca de 23 mil triângulos). Módulo `js/personagens/nikos-corpo.js`; arquivos em `modelos/jogo/pessoas/nikos/`.
- **O que não muda:** esqueleto, animações, movimento, colisão e missão. As outras pessoas continuam com o boneco anterior. `?nikos=antigo` volta ao Nikos anterior, que também aparece se os arquivos não carregarem.
- **Nota histórica:** Nikos sem barba, cerca de 20 anos. A base histórica dos cachos não foi conferida; pés descalços e idade podem mudar por decisão do professor.
- **Situação:** `tests/fumaca.js` 282 de 283 no notebook (1366 × 768); a única falha era a lista de GLBs autorizados, que ainda não tinha os dois arquivos de Nikos; foram acrescentados e conferidos contra a lista, sem repetir o teste inteiro. Depois do teste só mudou essa lista. Tempo de desenho medido com e sem Nikos na tela: sem diferença perceptível (Intel UHD 620). Defeitos conhecidos: na corrida rápida o joelho ainda pode aparecer um pouco pelo manto. Não testado: celular e computador da escola.

## D-131 — Nikos anda no passo de uma pessoa e corre em trote (18/12/2026, branch `nikos-2-nikos-novo`)

- **Pedido do professor:** "o nikos ta correndo muito estranho"; "quero ele andando normal". Ele viu três opções em animação de teste e autorizou a terceira.
- **O que muda:** com W, Nikos anda a 1,9 unidade por segundo (antes 6), com a animação de caminhada; com Shift, continua a 11, mas com o trote (`Jog_Fwd_Loop`) no lugar da corrida de velocista (`Sprint_Loop`), e as pernas do trote ficam no máximo 1,45 vez mais rápidas que o normal (antes quase 2 vezes). O ritmo da caminhada de todos passa a considerar ~1 m/s de passo natural do GLB (`speed / 1.2`, antes `/ 1.3`).
- **Por quê:** a 6 unidades/s a caminhada só acompanhava o chão com as pernas a mais de 4 vezes a velocidade; o jogo usava o trote acelerado, que parecia corrida. A corrida de velocista, curvada, ficava estranha com túnica e manto.
- **Troca aceita:** andar com W ficou cerca de 3 vezes mais lento; para atravessar a cidade há o Shift e a tecla C. No trote os pés escorregam um pouco no chão (pouco visível na câmera do jogo). Muda a paridade com o jogo estável, que corre com `Sprint_Loop`; o teste de fumaça foi ajustado.
- **Testes:** `tests/fumaca.js` e `tests/residencial.js` andam com W a 6 u/s enquanto rodam (e voltam ao valor do jogo no fim), porque suas caminhadas conferem caminho e paredes com orçamentos de quadros medidos nessa velocidade.

## D-132 — Abertura e menu principal (18/12/2026, branch `nikos-2-abertura-menu`)

- **Pedido do professor:** fazer a Parte 1 do roteiro de 13/12/2026 (nota `04-Jogos/NIKOS-2-ROTEIRO-DO-JOGO-2026-12-13.md` da Memória Central): abertura curta "O dia de Nikos — Atenas, 415 a.C." e menu principal. Prévia visual aprovada em 18/12/2026 ("Pode seguir"). Também pediu um indicador de carregamento.
- **O que muda:** a tela inicial vira (1) carregamento com barrinha; (2) abertura de ~12 s ao amanhecer, com duas câmeras fixas que andam devagar sobre a cidade já existente (vista do Cerâmico e Acrópole por cima dos telhados), botão Pular (Enter, Esc, toque); (3) menu com Iniciar aventura, Continuar aventura, Explorar Atenas, Aulas de História e Enciclopédia ("em breve"), Configurações e Créditos. Esc durante o jogo volta ao menu (não abre com Livro, mapa grande, conversa ou interior do Partenon abertos); Esc no menu volta ao jogo.
- **Explorar Atenas:** entra com `MIS.on = false` (sem luz dourada e sem gravar progresso); cartões e conversas continuam. Não mexe no motor de missões.
- **Configurações:** vozes (o único som), qualidade Normal/Leve (= `?baixo`, vale ao abrir de novo), abertura com movimento/parada, câmera 1ª/3ª pessoa, lista das teclas. Gravadas em `nikos2-config-v1`. Remapear teclas fica para depois.
- **Versão parada:** com "Parada" ou com o pedido de menos movimento do sistema (`prefers-reduced-motion`), a abertura é uma imagem fixa por 5 s.
- **O que não muda:** capítulo 1, Planta C, missões e salvamento; `#inicio` visível continua significando "jogo parado"; `#btComecar` e `#btContinuar` mantêm os nomes e o que fazem. No modo `#teste` a abertura é pulada e o menu abre direto.
- **Arquivos:** `js/ui/menu.js` (novo), `jogo.html` (bloco `#inicio` e carregamento), `css/jogo.css`, `js/main.js` (`telaInicial`), `js/mundo/ceu.js` (`prenderHora`), `js/config.js` (`KEY_CONFIG`, `lerConfig`, `BAIXO` também pela configuração).
- **Acessibilidade (itens Básicos do checklist que cabem aqui):** menu inteiro por teclado e por toque (A5); botões grandes (A3); começar o jogo em um toque (A12); letra grande e com contraste (A14, A15); configurações guardadas (A25); a abertura não pisca e pode ser pulada ou parada.

## D-133 — Nikos trota no W e corre no Shift, com animações feitas para ele (19/12/2026, branch `nikos-2-andar-mistura`)

- **Pedido do professor:** o andar estava "lento e esquisito" e "muito artificial"; quer o Nikos bonito e natural. Autorizou criar uma caminhada nova; viu em vídeo a caminhada nova (1,7 u/s) e o trote leve novo (3,5 u/s) e escolheu "W trota, Shift corre". Depois: "termine tudo e suba".
- **O que muda:** com W, Nikos trota a 3,5 u/s com uma animação nova (`Nikos_Trote`); com Shift continua a 11 u/s com a corrida de antes (`Jog_Fwd_Loop`, pernas no máximo 1,45 vez mais rápidas, D-131). Há também uma caminhada nova (`Nikos_Andar`, 1,7 u/s), usada abaixo de ~2,2 u/s. As três andam na mesma fase (começam com o calcanhar esquerdo), então a passagem parado → trote → corrida → parado é por peso, sem tropeço. O corpo inclina um pouco para a frente ao arrancar e correr, para trás ao frear e para dentro da curva (feito por código depois do mixer). Só Nikos muda: as outras pessoas da cidade continuam como antes.
- **Como foi feito:** nenhuma caminhada pronta com o mesmo esqueleto e passo longo foi achada (`jogos/nikos/modelos/`, outras branches; os gregos de `modelos/jogo/pessoas/` têm outro esqueleto). As duas animações foram calculadas por script (`docs/personagens/andar/`: `final.py` gera o arquivo a partir do `UAL1_leve.glb`): o pé segue o chão na velocidade do jogo, rola do calcanhar à ponta, a perna é posta por cinemática inversa, a pelve sobe, desce e gira, o tronco gira ao contrário e os braços balançam. A postura dos braços e dedos vem da média do `Walk_Loop`/`Jog_Fwd_Loop` do UAL1. O Blender não foi usado: não estava conectado, e o cálculo direto controla melhor o pé no chão.
- **Arquivo novo:** `modelos/jogo/pessoas/nikos/andar.glb` (92 KB, só esqueleto e duas animações, sem malha). Derivado do esqueleto do UAL1 (Quaternius, CC0); obra própria. Se não carregar, Nikos anda com as animações antigas.
- **Números (u/s):** escorregão do pé no chão, mediana: andar de antes 0,35 (D-131, 1,9 u/s); caminhada nova 0,04; trote novo 0,08 no teste isolado e 0,10 dentro do jogo. Na corrida do Shift (11 u/s) os pés continuam escorregando (troca aceita na D-131). Passada: caminhada 1,53 m por ciclo de 0,90 s; trote 2,31 m por ciclo de 0,66 s.
- **Não feito:** manto e cabelo não balançam: o corpo novo (D-130) não tem ossos para eles e o cabelo vem preso à cabeça; exigiria ossos novos no modelo. Arranque e parada não têm animação própria (a transição é por peso e pela inclinação).
- **Testes:** `tests/fumaca.js` 283 de 283 (1366 × 768, página nova; o teste das animações de Nikos passou a conferir caminhada, trote e corrida); `tests/residencial.js` 28 de 28. Sem erro no console (os 404 de `q022-falha-de-teste` são de propósito). Não testado: celular e computador da escola. Vídeos em `entregas/nikos2-andar-teste/` (fora do Git).

## D-134 — Frases e barra de carregamento de verdade (18/12/2026, branch `nikos-2-carregamento`)

- **Pedido do professor:** "crie frases na abertura do jogo igual tem em Piratininga, uma barrinha de carregamento etc."
- **O que muda:** a tela de carregamento (antes da abertura) ganha (1) barra que enche conforme a cidade é montada (10% a 95%, em oito etapas), com o texto da etapa ("Erguendo as ruas e as muralhas…", "Subindo a Acrópole…" etc.); (2) uma frase de curiosidade sobre Atenas de 415 a.C., sorteada, que troca no tempo de leitura (2 s + 0,4 s por palavra, entre 5 e 14 s) e passa para a próxima ao tocar; 18 frases, sem "Você sabia", com cena e gente.
- **Como:** frases num script dentro do `jogo.html` (roda antes dos módulos, como no Piratininga); `faseCarga(frac, texto)` em `js/main.js` enche a barra e espera um quadro para o navegador desenhar entre os trechos pesados; CSS `.car-*` em `css/jogo.css`. Nenhum módulo novo.
- **Cuidado histórico:** cada frase usa fato conferível (Pnyx e voto de mão erguida, ostracismo com óstraca, relógio de água nos tribunais, jurados sorteados, Hermes mutilados e frota da Sicília em 415 a.C., As Troianas em 415 a.C., Muros Longos, moeda da coruja, pedagogo, ágora = "lugar de reunião", ânforas panatenaicas, mito da oliveira, casas de tijolo de barro, Cerâmico). A de Sócrates (cerca de 55 anos) é aproximação; revisar se o professor quiser outro texto.
- **Acessibilidade:** `aria-live` na frase; com "menos movimento" a barra não tem listras andando.
- **O que não muda:** ordem de construção da cidade, abertura, menu, missão. Custo: oito esperas de um quadro durante a carga.

## D-135 — As pernas de Nikos voltam a ser as do Nikos 1.0 (19/12/2026)

- **Pedido do professor:** depois de ver o trote da D-133 no site ("as pernas estão totalmente malucas"): "volte pro nikos 1.0 as pernas"; "não quero mais perder tempo com isso".
- **O que muda:** Nikos anda e corre como no jogo estável: W a 6 u/s com o trote do GLB (`Jog_Fwd_Loop`, ritmo velocidade ÷ 3,4) e Shift a 11 u/s com a corrida de velocista (`Sprint_Loop`, ritmo velocidade ÷ 5,6); abaixo de 3,2 u/s, `Walk_Loop` com ritmo velocidade ÷ 1,3. Mesmas regras de `jogos/nikos/index.html` (passo das pessoas animadas). A D-133 e a D-131 ficam desfeitas para Nikos; as outras pessoas continuam como antes. `andar.glb` saiu do jogo; o gerador continua em `docs/personagens/andar/` só como registro.
- **Testes:** `tests/fumaca.js` (o teste das animações de Nikos confere caminhada, trote e corrida de velocista).

## D-136 — Pnyx: câmera do orador, câmera da votação e braços que levantam (17/12/2026, branch `nikos-2-pnyx-camera`)

- **Origem:** etapa 1 do "estudo da Pnyx" (17/12/2026); o professor mandou fazer ("Sim, faça"). Só esta etapa: purificação, público sentado, muro e tribuna ficam para depois, cada uma com a aprovação dele.
- **Câmera do orador:** durante a assembleia a câmera fica parada na encosta (11,2 u acima da bema, 1,5 u de lado, 2,7 u sobre o chão), mirando o orador. Nikos fica atrás dela. Usa o `fixar()` que o Partenon já usava (`js/missao/pnyx-assembleia.js`).
- **Câmera da votação:** na contagem passa para o lado da bema (o lado da estrada, sem público) e olha a encosta. Ao sair, `soltarFixo()` devolve a câmera a Nikos.
- **Braços:** o braço da multidão (`js/mundo/pnyx-povo.js`) gira no ombro, de pendurado a erguido, em vez de esticar de um ponto (que visto de cima ou de trás era um disco). Em repouso o braço fica pendurado e visível.
- **Contagem:** a multidão tem 253 cidadãos (o handoff dizia 254; 253 é o número real no jogo).
- **Situação:** `tests/fumaca.js` 283 de 283 (1366 × 768, página recém-aberta). Conferido à mão: orador visível na tribuna e mãos erguidas visíveis na votação. Não testado: celular, computador da escola e FPS. Nenhum teste novo foi acrescentado. Nada enviado ao GitHub.

## D-137 — Pnyx: os cones saem e a multidão ganha uma borda de gente (19/12/2026, branch `nikos-2-pnyx-camera`)

- **Origem:** o professor viu o jogo e disse que os cones da Pnyx "não estão legais"; depois autorizou a troca ("Pode trocar").
- **O que havia:** 34 cones marrons lisos no alto da colina (o "arco decorativo de espectadores" do Nikos 1.0), da altura de uma pessoa mas sem corpo nem rosto; ao lado da multidão pareciam cones de trânsito. A multidão em si estava em fileiras muito certinhas (parecia desfile).
- **O que mudou** (`js/mundo/pnyx-povo.js`): o arco de cones foi tirado. As fileiras agora vão até 25 u da bema e a borda de cima (mais de 21 u) é rala: só 40% das posições recebem gente. Cada pessoa sai um pouco do lugar (até ±0,45 u para frente ou para trás e ±0,25 u para o lado); ninguém se mexe junto da vaga de Nikos. Todos continuam virados para a bema, em chão livre e fora dos corredores das estradas. As cores da multidão não mudaram (o sorteio da posição é separado).
- **Números:** 253 cidadãos antes (a D-136 corrigiu o 254 do handoff), 290 agora. Menor distância entre duas pessoas 0,68 u. Uma chamada de desenho a menos (os cones) e cerca de 9 mil triângulos a mais, na vista que medi. Os cidadãos novos também levantam a mão na votação (são da mesma lista).
- **Situação:** `tests/fumaca.js` 282 de 283 numa janela de 209 × 622; a única falha é a NIK-014 (quadro da cozinha), já documentada como falha em janela pequena e sem ligação com a Pnyx; sem erros de JavaScript. As regras da multidão foram conferidas à parte (todos em chão livre, fora dos corredores, de frente para a bema, vaga de Nikos livre). Conferido à mão em duas vistas, antes e depois. Não testado: celular, computador da escola, FPS e a votação inteira jogada à mão com a multidão nova. Nada enviado ao GitHub e nada commitado.

## D-138 — Chão mais rápido (19/12/2026, branch `nikos-2-pnyx-camera`; a tela de carregamento animada não foi para a main, ver abaixo)

- **Pedido do professor:** conferir se a abertura trava; depois, "começar pelo chão" e "coloque a mensagem carregando com alguma animação, com frases, perguntas, curiosidades".
- **O que se mediu (Edge/pane do Claude, mais lento que um notebook comum):** a página ficava congelada cerca de 12 s: ~3 s carregando os 145 módulos, ~7 s montando a cidade de uma vez só em `iniciar()`, ~1 s dos GLB. Maiores etapas: chão novo 2,6 s, Acrópole 1,1 s, Colina das Musas 1,0 s, cidade 0,7 s.
- **Chão (`js/mundo/chao.js`):** a textura de detalhe (`desenharDetalhe`) calculava o ruído de cada canto da grade em todo pixel. Agora calcula uma vez por canto, por coluna e por linha: resultado **idêntico, byte a byte** (comparado: 0 de 1.048.576 bytes diferentes), 686 ms → 87 ms no Node. Não muda o visual.
- **Tela de carregamento animada: NÃO foi para a main (20/12/2026).** A main já tinha a tela da D-134 (barra por fases e frases que o toque troca). Na junção ficou a da D-134; `carregando.js`, `carregando-fatos.js` e o CSS da tela animada foram retirados. As 42 curiosidades, que foram escritas de memória e ainda **não foram revisadas pelo professor**, estão em `docs/CURIOSIDADES-A-REVISAR.md` e **não aparecem no jogo**.
- **Montagem em etapas (`js/main.js`) — não adotada na junção, a main usa `faseCarga` (D-134); só ficou o aquecimento do primeiro quadro:** `iniciar()` chama `await passo('...')` entre 19 grupos de `construir*`/`ligar*`, na **mesma ordem de antes**; entre uma etapa e outra o navegador pinta e troca o texto. Antes de esconder o carregamento, `renderer.render` aquece o primeiro quadro (compila os materiais e sobe as texturas), para o congelamento não cair depois da tela de carregamento. Aba escondida: `respirar()` tem tempo limite de 120 ms e a abertura não fica parada.
- **Resultado:** a maior trava seguida caiu de ~12 s para ~2 s (chão 1,9 s e primeiro quadro 2,4 s). O tempo total até o menu ficou parecido (~10 a 12 s neste navegador).
- **Diferença conferida:** a cena montada tem os mesmos 1.724 nomes distintos. Na versão nova 369 de 369 pessoas ficam com corpo animado; na antiga eram 365 (4 eram criadas depois de `animarPessoas` listar as pessoas e ficavam com o corpo simples).
- **Não feito (mudaria o desenho, precisa do ok do professor):** o mapa do chão (`desenharMapa`, 2048 × 1707 com desfoque) custa ~1,4 s; em metade da resolução cai para ~0,6 s, com diferença pequena nas bordas das ruas. Também sobram o sorteio de tufos e pedras (0,44 s) e o desenho do primeiro quadro (2,4 s).
- **Situação:** testado no navegador do Claude; falta ver no celular e no computador da escola. **As curiosidades foram escritas de memória, sem consulta a fontes; o professor deve revisar o texto antes de subir** (Sicília 415 a.C., votação na Pnyx, ostracismo, Partenon 438 a.C., 3 óbolos, clepsidra, As Troianas, Longos Muros, mito de Atena e Poseidon, moeda "coruja").

## D-139 — Assembleia sentada e orador geral da Pnyx (19/12/2026)

- O professor aprovou a atualização da branch nikos-2-pnyx-camera. Preservam-se a distribuição de D-137, os corredores, a vaga de Nikos e os seis turnos de fala possíveis. A substituição artística abrange a multidão e o orador geral. Os demais oradores, o escriba e os prítanes continuam com os modelos anteriores.
- Referência visual do projeto: cidadão da Ágora da prancha de personagens, fase 0. A postura sentada na encosta segue [The Greek Miracle, National Gallery of Art](https://www.nga.gov/sites/default/files/migrate_images/content/dam/ngaweb/research/publications/pdfs/the-greek-miracle.pdf#page=49). Poses individuais e combinações de vestuário são escolhas artísticas. A roupa não sinaliza estatuto jurídico.
- Corpos e cabeças formam um lote estático com índices escolhidos pela câmera. Até 22 cidadãos próximos recebem detalhe extra. Os braços usam InstancedMesh e a rotação existente de D-136 para dobrar os cotovelos. O orador usa LOD com troca a 7 unidades e a chave de forma Discurso. Os GLBs são carregados em paralelo com o restante da cidade. As figuras antigas servem de reserva se o carregamento falhar.

## D-140 — Pnyx I, encosta, tribuna e leitura da assembleia (19/12/2026)

O professor pediu uma revisão completa do lugar preservando as pessoas. Mantivemos a orientação da Planta C, o terreno caminhável, as entradas e o desfecho das reuniões. A tribuna baixa recebe lajes apoiadas, quatro degraus dentro do colisor e acabamento de calcário. A contenção acompanha o desnível. O banco passa a fornecer coordenadas relativas ao próprio centro. Antes, os seis assentos usavam a origem da tribuna. Nenhuma malha ou animação de personagem mudou.

A abertura mostra a purificação como reconstrução. A câmera aproxima o orador, os marcadores e o mapa saem durante a sessão e a votação oferece uma síntese opcional das posições. A discussão aborda o custo de discordar em público. Fontes e limites da reconstituição constam de HANDOFF-PNYX.md.

## D-141 — Locomoção e roupa de Nikos, V5 (20/12/2026)

O professor aprovou a publicação da V5 após comparar as prévias. Substitui a D-135 para o protagonista do jogo modular. W caminha a 2 u/s e Shift corre a 4,45 u/s. O passo começa imediatamente para preservar a resposta nas curvas. A troca de marcha tem aceleração gradual. A animação acompanha a distância realmente percorrida e inverte o sentido no recuo.

A partir da biblioteca já carregada, Nikos ganha clipes próprios de repouso, caminhada e corrida, com apoio dos pés e flexão dos joelhos calculados na preparação. A transformação da pele e do manto ocorre em cópias de geometria na memória. As sandálias são pintadas por textura. Objetos presos à mão conservam a escala original. Os GLBs compartilhados e os clipes dos demais personagens ficam intactos.

## D-142 — Trote no W e repouso mais ereto (20/12/2026)

A pedido do professor, o W assume o mesmo trote do Shift da D-141, com o mesmo clipe e os mesmos 4,45 u/s. Shift acelera esse trote para 5,2 u/s. S continua a 2 u/s. Mantém-se a caminhada para o recuo e para o controle analógico parcial. No repouso, Nikos estende mais as pernas, alinha a cabeça ao tronco e relaxa os cotovelos, com as mãos mais próximas do corpo.

## D-143 — Revisão da main de 21/12/2026 (branch `nikos-2-revisao-main`)

- **Pedido do professor:** revisar o Nikos 2.0 na main depois do trabalho em paralelo de várias conversas, achar conflitos, duplicações e regressões, e corrigir o que fosse seguro.
- **Corrigido (um commit por assunto):** D-079 e D-134 postas na ordem; nota de numeração no começo deste arquivo; comentário velho "1,9 u/s (D-131)" dos testes; regra `#carregando` do CSS juntada; no celular, o botão de ação (`#acao`) ficava debaixo do botão de movimento (`#joy`) e agora fica à direita dele; `ARQUITETURA.md` com os 36 módulos que faltavam; `ASSETS.md` com o inventário dos 108 GLBs; `CHANGELOG.md` e `TESTES.md` com o índice das decisões sem entrada.
- **Conferido e sem problema:** tela de carregamento (só a da D-134, sem CSS, JS ou HTML da antiga); nenhuma regra CSS repetida com valores diferentes; nenhum `id` repetido; nenhum módulo sem uso ou importação quebrada; andar com um único caminho de código (D-141/D-142, sem sobra de D-131, D-133 ou D-135).
- **Teste:** `tests/fumaca.js` na main 0fdbfa7, 286 de 286, 1366 × 768, página recém-aberta. Caminhada na Ágora medida no site anterior (eacaaf9), em dab593c e na main: custo de desenho parado ~43,5 ms, ~40,5 ms e ~40,5 ms (desenho por software, não é FPS real); a main não é mais pesada que o site. O botão de ação foi medido em 375 × 812 (celular emulado): antes sobrepunha o `#joy`, depois não.
- **Não decidido (fica com o professor):** trazer o Areópago (D-129 e D-130 das branches) para a main, com nova numeração; confirmar que o andar novo (D-141 e D-142) foi pedido por ele; manter ou desfazer o redirecionamento de `jogos/nikos-2/index.html` para `jogo.html` e o cartão do portal apontando para o Nikos 2.0 (commit 0fdbfa7, sem decisão registrada).
- **Não testado:** celular de verdade, computador da escola, FPS real, botão de ação em tela deitada com toque de verdade.

## D-144 — Metal preto e faixa preta no muro (21/12/2026, branch `nikos-2-correcao-metal-preto`)

- **Pedido do professor:** corrigir os objetos pretos e a faixa preta das Portas Triásias achados na varredura geral de 21/12/2026. Ele dispensou as imagens de antes e depois; a conferência foi por números.
- **Objetos pretos (ânforas, vasos, lamparinas, moedas, estilete, tábua de cera, rolo, prensa de azeite):** o jogo não tem mapa de reflexos, e material com `metalness` acima de 0,3 sai preto. `js/motor/assets.js` ganhou `suavizarMetal`: todo GLB carregado (`carregarGLB`, `carregarGLBLocal`, `carregarModeloEmbutido`) tem o metal limitado a 0,3, uma vez por arquivo (mesma regra que `novos-modelos.js` já aplicava). O ouro e as asas da Nice no interior do Partenon (`acropole.js`, `gold`, `darkGold`, asas) passaram de 0,8–0,85 para 0,3. Não mexi no ouro da estátua de Atena nem na Promachos, que usam mapa de reflexos de propósito.
- **Faixa preta no topo do muro (Portas Triásias, ruas do Cerâmico):** a textura do muro do 0 A.D. (`muralha.glb`) tem uma faixa de 8 linhas transparente com RGB preto no meio da pedra, e o topo do muro cai nela. `js/mundo/muralha.js` ganhou `repararTextura`: cada trecho transparente da imagem é preenchido com a mistura da pedra de cima e da de baixo, uma vez. O arquivo `.glb` em `jogos/nikos/` não foi alterado.
- **Medido:** pixels pretos na faixa da vista das Portas Triásias, 1366 × 768: 13.317 antes, 2 depois. A vista do vendedor de vasos não tem mais a ânfora e a prensa pretas.
- **Não verificado:** o interior do Partenon (ouro) não foi aberto; celular e computador da escola. Os outros itens da varredura (Odeão de Péricles, cachorro preto, câmera dos Propileus, peso da Acrópole) seguem sem correção.

## D-145 — Areópago, etapa 2: bancos, pedras, altar, santuário e pessoas (17/12/2026, branch `nikos-2-areopago-relevo`)

- **Pedido do professor:** relevo da D-129 aprovado em 17/12/2026 ("Aprovo, siga"). Etapa 2 conforme o estudo. Julgamento, conversas e cartão são da etapa 3, ainda não feita. Era a D-130 da branch `nikos-2-areopago-relevo`. Em 21/12/2026 o professor mandou subir tudo para a main.
- **O que entrou:** `js/mundo/areopago-tribunal.js`: três bancos baixos em U aberto para o sul, duas pedras brutas, altar de Atena Areia com coruja riscada, bacia de bronze e fogo; nove conselheiros sentados, acusador (manto vermelho, braço estendido) e acusado, de pé ao lado das pedras. Ninguém fala ainda.
- **Semnai Theai (as Veneráveis):** só o lugar, ao pé da encosta nordeste, com uma oliveira, mato e o nome "Santuário das Veneráveis (lugar incerto)", visível só de perto. Sem construção.
- **Diferenças em relação à prancha:** conjunto 0,8 u mais a oeste, para dar passagem a quem chega pela trilha do nordeste; altar dentro do patamar (a planta o põe fora e o esquema, dentro); nove conselheiros em vez de três, para representar um conselho maior; bancos sem encosto, como no detalhe da prancha (a vista em perspectiva mostra encosto).
- **Hipótese:** bancos, medidas, posições, coruja no altar e número de conselheiros. Pausânias (1.28.5-6), uns seis séculos depois, cita as pedras, o altar e o santuário, e diz que as partes ficavam sobre as pedras; o jogo segue a prancha.
- **Sem arquivo novo:** tudo feito no próprio jogo ou com plantas do 0 A.D. já usadas.
- **Visto de passagem, não mexido:** cabelo e barba de todas as pessoas do jogo ficam de 3 a 8 cm fora do lugar depois da troca de corpo (`animado.js`). Aqui só as 11 figuras do Areópago foram acertadas.

## D-146 — Curiosidades na tela de carregamento (21/12/2026)

- **Pedido do professor:** subir as 42 curiosidades que esperavam revisão e manter as 18 que já estavam no ar.
- **O que muda:** a lista da tela de carregamento passa a ter 60 frases, em texto puro. Algumas repetem o assunto das 18 anteriores.
- **Ressalva:** as 42 foram escritas de memória, sem consulta a fontes. Na 26, "leis e moeda próprias" virou "as suas leis, e muitas cunhavam moeda própria".

## D-147 — Touro preto, câmera dos Propileus e topo riscado do muro (21/12/2026)

- **Pedido do professor:** corrigir o "cachorro totalmente preto perto do teatro", a câmera colada numa coluna dos Propileus e o topo riscado do muro das Portas Triásias.
- **Touro:** não era cachorro. O touro do sacrifício (`bull.glb`) tem o pelo pintado por vértice, em espaço linear, e saía preto chapado. As cores são convertidas ao carregar (`novos-modelos.js`); só o touro muda.
- **Propileus:** o ponto de leitura saiu de (20,7; 80,4), ao lado da ala sul, para (17,2; 77), no eixo da entrada; o foco fica em (22,4; 77), 4 de altura. Texto do cartão igual.
- **Muro:** a faixa transparente da textura (D-144) passa a ser preenchida com a pedra logo abaixo, em vez da mistura coluna a coluna, que deixava riscos.


## D-148 - Horizonte experimental da Atica (21/12/2026)

Importar modelos/horizonte/Nikos-Atica.glb apenas com ?horizonte=1. Derivado do Copernicus com cores e litoral ilustrativos. Manter o plano ate carregar o modelo. Sem colisao, sem alterar o terreno ou a neblina global. A textura diurna recebe tonalidade do ceu. Ver creditos ao lado do GLB.

## D-149 — Abertura rápida e passeio sem travadas (22/12/2026, branch `nikos-2-abre-rapido`)

Pedido do professor: menu em até 2 s, controle em até 5 s, passeio sem travadas, sem perder nada do que foi aprovado.

- **Menu na hora**, no próprio `jogo.html`, sobre uma foto da cidade tirada do jogo (`imagens/menu-fundo*.jpg`). O clique dado cedo é guardado. As duas cenas da abertura (D-132) passam atrás do menu quando a cidade fica pronta; não há mais tela separada nem "Pular". Em pé, só a câmera parada.
- **Ordem:** `montarPerto` (casa, ruas e o que tem colisão no caminho) → Nikos → controle → `montarLonge` em fatias, na mesma ordem de antes, porque vários lugares escolhem o espaço olhando o que já existe.
- **Longe da casa** (continuar um jogo salvo, "Mostrar o caminho"): espera a cidade montada, com a tela de carregamento.
- **Estreia** (`motor/estreia.js`): cada objeto só aparece com programa de vídeo e imagens prontos. Usa partes internas do Three.js r128: se a versão mudar, rever.
- **Luzes:** a quantidade de luzes pontuais é fixa (`luzFixa`). Ligar ou desligar uma luz por `visible` refaz todos os materiais e trava segundos; use `intensity`.
- **Modelos:** fila com Nikos na frente (`preload` no HTML); interiores e esculturas grandes vêm por proximidade ou no fim.
- **Câmera** (`jogador/raio.js`): árvore de caixas no lugar da busca triângulo a triângulo; mesmo resultado.
- **Pilotos 019, 065 e 067:** a cor aprovada dependia da ordem de chegada das fotos; agora é fixa (`copiaCorCheia`).

## D-150 — Quarteirão 024 "Vida de bairro" (22/12/2026, branch `nikos-2-quarteirao-024`)

- **Pedido do professor:** poço da esquina, casa da tecelã e pátio do escultor no lugar do bloco 024, com nove pessoas. Visual aprovado e envio autorizado em 22/12/2026.
- **Modelos novos** (Blender, a partir da prancha "Vida de Bairro em Atenas, 415 a.C."): `modelos/quarteirao-024/` (3.977, 11.392 e 11.221 triângulos). A oliveira é do 0 A.D. (CC BY-SA 3.0), com crédito no Livro.
- **Como funciona:** `js/mundo/quarteirao-024.js` e `gente-024.js`. O bloco simples só sai quando os três modelos chegam. `?quarteirao024=antigo` volta ao bloco; `?inicio=024` começa ali. Ninguém abre conversa.
- Celular e computador da escola não testados.

## D-151 — Casas em todos os quarteirões e lugares de visita (22/12/2026, branch `nikos-2-casas-bairro`)

- **Pedido do professor:** seguir para as outras quadras, com casas ricas, algumas portas fechadas, algumas casas abertas com coisas dentro, banhos públicos e a conferência das construções que faltavam. Envio autorizado por ele em 22/12/2026.
- **Casas:** cerca de 630 comuns e 7 ricas, nas formas e cores da prancha "Vida de Bairro em Atenas, 415 a.C.". São desenhadas por código, sem modelo novo. Cada uma cabe no quarteirão da Planta C, que não mudou. Portas fechadas.
- **Abertas à visita, com cartão:** popular (block_033), oleiro (043), família média (066), Simão, o sapateiro (076), rica (045), loja (023), sobrado (078) e casa com pátio (057), com as casas da biblioteca residencial (H01 a H06) e móveis próprios. Também os banhos do bairro (023, segundo uso do modelo aprovado), Ártemis Aristóbule (054) e o Eleusínion (077), estes dois só por fora.
- **H07 (periférica):** fechada, na fazenda (H07_A) e perto da muralha (H07_B no 060, H07_C no 072).
- **Liceu:** o ginásio do 0 A.D. que a Academia já usava, no lugar da caixa. **Olimpieion:** tambores de coluna sobre a plataforma, obra parada.
- **Hipóteses do jogo:** o lugar dos banhos dentro da cidade, a forma e o tamanho dos dois recintos, a forma do Liceu e o lugar exato da casa de Simão.
- **Carga:** antes do controle, só as quadras perto da casa de Nikos e as que têm visita; o resto vem logo depois. `?casas=antigas` volta aos volumes.
- **Ainda faltam na cidade:** Teseion, Anakeion (Dióscuros), Aglauro, Clepsidra, Afrodite Pândemos, rua dos Trípodes, santuário da Ninfa, Calírroe, Ártemis Agrótera e Cinosarges (os nove primeiros foram feitos na D-152). O Pompeion não entra: é de cerca de 400 a.C.
- Textos dos 11 cartões novos: a revisar pelo professor. Celular e computador da escola não testados.

## D-152 — Nove santuários e fontes, moradores e objetos nas portas (22/12/2026, branch `nikos-2-santuarios`)

- **Pedido do professor:** seguir para a próxima etapa (vida no caminho casa, Ágora, Acrópole) e fazer os nove lugares que faltavam. Envio ao site: aprovado por ele em 22/12/2026 ("Pode subir").
- **Nove lugares, cada um com cartão:** Teseion (block_079), Dióscuros, Aglauro, Clepsidra, Afrodite Pândemos, rua dos Trípodes, Ninfa, Calírroe e Ártemis Agrótera. Ficam em `js/mundo/santuarios.js`; textos em `js/missao/santuarios-textos.js`. Não havia prancha para eles.
- **Ilisso:** um trecho raso do rio, só visual, junto à Calírroe. A Planta C não mudou.
- **Modelos:** nenhum novo na pasta. As cabras usam `0ad/goat.glb`, do acervo já creditado no Livro (0 A.D., CC BY-SA 3.0); os Dióscuros usam os heróis de `estatuas-agora.glb`.
- **Moradores:** 14 pessoas nas oito casas abertas (`js/mundo/gente-casas.js`). O fogareiro da casa do oleiro mudou de canto para liberar a passagem.
- **Portas do caminho:** jarros, bancos, cestos e lenha ao lado de portas fechadas (`soleira`, em `casas-bairro.js`), só onde sobra rua.
- **Hipóteses do jogo:** a forma de todos os nove. O Teseion nunca foi achado; o lugar do Pândemos e o da Calírroe são discutidos; Aglauro fica na encosta leste por causa de uma inscrição do século III a.C.
- **A conferir pelo professor (escrito de memória, sem fonte aberta nesta etapa):** o asilo no Teseion, as 500 cabras de Xenofonte, o templo da Agrótera e a cena do Fedro. Os nove textos estão por revisar.
- **Fica de fora:** Cinosarges. Celular e computador da escola não testados.

## D-153 — Mais quadros por segundo sem mudar a imagem (22/12/2026, branch `nikos-2-fps`)

- **Pedido do professor:** o jogo estava dando 25 FPS; estudar, aplicar e publicar ("pode aplicar e publicar já").
- **Medição de partida** (notebook i5-8265U, Intel UHD 620, 1366 × 768): o limite é o processador. Cerca de 42 mil peças recalculadas a cada quadro, 33 mil delas escondidas (esqueletos de quem está longe), e até 3.300 pedidos de desenho.
- **Posições** (`motor/posicoes.js`): a matriz só é remontada quando posição, giro, tamanho ou grupo mudam; o que está escondido é recalculado quando volta a aparecer. Depende de partes internas da r128. `?posicoes=antigo` desliga.
- **Blocos** (`motor/juntar.js`): depois de a cidade montada, peças paradas de materiais iguais na mesma quadra são desenhadas juntas. As originais ficam na camada `OCULTA` (a câmera e a colisão continuam vendo cada uma); peça que some volta ao desenho solto, peça que se mexe ou muda de material desfaz o bloco. `?juntar=antigo` desliga.
- **Raios:** `intersectObject` e `intersectObjects` já enxergam as peças juntadas; só quem testa a camada por conta própria (como `jogador/raio.js`) precisa de `layers.enable(OCULTA)`.
- **Visual:** em seis vistas, menos de 0,05% dos pontos diferentes do desenho antigo, no mesmo instante.
- **Não foi feito:** esconder miudezas longe e simplificar casas distantes (mudam o visual). Teatro, Ágora e Partenon seguem abaixo de 30 FPS neste notebook.

## D-154 — Miudezas muito longe não são desenhadas (23/12/2026, branch `nikos-2-fps`)

- **Pedido do professor:** preparar o antes e depois do terceiro remédio da D-153 e, visto, publicar ("pode publicar").
- **Regra** (`motor/juntar.js`): peça com raio de até 1,2 passo some quando está a mais de `raio × 120` da câmera, nunca antes de 60 passos. Blocos de miudezas somem inteiros. A câmera e a colisão continuam vendo as peças. `?longe=nao` desliga (assim como `?juntar=antigo`).
- **Ganho medido** (Intel UHD 620, 1366 × 768): cerca de 2 FPS no Teatro, na Ágora e no Partenon; nada na casa, nas ruas e nos Propileus.
- **Visual:** em 188 vistas, no máximo 0,07% da imagem muda (vasos e detalhes das barracas ao fundo). Não conferido em movimento pelo professor.

## D-155 — A câmera não entra mais no telhado da Prisão (23/12/2026, branch `claude/zen-mendel-a29a31`)

- **Achado:** ao montar o antes e depois da D-153, apareceu uma placa laranja ao lado da Prisão. Era o telhado dela (NIK-020), e não vinha da D-153.
- **Causa:** a Prisão é desenhada no lote de volumes simples de `agora-predios.js`, que nunca foi incluído em `OCLUSORES`.
- **Correção:** uma caixa invisível do tamanho do prédio, com o telhado, só para a câmera (mesmo recurso das casas do Cerâmico). A aparência, a colisão e o lugar do prédio não mudaram.
- **Teste:** `tests/fumaca.js` confere as posições e direções em volta da Prisão.
- **Publicação:** aprovada pelo professor em 23/12/2026 ("Pode subir").

## D-156 — Pessoas mais leves (23/12/2026, branch `nikos-2-gente-leve`)

- **Pedido do professor:** descobrir por que o jogo está lento; vistas a causa e as pranchas de antes e depois, publicar ("Pode publicar").
- **Causa:** na Ágora, 161 a 165 pessoas ativas, cada uma com cerca de 7 pedidos de desenho e 65 ossos. Escondendo todas no teste, a Ágora foi de 23 para 37 FPS.
- **Regra** (`personagens/gente-leve.js`): a mais de 18 passos da câmera, corpo, cabelo e roupa são desenhados como uma peça só, sem os ossos dos dedos; quem está fora da tela não é desenhado; as trilhas de animação que nunca se mexem não são calculadas (de 195 para cerca de 50). Peças com imagem ou transparência continuam soltas. `?gente=antiga` desliga.
- **Ganho medido** (Intel UHD 620, 1366 × 768, as duas versões abertas no mesmo navegador, mediana de 6 amostras com muita oscilação): mercado da Ágora 15 para 21 FPS; vista geral da Ágora 30 para 43; Teatro 20 para 24; Partenon 16 para 21; rua das casas 16 para 21.
- **Visual:** em cinco vistas, no máximo 0,008% dos pontos mudam.
- **Custo:** cerca de 28 MB de memória depois de atravessar a Ágora (227 pessoas preparadas).
- **Não testado:** celular e computador da escola. O mercado da Ágora segue abaixo de 30 FPS.

## D-157 — Abertura em duas partes, com introdução (23/12/2026, branch `nikos-2-abertura-completa`)

- **Pedido do professor:** deixar a abertura mais lenta para o jogo carregar melhor; ter o que fazer na espera, além de curiosidades; dividir em carregamento do menu e carregamento do jogo; fazer uma introdução ("Estamos em 415 a.C."). Muda a D-149, em que o menu aparecia logo e a cidade terminava de chegar com o jogo andando.
- **Parte 1, antes do menu:** a cidade é montada enquanto o aluno lê a introdução (4 telas) e toca nos 8 lugares do mapa. **Parte 2, depois do clique:** chegam os moradores, as peças são juntadas e a placa de vídeo é aquecida, com 12 frases de verdadeiro ou falso. A parte 2 já corre atrás do menu aberto.
- **Regra:** a tela nunca muda sozinha; aparecem os botões "Ir para o menu" e "Entrar em Atenas". Endereços diretos (`?visita`, `?inicio=`) não passam pela abertura. `?abertura=rapida` volta ao jeito da D-149.
- **Conteúdo:** mapa e frases partem das curiosidades já aprovadas; os textos da introdução são novos. As 9 fotos (`imagens/abertura/`) são do próprio jogo.
- **Medido** (Intel UHD 620, 25 s andando da casa à Ágora): controle de 4 a 5 s para 18 a 24 s; quadros acima de 100 ms de 40 a 45 para 1 a 6; de 17 para 22 a 34 FPS.
- **Não testado:** celular de verdade e computador da escola, onde a espera pode ser maior.
- **Publicação:** aprovada pelo professor em 23/12/2026 ("Pode publicar").

## D-158 — Carpintaria na praça das Oficinas (23/12/2026, branch `nikos-2-carpintaria`)

- **Pedido do professor:** Lote 01 das novas pranchas, um estabelecimento por vez; "Pode construir"; modelar no Blender, não por código. A padaria (B02) fica de fora.
- **Lugar:** o lote de 7 × 7 do `block_051`, no lugar da casa de fachada. Planta C, ruas e missões não mudam. `?carpintaria=antiga` volta à casa.
- **Como é:** pátio com bancada, cavalete, mesa de ferramentas, estante, tábuas, parreira e cobertura de caniço. Nikos entra pela porta e só observa; ninguém abre diálogo.
- **Pessoas:** mestre, ajudante e carregador. De manhã arrumam, de dia trabalham, à tarde recolhem as aparas; à noite não há ninguém.
- **Diferenças da prancha:** cômodos do fundo fechados; serra reta no lugar da serra de arco e nenhuma plaina, porque a pesquisa não achou prova delas na Atenas clássica; mestre sem barba (ver abaixo); só a janela que dá para o pátio.
- **Câmera:** só os cômodos e os muros altos a seguram; o portal e o caniço não, para ela não saltar na entrada.
- **Medido** (Intel UHD 620, 1366 × 768, mesma página, alternando): 15,5 FPS com a carpintaria e 14,7 sem; 20 pedidos de desenho a mais.
- **Defeito antigo encontrado, não corrigido:** a barba dos homens fica virada para o lado, porque é presa ao osso enquanto a cabeça do repouso está girada. Atinge outras pessoas da cidade.
- **Teste completo:** 296 de 296. **Não testado:** celular e computador da escola.
- **Publicação:** aprovada pelo professor em 23/12/2026 ("Pode subir").

## D-159 — Curtume na beira do Ilisso (23/12/2026, branch `nikos-2-curtume`)

- **Pedido:** Lote 01, prancha B03 (`docs/referencia/lote-01/B03-curtume.png`). Lugar e telhado de uma água aprovados pelo professor ("Pode construir"); publicação autorizada ("Pode subir").
- **Lugar:** campo aberto fora da muralha, centro (182, 174), a cerca de 10 u do Ilisso e rio abaixo da fonte Calírroe, porta virada para o rio. Planta C, ruas e missões não mudam. `?curtume=nao` deixa o campo como era; `?inicio=curtume` começa em frente à porta.
- **Base histórica:** a inscrição IG I³ 257 proíbe mergulhar peles e curtir no Ilisso rio acima do santuário de Héracles (R. Fabiani, *Hormos* 10, 2018, p. 371–406). O ponto do santuário e a data exata são discutidos; o lugar deste curtume é uma hipótese do jogo, não um sítio escavado.
- **Prancha em conflito consigo mesma:** o texto diz telhado de duas águas e os desenhos mostram uma; vale o desenho. A posição da porta segue a planta.
- **Diferenças da prancha:** vão da porta de 1,6 em vez de cerca de 1, para Nikos passar sem enroscar; uma bancada ao fundo do abrigo em vez de duas; jarro de barro ao lado do tanque (a vista geral mostra um de vime, a planta mostra barro); a oliveira é a que o jogo já usa.
- **Pessoas:** três, sem diálogo: raspador, secador e aguadeiro, que enche a hídria no rio e a despeja no tanque. À tarde guardam o material; à noite não há ninguém.
- **`js/mundo/oficina.js`:** apoio comum (posição girada, barreiras, câmera, rotas) para as oficinas seguintes do lote. A carpintaria não foi convertida.
- **Carpintaria:** corrigido o braço do carregador, que levantava o lado oposto ao da tábua.
- **Medido** (Chrome, 1366 × 768, mesma página, alternando): 57,5 FPS com o curtume e 60,2 sem; 22 pedidos de desenho a mais.

## D-160 — Pátio de cargas ao lado da estalagem (24/12/2026, branch `nikos-2-patio-de-cargas`)

- **Pedido:** Lote 01, prancha B04 (`docs/referencia/lote-01/B04-patio-de-cargas.png`). O professor aprovou o lugar A e as quatro diferenças abaixo ("Pode construir") e a publicação ("Pode subir", 24/12/2026).
- **Lugar:** encostado na parede oeste da estalagem do Cerâmico (D-087), fora do Dípilo; centro (−167,2; −176,7), 10 × 8, mesmo giro da estalagem. Planta C, ruas, oliveiras e missões não mudam. `?patio=nao` deixa o campo como era; `?inicio=patio` começa em frente à entrada. Como a da estalagem, a posição é escolha de cenário, não achado arqueológico.
- **Diferenças aprovadas:** pátio espelhado (do outro lado da estalagem não há espaço); estalagem como está, com faixa vermelha; sem placa com desenho de cama; chão de terra na frente, com lajes só na entrada.
- **Outras diferenças:** o texto da prancha dá 4 × 3 para o depósito e os desenhos mostram cerca de 7 × 3; vale o desenho. A carroça fica inteira dentro do pátio, com os varais ao longo do muro, para o burro carregado passar; três estacas em vez das quatro da planta; muro da frente com 0,75 (texto: 0,5).
- **Pessoas:** três, sem diálogo. O condutor leva o burro do cocho à estrada da Academia e volta; o ajudante carrega fardos para o depósito; o estalajadeiro vai da porta da estalagem ao pátio. À noite fica só o burro, amarrado.
- **Burro:** o `0ad/donkey.glb` da Ágora, sem cópia. Como é malha parada, as pernas balançam no desenho (shader do módulo). O burro da Ágora não mudou.
- **Medido** (Chrome, 1366 × 768, mesma página, alternando): 44,2 FPS com o pátio e 50,8 sem; 14 pedidos de desenho a mais.

## D-161 — Cantaria na estrada do portão leste (24/12/2026, branch `nikos-2-cantaria-e-eira`)

- **Pedido:** Lote 01, prancha B05 (`docs/referencia/lote-01/B05-cantaria.png`). O professor mandou construir sem parar para aprovar o lugar ("ja faça tudo", "ja coloque no jogo") e montar em lotes. Publicação aprovada ("Pode subir", 24/12/2026).
- **Lugar:** campo vazio ao lado da estrada do Liceu, logo fora do portão leste; centro (203,4; −23,9), 6 × 4, frente para a estrada. A prancha pede periferia e distância do escultor do 024. O mármore do Pentélico vinha do nordeste, por isso o lado leste; o ponto exato é escolha de cenário, não achado arqueológico. Planta C, ruas e missões não mudam. `?cantaria=nao` deixa o campo como era; `?inicio=cantaria` começa na estrada.
- **Prancha em conflito consigo mesma:** a elevação do fundo mostra uma empena central, e o corte e a vista geral mostram a cumeeira ao longo da oficina, perto do fundo; valem o corte e a vista geral. Os dois telhados têm alturas diferentes, como na elevação da frente.
- **Diferenças da prancha:** prateleira só no alto da parede, para o caminho do meio ficar livre; a bancada tem 1,95 × 0,52 (texto: 2 × 0,5); a lateral oeste tem dois esteios em cima da mureta; blocos do fundo no chão, sem estrado; tábuas compridas encostadas por fora, como na vista geral.
- **Pessoas:** duas, sem diálogo. O mestre talha com maço e cinzel; o ajudante leva blocos pequenos do estoque. De manhã e à tarde o mestre arruma a bancada; à noite não há ninguém.
- **Medido** (Chrome, 1366 × 768, mesma página, alternando): 59,2 FPS com a cantaria e 60,6 sem; 17 pedidos de desenho a mais.

## D-162 — Eira e depósito no campo de trigo (24/12/2026, branch `nikos-2-cantaria-e-eira`)

- **Pedido:** Lote 01, prancha B06 (`docs/referencia/lote-01/B06-eira.png`), junto com a D-161. Publicação aprovada ("Pode subir", 24/12/2026).
- **Lugar:** dentro do lote `trigal` da Planta C, sem ampliá-lo; centro (134; −210,8), 9 × 6, frente para a estrada dos campos. `?eira=nao` deixa o campo como era; `?inicio=eira` começa na frente.
- **Nikos** passa por cima do anel, que é baixo, e anda no piso. O depósito não se visita: vê-se o interior pela porta entreaberta.
- **Prancha em conflito consigo mesma:** a elevação da frente mostra o telhado sem empena, e a vista geral e o corte mostram a empena na frente; valem a vista geral e o corte.
- **Pessoas:** três, sem diálogo: um bate a palha com vara, um peneira e um leva sacos até o pé da escada. À tarde juntam o material; à noite não há ninguém. A vara segue a prancha, para pouco cereal; o costume mais descrito é o de animais pisando as espigas (Xenofonte, *Econômico* 18), que é o que mostra a prancha AGR-09.
- **Época:** o jogo se passa no começo do verão, tempo de debulha.
- **Medido** (Chrome, 1366 × 768, mesma página, alternando): 59,9 FPS com e sem a eira; 22 pedidos de desenho a mais.

## D-163 — Sítio de família na parcela das fazendas (24/12/2026, branch `nikos-2-sitio`)

- **Pedido:** "Pode modelar" (24/12/2026); publicação aprovada ("Pode subir", 24/12/2026), depois do estudo com a implantação, as três pessoas e a medição de antes. Pranchas em `docs/referencia/campo/`: AGR-14 (principal), AGR-08, AGR-10 e AGR-06.
- **Lugar:** lote `fazenda` da Planta C, sem ampliá-lo. Casa de 12 × 10 com centro em (221; −182), frente para o sul, planta espelhada para o depósito ficar do lado da estrada. `?sitio=nao` volta às casas antigas; `?inicio=sitio` começa na frente.
- **Saem** duas casas simples do lote, (226; −185) e (206; −165), com as barreiras delas. **Ficam** a casa vizinha (H07_A) e o sítio e o curral do 0 A.D.
- **Casa:** cozinha com lareira, dois quartos, depósito, moagem com mó de vaivém, curral com cobertura de palha e pátio murado, tudo visitável menos o curral. Fora: poço com roldana, tanque, canal, horta, videiras, cevada madura e oliveiras.
- **Pessoas e conversas** (novas, sem missão; textos em `js/missao/sitio-textos.js`): Filino, o dono, trabalha, dá as ordens e fica com o dinheiro da venda; Sira, escravizada, mói e busca água, sem pagamento e sem poder ir embora (a fala diz que é uma situação possível, não uma regra); Lícon, transportador livre, recebe pela viagem.
- **Carroça:** dois burros na canga. Depois de três idas ao depósito, com Nikos por perto, ela vai pela estrada `campos` até perto do portão norte, deixa a carga na beira da estrada e volta vazia (cerca de sete minutos ao todo). Longe de Nikos, volta ao começo. A entrada na cidade e a ida ao Pireu ficam para o lote das Muralhas Longas e do Pireu.
- **Época:** começo do verão; o vinho e o azeite da carroça são da safra anterior.
- **Diferenças da prancha:** planta espelhada; cumeeira de 3,45 (a prancha pede 2,8) para caber a porta e a câmera; não há trigo (fica no campo de trigo vizinho) nem figueira; a horta fica ao lado do poço, e não na frente da casa.
- **Medido** (Chrome, 1366 × 768, sem limite de quadros, mesmo percurso): estrada 62 → 58,5; chegada 61 → 55,2; diante 68,5 → 57,8; campo 66,2 → 57,1 FPS. Perto da casa, cada parte (construção, pessoas e carroça, plantas) pesa menos que a variação da medida.

## D-164 — Vinhas com lagar e casa do azeite no olival (24/12/2026, branch `nikos-2-vinhas-e-olival`)

- **Pedido:** "Pode modelar" (24/12/2026), depois do estudo com três imagens. Publicação aprovada ("Pode subir", 24/12/2026). Pranchas em `docs/referencia/campo/`: AGR-13 (vinho), AGR-04 (vinhedo), AGR-12 corrigida (azeite) e AGR-03 (olival).
- **Vinhas:** lote `vinhedo` da Planta C, onde não havia nenhuma videira. Três parcelas muradas; lagar com tanque de pisa, bica, vasos de fermentação, ânforas e pérgola, centro em (65; −210,5).
- **Azeite:** centro em (−162; −197,25), a leste do olival, em campo vazio. Esmagador de rolo, prensa de alavanca, bacias, depósito e muro do olival a leste e em parte do norte. Nenhuma oliveira saiu; o agricultor da missão de Atena não mudou. `?vinhas=nao` tira os dois; `?inicio=vinhas` e `?inicio=azeite` começam na frente.
- **Pessoas:** nove, seis com conversa, sem missão (textos em `js/missao/vinhas-e-olival-textos.js`). Vinho: Dícon manda e fica com o dinheiro; Manes e o companheiro, escravizados, pisam; Filine, livre e pobre, colhe por pagamento. Azeite: Tímon comprou da cidade o direito de colher; Gélon e o companheiro recebem por dia; Trata, escravizada, recolhe o azeite; um colhedor bate as azeitonas.
- **Licença poética** (decisão do professor, 24/12/2026): uva e azeitona colhidas ao mesmo tempo; a fala de Dícon explica as épocas reais. Saiu da fala de Filino (D-163) a frase das uvas verdes.
- **Fontes:** a venda da colheita das oliveiras sagradas e o azeite como prêmio estão na Constituição dos Atenienses, 60 (conferido). Conferidos também: Demóstenes 57,45 (cidadãs pobres como amas, tecelãs e na vinha; https://cts.perseids.org/read/greekLit/tlg0014/tlg057/perseus-eng2/41-50), sátiros pisando uva (ânfora de Würzburg, Pintor de Amásis; https://theoi.com/Gallery/T51.1.html) e "Trata" = mulher da Trácia (Suda, theta 464). O esmagador de rolo em 415 a.C. é hipótese, e a fala de Gélon diz isso.
- **Câmera:** sob os telhados abertos ela chega mais perto aos poucos, com o recurso `aproximacao` que o Bouleutério já usava.
- **Diferenças das pranchas:** cumeeira do lagar de 3,6 (a prancha pede 3,30) para caber a câmera; ninguém recolhe o mosto na bica; oliveiras de um tipo só; muro do olival parcial, sem cipreste nem burro; a prensa fica 35 cm mais a leste, para abrir passagem.
- **Medido** (Chrome, 1366 × 768, mesmo percurso): vinhas, estrada 66,7 → 58,8 e diante 74,6 → 63,3; olival, chegada 57,1 → 53,2 e dentro 56,5 → 51,3 FPS.

## D-165 — Muralhas Longas, saída do portão aberta e mar (24/12/2026, branch `nikos-2-muralhas-longas`)

- **Pedido:** "Pode modelar" (24/12/2026), em resposta a "Posso modelar as Muralhas Longas nessa posição e abrir a saída do portão?", com o mapa da proposta. Prancha: `docs/referencia/D01-Muralhas-Longas.png`. Publicação aprovada ("Pode subir", 24/12/2026).
- **Planta C v1.9** = v1.8 + campo `long_walls` (os dois muros e a linha da costa) e estrada `pireu`; a estrada `longas` passa a terminar no portão. Nada que já existia mudou de lugar. A v1.8 fica intacta. `?longas=nao` volta à barreira e à v1.8; `?inicio=longas` começa no portão.
- **Modelo:** muro de 6 u (3 de pedra + 2 de adobe, merlões e seteiras), torre com telhado, portão de madeira com folhas abertas e obra de conserto, feitos no Blender. O código só encaixa, põe barreiras, move pessoas e desenha a água.
- **Pessoas:** cinco, três com conversa, sem missão. Lísis vigia; Nícon contratou a obra da cidade e paga dois homens por dia; Sósias, escravizado, conduz o burro e entrega parte do que ganha ao dono.
- **Diferenças da prancha:** torre com 7,3 u de altura (a prancha mostra cerca de 5,4), para aparecer acima do muro; o portão de madeira foi posto dentro do portal de pedra já aprovado da cidade (D-122), que é mais alto; pedra em fiadas mais regulares; muros afastados entre si, e não a 7 u, porque 7 u é o vão do portão.
- **Escala:** comprimida (na vida real cerca de 6 km e 180 m entre os muros); a fala de Lísis avisa e cita o terceiro muro, o de Falero.
- **Fontes:** https://en.wikipedia.org/wiki/Long_Walls (medidas e os três muros); Andócides 1,38 (Diocleides vai a Láurion, de madrugada, buscar o ganho de um escravizado; https://atlas.perseus.tufts.edu/library/passage/urn:cts:greekLit:tlg0027.tlg001.perseus-eng2:38-53/text/). Pedra embaixo e adobe em cima: hipótese da prancha, dita na fala de Nícon.
- **Fica para o lote do Pireu:** cais, armazém, navio mercante, trirremes e abrigo. Por enquanto a estrada termina na praia, com dois barcos de pesca (0 A.D., já no acervo).
- **Medido** (Chrome, 1366 × 768, mesma sessão, sem → com): portão por dentro 44,9 → 45,2; por fora 55,0 → 47,7; campo 54,2 → 54,2; canto 56,4 → 48,5 FPS.

## D-166 — Rios Erídano e Ilisso (25/12/2026, branch `nikos-2-rio`)

- **Pedido:** "Pode começar o rio" (25/12/2026), depois de "precisamos melhorar o rio também, porque ele ainda tá feio". Prancha: `docs/referencia/Aguas-e-portoes-de-Atenas.png` (só a parte dos rios; Porta Sagrada, casas e fonte Calírroe não mudaram). Publicação ainda não autorizada.
- **Água:** rasa, com fundo de seixos e correnteza. Erídano na mesma calha; o Ilisso ganhou praia de seixos e cerca de 0,4 u a mais de cada lado. Os traçados não mudaram (Planta C e D-152).
- **Margem:** o terreno junto do Erídano passou de quadrados de 2 u para 0,5 u (acabaram os dentes) e o barranco é de terra, não de calcário. A altura em que Nikos pisa é a mesma.
- **Pontes (Blender):** três de madeira com encontros de pedra, como na prancha. A da Via Panatenaica é **de pedra, com arco e trinca**, porque o debate "A ponte do Erídano", na Pnyx, a descreve assim. As pontas acompanham a direção do rio (`k` em `BRIDGES`), e a faixa da rua não é mais desenhada sobre a água.
- **Pedras e plantas (Blender):** pedras roladas, juncos, espadanas e, só no Ilisso, loendro florido. Sem barreira: não prendem Nikos.
- **Hipótese:** forma das pontes, plantas e largura da água são reconstrução interpretativa, como diz a prancha.
- `?rio=nao` volta ao rio antigo.
- **Medido** (Chrome, 1366 × 768, mesma sessão, duas voltas, antigo → novo): ponte 32,6/33,3 → 40,9/37,0; norte 47,1/39,2 → 45,4/37,9; margem 33,8/37,3 → 34,2/27,8; Ilisso 31,5/33,7 → 32,7/36,6 FPS. Diferença dentro da oscilação da medição.

## D-167 — Fundos e laterais das quatro estoas (25/12/2026, ainda não publicado)

- **Pedido:** as paredes de fora pareciam "um bloco modernista chapado"; arrumar todas as estoas, sem depender de prancha.
- **Decisão:** cantaria (desenhada em canvas, uma imagem só) na Real, na Pintada, na Estoa de Zeus e nas pontas da Sul; soco, faixa e pilastras em relevo. A Sul mantém o reboco no fundo comprido (adobe sobre soco de pedra), com pilares, ponta do frechal e dos barrotes. Zeus: saiu também um disco solto atrás da parede.
- **Hipótese:** juntas, relevos e os pilares da Sul são reconstrução visual, não documentada.
- **Não muda:** planta, colisões, interiores e fachadas. Arquivo novo `js/mundo/estoa-paredes.js`. `?estoas=antes` mostra o visual anterior.

## D-168 — O andar dos cachorros (25/12/2026, branch `nikos-2-cachorro`)

- **Pedido:** "conserte o andar do cachorro, que tá estranho". Publicação autorizada em 26/12/2026.
- **Causa:** o `dog.glb` do 0 A.D. não tinha esqueleto; o jogo empurrava a peça dura a 2,2 u/s, com pulinhos e as pernas paradas.
- **Correção:** o mesmo cachorro ganhou esqueleto e dois movimentos no Blender (andar em quatro tempos; parado, com respiração e rabo) e o corpo alisado. Cópia própria em `modelos/jogo/animais/dog.glb`; o original do Nikos estável não mudou. `js/mundo/cachorro.js` cuida dos dois cães (Ágora e Cerâmico): 0,8 u/s, curva para a frente, passo preso à velocidade.
- O cão do Cerâmico passou a ter o tamanho do da Ágora (1,05 u de comprimento).

## D-169 — Fonte Calírroe refeita pela prancha (26/12/2026, branch `nikos-2-calirroe`)

- **Pedido:** "vamos lá" (26/12/2026), depois da comparação dos santuários com as pranchas. Prancha C08, "Calírroe e Ilisso: tanque com três bicas". Publicação autorizada em 26/12/2026.
- **Modelo (Blender):** `modelos/calirroe/calirroe.glb`: paredão de rocha cinzenta, parede de blocos claros com cimalha, três bicas em cara de leão, tanque, degraus, calçada, canaleta que devolve a água ao Ilisso e trepadeira. O código põe água, vasos, pessoas e barreiras.
- **Mantido:** lugar, tanque de 6 × 2,6 u, acesso a leste, traçado do rio, texto do cartão e pessoas.
- **Plantas:** loendro, junco e espadana da D-166; alfarrobeiras do 0 A.D., já no acervo.
- **Diferenças da prancha:** a moça não se curva sobre a borda; as árvores têm copa mais aberta; não há o homem de manto azul.
- **Hipótese:** a forma da fonte é reconstrução; as cabeças de leão seguem o uso comum em fontes gregas.
- **Medido** (Chrome, mesma sessão, sem → com o modelo e as plantas, duas voltas): 45,7/40,3 → 40,0/43,3 FPS, dentro da oscilação.

## D-170 — Cor do rochedo da Acrópole (27/12/2026, branch `nikos-2-rochedo`)

A rocha estourava no sol, quase branca. O professor viu hoje × opção A × opção B e escolheu a **A** (calcário bege suave: cor .86, .80, .70 sobre a pintura dos vértices; antes 1.1). Só as malhas `Rocha_*`; muralha, piso, formato, colisão e caminhos não mudam. Publicado com o “pode subir” do professor.
### Estudo local sem numeração — Pireu, amostra de acabamento • 26/12/2026
- Aprovação para avançar dos blocos para uma amostra. Em avaliação, sem publicação. Ativar com jogo.html?inicio=longas&pireu=amostra. Alternativas pireu=blocos e parâmetro ausente (praia original).
- modelos/pireu/zea-cais.glb. Criação original no Blender 4.5 para este projeto, sem material externo. Uso interno do projeto, sem licença pública adicional atribuída. Três malhas, uma paleta, 11.408 triângulos. A reserva em blocos permanece se a carga falhar.
- Referencial local (u, v) da planta aceita. X do Blender acompanha u, Y acompanha v, Z para cima. Centro do abrigo (-53, 23), corpo e cobertura separada, 7,962 × 42, cumeeira a 8,81. Vão entre postes de aproximadamente 6,69. Rampa 1:14 com acesso reservado. Cais (-10, -6) com base a -1,4 e piso a 0,12. Os 8 finais continuam em blocos.
- Evidência de abrigos e rampas em https://diathens.gr/en/projects/piraeus e cronologia discutida em https://tidsskrift.dk/pdia/article/download/19725/17344 . Hipóteses para 415 a.C. incluem materiais, travessas, estrutura do telhado, muro de contenção e passarela do comércio. Sem simulação de lançamento.
- Blender e Three r128 confirmaram leitura. Inspeção do GLB reimportado passou com 9 avisos de partes separadas, arestas abertas e sombreamento. Chrome confirmou ida e volta com tryMove, barreiras e três conversas carregadas. Antes de replicar, avaliar câmera, desempenho escolar e aprovação visual.

### Estudo local sem numeração — Pireu, etapa 4 • 26/12/2026
- Amostra autorizada para extensão. Acesso por jogo.html?inicio=longas&pireu=completo e opção portao=1. Versões amostra, blocos e praia original mantidas. Sem publicação.
- Reutilização de zea-cais.glb nos dois abrigos e no cais (12 + 8). Novo modelos/pireu/bairro-pireu.glb criado no Blender para o projeto, sem material externo nem nova licença pública. O mercante do acervo excederia a largura do lote em escala uniforme, e a trirreme disponível em 0ad/trireme.glb tem 114 malhas.
- Unidades de jogo. Centros locais (u,v) da planta. Casas em u=-18,-7,4 e v=38,49, três variações dentro de 8 × 7. Armazém (13,12) em 16 × 10. Praça (10,25) em 16 × 12. Mercante (-4,-13) de 21,98 × 5,92 e trirreme (-12,-31) de 36,99 × 5,93. Cabos, mastros, cascos, produtos, fachadas e bancas são interpretações para a prévia. Distâncias reduzidas. Sem interiores jogáveis.
- Modelo de bairro com 23.182 triângulos e 8 malhas. Inspeção GLB passou com 23 avisos. Chrome r128, mesmo ponto de chegada, 173 chamadas com porto e 167 ocultando o grupo. Não equivale a medição na escola. Testes de deslocamento com tryMove e com teclas simuladas a 30 passos por segundo, ida e volta completas, posições de pesca preservadas, três conversas carregadas. Conferidos minimapa e mapa ampliado. Não foram feitos o teste geral de missões, a varredura de câmera, teste móvel ou no computador da escola. Aguardar professor antes da etapa 5.

### Estudo local sem numeração — Pireu, etapa 5 • 26/12/2026
- Professor pediu movimento, comércio, soldados, vasos, altares e som. Em pireu=completo, vida=nao recupera a etapa 4. Cena diurna com 19 figuras da oficina, quatro hoplitas animados do acervo (um em patrulha), sete falas novas de três telas e três antigas. Sem novas missões. As rotas são representações e não simulam estoques.
- Reuso de modelos/jogo (D-085), altar, braseiro, cratera, suporte de ânforas e jarros. À distância, vasos e suportes simplificados em duas malhas instanciadas. Som ambiente original criado com Sound para este projeto em modelos/pireu/porto.mp3 (29 s em laço, sem música). Volume por proximidade e fala, controle na tela.
- Personagens e posição dos dois altares inventados. O santuário de Ártemis ficava em Muníquia, https://www.archaiologia.gr/blog/issue/the-sanctuary-of-artemis-mounichia/ . Preces e libações na partida para a Sicília em Tucídides VI.30–32 https://en.mouseia.org/texts/thucydides/book-6 . Para as rampas, https://diathens.gr/en/projects/piraeus . Para cereais, distinguir a documentação mais tardia, https://archaeologia.eie.gr/archaeologia/en/chapter_more_7.html .
- Teste Chrome, 1000 × 600. Sete conversas abertas via interação com Nikos posicionado próximo, 21 telas e retorno ao movimento. Sete rotas civis e uma patrulha observadas. Volume, silêncio e retomada, caminho completo com teclas simuladas (ida e volta). Na chegada, etapa 4 com 173 chamadas, etapa 5 com 291 antes de simplificar os vasos e 271 depois. Não equivale a teste no computador da escola. Faltam celular, desempenho escolar e regressão geral. Sem publicação.

### Pireu, trirreme com remos e olho pintado (27/12/2026, branch `nikos-2-pireu`, ainda não publicado)
- Pedido do professor após a vistoria. `modelos/pireu/fonte/remos_e_olho.py` (Blender 4.5) altera só a malha Trirreme de `bairro-pireu.glb`: três fileiras de 30 remos por lado e olho pintado no lugar dos cilindros. 4.998 → 9.286 triângulos, mesmo material e mesmas chamadas de desenho. Fotos antes e depois no jogo, sem erros. Remos parados. Falta celular e computador da escola.

### Pireu, ânforas do mercante e trirreme no abrigo (27/12/2026)
- `modelos/pireu/fonte/navios.py` (substitui `remos_e_olho.py`): os 14 vasos do mercante viraram 40 ânforas com a forma da ânfora do `amphorae-rack` (D-085), em fileiras com travessas; malha nova `Trirreme_Guardada` (sem remos, mastro e cabos), colocada em `js/mundo/pireu.js` na rampa do primeiro abrigo, proa para o mar. Fotos antes e depois sem erros; quadros por segundo iguais (cais 52, abrigos 28). Vasos do armazém e das bancas não mudaram.

### Pireu, praça em terra batida (27/12/2026)
- `modelos/pireu/fonte/praca.py` (roda depois de `navios.py`): a malha `Largo` em xadrez virou um plano com textura de terra batida 512 x 384, bordas irregulares, cascalho e duas trilhas. Piso caminhável inalterado. Medido com e sem o chão novo, alternando cinco vezes em duas vistas: sem diferença fora da oscilação (22 a 49 ms nos dois casos).

### Pireu, nomes no porto (27/12/2026)
- Dentro do porto os rótulos de lugares ficam escondidos (`mundo/rotulos.js`); a área de “Abrigos de Zea” passou a ir até a beira da água (`ui/pireu-mapa.js`), onde antes aparecia “Arredores de Atenas”. Fora do porto nada mudou (fotos antes e depois).

### Pireu, ruas e quintais (27/12/2026)
- `modelos/pireu/fonte/quintais.py` (roda depois de `praca.py`): malhas `Ruas` (terra batida, duas ruas retas, uma travessa) e `Quintais` (muros, portões entreabertos, poços, fornos, árvores, varais, telheiros, ânforas). Casas no mesmo lugar. Muros, poços, fornos e troncos barram (`MUROS`/`VOLUMES` em `js/mundo/pireu.js`); ânforas, bancos e varais não. Testado por grade: os oito quintais são alcançáveis, muros barram, caminho da vizinha livre. Ruas retas lembram o traçado de Hipódamo atribuído ao Pireu; a disposição dos quintais é hipótese do jogo.

## D-171 — Necrópole do Cerâmico e Demósion Sema (28/12/2026, branch `nikos-2-necropole`)

- **Pedido:** peça de teste aprovada pelo professor ("Pode colocar", 28/12/2026) e publicação autorizada ("suba tudo", 28/12/2026). Prancha: `docs/referencia/Necropole-e-Demosion-Sema.png`.
- **Feito:** 15 sepulturas e estelas na parcela `necropole`; 30 lápides públicas no lote `demosion_sema`, em seis fileiras de cinco com corredor, no lugar da laje simples; pedras na beira da via; oliveiras, ciprestes e arbustos do acervo do 0 A.D.; uma família com oferenda e dois passantes, sem conversa e sem missão. As quatro estelas da D-085 continuam. A Planta C não muda.
- **Diferenças da prancha:** as lápides públicas ficam a oeste da via, onde a Planta C as põe (na prancha, do outro lado); riscos sugerem os nomes gravados; vaso de fundo branco.
- **Fontes:** estelas privadas de volta por volta de 430 a.C. (https://en.wikipedia.org/wiki/Kerameikos_steles); listas dos mortos em dez lápides, uma por tribo (https://escholarship.org/content/qt7b03d0rv/qt7b03d0rv.pdf). A base comum de cada fileira é hipótese da prancha.
- **Modelo:** `modelos/necropole/necropole.glb`, feito no Blender 4.5 por `modelos/necropole/fonte/gerar_necropole.py`. No jogo, as peças viram uma malha por material. `?necropole=nao` volta ao que era; `?inicio=necropole` começa ali.
- **Medido** (Chrome, 1366 x 768, medida alternada na mesma página): cerca de 4 ms a mais por quadro junto dos túmulos (41,9 para 46,1). Falta celular e computador da escola.

## D-172 — Montanhas da Ática no jogo normal (28/12/2026)

- **Pedido:** "então suba a montanha, suba tudo" (28/12/2026). O horizonte da D-148 deixa de ser opcional. `?horizonte=nao` volta ao plano, que também fica se o modelo falhar.
- Conferido da necrópole, do cais do Pireu, da Acrópole e dos campos. Sem diferença de velocidade medida. O arquivo tem 5,7 MB, baixados a mais na primeira abertura. O crédito do Copernicus, exigido pela licença, entrou no Livro.

**Testes da D-171 e D-172 (28/12/2026):** `necropole.js` 8 de 8. `fumaca.js` 360 de 361; a única falha era a lista de modelos autorizados, corrigida e conferida à parte (não se repetiu a suíte inteira). Falhas que a versão anterior (bf90607) já tinha, iguais: `partenon.js` (câmera, 29 de 30), `novos-assets.js` (18 de 20) e `via-panatenaica.js` (para no meio, não acha a malha do terreno).

## D-173 — Gestos de vez em quando: vendedora de figos e artesão (29/12/2026, branch `nikos-2-gestos`, publicado com o ok do professor)

- **Pedido:** "Pode colocar os dois" e depois "Pode trocar" (29/12/2026). O professor quer testar antes de subir.
- **Feito:** a vendedora de figos e o artesão do quarteirão 056 usam, de tempos em tempos, o movimento `PickUp_Table`, que já vinha no `UAL1_leve.glb` (Quaternius). Nenhum modelo ou arquivo novo. Regra única em `js/personagens/gestos.js`.
- **Conversa:** durante a conversa da missão de Hermes a vendedora não faz o gesto; volta a fazer depois.
- **Tentativa descartada:** `Interact` no artesão (parecia só apontar).
- **Testes (29/12/2026):** `fumaca.js` 361 de 361; os outros testes da pasta passaram (sem contar `custo.js`, que é medição). Em `acropole-teatro.js`, o passo do coro falha quando a virada de sentido cai no meio da medição (64 de 65); com a virada parada, 65 de 65. Compra pelos botões e tela de celular em pé e deitado conferidas no Chrome. Falta celular de verdade e computador da escola.

## D-174 a D-177 — Aldeia ao norte, Clepsidra, campo e porto de comércio (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **D-174, aldeia:** cinco casas de três modelos (uma com torre), poço, santuário, seis moradores e quatro conversas. `?aldeia=nao` desliga.
- **D-175, Clepsidra:** refeita pela prancha C04. A prancha traz muro de 2,70 no corte e muro baixo na vista principal: ficou o baixo. `?clepsidra=antiga` volta.
- **D-176, campo:** trigo, cevada, ceifa, curral com pastor e rebanho, fim das estradas do norte, dos campos e do Liceu (Planta C v2.0); barris do 0 A.D. trocados por talhas na cópia em uso. `?campo=nao` desliga.
- **D-177, Pireu:** duas colunatas, praça com bancas, templo, segundo cais, mais navios e molhe com muralha e torre. Sem prancha própria: é proposta. O altar de Ártemis passou para a frente do templo. `?comercio=nao` volta.
- **Testes:** `campo-e-porto.js` 9 de 9; `novos-assets.js` 20 de 20; `pecas-0ad.js` 26 de 28 (as duas falhas são a contagem de triângulos e a origem dos arquivos, que mudaram com a troca dos barris; falta atualizar o teste); `santuarios.js` 15 de 15 na única rodada que terminou.
- **Pendente antes de publicar:** `fumaca.js` completo (o navegador de teste caiu; causa não confirmada), `desempenho.js`, medição de quadros por segundo, celular e computador da escola; revisão histórica das oito falas novas e da nota de Ártemis.

## D-178 — Afrodite Pândemos e Ninfa pelas pranchas; acertos na Clepsidra (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "vamos continuar modelando, depois a gente testa" (29/12/2026). Os lugares da D-152 foram feitos sem prancha; hoje eles têm (C01 a C09, em `01-PRANCHAS`).
- **C05, Pândemos:** degraus, paredes em blocos, duas colunas dóricas, madeiramento à vista, telhado de telhas, pedestais, altar, pátio de lajes, muretas, loendros em vasos e pombas. Medidas da prancha.
- **C07, Ninfa:** muro oval de pedra seca, banco com três lutróforos pintados, altar com carvão (sem fogo aceso, como na prancha), estela com ramo ao lado da entrada, lajes, lavanda e ervas.
- **C04, Clepsidra:** lajes completas, rocha de cor mais quente e chão plano no pátio (`Hg`, em `planta.js`): a saia da rampa cobria o lado oeste.
- **Diferenças das pranchas:** as estátuas usam o corpo simples do jogo; na Ninfa ficam a noiva, a mãe e a menina do cartão, sem a mulher ajoelhada; no Pândemos, muretas e pedras aos lados são menores.
- **Modelo:** `modelos/santuarios/santuarios.glb`, feito por `fonte/gerar_santuarios.py`. `?capelas=antigas` volta ao que era.
- **Não testado** (adiado a pedido do professor): só foram olhadas as fotos e o console. Falta andar pelos três lugares, `santuarios.js`, `fumaca.js` e fluidez.
- **Seguem sem comparar item por item:** Teseion (C01), Dióscuros (C02), Aglauro (C03), rua dos Trípodes (C06) e Ártemis Agrótera (C09).

## D-179 — Dióscuros e rua dos Trípodes pelas pranchas (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Pode continuar. Refaço os Dióscuros e a rua dos Trípodes pelas pranchas; testes ficam para depois" (29/12/2026).
- **C02, Anakeion:** muros de blocos com capa de telhas, portão com pilares, caminho de lajes, templo de duas colunas com friso, frontões, porta de tábuas e telhado; altar; os gêmeos de elmo, couraça e lança, em bronze de pátina verde, sobre pedestais com coroa gravada; oliveiras e pedras.
- **C06, rua:** calçamento irregular com guia, três tipos de pedestal, nove trípodes nos mesmos pontos, muros caiados com faixa azul, canteiros, talhas e uma banca com toldo e artesã, sem conversa. O traçado da Planta C não muda.
- **Diferenças das pranchas:** o altar e os gêmeos ficam mais perto do portão; as duas pinturas ao lado da porta continuam, porque o cartão fala delas; faltam o sacerdote (C02) e casas coladas à rua (C06: só muros de quintal).
- **Modelo:** `modelos/santuarios/tripodes.glb` (4,6 MB), feito por `fonte/gerar_tripodes.py`. `?capelas=antigas` volta ao que era. Se o lugar de um trípode mudar em `TRIPODES`, mudar também no gerador.
- **Corrigido na D-178:** as barreiras do muro da Ninfa estavam giradas para o lado errado.
- **Não testado** (adiado a pedido do professor): andar pelo recinto e pela rua, `santuarios.js`, `fumaca.js`, rotas de pessoas que cruzem os muros novos, fluidez, celular e computador da escola.
- **Seguem sem comparar item por item:** Teseion (C01), Aglauro (C03) e Ártemis Agrótera (C09).

## D-180 — Odeão de Péricles pela prancha, com o salão aberto (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Pode fazer o Odeão. Refaço o Odeão pela prancha; os testes continuam para depois" (29/12/2026).
- **Por fora:** telhado de quatro águas com telhas, paredes de blocos com janelinhas no alto, pórtico dórico com telhado próprio, quatro degraus, mureta com oliveiras ao sul.
- **Por dentro (novo):** 20 colunas, madeiramento à vista, piso de lajes, bancos dos dois lados, um músico de cítara, um de aulo e sete ouvintes, sem conversa.
- **Diferenças da prancha:** mesmo lote de 14 × 14 u; 6 colunas na frente (a prancha tem 8) e 20 dentro (a planta tem 6 × 8), para caber Nikos e a câmera; sem meias-colunas nas paredes; mureta só ao sul, baixa; sem ciprestes; bancos no mesmo nível.
- **Texto do cartão:** com o modelo novo, "menor e só por fora" vira "menor e com bem menos colunas" (troca feita em `odeao.js`). A revisar pelo professor.
- **Mudou de lugar:** o ponto do cartão foi 0,3 u para oeste e a mesa da lira e do aulo 1,3 u para o sul, por causa da escada.
- **Modelo:** `modelos/santuarios/odeao.glb`, feito por `fonte/gerar_odeao.py`; pisos, barreiras e gente em `js/mundo/odeao.js`. `?odeao=antigo` volta ao que era.
- **Não testado** (adiado a pedido do professor): entrar andando, a câmera dentro do salão, `acropole-teatro.js`, `novos-assets.js`, `fumaca.js`, fluidez, celular e computador da escola. Só foram olhadas fotos e o console.

## D-181 — Teseion pela prancha C01 (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Pode fazer o Teseion. Comparo com a prancha e refaço o que faltar; os testes continuam para depois" (29/12/2026).
- **Refeito, no mesmo lote e com as mesmas medidas:** muro de blocos com 2,3 de altura, portão de 3 u com pilares e folhas de madeira, caminho de lajes, templo de quatro colunas com friso azul e vermelho e telhado de telhas, altar com grinalda e braseiro, dois bancos, oliveiras, ciprestes e arbustos.
- **Pinturas:** os mesmos dois desenhos, agora em painéis soltos sob cobertas de madeira e telhas, como na planta da prancha.
- **Templo:** dá para subir os degraus. A porta fica aberta, com uma grade baixa: vê-se a estátua, mas não se entra.
- **Diferenças da prancha:** a estátua é um guerreiro de elmo e lança (modelo dos Dióscuros, em mármore), não a figura de manto do corte; lajes na rua só diante do portão; sem a pessoa andando na rua. A pessoa que pede proteção senta na base do altar, porque o cartão fala dela.
- **Modelo:** `modelos/santuarios/teseion.glb` (3,3 MB), feito por `fonte/gerar_teseion.py`. `?capelas=antigas` volta ao que era.
- **Não testado** (adiado a pedido do professor): andar pelo recinto e subir os degraus, câmera, `santuarios.js`, `fumaca.js`, fluidez, celular e computador da escola. Só foram olhadas fotos e o console.
- **Seguem sem comparar item por item:** Aglauro (C03) e Ártemis Agrótera (C09).

## D-182 — Santuário de Aglauro pela prancha C03 (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Pode fazer o Aglauro. Comparo com a prancha e refaço o que faltar; testes continuam para depois" (29/12/2026).
- **Refeito, nas posições da prancha (que são as de sempre):** pé da encosta em rocha de faces irregulares, nicho talhado com coroa de folhas, tigela, jarro e pães, os dois altares de calcário com moldura e tigela de fogo, ânfora pintada, jarros, pedras, cascalho, moitas e lavanda; brilho do fogo dentro da gruta (pintado, sem luz de verdade); um cipreste novo ao norte.
- **Mantido:** a gruta é a da rocha da Acrópole (não foi mexida) e continua sem escada nem acesso. O jovem, a sacerdotisa e o homem que assiste continuam, porque o cartão fala do juramento; o jovem e a sacerdotisa foram para o lado sul do altar.
- **Diferenças da prancha:** a encosta do jogo é mais alta e mais clara; vegetação menos densa; figuras da ânfora são só silhuetas; as rotinas da devota, do morador e da criança não foram feitas.
- **Modelo:** `modelos/santuarios/aglauro.glb` (1,2 MB), feito por `fonte/gerar_aglauro.py`. `?capelas=antigas` volta ao que era.
- **Corrigido na D-181:** metade da grinalda do altar do Teseion estava marrom.
- **Abertura que travava nas fotos:** no registro da vez em que o console foi guardado, o servidor do script de fotos recusava conexões (fila curta demais). Fila aumentada; as aberturas seguintes não travaram. A investigar se explica o `fumaca.js` que não terminou.
- **Não testado** (adiado a pedido do professor): passar andando entre a rocha e as casas, câmera, `santuarios.js`, `fumaca.js`, fluidez, celular e computador da escola. Só foram olhadas fotos e o console.
- **Segue sem comparar item por item:** Ártemis Agrótera (C09).

## D-183 — Ártemis Agrótera pela prancha C09 (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Pode fazer a Ártemis. Comparo com a prancha e refaço o que faltar; testes continuam para depois" (29/12/2026).
- **Refeito, no mesmo centro e com as medidas da prancha (12,7 × 5,9; colunas de 4,1):** degraus, quatro colunas jônicas em cada frente com volutas em espiral, paredes de blocos com pilares nas quinas, friso azul com palmetas ocres, dentículos, frontões, telhado de telhas, altar com guirlandas e tigelas, pátio de lajes, muretas de pedra, arbustos floridos, três ciprestes e mais uma oliveira.
- **Templo aberto (novo):** dá para subir e entrar; dentro há tesouras de madeira e uma mesa de ofertas.
- **Contradição da prancha:** a planta e o corte desenham o altar dentro do templo; as coordenadas (246,5; 106,5) e a vista geral o põem fora. Valeu o de fora, como já era; a mesa de dentro é menor e atende ao desenho. Confirmado pelo professor em 29/12/2026: "Mantenho o altar fora e a mesa de ofertas menor dentro".
- **Diferenças da prancha:** as cabras continuam as marrons do 0 A.D. (na prancha são claras); as pessoas não têm rotina de circulação. Entraram duas mulheres conversando, sem cartão.
- **Modelo:** `modelos/santuarios/agrotera.glb` (4,6 MB, 62 mil triângulos no conjunto), feito por `fonte/gerar_agrotera.py`. `?capelas=antigas` volta ao que era. É o mais pesado dos santuários: medir a fluidez antes de publicar.
- **Abertura que trava (corrige a D-182):** a fila curta do script explica só um caso. As quedas deste trabalho ("Target crashed") aconteceram enquanto outra conversa media o jogo no mesmo computador; numa delas a memória livre chegou a 0,4 GB. Com o computador livre, abriu normalmente. Repetido em 29/12/2026 sem outro teste ao lado: duas aberturas seguidas sem queda (cerca de 30 s cada, com as fotos). Isso aponta para a disputa de memória, mas o consumo do jogo ainda não foi medido, e importa para o computador da escola.
- **Não testado** (adiado a pedido do professor): subir, entrar, câmera, `santuarios.js`, `fumaca.js`, fluidez, celular e computador da escola. Só foram olhadas fotos e o console.
- **Com isto, os nove santuários com prancha (C01 a C09) foram comparados,** exceto a Calírroe, feita antes por outra decisão.

## D-184 — Caminhada pelos lugares da D-174 a D-183 (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Ando pelos lugares novos e confiro entradas, paredes e câmera; fluidez fica para depois" (29/12/2026).
- **Teste novo:** `tests/caminhada.js`. Nikos anda com a tecla W até cada ponto de 12 áreas; anota onde prende, o que atravessa, barreiras sem nada visível e câmera com algo na frente.
- **Corrigido:** Teseion, em que não se entrava (as folhas do portão iam até o altar: agora abrem encostadas no muro, e o altar recuou 0,45); Pândemos, cuja mureta oeste, altar e um fiel invadiam a rua do teatro da Planta C, e pedras sem barreira; Aglauro, cuja passagem para o sul estava com 0,5 a 0,75 u por causa do jovem; Pireu, em que se atravessava a proa do navio na areia.
- **Teste ajustado:** `santuarios.js` esperava 7 fogos; são 6 desde a D-178, porque o altar da Ninfa tem carvão sem chama, como na prancha.
- **Resultado final:** 12 áreas sem prender; `santuarios.js` 15/15, `campo-e-porto.js` 9/9, `novos-assets.js` 20/20.
- **Aceito como está:** no Odeão as colunas passam na frente da câmera; no Teseion o vão entre colunas (0,65) é menor que Nikos (1,1), então se sobe nos degraus mas não se entra no pórtico; pedras, plantas e móveis pequenos sem barreira na aldeia, no campo e nos quintais do Pireu.
- **Não testado:** fluidez e memória, `fumaca.js`, teste completo, celular e computador da escola.

## D-185 — Alívio de Ártemis e Pireu sem mudar a aparência (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Alivio Ártemis e Pireu sem mudar a aparência e meço de novo; nada sobe" (29/12/2026).
- **Imagens repetidas:** os arquivos de santuários, Clepsidra, aldeia, campo e Pireu traziam as mesmas imagens; agora cada imagem fica uma vez só na memória (`dividirImagens`, em `js/motor/assets.js`). `?imagens=repetidas` desliga.
- **Santuários distantes:** Dióscuros (recinto 130→75, templo 170→120), rua dos Trípodes (150→130), trípodes de bronze (150→105), Aglauro (170→150) e Odeão (400→250) deixam de ser desenhados mais cedo. Distâncias escolhidas por medição da tela, do chão e dos morros; a Ninfa ficou como estava porque aparecia do alto.
- **Descartado:** tirar dos modelos as faces escondidas (só 4% a menos).
- **Aparência:** 12 vistas antes e depois; a diferença é a mesma de duas fotos seguidas da versão nova, menos na vista de longe da Ártemis (0,06% da tela contra 0,01%).
- **Resultado: ganho pequeno.** Duas medições por versão, no mesmo computador (Intel UHD 620), com variação grande entre medições iguais. Ártemis 27 quadros por segundo (site 27 e 30); Pireu, chegada, 42 e 51 (site 53 e 56). Pedidos de desenho na Ártemis: 1.332 → 1.320 (site 1.267). O Pireu segue um pouco mais pesado que no site, porque tem mais coisas.
- **Testes:** `santuarios.js` 15/15, `campo-e-porto.js` 9/9, `novos-assets.js` 20/20. **Não testado:** `fumaca.js`, teste completo, celular e computador da escola.

## D-186 — Pessoas e Nikos com corpos novos (29/12/2026, branch `nikos-2-campo-e-porto`)

- **Pedido:** "Pode colocar todos / Troco as pessoas e o Nikos só neste computador; nada sobe e dá para voltar"; no mesmo dia, "pode subir depois / subir tudo que ta na fila pra subir".
- **O que mudou:** corpos do MakeHuman por idade (jovem, maduro, velho, criança), com cabelo e barba do Quaternius (os dois CC0) e roupa grega própria. Modelos em `modelos/jogo/pessoas/turma/` (2,7 MB), módulo `js/personagens/pessoas-novas.js`, scripts em `docs/personagens/teste-makehuman/` e `teste-quaternius/`. Movimentos iguais: o andar da D-135 não foi tocado.
- **Quem é quem:** decidido pelo que o jogo já diz de cada pessoa (roupa, véu, barba, gorro, cor do cabelo, tamanho). Dois condutores de burro ganharam chapéu de aba larga e capa (`f.quem = 'viajante'`); túnica curta com manto virou capa presa no ombro.
- **Acertos de encaixe:** as máscaras do teatro cobrem o rosto (antes a cabeça furava a máscara); vasos e cestos apoiam na cabeça; a ânfora de ombro fica atrás da nuca, sem tampar o rosto; o hoplita não tem cabelo sob o elmo.
- **Volta:** `?pessoas=antigas` traz de volta as pessoas e o Nikos anteriores (também quando um arquivo não carrega). `?nikos=antigo` continua valendo.
- **Limites conhecidos:** ponta do manto no ombro esquerdo, gola um pouco serrilhada de perto, argila do oleiro cinza, cabelo das mulheres quase igual. A multidão da Pnyx usa outro modelo e não mudou.
- **Testes (29/12/2026):** `fumaca.js` 361/361, `desempenho.js` 23/23, `acropole-teatro.js` 65/65, `santuarios.js` 15/15, `campo-e-porto.js` 9/9, `novos-assets.js` 20/20, `areopago.js` 12/12, `academia-sagrado.js` 20/20, `casas-visita.js` 19/19, `necropole.js` 8/8, `via-panatenaica.js` 24/24, `erecteion.js` 8/8, `partenon.js` 30/30, `residencial-interiores.js` 78/78, `residencial.js` 28/28. `pecas-0ad.js` 25/28, igual com as pessoas antigas (o teste está desatualizado). Ajustados: `fumaca.js` mede os pés na pose de verdade; `desempenho.js` confere que cada pessoa é uma peça só.
- **Velocidade:** igual à das pessoas antigas (Ágora 50 a 52 ms por imagem contra 49 a 58; Cerâmico 39 e 40 contra 42 e 44), com cerca de 60 pedidos de desenho a menos na Ágora.
- **Abertura que trava (D-182, D-183):** nesta bateria a página parou três vezes com "THREE is not defined": o Three.js, que vem da internet (CDN), não chegou. Fica como pendência avaliar uma cópia local.
- **Não testado:** celular de verdade e computador da escola (só telas de celular simuladas).

## D-187 — Biblioteca 3D guardada junto com o jogo (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Guardo a cópia no jogo e testo a abertura sem internet; nada sobe" (29/12/2026).
- **Por quê:** o Three.js vinha de um CDN; quando não chegava, a página parava na abertura com "THREE is not defined" (provável causa das travas da D-182 e D-183).
- **O que mudou:** `jogo.html` usa `js/lib/three-r128/` (Three.js, GLTFLoader e SkeletonUtils da mesma r128, sem alteração; o arquivo principal é idêntico nos dois CDNs). O CDN ficou só de reserva, se a cópia falhar.
- **Teste:** o jogo abriu inteiro, com as 518 pessoas, em cerca de 14 s com a internet de fora cortada, com ela sem nunca responder e sem a cópia local (pela reserva). Sem internet, só a letra muda.
- **Limite:** o jogo ainda precisa baixar do site os próprios arquivos; isto não o faz funcionar sem conexão nenhuma. Não testado na escola nem em celular de verdade.

## D-188 — Livro, mapa, papiro e botão do celular (29/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Faço livro, mapa, papiro e botão do celular; nada sobe" (29/12/2026), a partir de uma avaliação externa do jogo trazida pelo professor.
- **Livro dos Deuses:** o botão "✕ Fechar" fica no alto e não some ao rolar. Os créditos continuam no livro.
- **Mapa grande:** título, botão "✕ Fechar", Esc fecha, legenda e nomes dos lugares (14 no computador, 11 em tela estreita). Portões com miolo escuro e aro branco, para não parecerem os pontos laranja de leitura. `#mapaGrande` agora é a janela; o desenho é `#mapaTela`.
- **Fala do avô:** "livro feito de folhas de papiro" virou "rolo de papiro".
- **Botão de ação no celular:** mostra "Toque" em vez de "Enter" e não cobre mais a bolsa nem os botões da direita.
- **Conferido:** 1280 × 800, 390 × 844 e 844 × 390 (simulados): sem botões sobrepostos na porta da Casa de Nikos, mapa inteiro na tela, livro fecha, sem erros. **Falta:** teste geral, celular de verdade.

## D-189 — Lugares descobertos e viagem rápida no mapa (30/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "Faço o contador e a viagem rápida só neste computador; nada sobe" (30/12/2026).
- **Contador:** "X de 86 lugares" embaixo do minimapa e no mapa grande, com a lista por bairro (○ falta, ✓ lido). Conta os cartões de lugar; Necrópole e Pireu não têm cartão e mostram só "visitado". Aviso curto a cada lugar novo.
- **Viagem rápida:** botão "Ir ▸" em cada bairro onde Nikos já pisou; nos outros, "Vá a pé". A visita fica no salvamento (`feitos`, `bairro:…`). Código em `js/ui/lugares.js` e `viajar` em `main.js`.
- **Conferido:** as nove viagens chegam a chão livre do bairro certo, em 1280 × 800 e 844 × 390 (simulado). **Falta:** celular em pé, celular de verdade, teste geral.

## D-190 — Gente nos bairros, casas abertas, estoas, pintura de vasos e banquete (30/12/2026, branch `nikos-2-campo-e-porto`, NÃO publicado)

- **Pedido:** "os bairros também estão vazios, sem alma"; mais casas abertas, gente nas portas e conversando, soldados, escravizados, crianças, velhos, pessoas reais; "gente conversando nas stoas", "gente pintando vaso", "simule um diálogo do banquete em uma das casas dos ricos".
- **Ruas** (`js/mundo/povo-bairros.js`): 53 cenas em portas, 158 pessoas paradas e 90 andando, com quatro duplas de hoplitas. `?povo=nao` desliga.
- **Estoas e oficina:** grupos em frente à Estoa Pintada e na de Zeus; Isócrates em frente à Estoa Sul (estreita demais por dentro). Três pintores de vaso na oficina.
- **Banquete:** na casa rica, com Cálias, Agatão, Nicerato, copeiro e tocadora de aulos; diálogo de sete telas criado para o jogo.
- **Casas novas:** `v_familia`, `v_avos`, `v_meteco`, `v_leste`. Os cartões passam de 86 para 90.
- **Atenienses conhecidos:** textos em `js/missao/povo-textos.js`, **aguardando revisão do professor**. Os nomes marcados como incertos na lista dele ficaram de fora, salvo Hipócrates (pedido expresso; o texto avisa que não há prova de que estivesse em Atenas) e Aspásia (o texto avisa a incerteza).
- **Velocidade:** com e sem a gente nova na mesma página, a diferença some no ruído da medição. Nos primeiros segundos ao chegar à Ágora o jogo pesa mais, até as pessoas distantes ficarem leves.
- **Testes:** `casas-visita` 23/23, `residencial-interiores` 90/90, `acropole-teatro` 65/65, `santuarios` 15/15, `novos-assets` 20/20, `desempenho` 23/23, `campo-e-porto`, `areopago`, `necropole`, `via-panatenaica`, `partenon`, `erecteion`, `residencial` e `academia-sagrado` inteiros; `pecas-0ad` 25/28 (igual a antes, desatualizado). Contagens atualizadas em `fumaca`, `santuarios` e `acropole-teatro`. As 21 conversas abrem e fecham; ninguém no rio nem preso.
- **Pendente:** teste geral (`fumaca.js`), celular de verdade, computador da escola. Ao abrir um navegador de teste logo depois de outro, a página caiu algumas vezes ("Target crashed"), também com `?povo=nao`; sozinhos, os testes passam. Causa não descoberta.
- **Correção depois do teste geral (30/12/2026):** 351 de 361 na primeira rodada. Havia pessoas novas paradas em passagens (oficina e rua das Oficinas, porta da Estoa Sul, salão da Estoa de Zeus, ao lado de uma porta de casa) e na beira do caminho da Pnyx. Agora essas áreas ficam livres (`PASSAGENS` em `povo-bairros.js`); contas do teste atualizadas. Terceira rodada: **361 de 361**.

## D-191 — Pessoas variadas e postura solta (30/12/2026, mesma branch, NÃO publicado)

- **Pedido:** "não quero todo mundo cópia, melhore também o andar", que parecia de "cara de academia" carrancudo.
- **Variedade:** altura, largura, formato da cabeça, idade, cabelo, barba e roupa mudam por pessoa (`pessoas-novas.js`).
- **Postura:** nove jeitos de andar, esperar e falar (`JEITOS` em `animado.js`): braços soltos, pés mais juntos, tronco calmo, mão aberta, gesto de fala sem punhos erguidos. Quem leva ânfora ou hídria apoia a mão no vaso (`f.mira`).
- **Não muda:** o andar de Nikos (D-135).

## D-192 — Árvores com aparência natural (30/12/2026)

- **Pedido:** "as árvores verdes claras da necrópole ficaram estranhas" e "não parece natural as árvores", com duas capturas.
- **Causas:** o cipreste era levantado do chão (a parte do modelo abaixo da origem entrava na conta da altura) e pintado com um brilho verde chapado, que apagava as folhas; os plátanos da Academia eram formas lisas; o capim era amarelo forte.
- **Feito:** `flora-corredor.js` usa a origem do modelo como chão e clareia ciprestes, arbustos e oliveiras sem apagar a textura; os plátanos usam o modelo de copa larga do 0 A.D. (alfarrobeira) como substituto visual; troncos das oliveiras menos escuros (`assets.js`); capim em tom de palha.
- **Conferido:** teste da necrópole 8/8; fotos da necrópole, do Buleutério e do Areópago. Teste geral 361/361; publicado no mesmo dia.

## D-193 — Campo de treino da Academia (30/12/2026)

- **Pedido:** "estranho", com captura do campo de areia; "Refaço o campo de areia da primeira imagem; nada sobe ainda".
- **Modelo:** a Academia não tem prancha própria; usada como modelo a `01-PRANCHAS/Liceu e Cinosarges na Atenas antiga.png` (quadro do Cinosarges).
- **Feito:** `academia-palestra.js`: terra batida de borda irregular no lugar da laje com moldura, pedras soltas, mato baixo, dois bancos e ânforas. Atletas, área lógica e bebedouro não mudam. A pista reta (dromos) continua como era.
- **Não feito da prancha:** anel fechado de árvores, ciprestes, altar e estela de Héracles (são de outro lugar), caminho com homens conversando.
- **Conferido:** teste da Academia 20/20 e fotos antes e depois. Teste geral 361/361; publicado no mesmo dia.

## D-194 — Arranque e parada suaves de Nikos (30/12/2026, publicado com o ok do professor)
- **Pedido:** "Rodo o teste geral e só publico o arranque se tudo passar".
- **Feito:** `config.js` (`ARRANQUE`, `FREIO`) e `jogador/nikos.js`: Nikos ganha e perde velocidade em cerca de 0,2 s. Conversa e parede param na hora. Quem solta o W e vira gira no lugar, sem escorregar (sem isso, ele deslizava para o canto das crianças no pátio da casa).
- **Teste geral só com o arranque:** 358 de 361. Por isso não foi publicado.
- **Trajeto da Pnyx no teste:** ia em linha reta e prendia no canto do quarteirão 076 em 9 de 16 direções iniciais, com o andar antigo e com o novo. O teste passou a seguir a rua.
- **Câmera no lagar de azeite:** 2 quadros dentro da parede no teste geral; o teste do lagar sozinho deu zero, mas não valia: rodou no menu, com a câmera parada. Com as novidades D-195 a D-198 juntas, o teste geral deu 361/361 sem o arranque e acusou câmera na parede (lagar e Estoa Sul) com ele: a causa é o arranque. Ajuste da câmera em D-199.

## D-195 — Árvores próprias: oliveira, plátano e loureiro (30/12/2026, publicado no mesmo dia)
- **Pedido:** "procure assets de árvores, caso não tenha faça, tá bem feio ainda"; "Troco as três plantas em todos os lugares e meço a velocidade, sem publicar".
- **Feito:** quatro modelos em `modelos/flora/`, gerados por `modelos/flora/fonte/gerar_arvores.py`, sem material de terceiros. Mesmos lugares e tamanhos de antes. `?arvores=antigas` volta.
- **Velocidade (Intel UHD, antigas → novas, já com a plateia nova):** Ágora 24,8 → 23,9; Academia 32,0 → 31,0; bairros 28,0 → 27,0; Teatro 45,3 → 43,5.

## D-196 — Consertos pequenos (30/12/2026, publicado no mesmo dia)
- Costas do palco do Teatro com tábuas, esteios e porta; balões "..." menores de perto; pedras soltas fora do lote da Casa de Nikos.

## D-197 — Plateia do Teatro com rosto (30/12/2026, publicado no mesmo dia)
- **Feito:** `teatro-plateia.js` reaproveita as pessoas sentadas da assembleia da Pnyx (D-139) nos 95 lugares de antes. `?plateia=antiga` volta.
- **Escolha:** os pés ficam apoiados na própria tábua, que é larga.

## D-198 — Rodas da Ágora à sombra das estoas (30/12/2026, publicado no mesmo dia)
- **Pedido:** "espalhe uma galera nas stoas, por exemplo".
- **Feito:** três rodas (11 pessoas) saíram do meio da praça: uma para o Pórtico de Zeus e duas para o Pórtico Pintado. Nenhuma pessoa nova. A velocidade não mudou de forma perceptível.
- **Conferido (D-195 a D-198, sem o arranque):** teste geral 361/361.

## D-199 — A câmera sai de dentro de paredes e objetos (30/12/2026, publicado com o ok do professor)
- **Causa:** divisórias da Estoa Sul, vaso do lagar e moinho têm colisão, mas não estavam na lista que barra a câmera; e a aproximação deixava até 2 u atrás da parede.
- **Conserto (`js/jogador/camera.js`):** no fim de cada quadro, se a câmera cairia dentro de um sólido, ela chega para a frente até sair dele (no máximo 2,4 u). Com 1,4 u não bastava na Estoa Sul.

## D-200 — Pastor levando o rebanho (30/12/2026, publicado com o ok do professor)
- Pastor com cajado, 6 ovelhas, 2 cordeiros e um cachorro pela estrada dos campos, da Porta Norte até perto do curral e de volta (`js/mundo/cenas-vivas.js`). Os animais seguem o caminho que ele fez.

## D-201 — Cavaleiro dando a volta na cidade (30/12/2026, publicado com o ok do professor)
- Cavalo com cavaleiro, modelo próprio (`docs/modelagem/cavalo-montado.py`). Sem sela nem estribo, com pano no dorso, pétaso e clâmide.
- Volta: lado leste da Ágora, rua do norte, rua do nordeste e rua do leste. Espera se Nikos estiver na frente.

## D-202 — Falange em treino no Liceu (30/12/2026, publicado com o ok do professor)
- 12 hoplitas (4 de frente, 3 de fundo) e um oficial marcham, abaixam as lanças, avançam e fazem meia-volta, no campo aberto a oeste do Liceu, lugar de reunião e exercício do exército.
- Os soldados passaram a versões de uma peça só (`docs/modelagem/juntar_materiais.py`), mais leves. O hoplita de origem não tinha a haste da lança nem o miolo do escudo: completados, também nos guardas do Dípilo e do Pireu.

## D-203 — Vigias na muralha (30/12/2026, publicado com o ok do professor)
- 10 vigias: dois sobre o arco das portas Norte, Leste e Sagrada, dois na muralha ao lado do Dípilo e dois andando na ronda. As torres do modelo são cobertas; por isso ficam no arco e na ronda. Guarda pequena, porque em 415 a.C. a cidade não estava cercada. Base: Tucídides 2.13 (guarnição dos muros).
- Medido (D-200 a D-203): até 1,5 ms a mais por quadro com a cena na tela.
- **Conferido (D-194 e D-199 a D-203 juntos):** teste geral 364/364, com duas conferências novas para as cenas.

## D-204 — Pequena procissão no Hefesteion (30/12/2026, publicado com o ok do professor)
- **Pedido:** "uma pequena só", "no Hefesteion"; depois "faça a prancha antes pra se basear nela, salve no lugar das pranchas". Prancha: `docs/referencia/Procissao-no-Hefesteion.png` (desenho editável em `docs/referencia/fontes-das-pranchas/`).
- **Feito (`js/mundo/procissao.js`):** 12 pessoas e um boi enfeitado vêm da Ágora, dão a volta no altar com ele à direita, param 15 s diante do fogo e voltam à praça. A fila espera se Nikos estiver na frente. O sacrifício não é mostrado.
- **Altar de Hefesto novo** diante da escada (x -67, z -34,6), com fogo e colisão. A Planta C não muda.
- **Documentado:** decreto de 421/420 a.C. (IG I³ 82, CGRN 43; https://atticinscriptions.com/inscription/CGRN/43): procissão, bois levados ao altar ao som da trombeta, carne para os metecos, corrida de tochas. O decreto cita um altar de Hefesto. Parte do texto é restaurada, e a festa é geralmente identificada como a Hefestia.
- **Plausível:** moça com o cesto, aulo, boi enfeitado, hídria. **Hipótese:** lugar e forma do altar, ordem exata, ferreiro, metecos de púrpura com bandejas (costume das Panateneias).
- **Diferenças da prancha:** chifres curtos (os do modelo do touro), sacerdote com bengala e sem a barra colorida no manto.
- **Medido:** cerca de 2,5 ms a mais por quadro com a cena inteira na tela. **Conferido:** teste geral 366/366, com duas conferências novas da procissão.

## D-205 — Ágora mais leve e gente espalhada (30/12/2026, publicado com o ok do professor)
- **Pedido:** medir a Ágora, levar gente para as estoas e quarteirões vizinhos, simplificar as barracas e "só não deixe a Ágora vazia".
- **O que pesa:** o processador, por causa das pessoas (cerca de metade do que o jogo percorre por quadro eram ossos de esqueleto). As barracas pesam pouco.
- **Contas das pessoas:** osso que não carrega nada à vista sai da lista de desenho; esqueleto parado não é reenviado (`motor/posicoes.js`); os blocos de peças paradas são conferidos em três quadros (`motor/juntar.js`). `?pessoas-peso=antigo` volta ao jeito de antes.
- **Medido, ligando e desligando na mesma sessão (8 trocas):** mercado 40,9 para 37,5 ms; vista norte 55,1 para 49 ms.
- **Barracas:** grãos, aros, flores e potes com menos lados, mesma forma da prancha: as dez somam 37 mil triângulos (antes 57 mil).
- **Gente (ninguém novo):** duas rodas (6 pessoas) foram para dentro da Estoa Sul, que tinha uma só; dez passantes andam pelas ruas vizinhas. A Ágora tinha 287 pessoas e ficou com 277.
- **Conjunto, antes e depois em sessões seguidas:** mercado 28,9 para 26 ms; vista norte 37,8 para 32,1 ms (o notebook oscila entre sessões).
- **Conferido:** desempenho 23/23; Acrópole, teatro e Ágora 64/65, e a que falhou contava o pastor (D-199) como gente da praça: contagem corrigida e refeita à parte (55 na praça, 10 nas ruas). Teste geral antes de publicar: 366/366.

## D-206 — Atenas Viva: biblioteca de animações (31/12/2026, publicado em 31/12/2026)
Pedido do professor: integrar as 14 animações da biblioteca produzida pelo GPT (`Documents/ChatGPT/NIKOS/ATENAS-VIVA`), em rotinas com começo, meio e consequência.
- **Assets novos:** `modelos/atenas-viva/` — cinco GLBs só com movimento, um com tabuleta e estilete, `contatos.json` (versão enxuta dos dois JSONs de contatos) e a licença CC0 do Quaternius (esqueleto UAL1). Nenhum corpo de personagem foi trocado.
- **Módulo comum:** `js/personagens/atividades.js` (carrega só quando Nikos chega perto; o instante do movimento é marcado pela cena).
- **Cenas:** abastecimento (`sitio.js` + `recepcao.js`), água (`agua-cena.js`), padaria (`padaria-cena.js`), carpintaria, escola (`escola-cena.js`, casa abastada) e oferenda na necrópole. A procissão do Hefesteion não foi mexida.
- **Volta ao jeito anterior:** `?atividades=antigas`.
- **Acréscimos que pedem o ok do professor:** bica do lado de fora da Fonte Sudeste (a água aprovada cai dentro da bacia, longe de quem está de pé); banco de pedra à porta do sobrado; bancos e mesinha da aula; a mãe na necrópole 0,23 mais perto do túmulo.
- **Simplificações:** um só mestre ensina letras e lira (em Atenas eram, em geral, mestres diferentes); a lira não tem som.
- **Reaproveitamento (etapa D, só avaliado):** os estivadores do Pireu (`pireu-comercio.js`, fardo no ombro) e o pátio de cargas são os candidatos a usar erguer, andar e depositar saco; a troca muda o jeito de carregar de cenas já aprovadas, então fica para um pedido do professor. Cantaria, curtume e eira têm gestos próprios, que a biblioteca não cobre.

## D-207 — Atenas Viva: habitantes, acontecimentos, casa de ensino e som (31/12/2026)
Pedido do professor: integrar ao jogo todo o material do projeto Atenas Viva (GPT), sem reconstruir a cidade, e subir quando terminar.
- **Assets novos:** `modelos/escola/AV-ESCOLA-{ESTRUTURA,TELHADO,MOBILIARIO}.glb`, `modelos/jogo/objetos/AV-{cesto,corda,bolsa,fuso,rede,rolo}.glb`, `modelos/atenas-viva/acontecimentos.json` (catálogo do GPT, limite por passo de 90 para 150 s). Sem corrigirMateriais: sob o sol do jogo as cores ficavam quase brancas.
- **Habitantes (`variantes.js`):** 12 receitas de roupa e cor sobre os corpos que o jogo já tem, aplicadas a pessoas que já existiam. Nenhuma pessoa a mais; Nikos e personagens com nome não mudam. A padaria passa a ter uma padeira e um freguês (antes, padeiro e freguesa).
- **Acontecimentos (`acontecimentos.js`, do GPT, e `acontecimentos-cidade.js`):** 12 acontecimentos, cada passo confirmado pela ação vista. Eira → Ágora → padaria; fonte → casa; Pireu; carpintaria (dois); encontro e notícia na Ágora (a notícia só depois da votação da Sicília); oferenda; aula. Sem missão, aviso ou placar. Param durante conversa, livro e assembleia. **Vêm ligados** (o GPT sugeria desligados de início); `?acontecimentos=nao` desliga.
- **Casa de ensino (`casa-de-ensino.js`):** reconstrução hipotética, em terreno livre entre casas na rua das oficinas (x −110, z −66), sem remover nada da Planta C. O professor delegou a conferência do lugar ("pode conferir vc e subir", 31/12/2026). Um mestre de letras, um de música e quatro meninos, mais uma conversa de uma tela. `?ensino=nao` deixa o terreno vazio.
- **Som (`som-atenas-viva.js`, do GPT):** módulo e pontos de disparo prontos; **nenhum áudio**, porque os quatro arquivos não chegaram ao computador (só ficaram no ChatGPT). O som do Pireu não mudou.
- **Correção:** na necrópole, o truque de encolher as coxas cortava mãe e menina ao meio com os corpos atuais (já acontecia no jogo publicado).
- **Simplificações:** a notícia é texto em balão, sem voz; nos acontecimentos de carpintaria, necrópole e aula o jogo observa a cena que já existia.
## Pnyx — conversas na primeira fila

Base a2fc851. Durante a exploração, seis cidadãos sentados comentam o comércio de trigo. As falas fictícias retomam a simulação de pnyx-debates.js. A discussão formal mantém a sequência original. O braço direito continua reservado à votação. O modelo da assembleia usa as variantes H5 e H9 aprovadas, compartilhadas pela multidão. Os seis cidadãos movimentam a cabeça e o braço esquerdo no lote existente.

## D-209 — Pnyx: pessoas novas na multidão (01/01/2027, publicado com o ok do professor)
Pedido do professor: os personagens da Pnyx estavam ruins; depois da peça de teste com antes e depois, "pode colocar".
- **O que muda:** os 290 cidadãos sentados passam a usar os corpos novos (MakeHuman, D-186), sentados no chão, com seis jeitos de sentar, dez cabeças e o braço da votação. Arquivo pronto `modelos/pnyx-pessoas/assembleia-v3/assembleia.glb` (1,3 MB), gravado por `gerar.js` na mesma pasta. Nenhum modelo de fora do projeto.
- **Mesmo montador:** votação, recorte pela câmera e balões continuam como estavam. Nas conversas, a cabeça vira e acena e o antebraço que não vota mexe pelo cotovelo (peso `_MAO` no arquivo).
- **Não mudou:** teatro (continua no `assembleia-v2`), orador, prítanes, falas e assembleia. `?pnyx=antiga` volta aos corpos anteriores.
- **Custo:** cerca de 1.450 triângulos por pessoa ao longe e 6.000 de perto (antes 300 e 1.000); de perto, cerca de 6 a 8% mais lento neste notebook. Não testado no celular nem no computador da escola.
- **Ficou para depois:** falha clara na gola de alguns; alguns rostos pouco definidos a alguns passos.
- **Testes (01/01/2027):** `fumaca.js` 359 de 361. Falharam "Q022: o outro modo abre num iframe" (carga acima de 60 s; passou ao repetir, e então outra carga em iframe estourou o tempo) e "Sem salto de câmera" (1,96 perto da casa de Nikos; falha intermitente já anotada em TESTES.md). Não foram repetidos sem a mudança. Montar a multidão passou de cerca de 0,25 s para 1 s.

## D-210 — Pnyx: a multidão animada (01/01/2027; publicado em 02/01/2027 com o ok do professor)
Pedido do professor: "o pessoal tá tudo parado, com cara que tá segurando um volante"; "gente gritando, levantando e sentando, conversando com o amigo, umas 10 variações ao menos". Depois do vídeo da peça de teste, "pode colocar".
- **O que muda:** 290 cidadãos com 17 ações (ouvir, mãos no colo, braços cruzados, mão no queixo, apoiado para trás, mão na orelha, concordar, discordar, aplaudir, apontar, gritar, erguer o punho, levantar e gritar, protestar em pé, falar em pé, conversar, cochichar), ondas de aplauso ou vaia e balões de grito. No máximo 16 em pé ao mesmo tempo. As mãos se apoiam no joelho, no colo ou no rosto.
- **Balões:** frases inventadas ("Muito bem!", "Não concordo!", "Mais alto!"...), representam o barulho da assembleia; não são citações. Só aparecem durante a exploração, no máximo 3, e somem quando há conversa com texto.
- **Assembleia jogada:** ninguém fica em pé entre Nikos e a tribuna; na hora do voto todos sentam e só então a mão sobe.
- **Arquivos:** `js/mundo/pnyx-viva.js`; poses prontas em `modelos/pnyx-pessoas/viva/viva.bin.gz` (2,6 MB), gravadas por `gerar-viva.js` (com `base.js` e `poses.js`) na mesma pasta. Nenhum modelo de fora do projeto.
- **Volta ao anterior:** qualidade "Leve" no menu, `?baixo`, `?pnyx=parada`, computador sem WebGL 2 ou falha no arquivo usam a multidão parada (D-209). `?pnyx=antiga` continua.
- **Não mudou:** teatro, orador, prítanes, falas, conversas com texto e resultado do voto.
- **Velocidade (01/01/2027, notebook, 1366×768, média de 240 quadros):** perto 22,1 ms (parada 22,3); da tribuna 21,7 ms (parada 23,5). Diferença dentro da variação do notebook. Não testado no celular nem no computador da escola.
- **Testes (02/01/2027):** `fumaca.js` 367 de 367, sem erro de página (Chrome via Playwright, 1366×768), com uma checagem nova da multidão animada. Antes disso, na tela: assembleia da Sicília até o resultado, uma conversa com texto e o modo leve.
