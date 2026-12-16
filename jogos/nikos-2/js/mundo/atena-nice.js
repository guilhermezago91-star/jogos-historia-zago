// Templo de Atena Nice (D-115), pela prancha 73542a26-….png, quadro 3: três degraus, quatro colunas jônicas na frente e quatro atrás,
// cela aberta para leste com dois pilares, friso em relevo só no alto, telhado de mármore e acrotérios dourados.
// Mesmo lugar e colisão de antes (a do bastião inteiro). Sem a mureta das Vitórias, posterior a 415 a.C.
// Reaproveita a coluna jônica do Erecteion (erecteion.js) e figuras dos relevos do Partenon (partenon-relevos-figuras.glb).
import { LOC } from './planta.js';
import { Batch } from './geometria.js';
import { OCLUSORES } from './colisao.js';
import { colunaJonica } from './erecteion.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { hash2 } from '../util.js';

// tons dos Propileus novos (docs/modelagem/propileu.py)
const MARMORE = 0xe0d7bf, MARMORE2 = 0xd3c8ae, PAREDE = 0xd2c7ab, TELHA = 0xc6bea9, PISO = 0xbab4a6, SOMBRA = 0x8a816d, AZUL = 0x4a6596, OURO = 0xd9a93c;
const HX = 3.3, HZ = 2.25, DEGRAU = .17, H = 3.3, R = .22;                     // plataforma (metade), degrau, coluna
const CX0 = -2.0, CX1 = 2.05, CZ = 1.95, ESP = .32;                            // cela
const EX = 3.2, EZ = 2.14, ARQ = .40, FRI = .46, COR_ = .20, FLECHA = .74;     // entablamento e frontão
const tom = (hex, a, b, d = 9) => { const k = Math.round((hash2(a * 7.3, b * 3.1) - .5) * 2 * d); return [16, 8, 0].reduce((s, q) => s + (Math.max(0, Math.min(255, ((hex >> q) & 255) + k)) << q), 0); };
let frisos = [], centro = null;

