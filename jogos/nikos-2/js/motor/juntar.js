// D-153: peças paradas com o mesmo material, na mesma quadra, são desenhadas num bloco só (a placa de vídeo recebe menos pedidos).
// As peças originais continuam na cena, na camada OCULTA: a câmera, a colisão e o resto do jogo seguem enxergando cada uma.
// Se uma peça some, o bloco sai e as originais voltam a ser desenhadas; se ela se mexe ou muda de material, o bloco é desfeito.
import { PESO } from './posicoes.js';
export const OCULTA = 1;   // camada que a câmera não desenha; os raios precisam de layers.enable(OCULTA)
export const JUNTAS = { blocos: [], pecas: 0, pronto: false, forcado: false, forcar, longe: 0, soltas: [], escondidas: 0 };
// D-154: miudezas muito longe não são desenhadas. A peça some a mais de `raio × JUNTAS.longe` da câmera (nunca antes de PERTO). ?longe=nao desliga.
JUNTAS.longe = new URLSearchParams(location.search).get('longe') === 'nao' ? 0 : 120;
const MIUDA = 1.2, PERTO = 60;

const QUADRA = 40, MAIOR_PECA = 20000, LIGAR_POR_QUADRO = 6;
const MAPAS = ['map', 'normalMap', 'bumpMap', 'alphaMap', 'aoMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'envMap', 'lightMap'];
let cena = null;

// qualquer raio (câmera, marcação no chão, testes) continua acertando as peças desenhadas em bloco
for (const nome of ['intersectObject', 'intersectObjects']) {
  const original = THREE.Raycaster.prototype[nome];
  THREE.Raycaster.prototype[nome] = function (...a) { this.layers.enable(OCULTA); return original.apply(this, a); };
}
const _v = new THREE.Vector3();
const materiais = new Map();   // material → aparência no momento da junção

// o que pode mudar durante o jogo num material
const aparencia = m => (m.visible ? 1 : 0) + '|' + (m.color ? m.color.getHex() : '') + '|' + (m.emissive ? m.emissive.getHex() + ',' + m.emissiveIntensity : '') + '|' +
  m.opacity + '|' + (m.transparent ? 1 : 0) + '|' + (m.map ? m.map.uuid : '');
// materiais diferentes, mas iguais na tela, podem dividir o mesmo bloco
function chaveMaterial(m) {
  const simples = (m.type === 'MeshStandardMaterial' || m.type === 'MeshLambertMaterial' || m.type === 'MeshBasicMaterial' || m.type === 'MeshPhongMaterial') &&
    m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && !m.clippingPlanes && !m.polygonOffset && m.depthTest && m.depthWrite && !m.wireframe;
  if (!simples) return m.uuid;
  return [m.type, aparencia(m), m.roughness, m.metalness, m.shininess, m.side, m.vertexColors, m.flatShading, m.alphaTest, m.fog, m.toneMapped,
    m.normalScale && m.normalScale.x, m.bumpScale, m.aoMapIntensity, m.envMapIntensity, m.reflectivity, ...MAPAS.map(k => m[k] && m[k].uuid)].join();
}

function naCena(o) { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === cena) return true; } return false; }

function emOsso(o) { for (let p = o.parent; p; p = p.parent) if (p.isBone) return true; return false; }

