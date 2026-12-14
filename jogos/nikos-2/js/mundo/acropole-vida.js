// Acrópole em 415 a.C.: vida e pequenos detalhes (D-059). Complementa acropole.js sem mexer na arquitetura, na rampa, na procissão nem na área ritual.
//   Do Nikos 1.0: as lamparinas (poste de madeira e bacia de bronze) diante do Partenon, junto de Atena Nice e dos Propileus (lampAt, index.html ~4135).
//   Novo, com base em fontes (ver D-059 em docs/DECISOES.md):
//   - estelas de pedra com decretos gravados em letras gregas em grade (estilo stoichedon) e estátuas votivas de bronze em bases, ao longo da Via Sagrada;
//   - Atena Hígia de bronze, junto da coluna sul do pórtico leste dos Propileus (base de Pirro, c. 430 a.C., ainda no lugar);
//   - tambores de coluna e blocos de entablamento do templo destruído pelos persas, embutidos na muralha norte (memorial visível da Ágora);
//   - canteiro do Erecteion: pedreiros, carregador e o supervisor com a tábua (as contas da obra registram cidadãos, metecos e escravizados);
//   - Grande Altar: fogo aceso, a sacerdotisa, a jovem com o cesto (kanoun), um homem que traz a ovelha e dois fiéis rezando (sem colisor na área ritual);
//   - dois visitantes que vão e voltam pela Via Sagrada, dos Propileus ao altar.
// Tudo é caixa, cilindro e figura do jogo; a ovelha é o sheep.glb do 0 A.D. que o Nikos 1.0 já usa (../nikos/modelos, D-004).
import { D as PLANTA, LOC, Hg } from './planta.js';
import { addCirc, addOBB, groundY, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { fundirMalhas, colocarPeca } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { criarNpc, registrarNpc } from '../personagens/npcs.js';
import { ALTAR } from './acropole.js';
import { criarVivoNoMundo } from './vivos-novos.js';
import { P } from '../estado.js';
import { MONTANHA_NOVA, PROPILEU_NOVO, ERECTEION_NOVO } from '../config.js';
import { pecaAntiga } from './acropole-montanha.js';

const MADEIRA = 0x6b4f30, BRONZE_C = 0x7a5a2a, PEDRA = 0xd8cfb8, MARMORE = 0xece4d0;
export const VIDA_ACRO = { fogo: null, fumaca: null, pedreiros: [], visitantes: [], altar: [], lamparinas: 0 };

// lamparina do Nikos 1.0: poste fino de madeira, bacia de bronze e a chama apagada de dia (só a forma)
export function lamparina(B, x, z, y = groundY(x, z)) {
  B.parte(new THREE.CylinderGeometry(.06, .08, 2.2, 6), MADEIRA, x, y + 1.1, z);
  B.parte(new THREE.CylinderGeometry(.22, .1, .16, 10), BRONZE_C, x, y + 2.28, z);
  B.parte(new THREE.CylinderGeometry(.12, .12, .05, 8), 0x3a2a1a, x, y + 2.37, z);
  addCirc(x, z, .15, 'lamparina');
}

// estela com texto gravado em grade (estilo stoichedon das inscrições áticas do século V a.C.)
let TEX_ESTELA = null;
export function texEstela() {   // também usada nas estelas da Ágora (agora-marcos.js, D-060)
  if (TEX_ESTELA) return TEX_ESTELA;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#e8e0cc'; c.fillRect(0, 0, 128, 256);
  c.fillStyle = '#5a4e3e'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center';
  const L = 'ΑΒΓΔΕΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΟΣΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙ'; let k = 7;
  for (let y = 40; y < 246; y += 15) for (let x = 12; x < 120; x += 13) { k = (k * 31 + 17) % L.length; c.fillText(L[k], x, y); }
  c.font = 'bold 15px Georgia, serif'; c.fillText('ΕΔΟΧΣΕΝ', 64, 22);   // "decidiu-se" (o povo decidiu): abertura dos decretos
  return (TEX_ESTELA = new THREE.CanvasTexture(cv));
}

// estátua votiva de bronze (figura do jogo fundida numa malha), sobre uma base de pedra
function estatuaBronze(scene, x, z, rot, escala, o, pose) {
  const y = groundY(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; scene.add(g);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, metalness: .3, roughness: .45, emissive: 0x140c04 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 1), new THREE.MeshStandardMaterial({ color: 0xc2b79d, roughness: .9 })); base.position.y = .55; g.add(base);
  const f = criarFigura({ ...o, skin: 0xffffff, cap: o.cap, proprio: true });
  f.g.traverse(m => { if (m.isMesh) m.material = bronze; });
  f.g.scale.setScalar(escala); f.g.position.y = 1.1; g.add(f.g);
  if (pose) pose(f, bronze);
  fundirMalhas(g); addCirc(x, z, .7, 'votiva');
  return f;
}

