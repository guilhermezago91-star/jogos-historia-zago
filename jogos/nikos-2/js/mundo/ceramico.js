// Bairro do Cerâmico (zona "kerameikos" da Planta C): a oficina de cerâmica de Nikos na praça das Oficinas (lugar
// "workshops"), com torno, forno, prateleira de vasos, o mestre oleiro e o menino pintor, e o portão do Dípilo.
// Peças e proporções do original (index.html, "OFICINA DE CERÂMICA DE NIKOS"); posição e orientação adaptadas à Planta C:
// a praça aberta entre os quarteirões 042 e 043 (x -155 a -134, z -54 a -33), com a rua "oficinas" passando a oeste.
import { D, LOC } from './planta.js';
import { groundY, addOBB, addCirc } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB, colocarPeca, criarKit, instanciarKit, matriz, fundirMalhas } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { segNearest } from '../util.js';
import { P } from '../estado.js';

const MADEIRA = 0x9c7a58, TELHA = 0x9a6c5a, ARGILA = 0xb4643c;
const PECA = 'gregos/classical-pottery-set.glb';
// a oficina fica ao lado da rua; a frente (lado aberto) olha para oeste, para quem vem pela rua
const POS = { dx: 5, dz: -4 };   // deslocamento a partir do lugar "workshops" (-145, -44) → centro em (-140, -48)
const ROT = -Math.PI / 2;        // local +x → mundo +z; local +z → mundo -x

export const CERAMICO = { x: 0, z: 0, g: null, mestre: null, pintor: null, roda: null, argila: null, fogo: null, frente: [0, 0], vasos: null };

// mundo ← local da oficina
const mundo = (lx, lz) => {
  const c = Math.cos(ROT), s = Math.sin(ROT);
  return [CERAMICO.x + lx * c + lz * s, CERAMICO.z - lx * s + lz * c];
};

// as casas só são desenhadas perto de Nikos (a praça das Oficinas)
export function atualizarCeramico() {
  const perto = Math.hypot(P.x + 145, P.z + 43) < 38;
  for (const m of CASAS) if (m.visible !== perto) m.visible = perto;
}

export function construirCeramico(scene) {
  const W = LOC.workshops;
  CERAMICO.x = W.x + POS.dx; CERAMICO.z = W.z + POS.dz;
  const y0 = groundY(CERAMICO.x, CERAMICO.z);
  const g = new THREE.Group(); g.position.set(CERAMICO.x, y0, CERAMICO.z); g.rotation.y = ROT; scene.add(g); CERAMICO.g = g;
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
  const B = new Batch();

  // telheiro de madeira e telhas
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) B.box(x, 0, z, .2, 2.6, .2, 0, MADEIRA);
  B.box(0, 2.58, 0, 6.8, .16, 4.8, 0, TELHA);
  // base do torno de oleiro
  B.box(-1.2, 0, .4, .5, .55, .5, 0, MADEIRA);
  // forno (kámino): cúpula de barro com boca de fogo, a leste do telheiro
  B.parte(new THREE.SphereGeometry(1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a5a38, 4.8, .55, -.6);
  B.parte(new THREE.CylinderGeometry(1.35, 1.45, .55, 20), 0x8a4e30, 4.8, .27, -.6);
  // prateleira com vasos secando, monte de argila e lenha
  B.box(0, 1.16, -2.1, 3, .08, .5, 0, MADEIRA); B.box(0, .56, -2.1, 3, .08, .5, 0, MADEIRA);
  B.parte(new THREE.SphereGeometry(.6, 10, 8), 0x8a5a3c, 2, .12, 1.6, { sy: .45 });
  for (let i = 0; i < 6; i++) B.box(5.2 + (i % 3) * .15, .02 + Math.floor(i / 3) * .13, 1.6, .12, .12, 1.2, .1 * i, MADEIRA);
  g.add(B.mesh());

  // o torno gira com a argila em cima; o fogo do forno tremula
  const roda = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .07, 24), lam(MADEIRA)); roda.position.set(-1.2, .6, .4); g.add(roda);
  const argila = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .3, 18), lam(ARGILA)); argila.position.set(-1.2, .79, .4); g.add(argila);
  const fogo = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fogo.position.set(4.8, .32, -.6 + 1.32); g.add(fogo);
  Object.assign(CERAMICO, { roda, argila, fogo });

  // vasos do conjunto cerâmico do original (mesmo GLB do mercado e da casa), nas prateleiras e no chão
  const vasos = new THREE.Group(); g.add(vasos); CERAMICO.vasos = vasos;   // parados: depois de carregados, viram poucas malhas (fundirMalhas)
  Promise.all([
    ...[['Amphora_Tall', -1.1, .64], ['Vase_Wide', -.35, .64], ['Bowl_1', .4, .64], ['Amphora_Lidded', 1.1, .64], ['Oil_Lamp', -1, 1.24], ['Vase_Wide', -.2, 1.24], ['Bowl_1', .7, 1.24]]
      .map(([n, x, y]) => colocarPeca(PECA, n, vasos, { x, y, z: -2.1, s: .11 })),
    colocarPeca(PECA, 'Amphora_Tall', vasos, { x: .85, y: 0, z: .6, s: .13 })
  ]).then(() => fundirMalhas(vasos));

  // colisões: o telheiro inteiro (como no original) e o forno
  addOBB(CERAMICO.x, CERAMICO.z, 3.2, 2.3, -ROT, 'oficina');
  const [kx, kz] = mundo(4.8, -.6); addCirc(kx, kz, 1.5, 'forno');

  // o mestre oleiro no torno e o menino pintor ao lado (corpo animado vem de personagens/animado.js)
  const sentado = (f, lx, y, lz, rot, esc) => {
    f.seated = true; f.legs.forEach(l => { l.visible = false; });
    f.g.position.set(lx, y, lz); f.g.rotation.y = rot; f.g.scale.setScalar(esc); g.add(f.g);
    [f.x, f.z] = mundo(lx, lz); registrarNpc(f); return f;
  };
  const mestre = sentado(criarFigura({ tunic: 0x8c6c4e, short: true, beard: true, hair: 0x9a948a }), -1.2, .55 - .72, 1.05, Math.PI, 1);
  const pintor = sentado(criarFigura({ tunic: 0xcfc0a0, short: true }), 1.4, .45 - .58, .6, -Math.PI / 2, .8);
  mestre.tarefa = t => {   // braços modelando a argila, torno girando, fogo tremendo
    mestre.arms[0].rotation.x = -1.1; mestre.arms[1].rotation.x = -1.1;
    roda.rotation.y = argila.rotation.y = t * 6;
    fogo.scale.setScalar(.8 + Math.sin(t * 9) * .15 + Math.sin(t * 23) * .08);
  };
  pintor.tarefa = () => { pintor.arms[1].rotation.x = -1.3; };
  CERAMICO.mestre = mestre; CERAMICO.pintor = pintor;

  // frente aberta da oficina (onde Nikos para para falar com o mestre): a oeste do telheiro, junto da rua
  CERAMICO.frente = mundo(-1.2, 3.6);
  construirDipilo(scene);
  construirFachadas(scene);
  return CERAMICO;
}

