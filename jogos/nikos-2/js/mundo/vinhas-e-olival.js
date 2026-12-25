// Vinhas com lagar, na parcela "vinhedo", e casa do azeite, ao lado do olival (pranchas AGR-04, AGR-13, AGR-03 e AGR-12; D-164).
// Construções, videiras, muros e ferramentas modelados no Blender (modelos/vinhas-e-olival/). Aqui só há o encaixe, as barreiras,
// a rotina das pessoas e uma conversa curta com seis delas (sem missão). ?vinhas=nao deixa os dois lugares como eram.
import { VINHAS_NOVAS } from '../config.js';
import { P } from '../estado.js';
import { addCirc, addOBB, removerColisores } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { criarSelo, selos as TODOS } from '../sistemas/marcadores.js';
import { ouvida } from '../sistemas/descobertas.js';
import { conversar } from '../missao/agora-conversas.js';
import { VINHAS_TXT, AZEITE_TXT } from '../missao/vinhas-e-olival-textos.js';

const V = criarOficina('vinhas', 65, -210.5, 0, 6, 4), Z = criarOficina('azeite', -162, -197.25, 0, 5, 3.75);
export const INICIO_VINHAS = [...V.mundo(-1.5, -11.5), Math.PI], INICIO_AZEITE = [...Z.mundo(-1, -11), Math.PI];
const lugar = O => ({ ativo: VINHAS_NOVAS, pronto: false, falhou: false, grupo: null, O, mundo: O.mundo, fase: null, gente: {}, conversas: [], partes: {} });
export const VINHAS = lugar(V), AZEITE = lugar(Z);
const dentro = (O, x, z, x0, x1, y0, y1) => { const a = x - O.cx, b = O.cz - z; return a > x0 && a < x1 && b > y0 && b < y1; };
// sem tufo de capim nas construções, nos pátios e entre as videiras
export const nasVinhas = (x, z) => VINHAS_NOVAS && (dentro(V, x, z, -8, 9.8, -8, 4.4) || dentro(V, x, z, -36.3, -11.7, -7.8, 23.8) || dentro(V, x, z, 9.7, 25.3, 3.6, 23.8) || dentro(Z, x, z, -10.5, 5.5, -7.5, 4.2) || dentro(Z, x, z, -4.4, 0, -13.4, -7.5) || PANOS.some(([a, b]) => Math.hypot(a - x, b - z) < 3.2));

/* ---------- medidas (as mesmas do Blender) ---------- */
const PASSO = 1.6, FILEIRAS = [   // [x da primeira, x da última, y de cada fileira, tipo de cada uma]
  [-34.8, -15.6, [-6, -3.5, -1, 1.5, 4, 6.5], 'CCBBAA'], [-34.8, -15.6, [12, 14.5, 17, 19.5, 22], 'AAAAA'], [13, 22.6, [6, 8.4, 10.8, 13.2, 15.6, 18, 20.4], 'BBBBBBB']];
const MUROS_V = [];
for (const [x0, x1, y0, y1, xa, a, b] of [[-36, -12, -7.5, 8.5, 1, -.9, .9], [-36, -12, 10.5, 23.5, 1, 12.2, 14], [10, 25, 3.9, 23.5, 0, 6.3, 8.1]])
  MUROS_V.push([x0, x1, y0, y0 + .4, .7], [x0, x1, y1 - .4, y1, .7], xa ? [x0, x0 + .4, y0, y1, .7] : [x1 - .4, x1, y0, y1, .7], ...[[y0, a], [b, y1]].map(([p, q]) => xa ? [x1 - .4, x1, p, q, .7] : [x0, x0 + .4, p, q, .7]));
