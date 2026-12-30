// Plateia do Teatro de Dioniso (D-197): as pessoas sentadas da assembleia da Pnyx (D-139), com rosto, cabelo, barba e manto variados, no lugar
// dos bonecos lisos. Aqui elas sentam na tábua larga do banco, com os pés apoiados.
// Três malhas paradas (oeste, meio, leste), cada uma cortada quando sai da tela. Nada é recalculado por quadro.
import { smooth } from '../util.js';

const CORES = [0xf3e7cf, 0xc5ac83, 0xdab991, 0xe5d8bd, 0xa89a80, 0xaea490, 0xc5c0ad, 0xe3cfb2];
const MANTOS = [0x784435, 0x42566c, 0x88815b, 0x965943, 0xb89965, 0xd2bf98, 0x6b493e, 0x555962];
const PELES = [0xc08a62, 0xb4865f, 0xd2a682, 0xa8754f, 0xcf9a72];
const RECUO = .28;   // a tábua tem 1,05 u: o corpo encosta atrás e os pés ficam apoiados nela

export function montarPlateia(kit, lugares, cx, oz) {
  const partes = {}; kit.traverse(o => { if (o.isMesh) partes[o.name] = o.geometry; });
  let s = 4150330; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, um = n => Math.floor(rnd() * n);
  const S = [0, 1, 2].map(() => ({ pos: [], nor: [], cor: [], idx: [] })), m = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  const vistos = [];
  for (const [x, y, z] of lugares) {
    const dx = cx - x, dz = oz - z, d = Math.hypot(dx, dz) || 1, giro = Math.atan2(dx, dz), px = x - dx / d * RECUO, pz = z - dz / d * RECUO;
    const D = S[x < cx - 3.2 ? 0 : x > cx + 3.2 ? 2 : 1], perto = vistos.filter(q => Math.hypot(q.x - x, q.z - z) < 1.6);
    const outro = (k, max) => { let a = um(max); for (let j = 0; j < max && perto.some(q => q[k] === a); j++) a = (a + 1) % max; return a; };   // vizinhos diferentes
    const p = { x, z, b: outro('b', 6), h: outro('h', 10), m: outro('m', 8) }; vistos.push(p);
    const pele = new THREE.Color(PELES[um(5)]), tunica = new THREE.Color(CORES[um(8)]), manto = new THREE.Color(MANTOS[p.m]), alt = .95 + rnd() * .12, olha = (rnd() - .5) * .5;
    const por = (g, tipo, mat) => {
      const a = g.attributes, ini = D.pos.length / 3;
      for (let j = 0; j < a.position.count; j++) {
        v.fromBufferAttribute(a.position, j).applyMatrix4(mat); n.fromBufferAttribute(a.normal, j).transformDirection(mat);
        const u = Math.sin(giro), w = Math.cos(giro);
        D.pos.push(px + w * v.x + u * v.z, y + v.y, pz + w * v.z - u * v.x); D.nor.push(w * n.x + u * n.z, n.y, w * n.z - u * n.x);
        const r = a.color ? a.color.getX(j) : .7, g0 = a.color ? a.color.getY(j) : .5, l = a.color ? a.color.getZ(j) : .35;
        const t = tipo === 'braco' ? pele : tipo === 'corpo' && l > r * 1.3 ? manto : tipo === 'corpo' && g0 > r * .88 ? tunica : r > .48 && g0 / r > .64 && g0 / r < .76 ? pele : null;   // mesma leitura de cores da Pnyx
        const k = t === pele ? r / .76 : t === tunica ? r / .9 : l / .54;
        if (tipo === 'braco') c.copy(pele); else if (t) c.copy(t).multiplyScalar(k); else c.setRGB(r, g0, l);
        D.cor.push(c.r, c.g, c.b);
      }
      for (const j of g.index.array) D.idx.push(j + ini);
    };
    const frente = d < 6.4 ? '' : 'L';
    por(partes[frente + 'B' + p.b], 'corpo', m.makeScale(1, alt, 1));
    por(partes['H' + p.h], 'cabeca', new THREE.Matrix4().makeRotationY(olha).setPosition(0, .883 * alt, .021));
    // braço direito apoiado no joelho (na Pnyx ele é separado, para a votação)
    const ombro = new THREE.Vector3(.22, .671 * alt, 0), cot = new THREE.Vector3(.27, .43 * alt, .15), mao = new THREE.Vector3(.17, .44 * alt, .42), eixo = new THREE.Vector3(0, 1, 0);
    const g = partes.Voto.clone(), A = g.attributes.position, N = g.attributes.normal, q1 = new THREE.Quaternion().setFromUnitVectors(eixo, cot.clone().sub(ombro).normalize()), q2 = new THREE.Quaternion().setFromUnitVectors(eixo, mao.clone().sub(cot).normalize());
    for (let j = 0; j < A.count; j++) {
      const yy = A.getY(j), f = smooth(.26, .36, yy), a1 = new THREE.Vector3().fromBufferAttribute(A, j).applyQuaternion(q1).add(ombro), a2 = new THREE.Vector3(A.getX(j), yy - .31, A.getZ(j)).applyQuaternion(q2).add(cot);
      a1.lerp(a2, f); A.setXYZ(j, a1.x, a1.y, a1.z); const n1 = new THREE.Vector3().fromBufferAttribute(N, j).applyQuaternion(f > .5 ? q2 : q1); N.setXYZ(j, n1.x, n1.y, n1.z);
    }
    por(g, 'braco', m.identity());
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  return S.map((D, i) => {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [['position', D.pos], ['normal', D.nor], ['color', D.cor]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    g.setIndex(D.idx); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, mat); o.name = 'Plateia do Teatro ' + ['oeste', 'meio', 'leste'][i]; o.castShadow = o.receiveShadow = true; o.raycast = () => { }; return o;   // a plateia não barra a câmera, como antes
  });
}
