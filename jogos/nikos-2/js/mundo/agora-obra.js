// Ferramentas comuns das construções da Ágora reconstruídas segundo as pranchas (D-095): lotes de geometria com as texturas que já
// vêm na Estoa Real, telhado de telhas, coluna dórica e os salões em que a câmera passa para o modo de interior.
import { Batch } from './geometria.js';
import { OCLUSORES } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { P } from '../estado.js';
import { aviso } from '../ui/dialogo.js';

export const COR = {
  calcario: 0xead7b6, calcarioEsc: 0xc9b694, marmore: 0xf1e9d8, reboco: 0xeed2ad, ocre: 0xa44732, azul: 0x405875,
  madeira: 0x855026, madeiraClara: 0xa56e36, madeiraEsc: 0x5f3a1e, terra: 0xc2a074, barro: 0xb2663a, bronze: 0x9a7a3a, branco: 0xf6f1e4
};

// lote de geometria → textura (nome do material na Estoa Real), escala da textura em u e luz própria
export const ACABAMENTOS = {
  pedra: { mapa: 'Calcário poroso', escala: 1.8, luz: 0x221910 },
  reboco: { mapa: 'Reboco claro', escala: 2.6, luz: 0x46392a },
  madeira: { mapa: 'Vigas de madeira', escala: 1.4, luz: 0x1c0f06 },
  terra: { mapa: 'Piso de argila', escala: 2.4, luz: 0x1a1008 },
  liso: { mapa: null, escala: 1, luz: 0x1a140c }
};
const MAPA_TELHA = 'roof-tile-low-01ab';

let texturas = null;
function carregarTexturas() {
  if (!texturas) texturas = carregarGLBLocal('./modelos/agora/estoa-real.glb').then(gl => {
    const fontes = new Map();
    gl.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.map) fontes.set(m.name, m.map); });
    return fontes;
  });
  return texturas;
}
export function vestir(material, nome) {
  if (!nome) return;
  carregarTexturas().then(fontes => {
    const mapa = fontes.get(nome); if (!mapa) return;
    material.map = mapa.clone();
    material.map.wrapS = material.map.wrapT = THREE.RepeatWrapping;
    material.map.needsUpdate = material.needsUpdate = true;
  }).catch(e => console.warn('Textura da Ágora indisponível (fica a cor lisa):', e.message));
}
function projetarUV(g, escala) {
  const uv = [], p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    uv.push((nx > .7 ? z : x) / escala, (ny > .7 ? z : y) / escala);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

// Uma obra: caixas e peças em coordenadas do mundo, separadas por acabamento. y é a altura absoluta.
export function novaObra() {
  const lotes = {};
  const lote = k => lotes[k] || (lotes[k] = new Batch());
  return {
    lote,
    // caixa pelos extremos
    cx(k, x0, x1, y0, y1, z0, z1, cor) { lote(k).box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, cor); },
    // caixa por centro, base e tamanho
    box(k, x, y, z, w, h, d, cor, ry = 0) { lote(k).box(x, y, z, w, h, d, ry, cor); },
    parte(k, geo, cor, x, y, z, o) { lote(k).parte(geo, cor, x, y, z, o); },
    cil(k, x, y, z, r0, r1, h, cor, seg = 12) { lote(k).parte(new THREE.CylinderGeometry(r0, r1, h, seg), cor, x, y + h / 2, z); },
    // viga entre dois pontos quaisquer (seção quadrada de lado e)
    viga(k, a, b, e, cor) {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
      const g = new THREE.BoxGeometry(len, e, e);
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize())));
      lote(k).parte(g, cor, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    },
    fechar(scene, nome, { oclui = true } = {}) {
      return Object.entries(lotes).map(([k, B]) => {
        const a = ACABAMENTOS[k], mesh = B.mesh();
        mesh.name = `${nome}-${k}`;
        mesh.material.emissive.setHex(a.luz);
        mesh.material.side = THREE.DoubleSide;
        projetarUV(mesh.geometry, a.escala);
        vestir(mesh.material, a.mapa);
        scene.add(mesh);
        if (oclui) OCLUSORES.push(mesh);
        return mesh;
      });
    }
  };
}

