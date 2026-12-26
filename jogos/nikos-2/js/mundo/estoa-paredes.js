// Fundos e laterais das quatro estoas (pedido do professor, 25/12/2026, D-167): as paredes lisas pareciam um bloco moderno.
// Paredes em blocos de calcário (Real, Pintada, Zeus e pontas da Sul) e relevo nas quinas, no pé e no alto. A Sul mantém o
// reboco na parede comprida do fundo (parede de adobe sobre soco de pedra, pela escavação), dividido por pilares. Desenho e medidas do relevo são
// reconstrução plausível, não documentada. Não muda planta, colisões, interiores nem fachadas. ?estoas=antes volta ao anterior.
export const ESTOAS_ANTES = new URLSearchParams(location.search).get('estoas') === 'antes';

const LARG = 8, FIADA = .48, FIADAS = 8, ALT = FIADA * FIADAS;   // um pedaço de parede que se repete sem emenda

let pedra = null, clara = null, madeira = null;

// uma imagem só de cantaria (cor e relevo), desenhada em canvas e usada pelas quatro estoas
export function materialCantaria() {
  if (pedra) return pedra;
  const W = 1024, H = 512, px = W / LARG, hf = H / FIADAS;
  const tela = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cor = tela(), rel = tela(), g = cor.getContext('2d'), b = rel.getContext('2d');
  let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#8f8069'; g.fillRect(0, 0, W, H); b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
  const tons = ['#d3c7ae', '#cbbea4', '#dbd0b9', '#c5b79c', '#d6cab1', '#cec1a8'];
  for (let f = 0; f < FIADAS; f++) {
    const larguras = []; let soma = 0;
    while (soma < W - 1) { let w = Math.round(px * (.95 + r() * .75)); if (W - soma - w < px * .8) w = W - soma; larguras.push(w); soma += w; }
    let x = -Math.round(r() * px);
    const y = f * hf;
    for (const w of larguras) {
      const tom = tons[r() * tons.length | 0], graos = [];
      for (let k = 0; k < w / 3; k++) graos.push([r() * (w - 8) + 3, r() * (hf - 9) + 3, r() < .06 ? 4 : 2, r() < .55 ? `rgba(90,66,40,${.12 + r() * .25})` : `rgba(255,244,218,${.1 + r() * .22})`]);
      for (const x0 of [x, x + W]) {   // desenha também uma volta adiante: o bloco cortado na borda continua do outro lado
        g.fillStyle = tom; g.fillRect(x0 + 2, y + 2, w - 4, hf - 4);
        g.fillStyle = 'rgba(255,246,222,.45)'; g.fillRect(x0 + 2, y + 2, w - 4, 3);
        g.fillStyle = 'rgba(70,52,32,.32)'; g.fillRect(x0 + 2, y + hf - 6, w - 4, 4); g.fillRect(x0 + w - 5, y + 2, 3, hf - 4);
        for (const [gx, gy, t, c] of graos) { g.fillStyle = c; g.fillRect(x0 + gx, y + gy, t, t); }
        b.fillStyle = '#777'; b.fillRect(x0 + 2, y + 2, w - 4, hf - 4);
        b.fillStyle = '#fff'; b.fillRect(x0 + 6, y + 6, w - 12, hf - 12);
      }
      x += w;
    }
  }
  const textura = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = textura(cor); map.encoding = THREE.sRGBEncoding;
  pedra = new THREE.MeshStandardMaterial({ map, bumpMap: textura(rel), bumpScale: .03, roughness: .95, metalness: 0,
    emissive: 0x17140f, side: THREE.DoubleSide });
  return pedra;
}

// as peças de relevo usam a mesma imagem, um pouco mais clara, para quinas, pé e faixa se destacarem da parede
export function materialRelevo() {
  if (!clara) { clara = materialCantaria().clone(); clara.color.setRGB(1.16, 1.15, 1.12); clara.emissive.setHex(0x1e1b15); }
  return clara;
}

export function materialMadeiraParede() {
  return madeira || (madeira = new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: .9, emissive: 0x1c0f06 }));
}

// UV pelas coordenadas do mundo: os blocos têm o mesmo tamanho em qualquer parede e continuam de uma peça para a outra
function uvDoMundo(mundo, normal) {
  return Math.abs(normal.x) > .7 ? [mundo.z / LARG, mundo.y / ALT] : [mundo.x / LARG, (Math.abs(normal.y) > .7 ? mundo.z : mundo.y) / ALT];
}

function malha(pos, uv, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}

