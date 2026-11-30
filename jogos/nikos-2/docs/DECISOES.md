# Nikos 2.0 — decisões

Formato: contexto → decisão → consequência.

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
