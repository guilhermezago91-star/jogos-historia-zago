// Geometria em lote: muitas caixas/extrusões numa malha só, fitas que seguem o terreno e ladrilhos para raycast.
let BOXT = null;
export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.tris = 0; }
  box(cx, y0, cz, w, h, d, rotY, hex) {
    if (!BOXT) BOXT = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, y0 + h / 2, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY || 0), new THREE.Vector3(w, h, d));
    const nm = new THREE.Matrix3().getNormalMatrix(m), col = new THREE.Color(hex);
    const P = BOXT.attributes.position, N = BOXT.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(col.r, col.g, col.b);
    }
    this.tris += P.count / 3;
  }
  geom(g, hex) {
    const col = new THREE.Color(hex), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(col.r, col.g, col.b); }
    this.tris += P.count / 3;
  }
  // qualquer geometria, posicionada (x,y,z), girada (rx,ry,rz) e escalada (sx,sy,sz)
  parte(geo, hex, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    if (!g.attributes.normal) g.computeVertexNormals();
    this.geom(g, hex);
  }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
}

// Divide uma malha grande em ladrilhos (por centróide do triângulo): visual igual, raycast da câmera muito mais barato (D-018).
export function tileMesh(mesh, tile) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color, n = P.count / 3, B = {};
  for (let t = 0; t < n; t++) {
    const cx = (P.getX(3 * t) + P.getX(3 * t + 1) + P.getX(3 * t + 2)) / 3, cz = (P.getZ(3 * t) + P.getZ(3 * t + 1) + P.getZ(3 * t + 2)) / 3;
    const key = Math.floor(cx / tile) + ',' + Math.floor(cz / tile);
    (B[key] || (B[key] = [])).push(t);
  }
  const grp = new THREE.Group();
  for (const k in B) {
    const L = B[k], pos = new Float32Array(L.length * 9), nor = new Float32Array(L.length * 9), col = new Float32Array(L.length * 9);
    for (let a = 0; a < L.length; a++) for (let j = 0; j < 3; j++) {
      const v = 3 * L[a] + j, o = a * 9 + j * 3;
      pos[o] = P.getX(v); pos[o + 1] = P.getY(v); pos[o + 2] = P.getZ(v);
      nor[o] = N.getX(v); nor[o + 1] = N.getY(v); nor[o + 2] = N.getZ(v);
      col[o] = Cc.getX(v); col[o + 1] = Cc.getY(v); col[o + 2] = Cc.getZ(v);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    grp.add(new THREE.Mesh(gg, mesh.material));
  }
  g.dispose(); return grp;
}

function polyResample(pts, step) {
  const out = [{ x: pts[0][0], z: pts[0][1] }];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = 1; k <= n; k++) out.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n });
  }
  return out;
}
// fita (posições, cores, índices) ao longo de uma linha, seguindo hFn ou numa altura fixa
export function ribbon(pts, halfW, yOff, hFn, color, flatY) {
  const pos = [], idx = [], col = [], c = new THREE.Color(color), rs = polyResample(pts, 2.0), n = rs.length;
  for (let i = 0; i < n; i++) {
    const a = rs[Math.max(0, i - 1)], b = rs[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = -tz, nz = tx, p = rs[i];
    const lx = p.x + nx * halfW, lz = p.z + nz * halfW, rx = p.x - nx * halfW, rz = p.z - nz * halfW;
    pos.push(lx, (flatY !== undefined ? flatY : hFn(lx, lz)) + yOff, lz, rx, (flatY !== undefined ? flatY : hFn(rx, rz)) + yOff, rz);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < n - 1) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  return { pos, idx, col };
}
export function ribbonMesh(parts, opts) {
  const pos = [], idx = [], col = []; let base = 0;
  parts.forEach(r => {
    for (let i = 0; i < r.pos.length; i++) pos.push(r.pos[i]);
    for (let k = 0; k < r.col.length; k++) col.push(r.col[k]);
    r.idx.forEach(v => idx.push(v + base));
    base += r.pos.length / 3;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const nrm = []; for (let i = 0; i < pos.length / 3; i++) nrm.push(0, 1, 0);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, opts || {})));
}
