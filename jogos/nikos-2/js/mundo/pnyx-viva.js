// D-210. A Pnyx animada: 290 cidadãos sentados que ouvem, gritam, levantam, sentam, conversam e votam.
// As poses vêm prontas de modelos/pnyx-pessoas/viva/viva.bin.gz (gerar-viva.js). A placa de vídeo faz a passagem de uma
// pose para a outra; aqui se sorteia o que cada um faz. Devolve a mesma interface de pnyx-assembleia-3d.js
// (vista, gesto, arms, hist), para a votação e as conversas continuarem como estavam.
// As frases dos balões são fictícias: representam o barulho da assembleia (thorybos), não citam fontes.
import { PNYX } from './pnyx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), W = 1024;
let P, NP;   // número de cada pose, na ordem do arquivo

// ---------- o que cada um faz ----------
const ao = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0];
const ir = (pose, d = .6, extra) => ({ pose, d, ...extra });
const ficar = (d, extra) => ({ d, ...extra });
const vai = (pose, f, d, extra) => ({ osc: pose, f, d: Math.max(1, Math.round(d * f)) / f, ...extra });
const olhares = (d) => { const l = []; for (let t = 0; t < d; t += 2.2) l.push(ficar(2.2, { yaw: ao(-.6, .6), pitch: ao(-.08, .1) })); return l; };
const levantar = meio => [ir('agacha', .45), ...meio, ir('agacha', .45), ir(um(['ouvir', 'colo']), .6)];
const FRASES = { grito: ['Mais alto!', 'Não concordo!', 'E quem paga?', 'Isso mesmo!'], punho: ['Muito bem!', 'Pela cidade!', 'É isso!'], protesto: ['Não!', 'Isso é loucura!', 'Senta!'], pePunho: ['Muito bem!', 'Vamos!', 'Atenas!'], fala: ['Escutem!', 'Um momento!'] };
const ACOES = {
  ouvir: [15, () => [ir('ouvir'), ...olhares(ao(3, 9))]],
  colo: [6, () => [ir('colo'), ...olhares(ao(3, 8))]],
  cruzar: [6, () => [ir('cruzar', .8), ...olhares(ao(4, 9))]],
  atras: [5, () => [ir('atras', .9), ...olhares(ao(4, 9))]],
  pensar: [6, () => [ir('pensar', .8), ficar(ao(3, 7), { yaw: ao(-.25, .25) })]],
  orelha: [4, () => [ir('orelha', .6), ficar(ao(2, 5), { yaw: ao(-.15, .15) })]],
  concordar: [7, () => [ir(um(['ouvir', 'colo'])), ficar(ao(2, 3.5), { acena: .26 })]],
  discordar: [6, () => [ir('negaA', .4, { nega: .45 }), vai('negaB', 2, ao(1.6, 3), { nega: .45 }), ir('ouvir')]],
  aplaudir: [5, () => [ir('palmaA', .35), vai('palmaB', 3.2, ao(1.8, 3.5)), ir('ouvir')]],
  apontar: [3, () => [ir('aponta', .4, { yaw: 0 }), ficar(ao(1.5, 3)), ir('ouvir')]],
  grito: [6, () => [ir('grito', .35, { fala: 'grito', yaw: 0 }), ficar(ao(1.2, 2.2), { acena: .1, ritmo: 3 }), ir('ouvir')]],
  punho: [4, () => [ir('punhoA', .35, { fala: 'punho' }), vai('punhoB', 2.2, ao(1.8, 3)), ir('ouvir')]],
  levantarGritar: [3, () => levantar([ir('pePunhoA', .45, { fala: 'pePunho' }), vai('pePunhoB', 2, ao(2.5, 4))])],
  protestar: [2.5, () => levantar([ir('peAbreA', .45, { fala: 'protesto' }), vai('peAbreB', 1.4, ao(2.5, 4), { nega: .35 })])],
  falarEmPe: [2, () => levantar([ir('pe', .4), ir('peFala', .4, { fala: 'fala' }), vai('pe', 1.1, ao(3, 5), { yaw: ao(-.6, .6) })])],
  conversar: [13, null], cochichar: [5, null]
};
const PE = new Set(['levantarGritar', 'protestar', 'falarEmPe']);
const ONDAS = [['aplaudir', 'aplaudir', 'levantarGritar', 'punho'], ['discordar', 'grito', 'protestar', 'discordar'], ['concordar', 'concordar', 'aplaudir', 'orelha']];
const DE_PE = new Set(['agacha', 'pe', 'pePunhoA', 'pePunhoB', 'peAbreA', 'peAbreB', 'peFala']);
const CONVERSAM = [4, 5, 8, 9, 11, 12];   // os das três conversas com texto (conversa-pnyx.js): ficam sempre sentados

