// Estreia dos objetos (D-149). A primeira vez que um material ou uma imagem aparece, a placa de vídeo precisa prepará-los, e o jogo
// parava por isso (até segundos). Aqui todo objeto que entra na cena espera fora da vista até estar pronto:
//   1. os programas de vídeo são compilados todos ao mesmo tempo, pelo navegador, enquanto o jogo segue;
//   2. as imagens sobem para a placa aos poucos;
//   3. o objeto aparece. Os mais perto de Nikos vêm primeiro.
// Enquanto espera, o objeto fica fora das camadas da câmera (layers = 0): `visible`, posição e colisão não mudam.
// Depende do interior do Three.js r128 (versão fixa do projeto, regra 4 do CLAUDE.md): ver compilar() e concluir().
import { P } from '../estado.js';

export const ESTREIA = { esperando: 0, prontos: 0 };
let renderer, cena, camera, gl, extensao, Uniformes = null, seqOriginal = null, ultimoPrograma = -1, lote = 0, ordenarEm = 0;
let nova = [], fila = [], compilada = [];      // nova: ainda sem lugar · fila: por distância · compilada: espera programas e imagens
const inscritos = new WeakSet(), imagens = new WeakSet(), reflexos = new WeakSet();
const programas = [];                          // em compilação: {p, lote, listas}
const COMPLETO = 0x91B1, NO_AR = 12;           // COMPLETION_STATUS_KHR · programas ao mesmo tempo
const v = new THREE.Vector3();

const naCena = o => { while (o.parent) o = o.parent; return o === cena; };
function inscrever(raiz) {
  raiz.traverse(o => {
    if (!o.material || o.isLight || inscritos.has(o)) return;
    inscritos.add(o); o.layers.mask = 0; nova.push(o); ESTREIA.esperando++;
  });
}

export function iniciarEstreia(r, c, cam) {
  renderer = r; cena = c; camera = cam; gl = r.getContext();
  extensao = gl.getExtension('KHR_parallel_shader_compile');
  r.debug.checkShaderErrors = false;            // a conferência imediata obriga a esperar cada programa; concluir() confere depois
  // um material mínimo revela a classe interna de variáveis do Three.js, que compilar() e concluir() usam
  const provisorio = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()), so = new THREE.Scene(); so.add(provisorio);
  r.compile(so, cam);
  Uniformes = r.info.programs[0].getUniforms().constructor; seqOriginal = Uniformes.seqWithValue; ultimoPrograma = r.info.programs[0].id;
  provisorio.geometry.dispose(); provisorio.material.dispose();
  const add = THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add = function (...os) {
    add.apply(this, os);
    if (naCena(this)) for (const o of os) if (o && o.isObject3D) inscrever(o);
    return this;
  };
}

function distancia(o) {
  o.updateWorldMatrix(true, false);
  const e = o.matrixWorld.elements;
  if (e[12] || e[14] || o.isInstancedMesh || !o.geometry) return Math.hypot(e[12] - P.x, e[14] - P.z);
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();   // malha única em coordenadas da cidade (a câmera usa a mesma conta)
  v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
  return Math.max(0, Math.hypot(v.x - P.x, v.z - P.z) - o.geometry.boundingSphere.radius);
}
function ordenar() {
  for (const o of nova) fila.push({ o, d: 0 });
  nova = [];
  fila = fila.filter(i => naCena(i.o) || largar(i.o));
  for (const i of fila) i.d = distancia(i.o);
  fila.sort((a, b) => b.d - a.d);               // o mais perto fica no fim (pop)
}
// saiu da cena antes de estrear (peça provisória trocada): se voltar, entra na fila de novo
function largar(o) { o.layers.mask = 1; inscritos.delete(o); ESTREIA.esperando--; return false; }