export function construirVidaAcropole(scene) {
  const Y = Hg(LOC.parthenon.x, LOC.parthenon.z), B = new Batch(), pr = LOC.propylaea, pa = LOC.parthenon, ni = LOC.nike;

  // ---------- lamparinas do Nikos 1.0 (mesmas posições relativas: 4 no Partenon, 1 na Nice, 2 na saída dos Propileus) ----------
  const lamp = [[pa.x + 24.6, pa.z - 4.6], [pa.x + 24.6, pa.z + 4.6], [pa.x - 23.6, pa.z - 5], [pa.x - 23.6, pa.z + 5], [ni.x + 4.4, ni.z - 3.2], ...(PROPILEU_NOVO ? [[pr.x + 9.6, pr.z - 4.5], [pr.x + 9.6, pr.z + 2.6]] : [[pr.x + 6.2, pr.z - 5.2], [pr.x + 6.2, pr.z + 5.2]])];
  for (const [x, z] of lamp) lamparina(B, x, z, Y); VIDA_ACRO.lamparinas = lamp.length;

  // ---------- estelas com decretos, ao longo da Via Sagrada (lado sul, antes do Partenon) ----------
  const estela = texEstela(), matEst = new THREE.MeshLambertMaterial({ map: estela });
  const ESTELAS = [[33.5, 81.6, .1], [36, 82.2, -.05], [38.6, 81.8, .08], [46.5, 81.4, -.1], [49, 81.9, .04]];
  for (const [x, z, r] of ESTELAS) {
    B.box(x, Y, z, .9, .25, .5, r, 0xc9bfa5);                                  // base
    const s = new THREE.Mesh(new THREE.BoxGeometry(.62, 1.9, .14), [matEst, matEst, new THREE.MeshLambertMaterial({ color: 0xe0d6c0 }), new THREE.MeshLambertMaterial({ color: 0xe0d6c0 }), matEst, matEst]);
    s.position.set(x, Y + .25 + .95, z); s.rotation.y = Math.PI + r; scene.add(s);   // escrita dos dois lados (opistógrafa), de frente para a Via Sagrada
    B.parte(new THREE.ConeGeometry(.46, .3, 4, 1), 0xe0d6c0, x, Y + 2.3, z, { ry: Math.PI / 4 + r, sz: .35 });   // coroamento
    addCirc(x, z, .45, 'estela');
  }

  // ---------- estátuas votivas de bronze (lado norte da Via Sagrada, entre os Propileus e a Prómacos) ----------
  estatuaBronze(scene, 33.2, 68.4, Math.PI * .85, 1.05, { tunic: 0xffffff, himation: 0xffffff, beard: true }, f => { f.arms[1].rotation.x = -.9; });   // um cidadão que agradece
  estatuaBronze(scene, 37.2, 67.6, Math.PI, 1.05, { short: true, beard: false }, (f, b) => { f.arms[0].rotation.x = -.3; f.arms[1].rotation.x = -.5;   // um jovem atleta vencedor, com o disco
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .04, 14), b); d.rotation.x = Math.PI / 2; d.position.set(.22, 1.05, .12); f.g.add(d); });
  // Atena Hígia ("a que dá saúde"), dedicada pelos atenienses depois da peste; base assinada por Pirro, junto da coluna sul do pórtico leste
  estatuaBronze(scene, pr.x + (PROPILEU_NOVO ? 8.7 : 6.4), pr.z + (PROPILEU_NOVO ? 6.4 : 7.4), -Math.PI / 2, 1.35, { dress: true, veil: null }, (f, b) => {
    f.arms[1].rotation.x = -.6;
    const lanca = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.6, 6), b); lanca.position.set(.3, 1.3, .15); f.g.add(lanca);
    const elmo = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 6, 0, Math.PI * 2, 0, Math.PI * .6), b); elmo.position.y = 1.78; f.g.add(elmo);
  });

  // ---------- memorial das Guerras Médicas: tambores de coluna e blocos do templo queimado pelos persas, na face externa da muralha norte ----------
  const h = PLANTA.terrain_hills.find(o => o.id === 'acropole'), N = 84, Pts = [], M = MONTANHA_NOVA ? new Batch() : B;   // na montanha nova, o memorial faz parte da muralha modelada
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = .81 / Math.pow(Math.abs(c) ** 3 + Math.abs(s) ** 3, 1 / 3); Pts.push([h.x + h.rx * c * k, h.z + h.rz * s * k]); }
  for (let i = 0; i < N; i++) {
    const a = Pts[i], b = Pts[(i + 1) % N], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (mz > h.z - 20 || mx < 36 || mx > 88) continue;                       // só o trecho norte, de frente para a Ágora
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = tz, nz = -tx;   // normal para fora (norte)
    const ang = Math.atan2(tx, tz);
    if (mx < 52) { for (let k = -1; k <= 1; k += 2) M.box(mx + tx * k * L / 4 + nx * .58, Y - .2, mz + tz * k * L / 4 + nz * .58, L / 2 - .1, .7, .1, ang + Math.PI / 2, k > 0 ? 0x2f4f8f : 0xd6ccb4); continue; }   // tríglifos e métopas
    for (const k of [-.25, .25]) M.parte(new THREE.CylinderGeometry(.75, .75, .2, 16), 0xd6ccb4, mx + tx * k * L + nx * .6, Y - .3, mz + tz * k * L + nz * .6, { rx: Math.PI / 2, ry: Math.atan2(nx, nz) });   // tambores
  }

  if (MONTANHA_NOVA) { const m = M.mesh(); scene.add(m); pecaAntiga(m); }
  scene.add(B.mesh());
  canteiroErecteion(scene, Y);
  sacrificio(scene, Y);
  visitantes(scene);
  construirBrauronion(scene, Y);
}

