// Santuário de Asclépio, encosta sul da Acrópole, a oeste do Teatro de Dioniso. Ver D-120.
// Em 415 a.C. o santuário tinha uns cinco anos e estava em obras. Base: IG II³ 4, 665 (Monumento de Telêmaco): fundação em 420/19,
// muro do recinto a partir do portão de madeira em 415/4, portões em 414/3, plantio em 413/2 (trechos restaurados pelos editores).
// Comprovado: lugar, culto, altar. Provável: muro e portão de madeira, templo pequeno (talvez de madeira), nascente junto à rocha.
// Hipótese: todas as medidas, o portão ao sul, a forma do templo, do altar e da bica, o abrigo de dormir, os ex-votos de partes do corpo
// já em 415 (os datados são do século IV) e o escultor começando a estela (a pedra pronta é de c. 400 a.C.).
// Fora, por serem posteriores ou discutidos: estoa dórica de dois andares (c. 300/299), poço sagrado, propileu romano, árvores plantadas.
import { addOBB, addCirc, addPoly, OCLUSORES } from './colisao.js';
import { novaObra, cobrirAguas, COR } from './agora-obra.js';
import { andaime } from './erecteion.js';
import { criarFogo } from './fogo.js';
import { colocarNovo } from '../motor/novos-modelos.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { hash2 } from '../util.js';
import { P } from '../estado.js';
import { CAM } from '../jogador/camera.js';

const X0 = 45, X1 = 66, Z0 = 118.4, Z1 = 133, T = 'asclepio', VERMELHO = 0x93392e, REBOCO = 0xd9c8a6;
const PEDRA = [0xc9bca2, 0xbfb196, 0xd2c6ad, 0xb8a98c], BARRO = [0xb5653c, 0xc07a4c, 0xa85a36];
export const PORTAO = { x0: 47.6, x1: 50.4, z: Z1 };
export const ASCLEPIO = { ok: false, pessoas: {}, altar: [58.7, 126.2], cartao: [56.5, 128.2], fogo: null, tetoAbrigo: [] };

export function construirAsclepio(scene) {
  const O = novaObra(), C = novaObra(), A = novaObra();
  chao(scene); muro(O); portao(O); templo(scene, O, C); altar(scene, O); fonte(scene, O); abrigo(O, A); oferendas(scene, O); obra(O); estela(O);
  for (const m of O.fechar(scene, 'Santuário de Asclépio', { oclui: false })) if (!/madeira/.test(m.name)) OCLUSORES.push(m);
  C.fechar(scene, 'Santuário de Asclépio: coberturas');
  ASCLEPIO.tetoAbrigo = A.fechar(scene, 'Santuário de Asclépio: palha do abrigo');
  pessoas(scene);
  ASCLEPIO.ok = true;
  return ASCLEPIO;
}
export function atualizarAsclepio(t) {
  if (ASCLEPIO.fogo) ASCLEPIO.fogo.atualizar(t);
  const dentro = !CAM.first && P.x > 45.4 && P.x < 56.6 && P.z > 117.5 && P.z < 122.3;   // debaixo do abrigo, a cobertura some para Nikos não virar silhueta
  for (const m of ASCLEPIO.tetoAbrigo) m.visible = !dentro;
}

/* ---------- chão pisado: da rua ao portão e dentro do recinto; some aos poucos na borda ---------- */
function chao(scene) {
  const g = new THREE.PlaneGeometry(34, 26, 102, 78); g.rotateX(-Math.PI / 2); g.translate(53, .03, 127);
  const p = g.attributes.position, cor = new Float32Array(p.count * 4), c = new THREE.Color(), seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };
  const trilhas = [[[42.2, 138.3], [49, 133]], [[49, 133], [53.5, 130.2]], [[53.5, 130.2], [58, 128.6]], [[58, 128.6], [61.5, 121.5]], [[61.5, 121.8], [48, 122.7]], [[58, 128.6], [63.6, 126]]];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = hash2(Math.round(x * 3), Math.round(z * 3)), d = Math.min(...trilhas.map(([a, b]) => seg(x, z, a, b)));
    const dentro = x > X0 && x < X1 && z > 118 && z < Z1 ? .5 : 0, a = Math.max(dentro, Math.max(0, Math.min(1, (1.75 + r * .5 - d) / .9)) * .85);
    c.setHex(d < 1.2 ? 0xb39468 : 0xc0a377).multiplyScalar(.94 + r * .1); cor.set([c.r, c.g, c.b, a], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cor, 4));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = 'Santuário de Asclépio: chão'; scene.add(m);
}

