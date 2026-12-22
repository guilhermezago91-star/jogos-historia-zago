// Pessoas do quarteirão 024 (D-150), como na prancha "Vida de Bairro".
// Usa as figuras e animações que o jogo já tem. Ninguém abre diálogo.
// Os lugares são dados nas medidas de cada peça (como no script do Blender): x, y (para o fundo) e altura do piso.
import { P } from '../estado.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { anfora } from '../missao/agora-conversas.js';
import { addCirc, groundY } from './colisao.js';

const PERTO = 55;
const PELE = { a: 0xc79a74, b: 0xb4865f, c: 0xa87650 };
const braco = (f, i, x) => { f.arms[i].rotation.x = x; };
// cabelo preso (coque), como o das mulheres da prancha: vai junto da cabeça quando o corpo animado chega
function coque(f, cor) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.078, 10, 8), new THREE.MeshLambertMaterial({ color: cor }));
  m.position.set(0, 1.73, -.135); f.g.add(m); f.headItems.push(m);
}

// peça, x, y, piso, olhar (x, y), aparência, postura
const PARADOS = [
  // o poço da esquina
  ['poco-da-esquina', .25, -1.0, 0, [1.45, -.75], { dress: true, tunic: 0x9a4f36, skin: PELE.a, hair: 0x2e2018 }, { hidria: true }],
  ['poco-da-esquina', 2.45, -.45, 0, [1.45, -.75], { dress: true, tunic: 0xe4dac4, skin: PELE.b, hair: 0x3a2a1c }, { tarefa: (f, t) => { const s = Math.sin(t * 1.6) * .28; braco(f, 0, -1.05 + s); braco(f, 1, -1.05 - s); } }],
  ['poco-da-esquina', 2.7, -1.45, 0, [3.15, -1.05], { short: true, tunic: 0xcfc0a0, skin: PELE.c, hair: 0x241a12 }, { kneel: true }],
  // a casa da tecelã: fiando no banquinho e trabalhando no tear
  ['casa-da-tecela', 1.35, -2.65, .13, [1.0, -4], { dress: true, tunic: 0xd8c6a4, skin: PELE.a, hair: 0x2e2018 }, { sentada: .47, tarefa: (f, t) => { braco(f, 0, -.75); braco(f, 1, -.9 + Math.sin(t * 2.4) * .12); } }],
  ['casa-da-tecela', 3.55, -2.6, .13, [3.75, -2.0], { dress: true, tunic: 0x9a4f36, skin: PELE.b, hair: 0x2e2018 }, { tarefa: (f, t) => { braco(f, 0, -1.25 + Math.sin(t * 1.3) * .2); braco(f, 1, -1.25 - Math.sin(t * 1.3) * .2); } }],
  // o pátio do escultor: o mestre bate o maço, o aprendiz alisa um bloco
  ['patio-do-escultor', .08, -.6, .03, [1.0, -.55], { short: true, beard: true, tunic: 0xcfc0a0, skin: PELE.c, hair: 0x241a12 }, { maco: true, tarefa: (f, t) => { const bate = Math.pow(Math.max(0, Math.sin(t * 3.2)), 3); braco(f, 0, -1.0); braco(f, 1, -1.75 + bate * .7); } }],
  ['patio-do-escultor', -1.15, .45, .03, [-.55, .1], { short: true, tunic: 0x76764f, skin: PELE.b, hair: 0x3a2a1c }, { kneel: true }]
];
// quem passa pela rua: vai e volta entre dois pontos do mapa
const PASSANTES = [
  [[-13, -85.2], [4, -85.2], { dress: true, tunic: 0x58627a, veil: 0xd8c6a4, skin: PELE.a, hair: 0x2e2018 }, 1.0, true],
  [[-17.2, -105], [-17.2, -87], { tunic: 0xe4dac4, himation: 0x8c6c4e, skin: PELE.b, hair: 0x4a3424 }, 1.1, false]
];

export function criarGente024() {
  const parados = PARADOS.map(([peca, x, y, piso, olhar, aparencia, postura]) => {
    const f = criarFigura(aparencia);
    f.g.name = 'Q024 · pessoa';
    if (aparencia.dress) coque(f, aparencia.hair);
    if (postura.hidria) anfora(f, true);
    if (postura.kneel) { f.kneel = true; f.legs.forEach(l => { l.visible = false; }); }
    if (postura.sentada) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); }
    return Object.assign(f, { peca, lx: x, ly: y, piso, olhar, postura });
  });
  const passantes = PASSANTES.map(([a, b, aparencia, vel, hidria]) => {
    const f = criarFigura(aparencia);
    f.g.name = 'Q024 · passante';
    if (hidria) anfora(f, true);
    return Object.assign(f, { a, b, vel, x: a[0], z: a[1], ida: true });
  });
  return { parados, passantes, ativa: false };
}

export function ativarGente024(gente, grupo, tag) {
  for (const f of gente.parados) {
    const peca = grupo.getObjectByName(f.peca);
    const p = peca.localToWorld(new THREE.Vector3(f.lx, f.piso, -f.ly));
    const o = peca.localToWorld(new THREE.Vector3(f.olhar[0], f.piso, -f.olhar[1]));
    f.x = p.x; f.z = p.z;
    f.g.position.set(p.x, f.postura.sentada ? p.y + f.postura.sentada - .72 : p.y, p.z);
    f.g.rotation.y = Math.atan2(o.x - p.x, o.z - p.z);
    addCirc(p.x, p.z, .25, tag);
    grupo.add(f.g);
  }
  for (const f of gente.passantes) grupo.add(f.g);
  gente.ativa = true;
}

// maço de madeira na mão direita, depois que o corpo animado chega
function darMaco(f) {
  const mao = f.armBones && f.armBones[1][2];
  if (!mao) return;
  const mad = new THREE.MeshLambertMaterial({ color: 0x8a5a32 }), maco = new THREE.Group();
  const cabo = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .26, 6), mad), cabeca = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .2, 10), mad);
  cabo.position.y = .08; cabeca.position.y = .22; cabeca.rotation.z = Math.PI / 2; maco.add(cabo, cabeca);
  f.g.updateWorldMatrix(true, true);
  mao.getWorldPosition(maco.position);
  f.g.parent.add(maco); maco.updateMatrixWorld(true); mao.attach(maco);
  f.maco = maco;
}

export function atualizarGente024(gente, dt) {
  if (!gente || !gente.ativa) return;
  const t = performance.now() / 1000;
  for (const f of gente.parados.concat(gente.passantes)) {
    f.g.visible = Math.hypot(f.x - P.x, f.z - P.z) < PERTO;
    if (!f.g.visible) continue;
    let vel = 0;
    if (f.vel) {
      const [tx, tz] = f.ida ? f.b : f.a, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
      if (d < .2) f.ida = !f.ida;
      else if (Math.hypot(P.x - f.x - dx / d * .6, P.z - f.z - dz / d * .6) > .7) {   // espera se Nikos está no caminho
        vel = f.vel; f.x += dx / d * vel * dt; f.z += dz / d * vel * dt; f.g.rotation.y = Math.atan2(dx, dz);
      }
      f.g.position.set(f.x, groundY(f.x, f.z), f.z);
    }
    f.anim(dt, vel);
    if (f.postura && f.postura.tarefa) f.postura.tarefa(f, t);
    if (f.postura && f.postura.maco && f.man && !f.maco) darMaco(f);
    permitirCorte(f);
  }
}
