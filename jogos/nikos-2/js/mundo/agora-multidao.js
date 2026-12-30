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
  const f = criarNpc(scene, o, x, z, olhar); f.livre = true; cortar(f); if (extra) extra(f);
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
function roda(scene, cx, cz, tipos, r = 1.15, raso = 0) {   // raso: meia largura da roda achatada, para caber num pórtico estreito
  const R = { figs: [], fala: 0, t: 2 + rnd() * 3, raso: raso > 0 }, a0 = raso ? (rnd(), .3) : rnd() * 6.28;
  [...tipos].forEach((tp, k) => {
    const a = a0 + k / tipos.length * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * (raso || r), i = MULTIDAO.pessoas.length;
    const o = tp === 'm' ? mulher(i) : tp === 't' ? trabalhador(i) : cidadao(i);
    R.figs.push(pessoa(scene, o, x, z, [cx, cz], tp === 'j' ? bastao : tp === 'b' ? cesto : null));
  });
  R.figs[0].gesture = 1.3; MULTIDAO.rodas.push(R); return R;
}

export function construirMultidao(scene) {
  // ---------- rodas de conversa nos polos (Planta C: prédios em agora.js; pontos livres de cartões, conversas e estradas) ----------
  roda(scene, -58.4, -40.6, 'cccc');     // diante do Pórtico de Zeus (a leste da estátua de Zeus Eleutério)
  roda(scene, -16.5, 11, 'ccc', .95, .42);      // D-205: conversa dentro da Estoa Sul (antes: diante do Bouleutério)
  roda(scene, -48.6, 4.6, 'jjjj', 1.2);  // jurados com o bastão, esperando o sorteio diante da Heliaia
  roda(scene, -26, -61, 'ccc');          // à sombra do Pórtico Pintado
  // D-198: estas três rodas saíram do meio da praça para a sombra das estoas (as mesmas pessoas, nenhuma a mais)
  roda(scene, -69, -47, 'cccc', .95, .5);       // roda achatada: não fecha o salão; dentro do Pórtico de Zeus (antes: meio da praça)
  roda(scene, -17, -63.5, 'cct', .95, .42);     // entre as colunas do Pórtico Pintado (antes: praça sul)
  roda(scene, -14.5, -22, 'mbm');        // compradoras com cestos, perto do mercado
  roda(scene, -30.5, 11, 'ctt', .95, .42);      // D-205: também dentro da Estoa Sul, que estava vazia (antes: na praça, perto da fonte)
  // (D-060: as duas rodas do centro da praça foram para os setores novos, abaixo: o centro fica aberto, como a orchestra)
  roda(scene, -10, -63.5, 'cccc', .95, .42);    // entre as colunas do Pórtico Pintado (antes: diante dos Tiranicidas)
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
  setores(scene, B);
  scene.add(B.mesh());

  // ---------- um carregador descansando com a ânfora, encostado na Estoa Sul ----------
  pessoa(scene, trabalhador(2), -12.5, 7.2, [-12.5, 0], anfora);
  return MULTIDAO;
}

/* ---------- D-060: setores do mercado que faltavam e pessoas ligadas à expedição da Sicília ----------
   A posição das bancas é direção de arte (P), não planta arqueológica: comércio especializado existia, mas não há planta das bancas de 415 a.C.
   Pontos livres verificados no jogo: fora dos alcances de cartões e conversas, das vias da Planta C (≥ 1,5 u), das entradas e de outras pessoas. */
