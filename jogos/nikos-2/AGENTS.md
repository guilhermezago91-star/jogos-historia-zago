# AGENTS.md — Nikos 2.0 (para Codex e outros agentes)

Projeto: versão experimental do jogo **O dia de Nikos (Atenas, 415 a.C.)**, em `jogos/nikos-2/`. Réplica funcional de `jogos/nikos/`, preparada para modularização futura. Leia `README.md` e `docs/AUDITORIA-FASE-01.md` antes de mexer.

## Limites

- Não modificar `jogos/nikos/` nem outros jogos do repositório.
- Não duplicar nem alterar os GLBs: use `../nikos/modelos/` e `../nikos/imagens/` (somente leitura). Não importar modelos do 0 A.D. ou de outra origem sem decisão em `docs/DECISOES.md`.
- Chaves do `localStorage` próprias: `atenas-nikos2-progresso-v1`, `atenas-nikos2-missao-v1`, `atenas-nikos2-qualidade`, `nikos2Voz`.
- Three.js r128 via CDN. Não atualizar sem decisão registrada.
- Não fazer `git push`, `--force`, merge em `main` ou publicar sem autorização expressa do professor (regra do `CLAUDE.md` da raiz). Hospedagem: somente GitHub Pages.
- Não corrigir os problemas NIK-001 a NIK-007 fora de uma fase que os trate (ver `docs/ROADMAP.md`).

## Convenções

- Idioma: português do Brasil em documentação, comentários novos e mensagens de commit.
- `index.html` usa quebra de linha CRLF; preserve.
- Commits pequenos, um assunto cada. Atualize `docs/CHANGELOG.md` e, se houver decisão nova, `docs/DECISOES.md`.
- Não inventar resultados de teste: registre em `docs/TESTES.md` o que foi executado e o que não foi.

## Execução e teste

```powershell
python -m http.server 8765
# abrir http://127.0.0.1:8765/jogos/nikos-2/#teste
```

`window.__nikos` (só com `#teste`) expõe o estado interno para testes. O roteiro de testes de referência e as limitações conhecidas estão em `docs/TESTES.md`.
