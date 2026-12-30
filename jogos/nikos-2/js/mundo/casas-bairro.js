// Casas de bairro no lugar dos blocos simples, nas formas e cores da prancha "Vida de Bairro em Atenas, 415 a.C.": casas baixas,
// base de pedra irregular, reboco gasto, telha de barro, poucas janelas para a rua e pátio interno. As casas ricas (poucas, espalhadas
// entre as comuns e mais numerosas a oeste, em Mélite) são discretas por fora e têm sobrado e pátio com colunas.
// A Planta C não muda: cada casa cabe dentro do quarteirão, e a colisão e a câmera continuam usando o volume do quarteirão (cidade.js).
import { Hg, slopeAt } from './planta.js';
import { addOBB, addCirc, solidHit } from './colisao.js';
import { VISITAS, reservar, abrirLote } from './casas-visita.js';
import { hash2, pointInPoly } from '../util.js';
import { carregarGLBLocal, criarKit, instanciarKit, matriz } from '../motor/assets.js';

export const CASAS_ESTADO = { comuns: 0, ricas: 0, muros: 0, arvores: 0, triangulos: 0, detalhes: 0, casas: [], semCasa: [], ms: 0 };
const LADRILHO = 60, VISTA = 48;            // u por malha; distância em que os detalhes (telha em relevo, batentes, caibros) aparecem
const MATS = ['reboco', 'pedra', 'telha', 'detalhe'], ESC = { reboco: 4, pedra: 2.4, telha: 2 };
const MEDIA = { reboco: '#dfb880', pedra: '#b59d78', telha: '#b5633f', detalhe: '#7a4f30' };
const DET = { porta: [.004, .504], janela: [.504, .504], madeira: [.01, .01], tijolo: [.504, .004] }, LADO = .492;
const perto = [];                           // {m, x, z}: malhas de detalhe, só visíveis de perto

let semente = 1; const R = (a = 0, b = 1) => a + (b - a) * ((semente = (semente * 16807) % 2147483647) / 2147483647);

let feitos = null;
function materiais() {
  return feitos = feitos || MATS.map(nome => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = MEDIA[nome]; g.fillRect(0, 0, 512, 512);          // cor média até a imagem chegar
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 512, 512); t.needsUpdate = true; }; im.src = `./imagens/bairro/${nome}.jpg`;
    const m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); m.name = 'bairro ' + nome; return m;
  });
}

/* ---------- desenho: tudo em coordenadas da casa (u ao longo da rua, y altura, v para dentro do quarteirão) ---------- */
let saida = null, fino = false;             // malha que recebe as faces; fino: vai para os detalhes
const lote = () => MATS.map(() => ({ p: [], n: [], c: [], t: [] }));
const BRANCO = [1, 1, 1], vezes = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// face de 3 ou 4 pontos [u,y,v]; `fora` é a direção para onde ela olha; cor: uma só ou uma por ponto
function face(H, mat, pts, fora, uv, cor) {
  const W = pts.map(([u, y, v]) => [H.ax + H.ux * u + H.nx * v, y, H.az + H.uz * u + H.nz * v]);
  const [a, b, c] = W, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
  const d = [H.ux * fora[0] + H.nx * fora[2], fora[1], H.uz * fora[0] + H.nz * fora[2]], ok = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0;
  if (!ok) n = n.map(q => -q);
  const o = (fino ? saida.fino : saida.base)[mat], T = pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2], varias = Array.isArray(cor[0]);
  for (let i = 0; i < T.length; i += 3) for (const k of ok ? [T[i], T[i + 1], T[i + 2]] : [T[i], T[i + 2], T[i + 1]]) {
    const w = W[k], t = uv[k], q = varias ? cor[k] : cor; o.p.push(w[0], w[1], w[2]); o.n.push(n[0], n[1], n[2]); o.t.push(t[0], t[1]); o.c.push(q[0], q[1], q[2]);
  }
}
const detalhar = f => { fino = true; f(); fino = false; };
const uvParede = (H, pts, esc, eixo) => pts.map(p => [(p[eixo] + H.sorte) / esc, (p[1] - H.pe) / esc]);

// pano de parede entre dois pontos no chão da casa; escurece no pé e logo abaixo do beiral
function pano(H, u0, v0, u1, v1, y0, y1, fora, { mat = 0, cor = H.cor, sombra = true } = {}) {
  const eixo = Math.abs(u1 - u0) > Math.abs(v1 - v0) ? 0 : 2, esc = mat === 1 ? ESC.pedra : ESC.reboco;
  const faixa = (a, b, ka, kb) => { const P = [[u0, a, v0], [u1, a, v1], [u1, b, v1], [u0, b, v0]]; face(H, mat, P, fora, uvParede(H, P, esc, eixo), [vezes(cor, ka), vezes(cor, ka), vezes(cor, kb), vezes(cor, kb)]); };
  if (sombra && y1 - y0 > 1) { faixa(y0, y1 - .45, .92, 1); faixa(y1 - .45, y1, 1, .62); } else faixa(y0, y1, .86, 1);
}
function caixa(H, mat, u0, u1, y0, y1, v0, v1, { cor = BRANCO, topo = true, sombra = false, chao = false, quadro = null } = {}) {
  if (mat === 3) {   // madeira (ou outro quadro da imagem de detalhes): a imagem cobre cada face, o veio acompanha o comprimento
    const [a, b] = DET[quadro || 'madeira'], F = (P, fora, w, h) => { const l = w > h, k = LADO * .9; face(H, 3, P, fora, (l ? [[0, 0], [1, 0], [1, .25], [0, .25]] : [[0, 0], [0, .25], [1, .25], [1, 0]]).map(q => [a + q[0] * k, b + q[1] * k]), cor); };
    F([[u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0]], [0, 0, -1], u1 - u0, y1 - y0); F([[u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1]], [0, 0, 1], u1 - u0, y1 - y0);
    F([[u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0]], [-1, 0, 0], v1 - v0, y1 - y0); F([[u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0]], [1, 0, 0], v1 - v0, y1 - y0);
    if (chao) F([[u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1]], [0, -1, 0], u1 - u0, v1 - v0);
    if (topo) F([[u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]], [0, 1, 0], u1 - u0, v1 - v0);
    return;
  }
  const o = { mat, cor, sombra };
  pano(H, u0, v0, u1, v0, y0, y1, [0, 0, -1], o); pano(H, u0, v1, u1, v1, y0, y1, [0, 0, 1], o);
  pano(H, u0, v0, u0, v1, y0, y1, [-1, 0, 0], o); pano(H, u1, v0, u1, v1, y0, y1, [1, 0, 0], o);
  if (topo) { const P = [[u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]], e = mat === 1 ? ESC.pedra : mat === 2 ? ESC.telha : ESC.reboco; face(H, mat, P, [0, 1, 0], P.map(p => [p[0] / e, p[2] / e]), cor); }
}
// corpo da casa: base de pedra um pouco saliente e parede rebocada
function corpo(H, u0, u1, v0, v1, h, base = H.base) {
  caixa(H, 1, u0 - .04, u1 + .04, H.fundo, H.y0 + base, v0 - .04, v1 + .04, { cor: H.corPedra });
  caixa(H, 0, u0, u1, H.y0 + base - .02, H.y0 + h, v0, v1, { cor: H.cor, topo: false, sombra: true });
}

