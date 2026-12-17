// Erecteion em obras, 415 a.C. (D-108): pórtico das Cariátides pronto, pórtico leste
// (6 colunas jônicas) e norte (4), paredes altas com o topo por terminar, andaimes, guindaste e blocos; a oeste, o Pandroseion com a oliveira.
// Aparência pela prancha do professor (docs/referencia/Erecteion.jpg), sem as telhas de barro dela. Lote maior para o sul (opção B, aprovada em 14/12/2026).
// O quanto da obra estava pronto em 415 a.C. é hipótese. O prédio não é visitável por dentro. Os pedreiros do chão estão em acropole-vida.js.
import { LOC } from './planta.js';
import { OCLUSORES, addOBB, addCirc } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { hash2 } from '../util.js';

const MARMORE = 0xddd5c1, CLARO = 0xe6dfcd, SOMBRA = 0xc6bca4, CINZA = 0x6d7076, MADEIRA = 0x8a6238, TABUA = 0xa87f4d, CORDA = 0xbfa878;
// medidas em relação ao centro do lote (x = leste, z = sul)
const X0 = -9, X1 = 9, ZN = -5, ZA = -1.2, ZB = 7, ZS = 9.8;      // norte do pórtico, corpo do templo, sul das Cariátides
const XE = 6.4;                                                  // parede da cela, atrás do pórtico leste
const NORTE = [-9.6, -2.4], SUL = [-8.2, -2.2];                  // largura dos pórticos laterais
const PISO = .6, H_COL = 5.2, H_PAR = 6.2, PARAPEITO = 1.6, H_KORE = 2.2, R_COL = .34;
const FIADA = .5;

