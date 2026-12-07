# Nikos 2.0 — assets: onde ficam e como são carregados

## Regra desta fase

`jogos/nikos-2/` **não contém** modelos, imagens, texturas ou sons próprios. Os arquivos de `jogos/nikos/` são usados como **recursos compartilhados somente para leitura**. Nenhum GLB foi copiado, movido, convertido ou editado, e nenhum asset novo foi importado (inclusive do 0 A.D.).

## Como os caminhos são resolvidos

| Tipo | Origem no código | Caminho final (a partir de `jogos/nikos-2/`) |
|---|---|---|
| GLBs externos da réplica (`index.html`) | `glb('pasta/arquivo.glb')` → `LOADER.load(NIKOS2_ASSETS+'modelos/'+path)` (GLTFLoader do Three.js r128) | `../nikos/modelos/<pasta>/<arquivo>.glb` |
| GLBs externos do jogo modular (`jogo.html`) | `carregarGLB(path)` em `js/motor/assets.js`, com `ASSETS = '../nikos/'` de `js/config.js` | `../nikos/modelos/<pasta>/<arquivo>.glb` |
| Imagens dos mapas | `<img src="../nikos/imagens/mapa-grecia.svg">` e `mapa-sicilia.jpg`, dentro de strings JS | `../nikos/imagens/` |
| Texturas dos GLBs | embutidas nos GLB, exceto `Textures/colormap.png` da pasta `comida/` (resolvida pelo GLTFLoader relativa ao GLB) | `../nikos/modelos/comida/Textures/colormap.png` |
| Ativos embutidos (base64) | `window.ATENAS_ASSETS` + `assetURL(path)` | dentro do `index.html`, sem requisição |
| Three.js, GLTFLoader, SkeletonUtils, fontes | CDN (cdnjs, jsdelivr, Google Fonts) | externo, igual ao original |

`NIKOS2_ASSETS` é definida no `<head>` como `"../nikos/"`. Para mudar a origem dos assets (por exemplo, na Fase 3, se os GLBs forem reorganizados) basta alterar essa constante e as duas imagens.

`readGLB()` (leitor mínimo usado só para os dois GLBs embutidos) passa por `assetURL()`: encontra o dado embutido e nunca chega à rede. Se a chave não existisse, o fallback agora seria `../nikos/<chave>`.

## Ativos embutidos em `window.ATENAS_ASSETS`

`modelos/prensa_azeite.glb`, `modelos/anfora_decorada.glb`, `sons/agora.ogg`, `sons/casa.ogg`, `sons/pnyx.ogg`, `texturas/calcada.png`, `texturas/tecido.png`. Isso explica por que esses caminhos "não existem" na árvore de arquivos (veja NIK-003 em [BUGS.md](BUGS.md)).

## Arquivos GLB usados (48 no repositório)

Os 48 GLBs de `jogos/nikos/modelos/` ficam como na auditoria ([AUDITORIA-FASE-01.md](AUDITORIA-FASE-01.md), seção 6): 0 A.D. (22), Kenney (12), Shuriken Studio (5), reodesuxz (6), Quaternius (2), Scan-the-World (1). Na carga inicial de teste, o servidor local registrou **45 requisições** a `/jogos/nikos/modelos/...`, todas com resposta 200 e **nenhuma** a `/jogos/nikos-2/modelos/...`. Os arquivos carregados sob demanda não foram todos exercitados (ex.: `UAL1_Standard.glb`).

## Licenças

Preservadas onde estão: `jogos/nikos/modelos/0ad/LICENCA-0AD.txt`, `comida/LICENCA-Kenney.txt`, `estatuas/LICENCA-athena-varvakeion.txt`, `gregos/LICENCA-Shuriken.txt`, `lowpoly/LICENCA-reodesuxz.txt`, `pessoas/LICENCA-Quaternius.txt`. Os créditos continuam em `jogos/nikos/LEIA-ME.md` e no `README.md` desta pasta.

Pendências de licença apontadas na auditoria, **não resolvidas** aqui: o pacote Shuriken não permite redistribuir os modelos soltos (o repositório é público); a Atena Varvakeion é CC BY-NC-SA 4.0 (uso não comercial).

reodesuxz: o professor informou em 06/12/2026 que o pacote é de licença MIT, livre, e isso vale para o projeto. O arquivo guardado em `jogos/nikos/modelos/lowpoly/LICENCA-reodesuxz.txt` ainda traz o texto antigo (sem redistribuição); não foi alterado porque a pasta do Nikos estável não se mexe.

## Dependência entre as duas pastas

Remover ou renomear `jogos/nikos/modelos/` ou `jogos/nikos/imagens/` quebra **as duas** versões. Qualquer reorganização de assets precisa revisar os caminhos da versão estável, `NIKOS2_ASSETS` na réplica e `ASSETS` no jogo modular.

