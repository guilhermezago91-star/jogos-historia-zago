// Campo de cereais em volta da eira e curral de pedra com pastor e rebanho (D-176; pranchas "Vinhas e campos de cereais da Ática" e "Olival, fazenda e curral na Ática").
// Muros, curral, feixes e ferramentas vêm do Blender (modelos/campo/); a plantação é feita aqui, com poucas placas e uma textura desenhada na hora, para pesar pouco.
// O rebanho é o de novos-assets.js, que passou a morar no curral. Duas conversas curtas, sem missão. ?campo=nao deixa o campo como era.
import { CAMPO_NOVO } from '../config.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addCirc, addOBB, removerColisores } from './colisao.js';
import { carregarGLB, carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { criarConversas } from './gente-do-lugar.js';
import { hash2 } from '../util.js';
import { CAMPO_TXT } from '../missao/aldeia-e-campo-textos.js';

export const CENTRO_CURRAL = [163, -168];
const T = criarOficina('campo', 134, -231, 0, .1, .1), C = criarOficina('campo', ...CENTRO_CURRAL, Math.PI, 9, 5.5);   // a porteira do curral olha para o norte, de onde vem a estrada
export const INICIO_CAMPO = [131.5, -219, Math.PI], INICIO_CURRAL = [163, -178.5, 0];
export const CAMPO = { ativo: CAMPO_NOVO, pronto: false, falhou: false, grupo: null, fase: null, gente: {}, conversas: [], parcelas: [], partes: {} };
const conversas = criarConversas(CAMPO, 'c_', CAMPO_TXT);

/* ---------- parcelas: [x0, x1, z0, z1, tipo] ---------- */
const CEVADA_1 = [98, 117, -241, -223.5], TRIGO = [132.5, 147.5, -241.5, -223.5], CEIFADO = [121, 132.5, -241.5, -223.5], CEVADA_2 = [151, 168.5, -227, -204.5];
const PLANTIO = [[...CEVADA_1, 'cevada'], [...TRIGO, 'trigo'], [...CEVADA_2, 'cevada'], [...CEIFADO, 'restolho']];
const no = ([x0, x1, z0, z1], x, z, f = 0) => x > x0 - f && x < x1 + f && z > z0 - f && z < z1 + f;
export const noCampo = (x, z) => CAMPO_NOVO && x > 90 && (PLANTIO.some(p => no(p, x, z, .6)) || (Math.abs(x - C.cx) < 10 && Math.abs(z - C.cz) < 8.5));
// muros baixos, em pedaços de 6 u: [x, z, giro]. Ficam do lado de fora das parcelas; a frente, para a eira e a estrada, é aberta
const MUROS = [];
for (let i = 0; i < 3; i++) MUROS.push([100.6 + i * 6.1, -242.1, 0], [97.1, -238.9 + i * 6.1, Math.PI / 2], [124 + i * 6.1, -242.6, 0], [169.6, -224 + i * 6.1, Math.PI / 2], [154 + i * 6.1, -228.1, 0]);
MUROS.push([142.3, -242.6, 0], [148.7, -239.5, Math.PI / 2], [148.7, -233.4, Math.PI / 2], [119.3, -239, Math.PI / 2], [119.3, -231, Math.PI / 2]);
const FEIXES = [[123, -238.6], [123.7, -239], [123.3, -239.5], [127, -239.2], [127.7, -239], [127.4, -238.4], [122.7, -233.4], [123.4, -233.1], [123.1, -232.6], [126.2, -231.4], [126.9, -231.2], [126.5, -230.7], [122.4, -227.2], [123.1, -227.4], [126.6, -225.6], [127.3, -225.9]];
const CABRAS = [[-2.4, -1.2, .6, 1], [-6.9, -2.6, 2.2, .92], [6.6, 3.2, 4, 1], [-1.0, 3.1, 5.2, .66], [6.9, 2.2, 3.2, .62]];

/* ---------- plantação ---------- */
const CORES = { trigo: ['#cfa548', '#b98c35', '#e2c26c', '#a27830'], cevada: ['#dcc27a', '#c6a85a', '#efdc9e', '#ad8f48'] };
function textura(tipo) {   // um trecho de fileira visto de lado: talos, folhas secas e espigas
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), cor = CORES[tipo]; let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  for (let i = 0; i < 118; i++) {
    const x = R() * W, h = 74 + R() * 34, d = (R() - .5) * 26, k = cor[Math.floor(R() * 4)];
    for (const w of [-W, 0, W]) {   // repete nas bordas para a fileira emendar
      c.strokeStyle = k; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w, H); c.quadraticCurveTo(x + w + d * .2, H - h * .6, x + w + d, H - h); c.stroke();
      if (i % 3 === 0) { c.strokeStyle = cor[3]; c.beginPath(); c.moveTo(x + w, H - h * .35); c.quadraticCurveTo(x + w + 8, H - h * .55, x + w + 15, H - h * .4); c.stroke(); }
      c.strokeStyle = cor[i % 2 ? 0 : 2]; c.lineWidth = tipo === 'trigo' ? 5 : 4; c.beginPath(); c.moveTo(x + w + d, H - h); c.lineTo(x + w + d * 1.25, H - h - 13); c.stroke();
      if (tipo === 'cevada') { c.lineWidth = .9; for (const q of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + w + d * 1.2, H - h - 8); c.lineTo(x + w + d * 1.5 + q, H - h - 25); c.stroke(); } }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function deCima(tipo) {   // o mesmo campo visto do alto: espigas em pé e de lado, com falhas
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), cor = CORES[tipo]; let s = 1991; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; c.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const x = R() * 256, y = R() * 256, a = R() * 6.28, l = 6 + R() * 9; c.strokeStyle = cor[Math.floor(R() * 4)]; c.lineWidth = 2 + R() * 2.4; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { if (x + dx < -20 || x + dx > 276 || y + dy < -20 || y + dy > 276) continue; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function malha(quads, mat, nome) {
  const pos = [], uv = [], nor = [], idx = [];
  for (const q of quads) { const o = pos.length / 3; q.p.forEach(v => { pos.push(...v); nor.push(0, 1, 0); }); uv.push(...q.uv); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.name = nome; m.receiveShadow = true; return m;
}
function plantar(G) {
  const M = {}, lado = (map, brilho) => new THREE.MeshLambertMaterial({ map, alphaTest: .4, side: THREE.DoubleSide, emissive: brilho }), chao = {};
  for (const t of ['trigo', 'cevada']) { M[t] = lado(textura(t), 0x241a06); chao[t] = lado(deCima(t), 0x1c1404); }
  for (const [x0, x1, z0, z1, tipo] of PLANTIO) {
    const ceifado = tipo === 'restolho', tp = ceifado ? 'trigo' : tipo, alto = ceifado ? .2 : tipo === 'trigo' ? 1.02 : .92, q = [], cima = [], n = (a, b, e) => Math.max(1, Math.round((b - a) / e));
    const fila = (ax, az, bx, bz, k) => { const N = n(0, Math.hypot(bx - ax, bz - az), 1.9), nx = -(bz - az), nz = bx - ax, L = Math.hypot(nx, nz), on = i => (hash2(i * 3 + k * 17, k) - .5) * .56 / L;
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u1 = (i + 1) / N, a = [ax + (bx - ax) * u0 + nx * on(i), az + (bz - az) * u0 + nz * on(i)], b = [ax + (bx - ax) * u1 + nx * on(i + 1), az + (bz - az) * u1 + nz * on(i + 1)], h = alto * (.88 + hash2(i, k + 5) * .24), u = hash2(k, i + 9), ya = Hg(...a), yb = Hg(...b), topo = ceifado ? .17 : 1;
        q.push({ p: [[a[0], ya - .02, a[1]], [b[0], yb - .02, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]]], uv: [u, 0, u + 1, 0, u + 1, topo, u, topo] });
      } };
    const nz = n(z0, z1, ceifado ? .8 : .62), nx = n(x0, x1, ceifado ? 2.4 : 1.25);
    for (let j = 0; j <= nz; j++) fila(x0, z0 + (z1 - z0) * j / nz, x1, z0 + (z1 - z0) * j / nz, j + 1);
    for (let j = 0; j <= nx; j++) fila(x0 + (x1 - x0) * j / nx, z0, x0 + (x1 - x0) * j / nx, z1, j + 60);
    for (const [y, f] of ceifado ? [[.03, .5]] : [[alto * .76, .5], [alto * .6, .37], [.04, .7]]) { const e = .25; cima.push({ p: [[x0 + e, y, z1 - e], [x1 - e, y, z1 - e], [x1 - e, y, z0 + e], [x0 + e, y, z0 + e]], uv: [0, 0, (x1 - x0) * f, 0, (x1 - x0) * f, (z1 - z0) * f, 0, (z1 - z0) * f] }); }
    const a = malha(q, M[tp], 'plantação de ' + tipo), b = malha(cima, chao[tp], 'plantação de ' + tipo + ' (alto)'); G.add(a, b); CAMPO.parcelas.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, tipo, m: [a, b] });
  }
}

