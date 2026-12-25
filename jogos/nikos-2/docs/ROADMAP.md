# Nikos 2.0 — roteiro

Baseado na seção 12 da [auditoria](AUDITORIA-FASE-01.md). Estado consolidado em 02/12/2026 na branch `nikos-2-paridade`.

| Fase | Trabalho | Situação |
|---|---|---|
| 1 | Auditoria, inventários e riscos | Concluída (relatório em `AUDITORIA-FASE-01.md`) |
| 2 | Branch, réplica isolada, documentação, testes de referência | **Concluída e publicada** em jogos/nikos-2/ |
| 3 | Modularização: estado, controles, câmera, loop, colisões, Planta C, interação, diálogos, motor de missão (`jogo.html` + `js/`) | **Concluída** em 30/11/2026, branch `nikos-2-modular`, não publicada (ver [ARQUITETURA.md](ARQUITETURA.md)) |
| 4 | Casa de Nikos e missão de Héstia como ambiente-piloto | **Concluída junto com a Fase 3** (missão jogável do começo ao fim; testes em TESTES.md) |
| 5 | Capítulo 1 completo no protótipo: Atena, Hermes, fim do capítulo, Livro dos Deuses (motor de missões, diálogos e salvamento já separados na Fase 3) | **Concluída** em 30/11/2026, branch `nikos-2-modular`, não publicada |
| 6 | Migrar as demais regiões, uma por vez | **Em andamento:** Ágora funcional, Cerâmico fechado, Pnyx I, Acrópole e Teatro jogáveis. Pacote D-060 entregue até a etapa 5. Demais regiões aguardam autorização |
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
2. ~~Família dentro da casa e NPCs com GLB (Quaternius)~~ — feito (D-030). ~~Vozes~~ — feito (D-031). Fase 6.2, Cerâmico — feita (D-032); Dípilo com pátio e Planta C v1.3 — feito (D-033); **Fase 6.1, Ágora — feita (D-038, D-039; passagem em [HANDOFF-AGORA.md](HANDOFF-AGORA.md)).** Cartões e conversas da Ágora (Fase 6.3) — feitos (D-040; [INVENTARIO-AGORA.md](INVENTARIO-AGORA.md)). Atividades, compras, passantes, pintura de Maratona, Casa da Moeda e prisão já foram migrados (D-043 a D-046 e D-060). A paridade visual do Hefesteion continua pendente.
3. Controle por toque para celular.
4. Fase 6.4, **Pnyx I — feita** (D-053; passagem em [HANDOFF-PNYX.md](HANDOFF-PNYX.md)): assembleia da Sicília, debates do trigo e da ponte, jantar e Zeus ligados. Depois, Fase 6: demais regiões, uma por vez, cada uma com seu módulo em `mundo/` e teste no `tests/`.

## Condições para qualquer correção de bug (NIK-001 a NIK-007)

Registrar o comportamento atual (teste que falha) antes de corrigir, corrigir um item por commit e repetir os testes da Casa de Nikos/Héstia. NIK-001, NIK-002 e NIK-004 mexem em estado compartilhado e devem esperar a centralização do estado.

## Fora do roteiro por enquanto

Novas missões, novas divindades (3 de 15 implementadas), reconstrução de Atenas, mudança de direção artística, atualização do Three.js.

## Acrópole e Teatro de Dioniso — feitos (02/12/2026)

D-057 a D-060, incluindo o Brauronion e os cartões da etapa 5; passagem em [HANDOFF-ACROPOLE-TEATRO.md](HANDOFF-ACROPOLE-TEATRO.md). Próximas regiões (Academia, Pireu), sons ambientais, dia e noite, estrada das Muralhas Longas, colisões da multidão da Pnyx e otimização global continuam para etapas próprias.

## Complemento da Fase 6 — cenários para missões futuras (05/12/2026)

Decisão do professor: explicitar quatro dependências de cenário no roteiro da 2.0. Algumas já constavam do conceito original ou da Planta C, mas ainda não tinham uma entrega de cenário claramente definida neste roteiro. A aprovação é de planejamento, não de implementação imediata das missões.

