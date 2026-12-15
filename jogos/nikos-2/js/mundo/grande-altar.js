// Grande Altar de Atena (D-114), pela prancha 03_Acropole_Culto_a_Atena.png: degrau, três fiadas de blocos, borda saliente, leito de cinzas afundado e guirlanda.
// Lugar e colisão são os de antes (D-041). A forma é hipótese: do altar de 415 a.C. só se conhece o lugar aproximado.
import { hash2 } from '../util.js';
import { novaObra } from './agora-obra.js';

const TONS = [0xe6d9bf, 0xd9c9aa, 0xeee3cc, 0xd0c0a2, 0xe2d2b4], JUNTA = 0x6f6350;
export const BRASAS = 1.36;   // altura do leito de cinzas sobre o chão

// volta de blocos com juntas desencontradas, sobre um miolo escuro; o topo fica aberto se "vao" vier (a borda)
function volta(O, x, y, z, w, h, d, esp, nx, nz, k) {
  const pedra = (px, pz, a, b, i) => O.box('reboco', px, y, pz, a - .04, h - .03, b - .04, TONS[Math.floor(hash2(i + k * 7, k + 2) * 5)]);
  for (const s of [-1, 1]) {
    const corte = (n, L, f) => { const m = k % 2 ? L / n / 2 : 0; let u = -L / 2, i = 0; while (u < L / 2 - .01) { const v = Math.min(L / 2, u + (i === 0 && m ? m : L / n)); f((u + v) / 2, v - u, i++); u = v; } };
    corte(nx, w, (c, t, i) => pedra(x + c, z + s * (d - esp) / 2, t, esp, i + s * 10));
    corte(nz, d - 2 * esp, (c, t, i) => pedra(x + s * (w - esp) / 2, z + c, esp, t, i + s * 20));
  }
}

export function montarGrandeAltar(scene, x, Y, z) {
  const O = novaObra();
  O.box('reboco', x, Y - .3, z, 6.9, .5, 4.5, JUNTA); volta(O, x, Y - .3, z, 7, .56, 4.6, .9, 6, 2, 0);       // degrau: a pedra de baixo entra na rocha
  O.box('reboco', x, Y, z, 5.75, 1.2, 3.35, JUNTA);
  for (let i = 0; i < 3; i++) volta(O, x, Y + .26 + i * .33, z, 5.84, .33, 3.44, .5, 5, 2, i + 1);             // três fiadas
  volta(O, x, Y + 1.25, z, 6.2, .3, 3.8, .62, 5, 2, 5);                                                        // borda saliente
  const cinza = new THREE.PlaneGeometry(5.0, 2.6, 22, 12).rotateX(-Math.PI / 2), p = cinza.attributes.position;  // cinzas amontoadas no meio
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i), m = Math.max(0, 1 - Math.hypot(a / 2.3, b / 1.15)); p.setY(i, m * .13 + (hash2(a * 3, b * 3) - .5) * .05); }
  cinza.computeVertexNormals(); O.parte('liso', cinza, 0x6d6761, x, Y + BRASAS - .02, z);
  for (let i = 0; i < 60; i++) {                                                                                // carvões e cinza clara
    const a = i * 2.39996, r = Math.sqrt(i / 60);
    O.parte('liso', new THREE.DodecahedronGeometry(.05 + hash2(i, 7) * .06, 0), [0x2c2725, 0x8f8982, 0x4a4440, 0x39322e][i % 4], x + Math.cos(a) * r * 2.1, Y + BRASAS + .03 + (1 - r) * .1, z + Math.sin(a) * r * 1.05, { sy: .55, ry: a });
  }
  [[-.7, .1, .3], [.6, -.15, -.5], [.05, .22, 1.2], [-.2, -.2, -.25], [1.0, .25, .9], [-1.15, -.1, 1.1]].forEach(([a, b, g], i) =>   // lenha
    O.parte('liso', new THREE.CylinderGeometry(.07, .085, 1.15, 7), i % 2 ? 0x33281f : 0x4d3926, x + a, Y + BRASAS + .17 + (i % 3) * .05, z + b, { rz: Math.PI / 2, ry: g }));
  // guirlanda de folhas: duas curvas no lado comprido do sul e uma no leste, com as pontas caídas (os dois lados que se veem do caminho)
  const folha = new THREE.OctahedronGeometry(.085, 0), ramo = (f, n, k) => { for (let i = 0; i <= n; i++) for (let j = 0; j < 7; j++) {
    const [a, b, c] = f(i / n), q = hash2(i * 7 + j, k), s = .75 + q * .5, flor = q > .95;
    O.parte('liso', folha, flor ? 0xe9d9a8 : [0x4f6b33, 0x5f7d3c, 0x3f5729][(i + j) % 3], a + (hash2(i, j + k) - .5) * .12, b + (hash2(i + 9, j * 3 + k) - .5) * .17, c + (hash2(j, i + k) - .5) * .12, flor ? { sx: .6, sy: .6, sz: .6 } : { sx: s * 1.5, sy: s * .35, sz: s * .6, ry: q * 40, rz: (j - 3) * .35 });
  } };
  const zs = z + 1.80, xl = x + 3.0, curva = (u, c) => Y + 1.2 - c * (1 - (2 * u - 1) ** 2);
  for (const s of [-1, 1]) { ramo(u => [x + s * 1.32 - 1.3 + u * 2.6, curva(u, .46), zs], 22, s + 3); ramo(u => [x + s * 2.66, Y + 1.2 - u * .58, zs], 7, s + 9); ramo(u => [xl, Y + 1.2 - u * .58, z + s * 1.42], 7, s + 15); }
  ramo(u => [x, Y + 1.2 - u * .3, zs], 4, 21); ramo(u => [xl, curva(u, .44), z - 1.4 + u * 2.8], 23, 25);
  O.fechar(scene, 'grande-altar').forEach(m => { if (/reboco/.test(m.name)) { m.material.color.setRGB(1.02, 1.06, 1.2); m.material.emissive.setHex(0x2c2a27); } });   // calcário claro, como os templos em volta
}
