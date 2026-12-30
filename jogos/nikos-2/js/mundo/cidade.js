// Atenas da Planta C em volumes simples: terreno, rio e pontes, ruas, estruturas, muralha, quarteirões e arredores.
// Portado do map-lab.html sem mudar a cartografia. A Casa de Nikos é montada à parte (casa-nikos.js).
import { clamp, hash2, pointInPoly, segNearest } from '../util.js';
import { RESIDENCIAL, BLOCOS_PILOTO, Q022_NOVO, Q056_EXPERIMENTAL, Q024_NOVO, CASAS_BAIRRO, OLIVAL_NOVO, MURALHA_NOVA, SITIO_NOVO, NECROPOLE_NOVA } from '../config.js';
import * as MURALHA from './muralha.js';
import { CHAO_NOVO, corChao } from './chao.js';
import { D, LOC, RIVER, Hg, Hv, riverDist, slopeAt, fossoProf, pnyxMasc } from './planta.js';
import { RIO_NOVO } from '../config.js';
import { aguaEridano } from './rios.js';
import { addOBB, addCirc, addPoly, BRIDGES, OCLUSORES, RIVER_BLOCK } from './colisao.js';
import { OLIVE_CROWN, OLIVE_TRUNK, CYPRESS } from './vegetacao.js';
import { colocarPeca, carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { construirFloraCorredor } from './flora-corredor.js';
import { construirCasasBairro } from './casas-bairro.js';
import { trocarPorGinasio } from './academia.js';
import { VISITAS } from './casas-visita.js';
import { Batch, tileMesh, ribbon, ribbonMesh } from './geometria.js';
import { construirViaPanatenaica } from './via-panatenaica.js';
import { CAMINHOS_PLATO } from './acropole-chao.js';   // os caminhos do alto da Acrópole são desenhados lá (D-112)

const WALL_H = 6.5, WALL_T = 3;
const RIO_VAO = 4, RIO_ARCO = 1.8;   // passagem do Erídano sob a muralha: largura perpendicular ao rio e altura livre sobre o chão
export const STRUCT = Object.create(null); // pegadas construídas {x,z,w,d}
export const RURAL_COLORS = { olive: [0.52, 0.58, 0.30], vine: [0.55, 0.52, 0.28], grain: [0.78, 0.68, 0.33], farm: [0.66, 0.58, 0.36], cemetery: [0.64, 0.62, 0.56], grove: [0.40, 0.52, 0.28] };
export const STYLE = {
  house: { h: 5, c: 0xc79f78 }, hephaestus: { h: 7.5, c: 0xe2dccb, plinth: 1.0 }, bouleuterion: { h: 6, c: 0xd3c29a },
  royal_stoa: { h: 5, c: 0xd8cfb4 }, painted_stoa: { h: 5.5, c: 0xd8cfb4 }, zeus_stoa: { h: 5, c: 0xd8cfb4 }, south_stoa: { h: 4.5, c: 0xd0c6a8 },
  altar: { h: 1.3, c: 0xbdb7a8 }, eponymous: { h: 2.4, c: 0xa9a79f }, tyrannicides: { h: 2.6, c: 0xa9a79f }, fountain: { h: 3, c: 0xa8c1c9 }, herms: { h: .25, c: 0xb9b6ac } /* base baixa; os pilares estão em hermas.js */,
  propylaea: { h: 7, c: 0xe8e2d2, plinth: 0.8, unfinished: true }, parthenon: { h: 13, c: 0xf0ead9, plinth: 1.4 }, erechtheion: { h: 3.6, c: 0xd9a85a, plinth: 0.8, unfinished: true },
  nike: { h: 3.4, c: 0xe8e2d2, plinth: 0.5 }, promachos: { h: 9, c: 0x9a8a5a }, prytaneion: { h: 6, c: 0xcbbd98 }, olympieion: { h: 1.2, c: 0xcfc7b0, unfinished: true },
  dionysus: { h: 4, c: 0xd9d0b8 }, academy: { h: 6, c: 0xcfb88f }, lyceum: { h: 6, c: 0xcfb88f }, theatre: { h: 0, c: 0xd9d0b8 },
  heliaia: { h: 5, c: 0xcdbb93 }, horos: { h: 1.3, c: 0x8f8c84 }, demosion_sema: { h: 0.9, c: 0xc4c0b6, walkable: true }
};
// pegadas montadas por outro módulo (não viram caixa aqui)
const MONTADAS_FORA = new Set(['house',
  'hephaestus', 'tholos', 'bouleuterion', 'royal_stoa', 'painted_stoa', 'zeus_stoa', 'south_stoa', 'altar', 'eponymous', 'tyrannicides', 'fountain', 'heliaia', 'horos',   // Ágora: agora.js (Fase 6.1)
  'propylaea', 'parthenon', 'erechtheion', 'nike', 'promachos', 'sacred_olive',   // Acrópole: acropole.js (Fase 6.3)
  'theatre', 'dionysus',   // Teatro de Dioniso: teatro.js (D-058); templo antigo de Dioniso: teatro-santuario.js (D-060)
  'prytaneion',   // Pritaneu: pritaneu.js (D-101)
  'academy']);   // ginásio da Academia: academia.js (D-062)

function add(scene, m, ocluir) { scene.add(m); if (ocluir) OCLUSORES.push(...(m.isGroup ? m.children : [m])); return m; }

let terminar = null;
export function* terminarCasasBairro() { if (terminar) yield* terminar(); }   // quadras distantes, logo depois do controle (main.js)
export function* construirCidade(scene) {   // yield: a tela respira entre uma parte e outra (D-149)
  buildTerrain(scene); yield;
  buildRiverAndBridges(scene); yield;
  buildRoads(scene); yield;
  buildStructures(scene); yield;
  buildWallAndGates(scene); yield;
  if (!CASAS_BAIRRO) { buildBlocks(scene); yield; }
  else {   // antes do controle, só as quadras perto da casa de Nikos e as que têm lugar de visita; as outras vêm em terminarCasasBairro
    const daCasa = b => VISITAS.some(v => v.bloco === b.id) || Math.hypot(b.polygon[0][0] - LOC.house.x, b.polygon[0][1] - LOC.house.z) < 62;
    const casas = quais => D.urban_blocks.map((b, ix) => [b, ix]).filter(([b]) => !ehPiloto(b) && quais(b));
    // o volume do quarteirão fica sem desenho: segue valendo para a câmera (residencial: não a atrapalha dentro das casas)
    const semDesenho = g => g.children.forEach(m => { m.material.visible = false; m.userData.residencial = true; });
    semDesenho(buildBlocks(scene, b => !ehPiloto(b) && daCasa(b))); const longe = buildBlocks(scene, b => !ehPiloto(b) && !daCasa(b)); yield;
    const ret = (id, x, z, w, d, mais) => ({ id, polygon: [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]], detail: 'low', area: w * d, ...mais });
    const fz = D.rural_plots.find(r => r.id === 'fazenda'), ol = STRUCT.olympieion, b = footprintBase(ol.x, ol.z, ol.w, ol.d);
    const fora = [...FAZENDA.slice(1).map((o, n) => ret('fazenda_' + n, fz.x + o[0], fz.z + o[1], o[2], o[3])), ret('olimpieion', ol.x, ol.z, ol.w, ol.d, { obra: true, topo: b.hi + STYLE.olympieion.h })].map((b, i) => [b, 200 + i]).filter(([b]) => !SITIO_NOVO || !b.id.startsWith('fazenda_'));
    yield* construirCasasBairro(scene, casas(daCasa));
    terminar = function* () { yield* construirCasasBairro(scene, casas(b => !daCasa(b)).concat(fora)); semDesenho(longe); };
  }
  if (Q022_NOVO) BLOCO_022 = buildBlocks(scene, separado022);
  if (Q056_EXPERIMENTAL) BLOCO_056 = buildBlocks(scene, separado056);
  if (Q024_NOVO) BLOCO_024 = buildBlocks(scene, separado024);
  construirFloraCorredor(scene, { distToRoads, nearFootprint, arvores: buildRural(scene) });   // D-064
}