const PAREDES_V = [[-6, 6, 3.72, 4, 3], [-6, -5.72, -.2, 3.72, 2.8], [-.28, 0, .5, 3.72, 2.8]];
const TETOS_V = [[-6, 0, -4, 4, 3.7, 2.62], [0, 6, .8, 4, 2.8, 2.25]];
const CAIXAS_V = [...PAREDES_V, ...MUROS_V,
  [-6, -5.58, -4, -.2, 1.1], [-5.58, -3.75, -4, -3.58, .9], [2.5, 6, -4, -3.58, .85], [5.58, 6, -3.58, -.9, .85],   // muretas
  [-4.9, -1.9, .9, 2.9, .85], [-2.78, -2.32, 0, .9, .6], [-4.75, -3.95, .41, .9, .45],                                 // tanque, bica e degrau
  [-5.45, -4.8, -3.2, -1.95, .8], [-.8, -.44, -3.35, -2.15, .5], [2.85, 4.6, -3.35, -2.45, .9], [4.75, 5.4, -2.5, -1.4, 1.1],   // mesa, banco, ânforas e suporte
  [7.25, 8.55, 1.98, 2.32, .5]];
const CIRC_V = [[-5.8, -3.8, .12, 2.6], [-.16, -3.8, .12, 2.6], [-.16, -1.65, .12, 2.6], [2.05, 1, .11, 2.1], [4, 1, .11, 2.1], [5.84, 1, .11, 2.1], [-2.55, -.18, .5, .5], [-4.95, -4.62, .38, .6], [-4.15, -4.78, .36, .6], [-3.15, .3, .32, .5], [-5.32, .42, .34, .5],
  [.86, 3.05, .54, 1.6], [2.12, 3.05, .5, 1.5], [3.42, 3.05, .56, 1.6], [4.72, 3.05, .51, 1.5], [5.36, 1.92, .42, 1.2], [6.75, .3, .09, 2.2], [9.05, .3, .09, 2.2], [6.75, 2.5, .09, 2.2], [9.05, 2.5, .09, 2.2]];
const PAREDES_Z = [[-5, 5, 3.47, 3.75, 2.9], [4.72, 5, -.6, 3.47, 3], [-5, -4.72, -.6, 3.47, 3], [-4.72, -2.4, .76, 1.04, 3], [-2.68, -2.4, 1.04, 1.49, 3], [-2.68, -2.4, 2.89, 3.47, 3]];
const TETOS_Z = [[-5, 5, -1, 3.75, 3.3, 2.5]];
const CAIXAS_Z = [...PAREDES_Z,
  [-5, -4.58, -3.75, -.6, 1.1], [4.58, 5, -3.75, -.6, 1.1], [-5, -.85, -3.75, -3.33, .8], [.95, 5, -3.75, -3.33, .8],           // muretas da frente
  [-.81, -.19, .07, 1.03, 1.95], [-.92, -.5, .25, .85, 1], [-.15, 3.1, .43, .67, 1.8], [2.4, 3.05, .28, .82, 1.1],              // prensa
  [1.55, 3.55, -2.15, -1.2, .5], [3.1, 4.34, -3.33, -2.7, .8], [4.15, 4.6, -2.65, -1.85, .9], [-4.7, -3.7, 1.2, 2.35, .9], [1.05, 3.5, 2.62, 3.47, .9],   // bacias, mesa e ânforas
  [-36, -8, 8.54, 8.96, .7], [-8, -7.58, .75, 8.54, .7], [-8, -7.58, -11.25, -4.25, .7]];                                       // muro do olival
const CIRC_Z = [[-2.7, -2, 1.05, .6], [1.1, .55, .66, 1.5], [-2.45, -.48, .12, 2.4], [1.35, -.48, .12, 2.4], [4.8, -.48, .12, 2.4], [-1.18, -3.12, .28, .5], [-3.45, .38, .28, .5], [-4.22, -.88, .28, .5], [4.36, -1.35, .36, .5],
  [-1.55, 3, .45, 1.3], [-.62, 3, .47, 1.4], [.36, 3, .44, 1.3], [4.28, 3.05, .42, 1.2], [-4.25, 3.02, .42, 1.2], [-3.35, 3.02, .4, 1.1], [-3.45, 1.36, .25, .4], [1.86, -.71, .06, .5]];
