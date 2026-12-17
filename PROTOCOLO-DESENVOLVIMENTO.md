# Protocolo permanente de desenvolvimento — jogos históricos

Versão 1.0 · 01/12/2026 · Diretrizes aprovadas pelo professor.
Aplica-se a **Nikos (Atenas, 415 a.C.)**, **Piratininga** e **O Príncipe Chegou (Rio de Janeiro, 1808)**, inclusive futuras versões. Não substitui as instruções específicas de cada jogo. Em caso de conflito, preserve a regra específica e peça decisão antes de alterar o escopo; uma autorização pontual não revoga a proteção das versões estáveis.

## 1. Objetivo

Aumentar a fidelidade histórica, a riqueza visual e material e a compreensão do funcionamento das sociedades. O professor conduz o ensino explícito; o jogo é apoio para demonstração, participação mediada e exploração posterior. A representação de casas, ruas, oficinas, interiores, pessoas, trabalho, religião, política, economia e vida cotidiana é tão importante quanto a dos monumentos. Não competir por fotorrealismo nem descaracterizar a estética de cada jogo.

## 2. Migração e paridade: erros que não se podem repetir

- Antes de migrar uma região, inventariar a versão de referência: topografia, arquitetura, interiores, objetos, texturas, vegetação, NPCs, animações, diálogos, perguntas, missões, atividades, interface e dependências.
- Comparar item a item o original com a nova versão. Classificar como recuperado, adaptado (explicar), pendente ou diferença expressamente aprovada. Não tratar omissão, redução gráfica ou perda funcional como diferença aceita sem autorização do professor.
- A nova cartografia orienta posições e proporções, não autoriza eliminar conteúdo. Modularizar código não significa simplificar o cenário.
- Preservar o que funciona; não reconstruir ou migrar duas vezes o mesmo elemento. Reaproveitar módulos, modelos, textos e animações existentes.
- Uma região por vez. Recuperar conteúdo anterior antes de expandir, salvo ampliação explicitamente aprovada. Registrar dependências de outras regiões e não iniciar outra fase por iniciativa própria.
- Aprovado em testes, paridade de conteúdo, fechamento de implementação e aprovação humana são estados diferentes. Não declarar conclusão integral se houver pendências.

## 3. História, cartografia e arquitetura

- Respeitar o recorte temporal de cada cenário. Não transplantar edifícios, objetos, vestimentas ou instituições de fases posteriores.
- Consultar bibliografia pertinente, mapas e documentação arqueológica antes de construir elementos cuja forma ou localização seja relevante. Registrar fontes, evidências, hipóteses e adaptações pedagógicas separadamente.
- Não inventar altitudes, escalas, coordenadas, dimensões ou dados históricos. Uma imagem gerada por IA é referência visual, não planta executiva; validar geometria e orientação.
- Preservar o mapa-base aprovado. No Nikos, usar a Planta C ativa: X positivo leste, Z positivo sul, Y altura relativa; rx/rz são raios. Não reutilizar coordenadas antigas sem remapeamento. Em Piratininga e Rio 1808, seguir as convenções cartográficas próprias.
- Intervenções topográficas devem ser locais, justificadas, registradas e compatíveis com caminhos, rios, acessos, quarteirões e regiões vizinhas. Alterações cartográficas relevantes exigem aprovação e revisão versionada conforme o projeto.
- O terreno visual e o caminhável, os colisores e a câmera precisam permanecer coerentes.

## Pranchas do professor (regra permanente, 12/12/2026)

Vale para qualquer IA e qualquer prédio, sala, objeto ou cenário que tenha prancha (no Nikos 2.0, o índice é `jogos/nikos-2/docs/PRANCHAS.md`).

