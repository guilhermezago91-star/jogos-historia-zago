// Muralha de Temístocles com as peças do 0 A.D. do Nikos 1.0 (../nikos/modelos/0ad/muralha.glb): pedra, ameias, torres e portões.
// Aprovada pelo professor no trecho do Portão Norte e estendida à volta inteira (D-122). ?muralha=antiga volta aos volumes simples.
// O traçado e a colisão do muro continuam os da Planta C; entram colisores só nas torres novas, que avançam para fora da cidade.
// Os volumes simples ficam como reserva (se o GLB falhar) e, escondidos, continuam servindo de oclusores para a câmera.
import { pointInPoly } from '../util.js';
import { D, RIVER, Hg } from './planta.js';
import { addOBB } from './colisao.js';
import { carregarGLB, criarKit, instanciarKit, matriz } from '../motor/assets.js';

const AMEIAS = 0.9;                                   // quanto as ameias passam do alto do volume simples
const ALT_PECA = 9.5;                                 // altura máxima de uma peça de muro; na encosta, o resto é outra peça por baixo
const TORRE = { lado: 4.2, alt: 11, passo: 27, fora: 1.0, folga: 7.5 };
const PORTAO = { larg: 17.8, alt: 11, fundo: 4.6, torreLado: 5, torreAlt: 13 };
const COM_ARCO = new Set(['north_gate', 'east_gate', 'sacred_gate', 'long_walls']);   // o Dípilo é portão de pátio (ceramico.js), sem arco na boca

// D-144: a textura do muro do 0 A.D. tem uma faixa de 8 linhas TRANSPARENTE (RGB preto, alpha 0) no meio do trecho de pedra.
// O topo do muro cai nessa faixa e aparecia como uma tira PRETA (Portas Triásias, ruas do Cerâmico). Aqui cada trecho
// transparente (coluna a coluna) é preenchido com a mistura da pedra de cima e da de baixo. Feito uma vez; o resto da imagem não muda.
const TEXTURAS_REPARADAS = new WeakSet();
function repararTextura(gl) {
  gl.scene.traverse(o => {
    const t = o.isMesh && o.material && o.material.map;
    if (!t || TEXTURAS_REPARADAS.has(t) || !t.image || !t.image.width) return;
    TEXTURAS_REPARADAS.add(t);   // (a Texture do three r128 não tem userData)
    const w = t.image.width, h = t.image.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(t.image, 0, 0);
    const im = x.getImageData(0, 0, w, h), d = im.data; let mudou = 0;
    for (let col = 0; col < w; col++) {
      let y = 0;
      while (y < h) {
        if (d[(y * w + col) * 4 + 3] > 10) { y++; continue; }
        let y1 = y; while (y1 < h && d[(y1 * w + col) * 4 + 3] <= 10) y1++;
        const ya = Math.max(0, y - 4), yb = Math.min(h - 1, y1);   // pedra 4 linhas acima (fora da sombra) e a primeira linha opaca abaixo
        if (y1 - y <= 24 && d[(ya * w + col) * 4 + 3] > 200 && d[(yb * w + col) * 4 + 3] > 200) {
          for (let k = y; k < y1; k++) {
            const f = (k - ya) / (yb - ya);
            for (let ch = 0; ch < 3; ch++) d[(k * w + col) * 4 + ch] = d[(ya * w + col) * 4 + ch] * (1 - f) + d[(yb * w + col) * 4 + ch] * f;
            d[(k * w + col) * 4 + 3] = 255; mudou++;
          }
        }
        y = y1;
      }
    }
    if (mudou) { x.putImageData(im, 0, 0); t.image = c; t.needsUpdate = true; }
  });
}

// Peças de pedra que vão vestir um grupo de volumes simples. Anotar na hora de construir e chamar vestir no fim.
export function conjunto() {
  const muros = [], torres = [], portoes = [];
  return {
    muros, torres, portoes,
    // trecho de muro: centro (cx, cz), base lo, comprimento ao longo de ang, altura do volume simples, espessura
    muro(cx, lo, cz, comp, alt, ang, esp) {
      let topo = lo + alt + AMEIAS, resto = alt + AMEIAS;
      while (resto > 0.05) {
        const h = Math.min(resto, ALT_PECA);
        muros.push({ cx, y: topo - h, cz, comp, alt: h, ang, esp });
        resto -= h; topo -= h - AMEIAS;                // a de baixo entra um pouco na de cima: as ameias dela ficam escondidas
        if (resto > 0.05) resto += AMEIAS;
      }
    },
    torre(x, y, z, ang, lado, alt) { torres.push({ x, y, z, ang, lado, alt }); },
    portao(x, z, ang) { portoes.push({ x, z, ang }); },
    vestir(scene, reserva, nome) {
      carregarGLB('0ad/muralha.glb').then(gl => {
        repararTextura(gl);
        const grupo = new THREE.Group(); grupo.name = nome;
        const por = (peca, lista, f) => { if (lista.length) { const k = criarKit(gl, peca); instanciarKit(k, lista.map(o => f(o, k.size)), grupo); } };
        por('wlong', muros, (m, s) => matriz(m.cx, m.y, m.cz, -m.ang, (m.comp + 0.15) / s.x, m.alt / s.y, m.esp / s.z));
        por('wtower', torres, (t, s) => matriz(t.x, t.y, t.z, -t.ang, t.lado / s.x, t.alt / s.y, t.lado / s.z));
        por('gate', portoes, (p, s) => matriz(p.x, Hg(p.x, p.z) - 0.6, p.z, -p.ang, PORTAO.larg / s.x, PORTAO.alt / s.y, PORTAO.fundo / s.z));
        scene.add(grupo);
        reserva.visible = false;
      }).catch(e => console.warn('Muralha do 0 A.D. não carregada:', e && e.message));
    }
  };
}

