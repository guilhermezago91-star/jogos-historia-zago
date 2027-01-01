// Porto de comércio do Pireu (D-177): colunata do trigo, colunata do mercado, praça de lajes com bancas, templo, segundo cais, mais navios
// e um molhe com muralha e torre. Soma-se ao porto que já existia (pireu.js e pireu-vida.js), sem mover cais, casas, abrigos nem conversas.
// Medidas do porto: u acompanha a praia, v cresce para o interior. As peças vêm do Blender (modelos/pireu-comercio/). ?comercio=nao volta ao porto anterior.
import { variar, usar } from '../personagens/variantes.js';
import { COMERCIO } from '../config.js';
import { P } from '../estado.js';
import { addCirc, addOBB, addPisoOBB, groundY, registrarCorpoMovel, removerColisores } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { criarConversas } from './gente-do-lugar.js';
import { COMERCIO_TXT } from '../missao/pireu-comercio-textos.js';

const G0 = -Math.PI / 4, O = criarOficina('pireu', -252, 204, G0, 0, 0), em = (u, v, giro = 0, l = 4, f = 3) => criarOficina('pireu', ...O.mundo(u, v), G0 + giro, l, f);
const L = { trigo: em(34, 11), mercado: em(-31.5, 20, Math.PI / 2), templo: em(33.5, 23, -Math.PI / 2), praca: em(-5, 17), peixe: em(-4.4, 22.4), frutas: em(-9.8, 22.4), graos: em(-1.4, 11.6, Math.PI), cambista: em(.7, 17.4, -Math.PI / 2) };
const CAIS = 21.5, MOLHE = [[-225.5, 242.4], [-253, 246.6]];
export const INICIO_PORTO = [...O.mundo(-14.5, 19.5), -.35];
export const PORTO = { mundo: O.mundo, ativo: COMERCIO, pronto: false, falhou: false, grupo: null, fase: null, gente: {}, conversas: [], navios: [], lugares: L };
const conversas = criarConversas(PORTO, 'p_', COMERCIO_TXT);
const LONGE = 190, LONGE_GENTE = 56, a = new THREE.Vector3(); let sacos = [], miudezas = [];
export const lugarComercio = (u, v) => !COMERCIO ? '' : Math.abs(u - 34) < 9.6 && Math.abs(v - 11) < 4 ? 'Colunata do trigo' : Math.abs(u + 31.5) < 3.4 && Math.abs(v - 20) < 8 ? 'Colunata do mercado'
  : Math.abs(u - 33.5) < 7 && Math.abs(v - 23) < 5 ? 'Templo de Ártemis' : Math.abs(u + 5) < 8 && Math.abs(v - 17) < 7.6 ? 'Praça do mercado' : Math.abs(u - CAIS) < 3.5 && v < 3 && v > -20 ? 'Cais do trigo' : '';
export const loteComercio = (u, v) => COMERCIO && ((Math.abs(u - 34) < 10.5 && Math.abs(v - 11) < 5) || (Math.abs(u + 31.5) < 4.2 && Math.abs(v - 20) < 9) || (Math.abs(u - 32.5) < 9 && Math.abs(v - 23) < 5.4) || (Math.abs(u + 5) < 8.6 && Math.abs(v - 17) < 8.2));
export const LOTES_COMERCIO = [[34, 11, 18, 6.6, '#9b472b'], [-31.5, 20, 5.6, 15, '#9b472b'], [33.5, 23, 11.4, 7.4, '#823d2d'], [-5, 17, 16, 15, '#dfc090'], [CAIS, -10, 5, 20, '#ffdf97'], [27.4, -12.5, 6, 22, '#563824'], [-37, -13.5, 5, 17, '#563824']];

// colunas do Blender: n colunas de -X+.34 a X-.34, na linha da frente
function colunata(K, W, D, n) {
  const X = W / 2, Y = D / 2; for (let i = 0; i < n; i++) K.barrar([], [[-X + .34 + (W - .68) * i / (n - 1), -Y + .36, .34]]);
  K.barrar([[-X, X, Y - .4, Y, 5], [-X, -X + .4, -Y + 1.6, Y, 5], [X - .4, X, -Y + 1.6, Y, 5]], []); addPisoOBB(K.cx, K.cz, X + .1, Y + .1, -K.giro, K.cota + .16);
}