1. **Abrir a prancha antes de planejar** e informar o arquivo aberto. Se não achar ou não abrir, parar e avisar: nenhuma outra fonte a substitui sem o ok do professor.
2. **Listar item por item** o que a prancha mostra e o que o jogo tem. "Acabamento" não autoriza manter uma forma diferente da prancha.
3. **Comparar lado a lado antes de entregar** e marcar cada item como feito, parcial ou não feito. Teste automático não prova semelhança.
4. **Guardar as pranchas no Git**, para aparecerem em qualquer cópia do projeto.

## 4. Arquitetura de software e manutenção

- Reutilizar o motor, a arquitetura, as interações, os diálogos, a câmera, a movimentação, as colisões e o salvamento já existentes. Usar uma mecânica compartilhada para atividades semelhantes.
- Não refatorar, trocar tecnologias, atualizar dependências, duplicar modelos ou criar abstrações antecipadas sem necessidade demonstrada e autorização quando exigida. Aplicar YAGNI.
- Correção de bug não é autorização para reconstruir o jogo, redesenhar a interface ou acrescentar funcionalidades. Reproduzir o defeito, corrigir sua causa com a menor mudança eficaz, retestar.
- Limitar as alterações ao projeto e à tarefa solicitados. Preservar versões estáveis, chaves de armazenamento, assets compartilhados e licenças.
- Manter commits pequenos e identificáveis. Não alterar arquivos alheios à tarefa nem substituir código que funciona por preferência do agente.

## 5. Qualidade visual e conteúdo pedagógico

- Comparar antes/depois e mostrar capturas quando houver mudanças visuais. Não aceitar volumes provisórios como acabamento definitivo sem decisão explícita.
- Preservar cultura material, pavimentação, texturas, vegetação, iluminação, sombras, objetos menores e atividades cotidianas. Não remover elementos apenas por conveniência.
- Considerar densidade, distribuição e rotas dos NPCs quando ampliar espaços. Priorizar redistribuição em polos de atividade antes de aumentar ou reduzir quantidades. Não reduzir população nem conteúdo automaticamente para otimizar.
- Preservar a direção artística aprovada de cada projeto. Representar funções sociais dos lugares, não só sua aparência.
- Perguntas devem avaliar compreensão e relações históricas, não apenas fatos isolados; alternativas plausíveis, posições das respostas corretas variadas. Não confundir escolhas políticas em simulações com perguntas de resposta única. Identificar simulações fictícias e resultados históricos documentados.

### Modelagem 3D com Blender (diretriz permanente, registrada em 06/12/2026)

Existe infraestrutura funcional para criar modelos 3D históricos próprios: Blender 4.5 LTS + Blender MCP + Codex. Não é preciso depender só de modelos externos nem montar tudo com primitivas do Three.js; **primitivas simples continuam preferíveis quando bastam**. Esta diretriz registra a capacidade: **não autoriza** iniciar modelagem, trocar assets existentes nem ampliar o escopo de nenhum projeto.

Fonte de consulta: `Memoria-Central/13-IA/13-Biblioteca-de-Skills.md` (catálogo, matriz de escolha e status de cada skill). As skills testadas estão instaladas globalmente em `C:\Users\guilh\.agents\skills`.

| Skill | Uso principal | Status |
|---|---|---|
| Ozan Zengin — `blender-lpm-skill` (prioritária) | arquitetura, templos, colunas, monumentos, mobiliário, objetos cotidianos, peças modulares | testada: coluna dórica, 484 triângulos, 248 vértices, 1 material, validação PASS, zero avisos |
| Arthur Pedro — Blender Object Bundle (`object-modeling`, `vegetation-modeling`, `vehicle-modeling`) | vegetação, casas, objetos artesanais, construções estilizadas | testada: ânfora ática, 720 triângulos, 366 vértices, 1 material |
| Arjun988 — Blender Skills | personagens, animação, rigging, materiais, otimização, exportação | **ainda não validada**; consultar, não depender |

Ambos os modelos de teste foram aprovados visualmente. **A integração do GLB no Three.js ainda não foi validada.**

