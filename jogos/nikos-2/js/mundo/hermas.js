// Hermas da Ágora: pilares de pedra com cabeça barbada de Hermes. Nove em fila, viradas para o sul (a ágora), e, desde a prancha
// "Hermas e Limites Atenienses" (D-101), outras onze dos dois lados do caminho da entrada noroeste, viradas para a rua, entre elas
// um grupo de três sobre uma base comum (as hermas de Címon). Do Nikos 1.0 ("Hermas"): traços ampliados, cabelo em cachos, olhos,
// sobrancelhas, nariz, bigode, orelhas e barba, para serem reconhecíveis na terceira pessoa. A posição de cada uma é do jogo.
// Duas malhas: as hermas inteiras e as quebradas (o "Mistério das hermas", agora-atividades.js).
import { LOC } from './planta.js';
import { groundY, addCirc, addOBB } from './colisao.js';
import { Batch } from './geometria.js';

const LESTE = Math.PI / 2, OESTE = -Math.PI / 2;   // para onde o rosto aponta
const FILA = 9, BASE_CIMON = .34;
// [x, z, giro, altura da base comum]
const NO_CAMINHO = [
  ...[-74.4, -69.4, -67, -64.6, -62.2].map(z => [-57.6, z, LESTE, 0]),       // lado oeste da rua
  ...[-74.4, -73.1, -71.8].map(z => [-50.4, z, OESTE, BASE_CIMON]),          // o grupo de três
  [-50.2, -62.6, OESTE, 0], [-48.9, -59.4, OESTE, 0], [-46, -55.6, OESTE, 0]   // lado leste, descendo para a praça
];
export const HERMAS = { n: FILA + NO_CAMINHO.length, passo: 1.55, inteiras: null, quebradas: null };
export const posicaoDaHerma = i => i < FILA ? [LOC.herms.x + 2 + (i - 4) * HERMAS.passo, LOC.herms.z + .4] : NO_CAMINHO[i - FILA].slice(0, 2);

export function construirHermas(scene) {
  const PEDRA = 0xe9dfce, CABELO = 0xb5a58b, OLHO = 0xd1bfa2, SOMBRA = 0x625544, base = 0x9a9488;
  const cabeca = new THREE.SphereGeometry(.35, 14, 10), barba = new THREE.SphereGeometry(.285, 14, 10), nariz = new THREE.ConeGeometry(.087, .24, 8), cacho = new THREE.SphereGeometry(.085, 6, 4);
  const orelha = new THREE.SphereGeometry(.068, 8, 6), olho = new THREE.SphereGeometry(.052, 10, 8), pupila = new THREE.SphereGeometry(.023, 8, 6), frag = new THREE.DodecahedronGeometry(.09, 0);
  const inteiras = new Batch(), quebradas = new Batch();
  for (let i = 0; i < HERMAS.n; i++) {
    const [x, z] = posicaoDaHerma(i), [, , giro = 0, alto = 0] = NO_CAMINHO[i - FILA] || [], y = groundY(x, z) + alto, partes = [];   // [geometria|caixa, cor, dx, dy, dz, opções, é cabeça?]
    const caixa = (w, h, d, hex, dy, dz = 0, cab = false, rz = 0) => partes.push(['box', [w, h, d], hex, 0, dy, dz, { rz }, cab]);
    const esf = (g, hex, dx, dy, dz, o = {}, cab = true) => partes.push(['g', g, hex, dx, dy, dz, o, cab]);
    caixa(.72, .2, .63, base, .1); caixa(.48, 1.47, .42, PEDRA, .9 - .1 + .1); caixa(.64, .11, .54, PEDRA, 1.61);
    esf(cabeca, PEDRA, 0, 1.94, .055, { sx: .96, sy: 1.1, sz: .97 }); esf(barba, CABELO, 0, 1.735, .275, { sx: .88, sy: .84, sz: .78 });
    caixa(.28, .055, .06, CABELO, 1.805, .376, true);
    esf(nariz, PEDRA, 0, 1.92, .404, { rx: Math.PI / 2 });
    for (const s of [-1, 1]) {
      esf(olho, OLHO, s * .145, 1.995, .36, { sy: .64, sz: .46 }); esf(pupila, SOMBRA, s * .145, 1.993, .382);
      caixa(.155, .036, .05, CABELO, 2.075, .346, true, -s * .12); esf(orelha, PEDRA, s * .35, 1.93, .065, { sx: .45, sy: 1.2, sz: .9 });
    }
    for (let k = 0; k < 13; k++) { const a = Math.PI * k / 12; esf(cacho, CABELO, Math.cos(a) * .285, 2.16 + Math.sin(a) * .11, .105); }
    for (let k = 0; k < 7; k++) { const a = (k - 3) * .35; esf(cacho, CABELO, Math.sin(a) * .21, 1.65 + Math.abs(k - 3) * .018, .34 - Math.abs(k - 3) * .02); }
    const roda = new THREE.Matrix4().makeRotationY(giro), local = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const poe = (B, quebrada) => {
      for (const [tipo, g, hex, dx, dy, dz, o, cab] of partes) {
        if (quebrada && dy > 1.68 && !(i % 3 === 2 && dz <= .2)) continue;   // a cabeça some (em uma de cada três, só a metade da frente)
        const { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = o;
        local.compose(new THREE.Vector3(dx, dy, dz), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
        const geo = tipo === 'box' ? new THREE.BoxGeometry(g[0], g[1], g[2]) : g.clone();
        B.parte(geo.applyMatrix4(local).applyMatrix4(roda), hex, x, y, z);
      }
    };
    poe(inteiras, false); poe(quebradas, true);
    for (let k = 0; k < 3; k++) quebradas.parte(frag, PEDRA, x + Math.sin(giro) * (.55 + k * .15) + Math.cos(giro) * (.4 - k * .3), y - alto + .08, z + Math.cos(giro) * (.55 + k * .15) - Math.sin(giro) * (.4 - k * .3), { rx: i, ry: k, rz: i + k, sx: 1 + ((i + k) % 3) * .3, sy: 1 + ((i + k) % 3) * .3, sz: 1 + ((i + k) % 3) * .3 });
    addCirc(x, z, .45, 'herma');
  }
  // a base comum do grupo de três, com as linhas gravadas voltadas para a rua (riscos: não imitam um texto)
  const gy = groundY(-50.4, -73.1);
  for (const B of [inteiras, quebradas]) {
    B.parte(new THREE.BoxGeometry(.9, BASE_CIMON, 3.5), base, -50.4, gy + BASE_CIMON / 2, -73.1);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) B.parte(new THREE.BoxGeometry(.012, .035, .24 - (k * 7 + i) % 3 * .04), SOMBRA, -50.857, gy + .25 - i * .075, -74.55 + k * .36);
  }
  addOBB(-50.4, -73.1, .45, 1.75, 0, 'herma-base');
  HERMAS.inteiras = inteiras.mesh(); HERMAS.quebradas = quebradas.mesh(); HERMAS.quebradas.visible = false;
  scene.add(HERMAS.inteiras, HERMAS.quebradas);
}
export function quebrarHermas(sim) { HERMAS.inteiras.visible = !sim; HERMAS.quebradas.visible = !!sim; }