## Pessoas animadas

`modelos/pessoas/UAL1_leve.glb` (Universal Animation Library, Quaternius; licença em `modelos/pessoas/LICENCA-Quaternius.txt`) é lido da versão estável, sem cópia, por `js/personagens/animado.js`. No jogo modular, o carregamento aplica o corpo animado a Nikos e aos NPCs elegíveis. Se a carga falhar, as figuras procedurais continuam visíveis. O `UAL1_Standard.glb` (versão pesada) não é usado.

O patrulheiro da Ágora carrega `0ad/helmet.glb`, `0ad/shield.glb` e `0ad/spear.glb` pelo mesmo caminho compartilhado. As peças procedurais só são ocultadas quando os três modelos estão presos aos ossos. Ver D-054.

## Cerâmico (Fase 6.2)

Sem arquivo novo, lidos de `../nikos/modelos/` sem cópia: `gregos/classical-pottery-set.glb` (vasos da oficina; mesmo arquivo do original), `0ad/casas.glb` (ver abaixo; o nó `gate` de `0ad/muralha.glb` foi usado no Dípilo até a D-033 e saiu: o pátio é procedural) e `0ad/casas.glb` (nós `houseA` a `houseD`, casas das fachadas da praça das Oficinas).

## Ágora (Fase 6.1)

Sem arquivo novo. `0ad/agora0ad.glb`, nó `stoa` (o mesmo do original), lido de `../nikos/modelos/` sem cópia, instanciado nas quatro estoas por `mundo/agora.js` (`criarKit` + `instanciarKit`). O nó `market` do mesmo arquivo **não** é usado (as barracas continuam procedurais, `mundo/mercado.js`). Hefesteion, Tholos, Bouleutério, Heliaia, fonte e monumentos são procedurais (caixas, cilindros e a figura humana do jogo, sem GLB). Inspeção do modelo: 5 partes, 3.532 triângulos, tamanho normalizado 0,756 × 0,309 × 0,256 (comprimento × altura × fundura), colunata e quadros pintados voltados para +z, parede cega e escudo atrás.

## Fase 7.4 (Ágora): modelos compartilhados usados pela ágora
`0ad/ferreiro.glb` (nós `blacksmith`, `anvil`), `0ad/carga.glb` (nó `crates`), `0ad/handcart.glb`, `0ad/donkey.glb`, `0ad/dog.glb`, `0ad/agora0ad.glb` (nós `stoa`, `market`) e `lowpoly/marble_bench.glb`, todos de `../nikos/modelos/`, carregados por `motor/assets.js`. Mesma origem e licença do Nikos 1.0 (0 A.D., ver `LICENCA-0AD.txt`). Decisão: D-046.

## Academia (D-062)
Sem arquivo novo. `0ad/gymnasium.glb` (1.617.868 bytes, 6 malhas, 5.311 triângulos medidos), o mesmo do Nikos 1.0, lido de `../nikos/modelos/` sem cópia e instanciado uma só vez por `mundo/academia.js`. Retirados em memória: escudos (240 triângulos), ciprestes (322), lanças cruzadas da fachada e relevo dos frontões. Dependência registrada: o Liceu e Olímpia (Zeus; corrida, disco e salto) ficam para outras etapas.