export function construirAtenaNice(scene, Y) {
  const x = LOC.nike.x - .2, z = LOC.nike.z, T = Y + 1.8, B = new Batch(); centro = [x, z];

  // piso do bastião: lajes com juntas (a torre de blocos vem com a montanha, D-102)
  for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) { const w = 12.9 / 11, d = 9.5 / 8; B.box(15.55 + (i + .5) * w, T - .02, 86.45 + (j + .5) * d, w - .035, .07, d - .035, 0, tom(PISO, i, j + 40, 6)); }

  // três degraus, em pedras
  for (let k = 0; k < 3; k++) {
    const a = HX + (2 - k) * .24, b = HZ + (2 - k) * .24, y = T + .05 + k * DEGRAU, n = 7, m = 5;
    B.box(x, y, z, a * 2 - .03, DEGRAU - .01, b * 2 - .03, 0, SOMBRA);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (k === 2 || i === 0 || j === 0 || i === n - 1 || j === m - 1)
      B.box(x - a + (i + .5) * 2 * a / n, y, z - b + (j + .5) * 2 * b / m, 2 * a / n - .012, DEGRAU, 2 * b / m - .012, 0, tom(k === 1 ? MARMORE2 : MARMORE, i + k * 9, j, 6));
  }
  const P = T + .05 + 3 * DEGRAU, topo = P + H;

  // cela: paredes de blocos com juntas, rodapé e pilastras nas pontas
  const parede = (x0, x1, z0, z1) => {
    const emX = x1 - x0 > z1 - z0, L = emX ? x1 - x0 : z1 - z0, n = 7, h = (H - .22) / n;
    B.box((x0 + x1) / 2, P, (z0 + z1) / 2, x1 - x0 - .02, H, z1 - z0 - .02, 0, SOMBRA);
    for (let k = 0; k < n; k++) for (let a = k % 2 ? -.45 : 0, i = 0; a < L - .01; a += .9, i++) {
      const p = Math.max(0, a), q = Math.min(L, a + .9); if (q - p < .05) continue;
      const c = (p + q) / 2, cor = tom(PAREDE, i + x0 * 3, k + z0 * 5, 10);
      if (emX) B.box(x0 + c, P + .22 + k * h, (z0 + z1) / 2, q - p - .012, h - .012, z1 - z0, 0, cor); else B.box((x0 + x1) / 2, P + .22 + k * h, z0 + c, x1 - x0, h - .012, q - p - .012, 0, cor);
    }
    B.box((x0 + x1) / 2, P, (z0 + z1) / 2, x1 - x0 + .12, .12, z1 - z0 + .12, 0, MARMORE); B.box((x0 + x1) / 2, P + .12, (z0 + z1) / 2, x1 - x0 + .06, .10, z1 - z0 + .06, 0, MARMORE2);
  };
  for (const s of [-1, 1]) {
    const a = z + s * CZ, b = z + s * (CZ - ESP); parede(x + CX0, x + CX1, Math.min(a, b), Math.max(a, b));
    for (const e of [CX0 + .17, CX1 - .17]) { B.box(x + e, P + .2, (a + b) / 2, .38, H - .2, ESP + .06, 0, MARMORE); B.box(x + e, topo - .22, (a + b) / 2, .46, .1, ESP + .14, 0, MARMORE2); B.box(x + e, topo - .12, (a + b) / 2, .52, .12, ESP + .2, 0, MARMORE); }
    const zp = z + s * .62;                                                     // os dois pilares da entrada
    B.box(x + CX1 - .17, P, zp, .34, .12, .34, 0, MARMORE); B.box(x + CX1 - .17, P + .12, zp, .24, H - .12, .24, 0, MARMORE); B.box(x + CX1 - .17, topo - .16, zp, .34, .16, .34, 0, MARMORE2);
  }
  parede(x + CX0, x + CX0 + ESP, z - CZ + ESP, z + CZ - ESP);
  B.box(x, topo, z, EX * 2 - .3, .06, EZ * 2 - .3, 0, 0x6f7f9c);                  // forro
  for (let i = -5; i <= 5; i++) B.box(x + i * .56, topo - .05, z, .1, .06, EZ * 2 - .4, 0, MARMORE2);
  estatua(B, x - .95, P, z);

  // entablamento: arquitrave em três faixas, friso (fundo azul gasto) e cornija
  const anel = (y, h, a, b, cor, e = .5) => { for (const s of [-1, 1]) { B.box(x, y, z + s * (b - e / 2), a * 2, h, e, 0, cor); B.box(x + s * (a - e / 2), y, z, e, h, (b - e) * 2, 0, cor); } };
  [0, .03, .06].forEach((d, i) => anel(topo + i * .12, .12, EX - .06 + d, EZ - .06 + d, i % 2 ? MARMORE2 : MARMORE));
  anel(topo + .36, ARQ - .36, EX + .05, EZ + .05, MARMORE);
  anel(topo + ARQ, FRI, EX - .04, EZ - .04, AZUL);
  anel(topo + ARQ + FRI, .05, EX + .05, EZ + .05, MARMORE2); anel(topo + ARQ + FRI + .05, .04, EX + .12, EZ + .12, SOMBRA, .6); anel(topo + ARQ + FRI + .09, COR_ - .09, EX + .30, EZ + .30, MARMORE, .8);

  // telhado de duas águas, com fileiras de telhas, cornija inclinada e frontões lisos
  const y0 = topo + ARQ + FRI + COR_, bx = EX + .30, bz = EZ + .30, ang = Math.atan2(FLECHA, bz), agua = Math.hypot(bz, FLECHA);
  const f = new THREE.Shape(); f.moveTo(-bz + .16, 0); f.lineTo(bz - .16, 0); f.lineTo(0, FLECHA - .05); f.closePath();
  B.parte(new THREE.ExtrudeGeometry(f, { depth: EX * 2 - .04, bevelEnabled: false }).rotateY(Math.PI / 2), MARMORE2, x - EX + .02, y0, z);
  const deitada = (w, h, dx, s, sobe, cor, g = new THREE.BoxGeometry(w, h, agua + .03)) => B.parte(g, cor, x + dx, y0 + FLECHA / 2 + sobe * Math.cos(ang), z + s * bz / 2 + s * sobe * Math.sin(ang), { rx: s * ang });
  for (const s of [-1, 1]) {
    deitada(bx * 2, .07, 0, s, .04, TELHA);
    for (let i = 0; i <= 14; i++) deitada(.1, .07, -bx + .14 + i * (bx * 2 - .28) / 14, s, .10, MARMORE);
    for (const e of [-1, 1]) { deitada(.34, .13, e * (bx - .17), s, .02, MARMORE); deitada(.06, .05, e * (bx + .01), s, .10, MARMORE2); }
    for (let i = 0; i <= 14; i++) B.box(x - bx + .14 + i * (bx * 2 - .28) / 14, y0 + .03, z + s * (bz + .02), .13, .16, .05, 0, MARMORE);   // antefixas do beiral
  }
  B.box(x, y0 + FLECHA + .06, z, bx * 2, .13, .2, 0, MARMORE);
  for (const s of [-1, 1]) { palmeta(B, x + s * (bx - .12), y0 + FLECHA + .16, z, .62); for (const k of [-1, 1]) palmeta(B, x + s * (bx - .12), y0 + .12, z + k * (bz - .12), .40); }

  const m = B.mesh(); m.name = 'Atena Nice: templo'; scene.add(m); OCLUSORES.push(m);

  // oito colunas, uma malha instanciada; as volutas olham para leste e oeste
  const c = colunaJonica(H, R), im = new THREE.InstancedMesh(c.geometry, c.material, 8), M = new THREE.Matrix4(), giro = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  for (let i = 0; i < 8; i++) { M.makeTranslation(x + (i < 4 ? 1 : -1) * 2.9, P, z - 1.83 + (i % 4) * 1.22).multiply(giro); im.setMatrixAt(i, M); }
  im.name = 'Atena Nice: colunas'; im.frustumCulled = false; scene.add(im); OCLUSORES.push(im);

  frisar(scene, x, topo + ARQ + .015, z).catch(e => console.warn('Friso de Atena Nice sem as figuras (fica a faixa lisa):', e && e.message));
}