Procedimento sempre que um jogo precisar de um modelo 3D:

1. Aplicar integralmente a regra "Reaproveitamento de assets 3D" do Protocolo permanente de colaboração da Memória Central. Esse protocolo é a fonte única para a busca, dependências, ordem de prioridade e catalogação; este fluxo não duplica nem substitui a regra.
2. Consultar a Biblioteca de Skills.
3. Escolher a skill mais apropriada.
4. Produzir com o Blender MCP e os scripts da skill, ou enviar especificação ao Codex.
5. Priorizar referência histórica, fidelidade visual e geometria otimizada.
6. Apresentar o resultado ao professor para aprovação.
7. Exportar em GLB e validar compatibilidade com o Three.js (escala, pivô, orientação, materiais) **antes** de integrar ao jogo.
8. Registrar o resultado na Memória Central (e, no Nikos 2.0, em `docs/DECISOES.md`).

Cuidados: produzir em cena/pasta de experimento independente; preservar `.blend` e script gerador; não chamar serviços externos pagos (gerar 3D, imagem, vídeo) sem aprovação; no Nikos 2.0, importar modelo novo continua exigindo decisão registrada.

## 6. Testes, desempenho e fechamento

- Reproduzir bugs antes da correção; verificar o novo comportamento e os testes de regressão relevantes. Preservar os testes anteriores, sem apagá-los ou enfraquecê-los para obter aprovação artificial.
- Testar no navegador real quando necessário, com Playwright ou mecanismo já adotado. Verificar caminhos, colisões, visibilidade, interações, bloqueios de entrada, transições, salvamento e recuperação quando pertinentes.
- Nunca inventar resultados. Registrar o que foi executado, ambiente, estado inicial, falhas, limitações e pendências. Distinguir teste automatizado de avaliação humana.
- FPS real, chamadas de desenho, triângulos e memória são métricas distintas. Não usar contagem de draw calls como FPS.
- Não interromper migração por otimizações especulativas. Medir desempenho na fase acordada; não eliminar conteúdo sem autorização. Respeitar testes de publicação obrigatórios de cada jogo, inclusive os específicos do Piratininga.
- A validação final inclui equipamento escolar, teclado físico e controles de celular conforme aplicável. Áudio próprio e dublagem ficam para o acabamento, depois da consolidação gráfica e funcional.

## 7. GitHub e fluxo de trabalho

- GitHub é a fonte oficial do código; Google Drive é documentação/memória, não ambiente de execução.
- Trabalhar na branch existente indicada para a tarefa. Conferir a revisão remota antes de começar e antes de enviar. Não criar clones, worktrees ou branches adicionais como rotina ou paliativo de permissões; identificar a causa concreta.
- Não perder alterações de outras conversas. Respeitar as regras específicas de publicação, versionamento e testes do projeto.
- Nunca usar force push, apagar commits ou fazer merge/publicação sem autorização expressa. Fazer push das etapas fechadas quando autorizado. Distinguir commit local, push remoto, merge e publicação.
- Não mudar a hospedagem por iniciativa própria; usar o fluxo de publicação já definido para cada jogo (Nikos: GitHub Pages).

## 8. Gestão do trabalho e documentação

- Executar a tarefa clara diretamente. Não repetir auditorias já concluídas, elaborar planos desproporcionais ou abrir uma nova frente sem necessidade.
- Ler somente os documentos e módulos relevantes; recuperar decisões existentes antes de refazer pesquisa. Usar o modelo e esforço adequados à complexidade da tarefa, sem desperdício de contexto.
- Atualizar roadmap, changelog, decisões, testes e documento de passagem conforme aplicável. Registrar estado real: branch, commit, conteúdo entregue, limitações, pendências e próximo passo.
- Não deixar documentação contraditória nem classificar como pendente o que já está no código. Não tratar uma decisão do agente como aprovação do professor.
- Se uma alteração indispensável ultrapassar o escopo ou comprometer outra região, documentar o problema e pedir decisão antes de fazê-la.

