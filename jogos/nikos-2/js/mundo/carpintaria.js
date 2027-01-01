// Carpintaria da praça das Oficinas (Lote 01, prancha B01; D-158). Oficina, móveis e ferramentas modelados no Blender
// (modelos/carpintaria/). Ocupa o lote de 7 x 7 do block_051, no lugar da casa de fachada; ?carpintaria=antiga volta a ela.
// Aqui só há o encaixe, as barreiras e a rotina das três pessoas. Ninguém abre diálogo e nada disto é missão.
// Medidas da oficina: x para a direita de quem olha da rua, y para o fundo, centro do lote em 0 (as mesmas do Blender).
import { variar } from '../personagens/variantes.js';
import { CARPINTARIA_NOVA, ATIVIDADES_AV } from '../config.js';
import * as A from '../personagens/atividades.js';
import { som } from './som-cidade.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addOBB, addCirc, removerColisores, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { horaDoDia } from './ceu.js';

const CX = -146.81, CZ = -24.5, PISO = .03;
const mundo = (x, y) => [CX - x, CZ + y];       // a frente olha para o norte, para a praça
export const INICIO_CARPINTARIA = [...mundo(-1.5, -8), 0];
export const CARPINTARIA = { ativo: CARPINTARIA_NOVA, pronto: false, falhou: false, grupo: null, mestre: null, ajudante: null, carregador: null, fase: null, mundo };

// barreiras: [x0, x1, y0, y1, altura] (sem altura: 1.2, mais baixa que a câmera) e círculos [x, y, raio]
const CAIXAS = [
  [-3.45, 3.45, 1.55, 3.45, 3.6], [-3.45, -3.17, -3.45, 1.55, 2.4], [3.17, 3.45, -3.45, 1.55, 2.4],      // cômodos do fundo e muros dos lados
  [-3.45, -2.3, -3.45, -3.17], [-.7, 3.45, -3.45, -3.17], [-2.32, -2.17, -3.17, -1.85, 2.1],   // muro da frente e folha da porta
  [-.65, 1.9, -1.88, -1.02], [-3.06, -2.5, -.75, .45], [.72, 1.98, -2.95, -2.5], [1.6, 3.17, -3.17, -2.65],   // bancada, mesa, cavalete, vigas
  [.15, 2.1, 1, 1.55, 1.8], [-.55, .1, .95, 1.55, 2.2], [2.55, 3.17, -2, -.45, 2.2], [2.62, 3.17, 0, .85]                  // estante, tábuas e jarros
];
const CIRCULOS = [[-.93, -.12, .13], [1.02, -.12, .13], [2.94, -.12, .13], [-2.36, -1.35, .08], [-2.36, 1.05, .08], [-2.9, .82, .25], [.35, -2.85, .26]];

const LONGE_MIUDEZA = 48, LONGE_GENTE = 55;
let mestre, ajudante, carregador, miudezas, enxo, tabuaA, tabuaC, tabuaM;
const M08 = 'AV_M08_AjustarMadeira_Loop';   // o mestre ajusta a tábua com a enxó (D-206)
let passoM = 0;
const v = new THREE.Vector3();
const braco = (f, i, x) => { f.arms[i].rotation.x = x; };

function pessoa(aparencia, escala, nome) {
  const f = criarFigura(aparencia); f.g.name = 'carpintaria · ' + nome; f.g.scale.setScalar(escala); f.g.visible = false; return f;
}
function por(f, x, y, olhaX, olhaY) {
  [f.x, f.z] = mundo(x, y); const [ox, oz] = mundo(olhaX, olhaY);
  f.g.position.set(f.x, CARPINTARIA.cota + PISO, f.z); f.g.rotation.y = Math.atan2(ox - f.x, oz - f.z);
}

