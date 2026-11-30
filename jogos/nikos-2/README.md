# Nikos 2.0 — versão experimental (Atenas, 415 a.C.)

Cópia de trabalho do jogo **O dia de Nikos**, criada na Fase 2 do projeto Nikos 2.0 para servir de base à futura modularização. **A versão estável continua em `jogos/nikos/` e não foi alterada.**

- Branch de desenvolvimento: `nikos-2-development`
- Base: commit `e50a94aa041a3aee6ae7b3c5d16e3a2fed0f8602` (`main`), o mesmo da auditoria da Fase 1
- Endereço experimental (depois de publicado): `https://profzago.com.br/jogos/nikos-2/`
- Estado: **réplica funcional do Nikos original**. Nenhuma mudança visual ou de lógica. Só foi adaptado o que era necessário para isolar a cópia (veja abaixo).

## O que é igual ao original

`index.html` é o mesmo arquivo de `jogos/nikos/index.html` (5.662 linhas), com Three.js r128 via CDN, exploração livre, roteiro guiado (`?modo=guiado`), Modo Missão (Livro dos Deuses), minijogos, interface e acessibilidade. O gancho de teste `#teste` (`window.__nikos`) continua existindo.

## O que mudou (e só isso)

| Mudança | Motivo |
|---|---|
| `var NIKOS2_ASSETS="../nikos/"` no `<head>` | raiz dos assets compartilhados |
| `LOADER.load(NIKOS2_ASSETS+'modelos/'+path…)` | GLBs lidos de `jogos/nikos/modelos/` |
| `assetURL` usa `NIKOS2_ASSETS` como fallback | mesma raiz para qualquer caminho relativo |
| `src="../nikos/imagens/mapa-*"` (2 imagens) | mapas lidos da versão estável |
| Chaves do `localStorage` renomeadas | isolar progresso, missão, qualidade gráfica e voz |
| `<title>` com "Nikos 2.0 (experimental)" e `<meta name="robots" content="noindex">` | distinguir as abas e não indexar |

Veja a lista completa em [docs/DECISOES.md](docs/DECISOES.md) e o histórico em [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Como os assets são localizados

Esta pasta **não tem** `modelos/` nem `imagens/`. Tudo é lido, somente leitura, de `../nikos/`. Detalhes em [docs/ASSETS.md](docs/ASSETS.md). Consequência importante: `jogos/nikos-2/` só funciona com `jogos/nikos/` ao lado dela (como no repositório e no GitHub Pages).

## Chaves de armazenamento

| Nikos estável | Nikos 2.0 |
|---|---|
| `atenas-nikos-progresso-v1` | `atenas-nikos2-progresso-v1` |
| `atenas-nikos-missao-v1` | `atenas-nikos2-missao-v1` |
| `atenas-qualidade` | `atenas-nikos2-qualidade` |
| `nikosVoz` | `nikos2Voz` |

## Como rodar localmente

Na raiz do repositório:

```powershell
python -m http.server 8765
```

Abra `http://127.0.0.1:8765/jogos/nikos-2/` (precisa de internet para o Three.js e as fontes, que vêm de CDN). Abrir o `index.html` com dois cliques não carrega os modelos. Para o gancho de teste, acrescente `#teste` ao endereço.

## Documentação

[CLAUDE.md](CLAUDE.md) · [AGENTS.md](AGENTS.md) · [docs/AUDITORIA-FASE-01.md](docs/AUDITORIA-FASE-01.md) · [docs/ROADMAP.md](docs/ROADMAP.md) · [docs/BUGS.md](docs/BUGS.md) · [docs/CHANGELOG.md](docs/CHANGELOG.md) · [docs/DECISOES.md](docs/DECISOES.md) · [docs/TESTES.md](docs/TESTES.md) · [docs/ASSETS.md](docs/ASSETS.md)

## Créditos e licenças

Os mesmos de `jogos/nikos/LEIA-ME.md`: 0 A.D. (CC BY-SA 3.0), Kenney e Quaternius (CC0), Shuriken Studio e reodesuxz (licenças próprias, sem redistribuição solta), Atena Varvakeion (CC BY-NC-SA 4.0, uso não comercial). As licenças ficam em `jogos/nikos/modelos/*/LICENCA-*.txt`. Como esta versão não copia modelos, não há redistribuição adicional.
