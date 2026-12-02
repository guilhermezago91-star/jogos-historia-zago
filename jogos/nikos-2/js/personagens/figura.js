// Figura humana procedural do Nikos original (makeFigure), com a animação de andar e de gesto.
// Opções usadas: tunic, himation, skin, hair, beard, dress, short, veil, proprio (materiais exclusivos, para poder ficar transparente).

const CABELOS = [0x2e2018, 0x3a2a1c, 0x241a12, 0x4a3424];
const SKIN = [0xc79a74, 0xb4865f, 0xd2a682, 0x9c6c4a, 0xa87650];
const _mc = new Map();
function fm(c, kind, proprio) {
  const k = c + '|' + kind;
  if (!proprio && _mc.has(k)) return _mc.get(k);
  const col = new THREE.Color(c);
  if (kind === 'cloth' || kind === 'ds') { const l = col.r * .3 + col.g * .59 + col.b * .11; col.lerp(new THREE.Color(l, l, l), .18); }
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: kind === 'skin' ? .62 : kind === 'hair' ? .8 : .95, metalness: 0, side: kind === 'ds' ? THREE.DoubleSide : THREE.FrontSide });
  if (!proprio) _mc.set(k, m);
  return m;
}
const _m4 = (x, y, z, sx, sy, sz, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(sx, sy, sz));
function mergeGeos(list) {
  const pos = [], nor = [];
  list.forEach(([g, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); pos.push(q.attributes.position.array); nor.push(q.attributes.normal.array); });
  const cat = a => { let n = 0; a.forEach(x => n += x.length); const r = new Float32Array(n); let k = 0; a.forEach(x => { r.set(x, k); k += x.length; }); return r; };
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(cat(pos), 3)); out.setAttribute('normal', new THREE.BufferAttribute(cat(nor), 3));
  return out;
}
// tecido com dobras: perfil girado em volta do corpo, ondulando mais perto da barra
export function clothGeo(profile, folds, amp, seg = 28, phiStart = 0, phiLen = Math.PI * 2) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLen);
  const q = g.attributes.position, yT = Math.max(...profile.map(p => p[1])), yB = Math.min(...profile.map(p => p[1]));
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), th = Math.atan2(x, z), k = Math.pow(Math.max(0, (yT - y) / (yT - yB)), 1.2);
    const f = 1 + amp * k * (Math.sin(th * folds) * .7 + Math.sin(th * folds * 2.3 + 1.7) * .3); q.setX(i, x * f); q.setZ(i, z * f);
  }
  g.computeVertexNormals(); return g;
}
let FG = null;
function geos() {
  if (FG) return FG;
  FG = {
    tunic: clothGeo([[.22, .5], [.205, .75], [.19, .95], [.172, 1.08], [.185, 1.2], [.205, 1.34], [.21, 1.43], [.175, 1.5], [.07, 1.56]], 11, .09, 22),
    short: clothGeo([[.215, .64], [.2, .8], [.19, .95], [.172, 1.08], [.185, 1.2], [.205, 1.34], [.21, 1.43], [.175, 1.5], [.07, 1.56]], 11, .08, 22),
    dress: clothGeo([[.3, .04], [.27, .35], [.23, .7], [.2, .95], [.172, 1.06], [.19, 1.2], [.205, 1.34], [.205, 1.43], [.17, 1.5], [.07, 1.56]], 14, .1, 24),
    mantle: clothGeo([[.27, .36], [.25, .7], [.235, 1.0], [.235, 1.2], [.25, 1.38], [.2, 1.5]], 9, .13, 18, Math.PI * .15, Math.PI * 1.55),
    veil: clothGeo([[.32, .42], [.28, .8], [.24, 1.15], [.22, 1.38], [.19, 1.52], [.13, 1.62]], 10, .12, 18, Math.PI * .3, Math.PI * 1.4),
    leg: mergeGeos([[new THREE.CylinderGeometry(.072, .046, .86, 7), _m4(0, -.43, 0, 1, 1, 1)], [new THREE.BoxGeometry(.085, .045, .22), _m4(0, -.875, .045, 1, 1, 1)]]),
    head: mergeGeos([[new THREE.SphereGeometry(.105, 12, 9), _m4(0, 1.71, 0, .94, 1.13, 1.04)], [new THREE.CylinderGeometry(.046, .05, .13, 7), _m4(0, 1.6, 0, 1, 1, 1)], [new THREE.ConeGeometry(.019, .055, 4), _m4(0, 1.7, .104, 1, 1, 1, Math.PI / 2)]]),
    hair: new THREE.SphereGeometry(.114, 12, 7, 0, Math.PI * 2, 0, Math.PI * .58),
    hood: new THREE.SphereGeometry(.13, 12, 7, 0, Math.PI * 2, 0, Math.PI * .64),
    beard: new THREE.SphereGeometry(.072, 8, 6),
    arm: mergeGeos([[new THREE.CylinderGeometry(.05, .033, .62, 7), _m4(0, -.31, 0, 1, 1, 1)], [new THREE.SphereGeometry(.04, 6, 5), _m4(0, -.64, 0, .85, 1.25, .6)]]),
    cap: new THREE.ConeGeometry(.115, .22, 12),
    sash: new THREE.BoxGeometry(.13, .62, .035)
  };
  return FG;
}

