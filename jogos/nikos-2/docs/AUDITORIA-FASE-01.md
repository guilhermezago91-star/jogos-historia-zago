# NIKOS 2.0 — ETAPA 1: AUDITORIA TÉCNICA

- **Projeto:** Atenas, 415 a.C. — O dia de Nikos
- **Data:** 29/11/2026
- **Objetivo:** modularização, expansão, estabilidade, consistência visual e desempenho.
- **Branch:** `main`
- **Commit de referência:** `e50a94aa041a3aee6ae7b3c5d16e3a2fed0f8602`
- **Natureza:** auditoria estática preliminar aprofundada. Nenhuma alteração no repositório.

## 1. Fontes e escopo

- [Repositório do jogo](https://github.com/guilhermezago91-star/jogos-historia-zago)
- [Diretório Nikos](https://github.com/guilhermezago91-star/jogos-historia-zago/tree/main/jogos/nikos)
- [Código principal na versão auditada](https://github.com/guilhermezago91-star/jogos-historia-zago/blob/e50a94aa041a3aee6ae7b3c5d16e3a2fed0f8602/jogos/nikos/index.html)
- [Documentação](https://github.com/guilhermezago91-star/jogos-historia-zago/blob/main/jogos/nikos/LEIA-ME.md)
- [0 A.D. — Gitea oficial](https://gitea.wildfiregames.com/0ad/0ad)
- [0 A.D. — espelho GitHub consultado](https://github.com/0ad/0ad)

O arquivo principal foi recuperado integralmente e submetido a levantamento automatizado de estrutura, com inspeção seletiva das funções críticas. Não houve execução do jogo, inspeção geométrica individual dos GLBs ou benchmark. O acesso ao Gitea oficial não foi obtido; os candidatos a assets foram identificados no espelho GitHub. Não se deve interpretar esta etapa como validação exaustiva de todos os comportamentos.

## 2. Diagnóstico geral

| Indicador | Resultado |
|---|---:|
| Linhas do HTML principal | 5.663 |
| Tamanho do HTML | 816.394 bytes |
| Declarações de funções nomeadas identificadas | 231 |
| Registros de callbacks em `EXTRA_TICKS` | 26 |
| Arquivos GLB | 48 |
| Arquivos GLB do 0 A.D. | 22 |

O Nikos reúne exploração, missões, personagens animados, diálogos, minijogos, ambientes internos, navegação, Olimpíadas, iluminação e salvamento em um único HTML. A recomendação é refatorar progressivamente, preservando a versão funcional, conforme a estratégia de modularização do Piratininga 2.0. Não reescrever indiscriminadamente.

## 3. Auditoria da arquitetura

### 3.1. Estrutura atual

```text
jogos/nikos/
├── index.html
├── LEIA-ME.md
├── imagens/
└── modelos/
    ├── 0ad/
    ├── comida/
    ├── estatuas/
    ├── gregos/
    ├── lowpoly/
    └── pessoas/
```

### 3.2. Mapeamento dos sistemas

Linhas aproximadas da versão auditada; os intervalos não representam módulos isolados.

| Sistema | Linhas | Risco de extração |
|---|---|---|
| Interface e CSS | 1–309 | Baixo |
| Dados e conteúdo inicial | 314–872 | Baixo |
| Melhorias gráficas adicionais | 873–1125 | Médio |
| Motor gráfico e iluminação | 1126–1177 | Alto |
| Terreno e materiais | 1178–1292 | Médio |
| Arquitetura e construções | 1293–1899 | Alto |
| Personagens procedurais | 1900–2256 | Alto |
| Estado do jogo | 2266–2288 | Alto |
| Lugares e interações | 2289–2744 | Alto |
| Controles | 2745–2768 | Médio |
| Minimapa | 2769–2829 | Médio |
| Diálogos e narração | 2830–3003 | Médio |
| Colisões e limites | 3004–3048 | Alto |
| Loop e câmera | 3049–3178 | Muito alto |
| Roteiro guiado | 3250–3368 | Alto |
| Carregamento GLB | 3384–3578 | Médio |
| Salvamento | 3605–3625 | Alto |
| Atividades e minijogos | 3710–3952 | Médio |
| Ciclo dia/noite | 4090–4176 | Médio |
| Jantar familiar | 4178–4258 | Médio |
| Reconstrução urbana | 4259–4681 | Alto |
| Olímpia | 4682–4852 | Médio |
| Campo e plantações | 4853–4957 | Médio |
| Interior do Partenon | 4958–5088 | Alto |
| Livro dos Deuses | 5163–5515 | Muito alto |

### 3.3. Estado compartilhado e dependências

| Identificador | Responsabilidade |
|---|---|
| `P` | Posição, orientação e bloqueio do jogador |
| `S` | Estado de exploração e atividades |
| `MIS` | Estado do Livro dos Deuses |
| `EXTRA` | Progresso das atividades adicionais |
| `GUIDE` | Roteiro guiado |
| `PLACES` | Lugares e interações |
| `FIGS` | Figuras humanas |
| `colliders` | Colisões físicas |
| `occluders` | Obstáculos da câmera |
| `foliageScreens` | Oclusão por vegetação |
| `EXTRA_TICKS` | Atualizações adicionais |
| `GLB` | Cache de modelos |
| `SAVE` / `MSAVE` | Salvamento |
| `CUTS` | Remoção visual de telhados |
| `TIMING` | Minijogos temporais |
| `MOMENTOS` | Grandes momentos da exploração |

```mermaid
flowchart TD
    T[Three.js e renderização] --> S[Estado compartilhado]
    S --> W[Mundo e assets]
    S --> P[Jogador, câmera e controles]
    S --> M[Missões e diálogos]
    W --> C[Colisões e NPCs]
    P --> U[HUD e minimapa]
    M --> V[Progresso e salvamento]
    C --> L[step e EXTRA_TICKS]
    U --> L
    V --> L
```

Encapsular as responsabilidades e explicitar dependências; simplesmente mover código global para arquivos diferentes não resolve o acoplamento.

### 3.4. Sobreposições das atualizações

1. Construção original de Atenas e figuras procedurais.
2. Melhorias visuais, objetos e pessoas importados.
3. Controles, salvamento, ginásio, cerâmica e porto.
4. Templos pintados e ciclo de iluminação.
5. Jantar familiar.
6. Muralhas, portões e casas do 0 A.D.
7. Navios, armeiro e comércio.
8. Bairros densos e reconstrução urbana.
9. Olímpia, campos e interior do Partenon.
10. Livro dos Deuses e adaptações da interface.

Sobreposições comprovadas:

- Dois caminhos de carregamento GLB: `readGLB()` e `glb()`.
- Envoltórios sucessivos de `begin()` e alterações indiretas de `renderIntro()`, `refreshCard()`, `target()` e `SAVE.save()`.
- Objetos procedurais ocultados parcialmente para receber substitutos importados.
- Implementações semelhantes de caixas, telhados e figuras; as duas declarações de `box()` estão em escopos distintos, não necessariamente constituindo conflito.
- Câmera especial distribuída entre assembleia, teatro, jantar, remo, diálogos e Partenon.

## 4. Problemas técnicos comprovados por análise estática

| ID | Prioridade | Evidência | Ação recomendada |
|---|---|---|---|
| NIK-001 | Crítica | Linhas 3119–3120: eventos de assembleia e encerramento verificam roteiro guiado, mas não explicitamente `MIS.on` | Isolar modos e testar interferências |
| NIK-002 | Crítica | Linhas 5289–5296 e 5443–5451: salvamento de missão não inclui coleta parcial, estado interno dos minijogos e identificadores de respostas | Persistir estados e impedir dupla contabilização |
| NIK-003 | Alta | Linha 1058: referências a `modelos/prensa_azeite.glb` e `modelos/anfora_decorada.glb`, ausentes da árvore | Corrigir caminhos ou retirar carregador obsoleto após testes |
| NIK-004 | Alta | Linha 3102: desbloqueio automático após 1,2 segundo sob certas condições | Substituir por bloqueios explícitos, com proprietário e ciclo de vida |
| NIK-005 | Alta | Linhas 3136–3146: NPCs caminham diretamente ao destino sem resolução equivalente à do jogador | Infraestrutura de navegação compartilhada |
| NIK-006 | Alta | Linhas 3406–3414: objetos originais ocultados antes de confirmação de carregamento do substituto | Fallback transacional |
| NIK-007 | Alta | Linha 3386: Promise rejeitada permanece no cache GLB | Invalidar entrada rejeitada e permitir nova tentativa |

A existência dos mecanismos acima foi observada no código. A ocorrência e gravidade de seus efeitos durante partidas reais ainda exigem testes.

## 5. Auditoria das regiões

| Região | Construções, objetos, NPCs e atividades identificados | Inspeção e melhoria prioritárias | Complexidade |
|---|---|---|---|
| Casa de Nikos | Pátio, cozinha, despensa, tear, mobiliário, mulheres, crianças, avô, jantar, Héstia | Colisões internas, entradas, câmera, escala de móveis, objetos coletáveis | Alta |
| Cerâmico | Dípilo, ruas, casas, oficina de cerâmica, torno, forno, vasos | Animação local, ferramentas, depósitos, secagem, circulação | Média |
| Ágora | Mercado, pórticos, Tólos, Bouleutério, Heliaia, fonte, altares, estátuas, filósofos e vendedores | Sobreposição de construções, barracas, circulação, NPCs, missão de Hermes | Muito alta |
| Acrópole | Partenon, Propileus, Erecteion, Atena Prómacos, Atena Nice, oliveira sagrada, sacerdotisa | Acessos, subida, câmera, colunas, interior, iluminação e missão de Atena | Muito alta |
| Pireu | Doca, trirremes, mercante, barcos, cargas, pescadores, remo | Carregamento regional, cais, rampas, trabalhadores, animações marítimas | Alta |
| Pnyx | Tribuna, assembleia, multidão e votação | Isolamento da atividade, câmera, colisões e personagens | Alta |
| Teatro | Teatro de Dioniso, palco, atores, público, As Troianas | Arquibancadas, circulação, câmera e animações | Média-alta |
| Oficinas | Armeiro, bigorna, forja, ferramentas e equipamentos | Diferenciação visual, escalas, animações próximas | Média |
| Campo e olivais | Oliveiras, vinhas, trigo, sítios, currais, agricultores, muretas, colheita | Instanciamento regional, vegetação, solo, caminhos, colisões | Média-alta |
| Ginásio e Academia | Ginásio, pista, atletas e exercícios | Trajetórias, escala e ativação de atividades | Média |
| Bairros | Casas procedurais e importadas, fachadas, telhados, santuários, moradores | Unificar geração urbana, colisões, memória e variações de casas | Muito alta |
| Olímpia | Santuário, estádio, hipódromo, Zeus, atletas, bigas e competições | Extrair grupo `OLYG`, portal, minijogos e ciclo de vida | Média-alta |

**Nota:** os problemas visuais e colisões específicos de cada região são hipóteses de inspeção, não defeitos observados em execução. O último commit já melhora controles, minimapa, interface, chegadas e olivais; preservar essas mudanças.

## 6. Inventário de assets

A contagem final reconciliada é de 48 GLBs, corrigindo as contagens intermediárias do relatório no chat. Arquivos que contêm conjuntos de objetos não equivalem a um único modelo lógico.

| Origem | GLBs | Licença registrada no projeto |
|---|---:|---|
| 0 A.D. | 22 | CC BY-SA 3.0 |
| Kenney | 12 | CC0 |
| Shuriken Studio | 5 | Própria |
| reodesuxz | 6 | Própria |
| Quaternius | 2 | CC0 |
| Scan-the-World | 1 | CC BY-NC-SA 4.0 |
| **Total** | **48** | |

### 6.1. 0 A.D. — arquivos existentes

Todos os caminhos são relativos a `jogos/nikos/modelos/0ad/`. Licença registrada: CC BY-SA 3.0. Decisões preliminares, sem renderização individual.

| Arquivo | Uso principal | Bytes | Decisão preliminar |
|---|---|---:|---|
| agora0ad.glb | Pórticos e mercado | 4187328 | Modularizar |
| bairros.glb | Oficinas, armazéns, santuários | 7227724 | Dividir |
| barcos.glb | Barcos e mercante | 701316 | Manter |
| basket.glb | Cesto | 23740 | Reutilizar |
| campo.glb | Sítios e currais | 4142032 | Dividir |
| carga.glb | Caixotes e cargas | 483416 | Reutilizar |
| casas.glb | Quatro tipos de casas | 5343976 | Modularizar |
| chicken.glb | Galinha | 21748 | Manter |
| dock.glb | Doca | 3740476 | Manter |
| dog.glb | Cão | 294220 | Revisar |
| donkey.glb | Burro | 51828 | Manter |
| ferreiro.glb | Oficina e bigorna | 3113128 | Modularizar |
| goat.glb | Cabra | 128372 | Manter |
| gymnasium.glb | Ginásio | 1617868 | Manter |
| handcart.glb | Carrinho de mão | 195616 | Reutilizar |
| helmet.glb | Elmo | 121972 | Manter |
| muralha.glb | Torres, muralhas, portões | 1869684 | Modularizar |
| pig.glb | Porco | 129492 | Manter |
| sheep.glb | Ovelha | 59764 | Manter |
| shield.glb | Escudo | 290096 | Manter |
| spear.glb | Lança | 101820 | Manter |
| trireme.glb | Trirreme | 1577408 | Manter |

### 6.2. Demais GLBs existentes

| Pasta | Arquivos |
|---|---|
| `comida/` | cabbage.glb, cheese.glb, fish.glb, grapes.glb, honey.glb, leek.glb, loaf-round.glb, mushroom.glb, mussel.glb, onion.glb, pear.glb, radish.glb |
| `estatuas/` | athena-varvakeion.glb |
| `gregos/` | ancient-greek-items-set.glb, ancient-market-stall.glb, classical-pottery-set.glb, classical-racing-chariot.glb, olive-grove-set.glb |
| `lowpoly/` | brazier.glb, dry_grass_rock.glb, kylix_cup.glb, laurel_bush.glb, marble_bench.glb, pithos_jar.glb |
| `pessoas/` | UAL1_Standard.glb, UAL1_leve.glb |

O modelo Standard pesa 7.618.436 bytes e o Leve, 6.899.852 bytes. A redução do tamanho de transferência é modesta. Avaliar triângulos, materiais, texturas, ossos e animações antes de propor nova otimização.

### 6.3. Objetos procedurais

- Arquitetura: templos, colunas, casas, telhados, muralhas, torres e pórticos.
- Mobiliário: mesas, bancos, teares e móveis domésticos.
- Cerâmica: vasos, ânforas, recipientes, torno.
- Vegetação: oliveiras, ciprestes, arbustos, frutos, gramíneas.
- Agricultura: plantações, vinhas, postes, muretas.
- Iluminação: lamparinas, tochas, braseiros, chamas.
- Personagens: moradores, atletas, multidões e estátuas.
- Navegação: setas, círculos, portais e feixes luminosos.
- Ambiente: terreno, estradas, mar, céu, nuvens, estrelas.
- Religiosidade: altares, oferendas e elementos escultóricos.

Funções candidatas a integrar a biblioteca procedural: `makeFigure()`, `temple()`, `stoa()`, `stall()`, `wallSeg()`, `loom()`, `makeStatue()`, `roofGeo()` e funções de geração das oliveiras.

Não substituir indiscriminadamente objetos procedurais. Eles podem ter melhor desempenho ou maior adequação às interações específicas do jogo.

### 6.4. Catálogo futuro obrigatório

Cada modelo lógico, incluindo os nós internos dos GLBs, deverá possuir: ID estável, nome, origem, caminho, licença, região, função, dimensões, orientação, materiais, texturas, triângulos, colisores, política de LOD, possibilidade de instanciamento, qualidade visual, estado de revisão e decisão de manutenção/substituição.

A inspeção individual desses atributos permanece pendente.

## 7. Novos candidatos do 0 A.D.

Os seguintes nomes foram encontrados na árvore do espelho GitHub. Não foram baixados ou renderizados. Verificar dependências, versão, licença e duplicidade com os GLBs existentes antes da importação.

Diretórios:

- [meshes/structural](https://github.com/0ad/0ad/tree/master/binaries/data/mods/public/art/meshes/structural)
- [meshes/props](https://github.com/0ad/0ad/tree/master/binaries/data/mods/public/art/meshes/props)
- [actors/structures/athenians](https://github.com/0ad/0ad/tree/master/binaries/data/mods/public/art/actors/structures/athenians)

| Grupo | Arquivos efetivamente localizados |
|---|---|
| Pritaneu | structural/hele_Prytaneion_struct.dae; structural/hele_Prytaneion_structB.dae; structural/hele_Prytaneion_decor.dae |
| Teatro | structural/athen_theater_struct.dae; props/athen_theater_marble.dae; props/athen_theater_decor.dae |
| Templo | structural/athen_temple_struct.dae; props/athen_temple_decor.dae; props/athen_temple_propsa.dae |
| Instalação militar | structural/athen_barracks_struct.dae; props/athen_barracks_decor.dae; props/athen_barracks_shields.dae |
| Campo | structural/hele_farmstead.dae; structural/hele_corral.dae |
| Objetos | props/amphora_a.dae, amphora_b.dae, amphora_c.dae, amphora_d.dae, amphora_e.dae, bench.dae, berry_basket.dae, hay_cart.dae |

### 7.1. Fluxo de importação seletiva

1. Identificar o actor XML e sua versão.
2. Resolver malhas DAE, texturas, materiais e objetos anexos.
3. Baixar somente as dependências necessárias; verificar se há ponteiros Git LFS e obter os arquivos reais quando aplicável.
4. Montar e limpar no Blender.
5. Normalizar escala, pivô, orientação e materiais.
6. Simplificar a geometria e reduzir texturas quando necessário.
7. Exportar GLB e criar colisores apropriados.
8. Testar visualmente e medir desempenho.
9. Registrar origem, commit, créditos, licença e modificações.

### 7.2. Licenças

- 0 A.D.: os modelos convertidos continuam sob CC BY-SA 3.0 conforme a licença registrada em `modelos/0ad/LICENCA-0AD.txt`.
- Shuriken e reodesuxz: restrições à redistribuição como assets isolados; verificar a adequação da disponibilização no repositório público.
- Atena Varvakeion: licença registrada CC BY-NC-SA 4.0; considerar a limitação de uso comercial.
- Quaternius e Kenney: CC0 segundo os créditos registrados.

## 8. Jogabilidade

| Sistema | Diagnóstico | Prioridade |
|---|---|---|
| Movimento | Deslocamento direto por coordenadas | Alta |
| Câmera | Múltiplos estados especiais compartilhados | Crítica |
| Giros involuntários | Correções já feitas; regressão ainda não testada | Crítica |
| Colisões | Círculos, segmentos e retângulos orientados | Alta |
| NPCs | Deslocamento direto sem resolução equivalente à do jogador | Alta |
| Entradas e saídas | Dependem de coordenadas e colisores locais | Alta |
| Animações | Rotinas distribuídas | Alta |
| Interações | Registro em `PLACES` | Média |
| Diálogos | Compartilhados por modos e atividades | Alta |
| Minimapa | Integrado ao loop principal | Média |
| Celular | Joystick e interface adaptada, ainda sem teste real | Alta |
| Notebook escolar | Modo gráfico leve, sem benchmark | Alta |

### 8.1. Câmera e controles

Preservar correções recentes da tecla E, liberação de teclas ao perder foco, bloqueios de interface e pontos de chegada. Criar `CameraController` com autoridade exclusiva e estados de exploração, diálogo, interior, assembleia, teatro, minijogo, introdução e transição. Não usar flags independentes concorrentes para determinar a câmera.

### 8.2. Colisões e navegação

- Indexar colisores espacialmente e consultar apenas os próximos.
- Separar colisão física, oclusão visual e zonas de interação.
- Validar pontos de chegada e teleporte.
- Criar depuração visual de colisores e posições.
- Compartilhar infraestrutura de navegação com NPCs.
- Testar objetos atravessáveis, personagens presos, portas, subidas e limites do mundo.

## 9. Livro dos Deuses

O Nikos possui exploração livre, roteiro guiado e Livro dos Deuses. O último tem salvamento separado e motor concentrado nas linhas 5163–5515. Há três divindades implementadas de quinze planejadas.

### 9.1. Fluxo do capítulo 1 — Minha cidade

1. Avô entrega o livro e explica a navegação.
2. Héstia: coletar lenha, água e panela.
3. Héstia: acender o fogo (três acertos), ouvir a história e responder perguntas.
4. Atena: encontrar a sacerdotisa na Acrópole e conhecer a disputa com Poseidon.
5. Atena: observar Nike, escudo e serpente no Partenon.
6. Atena: colher azeitonas (quatro acertos), ordenar a fabricação do azeite e responder perguntas.
7. Hermes: conhecer o mito da lira com o contador de histórias.
8. Hermes: levar recados ao oleiro, padeiro e vendedor de peixe.
9. Hermes: receber uma dracma, comprar os alimentos e calcular o troco.
10. Avô: revisão final, resultado e encerramento do capítulo.

### 9.2. Aspectos a preservar

Alternativas embaralhadas, feedback imediato, dicas, tentativas sem punição, recuperação de conteúdo anterior, registro de acertos na primeira tentativa, dificuldade adaptada dos minijogos e objetivos curtos com sinalização visual.

### 9.3. Riscos por missão

| Etapa | Risco | Proposta |
|---|---|---|
| Avô | Coordenadas fixas e câmera da casa | Objetivos por ID do NPC |
| Héstia | Coleta reiniciada ao retomar | Persistir IDs dos itens |
| Héstia | Minijogo reiniciado | Persistir atividade ou checkpoint explícito |
| Atena | Câmera especial do Partenon | Controlador único de câmera |
| Atena | Dependência das coordenadas do campo | ID de região e objetivo |
| Hermes | Coordenadas fixas dos vendedores | IDs de NPCs |
| Hermes | Seleção de compras local | Estado próprio da atividade |
| Encerramento | Possível dupla contabilização de respostas | IDs persistentes de perguntas |

### 9.4. Estrutura proposta

```text
missions/
├── MissionEngine.js
├── MissionState.js
├── MissionNavigation.js
├── MissionSave.js
├── QuizEngine.js
├── RewardSystem.js
├── gods/
│   ├── hestia.js
│   ├── athena.js
│   └── hermes.js
└── chapters/
    └── chapter01.js
```

Novas divindades não devem exigir mudanças no motor gráfico, nas colisões ou nas missões anteriores.

## 10. Desempenho

Gargalos potenciais: animação de NPCs distantes, varredura linear de colisores, raycast de câmera, terreno extenso, carregamento sem divisão regional sistemática, sombras, minimapa a cada quadro, callbacks adicionais, objetos ocultos ainda em memória e dependência de CDN.

Boas práticas existentes a preservar: `InstancedMesh`, cache GLB, materiais compartilhados, controle de detalhes, culling de personagens e resolução ajustável.

| Meta proposta | Valor |
|---|---|
| Notebook escolar | 30 FPS sustentados |
| Computador intermediário | 60 FPS |
| Transferência inicial | Até 10 MB |
| Orçamento de quadro a 30 FPS | 33,3 ms |

Metas de engenharia, não medições do jogo atual. Medir FPS, tempo de quadro, draw calls, triângulos, texturas, memória, rede e erros de console por região. Registrar equipamento, navegador, resolução e modo de qualidade.

## 11. Arquitetura de destino

```text
nikos-2.0/
├── index.html
├── main.js
├── core/
│   ├── Engine.js
│   ├── GameLoop.js
│   ├── GameState.js
│   ├── GameMode.js
│   └── EventBus.js
├── player/
│   ├── Player.js
│   ├── Movement.js
│   ├── InputController.js
│   └── CameraController.js
├── systems/
│   ├── CollisionSystem.js
│   ├── NavigationSystem.js
│   ├── NPCSystem.js
│   ├── AnimationSystem.js
│   ├── InteractionSystem.js
│   ├── DialogueSystem.js
│   ├── SaveSystem.js
│   └── LightingSystem.js
├── world/
│   ├── WorldManager.js
│   ├── RegionManager.js
│   ├── Terrain.js
│   └── regions/
│       ├── casa-nikos/
│       ├── ceramico/
│       ├── agora/
│       ├── acropole/
│       ├── pnyx/
│       ├── teatro/
│       ├── pireu/
│       ├── academia/
│       ├── bairros/
│       ├── campo/
│       └── olimpia/
├── assets/
│   ├── AssetManager.js
│   ├── catalog.json
│   ├── procedural/
│   ├── models/
│   ├── textures/
│   ├── sounds/
│   └── licenses/
├── missions/
│   ├── MissionEngine.js
│   ├── chapters/
│   └── gods/
├── activities/
│   ├── pottery/
│   ├── rowing/
│   ├── assembly/
│   ├── trial/
│   ├── theatre/
│   ├── harvest/
│   └── olympics/
├── ui/
│   ├── HUD.js
│   ├── Minimap.js
│   ├── Book.js
│   ├── Menu.js
│   ├── TeacherPanel.js
│   └── styles/
├── data/
├── tests/
└── docs/
```

Estrutura proposta, não existente. Não criar todos os arquivos vazios ou fazer migração integral de uma só vez. Preservar a publicação original e compatibilidade com caminhos relativos.

## 12. Ordem de desenvolvimento

| Etapa | Trabalho | Ambiente recomendado |
|---|---|---|
| 1 | Auditoria, inventários e riscos | Chat — GPT-6.2 Thinking |
| 2 | Branch de trabalho, baseline e testes de referência | Codex ou Claude Code |
| 3 | Extrair CSS, dados, textos, configurações, catálogo | Codex ou Claude Code |
| 4 | Centralizar estado, controles, câmera, loop e colisões | Codex ou Claude Code — modelo de raciocínio forte |
| 5 | Modularizar Casa de Nikos e validar Héstia | Codex ou Claude Code |
| 6 | Separar motor de missões, diálogos e salvamento | Codex ou Claude Code — modelo de raciocínio forte |
| 7 | Migrar as demais regiões incrementalmente | Codex ou Claude Code |
| 8 | Otimizar assets e pesquisar importações seletivas | Chat para pesquisa; Code para implementação |
| 9 | Testes reais, FPS, memória, carregamento e estabilidade | Code; Chat multimodal para análise visual |
| 10 | Publicar a versão 2.0 preservando a anterior | Codex ou Claude Code |

### 12.1. Seleção de modelos

- Auditoria, planejamento e pesquisa: GPT-6.2 Thinking no Chat.
- Arquitetura: GPT-6.2 Thinking ou Claude Opus no Chat.
- Refatoração crítica: modelo de programação de maior capacidade disponível no Codex ou Claude Code.
- Extração mecânica: modelo intermediário no ambiente de código.
- Correções pequenas: Haiku ou equivalente no ambiente de código.
- Revisão visual: GPT-6.2 ou Gemini em ambiente multimodal.
- Testes automatizados: modelo de programação no Codex ou Claude Code.

## 13. Ambiente-piloto — Casa de Nikos e Héstia

Proposta análoga ao uso de 1554 como referência do Piratininga. A casa permite testar movimento, câmera, colisões, interior, NPCs, animações, diálogos, coleta, minijogos, quiz e salvamento em escala reduzida. Preservar a planta existente até haver decisão explícita de mudança visual.

Critérios de aceitação sugeridos:

- [ ] Entrar e sair da casa sem colisões incorretas.
- [ ] Abrir e fechar todos os painéis sem movimento ou giro involuntário.
- [ ] Conversar com o avô sem enquadramento obstruído.
- [ ] Coletar os três objetos e retomar após recarregar.
- [ ] Concluir o minijogo de fogo e as perguntas, inclusive após erros.
- [ ] Não contabilizar duas vezes a mesma primeira tentativa.
- [ ] Receber a recompensa uma única vez.
- [ ] Não disparar atividades da exploração livre durante a missão.
- [ ] Validar controles por teclado, mouse e toque.
- [ ] Comparar FPS, carregamento e aparência com a versão de referência.

## 14. Situação e limites da auditoria

| Área | Estado |
|---|---|
| Acesso ao GitHub e versão | Confirmado |
| Árvore de arquivos | Verificada |
| Mapeamento arquitetural | Realizado |
| Inventário de arquivos GLB | Realizado |
| Problemas estáticos | Identificados |
| Livro dos Deuses | Fluxo principal analisado |
| Candidatos 0 A.D. | Localizados no espelho GitHub |
| Revisão manual de todas as funções e objetos | Parcial |
| Inventário de todos os nós internos GLB | Pendente |
| Inspeção visual de todas as regiões | Pendente |
| Validação de malhas, texturas e escalas | Pendente |
| Testes reais de jogabilidade | Pendentes |
| Benchmark FPS e memória | Pendente |
| Alterações no repositório | Nenhuma |

O pedido original terminou truncado na seção de missões; as três divindades implementadas foram analisadas conforme o código. A arquitetura, metas e ambiente-piloto são propostas de engenharia, ainda não decisões implementadas.

## 15. Conclusão

O Nikos possui conteúdo e sistemas suficientes para justificar uma versão 2.0. A prioridade é organizar a infraestrutura antes de importar novos objetos ou ampliar a cidade. Recomenda-se iniciar a implementação por uma branch independente, testes de referência, extrações de baixo risco e pelo núcleo composto da Casa de Nikos, missão de Héstia e controlador central de câmera. A auditoria exaustiva só deve ser declarada concluída após inventário individual e testes de execução.
