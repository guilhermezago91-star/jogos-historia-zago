// A água de casa (D-206, etapa B): uma moradora pega a hídria à porta, vai à Fonte Sudeste, enche na bica de fora, volta e deixa
// a hídria cheia no banco, à porta. É uma hídria só: ou está no banco, ou nas mãos dela.
import { variar } from '../personagens/variantes.js';
import { ATIVIDADES_AV } from '../config.js';
import { P } from '../estado.js';
import { LOC, FP } from './planta.js';
import { addCirc, addOBB, removerColisores, groundY } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { faseDoDia } from './oficina.js';
import * as A from '../personagens/atividades.js';
import { som } from './som-cidade.js';

const M04 = 'AV_M04_EncherHidria', M05 = 'AV_M05_AndarComHidria_Loop', M05B = 'AV_M05B_DepositarHidria';
const BANCO = [48.6, 25.2], ALTURA_BANCO = .55, NO_BANCO = .43, RUMO_BANCO = 0;   // o banco fica à direita da porta do sobrado
const ROTA = [[48, 23.6], [8, 23]];   // da porta do sobrado à bica (rua livre de quarteirões na Planta C)
export const AGUA_CENA = { emCasa: false, f: null, estado: 'descanso', t: 0, ciclos: 0, hidria: null, pronto: false };
const Q = AGUA_CENA;
let bica, fio, yFonte = 0, yBanco = 0, inicio, encher, IDA, VOLTA;

export function construirAguaCena(scene) {
  if (!ATIVIDADES_AV) return;
  const f = Q.f = criarFigura({ dress: true, tunic: 0x8c6c4e, veil: 0x9a8566, skin: 0xb98a63, hair: 0x241a12 });
  f.g.name = 'água · moradora'; variar(f, 'agua'); f.g.scale.setScalar(.96); f.g.visible = false;
  const fonte = LOC.fountain, xE = fonte.x + FP.fountain.width / 2, zb = fonte.z + .9;
  bica = new THREE.Group(); bica.name = 'fonte · bica de fora'; Q.grupo = new THREE.Group(); Q.grupo.name = 'água de casa'; scene.add(bica, Q.grupo, f.g);
  yFonte = groundY(xE + .7, zb); yBanco = groundY(...BANCO);
  const pedra = new THREE.MeshLambertMaterial({ color: 0xcdbd99 }), caixa = (w, h, d, x, y, z, m = pedra) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  bica.add(caixa(.55, .1, .7, xE + .3, yFonte + .03, zb));   // laje que recebe o que respinga
  fio = new THREE.Mesh(new THREE.CylinderGeometry(.022, .034, 1, 8).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xcfeaf2, transparent: true, opacity: .75 }));
  fio.position.set(xE + .24, yFonte + 1.58, zb); bica.add(fio);
  const bronze = new THREE.MeshLambertMaterial({ color: 0x8c6a3c, emissive: 0x140e06 });   // cano curto de bronze saindo de uma roseta
  const roseta = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .04, 12).rotateZ(Math.PI / 2), bronze); roseta.position.set(xE + .02, yFonte + 1.6, zb);
  const cano = new THREE.Mesh(new THREE.CylinderGeometry(.035, .042, .24, 10).rotateZ(Math.PI / 2), bronze); cano.position.set(xE + .14, yFonte + 1.6, zb);
  bica.add(roseta, cano);
  Q.grupo.add(caixa(.5, ALTURA_BANCO, .42, BANCO[0], yBanco + ALTURA_BANCO / 2, BANCO[1]));
  addOBB(BANCO[0], BANCO[1], .25, .21, 0, 'agua-banco', [-1e9, yBanco + .9]);
  encher = [xE + .24 + .46, zb];   // a boca da hídria fica sob o fio
  inicio = [BANCO[0] - Math.sin(RUMO_BANCO) * NO_BANCO, BANCO[1] - Math.cos(RUMO_BANCO) * NO_BANCO];
  A.por(f, inicio[0], inicio[1], RUMO_BANCO);
  IDA = [...ROTA, encher]; VOLTA = [...ROTA].reverse().concat([inicio]);
  carregarGLBLocal('modelos/sitio/sitio.glb').then(gl => {
    const h = gl.scene.children.find(o => /^Hidria/.test(o.name)).clone(true); h.name = 'água · hídria'; corrigirMateriais(h); Q.hidria = h; Q.grupo.add(h); noBanco(); Q.pronto = true;
  }).catch(e => console.warn('Hídria indisponível:', e && e.message));
}
Q.banco = BANCO; Q.devolver = () => noBanco();
function noBanco() { Q.hidria.position.set(BANCO[0], yBanco + ALTURA_BANCO, BANCO[1]); Q.hidria.rotation.set(0, 0, 0); Q.hidria.scale.setScalar(1); }
function reiniciar() { Q.estado = 'descanso'; Q.t = 0; A.soltar(Q.f); A.por(Q.f, inicio[0], inicio[1], RUMO_BANCO); noBanco(); fio.scale.y = 1.5; }
function ir(pontos, estado) { Q.rota = pontos; Q.f.k = 0; Q.estado = estado; }