// palmeta dourada (os acrotérios do templo eram dourados)
function palmeta(B, x, y, z, s) {
  B.box(x, y - .06 * s, z, .3 * s, .16 * s, .5 * s, 0, MARMORE2);
  const folha = new THREE.SphereGeometry(.5, 7, 6);
  for (let k = -3; k <= 3; k++) { const a = k * .36, c = (1 - Math.abs(k) * .13) * s; B.parte(folha, OURO, x, y + .1 * s + Math.cos(a) * c * .5, z + Math.sin(a) * c * .5, { rx: a, sx: .1 * s, sy: c, sz: .17 * s }); }
}

// estátua de culto, de madeira: Atena Nice sem asas, com a romã na direita e o elmo na esquerda (descrição antiga; a forma é hipótese)
function estatua(B, x, y, z) {
  const MAD = 0x9a7448, MAD2 = 0x86633b, PELE = 0xb48c5c;
  B.box(x, y, z, .95, .1, .95, 0, MARMORE); B.box(x, y + .1, z, .8, .42, .8, 0, MARMORE2); B.box(x, y + .52, z, .9, .08, .9, 0, MARMORE);
  const b = y + .6, saia = new THREE.CylinderGeometry(.17, .27, .95, 28, 1), p = saia.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = i % 2 ? .88 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }   // pregas
  const s = saia.toNonIndexed(); s.computeVertexNormals(); B.parte(s, MAD, x, b + .475, z);
  B.parte(new THREE.CylinderGeometry(.21, .23, .34, 16), MAD2, x, b + .98, z, { sx: .8 }); B.parte(new THREE.CylinderGeometry(.19, .16, .36, 16), MAD, x, b + 1.24, z, { sx: .75 });   // sobreveste e tronco
  B.parte(new THREE.SphereGeometry(.2, 14, 8), MAD, x, b + 1.40, z, { sx: .62, sy: .45 });
  B.parte(new THREE.CylinderGeometry(.06, .07, .16, 10), PELE, x, b + 1.52, z); B.parte(new THREE.SphereGeometry(.125, 14, 12), PELE, x, b + 1.68, z, { sy: 1.18, sx: .95 });
  B.parte(new THREE.SphereGeometry(.145, 14, 10), MAD2, x - .055, b + 1.71, z, { sy: 1.1 }); B.parte(new THREE.CylinderGeometry(.15, .15, .05, 16), OURO, x, b + 1.80, z);   // cabelo e diadema
  for (const k of [-1, 1]) {
    B.parte(new THREE.CylinderGeometry(.045, .055, .36, 8), MAD, x + .03, b + 1.22, z + k * .21, { rz: .12 }); B.parte(new THREE.CylinderGeometry(.036, .045, .34, 8), PELE, x + .2, b + 1.06, z + k * .21, { rz: Math.PI / 2 - .1 });
    B.parte(new THREE.SphereGeometry(.05, 8, 6), PELE, x + .38, b + 1.08, z + k * .21);
  }
  B.parte(new THREE.SphereGeometry(.075, 12, 9), 0xa8322a, x + .39, b + 1.19, z + .21); B.parte(new THREE.CylinderGeometry(.03, .015, .05, 6), 0xa8322a, x + .39, b + 1.28, z + .21);   // romã
  B.parte(new THREE.SphereGeometry(.12, 14, 8, 0, Math.PI * 2, 0, Math.PI * .6), OURO, x + .39, b + 1.16, z - .21); B.parte(new THREE.TorusGeometry(.12, .028, 6, 12, Math.PI), 0xa8322a, x + .39, b + 1.18, z - .21);   // elmo com penacho
}

