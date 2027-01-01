// Recepção da carga na cidade (D-206, etapa A): os sacos que a carroça do sítio descarrega junto do portão norte são buscados
// por um carregador, um de cada vez, e postos do lado de dentro. Cada saco existe num só lugar: no chão da estrada, nas mãos
// ou no depósito. Quem se afasta encontra, na volta, os sacos já guardados.
import { variar, usar } from '../personagens/variantes.js';
import { ATIVIDADES_AV } from '../config.js';
import { P } from '../estado.js';
import { addCirc, removerColisores, groundY } from './colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { faseDoDia } from './oficina.js';
import * as A from '../personagens/atividades.js';

const M01 = 'AV_M01_ErguerSaco', M02 = 'AV_M02_AndarComSaco_Loop', M03 = 'AV_M03_DepositarSaco';
const PEGA = [-.0518, .54];   // lugar do saco no chão diante de quem o ergue ou deposita (contatos)
const CENTRO = [6, -175], ESPERA = [5.8, -164.4, Math.PI];   // do lado de dentro do portão, encostado no quarteirão
const CAMINHO = [[6, -165.6], [3, -169], [5, -181.5], [12.5, -185.8]];   // do depósito até perto do descarregamento
const DEPOSITO = [0, 1, 2, 3, 4, 5].map(i => [8 + i * .8, -163.75]), RUMO_DEP = 0;   // seis vagas em fileira junto à parede
export const RECEPCAO = { f: null, estado: 'espera', t: 0, alvo: null, noChao: [], guardados: [], naMao: null, grupo: null, entregas: 0 };
const R = RECEPCAO;
const diantePonto = (x, z, rumo) => [x - (PEGA[0] * Math.cos(rumo) + PEGA[1] * Math.sin(rumo)), z - (-PEGA[0] * Math.sin(rumo) + PEGA[1] * Math.cos(rumo))];

export function construirRecepcao(scene) {
  if (!ATIVIDADES_AV) return;
  const f = R.f = criarFigura({ short: true, tunic: 0x9a8a68, skin: 0xa87650, hair: 0x241a12 });   // criada já aqui, para animarPessoas() encontrá-la
  f.g.name = 'recepção · carregador'; variar(f, 'carregador'); usar(f, 'corda', 'pelvis', [.2, -.02, .06], [0, 1.2, 0]); f.g.visible = false; A.por(f, ESPERA[0], ESPERA[1], ESPERA[2]);
  R.grupo = new THREE.Group(); R.grupo.name = 'recepção da carga'; scene.add(R.grupo, f.g); barrarGente(true);
}
function barrarGente(sim) { removerColisores('recepcao:gente'); if (sim) addCirc(R.f.x, R.f.z, .26, 'recepcao:gente'); }
function barrarSacos() { removerColisores('recepcao:saco'); for (const s of R.guardados) addCirc(s.x, s.z, .3, 'recepcao:saco', [-Infinity, s.s.position.y + .3]); }
function porNoChao(saco, x, z, rumo) { saco.s.position.set(x, groundY(x, z) + .13, z); saco.s.rotation.set(0, rumo, 0); saco.x = x; saco.z = z; saco.r = rumo; }

// o sítio avisa: sacos descarregados nestes pontos [[x, z], ...]
export function receber(modelo, pontos) {
  if (!R.grupo) return;
  const fim = CAMINHO[CAMINHO.length - 1];
  for (const [x, z] of pontos) {
    const s = modelo.clone(true); s.name = 'recepção · saco'; s.visible = true; R.grupo.add(s);
    const saco = { s }; porNoChao(saco, x, z, Math.atan2(x - fim[0], z - fim[1])); R.noChao.push(saco);
  }
  R.entregas++;
}
function guardar(saco) {   // põe o saco na próxima vaga do depósito
  const [x, z] = DEPOSITO[R.guardados.length]; porNoChao(saco, x, z, RUMO_DEP); R.guardados.push(saco);
}
function esvaziar() { for (const s of R.guardados) R.grupo.remove(s.s); R.guardados = []; barrarSacos(); }
function voltarAoPosto() { const f = R.f; R.estado = 'espera'; R.alvo = null; A.soltar(f); A.por(f, ESPERA[0], ESPERA[1], ESPERA[2]); barrarGente(true); }
// ninguém está vendo: o que faltava levar já aparece guardado
function concluir() {
  const resto = [R.naMao, ...R.noChao].filter(Boolean); R.naMao = null; R.noChao = [];
  for (const s of resto) { if (R.guardados.length >= DEPOSITO.length) esvaziar(); guardar(s); }
  barrarSacos(); if (R.estado !== 'espera') voltarAoPosto();
}

