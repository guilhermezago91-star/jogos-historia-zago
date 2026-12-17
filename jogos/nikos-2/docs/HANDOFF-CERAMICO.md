# Passagem: auditoria e correções do Cerâmico (Nikos 2.0)

## Fechamento do Cerâmico (01/12/2026) — leia primeiro

**Estado:** Cerâmico **fechado** (D-032 a D-052), branch `nikos-2-paridade`. **Enviado ao GitHub em 01/12/2026, com o "pode subir" do professor:** os sete commits do Cerâmico (lote 1 em andamento `9d1a88d`, lotes 1 a 5 e o fechamento) foram para `origin/nikos-2-paridade`, que avançou de `a3d6030` para **`054f3bb`** (fechamento do Cerâmico, D-052); o código e este documento estão lá. **Nada foi para a `main`** (sem merge; a `main` não contém esses commits). `tests/fumaca.js`: **188 de 188** (1366 × 768, página recém-aberta; limpe o `localStorage` antes). Planta C: `data/planta-c-v1.5.json`.
**O que o bairro tem:** oficina de cerâmica com a atividade do vaso (vaso na prateleira, 3 óbolos na bolsa, uma vez por jogo salvo); Portas Triásias (Dípilo) com pátio, torres, fosso seco e muro de proteção; 11 casas do 0 A.D. (4 na praça das Oficinas e 7 nas frentes de rua); 3 oficinas do 0 A.D. fora das portas, com 6 trabalhadores; 10 passantes; taverna com astrágalos, mensageiro, jantar da família; 13 cartões de lugar. Detalhes por decisão: D-032 a D-037 (bairro, pátio, casas, custo, rio), D-047 (cartões e vida cotidiana), D-048 (casas e Planta C v1.4), D-049 (oficina), D-050 (fosso e muro, v1.5), D-051 (oficinas e gente), D-052 (nome e rio).
**Fica para depois (não impede o fechamento):**
1. **Avaliação de desempenho** de todo o Cerâmico (FPS real em notebook da escola, chamadas de desenho, memória), por decisão do professor só **depois** de o bairro estar completo: **é o próximo passo**. Nenhum lote do Cerâmico foi medido.
2. **Teste humano** com teclado físico e celular (a automação usou eventos gerados); sensação do minijogo do torno.
3. **Texto histórico a conferir:** o nome "Portas Triásias" e a data do nome "Dípilo" vêm de fonte secundária (Wikipedia/Knigge); conferir na bibliografia. As **medidas** do fosso e do muro de proteção são estimativas do jogo (D-050).
4. **Itens de conteúdo opcionais:** luz de ponto do forno; salvar o vaso feito no jogo salvo; armazéns e santuários do original (da cidade inteira); casas nos demais quarteirões (o professor aprovou **11** como quantidade final, D-048).
5. **Limites do teste:** o roteiro inteiro ainda não repete na mesma página (ânfora da Ágora e escolha de vozes só rodam uma vez); a oficina repete.
6. **Diferença aceita:** o Erídano cruza a muralha 12 u ao sul da Porta Sagrada, não por ela (D-052).

---

## (Passagem anterior, 30/11/2026: auditoria e correções do Cerâmico)

Autor e data: Claude Code (Opus 5.5), 2026-11-30
Destinatário: próximo agente que trabalhar no Nikos 2.0 (protótipo modular)
Tarefa: retomar o Nikos 2.0 depois da auditoria e da revisão do Cerâmico; estado verificado na seção 0; próximos passos na seção 6
Autorização: pedidos do professor nesta conversa (30/11/2026): auditar o commit ae18d4a; aprovar a proposta do Dípilo; "pode implementar"; corrigir a colisão da oficina, as casas e o custo da oficina; "deixar como está" sobre as pessoas da oficina; revisão do Cerâmico pedida em seguida (corrigir só problemas comprovados, sem nova fase). **Nada foi enviado ao GitHub: push só com "pode subir" do professor.**
Status: concluída (4 correções + revisão com 1 correção, D-037); pendências na seção 6

## 0. Estado verificado (revisão de 30/11/2026)

Conferido no código, no Git e no jogo aberto (não só neste documento):

