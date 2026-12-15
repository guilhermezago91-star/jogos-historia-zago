// Casa das arréforas (D-117), quadro 7 da prancha da Acrópole: casa quadrada com pórtico ao sul, sala do tear e pátio murado a oeste.
// Documentado: alicerces de um prédio quadrado com colunata de quatro colunas e pátio junto da muralha norte, e o serviço das meninas
// (Pausânias 1.27.3). Hipótese: a ligação entre os dois, as paredes, as cores, o telhado e os móveis.
// Planta reduzida, como o resto da Acrópole do jogo. Usa as mesmas ferramentas das casas públicas da Ágora (agora-obra.js).
import { Hg, LOC } from './planta.js';
import { addOBB, addCirc, addPiso, OCLUSORES } from './colisao.js';
import { novaObra, telhas, cumeeira, colunaDorica, salao, COR } from './agora-obra.js';
import { texPano } from './familia.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { CAM } from '../jogador/camera.js';
import { P } from '../estado.js';

const X0 = 36, X1 = 43, Z0 = 57.5, Z1 = 63.7;      // casa: 7 × 6,2 u
const ZP = 61.3, E = .28, ALT = 3.1, PISO = .1;     // parede da porta, espessura, altura das paredes, degrau
const XP = 32.6, ZA = 60.3;                        // pátio: canto noroeste
const VERMELHO = 0x93392e, REBOCO = 0xd6c6a8, MURO = 0xc9bca2, CHAO = 0x948059;
export const ARREFORAS = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2, porta: [(X0 + X1) / 2, ZP], pessoas: [], teto: [] };

