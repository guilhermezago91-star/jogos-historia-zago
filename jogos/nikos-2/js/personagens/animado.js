// Corpo animado das pessoas (Universal Animation Library, Quaternius): portado do Nikos original (index.html, "pessoas animadas").
// A figura procedural (figura.js) continua sendo a base: o corpo e as pernas dela são trocados por um esqueleto com
// animações (parado, falando, sentado, agachado); cabelo, véu, barba e túnica ficam presos aos ossos.
// Se o GLB ou o SkeletonUtils não carregarem, as pessoas ficam procedurais e nada quebra.
// Assets: ../nikos/modelos/pessoas/UAL1_leve.glb (D-004, só leitura), pelo cache de motor/assets.js.
import { carregarGLB } from '../motor/assets.js';
import { camera } from '../motor/cena.js';
import { FIGURAS } from './figura.js';
import { P } from '../estado.js';
import { LEVE, podarClipes } from './gente-leve.js';
import { pedirTurma, vestirPessoa } from './pessoas-novas.js';

export const ESTADO = { total: 0, animadas: 0, pronto: false, erro: null };
const ANIM = {};
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0), _parado = new THREE.Quaternion();
const _pele = new Map();
const DIST_PERTO = 32;   // além disso, a animação atualiza só a cada 0,1 s (como no original)

function matPele(base, hex, junta, proprio) {
  const k = hex + '|' + junta; if (!proprio && _pele.has(k)) return _pele.get(k);
  const m = base.clone(); m.skinning = true; m.color.setHex(hex); if (junta) m.color.multiplyScalar(.82); m.roughness = .62; m.metalness = 0;
  if (!proprio) _pele.set(k, m);
  return m;
}
// vira o osso para que o filho aponte na direção dir (usado para os braços seguirem as poses da figura procedural)
function apontar(osso, filho, dir, peso = 1) {
  osso.getWorldPosition(_v1); filho.getWorldPosition(_v2); _v2.sub(_v1).normalize();
  _q1.setFromUnitVectors(_v2, dir); if (peso < 1) _q1.slerp(_parado, 1 - peso); osso.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  osso.parent.getWorldQuaternion(_q3).invert(); osso.quaternion.copy(_q3.multiply(_q2)); osso.updateMatrixWorld(true);
}
// Curvas de apoio no plano do chão. Cada chave contém fase, avanço,
// altura do tornozelo, rotação do pé e velocidade longitudinal por ciclo.
const andar = [
  [0,.35,.134,-.28,-1.7],[.075,.2225,.103,0,-1.7],[.38,-.296,.103,0,-1.7],
  [.49,-.423,.181,.58,-.45],[.55,-.436,.25,.98,.2],
  [.68,-.28,.289,1.04,2.2],[.83,.19,.18,.22,2.6],[.94,.39,.16,-.26,.15],[1,.35,.134,-.28,-1.7]
];
const trotar = [
  [0,.32,.126,-.18,-3.12],[.05,.164,.103,0,-3.12],[.19,-.2728,.103,0,-3.12],
  [.26,-.44,.184,.55,-1.8],[.38,-.545,.328,1.12,0],[.49,-.449,.395,1.24,1.6],
  [.67,-.07,.325,.86,2.5],[.81,.29,.245,.21,2.1],[.93,.432,.177,-.26,0],[1,.32,.126,-.18,-3.12]
];
function amostra(curva, fase) {
  const i = curva.findIndex(k => k[0] > fase), a = curva[i-1], b = curva[i];
  const dt = b[0]-a[0], t = (fase-a[0])/dt, s = t*t*(3-2*t);
  return [1,2,3].map(j => {
    const derivada = k => {
      if (j === 1) return curva[k][4];
      const p = curva[k-1], q = curva[k+1], v = curva[k][j];
      if (!p || !q || (q[j]-v)*(v-p[j]) <= 0) return 0;
      return (q[j]-p[j])/(q[0]-p[0]);
    };
    return a[j]+(b[j]-a[j])*s + dt*t*(1-t)*((1-t)*derivada(i-1)-t*derivada(i));
  });
}

