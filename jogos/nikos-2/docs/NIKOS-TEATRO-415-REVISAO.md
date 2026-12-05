# Nikos 2.0 — Teatro de Dioniso em 415 a.C. — revisão

Data: 04/12/2026. Agente: Claude (Claude Code). Branch local `nikos-2-teatro`, a partir de `nikos-2-paridade` em `f587050`. Sem push, merge nem PR. Modelo de formato: `NIKOS-ACROPOLE-415-REVISAO.md` (Memoria-Central, 04-Jogos).

Classificação das informações (Protocolo das IAs): **confirmado** (visto no código ou no teste), **decidido pelo professor** (registrado em DECISOES), **hipótese (P)**, **a verificar**.

## Veredito

- **Jogável e estável: pronto com ressalvas.** Arquitetura, peça, cartões, ator, colisões e câmera passam nos testes; uma regressão de câmera (templo e Odeão) foi corrigida.
- **História (415 a.C.): pronto com ressalvas.** Sem pedra de Licurgo, mármore, proscênio ou nada romano. Coro de 15 e três frases corrigidos com autorização (D-066, D-067); a forma curva da arquibancada, a borda de pedra da orquestra e a dança em roda continuam como estão, por decisão do professor (04/12/2026).
- **Paridade com o 1.0: pronto com ressalvas.** Tudo o que o 1.0 tinha está no 2.0, menos o nome flutuante de quem fala e as luzes acesas (já eram pendências registradas); 6 fileiras em vez de 11 é diferença aprovada.

## 1. Estado atual (confirmado no código)

| Item | Onde | Decisão |
|---|---|---|
| Arquibancada: 6 fileiras em semicírculo voltado para o sul, pranchas de madeira (*ikria*) sobre terraços de terra batida; as pranchas que a escarpa da Acrópole engole não são desenhadas | `js/mundo/teatro.js` | D-058 |
| Muros de contenção de pedra nas pontas (*analemmata*), escada central de 2,4 u caminhável | `teatro.js` | D-058 |
| Orquestra de terra batida (raio 3,4 u) com borda de pedra; altar de Dioniso (*thymele*) no centro, com oferendas | `teatro.js`, `teatro-vida.js` | D-058, D-059 |
| Skené de madeira, cobertura plana de tábuas, painel pintado (Troia em chamas), duas alas laterais (*paraskénia*) | `teatro.js` | D-058 (alas: hipótese mantida pelo professor) |
| Pegada 26 × 18 da Planta C v1.6 em (85; 121); nada passa dela | `teatro.js`, teste | D-058 |
| Acessos: párodos laterais e orquestra caminháveis; o teatro não dá acesso ao alto da Acrópole (só os Propileus) | teste de busca de caminho | D-057, D-058 |
| Templo antigo de Dioniso Eleutério na pegada `dionysus` (14 × 6 u) e Odeão de Péricles reduzido (14 × 14 u, a leste, fora de pegada) | `js/mundo/teatro-santuario.js` | D-060, etapa 4 |
| Pessoas: 3 atores mascarados (Hécuba, Taltíbio, Andrômaca), tocador de aulo, coro de 12, 12 espectadores com corpo, plateia instanciada (> 60), 2 vendedores, ator que conversa | `teatro.js`, `teatro-vida.js`, `teatro-atividades.js` | D-058, D-059 |
| Cartões (região Acrópole): `teatro`, `peca`, `templo_dioniso`, `odeao`, `vendedores_teatro`; conversa `t_ator` (6 telas) | `js/missao/agora-textos.js`, `teatro-textos.js` | D-058, D-060 |
| Peça *As Troianas*: 8 telas, câmera parada na arquibancada, Nikos escondido na plateia, quem fala faz o gesto, pergunta final, volta à beira da orquestra; descoberta "Teatro" (`peca`) | `teatro-atividades.js` | D-058 |
| Diário do Viajante | **Não existe** no código do 2.0 nem no `index.html` do 1.0 (busca por "diário" sem resultado). É estrutura de referência na nota `Padrao-dos-jogos` da Memoria-Central, não sistema implementado. O teatro registra os cartões lidos e a descoberta `peca` (🎭 "Teatro") nos sistemas que existem. | — |
| Créditos de assets | Só assets já compartilhados do 1.0 (`lowpoly/laurel_bush.glb`, `gregos/olive-grove-set.glb`); máscaras, cenário e prédios são desenhados em código. Nenhum crédito novo necessário. | — |
| Lamparinas: 2, só a forma (luz acesa fica para o dia e noite) | `teatro-vida.js` | D-059 |

## 2. Coerência histórica para 415 a.C.

**O que está certo:** o jogo já evita o teatro de pedra de Licurgo (c. 330 a.C.): madeira, terra batida, sem tronos de mármore, proscênio de pedra, estoa ou monumento corágico (D-058). O templo novo de Dioniso, do século IV, não aparece; o cartão diz que só existia o antigo. *As Troianas* em 415 e a vitória de Xênocles: conforme Eliano, *Varia Historia* 2.8 (a verificar a citação exata). O Odeão (c. 440 a.C.) já existia.

