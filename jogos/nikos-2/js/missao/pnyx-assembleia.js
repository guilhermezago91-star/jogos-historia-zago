// Assembleia da Pnyx (Fase 8.2, D-053): UMA mecânica para três debates (config em pnyx-sicilia.js e pnyx-debates.js).
// Nikos vai para a vaga na multidão, ouve os oradores um a um na bema, vota levantando a mão, vê a multidão votar, as contagens e o resultado.
// Escolhas políticas não são "certas" nem "erradas". Do original (index.html, ASSEMBLY/vote): a votação em duas chamadas, as mãos da multidão e o placar.
import { aneisDaPnyx } from '../sistemas/marcadores.js';
import { P } from '../estado.js';
import { PNYX } from '../mundo/pnyx.js';
import { POVO, falar, levantarMaos } from '../mundo/pnyx-povo.js';
import { groundY } from '../mundo/colisao.js';
import { CAM, fixar, soltarFixo } from '../jogador/camera.js';
import { figuraNikos, virarPara } from '../jogador/nikos.js';
import { dlg, sequencia, aviso, fecharDialogo } from '../ui/dialogo.js';
import { prender, soltar } from './missao.js';
import { feito, marcarFeito, desmarcarFeito } from '../sistemas/descobertas.js';
import { SICILIA } from './pnyx-sicilia.js';
import { TRIGO, PONTE } from './pnyx-debates.js';

export const ASSEMBLEIA = { ms: 1, ativa: false, debate: null, contagem: null, escolha: null };   // ms: fator de tempo (os testes aceleram)
export const DEBATES = [SICILIA, TRIGO, PONTE];   // a Sicília é a narrativa principal; trigo e ponte são simulações (pnyx-debates.js)
let salvo = null, semente = 415;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
const esperar = ms => new Promise(r => setTimeout(r, ms * ASSEMBLEIA.ms));

function placar(opcoes, cont, total) {
  return '<p class="src">Placar do jogo · A decisão era pública. Os números abaixo vêm desta simulação.</p>' + opcoes.map((o, k) => `<div style="margin:4px 0"><span>${o.rotulo}</span> <b style="float:right">${cont[k] == null ? '…' : cont[k] + ' mãos'}</b><div style="height:9px;background:#3a2c20;border-radius:5px;overflow:hidden"><div style="height:100%;width:${cont[k] == null ? 0 : Math.round(100 * cont[k] / total)}%;background:${k ? '#8a5a3c' : '#c8693a'}"></div></div></div>`).join('');
}

export function abrirMenu() {
  if (ASSEMBLEIA.ativa) return;
  if (DEBATES.length === 1) return entrar(DEBATES[0]);
  prender(PNYX.bema.x, PNYX.bema.z, 1.8);
  dlg('Pnyx · assembleia', 'Qual reunião Nikos vai acompanhar?', '<p>A assembleia se reúne muitas vezes por ano, e cada dia tem um assunto. Escolha uma reunião. Pode voltar depois e acompanhar outra.</p>' + DEBATES.map(d => '<p><b>' + (d.principal ? '★ ' : '') + d.nome + '</b> <i>(' + (d.tipo === 'historico' ? 'fato histórico' : 'simulação') + ')</i>: ' + d.resumo + '</p>').join(''),
    [...DEBATES.map(d => ({ t: (d.principal ? '★ ' : '') + d.nome + (feito('assembleia_' + d.id) ? ' ✓' : ''), main: !!d.principal, f: () => entrar(d) })), { t: 'Voltar a passear', ghost: true, f: soltar }]);
}

// Câmeras da assembleia (estudo da Pnyx, 17/12/2026): a câmera comum, atrás de Nikos no meio da multidão, só mostrava cabeças vistas de cima.
// Orador: parada na encosta, sobre a primeira fileira, sem o anel do passeio, mirando o orador (Nikos fica atrás dela).
// Votação: passa para o lado da bema (o lado da estrada, sem público) e olha a encosta, onde as mãos se erguem.
const ponto = (lx, lz, dy) => { const [x, z] = PNYX.bema.L(lx, lz); return new THREE.Vector3(x, groundY(x, z) + dy, z); };
function camOrador(corte) { const T = PNYX.tribuna; fixar(ponto(1.1, 6.4, 2.25), new THREE.Vector3(T.x, T.y + .94, T.z), corte); }
function camVotacao(corte) { fixar(ponto(-9, 3, 3.4), ponto(3, 13, 1.1), corte); }

