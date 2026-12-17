// Tólos (sede dos prítanes), segundo docs/referencia/"Reconstrução do Tólos de Atenas em 415 a.C.png" (D-096).
// Planta C v1.6: Ø 12 u em (−64, −3). Entrada simples a LESTE, seis colunas internas, mesas junto da parede, estante a oeste,
// balança a norte, cobertura cônica de telhas com vigas de madeira. Cobertura e mobiliário são hipotéticos (como na prancha).
// Ângulos: a partir do leste, girando para o norte. Mundo: x = L.x + r·cos a; z = L.z − r·sen a.
import { LOC } from './planta.js';
import { addOBB, addCirc, groundY, OCLUSORES } from './colisao.js';
import { novaObra, telhas, salao, vestir, ACABAMENTOS, COR } from './agora-obra.js';

const G = Math.PI / 180;
const MAD = 0x5e3c22, MAD_CLARA = 0x7a5432;   // madeira mais escura que a da Ágora, como na prancha
export const RAIO_PAREDE = 5.62;          // meio da parede (colisão)
export const VAO = .85;                   // meia largura livre da porta (Nikos tem 1,1 u)
const R0 = 5.4, R1 = 5.86;                // parede: face de dentro e de fora
const BEIRAL = 4.2, APICE = 6.55;         // altura da parede (prancha: ~4,0–4,5) e do alto da cobertura
const R_COL = 2.85;                       // círculo das seis colunas
const TOM = { reboco: 0xe9d6b2, ocre: 0x9c3b2a, pedra: 0xcdc3ac, pedraEsc: 0xaca188, terra: 0xb4a07c };
const MESAS = [139, 217, 270, 40, -40];   // planta da prancha (36° → 40°: folga na porta); as três primeiras têm gente

// ruído suave e fixo (manchas do reboco e da faixa descascada)
const ruido = (x, y) => (Math.sin(x * 2.3 + y * 1.7) + Math.sin(x * 5.1 - y * 3.9) + Math.sin(x * 11.7 + y * 8.3)) / 3;

