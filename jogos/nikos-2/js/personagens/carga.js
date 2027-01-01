// Uma pessoa busca um saco no chão, leva e deposita (D-207, com as animações M01, M02 e M03 da D-206). O saco está sempre num só
// lugar: no chão, nas mãos ou no destino. Quem usa chama iniciar() uma vez e passo(dt) a cada quadro.
import * as A from './atividades.js';
import { groundY } from '../mundo/colisao.js';

const M01 = 'AV_M01_ErguerSaco', M02 = 'AV_M02_AndarComSaco_Loop', M03 = 'AV_M03_DepositarSaco';
const PEGA = [-.0518, .54];   // lugar do saco no chão diante de quem o ergue ou deposita (contatos)
export const diantePonto = (x, z, rumo) => [x - (PEGA[0] * Math.cos(rumo) + PEGA[1] * Math.sin(rumo)), z - (-PEGA[0] * Math.sin(rumo) + PEGA[1] * Math.cos(rumo))];
export const prontaCarga = f => !!(f && f.animado && A.AV.clipes[M01] && A.AV.clipes[M02] && A.AV.clipes[M03]);

export function criarCarga(f, saco, { vel = 1.1, chao = groundY, som = null } = {}) {
  const C = { f, saco, estado: 'parado', t: 0, v: 0 };
  let de, ate, ida, volta, retorno;
  const noChao = ([x, z, rumo]) => { saco.position.set(x, chao(x, z) + .13, z); saco.rotation.set(0, rumo, 0); saco.scale.setScalar(1); saco.visible = true; };
  const andar = (pontos, v, dt) => { const r = A.seguir(f, pontos, dt, v); f.g.position.y = chao(f.x, f.z); return r; };
  const ir = estado => { C.estado = estado; C.t = 0; f.k = 0; };
  // o saco está em `de` [x, z, rumo de quem o ergue]; vai para `ate`; caminhos: até o saco, com ele nas mãos e de volta
  C.iniciar = (origem, destino, { ate: a = [], com = [], depois = [] } = {}) => {
    de = origem; ate = destino; ida = [...a, diantePonto(...de)]; volta = [...com, diantePonto(...ate)]; retorno = depois;
    noChao(de); ir('ida');
  };
  C.passo = dt => {
    let v = 0;
    if (C.estado === 'ida') { v = andar(ida, vel * 1.1, dt); if (f.chegou) ir('virar'); else A.soltar(f); }
    else if (C.estado === 'virar') { if (A.virarPara(f, de[2], dt)) ir('erguer'); }
    else if (C.estado === 'erguer') { C.t += dt; A.posar(f, M01, C.t); A.segurar(saco, f, M01, 'saco', C.t); if (C.t >= A.duracao(M01)) { if (som) som(f); ir('levar'); } }
    else if (C.estado === 'levar') {
      v = andar(volta, vel, dt); C.t += v ? dt * Math.max(.4, v / 1.2) : 0; const nome = v ? M02 : M03, t = v ? C.t : 0;
      A.posar(f, nome, t); A.segurar(saco, f, nome, 'saco', t); if (f.chegou) ir('encostar');
    } else if (C.estado === 'encostar') { A.posar(f, M03, 0); A.segurar(saco, f, M03, 'saco', 0); if (A.virarPara(f, ate[2], dt)) ir('depor'); }
    else if (C.estado === 'depor') {
      C.t += dt; A.posar(f, M03, C.t); A.segurar(saco, f, M03, 'saco', C.t);
      if (C.t >= A.duracao(M03)) { A.soltar(f); noChao(ate); if (som) som(f); ir(retorno.length ? 'voltar' : 'feito'); }
    } else if (C.estado === 'voltar') { v = andar(retorno, vel * 1.1, dt); if (f.chegou) ir('feito'); }
    return C.v = v;
  };
  C.entregue = () => C.estado === 'voltar' || C.estado === 'feito';
  C.cancelar = () => { A.soltar(f); if (C.estado === 'erguer' || C.estado === 'levar' || C.estado === 'encostar' || C.estado === 'depor') noChao(ate); C.estado = 'parado'; };
  return C;
}
