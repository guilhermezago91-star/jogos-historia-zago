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
    f.g.visible = Math.hypot(f.x - P.x, f.z - P.z) < LONGE;
    if (f.g.visible) { f.anim(dt, 0); if (f.tarefa) f.tarefa(t); }   // a tarefa vem depois: o corpo procedural zeraria os braços
  }
}