/* ---------- telhados ---------- */
// uma água: p0-p1 no beiral, p2 acima de p1, p3 acima de p0
function agua(H, p0, p1, p2, p3, caibros = false) {
  const L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), S = Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
  const cor = H.corTelha, baixo = p => [p[0], p[1] - .09, p[2]];
  face(H, 2, [p0, p1, p2, p3], [0, 1, 0], [[0, 0], [L / 2, 0], [L / 2, S / 2], [0, S / 2]], [vezes(cor, .94), vezes(cor, .94), cor, cor]);
  const fora = [p0[0] - p3[0], 0, p0[2] - p3[2]], lado = [p0[0] - p1[0], 0, p0[2] - p1[2]], esc = vezes(cor, .72);
  face(H, 2, [baixo(p0), baixo(p1), p1, p0], fora, [[0, 0], [L / 2, 0], [L / 2, .05], [0, .05]], esc);
  face(H, 2, [baixo(p0), p0, p3, baixo(p3)], lado, [[.1, 0], [.12, 0], [.12, S / 2], [.1, S / 2]], esc);
  face(H, 2, [baixo(p1), p1, p2, baixo(p2)], lado.map(q => -q), [[.1, 0], [.12, 0], [.12, S / 2], [.1, S / 2]], esc);
  const [a, b] = DET.madeira; face(H, 3, [p0, p1, p2, p3].map(baixo), [0, -1, 0], [[a, b], [a + LADO, b], [a + LADO, b + LADO], [a, b + LADO]], [.5, .47, .44]);
  detalhar(() => {   // capas em relevo, na mesma posição das desenhadas na imagem
    const e = [(p1[0] - p0[0]) / L, 0, (p1[2] - p0[2]) / L], q = (p, k, y) => [p[0] + e[0] * k, p[1] + y, p[2] + e[2] * k], n = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
    const sobe = Math.hypot(n[0], n[2]) / S, w = .085, y = .075 / Math.max(sobe, .3);
    for (let i = 0; i < Math.floor(L * 3); i++) {
      const k = (i + .5) / 3; if (k + w > L) break; const u = k / 2;
      face(H, 2, [q(p0, k - w, .004), q(p0, k, y), q(p3, k, y), q(p3, k - w, .004)], [-e[0], 1, -e[2]], [[u - .04, 0], [u, 0], [u, S / 2], [u - .04, S / 2]], cor);
      face(H, 2, [q(p0, k, y), q(p0, k + w, .004), q(p3, k + w, .004), q(p3, k, y)], [e[0], 1, e[2]], [[u, 0], [u + .04, 0], [u + .04, S / 2], [u, S / 2]], cor);
      face(H, 2, [q(p0, k - w, 0), q(p0, k + w, 0), q(p0, k, y)], fora, [[u - .04, 0], [u + .04, 0], [u, .04]], vezes(cor, .55));
      if (caibros && i % 2) { const c = [p0[0] + e[0] * k, p0[1], p0[2] + e[2] * k], f = [-fora[0], 0, -fora[2]], m = Math.hypot(...f), dv = .34; if (Math.abs(e[0]) > .9) caixa(H, 3, c[0] - .05, c[0] + .05, c[1] - .17, c[1] - .07, Math.min(c[2] + .05, c[2] + f[2] / m * dv), Math.max(c[2] + .05, c[2] + f[2] / m * dv), { cor: [.8, .75, .7], topo: false, chao: true }); }
    }
  });
}
function cumeeira(H, a, b) {   // telhas de arremate
  const eixo = Math.abs(a[0] - b[0]) > Math.abs(a[2] - b[2]) ? 2 : 0, L = Math.hypot(a[0] - b[0], a[2] - b[2]), d = (p, s, y) => { const q = p.slice(); q[eixo] += s; q[1] += y; return q; }, cor = vezes(H.corTelha, 1.02);
  for (const s of [-1, 1]) { const f = [0, 1, 0]; f[eixo] = s; face(H, 2, [d(a, s * .16, -.01), d(b, s * .16, -.01), d(b, 0, .13), d(a, 0, .13)], f, [[.04, 0], [.04, L / 2], [.12, L / 2], [.12, 0]], cor); }
}
const INC = .34, BEIRA = .34, LAT = .06;
// duas águas; eixo 'u': cumeeira paralela à rua
function duasAguas(H, u0, u1, v0, v1, h, eixo = 'u', beira = BEIRA) {
  const y = H.y0 + h, T = eixo === 'u' ? (a, yy, b) => [a, yy, b] : (a, yy, b) => [b, yy, a], [a0, a1, b0, b1] = eixo === 'u' ? [u0, u1, v0, v1] : [v0, v1, u0, u1];
  const m = (b0 + b1) / 2, r = y + (b1 - b0) / 2 * INC, e = y - beira * INC;
  agua(H, T(a0 - LAT, e, b0 - beira), T(a1 + LAT, e, b0 - beira), T(a1 + LAT, r, m), T(a0 - LAT, r, m), eixo === 'u');
  agua(H, T(a0 - LAT, e, b1 + beira), T(a1 + LAT, e, b1 + beira), T(a1 + LAT, r, m), T(a0 - LAT, r, m));
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const P = [T(a, y, b0), T(a, y, b1), T(a, r - .05, m)]; face(H, 0, P, T(s, 0, 0), uvParede(H, P, ESC.reboco, eixo === 'u' ? 2 : 0), vezes(H.cor, .95)); }
  cumeeira(H, T(a0 - LAT, r, m), T(a1 + LAT, r, m));
}
// uma água só; `baixa`: lado do beiral ('v0' é a rua)
function umaAgua(H, u0, u1, v0, v1, h, baixa, beira = BEIRA, inc = .26, fechar = true) {
  const y = H.y0 + h, emV = baixa[0] === 'v', T = emV ? (a, yy, b) => [a, yy, b] : (a, yy, b) => [b, yy, a], [a0, a1, b0, b1] = emV ? [u0, u1, v0, v1] : [v0, v1, u0, u1];
  const [lo, hi, s] = baixa[1] === '0' ? [b0, b1, 1] : [b1, b0, -1], r = y + Math.abs(b1 - b0) * inc, e = y - beira * inc;
  agua(H, T(a0 - LAT, e, lo - s * beira), T(a1 + LAT, e, lo - s * beira), T(a1 + LAT, r + .1 * inc, hi + s * .1), T(a0 - LAT, r + .1 * inc, hi + s * .1), baixa === 'v0');
  if (!fechar) return;
  for (const [a, q] of [[a0, -1], [a1, 1]]) { const P = [T(a, y, lo), T(a, y, hi), T(a, r - .04, hi)]; face(H, 0, P, T(q, 0, 0), uvParede(H, P, ESC.reboco, emV ? 2 : 0), vezes(H.cor, .95)); }
  const P = [T(a0, y, hi), T(a1, y, hi), T(a1, r - .02, hi), T(a0, r - .02, hi)]; face(H, 0, P, T(0, 0, s), uvParede(H, P, ESC.reboco, emV ? 0 : 2), H.cor);
}