// Passa para a pedra os triângulos da malha que passam no teste (normal e centro, no mundo). A nova malha é filha da
// original: acompanha quando ela é escondida, e fica exatamente no mesmo lugar (sem uma superfície sobre a outra).
export function revestir(alvo, passa, material = materialCantaria()) {
  alvo.updateWorldMatrix(true, false);
  const g = alvo.geometry, p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count;
  const fica = [], pos = [], uv = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], w = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const nn = new THREE.Vector3(), ab = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const ids = [0, 1, 2].map(k => idx ? idx.getX(i + k) : i + k);
    ids.forEach((id, k) => { v[k].fromBufferAttribute(p, id); w[k].copy(v[k]).applyMatrix4(alvo.matrixWorld); });
    nn.subVectors(w[1], w[0]).cross(ab.subVectors(w[2], w[0])).normalize();
    c.copy(w[0]).add(w[1]).add(w[2]).divideScalar(3);
    if (!passa(nn, c)) { fica.push(...ids); continue; }
    for (let k = 0; k < 3; k++) { pos.push(v[k].x, v[k].y, v[k].z); uv.push(...uvDoMundo(w[k], nn)); }
  }
  if (!pos.length) return null;
  const resto = g.clone(); resto.setIndex(fica); resto.clearGroups(); alvo.geometry = resto;
  const m = malha(pos, uv, material);
  m.name = `${alvo.name}-cantaria`;
  alvo.add(m);
  return m;
}

// Peças de relevo (caixas dadas pelos extremos [x0, x1, y0, y1, z0, z1], em coordenadas do mundo), juntas numa malha só.
export function relevo(caixas, material = materialRelevo()) {
  const pos = [], uv = [], v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (const [x0, x1, y0, y1, z0, z1] of caixas) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(), p = g.attributes.position, q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2, p.getZ(i) + (z0 + z1) / 2);
      pos.push(v.x, v.y, v.z); uv.push(...uvDoMundo(v, nn.fromBufferAttribute(q, i)));
    }
  }
  const m = malha(pos, uv, material);
  m.material.side = THREE.DoubleSide;
  return m;
}

/* ---------- o que muda em cada estoa (medidas das paredes tiradas dos modelos montados no jogo, 25/12/2026) ---------- */
const fora = (n, c, lado, limite) => lado === '-x' ? n.x < -.9 && c.x < limite : lado === '+x' ? n.x > .9 && c.x > limite : lado === '-z' ? n.z < -.9 && c.z < limite : n.z > .9 && c.z > limite;
const porNome = (modelo, re) => { const l = []; modelo.traverse(o => { if (o.isMesh && re.test(o.name)) l.push(o); }); return l; };
function noModelo(modelo, lote, caixas, material) {   // peça em coordenadas do mundo dentro de um modelo que está no lote
  const m = relevo(caixas, material); m.position.set(-lote.x, -lote.y0, -lote.z); modelo.add(m);
}

// Estoa Real (frente sul): fundo em z = −67,70; pontas em x = −82,02 e −63,98, com o entablamento voltando no alto delas
export function paredesEstoaReal(modelo, lote) {
  if (ESTOAS_ANTES) return;
  const { x, z, y0 } = lote, t = z - 2.7, o = x - 9.02, l = x + 9.02, p = y0 + .46, frente = z + 1.94;
  for (const m of porNome(modelo, /^Lateral_inferior_de_cantaria(_1)?$/)) revestir(m, (n, c) => fora(n, c, '-z', t + .1) || fora(n, c, '-x', o + .1) || fora(n, c, '+x', l - .1));
  const caixas = [
    [o - .12, l + .12, p, p + .66, t - .12, t],                       // pé saliente
    [o - .12, o, p, p + .66, t, frente], [l, l + .12, p, p + .66, t, frente],
    [o, l, y0 + 4.2, y0 + 4.48, t - .14, t]                           // faixa no alto do fundo
  ];
  for (const [a, b] of [[o - .1, o + .62], [l - .62, l + .1]]) caixas.push([a, b, p + .66, y0 + 4.2, t - .1, t]);   // pilares de quina
  caixas.push([o - .1, o, p + .66, y0 + 3.75, t, t + .6], [l, l + .1, p + .66, y0 + 3.75, t, t + .6]);
  noModelo(modelo, lote, caixas);
}