export function construirCarpintaria(scene) {
  if (!CARPINTARIA_NOVA) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  mestre = CARPINTARIA.mestre = variar(pessoa({ short: true, tunic: 0xe4dac4, skin: 0xb4865f, hair: 0x241a12 }, 1, 'mestre'), 'carpinteiro');
  ajudante = CARPINTARIA.ajudante = pessoa({ short: true, tunic: 0xd8c6a4, skin: 0xc79a74, hair: 0x2e2018 }, .82, 'ajudante');
  carregador = CARPINTARIA.carregador = pessoa({ short: true, tunic: 0x8c6c4e, skin: 0xa87650, hair: 0x3a2a1c }, 1, 'carregador');
  // ajudante: da pilha de tábuas à estante; carregador: da praça ao pátio, e volta sem a tábua
  ajudante.rota = [[2.25, -.8], [2.2, .4], [1.35, .5]]; ajudante.vel = .8; ajudante.espera = 3.5;
  carregador.rota = [[-7, -13], [-1.5, -5.5], [-1.5, -.9]]; carregador.vel = 1.05; carregador.espera = 6;
  let cota = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) cota = Math.max(cota, Hg(...mundo(-3.5 + 1.75 * i, -3.5 + 1.75 * j)));
  CARPINTARIA.cota = cota + .01;
  const barrar = () => {
    for (const [x0, x1, y0, y1, alto = 1.2] of CAIXAS) addOBB(...mundo((x0 + x1) / 2, (y0 + y1) / 2), (x1 - x0) / 2, (y1 - y0) / 2, 0, 'carpintaria', [-Infinity, CARPINTARIA.cota + alto]);
    for (const [x, y, r] of CIRCULOS) addCirc(...mundo(x, y), r, 'carpintaria');
  };
  return carregarGLBLocal('modelos/carpintaria/carpintaria.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = 'carpintaria'; corrigirMateriais(g);
    g.position.set(CX, CARPINTARIA.cota, CZ); g.rotation.y = Math.PI;
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); enxo = parte(/^Enxo/); tabuaA = parte(/^Tabua/); g.remove(enxo, tabuaA); tabuaC = tabuaA.clone(true); tabuaC.scale.x = 1.9; tabuaM = tabuaA.clone(true);
    const grupo = CARPINTARIA.grupo = new THREE.Group(); grupo.name = 'carpintaria e gente'; grupo.add(g, enxo, tabuaA, tabuaC, tabuaM, mestre.g, ajudante.g, carregador.g);
    enxo.visible = tabuaA.visible = tabuaC.visible = tabuaM.visible = false; CARPINTARIA.enxo = enxo; CARPINTARIA.tabua = tabuaC;
    scene.add(grupo); grupo.updateMatrixWorld(true); barrar();
    // o que tapa a câmera: só os cômodos e os muros altos. O portal e o caniço ficam de fora, para ela não saltar quando Nikos passa por baixo
    for (const [x0, x1, y0, y1, alto] of CAIXAS.slice(0, 3)) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, alto, y1 - y0), new THREE.MeshBasicMaterial({ visible: false })), [x, z] = mundo((x0 + x1) / 2, (y0 + y1) / 2);
      m.position.set(x, CARPINTARIA.cota + alto / 2, z); grupo.add(m); m.updateMatrixWorld(true); OCLUSORES.push(m);
    }
    reiniciar(ajudante); reiniciar(carregador);
    return CARPINTARIA.pronto = true;
  }).catch(e => {   // sem o modelo, um volume simples fecha o lote
    console.warn('Carpintaria não carregada; fica um volume simples:', e && e.message); CARPINTARIA.falhou = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.4, 6.6), new THREE.MeshLambertMaterial({ color: 0xd9b27c }));
    m.position.set(CX, CARPINTARIA.cota + 1.6, CZ); scene.add(m); OCLUSORES.push(m); addOBB(CX, CZ, 3.3, 3.3, 0, 'carpintaria'); return false;
  });
}

/* ---------- rotina ---------- */
function reiniciar(f) { f.i = 0; f.ida = true; f.para = f.espera; por(f, ...f.rota[0], ...f.rota[1]); }
// vai e volta pela rota, parando nas pontas; espera se Nikos estiver na frente. Devolve a velocidade.
function andar(f, dt) {
  if (f.para > 0) { f.para -= dt; return 0; }
  const k = f.ida ? f.i + 1 : f.i - 1, [tx, tz] = mundo(...f.rota[k]), dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  if (d < .08) { f.i = k; if (k === 0 || k === f.rota.length - 1) { f.ida = k === 0; f.para = f.espera; } return 0; }
  if (Math.hypot(P.x - f.x - dx / d * .7, P.z - f.z - dz / d * .7) < .8) return 0;
  const p = Math.min(d, f.vel * dt); f.x += dx / d * p; f.z += dz / d * p;
  const alvo = Math.atan2(dx, dz), falta = Math.atan2(Math.sin(alvo - f.g.rotation.y), Math.cos(alvo - f.g.rotation.y));
  f.g.rotation.y += falta * Math.min(1, dt * 7); f.g.position.set(f.x, CARPINTARIA.cota + (Math.abs(f.z - CZ) < 3.6 ? PISO : 0), f.z); return f.vel;
}
const FASES = { '-1': 'amanhecer', 0: 'dia', 1: 'entardecer', 2: 'noite' };
function mudarFase(fase) {
  const [x, y, ox, oy] = fase === 'amanhecer' ? [-2.24, -.2, -3, -.2] : fase === 'dia' ? [.35, -.66, .35, -2] : [-1.35, .75, -1.35, -3];   // mesa das ferramentas, bancada, sombra do pátio
  const [mx, mz] = mundo(x, y); if (Math.hypot(P.x - mx, P.z - mz) < 1) return;   // Nikos está no lugar dele: espera
  CARPINTARIA.fase = fase; removerColisores('carpintaria:mestre'); if (fase === 'noite') return;
  por(mestre, x, y, ox, oy); addCirc(mestre.x, mestre.z, .24, 'carpintaria:mestre');
  if (fase === 'entardecer') por(ajudante, .3, -2.3, .35, -2.85); else reiniciar(ajudante);
  ajudante.kneel = fase === 'entardecer';                                   // recolhe as aparas no cesto
}
const naMao = f => { const m = f.armBones && f.armBones[1][2]; return m ? m.getWorldPosition(v) : null; };