/* ---------- telhado de telhas: cada água é dada pela linha da cumeeira (r0→r1) e a do beiral (e0→e1), em [x,y,z] ---------- */
export function telhas(scene, nome, aguas) {
  const pos = [], uv = [], col = [], idx = [];
  const perfil = [0, .09, .13, .09, 0, -.016];
  const tons = [0xffddba, 0xffd4af, 0xf2c7a0, 0xf7c99d, 0xffdfb7].map(c => new THREE.Color(c));
  const V = a => new THREE.Vector3(...a);
  for (const agua of aguas) {
    const [r0, r1, e0, e1] = agua.map(V);
    const faixas = Math.max(1, Math.round(e0.distanceTo(e1) / .42));
    const fiadas = Math.max(1, Math.round(r0.distanceTo(e0) / .55));
    const n = e1.clone().sub(e0).cross(r0.clone().sub(e0)).normalize();
    if (n.y < 0) n.negate();
    const ponto = (u, d) => r0.clone().lerp(r1, u).lerp(e0.clone().lerp(e1, u), d);
    for (let i = 0; i < faixas; i++) for (let j = 0; j < fiadas; j++) {
      const a = j / fiadas, b = Math.min(1, (j + 1) / fiadas + .04 / fiadas), off = pos.length / 3, k = perfil.length;
      const tom = tons[(i * 17 + j * 11 + i * j) % tons.length];
      for (const d of [a, b]) perfil.forEach((h, q) => {
        const p = ponto((i + q / (k - 1)) / faixas, d).addScaledVector(n, h + (d === b ? .045 : .008));
        pos.push(p.x, p.y, p.z); uv.push(q / (k - 1), d === a ? 0 : 1); col.push(tom.r, tom.g, tom.b);
      });
      for (let q = 0; q < k - 1; q++) { const v = off + q; idx.push(v, v + k, v + 1, v + 1, v + k, v + k + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x46200d }));
  m.name = nome + '-telhas';
  vestir(m.material, MAPA_TELHA);
  scene.add(m);
  return m;
}
// fileira de capas na cumeeira, de a até b
export function cumeeira(obra, a, b, r = .17) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length(), n = Math.max(1, Math.round(len / .45));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  for (let i = 0; i < n; i++) {
    const g = new THREE.CylinderGeometry(r, r, len / n + .02, 8); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    const p = va.clone().addScaledVector(d, (i + .5) / n);
    obra.parte('liso', g, i % 3 ? 0xb86341 : 0xa95536, p.x, p.y, p.z);
  }
}

/* ---------- casas simples da Acrópole (D-117, D-118): parede de pedra em fiadas e telhado de quatro águas ---------- */
// fiadas de 0,38 u em três tons de calcário, com a junta escura entre elas; y é a altura do chão, de onde as fiadas são contadas
const TONS_PEDRA = [0xc9bca2, 0xbfb196, 0xd2c6ad];
export function paredeFiadas(O, x0, x1, ya, yb, z0, z1, y) {
  O.cx('liso', x0 + .015, x1 - .015, ya, yb, z0 + .015, z1 - .015, 0x8d8068);
  const eixoX = x1 - x0 > z1 - z0, L = eixoX ? x1 - x0 : z1 - z0, a0 = eixoX ? x0 : z0;
  for (let k = Math.floor((ya - y) / .38); y + k * .38 < yb - .02; k++) {
    const h0 = Math.max(ya, y + k * .38 + .012), h1 = Math.min(yb, y + (k + 1) * .38 - .012); if (h1 - h0 < .03) continue;
    for (let u = k % 2 ? -.4 : 0, i = 0; u < L - .02; u += .8, i++) {
      const p = a0 + Math.max(0, u) + .01, q = a0 + Math.min(L, u + .8) - .01; if (q - p < .03) continue;
      const cor = TONS_PEDRA[Math.abs(k * 5 + i * 7 + Math.round(x0 + z0)) % 3];
      if (eixoX) O.cx('liso', p, q, h0, h1, z0, z1, cor); else O.cx('liso', x0, x1, h0, h1, p, q, cor);
    }
  }
}
// x0..z1: beiral; y: topo das paredes; alto: altura da cumeeira; ra, rb [x, z]: pontas da cumeeira (oeste e leste, ou norte e sul)
export function telhadoQuatroAguas(O, scene, nome, { x0, x1, z0, z1, y, alto, ra, rb }) {
  const yb = y + .06, A = [ra[0], y + alto, ra[1]], B = [rb[0], y + alto, rb[1]], no = [x0, yb, z0], ne = [x1, yb, z0], so = [x0, yb, z1], se = [x1, yb, z1];
  O.cx('madeira', x0 + .06, x1 - .06, y, y + .07, z0 + .05, z1 - .06, COR.madeiraEsc);
  const aguas = ra[1] === rb[1] ? [[A, B, so, se], [B, A, ne, no], [A, A, no, so], [B, B, se, ne]] : [[A, B, ne, se], [B, A, so, no], [A, A, no, ne], [B, B, se, so]];
  return cobrirAguas(O, scene, nome, aguas, [[A, B], ...aguas.slice(0, 2).flatMap(([r0, r1, e0, e1]) => [[r0, e0], [r1, e1]])]);
}
// telhas, fundo de barro e capas das cristas para qualquer conjunto de águas (usado também no pórtico em U, D-119)
export function cobrirAguas(O, scene, nome, aguas, cristas) {
  const teto = telhas(scene, nome, aguas);
  for (const [r0, r1, e0, e1] of aguas) for (const tri of [[r0, e0, e1], [r0, e1, r1]]) {   // fundo de barro sob as telhas
    O.parte('liso', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)), 0x9a4226, 0, -.05, 0);
  }
  for (const [a, c] of cristas) cumeeira(O, [a[0], a[1] + .1, a[2]], [c[0], c[1] + .07, c[2]], .1);
  OCLUSORES.push(teto);
  return teto;
}