function serve(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) return false;
  const m = o.material, g = o.geometry;
  if (m.transparent || !m.visible || o.layers.mask !== 1 || o.renderOrder !== 0 || !o.frustumCulled || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  if (!g.isBufferGeometry || Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  const pos = g.attributes.position;
  if (!pos || pos.count > MAIOR_PECA) return false;
  for (const a of Object.values(g.attributes)) if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return false;
  if (!naCena(o) || o.matrixWorld.determinant() <= 0) return false;
  for (let p = o.parent; p; p = p.parent) if (p.isBone) return false;
  return true;
}

// junta as geometrias já no lugar de cada peça; mantém os índices, para a placa não refazer a conta de cada ponto repetido
function fundir(lista) {
  let pontos = 0, indices = 0;
  for (const o of lista) { const g = o.geometry; pontos += g.attributes.position.count; indices += g.index ? g.index.count : g.attributes.position.count; }
  const nomes = Object.keys(lista[0].geometry.attributes), saida = {}, indice = new Uint32Array(indices), matrizNormal = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const n of nomes) saida[n] = new Float32Array(pontos * lista[0].geometry.attributes[n].itemSize);
  let base = 0, k = 0;
  for (const o of lista) {
    const g = o.geometry, total = g.attributes.position.count;
    matrizNormal.getNormalMatrix(o.matrixWorld);
    for (const n of nomes) {
      const a = g.attributes[n], t = a.itemSize, destino = saida[n];
      destino.set(a.array.subarray(0, total * t), base * t);
      if (n !== 'position' && n !== 'normal' && n !== 'tangent') continue;
      for (let i = base; i < base + total; i++) {
        v.fromArray(destino, i * t);
        if (n === 'position') v.applyMatrix4(o.matrixWorld);
        else if (n === 'normal') v.applyMatrix3(matrizNormal).normalize();
        else v.transformDirection(o.matrixWorld);
        v.toArray(destino, i * t);
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) indice[k++] = base + g.index.array[i];
    else for (let i = 0; i < total; i++) indice[k++] = base + i;
    base += total;
  }
  const geo = new THREE.BufferGeometry();
  for (const n of nomes) geo.setAttribute(n, new THREE.BufferAttribute(saida[n], lista[0].geometry.attributes[n].itemSize));
  geo.setIndex(new THREE.BufferAttribute(indice, 1));
  return geo;
}

// roda em fatias (motor/tarefas.js), depois que a cidade está montada
export function* juntarPecas(scene) {
  if (/juntar=antigo/.test(location.search)) { JUNTAS.pronto = true; return; }
  cena = scene; scene.updateMatrixWorld();
  const grupos = new Map(), centro = new THREE.Vector3(), miudas = [];
  const raioDe = o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); };
  let n = 0;
  for (const raiz of scene.children.slice()) {
    raiz.traverse(o => {
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && raioDe(o) <= MIUDA && !emOsso(o)) miudas.push(o);
      if (!serve(o)) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      centro.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const chave = [chaveMaterial(o.material), Object.keys(g.attributes).map(k => k + g.attributes[k].itemSize).join(), Math.floor(centro.x / QUADRA), Math.floor(centro.z / QUADRA),
        o === raiz ? '' : raiz.id, raioDe(o) <= MIUDA ? 'miuda' : ''].join('#');
      let lista = grupos.get(chave); if (!lista) grupos.set(chave, lista = []); lista.push(o);
    });
    if (++n % 40 === 0) yield;
  }
  for (const lista of grupos.values()) {
    const validas = lista.filter(serve);   // o jogo andou entre uma fatia e outra
    if (validas.length < 2) continue;
    const m = new THREE.Mesh(fundir(validas), validas[0].material);
    m.name = 'peças juntas'; m.visible = false; m.matrixAutoUpdate = false; m.raycast = () => { };   // os raios usam as originais
    for (const o of validas) if (!materiais.has(o.material)) materiais.set(o.material, aparencia(o.material));
    JUNTAS.blocos.push({
      m, ligado: false, desfeito: false, longe: false,
      raio: Math.max(...validas.map(raioDe)), bola: (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere),
      pecas: validas.map(o => ({ o, mat: o.material, geo: o.geometry, versao: o.geometry.attributes.position.version, lugar: o.matrixWorld.elements.slice() }))
    });
    JUNTAS.pecas += validas.length;
    scene.add(m);
    yield;
  }
  const juntadas = new Set(JUNTAS.blocos.flatMap(b => b.pecas.map(p => p.o)));
  JUNTAS.soltas = miudas.filter(o => !juntadas.has(o)).map(o => ({ o, raio: raioDe(o), escondida: false }));
  JUNTAS.pronto = true;
}

