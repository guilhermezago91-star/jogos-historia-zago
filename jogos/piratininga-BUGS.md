# Bugs de Piratininga 1.0

## PIRA-001 · P1 · Figurino antigo do viajante durante o carregamento

Registro de 06/12/2026. Durante uma aula, o viajante foi visto com corpo alongado e pescoço comprido. A troca compromete a identificação do personagem durante o uso do jogo com a turma.

### Reprodução e causa

Na revisão `ef4a798`, abra Piratininga em 1554 e atrase a atribuição da imagem `VIAJ_1554` somente na instância usada para desenhar o viajante. Inicie a partida e pule a abertura. O canvas registra uma folha legada de quadros 32 × 64 na posição lógica do jogador enquanto a imagem atual aguarda. Quando a imagem chega, o viajante atual substitui o desenho anterior.

O desenho atual começava por um temporizador de 2,5 s e decodificava sob demanda uma segunda instância da folha. Durante a espera ou caso ela falhasse, o desenho passava ao seletor antigo de personagem por época. Em 1554 ele chamava `n54_colono`. Os outros IDs do mesmo caminho eram `n30_estudante`, `n88_estudante88` e `h22_n|estudante88|0`, com possibilidade de cair no atlas `CH`. A seleção de retrato diferente do azul também contornava permanentemente o desenho atual. Havia ainda chamadas diretas ao atlas antigo em três cenas animadas. Piratininga 1.0 usa Canvas 2D e animação em quadros. O estado do navegador no momento da aula segue desconhecido.

### Correção e regressão automatizada

As quatro folhas `VIAJ_*` do pacote comum são carregadas e decodificadas uma vez antes da partida. A abertura aguarda esse resultado, inclusive quando há uma transição pendente. Se faltar uma folha, a imagem for inválida ou a espera ultrapassar o limite, a tela oferece nova tentativa e mantém a transição pendente para a recarga. O desenho a pé, montado, na bicicleta e nas cenas animadas usa as folhas atuais. A escolha de retrato continua armazenada e recuperável por código de progresso. Os NPCs continuam usando suas folhas pela cadeia de desenho original.

O teste Playwright em `jogos/ferramentas/teste_piratininga_jogador.cjs` observa a chamada real do canvas durante o desenho do jogador e verifica a folha da época e as dimensões. Execute com Node.js 20 ou mais recente e o Playwright já instalado. `PIRA_URL` aponta para o jogo servido via HTTP. Defina `PIRA_RUN` como `matrix`, `navigation`, `blocked`, `reload` ou `cache` para escolher a verificação. Sem essa variável, o script executa a reprodução principal por atraso. `PIRA_CHROME` e `PIRA_PLAYWRIGHT` permitem indicar um Chromium e uma instalação do Playwright existentes.

O service worker mantém abertura rápida e suporte offline. Um navegador que ainda sirva o HTML anterior segue executando o código anterior até receber a atualização. A reprodução automatizada demonstra o caminho antigo no código e no canvas. O equipamento e perfil usados em aula ainda precisam ser conferidos.
