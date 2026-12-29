// Implantação dos modelos novos (D-085): objetos, pessoas e animais de modelos/jogo/. Nada aqui mexe em muralha, via, relevo ou missão.
// Cada peça entra num lugar com função histórica; se o GLB falhar, o que já existia no lugar continua (as trocas só acontecem depois de o modelo carregar).
// Posições escolhidas em chão livre (livre(): canStand num anel em volta e afastado das vias, para não fechar passagem).
import { MOV } from '../config.js';
import { CAMPO_NOVO } from '../config.js';
import { CENTRO_CURRAL } from './campo.js';
import { LOC, D } from './planta.js';
import { groundY, addCirc, addOBB, canStand } from './colisao.js';
import { segNearest } from '../util.js';
import { colocarNovo, NOVOS } from '../motor/novos-modelos.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarVivoNoMundo } from './vivos-novos.js';
import { PECAS_0AD } from './pecas-0ad.js';
import { OFICINAS } from './ceramico-gente.js';
import { TAVERNA } from './ceramico-povo.js';
import { AGORA } from './agora.js';
import { PNYX } from './pnyx.js';

export const IMPLANTACAO = { objetos: [], pessoas: [], animais: [], substituidos: [], campo: [] };   // para os testes e o relatório

function distVia(x, z) {
  let m = 1e9;
  for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) m = Math.min(m, segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]).d);
  return m;
}
const anel = (x, z, r) => canStand(x, z) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => canStand(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r));
// primeiro ponto livre perto de (x, z): espiral de até `max` u; via = distância mínima de qualquer via (0 = tanto faz)
export function livre(x, z, r = 1, via = 0, max = 8, aceita = () => true) {
  for (let d = 0; d <= max; d += 1) for (let k = 0; k < (d ? 12 : 1); k++) {
    const a = k * .5236 + d, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (aceita(px, pz) && anel(px, pz, r) && (!via || distVia(px, pz) >= via)) return [px, pz];
  }
  return null;
}

function objeto(nome, scene, x, z, o = {}) {
  const p = o.fixo ? [x, z] : livre(x, z, o.r || .8, o.via || 0, o.max || 6, o.aceita);
  if (!p) { IMPLANTACAO.objetos.push({ nome, ok: false, x, z }); return Promise.resolve(null); }
  const y = o.y ?? groundY(p[0], p[1]);
  return colocarNovo(nome, scene, { x: p[0], y, z: p[1], s: o.s || 1, rot: o.rot || 0, rx: o.rx || 0 }).then(h => {
    IMPLANTACAO.objetos.push({ nome, ok: !!h, x: +p[0].toFixed(1), z: +p[1].toFixed(1), onde: o.onde });
    if (h && o.col) addCirc(p[0], p[1], o.col, 'novo-' + nome);
    return h;
  });
}

export function construirNovosAssets(scene) {
  const g = new THREE.Group(); g.name = 'novos-assets'; scene.add(g);
  santuarios(g); ceramicoOficinas(g); mercadoOleiro(g); cemiterio(g); odeao(g); strategeion(g); tear(g);
  // A D-080 embute utensílios na taverna modular. Só a construção de reserva precisa destes.
  TAVERNA.carregamento.then(modular => { if (!modular) taverna(g); });
  pessoas(scene); animais(scene); campo(g);
  return g;
}

/* ---------- santuários de rua do 0 A.D. (D-072): altar de mármore diante da porta e um braseiro ao lado ---------- */
function santuarios(g) {
  for (const s of PECAS_0AD.sitios.filter(q => q.k.startsWith('shrine'))) {
    const fx = Math.sin(s.ry), fz = Math.cos(s.ry), dist = s.d / 2 + 2.6;
    const ax = s.x + fx * dist, az = s.z + fz * dist, lat = [-fz, fx];
    // Mantém livre a chegada pela frente, também nos santuários redondos.
    const frente = Math.max(s.w, s.d) / 2 + 1.6;
    const acessoX = s.x + fx * frente, acessoZ = s.z + fz * frente;
    const preservaAcesso = raio => (x, z) => Math.hypot(x - acessoX, z - acessoZ) > raio + MOV.RAIO;
    objeto('marble-altar', g, ax, az, { rot: s.ry, col: .75, via: 1.5, max: 3, aceita: preservaAcesso(.75), onde: 'santuário ' + s.onde }).then(() => {
      objeto('bronze-brazier', g, ax + lat[0] * 1.6, az + lat[1] * 1.6, { s: .95, col: .35, via: 1.5, max: 6, aceita: preservaAcesso(.35), onde: 'braseiro do santuário' });
    });
  }
}