// D-060, etapa 5. Recinto reduzido de Ártemis Braurônia ao sul das estelas.
// Pátio e pórtico são uma interpretação para o jogo, dentro da área aprovada.
function construirBrauronion(scene, y) {
  const B = new Batch(), R = new Batch();
  const x = 42, z = 91, w = 12, d = 8, t = .46;
  const norte = z - d / 2 + t / 2, sul = z + d / 2 - t / 2;
  const muro = (cx, cz, largura, profundidade, h) => {
    B.box(cx, y - .04, cz, largura, h, profundidade, 0, PEDRA);
    addOBB(cx, cz, largura / 2, profundidade / 2, 0, 'brauronion');
  };
  muro(x, sul, w, t, 2.7);
  for (const lado of [-1, 1]) {
    muro(x + lado * (w / 2 - t / 2), z, t, d - 2 * t, 1.55);
    muro(x + lado * 3.75, norte, 4.5, t, 1.1); // vão central aberto de 3 u
  }

  // Piso rente à rocha e pórtico encostado no fundo do recinto.
  B.box(x, y - .03, z, w - 2 * t, .065, d - 2 * t, 0, 0xcbbd9e);
  for (const dx of [-4.5, -1.5, 1.5, 4.5]) {
    const frente = z + 1.65;
    B.parte(new THREE.CylinderGeometry(.15, .2, 2.15, 10), MARMORE, x + dx, y + 1.11, frente);
    B.box(x + dx, y + 2.14, frente, .43, .16, .43, 0, MARMORE);
    addCirc(x + dx, frente, .21, 'brauronion-coluna');
  }
  B.box(x, y + 2.28, z + 1.65, 11.1, .22, .35, 0, MADEIRA);
  R.parte(new THREE.BoxGeometry(11.4, .17, 2.45), 0xa65436, x, y + 2.61, z + 2.7, { rx: -.15 });

  // Pequena base votiva no pátio, deixando livre a passagem desde a entrada.
  B.box(x - 3.25, y + .035, z - .15, 1.05, .72, .8, 0, MARMORE);
  B.box(x - 3.25, y + .755, z - .15, 1.2, .13, .94, 0, PEDRA);
  addOBB(x - 3.25, z - .15, .6, .47, 0, 'brauronion-base');
  const recinto = B.mesh(), cobertura = R.mesh();
  recinto.name = 'Brauronion';
  cobertura.name = 'Pórtico do Brauronion';
  scene.add(recinto, cobertura);
  OCLUSORES.push(recinto, cobertura);
}

