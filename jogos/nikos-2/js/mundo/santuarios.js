// Nove lugares que faltavam na cidade (D-152): Teseion, Dióscuros (Anakeion), Aglauro, Clepsidra, Afrodite Pândemos, rua dos Trípodes,
// Ninfa, Calírroe (com um trecho do Ilisso) e Ártemis Agrótera. As ruas e os quarteirões da Planta C não mudam: cada um ocupa chão livre
// ou um lote reservado (Teseion, block_079, em casas-visita.js). Forma e medidas são reconstrução; o que se sabe de cada um está no cartão.
// Peças: novaObra e telhas da Ágora, vasos e bichos que o jogo já tinha. Nenhum modelo novo.
import { variar } from '../personagens/variantes.js';
import { RIO_NOVO, CLEPSIDRA_NOVA, CAPELAS_NOVAS } from '../config.js';
import { aguaIlisso } from './rios.js';
import { Hg } from './planta.js';
import { addOBB, addCirc, addPiso, OCLUSORES } from './colisao.js';
import { novaObra, telhas, cumeeira, colunaDorica, COR } from './agora-obra.js';
import { VISITAS, abrirLote } from './casas-visita.js';
import { criarFogo } from './fogo.js';
import { plantar } from './flora-corredor.js';
import { texturaLajedo } from './acropole-chao.js';
import { material as materialRocha } from './areopago.js';
import { Batch } from './geometria.js';
import { carregarGLB, carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc, permitirCorte } from '../personagens/npcs.js';
import { anfora } from '../missao/agora-conversas.js';
import { hash2, segNearest } from '../util.js';
import { P } from '../estado.js';
import { ruido } from './musas-relevo.js';

export const SANTUARIOS = { ok: false, pessoas: [], fogos: [], cartoes: {}, tripodes: 0, detalhes: [] };
const POROS = [0xd6c6a6, 0xcbb998, 0xddceb0], MARMORE = [0xf0e8d8, 0xe6dccb, 0xf5eee0], BRUTA = [0xb3a68c, 0xa39678, 0xc0b397], BRONZE = 0x8a6534;
const PELE = [0xc79a74, 0xb4865f, 0xa87650], CABELO = [0x2e2018, 0x3a2a1c, 0x4a3424, 0x9a948a];
const agua = [], ondas = [];
let rochas = null;   // rochas soltas num lote só, com a mesma pedra rachada do Areópago

/* ---------- peças comuns ---------- */
// parede em fiadas; a junta escura aparece entre os blocos
function parede(O, x0, x1, y0, y1, z0, z1, tons = POROS, h = .4, l = .9) {
  const K = tons === MARMORE ? 'liso' : 'reboco';   // mármore sem a mancha do calcário
  O.cx(K, x0 + .02, x1 - .02, y0, y1 - .01, z0 + .02, z1 - .02, 0x8b7c62);
  const emX = x1 - x0 > z1 - z0, L = emX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round((y1 - y0) / h)), hh = (y1 - y0) / n;
  for (let k = 0; k < n; k++) for (let u = k % 2 ? -l / 2 : 0, i = 0; u < L - .02; u += l, i++) {
    const a = Math.max(0, u) + .008, b = Math.min(L, u + l) - .008; if (b - a < .04) continue; const cor = tons[(k * 5 + i * 7) % 3], y = y0 + k * hh;
    if (emX) O.cx(K, x0 + a, x0 + b, y + .008, y + hh - .008, z0, z1, cor); else O.cx(K, x0, x1, y + .008, y + hh - .008, z0 + a, z0 + b, cor);
  }
}
const barra = (x0, x1, z0, z1, tag) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, tag);
const muro = (O, x0, x1, z0, z1, y, h, tag, tons) => {
  parede(O, x0, x1, y - .3, y + h, z0, z1, tons); O.cx('reboco', x0 - .06, x1 + .06, y + h, y + h + .12, z0 - .06, z1 + .06, 0xe0d2b4); barra(x0, x1, z0, z1, tag);
};
// rocha: icosaedro amassado, de faces planas
function rocha(O, x, y, z, sx, sy, sz, s) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), d = ruido(a * 1.3 + s * 9 + c, b * 1.6 + s - c, .55), k = .72 + Math.floor(d * 5) * .085 + d * .16 + (ruido(a * 3 + s, b * 3 + c * 2, .5) - .5) * .12; p.setXYZ(i, a * k * sx, b * k * sy, c * k * sz); }
  g.computeVertexNormals(); rochas.parte(g, BRUTA[s % 3], x, y, z);
}
function altar(O, x, y, z, w = 1, d = .8, h = .95, tag = 'santuario-altar', tons = POROS) {
  O.box('reboco', x, y - .2, z, w + .5, .34, d + .5, tons[1]); O.box('reboco', x, y + .14, z, w, h - .3, d, tons[0]); O.box('reboco', x, y + h - .18, z, w + .18, .16, d + .18, tons[2]); O.box('liso', x, y + h - .02, z, w * .7, .03, d * .7, 0x4a4038);
  if (tag) addOBB(x, z, w / 2 + .15, d / 2 + .15, 0, tag);
}
function fogo(scene, x, y, z, k = 1) {
  const f = criarFogo({ lx: .2 * k, lz: .18 * k, alt: .5 * k, linguas: 7, rolos: 9, subida: 2.6, abre: .36 }); f.g.position.set(x, y, z); f.g.name = 'fogo de santuário'; scene.add(f.g); SANTUARIOS.fogos.push({ f, x, z });
}
// templo com a frente para leste ('e') ou para o sul ('s'). a: ao longo do eixo (+ para a frente); b: de lado
function templo(O, scene, nome, { x, z, y, dir = 'e', L, W, col = 4, r = .27, h = 3.4, ionica = false, duasFrentes = false, vestibulo = 1.9, tons = POROS, cor = COR.marmore, porta = [1.2, 2.5], faixa = 0x3f5f7f }) {
  const e = dir === 'e', p = (a, b) => e ? [x + a, z + b] : [x + b, z + a];
  const cx = (k, a0, a1, y0, y1, b0, b1, c) => e ? O.cx(k, x + a0, x + a1, y0, y1, z + b0, z + b1, c) : O.cx(k, x + b0, x + b1, y0, y1, z + a0, z + a1, c);
  const pd = (a0, a1, y0, y1, b0, b1) => e ? parede(O, x + a0, x + a1, y0, y1, z + b0, z + b1, tons) : parede(O, x + b0, x + b1, y0, y1, z + a0, z + a1, tons);
  const A = L / 2, B = W / 2, deg = .2; let Y = y - .3;
  [[.56, y + deg], [.28, y + deg * 2], [0, y + deg * 3]].forEach(([k, t], i) => { cx(tons === MARMORE ? 'liso' : 'reboco', -A - k, A + k, Y, t, -B - k, B + k, tons[i]); Y = t - .02; });
  const s = y + deg * 3, t = s + h, tr = duasFrentes ? -A + vestibulo : -A + .12, fr = A - vestibulo, bl = B - .2, g = .32;
  // cela, com a porta de madeira na frente
  pd(tr, fr, s, t, -bl, -bl + g); pd(tr, fr, s, t, bl - g, bl); pd(tr, tr + g, s, t, -bl + g, bl - g);
  const q = porta[0] / 2; pd(fr - g, fr, s, t, -bl + g, -q); pd(fr - g, fr, s, t, q, bl - g); cx('reboco', fr - g, fr, s + porta[1], t, -q, q, tons[2]);
  cx('madeira', fr - .2, fr - .12, s, s + porta[1], -q, -.012, COR.madeira); cx('madeira', fr - .2, fr - .12, s, s + porta[1], .012, q, COR.madeira);
  for (const m of [.35, 1.25, 2.1]) if (m < porta[1]) cx('liso', fr - .12, fr - .09, s + m, s + m + .09, -q + .05, q - .05, BRONZE);
  for (const l of [-1, 1]) cx('liso', fr, fr + .07, s, s + porta[1], l < 0 ? -q - .16 : q, l < 0 ? -q : q + .16, cor);
  cx('liso', fr, fr + .1, s + porta[1], s + porta[1] + .22, -q - .24, q + .24, cor);
  // colunas
  const frentes = duasFrentes ? [A - .42, -A + .42] : [A - .42];
  for (const a of frentes) for (let i = 0; i < col; i++) { const [u, v] = p(a, -bl + .16 + (2 * bl - .32) * i / (col - 1)); if (ionica) colunaJonica(O, u, s, v, h, r, cor, e); else colunaDorica(O, u, s, v, h, r, cor); }
  // arquitrave, friso colorido e cornija
  const caixaAnel = (k, d, y0, y1, c) => { cx(k, -A + .1 - d, A - .1 + d, y0, y1, -bl - d, -bl + g + .06, c); cx(k, -A + .1 - d, A - .1 + d, y0, y1, bl - g - .06, bl + d, c); cx(k, A - .62, A - .1 + d, y0, y1, -bl, bl, c); cx(k, -A + .1 - d, -A + .62, y0, y1, -bl, bl, c); };
  caixaAnel('liso', .04, t, t + .36, cor); caixaAnel('liso', .02, t + .36, t + .72, ionica ? 0xe2d8c6 : 0xefe5d2); cx('madeira', -A + .3, A - .3, t + .3, t + .38, -bl + .2, bl - .2, COR.madeiraEsc);
  if (ionica) for (const a of [A - .1 + .025, -A + .1 - .045]) cx('liso', a, a + .02, t + .4, t + .68, -bl, bl, faixa);
  else for (let i = 0; i < col * 2 - 1; i++) { const b = -bl + .16 + (2 * bl - .32) * i / (col * 2 - 2); cx('liso', A - .1, A - .04, t + .38, t + .7, b - .15, b + .15, faixa); }
  const c0 = t + .72; cx('liso', -A - .14, A + .14, c0, c0 + .16, -B - .14, B + .14, cor);
  // frontões e telhado
  const yb = c0 + .16, alto = W * .235, H = yb + alto, V = (a, yy, b) => { const [u, v] = p(a, b); return [u, yy, v]; };
  for (const a of [A - .2, -A + .2]) O.parte('liso', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...V(a, yb, -B), ...V(a, yb, B), ...V(a, H, 0)], 3)), cor, 0, 0, 0);
  const R0 = V(-A - .2, H + .06, 0), R1 = V(A + .2, H + .06, 0), aguas = [[R0, R1, V(-A - .2, yb - .02, -B - .2), V(A + .2, yb - .02, -B - .2)], [R1, R0, V(A + .2, yb - .02, B + .2), V(-A - .2, yb - .02, B + .2)]];
  OCLUSORES.push(telhas(scene, nome, aguas));
  for (const [r0, r1, e0, e1] of aguas) for (const tri of [[r0, e0, e1], [r0, e1, r1]]) O.parte('liso', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)), 0x9a4226, 0, -.05, 0);
  cumeeira(O, [R0[0], R0[1] + .06, R0[2]], [R1[0], R1[1] + .06, R1[2]], .12);
  for (const a of [A + .12, -A - .12]) for (const l of [-1, 1]) O.viga('liso', V(a, yb + .05, l * (B + .16)), V(a, H + .08, 0), .15, cor);   // cornija inclinada
  for (const [b, yy, k] of [[0, H + .1, 1], [-B - .1, yb, .7], [B + .1, yb, .7]]) { const [u, v] = p(A + .08, b); O.parte('liso', new THREE.SphereGeometry(.2 * k, 8, 6), cor, u, yy + .22 * k, v, { sy: 1.5, sx: e ? .4 : 1, sz: e ? 1 : .4 }); }
  // colisão: degraus e cela
  if (e) addOBB(x, z, A + .56, B + .56, 0, nome); else addOBB(x, z, B + .56, A + .56, 0, nome);
  return { s, t, fr, bl, p, cx };
}
function colunaJonica(O, x, y, z, h, r, cor, frenteX) {
  const cap = r * 1.15, base = r * .8, f = h - cap - base;
  O.cil('liso', x, y, z, r * 1.42, r * 1.48, base * .4, cor, 20); O.cil('liso', x, y + base * .4, z, r * 1.12, r * 1.2, base * .25, cor, 20); O.cil('liso', x, y + base * .65, z, r * 1.24, r * 1.3, base * .35, cor, 20);
  const g = new THREE.CylinderGeometry(r * .84, r, f, 48, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - .085 * Math.abs(Math.sin(a * 12)); if (Math.hypot(p.getX(i), p.getZ(i)) > .001) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  g.computeVertexNormals(); O.parte('liso', g, cor, x, y + base + f / 2, z);
  const yc = y + base + f, vo = new THREE.CylinderGeometry(r * .5, r * .5, r * 1.75, 16), olho = new THREE.CylinderGeometry(r * .17, r * .17, r * 1.82, 8);
  const giro = frenteX ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
  O.cil('liso', x, yc, z, r * 1.05, r * .84, cap * .4, cor, 20);
  for (const s of [-1, 1]) { const px = frenteX ? x : x + s * r * 1.02, pz = frenteX ? z + s * r * 1.02 : z; O.parte('liso', vo, cor, px, yc + cap * .36, pz, giro); O.parte('liso', olho, 0xc9a24a, px, yc + cap * .36, pz, giro); }
  if (frenteX) O.box('liso', x, yc + cap * .4, z, r * 1.75, cap * .4, r * 2.1, cor); else O.box('liso', x, yc + cap * .4, z, r * 2.1, cap * .4, r * 1.75, cor);
  O.box('liso', x, yc + cap * .8, z, r * 2.1, cap * .2, r * 2.1, cor);
}

/* ---------- vasos, trípodes, estátuas e água ---------- */
const PERFIL = {
  hidria: [[.01, 0], [.09, 0], [.1, .03], [.2, .2], [.23, .34], [.19, .45], [.08, .51], [.07, .57], [.11, .6], [.09, .6]],
  lutroforo: [[.01, 0], [.1, 0], [.07, .06], [.06, .1], [.13, .24], [.15, .42], [.1, .54], [.045, .6], [.04, .88], [.1, .97], [.08, .97]],
  lebes: [[.01, 0], [.17, .02], [.31, .13], [.36, .27], [.33, .39], [.36, .43], [.33, .43], [.3, .38], [.01, .3]]
};
// pontos: [x, y, z, escala, giro]
function vasos(scene, tipo, pontos, cor) {
  const g = new THREE.LatheGeometry(PERFIL[tipo].map(q => new THREE.Vector2(...q)), 18), n = g.attributes.position.count, c = new Float32Array(n * 3), alto = PERFIL[tipo][PERFIL[tipo].length - 1][1];
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i) / alto, faixa = (y > .28 && y < .5) || (y > .94), k = faixa ? new THREE.Color(cor) : new THREE.Color(0x2c211b); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x33261c, emissive: 0x1a0e06, side: THREE.DoubleSide }), pontos.length), o = new THREE.Object3D();
  pontos.forEach(([x, y, z, s = 1, ry = 0], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.name = 'vasos de santuário'; m.frustumCulled = false; scene.add(m); SANTUARIOS.detalhes.push({ m, x: pontos[0][0], z: pontos[0][2] });
}
// trípode de bronze: caldeirão, três pernas em par, três argolas e o anel de baixo. Altura 1,75
function geoTripode() {
  const O = novaObra(), L = O.lote('liso');
  L.parte(new THREE.LatheGeometry(PERFIL.lebes.map(([r, y]) => new THREE.Vector2(r, y)), 22), 0x94703a, 0, .98, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.0944 + .52, c = Math.cos(a), s = Math.sin(a), t = [-s * .05, c * .05];
    for (const k of [-1, 1]) O.viga('liso', [c * .43 + t[0] * k, 0, s * .43 + t[1] * k], [c * .35 + t[0] * k * .8, 1.42, s * .35 + t[1] * k * .8], .045, BRONZE);
    O.box('liso', c * .43, 0, s * .43, .17, .07, .17, 0x74552b, -a); O.viga('liso', [c * .41, .42, s * .41], [Math.cos(a + 2.0944) * .41, .42, Math.sin(a + 2.0944) * .41], .032, BRONZE);
    L.parte(new THREE.TorusGeometry(.155, .026, 7, 20), 0xa37c42, c * .34, 1.56, s * .34, { ry: Math.PI / 2 - a });
  }
  return L.mesh().geometry;
}
function estatua(scene, x, y, z, ry, o, escala, cor) {   // figura vestida, em pedra ou bronze: usa a roupa simples do jogo, sem trocar pelo corpo animado
  const f = criarFigura({ ...o, proprio: true }), m = new THREE.MeshPhongMaterial({ color: cor, shininess: 18, specular: 0x1c1a16, emissive: 0x100d08 });
  f.g.traverse(q => { if (q.isMesh) q.material = m; }); if (o.coroa) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.125, .1, .16, 16), m); c.position.set(0, 1.86, -.01); f.g.add(c); const k = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), m); k.position.set(0, 1.72, -.13); f.g.add(k); } if (o.braco) f.arms[o.braco[0]].rotation.x = o.braco[1];
  f.g.position.set(x, y, z); f.g.rotation.y = ry; f.g.scale.setScalar(escala); f.g.name = 'estátua de santuário'; scene.add(f.g); return f;
}
function texturaAgua() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#4f93a6'; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(214,244,250,.28)'; c.lineWidth = 1;
  for (let i = 0; i < 20; i++) { const a = (i * 29) % 64, b = (i * 47) % 64; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 6, b - 3, a + 13, b + 1); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function espelho(scene, x, y, z, w, d) {
  const t = texturaAgua(); t.repeat.set(w / 1.5, d / 1.5); agua.push(t);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .88, roughness: .2, emissive: 0x0c2a34 })); m.position.set(x, y, z); m.name = 'água de santuário'; scene.add(m); return m;
}
function fio(scene, a, b, r = .035) {
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0] * 2) / 3, a[1], (a[2] + b[2] * 2) / 3), new THREE.Vector3(...b));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, r, 6), new THREE.MeshBasicMaterial({ color: 0xcfeaf2, transparent: true, opacity: .75 })));
}
export function pessoa(scene, x, z, olhar, o, { y = Hg(x, z), hidria, jarro, sentada, tarefa, colide = true } = {}) {
  const f = criarFigura(o); f.g.name = 'santuário · pessoa'; f.x = x; f.z = z; f.longe = 45; f.g.position.set(x, sentada ? y + sentada - .72 : y, z); f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z);
  if (hidria) anfora(f, true); if (sentada) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); }
  if (tarefa) f.tarefa = t => tarefa(f, t);
  scene.add(f.g); registrarNpc(f); SANTUARIOS.pessoas.push(f); if (colide) addCirc(x, z, .28, 'santuario-pessoa'); return f;
}
const mulher = (i, tunic, veil) => ({ dress: true, tunic, ...(veil ? { veil } : {}), skin: PELE[i % 3], hair: CABELO[i % 3] });
const braco = (i, r) => f => { f.arms[i].rotation.x = r; };
const giroOBB = (dx, dz) => Math.atan2(dz, dx);   // ângulo de addOBB para uma barreira comprida nessa direção
const cartao = (id, p, foco, regiao, r = 2.4) => { SANTUARIOS.cartoes[id] = { p, foco, regiao, r }; };

