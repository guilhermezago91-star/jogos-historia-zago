// Hermas da Ágora: nove pilares de pedra com cabeça barbada de Hermes, em fila, viradas para o sul (a ágora). Do Nikos 1.0 ("Hermas"):
// traços ampliados, cabelo em cachos, olhos, sobrancelhas, nariz, bigode, orelhas e barba, para serem reconhecíveis na terceira pessoa.
// Antes eram três; o original tinha nove (Fase 7.4). A fila fica ao longo do lote "herms" da Planta C (que a Planta chama de 3 × 3: a fila o
// ultrapassa, sem tocar a rua nem as estoas). Duas malhas: as hermas inteiras e as quebradas (o "Mistério das hermas", agora-atividades.js).
import { LOC } from './planta.js';
import { groundY, addCirc } from './colisao.js';
import { Batch } from './geometria.js';

export const HERMAS = { n: 9, passo: 1.55, inteiras: null, quebradas: null };
export const posicaoDaHerma = i => [LOC.herms.x + 2 + (i - 4) * HERMAS.passo, LOC.herms.z + .4];

export function construirHermas(scene) {
  const PEDRA = 0xe9dfce, CABELO = 0xb5a58b, OLHO = 0xd1bfa2, SOMBRA = 0x625544, base = 0x9a9488;
  const cabeca = new THREE.SphereGeometry(.35, 18, 14), barba = new THREE.SphereGeometry(.285, 14, 10), nariz = new THREE.ConeGeometry(.087, .24, 8), cacho = new THREE.SphereGeometry(.085, 8, 6);
  const orelha = new THREE.SphereGeometry(.068, 8, 6), olho = new THREE.SphereGeometry(.052, 10, 8), pupila = new THREE.SphereGeometry(.023, 8, 6), frag = new THREE.DodecahedronGeometry(.09, 0);
  const inteiras = new Batch(), quebradas = new Batch();
  for (let i = 0; i < HERMAS.n; i++) {
    const [x, z] = posicaoDaHerma(i), y = groundY(x, z), partes = [];   // [geometria|caixa, cor, dx, dy, dz, opções, é cabeça?]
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
    const poe = (B, quebrada) => {
      for (const [tipo, g, hex, dx, dy, dz, o, cab] of partes) {
        if (quebrada && dy > 1.68 && !(i % 3 === 2 && dz <= .2)) continue;   // a cabeça some (em uma de cada três, só a metade da frente)
        if (tipo === 'box') B.parte(new THREE.BoxGeometry(g[0], g[1], g[2]), hex, x + dx, y + dy, z + dz, { rz: o.rz || 0 });
        else B.parte(g, hex, x + dx, y + dy, z + dz, o);
      }
    };
    poe(inteiras, false); poe(quebradas, true);
    for (let k = 0; k < 3; k++) quebradas.parte(frag, PEDRA, x + .4 - k * .3, y + .08, z + .55 + k * .15, { rx: i, ry: k, rz: i + k, sx: 1 + ((i + k) % 3) * .3, sy: 1 + ((i + k) % 3) * .3, sz: 1 + ((i + k) % 3) * .3 });
    addCirc(x, z, .45, 'herma');
  }
  HERMAS.inteiras = inteiras.mesh(); HERMAS.quebradas = quebradas.mesh(); HERMAS.quebradas.visible = false;
  scene.add(HERMAS.inteiras, HERMAS.quebradas);
}
export function quebrarHermas(sim) { HERMAS.inteiras.visible = !sim; HERMAS.quebradas.visible = !!sim; }
