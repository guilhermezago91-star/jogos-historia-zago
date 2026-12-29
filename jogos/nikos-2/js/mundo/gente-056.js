// Vida cotidiana do quarteirão experimental 056 (URB-02FG): seis pessoas com as figuras e animações que o jogo já tem.
// Comerciante atrás do balcão, artesão na bancada, dois moradores conversando no recuo do banco, uma mulher que leva água
// pela viela e um freguês que passa pela loja. Ninguém abre diálogo. As figuras nascem junto com o bloco, antes de
// animarPessoas(), e só entram na cena quando o quarteirão está pronto.
import { P } from '../estado.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { gestoDeVezEmQuando } from '../personagens/gestos.js';
import { anfora } from '../missao/agora-conversas.js';
import { addCirc, groundY, solidHit } from './colisao.js';

export const PISO_SALA = .165;   // piso visível das salas de frente da loja e da oficina (medido nos GLBs)
const PERTO = 55;                // além disso, ninguém é desenhado nem animado (igual aos passantes da ágora)
const CORPO = .3;

// Cada ponto: x, z, segundos de pausa e, se houver, para onde a pessoa olha enquanto espera.
const ROTA_AGUA = [
  [42, -30.9, 0], [42, -5, 0], [34, -3.4, 5],
  [34, -4.6, 0], [44, -4.6, 0], [44, -29.4, 0], [30, -29.4, 0], [30, -30.9, 7]
];
const ROTA_FREGUES = [
  [58.9, -24, 0], [55.6, -23.6, 0], [52.65, -23.7, 9, [50.9, -23.45]], [55.6, -23.6, 0],
  [58.6, -21, 0], [58.6, -4.6, 0], [50, -3.6, 6], [60.2, -3.6, 0], [60.2, -31, 4], [58.9, -31, 0]
];

const virar = (f, x, z, dt) => {
  const da = Math.atan2(x - f.x, z - f.z) - f.g.rotation.y;
  f.g.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 5);
};

function parada(nome, o, x, y, z, olhar) {
  const f = criarFigura(o);
  f.g.name = 'Q056 · ' + nome;
  f.g.position.set(x, y, z);
  f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z);
  return Object.assign(f, { nome, x, z });
}

function andarilho(nome, o, rota, inicio, vel) {
  const [x, z] = rota[inicio];
  const i = (inicio + 1) % rota.length;
  return Object.assign(parada(nome, o, x, 0, z, rota[i]), { rota, i, vel, espera: 0, olhar: null, desvio: 0, parado: 0 });
}

export function criarGente056() {
  const comerciante = parada('comerciante', { tunic: 0x985c44, beard: true, skin: 0xb4865f, hair: 0x2e2018 },
    50.93, PISO_SALA, -23.5, [53, -23.4]);
  comerciante.gesture = 1;
  comerciante.tarefa = t => { comerciante.arms[0].rotation.x = -.5 - Math.max(0, Math.sin(t * .7)) * .25; };

  const artesao = parada('artesão', { tunic: 0x8a7a62, short: true, beard: true, skin: 0xa87650, hair: 0x3a2a1c },
    47.74, PISO_SALA, -10.08, [47, -10.08]);
  const mexer = gestoDeVezEmQuando(artesao, 'PickUp_Table', { pausa: 5, ritmo: .7 });
  artesao.tarefa = t => {   // uma mão firma a peça, a outra trabalha o barro; de vez em quando ele mexe na bancada
    mexer(t);
    artesao.arms[0].rotation.x = -.78;
    artesao.arms[1].rotation.x = -.8 + Math.sin(t * 2.3) * .1;
  };

  // Altura do assento do banco: 0,43. O mesmo ajuste dos fregueses sentados da taverna.
  const idoso = parada('morador sentado', { tunic: 0xcfc0a0, himation: 0x58627a, beard: true, skin: 0xc79a74, hair: 0x9a948a },
    54.95, .45 - .72, -16.75, [55.7, -16.15]);
  idoso.seated = true;
  idoso.gesture = 2;
  idoso.legs.forEach(l => { l.visible = false; });
  const vizinho = parada('vizinho', { tunic: 0x76764f, beard: true, skin: 0xb4865f, hair: 0x241a12 },
    54.95, 0, -15.5, [55, -16.7]);
  vizinho.gesture = 3;

  const agua = andarilho('mulher com hídria', { dress: true, tunic: 0x58627a, veil: 0xd8c6a4, skin: 0xc79a74, hair: 0x2e2018 },
    ROTA_AGUA, 7, 1.05);
  anfora(agua, true);
  const fregues = andarilho('freguês', { tunic: 0xe4dac4, himation: 0x8c6c4e, skin: 0xd2a682, hair: 0x4a3424 },
    ROTA_FREGUES, 5, 1.2);
  return { lista: [comerciante, artesao, idoso, vizinho, agua, fregues], ativa: false };
}

