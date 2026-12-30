// Cenas com movimento pedidas pelo professor em 30/12/2026 (D-200 a D-203): pastor levando o rebanho pela estrada dos campos, cavaleiro dando a volta
// na cidade, hoplitas treinando a falange no campo do Liceu e vigias no alto dos portões e na ronda da muralha.
// Longe de Nikos ou atrás da câmera nada é desenhado nem animado. Medidas em u; ângulo 0 olha para +z.
import { P } from '../estado.js';
import { camera } from '../motor/cena.js';
import { criarVivo, tocar } from '../motor/novos-modelos.js';
import { caminhante } from './agora-passantes.js';
import { criarCachorro } from './cachorro.js';
import { criarVivoNoMundo } from './vivos-novos.js';
import { canStand, groundY } from './colisao.js';
import { D, Hg } from './planta.js';
import { PROCISSAO, construirProcissao, atualizarProcissao } from './procissao.js';

export const CENAS = { cavalo: null, falange: null, rebanho: null, vigias: [], procissao: PROCISSAO };
const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
const _d = new THREE.Vector3();
// perto o bastante e à frente da câmera (com folga para o tamanho do grupo)
function visivel(x, z, longe, folga) {
  if (Math.hypot(x - P.x, z - P.z) > longe) return false;
  camera.getWorldDirection(_d); return (x - camera.position.x) * _d.x + (z - camera.position.z) * _d.z > -folga;
}
// Nikos não atravessa quem está em movimento: é afastado para o lado, se houver chão livre
function afastar(x, z, raio) {
  const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d >= raio || d < .001) return;
  const nx = x + dx / d * raio, nz = z + dz / d * raio; if (canStand(nx, nz)) { P.x = nx; P.z = nz; }
}

/* ---------- cavaleiro: volta pelas ruas largas, da Ágora às ruas do norte e do leste ---------- */
const VOLTA = [[14, -3], [14, -27], [14, -39], [10, -47], [5, -100], [45, -115], [110, -98], [130, -25], [70, 5]];
const PASSADA = 1.42, VEL_CAVALO = 1.5;     // chão coberto num ciclo do passo; velocidade
function cavaleiro(scene) {
  criarVivo('cavalo').then(v => {
    if (!v) return;
    const c = CENAS.cavalo = { v, x: 14, z: -27, rot: Math.PI, i: 2, vel: 0 }; tocar(v, 'Idle'); scene.add(v.g);
  });
}
function atualizarCavalo(c, dt) {
  const [tx, tz] = VOLTA[c.i], dx = tx - c.x, dz = tz - c.z; if (Math.hypot(dx, dz) < 2) { c.i = (c.i + 1) % VOLTA.length; return; }
  const nx = P.x - c.x, nz = P.z - c.z, fx = Math.sin(c.rot), fz = Math.cos(c.rot), frente = nx * fx + nz * fz, lado = Math.abs(nx * fz - nz * fx);
  const parar = frente > 0 && frente < 4.2 && lado < 1.3;             // Nikos na frente: o cavaleiro puxa as rédeas e espera
  const da = angulo(Math.atan2(dx, dz) - c.rot), quer = parar ? 0 : VEL_CAVALO * Math.max(.35, Math.cos(da));
  c.vel += (quer - c.vel) * Math.min(1, dt * 2.5); if (parar && c.vel < .05) c.vel = 0;
  if (c.vel) c.rot += Math.sign(da) * Math.min(Math.abs(da), dt * .9 * c.vel / VEL_CAVALO);
  c.x += Math.sin(c.rot) * c.vel * dt; c.z += Math.cos(c.rot) * c.vel * dt;
  for (const k of [-.75, 0, .75]) afastar(c.x + Math.sin(c.rot) * k, c.z + Math.cos(c.rot) * k, .72);
  if (!(c.v.g.visible = visivel(c.x, c.z, 90, 4))) return;
  tocar(c.v, c.vel > .1 ? 'Walk' : 'Idle', { fade: .35, escala: c.vel > .1 ? c.vel * 1.15 / PASSADA : 1 }); c.v.mixer.update(dt);
  const fr = groundY(c.x + Math.sin(c.rot) * .6, c.z + Math.cos(c.rot) * .6), tr = groundY(c.x - Math.sin(c.rot) * .6, c.z - Math.cos(c.rot) * .6);
  c.v.g.position.set(c.x, (fr + tr) / 2, c.z); c.v.g.rotation.set(-Math.atan2(fr - tr, 1.2), c.rot, 0, 'YXZ');
}