/* ---------- terreno ---------- */
export function groundColor(x, z, h) {
  if (CHAO_NOVO) return corChao(x, z, h);
  let c = [0.60, 0.62, 0.37];
  if (pointInPoly(x, z, D.wall)) c = [0.78, 0.69, 0.50];
  if (h > 22.5) c = [0.80, 0.76, 0.66];   // platô da Acrópole: laje clara
  const ac = D.agora_core.bounds;
  if (x >= ac[0] && x <= ac[2] && z >= ac[1] && z <= ac[3]) c = [0.87, 0.80, 0.62];
  for (const r of D.rural_plots) if (Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.h / 2) { c = RURAL_COLORS[r.kind].slice(); break; }
  if (h > 0.6) { const k = Math.min(h / 22, 1) * 0.55; c = [c[0] + (0.62 - c[0]) * k, c[1] + (0.58 - c[1]) * k, c[2] + (0.50 - c[2]) * k]; }
  const n = (hash2(Math.floor(x / 3), Math.floor(z / 3)) - 0.5) * 0.06;
  const pm = pnyxMasc(x, z); if (pm > 0) { const k = pm * .8; c = [c[0] + (.76 - c[0]) * k, c[1] + (.66 - c[1]) * k, c[2] + (.47 - c[2]) * k]; }   // terra batida da Pnyx
  const dg = LOC.dipylon; if (dg) { const dd = Math.hypot(x - dg.x, z - dg.z); if (dd < 12) { const k = (1 - Math.max(0, (dd - 6) / 6)) * .75; c = [c[0] + (.80 - c[0]) * k, c[1] + (.71 - c[1]) * k, c[2] + (.52 - c[2]) * k]; } }   // terra batida na saída do Dípilo
  const f = fossoProf(x, z); if (f > .05) { const k = Math.min(f / 1.2, 1) * .45; c = [c[0] + (.50 - c[0]) * k, c[1] + (.40 - c[1]) * k, c[2] + (.28 - c[2]) * k]; }   // fundo do fosso: terra escura
  return [clamp(c[0] + n, 0, 1), clamp(c[1] + n, 0, 1), clamp(c[2] + n, 0, 1)];
}
const TERRENO = { STEP: 2, X0: -300, Z0: -250 };
let COR_TERRENO = null;   // cores dos vértices da malha do terreno: a Via Panatenaica (D-078) se funde a elas, que é o que aparece na tela
// cor do terreno num ponto, interpolada nos mesmos triângulos da malha de buildTerrain (diagonal de b a c2)
function corTerreno(x, z) {
  const { STEP, X0, Z0 } = TERRENO, NX = 300, NZ = 250, u = clamp((x - X0) / STEP, 0, NX - 1e-6), v = clamp((z - Z0) / STEP, 0, NZ - 1e-6);
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, c = COR_TERRENO, g = (a, b, q) => c[(b * (NX + 1) + a) * 3 + q];
  return [0, 1, 2].map(q => fu + fv <= 1 ? g(i, j, q) + (g(i + 1, j, q) - g(i, j, q)) * fu + (g(i, j + 1, q) - g(i, j, q)) * fv
    : g(i + 1, j + 1, q) + (g(i + 1, j, q) - g(i + 1, j + 1, q)) * (1 - fv) + (g(i, j + 1, q) - g(i + 1, j + 1, q)) * (1 - fu));
}
// altura do chão como ele aparece na tela: os mesmos triângulos da malha de buildTerrain (vértices em Hv a cada 2 u).
// Entre os vértices, a malha pode ficar acima de Hv/Hg (ex.: na escarpa da Acrópole junto do teatro, D-068).
export function alturaDesenhada(x, z) {
  const { STEP, X0, Z0 } = TERRENO, u = (x - X0) / STEP, v = (z - Z0) / STEP, i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j;
  const h = (a, b) => Hv(X0 + a * STEP, Z0 + b * STEP), ha = h(i, j), hb = h(i + 1, j), hc = h(i, j + 1);
  if (fx + fz <= 1) return ha + (hb - ha) * fx + (hc - ha) * fz;          // triângulo a, c2, b
  const hd = h(i + 1, j + 1); return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);   // triângulo b, c2, d
}