/* ---------- curral: medidas do Blender ---------- */
const CERCA = [[-1.3, -5.5], [-8.7, -5.2], [-9.1, 0], [-8.6, 5.3], [0, 5.7], [8.8, 5.2], [9.1, -.3], [8.5, -5.4], [1.5, -5.6]];
const LONGE = 175, LONGE_MIUDEZA = 75, LONGE_GENTE = 62;
const POSTO = { eufron: [-2.1, -1.4, 2, -1.4], socio: [-2.3, 3.6, 2, 3.9], atadora: [-7.6, 1.55, -7.2, .3] };   // no trigo, a partir do centro da parcela (x leste, y norte)
const PASTOR = [3.2, -6.7, .5, -3], a = new THREE.Vector3();
let foices = [], cajado, miudezas = [];

export function construirCampo(scene) {
  if (!CAMPO_NOVO) return Promise.resolve(false);
  const g = CAMPO.gente;
  g.eufron = T.pessoa({ short: true, tunic: 0xd8c49c, skin: 0xa06c48, hair: 0x2a1c12, beard: true, cap: 0xb79a5e }, 1, 'Eufrão, ceifador');
  g.socio = T.pessoa({ short: true, tunic: 0xa88f66, skin: 0x9c6b47, hair: 0x1f1712 }, .98, 'ceifador');
  g.atadora = T.pessoa({ dress: true, tunic: 0xb07a52, skin: 0xb98a63, hair: 0x3a2418, veil: 0xdccfae }, .95, 'amarradora de feixes');
  g.lampon = C.pessoa({ short: true, tunic: 0xcfc3a6, himation: 0x7a5534, skin: 0x9c6b47, hair: 0x2a1c12, beard: true }, 1.02, 'Lampão, pastor');
  for (const n of ['eufron', 'socio', 'lampon']) g[n].bodyItems[0].scale.set(1.12, 1, 1.32);
  T.medirChao(); C.medirChao(); const G = CAMPO.grupo = new THREE.Group(); G.name = 'campo de cereais e curral'; scene.add(G); plantar(G);
  return carregarGLBLocal('modelos/campo/campo.glb').then(gl => {
    corrigirMateriais(gl.scene); const acha = n => gl.scene.children.find(o => o.name === n || o.name.startsWith(n + '.')) || gl.scene.children.find(o => o.name.startsWith(n));
    const curral = acha('Curral').clone(true), chao = acha('CurralChao').clone(true); for (const o of [curral, chao]) { o.position.set(C.cx, C.cota, C.cz); o.rotation.y = C.giro; o.traverse(m => { if (m.isMesh) { m.castShadow = o === curral; m.receiveShadow = true; } }); G.add(o); }
    const lanche = acha('Lanche').clone(true); lanche.position.set(130.6, Hg(130.6, -222.6), -222.6); G.add(lanche); miudezas.push(lanche); addCirc(130.8, -222.6, .4, 'campo', [-Infinity, 1]);
    instanciarKit(criarKit(gl, acha('MuroRoca').name, true), MUROS.map(([x, z, r], i) => { addOBB(x, z, 3.05, .27, -r, 'campo', [-Infinity, Hg(x, z) + .9]); return matriz(x, Hg(x, z) - .03, z, r + (i % 2 ? Math.PI : 0), 1.02, .94 + (i % 3) * .05, 1); }), G);
    instanciarKit(criarKit(gl, acha('Feixe').name, true), FEIXES.map(([x, z], i) => { addCirc(x, z, .28, 'campo', [-Infinity, Hg(x, z) + 1.2]); const k = .92 + (i % 4) * .05; return matriz(x, Hg(x, z), z, i * 1.3, k, k, k); }), G);
    foices = [0, 1].map(() => { const f = acha('Foice').clone(true); f.visible = false; G.add(f); return f; }); cajado = acha('Cajado').clone(true); cajado.visible = false; G.add(cajado);
    for (let i = 1; i < CERCA.length; i++) { const p = C.mundo(...CERCA[i - 1]), q = C.mundo(...CERCA[i]); addOBB((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + .1, .27, Math.atan2(q[1] - p[1], q[0] - p[0]), 'campo', [-Infinity, C.cota + 1.5]); }
    C.barrar([[2.25, 4.15, .85, 1.55, .6], [4.05, 4.75, -3.85, -1.95, .6]], [[-8, 2.55, .12, 2.2], [-5.4, 2.55, .12, 2.2], [-2.8, 2.55, .12, 2.2], [-8, 5, .12], [-5.4, 5, .12], [-2.8, 5, .12]]);
    { const p = C.mundo(-1.3, -5.45), q = C.mundo(-1.3 + 2.5 * Math.cos(1.15), -5.45 + 2.5 * Math.sin(1.15)); addOBB((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1.25, .09, Math.atan2(q[1] - p[1], q[0] - p[0]), 'campo', [-Infinity, C.cota + 1.4]); }   // folha da porteira, aberta
    G.updateMatrixWorld(true); C.taparCamera([[-8.3, -2.5, 2.2, 5.3, 2.9, 2]], G);
    G.add(...Object.values(g).map(f => f.g)); conversas.ligar(scene, g); cabras(G);
    Object.assign(CAMPO.partes, { curral, chao }); return CAMPO.pronto = true;
  }).catch(e => { console.warn('Curral e feixes não carregados; fica a plantação:', e && e.message); CAMPO.falhou = true; return false; });
}
function cabras(G) {
  carregarGLB('0ad/goat.glb').then(({ scene: src }) => {
    const b = new THREE.Box3().setFromObject(src), k = .92 / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3()); corrigirMateriais(src);
    for (const [x, y, r, s] of CABRAS) { const g = new THREE.Group(), o = src.clone(true), [mx, mz] = C.mundo(x, y); o.scale.multiplyScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.add(o); g.position.set(mx, C.cota + .02, mz); g.rotation.y = r; g.scale.setScalar(s); g.name = 'cabra do curral'; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); G.add(g); miudezas.push(g); addCirc(mx, mz, .42 * s, 'campo', [-Infinity, C.cota + 1.1]); }
  }).catch(e => console.warn('Cabras do curral indisponíveis:', e && e.message));
}