/* ---------- canteiro do Erecteion: dois pedreiros, um carregador e o supervisor com a tábua ---------- */
function canteiroErecteion(scene, Y) {
  const er = LOC.erechtheion, B = new Batch(), z = er.z + (ERECTEION_NOVO ? 10.4 : 7.8), NOVO = ERECTEION_NOVO;   // com o prédio novo, o canteiro fica a sudeste, sem tapar as Cariátides
  const blocos = NOVO ? [[er.x + 1.2, z + .2], [er.x + 8.6, z + .4]] : [[er.x - 8.5, z - .9], [er.x + 7.8, z - .9]];   // nas duas pontas do canteiro: o cartão do Erecteion fica no meio, livre
  for (const [x, bz] of blocos) { B.box(x, Y, bz, 1.4, .7, .9, .1, 0xe6dfcc); addCirc(x, bz, .7, 'erecteion-bloco'); }
  B.box(er.x + (NOVO ? 7.2 : 9.4), Y, z + .3, .5, .35, .5, 0, 0x8a6a45);   // caixa de ferramentas
  scene.add(B.mesh());
  const roupa = [{ tunic: 0x8a7a62, short: true, beard: true }, { tunic: 0x76764f, short: true, beard: false, cap: 0x8c6c4e }];
  blocos.forEach(([x, bz], i) => {
    const f = criarNpc(scene, roupa[i], x - .2, bz + 1.1, [x, bz]);   // pedreiro batendo o cinzel
    f.kneel = i === 0; if (f.kneel) f.g.position.y -= .3;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.06, .3, .06), new THREE.MeshLambertMaterial({ color: 0x5a3a22 })); m.position.set(.2, .7, .35); if (!NOVO) f.arms[1].add(m);   // no corpo animado o martelo ficava solto no ar
    f.tarefa = t => { f.arms[1].rotation.x = -1.3 + Math.sin(t * 7 + i) * .45; f.arms[0].rotation.x = -.9; };
    VIDA_ACRO.pedreiros.push(f);
  });
  const sup = criarNpc(scene, { tunic: 0xe4dac4, himation: 0x58627a, beard: true, hair: 0x6a6a64 }, er.x + (NOVO ? 6.2 : 5.2), z + .7, [er.x, er.z]);   // epistates (supervisor) com a tábua
  const tab = new THREE.Mesh(new THREE.BoxGeometry(.32, .44, .04), new THREE.MeshLambertMaterial({ color: 0xd9cfb6 })); tab.position.set(.1, 1.2, .3); tab.rotation.x = -.4; sup.g.add(tab);
  sup.tarefa = () => { sup.arms[0].rotation.x = -.9; sup.arms[1].rotation.x = -.7; };
  const car = criarNpc(scene, { tunic: 0x985c44, short: true, beard: true }, er.x + (NOVO ? 3 : -5.6), z + 1.3, NOVO ? [er.x + 3, er.z] : [er.x - 8.5, z - .9]);   // carregador com o cesto de pedras no ombro
  const ces = new THREE.Mesh(new THREE.CylinderGeometry(.26, .2, .3, 10), new THREE.MeshLambertMaterial({ color: 0xa8825a })); ces.position.set(-.25, 1.62, 0); car.g.add(ces); car.bodyItems.push(ces);
  car.tarefa = () => { car.arms[0].rotation.x = -2.6; };
  VIDA_ACRO.pedreiros.push(sup, car);
}