function buildTerrain(scene) {
  const { STEP, X0, Z0 } = TERRENO, NX = 300, NZ = 250;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), col = new Float32Array((NX + 1) * (NZ + 1) * 3), idx = new Uint32Array(NX * NZ * 6);
  let k = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + i * STEP, z = Z0 + j * STEP;
    pos[k * 3] = x; pos[k * 3 + 1] = Hv(x, z); pos[k * 3 + 2] = z;
    const c = groundColor(x, z, Hg(x, z)); col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2]; k++;
  }
  let q = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c2 = a + NX + 1, d = c2 + 1;
    idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d;
  }
  COR_TERRENO = col;
  // Calha do Erídano (D-166): os quadrados de 2 u junto do rio viram quadradinhos de 0,5 u; sem isso a margem sai em dentes.
  let P3 = pos, C3 = col, I3 = idx;
  if (RIO_NOVO) {
    const ps = [], cs = [], is = [], N = 4; let v0 = k, w = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x0 = X0 + i * STEP, z0 = Z0 + j * STEP, o = (j * NX + i) * 6;
      if (z0 > -60 || riverDist(x0 + 1, z0 + 1) > 3.4) { for (let t = 0; t < 6; t++) idx[w++] = idx[o + t]; continue; }
      for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) { const x = x0 + a * STEP / N, z = z0 + b * STEP / N; ps.push(x, Hv(x, z), z); cs.push(...groundColor(x, z, Hg(x, z))); }
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const q0 = v0 + b * (N + 1) + a, q1 = q0 + 1, q2 = q0 + N + 1; is.push(q0, q2, q1, q1, q2, q2 + 1); }
      v0 += (N + 1) * (N + 1);
    }
    P3 = new Float32Array(pos.length + ps.length); P3.set(pos); P3.set(ps, pos.length); C3 = new Float32Array(P3.length); C3.set(col); C3.set(cs, col.length);
    I3 = new Uint32Array(w + is.length); I3.set(idx.subarray(0, w)); I3.set(is, w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P3, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C3, 3));
  g.setIndex(new THREE.BufferAttribute(I3, 1));
  g.computeVertexNormals();
  const terreno = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); terreno.name = 'terreno';
  add(scene, terreno);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: new THREE.Color(0.58, 0.60, 0.38) }));
  far.name = 'terreno-longe'; far.rotation.x = -Math.PI / 2; far.position.y = -0.6; scene.add(far);
  if (new URLSearchParams(location.search).get('horizonte') !== 'nao') {   // montanhas da Ática, no jogo normal desde a D-172; ?horizonte=nao volta ao plano
    import('./horizonte.js').then(m => m.instalarHorizonte(scene, far))
      .catch(erro => console.warn('Horizonte indisponivel. Mantido o plano.', erro));
  }
}

