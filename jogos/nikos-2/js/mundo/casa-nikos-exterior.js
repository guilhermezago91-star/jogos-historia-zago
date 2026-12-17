// Exterior da Casa de Nikos (D-089, pedido do professor, 11/12/2026): casa ateniense comum de 415 a.C., sóbria e habitada.
// Embasamento de pedra irregular, paredes de adobe rebocadas, janelas pequenas e altas, porta de madeira de duas folhas e
// telhado de telhas lacônias de barro em três alas em volta do pátio. Tudo é geometria e desenho em canvas; a única imagem
// aproveitada é o reboco do casas.glb do 0 A.D. (o mesmo da D-082), por cima como grão.
// Só desenho: nada aqui cria colisão, piso ou obstáculo de câmera (as paredes de casa-nikos.js continuam sendo as donas disso).
// Coordenadas locais da casa: x leste, z sul, y a partir do chão da rua.
import { carregarGLB } from '../motor/assets.js';

// faces de fora das paredes (as paredes têm 0,55 de espessura em x=±9 e z=±8) e vão do portão
const FX = 9.275, FZ = 8.275, TOPO = 3.6, PORTAO = 2.42;
// telhado: beiral de fora, cumeeira e beiral do pátio
const TL = { xO: -9.75, zO: 8.75, xL: 9.62, xCume: -6.2, zCume: 6.0, xIn: -3.1, zIn: 3.65, yFora: 3.52, yCume: 4.74, yDentro: 3.56 };

export const EXTERIOR = { grupo: null, cobertura: null, centro: [0, 0], y: 0 };