export function montarComercio(pai, zea, bairro) {
  if (!COMERCIO) return Promise.resolve(false);
  const g = PORTO.gente;
  g.graneleiro = O.pessoa({ tunic: 0xe4d6b2, himation: 0x6b7f4a, skin: 0xa87650, hair: 0x6a5a48, beard: true }, 1, 'vendedor de trigo');
  g.cambista = O.pessoa({ tunic: 0xd9c9a4, himation: 0x7d4a5c, skin: 0xb08058, hair: 0x2a1c12, beard: true }, 1, 'cambista');
  g.peixeiro = O.pessoa({ short: true, tunic: 0x8fa3a0, skin: 0x9c6b47, hair: 0x2a1c12 }, 1, 'peixeiro');
  g.fruteira = O.pessoa({ dress: true, tunic: 0xc78a4e, skin: 0xb98a63, hair: 0x3a2418, veil: 0xe8dcc0 }, .95, 'vendedora de frutas');
  g.freguesa = O.pessoa({ dress: true, tunic: 0x9fb0a2, skin: 0xc09a78, hair: 0x4a2c18 }, .95, 'freguesa');
  g.estivador = O.pessoa({ short: true, tunic: 0xb59a6c, skin: 0x9c6b47, hair: 0x1f1712 }, 1, 'carregador do trigo');
  g.estivador2 = O.pessoa({ short: true, tunic: 0x9a7a5a, skin: 0x7d5236, hair: 0x18120e }, .98, 'carregador do trigo');
  g.estivador.rota = [[21, -15], [21, 2.6], [29.05, 5], [29.05, 8.9]]; g.estivador2.rota = [[22.4, -9], [22.4, 1.6], [38.95, 5], [38.95, 8.9]];
  variar(g.estivador2, 'marinheiro'); usar(g.estivador2, 'rede', 'pelvis', [-.24, -.05, 0], [0, 1.57, 0]);
  for (const n of ['estivador', 'estivador2']) { g[n].vel = 1.05; g[n].espera = 3.4; g[n].bodyItems[0].scale.set(1.12, 1, 1.32); }
  for (const n in L) L[n].medirChao();
  const G = PORTO.grupo = new THREE.Group(); G.name = 'Porto de comércio'; pai.add(G); G.add(...Object.values(g).map(f => f.g));
  return carregarGLBLocal('modelos/pireu-comercio/pireu-comercio.glb').then(gl => {
    corrigirMateriais(gl.scene); const acha = n => gl.scene.children.find(o => o.name === n) || gl.scene.children.find(o => o.name.startsWith(n));
    const por = (n, K, y = 0, sombra = true) => { const o = acha(n).clone(true); o.position.set(K.cx, K.cota + y, K.cz); o.rotation.y = K.giro; o.traverse(m => { if (m.isMesh) { m.castShadow = sombra; m.receiveShadow = true; } }); G.add(o); return o; };
    por('StoaTrigo', L.trigo); por('StoaMercado', L.mercado); por('Templo', L.templo); por('Praca', L.praca, 0, false); por('BancaPeixe', L.peixe); por('BancaCereais', L.frutas); por('BancaCereais', L.graos); por('MesaCambista', L.cambista);
    const marco = em(-12.4, 10), carga = em(CAIS + 1.2, -17.2); marco.medirChao(); por('Marco', marco); marco.barrar([], [[0, 0, .34, 1.1]]);
    { const o = por('CargaCais', carga); o.position.y = .13; addCirc(carga.cx, carga.cz, .75, 'pireu:carga'); addCirc(...carga.mundo(-.4, 0), .7, 'pireu:carga'); }
    /* barreiras */
    colunata(L.trigo, 18, 6.6, 8); colunata(L.mercado, 15, 5.6, 7);
    L.trigo.barrar([[-2.3, -.1, .65, 1.55, 1.2], ...[-6.9, -4.3, 4.6, 7].map(x => [x - 1, x + 1, 2, 2.9, 1]), [1, 2.2, 2.05, 2.9, 1]], [[-2.6, 1.35, .38, .8], [2.7, 1.05, .38, .8], [3.45, 1.05, .38, .8], [-8.15, 1.1, .35], [-8.1, .2, .35], [8.15, 1, .35]]);
    L.mercado.barrar([-4.8, 0, 4.8].map(x => [x - 1.35, x + 1.35, .5, 1.4, 1.1]), [-6.6, -3, -2.2, 2.4, 3, 6.5].map(x => [x, 2, .34, 1.1]));
    L.templo.barrar([[-3.5, 3.5, -3.05, 5.6, 6]], [-3.28, -1.12, 1.12, 3.28].map(x => [x, -5.25, .42]));
    [[4.42, 6.42, .2], [4.06, 6.06, .4], [3.7, 5.7, .6]].forEach(([x, y, h]) => addPisoOBB(L.templo.cx, L.templo.cz, x, y, -L.templo.giro, L.templo.cota + h, h > .3 ? h - .25 : undefined));
    for (const n of ['peixe', 'frutas', 'graos']) L[n].barrar([[-1.4, 1.4, -.76, .26, 1.1]], [[-1.45, -.85, .1], [1.45, -.85, .1], [-1.45, .85, .1], [1.45, .85, .1], n === 'peixe' ? [1.95, .1, .32, .6] : [-1.88, .2, .5, .7]]);
    L.cambista.barrar([[-.75, .75, -.36, .36, 1], [-.45, .45, .65, 1.05, .5], [-1.6, -.7, .2, .8, .6]], []);
    /* segundo cais, com o mesmo passadiço de madeira do primeiro */
    const doPorto = (gl2, n, u, v, y, giro = 0, tam = 1, esc = 1) => { const m = gl2.scene.getObjectByName(n).clone(), [x, z] = O.mundo(u, v); m.position.set(x, y, z); m.rotation.y = G0 + giro; m.scale.multiplyScalar(esc); m.scale.z *= tam; corrigirMateriais(m); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
    doPorto(zea, 'Cais_Passarela', CAIS, -6, -1.4); doPorto(zea, 'Cais_Passarela', CAIS, -16, -1.4, 0, 2 / 3);
    addPisoOBB(...O.mundo(CAIS, -10), 2.5, 10, -G0, .12); O.barrar([[CAIS - 2.58, CAIS - 2.42, -20, -.2, 9], [CAIS + 2.42, CAIS + 2.58, -20, -.2, 9], [CAIS - 2.5, CAIS + 2.5, -20.1, -19.9, 9]], []);
    for (const s of [-1, 1]) for (const v of [-1, -5, -9, -12 - 2 / 3, -15 - 1 / 3, -18]) addCirc(...O.mundo(CAIS + s * 2.27, v), .23, 'pireu');
    /* navios: um descarrega trigo no cais novo, outro chega de vela aberta, e mais uma trirreme repousa no segundo abrigo */
    const chega = doPorto(bairro, 'Mercante', -37, -13.5, -1.12, .12, 1, .78), vela = acha('Vela').clone(true); vela.position.set(0, 9.95, 0); vela.traverse(m => { if (m.isMesh) m.castShadow = true; }); chega.add(vela);
    for (const [x, z, R] of [[-234.3, 224.3, 1.1]]) addCirc(x, z, R, 'pireu:proa');   // a proa avança sobre a areia (D-184)
    PORTO.navios = [doPorto(bairro, 'Mercante', CAIS + 5.9, -12.5, -1.33, Math.PI), chega]; PORTO.vela = vela;
    const guardada = doPorto(bairro, 'Trirreme_Guardada', -43, 23, 1.55, Math.PI); guardada.rotation.order = 'YXZ'; guardada.rotation.x = -Math.atan(1 / 14);
    sacos = [0, 1].map(() => { const s = acha('Fardo').clone(true); s.visible = false; G.add(s); return s; });
    miudezas = G.children.filter(o => /^(Marco|Mesa|CargaCais)/.test(o.name));
    G.updateMatrixWorld(true); muralha(G, gl);
    L.trigo.taparCamera([[-9, 9, 2.9, 3.3, 4], [-9, -8.6, -1.7, 3.3, 4], [8.6, 9, -1.7, 3.3, 4], [-9.2, 9.2, -3.5, 3.5, 5.4, 3.3]], G); L.mercado.taparCamera([[-7.5, 7.5, 2.4, 2.8, 4], [-7.5, -7.1, -1.2, 2.8, 4], [7.1, 7.5, -1.2, 2.8, 4], [-7.7, 7.7, -3, 3, 5, 3.1]], G);
    L.templo.taparCamera([[-3.5, 3.5, -2.9, 5.6, 6], [-3.9, 3.9, -5.9, 5.9, 6.4, 4.4]], G); for (const n of ['peixe', 'frutas', 'graos']) L[n].taparCamera([[-1.5, 1.5, -1, .9, 2.6, 2.05]], G);
    conversas.ligar(pai.parent || pai, g); return PORTO.pronto = true;
  }).catch(e => { console.warn('Porto de comércio não carregado; fica o porto anterior:', e && e.message); PORTO.falhou = true; return false; });
}
// Molhe de pedra que continua a Muralha Longa do sul mar adentro, com a mesma muralha por cima e uma torre na ponta, fechando a entrada do porto.
function muralha(G, gl) {
  const [A, B] = MOLHE, D = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / D, uz = (B[1] - A[1]) / D, n = 5, e = D / n / 6, ry = Math.atan2(-uz, -ux) + Math.PI, giro = -Math.atan2(uz, ux), base = -.1;
  const pt = t => [A[0] + ux * t, A[1] + uz * t], nome = gl.scene.children.find(o => /^Molhe/.test(o.name)).name;
  const pedras = []; for (let i = 0; i < n; i++) { const [x, z] = pt((i + .5) * D / n); pedras.push(matriz(x, base, z, giro + (i % 2 ? Math.PI : 0), e, 1, 1)); }
  { const [x, z] = pt(D + .6); pedras.push(matriz(x, base - .05, z, giro + Math.PI / 2, 1.05, 1, 1)); }
  instanciarKit(criarKit(gl, nome, true), pedras, G);
  return carregarGLBLocal('modelos/muralhas-longas/muralhas-longas.glb').then(ml => {
    const lote = [[], []], fora = Math.atan2(-uz, ux), y = base + .3; for (let i = 0; i < n; i++) { const [x, z] = pt((i + .5) * D / n); lote[i % 2].push(matriz(x, y, z, fora, e, 1, 1)); }
    ['Muro-A', 'Muro-C'].forEach((m, i) => instanciarKit(criarKit(ml, m, true), lote[i], G)); const [x, z] = pt(D + .4); instanciarKit(criarKit(ml, 'Torre', true), [matriz(x, y, z, fora, 1, 1, 1)], G);
    PORTO.muralha = true;
  }).catch(e2 => console.warn('Muralha do molhe indisponível:', e2 && e2.message));
}

const POSTO = { graneleiro: [32.7, 13.05, 32.7, 8], cambista: [1.55, 17.4, -3, 17.4], peixeiro: [-4.3, 23, -4.3, 18], fruteira: [-9.8, 23, -9.8, 18], freguesa: [-4.9, 20.7, -4.4, 22.4] };
function mudarFase(fase, d) {
  const g = PORTO.gente; if (PORTO.fase && d < 90 && (conversas.falando || Object.values(POSTO).some(([u, v]) => { const [x, z] = O.mundo(u, v); return Math.hypot(P.x - x, P.z - z) < 1; }))) return;
  PORTO.fase = fase; removerColisores('pireu:mercado'); if (fase === 'noite') return;
  for (const n in POSTO) { O.por(g[n], ...POSTO[n]); addCirc(g[n].x, g[n].z, .24, 'pireu:mercado'); }
  for (const n of ['estivador', 'estivador2']) { O.reiniciar(g[n]); if (!g[n].corpo) { g[n].corpo = true; registrarCorpoMovel(g[n], .24); } } g.estivador2.para = 11;
}
export function atualizarComercio(dt, t = performance.now() / 1000) {
  if (!PORTO.pronto) return;
  const g = PORTO.gente, d = Math.hypot(P.x - O.cx, P.z - O.cz), perto = d < LONGE; PORTO.grupo.visible = perto; for (const s of sacos) s.visible = false;
  if (!perto) { for (const n in g) g[n].g.visible = false; conversas.acompanhar(); return; }
  PORTO.navios.forEach((m, i) => { m.position.y = (i ? -1.12 : -1.33) + .045 * Math.sin(.81 * t + i * 2 + 1); m.rotation.z = .008 * Math.sin(.6 * t + i); }); if (PORTO.vela) PORTO.vela.scale.y = 1 + .02 * Math.sin(t * 1.3);
  for (const o of miudezas) o.visible = Math.hypot(P.x - o.position.x, P.z - o.position.z) < 70;
  const fase = faseDoDia(); if (fase !== PORTO.fase) mudarFase(fase, d);
  for (const n in g) {
    const f = g[n], fala = conversas.falando === f; if (f.ocupado) continue; f.g.visible = PORTO.fase !== 'noite' && Math.hypot(P.x - f.x, P.z - f.z) < LONGE_GENTE; if (!f.g.visible) continue;
    const v = f.rota && !fala ? O.andar(f, dt) : 0; f.g.position.y = groundY(f.x, f.z) + .01; f.anim(dt, v); permitirCorte(f); if (fala) continue; const s = Math.sin(t * 1.5 + f.x);
    if (f.rota) { const i = n === 'estivador' ? 0 : 1, cheio = f.ida || (f.i === 0 && !v), r = f.g.rotation.y; if (!cheio) continue; braco(f, 1, -2.5); const S = sacos[i]; S.visible = true; S.position.set(f.x - Math.cos(r) * .2, f.g.position.y + 1.42, f.z + Math.sin(r) * .2); S.rotation.set(0, r + Math.PI / 2, 0); }   // saco no ombro, só na ida
    else if (n === 'graneleiro') { braco(f, 0, -.8 + s * .15); braco(f, 1, -.95 - s * .15); }          // enche a medida
    else if (n === 'cambista') { braco(f, 0, -.9); braco(f, 1, -.9 + s * .12); }                       // conta moedas
    else if (n === 'freguesa') braco(f, 1, -.8 + s * .1); else { braco(f, 0, -.55 - s * .12); braco(f, 1, -.7 + s * .14); }
  }
  conversas.acompanhar();
}