/* ---------- aberturas, muros e miudezas ---------- */
const quadro = (H, nome, u0, u1, y0, y1, v, cor = BRANCO) => { const [a, b] = DET[nome]; face(H, 3, [[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], [0, 0, -1], [[a, b], [a + LADO, b], [a + LADO, b + LADO], [a, b + LADO]], cor); };
function porta(H, u, v, larg = 1, alt = 2.05, nobre = false) {
  H.porta = [u, v, larg];
  const y = H.solo(u, v) + .1, w = larg / 2, F = nobre ? [0, [1.12, 1.24, 1.42]] : [3, [.8, .78, .76]], e = nobre ? .2 : .12, op = { cor: F[1] };
  if (larg > 1.4) { quadro(H, 'porta', u - w, u, y, y + alt, v - .03); quadro(H, 'porta', u, u + w, y, y + alt, v - .03, [.94, .94, .94]); } else quadro(H, 'porta', u - w, u + w, y, y + alt, v - .03);
  if (nobre) { caixa(H, 0, u - w - e, u - w, y - .3, y + alt, v - .1, v, op); caixa(H, 0, u + w, u + w + e, y - .3, y + alt, v - .1, v, op); caixa(H, 0, u - w - e - .12, u + w + e + .12, y + alt, y + alt + .3, v - .14, v, op); }
  detalhar(() => {
    if (!nobre) { caixa(H, 3, u - w - e, u - w, y - .1, y + alt, v - .09, v, op); caixa(H, 3, u + w, u + w + e, y - .1, y + alt, v - .09, v, op); caixa(H, 3, u - w - e - .14, u + w + e + .14, y + alt, y + alt + .17, v - .12, v, op); }
    caixa(H, 0, u - w - e, u + w + e, y - .4, y, v - .13, v, { cor: [.95, 1.02, 1.1] });
  });
}
function janela(H, u, v, y, l = .5, a = .55) {
  quadro(H, 'janela', u - l / 2, u + l / 2, y, y + a, v - .025);
  detalhar(() => { const o = { cor: [.8, .78, .76] }; caixa(H, 3, u - l / 2 - .16, u + l / 2 + .16, y + a, y + a + .12, v - .1, v, o); caixa(H, 3, u - l / 2 - .1, u + l / 2 + .1, y - .08, y, v - .09, v, o); caixa(H, 3, u - l / 2 - .07, u - l / 2, y, y + a, v - .07, v, o); caixa(H, 3, u + l / 2, u + l / 2 + .07, y, y + a, v - .07, v, o); });
}
function falha(H, u, y, v) {   // reboco caído: aparece o tijolo cru
  const rx = R(.28, .55), ry = R(.2, .38), n = 8, P = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, k = R(.72, 1.1); P.push([Math.cos(t) * rx * k, Math.sin(t) * ry * k]); }
  const [a, b] = DET.tijolo, uv = p => [a + LADO * (.5 + p[0] * .72), b + LADO * (.5 + p[1] * .72)];
  detalhar(() => { for (let i = 1; i < n - 1; i++) {
    const t = [P[0], P[i], P[i + 1]]; face(H, 0, t.map(p => [u + p[0] * 1.14, y + p[1] * 1.16, v - .008]), [0, 0, -1], t.map(p => [p[0] / 4, p[1] / 4]), vezes(H.cor, 1.12)); face(H, 3, t.map(p => [u + p[0], y + p[1], v - .016]), [0, 0, -1], t.map(uv), [.95, .9, .86]); } });
}
// fachada: porta em `up` (ou nenhuma), janelas pequenas e altas, falhas no reboco
function fachada(H, u0, u1, v, up, larg = 1) {
  if (up !== null) porta(H, up, v, larg);
  const n = Math.floor((u1 - u0) / 2.1); let j = 0;
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + .5) * (u1 - u0) / n; if (up !== null && Math.abs(u - up) < larg / 2 + .62) continue;
    if (R() < .55 && j < 2) { janela(H, u, v, H.y0 + R(1.5, 1.7), R(.42, .56), R(.46, .6)); j++; }
    else if (R() < .6) falha(H, u + R(-.25, .25), H.y0 + R(1.05, 2.05), v);
  }
}
// muro com base de pedra e capa de telha, em degraus que acompanham o chão
function muro(H, u0, v0, u1, v1, alt = 2.15, pe = true) {
  const L = Math.hypot(u1 - u0, v1 - v0); if (L < .25) return; const n = Math.ceil(L / 3.2), emU = Math.abs(u1 - u0) > Math.abs(v1 - v0), e = .16;
  for (let i = 0; i < n; i++) {
    const a = [u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n], b = [u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * (i + 1) / n], g0 = H.solo(...a), g1 = H.solo(...b), y = Math.max(g0, g1), f = Math.min(g0, g1) - .7;
    const [a0, a1, b0, b1] = emU ? [Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1] - e, a[1] + e] : [a[0] - e, a[0] + e, Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    if (pe) caixa(H, 1, a0 - (emU ? 0 : .04), a1 + (emU ? 0 : .04), f, y + .5, b0 - (emU ? .04 : 0), b1 + (emU ? .04 : 0), { cor: H.corPedra });
    caixa(H, 0, a0, a1, pe ? y + .48 : f, y + alt, b0, b1, { cor: H.cor, topo: false });
    const T = emU ? (p, yy, q) => [p, yy, q] : (p, yy, q) => [q, yy, p], [p0, p1, m] = emU ? [a0, a1, (b0 + b1) / 2] : [b0, b1, (a0 + a1) / 2], Y = y + alt;
    for (const s of [-1, 1]) { face(H, 2, [T(p0, Y - .02, m + s * .3), T(p1, Y - .02, m + s * .3), T(p1, Y + .17, m), T(p0, Y + .17, m)], T(0, 1, s), [[0, 0], [(p1 - p0) / 2, 0], [(p1 - p0) / 2, .2], [0, .2]], H.corTelha); face(H, 2, [T(p0, Y - .02, m + s * .3), T(p1, Y - .02, m + s * .3), T(p1, Y - .02, m), T(p0, Y - .02, m)], [0, -1, 0], [[0, 0], [1, 0], [1, .1], [0, .1]], vezes(H.corTelha, .45)); }
    for (const p of [p0, p1]) face(H, 2, [T(p, Y - .02, m - .3), T(p, Y - .02, m + .3), T(p, Y + .17, m)], T(p === p0 ? -1 : 1, 0, 0), [[0, 0], [.1, 0], [.05, .1]], vezes(H.corTelha, .7));
  }
}
const poste = (H, u, v, y1) => { const y = H.solo(u, v); caixa(H, 3, u - .08, u + .08, y, y1, v - .08, v + .08, { topo: false }); caixa(H, 1, u - .16, u + .16, y - .4, y + .1, v - .16, v + .16, { cor: [1.1, 1.1, 1.1] }); };
function tronco(H, u, v, y0, perfil, cor, n = 8) {   // peça redonda: coluna ou jarro; perfil = [[raio, altura], …]
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2;
    for (let k = 0; k < perfil.length - 1; k++) { const [r0, h0] = perfil[k], [r1, h1] = perfil[k + 1]; face(H, 0, [[u + Math.cos(a) * r0, y0 + h0, v + Math.sin(a) * r0], [u + Math.cos(b) * r0, y0 + h0, v + Math.sin(b) * r0], [u + Math.cos(b) * r1, y0 + h1, v + Math.sin(b) * r1], [u + Math.cos(a) * r1, y0 + h1, v + Math.sin(a) * r1]], [Math.cos(m), .01, Math.sin(m)], [[a / 8, h0 / 4], [b / 8, h0 / 4], [b / 8, h1 / 4], [a / 8, h1 / 4]], cor); } }
}
const JARRO = [[.1, 0], [.24, .28], [.25, .45], [.1, .66], [.14, .76], [.04, .74]], BARRO = [.86, .56, .42], CLARO = [1.1, 1.22, 1.42];
const jarro = (H, u, v, k = 1) => detalhar(() => tronco(H, u, v, H.solo(u, v), JARRO.map(([r, h]) => [r * k, h * k]), BARRO, 7));