function ir(pontos, estado) { R.f.k = 0; R.rota = pontos; R.estado = estado; barrarGente(false); }
function buscar() { const s = R.alvo = R.noChao[0]; ir([...CAMINHO, diantePonto(s.x, s.z, s.r)], 'ida'); }

export function atualizarRecepcao(dt) {
  if (!R.f) return;
  const f = R.f, d = Math.hypot(P.x - CENTRO[0], P.z - CENTRO[1]), fase = faseDoDia(), acordado = fase !== 'noite';
  R.grupo.visible = d < 90; f.g.visible = acordado && Math.hypot(P.x - f.x, P.z - f.z) < 60;
  if (d > 100) { if (R.noChao.length || R.naMao) concluir(); return; }
  if (d < 75) A.carregarAtividade('CARGAS');
  if (!A.pronta(f) || !A.AV.clipes[M01]) return;
  let v = 0;
  if (R.estado === 'espera') {
    if (R.guardados.length >= DEPOSITO.length && R.noChao.length && A.foraDaVista(10, -163.8)) esvaziar();
    if (R.noChao.length && R.guardados.length < DEPOSITO.length && (fase === 'dia' || fase === 'amanhecer')) { R.naMao = null; buscar(); }
  } else if (R.estado === 'ida') {
    v = A.seguir(f, R.rota, dt, 1.25); if (f.chegou) R.estado = 'virar';
  } else if (R.estado === 'virar') {
    if (A.virarPara(f, R.alvo.r, dt)) { R.estado = 'erguer'; R.t = 0; }
  } else if (R.estado === 'erguer') {
    R.t += dt; A.posar(f, M01, R.t); A.segurar(R.alvo.s, f, M01, 'saco', R.t);
    if (R.t >= A.duracao(M01)) {
      R.naMao = R.noChao.shift(); R.t = 0;
      const [x, z] = DEPOSITO[R.guardados.length], fim = diantePonto(x, z, RUMO_DEP); ir([...CAMINHO.slice().reverse(), [fim[0], fim[1] - .9], fim], 'volta');
    }
  } else if (R.estado === 'volta' || R.estado === 'encostar') {
    if (R.estado === 'volta') { v = A.seguir(f, R.rota, dt, 1.1); if (f.chegou) R.estado = 'encostar'; }
    const pronto = R.estado === 'encostar' && A.virarPara(f, RUMO_DEP, dt), nome = v ? M02 : M03;
    R.t += v ? dt * Math.max(.4, v / 1.2) : 0; const t = v ? R.t : 0;
    A.posar(f, nome, t); A.segurar(R.naMao.s, f, nome, 'saco', t);
    if (pronto) { R.estado = 'depor'; R.t = 0; }
  } else if (R.estado === 'depor') {
    R.t += dt; A.posar(f, M03, R.t); A.segurar(R.naMao.s, f, M03, 'saco', R.t);
    if (R.t >= A.duracao(M03)) {
      guardar(R.naMao); R.naMao = null; barrarSacos(); A.soltar(f);
      if (R.noChao.length && R.guardados.length < DEPOSITO.length) buscar(); else ir([[ESPERA[0], ESPERA[1]]], 'retorna');
    }
  } else if (R.estado === 'retorna') {
    v = A.seguir(f, R.rota, dt, 1.2); if (f.chegou) voltarAoPosto();
  }
  if (R.estado === 'espera') A.virarPara(f, ESPERA[2], dt);
  if (f.g.visible) { f.anim(dt, v); permitirCorte(f); }
}
