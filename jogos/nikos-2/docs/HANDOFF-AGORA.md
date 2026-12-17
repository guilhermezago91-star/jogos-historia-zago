# Passagem: migração da Ágora (Nikos 2.0, Fase 6.1)

**Atualização de 02/12/2026:** a seção 4 retrata a primeira migração. Atividades, compras, passantes, pintura de Maratona, Casa da Moeda e prisão foram entregues. O estado consolidado está em [PARIDADE-AGORA.md](PARIDADE-AGORA.md) e nas D-043 a D-046 e D-060. A paridade visual do Hefesteion segue pendente.

Autor e data: Claude Code (Sonnet 5.5), 2026-11-30
Destinatário: próximo agente que trabalhar no Nikos 2.0 (protótipo modular)
Tarefa: migrar a Ágora do jogo original para a arquitetura modular, nos lugares da Planta C v1.3
Autorização: pedido do professor nesta conversa (30/11/2026, "Fase 6.1: Migração da Ágora"). **Nada foi enviado ao GitHub: push só com "pode subir" do professor.** Não iniciei outra região (o professor pediu para aguardar a aprovação).
Status: concluída com pendências (seções 3, 4 e 7). Decisões: D-038 e D-039.

> **Atualização de 30/11/2026 (Fase 6.3, cartões e conversas):** ver a **seção 8** e o [INVENTARIO-AGORA.md](INVENTARIO-AGORA.md). A seção 4 foi reescrita com o que ainda falta.

## 0. Estado verificado

- **Git:** branch `nikos-2-modular`; partiu de `6301192` (Planta C v1.3, 128 testes, D-001 a D-037); a Ágora está em um commit local por cima dele (`git log -1`). `jogos/nikos/` (versão estável) intocada: `git diff --stat e50a94a -- jogos/nikos` vazio. Nenhum asset novo, nenhuma dependência nova, Planta C não alterada, nenhuma missão nem minijogo novo.
- **Teste:** `tests/fumaca.js` **148 de 148** (128 antigos + 20 da Ágora), em janela de 1366 × 768, página recém-carregada.
- **Custo de desenho** (chamadas, antes → depois): centro da praça 82 → 94; fonte 60 → 84; Hefesteion 150 → 155; diante do Bouleutério 106 → 238; no Tholos 110 → 245. Tabela completa em `TESTES.md` (seção "Ágora").

## 1. Onde está

- `jogos/nikos-2/jogo.html` + `js/mundo/agora.js` (módulo novo, ~390 linhas). `js/mundo/cidade.js` pula os 13 lotes da ágora (`MONTADAS_FORA`); `js/main.js` chama `construirAgora(scene)` e `atualizarAgora(dt, t)`.
- Teste: servidor na raiz (`python -m http.server 8765`), `http://127.0.0.1:8765/jogos/nikos-2/jogo.html#teste` **numa página recém-carregada** e, no console, `const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo`. Custo: `const c = await import('/jogos/nikos-2/tests/custo.js?' + Date.now()); await c.medir()` depois de "Começar a missão".
- Cuidado: o navegador guarda os módulos `.js` em cache; recarregue com cache desligado (ou `fetch(arquivo, {cache: 'reload'})`) depois de mexer. Foi o que mais confundiu esta passagem.

## 2. Elementos migrados

Todos nos lugares e tamanhos da Planta C v1.3 (`AGORA.predios`); peças e proporções do `index.html`, coordenadas novas.

