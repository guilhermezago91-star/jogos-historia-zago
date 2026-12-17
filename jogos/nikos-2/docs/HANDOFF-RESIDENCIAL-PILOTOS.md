# Nikos 2.0 — passagem de bastão: quarteirões-piloto residenciais (D-074)

06/12/2026 · branch `nikos-2-residencial-pilotos` (a partir de `nikos-2-paridade`) · **experimental, aguarda avaliação do professor** · nada subiu ao GitHub.

## Como explorar

Na raiz do repositório: `python -m http.server 8765` e abrir

- `http://127.0.0.1:8765/jogos/nikos-2/jogo.html?inicio=067` (Kydathenaion: rua comercial de fachada contínua)
- `...jogo.html?inicio=019` (Cerâmico: oficinas, olaria, pátio de secagem)
- `...jogo.html?inicio=065` (Melite: casa rica, média e popular em patamares)

Sem `?inicio=` o jogo abre como sempre. `?semresidencial` volta aos três quarteirões como blocos simples (para comparar). Acrescentar `#teste` expõe `window.__nikos2` (inclui `residencial`).

## Onde ficam os pontos de interesse (x, z)

| Onde | Ponto |
|---|---|
| 067 rua da frente (fileira contínua, lojas e sobrado) | partida `?inicio=067`: (19, −1,2), andar para leste |
| 067 casa intermediária H03_A (pátio) | porta em (28,85, 21) |
| 065 três casas (rica, média, popular) | partida `?inicio=065`: (−147,5, −3,2), andar para leste; portada da rica em (−139,4, −4,2) |
| 019 rua das oficinas | partida `?inicio=019`: (−149, −108,5), andar para sul |
| 019 pátio de secagem (portão aberto) | portão em (−174,1, −108,8) |

## O que foi feito

Ver D-074 em `DECISOES.md`. Resumo: 21 GLBs do Opus em `modelos/residencial/casas/`; implantações (muros, degraus, pátios) em `pilotos/`; dados e colisões gerados por `gerar-pilotos.py` e `gerar-colisoes.py`; `js/mundo/residencial.js` monta tudo; os blocos simples dos três quarteirões não são mais criados.

Refazer os dados: `python -I modelos/residencial/gerar-pilotos.py <pasta Revisao-Opus-2026-12-06>` e `python -I modelos/residencial/gerar-colisoes.py` (em `modelos/residencial`).

## Testes

`tests/residencial.js` (28 verificações): `const t = await import('/jogos/nikos-2/tests/residencial.js?' + Date.now()); (await t.rodar()).resumo`. Resultados e o que não foi testado: `TESTES.md`. Pendências: `BUGS.md` (RES-01 a RES-09). Capturas: `img/residencial-pilotos/`.

## Parar aqui

Não expandir para outros quarteirões, não mexer na Planta C nem nos lugares consolidados antes da aprovação do professor.

## Interiores (D-075, 06/12/2026)

Casas revisadas em `modelos/residencial/casas-v2/`, geradas no Blender aberto (Blender MCP): `exec(open(r'<repo>/jogos/nikos-2/modelos/residencial/fonte/revisar_interiores.py', encoding='utf-8').read())` e depois `gerar(PILOTOS[:7], salvar=False)` e `gerar(PILOTOS[7:], salvar=False)` (lotes pequenos, ~3 s cada). Depois `python -I gerar-colisoes.py v2` em `modelos/residencial`. Teste: `tests/residencial-interiores.js` (52 verificações; `R.casas` mostra quanto de cada cômodo é alcançável e, se faltar, os pontos). `?casasv1` volta às casas do Opus.

**Estado (06/12/2026):** integrado à `nikos-2-paridade` (branch principal do Nikos 2.0). Servidor local: `python -m http.server 8767` na raiz do repositório → `http://localhost:8767/jogos/nikos-2/jogo.html` (as portas 8765 e 8766 estavam com o servidor do Piratininga, que recusa pedidos simultâneos e não abre o Nikos 2.0).
