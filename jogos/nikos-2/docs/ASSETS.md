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
| Three.js r128, GLTFLoader, SkeletonUtils | `js/lib/three-r128/` (0,7 MB, licença MIT na pasta); CDN jsdelivr só como reserva | cópia local no `jogo.html` (D-187); `index.html` e `map-lab.html` seguem no CDN |
| Fontes (letras) | Google Fonts | externo; sem internet, usa a letra do computador |

`NIKOS2_ASSETS` é definida no `<head>` como `"../nikos/"`. Para mudar a origem dos assets (por exemplo, na Fase 3, se os GLBs forem reorganizados) basta alterar essa constante e as duas imagens.

`readGLB()` (leitor mínimo usado só para os dois GLBs embutidos) passa por `assetURL()`: encontra o dado embutido e nunca chega à rede. Se a chave não existisse, o fallback agora seria `../nikos/<chave>`.

## Ativos embutidos em `window.ATENAS_ASSETS`

`modelos/prensa_azeite.glb`, `modelos/anfora_decorada.glb`, `sons/agora.ogg`, `sons/casa.ogg`, `sons/pnyx.ogg`, `texturas/calcada.png`, `texturas/tecido.png`. Isso explica por que esses caminhos "não existem" na árvore de arquivos (veja NIK-003 em [BUGS.md](BUGS.md)).

## Arquivos GLB usados (48 em `jogos/nikos/modelos/`; os de `nikos-2/modelos/` estão nas seções abaixo)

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

## Nikos (D-130)

`modelos/jogo/pessoas/turma/` (adultos, maduro, velho e crianca, 2,7 MB, D-186): corpos do MakeHuman/MPFB (exportação CC0), cabelos e barbas do Universal Base Characters do Quaternius (CC0), roupas próprias por script. Licença em `LICENCA.txt` na mesma pasta.

`modelos/jogo/pessoas/nikos/corpo.glb` e `cabeca.glb`: modelagem própria no Blender 4.5, por script (`docs/personagens/cabecas/corpo.py` e `modelar.py`), sem modelo externo. O encaixe nos ossos foi calculado sobre o `UAL1_leve.glb` (Quaternius, CC0), cujas animações continuam em uso.

`modelos/jogo/pessoas/nikos/andar.glb` (D-133) saiu do jogo na D-135.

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

## Taverna do Cerâmico (D-080)

