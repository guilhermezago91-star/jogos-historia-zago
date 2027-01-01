// Acontecimentos urbanos do Atenas Viva (D-207): liga o controlador do GPT (acontecimentos.js) às cenas do jogo. Cada passo só é
// confirmado quando a ação aconteceu de verdade (o saco chegou ao lugar, a hídria foi enchida…). Um acontecimento começa quando o
// aluno está perto e a anterior da cadeia terminou; vale uma vez por sessão e nada disto é missão. ?acontecimentos=nao desliga.
import { ACONTECIMENTOS } from '../config.js';
import { P } from '../estado.js';
import { camera } from '../motor/cena.js';
import { groundY, linhaLivre } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { dialogoAberto } from '../ui/dialogo.js';
import { livroAberto } from '../ui/livro.js';
import { feito } from '../sistemas/descobertas.js';
import { faseDoDia } from './oficina.js';
import { criarAcontecimentos } from './acontecimentos.js';
import * as A from '../personagens/atividades.js';
import { criarCarga, prontaCarga } from '../personagens/carga.js';
import { som } from './som-cidade.js';
import { EIRA } from './eira.js';
import { PASSANTES } from './agora-passantes.js';
import { MERCADO } from './mercado.js';
import { PADARIA } from './padaria-cena.js';
import { AGUA_CENA } from './agua-cena.js';
import { PORTO } from './pireu-comercio.js';
import { CARPINTARIA } from './carpintaria.js';
import { NECROPOLE } from './necropole.js';
import { CASA_ENSINO } from './casa-de-ensino.js';
import { MORADORES } from './gente-casas.js';
import { VISITAS } from './casas-visita.js';
import { ASSEMBLEIA } from '../missao/pnyx-assembleia.js';

