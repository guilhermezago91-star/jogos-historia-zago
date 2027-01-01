// Necrópole do Cerâmico e Demósion Sema (prancha "Necrópole e Demósion Sema"; D-171).
// Túmulos, lápides e beira da estrada modelados no Blender (modelos/necropole/). Aqui só há o encaixe, as barreiras, as plantas (acervo do
// 0 A.D.), uma família que leva oferenda e dois passantes. Ninguém abre diálogo e nada disto é missão. A Planta C não muda: sepulturas na
// parcela "necropole", lápides públicas no lote "demosion_sema". ?necropole=nao deixa tudo como era.
import { NECROPOLE_NOVA, ATIVIDADES_AV } from '../config.js';
import { P } from '../estado.js';
import { D, LOC, Hg } from './planta.js';
import { addCirc, addOBB, addPisoOBB, removerColisores, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { plantar } from './flora-corredor.js';
import * as A from '../personagens/atividades.js';

const F = 'Sepultura_Familiar', S = 'Sepultura_Simples', T = 'Tumulo_de_Pedra', E = 'Estela_Avulsa', L = 'Demosion_Fileira', B = 'Borda_da_Estrada';
const O = criarOficina('necropole', -238, -146, .05, 3, 2.4);   // a sepultura visitada pela família
export const INICIO_NECROPOLE = [-229.6, -139.5, -2.2];
export const NECROPOLE = { ativo: NECROPOLE_NOVA, pronto: false, falhou: false, grupo: null, familia: [], passantes: [], pecas: [], fase: null };

// peça, x, z, giro (com 0, a frente olha para o sul)
const TUMULOS = [[F, O.cx, O.cz, O.giro], [S, -243.5, -149, -.12], [T, -237.5, -151.5, .15], [E, -241.3, -153.5, .1], [E, -234.6, -150.5, -.1], [S, -243, -157, .1],
  [T, -249, -144.6, -.1], [F, -245.6, -138.6, -.08], [S, -239.4, -138.6, .12], [E, -234.6, -139.8, .05], [E, -242.3, -132.9, -.1], [S, -248.6, -132.6, .06],
  [F, -251, -152, .1], [E, -247.4, -154.6, .08], [E, -252.4, -138.6, -.05]];
let naVia, GV, OLIVEIRAS, CIPRESTES, ARBUSTOS;
const BEIRAS = [];
function preparar() {   // depende da Planta C já carregada
  // dez lápides por fileira dupla, com corredor no meio, na continuação do acesso; as inscrições olham para quem chega
  const DS = LOC.demosion_sema;
  for (const dx of [3.4, 0, -3.4]) for (const dz of [-3.1, 3.1]) TUMULOS.push([L, DS.x + dx, DS.z + dz, Math.PI / 2]);
  // beira da estrada, nos dois lados, com vão no acesso às sepulturas públicas
  const via = D.roads.find(r => r.id === 'sagrada').points.slice(-2), VL = Math.hypot(via[1][0] - via[0][0], via[1][1] - via[0][1]), U = [(via[1][0] - via[0][0]) / VL, (via[1][1] - via[0][1]) / VL];
  naVia = (d, lado) => [via[0][0] + U[0] * d - U[1] * lado, via[0][1] + U[1] * d + U[0] * lado];
  GV = Math.atan2(-U[1], U[0]);
  for (const lado of [-1.9, 1.9]) for (let d = 7; d < 58; d += 6) { const [x, z] = naVia(d, lado); if (x < naVia(d, 0)[0] && Math.abs(z - DS.z) < 4.4) continue; BEIRAS.push([B, x, z, GV]); }
  OLIVEIRAS = [[-248.6, -148.6, 1.1], [-246.4, -160.4, 1.2], [-238, -158.6, 1], [-253.6, -156.6, 1.2], [-242.6, -143.2, .95], [-253.4, -134.6, 1.05], [-236.2, -134.6, .9], [-220.6, -152.6, 1], [-223.4, -163, 1.1], [-216.6, -143.4, .95]];
  CIPRESTES = [[DS.x - 8.5, DS.z - 7, 1.05], [DS.x + 8.5, DS.z - 7, .95], [DS.x - 8.5, DS.z + 7, 1], [DS.x + 6.6, DS.z + 7.4, 1.1], [DS.x, DS.z - 8, .9], [-232.4, -146.6, .85], [-222.2, -147.4, .95], [-228.4, -168.6, .9]];
  ARBUSTOS = [[-240.6, -146.4, .75], [-246.2, -146, .9], [-233, -153.8, .8], [-240.2, -161, 1], [-250, -141.4, .85], [-244.8, -135.2, .8], [-232.4, -142.6, .7], [-255, -148, 1], [-221, -157.4, .9], [-218.4, -148, .8], [-227, -160, .75],
    [DS.x + 7.6, DS.z + 4, .7], [DS.x - 7, DS.z - 3, .8], [DS.x - 7.2, DS.z + 2.4, .9], [DS.x + 6.4, DS.z - 5.6, .7]];
}

const CAIXA = {   // barreiras em volta da peça: [x, z, meia largura, meio fundo] a partir do centro dela
  [F]: [[0, 0, 1.2, .75], [1.6, -.02, .38, .2], [1.44, .97, .36, .14]], [S]: [[0, 0, 1, .65], [1.33, -.02, .31, .2]], [T]: [[0, 0, 1.27, .7]], [E]: [[0, 0, .33, .2]], [L]: [[0, 0, 2.1, .42]]
};
const LONGE = 190, LONGE_PLANTAS = 170, LONGE_GENTE = 60;
let plantas, tigela;
const a = new THREE.Vector3(), b = new THREE.Vector3();

// todas as peças numa malha por material: poucas chamadas de desenho
function juntar(gl, lista, grupo) {
  const porMat = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3();
  gl.scene.updateMatrixWorld(true);
  for (const [nome, x, z, giro] of lista) {
    const no = gl.scene.getObjectByName(nome); if (!no) throw new Error('peça ' + nome + ' ausente');
    no.traverse(o => {
      if (!o.isMesh) return;
      M.multiplyMatrices(matriz(x, Hg(x, z), z, giro, 1, 1, 1), o.matrixWorld); N.getNormalMatrix(M);
      let q = porMat.get(o.material); if (!q) porMat.set(o.material, q = { p: [], n: [], u: [], i: [] });
      const g = o.geometry, base = q.p.length / 3, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(M); q.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(nor, i).applyMatrix3(N).normalize(); q.n.push(v.x, v.y, v.z); q.u.push(uv.getX(i), uv.getY(i));
      }
      for (let i = 0; i < g.index.count; i++) q.i.push(base + g.index.getX(i));
    });
  }
  for (const [mat, q] of porMat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i);
    const m = new THREE.Mesh(g, mat); m.name = 'necrópole: ' + mat.name; m.castShadow = m.receiveShadow = true; grupo.add(m);
  }
}