- **Git:** branch `nikos-2-modular`; `origin/nikos-2-modular` está em `575dab9`; localmente, à frente dele, `131ade0` (vozes), `ae18d4a` (Cerâmico parcial, 112 testes na época) e os commits desta passagem. **Não existe migração da Ágora** (nenhum commit, módulo ou teste além das 4 barracas do mercado do capítulo 1).
- **Migrado e verificado:** oficina de cerâmica com a atividade do vaso (`ceramico.js`, `missao/oficina.js`); Dípilo como portão de pátio (`construirDipilo`); 4 casas do 0 A.D. na praça das Oficinas; muralha e portões da Planta C (`cidade.js`), agora com o Erídano passando sob arcos (D-037); Porta Sagrada (vão genérico da muralha com duas torres, atravessável). Não sobrou nada do jeito antigo: o modelo `gate` do 0 A.D. e as casas enterradas saíram; não há objetos duplicados.
- **Ainda não migrado do original (`index.html`):** cartões de lugar e "descobertas" (Dípilo, oficina: o protótipo só tem os nomes da Planta C); o jantar da família (`jantar`, depende da Pnyx); o mensageiro (hemeródromo) que corre pela estrada do Dípilo; a taverna "do bairro" (posição genérica no original, não necessariamente no Cerâmico); as casas 0 A.D. nos outros quarteirões; as muralhas com modelos 0 A.D. (o protótipo usa as caixas do map-lab).
- **Observações sem correção (fora do escopo ou sem efeito no jogo):** os nomes dos lugares aparecem através das paredes (comportamento geral de `rotulos.js`); a ponte da Panatenaica é estreita (passa, mas com pouca folga); entre a muralha, o muro oeste do pátio do Dípilo e o rio ficou um bolsão vazio sem acesso (não tem conteúdo).

## 1. Onde está

- Repositório `jogos-historia-zago`, branch **`nikos-2-modular`**, só commits locais (sem push).
- Protótipo: `jogos/nikos-2/jogo.html` + `js/`. Versão estável `jogos/nikos/` intocada (`git diff --stat e50a94a -- jogos/nikos` vazio).
- Teste: servidor na raiz (`python -m http.server 8765`), abrir `http://127.0.0.1:8765/jogos/nikos-2/jogo.html#teste` **numa página recém-carregada** e, no console, `const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo` → **128 de 128** em janela de 1366 × 768. Em janela pequena, o NIK-014 falha por poucos pixels (antigo, não é do Cerâmico).
- Cuidados com o teste: navegar para a mesma URL com `#teste` **não recarrega** a página (a atividade do vaso já feita quebra o roteiro); o navegador pode guardar os módulos `.js` antigos em cache: forçar com `fetch(arquivo, {cache: 'reload'})` antes de recarregar.

## 2. Commits desta passagem (em ordem)

| Commit | Assunto | Decisão |
|---|---|---|
| `21a0b0e` | Dípilo como portão de pátio; Planta C v1.3 | D-033 |
| `6e93ac9` | Colisão da oficina por objeto; telhado translúcido com Nikos embaixo | D-034 |
| `23a4183` | Casas do Cerâmico inteiras em lotes, porta para a praça | D-035 |
| `0d8a01a` | Custo da oficina por distância | D-036 |
| `c278fe3` | D-036: professor decidiu manter o mestre e o menino visíveis até 90 u | D-036 |
| `e502bca` | Este relatório de passagem | — |
| (revisão) | Erídano passa sob a muralha por um arco; testes da muralha | D-037 |

Base: `ae18d4a` (Fase 6.2, Cerâmico, feita por outra conversa e auditada aqui).

## 3. O que mudou, por assunto

**Planta C v1.3** (`data/planta-c-v1.3.json`; `js/config.js` aponta para ela; o `map-lab.html` continua na v1.2, intacta). Mudanças locais, registradas em `lab_revisions` (PC-1.3 e PC-1.3b):
- `gates.dipylon.width` 10 → 11 e campo novo `court` (medidas do pátio);
- `block_009` removido (ocupava o pátio);
- `roads.panatenaica` com dois pontos novos, (-149,9; -118,1) e (-136; -114,4): a ponte sobre o Erídano não mudou;
- `block_042` e `block_043` com recorte de dois lotes de 7 × 7 cada, de frente para a praça das Oficinas (z de -50 a -36).

