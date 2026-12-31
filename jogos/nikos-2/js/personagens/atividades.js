// Biblioteca de animações "Atenas Viva" (M01–M10, D-206): carrega sob demanda, toca no esqueleto que a pessoa já tem (animado.js),
// põe os objetos nas mãos pelos dados de contato e tem o passo de quem anda por um caminho. ?atividades=antigas volta ao jeito anterior.
// Arquivos em modelos/atenas-viva/: cinco GLBs só com o movimento (sem corpo), os contatos (medidas na pessoa: +x esquerda, +y cima, +z frente).
import { carregarGLBLocal } from '../motor/assets.js';
import { camera } from '../motor/cena.js';
import { P } from '../estado.js';
import { groundY } from '../mundo/colisao.js';

const PASTA = 'modelos/atenas-viva/';
export const AV = { clipes: {}, grupos: {} };
let contatos = null;
const lerContatos = () => contatos || (contatos = fetch(PASTA + 'contatos.json').then(r => { if (!r.ok) throw new Error('contatos: HTTP ' + r.status); return r.json(); }).catch(e => { contatos = null; throw e; }));

// grupo: 'CARGAS' | 'AGUA' | 'OFICIOS' | 'EDUCACAO' | 'RITOS'. Devolve true quando pronto; falha não quebra nada (a cena fica sem a atividade).
export function carregarAtividade(grupo) {
  return AV.grupos[grupo] || (AV.grupos[grupo] = Promise.all([carregarGLBLocal(PASTA + 'AV-' + grupo + '-ANIMACOES.glb'), lerContatos()]).then(([g, c]) => {
    for (const clipe of g.animations) if (c.clips[clipe.name]) AV.clipes[clipe.name] = { clipe, ...c.clips[clipe.name] };
    return true;
  }).catch(e => { console.warn('Animações ' + grupo + ' indisponíveis:', e && e.message); return false; }));
}
export const duracao = nome => AV.clipes[nome].dur;
export const marca = (nome, evento) => AV.clipes[nome].ev[evento] / 24;   // segundo em que o objeto troca de mãos
export const pronta = (...fs) => fs.every(f => f.animado);

// a pessoa passa a fazer o movimento `nome` no instante t (segundos). Chamar a cada quadro, antes de f.anim
export function posar(f, nome, t) {
  const A = AV.clipes[nome]; if (!A || !f.animado) return false;
  (f.clipesProprios || (f.clipesProprios = {}))[nome] = A.clipe;
  f.forceAnim = nome; f.tempoAV = A.loop ? t % A.dur : Math.min(t, A.dur);
  f.arms[0].rotation.set(0, 0, -.07); f.arms[1].rotation.set(0, 0, .07);   // a pose de braço do boneco não mistura com o movimento
  return true;
}
export function soltar(f) { f.forceAnim = null; f.tempoAV = null; }

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _s = new THREE.Quaternion();
// objeto `id` no lugar que o movimento pede no instante t. O objeto tem de estar num grupo parado na origem (a cena ou um grupo dela).
export function segurar(obj, f, nome, id, t) {
  const A = AV.clipes[nome]; if (!A) return;
  const L = A.obj[id], k = Math.max(0, (A.loop ? t % A.dur : Math.min(t, A.dur)) * 24), i = Math.min(L.length - 1, Math.floor(k)), j = Math.min(L.length - 1, i + 1), u = Math.min(1, k - i);
  _a.fromArray(L[i]).lerp(_b.fromArray(L[j]), u);
  _a.y += f.man ? f.man.position.y : 0;
  f.g.updateWorldMatrix(true, false);
  obj.position.copy(f.g.localToWorld(_a));
  f.g.getWorldQuaternion(_q);
  if (L[i].length > 3) { _r.fromArray(L[i], 3).slerp(_s.fromArray(L[j], 3), u); _q.multiply(_r); }
  obj.quaternion.copy(_q);
  obj.scale.setScalar((L[i][7] || 1) * f.g.scale.x);
}
// ponto do mundo diante da pessoa (x para a esquerda dela, z para a frente), na altura y acima dos pés
export const diante = (f, x, y, z, v = new THREE.Vector3()) => { f.g.updateWorldMatrix(true, false); return f.g.localToWorld(v.set(x, y, z)); };

export function por(f, x, z, rumo, y = groundY(x, z)) { f.x = x; f.z = z; f.g.position.set(x, y, z); if (rumo !== undefined) f.g.rotation.y = rumo; }
export function virarPara(f, rumo, dt) { const d = Math.atan2(Math.sin(rumo - f.g.rotation.y), Math.cos(rumo - f.g.rotation.y)); f.g.rotation.y += d * Math.min(1, dt * 7); return Math.abs(d) < .06; }
export const rumoPara = (f, x, z) => Math.atan2(x - f.x, z - f.z);
// anda pelos pontos [[x, z], ...]; espera se Nikos estiver na frente. f.k é o próximo ponto. Devolve a velocidade; f.chegou avisa o fim.
export function seguir(f, pontos, dt, vel) {
  f.chegou = f.k >= pontos.length; if (f.chegou) return 0;
  const [tx, tz] = pontos[f.k], dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  if (d < .06) { f.k++; f.chegou = f.k >= pontos.length; return f.chegou ? 0 : vel; }
  if (Math.hypot(P.x - f.x - dx / d * .7, P.z - f.z - dz / d * .7) < .8) return 0;
  const p = Math.min(d, vel * dt); virarPara(f, Math.atan2(dx, dz), dt);
  por(f, f.x + dx / d * p, f.z + dz / d * p);
  return vel;
}
// ninguém está vendo este ponto (longe ou fora da tela): só assim uma coisa pode sumir ou aparecer
const _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _e = new THREE.Sphere(new THREE.Vector3(), 2);
export function foraDaVista(x, z, longe = 30) {
  if (Math.hypot(P.x - x, P.z - z) > longe) return true;
  camera.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  _e.center.set(x, groundY(x, z) + 1, z); return !_f.intersectsSphere(_e) && Math.hypot(P.x - x, P.z - z) > 6;
}
