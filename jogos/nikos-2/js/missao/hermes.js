// Missão de Hermes (Livro dos Deuses, capítulo 1): o contador de histórias junto das hermas, três recados
// no mercado, o pagamento e as compras. Textos do Nikos original (index.html, etapa 5 do STEPS).
// Lugares da Planta C: herms (norte da ágora) e market (barracas em mundo/mercado.js).
import { LOC } from '../mundo/planta.js';
import { MERCADO } from '../mundo/mercado.js';
import { criarNpc } from '../personagens/npcs.js';
import { gestoDeVezEmQuando } from '../personagens/gestos.js';
import { virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, proxima, perguntas } from '../ui/dialogo.js';
import { placar, avancar, prender, soltar } from './missao.js';
import { recompensa } from './deuses.js';

const VENDEDORES = {
  oleiro: { tunic: 0x9a6a4a, short: true, beard: true, hair: 0x3a2a1e },
  padeiro: { tunic: 0xe0d2b4, beard: true, hair: 0x5a4632 },
  peixe: { tunic: 0x6f7f8a, short: true, hair: 0x2e2018 },
  figos: { dress: true, tunic: 0xa86a4a, veil: 0x8a7a5a, hair: 0x2e2018 }
};

export function etapasHermes(scene) {
  const H = LOC.herms, CONT = [H.x + 2.8, H.z + 2.6], FALA_CONT = [H.x + 2.6, H.z + 5.4];
  const contador = criarNpc(scene, { tunic: 0x8c6c4e, himation: 0x4f5a6a, beard: true, hair: 0x9a948a }, ...CONT, FALA_CONT);
  const vend = {};
  for (const id in VENDEDORES) { const b = MERCADO[id]; vend[id] = criarNpc(scene, VENDEDORES[id], b.x, b.z, b.frente); }
  // a vendedora de figos pega algo da mesa de vez em quando (parada enquanto conversa com Nikos)
  const pegar = gestoDeVezEmQuando(vend.figos, 'PickUp_Table', { pausa: 4, ritmo: .7 });
  vend.figos.g.position.x -= .25;   // um passo para junto da mesa
  vend.figos.tarefa = t => pegar(t, !vend.figos.gesture);
  const conversa = npc => { prender(npc.x, npc.z); virarPara(npc.x, npc.z); npc.gesture = 1; };
  const fim = npc => () => { npc.gesture = 0; soltar(); avancar(); };
  const falarCom = (id, texto, f) => { const b = MERCADO[id]; return [{ id: 'mercado:' + id, x: b.frente[0], z: b.frente[1], r: 2.6, texto, f }]; };
  const noContador = (texto, f) => [{ id: 'contador', x: FALA_CONT[0], z: FALA_CONT[1], r: 2.6, texto, f }];

  // recado simples: Nikos fala, o vendedor responde, segue para o próximo
  const recado = (n, id, quem, desc, texto, botao) => ({
    m: 'hermes', titulo: 'Hermes · recado ' + n + ' de 3', desc: () => desc, alvo: () => MERCADO[id].frente,
    pontos: () => falarCom(id, 'Dar o recado', () => { conversa(vend[id]); dlg('Recado ' + n + ' de 3', quem, texto, [{ t: botao, main: true, f: fim(vend[id]) }]); })
  });

  // as compras: escolher o que o avô pediu, pagar e calcular o troco
  const compras = () => {
    const itens = [['Azeitonas', 1], ['Figos secos', 2], ['Queijo', 3], ['Cebolas', 1]], pedido = ['Azeitonas', 'Figos secos'], sel = new Set();
    const draw = msg => {
      const tot = [...sel].reduce((s, n) => s + itens.find(i => i[0] === n)[1], 0);
      dlg('Na barraca', 'A vendedora de figos', '<section><span class="mgp">O avô pediu: <b>azeitonas</b> e <b>figos secos</b>. Você tem <b>1 dracma = 6 óbolos</b>. Escolha o que levar e depois pague.</span><span class="mis-list">' +
        itens.map(i => '<span>' + (sel.has(i[0]) ? '✅ ' : '⬜ ') + i[0] + ' · ' + i[1] + ' óbolo' + (i[1] > 1 ? 's' : '') + '</span>').join('') +
        '</span><span class="mgp"><b>Total: ' + tot + ' óbolo' + (tot === 1 ? '' : 's') + '</b></span><span class="src mgp">' + (msg || 'Os preços são do jogo, só para fazer as contas.') + '</span></section>',
        [...itens.map((i, n) => ({ t: (n + 1) + '. ' + (sel.has(i[0]) ? 'Tirar ' : 'Pôr ') + i[0].toLowerCase(), ghost: true, f: () => { sel.has(i[0]) ? sel.delete(i[0]) : sel.add(i[0]); draw(); } })),
         { t: 'Pagar 🪙', main: true, f: () => {
           const ok = pedido.every(n => sel.has(n)) && sel.size === pedido.length;
           if (!ok) { draw(sel.size > pedido.length ? '<b>Ainda não.</b> Você pegou coisas que o avô não pediu. Confira a lista.' : '<b>Ainda não.</b> Falta alguma coisa da lista do avô.'); return; }
           perguntas('Na barraca', [
             { who: 'A vendedora pergunta', q: 'Você pagou com <b>6 óbolos</b> e gastou <b>3</b>. Quanto ela devolve de troco?', o: ['3 óbolos', '2 óbolos', '4 óbolos'], c: 0, h: 'Faça 6 menos 3.', e: 'Troco: <b>3 óbolos</b>. Os óbolos eram tão pequenos que muita gente guardava as moedinhas <b>na boca</b>!' },
             { who: 'Relembre', q: 'Na moeda de prata de Atenas há uma <b>coruja</b>. Ela lembra qual divindade?', o: ['Atena', 'Héstia', 'Hermes'], c: 0, h: 'É a mesma deusa do Partenon.', e: 'A coruja é a ave de <b>Atena</b>, a protetora da cidade.' }
           ], placar, proxima);
         } }]);
    };
    return draw;
  };

  return [
    // ---------- o contador de histórias junto das hermas ----------
    {
      m: 'hermes', titulo: 'Hermes · o mensageiro', desc: () => 'Volte à cidade e procure as hermas, no canto norte da ágora.', alvo: () => FALA_CONT,
      pontos: () => noContador('Ouvir o contador de histórias', () => { conversa(contador); sequencia([
        () => dlg('Junto das hermas', 'Um velho contador de histórias', '<p>Ao lado dos pilares com a cabeça de Hermes, um velho conta histórias para quem passa.</p><p>"Sabe quem é esse? É <b>Hermes</b>, filho de Zeus. Ele protege os <b>viajantes</b>, os <b>caminhos</b> e os <b>comerciantes</b>. Por isso as hermas ficam nas portas e nas ruas."</p><p class="src">Neste mesmo ano de 415 a.C., numa só noite, muitas hermas da cidade seriam quebradas por desconhecidos. Os atenienses ficariam assustados: era um desrespeito aos deuses bem quando a frota ia partir para a Sicília (conta o historiador Tucídides).</p>'),
        () => dlg('O contador de histórias', 'O bebê mais esperto do Olimpo', '<p>"No dia em que nasceu, Hermes saiu do berço e achou uma <b>tartaruga</b>. Com o casco dela, fez a primeira <b>lira</b>!"</p><p>"À noite, roubou cinquenta vacas do deus <b>Apolo</b> e as fez andar <b>de costas</b>, para as pegadas enganarem quem as procurasse."</p>'),
        () => dlg('O contador de histórias', 'Amigos pela música', '<p>"Apolo descobriu tudo e ficou furioso. Mas, quando ouviu a lira, quis o instrumento para ele. Hermes deu a lira, e os dois ficaram amigos."</p><p>"Zeus gostou da esperteza do filho e fez dele o <b>mensageiro dos deuses</b>."</p>'),
        () => dlg('O contador de histórias', 'Seja um mensageiro', '<p>"Você tem pernas boas. Que tal ser mensageiro como Hermes? Leve <b>três recados</b> no mercado: para o <b>oleiro</b>, para o <b>padeiro</b> e para o <b>vendedor de peixe</b>. Depois eu pago você."</p>', [{ t: 'Aceitar ▸', main: true, f: fim(contador) }])
      ]); })
    },
    recado(1, 'oleiro', 'O oleiro', 'Leve o recado ao oleiro, na barraca de vasos do mercado.',
      '<p>Nikos dá o recado: "Um navio de <b>Corinto</b> chega amanhã ao Pireu e quer <b>vinte ânforas</b>."</p><p>O oleiro sorri: "Ótimo! As ânforas levam o nosso <b>azeite</b> e o nosso <b>vinho</b> pelo mar para outras cidades."</p>', 'Próximo recado ▸'),
    recado(2, 'padeiro', 'O padeiro', 'Agora leve o recado ao padeiro.',
      '<p>"O trigo do <b>mar Negro</b> chegou ao Pireu."</p><p>O padeiro respira aliviado: "Que bom! A terra da Ática é seca e não dá trigo para todo mundo. Muito do nosso pão vem de <b>trigo comprado</b> de longe."</p>', 'Próximo recado ▸'),
    recado(3, 'peixe', 'O vendedor de peixe', 'Por fim, leve o recado ao vendedor de peixe.',
      '<p>"Guarde <b>peixe salgado</b> para a festa de amanhã."</p><p>O vendedor ri: "Salgado dura muitos dias! O peixe fresco tem de ser vendido logo, antes que estrague."</p>', 'Voltar ao contador ▸'),
    {
      m: 'hermes', titulo: 'Hermes · o pagamento', desc: () => 'Volte ao contador de histórias, junto das hermas.', alvo: () => FALA_CONT,
      pontos: () => noContador('Falar com o contador', () => { conversa(contador);
        dlg('Junto das hermas', 'O contador de histórias', '<p>"Três recados, e bem rápido! Hermes ficaria orgulhoso."</p><p>Ele põe uma moeda de prata na mão de Nikos: <b>1 dracma</b>. Uma dracma vale <b>6 óbolos</b>.</p><p>"Agora vá à barraca de <b>figos e azeitonas</b> e compre o que o seu avô pediu para o jantar."</p>', [{ t: 'Ir às compras ▸', main: true, f: fim(contador) }]);
      })
    },
    {
      m: 'hermes', titulo: 'Hermes · as compras', desc: () => 'Compre o jantar na barraca de figos e azeitonas.', alvo: () => MERCADO.figos.frente,
      pontos: () => falarCom('figos', 'Comprar o jantar', () => { conversa(vend.figos); sequencia([
        compras(),
        () => perguntas('Missão de Hermes', [
          { who: 'O que você descobriu?', q: 'Por que os comerciantes e viajantes honravam Hermes?', o: ['Porque ele protegia os caminhos, as viagens e o comércio', 'Porque ele era o deus do fogo', 'Porque ele mandava na assembleia'], c: 0, h: 'Pense em onde ficam as hermas: nas portas e nas ruas.', e: 'Hermes era o deus dos <b>caminhos</b> e das <b>trocas</b>.' },
          { who: 'O que você descobriu?', q: 'O que Hermes fez com o casco da tartaruga?', o: ['A primeira lira', 'Um escudo', 'Uma panela'], c: 0, h: 'Ele deu esse objeto a Apolo para fazer as pazes.', e: 'A <b>lira</b> virou o instrumento de Apolo, o deus da música.' }
        ], placar, () => { vend.figos.gesture = 0; recompensa('hermes'); })
      ]); })
    }
  ];
}
