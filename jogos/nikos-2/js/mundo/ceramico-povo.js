// Cerâmico, vida cotidiana (Fase 8.1): a taverna do bairro (kapeleion) e o mensageiro (hemeródromo) que corre pela estrada do Dípilo.
// Do Nikos 1.0 ("A TAVERNA" e "O MENSAGEIRO"). A taverna fica no Cerâmico, de frente para a rua das Oficinas (o original a punha num ponto
// livre qualquer perto da ágora: aqui a posição é escolhida na Planta C, D-047). O mensageiro corre de leste a oeste pela rua Panatenaica
// até o Dípilo e segue pela estrada da Academia (a de Esparta, no original, seguia para o sul).
import { P } from '../estado.js';
import { groundY, addOBB, addCirc, addPisoOBB, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLBLocal, colocarPeca } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { cortar } from '../missao/agora-conversas.js';

const PECA = 'gregos/classical-pottery-set.glb';
const MODELO_TAVERNA = 'modelos/ceramico/taverna.glb';
let materiaisCobertura = [], opacidadeCobertura = 1;
export const TAVERNA = { x: -131, z: -67, rot: 0, w: 8, d: 6, frente: [0, 0], telhado: null, g: null, modelo: null, carregamento: null };
export const MENSAGEIRO = { f: null, x: 0, z: 0, ponto: [-97.8, -89] };
const ROTA = [[-100, -87.6], [-110, -93], [-124, -103], [-136, -114.4], [-149.9, -118.1], [-155, -128], [-160, -136], [-185, -156], [-205, -165], [-225, -181], [-245, -195]];

const lam = c => new THREE.MeshLambertMaterial({ color: c });

export function construirCeramicoPovo(scene) { taverna(scene); mensageiro(scene); }

