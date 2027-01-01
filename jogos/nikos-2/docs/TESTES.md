# Nikos 2.0 — testes de referência (Fase 2)

Data: 29/11/2026. Versão testada: `jogos/nikos-2/` no commit da branch `nikos-2-development` (base `e50a94a`), servida por `python -m http.server` em `http://127.0.0.1:8765/`.

## Ambiente e limites (leia primeiro)

- Navegador: o painel de navegador do aplicativo Claude (Chromium 156), janela 1024×768, devicePixelRatio 1, GPU **Intel UHD Graphics 620** (ANGLE/Direct3D11), 8 núcleos, 16 GB. É uma GPU integrada parecida com a de notebooks escolares, mas **não é um notebook escolar real**.
- **Quase todo o tempo o painel ficou oculto**, e o navegador então reduz o `requestAnimationFrame` a ~0–1 quadro/s. **Por isso os números de FPS e de tempo de quadro medidos por `requestAnimationFrame` são inválidos e não são reportados** (as tentativas deram ~1 FPS). Só houve **uma janela curta com o painel visível**, que rendeu uma amostra válida (abaixo).
- Os testes foram feitos **por script no console** usando o gancho `#teste` (`window.__nikos`), sem teclado, mouse ou toque reais.
- Servidor local: tempos de carregamento não representam a internet real nem o GitHub Pages.
- Nada foi comparado lado a lado com a versão estável em execução; a equivalência vem de o `index.html` ser idêntico, exceto pelas linhas listadas em [CHANGELOG.md](CHANGELOG.md).

## Resultados

Legenda: ✅ passou · ⚠️ parcial · ❌ falhou · ⛔ não testado.

| Área | Resultado | Evidência / observação |
|---|---|---|
| Inicialização | ✅ | Página abre, `window.__nikos` existe, `THREE.REVISION` = 128, título "Atenas, 415 a.C. — Nikos 2.0 (experimental)". Carga do DOM em ~1,9 s (local). |
| Erros de JavaScript | ✅ | Zero `error`/`unhandledrejection` capturados em: início, 28 atalhos de região, Modo Missão (etapas 0–12), roteiro guiado. Observação: o coletor foi instalado após o carregamento inicial; o console do navegador mostrou só o aviso abaixo. |
| Avisos de console | ⚠️ | 1 aviso: `THREE.GLTFLoader: Custom UV sets in "KHR_texture_transform" extension not yet supported` (NIK-010). |
| Carregamento dos GLB | ✅ | 61 recursos na primeira carga, 44 GLBs (45,9 MB), **0 respostas ≥ 400**, **0 requisições a `jogos/nikos-2/modelos/`** (tudo vem de `../nikos/modelos/`). 4 dos 48 GLBs não são pedidos na carga inicial (não testado se algum é pedido depois). Imagens dos mapas: `mapa-grecia.svg` carregou de `../nikos/imagens/`; `mapa-sicilia.jpg` **não foi aberto** (⛔). |
| Movimentação | ⚠️ | Só por teletransporte (`P.x/P.z` e `jumpTo`). Teclado (WASD, setas, Shift, E), mouse, toque e joystick: ⛔. |
| Câmera | ⛔ | Não avaliada visualmente nem nos modos especiais (diálogo, Partenon, teatro, assembleia). O painel oculto impede captura de tela confiável. |
| Colisões | ⛔ | Apenas o `collide()` que `jumpTo` já aplica; nenhum teste de atravessar parede, porta ou NPC. |
| Interações | ⚠️ | Diálogo do avô, coleta, quiz, compras e atividades do roteiro guiado responderam (ver abaixo). Painéis do Caderno, Lugares, Mapa da Grécia: ⛔. |
| Exploração livre | ⚠️ | Início e 28 atalhos de região sem erro. Atividades da exploração livre (assembleia, julgamento, teatro, cerâmica, remo, Olímpia, etc.): ⛔. |
| Roteiro guiado (`?modo=guiado`) | ⚠️ | Abriu, percorreu 3 descobertas (ânfora, moeda, planta da casa), 3 perguntas e a muralha, sem erro. Percurso completo: ⛔. |
| Modo Missão — mecânica | ✅ | Etapas 0 a 12 percorridas até "De volta para casa". Os 3 deuses entraram no livro (`got: hestia, atena, hermes`, "Descoberta 3 de 15"). |
| Héstia | ✅ | Recolher 3 objetos, minijogo do fogo e perguntas concluídos. |
| Atena | ✅ | Etapas 3–5 concluídas. |
| Hermes | ✅ | Recados, pagamento, compras e perguntas concluídos. Na compra, "Pagar" sem itens deu a mensagem "Ainda não. Falta alguma coisa da lista do avô."; com Azeitonas + Figos, seguiu para o troco. |
| Etapa final / resultado do capítulo | ⛔ | Chegou à etapa 12, mas a tela de resultado e a recompensa final não foram vistas. |
| Minijogos | ⚠️ | Fogo (Héstia), compras/troco (Hermes) e perguntas: ✅ pelo script. Remo, cerâmica, assembleia, julgamento, Olimpíadas: ⛔. |
| Salvamento da missão | ✅ | Chave `atenas-nikos2-missao-v1` gravada a cada etapa. Recarregar a página e usar "⟳ Continuar a missão" restaurou `s`, `got`, `right`, `total` e a posição. **Não** testado recarregar no meio de uma coleta ou de um minijogo (NIK-002). |
| Salvamento da exploração | ⚠️ | `atenas-nikos2-progresso-v1` foi criada sozinha e o botão "Continuar de onde parei" apareceu. Conteúdo não inspecionado. |
| Isolamento | ✅ | Ver seção própria. |
| Interface | ⚠️ | Textos de abertura e diálogos lidos pelo DOM. Layout em celular (retrato/paisagem), tablet e contraste: ⛔. |
| Acessibilidade | ⛔ | Foco por teclado, leitores de tela e botão de voz não avaliados. |
| Desempenho | ⚠️ | Ver seção própria. |

### Observação a investigar (possível NIK-002)

Depois de retomar a missão na etapa 11 e responder às perguntas de Hermes com tentativas erradas, `MIS.total` passou de 9 para 13 enquanto `MIS.right` ficou em 1. Isso sugere que `total` conta tentativas (ou perguntas repetidas após a retomada), não perguntas distintas. Não foi investigado a fundo; fica para a Fase 3 junto com NIK-002.

## Isolamento (resultado)

Antes da missão foram gravados valores-sentinela nas quatro chaves da versão estável e a versão 2.0 foi jogada (início, missão completa até a etapa 12, recarga, retomada):

| Chave da versão estável | Valor depois do teste |
|---|---|
| `atenas-nikos-progresso-v1` | `SENTINELA-ESTAVEL-1` (intacto) |
| `atenas-nikos-missao-v1` | `SENTINELA-ESTAVEL-2` (intacto) |
| `atenas-qualidade` | `SENTINELA-3` (intacto) |
| `nikosVoz` | `SENTINELA-4` (intacto) |

A versão 2.0 criou apenas `atenas-nikos2-progresso-v1` e `atenas-nikos2-missao-v1` (as chaves `atenas-nikos2-qualidade` e `nikos2Voz` só são gravadas quando o jogador muda a qualidade gráfica ou liga a voz, o que não foi feito). Os sentinelas foram gravados no armazenamento local de `127.0.0.1:8765` e **não** afetam o site publicado; ficam apenas neste navegador de teste.

Caminhos: nenhuma requisição foi feita a `jogos/nikos-2/modelos/`, e o `git diff --stat e50a94a -- jogos/nikos` fica vazio (ver "Preservação" na entrega). Bibliotecas: Three.js r128, GLTFLoader e SkeletonUtils vêm de CDN e são compartilhadas por URL com a versão estável (não há cópia local).

## Desempenho

### Carregamento (local, uma carga a frio)

| Indicador | Valor |
|---|---|
| HTML | 816.660 bytes |
| DOMContentLoaded / load | 1.864 ms / 1.974 ms |
| GLBs na carga inicial | 44 arquivos, 45.878.800 bytes (≈ 45,9 MB) |
| Primeiro GLB pedido → último GLB recebido | 911 ms → 3.282 ms (servidor local) |
| Meta da auditoria (transferência inicial) | até 10 MB → **não atingida** (≈ 4,6× acima) |

### FPS real (única amostra válida)

Com o painel visível por alguns segundos, na ágora (posição x≈17, z≈2), em Modo Missão, 35 quadros em 3 s ≈ **11,7 FPS** (≈ 85 ms por quadro, incluindo a lógica do jogo). É uma única amostra, em condições não controladas. **Não há FPS confiável por região.**

### Custo de renderização por região (indicativo)

Medido chamando `renderer.render()` 15 vezes seguidas com `gl.finish()` e tomando a mediana, em 1024×768, qualidade "auto". **Não inclui a lógica do jogo (`step()`)**. Feito com o painel oculto, então trate como ordem de grandeza. Orçamento a 30 FPS = 33,3 ms.

| Região (atalho) | Render (ms, mediana) | Chamadas de desenho | Triângulos |
|---|---:|---:|---:|
| Mercado | 45,6 | 825 | 1.521.931 |
| Cambista | 49,1 | 934 | 1.538.954 |
| Casa ateniense | 53,2 | 900 | 1.815.016 |
| Fonte das mulheres | 60,3 | 692 | 1.800.685 |
| Sócrates | 56,9 | 1.621 | 1.920.100 |
| Quadro de avisos | 51,3 | 1.225 | 1.857.106 |
| Bulé | 58,0 | 952 | 1.834.539 |
| Prédio redondo (prítanes) | 57,3 | 934 | 1.829.081 |
| Tribunal (Heliaia) | 49,0 | 845 | 1.799.851 |
| Dentro do tribunal | 43,4 | 790 | 1.797.365 |
| Altar de Zeus | 61,8 | 1.000 | 1.814.527 |
| Acrópole: estátua de Atena | 45,4 | 829 | 1.784.010 |
| Casa de Nikos (Cerâmico) | 52,1 | 641 | 1.791.215 |
| Teatro de Dioniso | 51,0 | 1.577 | 1.531.479 |
| Casa da Moeda | 39,7 | 397 | 1.419.512 |
| Prisão | 41,7 | 354 | 1.419.228 |
| Porto do Pireu | 36,4 | 603 | 1.330.966 |
| Palestra (Academia) | 60,3 | 3.262 | 1.436.477 |
| Oficina de cerâmica | 25,6 | 206 | 1.220.049 |
| Templo de Atena Nice | 36,0 | 857 | 1.247.106 |
| Portão do Dípilo | 33,1 | 213 | 1.225.384 |
| Oficina do armeiro | 37,2 | 670 | 1.338.789 |
| Portal para Olímpia | 50,9 | 821 | 1.432.797 |
| Olival (fora dos muros) | 29,4 | 786 | 1.450.724 |
| Campo de cereais | 27,8 | 328 | 1.379.607 |
| Vinha | 61,3 | 3.414 | 1.527.958 |
| Porta do Partenon | 47,2 | 1.890 | 1.510.488 |
| Taverna do bairro | 38,0 | 821 | 1.417.062 |

Resumo: render de **25,6 a 61,8 ms** (só 4 de 28 regiões abaixo de 33,3 ms), **206 a 3.414** chamadas de desenho, **1,22 a 1,92 milhão** de triângulos por quadro. Palestra e Vinha têm muitas chamadas (3.262 e 3.414). Com 1,2–1,9 milhão de triângulos em toda parte, a geometria (e não só os objetos novos) parece ser o gargalo. Isso é uma hipótese a confirmar com medição em equipamento real (NIK-009).

Memória da GPU (`renderer.info.memory`, após visitar as regiões): ≈ 2.515 geometrias e ≈ 600 texturas. Memória do navegador (heap): não medida.

## Testes pendentes

1. FPS, tempo de quadro e jank por região **com a aba visível**, em notebook escolar real e em celular (Android/iOS), nos modos de qualidade da tela inicial.
2. Teclado, mouse e toque reais; joystick; liberação de teclas ao perder o foco; tecla E; painéis abertos bloqueando movimento.
3. Câmera em todos os modos especiais e regressão de "giros involuntários".
4. Colisões (paredes, portas, NPCs, limites do mundo, subida da Acrópole, entrada/saída da casa e do Partenon).
5. Todas as atividades da exploração livre, Olímpia, teatro, assembleia, julgamento, remo, cerâmica, ginásio.
6. Roteiro guiado completo; tela de resultado do Modo Missão e recompensa única; recarga no meio de coleta/minijogo (NIK-002); interferência da assembleia na missão (NIK-001).
7. Falha de rede em GLBs (NIK-006, NIK-007) e sem internet (CDNs).
8. Interface em celular (retrato/paisagem), contraste, foco por teclado, voz.
9. Comparação visual lado a lado entre `nikos/` e `nikos-2/` (capturas nas mesmas posições).
10. Teste no GitHub Pages real, depois da publicação autorizada.


---

# Mapa-base 3D (`map-lab.html`) — testes de 30/11/2026

Servidor: `python -m http.server 8765` na raiz do repositório; página `http://127.0.0.1:8765/jogos/nikos-2/map-lab.html`. Navegador: painel do app Claude (Chromium 156), GPU Intel UHD 620. Testes de geometria e rotas rodam no código da própria página (`window.__lab`), com o mesmo controle de colisão do jogador.

## Resultados
- Console: sem erros nem avisos; sem asset ausente (nenhum arquivo externo além do JSON e do Three.js).
- **Conectividade** (busca na grade de 1 unidade a partir da Casa): os 9 marcadores (Casa, Ágora, Propileus, Erecteion/oliveira, Pnyx, Teatro, Academia, Liceu, olivais) são alcançáveis; todas as 24 ruas são caminháveis de ponta a ponta, exceto o último trecho de `longas` (9 de 142 amostras), que termina na barreira da saída sudoeste, de propósito. Nenhuma estrutura ficou sem acesso externo.
- **Muralha**: 1 197 amostras ao longo do muro (fora dos vãos); 0 vazamentos. Dípilo, Porta Sagrada, Acesso norte e Acesso leste atravessáveis; saída sudoeste bloqueada.
- **Rio e pontes**: 81 amostras de travessia fora das pontes, 0 vazamentos; as 4 pontes atravessáveis.
- **Rampa** (medida no relevo real ao longo do eixo): 23,3° / 23,7° / 21,8°, dentro do alvo de 25°. Escarpas da Acrópole e Licabeto inacessíveis (bloqueio por inclinação > 38° e zona do Licabeto).
- **Tempos de caminhada** (simulação com o controle do jogo, 6 u/s; correndo, 11 u/s): Casa→Ágora 16,8 s (101 u; correndo 9,1 s) · Ágora→Propileus 23,7 s (142 u) · Ágora→Pnyx 23,0 s (138 u) · Dípilo→Academia 18,5 s (111 u) · Ágora→olival 36,1 s (216 u) · Ágora→Liceu 49,8 s (299 u) · Ágora→Teatro 39,5 s (237 u) · Propileus→Erecteion 6,2 s (38 u). Velocidade é escolha do laboratório; os tempos devem ser sentidos pelo professor.
- **Correções feitas pelos testes**: LAB-001 e LAB-002 (ver D-012); Propileus com passagem de 6 unidades (a de 4,4 raspava no caminho).

## Desempenho (limites)
- Contagem lida em `renderer.info`: ~82 chamadas de desenho e ~165 mil triângulos na vista aérea total; ~23 chamadas e ~164 mil triângulos a pé (a contagem de triângulos inclui o terreno inteiro, sem LOD). Dentro das metas iniciais (≤300 chamadas; ≤600 mil triângulos).
- **FPS não foi medido de forma válida**: o painel do navegador ficou oculto durante o teste (a animação não roda). Valores como 10 FPS vistos antes não valem. `__lab.perf(ms)` mede em janela visível; o HUD da página mostra FPS, ms, chamadas e triângulos. Meta de 30 FPS em notebook escolar: **não verificada**.

## Pendências
Câmera em 3ª pessoa não colide com prédios (use `V` para 1ª pessoa); distribuição de árvores e quarteirões é decorativa; viagem rápida adiada; remapeamento do conteúdo (seção 4 da planta) não iniciado.


## Câmera de 3ª pessoa — testes de 30/11/2026 (`map-lab.html`)
Problema relatado: perto da Casa de Nikos (x≈-129, z≈-108) a câmera entrava nas construções e cobria a tela.
- **Antes (câmera antiga, distância 9, inclinação padrão)**: em 268 posições caminháveis × 8 direções, a linha de visão até a câmera era cortada por obstáculo em 177 de 2 144 casos (8%), 67 deles graves (obstáculo a menos de 3 unidades). Na cidade densa (879 posições × 5 direções): 868 de 4 395 (20%), 321 graves.
- **Depois**: os mesmos testes dão **0 casos obstruídos**. A câmera se ajustou automaticamente em 6% (amostra geral) e 14% (cidade densa) dos casos; distância menor que 2,6 em 20 de 4 395 (0,5%), mínimo 1,6 — Nikos nunca some (nenhum caso abaixo de 0,6, o limite em que ele esvanece).
- **Pontos de risco** (12 direções cada): passagem dos Propileus, rampa, pontes, Dípilo, acessos norte e leste, teatro, Pnyx, olival, Academia — 0 obstruídos.
- **Suavidade** (caminhada Casa→Ágora, 1 045 quadros a 60 q/s, câmera girando com Nikos): deslocamento da câmera por quadro 0,10 mediano, 0,21 máximo (Nikos anda 0,10 por quadro); sem saltos.
- **Transição 1ª↔3ª**: distância 7,8 → 0 em ~0,7 s e 0,5 → 9 em ~2 s, contínua.
- **Limites**: medido por cálculo, não por sensação de jogo nem em FPS (painel do navegador oculto); em vielas muito estreitas a câmera chega a ~1,6 unidade e Nikos ocupa boa parte da tela. Árvores não bloqueiam a câmera. As coordenadas exatas do relato (-129,3; -108,1) caem na faixa do rio junto à ponte da Panatenaica e não são caminháveis aqui; a região foi testada ao redor.


## Regressão após as correções da auditoria — 30/11/2026 (`map-lab.html`)
Mesmos testes das seções anteriores, refeitos depois das alterações (D-015). Sem FPS válido (painel oculto); tudo por cálculo ou por quadros simulados por temporizador.

**Percursos e geometria (sem mudança)**
- Os 9 marcadores continuam alcançáveis a partir da Casa; 24 ruas caminháveis, salvo o fim de `longas` (barreira intencional) e **1 célula isolada** (de 111) em `sagrada`, na curva da ponte, ao lado do fim de um parapeito. O trajeto real pela ponte funciona (ver abaixo).
- Muralha: 0 vazamentos em 1 197 amostras; Dípilo, Porta Sagrada, Acessos norte e leste atravessáveis; saída sudoeste bloqueada. Rio: 0 vazamentos em 81 amostras.
- Tempos de caminhada idênticos aos anteriores: Casa→Ágora 16,8 s, Ágora→Propileus 23,7 s, →Pnyx 23,0 s, Dípilo→Academia 18,5 s, →olival 36,1 s, →Liceu 49,8 s, →Teatro 39,5 s.

