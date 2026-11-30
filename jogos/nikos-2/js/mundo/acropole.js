// Acrópole da missão de Atena: a oliveira sagrada no Pandroseion (a Planta C reserva o lote "sacred_olive")
// e o interior do Partenon com a Atena Pártenos (do Nikos original, index.html, "DENTRO DO PARTENON").
// O interior fica dentro do volume do Partenon da Planta C: de dentro, as faces da caixa não aparecem.
import { LOC } from './planta.js';
import { footprintBase } from './cidade.js';
import { addCirc } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB } from '../motor/assets.js';
import { luzes } from '../motor/cena.js';
import { criarFigura } from '../personagens/figura.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
export const ACROPOLE = { oliveira: [0, 0], porta: [0, 0], interior: null };

export function construirAcropole(scene) {
  construirOliveira(scene);
  construirInterior(scene);
}

/* ---------- a oliveira sagrada, cercada (só se observa: não se colhe nela) ---------- */
function construirOliveira(scene) {
  const L = LOC.sacred_olive, y = footprintBase(L.x, L.z, 6, 6).hi, B = new Batch();
  ACROPOLE.oliveira = [L.x, L.z];
  const tronco = new THREE.CylinderGeometry(.14, .24, 2.2, 7), poste = new THREE.BoxGeometry(.1, .5, .1);
  for (let i = 0; i < 3; i++) B.parte(tronco, 0x6b5a46, L.x + (i - 1) * .18, y + 1.1, L.z + (i % 2) * .15, { rz: (i - 1) * .22 });
  for (const [x, yy, z, r, c] of [[0, 2.6, 0, 1.3, 0x7d8a5a], [.9, 2.3, .3, .9, 0x9aa274], [-.8, 2.4, -.2, 1, 0x9aa274], [.2, 3.1, -.5, .8, 0x7d8a5a]])
    B.parte(new THREE.DodecahedronGeometry(r, 0), c, L.x + x, y + yy, L.z + z, { sy: .7 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; B.parte(poste, 0x8a6a48, L.x + Math.cos(a) * 1.4, y + .25, L.z + Math.sin(a) * 1.4); }
  scene.add(B.mesh());
  addCirc(L.x, L.z, 1.6, 'sacred_olive');
}

/* ---------- dentro do Partenon ---------- */
const D = 20.4, W = 9.8, FL = 1.2, CH = 8.06, TOP = FL + CH;
const CX = 4;   // a cela fica a leste do centro do Partenon (porta a leste)

function construirInterior(scene) {
  const L = LOC.parthenon, b = footprintBase(L.x, L.z, 44, 19);
  const g = new THREE.Group(); g.visible = false;
  g.position.set(L.x + CX, b.hi + 1.4 - FL + .01, L.z); scene.add(g);
  ACROPOLE.porta = [L.x + 22 + 3, L.z];   // diante da fachada leste, fora do pódio
  const wallM = new THREE.MeshStandardMaterial({ color: 0x5e5240, roughness: .9, side: THREE.DoubleSide });
  const floorM = new THREE.MeshStandardMaterial({ color: 0x6e6452, roughness: .45, metalness: .1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b04a, metalness: .85, roughness: .28 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf1e2c4, roughness: .38 });
  const darkGold = new THREE.MeshStandardMaterial({ color: 0xb5862e, metalness: .8, roughness: .35 });
  const add = (m, x, y, z, par = g) => { m.position.set(x, y, z); par.add(m); return m; };
  add(new THREE.Mesh(new THREE.PlaneGeometry(D, W).rotateX(-Math.PI / 2), floorM), 0, FL + .01, 0);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.PlaneGeometry(D, CH), wallM), 0, FL + CH / 2, s * W / 2);
    add(new THREE.Mesh(new THREE.PlaneGeometry(W, CH).rotateY(Math.PI / 2), wallM), s * D / 2, FL + CH / 2, 0);
  }
  // teto de caixotões, azul com estrelas douradas
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#1d3a7a'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#c9a24a'; c.lineWidth = 3;
  for (let x = 0; x < 256; x += 32) for (let y = 0; y < 128; y += 32) { c.strokeRect(x + 2, y + 2, 28, 28); c.fillStyle = '#e3c060'; c.beginPath(); c.arc(x + 16, y + 16, 3, 0, 7); c.fill(); }
  const ceil = new THREE.CanvasTexture(cv); ceil.wrapS = ceil.wrapT = THREE.RepeatWrapping; ceil.repeat.set(6, 3);
  add(new THREE.Mesh(new THREE.PlaneGeometry(D, W).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: ceil, roughness: .8, color: 0x6a6a6a })), 0, TOP - .02, 0);
  // colunata interna de dois andares, em U em volta da estátua
  const colGeo = new THREE.CylinderGeometry(.24, .28, 3.8, 12), colGeo2 = new THREE.CylinderGeometry(.18, .22, 3.4, 12), capGeo = new THREE.BoxGeometry(.7, .16, .7);
  const colM = new THREE.MeshStandardMaterial({ color: 0x8f8670, roughness: .6 });
  const cols = []; for (let i = 0; i < 8; i++) { const x = -8.6 + i * 2.2; for (const s of [-1, 1]) cols.push([x, s * 3.4]); } for (const z of [-2.2, 0, 2.2]) cols.push([-8.6, z]);
  for (const [x, z] of cols) { add(new THREE.Mesh(colGeo, colM), x, FL + 1.9, z); add(new THREE.Mesh(capGeo, colM), x, FL + 3.88, z); add(new THREE.Mesh(colGeo2, colM), x, FL + 5.66, z); }
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(17.6, .3, .6), colM), -.9, FL + 3.95, s * 3.4);
  // espelho d'água raso diante da estátua
  add(new THREE.Mesh(new THREE.BoxGeometry(5.2, .06, 4.2), new THREE.MeshStandardMaterial({ color: 0x1c2f3a, metalness: .6, roughness: .08 })), -2.2, FL + .02, 0);
  const borda = new THREE.MeshStandardMaterial({ color: 0x2a2420 });
  for (const z of [2.2, -2.2]) add(new THREE.Mesh(new THREE.BoxGeometry(5.6, .14, .2), borda), -2.2, FL + .07, z);
  // ----- a estátua (versão simples; troca pela escaneada quando o GLB carrega) -----
  const st = new THREE.Group(); st.position.set(-6.4, FL, 0); st.rotation.y = Math.PI / 2; g.add(st);   // olha para a porta (leste)
  const S = (geo, mat, x, y, z, par = st) => add(new THREE.Mesh(geo, mat), x, y, z, par);
  S(new THREE.BoxGeometry(3.4, 1.1, 2.4), new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: .5 }), 0, .55, 0);
  S(new THREE.BoxGeometry(3.42, .32, 2.42), gold, 0, .86, 0);
  const B = 1.1;
  const prof = [[1.05, 0], [1.0, .6], [.85, 1.8], [.72, 2.9], [.62, 3.5], [.66, 3.95], [.58, 4.25], [.32, 4.45]].map(([r, y]) => new THREE.Vector2(r, y));
  S(new THREE.LatheGeometry(prof, 36), gold, 0, B, 0).scale.z = .78;
  const fold = new THREE.CylinderGeometry(.05, .07, 2.8, 6); for (let i = 0; i < 14; i++) { const a = -1.1 + i * .17; S(fold, darkGold, Math.sin(a) * .95, B + 1.4, Math.cos(a) * .74); }
  S(new THREE.SphereGeometry(.62, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .5, .82), darkGold, 0, B + 3.9, 0);
  S(new THREE.CircleGeometry(.16, 16), ivory, 0, B + 3.95, .53);
  S(new THREE.CylinderGeometry(.17, .2, .35, 12), ivory, 0, B + 4.55, 0);
  S(new THREE.SphereGeometry(.34, 20, 16).scale(.9, 1.12, .95), ivory, 0, B + 4.95, .02);
  S(new THREE.SphereGeometry(.38, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), gold, 0, B + 5.05, -.02);
  S(new THREE.BoxGeometry(.05, .28, .7), gold, 0, B + 5.25, 0).rotation.x = .1;
  const ra = S(new THREE.CylinderGeometry(.13, .15, 1.5, 10), ivory, .72, B + 3.55, .55); ra.rotation.x = Math.PI / 2.4; ra.rotation.z = -.25;
  S(new THREE.CylinderGeometry(.12, .14, 3.0, 10), new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: .5 }), .9, B + 1.65, 1.25);   // coluna sob a mão
  const nike = new THREE.Group(); nike.position.set(.86, B + 3.45, 1.25); st.add(nike);   // a Nice, a Vitória alada
  S(new THREE.ConeGeometry(.13, .5, 10), gold, 0, .25, 0, nike); S(new THREE.SphereGeometry(.07, 8, 6), ivory, 0, .56, 0, nike);
  for (const s of [-1, 1]) { const w = S(new THREE.PlaneGeometry(.38, .22), new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: .8, roughness: .3, side: THREE.DoubleSide }), s * .18, .4, -.06, nike); w.rotation.z = s * .5; w.rotation.y = s * .4; }
  S(new THREE.CylinderGeometry(.13, .15, 1.4, 10), ivory, -.78, B + 3.4, .1).rotation.z = .35;
  const escudo = S(new THREE.CylinderGeometry(1.35, 1.35, .12, 32), gold, -1.55, B + 1.45, .1); escudo.rotation.z = Math.PI / 2; escudo.rotation.y = .25;
  S(new THREE.TorusGeometry(1.2, .06, 6, 32), darkGold, -1.62, B + 1.45, .1).rotation.y = Math.PI / 2 + .25;
  S(new THREE.TorusKnotGeometry(.32, .08, 64, 8, 2, 3), new THREE.MeshStandardMaterial({ color: 0x4f6b3a, roughness: .5, metalness: .2 }), -.95, B + .55, .25).scale.y = .6;
  S(new THREE.CylinderGeometry(.04, .04, 6.4, 8), gold, -1.1, B + 3.2, -.35).rotation.z = .1;
  // lamparinas e duas luzes quentes, ligadas só com Nikos lá dentro
  const lampM = new THREE.MeshBasicMaterial({ color: 0xffb040 }), pe = lam(0x7a5a3a), lamps = [];
  for (const [x, z] of [[-3.8, 1.6], [-3.8, -1.6], [1, 2.6], [1, -2.6], [5, 2.6], [5, -2.6]]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .08, .9, 8), pe), x, FL + .45, z);
    lamps.push(add(new THREE.Mesh(new THREE.ConeGeometry(.06, .18, 6), lampM), x, FL + 1.0, z));
  }
  const L1 = new THREE.PointLight(0xffa860, 0, 30, 1.3); L1.position.set(-2, FL + 2.6, 0); g.add(L1);
  const L2 = new THREE.PointLight(0xffc890, 0, 22, 1.8); L2.position.set(3, FL + 4, 0); g.add(L2);
  // o guarda do templo
  const guarda = criarFigura({ tunic: 0x7a2f2f, himation: 0xcfc0a0, beard: true, hair: 0x6a6a64 });
  guarda.g.position.set(6.6, FL, -3); guarda.g.rotation.y = -Math.PI / 2 - .4; g.add(guarda.g);
  ACROPOLE.interior = { g, st, L1, L2, lamps, guarda, glb: false, antes: null };
}

