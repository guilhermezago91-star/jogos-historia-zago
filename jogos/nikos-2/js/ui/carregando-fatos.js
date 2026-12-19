// Curiosidades da tela de carregamento (pedido do professor, 19/12/2026, D-131).
// Script comum (não módulo), carregado logo depois da tela de carregamento no jogo.html: assim já mostra uma curiosidade
// sorteada antes de qualquer módulo baixar. A ordem é embaralhada a cada abertura; carregando.js pede a próxima.
// Tudo fiel à época (415 a.C.) ou sobre o passado grego; sem armas em destaque.
(function () {
  var FATOS = [
    // ---- Atenas em 415 a.C.
    { tag: 'Você sabia?', texto: 'Em 415 a.C., Atenas preparava uma enorme frota para navegar até a Sicília.' },
    { tag: 'Pergunta', texto: '<b>Quem podia votar na Assembleia?</b> Só os homens adultos nascidos em Atenas, os cidadãos. Mulheres, estrangeiros e escravizados ficavam de fora.' },
    { tag: 'Você sabia?', texto: 'A Assembleia se reunia na colina da Pnyx, e as decisões eram tomadas levantando a mão.' },
    { tag: 'Pergunta', texto: '<b>De onde vem a palavra “ostracismo”?</b> Do <i>óstrakon</i>, um caco de cerâmica em que se escrevia o nome de quem devia ser exilado por dez anos. O último ostracismo foi por volta de 417 a.C.' },
    { tag: 'Você sabia?', texto: 'O Partenon, no alto da Acrópole, tinha sido inaugurado mais de vinte anos antes, em 438 a.C.' },
    { tag: 'Pergunta', texto: '<b>Qual era a moeda de prata de Atenas?</b> As “corujas”: de um lado a deusa Atena, do outro a coruja, a ave dela.' },
    { tag: 'Pergunta', texto: '<b>Quantos óbolos valia um dracma?</b> Seis. E um jurado recebia três óbolos por dia de julgamento: pouco, mas ajudava os mais pobres a participar.' },
    { tag: 'Você sabia?', texto: 'Nos tribunais, o tempo de cada discurso era medido por um relógio de água, a clepsidra.' },
    { tag: 'No teatro', texto: 'Em 415 a.C. o Teatro de Dioniso apresentou “As Troianas”, de Eurípides.' },
    { tag: 'Você sabia?', texto: 'Os Longos Muros ligavam Atenas ao porto do Pireu, a mais de 6 km de distância.' },
    { tag: 'Pergunta', texto: '<b>Por que a cidade se chama Atenas?</b> Segundo o mito, Atena e Poseidon disputaram a cidade. Atena venceu ao oferecer a primeira oliveira.' },
    { tag: 'Você sabia?', texto: 'Na ágora havia de tudo: mercado, tribunais, os prédios do governo e muita conversa.' },
    { tag: 'Frase atribuída a Sócrates', texto: '“Só sei que nada sei.” Sócrates andava pela ágora puxando conversa e fazendo perguntas.' },
    { tag: 'Você sabia?', texto: 'Muitos cargos de Atenas eram sorteados, e não eleitos. Os atenienses achavam o sorteio mais democrático. O Conselho dos Quinhentos, a Bulé, que preparava as leis para a Assembleia, também era sorteado.' },
    { tag: 'Você sabia?', texto: 'Atenas tinha dez tribos, e cada uma levava o nome de um herói. As estátuas desses heróis ficavam na ágora, e os avisos públicos eram pendurados junto delas.' },
    { tag: 'Você sabia?', texto: 'No Pritaneu, a casa da cidade, ficava uma chama que não podia se apagar. Era o fogo comum de todos os atenienses.' },
    { tag: 'Você sabia?', texto: 'O bairro do Cerâmico, onde mora Nikos, tem esse nome por causa dos ceramistas que trabalhavam ali. Daí vem a palavra “cerâmica”.' },
    { tag: 'Você sabia?', texto: 'Em 416 a.C., Alcibíades mandou sete carros de corrida a Olímpia, mais do que um particular costumava mandar, e ficou com o primeiro, o segundo e o quarto lugar.' },
    { tag: 'Você sabia?', texto: 'A prata das minas do Láurio, no sul da Ática, fez as moedas “corujas” e ajudou a pagar os navios de Atenas. Quem cavava lá eram, em grande parte, pessoas escravizadas.' },
    { tag: 'Você sabia?', texto: 'O Pireu foi planejado, segundo Aristóteles, por Hipódamo de Mileto, com ruas retas, em forma de quadriculado.' },
    { tag: 'Você sabia?', texto: 'Nas Panatenaias, a grande festa de Atena, os vencedores dos concursos ganhavam ânforas decoradas cheias de azeite das oliveiras sagradas.' },
    { tag: 'No teatro', texto: 'Nas tragédias, os atores usavam máscaras, e todos os papéis, até os de mulher, eram feitos por homens.' },
    { tag: 'No teatro', texto: 'O comediógrafo Aristófanes fazia piada com políticos e filósofos da época. Em “As Nuvens”, de 423 a.C., ele zombou até de Sócrates.' },
    // ---- O mundo grego
    { tag: 'Pergunta', texto: '<b>O que quer dizer “democracia”?</b> Poder (<i>kratos</i>) do povo (<i>demos</i>). É uma palavra grega.' },
    { tag: 'Você sabia?', texto: 'O alfabeto grego vem do alfabeto dos fenícios. Os gregos acrescentaram letras para as vogais, e daí saiu o nosso alfabeto.' },
    { tag: 'Você sabia?', texto: 'Não existia um país chamado Grécia. Cada cidade, a pólis, tinha leis e moeda próprias. Os gregos se chamavam de helenos e a terra deles de Hélade.' },
    { tag: 'Você sabia?', texto: 'Os Jogos Olímpicos aconteciam de quatro em quatro anos, em Olímpia, em honra a Zeus. Durante a festa, as cidades gregas faziam uma trégua sagrada.' },
    { tag: 'Pergunta', texto: '<b>De onde vem a corrida da maratona?</b> De uma lenda: um mensageiro teria corrido de Maratona até Atenas, uns 40 km, para anunciar a vitória sobre os persas, em 490 a.C.' },
    { tag: 'Você sabia?', texto: 'Em 480 a.C., os persas incendiaram a Acrópole. O Partenon foi construído depois, no lugar de um templo que nunca tinha chegado a ficar pronto.' },
    { tag: 'Você sabia?', texto: 'Heródoto, chamado de “pai da História”, escreveu sobre as guerras entre gregos e persas. A palavra “história” vem do grego e quer dizer “investigação”.' },
    { tag: 'Você sabia?', texto: 'Tucídides, um ateniense, começou a escrever a história da guerra entre Atenas e Esparta quando ela estava começando.' },
    { tag: 'Você sabia?', texto: 'Em Esparta, os meninos eram educados pelo Estado a partir dos 7 anos. Em Atenas, as famílias é que pagavam os professores.' },
    { tag: 'Você sabia?', texto: 'Depois do jantar vinha o simpósio, palavra que quer dizer “beber junto”: os homens conversavam, recitavam poemas e bebiam vinho misturado com água.' },
    { tag: 'Em Delfos', texto: 'Antes de decisões importantes, muitos gregos consultavam o oráculo de Apolo, em Delfos. A sacerdotisa que falava em nome do deus se chamava Pítia.' },
    { tag: 'Você sabia?', texto: 'Os gregos acreditavam que os deuses principais moravam no alto do monte Olimpo, o mais alto da Grécia, com quase 3 mil metros.' },
    { tag: 'Você sabia?', texto: 'Nos santuários de Asclépio, deus da cura, os doentes dormiam esperando um sonho que mostrasse o remédio.' },
    { tag: 'Você sabia?', texto: 'O Partenon abrigava uma estátua de Atena de uns 12 metros, feita por Fídias, de ouro e marfim.' },
    { tag: 'Você sabia?', texto: 'Quase não há linhas retas no Partenon: o piso e as colunas têm leves curvas, que corrigem uma ilusão de ótica e fazem o templo parecer reto.' },
    { tag: 'Você sabia?', texto: 'Templos e estátuas gregas eram pintados com cores vivas. O mármore branco que vemos hoje é o que sobrou, depois que a tinta se perdeu.' },
    // ---- Dicas do jogo
    { tag: 'Dica', texto: 'Perdeu o caminho? O botão “Mostrar o caminho” leva Nikos para perto do destino.' },
    { tag: 'Dica', texto: 'O Livro dos Deuses guarda o que você descobre. Abra pelo botão no alto da tela.' },
    { tag: 'Dica', texto: 'Quer ouvir as falas? Ligue as vozes no botão com o alto-falante.' }
  ];

  // embaralha (Fisher-Yates): cada abertura mostra as curiosidades numa ordem diferente
  for (var i = FATOS.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), t = FATOS[i]; FATOS[i] = FATOS[j]; FATOS[j] = t;
  }

  var C = window.CARREGANDO_FATOS = { fatos: FATOS, indice: -1 };
  C.proximo = function () {
    var el = document.getElementById('carFato'); if (!el || !FATOS.length) return;
    C.indice = (C.indice + 1) % FATOS.length;
    var f = FATOS[C.indice];
    el.innerHTML = '<div class="car-tag"></div><p></p>';
    el.firstChild.textContent = f.tag;
    el.lastChild.innerHTML = f.texto;
    el.classList.remove('entra'); void el.offsetWidth; el.classList.add('entra');   // reinicia a animação de entrada
  };
  C.proximo();   // a primeira já aparece agora
})();
