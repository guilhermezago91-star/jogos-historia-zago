# Passagem: Pnyx I (Nikos 2.0)

## Estado em 19/12/2026 — D-137, D-139 e D-140

Branch de integração **nikos-2-pnyx-camera**. A cena atual tem 290 cidadãos sentados. A contagem de 253 abaixo pertence à primeira versão. A revisão D-140 preserva os modelos e os gestos. O estudo da Pnyx, a proposta das colinas e a prancha 01_Pnyx_Purificacao orientaram a revisão. Usamos a prancha para o momento ritual, mantendo a implantação da fase I.

### Planta de trabalho

- Planta C v1.8, pnyx_i. Referência em (-94,4 / 64,4). O eixo u sobe para sudoeste. O eixo v segue transversalmente. A origem local da bema é deslocada 3 unidades em v.
- Em coordenadas locais L(transversal, subida), a base mede 7 × 5, a tribuna mede 4 × 3 em L(0, −0,4) e o banco mede 10 × 1 em L(9,5, 1). O apoio desce em fiadas até o chão. Os degraus são visuais e ficam dentro do obstáculo existente. A entrada permanece livre entre os dois trechos da contenção.
- Para conferir, aproxime-se pelo caminho da Ágora, contorne o banco e abra a sessão na bema. Confira a abertura, os dois discursos, a síntese opcional, a votação e a volta dos controles de exploração.

### O que as fontes permitem afirmar