const rumo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const longe = (p, q = [P.x, P.z]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// onde o aluno está, para o controlador (o primeiro que servir)
const REGIOES = [['eira', 134, -210.8, 38], ['padaria', -199, -131, 26], ['necropole', -238, -146, 36], ['carpintaria', -146.8, -24.5, 30],
  ['fonte', 8, 23, 34], ['casa', 48, 24, 30], ['agora', -22, -22, 55], ['pireu', -252, 204, 75]];
export const ACONTECE = { ctl: null, atual: {}, pronto: false, saco: null, escolaRegiao: null };
const G = new THREE.Group(); G.name = 'acontecimentos';
let catalogo = null, sacoModelo = null;

export function construirAcontecimentos(scene) {
  if (!ACONTECIMENTOS) return;
  scene.add(G);
  fetch('modelos/atenas-viva/acontecimentos.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(c => { catalogo = c; ACONTECE.ctl = criarAcontecimentos(c, { habilitado: true }); ACONTECE.pronto = true; })
    .catch(e => console.warn('Acontecimentos indisponíveis:', e && e.message));
}
function saco() {   // o mesmo saco de grão do sítio
  if (!sacoModelo) { sacoModelo = 'pedido'; carregarGLBLocal('modelos/sitio/sitio.glb').then(gl => { corrigirMateriais(gl.scene); let o = null; gl.scene.traverse(n => { if (!o && /^Saco/.test(n.name)) o = n; }); ACONTECE.saco = o; }); }
  if (!ACONTECE.saco) return null;
  const m = ACONTECE.saco.clone(true); m.visible = false; G.add(m); return m;
}
const somSaco = f => som.evento('saco', { x: f.x, z: f.z }, f.g.name);

// desenha e anima quem está emprestado a um acontecimento (a cena de origem deixa de cuidar dele)
function mostrar(f, dt, v) { f.g.visible = longe([f.x, f.z]) < 60; if (f.g.visible) f.anim(dt, v); }

/* ---------- uma carga de saco feita por alguém que já existe ---------- */
function entrega({ pronto, figura, montar, soltar }) {
  let C = null, s = null, preparo = null;
  return {
    pronto() { const f = figura(); if (!f) return false; A.carregarAtividade('CARGAS'); if (!s) s = saco(); return !!s && prontaCarga(f) && pronto(); },
    iniciar() { if (C) return; const f = figura(), m = montar(f); if (!m) return; preparo = m; f.ocupado = true; C = criarCarga(f, s, { chao: m.chao, som: somSaco }); s.visible = true; C.iniciar(m.de, m.ate, m.caminhos); },
    passo(dt) {
      if (!C) return null;
      const v = C.passo(dt); mostrar(C.f, dt, v);
      if (C.estado === 'feito') { soltar(C.f, preparo); C.f.ocupado = false; C.estado = 'fim'; }
      return C;
    },
    cancelar() { if (C && C.estado !== 'fim') { C.cancelar(); soltar(C.f, preparo); C.f.ocupado = false; } C = null; },
    guardar() { if (s && C && C.estado === 'fim' && A.foraDaVista(s.position.x, s.position.z, 20)) s.visible = false; },   // o grão seguiu adiante
    get carga() { return C; }
  };
}

/* ---------- eira: o lavrador ensaca e leva ao depósito ---------- */
const eira = entrega({
  figura: () => EIRA.pronto && EIRA.carregador,
  pronto: () => EIRA.carregador.g.visible,
  montar: f => {
    const M = (x, y) => EIRA.mundo(x, y), de = M(-1.6, -3.4), ate = M(1.75, -3.35), casa = M(...f.rota[0]);
    return { de: [...de, rumo(casa, de)], ate: [...ate, rumo(de, ate)], caminhos: { ate: [casa], depois: [casa] } };
  },
  soltar: f => { f.i = 0; f.ida = true; f.para = f.espera; A.soltar(f); }
});

/* ---------- ágora: o homem do carrinho leva o saco à barraca de pães ---------- */
const P02 = () => { const b = MERCADO.padeiro; return { de: [b.frente[0] - 4.5, b.z + 2.6], ate: [b.frente[0] + .15, b.z + .7] }; };
const agora = entrega({
  figura: () => PASSANTES.carregador && PASSANTES.carregador.f,
  pronto: () => {
    if (!MERCADO.padeiro) return false;
    const w = PASSANTES.carregador, q = P02();
    return (agora.carga && agora.carga.estado !== 'parado') || ((linhaLivre(w.x, w.z, ...q.de) || A.foraDaVista(w.x, w.z)) && linhaLivre(...q.de, ...q.ate));
  },
  montar: f => {
    const w = PASSANTES.carregador, q = P02(); w.ocupado = true; eira.guardar();
    if (linhaLivre(w.x, w.z, ...q.de)) A.por(f, w.x, w.z); else A.por(f, q.de[0] - 3, q.de[1] + 1);
    return { de: [...q.de, rumo([f.x, f.z], q.de)], ate: [...q.ate, rumo(q.de, q.ate)], caminhos: {} };
  },
  soltar: f => { const w = PASSANTES.carregador; w.x = f.x; w.z = f.z; if (w.rota) [w.tx, w.tz] = w.rota[w.i]; w.ocupado = false; }
});

/* ---------- padaria: o padeiro recebe o grão à porta e leva para junto da mesa ---------- */
export const PADARIA_SACO = { porta: [-2.6, 2.2], mesa: [2.45, 1.3], meio: [[-.6, 1.6]] };   // medidas do lote
const padaria = entrega({
  figura: () => PADARIA.casa && PADARIA.padeiro,
  pronto: () => PADARIA.ocupado || (PADARIA.estado === 'amassar' && PADARIA.freg === 'longe'),
  montar: () => {
    agora.guardar(); const { M, y } = PADARIA.casa, q = PADARIA_SACO, de = M(q.porta), ate = M(q.mesa), meio = q.meio.map(M); PADARIA.ocupado = true;
    return { de: [...de, rumo(meio[0], de)], ate: [...ate, rumo(meio[meio.length - 1], ate)], caminhos: { ate: meio, com: meio }, chao: () => y };
  },
  soltar: () => { PADARIA.ocupado = false; PADARIA.estado = 'à mesa'; const f = PADARIA.padeiro; f.rota = PADARIA.casa.rotas.mesa; f.k = 0; }
});

/* ---------- pireu: o carregador do trigo leva a carga do cais à colunata ---------- */
const porto = entrega({
  figura: () => PORTO.pronto && PORTO.gente.estivador,
  pronto: () => porto.carga ? true : PORTO.gente.estivador.g.visible,
  montar: f => {
    const M = (u, v) => PORTO.mundo(u, v), de = M(21, -3), ate = M(29.05, 7.5), meio = [M(21, 2.6), M(29.05, 5)];
    return { de: [...de, rumo([f.x, f.z], de)], ate: [...ate, rumo(meio[1], ate)], caminhos: { com: meio, depois: [meio[1], meio[0], M(21, -3)] } };
  },
  soltar: f => { f.i = 0; f.ida = true; f.para = f.espera; A.soltar(f); }
});

const doCarregador = E => ({ E, pronto: E.pronto, iniciar: E.iniciar, cancelar: E.cancelar });
const cargaPasso = (E, chegou, entregou) => (passo, dt, o) => {
  const C = E.passo(dt); if (!C) return null;
  if (o.n === 0) return chegou.ok(C) ? chegou.texto : null;
  return C.entregue() || C.estado === 'fim' ? entregou : null;
};
const naMao = { ok: C => ['levar', 'encostar', 'depor', 'voltar', 'feito', 'fim'].includes(C.estado), texto: 'saco erguido do chão pelos contatos de M01' };
const noDestino = { ok: C => ['encostar', 'depor', 'voltar', 'feito', 'fim'].includes(C.estado), texto: 'chegou ao destino com o saco nas mãos' };

/* ---------- água: a cena de sempre confirma; em casa, a moradora recolhe a hídria ---------- */
let casaAgua = null;
function moradora() { return MORADORES.find(f => f.casa === 'v_sobrado'); }
function rotaCasa(f) {   // do lugar dela até o banco, passando pelo vão da porta (medidas do lote, conferidas no modelo)
  const v = VISITAS.find(q => q.id === 'v_sobrado'); if (!v || !v.e) return null;
  const c = Math.cos(v.rot), s = Math.sin(v.rot), M = (a, b) => [v.x + a * c + b * s, v.z - a * s + b * c], local = (x, z) => [(x - v.x) * c - (z - v.z) * s, (x - v.x) * s + (z - v.z) * c];
  const PORTA = -.5, [bx, bz] = local(...AGUA_CENA.banco), meio = M(-.3, 1.2), dentro = M(-.7, 2.7), limiar = M(PORTA, v.d / 2 - .4), soleira = M(PORTA, v.d / 2 + .55);
  const lado = M(bx + .43 * (Math.sign(PORTA - bx) || 1), bz);
  return { casa: [f.x, f.z], banco: AGUA_CENA.banco, dentro, sair: [meio, dentro, limiar, soleira, lado], entrar: [soleira, limiar, dentro], voltar: [meio, [f.x, f.z]],
    chao: (x, z) => local(x, z)[1] < v.d / 2 + .1 ? v.cota + .255 : groundY(x, z) };
}
const M05 = 'AV_M05_AndarComHidria_Loop', M05B = 'AV_M05B_DepositarHidria';
const casa = {
  pronto() { const f = moradora(); A.carregarAtividade('AGUA'); return !!f && f.animado && !!A.AV.clipes[M05B] && !!AGUA_CENA.hidria && (casaAgua !== null || (AGUA_CENA.estado === 'descanso' && longe(AGUA_CENA.banco) < 40)); },
  iniciar(passo) {
    if (passo !== 'entrada' || casaAgua) return;
    const f = moradora(), r = rotaCasa(f); if (!r) return;
    AGUA_CENA.emCasa = true; f.ocupado = true; const y0 = f.g.position.y, rot0 = f.g.rotation.y;
    casaAgua = { f, r, y0, rot0, estado: 'sair', t: 0 }; f.x = r.casa[0]; f.z = r.casa[1]; f.k = 0; f.rota = r.sair;
  },
  passo(passo, dt) {
    const K = casaAgua; if (!K) return null;
    const f = K.f, H = AGUA_CENA.hidria;
    let v = 0, clipe = null, t = 0;
    const andar = vel => { v = A.seguir(f, f.rota, dt, vel); f.g.position.y = K.r.chao(f.x, f.z); };
    if (K.estado === 'sair') { andar(1); if (f.chegou) { K.estado = 'virar'; } }
    else if (K.estado === 'virar') { if (A.virarPara(f, rumo([f.x, f.z], K.r.banco), dt)) { K.estado = 'pegar'; K.t = 0; } }
    else if (K.estado === 'pegar') { K.t += dt; clipe = M05B; t = Math.max(0, A.duracao(M05B) - K.t); if (K.t >= A.duracao(M05B)) { K.estado = 'levar'; K.t = 0; f.k = 0; f.rota = K.r.entrar; } }
    else if (K.estado === 'levar') { andar(.95); K.t += v ? dt * Math.max(.4, v / 1.2) : 0; clipe = v ? M05 : M05B; t = v ? K.t : 0; if (f.chegou) { K.estado = 'usar'; K.t = 0; } }
    else if (K.estado === 'usar') { K.t += dt; clipe = M05B; t = K.t; if (K.t >= A.duracao(M05B)) { A.segurar(H, f, M05B, 'hidria', t); K.estado = 'voltar'; f.k = 0; f.rota = K.r.voltar; } }
    else if (K.estado === 'voltar') { andar(.9); if (f.chegou) { K.estado = 'fim'; f.g.position.set(K.r.casa[0], K.y0, K.r.casa[1]); f.g.rotation.y = K.rot0; f.ocupado = false; } }
    if (clipe) { A.posar(f, clipe, t); A.segurar(H, f, clipe, 'hidria', t); } else A.soltar(f);
    if (K.estado !== 'fim') mostrar(f, dt, v);
    if (passo === 'entrada') return ['levar', 'usar', 'voltar', 'fim'].includes(K.estado) ? 'hídria recolhida do banco pela moradora' : null;
    return ['voltar', 'fim'].includes(K.estado) ? 'hídria posta dentro de casa' : null;
  },
  cancelar() { const K = casaAgua; if (!K) return; A.soltar(K.f); K.f.g.position.set(K.r.casa[0], K.y0, K.r.casa[1]); K.f.g.rotation.y = K.rot0; K.f.ocupado = false; AGUA_CENA.emCasa = false; AGUA_CENA.devolver(); casaAgua = null; }
};
// depois de concluído: ela termina de voltar ao lugar, e a hídria só reaparece no banco quando ninguém vê
function depoisDaCasa(dt) {
  const K = casaAgua; if (!K) return;
  if (K.estado !== 'fim') casa.passo('uso', dt);
  else if (AGUA_CENA.emCasa && A.foraDaVista(...AGUA_CENA.banco, 14) && A.foraDaVista(...K.r.dentro, 14)) { AGUA_CENA.emCasa = false; AGUA_CENA.devolver(); }
}

/* ---------- carpintaria ---------- */
let tabuaDeixada = null, enxoGuardada = null;
const carp = () => CARPINTARIA.pronto && CARPINTARIA.mestre.g.visible;
function deixarTabua() {
  if (tabuaDeixada || !CARPINTARIA.tabua) return;
  const c = CARPINTARIA.carregador; tabuaDeixada = CARPINTARIA.tabua.clone(true); tabuaDeixada.visible = true;
  tabuaDeixada.position.set(c.x + .75, CARPINTARIA.cota + .08, c.z); tabuaDeixada.rotation.set(0, .5, 0); G.add(tabuaDeixada);
}
function guardarEnxo() {
  if (enxoGuardada || !CARPINTARIA.enxo) return;
  const [x, z] = CARPINTARIA.mundo(-2.72, -.3), raio = new THREE.Raycaster(new THREE.Vector3(x, CARPINTARIA.cota + 1.6, z), new THREE.Vector3(0, -1, 0), 0, 1.6);
  const bateu = raio.intersectObject(CARPINTARIA.grupo, true).find(h => h.object.visible);
  enxoGuardada = CARPINTARIA.enxo.clone(true); enxoGuardada.visible = true; enxoGuardada.position.set(x, (bateu ? bateu.point.y : CARPINTARIA.cota + .8) + .03, z); enxoGuardada.rotation.set(Math.PI / 2, 0, .7); G.add(enxoGuardada);
}

/* ---------- ágora: dois moradores param para conversar; depois da votação, comentam a notícia ---------- */
const NOTICIA = ['Dizem que os cidadãos aprovaram a expedição.', 'E quem vai trabalhar nos navios? Ainda teremos de cuidar de nossas famílias.'];
function balao(texto) {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 160; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(250,240,220,.95)'; c.fillRect(0, 0, 768, 160); c.strokeStyle = '#7a4a2a'; c.lineWidth = 8; c.strokeRect(4, 4, 760, 152);
  c.fillStyle = '#2e2018'; c.font = '34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const linhas = [''];
  for (const p of texto.split(' ')) { const t = (linhas[linhas.length - 1] + ' ' + p).trim(); if (c.measureText(t).width > 720) linhas.push(p); else linhas[linhas.length - 1] = t; }
  linhas.forEach((l, i) => c.fillText(l, 384, 80 + (i - (linhas.length - 1) / 2) * 44));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false })); s.scale.set(3.4, .71, 1); s.renderOrder = 20; G.add(s); return s;
}
function roda(noticia) {
  let K = null;
  const livre = w => !w.seguir && !w.rota && !w.agua && !w.ocupado && w.area && w !== PASSANTES.carregador && w.f.animado;
  function par() {
    const L = PASSANTES.lista.filter(w => livre(w) && longe([w.x, w.z]) < 22 && longe([w.x, w.z]) > 3);
    for (const a of L) for (const b of L) if (a !== b && longe([a.x, a.z], [b.x, b.z]) < 16 && linhaLivre(a.x, a.z, b.x, b.z)) return [a, b];
    return null;
  }
  // procurar um par custa caro (linha livre entre todos): no máximo duas vezes por segundo
  let achado = null, quando = -1e9;
  const procurar = () => { const t = performance.now(); if (t - quando > 500) { quando = t; achado = par(); } return achado; };
  const soltar = () => { if (!K || K.fim) return; for (const w of K.w) { w.x = w.f.x; w.z = w.f.z; w.f.gesture = 0; w.ocupado = false; w.espera = .5; [w.tx, w.tz] = [w.x, w.z]; } for (const b of K.baloes) G.remove(b); K.baloes = []; };
  return {
    pronto: () => K !== null || !!procurar(),
    iniciar() {
      if (K) return; const p = par(); if (!p) return;
      const [a, b] = p, m = [(a.x + b.x) / 2, (a.z + b.z) / 2], d = longe([a.x, a.z], [b.x, b.z]) || 1, u = [(b.x - a.x) / d, (b.z - a.z) / d];
      K = { w: p, t: 0, baloes: [] };
      p.forEach((w, i) => { w.ocupado = true; const f = w.f; f.x = w.x; f.z = w.z; f.k = 0; const s = i ? .65 : -.65; f.rota = [[m[0] + u[0] * s, m[1] + u[1] * s]]; });
    },
    passo(passo, dt, o) {
      if (!K) this.iniciar();
      if (!K) return null;
      if (K.fim) return 'conversaram e seguiram caminho';   // já se separaram; falta o controlador aceitar
      const [a, b] = K.w; let juntos = true;
      for (const [w, o2] of [[a, b], [b, a]]) {
        const f = w.f, v = A.seguir(f, f.rota, dt, 1.1);
        if (f.chegou) A.virarPara(f, rumo([f.x, f.z], [o2.f.x, o2.f.z]), dt); else juntos = false;
        w.x = f.x; w.z = f.z; mostrar(f, dt, v);
      }
      if (!juntos) return null;
      K.t += dt;
      const quem = Math.floor(K.t / 3.5) % 2; a.f.gesture = quem ? 0 : 1.3; b.f.gesture = quem ? 1.3 : 0;
      if (noticia) {
        if (!K.baloes.length) K.baloes = NOTICIA.map(balao);
        K.baloes.forEach((s, i) => { const f = K.w[i].f; s.visible = quem === i && longe([f.x, f.z]) < 18; s.position.set(f.x, f.g.position.y + 2.45, f.z); });
      }
      if (o.n === 0) return K.t > 1 ? 'dois moradores parados frente a frente' : null;
      if (K.t > 9) { soltar(); K.fim = true; return 'conversaram e seguiram caminho'; }
      return null;
    },
    cancelar() { soltar(); K = null; }
  };
}