const COR = `#include <color_vertex>
 if(tinta>.5) vColor.rgb=(tinta<1.5?aManto:(tinta<2.5?aTunica:aPele))*tom;`;
const DECL = 'attribute vec2 aCor; attribute vec3 aManto,aTunica,aPele;\n#define tinta aCor.x\n#define tom aCor.y\n';
const DECL_CORPO = `attribute vec2 aV; attribute vec4 aPose; attribute vec2 aChao;
#define vid aV.x
#define voto aV.y
uniform sampler2D posTex,norTex; uniform float linhas,alturaTex;
vec3 le(sampler2D t,float pose){ float u=mod(vid,1024.); float v=floor((vid+.5)/1024.)+pose*linhas; return texture2D(t,vec2((u+.5)/1024.,(v+.5)/alturaTex)).xyz; }
`;
const posicao = () => `vec3 transformed=mix(le(posTex,aPose.x),le(posTex,aPose.y),aPose.z);
 if(voto*aPose.w>0.) transformed=mix(transformed,le(posTex,VOTO),voto*aPose.w);
 transformed.y+=max(0.,1.-max(0.,transformed.y-.095)/.53)*(aChao.x*transformed.z+aChao.y*transformed.x);`.replace('VOTO', P.voto + '.');

function materialCorpo(u) {
  const POSICAO = posicao();
  const liga = sh => { Object.assign(sh.uniforms, u); };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    liga(sh);
    sh.vertexShader = (DECL + DECL_CORPO + sh.vertexShader).replace('#include <color_vertex>', COR)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(le(norTex,aPose.x),le(norTex,aPose.y),aPose.z));')
      .replace('#include <begin_vertex>', POSICAO);
  };
  const sombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  sombra.onBeforeCompile = sh => { liga(sh); sh.vertexShader = (DECL_CORPO + sh.vertexShader).replace('#include <begin_vertex>', POSICAO); };
  return [mat, sombra];
}
const matCabeca = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
matCabeca.onBeforeCompile = sh => { sh.vertexShader = (DECL + sh.vertexShader).replace('#include <color_vertex>', COR); };

const instancia = (g, nome, itens, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * itens), itens); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a); };

