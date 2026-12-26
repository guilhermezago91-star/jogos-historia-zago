// Estoa Sul I, visitável (D-095). Não há prancha do professor para ela: a forma segue o que a escavação da Ágora indica para a
// Stoa Sul I (c. 430–420 a.C.): pórtico de duas naves com colunata dórica na frente, fileira interna de colunas e uma série de
// salas no fundo, várias com porta fora do centro (para caber leitos de refeição), soco de pedra e parede de adobe rebocado, e
// o escritório dos metrônomos (fiscais de pesos e medidas). Adaptação ao lote da Planta C (37 × 8 u): 8 salas em vez de ~16.
import { LOC, FP } from './planta.js';
import { addOBB, addCirc, addPisoOBB, groundY, OCLUSORES } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { paredesEstoaSul } from './estoa-paredes.js';
import { COR, novaObra, telhas, cumeeira, colunaDorica, salao } from './agora-obra.js';

const PISO = .45, VAO = 1.5, ADOBE = 0xe4c9a2;
export const SALAS = ['refeicao', 'refeicao', 'medidas', 'arquivo', 'refeicao', 'deposito', 'refeicao', 'refeicao'];

export function montarEstoaSul(scene, AGORA) {
  const { x, z } = LOC.south_stoa, f = FP.south_stoa, y0 = groundY(x, z), yp = y0 + PISO;
  const hx = f.width / 2, hz = f.depth / 2, x0 = x - hx, x1 = x + hx, zF = z - hz, zT = z + hz;
  const zCol = zF + .85, zInt = z - .7, zSala = z + .75, zFundo = zT - .15, E = .26;
  const O = novaObra(), OS = novaObra(), OF = novaObra();   // OS: divisórias das salas; OF: parede da frente, que fica transparente

  // embasamento em dois degraus na frente
  O.cx('pedra', x0, x1, y0 - .3, y0 + .15, zF, zF + .28, COR.calcario);
  O.cx('pedra', x0, x1, y0 - .3, y0 + .3, zF + .28, zF + .55, COR.calcario);
  O.cx('pedra', x0, x1, y0 - .3, yp, zF + .55, zT, COR.calcarioEsc);
  O.cx('terra', x0 + E, x1 - E, yp, yp + .012, zCol + .45, zT - .3, COR.terra);
  for (let i = 0; i < 32; i++) O.cx('pedra', x0 + .06 + i * (f.width - .12) / 32, x0 + .04 + (i + 1) * (f.width - .12) / 32, yp, yp + .02, zF + .56, zCol + .44, i % 2 ? COR.calcario : COR.marmore);

  // parede do fundo, paredes das pontas e antas
  const parede = (a, b, c, d, alto, obra = O) => {
    obra.cx('pedra', a, b, yp, yp + .9, c, d, COR.calcario);
    obra.cx('liso', a, b, yp + .9, yp + .98, c, d, COR.ocre);
    obra.cx('reboco', a, b, yp + .98, alto, c, d, COR.reboco);
  };
  const yPar = yp + 3.95;
  parede(x0, x1, zFundo - E, zFundo, yPar);
  for (const [a, b] of [[x0, x0 + E * 1.4], [x1 - E * 1.4, x1]]) parede(a, b, zCol - .3, zFundo - E, yPar);

  // colunata dórica da frente e colunas internas (mais altas, sustentam a cumeeira)
  const n = 16, passo = (f.width - 1.1) / n, frente = [], dentro = [];
  for (let i = 0; i <= n; i++) frente.push(x0 + .55 + i * passo);
  for (const cxp of frente) colunaDorica(O, cxp, yp, zCol, 3.5, .29, COR.calcario);
  for (let i = 1; i < 8; i++) dentro.push(x0 + i * f.width / 8);
  for (const cxp of dentro) {
    O.cil('pedra', cxp, yp, zInt, .3, .32, .14, COR.marmore, 16);
    O.cil('liso', cxp, yp + .14, zInt, .19, .24, 4.1, COR.marmore, 16);
    O.box('liso', cxp, yp + 4.24, zInt, .62, .16, .62, COR.marmore);
  }

  // entablamento da frente: arquitrave, faixa com tríglifos e cornija
  O.cx('pedra', x0, x1, yp + 3.5, yp + 3.8, zCol - .32, zCol + .28, COR.calcario);
  O.cx('liso', x0, x1, yp + 3.8, yp + 4.1, zCol - .3, zCol + .26, COR.marmore);
  for (let i = 0; i <= n * 2; i++) {
    const t = x0 + .55 + i * passo / 2;
    for (const d of [-.09, 0, .09]) O.box('liso', t + d, yp + 3.82, zCol - .315, .06, .26, .02, COR.azul);
  }
  O.cx('pedra', x0 - .05, x1 + .05, yp + 4.1, yp + 4.2, zCol - .45, zCol + .3, COR.marmore);

  // madeiramento: viga sobre as colunas internas, caibros das duas águas
  const yCume = yp + 5.35, yBeiral = yp + 4.18, zBf = zF + .05, zBt = zT + .2;
  O.cx('madeira', x0, x1, yp + 4.4, yp + 4.66, zInt - .16, zInt + .16, COR.madeiraEsc);
  O.cx('madeira', x0, x1, yCume - .3, yCume - .1, z - .12, z + .12, COR.madeiraEsc);
  for (let i = 0; i <= 40; i++) {
    const t = x0 + .25 + i * (f.width - .5) / 40;
    O.viga('madeira', [t, yBeiral - .06, zF + .3], [t, yCume - .12, z], .11, COR.madeira);
    O.viga('madeira', [t, yBeiral - .06, zT - .1], [t, yCume - .12, z], .11, COR.madeira);
  }
  for (const cxp of dentro) { O.cx('madeira', cxp - .11, cxp + .11, yp + 4.14, yp + 4.4, zCol + .2, zSala, COR.madeira); O.box('madeira', cxp, yp + 4.66, zInt, .18, yCume - yp - 5.05, .18, COR.madeiraClara); }

  // empenas das pontas
  const meia = (zT - zF) / 2;
  const tri = new THREE.Shape(); tri.moveTo(-meia + .25, 0); tri.lineTo(meia - .1, 0); tri.lineTo(meia - .1, .1); tri.lineTo(0, yCume - yp - 4.0); tri.lineTo(-meia + .25, .25); tri.closePath();
  const empena = new THREE.ExtrudeGeometry(tri, { depth: E, bevelEnabled: false }); empena.translate(0, 0, -E / 2).rotateY(-Math.PI / 2);
  for (const px of [x0 + E / 2 + .05, x1 - E / 2 - .05]) O.parte('reboco', empena, COR.reboco, px, yp + 3.95, z);

  // salas do fundo: parede da frente com porta fora do centro e divisórias
  const largura = (f.width - 2 * E) / SALAS.length, yDiv = yp + 3.05, salas = [];
  SALAS.forEach((tipo, i) => {
    const a = x0 + E + i * largura, b = a + largura, desvio = i % 2 ? .55 : -.55, porta = (a + b) / 2 + desvio;
    salas.push({ tipo, a, b, porta });
    parede(a, porta - VAO / 2, zSala, zSala + E, yDiv, OF);
    parede(porta + VAO / 2, b, zSala, zSala + E, yDiv, OF);
    for (const s of [-1, 1]) OF.box('madeira', porta + s * (VAO / 2 + .05), yp, zSala + E / 2, .11, 2.35, E + .08, COR.madeira);
    OF.box('madeira', porta, yp + 2.35, zSala + E / 2, VAO + .28, .16, E + .1, COR.madeiraClara);
    OF.cx('reboco', porta - VAO / 2, porta + VAO / 2, yp + 2.51, yDiv, zSala, zSala + E, COR.reboco);
    O.cx('pedra', porta - VAO / 2, porta + VAO / 2, yp, yp + .03, zSala - .04, zSala + E + .04, COR.marmore);
    if (i) parede(a - E / 2, a + E / 2, zSala + E, zFundo - E, yDiv, OS);
  });
  OF.cx('madeira', x0 + E, x1 - E, yDiv, yDiv + .14, zSala - .02, zSala + E + .02, COR.madeiraEsc);
  const moveis = mobiliar(O, salas, { yp, zi: zSala + E, zf: zFundo - E });

  const frenteSalas = OF.fechar(scene, 'estoa-sul-salas-frente');
  const salasMalhas = [...OS.fechar(scene, 'estoa-sul-salas'), ...frenteSalas];
  for (const m of salasMalhas) m.userData.residencial = true;   // dentro, a câmera passa por cima delas em vez de subir
  const malhas = [...O.fechar(scene, 'estoa-sul'), ...salasMalhas];
  const fundos = paredesEstoaSul(scene, malhas, { x0, x1, yp, zFr: zCol - .3, zf: zFundo, alto: yPar });   // pontas e fundo (D-167)
  OCLUSORES.push(...fundos.faces); malhas.push(...fundos.pecas);
  const ax = x0 - .35, bx = x1 + .35;
  const cobertura = telhas(scene, 'estoa-sul', [
    [[ax, yCume, z], [bx, yCume, z], [ax, yBeiral, zBf], [bx, yBeiral, zBf]],
    [[ax, yCume, z], [bx, yCume, z], [ax, yBeiral, zBt], [bx, yBeiral, zBt]]
  ]);
  const OT = novaObra(); cumeeira(OT, [ax, yCume + .08, z], [bx, yCume + .08, z]);
  const [capas] = OT.fechar(scene, 'estoa-sul-cumeeira', { oclui: false });
  AGORA.telhados.push({ id: 'south_stoa', mesh: cobertura, materiais: [cobertura.material, capas.material], x0, x1, z0: zF, z1: zT, tetoY: yp + 3.5 });

  // com Nikos numa sala, a parede da frente fica transparente para se ver o que há dentro
  AGORA.telhados.push({ id: 'south_stoa_salas', mesh: frenteSalas[0], materiais: frenteSalas.map(m => m.material), x0: x0 + E, x1: x1 - E, z0: zSala + E, z1: zFundo - E, tetoY: yp + 2, opacidade: .12 });

  // colisões e pisos
  addOBB(x, zFundo - E / 2, hx, E / 2 + .02, 0, 'estoa-sul-parede');
  for (const s of [-1, 1]) addOBB(x + s * (hx - E * .7), (zCol - .3 + zFundo) / 2, E * .7, (zFundo - zCol + .3) / 2, 0, 'estoa-sul-parede');
  for (const cxp of frente) addCirc(cxp, zCol, .29, 'estoa-sul-coluna');
  for (const cxp of dentro) addCirc(cxp, zInt, .26, 'estoa-sul-coluna-interna');
  salas.forEach((s, i) => {
    for (const [a, b] of [[s.a, s.porta - VAO / 2], [s.porta + VAO / 2, s.b]]) addOBB((a + b) / 2, zSala + E / 2, (b - a) / 2, E / 2, 0, 'estoa-sul-sala', [-1e9, yp + 3.1]);
    if (i) addOBB(s.a, (zSala + zFundo) / 2, E / 2, (zFundo - zSala) / 2, 0, 'estoa-sul-divisoria', [-1e9, yp + 3.1]);
  });
  for (const [mx, mz, w, d] of moveis) addOBB(mx, mz, w / 2, d / 2, 0, 'estoa-sul-movel', [-1e9, yp + 1.2]);
  addPisoOBB(x, zF + .14, hx, .15, 0, y0 + .15);
  addPisoOBB(x, zF + .42, hx, .15, 0, y0 + .3);
  addPisoOBB(x, (zF + .55 + zT) / 2, hx, (zT - zF - .55) / 2, 0, yp);

  salao({ x0: x0 + E, x1: x1 - E, z0: zCol + .2, z1: zSala, cam: { dist: 4.6, pitch: .34 }, aviso: 'STOA SUL · pórtico de salas: refeições dos magistrados e a fiscalização dos pesos e medidas' });
  for (const s of salas) salao({ x0: s.a, x1: s.b, z0: zSala + .05, z1: zFundo - E, cam: { dist: 4.2, pitch: .9 },
    aviso: s.tipo === 'medidas' ? 'Sala dos metrônomos: aqui se conferem os pesos e as medidas do mercado' : null });
  // diante de cada porta a câmera já começa a subir, para passar por cima da parede junto com Nikos
  for (const s of salas) salao({ x0: s.porta - 1.1, x1: s.porta + 1.1, z0: zSala - 1.25, z1: zSala + .06, cam: { dist: 4.2, pitch: .9 } });

  AGORA.estoaSul = { salas, zCol, zSala, yp };
  AGORA.entradas.south_stoa = { fora: [x, zF - 1.6], porta: [x0 + .55 + 8.5 * passo, zCol], dentro: [x0 + .55 + 8.5 * passo, z - .1] };
  AGORA.predios.south_stoa = { x, z, w: f.width, d: f.depth };
  vasos(scene, salas, { yp, zf: zFundo - E });
  return malhas;
}