// antigas: laje e blocos simples do Demósion Sema (cidade.js); só saem depois que o modelo carrega
export function construirNecropole(scene, antigas) {
  if (!NECROPOLE_NOVA) return Promise.resolve(false);
  preparar();
  const grupo = NECROPOLE.grupo = new THREE.Group(); grupo.name = 'necrópole e Demósion Sema'; scene.add(grupo);
  plantas = new THREE.Group(); plantas.name = 'plantas da necrópole'; scene.add(plantas);
  // a família: menina, menino, pai e a mãe com a tigela da oferenda; e dois homens a caminho da Academia
  const gente = [[{ dress: true, tunic: 0x7f9db3, skin: 0xb98a63, hair: 0x2a1c14 }, .72, 'menina', -1.95, -1.15, -.4, .1], [{ short: true, tunic: 0xa8573c, skin: 0xb07d56, hair: 0x241a12 }, .66, 'menino', -1.35, -1.55, .1, 0],
    [{ tunic: 0xe0d3b4, himation: 0x8a6a4c, skin: 0xa87650, hair: 0x2b2019, beard: true }, 1, 'pai', -.65, -1.95, .2, 0], [{ dress: true, tunic: 0xe6dcc4, veil: 0x6f7f8c, skin: 0xc09068, hair: 0x2e2018 }, .95, 'mãe', .3, ATIVIDADES_AV ? -1.12 : -1.35, .3, 0]];   // mais perto: a tigela da biblioteca pousa no degrau do túmulo (D-206)
  for (const [ap, esc, nome, ...onde] of gente) { const f = O.pessoa(ap, esc, nome); f.onde = onde; f.longa = !!ap.dress; for (const p of f.bodyItems) { p.scale.x *= 1.07; p.scale.z *= 1.12; } NECROPOLE.familia.push(f); grupo.add(f.g); }
  const c = Math.cos(O.giro), s = Math.sin(O.giro), local = ([x, z]) => [(x - O.cx) * c - (z - O.cz) * s, -(x - O.cx) * s - (z - O.cz) * c];
  [[{ tunic: 0x9a5a3e, himation: 0xc9b48c, skin: 0xa87650, hair: 0x241a12 }, -.45, .8], [{ tunic: 0xddd2b6, himation: 0x76764f, skin: 0xb98a63, hair: 0x3a2a1c, beard: true }, .5, 1]].forEach(([ap, lado, esc], i) => {
    const f = O.pessoa(ap, i ? 1 : .97, 'passante ' + (i + 1)); f.rota = [6 + i * .3, 30, 60 - i * .3].map(d => local(naVia(d, lado))); f.vel = .95; f.espera = 5; NECROPOLE.passantes.push(f); grupo.add(f.g);
  });
  O.medirChao();
  // barreiras já aqui: as quatro estelas de antes (novos-assets.js) escolhem o lugar olhando o que já existe
  for (const [nome, x, z, giro] of TUMULOS) for (const [lx, lz, hx, hz] of CAIXA[nome]) addOBB(x + lx * Math.cos(giro) + lz * Math.sin(giro), z - lx * Math.sin(giro) + lz * Math.cos(giro), hx, hz, -giro, 'necropole');
  for (const [x, z] of OLIVEIRAS) addCirc(x, z, .42, 'necropole');
  for (const [x, z] of CIPRESTES) addCirc(x, z, .3, 'necropole');
  NECROPOLE.pecas = TUMULOS.concat(BEIRAS);
  // plantas: se faltarem, os túmulos continuam
  const flora = n => carregarGLBLocal('modelos/0ad/flora-' + n + '.glb'), semPlanta = e => console.warn('Planta da necrópole não carregada:', e && e.message), G = (x, z) => (Math.abs(x * 7.3 + z * 3.1) % 6.28);
  flora('trees-olive').then(gl => { gl.scene.name = 'olival-0ad'; instanciarKit(criarKit(gl, 'olival-0ad'), OLIVEIRAS.map(([x, z, e]) => matriz(x, Hg(x, z), z, G(x, z), e * .33, e * .33, e * .33)), plantas); }).catch(semPlanta);
  flora('trees-mediterranean-cypress').then(gl => plantar(plantas, gl, CIPRESTES.map(([x, z, e]) => [x, z, e, G(x, z)]), 4.8, 0x4a6a38)).catch(semPlanta);
  flora('bushes-medit-scrub-01').then(gl => plantar(plantas, gl, ARBUSTOS.map(([x, z, e]) => [x, z, e, G(x, z)]), 1.1, 0x5f7a3f)).catch(semPlanta);
  return carregarGLBLocal('modelos/necropole/necropole.glb').then(gl => {
    corrigirMateriais(gl.scene); juntar(gl, NECROPOLE.pecas, grupo);
    tigela = new THREE.Mesh(new THREE.CylinderGeometry(.15, .07, .09, 14), new THREE.MeshLambertMaterial({ color: 0xa9592f })); tigela.visible = false; grupo.add(tigela);
    for (const [, x, z] of BEIRAS) addPisoOBB(x, z, 3, .17, -GV, Hg(x, z) + .28);   // baixa: Nikos passa por cima, pisando nas pedras
    if (antigas) { scene.remove(antigas); const i = OCLUSORES.indexOf(antigas); if (i >= 0) OCLUSORES.splice(i, 1); }
    return NECROPOLE.pronto = true;
  }).catch(e => { console.warn('Necrópole não carregada; fica como era:', e && e.message); NECROPOLE.falhou = true; removerColisores('necropole'); scene.remove(grupo, plantas); return false; });
}

