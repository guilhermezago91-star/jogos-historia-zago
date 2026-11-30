// Hermas no lote "herms" da Planta C: pilares de pedra com cabeça barbada de Hermes (do Nikos original, index.html,
// "Hermas"), sobre a base baixa que cidade.js desenha. Viradas para o sul, para a ágora. O colisor é o do lote.
import { LOC } from './planta.js';
import { footprintBase } from './cidade.js';
import { Batch } from './geometria.js';

export function construirHermas(scene) {
  const L = LOC.herms, y = footprintBase(L.x, L.z, 3, 3).hi + .25, B = new Batch();
  const PEDRA = 0xe9dfce, CABELO = 0xb5a58b, OLHO = 0xd1bfa2, SOMBRA = 0x625544;
  const cabeca = new THREE.SphereGeometry(.35, 18, 14), barba = new THREE.SphereGeometry(.285, 14, 10), nariz = new THREE.ConeGeometry(.087, .24, 8);
  const pilar = new THREE.BoxGeometry(.48, 1.47, .42), topo = new THREE.BoxGeometry(.64, .11, .54), olho = new THREE.SphereGeometry(.052, 10, 8), pupila = new THREE.SphereGeometry(.023, 8, 6);
  for (const dx of [-1.05, 0, 1.05]) {
    const x = L.x + dx, z = L.z + .4;
    B.parte(pilar, PEDRA, x, y + .74, z); B.parte(topo, PEDRA, x, y + 1.53, z);
    B.parte(cabeca, PEDRA, x, y + 1.86, z + .055, { sx: .96, sy: 1.1, sz: .97 });
    B.parte(barba, CABELO, x, y + 1.655, z + .275, { sx: .88, sy: .84, sz: .78 });
    B.parte(nariz, PEDRA, x, y + 1.84, z + .404, { rx: Math.PI / 2 });
    for (const sx of [-1, 1]) { B.parte(olho, OLHO, x + sx * .145, y + 1.915, z + .36, { sy: .64, sz: .46 }); B.parte(pupila, SOMBRA, x + sx * .145, y + 1.913, z + .382); }
  }
  scene.add(B.mesh());
}
