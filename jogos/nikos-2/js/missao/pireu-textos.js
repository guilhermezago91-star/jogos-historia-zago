// Personagens compostos, sem atribuir falas inventadas a pessoas históricas.
const fala = (who,a,b,nota) => ({ who, pages: [
  '<p>“'+a+'”</p>', '<p>“'+b+'”</p>', '<p class="src">'+nota+'</p>'
] });
export const FALAS_PORTO = {
  trigo: fala('Dámon, mercador de cereais',
    'Olhe o casco largo do meu navio. Preciso de espaço para a carga. Hoje trouxe <b>trigo</b>.',
    'Se os inimigos cercarem Atenas por terra, por onde vai passar o pão de amanhã? Siga a estrada entre os muros e você descobre.',
    'Atenas importava cereais. A carga de Dámon é imaginada. A maior parte dos documentos sobre esse comércio é do século IV a.C., depois de Nikos.'),
  oleo: fala('Mírrine, vendedora de azeite',
    'Pegue a ânfora pelas duas alças! Um tropeço e lá se vai o azeite que minha família ia vender.',
    'O navio pode trazer trigo e voltar com nosso <b>azeite</b>. Se encontrasse só o vaso vazio, como saberia o que viajou nele?',
    'As ânforas transportavam produtos diferentes. A forma, as inscrições e os resíduos ajudam a investigar o conteúdo. Esta venda é uma cena imaginada.'),
  carga: fala('Manes, carregador escravizado',
    'Eu descarrego os vasos. O homem que trabalha ao meu lado recebe pelo dia e amanhã pode procurar outro serviço.',
    'Eu não posso escolher ir embora. Sou <b>escravizado</b>. Olhando só para a carga que nós dois levamos, você perceberia a diferença?',
    'Na Atenas antiga, pessoas livres e escravizadas podiam exercer o mesmo ofício. Manes é um personagem fictício.'),
  remo: fala('Fílon, remador de trirreme',
    'Veja as travessas na rampa. Para tirar o casco da água, precisamos puxar todos juntos. Depois, o teto protege a madeira.',
    'O mercante leva carga. Na <b>trirreme</b>, precisamos de lugar para os remadores e de velocidade para combater.',
    'Há vestígios de abrigos em Zea. Cântaros e Zea eram baías distintas. O jogo encurtou a estrada e aproximou as duas.'),
  mar: fala('Glauco, marinheiro',
    'Antes de zarpar, derramo um pouco de vinho em honra a <b>Poseidon</b>. Chamamos essa oferta de libação.',
    'Ouviu o barulho do porto? Imagine toda essa gente em silêncio enquanto os navios se preparam para partir.',
    'Tucídides relata preces e libações na partida para a Sicília em 415 a.C. O altar de Poseidon neste ponto é uma hipótese do jogo.'),
  artemis: fala('Cléo, moradora do Pireu',
    'Minha mãe me levou a Muníquia para honrar <b>Ártemis</b>. O caminho acompanhava o mar.',
    'Você vê os pequenos vasos? Um vaso serve para vender azeite, mas também pode ser uma oferta. Onde você encontrou este?',
    'Arqueólogos encontraram o santuário de Ártemis em Muníquia e pequenos vasos ligados ao culto. Este altar perto da praça é uma adaptação.'),
  meteco: fala('Hégias, comerciante de Corinto',
    'Moro no Pireu há anos. Conheço os preços e os fregueses. Aqui sou um <b>meteco</b>, um estrangeiro residente.',
    'Posso negociar aqui, mas não votar na Assembleia de Atenas. Quem decide sobre uma guerra que pode fechar meu caminho pelo mar?',
    'Os metecos eram livres e não tinham os direitos políticos dos cidadãos atenienses. Hégias e sua banca são fictícios.')
};
