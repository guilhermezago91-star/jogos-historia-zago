// D-210. As poses: as mãos vão até um alvo (joelho, queixo, boca...), por isso não ficam soltas no ar.
import { pos } from './base.js';
import { apontar } from '../../../js/personagens/animado.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CIMA = V(0, 1, 0);
function girar(osso, eixo, ang) {
  osso.updateMatrixWorld(true);
  const w = osso.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(eixo, ang));
  osso.quaternion.copy(osso.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); osso.updateMatrixWorld(true);
}
// braço com dois ossos: leva o pulso até o alvo, com o cotovelo para o lado do "polo"
function alcancar(o, s, alvo, polo) {
  const S = pos(o['upperarm_' + s]), E0 = pos(o['lowerarm_' + s]), a = S.distanceTo(E0), b = E0.distanceTo(pos(o['hand_' + s]));
  const d = alvo.clone().sub(S), n = d.clone().normalize(), L = Math.max(Math.abs(a - b) + .02, Math.min(a + b - .004, d.length()));
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
  const p = polo.clone().addScaledVector(n, -polo.dot(n)).normalize();
  const E = S.clone().addScaledVector(n, x).addScaledVector(p, h);
  apontar(o['upperarm_' + s], o['lowerarm_' + s], E.clone().sub(S).normalize());
  apontar(o['lowerarm_' + s], o['hand_' + s], S.clone().addScaledVector(n, L).sub(E).normalize());
}
// cada mão: (c) => [alvo, polo, direção dos dedos opcional]. c.em(base, frente, fora, cima) monta o ponto.
const M = {
  joelho: c => [c.em(c.K.clone().lerp(c.H, .16), 0, 0, .085), c.em(V(), -.2, 1, -.3), c.em(V(), .7, 0, -.7)],
  colo: c => [c.em(c.pelve, .22, .05, .09), c.em(V(), -.3, 1, -.2), c.em(V(), .8, -.4, -.3)],
  cruzE: c => [c.em(c.peito, .19, -.12, -.02), c.em(V(), 0, 1, -.7)],
  cruzD: c => [c.em(c.peito, .21, -.12, .05), c.em(V(), 0, 1, -.7)],
  apoioCotovelo: c => [c.em(c.peito, .17, -.08, -.12), c.em(V(), -.2, 1, -.5)],
  queixo: c => [c.em(c.cab, .10, -.01, -.07), c.em(V(), .5, .5, -1)],
  boca: c => [c.em(c.cab, .12, .09, -.03), c.em(V(), -.2, 1, -.5)],
  orelha: c => [c.em(c.cab, .03, .13, .02), c.em(V(), .1, 1, -.4)],
  atras: c => { const a = c.em(c.pelve, -.30, .24, 0); a.y = c.chao + .06; return [a, c.em(V(), -1, .3, 0), c.em(V(), -.5, .5, -.6)]; },
  alto: c => [c.em(c.S, .10, .06, .52), c.em(V(), .3, 1, 0)],
  meio: c => [c.em(c.S, .24, .16, .24), c.em(V(), 0, 1, -.5)],
  palmaA: c => [c.em(c.peito, .31, .15, .05), c.em(V(), -.2, 1, -.6)],
  palmaB: c => [c.em(c.peito, .31, .005, .05), c.em(V(), -.2, 1, -.6)],
  negaA: c => [c.em(c.S, .30, .20, .04), c.em(V(), -.2, 1, -.8)],
  negaB: c => [c.em(c.S, .32, -.06, .04), c.em(V(), -.2, 1, -.8)],
  aponta: c => [c.em(c.S, .58, 0, .10), c.em(V(), 0, 1, -.5)],
  falaA: c => [c.em(c.S, .34, .17, -.06), c.em(V(), -.2, 1, -.6)],
  falaB: c => [c.em(c.S, .27, .04, -.24), c.em(V(), -.2, 1, -.6)],
  abertoA: c => [c.em(c.S, .20, .40, .02), c.em(V(), -.4, .4, -1)],
  abertoB: c => [c.em(c.S, .24, .34, .24), c.em(V(), -.4, .6, -1)],
  solto: c => [c.em(c.S, .04, .09, -.52), c.em(V(), -1, .6, 0)]
};
// tr = tronco para a frente; lat = tronco para o lado (+ = esquerda); ca = cabeça (+ = baixa); e/d = mão esquerda/direita
export const POSES = {
  ouvir:    { tr: .10, e: 'joelho', d: 'joelho' },
  colo:     { tr: .06, e: 'colo', d: 'colo' },
  cruzar:   { tr: .02, e: 'cruzE', d: 'cruzD' },
  pensar:   { tr: .16, ca: .06, e: 'apoioCotovelo', d: 'queixo' },
  atras:    { tr: -.26, e: 'atras', d: 'atras' },
  orelha:   { tr: .24, e: 'joelho', d: 'orelha' },
  falaA:    { tr: .10, e: 'joelho', d: 'falaA' },
  falaB:    { tr: .10, e: 'falaB', d: 'falaB' },
  grito:    { tr: .30, ca: -.16, e: 'joelho', d: 'boca' },
  punhoA:   { tr: .14, ca: -.12, e: 'joelho', d: 'alto' },
  punhoB:   { tr: .18, ca: -.08, e: 'joelho', d: 'meio' },
  palmaA:   { tr: .12, e: 'palmaA', d: 'palmaA' },
  palmaB:   { tr: .12, e: 'palmaB', d: 'palmaB' },
  negaA:    { tr: .06, e: 'joelho', d: 'negaA' },
  negaB:    { tr: .06, e: 'joelho', d: 'negaB' },
  aponta:   { tr: .20, e: 'joelho', d: 'aponta' },
  cochE:    { tr: .14, lat: .34, e: 'joelho', d: 'boca' },
  cochD:    { tr: .14, lat: -.34, e: 'boca', d: 'joelho' },
  agacha:   { tr: .52, corpo: 'agachado', e: 'joelho', d: 'joelho' },
  pe:       { tr: .02, corpo: 'pe', e: 'solto', d: 'solto' },
  pePunhoA: { tr: .08, ca: -.14, corpo: 'pe', e: 'solto', d: 'alto' },
  pePunhoB: { tr: .14, ca: -.08, corpo: 'pe', e: 'solto', d: 'meio' },
  peAbreA:  { tr: .10, ca: -.08, corpo: 'pe', e: 'abertoA', d: 'abertoA' },
  peAbreB:  { tr: .02, ca: -.12, corpo: 'pe', e: 'abertoB', d: 'abertoB' },
  peFala:   { tr: .06, corpo: 'pe', e: 'solto', d: 'falaA' },
  voto:     { tr: .06, e: 'alto', d: 'joelho' }
};
export const NOMES = Object.keys(POSES);
const PE = { agachado: [[.20, -.18, 1], [.06, -.94, -.34]], pe: [[.07, -1, .03], [.05, -1, -.03]] };