// Casas do 0 A.D. (o mesmo kit do original, "casas.glb") nas fachadas dos dois quarteirões que dão para a praça das Oficinas.
// Os quarteirões da Planta C continuam sendo os envelopes (colisão e volume); a casa fica encostada na rua, com o fundo dentro do
// envelope, só como fachada: não há interior. {x, z} = ponto da fachada; [fx, fz] = para onde a porta olha.
const FACHADAS = [
  { x: -133.2, z: -46.0, f: [-1, 0], k: 'houseA' }, { x: -133.8, z: -39.5, f: [-1, 0], k: 'houseC' },
  { x: -156.6, z: -46.0, f: [1, 0], k: 'houseB' }, { x: -155.6, z: -39.5, f: [1, 0], k: 'houseD' }
];
const CASAS = [];   // malhas instanciadas das casas (ficam ocultas longe: cada uma é uma chamada de desenho)
async function construirFachadas(scene) {
  try {
    const g = await carregarGLB('0ad/casas.glb'), LADO = 7.5;
    for (const k of [...new Set(FACHADAS.map(c => c.k))]) {
      const kit = criarKit(g, k, true), sc = LADO / Math.max(kit.size.x, kit.size.z);
      CASAS.push(...instanciarKit(kit, FACHADAS.filter(c => c.k === k).map(c => matriz(c.x - c.f[0] * (LADO / 2 - .2), groundY(c.x, c.z), c.z - c.f[1] * (LADO / 2 - .2), Math.atan2(c.f[0], c.f[1]), sc, sc, sc)), scene));
    }
  } catch (e) { console.warn('Casas do Cerâmico não carregadas:', e && e.message); }
}

// Dípilo: o portão do original (kit "gate" da muralha 0 A.D.), no vão de 10 u da muralha da Planta C. Só visual: o vão segue livre.
async function construirDipilo(scene) {
  const gate = D.gates.find(x => x.id === 'dipylon'); if (!gate) return;
  let dir = null;
  for (let i = 0; i < D.wall.length - 1 && !dir; i++) {
    const a = D.wall[i], b = D.wall[i + 1];
    if (segNearest(gate.x, gate.z, a[0], a[1], b[0], b[1]).d < 2) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
  }
  if (!dir) return;
  try {
    const kit = criarKit(await carregarGLB('0ad/muralha.glb'), 'gate'), k = gate.width / kit.size.x;
    instanciarKit(kit, [matriz(gate.x, groundY(gate.x, gate.z) - .6, gate.z, Math.atan2(-dir[1], dir[0]), k, k, k)], scene);
  } catch (e) { console.warn('Portão do Dípilo não carregado:', e && e.message); }
}
