# Nikos 2.0 — roteiro

Baseado na seção 12 da [auditoria](AUDITORIA-FASE-01.md). Estado em 30/11/2026 (depois da Fase 5).

| Fase | Trabalho | Situação |
|---|---|---|
| 1 | Auditoria, inventários e riscos | Concluída (relatório em `AUDITORIA-FASE-01.md`) |
| 2 | Branch, réplica isolada, documentação, testes de referência | **Concluída e publicada** em jogos/nikos-2/ |
| 3 | Modularização: estado, controles, câmera, loop, colisões, Planta C, interação, diálogos, motor de missão (`jogo.html` + `js/`) | **Concluída** em 30/11/2026, branch `nikos-2-modular`, não publicada (ver [ARQUITETURA.md](ARQUITETURA.md)) |
| 4 | Casa de Nikos e missão de Héstia como ambiente-piloto | **Concluída junto com a Fase 3** (missão jogável do começo ao fim; testes em TESTES.md) |
| 5 | Capítulo 1 completo no protótipo: Atena, Hermes, fim do capítulo, Livro dos Deuses (motor de missões, diálogos e salvamento já separados na Fase 3) | **Concluída** em 30/11/2026, branch `nikos-2-modular`, não publicada |
| 6 | Migrar as demais regiões, uma por vez | **Em andamento:** 6.2 Cerâmico **fechado** em 01/12/2026 (D-032 a D-052, [HANDOFF-CERAMICO.md](HANDOFF-CERAMICO.md)) e 6.1 Ágora (D-038, D-039) migrados, não publicados; as demais regiões esperam o "pode" do professor |
| 7 | Otimizar assets; importações seletivas do 0 A.D. (candidatos na seção 7 da auditoria) | Não iniciada |
| 8 | Testes reais em celular e notebook escolar, FPS, memória | Não iniciada |
| 9 | Publicar a 2.0 preservando a estável | Não iniciada |

(A numeração da auditoria tem 10 etapas e inclui a Fase 1 e a 2 como "auditoria" e "branch/baseline"; aqui as etapas 3 e 4 dela foram unidas na Fase 3.)

## O que a Fase 3 fez (30/11/2026)

Em vez de fatiar o `index.html` de 5.664 linhas, o protótipo modular foi montado sobre a Planta C e a câmera do map-lab, trazendo do `index.html` só o necessário para a Casa de Nikos e Héstia (D-019 a D-024). `index.html` e `map-lab.html` ficam como referência. Teste repetível: `tests/fumaca.js`. O catálogo `assets/catalog.json` não foi criado: o protótipo usa 3 GLBs, e o catálogo só se paga quando as regiões forem migradas.

## O que a Fase 5 fez (30/11/2026)

O capítulo 1 inteiro joga no protótipo: Héstia, Atena (Acrópole, interior do Partenon, olival), Hermes (hermas e mercado), o desafio final com o avô e o painel do Livro dos Deuses (D-025 a D-028). Teste: `tests/fumaca.js`, 68 verificações.

## Próxima etapa

1. Validar o capítulo 1 com o professor em aba visível (FPS real, notebook escolar), inclusive a nota nova sobre as hermas (D-027) e o "Mostrar o caminho" (NIK-017).
2. ~~Família dentro da casa e NPCs com GLB (Quaternius)~~ — feito (D-030). ~~Vozes~~ — feito (D-031). Fase 6.2, Cerâmico — feita (D-032); Dípilo com pátio e Planta C v1.3 — feito (D-033); **Fase 6.1, Ágora — feita (D-038, D-039; passagem em [HANDOFF-AGORA.md](HANDOFF-AGORA.md)).** Cartões e conversas da Ágora (Fase 6.3) — feitos (D-040; [INVENTARIO-AGORA.md](INVENTARIO-AGORA.md)). Pendente da Ágora: atividades e minijogos, compras, passantes, pintura de Maratona, Casa da Moeda e prisão (seção 4 do HANDOFF-AGORA).
3. Controle por toque para celular.
4. Fase 6.4, **Pnyx I — feita** (D-053; passagem em [HANDOFF-PNYX.md](HANDOFF-PNYX.md)): assembleia da Sicília, debates do trigo e da ponte, jantar e Zeus ligados. Depois, Fase 6: demais regiões, uma por vez, cada uma com seu módulo em `mundo/` e teste no `tests/`.

## Condições para qualquer correção de bug (NIK-001 a NIK-007)

Registrar o comportamento atual (teste que falha) antes de corrigir, corrigir um item por commit e repetir os testes da Casa de Nikos/Héstia. NIK-001, NIK-002 e NIK-004 mexem em estado compartilhado e devem esperar a centralização do estado.

## Fora do roteiro por enquanto

Novas missões, novas divindades (3 de 15 implementadas), reconstrução de Atenas, mudança de direção artística, atualização do Three.js.

## Acrópole e Teatro de Dioniso — feitos (02/12/2026)

D-057 e D-058; passagem em [HANDOFF-ACROPOLE-TEATRO.md](HANDOFF-ACROPOLE-TEATRO.md). Próximas regiões (Academia, Pireu), sons ambientais, dia e noite, estrada das Muralhas Longas, colisões da multidão da Pnyx e otimização global continuam para etapas próprias.