/* ---------- plantas das casas ---------- */
function casaComum(H, w, d, arvores) {
  const h = R(2.65, 3.05), lado = R() < .5 ? 0 : 1, a = .02, W = w - a, D = d - a;
  if (d < 4.9 || w < 4.4) {   // uma peça só
    corpo(H, a, W, a, D, h); const t = R(); if (t < .5 || d > 5.5) duasAguas(H, a, W, a, D, h, w >= d * .8 ? 'u' : 'v', w >= d * .8 ? BEIRA : .1); else umaAgua(H, a, W, a, D, h, 'v0');
    fachada(H, a, W, a, w > 2.6 ? w * R(.35, .65) : w / 2); return;
  }
  const f = Math.min(Math.max(d * .4, 3), 4.3), s = Math.min(Math.max(w * .36, 2.3), 3.4), tipo = R();
  const [s0, s1] = lado ? [W - s, W] : [a, a + s], [p0, p1] = lado ? [a, W - s] : [a + s, W], beira = lado ? 'u0' : 'u1', hs = h - R(.15, .4);
  const quintal = (v0, v1) => { if (p1 - p0 > 2.4 && v1 - v0 > 2.4) { if (R() < .55) arvores.push([H, (p0 + p1) / 2 + R(-.3, .3), (v0 + v1) / 2 + R(-.3, .3), R(.15, .2)]); jarro(H, lado ? p1 - .45 : p0 + .45, v0 + .5, R(.9, 1.2)); } };
  if (tipo < .3) {   // pátio na frente: muro com porta para a rua, casa no fundo
    corpo(H, a, W, D - f, D, h); duasAguas(H, a, W, D - f, D, h, 'u', .28);
    corpo(H, s0, s1, a, D - f, hs); umaAgua(H, s0, s1, a, D - f, hs, beira, .3);
    fachada(H, s0, s1, a, null); const m = (p0 + p1) / 2; muro(H, p0, a + .16, p1, a + .16, 2.4); porta(H, m, a, 1, 2.0); muro(H, lado ? a + .16 : W - .16, a, lado ? a + .16 : W - .16, D - f, 2.15, false); quintal(a + .4, D - f);
    return;
  }
  const r = tipo > .8 && d > 7.4 ? 2 : 0, v0 = a + r;   // alpendre: a frente recua e ganha telhado sobre postes, dentro do lote
  corpo(H, a, W, v0, v0 + f, h); if (R() < .72 || r) duasAguas(H, a, W, v0, v0 + f, h, 'u'); else umaAgua(H, a, W, v0, v0 + f, h, 'v0');
  const up = lado ? R(1.1, w * .4) : w - R(1.1, w * .4); fachada(H, a, W, v0, up, !r && w > 6.5 && R() < .2 ? 1.7 : 1);
  if (r) {
    const [q0, q1] = lado ? [w * .46, W] : [a, w * .54], y = H.y0 + 2.12;
    umaAgua(H, q0, q1, a + .2, v0, 2.12, 'v0', .2, .2, false); caixa(H, 3, q0, q1, y - .2, y - .04, a + .16, a + .32, { chao: true });
    poste(H, q0 + .14, a + .24, y - .18); poste(H, q1 - .14, a + .24, y - .18); if (q1 - q0 > 4) poste(H, (q0 + q1) / 2, a + .24, y - .18);
    jarro(H, q0 + .8, v0 - .4, 1.1); jarro(H, q0 + 1.35, v0 - .45, .85); detalhar(() => { const g = H.solo(q1 - 1.2, v0 - .4); caixa(H, 3, q1 - 1.9, q1 - .5, g + .4, g + .47, v0 - .55, v0 - .15); caixa(H, 3, q1 - 1.8, q1 - 1.7, g, g + .4, v0 - .5, v0 - .2); caixa(H, 3, q1 - .7, q1 - .6, g, g + .4, v0 - .5, v0 - .2); });
    for (const q of [a + .16, W - .16]) muro(H, q, a, q, v0, 1.2, false);
  }
  const vf = v0 + f, fundo = d - vf > 5.6 && w > 5.4 ? 2.7 : 0;
  if (d - vf < 1.2) return;
  if (d - vf > 2) { corpo(H, s0, s1, vf, D - fundo, hs); umaAgua(H, s0, s1, vf, D - fundo, hs, beira, .28); }
  if (fundo) { corpo(H, a, W, D - fundo, D, hs); umaAgua(H, a, W, D - fundo, D, hs, 'v0', .28); } else muro(H, d - vf > 2 ? p0 : a, D - .16, d - vf > 2 ? p1 : W, D - .16, 2.15, false);
  muro(H, lado ? a + .16 : W - .16, vf, lado ? a + .16 : W - .16, D - fundo, 2.15, false); quintal(vf, D - fundo);
}
// casa rica: por fora, só maior e mais bem-acabada; por dentro, pátio com colunas e altar de Zeus Herkeios
function casaRica(H, w, d, arvores) {
  const a = .02, W = w - a, D = d - a, h = 3.3, alto = 5.6, f = 3.3, s = 2.6, sob = w * .46, esq = R() < .5; H.base = .85;
  const [b0, b1, t0, t1] = esq ? [a + sob, W, a, a + sob] : [a, W - sob, W - sob, W];
  corpo(H, b0, b1, a, f, h); duasAguas(H, b0, b1, a, f, h);
  corpo(H, t0, t1, a, f, alto); duasAguas(H, t0, t1, a, f, alto);
  corpo(H, a, W, D - 3, D, h); duasAguas(H, a, W, D - 3, D, h, 'u', .2);
  for (const [q0, q1, b] of [[a, a + s, 'u1'], [W - s, W, 'u0']]) { corpo(H, q0, q1, f, D - 3, 2.95); umaAgua(H, q0, q1, f, D - 3, 2.95, b, .1); }
  const up = esq ? b0 + 1.5 : b1 - 1.5; porta(H, up, a, 1.7, 2.35, true);
  for (let u = t0 + 1; u < t1 - .5; u += 1.55) janela(H, u, a, H.y0 + 3.75, .62, .8);
  janela(H, (t0 + t1) / 2, a, H.y0 + 1.75, .5, .55); janela(H, esq ? b1 - 1 : b0 + 1, a, H.y0 + 1.75, .5, .55);
  // pátio: galeria coberta sobre colunas nos quatro lados e faixa vermelha na parede
  const x0 = a + s, x1 = W - s, z0 = f, z1 = D - 3, g = 1.05, y = 2.35;
  if (z1 - z0 > 3 && x1 - x0 > 4) {
    umaAgua(H, x0, x1, z0, z0 + g, y, 'v1', .12, .2, false); umaAgua(H, x0, x1, z1 - g, z1, y, 'v0', .12, .2, false);
    umaAgua(H, x0, x0 + g, z0 + g, z1 - g, y, 'u1', .12, .2, false); umaAgua(H, x1 - g, x1, z0 + g, z1 - g, y, 'u0', .12, .2, false);
    const C = [], nu = Math.max(2, Math.round((x1 - x0 - 2 * g) / 1.7)), nv = Math.max(1, Math.round((z1 - z0 - 2 * g) / 1.7));
    for (let i = 0; i <= nu; i++) C.push([x0 + g + (x1 - x0 - 2 * g) * i / nu, z0 + g], [x0 + g + (x1 - x0 - 2 * g) * i / nu, z1 - g]);
    for (let i = 1; i < nv; i++) C.push([x0 + g, z0 + g + (z1 - z0 - 2 * g) * i / nv], [x1 - g, z0 + g + (z1 - z0 - 2 * g) * i / nv]);
    for (const [u, v] of C) tronco(H, u, v, H.y0 - .1, [[.15, 0], [.12, y - .06], [.2, y + .02]], CLARO);
    pano(H, x0 + .02, z1 - .02, x1 - .02, z1 - .02, H.y0, H.y0 + 1, [0, 0, -1], { cor: [.72, .38, .33], sombra: false });
    const P = [[x0, H.y0 + .02, z0], [x1, H.y0 + .02, z0], [x1, H.y0 + .02, z1], [x0, H.y0 + .02, z1]]; face(H, 1, P, [0, 1, 0], P.map(p => [p[0] / 3, p[2] / 3]), [1.05, 1.03, 1]);
    const mu = (x0 + x1) / 2, mv = (z0 + z1) / 2; caixa(H, 0, mu - .32, mu + .32, H.y0, H.y0 + .8, mv - .32, mv + .32, { cor: CLARO }); caixa(H, 0, mu - .4, mu + .4, H.y0 + .8, H.y0 + .92, mv - .4, mv + .4, { cor: CLARO });
  }
}

