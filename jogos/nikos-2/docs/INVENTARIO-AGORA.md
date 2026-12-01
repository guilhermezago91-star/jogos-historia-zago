# Inventário do conteúdo da Ágora (Nikos 2.0, Fase 6.3)

Data: 30/11/2026. Fonte: `index.html` (réplica do jogo original): `PLACES` (linhas 2480–2564), `TALKS` (2293–2346), `QUESTS` (2349–2374), cenas do governo (2961–2990), descobertas manuais (2569–2600). Destino: Planta C v1.3 (`data/planta-c-v1.3.json`).

Situação: **migrado** (existe no protótipo, com o texto do original sem alteração, em `js/missao/agora-textos.js`), **parcial** (o texto foi migrado, mas a atividade ligada a ele não), **ausente** (nada no protótipo; o texto está guardado em `agora-textos.js` quando já foi copiado). Coordenadas em unidades da Planta C (x leste, z sul).

## 1. Cartões dos lugares (PLACES)

| Cartão (id) | Conteúdo original | Destino na Planta C | Situação no protótipo |
|---|---|---|---|
| Pórtico Pintado (`poikile`) | estoa, pinturas da batalha de Maratona | `painted_stoa`, diante da colunata (sul): (-12; -59,3) | **migrado** (cartão). A pintura de Maratona continua a do modelo 0 A.D. (pendência 4.3) |
| Heróis Epônimos (`herois`) | 10 tribos, quadro de avisos, data (Elafebólion, arconte Arimnesto, 91ª Olimpíada) | `eponymous`, diante das estátuas (leste): (-48,5; -14) | **migrado**; primeira leitura avisa "Descoberta: Governo" (DISCOVERY_ITEMS) |
| Bouleutério (`boule`) | Conselho dos 500, sorteio, "Entre e ouça" | `bouleuterion`, fora da sala aberta (leste): (-58,5; -21) | **migrado** |
| Bouleutério de manhã (cena, `bouleDialog`) | 4 falas: Conselho reunido, telhado do Hefesteion, proposta da Sicília, "o Conselho prepara, a assembleia decide" | dentro da sala, diante da tribuna (`entradas.bouleuterio.dentro`) | **migrado** ("Ouvir o Conselho") |
| Tólos (`tolos`) | prítanes de plantão, pesos e medidas oficiais (Inmetro) | `tholos`, diante da porta, do lado de fora | **migrado** |
| Tólos na hora do almoço (cena, `tolosDialog`) | 3 falas: almoço, pesos oficiais e o peixeiro, saída para a assembleia | dentro, entre a porta e a mesa (`entradas.tolos.dentro`) | **migrado** ("Ver os prítanes almoçando"). A última fala diz que Nikos segue os prítanes até a Pnyx; a assembleia não existe no protótipo (texto mantido) |
| Heliaia e o klerotério (`heliaia`) | tribunal do povo, jurados sorteados, klerotério (nota sobre ser do séc. IV) | `heliaia`, entre a porta (norte) e o klerotério: (-57,6; 8,3) | **parcial**: cartão migrado; a ação "Colocar minha plaquinha no klerotério" (`kleroterion`, sorteio animado) não (pendência 4.1) |
| O julgamento de hoje (`julgamento`) | 501 jurados, acusador e acusado, relógio de água, urnas; o caso da oliveira sagrada | dentro da Heliaia, no corredor dos bancos: (-55; 15,1) | **parcial**: cartão migrado; o minijogo do júri (`trialDialog`, relógio de água, voto) não (pendência 4.1) |
| Altar dos Doze Deuses (`doze`) | marco zero, refúgio, oferendas | `altar`, lado da praça (sul): (-32; -49,3) | **migrado** |
| Altar de Zeus (`zeus`) | Zeus, oferendas, sacrifícios | altar diante da `zeus_stoa` (D-038), lado leste: (-58,4; -49) | **parcial**: cartão migrado; "Fazer a oferenda a Zeus" (`offerZeus`, fogo e fumaça) não (pendência 4.1; no original dependia da assembleia) |
| Os Tiranicidas (`tiranicidas`) | Harmódio e Aristogíton | `tyrannicides`, do lado do centro da ágora | **migrado** |
| O marco da ágora (`horos`) | "Eu sou o limite da ágora", purificação, quem não podia entrar | `horos`, do lado de dentro (norte): (-30; 22,4) | **migrado** |
| Cacos do ostracismo (`ostra`) | ostracismo, Hipérbolo, óstraco de Alcibíades | pilha de cacos (D-038), canto nordeste da praça | **parcial**: cartão migrado; a votação do ostracismo (atividade) não existia como cartão no original e fica com as atividades (pendência 4.1) |
| A fonte pública (`fonte`) | mulheres e escravizadas, hídria, roupas que cobrem o corpo | `fountain`, diante do pórtico (norte): (1; 15,2) | **migrado**; primeira leitura avisa "Descoberta: Fonte pública" |
| As hermas (`hermas`) | pilares de Hermes, mutilação das hermas | `herms`, a 5,3 u do contador de histórias de Hermes: (-50,6; -66) | **migrado** (sem sobrepor a missão de Hermes) |
| Vendedor de vasos (`oleiro`) | figuras negras e vermelhas, o Cerâmico | barraca `oleiro` do `market` (mesmo ponto da missão de Hermes) | **parcial**: cartão migrado; "Comprar um vaso" não (sem bolsa de óbolos no protótipo, pendência 4.2) |
| Vendedora de pão (`pao`) | pão, cereais, mulheres que vendiam na ágora | barraca `padeiro` | **parcial**: cartão migrado; compra não. O vendedor da barraca é um homem (D-025); o título "Vendedora de pão" foi mantido |
| Vendedor de peixe (`peixe`) | peixe caro, peixeiros nas comédias | barraca `peixe` | **parcial**: cartão migrado; compra não |
| Vendedor de azeite (`azeite`) | azeitonas, azeite, ânforas | não há barraca de azeite (a de figos e azeitonas é da missão de Hermes) | **ausente** (texto guardado); depende de uma barraca de azeite no `market` |
| Vendedor de vinho (`vinho`) | uvas, vinho com água | não há barraca de vinho | **ausente** (texto guardado); depende de barraca de vinho |
| O cambista (`banco`) | trapezita, dracma e óbolo, moeda da coruja | mesa do cambista (não existe) no `market` | **ausente** (texto guardado); depende da mesa e do cambista; ligado à moeda para examinar (`moeda_tocar`) |
| Um senhor e seu escravizado (`escravo`) | escravizados na ágora, sem direitos | dupla andando (passantes) | **ausente** (texto guardado); depende das pessoas em movimento (pendência 4.4) |
| Sócrates conversando (`socrates`) | Sócrates, conversa com Nícias (`socDialog`) | — | **ausente** (texto guardado); depende de Sócrates, do general e de Nícias |
| Um sofista dando aula (`sofista`) | sofistas, Protágoras e Górgias | — | **ausente** (texto guardado); depende do sofista e dos alunos |
| Casa da Moeda (`moeda`) | corujas de prata, Láurion | `activity_reservations.mint`, ancorada em `south_stoa`; **sem lote nem prédio** | **ausente** (texto guardado); depende do prédio da Casa da Moeda |
| A prisão (`prisao`) | penas, Sócrates em 399 a.C. | `activity_reservations.prison`, ancorada em `heliaia`; **sem lote nem prédio** | **ausente** (texto guardado); depende do prédio da prisão |
| A corda vermelha (`corda`) | arqueiros citas levando os cidadãos à assembleia | `activity_reservations.red_rope`, ancorada em `agora` | **ausente** (texto guardado); depende dos arqueiros citas e da assembleia na Pnyx |
| Teatro de Dioniso (`teatro`) | teatro, tragédia e comédia | `theatre` (região da Acrópole) | fora desta região (texto guardado) |
| Ânfora para carregar (`anfora_tocar`), moeda ateniense (`moeda_tocar`) | descobertas manuais: segurar uma ânfora; ver a moeda de perto | mercado | **ausente**; a ânfora precisa de objeto na mão de Nikos; a moeda, do cambista |
| Hoplita de patrulha (`hoplita_patrulha`) | hoplita caminhando | ruas | **ausente**; depende das pessoas em movimento |

