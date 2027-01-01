// Pessoas andando pela Ágora (walkers do Nikos 1.0): 22 cidadãos e mulheres, escravizados que seguem seus senhores, 6 clientes do mercado,
// 5 mulheres com hídria entre a fonte e a praça e o hoplita de patrulha (elmo, couraça, escudo e lança). São 43 pessoas, como no original.
// Cada uma anda de ponto em ponto da praça, só por onde há caminho livre (linhaLivre), e para quando Nikos chega perto. O corpo animado
// só é atualizado e desenhado perto de Nikos e dentro da tela (como o resto da ágora); a posição continua andando sempre.
import { P } from '../estado.js';
import { camera } from '../motor/cena.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { canStand, linhaLivre, groundY, solidHit } from './colisao.js';
import { AGORA } from './agora.js';
import { anfora } from '../missao/agora-conversas.js';
import { HOPLITA } from '../missao/agora-povo.js';
import { modelo } from './agora-extras.js';

const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e];
const PRAZA = { x0: -60, x1: 0, z0: -58, z1: 12 }, MERCADO = { x0: -16, x1: -5, z0: -44, z1: -10 };
const PERTO = 55;            // u: além disto a pessoa anda, mas não é desenhada nem animada
// o carregador com o carrinho de mão e o homem com o burro carregado: vêm do campo pela rua larga (Panatenaica) até o mercado (original: CART_ROUTE e DONKEY_ROUTE)
const ROTA_CARRINHO = [[14, 23], [9, 15], [2, 5], [-5, -3], [-8, -6], [-5, -3], [2, 5], [9, 15]];
const ROTA_BURRO = [[15.5, 24], [10.5, 16], [3.5, 6], [-3.5, -2], [-7, -5.5], [-3.5, -2], [3.5, 6], [10.5, 16]];
const ROTA_HOPLITA = [[-33, -33], [-25, -25], [-17, -16], [-10, -8], [-17, -16], [-25, -25]];
export const PASSANTES = { lista: [], desenhar: true };   // desenhar = false só para medir o custo sem eles (testes)
const W = PASSANTES.lista;                // {f, x, z, tx, tz, sp, espera, seguir, agua, mercado, rota, i}
let semente = 20260130;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