/* ---------- pastor e rebanho: pela estrada dos campos, da Porta Norte ao curral e de volta ---------- */
const ESTRADA = [[24, -187], [54, -193], [93, -211], [158, -197], [200, -174], [158, -197], [93, -211], [54, -193]]; ESTRADA.corrida = true;
const VEL_PASTOR = .8;
function cajado(f) {
  f.aoAnimar = () => {
    const mao = f.ossos && f.ossos.hand_r; if (!mao) return; f.g.updateWorldMatrix(true, true);
    const p = f.g.worldToLocal(mao.getWorldPosition(new THREE.Vector3())), mat = new THREE.MeshLambertMaterial({ color: 0x6b4a2c }), c = new THREE.Group();
    const vara = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, 1.55, 6), mat); vara.position.y = .775; c.add(vara);
    const volta = new THREE.Mesh(new THREE.TorusGeometry(.085, .017, 5, 10, Math.PI * 1.15), mat); volta.position.set(0, 1.55, .085); volta.rotation.y = Math.PI / 2; c.add(volta);
    c.position.set(p.x, .02, p.z + .03); f.g.add(c); f.cajado = c;
  };
}
function rebanho(scene) {
  const w = caminhante(scene, { short: true, tunic: 0xb39a72, himation: 0x6e5136, skin: 0x9c6b47, hair: 0x2a1c12, beard: true, cap: 0xa88a58 }, ESTRADA, 1, VEL_PASTOR, cajado); w.perto = 75;
  const r = CENAS.rebanho = { w, trilha: [], bichos: [] };
  // ovelhas espalhadas atrás do pastor: d = distância pela trilha, l = para o lado
  [['sheep', 2.0, -.5, .88], ['sheep', 2.6, .75, .92], ['lamb', 3.3, -.1, .95], ['sheep', 4.0, -.95, .9], ['sheep', 4.5, .5, .86], ['sheep', 5.5, -.35, .93], ['lamb', 5.9, 1.05, .9], ['sheep', 6.9, .45, .9]].forEach(([n, d, l, s]) =>
    criarVivo(n, { s }).then(v => { if (!v) return; v.g.visible = false; scene.add(v.g); r.bichos.push({ v, d, l, x: w.x, z: w.z, rot: 0, vel: 0, s, fase: Math.random() * 6 }); }));
  r.cao = criarCachorro(scene, w.x - 2, w.z, c => { const p = naTrilha(r, 8.6); return p && Math.hypot(p[0] - c.x, p[1] - c.z) > 1.2 ? [p[0], p[1]] : null; }); r.cao.vel = 1.3; r.cao.pausa = .5;
}
function naTrilha(r, d) {      // ponto a d u atrás do pastor, pelo caminho que ele fez
  const T = r.trilha; let x = r.w.x, z = r.w.z;
  for (let i = T.length - 1; i >= 0; i--) {
    const L = Math.hypot(x - T[i][0], z - T[i][1]); if (L >= d) { const k = d / L; return [x + (T[i][0] - x) * k, z + (T[i][1] - z) * k, (x - T[i][0]) / L, (z - T[i][1]) / L]; }
    d -= L; [x, z] = T[i];
  }
  return null;
}
function atualizarRebanho(r, dt, t) {
  const w = r.w, T = r.trilha;
  if (!T.length) for (let i = 24; i >= 0; i--) { const [bx, bz] = ESTRADA[0], [ax, az] = ESTRADA[1], L = Math.hypot(ax - bx, az - bz); T.push([w.x - (ax - bx) / L * i * .5 * (w.i === 2 ? 1 : -1), w.z - (az - bz) / L * i * .5 * (w.i === 2 ? 1 : -1)]); }
  const u = T[T.length - 1]; if (Math.hypot(w.x - u[0], w.z - u[1]) > .5) { T.push([w.x, w.z]); if (T.length > 40) T.shift(); }
  const ver = visivel(w.x, w.z, 75, 12);
  for (const b of r.bichos) {
    const p = naTrilha(r, b.d); if (!p) continue;
    const l = b.l + Math.sin(t * .35 + b.fase) * .18, tx = p[0] + p[3] * l, tz = p[1] - p[2] * l, d = Math.hypot(tx - b.x, tz - b.z);
    if (d > 6) { b.x = tx; b.z = tz; b.rot = Math.atan2(p[2], p[3]); }
    const perto = Math.hypot(P.x - b.x, P.z - b.z) < .8, quer = perto || d < .12 ? 0 : Math.min(1.5, d * 1.6);
    b.vel += (quer - b.vel) * Math.min(1, dt * 4); if (!quer && b.vel < .06) b.vel = 0;
    if (b.vel && d > .02) { const k = Math.min(1, b.vel * dt / d); b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.rot += angulo(Math.atan2(tx - b.x, tz - b.z) - b.rot) * Math.min(1, dt * 3) * Math.min(1, d * 3); }
    if (!(b.v.g.visible = ver)) continue;
    tocar(b.v, b.vel > .12 ? 'Walk' : (Math.floor(t / 7 + b.fase) % 2 ? 'Graze' : 'Idle'), { escala: b.vel > .12 ? Math.max(.6, b.vel / .8) : 1 }); b.v.mixer.update(dt);
    b.v.g.position.set(b.x, groundY(b.x, b.z), b.z); b.v.g.rotation.y = b.rot;
  }
}