// móveis de cada sala; devolve os retângulos que barram a passagem [x, z, largura, fundura]
function mobiliar(O, salas, { yp, zi, zf }) {
  const caixas = [], fundo = zf - .34;
  const leito = (cx, cz, w, d, cor) => {
    O.box('madeira', cx, yp + .2, cz, w, .12, d, COR.madeira);
    for (const s of [-1, 1]) for (const t of [-1, 1]) O.box('madeira', cx + s * (w / 2 - .06), yp, cz + t * (d / 2 - .06), .09, .42, .09, COR.madeiraEsc);
    O.box('liso', cx, yp + .32, cz, w - .08, .09, d - .08, cor);
    if (w > d) O.box('liso', cx - w / 2 + .2, yp + .41, cz, .3, .12, d - .14, 0xf2ead9);
    else O.box('liso', cx, yp + .41, cz - d / 2 + .2, w - .14, .12, .3, 0xf2ead9);
  };
  const mesa = (cx, cz, w, d, h) => {
    O.box('madeira', cx, yp + h, cz, w, .07, d, COR.madeiraClara);
    for (const s of [-1, 1]) for (const t of [-1, 1]) O.box('madeira', cx + s * (w / 2 - .08), yp, cz + t * (d / 2 - .08), .08, h, .08, COR.madeira);
  };
  salas.forEach((s, i) => {
    const m = (s.a + s.b) / 2, lado = s.porta > m ? -1 : 1;   // o móvel grande fica do lado oposto à porta
    if (s.tipo === 'refeicao') {
      leito(m, fundo, 2.3, .66, i % 2 ? 0x9e3f2f : 0x40577a);
      const lx = lado < 0 ? s.a + .5 : s.b - .5;
      leito(lx, zi + .95, .66, 1.45, i % 2 ? 0x40577a : 0x8a6a2f);
      mesa(m, fundo - .55, .8, .34, .34);
      O.cil('liso', m - .18, yp + .41, fundo - .55, .11, .07, .06, COR.barro, 10);
      O.cil('liso', m + .2, yp + .41, fundo - .55, .05, .06, .16, COR.barro, 8);
      caixas.push([m, fundo, 2.3, .66], [lx, zi + .95, .66, 1.45], [m, fundo - .55, .8, .34]);
    } else if (s.tipo === 'medidas') {
      mesa(m, fundo, 2.4, .6, .82);
      for (let k = 0; k < 6; k++) O.box('liso', m - .95 + k * .24, yp + .89, fundo - .1, .07 + k * .017, .05 + k * .014, .07 + k * .017, COR.bronze);
      O.cil('liso', m + .72, yp + .89, fundo, .02, .02, .5, COR.bronze, 6);
      O.box('liso', m + .72, yp + 1.36, fundo, .62, .03, .03, COR.bronze);
      for (const t of [-.28, .28]) { O.cil('liso', m + .72 + t, yp + 1.12, fundo, .007, .007, .24, COR.bronze, 4); O.cil('liso', m + .72 + t, yp + 1.09, fundo, .13, .09, .035, COR.bronze, 10); }
      for (let k = 0; k < 4; k++) O.cil('liso', s.a + .5, yp, zi + .45 + k * .42, .13 + k * .02, .1 + k * .02, .26 + k * .09, COR.barro, 12);
      O.box('liso', m - .2, yp + 2.0, zf - .012, 1.5, .62, .02, COR.branco);
      for (let k = 0; k < 4; k++) O.box('liso', m - .2, yp + 2.12 + k * .12, zf - .026, 1.2 - k % 2 * .3, .035, .006, 0x5a4332);
      caixas.push([m, fundo, 2.4, .6], [s.a + .5, zi + 1.08, .44, 1.7]);
    } else if (s.tipo === 'arquivo') {
      mesa(m - .3, fundo - .25, 1.4, .66, .68);
      for (let k = 0; k < 4; k++) O.parte('liso', new THREE.CylinderGeometry(.05, .05, .42, 8), 0xeadbb4, m - .7 + k * .22, yp + .8, fundo - .25, { rx: Math.PI / 2 });
      O.box('madeira', m - .3, yp, fundo - .9, .42, .42, .42, COR.madeira);
      for (const y of [1.0, 1.55, 2.1]) {
        O.box('madeira', s.b - .32, yp + y, (zi + zf) / 2, .36, .06, 1.6, COR.madeira);
        for (let k = 0; k < 7; k++) O.parte('liso', new THREE.CylinderGeometry(.055, .055, .3, 8), k % 3 ? 0xeadbb4 : 0xd8c497, s.b - .32, yp + y + .12, (zi + zf) / 2 - .66 + k * .22, { rz: Math.PI / 2 });
      }
      for (const t of [-.72, .72]) O.box('madeira', s.b - .32, yp, (zi + zf) / 2 + t, .34, 2.2, .08, COR.madeiraEsc);
      caixas.push([m - .3, fundo - .25, 1.4, .66], [s.b - .32, (zi + zf) / 2, .4, 1.62]);
    } else {
      for (let k = 0; k < 3; k++) {
        const cx = s.a + .65 + k * .62;
        O.box('madeira', cx, yp, fundo, .5, .42, .5, COR.madeira);
        O.box('liso', cx, yp + .42, fundo, .44, .2, .44, k % 2 ? 0xb99a68 : 0x9d7a46);
      }
      caixas.push([s.a + 1.27, fundo, 1.75, .56]);
    }
  });
  return caixas;
}

// ânforas no depósito (modelo já usado no jogo)
function vasos(scene, salas, { yp, zf }) {
  const barro = new THREE.MeshLambertMaterial({ color: COR.barro, emissive: 0x3a1a08 });
  carregarGLBLocal('./modelos/jogo/objetos/ancient_greek_jar.glb').then(({ scene: src }) => {
    const caixa = new THREE.Box3().setFromObject(src), c = caixa.getCenter(new THREE.Vector3());
    const s = salas.find(q => q.tipo === 'deposito');
    for (let k = 0; k < 4; k++) {
      const g = new THREE.Group(), o = src.clone(true), px = s.b - .5, pz = zf - .4 - k * .42;
      o.traverse(m => { if (m.isMesh) m.material = barro; });
      o.position.set(-c.x, -caixa.min.y, -c.z); g.add(o);
      g.position.set(px, yp, pz); g.scale.setScalar(.95 / (caixa.max.y - caixa.min.y)); g.name = 'estoa-sul-anfora'; scene.add(g);
      addCirc(px, pz, .24, 'estoa-sul-anfora');
    }
  }).catch(e => console.warn('Ânforas da Estoa Sul:', e.message));
}