/* ---------- peças curvas: arco de parede com UV cilíndrica e cor por vértice ---------- */
function curvas() {
  const lotes = {};
  const L = k => lotes[k] || (lotes[k] = { p: [], n: [], c: [], uv: [] });
  const cor = new THREE.Color();
  function quad(k, pts, nrm, uvs, cores) {   // 4 cantos em ordem; acerta o sentido pela normal
    const [a, b, c] = pts, ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
    const s = (ab[1] * ac[2] - ab[2] * ac[1]) * nrm[0][0] + (ab[2] * ac[0] - ab[0] * ac[2]) * nrm[0][1] + (ab[0] * ac[1] - ab[1] * ac[0]) * nrm[0][2];
    const o = L(k), ordem = s >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of ordem) { o.p.push(...pts[i]); o.n.push(...nrm[i]); cor.set(cores[i]); o.c.push(cor.r, cor.g, cor.b); o.uv.push(...uvs[i]); }
  }
  return {
    // arco em volta de (cx, cz): raios r0 < r1, alturas ya < yb, ângulos a0 < a1 (rad); tom(a, y) → cor
    arco(k, cx, cz, r0, r1, ya, yb, a0, a1, tom, { da = 3 * G, dy = 9, fora = true, dentro = true, topo = true, pontas = true } = {}) {
      const esc = ACABAMENTOS[k].escala, na = Math.max(1, Math.ceil((a1 - a0) / da)), ny = Math.max(1, Math.ceil((yb - ya) / dy));
      const P3 = (r, a, y) => [cx + r * Math.cos(a), y, cz - r * Math.sin(a)];
      const t = typeof tom === 'function' ? tom : () => tom;
      for (let i = 0; i < na; i++) {
        const b0 = a0 + (a1 - a0) * i / na, b1 = a0 + (a1 - a0) * (i + 1) / na;
        for (let j = 0; j < ny; j++) {
          const y0 = ya + (yb - ya) * j / ny, y1 = ya + (yb - ya) * (j + 1) / ny;
          for (const [r, s, on] of [[r1, 1, fora], [r0, -1, dentro]]) {
            if (!on) continue;
            const n = a => [s * Math.cos(a), 0, -s * Math.sin(a)];
            quad(k, [P3(r, b0, y0), P3(r, b1, y0), P3(r, b1, y1), P3(r, b0, y1)], [n(b0), n(b1), n(b1), n(b0)],
              [[b0 * r / esc, y0 / esc], [b1 * r / esc, y0 / esc], [b1 * r / esc, y1 / esc], [b0 * r / esc, y1 / esc]],
              [t(b0, y0), t(b1, y0), t(b1, y1), t(b0, y1)]);
          }
        }
        if (topo) {
          const up = [0, 1, 0], c = t((b0 + b1) / 2, yb);
          quad(k, [P3(r0, b0, yb), P3(r1, b0, yb), P3(r1, b1, yb), P3(r0, b1, yb)], [up, up, up, up],
            [[b0 * r0 / esc, 0], [b0 * r1 / esc, (r1 - r0) / esc], [b1 * r1 / esc, (r1 - r0) / esc], [b1 * r0 / esc, 0]], [c, c, c, c]);
        }
      }
      if (pontas) for (const [a, s] of [[a0, -1], [a1, 1]]) {
        const n = [-s * Math.sin(a), 0, -s * Math.cos(a)], c = t(a, (ya + yb) / 2);
        quad(k, [P3(r0, a, ya), P3(r1, a, ya), P3(r1, a, yb), P3(r0, a, yb)], [n, n, n, n],
          [[0, ya / esc], [(r1 - r0) / esc, ya / esc], [(r1 - r0) / esc, yb / esc], [0, yb / esc]], [c, c, c, c]);
      }
    },
    fechar(scene, nome, { oclui = true } = {}) {
      return Object.entries(lotes).map(([k, o]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: ACABAMENTOS[k].luz }));
        m.name = `${nome}-${k}`; vestir(m.material, ACABAMENTOS[k].mapa); scene.add(m);
        if (oclui) OCLUSORES.push(m);
        return m;
      });
    }
  };
}
const mistura = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
// fiada de blocos de pedra em arco, com junta aparente e tom variado
function fiada(C, cx, cz, r0, r1, ya, yb, a0, a1, n) {
  const passo = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const t = TOM.pedra, v = ruido(i * 1.9, ya * 7 + i);
    C.arco('liso', cx, cz, r0, r1, ya, yb, a0 + i * passo + .004, a0 + (i + 1) * passo - .004, mistura(t, v > 0 ? COR.branco : TOM.pedraEsc, Math.abs(v)));
  }
}

// vaso de barro torneado (pé em y)
const PERFIL = [[0, 0], [.55, 0], [.85, .18], [1, .45], [.82, .72], [.45, .86], [.42, .94], [.55, 1], [.4, 1], [0, .96]];
export function vaso(obra, x, y, z, raio, alt, cor = COR.barro) {
  obra.parte('liso', new THREE.LatheGeometry(PERFIL.map(([r, h]) => new THREE.Vector2(r * raio, h * alt)), 10), cor, x, y, z);
}

