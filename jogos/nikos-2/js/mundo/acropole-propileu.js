// Propileus reconstruídos (D-103). Modelo e medidas: docs/modelagem/propileu.py (mudou lá, mude aqui).
// colisoesPropileu: paredes, colunas, alas e pisos que acompanham o que se vê. trocarPropileu: põe o modelo; se o GLB falhar, chama a representação antiga.
import { carregarGLBLocal } from '../motor/assets.js';
import { OCLUSORES, addOBB, addCirc, addPisoOBB } from './colisao.js';

const ZC = 77, XO = 17.6, XO_S = 20.6, XW = 22.4, XD = 27.6, XE = 31.6, MEIA = 6.6, ALA_N = 6.2, ALA_S = 2.9, R = .6;
const S = (MEIA - .25 - R) / 2.75, G = 1.5 * S;          // intervalo entre colunas; o do meio é mais largo
const FOLGA = .25;                                       // entre as colunas Nikos passa de lado
const caixa = (x0, x1, z0, z1, tag) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, tag);
const piso = (x0, x1, z0, z1, y) => addPisoOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y);

export function colisoesPropileu(Y) {
  caixa(XO, XW + 1.6, ZC - MEIA - ALA_N, ZC - MEIA, 'propylaea_n');     // ala norte
  caixa(XO_S, XW + 1.6, ZC + MEIA, ZC + MEIA + ALA_S, 'propylaea_s');   // ala sul
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) for (const x of [XW, XE]) addCirc(x, ZC + k * (G / 2 + i * S), R, 'propylaea_col', null, FOLGA);   // 6 + 6 dóricas
    for (let i = 0; i < 3; i++) addCirc(XW + 1.2 + (XD - .9 - XW - 1.2) * i / 2, ZC + k * (G / 2 + .05), .42, 'propylaea_col', null, FOLGA);   // 3 + 3 jônicas
    const za = ZC + k * (MEIA - .5), zb = ZC + k * MEIA;
    caixa(XW + 1.3, XE - 1.3, Math.min(za, zb), Math.max(za, zb), 'propylaea_parede');
  }
  // parede das cinco portas: os vãos de passar têm um pouco de folga para Nikos não enroscar no batente
  const vaos = [[0, G - 2 * R]];
  for (const k of [-1, 1]) vaos.push([k * (G / 2 + S * .5), 1.7], [k * (G / 2 + S * 1.5), 1.7]);
  vaos.sort((a, b) => a[0] - b[0]);
  let z = ZC - MEIA;
  for (const [c, w] of vaos) { caixa(XD - .28, XD + .28, z, ZC + c - w / 2, 'propylaea_parede'); z = ZC + c + w / 2; }
  caixa(XD - .28, XD + .28, z, ZC + MEIA, 'propylaea_parede');
  // o embasamento do lado sudoeste fica acima do chão: ninguém entra por baixo dele
  caixa(21.6, XW, ZC + G / 2 - R * .6, ZC + MEIA, 'propylaea_base');
  // pisos: os lados do salão são mais altos que a passagem do meio, com um degrau; depois, os degraus de fora
  const fora = G / 2 - R * .6, M = MEIA + .4;
  for (const k of [-1, 1]) {
    const faixa = (a, b, h, d = -R) => piso(XW + d, XE - d, Math.min(ZC + k * a, ZC + k * b), Math.max(ZC + k * a, ZC + k * b), Y + h);
    faixa(fora, M, .48); faixa(fora - .26, fora, .24, R + .2);
  }
  [.9, .6, .3].forEach((d, i) => {
    const h = Y + .16 * (i + 1);
    piso(XE - R - .2, XE + d + R, ZC - MEIA - .4, ZC - fora, h); piso(XE - R - .2, XE + d + R, ZC + fora, ZC + MEIA + .4, h);
    piso(XW - d - R, XW + R + .2, ZC - MEIA - .4, ZC - fora, h);   // na fachada, só o lado norte (o chão é plano)
  });
}

export function trocarPropileu(scene, telhado, falhou) {
  return carregarGLBLocal('modelos/acropole/propileu.glb').then(gl => {
    const g = gl.scene.clone(true); g.name = 'Propileus';
    const pedra = new THREE.MeshLambertMaterial({ vertexColors: true }), coberta = pedra.clone();
    let teto = null;
    g.traverse(m => { if (!m.isMesh) return; if (/^Telhado/.test(m.name)) { m.material = coberta; teto = m; } else { m.material = pedra; OCLUSORES.push(m); } });
    scene.add(g);
    if (teto) telhado.mesh = teto;       // o telhado fica translúcido com Nikos embaixo (atualizarAcropole)
  }).catch(e => { console.warn('Propileus novos não carregaram; fica a versão anterior.', e && e.message); falhou(); });
}