/* ---------- rio e pontes ---------- */
function buildRiverAndBridges(scene) {
  if (RIO_NOVO) scene.add(aguaEridano());
  else add(scene, ribbonMesh([ribbon(RIVER, 1.35, 0, null, 0x3d7fa8, -0.45)], { transparent: true, opacity: 0.85 }));
  const bt = new Batch();
  D.bridges.forEach(b => {
    const road = D.roads.find(r => r.id === b.road_id);
    let best = null;
    for (let i = 0; i < road.points.length - 1; i++) {
      const p = road.points, s = segNearest(b.x, b.z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
      if (!best || s.d < best.d) best = { d: s.d, ang: Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) };
    }
    const ang = best.ang, c = Math.cos(ang), s = Math.sin(ang);
    let rb = null;
    for (let k = 0; k < RIVER.length - 1; k++) {
      const q = segNearest(b.x, b.z, RIVER[k][0], RIVER[k][1], RIVER[k + 1][0], RIVER[k + 1][1]);
      if (!rb || q.d < rb.d) rb = { d: q.d, ang: Math.atan2(RIVER[k + 1][1] - RIVER[k][1], RIVER[k + 1][0] - RIVER[k][0]) };
    }
    const cross = Math.abs(Math.sin(ang - rb.ang));
    const hl = Math.max(b.span / 2 + 1, (RIVER_BLOCK + (RIO_NOVO ? .55 : .3)) / Math.max(cross, 0.25)), k = RIO_NOVO ? 1 / Math.tan(rb.ang - ang) : 0;
    const deckY = Hg(b.x, b.z) + 0.28;
    BRIDGES.push({ id: b.id, x: b.x, z: b.z, c, s, hl, hw: b.width / 2, deckY, ang, k });
    bt.box(b.x, deckY - 0.5, b.z, hl * 2, 0.5, b.width, -ang, 0xb8a98a);
    [-1, 1].forEach(sd => {
      const v = sd * (b.width / 2 - 0.15), ox = -s * v + c * v * k, oz = c * v + s * v * k;
      bt.box(b.x + ox, deckY, b.z + oz, hl * 2, 0.9, 0.3, -ang, 0x9c8f74);
      addOBB(b.x + ox, b.z + oz, hl, 0.15, ang, 'parapeito:' + b.id);
    });
  });
  const simples = tileMesh(bt.mesh(), 80); simples.name = 'pontes simples'; add(scene, simples, true);   // some quando as pontes do Blender chegam (rios.js)
}

/* ---------- ruas ---------- */
const ROAD_STYLE = { main: { c: 0xe6d6a8, y: 0.14 }, secondary: { c: 0xd8c692, y: 0.11 }, pedestrian: { c: 0xc9b685, y: 0.08 } };
function buildRoads(scene) {
  const parts = D.roads.filter(r => r.id !== 'panatenaica' && !CAMINHOS_PLATO.includes(r.id)).map(r => {
    const st = ROAD_STYLE[r.type];
    return ribbon(r.points, r.width / 2, st.y, Hg, st.c);
  });
  // Via Panatenaica (D-078): malha própria, com textura e cor por vértice. Na praça plana a faixa acompanha o nível em que os
  // personagens pisam; a transição de 6 u em cada ponta preserva a altura nas outras regiões (igual ao que já era).
  const via = D.roads.find(r => r.id === 'panatenaica'), stv = ROAD_STYLE[via.type];
  const altura = (x, z) => {
    const faixa = clamp(Math.min((z + 55) / 6, (13 - z) / 6), 0, 1);
    return Hg(x, z) + stv.y - (stv.y - .005) * faixa;
  };
  add(scene, construirViaPanatenaica({ pontos: via.points, altura, chao: Hg, solo: corTerreno, rio: RIO_NOVO ? RIVER : null }));
  add(scene, ribbonMesh(parts, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })).name = 'ruas-fitas';
}