/* ---------- 1. Teseion: recinto fechado do herói, no quarteirão 079 ---------- */
// painel pintado, à moda dos vasos: figuras escuras sobre fundo claro (P)
function painel(desenho) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const k = c.getContext('2d');
  k.fillStyle = '#e9dcc0'; k.fillRect(0, 0, 512, 256); k.fillStyle = '#8e3b28'; k.fillRect(0, 0, 512, 14); k.fillRect(0, 242, 512, 14); k.fillStyle = '#3f5f7f'; k.fillRect(0, 14, 512, 5); k.fillRect(0, 237, 512, 5);
  const gente = (x, y, h, cor, virado = 1, escudo = false) => {
    k.save(); k.translate(x, y); k.scale(virado * h, h); k.fillStyle = k.strokeStyle = cor; k.lineCap = k.lineJoin = 'round';
    k.beginPath(); k.arc(0, -.9, .085, 0, 7); k.fill(); k.beginPath(); k.moveTo(-.1, -.78); k.lineTo(.12, -.78); k.lineTo(.15, -.38); k.lineTo(-.15, -.38); k.closePath(); k.fill();
    k.lineWidth = .075; k.beginPath(); k.moveTo(-.07, -.4); k.lineTo(-.18, -.2); k.lineTo(-.2, 0); k.lineTo(-.12, 0); k.moveTo(.07, -.4); k.lineTo(.17, -.22); k.lineTo(.12, 0); k.lineTo(.2, 0); k.stroke();
    k.lineWidth = .055; k.beginPath(); k.moveTo(.1, -.72); k.lineTo(.27, -.62); k.lineTo(.36, -.76); k.moveTo(-.08, -.72); k.lineTo(-.22, -.55); k.lineTo(-.12, -.44); k.stroke();
    if (escudo) { k.fillStyle = '#8e3b28'; k.beginPath(); k.arc(.2, -.58, .16, 0, 7); k.fill(); k.strokeStyle = '#e9dcc0'; k.lineWidth = .02; k.stroke(); }
    k.restore();
  };
  const cavalo = (x, y, h, cor, v = 1) => {
    k.save(); k.translate(x, y); k.scale(v * h, h); k.fillStyle = k.strokeStyle = cor; k.lineCap = k.lineJoin = 'round';
    k.beginPath(); k.ellipse(0, -.55, .36, .17, 0, 0, 7); k.fill(); k.beginPath(); k.moveTo(.2, -.62); k.lineTo(.42, -1.02); k.lineTo(.68, -.86); k.lineTo(.62, -.78); k.lineTo(.48, -.82); k.lineTo(.36, -.48); k.closePath(); k.fill();
    k.lineWidth = .07; for (const [a, b, d] of [[-.28, -.36, -.3], [-.2, -.1, -.14], [.22, .3, .26], [.28, .5, .42]]) { k.beginPath(); k.moveTo(a, -.45); k.lineTo(b, -.24); k.lineTo(d, 0); k.stroke(); }
    k.lineWidth = .05; k.beginPath(); k.moveTo(-.34, -.6); k.quadraticCurveTo(-.54, -.55, -.5, -.2); k.stroke(); k.restore();
  };
  const navio = (x, y) => {
    k.fillStyle = '#2c211b'; k.beginPath(); k.moveTo(x - 190, y - 48); k.quadraticCurveTo(x - 178, y, x - 130, y); k.lineTo(x + 130, y); k.lineTo(x + 190, y - 14); k.lineTo(x + 150, y - 34); k.lineTo(x - 140, y - 34); k.quadraticCurveTo(x - 172, y - 44, x - 176, y - 84); k.closePath(); k.fill();
    k.strokeStyle = '#2c211b'; k.lineWidth = 3; for (let i = -5; i < 6; i++) { k.beginPath(); k.moveTo(x + i * 23, y - 16); k.lineTo(x + i * 23 - 16, y + 20); k.stroke(); }
    k.lineWidth = 5; k.beginPath(); k.moveTo(x, y - 34); k.lineTo(x, y - 172); k.stroke(); k.fillStyle = '#b98a63'; k.beginPath(); k.moveTo(x - 72, y - 166); k.lineTo(x + 72, y - 166); k.quadraticCurveTo(x + 84, y - 120, x + 64, y - 84); k.lineTo(x - 64, y - 84); k.quadraticCurveTo(x - 50, y - 124, x - 72, y - 166); k.fill();
    k.strokeStyle = '#3f5f7f'; k.lineWidth = 4; k.beginPath(); for (let i = 0; i < 26; i++) k.lineTo(i * 21, y + 18 + (i % 2 ? 6 : 0)); k.stroke();
  };
  desenho({ gente, cavalo, navio });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function quadro(scene, tex, x, y, z, w, h, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x2a241a })); m.position.set(x, y, z); m.rotation.y = ry; m.name = 'pintura de santuário'; scene.add(m); }

