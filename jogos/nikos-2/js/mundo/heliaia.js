// Heliaia (tribunal do povo), segundo docs/referencia/"Helieia_ Tribunal Ateniense Reconstruído.png" (D-095).
// Lote da Planta C: 14 × 10 u, porta para o norte (praça). Muros de ~2,7 u com pórtico simples na entrada, pátio a céu aberto,
// alpendres de madeira a leste e oeste sobre os bancos, plataforma dos magistrados ao fundo, clepsidra e urnas.
// Coordenadas do prédio: lx para o OESTE, lz para o NORTE (a porta), como na montagem anterior (giro de 180°).
import { LOC, FP } from './planta.js';
import { addOBB, addCirc, addPisoOBB, groundY } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { COR, novaObra, telhas, cumeeira, colunaDorica } from './agora-obra.js';

export const PORTA = .98;                 // meia largura da porta
export const ALTURA = 2.75;               // altura dos muros
export const FILAS = [-3.4, -2.2, -1.0, .2, 1.4];   // bancos (z do mundo relativo ao centro do lote; negativo = perto da porta)

export function montarHeliaia(scene, AGORA) {
  const { x, z } = LOC.heliaia, f = FP.heliaia, y0 = groundY(x, z), hx = f.width / 2, hz = f.depth / 2, E = .45;
  const X = lx => x - lx, Z = lz => z - lz;                       // lx oeste, lz norte
  const O = novaObra(), OP = novaObra();                          // OP: o alto da entrada (não empurra a câmera; fica translúcido)
  const pecas = obra => ({
    cx: (k, a, b, ya, yb, c, d, cor) => obra.cx(k, Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0 + ya, y0 + yb, Math.min(Z(c), Z(d)), Math.max(Z(c), Z(d)), cor),
    box: (k, lx, y, lz, w, h, d, cor) => obra.box(k, X(lx), y0 + y, Z(lz), w, h, d, cor)
  });
  const { cx, box } = pecas(O), alto = pecas(OP);

  cx('terra', -hx + E, hx - E, -.2, .03, -hz + E, hz - E, COR.terra);

  // muros: soco de pedra, faixa vermelha, reboco, filetes pintados sob o beiral
  const muro = (a, b, c, d) => {
    cx('pedra', a, b, -.3, .5, c, d, COR.calcario);
    cx('reboco', a, b, .5, 1.12, c, d, COR.ocre);
    cx('reboco', a, b, 1.12, 2.4, c, d, COR.reboco);
    cx('liso', a, b, 2.4, 2.48, c, d, COR.ocre);
    cx('liso', a, b, 2.48, 2.57, c, d, COR.azul);
    cx('reboco', a, b, 2.57, ALTURA, c, d, COR.reboco);
  };
  muro(-hx, hx, -hz, -hz + E);
  for (const s of [-1, 1]) { muro(s * (hx - E), s * hx, -hz + E, hz - E); muro(s * PORTA, s * hx, hz - E, hz); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) box('pedra', s * (hx - .2), -.3, t * (hz - .2), .5, 3.05, .5, COR.calcario);   // pilastras nos cantos
  for (let i = 0; i < 16; i++) {                                   // juntas dos blocos do soco, por fora
    const lx = -hx + .46 + i * .87;
    if (Math.abs(lx) > PORTA + .5) box('pedra', lx, .02, hz + .012, .82, .44, .025, COR.marmore);
    box('pedra', lx, .02, -hz - .012, .82, .44, .025, COR.marmore);
  }
  // duas janelas com treliça e a placa ΗΛΙΑΙΑ na fachada
  for (const lx of [-4.55, 4.55]) {
    box('pedra', lx, 1.24, hz + .02, 1.04, .12, .12, COR.marmore); box('pedra', lx, 2.18, hz + .02, 1.04, .12, .12, COR.marmore);
    for (const s of [-1, 1]) box('pedra', lx + s * .46, 1.34, hz + .02, .12, .86, .1, COR.marmore);
    box('liso', lx, 1.36, hz + .005, .8, .82, .02, 0x35241a);
    for (let i = -1; i <= 1; i++) { box('madeira', lx + i * .2, 1.36, hz + .035, .05, .82, .03, COR.madeiraClara); box('madeira', lx, 1.73 + i * .2, hz + .03, .8, .05, .03, COR.madeiraClara); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) O.parte('madeira', new THREE.BoxGeometry(.05, .3, .03), COR.madeira, X(lx - .3 + i * .2), y0 + 1.77, Z(hz + .055), { rz: s * Math.PI / 4 });
  }

  // entrada: degraus, duas colunas com o pé vermelho, verga, frontão azul e duas folhas de porta abertas para dentro
  const zCol = hz + 1.15;
  cx('pedra', -1.85, 1.85, -.2, .06, hz - E, hz + 1.55, COR.calcario);
  cx('pedra', -1.6, 1.6, .06, .12, hz - E, hz + 1.3, COR.marmore);
  for (const s of [-1, 1]) {
    colunaDorica(O, X(s * 1.28), y0 + .12, Z(zCol), 2.62, .25, COR.marmore, { alt: .7, cor: COR.ocre });
    box('pedra', s * (PORTA + .11), .12, hz - .2, .22, 2.28, .55, COR.marmore);
    box('madeira', s * (PORTA - .04), .12, hz - .95, .09, 2.2, .92, COR.madeira);
    for (const y of [.45, 1.2, 1.95]) box('madeira', s * (PORTA - .1), y, hz - .95, .05, .09, .86, COR.madeiraClara);
  }
  alto.box('pedra', 0, 2.4, hz - .2, 2 * PORTA + .6, .2, .55, COR.marmore);
  alto.cx('reboco', -1.62, 1.62, 2.74, 2.98, zCol - .28, zCol + .28, COR.reboco);
  alto.cx('liso', -1.65, 1.65, 2.98, 3.06, zCol - .3, zCol + .32, COR.ocre);
  alto.cx('liso', -1.67, 1.67, 3.06, 3.14, zCol - .3, zCol + .34, COR.azul);
  for (const s of [-1, 1]) alto.cx('reboco', s * 1.3, s * 1.56, 2.74, 2.98, hz, zCol - .28, COR.reboco);
  const tri = new THREE.Shape(); tri.moveTo(-1.55, 0); tri.lineTo(1.55, 0); tri.lineTo(0, .72); tri.closePath();
  const timpano = new THREE.ExtrudeGeometry(tri, { depth: .1, bevelEnabled: false }); timpano.translate(0, 0, -.05);
  OP.parte('liso', timpano, 0x5a7896, X(0), y0 + 3.14, Z(zCol + .18));
  for (const s of [-1, 1]) OP.viga('pedra', [X(s * 1.72), y0 + 3.14, Z(zCol + .3)], [X(0), y0 + 3.96, Z(zCol + .3)], .14, COR.marmore);

  // alpendres leste e oeste: esteios, frechal e caibros
  const xPosto = hx - 2.75;
  for (const s of [-1, 1]) {
    for (const lz of [-hz + .75, -hz + 3.0, -.0, hz - 3.0, hz - .75]) {
      box('madeira', s * xPosto, 0, lz, .2, 2.42, .2, COR.madeira);
      box('pedra', s * xPosto, -.05, lz, .34, .14, .34, COR.calcario);
      O.viga('madeira', [X(s * xPosto), y0 + 2.0, Z(lz)], [X(s * (xPosto + .5)), y0 + 2.45, Z(lz)], .09, COR.madeira);
    }
    cx('madeira', s * xPosto - .12, s * xPosto + .12, 2.4, 2.56, -hz + .2, hz - .2, COR.madeiraClara);
    for (let i = 0; i < 12; i++) { const lz = -hz + .5 + i * .82; O.viga('madeira', [X(s * (hx - .3)), y0 + 3.02, Z(lz)], [X(s * (xPosto - .25)), y0 + 2.6, Z(lz)], .1, COR.madeiraEsc); }
  }

  // bancos dos jurados: cinco fileiras de cada lado, de frente para os magistrados (sul)
  for (const s of [-1, 1]) for (const dz of FILAS) {
    const lx = s * 4.2;
    box('madeira', lx, .4, -dz, 4.0, .09, .42, COR.madeiraClara);
    for (const t of [-1.8, -.6, .6, 1.8]) box('madeira', lx + t, 0, -dz, .12, .4, .32, COR.madeira);
  }
  // mesa das urnas no meio do pátio, com as duas urnas (bronze: culpado; madeira: inocente)
  const zMesa = -1.55;   // lz
  box('pedra', 0, 0, zMesa, 1.65, .09, .95, COR.calcario);
  box('madeira', 0, .09, zMesa, 1.35, .62, .66, COR.madeira);
  box('madeira', 0, .71, zMesa, 1.48, .09, .78, COR.madeiraClara);
  O.cil('liso', X(-.34), y0 + .8, Z(zMesa), .13, .18, .34, COR.bronze, 14);
  O.cil('liso', X(.34), y0 + .8, Z(zMesa), .13, .18, .34, COR.madeiraEsc, 14);

  // plataforma dos magistrados (0,4 u), mesa, três cadeiras e o pano
  cx('pedra', -2.6, 2.6, -.2, .4, -hz + E, -hz + 2.05, COR.calcario);
  for (let i = 0; i < 6; i++) box('pedra', -2.17 + i * .866, .03, -hz + 2.062, .83, .17, .025, COR.marmore);
  for (let i = 0; i < 5; i++) box('pedra', -1.73 + i * .866, .22, -hz + 2.062, .83, .16, .025, COR.marmore);
  cx('pedra', -2.65, 2.65, .38, .44, -hz + E, -hz + 2.1, COR.marmore);
  box('madeira', 0, 1.12, -hz + 1.62, 2.3, .09, .6, COR.madeiraClara);
  for (const t of [-1.05, 1.05]) box('madeira', t, .44, -hz + 1.62, .12, .68, .46, COR.madeira);
  box('liso', .62, 1.21, -hz + 1.62, .46, .02, .62, 0xf2ead9); box('liso', .62, .8, -hz + 1.94, .46, .42, .02, 0xf2ead9);
  for (const t of [-.72, 0, .72]) {
    box('madeira', t, .76, -hz + 1.08, .48, .07, .46, COR.madeira);
    for (const s of [-1, 1]) { box('madeira', t + s * .19, .44, -hz + .9, .06, 1.12, .06, COR.madeiraEsc); box('madeira', t + s * .19, .44, -hz + 1.26, .06, .34, .06, COR.madeiraEsc); }
    box('madeira', t, 1.36, -hz + .9, .46, .2, .05, COR.madeira);
  }
  // clepsidra (relógio de água) sobre pedestal, a leste; o pote de cima escorre no de baixo
  const xr = -3.6, zr = -hz + 1.0;
  box('pedra', xr, 0, zr, .85, .7, .85, COR.marmore);
  for (const [a, b] of [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]]) box('madeira', xr + a, .7, zr + b, .06, 1.15, .06, COR.madeira);
  box('madeira', xr, 1.55, zr, .76, .06, .76, COR.madeira);
  O.parte('liso', new THREE.SphereGeometry(.3, 14, 10), 0xd9b77c, X(xr), y0 + 1.9, Z(zr), { sy: 1.15 });
  O.parte('liso', new THREE.SphereGeometry(.2, 12, 8), 0xece4d2, X(xr), y0 + 2.24, Z(zr), { sy: .6 });
  O.parte('liso', new THREE.SphereGeometry(.26, 14, 10), COR.barro, X(xr), y0 + .96, Z(zr), { sy: 1.1 });
  O.cil('liso', X(xr), y0 + 1.18, Z(zr), .016, .016, .45, 0x9fd0ea, 6);
  // dois estrados baixos onde falam o acusador e o acusado (o jogo já os tinha; a prancha não mostra)
  for (const s of [-1, 1]) box('pedra', s * 2.9, 0, -hz + 2.55, .9, .16, .75, COR.calcarioEsc);
  // cestos ao lado da plataforma
  for (const [t, a] of [[3.1, .9], [3.55, .75]]) { O.cil('liso', X(t), y0, Z(-hz + a + .4), .22, .18, .36, 0x9d7a46, 12); O.cil('liso', X(t), y0 + .36, Z(-hz + a + .4), .235, .235, .04, 0x7d5d32, 12); }

  const malhas = O.fechar(scene, 'heliaia');
  inscricao(scene, X(2.75), y0 + 1.82, Z(hz + .04));

  // telhados: capeamento dos muros da frente e do fundo, alpendres dos lados e o frontão da entrada
  const OT = novaObra();
  const aguas = [];
  const xa = hx + .3, yc = y0 + 3.18, yb = y0 + 2.76;
  for (const lz of [hz - E / 2, -hz + E / 2]) for (const [a, b] of lz > 0 ? [[-xa, -1.7], [1.7, xa]] : [[-xa, xa]]) {
    for (const s of [-1, 1]) aguas.push([[X(a), yc, Z(lz)], [X(b), yc, Z(lz)], [X(a), yb, Z(lz + s * .55)], [X(b), yb, Z(lz + s * .55)]]);
    cumeeira(OT, [X(a), yc + .06, Z(lz)], [X(b), yc + .06, Z(lz)], .13);
  }
  for (const s of [-1, 1]) {
    const cume = s * (hx - E / 2), y1 = y0 + 3.34;
    aguas.push([[X(cume), y1, Z(-hz)], [X(cume), y1, Z(hz)], [X(s * xa), yb, Z(-hz)], [X(s * xa), yb, Z(hz)]]);
    aguas.push([[X(cume), y1, Z(-hz)], [X(cume), y1, Z(hz)], [X(s * (xPosto - .4)), y0 + 2.68, Z(-hz)], [X(s * (xPosto - .4)), y0 + 2.68, Z(hz)]]);
    cumeeira(OT, [X(cume), y1 + .06, Z(-hz)], [X(cume), y1 + .06, Z(hz)]);
  }
  const zf = zCol + .5, zt = hz - .5;
  for (const s of [-1, 1]) aguas.push([[X(0), y0 + 4.02, Z(zt)], [X(0), y0 + 4.02, Z(zf)], [X(s * 1.85), y0 + 3.14, Z(zt)], [X(s * 1.85), y0 + 3.14, Z(zf)]]);
  cumeeira(OT, [X(0), y0 + 4.08, Z(zt)], [X(0), y0 + 4.08, Z(zf)], .14);
  const cobertura = telhas(scene, 'heliaia', aguas);
  const fino = OT.fechar(scene, 'heliaia-cumeeira', { oclui: false }), entrada = OP.fechar(scene, 'heliaia-entrada', { oclui: false });
  AGORA.telhados.push({ id: 'heliaia', opacidade: .1, mesh: cobertura, materiais: [cobertura, ...fino, ...entrada].map(m => m.material), x0: x - hx - .3, x1: x + hx + .3, z0: z - hz - 2, z1: z + hz + .3, tetoY: y0 + 2.6 });

  // colisões (os bancos de cada lado são um bloco só: entre as fileiras não passa gente)
  const solid = (lx, lz, w, d, tag, alto) => addOBB(X(lx), Z(lz), w, d, 0, tag, alto ? [-1e9, y0 + alto] : undefined);
  solid(0, -hz + E / 2, hx, E / 2, 'heliaia-fundo');
  for (const s of [-1, 1]) {
    solid(s * (hx - E / 2), 0, E / 2, hz, 'heliaia-lado');
    solid(s * (PORTA + (hx - PORTA) / 2), hz - E / 2, (hx - PORTA) / 2, E / 2, 'heliaia-frente');
    addCirc(X(s * 1.28), Z(zCol), .27, 'heliaia-coluna');
    solid(s * (PORTA - .04), hz - .95, .06, .46, 'heliaia-porta');
    solid(s * 4.2, -(FILAS[0] + FILAS[4]) / 2, 2.0, (FILAS[4] - FILAS[0]) / 2 + .22, 'heliaia-bancos', .8);
    solid(s * 2.9, -hz + 2.55, .45, .38, 'heliaia-tribuna', 1);
  }
  solid(0, -hz + 1.25, 2.65, .82, 'heliaia-plataforma', 1.6);
  solid(xr, zr, .43, .43, 'heliaia-relogio');
  solid(0, zMesa, .76, .4, 'heliaia-urnas', 1.2);
  solid(3.35, -hz + 1.2, .48, .32, 'heliaia-cestos', .6);
  addPisoOBB(X(0), Z(hz + .55), 1.6, 1.0, 0, y0 + .12);

  jarros(scene, X, y0, Z, hz);
  return malhas;
}