**Hipóteses de reconstrução que o jogo assume (P):**

| # | Ponto | Situação | Classe | Prioridade |
|---|---|---|---|---|
| H1 | **Arquibancada curva (semicírculo).** A nota da Acrópole (30/11) e os estudos de Papastamati-von Moock sobre o teatro de madeira apontam como hipótese uma arquibancada **retilínea/trapezoidal** no século V. O jogo usa semicírculo. | Hipótese em disputa; o jogo não diz isso ao aluno | anacronismo provável (forma) | Média |
| H2 | **Orquestra redonda com borda de pedra.** A orquestra circular com anel de pedra é associada à fase de pedra; a forma da orquestra do século V é discutida (a verificar a bibliografia). | Hipótese | anacronismo possível | Baixa |
| H3 | **Coro de 12 dançando em roda.** O próprio jogo diz, na tela 8 da peça, que "o coro de uma tragédia tinha 15 membros" (Sófocles teria passado de 12 para 15; a verificar a fonte), mas mostra 12. A dança em roda é típica do ditirambo; o coro trágico é descrito em fileiras (Pólux 4.108–109, fonte tardia; a verificar). | Incoerência interna confirmada; forma da dança a verificar | anacronismo / texto | Média |
| H4 | Cartão `teatro`: "O teatro nasceu aqui, em Atenas, **há menos de 100 anos**". A tradição (Mármore de Paros) põe Téspis por volta de 534 a.C., uns 120 anos antes de 415; outros datam a organização do concurso por volta de 501. | A verificar | texto | Baixa |
| H5 | Conversa `t_ator`: "**Quatro dias** de teatro". A duração das Grandes Dionísias durante a guerra é discutida (Csapo e Slater, *The Context of Ancient Drama*, 1995; a verificar). | A verificar | texto | Baixa |
| H6 | Cartão `teatro`: "a plateia senta nos **degraus do morro**". Em 415 eram bancos de madeira na encosta (D-058). | Texto do 1.0 | texto | Baixa |
| H7 | Alas laterais (*paraskénia*), altar no centro, cenário pintado, cobertura plana | Hipóteses já registradas e aprovadas (D-058) | — | — |

Nenhuma dessas foi corrigida: todas mudam texto do 1.0 ou a forma do teatro, e isso depende do professor.

## 3. Paridade com o Nikos 1.0

| Item do 1.0 (`jogos/nikos/index.html` ~1546, 2380–2454, 3540–3590) | No 2.0 |
|---|---|
| Orquestra, altar, skené, analemmata | Recuperado e adaptado (madeira em vez de reboco e telhas; D-058) |
| 11 fileiras de degraus | **6 fileiras** — diferença aprovada (Planta C não muda, 02/12/2026) |
| 3 atores mascarados, aulo, coro de 12, 12 espectadores, plateia instanciada | Recuperado |
| Cartão "Uma peça em cartaz agora", cartão `teatro`, `t_ator` (6 telas) | Recuperado (só "círculo de pedra" → "terra batida", aprovado) |
| Peça *As Troianas* (8 telas + pergunta) | Recuperada, textos idênticos |
| **Nome flutuante de quem fala** (`spk`/`label`, 1.0 linha ~3552) | **Pendente** (já registrado na D-058) |
| Lamparinas | Forma recuperada; luz acesa pendente (dia e noite) |
| Loureiros e oliveiras | Recuperados |
| Rótulo "Teatro de Dioniso" | Existe (rótulos da Planta C, destaque) |
| Ponto do roteiro guiado (1.0 ~3225) | Não existe no 2.0 porque o roteiro guiado inteiro ainda não foi migrado (lacuna global, não do teatro) |

## 4. Testes (resultados reais)

Ambiente: painel do navegador do aplicativo Claude (Chromium), viewport 1366 × 768, servidor `python -m http.server 8765`.

| Momento | `tests/fumaca.js` | `tests/acropole-teatro.js` |
|---|---|---|
| Base `f587050`, antes de mexer | **240 de 240** | **37 de 37** |
| Com o teste novo, antes da correção | — | **37 de 38** (falha: câmera dentro do templo e do Odeão em 3 de 4 posições) |
| Depois da correção `d39e107` | **240 de 240** (página nova, salvamento limpo) | **38 de 38** |

Também conferido: console sem erros (só os avisos antigos NIK-010 do GLTFLoader); os seis pontos do teatro em chão livre e alcançáveis a pé desde a Ágora; nenhum ator, espectador ou vendedor dentro de colisor; captura de tela antes (tela bege) e depois (Nikos e skené visíveis) em (85; 134). Movimento pela escada, colisões, câmera da peça e diálogos: cobertos pelo teste do teatro (simulação de teclas, não teclado físico).

## 5. Regressões das mudanças recentes