## 2. Pessoas que conversam (TALKS)

| Conversa (id) | Conteúdo original | Destino na Planta C | Situação |
|---|---|---|---|
| Dois cidadãos (`t_olimpia`) | Alcibíades e os 7 carros; Jogos Olímpicos, trégua, coroa de oliveira | **reaproveita** a 1ª roda de conversa da praça (D-038), entre a Stoa Real e a de Zeus, com as roupas do original | **migrado** (6 telas) |
| Atleta (`t_atleta`) | Panateneias, ânforas de azeite, ginásio, estrígil | saída leste da praça, a caminho da fonte: (5; 8) | **migrado** (6) |
| Manes, da Trácia (`t_manes`) | escravizado, "bárbaro", comprar a liberdade | diante da Stoa Sul: (-14; 4,5) | **migrado** (5) |
| Arauto (`t_arauto`) | assembleia na Pnyx, o papel do arauto; com bastão | junto dos Heróis Epônimos: (-47,5; -23) | **migrado** (3) |
| Pedagogo e o menino (`t_pedagogo`) | escola, Ilíada, meninas sem escola | entre as estoas do norte: (-36; -60), menino ao lado | **migrado** (4) |
| Remador (`t_remador`) | trirreme, 1 dracma por dia, frota da Sicília | logo além do marco da ágora: (-26; 28) | **migrado** (5) |
| Hoplita (`t_hoplita`) | equipamento, falange; com escudo | a oeste da Heliaia, saída para a Pnyx: (-70; 12) | **migrado** (4) |
| Ator (`t_ator`) | Grandes Dionísias, máscaras, *As Troianas* | `theatre` (região da Acrópole) | fora desta região (texto guardado) |
| Trabalhador da Casa da Moeda (`t_mineiro`) | cunhagem, minas de Láurion | junto da Casa da Moeda | **ausente** (texto guardado); depende do prédio da Casa da Moeda |