/* ---------- muro baixo de pedra: pronto a oeste e a sudoeste, pela metade a sudeste e a leste ---------- */
function muro(O) {
  const trecho = (x0, z0, x1, z1, alt) => {   // alt(u): quantas fiadas (de 0,32 u) já foram assentadas, u de 0 a 1
    const L = Math.hypot(x1 - x0, z1 - z0), eixoX = Math.abs(x1 - x0) > Math.abs(z1 - z0), sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0), n = Math.round(L / .8), w = L / n;
    for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) {
      const a = Math.max(0, (i - (k % 2 ? .5 : 0)) * w), b = Math.min(L, (i + 1 - (k % 2 ? .5 : 0)) * w); if (b - a < .12 || k >= alt((a + b) / 2 / L)) continue;
      const m = (a + b) / 2, e = .42 + ((i + k) % 3) * .025, cor = PEDRA[(i * 3 + k * 5) % 4];
      O.box('liso', x0 + sx * (eixoX ? m : 0), k * .32 - (k ? 0 : .12), z0 + sz * (eixoX ? 0 : m), eixoX ? b - a - .02 : e, k ? .305 : .425, eixoX ? e : b - a - .02, cor);
    }
    for (let i = 0; i < n; i++) { const m = (i + .5) * w, h = Math.min(4, alt((i + .5) / n)) * .32 - .03; if (h > .1) O.box('liso', x0 + sx * (eixoX ? m : 0), 0, z0 + sz * (eixoX ? 0 : m), eixoX ? w : .37, h, eixoX ? .37 : w, 0x8d8068); }
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, eixoX ? L / 2 : .24, eixoX ? .24 : L / 2, 0, T + '-muro');
  };
  const capa = (x0, x1, z0, z1) => O.cx('liso', x0, x1, 1.28, 1.38, z0, z1, 0xb5a88e);
  trecho(X0, Z1, X0, 117.6, () => 4); capa(X0 - .3, X0 + .3, 117.6, Z1 + .3);
  trecho(X0, Z1, PORTAO.x0 - .2, Z1, () => 4); capa(X0 + .3, PORTAO.x0 - .2, Z1 - .3, Z1 + .3);
  trecho(PORTAO.x1 + .2, Z1, 56, Z1, () => 4); capa(PORTAO.x1 + .2, 56, Z1 - .3, Z1 + .3);
  trecho(56, Z1, X1, Z1, u => 4 - Math.floor(u * 3.6));                    // ao sul, desce em degraus
  trecho(X1, Z1, X1, 117.6, u => u < .45 ? 1 : 1 + Math.floor((u - .45) * 5.6));   // a leste, do alicerce até o alto, junto da rocha
}

/* ---------- portão de madeira, aberto ---------- */
function portao(O) {
  const { x0, x1, z } = PORTAO;
  for (const x of [x0, x1]) { O.box('liso', x, -.1, z, .5, .28, .6, PEDRA[0]); O.box('madeira', x, .18, z, .26, 2.6, .26, COR.madeira); addOBB(x, z, .25, .3, 0, T + '-portao'); }
  O.cx('madeira', x0 - .4, x1 + .4, 2.78, 3.02, z - .16, z + .16, COR.madeiraEsc); O.cx('madeira', x0 - .5, x1 + .5, 3.02, 3.1, z - .42, z + .42, COR.madeiraClara);
  for (const s of [-1, 1]) {   // folhas abertas para dentro
    const x = s < 0 ? x0 + .1 : x1 - .1;
    for (let i = 0; i < 4; i++) O.box('madeira', x, .12, z - .35 - i * .31, .07, 2.3, .29, i % 2 ? COR.madeiraClara : COR.madeira);
    for (const h of [.5, 1.9]) O.box('madeira', x - s * .05, h, z - .82, .05, .14, 1.2, COR.madeiraEsc);
    addOBB(x, z - .82, .08, .64, 0, T + '-portao');
  }
}

