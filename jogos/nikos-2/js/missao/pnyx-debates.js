// Debates A e B da Pnyx (D-053, lote 4): SIMULAÇÕES inventadas para o jogo, sobre problemas que as fontes mostram que os atenienses tinham.
// Não são registros de uma assembleia real, e o jogo diz isso. Nenhuma escolha é "certa" ou "errada": cada lado tem boas razões. O resultado da votação
// é decidido pela multidão (pct de cada opção), não pelo voto de Nikos. Mesma mecânica do debate da Sicília (pnyx-assembleia.js).
// Fontes dos problemas: o grão importado do mar Negro e a vigilância do preço do trigo (Aristóteles, Constituição de Atenas 51; Demóstenes);
// terremotos de 426 e 420 a.C. (Tucídides III, 87 e V, 45); obras públicas pagas pela cidade; a procissão das Panateneias.
const AVISO = '<p class="src">Esta reunião é uma <b>simulação</b> feita para o jogo: os argumentos são reais da época, mas esta assembleia não aconteceu. Não existe lado certo: os atenienses discutiam assim, pesando cada coisa de um jeito.</p>';
const resultado = (nomeA, nomeB, finalA, finalB) => (escolha, venc, cont) => ({
  papel: 'Resultado', quem: 'A maioria decidiu', fala: 'arauto',
  html: `<p>Os prítanes contam as mãos: venceu <b>${venc === 0 ? nomeA : nomeB}</b>. ${escolha === venc ? 'Nikos votou com a maioria.' : 'Nikos votou com a minoria. Na democracia ateniense, a decisão da maioria vira lei, e quem perdeu também precisa aceitar.'}</p><p>${venc === 0 ? finalA : finalB}</p>`
});

export const TRIGO = {
  id: 'trigo', nome: 'O trigo para o pão', tipo: 'simulacao',
  resumo: 'O trigo de fora ficou mais caro. A cidade deve comprar e guardar trigo, ou só incentivar os comerciantes? (simulação)',
  passos: [
    { papel: 'Pnyx · outra reunião', quem: 'Uma assembleia comum, em outro dia', html: '<p>Hoje a assembleia não é a da Sicília: é uma reunião comum, num outro dia do ano. Mesmo assim, o assunto toca na vida de todos, e muito na de Nikos: <b>o preço do pão</b>.</p>' + AVISO },
    { papel: 'Fala o arauto', quem: 'A ordem do dia', fala: 'arauto', html: '<p>Os prítanes trazem um problema:</p><p><b>Atenas quase não produz trigo suficiente</b>. A maior parte vem de longe, em navios, sobretudo do <b>mar Negro</b>. Neste ano, as notícias de atraso nos navios fizeram o preço do trigo subir.</p><p>O que fazer? <b>Comprar e guardar trigo com o dinheiro da cidade</b>, ou <b>incentivar os comerciantes</b> a trazerem o trigo, sem gastar o tesouro?</p>' },
    { papel: 'Sobe à tribuna', quem: 'Um cidadão pobre', fala: 'orador1', html: '<p>"Cidadãos! Quem sofre quando o trigo sobe? <b>Nós</b>, que vivemos de pão e de papa de cevada! A cidade tem dinheiro. <b>Que compre trigo e o guarde</b>, para o preço não disparar. E que os magistrados vigiem os que vendem farinha e pão, para ninguém abusar."</p><p class="src">Esse tipo de fiscal existiu: as fontes do século IV a.C. falam dos <i>sitofílaces</i>, os "vigias do trigo".</p>' },
    { papel: 'Sobe à tribuna', quem: 'Um comerciante rico', fala: 'orador2', html: '<p>"Cidadãos! O tesouro está <b>empenhado na guerra</b> contra Esparta e nas obras da Acrópole. Se a cidade comprar trigo, vai gastar o que não tem, e logo vai pedir mais imposto. Melhor <b>honrar e dar vantagens aos comerciantes</b> que trouxerem trigo, e proibir que o trigo seja levado para outros portos. O comércio livre resolve."</p><p class="src">Mais tarde, no século IV a.C., Atenas usou leis para obrigar o trigo a chegar ao Pireu e honrou mercadores estrangeiros que ajudavam.</p>' },
    { papel: 'O que Nikos pensa', quem: 'Pão na mesa', html: '<p>Nikos pensa na mesa da família: <b>cevada, lentilhas, um pouco de pão</b>. Se o trigo sobe, sua mãe e sua irmã sentem logo. Mas ele também sabe que, se a guerra pedir mais dinheiro, <b>quem rema é ele</b>.</p>' }
  ],
  voto: {
    papel: 'Hora de votar', quem: 'Os cidadãos levantam a mão', fala: 'arauto',
    html: '<p>O arauto chama um lado de cada vez. <b>Como Nikos vota?</b></p>',
    opcoes: [
      { id: 'intervir', t: 'A cidade compra e guarda trigo', chamada: 'a cidade comprar e guardar trigo?', rotulo: 'Comprar e guardar trigo', pct: .56 },
      { id: 'incentivar', t: 'Incentivar os comerciantes, sem gastar', chamada: 'incentivar os comerciantes, sem gasto?', rotulo: 'Incentivar o comércio', pct: .40 }
    ]
  },
  resultado: resultado('comprar e guardar o trigo com o dinheiro da cidade', 'incentivar os comerciantes, sem gastar o tesouro',
    'A cidade vai usar dinheiro público para comprar trigo e guardá-lo. O pão fica mais seguro para os pobres, mas o tesouro, já apertado pela guerra, vai ficar ainda mais curto.',
    'A cidade vai dar honras e vantagens aos comerciantes e vigiar o porto. O tesouro é poupado, mas, se os navios atrasarem de novo, o preço do pão pode subir e os pobres vão sentir primeiro.'),
  depois: [
    { papel: 'O que a história mostra', quem: 'Um problema que Atenas nunca resolveu de vez', html: '<p>Atenas dependia de trigo importado, e <b>o abastecimento foi uma preocupação constante</b>. Com o tempo, a cidade criou leis para o trigo chegar ao Pireu, fiscais para vigiar os preços e compras públicas em anos ruins.</p><p>Os dois lados do debate de hoje aparecem nas fontes: <b>quem queria que a cidade garantisse o pão</b> e <b>quem queria poupar o tesouro e confiar no comércio</b>. Nenhum dos dois estava simplesmente errado.</p>' + AVISO }
  ]
};

