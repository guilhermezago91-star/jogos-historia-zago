# Nikos 2.0 — passagem de bastão para a Fase 3

Documento autossuficiente para outra IA (ou pessoa) continuar o trabalho. Data: 29/11/2026.

## 1. Projeto

- **Jogo:** "Atenas, 415 a.C. — O dia de Nikos", jogo 3D de História para navegador (Three.js r128 via CDN), feito pelo professor José Guilherme Zago (professor de História da rede pública de SP, **não programa**; fala com IAs). Responda em português do Brasil, simples e direto.
- **Repositório:** https://github.com/guilhermezago91-star/jogos-historia-zago (público, GitHub Pages a partir da raiz do `main`, domínio `profzago.com.br`).
- **Versão estável:** `jogos/nikos/` → https://profzago.com.br/jogos/nikos/ (NÃO alterar).
- **Versão experimental:** `jogos/nikos-2/` → https://profzago.com.br/jogos/nikos-2/ (publicada, `noindex`). É réplica funcional da estável, preparada para modularização.
- **Branch de trabalho:** `nikos-2-development`. Commit-base da auditoria: `e50a94a`. Entrega da Fase 2 publicada no `main` (`476aa33`, mais um commit só de documentação).

## 2. Regras que valem sempre

1. **Nada sobe sem o "pode subir" do professor** sobre aquela mudança. Nunca `--force`, nunca apagar commits. Aviso automático não é ok.
2. Não alterar `jogos/nikos/` nem outros jogos (Piratininga, Rio, São Vicente, Olímpia). Conferir: `git diff --stat e50a94a -- jogos/nikos` deve ficar vazio.
3. Hospedagem só GitHub Pages. Nada de Vercel/Netlify.
4. Assets (`../nikos/modelos`, `../nikos/imagens`) são compartilhados e somente leitura; não copiar GLBs; não importar assets novos sem decisão em `docs/DECISOES.md`.
5. `localStorage` da 2.0 só com prefixo `atenas-nikos2-`/`nikos2`. Chaves atuais: `atenas-nikos2-progresso-v1`, `atenas-nikos2-missao-v1`, `atenas-nikos2-qualidade`, `nikos2Voz`.
6. Three.js continua r128 por CDN até decisão contrária.
7. `index.html` usa CRLF; preservar. Commits pequenos, um assunto cada; atualizar `docs/CHANGELOG.md` e `docs/DECISOES.md`.
8. Não inventar resultados de teste. Registrar o que foi e o que não foi executado.
9. Gastar pouco: pedido pequeno, uma coisa de cada vez, teste completo só antes de subir.

## 3. O que a Fase 2 fez

- `jogos/nikos-2/index.html` = cópia de `jogos/nikos/index.html` com apenas: `var NIKOS2_ASSETS="../nikos/"`; `glb()` e fallback de `assetURL()` usando essa raiz; 2 imagens de mapa em `../nikos/imagens/`; 4 chaves de `localStorage` renomeadas; `<title>` "Nikos 2.0 (experimental)"; `<meta name="robots" content="noindex">`.
- Documentação em `jogos/nikos-2/`: `README.md`, `CLAUDE.md`, `AGENTS.md`, `docs/` (AUDITORIA-FASE-01, ROADMAP, BUGS, CHANGELOG, DECISOES, TESTES, ASSETS, este arquivo).
- Isolamento verificado: valores-sentinela nas 4 chaves da estável ficaram intactos depois de jogar a missão até a etapa 12 na 2.0.

## 4. Mapa do `index.html` (aprox., versão estável; na 2.0 somar ~2 às linhas após a 313)

Interface/CSS 1–309 · dados + base64 embutido 314–872 · melhorias gráficas 873–1125 · motor gráfico/iluminação 1126–1177 · terreno 1178–1292 · arquitetura 1293–1899 · personagens 1900–2256 · estado do jogo 2266–2288 · lugares `PLACES` 2289–2744 · controles 2745–2768 · minimapa 2769–2829 · diálogos 2830–3003 · colisões 3004–3048 · loop `step()` e câmera 3049–3178 · roteiro guiado 3250–3368 · carga GLB 3384–3578 · salvamento 3605–3625 · minijogos 3710–3952 · dia/noite 4090–4176 · jantar 4178–4258 · reconstrução urbana 4259–4681 · Olímpia 4682–4852 · campo 4853–4957 · Partenon interior 4958–5088 · Livro dos Deuses 5163–5515.

Estado compartilhado global: `P` (jogador), `S` (exploração), `MIS` (missão), `EXTRA`, `GUIDE`, `PLACES`, `colliders`, `occluders`, `EXTRA_TICKS` (26 callbacks), `GLB` (cache), `SAVE`/`MSAVE`, `CUTS`, `TIMING`, `MOMENTOS`.

**Pegadinhas descobertas:** (a) `NIK-003` da auditoria é falso: `modelos/prensa_azeite.glb`, `anfora_decorada.glb`, 3 sons e 2 texturas estão em base64 em `window.ATENAS_ASSETS` (~300 KB, linhas 314–872). (b) Variáveis como `PICK`, `STEPS`, `misTarget` ficam dentro de uma função anônima e **não** são acessíveis pelo console; só o que está em `window.__nikos`. (c) `JUMPS` cresce durante a execução (blocos posteriores acrescentam atalhos): copie com `.slice()` antes de iterar.