/* ---------- templo pequeno: alicerce de pedra, paredes rebocadas, colunas e vigas de madeira, telhas; frente para o leste ---------- */
function templo(scene, O, C) {
  const x0 = 48.4, x1 = 53.2, xf = 54.8, z0 = 124.3, z1 = 128.1, zm = (z0 + z1) / 2, E = .3, y = .36, H = 2.75, topo = y + H;
  O.cx('liso', x0 - .35, xf + .45, -.1, .18, z0 - .35, z1 + .35, PEDRA[1]); O.cx('liso', x0 - .12, xf + .18, .18, y, z0 - .12, z1 + .12, 0xa99d83);
  const parede = (a, b, c, d) => { O.cx('liso', a, b, y, y + .55, c, d, PEDRA[0]); O.cx('reboco', a + .02, b - .02, y + .55, topo, c + .02, d - .02, REBOCO); };
  parede(x0, x0 + E, z0, z1); parede(x0 + E, x1, z0, z0 + E); parede(x0 + E, x1, z1 - E, z1);
  parede(x1 - E, x1, z0 + E, zm - 1.05); parede(x1 - E, x1, zm + 1.05, z1 - E);                                         // porta larga: o deus se vê de fora
  O.cx('madeira', x1 - E - .03, x1 + .03, topo - .42, topo - .2, zm - 1.3, zm + 1.3, COR.madeiraEsc); O.cx('reboco', x1 - E + .02, x1 - .02, topo - .2, topo, zm - 1.3, zm + 1.3, REBOCO);
  for (const s of [-1, 1]) O.cx('madeira', x1 - E - .02, x1 + .04, y, topo - .42, zm + s * 1.05 - .08, zm + s * 1.05 + .08, COR.madeira);
  O.cx('liso', x0 + E, x0 + E + .03, y, topo, z0 + E, z1 - E, 0xb9785a);                                                // fundo pintado atrás das estátuas
  for (const z of [z0 + .3, zm - .78, zm + .78, z1 - .3]) {                                                             // quatro colunas de madeira
    O.box('liso', xf - .25, y - .02, z, .42, .1, .42, PEDRA[0]); O.cil('madeira', xf - .25, y + .08, z, .12, .15, .75, 0x9a3f30, 14); O.cil('madeira', xf - .25, y + .83, z, .11, .12, H - 1.35, 0xa8743f, 14); O.box('madeira', xf - .25, topo - .52, z, .4, .14, .4, COR.madeiraClara);
  }
  O.cx('madeira', xf - .42, xf - .08, topo - .38, topo, z0 - .05, z1 + .05, COR.madeira);
  for (const z of [z0 + .14, z1 - .14]) O.cx('madeira', x1, xf - .4, topo - .3, topo, z - .12, z + .12, COR.madeira);
  O.cx('liso', xf - .08, xf - .05, topo - .13, topo - .05, z0, z1, VERMELHO);
  C.cx('madeira', x0 + .05, xf - .1, topo - .02, topo + .05, z0 + .05, z1 - .05, COR.madeiraEsc);
  // telhado de duas águas e os dois frontões
  const a = x0 - .35, b = xf + .3, yb = topo + .04, yc = topo + 1.15, n = z0 - .42, s = z1 + .42, A = [a, yc, zm], B = [b, yc, zm];
  cobrirAguas(C, scene, T, [[A, B, [a, yb, s], [b, yb, s]], [B, A, [b, yb, n], [a, yb, n]]], [[A, B]]).name = 'Santuário de Asclépio: telhas';
  for (const x of [x0 + .06, xf - .16]) C.parte('reboco', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x, yb, z0 - .1, x, yb, z1 + .1, x, yc - .12, zm], 3)), x > 50 ? 0xc98f6a : REBOCO, 0, 0, 0);
  for (const q of [n, s]) C.viga('madeira', [xf + .22, yb, q], [xf + .22, yc, zm], .13, VERMELHO);
  // serpente pintada no frontão
  const cobra = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(xf - .12, yb + .22 + Math.sin(i * 1.15) * .09, zm - .85 + i * .155)));
  C.parte('liso', new THREE.TubeGeometry(cobra, 40, .035, 6), 0x3f5a44, 0, 0, 0);
  addOBB((x0 + xf) / 2, zm, (xf - x0) / 2 + .3, (z1 - z0) / 2 + .3, 0, T + '-templo');
  // Asclépio com o bastão e a serpente; Higeia ao lado, com a taça
  const e = .8; O.cx('liso', 49.6, 51, y, y + .4, zm - 1.35, zm + 1.35, 0xd8ccb4); O.cx('liso', 49.5, 51.1, y + .4, y + .48, zm - 1.45, zm + 1.45, 0xe2d7c0);
  const est = (o, z, esc) => { const f = criarFigura({ proprio: true, skin: 0xd9b795, ...o }); f.g.position.set(50.3, y + .48, z); f.g.rotation.y = Math.PI / 2; f.g.scale.setScalar(esc); f.g.name = 'estátua'; scene.add(f.g); return f; };
  const deus = est({ dress: true, tunic: 0xe9dfc8, himation: 0x8c3f35, hair: 0x4a3020, beard: true }, zm + .55, e * 1.22), filha = est({ dress: true, tunic: 0xd9cfae, himation: 0x496b80, hair: 0x5a3a22 }, zm - .7, e * 1.05);
  deus.arms[0].rotation.x = -.5; filha.arms[1].rotation.x = -1.0; filha.arms[0].rotation.x = -.8;
  bastao(O, 50.72, y + .48, zm + .92, 1.5);
  O.cil('liso', 50.86, y + 1.4, zm - .72, .13, .05, .07, COR.bronze, 14);
  for (const s2 of [-1, 1]) { O.box('liso', 52.2, y, zm + s2 * 1.38, .3, .7, .3, PEDRA[0]); colocarNovo('clay-oil-lamp', scene, { x: 52.2, y: y + .7, z: zm + s2 * 1.38, rot: 1.5 }); }
}
function bastao(O, x, y, z, h) {   // bastão com a serpente enrolada
  O.cil('madeira', x, y, z, .03, .035, h, COR.madeiraEsc, 8);
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const u = i / 33, a = u * Math.PI * 6, r = .07 + (u > .93 ? .06 : 0); return new THREE.Vector3(x + Math.cos(a) * r, y + .06 + u * h * .84, z + Math.sin(a) * r); }));
  O.parte('liso', new THREE.TubeGeometry(c, 110, .026, 6), 0x4d6b4a, 0, 0, 0); const p = c.getPoint(1); O.parte('liso', new THREE.SphereGeometry(.045, 8, 6), 0x3f5a3e, p.x, p.y, p.z, { sx: 1.3 });
}