// ponto do interior (coordenadas locais do original) → mundo
export function pontoInterior(lx, ly, lz) { const I = ACROPOLE.interior; I.g.updateMatrixWorld(true); return I.g.localToWorld(new THREE.Vector3(lx, ly, lz)); }

// troca a estátua simples pela escaneada (Atena Varvakeion, Scan-the-World, CC BY-NC-SA 4.0). Só carrega quando a missão chega lá.
const parteDaAtena = (x, y, z) => {
  if (y < 14.6) return 2;                                   // base de pedra
  if (x < 10.5 && y < 75) return 3;                         // coluna sob a mão direita
  if (y > 96.5 && y < 110 && x > 20.5 && x < 31.5 && z > -21.5) return 1;   // rosto
  if (y > 91 && y < 97.5 && x > 21.5 && x < 30.5 && z > -26) return 1;      // pescoço
  if (y > 76 && y < 91.5 && x > 11.5 && x < 19.5) return 1;                 // braço direito (segura a Nice)
  if (y > 67 && y < 91 && x > 33.5 && x < 43.5 && z > -30) return 1;        // braço esquerdo (sobre o escudo)
  return 0;
};
export function prepararEstatua() {
  const I = ACROPOLE.interior; if (I.glb) return; I.glb = true;
  carregarGLB('estatuas/athena-varvakeion.glb').then(gl => {
    const src = gl.scene.getObjectByProperty('isMesh', true); if (!src) return;
    const gg = src.geometry.index ? src.geometry.toNonIndexed() : src.geometry, p = gg.attributes.position.array, parts = [[], [], [], []];
    for (let i = 0; i < p.length; i += 9) { const a = parts[parteDaAtena((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3)]; for (let k = 0; k < 9; k++) a.push(p[i + k]); }
    const mats = [new THREE.MeshStandardMaterial({ color: 0xe2b04a, metalness: .85, roughness: .28 }), new THREE.MeshStandardMaterial({ color: 0xd6bf98, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0x2c2c32, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: .5 })];
    const sc = 7.6 / 125, real = new THREE.Group(); real.scale.setScalar(sc); real.position.set(-26.36 * sc, 0, 24.9 * sc);
    parts.forEach((a, i) => { if (!a.length) return; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); bg.computeVertexNormals(); real.add(new THREE.Mesh(bg, mats[i])); });
    I.st.children.forEach(c => { c.visible = false; }); I.st.add(real);
  }).catch(e => { I.glb = false; console.warn('Atena escaneada não carregou; fica a versão simples.', e && e.message); });
}

// liga/desliga o interior: a luz do dia baixa e as lamparinas acendem
export function mostrarInterior(on) {
  const I = ACROPOLE.interior; I.g.visible = on;
  if (on) { I.antes = [luzes.hemi.intensity, luzes.sol.intensity]; luzes.hemi.intensity = .32; luzes.sol.intensity = .08; }
  else if (I.antes) { [luzes.hemi.intensity, luzes.sol.intensity] = I.antes; I.antes = null; I.L1.intensity = I.L2.intensity = 0; }
}
export function interiorVisivel() { return !!(ACROPOLE.interior && ACROPOLE.interior.g.visible); }

export function atualizarAcropole(dt, t) {
  const I = ACROPOLE.interior; if (!I || !I.g.visible) return;
  const k = 1 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .03;
  I.L1.intensity = 3.2 * k; I.L2.intensity = 2.2 * k;
  I.lamps.forEach((l, i) => { l.scale.y = 1 + Math.sin(t * 11 + i) * .2; });
  I.guarda.anim(dt, 0);
}