## 9. Checklist de fechamento de região

- [ ] Inventário e comparação com o original concluídos.
- [ ] Nenhuma perda não autorizada; diferenças e pendências registradas.
- [ ] Bibliografia, cronologia e hipóteses conferidas.
- [ ] Coordenadas e transições compatíveis com o mapa-base.
- [ ] Regiões vizinhas e versões estáveis preservadas.
- [ ] Módulos e assets existentes reaproveitados; nenhuma refatoração desnecessária.
- [ ] Testes anteriores e novos testes pertinentes executados, resultados reais documentados.
- [ ] Comparação visual realizada quando aplicável.
- [ ] Validação humana e desempenho identificados como concluídos ou pendentes, sem alegações falsas.
- [ ] Roadmap, decisões e passagem atualizados.
- [ ] Commit identificado e push realizado somente se autorizado.

**Princípios inegociáveis:** não perder conteúdo; não empobrecer a história; não reescrever o que funciona; não alterar mapas arbitrariamente; não confundir testes com aprovação; não otimizar prematuramente; não complicar a infraestrutura; não inventar informações.

## 10. Supervisão crítica e controle de qualidade (02/12/2026)

Diretrizes aprovadas pelo professor, complementares às seções anteriores. Aplicar proporcionalmente ao risco, sem burocratizar.

- **Advogado do diabo:** não aceitar automaticamente propostas do professor ou de outras IAs. Identificar riscos, premissas equivocadas e complexidade desnecessária. Explicar alternativas em linguagem acessível, recomendar a solução técnica e justificar. Respeitar os objetivos históricos, pedagógicos e criativos.
- **Modo entrevista:** quando o pedido relevante tiver ambiguidades, esclarecer necessidades, restrições e expectativas, apresentar possibilidades técnicas e perguntar apenas o indispensável. Não repetir perguntas respondidas. Pedidos claros devem ser executados diretamente.
- **Loop de verificação:** implementar, testar, corrigir e testar novamente. Não declarar uma missão corrigida sem executar teste funcional pertinente, preferencialmente no navegador real, percorrendo o fluxo completo quando aplicável. Reproduzir o defeito, testar comportamento esperado e regressões, registrar evidências e limitações. Se não for possível executar, declarar a verificação pendente. Não confundir testes automatizados com aprovação humana. Usar auditoria independente quando o risco justificar, lendo código e resultados diretamente.
- **Calibragem:** recomendar agente, modelo e esforço adequados à tarefa e aos recursos disponíveis. Usar esforço baixo em tarefas mecânicas, médio em alterações delimitadas e alto em problemas complexos ou críticos quando necessário. Reavaliar se insuficiente; não inventar trabalho para consumir cotas.
- **Memória e continuidade:** recuperar somente o contexto pertinente. Registrar decisões, evidências e estado técnico duráveis nos documentos existentes. Conferir a gravação e a recuperação; não afirmar atualização da Memória Central sem verificação. Informar acesso indisponível. Não criar documentação paralela nem repetir registros.
- **Plano antes da ação:** delimitar objetivo, escopo, elementos a preservar e critérios verificáveis de conclusão antes de mudanças relevantes. Identificar riscos, testes e reversão quando pertinente. Distinguir correção, recuperação, melhoria e expansão. Não transformar uma correção em reformulação não autorizada; apresentar propostas externas ao escopo separadamente.

Tarefas simples: executar, conferir e entregar. Tarefas moderadas: delimitar, executar, testar e registrar o necessário. Tarefas críticas: acrescentar avaliação crítica, planejamento, testes de regressão, reversão e auditoria independente quando justificada.

Encerrar quando os critérios de conclusão forem atendidos. Não transformar controle de qualidade em aperfeiçoamento interminável. **Mais qualidade na execução, mais capacidade crítica e menos burocracia.**