## Flora do corredor (D-064): únicos arquivos GLB em `nikos-2/`
`modelos/0ad/flora-trees-mediterranean-cypress.glb` (305.324 bytes, 268 triângulos) e `modelos/0ad/flora-bushes-medit-scrub-01.glb` (144.380 bytes, 76 triângulos), variante `engine` do acervo `rxr1/0ad-art-glb` (Hugging Face), sem Meshopt. **Arte: Wildfire Games (https://www.wildfiregames.com/), 0 A.D., licença CC BY-SA 3.0** (https://creativecommons.org/licenses/by-sa/3.0/). Fonte: gitea.wildfiregames.com/0ad/0ad, `art/actors/flora/`. Convertidos para .glb por terceiros (o acervo), também sob CC BY-SA 3.0. Crédito visível no Livro dos Deuses. `LICENCA-0AD.txt` na mesma pasta. Examinado e **não** importado: `flora-trees-aleppo-pine.glb` (1.064 triângulos).

## Cinco peças do 0 A.D. do Nikos 1.0 (D-072, 05/12/2026)

Lidas no lugar, por `carregarGLB`, de `../nikos/modelos/0ad/` (`bairros.glb` e `campo.glb`); nada copiado nem alterado. Medidas feitas em Chrome automatizado, Three r128, peça isolada (imagens `img/pecas0ad-inspecao-1.png` e `-2.png`). Frente do modelo = +z. Licença: a mesma do 0 A.D. já creditada no Livro (CC BY-SA 3.0).

| Peça | Arquivo | Tamanho em jogo (largura × altura × fundo, u) | Triângulos / partes / materiais | Texturas | Adequação a Atenas, 415 a.C. |
|---|---|---|---|---|---|
| `shrine1` | bairros.glb | 5,0 × 3,2 × 3,9 | 3 754 / 6 / 6 (3 com recorte de transparência) | 512×256 a 1024×1024 | Pequeno santuário/edícula com colunas e telhado de duas águas: plausível como santuário de rua. **Aprovada.** |
| `shrine2` | bairros.glb | 5,0 × 3,8 × 5,0 (redonda) | 3 277 / 1 / 1 | 1024×512 | Tholos/pequeno templo redondo com colunas: forma conhecida no mundo grego (a Tholos da Ágora é de 465 a.C.). **Aprovada**, como santuário genérico, sem atribuir a um deus. |
| `storehouse` | bairros.glb | 7,8 × 6,3 × 8,0 | 3 625 / 5 / 5 | 256×256 a 1024×512 | Armazém de pedra e madeira com telha; sem anacronismo visível. **Aprovada.** |
| `farm` | campo.glb | 12,0 × 4,7 × 9,0 | 2 783 / 4 / 4 | 128×128 a 1024×1024 | Casa de sítio com cerca e carroça; plausível para o campo ático. **Aprovada.** |
| `corral` | campo.glb | 9,0 × 4,0 × 8,3 | 1 661 / 6 / 6 | 128×128 a 1024×1024 | Curral com cerca e abrigo. **Aprovada.** |

Nenhuma peça tem esqueleto, transparência de mistura nem brilho próprio. Nenhuma foi rejeitada. As escalas são menores que as nativas (ver D-072) para ficar do tamanho de Nikos e das casas vizinhas.

## Biblioteca residencial (D-074, 06/12/2026)

`modelos/residencial/` (dentro de `nikos-2/`, exceção à regra 2; ~13 MB): `casas/` com 21 GLBs `H0N_X_Tipo.glb` (7 tipologias × 3 variantes, revisão do Claude Opus de 06/12/2026 sobre a base do Codex; pivô no centro do lote, base em y = 0, três nós: "Alvenaria e pisos", "Coberturas removíveis", "Vida doméstica"; cores sólidas, sem textura) e `pilotos/implantacao-019|065|067.glb` (muros, fundações, degraus, pátios e portões em coordenadas do mundo). 13 casas distintas são usadas hoje (14 posições). Carregados por `carregarGLBLocal`. Autoria: Codex e Claude Opus a pedido do professor (modelos próprios, sem licença externa). Os `.blend` e scripts de origem ficam na pasta do Codex (`Revisao-Opus-2026-12-06`), preservados. `gerar-pilotos.py` e `gerar-colisoes.py` refazem `data/residencial/*.json`.

## Quarteirão experimental block_022 (D-076, aprovada em 06/12/2026)

`modelos/residencial/casas-q022/` (~3,4 MB): 6 GLBs (`H01_A_Popular`, `H02_C_PatioPopular`, `H03_C_Intermediaria`, `H04_C_Abastada`, `H05_B_Artesao`, `H06_A_Comerciante`), as mesmas plantas e lotes das `casas-v2/` com alturas na escala do Nikos. Usados só com `?quarteirao=novo` (H01_A duas vezes: 7 casas). Mesma estrutura de nós das outras casas ("Alvenaria e pisos", "Coberturas removíveis", "Vida doméstica", "Pavimento superior", "Escadas"); cores sólidas, sem textura. Carregados por `carregarGLBLocal`.

- **Autoria:** modelos originais do projeto, gerados em Blender 4.5 por script (`modelos/residencial/fonte/`: gerador do Codex revisado pelo Claude Opus e pelos Interiores, D-074/D-075; alturas pelo Claude em 06/12/2026, `gerar_q022.py`), a pedido do professor. Arquitetura, telhados, muros, móveis e objetos de pedra e madeira são próprios.
- **Objetos de terceiros:** o nó "Vida doméstica" inclui cópias da ânfora (`pithos_jar`), da taça (`kylix_cup`) e do braseiro (`brazier`) do pacote reodesuxz (`../nikos/modelos/lowpoly/`, materiais `terra`, `dark`, `bronze`, `fire`), o mesmo das casas D-074/D-075. Licença MIT, livre, conforme o professor (06/12/2026; ver "Licenças" acima): sem pendência.
- Os muros e os objetos dos pátios (poço, oliveira, lenha, cestos, ânforas, horta, forno) são geometria do próprio código (`quarteirao-experimental.js`), sem arquivo.

## Atena Prómacos (D-077)

- **Original:** `modelos/estatuas/athena_promachos.glb`, 2.099.548 bytes, 50.000 triângulos, 28.832 vértices importados. SHA-256 `de527e00812ec0ec196c9aa34ffc90ab0b68042528ae952d33f1b9f2337a1ef1`. Os créditos e a licença constam dos metadados do GLB.
- **Créditos:** *Athena Promachos*, Hephaistos. Adaptação para o Nikos 2.0 com regularização localizada da haste, tratamento da textura e do material, escala e pedestal de autoria do projeto. [Modelo original no Sketchfab](https://sketchfab.com/3d-models/athena-promachos-df9be5436cd64143974d887668d42eeb) · [Hephaistos](https://sketchfab.com/Hephaistos1) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Jogo:** `modelos/estatuas/athena_promachos_nikos2.glb`, 1.317.596 bytes, 50.084 triângulos (50.000 da figura e 84 do pedestal), duas malhas, dois materiais, JPEG 1024 × 1024 embutido, cores de vértice no pedestal e glTF 2.0 sem extensões. Bronze padrão glTF com metalicidade 0,55 e rugosidade 0,46. Pivô no chão, centro da base. O `.blend` entregue contém o original e a adaptação em cenas separadas, com textura empacotada.
- **Auditoria no Blender:** normais finitas, nenhum triângulo degenerado e nenhuma borda aberta após solda posicional numa cópia de diagnóstico. A malha exportada conserva as separações de UV e os 50 mil triângulos da estátua.


Revisão visual da Atena Prómacos (06/12/2026, Codex). No carregamento local em acropole.js, atlas do bronze em codificação linear com multiplicador RGB (1,35; 1,27; 1,12), metalicidade 0,38, rugosidade 0,48, reflexo 0,95. Pedestal bege #D6C9AE com metalicidade zero e rugosidade 0,88. O GLB original e a iluminação global foram preservados. Playwright confirmou a aparência em 1366 × 768, colisão, circulação, câmera e reserva sob HTTP 404 simulado. Aguarda avaliação visual do professor.


## Modelos novos: objetos, pessoas e animais (D-078, 07/12/2026)

Originais em `modelos/objetos/`, `modelos/pessoas/`, `modelos/animais/` (não alterados; fora do jogo, só fonte). Cópias do jogo em `modelos/jogo/{objetos,pessoas,animais}/` (~17 MB), feitas por `ferramentas/preparar_assets_novos.py`: triângulos reduzidos (Decimate), texturas até 1024 px em JPEG, verniz removido dos animais, objetos parados já em metros com a base em y = 0. Pessoas e animais mantêm esqueleto e animações (pessoas: Idle, Walk, Run; animais: Idle, Walk, Trot, Gallop, Graze). Frente do modelo = +z.

| Modelo | Autor · licença | Uso |
|---|---|---|
| amphorae-rack, bell-krater, black-figure-amphora, bronze-brazier, clay-oil-lamp, doric-column, hoplite-shield, kylix-cup, lyre, marble-altar, greek-archer, greek-general, greek-hoplite, bull, dairy-cow, lamb, sheep | vinish.dev · CC BY 4.0 | todos usados, exceto `doric-column` (colunas já existem nos prédios) |
| ancient_greek_jar, greek_jar, greek_jar_2 | Davide Specchi · CC BY 4.0 | oficinas, mercado |
| greek_lyre | dimitryzub · CC BY 4.0 | Odeão |
| ancient_greek_aulos | WoodwindsRock · CC BY 4.0 | Odeão |
| greco-roman_loom | Albert Gregl · CC BY 4.0 | tear ao lado da oficina 2 |
| 1915_718_kylix | Cleveland Museum of Art · CC0 | taverna, mercado |
| grabstele__abschied_ | Museum für Kunst und Gewerbe Hamburg · CC0 | estelas do cemitério |
| ancient_greek_vase | baemar06 · **CC BY-NC-SA 4.0** | oficinas do Cerâmico; uso autorizado pelo professor em 07/12/2026 |
| Barrel, FireTorch01_Art | sem licença registrada | **não usados** (barril anacrônico; tocha é um cartão de 2 triângulos) |

Medidas de cada GLB original (triângulos → cópia do jogo) estão no relatório `RELATORIO-NOVOS-ASSETS.md`.

## D-079 — 0 A.D. (Wildfire Games, CC BY-SA 3.0), em `modelos/0ad/`
`props-table-rect`, `props-well`, `props-hoe`, `props-pick`, `flora-trees-carob`, `flora-trees-olive` (.glb). Convertidos dos actors do 0 A.D.; script em `INVENTARIO-ASSETS/teste-pecas-estaticas/converter.py`.