| Elemento (Planta C) | Como ficou | Entra? |
|---|---|---|
| Stoa Real, Stoa Pintada, Stoa de Zeus, Stoa Sul I | nó `stoa` de `0ad/agora0ad.glb` instanciado (mesmo modelo do original); colunata para a praça; 1 módulo cada, 2 na Sul | não (sólidas, como no original) |
| Hefesteion | templo dórico 6 × 13 colunas, três degraus, friso, frontão e telhas, sobre embasamento que acompanha a colina; frente para o leste | não |
| Tholos | prédio redondo com porta para a praça, mesa com pão e taças, prateleira de pesos e medidas, balança, camas, bancos; 7 prítanes sentados | **sim** (telhado translúcido) |
| Bouleutério | sala aberta para a praça, 3 degraus de pedra, tribuna do orador, mesa do escriba; 12 conselheiros, orador e escriba | **sim** (telhado translúcido) |
| Heliaia | pátio murado com porta ao norte, bancos, tribunas, cadeira do magistrado, relógio de água, urnas; klerotério junto da porta; 8 jurados, acusador, acusado, magistrado | **sim** |
| Fonte pública | pórtico de 4 colunas, bacia com água, 3 bicas, 2 ânforas; 3 mulheres na frente | não |
| Altar dos Doze Deuses | base, bloco de mármore, oferendas, vinho derramado | não |
| Altar de Zeus + estátua | em frente à estoa de Zeus (fora da Planta C: ver seção 6) | não |
| Heróis Epônimos | base comprida, 10 estátuas de bronze, quadros de avisos | não |
| Tiranicidas | pedestal e duas estátuas de bronze (Harmódio e Aristogíton) | não |
| Marco da ágora (horos) | pilar de pedra com a inscrição | não |
| Cacos de ostracismo | pilha de cacos e ânfora no canto nordeste da praça (sem colisão, exceto a ânfora) | — |
| Mercado (4 barracas) e hermas | **intocados** (`mercado.js`, `hermas.js`); missão de Hermes igual | — |
| Pessoas | 3 rodas de conversa na praça (6 pessoas) além das dos prédios e da fonte; 41 no total | — |

Rótulos e minimapa: continuam vindo da Planta C (nomes dos lugares e retângulos das pegadas); não precisaram mudar. A altura do rótulo ainda usa `STYLE` de `cidade.js`.

## 3. Elementos ainda provisórios

- **Modelos procedurais simples** (caixas e cilindros): Hefesteion (sem estátuas dos frontões do original, sem interior), Tholos, Bouleutério, Heliaia, fonte e monumentos. A "casca" é fiel; o acabamento não.
- **Estoas sólidas por dentro:** dá para ver a colunata, não para entrar (como no original). Entrar exigiria telhado translúcido por estoa e colunas com colisão.
- **Pinturas da Stoa Pintada:** são os dois quadros do modelo do 0 A.D.; o original punha uma pintura da batalha de Maratona gerada por canvas. Não migrada.
- **Estátuas:** reaproveitam a figura humana do jogo em bronze ou pedra (como no original), todas com a mesma pose-base; Epônimos sem nomes.
- **Mercado:** barracas de volumes simples (D-027).
- **Cor das telhas:** laranja forte vista de cima (mesma cor das telhas da Planta C original); tonalidade não ajustada.
- **Colisão da colunata da fonte e das estoas** é o lote inteiro (sem passagem sob os pórticos).
- **Conselho e jurados reduzidos** (12 e 8; o original tinha cerca de 30 em cada), por custo (D-039).

## 4. Elementos ainda não migrados do original

Atualizado na Fase 6.3 (seção 8): os cartões dos lugares construídos, as cenas do Conselho e da Tólos, sete conversas e as seis perguntas de moradores **já estão no protótipo**. Inventário item por item em [INVENTARIO-AGORA.md](INVENTARIO-AGORA.md). Falta, em fases próprias (o professor pediu para deixar para depois):

