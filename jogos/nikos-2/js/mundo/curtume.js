// Curtume na beira do Ilisso, fora da muralha e rio abaixo da fonte Calírroe (Lote 01, prancha B03; D-159).
// Pátio, tanque, peles e ferramentas modelados no Blender (modelos/curtume/). Aqui só há o encaixe, as barreiras e a rotina
// dos três trabalhadores. Ninguém abre diálogo e nada disto é missão. ?curtume=nao deixa o campo como era.
import { CURTUME_NOVO } from '../config.js';
import { P } from '../estado.js';
import { addCirc, removerColisores } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';

const O = criarOficina('curtume', 182, 174, -.75 * Math.PI, 3.5, 2.5);   // a porta olha para o rio
export const INICIO_CURTUME = [...O.mundo(-.8, -7), .25 * Math.PI];
export const CURTUME = { ativo: CURTUME_NOVO, pronto: false, falhou: false, grupo: null, raspador: null, secador: null, aguadeiro: null, fase: null, mundo: O.mundo };
export const noCurtume = (x, z) => CURTUME_NOVO && Math.hypot(x - O.cx, z - O.cz) < 5;   // sem tufo de capim no pátio

const PAREDES = [[-3.5, -.5, 2.22, 2.5, 2.9], [-3.5, -3.22, -.5, 2.5, 2.6]];   // só elas seguram a câmera: o resto é baixo ou aberto
const CAIXAS = [...PAREDES,
  [-3.5, -1.6, -2.5, -2.08], [0, 3.5, -2.5, -2.08], [3.08, 3.5, -2.5, 2.5], [-3.5, -3.08, -2.5, -.5], [-.5, 3.5, 2.08, 2.5],   // muro de pedra
  [-2.65, -1.35, -.4, .36], [-2.95, -.95, 1.7, 2.16], [-2, -1.1, -.98, -.66], [.75, 2.25, -1.86, -.86], [.85, 2.95, -.33, .17, 1.9]];   // mesa, bancada, banco, tanque e armação
const CIRCULOS = [[-.6, -.4, .15], [-.6, 2.1, .15], [-3.1, -.4, .15], [2.02, .77, .08], [2.02, 2.07, .08], [2.5, 1.55, .25], [-.98, 1.4, .25], [-2.72, -1.45, .28], [2.72, -1.28, .22], [2.7, -1.78, .17], [.28, 1.86, .22]];

const LONGE = 170, LONGE_MIUDEZA = 55, LONGE_GENTE = 55;
let raspador, secador, aguadeiro, miudezas, faca, jarro;
const a = new THREE.Vector3(), b = new THREE.Vector3(), eixo = new THREE.Vector3(1, 0, 0), incl = new THREE.Quaternion();

export function construirCurtume(scene) {
  if (!CURTUME_NOVO) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  raspador = CURTUME.raspador = O.pessoa({ short: true, tunic: 0xcdb48c, skin: 0xa87650, hair: 0x241a12 }, 1, 'raspador');
  secador = CURTUME.secador = O.pessoa({ short: true, tunic: 0x9a7350, skin: 0xb4865f, hair: 0x3a2a1c }, 1, 'secador');
  aguadeiro = CURTUME.aguadeiro = O.pessoa({ short: true, tunic: 0xe0d3b8, skin: 0xc09068, hair: 0x2e2018 }, .94, 'aguadeiro');
  aguadeiro.rota = [[-.8, -8.6], [-.8, -1.65], [.38, -1.5]]; aguadeiro.vel = 1; aguadeiro.espera = 5;   // do rio ao tanque
  O.medirChao();
  return carregarGLBLocal('modelos/curtume/curtume.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = 'curtume'; corrigirMateriais(g);
    g.position.set(O.cx, O.cota, O.cz); g.rotation.y = O.giro;
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); faca = parte(/^Raspador/); jarro = parte(/^Jarro/); g.remove(faca, jarro); faca.visible = jarro.visible = false;
    const grupo = CURTUME.grupo = new THREE.Group(); grupo.name = 'curtume e gente'; grupo.add(g, faca, jarro, raspador.g, secador.g, aguadeiro.g);
    scene.add(grupo); grupo.updateMatrixWorld(true); O.barrar(CAIXAS, CIRCULOS); O.taparCamera(PAREDES, grupo);
    return CURTUME.pronto = true;
  }).catch(e => { console.warn('Curtume não carregado; o campo fica livre:', e && e.message); CURTUME.falhou = true; return false; });
}

