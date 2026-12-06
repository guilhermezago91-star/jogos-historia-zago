# block_022 · Etapa 0 · como os números foram tirados

- `medir2.py <pasta de GLBs>`: mede cada casa direto da malha (beiral = menor altura das telhas, cumeeira = maior, piso, portas = peças de madeira altas e finas). Não usa escala declarada. Saída: `medidas.json`.
- `coberto.py <pasta>`: área coberta real (projeção das telhas no chão, grade de 0,1 u). Saída: `coberto.json`.
- `propostas.py <saida.html>`: as três alternativas (lotes, giros, pátios, vielas, muros), conferência de que tudo cabe no polígono do block_022 e percentuais; gera `../propostas-etapa0.html`.

GLBs medidos: `Codex/2026-12-06/files-pasted-by-the-user-nikos-2/outputs/NIKOS-2-ARQUITETURA-EXPERIMENTAL/glb/casas` (chaves `casas/…`) e `jogos/nikos-2/modelos/residencial/casas-v2` (chaves `casas-v2/…`). Rodar com `python -I`.
