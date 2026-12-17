# AGENTS.md — Nikos 2.0 (para Codex e outros agentes)

Projeto: versão nova do jogo **O dia de Nikos (Atenas, 415 a.C.)**, em `jogos/nikos-2/`.

- `jogo.html` + `js/` + `css/`: **protótipo modular** (Fases 3 e 5) — Planta C e o capítulo 1 inteiro (Héstia, Atena, Hermes, Livro dos Deuses). Trabalho novo é aqui. Comece por `docs/ARQUITETURA.md` e abra só os módulos da tarefa.
- `index.html`: réplica do jogo estável, só leitura; fonte do que falta migrar.
- `map-lab.html`: laboratório da Planta C e da câmera, só referência.

## Protocolo permanente

Leia o [PROTOCOLO-DESENVOLVIMENTO.md](../../PROTOCOLO-DESENVOLVIMENTO.md) da raiz antes de iniciar. Preserve paridade de conteúdo, Planta C, arquitetura modular, testes anteriores e a versão estável. Não aceite perdas sem aprovação, não refatore sem necessidade, não crie clones/worktrees/branches desnecessários e não antecipe otimizações. As regras específicas abaixo continuam valendo.

**Modelos 3D novos:** vale a diretriz "Modelagem 3D com Blender" do protocolo (consultar `Memoria-Central/13-IA/13-Biblioteca-de-Skills.md`, aprovação do professor, GLB validado no Three.js r128 antes de integrar). Importar modelo novo continua exigindo decisão em `docs/DECISOES.md`. Nenhuma modelagem começa sem pedido.

## Limites

- Não modificar `jogos/nikos/` nem outros jogos do repositório.
- Não duplicar nem alterar os GLBs: use `../nikos/modelos/` e `../nikos/imagens/` (somente leitura; caminho em `js/config.js`). Não importar modelos novos sem decisão em `docs/DECISOES.md`.
- Chaves do `localStorage` próprias: protótipo `atenas-nikos2-modular-missao-v1`; réplica `atenas-nikos2-progresso-v1`, `atenas-nikos2-missao-v1`, `atenas-nikos2-qualidade`, `nikos2Voz`.
- Three.js r128 via CDN, módulos ES nativos, sem build. Sem dependências novas sem autorização.
- Não fazer `git push`, `--force`, merge em `main` ou publicar sem autorização expressa do professor (regra do `CLAUDE.md` da raiz). Hospedagem: somente GitHub Pages.
- Não corrigir NIK-001 a NIK-007 no `index.html` fora de uma fase que os trate (ver `docs/ROADMAP.md`).

## Convenções

- Português do Brasil em documentação, comentários e commits.
- Um módulo = uma responsabilidade; `mundo/` não importa `jogador/`, `ui/` nem `missao/`. Sem dependência circular.
- Commits pequenos, um assunto cada. Atualize `docs/CHANGELOG.md` e, se houver decisão nova, `docs/DECISOES.md`.
- Não inventar resultados de teste: registre em `docs/TESTES.md` o que foi executado e o que não foi.

## Execução e teste

```powershell
python -m http.server 8765
# abrir http://127.0.0.1:8765/jogos/nikos-2/jogo.html#teste
```

No console da página: `const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo` → deve dar "240 de 240 passaram" (contagem de 04/12/2026; cresce quando entram testes novos) (janela de 1366 × 768 ou maior). `window.__nikos2` (só com `#teste`) expõe estado, colisões, `simular(n)` e `perf()`.