// recinto sagrado de bairro: templo pequeno (duas colunas entre paredes ou quatro na frente) e altar ao ar livre, aberto para a rua
function templo(H, w, d, colunas) {
  const m = w / 2, x0 = m - 2.6, x1 = m + 2.6, f = 3.6, y = H.y0, o = { cor: CLARO };
  for (const [k, h] of [[.6, .18], [.3, .36]]) caixa(H, 0, x0 - k, x1 + k, H.fundo, y + h, f - k, d - .5 + k, { cor: [1.02, 1.12, 1.3] });
  const b = y + .36, t = b + 3.1; caixa(H, 0, x0, x1, b, t, f + 1.7, d - .5, o); if (colunas === 2) { caixa(H, 0, x0, x0 + .3, b, t, f, f + 1.7, o); caixa(H, 0, x1 - .3, x1, b, t, f, f + 1.7, o); }
  for (const u of colunas === 2 ? [m - .85, m + .85] : [m - 2.25, m - .8, m + .8, m + 2.25]) tronco(H, u, f + .25, b, [[.27, 0], [.21, 2.55], [.34, 2.72], [.34, 2.8]], CLARO, 12);
  caixa(H, 0, x0 - .06, x1 + .06, t - .3, t + .28, f - .06, f + .5, o); caixa(H, 0, x0, x1, t, t + .28, f + .5, d - .5, o); caixa(H, 0, x0 - .08, x1 + .08, t + .02, t + .1, f - .09, f, { cor: [.62, .3, .27] });
  quadro(H, 'porta', m - .65, m + .65, b, b + 2.3, f + 1.67); caixa(H, 0, m - .85, m - .65, b, b + 2.5, f + 1.58, f + 1.7, o); caixa(H, 0, m + .65, m + .85, b, b + 2.5, f + 1.58, f + 1.7, o); caixa(H, 0, m - .95, m + .95, b + 2.3, b + 2.55, f + 1.55, f + 1.7, o);
  H.cor = CLARO; const y0 = H.y0; H.y0 = t + .28; duasAguas(H, x0, x1, f, d - .5, 0, 'v', .3); H.y0 = y0;
  caixa(H, 0, m - .75, m + .75, H.fundo, y + .22, 1.15, 2.35, o); caixa(H, 0, m - .55, m + .55, y + .22, y + .92, 1.35, 2.15, o); caixa(H, 0, m - .66, m + .66, y + .92, y + 1.04, 1.24, 2.26, o); caixa(H, 0, m - .3, m + .3, y + 1.04, y + 1.07, 1.5, 2, { cor: [.3, .28, .3] });
  for (const q of [.17, w - .17]) muro(H, q, .1, q, d, 1.5); muro(H, 0, d - .1, w, d - .1, 1.9);
  return [[m, 1.75, .8, .65], [m, (f - .6 + d) / 2, 3.2, (d - f + .6) / 2], [.17, d / 2, .25, d / 2], [w - .17, d / 2, .25, d / 2]];   // altar, templo e muros: [u, v, meia largura, meio fundo]
}