function mudarFase(fase) {
  if (fase !== 'noite' && Math.hypot(P.x - O.cx, P.z - O.cz) < 4 && NECROPOLE.fase === 'noite') return;   // Nikos está no lugar deles: espera
  const antes = NECROPOLE.fase; NECROPOLE.fase = fase;
  if (antes !== null && antes !== 'noite' && fase !== 'noite') return;
  removerColisores('necropole:gente'); if (fase === 'noite') return;
  for (const f of NECROPOLE.familia) { O.por(f, ...f.onde); f.g.position.y = Hg(f.x, f.z); addCirc(f.x, f.z, .24, 'necropole:gente'); }
  NECROPOLE.passantes.forEach(O.reiniciar);
}

/* a oferenda (D-206): a mãe chega com a tigela, abaixa-se, deixa-a junto ao túmulo e fica de pé em silêncio. A tigela fica lá;
   só volta às mãos dela quando Nikos já foi embora. */
const M10 = 'AV_M10_DepositarOferenda', ESPERA_OFERTA = 5, oferta = { t: 0, feita: false };
function depositar(m, dt) {
  const perto = Math.hypot(P.x - m.x, P.z - m.z);
  if (perto < 14 || oferta.t > ESPERA_OFERTA) oferta.t += dt;
  const k = Math.min(Math.max(0, oferta.t - ESPERA_OFERTA), A.duracao(M10)), fim = oferta.t > ESPERA_OFERTA + A.duracao(M10) + 1;
  if (m.ossos) for (const l of ['thigh_l', 'thigh_r']) if (m.ossos[l]) m.ossos[l].scale.setScalar(1);   // com as pernas encolhidas, o corpo de hoje aparece cortado ao meio
  m.g.rotation.x = 0; NECROPOLE.oferta = oferta; if (oferta.t >= ESPERA_OFERTA + A.duracao(M10)) oferta.feita = true;
  if (fim) A.soltar(m); else A.posar(m, M10, k);
  A.segurar(tigela, m, M10, 'tigela', k); tigela.visible = true;
  if (oferta.t > ESPERA_OFERTA + 40 && A.foraDaVista(m.x, m.z, 20)) oferta.t = 0;
}

