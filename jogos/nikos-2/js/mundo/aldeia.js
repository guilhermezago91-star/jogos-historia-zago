// Aldeia ao norte (D-174): cinco casas de três modelos, uma com torre, em volta do fim da estrada do norte, com poço comum e um pequeno santuário.
// As peças vêm do Blender (modelos/aldeia/). Aqui só há o encaixe, as barreiras, as oliveiras, a rotina dos moradores e quatro conversas curtas,
// sem missão. A aldeia não tem nome, porque nenhum demo real está representado aqui. ?aldeia=nao deixa o campo como era.
import { ALDEIA_NOVA } from '../config.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addCirc, addOBB, removerColisores } from './colisao.js';
import { carregarGLBLocal, colocarPeca, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { criarConversas } from './gente-do-lugar.js';
import { ALDEIA_TXT } from '../missao/aldeia-e-campo-textos.js';

const O = criarOficina('aldeia', -90, -215, 0, .1, .1);   // centro da aldeia: as posições das pessoas são contadas daqui (x para leste, y para norte)
export const INICIO_ALDEIA = [-66, -209.5, -Math.PI / 2 - .3];
export const ALDEIA = { ativo: ALDEIA_NOVA, pronto: false, falhou: false, grupo: null, fase: null, gente: {}, conversas: [], casas: [], mundo: O.mundo };
const conversas = criarConversas(ALDEIA, 'a_', ALDEIA_TXT);

/* ---------- medidas (as mesmas do Blender: x para a direita de quem olha da frente, y para o fundo) ---------- */
const MODELO = {
  A: { paredes: [[-4.5, 4, 0, 5.6, 3.7], [-7.2, -4.5, .7, 3.7, 2.4], [4, 8.4, 1.4, 3.9, 2.4], [8.12, 8.4, .5, 1.4, 2.4]],
    teto: [[4, 8.4, -.9, 1.4, 2.9, 2.2]],
    caixas: [[4.5, 6.2, -3.15, -2.4, .85], [6.45, 7.05, -3.1, -2.7, .5], [-3.4, -1.8, -.75, -.35, .5]],
    circulos: [[1.55, -.45, .33], [2.35, -.42, .25], [4.2, -.75, .16, 2.4], [6.15, -.75, .14, 2.4], [8.2, -.75, .16, 2.4], [7.55, .85, .3]],
    muro: [[[-7.35, .75], [-8, -3.1], [-6.7, -6.9], [-2.35, -8.2]], [[-.45, -8.35], [4.4, -7.9], [8.7, -5.5], [9.3, -1.9]]], lote: [-8.6, 10, -8.9, 6.2] },
  B: { paredes: [[-3.6, 4.6, 0, 5, 3.6], [-7.7, -3.7, .3, 4.3, 7]], teto: [],
    caixas: [[-4.65, -3.35, -.75, 0, .5], [-3.3, -1.9, -3.15, -2.6, .5], [1.0, 3.2, -1.15, -.3, .7]],
    circulos: [[-7.1, -.35, .36], [-6.55, -.2, .28], [3.7, -.55, .26], [4.2, -.35, .26], [3.9, -1.05, .26], [-1.95, -.6, .27]],
    muro: [[[-7.9, .2], [-8.6, -3.4], [-6.2, -6.3], [-1.6, -6.9]], [[.6, -6.8], [5.2, -5.9], [7.2, -2.6], [4.9, .3]]], lote: [-9, 7.6, -7.3, 5.4] },
  C: { paredes: [[-3.1, 3.1, 0, 4.3, 3.1]], teto: [[-3.1, 3.1, -2.45, 0, 2.5, 2.05]],
    caixas: [[-2.35, -1.05, -1.7, -1, .8], [-2.3, -1.1, -2.2, -1.85, .5]],
    circulos: [[-2.7, -2.3, .12, 2.3], [.75, -2.3, .12, 2.3], [2.7, -2.3, .12, 2.3], [2.45, -.4, .33], [1.85, -.35, .26], [-2.65, -.42, .25], [4.75, 1.6, 1.3, 2.4]],
    muro: [[[-3.3, 3.7], [-6.4, 2.6], [-6.7, -2.2], [-4.4, -5], [-1.1, -5.5]], [[.9, -5.5], [4.6, -4.6], [6.5, -1.2]]], lote: [-7.1, 6.9, -5.9, 4.8] }
};
const CASAS = [['B', -113, -236, 0], ['A', -70, -226, 0], ['C', -118, -208, Math.PI / 2], ['A', -97, -196, Math.PI], ['C', -57, -193, Math.PI]].map(([m, x, z, r], i) => ({ m, O: criarOficina('aldeia', x, z, r, 5, 3), i }));
const POCO = [-84.5, -207.4], SANTUARIO = criarOficina('aldeia', -142, -228, 0, 3, 2.4);
const OLIVEIRAS = [[-82, -236, 4], [-91, -232, 3.6], [-99, -236.5, 4.1], [-126, -233, 3.8], [-130, -214, 4.2], [-126.5, -200, 3.7], [-109, -198, 3.9], [-82, -196.5, 4], [-72.5, -190, 3.6], [-47, -189.5, 3.9], [-46, -201, 3.5], [-55, -221, 4.1], [-51, -230, 3.8], [-136, -235.5, 3.6], [-149, -232, 3.9], [-150, -221, 3.7], [-121, -218, 3.3]];

// sem tufo de capim dentro dos lotes nem no santuário
const noLote = ({ m, O: K }, x, z) => { const c = Math.cos(K.giro), s = Math.sin(K.giro), dx = x - K.cx, dz = z - K.cz, a = dx * c - dz * s, b = -dx * s - dz * c, L = MODELO[m].lote; return a > L[0] && a < L[1] && b > L[2] && b < L[3]; };
export const naAldeia = (x, z) => ALDEIA_NOVA && x < -40 && x > -155 && z < -182 && (CASAS.some(c => noLote(c, x, z)) || Math.hypot(x - SANTUARIO.cx, z - SANTUARIO.cz) < 4.4 || Math.hypot(x - POCO[0], z - POCO[1]) < 2.8);

const LONGE = 175, LONGE_MIUDEZA = 62, LONGE_GENTE = 62;
const POSTO = {   // [x, y, para onde olha], a partir do centro da aldeia
  melita: [25.35, 8.45, 25.35, 9.6], critao: [-1.5, 3.2, 3, 1.2], nicandro: [-52.9, 9.6, -52, 12.9], lavrador: [-21.6, 18.4, -20.6, 20.2], fiandeira: [31.3, -19.6, 33, -15]
};
let miudezas = [], hidria;
const a = new THREE.Vector3();

function barrarMuro(K, L, alto = 1.15, meia = .25) {
  for (let i = 1; i < L.length; i++) {
    const p = K.mundo(...L[i - 1]), q = K.mundo(...L[i]), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    addOBB((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / 2 + .12, meia, Math.atan2(q[1] - p[1], q[0] - p[0]), 'aldeia', [-Infinity, K.cota + alto]);
  }
}

export function construirAldeia(scene) {
  if (!ALDEIA_NOVA) return Promise.resolve(false);
  // figuras criadas já aqui, para animarPessoas() encontrá-las
  const g = ALDEIA.gente;
  g.melita = O.pessoa({ dress: true, tunic: 0xd9c8a2, skin: 0xb0805a, hair: 0x2a1c14 }, .96, 'Melita');
  g.crisila = O.pessoa({ dress: true, tunic: 0xb98a5c, skin: 0xc09a78, hair: 0x4a2c18 }, .9, 'Crisila');
  g.critao = O.pessoa({ short: true, tunic: 0xcdb78c, skin: 0xa06c48, hair: 0x2a1c12, beard: true }, 1, 'Critão');
  g.nicandro = O.pessoa({ tunic: 0xe0d6bc, himation: 0x8a7a5e, skin: 0xa87650, hair: 0xb8b0a4, beard: true }, .96, 'Nicandro');
  g.lavrador = O.pessoa({ short: true, tunic: 0xa88a62, skin: 0x9c6b47, hair: 0x1f1712 }, 1, 'lavrador da torre');
  g.fiandeira = O.pessoa({ dress: true, tunic: 0xa6b0a0, skin: 0xb98a63, hair: 0x5a4a3c, veil: 0xc9b48c }, .95, 'fiandeira');
  for (const n of ['critao', 'nicandro', 'lavrador']) g[n].bodyItems[0].scale.set(1.12, 1, 1.32);   // túnica folgada: a perna não atravessa o pano
  g.crisila.rota = [[5.5, -5.3], [4.2, -2.3], [9.5, 3.2], [15.5, 1.7], [18.6, 1.1], [18.6, 6.6]]; g.crisila.vel = .95; g.crisila.espera = 9;   // do poço ao quintal de Melita
  g.critao.rota = [[-1.5, 3.2], [-13, 7.2], [-24, 9.0], [-38, 9.4]]; g.critao.vel = .9; g.critao.espera = 16;   // pela estrada
  for (const K of [O, SANTUARIO, ...CASAS.map(c => c.O)]) K.medirChao();
  return carregarGLBLocal('modelos/aldeia/aldeia.glb').then(gl => {
    corrigirMateriais(gl.scene);
    const parte = n => gl.scene.children.find(o => o.name.startsWith(n)), G = ALDEIA.grupo = new THREE.Group(); G.name = 'aldeia ao norte'; scene.add(G);
    const por = (n, K, miuda) => { const o = parte(n).clone(true); o.position.set(K.cx, K.cota, K.cz); o.rotation.y = K.giro; o.traverse(m => { if (m.isMesh) { m.castShadow = !/^Chao/.test(n); m.receiveShadow = true; } }); G.add(o); if (miuda) { o.perto = K; miudezas.push(o); } return o; };
    for (const c of CASAS) {
      const M = MODELO[c.m]; ALDEIA.casas.push(por('Casa' + c.m, c.O)); por('Vida' + c.m, c.O, true); por('Chao' + c.m, c.O, true);
      c.O.barrar([...M.paredes, ...M.caixas], M.circulos.map(q => q.length > 3 ? q : [...q, 1.15])); M.muro.forEach(L => barrarMuro(c.O, L));
    }
    por('Santuario', SANTUARIO); por('ChaoS', SANTUARIO, true); const W = { cx: POCO[0], cz: POCO[1], cota: O.cota, giro: -.35 }; por('Poco', W);
    G.updateMatrixWorld(true); for (const c of CASAS) c.O.taparCamera([...MODELO[c.m].paredes, ...MODELO[c.m].teto], G);
    for (const L of [[[-1, -2.45], [-3.2, -2.3], [-3.3, 2.3], [3.3, 2.2], [3.2, -2.3], [1, -2.45]]]) barrarMuro(SANTUARIO, L, .85, .23);
    SANTUARIO.barrar([[-.85, .85, -.75, .45, 1.1], [-.6, .6, 1.1, 2, 2.2], [1.4, 2.6, .9, 1.55, .5]], [[-.62, 1, .2, .6], [.6, 1.05, .2, .5], [.86, 1.23, .16, .4], [-.92, -2.45, .2, 1], [.92, -2.45, .2, 1]]);
    addCirc(...POCO, .9, 'aldeia', [-Infinity, O.cota + 2.4]); for (const s of [-1, 1]) addCirc(POCO[0] + s * 1.06 * Math.cos(.35), POCO[1] + s * 1.06 * Math.sin(.35), .16, 'aldeia');
    oliveiras(G); G.add(...Object.values(g).map(f => f.g)); conversas.ligar(scene, g); criacao(G);
    hidria = vaso(); hidria.visible = false; G.add(hidria);
    return ALDEIA.pronto = true;
  }).catch(e => { console.warn('Aldeia não carregada; o campo fica livre:', e && e.message); ALDEIA.falhou = true; return false; });
}
function vaso() {   // a hídria que vai na cabeça ou nos braços de Crisila
  const p = [[.01, 0], [.09, 0], [.1, .03], [.2, .2], [.23, .34], [.19, .45], [.08, .51], [.07, .57], [.11, .6], [.09, .6]].map(([r, y]) => new THREE.Vector2(r * .8, y * .8));
  const m = new THREE.Mesh(new THREE.LatheGeometry(p, 14), new THREE.MeshLambertMaterial({ color: 0xb8663c, side: THREE.DoubleSide })); m.castShadow = true; m.name = 'hídria de Crisila'; return m;
}
function oliveiras(G) {
  carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => {
    const kit = criarKit(gl, gl.scene.children[0].name, true);
    instanciarKit(kit, OLIVEIRAS.map(([x, z, h], i) => { const k = h / kit.size.y; addCirc(x, z, .4, 'aldeia'); return matriz(x, Hg(x, z), z, i * 1.7, k, k, k); }), G);
  }).catch(e => console.warn('Oliveiras da aldeia indisponíveis:', e && e.message));
}
function criacao(G) {   // galinhas soltas nos quintais
  [[-73.4, -221.6, 1], [-72.6, -220.4, 3.4], [-111.5, -231.8, 2.2], [-110.4, -232.6, 5], [-59.6, -196.2, .6]].forEach(([x, z, r]) => colocarPeca('0ad/chicken.glb', null, G, { x, y: Hg(x, z), z, s: 20, rot: r }).then(o => { if (o) { o.perto = { cx: x, cz: z }; miudezas.push(o); } }));
}

function mudarFase(fase, d) {
  const g = ALDEIA.gente, perto = (x, z) => Math.hypot(P.x - x, P.z - z) < 1;
  if (ALDEIA.fase && d < 110 && (conversas.falando || Object.values(POSTO).some(([x, y]) => perto(...O.mundo(x, y))))) return;   // ninguém aparece em cima de Nikos
  ALDEIA.fase = fase; removerColisores('aldeia:gente'); if (fase === 'noite') return;
  for (const n in POSTO) { O.por(g[n], ...POSTO[n]); if (!g[n].rota) addCirc(g[n].x, g[n].z, .24, 'aldeia:gente'); }
  O.reiniciar(g.crisila); O.reiniciar(g.critao);
}

export function atualizarAldeia(dt, t = performance.now() / 1000) {
  if (!ALDEIA.pronto) return;
  const g = ALDEIA.gente, d = Math.hypot(P.x - O.cx, P.z - O.cz); ALDEIA.grupo.visible = d < LONGE;
  if (!ALDEIA.grupo.visible) { for (const n in g) g[n].g.visible = false; conversas.acompanhar(); return; }
  for (const o of miudezas) o.visible = Math.hypot(P.x - o.perto.cx, P.z - o.perto.cz) < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== ALDEIA.fase) mudarFase(fase, d);
  hidria.visible = false;
  for (const n in g) {
    const f = g[n]; f.g.visible = ALDEIA.fase !== 'noite' && Math.hypot(P.x - f.x, P.z - f.z) < LONGE_GENTE; if (!f.g.visible) continue;
    const fala = conversas.falando === f, v = f.rota && !fala ? O.andar(f, dt) : 0; f.anim(dt, v); permitirCorte(f); if (fala) continue;
    const s = Math.sin(t * 1.4);
    if (n === 'melita') { braco(f, 0, -.95 + s * .12); braco(f, 1, -.95 - s * .12); }                            // escolhe as azeitonas
    else if (n === 'critao') { if (!v) braco(f, 1, -.2); }
    else if (n === 'nicandro') { braco(f, 0, -1.2); braco(f, 1, -1.2); }                                         // mãos estendidas para o altar
    else if (n === 'lavrador') { braco(f, 0, -.8 + s * .2); braco(f, 1, -.8 - s * .2); }                         // acerta a relha do arado
    else if (n === 'fiandeira') { braco(f, 0, -1.5); braco(f, 1, -.7 + s * .18); }                               // puxa o fio
    else {   // Crisila: volta do poço com a hídria cheia e vai com ela vazia
      const noPoco = !v && f.i === 0; braco(f, 0, noPoco ? -1 + s * .3 : -1.02); braco(f, 1, noPoco ? -1 - s * .3 : -1.02);
      if (noPoco) { const [x, z] = O.mundo(6.3, -5.0); hidria.visible = true; hidria.position.set(x, O.cota + .02, z); }
      else if (mao(f, 0, a)) { const r = f.g.rotation.y; hidria.visible = true; hidria.position.set(f.x + Math.sin(r) * .34, f.g.position.y + .92, f.z + Math.cos(r) * .34); hidria.rotation.y = r; }
    }
  }
  conversas.acompanhar();
}
