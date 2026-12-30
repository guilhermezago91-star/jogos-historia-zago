// O campo de treino da Academia (D-193): terreiro de terra batida, de borda irregular, com pedras soltas, mato, dois bancos de pedra e
// ânforas. Modelo: a prancha «Liceu e Cinosarges» do professor (01-PRANCHAS, quadro do Cinosarges); a Academia não tem prancha própria.
// A área dos atletas continua sendo o retângulo ACADEMIA.palestra; só o desenho deixou de ser uma laje com moldura. Forma hipotética.
import { Hg } from './planta.js';
import { addOBB } from './colisao.js';
import { Batch } from './geometria.js';
import { anforaGeo } from './mercado.js';
import { plantar } from './flora-corredor.js';
import { carregarGLBLocal } from '../motor/assets.js';

const FOLGA = 1.6;   // quanto o desenho passa do retângulo, para a beirada se desmanchar no capim

export function construirPalestra(g, A) {
  let semente = 193; const R = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const hx = A.w / 2 + .5, hz = A.d / 2 + .5;
  // beirada: um retângulo de cantos muito arredondados, com ondulação (n = volta em radianos)
  const borda = n => {
    const c = Math.cos(n), s = Math.sin(n), r = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), -1 / 3.4), k = r * (1 + .045 * Math.sin(3 * n + 1) + .03 * Math.sin(7 * n + 2) + .015 * Math.sin(17 * n));
    return [c * hx * k, s * hz * k];
  };

  // terra batida: manchas, grãos e pegadas, desenhados na hora
  const W = A.w + 2 * FOLGA, D = A.d + 2 * FOLGA, E = 40, cv = document.createElement('canvas'); cv.width = Math.round(W * E); cv.height = Math.round(D * E);
  const c = cv.getContext('2d'), px = (x, z) => [(x + W / 2) * E, (z + D / 2) * E];
  const contorno = k => { c.beginPath(); for (let i = 0; i <= 180; i++) { const [x, z] = borda(i / 180 * Math.PI * 2); c[i ? 'lineTo' : 'moveTo'](...px(x * k, z * k)); } c.closePath(); };
  c.save(); c.shadowColor = 'rgba(176,142,96,1)'; c.shadowBlur = .9 * E; c.fillStyle = '#b4925f'; contorno(.985); c.fill(); c.restore();
  c.save(); contorno(1); c.clip();
  const mancha = (x, z, r, cor) => { const [a, b] = px(x, z), gr = c.createRadialGradient(a, b, 0, a, b, r * E); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(a - r * E, b - r * E, 2 * r * E, 2 * r * E); };
  for (let i = 0; i < 70; i++) mancha((R() - .5) * A.w, (R() - .5) * A.d, .8 + R() * 2.6, R() < .5 ? 'rgba(214,186,136,.30)' : 'rgba(128,96,60,.22)');
  mancha(-3.2, 2.6, 2.6, 'rgba(120,88,52,.45)');   // revolvido onde os dois lutam
  for (let i = 0; i < 9000; i++) { const [a, b] = px((R() - .5) * W, (R() - .5) * D), t = R(); c.fillStyle = t < .5 ? 'rgba(92,70,44,.28)' : 'rgba(236,214,170,.34)'; c.fillRect(a, b, 1 + R() * 2.2, 1 + R() * 2.2); }
  const pegada = (x, z, ang) => { const [a, b] = px(x, z); c.save(); c.translate(a, b); c.rotate(ang); c.fillStyle = 'rgba(96,70,42,.30)'; c.beginPath(); c.ellipse(0, 0, .07 * E, .14 * E, 0, 0, Math.PI * 2); c.fill(); c.restore(); };
  for (let t = 0; t < 22; t++) { let x = (R() - .5) * (A.w - 4), z = (R() - .5) * (A.d - 4); const ang = R() * Math.PI * 2; for (let i = 0; i < 9; i++) { const lado = i % 2 ? .13 : -.13; pegada(x + Math.cos(ang) * lado, z + Math.sin(ang) * lado, ang); x += Math.sin(ang) * .42; z -= Math.cos(ang) * .42; } }
  c.restore();
  const geo = new THREE.PlaneGeometry(W, D, 30, 28).rotateX(-Math.PI / 2), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, Hg(A.x + P.getX(i), A.z + P.getZ(i)) + .035);
  geo.computeVertexNormals();
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const chao = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  chao.position.set(A.x, 0, A.z); chao.receiveShadow = true; chao.name = 'palestra: terra batida'; g.add(chao);

  // pedras soltas na beirada, com falhas (rasas: passa-se por cima)
  const pedras = [], o = new THREE.Object3D(), cor = new THREE.Color();
  for (let n = 0; n < Math.PI * 2; n += .052 + R() * .02) {
    if (R() < .22 || Math.sin(n * 5 + .7) > .86) continue;
    const [x, z] = borda(n); pedras.push([A.x + x * (1 + (R() - .5) * .04), A.z + z * (1 + (R() - .5) * .04), .11 + Math.pow(R(), 2) * .19]);
  }
  const P3 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), pedras.length);
  pedras.forEach(([x, z, e], i) => {
    o.position.set(x, Hg(x, z) + e * .2, z); o.rotation.set(R() * .5, R() * 6.28, R() * .5); o.scale.set(e * (1 + R() * .6), e * .62, e * (.8 + R() * .5)); o.updateMatrix(); P3.setMatrixAt(i, o.matrix);
    const t = R(); P3.setColorAt(i, cor.setRGB(.48 + t * .18, .43 + t * .16, .34 + t * .13));
  });
  P3.receiveShadow = true; P3.name = 'palestra: pedras da beirada'; g.add(P3);

  // bancos simples e ânforas, fora da areia
  const bt = new Batch(), PEDRA = 0xb3a993, BARRO = 0xb0603a;
  for (const [dx, dz] of [[-3.5, -hz - 1.1], [4.5, hz + 1.1]]) {
    const x = A.x + dx, z = A.z + dz, y = Hg(x, z);
    bt.box(x, y + .38, z, 2.1, .14, .55, 0, PEDRA);
    for (const l of [-.75, .75]) bt.box(x + l, y, z, .28, .38, .46, 0, 0x9a917d);
    addOBB(x, z, 1.05, .28, 0, 'palestra');
    for (const [a, b, s] of [[1.4, .05, 1.1], [1.72, -.18, .9]]) bt.parte(anforaGeo(), BARRO, x + a, y, z + b, { sx: s, sy: s, sz: s });
    addOBB(x + 1.55, z - .06, .32, .26, 0, 'palestra');
  }
  const m = bt.mesh(); m.castShadow = m.receiveShadow = true; m.name = 'palestra: bancos e ânforas'; g.add(m);

  // mato baixo em volta (o mesmo arbusto da estrada); fica livre o lado do bebedouro e o da frente do ginásio
  const mato = [];
  for (let n = 0; n < Math.PI * 2; n += .2 + R() * .14) {
    const [x, z] = borda(n), k = 1.12 + R() * .1, X = A.x + x * k, Z = A.z + z * k;
    if (Math.hypot(X - (A.x - A.w / 2 - 3.2), Z - (A.z - 3.5)) < 3 || mato.length > 30) continue;
    if ([[-3.5, -hz - 1.1], [4.5, hz + 1.1]].some(([dx, dz]) => Math.hypot(X - A.x - dx - .5, Z - A.z - dz) < 2.6)) continue;
    mato.push([X, Z, .6 + R() * .8, R() * 6.28]);
  }
  carregarGLBLocal('modelos/0ad/flora-bushes-medit-scrub-01.glb').then(gl => plantar(g, gl, mato, .75, 0x5f7a3f)).catch(e => console.warn('Mato da palestra não carregado:', e && e.message));
}