**Pontes e parapeitos**
- Cada ponte tem 2 colisores de parapeito. Seguindo o eixo da via com o controle real, as 4 pontes são atravessadas nos dois sentidos (53,8 / 36,2 / 18,2 / 30,8 s a 6 u/s) sem travar. Tentar sair pelo lado do tabuleiro é bloqueado nas 4 (antes só o rio bloqueava depois do parapeito visual).

**Câmera (3ª pessoa, distância 9)**
| Varredura | Posições × direções | Obstruídas | Ajustadas | Com giro automático | Distância < 2,6 | Mínima | Avaliações por busca (média / máx.) |
|---|---|---|---|---|---|---|---|
| Geral (passo 30) | 268 × 8 = 2 144 | 0 | 132 | 0 | 3 | 2,2 | 3,5 / 6 |
| Cidade densa (passo 9) | 879 × 5 = 4 395 | 0 | 596 | 6 (0,14%) | 23 | 1,9 | 3,9 / 18 |
Antes da correção (sem busca enxuta), na cidade densa: 606 ajustadas, 20 < 2,6, mínimo 1,6, até 49 avaliações. A eficácia (0 obstruídas, Nikos nunca abaixo de 0,6) foi preservada.
- **Giro involuntário**: com desvio automático forçado de 0,35 rad, apertar W levou Nikos exatamente ao rumo pedido (0 rad e 1,0 rad nos dois testes), não ao rumo da câmera ajustada.

**Entrada**: `blur` zera `d` e `Shift` pressionados e o arrasto; soltar o mouse fora da janela encerra o arrasto (mousemove sem botão); V e Tab com `repeat` não alternam (1 troca em 1 + 5 eventos).

**Rótulos (vista aérea)**: com todos visíveis haveria 179 pares sobrepostos (zoom longe) e 41 (zoom perto); após a limpeza, 11 e 28 rótulos aparecem com **0 sobreposições**.

**Observação do método**: o teste de movimento por teclado usou quadros simulados por temporizador (o painel do navegador oculto não executa animação); o código da página não foi alterado para isso.

## Acompanhamento direcional em terceira pessoa (D-016)

Testes no Chromium com Playwright, teclado e mouse automatizados e renderização WebGL por software. O posicionamento inicial foi preparado pelo gancho de teste nos casos da rua e da ponte.

- Panatenaica, perto de x −54 / z −77. Com W → D → W, Nikos virou 89,4° e percorreu 5,8 unidades no novo rumo. A câmera acompanhou a curva e o personagem permaneceu visível. S recuou mantendo o corpo e a câmera no mesmo ângulo. A seta esquerda virou Nikos no lugar.
- Olival. Arrastar a câmera cerca de 90° enquanto W estava pressionado manteve x em −195. Ao soltar o botão e manter W, a câmera voltou suavemente para trás do personagem.
- Ponte da Rua Sagrada. O parapeito bloqueou a tentativa de sair pelo lado. Foi possível percorrer o tabuleiro nos dois sentidos.
- A alternância entre primeira pessoa, terceira pessoa e vista aérea completou sem erros de execução.


## Verificação só com teclado e correções finais (D-017) — 30/11/2026
Pacote testado primeiro como recebido (`nikos2-map-lab-camera-automatica.zip`; `map-lab.html` conferido por conteúdo e SHA-256 2e7cdddb…), depois o mesmo código com as correções. Teclas simuladas no navegador (quadros por temporizador; painel oculto, sem FPS).

**Falhas achadas no pacote D-016**
| # | Local | Teclas | Observado | Gravidade |
|---|---|---|---|---|
| 1 | Agora→Teatro, canto noroeste da fonte (-4,4; 18) | só W | preso (0,1 u em 2 s); só saía com um toque em D | média |
| 2 | Curva da Panatenaica, (-55,5; -77,5), junto ao rio | só W, indo a leste | preso no mesmo mecanismo | média |
| 3 | Casa→Ágora, perto de (-79; -42) | W/A/D | corte de câmera 9→2,1 em um quadro | baixa |
| 4 | Qualquer ponto, após arrastar o mouse | Tab, Tab | câmera continuava de lado (-1,25 rad) | baixa |
| 5 | 1ª pessoa | D | andava de lado e girava o corpo ~144° ao voltar para 3ª | baixa |
Não eram falhas: Nikos some em 1ª pessoa (esperado); no teste da curva, segurar D 0,9 s gira 1,77 rad (90° exige ~0,87 s).

**Depois das correções (mesma bateria)**
- Curva W→D→W: sai para o sul (z -64,8); W+D juntos: sai (z -60,9); S recua 6,2 u sem mudar a orientação. Câmera: erro máximo 0,09 rad, Nikos nunca oculto nem fora da tela.
- Olival: com W e arrasto, a face não muda (0,000 rad); a visão chegou a 1,47 rad; soltando o mouse com W a câmera volta atrás de Nikos em ~0,45 s (0,8 → 0,24 → 0,01).
- Ponte da Sagrada: atravessa pelo centro; sair pelo lado é bloqueado nos dois lados (1,15 u, ainda no tabuleiro). V, V e Tab, Tab voltam a acompanhar Nikos, também depois de arrastar (erro 0, distância 9, Nikos visível).
- 1ª pessoa só com teclado: D gira o corpo e não anda de lado; W anda alinhado ao olhar; volta à 3ª atrás do corpo.
- Percursos dirigidos só com W/A/D (controle de aluno simulado, sem mouse): Casa→Ágora 16,7 s, Ágora→Propileus 24,2 s, Propileus→Erecteion 6,1 s, Dípilo→Academia 18,3 s, Ágora→Pnyx 23,0 s, Ágora→Olival 36,0 s, Ágora→Teatro 40,1 s, Ágora→Liceu 49,9 s: **todos chegaram, nenhum travou, Nikos nunca ocluído nem fora da tela**; saltos de câmera > 1 u: 0 (Liceu: 2 de até 2,2 u).
- Regressão: tempos simulados idênticos aos anteriores; 4 pontes atravessadas nos dois sentidos; varredura da câmera (268 posições × 8 direções): 0 obstruídas, 0 giros automáticos, menor distância 2,2; parede reta continua parando; canto da fonte avança.


## D-018 — salto de câmera, quina e arrasto — 30/11/2026
**Legenda.** *Simulado* = código real do `map-lab.html` com Three.js r128 e os dados reais, em quadros a 60 Hz calculados sem desenhar (determinístico). *Tempo real, tela oculta* = teclas/mouse simulados no navegador do app, quadros por temporizador (~9 FPS, por causa do painel oculto; distâncias por quadro ficam maiores que a 60 FPS). *Visual* = capturas de tela estáticas; **nenhuma avaliação visual em movimento foi feita** (pendente, como na auditoria).

**Achado 1 — salto de câmera (simulado, mesmos 39 casos aleatórios de cidade, Nikos andando e virando).**
| Versão | Casos com salto > 1,0 u/quadro | Maior salto | Quadros com a câmera atrás de obstáculo | Menor distância |
|---|---|---|---|---|
| D-017 | 10 de 39 | 3,48 | 0 | 2,09 |
| D-018 | 0 de 39 | 0,98 | 0 | 2,00 |
Com 300 casos (sementes 777 e 12345): 1 caso acima de 1,0 (1,11), nenhum com a câmera atrás de obstáculo. Varredura de câmera (268 posições × 8 direções; cidade densa 879 × 5): 0 obstruídas; menor distância 2,2 e 1,31; ocultação do Nikos (< 0,6): 0. Giro automático: 0 e 6 casos.
Diagnóstico: o salto de 9→2 vinha de uma quina próxima de Nikos entrar no raio da câmera de um quadro para o outro e do limite `al + 0,3`; os raios laterais só se afastavam ~0,14 u perto de Nikos. Na região relatada (x 19–26; z −32) a câmera agora recua ao longo de ~2 quadros.
Em tempo real (tela oculta, ~9 FPS) os maiores deslocamentos por quadro chegam a 2,4 u porque o limite é em unidades por segundo (50 u/s × 0,05 s do quadro). A 60 FPS o teto é 0,83 u/quadro.

**Achado 2 — quina do Partenon (x 52,695725; z 78,033147; face −0,099338; passo 0,30).**
D-017: moveu para (52,502; 78,221) com 17 de 41 pontos do trecho dentro do colisor `parthenon`. D-018: o desvio é recusado (meio do passo invalida) e Nikos fica; só com W, depois do desvio extra de ±63°, ele desliza para (51,7; 84,9). Varredura de 2 689 passos aleatórios: 0 trechos inválidos (antes também 0 nesse conjunto; o caso do Partenon era isolado). Quinas (188 casos "andar de frente para a quina", 90 passos): presos de frente 42 → 21; vibração 2 → 2. Parede reta continua parando (z −168,5 na muralha). Cantos da fonte e do rio da Panatenaica saem só com W (z 28,6; x −44,3).

**Achado 3 — arrasto ao trocar de modo (tempo real, tela oculta).** Botão pressionado, arrastar, Tab duas vezes e continuar movendo com `buttons=1`: `freeLook` permanece falso e a câmera fica atrás de Nikos (erro 0). Mesmo resultado com V. Um novo clique volta a permitir olhar ao redor.

**Repetição dos testes (tempo real, tela oculta; só teclas).**
- Sete percursos com W/A/D (mais Propileus→Erecteion): todos chegaram, nenhum travou, Nikos nunca oculto nem fora da tela, erro de câmera ≤ 0,08 rad: Casa→Ágora 24,4 s, Ágora→Propileus 32,3 s, Propileus→Erecteion 7,8 s, Dípilo→Academia 23,5 s, Ágora→Pnyx 28,3 s, Ágora→Olival 49,8 s, Ágora→Teatro 48,9 s, Ágora→Liceu 65,8 s. Os tempos são maiores que os simulados (16,8 / 23,7 / – / 18,5 / 23 / 36 / 39,5 / 49,8 s) porque o painel oculto roda a ~9 FPS.
- Curva da Panatenaica (x −55; z −77): W→D→W sai para o sul; W+D juntos sai; S recua 5,3 u sem mudar a orientação; câmera sempre atrás, Nikos visível.
- Olival: W + arrasto; a face não muda; a visão chega a 1,48 rad; soltando o mouse a câmera volta em ~0,45 s.
- Ponte da Rua Sagrada: atravessa pelo centro; sair pelo lado é bloqueado (1,13 u, ainda no tabuleiro); V, V e Tab, Tab voltam atrás de Nikos.
- Primeira pessoa só com teclado: D gira o corpo (−0,91 rad), não anda de lado; W anda alinhado; volta à 3ª pessoa atrás do corpo.
- Custo da câmera (ms por `camUpdate`, aberto / cidade / viela): D-017 0,54 / 2,82 / 3,06; leque novo sem ladrilhos 1,17 / 4,46 / 5,42; D-018 final 0,16 / 0,47 / 0,49. Desenho: 110 chamadas na vista aérea total, ~48 a pé na cidade, ~162 mil triângulos (metas 300 / 600 mil).
- Visual: uma captura estática após o ladrilhamento mostra Nikos, prédios, rótulos e minimapa corretos.

**Pendências.** Avaliação visual em movimento num navegador visível; FPS real; vielas estreitas ainda aproximam a câmera a ~1,3–2 u de Nikos.

## Fase 3 — protótipo modular (`jogo.html`) — 30/11/2026

Mesmo ambiente (painel do Claude, Chromium, 1024×768, UHD 620, **painel oculto**: FPS por `requestAnimationFrame` continua inválido, NIK-008). A lógica foi testada com `__nikos2.simular(n)` (quadros de 1/60 s), que independe do `requestAnimationFrame`. As teclas de andar foram simuladas no mesmo mapa `teclas` que o teclado preenche; Enter, Espaço, 1/2/3, V e o arrasto do mouse foram testados com **eventos reais** do navegador. Playwright não está instalado (instalar seria dependência nova, não autorizada).

**Roteiro automático `tests/fumaca.js`: 39 de 39 passaram** (última execução, depois de todas as correções). Cobre: Three r128; GLBs só de `jogos/nikos/modelos/`, todos HTTP 200; colisões da casa (paredes, mesa, fogareiro, colunas e pithos bloqueiam; portão, pátio, cozinha e quartos livres); parede segura Nikos andando de frente; entrar pelo portão e chegar ao avô sem teletransporte; aviso de interação; diálogo prende Nikos (o teclado não o move); câmera em modo conversa e de volta; coleta dos 3 objetos andando; salvamento da coleta parcial; cozinha; minijogo do fogo (sopro fora da faixa não conta); erro na pergunta dá dica e nova tentativa; placar só da 1ª tentativa (2 de 3); recompensa uma vez só; missão concluída; só chaves `atenas-nikos2-*` no `localStorage`; câmera nunca dentro de parede nem abaixo do chão (739 quadros); maior aproximação da câmera num quadro 1,08 (limite do teste 1,5); zero erros de JavaScript.

**Teclado real (sem simulação):** Enter começa; Enter fala com o avô; Enter e Espaço passam as falas; Enter pega e acende; Enter, Espaço, Enter sopram o fogo (3 de 3, com o marcador fixado na faixa pelo teste); 2 (errada) → dica → Enter → 3 (certa); 1; 1; Enter fecha a página do livro → "Missão de Héstia concluída". V alterna a 1ª pessoa (olho a 1,55, distância 0) e volta. O arrasto do mouse ativa o olhar livre; virar com D devolve a câmera para trás de Nikos (diferença 0,000 rad). "Continuar a missão" retomou a etapa 2 na posição salva, com os objetos já recolhidos ocultos.

**Mundo igual ao laboratório:** `canStand` numa grade de 2 em 2 unidades no mapa inteiro (74.352 pontos fora do lote da casa) deu exatamente o mesmo resultado no protótipo e no `map-lab.html` (55.498 livres, mesmo hash). Caminhada de ~100 u correndo pelas ruas em volta da casa: câmera nunca dentro de parede nem abaixo do chão, maior aproximação 0,52 por quadro.

**Desempenho** (custo de desenho: 40 × `renderer.render` + `gl.finish`, 3 rodadas, 1024×768, pr 1; mesmas poses de câmera nas duas páginas):

| Vista | Protótipo `jogo.html` | Laboratório `map-lab.html` |
|---|---|---|
| Casa (de fora, olhando o portão) | 2,2–3,0 ms · 74 chamadas · 167 mil tri. | 0,9–1,1 ms · 21 · 160 mil |
| Rua perto da ágora | 1,0–2,0 ms · 34 · 161 mil | 0,9–1,5 ms · 39 · 161 mil |
| Vista alta da cidade | 0,9–1,9 ms · 50 · 162 mil | 1,5–2,1 ms · 62 · 163 mil |

A casa custa mais que o volume simples do laboratório (móveis, 3 GLBs, Nikos e avô), bem abaixo da meta de 33,3 ms. Referência do jogo completo (`index.html`), na casa dele, mesmo método: **28,8–30,2 ms · 567 chamadas · 1,29 milhão de triângulos · 44 GLBs**; o protótipo pede **3 GLBs**. A comparação não é de igual para igual (o `index.html` tem a cidade inteira detalhada) e não é FPS real.

**Problemas encontrados e corrigidos durante a fase:** (1) salto de câmera de 4,6 u ao passar sob a verga do portão → verga e móveis deixaram de bloquear a câmera (só paredes); (2) um Enter abria a conversa e já pulava a primeira fala → botões novos só aceitam o teclado depois que a tecla é solta; (3) Espaço era ignorado no quadro quando o foco não estava no botão → sinal próprio de "tecla usada" (`teclaUsada`); (4) enquadramento da cozinha fechado no fogareiro → câmera de conversa mais alta e escolhendo o lado com mais espaço.

**Não testado:** FPS real com aba visível; notebook escolar e celular; toque (o protótipo não tem joystick); rede lenta ou falha de GLB; leitor de tela; comparação visual lado a lado com o `index.html`; GitHub Pages.

## Fase 5 — capítulo 1 completo no protótipo — 30/11/2026

Mesmo ambiente da Fase 3 (painel oculto; lógica por `__nikos2.simular`; FPS real inválido, NIK-008).

**Roteiro automático `tests/fumaca.js`: 68 de 68 passaram** (várias execuções, a última depois de todas as correções). Além dos 39 itens da Fase 3, cobre o capítulo inteiro: depois de Héstia, o painel diz "Missão 2 de 3"; para cada destino o teste usa "Mostrar o caminho" (chega a 5 u, sempre num ponto livre) e anda o resto; sacerdotisa e pergunta da oliveira; dentro do Partenon (interior visível, câmera parada) os três sinais da estátua; a saída devolve tudo (interior escondido, câmera normal, Nikos livre na porta); colheita (4 batidas); etapa do azeite fora de ordem não conta, ordem certa; página de Atena; nota da mutilação das hermas presente; três recados; pagamento; compra errada recusada, compra certa, troco; página de Hermes; desafio final com perguntas embaralhadas; "Capítulo 1 concluído · 3 de 15"; livro abre com 3 deuses descobertos e 12 escondidos; página de Hermes e a pergunta dela; passeio livre; salvamento no fim (etapa 13, 3 deuses). Câmera: 2.072 quadros sem entrar em parede nem no chão; maior aproximação num quadro 0,45 (limite 1,5). Zero erros de JavaScript.

**Teclado real (sem simulação):** com o salvo na porta do Partenon: Enter entra; Enter passa a fala do guarda; **Enter numa pergunta não responde** (placar inalterado); 3, Enter, 2, Enter, 1, Enter respondem os três sinais; Enter em "Sair do templo" volta à rua, livre, na etapa do olival. Na barraca de figos: Espaço abre a compra; 1 e 2 põem azeitonas e figos; Enter paga e abre a pergunta do troco. B abre o Livro dos Deuses (3 de 15), Esc fecha.

**Visual (prints do painel):** interior do Partenon com a Atena escaneada carregada, sem nomes de lugares atravessando as paredes; sacerdotisa ao lado da oliveira cercada; quatro barracas com toldos coloridos; três hermas com rosto; agricultor entre duas fileiras de oliveiras (na 1ª tentativa ele estava dentro da copa de uma árvore e foi movido).

**Desempenho** (custo de desenho, mesmo método da Fase 3, 30 × `render` + `gl.finish`):

