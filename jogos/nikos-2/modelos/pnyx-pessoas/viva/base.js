// D-210. As dez pessoas e a roupa do colo (mesmas do assembleia-v3/gerar.js), usadas por gerar-viva.js.
import { groundY } from '../../../js/mundo/colisao.js';
import { apontar } from '../../../js/personagens/animado.js';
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

export { grupo, posar, pos, vestirColo, malha, tecido, alisar, GENTE, POSES, PELE, NUCA };