## 3. Perguntas de moradores (QUESTS)

Uma resposta; depois aparecem a resposta certa e a explicação do original. Não entram no placar do capítulo (como no original).

| Pergunta (id) | Tema | Destino na Planta C | Situação |
|---|---|---|---|
| Menino de outra cidade (`q_cor`) | escravidão não dependia da cor da pele; Melos; tráfico atlântico | ao norte das barracas: (-8; -40) | **migrado** |
| Comerciante de passagem (`q_mercado`) | venda de escravizados na ágora ("o círculo") | perto do mercado: (-13; -31) | **migrado** |
| Garoto curioso (`q_como`) | como alguém virava escravizado; Sólon | diante da Stoa Pintada: (-22; -57) | **migrado** |
| Escravizado com a ânfora (`q_livre`) | alforria; liberto vira meteco | diante da Stoa Sul: (-20; 2), ânfora no ombro | **migrado** |
| Menina perto da fonte (`q_mulher`) | mulheres não votavam; cidadania pela mãe; voto feminino no Brasil (1932) | ao lado da fonte: (6,5; 16) | **migrado** |
| Estrangeiro (`q_meteco`) | metecos: impostos e exército, sem voto; lei de Péricles | diante da Stoa Sul: (-30; 4) | **migrado** |

## Atualização — Fase 7.2 (01/12/2026)
Passaram de **ausente/parcial** para **migrado** (posições em D-044): Vendedor de azeite (`azeite`), Vendedor de vinho (`vinho`), O cambista (`banco`) e a moeda para examinar (`moeda_tocar`), Um senhor e seu escravizado (`escravo`), Sócrates conversando (`socrates`, com a conversa completa), Um sofista dando aula (`sofista`), Casa da Moeda (`moeda`) e o trabalhador (`t_mineiro`), A prisão (`prisao`), A corda vermelha (`corda`, arqueiros e corda; a assembleia continua ausente), Hoplita de patrulha (`hoplita_patrulha`). Pessoas circulando: 43 (item 4 da seção 4 do HANDOFF). **Continuam ausentes:** `anfora_tocar`, compras ("Comprar…"), klerotério e júri, oferenda a Zeus, ostracismo, assembleia, armeiro, ator e teatro.

## Atualização — Fase 7.3 (01/12/2026)
Passaram a **migrados** (D-045): compras de vaso, azeite, pão e peixe (sistema de moedas e bolsa); sorteio no klerotério (Heliaia) e cartão "Sorteio de cidadãos"; julgamento (relógio de água e voto); ânfora para carregar; cartão "Quem pode entrar na assembleia?". Oferenda a Zeus: **pronta, mas só aparece depois da assembleia, que é na Pnyx** (dependência registrada). Ostracismo: o original não tem atividade, só o cartão. **Continuam ausentes:** assembleia (Pnyx), teatro e ator (Acrópole), "O mistério das hermas", painéis do modo professor (Caderno, roteiro guiado).