// põe a figura na pose; devolve true se ela está de pé ou agachada. "guarda" traz os ossos e o lugar sentado.
export function aplicar(f, nome, guarda, chao) {
  const P = POSES[nome], o = f.ossos;
  for (const [b, q, p] of guarda.ossos) { b.quaternion.copy(q); b.position.copy(p); }
  f.g.position.copy(guarda.lugar); f.g.updateMatrixWorld(true);
  const q = f.g.getWorldQuaternion(new THREE.Quaternion()), inv = q.clone().invert();
  const F = V(0, 0, 1).applyQuaternion(q), X = V(1, 0, 0).applyQuaternion(q);
  const ladoDe = s => Math.sign(pos(o['upperarm_' + s]).sub(pos(f.g)).applyQuaternion(inv).x) || 1;
  if (P.corpo) {
    const onde = pos(o.pelvis);
    for (const s of ['l', 'r']) {
      const l = ladoDe(s), dir = d => V(d[0] * l, d[1], d[2]).normalize().applyQuaternion(q), pe = o['foot_' + s], qp = pe.getWorldQuaternion(new THREE.Quaternion());
      apontar(o['thigh_' + s], o['calf_' + s], dir(PE[P.corpo][0])); apontar(o['calf_' + s], pe, dir(PE[P.corpo][1]));
      pe.quaternion.copy(pe.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qp)); pe.updateMatrixWorld(true);
    }
    f.g.updateMatrixWorld(true);
    const agora = pos(o.pelvis), alvo = onde.addScaledVector(F, P.corpo === 'pe' ? .14 : .08);
    f.g.position.x += alvo.x - agora.x; f.g.position.z += alvo.z - agora.z; f.g.updateMatrixWorld(true);
    f.g.position.y += chao + .085 - Math.min(pos(o.foot_l).y, pos(o.foot_r).y); f.g.updateMatrixWorld(true);
  }
  // o tronco sentado já vem inclinado da pose de base; aqui entra a diferença
  girar(o.spine_01, X, P.tr * .5); girar(o.spine_02, X, P.tr * .5);
  if (P.lat) { girar(o.spine_01, F, -P.lat * .5); girar(o.spine_02, F, -P.lat * .5); }
  girar(o.Head, X, -P.tr * .7 + (P.ca || 0)); if (P.lat) girar(o.Head, F, P.lat * .4);
  for (const s of ['l', 'r']) {
    const l = ladoDe(s), fora = X.clone().multiplyScalar(l);
    const c = {
      chao, pelve: pos(o.pelvis), peito: pos(o.spine_02), cab: pos(o.Head).addScaledVector(CIMA, .07), S: pos(o['upperarm_' + s]),
      H: pos(o['thigh_' + s]), K: pos(o['calf_' + s]),
      em: (base, frente, lado, cima) => base.clone().addScaledVector(F, frente).addScaledVector(fora, lado).addScaledVector(CIMA, cima)
    };
    const [alvo, polo, dedos] = M[l > 0 ? P.e : P.d](c);   // l > 0 = lado esquerdo da pessoa
    alcancar(o, s, alvo, polo);
    const mao = o['hand_' + s], dedo = o['middle_01_' + s];
    if (dedos && dedo) apontar(mao, dedo, dedos.normalize());
  }
  f.g.updateMatrixWorld(true);
  return !!P.corpo;
}