// Teseion pela prancha C01 (D-181): mesmo lote, entrada e medidas; prédio, muro e cobertas vêm do Blender (teseion.glb)
function teseionNovo(scene, v) {
  const T = 'teseion', x = v.x, z = v.z, x0 = x - 8.5, x1 = x + 8.5, z0 = z - 6.75, z1 = z + 6.65, S = .6, zt = z - 2.2;   // zt: meio do templo
  pecaCapela(scene, x, z, ['Teseion recinto', 'Teseion templo', 'Teseion telhado'], 'teseion', 0, 150).then(g => g && g.traverse(m => { if (m.isMesh && /dourado|Junta|Madeira/.test(m.material.name)) m.material.emissive.setHex(/dourado/.test(m.material.name) ? 0x191510 : 0x140e08); }));   // sombra mais clara
  const par = (f, ...a) => { for (const s of [-1, 1]) f(s, ...a); }, lado = (s, a, b, c, d, tag = T) => barra(x + Math.min(s * a, s * b), x + Math.max(s * a, s * b), z + c, z + d, tag);
  barra(x0, x1, z0, z0 + .42, T); par(s => { lado(s, 8.08, 8.5, -6.75, 6.65); lado(s, 1.5, 8.5, 6.2, 6.7); lado(s, 1.5, 2.8, 5.94, 6.2); });
  // degraus e pórtico: dá para subir; a sala fica atrás da grade
  [[3.36, 4.26, .2], [3.08, 3.98, .4], [2.8, 3.7, S]].reverse().forEach(([a, b, y]) => addPiso(x - a, x + a, zt - b, zt + b, y));
  barra(x - 2.55, x + 2.55, zt - 3.5, zt + 1.78, T); par((s, i) => { for (const a of [.707, 2.12]) addCirc(x + s * a, zt + 3.22, .38, T); });
  addOBB(x, z + 3.6, .95, .72, 0, T + '-altar'); fogo(scene, x, 1.16, z + 3.6, .8);
  par(s => { lado(s, 7.35, 7.85, 1.5, 3.3); lado(s, 4.15, 7.85, -4.25, -3.88); for (const a of [4.15, 7.85]) addCirc(x + s * a, z - 2, .14, T); });
  // câmera: paredes da sala e painéis
  const oculta = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }), caixa = (cx, cy, cz, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), oculta); o.position.set(cx, cy, cz); o.name = T + ' · barreira da câmera'; scene.add(o); o.updateMatrixWorld(true); OCLUSORES.push(o); };
  caixa(x, 2.4, zt - .86, 5.1, 3.7, 5.26); par(s => caixa(x + s * 6, 1.3, z - 4.07, 3.6, 2, .2));
  const [az, ce] = pinturasTeseion(); quadro(scene, az, x - 6, 1.3, z - 4.0, 3.36, 1.56, 0); quadro(scene, ce, x + 6, 1.3, z - 4.0, 3.36, 1.56, 0);
  arquivoCapela('teseion').then(src => { const g = new THREE.Group(), o = pecaDe(src, 'Teseu'); o.traverse(m => { if (m.isMesh) m.material.emissive.setHex(0x100e0a); }); g.add(o); g.name = 'Teseu'; g.position.set(x, S + .84, zt - 2.5); g.scale.setScalar(.92); scene.add(g); SANTUARIOS.detalhes.push({ m: g, x, z, longe: 60 }); }).catch(e => console.warn('Estátua de Teseu indisponível:', e && e.message));
  // quem pede proteção senta na base do altar; um cidadão ouve
  pessoa(scene, x - .9, z + 3.6, [x - 4, z + 3.95], { short: true, tunic: 0x9a8a6c, skin: PELE[2], hair: CABELO[0] }, { y: 0, sentada: .36, colide: false });
  pessoa(scene, x - 2.0, z + 3.85, [x - .8, z + 3.6], { tunic: 0xe6dcc4, himation: 0xcbbd9c, beard: true, skin: PELE[0], hair: CABELO[3] }, { y: .05 });
  pessoa(scene, x + 4.7, z - 1.3, [x + 6.3, z - 4], { tunic: 0xd9cdb0, himation: 0x58627a, beard: true, skin: PELE[1], hair: CABELO[1] }, { y: .05, tarefa: braco(1, -1.1) });
  pessoa(scene, x + 7.52, z + 2.7, [x, z + 2.2], { tunic: 0xe4dac4, himation: 0x8e3b28, beard: true, skin: PELE[1], hair: CABELO[3] }, { y: 0, sentada: .53, colide: false });
  variar(pessoa(scene, x + 1.45, zt + 2.55, [x, zt], { short: true, tunic: 0xb98a4a, skin: PELE[0], hair: CABELO[2] }, { y: S }), 'oferente');
  SANTUARIOS.arvores.push([x - 6.9, z - .2, .8, 1], [x + 7.0, z - .3, .8, 4], [x - 5.4, z + 4.5, .95, 2], [x + 5.3, z + 4.5, .95, 5], [x - 6.6, z - 5.6, .75, 3]); SANTUARIOS.ciprestes.push([x + 6.4, z - 5.5, .82, 1], [x - 4.3, z - 5.7, .78, 2]);
  cartao('s_teseion', [x + 2.3, z + 3.9], [x, z - 1.75, 2.6], 'Atenas');
}
function pinturasTeseion() {   // citadas por Pausânias: atenienses contra amazonas; centauros e lápitas (P: o desenho é do jogo)
  const az = painel(({ gente, cavalo }) => { cavalo(130, 232, 170, '#5a3a24'); gente(128, 150, 105, '#8e3b28'); gente(225, 232, 165, '#2c211b', -1, true); gente(330, 232, 165, '#2c211b', 1, true); cavalo(425, 232, 160, '#2c211b', -1); gente(424, 158, 100, '#8e3b28', -1); });
  const ce = painel(({ gente, cavalo }) => { cavalo(120, 232, 150, '#5a3a24'); gente(170, 178, 120, '#5a3a24'); gente(255, 232, 170, '#2c211b', -1); cavalo(425, 232, 150, '#5a3a24', -1); gente(375, 178, 120, '#5a3a24', -1); gente(312, 232, 165, '#8e3b28', 1, true); });
  return [az, ce];
}
function teseion(scene, O) {
  const v = VISITAS.find(q => q.id === 's_teseion'); if (!v || !v.e) return;
  abrirLote(v);
  if (CAPELAS_NOVAS) return teseionNovo(scene, v);
  const T = 'teseion', x0 = v.x - v.w / 2, x1 = v.x + v.w / 2, z0 = v.z - v.d / 2, z1 = v.z + v.d / 2 - .1, y = v.cota, m = v.x;   // rua ao sul
  O.cx('terra', x0, x1, y - .4, y + .05, z0, z1, 0xb59c72);
  const hm = 2.3; muro(O, x0, x0 + .35, z0, z1, y, hm, T); muro(O, x1 - .35, x1, z0, z1, y, hm, T); muro(O, x0 + .35, x1 - .35, z0, z0 + .35, y, hm, T);
  muro(O, x0 + .35, m - 1.5, z1 - .35, z1, y, hm, T); muro(O, m + 1.5, x1 - .35, z1 - .35, z1, y, hm, T);
  for (const s of [-1, 1]) { O.box('reboco', m + s * 1.5, y, z1 - .18, .5, 2.75, .56, POROS[2]); } O.box('reboco', m, y + 2.75, z1 - .18, 3.9, .34, .66, POROS[0]);
  const q = templo(O, scene, T, { x: m, z: z0 + 4.55, y: y + .03, dir: 's', L: 7.4, W: 5.6, col: 4, r: .3, h: 3.1, vestibulo: 2 });
  const [az, ce] = pinturasTeseion();
  [[az, -1], [ce, 1]].forEach(([t, s]) => quadro(scene, t, m + s * 6, y + 1.35, z0 + .37, 4, 1.7, 0));
  // coberta de madeira sobre as pinturas
  for (const s of [-1, 1]) { const a = m + s * 6; O.viga('madeira', [a - 2, y + 2.3, z0 + 1.5], [a + 2, y + 2.3, z0 + 1.5], .14, COR.madeira); for (const k of [-1.9, 1.9]) { O.box('madeira', a + k, y, z0 + 1.5, .14, 2.3, .14, COR.madeira); addCirc(a + k, z0 + 1.5, .12, T); }
    OCLUSORES.push(telhas(scene, T + '-coberta', [[[a - 2.1, y + 2.85, z0 + .3], [a + 2.1, y + 2.85, z0 + .3], [a - 2.1, y + 2.38, z0 + 1.85], [a + 2.1, y + 2.38, z0 + 1.85]]])); }
  altar(O, m, y + .05, z1 - 2.6, 1.3, .9, .95, T + '-altar'); fogo(scene, m, y + 1.02, z1 - 2.6);
  // quem pede proteção senta junto do altar
  O.box('reboco', m - 2.6, y + .05, z1 - 2.5, 1.5, .4, .5, POROS[1]); addOBB(m - 2.6, z1 - 2.5, .75, .25, 0, T);
  pessoa(scene, m - 2.85, z1 - 2.5, [m - 1.6, z1 - .8], { short: true, tunic: 0x9a8a6c, skin: PELE[2], hair: CABELO[0] }, { y: y + .05, sentada: .42, colide: false });
  pessoa(scene, m - 1.7, z1 - 1.3, [m - 2.85, z1 - 2.5], { tunic: 0xe6dcc4, himation: 0xcbbd9c, beard: true, skin: PELE[0], hair: CABELO[3] }, { y: y + .05 });
  pessoa(scene, m + 5.2, z0 + 3.4, [m + 6, z0], { tunic: 0xd9cdb0, himation: 0x58627a, beard: true, skin: PELE[1], hair: CABELO[1] }, { y: y + .05, tarefa: braco(1, -1.1) });
  pessoa(scene, m + 6.4, z0 + 3.3, [m + 6, z0], { short: true, tunic: 0xcfc0a0, skin: PELE[0], hair: CABELO[2] }, { y: y + .05 });
  SANTUARIOS.arvores.push([x0 + 1.7, z1 - 2.2, .95, 1], [x1 - 1.8, z1 - 2.4, 1.05, 2.4]);
  cartao('s_teseion', [m + 1.9, z1 - 1.5], [m, z0 + 5, 2.6], 'Atenas');
}

