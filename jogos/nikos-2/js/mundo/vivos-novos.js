// Seres com esqueleto dos modelos novos (D-085): animais (touro, vaca, ovelha, cordeiro) e soldados/guardas (hoplita, arqueiro, general).
// Reaproveita a ideia dos NPCs do jogo: parados no lugar, virados para um ponto, com colisor redondo; uns poucos andam num trecho curto.
// Regras de convivência: quem anda só pisa em chão livre (canStand), para quando Nikos chega perto e nunca sai da sua área;
// longe de Nikos (mais de LONGE) nem é desenhado nem animado; entre PERTO e LONGE a animação roda só a cada 0,2 s.
import { P } from '../estado.js';
import { groundY, addCirc, canStand } from './colisao.js';
import { criarVivo, tocar } from '../motor/novos-modelos.js';

export const VIVOS = { lista: [] };
const LONGE = 95, PERTO = 40;

// opções: s escala; rot giro inicial (rad); olhar [x,z]; colisor raio (0 = sem); vagar raio da área onde anda (0 = fica parado);
//         rota [[x,z],...] vai e volta pelos pontos; vel velocidade (u/s); pasto: alterna Idle e Graze; ritmo: velocidade da animação ao andar;
//         y altura fixa (vigias no alto da muralha, que não pisam no chão)
export function criarVivoNoMundo(scene, nome, x, z, o = {}) {
  return criarVivo(nome, { s: o.s || 1 }).then(v => {
    if (!v) return null;
    v.x = x; v.z = z; v.ox = x; v.oz = z; v.vagar = o.vagar || 0; v.rota = o.rota || null; v.ri = 1; v.vel = o.vel || .7; v.ritmo = o.ritmo || 1;
    v.y = o.y ?? null; v.pasto = !!o.pasto; v.espera = Math.random() * 4; v.alvo = null; v.parado = 'Idle'; v.troca = 2 + Math.random() * 6; v.visivel = true; v.tag = o.tag || nome;
    v.g.position.set(x, v.y ?? groundY(x, z), z);
    v.g.rotation.y = o.olhar ? Math.atan2(o.olhar[0] - x, o.olhar[1] - z) : (o.rot || 0);
    if (o.colisor) addCirc(x, z, o.colisor, 'novo-' + v.tag);
    tocar(v, 'Idle'); v.mixer.update(.01);
    scene.add(v.g); VIVOS.lista.push(v); return v;
  });
}

function girar(v, tx, tz, dt, k = 5) {
  let da = Math.atan2(tx - v.x, tz - v.z) - v.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); v.g.rotation.y += da * Math.min(1, dt * k);
}

function andar(v, tx, tz, dt, anim) {
  const d = Math.hypot(tx - v.x, tz - v.z); if (d < .15) return true;
  const passo = Math.min(d, v.vel * dt), nx = v.x + (tx - v.x) / d * passo, nz = v.z + (tz - v.z) / d * passo;
  if (v.y === null && !canStand(nx, nz, v)) return null;      // bateu em algo: desiste deste destino
  v.x = nx; v.z = nz; girar(v, tx, tz, dt); tocar(v, anim, { escala: v.ritmo }); return false;
}

export function atualizarVivos(dt) {
  for (const v of VIVOS.lista) {
    const d = Math.hypot(v.x - P.x, v.z - P.z);
    v.visivel = d < LONGE; v.g.visible = v.visivel; if (!v.visivel) continue;
    let adt = dt;
    if (d > PERTO) { v.lento += dt; if (v.lento < .2) { continue; } adt = v.lento; v.lento = 0; }
    const proximo = d < 3.2;     // Nikos perto: quem anda para e fica olhando
    if (v.rota) {
      if (proximo) { tocar(v, 'Idle'); girar(v, P.x, P.z, adt); }
      else {
        const [tx, tz] = v.rota[v.ri], r = andar(v, tx, tz, adt, 'Walk');
        if (r !== false) { v.ri = (v.ri + 1) % v.rota.length; if (r === null) v.ri = (v.ri + 1) % v.rota.length; tocar(v, 'Idle'); }
      }
    } else if (v.vagar) {
      if (proximo) { tocar(v, 'Idle'); v.alvo = null; }
      else if (v.alvo) { const r = andar(v, v.alvo[0], v.alvo[1], adt, 'Walk'); if (r !== false) { v.alvo = null; v.espera = 3 + Math.random() * 8; tocar(v, 'Idle'); } }
      else {
        v.espera -= adt;
        if (v.espera <= 0) {
          const a = Math.random() * 6.283, r = 1 + Math.random() * v.vagar, tx = v.ox + Math.cos(a) * r, tz = v.oz + Math.sin(a) * r;
          if (canStand(tx, tz)) v.alvo = [tx, tz]; else v.espera = 1;
        }
        else if (v.pasto) { v.troca -= adt; if (v.troca <= 0) { v.parado = v.parado === 'Idle' ? 'Graze' : 'Idle'; v.troca = 4 + Math.random() * 8; } tocar(v, v.parado); }
      }
    } else if (v.pasto) {
      v.troca -= adt; if (v.troca <= 0) { v.parado = v.parado === 'Idle' ? 'Graze' : 'Idle'; v.troca = 4 + Math.random() * 8; } tocar(v, proximo ? 'Idle' : v.parado);
    }
    v.g.position.set(v.x, v.y ?? groundY(v.x, v.z), v.z);
    v.mixer.update(adt);
  }
}
