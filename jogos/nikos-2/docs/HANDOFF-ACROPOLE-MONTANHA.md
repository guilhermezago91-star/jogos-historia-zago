# Montanha da Acrópole no Blender (passagem)

Branch `nikos-2-acropole-topografia`, a partir de `11a108f` (nikos-2-paridade). Pasta: `wt-nikos-acropole`. Nada enviado ao GitHub.

## Decisões do professor (13/12/2026)
- Opção C: montanha inteira no Blender.
- Aprovou fazer a preparação e a peça de teste da face norte, com as 6 fotos da Wikimedia só como referência (fora do repositório).
- Adotado no plano que ele aprovou: mapa (Planta C) e altura ficam como estão; só muda a parede de pedra.

## Onde paramos
Etapa 2 pronta, **aguardando aprovação visual**. Só aparece com `?montanha=nova`; sem isso, o jogo é o de antes.
Registrar em DECISOES.md (próximo número livre) só depois do ok.

## Como funciona
- `docs/modelagem/relevo-acropole.json`: altura (`Hg`) e chão andável, exportados do jogo, passo 1 u.
- `docs/modelagem/acropole-montanha.py` (e `.blend`): gera rocha, muralha e posições do mato; exporta `modelos/acropole/montanha-norte.glb` e `mato-norte.json`.
- `js/mundo/acropole-montanha.js`: carrega o GLB, rebaixa o terreno só debaixo da rocha e esconde a muralha e o memorial antigos. A muralha antiga, invisível, continua segurando a câmera.
- Chão, inclinação e colisão não mudaram (`Hg`, `addOBB`). Se o GLB falhar, fica o visual antigo.

## Próximos passos
1. Leste, sul e oeste, uma face por vez: acrescentar em `FACES` (JS) e generalizar `trecho()` (Python). As emendas lisas nas duas pontas da face norte são provisórias.
2. Bastião de Nice, base dos Propileus e rampa.
3. Acabamento e conferência geral.

## Pontos de atenção
- A face norte tem 29 mil triângulos e 2,4 MB. O teto proposto no pacote é 60 mil e 5 MB para a montanha toda: as outras faces precisam de menos triângulos, ou reduzir esta.
- O sol do jogo vem do sudoeste e a face norte fica à sombra: a claridade está pintada nos vértices (`LUZ`). Nas outras faces, rever essa direção.
- Tambores em pé, com o lado curvo para fora, é leitura de memória do muro norte real: conferir em fonte antes de fechar. Restos de azul nos tríglifos e as posições das grutas são hipótese/composição.

## Testes (13/12/2026, Chrome sem janela, 1366 × 768)
| | Antes da tarefa | Agora, sem a peça | Agora, com `?montanha=nova` |
|---|---|---|---|
| `acropole-teatro` | 40 de 40 | 40 de 40 | 40 de 40 |
| `fumaca` | 283 de 283 | 283 de 283 | 281 de 283 |

As duas falhas com a peça: (1) `montanha-norte.glb` não está na lista de GLBs autorizados de `tests/fumaca.js`; incluir só com a aprovação e a decisão registrada. (2) `favicon.ico` 404: pedido automático do navegador, o jogo não tem esse arquivo; não vem da peça.
Chão: 3.761 pontos andáveis conferidos, nenhuma rocha acima do pé; maior diferença entre pé e terreno na faixa da colina caiu de 0,79 para 0,58 (a meta de 0,05 não é atingida, e já não era antes).
Desenho: +6 chamadas e +32 mil triângulos na vista da Ágora (691 → 697; 774 mil → 806 mil). FPS em computador escolar: não medido.
Rodar uma bateria de cada vez: duas ao mesmo tempo travaram.
