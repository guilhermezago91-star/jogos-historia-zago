// Pessoas paradas da cidade (sacerdotisa, contador de histórias, vendedores...): figura do Nikos original,
// em pé no chão, virada para um ponto, com colisor redondo. A animação de respirar/gesticular roda a cada quadro.
// Longe de Nikos (mais de LONGE) a pessoa não é desenhada: de lá ela seria um ponto, e cada figura custa ~20 chamadas.
import { P } from '../estado.js';
import { groundY, addCirc } from '../mundo/colisao.js';
import { criarFigura } from './figura.js';

const NPCS = [], LONGE = 90;

// o: opções de criarFigura; olhar: [x,z] para onde a pessoa fica virada
export function criarNpc(scene, o, x, z, olhar) {
  const f = criarFigura(o);
  f.g.position.set(x, groundY(x, z), z);
  f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z);
  scene.add(f.g); addCirc(x, z, .4, 'npc');
  f.x = x; f.z = z; NPCS.push(f);
  return f;
}

// pessoa já criada (a família da casa): segue a mesma regra de distância; f.tarefa(t) mexe nos braços (tecer, fiar...)
export function registrarNpc(f) { NPCS.push(f); }

export function atualizarNpcs(dt) {
  const t = performance.now() / 1000;
  for (const f of NPCS) {
    if (f.ocupado) continue;   // D-207: emprestada a um acontecimento, que cuida dela
    f.g.visible = Math.hypot(f.x - P.x, f.z - P.z) < (f.longe || LONGE);   // f.longe: distância própria (multidão da ágora, D-059)
    if (f.g.visible) { f.anim(dt, 0); if (f.tarefa) f.tarefa(t); }   // a tarefa vem depois: o corpo procedural zeraria os braços
  }
}

// Corpos animados vêm com frustumCulled = false (seriam desenhados mesmo fora da tela). Para quem fica parado num lugar, uma esfera de corte
// 1,6 vez maior permite cortar o corpo fora da tela sem sumir nas bordas (marca em geometry.userData.esferaFolgada: aplicada uma vez só,
// e só para quem pede). Chamar quando f.man (o corpo animado) já existir; devolve true quando aplicou.
export function permitirCorte(f) {
  if (!f || !f.man || f.cortavel) return false;
  f.g.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const geo = o.geometry;
    if (!geo.userData.esferaFolgada) { if (!geo.boundingSphere) geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6; geo.userData.esferaFolgada = true; }
    o.frustumCulled = true;
  });
  f.cortavel = true; return true;
}
