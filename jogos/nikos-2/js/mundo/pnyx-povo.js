import { conversa } from './conversa-pnyx.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { montarAssembleia } from './pnyx-assembleia-3d.js';
import { montarViva } from './pnyx-viva.js';
import { renderer } from '../motor/cena.js';
import { BAIXO } from '../config.js';
// Pnyx I, vida política (D-053, lote 2): a multidão de cidadãos (malhas instanciadas, como no Nikos 1.0, com os braços que se levantam na votação),
// a borda rala da multidão mais ao fundo (antes um arco de cones, trocado em 19/12/2026), o orador na bema (e Nícias, Alcibíades, o arauto e dois oradores dos debates, que se revezam no mesmo
// lugar), os seis prítanes sentados no banco e o escriba com a tábua. Do original: bloco "multidão na Pnyx", "orador na bema e prítanes" e o escriba.
// A multidão não bloqueia o caminho: deixa um corredor livre ao longo da estrada da Ágora e da estrada das Muralhas Longas e uma vaga para Nikos.
import { P } from '../estado.js';
import { PNYX } from './pnyx.js';
import { D } from './planta.js';
import { groundY, canStand } from './colisao.js';
import { criarFigura, clothGeo } from '../personagens/figura.js';
import { criarNpc, registrarNpc } from '../personagens/npcs.js';
import { cortar } from '../missao/agora-conversas.js';
import { segNearest } from '../util.js';

const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e, 0xe9e1cf, 0x8a7a62];
const SKIN = [0xc08a62, 0xb4865f, 0xd2a682, 0xa8754f, 0xcf9a72];
export const POVO = { n: 0, cidadaos: [], vaga: [0, 0], vagaRot: 0, bracos: null, oradores: {}, ativo: 'geral', prytanes: [], escriba: null, sujo: false };
let semente = 415415;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

const distEstrada = (x, z) => {
  let m = 1e9;
  for (const id of ['pnyx', 'longas']) { const r = D.roads.find(q => q.id === id); for (let i = 0; i < r.points.length - 1; i++) m = Math.min(m, segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]).d); }
  return m;
};