export function ativarGente056(gente, grupo, tag) {
  for (const f of gente.lista) grupo.add(f.g);
  const vizinho = gente.lista.find(f => f.nome === 'vizinho');
  addCirc(vizinho.x, vizinho.z, .32, tag);   // os outros parados já estão dentro de colisores existentes
  gente.ativa = true;
}

function caminhar(f, dt) {
  if (f.espera > 0) {
    f.espera -= dt;
    if (f.olhar) virar(f, f.olhar[0], f.olhar[1], dt);
    return 0;
  }
  const [tx, tz, pausa, olhar] = f.rota[f.i];
  const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  const ocupado = d < 1.6 && Math.hypot(P.x - tx, P.z - tz) < 1;   // Nikos parado na esquina: vale como alcançada
  if (d < .2 || ocupado) {
    f.i = (f.i + 1) % f.rota.length;
    f.espera = pausa;
    f.olhar = olhar || null;
    return 0;
  }
  const ux = dx / d, uz = dz / d;
  const px = P.x - f.x, pz = P.z - f.z;
  const frente = px * ux + pz * uz, lado = px * uz - pz * ux;
  let nx = f.x, nz = f.z;
  if (frente > -.3 && frente < 2.2 && Math.abs(lado) < .9) {   // Nikos no caminho: contorna pelo lado em que há espaço
    if (!f.desvio) {
      const s = lado > 0 ? -1 : 1;
      f.desvio = solidHit(P.x + uz * s * .95, P.z - ux * s * .95, CORPO) ? -s : s;
    }
    nx += uz * f.desvio * f.vel * .7 * dt;
    nz -= ux * f.desvio * f.vel * .7 * dt;
  } else f.desvio = 0;
  if (!(frente > 0 && Math.hypot(px, pz) < .8)) { nx += ux * f.vel * dt; nz += uz * f.vel * dt; }
  if (solidHit(nx, nz, CORPO)) {   // encostou numa parede: desliza por um eixo só
    if (!solidHit(nx, f.z, CORPO)) nz = f.z;
    else if (!solidHit(f.x, nz, CORPO)) nx = f.x;
    else { nx = f.x; nz = f.z; }
  }
  const andou = Math.hypot(nx - f.x, nz - f.z);
  f.parado = andou < f.vel * dt * .2 ? f.parado + dt : 0;
  if (olhar && f.parado > 3) {   // Nikos ocupa a entrada da loja: o freguês desiste e segue o caminho
    f.i = (f.i + 1) % f.rota.length;
    f.parado = 0;
  }
  f.x = nx; f.z = nz;
  virar(f, tx, tz, dt);
  return andou / Math.max(dt, 1e-4);
}

export function atualizarGente056(gente, dt) {
  if (!gente || !gente.ativa) return;
  const t = performance.now() / 1000;
  for (const f of gente.lista) {
    const vel = f.rota ? caminhar(f, dt) : 0;
    f.g.visible = Math.hypot(f.x - P.x, f.z - P.z) < PERTO;
    if (!f.g.visible) continue;
    if (f.rota) f.g.position.set(f.x, groundY(f.x, f.z), f.z);
    f.anim(dt, vel);
    if (f.tarefa) f.tarefa(t);
    permitirCorte(f);
  }
}