function inscricao(scene, x, y, z) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, 256, 96); c.strokeStyle = '#8a7458'; c.lineWidth = 6; c.strokeRect(3, 3, 250, 90);
  c.fillStyle = '#4a3424'; c.font = 'bold 52px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ΗΛΙΑΙΑ', 128, 52);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.45, .55), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = Math.PI; m.name = 'heliaia-placa'; scene.add(m);
}

// ânforas ao lado da porta e potes perto da plataforma (mesmos modelos do Bouleutério)
function jarros(scene, X, y0, Z, hz) {
  const barro = new THREE.MeshLambertMaterial({ color: COR.barro, emissive: 0x3a1a08 });
  const itens = [['ancient_greek_jar', [[5.9, hz + .45, .95], [-2.55, hz + .42, .85], [4.55, -hz + .9, .85]]], ['greek_jar', [[5.1, -hz + .85, .55]]]];
  Promise.all(itens.map(([arquivo, pontos]) => carregarGLBLocal(`./modelos/jogo/objetos/${arquivo}.glb`).then(({ scene: src }) => {
    const caixa = new THREE.Box3().setFromObject(src), c = caixa.getCenter(new THREE.Vector3());
    for (const [lx, lz, alt] of pontos) {
      const g = new THREE.Group(), o = src.clone(true);
      o.traverse(m => { if (m.isMesh) m.material = barro; });
      o.position.set(-c.x, -caixa.min.y, -c.z); g.add(o);
      g.position.set(X(lx), y0, Z(lz)); g.scale.setScalar(alt / (caixa.max.y - caixa.min.y)); g.name = 'heliaia-vaso'; scene.add(g);
      addCirc(X(lx), Z(lz), .3, 'heliaia-anfora');
    }
  }))).catch(e => console.warn('Detalhes da Heliaia:', e.message));
}