- [Kourouniotes e Thompson, Hesperia 1, 1932, p. 215](https://www.ascsa.edu.gr/uploads/media/hesperia/146476.pdf#page=126) descrevem a encosta e o trecho retilíneo da contenção da primeira fase. Evitamos reproduzir a grande estrutura semicircular posterior. Medidas, paginação das pedras e paisagismo são soluções de jogo.
- [The gods in the Athenian assembly](https://edoc.unibas.ch/entities/publication/f300f971-1bbf-4dcf-b708-d2380fad5a33) discute a purificação e as preces em Ésquines 1.23. Projetar o testemunho do século IV para 415 a.C. é uma hipótese. Os recipientes e o apoio lateral ilustram o rito. Sua presença e posição exatas são conjecturais.
- [Tucídides, VI, 24](https://verbaipsa.org/antike/thukydides/thukydides-crawley-en/) relata o receio dos opositores de parecerem maus cidadãos. A pergunta após o debate retoma esse problema. A distribuição de mãos na simulação não representa uma contagem histórica.

## Registro original de 01/12/2026

Autor e data: Claude Code (Sonnet 5.5), 01/12/2026 · Branch `nikos-2-paridade` · Decisão: D-053 · Planta C v1.6
Autorização: pedido do professor "Implementação da Pnyx I" (01/12/2026), com push autorizado na branch `nikos-2-paridade`. **Nada foi para a `main`, nada foi publicado.**

## 0. Estado

Pnyx I **implementada e testada** (`tests/fumaca.js`: **229 de 229**, 188 anteriores intactos + 41 novos; 1366 × 768, página recém-aberta, `localStorage` limpo). **Não** há aprovação humana, FPS real, custo de desenho medido, teclado físico ou celular testados (o professor adiou o desempenho para o fim das regiões).

## 1. O que foi feito, por lote (commits na branch)

| Lote | Conteúdo | Commit |
|---|---|---|
| 1 | Planta C v1.6, relevo trabalhado, terraço, muro de contenção, bema, banco dos prítanes, acesso oriental | `a0733ae` |
| 2 | Multidão (254 cidadãos), 6 oradores, 6 prítanes, escriba, 3 cartões | `20ac676` |
| 3 | Assembleia da Sicília jogável, votação por mãos, resultado histórico | `d63b20a` |
| 4 | Debates do trigo e da ponte (simulações) e menu das três reuniões | `30295cb` |
| 5 | Jantar com o voto de Nikos, Zeus; este documento e a documentação | `c86a85d` + commit de documentação |

## 2. Comparação com o Nikos 1.0 (resumida)

| Item do original | Estado |
|---|---|
| Multidão de cidadãos, em arcos, com braços que levantam | **recuperado** (instanciada; 254 contra ~300: faltam os que cairiam nos corredores das estradas e no muro; sem redução automática) |
| Bema (3 peças), banco dos prítanes, 6 prítanes, orador, escriba com tábua, pavimento, arco decorativo ao fundo | **recuperado** (prítanes sentados no banco; o original os punha em pé) |
| Arauto, Nícias, Alcibíades, discursos, mapa da expedição | **recuperado**, com texto revisto (Nícias fala duas vezes, Tucídides VI, 19-23; nota sobre as duas assembleias) |
| Votação por levantamento de mãos, apuração e resultado | **recuperado** (placar com as mãos reais da multidão; o resultado histórico vale seja qual for o voto de Nikos) |
| Relógio de água na assembleia | **diferença aprovada pelo professor** (não entra como controle habitual; o jarro de bronze e a urna de voto decorativos do original também ficaram de fora) |
| Corda vermelha e arqueiros citas | **já existiam na Ágora** (D-044); a Pnyx e o primeiro diálogo os mencionam |
| Descoberta "Assembleia", `feito('assembleia')` | **recuperado**; destrava a oferenda a Zeus (Ágora) |
| Relato do jantar | **recuperado e ampliado**: depende do voto de Nikos e de ele ter ido ou não |
| Debates do trigo e da ponte | **novos** (única ampliação autorizada), marcados como simulação, sem "certo/errado" |
| Nikos entra na multidão, tela de teletransporte | **adaptado**: vaga na multidão, câmera na bema, volta ao ponto de onde saiu |

## 3. Arquivos novos ou alterados

`data/planta-c-v1.6.json` · `js/mundo/planta.js` (`PNYX_I`, `pnyxMasc`, `pnyxUV`, relevo em `Hg`) · `js/mundo/cidade.js` (cor da terra batida) · `js/mundo/pnyx.js` · `js/mundo/pnyx-povo.js` · `js/missao/pnyx-textos.js` · `js/missao/pnyx-atividades.js` · `js/missao/pnyx-assembleia.js` (motor) · `js/missao/pnyx-sicilia.js` · `js/missao/pnyx-debates.js` · `js/missao/agora-lugares.js` (3 cartões e descobertas) · `js/missao/ceramico-atividades.js` (relato do jantar) · `js/sistemas/descobertas.js` (`desmarcarFeito`) · `js/main.js` · `tests/fumaca.js` · `js/config.js`.

## 4. Fontes, hipóteses e adaptações (separadas)

- **Evidência:** Kourouniotes e Thompson, *The Pnyx in Athens* (Hesperia 1, 1932): a fase I (c. 500 a.C.) é uma encosta natural parcialmente trabalhada. Tucídides VI, 6-26 e 43 (Sicília). Aristóteles, *Constituição de Atenas* 51 (vigias do trigo, do século IV). Tucídides III, 87 e V, 45 (terremotos de 426 e 420 a.C.).
- **Hipótese de jogo:** a forma da área (sobe para sudoeste a partir da bema, terraço com muro de contenção aberto no acesso oriental, bema modesta). Não existe planta executiva; a imagem de IA do professor **não** foi usada como planta. Declive, nível do terraço e limites de corte e aterro são **estimativas**.
- **Adaptação ao mapa:** a colina da Pnyx da Planta C (centro −110; 80, raios 33 × 46, altura 14) **não mudou**; o relevo é trabalhado só dentro de uma elipse local (`pnyx_i.area`), com corte máximo de 4,5 u e aterro máximo de 1,2 u em relação ao natural.
- **A conferir:** "alguns milhares de homens" (o original dizia 6.000); detalhes dos capítulos de Tucídides citados; a afirmação de que a Pnyx I não tinha assentos de pedra.

## 5. Pendências (nenhuma impede usar o que existe)

1. Avaliação de desempenho (FPS real, chamadas de desenho, memória) e teste humano com teclado físico e celular.
2. A multidão **não bloqueia** o caminho (como no original); só deixa corredores e a vaga de Nikos. Se o professor preferir cidadãos com colisão, é decisão a tomar.
3. A estrada das Muralhas Longas já tinha 20 pontos bloqueados a oeste de x = −170 na Planta C v1.5 (colina das Ninfas/Musas): **não é da Pnyx**; nenhum ponto novo foi bloqueado (teste). Vale uma revisão cartográfica separada.
4. Sons (`pnyx.ogg` do original), pássaros, dia e noite: não migrados (sistemas globais).
5. HANDOFF-AGORA.md, seção 4, continua desatualizado (lista como pendente o que já foi feito); a lista correta é a de PARIDADE-AGORA.md.

## 6. Como testar

`python -m http.server 8765` na raiz → `jogo.html#teste` → console: `(await (await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now())).rodar()).resumo`. Os testes da assembleia aceleram o tempo com `ASSEMBLEIA.ms` (fator de espera); em jogo normal é 1. Para jogar à mão: ir ao cartão da bema (Enter, "Assistir à assembleia"), escolher a reunião. Limpar o `localStorage` antes de uma rodada completa (as vozes e o salvamento ficam guardados).