function mudarFase(fase, d) {
  const g = CAMPO.gente, perto = (x, z) => Math.hypot(P.x - x, P.z - z) < 1;
  if (CAMPO.fase && d < 110 && (conversas.falando || Object.values(POSTO).some(([x, y]) => perto(...T.mundo(x, y))) || perto(...C.mundo(PASTOR[0], PASTOR[1])))) return;
  CAMPO.fase = fase; removerColisores('campo:gente'); if (fase === 'noite') return;
  for (const n in POSTO) T.por(g[n], ...POSTO[n]); C.por(g.lampon, ...PASTOR);
  for (const n in g) addCirc(g[n].x, g[n].z, .24, 'campo:gente');
}

export function atualizarCampo(dt, t = performance.now() / 1000) {
  if (!CAMPO.pronto) return;
  const g = CAMPO.gente, d = Math.min(Math.hypot(P.x - T.cx, P.z - T.cz), Math.hypot(P.x - C.cx, P.z - C.cz)); CAMPO.grupo.visible = d < LONGE;
  if (!CAMPO.grupo.visible) { for (const n in g) g[n].g.visible = false; conversas.acompanhar(); return; }
  for (const o of miudezas) o.visible = Math.hypot(P.x - o.position.x, P.z - o.position.z) < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== CAMPO.fase) mudarFase(fase, d);
  for (const o of [...foices, cajado]) o.visible = false;
  for (const n in g) {
    const f = g[n]; f.g.visible = CAMPO.fase !== 'noite' && Math.hypot(P.x - f.x, P.z - f.z) < LONGE_GENTE; if (!f.g.visible) continue;
    f.anim(dt, 0); permitirCorte(f); const fala = conversas.falando === f, i = n === 'eufron' ? 0 : n === 'socio' ? 1 : -1;
    if (i >= 0) {   // segura o punhado com a esquerda e puxa a foice com a direita
      const c = (t * .7 + i * .43) % 1, puxa = c < .45 ? c / .45 : 1 - (c - .45) / .55; if (!fala) { braco(f, 0, -.85); braco(f, 1, -1.15 + puxa * .55); f.g.rotation.y = f.base ?? (f.base = f.g.rotation.y); f.g.rotation.y = f.base + (puxa - .5) * .22; }
      const o = foices[i]; if (mao(f, 1, a)) { o.visible = true; o.position.copy(a); o.rotation.set(1.35, f.g.rotation.y + Math.PI / 2 - puxa * .5, 0, 'YXZ'); }
    } else if (n === 'atadora') { if (!fala) { const s = Math.sin(t * 1.7) * .2; braco(f, 0, -.8 + s); braco(f, 1, -.8 - s); } }
    else { if (!fala) braco(f, 0, 0); braco(f, 1, -.62); if (mao(f, 1, a)) { cajado.visible = true; cajado.position.set(a.x, f.g.position.y, a.z); cajado.rotation.y = f.g.rotation.y; } }
  }
  conversas.acompanhar();
}
