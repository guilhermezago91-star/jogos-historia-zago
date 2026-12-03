# Passagem — Acrópole e Teatro de Dioniso

02/12/2026 · Claude · Branch `nikos-2-paridade` · Base `4052250` (último commit do Codex)

## Onde retomar

O jogo abre em `jogos/nikos-2/jogo.html`; a referência é `jogos/nikos/index.html`. Esta etapa fechou a Acrópole e o Teatro de Dioniso. Casa, Cerâmico, Ágora e Pnyx não foram tocados (só `main.js`, `agora-lugares.js` e `cidade.js` ganharam as ligações). Decisões: **D-057** (Acrópole) e **D-058** (teatro) em [DECISOES.md](DECISOES.md). Nenhuma outra região foi iniciada. Sem merge com a `main`.

## O que foi recuperado

**Acrópole** (a arquitetura do 2.0 já superava a do 1.0; faltava o conteúdo):
- Cartões do 1.0: subida, Propileus, Erecteion em obras, Atena Prómacos e o Partenon (textos copiados do original por script).
- A oração "Rezar a Atena", que só aparece depois da oferenda a Zeus. Antes, a oferenda mandava subir e não havia o que fazer lá.

**Teatro de Dioniso** (antes eram só caixas de pedra, sem ninguém):
- Arquibancada de 6 fileiras, orquestra, altar de Dioniso, skené com a pintura de Troia em chamas, alas laterais, escada central.
- Os 3 atores mascarados (Hécuba ajoelhada, Taltíbio com bastão, Andrômaca), o tocador de aulo, o coro de 12 dançando em roda, 12 espectadores com corpo inteiro e a plateia lotada (instanciada), loureiros e oliveiras da entrada.
- Cartão do teatro, cartão "Uma peça em cartaz agora", o ator que conversa (6 telas) e a peça **As Troianas** completa (8 telas, câmera parada, pergunta final), com a descoberta registrada.

## O que foi corrigido / decidido

- **415 a.C.:** o teatro de pedra de Licurgo (c. 330 a.C.) é posterior. Fica madeira sobre terra batida, orquestra de terra, skené de madeira, sem mármore, proscênio, estoa nem monumento posterior. É hipótese de trabalho, anotada na D-058.
- **Relevo:** a escarpa da Acrópole encosta no lote. A arquibancada fica no chão plano; as pranchas que a escarpa engole não são desenhadas nem recebem gente. A Planta C v1.6 não foi alterada.
- **Colisões:** o teatro inteiro não é mais um bloco sólido; orquestra, escada e párodos são caminháveis.
- **Acesso à Acrópole:** continua só pelos Propileus (busca de caminho: sem a rampa, 0 células do alto são alcançáveis; o teatro não dá acesso).

## O que foi testado

- `tests/acropole-teatro.js` (novo): **26 de 26**.
- `tests/fumaca.js`: **233 de 233**. Contagens atualizadas (52 cartões, 10 conversas, 54 lugares gravados, 16 selos; busca de alcance estendida até o teatro; ponto "longe" dos selos movido 30 u para oeste porque o ator do teatro fica a 43 u do Partenon).
- Verificado a olho no navegador embutido: teatro de fora, de dentro e a cena de Hécuba. A câmera da peça foi levantada e deslocada de lado (02/12/2026) para os atores aparecerem por cima do coro; teste novo 26 de 26 de novo.
- Não testado: celular físico, FPS em notebook escolar.

## Pendências

- Decidido pelo professor (02/12/2026): trocar "círculo de pedra" por "círculo de terra batida" nos cartões do teatro e da peça (única mudança de texto em relação ao 1.0), e manter as alas laterais (paraskénia) como hipótese.
- Lamparinas do teatro e do Partenon (dia e noite), nome flutuante de quem fala na peça, a arquibancada, que fica com 6 fileiras. Decidido pelo professor (02/12/2026): **não mexer na Planta C**, então não há arquibancada mais funda.
- Ficam para etapas próprias: Academia, Pireu, sons ambientais, ciclo de dia e noite, estrada das Muralhas Longas, colisões da multidão da Pnyx, otimização global.

Linha para o diário: 02/12/2026 | Claude | Nikos 2.0 | D-057 e D-058, Acrópole (cartões e oração) e Teatro de Dioniso em 415 a.C. com As Troianas | testes em TESTES.md.

## Atualização 02/12/2026 — D-059 (Claude): paridade, enriquecimento e Ágora mais cheia

