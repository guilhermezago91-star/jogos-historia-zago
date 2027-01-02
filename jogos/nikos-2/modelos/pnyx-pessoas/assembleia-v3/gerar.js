// D-209. Gerador de assembleia.glb: as pessoas novas (MakeHuman, D-186) são sentadas uma vez, "fotografadas" sem esqueleto,
// simplificadas e gravadas no mesmo formato de peças do kit anterior (assembleia-v2), para o mesmo montador do jogo.
// Roda no navegador: abrir jogo.html#teste, entrar em "Explorar Atenas" e, no console:
//   await (await import('./modelos/pnyx-pessoas/assembleia-v3/gerar.js')).gravar()
// gravar() baixa o arquivo; gravar(endereço) manda para um recebedor local.
import { groundY } from '../../../js/mundo/colisao.js';
import { criarFigura } from '../../../js/personagens/figura.js';
import { animarPessoas, apontar } from '../../../js/personagens/animado.js';

const grupo = new THREE.Group();
const pos = o => o.getWorldPosition(new THREE.Vector3());
function girar(f, osso, ang) {   // inclina o osso em torno do eixo lateral da pessoa
  f.g.updateMatrixWorld(true);
  const eixo = new THREE.Vector3(1, 0, 0).applyQuaternion(f.g.getWorldQuaternion(new THREE.Quaternion()));
  const w = osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(eixo, ang));
  osso.quaternion.copy(osso.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); osso.updateMatrixWorld(true);
}
function posar(f, P) {
  const o = f.ossos, q = f.g.getWorldQuaternion(new THREE.Quaternion());
  const inv = q.clone().invert();
  girar(f, o.spine_01, P.tronco * .5); girar(f, o.spine_02, P.tronco * .5); girar(f, o.Head, -P.tronco * .7);
  for (const s of ['l', 'r']) {
    const lado = Math.sign(pos(o['upperarm_' + s]).sub(pos(f.g)).applyQuaternion(inv).x) || 1;
    const dir = d => new THREE.Vector3(d[0] * lado, d[1], d[2]).normalize().applyQuaternion(q);
    const pe = o['foot_' + s], qp = pe.getWorldQuaternion(new THREE.Quaternion());
    apontar(o['thigh_' + s], o['calf_' + s], dir(((lado < 0 && P.pernaD) || P.perna)[0])); apontar(o['calf_' + s], pe, dir(((lado < 0 && P.pernaD) || P.perna)[1]));
    pe.quaternion.copy(pe.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qp)); pe.updateMatrixWorld(true);
    const B = (lado < 0 && P.direito) || P.braco;   // x < 0 = braço direito da pessoa
    apontar(o['upperarm_' + s], o['lowerarm_' + s], dir(B[0])); apontar(o['lowerarm_' + s], o['hand_' + s], dir(B[1]));
  }
  f.g.updateMatrixWorld(true);
}