export function entrar(D) {
  const bm = PNYX.bema; salvo = { x: P.x, z: P.z, face: P.face };
  aneisDaPnyx(false);
  ASSEMBLEIA.ativa = true; ASSEMBLEIA.debate = D.id; ASSEMBLEIA.escolha = null; ASSEMBLEIA.contagem = null; semente = 415 + D.id.length * 7;
  P.x = POVO.vaga[0]; P.z = POVO.vaga[1]; P.y = groundY(P.x, P.z); virarPara(bm.x, bm.z); CAM.snap = true; prender(bm.x, bm.z, 1.8); camOrador(true);
  const f = p => () => { falar(p.fala || null); dlg(p.papel, p.quem, p.html); };
  const votar = () => { falar(D.voto.fala); dlg(D.voto.papel, D.voto.quem, D.voto.html, D.voto.opcoes.map((o, i) => ({ t: o.t, f: () => contar(D, i) }))); };
  // A primeira tela preserva o título de cada reunião. O rito é uma reconstrução.
  const abertura = () => {
    falar('arauto');
    const [x,z] = bm.L(-2.6,.53);
    fixar(ponto(-3.42, 2.03, 1.83),new THREE.Vector3(x,bm.y+1.7,z),false);
    dlg('Antes do debate · Reconstrução', 'Quem quer falar?',
      '<p>Antes de discutir os assuntos da cidade, os atenienses purificavam o espaço da reunião. Uma oferenda era levada ao redor da assembleia. Depois das preces, o arauto convidava os cidadãos a falar.</p>' +
      '<p class="src">Ésquines descreve o rito no século IV a.C. A disposição do jarro e da taça em 415 a.C. é uma hipótese do jogo.</p>');
  };
  const passos = D.passos.map(f);
  sequencia([passos[0], abertura, () => { camOrador(false); passos[1](); }, ...passos.slice(2), votar]);
}

async function contar(D, escolha) {
  fecharDialogo(); const V = D.voto, cs = POVO.cidadaos, n = cs.length, nik = figuraNikos();
  // cada cidadão fica de um lado (ou não levanta a mão: cerca de 4%); o placar sai das mãos
  const lado = cs.map(() => { if (rnd() < .04) return -1; const r = rnd(); let a = 0; for (let k = 0; k < V.opcoes.length; k++) { a += V.opcoes[k].pct; if (r < a) return k; } return V.opcoes.length - 1; });
  const cont = V.opcoes.map((_, k) => lado.filter(l => l === k).length), mostra = V.opcoes.map(() => null), espera = [{ t: 'Contando as mãos…', ghost: true, f: () => { } }];
  ASSEMBLEIA.escolha = escolha; ASSEMBLEIA.contagem = cont; camVotacao(false);
  for (let k = 0; k < V.opcoes.length; k++) {
    falar('arauto'); dlg('Votação dos cidadãos', 'O arauto chama: ' + V.opcoes[k].chamada, placar(V.opcoes, mostra, n), espera);
    await esperar(900); levantarMaos(lado.map(l => l === k)); if (nik) nik.raiseT = escolha === k ? 1 : 0;
    await esperar(2800); mostra[k] = cont[k]; dlg('Votação dos cidadãos', 'O arauto chama: ' + V.opcoes[k].chamada, placar(V.opcoes, mostra, n), espera);
    await esperar(1200); levantarMaos(null); if (nik) nik.raiseT = 0; await esperar(700);
  }
  // registro: o voto de Nikos (o último vale) e que a reunião foi acompanhada
  for (const o of V.opcoes) desmarcarFeito('voto_' + D.id + '_' + o.id);
  marcarFeito('voto_' + D.id + '_' + V.opcoes[escolha].id);
  if (marcarFeito('assembleia_' + D.id) && D.principal) aviso('🙋 Descoberta: Assembleia');
  if (D.principal) marcarFeito('assembleia');   // destrava a oferenda a Zeus na Ágora e o relato do jantar
  const venc = V.historico != null ? V.historico : cont.indexOf(Math.max(...cont)), R = D.resultado(escolha, venc, cont, V);
  falar(R.fala || null);
  const ult = D.depois[D.depois.length - 1];
  sequencia([() => dlg(R.papel, R.quem, placar(V.opcoes, cont, n) + R.html), ...D.depois.map(p => () => dlg(p.papel, p.quem, p.html, p === ult ? [{ t: 'Voltar à colina ▸', main: true, f: sair }] : undefined))]);
}

export function sair() {
  falar(null); levantarMaos(null); soltarFixo(); const nik = figuraNikos(); if (nik) nik.raiseT = 0;
  if (salvo) { P.x = salvo.x; P.z = salvo.z; P.face = salvo.face; P.y = groundY(P.x, P.z); CAM.snap = true; salvo = null; }
  aneisDaPnyx(true);
  ASSEMBLEIA.ativa = false; soltar();
}