**Dípilo** (`js/mundo/ceramico.js`, `construirDipilo`, export `DIPILO`): pátio de 11 × 9,5 recuado para dentro da muralha, muros laterais, muro do fundo com duas passagens de 3 u e pilar de 1,2, verga, duas torres internas, portas de duas folhas abertas para a cidade. Uma malha só (1 chamada de desenho), colisão em cada peça, na lista de oclusores da câmera. O modelo `gate` do 0 A.D. saiu (deixava Nikos entrar nas torres de pedra). As torres externas são as que `cidade.js` já põe no vão.

**Oficina, colisão** (`ceramico.js`): no lugar do bloco do telheiro inteiro, colisão em postes, torno, mestre, menino, ânfora, argila, prateleira, lenha (antes atravessável) e forno. Nikos anda sob o telheiro. O telhado virou malha à parte (`CERAMICO.telhado`) que fica translúcida (0,25) com Nikos embaixo.

**Casas** (`ceramico.js`, `FACHADAS`, exports `CASAS` e `LOTES`): quatro casas do `0ad/casas.glb` inteiras nos lotes, com 6,6 u no lado maior. O lado da porta de cada modelo foi conferido numa prancha (A e D: lado −x do modelo; B: −z; C: +z) e a casa é girada para a porta olhar para a praça. Colisão por casa e caixa invisível um pouco maior para a câmera. Perto (menos de 35 u do centro da praça) aparecem as casas (24 chamadas); longe, blocos simples do tamanho dos lotes (1 chamada), para não ficar buraco. Se o GLB falhar, ficam os blocos com colisão.

**Custo da oficina** (`motor/assets.js` e `ceramico.js`): `fundirMalhas` junta materiais de cor lisa numa malha com a cor por vértice (vasos 6 → 3 chamadas; dourado e fogo à parte; aparência igual em comparação lado a lado). A mais de 30 u somem vasos, torno e argila; a mais de 90 u some a oficina inteira. Os corpos animados do mestre e do menino passam a ser cortados fora da tela (esfera de corte 1,6 vez maior, marcada em `geometry.userData.esferaFolgada`; os outros corpos animados do jogo não mudaram).

**Testes** (`tests/fumaca.js`): de 112 para 125. Saíram os testes que só olhavam pontos livres ou posições de instâncias; entraram testes de: toda pedra do Dípilo bloqueia (grade de 0,5 u), passagens e pátio livres, distância ao rio, nenhum quarteirão sobre o pátio, caminhada pelas duas portas; cada objeto da oficina bloqueia, áreas abertas livres, caminhada sob o telheiro, telhado translúcido; casas fora dos quarteirões, porta para a praça, colisão inteira, troca perto/longe, caminhada pela frente das casas; vasos em 3 malhas; oficina por distância; corpos cortados fora da tela. `tests/custo.js`: a pose do Dípilo foi para dentro do pátio (não se compara com a pose antiga).

**Revisão (D-037, `js/mundo/cidade.js`):** onde o Erídano cruza a muralha (a oeste, junto da quina (-190; -115); e a leste da cidade), a água entrava na pedra maciça. Agora há um vão com verga por cima da água; só visual, a colisão da muralha continua inteira. Dúvida histórica anotada: pela fonte secundária, o rio passava pela própria Porta Sagrada; o traçado da Planta C não foi mudado.

## 4. Números (1366 × 768, painel do Claude; tempos sem conclusão, FPS real não medido)

- **Revisão:** `tests/fumaca.js` **128 de 128** (+3 da muralha). Automação: muralha sem furos (5.065 pontos), sem travessia fora dos portões; percursos com câmera vigiada, inclusive por eventos de teclado W/A/D (19.413 quadros somados, 0 travamentos, câmera 0/0). Inspeção visual: capturas da Porta Sagrada, das quinas, do pátio e dos dois cruzamentos do rio, antes e depois. Custo igual ao da D-036.

