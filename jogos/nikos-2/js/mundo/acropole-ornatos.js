// Ornamentos pintados da Acrópole (Fase 6.3B): texturas de canvas portadas do Nikos 1.0 (index.html, "RODADA 3": relief, horse,
// DORIC, PROCESSION, MEANDER, band4) e o friso novo de Atena Nice. As faixas de uma mesma textura saem numa malha só (Faixas):
// quatro texturas = quatro chamadas de desenho para o Partenon, Propileus e Nice juntos.
const MARM = '#efe6d4';

function canvasTex(w, h, desenho) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenho(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// pequena figura em relevo (cabeça, corpo, pernas e braços), do Nikos 1.0
function relief(c, x, y, s, o = {}) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = o.col || MARM; c.strokeStyle = o.col || MARM; c.lineCap = 'round';
  c.lineWidth = 7; c.beginPath(); c.arc(0, -62, 9, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-10, -50); c.lineTo(10, -50); c.lineTo(o.robe ? 16 : 8, o.robe ? 2 : -14); c.lineTo(o.robe ? -16 : -8, o.robe ? 2 : -14); c.fill();
  if (o.cloth) { c.fillStyle = o.cloth; c.beginPath(); c.moveTo(-11, -46); c.lineTo(11, -46); c.lineTo(o.robe ? 17 : 10, o.robe ? 4 : -10); c.lineTo(o.robe ? -17 : -10, o.robe ? 4 : -10); c.fill(); c.fillStyle = o.col || MARM; }
  if (!o.robe) { c.beginPath(); c.moveTo(-4, -14); c.lineTo(-12 - (o.step || 8), 14); c.moveTo(4, -14); c.lineTo(10 + (o.step || 8), 14); c.stroke(); }
  c.beginPath(); c.moveTo(-8, -46); c.lineTo(-22, -30 + (o.armA || 0)); c.moveTo(8, -46); c.lineTo(22, -34 - (o.armB || 0)); c.stroke();
  if (o.shield) { c.fillStyle = '#d9a93c'; c.beginPath(); c.arc(-22, -30, 13, 0, 7); c.fill(); c.fillStyle = o.col || MARM; c.beginPath(); c.arc(-22, -30, 9, 0, 7); c.fill(); }
  if (o.spear) { c.strokeStyle = '#5a3a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(22, -34); c.lineTo(34, -80); c.stroke(); }
  if (o.wings) { c.strokeStyle = '#d9a93c'; c.lineWidth = 6; c.beginPath(); c.moveTo(-4, -50); c.quadraticCurveTo(-30, -78, -26, -36); c.moveTo(4, -50); c.quadraticCurveTo(30, -78, 26, -36); c.stroke(); }
  c.restore();
}
function horse(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col || MARM; c.strokeStyle = col || MARM; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, -22, 26, 11, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(20, -28); c.lineTo(34, -50); c.stroke(); c.beginPath(); c.ellipse(38, -52, 8, 5, -.5, 0, 7); c.fill();
  for (const [a, b] of [[-18, -28], [-10, -6], [12, 22], [18, 30]]) { c.beginPath(); c.moveTo(a, -14); c.lineTo(b, 10); c.stroke(); }
  c.restore();
}

let T = null;
export function texturas() {
  if (T) return T;
  // friso dórico: tríglifos azuis e métopas vermelhas com cenas de luta (lápitas e centauros, gregos e amazonas)
  const DORIC = canvasTex(1024, 128, (c, w, h) => {
    for (let i = 0; i < 4; i++) {
      const x0 = i * 256;
      c.fillStyle = '#1f3f8a'; c.fillRect(x0, 0, 96, h); c.fillStyle = '#132a5e'; for (const gx of [22, 46, 70]) c.fillRect(x0 + gx, 8, 8, h - 16);
      c.fillStyle = '#a8322a'; c.fillRect(x0 + 96, 0, 160, h); c.strokeStyle = '#7d231d'; c.lineWidth = 3; c.strokeRect(x0 + 99, 3, 154, h - 6);
      const m = x0 + 96;
      if (i === 0) { relief(c, m + 55, h - 14, 1.25, { shield: true, spear: true, step: 12 }); horse(c, m + 112, h - 12, 1.05); relief(c, m + 120, h - 48, .85, { armB: 20 }); }
      if (i === 1) { relief(c, m + 50, h - 14, 1.25, { shield: true, step: 14, armB: 25 }); relief(c, m + 112, h - 14, 1.25, { shield: true, spear: true, step: 6 }); }
      if (i === 2) { relief(c, m + 45, h - 14, 1.25, { robe: true, cloth: '#3f6b3a' }); relief(c, m + 112, h - 14, 1.25, { shield: true, spear: true, step: 10 }); }
      if (i === 3) relief(c, m + 80, h - 14, 1.3, { robe: true, cloth: '#c28a3a', armA: -12, armB: 12 });
    }
    c.fillStyle = '#d9a93c'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
  });
  // friso jônico do Partenon: a procissão das Panateneias, em fundo azul
  const PROCESSION = canvasTex(2048, 128, (c, w, h) => {
    c.fillStyle = '#2b4f9a'; c.fillRect(0, 0, w, h);
    const cl = ['#a8322a', '#3f6b3a', '#c28a3a', '#7a2f5a'];
    for (let i = 0; i < 22; i++) {
      const x = 40 + i * 92;
      if (i % 4 === 1) { horse(c, x, h - 12, 1.1); relief(c, x + 6, h - 46, .85, { step: 2, armB: 10, cloth: cl[i % 4] }); }
      else relief(c, x, h - 12, 1.3, { robe: i % 3 !== 0, cloth: cl[i % 4], armB: i % 2 ? 20 : 0, step: 6 });
      if (i % 5 === 3) { c.fillStyle = '#c26a3a'; c.beginPath(); c.ellipse(x + 22, h - 90, 9, 13, 0, 0, 7); c.fill(); }   // jarro levado na cabeça
    }
    c.fillStyle = '#d9a93c'; c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4);
  });
  // meandro (a "grega") dourado sobre vermelho
  const MEANDER = canvasTex(512, 32, (c, w, h) => {
    c.fillStyle = '#a8322a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c35a'; c.lineWidth = 4;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x + 2, 28); c.lineTo(x + 2, 4); c.lineTo(x + 26, 4); c.lineTo(x + 26, 22); c.lineTo(x + 12, 22); c.lineTo(x + 12, 12); c.lineTo(x + 18, 12); c.stroke(); }
    c.fillStyle = '#24468f'; c.fillRect(0, 0, w, 2); c.fillRect(0, h - 2, w, 2);
  });
  // friso de Atena Nice (hipótese, baseada no templo real): metade esquerda = assembleia dos deuses sentados (fachada leste),
  // metade direita = combate de gregos (lados e fundo). Não reaproveita a procissão do Partenon.
  const NICE = canvasTex(2048, 128, (c, w, h) => {
    c.fillStyle = '#2b4f9a'; c.fillRect(0, 0, w, h);
    const cl = ['#a8322a', '#3f6b3a', '#c28a3a', '#7a2f5a', '#e8e0d0'];
    for (let i = 0; i < 6; i++) relief(c, 90 + i * 150, h - 20, 1.25, { robe: true, cloth: cl[i % 5], armB: i === 2 ? 26 : 8, shield: i === 2, spear: i === 4 });   // deuses; Atena (escudo) ao centro
    relief(c, 960, h - 14, 1.15, { robe: true, cloth: '#e8e0d0', wings: true, armB: 24 });   // a Vitória alada, no fim da assembleia
    for (let i = 0; i < 5; i++) { const x = 1100 + i * 190; relief(c, x, h - 14, 1.3, { shield: true, spear: i % 2 === 0, step: 12, armB: 18 }); relief(c, x + 70, h - 14, 1.3, { spear: true, step: 8, cloth: cl[(i + 1) % 4], armB: 10 }); }
    c.fillStyle = '#d9a93c'; c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4);
  });
  T = { DORIC, PROCESSION, MEANDER, NICE };
  return T;
}