| Cenário | Solução aprovada | Missão vinculada | Situação |
|---|---|---|---|
| Santuário de Asclépio | Identificar um local historicamente adequado na área urbana de Atenas, pesquisando o santuário e sua configuração em 415 a.C. antes de definir a implantação. Avaliar o setor sul da Acrópole, sem escolher um lote arbitrário nem bloquear acessos existentes. | Asclépio — cura, religião e medicina | Planejado; localização e reconstrução a validar |
| Necrópole do Cerâmico | Utilizar a área funerária já reservada na Planta C (cemetery); distinguir das sepulturas públicas do Demosion Sema. Detalhar caminhos, túmulos, estelas, vasos e oferendas compatíveis com a data. | Hades — práticas funerárias e crenças sobre o além | Planejado; aproveitar espaço existente |
| Escola de música | Reutilizar uma casa do tecido urbano existente e adaptar seu interior ou pátio para aulas, com bancos, lira, mestre e alunos. Não criar uma região ou edifício monumental separado; escolher a casa após verificar acessos e colisões. | Apolo — música e educação | Planejado; casa a selecionar |
| Muralhas Longas | Inventariar e reaproveitar o cenário e os elementos já existentes no Nikos 1.0, adaptando-os à Planta C e à ligação futura com o Pireu. Verificar continuidade, passagem, relevo e colisões; não reconstruir do zero sem necessidade. | Poseidon — acesso ao Pireu, comércio e navegação | Planejado; migração pendente |

Manter o trabalho atual na Academia e a construção da cidade antes da expansão para Pireu e Olímpia. Preparar os cenários antes de programar as novas missões; preservar o capítulo 1, o motor atual, as vias principais e as reservas de missão da Planta C. A posição exata da escola e do santuário, a solução de escala das Muralhas Longas e quaisquer alterações cartográficas ficam para revisão e autorização próprias. Não modificar código, mapa ou assets nesta atualização documental.

## Vida urbana — profissões e ofícios (05/12/2026)

Solicitação do professor: incluir no planejamento a diversificação das profissões e atividades econômicas de Atenas, com destaque para os barbeiros. Antes de acrescentar novos NPCs ou oficinas, inventariar os ofícios já existentes e distinguir presença visual, animação, diálogo e interação. A barbearia, sapataria, perfumaria, comércio de livros e tecidos já constam de `js/mundo/agora-multidao.js`; oleiros e ferreiros/armeiros já estão representados no Cerâmico. Evitar duplicação.

Candidatos para avaliação histórica e seleção futura (não constituem autorização de implementação): carpinteiros/marceneiros, escultores e canteiros, tecelões, padeiros, trabalhadores do couro, trabalhadores de transporte e construção, além de outros ofícios documentados na Atenas de 415 a.C. Reaproveitar casas, oficinas, bancas e pátios existentes; representar ferramentas, mercadorias e gestos característicos. Distribuir os ofícios coerentemente entre Ágora, Cerâmico, bairros residenciais e demais regiões. Preservar circulação, desempenho e escopo das missões; não é necessário transformar cada profissão em uma missão.

## Quarteirões-piloto residenciais (06/12/2026, D-074): em avaliação

Integrados 019, 067 e 065 como experimento. **Parar aqui:** a expansão residencial aos demais quarteirões depende da aprovação do professor depois de explorar os três. Antes de expandir: decidir casas legadas do 019, interiores jogáveis, portões e custo de desenho (ver `BUGS.md`, RES-01 a RES-09).

## 20/12/2026 — D-141, locomoção do protagonista

V5 integrada ao jogo modular. Próxima verificação recomendada em celular físico, sobretudo curvas, mudanças de marcha e o caimento da roupa nas escadas. A versão estável permanece separada.

## 24/12/2026 — Rio (pedido do professor; feito em 25/12/2026, D-166)

"Precisamos melhorar o rio também, porque ele ainda tá feio." Hoje o Erídano é uma faixa azul lisa (`ribbonMesh` em `js/mundo/cidade.js`) e o trecho do Ilisso (D-152, D-159) é raso e só visual. A melhorar: cor e movimento da água, margens de terra e pedra, plantas de beira de rio, encontro com pontes e com o arco da muralha. O traçado da Planta C não muda. Ver antes a prancha "Calírroe e Ilisso" (C08) e medir o desempenho antes e depois.