/* ---------- 2 e 6 pelas pranchas C02 e C06 (D-179): recinto, templo, calçamento, pedestais, muros e banca vêm do Blender ---------- */
function pinturasDioscuros(scene, x, y, cz) {   // argonautas e filhas de Leucipo, dos dois lados da porta
  const argo = painel(({ navio, gente }) => { navio(250, 190); for (const i of [-2, -1, 1, 2]) gente(250 + i * 46, 158, 62, i % 2 ? '#8e3b28' : '#2c211b', i < 0 ? 1 : -1); });
  const caval = painel(({ cavalo, gente }) => { cavalo(130, 232, 175, '#2c211b'); gente(126, 152, 100, '#8e3b28'); cavalo(360, 232, 175, '#5a3a24'); gente(356, 152, 100, '#2c211b'); });
  [[argo, -1], [caval, 1]].forEach(([t, s]) => quadro(scene, t, x, y, cz + s * 1.36, 1.1, .85, Math.PI / 2));
}
function dioscurosNovo(scene) {
  const T = 'anakeion', x0 = 122.6, x1 = 134, z0 = 105.6, z1 = 115.2, cz = 110.4, e = .44;
  pecaCapela(scene, 128.3, cz, ['Anakeion recinto'], 'tripodes', 0, 75); pecaCapela(scene, 126.6, cz, ['Anakeion templo', 'Anakeion telhado'], 'tripodes', Math.PI / 2, 120);   // D-185: distâncias medidas; além delas a peça não ocupa nenhum ponto que se note na tela
  pinturasDioscuros(scene, 127.7 + .035, 2, cz);
  barra(x0, x0 + e, z0, z1, T); barra(x0, x1, z0, z0 + e, T); barra(x0, x1, z1 - e, z1, T); barra(x1 - .5, x1 + .06, z0, cz - 1.4, T); barra(x1 - .5, x1 + .06, cz + 1.4, z1, T);
  addOBB(126.6, cz, 3.36, 2.96, 0, T); addOBB(131.3, cz, .52, .72, 0, T + '-altar'); fogo(scene, 131.3, .95, cz, .85);
  // os gêmeos em bronze, de elmo e lança
  for (const s of [-1, 1]) addOBB(131.5, cz + s * 1.95, .58, .58, 0, T);
  arquivoCapela('tripodes').then(src => [['Castor', -1], ['Polux', 1]].forEach(([n, s]) => {
    const o = pecaDe(src, n), g = new THREE.Group(); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.emissive.setHex(0x10140c); } }); g.add(o);
    g.name = 'Dióscuro'; g.position.set(131.5, 1.06, cz + s * 1.95); g.rotation.y = Math.PI / 2; g.scale.setScalar(1.06); scene.add(g); SANTUARIOS.detalhes.push({ m: g, x: 131.5, z: cz, longe: 90 });
  })).catch(e => console.warn('Dióscuros indisponíveis:', e && e.message));
  pessoa(scene, 132.75, cz + 3.35, [131.5, cz + 1.95], { short: true, tunic: 0xcfc0a0, skin: PELE[1], hair: CABELO[0] }, { y: .05 });
  pessoa(scene, 132.35, cz - .35, [131.3, cz], { tunic: 0xe4dac4, himation: 0x8e3b28, beard: true, skin: PELE[0], hair: CABELO[2] }, { y: .05, tarefa: braco(1, -1.25) });
  SANTUARIOS.arvores.push([132.6, z0 + 1.35, .92, 2], [132.4, z1 - 1.05, .8, 4], [123.6, z0 + .95, .85, 1]);
  cartao('s_dioscuros', [135.3, cz], [128, cz, 1.9], 'Atenas');
}
// muros e canteiros da rua: [x, z, x, z] das duas pontas, como saem de gerar_tripodes.py
const RUA_MUROS = [[146.87, 103.14, 145.53, 110.11], [145.1, 112.37, 144.1, 117.57], [131.68, 121.3, 127.45, 125.83], [126.22, 127.15, 122.67, 130.95], [121.58, 132.12, 117.76, 136.21]];
const RUA_CANTEIROS = [[143.99, 109.4, 143.53, 111.76], [128.14, 127.29, 126.63, 128.9], [135.63, 129.09, 133.72, 131.13], [129.96, 135.15, 127.92, 137.35]];
function tripodesNovo(scene) {
  const T = 'tripode', alto = [.3, 1.2, 1.2];
  pecaCapela(scene, 138, 118, ['Rua'], 'tripodes', 0, 130);
  TRIPODES.forEach(([x, z, tipo]) => { const g = Math.atan2(z > 121 ? 30 : 52, z > 121 ? -28 : -10); if (tipo === 2) addCirc(x, z, .95, T); else addOBB(x, z, tipo ? .8 : .68, tipo ? .8 : .68, g, T); });
  for (const [L, e, t] of [[RUA_MUROS, .26, 'rua-muro'], [RUA_CANTEIROS, .4, 'rua-canteiro']]) for (const [a, b, c, d] of L) { const l = Math.hypot(c - a, d - b), n = Math.ceil(l / 1.2); for (let i = 0; i < n; i++) { const k = (i + .5) / n; addOBB(a + (c - a) * k, b + (d - b) * k, l / n / 2 + .02, e, giroOBB(c - a, d - b), t); } }
  addOBB(142.56, 121, 1.35, 1.05, giroOBB(-.272, .962), 'rua-banca');
  arquivoCapela('tripodes').then(src => pecaDe(src, 'Tripode').traverse(q => {
    if (!q.isMesh) return; const m = new THREE.InstancedMesh(q.geometry, new THREE.MeshPhongMaterial({ map: q.material.map, color: 0xb4b79c, shininess: 34, specular: 0x3a3620, emissive: 0x0c0a04 }), TRIPODES.length), o = new THREE.Object3D();
    TRIPODES.forEach(([x, z, tipo], i) => { o.position.set(x, alto[tipo], z); o.rotation.y = i * 1.3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.name = 'trípodes de bronze'; m.castShadow = true; m.frustumCulled = false; scene.add(m); SANTUARIOS.detalhes.push({ m, x: 134, z: 118, longe: 105 });
  })).catch(e => console.warn('Trípodes indisponíveis:', e && e.message)); SANTUARIOS.tripodes = TRIPODES.length;
  pessoa(scene, 141.9, 112.9, [143.6, 111.6], { tunic: 0xe6dcc4, himation: 0x8e3324, beard: true, skin: PELE[0], hair: CABELO[1] }, { tarefa: (f, t) => { f.arms[1].rotation.x = -1.4 + Math.sin(t * .9) * .15; } });
  pessoa(scene, 142.1, 114.1, [143.6, 111.6], { short: true, tunic: 0xcfc0a0, skin: PELE[1], hair: CABELO[2] });
  pessoa(scene, 142.88, 121.0, [139, 120], mulher(1, 0xc9a06a), { sentada: .42, y: 0, colide: false, tarefa: (f, t) => { const s = Math.sin(t * 1.9) * .12; f.arms[0].rotation.x = -.85 + s; f.arms[1].rotation.x = -.85 - s; } });
  SANTUARIOS.arvores.push([146.45, 111.41, 1.15, 1], [147.9, 107.2, 1.2, 3], [146.3, 115.1, .95, 5], [128.0, 122.4, 1.1, 2], [123.7, 127.2, 1.2, 4], [118.5, 132.6, 1.1, 6]); SANTUARIOS.ciprestes.push([148.2, 109.6, .9, 1], [126.2, 124.4, .85, 3]);
  cartao('s_tripodes', [138.7, 114.9], [135.8, 116.9, 1.8], 'Atenas');
}

/* ---------- 2. Anakeion, o recinto dos Dióscuros, ao pé da encosta leste ---------- */
function dioscuros(scene, O) {
  if (CAPELAS_NOVAS) return dioscurosNovo(scene);
  const T = 'anakeion', x0 = 122.6, x1 = 134, z0 = 105.6, z1 = 115.2, y = Math.max(Hg(x0, z0), 0), cz = (z0 + z1) / 2;
  O.cx('terra', x0, x1, y - .3, y + .05, z0, z1, 0xb59c72);
  muro(O, x0, x0 + .35, z0, z1, y, 1.25, T, BRUTA); muro(O, x0 + .35, x1 - .35, z0, z0 + .35, y, 1.25, T, BRUTA); muro(O, x0 + .35, x1 - .35, z1 - .35, z1, y, 1.25, T, BRUTA);
  muro(O, x1 - .35, x1, z0, cz - 1.4, y, 1.25, T, BRUTA); muro(O, x1 - .35, x1, cz + 1.4, z1, y, 1.25, T, BRUTA);
  for (const s of [-1, 1]) O.box('reboco', x1 - .18, y, cz + s * 1.4, .5, 1.75, .5, POROS[2]);
  const q = templo(O, scene, T, { x: 126.6, z: cz, y: y + .03, dir: 'e', L: 5.6, W: 4.8, col: 2, r: .27, h: 2.75, vestibulo: 1.7, porta: [1.1, 2.1], faixa: 0x8e3b28 });
  // antas ao lado das duas colunas e as pinturas no fundo do pórtico (argonautas; as filhas de Leucipo)
  const argo = painel(({ navio, gente }) => { navio(250, 190); for (const i of [-2, -1, 1, 2]) gente(250 + i * 46, 158, 62, i % 2 ? '#8e3b28' : '#2c211b', i < 0 ? 1 : -1); });
  const caval = painel(({ cavalo, gente }) => { cavalo(130, 232, 175, '#2c211b'); gente(126, 152, 100, '#8e3b28'); cavalo(360, 232, 175, '#5a3a24'); gente(356, 152, 100, '#2c211b'); });
  [[argo, -1], [caval, 1]].forEach(([t, s]) => quadro(scene, t, 126.6 + q.fr + .012, q.s + 1.35, cz + s * 1.32, 1.18, .95, Math.PI / 2));
  // os gêmeos em bronze (as estátuas de herói que a Ágora já tem)
  for (const s of [-1, 1]) {
    const x = 131.6, z = cz + s * 3.1; O.box('reboco', x, y - .1, z, 1.3, .5, 1.3, POROS[1]); O.box('reboco', x, y + .4, z, 1.05, .5, 1.05, POROS[2]); addOBB(x, z, .65, .65, 0, T);
  }
  carregarGLBLocal('./modelos/agora/estatuas-agora.glb').then(({ scene: src }) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x7d6238, metalness: .4, roughness: .42, emissive: 0x1c1307 });
    for (const s of [-1, 1]) {
      const e = src.getObjectByName(s < 0 ? 'heroi_a' : 'heroi_b').clone(true); e.traverse(m => { if (m.isMesh) m.material = mat; }); e.position.set(131.6, y + .9, cz + s * 3.1); e.rotation.y = Math.PI / 2; e.name = 'Dióscuro'; scene.add(e); SANTUARIOS.detalhes.push({ m: e, x: 131.6, z: cz });
    }
  }).catch(e => console.warn('Dióscuros indisponíveis:', e && e.message));
  altar(O, 131.3, y + .05, cz, .8, 1.1, .85, T + '-altar'); fogo(scene, 131.3, y + .93, cz, .85);
  pessoa(scene, 132.8, cz + 1.9, [131.6, cz + 3.1], { short: true, tunic: 0xcfc0a0, skin: PELE[1], hair: CABELO[0] }, { y: y + .05 });
  pessoa(scene, 132.6, cz - 1.3, [131.3, cz], { tunic: 0xe4dac4, himation: 0x8c6c4e, beard: true, skin: PELE[0], hair: CABELO[2] }, { y: y + .05, tarefa: braco(1, -1.25) });
  cartao('s_dioscuros', [135.3, cz], [128, cz, 1.9], 'Atenas');
}

/* ---------- 3. Aglauro: a gruta grande da encosta leste, com altar embaixo ---------- */
// Aglauro pela prancha C03 (D-182): altares, nicho e ofertas nos lugares de sempre; a gruta é da rocha da Acrópole e continua sem acesso
function aglauroNovo(scene) {
  const T = 'aglauro', x = 126.1, z = 78.2;
  pecaCapela(scene, x, z, ['Aglauro rocha', 'Aglauro altares'], 'aglauro', 0, 150).then(g => g && g.traverse(m => { if (!m.isMesh) return; if (/dourado/.test(m.material.name)) m.material.emissive.setHex(0x191510); if (/encosta/.test(m.material.name)) m.material.emissive.setHex(0x080603); if (/rocha/.test(m.parent.name + m.name)) OCLUSORES.push(m); }));
  barra(124.2, 125.5, z - 4.2, z + 4.4, T); addOBB(x, z, .46, .56, 0, T + '-altar'); addCirc(x - .02, z - 1.0, .3, T); addCirc(x - .1, z + .95, .22, T); for (const s of [2.3, 3.15, -3.1]) addCirc(x - .5, z + s, .5, T);
  addCirc(x + 3.4, z - 1.55, .3, T); addCirc(x + 4.6, z - 1.75, .2, T);
  fogo(scene, 121.7, 6.24, z, 1.1); fogo(scene, x, .92, z, .7);
  // o fogo clareia o fundo da gruta: um brilho pintado, sem luz de verdade
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), d = k.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,170,80,.75)'); d.addColorStop(.45, 'rgba(230,120,45,.28)'); d.addColorStop(1, 'rgba(200,90,30,0)'); k.fillStyle = d; k.fillRect(0, 0, 64, 64);
  const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 })); b.position.set(120.9, 6.9, z); b.scale.set(5.2, 4, 1); b.name = 'brilho da gruta'; scene.add(b); SANTUARIOS.detalhes.push({ m: b, x, z, longe: 90 });
  // um jovem jura e a sacerdotisa acompanha
  const j = pessoa(scene, x + 1.05, z + .25, [x, z], { short: true, tunic: 0xe9e1cf, himation: 0x6b4a34, skin: PELE[1], hair: CABELO[0] }); j.raiseT = 1;
  pessoa(scene, x + .3, z + 1.65, [x + .2, z], mulher(0, 0xe9dfc8, 0xd8c6a4), { tarefa: braco(1, -.95) });
  pessoa(scene, 130.9, z - 1.25, [127.6, z], { tunic: 0xd9cdb0, himation: 0x8d8467, beard: true, skin: PELE[0], hair: CABELO[3] });
  SANTUARIOS.ciprestes.push([124.7, 73.1, .8, 1]);
  cartao('s_aglauro', [128.7, z + 1], [124, z, 3.4], 'Acrópole');
}
function aglauro(scene, O) {
  if (CAPELAS_NOVAS) return aglauroNovo(scene);
  const T = 'aglauro', z = 78.2;
  // placa de oferenda e nicho cortado na rocha, no lugar de uma subida que ninguém conhece
  parede(O, 124.55, 124.95, .3, 1.75, z - .62, z + .62); O.cx('liso', 124.95, 124.97, .72, 1.5, z - .34, z + .34, 0x5a4c3a); O.box('reboco', 125.05, .62, z, .3, .1, 1, POROS[2]); addOBB(124.8, z, .4, .75, 0, T);
  for (const [a, b, c, d, s] of [[125.3, .2, z - 1.5, .55, 3], [125.2, .25, z + 1.55, .65, 5], [124.5, .8, z - 1.1, .75, 8], [124.4, .9, z + 1.2, .8, 10], [124.2, 1.75, z + .1, .7, 12]]) rocha(O, a, b, c, d, d * .8, d, s);
  for (const s of [-1, 1]) addCirc(125.25, z + s * 1.55, .5, T);
  altar(O, 121.7, 5.22, z, .8, 1, .8, null); fogo(scene, 121.7, 6.05, z, 1.1);   // dentro da gruta: aparece de longe
  altar(O, 126.1, .08, z, .7, .9, .85, T + '-altar'); fogo(scene, 126.1, .96, z, .8);
  vasos(scene, 'hidria', [[126.05, .04, z - .92, .7], [126.2, .02, z + .95, .75, 1], [126.45, 0, z + 1.25, .55, 2], [125.08, .72, z - .16, .6], [125.08, .72, z + .18, .5, 1]], 0xb8663c);
  // um jovem jura e a sacerdotisa acompanha
  const j = pessoa(scene, 127.35, z + .1, [126.1, z], { short: true, tunic: 0xe9e1cf, himation: 0x6b4a34, skin: PELE[1], hair: CABELO[0] }); j.raiseT = 1;
  pessoa(scene, 126.5, z - 1.35, [127, z], mulher(0, 0xe9dfc8, 0xd8c6a4), { tarefa: braco(1, -.95) });
  pessoa(scene, 130.9, z - 1.25, [127.6, z], { tunic: 0xd9cdb0, himation: 0x8d8467, beard: true, skin: PELE[0], hair: CABELO[3] });
  cartao('s_aglauro', [128.7, z + 1], [124, z, 3.4], 'Acrópole');
}