/* ---------- encaixe no quarteirão ---------- */
function cruza(A, B) {   // retângulos girados
  for (const P of [A, B]) for (let i = 0; i < 2; i++) {
    const nx = P[i + 1][1] - P[i][1], nz = P[i][0] - P[i + 1][0], f = Q => { let a = 1e9, b = -1e9; for (const p of Q) { const k = p[0] * nx + p[1] * nz; a = Math.min(a, k); b = Math.max(b, k); } return [a, b]; }, r = f(P), s = f(B === P ? A : B);
    if (r[1] <= s[0] + 1e-6 || s[1] <= r[0] + 1e-6) return false;
  }
  return true;
}
function encaixar(b, ix) {
  const q = b.polygon.slice(0, -1), feitas = [], muros = [], ocupado = [], oeste = q[0][0] < -60, baixo = b.detail === 'low';
  const cabe = (e, s, w, d) => {
    const P = (u, v) => [e.a[0] + e.ux * u + e.nx * v, e.a[1] + e.uz * u + e.nz * v], c = [P(s + .03, .03), P(s + w - .03, .03), P(s + w - .03, d - .03), P(s + .03, d - .03)];
    for (let i = 0; i < 4; i++) { const m = c[i], n = c[(i + 1) % 4], k = Math.ceil(Math.hypot(m[0] - n[0], m[1] - n[1]) / .8); for (let j = 0; j < k; j++) if (!pointInPoly(m[0] + (n[0] - m[0]) * j / k, m[1] + (n[1] - m[1]) * j / k, q)) return null; }
    return feitas.some(f => cruza(f.c, c)) ? null : c;
  };
  const E = q.map((a, i) => { const p = q[(i + 1) % q.length], L = Math.hypot(p[0] - a[0], p[1] - a[1]), ux = (p[0] - a[0]) / L, uz = (p[1] - a[1]) / L; let nx = -uz, nz = ux; if (!pointInPoly((a[0] + p[0]) / 2 + nx * .1, (a[1] + p[1]) / 2 + nz * .1, q)) { nx = -nx; nz = -nz; } return { a, L, ux, uz, nx, nz }; }).filter(e => e.L > .3).sort((x, y) => y.L - x.L);
  const abertos = VISITAS.filter(v => v.bloco === b.id && reservar(E, v)); for (const v of abertos) { feitas.push({ c: v.c, visita: v, e: v.e, s: v.s, w: v.w, d: v.d }); ocupado.push([v.e, v.s, v.s + v.w]); }
  let rica = !abertos.length && !baixo && b.area > 420 && hash2(ix, 31) < (oeste ? .5 : .24);
  for (const e of E) {
    let s = 0;
    while (s < e.L - 2.6) {
      let ok = null;
      if (rica && s > (e.L - 13) * .3) for (const [w, d] of [[13, 11], [12, 10.5], [11, 10]]) { const c = cabe(e, s, w, d); if (c) { ok = { w, d, c, rica: true }; rica = false; break; } }
      if (!ok) for (const w0 of [R(5.2, 9.2), 6.4, 5, 3.9, 3]) {
        const resto = e.L - s, w = resto - w0 < 2.8 ? Math.min(resto, 10.5) : w0; let achou = null;
        for (let d = R(8.6, 11); d >= 3 && !achou; d -= .7) { const c = cabe(e, s, Math.min(w, resto), d); if (c) achou = { w: Math.min(w, resto), d, c }; }
        if (achou && (!ok || achou.w * achou.d > ok.w * ok.d * 1.25)) ok = achou; if (ok && ok.d > 5.5) break;
      }
      if (ok) { feitas.push({ ...ok, e, s }); ocupado.push([e, s, s + ok.w]); s += ok.w; } else s += .4;
    }
    let livre = 0; for (const [, a, z] of [...ocupado.filter(o => o[0] === e).sort((x, y) => x[1] - y[1]), [e, e.L, e.L]]) { if (a - livre > .3) muros.push([e, livre, a]); livre = Math.max(livre, z); }
  }
  return { q, feitas, muros };
}

