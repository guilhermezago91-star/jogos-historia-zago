// Cantaria (oficina de canteiro) na estrada do portão leste, fora da muralha (Lote 01, prancha B05; D-161).
// Telheiro, blocos e ferramentas modelados no Blender (modelos/cantaria/). Aqui só há o encaixe, as barreiras e a rotina
// dos dois canteiros. Ninguém abre diálogo e nada disto é missão. ?cantaria=nao deixa o campo como era.
import { CANTARIA_NOVA } from '../config.js';
import { P } from '../estado.js';
import { addCirc, removerColisores } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';

const GIRO = -.609;   // a frente olha para a estrada do Liceu
const O = criarOficina('cantaria', 203.4, -23.9, GIRO, 3, 2);
export const INICIO_CANTARIA = [...O.mundo(-.25, -6.6), GIRO + Math.PI];
export const CANTARIA = { ativo: CANTARIA_NOVA, pronto: false, falhou: false, grupo: null, mestre: null, ajudante: null, fase: null, mundo: O.mundo };
export const naCantaria = (x, z) => CANTARIA_NOVA && Math.hypot(x - O.cx, z - O.cz) < 5;   // sem tufo de capim em volta

const PAREDES = [[-3, .5, 1.72, 2, 2.8], [.5, 3, 1.72, 2, 3.1], [2.72, 3, -2, 1.72, 2.6]];   // só elas seguram a câmera: o resto é baixo ou aberto
const CAIXAS = [...PAREDES,
  [-3, -2.62, -2, 1.72, 1], [-2.62, -1.14, -2, -1.62, .8],                                   // muretas
  [-2.6, -1.46, .5, 1.58, 1], [-2.6, -1.62, -1.48, -.36, 1], [-1.62, -1.2, -1.34, -.56, .6],   // blocos do estoque
  [1.14, 2.3, -1.07, -.37, .9], [.85, 1.2, -1.24, -.8, .5], [.74, 2.7, 1.08, 1.64]];           // bloco em trabalho, bloco menor e bancada
const CIRCULOS = [[-1, -1.85, .1], [.5, -1.85, .1], [2, -1.85, .08], [-1, 1.62, .1], [.5, 1.62, .1], [.82, .82, .16], [2.48, .62, .2], [2.46, -1.45, .2],
  [3.32, -1.7, .2], [3.42, -1.15, .14], [3.42, -.65, .14], [-4.05, 1.35, .3]];

const LUGAR = {   // [x, y, para onde olha]
  amanhecer: { mestre: [1.72, .42, 1.72, 3] }, dia: { mestre: [1.72, .02, 1.72, -1] },
  entardecer: { mestre: [1.5, .5, 1.6, 3], ajudante: [-1.02, .2, -2.4, .9] }
};
const LONGE = 170, LONGE_MIUDEZA = 55, LONGE_GENTE = 55;
let mestre, ajudante, miudezas, maco, cinzel, bloco;
const a = new THREE.Vector3();

export function construirCantaria(scene) {
  if (!CANTARIA_NOVA) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  mestre = CANTARIA.mestre = O.pessoa({ short: true, tunic: 0xd8c8a6, skin: 0xa87650, hair: 0x4a4038 }, 1, 'mestre');
  ajudante = CANTARIA.ajudante = O.pessoa({ short: true, tunic: 0x8a6f4e, skin: 0xb4865f, hair: 0x241a12 }, .96, 'ajudante');
  ajudante.rota = [[-.95, .62], [-.45, .1], [.42, -.45]]; ajudante.vel = .8; ajudante.espera = 5;   // do estoque ao bloco em trabalho
  O.medirChao();
  return carregarGLBLocal('modelos/cantaria/cantaria.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = 'cantaria'; corrigirMateriais(g);
    g.position.set(O.cx, O.cota, O.cz); g.rotation.y = O.giro;
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); maco = parte(/^Maco/); cinzel = parte(/^Cinzel/); bloco = parte(/^Bloco/); g.remove(maco, cinzel, bloco); maco.visible = cinzel.visible = bloco.visible = false;
    const grupo = CANTARIA.grupo = new THREE.Group(); grupo.name = 'cantaria e gente'; grupo.add(g, maco, cinzel, bloco, mestre.g, ajudante.g);
    scene.add(grupo); grupo.updateMatrixWorld(true); O.barrar(CAIXAS, CIRCULOS); O.taparCamera(PAREDES, grupo);
    return CANTARIA.pronto = true;
  }).catch(e => { console.warn('Cantaria não carregada; o campo fica livre:', e && e.message); CANTARIA.falhou = true; return false; });
}

