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
export function apontar(osso, filho, dir, peso = 1) {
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

// D-190: postura e andar das pessoas da cidade (Nikos não usa). O pacote anda e para de peito aberto, com braços abertos e pernas afastadas, e todo
// mundo igual. Cada jeito refaz os braços, junta os pés e acalma o tronco. balanco: braços ao andar; giro: quanto o tronco torce; abre: braço longe do
// corpo; e/d: braço dobrado [braço, antebraço], direções com x para fora, y para cima, z para a frente (e = esquerdo, que segura o manto).
const DOBRA = [[.2, -1, .12], [-.75, .12, .8]], JUNTAS = [[.2, -1, .2], [-.62, -.12, .8]];
const JEITOS = {
  solto: { balanco: .36, giro: .6, abre: .17 }, manto: { balanco: .3, giro: .5, abre: .17, e: DOBRA }, calmo: { balanco: .2, giro: .35, abre: .15 },
  mulher: { balanco: .2, giro: .45, abre: .2, pes: .07 }, juntas: { balanco: .2, giro: .4, abre: .2, pes: .07, e: JUNTAS, d: JUNTAS }, veu: { balanco: .18, giro: .4, abre: .2, pes: .07, d: DOBRA },
  velho: { balanco: .12, giro: .3, abre: .18 }, soldado: { balanco: .22, giro: .25, abre: .2 }, crianca: { balanco: .5, giro: .8, abre: .2 }
};
const jeitos = {}, COM_JEITO = new Set(['Idle_Loop', 'Walk_Loop', 'Idle_Talking_Loop']), TRONCO = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r'];
function clipeDoJeito(jeito, nome) {
  const k = jeito + '|' + nome; if (jeitos[k]) return jeitos[k];
  const J = JEITOS[jeito], base = ANIM.clips[nome], clip = base.clone(), m = THREE.SkeletonUtils.clone(ANIM.base), mx = new THREE.AnimationMixer(m), N = 24, anda = nome === 'Walk_Loop', fala = nome === 'Idle_Talking_Loop';
  const o = n => m.getObjectByName(n), V = () => new THREE.Vector3(), pos = b => b.getWorldPosition(V()), tronco = TRONCO.map(o).filter(Boolean), dados = new Map(), tempos = [];
  const gravar = (b, t = 'quaternion') => { const c = b.name + '.' + t; if (!dados.has(c)) dados.set(c, []); dados.get(c).push(...b[t].toArray()); };
  const dedos = []; if (jeito !== 'soldado') m.traverse(b => { if (b.isBone && /^(index|middle|ring|pinky|thumb)_/.test(b.name)) dedos.push([b, b.quaternion.clone()]); });   // mão aberta e mole, em vez de punho fechado
  mx.clipAction(base).play(); const quadro = i => { mx.setTime((i % N) / N * base.duration); m.updateMatrixWorld(true); };
  const media = tronco.map(() => new THREE.Quaternion()), pe = { l: [], r: [] };
  for (let i = 0; i < N; i++) { quadro(i); tronco.forEach((b, j) => { if (i) media[j].slerp(b.quaternion, 1 / (i + 1)); else media[j].copy(b.quaternion); }); for (const s of ['l', 'r']) pe[s].push(pos(o('foot_' + s)).z); }
  const meio = {}, amp = {}; for (const s of ['l', 'r']) { const a = Math.min(...pe[s]), b = Math.max(...pe[s]); meio[s] = (a + b) / 2; amp[s] = (b - a) / 2 || 1; }
  for (let i = 0; i <= N; i++) {
    quadro(i); tempos.push(i / N * base.duration);
    for (const [b, q] of dedos) { b.quaternion.slerp(q, .68); gravar(b); }
    tronco.forEach((b, j) => b.quaternion.slerp(media[j], 1 - J.giro)); m.updateMatrixWorld(true);
    let sobe = 0;
    for (const s of ['l', 'r']) {   // pés mais juntos: a perna gira no quadril e o pé continua virado como estava
      const sinal = s === 'l' ? 1 : -1, coxa = o('thigh_' + s), p = o('foot_' + s), q0 = p.getWorldQuaternion(new THREE.Quaternion()), a = pos(coxa), v = pos(p).sub(a), alvo = v.clone(); alvo.x = sinal * (J.pes || (anda ? .085 : .105)) - a.x;
      alvo.setLength(v.length()); sobe += (v.y - alvo.y) / 2; const r = new THREE.Quaternion().setFromUnitVectors(v.clone().normalize(), alvo.clone().normalize()), w = coxa.getWorldQuaternion(new THREE.Quaternion()).premultiply(r);
      coxa.quaternion.copy(coxa.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); m.updateMatrixWorld(true);
      p.quaternion.copy(p.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q0)); gravar(coxa); gravar(p);
    }
    const pv = o('pelvis'); pv.position.copy(pv.parent.worldToLocal(pos(pv).add(new THREE.Vector3(0, sobe, 0)))); m.updateMatrixWorld(true); gravar(pv, 'position');
    for (const s of ['l', 'r']) {
      const sinal = s === 'l' ? 1 : -1, ua = o('upperarm_' + s), la = o('lowerarm_' + s), ha = o('hand_' + s), g = i / N * 6.283, dobrado = s === 'l' ? J.e : fala ? [[.22, -1, .16 + .05 * Math.sin(g)], [.1 + .28 * Math.sin(g * 2), -.12 + .3 * Math.sin(g + .7), .9]] : J.d, resp = Math.sin(i / N * 6.283) * .012;
      const A = anda ? -(pe[s][i % N] - meio[s]) / amp[s] * J.balanco : (s === 'l' ? .03 : -.02) + resp, dir = d => new THREE.Vector3(d[0] * sinal, d[1], d[2] + (dobrado && anda ? A * .25 : 0)).normalize();
      apontar(ua, la, dir(dobrado ? dobrado[0] : [J.abre, -Math.cos(A), Math.sin(A) - .03])); const B = A + .24 + Math.max(0, A) * .5; apontar(la, ha, dir(dobrado ? dobrado[1] : [J.abre * .35, -Math.cos(B), Math.sin(B)])); gravar(ua); gravar(la);
    }
    tronco.forEach(b => gravar(b));
  }
  for (const t of clip.tracks) if (dados.has(t.name)) { t.times = new Float32Array(tempos); t.values = new Float32Array(dados.get(t.name)); }
  return jeitos[k] = LEVE.ligada ? podarClipes({ c: clip }, ANIM.base).c : clip;
}
// jeito de cada pessoa: pelo tipo e pela roupa, com variação
function escolherJeito(f, n) {
  if (f.semCabelo) return 'soldado'; const t = f.novo;
  if (t === 'criança' || f.g.scale.y < .85) return 'crianca'; if (t === 'velho') return 'velho'; if (t === 'mulher') return ['mulher', 'juntas', 'veu'][n % 3];
  return t === 'homem' ? ['manto', 'solto', 'manto', 'calmo'][n % 4] : ['solto', 'calmo'][n % 2];
}