## 5. Como testar

```powershell
python -m http.server 8765   # na raiz do repositório
# abrir http://127.0.0.1:8765/jogos/nikos-2/#teste
```

Com `#teste`, `window.__nikos` expõe: `P, S, keys, joy, JUMPS, jumpTo, begin, camera, camPos, CAMCTL, H, occluders, PLACES, renderer, scene, THREE, MIS, nearPlace`. `__nikos.begin(false)` entra no jogo; `?modo=guiado` abre o roteiro guiado; botão `#misNew` inicia o Modo Missão, `#misLoad` retoma.

**Armadilha de medição:** com o painel/aba oculto o navegador reduz `requestAnimationFrame` a ~0–1 quadro/s. Qualquer FPS medido assim é inválido. Meça só com a aba visível, de preferência em notebook escolar real e celular. Para custo de render isolado, `renderer.render()` repetido com `gl.finish()` serve como indicativo.

Nenhum Playwright instalado na máquina; os testes da Fase 2 foram por script no console.

## 6. Problemas conhecidos (detalhe em `docs/BUGS.md`)

| ID | Resumo | Situação |
|---|---|---|
| NIK-001 | Assembleia da Pnyx (l. 3119) e encerramento (l. 3120) não testam `MIS.on` | Aberto, não reproduzido |
| NIK-002 | `MSAVE` não guarda coleta parcial, estado de minijogo, IDs de perguntas respondidas. Suspeita: `MIS.total` subiu 9→13 após retomar e errar | Aberto |
| NIK-003 | "GLBs ausentes" | **Refutado** (base64 embutido) |
| NIK-004 | `P.locked` liberado sozinho após 1,2 s (l. 3102) | Aberto |
| NIK-005 | NPCs andam em linha reta sem colisão (l. 3136–3146) | Aberto |
| NIK-006 | Objetos procedurais ocultados antes de o GLB substituto carregar (l. 3406+) | Aberto |
| NIK-007 | Promise rejeitada fica em `GLB[path]` para sempre (l. 3386) | Aberto |
| NIK-008 | FPS não mensurável com painel oculto | Aberto |
| NIK-009 | 1,2–1,9 M triângulos e 206–3.414 draw calls por quadro | Aberto |
| NIK-010 | Aviso `KHR_texture_transform` do GLTFLoader | Aberto |
| NIK-011/012 | Sem redirect equivalente; dependência de CDNs | Informativo |

Nenhum foi corrigido de propósito.

## 7. Números medidos (UHD 620, 1024×768, local)

- Carga inicial: 44 GLBs, ≈45,9 MB (meta da auditoria: ≤10 MB). DOMContentLoaded 1,9 s (localhost).
- Custo de render por quadro, 28 regiões: 25,6–61,8 ms (só 4 abaixo de 33,3 ms), sem contar a lógica do jogo.
- Única amostra válida de FPS: ≈11,7 FPS na ágora.
- Detalhes e limites em `docs/TESTES.md`.

## 8. Pendências de teste (não feitas)

FPS por região com aba visível (notebook escolar e celular); teclado/mouse/toque reais; câmera nos modos especiais; colisões; atividades da exploração livre (assembleia, julgamento, teatro, cerâmica, remo, Olímpia); roteiro guiado completo; tela final do Modo Missão e recompensa única; recarga no meio de coleta/minijogo; falha de rede em GLB; celular; acessibilidade; comparação visual lado a lado; teste no Pages real.

## 9. Pendências de licença (não resolvidas)

Shuriken Studio e reodesuxz não permitem redistribuir modelos soltos (repositório é público). Atena Varvakeion é CC BY-NC-SA 4.0 (uso não comercial). 0 A.D. é CC BY-SA 3.0. Quaternius e Kenney, CC0. Licenças em `jogos/nikos/modelos/*/LICENCA-*.txt`.

## 10. Recomendação para a Fase 3 (não iniciada)

1. Criar roteiro de teste repetível (ideal: Playwright; no mínimo script de console reutilizável) e medir FPS real com aba visível.
2. Extrair CSS e dados/base64 para arquivos próprios, sem mudar comportamento (risco baixo).
3. Catálogo `assets/catalog.json` dos 48 GLBs (ID, origem, licença, região, triângulos).
4. Só então centralizar estado, controles, `CameraController` e colisões; depois Casa de Nikos + Héstia como ambiente-piloto (critérios de aceitação na seção 13 da `AUDITORIA-FASE-01.md`).
5. Corrigir NIK-001/002/004 apenas depois da centralização do estado, um por commit, cada um com teste que falha antes.

Fora de escopo por ora: novas missões/divindades (3 de 15 existem), reconstruir Atenas, mudar direção artística, atualizar Three.js, importar modelos do 0 A.D.

## 11. Leitura obrigatória

`jogos/nikos-2/docs/AUDITORIA-FASE-01.md` (auditoria completa, inventário de GLBs, arquitetura-alvo), `docs/BUGS.md`, `docs/TESTES.md`, `docs/ASSETS.md`, `docs/DECISOES.md`, e o `CLAUDE.md` da raiz do repositório.
