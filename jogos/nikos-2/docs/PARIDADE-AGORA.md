# Paridade da Ágora com o Nikos 1.0 (auditoria final, 01/12/2026)

Método: lista do que o `jogos/nikos/index.html` constrói ou faz na ágora (prédios, monumentos, objetos, pessoas, `PLACES`, `TALKS`, `QUESTS`, atividades), comparada item a item com o protótipo modular (`jogo.html`), código e tela. Testes passam (168 de 168), mas **a conclusão abaixo vem da comparação de conteúdo, não dos testes**. Posições: Planta C (as do original não valem). Decisões: D-038 a D-046.

Legenda: **igual** = recuperado como no original · **adaptado** = recuperado com outra forma (explicada) · **depende de outra região** = registrado, não feito aqui · **diferença aceita** = existe no original e não foi recuperado (motivo).

## Arquitetura e decoração
| Original | Modular | Situação |
|---|---|---|
| Pórticos de Zeus e Pintado (0 A.D. sobre o procedural) e mais Real e Sul na Planta C | `agora.js`, modelo `stoa` do 0 A.D. nos quatro lotes | igual (modelo) |
| Pintura da batalha de Maratona (canvas) | `agora-ornatos.js` | igual |
| Templo de Hefesto: colunas, frontões, friso dórico, meandro, estátuas e acrotérios, anéis nas colunas, portas | `agora.js` + `agora-ornatos.js` | **paridade visual parcial** (ver nota de 02/12) |
| Bouleutério (arquibancadas, tribuna, mesa do escriba, Conselho) | `agora.js` | igual (30 conselheiros → 12; D-039, ver abaixo) |
| Tólos (parede com porta, mesa, pães, azeitonas, vasos, pesos e medidas, balança, camas, taças kylix) | `agora.js` + `agora-extras.js` | igual (taças procedurais, não o GLB) |
| Heliaia (pátio, bancos, tribunas, cadeira, relógio de água, urnas, klerotério) | `agora.js` + `agora-atividades.js` | igual |
| Fonte pública (pórtico, bacia, bicas, ânforas, mulheres) | `agora.js` | igual |
| Heróis Epônimos (base, dez estátuas, quadros, estacas de madeira) | `agora.js` + `agora-extras.js` | igual |
| Altar dos Doze Deuses, oferendas, guirlanda, fumaça, vinho derramado | `agora.js` + `agora-ornatos.js` | igual |
| Altar de Zeus com fogo, fumaça e bolo de Nikos | `agora-atividades.js` | igual, **depende da assembleia (Pnyx)** |
| Estátua de Zeus Libertador; Tiranicidas (com a espada) | `agora.js` | igual |
| Marco da ágora com inscrição ΗΟΡΟΣ e bacia de purificação | `agora-extras.js` | igual |
| Cacos de ostracismo e ânfora | `agora.js` | igual |
| Hermas: nove, com cachos, olhos, sobrancelhas, orelhas, barba; quebradas no mistério | `hermas.js` | igual (eram três) |
| Casa da Moeda (forja, bigorna, moedas); prisão (grade, bancos) | `agora-predios.js` | igual; **posições provisórias** (sem lote na Planta C) |
| Barracas com toldo de pano, franja, mercadoria; caixotes e sacos; edifício `market` do 0 A.D. | `mercado.js`, `agora-predios.js`, `agora-extras.js` | igual (azeite e vinho: formas simples) |
| Mesa do cambista com moedas e cofre | `agora-predios.js` | igual |
| Oficina do armeiro (0 A.D.), bigorna, forja, fogo | `agora-extras.js` | recuperada e recolocada no Cerâmico em `11787e8` |
| Braseiros nas portas da Tólos e da Heliaia | `agora-predios.js` | adaptado (procedurais; o original usava `brazier.glb`) |
| Bancos de mármore diante do Pórtico Pintado | `agora-extras.js` | igual |
| Pedras irregulares na praça | `agora-extras.js` | adaptado (260 em chão livre; o original, 320 espalhadas) |
| Rótulos dos lugares | `rotulos.js` (Planta C) | igual |

