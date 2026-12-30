import { vida, povoar, animarPorto } from './pireu-vida.js';
import { FALAS_PORTO } from '../missao/pireu-textos.js';
import { porto, montarPireu, lotePorto, ondasPireu } from './pireu.js';
// Muralhas Longas, estrada do Pireu e mar (prancha D01; D-165). Muro, torre, portão e obra modelados no Blender (modelos/muralhas-longas/).
// O traçado, a estrada e a costa vêm da Planta C v1.9 (campo long_walls). Aqui só há o encaixe, as barreiras, a água, a rotina das
// pessoas e três conversas curtas (sem missão). A prévia do porto é opcional. ?longas=nao desliga tudo.
import { LONGAS_NOVAS, COMERCIO } from '../config.js';
import { atualizarComercio } from './pireu-comercio.js';
import { NOTA_ARTEMIS } from '../missao/pireu-comercio-textos.js';
import { P } from '../estado.js';
import { smooth, segNearest } from '../util.js';
import { D, Hg, marDist } from './planta.js';
import { addCirc, addOBB, removerColisores, OCLUSORES } from './colisao.js';
import { carregarGLB, carregarGLBLocal, colocarPeca, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { porBurro } from './patio-cargas.js';
import { plantar } from './flora-corredor.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { criarSelo, selos as TODOS } from '../sistemas/marcadores.js';
import { ouvida } from '../sistemas/descobertas.js';
import { conversar } from '../missao/agora-conversas.js';
import { LONGAS_TXT } from '../missao/muralhas-longas-textos.js';

const FORA = Math.atan2(-Math.SQRT1_2, Math.SQRT1_2);                 // para onde olha o portão (sudoeste)
const O = criarOficina('longas', -180, 85, FORA, 4, 3), OBRA = [-222.5, 93.6];   // portão; ponto do muro norte onde está a obra
const B = criarOficina('longas-obra', 0, 0, 0, 5, 4);
export const INICIO_LONGAS = [...O.mundo(0, 9), FORA];
export const LONGAS = { ativo: LONGAS_NOVAS, pronto: false, falhou: false, grupo: null, O, B: null, fase: null, gente: {}, conversas: [], partes: {}, torres: [], trechos: [], volta: null, burro: null };
const muroDist = (x, z) => { let m = 1e9; for (const l of D.long_walls.lados) for (let i = 0; i < l.length - 1; i++) m = Math.min(m, segNearest(x, z, ...l[i], ...l[i + 1]).d); return m; };
export const naLonga = (x, z) => !!D.long_walls && x < -160 && z > 60 && (lotePorto(x,z) || muroDist(x, z) < 2.6 || marDist(x, z) > -7 || Math.hypot(x - B.cx, z - B.cz) < 5);   // sem tufo de capim

const MODULO = 6, MEIO = 1.6, ALTO = 5, TORRE = { passo: 26, meio: 2.4, alto: 6.4, fora: .5 };
const LONGE_GENTE = 60, LONGE_MIUDEZA = 70, VEL = 1.05, GUIA = 1.75;
const burro = new THREE.Group(), passo = { fase: { value: 0 }, forca: { value: 0 } }, a3 = new THREE.Vector3(), tempo = { value: 0 };
let vigia, mestre, pedreiro, servente, sosias, tijolo, carga, obra, falando = null, cresce;
const barcos = [], V = { s: 0, para: 6, L: 1, paradas: [] };

export function construirLongas(scene) {
  if (!LONGAS_NOVAS || !D.long_walls) return Promise.resolve(false);
  const [a, b] = D.long_walls.lados[0], u = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / u, uz = (b[1] - a[1]) / u, t = (OBRA[0] - a[0]) * ux + (OBRA[1] - a[1]) * uz;
  const g = LONGAS.gente, dentro = [uz, -ux];   // do muro norte para a estrada
  Object.assign(B, criarOficina('longas-obra', a[0] + ux * t + dentro[0] * 1.9, a[1] + uz * t + dentro[1] * 1.9, Math.atan2(...dentro), 5, 4)); LONGAS.B = B;
  // figuras criadas já aqui, para animarPessoas() encontrá-las
  vigia = g.vigia = O.pessoa({ short: true, tunic: 0xd8cba8, himation: 0x7a3f34, skin: 0xb08058, hair: 0x2a1c12 }, 1, 'vigia');
  mestre = g.mestre = B.pessoa({ tunic: 0xdccfae, skin: 0xa87650, hair: 0x6a6058 }, 1, 'mestre da obra');
  pedreiro = g.pedreiro = B.pessoa({ short: true, tunic: 0xa98a62, skin: 0x9c6b47, hair: 0x1f1712 }, 1, 'pedreiro');
  servente = g.servente = B.pessoa({ short: true, tunic: 0x8f7a58, skin: 0xb98a63, hair: 0x5a3a20 }, .97, 'ajudante');
  sosias = g.sosias = O.pessoa({ short: true, tunic: 0x9c7f58, skin: 0xa06c48, hair: 0x2a2018 }, .98, 'condutor do burro'); sosias.quem = 'viajante';   // chapéu de aba larga (D-186)
  servente.rota = [[1.15, -1.04], [-.85, -1.04]]; servente.vel = .9; servente.espera = 4;
  O.medirChao(); B.medirChao();
  const G = LONGAS.grupo = new THREE.Group(); G.name = 'Muralhas Longas e gente'; scene.add(G);
  G.add(mar()); barrarMar(); if (porto) montarPireu(G);
  // volta do condutor: vai por um lado da estrada e volta pelo outro
  const ida = D.roads.find(r => r.id === 'pireu').points, faixa = (k, l) => { const p = ida[k], q = ida[Math.min(k + 1, ida.length - 1)], o = ida[Math.max(k - 1, 0)], dx = q[0] - o[0], dz = q[1] - o[1], n = Math.hypot(dx, dz); return new THREE.Vector3(p[0] - dz / n * l, 0, p[1] + dx / n * l); };
  const m = (x, y) => { const [X, Z] = O.mundo(x, y); return new THREE.Vector3(X, 0, Z); };
  LONGAS.volta = new THREE.CatmullRomCurve3([m(1.4, -8), m(1.5, -14), m(1.5, -30), faixa(1, 1.4), faixa(2, 1.4), new THREE.Vector3(-251.5, 0, 172), new THREE.Vector3(-252.5, 0, 181), new THREE.Vector3(-249.6, 0, 184.5), new THREE.Vector3(-246.8, 0, 181), new THREE.Vector3(-247.4, 0, 172), faixa(2, -1.4), faixa(1, -1.4), m(-1.5, -30), m(-1.5, -14), m(-1.6, -8.5), m(0, -5.6)], true, 'centripetal');
  LONGAS.volta.arcLengthDivisions = 600; V.L = LONGAS.volta.getLength(); V.s = GUIA + 1;
  let perto = 1e9; for (let i = 0; i < 300; i++) { const p = LONGAS.volta.getPointAt(i / 300), d = Math.hypot(p.x + 249.6, p.z - 184.5); if (d < perto) { perto = d; V.paradas[1] = i / 300 * V.L; } } V.paradas[0] = 0;
  if (vida) povoar(G,g);
  G.add(...Object.values(g).map(f => f.g), burro);
  verde(G);
  for (const [x, z, r] of [[-276, 192, 2.6], [-248, 220, -.7]]) { colocarPeca('0ad/barcos.glb', 'fishing', G, { x, y: -.5, z, s: 1, rot: r }).then(o => { if (o) ajustarBarco(o, x, z, r); }); }
  return Promise.all([carregarGLBLocal('modelos/muralhas-longas/muralhas-longas.glb'), carregarGLB('0ad/donkey.glb'), carregarGLBLocal('modelos/patio-de-cargas/patio.glb')]).then(([gl, bu, pa]) => {
    levantar(gl, G); porBurro(bu, burro, passo);
    carga = pa.scene.children.find(o => /^Carga/.test(o.name)).clone(true); corrigirMateriais(carga); carga.position.set(0, 0, 0); carga.rotation.set(0, 0, 0); burro.add(carga);
    const peca = n => { const o = gl.scene.children.find(q => q.name === n).clone(true); corrigirMateriais(o); return o; };
    const portao = peca('Portao'); portao.position.set(O.cx, Hg(O.cx, O.cz), O.cz); portao.rotation.y = FORA; G.add(portao);
    for (const s of [-1, 1]) { addOBB(...O.mundo(s * 3.55, -3.05), .2, 1.7, -FORA, 'longas'); for (const y of [-1.05, 1.05]) addOBB(...O.mundo(s * 3.75, y), .28, .3, -FORA, 'longas'); }
    obra = peca('Obra'); obra.position.set(B.cx, Hg(B.cx, B.cz), B.cz); obra.rotation.y = B.giro; G.add(obra);
    B.barrar([[-2.45, -.5, -.68, 0, .85], [.2, .9, -.65, .2, 5], [-.35, 3.3, -2.68, -1.42, .3], [3.35, 4.15, -2.35, -1.85, .3]], [[2.5, -1, .8, .5]]);
    tijolo = new THREE.Mesh(new THREE.BoxGeometry(.46, .11, .3), new THREE.MeshLambertMaterial({ color: 0xc79a62 })); tijolo.visible = false; G.add(tijolo);
    Object.assign(LONGAS.partes, { portao, obra, burro, carga });
    ligarConversas(scene); return LONGAS.pronto = true;
  }).catch(e => { console.warn('Muralhas Longas não carregadas; a estrada fica aberta:', e && e.message); LONGAS.falhou = true; return false; });
}

/* ---------- muros e torres ---------- */
// Malhas repetidas, uma por trecho; a esfera de cada trecho deixa a placa pular o que está fora da tela.
function esfera(ims, x, z, raio, nome) {
  for (const im of ims) { const o = im.geometry, n = new THREE.BufferGeometry(); for (const k in o.attributes) n.setAttribute(k, o.attributes[k]); n.setIndex(o.index); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 3, z), raio); n.boundingBox = o.boundingBox; im.geometry = n; im.frustumCulled = true; im.castShadow = true; im.name = nome; }
}
function levantar(gl, G) {
  const kit = n => criarKit(gl, n, true), muros = ['Muro-A', 'Muro-B', 'Muro-C'].map(kit), torre = kit('Torre'); let q = 0;
  D.long_walls.lados.forEach((l, lado) => {
    const T = [], fora = lado ? 1 : -1;
    for (let i = 0; i < l.length - 1; i++, q++) {
      const [a, b] = [l[i], l[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz * fora, nz = -ux * fora, ry = Math.atan2(nx, nz), n = Math.round(L / MODULO), e = L / n / MODULO;
      const V2 = [q % 3, (q + 1) % 3], lotes = [[], []], cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      for (let k = 0; k < n; k++) { const t = (k + .5) * L / n, x = a[0] + ux * t, z = a[1] + uz * t; lotes[k % 2].push(matriz(x, Hg(x, z), z, ry, e, 1, 1)); }
      lotes.forEach((m, j) => { if (m.length) esfera(instanciarKit(muros[V2[j]], m, G), cx, cz, L / 2 + 5, 'muralha longa'); });
      addOBB(cx, cz, L / 2, MEIO, Math.atan2(uz, ux), 'longas'); tapar(G, cx, cz, L, ALTO - .5, 2.5, -Math.atan2(uz, ux)); LONGAS.trechos.push({ a, b, L, nx, nz });
      const vezes = Math.max(1, Math.round(L / TORRE.passo));
      for (let k = 1; k <= vezes; k++) {   // a do fim do trecho fica na quina, no meio do ângulo
        const t = L * k / vezes, quina = k === vezes && i < l.length - 2 ? l[i + 2] : null; let dx = nx, dz = nz;
        if (quina) { const M = Math.hypot(quina[0] - b[0], quina[1] - b[1]); dx += (quina[1] - b[1]) / M * fora; dz -= (quina[0] - b[0]) / M * fora; const h = Math.hypot(dx, dz); dx /= h; dz /= h; }
        T.push([a[0] + ux * t + dx * TORRE.fora, a[1] + uz * t + dz * TORRE.fora, Math.atan2(dx, dz)]);
      }
    }
    for (const [x, z, r] of T) { addOBB(x, z, TORRE.meio, TORRE.meio, -r, 'longas'); tapar(G, x, z, 4.2, TORRE.alto, 4.2, r); LONGAS.torres.push([x, z, r]); }
    const mx = T.reduce((s, t) => s + t[0], 0) / T.length, mz = T.reduce((s, t) => s + t[1], 0) / T.length;
    esfera(instanciarKit(torre, T.map(([x, z, r]) => matriz(x, Hg(x, z), z, r, 1, 1, 1)), G), mx, mz, Math.max(...T.map(t => Math.hypot(t[0] - mx, t[1] - mz))) + 6, 'torres da muralha longa');
  });
}
function tapar(G, x, z, comp, alto, esp, ry) {   // volume que não se vê e segura a câmera
  const m = new THREE.Mesh(new THREE.BoxGeometry(comp, alto, esp), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, Hg(x, z) + alto / 2, z); m.rotation.y = ry; G.add(m); m.updateMatrixWorld(true); OCLUSORES.push(m);
}

/* ---------- mar ---------- */
// Faixas paralelas à costa, cada vez mais largas. "fundo" é a distância até a praia: dá a cor, a transparência e a espuma.
function mar() {
  const C = D.long_walls.costa, F = [0, 1.5, 4, 10, 25, 70, 250, 1400], pos = [], fundo = [], idx = [];
  for (const f of F) for (const [x, z] of C) { pos.push(x - .74 * f, -.28, z + .67 * f); fundo.push(f); }
  for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < C.length - 1; i++) { const a = j * C.length + i, b = a + 1, c = a + C.length, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('fundo', new THREE.Float32BufferAttribute(fundo, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uT = tempo;
    s.vertexShader = 'attribute float fundo; varying float vF; varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = fundo; vM = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'uniform float uT; varying float vF; varying vec3 vM;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec2 p = vM.xz; float longe = clamp(length(cameraPosition - vM) / 140., 0., 1.);
      float o1 = sin(dot(p, vec2(.52, -.47)) + uT * .9 + sin(p.x * .31 - p.y * .17 + uT * .3) * 1.4);
      float o2 = sin(dot(p, vec2(1.3, .55)) - uT * 1.1 + sin(p.y * .83 + uT * .5) * 1.1);
      float o3 = sin(dot(p, vec2(-1.9, 2.4)) + uT * 1.7 + o1);
      float onda = (o1 * .5 + o2 * .3 + o3 * .2) * (1. - longe * .8);
      vec3 cor = mix(vec3(.42, .68, .64), vec3(.14, .40, .48), smoothstep(1., 11., vF));
      cor = mix(cor, vec3(.07, .25, .38), smoothstep(10., 60., vF));
      cor *= 1. + onda * .10;
      vec3 v = normalize(cameraPosition - vM); float rasante = pow(1. - clamp(v.y, 0., 1.), 4.);
      cor = mix(cor, vec3(.50, .66, .78), rasante * .38);
      cor += vec3(1., .96, .82) * smoothstep(.72, .95, onda) * .20;
      float vai = 1.9 + sin(uT * .7 + p.x * .09) * .7 + o2 * .16;
      float espuma = smoothstep(.55, .0, abs(vF - vai)) * (.65 + .35 * o3) + smoothstep(.35, .0, abs(vF - vai - 2.4)) * smoothstep(-.2, .7, o1) * .6;
      cor = mix(cor, vec3(.95, .97, .95), clamp(espuma, 0., 1.) * .85);
      diffuseColor.rgb = cor; diffuseColor.a = clamp(max(smoothstep(.7, 5., vF) * .55 + .40, espuma), 0., 1.) * smoothstep(.5, 1.5, vF) + smoothstep(8., 25., vF) * .05;`);
  };
  const m = new THREE.Mesh(g, mat); m.name = 'mar do Pireu'; m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => { }; return m;
}
function barrarMar() {
  const C = D.long_walls.costa;
  for (let i = 0; i < C.length - 1; i++) {
    const a = C[i], b = C[i + 1]; if (Math.max(a[0], b[0]) < -330 || Math.min(a[1], b[1]) > 260) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    if (porto && a[0] === -266 && b[0] === -252) {
      // Intervalo do cais medido desde a ponta sudeste do segmento.
      for (const [ini,fim] of [[-.8,7.5],[12.5,L+.8]]) {
        const t = (ini+fim)/2;
        addOBB(b[0]-ux*t-uz*2.1,b[1]-uz*t+ux*2.1,(fim-ini)/2,1.2,Math.atan2(uz,ux),'mar');
      }
      continue;
    }
    // segundo cais (D-177): a abertura fica na quina entre dois trechos da praia
    const de = COMERCIO && a[0] === -238 ? 3.2 : -.8, ate = COMERCIO && a[0] === -252 && b[0] === -238 ? 19.1 : L + .8;
    if (de > 0 || ate < L) { const t = (de + ate) / 2; addOBB(a[0] + ux * t - uz * 2.1, a[1] + uz * t + ux * 2.1, (ate - de) / 2, 1.2, Math.atan2(uz, ux), 'mar'); continue; }
    addOBB((a[0] + b[0]) / 2 - uz * 2.1, (a[1] + b[1]) / 2 + ux * 2.1, L / 2 + .8, 1.2, Math.atan2(uz, ux), 'mar');
  }
}
function ajustarBarco(o, x, z, r) {
  const b = new THREE.Box3().setFromObject(o), t = b.getSize(new THREE.Vector3()), k = 5.2 / Math.max(t.x, t.z); o.scale.multiplyScalar(k); o.name = 'barco de pesca'; barcos.push(o);
}

/* ---------- árvores ---------- */
function verde(G) {
  const oliva = [], cipreste = [], mato = []; let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const estrada = D.roads.find(r => r.id === 'pireu').points, via = (x, z) => Math.min(...estrada.slice(1).map((b, i) => segNearest(x, z, ...estrada[i], ...b).d));
  const livre = (x, z, f) => muroDist(x, z) > f && via(x, z) > f + 2.2 && marDist(x, z) < -9 && Math.hypot(x - B.cx, z - B.cz) > 7 && Math.hypot(x - O.cx, z - O.cz) > 13 && x > -292 && z < 242;
  const por = (L, x, z, f, tronco) => { if (!livre(x, z, f) || L.some(p => Math.hypot(p[0] - x, p[1] - z) < 5)) return; L.push([x, z, .8 + R() * .45, R() * 6.28]); if (tronco && !lotePorto(x,z)) addCirc(x, z, .35, 'longas'); };
  for (const l of D.long_walls.lados) for (let i = 0; i < l.length - 1; i++) {
    const a = l[i], b = l[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    for (let t = 6; t < L - 4; t += 7) for (const lado of [-1, 1]) {
      const em = d => { const q = t + (R() - .5) * 6; return [a[0] + (b[0] - a[0]) * q / L + nx * d * lado, a[1] + (b[1] - a[1]) * q / L + nz * d * lado]; }, r = R();
      if (r < .30) por(oliva, ...em(5.5 + R() * 5), 4.2, true); else if (r < .5) por(cipreste, ...em(4.6 + R() * 3), 3.6, true);
      if (R() < .8) por(mato, ...em(3 + R() * 1.6), 2.5); if (R() < .35) por(mato, ...em(5 + R() * 6), 2.5);
    }
  }
  if (porto) for (const lista of [oliva, cipreste, mato]) for (let i = lista.length - 1; i >= 0; i--) if (lotePorto(...lista[i])) lista.splice(i, 1);
  LONGAS.verde = { oliva, cipreste, mato };
  for (const [arq, pts, alt, claro] of [['trees-olive', oliva, 4.4, 0x3c4a2a], ['trees-mediterranean-cypress', cipreste, 6.2, 0x36492a], ['bushes-medit-scrub-01', mato, 1.05, 0x5f7a3f]])
    if (pts.length) carregarGLBLocal('modelos/0ad/flora-' + arq + '.glb').then(gl => { const g = new THREE.Group(); g.name = 'plantas das Muralhas Longas'; plantar(g, gl, pts, alt, claro); esfera(g.children, -232, 150, 110, 'planta'); if (arq.startsWith('bushes')) cresce = g; G.add(g); }).catch(e => console.warn('Planta indisponível:', arq, e && e.message));
}

/* ---------- conversas ---------- */
function ligarConversas(scene) {
  const textos = vida ? {...LONGAS_TXT,...FALAS_PORTO} : LONGAS_TXT;
  if (vida && COMERCIO) textos.artemis = {...FALAS_PORTO.artemis, pages: [...FALAS_PORTO.artemis.pages.slice(0, 2), '<p class="src">' + NOTA_ARTEMIS + '</p>']};
  for (const id in textos) {
    const f = LONGAS.gente[id], c = { id: 'l_' + id, tipo: 'conversa', dados: textos[id], f, x: 0, z: 0, ponto: [0, 0] }; f.gesture = 2; LONGAS.conversas.push(c);
    const s = criarSelo(scene, 0, 0, 2.3, 'conversa', () => ouvida(c.id)); c.selo = TODOS.find(e => e.s === s);
  }
}
const virar = f => { f.antes = f.g.rotation.y; f.g.rotation.y = Math.atan2(P.x - f.x, P.z - f.z); falando = f; };
registrarFonte(() => LONGAS.pronto ? LONGAS.conversas.filter(c => c.f.g.visible).map(c => ({ id: 'conversa:' + c.id, x: c.x, z: c.z, r: 2.3, texto: (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who, f: () => { virar(c.f); conversar(c); } })) : [], { prio: 1, vista: true });
function acompanhar() {
  for (const c of LONGAS.conversas) {
    c.x = c.ponto[0] = c.f.x; c.z = c.ponto[1] = c.f.z; const e = c.selo, some = !c.f.g.visible; if (!e) continue;
    e.x = some ? 1e6 : c.f.x; e.z = c.f.z; e.s.position.set(c.f.x, c.f.g.position.y + 2.3, c.f.z); if (some) e.s.visible = false;
  }
}

/* ---------- rotina ---------- */
const POSTO = { vigia: [5.1, -3.9, 1.5, -9], mestre: [-.2, -3.6, -1.2, -1], pedreiro: [-1.5, -1.15, -1.5, 0] };
function mudarFase(fase) {
  const perto = n => { const [x, z] = (n === 'vigia' ? O : B).mundo(...POSTO[n]); return Math.hypot(P.x - x, P.z - z) < 1; };
  if (LONGAS.fase && (falando || Object.keys(POSTO).some(perto))) return;   // ninguém aparece em cima de Nikos
  const antes = LONGAS.fase; LONGAS.fase = fase; removerColisores('longas:gente');
  O.por(vigia, ...POSTO.vigia); addCirc(vigia.x, vigia.z, .24, 'longas:gente');
  if (trabalho()) { for (const n of ['mestre', 'pedreiro']) { const f = LONGAS.gente[n]; B.por(f, ...POSTO[n]); addCirc(f.x, f.z, .24, 'longas:gente'); } if (!antes || antes === 'noite' || antes === 'entardecer') B.reiniciar(servente); }
}
const trabalho = () => LONGAS.fase === 'amanhecer' || LONGAS.fase === 'dia';
const ponto = s => LONGAS.volta.getPointAt((((s / V.L) % 1) + 1) % 1, new THREE.Vector3());
function conduzir(dt) {   // Sósias na frente; o burro segue pelo mesmo caminho
  let v = 0; const p = ponto(V.s), q = ponto(V.s + .4), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
  if (falando === sosias) v = 0; else if (V.para > 0) V.para -= dt;
  else if (Math.hypot(P.x - p.x - dx / d * .8, P.z - p.z - dz / d * .8) > .85) {
    v = VEL; const s0 = V.s; V.s += v * dt;
    for (const m of V.paradas) if (s0 % V.L <= (m || V.L) && (s0 % V.L) + v * dt > (m || V.L)) V.para = 8;
    if (V.s > V.L) V.s -= V.L;
  }
  sosias.x = p.x; sosias.z = p.z; sosias.g.position.set(p.x, Hg(p.x, p.z), p.z); if (falando !== sosias) sosias.g.rotation.y = Math.atan2(dx, dz);
  const b = ponto(V.s - GUIA), f = ponto(V.s - GUIA + .7), t = ponto(V.s - GUIA - .7); burro.position.set(b.x, Hg(b.x, b.z), b.z); burro.rotation.y = Math.atan2(f.x - t.x, f.z - t.z);
  carga.visible = V.s < V.paradas[1] + .5;   // vai carregado até a praia e volta vazio
  passo.forca.value += ((v ? 1 : 0) - passo.forca.value) * Math.min(1, dt * 6); passo.fase.value = (passo.fase.value + dt * 7.4 * (v ? 1 : 0)) % (Math.PI * 2);
  return v;
}

export function atualizarLongas(dt, t = performance.now() / 1000) {
  if (!LONGAS.pronto) return;
  tempo.value = (tempo.value + dt) % 3600;
  if (falando && !P.locked) { falando.g.rotation.y = falando.antes; falando = null; }
  const fase = faseDoDia(); if (fase !== LONGAS.fase) mudarFase(fase);
  const dv = Math.hypot(P.x - O.cx, P.z - O.cz), dob = Math.hypot(P.x - B.cx, P.z - B.cz);
  if (porto) ondasPireu(t); if (COMERCIO) atualizarComercio(dt, t);
  if (vida) animarPorto(dt,fase,falando);
  barcos.forEach((b, i) => { b.visible = LONGAS.fase !== 'noite'; b.position.y = -.5 + Math.sin(t * .9 + i * 2) * .06; b.rotation.z = Math.sin(t * .7 + i) * .035; });
  if (cresce) cresce.visible = P.x < -120 && P.z > 20; obra.visible = dob < LONGE_MIUDEZA;
  vigia.g.visible = dv < LONGE_GENTE;
  if (vigia.g.visible) { vigia.anim(dt, 0); if (falando !== vigia) braco(vigia, 1, -.25 + Math.max(0, Math.sin(t * .5)) * -.5); permitirCorte(vigia); }
  const v = conduzir(dt); sosias.g.visible = burro.visible = LONGAS.fase !== 'noite' && Math.hypot(P.x - sosias.x, P.z - sosias.z) < LONGE_GENTE;
  if (sosias.g.visible) { sosias.anim(dt, v); if (falando !== sosias) braco(sosias, 0, .35); permitirCorte(sosias); }
  const gente = trabalho() && dob < LONGE_GENTE; mestre.g.visible = pedreiro.g.visible = servente.g.visible = gente; tijolo.visible = false;
  if (gente) {
    mestre.anim(dt, 0); if (falando !== mestre) braco(mestre, 1, -.9 + Math.max(0, Math.sin(t * .8)) * .4);          // aponta o trabalho
    pedreiro.anim(dt, 0); { const s = Math.sin(t * 2.1); braco(pedreiro, 0, -.95 - s * .12); braco(pedreiro, 1, -.95 + s * .2); }   // assenta o tijolo na pilha
    const vs = B.andar(servente, dt); servente.anim(dt, vs);
    if (servente.ida && !(servente.i === 0 && servente.para > 1)) { braco(servente, 0, -1.05); braco(servente, 1, -1.05); const m = mao(servente, 1, a3), r = servente.g.rotation.y; if (m) { tijolo.visible = true; tijolo.position.set(servente.x + Math.sin(r) * .42, m.y + .04, servente.z + Math.cos(r) * .42); tijolo.rotation.y = r; } }
    else if (servente.i === 0 && servente.para > 1) { const s = Math.sin(t * 2.6); braco(servente, 0, -.7 - s * .15); braco(servente, 1, -.7 + s * .15); }
    for (const f of [mestre, pedreiro, servente]) permitirCorte(f);
  }
  acompanhar();
}