- **Ágora (D-059, D-060), Dípilo–Academia (D-062, D-063), flora (D-064):** nenhum arquivo do teatro foi tocado depois de `a35e9a3`; `cidade.js` e `main.js` só ganharam a Academia e a flora, longe do teatro. Testes do teatro passam. **Sem regressão.**
- **Regressão encontrada, mais antiga:** D-060, etapa 4 (`b22cea0`) — as paredes do templo e do Odeão não barravam a câmera (a caixa antiga barrava). **Corrigida** (D-065, NIK-018).

## 6. Achados e o que foi feito

| # | Achado | Classe | Prioridade | Situação |
|---|---|---|---|---|
| A1 | Câmera entra nas paredes do templo de Dioniso e do Odeão | bug (regressão) | Média | **Corrigido** em `d39e107` (D-065), com teste |
| A2 | Instruções (`CLAUDE.md`, `AGENTS.md`) pediam fumaça 233 de 233; hoje são 240 | documentação | Baixa | **Corrigido** em `2b7551a` |
| A3 | TESTES.md registrava 36 testes do teatro; a base tem 37 | documentação | Baixa | Anotado em TESTES.md (D-065) |
| A4 | Coro de 12 vs. texto "15 membros" (H3) | anacronismo / incoerência | Média | **Corrigido** em `5d711b0` (D-066), autorizado; a dança continua em roda |
| A5 | Arquibancada curva vs. hipótese retilínea do século V (H1) | anacronismo provável | Média | Mantida como está (professor escolheu só coro e frases, 04/12/2026) |
| A6 | Borda de pedra da orquestra (H2) | anacronismo possível | Baixa | Mantida como está (idem) |
| A7 | Frases H4, H5, H6 | texto a verificar | Baixa | **Corrigido** em `ccb1209` (D-067), autorizado |
| A8 | Nome flutuante de quem fala na peça | paridade | Baixa | Pendente (já registrado) |
| A9 | Luzes das lamparinas | paridade | Baixa | Pendente (etapa de dia e noite) |

## 7. Propostas que dependem do professor (custo e risco)

1. **Coro de 15 (A4).** Mudar o número de 12 para 15 (uma constante e o teste). Custo: pequeno. Risco: baixo; muda a paridade com o 1.0. Se quiser, dá para trocar também "dança em roda" por fileiras, mas isso muda animação e dois textos do 1.0 (risco médio).
2. **Textos (A7).** "Há menos de 100 anos" → "há pouco mais de 100 anos"; "Quatro dias" → "Vários dias"; "degraus do morro" → "bancos de madeira na encosta". Custo: pequeno. Risco: baixo; mexe em texto do 1.0.
3. **Borda da orquestra (A6).** Tirar o anel de pedra (terra batida só). Custo: uma linha. Risco: baixo; mudança visual (mostrar antes e depois).
4. **Arquibancada retilínea/trapezoidal (A5).** Reescrever a geometria da cávea, colisões, escada, plateia e câmera da peça. Custo: alto. Risco: alto (pode afetar escarpa, acessos e testes). Alternativa barata: uma frase no cartão dizendo que a forma do teatro de madeira é discutida.
5. **Nome flutuante de quem fala (A8).** Custo: pequeno a médio. Risco: baixo.

## 8. O que não foi testado

- Teclado físico, celular (tela de toque), FPS e memória em notebook escolar (o painel do navegador não mede FPS real, NIK-008).
- Avaliação humana do visual do teatro.
- Fontes marcadas "a verificar" não foram conferidas na fonte primária nesta revisão.

## Fontes de consulta

- Decisões D-057 a D-061 e D-065 (`docs/DECISOES.md`); `NIKOS-ACROPOLE-415-REVISAO.md` (Memoria-Central).
- Christina Papastamati-von Moock, estudos do teatro de madeira de Dioniso (citados na revisão da Acrópole; a verificar a referência completa).
- Pausânias 1.20.3–4; Plutarco, *Péricles* 13 (fontes tardias). Eliano, *Varia Historia* 2.8; Pólux, *Onomástico* 4.108–109; Mármore de Paros; Csapo e Slater (1995) — a verificar.

## Atualização 04/12/2026 — decisão do professor ("Coro e frases")

- **Feito:** coro de 15 (`5d711b0`, D-066) e as três frases (`ccb1209`, D-067).
- **Mantido sem mudança:** arquitetura curva, borda de pedra da orquestra, dança em roda, nome flutuante de quem fala (continua pendência antiga).
- Testes depois das duas mudanças: `tests/acropole-teatro.js` **39 de 39**; `tests/fumaca.js` **240 de 240**.

## Atualização 04/12/2026 — plateia nos bancos (D-068)

- O professor viu gente "sentada no morro". Medido: 2 de 100 pessoas afundavam no morro desenhado, e quem estava na última prancha antes da encosta parecia sentado na terra. Corrigido: prancha e pessoa só onde o morro desenhado não cobre; as 12 de corpo inteiro continuam (procuram banco livre); multidão 88 → 95.
- Testes: `tests/acropole-teatro.js` **40 de 40**; `tests/fumaca.js` **240 de 240**.
- Branch `nikos-2-teatro` enviada ao GitHub com autorização do professor ("corrija tudo e suba", 04/12/2026). Sem merge na `main` nem na `nikos-2-paridade`.