async function ler(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status + ' em ' + url);
  let buf = await r.arrayBuffer();
  const ini = new Uint8Array(buf, 0, 2);
  if (ini[0] === 0x1f && ini[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0], cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { cab, dado: (Tipo, [onde, quantos]) => new Tipo(buf, 4 + n + onde, quantos) };
}
// desfaz a diferença entre poses e devolve [x,y,z, ...] de uma pose
function posicoes(q, n, k, escala) {
  const v = new Float32Array(n * 3);
  for (let e = 0; e < 3; e++) for (let j = 0; j < n; j++) { const o = e * n + j; v[j * 3 + e] = ((q[o] + (k ? q[k * 3 * n + o] : 0)) << 16 >> 16) / escala; }
  return v;
}
function comum(a, M) {
  const g = new THREE.BufferGeometry(), cor = a.dado(Uint8Array, M.cor), tinta = a.dado(Uint8Array, M.tinta), tom = a.dado(Float32Array, M.tom), c = new Float32Array(M.n * 2);
  for (let j = 0; j < M.n; j++) { c[j * 2] = tinta[j]; c[j * 2 + 1] = tom[j]; }
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(cor, x => x / 255), 3));
  g.setAttribute('aCor', new THREE.BufferAttribute(c, 2));
  g.setIndex(new THREE.BufferAttribute(a.dado(Uint16Array, M.idx).slice(), 1));
  return g;
}
function corpoMalha(a, M, cap) {
  const n = M.n, linhas = Math.ceil(n / W), alt = linhas * NP, pos = new Float32Array(W * alt * 4), nor = new Float32Array(W * alt * 4);
  const q = a.dado(Int16Array, M.pos), qn = a.dado(Int8Array, M.nor);
  for (let k = 0; k < NP; k++) {
    const p = posicoes(q, n, k, a.cab.escala);
    for (let j = 0; j < n; j++) {
      const o = (k * linhas * W + j) * 4;
      pos[o] = p[j * 3]; pos[o + 1] = p[j * 3 + 1]; pos[o + 2] = p[j * 3 + 2]; pos[o + 3] = 1;
      for (let e = 0; e < 3; e++) nor[o + e] = qn[(k * 3 + e) * n + j] / 127;
    }
  }
  const tex = d => { const t = new THREE.DataTexture(d, W, alt, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const g = comum(a, M), voto = a.dado(Uint8Array, M.voto), av = new Float32Array(n * 2);
  for (let j = 0; j < n; j++) { av[j * 2] = j; av[j * 2 + 1] = voto[j] / 255; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aV', new THREE.BufferAttribute(av, 2));
  for (const [nome, k] of [['aPose', 4], ['aManto', 3], ['aTunica', 3], ['aPele', 3], ['aChao', 2]]) instancia(g, nome, k, cap);
  const [mat, sombra] = materialCorpo({ posTex: { value: tex(pos) }, norTex: { value: tex(nor) }, linhas: { value: linhas }, alturaTex: { value: alt } });
  const m = new THREE.InstancedMesh(g, mat, cap); m.customDepthMaterial = sombra; m.castShadow = true; m.frustumCulled = false; m.name = 'Pnyx viva';
  return m;
}
function cabecaMalha(a, M, cap) {
  const g = comum(a, M), qn = a.dado(Int8Array, M.nor), nor = new Float32Array(M.n * 3);
  for (let j = 0; j < M.n; j++) for (let e = 0; e < 3; e++) nor[j * 3 + e] = qn[e * M.n + j] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(posicoes(a.dado(Int16Array, M.pos), M.n, 0, a.cab.escala), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (const nome of ['aManto', 'aTunica', 'aPele']) instancia(g, nome, 3, cap);
  const m = new THREE.InstancedMesh(g, matCabeca, cap); m.castShadow = true; m.frustumCulled = false; m.name = 'Pnyx viva';
  return m;
}
export async function montarViva(url, scene, Povo, { groundY }, originais) {
  const a = await ler(url);
  const NOMES = a.cab.poses;
  P = Object.fromEntries(NOMES.map((n, i) => [n, i])); NP = NOMES.length;
  const emPePoses = new Set(NOMES.map((n, i) => (DE_PE.has(n) ? i : -1)).filter(i => i >= 0));
  const cs = Povo.cidadaos;
  let pessoas, tipos, malhas, ultimo = null, tempo = 0, proximaOnda = 6, sessao = false;
  const emPe = () => pessoas.filter(q => PE.has(q.acao)).length;
  const parado = q => !q.seg || (q.seg.pose === undefined && q.seg.osc === undefined);   // dá para interromper sem pulo
  const levantaAqui = q => !CONVERSAM.includes(q.i) && !(sessao && q.corredor);

  function dar(q, acao, atraso = 0) {
    if (PE.has(acao) && (emPe() >= 16 || !levantaAqui(q))) acao = 'punho';
    q.acao = acao; q.fila = (atraso ? [ficar(atraso)] : []).concat(ACOES[acao][1]()); q.seg = null;
  }
  // volta a sentar e a ouvir (na hora do voto, ou quando taparia a tribuna)
  function sentar(q, acao) {
    q.acao = acao; q.parceiro = null; q.seg = null; q.fraseAte = 0;
    q.fila = emPePoses.has(q.cur) ? [ir('agacha', .35), ir('ouvir', .45)] : [ir('ouvir', .4)];
  }
  function ladoA(q, r) {   // para que lado o vizinho está, no corpo de q
    const d = Math.atan2(r.p.x - q.p.x, r.p.z - q.p.z) - q.p.rot; return Math.atan2(Math.sin(d), Math.cos(d));
  }
  function sortear(q) {
    let soma = 0; for (const [peso] of Object.values(ACOES)) soma += peso;
    let n = Math.random() * soma, acao = 'ouvir';
    for (const [k, [peso]] of Object.entries(ACOES)) if ((n -= peso) <= 0) { acao = k; break; }
    if (acao !== 'conversar' && acao !== 'cochichar') return dar(q, acao);
    const r = um(q.vizinhos.filter(v => !PE.has(v.acao) && !v.parceiro && v.acao !== 'voto' && !v.forcado && parado(v)));
    if (!r) return dar(q, 'ouvir');
    const la = ladoA(q, r), lb = ladoA(r, q), ya = Math.max(-1.15, Math.min(1.15, la)), yb = Math.max(-1.15, Math.min(1.15, lb));
    q.acao = r.acao = acao; q.parceiro = r; r.parceiro = q; q.seg = r.seg = null;
    if (acao === 'cochichar') {
      const t = ao(2.5, 4);
      q.fila = [ir(la > 0 ? 'cochE' : 'cochD', .6, { yaw: ya }), ficar(t, { acena: .07, ritmo: 2.4 }), ir('ouvir', .6, { yaw: 0 })];
      r.fila = [ir('orelha', .6, { yaw: yb * .45, pitch: .12 }), ficar(t, { acena: .1, ritmo: 1.2 }), ir('ouvir', .6, { yaw: 0, pitch: 0 })];
    } else {
      const t = ao(2, 3.2), falo = y => [ir('falaA', .4, { yaw: y }), vai('falaB', 1.2, t, { yaw: y })], ouco = y => [ir('colo', .4, { yaw: y }), vai('colo', 1.2, t, { yaw: y, acena: .1 })];
      q.fila = [...falo(ya), ...ouco(ya), ...falo(ya), ir('ouvir', .6, { yaw: 0 })];
      r.fila = [...ouco(yb), ...falo(yb), ...ouco(yb), ir('ouvir', .6, { yaw: 0 })];
    }
  }
  function andar(q, dt) {
    if (!q.seg) {
      if (!q.fila.length) { q.parceiro = null; sortear(q); }
      const s = q.seg = q.fila.shift(); q.u = 0; q.de = q.cur;
      q.yawA = s.yaw ?? (s.pose ? 0 : q.yawA); q.pitchA = s.pitch ?? (s.pose ? 0 : q.pitchA); q.acena = s.acena || 0; q.nega = s.nega || 0; q.ritmo = s.ritmo || 1.6;
      if (s.fala) { q.frase = um(FRASES[s.fala]); q.fraseAte = tempo + 2.6; }
    }
    const s = q.seg; q.u += dt; const k = Math.min(1, q.u / s.d);
    if (s.pose !== undefined) { q.A = q.de; q.B = P[s.pose]; q.m = k * k * (3 - 2 * k); if (k >= 1) { q.cur = P[s.pose]; q.A = q.B = q.cur; q.m = 0; q.seg = null; } }
    else if (s.osc !== undefined) { q.A = q.cur; q.B = P[s.osc]; q.m = (1 - Math.cos(2 * Math.PI * s.f * q.u)) / 2; if (k >= 1) { q.m = 0; q.seg = null; } }
    else { q.A = q.B = q.cur; q.m = 0; if (k >= 1) q.seg = null; }
  }
  function simular(dt) {
    tempo += dt; proximaOnda -= dt;
    const votacao = cs.some(p => p.target > 0);
    sessao = document.body.classList.contains('pnyx-sessao');
    if (proximaOnda <= 0) {
      proximaOnda = ao(14, 22); const onda = um(ONDAS);
      if (!votacao) for (const q of pessoas) if (!q.parceiro && !q.forcado && !PE.has(q.acao) && parado(q) && Math.random() < .5) dar(q, um(onda), ao(0, 1.4));
    }
    for (const q of pessoas) {
      // durante o voto todos param e se sentam, para as mãos levantadas poderem ser contadas
      if (votacao) { if (q.acao !== 'voto') sentar(q, 'voto'); if (!q.seg && !q.fila.length) q.fila = [ficar(.5)]; }
      // quem está numa das conversas com texto para o que fazia, senta e espera a sua vez de falar
      else if (q.forcado) { if (q.acao !== 'conversaTexto') sentar(q, 'conversaTexto'); if (!q.seg && !q.fila.length) q.fila = [ficar(.5)]; }
      else if (sessao && q.corredor && PE.has(q.acao)) sentar(q, 'ouvir');
      andar(q, dt);
      // a mão do voto só sobe depois que a pessoa está sentada
      q.braco = emPePoses.has(q.A) || emPePoses.has(q.B) ? 0 : Math.min(q.p.raise || 0, q.braco + dt * 5);
      const s = Math.min(1, dt * 5);
      q.yaw += (q.yawA - q.yaw) * s; q.pitch += (q.pitchA - q.pitch) * s;
    }
  }

  // ---------- desenho: só quem a câmera vê, com mais detalhe perto ----------
  const vp = new THREE.Matrix4(), frustum = new THREE.Frustum(), esfera = new THREE.Sphere(V(), 1.4);
  const centro = new THREE.Sphere(V(Povo.vaga[0], cs[0].y, Povo.vaga[1]), 40);
  const mc = new THREE.Matrix4(), mh = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qy = new THREE.Quaternion(), qx = new THREE.Quaternion(), ve = V(), ur = V(1, 1, 1), escala = V(), EX = V(1, 0, 0), EY = V(0, 1, 0), alvo = V();
  const avisos = [0, 1, 2].map(() => {
    const d = document.createElement('div'); d.className = 'pnyx-grito'; d.hidden = true;
    d.style.cssText = 'position:fixed;z-index:4;pointer-events:none;background:#fff5dfee;color:#271e19;border:2px solid #b5561f;border-radius:12px;padding:4px 10px;font:700 16px Georgia;transform:translate(-50%,-100%);white-space:nowrap';
    document.body.appendChild(d); return d;
  });
  function baloes(camera, lista) {
    let n = 0;
    const conversando = document.getElementById('pnyx-fala');
    if (lista && (!conversando || conversando.hidden)) for (const [d, q] of lista) {
      if (n >= 3 || d > 260) break;
      if (!(q.fraseAte > tempo)) continue;
      alvo.set(q.p.x, q.p.y + (PE.has(q.acao) ? 1.9 : 1.15), q.p.z).project(camera);
      if (alvo.z >= 1 || Math.abs(alvo.x) > .92 || Math.abs(alvo.y) > .9) continue;
      const b = avisos[n++]; b.textContent = q.frase; b.hidden = false; b.style.left = (1 + alvo.x) * innerWidth / 2 + 'px'; b.style.top = (1 - alvo.y) * innerHeight / 2 + 'px';
    }
    for (; n < 3; n++) avisos[n].hidden = true;
  }
  let sombras;
  function vista(camera, livre = false) {
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(vp);
    const visivel = frustum.intersectsSphere(centro);
    sombras.visible = visivel;
    if (!visivel) { for (const m of malhas) m.visible = false; ultimo = null; baloes(camera, null); return 0; }
    const agora = performance.now() / 1000, dt = ultimo == null ? 0 : Math.min(.1, Math.max(0, agora - ultimo)); ultimo = agora;
    if (dt) simular(dt);
    const lista = [];
    for (const q of pessoas) { esfera.center.set(q.p.x, q.p.y + .8, q.p.z); if (frustum.intersectsSphere(esfera)) lista.push([camera.position.distanceToSquared(esfera.center), q]); }
    lista.sort((x, y) => x[0] - y[0]);
    for (const m of malhas) m.count = 0;
    lista.forEach(([d, q], j) => {
      const nivel = d < 48 && j < 22 ? 0 : 1, corpo = tipos[q.t].corpo[nivel], cabeca = tipos[q.h].cabeca[nivel], F = tipos[q.t];
      const ov = q.forcado, pronto = ov && q.cur === P.ouvir && q.A === q.B, A = pronto ? P.ouvir : q.A, B = pronto ? P.falaA : q.B, m = pronto ? ov.mao : q.m, i = corpo.count++, g = corpo.geometry.attributes;
      mc.compose(ve.set(q.p.x, q.p.y, q.p.z), qa.setFromAxisAngle(EY, q.p.rot), escala.set(1, q.altura, 1));
      corpo.setMatrixAt(i, mc);
      g.aPose.setXYZW(i, A, B, m, q.braco); g.aChao.setXY(i, q.rampa, q.lado);
      g.aManto.setXYZ(i, q.manto.r, q.manto.g, q.manto.b); g.aTunica.setXYZ(i, q.tunica.r, q.tunica.g, q.tunica.b); g.aPele.setXYZ(i, q.pele.r, q.pele.g, q.pele.b);
      // a cabeça acompanha o pescoço da pose e ainda vira e acena
      const yaw = ov ? q.yaw + ov.virada : q.yaw + (q.nega ? q.nega * Math.sin(tempo * 9 + q.i) : 0), pitch = ov ? ov.aceno : q.pitch + (q.acena ? q.acena * Math.sin(tempo * q.ritmo * 6.28 + q.i) : 0) + .02 * Math.sin(tempo * 1.7 + q.i);
      ve.lerpVectors(F.nucas[A], F.nucas[B], m);
      qb.copy(F.giros[A]).slerp(F.giros[B], m).premultiply(qy.setFromAxisAngle(EY, yaw)).multiply(qx.setFromAxisAngle(EX, pitch));
      mh.compose(ve, qb, ur).premultiply(mc);
      const k = cabeca.count++; cabeca.setMatrixAt(k, mh); cabeca.geometry.attributes.aPele.setXYZ(k, q.pele.r, q.pele.g, q.pele.b);
    });
    for (const m of malhas) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; for (const nome of ['aPose', 'aChao', 'aManto', 'aTunica', 'aPele']) if (m.geometry.attributes[nome]) m.geometry.attributes[nome].needsUpdate = true; }
    baloes(camera, livre ? lista : null);
    return lista.length;
  }

  // ---------- quem é cada um ----------
  const pal = [0xf3e7cf, 0xc5ac83, 0xdab991, 0xe5d8bd, 0xa89a80, 0xaea490, 0xc5c0ad, 0xe3cfb2], mantos = [0x784435, 0x42566c, 0x88815b, 0x965943, 0xb89965, 0xd2bf98, 0x6b493e, 0x555962], peles = [0xbf855e, 0xa8754f, 0xd1a178, 0xb07f57, 0xd39c70];
  let semente = 415; const sorte = () => (semente = semente * 16807 % 2147483647) / 2147483647, n = k => Math.floor(sorte() * k);
  const [vx, vz] = Povo.vaga, bx = PNYX.bema.x, bz = PNYX.bema.z, longe = Math.hypot(vx - bx, vz - bz), ux = (vx - bx) / longe, uz = (vz - bz) / longe;
  const contato = [];
  pessoas = cs.map((p, i) => {
    const sn = Math.sin(p.rot), co = Math.cos(p.rot), altura = .925 + sorte() * .135;
    // sombra de contato ajustada ao chão em cada canto
    for (const [x, z] of [[-.42, -.34], [-.42, .77], [.42, -.34], [.42, -.34], [-.42, .77], [.42, .77]]) {
      const X = p.x + co * x + sn * z, Z = p.z + co * z - sn * x; contato.push(X, groundY(X, Z) + .018, Z, (x + .42) / .84, (z + .34) / 1.11);
    }
    const frente = (p.x - bx) * ux + (p.z - bz) * uz, aoLado = Math.abs((p.x - bx) * uz - (p.z - bz) * ux);
    return {
      p, i, t: n(10), h: n(10), altura, manto: new THREE.Color(mantos[n(8)]), tunica: new THREE.Color(pal[n(8)]), pele: new THREE.Color(peles[n(5)]),
      lado: (groundY(p.x + co * .16, p.z - sn * .16) - groundY(p.x - co * .16, p.z + sn * .16)) / .32, rampa: (groundY(p.x + sn * .55, p.z + co * .55) - p.y) / .55,
      corredor: aoLado < 4.5 && frente > -1 && frente < longe + 8,   // entre a vaga de Nikos e a tribuna
      cur: P.ouvir, A: P.ouvir, B: P.ouvir, m: 0, braco: 0, yaw: 0, yawA: 0, pitch: 0, pitchA: 0, fila: [], seg: null, acao: 'ouvir'
    };
  });
  for (const q of pessoas) q.vizinhos = pessoas.filter(r => r !== q && Math.hypot(r.p.x - q.p.x, r.p.z - q.p.z) < 1.5 && Math.abs(ladoA(q, r)) > .7);
  const dados = a.cab.tipos;
  tipos = dados.map((T, i) => ({
    nucas: T.nucas.map(v => V(...v)), giros: T.giros.map(v => new THREE.Quaternion(...v)),
    corpo: T.corpo.map(M => corpoMalha(a, M, pessoas.filter(q => q.t === i).length || 1)),
    cabeca: T.cabeca.map(M => cabecaMalha(a, M, pessoas.filter(q => q.h === i).length || 1))
  }));
  malhas = tipos.flatMap(t => [...t.corpo, ...t.cabeca]);
  for (const m of malhas) { m.count = 0; m.visible = false; }
  const geoSombra = new THREE.BufferGeometry(), entre = new THREE.InterleavedBuffer(new Float32Array(contato), 5);
  geoSombra.setAttribute('position', new THREE.InterleavedBufferAttribute(entre, 3, 0));
  geoSombra.setAttribute('uv', new THREE.InterleavedBufferAttribute(entre, 2, 3));
  sombras = new THREE.Mesh(geoSombra, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 pt;void main(){pt=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 pt;void main(){float a=1.-smoothstep(.08,.49,length(pt-vec2(.5,.43)));float b=1.-smoothstep(.02,.23,length(pt-vec2(.5,.76)));gl_FragColor=vec4(.16,.085,.04,.53*a+.30*b);}'
  }));
  sombras.name = 'Sombras da assembleia';
  for (const q of pessoas) q.p.assento = q.altura * .671;
  // o braço da votação faz parte de cada corpo; esta peça só recebe as contas de atualizarBracos e não é desenhada
  const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(.01, .01, .01), new THREE.MeshBasicMaterial(), cs.length);
  for (const q of pessoas) sortear(q);
  for (let i = 0; i < 300; i++) simular(.1);   // ao chegar, a assembleia já está em andamento
  proximaOnda = 5;
  scene.add(...malhas, sombras); originais.forEach(o => scene.remove(o)); Povo.bracos = arms; Povo.sujo = true;
  return {
    vista, arms, unicos: pessoas.length,
    hist: pessoas.map(q => ({ p: q.p, altura: q.altura, partes: [] })),
    gesto(id, virada, aceno, mao) { pessoas[id].forcado = virada || aceno || mao ? { virada, aceno, mao } : null; },
    situacao() { const c = {}; for (const q of pessoas) c[q.acao] = (c[q.acao] || 0) + 1; return { pessoas: pessoas.length, emPe: emPe(), emPeNoCorredor: pessoas.filter(q => q.corredor && PE.has(q.acao)).length, acoes: c }; }
  };
}