// Olimpieion em 415 a.C.: obra parada havia um século. Sobre a plataforma, tambores de coluna por acabar
function obra(b, casa) {
  const [x0, z0] = b.polygon[0], H = casa({ a: [x0, z0], ux: 1, uz: 0, nx: 0, nz: 1 }, 0), w = b.polygon[1][0] - x0, d = b.polygon[2][1] - z0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const n = Math.floor(R(0, 3.6) * (i / 8 + .35)); if (n) tronco(H, 2 + (w - 4) * i / 7, 2 + (d - 4) * j / 3, b.topo, Array.from({ length: n + 1 }, (_, k) => [.78 - k * .02, k * .75]).concat([[0, n * .75]]), vezes(CLARO, R(.86, .98)), 10); }
}

// caminho do aluno (casa, Ágora, Acrópole): coisas do dia a dia encostadas na parede, ao lado da porta (D-152)
const CAMINHO = new Set(['010', '020', '021', '023', '032', '033', '034', '035', '043', '044', '045', '054', '055', '077', '078', '090'].map(n => 'block_' + n));
export const SOLEIRAS = [], PORTAS = [];   // PORTAS: portas para a rua {x, z, n: para fora, u: ao longo da parede} (povo-bairros.js)
function soleira(H, w, ix, n) {
  if (!H.porta || H.porta[1] > .1 || H.porta[2] > 1.4) return;
  const tipo = Math.floor(hash2(ix * 7 + n, 91) * 5), lado = H.porta[0] > w / 2 ? -1 : 1, u = k => H.porta[0] + lado * k, V = -.3, P = (a, v) => [H.ax + H.ux * a + H.nx * v, H.az + H.uz * a + H.nz * v];
  if (tipo === 4 || u(2.1) < .1 || u(2.1) > w - .1 || solidHit(...P(u(1.2), -2.2), .5) || slopeAt(...P(u(1.2), -.6)) > .25) return;   // só onde sobra rua para passar
  const g = H.solo(u(1.3), V), cx = (a, b, y0, y1, v0, v1, cor) => caixa(H, 3, Math.min(u(a), u(b)), Math.max(u(a), u(b)), g + y0, g + y1, v0, v1, { cor });
  if (tipo === 0) { jarro(H, u(.95), V, 1.05); jarro(H, u(1.45), V, .8); }
  else if (tipo === 1) { detalhar(() => { cx(.85, 2.05, .4, .47, V - .17, V + .17, [.92, .86, .78]); for (const a of [.95, 1.87]) cx(a, a + .08, 0, .4, V - .14, V + .14, [.7, .66, .62]); }); }
  else if (tipo === 2) { jarro(H, u(.95), V, .95); detalhar(() => tronco(H, u(1.5), V, g, [[.16, 0], [.23, .3], [.21, .3], [.05, .24]], [1.2, .95, .55], 9)); }
  else detalhar(() => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) { const a = .85 + j * .3 + i * .15; cx(a, a + .26, i * .2, i * .2 + .19, V - .2, V + .22, [.8 - i * .06 + j * .05, .74, .66]); } });   // lenha
  for (const a of tipo === 1 ? [1.1, 1.45, 1.8] : [1, 1.45]) addCirc(...P(u(a), V), .2, 'soleira'); SOLEIRAS.push([...P(u(1.3), V), tipo]);
}