// Gera as trilhas uma vez. Resolve coxa e canela com os comprimentos do
// esqueleto e conserva o movimento do tronco do clipe original.
function locomocao(base, modo) {
  const clip = base.clone(), modelo = THREE.SkeletonUtils.clone(ANIM.base);
  const mixer = new THREE.AnimationMixer(modelo);
  mixer.clipAction(base).play();
  const repouso = modo === 'parado', corrida = modo === 'corrida';
  const osso = n => modelo.getObjectByName(n), pelve = osso('pelvis');
  const dados = new Map(), tempos = [], tau = Math.PI*2;
  function gravar(b, tipo = 'quaternion') {
    const chave = b.name+'.'+tipo;
    if (!dados.has(chave)) dados.set(chave, []);
    dados.get(chave).push(...b[tipo].toArray());
  }
  function orientar(b, angulo, z = 0) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(angulo,0,z));
    b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    gravar(b);
  }
  for (let i=0; i<=96; i++) {
    const u = (i%96)/96;
    tempos.push(i*base.duration/96);
    mixer.setTime(u*base.duration);
    modelo.updateMatrixWorld(true);
    const onda = Math.sin(tau*u);
    const y = repouso ? .910+.0015*onda : corrida ? .826-.044*Math.cos(2*tau*(u-.125)) : .863-.032*Math.cos(2*tau*u);
    const x = repouso ? .009*onda : (corrida ? .013 : .022)*onda;
    pelve.position.copy(pelve.parent.worldToLocal(new THREE.Vector3(x,y,-.04)));
    gravar(pelve,'position');
    if (repouso) {
      pelve.quaternion.copy(pelve.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.18,-.045,.012*onda))));
      gravar(pelve);
    }
    const peito = osso('spine_01');
    peito.rotateX(corrida ? -.078 : repouso ? -.125 : .012);
    gravar(peito);
    const cabeca = osso('Head');
    cabeca.rotateX(repouso ? .137 : .065);
    gravar(cabeca);
    for (const lado of ['l','r']) {
      const sinal = lado==='l' ? 1 : -1;
      const fase = (u+(sinal<0 ? .5 : 0))%1;
      const [z,h,inclinacao] = repouso ? [sinal*.04,.103,0] : amostra(corrida?trotar:andar,fase);
      const coxa = osso('thigh_'+lado), canela = osso('calf_'+lado), pe = osso('foot_'+lado);
      const inicio = coxa.getWorldPosition(new THREE.Vector3());
      const a = canela.position.length(), b = pe.position.length();
      const dy = inicio.y-h, dz = z-inicio.z, dx = sinal*(repouso ? .105 : .097)-inicio.x;
      const d = Math.min(a+b-.0001,Math.hypot(dy,dz,dx));
      const ang = Math.atan2(dz,dy);
      const alfa = Math.acos((a*a+d*d-b*b)/(2*a*d));
      const beta = Math.acos((b*b+d*d-a*a)/(2*b*d));
      const lateral = -Math.asin(dx/d);
      orientar(coxa,Math.PI-ang-alfa,lateral);
      orientar(canela,Math.PI-ang+beta,lateral);
      orientar(pe,2.085+inclinacao);
      orientar(osso('ball_'+lado),-Math.PI/2+inclinacao,Math.PI);
      const braco = osso('upperarm_'+lado);
      const mao = osso('hand_'+lado), ombro = braco.getWorldPosition(new THREE.Vector3());
      if (repouso) {
        // Relaxa o cotovelo sem interferir na rotação da palma.
        const antebraco = osso('lowerarm_'+lado);
        const cotovelo = antebraco.getWorldPosition(new THREE.Vector3());
        const eixo = cotovelo.clone().sub(ombro).normalize();
        const baixo = mao.getWorldPosition(new THREE.Vector3()).sub(cotovelo).normalize();
        const ajuste = new THREE.Quaternion().setFromUnitVectors(baixo, baixo.clone().lerp(eixo,.53).normalize());
        const global = antebraco.getWorldQuaternion(new THREE.Quaternion());
        antebraco.quaternion.copy(braco.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(ajuste).multiply(global));
        gravar(antebraco);
      }
      const pulso = mao.getWorldPosition(new THREE.Vector3()).sub(ombro);
      const alvo = pulso.clone();
      alvo.x = sinal*(corrida ? .34 : repouso ? .302 : .354)-ombro.x;
      if (corrida) alvo.z *= .85;
      if (repouso) alvo.z = .032-ombro.z;
      const rot = new THREE.Quaternion().setFromUnitVectors(pulso.normalize(),alvo.normalize());
      const atual = braco.getWorldQuaternion(new THREE.Quaternion());
      braco.quaternion.copy(braco.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rot).multiply(atual));
      gravar(braco);
    }
  }
  for (const t of clip.tracks) if (dados.has(t.name)) {
    t.times = new Float32Array(tempos);
    t.values = new Float32Array(dados.get(t.name));
  }
  return clip;
}