function livre(a) { for (let k = 0; k < 40; k++) { const x = a.x0 + rnd() * (a.x1 - a.x0), z = a.z0 + rnd() * (a.z1 - a.z0); if (canStand(x, z)) return [x, z]; } return [(a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2]; }
function alvo(w, a) {        // um ponto da área a que se chega em linha reta sem obstáculo
  for (let k = 0; k < 14; k++) { const [x, z] = livre(a); if (linhaLivre(w.x, w.z, x, z)) { w.tx = x; w.tz = z; return; } }
  w.tx = w.x; w.tz = w.z; w.espera = 1.5;
}
function nova(scene, o, extra) {
  const f = criarFigura(o); f.livre = true; scene.add(f.g); if (extra) extra(f);
  const [x, z] = livre(PRAZA), w = { f, x, z, tx: x, tz: z, sp: 1.1 + rnd() * .7, espera: rnd() * 3, area: PRAZA };
  f.g.position.set(x, groundY(x, z), z); W.push(w); AGORA.pessoas++; return w;
}
function hidria(f) { anfora(f, true); }
// alguém que percorre uma rota em laço (ruas dos bairros, povo-bairros.js); rota.corrida: sem parar em cada ponto
export function caminhante(scene, o, rota, i, sp, extra) {
  const w = nova(scene, o, extra), b = rota[(i + 1) % rota.length]; w.rota = rota; w.i = (i + 1) % rota.length; [w.x, w.z] = rota[i]; [w.tx, w.tz] = b; w.sp = sp; w.espera = 0;
  w.f.g.position.set(w.x, groundY(w.x, w.z), w.z); return w;
}
export function equipar(f) {        // hoplita: elmo com crista, couraça, escudo redondo no braço, lança de bronze (equiparHoplita do original)
  const bronze = new THREE.MeshStandardMaterial({ color: 0xa47a3d, metalness: .48, roughness: .42 }), couro = new THREE.MeshStandardMaterial({ color: 0x5c4630, metalness: .28, roughness: .54 });
  const crista = new THREE.MeshStandardMaterial({ color: 0x9c3c29 }), haste = new THREE.MeshStandardMaterial({ color: 0x3c3026 });
  const em = (geo, mat, pai, x, y, z, lista) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); pai.add(m); if (lista) lista.push(m); return m; };
  em(new THREE.CylinderGeometry(.225, .255, .6, 12), bronze, f.g, 0, 1.22, 0, f.bodyItems);
  for (const x of [-.19, .19]) em(new THREE.BoxGeometry(.075, .4, .055), couro, f.g, x, 1.23, .22, f.bodyItems);
  const inicioElmo = f.headItems.length;
  em(new THREE.SphereGeometry(.158, 16, 12), bronze, f.g, 0, 1.78, -.005, f.headItems).scale.set(1, 1, 1.15);
  em(new THREE.BoxGeometry(.042, .26, .052), bronze, f.g, 0, 1.68, .135, f.headItems);
  for (const sx of [-1, 1]) em(new THREE.BoxGeometry(.06, .23, .11), bronze, f.g, sx * .145, 1.68, .025, f.headItems);
  for (let i = -4; i <= 4; i++) em(new THREE.SphereGeometry(.072, 8, 6), crista, f.g, 0, 1.925 + Math.cos(i * .25) * .08, i * .063, f.headItems).scale.set(.7, .95, 1.1);
  const pecas = f.headItems.slice(inicioElmo);
  em(new THREE.CylinderGeometry(.48, .48, .075, 28), bronze, f.arms[0], -.09, -.34, .26, pecas).rotation.x = Math.PI / 2;
  em(new THREE.TorusGeometry(.415, .035, 8, 28), couro, f.arms[0], -.09, -.34, .306, pecas);
  em(new THREE.SphereGeometry(.105, 12, 10), couro, f.arms[0], -.09, -.34, .32, pecas);
  em(new THREE.CylinderGeometry(.026, .031, 2.8, 8), haste, f.g, .42, 1.72, .18, pecas);
  em(new THREE.ConeGeometry(.077, .35, 8), bronze, f.g, .42, 3.29, .18, pecas);
  f.semCabelo = true;   // sob o elmo (pessoas-novas.js)
  f.tarefa = () => { f.arms[0].rotation.x = -.55; f.arms[1].rotation.x = -.5; };
  f.tarefa();
  f.aoAnimar = () => {
    const vestido = equiparComGLB(f, pecas).catch(e => {
      console.warn('Equipamento do hoplita:', e.message);
      return false;
    });
    if (HOPLITA.f === f) HOPLITA.equipamento = vestido;
  };
}

async function equiparComGLB(f, pecas) {
  const caminhos = ['0ad/helmet.glb', '0ad/shield.glb', '0ad/spear.glb'];
  const modelos = await Promise.all([
    modelo(caminhos[0], .44, null, { porAltura: true }),
    modelo(caminhos[1], .92),
    modelo(caminhos[2], 2.5, null, { porAltura: true, inverter: true })
  ]);
  if (modelos.some(m => !m)) return false;

  const [elmo, escudo, lanca] = modelos;
  f.g.updateWorldMatrix(true, true);
  const B = f.ossos, pos = osso => f.g.worldToLocal(osso.getWorldPosition(new THREE.Vector3()));
  const cabeca = pos(B.Head), antebraco = pos(B.lowerarm_l), maoE = pos(B.hand_l), maoD = pos(B.hand_r);
  for (const [i, m] of modelos.entries()) {
    m.name = caminhos[i];
    f.g.add(m);
  }
  elmo.position.set(cabeca.x, cabeca.y - .03, cabeca.z + .02);
  escudo.position.set((antebraco.x + maoE.x) / 2 + (antebraco.x > 0 ? .12 : -.12), (antebraco.y + maoE.y) / 2 - .25, antebraco.z + .3);
  lanca.position.set(maoD.x, maoD.y - 1, maoD.z + .05);
  B.Head.attach(elmo);
  B.lowerarm_l.attach(escudo);
  B.hand_r.attach(lanca);
  pecas.forEach(m => { m.visible = false; });
  f.headItems[0].visible = false;   // cabelo sob o elmo
  return true;
}