function sentar(f, y) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.g.position.y = y + .4 - .72; }
function naMao(f, geo, hex, braco = 1) {   // objeto preso à mão (rolo de papiro, frasco, navalha)
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: hex })); m.position.set(braco ? .3 : -.3, .8, .14); m.rotation.x = Math.PI / 2;
  f.g.add(m); f.bodyItems.push(m); f.tarefa = () => { f.arms[braco].rotation.x = -.6; };
}
const ROLO = new THREE.CylinderGeometry(.045, .045, .3, 8);
function setores(scene, B) {
  const esteira = (x, z, w = 1.5, d = 1.1, ry = 0) => { const y = groundY(x, z); B.box(x, y, z, w, .03, d, ry, 0x9d8a62); return y; };
  const banco = (x, z) => { const y = groundY(x, z); B.box(x, y, z, .45, .4, .42, 0, 0x8a6a45); return y; };

  // Livros (ta biblia): rolos de papiro numa esteira, perto da ponta leste do Pórtico Pintado; um freguês lê um rolo aberto
  { const x = 3, z = -57.5, y = esteira(x - 1.1, z);
    for (let j = 0; j < 6; j++) B.parte(ROLO, j % 3 ? 0xe8dcb8 : 0xd8c89a, x - 1.6 + (j % 3) * .45, y + .08 + (j > 2 ? .09 : 0), z - .25 + (j > 2 ? .2 : 0), { rz: Math.PI / 2 });
    B.parte(new THREE.CylinderGeometry(.24, .2, .3, 10), 0xa8825a, x - .3, y + .15, z + .4);   // cesto com mais rolos
    sentar(pessoa(scene, cidadao(21), x, z, [x - 3, z], f => { f.gesture = 1.7; }), banco(x, z));
    pessoa(scene, cidadao(22), x - 2.9, z + 1.4, [x - 1, z], f => naMao(f, ROLO, 0xe8dcb8)); }

  // Perfumes (ta myra): frascos altos (alabastros) e redondinhos (aríbalos) numa mesa baixa; perfumista e freguesa
  { const x = 9, z = -20.5, y = groundY(x, z);
    B.box(x, y, z + 1.1, 1.4, .55, .7, 0, 0x8a6a45);
    for (let j = 0; j < 5; j++) B.parte(new THREE.CylinderGeometry(.05, .07, .26, 8), [0xe9e1cf, 0xd9a85a, 0xb8c4c0][j % 3], x - .55 + j * .27, y + .68, z + .95);
    for (let j = 0; j < 4; j++) B.parte(new THREE.SphereGeometry(.08, 8, 6), [0xc8703f, 0x2a2420][j % 2], x - .4 + j * .27, y + .63, z + 1.3);
    pessoa(scene, mulher(23), x, z, [x, z + 2], f => { f.gesture = 2.4; });
    pessoa(scene, mulher(24), x - 1.5, z + 2.6, [x, z + 1], f => naMao(f, new THREE.CylinderGeometry(.04, .06, .2, 8), 0xe9e1cf)); }

  // Tecidos, couro e sandálias: peças dobradas e pares de sandálias numa esteira
  { const x = 3, z = -20.5, y = esteira(x, z + 1.2, 1.6, 1);
    [0x985c44, 0xe4dac4, 0x58627a, 0xb99a68].forEach((c, j) => B.box(x - .55 + (j % 2) * .6, y + .03 + (j > 1 ? .12 : 0), z + 1.05 + (j > 1 ? .1 : 0) + (j % 2) * .1, .5, .12, .4, 0, c));
    for (let j = 0; j < 3; j++) for (const s of [-1, 1]) B.box(x + .45 + j * .2 + s * .045, y + .03, z + 1.5, .07, .03, .24, 0, 0x6a4a2e);
    sentar(pessoa(scene, trabalhador(25), x, z, [x, z + 3]), banco(x, z));
    pessoa(scene, cidadao(26), x + 1.4, z + 2.6, [x, z + 1.2], f => { f.gesture = 1.1; }); }

  // Barbearia: o freguês sentado no banquinho, o barbeiro de pé ao lado e um homem esperando a vez (lugar de notícias e conversa)
  { const x = -45, z = -58.5, y = banco(x, z);   // entre o Pórtico de Zeus e o Pórtico Pintado, fora da via Panatenaica
    sentar(pessoa(scene, cidadao(27), x, z, [x + 3, z]), y);
    pessoa(scene, trabalhador(28), x + .1, z - .85, [x, z], f => naMao(f, new THREE.BoxGeometry(.03, .03, .16), 0xb8c4c0));
    pessoa(scene, cidadao(29), x - 2, z + 1.7, [x, z], f => { f.gesture = 2.8; }); }

  // Sapataria, junto do canto sudoeste da praça (perto da Tólos; ali os arqueólogos acharam a oficina de um sapateiro, talvez a de Simão)
  { const x = -75.5, z = 4.5, y = banco(x, z);
    B.box(x + .8, y, z, .7, .35, .5, 0, 0x8a6a45);   // bancada
    B.box(x + .8, y + .35, z, .4, .02, .3, 0, 0x6a4a2e);   // couro cortado
    for (let j = 0; j < 3; j++) for (const s of [-1, 1]) B.box(x - .2 + j * .22 + s * .045, y, z + .7, .07, .03, .24, 0, 0x6a4a2e);
    sentar(pessoa(scene, trabalhador(30), x, z, [x + 2, z], f => { f.gesture = 3.3; }), y);
    pessoa(scene, cidadao(31), x + 2.5, z + .8, [x, z]); }

  // Fiscal dos pesos e medidas (metronómos), com a balança, conferindo o que se vende nas barracas
  { const x = -9, z = -49, y = groundY(x, z);
    B.box(x + .9, y, z, .5, .6, .5, 0, 0x8a6a45);
    B.box(x + .9, y + .6, z, .04, .35, .04, 0, 0x8a6a3a); B.box(x + .9, y + .95, z, .6, .03, .03, 0, 0x8a6a3a);
    for (const s of [-1, 1]) B.parte(new THREE.CylinderGeometry(.11, .07, .04, 10), 0xa8743a, x + .9 + s * .28, y + .78, z);
    pessoa(scene, cidadao(32), x, z, [x + 3, z], f => { f.gesture = 1.9; }); }

  // Jovens desenhando o mapa da Sicília na areia (Plutarco, Nícias 12 e Alcibíades 17: fonte tardia; cena de ambientação)
  { const cx = -42, cz = -55.5, y = groundY(cx, cz);
    const ilha = new THREE.Shape([[-.55, -.3], [.6, -.35], [.05, .55]].map(([a, b]) => new THREE.Vector2(a, b)));
    B.parte(new THREE.ShapeGeometry(ilha), 0x8a7458, cx, y + .02, cz, { rx: -Math.PI / 2 });
    const R = roda(scene, cx, cz, 'cccc', 1.25);
    R.figs[0].tarefa = () => { R.figs[0].arms[1].rotation.x = -.9; }; }

  // Um adivinho (chresmólogo) lê profecias de um rolo para dois ouvintes: Tucídides (VIII, 1) conta que eles animaram a expedição
  { const x = -15, z = -52;
    pessoa(scene, { tunic: 0xe9e1cf, himation: 0x76764f, beard: true, hair: 0x8a8478 }, x, z, [x + 2, z], f => { naMao(f, ROLO, 0xe8dcb8); f.gesture = 2.2; });
    pessoa(scene, cidadao(33), x + 1.9, z - .9, [x, z]);
    pessoa(scene, trabalhador(34), x + 1.8, z + 1, [x, z]); }
}

// quem fala na roda muda de tempos em tempos (os outros escutam)
export function atualizarMultidao(dt) {
  for (const R of MULTIDAO.rodas) {
    if (R.raso) for (const f of R.figs) f.g.position.y = groundY(f.g.position.x, f.g.position.z);   // o piso do Pórtico Pintado é registrado depois das pessoas
    R.t -= dt; if (R.t > 0) continue;
    R.figs[R.fala].gesture = 0; R.fala = (R.fala + 1 + Math.floor(rnd() * (R.figs.length - 1))) % R.figs.length;
    R.figs[R.fala].gesture = 1 + rnd(); R.t = 3 + rnd() * 4;
  }
}