export const PANOS = [[-174.4, -196.6, .4], [-180.3, -191.5, 2.4]];   // debaixo de duas oliveiras do olival (x, z do tronco e giro)

/* ---------- pessoas ---------- */
const NO_TANQUE = .5, LONGE = 190, LONGE_MIUDEZA = 62, LONGE_VINHA = 125, LONGE_GENTE = 60;
const POSTO = {   // [x, y, para onde olha, altura do pé]
  vinhas: { dicon: [.95, -.55, -2.6, .3], manes: [-2.85, 1.75, -3, -3, NO_TANQUE], xantias: [-4.1, 2.05, -2.9, 1.9, NO_TANQUE] },
  vinhas_tarde: { dicon: [2.3, -1.75, 3.6, -2.9], manes: [-4.2, -2.45, -5.1, -2.5], xantias: [-3, -5.8, -4.4, -4.9], filine: [-4.55, -5.5, -4.55, -4.7] },
  azeite: { timon: [1.75, -4.95, .1, -6.4], gelon: [-1.02, -2, -2.7, -2], socio: [-4.36, -2, -2.7, -2], trata: [2.1, -2.6, 2.1, -1.6] },
  azeite_tarde: { timon: [1.75, -4.95, .1, -6.4], gelon: [-3.3, -.5, -2.7, -1.6], socio: [-3.4, -4.6, -2.4, -5.2], trata: [2.1, -2.6, 2.1, -1.6] }
};
const a3 = new THREE.Vector3(); let miudV, miudZ, varas = [], cesto, videiras = [], rolo, viga, concha, panos = [], falando = null, rolar = 0;