// Recuo do antepé no apoio, medido no UAL1_leve em unidades/s.
const apoio = { Walk_Loop: 1.7 / (40/30), Jog_Fwd_Loop: 3.12 / (28/30), Sprint_Loop: 8.9 };
const passadas = Object.keys(apoio);

function tocar(f, nome, fade = .3) {
  if (f.cur === nome) return; const clip = f.clipesProprios?.[nome] || (!f.proprio && ANIM.leves || ANIM.clips)[nome]; if (!clip) return;
  let a = f.actions[nome]; if (!a) { a = f.actions[nome] = f.mixer.clipAction(clip); a.time = f.proprio ? 0 : Math.random() * clip.duration; }
  if (f.proprio) {
    // Uma troca interrompida continua com os pesos da pose visível.
    f.mistura = Object.values(f.actions).filter(x => x.enabled && x.isRunning())
      .map(x => ({ acao: x, peso: x.getEffectiveWeight() }));
    f.tempoTroca = 0;
    f.duracaoTroca = fade;
    a.enabled = true;
    a.setEffectiveTimeScale(1).setEffectiveWeight(f.curA ? 0 : 1).play();
  } else {
    if (f.gestos?.[nome]) { a.reset().setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }   // gestos.js: uma vez só
    a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(1); a.fadeIn(fade).play();
    if (f.curA) f.curA.fadeOut(fade);
  }
  f.cur = nome; f.curA = a;
}
function alturaPelve(clip) {
  const m = THREE.SkeletonUtils.clone(ANIM.base), mx = new THREE.AnimationMixer(m);
  mx.clipAction(ANIM.clips[clip]).play(); mx.update(.01); m.updateMatrixWorld(true);
  return m.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3()).y;
}
const visivel = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