/* ---------- altar de pedra, com fogo baixo e as oferendas de comida ---------- */
function altar(scene, O) {
  const [x, z] = ASCLEPIO.altar, b = (w, d, y, h, cor) => O.box('liso', x, y, z, w, h, d, cor);
  b(1.7, 2.5, -.1, .24, PEDRA[3]); b(1.15, 1.95, .14, .12, PEDRA[0]); b(.95, 1.7, .26, .6, PEDRA[2]); b(1.15, 1.95, .86, .13, PEDRA[0]);
  for (const s of [-1, 1]) O.box('liso', x, .99, z + s * .88, 1.1, .1, .16, PEDRA[1]);
  for (let i = 0; i < 9; i++) O.parte('madeira', new THREE.CylinderGeometry(.035, .04, .55, 6), 0x4a3424, x + (hash2(i, 1) - .5) * .3, 1.03 + (i % 3) * .04, z - .3 + (hash2(i, 2) - .5) * .4, { rz: Math.PI / 2, ry: i * .8 });
  for (let i = 0; i < 4; i++) O.cil('liso', x - .25 + (i % 2) * .3, .99, z + .3 + Math.floor(i / 2) * .27, .1, .11, .05, 0xc98a3a, 12);   // bolos de farinha e mel
  addOBB(x, z, .85, 1.25, 0, T + '-altar');
  const f = ASCLEPIO.fogo = criarFogo({ lx: .2, lz: .22, alt: .5, linguas: 7, rolos: 12, subida: 2.8, abre: .42 }); f.g.position.set(x, 1.08, z - .3); f.g.name = 'fogo do altar de Asclépio'; scene.add(f.g);
}

/* ---------- bica na rocha: a água cai num tanque simples ---------- */
function fonte(scene, O) {
  const x = 61.6, z = 119.7, w = 2.3, d = 1.2, h = .62, pedra = (a, b, c, e, y0, y1, i) => O.cx('liso', a, b, y0, y1, c, e, PEDRA[i % 4]);
  for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const l = 3.1 / 4, a = x - 1.55 + i * l + (k % 2 ? .16 : 0); pedra(a, Math.min(a + l - .02, x + 1.6), 117.9, z - d / 2 + .02 - (k * .03), k * .42 - (k ? 0 : .1), (k + 1) * .42 - .02, i + k * 3); }   // paredinha de pedra encostada na rocha
  pedra(x - w / 2, x + w / 2, z + d / 2 - .2, z + d / 2, -.1, h, 0); for (const s of [-1, 1]) pedra(x + s * (w / 2 - .1) - .1, x + s * (w / 2 - .1) + .1, z - d / 2, z + d / 2 - .2, -.1, h, 2);
  O.cil('liso', x, 0, z - .3, .01, .01, .01, BARRO[0]); O.parte('liso', new THREE.CylinderGeometry(.09, .11, .5, 12, 1, true), BARRO[2], x, 1.38, z - .48, { rx: Math.PI / 2 - .12 });   // cano de barro
  const agua = new THREE.MeshLambertMaterial({ color: 0x6f8f8c, transparent: true, opacity: .72, emissive: 0x0a1616 });
  const poco = new THREE.Mesh(new THREE.PlaneGeometry(w - .4, d - .2), agua); poco.rotation.x = -Math.PI / 2; poco.position.set(x, h - .13, z - .1); poco.name = 'água da fonte de Asclépio';
  const jato = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 1.36, z - .26), new THREE.Vector3(x, 1.32, z - .06), new THREE.Vector3(x, h - .13, z)), 12, .04, 7), agua); scene.add(poco, jato);
  addOBB(x, (117.6 + z + d / 2) / 2, 1.6, (z + d / 2 - 117.6) / 2, 0, T + '-fonte');
  colocarNovo('greek_jar', scene, { x: x - 1.95, y: 0, z: z + .35, rot: .6 }); addCirc(x - 1.95, z + .35, .25, T + '-vaso');
}