1. **Atividades e minijogos:** júri da Heliaia (`trialDialog`: relógio de água e voto; o cartão "O julgamento de hoje" já aparece, sem a ação), sorteio no klerotério (`kleroterion`: as plaquinhas não se mexem; o cartão da Heliaia já aparece, sem a ação), oferenda a Zeus (`offerZeus`: bolo, incenso, fogo e fumaça; no original só depois da assembleia), votação do ostracismo, assembleia na Pnyx, corda vermelha.
2. **Compras no mercado:** os cartões do vendedor de vasos, de pão e de peixe aparecem, mas "Comprar…" não, porque o protótipo não tem bolsa de óbolos (`S.obols`, `buy`). Também a ânfora para carregar (`anfora_tocar`: objeto na mão de Nikos) e a moeda para examinar (`moeda_tocar`: depende do cambista).
3. **Pintura da batalha de Maratona** na Stoa Pintada (o original a desenhava em canvas; hoje ficam os dois quadros do modelo do 0 A.D.). O cartão do Pórtico Pintado já fala dela.
4. **Pessoas andando** (`walkers`: passantes da praça, mulheres com hídrias entre a fonte e as casas, hoplita de patrulha) e, com elas, o cartão "Um senhor e seu escravizado".
5. **Pessoas e mesas ainda ausentes:** Sócrates com o general e Nícias (`socDialog`), o sofista e os alunos, o cambista (cartão `banco`), barracas de azeite e de vinho (cartões `azeite` e `vinho`). Os textos já estão em `js/missao/agora-textos.js`.
6. **Casa da Moeda e prisão** (sem lote na Planta C: aparecem só em `activity_reservations`, ancoradas em `south_stoa` e `heliaia`). Dependência concreta: um prédio no lugar reservado (decisão do professor sobre o lote). Ficam à espera: os cartões `moeda` e `prisao` e a conversa do trabalhador da Casa da Moeda (`t_mineiro`). **Não foram postos em outro prédio.** O **armeiro** perto do Hefesteion (`index.html`, "O ARMEIRO") também não tem lote.
7. **Fora da ágora:** ator e cartão do teatro (região da Acrópole); portal para Olímpia.
8. **Dia e noite:** o fogo do altar de Zeus e as lamparinas da ágora à noite.
9. **Caderno de descobertas** do original (painel com os itens descobertos): as descobertas já ficam gravadas (`sistemas/descobertas.js`), falta o painel.

## 5. Arquivos modificados

- Novo: `js/mundo/agora.js`; `docs/HANDOFF-AGORA.md`; `docs/img/agora/` (14 capturas em JPEG, 0,7 MB).
- `js/mundo/cidade.js` (13 lotes pulados, cilindro do Tholos retirado), `js/main.js` (chamadas), `js/personagens/npcs.js` (`permitirCorte`), `js/mundo/ceramico.js` (passou a usar `permitirCorte`: mesmo efeito, 8 linhas a menos; os testes do Cerâmico seguem iguais).
- `tests/fumaca.js` (+20 verificações), `tests/custo.js` (+8 poses).
- Documentos: `ROADMAP`, `DECISOES` (D-038, D-039), `ARQUITETURA`, `ASSETS`, `TESTES`, `CHANGELOG`, `CLAUDE.md`, `AGENTS.md`.

## 6. Observações e dúvidas históricas

- **Altar de Zeus** não tem lote na Planta C: foi posto 3,2 u à frente (leste) da estoa de Zeus, onde estava no original (`activity_reservations.zeus_altar` ancora na estoa). Se o professor quiser outro lugar, é uma linha em `monumentos()`.
- **Posições:** todos os lotes seguem a Planta C, que não coincide com as coordenadas do original. Orientações escolhidas aqui: Tholos com a porta para o centro da ágora (no original ela olha para leste); Epônimos de frente para a praça (leste); Tiranicidas para o centro; fonte de frente para o norte; estoas Real e Pintada para o sul, de Zeus para o leste, Sul para o norte.
- **Custo:** a pior pose (Nikos a 15–20 u do Bouleutério ou do Tholos, olhando para eles) chega a 238–245 chamadas, contra 203–209 do Cerâmico. A constante `PERTO_PESSOAS` (38 u) e o número de pessoas por prédio em `agora.js` são os dois botões para baixar isso. FPS real **não** foi medido (aba visível em notebook da escola).