function tocar(f, nome, fade = .3) {
  if (f.cur === nome) return; const clip = f.clipesProprios?.[nome] || (f.jeito && COM_JEITO.has(nome) && clipeDoJeito(f.jeito, nome)) || (!f.proprio && ANIM.leves || ANIM.clips)[nome]; if (!clip) return;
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
      const cadencia = st === 'Walk_Loop' ? Math.max(.4, speed / 1.2 / f.g.scale.y)
        : st === 'Jog_Fwd_Loop' ? Math.min(1.45, speed / 3.4) : 1;
      if (f.curA) f.curA.setEffectiveTimeScale(cadencia * (f.gestos?.[st] || 1));
      if (f.tempoAV != null && f.curA) { f.curA.time = f.tempoAV; f.curA.timeScale = 0; }   // atividades.js: o instante é marcado pela cena (D-206)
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
    if (f.tempoAV == null && peso > .01 && f.arms.some(a => Math.abs(a.rotation.x) > .3)) {
      f.g.updateMatrixWorld(true);
      f.arms.forEach((a, i) => {
        if (Math.abs(a.rotation.x) <= .3) return;
        a.getWorldQuaternion(_q1); const dir = _down.clone().applyQuaternion(_q1), [ua, la, ha] = f.armBones[i];
        if (i === 1 && f.mira) {   // mão apoiada no que carrega: direção do braço e ponto da mão, nas medidas da pessoa
          apontar(ua, la, dir.set(...f.mira[0]).normalize().applyQuaternion(f.g.getWorldQuaternion(_q1)), peso);
          apontar(la, ha, f.g.localToWorld(dir.set(...f.mira[1])).sub(la.getWorldPosition(new THREE.Vector3())).normalize(), peso); return;
        }
        apontar(ua, la, dir, peso); apontar(la, ha, dir, peso);
      });
    }
  };
  f.animado = true;
  if (!f.proprio) try { vestirPessoa(f); } catch (e) { console.warn('Pessoa nova não encaixou; fica a anterior:', e); }   // D-186; Nikos se veste em jogador/nikos.js
  if (f.novo && !f.proprio && !f.seated && !f.kneel) {
    f.jeito = escolherJeito(f, f.semente ?? Math.floor(Math.random() * 60)); f.mixer.stopAllAction(); f.actions = {}; f.cur = null; f.curA = null;
    tocar(f, 'Idle_Loop', 0); f.mixer.update(0); f.g.updateWorldMatrix(true, true);
  }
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