/* ---------- estruturas (volumes simples) ---------- */
export function footprintBase(cx, cz, w, d) {
  let lo = 1e9, hi = -1e9;
  [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]].forEach(o => { const h = Hg(cx + o[0] * w, cz + o[1] * d); lo = Math.min(lo, h); hi = Math.max(hi, h); });
  return { lo, hi };
}
const FAZENDA = [[-12, -10, 12, 8, 4.6], [10, -10, 10, 6, 3.2], [-10, 10, 8, 6, 3.4]];   // x, z, largura, fundo, altura
export const DEMOSION = { antigo: null };   // laje e blocos simples: necropole.js tira depois que o modelo novo carrega (D-171)
function buildStructures(scene) {
  const bt = new Batch(), laje = new Batch();
  D.footprints.forEach(f => {
    const L = LOC[f.id], st = STYLE[f.id]; if (!L || !st) return;
    const cx = L.x, cz = L.z + (f.dz || 0), w = f.width, d = f.depth, b = footprintBase(cx, cz, w, d);
    STRUCT[f.id] = { x: cx, z: cz, w, d };
    if (MONTADAS_FORA.has(f.id)) return;
    if (f.id === 'tholos' || f.shape === 'circle') return;
    let y0 = b.lo - 0.25, h = (b.hi - b.lo) + st.h + 0.25;
    if (st.plinth) { bt.box(cx, y0, cz, w + 1.6, (b.hi - b.lo) + 0.25 + st.plinth, d + 1.6, 0, 0xbfb7a3); y0 += st.plinth; h = (b.hi - b.lo) + st.h + 0.25 - st.plinth; }
    if (f.id === 'lyceum' && CASAS_BAIRRO) { const l = new Batch(); l.box(cx, y0, cz, w, h, d, 0, st.c); trocarPorGinasio(scene, add(scene, l.mesh(), true), cx, cz, w, d); }
    else (NECROPOLE_NOVA && f.id === 'demosion_sema' ? laje : bt).box(cx, y0, cz, w, Math.max(h, 0.3), d, 0, st.c);
    if (st.unfinished && f.id === 'erechtheion') // andaimes
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(o => bt.box(cx + o[0] * (w / 2 + 0.5), b.lo, cz + o[1] * (d / 2 + 0.5), 0.35, st.h + (b.hi - b.lo) + 1.8, 0.35, 0, 0x7a5a30));
    if (!st.walkable) addOBB(cx, cz, w / 2, d / 2, 0, f.id);
  });
  // Tholos: o prédio (parede, telhado, mesa) é de agora.js; aqui só fica a pegada, para as árvores e os rótulos
  STRUCT.tholos = { x: LOC.tholos.x, z: LOC.tholos.z, w: 12, d: 12 };
  // Demosion Sema: estelas (não sólidas)
  const ds = LOC.demosion_sema;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) (NECROPOLE_NOVA ? laje : bt).box(ds.x - 3.4 + i * 3.4, Hg(ds.x, ds.z), ds.z - 1.8 + j * 3.6, 0.9, 1.6, 0.5, 0, 0xd2cec4);
  if (NECROPOLE_NOVA) DEMOSION.antigo = add(scene, tileMesh(laje.mesh(), 80), true);
  // fazenda (com as casas de bairro, a sede é a H07_A de casas-visita.js)
  const fz = D.rural_plots.find(r => r.id === 'fazenda');
  FAZENDA.forEach((o, n) => {
    if (n && SITIO_NOVO) return;   // o sítio de família ocupa o lugar das duas casas simples (D-163)
    const x = fz.x + o[0], z = fz.z + o[1]; if (!CASAS_BAIRRO) bt.box(x, Hg(x, z) - 0.1, z, o[2], o[4], o[3], 0, 0xb59a74); addOBB(x, z, o[2] / 2, o[3] / 2, 0, 'farm' + n);
  });
  add(scene, tileMesh(bt.mesh(), 80), true);
}
/* ---------- muralha com vãos ---------- */
function buildWallAndGates(scene) {
  const bt = new Batch(), btNova = new Batch(), W = D.wall, gates = D.gates, pedra = MURALHA_NOVA ? MURALHA.conjunto() : null, btPedra = pedra ? btNova : bt;
  for (let i = 0; i < W.length - 1; i++) {
    const a = W[i], b = W[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ang = Math.atan2(uz, ux), cuts = [];
    gates.forEach(g => {
      const gx = g.x - a[0], gz = g.z - a[1], t = gx * ux + gz * uz, perp = Math.abs(-gx * uz + gz * ux);
      if (perp < 2 && t > -g.width / 2 - 0.1 && t < L + g.width / 2 + 0.1) cuts.push([t - g.width / 2, t + g.width / 2]);
    });
    // onde o Erídano cruza a muralha, a água passa por baixo de um arco (antes, entrava na pedra maciça):
    // vão só visual, com verga por cima; a colisão da muralha continua inteira ali
    for (let r = 0; r < RIVER.length - 1; r++) {
      const p = RIVER[r], q = RIVER[r + 1], dx = q[0] - p[0], dz = q[1] - p[1], den = ux * dz - uz * dx;
      if (Math.abs(den) < 1e-6) continue;
      const wx = p[0] - a[0], wz = p[1] - a[1], t = (wx * dz - wz * dx) / den, s = (wx * uz - wz * ux) / den;
      if (t < 0 || t > L || s < 0 || s > 1) continue;
      const vao = RIO_VAO / Math.max(.35, Math.abs(den) / Math.hypot(dx, dz));   // cruzamento oblíquo: vão mais largo ao longo da muralha
      cuts.push([t - vao / 2, t + vao / 2]);
      const cx = a[0] + ux * t, cz = a[1] + uz * t, lo = Hg(cx, cz) - 1.2, hi = Math.max(Hg(cx - ux * vao / 2, cz - uz * vao / 2), Hg(cx + ux * vao / 2, cz + uz * vao / 2), Hg(cx, cz));
      btPedra.box(cx, Hg(cx, cz) + RIO_ARCO, cz, vao + 0.35, hi + WALL_H - Hg(cx, cz) - RIO_ARCO, WALL_T, -ang, 0xd0c19c);   // verga sobre a água
      if (pedra) pedra.muro(cx, Hg(cx, cz) + RIO_ARCO, cz, vao + 0.2, hi + WALL_H - Hg(cx, cz) - RIO_ARCO, ang, WALL_T);
      bt.box(cx, lo, cz, vao + 0.35, 1.2 - 0.5, WALL_T, -ang, 0xb8a984);                                               // soleira sob a água
      addOBB(cx, cz, (vao + 0.35) / 2, WALL_T / 2, ang, 'wall');
    }
    cuts.sort((p, q) => p[0] - q[0]);
    const solid = []; let cur = 0;
    cuts.forEach(c => { if (c[0] > cur) solid.push([cur, Math.min(c[0], L)]); cur = Math.max(cur, c[1]); });
    if (cur < L) solid.push([cur, L]);
    solid.forEach(sg => {
      const len = sg[1] - sg[0]; if (len < 0.4) return;
      const n = Math.ceil(len / (a[1] > 150 && b[1] > 150 ? 4 : 6)), st = len / n;   // na Colina das Musas, degraus mais curtos (D-121)
      for (let k = 0; k < n; k++) {
        const mid = sg[0] + k * st + st / 2, cx = a[0] + ux * mid, cz = a[1] + uz * mid;
        const h0 = Hg(cx - ux * st / 2, cz - uz * st / 2), h1 = Hg(cx + ux * st / 2, cz + uz * st / 2), lo = Math.min(h0, h1, Hg(cx, cz)) - 1.2, hi = Math.max(h0, h1, Hg(cx, cz));
        if (pedra) pedra.muro(cx, lo, cz, st, (hi - lo) + WALL_H, ang, WALL_T);
        btPedra.box(cx, lo, cz, st + 0.35, (hi - lo) + WALL_H, WALL_T, -ang, 0xd0c19c);
        addOBB(cx, cz, (st + 0.35) / 2, WALL_T / 2, ang, 'wall');
      }
    });
  }
  gates.forEach(g => {
    let dir = null;
    for (let i = 0; i < W.length - 1 && !dir; i++) {
      const s = segNearest(g.x, g.z, W[i][0], W[i][1], W[i + 1][0], W[i + 1][1]);
      if (s.d < 2) { const L2 = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]); dir = [(W[i + 1][0] - W[i][0]) / L2, (W[i + 1][1] - W[i][1]) / L2]; }
    }
    const ang = Math.atan2(dir[1], dir[0]), gy = Hg(g.x, g.z), off = g.width / 2 + 2.2;
    [-1, 1].forEach(sd => {
      const tx = g.x + dir[0] * off * sd, tz = g.z + dir[1] * off * sd;
      btPedra.box(tx, Hg(tx, tz) - 1.2, tz, 4.6, 12.2, 4.6, -ang, 0xbfae84);
      if (pedra && g.id === 'dipylon') pedra.torre(tx, Hg(tx, tz) - 1.2, tz, ang, 4.6, 14);   // nos outros portões, o arco e as torres dele cobrem esta
      addOBB(tx, tz, 2.3, 2.3, ang, 'tower');
    });
    if (g.id === 'long_walls' && !D.long_walls) { // sem as Muralhas Longas (D-165), a saída fica fechada por uma barreira
      addCirc(g.x, g.z, g.width / 2 + 0.8, 'barrier');
      bt.box(g.x, gy, g.z, g.width + 1.5, 1.4, 0.5, -ang, 0xb6402e);
      bt.box(g.x, gy + 1.4, g.z, g.width + 1.5, 0.35, 0.55, -ang, 0xf0e6d0);
    }
  });
  add(scene, tileMesh(bt.mesh(), 80), true);
  if (pedra) {
    MURALHA.planejar(pedra, btNova);
    pedra.vestir(scene, add(scene, tileMesh(btNova.mesh(), 80), true), 'muralha-0ad');
  }
}

