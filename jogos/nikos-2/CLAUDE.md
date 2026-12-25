# Nikos 2.0 — instruções para o Claude Code

Vale para o trabalho dentro de `jogos/nikos-2/`. As regras do `CLAUDE.md` da raiz do repositório continuam valendo (português simples, professor não programa, **nada sobe sem o "pode subir" dele**, nunca `--force`).

## Protocolo permanente

Leia o [PROTOCOLO-DESENVOLVIMENTO.md](../../PROTOCOLO-DESENVOLVIMENTO.md) da raiz antes de iniciar. Preserve paridade de conteúdo, Planta C, arquitetura modular, testes anteriores e a versão estável. Não aceite perdas sem aprovação, não refatore sem necessidade, não crie clones/worktrees/branches desnecessários e não antecipe otimizações. As regras específicas abaixo continuam valendo.

**Modelos 3D novos:** vale a diretriz "Modelagem 3D com Blender" do protocolo (consultar `Memoria-Central/13-IA/13-Biblioteca-de-Skills.md`, aprovação do professor, GLB validado no Three.js r128 antes de integrar). Importar modelo novo continua exigindo decisão em `docs/DECISOES.md` (regra 2 abaixo). Nenhuma modelagem começa sem pedido.

## Três páginas, um só projeto

| Página | O que é | Pode editar? |
|---|---|---|
| `jogo.html` + `js/` + `css/` | **protótipo modular** (Fases 3 e 5): Planta C e o capítulo 1 inteiro (Héstia, Atena, Hermes, Livro dos Deuses). É aqui que o trabalho novo acontece. | sim |
| `index.html` | réplica completa do jogo estável; fonte do que ainda falta migrar | não (só leitura) |
| `map-lab.html` | laboratório da Planta C, câmera e movimento (D-011 a D-018) | não (referência) |

**Além do protocolo, antes de mexer no protótipo, leia `docs/ARQUITETURA.md`** (tabela de módulos e "onde mexer") e abra apenas os módulos da tarefa. Não carregue o `index.html` inteiro: busque o trecho com Grep (mapa de linhas abaixo).

## Regras desta pasta

1. **Não alterar `jogos/nikos/`** (versão estável) nem outros jogos. Antes de commitar: `git diff --stat e50a94a -- jogos/nikos` deve ficar vazio.
2. **Assets são só leitura e compartilhados**: ficam em `../nikos/modelos/` e `../nikos/imagens/` (caminho em `js/config.js`). Não copiar GLBs para cá e não importar assets novos sem decisão registrada em `docs/DECISOES.md`. Exceção já registrada (D-064): cipreste e arbusto do 0 A.D. em `modelos/0ad/` desta pasta, com crédito CC BY-SA 3.0 no Livro.
3. **Armazenamento isolado**: toda chave nova do `localStorage` começa com `atenas-nikos2-` ou `nikos2`. Nunca ler nem gravar as chaves da versão estável (`atenas-nikos-*`, `atenas-qualidade`, `nikosVoz`).
4. **Three.js fica na r128 (CDN)**. Sem build, npm, React, TypeScript, Vite ou dependência nova sem autorização.
5. **Mudanças pequenas e identificáveis**: um assunto por commit. `index.html` usa CRLF.
6. Planta C é a referência cartográfica: não redesenhar Atenas. O protótipo usa `data/planta-c-v1.9.json` (= v1.8 + Muralhas Longas, estrada do Pireu e costa, D-165; v1.8 = v1.7 + lote maior do Erecteion, D-108; v1.7 = v1.6 + lote maior dos Propileus, D-103; v1.6 = v1.5 + Pnyx I, D-053; v1.5 = v1.4 + fosso e muro de proteção do Dípilo, D-050; v1.4 = v1.3 + lotes das casas do Cerâmico, D-048; v1.3 = v1.2 + Dípilo com pátio, D-033); o `map-lab.html` continua na v1.2. Ajuste local só com decisão do professor registrada.
7. Não corrigir NIK-001 a NIK-007 no `index.html` "de passagem": ver `docs/BUGS.md`.

## Como testar o protótipo

`python -m http.server 8765` na raiz do repositório → `http://127.0.0.1:8765/jogos/nikos-2/jogo.html#teste`. No console:
`const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo` (deve dar 283 de 283 em 14/12/2026, em janela de 1366 × 768 ou maior, pois em janela pequena o NIK-014 pode falhar por poucos pixels; rode numa página recém-aberta: a ânfora da Ágora e a escolha de vozes só rodam uma vez por página; a oficina pode repetir). Funciona com a aba oculta (usa `__nikos2.simular`). FPS real só com a aba visível (NIK-008).

## Mapa rápido do `index.html` (linhas aproximadas, versão auditada + 2)

Interface e CSS 1–311 · dados/base64 embutidos 316–874 · melhorias gráficas 875–1127 · motor gráfico e terreno 1128–1294 · arquitetura 1295–1901 (casa de Nikos ~1794) · personagens 1902–2258 (`makeFigure` 1932) · estado do jogo 2268–2290 · lugares (`PLACES`) 2291–2746 · controles/minimapa/diálogos 2747–3005 · loop `step()` e câmera 3051–3180 · roteiro guiado 3252–3370 · carga de GLB 3386–3580 · salvamento 3607 · minijogo de tempo 3784 · dia/noite 4092 · reconstrução urbana 4261 · Olímpia 4684 · Interior do Partenon 4960 · Livro dos Deuses (`MIS`, `STEPS`) 5165–5517. Com `#teste`, `window.__nikos` expõe o estado da réplica.

## Documentos

`docs/ARQUITETURA.md` (comece aqui) · `README.md` · `AGENTS.md` · `docs/` (ROADMAP, DECISOES, TESTES, BUGS, CHANGELOG, ASSETS, AUDITORIA-FASE-01, HANDOFF-FASE-03, HANDOFF-CERAMICO, HANDOFF-AGORA, INVENTARIO-AGORA, HANDOFF-PNYX, HANDOFF-ACROPOLE-TEATRO).