/* ---------- a taverna: três paredes e telhado, frente aberta com toldo, balcão com jarros, três mesas, cinco fregueses e a taverneira ---------- */
function taverna(scene) {
  const { x, z, rot, w: Wd, d: Dp } = TAVERNA, y0 = groundY(x, z), c = Math.cos(rot), s = Math.sin(rot);
  const W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const reserva = new THREE.Group(); reserva.name = 'taverna-reserva'; scene.add(reserva);
  const B = new Batch(), dados = new Batch(), caixa = (lx, y, lz, ww, h, dd, hex) => { const [px, pz] = W(lx, lz); B.box(px, y0 + y, pz, ww, h, dd, rot, hex); };
  caixa(0, 0, 0, Wd + .6, .2, Dp + .6, 0xbfb7a3);                                                   // piso de pedra
  caixa(0, .2, -Dp / 2, Wd, 3.2, .3, 0xe6d9bb); for (const k of [-1, 1]) caixa(k * Wd / 2, .2, 0, .3, 3.2, Dp, 0xe6d9bb);   // três paredes
  for (const k of [-1, 1]) caixa(k * (Wd / 2 - .2), 0, Dp / 2 + 2, .14, 2.7, .14, 0x8a6a45);      // postes do toldo
  caixa(0, 0, Dp / 2, Wd - .6, .12, .12, 0x5a3a22);                                                  // soleira
  // balcão (jarros enterrados) e mesas com dados e taças
  caixa(-1.5, .2, -1.6, 3, 1, .7, 0x8a6a45); caixa(-1.5, 1.2, -1.6, 3.1, .1, .8, 0x6b4a2a);
  for (let i = 0; i < 3; i++) { const [px, pz] = W(-2.4 + i * .9, -1.6); B.parte(new THREE.CylinderGeometry(.22, .18, .2, 12), 0x8a4e30, px, y0 + 1.32, pz); }
  const tacasReserva = new THREE.Group(); reserva.add(tacasReserva);
  const mesas = [[1.6, -.6], [2.2, 1.6], [-1.2, 1.2]];
  for (const [mx, mz] of mesas) {
    const [px, pz] = W(mx, mz); B.parte(new THREE.CylinderGeometry(.55, .55, .06, 16), 0x8a6a45, px, y0 + .92, pz); B.parte(new THREE.CylinderGeometry(.04, .04, .7, 6), 0x8a6a45, px, y0 + .55, pz);
    for (let k = 0; k < 4; k++) B.box(px - .15 + k * .1, y0 + .96, pz + ((k * 7) % 3 - 1) * .08, .05, .05, .05, 0, 0xe8e0d0);   // astrágalos
    for (let k = 0; k < 4; k++) {
      const [dx, dz] = W(mx - .235 + k * .09, mz + .23 + (k % 2) * .05);
      dados.box(dx, y0 + .923, dz, .05, .04, .05, rot, 0xe8e0d0);
    }
    const [qx, qz] = W(mx + .25, mz - .2);
    colocarPeca('lowpoly/kylix_cup.glb', null, tacasReserva, { x: qx, y: y0 + .95, z: qz, s: .28 }).then(taca => {
      if (taca) return;
      const reserva = new THREE.Mesh(new THREE.CylinderGeometry(.09, .05, .07, 8), new THREE.MeshLambertMaterial({ color: 0x8a4a2a }));
      reserva.position.set(qx, y0 + .99, qz);
      tacasReserva.add(reserva);
    });
    addCirc(px, pz, 1.0, 'taverna-mesa');
  }
  reserva.add(B.mesh());
  // telhado e toldo: malha à parte (translúcida com Nikos dentro)
  const BR = new Batch();
  const [rx, rz] = W(0, 0); BR.box(rx, y0 + 3.4, rz, Wd + .6, .25, Dp + .6, rot, 0x9a5a3a);
  const [ax, az] = W(0, Dp / 2 + 1); BR.box(ax, y0 + 2.75, az, Wd, .08, 2.2, rot, 0x9a5a38);
  const tm = BR.mesh(); tm.material = new THREE.MeshLambertMaterial({ vertexColors: true });
  reserva.add(tm); TAVERNA.telhado = tm;
  materiaisCobertura = [tm.material]; opacidadeCobertura = 1;
  // colisões: fundo, lados e balcão (a frente fica aberta)
  const [fx, fz] = W(0, -Dp / 2); addOBB(fx, fz, Wd / 2, .3, -rot, 'taverna-fundo');
  for (const k of [-1, 1]) { const [lx, lz] = W(k * Wd / 2, 0); addOBB(lx, lz, .3, Dp / 2, -rot, 'taverna-lado'); }
  const [bx, bz] = W(-1.5, -1.6); addOBB(bx, bz, 1.5, .4, -rot, 'taverna-balcao');
  TAVERNA.frente = W(0, Dp / 2 + 3.2);
  // ânforas na prateleira do fundo (modelo do pacote de cerâmica)
  const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = rot; scene.add(g); TAVERNA.g = g;
  const detalhesReserva = new THREE.Group(); detalhesReserva.name = 'taverna-detalhes-reserva'; g.add(detalhesReserva);
  const brasa = new THREE.MeshBasicMaterial({ color: 0xffb040 });
  const ferro = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  for (const lx of [-2, 1.5]) {
    const chama = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), brasa);
    chama.position.set(lx, 2.5, 0);
    const haste = new THREE.Mesh(new THREE.BoxGeometry(.02, .6, .02), ferro);
    haste.position.set(lx, 2.85, 0);
    detalhesReserva.add(chama, haste);
  }
  for (let i = 0; i < 5; i++) colocarPeca(PECA, i % 2 ? 'Amphora_Lidded' : 'Amphora_Tall', detalhesReserva, { x: -3.4 + i * .75, z: -2.6, s: .15, rot: i });
  // fregueses sentados (jogam e discutem; um braço sobe e desce) e a taverneira
  const pessoas = [[1.6, -1.35, 0, { tunic: 0x76764f, beard: true }], [1.6, .15, Math.PI, { tunic: 0x985c44, short: true }], [2.95, 1.6, -Math.PI / 2, { tunic: 0x58627a, beard: true, cap: 0x6a6a64 }],
    [1.45, 1.6, Math.PI / 2, { tunic: 0x8a7a62, beard: true }], [-1.2, .45, 0, { tunic: 0x6a6a64, beard: true, hair: 0x9a948a }]];
  const fregueses = pessoas.map(([lx, lz, a, o], i) => {
    const f = criarFigura(o); f.seated = true; f.legs.forEach(l => { l.visible = false; });
    f.g.position.set(lx, .46 - .72, lz); f.g.rotation.y = a; g.add(f.g); f.gesture = i % 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .18, .42, 10), lam(0x8a6a45)); b.position.set(lx, .21, lz); detalhesReserva.add(b);
    const [wx, wz] = W(lx, lz); f.x = wx; f.z = wz; registrarNpc(f); cortar(f); return f;
  });
  const dona = criarFigura({ dress: true, tunic: 0x7a2f5a, veil: 0xd8c6a4 }); dona.g.position.set(-1.5, 0, -2.3); g.add(dona.g); dona.gesture = 2;
  { const [wx, wz] = W(-1.5, -2.3); dona.x = wx; dona.z = wz; registrarNpc(dona); cortar(dona); }
  fregueses.forEach((f, i) => { f.tarefa = t => { f.arms[1].rotation.x = -.4 - Math.max(0, Math.sin(t * 1.7 + i)) * .6; }; });

  // A construção original fica visível até o GLB completo estar pronto.
  TAVERNA.carregamento = carregarGLBLocal(MODELO_TAVERNA).then(gltf => {
    const modelo = gltf.scene.clone(true), grupos = new Set(), translucidos = [], paredes = [];
    let estante;
    modelo.traverse(o => {
      if (!o.isMesh) return;
      let parte = o;
      while (parte !== modelo && !parte.userData.grupo_validacao) parte = parte.parent;
      const grupo = parte.userData.grupo_validacao;
      grupos.add(grupo);
      if (grupo === 'cobertura' || grupo === 'tecido') translucidos.push(o);
      if (grupo === 'corpo' && /^(Fundo|Leste|Oeste)/.test(parte.name)) paredes.push(o);
      if (grupo === 'utensilios' && parte.name.startsWith('Estante')) estante = parte;
    });
    const esperados = ['corpo', 'cobertura', 'apoios_toldo', 'tecido', 'moveis', 'utensilios'];
    if (grupos.size !== esperados.length || !esperados.every(grupo => grupos.has(grupo)) || !paredes.length || !estante) {
      throw new Error('Grupos incompletos no modelo da taverna');
    }
    const materiais = new Map();
    const clonar = m => {
      if (!materiais.has(m)) materiais.set(m, m.clone());
      return materiais.get(m);
    };
    for (const o of translucidos) {
      o.material = Array.isArray(o.material) ? o.material.map(clonar) : clonar(o.material);
    }
    modelo.updateMatrixWorld(true);
    const caixaEstante = new THREE.Box3().setFromObject(estante);
    const centro = caixaEstante.getCenter(new THREE.Vector3()), tamanho = caixaEstante.getSize(new THREE.Vector3());
    if (caixaEstante.isEmpty()) throw new Error('Estante vazia na taverna');
    for (const m of materiais.values()) aplicarOpacidade(m, opacidadeCobertura);

    modelo.name = 'taverna-modelo';
    g.add(modelo);
    g.updateMatrixWorld(true);
    OCLUSORES.push(...paredes);
    addPisoOBB(x, z, (Wd + .6) / 2, (Dp + .6) / 2, -rot, y0 + .2);
    for (const [lx, lz] of pessoas) addCirc(...W(lx, lz), .189, 'taverna-banqueta');
    // Os postes do toldo aparecem sobre a rota dos passantes, que deve ficar livre.
    addOBB(...W(centro.x, centro.z), tamanho.x / 2, tamanho.z / 2, -rot, 'taverna-estante');
    fregueses.forEach(f => { f.g.position.y = .618 - .72; });
    dona.g.position.y = .2;

    const malhaDados = dados.mesh(); malhaDados.name = 'taverna-astragalos'; scene.add(malhaDados);
    materiaisCobertura = [...materiais.values()];
    TAVERNA.telhado = translucidos[0];
    TAVERNA.modelo = modelo;
    scene.remove(reserva);
    g.remove(detalhesReserva);
    return true;
  }).catch(erro => {
    console.warn('Taverna: usando a construção de reserva.', erro?.message || erro);
    return false;
  });
}