/* ---------- peças ---------- */
function fuste(rt, rb, h) {   // 24 caneluras com filete, como nas colunas jônicas
  const n = 48, g = new THREE.CylinderGeometry(rt, rb, h, n, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) < .01) continue;
    if (Math.abs(Math.round(Math.atan2(x, z) / (Math.PI * 2 / n))) % 2) { p.setX(i, x * .9); p.setZ(i, z * .9); }
  }
  const s = g.toNonIndexed(); s.computeVertexNormals(); return s;
}
// coluna jônica inteira, com a base em y = 0 e as volutas viradas para +z e -z
export function colunaJonica(h, r) {
  const B = new Batch(), rt = r * .85, yc = h - r * 1.05;
  const base = [[1.42, 0], [1.46, .1], [1.42, .2], [1.2, .24], [1.14, .36], [1.2, .46], [1.3, .52], [1.3, .62], [1.08, .7], [1, .74]].map(([a, b]) => new THREE.Vector2(a * r, b * r));
  B.parte(new THREE.LatheGeometry(base, 24), MARMORE, 0, 0, 0);
  B.parte(fuste(rt, r, yc - r * .7), CLARO, 0, r * .7 + (yc - r * .7) / 2, 0);
  B.parte(new THREE.CylinderGeometry(rt * 1.04, rt * 1.04, r * .5, 24), MARMORE, 0, yc - r * .2, 0);                // colar
  B.parte(new THREE.TorusGeometry(rt * 1.03, r * .06, 5, 24), CLARO, 0, yc - r * .46, 0, { rx: Math.PI / 2 });
  B.parte(new THREE.CylinderGeometry(rt * 1.3, rt, r * .28, 24), CLARO, 0, yc + r * .18, 0);                         // equino
  const V = r * .56, xv = r * 1.12, yv = yc + r * .1, zv = r * .98;
  for (const s of [-1, 1]) {
    B.parte(new THREE.CylinderGeometry(V * .92, V * .92, zv * 2, 20), MARMORE, s * xv, yv, 0, { rx: Math.PI / 2 }); // rolo lateral
    const pts = []; for (let i = 0; i <= 34; i++) { const a = i / 34 * Math.PI * 4.4, q = V * (1 - .82 * i / 34); pts.push(new THREE.Vector3(-s * Math.sin(a) * q, Math.cos(a) * q, 0)); }
    const voluta = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, r * .075, 4);
    for (const f of [-1, 1]) { B.parte(voluta, CLARO, s * xv, yv, f * zv); B.parte(new THREE.SphereGeometry(r * .13, 8, 6), CLARO, s * xv, yv, f * zv); }
  }
  for (const f of [-1, 1]) B.box(0, yv + V * .78, f * zv * .86, xv * 2, r * .2, r * .3, 0, CLARO);                     // faixa que liga as volutas
  B.box(0, yv + V * .55, 0, xv * 2, r * .3, zv * 1.8, 0, MARMORE);
  B.box(0, h - r * .2, 0, r * 2.9, r * .2, r * 2.5, 0, CLARO);                                                        // ábaco
  return B.mesh();
}
// parede de blocos: de a até b, com a altura permitida em cada ponto; vaos = [[ini, fim, y0, y1]]
function paredeBlocos(B, ao, fixo, a, b, y0, altura, esp, vaos = []) {
  const n = Math.round(H_PAR / FIADA);
  for (let k = 0; k < n; k++) {
    const y = k * FIADA, lb = k === 0 ? 1.8 : 1.2; let s = a - (k % 2 ? lb / 2 : 0);
    for (; s < b - .01; s += lb) {
      let i = Math.max(a, s), f = Math.min(b, s + lb); if (f - i < .05) continue;
      if (y + FIADA > altura((i + f) / 2) + .01) continue;
      const trechos = [[i, f]];
      vaos.forEach(([v0, v1, w0, w1]) => { if (y + .01 < w0 || y + .01 > w1) return; for (let t = trechos.length - 1; t >= 0; t--) { const [p, q] = trechos[t]; if (q <= v0 || p >= v1) continue; trechos.splice(t, 1); if (p < v0) trechos.push([p, v0]); if (q > v1) trechos.push([v1, q]); } });
      trechos.forEach(([p, q]) => {
        if (q - p < .04) return;
        const h = hash2(Math.round(p * 10) + k * 37, Math.round(fixo * 10)), c = new THREE.Color(MARMORE).multiplyScalar(.93 + h * .11).getHex(), e = esp - .02 * (h > .5 ? 1 : 0);
        if (ao === 'x') B.box((p + q) / 2, y0 + y, fixo, q - p, FIADA, esp - .07, 0, SOMBRA); else B.box(fixo, y0 + y, (p + q) / 2, esp - .07, FIADA, q - p, 0, SOMBRA);   // miolo: fecha as juntas
        if (ao === 'x') B.box((p + q) / 2, y0 + y, fixo, q - p - .025, FIADA - .025, e, 0, c); else B.box(fixo, y0 + y, (p + q) / 2, e, FIADA - .025, q - p - .025, 0, c);
      });
    }
  }
}
const pau = (B, a, b, r, cor = MADEIRA) => {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q);
  B.parte(new THREE.CylinderGeometry(r * .9, r, L, 6), cor, A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2, { rx: e.x, ry: e.y, rz: e.z });
};
// andaime encostado numa parede ao longo de x: montantes, travessas, pranchas, diagonais, guarda-corpo e escada
export function andaime(B, x0, x1, z0, z1, y, niveis, fora) {
  const n = Math.max(2, Math.round((x1 - x0) / 1.9)), topo = y + niveis[niveis.length - 1] + 1.1, zf = fora > 0 ? z1 : z0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    for (const z of [z0, z1]) pau(B, [x, y, z], [x + (hash2(i, z * 10) - .5) * .08, topo, z], .07);
    niveis.forEach(h => { pau(B, [x, y + h - .1, z0 - .2], [x, y + h - .1, z1 + .2], .055); B.box(x, y + h - .16, zf, .19, .13, .19, 0, CORDA); });
    if (i < n) { const a = i % 2 ? niveis[0] : 0, xb = x0 + (x1 - x0) * (i + 1) / n; pau(B, [x, y + (i % 2 ? niveis[0] : .1), zf], [xb, y + (i % 2 ? .1 : niveis[0]), zf], .045); if (niveis[1]) pau(B, [x, y + (i % 2 ? niveis[0] : niveis[1]), zf], [xb, y + (i % 2 ? niveis[1] : niveis[0]), zf], .045); }
  }
  niveis.forEach(h => {
    for (const z of [z0, z1]) pau(B, [x0 - .25, y + h - .18, z], [x1 + .25, y + h - .18, z], .055);
    const t = Math.round((z1 - z0) / .3); for (let k = 0; k < t; k++) B.box((x0 + x1) / 2 + (hash2(k, h * 7) - .5) * .25, y + h, z0 + (z1 - z0) * (k + .5) / t, x1 - x0 + .3, .06, (z1 - z0) / t - .03, 0, k % 2 ? TABUA : 0x9b7444);
    pau(B, [x0 - .2, y + h + .85, zf], [x1 + .2, y + h + .85, zf], .04);
  });
  const xe = x0 + .35, hz = niveis[0];   // escada do primeiro nível
  for (const d of [-.22, .22]) pau(B, [xe + d, y, zf + fora * .7], [xe + d, y + hz + .7, zf + fora * .08], .04);
  for (let k = 1; k < 8; k++) { const f = k / 9; pau(B, [xe - .24, y + f * (hz + .7), zf + fora * (.7 - .62 * f)], [xe + .24, y + f * (hz + .7), zf + fora * (.7 - .62 * f)], .025); }
}
function bloco(B, x, y, z, w, h, d, ry, pronto) {   // bloco de mármore; sem terminar, com as saliências de içar
  B.box(x, y, z, w, h, d, ry, pronto ? CLARO : MARMORE);
  if (!pronto) for (const s of [-1, 1]) B.box(x + Math.sin(ry) * s * d / 2, y + h * .42, z + Math.cos(ry) * s * d / 2, .18, .16, .16, ry, SOMBRA);
}