/* ---------- abrigo leve para dormir: postes, varas e palha, encostado na rocha ---------- */
const LEITOS = [47.2, 49.1, 51, 52.9, 54.8];
function abrigo(O, C) {
  const x0 = 46, x1 = 56, zf = 121.6, zt = 118.5, ha = 2.35, hb = 2.95;
  for (let i = 0; i < 5; i++) { const x = x0 + .2 + i * (x1 - x0 - .4) / 4; O.cil('madeira', x, -.1, zf - .15, .07, .09, ha + .1, COR.madeira, 8); O.cil('madeira', x, -.1, zt + .1, .07, .09, hb + .1, COR.madeira, 8); C.viga('madeira', [x, ha, zf + .25], [x, hb, zt - .2], .09, COR.madeiraEsc); addCirc(x, zf - .15, .1, T + '-abrigo'); }
  for (const [z, h] of [[zf - .15, ha - .02], [zt + .1, hb - .04]]) C.viga('madeira', [x0, h, z], [x1, h, z], .11, COR.madeira);
  const ang = Math.atan2(hb - ha, zf + .25 - zt + .2), tons = [0x9c8450, 0xb39a60, 0x8a7342, 0xa88f56, 0x7d6a3e];
  C.parte('liso', new THREE.BoxGeometry(x1 - x0 + .4, .05, zf - zt + .7), 0x6f5c34, (x0 + x1) / 2, (ha + hb) / 2 + .09, (zf + zt) / 2 + .03, { rx: ang });
  for (let k = 0; k < 6; k++) for (let i = 0; i < 110; i++) {   // palha em fiadas: hastes finas, com a barra irregular
    const h1 = hash2(i, k), h2 = hash2(k * 7, i), u = (k + .5) / 6, z = zf + .36 - u * (zf - zt + .6);
    C.parte('liso', new THREE.BoxGeometry(.085, .035, .72 + h1 * .22), tons[Math.floor(h2 * 5)], x0 - .25 + i * (x1 - x0 + .5) / 110, ha + .15 + (hb - ha) * u + h2 * .05, z + h1 * .12, { rx: ang - .05, ry: (h1 - .5) * .22 });
  }
  LEITOS.forEach((x, i) => {   // cama de folhas e, por cima, a esteira
    for (let k = 0; k < 34; k++) O.parte('liso', new THREE.SphereGeometry(.1, 5, 3), [0x6f7d45, 0x86894a, 0x9a8a4c][k % 3], x + (hash2(k, i) - .5) * 1.05, .03, 120.1 + (hash2(k, i + 7) - .5) * 2.05, { sy: .3, ry: k });
    O.box('liso', x, .05, 120.1, .84, .05, 1.9, i % 2 ? 0xc2a569 : 0xb4955a); for (let k = 0; k < 9; k++) O.box('liso', x, .1, 119.25 + k * .212, .84, .006, .03, 0x8d7040);
    O.parte('liso', new THREE.SphereGeometry(.2, 10, 6), [0xd8cbb0, 0x9c6a4c, 0xb9ab8c][i % 3], x, .15, 119.35, { sy: .42, sx: 1.35 });
    addOBB(x, 120.1, .42, .95, 0, T + '-leito');
  });
  O.box('madeira', 57.9, .4, 120.6, 1.7, .08, .42, COR.madeiraClara); for (const s of [-.68, .68]) O.box('madeira', 57.9 + s, 0, 120.6, .1, .4, .36, COR.madeira); addOBB(57.9, 120.6, .85, .22, 0, T + '-banco');
}