| Vista | ms | chamadas | triângulos |
|---|---|---|---|
| Interior do Partenon (estátua escaneada) | 3,0 | 203 | 238 mil |
| Acrópole, junto da oliveira | 2,9–3,4 | 119 (eram 209 antes de juntar oliveira e hermas numa malha só e esconder pessoas longe) | 175 mil |
| Mercado | 1,6–2,9 | 82 | 168 mil |
| Hermas | 2,8–3,3 | 47 (eram 73) | 167 mil |
| Olival | 2,4–2,8 | 36 | 162 mil |
| Casa (de fora) | 2,8 | 73 | 166 mil |

**Problemas encontrados e corrigidos:** (1) Enter numa pergunta escolhia a 1ª alternativa e contava no placar (vinha da Fase 3) → foco só no botão principal; (2) nomes dos lugares atravessavam as paredes do Partenon → escondidos lá dentro; (3) agricultor dentro da copa de uma oliveira → movido para o vão entre fileiras; (4) lote das hermas era uma caixa cinza → base baixa e três hermas; (5) muitas chamadas de desenho na Acrópole → oliveira e hermas numa malha só, pessoas longe escondidas. Observação de ferramenta: o navegador do painel guardou uma cópia antiga de `cidade.js`; depois de forçar a atualização (`fetch(..., {cache: 'reload'})`) todos os testes foram repetidos.

**Não testado:** FPS real com aba visível; notebook escolar e celular; toque; falha real do GLB da Atena (o código cai na estátua simples, mas a falha não foi provocada); comparação lado a lado com o `index.html`; GitHub Pages.

## Rodada de correções após a avaliação do capítulo 1 (30/11/2026)

Ambiente: painel de navegador do Claude, janela emulada **1366 × 768**, devicePixelRatio 1, aba visível; servidor `python -m http.server 8765`.

- **Roteiro automático `tests/fumaca.js`: 73 de 73 passaram** (os 68 de antes + 5 novos: bacia nas 4 direções, parede reta continua parando, imagem sobe com o quadro aberto, Nikos acima do quadro na cozinha, alvo da câmera acima do quadro no Partenon). Zero erros de JavaScript; câmera: 2.072 quadros, 0 dentro de parede, 0 abaixo do chão, maior aproximação 1,08 por quadro. As três missões (Héstia, Atena, Hermes) e o desafio final rodam inteiras nesse roteiro.
- **NIK-013 reproduzido antes da correção:** Nikos parava a 1,56 u do centro da bacia nas 4 direções; depois, passa por ela nas 4.
- **Conferido em tela (1366 × 768):** cozinha (Nikos acima do quadro) e as três perguntas do Partenon (Nike, escudo, serpente visíveis acima do quadro).
- **Distâncias por caminho real** (Dijkstra em grade de 1 m sobre `canStand`): Partenon → olival 442 m; casa → olival 116 m; casa → sacerdotisa 276 m; olival → hermas 239 m. A 6 u/s (andar) e 11 u/s (correr).
- **Custo de desenho** na casa, 1366 × 768, 30 × `render` + `gl.finish`: mediana 3,2 ms, p95 8 ms.
- **FPS real: não medido.** Neste painel o `requestAnimationFrame` roda a ~0,3 por segundo mesmo com a aba "visível" (NIK-008), então qualquer número de FPS seria inválido. Precisa de uma aba de navegador comum, em equipamento da escola.
- **Não testado:** teclado físico nesta rodada (as teclas foram simuladas pelo gancho `__nikos2`), notebook escolar, celular, GitHub Pages.

## Família e personagens animados (30/11/2026)

Ambiente: painel de navegador do Claude, janela emulada 1366 × 768, devicePixelRatio 1, UHD 620; `python -m http.server 8765`.

- **Roteiro automático `tests/fumaca.js`: 81 de 81 passaram** (os 73 de antes + 8 novos: GLB carregou sem erro, 8 pessoas da família, pés no piso e altura, animações certas, mixer avança e a mãe mexe os braços, pessoas a mais de 90 u ocultas e paradas, colisões da família). Zero erros de JavaScript; câmera 2.080 quadros, 0 dentro de parede, 0 abaixo do chão. Dois testes antigos mudaram só o ponto de teste (a família agora ocupa o quarto oeste e o pátio sul); as posições da família são as do original.
- **Custo de desenho** (NÃO é FPS real): `tests/custo.js`, mediana de 30 × `render` + `gl.finish`, 3 rodadas, mesma janela e mesmas poses, antes (só procedurais, sem família) e depois (família + 17 pessoas animadas):

| Pose | antes (ms · chamadas) | depois (ms · chamadas) |
|---|---|---|
| casa, olhando o tear (oeste) | 2,2 · 54 | 5,0 · 93 |
| casa, pátio e cozinha (leste) | 4,1 · 79 | 5,9 · 111 |
| acrópole, sacerdotisa | 3,6 · 76 | 4,4 · 76 |
| hermas, contador | 3,0 · 69 | 3,6 · 67 |

  A subida na casa vem sobretudo do **conteúdo novo** (8 pessoas, 2 teares, mó: +39 e +32 chamadas); fora da casa a troca do corpo quase não muda as chamadas (acrópole 76 para 76; hermas 69 para 67) e custa 0,6 a 0,8 ms. Pior caso medido: 5,9 ms de desenho. Lógica por quadro (animações, câmera, colisão) na casa: 1,9 ms; mais longe, 0,8 ms. Nada que exija mudança. A medição tem ruído de cerca de 1 ms entre rodadas.
- **FPS real: não medido** (o `requestAnimationFrame` deste painel roda a menos de 1 quadro por segundo, NIK-008). Pelo mesmo motivo, a troca dos corpos usa `setTimeout` em vez de `requestAnimationFrame`.
- **Conferido em tela:** família na casa (pátio, crianças agachadas, moleira sentada, avô e menino) e a sacerdotisa com corpo animado e véu preso à cabeça durante a conversa.
- **Não testado:** teclado físico, notebook escolar, celular, GitHub Pages, falha real do GLB (o código cai nas figuras procedurais, mas a falha não foi provocada).

## Vozes (30/11/2026)

Ambiente: painel de navegador do Claude, 1366 × 768. As leituras dos testes usam um gravador no lugar de `speechSynthesis.speak/cancel` (nada toca de verdade); fora disso, conferi no navegador real que a chamada funciona (`speechSynthesis.speaking` = verdadeiro, 2 vozes do sistema no painel). **Não ouvi o som**: a qualidade das vozes em computador e celular de alunos não foi avaliada.

- **Roteiro automático `tests/fumaca.js`: 90 de 90 passaram** (81 de antes + 9 de voz): começam desligadas; a tecla O liga, lê o quadro aberto sem HTML, em pt-BR, e guarda `nikos2Voz`; o avô sai com tom grave e lento; ao avançar a fala, `cancel` vem antes de `speak`; fechar o quadro para a leitura; O desliga e para; no capítulo inteiro, com as vozes ligadas, nenhuma leitura começou sem cortar a anterior; pergunta, dica do erro e explicação do acerto são lidas uma de cada vez.
- Zero erros de JavaScript; câmera sem entrar em parede nem no chão.
- **Não testado:** som real, celular, navegador sem `speechSynthesis`, GitHub Pages.

## Fase 6.2: Cerâmico (30/11/2026)

Ambiente: painel de navegador do Claude, 1366 × 768, devicePixelRatio 1, UHD 620; `python -m http.server 8765`.

- **Roteiro automático `tests/fumaca.js`: 112 de 112 passaram** (90 de antes + 22 do Cerâmico): oficina dentro da zona `kerameikos` e perto de "Oficinas"; telheiro e forno bloqueiam, frente e rua livres; do lado de fora do Dípilo dá para chegar andando à oficina (busca em grade de 1 m); vão do Dípilo livre; modelo do portão e as 4 casas carregados; vasos fundidos (6 malhas); mestre e menino animados e sentados; torno gira e fogo tremula; oficina some e para a mais de 90 u; caminhada de verdade pela rua das Oficinas com a câmera vigiada; a atividade inteira pelos botões e numerais (aviso de interação, 8 amassadas, marcador fora e dentro da faixa, forma, pintura, pergunta do forno errada mostrando a certa, pagamento, Nikos solto, novo aviso "Ver o seu vaso no torno"). O capítulo 1 inteiro (Héstia, Atena, Hermes, desafio final) rodou depois, sem mudança. Zero erros de JavaScript; câmera 2.210 quadros, 0 dentro de parede, 0 abaixo do chão. Observação: a atividade só roda uma vez por página; para repetir o roteiro, recarregue.
- **Conferido em tela (1366 × 768):** a oficina vista da praça (telheiro, forno aceso, mestre no torno, menino, vasos nas prateleiras, argila e lenha), o aviso "Fazer um vaso com o mestre", uma casa de fachada ao lado da praça.
- **Custo de desenho** (NÃO é FPS real; `tests/custo.js`, mediana de 30 renders, 3 rodadas, mesma janela e poses), antes do Cerâmico × depois:

| Pose | antes (ms · chamadas) | depois (ms · chamadas) |
|---|---|---|
| casa, tear (oeste) | 5,9 · 94 | 4,7 a 7,2 · 99 |
| casa, pátio (leste) | 5,7 · 111 | 5,6 a 7,0 · 116 |
| acrópole | 5,7 · 77 | 5,4 a 6,1 · 78 |
| hermas | 4,4 · 68 | 4,8 · 69 |
| cerâmico, praça das Oficinas (de frente para a oficina) | 7,6 · 145 | 5,1 a 6,2 · 188 |
| cerâmico, portão do Dípilo | 5,9 · 57 | 4,2 a 4,8 · 62 |
| cerâmico, ruas das casas | 6,9 · 154 | 5,1 a 8,6 · 195 |

  O ruído entre rodadas (até 3 ms) é maior que qualquer diferença: o custo de desenho **não mudou de forma mensurável**. As chamadas só sobem onde o Cerâmico aparece: +43 na praça (oficina 19 e casas 24), +5 no Dípilo, +41 nas ruas; longe dele, +0 a +5 (as duas pessoas animadas da oficina). Sem a fusão dos vasos e sem ocultar as casas de longe, a oficina custaria +55 e as casas +24 em todo lugar (medido numa versão anterior). Todas as poses ficam abaixo da meta de 300 chamadas.
- **FPS real: não medido** (`requestAnimationFrame` a menos de 1 quadro por segundo neste painel, NIK-008).
- **Não testado:** teclado físico, notebook escolar, celular, GitHub Pages, falha real dos GLBs (cada peça cai em silêncio e o bairro continua; a falha não foi provocada).

## Dípilo com pátio e Planta C v1.3 (30/11/2026)

Ambiente: painel de navegador do Claude, devicePixelRatio 1; servidor local na porta 8765.

- **Roteiro automático `tests/fumaca.js`: 117 de 117 em 1366 × 768** (zero erros de JavaScript; câmera 3.289 quadros, 0 dentro de parede, 0 abaixo do chão). Em janela de 634 × 525 deu 116 de 117: só o NIK-014 falha, por 7 px, como já acontecia antes desta mudança. Os 7 testes novos: pátio montado a partir da Planta C v1.3; toda pedra visível bloqueia (grade de 0,5 u em muros, torres, pilar e nas torres externas); boca e pátio livres; as duas passagens atravessáveis; muros e torres a pelo menos 1 u da margem do Erídano (a torre oeste fica a 2,38 u do centro do rio, 1,03 u além da margem); nenhum quarteirão sobre o pátio; a pé de fora para dentro e de volta pelas duas passagens, com a câmera vigiada. O capítulo 1 inteiro rodou depois, sem mudança.
- **Conferido em tela:** de fora (torres externas, boca, porta dupla ao fundo), de dentro do pátio, do lado da cidade (portas abertas, rio à esquerda, rua até a ponte) e de cima.
- **Custo de desenho** (mesma cena com e sem o pátio, 1366 × 768): o pátio custa **1 chamada** (144 triângulos) onde aparece — dentro do pátio 181 contra 180, fora do portão 173 contra 172, praça das Oficinas 186 contra 185 — e substitui o modelo do portão, que também custava 1. `tests/custo.js`: a pose "pátio do Dípilo" (olhando para dentro da cidade) deu 195 chamadas e não se compara com a pose antiga "portão do Dípilo" (62, olhando para fora). Os tempos por desenho (medianas de 5 a 13 ms) variaram mais entre as medições do que entre "com" e "sem": nenhuma conclusão sobre tempo.
- **FPS real: não medido.**

## Colisão da oficina por objeto (30/11/2026)

- **Roteiro automático `tests/fumaca.js`: 119 de 119 em 1366 × 768** (zero erros de JavaScript; câmera 3.687 quadros, 0 dentro de parede, 0 abaixo do chão). Em 634 × 356 deu 118 de 119: só o NIK-014, pela janela pequena. Novos: cada objeto no chão bloqueia (postes, torno, mestre, menino, ânfora, argila, prateleira, lenha, forno); sob o telheiro, entre os objetos, dá para andar, e a frente e a rua seguem livres; caminhada da frente até o fundo do telheiro e de volta com a câmera vigiada; telhado com opacidade 0,25 com Nikos embaixo e 1 fora.
- **Conferido em tela:** mapa de colisão em grade de 0,4 u sob o telheiro; Nikos entre a prateleira e o torno, com a câmera do jogo e o telhado translúcido.
- **Não testado:** teclado de verdade sob o telheiro (só a caminhada automática); FPS real.

## Casas do Cerâmico em lotes (30/11/2026)

- **Roteiro automático `tests/fumaca.js`: 123 de 123 em 1366 × 768** (zero erros de JavaScript; câmera 4.241 quadros, 0 dentro de parede, 0 abaixo do chão). Novos: as 4 casas inteiras fora dos quarteirões; porta virada para a praça e frente livre; cada casa bloqueia por inteiro; perto aparecem as casas e longe os blocos; a pé pela frente das quatro casas com a câmera vigiada. Na primeira rodada a câmera entrou 1 vez numa casa (a caixa da câmera era 5% menor que a colisão); corrigido, e uma caminhada extra de 6.098 quadros pela frente das casas deu 0.
- **Conferido em tela:** prancha das 4 casas pelos 4 lados (para achar a porta de cada modelo); prancha final com as casas vistas da praça (leste e oeste), a praça de cima e os blocos de longe.
- **Custo de desenho** (mesma cena com e sem as casas e os blocos, 1366 × 768): na praça 187 contra 163 e nas ruas 174 contra 150 (as casas custam 24, como antes); na rua da casa de Nikos 146 contra 145 (antes, com as casas a 45 u, eram +24: o alcance voltou para 35 u). Tempos: sem conclusão (variação maior que as diferenças). FPS real: não medido.

## Custo da oficina por distância (30/11/2026)

- **Roteiro automático `tests/fumaca.js`: 125 de 125 em 1366 × 768** (zero erros de JavaScript; câmera 4.241 quadros, 0 dentro de parede, 0 abaixo do chão). Novos ou mudados: vasos em 3 malhas, uma com a cor por vértice; tudo visível perto, só os detalhes somem a 40 u, a oficina some inteira a 100 u; corpos animados do mestre e do menino cortados fora da tela.
- **Custo de desenho da oficina** (mesma cena com e sem a oficina): rua da casa de Nikos (34 u) 20 → 12; rua norte, oficina fora da tela, 4 → 0; praça 20 → 17; Acrópole olhando para oeste (210 u) → 0. `tests/custo.js` (antes → depois): casa, tear 99 → 95; casa, cozinha 115 → 111; praça 194 → 192; pátio do Dípilo 197 → 190; ruas das casas 186 → 181. Tempos: sem conclusão. FPS real: não medido.
- **Conferido em tela:** vasos da prateleira antes (materiais originais) e depois (3 malhas), lado a lado: iguais.

## Revisão do Cerâmico: muralha, portões e percursos (30/11/2026)

Ambiente: painel de navegador do Claude, 1366 × 768, devicePixelRatio 1.

- **Automação (código, sem olhar a tela):** linha da muralha inteira amostrada a cada 0,25 u (5.065 pontos): nenhum furo por onde Nikos passe fora dos portões; nenhuma travessia curta de fora para dentro fora dos portões ao longo do Cerâmico; Porta Sagrada e Dípilo atravessáveis nos dois sentidos. Percursos a pé com a câmera vigiada: (a) 14 trechos casa de Nikos ↔ Dípilo ↔ Academia ↔ necrópole ↔ Porta Sagrada ↔ oficina ↔ casas ↔ Ágora (11.619 quadros); (b) casa de Nikos → ponte → as duas portas do Dípilo → fora e volta (1.752 quadros); (c) depois da correção do rio, 14 trechos pela Porta Sagrada, margem do rio fora e dentro, Dípilo, oficina e casa, com Nikos andando por eventos de teclado W/A/D (6.042 quadros). Em todos: 0 travamentos, câmera 0 dentro de parede, 0 abaixo do chão, giro máximo da câmera 0,03 rad por quadro.
- **Roteiro `tests/fumaca.js`: 128 de 128** (zero erros de JavaScript; câmera 4.241 quadros 0/0). Novos: muralha sem furos fora dos portões; Porta Sagrada atravessável; o Erídano passa sob um arco (raio horizontal a 1 u do chão atravessa o vão, a 4 u bate na verga) e a colisão continua.
- **Inspeção visual (capturas renderizadas no painel):** Porta Sagrada de fora e de dentro; quina (-190; -115); muralha entre a Porta Sagrada e o Dípilo; torre externa e muro do pátio do Dípilo de cima; cruzamento do Erídano com a muralha a oeste (antes: água entrando na pedra; depois: arco) e a leste.
- **Custo de desenho (`tests/custo.js`):** igual ao da D-036 em todas as poses (a muralha é uma malha só).
- **Não testado:** teclado físico de verdade nos percursos (os eventos foram gerados pelo teste), celular, FPS real.

## Ágora (Fase 6.1) (30/11/2026)

Ambiente: **Chrome sem janela controlado por script** (protocolo de depuração, sem instalar nada), 1366 × 768, devicePixelRatio 1, GL por software (SwiftShader). **Não é o painel do Claude dos relatórios anteriores:** as contagens de chamadas de desenho e de triângulos são comparáveis com as de antes (mesma janela, mesmo código de medida); os milissegundos não são (GL por software) e FPS real não foi medido.

