// Teatro de Dioniso (Nikos 1.0, index.html: cartão "peca" nas linhas 3541 a 3546 e cena "As Troianas" em watchPlay, linhas 3558 a 3582).
// Textos copiados do original por script, sem alteração (D-058). fala: quem fala em cada tela (null = a plateia ou o narrador); a mecânica fica em teatro-atividades.js.
export const TEATRO_TXT = { templo_dioniso: {
  "t": "Teatro e religião",
  "sub": "Templo de Dioniso Eleutério",
  "txt": "<p>O teatro de Atenas é um lugar <b>sagrado</b>. Ele fica dentro do santuário de <b>Dioniso</b>, o deus do vinho e do teatro. Este é o templo do deus: lá dentro está a <b>estátua de madeira</b> de Dioniso.</p><p>Na festa das <b>Grandes Dionísias</b>, os atenienses levam a estátua em procissão e a trazem de volta com tochas, para o deus \"assistir\" às peças. No meio da orquestra fica o <b>altar</b> de Dioniso. Assistir a uma tragédia também é uma forma de <b>honrar o deus</b>.</p><p class=\"src\">Fontes: Pausânias 1.20.3 (o templo e a estátua) e inscrições sobre a festa. Em 415 a.C. só existia este templo antigo; o templo maior, ao lado, foi construído no século IV a.C. A forma do templo no jogo é uma reconstrução simples.</p><p class=\"hoje\">Seria como uma <b>festa religiosa</b> com teatro, música e procissão, que reúne a cidade inteira.</p>"
}, odeao: {
  "t": "Odeão de Péricles",
  "sub": "A sala da música",
  "txt": "<p>Este prédio de telhado em <b>pirâmide</b> é o <b>Odeão</b>, mandado construir por <b>Péricles</b> uns 30 anos atrás. Aqui há <b>concursos de música</b>: cantores e tocadores de aulo e de cítara disputam prêmios.</p><p>Poucos dias antes das Grandes Dionísias, os poetas sobem aqui com os atores e o coro para <b>apresentar as peças</b> que vão concorrer. Isso se chama <b>proágon</b>, \"antes do concurso\".</p><p>Lá dentro há tantas colunas que parece uma floresta. Os atenienses diziam que o telhado imitava a <b>tenda do rei persa Xerxes</b>, derrotado pelos gregos.</p><p class=\"src\">Fontes: Plutarco, <i>Péricles</i> 13 (fonte tardia); Pausânias 1.20.4. O Odeão real era muito maior, mais ou menos do tamanho do teatro; no jogo ele aparece menor e só por fora.</p><p class=\"hoje\">Seria uma <b>sala de concertos</b>, como uma casa de shows coberta.</p>"
}, vendedores_teatro: {
  "t": "Vendedores do teatro",
  "sub": "Comer durante a peça",
  "txt": "<p>Nos dias de festa, as peças começam de manhã cedo e vão até a tarde. Por isso o público leva comida, e os vendedores ficam por perto com <b>figos secos</b>, <b>nozes</b> e <b>vinho</b>.</p><p>Um escritor antigo conta que os atenienses iam ao teatro <b>comendo e bebendo</b>. O filósofo <b>Aristóteles</b> repara numa coisa engraçada: quando os atores são ruins, o público <b>come mais doces</b>!</p><p class=\"src\">Fontes: Filócoro, citado por Ateneu (11.464f); Aristóteles, <i>Ética a Nicômaco</i> 1175b. Os vendedores e o que vendem são uma reconstrução do jogo.</p><p class=\"hoje\">É como a <b>pipoca</b> e o refrigerante no cinema.</p>"
}, peca: {
  "t": "Uma peça em cartaz agora",
  "sub": "Teatro de Dioniso · As Troianas",
  "txt": "<p>O teatro está lotado. No círculo de terra batida, a <b>orquestra</b>, o <b>coro</b> dança em roda ao som do <b>aulo</b>, a flauta dupla. Na frente do prédio de cena, três <b>atores mascarados</b> representam a rainha Hécuba, o arauto Taltíbio e Andrômaca.</p><p>A peça é <b>As Troianas</b>, de <b>Eurípides</b>, apresentada pela primeira vez justamente em <b>415 a.C.</b></p>"
} };
export const PECA = {
  passos: [
  {
    "fala": null,
    "nome": null,
    "papel": "Teatro de Dioniso · Grandes Dionísias",
    "titulo": "A peça vai começar",
    "html": "<p>Nikos se senta no meio da multidão. É o festival do deus <b>Dioniso</b>, e hoje se apresenta <b>As Troianas</b>, de <b>Eurípides</b>.</p><p>A guerra de Troia acabou. Os gregos venceram, e Troia está em chamas: veja a pintura no fundo do palco. As mulheres troianas esperam os navios que vão levá-las como escravas.</p>"
  },
  {
    "fala": "hecuba",
    "nome": "Hécuba",
    "papel": "Fala Hécuba, a rainha de Troia",
    "titulo": "Hécuba",
    "html": "<p>\"Levanta a cabeça, velha rainha... Troia não existe mais. Eu era rainha, mãe de muitos filhos. Hoje sou só uma prisioneira esperando o navio dos vencedores.\"</p><p class=\"src\">Quem fala é um ator <b>homem</b>, com máscara de mulher idosa. Ela está ajoelhada no chão, de luto.</p>"
  },
  {
    "fala": null,
    "nome": null,
    "papel": "Canta o coro",
    "titulo": "As mulheres troianas",
    "html": "<p>\"Para onde os navios vão nos levar? Vamos ser escravas em casas estrangeiras, buscando água na fonte e moendo trigo para quem destruiu nossa cidade.\"</p><p class=\"src\">O <b>coro</b> canta e dança em roda na orquestra. Quando ele muda de sentido, começa uma nova parte da canção.</p>"
  },
  {
    "fala": "taltibio",
    "nome": "Taltíbio",
    "papel": "Chega o arauto dos gregos",
    "titulo": "Taltíbio",
    "html": "<p>\"Mulheres de Troia, trago a decisão dos chefes gregos. Cada uma de vocês foi <b>sorteada</b> para um senhor. Andrômaca vai para o filho de Aquiles. E você, Hécuba, vai servir a Odisseu.\"</p>"
  },
  {
    "fala": "taltibio",
    "nome": "Taltíbio",
    "papel": "A pior notícia",
    "titulo": "Taltíbio",
    "html": "<p>\"E o menino Astíanax, o filho de Heitor... Os chefes têm medo de que ele cresça e queira vingança. Eles decidiram que o menino não pode viver.\"</p>"
  },
  {
    "fala": "andromaca",
    "nome": "Andrômaca",
    "papel": "Responde a mãe do menino",
    "titulo": "Andrômaca",
    "html": "<p>\"Gregos, que inventaram tantas crueldades! Por que matar uma criança que não fez mal a ninguém?\"</p>"
  },
  {
    "fala": null,
    "nome": null,
    "papel": "A plateia em silêncio",
    "titulo": "Ninguém aplaude",
    "html": "<p>Muitos na plateia se lembram da ilha de <b>Melos</b>. No ano passado, Atenas conquistou Melos, matou os homens e escravizou as mulheres e as crianças. Vários destes espectadores votaram a favor disso na assembleia.</p><p>A tragédia não dá a resposta. Ela faz a cidade <b>olhar para o que ela mesma fez</b>.</p>"
  },
  {
    "fala": null,
    "nome": null,
    "papel": "Como era o teatro",
    "titulo": "Uma competição para a cidade inteira",
    "html": "<p>Só havia <b>três atores</b>, todos homens, que trocavam de máscara para fazer vários papéis. O <b>coro</b> de uma tragédia tinha 15 membros. A música vinha do <b>aulo</b>.</p><p>Três poetas competiam, cada um com quatro peças. Neste ano, Eurípides ficou em <b>segundo lugar</b>: quem venceu foi um poeta chamado Xênocles, de quem quase nada sobrou.</p><p class=\"hoje\">As Troianas ainda é encenada em teatros do mundo todo, quase 2.500 anos depois.</p>"
  }
],
  pergunta: {
  "q": "Quem fazia o papel das mulheres troianas nessa peça?",
  "o": [
    "Atrizes mulheres",
    "Homens com máscaras",
    "Meninas do coro da escola"
  ],
  "c": 1,
  "e": "No teatro de Atenas, todos os atores e os membros do coro eram homens. As máscaras mostravam se o personagem era homem ou mulher, jovem ou velho."
}
};
