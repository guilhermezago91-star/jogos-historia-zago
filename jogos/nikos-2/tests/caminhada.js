// Caminhada pelos lugares da D-174 a D-183: Nikos anda até cada ponto; anota onde prende, o que atravessa, paredes invisíveis e câmera atrás de parede.
// Uso, com o jogo aberto em #teste: (await import('/jogos/nikos-2/tests/caminhada.js')).rodar(['odeao'])  — sem lista, faz todos.
const k = Math.SQRT1_2, uv = (u, v) => [-252 + k * (u + v), 204 + k * (u - v)], espera = ms => new Promise(r => setTimeout(r, ms));
export const LUGARES = () => {
  const c = id => { const q = window.__nikos2.CARTOES.find(q => q.id === id); return [q.x, q.z]; }, t = c('s_teseion'), T = [t[0] - 2.3, t[1] - 3.9], p = c('s_pandemos'), n = c('s_ninfa');
  return {
    teseion: { x: [T[0] - 12, T[0] + 12], z: [T[1] - 10, T[1] + 14], ini: [T[0], T[1] + 7.6], alvos: { patio: [T[0] + 3, T[1] + 5], portico: [T[0], T[1] + .75], pintura1: [T[0] - 6, T[1] - 2.8], pintura2: [T[0] + 6, T[1] - 2.8], fundo: [T[0] + 3.6, T[1] - 5.6], cartao: t } },
    dioscuros: { x: [118, 141], z: [101, 119], ini: [138, 110.4], alvos: { cartao: c('s_dioscuros'), patio: [132.9, 111.6], lado: [128, 114.0], fundo: [123.4, 112] } },
    tripodes: { x: [114, 151], z: [99, 139], ini: [138.7, 114.9], alvos: { cartao: c('s_tripodes'), alto: [141, 104], baixo: [120, 136], meio: [131, 126] } },
    odeao: { x: null, alvos: {} },
    aglauro: { x: [122, 136], z: [68, 90], ini: c('s_aglauro'), alvos: { cartao: c('s_aglauro'), altar: [127.3, 78.2], norte: [126.6, 73.6], sul: [126.8, 83.5] } },
    pandemos: { x: [p[0] - 10, p[0] + 8], z: [p[1] - 14, p[1] + 5], ini: p, alvos: { frente: [p[0] - 2.4, p[1] - 1.4] } },
    ninfa: { x: [n[0] - 9, n[0] + 9], z: [n[1] - 13, n[1] + 5], ini: n, alvos: { dentro: [n[0], n[1] - 2.6] } },
    agrotera: { x: [220, 253], z: [96, 117], ini: [250, 106.5], alvos: { cartao: c('s_agrotera'), porta: [240.4, 106.5], sala: [236.6, 106.5], mesa: [232.6, 107.8], tras: [229.9, 106.5], volta: [235.5, 111.2] } },
    clepsidra: { x: [2, 28], z: [42, 62], ini: [14.4, 47], alvos: { patio: [14.4, 52.5], cartao: c('s_clepsidra') } },
    aldeia: { x: [-158, -40], z: [-243, -182], ini: [-60, -206.5], alvos: { sudeste: [-57, -198], leste: [-71, -220], poco: [-84.5, -205.6], sul: [-96, -203], oeste: [-113, -208], torre: [-113.5, -231], altar: [-142, -226.2] } },
    campo: { x: [88, 225], z: [-243, -150], ini: [134, -216], alvos: { trigo: [140, -232], ceifado: [126, -236], cevada: [107, -232], curral: [163, -168] } },
    porto: { x: [-292, -205], z: [148, 243], ini: [-245, 176], alvos: { mercado: uv(-31, 18), praca: uv(-5, 16), cais: uv(-10, -15), caisDoTrigo: uv(21.5, -15), colunataDoTrigo: uv(33, 9.5), altar: uv(23.2, 21.4), templo: uv(27.8, 23) } }
  };
};
export async function rodar(quais) {
  const N = window.__nikos2, C = N.colisao, { P, CAM } = N, T3 = window.THREE, L = LUGARES(), saida = {}, volta = { x: P.x, z: P.z, face: P.face };
  const { FIGURAS } = await import('../js/personagens/figura.js'); const PESSOAS = FIGURAS; const { SANTUARIOS } = await import('../js/mundo/santuarios.js'), { D } = await import('../js/mundo/planta.js'); await SANTUARIOS.pronto;
  const o = L.odeao, od = N.OD || (await import('../js/mundo/colisao.js')).COLLIDERS.filter(c => c.tag === 'odeao-coluna'); if (od.length) { const xs = od.map(c => c.cx), zs = od.map(c => c.cz), z = (Math.min(...zs) + Math.max(...zs)) / 2, x = Math.max(...xs) - 5; Object.assign(o, { x: [x - 18, x + 11], z: [z - 11, z + 11], ini: [x - 14, z], alvos: { portico: [x - 8.1, z], sala: [x - 3.7, z], centro: [x + 1.2, z], musicos: [x + 3.4, z + .6], lateral: [x + 1.2, z + 5.6], fora: [x - 12, z + 8] } }); }
  for (let i = 0; i < 200 && !['aldeia', 'campo', 'porto'].every(n => N[n].pronto || N[n].falhou); i++) await espera(50);
  (await import('../js/ui/menu.js')).fecharMenu(); P.locked = false;   // a abertura prende Nikos
  const pode = (x, z) => C.podeFicar(x, z, C.groundY(x, z));   // com a altura dos pés, como no jogo
  const gente = new Set(FIGURAS.map(f => f.g));
  for (const nome of quais || Object.keys(L)) {
    const A = L[nome], r = saida[nome] = { chega: {}, prende: [], atravessa: {}, invisivel: {}, camera: {} }; if (!A.x) { r.erro = 'sem dados'; continue; }
    [P.x, P.z] = A.ini; P.y = C.groundY(P.x, P.z); N.simular(20); await espera(300);
    // ---- triângulos visíveis da área, numa grade de 1 u
    const [x0, x1] = A.x, [z0, z1] = A.z, W = Math.ceil(x1 - x0) + 1, G = new Map(), caixa = new T3.Box3(), box = new T3.Box3(new T3.Vector3(x0, -20, z0), new T3.Vector3(x1, 40, z1)), M = new T3.Matrix4(), I = new T3.Matrix4(); let tri = 0;
    N.scene.updateMatrixWorld(true);
    const v = [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()];
    const junta = (m, mat, rot) => {
      const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; if (!g.boundingBox) g.computeBoundingBox(); if (!caixa.copy(g.boundingBox).applyMatrix4(mat).intersectsBox(box)) return;
      const mats = Array.isArray(m.material) ? m.material : null;
      for (let i = 0; i < n; i += 3) {
        for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(p, ix ? ix.getX(i + q) : i + q).applyMatrix4(mat);
        const a0 = Math.min(v[0].x, v[1].x, v[2].x), a1 = Math.max(v[0].x, v[1].x, v[2].x), b0 = Math.min(v[0].z, v[1].z, v[2].z), b1 = Math.max(v[0].z, v[1].z, v[2].z);
        if (a1 < x0 || a0 > x1 || b1 < z0 || b0 > z1 || (a1 - a0) > 40 || (b1 - b0) > 40) continue;
        const t = [v[0].clone(), v[1].clone(), v[2].clone()]; t.n = rot; tri++;
        for (let i = Math.max(0, Math.floor(a0 - x0)); i <= Math.min(W - 1, Math.floor(a1 - x0)); i++) for (let j = Math.max(0, Math.floor(b0 - z0)); j <= Math.floor(b1 - z0) && j <= z1 - z0; j++) { const c = j * W + i; G.has(c) ? G.get(c).push(t) : G.set(c, [t]); }
      }
    };
    const visita = m => {
      if (gente.has(m) || (m.position.x === P.x && m.position.z === P.z) || m.isSkinnedMesh || m.isSprite || m.isPoints || m.isLine) return;
      if (m.isMesh && m.geometry && m.geometry.attributes.position) {
        const q = Array.isArray(m.material) ? m.material[0] : m.material, rot = (m.parent && m.parent.name ? m.parent.name + '/' : '') + (m.name || '?') + '|' + (q.name || '');
        if (q.visible && !q.transparent && !(q.alphaTest > 0) && q.opacity > .9 && !/folha|flor|mato|capim|planta|trigo|cevada|terreno|chão/i.test(rot)) { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, I); junta(m, M.multiplyMatrices(m.matrixWorld, I), rot); } else junta(m, m.matrixWorld, rot); }
      }
      for (const f of m.children) visita(f);
    };
    const px = P.x, pz = P.z; visita(N.scene);
    const ray = new T3.Ray(), hitV = new T3.Vector3(), dir = new T3.Vector3();
    const bate = (a, b, ig) => { dir.subVectors(b, a); const d = dir.length(); if (d < 1e-4) return null; dir.divideScalar(d); ray.set(a, dir); const n = Math.ceil(d / .5), vis = new Set(); let mel = null, dm = d; for (let i = 0; i <= n; i++) { const c = Math.floor(a.z + dir.z * d * i / n - z0) * W + Math.floor(a.x + dir.x * d * i / n - x0); if (vis.has(c)) continue; vis.add(c); const T = G.get(c); if (T) for (const t of T) if (ray.intersectTriangle(t[0], t[1], t[2], false, hitV)) { const e = hitV.distanceTo(a); if (e < dm && !(ig && ig.test(t.n))) { dm = e; mel = t.n; } } } return mel && { n: mel, d: dm }; };
    // ---- onde se chega a pé
    const s = .35, nx = Math.floor((x1 - x0) / s), nz = Math.floor((z1 - z0) / s), at = (i, j) => [x0 + i * s, z0 + j * s], ij = (x, z) => [Math.round((x - x0) / s), Math.round((z - z0) / s)], de = new Int32Array(nx * nz).fill(-2), livre = (i, j) => i > 0 && j > 0 && i < nx - 1 && j < nz - 1 && pode(...at(i, j));
    const [i0, j0] = ij(...A.ini), fila = [j0 * nx + i0]; de[fila[0]] = -1; const fronteira = [];
    for (let q = 0; q < fila.length; q++) { const c = fila[q], i = c % nx, j = c / nx | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, e = n * nx + m; if (m < 1 || n < 1 || m >= nx - 1 || n >= nz - 1) continue; if (de[e] !== -2) continue; if (livre(m, n)) { de[e] = c; fila.push(e); } else fronteira.push([i, j, a, b]); } }
    const A3 = (x, y, z) => new T3.Vector3(x, y, z), marca = (O, n, x, z) => { const e = O[n] || (O[n] = { n: 0, onde: [] }); e.n++; if (e.onde.length < 4 && !e.onde.some(w => Math.hypot(w[0] - x, w[1] - z) < 2.5)) e.onde.push([+x.toFixed(1), +z.toFixed(1)]); };
    for (const c of fila) { const i = c % nx, j = c / nx | 0, [x, z] = at(i, j), y = C.groundY(x, z); for (const [a, b] of [[1, 0], [0, 1]]) if (de[(j + b) * nx + i + a] !== -2) for (const h of [.6, 1.2]) { const t = bate(A3(x, y + h, z), A3(x + a * s, y + h, z + b * s)); if (t) { marca(r.atravessa, t.n, x, z); break; } } }
    for (const [i, j, a, b] of fronteira) { const [x, z] = at(i, j), y = C.groundY(x, z), q = C.solidHit(x + a * s, z + b * s, .3); if (!q) continue; let v = false; for (const h of [.08, .25, .5, .9, 1.4]) for (const g of [0, .5, -.5]) if (!v && bate(A3(x, y + h, z), A3(x + (a * Math.cos(g) - b * Math.sin(g)) * 1.1, y + h, z + (b * Math.cos(g) + a * Math.sin(g)) * 1.1))) v = true; if (!v && !PESSOAS.some(f => Math.hypot(f.x - x, f.z - z) < 1.3)) marca(r.invisivel, String(q.tag), x, z); }
    r.triangulos = tri; r.area = fila.length;
    // ---- andar de verdade, com a tecla, e olhar a câmera
    let quadros = 0, atras = 0, colada = 0;
    [P.x, P.z] = [px, pz]; CAM.freeLook = false; N.simular(5);
    for (const [alvo, [ax, az]] of Object.entries(A.alvos)) {
      let mel = -1, dm = 1e9; for (const c of fila) { const [x, z] = at(c % nx, c / nx | 0), d = Math.hypot(x - ax, z - az); if (d < dm) { dm = d; mel = c; } }
      // caminho a partir de onde ele está
      const pa = new Map(), [a, b] = ij(P.x, P.z); let c0 = -1, dd = 1e9; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const c = (b + j) * nx + a + i; if (de[c] !== undefined && de[c] !== -2 && Math.hypot(i, j) < dd) { dd = Math.hypot(i, j); c0 = c; } }
      if (c0 < 0) { r.prende.push([alvo, 'fora da área livre', +P.x.toFixed(1), +P.z.toFixed(1)]); continue; }
      const f = [mel]; pa.set(mel, -1); for (let q = 0; q < f.length && !pa.has(c0); q++) for (const e of [f[q] + 1, f[q] - 1, f[q] + nx, f[q] - nx]) if (de[e] !== undefined && de[e] !== -2 && !pa.has(e)) { pa.set(e, f[q]); f.push(e); }
      const cam = []; for (let c = c0; c !== -1 && c !== undefined; c = pa.get(c)) cam.push(at(c % nx, c / nx | 0));
      const reto = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / .15); for (let i = 1; i <= n; i++) if (!pode(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; return true; };
      let i = 0, parado = 0, recuos = 0, pior = 0; N.teclas.w = true;
      for (let g = 0; g < 2700 && i < cam.length; g++) {
        while (i < cam.length - 1 && i < 4000) { let m = Math.min(cam.length - 1, i + 14); while (m > i && !reto([P.x, P.z], cam[m])) m--; if (m === i) break; i = m; break; }
        const d = Math.hypot(cam[i][0] - P.x, cam[i][1] - P.z); if (d < .35) { i++; continue; }
        const X = P.x, Z = P.z, Y = P.y; P.face = Math.atan2(cam[i][0] - P.x, cam[i][1] - P.z); N.teclas.w = true; N.simular(2, 1 / 30);
        pior = Math.max(pior, Math.abs(P.y - Y)); if (Math.hypot(P.x - X, P.z - Z) < .03) { if (++parado > 18) { if (recuos++ < 3) { N.teclas.w = false; N.teclas.s = true; N.simular(12, 1 / 30); N.teclas.s = false; parado = 0; let v = 1e9; cam.forEach((p, j) => { const d = Math.hypot(p[0] - P.x, p[1] - P.z); if (d < v && reto([P.x, P.z], p)) { v = d; i = j; } }); r.recuos = (r.recuos || 0) + 1; continue; } r.prende.push([alvo, +P.x.toFixed(1), +P.z.toFixed(1), String(C.solidHit(P.x + Math.sin(P.face) * .5, P.z + Math.cos(P.face) * .5, .3)?.tag)]); break; } } else parado = 0;
        if (g % 3) continue; quadros++; const K = N.camera.position, t = bate(A3(P.x, P.y + 1.4, P.z), K.clone()); if (t && !P.interior) { atras++; marca(r.camera, t.n, P.x, P.z); } if (CAM.dcur < 1.2) colada++;
        if (g % 120 === 0) await espera(0);
      }
      N.teclas.w = false; r.chega[alvo] = +Math.hypot(P.x - ax, P.z - az).toFixed(1);
    }
    r.cam = `${atras} de ${quadros} passos com algo na frente; ${colada} com a câmera colada`;
    for (const q of ['atravessa', 'invisivel', 'camera']) r[q] = Object.entries(r[q]).sort((a, b) => b[1].n - a[1].n).slice(0, 9).map(([n, e]) => n + ' ×' + e.n + ' ' + JSON.stringify(e.onde));
  }
  Object.assign(P, volta); return saida;
}