export function construirVinhas(scene) {
  if (!VINHAS_NOVAS) return Promise.resolve(false);
  // figuras criadas já aqui, para animarPessoas() encontrá-las
  const v = VINHAS.gente, z = AZEITE.gente;
  v.dicon = V.pessoa({ tunic: 0xd9cba6, skin: 0xa87650, hair: 0x5a5048 }, 1, 'dono da vinha');
  v.manes = V.pessoa({ short: true, tunic: 0xb7a07a, skin: 0xa06c48, hair: 0x2a1c12 }, .98, 'trabalhador escravizado');
  v.xantias = V.pessoa({ short: true, tunic: 0x9f8a68, skin: 0xb98a63, hair: 0x7a4a24 }, .95, 'trabalhador escravizado');
  v.filine = V.pessoa({ tunic: 0xb98a5c, skin: 0xb0805a, hair: 0x2a1c14, veil: 0xc9b48c }, .95, 'colhedora livre');
  z.timon = Z.pessoa({ tunic: 0xe0d6bc, skin: 0xa87650, hair: 0x3a2a1c }, 1, 'comprador da colheita');
  z.gelon = Z.pessoa({ short: true, tunic: 0xb08e60, skin: 0x9c6b47, hair: 0x1f1712 }, 1, 'trabalhador por dia');
  z.socio = Z.pessoa({ short: true, tunic: 0x9a8a6e, skin: 0xa87650, hair: 0x4a3018 }, .97, 'trabalhador por dia');
  z.trata = Z.pessoa({ tunic: 0xa07c58, skin: 0xc09a78, hair: 0x8a4a26, veil: 0xa8946c }, .95, 'trabalhadora escravizada');
  z.colhedor = Z.pessoa({ short: true, tunic: 0xc0a878, skin: 0x9c6b47, hair: 0x2a2018 }, 1, 'colhedor');
  for (const f of [...Object.values(v), ...Object.values(z)]) f.bodyItems[0].scale.set(1.12, 1, 1.32);   // túnica folgada: a perna não atravessa o pano
  v.filine.rota = [[-14, .25], [-12.8, .02], [-10.8, 0], [-8.4, -2.4], [-7.1, -5.3], [-4.55, -5.55]]; v.filine.vel = .95; v.filine.espera = 7;   // da fileira ao cesto
  V.medirChao(); Z.medirChao();
  const abrir = (K, arq) => carregarGLBLocal('modelos/vinhas-e-olival/' + arq + '.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = arq; corrigirMateriais(g); g.position.set(K.O.cx, K.O.cota, K.O.cz);
    const parte = re => g.children.find(o => re.test(o.name)), G = K.grupo = new THREE.Group(); G.name = arq + ' e gente'; G.add(g); scene.add(G);
    return { gl, g, G, parte, tirar: re => { const p = parte(re); g.remove(p); p.position.set(0, 0, 0); return p; } };
  });
  const falhou = (K, nome) => e => { console.warn(nome + ' não carregado; o campo fica livre:', e && e.message); K.falhou = true; return false; };
  return Promise.all([abrir(VINHAS, 'vinho').then(montarVinho(scene)).catch(falhou(VINHAS, 'Lagar das vinhas')), abrir(AZEITE, 'azeite').then(montarAzeite(scene)).catch(falhou(AZEITE, 'Casa do azeite'))]);
}
const montarVinho = scene => ({ gl, g, G, parte, tirar }) => {
  miudV = parte(/^Vida/); cesto = tirar(/^Cesto/); G.add(cesto); cesto.visible = false;
  const vara = tirar(/^Vara/); varas = [0, 1].map(() => { const m = vara.clone(true); G.add(m); return m; });
  for (const t of 'ABC') tirar(new RegExp('^Videira-' + t));
  plantar(gl, G); V.barrar(CAIXAS_V, CIRC_V); V.taparCamera([...PAREDES_V, ...TETOS_V], G);
  for (const [x0, x1, L] of FILEIRAS) for (const y of L) addOBB(...V.mundo((x0 + x1) / 2, y), (x1 - x0) / 2 + .75, .16, 0, 'vinhas', [-Infinity, V.cota + 1.4]);
  G.add(...Object.values(VINHAS.gente).map(f => f.g)); ligarConversas(scene, VINHAS, VINHAS_TXT);
  Object.assign(VINHAS.partes, { construcao: [parte(/^Alv/), parte(/^Cob/), miudV], vegetacao: videiras, pessoas: Object.values(VINHAS.gente).map(f => f.g) });
  return VINHAS.pronto = true;
};
// Uma malha repetida por parcela e tipo; a esfera de cada parcela deixa a placa pular o que está fora da tela.
function plantar(gl, G) {
  const kits = {}; for (const t of 'ABC') kits[t] = criarKit(gl, gl.scene.children.find(o => o.name.startsWith('Videira-' + t)).name, true);
  for (const [x0, x1, L, tipos] of FILEIRAS) {
    const porTipo = {}, [cx, cz] = V.mundo((x0 + x1) / 2, (L[0] + L[L.length - 1]) / 2), raio = Math.hypot(x1 - x0 + 2, L[L.length - 1] - L[0] + 2) / 2 + 1;
    L.forEach((y, j) => { for (let i = 0, x = x0; x < x1 + .1; x += PASSO, i++) {
      const t = tipos[j], q = Math.sin(i * 12.9 + j * 78.2) * 43758.5, r = q - Math.floor(q), livre = t !== 'C', s = livre ? .92 + r * .22 : 1, [mx, mz] = V.mundo(x + (livre ? (r - .5) * .22 : 0), y + (livre ? (r * 7 % 1 - .5) * .2 : 0));
      (porTipo[t] = porTipo[t] || []).push(matriz(mx, V.cota, mz, t === 'A' ? r * 6.28 : (r > .5 ? Math.PI : 0) + (livre ? (r - .5) * .4 : 0), s, livre ? s : .97 + r * .06, s)); } });
    for (const t in porTipo) for (const im of instanciarKit(kits[t], porTipo[t], G)) {
      const o = im.geometry, n = new THREE.BufferGeometry(); for (const k in o.attributes) n.setAttribute(k, o.attributes[k]); n.setIndex(o.index); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, V.cota + .8, cz), raio); n.boundingBox = o.boundingBox;
      im.geometry = n; im.frustumCulled = true; im.name = 'videiras'; im.parcela = [cx, cz]; videiras.push(im);
    }
  }
}
const montarAzeite = scene => ({ g, G, parte, tirar }) => {
  miudZ = parte(/^Vida/); const pano = tirar(/^Pano/), vara = tirar(/^Vara/); concha = tirar(/^Concha/); rolo = tirar(/^Rolo/); viga = tirar(/^Alavanca/);
  const em = (o, x, y, h) => { const [mx, mz] = Z.mundo(x, y); o.position.set(mx, Z.cota + h, mz); };
  em(rolo, -2.7, -2, .74); em(viga, -.5, .55, 1.57); G.add(rolo, viga, concha); concha.visible = false;
  PANOS.forEach(([x, z, r], i) => { const p = pano.clone(true), s = Math.sin(r), c = Math.cos(r); p.position.set(x, Z.cota, z); p.rotation.y = r; G.add(p); panos.push(p); for (const [px, py, R] of [[2.55, -.5, .3], [2.35, .35, .28]]) addCirc(x + px * c - py * s, z - px * s - py * c, R, 'azeite', [-Infinity, Z.cota + .6]); });
  AZEITE.vara = vara; G.add(vara);
  Z.barrar(CAIXAS_Z, CIRC_Z); Z.taparCamera([...PAREDES_Z, ...TETOS_Z], G); G.add(...Object.values(AZEITE.gente).map(f => f.g)); ligarConversas(scene, AZEITE, AZEITE_TXT);
  Object.assign(AZEITE.partes, { construcao: [parte(/^Alv/), parte(/^Cob/), miudZ], vegetacao: panos, pessoas: Object.values(AZEITE.gente).map(f => f.g) });
  return AZEITE.pronto = true;
};