## 7. Pendências e próximos passos (nenhum começado)

1. **Decisão do professor:** aceitar o custo das duas poses mais pesadas, ou reduzir mais as pessoas (D-039); ver as capturas (`docs/img/agora/`) e dizer se a ágora está no tom certo; "pode subir" (nada foi enviado).
2. **Teste humano:** FPS real em notebook, teclado físico andando pelo Tholos, Bouleutério e Heliaia, câmera em primeira pessoa dentro das salas (a automação gerou os eventos).
3. **Conteúdo da ágora (seção 4):** cartões e conversas feitos na Fase 6.3 (seção 8); atividades, minijogos, compras, passantes e a pintura de Maratona ficam para fases próprias; o jantar da família e o mensageiro do Cerâmico seguem pendentes.
4. **Risco latente:** `corrigirMateriais` (`assets.js`) muda materiais do GLB guardado em cache; o nó `stoa` é usado só aqui, mas se outro módulo usar `agora0ad.glb` (`market`, por exemplo) a cor dependerá da ordem de carga.
5. **Não iniciei outra região.** Aguardando a aprovação do professor.

## 8. Fase 6.3: cartões dos lugares e conversas da Ágora (30/11/2026)

Autor: Claude Code (Opus 5.5). Pedido do professor nesta conversa ("migrar os cartões de descoberta e as conversas da Ágora"). **Nada foi enviado ao GitHub.** Decisão: D-040.

**Estado verificado antes:** branch `nikos-2-modular` em `1d979e8`, sem alterações locais nos arquivos do jogo (só `.claude/` e zips de auditoria soltos na raiz, que não são deste trabalho e ficaram como estavam). Teste `fumaca.js` 148 de 148 no painel do navegador do Claude, em 1366 × 768.

**O que entrou** (inventário completo em [INVENTARIO-AGORA.md](INVENTARIO-AGORA.md)):
- **16 cartões de lugar** com o texto do original, cada um num ponto caminhável diante do prédio ou monumento da Planta C (nunca dentro do volume): Pórtico Pintado, Heróis Epônimos, Bouleutério, Tólos, Heliaia e klerotério, O julgamento de hoje (dentro da Heliaia), Altar dos Doze Deuses, Altar de Zeus, Tiranicidas, marco, cacos do ostracismo, fonte, hermas, e três barracas (vasos, pão, peixe).
- **Duas cenas** dentro dos prédios: o Conselho no Bouleutério (4 falas) e os prítanes na Tólos (3 falas).
- **Sete conversas** (dois cidadãos de Olímpia, atleta, Manes, arauto, pedagogo com o menino, remador, hoplita) e as **seis perguntas de moradores** (escravidão, mulheres, metecos). Os dois cidadãos são a roda de conversa que já existia junto da Stoa Real (agora com as roupas do original); os outros 15 são pessoas novas, paradas, com a roupa do original (bastão do arauto, escudo do hoplita, ânfora no ombro do escravizado, crianças menores).
- **Como funciona:** Nikos chega perto, aparece "Enter Ler sobre: …", "Enter Conversar: …" ou "Enter Responder: …", e o texto abre no quadro de diálogo de sempre (sem painel novo). Textos longos em telas ("Mais ▸"); "Voltar a passear" fecha em qualquer tela. Anel no chão (laranja → verde) em cada cartão e ponto no minimapa; selo "…"/"?" sobre quem conversa ou pergunta, que vira "✓". Primeira leitura dos Epônimos e da fonte avisa a descoberta (como o Caderno do original). Reler e conversar de novo funcionam.
- **Prioridade e alcance:** a missão ganha sempre (2), depois conversas e cenas (1), depois cartões (0); na mesma prioridade, o mais perto. Alcance de 2,2 a 2,8 u. Nenhum alcance encosta em outro (teste). Nas três barracas o cartão fica no mesmo ponto do recado de Hermes, e o recado ganha (teste). O cartão das hermas fica a 5,3 u do contador de histórias.
- **Paredes:** cartões, conversas e cenas só valem com linha de visada livre (`linhaLivre`, em `colisao.js`): parede no meio bloqueia; colunas e pessoas, não.
- **Salvamento:** lidos, ouvidas e respondidas vão no mesmo salvamento da missão (campo `desc`); "Continuar" recupera, "Começar" apaga.

