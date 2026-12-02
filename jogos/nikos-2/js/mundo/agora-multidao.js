// Ágora mais cheia (D-059): a praça da Planta C é maior que a do Nikos 1.0 e as mesmas pessoas ficaram espalhadas demais.
// Aqui entram pessoas PARADAS em polos de atividade (as que andam ficam em agora-passantes.js):
//   - rodas de conversa diante dos prédios públicos e no meio da praça (quem fala muda de tempos em tempos);
//   - cidadãos lendo os avisos no monumento dos Heróis Epônimos (leis propostas, processos, listas de convocação);
//   - jurados com o bastão esperando o sorteio diante da Heliaia;
//   - fregueses diante das barracas do mercado e vendedores sentados no chão com cestos (alho e cebola, coroas de flores, pão, galinhas).
// Pontos escolhidos fora dos cartões, das conversas, das estradas e das entradas dos prédios (verificado em tests/acropole-teatro.js).
// Mesmo sistema de pessoas da Ágora: criarNpc (colisor pequeno, somem a mais de 90 u), corpo animado cortado fora da tela (cortar).
import { groundY } from './colisao.js';
import { Batch } from './geometria.js';
import { colocarPeca } from '../motor/assets.js';
import { criarNpc } from '../personagens/npcs.js';
import { cortar, anfora } from '../missao/agora-conversas.js';
import { AGORA } from './agora.js';

const PERTO = 55;   // u: mais longe que isto a pessoa parada não é desenhada (como os passantes); de lá seria um ponto
const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e, 0xe9e1cf];
export const MULTIDAO = { rodas: [], pessoas: [] };
let semente = 4150415;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

function pessoa(scene, o, x, z, olhar, extra) {
  const f = criarNpc(scene, o, x, z, olhar); cortar(f); if (extra) extra(f);
  f.longe = PERTO;
  MULTIDAO.pessoas.push(f); AGORA.pessoas++; return f;
}
const cidadao = i => ({ tunic: TUN[i % TUN.length], himation: TUN[(i + 3) % TUN.length], beard: rnd() > .25, hair: rnd() > .7 ? 0x8a8478 : undefined });
const mulher = i => ({ dress: true, tunic: TUN[(i + 1) % TUN.length], veil: TUN[(i + 4) % TUN.length] });
const trabalhador = i => ({ tunic: [0x8a7a62, 0x76764f, 0x985c44][i % 3], short: true, beard: rnd() > .4 });
const madeira = new THREE.MeshLambertMaterial({ color: 0x8a6a45 });
function bastao(f) { const m = new THREE.Mesh(new THREE.BoxGeometry(.045, 1.5, .045), madeira); m.position.set(.3, .75, .12); f.g.add(m); f.tarefa = () => { f.arms[1].rotation.x = -.35; }; }
function cesto(f) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .22, 10), new THREE.MeshLambertMaterial({ color: 0xa8825a })); m.position.set(-.3, .82, .12); f.g.add(m); f.bodyItems.push(m); f.tarefa = () => { f.arms[0].rotation.x = -.35; }; }

// roda de conversa: n pessoas em volta de (cx, cz), viradas para o centro; tipos: 'c' cidadão, 'm' mulher, 't' trabalhador, 'j' jurado
function roda(scene, cx, cz, tipos, r = 1.15) {
  const R = { figs: [], fala: 0, t: 2 + rnd() * 3 }, a0 = rnd() * 6.28;
  [...tipos].forEach((tp, k) => {
    const a = a0 + k / tipos.length * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, i = MULTIDAO.pessoas.length;
    const o = tp === 'm' ? mulher(i) : tp === 't' ? trabalhador(i) : cidadao(i);
    R.figs.push(pessoa(scene, o, x, z, [cx, cz], tp === 'j' ? bastao : tp === 'b' ? cesto : null));
  });
  R.figs[0].gesture = 1.3; MULTIDAO.rodas.push(R); return R;
}