## Pessoas
| Original | Modular | Situação |
|---|---|---|
| Vendedores (vasos, azeite, pão, peixe, figos) | `hermes.js`, `agora-povo.js` | igual (vinho: sem vendedor no original; criado, D-044) |
| Cambista e ajudante; trabalhador da Casa da Moeda (martela) | `agora-povo.js` | igual |
| Sócrates e o general, sofista e três alunos, senhor com escravizado, arqueiros citas e corda | `agora-povo.js` | igual |
| 43 pessoas andando (cidadãos, mulheres, escravizados, clientes, hídrias, hoplita de patrulha) | `agora-passantes.js` | igual (45 com o carregador e o homem do burro) |
| Carregador com carrinho de mão; homem com burro e cestos | `agora-passantes.js` | igual (rota só dentro da ágora) |
| Cão que passeia | `agora-extras.js` | igual |
| Armeiro e aprendiz | `agora-extras.js` | igual |
| 3 rodas de conversa; fonte; Conselho, prítanes, jurados | `agora.js` | igual |
| 9 conversas e 6 perguntas de moradores | `agora-conversas.js` + `agora-povo.js` | igual (ator: Acrópole) |

## Cartões, diálogos e atividades
| Original | Situação |
|---|---|
| Todos os cartões da ágora (30 no modular) | igual; `teatro` e os da Acrópole ficam nas suas regiões |
| Cenas do Conselho e dos prítanes | igual |
| Compras (vaso 4, azeite 3, pão 1, peixe 2), bolsa de 12 óbolos | igual (`bolsa.js`; a missão de Hermes mantém o troco dela) |
| Sorteio no klerotério; "Sorteio de cidadãos" | igual |
| Julgamento da oliveira sagrada: relógio, voto, apuração | igual |
| Oferenda a Zeus | igual, **só depois da assembleia (Pnyx)** |
| Ânfora para carregar; moeda para examinar | igual |
| "Quem pode entrar na assembleia?" | igual |
| Conversa de Sócrates (Laques) | igual |
| Mistério das hermas (3 pistas) | igual |
| Armeiro: panóplia do hoplita, preço, "quem rema" | igual |
| Ostracismo | **não há atividade no original** (só o cartão) |
| Descobertas (toasts) de Governo, Fonte, Azeite, Vinho, Moedas, Armeiro, Mistério | igual |

## Depende de outra região (registrado)
Assembleia, bema e a votação da guerra (Pnyx: **feito na Pnyx I, D-053**); teatro, ator e Propileus a Partenon (Acrópole); portais para Olímpia e o Pireu; oficina de cerâmica e jantar da família (Cerâmico: feitos, D-049 e D-053).

## Diferenças aceitas (existem no original e não foram recuperadas)
- **Chão e vegetação:** o original tem lajes e hexágonos de pedra no chão, oliveiras, loureiros e capim ao redor da ágora (modelos `olive-grove-set`, `laurel_bush`, `dry_grass_rock`). A Ágora modular tem chão liso com pedrinhas e a vegetação própria da Planta C. Não recuperei por não haver posições equivalentes na Planta C.
- **Iluminação:** sombras, pôr do sol, noite e lamparinas (sistema global de dia e noite, ainda não migrado); fogo do altar de Zeus e da forja sem luz de ponto.
- **Pessoas dos prédios:** Conselho e jurados reduzidos (12 e 8, D-039), por custo, decisão anterior do professor.
- **Densidade:** as 43 pessoas andam numa praça maior (60 × 70 u contra 30 × 56 u no original): menos gente por metro quadrado.
- **Modo professor:** Caderno de descobertas, "Para onde olhar?" e roteiro guiado são painéis de interface, não conteúdo da ágora.
- **Animais de granja** (galinhas, cabras, porcos, ovelhas) estão no campo e na casa, não na ágora.

## Desempenho e testes
`tests/fumaca.js`: 168 de 168 (1366 × 768, painel do navegador). Chamadas de desenho (`tests/custo.js`, painel oculto, não é FPS): centro olhando o mercado 340, Bouleutério 265, Tólos 303, vista geral 456 (antes da ágora completa: 150, 200, 250, 240). **FPS real em notebook escolar, teclado físico e celular não foram medidos.**

## Atualização — Hefesteion (02/12/2026)

A comparação por código e capturas WebGL confirmou as 34 colunas, os frisos dórico e de meandro, os anéis pintados, as duas portas decorativas e os seis acrotérios. A implantação e as proporções seguem a Planta C, com fustes mais baixos e embasamento mais exposto. Permanecem pendentes o fundo azul dos frontões, as texturas de mármore, pedra, reboco e telhas e os detalhes escultóricos simplificados ou omitidos. A D-060 etapa 5 só registra essa diferença.