// Estoa Pintada (frente sul): fundo em z = −67,96; pontas em x = −26,04 e 2,04, com o friso voltando no alto delas
export function paredesEstoaPintada(modelo, lote) {
  if (ESTOAS_ANTES) return;
  const { x, z, y0 } = lote, t = z - 2.96, o = x - 14.04, l = x + 14.04, p = y0 + .63, frente = z + 2.24;
  for (const m of porNome(modelo, /^Parede_lateral_de_reboco/)) revestir(m, (n, c) => fora(n, c, '-z', t + .1) || fora(n, c, '-x', o + .1) || fora(n, c, '+x', l - .1));
  const caixas = [
    [o - .12, l + .12, p, p + .66, t - .12, t],
    [o - .12, o, p, p + .66, t, frente], [l, l + .12, p, p + .66, t, frente],
    [o, l, y0 + 4.38, y0 + 4.72, t - .14, t]
  ];
  // o fundo é muito comprido: além das quinas, pilares a cada 7 u quebram o pano de parede
  for (const cx of [o + .3, x - 7, x, x + 7, l - .3]) caixas.push([cx - .4, cx + .4, p + .66, y0 + 4.38, t - .11, t]);
  caixas.push([o - .1, o, p + .66, y0 + 4.2, t, t + .7], [l, l + .1, p + .66, y0 + 4.2, t, t + .7]);
  noModelo(modelo, lote, caixas);
}

// Estoa de Zeus (frente leste): a parede de fora é a mesma do salão (estoa-zeus.js); fundo em x = −71,36, pontas em z = −57,67 e −42,38
export function paredesEstoaZeus(scene, parede, y0) {
  if (ESTOAS_ANTES) return [];
  const f = -71.36, fr = -65.35, s = -57.67, n = -42.38, p = y0 + .68;
  const face = revestir(parede, (v, c) => fora(v, c, '-x', f + .05) || fora(v, c, '+z', n - .05) || fora(v, c, '-z', s + .05));
  const caixas = [
    [f - .1, f, p, p + .7, s - .1, n + .1],
    [f, fr, p, p + .7, s - .1, s], [f, fr, p, p + .7, n, n + .1],
    [f - .08, f, p + .7, y0 + 4.3, s, s + .65], [f - .08, f, p + .7, y0 + 4.3, n - .65, n],
    [f - .08, f + .6, p + .7, y0 + 4.3, s - .08, s], [f - .08, f + .6, p + .7, y0 + 4.3, n, n + .08]
  ];
  const pecas = relevo(caixas); scene.add(pecas);
  return face ? [face, pecas] : [pecas];
}

// Estoa Sul I (frente norte): pontas em cantaria; no fundo comprido, reboco, com pé de pedra saliente, quinas, pilares e pontas de viga
export function paredesEstoaSul(scene, malhas, { x0, x1, yp, zFr, zf, alto }) {
  if (ESTOAS_ANTES) return { faces: [], pecas: [] };
  const faces = [], pontas = (n, c) => fora(n, c, '-x', x0 + .1) || fora(n, c, '+x', x1 - .1);
  for (const [nome, ate] of [['estoa-sul-reboco', Infinity], ['estoa-sul-pedra', yp + .91], ['estoa-sul-liso', yp + 1.1]]) {
    const m = malhas.find(o => o.name === nome), face = m && revestir(m, (n, c) => c.y > yp && c.y < ate && pontas(n, c));
    if (face) faces.push(face);
  }
  const pedras = [[x0 - .1, x1 + .1, yp, yp + .95, zf, zf + .13]];
  for (const [a, b] of [[x0 - .1, x0 + .7], [x1 - .7, x1 + .1]]) pedras.push([a, b, yp + .95, alto, zf, zf + .11]);
  for (const [a, b] of [[x0 - .1, x0], [x1, x1 + .1]]) pedras.push([a, b, yp, yp + .95, zFr, zf], [a, b, yp + .95, alto, zf - .7, zf]);
  for (let i = 1; i < 8; i++) { const t = x0 + i * (x1 - x0) / 8; pedras.push([t - .28, t + .28, yp + .95, alto - .17, zf, zf + .1]); }   // pilares diante das divisórias das salas
  const vigas = [[x0 + .7, x1 - .7, alto - .17, alto, zf, zf + .15]];
  for (let i = 1; i < 40; i++) { const t = x0 + .25 + i * (x1 - x0 - .5) / 40; vigas.push([t - .09, t + .09, alto - .4, alto - .17, zf, zf + .24]); }
  const pecas = [relevo(pedras), relevo(vigas, materialMadeiraParede())];
  pecas.forEach(m => scene.add(m));
  return { faces, pecas };
}
