# Nikos 2.0 — relatório das Fases 3 e 5 (passagem de bastão)

Documento autossuficiente para outra IA (ou pessoa) entender o estado atual e continuar. Data: 30/11/2026.

## 1. Projeto e endereços

- **Jogo:** "Atenas, 415 a.C. — O dia de Nikos", jogo 3D de História para navegador (Three.js r128 por CDN, sem build). Autor: professor José Guilherme Zago, professor de História da rede pública de SP. Ele **não programa** e trabalha com IAs. Responda em português do Brasil, simples e direto, sem termos técnicos.
- **Repositório:** https://github.com/guilhermezago91-star/jogos-historia-zago (GitHub Pages a partir do `main`, domínio `profzago.com.br`).
- **Versão estável:** `jogos/nikos/`. **Não alterar.** Conferir com `git diff --stat e50a94a -- jogos/nikos`, que deve sair vazio.
- **Nikos 2.0:** fica em `jogos/nikos-2/`, que tem três páginas:
  - `jogo.html` + `js/` + `css/`: o **protótipo modular**. Todo o trabalho novo é aqui.
  - `index.html`: réplica do jogo estável. Só leitura; serve de fonte do que falta migrar.
  - `map-lab.html`: laboratório da Planta C, da câmera e do movimento. Só referência.
- **Branch:** `nikos-2-modular`. Está no GitHub (`origin/nikos-2-modular`), mas **não está no `main`**: o protótipo não está publicado. O professor decidiu deixar só na branch. Não publicar sem ele pedir de novo.
- **Commits:**

| Commit | Conteúdo |
|---|---|
| `1242dce` | Fase 3: protótipo modular |
| `50d2256` | docs da Fase 3 |
| `c4d1a56` | Fase 5: capítulo 1 completo |
| `fae9c51` | docs da Fase 5 |
| `0d5e6f9` | D-027 aprovada |

  A base é `0328d6b`, que é o `origin/main` de 30/11/2026. O `main` pode avançar por um *fast-forward* simples, se o professor autorizar.

## 2. Regras que valem sempre

1. **Nada sobe sem o "pode subir" do professor**, dado sobre aquela mudança. "Pode subir" sozinho foi entendido como subir a branch; colocar no `main`/no ar precisa de pedido claro ("põe no ar"). Nunca usar `--force` nem apagar commits.
2. Não alterar `jogos/nikos/` nem os outros jogos do repositório.
3. **Assets** ficam em `../nikos/modelos` e `../nikos/imagens` e são só leitura (D-004). Não copiar GLBs. Asset novo só com decisão registrada em `docs/DECISOES.md`.
4. **Chaves do `localStorage`:** só com o prefixo `atenas-nikos2-` ou `nikos2`. O protótipo usa `atenas-nikos2-modular-missao-v1`.
5. **Tecnologia:** HTML/CSS/JS, módulos ES nativos e Three r128 por CDN. Sem npm, React, TypeScript, Vite ou dependência nova sem autorização. O Playwright **não** está instalado: instalar seria dependência nova.
6. A Planta C (`data/planta-c-v1.2.json`) é a referência cartográfica: não redesenhar Atenas.
7. **Gastar pouco** (a conta é da Nova Escola): uma coisa de cada vez, pedido pequeno, teste completo só antes de subir.
8. Não inventar resultados de teste.
9. Antes de mexer, ler `jogos/nikos-2/CLAUDE.md` e `docs/ARQUITETURA.md`. Esse último tem a tabela de módulos e de "onde mexer".

## 3. O que já funciona no protótipo (`jogo.html`)

O capítulo 1 "Minha cidade" do Livro dos Deuses joga do começo ao fim, só com o teclado:

1. **Héstia** (Casa de Nikos, lote `house` da Planta C): falar com o avô, recolher lenha, água e panela, minijogo de soprar o fogo, história, 3 perguntas e a página do livro.
2. **Atena:**
   - A sacerdotisa ao lado da oliveira sagrada (Pandroseion) conta a disputa com Poseidon e faz uma pergunta.
   - **Interior do Partenon**, com a Atena Pártenos escaneada (GLB carregado só quando a missão chega lá): 3 sinais para achar (Nike, escudo, serpente). A câmera fica parada em cada enquadramento.
   - Olival fora da muralha: minijogo da colheita (4 batidas), pôr as etapas do azeite em ordem, 2 perguntas e a página do livro.
3. **Hermes:**
   - O contador de histórias nas hermas conta o mito da lira e das vacas de Apolo. A fala tem uma nota sobre a mutilação das hermas em 415 a.C. (D-027, **aprovada pelo professor**).
   - Três recados no mercado (oleiro, padeiro, peixe), pagamento de 1 dracma, compras com troco, perguntas e a página do livro.
4. **Fim:** o avô faz o desafio final (3 perguntas), mostra "Capítulo 1 concluído · 3 de 15" com os acertos de primeira, e depois vem o passeio livre.
5. **Livro dos Deuses:** painel com os 15 deuses, página de cada descoberto e uma pergunta para relembrar.

**Teclas:**
- Andar: W/S ou ↑/↓. Virar: A/D, ←/→ ou Q/E. Correr: Shift.
- Interagir e continuar: Enter ou Espaço. Responder: 1, 2, 3 (Enter **nunca** responde pergunta).
- Atalhos:
  - V: 1ª pessoa.
  - M: mapa.
  - L: nomes dos lugares.
  - B: Livro dos Deuses.
  - C: "Mostrar o caminho" (leva Nikos a uns 5 u do destino).
  - H: ajuda.
  - Esc: fecha o livro.
- O mouse é opcional.

## 4. Arquitetura (resumo; detalhes em `docs/ARQUITETURA.md`)

```
jogos/nikos-2/
  jogo.html  css/jogo.css  tests/fumaca.js  data/planta-c-v1.2.json
  js/ main.js config.js estado.js util.js
      motor/ cena.js (renderer, luzes) assets.js (GLB com cache)
      mundo/ planta.js colisao.js geometria.js (Batch.parte) cidade.js casa-nikos.js
             acropole.js (oliveira sagrada + interior do Partenon) mercado.js (4 barracas)
             hermas.js rotulos.js
      personagens/ figura.js (figura procedural do original) npcs.js (pessoas paradas, ocultas a >90 u)
      jogador/ entrada.js camera.js (3ª/1ª pessoa, focar = conversa, fixar = câmera parada) nikos.js
      sistemas/ interacao.js (ponto mais próximo → Enter)
      ui/ dialogo.js (falas, perguntas, ordenar, minijogo de tempo) hud.js minimapa.js livro.js
      missao/ missao.js (motor de etapas, luz dourada, salvamento, levarPerto)
              deuses.js (15 deuses + página de recompensa) hestia.js atena.js hermes.js capitulo1.js
```

- **Regra de dependência:** `mundo/` não importa `jogador/`, `ui/` nem `missao/`. A camada `missao/` é a que junta tudo. Não há dependência circular.
- **Formato de uma etapa:** `{m, titulo, desc(), alvo() → [x,z], pontos() → [{id,x,z,r,texto,f}], entrar()}`. São 14 etapas, numeradas de 0 a 13. Um salvo antigo da Fase 3 continua funcionando.
- **Decisões:** D-019 a D-024 (Fase 3) e D-025 a D-028 (Fase 5), em `docs/DECISOES.md`.

## 5. Como rodar e testar

```powershell
python -m http.server 8765   # na raiz do repositório
```
Abrir `http://127.0.0.1:8765/jogos/nikos-2/jogo.html#teste`. No console:
```js
const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); (await t.rodar()).resumo
```

- **Resultado esperado:** `"68 de 68 passaram"`. O teste joga o capítulo inteiro com `__nikos2.simular(n)` e funciona com a aba oculta.
- **Cuidado com o cache:** o navegador pode guardar cópias antigas dos módulos. Depois de editar, force com `fetch(url, {cache: 'reload'})` ou faça um recarregamento forçado.

## 6. Resultados verificados (30/11/2026)