export function construirPassantes(scene) {
  for (let i = 0; i < 22; i++) {          // cidadãos e mulheres; a cada quatro, um escravizado que segue; a cada dez, uma escravizada
    const mulher = i % 5 === 0;
    const w = nova(scene, mulher ? { dress: true, tunic: TUN[i % 7], veil: TUN[(i + 2) % 7] } : { tunic: TUN[i % 7], himation: rnd() > .5 ? TUN[(i + 3) % 7] : null, beard: rnd() > .3 });
    if ([2, 3, 4, 6, 7, 8, 11, 12, 14, 16].includes(i)) w.espalha = true;   // D-205: passeiam pelas ruas vizinhas (povo-bairros.js)
    if (i % 4 === 1) { const s = nova(scene, { tunic: 0x8a7a62, short: true }, rnd() > .4 ? anfora : null); s.seguir = w; s.sp = w.sp; s.x = w.x + 1; s.z = w.z + 1; }
    if (i % 10 === 0) { const s = nova(scene, { dress: true, tunic: 0x8a7a62, veil: 0x7a6a52 }, anfora); s.seguir = w; s.sp = w.sp; s.x = w.x + 1; s.z = w.z - 1; }
  }
  for (let i = 0; i < 6; i++) {            // clientes do mercado
    const o = i < 2 ? { dress: true, tunic: TUN[(i + 1) % 7] } : i < 4 ? { short: true, tunic: TUN[(i + 3) % 7] } : { tunic: TUN[(i + 2) % 7], himation: TUN[(i + 4) % 7] };
    const w = nova(scene, o, f => { if (i < 2) f.g.scale.setScalar(.75); });
    [w.x, w.z] = livre(MERCADO); w.area = MERCADO; w.sp = .75 + i * .07; w.espera = 1 + i * .4;
  }
  const fonte = AGORA.entradas.fonte.fora;
  for (let i = 0; i < 5; i++) {            // mulheres com hídria: da praça à fonte e de volta
    const w = nova(scene, { dress: true, tunic: TUN[(i * 2 + 1) % 7], veil: [0x6a4a3a, 0xd8c6a4, 0x4f5f7a, 0x7c6a52, 0x9e5a3c][i] }, hidria);
    w.agua = 1; w.fonte = [fonte[0] - 2.5 + i, fonte[1]]; w.sp = .9 + rnd() * .4; w.espera = rnd() * 5;
  }
  const h = nova(scene, { tunic: 0xb9a186, short: true, beard: true, skin: 0xb4865f }, equipar);   // hoplita de patrulha
  [h.x, h.z] = ROTA_HOPLITA[0]; h.rota = ROTA_HOPLITA; h.i = 1; [h.tx, h.tz] = ROTA_HOPLITA[1]; h.sp = 1.45; h.espera = 0; h.f.g.position.set(h.x, groundY(h.x, h.z), h.z);
  HOPLITA.f = h;
  carregadores(scene);
  vias(scene);
  return W;
}