function tirarSaia(f) {
  const m = f.man.getObjectByName('pessoa nova'); if (!m) return;
  const G = m.geometry.clone(), P = G.attributes.position, C = G.attributes.color, I = G.index.array, pele = new THREE.Color(f.skinHex), fica = [];
  const ehPele = i => { const r = C.getX(i) || 1e-3; return Math.abs(C.getY(i) / r - pele.g / pele.r) < .05 && Math.abs(C.getZ(i) / r - pele.b / pele.r) < .05; };
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]];
    if (v.every(i => P.getY(i) < 1.04 && P.getY(i) > .16 && Math.abs(P.getX(i)) < .34 && !ehPele(i))) continue;
    fica.push(...v);
  }
  G.setIndex(fica); m.geometry = G;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function malha(linhas, mat) {   // superfície a partir de linhas de pontos de mesmo tamanho
  const n = linhas[0].length, p = [], idx = [];
  linhas.forEach(l => l.forEach(q => p.push(q.x, q.y, q.z)));
  for (let j = 0; j < linhas.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; grupo.add(m); return m;
}
const tecidos = new Map();
const tecido = cor => { if (!tecidos.has(cor)) tecidos.set(cor, new THREE.MeshStandardMaterial({ color: cor, roughness: .92, side: THREE.DoubleSide })); return tecidos.get(cor); };
const alisar = (pontos, n) => new THREE.CatmullRomCurve3(pontos, false, 'centripetal').getPoints(n);
function vestirColo(f, roupa, semente) {
  tirarSaia(f);
  const o = f.ossos, curta = !!roupa.short, mat = tecido(roupa.himation ?? roupa.tunic), tun = tecido(roupa.tunic);
  const q = f.g.getWorldQuaternion(new THREE.Quaternion()), frente = V(0, 0, 1).applyQuaternion(q), chao = groundY(f.g.position.x, f.g.position.z);
  let [L, R] = ['l', 'r'].map(s => ({ H: pos(o['thigh_' + s]), K: pos(o['calf_' + s]), F: pos(o['foot_' + s]) }));
  const lado = L.H.clone().sub(R.H).setY(0).normalize();
  // ao longo das pernas: quadril, meio da coxa, joelho e um pedaço da canela
  const fim = curta ? [] : [[1.22, .24], [1.5, .58]];
  const est = [[0, .112, .15], [.35, .098, .17], [.7, .088, .14], [1, .082, .09], ...fim.map(([s, t], i) => [s, .078 + i * .006, .06 + i * .02, t])];
  if (curta) est[3] = [.82, .084, .08];
  const secoes = est.map(([s, r, cai, t], j) => {
    const eixo = p => t != null ? p.K.clone().lerp(p.F, t) : p.H.clone().lerp(p.K, s);
    const A = eixo(L), B = eixo(R), dir = (t != null ? L.F.clone().sub(L.K) : L.K.clone().sub(L.H)).normalize();
    const cima = dir.clone().cross(lado).normalize(); if (cima.y + cima.dot(frente) < 0) cima.negate();
    const pt = (C, u, w) => C.clone().addScaledVector(lado, u).addScaledVector(cima, w);
    const baixo = (p, u) => { const h = p.clone().addScaledVector(lado, u); h.y = Math.max(chao + .04, h.y - cai - .025 * Math.sin(j * 2.3 + semente + u * 40)); return h; };
    const meio = A.clone().add(B).multiplyScalar(.5);
    return alisar([baixo(A, r * .75), pt(A, r * 1.12, 0), pt(A, r * .62, r * .8), pt(A, 0, r * 1.04),
      pt(meio, 0, r * (.55 + .12 * Math.sin(j * 1.7 + semente))),
      pt(B, 0, r * 1.04), pt(B, -r * .62, r * .8), pt(B, -r * 1.12, 0), baixo(B, -r * .75)], 40);
  });
  const colunas = secoes[0].map((_, i) => alisar(secoes.map(l => l[i]), 30));
  const linhas = colunas[0].map((_, j) => colunas.map((c, i) => {   // pregas no sentido das pernas e atravessadas na barra
    const p = c[j].clone(), s = j / 30, u = i / 40, onda = .007 * Math.sin(u * 44 + s * 5 + semente) * Math.min(1, s * 3) + .004 * Math.sin(s * 31 + u * 9);
    p.y += onda; p.addScaledVector(frente, onda * .6); return p;
  }));
  malha(linhas, mat);
  // volta do quadril, da cintura até o assento
  const pelve = pos(o.pelvis), cintura = pos(o.spine_02 || o.spine_01);
  const aneis = [[cintura.clone().lerp(pelve, .25), .128, .112], [pelve.clone().lerp(cintura, .3), .162, .14], [pelve.clone(), .19, .165], [pelve.clone().add(V(0, -.085, 0)), .188, .17]];
  malha(aneis.map(([c, rx, rz], j) => Array.from({ length: 41 }, (_, i) => {
    const ang = i / 40 * Math.PI * 2, k = 1 + .03 * Math.sin(ang * 9 + j * 2 + semente);
    return c.clone().addScaledVector(lado, Math.cos(ang) * rx * k).addScaledVector(frente, Math.sin(ang) * rz * k);
  })), tun);
}
const PELE = 0xc2875e, CORES = { pele: PELE, cabelo: 0x2e2018, tunica: 0xe6e6e6, manto: 0x38578a, couro: 0x6b4a2e, gorro: 0x7a6248, fixo: 0xffffff, barra: 0xd0d0d0 };
const MANTO = ['m_quiton_m', 'm_himation', 'm_sandalia'], SEM = ['m_quiton', 'm_cinto', 'm_sandalia'];
const gente = (corpo, receita, cores = {}) => ({ corpo, receita: ['m_pele', 'm_olhos', 'm_sobr', ...receita], cores: { ...CORES, ...cores } });
// as 6 primeiras dão os corpos e cabeças; as outras 4, só cabeças
const GENTE = [
  gente('maduro', ['m_cabelo', 'm_barba', ...MANTO]),
  gente('velho', ['m_rugas', 'm_ralo', 'm_barba', ...MANTO], { cabelo: 0x9a948a }),
  gente('adultos', ['m_cabelo', ...SEM]),
  gente('maduro', ['m_raspado', 'm_barba', ...MANTO], { cabelo: 0x4a3424 }),
  gente('adultos', ['m_cabelo', ...MANTO], { cabelo: 0x4a3424 }),
  gente('maduro', ['m_cabelo', 'm_barba', ...SEM], { cabelo: 0x2e2018 }),
  gente('adultos', ['m_raspado', ...SEM]),
  gente('velho', ['m_rugas', 'm_barba', 'm_ralo', ...SEM], { cabelo: 0x6f6a63 }),
  gente('maduro', ['m_cabelo', 'm_barba', ...SEM], { cabelo: 0x5a3c24 }),
  gente('adultos', ['m_cabelo', 'm_barba', ...SEM], { cabelo: 0x3a281c })
];
// todos sentados baixo, no chão da colina; muda o jeito das pernas e dos braços
const apoio = [[.22, -.70, .68], [-.55, .22, .80]], colo = [[.14, -.90, .40], [-.45, -.30, .75]];
const POSES = [
  { perna: [[.22, .55, .83], [-.04, -.86, .50]], braco: apoio, tronco: .16 },                                   // joelhos levantados
  { perna: [[.18, .18, 1], [.02, -.28, 1]], braco: colo, tronco: .04 },                                          // pernas esticadas
  { perna: [[.85, -.08, .52], [-.95, -.10, .28]], braco: colo, tronco: .10 },                                    // pernas cruzadas
  { perna: [[.22, .55, .83], [-.04, -.86, .50]], pernaD: [[.85, -.10, .50], [-.95, -.08, .25]], braco: apoio, tronco: .14 },
  { perna: [[.16, .30, .94], [.06, -.60, .80]], braco: colo, direito: [[.40, -.55, .70], [.05, .45, .90]], tronco: .08 },  // falando
  { perna: [[.34, .42, .84], [-.30, -.80, .52]], braco: apoio, tronco: .24 }                                     // curvado para a frente
];
const LADO = i => i % 6;
const NUCA = .75;

function fotografar(f) {
  f.g.updateMatrixWorld(true);
  const m = f.man.getObjectByName('pessoa nova'), G = m.geometry, P = G.attributes.position, C = G.attributes.color, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight;
  const nomes = m.skeleton.bones.map(b => b.name), local = p => f.g.parent.worldToLocal(p);
  const q = f.g.quaternion.clone().invert(), base = f.g.position.clone(); base.y = groundY(base.x, base.z);
  const meu = p => p.sub(base).applyQuaternion(q);
  const nuca = meu(local(f.ossos.neck_01.getWorldPosition(V())));
  const verts = [], parte = [];
  for (let i = 0; i < P.count; i++) {
    const p = V().fromBufferAttribute(P, i); m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); meu(local(p));
    const peso = re => [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)].reduce((s, b, k) => s + (re.test(nomes[b]) ? [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)][k] : 0), 0);
    const c = [C.getX(i) / 255, C.getY(i) / 255, C.getZ(i) / 255];
    // a gola (roupa junto do pescoço) fica no corpo; na cabeça ela perderia a cor da roupa e virava um colar branco
    const gola = (c[1] > c[0] * .88 && c[0] > .35 || c[2] > c[0] * 1.3) && p.y < nuca.y + .05;
    parte.push(peso(/^(Head|neck)/) > .5 && !gola ? 'cabeca' : peso(/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)\w*_l$/) > .5 ? 'voto' : 'corpo');
    verts.push({ p, c, fino: peso(/^(hand|thumb|index|middle|ring|pinky|foot|ball)/) > .4, mao: peso(/^(lowerarm|hand|thumb|index|middle|ring|pinky)\w*_r$/) });
  }
  const tri = { cabeca: [], corpo: [], voto: [] }, I = G.index.array, fim = G.drawRange.count === Infinity ? I.length : G.drawRange.count;
  for (let t = 0; t < fim; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], n = k => v.filter(i => parte[i] === k).length;
    tri[n('voto') >= 2 ? 'voto' : n('cabeca') >= 2 ? 'cabeca' : 'corpo'].push(...v);
  }
  return { verts, tri, nuca, base, meu, local };
}
// junta vértices vizinhos da mesma cor num só: menos triângulos, mesma silhueta
function reduzir(verts, idx, celula) {
  const detalhe = celula < .055;   // só a versão de perto guarda mãos e pés finos
  const chaves = new Map(), novos = [], soma = [];
  const mapa = i => {
    const { p, c, fino, mao = 0 } = verts[i], cel = fino && detalhe ? .008 : celula, k = cel + ':' + [p.x, p.y, p.z].map(x => Math.round(x / cel)).join() + '|' + c.map(x => Math.round(x * 5)).join();
    let j = chaves.get(k); if (j === undefined) { j = novos.length; chaves.set(k, j); novos.push({ p: V(), c, mao: 0 }); soma.push(0); }
    novos[j].p.add(p); novos[j].mao = Math.max(novos[j].mao, mao); soma[j]++; return j;
  };
  const id = new Map(), out = [], vistos = new Set();
  for (let t = 0; t < idx.length; t += 3) {
    const v = [0, 1, 2].map(k => { const i = idx[t + k]; if (!id.has(i)) id.set(i, mapa(i)); return id.get(i); });
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    const s = [...v].sort((a, b) => a - b).join(); if (vistos.has(s)) continue; vistos.add(s);
    out.push(...v);
  }
  novos.forEach((n, j) => n.p.divideScalar(soma[j]));
  return { verts: novos, idx: out };
}
function geometria({ verts, idx }, mover) {
  const pos = [], cor = [];
  for (const { p, c } of verts) { const q = mover ? mover(p.clone()) : p; pos.push(q.x, q.y, q.z); cor.push(...c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setAttribute('mao', new THREE.Float32BufferAttribute(verts.map(v => v.mao || 0), 1));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

async function fazerKit() {
  const oficina = new THREE.Group(), figuras = GENTE.map((variante, i) => {
    const f = criarFigura({ tunic: 0xe6e6e6, himation: variante.receita.includes('m_himation') ? 0x38578a : undefined, beard: variante.receita.includes('m_barba') });
    f.seated = true; f.semente = 100 + i; f.variante = { perfil: 'homem', ...variante }; f.skinHex = PELE; f.legs.forEach(l => { l.visible = false; });
    const x = -60 + i * 2, z = 40; f.g.position.set(x, groundY(x, z), z); grupo.add(f.g); return f;
  });
  const N = window.__nikos2;
  N.scene.add(grupo);
  for (const _ of animarPessoas()) { }
  const kit = new THREE.Group(), peca = (nome, g) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.name = nome; kit.add(m); };
  let braco = null;
  figuras.forEach((f, i) => {
    const pose = i < 6 ? POSES[LADO(i)] : POSES[0];
    f.mixer.update(.001); posar(f, pose);
    const chao = groundY(f.g.position.x, f.g.position.z);
    f.g.updateMatrixWorld(true);
    f.g.position.y += chao + NUCA - f.ossos.neck_01.getWorldPosition(V()).y;
    const antes = grupo.children.length;
    vestirColo(f, { himation: GENTE[i].receita.includes('m_himation') ? 0x38578a : undefined, tunic: 0xe6e6e6, short: false }, i * 1.9);
    const F = fotografar(f), panos = grupo.children.slice(antes);
    // o pano do colo entra na foto do corpo
    for (const pano of panos) {
      const P = pano.geometry.attributes.position, inicio = F.verts.length, c = pano.material.color.getHex() === 0x38578a ? [.22, .34, .54] : [.9, .9, .9];
      for (let k = 0; k < P.count; k++) { const s = .88 + .12 * Math.abs(Math.sin(k * .73)); F.verts.push({ p: F.meu(V().fromBufferAttribute(P, k).applyMatrix4(pano.matrix)), c: c.map(v => v * s) }); }
      for (const k of pano.geometry.index.array) F.tri.corpo.push(k + inicio);
      grupo.remove(pano);
    }
    const nuca = F.nuca, ajuste = p => p.sub(new THREE.Vector3(nuca.x, 0, nuca.z));
    const cab = p => ajuste(p).sub(new THREE.Vector3(0, .883, .021));
    peca('H' + i, geometria(reduzir(F.verts, F.tri.cabeca, .006), cab));
    peca('LH' + i, geometria(reduzir(F.verts, F.tri.cabeca, .062), cab));
    if (i < 6) {
      peca('B' + i, geometria(reduzir(F.verts, F.tri.corpo, .042), ajuste));
      peca('LB' + i, geometria(reduzir(F.verts, F.tri.corpo, .115), ajuste));
    }
    if (i === 2) {   // braço da votação: o braço esquerdo de uma pessoa, esticado para +Y a partir do ombro, cotovelo em .285
      const om = F.meu(F.local(f.ossos.upperarm_l.getWorldPosition(V()))), co = F.meu(F.local(f.ossos.lowerarm_l.getWorldPosition(V()))), ma = F.meu(F.local(f.ossos.hand_l.getWorldPosition(V())));
      const u = co.clone().sub(om), a = ma.clone().sub(co), q1 = new THREE.Quaternion().setFromUnitVectors(u.clone().normalize(), new THREE.Vector3(0, 1, 0)), q2 = new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), new THREE.Vector3(0, 1, 0));
      const r = reduzir(F.verts, F.tri.voto, .030);
      for (const v of r.verts) {
        const noAnte = v.p.clone().sub(co).dot(a.clone().normalize()) > 0;
        v.p = noAnte ? v.p.clone().sub(co).applyQuaternion(q2).add(new THREE.Vector3(0, .285, 0)) : v.p.clone().sub(om).applyQuaternion(q1).multiply(new THREE.Vector3(1, .285 / u.length(), 1));
        const claro = v.c[0] / .76; v.c = [claro, claro, claro].map(x => Math.min(1, x));
      }
      braco = geometria(r);
    }
  });
  peca('Voto', braco);
  figuras.forEach(f => grupo.remove(f.g));
  N.scene.remove(grupo);
  return kit;
}