// miudeza some quando está a mais de `limite` da câmera; volta um pouco antes, para não piscar na divisa
const limiteDe = raio => Math.max(PERTO, raio * JUNTAS.longe);
function esconderLonge(camera) {
  const c = camera.position, v = _v;
  JUNTAS.escondidas = 0;
  for (const b of JUNTAS.blocos) {
    if (b.raio > MIUDA) continue;
    const longe = JUNTAS.longe > 0 && c.distanceTo(b.bola.center) - b.bola.radius > limiteDe(b.raio) - (b.longe ? 4 : 0);
    if (longe !== b.longe) { b.longe = longe; b.m.visible = b.ligado && !longe; }
    if (longe && b.ligado) JUNTAS.escondidas += b.pecas.length;
  }
  for (const p of JUNTAS.soltas) {
    const e = p.o.matrixWorld.elements;
    v.copy(p.o.geometry.boundingSphere.center).applyMatrix4(p.o.matrixWorld);
    const longe = JUNTAS.longe > 0 && e[15] === 1 && c.distanceTo(v) > limiteDe(p.raio) - (p.escondida ? 4 : 0);
    if (longe && p.o.layers.mask === 1) { p.o.layers.mask = 1 << OCULTA; p.escondida = true; }
    else if (!longe && p.escondida) { p.o.layers.mask = 1; p.escondida = false; }
    if (p.escondida) JUNTAS.escondidas++;
  }
}

function ligar(b, sim) {
  b.ligado = sim; b.m.visible = sim && !b.longe;
  for (const p of b.pecas) p.o.layers.mask = sim ? 1 << OCULTA : 1;
}

function mudou(p, trocados) {
  const o = p.o;
  if (o.material !== p.mat || o.geometry !== p.geo || p.geo.attributes.position.version !== p.versao || trocados.has(p.mat)) return true;
  const a = o.matrixWorld.elements, b = p.lugar;
  return a[12] !== b[12] || a[13] !== b[13] || a[14] !== b[14] || a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[4] !== b[4] || a[5] !== b[5] || a[6] !== b[6] ||
    a[8] !== b[8] || a[9] !== b[9] || a[10] !== b[10];
}

const ultima = new THREE.Vector3(1e9, 0, 0); let quadro = 0;
// a cada quadro, antes de desenhar: o bloco só vale enquanto todas as peças dele estão como na junção
export function vigiarJuntas(camera, tudo) {   // tudo: confere todos os blocos já (testes)
  if (camera && JUNTAS.pronto && (tudo || PESO.antigo || quadro % 6 === 0 || ultima.distanceToSquared(camera.position) > 1)) { ultima.copy(camera.position); esconderLonge(camera); }
  if (!cena || JUNTAS.forcado) return;
  const trocados = new Set();
  for (const [m, antes] of materiais) if (aparencia(m) !== antes) trocados.add(m);
  let vagas = LIGAR_POR_QUADRO;   // cada bloco sobe para a placa na primeira vez que aparece: poucos por quadro, sem travar
  quadro++; const parte = camera && !tudo && !PESO.antigo ? 3 : 1;   // D-205: no jogo, um terço dos blocos por quadro (uma troca aparece no máximo 2 quadros depois)
  for (let i = quadro % parte; i < JUNTAS.blocos.length; i += parte) {
    const b = JUNTAS.blocos[i]; if (b.desfeito) continue;
    let inteiro = true;
    for (const p of b.pecas) {
      if (mudou(p, trocados)) { b.desfeito = true; inteiro = false; break; }
      if (inteiro && !naCena(p.o)) inteiro = false;
    }
    if (b.ligado && !inteiro) ligar(b, false);
    else if (!b.ligado && inteiro && vagas > 0 && b.m.layers.mask === 1) { ligar(b, true); vagas--; }   // mask 0: ainda na estreia
  }
}

// só para teste: desliga todos os blocos (true) ou volta ao normal (false)
function forcar(solto) {
  JUNTAS.forcado = false;
  if (solto) { for (const b of JUNTAS.blocos) if (b.ligado) ligar(b, false); JUNTAS.forcado = true; }
  else for (let i = 0; i <= JUNTAS.blocos.length / LIGAR_POR_QUADRO; i++) vigiarJuntas();
}