/* ---------- Grande Altar: fogo, sacerdotisa, jovem com o cesto, homem com a ovelha e fiéis (sem colisor: a área ritual fica livre) ---------- */
function sacrificio(scene, Y) {
  const { x, z } = ALTAR, top = Y + 2.1;
  const fogo = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0xffa040 })); fogo.position.set(x, top + .5, z); scene.add(fogo);
  const fumaca = new THREE.Mesh(new THREE.ConeGeometry(.7, 3.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfd4d8, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }));
  fumaca.position.set(x, top + 2.6, z); fumaca.rotation.x = Math.PI; scene.add(fumaca);
  Object.assign(VIDA_ACRO, { fogo, fumaca });
  const pessoa = (o, px, pz, olhar, extra) => {
    const f = criarFigura(o); f.g.position.set(px, groundY(px, pz), pz); f.g.rotation.y = Math.atan2(olhar[0] - px, olhar[1] - pz);
    scene.add(f.g); f.x = px; f.z = pz; registrarNpc(f); if (extra) extra(f); VIDA_ACRO.altar.push(f); return f;
  };
  pessoa({ dress: true, tunic: 0xefe6d2, veil: 0xd8c6a4, hair: 0x2e2018 }, x + 4.2, z - .6, [x, z], f => { f.gesture = 1.7; f.tarefa = () => { f.raiseT = 0; }; });   // sacerdotisa
  pessoa({ dress: true, tunic: 0xe9e1cf, veil: null }, x + 4.6, z + 1.6, [x, z], f => {   // jovem com o cesto sagrado (kanoun) na cabeça: grãos de cevada e a faca escondida
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.3, .2, .16, 12), new THREE.MeshLambertMaterial({ color: 0xc9a24a })); c.position.y = 1.92; f.g.add(c); f.headItems.push(c);
    f.tarefa = () => { f.arms[1].rotation.x = -2.9; }; f.g.scale.setScalar(.9);
  });
  const pastor = pessoa({ tunic: 0x8a7a62, short: true, beard: true }, x + 7.6, z + 2.6, [x, z], f => { f.tarefa = () => { f.arms[0].rotation.x = -.6; }; });
  // a ovelha do sacrifício (modelo novo, D-085; o sheep.glb do 0 A.D. só entra se o novo não carregar) e a novilha da Panateneias, sem colisor
  criarVivoNoMundo(scene, 'sheep', x + 6.9, z + 2, { s: .9, olhar: [x, z], tag: 'ovelha-altar' }).then(v => {
    if (!v) colocarPeca('0ad/sheep.glb', null, scene, { x: x + 6.9, y: groundY(x + 6.9, z + 2), z: z + 2, s: .55, rot: -Math.PI / 2 });
  });
  criarVivoNoMundo(scene, 'dairy-cow', x + 7.4, z - 3.6, { s: .85, olhar: [x, z], pasto: true, tag: 'novilha-altar' });
  pessoa({ tunic: 0xe4dac4, himation: 0x985c44, beard: true }, x + 9.4, z - 1.2, [x, z], f => { f.raiseT = 1; });   // fiéis rezam de braços erguidos
  pessoa({ dress: true, tunic: 0x58627a, veil: 0xcfc0a0 }, x + 9.8, z + .4, [x, z], f => { f.raiseT = 1; });
  VIDA_ACRO.pastor = pastor;
}

/* ---------- visitantes que vão e voltam pela Via Sagrada (Propileus ↔ altar), pelo corredor livre z ≈ 74 ---------- */
const ROTA = [[PROPILEU_NOVO ? 34.6 : 32, 75.5], [44, 73.5], [60, 73.5], [74, 72], [80, 70.5], [74, 72], [60, 73.5], [44, 73.5]];
function visitantes(scene) {
  [{ tunic: 0xe4dac4, himation: 0x76764f, beard: true }, { dress: true, tunic: 0x985c44, veil: 0xd8c6a4 }].forEach((o, i) => {
    const f = criarFigura(o); scene.add(f.g);
    const w = { f, i: i ? 4 : 1, x: ROTA[i ? 3 : 0][0] + i * .8, z: ROTA[i ? 3 : 0][1] + i * .8, espera: i * 2, sp: .95 + i * .1, dx: i ? .8 : 0 };
    if (i) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.18, .14, .1, 10), new THREE.MeshLambertMaterial({ color: 0xc98a3a })); p.position.set(-.3, 1.0, .25); f.g.add(p); f.bodyItems.push(p); f.tarefa = () => { f.arms[0].rotation.x = -.8; }; }   // bolo de oferenda
    VIDA_ACRO.visitantes.push(w);
  });
}

export function atualizarVidaAcropole(dt, t) {
  const perto = Math.hypot(P.x - ALTAR.x, P.z - ALTAR.z) < 95;
  if (VIDA_ACRO.fogo) { VIDA_ACRO.fogo.visible = VIDA_ACRO.fumaca.visible = perto; if (perto) { VIDA_ACRO.fogo.scale.set(1 + Math.sin(t * 9) * .08, 1 + Math.sin(t * 13) * .15, 1); VIDA_ACRO.fumaca.rotation.y = t * .3; } }
  for (const w of VIDA_ACRO.visitantes) {
    w.f.g.visible = perto; if (!perto) continue;
    const [tx, tz] = ROTA[w.i], ax = tx + w.dx, d = Math.hypot(ax - w.x, tz - w.z); let sp = 0;
    if (w.espera > 0) w.espera -= dt;
    else if (d < .3) { w.i = (w.i + 1) % ROTA.length; if (w.i === 4 || w.i === 0) w.espera = 6; }
    else if (Math.hypot(P.x - w.x, P.z - w.z) > 1.2) {
      sp = w.sp; w.x += (ax - w.x) / d * sp * dt; w.z += (tz - w.z) / d * sp * dt;
      let da = Math.atan2(ax - w.x, tz - w.z) - w.f.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.f.g.rotation.y += da * Math.min(1, dt * 5);
    }
    w.f.g.position.set(w.x, groundY(w.x, w.z), w.z); w.f.anim(dt, sp); if (w.f.tarefa) w.f.tarefa(t);
  }
}