// onde o Erídano cruza a muralha: ali não entra torre, para não tapar o arco
function cruzamentosDoRio() {
  const W = D.wall, out = [];
  for (let i = 0; i < W.length - 1; i++) for (let r = 0; r < RIVER.length - 1; r++) {
    const a = W[i], b = W[i + 1], p = RIVER[r], q = RIVER[r + 1], ux = b[0] - a[0], uz = b[1] - a[1], dx = q[0] - p[0], dz = q[1] - p[1], den = ux * dz - uz * dx;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / den, s = ((p[0] - a[0]) * uz - (p[1] - a[1]) * ux) / den;
    if (t >= 0 && t <= 1 && s >= 0 && s <= 1) out.push([a[0] + ux * t, a[1] + uz * t]);
  }
  return out;
}

// Torres e arcos da volta da muralha. Chamar depois dos muros; os volumes de reserva das torres entram em bt.
export function planejar(c, bt) {
  const W = D.wall, rio = cruzamentosDoRio(), postas = [];
  const porta = id => D.gates.find(g => g.id === id);
  const torre = (x, z, ang, lado, alt, margemRio) => {
    if (rio.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < margemRio)) return;
    let lo = Hg(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lo = Math.min(lo, Hg(x + sx * lado / 2, z + sz * lado / 2));
    const y = lo - 1.2, h = Hg(x, z) + alt - y;
    bt.box(x, y, z, lado, h, lado, -ang, 0xbfae84);
    addOBB(x, z, lado / 2, lado / 2, ang, 'tower');
    c.torre(x, y, z, ang, lado, h); postas.push([x, z]);
  };
  const lances = [];
  for (let i = 0; i < W.length - 1; i++) {
    const a = W[i], b = W[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let nx = -uz, nz = ux;
    if (pointInPoly((a[0] + b[0]) / 2 + nx * 0.5, (a[1] + b[1]) / 2 + nz * 0.5, W)) { nx = -nx; nz = -nz; }
    const emA = D.gates.find(o => Math.hypot(o.x - a[0], o.z - a[1]) < 1), emB = D.gates.find(o => Math.hypot(o.x - b[0], o.z - b[1]) < 1);
    lances.push({ a, L, ux, uz, nx, nz, ang: Math.atan2(uz, ux), emA, emB });
  }
  const ponto = (l, t) => [l.a[0] + l.ux * t + l.nx * TORRE.fora, l.a[1] + l.uz * t + l.nz * TORRE.fora];
  // primeiro as duas torres de cada arco, depois as do muro (que cedem o lugar quando ficariam coladas)
  const dArco = PORTAO.larg / 2 + PORTAO.torreLado / 2 - 0.6;
  for (const l of lances) {
    if (l.emA && COM_ARCO.has(l.emA.id)) torre(...ponto(l, Math.min(dArco, l.L)), l.ang, PORTAO.torreLado, PORTAO.torreAlt, 5);
    if (l.emB && COM_ARCO.has(l.emB.id)) torre(...ponto(l, Math.max(l.L - dArco, 0)), l.ang, PORTAO.torreLado, PORTAO.torreAlt, 5);
  }
  for (const id of COM_ARCO) {
    const g = porta(id), l = g && lances.find(o => o.emA === g || o.emB === g);
    if (l) c.portao(g.x, g.z, l.ang);
  }
  const dp = porta('dipylon');
  for (const l of lances) {
    let t0 = 0, t1 = l.L;
    if (l.emA) t0 = COM_ARCO.has(l.emA.id) ? dArco : l.emA.width / 2 + 2.2;
    if (l.emB) t1 = l.L - (COM_ARCO.has(l.emB.id) ? dArco : l.emB.width / 2 + 2.2);
    if (t1 < t0) continue;
    const n = Math.max(1, Math.round((t1 - t0) / TORRE.passo));
    for (let k = l.emA ? 1 : 0; k < n; k++) {
      const [x, z] = ponto(l, t0 + (t1 - t0) * k / n);
      if (postas.some(([px, pz]) => Math.hypot(px - x, pz - z) < TORRE.folga)) continue;
      if (dp && Math.hypot(dp.x - x, dp.z - z) < 30) continue;   // o Dípilo tem as torres dele, o muro de proteção e o fosso
      torre(x, z, l.ang, TORRE.lado, TORRE.alt, 5);
    }
  }
}