- **Roteiro `tests/fumaca.js`: 148 de 148** (zero erros de JavaScript; câmera: 6.138 quadros, 0 dentro de parede, 0 abaixo do chão, maior salto 1,10 por quadro). Os 128 anteriores continuam passando; 20 novos:
  - prédios e monumentos montados (14); estoas do 0 A.D. instanciadas (4 conjuntos);
  - Hefesteion, estoas, fonte, altares, Epônimos e Tiranicidas bloqueiam em todo o lote (grade de 0,5 u);
  - Tholos: parede inteira bloqueia (menos a porta), porta e interior livres, mesa e prateleira bloqueiam; Bouleutério: fundo, laterais e degraus bloqueiam, frente e sala livres; Heliaia: paredes, bancos e tribunas bloqueiam, porta e corredor livres;
  - circulação por busca em grade de 1 m, do centro da praça a 18 destinos (3 entradas, fonte, hermas, altar, Tiranicidas, Epônimos, marco, altar de Zeus, 4 estoas, 4 barracas): nenhum inacessível, nenhum a mais de 200 m;
  - nenhum prédio sobre outro, sobre a praça central (14 u livres do centro) ou sobre um quarteirão;
  - nada flutua nem fica enterrado (raios por baixo e por cima nos cantos de cada prédio e em três pontos da parede do Tholos);
  - a pé pela porta do Tholos, pela frente do Bouleutério e pela porta e pelo corredor da Heliaia, ida e volta, **em terceira e em primeira pessoa** (6 percursos, câmera vigiada);
  - telhado do Tholos e do Bouleutério translúcido só com Nikos embaixo;
  - prítanes, Conselho e jurados sentados; o Conselho só aparece perto e com o prédio na tela (de costas para ele, some); longe nenhum grupo é desenhado; corpos animados do Conselho cortados fora da tela;
  - estátuas fundidas em 2 malhas, só perto da ágora.
- **Custo de desenho** (mesma janela, mesma câmera, 3 rodadas; chamadas e milhares de triângulos, antes → depois; antes = commit `6301192`):

| Pose | Chamadas | Triângulos (mil) |
|---|---|---|
| casa, tear | 96 → 96 | 206 → 206 |
| acrópole, sacerdotisa | 77 → 99 | 176 → 198 |
| hermas, contador | 68 → 85 | 189 → 216 |
| cerâmico, praça | 186 → 203 | 239 → 252 |
| ágora, centro olhando o mercado | 82 → 94 | 187 → 216 |
| ágora, diante do Bouleutério | 106 → 238 | 190 → 303 |
| ágora, estoas do norte | 61 → 68 | 188 → 206 |
| ágora, Tholos | 110 → 245 | 194 → 308 |
| ágora, estoa sul e Heliaia | 66 → 130 | 184 → 252 |
| ágora, fonte | 60 → 84 | 183 → 205 |
| ágora, Hefesteion | 150 → 155 | 232 → 237 |
| ágora, vista geral (sudeste) | 100 → 139 | 197 → 245 |

  As poses fora da ágora que subiram (acrópole, hermas, cerâmico: +17 a +22) enxergam a ágora ao longe (estoas, prédios, estátuas). A primeira versão do módulo custava 353 e 370 chamadas diante do Bouleutério e no Tholos (D-039). `tests/custo.js` agora mede 8 poses na ágora.
- **Inspeção visual (capturas renderizadas em `docs/img/agora/`):** vista aérea e de cima; a praça pelos quatro lados; Hefesteion na colina; Bouleutério, Tholos e Heliaia por dentro (terceira pessoa) e o Bouleutério em primeira pessoa; fonte; Epônimos, Tiranicidas, altar e estoa Pintada; barracas do mercado. Conferido por prancha: o lado da colunata do modelo da estoa (+z) e a orientação de cada estoa para a praça.
- **Não testado:** teclado físico (os eventos foram gerados pelo teste), celular, FPS real em notebook da escola, noite.

## Cartões e conversas da Ágora (Fase 6.3) (30/11/2026)

Ambiente: painel do navegador do Claude (Chromium), oculto, com a janela emulada em 1366 × 768; página recém-carregada. Contagens de chamadas comparáveis com as anteriores (a referência `1d979e8` foi medida de novo no mesmo painel e deu os mesmos números da tabela da Ágora); milissegundos e FPS não valem (painel oculto).

- **Roteiro `tests/fumaca.js`: 160 de 160** (zero erros de JavaScript; câmera: 6.138 quadros, 0 dentro de parede, 0 abaixo do chão, maior salto 1,10). Os 148 anteriores (capítulo 1, Cerâmico e Ágora) continuam passando; 12 novos:
  - 16 cartões, 7 conversas e 6 perguntas com ponto; todo ponto em chão caminhável; todos alcançáveis a pé do centro da praça (busca em grade de 0,7 u);
  - nenhum alcance encosta em outro, nem no contador de histórias de Hermes;
  - cada cartão, conversa, pergunta e cena (31 ao todo) abre pelo aviso de Enter, avança até o fim e devolve Nikos ao passeio;
  - lidos, ouvidas e respondidas registrados; o aviso muda para "Reler" e "de novo";
  - pergunta do meteco errada mostra a resposta certa e a explicação do original, com um botão só;
  - pergunta pelo teclado: Enter não escolhe alternativa; 1 escolhe a primeira;
  - na barraca, o recado de Hermes ganha do cartão; fora da etapa, o cartão volta;
  - linha de visada bloqueada pela parede da Heliaia, livre pela porta;
  - descobertas no salvamento (18 lugares contando as 2 cenas, 7 conversas, 6 perguntas), apagar e recuperar;
  - anéis numa malha instanciada; 13 selos, escondidos longe.
- **Salvamento de verdade:** depois do roteiro, a página foi recarregada: "Continuar" recuperou 18 lugares e 6 perguntas (aviso "Reler: A fonte pública"); "Começar" zerou as descobertas e o salvo.
- **Inspeção visual (capturas no painel):** arauto com bastão e selo depois da conversa; quadro da fonte (tela 2 de 3, com a hídria) e o aviso "Descoberta: Fonte pública"; pergunta do escravizado com a ânfora no ombro.
- **Custo de desenho:** tabela na seção 8 do `HANDOFF-AGORA.md`. Pior pose: Tholos 245 → 255; vista geral da ágora 139 → 195 (16 pessoas novas). Corpos novos cortados fora da tela; população não reduzida.
- **Achado durante o teste:** simular Enter sem soltar a tecla deixa o quadro esperando a tecla subir (proteção da D-021) e os cliques seguintes são ignorados; o teste novo solta a tecla. Uma execução interrompida do roteiro deixa o salvo gravado: rode sempre numa página recém-aberta.
- **Não testado:** teclado físico, celular, FPS real, leitura em voz alta dos quadros novos (a regra de voz é a mesma de todos os quadros).


## Fase 6.3 — Acrópole (30/11/2026)
**Executado (Node, sem navegador, com `THREE` simulado):** grade de 0,5 u de x -10 a 130 e z 40 a 125 usando `canStand` e `groundY` reais, a partir do início da subida (2,50): chegam à porta do Partenon (100,88), à passagem dos Propileus (25,77), ao pátio, à sacerdotisa, ao interior do Pandroseion (portão) e à área ritual do altar, sem degrau maior que 0,45 u no caminho. Inclinação do eixo da rampa 0,43–0,44 em todo o trecho.
**Executado no navegador (localhost, `#teste`, 30/11/2026):** `tests/fumaca.js` = **160 de 160 passaram**. Percurso simulado com o teclado (W + giro) do início da subida (3,46) por rampa, Propileus e eixo z ≈ 74 até a porta do Partenon (100,88): **0 quadros presos**, y de 0 a 24 sem saltos. Conferência visual por imagens: vista geral, rampa e pátio, porta leste do Partenon (vão escuro com moldura dourada, visível de frente).
**Desempenho:** em três poses (porta do Partenon, pátio dos Propileus, área do altar) 43 a 63 chamadas de desenho e ≈ 181 mil triângulos (quase todos do terreno). **FPS não medido:** o painel do navegador estava oculto e o quadro cai para 1 FPS; comparação antes/depois também não feita.
**Percurso jogado (teclado simulado, interações reais, 30/11/2026):** início da subida com a missão de Atena ativa → rampa → Propileus → sacerdotisa (Enter, diálogo, resposta) → portão e interior do Pandroseion → porta leste do Partenon → interior, 3 perguntas, "Sair do templo" (Nikos volta a (100,88), em chão livre) → descida pelo mesmo caminho → via Panatenaica → perto da Ágora (-7,-5). **Nenhum travamento; em ≈ 1.900 quadros de subida/descida a câmera nunca ficou dentro de parede nem abaixo do chão.** Depois da correção do texto da sacerdotisa, a bateria deu de novo 160 de 160.
**NÃO executado:** o olival (etapa seguinte da missão, fora da Acrópole, não alterado) a pé; FPS real (painel oculto); comparação de FPS antes/depois.

## Fase 6.3B — riqueza gráfica (30/11/2026)
Bateria `fumaca.js`: **160 de 160 passaram** com o código novo (página recém-aberta). Circulação (Node, grade de 0,5 u): porta do Partenon, passagem dos Propileus, pátio, Pandroseion e área ritual continuam alcançáveis. Sem erros no console. Capturas e custos: D-042. **FPS não medido.** Não repeti o percurso jogado inteiro (as colisões não mudaram).

## Fechamento do Cerâmico (01/12/2026)
- **Roteiro `tests/fumaca.js`: 188 de 188** (página recém-aberta, 1366 × 768, `localStorage` limpo). Do lote 1 ao 5 entraram 28 verificações novas: cartão do pátio e cartões do Cerâmico; 11 casas giradas (fundo, porta, colisão, perto/longe, andar pela frente); oficina (óbolos na bolsa, vaso na prateleira, rearmar); fosso seco (profundidade, ninguém entra, estradas atravessam, andar pela estrada da Academia); muro de proteção (bloqueia, corredor livre); 3 oficinas do 0 A.D. (bloqueio, frente para a estrada, chegar a pé do portão); passantes (andam e nunca pisam em lugar proibido).
- **Percursos com câmera vigiada:** salto máximo 1,5 u por quadro; 0 quadros dentro de parede. Os testes novos devolvem Nikos ao ponto de partida (senão o teste seguinte pareceria um salto de câmera).
- **Não testado:** FPS real com aba visível, **custo de desenho do Cerâmico (não medido em nenhum lote, por decisão do professor)**, notebook escolar, celular, teclado físico, falha real de GLB, GitHub Pages.

## Pnyx I (01/12/2026)
- **Roteiro `tests/fumaca.js`: 229 de 229** (1366 × 768, página recém-aberta, `localStorage` limpo). Os 188 anteriores continuam passando; 41 novos: relevo visual = caminhável e sem degrau acima de 38°, área de reunião sem pontos presos, muro e abertura do acesso, bema e banco, estradas da Ágora e das Muralhas Longas, percurso a pé da Ágora até a bema, ao alto da área e de volta (câmera vigiada); multidão (254, corredores, vaga), mãos que sobem e descem, oradores, prítanes e escriba, cartões; assembleia da Sicília jogada pela interface (voto contra, resultado histórico, registro, Zeus, nota de Tucídides, volta e liberação dos controles, revisita); debates do trigo e da ponte (aviso de simulação, dois oradores, sem certo/errado, voto registrado, Zeus não destravado); jantar com o voto de Nikos (não foi / contra / a favor com a outra reunião).
- **Comparação visual com o original** (`index.html`, "Assembleia (Pnyx)"): mesma abertura, multidão em arcos de frente para a bema, orador na tribuna e prítanes ao lado; na nova, terreno trabalhado em vez de platô, muro de contenção, prítanes sentados e corredores livres. Capturas olhadas por quem implementou; **não há aprovação humana**.
- **Não testado:** FPS real, chamadas de desenho, memória, notebook escolar, celular, teclado físico, falha real de GLB, GitHub Pages.

## Recuperação de paridade gráfica (D-054, 01/12/2026)

- Chrome de desktop automatizado, 1366 × 768, página nova e recursos do checkout servidos ao navegador pelo Playwright. `tests/fumaca.js` passou **233 de 233**, sem exceções capturadas. Os quatro casos acrescentados verificam o corpo de Nikos e sua silhueta, os clipes por velocidade, a fixação de elmo/escudo/lança aos ossos do patrulheiro e o gesto de Nikos durante a votação.
- Com o carregamento normal, as 177 figuras elegíveis foram convertidas. Bloquear `shield.glb` manteve o conjunto procedural da patrulha e dispensou os três modelos do 0 A.D. Bloquear `UAL1_leve.glb` manteve os corpos procedurais e o braço de Nikos subiu ao votar.
- Em renderização controlada, a silhueta alterou zero pixels quando Nikos estava visível e apareceu quando uma parede o encobriu.
- Nas capturas anteriores ao ajuste posterior, o piso visual da Panatenaica encobria parte dos pés de alguns NPCs. A patrulha segue sobre a faixa da via, cujo desenho fica 0,14 u acima do terreno usado por `groundY` nesses pontos. Essa diferença já existe em `1b2e5e0`.
- O Three.js apresentou avisos de material Lambert com `flatShading` e de UVs personalizados em `KHR_texture_transform` também na execução anterior às alterações. Teste em celular e com teclado físico não executado.

Panatenaica na Ágora — ajuste posterior: a faixa desenhada passou de 0,14 u para 0,005 u acima do terreno no trecho da patrulha, com transição nas extremidades. A altura usada pela lógica dos personagens, as rotas e os colisores continuam os mesmos.

## Cerâmica e decoração (D-055, 01/12/2026)

Chrome automatizado em 1366 × 768. Os cinco vasos de bancada têm texturas. Ânfora decorativa e prensa aparecem na cena pelo carregamento embutido. O grupo dos vasos da oficina fica visível de perto, com três malhas agrupadas. Verificado também o acesso caminhável ao cambista depois do remapeamento da barraca de queijo e mel. Capturas da bancada do mercado e da prateleira da oficina conferidas.

## Mercadorias e vaso salvo (D-056, 01/12/2026)

No Chrome automatizado, os 11 GLBs de alimentos novos nas barracas foram requisitados. Dois vasos sucessivos renderam só três óbolos. Após recarregar a página e clicar em Continuar, o último vaso (kílix, escolha por figuras vermelhas) voltou à prateleira, com saldo de 15 e a luz do forno presente.

## Acrópole e Teatro de Dioniso (D-057, D-058, 02/12/2026)

Novo `tests/acropole-teatro.js` (26 verificações): quatro cartões da Acrópole, oração a Atena (só depois de Zeus, uma vez), acesso à Acrópole só pelos Propileus (busca de caminho com a rampa bloqueada: 0 células do alto), teatro dentro da pegada da Planta C, fileiras, colisões, escada central, personagens, coro em roda, corte à distância, ator que conversa e a peça do começo ao fim (8 telas, gestos, câmera parada, Nikos escondido, pergunta, volta) e repetição. Resultado: 26 de 26 no navegador embutido do app (1366 × 768). `tests/fumaca.js`: **233 de 233** no mesmo navegador (o ponto "longe" dos selos foi movido 30 u para oeste, porque o ator do teatro fica a 43 u do Partenon). Contagens atualizadas para 52 cartões, 10 conversas, 54 lugares gravados e 16 selos, e a busca de alcance estendida até o teatro. Celular físico segue pendente.

## Acrópole, Teatro e Ágora mais vivos (D-059, 02/12/2026)

Navegador embutido do app (Chromium), servidor `python -m http.server 8765`, `jogo.html#teste`, página recém-aberta, janela emulada 1366 × 768.
- `tests/fumaca.js`: **233 de 233**.
- `tests/acropole-teatro.js`: **31 de 31** (26 anteriores + 5 novas: peças do D-059, ninguém novo a menos de 1,2 u do alcance de cartão ou conversa, área ritual sem colisor, Ágora com ≥ 190 pessoas e 65 andando, passantes nunca dentro de parede ou prédio em 20 × 60 quadros).
- Durante o trabalho o fumaça acusou o cartão da peça inalcançável (a lamparina do teatro fechava o párodo); corrigido antes da rodada final.
- Contagem da Ágora (paradas na caixa x −80…10, z −62…18, mais todas as que andam): antes 73 + 45 = 118; depois 131 + 65 = 196.
- Custo de desenho (`tests/custo.js`, 1 rodada, mediana de 30 × render + `gl.finish`; NÃO é FPS; oscila ± 2 ms entre rodadas), antes → depois (ms / chamadas): ágora centro olhando o mercado 17,1 / 809 → 18,8 / 1170; vista geral sudeste 15,8 / 872 → 18,9 / 1205; Bouleutério 16,5 / 517 → 20,4 / 586; Tholos 17,0 / 553 → 21,0 / 718; estoas do norte 11,5 / 164 → 12,9 / 229; fonte 12,3 / 174 → 12,5 / 174; acrópole, sacerdotisa 12,8 / 510 → 14,0 / 524; acrópole, altar 15,4 / 776 → 16,2 / 894; Erecteion (sul) 10,0 / 508 → 14,7 / 554; Via Sagrada 8,2 / 248 → 12,9 / 397. O corte a 55 u das pessoas paradas novas baixou a vista geral de 1410 para 1205 chamadas.
- Verificado a olho, pela câmera do jogador: mercado e centro da Ágora, canteiro do Erecteion (o anel do cartão fica livre), sacrifício no altar, Propileus com Atena Hígia, estelas e lamparinas, tambores na muralha norte (câmera de depuração) e a vendedora do teatro.
- **Não medido:** FPS real (painel em segundo plano), notebook escolar, celular, teclado físico.

## Ágora: textos e setores do mercado (D-060, 02/12/2026)

Navegador embutido do app (Chromium), `jogo.html#teste`, página recém-aberta, janela emulada 1366 × 768.
- `tests/acropole-teatro.js`: **31 de 31** (inclui: nenhuma pessoa nova a menos de 1,2 u do alcance de cartão ou conversa; Ágora com ≥ 190 pessoas).
- `tests/fumaca.js`: **233 de 233** (página recém-aberta, depois da mudança da barbearia).
- Pessoas paradas do `MULTIDAO`: 58 → 71.
- Verificado a olho (câmera do jogo e vista de cima): livros, perfumes, tecidos, barbearia e roda do mapa da Sicília. A barbearia estava escondida atrás da Casa da Moeda na primeira versão e foi mudada para perto do Pórtico de Zeus. A sapataria, o fiscal e o adivinho não foram olhados de perto.
- **Não medido:** FPS real, custo de desenho (`tests/custo.js`), notebook escolar, celular.

## Ágora: marcos (D-060, etapa 3, 02/12/2026)

Mesmo ambiente (navegador embutido, `jogo.html#teste`, página recém-aberta, 1366 × 768).
- `tests/acropole-teatro.js`: **31 de 31** (inclui: passantes nunca entram em muro ou prédio com os colisores novos).
- `tests/fumaca.js`: **233 de 233**.
- Verificado pela câmera e por vista de depuração: os quatro quadros e os escudos no Pórtico Pintado; Grande Dreno e estelas do Bouleutério; altar de Afrodite e plátano junto ao Erídano. Câmera com Nikos de costas para um plátano: antes (copa baixa) metade da tela verde; depois (copa alta) só o tronco, como uma coluna. Os horoi e as estelas da Estoa Real não foram olhados de perto.
- **Não medido:** FPS real, `tests/custo.js`, notebook escolar, celular.

## Ágora: Strategeion (D-060, 02/12/2026)

