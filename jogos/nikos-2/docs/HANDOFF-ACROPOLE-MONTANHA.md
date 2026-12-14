# Montanha da Acrópole no Blender (passagem)

Branch `nikos-2-acropole-topografia`, a partir de `11a108f` (nikos-2-paridade). Pasta: `wt-nikos-acropole`. Nada enviado ao GitHub.

## Decisões do professor (13/12/2026)
- Opção C: montanha inteira no Blender.
- Aprovou fazer a preparação e a peça de teste da face norte, com as 6 fotos da Wikimedia só como referência (fora do repositório).
- Adotado no plano que ele aprovou: mapa (Planta C) e altura ficam como estão; só muda a parede de pedra.

## Onde paramos
Montanha aprovada pelo professor e ligada por padrão em 14/12/2026 (D-102). `?montanha=antiga` volta à encosta anterior.

## Como funciona
- `docs/modelagem/relevo-acropole.json`: altura (`Hg`) e chão andável, exportados do jogo, passo 1 u.
- `docs/modelagem/acropole-montanha.py` (e `.blend`): gera rocha, muralha e posições do mato; exporta `modelos/acropole/montanha-<lado>.glb` e `mato.json`.
- `js/mundo/acropole-montanha.js`: carrega o GLB, rebaixa o terreno só debaixo da rocha e esconde a muralha e o memorial antigos. A muralha antiga, invisível, continua segurando a câmera.
- Chão, inclinação e colisão não mudaram (`Hg`, `addOBB`). Se o GLB falhar, fica o visual antigo.

## Próximos passos
1. Medir em computador escolar.
2. Juntar na `nikos-2-paridade` (só `--ff-only`, com o ok do professor).

## Pontos de atenção
- 63.124 triângulos (teto proposto no pacote: 60 mil) e 4,1 MB (teto: 5 MB). `aliviar()` regrava normais e cores em 8 bits.
- Oeste: a linha da muralha continua com u < 0 (arrimo do pátio) e u > CM (borda da rampa). `livrar()` afasta a mureta do chão andável; `mover_terreno()` gera `chao-oeste.json`.
- A mureta não tem colisão própria: fica onde a inclinação já impede Nikos de andar.
- O sol do jogo vem do sudoeste; a claridade pintada (`luz(u)`) acompanha cada lado.
- Tambores em pé no muro norte: fontes confirmam o reaproveitamento, não a posição (D-102).

## Testes (13/12/2026, Chrome sem janela, 1366 × 768)
| | Antes da tarefa | Agora, sem a peça | Agora, com `?montanha=nova` |
|---|---|---|---|
| `acropole-teatro` | 40 de 40 | 40 de 40 | 40 de 40 |
| `fumaca` | 283 de 283 | 283 de 283 | 281 de 283 |

As duas falhas com a peça: (1) `montanha-norte.glb` não está na lista de GLBs autorizados de `tests/fumaca.js`; incluir só com a aprovação e a decisão registrada. (2) `favicon.ico` 404: pedido automático do navegador, o jogo não tem esse arquivo; não vem da peça.
Chão: 3.761 pontos andáveis conferidos, nenhuma rocha acima do pé; maior diferença entre pé e terreno na faixa da colina caiu de 0,79 para 0,58 (a meta de 0,05 não é atingida, e já não era antes).
Desenho: +6 chamadas e +32 mil triângulos na vista da Ágora (691 → 697; 774 mil → 806 mil). FPS em computador escolar: não medido.
Rodar uma bateria de cada vez: duas ao mesmo tempo travaram.

### Volta de três lados (13/12/2026)
Com `?montanha=nova` e sem: `acropole-teatro` 40 de 40, `fumaca` 283 de 283. As duas falhas acima foram resolvidas (GLBs autorizados pela D-102; ícone embutido).
12.340 pontos andáveis: nenhuma rocha acima do pé; maior diferença pé/terreno 0,58 (antes 0,79). Sem furos nas 8 vistas com o terreno pintado de rosa.
Vista da Ágora: 691 → 701 chamadas, 774 mil → 842 mil triângulos. FPS em computador escolar: não medido.

### Montanha completa (13/12/2026)
Com `?montanha=nova` e sem: `acropole-teatro` 40 de 40, `fumaca` 283 de 283.
13.983 pontos andáveis, rampa incluída: 17 têm piso novo acima do pé, no máximo 0,15 u (lajes); nenhuma rocha ou mureta. Maior diferença pé/terreno 0,68 (antes 0,96).
Vista da Ágora: 691 → 704 chamadas, 774 mil → 850 mil triângulos. FPS em computador escolar: não medido.

### Acabamento (14/12/2026)
Com `?montanha=nova` e sem: `acropole-teatro` 40 de 40, `fumaca` 283 de 283.
`comGrao()` (acropole-montanha.js) desenha o grão da pedra num canvas e o projeta pelos três lados; o piso (`Piso_oeste`) fica sem ele. `calcada()` é uma superfície só, com as juntas na cor.
13.983 pontos andáveis: piso no máximo 0,09 u acima do pé; nenhuma rocha ou mureta. Maior diferença pé/malha do terreno 0,72 (antes 0,96).
Vista da Ágora: 691 → 705 chamadas, 774 mil → 854 mil triângulos. FPS em computador escolar: não medido.

### Ligada por padrão (14/12/2026)
Jogo normal e com `?montanha=antiga`: `acropole-teatro` 40 de 40, `fumaca` 283 de 283.
