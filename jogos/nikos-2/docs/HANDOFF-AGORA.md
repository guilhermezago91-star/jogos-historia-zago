# Passagem: migração da Ágora (Nikos 2.0, Fase 6.1)

Autor e data: Claude Code (Sonnet 5.5), 2026-11-30
Destinatário: próximo agente que trabalhar no Nikos 2.0 (protótipo modular)
Tarefa: migrar a Ágora do jogo original para a arquitetura modular, nos lugares da Planta C v1.3
Autorização: pedido do professor nesta conversa (30/11/2026, "Fase 6.1: Migração da Ágora"). **Nada foi enviado ao GitHub: push só com "pode subir" do professor.** Não iniciei outra região (o professor pediu para aguardar a aprovação).
Status: concluída com pendências (seções 3, 4 e 7). Decisões: D-038 e D-039.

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

## 4. Elementos não migrados do original (nada disso existe no protótipo)

Nenhum destes foi pedido nesta fase ("não criar novas missões, não implementar novos minijogos"); estão registrados para a próxima conversa.

- **Cartões de lugar ("descobertas")** de todos os lugares da ágora e arredores: estoas e Pórtico Pintado, Bouleutério ("Bouleutério de manhã", cena do Conselho), Tólos, Heliaia e klerotério, "O julgamento de hoje" (minijogo de júri), Casa da Moeda, prisão, altar dos Doze Deuses, Heróis Epônimos, Tiranicidas, marco, cacos do ostracismo, corda vermelha, fonte pública, hermas, subida da Acrópole.
- **Atividades e minijogos:** oferenda a Zeus (bolo, incenso, fogo e fumaça do altar), ostracismo, júri da Heliaia e sorteio do klerotério (as plaquinhas não se mexem), corda vermelha, prisão.
- **Pessoas que conversam** (`TALKERS`: dois comerciantes de Olímpia, atleta, Manes, arauto, ator, remador, hoplita, pedagogo, mineiro da Moeda) e **perguntas de moradores** (`QUESTS`: seis, sobre escravidão, mulheres, metecos). Os textos e as respostas estão no `index.html`, linhas 2292–2375.
- **Pessoas andando** (`walkers`: passantes da praça, mulheres com hídrias entre a fonte e as casas), vendedores além das quatro barracas (azeite, vinho, pão, cambista), Sócrates, sofista, o senhor e o escravizado.
- **Casa da Moeda e prisão** (sem lote na Planta C: aparecem só em `activity_reservations`, ancoradas em `south_stoa` e `heliaia`) e o **armeiro** perto do Hefesteion (`index.html`, "O ARMEIRO"; também sem lote).
- **Portal da ágora para Olímpia** (outra região).
- **Dia e noite:** o fogo do altar de Zeus e as lamparinas da ágora à noite.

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
3. **Conteúdo da ágora (seção 4):** cartões e conversas dos lugares, atividades e minijogos, em fases próprias; o jantar da família e o mensageiro do Cerâmico seguem pendentes.
4. **Risco latente:** `corrigirMateriais` (`assets.js`) muda materiais do GLB guardado em cache; o nó `stoa` é usado só aqui, mas se outro módulo usar `agora0ad.glb` (`market`, por exemplo) a cor dependerá da ordem de carga.
5. **Não iniciei outra região.** Aguardando a aprovação do professor.