export function atualizarNecropole(dt, t = performance.now() / 1000) {
  if (!NECROPOLE.grupo || NECROPOLE.falhou) return;
  const d = Math.hypot(P.x + 242, P.z + 157); plantas.visible = d < LONGE_PLANTAS;
  if (!NECROPOLE.pronto) return;
  NECROPOLE.grupo.visible = d < LONGE;
  const fase = faseDoDia(); if (fase !== NECROPOLE.fase) mudarFase(fase);
  const gente = d < LONGE_GENTE && NECROPOLE.fase !== 'noite' && NECROPOLE.fase !== null;
  for (const f of NECROPOLE.familia) f.g.visible = gente; for (const f of NECROPOLE.passantes) f.g.visible = gente; tigela.visible = false;
  if (!gente && oferta.t && d > 30) oferta.t = 0;   // longe e sem ninguém ver, a visita recomeça
  if (!gente) return;
  for (const f of NECROPOLE.familia) {
    f.anim(dt, 0); permitirCorte(f);
    if (f.longa && f.ossos && !ATIVIDADES_AV) for (const l of ['thigh_l', 'thigh_r']) if (f.ossos[l]) f.ossos[l].scale.setScalar(.02);   // no corpo de hoje, encolher as pernas corta a pessoa ao meio
  }
  const m3 = NECROPOLE.familia[3];
  if (ATIVIDADES_AV && d < 45) A.carregarAtividade('RITOS');
  if (ATIVIDADES_AV && m3.animado && A.AV.clipes[M10]) depositar(m3, dt);
  else
  // a mãe se inclina devagar, com a tigela nas duas mãos, e volta
  { const m = NECROPOLE.familia[3], k = Math.max(0, Math.sin(t * .45)), q = k * k * (3 - 2 * k); m.g.rotation.order = 'YXZ'; m.g.rotation.x = .05 + .16 * q; braco(m, 0, -1.05 + .25 * q); braco(m, 1, -1.05 + .25 * q);
    if (mao(m, 0, a) && mao(m, 1, b)) { const r = m.g.rotation.y; tigela.visible = true; tigela.position.addVectors(a, b).multiplyScalar(.5); tigela.position.x += Math.sin(r) * .1; tigela.position.z += Math.cos(r) * .1; tigela.position.y += .03; } }
  for (const f of NECROPOLE.passantes) { f.anim(dt, O.andar(f, dt)); permitirCorte(f); }
}