Mesmo ambiente (navegador embutido, `jogo.html#teste`, página recém-aberta, 1366 × 768).
- `tests/fumaca.js`: contagens atualizadas para 53 cartões e 55 lugares gravados (antes 52 e 54). Resultado: **233 de 233**.
- `tests/acropole-teatro.js`: **31 de 31**.
- Verificado pela câmera de depuração: prédio, alpendre, porta, estela, os dois generais e o anel do cartão. Ponto do cartão em chão livre, sem outro cartão ou conversa a menos de 10 u.
- **Não medido:** FPS real, `tests/custo.js`, notebook escolar, celular.

## Teatro: templo, Odeão e cartões (D-060, etapa 4, 02/12/2026)

Mesmo ambiente (navegador embutido, `jogo.html#teste`, página recém-aberta).
- `tests/acropole-teatro.js`: **31 de 31** (inclui a distância entre pessoas e anéis de cartão).
- `tests/fumaca.js`: contagens atualizadas para 56 cartões e 58 lugares gravados. Resultado: **233 de 233** (1366 × 768).
- Pontos dos três cartões em chão livre, sem anel encostando em outro cartão ou conversa. Visto pela câmera: templo com degraus, colunas e frontões; Odeão com pórtico e telhado em pirâmide; anéis dos cartões.
- **Não medido:** FPS real, `tests/custo.js`, notebook escolar, celular.

## Oficina do armeiro no Cerâmico — 02/12/2026

- Chrome headless com Playwright, WebGL por SwiftShader e viewport de 1366 × 768. Protótipo local aberto em `jogo.html#teste`; Three.js carregado de cópias locais. O navegador usou fontes de fallback por falha de DNS.
- O teste focado confirmou uma única instância do modelo e um cartão, com os três colisores (edifício, bigorna e forja) no novo local. O teste amostrou as vias das Oficinas e do bairro oeste, percorreu o acesso até o cartão com o motor de colisões e verificou a posição dos dois artesãos.
- Com Enter e botões do diálogo, o teste montou as seis peças, respondeu à questão do preço, chegou ao desfecho sobre a frota, fechou a atividade e confirmou o retorno ao passeio e o registro da descoberta. Inspeção visual das capturas antes, depois e durante a atividade também concluída.
- Suíte de fumaça do protótipo com renderização ativa durante o teste: 234 de 234 passaram, sem falhas nem exceções JavaScript registradas pela suíte.

## Acrópole: Brauronion e três cartões (D-060, etapa 5, 02/12/2026)

- Chrome headless com Playwright, WebGL por SwiftShader e viewport de 1366 × 768. Inspeção de quatro capturas: recinto, Estelas, Sacrifícios e Construção do Erecteion.
- `tests/acropole-teatro.js`: **36 de 36**. Conferidos acesso a pé desde a Ágora, entrada e pátio caminháveis, colisão dos muros do Brauronion, ausência de sobreposição dos anéis, abertura e leitura dos três cartões. O acesso à Acrópole continua restrito aos Propileus, e os testes do Teatro seguem passando.
- `tests/fumaca.js`: **233 de 234** na etapa 5 e **233 de 234** na base `11787e8`, sem erros de JavaScript e com a mesma única falha no encerramento da oficina de cerâmica. As duas execuções comparáveis usaram simulação sem desenho contínuo. A etapa 5 também deu 233 de 234 na rodada com desenho ativo. A falha existente não foi corrigida neste escopo.
- `git diff --check` passou. Planta C v1.6 e jogo estável sem alterações.

## Encerramento da oficina de cerâmica (02/12/2026)

- Reprodução no Chrome automatizado, concluindo a atividade pelos controles do jogo. O diálogo fechava, Nikos era liberado, o vaso aparecia na prateleira e a interação mudava para «Ver o seu vaso na prateleira». A argila reaparecia no torno ao atualizar a cena perto da oficina. Ao sair e voltar, reaparecia de novo.
- Causa confirmada: a ocultação por distância escrevia na mesma propriedade de visibilidade usada pela atividade para esconder a argila consumida. A distância passou a controlar o grupo que contém a argila. O estado da argila continua controlado pela atividade.
- A verificação de fumaça agora simula quadros após o encerramento e após sair e voltar à oficina. Chrome headless com Playwright e SwiftShader em 1366 × 768, com desenho contínuo suspenso durante as suítes. `tests/fumaca.js` **234 de 234**, sem exceções. `tests/acropole-teatro.js` **36 de 36**. A falha anotada na seção anterior está resolvida.

## D-061 — Revisão da etapa 5 da Acrópole (02/12/2026)

- Referência local em `5273eb3`, antes da revisão: fumaça **234/234**, Acrópole e Teatro **36/36**. Os números históricos **233/233** e **31/31** correspondem a uma configuração anterior. A base local já incluía a etapa 5 e a regressão da oficina.
- Depois da revisão: fumaça **234/234**, Acrópole e Teatro **37/37**. A nova verificação confere a malha do recinto e a cobertura em `OCLUSORES`. A verificação de cada cartão agora anda pelo motor de movimento na aproximação final, abre o diálogo e confere o registro de leitura. A busca de caminho desde a Ágora, a colisão dos muros e a entrada livre continuam cobertas.
- Contagens de conteúdo preservadas: 59 cartões e 61 lugares gravados. Não houve quarto cartão.
- Na cena com o recinto temporariamente omitido em memória, amostrei a área x 36–48 e z 87–95 em grade de 0,5 u. Todos os pontos permitiam ficar de pé. A área não interceptou estradas da Planta C. A distância mínima amostrada ao eixo do rio foi 167,2 u e a folga ao anel mais próximo, 4,8 u.
- Chrome automatizado com Playwright e SwiftShader em 1366 × 768. Inspeção das capturas da etapa no navegador. FPS e custo de desenho: não medidos.

## D-062 — Ginásio da Academia (03/12/2026)

- Painel de navegador do aplicativo Claude (Chromium), viewport 1366 × 768, painel oculto durante a suíte. `tests/fumaca.js` **238 de 238** (234 anteriores + 4 novas: montagem sem escudos e ciprestes, prédio que bloqueia com palestra e pista livres, frente para o fim da estrada da Academia, rota a pé da estrada até a frente, a palestra e a pista com a câmera vigiada).
- Inspeção visual por captura: chegada pela estrada na câmera do jogo e vista elevada da Academia.
- Não executados: `tests/acropole-teatro.js` (área não tocada), FPS e custo de desenho, notebook escolar, teclado físico e celular.

## D-062 — Capturas, console e custo (03/12/2026, segunda rodada)

- Ferramenta: Playwright + Chromium headless com WebGL por software (SwiftShader), 1366 × 768, fora do repositório. «Antes» = commit b846698 (sem ginásio); «depois» = commit atual. Mesma câmera, mesma janela, mesma qualidade. Capturas: `docs/img/academia-antes-chegada.png`, `academia-depois-chegada.png`, `academia-antes-fachada.png`, `academia-depois-fachada.png`.
- **Chamadas de desenho e triângulos (chegada pela estrada):** 80 → 86 chamadas; 366.923 → 385.098 triângulos (+18.175, não os ~5.311 esperados: o corredor ganhou também bosque e gente na D-063 entre as duas versões). Fachada: 81 → 88 chamadas; 366.925 → 385.184.
- **Tempo de desenho em SwiftShader (só relativo, NÃO é FPS):** 17,6 → 29,4 ms (chegada) e 20,3 → 25,6 ms (fachada), com muita oscilação.
- **Console:** nenhum erro. Avisos que já existiam antes: `flatShading` no MeshLambertMaterial e `KHR_texture_transform` do GLTFLoader. Nenhum arquivo ausente (nenhuma resposta 4xx).
- **Fumaça: 237 de 238.** Falhou «Passantes do Cerâmico: andam pelas estradas (pelo menos 7 de 10 saíram do lugar)»: saíram 6 de 10, nenhum entrou em muro, rio, fosso ou casa. É do Cerâmico, não da Academia; provável efeito do desenho por software muito lento, **mas não foi investigado nem repetido no Chrome com GPU**. A suíte tinha dado 238 de 238 no registro anterior.
- **Não medido:** FPS real em notebook escolar (GPU de verdade); ginásio carregado em rede lenta; memória de GPU.

**Correção (03/12/2026):** a falha dos passantes do Cerâmico era do teste, não do jogo nem da placa de vídeo. Ele media quanto cada passante terminou longe de onde saiu, e quem anda até o fim do trecho e volta termina perto do início. Agora mede a maior distância percorrida durante os 40 s simulados. Os 8 passantes andam entre 4 e 46 u. Fumaça: **238 de 238** (1366 × 768). A frase «provável efeito do desenho por software» acima fica superada.

## D-064 — Flora do corredor (03/12/2026)

- Playwright + Chromium com WebGL por software (SwiftShader), 1366 × 768, fora do repositório. Antes = commit f161837; depois = árvore de trabalho. Mesma câmera, escala e qualidade. Capturas em `docs/img/flora-antes-*.png` e `flora-depois-*.png` (saída do Dípilo, meio da estrada, chegada), `flora-comparacao-0ad.png` (as peças lado a lado) e `livro-creditos.png`.
- **Fumaça: 240 de 240** (238 anteriores + 2 novas: flora montada e instanciada; nada no leito, na saída do Dípilo nem na frente da fachada). Inclui os percursos a pé de Nikos pela estrada da Academia, até a fachada, a palestra e a pista, com câmera vigiada (sem travar em quinas, sem teletransporte).
- **Custo (chamadas / triângulos), antes → depois:** saída do Dípilo 203 → 206 / 462.861 → 465.761; meio da estrada 109 → 112 / 401.530 → 404.430; chegada 86 → 89 / 385.098 → 387.998. Ou seja, +3 chamadas e +2.900 triângulos (6 × 268 + 17 × 76), como calculado.
- **Console:** nenhum erro nem aviso novo; nenhum arquivo ausente (nenhuma resposta 4xx). Carregamento dos dois GLB no GLTFLoader r128: sem aviso.
- **Não medido:** FPS em notebook escolar (**PENDENTE**; o professor não quer medir agora; nada aqui declara desempenho aprovado), tempo de carga em rede lenta, memória de GPU. O percurso a pé foi simulado por código com teclado simulado; não houve teste com pessoa nem em celular.

## Revisão do Teatro — D-065 (04/12/2026, branch `nikos-2-teatro`)

- Painel do navegador do aplicativo Claude (Chromium), viewport 1366 × 768, base `f587050`, página recém-aberta e salvamento do protótipo limpo antes da fumaça.
- **Antes da correção:** `tests/fumaca.js` **240 de 240**; `tests/acropole-teatro.js` **37 de 37** (o registro anterior dizia 36; a contagem atual da base é 37). Com o teste novo: **37 de 38** — a câmera entrou no templo (lado leste) e no Odeão (lados norte e sul).
- **Depois da correção:** `tests/acropole-teatro.js` **38 de 38**; `tests/fumaca.js` **240 de 240** (a fumaça não muda de contagem: o teste novo está no arquivo do teatro). Console sem erros.
- Conferido também por script: os seis pontos do Teatro (cartões teatro, peça, templo, Odeão, vendedores e o ator) ficam em chão livre e são alcançáveis a pé a partir da Ágora; nenhum ator, espectador ou vendedor fica dentro de colisor.
- Não testado: teclado físico, celular, FPS em notebook escolar (painel do navegador não serve para FPS, NIK-008).

## Coro de 15 — D-066 (04/12/2026, branch `nikos-2-teatro`)

- Mesmo ambiente da D-065. Antes da correção, com o teste pedindo 15: `tests/acropole-teatro.js` **37 de 38** (o jogo tinha 12). Depois: **38 de 38**. `tests/fumaca.js` **240 de 240** (página nova, salvamento limpo; a contagem não muda).
- Numa rodada intermediária, o teste da câmera do templo (D-065) deu falha falsa: a câmera parou a 0,3 u da parede, em cima do degrau (dentro da folga do colisor). O teste passou a medir o corpo do prédio; os casos de antes da D-065 (câmera a 3,9 u, 2,7 u e 4,4 u dentro do prédio) continuam sendo pegos.
- Conferido em tela: na peça, Hécuba ajoelhada continua visível no meio do coro.

## Frases do teatro — D-067 (04/12/2026, branch `nikos-2-teatro`)

- Mesmo ambiente. Com o teste novo e o texto antigo: `tests/acropole-teatro.js` **38 de 39**. Depois da troca: **39 de 39**.
- `tests/fumaca.js` **240 de 240** depois da troca (página nova, salvamento limpo).

## Plateia nos bancos — D-068 (04/12/2026, branch `nikos-2-teatro`)

- Mesmo ambiente (painel do navegador, 1366 × 768). Com o teste novo e o código antigo: `tests/acropole-teatro.js` **39 de 40** (2 pessoas fora da prancha, em (90,7; 116,7) e (87,5; 117,3)).
- Primeira versão da correção: 38 de 40 (sobravam só 7 pessoas de corpo inteiro); corrigido fazendo-as procurar banco livre na mesma fileira.
- Versão final: `tests/acropole-teatro.js` **40 de 40** (12 de corpo inteiro, 95 na multidão); `tests/fumaca.js` **240 de 240** (página nova, salvamento limpo). Console sem erros.
- Capturas antes/depois: `docs/img/teatro-plateia-perto-antes.jpg`, `-perto-depois.jpg`, `-cima-antes.jpg`, `-cima-depois.jpg`.

## Cartão da palestra da Academia — D-069 (05/12/2026, branch `nikos-2-paridade`)

- Painel do navegador, 1366 × 768, base `79ffb6e`, página nova e salvamento limpo. Primeira rodada: `tests/fumaca.js` **237 de 240** (três esperas do próprio teste, não do jogo).
- Ajustes no teste, sem enfraquecer nada: cartões 59 → 60; descobertas gravadas 61 → 62; a área do teste "dá para chegar andando a todo cartão" começava em x = −200 e a palestra está em x = −266, então foi ampliada para cobrir a Academia.
- Depois: `tests/fumaca.js` **240 de 240**. O ponto do cartão é chão livre e o cartão abre com o texto novo.
- Não testado: teclado físico, celular, FPS em notebook escolar.

## Gente da Academia — D-070 (05/12/2026, branch `nikos-2-paridade`)

- Painel do navegador, 1366 × 768, base `bacc979`, página nova e salvamento limpo. `tests/fumaca.js` **240 de 240**; console sem erros.
- Conferido por script: as 12 pessoas na área da palestra (10 novas e 2 já existentes) estão em chão livre (`canStand`). Visto em tela: lutadores animados e jovens sentados no gramado do bosque.
- Não testado: teclado físico, celular, FPS em notebook escolar; posição final dos lutadores depois de afastados só foi coberta pela fumaça, não vista em tela.

## Cinco peças do 0 A.D. — D-072 (05/12/2026, branch `nikos-2-paridade`)

- Painel do navegador (Chromium com SwiftShader, sem GPU real), 1366 × 768, página nova. `tests/pecas-0ad.js` **28 de 28** (peças carregadas; colisão ativa sem modelo, com carregador que falha; nada sobre via, rio, fosso, quarteirão, região consolidada, parcela rural, reservas nem a 1 u de colisor alheio; nada flutuando nem enterrado; sem erro de console). `tests/fumaca.js` **240 de 240**. Console sem erros. `jogos/nikos` sem diferença contra `e50a94a`.
- **Antes/depois no mesmo lugar** (mesma cena, câmera, pessoas e gráficos; só o grupo das peças oculto ou visível). Chamadas de desenho e triângulos visíveis (`renderer.info`). Fotos: `img/pecas0ad-antes.png` e `img/pecas0ad-depois.png`.

| Pose | Chamadas antes → depois | Triângulos antes → depois |
|---|---|---|
| Santuário pequeno, Ágora norte, perto | 99 → 106 | 375 375 → 382 406 |
| Santuário pequeno, Acrópole oeste, perto | 136 → 143 | 397 364 → 401 226 |
| Santuário redondo, Ágora norte, perto | 680 → 687 | 528 024 → 535 055 |
| Santuário redondo, Acrópole sul, perto | 76 → 83 | 370 068 → 380 703 |
| Armazém leste-norte, perto | 389 → 395 | 484 345 → 491 703 |
| Armazém leste-sul, perto | 93 → 99 | 400 354 → 414 506 |
| Armazém sul, perto | 76 → 83 | 370 104 → 380 739 |
| Sítio, perto | 647 → 657 | 498 730 → 503 174 |
| Curral, perto | 649 → 659 | 498 786 → 503 230 |
| Sítio, a 130 u (só bloco) | 80 → 87 | 348 084 → 351 946 |
| Curral, a 130 u (só bloco) | 79 → 80 | 348 072 → 348 180 |
| Controle (casa de Nikos, sem peças à vista) | 418 → 417 | 489 868 → 488 435 |

Poses "meio" (70 u) e "longe" (130 u) dos demais sítios estão em `cmp2/medidas.json` da sessão e seguem o mesmo padrão: de 0 a +8 chamadas. A diferença de ±1 no controle vem das pessoas animadas, não das peças.
- **Não medido:** FPS (sem GPU real; NIK-008), celular, teclado físico, notebook escolar. Ainda sem conferência visual em tela de cada peça de dentro do jogo em horário de noite.

### Depois de juntar com o GitHub (06/12/2026, sobre `4c12d47` + D-072)

Mesmo ambiente (Chromium SwiftShader, 1366 × 768, página nova): `tests/pecas-0ad.js` **28 de 28**; `tests/fumaca.js` **240 de 240**; `tests/academia-sagrado.js` **20 de 20**; `tests/acropole-teatro.js` **40 de 40** (uma primeira rodada deu tempo esgotado ao carregar a página e passou na repetição, sem mudar nada). Console sem erros. `tests/custo.js` não foi rodado (mede custo, não regressão).

## Quarteirões-piloto residenciais — D-074 (06/12/2026, branch `nikos-2-residencial-pilotos`)

