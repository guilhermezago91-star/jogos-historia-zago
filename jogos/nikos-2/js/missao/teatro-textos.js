// Teatro de Dioniso (Nikos 1.0, index.html: cartão "peca" nas linhas 3541 a 3546 e cena "As Troianas" em watchPlay, linhas 3558 a 3582).
// Textos copiados do original por script, sem alteração (D-058). fala: quem fala em cada tela (null = a plateia ou o narrador); a mecânica fica em teatro-atividades.js.
export const TEATRO_TXT = { peca: {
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