export function atualizarAguaCena(dt) {
  if (!Q.f || !Q.pronto) return;
  const f = Q.f, d = Math.min(Math.hypot(P.x - f.x, P.z - f.z), Math.hypot(P.x - BANCO[0], P.z - BANCO[1]), Math.hypot(P.x - encher[0], P.z - encher[1]));
  const fase = faseDoDia(), saiDeCasa = fase !== 'noite';
  bica.visible = Math.hypot(P.x - encher[0], P.z - encher[1]) < 110; Q.grupo.visible = d < 60; f.g.visible = saiDeCasa && Math.hypot(P.x - f.x, P.z - f.z) < 55;
  if (d > 75 || !saiDeCasa) { if (Q.estado !== 'descanso' || Q.t) reiniciar(); removerColisores('agua:gente'); return; }
  fio.scale.y = 1.5;
  if (d > 55) return;
  A.carregarAtividade('AGUA');
  if (!A.pronta(f) || !A.AV.clipes[M04]) return;
  let v = 0, clipe = null, t = 0;
  const andar = vel => { v = A.seguir(f, Q.rota, dt, vel); Q.t += v ? dt * Math.max(.4, v / 1.2) : 0; clipe = v ? M05 : M05B; t = v ? Q.t : 0; };

  if (Q.estado === 'descanso') { if (!Q.emCasa) Q.t += dt; A.virarPara(f, RUMO_BANCO, dt); if (Q.t > 8) { Q.estado = 'pegar'; Q.t = 0; } }   // emCasa: a hídria está lá dentro
  else if (Q.estado === 'pegar') {   // o mesmo movimento de depositar, de trás para a frente
    Q.t += dt; clipe = M05B; t = Math.max(0, A.duracao(M05B) - Q.t); A.virarPara(f, RUMO_BANCO, dt);
    if (Q.t >= A.duracao(M05B)) { ir(IDA, 'ida'); Q.t = 0; }
  } else if (Q.estado === 'ida') { andar(1.1); if (f.chegou) Q.estado = 'encostar'; }
  else if (Q.estado === 'encostar') { clipe = M05B; t = 0; if (A.virarPara(f, -Math.PI / 2, dt)) { Q.estado = 'encher'; Q.t = 0; som.evento('agua', f, 'fonte'); } }
  else if (Q.estado === 'encher') {
    Q.t += dt; clipe = M04; t = Q.t; if (Q.t >= A.marca(M04, 'iniciar_agua') && Q.t < A.marca(M04, 'encerrar_agua')) fio.scale.y = .26;
    if (Q.t >= A.duracao(M04)) { ir(VOLTA, 'volta'); Q.t = 0; }
  } else if (Q.estado === 'volta') { andar(.95); if (f.chegou) Q.estado = 'chegar'; }
  else if (Q.estado === 'chegar') { clipe = M05B; t = 0; if (A.virarPara(f, RUMO_BANCO, dt)) { Q.estado = 'depor'; Q.t = 0; } }
  else if (Q.estado === 'depor') {
    Q.t += dt; clipe = M05B; t = Q.t;
    if (Q.t >= A.duracao(M05B)) { A.segurar(Q.hidria, f, M05B, 'hidria', t); Q.estado = 'descanso'; Q.t = .001; Q.ciclos++; clipe = null; }
  }
  if (clipe) { A.posar(f, clipe, t); A.segurar(Q.hidria, f, clipe, 'hidria', t); } else A.soltar(f);
  removerColisores('agua:gente'); if (!v) addCirc(f.x, f.z, .24, 'agua:gente');
  if (f.g.visible) { f.anim(dt, v); permitirCorte(f); }
}