// friso em relevo: a leste, a assembleia dos deuses; nos outros lados, combates. As cenas são as figuras humanas das métopas e do friso do Partenon.
async function frisar(scene, x, y, z) {
  const { scene: src } = await carregarGLBLocal('modelos/acropole/partenon-relevos-figuras.glb');
  const mats = new Map(), mat = v => {
    if (!mats.has(v)) { if (v.map) { v.map.encoding = THREE.LinearEncoding; v.map.needsUpdate = true; } mats.set(v, v.map ? new THREE.MeshPhongMaterial({ map: v.map, normalMap: v.normalMap, shininess: 8, specular: 0x111111, emissive: 0x383530, emissiveMap: v.map }) : new THREE.MeshLambertMaterial({ color: v.color.clone().convertLinearToSRGB() })); }
    return mats.get(v);
  };
  const malhas = nome => { const l = []; const o = src.getObjectByName(nome + '_A'); if (!o) throw new Error('cena ausente: ' + nome); o.traverse(m => { if (m.isMesh) l.push(m); }); return l; };
  const lado = (nome, ry, dx, dz) => { const g = new THREE.Group(); g.position.set(x + dx, y, z + dz); g.rotation.y = ry; g.name = 'Atena Nice: friso ' + nome; scene.add(g); frisos.push({ g, nx: Math.sign(dx), nz: Math.sign(dz) }); return g; };
  const k = .40;
  const leste = lado('leste', Math.PI / 2, EX - .04, 0);
  for (const s of [-1, 1]) malhas('fri_deuses').forEach(o => { const m = new THREE.Mesh(o.geometry, mat(o.material)); m.scale.set(s * .52, .375, .5); m.position.x = s * 1.03; leste.add(m); });
  const CENAS = ['met_e1', 'met_n1', 'met_e2', 'met_e3', 'met_n3'];
  for (const [nome, ry, dx, dz, larg, n, ini] of [['oeste', -Math.PI / 2, -EX + .04, 0, EZ * 2, 7, 2], ['sul', 0, 0, EZ - .04, EX * 2, 11, 0], ['norte', Math.PI, 0, -EZ + .04, EX * 2, 11, 3]]) {
    const g = lado(nome, ry, dx, dz), M = new THREE.Matrix4(), passo = (larg - .2) / n;
    CENAS.forEach((cena, c) => {
      const onde = [...Array(n).keys()].filter(i => (i + ini) % CENAS.length === c); if (!onde.length) return;
      malhas(cena).forEach(o => { const im = new THREE.InstancedMesh(o.geometry, mat(o.material), onde.length); onde.forEach((i, j) => im.setMatrixAt(j, M.makeScale(k * 1.12, k, .5).setPosition(-larg / 2 + .1 + (i + .5) * passo, 0, 0))); im.frustumCulled = false; g.add(im); });
    });
  }
}
// de longe, ou do outro lado, as figuras do friso não são desenhadas
export function esconderFrisoNice(camera) {
  if (!centro) return; const dx = camera.position.x - centro[0], dz = camera.position.z - centro[1], perto = dx * dx + dz * dz < 70 * 70;
  for (const f of frisos) f.g.visible = perto && (f.nx ? dx * f.nx > EX - .5 : dz * f.nz > EZ - .5);
}