/* ---------- 4. Clepsidra: a fonte ao pé da encosta noroeste ---------- */
// Refeita pela prancha C04 (D-175): rocha, nicho em arco, tanque, lajes, muros e plantas vêm prontos do Blender; aqui ficam a água, os vasos, as pessoas e as barreiras.
// ?clepsidra=antiga volta à versão anterior.
function clepsidraNova(scene) {
  const T = 'clepsidra', x = 14.4, z = 54.6;
  SANTUARIOS.clepsidra = carregarGLBLocal('modelos/clepsidra/clepsidra.glb').then(gl => {
    const o = gl.scene; corrigirMateriais(o); o.name = 'fonte Clepsidra'; o.position.set(x, 0, z); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(o);
  }).catch(e => console.warn('Fonte Clepsidra indisponível:', e && e.message));
  barra(x - 1.42, x + 1.42, z - .5, z + 1.2, T); barra(x - 5.4, x - 1.4, z - .1, z + 3, T); barra(x + 1.4, x + 5.4, z - .1, z + 3, T); barra(x + 1.95, x + 2.95, z - .57, z, T);   // tanque, paredão e ressalto
  for (const s of [-1, 1]) { barra(x + s * 3.12 - .24, x + s * 3.12 + .24, z - 4.3, z, T); barra(x + s * 2.33 - 1.02, x + s * 2.33 + 1.02, z - 4.38, z - 3.86, T); addCirc(x + s * 4.75, z - .8, .85, T); }
  const m = espelho(scene, x, .5, z + .35, 2.3, 1.25); m.material.color.setHex(0x5f9fb0); m.material.opacity = .86;
  fio(scene, [x, 1.46, z + .50], [x, .5, z + .16], .062);
  const a = new THREE.Mesh(new THREE.RingGeometry(.5, .72, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdff0f0, transparent: true, depthWrite: false })); a.position.set(x, .512, z + .16); a.name = 'onda da bica'; scene.add(a); ondas.push(a);
  vasos(scene, 'hidria', [[x + 2.45, .56, z - .26, 1], [x + .62, .08, z - .82, .95, 1], [x - 1.62, .08, z - 2.62, 1, 2]], 0xb8663c);
  // as quatro pessoas da prancha: o homem que enche o vaso, a que sai com a hídria na cabeça, a mais velha ajoelhada e a que chega com o vaso nos braços
  pessoa(scene, x + 1.02, z - .98, [x + .55, z - .2], { short: true, tunic: 0xe6d8b8, himation: 0x5a7690, beard: true, skin: PELE[1], hair: CABELO[0] }, { y: .08, tarefa: (f, t) => { const s = Math.sin(t * 1.3) * .1; f.arms[0].rotation.x = -.85 + s; f.arms[1].rotation.x = -.85 - s; } });
  pessoa(scene, x + 1.05, z - 5.6, [x + 3, z - 9], mulher(0, 0xe9dfc8), { hidria: true });
  const v = pessoa(scene, x - 1.75, z - 3.12, [x - 1.6, z - 2.4], { tunic: 0x58627a, veil: 0xe4dcc8, skin: PELE[1], hair: 0xb8b0a4 }, { y: .08 - .3, tarefa: (f, t) => { const s = Math.sin(t * 1.1) * .08; f.arms[0].rotation.x = -1.0 + s; f.arms[1].rotation.x = -1.0 - s; } }); v.kneel = true; v.legs.forEach(l => { l.visible = false; });
  pessoa(scene, x - 2.3, z - 1.35, [x, z - .6], mulher(2, 0xe4d2b0), { y: .08, jarro: true, tarefa: (f, t) => { f.arms[0].rotation.x = -.95; f.arms[1].rotation.x = -.95 + Math.sin(t * .9) * .05; } });
  cartao('s_clepsidra', [x + .3, z - 4.9], [x, z, 1.5], 'Acrópole');
}
function clepsidra(scene, O) {
  if (CLEPSIDRA_NOVA) return clepsidraNova(scene);
  const T = 'clepsidra', x = 14.4, z = 54.6, y = 0;
  O.cx('reboco', x - 3.3, x + 3.3, -.4, .07, z - 4.3, z, 0x9d9075);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) O.cx('reboco', x - 3.26 + i * .935, x - 3.26 + i * .935 + .91, 0, .09, z - 4.26 + j * .84, z - 4.26 + j * .84 + .81, POROS[(i * 3 + j * 5) % 3]);   // pátio de lajes
  parede(O, x - 3.3, x - 1.35, -.3, 2.7, z, z + .55); parede(O, x + 1.35, x + 3.3, -.3, 2.7, z, z + .55); O.cx('reboco', x - 1.75, x + 1.75, 2.12, 2.7, z - .04, z + .55, POROS[2]); O.cx('reboco', x - 3.45, x + 3.45, 2.7, 2.88, z - .12, z + .7, POROS[0]);
  O.cx('liso', x - 1.35, x + 1.35, 0, 2.12, z + 1.6, z + 1.66, 0x2b2620); for (const s of [-1, 1]) O.cx('reboco', x + s * 1.35 - .05, x + s * 1.35 + .05, 0, 2.12, z + .5, z + 1.65, 0x5e5342); O.cx('reboco', x - 1.4, x + 1.4, 2.05, 2.14, z + .5, z + 1.65, 0x4a4134);
  parede(O, x - 1.35, x + 1.35, 0, .72, z - .02, z + .24); O.cx('reboco', x - 1.42, x + 1.42, .72, .82, z - .08, z + .28, POROS[2]); espelho(scene, x, .62, z + .9, 2.7, 1.35);
  O.cil('liso', x, 1.32, z + 1.5, .1, .1, .1, 0x6d6048); fio(scene, [x, 1.36, z + 1.55], [x, .62, z + 1.0]);
  barra(x - 3.3, x + 3.3, z - .05, z + .6, T);
  for (const s of [-1, 1]) { const a = x + s * 3.15; parede(O, a - .16, a + .16, -.3, 1.05, z - 2.6, z); O.cx('reboco', a - .22, a + .22, 1.05, 1.16, z - 2.66, z, POROS[2]); barra(a - .16, a + .16, z - 2.6, z, T); }
  for (const [a, b, c, d, e, f, s] of [[-2.7, 3.1, 1.5, 1.5, 1, 1.2, 3], [-.6, 3.4, 1.7, 1.6, 1.05, 1.3, 7], [1.7, 3.3, 1.6, 1.5, 1.1, 1.2, 11], [3.5, 1.6, 1.3, 1.1, 1.7, 1.1, 4], [-3.8, 1.2, 1.2, 1.1, 1.6, 1.1, 9]]) rocha(O, x + a, b, z + c, d, e, f, s);
  for (const s of [-1, 1]) addCirc(x + s * 3.7, z + 1.1, .9, T);
  vasos(scene, 'hidria', [[x - 1, .82, z + .1, .75], [x - 2.6, .09, z - .5, 1], [x - 2.2, .09, z - .95, .85, 2], [x + 2.65, .09, z - .45, .95, 1]], 0xb8663c);
  pessoa(scene, x + .55, z - .75, [x + .4, z + 1], mulher(1, 0x9a4f36), { y: .09, tarefa: (f, t) => { const s = Math.sin(t * 1.3) * .12; f.arms[0].rotation.x = -.95 + s; f.arms[1].rotation.x = -.95 - s; } });
  pessoa(scene, x - 1.7, z - 2.5, [x + .4, z - .9], mulher(0, 0xe4dac4), { y: .09, hidria: true });
  pessoa(scene, x + 2.1, z - 2.9, [x - 1.6, z - 2.4], mulher(2, 0x58627a, 0xd8c6a4), { y: .09, tarefa: (f, t) => { f.arms[1].rotation.x = -.7 + Math.sin(t * 1.7) * .2; } });
  cartao('s_clepsidra', [x + .3, z - 4.9], [x, z, 1.5], 'Acrópole');
}

/* ---------- 5 e 7 pelas pranchas C05 e C07 (D-178): a pedra, o telhado e o verde vêm prontos do Blender; aqui ficam estátuas, vasos, pombas, pessoas e barreiras ----------
   ?capelas=antigas volta à versão anterior. */