export function montarTolos(scene, AGORA) {
  const { x: X, z: Z } = LOC.tholos, y0 = groundY(X, Z), Y = y => y0 + y;
  const pos = (a, r) => [X + r * Math.cos(a * G), Z - r * Math.sin(a * G)];
  const C = curvas(), O = novaObra(), M = novaObra(), S = novaObra();   // C: paredes; O: moldura da porta; S: piso e colunas (os três seguram a câmera); M: móveis

  /* ---------- base de dois degraus, piso ---------- */
  const gDegrau = Math.asin((VAO + .3) / 6.05);
  fiada(C, X, Z, 5.95, 6.27, Y(-.3), Y(.12), 0, Math.PI * 2, 40);                            // degrau de baixo
  fiada(C, X, Z, R0 + .1, 6.02, Y(-.3), Y(.55), gDegrau, Math.PI * 2 - gDegrau, 44);              // embasamento, interrompido na porta
  { const piso = new THREE.CircleGeometry(5.95, 48).rotateX(-Math.PI / 2); S.parte('liso', piso, TOM.terra, X, Y(.045), Z); }
  O.cx('liso', X + R0 - .1, X + 6.05, Y(-.2), Y(.06), Z - VAO, Z + VAO, TOM.pedra);         // soleira
  O.cx('liso', X + 6.05, X + 6.75, Y(-.2), Y(.1), Z - 1.35, Z + 1.35, TOM.pedraEsc);        // laje diante da porta

  /* ---------- parede: faixa ocre, reboco, friso de pedra; vão a leste ---------- */
  const gv = Math.asin((VAO + .3) / R1);
  const faixa = (a, y) => mistura(TOM.ocre, TOM.reboco, ruido(a * 17, y * 9) > .55 ? .45 : Math.max(0, ruido(a * 6, y * 4)) * .12);
  const reboco = (a, y) => mistura(TOM.reboco, ruido(a * 9, y * 2.3) > 0 ? 0xf6ead0 : 0xd6bd92, Math.abs(ruido(a * 9, y * 2.3)) * .45);
  C.arco('reboco', X, Z, R0, R1 + .02, Y(-.05), Y(1.3), gv, Math.PI * 2 - gv, faixa, { dy: .22, da: 2.5 * G });
  C.arco('reboco', X, Z, R0, R1, Y(1.3), Y(3.15), gv, Math.PI * 2 - gv, reboco, { dy: .46 });
  C.arco('reboco', X, Z, R0, R1, Y(3.15), Y(3.92), 0, Math.PI * 2, reboco, { dy: .4, pontas: false });   // passa por cima da porta
  fiada(C, X, Z, R0 - .02, R1 + .1, Y(3.92), Y(BEIRAL), 0, Math.PI * 2, 48);

  // moldura de pedra: três blocos de cada lado e a verga
  for (const s of [-1, 1]) for (const [ya, yb] of [[0, .95], [.97, 1.9], [1.92, 2.8]]) O.box('liso', X + (R0 + 6.08) / 2, Y(ya), Z + s * (VAO + .17), 6.12 - R0 + .04, yb - ya, .34, TOM.pedra);
  O.cx('liso', X + R0 - .06, X + 6.18, Y(2.8), Y(3.18), Z - VAO - .52, Z + VAO + .52, TOM.pedra);

  /* ---------- seis colunas lisas (seguram a câmera, como as paredes) ---------- */
  const pedraCol = 0xf0e6d0;
  for (let i = 0; i < 6; i++) {
    const [x, z] = pos(i * 60, R_COL);
    S.box('liso', x, Y(0), z, .82, .1, .82, TOM.pedra);
    S.cil('liso', x, Y(.1), z, .36, .38, .14, pedraCol, 20);
    S.cil('liso', x, Y(.24), z, .26, .31, 3.3, pedraCol, 20);
    S.cil('liso', x, Y(3.54), z, .4, .27, .17, pedraCol, 20);
    S.box('liso', x, Y(3.71), z, .84, .13, .84, pedraCol);
    addCirc(x, z, .3, 'tolos-coluna');
  }
  // anel de madeira sobre as colunas e frechal no alto da parede
  const A = curvas();
  A.arco('madeira', X, Z, R_COL - .22, R_COL + .22, Y(3.84), Y(4.2), 0, Math.PI * 2, 0x7f5a36, { pontas: false, da: 5 * G });
  C.arco('madeira', X, Z, 5.22, R0 + .02, Y(3.66), Y(3.92), 0, Math.PI * 2, 0x74502f, { pontas: false, fora: false, da: 5 * G });

  /* ---------- mesas, banquinhos e comida ---------- */
  const lugares = [], baixo = [-1e9, y0 + 1.1];   // móveis baixos: barram Nikos, não a câmera que passa por cima
  const banco = (x, z, giro) => {
    M.box('madeira', x, Y(.46), z, .44, .08, .44, MAD_CLARA, giro);
    for (const [a, b] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16]]) M.box('madeira', x + a * Math.cos(giro) + b * Math.sin(giro), Y(.04), z - a * Math.sin(giro) + b * Math.cos(giro), .07, .43, .07, MAD, giro);
    addCirc(x, z, .26, 'tolos-banco', baixo);
  };
  MESAS.forEach((a, i) => {
    const rad = a * G, [mx, mz] = pos(a, 4.2), giro = rad + Math.PI / 2;            // lado comprido acompanha a parede
    const t = [-Math.sin(rad), -Math.cos(rad)], r = [Math.cos(rad), -Math.sin(rad)];   // tangente e radial (mundo)
    const P2 = (u, v) => [mx + t[0] * u + r[0] * v, mz + t[1] * u + r[1] * v];
    M.box('madeira', mx, Y(.8), mz, 1.55, .09, .82, MAD_CLARA, giro);
    for (const [u, v] of [[-.66, -.3], [.66, -.3], [-.66, .3], [.66, .3]]) { const [x, z] = P2(u, v); M.box('madeira', x, Y(.04), z, .1, .76, .1, MAD, giro); }
    addOBB(mx, mz, .41, .78, -rad, 'tolos-mesa', baixo);   // ang: o eixo x da caixa aponta para fora
    // pratos, pães, queijo, azeitonas, taças e um jarro
    for (const u of [-.45, .4]) { const [x, z] = P2(u, .05); M.cil('liso', x, Y(.89), z, .2, .16, .03, 0xc9a070, 12); M.parte('liso', new THREE.SphereGeometry(.13, 8, 5), 0xc48e4c, x, Y(.96), z, { sy: .55 }); }
    { const [x, z] = P2(0, -.15); M.cil('liso', x, Y(.89), z, .13, .13, .09, 0xf1e7c2, 10); }
    for (let k = 0; k < 7; k++) { const [x, z] = P2(.06 + Math.cos(k * 2.4) * .12, .22 + Math.sin(k * 2.4) * .09); M.parte('liso', new THREE.SphereGeometry(.035, 5, 4), 0x4b5a2a, x, Y(.92), z); }
    for (const u of [-.18, .66]) { const [x, z] = P2(u, -.22); M.cil('liso', x, Y(.89), z, .07, .045, .13, 0x6a3a28, 8); }
    { const [x, z] = P2(-.64, -.18); vaso(M, x, Y(.89), z, .11, .27); }
    // banquinhos nas pontas (e um atrás, na primeira mesa): quem come senta neles
    // nas mesas vazias junto da porta, um banquinho só, do lado de dentro (a entrada fica livre)
    const assentos = i < 3 ? [P2(-1.08, 0), P2(1.08, 0)] : [P2(a > 0 ? 1.08 : -1.08, 0)];
    if (i === 0) assentos.push(P2(0, .78));
    assentos.forEach(([x, z]) => { banco(x, z, giro); if (i < 3) lugares.push({ x, z, yaw: Math.atan2(mx - x, mz - z) }); });
  });

  /* ---------- oeste: estante dos recipientes oficiais ---------- */
  {
    const xf = X - 5.12;
    for (const s of [-1, 1]) for (const d of [-.2, .2]) M.box('madeira', xf + d, Y(.04), Z + s * 1.12, .09, 2.5, .09, MAD);
    for (const h of [.5, 1.15, 1.8, 2.45]) M.box('madeira', xf, Y(h), Z, .52, .07, 2.32, MAD_CLARA);
    for (const [h, n, raio, alt] of [[.57, 4, .2, .42], [1.22, 6, .15, .42], [1.87, 5, .17, .34], [2.52, 6, .12, .22]])
      for (let k = 0; k < n; k++) vaso(M, xf, Y(h), Z - .95 + k * 1.9 / (n - 1), raio, alt * (k % 3 ? 1 : .82), k % 2 ? COR.barro : 0x9a5530);
    addOBB(xf, Z, .3, 1.2, 0, 'tolos-estante');
    for (const s of [-1, 1]) { const x = X - 4.95, z = Z + s * 1.55; vaso(M, x, Y(.04), z, .27, .62); addCirc(x, z, .28, 'tolos-anfora', baixo); }
  }
  /* ---------- norte: balança de parede, mesa dos pesos e ânforas ---------- */
  {
    const zf = Z - 5.0, ym = Y(2.75);
    M.box('madeira', X, Y(.78), zf, 1.7, .08, .55, MAD_CLARA); M.box('madeira', X, Y(.3), zf, 1.6, .06, .48, MAD);
    for (const s of [-1, 1]) for (const d of [-.2, .2]) M.box('madeira', X + s * .78, Y(.04), zf + d, .08, .76, .08, MAD);
    for (let k = 0; k < 6; k++) M.cil('liso', X - .65 + k * .26, Y(.86), zf, .05 + k % 3 * .022, .06 + k % 3 * .022, .11 + k % 3 * .05, k % 2 ? 0xd8d2c2 : COR.bronze, 10);
    for (const s of [-1, 1]) vaso(M, X + s * .45, Y(.36), zf, .15, .3);
    M.box('madeira', X, ym - .72, zf - .28, .09, .95, .08, MAD);   // haste presa na parede
    M.box('liso', X, ym, zf - .18, 1.5, .06, .06, 0x3d3226);
    for (const s of [-1, 1]) {
      const px = X + s * .68;
      for (const d of [-.22, .22]) M.viga('liso', [px, ym, zf - .18], [px + d, ym - .85, zf - .18], .018, 0x3d3226);
      M.cil('liso', px, ym - .92, zf - .18, .27, .17, .09, COR.bronze, 14);
    }
    addOBB(X, zf, .9, .3, 0, 'tolos-balanca', [-1e9, y0 + 3]);
    for (const s of [-1, 1]) { const x = X + s * 1.3, z = Z - 4.85; vaso(M, x, Y(.04), z, .3, .72); addCirc(x, z, .31, 'tolos-anfora', baixo); }
  }
  // cesto de vime perto da mesa de sudoeste
  { const [x, z] = pos(198, 4.25); M.cil('liso', x, Y(.04), z, .28, .22, .5, 0xb08c52, 14); for (const h of [.14, .3, .46]) M.cil('liso', x, Y(h), z, .29, .29, .045, 0x8a6a3a, 14); addCirc(x, z, .28, 'tolos-cesto', baixo); }

  /* ---------- colisões: parede em pedaços, moldura da porta ---------- */
  const gc = Math.asin((VAO + .34) / RAIO_PAREDE), N = 30;
  for (let i = 0; i < N; i++) {
    const a0 = gc + (Math.PI * 2 - 2 * gc) * i / N, a1 = gc + (Math.PI * 2 - 2 * gc) * (i + 1) / N;
    const x0 = X + RAIO_PAREDE * Math.cos(a0), z0 = Z - RAIO_PAREDE * Math.sin(a0), x1 = X + RAIO_PAREDE * Math.cos(a1), z1 = Z - RAIO_PAREDE * Math.sin(a1);
    addOBB((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + .08, .3, Math.atan2(z1 - z0, x1 - x0), 'tolos-parede');
  }
  for (const s of [-1, 1]) addOBB(X + 5.75, Z + s * (VAO + .2), .37, .2, 0, 'tolos-parede');

  C.fechar(scene, 'tolos'); A.fechar(scene, 'tolos-sala-anel'); O.fechar(scene, 'tolos-porta'); S.fechar(scene, 'tolos-sala'); M.fechar(scene, 'tolos-moveis', { oclui: false });
  cobertura(scene, AGORA, X, y0, Z);
  entorno(scene, X, y0, Z);

  // com Nikos dentro, a câmera chega mais perto e mais baixa, sob as vigas
  salao({ x: X, z: Z, r: R0 + .1, cam: { dist: 3.6, pitch: .3 } });
  AGORA.entradas.tolos = {
    fora: [X + 8.7, Z], porta: [X + RAIO_PAREDE, Z], dentro: [X + .4, Z], passo: [X + 2.75, Z - 1.25],
    mesa: pos(MESAS[0], 4.2), ry: Math.PI / 2, R: RAIO_PAREDE
  };
  AGORA.predios.tolos = { x: X, z: Z, w: 12, d: 12 };
  return { lugares, y0 };
}