export async function construirPnyxPovo(scene) {
  if (!PNYX.ok) return POVO;
  const { bema, up, v: vv } = PNYX, bx = bema.x, bz = bema.z;
  const giro = PNYX.rot;   // para onde a encosta sobe (os cidadãos)
  // ---------- os seis prítanes no banco de pedra (original: em pé ao lado da bema; aqui sentados no banco, voltados para a encosta) e o escriba ----------
  const B = PNYX.banco;
  for (let i = 0; i < 6; i++) {
    const [x, z] = B.L(-2.5 + i * 1.0, .2), f = criarFigura({ tunic: 0xe9e1cf, himation: 0x6a3b2b, beard: true, hair: i % 2 ? 0x9a948a : 0x2e2018 });
    f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.g.position.set(x, B.y - .72, z); f.g.rotation.y = giro; scene.add(f.g); f.x = x; f.z = z;
    registrarNpc(f); cortar(f); POVO.prytanes.push(f);
  }
  { const [x, z] = bema.L(6.7, 2.8), e = criarNpc(scene, { tunic: 0xd4c3a3, beard: true, himation: 0x8c6c4e }, x, z, [x + up[0] * 5, z + up[1] * 5]); POVO.escriba = e; cortar(e);
    const [tx, tz] = bema.L(6.7, 3.0), tab = new THREE.Mesh(new THREE.BoxGeometry(.38, .53, .06), new THREE.MeshLambertMaterial({ color: 0xe8e0cc })); tab.position.set(tx, groundY(tx, tz) + 1.31, tz); tab.rotation.set(0, giro, .22); scene.add(tab); }

  // ---------- multidão: fileiras em arco em volta da bema, de 6 a 25 u, de frente para ela ----------
  // As fileiras são só a base: cada pessoa sai um pouco do lugar (para a multidão não parecer um desfile) e a borda de cima, de 21 u para fora,
  // é mais rala, como o fim de uma multidão de verdade. Isso substitui o "arco decorativo" de 34 cones do Nikos 1.0, que ao lado das pessoas
  // parecia cone de trânsito (visto pelo professor em 19/12/2026).
  const rp = (() => { let s = 90210; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();   // sorteio só da posição: as cores da multidão não mudam
  const cru = [];
  for (let r = 6, fila = 0; r <= 25.2; r += 1.6, fila++) {
    const n = Math.floor(r * 2.5 / 1.05);
    for (let k = 0; k < n; k++) {
      const a = -1.25 + 2.5 * (k + .5 * (fila % 2)) / n, x = bx + r * (up[0] * Math.cos(a) + vv[0] * Math.sin(a)), z = bz + r * (up[1] * Math.cos(a) + vv[1] * Math.sin(a));
      cru.push({ r, x, z, vaga: fila === 4 && k === Math.floor(n * .62), borda: r > 21 });
    }
  }
  const lista = [], lugar = cru.find(c => c.vaga);
  for (const c of cru) {
    let { x, z } = c;
    if (c.vaga) { POVO.vaga = [x, z]; POVO.vagaRot = Math.atan2(bx - x, bz - z); continue; }   // o lugar de Nikos
    const sorteio = [rp(), rp(), rp()];
    if (c.borda && sorteio[0] < .6) continue;                                                  // a borda de cima é rala
    if (Math.hypot(x - lugar.x, z - lugar.z) > 2.4) {                                           // ninguém se mexe junto da vaga de Nikos
      const ur = [(x - bx) / c.r, (z - bz) / c.r], dr = (sorteio[1] - .5) * .9, dt = (sorteio[2] - .5) * .5;   // um pouco para frente/trás e para o lado
      x += ur[0] * dr - ur[1] * dt; z += ur[1] * dr + ur[0] * dt;
    }
    if (!canStand(x, z) || distEstrada(x, z) < 2.4) continue;                                   // corredores livres e nada dentro de muro
    lista.push({ x, z, y: groundY(x, z), rot: Math.atan2(bx - x, bz - z), raise: 0, target: 0 });
  }
  const N = POVO.n = lista.length; POVO.cidadaos = lista;
  const perfil = [[.25, .02], [.24, .4], [.21, .9], [.2, 1.12], [.215, 1.32], [.2, 1.45], [.09, 1.53]];
  const branco = (r = .95) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r });
  const corpo = new THREE.InstancedMesh(clothGeo(perfil, 10, .09, 10), branco(), N);
  const cabeca = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 8, 6).scale(.94, 1.13, 1.04), branco(.62), N);
  const cabelo = new THREE.InstancedMesh(new THREE.SphereGeometry(.118, 8, 4, 0, Math.PI * 2, 0, Math.PI * .58), new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: .8 }), N);
  const bracos = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .035, .66, 6).translate(0, .33, 0), new THREE.MeshStandardMaterial({ color: 0xc08a62, roughness: .8 }), N);
  const o = new THREE.Object3D(), cor = new THREE.Color();
  lista.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.rot, 0); o.scale.set(1, .92 + rnd() * .14, 1); o.updateMatrix(); corpo.setMatrixAt(i, o.matrix);
    corpo.setColorAt(i, cor.setHex(TUN[Math.floor(rnd() * TUN.length)]));
    o.position.set(p.x, p.y + 1.66, p.z); o.scale.set(1, 1, 1); o.updateMatrix(); cabeca.setMatrixAt(i, o.matrix); cabeca.setColorAt(i, cor.setHex(SKIN[i % SKIN.length]));
    o.position.set(p.x, p.y + 1.675, p.z); o.updateMatrix(); cabelo.setMatrixAt(i, o.matrix);
  });
  for (const m of [corpo, cabeca, cabelo, bracos]) { m.frustumCulled = false; scene.add(m); }
  corpo.castShadow = cabeca.castShadow = true; POVO.bracos = bracos;
  POVO.sujo = true; atualizarBracos(1);

  // ---------- oradores: um por vez na bema (o do original é o "geral"; Nícias, Alcibíades e o arauto vêm da assembleia da Sicília) ----------
  const T = PNYX.tribuna;
  const figs = {
    geral: { tunic: 0xf2ead9, himation: 0x2f4a6a, beard: true }, arauto: { tunic: 0xf2ead9, himation: 0x7a3b2b, beard: true, hair: 0x2e2018 },
    nicias: { tunic: 0xf2ead9, himation: 0x6a6a5a, beard: true, hair: 0x9a948a }, alcibiades: { tunic: 0xf2ead9, himation: 0x8c3b2a, hair: 0xb48a3c },
    orador1: { tunic: 0xe9e1cf, himation: 0x4f5f7a, beard: true }, orador2: { tunic: 0xe9e1cf, himation: 0x76764f, beard: true, hair: 0x4a3424 }
  };
  for (const [id, o2] of Object.entries(figs)) { const f = criarFigura(o2); f.g.position.set(T.x, T.y, T.z); f.g.rotation.y = giro; f.g.visible = id === 'geral'; scene.add(f.g); f.x = T.x; f.z = T.z; POVO.oradores[id] = f; }

  // As figuras originais permanecem se o download falhar.
  const pasta = 'modelos/pnyx-pessoas/';
  await Promise.all([
    montarMultidao(scene, [corpo, cabeca, cabelo, bracos]).then(assembleia => {
      POVO.assembleia = assembleia;
      POVO.conversa = conversa(POVO.assembleia);
      atualizarBracos(1);
    }).catch(erro => {
      for (const p of lista) delete p.assento;
      console.warn('Pnyx: usando o público em pé', erro);
    }),
    Promise.all(['orador', 'distancia'].map(nome => carregarGLBLocal(pasta + 'v2/' + nome + '.glb')))
      .then(modelos => instalarOrador(POVO.oradores.geral, modelos))
      .catch(erro => console.warn('Pnyx: usando o orador original', erro))
  ]);
  return POVO;
}

