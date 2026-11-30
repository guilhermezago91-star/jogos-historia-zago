// Corpo animado das pessoas (Universal Animation Library, Quaternius): portado do Nikos original (index.html, "pessoas animadas").
// A figura procedural (figura.js) continua sendo a base: o corpo e as pernas dela são trocados por um esqueleto com
// animações (parado, falando, sentado, agachado); cabelo, véu, barba e túnica ficam presos aos ossos.
// Se o GLB ou o SkeletonUtils não carregarem, as pessoas ficam procedurais e nada quebra.
// Assets: ../nikos/modelos/pessoas/UAL1_leve.glb (D-004, só leitura), pelo cache de motor/assets.js.
import { carregarGLB } from '../motor/assets.js';
import { camera } from '../motor/cena.js';
import { FIGURAS } from './figura.js';

export const ESTADO = { total: 0, animadas: 0, pronto: false, erro: null };
const ANIM = {};
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);
const _pele = new Map();
const DIST_PERTO = 32;   // além disso, a animação atualiza só a cada 0,1 s (como no original)

function matPele(base, hex, junta) {
  const k = hex + '|' + junta; if (_pele.has(k)) return _pele.get(k);
  const m = base.clone(); m.skinning = true; m.color.setHex(hex); if (junta) m.color.multiplyScalar(.82); m.roughness = .62; m.metalness = 0;
  _pele.set(k, m); return m;
}
// vira o osso para que o filho aponte na direção dir (usado para os braços seguirem as poses da figura procedural)
function apontar(osso, filho, dir) {
  osso.getWorldPosition(_v1); filho.getWorldPosition(_v2); _v2.sub(_v1).normalize();
  _q1.setFromUnitVectors(_v2, dir); osso.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  osso.parent.getWorldQuaternion(_q3).invert(); osso.quaternion.copy(_q3.multiply(_q2)); osso.updateMatrixWorld(true);
}
function tocar(f, nome, fade = .3) {
  if (f.cur === nome) return; const clip = ANIM.clips[nome]; if (!clip) return;
  let a = f.actions[nome]; if (!a) { a = f.actions[nome] = f.mixer.clipAction(clip); a.time = Math.random() * clip.duration; }
  a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(1); a.fadeIn(fade).play();
  if (f.curA) f.curA.fadeOut(fade); f.cur = nome; f.curA = a;
}
function alturaPelve(clip) {
  const m = THREE.SkeletonUtils.clone(ANIM.base), mx = new THREE.AnimationMixer(m);
  mx.clipAction(ANIM.clips[clip]).play(); mx.update(.01); m.updateMatrixWorld(true);
  return m.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3()).y;
}
const visivel = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

function trocarCorpo(f) {
  if (f.animado) return; f.animado = true;
  const m = THREE.SkeletonUtils.clone(ANIM.base), ossos = {}, malhas = [];
  m.traverse(o => { if (o.isBone) ossos[o.name] = o; if (o.isSkinnedMesh) malhas.push(o); });
  for (const sk of malhas) {
    const mats = (Array.isArray(sk.material) ? sk.material : [sk.material]).map(mm => matPele(mm, f.skinHex, /Joint/i.test(mm.name)));
    sk.material = mats.length === 1 ? mats[0] : mats; sk.frustumCulled = false;
  }
  f.g.add(m); f.mixer = new THREE.AnimationMixer(m); f.actions = {}; f.man = m;
  tocar(f, 'Idle_Loop', 0); f.curA.time = 0; f.mixer.update(0); f.g.updateWorldMatrix(true, true);
  for (const h of f.headItems) ossos.Head.attach(h);
  for (const b of f.bodyItems) ossos.pelvis.attach(b);
  f.oldBody.forEach(o => { o.visible = false; }); f.legs.forEach(l => { l.visible = false; });
  // qual braço procedural (guia das poses) corresponde a qual osso
  const lp = f.g.worldToLocal(ossos.upperarm_l.getWorldPosition(new THREE.Vector3()));
  f.armBones = lp.x < 0 ? [[ossos.upperarm_l, ossos.lowerarm_l, ossos.hand_l], [ossos.upperarm_r, ossos.lowerarm_r, ossos.hand_r]]
                        : [[ossos.upperarm_r, ossos.lowerarm_r, ossos.hand_r], [ossos.upperarm_l, ossos.lowerarm_l, ossos.hand_l]];
  if (f.seated) m.position.y = .72 - ANIM.sitPelvis;
  if (f.kneel) m.position.y = .3;
  f.slow = 0;
  f.anim = (dt, speed) => {
    if (!visivel(f.g)) return;
    const e = f.g.matrixWorld.elements, d = Math.hypot(e[12] - camera.position.x, e[14] - camera.position.z);
    if (d > DIST_PERTO) { f.slow += dt; if (f.slow < .1) return; dt = f.slow; } f.slow = 0;
    const st = f.seated ? (f.gesture ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop') : f.kneel ? 'Crouch_Idle_Loop'
      : speed > .2 ? 'Walk_Loop' : (f.gesture ? 'Idle_Talking_Loop' : 'Idle_Loop');
    tocar(f, st);
    f.mixer.update(dt);
    // poses de tarefa (tecer, fiar, moer) mexem nos braços procedurais; os ossos seguem
    if (f.arms.some(a => Math.abs(a.rotation.x) > .3)) {
      f.g.updateMatrixWorld(true);
      f.arms.forEach((a, i) => {
        if (Math.abs(a.rotation.x) <= .3) return;
        a.getWorldQuaternion(_q1); const dir = _down.clone().applyQuaternion(_q1), [ua, la, ha] = f.armBones[i];
        apontar(ua, la, dir); apontar(la, ha, dir);
      });
    }
  };
}

// Carrega o GLB uma vez e troca o corpo das pessoas aos poucos (12 ms por quadro), para a tela não travar.
export async function animarPessoas() {
  try {
    if (!THREE.SkeletonUtils) throw new Error('SkeletonUtils ausente');
    const g = await carregarGLB('pessoas/UAL1_leve.glb');
    ANIM.base = g.scene; ANIM.clips = {}; g.animations.forEach(c => { ANIM.clips[c.name] = c; });
    ANIM.sitPelvis = alturaPelve('Sitting_Idle_Loop');
    const lista = FIGURAS.filter(f => !f.proprio); ESTADO.total = lista.length;
    let i = 0;
    await new Promise(res => {
      const passo = () => {
        const t = performance.now();
        while (i < lista.length && performance.now() - t < 12) {
          try { trocarCorpo(lista[i]); ESTADO.animadas++; } catch (e) { console.warn('Pessoa não animada', e); }
          i++;
        }
        if (i < lista.length) setTimeout(passo, 16); else res();   // setTimeout: continua mesmo com a aba em segundo plano
      };
      passo();
    });
  } catch (e) { ESTADO.erro = String(e.message || e); console.warn('Pessoas animadas indisponíveis; ficam procedurais:', ESTADO.erro); }
  ESTADO.pronto = true;
}