/* ---------- cobertura cônica: telhas em fiadas radiais, forro e caibros de madeira, capitel no alto ---------- */
function cobertura(scene, AGORA, X, y0, Z) {
  const RT = 6.5, ye = y0 + BEIRAL - .06, ya = y0 + APICE, N = 64;
  const aguas = [], ponta = (a, r, y) => [X + r * Math.cos(a), y, Z - r * Math.sin(a)];
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
    aguas.push([[X, ya, Z], [X, ya, Z], ponta(a0, RT, ye), ponta(a1, RT, ye)]);
  }
  const t = telhas(scene, 'tolos', aguas);
  const O = novaObra();
  const forro = new THREE.ConeGeometry(RT - .12, APICE - BEIRAL - .08, 48, 1, true);
  O.parte('madeira', forro, 0x664025, X, (ye + ya) / 2 - .1, Z);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    O.viga('madeira', ponta(a, 5.75, y0 + BEIRAL - .03), ponta(a, .3, y0 + APICE - .42), .15, 0x86603a);
  }
  for (let i = 0; i < 6; i++) { const [x, , z] = ponta(i / 6 * Math.PI * 2, R_COL, 0); O.box('madeira', x, y0 + 4.18, z, .2, 1.02, .2, 0x8a5a2e); }
  // pontas das fiadas no beiral e o remate do alto
  for (let i = 0; i < N; i++) {
    const a = (i + .25) / N * Math.PI * 2, g = new THREE.CylinderGeometry(.11, .11, .1, 8).rotateZ(Math.PI / 2);
    O.parte('liso', g, i % 3 ? 0xb8603c : 0xa95232, ...ponta(a, RT + .02, ye + .08), { ry: a });
  }
  O.cil('liso', X, ya - .1, Z, .22, .42, .24, 0xb8603c, 16);
  O.parte('liso', new THREE.SphereGeometry(.2, 12, 8), 0xc06a44, X, ya + .2, Z, { sy: .8 });
  const fina = O.fechar(scene, 'tolos-cobertura', { oclui: false });
  // o forro segura a câmera: dentro da sala ela não atravessa o telhado
  OCLUSORES.push(...fina.filter(m => m.name.endsWith('madeira')));
  AGORA.telhados.push({ id: 'tolos', opacidade: .12, mesh: t, materiais: [t, ...fina].map(m => m.material), x0: X - R1, x1: X + R1, z0: Z - R1, z1: Z + R1, tetoY: y0 + APICE - .4 });
}