/* ---------- Cerâmico: louça secando ao lado de cada oficina (ao lado dos trabalhadores, nunca na porta) ---------- */
function ceramicoOficinas(g) {
  OFICINAS.lista.forEach((o, i) => {
    const ang = Math.atan2(o.f[0], o.f[1]), per = [-o.f[1], o.f[0]], fr = 4.4 + 1.6;
    const base = (lado, desl) => [o.x + o.f[0] * fr + per[0] * (lado * 3.9 + desl), o.z + o.f[1] * fr + per[1] * (lado * 3.9 + desl)];
    const [ax, az] = base(-1, 0);
    objeto('amphorae-rack', g, ax, az, { rot: ang, col: .8, via: 2.5, max: 3, onde: 'oficina ' + (i + 1) + ': prateleira de ânforas' });
    const jarras = [['greek_jar', 1.5, 0], ['ancient_greek_jar', 1.3, .9], ['bell-krater', 1.6, -.9], ['greek_jar_2', 1.5, 1.7], ['ancient_greek_vase', 1.4, 2.5]];
    jarras.forEach(([n, s, d], k) => { const [x, z] = base(1, d + (i % 2 ? .4 : 0)); objeto(n, g, x, z, { s, rot: k * 2.1 + i, col: .3, via: 2.5, max: 2.5, onde: 'oficina ' + (i + 1) + ': louça secando' }); });
  });
}

/* ---------- taverna do Cerâmico: lamparinas e cálice nas mesas, jarra no balcão, ânforas ao fundo (troca a taça provisória do 0 A.D./reodesuxz) ---------- */
function taverna(g) {
  const { x, z } = TAVERNA, y = groundY(x, z);
  const fixo = (nome, lx, lz, topo, o = {}) => objeto(nome, g, x + lx, z + lz, { fixo: true, y: y + topo, ...o, onde: 'taverna' });
  fixo('clay-oil-lamp', 1.35, -.85, .96, { s: 1.7, rot: .6 }); fixo('clay-oil-lamp', 2.45, 1.4, .96, { s: 1.7, rot: 2 }); fixo('clay-oil-lamp', -1.5, 1.0, .96, { s: 1.7, rot: 4 });
  fixo('bell-krater', -1.05, 1.5, .96, { s: .9, rot: 1 });
  fixo('1915_718_kylix', -2.85, -1.6, 1.3, { s: .8, rot: .3 });
  fixo('amphorae-rack', 2.7, -2.55, 0, { s: 1, rot: 0, col: .8 });
}

/* ---------- barraca de vasos do mercado: troca os cinco vasos pintados provisórios por cerâmica de museu ---------- */
function mercadoOleiro(g) {
  const L = LOC.market, x = L.x + 7, z = L.z - 11, y = groundY(x, z) + .85;
  const lista = [['black-figure-amphora', 1.1], ['bell-krater', 1], ['greek_jar_2', 1], ['1915_718_kylix', .85], ['ancient_greek_jar', .62]];
  const antigos = [];
  g.parent.traverse(o => { if (o.name === 'vaso-pintado-mercado') antigos.push(o); });
  Promise.all(lista.map(([n, s], i) => objeto(n, g, x, z - 1 + i * .5, { fixo: true, y, s, rot: i * 1.3, onde: 'barraca de vasos do mercado' }))).then(hs => {
    if (!hs.every(Boolean)) return;
    antigos.forEach(m => m.parent && m.parent.remove(m)); IMPLANTACAO.substituidos.push('5 vasos pintados provisórios da barraca de vasos (vaso-pintado-mercado)');
  });
  objeto('amphorae-rack', g, x + 2.7, z - .2, { fixo: true, rot: -Math.PI / 2, col: .7, onde: 'atrás da barraca de vasos' });
}