// Faixas: retângulos com textura, agrupados por textura em uma malha só cada. rotY: 0 olha para +z, π/2 para +x, π para -z, -π/2 para -x.
export class Faixas {
  constructor() { this.m = new Map(); }
  add(tex, cx, cy, cz, w, h, rotY, u0 = 0, u1 = 1) {
    let g = this.m.get(tex); if (!g) { g = { p: [], n: [], uv: [], i: [] }; this.m.set(tex, g); }
    const c = Math.cos(rotY), s = Math.sin(rotY), b = g.p.length / 3;
    for (const [lx, ly, u, v] of [[-w / 2, -h / 2, u0, 0], [w / 2, -h / 2, u1, 0], [w / 2, h / 2, u1, 1], [-w / 2, h / 2, u0, 1]]) { g.p.push(cx + lx * c, cy + ly, cz - lx * s); g.n.push(s, 0, c); g.uv.push(u, v); }
    g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // as quatro faces de um retângulo de comprimento L (em x) e largura W (em z) centrado em (cx, cz); tile = comprimento de uma repetição da textura
  quatro(tex, cx, cz, L, W, y, h, tile, off = .02) {
    for (const s of [-1, 1]) { this.add(tex, cx, y, cz + s * (W / 2 + off), L, h, s > 0 ? 0 : Math.PI, 0, L / tile); this.add(tex, cx + s * (L / 2 + off), y, cz, W, h, s * Math.PI / 2, 0, W / tile); }
  }
  meshes() {
    return [...this.m].map(([tex, g]) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); geo.setIndex(g.i);
      return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    });
  }
}
