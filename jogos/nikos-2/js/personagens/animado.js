// Corpo animado das pessoas (Universal Animation Library, Quaternius): portado do Nikos original (index.html, "pessoas animadas").
// A figura procedural (figura.js) continua sendo a base: o corpo e as pernas dela são trocados por um esqueleto com
// animações (parado, falando, sentado, agachado); cabelo, véu, barba e túnica ficam presos aos ossos.
// Se o GLB ou o SkeletonUtils não carregarem, as pessoas ficam procedurais e nada quebra.
// Assets: ../nikos/modelos/pessoas/UAL1_leve.glb (D-004, só leitura), pelo cache de motor/assets.js.
import { carregarGLB, carregarGLBLocal } from '../motor/assets.js';
import { camera } from '../motor/cena.js';
import { FIGURAS } from './figura.js';

export const ESTADO = { total: 0, animadas: 0, pronto: false, erro: null };
const ANIM = {};
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);
const _pele = new Map();
const DIST_PERTO = 32;   // além disso, a animação atualiza só a cada 0,1 s (como no original)

function matPele(base, hex, junta, proprio) {
  const k = hex + '|' + junta; if (!proprio && _pele.has(k)) return _pele.get(k);
  const m = base.clone(); m.skinning = true; m.color.setHex(hex); if (junta) m.color.multiplyScalar(.82); m.roughness = .62; m.metalness = 0;
  if (!proprio) _pele.set(k, m);
  return m;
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
// Marcha de Nikos (D-133): caminhada e trote leve feitos para o esqueleto UAL1 (modelos/jogo/pessoas/nikos/andar.glb), com o pé
// pisando o chão na velocidade do jogo, e a corrida do GLB no Shift. As três andam na mesma fase (começam com o calcanhar esquerdo),
// então a troca de uma para outra é por peso, sem tropeço. Velocidade natural de cada uma: v (u/s); ritmo permitido: lo a hi.
const MARCHA = [
  { clip: 'Nikos_Andar', v: 1.7, lo: .6, hi: 1.3 },
  { clip: 'Nikos_Trote', v: 3.5, lo: .8, hi: 1.35 },
  { clip: 'Jog_Fwd_Loop', v: 5.19, lo: .8, hi: 1.45 },   // corrida no Shift: as pernas no máximo 1,45 vez mais rápidas (D-131)
];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function pesosMarcha(v) {
  const t1 = sstep(2.2, 3, v), t2 = sstep(5, 7, v);
  return [1 - t1, t1 * (1 - t2), t2];
}
// Inclinação do corpo (D-133): para a frente ao arrancar e correr, para trás ao frear, para dentro da curva. Feita depois do mixer.
function inclinar(f, dt, speed) {
  const vs = f.vSuave, ac = (vs - (f.vAnt ?? vs)) / Math.max(dt, 1e-3); f.vAnt = vs;
  const yaw = f.g.rotation.y; let giro = yaw - (f.yawAnt ?? yaw); f.yawAnt = yaw;
  giro = Math.atan2(Math.sin(giro), Math.cos(giro)) / Math.max(dt, 1e-3);
  const alvoF = Math.max(-.12, Math.min(.16, .012 * vs + .035 * ac)), alvoL = Math.max(-.14, Math.min(.14, -.018 * giro * Math.min(vs, 6)));
  const k = Math.min(1, dt * 6);
  f.incF += (alvoF - f.incF) * k; f.incL += (alvoL - f.incL) * k;
  if (Math.abs(f.incF) > 1e-3) {   // gira a coluna em torno do eixo lateral do corpo (em coordenadas do mundo, convertidas para o osso)
    const sp = f.ossos.spine_01; sp.parent.updateWorldMatrix(true, false);
    f.g.getWorldQuaternion(_q1); _v1.set(1, 0, 0).applyQuaternion(_q1);
    sp.parent.getWorldQuaternion(_q2); _q3.setFromAxisAngle(_v1, f.incF);
    sp.quaternion.premultiply(_q2.clone().invert().multiply(_q3).multiply(_q2));
  }
  f.man.rotation.z = f.incL;   // o corpo todo pende para dentro da curva, girando em torno dos pés
}
function animarMarcha(f, dt, speed) {
  f.vSuave += (speed - f.vSuave) * Math.min(1, dt * 10);
  const andando = speed > .2;
  f.gaitW += ((andando ? 1 : 0) - f.gaitW) * Math.min(1, dt * (andando ? 8 : 10)); if (!andando && f.gaitW < .01) f.gaitW = 0;
  const base = f.gesture ? 'Idle_Talking_Loop' : 'Idle_Loop';
  tocar(f, base); if (f.curA) { f.curA.setEffectiveTimeScale(1); f.curA.setEffectiveWeight(1 - f.gaitW); }
  const v = Math.max(f.vSuave, .2), ws = pesosMarcha(v);
  let ritmo = 0;   // ciclos por segundo, média dos clipes pelo peso
  MARCHA.forEach((m, i) => { const c = ANIM.clips[m.clip]; ritmo += ws[i] * Math.min(m.hi, Math.max(m.lo, v / m.v)) / c.duration; });
  if (andando) f.fase = (f.fase + ritmo * dt) % 1;
  MARCHA.forEach((m, i) => {
    let a = f.actions[m.clip]; if (!a) a = f.actions[m.clip] = f.mixer.clipAction(ANIM.clips[m.clip]);
    if (!a.isRunning()) a.play();
    a.enabled = true; a.setEffectiveTimeScale(0); a.setEffectiveWeight(f.gaitW * ws[i]); a.time = f.fase * ANIM.clips[m.clip].duration;
  });
  f.marcha = f.gaitW > .5 ? MARCHA[ws.indexOf(Math.max(...ws))].clip : base;   // o que está tocando (para os testes)
}
const visivel = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

function trocarCorpo(f) {
  if (f.animado) return;
  const m = THREE.SkeletonUtils.clone(ANIM.base), ossos = {}, malhas = [];
  m.traverse(o => { if (o.isBone) ossos[o.name] = o; if (o.isSkinnedMesh) malhas.push(o); });
  const nomes = ['Head', 'pelvis', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
  if (!malhas.length || nomes.some(nome => !ossos[nome])) throw new Error('Corpo animado incompleto');
  for (const sk of malhas) {
    const mats = (Array.isArray(sk.material) ? sk.material : [sk.material]).map(mm => matPele(mm, f.skinHex, /Joint/i.test(mm.name), f.proprio));
    sk.material = mats.length === 1 ? mats[0] : mats; sk.frustumCulled = false;
  }
  f.g.add(m); f.mixer = new THREE.AnimationMixer(m); f.actions = {}; f.man = m; f.ossos = ossos;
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
  f.slow = 0; f.gaitW = 0; f.fase = 0; f.vSuave = 0; f.incF = 0; f.incL = 0;
  const marcha = f.proprio && ANIM.marcha;   // só Nikos; as outras pessoas continuam como antes
  f.anim = (dt, speed) => {
    if (!f.proprio) {
      if (!visivel(f.g)) return;
      const e = f.g.matrixWorld.elements, d = Math.hypot(e[12] - camera.position.x, e[14] - camera.position.z);
      if (d > DIST_PERTO) { f.slow += dt; if (f.slow < .1) return; dt = f.slow; }
      f.slow = 0;
    }
    if (marcha && !f.forceAnim && !f.seated && !f.kneel) {
      animarMarcha(f, dt, speed); f.mixer.update(dt); inclinar(f, dt, speed); f.emMarcha = true;
    } else {
    f.marcha = null;
    if (f.emMarcha) {   // saiu da marcha (sentou, gesto forçado): solta os pesos manuais
      f.emMarcha = false; f.gaitW = 0; f.vSuave = 0; f.incF = 0; f.incL = 0; f.man.rotation.z = 0;
      MARCHA.forEach(m => { const a = f.actions[m.clip]; if (a) { a.setEffectiveWeight(0); a.stop(); } });
      if (f.curA) f.curA.setEffectiveWeight(1);
    }
    let st;
    if (f.forceAnim) st = f.forceAnim;
    else if (f.seated) st = f.gesture ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop';
    else if (f.kneel) st = 'Crouch_Idle_Loop';
    else if (speed > 3.2) st = 'Jog_Fwd_Loop';
    else if (speed > .2) st = 'Walk_Loop';
    else st = f.gesture ? 'Idle_Talking_Loop' : 'Idle_Loop';
    tocar(f, st);
    // ritmo das pernas: a caminhada natural do GLB anda ~1 m/s; o trote fica no máximo 1,45 vez mais rápido, para as pernas não "girarem" (D-131)
    const cadencia = st === 'Walk_Loop' ? Math.max(.4, speed / 1.2)
      : st === 'Jog_Fwd_Loop' ? Math.min(1.45, speed / 3.4) : 1;
    if (f.curA) f.curA.setEffectiveTimeScale(cadencia);
    f.mixer.update(dt);
    }

    const estavaLevantado = f.raise > .02;
    f.raise += (f.raiseT - f.raise) * Math.min(1, dt * 6);
    if (f.raise > .02) f.arms[1].rotation.x = -2.9 * f.raise;
    else if (estavaLevantado) f.arms[1].rotation.x = 0;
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
  f.animado = true;
  if (f.aoAnimar) f.aoAnimar();
}

// Carrega o GLB uma vez e troca o corpo das pessoas aos poucos (12 ms por quadro), para a tela não travar.
export async function animarPessoas(nikos) {
  try {
    if (!THREE.SkeletonUtils) throw new Error('SkeletonUtils ausente');
    const g = await carregarGLB('pessoas/UAL1_leve.glb');
    ANIM.base = g.scene; ANIM.clips = {}; g.animations.forEach(c => { ANIM.clips[c.name] = c; });
    ANIM.sitPelvis = alturaPelve('Sitting_Idle_Loop');
    if (!ANIM.clips.Idle_Loop) throw new Error('Animação de repouso ausente');
    try {   // marcha de Nikos (D-133); sem o arquivo, Nikos anda com as animações antigas
      const m = await carregarGLBLocal('modelos/jogo/pessoas/nikos/andar.glb');
      m.animations.forEach(c => { ANIM.clips[c.name] = c; });
      ANIM.marcha = MARCHA.every(x => ANIM.clips[x.clip]);
    } catch (e) { console.warn('Marcha de Nikos indisponível:', e && e.message); }
    if (nikos.preparar) await nikos.preparar;   // corpo modelado de Nikos (D-130)
    const lista = [nikos, ...FIGURAS];
    ESTADO.total = lista.length;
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