/* ---------- o templo ---------- */
export function construirErecteion(scene, Y) {
  const L = LOC.erechtheion, cx = L.x, cz = L.z, T = Y + PISO, g = new THREE.Group(); g.name = 'Erecteion novo'; g.position.set(cx, 0, cz); scene.add(g);
  const por = (B, nome, oclusor = true) => { const m = B.mesh(); m.name = nome; g.add(m); if (oclusor) OCLUSORES.push(m); return m; };
  const C = new Batch(), S = new Batch(), W = new Batch(), A = new Batch();

  // degraus e pisos
  [[.35, 0, SOMBRA], [.18, .2, 0xcdc4ae], [0, .4, MARMORE]].forEach(([f, y, c]) => {
    C.box((X0 + X1) / 2, Y + y - (y ? 0 : .3), (ZA + ZB) / 2, X1 - X0 + f * 2, y ? .2 : .5, ZB - ZA + f * 2, 0, c);
    C.box((NORTE[0] + NORTE[1]) / 2, Y + y - (y ? 0 : .3), (ZN + ZA) / 2 + .1, NORTE[1] - NORTE[0] + f * 2, y ? .2 : .5, ZA - ZN + .2, 0, c);
  });

  // paredes: prontas junto dos pórticos, em degraus onde a obra continua
  const sul = x => x < -1.6 ? H_PAR : x < 3 ? H_PAR - FIADA * Math.ceil((x + 1.6) * .75) : H_PAR - FIADA * Math.max(0, 4 - Math.floor((x - 3) * 1.4));
  const norte = x => x < -1.8 ? H_PAR : x > 4.9 ? H_PAR : H_PAR - FIADA * (2 + Math.round(2 * Math.abs(Math.sin(x * 1.1))));
  paredeBlocos(C, 'x', ZB - .45, X0 + .2, XE, T, sul, .5);
  paredeBlocos(C, 'x', ZA + .45, X0 + .2, XE, T, norte, .5, [[-7.1, -5.1, 0, 3.9], [1.6, 2.6, 2, 3.4]]);          // porta do pórtico norte e uma janela
  paredeBlocos(C, 'z', XE - .25, ZA + .7, ZB - .7, T, () => H_PAR, .5, [[1.9, 3.9, 0, 3.9]]);                       // porta leste
  paredeBlocos(C, 'z', X0 + .45, ZA + .7, ZB - .7, T, () => 2.9, .5, [[3.3, 4.4, 0, 1.95]]);                        // oeste: parte baixa, com a porta para o Pandroseion
  paredeBlocos(C, 'z', -1.2, ZA + .7, ZB - .7, T, () => 2.5, .4, [[3, 4.4, 0, 2.5]]);                               // parede interna, ainda baixa
  const moldura = (x, z, w, h, ao) => { const e = .7; for (const s of [-1, 1]) C.box(x + (ao ? s * (w / 2 + .12) : 0), T, z + (ao ? 0 : s * (w / 2 + .12)), ao ? .24 : e, h + .1, ao ? e : .24, 0, CLARO); C.box(x, T + h, z, ao ? w + .7 : e + .08, .3, ao ? e + .08 : w + .7, 0, CLARO); };
  moldura(-6.1, ZA + .45, 2, 3.9, true); moldura(XE - .25, 2.9, 2, 3.9, false); moldura(X0 + .45, 3.85, 1.1, 1.95, false);
  // oeste, no alto: quatro meias colunas e o entablamento só de um lado
  C.box(X0 + .45, T + 2.9, (ZA + ZB) / 2, .66, .16, ZB - ZA - .4, 0, CLARO);
  for (let i = 0; i < 4; i++) { const z = ZA + 1.75 + i * 1.57; C.parte(fuste(.2, .23, 2.1), CLARO, X0 + .3, T + 4.1, z); C.box(X0 + .3, T + 5.15, z, .5, .2, .62, 0, CLARO); C.box(X0 + .5, T + 3.06, z, .3, 2.1, .62, 0, MARMORE); }
  for (const z of [ZA + .45, ZB - .45]) C.box(X0 + .45, T + 2.9, z, .62, H_PAR - 2.9, .62, 0, MARMORE);
  C.box(X0 + .45, T + 5.35, ZA + 2.6, .6, .5, 4.6, 0, MARMORE);

  // colunas: seis a leste, quatro a norte (a fileira da frente e uma de cada lado, atrás)
  const modelo = colunaJonica(H_COL, R_COL), onde = [];
  for (let i = 0; i < 6; i++) onde.push([X1 - .62, PISO, ZA + .62 + i * (ZB - ZA - 1.24) / 5, Math.PI / 2]);
  for (let i = 0; i < 4; i++) onde.push([NORTE[0] + .6 + i * (NORTE[1] - NORTE[0] - 1.2) / 3, PISO, ZN + .6, 0]);
  const cols = new THREE.InstancedMesh(modelo.geometry, modelo.material, onde.length), M = new THREE.Matrix4();
  onde.forEach(([x, y, z, r], i) => { M.makeRotationY(r).setPosition(x, Y + y, z); cols.setMatrixAt(i, M); }); cols.frustumCulled = false; cols.name = 'Erecteion: colunas'; g.add(cols);

  // entablamento: arquitrave de três faixas, friso de pedra escura de Elêusis e cornija. As partes sem friso ainda estão em obra
  const viga = (x, z, w, d, y) => { C.box(x, y, z, w, .2, d, 0, MARMORE); C.box(x, y + .2, z, w + .06, .2, d + .06, 0, CLARO); C.box(x, y + .4, z, w + .14, .1, d + .14, 0, MARMORE); };
  const friso = (x, z, w, d, y) => C.box(x, y + .5, z, w - .06, .46, d - .06, 0, CINZA);
  const cornija = (x, z, w, d, y) => { C.box(x, y + .96, z, w + .2, .12, d + .2, 0, CLARO); C.box(x, y + 1.08, z, w + .5, .16, d + .5, 0, MARMORE); };
  const ye = T + H_COL;
  viga(X1 - .62, (ZA + ZB) / 2, .72, ZB - ZA - .3, ye);                                                              // leste: arquitrave inteira
  friso(X1 - .62, ZA + 2.6, .72, 4.8, ye); cornija(X1 - .62, ZA + 1.75, .72, 3.1, ye);                               // friso e cornija só na metade norte
  for (const z of [ZA + .45, ZB - .45]) viga((XE + X1) / 2 - .5, z, X1 - XE - .6, .6, ye);
  for (let i = 0; i < 3; i++) C.box((XE + X1) / 2 - .4, ye + .5, ZA + 1.5 + i * 1.1, X1 - XE - .3, .28, .36, 0, MADEIRA);   // vigas do teto, começadas
  const nx = (NORTE[0] + NORTE[1]) / 2, nw = NORTE[1] - NORTE[0];
  viga(nx, ZN + .6, nw - .3, .72, ye); friso(nx, ZN + .6, nw - .3, .72, ye); cornija(nx, ZN + .6, nw - .3, .72, ye);
  for (const x of [NORTE[0] + .6, NORTE[1] - .6]) { viga(x, (ZN + ZA) / 2 + .6, .72, ZA - ZN - .5, ye); friso(x, (ZN + ZA) / 2 + .6, .72, ZA - ZN - .5, ye); cornija(x, (ZN + ZA) / 2 + .6, .72, ZA - ZN - .5, ye); }
  for (let i = 0; i < 5; i++) C.box(NORTE[0] + 1.3 + i * 1.15, ye + .62, (ZN + ZA) / 2 + .5, .3, .3, ZA - ZN - .6, 0, MARMORE);
  C.box(nx, ye + .92, (ZN + ZA) / 2 + .5, nw - 1, .1, ZA - ZN - .6, 0, SOMBRA);                                      // teto do pórtico norte
  // faixa de coroamento onde as paredes já estão prontas
  C.box(-5.2, T + H_PAR, ZB - .45, 7.2, .2, .62, 0, CLARO); C.box(-5.3, T + H_PAR, ZA + .45, 7, .2, .62, 0, CLARO);

  /* ----- pórtico das Cariátides: pronto ----- */
  const sx = (SUL[0] + SUL[1]) / 2, sw = SUL[1] - SUL[0], sz = (ZB + ZS) / 2, sd = ZS - ZB;
  S.box(sx, Y - .3, sz, sw + .4, .5, sd + .4, 0, SOMBRA); S.box(sx, Y + .2, sz, sw + .16, .2, sd + .16, 0, CLARO);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) {   // parapeito de blocos grandes
    const w = sw / 5, h = .5; S.box(SUL[0] + w * (i + .5), Y + .4 + k * h, ZS - .25, w - .02, h - .02, .5, 0, (i + k) % 2 ? MARMORE : CLARO);
    if (i < 3) for (const x of [SUL[0] + .25, SUL[1] - .25]) S.box(x, Y + .4 + k * h, ZB + .4 + i * .85, .5, h - .02, .83, 0, (i + k) % 2 ? CLARO : MARMORE);
  }
  S.box(sx, Y + .4, sz, sw - .9, .5, sd - .5, 0, SOMBRA);
  S.box(sx, Y + 1.4, sz, sw + .1, .1, sd + .1, 0, CLARO); S.box(sx, Y + 1.5, sz, sw + .2, .1, sd + .2, 0, MARMORE);    // peitoril moldurado
  const yt = Y + PARAPEITO + H_KORE, aro = (f, y, h, c) => S.box(sx, yt + y, sz, sw + f * 2, h, sd + f * 2, 0, c);
  aro(-.16, 0, .14, MARMORE); aro(-.1, .14, .14, CLARO); aro(-.04, .28, .12, MARMORE); aro(.08, .5, .1, CLARO); aro(.2, .6, .16, MARMORE); aro(.1, .76, .08, CLARO);
  for (let i = 0; i < 34; i++) S.box(SUL[0] - .02 + (sw + .04) * (i + .5) / 34, yt + .4, ZS - .02, .1, .1, .14, 0, CLARO);  // dentículos
  for (let i = 0; i < 15; i++) for (const s of [0, 1]) S.box(SUL[s], yt + .4, ZB + .1 + (sd - .1) * (i + .5) / 15, .14, .1, .1, 0, CLARO);
  S.box(sx, yt + .38, sz, sw - .2, .14, sd - .2, 0, SOMBRA);
  for (let i = 0; i < 17; i++) S.parte(new THREE.CylinderGeometry(.065, .065, .03, 10), CLARO, SUL[0] + .25 + (sw - .5) * i / 16, yt + .21, ZS + .11, { rx: Math.PI / 2 });   // rosetas
  const kores = [];   // quatro na frente e duas atrás; a perna que sustenta o peso é sempre a de fora, por isso metade é espelhada
  for (let i = 0; i < 4; i++) kores.push([SUL[0] + .5 + i * (sw - 1) / 3, ZS - .5, i > 1]);
  kores.push([SUL[0] + .5, ZS - 1.85, false], [SUL[1] - .5, ZS - 1.85, true]);
  carregarGLBLocal('modelos/acropole/erecteion-cariatide.glb').then(({ scene: m }) => {
    let o = null; m.traverse(c => { if (c.isMesh && !o) o = c; });
    const v = o.material; v.map.encoding = THREE.LinearEncoding; v.map.anisotropy = 4;
    const mat = new THREE.MeshPhongMaterial({ map: v.map, normalMap: v.normalMap, shininess: 8, specular: 0x111111, emissive: 0x1c1a16, emissiveMap: v.map });
    for (const esp of [false, true]) {   // a malha espelhada vai inteira com escala negativa: o motor acerta o lado das faces
      const l = kores.filter(k => k[2] === esp), im = new THREE.InstancedMesh(o.geometry, mat, l.length), q = new THREE.Quaternion(), s = new THREE.Vector3(H_KORE, H_KORE, H_KORE);
      l.forEach(([x, z], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(esp ? -x : x, Y + PARAPEITO, z), q, s)));
      if (esp) im.scale.x = -1; im.frustumCulled = false; im.name = 'Cariátides'; g.add(im);
    }
  }).catch(e => {
    console.warn('Cariátides não carregadas; ficam pilares simples:', e); const R = new Batch();
    kores.forEach(([x, z]) => R.box(x, Y + PARAPEITO, z, .45, H_KORE, .45, 0, CLARO)); g.add(R.mesh());
  });

  /* ----- a obra ----- */
  andaime(A, -1.2, 5.6, ZB + .25, ZB + 1.5, Y, [2.3, 4.5], 1);          // sul, ao lado das Cariátides
  andaime(A, -1.4, 5.4, ZA - 1.65, ZA - .4, Y, [2.3, 4.5], -1);         // norte
  andaime(A, -.4, 5.4, ZA + 1, ZA + 2.1, T, [2.5, 4.4], 1);             // por dentro
  // guindaste: duas pernas, roldana e um bloco suspenso sobre a parede norte
  const gx = 2.2, gz = ZA - 2.6, ponta = [gx, Y + 10, ZA - .2];
  for (const s of [-1, 1]) pau(A, [gx + s * 1.3, Y, gz], ponta, .13);
  pau(A, [gx - .75, Y + 4.2, gz + 1], [gx + .75, Y + 4.2, gz + 1], .08); A.parte(new THREE.CylinderGeometry(.16, .16, 2, 8), TABUA, gx, Y + 1.5, gz + .4, { rz: Math.PI / 2 });
  for (const s of [-1, 1]) pau(A, [gx + s * .9, Y + 1.5, gz + .1], [gx + s * .9, Y + 1.5, gz + .7], .03);
  pau(A, ponta, [gx, Y + 1.6, gz + .4], .025, CORDA); pau(A, [ponta[0], ponta[1], ponta[2]], [gx, Y + 7.7, ZA + .3], .025, CORDA);
  A.parte(new THREE.CylinderGeometry(.2, .2, .14, 12), 0x5a4026, gx, Y + 9.75, ZA - .15, { rx: 0, rz: Math.PI / 2 });
  for (const [a, b] of [[-.5, 0], [.5, 0]]) pau(A, [gx, Y + 7.7, ZA + .3], [gx + a, Y + 7.1, ZA + .3 + b], .025, CORDA);
  bloco(W, gx, Y + 6.6, ZA + .3, 1.2, .5, .6, 0, false);
  // blocos dentro e fora, bancada e ferramentas
  [[3.4, 1.9, 1.2, .6, .7, .2], [4.6, 4.9, 1.1, .5, .7, -.3], [1, 5.3, 1.3, .55, .7, .05], [-3.4, 1.2, 1.2, .5, .8, .4]].forEach(([x, z, w, h, d, r]) => bloco(W, x, T, z, w, h, d, r, false));
  for (const [x, z, pilha] of [[7.8, ZB + 1.6, 2], [4.6, ZB + 2.9, 1], [6.4, ZA - 2.4, 2], [-.8, ZA - 2.7, 1]]) for (let k = 0; k < pilha; k++) { bloco(W, x + k * .12, Y + k * .56, z, 1.3 - k * .2, .55, .8, .12 - k * .2, k === 1); if (!k) addOBB(cx + x, cz + z, .65, .42, .12, 'erecteion-bloco'); }
  const tambor = new THREE.CylinderGeometry(.36, .36, .7, 20); W.parte(tambor, MARMORE, 6.3, Y + .36, ZB + 2.3, { rx: Math.PI / 2, rz: .4 }); addCirc(cx + 6.3, cz + ZB + 2.3, .5, 'erecteion-bloco');
  A.box(-4.4, T + .78, 4.4, 1.9, .08, .8, .1, TABUA); for (const x of [-5.1, -3.7]) for (const z of [4.1, 4.7]) pau(A, [x, T, z], [x * .98 - .08, T + .78, z], .04);
  for (const [x, z, r] of [[2.2, ZB + 2.4, .4], [3.4, ZB + 2.5, -.5], [2.8, ZB + 2.9, 1.1]]) W.parte(new THREE.TetrahedronGeometry(.14, 0), CLARO, x, Y + .05, z, { ry: r });   // lascas

  por(C, 'Erecteion: paredes e entablamento'); por(S, 'Erecteion: pórtico das Cariátides'); por(W, 'Erecteion: blocos', false); por(A, 'Erecteion: andaimes', false);
  const piso = new Batch(); piso.box((X0 + XE) / 2, T, (ZA + ZB) / 2, XE - X0 - .6, .03, ZB - ZA - .8, 0, 0xc9bda1); por(piso, 'Erecteion: chão', false);

  // operários nos andaimes
  for (const [x, z, y, olhar, tunic] of [[2.9, ZB + .9, 2.36, Math.PI, 0x985c44], [4.5, ZB + .9, 4.56, Math.PI, 0x8a7a62], [3.4, ZA - 1.05, 4.56, 0, 0x76764f]]) {
    const f = criarFigura({ tunic, short: true, beard: hash2(x, z) > .4 }); f.g.position.set(cx + x, Y + y, cz + z); f.g.rotation.y = olhar; scene.add(f.g);
    f.x = cx + x; f.z = cz + z; f.tarefa = t => { f.arms[1].rotation.x = -1.4 + Math.sin(t * 6 + x) * .4; f.arms[0].rotation.x = -1.1; }; registrarNpc(f);
  }

  // colisões: o prédio e os andaimes são sólidos
  addOBB(cx, cz + (ZA + ZB) / 2, (X1 - X0) / 2 + .35, (ZB - ZA) / 2 + .35, 0, 'erechtheion');
  addOBB(cx + nx, cz + (ZN + ZA) / 2, nw / 2 + .35, (ZA - ZN) / 2 + .1, 0, 'erechtheion');
  addOBB(cx + sx, cz + sz, sw / 2 + .2, sd / 2 + .2, 0, 'erechtheion');
  addOBB(cx + 2.2, cz + ZB + .95, 3.6, .75, 0, 'erecteion-andaime'); addOBB(cx + 2, cz + ZA - 1.6, 3.6, 1.3, 0, 'erecteion-andaime');
}