// Guarda a pose do clipe antes dos ajustes para não acumular rotações entre quadros.
function prepararMaos(f, esqueleto) {
  // No esqueleto UAL o eixo Y local vai do pulso aos dedos nas duas mãos.
  const palmas = [f.ossos.hand_l, f.ossos.hand_r].map(osso => ({ osso, escala: osso.scale.clone() }));
  const juntas = [], eixo = new THREE.Vector3(1, 0, 0), giro = new THREE.Quaternion();
  const soltar = { index: .78, middle: .73, ring: .68, pinky: .62, thumb: .57 };
  for (const [nome, osso] of Object.entries(f.ossos)) {
    const m = /^(hand|index|middle|ring|pinky|thumb)(?:_0([123]))?_([lr])$/.exec(nome);
    if (!m) continue;
    const i = esqueleto.bones.indexOf(osso), pai = esqueleto.bones.indexOf(osso.parent);
    if (i < 0 || pai < 0) continue;
    const local = esqueleto.boneInverses[pai].clone().multiply(esqueleto.boneInverses[i].clone().invert());
    const aberta = new THREE.Quaternion().setFromRotationMatrix(local.extractRotation(local));
    juntas.push({ osso, aberta, lado: m[3], dedo: m[1], ponta: m[2] === '3', original: osso.quaternion.clone() });
  }
  return {
    restaurar() {
      for (const j of juntas) j.osso.quaternion.copy(j.original);
      for (const p of palmas) p.osso.scale.copy(p.escala);
    },
    aplicar() {
      for (const p of palmas) {
        p.escala.copy(p.osso.scale);
        // Objetos presos à mão não devem herdar a redução de escala.
        if (!p.osso.children.some(o => !o.isBone)) p.osso.scale.y *= .79;
      }
      const fase = 2 * Math.PI * f.curA.time / f.curA.getClip().duration;
      const andar = f.actions.Walk_Loop?.getEffectiveWeight() || 0;
      const correr = f.actions.Jog_Fwd_Loop?.getEffectiveWeight() || 0;
      for (const j of juntas) {
        const q = j.osso.quaternion;
        j.original.copy(q);
        if (f.forceAnim || f.raise > .02 || f.raiseT || f.gesture || f.seated || f.kneel) continue;
        const mao = f.ossos['hand_' + j.lado];
        if ((j.lado === 'l' && f.anfora?.visible) || mao.children.some(o => !o.isBone && o.visible)) continue;
        if (j.dedo === 'hand') {
          const balanço = Math.sin(fase - .45) * (andar * .069 + correr * .046);
          q.slerp(j.aberta, .26).multiply(giro.setFromAxisAngle(eixo, balanço * (j.lado === 'l' ? 1 : -1)));
        } else {
          const relaxar = soltar[j.dedo] - .23 * correr + (j.ponta ? .035 : 0);
          q.slerp(j.aberta, relaxar);
        }
      }
    }
  };
}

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
  if (f.proprio) f.clipesProprios = {
    Idle_Loop: locomocao(ANIM.clips.Idle_Loop, 'parado'),
    Walk_Loop: locomocao(ANIM.clips.Walk_Loop, 'andar'),
    Jog_Fwd_Loop: locomocao(ANIM.clips.Jog_Fwd_Loop, 'corrida')
  };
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
  const maos = f.proprio ? prepararMaos(f, malhas[0].skeleton) : null;
  f.slow = 0;
  f.anim = (dt, speed, sentido = 1) => {
    if (!f.proprio) {
      if (!visivel(f.g)) return;
      const e = f.g.matrixWorld.elements, d = Math.hypot(e[12] - camera.position.x, e[14] - camera.position.z);
      if (d > DIST_PERTO || !m.visible) { f.slow += dt; if (f.slow < (m.visible ? .1 : .4)) return; dt = f.slow; }   // !m.visible: fora da tela (gente-leve.js)
      f.slow = 0;
    }
    let st;
    if (f.forceAnim) st = f.forceAnim;
    else if (f.seated) st = f.gesture ? 'Sitting_Talking_Loop' : 'Sitting_Idle_Loop';
    else if (f.kneel) st = 'Crouch_Idle_Loop';
    else if (f.proprio && speed > 7) st = 'Sprint_Loop';
    else if (speed > 3.2) st = 'Jog_Fwd_Loop';
    else if (speed > .2) st = 'Walk_Loop';
    else st = f.gesture ? 'Idle_Talking_Loop' : 'Idle_Loop';
    if (f.proprio) {
      const anterior = f.curA;
      const andando = apoio[st] && !f.forceAnim;
      if (st !== f.cur) {
        const fase = apoio[f.cur] ? anterior.time / anterior.getClip().duration : .18;
        tocar(f, st, andando ? .17 : .24);
        if (andando) f.curA.time = fase * f.curA.getClip().duration;
      }
      if (f.mistura.length) {
        f.tempoTroca += dt;
        const t = THREE.MathUtils.smoothstep(f.tempoTroca, 0, f.duracaoTroca);
        let restante = 1;
        for (const { acao, peso } of f.mistura) {
          if (acao === f.curA) continue;
          acao.setEffectiveWeight(peso * (1 - t));
          restante -= peso * (1 - t);
          if (t === 1) acao.stop();
        }
        f.curA.setEffectiveWeight(Math.max(0, restante));
        if (t === 1) f.mistura = [];
      }
      if (andando) {
        f.curA.setEffectiveTimeScale(sentido * speed / apoio[st]);
        // Evita que o pé da passada anterior continue correndo durante a troca.
        for (const nome of passadas) {
          const a = f.actions[nome];
          if (a && a !== f.curA && a.isRunning())
            a.setEffectiveTimeScale(sentido * Math.min(1.55, speed / apoio[nome]));
        }
      }
    } else {
      tocar(f, st);
      const cadencia = st === 'Walk_Loop' ? Math.max(.4, speed / 1.2)
        : st === 'Jog_Fwd_Loop' ? Math.min(1.45, speed / 3.4) : 1;
      if (f.curA) f.curA.setEffectiveTimeScale(cadencia * (f.gestos?.[st] || 1));
    }
    maos?.restaurar();
    f.mixer.update(dt);
    maos?.aplicar();

    const estavaLevantado = f.raise > .02;
    f.raise += (f.raiseT - f.raise) * Math.min(1, dt * 6);
    if (f.raise > .02) f.arms[1].rotation.x = -2.9 * f.raise;
    else if (estavaLevantado) f.arms[1].rotation.x = 0;
    // poses de tarefa (tecer, fiar, moer) mexem nos braços procedurais; os ossos seguem
    const peso = f.pesoBracos ?? 1;
    if (peso > .01 && f.arms.some(a => Math.abs(a.rotation.x) > .3)) {
      f.g.updateMatrixWorld(true);
      f.arms.forEach((a, i) => {
        if (Math.abs(a.rotation.x) <= .3) return;
        a.getWorldQuaternion(_q1); const dir = _down.clone().applyQuaternion(_q1), [ua, la, ha] = f.armBones[i];
        apontar(ua, la, dir, peso); apontar(la, ha, dir, peso);
      });
    }
  };
  f.animado = true;
  if (!f.proprio) try { vestirPessoa(f); } catch (e) { console.warn('Pessoa nova não encaixou; fica a anterior:', e); }   // D-186; Nikos se veste em jogador/nikos.js
  if (f.aoAnimar) f.aoAnimar();
}