- **Teste automático:** 68 de 68 passaram.
  - Câmera: 2.072 quadros sem entrar em parede nem no chão; maior aproximação 0,45 u por quadro.
  - Zero erros de JavaScript. Os únicos avisos são os já conhecidos dos GLBs da Kenney (NIK-010).
- **Teclado real:**
  - Partenon: Enter entra; Enter numa pergunta não responde; 3, 2 e 1 respondem; Enter sai.
  - Barraca: Espaço abre; 1 e 2 escolhem; Enter paga.
  - Livro: B abre, Esc fecha.
  - Héstia já tinha sido testada com teclas reais na Fase 3.
- **Custo de desenho:** 30 × `render` + `gl.finish` com o painel oculto. **Não** é o FPS real.

| Lugar | ms | Chamadas |
|---|---|---|
| Interior do Partenon | 3,0 | 203 |
| Acrópole | 2,9–3,4 | 119 |
| Mercado | 1,6–2,9 | 82 |
| Hermas | 2,8–3,3 | 47 |
| Olival | 2,4–2,8 | 36 |
| Casa | 2,8 | 73 |

  Referência: o `index.html` completo, na casa, custa cerca de 30 ms com 567 chamadas.
- **Intocados:** `jogos/nikos/`, `index.html`, `map-lab.html` e a Planta C (JSON).
  - A caminhabilidade do mundo é idêntica à do map-lab, exceto pelos colisores novos e intencionais: casa, barracas, oliveira sagrada e pessoas.

## 7. Bugs e pendências conhecidas

> **Atualização (30/11/2026):** a família da casa e os corpos animados (Quaternius) foram migrados: ver D-030. Vozes: D-031 (tecla O). Cerâmico: D-032. Dípilo com pátio e Planta C v1.3: D-033. Colisão da oficina por objeto: D-034. Casas nos lotes: D-035. Custo da oficina: D-036. Rio sob a muralha: D-037. O teste agora dá 128 de 128 (janela de 1366 × 768).

> **Atualização (30/11/2026):** NIK-013, NIK-014 e NIK-016 foram corrigidos e NIK-017 foi avaliado (tecla C + distância no painel). Ver `docs/BUGS.md` e D-029. O teste agora dá 73 de 73.

- **NIK-013** (baixa): andar reto contra a bacia redonda do pátio prende Nikos de frente.
- **NIK-014** (baixa): na cozinha, o quadro de texto cobre Nikos.
- **NIK-016** (baixa): dentro do Partenon, o quadro de texto pode cobrir parte da estátua em telas baixas. O original tem o mesmo limite.
- **NIK-017** (baixa): ir a pé da casa até o olival é longo (uns 380 u); a tecla C resolve.
- **NIK-008:** com a aba oculta, o `requestAnimationFrame` roda a ~1 fps. FPS real só com a aba visível.
- **Não testado:**
  - FPS real com a aba visível.
  - Notebook escolar e celular.
  - Toque (não há joystick).
  - Falha real do GLB da Atena (o código cai na estátua simples, mas a falha não foi provocada).
  - Comparação lado a lado com o `index.html`.
  - GitHub Pages.
- **Ainda não migrado do `index.html`:**
  - Família dentro da casa.
  - NPCs e animações GLB (Quaternius).
  - Vozes.
  - Demais regiões e lugares.
  - Roteiro guiado.
  - Minijogos: cerâmica, remo, assembleia, julgamento, teatro, Olímpia.
  - Dia e noite.
  - Qualidade gráfica.
  - Controle por toque.

## 8. Próximos passos sugeridos (`docs/ROADMAP.md`)

1. O professor joga e valida o capítulo 1 numa aba visível (FPS real, notebook da escola).
2. Família dentro da casa e NPCs com GLB, um sistema por vez.
3. Controle por toque para celular.
4. Fase 6: migrar as regiões uma por vez, cada uma com seu módulo em `mundo/` e seu teste em `tests/`.
5. Publicar (`main` por *fast-forward*) só quando o professor pedir claramente.
