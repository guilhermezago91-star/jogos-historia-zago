# Nikos 2.0 — instruções para o Claude Code

Vale para o trabalho dentro de `jogos/nikos-2/`. As regras do `CLAUDE.md` da raiz do repositório continuam valendo (português simples, professor não programa, **nada sobe sem o "pode subir" dele**, nunca `--force`).

## Regras desta pasta

1. **Não alterar `jogos/nikos/`** (versão estável) nem outros jogos. Antes de commitar: `git diff --stat e50a94a -- jogos/nikos` deve ficar vazio.
2. **Assets são só leitura e compartilhados**: ficam em `../nikos/modelos/` e `../nikos/imagens/`. Não copiar GLBs para cá e não importar assets novos sem decisão registrada em `docs/DECISOES.md`.
3. **Armazenamento isolado**: toda chave nova do `localStorage` começa com `atenas-nikos2-` ou `nikos2`. Nunca ler nem gravar as chaves da versão estável (`atenas-nikos-*`, `atenas-qualidade`, `nikosVoz`).
4. **Three.js fica na r128 (CDN)** até decisão contrária.
5. **Mudanças pequenas e identificáveis**: um assunto por commit. Preservar a quebra de linha CRLF do `index.html`.
6. Não corrigir NIK-001 a NIK-007 "de passagem": ver `docs/BUGS.md` e `docs/ROADMAP.md`.

## Mapa rápido do `index.html` (linhas aproximadas, versão auditada + 2)

Interface e CSS 1–311 · dados/base64 embutidos 316–874 · melhorias gráficas 875–1127 · motor gráfico e terreno 1128–1294 · arquitetura 1295–1901 · personagens 1902–2258 · estado do jogo 2268–2290 · lugares (`PLACES`) 2291–2746 · controles/minimapa/diálogos 2747–3005 · loop `step()` e câmera 3051–3180 · roteiro guiado 3252–3370 · carga de GLB 3386–3580 · salvamento 3607 · ciclo dia/noite 4092 · reconstrução urbana 4261 · Olímpia 4684 · Interior do Partenon 4960 · Livro dos Deuses (`MIS`) 5165–5517. Detalhes e riscos por sistema: `docs/AUDITORIA-FASE-01.md`, seção 3.

## Como testar

Servidor estático na raiz do repositório e abrir `http://127.0.0.1:8765/jogos/nikos-2/#teste`. Com `#teste`, `window.__nikos` expõe `P`, `S`, `MIS`, `JUMPS`, `jumpTo`, `begin`, `renderer`, `scene`, etc. Roteiro e resultados em `docs/TESTES.md`. Medir FPS só com a aba visível (ver NIK-008).

## Documentos

`README.md` · `AGENTS.md` · `docs/` (AUDITORIA-FASE-01, ROADMAP, BUGS, CHANGELOG, DECISOES, TESTES, ASSETS).
