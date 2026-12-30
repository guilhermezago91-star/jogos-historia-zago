// Pátio de cargas encostado na estalagem do Cerâmico, fora do Dípilo (Lote 01, prancha B04 espelhada; D-160).
// Muros, depósito, cocho, carroça e cargas modelados no Blender (modelos/patio-de-cargas/); o burro é o que o jogo já usa na Ágora.
// Aqui só há o encaixe, as barreiras e a rotina. Ninguém abre diálogo e nada disto é missão. ?patio=nao deixa o campo como era.
import { PATIO_NOVO } from '../config.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addCirc, removerColisores } from './colisao.js';
import { carregarGLB, carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';

const GIRO = -.8097835725701669;   // o mesmo da estalagem
const O = criarOficina('patio-cargas', -167.2, -176.7, GIRO, 5, 4);
export const INICIO_PATIO = [...O.mundo(3.2, -9), GIRO + Math.PI];
export const PATIO = { ativo: PATIO_NOVO, pronto: false, falhou: false, grupo: null, condutor: null, ajudante: null, estalajadeiro: null, burro: null, fase: null, mundo: O.mundo, rota: null };
const local = (x, z) => { const c = Math.cos(GIRO), s = Math.sin(GIRO), a = x - O.cx, b = z - O.cz; return [a * c - b * s, -a * s - b * c]; };
export const noPatio = (x, z) => { if (!PATIO_NOVO) return false; const [a, b] = local(x, z); return Math.abs(a) < 5.6 && Math.abs(b) < 4.7; };   // sem tufo de capim

const PAREDES = [[-5, 2.12, 3.72, 4, 2.9], [-5, -4.72, 1, 4, 2.6]];   // só elas seguram a câmera: o resto é baixo ou aberto
const CAIXAS = [...PAREDES,
  [-5, 1.75, -4, -3.58, .95], [-5, -4.58, -3.58, 1, .95], [2.12, 5, 3.58, 4, 1.7],                        // muros
  [-4.53, -3.71, -1.65, .21], [-3.7, -1.9, -2.3, -2.1, 1.15],                                         // cocho e estacas
  [-.15, 1.68, -3.52, -1.96, 1.5], [-1.65, -.15, -3.25, -2.3, .9],                                             // carroça e varais
  [-4.7, 1.7, 3.05, 3.72, 1.3], [.2, 1.1, 2.86, 3.1], [2.4, 4.35, 2.9, 3.58], [4.2, 4.86, 1, 2.35], [-4.12, -2.08, -3.58, -2.98]];   // cargas
const CIRCULOS = [[-4.59, 1.11, .16], [-1.42, 1.11, .16], [2, 1.11, .16]];

// volta do condutor, em medidas do pátio: do cocho à estrada da Academia e de volta, sem dar meia-volta em cima do burro
const VOLTA = [[-2.5, .1], [-2.95, -.5], [-2.5, -1.2], [-1.4, -1.35], [-.3, -1.0], [1.4, -.6], [3, -.8], [3.25, -2.4], [2.95, -5.2], [.8, -9], [-4.8, -17], [-6, -26], [-6.5, -30.5], [-8.5, -32], [-10, -29.5], [-8.6, -24], [-7.4, -16], [-1.6, -8.6], [2.4, -6.4], [2.95, -5], [2.95, -2], [2.6, -.8], [1.6, -.1], [.2, .15], [-1.2, .2]];
const PARADAS = { 0: 9, 13: 5 }, VEL = 1.05, GUIA = 1.75;   // segundos junto ao cocho e na beira da estrada; distância do burro ao condutor
PATIO.rota = VOLTA;

const LONGE = 170, LONGE_MIUDEZA = 55, LONGE_GENTE = 60;
let condutor, ajudante, estalajadeiro, miudezas, fardo, carga, cabresto;
const burro = new THREE.Group(), B = { x: 0, z: 0, r: 0 }, passo = { fase: { value: 0 }, forca: { value: 0 } };
const a = new THREE.Vector3(), b = new THREE.Vector3(), eixo = new THREE.Vector3(1, 0, 0);

// O burro é uma malha parada: as pernas (tudo abaixo da barriga) balançam no próprio desenho, em pares alternados.
export function porBurro(gl, burro, passo) {
  const g = gl.scene.clone(true), k = 1.9 / .11149;
  corrigirMateriais(g);
  g.traverse(o => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); o.castShadow = true;
    o.material.onBeforeCompile = s => {
      s.uniforms.uFase = passo.fase; s.uniforms.uForca = passo.forca;
      s.vertexShader = 'uniform float uFase, uForca;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float zz = position.z - .00347, h = clamp((.034 - position.y) / .034, 0., 1.);
    if (abs(zz) < .049) { float f = uFase + (zz > 0. ? 1.5708 : 0.) + (position.x > 0. ? 3.14159 : 0.);
      transformed.z += sin(f) * .012 * h * uForca; transformed.y += max(0., cos(f)) * .004 * h * uForca; } }`);
    };
    o.material.customProgramCacheKey = () => 'burro-andando';
  });
  g.scale.setScalar(k); g.position.set(0, .0003 * k, -.00347 * k); burro.add(g);
}
const porNoLugar = (x, z, r) => { B.x = x; B.z = z; B.r = r; const [u, v] = local(x, z), dentro = Math.abs(u) < 5 && Math.abs(v) < 4; burro.position.set(x, dentro ? O.cota + .03 : Hg(x, z), z); burro.rotation.y = r; };

export function construirPatio(scene) {
  if (!PATIO_NOVO) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  condutor = PATIO.condutor = O.pessoa({ short: true, tunic: 0xc9a878, skin: 0xa87650, hair: 0x241a12 }, 1, 'condutor'); condutor.quem = 'viajante';   // chapéu de aba larga (D-186)
  ajudante = PATIO.ajudante = O.pessoa({ short: true, tunic: 0x8f7a56, skin: 0xc09068, hair: 0x3a2a1c }, .96, 'ajudante');
  estalajadeiro = PATIO.estalajadeiro = O.pessoa({ tunic: 0xe4dac4, himation: 0x7a5a4a, skin: 0xb4865f, hair: 0x5a5048 }, 1, 'estalajadeiro');
  ajudante.rota = [[3.65, 1.85], [1.3, 2.25], [-3.3, 2.4]]; ajudante.vel = .95; ajudante.espera = 4;
  estalajadeiro.rota = [[19.2, -7.1], [14, -7.1], [6.4, -6], [4.35, -4.6], [4.25, -.9]]; estalajadeiro.vel = .9; estalajadeiro.espera = 8;   // da porta da estalagem ao pátio
  O.medirChao(); PATIO.burro = burro; burro.name = 'patio-cargas · burro';
  return Promise.all([carregarGLBLocal('modelos/patio-de-cargas/patio.glb'), carregarGLB('0ad/donkey.glb')]).then(([gl, bu]) => {
    const g = gl.scene.clone(true); g.name = 'patio-cargas'; corrigirMateriais(g);
    g.position.set(O.cx, O.cota, O.cz); g.rotation.y = O.giro;
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); fardo = parte(/^Fardo/); carga = parte(/^Carga/); cabresto = parte(/^Cabresto/); g.remove(fardo, carga, cabresto); fardo.visible = cabresto.visible = false;
    porBurro(bu, burro, passo); burro.add(carga);
    const grupo = PATIO.grupo = new THREE.Group(); grupo.name = 'pátio de cargas e gente'; grupo.add(g, fardo, cabresto, burro, condutor.g, ajudante.g, estalajadeiro.g);
    scene.add(grupo); grupo.updateMatrixWorld(true); O.barrar(CAIXAS, CIRCULOS); O.taparCamera(PAREDES, grupo);
    return PATIO.pronto = true;
  }).catch(e => { console.warn('Pátio de cargas não carregado; o campo fica livre:', e && e.message); PATIO.falhou = true; return false; });
}

/* ---------- rotina ---------- */
const AMARRADO = [-2.8, -1.05];   // de frente para as estacas
const TARDE = { condutor: [-2.05, -1, -4, -1], ajudante: [-.7, 2.55, -.7, 4], estalajadeiro: [4.2, -4.9, 2, -9] };
function mudarFase(fase) {
  const mudaTudo = fase === 'entardecer' || fase === 'noite' || !PATIO.fase || PATIO.fase === 'entardecer' || PATIO.fase === 'noite';
  if (mudaTudo && Math.hypot(P.x - O.cx, P.z - O.cz) < 60) {   // ninguém aparece em cima de Nikos: espera ele sair do lugar
    const pontos = fase === 'entardecer' || fase === 'noite' ? [AMARRADO, ...Object.values(TARDE)] : [VOLTA[0], VOLTA[VOLTA.length - 1], ajudante.rota[0], estalajadeiro.rota[0]];
    if (pontos.some(([x, y]) => { const [mx, mz] = O.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1.1; })) return;
  }
  PATIO.fase = fase; if (!mudaTudo) return;
  removerColisores('patio-cargas:gente');
  if (fase === 'entardecer' || fase === 'noite') {
    porNoLugar(...O.mundo(...AMARRADO), GIRO); carga.visible = false; passo.forca.value = 0;
    for (const d of [-.55, 0, .55]) addCirc(...O.mundo(AMARRADO[0], AMARRADO[1] + d), .3, 'patio-cargas:gente');
    if (fase === 'entardecer') for (const n in TARDE) { const f = PATIO[n]; O.por(f, ...TARDE[n]); addCirc(f.x, f.z, .24, 'patio-cargas:gente'); }
    return;
  }
  carga.visible = true; condutor.i = 0; condutor.para = PARADAS[0]; O.por(condutor, ...VOLTA[0], ...VOLTA[1]);
  const [bx, bz] = O.mundo(-.75, .18); porNoLugar(bx, bz, Math.atan2(condutor.x - bx, condutor.z - bz)); O.reiniciar(ajudante); O.reiniciar(estalajadeiro);
}

const naFrente = (x, z, r, d, raio) => Math.hypot(P.x - x - Math.sin(r) * d, P.z - z - Math.cos(r) * d) < raio;
function conduzir(dt) {
  const f = condutor;
  if (f.para > 0) { f.para -= dt; return 0; }
  const k = (f.i + 1) % VOLTA.length, [tx, tz] = O.mundo(...VOLTA[k]), dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  if (d < .1) { f.i = k; if (PARADAS[k]) f.para = PARADAS[k]; return 0; }
  if (Math.hypot(P.x - f.x - dx / d * .7, P.z - f.z - dz / d * .7) < .8 || naFrente(B.x, B.z, B.r, 1.1, .75)) return 0;   // Nikos na frente do homem ou do burro
  const p = Math.min(d, VEL * dt), alvo = Math.atan2(dx, dz), falta = Math.atan2(Math.sin(alvo - f.g.rotation.y), Math.cos(alvo - f.g.rotation.y));
  f.x += dx / d * p; f.z += dz / d * p; f.g.rotation.y += falta * Math.min(1, dt * 5);
  const [u, v] = local(f.x, f.z); f.g.position.set(f.x, Math.abs(u) < 5 && Math.abs(v) < 4 ? O.cota + .03 : Hg(f.x, f.z), f.z);
  const ex = f.x - B.x, ez = f.z - B.z, e = Math.hypot(ex, ez) || 1;   // o burro é puxado: segue o caminho do homem e vira sozinho nas curvas
  if (e > GUIA) porNoLugar(B.x + ex / e * (e - GUIA), B.z + ez / e * (e - GUIA), Math.atan2(ex, ez)); else porNoLugar(B.x, B.z, Math.atan2(ex, ez));
  return VEL;
}

export function atualizarPatio(dt, t = performance.now() / 1000) {
  if (!PATIO.pronto) return;
  const d = Math.hypot(P.x - O.cx, P.z - O.cz); PATIO.grupo.visible = d < LONGE; miudezas.visible = d < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== PATIO.fase) mudarFase(fase);
  const agora = PATIO.fase, gente = d < LONGE_GENTE && agora !== 'noite' && agora !== null;
  burro.visible = d < LONGE_GENTE; condutor.g.visible = ajudante.g.visible = estalajadeiro.g.visible = gente; fardo.visible = cabresto.visible = false;
  if (!gente) { passo.forca.value = 0; return; }

  if (agora === 'entardecer') {
    condutor.anim(dt, 0); ajudante.anim(dt, 0); estalajadeiro.anim(dt, 0);
    const s = Math.sin(t * 1.7) * .3; braco(condutor, 1, -1.05 + s);   // escova o lombo do burro
    const q = Math.sin(t * 1.4) * .18; braco(ajudante, 0, -.75 + q); braco(ajudante, 1, -.75 - q);   // ajeita os fardos
  } else {
    const v = conduzir(dt); condutor.anim(dt, v); passo.forca.value += ((v ? 1 : 0) - passo.forca.value) * Math.min(1, dt * 6); passo.fase.value = (passo.fase.value + dt * 6.2 * (v ? 1 : 0)) % (Math.PI * 2);
    braco(condutor, 1, .35);   // a mão da corda fica para trás
    const m = mao(condutor, 1, a);
    if (m) {
      b.set(B.x + Math.sin(B.r) * .84, burro.position.y + 1.02, B.z + Math.cos(B.r) * .84); cabresto.visible = true; cabresto.position.copy(a); b.sub(a); const c = b.length(); cabresto.scale.set(c, 1, 1); cabresto.quaternion.setFromUnitVectors(eixo, b.divideScalar(c));
    }
    // leva fardos dos caixotes da entrada para o depósito e volta de mãos vazias
    const va = O.andar(ajudante, dt), leva = ajudante.ida ? ajudante.i > 0 || ajudante.para < 1 : ajudante.i === ajudante.rota.length - 1 && ajudante.para > 3; ajudante.anim(dt, va);
    if (leva) { braco(ajudante, 0, -1.05); braco(ajudante, 1, -1.05); const r = ajudante.g.rotation.y; fardo.visible = true; fardo.position.set(ajudante.x + Math.sin(r) * .42, ajudante.g.position.y + .98, ajudante.z + Math.cos(r) * .42); fardo.rotation.y = r; }
    else if (!va) { const s = Math.sin(t * 1.6) * .2; braco(ajudante, 0, -.75 + s); braco(ajudante, 1, -.75 - s); }
    // o estalajadeiro vem ver as cargas e volta para a porta
    estalajadeiro.anim(dt, O.andar(estalajadeiro, dt));
  }
  permitirCorte(condutor); permitirCorte(ajudante); permitirCorte(estalajadeiro);
}