/* ---------- Cerâmico, ao longo da estrada do cemitério: estelas funerárias ---------- */
function cemiterio(g) {
  const L = LOC.cemetery;
  [[-4, 6, .2], [2, 9, -.15], [-9, 1, .35], [5, 3, 0]].forEach(([dx, dz, r], i) =>
    objeto('grabstele__abschied_', g, L.x + dx, L.z + dz, { s: 1.05, rot: r + Math.PI / 2 * 0, col: .5, via: 3.5, max: 6, onde: 'cemitério do Cerâmico' }));
}

/* ---------- Odeão de Péricles: lira e aulo sobre uma mesa baixa, diante do pórtico (voltado para o teatro, a oeste) ---------- */
function odeao(g) {
  const ox = 113 - 10.5, oz = 122 + 5.6,   // 5,6 u ao lado do ponto do cartão do Odeão (101,4; 122), para não fechá-lo
    y0 = groundY(ox, oz);
  livreMesa(g, ox, oz, y0, 'Odeão de Péricles');
}
function livreMesa(g, x, z, y0, onde) {
  const p = livre(x, z, 1.1, 2, 5); if (!p) return;
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, .7), new THREE.MeshLambertMaterial({ color: 0x8a6a45 })); mesa.position.set(p[0], groundY(p[0], p[1]) + .62, p[1]); g.add(mesa);
  for (const sx of [-1, 1]) { const pe = new THREE.Mesh(new THREE.BoxGeometry(.08, .6, .5), mesa.material); pe.position.set(p[0] + sx * .62, groundY(p[0], p[1]) + .3, p[1]); g.add(pe); }
  addCirc(p[0], p[1], .8, 'novo-mesa-musica');
  const yt = groundY(p[0], p[1]) + .66;
  objeto('greek_lyre', g, p[0] - .4, p[1], { fixo: true, y: yt, rot: Math.PI / 2 + .3, rx: -.12, s: 1.1, onde });
  objeto('lyre', g, p[0] + .1, p[1] + .05, { fixo: true, y: yt, rot: -Math.PI / 2 - .2, rx: -.12, s: 1.1, onde });
  objeto('ancient_greek_aulos', g, p[0] + .5, p[1] - .1, { fixo: true, y: yt, rot: .6, s: 1, rx: -Math.PI / 2, onde });
}

/* ---------- Strategeion: dois escudos de hoplita encostados na parede, ao lado da porta ---------- */
function strategeion(g) {
  const E = AGORA.entradas && AGORA.entradas.strategeion; if (!E || !E.fora) return;
  const [fx, fz] = E.fora, P0 = AGORA.predios.strategeion;
  const ang = Math.atan2(fx - P0.x, fz - P0.z);   // a frente do prédio aponta para fora
  E.escudos.forEach(([x, z]) => objeto('hoplite-shield', g, x, z, { fixo: true, rot: ang, rx: -.22, s: 1, col: .0, onde: 'Strategeion' }));
}

/* ---------- Cerâmico: um tear de pesos ao ar livre, ao lado da segunda oficina (tecelagem doméstica de bairro; fora das casas do 019, onde ninguém o veria) ---------- */
function tear(g) {
  const o = OFICINAS.lista[1]; if (!o) return;
  const per = [-o.f[1], o.f[0]], fr = 4.4 + 2.2;
  objeto('greco-roman_loom', g, o.x + o.f[0] * fr - per[0] * 9, o.z + o.f[1] * fr - per[1] * 9, { r: 1.8, col: 1.2, via: 3, max: 5, rot: Math.atan2(o.f[0], o.f[1]), onde: 'tear de pesos ao lado de uma oficina do Cerâmico' });
}

