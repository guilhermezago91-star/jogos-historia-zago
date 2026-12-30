import { mostrarPorto, marcarPorto } from './pireu-mapa.js';
// Minimapa (norte no topo), desenhado a partir do mesmo JSON da Planta C. M ou clique amplia.
import { D, LOC, RIVER } from '../mundo/planta.js';
import { RURAL_COLORS } from '../mundo/cidade.js';
import { P } from '../estado.js';
import { $ } from '../util.js';
import { pintarLugares } from './lugares.js';

let base = null, ctxP, ctxG, grande = false, pontosMapa = () => [];
// cartões de lugar no mapa (como no original): laranja = ainda não lido, verde = lido. fn() → [[x, z, lido]]
export function definirPontosMapa(fn) { pontosMapa = fn; }

export function desenharBase(ctx, W, H, norte = true) {
  const sx = W / 600, sz = H / 500, X = x => (x + 300) * sx, Z = z => (z + 250) * sz;
  const linha = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Z(p[1])) : ctx.moveTo(X(p[0]), Z(p[1]))); };
  ctx.fillStyle = '#8f9a5c'; ctx.fillRect(0, 0, W, H);
  D.rural_plots.forEach(r => { const c = RURAL_COLORS[r.kind]; ctx.fillStyle = 'rgb(' + (c[0] * 255 | 0) + ',' + (c[1] * 255 | 0) + ',' + (c[2] * 255 | 0) + ')'; ctx.fillRect(X(r.x - r.w / 2), Z(r.z - r.h / 2), r.w * sx, r.h * sz); });
  linha(D.wall); ctx.fillStyle = '#c9b484'; ctx.fill();
  const ac = D.agora_core.bounds; ctx.fillStyle = '#e2d6b0'; ctx.fillRect(X(ac[0]), Z(ac[1]), (ac[2] - ac[0]) * sx, (ac[3] - ac[1]) * sz);
  ctx.fillStyle = 'rgba(150,95,70,.75)';
  D.urban_blocks.forEach(b => { linha(b.polygon); ctx.fill(); });
  D.terrain_hills.forEach(h => { ctx.beginPath(); ctx.ellipse(X(h.x), Z(h.z), h.rx * sx, h.rz * sz, 0, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(60,45,25,.55)'; ctx.lineWidth = 1; ctx.stroke(); });
  linha(RIVER); ctx.strokeStyle = '#3f86b8'; ctx.lineWidth = Math.max(2, 2.2 * sx); ctx.stroke();
  const rc = { main: '#f2e8cf', secondary: '#e1d2ad', pedestrian: '#cbbd98' };
  D.roads.forEach(r => { linha(r.points); ctx.strokeStyle = rc[r.type]; ctx.lineWidth = Math.max(1, r.width * sx * 0.7); ctx.stroke(); });
  if (D.long_walls) { linha(D.long_walls.costa); ctx.lineTo(-W, 3 * H); ctx.lineTo(-W, 0); ctx.fillStyle = '#3f86b8'; ctx.fill(); ctx.strokeStyle = '#5b4a30'; ctx.lineWidth = Math.max(1.5, 1.6 * sx); for (const l of D.long_walls.lados) { linha(l); ctx.stroke(); } }
  if (D.long_walls && mostrarPorto) marcarPorto(ctx,linha);
  linha(D.wall); ctx.strokeStyle = '#5b4a30'; ctx.lineWidth = Math.max(2, 2.4 * sx); ctx.stroke();
  D.footprints.forEach(f => { const l = LOC[f.id]; if (!l) return; ctx.fillStyle = '#f7f2e4'; ctx.fillRect(X(l.x - f.width / 2), Z(l.z + (f.dz || 0) - f.depth / 2), Math.max(2, f.width * sx), Math.max(2, f.depth * sz)); });
  // portões: miolo escuro e aro branco, para não parecerem os pontos laranja dos cartões
  D.gates.forEach(g => { ctx.beginPath(); ctx.arc(X(g.x), Z(g.z), Math.max(3, 3.4 * sx), 0, 7); ctx.fillStyle = g.id === 'long_walls' && !D.long_walls ? '#c0392b' : '#5b4a30'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 1.2 * sx); ctx.stroke(); });
  if (norte) { ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(13 * sx + 4) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('N ↑', W - 26 * sx - 8, 16 * sz + 6); }
}
function camada(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; desenharBase(c.getContext('2d'), W, H); return c; }

export function construirMinimapa() {
  base = { p: camada(432, 360), g: camada(900, 750) };
  ctxP = $('mini').getContext('2d'); ctxG = $('mapaTela').getContext('2d');
  $('mini').addEventListener('click', alternarMapa);
  $('mapaTela').addEventListener('click', alternarMapa); $('mpFechar').addEventListener('click', alternarMapa);
  // Esc fecha o mapa antes de o menu ouvir a tecla
  window.addEventListener('keydown', e => { if (grande && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); alternarMapa(); }
    else if (grande && (e.key === 'Enter' || e.key === ' ') && $('mapaGrande').contains(document.activeElement)) e.stopImmediatePropagation();   // a tecla é do botão da lista, não da cidade
  }, true);
}
export function alternarMapa() { grande = !grande; if (grande) pintarLugares(); $('mapaGrande').hidden = !grande; if (!grande) $('c').focus(); }
export function fecharMapa() { if (grande) alternarMapa(); }