// O corpo de Nikos fica pronto antes de o jogador andar; os outros vêm depois, aos poucos (D-149).
export async function animarNikos(nikos) {
  try {
    if (!THREE.SkeletonUtils) throw new Error('SkeletonUtils ausente');
    pedirTurma();   // D-186: os corpos novos vêm ao mesmo tempo que o esqueleto
    const g = await carregarGLB('pessoas/UAL1_leve.glb');
    ANIM.base = g.scene; ANIM.clips = {}; g.animations.forEach(c => { ANIM.clips[c.name] = c; });
    if (LEVE.ligada) ANIM.leves = podarClipes(ANIM.clips, ANIM.base);
    ANIM.sitPelvis = alturaPelve('Sitting_Idle_Loop');
    if (!ANIM.clips.Idle_Loop) throw new Error('Animação de repouso ausente');
    if (nikos.preparar) await nikos.preparar;   // corpo modelado de Nikos (D-130)
    ESTADO.total = 1; trocarCorpo(nikos); ESTADO.animadas = 1;
  } catch (e) { ESTADO.erro = String(e.message || e); console.warn('Pessoas animadas indisponíveis; ficam procedurais:', ESTADO.erro); }
}
const feitas = new WeakSet();
const distancia = f => { f.g.updateWorldMatrix(true, false); const e = f.g.matrixWorld.elements; return Math.hypot(e[12] - P.x, e[14] - P.z); };
// Tarefa em fatias (motor/tarefas.js): uma pessoa por vez, sempre as mais perto de Nikos primeiro.
export function* animarPessoas() {
  while (!ESTADO.erro) {
    const lista = FIGURAS.filter(f => !feitas.has(f));
    if (!lista.length) break;
    ESTADO.total = FIGURAS.length + 1;
    const ordem = lista.map(f => [distancia(f), f]).sort((a, b) => a[0] - b[0]).slice(0, 40);
    for (const [, f] of ordem) {
      feitas.add(f);
      try { trocarCorpo(f); ESTADO.animadas++; } catch (e) { console.warn('Pessoa não animada', e); }
      yield;
    }
  }
  ESTADO.pronto = true;
}
