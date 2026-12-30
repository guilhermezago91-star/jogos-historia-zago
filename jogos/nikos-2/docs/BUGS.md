# Nikos 2.0 — registro de problemas

Nesta fase (Fase 2) **nenhum problema foi corrigido**, de propósito. Números de linha referem-se ao `index.html` do commit `e50a94a` em `jogos/nikos/` (na cópia `jogos/nikos-2/` as linhas depois da 313 ficam deslocadas em +2).

Situação possível: **Aberto** (confirmado no código, sem reprodução em partida) · **Reproduzido** (visto em execução) · **Refutado** (a leitura do código mostrou que a hipótese não procede).

## Problemas da auditoria da Fase 1

| ID | Prioridade | Situação | Verificação na Fase 2 |
|---|---|---|---|
| NIK-001 | Crítica | Aberto | Linha 3119: a condição que dispara `startAssembly()` perto da Pnyx testa `S.assembly`, `S.inAssembly` e `GUIDE_MODE&&GUIDE.active`, mas não `MIS.on`. A linha 3120 (encerramento "casa de Nikos") tem a mesma lacuna. Interferência durante o Modo Missão **não foi reproduzida** (exigiria jogar a missão até a Pnyx). |
| NIK-002 | Crítica | Aberto | `MSAVE` (linhas 5443–5451) grava `{v:1, s, got, right, total, …}`. Coleta parcial dentro de uma etapa, estado interno dos minijogos e identificadores das perguntas já respondidas não aparecem na gravação. Não testado recarregando a página no meio de uma etapa. |
| NIK-003 | Alta | **Refutado como "arquivo ausente"** | `modelos/prensa_azeite.glb` e `modelos/anfora_decorada.glb` (linha 1058) **não existem como arquivos**, mas estão **embutidos em base64** em `window.ATENAS_ASSETS` (linhas 315–872), e `assetURL()` devolve o dado embutido antes de tentar a rede. O mesmo vale para `sons/agora.ogg`, `sons/casa.ogg`, `sons/pnyx.ogg`, `texturas/calcada.png` e `texturas/tecido.png`. Não há requisição que falhe. O que sobra do item é de higiene: cerca de 300 KB de base64 dentro do HTML (linhas 314–872, ~36% dos 822 KB do arquivo) e um caminho que parece quebrado a quem lê só a árvore de arquivos. |
| NIK-004 | Alta | Aberto | Linha 3102: `P.locked` é liberado sozinho depois de 1,2 s se `#dlg` está oculto e não há assembleia. Isso é uma rede de segurança que também pode destravar o jogador no meio de uma atividade que ainda deveria prendê-lo. Não reproduzido. |
| NIK-005 | Alta | Aberto | Linhas 3136–3146: cada NPC (`walkers`) anda em linha reta até `tx,tz`, sem consultar `colliders`. O jogador passa por `collide()`. Confirmado no código; efeito visível (NPC atravessando parede) não foi procurado em partida. |
| NIK-006 | Alta | Aberto | Linhas 3406–3414: as barracas ocultam os produtos procedurais (`goods.forEach(m=>m.visible=false)`) **antes** de `softPut()` confirmar que o GLB substituto carregou. `softPut` só emite `console.warn`. Se um GLB falhar, a barraca fica sem mercadoria. Nos testes desta fase todos os GLBs carregaram (HTTP 200), então o caminho de falha não foi exercitado. |
| NIK-007 | Alta | Aberto | Linha 3386: `glb(path)` guarda a Promise em `GLB[path]` e nunca a remove quando é rejeitada. Uma falha de rede passageira vira falha permanente até recarregar a página. Confirmado no código. |

## Achados novos da Fase 2