O jogo modular carrega `modelos/ceramico/taverna.glb` (GLB 2.0 com imagens embutidas). A montagem adapta o tecido `art/meshes/props/ptol_market_cloth_big.dae` de Wildfire Games, 0 A.D., [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), e incorpora estante, ânfora de figuras negras, kylix e lamparina de [vinish.dev](https://vinish.dev/free-3d-models/) sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O tecido foi remodelado para os apoios; os utensílios foram redimensionados na montagem. O piso de lajes foi gravado em uma imagem embutida. A integração usa o carregador local e mantém a construção anterior como reserva.

## Modelos novos: objetos, pessoas e animais (D-085, 10/12/2026)

A branch de origem guarda os GLBs originais, o gerador Blender e o relatório. Esta etapa traz as cópias leves de `modelos/jogo/{objetos,pessoas,animais}/`, com texturas de até 1024 px e animações preservadas. O mobiliário adicional da taverna só é usado pela construção de reserva da D-080.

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
| partenon-esculturas-teste | montagem de escaneamentos Scan-the-World · **CC BY-NC-SA 4.0** | Partenon, peça de teste (D-106); download autorizado pelo professor em 14/12/2026 |
| partenon-frontoes-figuras, partenon-relevos-figuras | adaptação de escaneamentos Scan-the-World · **CC BY-NC-SA 4.0** | Partenon (D-107) |
| partenon-frontoes-cavalos, partenon-relevos-cavalos | adaptação de Wildfire Games, 0 A.D. (CC BY-SA 3.0) · **CC BY-SA 4.0** | Partenon (D-107); não fundir com as de cima |
| erecteion-cariatide | adaptação de escaneamento Scan-the-World · **CC BY-NC-SA 4.0** | Erecteion (D-108) |
| Barrel, FireTorch01_Art | sem licença registrada | **não usados** (barril anacrônico; tocha é um cartão de 2 triângulos) |

As medidas constam em `docs/RELATORIO-NOVOS-ASSETS.md` na branch de origem `nikos-2-novos-assets-objetos-pessoas-animais`.

## D-079 — 0 A.D. (Wildfire Games, CC BY-SA 3.0), em `modelos/0ad/`
`props-table-rect`, `props-well`, `props-hoe`, `props-pick`, `flora-trees-carob`, `flora-trees-olive` (.glb). Convertidos dos actors do 0 A.D.; script em `INVENTARIO-ASSETS/teste-pecas-estaticas/converter.py`.

## D-086 — Modelos isolados da padaria, estalagem e banhos

| Montagem | GLB | Triângulos | Origem |
|---|---|---:|---|
| Padaria e moinho | `modelos/padaria/padaria-moinho.glb` | 14.724 | `d947dfe` |
| Estalagem | `modelos/hospedaria/hospedaria.glb` | 19.547 | `601b759` com a oliveira atualizada em `6bfaaeb` |
| Banhos públicos | `modelos/banhos/banhos.glb` | 7.690 | `57021aa` |

Cada pasta `fonte/` conserva o Blender editável, as medidas, a circulação e os scripts de montagem e teste. Os GLBs e as fontes são cópias da branch de origem.

- **Wildfire Games / 0 A.D.**, CC BY-SA 3.0. Saco e cesto na padaria e na estalagem, poço na estalagem e nos banhos, oliveira na estalagem e tecido adaptado herdado da montagem da taverna na padaria. Os componentes derivados conservam CC BY-SA 3.0. [Projeto 0 A.D.](https://www.wildfiregames.com/) · [Licença](https://creativecommons.org/licenses/by-sa/3.0/)
- **Kenney**, Food Kit, CC0 1.0. Pão incorporado à padaria. [Kenney](https://www.kenney.nl/) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- **reodesuxz**, Low Poly Greek Temple Pack. Jarro `pithos_jar` nos três modelos e `marble_bench` na estalagem. Permissão para a redistribuição das peças incorporadas confirmada pelo professor em 10/12/2026, conforme D-086. [Pacote de origem](https://reodesuxz.itch.io/low-poly-greek-temple-pack)
- **Peças do projeto.** Paredes, pisos, coberturas e móveis reaproveitados das montagens da taverna e da padaria, e batentes, porta e cobertura de uma água do estudo arquitetônico do Níkos. Os scripts registram os componentes usados em cada montagem. Os créditos da taverna continuam na D-080.

## D-089 — Exterior da Casa de Nikos (11/12/2026)

Nenhum arquivo novo. `js/mundo/casa-nikos-exterior.js` usa, como grão sobre o reboco, a textura de índice 3 de `../nikos/modelos/0ad/casas.glb` (Wildfire Games, 0 A.D., CC BY-SA 3.0, crédito já no Livro dos Deuses). Telhas, pedras, madeira e janelas são geometria e canvas do projeto.

## D-090 · Estoa Pintada

`modelos/agora/estoa-pintada.glb` é o GLB local da Estoa Pintada. O GLTFLoader r128 usa o modelo. As pinturas e os escudos permanecem no código. Créditos do modelo e do original de reserva em [LICENCAS.md](../modelos/agora/LICENCAS.md).

`modelos/agora/hefesteion-cela.glb` e `modelos/agora/estoa-real.glb` são os modelos locais da D-091. A textura das duas pinturas do Hefesteion está embutida no GLB. As coberturas são malhas separadas para a vista interna. [Créditos](../modelos/agora/LICENCAS.md)

`imagens/agora/poikile-*.webp` reúne as quatro ilustrações geradas para a D-092. O jogo aplica cada painel sobre o quadro correspondente quando a imagem carrega e mantém o canvas anterior como reserva individual. O cartão do Pórtico reutiliza a imagem de Maratona.

## Pnyx — D-139 (19/12/2026)

Modelos próprios do Níkos 2.0 em `modelos/pnyx-pessoas/`, sem novos modelos externos. Cores por vértice, Three.js r128.

- `assembleia-v2/assembleia.glb` contém seis corpos, dez cabeças, suas variantes distantes e o braço Voto. As peças partilham a origem para a montagem por `js/mundo/pnyx-assembleia-3d.js`. Gerador `assembleia.py`.
- `assembleia-v3/assembleia.glb` (D-209): mesmas peças, feitas a partir dos corpos MakeHuman do jogo (D-186), com o atributo `_MAO` nos corpos. É o que a Pnyx usa; o teatro segue no v2. Gerador `gerar.js`, roda no navegador.
- `viva/viva.bin.gz` (D-210): as dez pessoas do `assembleia-v3` fotografadas em 26 poses, sem esqueleto, em dois níveis de detalhe. Gerador `gerar-viva.js` (usa `base.js` e `poses.js`), roda no navegador a partir dos corpos MakeHuman do jogo (D-186).
- `v2/orador.glb` (3.895 triângulos) e `v2/distancia.glb` (1.181) vêm de `orador.py` com o gerador de cabeça do projeto `modelar.py` ao lado. O braço usa a chave Discurso.
- Para gerar em processo separado com Blender 4.5, use `blender -b --factory-startup -P assembleia.py` ou `blender -b --factory-startup -P orador.py` na pasta respectiva. Os scripts limpam a cena do processo e regravam os arquivos gerados.

## Pnyx I — D-140 (19/12/2026)

A cantaria, os afloramentos e o apoio ritual são gerados localmente em js/mundo/pnyx-pedra.js. O conjunto usa o gerador de vasos do jogo e as rotinas de plantio de flora-corredor.js. Reutiliza árvores e arbustos do acervo 0 A.D. (Wildfire Games, CC BY-SA 3.0), identificados por trees-olive, trees-mediterranean-cypress e bushes-medit-scrub-01. Sem novos arquivos binários ou alterações nos modelos compartilhados.

## Inventário complementar (revisão de 21/12/2026)

`jogos/nikos-2/modelos/` tem hoje 108 GLBs próprios (além dos 48 de `jogos/nikos/modelos/`). Os grupos abaixo não eram citados por nome neste documento. A origem e a licença de cada grupo estão nas decisões indicadas; **a licença de cada arquivo não foi reconferida nesta revisão**. Vários são carregados por nome montado no código (por exemplo, as casas de `residencial/`), então "não aparece no código por nome" não quer dizer "sem uso".

| Pasta | Arquivos | Tamanho | Decisão de origem |
|---|---:|---:|---|
| `modelos/0ad/` | 6 | 564 KB | D-064, D-072, D-079 (CC BY-SA 3.0, Wildfire Games) |
| `modelos/acropole/` | 14 | 22294 KB | D-102 a D-108 (montanha, Propileus, Partenon, Erecteion) e D-117 a D-119 (bronzes e cavalo de Troia) |
| `modelos/agora/` | 4 | 2497 KB | D-088 (Zeus Eleutherios), D-097 (estátuas), D-098 (Tiranicidas) |
| `modelos/jogo/animais/` | 4 | 2733 KB | D-085 (modelos novos) |
| `modelos/jogo/objetos/` | 19 | 11229 KB | D-085 (modelos novos) |
| `modelos/jogo/pessoas/` | 3 | 3406 KB | D-085 (soldados) e D-130 (Nikos, em `pessoas/nikos/`) |
| `modelos/residencial/casas/` | 21 | 12319 KB | D-074 e D-081 (casas residenciais) |
| `modelos/residencial/casas-q022/` | 6 | 3279 KB | D-076 (quarteirão 022) |
| `modelos/residencial/casas-v2/` | 13 | 6470 KB | D-074 (casas v2) |
| `modelos/residencial/pilotos/` | 3 | 516 KB | D-074 (pilotos 019, 065 e 067) |

## D-129 — Rochas do Areópago (16/12/2026)

`modelos/0ad/geology-rocks.glb` (5.608 bytes, nós `rocha-a` com 61 triângulos e `rocha-c` com 56). Forma de `art/actors/geology/gray_rock1.xml` e `highland2.xml`, do 0 A.D. **Arte: Wildfire Games, CC BY-SA 3.0** (https://creativecommons.org/licenses/by-sa/3.0/); o arquivo convertido continua sob a mesma licença. Alterações: pivô no chão, conversão para GLB, sem textura (o jogo aplica o desenho de calcário próprio). Crédito no Livro dos Deuses e em `modelos/0ad/LICENCA-0AD.txt`.

## Carpintaria (D-158)

- `modelos/carpintaria/carpintaria.glb`: modelo próprio, feito no Blender 4.5 por `modelos/carpintaria/fonte/gerar_carpintaria.py` (reaproveita o gerador do quarteirão 024). 966 KB, 8.827 triângulos, 6 materiais. Inclui a enxó e a tábua que as pessoas carregam.

## Curtume (D-159)

- `modelos/curtume/curtume.glb`: modelo próprio, feito no Blender 4.5 por `modelos/curtume/fonte/gerar_curtume.py` (reaproveita os geradores da carpintaria e do quarteirão 024; rodar em `entregas/lote-01-curtume/blender/`). 1,1 MB, 10.749 triângulos, 7 materiais. Inclui o raspador e a hídria que as pessoas usam. A oliveira é a do 0 A.D. (CC BY-SA 3.0), já creditada no Livro.

## Pátio de cargas (D-160)

- `modelos/patio-de-cargas/patio.glb`: modelo próprio, feito no Blender 4.5 por `modelos/patio-de-cargas/fonte/gerar_patio.py` (reaproveita os geradores do curtume, da carpintaria e do 024; rodar em `entregas/lote-01-patio-de-cargas/blender/`). 17.727 triângulos, 6 materiais. Inclui a carga do burro, o fardo do ajudante e o cabresto.
- Burro: `../nikos/modelos/0ad/donkey.glb`, já usado na Ágora (CC BY-SA 3.0, já creditado).

## Cantaria e eira (D-161 e D-162)

- `modelos/cantaria/cantaria.glb` (10.913 triângulos) e `modelos/eira/eira.glb` (19.514 triângulos): modelos próprios, feitos no Blender 4.5 por `modelos/cantaria/fonte/gerar_cantaria_e_eira.py` (reaproveita os geradores do pátio de cargas, do curtume, da carpintaria e do 024; rodar em `entregas/lote-01-cantaria-e-eira/blender/`). Incluem o que as pessoas levam na mão (maço, cinzel, bloco, vara, peneira e saco).
- A oliveira dentro dos dois arquivos é a do 0 A.D. já usada no jogo (CC BY-SA 3.0, crédito no Livro, D-064).

## Sítio de família (D-163)

- `modelos/sitio/sitio.glb` (58.632 triângulos, 4,3 MB): modelo próprio, feito no Blender 4.5 por `modelos/sitio/fonte/gerar_sitio.py` (reaproveita os geradores da cantaria e da eira; rodar em `entregas/sitio-de-familia/blender/`). Inclui a carroça, a roda, a carga, a mó de cima, a hídria e o saco.
- Burros, cabras, galinhas e oliveiras são os do 0 A.D. já usados no jogo (CC BY-SA 3.0, crédito no Livro, D-064).

## Vinhas e casa do azeite (D-164)

- `modelos/vinhas-e-olival/vinho.glb` (cerca de 60 mil triângulos, 4,1 MB) e `azeite.glb` (cerca de 45 mil, 2,9 MB): modelos próprios, feitos no Blender 4.5 por `modelos/vinhas-e-olival/fonte/gerar_vinhas_e_olival.py` (reaproveita os geradores anteriores; rodar em `entregas/vinhas-e-olival/blender/`). Incluem três videiras, varas, cesto, rolo, alavanca, pano e concha. No jogo as videiras são repetidas em bloco.

## Muralhas Longas (D-165)

- `modelos/muralhas-longas/muralhas-longas.glb` (0,7 MB; cerca de 7.500 triângulos): modelo próprio, feito no Blender 4.5 por `fonte/gerar_muralhas.py`. Os muros e as torres são cópias repetidas da mesma peça. Barcos, burro e plantas: 0 A.D., já no acervo.

## Rios (D-166)

- `modelos/rio/rio.glb` (0,5 MB): quatro pontes (cerca de 900 triângulos cada), três pedras, junco, espadana e loendro. Modelo próprio, feito no Blender 4.5 por `fonte/gerar_rio.py`; textura de madeira reaproveitada das Muralhas Longas.

## Cachorro com esqueleto (D-168)

- `modelos/jogo/animais/dog.glb` (0,3 MB): derivado do `dog.glb` do 0 A.D. (mesma origem e licença do original em `jogos/nikos/modelos/0ad/`), com ossos e animações feitos por `fonte/animar_cachorro.py`.

## Fonte Calírroe (D-169)

- `modelos/calirroe/calirroe.glb` (0,8 MB, 9,4 mil triângulos): feito no Blender para este jogo; fonte em `modelos/calirroe/fonte/gerar_calirroe.py`, texturas próprias.
- `modelos/necropole/necropole.glb` (9.580 triângulos em seis peças): modelo próprio, feito no Blender 4.5 por `modelos/necropole/fonte/gerar_necropole.py` (D-171).

## Árvores próprias (D-195, 30/12/2026)
- `modelos/flora/oliveira.glb`, `platano.glb`, `platano-alto.glb` e `loureiro.glb`: feitos para o projeto por `modelos/flora/fonte/gerar_arvores.py` (forma e textura geradas por código, sem material de terceiros). De 344 a 862 triângulos cada.

## Cavalo e soldados leves (D-201 e D-202, 30/12/2026)
- `modelos/jogo/animais/cavalo.glb` (344 KB, 9 mil triângulos, animações Walk e Idle): modelo próprio, `docs/modelagem/cavalo-montado.py`.
- `modelos/jogo/pessoas/hoplita-leve.glb`, `arqueiro-leve.glb` e `estratego-leve.glb`: os `greek-*` já usados no jogo, reunidos numa malha e numa imagem só por `docs/modelagem/juntar_materiais.py`; mesma origem e licença.

Procissão no Hefesteion (D-204): sem arquivo de modelo novo. Usa `modelos/jogo/animais/bull.glb` com outra cor e enfeites, as pessoas do jogo e objetos feitos no código.
