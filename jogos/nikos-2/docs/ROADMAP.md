# Nikos 2.0 — roteiro

Baseado na seção 12 da [auditoria](AUDITORIA-FASE-01.md). Estado em 29/11/2026.

| Fase | Trabalho | Situação |
|---|---|---|
| 1 | Auditoria, inventários e riscos | Concluída (relatório em `AUDITORIA-FASE-01.md`) |
| 2 | Branch, réplica isolada, documentação, testes de referência | **Concluída nesta entrega** (publicação depende de autorização, ver D-010) |
| 3 | Extrair CSS, dados, textos e configurações; catálogo de assets; estado, controles, câmera, loop e colisões centralizados | Não iniciada |
| 4 | Modularizar Casa de Nikos e validar a missão de Héstia (ambiente-piloto) | Não iniciada |
| 5 | Separar motor de missões, diálogos e salvamento | Não iniciada |
| 6 | Migrar as demais regiões, uma por vez | Não iniciada |
| 7 | Otimizar assets; importações seletivas do 0 A.D. (candidatos na seção 7 da auditoria) | Não iniciada |
| 8 | Testes reais em celular e notebook escolar, FPS, memória | Não iniciada |
| 9 | Publicar a 2.0 preservando a estável | Não iniciada |

(A numeração da auditoria tem 10 etapas e inclui a Fase 1 e a 2 como "auditoria" e "branch/baseline"; aqui as etapas 3 e 4 dela foram unidas na Fase 3.)

## Ordem sugerida para a Fase 3 (não iniciada)

1. Infraestrutura de teste repetível (roteiro de cliques automatizado ou, no mínimo, script de console reutilizável) — hoje os testes de [TESTES.md](TESTES.md) são manuais e incompletos.
2. Extrair o CSS (linhas 1–309) e os dados/textos (314–872, incluindo os ~300 KB de base64) para arquivos próprios, sem mudar comportamento. Risco baixo segundo a auditoria.
3. Catálogo `assets/catalog.json` dos 48 GLBs (ID, origem, licença, triângulos, região).
4. Só então: estado compartilhado (`P`, `S`, `MIS`, `EXTRA`), `CameraController` e colisões.

## Condições para qualquer correção de bug (NIK-001 a NIK-007)

Registrar o comportamento atual (teste que falha) antes de corrigir, corrigir um item por commit e repetir os testes da Casa de Nikos/Héstia. NIK-001, NIK-002 e NIK-004 mexem em estado compartilhado e devem esperar a centralização do estado.

## Fora do roteiro por enquanto

Novas missões, novas divindades (3 de 15 implementadas), reconstrução de Atenas, mudança de direção artística, atualização do Three.js.