- Chrome automatizado (Playwright, SwiftShader, sem GPU real), 1366 × 768, páginas novas, Three.js r128 local. **Experimental: nada disto substitui a avaliação do professor.**
- `tests/residencial.js` **28 de 28**: 14 casas (4 no 019, 3 no 065, 7 no 067) e 3 implantações carregadas sem falha, só de `modelos/residencial`; cantos de cada lote dentro do polígono da Planta C (tolerância 5 cm); nenhum ponto de terreno sob uma casa acima do piso (nada enterrado); lotes só se tocam na parede compartilhada (até 0,45 u); nenhum cartão, conversa, local ou pegada da Planta C dentro dos três quarteirões; telhado some e volta; caminhadas reais com o teclado (portas das casas H03/H04/H06, degraus da casa rica, portão aberto do 019, portas e portões fechados, ruas de ponta a ponta, miolos privados fechados); alcance do pátio interno das cinco casas de interior previsto; console sem erro.
- Regressões: fumaça **250 de 250** (a lista de origens de GLB aceita agora `modelos/residencial`), pecas-0ad 28/28, acropole-teatro 40/40, academia-sagrado 20/20. Com `?semresidencial`: fumaça 250/250 e pecas-0ad 28/28. `?inicio=019|065|067` abre em chão livre, sem erro. Observação: `pecas-0ad` com espera de 3 s falhou 2 de 28 (as peças do 0 A.D. carregam mais devagar com as casas carregando junto); com 15 s passa 28/28 (corrida de tempo, não de lógica).
- Capturas em `img/residencial-pilotos/` (21 imagens 1366 × 768: aéreas, nível dos olhos, rua, junções, relevo, pátios).
- **Custo (SwiftShader, só relativo):** chamadas de desenho +60 a +210 por vista (ex.: 067 rua comercial 130 → 252; 065 rua 711 → 916); triângulos +35 mil a +100 mil (cerca de +65 mil em média); tempo de desenho em software +10% a +50%, com muito ruído. Geometrias na memória 667 → 998. Nenhuma otimização aplicada (adiada).
- **Não testado:** FPS real em GPU, notebook escolar e celular; teclado físico com a janela visível; cômodos internos (não são percorríveis); aprovação visual e urbana do professor; noite/dia nas casas novas.

## Interiores dos pilotos residenciais — D-075 (06/12/2026, branch `nikos-2-residencial-pilotos`)

- `tests/residencial-interiores.js` **52 de 52** (`?inicio=067`, 1366 × 768): para cada uma das 16 casas, busca em grade de 0,2 u andando como Nikos (mesmo raio e colisões, sobe no máximo 0,45 u por passo) a partir da rua: todo cômodo do térreo, todo degrau e todo pedaço do sobrado alcançável (100% em todas); caminhada real com o teclado até o cômodo mais fundo ou o andar de cima (telhado escondido, sobrado certo, câmera abaixo de 55°) e volta à rua sem prender.
- `tests/residencial.js` **28 de 28** (H01_A agora entra; as duas casas do 019 conferidas dentro do recorte de lote da Planta C).
- Fumaça **249 de 250**: a única falha é `favicon.ico` 404, pedido automático do navegador ao servidor local; aparece igual com `?casasv1` e `?semresidencial` (não vem desta mudança).
- Carga com `?inicio=019` (servidor local): jogo pronto em ~3,1 s, casas dos pilotos em ~5,1 s. Os GLBs do 0 A.D. (~23 MB: casas, bairros, ágora, campo, ferreiro) baixam juntos no início, ~1,5 s cada; as casas revisadas (0,4–0,8 MB) só depois que o jogo abre. Só medido, sem otimizar.
- Não testado: FPS real em aba visível, celular, `pecas-0ad`, `acropole-teatro` e `academia-sagrado` nesta rodada.

### Integração em `nikos-2-paridade` (06/12/2026)
Na branch integrada: interiores 52/52, residencial 28/28, acrópole-teatro 40/40, academia-sagrado 20/20, peças do 0 A.D. 28/28 (com a espera de 15 s da D-074; com espera curta, 26/28 pela mesma corrida de tempo já registrada), fumaça 249/250 (só `favicon.ico` do servidor local). Jogo aberto no navegador da área de trabalho com `?inicio=065`: 13 casas revisadas carregadas, console sem erro. Custo de desenho não remedido (servidor compartilhado instável na hora); RES-08 segue aberta.

## Quarteirão experimental block_022 — D-076 (06/12/2026, branch `nikos-2-quarteirao-experimental`)

- Navegador do app (Chromium), 1366 × 768, páginas novas. **Experimental: nada disto substitui a avaliação do professor.**
- `tests/fumaca.js` **259 de 259** no modo normal e **259 de 259** com `?quarteirao=novo` (250 de antes + 9 novas). A página roda num modo; o outro abre num iframe invisível; a falha de carga é simulada com `?q022falha` (só com `#teste`). As novas, itens do pedido: (a) com o novo, o bloco antigo sai da cena, da câmera e da colisão e as casas entram; (b) GLB falhou → bloco antigo inteiro (malha visível, oclusores, colisor) e nada do novo; (c) nenhum ponto do quarteirão fora da viela é caminhável (grade de 0,25 u, menos recuos de fachada a até 0,9 u da borda) e andar da rua contra o quarteirão por 8 lados não entra; (d) viela e largo caminháveis e percorridos a pé da margem ao fundo; (e) a Panatenaica (Dípilo–Ágora, a cada 1 u, 347 pontos) e o entorno do quarteirão (grade de 0,5 u) caminháveis nos mesmos pontos nos dois modos; (f) porta 2,1–2,4, peitoril 1,0–1,3, beiral do térreo 3,0–3,4 e do sobrado 5,8–6,5 nas seis casas, com o arquivo de medidas conferido contra os GLBs servidos; (g) com `?quarteirao=antigo`, estado anterior. Mais duas confirmam que os iframes abriram.
- Rodada só da parte do quarteirão: `const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); const p = []; await t.testarQuarteirao022((n, c, i) => (p.push({ n, ok: !!c, i }), c)); p`.
- Falha real de carga também testada à mão (um GLB renomeado): bloco antigo visível, colisor `block:block_022` presente, nenhum colisor `q022`.
- **Custo (navegador do app, só relativo):** na vista da margem em frente ao quarteirão, chamadas de desenho 107 (antigo) → 141 (novo, malhas juntadas; 254 sem juntar); triângulos 404 mil → 477 mil (+72 mil); raio da câmera 0,1 ms. Tempo por quadro entre 16 e 23 ms nos dois modos, sem diferença mensurável (NIK-008: sem FPS real).
- Capturas em `img/quarteirao-022/` (01 rua na altura dos olhos, 02 Nikos junto à porta da loja, 03 aérea, 04 antes e depois, 05 Casa de Nikos e quarteirão, 06 tabela de alturas).
- **Não rodados nesta tarefa:** `residencial.js`, `residencial-interiores.js`, `pecas-0ad.js`, `acropole-teatro.js`, `academia-sagrado.js` (o quarteirão não toca nos pilotos; `cidade.js` só muda com `?quarteirao=novo`). Não testado: FPS em GPU real, notebook escolar, celular.

## Atena Prómacos · D-077 (06/12/2026)

- Blender 4.5.17 LTS com MCP: importação, inspeção e exportação. GLB final com 50.084 triângulos, pedestal de 4 × 4 × 2 unidades, conjunto de 8,987 unidades de altura e JPEG 1024² embutido. O SHA-256 do original foi conferido após o trabalho. O `.blend` foi reaberto no Blender para renderizar as duas cenas.
- Playwright e Chromium em 1366 × 768, Three.js r128: o GLB é carregado e ocupa o ponto (43, 24, 67). Um único colisor retangular bloqueia as quatro faces a 2,2 unidades do centro, com chão caminhável a 3,2. Nikos se move com W no atalho, para na aproximação ao pedestal, e pode circular pelos corredores. O raio da câmera é bloqueado pelo pedestal. Caminhos verificados entre os Propileus, Via Panatenaica, passagem do Erecteion, Grande Altar e acesso leste do Partenon. Cartão existente de Atena presente.
- GLB interrompido com HTTP 404 intencional: a representação procedural aparece e a colisão do pedestal continua ativa.
- `tests/acropole-teatro.js`: **40/40**. A suíte cobre cartões, oração, acesso à Acrópole e fluxo do teatro.
- Capturas de jogo com câmera posicionada no Playwright, incluindo antes/depois com o módulo original no mesmo enquadramento. O servidor e o CDN padrão responderam HTTP 200. Parte da automação serviu os arquivos do checkout diretamente no Playwright para contornar recusas intermitentes de conexões paralelas do servidor local.
- O jogo usa a iluminação da cena sem sombras projetadas pelo renderer. Desempenho em notebook escolar e celular não foi medido.
- Teste de fumaça: **259/259** na rodada final. A primeira rodada (258/259) apontou que a lista de GLBs permitidos ainda não incluía a estátua. A lista passou a aceitar exatamente o novo GLB previsto em D-077, sem abrir a pasta para outros arquivos.

## Via Panatenaica — D-078 (07/12/2026, branch `nikos-2-via-panatenaica`)

- **Ambiente:** Google Chrome sem tela (Playwright), renderização por software (SwiftShader), 1366 × 768, páginas novas, `jogo.html#teste`. Three.js r128 e `GLTFLoader` instalados de `three@0.128.0` (npm) e servidos no lugar da CDN, que a máquina de teste não alcança; o código do jogo não foi alterado para isso. Servidor local `python -m http.server` sobre a branch. **Experimental: nada disto substitui a avaliação do professor.**
- `tests/via-panatenaica.js` **24 de 24** (novo): malha única; seção de 13 vértices; Planta C intacta (35 pontos, largura 4, soma 583,5); eixo a até 0,01 u do traçado; alturas (+0,005 na praça, +0,14 fora, ombros +0,005); ombros com a cor do terreno desenhado (diferença menor que 0,02); contraste com o chão da praça de pelo menos 0,10; variação de tom; sem saltos de cor; textura 256 × 256 repetível; **+1 chamada de desenho** e no máximo 20 mil triângulos; Nikos pisa na altura certa; console sem erro.
- Regressões, mesma branch com a alteração: `fumaca.js` **259 de 259** (cerca de 7 minutos neste ambiente); `acropole-teatro.js` **40 de 40**; `academia-sagrado.js` **20 de 20**; `pecas-0ad.js` **28 de 28**; `residencial.js` **28 de 28**; `residencial-interiores.js` **52 de 52**.
- Achados durante o teste: (1) a primeira versão escreveu os triângulos com a face para baixo e a via saiu escura (normal invertida com dupla face); corrigido. (2) a cor do ombro foi inicialmente comparada com a função de cor do chão num ponto, que difere da malha do terreno (interpolada a cada 2 u) até 0,11 nas fronteiras de zona; agora o ombro usa a mesma interpolação do terreno e o teste compara com a malha desenhada.
- Capturas em `docs/img/via-panatenaica/` (comparacao-aerea_agora, rua_na_agora, fora_da_muralha, curva_norte).
- **Não testado:** FPS em GPU real, notebook escolar, celular, teclado físico; avaliação humana. `custo.js` não foi rodado. Em SwiftShader o custo é só relativo (chamadas de desenho e triângulos), não é FPS.
- **Base:** os testes acima rodaram sobre `c4cb8b8`. A paridade avançou para `a8e3ee4` (Atena Prómacos, D-077) antes de a D-078 ser reaplicada; o código da via aplicou sem conflito, mas **não foi rodada de novo a bateria sobre `a8e3ee4`**.

## D-084 — Mercado da Ágora sem barris (09/12/2026)

Three.js r128 no Edge headless. Comparação antes/depois da cena do jogo confirma a exclusão de 448 triângulos de 13 barris. A comparação confirmou os demais triângulos, atributos da malha, colisor, posição, acesso e cinco vasos expostos. Fumaça em `tests/fumaca.js`: **259/259**, incluindo compras na Ágora.

## 10/12/2026 — Etapa 2 · D-085 e D-079 sobre a paridade 7d6eb9d

Em Chrome de computador (1366 × 768, Three.js r128, WebGL por software), sete suítes de paridade somaram 451/451, como na Etapa 0. A suíte dos novos modelos acrescentou 20/20.

| Suíte | Etapa 0 | Etapa 2 |
|---|---:|---:|
| fumaca | 259/259 | 259/259 |
| acropole-teatro | 40/40 | 40/40 |
| academia-sagrado | 20/20 | 20/20 |
| pecas-0ad | 28/28 | 28/28 |
| residencial | 28/28 | 28/28 |
| residencial-interiores | 52/52 | 52/52 |
| via-panatenaica | 24/24 | 24/24 |
| novos-assets | Ausente na base | 20/20 |

A primeira rodada identificou que os altares bloqueavam os pontos de chegada dos quatro santuários, com um braseiro também na passagem. Após o ajuste, a reexecução de pecas-0ad e novos-assets confirmou quatro acessos livres, quatro altares e quatro braseiros carregados. Via Panatenaica foi executada após o ajuste. As demais suítes passaram antes desse ajuste localizado.

Inspeção no jogo: nove peças do campo carregadas fora das vias, bases conferidas, pontos caminháveis em volta da mesa e do poço e colisão no centro de ambos. O Livro mostrou os créditos dos dois lotes. A taverna modular abriu sem acessórios duplicados. Com HTTP 503 simulado, a reserva carregou os seis acessórios. A opção `?olival=antigo` carregou o modelo anterior. O Chrome registrou avisos gráficos e houve rodadas interrompidas por tempo de carregamento, repetidas com sucesso para as suítes afetadas. Celular e desempenho em notebook escolar seguem pendentes.

## 10/12/2026 — D-086 · Modelos isolados da Etapa 3

| Modelo | Rotas de circulação | Three.js r128 | Triângulos |
|---|---:|---|---:|
| Padaria e moinho | 6/6 | Aprovado | 14.724 |
| Estalagem | 29/29 (19 térreo + 10 superior) | Aprovado | 19.547 |
| Banhos públicos | 16/16 | Aprovado | 7.690 |

Os verificadores de circulação foram reexecutados em cópias temporárias e reproduziram os resultados da origem. Os três GLBs abriram em cenas isoladas no Chrome com todas as texturas e grupos esperados, sem erro WebGL ou exceção de console nas telas de 1280 × 780 e 480 × 800. O Edge encerrou durante a tentativa inicial. A repetição no Chrome usou os mesmos verificadores com troca apenas do executável em cópias temporárias.

O jogo abriu e foi conferido no Cerâmico. A taverna modular carregou, o acesso estava caminhável e nenhuma requisição foi feita aos novos modelos. Código, Planta C, missões, colisão e demais assets do jogo têm os mesmos arquivos da base `4b2a606`. A referência de 471 verificações é da Etapa 2. Nesta etapa foram reexecutados os testes isolados e a checagem de abertura e ausência de carregamento. Celular físico e notebook escolar seguem pendentes.

## 10/12/2026 — D-087 · Prévia jogável do Cerâmico

Chrome de computador, 1366 × 768, Three.js r128. As 28 checagens dirigidas passaram. Foram verificados os três acessos com movimento de teclado, os obstáculos e pisos internos, as rotas navegáveis a partir da entrada, o comportamento da câmera com as coberturas, a subida e a descida da escada e as rotas do andar superior da estalagem. O raio já usado pelos interiores residenciais liberou as passagens estreitas. A rodada dirigida registrou zero exceções.

| Regressão | Referência da Etapa 2 | Etapa 4 |
|---|---:|---:|
| Fumaça | 259/259 | 259/259 |
| Peças do 0 A.D. | 28/28 | 28/28 |
| Novos assets | 20/20 | 20/20 |

Os HTTP 404 da fumaça vieram da falha provocada pelo teste do quarteirão 022. Uma checagem adicional simulou HTTP 503 no GLB da padaria e nas medidas dos banhos. O jogo abriu, a taverna e a estalagem carregaram e as duas construções ausentes não deixaram colisores. As demais suítes da Etapa 2 não foram repetidas nesta rodada. Celular físico e notebook escolar seguem pendentes.

## 10/12/2026 — D-088 · Interior da Estoa de Zeus

Painel do navegador do app (Chromium, Three.js r128), branch `nikos-2-estoa-interior` sobre a paridade `78b8d7d`.

- Fumaça: **259 de 260** (259 de antes + 1 nova, "Estoa de Zeus: colunata e salão livres; paredes, bancos, colunas internas e da frente bloqueiam; piso do salão", que passou). Todas as checagens da Ágora passaram, inclusive "do centro da praça dá para chegar andando…", que agora inclui o salão da estoa. A única falha é a NIK-014 (cozinha da casa de Nikos, de 8 a 12 px). Ela falha conhecidamente em janela pequena, e o painel estava com 252 × 602 px na rodada final, porque o app desfez o tamanho de 1366 × 768. Essa checagem não passa por nenhum arquivo mexido aqui; falta repeti-la numa janela grande.
- Ajustes de teste: a estoa de Zeus saiu da checagem "bloqueiam em todo o lote" (agora se entra nela). Na checagem "nada flutua", os raios da estoa de Zeus passaram a bater no próprio modelo, porque a caixa invisível saiu. Os cantos são os do modelo (z −59…−41), já que o modelo nunca chegou ao fim norte do lote (−39).
- Andando com o teclado (`__nikos2.simular`): Nikos sobe os degraus (0 → 0,26 → 0,47 → 0,68), entra pelo vão entre colunas e para no banco do fundo. Câmera dentro do salão a ~3,5 u, sob as vigas. Com Nikos de frente para a parede do fundo, a câmera desvia da coluna da frente.
- A fachada é a mesma (foto da prancha). Nenhum furo no telhado (raios de cima, grade de 0,25 u). As pedrinhas da praça estão nos mesmos lugares. Console sem erros.
- `git diff --stat e50a94a -- jogos/nikos`: vazio.

## 11/12/2026 — D-089 · Exterior da Casa de Nikos

Painel do navegador do app (Chromium, Three.js r128), janela 1366 × 768, branch `nikos-2-casa-nikos-exterior` sobre a paridade `527cf3e`. Cada suíte numa página recém-aberta.

- Fumaça **260/260** (repetida na versão final); residencial 28/28; interiores residenciais 52/52; peças 0 A.D. 28/28; modelos novos 20/20; Acrópole e teatro 40/40; Via Panatenaica 24/24; Academia 20/20.
- Visibilidade de Nikos conferida por raio da câmera em 12 posições (rua, soleira, pátio, cozinha, quarto, tear, ruas ao norte, sul e oeste, longe): nem telhado nem fachada nova ficam na frente dele.
- Antes e depois nas mesmas câmeras em `img/casa-nikos-exterior/`.
- Não testado: celular, notebook escolar, FPS real.

## 11/12/2026 · Estoa Pintada (D-090)

- Jogo modular no Edge headless, 1390 × 820, WebGL por software e dependências Three.js r128. Saída de artefatos isolada.
- Antes e depois na mesma Ágora, com quatro quadros, grupo dos três escudos e cartão único. Caminhada até a fachada, limite do colisor, câmera, lote e colunas internas da Estoa de Zeus conferidos. Falha de carregamento simulada com reserva anterior e coordenadas originais das pinturas.
- Fumaça do jogo: suíte completa pendente. O teste dirigido da Ágora passou.
- Contadores de desenho na mesma pose: reserva anterior com 233 chamadas e 474.820 triângulos e Estoa nova com 241 chamadas e 542.312 triângulos. A amostra de tempo de quadro em SwiftShader foi insuficiente. Avaliação em dispositivo físico segue pendente.

## 11/12/2026 · Hefesteion e Estoa Real (D-091)