let capelas = {};
export const arquivoCapela = arq => capelas[arq] = capelas[arq] || carregarGLBLocal('modelos/santuarios/' + arq + '.glb').then(gl => { corrigirMateriais(gl.scene); return gl.scene; });
export const pecaDe = (src, n) => { const o = src.getObjectByName(n) || src.getObjectByName(n.replace(/ /g, '_')); if (!o) throw new Error('peça ' + n); return o; };
export function pecaCapela(scene, x, z, nomes, arq = 'santuarios', giro = 0, longe = 130) {
  const g = new THREE.Group(); g.name = 'santuário · ' + nomes[0]; g.position.set(x, 0, z); g.rotation.y = giro; scene.add(g); SANTUARIOS.detalhes.push({ m: g, x, z, longe });
  return arquivoCapela(arq).then(src => { for (const n of nomes) {
    const o = pecaDe(src, n);
    o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (/telhado/.test(n)) OCLUSORES.push(m); } }); g.add(o);
  } g.updateMatrixWorld(true); return g; }).catch(e => console.warn('Capela indisponível:', e && e.message));
}
function pandemosNovo(scene, O) {
  const T = 'pandemos', x = 22.9, z = 115.9, piso = .43;
  pecaCapela(scene, x, z, ['Pandemos', 'Pandemos telhado']);
  for (const [s, tom, r] of [[-1, 0xd2c7b1, .84], [1, 0xc9bda5, .8]]) estatua(scene, x + s * .62, piso + .53, z - .62, 0, { dress: true, himation: 1, veil: s > 0 ? 1 : undefined, coroa: s < 0, braco: [s < 0 ? 1 : 0, -.95] }, r, tom);
  addOBB(x, z + .03, 2.02, 1.55, 0, T); for (const s of [-1, 1]) addCirc(x + s * 2.42, z + .9, .34, T + '-vaso');
  // mureta oeste recuada para fora da rua do teatro (D-184) e pedras com barreira
  addOBB(x + 3.3, z - .35, 1.1, .75, 0, T); for (const [a, b, r] of [[-2.7, .1, .4], [-3.2, -.35, .4], [-3.5, -.9, .4], [-3.7, -1.6, .4], [-2.95, -1.3, .65], [-2.5, -2.2, .75], [-4.1, -2.3, .45], [3.1, -1.4, .75]]) addCirc(x + a, z + b, r, T);
  addOBB(x, z + 3, .62, .46, 0, T + '-altar'); fogo(scene, x, .88, z + 3, .8);
  const pomba = (a, b, c, g, k = 1) => {   // pomba branca: corpo, cabeça, bico, cauda e asas fechadas
    const f = (geo, cor, dx, dy, dz, o = {}) => O.parte('liso', geo, cor, a + (Math.sin(g) * dz + Math.cos(g) * dx) * k, b + dy * k, c + (Math.cos(g) * dz - Math.sin(g) * dx) * k, { ry: g, ...o });
    f(new THREE.SphereGeometry(.085 * k, 10, 8), 0xf7f3ea, 0, .095, 0, { sx: .85, sy: .85, sz: 1.45 }); f(new THREE.SphereGeometry(.045 * k, 8, 6), 0xf7f3ea, 0, .185, .1); f(new THREE.SphereGeometry(.016 * k, 6, 4), 0xc98a5a, 0, .18, .148);
    f(new THREE.BoxGeometry(.07 * k, .014 * k, .15 * k), 0xddd6c8, 0, .09, -.17); for (const s of [-1, 1]) { f(new THREE.SphereGeometry(.07 * k, 8, 6), 0xe9e3d6, s * .055, .105, -.025, { sx: .35, sy: .75, sz: 1.5 }); f(new THREE.BoxGeometry(.012 * k, .05 * k, .012 * k), 0xc0765a, s * .03, .025, .01); }
  };
  pomba(x - 1.05, 3.62, z + .55, .5); pomba(x + .12, 4.03, z + .95, -.4); pomba(x + 1.62, .07, z + 1.95, 1.2); pomba(x - 1.45, .07, z + 2.25, 2.6); pomba(x - 1.1, .07, z + 2.6, 4.3, .92); pomba(x + 1.5, .07, z + 3.5, 5.2); pomba(x + .3, .87, z + 2.72, 1, .92);
  pessoa(scene, x + .35, z + 4.15, [x, z + 1], mulher(0, 0xd8a98c), { y: .07, tarefa: braco(1, -1.2) });
  pessoa(scene, x - 1.65, z + 1.85, [x - .2, z + 1], { tunic: 0xe9e1cf, himation: 0x8e3b28, beard: true, skin: PELE[1], hair: CABELO[1] }, { y: .07 });
  SANTUARIOS.arvores.push([x + 4.1, z - 1.6, 1.05, 2]); SANTUARIOS.ciprestes.push([x - 3.9, z - 1.7, .82, 1]);
  cartao('s_pandemos', [x + 2.4, z + 5.1], [x, z, 1.8], 'Acrópole');
}
// lutróforos da prancha: barro claro com faixas, uma noiva e uma palmeta pintadas; corpo fino, gargalo alto e duas asas
function lutroforos(scene, pontos) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const k = c.getContext('2d'), E = '#8e3b24', Y = v => 512 * (1 - v);   // v = altura no vaso, de 0 a 1
  k.fillStyle = '#d9a372'; k.fillRect(0, 0, 512, 512); k.fillStyle = '#ecd2a8'; k.fillRect(0, Y(.55), 512, Y(.2) - Y(.55)); k.fillRect(0, Y(.9), 512, Y(.7) - Y(.9));
  for (const [v, h] of [[0, .07], [.18, .02], [.205, .008], [.55, .02], [.58, .008], [.685, .015], [.9, .015], [.955, .045]]) { k.fillStyle = E; k.fillRect(0, Y(v + h), 512, 512 * h); }
  k.strokeStyle = E; k.lineWidth = 4; k.beginPath(); for (let i = 0; i <= 32; i++) { const x = i * 16, y = Y(.635) + (i % 2 ? 9 : -9); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke();
  const moca = x => { const b = Y(.225), h = 150; k.fillStyle = E; k.beginPath(); k.arc(x, b - h * .93, 10, 0, 7); k.fill(); k.beginPath(); k.moveTo(x - 9, b - h * .84); k.lineTo(x + 9, b - h * .84); k.lineTo(x + 12, b - h * .5); k.lineTo(x + 24, b); k.lineTo(x - 24, b); k.lineTo(x - 12, b - h * .5); k.closePath(); k.fill(); k.lineWidth = 6; k.lineCap = 'round'; k.beginPath(); k.moveTo(x + 7, b - h * .8); k.lineTo(x + 27, b - h * .62); k.lineTo(x + 40, b - h * .74); k.stroke(); k.strokeStyle = '#ecd2a8'; k.lineWidth = 2; for (const d of [-8, 0, 8]) { k.beginPath(); k.moveTo(x + d * .5, b - h * .45); k.lineTo(x + d * 1.6, b - 4); k.stroke(); } k.strokeStyle = E; };
  const palma = (x, y, r) => { k.lineWidth = 5; k.lineCap = 'round'; for (let i = -3; i <= 3; i++) { const a = i * .42; k.beginPath(); k.moveTo(x, y); k.quadraticCurveTo(x + Math.sin(a) * r * .5, y - Math.cos(a) * r * .9, x + Math.sin(a) * r, y - Math.cos(a) * r); k.stroke(); } for (const s of [-1, 1]) { k.beginPath(); k.arc(x + s * r * .32, y + r * .22, r * .22, 0, 5); k.stroke(); } };
  for (let i = 0; i < 2; i++) { moca(64 + i * 256); palma(192 + i * 256, Y(.3), 66); } for (let i = 0; i < 6; i++) palma(43 + i * 85, Y(.75), 34);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  const pf = [[.01, 0], [.1, 0], [.105, .035], [.06, .075], [.055, .1], [.11, .2], [.165, .36], [.185, .5], [.17, .6], [.11, .68], [.062, .74], [.05, .82], [.05, .98], [.075, 1.06], [.135, 1.13], [.14, 1.16], [.11, 1.16], [.045, 1.04]];
  const g = new THREE.LatheGeometry(pf.map(q => new THREE.Vector2(...q)), 24), uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < ps.count; i++) uv.setY(i, ps.getY(i) / 1.165);
  const mat = new THREE.MeshPhongMaterial({ map: t, shininess: 22, specular: 0x2a2018, emissive: 0x1c120a, side: THREE.DoubleSide }), asa = [];
  const curva = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * .13, .64], [s * .2, .74], [s * .19, .9], [s * .12, 1.06], [s * .09, 1.09]].map(([a, b]) => new THREE.Vector3(a, b, 0))), 12, .014, 6); asa.push(curva(-1), curva(1));
  const barro = new THREE.MeshPhongMaterial({ color: 0x9a4a2c, shininess: 20, specular: 0x241a14, emissive: 0x1c0e08 }), o = new THREE.Object3D();
  for (const [geo, m0] of [[g, mat], [asa[0], barro], [asa[1], barro]]) {
    const m = new THREE.InstancedMesh(geo, m0, pontos.length); pontos.forEach(([x, y, z, s = 1, ry = 0], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.name = 'lutróforos pintados'; m.castShadow = true; m.frustumCulled = false; scene.add(m); SANTUARIOS.detalhes.push({ m, x: pontos[0][0], z: pontos[0][2] });
  }
}
function ninfaNova(scene, O) {
  const T = 'ninfa', cx = 35.6, cz = 121.8, rx = 4.6, rz = 3.5, n = 30;
  pecaCapela(scene, cx, cz, ['Ninfa']);
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, da = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))); if (da > .33) addOBB(cx + Math.cos(a) * rx, cz + Math.sin(a) * rz, .5, .27, Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx), T); }
  addOBB(cx, cz - .5, .64, .52, 0, T + '-altar'); addOBB(cx, cz - 2.55, 2, .3, 0, T); addOBB(cx + 1.02, cz + 2.92, .3, .22, 0, T);
  lutroforos(scene, [[cx - 1.25, .455, cz - 2.55, 1, .3], [cx - .5, .455, cz - 2.56, 1.1, 1.75], [cx + .28, .455, cz - 2.54, .98, 3.3]]);
  // páteras de oferenda: no banco, na beira do altar e no chão
  const tig = new THREE.LatheGeometry([[.01, 0], [.05, 0], [.055, .015], [.12, .065], [.125, .075], [.112, .07], [.04, .025], [.01, .022]].map(q => new THREE.Vector2(...q)), 16);
  for (const [a, b, c] of [[1.15, .46, -2.52], [.42, .7, -.26], [-.95, .03, .35]]) O.parte('liso', tig, 0xb0603a, cx + a, b, cz + c);
  // a noiva, a mãe e a menina que traz o vaso
  pessoa(scene, cx - .1, cz + 1.0, [cx, cz - .5], mulher(0, 0xd9803e, 0xe0a04a), { y: .02, tarefa: (f, t) => { f.arms[0].rotation.x = f.arms[1].rotation.x = -.9 + Math.sin(t * .8) * .06; } });
  pessoa(scene, cx + 1.7, cz - .1, [cx, cz - .5], mulher(1, 0xe4dac4, 0x8c6c4e), { y: .02, tarefa: braco(0, -.9) });
  const m = pessoa(scene, cx - 1.75, cz + .75, [cx, cz - .5], mulher(2, 0xe9dfc8), { y: .02, hidria: true }); m.g.scale.setScalar(.82);
  SANTUARIOS.arvores.push([cx - 5.7, cz - 2.2, 1.2, 1]); SANTUARIOS.ciprestes.push([cx + 1.6, cz - 4.6, .9, 2], [cx + 2.7, cz - 4.3, .75, 4]);
  cartao('s_ninfa', [cx, cz + 4.9], [cx, cz - .6, 1.1], 'Acrópole');
}

/* ---------- 5. Afrodite Pândemos e Peitó: capelinha aberta na encosta sudoeste ---------- */
function pandemos(scene, O) {
  if (CAPELAS_NOVAS) return pandemosNovo(scene, O);
  const T = 'pandemos', x = 22.9, z = 115.9, y = 0;
  O.cx('reboco', x - 2, x + 2, -.4, .22, z - 1.5, z + 1.25, POROS[1]); O.cx('reboco', x - 1.75, x + 1.75, .22, .42, z - 1.4, z + .95, POROS[2]);
  parede(O, x - 1.6, x + 1.6, .42, 2.75, z - 1.35, z - 1.05); parede(O, x - 1.6, x - 1.3, .42, 2.75, z - 1.05, z + .1); parede(O, x + 1.3, x + 1.6, .42, 2.75, z - 1.05, z + .1);
  for (const s of [-1, 1]) colunaDorica(O, x + s * 1.35, .42, z + .62, 2.33, .17, COR.marmore);
  O.cx('liso', x - 1.68, x + 1.68, 2.75, 3.05, z - 1.4, z + .86, COR.marmore); O.cx('liso', x - 1.7, x + 1.7, 2.84, 2.95, z + .86, z + .88, 0x3f5f7f); O.cx('liso', x - 1.85, x + 1.85, 3.05, 3.16, z - 1.5, z + 1, COR.marmore);
  O.parte('liso', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x - 1.8, 3.16, z + .84, x + 1.8, 3.16, z + .84, x, 3.86, z + .84], 3)), COR.marmore, 0, 0, 0);
  const A = [x, 3.92, z - 1.55], B = [x, 3.92, z + 1.05]; OCLUSORES.push(telhas(scene, T, [[A, B, [x - 1.95, 3.14, z - 1.55], [x - 1.95, 3.14, z + 1.05]], [B, A, [x + 1.95, 3.14, z + 1.05], [x + 1.95, 3.14, z - 1.55]]])); cumeeira(O, [x, 3.98, z - 1.55], [x, 3.98, z + 1.05], .1);
  for (const [s, tom, r] of [[-1, 0xc9bda6, .95], [1, 0xbfb196, .9]]) { O.box('reboco', x + s * .6, .42, z - .55, .8, .4, .7, POROS[0]); estatua(scene, x + s * .6, .82, z - .55, 0, { dress: true, himation: 1, veil: s > 0 ? 1 : undefined, coroa: s < 0, braco: [s < 0 ? 1 : 0, -.95] }, r, tom); }
  addOBB(x, z - .1, 2, 1.4, 0, T);
  altar(O, x, 0, z + 3, 1, .75, .85, T + '-altar'); fogo(scene, x, .88, z + 3, .8);
  // pombas brancas, a ave da deusa
  const pomba = (a, b, c, g) => { O.parte('liso', new THREE.SphereGeometry(.1, 8, 6), 0xf7f3ea, a, b + .09, c, { ry: g, sx: .75, sy: .75, sz: 1.35 }); O.parte('liso', new THREE.SphereGeometry(.05, 7, 5), 0xf7f3ea, a + Math.sin(g) * .12, b + .19, c + Math.cos(g) * .12); O.parte('liso', new THREE.ConeGeometry(.045, .17, 5), 0xe8e2d4, a - Math.sin(g) * .17, b + .09, c - Math.cos(g) * .17, { rx: -Math.PI / 2, ry: 0 }); };
  pomba(x - 1.2, 3.52, z + .9, .5); pomba(x + 1.75, .22, z + 1.1, 1.2); pomba(x - 1.6, .22, z + 1.1, 2.6); pomba(x + 1.4, 0, z + 2.2, 4); pomba(x + 1.75, 0, z + 2.6, 5.2); pomba(x + .4, .85, z + 3.1, 1);
  pessoa(scene, x + 1.05, z + 4.15, [x, z + 1], mulher(0, 0xd8a98c), { tarefa: braco(1, -1.2) });
  pessoa(scene, x + 2.6, z + 3.5, [x + .2, z + 1], { tunic: 0xe9e1cf, himation: 0x8d8467, beard: true, skin: PELE[1], hair: CABELO[1] });
  cartao('s_pandemos', [x + 2.4, z + 5.1], [x, z, 1.8], 'Acrópole');
}