// D-210: a multidão animada. Fica a parada (D-209) em computador fraco (qualidade Leve), sem WebGL 2, se o arquivo das
// poses falhar ou com ?pnyx=parada. ?pnyx=antiga volta aos corpos de antes.
function montarMultidao(scene, originais) {
  const pedido = new URLSearchParams(location.search).get('pnyx');
  const parada = () => carregarGLBLocal('modelos/pnyx-pessoas/' + (pedido === 'antiga' ? 'assembleia-v2' : 'assembleia-v3') + '/assembleia.glb')
    .then(({ scene: kit }) => montarAssembleia(kit, scene, POVO, { groundY }, originais));
  const aguenta = renderer.capabilities.isWebGL2 && renderer.capabilities.maxVertexTextures >= 2 && typeof DecompressionStream === 'function';
  if (pedido || BAIXO || !aguenta) return parada();
  return montarViva('modelos/pnyx-pessoas/viva/viva.bin.gz', scene, POVO, { groundY }, originais)
    .catch(erro => { console.warn('Pnyx: usando a multidão parada', erro); return parada(); });
}

function instalarOrador(f, modelos) {
  const niveis = new THREE.LOD(), gestos = [];
  modelos.forEach(({ scene }, i) => {
    const grupo = scene.clone();
    grupo.traverse(o => {
      if (o.isMesh && o.morphTargetDictionary?.Discurso !== undefined) gestos.push(o);
    });
    niveis.addLevel(grupo, i ? 7 : 0);
  });
  // Preserva a raiz usada pela câmera e pela troca entre os seis oradores.
  f.g.clear();
  f.g.add(niveis);
  f.niveis = niveis;
  let tempo = 0;
  f.anim = dt => {
    tempo += dt;
    const gesto = (.5 - .5 * Math.cos(tempo * 2.1)) ** 1.6;
    for (const o of gestos) o.morphTargetInfluences[o.morphTargetDictionary.Discurso] = gesto;
  };
}

export function prepararVistaPnyx(camera, livre=false) {
  POVO.assembleia?.vista(camera, livre);
  POVO.conversa?.(camera, performance.now()/1000, livre && !POVO.cidadaos.some(p=>p.target || p.raise>.002));
}

// quem fala agora (null = ninguém): só um orador aparece; o do original fica na bema quando não há debate
export function falar(id) { POVO.ativo = id || 'geral'; for (const [k, f] of Object.entries(POVO.oradores)) { f.g.visible = k === POVO.ativo; f.gesture = k === POVO.ativo && id ? 1 : 0; } }

// braços da multidão: raise → 0..1. O braço gira no ombro, de pendurado ao lado do corpo (0) até erguido (1), em vez de esticar
// de um ponto no ombro (que, visto de cima ou de trás, virava um disco). Só recalcula enquanto algum braço se move.
const _o = new THREE.Object3D(), _qy = new THREE.Quaternion(), _qz = new THREE.Quaternion(), EIXO_Y = new THREE.Vector3(0, 1, 0), EIXO_Z = new THREE.Vector3(0, 0, 1);
export function atualizarBracos(dt) {
  const m = POVO.bracos; if (!m || !POVO.sujo) return;
  let mexe = false;
  POVO.cidadaos.forEach((p, i) => {
    const d = p.target - p.raise; if (Math.abs(d) > .002) { p.raise += d * Math.min(1, dt * (4 + (i % 5))); mexe = true; } else p.raise = p.target;
    // ângulo medido a partir do braço erguido: 0 = para cima (levemente aberto, -0,2), π = pendurado; passa pela horizontal no meio do gesto
    _qy.setFromAxisAngle(EIXO_Y, p.rot); _qz.setFromAxisAngle(EIXO_Z, -(Math.PI * (1 - p.raise) + .2 * p.raise));
    _o.position.set(p.x + Math.cos(p.rot) * .22, p.y + (p.assento ?? 1.42), p.z - Math.sin(p.rot) * .22); _o.quaternion.copy(_qy).multiply(_qz); _o.scale.set(1, 1, 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
  });
  m.instanceMatrix.needsUpdate = true; POVO.sujo = mexe;
}
// quem tem a mão levantada: lista de booleanos na ordem dos cidadãos (o chamador define o resultado); false/true
export function levantarMaos(lista) { POVO.cidadaos.forEach((p, i) => { p.target = lista && lista[i] ? 1 : 0; }); POVO.sujo = true; }

export function atualizarPnyxPovo(dt) {
  if (!PNYX.ok) return;
  atualizarBracos(dt);
  const f = POVO.oradores[POVO.ativo]; if (!f) return;
  const perto = Math.hypot(P.x - f.x, P.z - f.z) < 90; for (const [k, g] of Object.entries(POVO.oradores)) g.g.visible = perto && k === POVO.ativo;
  if (perto) f.anim(dt, 0);
}
