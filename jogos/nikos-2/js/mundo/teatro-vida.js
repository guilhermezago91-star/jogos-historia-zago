// Teatro de Dioniso em 415 a.C.: detalhes que faltavam (D-059). Complementa teatro.js sem mudar a arquibancada, a skené, as colisões nem a peça.
//   Do Nikos 1.0: as duas lamparinas diante da skené (lampAt(TEATRO.cx ± 5,6, ...), index.html ~4130).
//   Novo: oferendas no altar de Dioniso (bolos, coroa de hera e uma taça de vinho) e, fora da arquibancada, junto das entradas laterais,
//   uma vendedora de figos secos e nozes e um vendedor de vinho: a plateia comia e bebia durante o dia inteiro de espetáculos
//   (Filócoro, citado por Ateneu 11.464f; Aristóteles, Ética a Nicômaco 1175b: quem come doces no teatro come mais quando os atores são ruins).
import { groundY } from './colisao.js';
import { Batch } from './geometria.js';
import { criarNpc } from '../personagens/npcs.js';
import { cortar } from '../missao/agora-conversas.js';
import { lamparina } from './acropole-vida.js';
import { TEATRO } from './teatro.js';

export const VIDA_TEATRO = { vendedores: [], lamparinas: 0 };

export function construirVidaTeatro(scene) {
  if (!TEATRO.ok) return VIDA_TEATRO;
  const { cx, oz, zk } = TEATRO, B = new Batch();
  for (const s of [-1, 1]) lamparina(B, cx + s * 6.4, zk - .3);   // encostadas por fora das alas: o párodo (entre a ala e o muro) fica livre
  VIDA_TEATRO.lamparinas = 2;
  // oferendas no altar (thymele): três bolos de mel, a coroa de hera de Dioniso e uma taça de vinho
  const ty = .84, az = oz - 1.1;
  for (let i = 0; i < 3; i++) B.parte(new THREE.CylinderGeometry(.11, .12, .05, 10), 0xc98a3a, cx - .35 + i * .3, ty + .03, az + .3);
  B.parte(new THREE.TorusGeometry(.22, .045, 5, 14), 0x3f6b3a, cx + .1, ty + .03, az - .25, { rx: Math.PI / 2 });
  B.parte(new THREE.CylinderGeometry(.1, .04, .07, 10), 0x2a1d15, cx - .3, ty + .05, az - .3);
  // vendedores fora da arquibancada (oeste e leste das entradas), sentados num banquinho com os cestos no chão
  const lugares = [[cx - 14.2, oz + 5.2, 0xb99a68, true], [cx + 14.6, oz + 4.8, 0x985c44, false]];
  for (const [x, z, cor, mulher] of lugares) {
    const y = groundY(x, z);
    B.box(x, y, z, .5, .42, .45, 0, 0x8a6a45);                                                    // banquinho
    for (const [dx, dz, c] of [[.75, .35, 0x5a3550], [.75, -.4, 0x8a6a3a]]) {                     // cestos: figos secos e nozes (ou odres de vinho)
      B.parte(new THREE.CylinderGeometry(.3, .24, .3, 10), 0xa8825a, x + dx * Math.sign(cx - x), y + .15, z + dz);
      B.parte(new THREE.SphereGeometry(.24, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mulher ? c : 0x6a3a2a, x + dx * Math.sign(cx - x), y + .28, z + dz, { sy: .5 });
    }
    const f = criarNpc(scene, mulher ? { dress: true, tunic: cor, veil: 0x7a6a52 } : { tunic: cor, short: true, beard: true }, x, z, [cx, oz]);
    f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.g.position.y = y + .42 - .72; f.gesture = 2.3;
    cortar(f); VIDA_TEATRO.vendedores.push(f);
  }
  scene.add(B.mesh());
  return VIDA_TEATRO;
}