/* ---------- falange: 12 hoplitas (4 de frente, 3 de fundo) e o oficial, no campo aberto do Liceu, onde o exército se reunia ---------- */
const CAMPO = { x: 224, z: 40, corre: 11 }, FILA = 1.05, FUNDO = 1.45, VEL_MARCHA = 1.05, S = .8;
const X = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _p = new THREE.Quaternion();
const LANCA = new THREE.Vector3(1.58, 2.16, .28).normalize(), ESCUDO = new THREE.Vector3(.77, .64, .05).normalize();   // no modelo parado
// calcula, uma vez, a posição dos braços com a lança em riste e o escudo à frente (giros no espaço do boneco)
function pose(v, fundo) {
  const B = n => v.o.getObjectByName(n), ossos = ['UpperArm_R', 'LowerArm_R', 'Hand_R', 'UpperArm_L', 'LowerArm_L'].map(B); v.mixer.update(.001); v.g.updateWorldMatrix(true, true);
  const base = new THREE.Quaternion(); v.g.getWorldQuaternion(base); const inv = base.clone().invert(), noBoneco = o => o.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv);
  const sobe = [.04, .30, .85][fundo], alvo = new Map(), antes = new Map(ossos.map(o => [o, noBoneco(o)]));
  const gira = (o, q) => alvo.set(o, q.clone().multiply(antes.get(o)));
  // direção atual da lança e do escudo (medidas no modelo, em repouso, e levadas pelo osso)
  let malha; v.o.traverse(o => { if (o.isSkinnedMesh) malha = o; });
  const atual = (osso, d) => { const i = malha.skeleton.bones.indexOf(osso); return d.clone().transformDirection(malha.skeleton.boneInverses[i]).applyQuaternion(antes.get(osso)); };
  gira(ossos[0], _r.setFromAxisAngle(X, .45)); gira(ossos[1], _r.setFromAxisAngle(X, -1.1));
  gira(ossos[2], _r.setFromUnitVectors(atual(ossos[2], LANCA), new THREE.Vector3(0, Math.sin(sobe), Math.cos(sobe))));
  gira(ossos[3], _r.setFromAxisAngle(X, -.55)); gira(ossos[4], _r.setFromUnitVectors(atual(ossos[4], ESCUDO), new THREE.Vector3(.12, .06, 1).normalize()));
  return ossos.map(o => { const pai = alvo.get(o.parent) || noBoneco(o.parent); return [o, pai.clone().invert().multiply(alvo.get(o))]; });
}
function falange(scene) {
  const f = CENAS.falange = { homens: [], oficial: null, t: 0, z: -CAMPO.corre / 2, rot: 0, k: 0, passo: 0, acc: 0 };
  for (let fundo = 0; fundo < 3; fundo++) for (let i = 0; i < 4; i++)
    criarVivo('hoplita-leve', { s: S * (.98 + ((i * 7 + fundo * 5) % 4) * .012) }).then(v => { if (!v) return; tocar(v, 'Idle', { aleatorio: false }); v.poses = [0, 1, 2].map(k => pose(v, k)); scene.add(v.g); v.g.visible = false; f.homens.push({ v, dx: (i - 1.5) * FILA, dz: (1 - fundo) * FUNDO }); });
  criarVivo('estratego-leve', { s: S }).then(v => { if (!v) return; tocar(v, 'Idle'); scene.add(v.g); v.g.visible = false; f.oficial = v; });
}
// roteiro do treino, em segundos: [até, o que faz]
const TREINO = [[4, 'para'], [9, 'marcha'], [10.5, 'baixa'], [16, 'ataque'], [18.5, 'ataque-parado'], [20, 'levanta'], [22, 'volver']];
function atualizarFalange(f, dt) {
  const px = P.x - CAMPO.x, pz = P.z - CAMPO.z; if (Math.hypot(px, pz) > 95) return;
  f.t += dt; let fase = TREINO.find(q => f.t < q[0]); if (!fase) { f.t = 0; f.rot = angulo(f.rot + Math.PI); fase = TREINO[0]; f.vira = 0; }
  const s = Math.cos(f.rot), perigo = f.homens.some(h => h.dz * s > 0 && Math.hypot(h.x - P.x, h.z + s * 1.6 - P.z) < 1.5);
  const anda = (fase[1] === 'marcha' || fase[1] === 'ataque'); let vel = 0;
  if (anda) { if (perigo) f.t -= dt; else vel = VEL_MARCHA; }                       // Nikos na frente das lanças: o oficial manda esperar
  f.z += s * vel * dt; f.k += ((fase[1] === 'baixa' || fase[1].startsWith('ataque') ? 1 : 0) - f.k) * Math.min(1, dt * 3.2);
  f.vira = fase[1] === 'volver' ? Math.min(1, (f.t - 20) / 1.4) : 0;
  const ver = visivel(CAMPO.x, CAMPO.z + f.z, 80, 10), g = f.rot + f.vira * Math.PI;
  for (const h of f.homens) {
    h.x = CAMPO.x + h.dx; h.z = CAMPO.z + f.z + h.dz; h.v.g.visible = ver; afastar(h.x, h.z, .5); if (!ver) continue;
    tocar(h.v, vel ? 'Walk' : 'Idle', { aleatorio: false, fade: .25 }); h.v.mixer.update(dt);
    if (f.k > .01) for (const [o, q] of h.v.poses[Math.round(1 - h.dz * s / FUNDO)])   // na meia-volta cada um gira no lugar: a última fila vira a primeira
       o.quaternion.slerp(q, f.k);
    h.v.g.position.set(h.x, groundY(h.x, h.z), h.z); h.v.g.rotation.y = g;
  }
  const o = f.oficial; if (!o) return; o.g.visible = ver; const ox = CAMPO.x + 4.2, oz = CAMPO.z + f.z * .8; afastar(ox, oz, .5); if (!ver) return;
  tocar(o, vel ? 'Walk' : 'Idle', { escala: .85 }); o.mixer.update(dt); o.g.position.set(ox, groundY(ox, oz), oz);
  o.g.rotation.y += angulo((vel ? f.rot : -Math.PI / 2) - o.g.rotation.y) * Math.min(1, dt * 3);
}