- **Recuperado do 1.0:** lamparinas (7 na Acrópole, 2 no teatro), só a forma; a luz acesa fica para o dia e noite.
- **Novo na Acrópole** (`js/mundo/acropole-vida.js`): estelas com decretos e votivas na Via Sagrada, Atena Hígia junto dos Propileus, tambores do templo queimado pelos persas na muralha norte, canteiro do Erecteion com 4 trabalhadores, sacrifício no Grande Altar sem colisor (área ritual livre), 2 visitantes na Via Sagrada.
- **Novo no teatro** (`js/mundo/teatro-vida.js`): oferendas no altar de Dioniso, 2 vendedores fora da arquibancada.
- **Ágora** (`js/mundo/agora-multidao.js`, `agora-passantes.js`): 118 → 196 pessoas; pessoas paradas novas somem a mais de 55 u (`f.longe` em `npcs.js`). Passantes não cortam mais quinas de estátuas e barracas.
- **Testes:** fumaça 233 de 233; acropole-teatro 31 de 31. Custo de desenho e contagem em `TESTES.md`. FPS real, notebook escolar e celular: não testados.
- **Para aprovação:** ver o fim da D-059 (templo de Dioniso Eleutério e Odeão de Péricles fora da pegada, Brauronion, Calcoteca, Cariátides, procissão animada, luzes à noite, novos cartões).

## Atualização 02/12/2026 — D-060 (Claude): pacote Ágora/Teatro/Acrópole, etapas 1 e 2

- Feito: notas históricas nos cartões (Conselho novo, tribunal, Casa da Moeda, pedrinhas e discos, plaquinha com Α–Κ, cariátides ainda não colocadas) e setores novos do mercado da Ágora (ver D-060).
- Próximas etapas aprovadas na avaliação, ainda não iniciadas: 3) marcos da Ágora; 4) Teatro: forma de templo na pegada `dionysus` da Planta C (90; 141), Odeão reduzido (~14 × 14 u, a leste do teatro, x 105–122, z 115–132, área livre medida) e cartões; 5) Acrópole: Brauronion reduzido (~12 × 8 u, ao sul das estelas, x 32–51, z 84–100) e cartões. Adiados: lamparinas acesas, procissão, som, Adônias, Leokorion.

## Atualização 02/12/2026 — D-060: Strategeion

- A pedido do professor, o Strategeion entrou a sudoeste da Tólos (−82; −4), com cartão e dois generais (`agora-predios.js`, `agora-povo.js`, `agora-textos.js`). Deixa de ser pendência.

## Atualização 02/12/2026 — D-060, etapa 4: Teatro

- Feito: templo antigo de Dioniso na pegada `dionysus`, Odeão reduzido a leste do teatro, cartões `templo_dioniso`, `odeao` e `vendedores_teatro` (`js/mundo/teatro-santuario.js`, `teatro-textos.js`, `teatro-atividades.js`).
- Parada combinada com o professor depois desta etapa. Próxima, se ele aprovar: 5) Acrópole (Brauronion reduzido ~12 × 8 u em x 32–51, z 84–100, e cartões "Estelas", "Sacrifícios" e "Construção do Erecteion"). Adiados: lamparinas acesas, procissão, som, Adônias, Leokorion.

## Atualização 02/12/2026 — D-060, etapa 5: Acrópole

- O professor autorizou a retomada desta etapa. Concluídos o Brauronion reduzido (12 × 8 u, centro em 42; 91, entrada ao norte) e os cartões Estelas, Sacrifícios e Construção do Erecteion. A Planta C v1.6 e as rotas anteriores foram preservadas.
- O recinto fica em `js/mundo/acropole-vida.js`. Textos e pontos ficam em `js/missao/acropole-textos.js` e `js/missao/acropole-atividades.js`. Ver D-060 e [TESTES.md](TESTES.md).
- A etapa 5 encerra este pacote. A pendência visual do Hefesteion está registrada em [PARIDADE-AGORA.md](PARIDADE-AGORA.md). Academia, Pireu e sistemas globais seguem nas etapas próprias do roteiro.

## Passagem 02/12/2026 — D-061, revisão local da etapa 5

A etapa 5 do D-060 está feita. A D-061 preserva o Brauronion de 12 × 8 unidades e os três cartões que já estavam na branch, acrescenta fontes nos diálogos e explicita as hipóteses. O teste cobre a cobertura como oclusor e a aproximação caminhando até cada cartão, além da busca de caminho anterior. Resultados em [TESTES.md](TESTES.md). Em 02/12/2026, o professor confirmou o pórtico e a base votiva do Brauronion, a composição didática do sacrifício e a representação do Erecteion em obras. Essas escolhas continuam marcadas como interpretativas (P) na D-061. Os demais locais permanecem fora desta etapa.