/* ---------- Pandroseion: recinto mais antigo, a oeste, com a oliveira sagrada. Mesmas medidas e mesmo portão de antes ---------- */
export function construirPandroseion(scene, Y, muro) {
  const L = LOC.sacred_olive, r = 3.2, B = new Batch(), PEDRA = [0xcdbf9f, 0xc4b594, 0xd6caae];
  const lado = (x0, z0, x1, z1) => {
    muro(x0, z0, x1, z1);
    const c = Math.hypot(x1 - x0, z1 - z0), ao = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let k = 0; k < 4; k++) { const n = Math.max(1, Math.round(c / .95)); for (let i = 0; i < n; i++) { const f = (i + .5) / n, w = c / n - .03; B.box(x0 + (x1 - x0) * f, Y + k * .36, z0 + (z1 - z0) * f, ao ? w : .5, .34, ao ? .5 : w, 0, PEDRA[Math.floor(hash2(i * 3 + k * 11, Math.round(x0 + z0)) * 3)]); } }
    B.box((x0 + x1) / 2, Y + 1.44, (z0 + z1) / 2, ao ? c + .1 : .62, .12, ao ? .62 : c + .1, 0, 0xddd3ba);
  };
  const a = L.x - r, b = L.x + r, c = L.z - r, d = L.z + r;
  lado(a, c, b, c); lado(a, c, a, d); lado(b, c, b, d); lado(a, d, L.x - 1.2, d); lado(L.x + 1.2, d, b, d);
  for (const s of [-1, 1]) B.box(L.x + s * 1.35, Y, d, .42, 2.3, .6, 0, 0xe2dac6);
  B.box(L.x, Y + 2.3, d, 3.4, .3, .7, 0, 0xe2dac6);                                        // verga do portão
  B.box(L.x - 2.2, Y, L.z + 1.6, .9, .75, .6, 0, 0xd6caae); B.box(L.x - 2.2, Y + .75, L.z + 1.6, 1.05, .12, .74, 0, 0xe2dac6);   // pequeno altar
  const m = B.mesh(); m.name = 'Pandroseion'; scene.add(m);
  addCirc(L.x, L.z, 1.3, 'sacred_olive');
  return carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => plantar(scene, gl, [[L.x, L.z, 1, .7, Y]], 5.2, 0x10160a));
}