let semente = 415;
const R = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + (b - a) * R();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- lote de triângulos com cor por vértice e UV projetada pela direção da face ---------- */
function Lote(escalaUV) {
  const p = [], c = [], u = [];
  const a = V(), b = V(), n = V();
  function tri(A, B, C, cor) {
    n.copy(a.subVectors(B, A)).cross(b.subVectors(C, A));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (const q of [A, B, C]) {
      p.push(q.x, q.y, q.z); c.push(cor.r, cor.g, cor.b);
      if (ay >= ax && ay >= az) u.push(q.x / escalaUV, q.z / escalaUV);
      else if (ax > az) u.push(q.z / escalaUV, q.y / escalaUV);
      else u.push(q.x / escalaUV, q.y / escalaUV);
    }
  }
  const quad = (A, B, C, D, cor) => { tri(A, B, C, cor); tri(A, C, D, cor); };
  function geo(g, cor, matriz) {
    const h = g.index ? g.toNonIndexed() : g.clone(); if (matriz) h.applyMatrix4(matriz);
    const P = h.attributes.position;
    for (let i = 0; i < P.count; i += 3) tri(V().fromBufferAttribute(P, i), V().fromBufferAttribute(P, i + 1), V().fromBufferAttribute(P, i + 2), cor);
    h.dispose();
  }
  const caixa = (w, h, d, x, y, z, cor, rx = 0, ry = 0, rz = 0) =>
    geo(new THREE.BoxGeometry(w, h, d), cor, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
  // viga entre dois pontos
  function viga(A, B, larg, alt, cor) {
    const d = V().subVectors(B, A), L = d.length(), m = new THREE.Matrix4().lookAt(A, B, V(0, 1, 0));
    m.setPosition(V().addVectors(A, B).multiplyScalar(.5));
    geo(new THREE.BoxGeometry(larg, alt, L), cor, m);
  }
  function malha(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  return { tri, quad, geo, caixa, viga, malha };
}
// cor com pequena variação de tom e claridade
function tom(hex, claro = .05, matiz = .008) {
  const c = new THREE.Color(hex), h = {}; c.getHSL(h);
  return c.setHSL(h.h + entre(-matiz, matiz), h.s * entre(.9, 1.1), Math.min(1, h.l * (1 + entre(-claro, claro))));
}

/* ---------- desenhos em canvas ---------- */
function tela(w, h, desenho, repetir = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenho(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function mancha(g, x, y, rx, ry, cor, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, `rgba(${cor},${a})`); gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore();
}
// grão quase branco: dá textura a pedra, barro e madeira sem mudar a cor de cada peça
const grao = (veios) => tela(512, 512, g => {
  g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 512, 512);
  if (veios) {
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(45,25,10,${entre(.08, .32)})`; g.fillRect(R() * 512, 0, entre(1, 4), 512); }
    for (let i = 0; i < 9; i++) mancha(g, R() * 512, R() * 512, entre(5, 12), entre(18, 40), '40,22,8', .5);
  } else {
    for (let i = 0; i < 70; i++) mancha(g, R() * 512, R() * 512, entre(20, 80), entre(20, 80), '90,70,45', .14);
    for (let i = 0; i < 4200; i++) { g.fillStyle = R() < .68 ? `rgba(70,52,34,${entre(.1, .38)})` : `rgba(255,255,255,${entre(.3, .7)})`; g.fillRect(R() * 512, R() * 512, entre(1, 3.4), entre(1, 3.4)); }
  }
});

// reboco de uma fachada inteira: cada face tem o seu desenho, sem repetição
const PPM = 112;   // pontos por metro
function reboco(largura, janelas) {
  const w = Math.round(largura * PPM), h = Math.round(TOPO * PPM);
  const t = tela(w, h, g => {
    const Y = m => h - m * PPM;
    g.fillStyle = '#d8cbb2'; g.fillRect(0, 0, w, h);
    // variação de tom em manchas largas (demãos e remendos)
    for (let i = 0; i < largura * 7; i++) mancha(g, R() * w, R() * h, entre(40, 170), entre(25, 100), ['236,226,204', '190,168,132', '206,182,146', '228,214,188', '170,154,128'][Math.floor(R() * 5)], entre(.18, .42));
    // grão e marcas da desempenadeira
    for (let i = 0; i < largura * 520; i++) { g.fillStyle = R() < .6 ? `rgba(105,85,58,${entre(.08, .3)})` : `rgba(255,248,232,${entre(.15, .5)})`; g.fillRect(R() * w, R() * h, entre(1, 3), entre(1, 3)); }
    g.lineWidth = 2;
    for (let i = 0; i < largura * 9; i++) { const x = R() * w, y = R() * h; g.strokeStyle = R() < .5 ? 'rgba(250,242,224,.22)' : 'rgba(130,108,78,.13)'; g.beginPath(); g.arc(x, y, entre(14, 46), entre(0, 6), entre(0, 6) + 1.1); g.stroke(); }
    // trincas finas
    for (let i = 0; i < largura * .55; i++) {
      let x = R() * w, y = R() * h * .8; g.strokeStyle = 'rgba(92,72,48,.5)'; g.lineWidth = entre(.8, 1.7); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4 + R() * 7; k++) { x += entre(-10, 10); y += entre(4, 17); g.lineTo(x, y); } g.stroke();
    }
    // onde o reboco caiu, aparecem os tijolos de adobe
    const falhas = Math.max(1, Math.round(largura / 8));
    for (let i = 0; i < falhas; i++) {
      const cx = (i + entre(.2, .8)) / falhas * w, cy = Y(entre(.95, 1.5)), rx = entre(.32, .75) * PPM, ry = entre(.2, .42) * PPM;
      const borda = [], f1 = R() * 6, f2 = R() * 6; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, f = .82 + Math.sin(a * 2 + f1) * .16 + Math.sin(a * 5 + f2) * .09 + entre(-.07, .07); borda.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]); }
      mancha(g, cx, cy, rx * 1.7, ry * 1.8, '150,124,90', .3);
      const caminho = () => { g.beginPath(); borda.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
      g.save(); caminho(); g.clip();
      g.fillStyle = '#a58a67'; g.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);
      for (let l = 0, y = cy - ry * 1.3; y < cy + ry * 1.3; l++, y += 13) for (let x = cx - rx * 1.4 - (l % 2) * 22; x < cx + rx * 1.4; x += 45) {
        const v = Math.round(entre(-14, 14)); g.fillStyle = `rgb(${186 + v},${159 + v},${122 + v})`; g.fillRect(x + 1.5, y + 1.5, 42, 10.5);
      }
      for (let k = 0; k < 160; k++) { g.fillStyle = 'rgba(225,205,160,.5)'; g.fillRect(cx + entre(-rx, rx), cy + entre(-ry, ry), entre(1, 4), 1); }
      g.restore();
      caminho(); g.strokeStyle = 'rgba(95,72,46,.4)'; g.lineWidth = 2.5; g.stroke();
    }
    // escorridos de chuva sob o beiral e sob os peitoris
    const escorrer = (x, y, comp, larg, a) => { const gr = g.createLinearGradient(0, y, 0, y + comp); gr.addColorStop(0, `rgba(105,84,56,${a})`); gr.addColorStop(1, 'rgba(105,84,56,0)'); g.fillStyle = gr; g.fillRect(x, y, larg, comp); };
    for (let i = 0; i < largura * 3.2; i++) escorrer(R() * w, 0, entre(30, 150), entre(2, 13), entre(.07, .22));
    for (const [u, y] of janelas) for (let k = 0; k < 7; k++) escorrer(u * PPM + entre(-44, 40), Y(y - .42), entre(30, 95), entre(3, 10), entre(.1, .24));
    // barro respingado junto ao chão
    const baixo = g.createLinearGradient(0, Y(1.55), 0, Y(.55));
    baixo.addColorStop(0, 'rgba(150,122,86,0)'); baixo.addColorStop(1, 'rgba(142,114,78,.55)');
    g.fillStyle = baixo; g.fillRect(0, Y(1.55), w, h);
    for (let i = 0; i < largura * 60; i++) mancha(g, R() * w, Y(entre(.5, 1.15)), entre(2, 8), entre(2, 6), '115,90,60', entre(.18, .45));
    // sombra do beiral
    const sombra = g.createLinearGradient(0, 0, 0, .75 * PPM);
    sombra.addColorStop(0, 'rgba(58,42,26,.52)'); sombra.addColorStop(.45, 'rgba(58,42,26,.18)'); sombra.addColorStop(1, 'rgba(58,42,26,0)');
    g.fillStyle = sombra; g.fillRect(0, 0, w, .75 * PPM);
    // sombra junto às molduras das janelas
    for (const [u, y] of janelas) mancha(g, u * PPM, Y(y - .08), .75 * PPM, .65 * PPM, '66,48,30', .34);
  }, false);
  return t;
}
// grão do reboco do 0 A.D. (D-082) por cima de cada fachada; se o arquivo não chegar, fica o desenho
function graoDo0AD(telas) {
  carregarGLB('0ad/casas.glb').then(gltf => gltf.parser.getDependency('texture', 3)).then(t3 => {
    const im = t3.image;
    for (const t of telas) {
      const g = t.image.getContext('2d'), passo = 3.6 * PPM;
      g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .75;
      for (let x = 0, i = 0; x < t.image.width; x += passo, i++) {
        g.save(); g.translate(x + (i % 2 ? passo : 0), 0); g.scale(i % 2 ? -1 : 1, 1);   // espelhado, sem emenda
        g.drawImage(im, .01 * im.width, .10 * im.height, .47 * im.width, .50 * im.height, 0, 0, passo, t.image.height);
        g.restore();
      }
      g.restore(); t.needsUpdate = true;
    }
  }).catch(e => console.warn('Reboco da Casa de Nikos sem o grão do 0 A.D.:', e && e.message));
}

/* ---------- montagem ---------- */
export function construirExteriorCasa(casa, CX, CZ, Y0) {
  semente = 415;
  const grupo = new THREE.Group(); grupo.name = 'casa-nikos-exterior'; casa.add(grupo);
  const cob = new THREE.Group(); cob.name = 'casa-nikos-cobertura'; grupo.add(cob);
  Object.assign(EXTERIOR, { grupo, cobertura: cob, centro: [CX, CZ], y: Y0 });

  const gPedra = grao(false), gMadeira = grao(true);
  const lamb = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const mPedra = lamb({ map: gPedra, side: THREE.DoubleSide, emissive: 0x120d07 }), mMadeira = lamb({ map: gMadeira, side: THREE.DoubleSide, emissive: 0x1e140a });
  const mBarro = lamb({ map: gPedra, side: THREE.DoubleSide, emissive: 0x160804 });
  const pedra = Lote(.9), madeira = Lote(1.1), barro = Lote(.8);           // ficam sempre
  const telhas = Lote(.8), vigas = Lote(1.1), alvenaria = Lote(1.4);      // cobertura: some quando Nikos entra

  fachadas(grupo, pedra, madeira);
  embasamento(pedra);
  portao(madeira, pedra);
  coroamento(madeira, barro);
  verga(vigas, telhas);
  chao(grupo, pedra);
  telhado(telhas, vigas, alvenaria);
  alpendreDoPortao(telhas, vigas);

  grupo.add(pedra.malha(mPedra), madeira.malha(mMadeira), barro.malha(mBarro));
  cob.add(telhas.malha(mBarro), vigas.malha(mMadeira), alvenaria.malha(lamb({ map: gPedra, side: THREE.DoubleSide, emissive: 0x1c160e })));
  return EXTERIOR;
}

// janelas: [face, posição ao longo da face, altura do centro, estado da portada]
const JANELAS = [
  ['L', -5.3, 2.45, 'fechada'], ['L', 5.4, 2.45, 'aberta'],
  ['N', -6.2, 2.4, 'aberta'], ['N', 4.6, 2.5, 'fechada'],
  ['S', -5.6, 2.45, 'fechada'], ['S', 2.8, 2.4, 'aberta'],
  ['O', -2.2, 2.5, 'fechada']
];
// cada face: ponto inicial (visto de fora, à esquerda), direção "para a direita" e normal para fora
const FACES = {
  N: [[{ a: [FX, -FZ], b: [-FX, -FZ] }], [0, -1]],
  S: [[{ a: [-FX, FZ], b: [FX, FZ] }], [0, 1]],
  O: [[{ a: [-FX, -FZ], b: [-FX, FZ] }], [-1, 0]],
  L: [[{ a: [FX, FZ], b: [FX, PORTAO] }, { a: [FX, -PORTAO], b: [FX, -FZ] }], [1, 0]]
};

function fachadas(grupo, pedra, madeira) {
  const telas = [];
  let daQuina = null;
  for (const [id, [trechos, [nx, nz]]] of Object.entries(FACES)) for (const { a, b } of trechos) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    const jan = [];
    for (const [f, pos, y, estado] of JANELAS) {
      if (f !== id) continue;
      const x = id === 'N' || id === 'S' ? pos : nx * FX, z = id === 'N' || id === 'S' ? nz * FZ : pos;
      const u = (x - a[0]) * dx + (z - a[1]) * dz;
      if (u > 0 && u < L) jan.push([u, y, estado, x, z]);
    }
    const t = reboco(L, jan); telas.push(t);
    // plano com ondulações de poucos centímetros: o reboco feito à mão não é reto
    const nu = Math.ceil(L * 3), nv = 12, g = new THREE.PlaneGeometry(L, TOPO, nu, nv), P = g.attributes.position;
    const fase = R() * 9;
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i) + L / 2, y = P.getY(i) + TOPO / 2;
      const beira = Math.min(1, u * 3, (L - u) * 3, (TOPO - y) * 4);
      const onda = (Math.sin(u * 1.7 + fase) * Math.sin(y * 2.3 + fase) * .5 + Math.sin(u * 4.9 + y * 3.1) * .3 + .8) * .022;
      const sai = .016 + onda * Math.max(0, beira);
      P.setXYZ(i, a[0] + dx * u + nx * sai, y, a[1] + dz * u + nz * sai);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, emissive: 0x30261a, side: THREE.DoubleSide }));
    m.name = 'reboco-' + id; grupo.add(m);
    if (id === 'N') daQuina = m.material;
    for (const [, y, estado, x, z] of jan) janela(madeira, pedra, x, y, z, nx, nz, estado);
  }
  graoDo0AD(telas);
  // quinas arredondadas, com uma fatia do mesmo reboco (mesma sombra em cima e mesmo barro embaixo)
  const quina = new THREE.CylinderGeometry(.06, .068, TOPO, 12, 1, true), uv = quina.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, .5 + uv.getX(i) * .022);
  for (const x of [-FX, FX]) for (const z of [-FZ, FZ]) { const m = new THREE.Mesh(quina, daQuina); m.position.set(x, TOPO / 2, z); grupo.add(m); }
}

// janela pequena e alta: vão escuro, moldura de madeira saliente, peitoril de pedra e portada de tábuas
function janela(madeira, pedra, x, y, z, nx, nz, estado) {
  const ry = Math.atan2(nx, nz), c = Math.cos(ry), s = Math.sin(ry);
  // coordenadas da janela: u para a direita, v para cima, w para fora
  const em = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];
  const peca = (lote, W, H, D, u, v, w, cor, giro = 0) => { const [px, py, pz] = em(u, v, w); lote.caixa(W, H, D, px, py, pz, cor, 0, ry + giro, 0); };
  peca(madeira, .66, .62, .04, 0, 0, .055, new THREE.Color(0x1d130b));
  const mold = tom(0x5d462f);
  for (const u of [-.39, .39]) peca(madeira, .11, .7, .17, u, 0, .1, mold);
  peca(madeira, 1.12, .15, .2, 0, .41, .11, tom(0x66503a));          // verga
  peca(pedra, 1.0, .11, .27, 0, -.39, .13, tom(0xb7ad9c));            // peitoril
  const folha = (lado, abertura) => {
    // dobradiça na borda do vão; abertura em radianos
    const h = lado * .34, L = .33, uc = h - lado * Math.cos(abertura) * L / 2, wc = .13 + Math.sin(abertura) * L / 2;
    const giro = lado * abertura;
    for (let i = 0; i < 3; i++) {
      const d = -L / 2 + L / 6 + i * L / 3;
      peca(madeira, L / 3 - .012, .6, .045, uc + d * Math.cos(giro), 0, wc - d * Math.sin(giro), tom(0x7a5f45, .09), giro);
    }
    for (const v of [-.19, .19]) peca(madeira, L - .03, .06, .07, uc, v, wc, tom(0x4f3a26), giro);
  };
  if (estado === 'fechada') { folha(-1, 0); folha(1, 0); }
  else { folha(-1, 1.9); folha(1, .25); peca(madeira, .035, .6, .03, -.06, 0, .085, tom(0x5d462f)); }
}

/* ---------- embasamento: pedras irregulares assentadas com barro ---------- */
function pedraSolta(lote, w, h, d, x, y, z, ry, cor) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), P = g.attributes.position, desvio = new Map();
  for (let i = 0; i < P.count; i++) {
    const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3);
    if (!desvio.has(k)) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
      const cantos = (Math.abs(px) > w * .4) + (Math.abs(py) > h * .4) + (Math.abs(pz) > d * .4);
      const f = cantos === 3 ? entre(.7, .9) : cantos === 2 ? entre(.86, 1) : 1.04;   // arestas gastas
      desvio.set(k, [px * f + entre(-.025, .025), py * f + entre(-.025, .025), pz * f + entre(-.02, .02)]);
    }
    P.setXYZ(i, ...desvio.get(k));
  }
  lote.geo(g, cor, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1)));
  g.dispose();
}
const CORES_PEDRA = [0xb3a893, 0xc0b49d, 0xa2957f, 0xae9c7e, 0xc6b89e, 0x9a8f7c];
const corPedra = () => tom(CORES_PEDRA[Math.floor(R() * CORES_PEDRA.length)], .06);

function embasamento(pedra) {
  for (const [trechos, [nx, nz]] of Object.values(FACES)) for (const { a, b } of trechos) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ry = Math.atan2(nx, nz);
    const em = (u, sai) => [a[0] + dx * u + nx * sai, a[1] + dz * u + nz * sai];
    // barro de assentamento atrás das pedras
    const [mx, mz] = em(L / 2, .03);
    pedra.caixa(L, .78, .07, mx, .37, mz, new THREE.Color(0x8e7b5e), 0, ry, 0);
    let y = -.06;
    for (const [alt, comp] of [[.36, [.5, .95]], [.27, [.34, .72]], [.2, [.22, .55]]]) {
      let u = entre(-.05, .1);
      while (u < L - .08) {
        const w = Math.min(entre(...comp), L - u), h = alt * entre(.78, 1.18), fino = alt < .22;
        const [px, pz] = em(u + w / 2, (fino ? .07 : .1) + entre(-.015, .02));
        pedraSolta(pedra, w - .025, h, entre(.15, .21) - (fino ? .04 : 0), px, y + h / 2 + entre(-.015, .015), pz, ry + entre(-.04, .04), corPedra());
        u += w;
      }
      y += alt - .015;
    }
  }
  // pedras maiores nas quinas
  for (const x of [-FX, FX]) for (const z of [-FZ, FZ]) for (let i = 0; i < 3; i++)
    pedraSolta(pedra, i % 2 ? .5 : .72, .3, i % 2 ? .72 : .5, x, .1 + i * .29, z, entre(-.05, .05), corPedra());
}

/* ---------- porta da rua: soleira, batentes, verga de madeira e as duas folhas abertas para dentro ---------- */
function portao(madeira, pedra) {
  const escura = () => tom(0x65492f, .05), media = () => tom(0x735941, .06);
  // soleira de pedra e um degrau gasto
  for (let i = 0; i < 3; i++) pedraSolta(pedra, .72, .24, 1.46, 9.07, .17, -1.46 + i * 1.46, 0, tom(0xb3a996, .03));
  for (let i = 0; i < 4; i++) pedraSolta(pedra, .46, .15, 1.04, 9.62 + entre(-.03, .03), .05, -1.57 + i * 1.045, entre(-.03, .03), tom(0xa79c89, .05));
  for (const k of [-1, 1]) {
    // batente em dois degraus (dá profundidade à entrada) sobre um calço de pedra
    pedraSolta(pedra, .9, .34, .46, 9.03, .17, k * 2.36, 0, corPedra());
    madeira.caixa(.76, 2.85, .26, 9.02, 1.74, k * 2.34, media());
    madeira.caixa(.16, 2.82, .15, 9.43, 1.72, k * 2.43, escura());
    madeira.caixa(.12, 2.8, .12, 8.72, 1.72, k * 2.17, escura());
    folhaDePorta(madeira, k);
  }
}
// verga: viga principal, régua saliente e as pontas dos barrotes. Fica com a cobertura, para não tapar Nikos quando ele está em casa.
function verga(vigas, telhas) {
  const escura = () => tom(0x65492f, .05);
  vigas.caixa(.82, .34, 5.35, 9.02, 3.3, 0, tom(0x735941, .04));
  vigas.caixa(.17, .13, 5.5, 9.45, 3.5, 0, escura());
  vigas.caixa(.13, .09, 4.7, 9.46, 3.14, 0, escura());
  for (let z = -2.1; z <= 2.11; z += .7) vigas.caixa(.16, .13, .15, 9.48, 3.35, z, escura());
  telhas.caixa(.7, .1, 5.1, 9.0, 3.62, 0, tom(0x9c6044));
}
// folha aberta, encostada ao batente (fora do caminho: Nikos só passa até |z| = 1,75)
function folhaDePorta(madeira, k) {
  const z = k * 2.13, x0 = 8.66, comp = 1.58, n = 5;
  for (let i = 0; i < n; i++) madeira.caixa(comp / n - .018, 2.72 + entre(-.02, .01), .07, x0 - comp / n * (i + .5), 1.68, z, tom(0x866848, .11));
  const dentro = z - k * .055;
  for (const y of [.62, 1.68, 2.72]) {
    madeira.caixa(comp - .04, .15, .055, x0 - comp / 2, y, dentro, tom(0x644930));
    for (let i = 0; i < n; i++) madeira.caixa(.05, .05, .04, x0 - comp / n * (i + .5), y, dentro - k * .035, new THREE.Color(0x8d6a34));   // pregos de bronze
  }
  const aro = new THREE.TorusGeometry(.085, .017, 6, 14);
  madeira.geo(aro, new THREE.Color(0x8d6a34), new THREE.Matrix4().makeTranslation(x0 - comp + .22, 1.48, dentro - k * .04));
  aro.dispose();
}

/* ---------- topo das paredes: frechal de madeira sob o telhado e capeamento de telha no muro da frente ---------- */
function coroamento(madeira, barro) {
  const m = () => tom(0x69523d, .04);
  madeira.caixa(18.68, .1, .66, 0, TOPO + .03, -8.02, m());
  madeira.caixa(18.68, .1, .66, 0, TOPO + .03, 8.02, m());
  madeira.caixa(.66, .095, 15.4, -9.02, TOPO + .028, 0, m());
  for (const k of [-1, 1]) madeira.caixa(.62, .08, 1.5, 9.02, TOPO + .02, k * 2.98, m());
  // telhas de capa no alto do muro do pátio, dos dois lados da porta
  for (const k of [-1, 1]) for (let z = 2.4; z < 3.7; z += .34) {
    const g = new THREE.CylinderGeometry(.4, .43, .33, 9, 1, true, 0, Math.PI);
    g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); g.scale(1, .36, 1);
    barro.geo(g, tom(0xa56849, .1, .015), new THREE.Matrix4().makeTranslation(9.02, TOPO + .07, k * (z + .17)));
    g.dispose();
  }
}

/* ---------- encontro com a rua: terra batida e escurecida junto ao muro, pedrinhas e tufos secos ---------- */
function chao(grupo, pedra) {
  const t = tela(64, 128, g => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(104,82,54,.78)'); gr.addColorStop(.35, 'rgba(140,115,82,.45)'); gr.addColorStop(1, 'rgba(187,167,139,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 260; i++) { const y = R() * R() * 128; g.fillStyle = `rgba(90,70,46,${entre(.15, .55)})`; g.fillRect(R() * 64, y, entre(1, 3), entre(1, 3)); }
  });
  const mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [trechos, [nx, nz]] of Object.values(FACES)) for (const { a, b } of trechos) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    const g = new THREE.PlaneGeometry(1, 1), P = g.attributes.position, uv = g.attributes.uv;
    const canto = (i, u, sai) => P.setXYZ(i, a[0] + dx * u + nx * sai, .035, a[1] + dz * u + nz * sai);
    // passa da quina; junto à porta (ponta do trecho em |z| = PORTAO) termina rente
    const i0 = Math.abs(a[1]) === PORTAO ? 0 : -.5, i1 = Math.abs(b[1]) === PORTAO ? 0 : .5;
    canto(0, i0, .05); canto(1, L + i1, .05); canto(2, i0, 1.45); canto(3, L + i1, 1.45);
    uv.setXY(0, 0, 1); uv.setXY(1, L / 1.2, 1); uv.setXY(2, 0, 0); uv.setXY(3, L / 1.2, 0);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; grupo.add(m);
    for (let i = 0; i < L * 2.2; i++) {
      const u = R() * L, sai = .22 + R() * R() * .8, r = entre(.035, .11);
      pedraSolta(pedra, r * 1.6, r, r * 1.3, a[0] + dx * u + nx * sai, r * .3, a[1] + dz * u + nz * sai, R() * 3, corPedra());
    }
    for (let i = 0; i < L / 2.4; i++) {
      const u = R() * L, px = a[0] + dx * u + nx * .3, pz = a[1] + dz * u + nz * .3;
      for (let k = 0; k < 9; k++) {
        const ang = R() * 6.28, r = R() * .13, h = entre(.12, .3), x = px + Math.cos(ang) * r, z = pz + Math.sin(ang) * r;
        pedra.tri(V(x - .022, .02, z), V(x + .022, .02, z), V(x + Math.cos(ang) * .09, h, z + Math.sin(ang) * .09), tom(R() < .5 ? 0x8a8a52 : 0xa89a5e, .1, .02));
      }
    }
  }
}

/* ---------- telhado de telhas lacônias: canais largos e capas arredondadas, em fiadas sobrepostas ---------- */
function umaAgua(telhas, vigas, e0, e1, c0, c1, yBeiral, yCume) {
  const du = [e1[0] - e0[0], e1[1] - e0[1]], L = Math.hypot(...du), ux = du[0] / L, uz = du[1] / L;
  let vx = -uz, vz = ux;                                                  // horizontal, do beiral para a cumeeira
  if ((c0[0] - e0[0]) * vx + (c0[1] - e0[1]) * vz < 0) { vx = -vx; vz = -vz; }
  const corre = (c0[0] - e0[0]) * vx + (c0[1] - e0[1]) * vz;
  const r0 = (c0[0] - e0[0]) * ux + (c0[1] - e0[1]) * uz, r1 = (c1[0] - e0[0]) * ux + (c1[1] - e0[1]) * uz;
  const esq = t => r0 * t, dir = t => L + (r1 - L) * t;                   // limites da água (encontros em diagonal)
  const pt = (u, t, alto = 0) => V(e0[0] + ux * u + vx * corre * t, yBeiral + (yCume - yBeiral) * t + alto, e0[1] + uz * u + vz * corre * t);
  const rampa = Math.hypot(corre, yCume - yBeiral), fiadas = Math.ceil(rampa / .56), larg = .47;
  const uMin = Math.min(0, r0), uMax = Math.max(L, r1), n = Math.ceil((uMax - uMin) / larg), passo = (uMax - uMin) / n;
  const preso = (u, t) => Math.max(esq(t), Math.min(dir(t), u));
  for (let i = 0; i < n; i++) {
    const a = uMin + i * passo, meio = a + passo / 2;
    for (let j = 0; j < fiadas; j++) {
      const t0 = j / fiadas, t1 = Math.min(1, (j + 1) / fiadas + .02);
      const cor = tom(R() < .08 ? 0x8a5138 : R() < .12 ? 0xbd8660 : 0xa56849, .1, .014);
      // canal: três faixas, mais alto nas bordas; a ponta de baixo apoia sobre a fiada anterior
      const perfil = [[0, .05], [.22, .008], [.78, .008], [1, .05]];
      for (let k = 0; k < 3; k++) {
        const [fa, ha] = perfil[k], [fb, hb] = perfil[k + 1];
        const A = pt(preso(a + passo * fa, t0), t0, ha + .04), B = pt(preso(a + passo * fb, t0), t0, hb + .04);
        const C = pt(preso(a + passo * fb, t1), t1, hb + .008), D = pt(preso(a + passo * fa, t1), t1, ha + .008);
        telhas.quad(A, B, C, D, cor);
        telhas.quad(A.clone().setY(A.y - .045), B.clone().setY(B.y - .045), B, A, cor.clone().multiplyScalar(.62));   // espessura
      }
    }
    // capa sobre a junta entre este canal e o seguinte
    const u = a + passo;
    if (i === n - 1) continue;
    for (let j = 0; j < fiadas; j++) {
      let t0 = j / fiadas, t1 = (j + 1) / fiadas + .015;
      const cabe = t => u > esq(t) + .1 && u < dir(t) - .1;
      while (t0 < t1 && !cabe(t0)) t0 += .02;
      while (t1 > t0 && !cabe(Math.min(t1, 1))) t1 -= .02;
      if (t1 - t0 < .05) continue;
      const cor = tom(R() < .1 ? 0x8c533a : R() < .1 ? 0xbf8862 : 0xab6d4c, .09, .014), du2 = entre(-.012, .012);
      const arco = (t, raio, base) => Array.from({ length: 6 }, (_, k) => { const g = Math.PI * k / 5; return pt(u + du2 - Math.cos(g) * raio, t, base + Math.sin(g) * raio * 1.05); });
      const baixo = arco(t0, .108, .082), cima = arco(Math.min(t1, 1), .085, .048);
      for (let k = 0; k < 5; k++) telhas.quad(baixo[k], baixo[k + 1], cima[k + 1], cima[k], cor);
      const centro = pt(u + du2, t0, .08);
      for (let k = 0; k < 5; k++) telhas.tri(centro, baixo[k + 1], baixo[k], cor.clone().multiplyScalar(j ? .55 : .8));
    }
  }
  // forro de tábuas visto por baixo
  const tabua = Math.ceil(L / .32);
  for (let i = 0; i < tabua; i++) {
    const a = uMin + (uMax - uMin) * i / tabua, b = uMin + (uMax - uMin) * (i + 1) / tabua;
    vigas.quad(pt(preso(a, .015), .015, -.035), pt(preso(b, .015), .015, -.035), pt(preso(b, 1), 1, -.035), pt(preso(a, 1), 1, -.035), tom(0x75593d, .12));
  }
  // caibros, com as pontas aparecendo sob o beiral
  for (let u = .35; u < L - .2; u += .78) {
    let tf = 1; while (tf > .1 && !(u > esq(tf) + .08 && u < dir(tf) - .08)) tf -= .05;
    if (tf > .12) vigas.viga(pt(u, .012, -.115), pt(u, tf, -.115), .13, .14, tom(0x62492f, .08));
  }
  // ripa de beiral
  vigas.viga(pt(.04, .035, -.05), pt(L - .04, .035, -.05), .09, .07, tom(0x563f29, .05));
}
// fileira de telhas grossas cobrindo a cumeeira e os espigões
function cumeeira(telhas, A, B, raio, cor = 0xa0624a) {
  const L = A.distanceTo(B), n = Math.max(1, Math.round(L / .52));
  for (let i = 0; i < n; i++) {
    const p = A.clone().lerp(B, i / n), q = A.clone().lerp(B, (i + 1.08) / n), d = q.clone().sub(p), len = d.length();
    const g = new THREE.CylinderGeometry(raio * .86, raio, len, 9, 1, false);
    const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1));
    telhas.geo(g, tom(cor, .1, .012), m); g.dispose();
  }
}
function telhado(telhas, vigas, alvenaria) {
  const { xO, zO, xL, xCume: xc, zCume: zc, xIn, zIn, yFora, yCume, yDentro } = TL;
  const agua = (e0, e1, c0, c1, y) => umaAgua(telhas, vigas, e0, e1, c0, c1, y, yCume);
  agua([-9.75, zO], [xO, -zO], [xc, zc], [xc, -zc], yFora);                 // oeste, para a rua
  agua([xIn, -zIn], [xIn, zIn], [xc, -zc], [xc, zc], yDentro);              // oeste, para o pátio
  agua([xO, -zO], [xL, -zO], [xc, -zc], [xL, -zc], yFora);                  // norte
  agua([xL, -zIn], [xIn, -zIn], [xL, -zc], [xc, -zc], yDentro);
  agua([xL, zO], [xO, zO], [xL, zc], [xc, zc], yFora);                      // sul
  agua([xIn, zIn], [xL, zIn], [xc, zc], [xL, zc], yDentro);
  const alto = yCume + .09;
  cumeeira(telhas, V(xc, alto, -zc), V(xc, alto, zc), .17);
  for (const k of [-1, 1]) {
    cumeeira(telhas, V(xc, alto, k * zc), V(xL + .04, alto, k * zc), .17);
    cumeeira(telhas, V(xO, yFora + .1, k * zO), V(xc, alto, k * zc), .14);           // espigão de fora
    cumeeira(telhas, V(xIn, yDentro + .03, k * zIn), V(xc, yCume + .03, k * zc), .085, 0x7e4a35);   // rincão do pátio
    // beiradas das empenas, na frente da casa
    cumeeira(telhas, V(xL, yFora + .08, k * zO), V(xL, alto, k * zc), .115);
    cumeeira(telhas, V(xL, yDentro + .08, k * zIn), V(xL, alto, k * zc), .115);
    empena(alvenaria, vigas, k);
  }
}
// triângulo de adobe rebocado que fecha cada ala na frente, com a ponta da terça e um respiro
function empena(alvenaria, vigas, k) {
  const x = FX + .02, base = TOPO - .02;
  const p = (z, y) => V(x, y, k * z);
  const sobe = z => z > TL.zCume ? TL.yFora + (TL.zO - z) / (TL.zO - TL.zCume) * (TL.yCume - TL.yFora) : TL.yDentro + (z - TL.zIn) / (TL.zCume - TL.zIn) * (TL.yCume - TL.yDentro);
  const cor = tom(0xd2c4a9, .02);
  alvenaria.tri(p(FZ, base), p(FZ, sobe(FZ) - .02), p(TL.zCume, TL.yCume - .03), cor);
  alvenaria.tri(p(FZ, base), p(TL.zCume, TL.yCume - .03), p(3.78, base), cor);
  vigas.caixa(.34, .17, .17, x + .1, TL.yCume - .2, k * TL.zCume, tom(0x5a432d));
  vigas.caixa(.06, .24, .34, x + .01, 4.03, k * 6.0, new THREE.Color(0x231810));
  vigas.caixa(.1, .06, .46, x + .03, 4.18, k * 6.0, tom(0x5a432d));
}
// pequeno beiral de telhas sobre a porta, apoiado em duas mãos-francesas
function alpendreDoPortao(telhas, vigas) {
  umaAgua(telhas, vigas, [10.12, 2.78], [10.12, -2.78], [9.22, 2.78], [9.22, -2.78], 3.62, 3.98);
  cumeeira(telhas, V(9.26, 4.05, -2.78), V(9.26, 4.05, 2.78), .09);
  for (const z of [-2.55, 2.55]) {
    vigas.viga(V(9.34, 2.95, z), V(9.98, 3.53, z), .11, .11, tom(0x5a432d));
    vigas.viga(V(9.28, 3.55, z), V(10.05, 3.55, z), .13, .1, tom(0x5a432d));
  }
}

/* ---------- por quadro: o telhado some quando Nikos está em casa ou quando ficaria entre a câmera e ele ---------- */
export function atualizarCoberturaCasa(P, camera) {
  const cob = EXTERIOR.cobertura; if (!cob) return;
  const [cx, cz] = EXTERIOR.centro, y0 = EXTERIOR.y, folga = cob.visible ? 0 : .35;   // folga para não piscar na soleira
  // as três alas mais o beiral sobre a porta (que avança até x = 10,12)
  const sobre = (x, z, m) => (Math.abs(x - cx) < 9.75 + m && Math.abs(z - cz) < 8.75 + m) || (x - cx > 0 && x - cx < 10.2 + m && Math.abs(z - cz) < 2.8 + m);
  let esconder = sobre(P.x, P.z, folga) || sobre(camera.position.x, camera.position.z, .4 + folga);
  const c = camera.position;
  for (let i = 1; i < 24 && !esconder; i++) {
    const t = i / 24, x = P.x + (c.x - P.x) * t, z = P.z + (c.z - P.z) * t, y = P.y + 1.5 + (c.y - P.y - 1.5) * t - y0;
    if (y > 2.9 && y < 5.2 + folga && sobre(x, z, .3 + folga)) esconder = true;
  }
  cob.visible = !esconder;
}
