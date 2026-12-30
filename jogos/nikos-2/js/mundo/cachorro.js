// Cachorro com esqueleto (D-168): dog.glb do 0 A.D. com ossos e dois movimentos feitos no Blender (modelos/jogo/animais/fonte/animar_cachorro.py).
// Anda para onde está virado e o passo acompanha a velocidade, para a pata apoiada não escorregar.
import { P } from '../estado.js';
import { groundY, canStand } from './colisao.js';
import { criarVivo, tocar } from '../motor/novos-modelos.js';

const TAM = 1.05, ESC = TAM / 3.448, CICLO = 1.226 * ESC, VEL = .8, LONGE = 70;   // CICLO: distância de uma passada completa
export const CACHORROS = [];

// novoAlvo(c) devolve [x, z] ou null; c.vel e c.pausa mudam a velocidade e o descanso (o cão do pastor acompanha o rebanho)
export function criarCachorro(scene, x, z, novoAlvo) {
  const c = { x, z, tx: x, tz: z, rot: 0, v: 0, espera: 1, novoAlvo, vivo: null }; CACHORROS.push(c);
  criarVivo('dog', { s: ESC }).then(v => { if (!v) return; c.vivo = v; v.g.position.set(x, groundY(x, z), z); scene.add(v.g); tocar(v, 'parado'); });
  return c;
}

export function atualizarCachorros(dt) {
  for (const c of CACHORROS) {
    if (!c.vivo) continue;
    const g = c.vivo.g, perto = Math.hypot(c.x - P.x, c.z - P.z) < LONGE; g.visible = perto; if (!perto) continue;
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz); let quer = 0;
    if (c.espera > 0) { c.espera -= dt; if (c.espera <= 0) { const a = c.novoAlvo(c); if (a) [c.tx, c.tz] = a; else c.espera = 1; } }
    else if (d < .35) c.espera = c.pausa || 2.5 + Math.random() * 4;
    else if (Math.hypot(c.x - P.x, c.z - P.z) > 1.1 || dx * (P.x - c.x) + dz * (P.z - c.z) < 0) {   // espera Nikos sair da frente
      let da = Math.atan2(dx, dz) - c.rot; da = Math.atan2(Math.sin(da), Math.cos(da));
      c.rot += Math.sign(da) * Math.min(Math.abs(da), dt * 1.9); quer = (c.vel || VEL) * Math.max(.3, Math.cos(da));
    }
    c.v += (quer - c.v) * Math.min(1, dt * 6); if (!quer && c.v < .04) c.v = 0;
    if (c.v) {
      const nx = c.x + Math.sin(c.rot) * c.v * dt, nz = c.z + Math.cos(c.rot) * c.v * dt;
      if (canStand(nx, nz)) { c.x = nx; c.z = nz; } else { c.v = 0; c.tx = c.x; c.tz = c.z; c.espera = .6; }
    }
    tocar(c.vivo, c.v > .08 ? 'andar' : 'parado', { fade: .25, escala: c.v > .08 ? c.v / CICLO : 1 }); c.vivo.mixer.update(dt);
    g.position.set(c.x, groundY(c.x, c.z), c.z); g.rotation.y = c.rot;
  }
}