export const PONTE = {
  id: 'ponte', nome: 'A ponte do Erídano', tipo: 'simulacao',
  resumo: 'A ponte da estrada das procissões trincou. Reforma completa ou só os reparos indispensáveis? (simulação)',
  passos: [
    { papel: 'Pnyx · outra reunião', quem: 'Uma assembleia comum, em outro dia', html: '<p>Hoje a assembleia não é a da Sicília: é uma reunião comum, num outro dia do ano. O assunto são as <b>obras públicas</b>: uma ponte.</p>' + AVISO },
    { papel: 'Fala o arauto', quem: 'A ordem do dia', fala: 'arauto', html: '<p>Os prítanes trazem um problema:</p><p>A <b>ponte sobre o rio Erídano</b>, na estrada que leva ao Dípilo, está trincada. A cidade sofreu <b>terremotos</b> nos últimos anos, e as chuvas do inverno pioraram o estrago. Por ali passam carroças, soldados e a <b>procissão das Panateneias</b>, uma festa de Atena.</p><p>O que fazer? <b>Reformar a ponte inteira</b>, ou <b>só os reparos indispensáveis</b>?</p>' },
    { papel: 'Sobe à tribuna', quem: 'Um construtor', fala: 'orador1', html: '<p>"Cidadãos! Eu olhei os arcos com meus próprios olhos. <b>Remendo não resolve</b>: se ela cair com uma carroça em cima, morre gente. E se cair <b>no dia da procissão</b>, o que vão dizer da cidade diante de Atena? Reformem a ponte inteira, com pedra boa, para durar muitos anos."</p><p class="src">As obras públicas de Atenas eram pagas pela cidade e fiscalizadas por cidadãos escolhidos. Uma obra bem feita era motivo de orgulho.</p>' },
    { papel: 'Sobe à tribuna', quem: 'Um tesoureiro', fala: 'orador2', html: '<p>"Cidadãos! Eu também quero a ponte segura. Mas o <b>tesouro está empenhado</b>: a guerra, a frota, as obras da Acrópole. Faremos os <b>reparos indispensáveis</b> agora: consertar o que ameaça cair e proibir carroças pesadas. E, quando houver dinheiro, reformamos a ponte inteira."</p><p class="src">Em Atenas, decidir onde gastar o dinheiro público era assunto da assembleia, e qualquer cidadão podia discutir.</p>' },
    { papel: 'O que Nikos pensa', quem: 'Pelos dois lados', html: '<p>Nikos atravessa essa ponte quase todo dia, a caminho da ágora. Ele conhece a trinca no arco. Mas também sabe que <b>mais obra é mais imposto</b>, e que ele e a família sentem cada dracma.</p>' }
  ],
  voto: {
    papel: 'Hora de votar', quem: 'Os cidadãos levantam a mão', fala: 'arauto',
    html: '<p>O arauto chama um lado de cada vez. <b>Como Nikos vota?</b></p>',
    opcoes: [
      { id: 'reforma', t: 'Reformar a ponte inteira', chamada: 'reformar a ponte inteira?', rotulo: 'Reforma completa', pct: .44 },
      { id: 'reparos', t: 'Só os reparos indispensáveis', chamada: 'só os reparos indispensáveis?', rotulo: 'Reparos indispensáveis', pct: .52 }
    ]
  },
  resultado: resultado('a reforma completa da ponte', 'só os reparos indispensáveis',
    'A ponte será refeita por inteiro. Vai ficar segura por muitos anos e sem risco para a procissão, mas é uma obra cara, paga pela cidade.',
    'A cidade fará só o conserto do que ameaça cair e vai limitar as carroças pesadas. Gasta menos agora, mas a ponte continua fraca, e a obra pode ter de ser refeita mais tarde.'),
  depois: [
    { papel: 'O que a história mostra', quem: 'Segurança, religião e dinheiro', html: '<p>As cidades gregas misturavam <b>segurança</b>, <b>religião</b> e <b>dinheiro</b> nas decisões sobre obras. Uma ponte no caminho de uma procissão sagrada tinha também importância religiosa, não só prática.</p><p>E, como no debate de hoje, as decisões públicas ficavam nas mãos de quem aparecia e votava: <b>quem estava na Pnyx decidia</b>.</p>' + AVISO }
  ]
};