/* ---------- conversas ---------- */
function ligarConversas(scene, K, TXT) {
  for (const id in TXT) {
    const f = K.gente[id], c = { id: 'v_' + id, tipo: 'conversa', dados: TXT[id], f, x: 0, z: 0, ponto: [0, 0] }; f.gesture = 2; K.conversas.push(c);
    const s = criarSelo(scene, 0, 0, 2.3, 'conversa', () => ouvida(c.id)); c.selo = TODOS.find(e => e.s === s);
  }
}
const virar = f => { f.antes = f.g.rotation.y; f.g.rotation.y = Math.atan2(P.x - f.x, P.z - f.z); falando = f; };
registrarFonte(() => [VINHAS, AZEITE].flatMap(K => K.pronto && K.grupo.visible ? K.conversas.filter(c => c.f.g.visible).map(c => ({ id: 'conversa:' + c.id, x: c.x, z: c.z, r: 2.3, texto: (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who, f: () => { virar(c.f); conversar(c); } })) : []), { prio: 1, vista: true });
const BORDA = V.mundo(0, .72)[1];   // com quem está dentro do tanque, fala-se da borda da frente
function acompanhar(K) {
  for (const c of K.conversas) {
    c.x = c.ponto[0] = c.f.x; c.z = c.ponto[1] = c.f.noTanque ? BORDA : c.f.z; const e = c.selo; if (!e) continue;
    const some = !c.f.g.visible; e.x = some ? 1e6 : c.f.x; e.z = c.f.z; e.s.position.set(c.f.x, c.f.g.position.y + 2.3, c.f.z); if (some) e.s.visible = false;
  }
}

/* ---------- rotina ---------- */
function mudarFase(K, nome, fase, d) {
  const tarde = fase === 'entardecer' || fase === 'noite', L = POSTO[tarde ? nome + '_tarde' : nome];
  if (K.fase && d < LONGE_GENTE && (falando || Object.values(L).some(([x, y]) => { const [mx, mz] = K.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1; }))) return;   // ninguém aparece em cima de Nikos
  K.fase = fase; removerColisores(nome + ':gente');
  for (const n in L) { const f = K.gente[n], [x, y, ox, oy, h] = L[n]; K.O.por(f, x, y, ox, oy); f.noTanque = !!h; if (h) f.g.position.y = K.O.cota + h; f.base = [f.x, f.z, f.g.rotation.y]; if (fase !== 'noite') addCirc(f.x, f.z, .24, nome + ':gente', [-Infinity, K.O.cota + 1.95]); }
  if (K === VINHAS && !tarde) K.O.reiniciar(K.gente.filine);
  if (K === AZEITE) { const f = K.gente.colhedor, [x, z, r] = PANOS[0]; f.x = x + Math.cos(r + 2.3) * 1.5; f.z = z - Math.sin(r + 2.3) * 1.5; f.g.position.set(f.x, Z.cota + .03, f.z); f.g.rotation.y = Math.atan2(x - f.x, z - f.z); if (fase !== 'noite') addCirc(f.x, f.z, .24, 'azeite:gente', [-Infinity, Z.cota + 1.95]); }
}
const naMao = (o, f, i, inclina) => { const m = mao(f, i, a3); o.visible = !!m; if (m) { o.position.copy(m); o.rotation.set(inclina, f.g.rotation.y, 0, 'YXZ'); } };

// Debaixo dos telhados abertos a câmera chega mais perto e mais baixa, aos poucos, para não dar salto na entrada (como no Bouleutério).
const CAM_TELHEIRO = { dist: 3.6, pitch: .2, aproximacao: 0 }, APROXIMA = 3.6;
function aproximarCamera() {
  let a = 0;
  for (const [K, L] of [[VINHAS, TETOS_V], [AZEITE, TETOS_Z]]) if (K.pronto) for (const [x0, x1, y0, y1] of L) {
    const x = P.x - K.O.cx, y = K.O.cz - P.z; a = Math.max(a, 1 - Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)) / APROXIMA);
  }
  CAM_TELHEIRO.aproximacao = Math.max(0, a); if (a > 0) { P.interior = true; P.interiorCam = CAM_TELHEIRO; }
}