/* ---------- o mensageiro: corre pela estrada, para um tempo no começo e recomeça (hemeródromo) ---------- */
function mensageiro(scene) {
  const f = criarFigura({ tunic: 0xd8c6a4, short: true, beard: true, hair: 0x3b2a1e, cap: 0x8c6c4e }); scene.add(f.g); MENSAGEIRO.f = f; cortar(f);
  const run = { i: 0, x: ROTA[0][0], z: ROTA[0][1], espera: 14, sp: 5.2 }; MENSAGEIRO.x = run.x; MENSAGEIRO.z = run.z;
  f.g.position.set(run.x, groundY(run.x, run.z), run.z); f.x = run.x; f.z = run.z;
  MENSAGEIRO.passo = dt => {
    if (run.espera > 0) run.espera -= dt;
    else {
      const [tx, tz] = ROTA[run.i + 1], dx = tx - run.x, dz = tz - run.z, d = Math.hypot(dx, dz);
      if (d < .4) { run.i++; if (run.i >= ROTA.length - 1) { run.i = 0; [run.x, run.z] = ROTA[0]; run.espera = 20; } }
      else { run.x += dx / d * run.sp * dt; run.z += dz / d * run.sp * dt; f.g.rotation.y = Math.atan2(dx, dz); }
    }
    f.x = MENSAGEIRO.x = run.x; f.z = MENSAGEIRO.z = run.z;
    const perto = Math.hypot(P.x - run.x, P.z - run.z) < 90; if (f.g.visible !== perto) f.g.visible = perto;
    if (perto) { f.g.position.set(run.x, groundY(run.x, run.z), run.z); f.anim(dt, run.espera > 0 ? 0 : run.sp); }
  };
}

function aplicarOpacidade(m, opacidade) {
  m.opacity = opacidade;
  const tr = opacidade < 1;
  if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; }
}

export function atualizarCeramicoPovo(dt) {
  if (MENSAGEIRO.passo) MENSAGEIRO.passo(dt);
  // telhado da taverna translúcido com Nikos dentro
  if (!materiaisCobertura.length) return;
  const { x, z, w, d, rot } = TAVERNA, dx = P.x - x, dz = P.z - z, c = Math.cos(rot), s = Math.sin(rot), lx = dx * c - dz * s, lz = dx * s + dz * c;
  const dentro = Math.abs(lx) < w / 2 && lz > -d / 2 && lz < d / 2 + .3, alvo = dentro ? .25 : 1;
  if (opacidadeCobertura === alvo) return;
  opacidadeCobertura += Math.sign(alvo - opacidadeCobertura) * Math.min(.08, Math.abs(alvo - opacidadeCobertura));
  for (const m of materiaisCobertura) aplicarOpacidade(m, opacidadeCobertura);
}