export function construirMultidao(scene) {
  // ---------- rodas de conversa nos polos (Planta C: prédios em agora.js; pontos livres de cartões, conversas e estradas) ----------
  roda(scene, -58.4, -40.6, 'cccc');     // diante do Pórtico de Zeus (a leste da estátua de Zeus Eleutério)
  roda(scene, -53.5, -28.5, 'ccc');      // conselheiros saindo do Bouleutério
  roda(scene, -48.6, 4.6, 'jjjj', 1.2);  // jurados com o bastão, esperando o sorteio diante da Heliaia
  roda(scene, -26, -61, 'ccc');          // à sombra do Pórtico Pintado
  roda(scene, -46, -40, 'cccc', 1.3);    // no meio da praça, a oeste da via Panatenaica
  roda(scene, -30.5, -18.5, 'cct');      // praça sul
  roda(scene, -14.5, -22, 'mbm');        // compradoras com cestos, perto do mercado
  roda(scene, -3, 4, 'ctt');             // perto da fonte e da Estoa Sul
  roda(scene, -38, -26, 'ccm');          // centro da praça, entre a via Panatenaica e o Bouleutério
  roda(scene, -22, -30, 'ctc');          // centro da praça, a caminho do mercado
  roda(scene, -22, -50, 'cccc', 1.25);   // diante dos Tiranicidas e do Pórtico Pintado
  // casal junto do altar dos Doze Deuses (lugar de asilo e marco das distâncias de Atenas)
  pessoa(scene, cidadao(1), -27.3, -52.2, [-32, -53], f => { f.raiseT = 1; });
  pessoa(scene, mulher(2), -27.1, -53.9, [-32, -53]);
  // lendo os avisos dos Heróis Epônimos (de frente para o monumento, a leste dele)
  for (const [x, z] of [[-49.4, -18.6], [-49.6, -9.6], [-48.8, -19.6]]) pessoa(scene, cidadao(Math.round(-z)), x, z, [-52, z]);

  // ---------- mercado: fregueses diante das barracas (entre os pontos dos cartões) ----------
  const B = new Batch();
  [[-6.6, -45, 'm'], [-6.6, -33, 'b'], [-6.5, -27, 'c'], [-7.3, -26.2, 'm'], [-6.6, -21, 't'], [-7.5, -21.9, 'k'], [-6.6, -15.2, 'b']].forEach(([x, z, tp], k) => {
    const o = tp === 'm' ? mulher(k) : tp === 't' ? trabalhador(k) : tp === 'k' ? { tunic: TUN[k % 7], short: true } : cidadao(k);
    pessoa(scene, o, x, z, [-1, z], f => { if (tp === 'b') cesto(f); if (tp === 'k') f.g.scale.setScalar(.72); if (k % 3 === 0) f.gesture = 2.1; });
  });
  // vendedores sentados no chão, num banquinho, com a mercadoria em cestos e esteiras (feira em volta das barracas)
  const CHAO = [
    [-11.2, -46.2, 'Coroas de flores e fitas', [0xe8c35a, 0x3f6b3a], true],
    [-11.8, -35.4, 'Alho e cebola', [0xe6dcc4, 0xb07a4a], false],
    [-12.2, -24.4, 'Lentilhas e grão-de-bico', [0x9a7a3a, 0xd2b47a], false],
    [-12, -17.4, 'Pão', [0xca9a58, 0xb7834a], true]
  ];
  CHAO.forEach(([x, z, , cores, mul], k) => {
    const y = groundY(x, z), fx = x + 1.1;   // a mercadoria fica a leste do vendedor, virada para o caminho do mercado
    B.box(fx, y, z, 1.5, .03, 1.1, 0, 0x9d8a62);   // esteira
    for (let j = 0; j < 3; j++) {
      B.parte(new THREE.CylinderGeometry(.24, .19, .24, 10), 0xa8825a, fx - .4 + j * .42, y + .12, z + (j % 2 ? .25 : -.2));
      B.parte(new THREE.SphereGeometry(.2, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), cores[j % 2], fx - .4 + j * .42, y + .23, z + (j % 2 ? .25 : -.2), { sy: .6 });
    }
    B.box(x, y, z, .45, .4, .42, 0, 0x8a6a45);   // banquinho
    const f = pessoa(scene, mul ? mulher(k + 5) : trabalhador(k), x, z, [x + 3, z]);
    f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.g.position.y = y + .4 - .72; f.gesture = 1 + k;
    pessoa(scene, k % 2 ? cidadao(k + 9) : mulher(k + 9), x + 2.6, z + .3, [x + 1, z], k % 2 ? null : cesto);   // freguês
  });
  for (const [x, z] of [[-10.4, -33.6], [-10, -36.8]]) colocarPeca('0ad/chicken.glb', null, scene, { x, y: groundY(x, z), z, s: .2, rot: x });   // galinhas à venda
  scene.add(B.mesh());

  // ---------- um carregador descansando com a ânfora, encostado na Estoa Sul ----------
  pessoa(scene, trabalhador(2), -12.5, 7.2, [-12.5, 0], anfora);
  return MULTIDAO;
}

// quem fala na roda muda de tempos em tempos (os outros escutam)
export function atualizarMultidao(dt) {
  for (const R of MULTIDAO.rodas) {
    R.t -= dt; if (R.t > 0) continue;
    R.figs[R.fala].gesture = 0; R.fala = (R.fala + 1 + Math.floor(rnd() * (R.figs.length - 1))) % R.figs.length;
    R.figs[R.fala].gesture = 1 + rnd(); R.t = 3 + rnd() * 4;
  }
}