export function atualizarCarpintaria(dt, t = performance.now() / 1000) {
  if (!CARPINTARIA.pronto) return;
  const d = Math.hypot(P.x - CX, P.z - CZ); miudezas.visible = d < LONGE_MIUDEZA;
  const fase = FASES[Math.max(-1, Math.min(2, Math.round(horaDoDia())))];
  if (fase !== CARPINTARIA.fase) mudarFase(fase);
  const gente = d < LONGE_GENTE && fase !== 'noite';
  mestre.g.visible = ajudante.g.visible = gente; carregador.g.visible = gente && fase !== 'entardecer';
  enxo.visible = tabuaA.visible = tabuaC.visible = tabuaM.visible = false;
  if (!gente) return;
  if (ATIVIDADES_AV && d < 40) A.carregarAtividade('OFICIOS');
  const comEnxo = ATIVIDADES_AV && fase === 'dia' && mestre.animado && !!A.AV.clipes[M08];

  // mestre: desbasta com a enxó, alisa a tábua com as duas mãos e para para olhar
  if (comEnxo) {   // desbasta a tábua em ciclos e para um pouco para conferir; com Nikos encostado, espera
    const c = t % 17, perto = Math.hypot(P.x - mestre.x, P.z - mestre.z) < .9;
    if (c < 13 && !perto) passoM += dt; else passoM = 0;
    A.posar(mestre, M08, passoM); A.segurar(enxo, mestre, M08, 'enxo', passoM); A.segurar(tabuaM, mestre, M08, 'tabua', passoM); enxo.visible = tabuaM.visible = true; som.evento('madeira', mestre.g.position, 'mestre');
  } else A.soltar(mestre);
  mestre.anim(dt, 0);
  if (comEnxo) { /* a biblioteca cuida dos braços */ }
  else if (fase === 'dia') {
    const c = t % 17;
    if (c < 9) {
      const s = Math.pow(Math.max(0, Math.sin(t * 4.2)), 2), sobe = 1 - s; braco(mestre, 0, -.62); braco(mestre, 1, -.72 - sobe * .75);
      const m = naMao(mestre);
      if (m) { enxo.visible = true; enxo.position.copy(m); enxo.rotation.set(1.45 - sobe * .95, mestre.g.rotation.y, 0, 'YXZ'); }
    } else if (c < 14) { const s = Math.sin(t * 3) * .22; braco(mestre, 0, -.8 + s); braco(mestre, 1, -.8 + s); }
  } else if (fase === 'amanhecer') { const s = Math.sin(t * 1.4) * .14; braco(mestre, 0, -.7 + s); braco(mestre, 1, -.75 - s); }

  // ajudante: leva tábuas da pilha para a estante; à tarde, recolhe as aparas
  if (fase === 'entardecer') { ajudante.anim(dt, 0); const s = Math.sin(t * 1.8) * .3; braco(ajudante, 0, -.7 + s); braco(ajudante, 1, -.7 - s); }
  else {
    const vel = andar(ajudante, dt), leva = ajudante.ida ? ajudante.i > 0 || ajudante.para < 1 : false; ajudante.anim(dt, vel);
    if (leva) {
      braco(ajudante, 0, -1.05); braco(ajudante, 1, -1.05); const a = ajudante.g.rotation.y; tabuaA.visible = true;
      tabuaA.position.set(ajudante.x + Math.sin(a) * .36, ajudante.g.position.y + .93, ajudante.z + Math.cos(a) * .36); tabuaA.rotation.set(-.35, a, 0, 'YXZ');
    }
  }
  // carregador: chega da praça com a tábua no ombro, deixa no pátio e volta de mãos vazias
  if (fase !== 'entardecer') {
    const vel = andar(carregador, dt), leva = carregador.ida ? true : carregador.i === carregador.rota.length - 1 && carregador.para > 4; carregador.anim(dt, vel);
    if (leva) {
      braco(carregador, 0, -2.5); const a = carregador.g.rotation.y, l = -.2; tabuaC.visible = true;   // ombro direito
      tabuaC.position.set(carregador.x + Math.cos(a) * l, carregador.g.position.y + 1.6, carregador.z - Math.sin(a) * l); tabuaC.rotation.set(0, a + Math.PI / 2, .06, 'YXZ');
    }
  }
  permitirCorte(mestre); permitirCorte(ajudante); permitirCorte(carregador);
}