/* ---------- quem faz cada acontecimento ---------- */
const observar = (pronto, passo) => ({ pronto, passo, iniciar() { }, cancelar() { } });
const tempo = (cond, seg, texto) => (passo, dt, o) => { o.s = cond() ? (o.s || 0) + dt : 0; return o.s >= seg ? texto : null; };
const passos = (...f) => (passo, dt, o) => f[o.n](passo, dt, o);
export const FAZ = {
  'av01-eira': { ...doCarregador(eira), regiao: 'eira', passo: cargaPasso(eira, naMao, 'saco no chão do depósito') },
  'av02-chegada': { ...doCarregador(agora), regiao: 'agora', passo: cargaPasso(agora, noDestino, 'saco deixado na barraca de pães') },
  'av03-padaria': {
    ...doCarregador(padaria), regiao: 'padaria',
    passo: (passo, dt, o) => { const C = padaria.passo(dt); if (o.n === 0) return C && (C.entregue() || C.estado === 'fim') ? 'saco de grão junto da mesa' : null; return tempo(() => !PADARIA.ocupado && PADARIA.estado === 'amassar' && PADARIA.padeiro.forceAnim, 3, 'o padeiro amassa')(passo, dt, o); }
  },
  'av04-agua': {
    ...observar(() => AGUA_CENA.pronto && AGUA_CENA.f.animado && !AGUA_CENA.emCasa, passos(
      () => AGUA_CENA.estado === 'volta' ? 'hídria enchida na bica' : null,
      () => AGUA_CENA.estado === 'volta' && AGUA_CENA.f.k >= 1 ? 'saiu da fonte com a hídria' : AGUA_CENA.estado === 'descanso' ? 'chegou a casa com a hídria' : null)), regiao: 'fonte'
  },
  'av05-casa': { ...casa, regiao: 'casa' },
  'av06-pireu': { ...doCarregador(porto), regiao: 'pireu', passo: cargaPasso(porto, naMao, 'carga deixada na colunata do trigo') },
  'av07-madeira': {
    ...observar(() => carp() && CARPINTARIA.carregador.animado && CARPINTARIA.mestre.animado, passos(
      () => { const c = CARPINTARIA.carregador; if (c.i === c.rota.length - 1 && !c.ida && c.para > 0 && c.para < 4) { deixarTabua(); return 'tábua deixada no pátio'; } return null; },
      tempo(() => CARPINTARIA.mestre.forceAnim === 'AV_M08_AjustarMadeira_Loop', 4, 'mestre trabalha a madeira com a enxó'))), regiao: 'carpintaria'
  },
  'av08-encontro': { ...roda(false), regiao: 'agora' },
  'av09-noticia': { ...roda(true), regiao: 'agora' },
  'av10-entardecer': {
    ...observar(() => carp() && CARPINTARIA.ajudante.animado, passos(
      tempo(() => CARPINTARIA.ajudante.kneel, 4, 'ajudante recolhe as aparas'),
      tempo(() => true, 2, 'enxó posta na mesa de ferramentas'))), regiao: 'carpintaria'
  },
  'av11-oferenda': {
    ...observar(() => { const f = NECROPOLE.familia && NECROPOLE.familia[3]; return !!f && f.g.visible; }, passos(
      () => longe([NECROPOLE.familia[3].x, NECROPOLE.familia[3].z]) < 16 ? 'família junto do túmulo' : null,
      () => NECROPOLE.oferta && NECROPOLE.oferta.feita ? 'tigela deixada junto ao túmulo' : null)), regiao: 'necropole'
  },
  'av12-escola': {
    ...observar(() => CASA_ENSINO.pronta && CASA_ENSINO.aula, passos(
      () => CASA_ENSINO.viu.mostrar ? 'o mestre mostrou a tabuleta' : null,
      () => CASA_ENSINO.viu.escrever ? 'o aluno escreveu na tabuleta' : null)), regiao: 'escola'
  }
};