/* ---------- ex-votos: partes do corpo em barro e plaquinhas pintadas, num painel de madeira e numa mesa ---------- */
function oferendas(scene, O) {
  const xp = 65.2, za = 123.2, zb = 127.6, L = zb - za;
  for (const z of [za, (za + zb) / 2, zb]) O.box('madeira', xp, -.1, z, .12, 2.35, .12, COR.madeira);
  for (const y of [1.0, 1.62, 2.16]) O.cx('madeira', xp - .05, xp + .05, y, y + .08, za - .15, zb + .15, COR.madeiraClara);
  addOBB(xp, (za + zb) / 2, .14, L / 2 + .15, 0, T + '-oferendas');
  const x = xp - .1, fio = (z, y, h) => O.box('liso', x + .02, y, z, .012, h, .012, 0x6b5a3c);
  // peças penduradas, viradas para oeste (para quem chega)
  const pe = (z, y, c) => { O.parte('liso', new THREE.BoxGeometry(.12, .07, .3), c, x - .03, y, z); O.parte('liso', new THREE.SphereGeometry(.06, 8, 6), c, x - .03, y + .01, z + .15, { sy: .6 }); O.parte('liso', new THREE.CylinderGeometry(.05, .062, .24, 10), c, x - .03, y + .14, z - .09); };
  const mao = (z, y, c) => { O.parte('liso', new THREE.BoxGeometry(.05, .17, .16), c, x, y, z); [-.06, -.02, .02, .06].forEach((d, i) => O.parte('liso', new THREE.CylinderGeometry(.015, .018, [.12, .15, .16, .13][i], 6), c, x, y + .15, z + d)); O.parte('liso', new THREE.CylinderGeometry(.016, .02, .12, 6), c, x, y + .03, z + .12, { rx: .8 }); O.parte('liso', new THREE.CylinderGeometry(.045, .05, .1, 8), c, x, y - .12, z); };
  const olhos = (z, y, c) => { O.box('liso', x, y - .09, z, .035, .2, .42, c); for (const s of [-1, 1]) { O.parte('liso', new THREE.SphereGeometry(.075, 12, 8), 0xeee4cf, x - .02, y + .01, z + s * .1, { sx: .35, sy: .55 }); O.parte('liso', new THREE.SphereGeometry(.032, 8, 6), 0x2b1d14, x - .045, y + .01, z + s * .1, { sx: .4 }); } };
  const orelha = (z, y, c) => { O.box('liso', x + .02, y - .16, z, .03, .34, .28, c); O.parte('liso', new THREE.TorusGeometry(.085, .024, 8, 22, Math.PI * 1.45), 0xd08a5c, x, y + .035, z, { ry: Math.PI / 2, rz: -.75, sy: 1.15 }); O.parte('liso', new THREE.TorusGeometry(.042, .017, 7, 14, Math.PI * 1.2), 0xd08a5c, x, y + .02, z, { ry: Math.PI / 2, rz: -.4 }); O.parte('liso', new THREE.SphereGeometry(.036, 10, 8), 0xd08a5c, x, y - .085, z - .025, { sx: .6 }); };
  [[orelha, 123.6], [olhos, 124.2], [mao, 124.75], [pe, 126.0], [olhos, 126.6], [orelha, 127.2]].forEach(([f, z], i) => { f(z, 1.28, BARRO[i % 3]); fio(z, 1.4, .24); });
  // plaquinhas pintadas (pínakes)
  [[123.75, 'serpente'], [124.6, 'mulher'], [126.1, 'perna'], [126.95, 'serpente']].forEach(([z, q]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.44, .36), new THREE.MeshLambertMaterial({ map: plaquinha(q), emissive: 0x221a10 })); m.position.set(x - .03, 1.9, z); m.rotation.y = -Math.PI / 2; m.name = 'plaquinha pintada'; scene.add(m); O.box('madeira', x, 1.7, z, .04, .4, .48, COR.madeiraEsc); });
  // mesa baixa com figurinhas, ao lado
  const xm = 64.9, zm = 121.9; O.box('liso', xm, -.05, zm, .7, .6, 1.3, PEDRA[0]); O.box('liso', xm, .55, zm, .86, .09, 1.46, PEDRA[2]); addOBB(xm, zm, .43, .73, 0, T + '-mesa');
  for (let i = 0; i < 4; i++) { const z = zm - .5 + i * .33, c = BARRO[i % 3]; O.cil('liso', xm, .64, z, .04, .075, .24, c, 12); O.parte('liso', new THREE.SphereGeometry(.045, 10, 8), c, xm, .94, z); O.box('liso', xm, .8, z, .05, .06, .16, c); }
}
function plaquinha(q) {
  const cv = document.createElement('canvas'); cv.width = 176; cv.height = 144; const c = cv.getContext('2d');
  c.fillStyle = '#e8d8b4'; c.fillRect(0, 0, 176, 144); c.strokeStyle = '#8c3b2a'; c.lineWidth = 8; c.strokeRect(6, 6, 164, 132); c.lineCap = c.lineJoin = 'round';
  if (q === 'serpente') { c.strokeStyle = '#3f5a44'; c.lineWidth = 10; c.beginPath(); c.moveTo(34, 108); c.bezierCurveTo(60, 60, 74, 130, 98, 90); c.bezierCurveTo(116, 58, 124, 92, 134, 44); c.stroke(); c.fillStyle = '#3f5a44'; c.beginPath(); c.ellipse(137, 40, 11, 7, -.4, 0, 7); c.fill(); }
  else if (q === 'mulher') { c.fillStyle = '#2f4a6a'; c.beginPath(); c.moveTo(80, 52); c.lineTo(100, 52); c.lineTo(112, 124); c.lineTo(66, 124); c.fill(); c.fillStyle = '#8a4b32'; c.beginPath(); c.arc(90, 38, 12, 0, 7); c.fill(); c.strokeStyle = '#8a4b32'; c.lineWidth = 7; c.beginPath(); c.moveTo(98, 62); c.lineTo(126, 40); c.moveTo(94, 66); c.lineTo(120, 54); c.stroke(); }
  else { c.strokeStyle = '#8a4b32'; c.lineWidth = 20; c.beginPath(); c.moveTo(76, 30); c.lineTo(82, 74); c.lineTo(74, 112); c.lineTo(112, 114); c.stroke(); }
  return new THREE.CanvasTexture(cv);
}