// nomes no mapa grande: [nome, x, z, só com espaço]. O tamanho segue a tela, para dar para ler no celular.
const NOMES = [['Casa de Nikos', -132, -99], ['Cerâmico', -158, -58], ['Ágora', -35, -26], ['Hefesteion', -98, -24, 1], ['Areópago', -25, 58], ['Acrópole', 58, 72], ['Pnyx', -110, 80],
  ['Teatro de Dioniso', 88, 134], ['Colina das Musas', -77, 152, 1], ['Olimpieion', 145, 160, 1], ['Academia', -246, -226], ['Necrópole', -236, -146], ['Liceu', 250, 12], ['Pireu', -250, 190]];
function nomes(ctx, W, H) {
  const largura = $('mapaTela').clientWidth || W, e = W / largura, folga = largura >= 560, px = Math.round((folga ? 16 : 11.5) * e);
  ctx.font = '700 ' + px + 'px "Alegreya Sans",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const [n, x, z, extra] of NOMES) {
    if (extra && !folga) continue;
    const m = ctx.measureText(n).width / 2 + 6, cx = Math.min(W - m, Math.max(m, (x + 300) * W / 600)), cz = (z + 250) * H / 500;
    ctx.strokeStyle = 'rgba(27,19,14,.92)'; ctx.lineWidth = px * .3; ctx.strokeText(n, cx, cz); ctx.fillStyle = '#fff6e0'; ctx.fillText(n, cx, cz);
  }
}

function marcas(ctx, W, H, alvo) {
  const sx = W / 600, sz = H / 500;
  for (const [x, z, ok] of pontosMapa()) { ctx.beginPath(); ctx.arc((x + 300) * sx, (z + 250) * sz, Math.max(2, (ok ? 2.4 : 3) * sx), 0, 7); ctx.fillStyle = ok ? 'rgba(159,174,92,.9)' : '#eaa36a'; ctx.fill(); }
  if (alvo) { ctx.beginPath(); ctx.arc((alvo[0] + 300) * sx, (alvo[1] + 250) * sz, Math.max(4, 5 * sx), 0, 7); ctx.fillStyle = '#ffd24a'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke(); }
  const px = (P.x + 300) * sx, pz = (P.z + 250) * sz, r = Math.max(7, 8 * sx);
  ctx.save(); ctx.translate(px, pz); ctx.rotate(Math.atan2(Math.cos(P.face), Math.sin(P.face)));
  ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r * 0.7, r * 0.65); ctx.lineTo(-r * 0.7, -r * 0.65); ctx.closePath();
  ctx.fillStyle = '#e8352e'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
}
export function desenharMinimapa(alvo) {
  ctxP.drawImage(base.p, 0, 0); marcas(ctxP, 432, 360, alvo);
  if (grande) { ctxG.drawImage(base.g, 0, 0); marcas(ctxG, 900, 750, alvo); nomes(ctxG, 900, 750); }
}
