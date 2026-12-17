// Falas dos vendedores das dez barracas (D-100). Textos novos, escritos para o Nikos 2.0, no mesmo formato das outras conversas:
// uma ideia por tela, frases curtas e, no fim, a comparação com hoje. Fontes dos fatos em docs/DECISOES.md (D-100).
export const FALAS_BARRACAS = {
  cereais: { who: 'Vendedor de cereais', pages: [
    '<p>"Cevada, trigo, lentilha e fava! Com a <b>cevada</b> se faz a <b>maza</b>, um bolinho simples que quase todo mundo come."</p>',
    '<p>"A terra da Ática é seca e pedregosa: dá cevada, mas pouco trigo. Muito trigo chega <b>de navio</b>, pelo porto do <b>Pireu</b>. Se os navios param, Atenas passa fome."</p>',
    '<p class="hoje">O Brasil também <b>compra trigo</b> de outros países. Quando ele fica caro lá fora, o pãozinho pode subir aqui.</p>'] },
  verduras: { who: 'Vendedora de verduras', pages: [
    '<p>"Repolho, cebola, alho e alho-poró! Colhi hoje cedo, fora das muralhas."</p>',
    '<p>"Sabe o <b>Aristófanes</b>, o das comédias? Vive caçoando do poeta <b>Eurípides</b>: diz que a mãe dele vendia verdura. Como se fosse vergonha! Sem nós, a cidade não janta."</p>',
    '<p class="hoje">É como a <b>feira livre</b>: a verdura chega cedo, e quem vende chama o freguês pela voz.</p>'] },
  queijos: { who: 'Vendedora de queijos', pages: [
    '<p>"Queijo fresco, de <b>cabra</b> e de <b>ovelha</b>! Vaca quase não se vê: cabra e ovelha se viram melhor nestes morros."</p>',
    '<p>"No último dia de cada mês, o pessoal de <b>Plateias</b> se encontra aqui, onde se vende queijo fresco. A cidade deles foi destruída na guerra, e hoje moram em Atenas. É o jeito de matar a saudade."</p>',
    '<p class="hoje">A Grécia ainda é famosa pelo queijo de ovelha e cabra, como o <b>feta</b>.</p>'] },
  carne: { who: 'Vendedor de carne', pages: [
    '<p>"Carne não é comida de todo dia, rapaz: é <b>cara</b>! Muita gente só come nas <b>festas dos deuses</b>, quando um animal é sacrificado e a carne é repartida."</p>',
    '<p>"Os deuses ficam com a fumaça dos ossos e da gordura. A gente fica com a carne. Dizem que foi <b>Prometeu</b> que arranjou essa divisão. Obrigado, Prometeu!"</p>',
    '<p class="hoje">Parece um grande <b>churrasco de festa</b>, em que a carne é dividida entre muita gente. Mas para os gregos era também um ato religioso.</p>'] },
  mel: { who: 'Vendedor de mel', pages: [
    '<p>"Mel do monte <b>Himeto</b>, famoso em toda a Grécia! Aqui ninguém conhece açúcar: para adoçar, é <b>mel</b>."</p>',
    '<p>"Vai no bolo, vai no remédio e vai de oferenda para os deuses. O mel daqui da Ática é caro: tampe bem o pote, que formiga também entende do assunto."</p>',
    '<p class="hoje">O <b>açúcar de cana</b>, tão comum no Brasil, não fazia parte da mesa grega. Quem queria doce contava com as abelhas e com as frutas secas.</p>'] },
  tecidos: { who: 'Vendedora de tecidos', pages: [
    '<p>"<b>Lã</b> e <b>linho</b>! Aqui o pano quase não se corta: a túnica é um retângulo, preso no ombro com um alfinete ou uma costura."</p>',
    '<p>"A maior parte das roupas é feita em casa: as <b>mulheres</b> da família fiam e tecem. O que sobra do nosso tear, eu trago para vender."</p>',
    '<p class="hoje">A roupa vem pronta da fábrica. Antes, cada pedaço de pano custava <b>muitos dias de trabalho</b>.</p>'] },
  calcados: { who: 'Sapateiro', pages: [
    '<p>"Sandália sob medida! Você sobe na mesa, pisa no couro, e eu corto <b>em volta do seu pé</b>."</p>',
    '<p>"Muita gente anda <b>descalça</b>. Sócrates, por exemplo! Mesmo assim, dizem que ele gosta de prosear na oficina do sapateiro <b>Simão</b>, aqui perto."</p>',
    '<p class="hoje">Você escolhe o número na loja. Antes, o calçado era feito <b>para o seu pé</b>.</p>'] },
  cestaria: { who: 'Vendedora de cestos', pages: [
    '<p>"Cesto para o pão, balaio para os figos, esteira para dormir! Tudo trançado <b>à mão</b>."</p>',
    '<p>"Cuidado com o seu troco! Túnica não tem bolso, e tem gente que guarda os óbolos <b>dentro da boca</b>. O Aristófanes até faz piada disso. Eu prefiro um cestinho."</p>',
    '<p class="hoje">O cesto era a <b>sacola retornável</b> da época. Agora temos bolso e carteira: nada de pôr moeda na boca!</p>'] },
  ferramentas: { who: 'Vendedor de ferramentas', pages: [
    '<p>"Enxada, foice, podão e martelo! Quem planta cevada ou cuida de videira precisa de <b>ferro bom</b>."</p>',
    '<p>"Os ferreiros trabalham ali em cima, perto do templo de <b>Hefesto</b>, o deus ferreiro. Ferramenta é cara: quebrou, <b>conserta</b>. Não se joga fora."</p>',
    '<p class="hoje">A ferramenta sai da <b>fábrica</b>, aos milhares. Antes, o ferreiro fazia uma de cada vez.</p>'] },
  perfumes: { who: 'Vendedora de perfumes', pages: [
    '<p>"Óleo de <b>rosa</b>, de <b>lírio</b>, de <b>manjerona</b>! A base é azeite: deixo as flores e as ervas nele até ele pegar o cheiro."</p>',
    '<p>"Óleo perfumado vai para o corpo, para a festa e também para os <b>mortos</b>: a família leva ao túmulo um vasinho branco, o <b>lécito</b>."</p>',
    '<p>"E aqui se conversa! Tem cidadão que passa a manhã na banca do perfumista só para saber das novidades."</p>',
    '<p class="hoje">Muitos perfumes são feitos com <b>álcool</b>. Os gregos usavam <b>óleo</b>.</p>'] }
};