export function* construirCasasBairro(scene, blocos) {
  const t0 = performance.now(), M = materiais(), grupo = new THREE.Group(), L = new Map(), arvores = []; grupo.name = 'casas de bairro';
  for (const [b, ix] of blocos) {
    semente = 7919 + ix * 104729;
    const cx = b.polygon[0][0], cz = b.polygon[0][1], k = Math.floor(cx / LADRILHO) + ',' + Math.floor(cz / LADRILHO);
    if (!L.has(k)) L.set(k, { base: lote(), fino: lote() }); saida = L.get(k);
    const { q, feitas, muros } = b.obra ? { q: b.polygon.slice(0, -1), feitas: [], muros: [] } : encaixar(b, ix), telha = R(.94, 1.06);
    const casa = (e, s) => { const x = e.a[0] + e.ux * s, z = e.a[1] + e.uz * s, c = R(.9, 1.06), H = { ax: x, az: z, ux: e.ux, uz: e.uz, nx: e.nx, nz: e.nz, sorte: R(0, 40), base: R(.45, .75), cor: [c, c * R(.95, 1.03), c * R(.9, 1.1)], corPedra: vezes(BRANCO, R(.9, 1.05)), corTelha: vezes([1, R(.94, 1.06), R(.92, 1.08)], telha * R(.92, 1.05)) }; H.solo = (u, v) => Hg(x + e.ux * u + e.nx * v, z + e.uz * u + e.nz * v); return H; };
    for (const f of feitas) {
      if (f.visita && !f.visita.colunas) continue;   // a casa vem de casas-visita.js; os banhos, de ceramico-edificios.js
      const H = casa(f.e, f.s); let lo = 1e9, hi = -1e9; for (const u of [0, f.w / 2, f.w]) for (const v of [0, f.d / 2, f.d]) { const y = H.solo(u, v); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      H.y0 = H.pe = hi; H.fundo = lo - .6;
      if (f.visita) {
        abrirLote(f.visita); for (const [u, v, hu, hv] of templo(H, f.w, f.d, f.visita.colunas)) addOBB(H.ax + H.ux * u + H.nx * v, H.az + H.uz * u + H.nz * v, hu, hv, Math.atan2(H.uz, H.ux), 'visita:templo');
        continue;
      }
      if (f.rica) H.cor = [1.06, 1.1, 1.18];
      (f.rica ? casaRica : casaComum)(H, f.w, f.d, arvores); if (!f.rica && CAMINHO.has(b.id)) soleira(H, f.w, ix, feitas.indexOf(f)); CASAS_ESTADO[f.rica ? 'ricas' : 'comuns']++;
      if (H.porta) PORTAS.push({ x: H.ax + H.ux * H.porta[0], z: H.az + H.uz * H.porta[0], nx: -H.nx, nz: -H.nz, ux: H.ux, uz: H.uz, bloco: b.id });
      CASAS_ESTADO.casas.push({ bloco: b.id, c: f.c, w: +f.w.toFixed(1), d: +f.d.toFixed(1), rica: !!f.rica, desnivel: +(hi - lo).toFixed(2) });
    }
    if (b.obra) obra(b, casa);
    if (!feitas.length && !b.obra) CASAS_ESTADO.semCasa.push(b.id);
    for (const [e, s0, s1] of muros) { const H = casa(e, s0); H.pe = H.solo(0, 0); muro(H, 0, .2, s1 - s0, .2); CASAS_ESTADO.muros++; }
    if (b.obra) continue;
    // árvores no miolo que sobrou
    const X = q.map(p => p[0]), Z = q.map(p => p[1]), O = { solo: (x, z) => Hg(x, z), ax: 0, az: 0, ux: 1, uz: 0, nx: 0, nz: 1 };
    for (let x = Math.min(...X) + 1.5; x < Math.max(...X); x += 3.4) for (let z = Math.min(...Z) + 1.5; z < Math.max(...Z); z += 3.4) {
      const r = 1.3, c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
      if (c.every(p => pointInPoly(p[0], p[1], q)) && !feitas.some(f => cruza(f.c, c)) && R() < .7) arvores.push([O, x, z, R(.16, .22)]);
    }
    yield;
  }
  for (const [k, l] of L) {
    const [i, j] = k.split(',').map(Number);
    for (const parte of ['base', 'fino']) for (let m = 0; m < 4; m++) {
      const o = l[parte][m]; if (!o.p.length) continue;
      const g = new THREE.BufferGeometry(); for (const [nome, v, n] of [['position', o.p, 3], ['normal', o.n, 3], ['color', o.c, 3], ['uv', o.t, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, n));
      const me = new THREE.Mesh(g, M[m]); me.name = `bairro ${k} ${parte} ${MATS[m]}`; grupo.add(me);
      CASAS_ESTADO[parte === 'fino' ? 'detalhes' : 'triangulos'] += o.p.length / 9;
      if (parte === 'fino') { me.visible = false; g.computeBoundingBox(); perto.push({ m: me, b: g.boundingBox }); }
      l[parte][m] = null; yield;
    }
  }
  scene.add(grupo); saida = null; CASAS_ESTADO.arvores += arvores.length; CASAS_ESTADO.ms += Math.round(performance.now() - t0);
  if (arvores.length) carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => {
    gl.scene.name = 'oliveiras do bairro';
    instanciarKit(criarKit(gl, 'oliveiras do bairro'), arvores.map(([H, u, v, e]) => matriz(H.ax + H.ux * u + H.nx * v, H.solo(u, v), H.az + H.uz * u + H.nz * v, hash2(u, v) * 6.28, e, e, e)), scene);
  }).catch(e => console.warn('Oliveiras do bairro não carregadas:', e && e.message));
}

export function atualizarCasasBairro(camera) {
  const { x, z } = camera.position;
  for (const { m, b } of perto) { const dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z), d = Math.hypot(dx, dz); m.visible = d < (m.visible ? VISTA + 4 : VISTA) && camera.position.y < 45; }
}
