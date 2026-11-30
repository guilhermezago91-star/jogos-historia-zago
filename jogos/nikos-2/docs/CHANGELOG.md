# Nikos 2.0 — histórico de mudanças

## 2.0-fase2 — 29/11/2026 (branch `nikos-2-development`, base `e50a94a`)

- `jogos/nikos-2/index.html`: cópia idêntica de `jogos/nikos/index.html` (commit "copia identica").
- Isolamento (commit "isola chaves de armazenamento…"):
  - `localStorage`: `atenas-nikos-progresso-v1` → `atenas-nikos2-progresso-v1`; `atenas-nikos-missao-v1` → `atenas-nikos2-missao-v1`; `atenas-qualidade` → `atenas-nikos2-qualidade`; `nikosVoz` → `nikos2Voz`.
  - Assets: `var NIKOS2_ASSETS="../nikos/"`; `glb()` e o fallback de `assetURL()` usam essa raiz; as duas imagens de mapa apontam para `../nikos/imagens/`.
  - `<title>` com "Nikos 2.0 (experimental)"; `<meta name="robots" content="noindex">`.
- Documentação: `README.md`, `CLAUDE.md`, `AGENTS.md` e `docs/` (auditoria, roadmap, bugs, changelog, decisões, testes, assets), incluindo os testes de referência (`docs/TESTES.md`).

### Não mudou
Lógica do jogo, visual, textos, Three.js (r128 por CDN), modelos, licenças, `jogos/nikos/` e qualquer outro jogo do repositório.

### Publicação
Publicada em 29/11/2026 com autorização do professor: branch `nikos-2-development` enviada e `main` avançado de `e50a94a` para `476aa33` (só arquivos de `jogos/nikos-2/`). Endereço: https://profzago.com.br/jogos/nikos-2/ (responde 200; jogo não aberto no Pages). Ver D-010 em [DECISOES.md](DECISOES.md).