/* ---------- mato e pedrinhas ao redor, duas oliveiras a oeste (como nas vistas da prancha); a porta fica limpa ---------- */
function entorno(scene, X, y0, Z) {
  const O = novaObra();
  for (let i = 0; i < 70; i++) {
    const a = i * 2.399, r = 6.45 + (i * 7 % 11) * .2, x = X + r * Math.cos(a), z = Z - r * Math.sin(a);
    if (x > X + 3 && Math.abs(z - Z) < 2.4) continue;
    if (i % 3) for (let k = 0; k < 5; k++) O.parte('liso', new THREE.ConeGeometry(.028, .17 + k % 3 * .05, 4), k % 2 ? 0x7d8a45 : 0x929a52, x + Math.cos(k * 1.26) * .08, y0 + .08, z + Math.sin(k * 1.26) * .08, { rz: Math.cos(k * 1.26) * .35, rx: -Math.sin(k * 1.26) * .35 });
    else O.parte('liso', new THREE.DodecahedronGeometry(.12 + i % 4 * .03, 0), 0xb9ac90, x, y0 + .04, z, { sy: .5, ry: a });
  }
  O.fechar(scene, 'tolos-entorno', { oclui: false });
}

export function oliveirasTolos(carregarGLBLocal, scene) {
  const { x: X, z: Z } = LOC.tholos;
  carregarGLBLocal('./modelos/0ad/flora-trees-olive.glb').then(({ scene: src }) => {
    const caixa = new THREE.Box3().setFromObject(src), c = caixa.getCenter(new THREE.Vector3());
    for (const [px, pz, alt] of [[X - 7.4, Z - 4.2, 5.2], [X - 6.6, Z + 6.2, 4.6]]) {
      const g = new THREE.Group(), o = src.clone(true);
      o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive?.setHex(0x26301a); } });
      o.position.set(-c.x, -caixa.min.y, -c.z); g.add(o);
      g.position.set(px, groundY(px, pz), pz); g.scale.setScalar(alt / (caixa.max.y - caixa.min.y)); g.rotation.y = px; g.name = 'tolos-oliveira'; scene.add(g);
      addCirc(px, pz, .35, 'tolos-oliveira');
    }
  }).catch(e => console.warn('Oliveiras do Tólos:', e.message));
}