/* ---------- canteiro do muro: andaime, blocos por assentar, argamassa e ferramentas ---------- */
function obra(O) {
  andaime(O.lote('madeira'), 58.2, 61.6, Z1 - 1.75, Z1 - .5, 0, [1.15], -1); addOBB(59.9, Z1 - 1.12, 1.95, .8, 0, T + '-andaime');
  const bl = (x, y, z, ry, i) => O.box('liso', x, y, z, .78, .3, .42, PEDRA[i % 4], ry);
  [[63.3, 0, 130.4, .1, 0], [63.35, 0, 130.95, .05, 1], [64.2, 0, 130.6, .2, 2], [63.5, .3, 130.65, .3, 3], [64.4, 0, 131.4, -.5, 1], [62.6, 0, 131.6, 1.2, 2]].forEach(a => bl(...a));
  addPoly([[62.2, 130], [64.8, 130], [64.9, 131.9], [62.2, 132.1]], T + '-blocos');
  O.parte('terra', new THREE.SphereGeometry(.62, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xb09468, 64.4, -.02, 129, { sy: .55 }); addCirc(64.4, 129, .55, T + '-terra');
  O.cil('madeira', 63.3, 0, 129.2, .2, .16, .28, COR.madeira, 12);
}

/* ---------- a pedra de Telêmaco ainda no começo: bloco de pé, com o desenho riscado e o alto mal desbastado ---------- */
function estela(O) {
  const x = 52.6, z = 131.7;
  for (const s of [-.35, .35]) O.box('madeira', x + s, 0, z, .16, .16, .9, COR.madeiraEsc);
  O.box('liso', x, .16, z, .86, 1.25, .3, 0xe6dcc8); O.box('liso', x - .03, 1.41, z + .01, .94, .5, .36, 0xd6cab2);
  for (let i = 0; i < 12; i++) O.box('liso', x - .42 + i * .075, 1.45 + hash2(i, 4) * .36, z - .175, .05, .035, .03, 0xb9ac92, hash2(i, 6));
  const r = (dx, y, w, h) => O.box('liso', x + dx, y, z - .156, w, h, .012, 0x8c5f48);                                     // traços de guia em vermelho
  for (let k = 0; k < 4; k++) r(0, .42 + k * .16, .68, .012); r(-.34, .42, .012, .9); r(.34, .42, .012, .9);
  for (let i = 0; i < 7; i++) r(-.27 + i * .065, 1.08, .012, .07 - (i % 3) * .015);
  for (let i = 0; i < 26; i++) O.box('liso', x + (hash2(i, 11) - .5) * 1.7, .015, z - .55 + (hash2(i, 12) - .5) * 1.0, .09, .04, .06, 0xe0d5bf, i);
  O.box('madeira', x + 1, 0, z - .1, .55, .3, .4, COR.madeira); O.viga('madeira', [x + .85, .34, z - .15], [x + 1.12, .34, z], .05, COR.madeiraClara); O.box('liso', x + 1.13, .31, z, .1, .09, .09, 0x55504a);
  addOBB(x + .3, z, .95, .3, 0, T + '-estela');
}

/* ---------- pessoas: cada uma fazendo alguma coisa ---------- */
function pessoas(scene) {
  const por = (id, o, x, z, olhar, { y = 0, esc = 1, tarefa, r = .3 } = {}) => {
    const f = criarFigura(o); f.g.position.set(x, y, z); f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z); f.g.scale.setScalar(esc); scene.add(f.g);
    f.x = x; f.z = z; f.longe = 55; if (tarefa) f.tarefa = t => tarefa(f, t); if (r) addCirc(x, z, r, T + '-pessoa'); registrarNpc(f); ASCLEPIO.pessoas[id] = f; return f;
  };
  const junto = (f, geo, cor, x, y, z, rot = [0, 0, 0]) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(...rot); f.g.add(m); return m; };
  const bracos = (a, b = a) => f => { f.arms[0].rotation.x = a; f.arms[1].rotation.x = b; }, [ax, az] = ASCLEPIO.altar;

  const sac = por('sacerdote', { tunic: 0xf0e9da, himation: 0xe9dfc8, beard: true, hair: 0x8f867a }, ax - 1.35, az - .1, [ax, az], { tarefa: (f, t) => { f.arms[0].rotation.x = -1.1; f.arms[1].rotation.x = -1.25 + Math.sin(t * .9) * .18; } });
  junto(sac, new THREE.CylinderGeometry(.13, .06, .05, 14), 0x2a1d15, .2, 1.28, .62);
  // homem de muleta, a caminho do altar
  const mul = por('muleta', { tunic: 0x9a6a48, short: true, beard: true }, 55, 131.1, [ax, az], { tarefa: f => { f.arms[0].rotation.x = -.34; } });
  junto(mul, new THREE.CylinderGeometry(.025, .03, 1.28, 8), 0x6b4f30, -.36, .64, .12, [.06, 0, -.08]); junto(mul, new THREE.CylinderGeometry(.03, .03, .26, 8), 0x8a6a45, -.31, 1.29, .16, [0, 0, Math.PI / 2]);
  const gaze = junto(mul, new THREE.CylinderGeometry(.085, .075, .3, 12), 0xeee6d4, .095, .34, 0); mul.aoAnimar = () => { const o = mul.man.getObjectByName('calf_l'), p = mul.man.getObjectByName('foot_l'); if (o && p) { mul.g.updateMatrixWorld(true); const a = mul.g.worldToLocal(o.getWorldPosition(new THREE.Vector3())), b = mul.g.worldToLocal(p.getWorldPosition(new THREE.Vector3())); gaze.position.copy(a).lerp(b, .45); gaze.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.sub(b).normalize()); gaze.updateMatrixWorld(true); o.attach(gaze); } };                                                      // faixa na perna
  // mãe com a criança
  por('mae', { dress: true, tunic: 0x58627a, veil: 0xcbb994 }, 60.9, 128.3, [ax, az], { tarefa: bracos(-.2, -.45) });
  por('crianca', { tunic: 0xd9a441, short: true, hair: 0x2e2018 }, 60.35, 128.75, [ax, az], { esc: .62, r: .22 });
  // velho de olhos enfaixados, sentado no banco junto do abrigo
  const velho = por('velho', { tunic: 0xb9a98c, himation: 0x6f7360, beard: true, hair: 0xcfc8bb }, 57.9, 120.65, [57.9, 125], { y: .48 - .72, r: 0 });
  velho.seated = true; velho.legs.forEach(l => { l.visible = false; });
  const faixa = new THREE.Mesh(new THREE.CylinderGeometry(.117, .117, .075, 18, 1, true), new THREE.MeshLambertMaterial({ color: 0xf2ecdd, side: THREE.DoubleSide })); faixa.position.set(0, 1.685, .028); faixa.scale.set(1, 1.1, 1.14); velho.g.add(faixa); velho.headItems.push(faixa);
  junto(velho, new THREE.CylinderGeometry(.02, .025, 1.2, 8), 0x6b4f30, .34, .84, .38, [.1, 0, 0]);
  // mulher rica pendurando um pé de barro
  const dona = por('oferta', { dress: true, tunic: 0x7a3f56, veil: 0xd8b25c, hair: 0x3a2a1c }, 64.45, 125.4, [65.2, 125.4], { tarefa: (f, t) => { f.arms[0].rotation.x = -1.75; f.arms[1].rotation.x = -1.8 + Math.sin(t * 1.3) * .08; } });
  junto(dona, new THREE.BoxGeometry(.1, .07, .26), BARRO[0], .02, 1.6, .62);
  // moça pegando água
  const moca = por('agua', { dress: true, tunic: 0xa8794e, hair: 0x241a12 }, 61.6, 121, [61.6, 119], { tarefa: (f, t) => { f.arms[0].rotation.x = f.arms[1].rotation.x = -.85 + Math.sin(t * .8) * .05; } });
  colocarNovo('greek_jar_2', moca.g, { x: 0, y: .82, z: .5 });
  // dois doentes dormindo
  const dorme = (id, o, i, manta) => {
    const x = LEITOS[i], f = por(id, o, x, 120.1, [x, 130], { r: 0 }); f.g.rotation.set(-Math.PI / 2, 0, 0); f.g.position.set(x, .17, 120.98); f.tarefa = null;
    // manta: pano assentado no corpo (peito, pernas, pés) que cai até a esteira, com dobras e barra irregular
    const g = new THREE.PlaneGeometry(1.3, 1.5, 34, 34).rotateX(-Math.PI / 2), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const u = q.getX(k), v = q.getZ(k) / 1.5 + .5, meia = .39 - .12 * v, d = Math.max(0, Math.abs(u) - meia * .55) / (meia * .95);   // v: 0 no peito, 1 depois dos pés
      const corpo = (.5 - .1 * Math.sin(Math.PI * Math.min(1, v * 1.2))) * Math.exp(-d * d * 1.5) * (1 - Math.pow(Math.max(0, (v - .86) / .14), 2) * .95);
      const vale = v > .4 ? .05 * Math.exp(-u * u * 160) * Math.min(1, (v - .4) * 4) : 0, longe = Math.min(1, Math.abs(u) / .5);
      q.setXYZ(k, u * (1 - .1 * Math.sin(v * 9 + i) * longe), .075 + Math.max(0, corpo - vale) + (Math.sin(v * 24 + u * 5 + i) * .011 + Math.sin(u * 19 + v * 7) * .008) * (.4 + longe * .6), q.getZ(k) + Math.sin(u * 8 + i) * .035);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: manta, side: THREE.DoubleSide })); m.position.set(x, 0, 120.52); m.name = 'manta'; scene.add(m);
  };
  dorme('dormindo1', { tunic: 0xcfc0a0, beard: true, hair: 0x3a2a1c }, 1, 0x7d4a3a); dorme('dormindo2', { dress: true, tunic: 0xe0d4ba, hair: 0x2e2018 }, 3, 0x4f6476);
  // pedreiro assentando a fiada de cima e escultor na pedra
  const bate = (b, v) => (f, t) => { const k = Math.abs(Math.sin(t * v)); f.arms[0].rotation.x = b; f.arms[1].rotation.x = b - .75 * k; };
  const ped = por('pedreiro', { tunic: 0xa8895c, short: true, cap: 0x8a6a45 }, 62.2, 129.2, [63.3, 130.5], { tarefa: bate(-.7, 3.1) });
  const esc = por('escultor', { tunic: 0x8c9078, short: true, beard: true }, 52.4, 130.75, [52.6, 131.7], { tarefa: bate(-1.15, 3.6) });
  const naMao = (f, i, geo, cor) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })), h = f.armBones[i][2]; f.g.updateMatrixWorld(true); h.getWorldPosition(m.position); m.quaternion.copy(f.g.quaternion); f.g.parent.add(m); m.updateMatrixWorld(true); h.attach(m); };
  for (const f of [ped, esc]) f.aoAnimar = () => { naMao(f, 1, new THREE.CylinderGeometry(.016, .018, .34, 6).rotateX(Math.PI / 2), 0x6b4f30); naMao(f, 1, new THREE.CylinderGeometry(.06, .06, .15, 10).translate(0, 0, .17), 0x8a6a45); naMao(f, 0, new THREE.CylinderGeometry(.01, .014, .26, 6), 0x55504a); };
}