- `tests/fumaca.js` (antes da revisão): 125 de 125; zero erros de JavaScript; câmera 4.241 quadros, 0 dentro de parede, 0 abaixo do chão.
- Custo da oficina (mesma cena com e sem ela): rua da casa de Nikos 20 → 12; fora da tela 4 → 0; praça 20 → 17; Acrópole → 0.
- `tests/custo.js` final: casa/tear 95; casa/cozinha 111; acrópole 76; hermas 67; praça das Oficinas 192; pátio do Dípilo 190; ruas das casas 181 chamadas.
- A meta da auditoria para a oficina vista da casa (no máximo +5) **não foi atingida** (+12: são as duas pessoas). O professor decidiu manter assim (D-036).

## 5. História do Dípilo (para textos futuros)

- **Evidência:** portão de pátio já na fase de Temístocles (478 a.C.), quatro torres escavadas; muro externo de proteção diante da torre oeste na 2ª metade do séc. V; reconstrução toda em pedra 307–304 a.C. (Theocharaki 2011, *Hesperia* 80: https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf). Banho diante do Dípilo no fim do séc. V (Stroszeck, DAI eForschungsberichte 2014: https://publications.dainst.org/journals/efb/article/view/1749).
- **Fonte secundária, a conferir** (https://en.wikipedia.org/wiki/Dipylon, citando Knigge 1988): pátio recuado para dentro, portas no lado da cidade, lado a lado; c. 1.800 m²; pátio de cerca de 22 × 41 m; nome "Dípilo" só no séc. III a.C., antes "Portas Triásias".
- **Hipótese no jogo:** pilar entre as passagens em 415 a.C.; torres internas ao lado das portas; medidas comprimidas (adaptação de escala).
- **O original (`index.html`) está errado para 415 a.C.:** dois portões um atrás do outro com o pátio para fora é a forma do fim do período helenístico; o texto do lugar repete isso.

## 6. Pendências e próximos passos (nenhum começado)

Nenhuma pendência técnica comprovada impede avançar. Impedem dar o Cerâmico por fechado: a decisão do item 1, o teste humano do item 2 (sobretudo FPS em notebook da escola) e o "pode subir" do professor.


1. **Decisão do professor:** nome e texto do lugar do Dípilo (Portas Triásias × Dípilo; o texto do original descreve a forma tardia).
2. **Teste humano:** FPS real em notebook da escola; andar sob o telheiro, pelo pátio e pela Porta Sagrada com o teclado físico (a automação usou eventos gerados); sensação do minijogo do torno.
   Também: decidir se o Erídano deve passar pela Porta Sagrada (hoje cruza 12 u ao sul dela, pela Planta C).
3. **Conteúdo da oficina** (achados da auditoria, não corrigidos): o mestre "põe na prateleira", mas o vaso aparece no torno e o aviso diz "secando no torno"; "Agora Nikos tem mais dinheiro" afirma um dinheiro que o jogo não guarda (pagamento só narrado); os modelos usados para hídria (`Amphora_Lidded`) e kílix (`Bowl_1`) não têm essas formas; prateleiras sem pés, mestre e menino sentados no ar, vaso feito não gira com o torno.
4. **Teste:** o roteiro ainda quebra se rodar duas vezes na mesma página (atividade do vaso já feita); dar um jeito de rearmar ou pular.
5. **Risco latente:** `corrigirMateriais` (`assets.js`) muda materiais do GLB guardado em cache; se outro módulo usar `colocarGLB` no `classical-pottery-set.glb`, a cor vai depender da ordem de carga (hoje ninguém mais usa).
6. **Escopo pendente:** casas e oficinas nos outros quarteirões do Cerâmico; muro externo de proteção e fosso do Dípilo; jantar da família; a Ágora (Fase 6.1) continua sem migração.

## 7. Documentos atualizados

`docs/DECISOES.md` (D-033 a D-037), `docs/CHANGELOG.md`, `docs/TESTES.md`, `docs/ARQUITETURA.md`, `docs/ASSETS.md`, `docs/ROADMAP.md`, `docs/HANDOFF-FASE-05.md`, `CLAUDE.md` e `AGENTS.md` desta pasta (contagem de testes e Planta C v1.3).
