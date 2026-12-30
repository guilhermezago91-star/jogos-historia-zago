// Pequena procissão da festa de Hefesto (Hefestia), diante do Hefesteion (D-204). Prancha: docs/referencia/Procissao-no-Hefesteion.png.
// Doze pessoas e um boi vêm da Ágora em fila, dão a volta no altar com ele à direita, param diante do fogo e voltam à praça.
// O sacrifício não é mostrado. Medidas em u; ângulo 0 olha para +z; na pessoa, x positivo é a esquerda dela.
import { P } from '../estado.js';
import { camera } from '../motor/cena.js';
import { criarVivo, tocar } from '../motor/novos-modelos.js';
import { criarFigura } from '../personagens/figura.js';
import { apontar } from '../personagens/animado.js';
import { permitirCorte } from '../personagens/npcs.js';
import { addOBB, canStand, groundY } from './colisao.js';
import { criarFogo } from './fogo.js';
import { Batch } from './geometria.js';

export const ALTAR_HEFESTO = { x: -67, z: -34.6 };
export const ROTA = [[-21.5, -33.5], [-25, -29.8], [-34, -28.8], [-46, -30.4], [-53, -32.4], [-58, -33.6], [-62, -32.2], [-66, -31.5], [-69.4, -32.2], [-70.9, -34.6], [-69.4, -37.2], [-65, -38], [-58, -37.4], [-50, -38.7], [-34, -39.3], [-25, -37.4]];
export const PROCISSAO = { gente: [], boi: null, s: 0, vel: 0, parada: 0, pronta: false, comprimento: 0 };
const VEL = .75, PARADA = 15, LONGE = 70, BRONZE = 0xc9973f, FOLHA = 0x6f8a45, FITA = 0x8c2f45, PURPURA = 0x7b2a4a;
const curva = new THREE.CatmullRomCurve3(ROTA.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); curva.arcLengthDivisions = 600;
const L = PROCISSAO.comprimento = curva.getLength(), _a = new THREE.Vector3(), _t = new THREE.Vector3();
const volta = s => ((s % L) + L) % L;
export function noCaminho(s) { const u = volta(s) / L; curva.getPointAt(u, _a); curva.getTangentAt(u, _t); return [_a.x, _a.z, Math.atan2(_t.x, _t.z)]; }
const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- objetos ---------- */
const G = {}, geo = (n, f) => G[n] || (G[n] = f());
const cil = (r1, r2, h, n = 8) => geo(`c${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n)), bola = () => geo('b', () => new THREE.SphereGeometry(1, 8, 6));
const lado2 = m => { m.material.side = THREE.DoubleSide; return m; };
function ramo(alt = .55) {      // ramo de oliveira: haste e folhas aos pares, com a mão na base
  const b = new Batch(); b.parte(cil(.008, .012, 1, 5), 0x6b5a34, 0, alt / 2 - .08, 0, { sy: alt });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.parte(bola(), i % 2 ? FOLHA : 0x8aa05c, s * .045, .05 + i * (alt - .16) / 7, (i % 3 - 1) * .02, { sx: .06, sy: .014, sz: .02, rz: s * .7 });
  return b.mesh();
}
function coroa() {              // coroa de folhas na cabeça
  const b = new Batch(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b.parte(bola(), i % 2 ? FOLHA : 0x8aa05c, Math.sin(a) * .1, (i % 2) * .01, Math.cos(a) * .12, { sx: .034, sy: .016, sz: .014, ry: a, rz: i % 2 ? .4 : -.3 }); }
  return b.mesh();
}
function cesto() {              // kanoun: cesto raso de três alças, coberto por um pano
  const b = new Batch(); b.parte(cil(.25, .15, .08, 14), BRONZE, 0, .04, 0); b.parte(cil(.262, .262, .016, 14), 0xe0b659, 0, .083, 0); b.parte(bola(), 0xf1e6d0, 0, .085, 0, { sx: .2, sy: .05, sz: .2 });
  const alca = geo('alca', () => new THREE.TorusGeometry(.055, .011, 5, 10)); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.parte(alca, 0xe0b659, Math.sin(a) * .235, .14, Math.cos(a) * .235, { ry: a, sy: 1.3 }); }
  return b.mesh();
}
function hidria() {
  const perfil = [[0, 0], [.07, 0], [.06, .035], [.15, .16], [.17, .26], [.13, .34], [.06, .38], [.055, .43], [.085, .46], [0, .455]];
  const b = new Batch(); b.parte(geo('hid', () => new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(...p)), 14)), BRONZE, 0, 0, 0);
  const alca = geo('alcaH', () => new THREE.TorusGeometry(.05, .012, 5, 10)); for (const s of [-1, 1]) b.parte(alca, 0xe0b659, s * .175, .27, 0, {});
  return lado2(b.mesh());
}
function trombeta() {           // salpinx: tubo reto e comprido, com a boca em sino; a embocadura fica na origem e o tubo vai para +z
  const b = new Batch(); b.parte(cil(.012, .009, 1.0, 8), BRONZE, 0, 0, .5, { rx: Math.PI / 2 }); b.parte(cil(.065, .014, .13, 12), 0xe0b659, 0, 0, 1.05, { rx: Math.PI / 2 }); b.parte(cil(.018, .012, .03, 8), 0xefe4cc, 0, 0, 0, { rx: Math.PI / 2 });
  return lado2(b.mesh());
}
function aulo() {
  const b = new Batch(); for (const s of [-1, 1]) b.parte(cil(.011, .009, .46, 7), 0xa9713d, s * .05, 0, .23, { rx: Math.PI / 2, ry: 0, rz: -s * .2 }); return b.mesh();
}
function bandeja() {            // skaphe: bandeja de metal com bolos e favos de mel
  const b = new Batch(); b.parte(cil(.21, .13, .05, 14), 0xb9bfc4, 0, 0, 0, { sx: 1.15 }); b.parte(cil(.19, .19, .008, 14), 0x8f979d, 0, .024, 0, { sx: 1.15 });
  for (const [x, z, c, r] of [[-.12, .02, 0xd9a544, .06], [.02, .07, 0xead9b0, .065], [.12, -.02, 0xc98a3a, .06], [-.01, -.07, 0xd9a544, .055]]) b.parte(bola(), c, x, .05, z, { sx: r, sy: r * .65, sz: r });
  return b.mesh();
}
function martelo() {
  const b = new Batch(); b.parte(cil(.013, .015, .42, 6), 0x8a5a30, 0, .13, 0); b.box(0, .3, 0, .07, .075, .17, 0, 0x7d8388); return b.mesh();
}

/* ---------- braços: a mão vai até o objeto (ombro, cotovelo e punho), nas medidas da pessoa ---------- */
const _o = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
function mao(f, bracos, alvo, polo) {
  const [ua, la, ha] = bracos; _o.setFromMatrixPosition(ua.matrixWorld); _c.setFromMatrixPosition(la.matrixWorld); _p.setFromMatrixPosition(ha.matrixWorld);
  const a = _o.distanceTo(_c), b = _c.distanceTo(_p); f.g.localToWorld(_v.set(...alvo)); _q.copy(f.g.quaternion);
  const dir = _w.copy(_v).sub(_o), d = Math.min(dir.length(), (a + b) * .995); dir.normalize();
  const cos = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), p = new THREE.Vector3(...polo).applyQuaternion(_q); p.addScaledVector(dir, -p.dot(dir)).normalize();
  const cot = new THREE.Vector3().copy(dir).multiplyScalar(cos).addScaledVector(p, Math.sqrt(1 - cos * cos)), alvoM = _v.clone();
  apontar(ua, la, cot.normalize()); apontar(la, ha, alvoM.sub(_c.setFromMatrixPosition(la.matrixWorld)).normalize());
}

/* ---------- quem vai na procissão, na ordem da prancha ----------
   d: distância até quem vai à frente; e/r: ponto da mão esquerda/direita a partir da base da cabeça; obj: [objeto, posição, giro]; topo: objeto sobre a cabeça */
const BAIXO = [0, -1, -.4], FORA_E = [.8, -.6, -.2], FORA_D = [-.8, -.6, -.2];
const QUEM = [
  { n: 'moça com o cesto', o: { dress: true, tunic: 0xe8c66a }, topo: cesto, r: [-.2, .27, .04], polo: [-1, .1, .2] },
  { n: 'trombeteiro', d: 1.45, o: { short: true, tunic: 0xb5633a }, coroa: 1, obj: [trombeta, [0, .05, .15], [-.16, 0, 0]], r: [-.035, .06, .4], e: [.035, .02, .27] },
  { n: 'aulista', d: 1.3, o: { tunic: 0x56708a, beard: false }, coroa: 1, obj: [aulo, [0, .05, .14], [.42, 0, 0]], r: [-.075, -.05, .33], e: [.075, -.05, .33] },
  { n: 'sacerdote', d: 1.3, o: { tunic: 0xf3ecdc, himation: 0xefe6d2, beard: true, hair: 0xb9b2a4 }, coroa: 1, obj: [ramo, [-.19, -.3, .33], [.12, 0, .1]], r: [-.19, -.33, .31] },
  { n: 'condutor da frente', d: 1.4, o: { short: true, tunic: 0xd8c49a }, coroa: 1, puxa: 1, e: [.26, -.5, -.18] },
  { n: 'boi', d: 1.75 },
  { n: 'condutor de trás', d: 1.95, o: { short: true, tunic: 0x9a8a5c, beard: true }, coroa: 1, obj: [() => ramo(.45), [-.17, -.33, .36], [.5, 0, .05]], r: [-.17, -.36, .33] },
  { n: 'mulher com a hídria', d: 1.4, o: { dress: true, tunic: 0xc9b083, veil: 0xf0e6d0 }, topo: hidria, r: [-.17, .33, .03], polo: [-1, .1, .2] },
  { n: 'meteco', d: 1.4, o: { tunic: 0xe4d6bb, himation: PURPURA, beard: true }, obj: [bandeja, [0, -.27, .36], [0, 0, 0]], r: [-.2, -.29, .32], e: [.2, -.29, .32] },
  { n: 'meteca', d: 1.3, o: { dress: true, tunic: PURPURA }, obj: [bandeja, [0, -.27, .36], [0, 0, 0]], r: [-.2, -.29, .32], e: [.2, -.29, .32] },
  { n: 'ferreiro', d: 1.3, o: { short: true, tunic: 0x7a5a3c, beard: true, cap: 0xe6dcc6 }, obj: [martelo, [-.19, -.3, .3], [.25, 0, 0]], r: [-.19, -.31, .28] },
  { n: 'cidadão', d: 1.3, o: { tunic: 0xe9e1cf, himation: 0x8f6a45, beard: true }, coroa: 1, obj: [ramo, [-.19, -.3, .33], [.12, 0, .1]], r: [-.19, -.33, .31] },
  { n: 'menino', d: 1.2, o: { short: true, tunic: 0xdac07c }, s: .72, coroa: 1, obj: [ramo, [-.18, -.3, .33], [.12, 0, .1]], r: [-.18, -.33, .31] },
];

function vestir(w) {            // o corpo animado chegou: objetos no lugar, medidos a partir da cabeça desta pessoa
  const f = w.f, q = w.q; if (!f.ossos) return; f.g.updateWorldMatrix(true, true);
  const local = o => f.g.worldToLocal(o.getWorldPosition(new THREE.Vector3())), c = w.cab = local(f.ossos.Head);
  const por = (m, x, y, z) => { m.position.set(c.x + x, c.y + y, c.z + z); f.g.add(m); return m; };
  if (q.coroa) f.ossos.Head.attach(por(coroa(), 0, .155, .012));
  if (q.topo) f.ossos.Head.attach(por(q.topo(), 0, .235, .012));
  if (q.obj) por(q.obj[0](), ...q.obj[1]).rotation.set(...q.obj[2]);
  const e = local(f.ossos.upperarm_l).x > 0, l = ['l', 'r'].map(k => ['upperarm_', 'lowerarm_', 'hand_'].map(n => f.ossos[n + k])); w.bracoE = l[e ? 0 : 1]; w.bracoD = l[e ? 1 : 0];
}
function enfeitar(v) {          // boi claro, com fitas vermelhas no corpo e guirlanda de folhas no pescoço
  let pele = null;
  v.o.traverse(m => {
    if (!m.isSkinnedMesh) return; const n = m.material.name; if (!pele || m.geometry.attributes.position.count > pele.geometry.attributes.position.count) pele = m;
    if (!/Coat|Hair|Horn/.test(n)) return; m.material = m.material.clone(); m.material.vertexColors = false; m.material.color.setHex(n === 'Horn' ? 0xd9a544 : n === 'Hair' ? 0xb39a72 : 0xe2d0ae);
  });
  // contorno do corpo num corte (z), lido da própria pele: a fita fica justa, sem entrar no boi nem flutuar
  tocar(v, 'Idle', { aleatorio: false }); v.mixer.update(.01); v.g.updateMatrixWorld(true);
  const A = pele.geometry.attributes.position, pts = [], bm = new THREE.Matrix4(), b0 = new THREE.Vector3();
  const J = pele.geometry.attributes.skinIndex, W = pele.geometry.attributes.skinWeight, S = pele.skeleton;
  for (let i = 0; i < A.count; i++) {
    const p = new THREE.Vector3(); b0.set(A.getX(i), A.getY(i), A.getZ(i)).applyMatrix4(pele.bindMatrix);
    for (const [j, w] of [[J.getX(i), W.getX(i)], [J.getY(i), W.getY(i)], [J.getZ(i), W.getZ(i)], [J.getW(i), W.getW(i)]]) if (w) p.addScaledVector(new THREE.Vector3().copy(b0).applyMatrix4(bm.multiplyMatrices(S.bones[j].matrixWorld, S.boneInverses[j])), w);
    pts.push(v.g.worldToLocal(p));
  }
  const anel = (z, larg, yMin, n = 24, incl = 0) => {        // incl: o corte acompanha a inclinação do pescoço
    const P2 = pts.filter(p => Math.abs(p.z + (p.y - 1.1) * incl - z) < larg && p.y > yMin), ys = P2.map(p => p.y), cy = (Math.min(...ys) + Math.max(...ys)) / 2, R = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a); R.push(Math.max(.03, ...P2.filter(p => Math.abs(angulo(Math.atan2(p.x, p.y - cy) - a)) < .3).map(p => p.x * s + (p.y - cy) * c))); }
    return R.map((_, i) => { const a = i / n * 6.283, q = (R[(i + n - 1) % n] + R[i] * 2 + R[(i + 1) % n]) / 4 + .012, y = cy + Math.cos(a) * q; return new THREE.Vector3(Math.sin(a) * q, y, z - (y - 1.1) * incl); });
  };
  const prender = (m, osso) => { m.position.set(0, 0, 0); v.g.add(m); m.updateMatrixWorld(true); v.o.getObjectByName(osso).attach(m); };
  const fita = (pontos, larg, cor) => { const n = pontos.length, pos = []; pontos.forEach((a, i) => { const b = pontos[(i + 1) % n], q = (p, d) => [p.x, p.y, p.z + d]; pos.push(...q(a, -larg), ...q(b, -larg), ...q(b, larg), ...q(a, -larg), ...q(b, larg), ...q(a, larg)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: cor, side: THREE.DoubleSide })); };
  prender(fita(anel(.16, .1, .5), .035, FITA), 'Chest'); prender(fita(anel(-.3, .1, .5), .035, FITA), 'Spine');
  const g = new Batch(); anel(.62, .09, .55, 26, -.35).forEach((p, i) => { for (const s of [-1, 1]) g.parte(bola(), (i + (s > 0)) % 2 ? FOLHA : 0x8aa05c, p.x, p.y, p.z + s * .03, { sx: .055, sy: .045, sz: .03, rx: i, rz: s * .6 }); if (i % 4 === 0) g.parte(bola(), FITA, p.x * 1.06, p.y, p.z + .05, { sx: .03, sy: .03, sz: .03 }); });
  prender(g.mesh(), 'Neck1');
  const h = new Batch();   // fitas penduradas dos dois lados da testa
  for (const s of [-1, 1]) { h.box(s * .137, 1.2, 1.12, .012, .26, .035, 0, FITA); h.parte(bola(), FITA, s * .137, 1.2, 1.12, { sx: .02, sy: .035, sz: .025 }); } prender(h.mesh(), 'Head');
}

export function construirProcissao(scene) {
  const { x, z } = ALTAR_HEFESTO, y = groundY(x, z), b = new Batch();   // altar de pedra clara, comprido no sentido norte-sul, com moldura e guirlanda
  b.box(x, y - .1, z, 1.5, .26, 2.2, 0, 0xbdb196); b.box(x, y + .16, z, 1.16, .1, 1.86, 0, 0xd8cdb4); b.box(x, y + .26, z, .94, .66, 1.62, 0, 0xe6dcc6); b.box(x, y + .92, z, 1.06, .07, 1.74, 0, 0xd8cdb4); b.box(x, y + .99, z, 1.16, .11, 1.84, 0, 0xefe7d5);
  for (const s of [-1, 1]) { b.box(x, y + 1.1, z + s * .86, 1.1, .09, .12, 0, 0xe0d5bd); for (let i = 0; i < 22; i++) { const t = i / 21 * 2 % 1, k = i / 21; b.parte(bola(), i % 2 ? FOLHA : 0x8aa05c, x + s * .485, y + .8 - Math.sin(t * Math.PI) * .2, z - .7 + k * 1.4, { sx: .03, sy: .035, sz: .055, rx: i }); } }
  b.box(x, y + 1.1, z, .8, .03, 1.4, 0, 0x4a3a30); for (let i = 0; i < 6; i++) b.parte(cil(.05, .05, 1, 6), 0x5a3d28, x + (i % 2 ? .12 : -.12), y + 1.15 + (i % 3) * .03, z + (i - 2.5) * .18, { rz: Math.PI / 2, ry: i * .5, sy: .6 });
  const m = b.mesh(); m.name = 'altar-de-hefesto'; scene.add(m); addOBB(x, z, .62, .98, 0, 'altar-hefesto');
  const F = PROCISSAO.fogo = criarFogo({ lx: .3, lz: .55, alt: .8, linguas: 8, rolos: 14, subida: 4.5, abre: .8 }); F.g.position.set(x, y + 1.18, z); scene.add(F.g);

  let d = 0; PROCISSAO.sParada = 0; let melhor = 1e9;                    // a moça do cesto para ao norte do altar, com a fila em volta dele
  for (let s = 0; s < L; s += .1) { const [a, c] = noCaminho(s), e = Math.hypot(a + 63.4, c + 37.9); if (e < melhor) { melhor = e; PROCISSAO.sParada = s; } }
  PROCISSAO.s = PROCISSAO.sParada - 28;
  for (const q of QUEM) {
    d += q.d || 0; const w = { q, d, i: PROCISSAO.gente.length, x: 0, z: 0, rot: noCaminho(PROCISSAO.s - d)[2] }; PROCISSAO.gente.push(w);
    if (q.o) { const f = w.f = criarFigura(q.o); f.g.scale.setScalar(q.s || 1); f.g.visible = false; f.aoAnimar = () => vestir(w); scene.add(f.g); }
    else criarVivo('bull', { s: .82 }).then(v => { if (!v) return; enfeitar(v); w.v = PROCISSAO.boi = v; v.g.visible = false; scene.add(v.g); });
  }
  const corda = PROCISSAO.corda = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, 1, 5), new THREE.MeshLambertMaterial({ color: 0x9a7b4a })); corda.visible = false; corda.frustumCulled = false; scene.add(corda);   // do focinho do boi à mão do condutor
  PROCISSAO.pronta = true;
}

const _fr = new THREE.Frustum(), _pv = new THREE.Matrix4(), _esf = new THREE.Sphere();
export function atualizarProcissao(dt, t) {
  const R = PROCISSAO; if (!R.pronta) return;
  R.quadro = (R.quadro || 0) + 1; let espera = false;                                                    // Nikos no caminho: a fila espera
  for (const w of R.gente) { const dx = P.x - w.x, dz = P.z - w.z, fr = dx * Math.sin(w.rot) + dz * Math.cos(w.rot), l = Math.abs(dx * Math.cos(w.rot) - dz * Math.sin(w.rot)), alcance = w.q.o ? 1.1 : 1.9; if (fr > 0 && fr < alcance && l < .6) espera = true; }
  if (R.parada > 0) { R.parada -= dt; R.vel = 0; if (R.parada <= 0) R.saiu = true; }
  else {
    R.vel += ((espera ? 0 : VEL) - R.vel) * Math.min(1, dt * 3); if (espera && R.vel < .04) R.vel = 0;
    const falta = volta(R.sParada - R.s), passo = R.vel * dt;
    if (!R.saiu && falta <= passo) { R.s = R.sParada; R.parada = PARADA; } else { R.s = volta(R.s + passo); if (R.saiu && falta > 1 && falta < L - 1) R.saiu = false; }
  }
  const noAltar = R.parada > .8, perto = Math.hypot(P.x - ALTAR_HEFESTO.x, P.z - ALTAR_HEFESTO.z) < 90;
  R.fogo.g.visible = perto; if (perto) R.fogo.atualizar(t);
  camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv);
  for (const w of R.gente) {
    const [x, z, rot] = noCaminho(R.s - w.d); w.x = x; w.z = z;
    const alvo = noAltar && w.q.o ? Math.atan2(ALTAR_HEFESTO.x - x, ALTAR_HEFESTO.z - z) : rot; w.rot += angulo(alvo - w.rot) * Math.min(1, dt * 2.4);
    for (const k of w.q.o ? [0] : [-.7, 0, .7]) {                        // Nikos não atravessa quem passa
      const cx = x + Math.sin(rot) * k, cz = z + Math.cos(rot) * k, dx = P.x - cx, dz = P.z - cz, d = Math.hypot(dx, dz), raio = w.q.o ? .5 : .75;
      if (d < raio && d > .001) { const nx = cx + dx / d * raio, nz = cz + dz / d * raio; if (canStand(nx, nz)) { P.x = nx; P.z = nz; } }
    }
    const g = w.f ? w.f.g : w.v && w.v.g; if (!g) continue;
    const y = groundY(x, z), ver = Math.hypot(P.x - x, P.z - z) < LONGE && _fr.intersectsSphere(_esf.set(_a.set(x, y + 1, z), 2)); if (g.visible !== ver) g.visible = ver; if (!ver) continue;
    g.position.set(x, y, z); g.rotation.y = w.rot;
    if (w.v) { tocar(w.v, R.vel > .1 ? 'Walk' : 'Idle', { escala: R.vel > .1 ? R.vel / .8 : 1 }); w.v.mixer.update(dt); continue; }
    const f = w.f; if (!f.cortavel) permitirCorte(f); w.dt = (w.dt || 0) + dt;
    if (f.mixer && ((R.quadro + w.i) & 1) && Math.hypot(camera.position.x - x, camera.position.z - z) > 7) continue;   // a mais de 7 u da câmera, metade das pessoas se mexe num quadro e metade no outro
    const antes = f.mixer ? f.mixer.time : 0; f.anim(w.dt, R.vel); w.dt = 0;
    if (!w.bracoE || f.mixer.time === antes) continue;                   // de longe o corpo mexe menos vezes; os braços acompanham
    f.g.updateMatrixWorld(true); const q = w.q, c = w.cab, em = p => [c.x + p[0], c.y + p[1], c.z + p[2]];
    if (q.r) mao(f, w.bracoD, em(q.r), q.polo || (q.obj && q.e ? FORA_D : BAIXO)); if (q.e) mao(f, w.bracoE, em(q.e), q.obj ? FORA_E : BAIXO);
  }
  const c = R.gente.find(w => w.q.puxa), k = R.corda; k.visible = !!(c.bracoE && R.boi && c.f.g.visible && R.boi.g.visible); if (!k.visible) return;
  R.boi.g.updateMatrixWorld(true); (R.jaw || (R.jaw = R.boi.o.getObjectByName('Jaw'))).getWorldPosition(_o); c.bracoE[2].getWorldPosition(_p); _o.y -= .06;
  k.position.copy(_o).add(_p).multiplyScalar(.5); k.scale.y = _o.distanceTo(_p); k.quaternion.setFromUnitVectors(_c.set(0, 1, 0), _v.copy(_p).sub(_o).normalize());
}