/* ---------- coluna dórica canelada: base em y, altura total h, raio r no pé ---------- */
export function colunaDorica(obra, x, y, z, h, r, cor = COR.marmore, faixaPe = null) {
  const capitel = r * 1.05, fuste = h - capitel;
  const canelada = (rt, rb, alt) => {
    const g = new THREE.CylinderGeometry(rt, rb, alt, 40, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = 1 - .075 * Math.abs(Math.sin(a * 10));
      if (Math.hypot(px, pz) > .001) { p.setX(i, px * k); p.setZ(i, pz * k); }
    }
    g.computeVertexNormals();
    return g;
  };
  const corte = faixaPe ? faixaPe.alt / fuste : 0, rm = r + (r * .8 - r) * corte;
  if (faixaPe) obra.parte('liso', canelada(rm, r, faixaPe.alt), faixaPe.cor, x, y + faixaPe.alt / 2, z);
  obra.parte('liso', canelada(r * .8, rm, fuste * (1 - corte)), cor, x, y + fuste * (1 + corte) / 2, z);
  obra.cil('liso', x, y + fuste, z, r * 1.22, r * .82, capitel * .55, cor, 24);              // equino
  obra.box('liso', x, y + fuste + capitel * .55, z, r * 2.6, capitel * .45, r * 2.6, cor);   // ábaco
}

/* ---------- salões: com Nikos dentro, a câmera passa aos poucos para o modo de interior (sem salto) ---------- */
const SALOES = [];
const CAM_SALAO = { aproximacao: 0, dist: 4.5, pitch: .3 };
export function salao(s) { SALOES.push({ ...s, dentro: false, avisoEm: -1e9 }); }
export function atualizarSaloes(dt) {
  let atual = null;
  for (const s of SALOES) {
    const d = s.r ? Math.hypot(P.x - s.x, P.z - s.z) < s.r : P.x > s.x0 && P.x < s.x1 && P.z > s.z0 && P.z < s.z1;
    if (d && !s.dentro && s.aviso && performance.now() - s.avisoEm > 30000) { s.avisoEm = performance.now(); aviso(s.aviso, 6000); }
    s.dentro = d;
    if (d) atual = s;
  }
  if (atual) {
    if (!CAM_SALAO.aproximacao) { CAM_SALAO.dist = atual.cam.dist; CAM_SALAO.pitch = atual.cam.pitch; }
    const k = 1 - Math.exp(-dt * 3);
    CAM_SALAO.dist += (atual.cam.dist - CAM_SALAO.dist) * k; CAM_SALAO.pitch += (atual.cam.pitch - CAM_SALAO.pitch) * k;
  }
  CAM_SALAO.aproximacao = Math.min(1, Math.max(0, CAM_SALAO.aproximacao + (atual ? dt : -dt) * 1.6));
  if (CAM_SALAO.aproximacao > 0) { P.interior = true; P.interiorCam = CAM_SALAO; }
}