function mudarFase(fase) {
  const L = LUGAR[fase]; if (L && Object.values(L).some(([x, y]) => { const [mx, mz] = O.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1; })) return;   // Nikos está no lugar de alguém: espera
  CANTARIA.fase = fase; removerColisores('cantaria:gente'); if (!L) return;
  for (const n in L) { const f = CANTARIA[n]; O.por(f, ...L[n]); addCirc(f.x, f.z, .24, 'cantaria:gente'); }
  if (!L.ajudante) O.reiniciar(ajudante);
}

export function atualizarCantaria(dt, t = performance.now() / 1000) {
  if (!CANTARIA.pronto) return;
  const d = Math.hypot(P.x - O.cx, P.z - O.cz); CANTARIA.grupo.visible = d < LONGE; miudezas.visible = d < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== CANTARIA.fase) mudarFase(fase);
  const gente = d < LONGE_GENTE && fase !== 'noite' && CANTARIA.fase !== 'noite' && CANTARIA.fase !== null;
  mestre.g.visible = ajudante.g.visible = gente; maco.visible = cinzel.visible = bloco.visible = false;
  if (!gente) return;

  mestre.anim(dt, 0);
  if (CANTARIA.fase === 'dia') {   // talha: seis pancadas e uma pausa para olhar a face
    const c = t % 7, bate = c < 5 ? Math.pow(Math.max(0, Math.sin(t * 5.2)), 2) : 0, r = mestre.g.rotation.y;
    braco(mestre, 0, -.92); braco(mestre, 1, -1.02 - bate * .55);
    if (mao(mestre, 0, a)) { cinzel.visible = true; cinzel.position.copy(a); cinzel.rotation.set(2.45, r, 0, 'YXZ'); }
    if (mao(mestre, 1, a)) { maco.visible = true; maco.position.copy(a); maco.rotation.set(1.15 - bate * .7, r, 0, 'YXZ'); }
  } else { const s = Math.sin(t * 1.5) * .18; braco(mestre, 0, -.85 + s); braco(mestre, 1, -.85 - s); }   // arruma as ferramentas na bancada

  if (CANTARIA.fase === 'entardecer') { ajudante.anim(dt, 0); const s = Math.sin(t * 1.3) * .16; braco(ajudante, 0, -.7 + s); braco(ajudante, 1, -.7 - s); }   // confere o estoque
  else {   // leva blocos pequenos do estoque para o corte e volta de mãos vazias
    const v = O.andar(ajudante, dt), leva = ajudante.ida ? ajudante.i > 0 || ajudante.para < 1.5 : ajudante.i === ajudante.rota.length - 1 && ajudante.para > 3.5; ajudante.anim(dt, v);
    if (leva) { braco(ajudante, 0, -.95); braco(ajudante, 1, -.95); const r = ajudante.g.rotation.y; bloco.visible = true; bloco.position.set(ajudante.x + Math.sin(r) * .42, ajudante.g.position.y + .92, ajudante.z + Math.cos(r) * .42); bloco.rotation.y = r; }
    else if (!v) { const s = Math.sin(t * 1.5) * .2; braco(ajudante, 0, -.7 + s); braco(ajudante, 1, -.7 - s); }
  }
  permitirCorte(mestre); permitirCorte(ajudante);
}