// D-059: gente que atravessa a ágora pelas vias principais (Panatenaica e ligação norte), nos dois sentidos, em duas faixas.
// Cada pessoa percorre a rota em laço (ida por uma faixa, volta pela outra) e para perto de Nikos, como os outros passantes.
function faixas(pts, d) {   // ida com deslocamento +d à direita, volta com -d
  const lado = s => pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / L * d * s, z - (b[0] - a[0]) / L * d * s]; });
  return [...lado(1), ...lado(-1).reverse()];
}
const VIA_PANATENAICA = faixas([[-53, -58.5], [-35, -35], [-9, -7.5]], 1.3), VIA_NORTE = faixas([[-33, -35.5], [-12, -40.5], [-5, -44.2], [2, -45.2], [7, -47]], .8);   // passa entre as barracas de azeite e de vinho
function vias(scene) {
  const tipos = [
    { tunic: 0xe4dac4, himation: 0x58627a, beard: true }, { dress: true, tunic: 0x985c44, veil: 0xd8c6a4 }, { tunic: 0x8a7a62, short: true },
    { tunic: 0xcfc0a0, himation: 0x8c6c4e, beard: true, hair: 0x8a8478 }, { tunic: 0x7a5a8a, short: true, beard: true, cap: 0x9a6a3a },   // um trácio (gorro de pele de raposa)
    { tunic: 0xb99a68, himation: 0x985c44, beard: false }, { dress: true, tunic: 0x58627a, veil: 0x7c6a52 }, { tunic: 0x76764f, short: true, beard: true },
    { tunic: 0xe9e1cf, himation: 0x76764f, beard: true }, { tunic: 0x8c6c4e, short: true }, { dress: true, tunic: 0xcfc0a0, veil: 0x9e5a3c },
    { tunic: 0xe4dac4, himation: 0xb99a68, beard: true }, { tunic: 0x985c44, short: true, beard: true }, { tunic: 0x58627a, himation: 0xcfc0a0, beard: false }
  ];
  tipos.forEach((o, k) => {
    const R = k < 10 ? VIA_PANATENAICA : VIA_NORTE, i0 = Math.floor(k * 2.3) % R.length, a = R[i0], b = R[(i0 + 1) % R.length], t = rnd();
    const extra = k === 2 || k === 7 ? anfora : k === 6 ? hidria : null;   // escravizados com ânfora no ombro; mulher com hídria na cabeça
    const w = nova(scene, o, extra);
    w.rota = R; w.i = (i0 + 1) % R.length; w.x = a[0] + (b[0] - a[0]) * t; w.z = a[1] + (b[1] - a[1]) * t; [w.tx, w.tz] = R[w.i];
    w.sp = .95 + rnd() * .5; w.espera = rnd() * 2; w.f.g.position.set(w.x, groundY(w.x, w.z), w.z);
  });
  for (let i = 0; i < 6; i++) nova(scene, i % 3 === 2 ? { dress: true, tunic: TUN[(i + 2) % 7], veil: TUN[(i + 5) % 7] } : { tunic: TUN[(i + 4) % 7], himation: TUN[(i + 1) % 7], beard: rnd() > .3 });   // mais gente andando pela praça
}

function carregadores(scene) {
  const rota = (w, R, sp) => { w.rota = R; w.i = 1; [w.x, w.z] = R[0]; [w.tx, w.tz] = R[1]; w.sp = sp; w.espera = 0; w.f.g.position.set(w.x, groundY(w.x, w.z), w.z); };
  const cesto = () => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, .36, 10), new THREE.MeshStandardMaterial({ color: 0xa8825a, roughness: 1 })); return c; };
  const c = nova(scene, { tunic: 0x8a7a62, short: true, beard: true }); rota(c, ROTA_CARRINHO, 1.0); c.f.tarefa = () => { c.f.arms[0].rotation.x = c.f.arms[1].rotation.x = -.7; };
  const m = nova(scene, { tunic: 0x76764f, short: true, beard: true, cap: 0x8c6c4e }); rota(m, ROTA_BURRO, 1.05);
  const carrinho = new THREE.Group(), burro = new THREE.Group(); scene.add(carrinho, burro); carrinho.visible = burro.visible = false;
  modelo('0ad/handcart.glb', 2.3).then(h => { if (h) { h.children[0].rotation.y = Math.PI / 2; carrinho.add(h); const b = cesto(); b.position.y = .85; carrinho.add(b); } });
  modelo('0ad/donkey.glb', 1.9).then(h => { if (h) { burro.add(h); for (const s of [-1, 1]) { const b = cesto(); b.scale.setScalar(.8); b.position.set(s * .42, 1.0, 0); burro.add(b); } } });
  c.acomp = { g: carrinho, d: 1.45 }; m.acomp = { g: burro, d: -1.8 }; PASSANTES.carregador = c;
}