export const FIGURAS = [];   // pessoas (menos Nikos), para animado.js trocar o corpo

export function criarFigura(o = {}) {
  const F = geos(), P = o.proprio, g = new THREE.Group();
  const skinHex = o.skin ?? SKIN[Math.floor(Math.random() * SKIN.length)], skin = fm(skinHex, 'skin', P);
  const oldBody = [], bodyItems = [], headItems = [];   // peças que a versão animada (animado.js) troca ou prende aos ossos
  const tun = fm(o.tunic ?? 0xe9e1cf, 'cloth', P);
  const hairM = fm(o.hair ?? CABELOS[Math.floor(Math.random() * CABELOS.length)], 'hair', P);
  const part = (geo, mat, x, y, z, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
  const legs = [-.095, .095].map(x => { const l = new THREE.Group(); l.position.set(x, .92, 0); g.add(l); oldBody.push(part(F.leg, o.trousers ? fm(o.trousers, 'cloth', P) : skin, 0, 0, 0, l)); return l; });
  bodyItems.push(part(o.dress ? F.dress : o.short ? F.short : F.tunic, tun, 0, 0, 0));
  oldBody.push(part(F.head, skin, 0, 0, 0));
  const hair = part(F.hair, hairM, 0, 1.725, -.012); hair.scale.set(.96, 1.08, 1.08); headItems.push(hair);
  const armMat = o.veil ? fm(o.veil, 'cloth', P) : skin;
  const arms = [-.205, .205].map(x => { const a = new THREE.Group(); a.position.set(x, 1.46, 0); a.rotation.z = x < 0 ? -.07 : .07; g.add(a); oldBody.push(part(F.arm, armMat, 0, 0, 0, a)); return a; });
  if (o.himation) {
    const hm = fm(o.himation, 'ds', P);
    const mt = part(F.mantle, hm, 0, 0, 0); mt.rotation.z = -.05;
    const sh = part(F.sash, hm, -.06, 1.27, .15); sh.rotation.z = -.62; bodyItems.push(mt, sh);
  }
  if (o.veil) { const vm = fm(o.veil, 'ds', P); const hd = part(F.hood, vm, 0, 1.71, -.018); hd.scale.set(1, 1.17, 1.12); headItems.push(hd); bodyItems.push(part(F.veil, vm, 0, 0, 0)); }
  if (o.beard) { const b = part(F.beard, hairM, 0, 1.625, .05); b.scale.set(1.15, 1.25, .95); headItems.push(b); }
  if (o.cap) { const c = part(F.cap, fm(o.cap, 'cloth', P), 0, 1.86, -.01); c.rotation.x = -.25; headItems.push(c); }
  if (o.dress) legs.forEach(l => { l.visible = false; });
  const f = { g, legs, arms, phase: 0, gesture: 0, raise: 0, raiseT: 0, skinHex, oldBody, bodyItems, headItems, proprio: !!P };
  // speed em unidades/s; parado (0) volta os braços e as pernas aos poucos
  f.anim = (dt, speed) => {
    f.phase += dt * speed * 2.2;
    const s = Math.min(1, speed / 2), sw = Math.sin(f.phase) * .55 * s;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw; arms[0].rotation.x = -sw * .6;
    const gest = f.gesture ? (-1.0 + Math.sin(performance.now() / 300 + f.gesture) * .3) : 0;
    f.raise += (f.raiseT - f.raise) * Math.min(1, dt * 6);
    arms[1].rotation.x = (sw * .6 + gest) * (1 - f.raise) - 2.9 * f.raise;
  };
  if (!P) FIGURAS.push(f);
  return f;
}