/* ---------- pessoas: soldados e guardas dos modelos novos ---------- */
function pessoas(scene) {
  const reg = (nome, x, z, o) => { const p = o.fixo ? [x, z] : livre(x, z, .7, o.via ?? 2, o.max ?? 6); if (!p) return; return criarVivoNoMundo(scene, nome, p[0], p[1], { ...o, colisor: o.rota ? 0 : (o.colisor ?? .45) }).then(v => { IMPLANTACAO.pessoas.push({ nome, ok: !!v, x: +p[0].toFixed(1), z: +p[1].toFixed(1), onde: o.onde }); return v; }); };
  const dip = LOC.dipylon;
  reg('greek-hoplite', dip.x + 9, dip.z + 9, { s: .8, olhar: [dip.x, dip.z], onde: 'guarda do Dípilo (lado leste)' });
  reg('greek-hoplite', dip.x - 9, dip.z + 9, { s: .8, olhar: [dip.x, dip.z], onde: 'guarda do Dípilo (lado oeste)' });
  // patrulha de arqueiros citas (a polícia de Atenas) pela praça da ágora
  const ag = LOC.agora;
  reg('greek-archer', ag.x + 14, ag.z + 10, { s: .9, vagar: 0, rota: [[ag.x + 14, ag.z + 10], [ag.x + 14, ag.z + 30]], vel: 1.1, ritmo: 1, onde: 'patrulha de arqueiro na ágora' });
  reg('greek-archer', ag.x - 22, ag.z + 18, { s: .9, olhar: [ag.x, ag.z], onde: 'arqueiro de guarda na ágora' });
  // estratego na entrada da Pnyx, onde ficam os cidadãos da assembleia
  if (PNYX.bema) reg('greek-general', PNYX.bema.x + 7, PNYX.bema.z + 4, { s: .8, olhar: [PNYX.bema.x, PNYX.bema.z], onde: 'estratego junto à Pnyx' });
}

/* ---------- animais: pastos fora da muralha e o touro do santuário de Dioniso ---------- */
function animais(scene) {
  const reg = (nome, x, z, o) => { const p = livre(x, z, 1.1, 2, 7); if (!p) return; return criarVivoNoMundo(scene, nome, p[0], p[1], { pasto: true, ...o }).then(v => { IMPLANTACAO.animais.push({ nome, ok: !!v, x: +p[0].toFixed(1), z: +p[1].toFixed(1), onde: o.onde }); return v; }); };
  const L = LOC;
  reg('bull', L.dionysus.x + 12, L.dionysus.z + 3, { s: .85, olhar: [L.dionysus.x, L.dionysus.z], colisor: 1, onde: 'touro do sacrifício diante do templo de Dioniso' });
  const corral = PECAS_0AD.sitios.find(s => s.k === 'corral'), farm = PECAS_0AD.sitios.find(s => s.k === 'farm');
  if (corral) {
    const fx = Math.sin(corral.ry), fz = Math.cos(corral.ry), cx = CAMPO_NOVO ? CENTRO_CURRAL[0] : corral.x + fx * 11, cz = CAMPO_NOVO ? CENTRO_CURRAL[1] : corral.z + fz * 11;   // D-176: o rebanho mora no curral de pedra
    [['sheep', 0, 0], ['sheep', 2.2, 1.4], ['sheep', -2, 2], ['sheep', 1, -2.4], ['lamb', .6, 1.2], ['lamb', -1.2, -1], ...(CAMPO_NOVO ? [['sheep', 5, 2.6], ['sheep', -5, -2.2], ['sheep', 6, -1.5]] : [])].forEach(([n, dx, dz]) =>
      reg(n, cx + dx, cz + dz, { s: n === 'sheep' ? .9 : .95, vagar: 4, vel: .6, rot: dx, onde: 'rebanho junto ao curral' }));
  }
  if (farm) {
    const fx = Math.sin(farm.ry), fz = Math.cos(farm.ry), cx = farm.x + fx * 11, cz = farm.z + fz * 11;
    [['dairy-cow', 0, 0], ['bull', 3.5, 1.5]].forEach(([n, dx, dz]) => reg(n, cx + dx, cz + dz, { s: .85, vagar: 3, vel: .5, ritmo: .8, rot: dx, onde: 'bois e vaca junto ao sítio' }));
  }
  const ol = L.olives, cr = L.crops;
  [['sheep', 0, 0], ['sheep', 3, 2], ['lamb', 1.5, 1]].forEach(([n, dx, dz]) => reg(n, ol.x + 14 + dx, ol.z + 10 + dz, { s: .9, vagar: 5, vel: .6, onde: 'ovelhas no olival' }));
  [['dairy-cow', 0, 0], ['dairy-cow', 4, 1]].forEach(([n, dx, dz]) => reg(n, cr.x + dx, cr.z + 8 + dz, { s: .85, vagar: 3, vel: .5, ritmo: .8, onde: 'vacas nas lavouras' }));
}