**Arquivos:** novos `js/missao/agora-lugares.js`, `js/missao/agora-conversas.js`, `js/missao/agora-textos.js` (textos gerados por script a partir do `index.html`, sem edição), `js/sistemas/descobertas.js`, `js/sistemas/marcadores.js`, `docs/INVENTARIO-AGORA.md`; alterados `js/sistemas/interacao.js` (prioridade e linha de visada), `js/mundo/colisao.js` (`linhaLivre`), `js/mundo/agora.js` (`AGORA.rodas`, roupas da 1ª roda), `js/missao/missao.js` (prioridade 2; descobertas no salvamento), `js/missao/oficina.js` (prioridade 1), `js/ui/minimapa.js` (pontos dos cartões), `js/main.js`, `tests/fumaca.js`.

**Testes (painel do Claude, 1366 × 768, página recém-carregada):** `fumaca.js` **160 de 160** (148 antigos, capítulo 1 e Cerâmico incluídos, + 12 novos); câmera 6.138 quadros, 0 dentro de parede, 0 abaixo do chão, maior salto 1,10. Conferido à parte: "Continuar" depois de recarregar a página recupera 18 lugares e 6 perguntas; "Começar" zera. Capturas olhadas: arauto com selo, quadro da fonte com a hídria, pergunta do escravizado com a ânfora.

**Custo de desenho** (`tests/custo.js`, 1 rodada, mesma janela; antes = `1d979e8` medido agora no mesmo painel, igual aos números da seção 0):

| Pose | Chamadas antes → depois | Triângulos (mil) |
|---|---|---|
| casa, tear | 96 → 97 | 206 → 212 |
| hermas, contador | 85 → 110 | 216 → 242 |
| cerâmico, praça | 203 → 204 | 252 → 258 |
| ágora, centro olhando o mercado | 94 → 124 | 216 → 246 |
| ágora, diante do Bouleutério | 238 → 248 | 303 → 313 |
| ágora, estoas do norte | 68 → 86 | 206 → 225 |
| ágora, Tholos | 245 → 255 | 308 → 319 |
| ágora, estoa sul e Heliaia | 130 → 145 | 252 → 266 |
| ágora, fonte | 84 → 93 | 205 → 218 |
| ágora, Hefesteion | 155 → 156 | 237 → 243 |
| ágora, vista geral (sudeste) | 139 → 195 | 245 → 288 |

O aumento vem das 16 pessoas novas (cerca de 5 chamadas cada, quando na tela). Já corrigido, sem tirar ninguém: os corpos animados delas são cortados fora da tela (`permitirCorte`, como os da ágora; antes disso a vista geral dava 203 e o Tholos 279). Todos os anéis são uma malha só (1 chamada); os selos só aparecem a menos de 45 u. **Não reduzi a população.** A pior pose continua sendo o Tholos (255; o Cerâmico custa 203–209). FPS real não foi medido (painel oculto).

**Pendências desta etapa:** as da seção 4 (atividades e minijogos, compras, Maratona, passantes, Casa da Moeda e prisão, Caderno). Dúvidas para o professor: (a) posições escolhidas para as pessoas (tabela do inventário) e a do altar de Zeus; (b) se o cartão deve abrir sozinho por proximidade, como no original (hoje é Enter, D-021); (c) se aceita o custo medido. Teste humano com teclado físico ainda falta.