/* ---------- quarteirões (envelopes) ---------- */
// Os três quarteirões-piloto residenciais (D-074) não ganham o envelope: as casas vêm de mundo/residencial.js. Sem ele (?semresidencial
// ou falha ao carregar), reconstruirBlocosPiloto devolve o envelope de sempre.
// Quarteirão experimental (?quarteirao=novo): o block_022 vira uma malha própria, para sumir só depois que as casas novas carregarem.
const separado022 = b => Q022_NOVO && b.id === 'block_022';
const separado024 = b => Q024_NOVO && b.id === 'block_024';
const ehPiloto = b => (RESIDENCIAL && BLOCOS_PILOTO.includes(b.id)) || separado022(b) || separado056(b) || separado024(b);
const separado056 = b => Q056_EXPERIMENTAL && b.id === 'block_056';
export let BLOCO_022 = null, BLOCO_056 = null, BLOCO_024 = null;
export function reconstruirBlocosPiloto(scene) { buildBlocks(scene, b => BLOCOS_PILOTO.includes(b.id)); }
function buildBlocks(scene, quais = b => !ehPiloto(b)) {
  const bt = new Batch();
  D.urban_blocks.forEach((b, ix) => {
    if (!quais(b)) return;
    const poly = b.polygon.slice(), pts = poly.slice(0, poly.length - 1);
    let lo = 1e9, hi = -1e9;
    pts.forEach(p => { const h = Hg(p[0], p[1]); lo = Math.min(lo, h); hi = Math.max(hi, h); });
    const low = b.detail === 'low', hh = (low ? 2.2 : 3.6 + hash2(ix, 7) * 1.8);
    const shape = new THREE.Shape();
    pts.forEach((p, i) => { if (i === 0) shape.moveTo(p[0], -p[1]); else shape.lineTo(p[0], -p[1]); });
    const g = new THREE.ExtrudeGeometry(shape, { depth: (hi - lo) + 0.3 + hh, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, lo - 0.3, 0);
    const col = new THREE.Color(low ? 0xcbb99a : 0xc9a37e).multiplyScalar(0.88 + hash2(ix, 3) * 0.18);
    bt.geom(g, col.getHex()); g.dispose();
    addPoly(poly, 'block:' + b.id);
  });
  return add(scene, tileMesh(bt.mesh(), 80), true);
}

/* ---------- arredores: árvores e pomares (instanciados) ---------- */
function distToRoads(x, z) {
  let m = 1e9;
  D.roads.forEach(r => {
    for (let i = 0; i < r.points.length - 1; i++) {
      const s = segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]), d = s.d - r.width / 2;
      if (d < m) m = d;
    }
  });
  return m;
}
function nearFootprint(x, z, pad) {
  for (const id in STRUCT) { const s = STRUCT[id]; if (Math.abs(x - s.x) < s.w / 2 + pad && Math.abs(z - s.z) < s.d / 2 + pad) return true; }
  return false;
}
// olival (D-079; ?olival=antigo desliga): mesmas posições, oliveira do 0 A.D.; as antigas só saem depois que o modelo carrega
function olivalNovo(scene, locais, antigas) {
  carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => {
    gl.scene.name = 'olival-0ad';
    const kit = criarKit(gl, 'olival-0ad');
    instanciarKit(kit, locais.map(([x, z, s]) => { const e = s * .33; return matriz(x, Hg(x, z), z, hash2(x, z) * Math.PI * 2, e, e, e); }), scene);
    antigas.forEach(m => scene.remove(m));
  }).catch(e => console.warn('Olival novo não carregado:', e && e.message));
}
// plátanos do bosque da Academia (D-192): a árvore de copa larga e folhas do 0 A.D. no lugar das bolas verdes
function platanosNovos(scene, locais, antigas) {
  carregarGLBLocal('modelos/0ad/flora-trees-carob.glb').then(gl => {
    gl.scene.updateMatrixWorld(true); corrigirMateriais(gl.scene);
    gl.scene.traverse(m => {
      if (!m.isMesh) return;
      const mat = m.material.clone(); mat.alphaTest = .35; mat.transparent = false; mat.side = THREE.DoubleSide;
      mat.color.setRGB(1.1, 1.15, 1.1); if (mat.emissive) mat.emissive.setHex(0x10160c);
      const im = new THREE.InstancedMesh(m.geometry, mat, locais.length), o = new THREE.Object3D(), mo = new THREE.Matrix4();
      locais.forEach(([x, z, s], i) => {
        const gira = hash2(x, z) * Math.PI * 2;
        o.position.set(x, Hg(x, z), z); o.rotation.set(0, gira, 0); o.scale.set(s * .4, s * (.44 + hash2(z, x) * .07), s * .4); o.updateMatrix();
        im.setMatrixAt(i, mo.multiplyMatrices(o.matrix, m.matrixWorld));
      });
      im.name = 'plátanos da Academia'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    });
    antigas.forEach(m => scene.remove(m));
  }).catch(e => console.warn('Plátanos novos não carregados:', e && e.message));
}
function buildRural(scene) {
  // bosque da Academia: oliveiras sagradas e plátanos (Aristófanes, Nuvens 1005–1008); o cipreste fica só no Demosion Sema (P)
  const spots = { olive: [], grove: [], plane: [] };
  D.rural_plots.forEach(r => {
    if (r.kind !== 'olive' && r.kind !== 'grove') return;
    const academia = r.id === 'bosque_academia';
    const sp = r.kind === 'olive' ? 6 : 8.5, x0 = r.x - r.w / 2 + sp / 2, z0 = r.z - r.h / 2 + sp / 2;
    for (let x = x0; x < r.x + r.w / 2; x += sp) for (let z = z0; z < r.z + r.h / 2; z += sp) {
      const jx = x + (hash2(x, z) - 0.5) * (r.kind === 'grove' ? 3 : 1), jz = z + (hash2(z, x) - 0.5) * (r.kind === 'grove' ? 3 : 1);
      if (distToRoads(jx, jz) < 3.2 || nearFootprint(jx, jz, 3) || riverDist(jx, jz) < 4) continue;
      if (slopeAt(jx, jz) > 0.5) continue;
      const tipo = !academia ? r.kind : hash2(jx + 7, jz) < .3 ? 'plane' : 'olive';
      spots[tipo].push([jx, jz, 0.8 + hash2(jz, jx) * 0.6]);
    }
  });
  // ciprestes nos cantos do Demosion Sema, fora das estelas e do acesso
  const ds = LOC.demosion_sema;
  if (ds && !NECROPOLE_NOVA) for (const [dx, dz] of [[-8.5, -7], [8.5, -7], [-8.5, 7], [8.5, 7], [0, -8]]) { const x = ds.x + dx, z = ds.z + dz; if (distToRoads(x, z) > 1.5) spots.grove.push([x, z, 1 + hash2(x, z) * .25]); }
  const o = new THREE.Object3D(), oliveirasAntigas = [], platanosAntigos = [];
  for (const [geo, cor, locais, escala] of [
    [OLIVE_TRUNK, 0x5b4a3a, spots.olive, 1],
    [OLIVE_CROWN, 0x7a8455, spots.olive, 1],
    [OLIVE_TRUNK, 0x9a907a, spots.plane, [1.5, 2.1]],   // plátano: tronco claro, alto, copa larga (mesmas geometrias, outra escala)
    [OLIVE_CROWN, 0x5f8a3c, spots.plane, [1.6, 1.9]],
    [CYPRESS, 0x4f6d37, spots.grove, .72]
  ]) {
    if (!locais.length) continue;
    const arvores = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: .95 }), locais.length);
    locais.forEach(([x, z, s], i) => {
      o.position.set(x, Hg(x, z), z);
      o.rotation.y = hash2(x, z) * Math.PI * 2;
      if (Array.isArray(escala)) o.scale.set(s * escala[0], s * escala[1], s * escala[0]); else o.scale.setScalar(s * escala);
      o.updateMatrix();
      arvores.setMatrixAt(i, o.matrix);
    });
    scene.add(arvores);
    if (locais === spots.olive) oliveirasAntigas.push(arvores);
    if (locais === spots.plane) platanosAntigos.push(arvores);
  }
  if (OLIVAL_NOVO && spots.plane.length) platanosNovos(scene, spots.plane, platanosAntigos);
  if (OLIVAL_NOVO) olivalNovo(scene, spots.olive, oliveirasAntigas);
  const modelos = [
    ['gregos/olive-grove-set.glb', 'OliveTree_A', spots.olive[3], .3],
    ['gregos/olive-grove-set.glb', 'OliveTree_B', spots.olive[12], .3],
    ['lowpoly/laurel_bush.glb', null, spots.grove[4], 1.1],
    ['lowpoly/dry_grass_rock.glb', null, spots.grove[9], 1]
  ];
  for (const [arquivo, no, local, s] of modelos) {
    if (!local || (OLIVAL_NOVO && arquivo.includes('olive-grove'))) continue;
    const [x, z] = local;
    colocarPeca(arquivo, no, scene, { x: x + 1.8, y: Hg(x + 1.8, z), z, s });
  }
  return [...spots.olive, ...spots.plane, ...spots.grove];   // posições já plantadas (a flora do corredor evita)
}