// renderer.compile() espera cada programa terminar para perguntar quais variáveis ele usa. Durante a chamada essa resposta fica em branco,
// e concluir() preenche as mesmas listas quando o programa estiver pronto. O resultado final é o mesmo do caminho normal.
const cenaCom = objetos => Object.create(cena, { traverse: { value: f => objetos.forEach(f) } });
// Reflexo (envMap): na primeira vez o Three.js desenha a imagem num cubo e, fora de um quadro, perde o fio da meada e acusa erro. O cubo
// fica guardado; por isso a primeira tentativa é feita à parte, antes da compilação de verdade.
function prepararReflexos(objetos) {
  for (const o of objetos) for (const m of [].concat(o.material)) {
    if (!m.envMap || reflexos.has(m.envMap)) continue;
    reflexos.add(m.envMap);
    try { renderer.compile(cenaCom([o]), camera); } catch (e) { /* esperado: ver acima */ }
  }
}
function compilar(objetos) {
  prepararReflexos(objetos);
  const falsa = cenaCom(objetos);
  const perguntar = gl.getProgramParameter, listas = [];
  Uniformes.seqWithValue = (seq, valores) => { const l = seqOriginal(seq, valores); listas.push([seq, valores, l]); return l; };
  gl.getProgramParameter = function (p, q) { return q === gl.ACTIVE_UNIFORMS ? 0 : perguntar.call(gl, p, q); };
  try { renderer.compile(falsa, camera); } finally { delete gl.getProgramParameter; Uniformes.seqWithValue = seqOriginal; }
  lote++;
  for (const p of renderer.info.programs) {
    if (p.id <= ultimoPrograma) continue;
    programas.push({ p, lote, seq: p.getUniforms().seq, listas: [] });
  }
  for (const p of renderer.info.programs) ultimoPrograma = Math.max(ultimoPrograma, p.id);
  for (const [seq, valores, l] of listas) { const e = programas.find(q => q.seq === seq); if (e) e.listas.push([valores, l]); }
  return lote;
}
function concluir(e) {
  if (!e.p.program) return;                     // material descartado no meio do caminho
  if (!gl.getProgramParameter(e.p.program, gl.LINK_STATUS)) console.error('Programa de vídeo não compilou:', e.p.name, gl.getProgramInfoLog(e.p.program));
  const reais = new Uniformes(gl, e.p.program), meus = e.p.getUniforms();
  meus.seq = reais.seq; meus.map = reais.map;
  for (const [valores, l] of e.listas) l.push(...seqOriginal(reais.seq, valores));
}

const texturasDe = m => (Array.isArray(m) ? m : [m]).flatMap(q => Object.values(q).filter(t => t && t.isTexture && !imagens.has(t)));
// raio: só interessa o que está até essa distância de Nikos (Infinity: tudo). Devolve quantos ainda faltam dentro do raio.
export function estrear(ms, raio = Infinity, folgado = false) {
  if (!renderer) return 0;
  const agora = performance.now(), fim = agora + ms;
  if (nova.length || agora > ordenarEm) { ordenar(); ordenarEm = agora + 700; }
  // programas prontos
  for (let i = 0; i < programas.length && performance.now() < fim; i++) {
    if (extensao && !gl.getProgramParameter(programas[i].p.program, COMPLETO)) continue;
    concluir(programas[i]); programas.splice(i--, 1);
  }
  // novos pedidos
  while (fila.length && programas.length < (folgado ? 64 : NO_AR) && performance.now() < fim && fila[fila.length - 1].d <= raio) {
    const parte = [];
    while (fila.length && parte.length < (folgado ? 40 : 8) && fila[fila.length - 1].d <= raio) parte.push(fila.pop());
    const n = compilar(parte.map(i => i.o));
    for (const i of parte) { i.lote = n; compilada.push(i); }
  }
  // imagens e entrada em cena
  const primeiro = programas.length ? Math.min(...programas.map(e => e.lote)) : Infinity;
  let pixels = folgado ? Infinity : 1.2e6, pontos = folgado ? Infinity : 90000;
  const resto = [];
  for (const i of compilada) {
    if (i.lote >= primeiro || pixels <= 0 || pontos <= 0 || performance.now() > fim) { resto.push(i); continue; }
    for (const t of texturasDe(i.o.material)) {
      const im = t.image; if (!im || im.complete === false || pixels <= 0) continue;
      imagens.add(t); renderer.initTexture(t); pixels -= (im.width || 0) * (im.height || 0);
    }
    const g = i.o.geometry; if (g && g.attributes && g.attributes.position) pontos -= g.attributes.position.count;
    i.o.layers.mask = 1; ESTREIA.esperando--; ESTREIA.prontos++;
  }
  compilada = resto;
  if (raio === Infinity) return ESTREIA.esperando;
  let faltam = compilada.length; for (let k = fila.length - 1; k >= 0 && fila[k].d <= raio; k--) faltam++;
  return faltam;
}