/* ---------- rotina ---------- */
// onde cada um fica: [x, y, olha x, olha y]
const LUGAR = {
  amanhecer: { raspador: [-2, .54, -2, -1], secador: [1.9, .58, 1.9, -1] },
  dia: { raspador: [-2, .54, -2, -1], secador: [1.9, .58, 1.9, -1] },
  entardecer: { raspador: [-1.95, 1.4, -1.95, 3], secador: [1.9, .58, 1.9, -1], aguadeiro: [-.16, 1.62, .28, 1.86] }   // guarda os couros, confere a secagem, arruma os jarros
};
function mudarFase(fase) {
  const L = LUGAR[fase]; if (L && Object.values(L).some(([x, y]) => { const [mx, mz] = O.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1; })) return;   // Nikos está no lugar de alguém: espera
  CURTUME.fase = fase; removerColisores('curtume:gente'); if (!L) return;
  for (const n in L) { const f = CURTUME[n]; O.por(f, ...L[n]); addCirc(f.x, f.z, .24, 'curtume:gente'); }
  if (!L.aguadeiro) O.reiniciar(aguadeiro);
  aguadeiro.kneel = !!L.aguadeiro;
}

export function atualizarCurtume(dt, t = performance.now() / 1000) {
  if (!CURTUME.pronto) return;
  const d = Math.hypot(P.x - O.cx, P.z - O.cz); CURTUME.grupo.visible = d < LONGE; miudezas.visible = d < LONGE_MIUDEZA;
  const fase = faseDoDia(); if (fase !== CURTUME.fase) mudarFase(fase);
  const gente = d < LONGE_GENTE && fase !== 'noite' && CURTUME.fase !== 'noite';
  raspador.g.visible = secador.g.visible = aguadeiro.g.visible = gente; faca.visible = jarro.visible = false;
  if (!gente) return;

  // raspa a pele com a faca de dois cabos, para a frente e para trás, e para de vez em quando para ajeitar
  raspador.anim(dt, 0);
  if (CURTUME.fase === 'entardecer') { const s = Math.sin(t * 1.5) * .16; braco(raspador, 0, -.85 + s); braco(raspador, 1, -.85 - s); }
  else {
    const c = t % 15, s = c < 11 ? Math.sin(t * (CURTUME.fase === 'dia' ? 2.6 : 1.7)) * .16 : 0; braco(raspador, 0, -.62 + s); braco(raspador, 1, -.62 + s);
    if (mao(raspador, 0, a) && mao(raspador, 1, b)) {
      faca.visible = true; faca.position.addVectors(a, b).multiplyScalar(.5); b.sub(a).normalize(); faca.quaternion.setFromUnitVectors(eixo, b); faca.quaternion.multiply(incl.setFromAxisAngle(eixo, -.5));
    }
  }
  // confere a pele na armação: passa as mãos de cima para baixo e recua para olhar
  secador.anim(dt, 0);
  { const c = t % 13; if (c < 9) { const s = Math.sin(t * 1.1); braco(secador, 0, -1.55 + s * .45); braco(secador, 1, -1.45 - s * .4); } }
  // busca água no rio com a hídria e despeja no tanque; à tarde arruma os jarros
  if (CURTUME.fase === 'entardecer') { aguadeiro.anim(dt, 0); const s = Math.sin(t * 1.6) * .22; braco(aguadeiro, 0, -.8 + s); braco(aguadeiro, 1, -.8 - s); }
  else {
    const vel = O.andar(aguadeiro, dt), noRio = aguadeiro.i === 0 && aguadeiro.para > 0, noTanque = aguadeiro.i === aguadeiro.rota.length - 1 && aguadeiro.para > 0;
    aguadeiro.kneel = noRio; aguadeiro.anim(dt, vel);
    const r = aguadeiro.g.rotation.y, frente = noRio || noTanque, l = frente ? .44 : 0, lado = frente ? 0 : -.21, y = noRio ? .36 : noTanque ? 1.02 : 1.7;
    if (noRio) aguadeiro.g.rotation.y = O.giro;   // virado para a água
    else if (noTanque) aguadeiro.g.rotation.y = O.giro + Math.PI / 2;   // virado para o tanque
    if (frente) { braco(aguadeiro, 0, noRio ? -.7 : -1.05); braco(aguadeiro, 1, noRio ? -.7 : -1.05); } else braco(aguadeiro, 0, -2.6);
    jarro.visible = true; jarro.position.set(aguadeiro.x + Math.sin(r) * l + Math.cos(r) * lado, aguadeiro.g.position.y + y, aguadeiro.z + Math.cos(r) * l - Math.sin(r) * lado);
    jarro.rotation.set(noTanque && aguadeiro.para > 1.5 ? 1.25 : 0, r, 0, 'YXZ');
  }
  permitirCorte(raspador); permitirCorte(secador); permitirCorte(aguadeiro);
}