export function construirCasaArreforas(scene) {
  const y = Hg(LOC.parthenon.x, LOC.parthenon.z), yp = y + PISO, topo = y + ALT, xc = ARREFORAS.x, O = novaObra(), C = novaObra(), T = 'casa-arreforas';
  const solido = (x0, x1, z0, z1) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, T);
  // pedra aparente: fiadas de 0,38 u em três tons de calcário, com a junta escura entre elas
  const TONS = [MURO, 0xbfb196, 0xd2c6ad];
  const fiadas = (x0, x1, ya, yb, z0, z1) => {
    O.cx('liso', x0 + .015, x1 - .015, ya, yb, z0 + .015, z1 - .015, 0x8d8068);
    const eixoX = x1 - x0 > z1 - z0, L = eixoX ? x1 - x0 : z1 - z0, a0 = eixoX ? x0 : z0;
    for (let k = Math.floor((ya - y) / .38); y + k * .38 < yb - .02; k++) {
      const h0 = Math.max(ya, y + k * .38 + .012), h1 = Math.min(yb, y + (k + 1) * .38 - .012); if (h1 - h0 < .03) continue;
      for (let u = k % 2 ? -.4 : 0, i = 0; u < L - .02; u += .8, i++) {
        const p = a0 + Math.max(0, u) + .01, q = a0 + Math.min(L, u + .8) - .01; if (q - p < .03) continue;
        const cor = TONS[Math.abs(k * 5 + i * 7 + Math.round(x0 + z0)) % 3];
        if (eixoX) O.cx('liso', p, q, h0, h1, z0, z1, cor); else O.cx('liso', x0, x1, h0, h1, p, q, cor);
      }
    }
  };
  // parede inteira: pedra aparente por fora, reboco com barra vermelha por dentro (dentro: 'x+', 'x-', 'z+' ou 'z-')
  const parede = (x0, x1, z0, z1, ya, yb, dentro) => {
    fiadas(x0, x1, ya, yb, z0, z1);
    const barra = yp + 1.05, f = .03;
    const pele = (a, b, cor) => {
      if (b <= a) return;
      if (dentro === 'x+') O.cx('liso', x1, x1 + f, a, b, z0, z1, cor);
      else if (dentro === 'x-') O.cx('liso', x0 - f, x0, a, b, z0, z1, cor);
      else if (dentro === 'z+') O.cx('liso', x0, x1, a, b, z1, z1 + f, cor);
      else O.cx('liso', x0, x1, a, b, z0 - f, z0, cor);
    };
    pele(Math.max(ya, yp), Math.min(yb, barra), VERMELHO); pele(Math.max(ya, barra), yb, REBOCO);
  };

  // ---------- piso e degrau do pórtico ----------
  O.cx('liso', X0 + E, X1 - E, y - .1, yp, Z0 + E, ZP, CHAO);
  O.cx('liso', X0, X1, y - .1, yp, ZP, Z1, 0xa5987d);
  for (let i = 1; i < 6; i++) O.box('liso', X0 + i * (X1 - X0) / 6, yp - .05, (ZP + Z1) / 2, .025, .053, Z1 - ZP, 0x7d715c);   // juntas das lajes
  addPiso(X0, X1, Z0, Z1, yp);

  // ---------- paredes ----------
  parede(X0, X1, Z0, Z0 + E, y, topo, 'z+');                                   // fundo, ao lado da muralha
  for (const [a, b] of [[Z0 + E, 58.3], [58.9, 59.9], [60.5, Z1]]) parede(X0, X0 + E, a, b, y, topo, 'x+');   // oeste, com duas janelas
  for (const a of [58.3, 59.9]) {
    parede(X0, X0 + E, a, a + .6, y, y + 1.3, 'x+'); parede(X0, X0 + E, a, a + .6, y + 2.25, topo, 'x+');
    for (const k of [0, .28, .56]) O.box('madeira', X0 + E / 2, y + 1.3, a + .02 + k, .07, .95, .05, COR.madeira);   // grade de madeira, sem vidro
    O.box('madeira', X0 + E / 2, y + 1.75, a + .3, .07, .05, .6, COR.madeira);
    O.box('pedra', X0 + E / 2, y + 1.24, a + .3, E + .14, .08, .74, COR.calcario);
  }
  parede(X1 - E, X1, Z0 + E, Z1, y, topo, 'x-');                               // leste
  solido(X0, X1, Z0, Z0 + E); solido(X0, X0 + E, Z0, Z1); solido(X1 - E, X1, Z0, Z1);
  const v = .8;                                                               // meia largura da porta
  for (const [a, b] of [[X0 + E, xc - v], [xc + v, X1 - E]]) {
    O.cx('liso', a, b, yp, yp + 1.05, ZP - E / 2, ZP + E / 2, VERMELHO); O.cx('liso', a, b, yp + 1.05, topo, ZP - E / 2, ZP + E / 2, REBOCO);
    solido(a, b, ZP - E / 2, ZP + E / 2);
  }
  O.cx('liso', xc - v, xc + v, y + 2.45, topo, ZP - E / 2, ZP + E / 2, REBOCO);
  for (const l of [-1, 1]) O.box('madeira', xc + l * (v - .04), yp, ZP, .1, 2.35, E + .08, COR.madeiraEsc);
  O.box('madeira', xc, y + 2.38, ZP, v * 2 + .1, .12, E + .08, COR.madeiraEsc);
  O.box('madeira', xc - v - .72, yp, ZP - E / 2 - .05, 1.3, 2.2, .06, COR.madeira);   // folha da porta, aberta e encostada na parede
  for (const h of [.35, 1.75]) O.box('madeira', xc - v - .72, yp + h, ZP - E / 2 - .1, 1.2, .12, .04, COR.madeiraEsc);
  for (const x of [X0 + E / 2, X1 - E / 2]) O.box('liso', x, y, Z1 + .015, E + .04, 1.1, .03, VERMELHO);   // barra vermelha nas pontas das paredes

  // ---------- pórtico: quatro colunas dóricas entre as pontas das paredes ----------
  const zc = Z1 - .24, hc = ALT - PISO - .34;
  for (const d of [-2.45, -1.05, 1.05, 2.45]) { colunaDorica(O, xc + d, yp, zc, hc, .17, COR.calcario); addCirc(xc + d, zc, .17, T + '-coluna'); }
  O.cx('liso', X0 + E, X1 - E, topo - .34, topo, zc - .2, zc + .2, 0xc9bca2); O.cx('liso', X0 + E, X1 - E, topo - .1, topo - .04, zc + .2, zc + .24, VERMELHO);

  // ---------- teto: vigas à vista, forro e telhado de quatro águas ----------
  for (let z = Z0 + .6; z < Z1; z += .72) C.box('madeira', xc, topo - .2, z, X1 - X0 - .3, .16, .13, COR.madeiraEsc);
  for (const x of [X0 + 1.9, X1 - 1.9]) C.box('madeira', x, topo - .36, (Z0 + ZP) / 2, .18, .17, ZP - Z0 - .2, COR.madeira);
  C.cx('madeira', X0 + .1, X1 - .1, topo - .04, topo, Z0 + .1, Z1 - .1, COR.madeira);
  const b = .42, bx0 = X0 - b, bx1 = X1 + b, bz0 = Z0 - .2, bz1 = Z1 + b, yb = topo + .06, yc = topo + 1.35, zm = (Z0 + Z1) / 2;
  const ra = [xc - .7, yc, zm], rb = [xc + .7, yc, zm], no = [bx0, yb, bz0], ne = [bx1, yb, bz0], so = [bx0, yb, bz1], se = [bx1, yb, bz1];
  C.cx('madeira', bx0 + .06, bx1 - .06, topo, topo + .07, bz0 + .05, bz1 - .06, COR.madeiraEsc);
  const teto = telhas(scene, T, [[ra, rb, so, se], [rb, ra, ne, no], [ra, ra, no, so], [rb, rb, se, ne]]);
  const forro = (...p) => C.parte('liso', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)), 0x9a4226, 0, -.05, 0);
  forro(ra, so, se); forro(ra, se, rb); forro(rb, ne, no); forro(rb, no, ra); forro(ra, no, so); forro(rb, se, ne);   // fundo de barro sob as telhas
  OCLUSORES.push(teto);
  for (const [a, c] of [[ra, rb], [ra, no], [ra, so], [rb, ne], [rb, se]]) cumeeira(C, [a[0], a[1] + .1, a[2]], [c[0], c[1] + .07, c[2]], .1);
  ARREFORAS.teto = [teto, ...C.fechar(scene, T + '-teto')];

  // ---------- sala: banco com vasos, mesa com o cesto fechado, cesto de lã ----------
  const banco = (x, z, w, d, h) => {
    O.box('madeira', x, yp + h - .07, z, w, .07, d, COR.madeiraClara);
    for (const a of [-1, 1]) for (const c of [-1, 1]) O.box('madeira', x + a * (w / 2 - .06), yp, z + c * (d / 2 - .06), .07, h - .06, .07, COR.madeira);
    addOBB(x, z, w / 2, d / 2, 0, T);
  };
  banco(X0 + E + .3, 59.4, .42, 1.5, .48);
  for (const [dz, r] of [[-.5, .15], [0, .18], [.48, .14]]) {
    O.parte('liso', new THREE.SphereGeometry(r, 12, 9), COR.barro, X0 + E + .3, yp + .48 + r * 1.05, 59.4 + dz, { sy: 1.15 });
    O.cil('liso', X0 + E + .3, yp + .48 + r * 2.05, 59.4 + dz, r * .62, r * .5, .09, 0x8a4a2c);
  }
  const cesto = (x, yy, z, r, h, cheio) => {
    for (let i = 0; i < 5; i++) O.cil('liso', x, yy + i * h / 5, z, r * (.84 + i * .04), r * (.81 + i * .04), h / 5, i % 2 ? 0xa87c48 : 0xbd9058, 16);
    if (cheio) for (let i = 0; i < 6; i++) O.parte('liso', new THREE.SphereGeometry(r * .36, 8, 6), 0xf1ead8, x + Math.cos(i * 1.05) * r * .48, yy + h, z + Math.sin(i * 1.05) * r * .48);
    else { O.cil('liso', x, yy + h, z, r * .9, r * 1.06, .05, 0x8f6538, 16); O.parte('liso', new THREE.SphereGeometry(.035, 8, 6), 0x8f6538, x, yy + h + .07, z); O.box('liso', x, yy + h * .42, z, r * 2, .035, .06, VERMELHO); O.box('liso', x, yy + h * .42, z, .06, .035, r * 2, VERMELHO); }
  };
  banco(37.6, Z0 + E + .34, 1.25, .46, .62);                                    // mesa do fundo: o cesto fechado que ninguém pode abrir
  cesto(37.4, yp + .62, Z0 + E + .34, .2, .26, false);
  cesto(39.15, yp, 58.35, .25, .28, true); addCirc(39.15, 58.35, .25, T);         // lã ao lado do tear

  // ---------- pátio murado a oeste: jogo de bola das meninas ----------
  const mx = .3, hm = 1.25;
  O.cx('terra', XP, X0, y - .05, y + .03, ZA, Z1, 0xbfa27a);
  for (const [a, c, d, f] of [[XP, X0, ZA, ZA + mx], [XP, XP + mx, ZA + mx, Z1], [XP + mx, 33.5, Z1 - mx, Z1], [35.15, X0, Z1 - mx, Z1]]) {
    fiadas(a, c, y, y + hm, d, f); O.cx('liso', a - .04, c + .04, y + hm, y + hm + .08, d - .04, f + .04, COR.calcario); solido(a, c, d, f);
  }

  // ---------- tear de pesos, como o da casa de Nikos: o peplo em açafrão, com a faixa escura ----------
  const tx = 40.9, tz = 58.4;
  for (const l of [-.85, .85]) { O.box('madeira', tx + l, yp, tz, .1, 2.2, .1, COR.madeira); O.box('madeira', tx + l, yp, tz + .22, .09, .07, .55, COR.madeira); }
  O.box('madeira', tx, yp + 2.12, tz, 1.95, .12, .12, COR.madeiraEsc); O.box('madeira', tx, yp + 1.1, tz + .05, 1.75, .05, .05, COR.madeiraClara); O.box('madeira', tx, yp + .42, tz, 1.7, .05, .05, COR.madeira);
  for (let i = 0; i < 24; i++) O.box('liso', tx - .72 + i * .0626, yp + .34, tz, .012, .9, .012, 0xe8dcc0);
  for (let i = 0; i < 12; i++) O.cil('liso', tx - .7 + i * .127, yp + .2 + (i % 2) * .05, tz, .05, .06, .13, 0x9a5a3a, 8);
  const pano = new THREE.Mesh(new THREE.BoxGeometry(1.5, .92, .03), new THREE.MeshLambertMaterial({ map: texPano('#cf9a3c', '#4d2a55'), emissive: 0x1c1206 }));
  pano.position.set(tx, yp + 1.66, tz); pano.name = 'peplo de Atena no tear'; scene.add(pano);
  addOBB(tx, tz, .9, .12, 0, T);
  O.fechar(scene, T);

  // ---------- pessoas ----------

  const por = (o, x, z, yy, rot, esc) => {
    const f = criarFigura(o); f.g.position.set(x, yy, z); f.g.rotation.y = rot; f.g.scale.setScalar(esc); scene.add(f.g);
    f.x = x; f.z = z; f.longe = 45; addCirc(x, z, .26, T + '-pessoa'); registrarNpc(f); ARREFORAS.pessoas.push(f); return f;
  };
  const BRANCO = 0xf1ebdc;
  const tecela = por({ dress: true, tunic: 0x6f7f99, veil: 0xd6c8a8 }, 40.2, 59.2, yp, Math.PI * .93, 1);
  tecela.tarefa = t => { tecela.arms[0].rotation.x = -1.3 + Math.sin(t * 2.4) * .35; tecela.arms[1].rotation.x = -1.35 + Math.cos(t * 2.4) * .35; };
  const aprendiz = por({ dress: true, tunic: BRANCO, hair: 0x3a2a1c }, 41.5, 59.15, yp, Math.PI * 1.06, .7);
  aprendiz.tarefa = t => { aprendiz.arms[0].rotation.x = -1.35 + Math.sin(t * 2.1 + 1) * .22; aprendiz.arms[1].rotation.x = -.3; };
  const menina = por({ dress: true, tunic: BRANCO, hair: 0x2e2018 }, 33.9, 61.7, y + .03, .5, .7);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 9), new THREE.MeshLambertMaterial({ color: 0xa8452f, emissive: 0x1c0a06 }));
  bola.name = 'bola das arréforas'; scene.add(bola);
  menina.tarefa = t => {     // joga a bola para o alto e apara
    const c = (t * .62) % 1, s = 4 * c * (1 - c), a = -1.35 - (c < .12 || c > .88 ? 0 : .35);
    menina.arms[0].rotation.x = menina.arms[1].rotation.x = a;
    bola.position.set(menina.x + Math.sin(.5) * .42, y + 1.05 + s * 1.1, menina.z + Math.cos(.5) * .42);
    bola.visible = true;
  };
  menina.tarefa(0);

  salao({ x0: X0 + E, x1: X1 - E, z0: Z0 + E, z1: ZP + .1, cam: { dist: 4.2, pitch: .9 }, aviso: 'CASA DAS ARRÉFORAS · onde moravam as meninas que serviam a Atena' });
  salao({ x0: xc - 1, x1: xc + 1, z0: ZP, z1: ZP + 1.2, cam: { dist: 4.2, pitch: .9 } });   // diante da porta a câmera já sobe, como na Estoa Sul
}

// Sala pequena: com Nikos dentro, o telhado e o forro somem para a câmera ver de cima (como nas casas do Cerâmico). Em 1ª pessoa, ficam.
export function atualizarCasaArreforas() {
  const dentro = !CAM.first && P.x > X0 && P.x < X1 && P.z > Z0 && P.z < ZP + .9;
  for (const m of ARREFORAS.teto) m.visible = !dentro;
}