/* ---------- 6. Rua dos Trípodes: prêmios dos concursos de teatro, na beira da rua que a Planta C já tem ---------- */
export const TRIPODES = [[138.3, 103.7, 1], [144.9, 105.4, 2], [143.6, 111.6, 0], [135.8, 116.9, 2], [142.6, 117.4, 1], [133.1, 121.9, 1], [129.3, 125.9, 0], [125.6, 129.9, 2], [121.6, 134, 1]];
function tripodes(scene, O) {
  if (CAPELAS_NOVAS) return tripodesNovo(scene);
  const base = TRIPODES.map(([x, z, tipo], i) => {
    const y = Hg(x, z);
    if (tipo === 0) { O.box('reboco', x, y - .2, z, 1.35, .45, 1.35, POROS[i % 3]); O.box('reboco', x, y + .25, z, 1.12, .3, 1.12, POROS[(i + 1) % 3]); addOBB(x, z, .68, .68, 0, 'tripode'); return y + .55; }
    if (tipo === 1) { O.box('reboco', x, y - .2, z, 1.6, .4, 1.6, POROS[1]); O.box('liso', x, y + .2, z, 1.2, 1.15, 1.2, MARMORE[i % 3]); O.box('liso', x, y + 1.35, z, 1.42, .16, 1.42, MARMORE[0]); for (const s of [-1, 1]) { O.box('liso', x + s * .602, y + .62, z, .012, .3, .8, 0xb9ab92); O.box('liso', x, y + .62, z + s * .602, .8, .3, .012, 0xb9ab92); } addOBB(x, z, .8, .8, 0, 'tripode'); return y + 1.51; }
    O.cil('reboco', x, y - .2, z, .95, .95, .4, POROS[2], 24); O.cil('liso', x, y + .2, z, .68, .72, .85, MARMORE[1], 28); O.cil('liso', x, y + 1.05, z, .82, .72, .16, MARMORE[0], 28); addCirc(x, z, .92, 'tripode'); return y + 1.21;
  });
  const m = new THREE.InstancedMesh(geoTripode(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0xa08050, emissive: 0x140b03 }), TRIPODES.length), o = new THREE.Object3D();
  TRIPODES.forEach(([x, z], i) => { o.position.set(x, base[i], z); o.rotation.y = i * 1.3; o.scale.setScalar(.95 + (i % 3) * .1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.name = 'trípodes de bronze'; m.castShadow = true; m.frustumCulled = false; scene.add(m); SANTUARIOS.tripodes = TRIPODES.length;
  pessoa(scene, 141.9, 112.8, [143.6, 111.6], { tunic: 0xe6dcc4, himation: 0x8e3324, beard: true, skin: PELE[0], hair: CABELO[1] }, { tarefa: (f, t) => { f.arms[1].rotation.x = -1.4 + Math.sin(t * .9) * .15; } });
  pessoa(scene, 142.2, 114, [143.6, 111.6], { short: true, tunic: 0xcfc0a0, skin: PELE[1], hair: CABELO[2] });
  cartao('s_tripodes', [138.7, 114.9], [135.8, 116.9, 1.8], 'Atenas');
}

/* ---------- 7. A Ninfa: recinto oval sem teto, com os vasos do banho de casamento ---------- */
function ninfa(scene, O) {
  if (CAPELAS_NOVAS) return ninfaNova(scene, O);
  const T = 'ninfa', cx = 35.6, cz = 121.8, rx = 4.6, rz = 3.5, n = 30;
  for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * 6.2832, da = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))); if (da < .3) continue;   // entrada ao sul
    const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz, giro = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx), h = .62 + hash2(i, 2) * .16, y = Hg(x, z);
    O.box('reboco', x, y - .3, z, .98, .3 + h * .55, .5, BRUTA[i % 3], giro); O.box('reboco', x, y + h * .55, z, .86 + hash2(i, 4) * .12, h * .5, .44, BRUTA[(i + 1) % 3], giro); addOBB(x, z, .5, .27, -giro, T);
  }
  altar(O, cx, 0, cz - .5, 1.15, .9, .9, T + '-altar', BRUTA); fogo(scene, cx, .92, cz - .5, .8);
  O.box('reboco', cx, -.1, cz - 2.55, 4, .5, .55, POROS[1]); addOBB(cx, cz - 2.55, 2, .3, 0, T);
  const v = []; for (let i = 0; i < 7; i++) v.push([cx - 1.65 + i * .55, .4, cz - 2.55, .78 + hash2(i, 6) * .28, i]);
  for (const [a, b, s] of [[-2.9, -1.35, 1.05], [-3.3, -.7, .85], [-2.75, -.85, .7], [2.95, -1.3, 1], [3.35, -.65, .9]]) { v.push([cx + a, 0, cz + b, s, a]); addCirc(cx + a, cz + b, .16, T); }
  vasos(scene, 'lutroforo', v, 0xc06a3a);
  const estela = [cx + 4.1, cz + 4.3]; O.box('reboco', estela[0], -.2, estela[1], .5, 1.25, .16, POROS[2]); addOBB(...estela, .25, .1, 0, T);
  // a noiva, a mãe e a menina que traz o vaso
  pessoa(scene, cx - .1, cz + 1.25, [cx, cz - .5], mulher(0, 0xd9803e, 0xe0a04a)); pessoa(scene, cx + 1.15, cz + 1.05, [cx, cz - .5], mulher(1, 0xe4dac4, 0x8c6c4e), { tarefa: braco(0, -.9) });
  const m = pessoa(scene, cx - 1.35, cz + 1.3, [cx, cz - .5], mulher(2, 0xe9dfc8), { hidria: true }); m.g.scale.setScalar(.82);
  cartao('s_ninfa', [cx, cz + 4.9], [cx, cz - .6, 1.1], 'Acrópole');
}