const _fr = new THREE.Frustum(), _pv = new THREE.Matrix4(), _esf = new THREE.Sphere(), _c = new THREE.Vector3();
let faltaCorte = true;
export function atualizarPassantes(dt) {
  if (!W.length) return;
  camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv);
  for (const w of W) {
    if (w.ocupado) continue;   // D-207: emprestado a um acontecimento
    let d = Math.hypot(w.tx - w.x, w.tz - w.z), sp = 0;
    if (w.rota && w.rota.corrida && d < .3) { w.i = (w.i + 1) % w.rota.length; [w.tx, w.tz] = w.rota[w.i]; d = Math.hypot(w.tx - w.x, w.tz - w.z); }
    if (w.seguir) {
      const L = w.seguir; w.tx = L.x - Math.sin(L.f.g.rotation.y) * 1.4; w.tz = L.z - Math.cos(L.f.g.rotation.y) * 1.4; d = Math.hypot(w.tx - w.x, w.tz - w.z);
      if (d > .4) sp = L.sp * 1.05;
    } else if (w.espera > 0) w.espera -= dt;
    else if (d < .3) {
      if (w.rota) { w.i = (w.i + 1) % w.rota.length; [w.tx, w.tz] = w.rota[w.i]; w.espera = .5; }
      else if (w.agua) { w.agua = w.agua === 1 ? 2 : 1; if (w.agua === 1) { [w.tx, w.tz] = w.fonte; w.espera = rnd() * 2; } else { alvo(w, PRAZA); w.espera = 3 + rnd() * 3; } }
      else { alvo(w, w.area); w.espera = rnd() * 4; }
    } else sp = w.sp;
    if (!w.seguir && sp && Math.hypot(P.x - w.x, P.z - w.z) < 1.1) sp = 0;   // não atropela Nikos
    if (sp && d > .01) {
      const nx = w.x + (w.tx - w.x) / d * sp * dt, nz = w.z + (w.tz - w.z) / d * sp * dt;
      const parede = !w.seguir && solidHit(nx, nz, .05);   // linhaLivre não olha os primeiros 0,35 u: sem isto, quem sai de perto de uma estátua cortava a quina dela
      if (parede && parede.t !== 'c' && w.rota && w.rota.corrida) { if (Math.hypot(P.x - w.x, P.z - w.z) > PERTO) { w.x = w.tx; w.z = w.tz; } else { w.i = (w.i + 1) % w.rota.length; [w.tx, w.tz] = w.rota[w.i]; w.espera = 1; } }
      else if (parede && parede.t !== 'c') { if (w.rota) w.espera = .5; else alvo(w, w.area || PRAZA); }
      else if (w.seguir && !canStand(nx, nz)) { w.x = w.seguir.x; w.z = w.seguir.z; } else { w.x = nx; w.z = nz; }
      let da = Math.atan2(w.tx - w.x, w.tz - w.z) - w.f.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.f.g.rotation.y += da * Math.min(1, dt * 5);
    }
    const y = groundY(w.x, w.z), perto = Math.hypot(P.x - w.x, P.z - w.z) < (w.perto || PERTO) && _fr.intersectsSphere(_esf.set(_c.set(w.x, y + 1, w.z), 2));
    if (w.f.g.visible !== perto) w.f.g.visible = perto;
    if (w.acomp) { const r = w.f.g.rotation.y, ax = w.x + Math.sin(r) * w.acomp.d, az = w.z + Math.cos(r) * w.acomp.d; w.acomp.g.visible = perto; w.acomp.g.position.set(ax, groundY(ax, az), az); w.acomp.g.rotation.y = r; }
    if (!perto) continue;
    w.f.g.position.set(w.x, y, w.z); w.f.anim(dt, sp); if (w.f.tarefa) w.f.tarefa(performance.now() / 1000);
  }
  if (faltaCorte) faltaCorte = W.some(w => !permitirCorte(w.f) && !w.f.cortavel);
}