export function atualizarVinhas(dt, t = performance.now() / 1000) {
  aproximarCamera();
  if (falando && !P.locked) { falando.g.rotation.y = falando.antes; falando = null; }
  const fase = faseDoDia();
  if (VINHAS.pronto) {
    const d = Math.hypot(P.x - V.cx, P.z - V.cz), g = VINHAS.gente, perto = VINHAS.grupo.visible = d < LONGE; if (perto) {
      miudV.visible = d < LONGE_MIUDEZA; for (const m of videiras) m.visible = Math.hypot(P.x - m.parcela[0], P.z - m.parcela[1]) < LONGE_VINHA;
      if (fase !== VINHAS.fase) mudarFase(VINHAS, 'vinhas', fase, d);
      const tarde = VINHAS.fase === 'entardecer', gente = d < LONGE_GENTE && VINHAS.fase !== 'noite'; for (const n in g) g[n].g.visible = gente; cesto.visible = false; for (const m of varas) m.visible = false;
      if (gente) {
        g.dicon.anim(dt, 0); if (falando !== g.dicon) braco(g.dicon, 1, -.95 + Math.max(0, Math.sin(t * .8)) * .4);   // aponta o trabalho
        [g.manes, g.xantias].forEach((f, i) => {
          const pisa = !tarde && falando !== f; f.anim(dt, pisa ? .85 : 0);
          if (pisa) { f.g.position.y = V.cota + NO_TANQUE + Math.abs(Math.sin(t * 3.1 + i)) * .035; f.g.rotation.y = f.base[2] + Math.sin(t * .35 + i * 2) * .5; braco(f, 1, -.75); naMao(varas[i], f, 1, .12); varas[i].position.y = V.cota + NO_TANQUE + .05; }
        });
        let v = 0; const f = g.filine;
        if (!tarde && falando !== f) v = V.andar(f, dt);
        f.anim(dt, v);
        if (falando !== f) {
          const colhe = !tarde && f.i === 0 && !v && f.ida;
          if (colhe) { const alvo = 0, q = Math.sin(t * 1.7); f.g.rotation.y += Math.atan2(Math.sin(Math.PI - f.g.rotation.y + alvo), Math.cos(Math.PI - f.g.rotation.y + alvo)) * Math.min(1, dt * 4); braco(f, 0, -1.25 + q * .15); braco(f, 1, -1.2 - q * .2); }
          else if (!tarde && (f.ida || (f.i === f.rota.length - 1 && f.para > 3))) { braco(f, 0, -1.05); braco(f, 1, -1.05); const r = f.g.rotation.y; cesto.visible = true; cesto.position.set(f.x + Math.sin(r) * .42, f.g.position.y + .86, f.z + Math.cos(r) * .42); cesto.rotation.y = r; }
        }
        for (const n in g) permitirCorte(g[n]);
      }
      acompanhar(VINHAS);
    } else { for (const n in g) g[n].g.visible = false; acompanhar(VINHAS); }
  }
  if (AZEITE.pronto) {
    const d = Math.hypot(P.x - Z.cx, P.z - Z.cz), g = AZEITE.gente, perto = AZEITE.grupo.visible = d < LONGE; if (perto) {
      miudZ.visible = d < LONGE_MIUDEZA; for (const p of panos) p.visible = d < LONGE_MIUDEZA;
      if (fase !== AZEITE.fase) mudarFase(AZEITE, 'azeite', fase, d);
      const tarde = AZEITE.fase === 'entardecer', gente = d < LONGE_GENTE && AZEITE.fase !== 'noite'; for (const n in g) g[n].g.visible = gente; concha.visible = AZEITE.vara.visible = false;
      if (gente) {
        const trabalha = !tarde && AZEITE.fase !== 'noite', empurra = trabalha && falando !== g.gelon && falando !== g.socio; if (empurra) rolar += dt;
        const e = Math.sin(rolar * 1.15) * .34, [, rz] = Z.mundo(0, -2 + e); rolo.position.z = rz; rolo.rotation.x = -e / .33; viga.rotation.z = Math.sin(t * .5) * .012;   // vai e vem; a pedra gira o que anda
        for (const n of ['gelon', 'socio']) {
          const f = g[n]; if (trabalha) { f.z = rz; f.g.position.z = rz; }
          f.anim(dt, empurra ? Math.abs(Math.cos(rolar * 1.15)) * .5 : 0); if (trabalha && falando !== f) { braco(f, 0, -.8); braco(f, 1, -.8); }
        }
        g.timon.anim(dt, 0); if (falando !== g.timon) braco(g.timon, 1, -.7 + Math.max(0, Math.sin(t * .7)) * .3);
        const s = Math.sin(t * .9); g.trata.anim(dt, 0); if (falando !== g.trata) { braco(g.trata, 1, -.8 - s * .22); braco(g.trata, 0, -.35); naMao(concha, g.trata, 1, -.35 - s * .2); }
        const f = g.colhedor; f.anim(dt, 0); if (trabalha) { const b = Math.max(0, Math.sin(t * 2.2)); braco(f, 1, -2.1 - b * .35); braco(f, 0, -1.9 - b * .35); naMao(AZEITE.vara, f, 1, .45 + b * .25); }
        for (const n in g) permitirCorte(g[n]);
      }
      acompanhar(AZEITE);
    } else { for (const n in g) g[n].g.visible = false; acompanhar(AZEITE); }
  }
}
