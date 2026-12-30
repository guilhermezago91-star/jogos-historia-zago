// Vegetação do corredor Dípilo → Academia (D-064): cipreste e arbusto mediterrâneos do 0 A.D. (Wildfire Games, CC BY-SA 3.0),
// arquivos em modelos/0ad/. Instanciados (uma chamada de desenho por parte de cada modelo), sem colisão. O pinheiro-de-alepo
// foi examinado e deixado de fora (D-064). Quantidade, lugar e mistura são composição didática (P).
import { hash2, segNearest } from '../util.js';
import { D, Hg, slopeAt, riverDist } from './planta.js';
import { canStand } from './colisao.js';

export const FLORA = { cipreste: 0, arbusto: 0, pronto: false };
const ESTRADA = 'academia', SAIDA = [-155, -130], LIVRE_SAIDA = 15;   // a saída do Dípilo (viajantes, passagens do pátio) fica livre
const ALVO_CIPRESTE = 4.8, ALVO_ARBUSTO = 1.2;                         // alturas em unidades (pessoa = 1,7)

function carregar(url) {
  return new Promise((res, rej) => THREE.GLTFLoader ? new THREE.GLTFLoader().load(url, res, undefined, rej) : rej(new Error('GLTFLoader ausente')));
}

// Instancia todas as malhas do GLB nos pontos dados: [x, z, escala, giro, altura do chão (opcional; sem ela, Hg)]. Altura final de referência: alvo.
const VERDE_CIPRESTE = 0x4a6a38, VERDE_ARBUSTO = 0x5f7a3f, VERDE_OLIVA = 0x3c4a2a;
export function plantar(scene, gl, pts, alvo, claro) {
  const raiz = gl.scene; raiz.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(raiz), k = alvo / (b.max.y - b.min.y), o = new THREE.Object3D(), mo = new THREE.Matrix4();
  let n = 0;
  raiz.traverse(m => {
    if (!m.isMesh) return;
    const mat = m.material.clone(); mat.alphaTest = .35; mat.transparent = false; mat.side = THREE.DoubleSide;
    // a textura é muito escura. Ciprestes, arbustos e oliveiras: clareia multiplicando a cor, que guarda o desenho das folhas e a sombra (D-192);
    // o brilho chapado os deixava verde-claros e lisos. As outras plantas continuam com o brilho de antes.
    if (claro === VERDE_CIPRESTE) { mat.color.setRGB(1.5, 1.6, 2.1); mat.emissive.setHex(0x182613); }
    else if (claro === VERDE_ARBUSTO) { mat.color.setRGB(1.8, 1.85, 1.9); mat.emissive.setHex(0x2c361c); }
    else if (claro === VERDE_OLIVA) { mat.color.setRGB(1.05, 1.05, 1.1); mat.emissiveMap = mat.map; mat.emissive.setHex(0x34342f); }
    else if (claro && mat.emissive) { mat.emissive.setHex(claro); mat.emissiveIntensity = 1; }
    const im = new THREE.InstancedMesh(m.geometry, mat, pts.length); im.castShadow = true; im.frustumCulled = false;
    pts.forEach(([x, z, s, giro, y = Hg(x, z)], i) => {
      o.position.set(x, y - Math.max(0, b.min.y) * k * s, z); o.rotation.set(0, giro, 0); o.scale.setScalar(k * s); o.updateMatrix();
      im.setMatrixAt(i, mo.multiplyMatrices(o.matrix, m.matrixWorld));
    });
    scene.add(im); n++;
  });
  return n;
}

// ctx: { distToRoads, nearFootprint, arvores } vindos de cidade.js (as mesmas regras do bosque; arvores = posições já plantadas)
export function construirFloraCorredor(scene, ctx) {
  const r = D.roads.find(x => x.id === ESTRADA); if (!r) return;
  const livre = (x, z, folga) => ctx.distToRoads(x, z) >= folga && !ctx.nearFootprint(x, z, 2) && riverDist(x, z) > 4 && slopeAt(x, z) < .5
    && Math.hypot(x - SAIDA[0], z - SAIDA[1]) > LIVRE_SAIDA
    && [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([dx, dz]) => canStand(x + dx, z + dz))
    && !ctx.arvores.some(([ax, az]) => Math.hypot(ax - x, az - z) < 2.8);
  const cip = [], arb = [], todos = ctx.arvores.slice();
  for (let i = 0; i < r.points.length - 1; i++) {
    const [x0, z0] = r.points[i], [x1, z1] = r.points[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    // cipreste: de ~14 em 14 u, um de cada lado, a 3,8–4,8 u da borda do leito (a câmera segue Nikos por perto: nada de copa colada na estrada)
    for (let t = 6 + i * 3; t < L - 2; t += 14) for (const lado of [-1, 1]) {
      if (hash2(t + i, lado) < .2) continue;
      const off = r.width / 2 + 3.8 + hash2(lado, t) * 1, p = t + (hash2(t, lado * 3) - .5) * 5;
      const x = x0 + ux * p - uz * off * lado, z = z0 + uz * p + ux * off * lado;
      if (livre(x, z, 3.2) && !todos.some(([ax, az]) => Math.hypot(ax - x, az - z) < 2.8)) { cip.push([x, z, .9 + hash2(x, z) * .3, hash2(z, x) * 6.28]); todos.push([x, z]); }
    }
    // arbusto: grupos de 2–3 a cada ~6,5 u, nas margens, mais perto do leito que o cipreste
    for (let t = 3; t < L - 1; t += 6.5) for (const lado of [-1, 1]) {
      if (hash2(t * 1.7 + i, lado + 5) < .35) continue;
      const cx = x0 + ux * t - uz * (r.width / 2 + 2.4 + hash2(lado, t + 9) * 2.5) * lado, cz = z0 + uz * t + ux * (r.width / 2 + 2.4 + hash2(lado, t + 9) * 2.5) * lado;
      for (let k = 0; k < 2 + (hash2(cx, cz) > .5 ? 1 : 0); k++) {
        const x = cx + (hash2(cx + k, cz) - .5) * 3, z = cz + (hash2(cz + k, cx) - .5) * 3;
        if (livre(x, z, 2.0) && !todos.some(([ax, az]) => Math.hypot(ax - x, az - z) < 1.4)) { arb.push([x, z, .8 + hash2(x, z) * .5, hash2(z, x) * 6.28]); todos.push([x, z]); }
      }
    }
  }
  FLORA.cipreste = cip.length; FLORA.arbusto = arb.length; FLORA.pontos = { cip, arb };
  const base = 'modelos/0ad/';
  Promise.all([
    cip.length ? carregar(base + 'flora-trees-mediterranean-cypress.glb').then(g => plantar(scene, g, cip, ALVO_CIPRESTE, 0x4a6a38)) : 0,
    arb.length ? carregar(base + 'flora-bushes-medit-scrub-01.glb').then(g => plantar(scene, g, arb, ALVO_ARBUSTO, 0x5f7a3f)) : 0
  ]).then(() => { FLORA.pronto = true; }).catch(e => console.warn('Flora do corredor não carregada:', e && e.message));
}
