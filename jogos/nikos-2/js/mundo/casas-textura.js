// Acabamento das casas residenciais (pedido do professor, 09/12/2026): reboco manchado, pedra, telha e madeira desenhados em canvas
// na hora, sem arquivo de imagem novo. As casas não têm UV: a textura é projetada pela direção de cada face.
// ?casaslisas volta às cores chapadas.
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
let reboco, pedra, telha, madeira;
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
T = [reboco, pedra, telha, madeira];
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
export function texturizarCasa(raiz) {
  if (!LIGADO) return raiz;
  if (!T) desenhar();
  raiz.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.map || !o.material.color) return;
    const base = o.material, c = base.color, nome = (base.name || '').toLowerCase();
    const ehTelha = /telha|terracota/.test(nome) || (c.r > .45 && c.g < c.r * .62);
    const [mapa, escala] = ehTelha ? [telha, 1.6] : /calc|pedra/.test(nome) ? [pedra, 1.8] : /madeira/.test(nome) ? [madeira, 1.2] : /reboco|adobe/.test(nome) ? [reboco, 3.2] : [reboco, 2];
    const chave = o.geometry.uuid + '|' + escala;
    if (!geos.has(chave)) geos.set(chave, projetar(o.geometry, escala));
    o.geometry = geos.get(chave);
    if (!mats.has(base.uuid)) { const m = base.clone(); m.map = mapa; m.color.multiplyScalar(ehTelha ? 1.3 : 1.1); mats.set(base.uuid, m); }
    o.material = mats.get(base.uuid);
  });
  return raiz;
}