function regiao() {
  if (CASA_ENSINO.centro && longe(CASA_ENSINO.centro) < 24) return 'escola';
  for (const [nome, x, z, r] of REGIOES) if (Math.hypot(P.x - x, P.z - z) < r) return nome;
  return '';
}
const fora = new Set();
export function atualizarAcontecimentos(dt) {
  const ctl = ACONTECE.ctl; if (!ctl) return;
  const R = regiao(), atual = ACONTECE.atual, fase = faseDoDia(), bloqueado = !!(P.locked || dialogoAberto() || livroAberto() || ASSEMBLEIA.ativa);
  if (!ASSEMBLEIA.ativa && feito('assembleia_sicilia')) ctl.registrarFato('sicilia_aprovada_confirmada');
  const estado = ctl.estado(), prontos = [];
  for (const e of catalogo.eventos) {
    const h = FAZ[e.id]; if (!h || estado.feitos.includes(e.id) || estado.falhas.includes(e.id)) continue;
    if (atual[e.id] || (h.regiao === R && e.fases.includes(fase) && e.dependeDe.every(d => estado.feitos.includes(d)) && h.pronto())) prontos.push(e.id);
  }
  for (const c of ctl.atualizar(dt, { regiao: R, fase, prontos, bloqueado, oculto: document.hidden })) {
    const h = FAZ[c.id];
    if (c.tipo === 'iniciar_passo') { const e = catalogo.eventos.find(q => q.id === c.id), n = e.passos.findIndex(p => p.id === c.passo); atual[c.id] = { token: c.token, passo: c.passo, n }; h.iniciar(c.passo); }
    else if (c.tipo === 'cancelar') { h.cancelar(); delete atual[c.id]; }
  }
  for (const id in atual) {
    const o = atual[id], h = FAZ[id]; if (document.hidden) break;   // em pausa (longe ou em conversa) quem já saiu termina o caminho; só a confirmação espera
    const ev = h.passo(o.passo, dt, o); if (!ev) continue;
    const r = ctl.confirmar({ id, token: o.token, passo: o.passo, evidencia: ev });
    if (r.aceito) { if (id === 'av10-entardecer' && r.concluido) guardarEnxo(); if (r.concluido) { delete atual[id]; if (h.E && h.E.carga && h.E.carga.estado !== 'fim') fora.add(h.E); } else o.s = 0; }
  }
  // quem já entregou ainda volta ao posto
  for (const E of fora) { E.passo(dt); if (!E.carga || E.carga.estado === 'fim') fora.delete(E); }
  depoisDaCasa(dt);
}