/* ---------- 8 e 9. Fora da muralha, a sudeste: o Ilisso, a fonte Calírroe e o templo de Ártemis Agrótera ---------- */
export const ILISSO = [[300, 34], [272, 48], [250, 64], [235, 82], [222, 100], [210, 117], [200, 134], [190, 152], [172, 170], [140, 186], [104, 198], [66, 214], [30, 244]];
const ARVORES_FONTE = [[-2.6, -5.9, 1, .4], [-.6, -8.6, .85, 2.2], [-5.6, 4.6, .8, 4]];   // ao norte da fonte e atrás da rocha
const FONTE = { x: 203.2, z: 117.6 }, AGROTERA = { x: 235.5, z: 106.5 };
// água, degraus e altar sem tufo de capim
export const semCapim = (x, z) => x > 20 && z > 30 && (ILISSO.some(([a, b], i) => i && segNearest(x, z, ...ILISSO[i - 1], a, b).d < 3.2) || Math.hypot(x - FONTE.x - 1, z - FONTE.z) < 5.5 || (Math.abs(x - AGROTERA.x - 2) < 11.5 && Math.abs(z - AGROTERA.z) < 4.6));
export const ilissoDist = (x, z) => { let m = 1e9; if (x > 20 && z > 24) for (let i = 1; i < ILISSO.length; i++) m = Math.min(m, segNearest(x, z, ...ILISSO[i - 1], ...ILISSO[i]).d); return m; };
function ilisso(scene) {
  const curva = new THREE.CatmullRomCurve3(ILISSO.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = 260, pts = curva.getSpacedPoints(N);
  const fita = (larg, y, corDe, alfaDe, tex, esc) => {
    const pos = [], cor = [], uv = [], idx = [], K = 7;
    pts.forEach((p, i) => {
      const q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
      for (let k = 0; k <= K; k++) { const s = k / K * 2 - 1, w = larg * (1 + (hash2(i >> 1, k < K / 2 ? 3 : 8) - .5) * .28), x = p.x + nx * s * w, z = p.z + nz * s * w; pos.push(x, Hg(x, z) + y, z); const c = corDe(x, z, s); cor.push(c.r, c.g, c.b, alfaDe(s)); uv.push(s * larg / esc, i * 1.5 / esc); }
    });
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, map: tex || null, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); return m;
  };
  if (RIO_NOVO) scene.add(aguaIlisso(pts));
  else {
  const areia = new THREE.Color(0xc9b78f), seixo = new THREE.Color(0x9c927c);
  const leito = fita(4.6, .02, (x, z) => areia.clone().lerp(seixo, hash2(Math.round(x * 1.7), Math.round(z * 1.7))), s => Math.min(1, (1 - Math.abs(s)) * 2.6)); leito.name = 'Ilisso: leito'; leito.renderOrder = 1; scene.add(leito);
  const t = texturaAgua(); SANTUARIOS.rio = t; const branco = new THREE.Color(0xb4c4b0);
  const ag = fita(1.25, .035, () => branco, s => Math.min(.72, (1 - Math.abs(s)) * 3), t, 2); ag.name = 'Ilisso: água'; ag.renderOrder = 2; scene.add(ag);
  }
  // seixos e pedras na beira, plátanos e oliveiras espalhados
  const O = null;
  if (!RIO_NOVO) for (let i = 6; i < N - 6; i += 2) { const p = pts[i], lado = i % 4 ? 1 : -1, r = .14 + hash2(i, 12) * .34, d = 2.1 + hash2(i, 13) * 2, q = pts[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z), x = p.x - (q.z - p.z) / l * d * lado, z = p.z + (q.x - p.x) / l * d * lado; if (Math.hypot(x - FONTE.x, z - FONTE.z) > 7) rocha(O, x, Hg(x, z) + r * .2, z, r * 1.3, r * .8, r, i); }
  for (let i = 14; i < N - 10; i += 9) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z), lado = hash2(i, 21) < .5 ? 1 : -1, d = 6 + hash2(i, 22) * 5, x = p.x - (q.z - p.z) / l * d * lado, z = p.z + (q.x - p.x) / l * d * lado;
    if (Math.hypot(x - FONTE.x, z - FONTE.z) < 11 || Math.hypot(x - AGROTERA.x, z - AGROTERA.z) < 15 || Math.abs(x) > 285 || z > 238) continue; if (z < 185 && x < 192 && x > 90 && hash2(i, 30) < .5) continue;
    SANTUARIOS.arvores.push([x, z, 1.1 + hash2(i, 23) * .6, i]); SANTUARIOS.mato.push([x + 1.6, z + 1.1, .8, i], [x - 1.4, z + 1.5, .6, i * 2]); }
}
// Fonte refeita pela prancha C08 (D-169): pedra, rocha e trepadeira vêm prontas do Blender; aqui ficam a água, os vasos, as pessoas e as barreiras
function calirroe(scene) {
  const T = 'calirroe', { x, z } = FONTE, x1 = x + 1.5;   // paredão a oeste, tanque do lado do rio
  addOBB(x - 2.7, z, 1.9, 4.7, 0, T); for (const s of [-1, 1]) addCirc(x - .55, z + s * 4.35, .85, T);
  barra(x - 2, x1, z - 3.3, z + 3.3, T);
  SANTUARIOS.calirroe = Promise.all([carregarGLBLocal('modelos/calirroe/calirroe.glb'), carregarGLBLocal('modelos/rio/rio.glb'), carregarGLBLocal('modelos/0ad/flora-trees-carob.glb')]).then(([gl, rio, arvore]) => {
    const o = gl.scene; corrigirMateriais(o); o.name = 'fonte Calírroe'; o.position.set(x, 0, z); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(o);
    const g = new THREE.Group(); g.name = 'Calírroe: plantas'; scene.add(g);
    for (const [n, L] of [['Loendro', [[-.2, 5.5, 1], [.9, 5.9, .8], [3.7, -4.7, .85]]], ['Junco', [[3.5, 4.5, .8], [4.3, 3.9, 1], [4.1, 4.9, .9], [-1.4, 5.6, .7], [3.6, -3.9, .7]]], ['Espadana', [[4.7, 4.5, .85], [3.9, 5.5, .8], [.6, -5.3, .7]]]])
      instanciarKit(criarKit(rio, n), L.map(([a, b, e], i) => matriz(x + a, Hg(x + a, z + b) - .04, z + b, i * 2.1, e, e, e)), g);
    plantar(scene, arvore, ARVORES_FONTE.map(([a, b, e, r]) => [x + a, z + b, e, r, Hg(x + a, z + b) - .05]), 4.6, 0x33401f);
  }).catch(e => console.warn('Fonte Calírroe indisponível:', e && e.message));
  for (const [a, b] of ARVORES_FONTE) addCirc(x + a, z + b, .35, 'santuario-arvore');
  // água: o tanque, a canaleta que volta ao rio e as três bicas
  const funda = m => { m.material.color.setHex(0x8a8f86); m.material.emissive.setHex(0x0a1414); m.material.opacity = .86; };
  funda(espelho(scene, x - .11, .45, z, 2.62, 6)); funda(espelho(scene, x + 3.1, .085, z - 2.625, 3.4, .27));
  for (const d of [-1.7, 0, 1.7]) {
    fio(scene, [x - 1.03, 1.11, z + d], [x - .5, .44, z + d], .062);
    const a = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdff0f0, transparent: true, depthWrite: false })); a.position.set(x - .5, .462, z + d); a.name = 'onda da bica'; scene.add(a); ondas.push(a);
  }
  vasos(scene, 'hidria', [[x1 + .5, .07, z + 2.1, 1], [x1 + .95, .07, z + 1.75, .8, 1], [x1 - .15, .65, z - 1.5, .8, 2]], 0xb8663c); vasos(scene, 'lutroforo', [[x1 - .15, .65, z + 1.5, .8]], 0xc06a3a);
  pessoa(scene, x1 + .75, z + .25, [x, z], mulher(1, 0xe4dac4), { y: .07, tarefa: (f, t) => { const s = Math.sin(t * 1.2) * .1; f.arms[0].rotation.x = -.9 + s; f.arms[1].rotation.x = -.9 - s; } });
  pessoa(scene, x1 + 2.6, z + 1.6, [x1 + 4, z + 6], mulher(0, 0x9a4f36), { hidria: true });
  pessoa(scene, x1 + 1.6, z - 3.7, [x1 + .4, z], mulher(2, 0xd8c6a4, 0x58627a));
  cartao('s_calirroe', [x1 + 2.4, z - .8], [x - .8, z, 1.1], 'Fora da muralha');
}
// Ártemis Agrótera pela prancha C09 (D-183): mesmo centro, medidas e altar; o templo abre, com pisos, barreiras e câmera próprias
function agroteraNova(scene) {
  const T = 'agrotera', { x, z } = AGROTERA, S = .6;
  pecaCapela(scene, x, z, ['Agrotera patio', 'Agrotera templo', 'Agrotera telhado'], 'agrotera', 0, 260).then(g => g && g.traverse(m => { if (m.isMesh && /dourado|Marmore|Junta|Madeira/.test(m.material.name)) m.material.emissive.setHex(/dourado|Marmore/.test(m.material.name) ? 0x15120e : 0x140e08); }));
  const lado = (a, b, c, d, tag = T) => barra(x + a, x + b, z + c, z + d, tag);
  [[6.35, 2.95, S], [6.63, 3.23, .4], [6.91, 3.51, .2]].forEach(([a, b, y]) => addPiso(x - a, x + a, z - b, z + b, y));
  lado(-4.1, -3.62, -2.75, 2.75); for (const s of [-1, 1]) { const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; lado(-4.1, 4.1, ...q(2.3, 2.75)); lado(3.62, 4.12, ...q(.85, 2.75)); lado(2.75, 3.65, ...q(.82, 1.0)); for (const c of [.82, 2.46]) for (const f of [-1, 1]) addCirc(x + f * 5.88, z + s * c, .44, T + '-coluna'); }
  lado(-1.65, -.95, -.72, .72, T + '-mesa'); lado(10.15, 11.85, -1.55, 1.55, T + '-altar'); fogo(scene, x + 11, 1.14, z - .06, 1.05);
  // muretas de pedra: a frente leste e os vãos ficam livres
  lado(-10.45, -9.95, 3, 7.2); lado(-10.2, -1.5, 6.8, 7.2); lado(1.4, 5.6, 6.8, 7.2); lado(7.2, 14, -7.2, -6.8); lado(-10, -3, -7.2, -6.8);
  const oculta = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }), caixa = (a, b, c, d, y0, y1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, d - c), oculta); o.position.set(x + (a + b) / 2, (y0 + y1) / 2, z + (c + d) / 2); o.name = T + ' · barreira da câmera'; scene.add(o); o.updateMatrixWorld(true); OCLUSORES.push(o); };
  caixa(-4.05, -3.67, -2.72, 2.72, 0, 4.9); for (const s of [-1, 1]) { caixa(-4.05, 4.05, s > 0 ? 2.34 : -2.72, s > 0 ? 2.72 : -2.34, 0, 4.9); caixa(3.67, 4.05, s > 0 ? .85 : -2.72, s > 0 ? 2.72 : -.85, 0, 4.9); } caixa(3.67, 4.05, -.85, .85, S + 3.05, 4.9);
  cabrasDaAgrotera(scene);
  pessoa(scene, x + 12.5, z - .7, [x + 11, z - .4], mulher(0, 0xe9dfc8, 0x3f5f8f), { tarefa: braco(1, -1.15) });
  pessoa(scene, x + 12.6, z + 1.3, [x + 11, z], { tunic: 0xe6dcc4, himation: 0x8e3324, beard: true, skin: PELE[1], hair: CABELO[3] });
  pessoa(scene, x + 12.2, z + 4, [x + 14, z + 4.6], { short: true, tunic: 0x8a7a62, skin: PELE[2], hair: CABELO[0] });
  pessoa(scene, x + 7.8, z - 3.0, [x + 8.4, z - 4.2], mulher(1, 0x8e3b28, 0xd8c6a4)); pessoa(scene, x + 8.4, z - 4.2, [x + 7.8, z - 3.0], mulher(2, 0xe4dac4, 0x8e3324), { tarefa: braco(1, -.7) });
  SANTUARIOS.arvores.push([x - 4, z - 8.7, 1.3, 1], [x + 5, z - 9.5, 1.4, 3], [x + 3, z + 9, 1.3, 5], [x + 14.6, z - 8.4, 1.2, 2], [x - 8.2, z + 8.8, 1.1, 4]); SANTUARIOS.ciprestes.push([x - 12, z - 5.5, 1.05, 1], [x - 12.2, z + 2.2, 1.0, 2], [x + 9.5, z - 9.2, 1.1, 3]);
  cartao('s_agrotera', [x + 8.9, z + 2.6], [x, z, 3], 'Fora da muralha');
}
function cabrasDaAgrotera(scene) {
  const T = 'agrotera', { x, z } = AGROTERA;
  // cabras do voto de Maratona, presas perto do altar
  { const e = new THREE.Mesh(new THREE.BoxGeometry(.12, 1, .12), new THREE.MeshLambertMaterial({ color: COR.madeira })); e.position.set(x + 13.4, .3, z + 4.2); scene.add(e); } addCirc(x + 13.4, z + 4.2, .12, T);
  carregarGLB('0ad/goat.glb').then(({ scene: src }) => {   // cabra do 0 A.D., a mesma do Nikos 1.0
    const b = new THREE.Box3().setFromObject(src), k = .92 / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3());
    for (const [a, d, s, r] of [[x + 14.6, z + 3.4, .95, 2.1], [x + 12.6, z + 5.6, 1, .4], [x + 15, z + 5.6, .85, 4]]) {
      const g = new THREE.Group(), o = src.clone(true); o.scale.multiplyScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.add(o); g.position.set(a, Hg(a, d), d); g.rotation.y = r; g.scale.setScalar(s); g.name = 'cabra de Ártemis'; scene.add(g);
    }
  }).catch(e => console.warn('Cabras indisponíveis:', e && e.message));
  for (const [a, d] of [[14.6, 3.4], [12.6, 5.6], [15, 5.6]]) addCirc(x + a, z + d, .45, T);
}
function agrotera(scene, O) {
  if (CAPELAS_NOVAS) return agroteraNova(scene);
  const T = 'agrotera', { x, z } = AGROTERA;
  templo(O, scene, T, { x, z, y: 0, dir: 'e', L: 12.7, W: 5.9, col: 4, r: .27, h: 4.1, ionica: true, duasFrentes: true, vestibulo: 2.3, tons: MARMORE, porta: [1.4, 2.9] });
  altar(O, x + 11, 0, z, 1.2, 2.6, 1, T + '-altar'); fogo(scene, x + 11, 1.02, z, 1.2);
  cabrasDaAgrotera(scene);
  pessoa(scene, x + 12.3, z - .6, [x + 11, z - .4], mulher(0, 0xe9dfc8, 0xe4dac4), { tarefa: braco(1, -1.15) });
  pessoa(scene, x + 12.6, z + 1.3, [x + 11, z], { tunic: 0xe6dcc4, himation: 0x8e3324, beard: true, skin: PELE[1], hair: CABELO[3] });
  pessoa(scene, x + 12.2, z + 4, [x + 14, z + 4.6], { short: true, tunic: 0x8a7a62, skin: PELE[2], hair: CABELO[0] });
  SANTUARIOS.arvores.push([x - 4, z - 8.5, 1.3, 1], [x + 5, z - 9.5, 1.5, 3], [x + 3, z + 9, 1.4, 5], [x + 14, z - 7, 1.2, 2]); SANTUARIOS.mato.push([x + 7.5, z - 5.5, .9, 1], [x - 7.8, z + 5.5, .8, 2], [x - 2, z + 6.5, .7, 3]);
  cartao('s_agrotera', [x + 8.9, z + 2.6], [x, z, 3], 'Fora da muralha');
}

// pedra clara: o sol do jogo estoura o bege, então a cor desce um pouco (como nos Tiranicidas)
function fechar(scene, O, nome) { for (const m of O.fechar(scene, nome)) if (/-(reboco|liso)$/.test(m.name)) { m.material.color.setRGB(.84, .83, .84); m.material.emissive.setHex(/liso/.test(m.name) ? 0x14100a : 0x2a2218); } }

export function* construirSantuarios(scene) {
  SANTUARIOS.arvores = []; SANTUARIOS.mato = []; SANTUARIOS.ciprestes = []; 
  rochas = new Batch(); const cidade = novaObra(), campo = novaObra();   // dois lotes: o que está dentro da muralha e o que está fora
  if (SANTUARIOS.arvoresDoOdeao) SANTUARIOS.arvores.push(...SANTUARIOS.arvoresDoOdeao);
  for (const f of [teseion, dioscuros, aglauro, clepsidra, pandemos, tripodes, ninfa]) { f(scene, cidade); yield; }
  fechar(scene, cidade, 'santuarios'); yield;
  ilisso(scene); yield; calirroe(scene); agrotera(scene, campo); fechar(scene, campo, 'santuarios-ilisso');
  const pedras = new THREE.Mesh(rochas.mesh().geometry, materialRocha({ value: texturaLajedo() }, true)); pedras.name = 'santuarios-rochas'; pedras.castShadow = true; scene.add(pedras); rochas = null; yield;
  const chao = L => L.map(([a, b, e, g]) => [a, b, e, g, Hg(a, b) - .05]);
  for (const [a, b, e] of [...SANTUARIOS.arvores, ...SANTUARIOS.ciprestes]) addCirc(a, b, .4 * e, 'santuario-arvore');
  SANTUARIOS.pronto = Promise.all([['flora-trees-olive', chao(SANTUARIOS.arvores), 3.6, 0x3c4a2a], ['flora-bushes-medit-scrub-01', chao(SANTUARIOS.mato), .95, 0x5f7a3f], ['flora-trees-mediterranean-cypress', chao(SANTUARIOS.ciprestes), 5.4, 0x4a6a38]].filter(q => q[1].length).map(([q, pts, alt, claro]) => carregarGLBLocal('modelos/0ad/' + q + '.glb').then(gl => plantar(scene, gl, pts, alt, claro))))
    .catch(e => console.warn('Plantas dos santuários indisponíveis:', e && e.message));
  SANTUARIOS.ok = true;
}
let falta = true;
export function atualizarSantuarios(t) {
  if (!SANTUARIOS.ok) return;
  for (const { f, x, z } of SANTUARIOS.fogos) { f.g.visible = Math.hypot(P.x - x, P.z - z) < 90; if (f.g.visible) f.atualizar(t); }
  for (const { m, x, z, longe = 60 } of SANTUARIOS.detalhes) m.visible = Math.hypot(P.x - x, P.z - z) < longe;
  ondas.forEach((o, i) => { const k = (t * .8 + i * .37) % 1; o.scale.setScalar(.08 + k * .34); o.material.opacity = (1 - k) * .55; });
  for (const a of agua) a.offset.set(t * .012, Math.sin(t * .5) * .02); if (SANTUARIOS.rio) SANTUARIOS.rio.offset.set(0, -t * .12);
  if (falta) falta = SANTUARIOS.pessoas.some(f => !permitirCorte(f) && !f.cortavel);
}