- Edge headless, 1366 × 820, Three.js r128 e SwiftShader. Modelos únicos nos lotes de 20 × 9 e 20 × 6 u, textura dos dois murais presente no jogo. Capturas do exterior e do interior e comparação com a paridade anterior.
- Percursos pelo teclado até a cela e o salão e volta à Ágora em primeira e terceira pessoa. A escada do Hefesteion reduziu o desnível do acesso para até 0,252 u por passo simulado em linha reta. Passados os testes de pisos, vãos, paredes e colunas.
- Com as duas URLs dos GLBs bloqueadas, o jogo manteve o edifício e as colisões anteriores em cada lote. Sem medição de FPS em dispositivo físico.
- Fumaça da revisão final: **267/267**. A câmera passou sobre as folhas abertas da porta sem cruzar a altura do colisor. A execução de referência em `2746788` teve **259/260**, com o teste antigo que exigia quatro malhas por estoa mesmo após a substituição da Estoa Pintada por um GLB.

## 11/12/2026 · Acabamento da Ágora (D-092)

- Fumaça **267/267** no Edge com Three.js r128. Percursos de ida e volta no Hefesteion e na Estoa Real em primeira e terceira pessoa. Maior diferença de altura num passo simulado de **0,252 u** e **0,23 u**, respectivamente.
- Cotejo antes e depois nas mesmas vistas. Calcário e reboco da Estoa Real clareados. Quatro texturas carregaram no Pórtico Pintado, com o grupo dos três escudos. O cartão abre Maratona em tamanho maior. Ao bloquear o arquivo de Maratona, o quadro anterior continuou visível e os três painéis restantes carregaram.

## 11/12/2026 · Acabamento interno do Bouleutério (D-093)

- Comparação em Three.js r128 com a paridade `fe62bdf`. A grade de 3.705 amostras de circulação, as entradas e as posições dos 14 personagens coincidiram com a referência. Teste pelo teclado do caminho a partir da praça até a ação **Ouvir o Conselho**, das quatro falas, do registro da cena e da volta ao passeio.
- Mesa testada com o GLB do 0 A.D. carregado e com requisição bloqueada. Na falha, a mesa procedural aparece no lugar e a matriz de circulação permanece igual. Na vista geral comparada, o contador passou de 1.558 a 1.559 desenhos e acrescentou 1.148 triângulos. Desempenho em dispositivo físico ainda precisa ser medido.
- Fumaça da revisão final no Edge: **267/267**.

## 12/12/2026 · Bouleutério e Estoa Pintada (D-094)

- Edge e Three.js r128. Na base `5faa20e`, o jogador era barrado pelo lote inteiro na Estoa Pintada e na Estoa Sul. Na revisão, o percurso dirigido entrou pela colunata da Estoa Pintada, chegou aos quatro painéis e voltou pela mesma passagem. A parede dos fundos continuou bloqueando o jogador.
- As 3.705 amostras de circulação e as posições do elenco do Bouleutério coincidiram com a base. O teste de jogo entrou pela colunata, abriu **Ouvir o Conselho**, avançou quatro falas e voltou ao passeio. As vistas internas verificaram o teto opaco com vigas e o novo acabamento.
- Fumaça final: **268/268**, incluindo acesso à Estoa Pintada e mudança de opacidade do teto do Bouleutério conforme a posição da câmera.

## 13/12/2026 · Tiranicidas (D-098)

- Chrome sem janela, 1366 × 768, Three.js r128. Capturas do monumento por cinco lados e na câmera do jogo, comparadas com a prancha.
- Fumaça: **282 de 283**. A única falha é o `favicon.ico` 404 do servidor local, já registrada antes. Expectativas mudadas por causa da prancha: o GLB novo entrou na lista de arquivos autorizados, o pedestal tem 0,8 u (o teste pedia pelo menos 1 u) e a malha de bronze do grupo antigo saiu (fica só a de Zeus).
- FPS em aparelho físico não medido.

## D-109 e D-110 — Partenon sem botão de visita e caminho até a porta leste (14/12/2026)

Chromium sem janela, 1366 × 768, Three.js r128: `partenon` 30 de 30; `erecteion` 8 de 8; `acropole-teatro` 40 de 40; `fumaca` 283 de 283. Não testado: celular, computador da escola e FPS.

## D-111 — Zeus Libertador e o altar (15/12/2026)

Chrome sem janela, 1366 × 768, Three.js r128: `fumaca` 283 de 283. A verificação da estátua de Zeus foi refeita para o modelo novo (malha única com textura e relevo, só perto, mesmo lugar e mesma colisão), e o GLB entrou na lista de arquivos autorizados. Capturas antes e depois em `img/zeus-agora/`, inclusive com a oferenda acesa. Não testado: celular, computador da escola e FPS.

## D-112 — Chão do alto da Acrópole (15/12/2026)

- Antes e depois numa grade de 43.065 pontos (x 0 a 130, z 42 a 124, a cada 0,5 u): altura do chão, inclinação e "pode pisar" iguais em todos. Colisões: 2.512 antes e depois.
- Suítes, cada uma em página recém-aberta: `partenon` 30 de 30; `erecteion` 8 de 8; `acropole-teatro` 40 de 40; `fumaca` 283 de 283.
- Uma vista do lado sul: 1.243 → 1.244 chamadas de desenho; 1.302.465 → 1.313.975 triângulos.
- Imagens: `docs/img/acropole-chao/`.
- Não testado: celular, computador da escola e FPS.

## D-113 — Muralha norte (15/12/2026)

- `acropole-teatro` 40 de 40; `fumaca` 283 de 283, cada suíte em página recém-aberta.
- `montanha-norte.glb`: 25.165 triângulos, 1.635 KB. `montanha-leste`, `sul` e `oeste`: SHA-1 iguais antes e depois.
- Imagens de perto e da Ágora: `docs/img/muralha-norte/`.
- Não testado: celular, computador da escola e FPS.

## D-114 — Grande Altar (15/12/2026)

- Grade de 43.065 pontos da Acrópole: altura, inclinação e "pode pisar" iguais antes e depois; 2.512 colisões nas duas versões.
- `acropole-teatro` 40 de 40; `fumaca` 283 de 283.
- Duas execuções do `fumaca` foram interrompidas pelo limite de tempo do roteiro de teste (o navegador fechado aparece como "Target crashed"); a suíte leva cerca de 4,5 min, então não usar limite menor que 10 min. Na comparação de abertura, 6 vezes sem a mudança e 5 com ela, nenhuma falhou antes do limite.
- Imagens: `docs/img/grande-altar/`.
- Não testado: celular, computador da escola e FPS.

## D-115 — Templo de Atena Nice (15/12/2026)

- Altura, inclinação e "pode pisar" em 43.065 pontos da Acrópole: nenhum diferente da versão anterior; 2.512 colisores nas duas.
- `acropole-teatro`: 40 de 40. `fumaca`: 283 de 283.
- Custo do templo com ele na tela: 9 a 12 desenhos por quadro e cerca de 50 mil triângulos.
- Não testado: celular, computador da escola e FPS.

## D-116 — Três bronzes da Acrópole (15/12/2026)

- Altura, inclinação e "pode pisar" em 43.065 pontos da Acrópole: nenhum diferente da versão anterior; 2.512 colisores nas duas.
- `acropole-teatro`: 40 de 40. `fumaca`: 283 de 283, com `bronzes.glb` na lista de autorizados.
- Com `bronzes.glb` bloqueado, as figuras simples aparecem sobre as bases.
- Não testado: celular, computador da escola e FPS.

## D-117 — Casa das arréforas (15/12/2026)

- 43.065 pontos da Acrópole: 291 mudaram, todos dentro da casa e do pátio (x 32,5–43,5; z 57–64). Colisores: 2.512 → 2.532.
- `acropole-teatro`: 45 de 45, com cinco testes novos (entrar a pé, paredes sólidas, pessoas e cartão, telhado que some, cartão registrado).
- `fumaca`: 283 de 283 (a conta de cartões passou de 61 para 62 e a de lugares descobertos, de 63 para 64).
- Custo olhando para a casa: 368 → 404 desenhos por quadro.
- Não testado: celular, computador da escola e FPS.

## D-118 — Santuário de Zeus Polieu (15/12/2026)

- 43.065 pontos da Acrópole: 446 mudaram, todos no recinto (x 94–108; z 60–73). Colisores: 2.532 → 2.555.
- `acropole-teatro`: 50 de 50, com cinco testes novos (entrada, sólidos, boi e pessoas, Via Sagrada livre, cartão).
- `fumaca`: 283 de 283 (cartões: 62 para 63; lugares descobertos: 64 para 65).
- Custo olhando para o recinto: 275 → 299 desenhos por quadro.
- Não testado: celular, computador da escola e FPS.

## D-119 — Ártemis Braurônia e cavalo de Troia (15/12/2026)

- 43.065 pontos da Acrópole: 776 mudaram, todos no santuário (x 31,5–49,5; z 86,5–99). Colisores: 2.555 → 2.573. Medido antes de tirar uma coluna do fundo.
- `acropole-teatro`: 57 de 57, com sete testes novos (entrada, pórtico inteiro a pé, sólidos, volta por fora, cavalo e pessoas, dois cartões).
- `fumaca`: 283 de 283 (cartões: 63 para 65; lugares descobertos: 65 para 67). Rodado antes de tirar a coluna e de ajustar uma frase do cartão das estelas.
- Custo olhando para o santuário: 344 → 371 desenhos por quadro; 880 mil → 941 mil triângulos.
- Não testado: celular, computador da escola e FPS.

## Conferência das branches da padaria e dos modelos novos; lista de arquivos dos testes (15/12/2026)

- `nikos-2-padaria-moinho` (`57021aa`) e `nikos-2-novos-assets-objetos-pessoas-animais` (`70287e6`): tudo o que é do jogo já estava na paridade (D-079, D-081, D-085 a D-087). Só nas branches ficam os GLBs originais, o gerador, o relatório, as fotos e os `.blend1`. Não apagar essas branches.
- O navegador guarda só 250 arquivos em `performance.getEntriesByType('resource')` e o jogo já carrega 280. `pecas-0ad` acusava falta de `bairros.glb` (27 de 28), e `fumaca` e `residencial` conferiam uma lista cortada. `jogo.html` agora aumenta o limite para 3.000 quando o endereço tem `#teste`; no jogo normal nada muda.
- Depois do conserto: `pecas-0ad` 28 de 28, `novos-assets` 20 de 20, `residencial` 28 de 28, `fumaca` 283 de 283 (já com a versão final da D-119).

## URB-02B — Verificação local do 056 (14/12/2026)

- Chrome headless com Three.js r128 e SwiftShader. Seis GLBs dentro do perímetro, sem interseção de envelopes e assentados na cota 0. Mantidos os 3 u reservados à viela e os acessos a ambas as ruas.
- Travessia norte–sul e sul–norte em primeira e terceira pessoa, pelo controle de caminhada do jogo, e troca pela tecla V. Prédio sem acesso ao interior na prova.
- Confirmados o modo padrão e a recuperação do prisma, colisor e oclusor ao bloquear o GLB H03_A.
- Suíte oficial com o 056 ativo: 283/283 testes no Chrome, incluindo construções, controles dos pilotos e do 022, interações e missões. Comparação dos prismas entre os modos confirmou as mesmas etiquetas e quantidades dos 102 colisores de outros blocos.
- Pendentes avaliação do professor, FPS, dispositivo físico e contrafluxo com NPCs.

## URB-02C — Fachadas do 056 (14/12/2026)

- Chrome/Three.js r128: quatro travessias da viela, ambas as câmeras e ambos os sentidos, percorridas pelo controle de caminhada. 4.420 pontos amostrados na faixa caminhável, nenhum bloqueado. Soleiras da loja e da oficina acessíveis.
- Q022 no modo padrão: 9/9 verificações, incluindo abertura do modo alternativo em iframe.
- Suíte oficial de regressão com a URB-02C ativa: 283/283 verificações. A reexecução dirigida do Q022 no modo padrão passou 9/9.

## URB-02DE — Comércio e circulação no 056 (14/12/2026)

- Oito travessias da viela pelo controle do jogo, em caminhada e corrida, nos dois sentidos e nas duas câmeras. Giros nas bocas, acesso e saída da loja e oficina, chegada e percurso diante do banco, colisões de recintos privados e mobiliário.
- 4.420 amostras da faixa caminhável livres. Dois cruzamentos com pedestres temporários por câmera, sem contato, e conferência de remoção.
- Chrome/SwiftShader, quatro câmeras fixas alternando os objetos na mesma cena: acréscimo de 4 a 6 chamadas e de 4.614 a 4.728 triângulos. Os tempos de software variaram conforme a vista e não são uma medição de FPS em hardware físico.
- Suíte oficial do Níkos 2.0 com a URB-02DE ativa: 283/283 verificações, incluindo construções, missões e Q022.

## URB-02FG — Vida cotidiana no 056 (15/12/2026)

- Chrome sem janela, Three.js r128, SwiftShader. Oito travessias da viela pelo controle do jogo (duas câmeras, andando e correndo, dois sentidos) com a mulher da hídria em sentido contrário: nenhuma parada, distância mínima de 1,00 u entre centros, câmera traseira a pelo menos 5,08 u.
- Loja, oficina e banco: entrada e saída nas duas câmeras, pés na altura do piso visível (0,165 u).
- Nikos parado em 16 pontos das rotas: as duas pessoas sempre completaram a volta, sem chegar a menos de 0,73 u. Simulação de 5 min sem toque em paredes (18.000 amostras). Faixa da viela: 4.400 pontos livres.
- Três carregamentos seguidos: sempre seis pessoas. Modo padrão e `gente056=02de`: nenhuma. Com a falha forçada de H03_A, voltam o prisma e seu colisor, sem pessoas.
- Custo das seis: 35 malhas, 25.008 triângulos; de 5 a 26 chamadas a mais por vista. FPS em aparelho físico não medido.
- Suíte oficial: 283/283 com o 056 ativo e 283/283 no modo padrão.

- Integração à `nikos-2-paridade` (15/12/2026, com o ok do professor), sobre `4795c8c`: suíte oficial 283/283 nos dois modos e bateria do 056 repetida sem falhas.

## D-120 — Santuário de Asclépio (15/12/2026)

- Chrome sem janela, 1366 × 768, Three.js r128. `acropole-teatro`, com cinco verificações novas do santuário, todas aprovadas: 62 de 62 numa rodada e 61 de 62 em outras. A falha intermitente é "o coro dança em roda" e já existia: aparece também na `nikos-2-paridade` sem o santuário (56 de 57), quando a medição pega o coro trocando de sentido. O teste não foi alterado.
- Nikos anda da rua ao portão, ao altar, ao templo, ao abrigo, à fonte, aos ex-votos e ao teatro. Cartão e três falas abrem e fecham.
- `fumaca`: conta de cartões passou de 65 para 66 e a de lugares, de 67 para 68. Suíte ainda **não rodada** com o santuário; fica para antes do envio. Celular, computador da escola e FPS não testados.

## D-121 — Colina das Musas, com o santuário de Asclépio (15/12/2026)

- Chrome sem janela, 1366 × 768, Three.js r128. `fumaca`: **283 de 283**, já com o santuário (D-120) e a colina (D-121). Expectativa mudada: selos de conversa de 16 para 19, por causa das três falas do santuário.
- `acropole-teatro`: 64 de 65 na última rodada, com três verificações novas da colina aprovadas. A falha é a da dança do coro, intermitente e anterior a este trabalho (ver D-120). A verificação de acesso à Acrópole passou a olhar só x > 0, porque a colina também passa de 15 u.
- Nikos sobe e desce a trilha inteira. Nenhum ponto do lado de fora da muralha é alcançável a partir da trilha. Diferença máxima entre o chão pisado e o desenhado na trilha: 0,08 u.
- Custo na vista de fora: de 200 para 204 chamadas de desenho; a encosta tem 18.277 triângulos, fora pedras e plantas. Celular, computador da escola e FPS não testados.

## D-132 — Abertura e menu principal (18/12/2026)

Navegador do app (Chromium), servidor local, branch `nikos-2-abertura-menu`.

- `tests/fumaca.js` em 1366 × 768, página recém-aberta com `#teste`: **283 de 283**. O modo `#teste` vai direto ao menu (sem abertura) e o teste clica em `#btComecar` como antes.
- À mão (computador 1366 × 768): abertura com as duas cenas e legenda; Pular; menu sem jogo salvo (Continuar escondido); setas ↑ ↓ e Enter; "Aulas de História" abre "em breve" e Esc volta; Configurações grava `nikos2-config-v1` e marca o botão escolhido; Créditos; abertura parada (5 s e menu); Iniciar liga a missão (`MIS.on`, etapa 0) e destrava Nikos; Esc no jogo abre o menu com "Continuar" visível e focado; Continuar retoma; Explorar entra sem painel de missão; Esc com o Livro aberto fecha só o Livro.
- Celular em pé (375 × 812) e deitado (844 × 390), emulados: abertura, menu e configurações; ângulo próprio de câmera para cada posição.
- Limite: nesta janela de teste o jogo rodava a ~3 quadros por segundo (também no jogo normal), então a abertura não foi vista na velocidade real. **Não testado:** celular físico, notebook da escola, teclado físico com o menu.


## D-134 — Frases e barra de carregamento (18/12/2026)

- Aberto sem `#teste` em 1366×768, 375×812 e 844×390: a frase aparece na hora, o toque troca por outra, a barra passa por 10, 20, 30, 40, 62, 74, 86 e 95% com o texto de cada etapa, a tela some e a abertura começa. Sem erro no console.
- `tests/fumaca.js`: 283 de 283 (1366 × 768, página recém-aberta).

## 19/12/2026 — Pnyx, D-139 e D-140

- D-139, base 84f3829. A suíte local concluiu 284/284. D-140 acrescenta a verificação dos seis assentos fora da tribuna e a da apresentação do rito e dos argumentos.
- Chrome local via Playwright e SwiftShader, jogo.html#teste, 1366 × 768. Three.js r128 e carregadores locais. Fontes externas indisponíveis. A primeira execução de D-140 passou em 286/286, mas o servidor de teste enviou o CSS com tipo incorreto. Para validar a interface usamos o servidor corrigido.
- Conferência em cena com 290 cidadãos em posições válidas, todos voltados à bema. Distância mínima de 1,07 unidade da vaga de Nikos e de 2,44 dos eixos das duas vias. Amostra de 145 mãos levantadas, depois todas abaixadas. Ao sair, a caixa fechou e o minimapa voltou.
- Capturas com resumo aberto a 390 × 844 e 844 × 390. Após ajuste específico de CSS para a tela deitada, os dois botões ficaram visíveis. São simulações de tamanho. Não medimos FPS nem testamos em aparelho físico.

Amostras do quadro completo, chamadas de desenho / triângulos. A cidade carrega em paralelo. Os números incluem o entorno e os enquadramentos próximos continuam pesados.