| ID | Prioridade | Situação | Descrição |
|---|---|---|---|
| NIK-008 | Média | Aberto | A medição de FPS no navegador embutido do Claude não é confiável quando o painel está oculto (o navegador reduz o `requestAnimationFrame` para ~1 quadro/s). Os números de FPS reais precisam ser coletados numa aba visível, em equipamento escolar. Ver [TESTES.md](TESTES.md). |
| NIK-009 | Baixa | Aberto | De 1,2 a 1,9 milhão de triângulos e de 206 a 3.414 chamadas de desenho por quadro nas 28 regiões medidas; render de 26 a 62 ms por quadro na UHD 620 (ver TESTES.md; metas da auditoria: 33,3 ms). É o principal candidato a gargalo em notebook escolar. |
| NIK-010 | Baixa | Aberto | Aviso `THREE.GLTFLoader: Custom UV sets in "KHR_texture_transform" extension not yet supported` no console. Vem de um GLB (provavelmente de pacote de terceiros). Não impede a execução. **Fase 3:** sai de `comida/cheese.glb` e `comida/onion.glb` (Kenney), um aviso por arquivo; `lowpoly/pithos_jar.glb` não avisa. |
| NIK-011 | Baixa | Aberto | `jogos/Atenas_Nikos_Guiado_3D.html` redireciona para `nikos/`; não existe equivalente para `nikos-2/` (e não deve existir nesta fase). |
| NIK-012 | Informativa | Aberto | A página depende de CDNs externas (cdnjs/jsdelivr para Three.js r128, GLTFLoader e SkeletonUtils; Google Fonts). Sem internet o jogo não inicia. Mantido igual ao original por exigência da fase. |

## Fora de escopo nesta fase

Corrigir qualquer item acima, modularizar, atualizar o Three.js e mexer na câmera ficam para a Fase 3 em diante (veja [ROADMAP.md](ROADMAP.md)).

## Fase 3 (protótipo modular)

Nenhum NIK-001 a NIK-012 foi corrigido no `index.html`. No protótipo, alguns não se aplicam porque o código foi reescrito em módulos:

| Item | No protótipo `jogo.html` |
|---|---|
| NIK-002 | o salvamento novo guarda os objetos já recolhidos (`itens`); o placar conta só a 1ª tentativa de cada pergunta (testado). O estado interno de minijogo não é salvo: ao recarregar no meio do fogo, a etapa recomeça. |
| NIK-004 | não há destravamento automático; só `soltar()` libera Nikos. |
| NIK-007 | `carregarGLB` apaga do cache a promessa que falhou. |
| NIK-008 | continua: com a aba oculta, medir com `__nikos2.simular` e `gl.finish`. |
| NIK-010 | continua (queijo e cebola da Kenney). |

| ID | Prioridade | Situação | Descrição |
|---|---|---|---|
| NIK-013 | Baixa | Aberto | Na Casa de Nikos, andar em linha reta contra a bacia redonda do pátio prende Nikos de frente (o desvio de quina da D-017 não contorna objetos redondos grandes). O jogador contorna virando; visto só no roteiro de teste automático. |
| NIK-014 | Baixa | Aberto | Na cozinha (corredor de 4 u), o quadro de diálogo cobre Nikos; o fogareiro e a cozinha ficam visíveis. |

## Fase 5 (capítulo 1 no protótipo)

| ID | Prioridade | Situação | Descrição |
|---|---|---|---|
| NIK-015 | Média | **Corrigido** (Fase 5) | No protótipo, Enter numa pergunta escolhia a 1ª alternativa (o foco ia para ela) e contava no placar. Agora Enter só aperta o botão principal. |
| NIK-016 | Baixa | Aberto | Dentro do Partenon, o quadro de texto cobre a metade de baixo da tela; nas perguntas do escudo e da serpente, parte do que se procura pode ficar atrás do quadro em telas baixas. Os enquadramentos são os do original, que tem o mesmo limite. |
| NIK-017 | Baixa | Aberto | Ir a pé da casa ao olival é longo (uns 380 u, ~35 s correndo). "Mostrar o caminho" (C) resolve, como no original; falta decidir com o professor se fica assim. |

## Rodada de correções após a avaliação do capítulo 1 (30/11/2026)

O professor avaliou o capítulo 1 e aprovou a continuidade. Correções no protótipo (`jogo.html`); decisão D-029.