/* ---------- vigias: em cima dos arcos dos portões e na ronda atrás das ameias (as torres são cobertas) ---------- */
const PISO_ARCO = 9.48, PISO_RONDA = 6.6;
function vigias(scene) {
  const W = D.wall, por = (nome, p, y, fora, rota) => criarVivoNoMundo(scene, nome, p[0], p[1], { s: S, y, olhar: [p[0] + fora[0], p[1] + fora[1]], rota, vel: .8, tag: 'vigia' }).then(v => v && CENAS.vigias.push(v));
  const portao = (id, lado) => {      // direção do muro no portão e o lado de fora
    const g = D.gates.find(o => o.id === id), i = W.findIndex(p => Math.hypot(p[0] - g.x, p[1] - g.z) < 1), b = W[lado > 0 ? (i + 1) % W.length : (i || W.length - 1) - 1], L = Math.hypot(b[0] - g.x, b[1] - g.z), u = [(b[0] - g.x) / L, (b[1] - g.z) / L];
    let n = [-u[1], u[0]]; if (n[0] * g.x + n[1] * g.z < 0) n = [-n[0], -n[1]];          // a cidade fica em volta da origem
    return { g, u, n, em: (t, k = 0) => [g.x + u[0] * t + n[0] * k, g.z + u[1] * t + n[1] * k] };
  };
  for (const [id, lado] of [['north_gate', -1], ['east_gate', -1], ['sacred_gate', -1]]) {
    const a = portao(id, lado), y = Hg(a.g.x, a.g.z) - .6 + PISO_ARCO + .6;
    for (const [nome, t] of [['hoplita-leve', -2.6], ['arqueiro-leve', 2.8]]) {        // de pé no degrau de pedra atrás das ameias
      const p = a.em(t, 1.0), d = new THREE.Mesh(new THREE.BoxGeometry(1.1, .4, .62), new THREE.MeshLambertMaterial({ color: 0xb3a582 }));
      d.position.set(p[0], y + .2, p[1]); d.rotation.y = Math.atan2(a.n[0], a.n[1]); scene.add(d); por(nome, p, y + .4, a.n);
    }
  }
  for (const [id, lado] of [['north_gate', -1], ['east_gate', -1]]) {                    // ronda entre a torre do portão e a seguinte
    const a = portao(id, lado), r = [a.em(15.5, .7), a.em(25, .7)]; por('arqueiro-leve', r[0], Hg(...r[0]) + PISO_RONDA, a.n, r);
  }
  for (const lado of [1, -1]) { const a = portao('dipylon', lado), p = a.em(13, .7); por('hoplita-leve', p, Hg(...p) + PISO_RONDA, a.n); }
}

export function construirCenas(scene) { rebanho(scene); cavaleiro(scene); falange(scene); vigias(scene); construirProcissao(scene); }
let relogio = 0;
export function atualizarCenas(dt) {
  relogio += dt;
  if (CENAS.cavalo) atualizarCavalo(CENAS.cavalo, dt);
  if (CENAS.rebanho) atualizarRebanho(CENAS.rebanho, dt, relogio);
  if (CENAS.falange) atualizarFalange(CENAS.falange, dt);
  atualizarProcissao(dt, relogio);
}
