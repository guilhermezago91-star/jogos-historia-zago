// Moradores das casas abertas à visita (D-152): gente trabalhando nos cômodos e pátios. Usa as figuras do jogo; ninguém abre diálogo.
import { VISITAS } from './casas-visita.js';
import { addCirc } from './colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc, permitirCorte } from '../personagens/npcs.js';

export const MORADORES = [];
const A = 0xc79a74, B = 0xb4865f, C = 0xa87650, PRETO = 0x2e2018, CASTANHO = 0x4a3424;
const dois = (a, k, v) => (f, t) => { const s = Math.sin(t * v) * k; f.arms[0].rotation.x = a + s; f.arms[1].rotation.x = a - s; };
const tecer = dois(-1.25, .2, 1.3), mexer = (f, t) => { f.arms[1].rotation.x = -.95; f.arms[1].rotation.z = Math.sin(t * 2.2) * .16; };
// casa, x, z, olhar (x, z) nas medidas do lote (frente em +z), aparência, tarefa, extras { chao, senta, escala }
const LISTA = [
  ['v_popular', -1.12, -.62, [-1.72, -.62], { dress: true, tunic: 0xa8865c, skin: B, hair: PRETO }, tecer],
  ['v_popular', 1.35, .5, [0, .9], { tunic: 0x8a7a62, beard: true, skin: C, hair: 0x9a948a }, null, { senta: .41 }],
  ['v_artesao', -2.0, 3.2, [-2.7, 3.2], { short: true, beard: true, tunic: 0x8a6f55, skin: C, hair: PRETO }, dois(-.85, .1, 2.4)],
  ['v_artesao', -2.3, -.1, [-2.95, -.1], { dress: true, tunic: 0x76764f, skin: B, hair: CASTANHO }, mexer],
  ['v_media', -2.7, 2.26, [-2.7, 2.9], { dress: true, tunic: 0x9a8a6c, skin: C, hair: PRETO }, mexer],
  ['v_media', -.45, -2.84, [-.45, -3.42], { dress: true, tunic: 0xd8c6a4, skin: A, hair: CASTANHO }, tecer, { chao: .5 }],
  ['v_simao', -1.4, 2.0, [-1.95, 2.0], { short: true, beard: true, tunic: 0x7a5a3c, skin: B, hair: 0x6a5a4a }, dois(-.95, .14, 3.1), { senta: .41 }],
  ['v_rica', -3.72, 3.7, [-4.4, 3.7], { dress: true, tunic: 0x8a7a62, skin: C, hair: PRETO }, mexer],
  ['v_rica', 2.2, -4.76, [2.2, -5.35], { dress: true, tunic: 0x9a4f36, skin: A, hair: CASTANHO }, tecer],
  ['v_rica', -.95, -5.1, [-.95, -4], { tunic: 0xe9e1cf, himation: 0x58627a, beard: true, skin: A, hair: CASTANHO }, null, { senta: .54 }],
  ['v_loja', .5, 2.3, [-.4, 2.3], { tunic: 0x985c44, beard: true, skin: B, hair: PRETO }, (f, t) => { f.arms[0].rotation.x = -.5 - Math.max(0, Math.sin(t * .7)) * .3; }],
  ['v_sobrado', .84, .95, [1.45, .95], { dress: true, tunic: 0xb9896a, skin: B, hair: PRETO }, mexer],
  ['v_patio', 1.4, -2.5, [1.3, -3.02], { dress: true, tunic: 0xe4dac4, skin: A, hair: PRETO }, tecer, { raio: .1 }],
  ['v_patio', .2, 2.8, [1.4, 3.1], { short: true, tunic: 0xcfc0a0, skin: B, hair: CASTANHO }, null, { escala: .72 }]
];

export function construirMoradores(scene) {
  for (const [casa, x, z, olhar, aparencia, tarefa, { chao = .2, senta = 0, escala = 1, raio = .24 } = {}] of LISTA) {
    const v = VISITAS.find(q => q.id === casa); if (!v || !v.e) continue;
    const c = Math.cos(v.rot), s = Math.sin(v.rot), M = (a, b) => [v.x + a * c + b * s, v.z - a * s + b * c], [px, pz] = M(x, z), [ox, oz] = M(...olhar);
    const f = criarFigura(aparencia); f.g.name = 'morador de ' + casa; f.casa = casa; f.x = px; f.z = pz; f.longe = 26;
    f.g.position.set(px, v.cota + .055 + chao + (senta ? senta - .72 : 0), pz); f.g.rotation.y = Math.atan2(ox - px, oz - pz); f.g.scale.setScalar(escala);
    if (senta) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); }
    if (aparencia.dress) { const k = new THREE.Mesh(new THREE.SphereGeometry(.078, 10, 8), new THREE.MeshLambertMaterial({ color: aparencia.hair })); k.position.set(0, 1.73, -.135); f.g.add(k); f.headItems.push(k); }   // coque
    if (tarefa) f.tarefa = t => tarefa(f, t);
    scene.add(f.g); registrarNpc(f); MORADORES.push(f); if (!senta) addCirc(px, pz, raio * escala, 'morador');
  }
}
let falta = true;
export function atualizarMoradores() { if (falta && MORADORES.length) falta = MORADORES.some(f => !permitirCorte(f) && !f.cortavel); }
