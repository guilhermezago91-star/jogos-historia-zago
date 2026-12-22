// Acabamento das casas residenciais (pedido do professor, 09/12/2026): reboco manchado, pedra, telha e madeira desenhados em canvas
// na hora, sem arquivo de imagem novo. As casas não têm UV: a textura é projetada pela direção de cada face.
// ?casaslisas volta às cores chapadas.
// 09/12/2026 (pedido do professor: casas mais parecidas com as do 0 A.D.): quando o casas.glb do 0 A.D. chega, os desenhos
// são trocados por recortes das próprias fotos de parede, pedra, telha e madeira dele (vestir0AD). Se não chegar, ficam os desenhos.
// ?casasdesenho mantém só os desenhos (D-081).
import { carregarGLB } from '../motor/assets.js';
const LIGADO = !/casaslisas/.test(location.search);
let T = null;
let semente = 7; const R = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
function tela(desenho) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); desenho(g);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function manchas(g, n, rmin, rmax, cor, a) {
  for (let i = 0; i < n; i++) {
    const x = R() * 512, y = R() * 512, r = rmin + R() * (rmax - rmin);
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, `rgba(${cor},${a})`); gr.addColorStop(1, `rgba(${cor},0)`);
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
}
let reboco, pedra, telha, madeira, blocos;
function desenhar() {
reboco = tela(g => { manchas(g, 70, 30, 110, '120,95,60', .11); manchas(g, 260, 4, 18, '90,80,55', .15); manchas(g, 2500, 1, 3, '70,55,35', .28); });
pedra = tela(g => {
  for (let l = 0; l < 6; l++) { let x = -R() * 90; const y = l * 512 / 6;
    while (x < 512) { const w = 70 + R() * 80, v = 175 + R() * 75 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(x, y, w, 85); g.strokeStyle = '#6d6252'; g.lineWidth = 6; g.strokeRect(x, y, w, 85); x += w; } }
  manchas(g, 1800, 1, 5, '70,60,40', .3);
});
telha = tela(g => {
  for (let c = 0; c < 8; c++) for (let l = 0; l < 6; l++) { const v = 215 + R() * 40 | 0; g.fillStyle = `rgb(${v},${v - 12},${v - 24})`; g.fillRect(c * 64, l * 512 / 6, 64, 86);
    const gr = g.createLinearGradient(c * 64, 0, c * 64 + 64, 0); gr.addColorStop(0, 'rgba(60,30,10,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,.15)'); gr.addColorStop(1, 'rgba(60,30,10,.35)');
    g.fillStyle = gr; g.fillRect(c * 64, l * 512 / 6, 64, 86); g.fillStyle = 'rgba(50,25,10,.6)'; g.fillRect(c * 64, l * 512 / 6 + 78, 64, 8); }
  manchas(g, 90, 8, 40, '70,75,40', .25);
});
madeira = tela(g => { for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(60,35,15,${.1 + R() * .3})`; g.fillRect(R() * 512, 0, 1 + R() * 5, 512); } });
blocos = pedra;   // nos desenhos, blocos e pedra são o mesmo; com o 0 A.D., blocos vira a cantaria clara
T = [reboco, pedra, telha, madeira];
  if (!/casasdesenho/.test(location.search)) carregarGLB('0ad/casas.glb').then(vestir0AD).catch(() => {});
}

// Recortes das fotos do casas.glb do 0 A.D. (textura, x, y, largura, altura, em fração da imagem) e quantos u cada um cobre.
const RECORTES = {
  reboco:  [3, .01, .10, .47, .50, 3.6],
  pedra:   [0, .00, .12, .49, .30, 2.2],
  telha:   [0, .505, .64, .49, .355, 4.2],
  blocos:  [3, .505, .00, .49, .56, 2.6],
  madeira: [0, .655, .00, .34, .29, 1.4],
};
const PROJ = { reboco: 3, pedra: 1.8, blocos: 1.8, telha: 1.6, madeira: 1.2 };   // u por repetição na projeção (fixo por tipo)
let vestido = false, pronto = false;
export function vestir0AD(gltf) {
  if (vestido) return Promise.resolve(); vestido = true;
  if (!T) desenhar();
  return Promise.all([0, 3].map(i => gltf.parser.getDependency('texture', i))).then(([t0, t3]) => {
    const img = { 0: t0.image, 3: t3.image };
    blocos = tela(() => {}); const tex = { reboco, pedra, telha, madeira, blocos };
    for (const [m] of mats.values()) if (m.userData.tipo === 'blocos') m.map = blocos;
    for (const [nome, [i, x, y, w, h, u]] of Object.entries(RECORTES)) {
      const im = img[i], t = tex[nome], c = t.image;
      c.getContext('2d').drawImage(im, x * im.width, y * im.height, w * im.width, h * im.height, 0, 0, c.width, c.height);
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(PROJ[nome] / u, PROJ[nome] / u); t.needsUpdate = true;
    }
    // as fotos do 0 A.D. já trazem a cor: a cor da casa vira só um tom leve por cima
    pronto = true;
    for (const [m, base] of mats.values()) tingir(m, base);
  }).catch(e => { console.warn('Texturas do 0 A.D. não carregadas; ficam os desenhos.', e && e.message); });
}
const TOM = .25;   // 0 = foto pura do 0 A.D.; 1 = cor cheia da casa
function tingir(m, base) {
  const c = base.color, mx = Math.max(c.r, c.g, c.b, .01), telha = m.userData.tipo === 'telha';
  m.color.setRGB(1, 1, 1).lerp(new THREE.Color(c.r / mx, c.g / mx, c.b / mx), telha ? .15 : TOM).multiplyScalar(telha ? 1.15 : .6 + .4 * Math.min(1, mx * 1.15));
}

// as casas não têm mapa de textura (UV): projeta pela direção de cada face
function projetar(geo, escala) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay > .5) { u = p.getX(i); v = p.getZ(i); if (ax > az) { u = p.getZ(i); v = p.getX(i); } }
    else { u = ax > az ? p.getZ(i) : p.getX(i); v = p.getY(i); }
    uv[2 * i] = u / escala; uv[2 * i + 1] = v / escala;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const geos = new Map(), mats = new Map();   // casas repetidas dividem geometria e material
const CHEIOS = new WeakMap();
// Cópia com a cor cheia da casa, sem o tom leve das fotos: é o visual aprovado dos pilotos 019, 065 e 067. Antes isso dependia
// de a casa ficar pronta antes das fotos; agora vale sempre (D-149).
export function copiaCorCheia(m) {
  const c = m.clone(), a = CHEIOS.get(m); if (a) { c.color.copy(a.cor); c.map = a.mapa; } return c;
}
export function texturizarCasa(raiz) {
  if (!LIGADO) return raiz;
  if (!T) desenhar();
  raiz.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.map || !o.material.color) return;
    const base = o.material, c = base.color, nome = (base.name || '').toLowerCase();
    const ehTelha = /telha|terracota/.test(nome) || (c.r > .45 && c.g < c.r * .62);
    const tipo = ehTelha ? 'telha' : /calc.*escuro/.test(nome) ? 'pedra' : /calc|pedra/.test(nome) ? 'blocos' : /madeira/.test(nome) ? 'madeira' : 'reboco';
    const mapa = { reboco, pedra, telha, madeira, blocos }[tipo], escala = PROJ[tipo];
    const chave = o.geometry.uuid + '|' + escala;
    if (!geos.has(chave)) geos.set(chave, projetar(o.geometry, escala));
    o.geometry = geos.get(chave);
    if (!mats.has(base.uuid)) { const m = base.clone(); m.map = mapa; m.userData.tipo = tipo; m.color.multiplyScalar(ehTelha ? 1.3 : 1.1); CHEIOS.set(m, { cor: m.color.clone(), mapa: tipo === 'blocos' ? pedra : mapa }); if (pronto) tingir(m, base); mats.set(base.uuid, [m, base]); }
    o.material = mats.get(base.uuid)[0];
  });
  return raiz;
}