| ID | Situação | O que foi feito |
|---|---|---|
| NIK-013 | **Corrigido** | `tryMove` (`mundo/colisao.js`): de frente contra um obstáculo **redondo** (bacia, jarro, pessoa), Nikos desliza pela tangente. Parede reta continua parando. Teste de regressão nas 4 direções. Antes da correção, Nikos ficava parado a 1,56 u do centro da bacia nas 4 direções (reproduzido). |
| NIK-014 | **Corrigido** | Com o quadro de texto aberto, a imagem sobe pela metade da altura do quadro (`ajustarVista`): Nikos fica na parte livre da tela. A ajuda do rodapé também some enquanto o quadro está aberto. |
| NIK-016 | **Corrigido** | Mesma regra: em 1366 × 768, a Nike, o escudo e a serpente ficam acima do quadro (conferido nas três perguntas, em tela). |
| NIK-017 | **Avaliado; orientação melhorada** | Distância medida por caminho real (grade de 1 m sobre `canStand`): **Partenon → olival = 442 m** (≈ 40 s correndo, ≈ 74 s andando); casa → olival = 116 m; casa → sacerdotisa = 276 m; olival → hermas = 239 m. O trecho longo é a saída do Partenon, não a casa (o "380 u" da D-028 era uma estimativa). Planta C e lugares intocados. A tecla C (e o botão "Mostrar o caminho") já existiam e bastam para pular o trecho; o painel agora mostra **"Destino a cerca de N metros"** e, acima de 100 m, lembra: "Longe? Aperte C". |

## Revisão do Teatro de Dioniso (04/12/2026)

| ID | Prioridade | Situação | Descrição |
|---|---|---|---|
| NIK-018 | Média | **Corrigido** (D-065) | De costas para o templo antigo de Dioniso ou para o Odeão, a câmera entrava na parede e a tela ficava bege (só os telhados barravam a câmera desde a D-060, etapa 4). Reproduzido no painel do navegador em (85; 134), olhando para o norte, e pelo teste novo (3 de 4 posições). |
| NIK-019 | Baixa | **Corrigido** (D-068) | Duas pessoas da plateia do teatro afundavam no morro (o lugar era escolhido pelo chão de andar, e a malha desenhada fica mais alta na escarpa). Reproduzido pelo teste novo e pelas capturas. |
| NIK-020 | Média | **Corrigido** (D-155) | Ao lado da Prisão, de costas para ela, a câmera parava logo acima do telhado: uma superfície laranja lisa cobria metade da tela e Nikos virava silhueta. Acontecia só andando com o teclado (por exemplo, em −68; 19, olhando para o leste). A Prisão não estava entre as peças que barram a câmera. Medido antes: 528 de 4.152 posições e direções em volta dela; depois: 0. |
| NIK-021 | Alta | **Corrigido; falta o teste geral** | Relato do professor (29/12/2026): "o jogador travou aqui" (só o Nikos), no Hefesteion. Foto: `docs/img/bugs/NIK-021-hefesteion.webp`. Causa: a parede da base só barra quem está embaixo; quem descia pela borda caía encostado nela e não saía para lado nenhum, em toda a volta do templo (523 de 1.600 descidas simuladas). Correção em `mundo/colisao.js` (`desprender`): quem já está encostado numa parede com faixa de altura pode se afastar dela, nunca chegar mais perto. Depois: 0 de 1.600 presos; 0 de 234 tentativas de subir de fora pela parede. |

## Quarteirões-piloto residenciais (D-074, 06/12/2026) — pendências, não bugs corrigidos

| ID | Situação | Descrição |
|---|---|---|
| RES-01 | Corrigida (D-075) | As 16 casas dos pilotos (14 + 2 do 019) são percorríveis: todos os cômodos, escadas e sobrados (`tests/residencial-interiores.js` 52/52). |
| RES-02 | Corrigida (D-075) | Portas de 1,35 u no próprio modelo; a colisão não alarga mais nada. |
| RES-03 | Aberta | No 067, as casas da fileira de trás se sobrepõem à da frente em 0,09–0,19 u (dentro da tolerância de 0,45 u). |
| RES-04 | Corrigida (D-075) | Sem janela em parede de divisa, no térreo e no sobrado. |
| RES-05 | Corrigida (D-075) | Materiais corrigidos no jogo; a fundação da casa rica do 065 não fica mais preta. Brilho final depende de avaliação visual do professor. |
| RES-06 | Corrigida (D-075) | Dentro das casas a câmera fica a ~35° (não mais de cima). |
| RES-07 | Corrigida (D-075) | Os dois lotes das casas antigas do 019 recebem H01_B e H01_C da biblioteca (mesmo lote, sem missão). |
| RES-08 | Aberta | Custo de desenho sem otimização (+60 a +210 chamadas por vista; ~+65 mil triângulos); FPS real não medido. |
| RES-09 | Corrigida (D-075) | Os muros dos miolos agora aparecem (adobe sobre base de pedra) e não ficam na frente dos lotes. Política de portões segue para avaliação. |