| Vista | Antes | Depois |
| --- | ---: | ---: |
| Tribuna | 1272 / 1601831 | 1238 / 1573431 |
| Banco | 1071 / 1327302 | 1119 / 1328753 |
| Contenção | 209 / 819433 | 221 / 811149 |
| Panorama | 209 / 827147 | 221 / 818863 |
| Rito | 1192 / 1427744 | 1154 / 1408724 |
| Votação | 172 / 798894 | 215 / 802264 |

Segunda execução com CSS servido corretamente em 1366 × 768, 286/286, sem falhas nas asserções. O ajuste final para telas deitadas de até 500 px de altura foi verificado à parte por captura.

## 20/12/2026 — D-141, locomoção V5

Base dab593c. Chrome com WebGL por software, 1366 × 768, qualidade leve. Roteiro tests/fumaca.js com registro de progresso, Three.js r128 e recursos locais, sem fontes externas. Resultado final de 286/286. O primeiro teste completo após o ajuste da partida marcou 284/286 por um arquivo ausente no servidor de prévia e uma falha intermitente na mãe tecendo. O arquivo foi disponibilizado e a nova execução passou sem alterar as asserções.

A suíte usa 6 u/s para percorrer os trajetos. Em verificação separada, o percurso da Ágora à Pnyx passou a 2, 4,45 e 6 u/s. Foram aprovadas 34 verificações de controle e mistura a 30, 60 e 120 Hz, incluindo entrada analógica simulada. Nas 96 poses amostradas em repouso, caminhada e corrida não foram detectados cruzamentos entre o manto e as regiões examinadas de mãos e pernas. Não é garantia de ausência em todas as transições. Sem teste em aparelho móvel físico.

## 20/12/2026 — D-142

34 verificações específicas de locomoção em Chrome, incluindo W, Shift, S, curvas e entrada analógica simulada. Percurso isolado Ágora–Pnyx aprovado a 4,45, 5,2 e 6 u/s. Os 286 testes da seção anterior correspondem à D-141.

## Decisões sem registro de teste próprio (completado na revisão de 21/12/2026)

Estas decisões não tinham seção neste arquivo. O que se sabe de cada teste está no campo "Situação" ou "Testes" da decisão em `DECISOES.md`; nada foi reconstruído de memória. Estado atual conferido na revisão: `tests/fumaca.js` na main 0fdbfa7 deu **286 de 286** (1366 × 768, página recém-aberta, sem erro de JavaScript; os 404 de `q022-falha-de-teste` são de propósito). Celular e computador da escola continuam sem teste.

- **D-100** — Falas dos vendedores das dez barracas (13/12/2026)
- **D-101** — Fecho da Ágora por ora: os cinco itens das pranchas (13/12/2026)
- **D-102** — Montanha da Acrópole modelada no Blender (13/12/2026)
- **D-103** — Propileus reconstruídos, no tamanho maior (14/12/2026)
- **D-104** — Partenon aberto: Nikos entra andando (14/12/2026)
- **D-105** — Partenon: lado de fora (14/12/2026)
- **D-106** — Partenon: esculturas com escaneamentos antigos (14/12/2026)
- **D-107** — Partenon: todas as esculturas refeitas (14/12/2026)
- **D-108** — Erecteion em obras com as Cariátides, e Acrópole nova ligada por padrão (14/12/2026)
- **D-122** — Muralha da cidade com as peças do 0 A.D. (16/12/2026)
- **D-123** — Quarteirão 056 ligado por padrão (16/12/2026)
- **D-125** — Céu e passar do dia, teste (16/12/2026)
- **D-126** — Tochas nas portas (16/12/2026)
- **D-127** — Chão da cidade e dos arredores (16/12/2026)
- **D-128** — Quatro acertos: fogo de Zeus, tochas, abrigo do Asclépio e quarteirão 067 (16/12/2026)
- **D-130** — Nikos com rosto, corpo e roupa novos (17/12/2026)
- **D-131** — Nikos anda no passo de uma pessoa e corre em trote (18/12/2026)
- **D-133** — Nikos trota no W e corre no Shift, com animações feitas para ele (19/12/2026)
- **D-135** — As pernas de Nikos voltam a ser as do Nikos 1.0 (19/12/2026)
- **D-136** — Pnyx: câmera do orador, câmera da votação e braços que levantam (17/12/2026)
- **D-137** — Pnyx: os cones saem e a multidão ganha uma borda de gente (19/12/2026)
- **D-138** — Chão mais rápido (19/12/2026)

## D-129 — Areópago, etapa 1: relevo (16 e 17/12/2026)

- `tests/areopago.js`: 8 de 8 (patamar plano e livre, rocha em 10 a sudoeste, inclinação da trilha até 0,68, largura livre, subida e descida nas duas câmeras).
- Teclado de verdade (setas e V): sobe e desce em 3ª e em 1ª pessoa, sem parar.
- `tests/fumaca.js`: 283 de 283, com `geology-rocks.glb` na lista de arquivos permitidos. `tests/acropole-teatro.js`: 65 de 65.
- Erros do jogo no console: nenhum. Os pedidos interrompidos (`net::ERR_ABORTED`) durante o teste geral não são arquivos faltando.
- Chão fora da elipse: 1.197.396 pontos comparados com a versão anterior, 0 diferentes.
- Feito no Edge sem janela, a 1440 × 900. **Não testado:** celular, computador da escola e fluidez (FPS) real.

## D-145 — Areópago, etapa 2 (17/12/2026)

- `tests/areopago.js`: 12 de 12 (as 8 da etapa 1, com a caminhada entrando e saindo do tribunal, mais conjunto completo, dentro do patamar, barrando Nikos, e pessoas desenhadas só de perto). Console sem erros.
- Teclado de verdade: sobe, dá a volta no tribunal, entra e desce, em 3ª e em 1ª pessoa.
- Custo na vista do tribunal: as pessoas somam 77 chamadas de desenho em 2.575 (o resto é a cidade e a Ágora ao fundo).
- **Não rodado nesta etapa:** teste geral (`fumaca.js`); fica para antes de subir. **Não testado:** celular, computador da escola e fluidez real.

## HOR-05 - 21/12/2026

Chrome headless com Three.js r128 local via Playwright. Abertura em 1366 x 768 com horizonte na cena e plano oculto. Em teste isolado com HTTP 404, plano visivel e sem horizonte parcial. Vistas aereas leste e oeste acima da Acropole (y=53). Borda reta visivel a leste. Suite de fumaca iniciada, sem resultado no fechamento. Sem medicao de FPS em hardware escolar. Rede externa e publicacao nao testadas.

## HOR-06 - 21/12/2026

287 de 287 verificacoes passaram com ?horizonte=1#teste em 21/12/2026. Janela 1366 x 768 e render 341 x 192 na regressao. Repeticao auxiliar interrompida na saida do console (cp1252).
Chrome headless, Three.js r128 local, Intel UHD 620 reportada pelo ANGLE. Cena de abertura fixa em 1366 x 768. Foram alternadas 11 amostras por fundo (render e leitura de um pixel). Mediana de 74 ms no plano e 69 ms no horizonte, com alta variabilidade e outra sessao em paralelo. Sem conclusao sobre FPS real. Foram 1059 chamadas de desenho em ambos, 1634083 e 1734881 triangulos respectivamente. Nenhum erro WebGL nas amostras. A textura acrescenta memoria e o GLB pesa 5728232 bytes. Sem validacao em notebook escolar identificado. Manter opcional. Borda leste visivel em vista aerea.

## Abertura rápida (D-149, 22/12/2026)

Notebook com Intel UHD 620, Chrome, servidor local, versão da main `0680878` contra a nova. Tempos até o controle, clicando assim que o menu responde.

| | Antes | Depois |
|---|---|---|
| Menu, 1ª visita / com cache | 12,1–13,7 s / 9,0–9,6 s | 0,3–1,4 s / 0,2–0,3 s |
| Controle, 1ª visita / com cache | 16,4–17,8 s / 11,8–12,2 s | 4,9–5,4 s / 3,0–3,1 s |
| Controle, 1ª visita a 20 Mbps | 24,2 s | 4,8 s |
| Pior travada em 45 s de volta pela cidade | 3.966 ms | 267 ms |
| Tempo somado em quadros acima de 100 ms | 15,3 s | 4,1 s |

Continuar de um ponto longe da casa: 8 a 10 s. Não testado: celular real, computador da escola, site publicado. A falha "Câmera fica dentro do templo" de `partenon.js` já existia na main.

## D-158 — carpintaria (23/12/2026)

- `testarCarpintaria()` em `tests/fumaca.js`: 6 de 6 (modelo, rotas das pessoas, barreiras, entrar e sair nas quatro horas do dia, presença por hora, câmera; maior salto 0,83). Também conferidos: console sem erros e `?carpintaria=antiga`.
- Teste completo antes de publicar (Chrome, 1366 × 768): 296 de 296.

## D-159 — curtume (23/12/2026)

- `testarCurtume()` em `tests/fumaca.js`: 6 de 6 (modelo, caminho da água, barreiras, entrar e sair nas quatro horas do dia, presença por hora, câmera; maior salto 0,82). `testarCarpintaria()` repetido: 6 de 6. Também conferidos: console sem erros e `?curtume=nao`.
- Teste completo antes de publicar (Chrome, 1366 × 768): 302 de 302. Falta: celular e computador da escola.
- O `python -m http.server` pode recusar conexões quando o jogo pede muitos módulos de uma vez, e a página não abre; nos testes automáticos, usar um servidor com `request_queue_size` maior.

## D-160 — pátio de cargas (24/12/2026)

- `testarPatio()` em `tests/fumaca.js`: 7 de 7 (modelo, caminhos, barreiras, entrar e sair nas quatro horas do dia, presença por hora, câmera com maior salto 0,83, volta inteira do burro sem bater). Também conferidos: console sem erros e `?patio=nao`.
- Teste completo antes de publicar (Chrome, 1366 × 768): 309 de 309. Falta: celular e computador da escola.

## D-161 e D-162 — cantaria e eira (24/12/2026)

- `testarCantaria()` 6 de 6 e `testarEira()` 8 de 8 em `tests/fumaca.js`: modelo, caminhos, barreiras, entrar e sair nas quatro horas do dia, presença por hora, câmera (maior salto 0,83); na eira, também as pedras do anel sob os pés e o conjunto dentro do lote da Planta C.
- `?cantaria=nao` e `?eira=nao` conferidos; console sem erros. Teste completo (Chrome, 1366 × 768): 323 de 323.
- Falta: celular e computador da escola.

## D-163 — sítio de família (24/12/2026)

- `testarSitio()` 9 de 9 em `tests/fumaca.js`: modelo; caminhos de quem mói e de quem carrega; estrada da carroça livre na ida e na volta; barreiras; visita à cozinha, aos quartos, à moagem e ao depósito nas quatro horas do dia; presença por hora; câmera; as três conversas do começo ao fim; viagem completa da carroça.
- `?sitio=nao` conferido: as duas casas antigas voltam. Teste completo (Chrome, 1366 × 768): 332 de 332.
- Desempenho antes e depois, no mesmo percurso e com a mesma câmera, e em separado por construção, pessoas e plantas: números na D-163.
- Falta: celular e computador da escola.

## D-164 — vinhas e casa do azeite (24/12/2026)

- `testarVinhas()` em `tests/fumaca.js`, em duas partes que podem rodar separadas (`['vinhas']` e `['azeite']`): modelos, barreiras, visita nas quatro horas do dia, presença por hora, câmera, seis conversas do começo ao fim e o agricultor da missão de Atena com caminho livre.
- Teste completo (Chrome, 1366 × 768): 343 de 343. A primeira rodada deu 337: uma falha era real (o muro da terceira parcela invadia a estrada da carroça do sítio, corrigido); as outras cinco (casas das ruas e oficina do Cerâmico, câmera do pátio e salto de câmera) não se repetiram, e **a causa não foi encontrada**.
- `?vinhas=nao` conferido, sem erros. Com dois jogos abertos ao mesmo tempo no teste, uma aba caiu duas vezes; com um só, não caiu.
- Falta: celular e computador da escola.

## D-165 — Muralhas Longas (24/12/2026)

- `testarLongas()` em `tests/fumaca.js`: modelo, ida e volta de Nikos do portão à praia, muros sem furo, água barrada, caminhos do burro e do ajudante, presença nas quatro horas, três conversas e o burro em movimento. **9 de 9**. `?longas=nao` conferido (saída barrada), sem erros.
- Teste completo antes de publicar: **352 de 352**. Faltam celular e computador da escola.

## D-166 — Rios (25/12/2026)

- `testarRio()` em `tests/fumaca.js`: peças carregadas, quatro pontes atravessadas nos dois sentidos em cinco faixas, Erídano barrado fora delas, Ilisso atravessável e plantas de longe sem desenho. **6 de 6**. `testarCurtume()` repetido, 6 de 6 (o aguadeiro continua chegando à água). `?rio=nao` conferido, sem erros.
- O teste completo do jogo fica para antes de publicar. Faltam celular e computador da escola.

## D-167 — Estoas (25/12/2026)

- Fotos antes e depois das quatro estoas, por fora e por dentro (Chromium sem placa de vídeo). `?estoas=antes` conferido: nenhuma peça nova, sem erro.
- `tests/fumaca.js`: **349 de 349**, com o desenho na tela desligado e **sem** `testarQuarteirao022` (abre outras cópias do jogo em iframes e estourava a memória do ambiente). Falta rodar o teste completo num computador.
- Não medido: FPS, celular e computador da escola.

## D-168 — Cachorros (25/12/2026)

- `testarCachorros()`: esqueleto e movimentos presentes; cada cão anda um minuto e a pata apoiada fica parada no chão (deslize mediano menor que 0,001 u/s). **3 de 3**. Teste completo em 26/12/2026: **361 de 361**.

- `testarCachorros()`: esqueleto e movimentos presentes; cada cão anda um minuto e a pata apoiada fica parada no chão (deslize mediano menor que 0,001 u/s). **3 de 3**. Falta o teste completo antes de publicar.

## D-169 — Fonte Calírroe (26/12/2026)

- `tests/santuarios.js`: 15 de 15. Tanque, parede e rocha barram Nikos; calçada, canaleta e cartão ficam livres. Sem erros na página. Teste completo em 26/12/2026: **361 de 361**.

## D-170 — Cor do rochedo (27/12/2026)

- Fotos de três vistas, hoje × A × B. `tests/fumaca.js` completo (Chrome com placa de vídeo, 1366 × 768, a partir do menu): **361 de 361**, sem erros de página. Não visto no celular nem no computador da escola.

## Pireu no jogo normal (27/12/2026, branch `nikos-2-pireu`, ainda não publicado)
- `config.js` PIREU: o porto aparece sem parâmetro; `?pireu=nao` volta à praia vazia. `tests/fumaca.js` atualizado (arquivos do Pireu, cais sobre a água, dez conversas na estrada e no porto): **361 de 361**, sem erros. As dez conversas abrem e terminam; com `?pireu=nao`, as três antigas também. Falta celular e computador da escola.

## Três testes desatualizados (28/12/2026)
O jogo não mudou. `partenon.js` agora fecha o menu, e com ele o passeio da câmera (D-132): **30 de 30**. `via-panatenaica.js` acha o terreno pelo nome, porque a calha do rio (D-166) acrescentou vértices: **24 de 24**. `novos-assets.js` conta 27 modelos e aceita os nomes das animações do cachorro: **20 de 20**. Abrir dois jogos no mesmo instante trava a primeira abertura dos testes: começar o segundo uns 30 s depois.

## D-206 — Atenas Viva (31/12/2026, branch `nikos-2-atenas-viva-anim`)
- A pedido do professor, os testes ficaram para o fim. Rodados no Chrome, jogo em `?abertura=rapida#teste`, com o tempo adiantado pelo próprio jogo.
- **Ciclos:** padaria, água, carpintaria, escola, oferenda e sítio → portão completaram dez ciclos (ou mais). Figuras com animação ligada.
- **Interrupção:** com Nikos na frente, padeiro, carregadora e carregador param e depois seguem. **Afastamento e retorno:** as cenas somem de longe e voltam.
- **Carroça:** três sacos embarcam, a carroça só parte cheia, três sacos descem no portão e o carregador guarda os três.
- **Peso (chamadas de desenho com / sem as figuras novas):** padaria 304/300 · carpintaria 291/278 · escola 247/232 · oferenda 196/195 · água e sítio quase iguais. Quadros por segundo não foram medidos (computador ocupado).
- **Regressão:** `casas-visita.js` 23 de 23 e `necropole.js` 8 de 8. O teste geral `fumaca.js` **não** foi rodado (fica para antes de publicar).
- **Consertado durante os testes:** a freguesa não ia embora e travava a padaria; o pão ficava escondido atrás do cesto; a mãe na necrópole aparecia sem a parte de baixo do corpo.
- **Volta ao jeito anterior:** com `?atividades=antigas` nada novo aparece; carpinteiro, necrópole e carroça ficam como estavam.
- **Visto de passagem, já no jogo publicado:** na necrópole a mãe aparece sem a parte de baixo do corpo (pernas encolhidas sob o vestido). Consertado só para a mãe, nesta branch; a menina usa o mesmo truque e não foi mexida.
- **Bica de fora:** a cabeça de leão reaproveitada parecia um cacho; virou um cano curto de bronze com roseta, conferido por foto.
- **Falta:** celular e computador da escola.

## D-207 — Atenas Viva completo (31/12/2026)
Chrome instalado (Playwright), 1366 × 768, computador do professor.
- `fumaca.js`: antes da integração, 364 de 366 (lista de GLBs sem os da D-206; um salto de câmera que não se repetiu). Depois: **366 de 366**. Numa das três rodadas finais, 3 itens da Estoa Real falharam (passagem bloqueada) e passaram nas outras duas e numa página nova: falha intermitente, causa não identificada.
- `casas-visita.js` 23 de 23; `necropole.js` 8 de 8.
- Os 12 acontecimentos concluídos, sem falhas, cada um confirmado pela ação na cena.
- Casa de ensino: porta e salas livres, paredes bloqueiam, telhado sai quando Nikos entra, seis pessoas animadas. +22 chamadas de desenho e +42 mil triângulos perto dela.
- `?atividades=antigas` e `?acontecimentos=nao&ensino=nao` conferidos.
- **Não medido:** quadros por segundo, notebook da escola e celular. Som não testado (não há áudio).
## Pnyx — integração local sobre a2fc851
Chrome, Explorar Atenas, 1111 × 590. Conversa próxima, sessão do trigo, voto pela primeira alternativa (165 e 111), balão oculto durante a votação, volta da conversa e ocultação ao sair da área passaram. Medição de dez segundos: 35,72 FPS, 229 chamadas, 1.381.770 triângulos. Sem medição de controle na mesma revisão.
A suíte geral fumaca.js não produziu resumo. A primeira execução excedeu o tempo de carregamento. A segunda carregou com Three.js local, mas terminou com código 1 sem relatório de verificações. Os atalhos foram testados na base anterior.