// ---------- gravação em GLB ----------
function glb(kit) {
  const json = { asset: { version: '2.0', generator: 'Nikos 2.0, gerar.js (D-209)' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
  const pedacos = []; let total = 0;
  const acesso = (arr, tipo, alvo, extra = {}) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), sobra = (4 - bytes.length % 4) % 4;
    json.bufferViews.push({ buffer: 0, byteOffset: total, byteLength: bytes.length, target: alvo });
    pedacos.push(bytes, new Uint8Array(sobra)); total += bytes.length + sobra;
    json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType: arr instanceof Float32Array ? 5126 : 5123, count: arr.length / (tipo === 'VEC3' ? 3 : 1), type: tipo, ...extra });
    return json.accessors.length - 1;
  };
  kit.children.forEach((m, n) => {
    const g = m.geometry, p = g.attributes.position.array, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i++) { min[i % 3] = Math.min(min[i % 3], p[i]); max[i % 3] = Math.max(max[i % 3], p[i]); }
    if (g.attributes.position.count > 65535) throw new Error('peça grande demais: ' + m.name);
    const attributes = { POSITION: acesso(p, 'VEC3', 34962, { min, max }), NORMAL: acesso(g.attributes.normal.array, 'VEC3', 34962), COLOR_0: acesso(g.attributes.color.array, 'VEC3', 34962) };
    if (/^B\d/.test(m.name)) attributes._MAO = acesso(g.attributes.mao.array, 'SCALAR', 34962);
    json.meshes.push({ name: m.name, primitives: [{ attributes, indices: acesso(Uint16Array.from(g.index.array), 'SCALAR', 34963) }] });
    json.nodes.push({ name: m.name, mesh: n }); json.scenes[0].nodes.push(n);
  });
  json.buffers[0].byteLength = total;
  let texto = new TextEncoder().encode(JSON.stringify(json));
  const enchimento = (4 - texto.length % 4) % 4;
  texto = new Uint8Array([...texto, ...new Array(enchimento).fill(32)]);
  const cab = n => new Uint8Array(new Uint32Array(n).buffer);
  return new Blob([cab([0x46546c67, 2, 12 + 8 + texto.length + 8 + total]), cab([texto.length, 0x4e4f534a]), texto, cab([total, 0x004e4942]), ...pedacos], { type: 'model/gltf-binary' });
}
export async function gravar(endereco) {
  const arquivo = glb(await fazerKit());
  if (endereco) await fetch(endereco, { method: 'POST', body: arquivo });
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(arquivo); a.download = 'assembleia.glb'; a.click(); }
  return arquivo.size;
}