/* ---------- campo (D-079): peças do 0 A.D. (CC BY-SA 3.0) no sítio, a nordeste, e na borda do olival ---------- */
function campo(g) {
  const S = 0.4;   // unidades do 0 A.D. -> u do jogo (conferido ao lado de uma pessoa)
  const por = (arq, x, z, o = {}) => {
    const p = o.fixo ? [x, z] : livre(x, z, o.r || 1, o.via ?? 2.5, 6);
    if (!p) { IMPLANTACAO.campo.push({ nome: arq, ok: false, x, z }); return; }
    if (o.col) addCirc(p[0], p[1], o.col, 'campo-' + arq);   // colisão pela posição, mesmo antes de o modelo chegar
    carregarGLBLocal('modelos/0ad/' + arq + '.glb').then(gl => {
      const m = corrigirMateriais(gl.scene.clone(true)), h = new THREE.Group(); h.add(m); h.name = 'campo-' + arq;
      h.position.set(p[0], groundY(p[0], p[1]), p[1]); h.rotation.set(o.rx || 0, o.rot || 0, 0, 'YXZ'); h.scale.setScalar(o.s || S); g.add(h);
      IMPLANTACAO.campo.push({ nome: arq, ok: true, x: +p[0].toFixed(1), z: +p[1].toFixed(1) });
    }).catch(e => { console.warn('Peça do campo não carregada:', arq, e && e.message); IMPLANTACAO.campo.push({ nome: arq, ok: false }); });
  };
  const sitio = PECAS_0AD.sitios.find(s => s.k === 'farm');
  if (sitio) {
    const c = Math.cos(sitio.ry), s = Math.sin(sitio.ry);
    const loc = (a, b) => [sitio.x + a * c + b * s, sitio.z - a * s + b * c];   // a: ao longo da fachada; b: para a frente
    // enxada e picareta encostadas na ponta da mesa (a parede da casa já tem caixa e potes na frente)
    por('props-hoe', ...loc(-4.9, sitio.d / 2 + 1.75), { fixo: true, rot: sitio.ry + Math.PI / 2, rx: -.16 });
    por('props-pick', ...loc(-4.85, sitio.d / 2 + 2.3), { fixo: true, rot: sitio.ry + Math.PI / 2, rx: -.22 });
    por('props-table-rect', ...loc(-6, sitio.d / 2 + 2), { rot: sitio.ry + Math.PI / 2, col: .85 });
    por('props-well', ...loc(-10, 2), { r: 1.6, col: 1, rot: sitio.ry });
    por('flora-trees-carob', ...loc(-10, -9), { r: 1.4, col: .5, rot: 1 });
    por('flora-trees-carob', ...loc(9, -11), { r: 1.4, col: .5, rot: 4, s: .36 });
  }
  const ol = LOC.olives;
  [[-17, -8, .4, .4], [-19, 5, 2.2, .36], [-18, -15, 4.1, .44]].forEach(([dx, dz, rot, esc]) => por('flora-trees-olive', ol.x + dx, ol.z + dz, { col: .55, rot, s: esc }));
}
