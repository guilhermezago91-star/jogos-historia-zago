// Modelos 3D novos do Nikos 2.0 (D-085): objetos, pessoas e animais de modelos/jogo/. Cópias leves (triângulos e texturas reduzidos,
// objetos já em metros e com a base em y = 0) dos originais de modelos/{objetos,pessoas,animais}, que ficam intactos.
// Lidos por carregarGLBLocal (cache). Se um arquivo falhar, quem chamou recebe null e a peça procedural que já existe continua no lugar.
import { carregarGLBLocal, corrigirMateriais } from './assets.js';

const BASE = 'modelos/jogo/';
export const CAT = {
  // objetos
  'amphorae-rack': 'objetos', 'ancient_greek_aulos': 'objetos', 'ancient_greek_vase': 'objetos', 'ancient_greek_jar': 'objetos', 'bell-krater': 'objetos',
  'black-figure-amphora': 'objetos', 'bronze-brazier': 'objetos', 'clay-oil-lamp': 'objetos', 'doric-column': 'objetos',
  'grabstele__abschied_': 'objetos', 'greek_jar': 'objetos', 'greek_jar_2': 'objetos', 'greek_lyre': 'objetos', 'hoplite-shield': 'objetos',
  '1915_718_kylix': 'objetos', 'kylix-cup': 'objetos', 'lyre': 'objetos', 'marble-altar': 'objetos', 'greco-roman_loom': 'objetos',
  // pessoas
  'greek-archer': 'pessoas', 'greek-general': 'pessoas', 'greek-hoplite': 'pessoas',
  'hoplita-leve': 'pessoas', 'arqueiro-leve': 'pessoas', 'estratego-leve': 'pessoas',   // uma malha e uma imagem só (D-202)
  // animais
  'bull': 'animais', 'dairy-cow': 'animais', 'sheep': 'animais', 'lamb': 'animais', 'dog': 'animais', 'cavalo': 'animais'
};

export const NOVOS = { colocados: 0, falhas: [], vivos: [] };   // contagem para os testes

export const urlNovo = nome => { if (!CAT[nome]) throw new Error('modelo novo desconhecido: ' + nome); return BASE + CAT[nome] + '/' + nome + '.glb'; };
export const carregarNovo = nome => carregarGLBLocal(urlNovo(nome));

// O jogo não tem mapa de reflexos (envMap): metal puro sairia preto. Metal vira "bronze fosco" (metalicidade baixa), o resto fica como veio.
// D-147: as cores por vértice do GLB vêm em espaço linear e o jogo desenha sem essa conversão; no touro (pelo quase todo
// pintado por vértice) isso dava um bicho PRETO chapado. Converte uma vez por geometria (as cópias dividem a mesma).
const paraTela = c => c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055;
function clarearVertices(raiz) {
  raiz.traverse(o => {
    const cor = o.isMesh && o.geometry.attributes.color;
    if (!cor || o.geometry.userData.corConvertida) return; o.geometry.userData.corConvertida = 1;
    for (let i = 0; i < cor.count; i++) if (cor.getX(i) < .999 || cor.getY(i) < .999) cor.setXYZ(i, paraTela(cor.getX(i)), paraTela(cor.getY(i)), paraTela(cor.getZ(i)));
  });
}

function ajustar(raiz, nome) {
  corrigirMateriais(raiz);
  if (nome === 'bull' || nome === 'cavalo') clarearVertices(raiz);
  raiz.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || m.userData.novoAjustado) return; m.userData.novoAjustado = 1;
      if (m.metalness > .3) m.metalness = .3;
      if (m.roughness < .45) m.roughness = .45;
      if (m.clearcoat) m.clearcoat = 0;
    });
  });
  return raiz;
}

// Coloca uma cópia (objeto parado) em parent. Devolve o grupo, ou null se o arquivo não carregar.
// {x, y, z}: posição da base; s: escala; rot: giro em y (a frente do modelo é +z); sombra não existe neste jogo.
export function colocarNovo(nome, parent, { x = 0, y = 0, z = 0, s = 1, rot = 0, rx = 0, rz = 0 } = {}) {
  return carregarNovo(nome).then(g => {
    const o = g.scene.clone(true); ajustar(o, nome);
    const h = new THREE.Group(); h.add(o); h.position.set(x, y, z); h.rotation.set(rx, rot, rz); h.scale.setScalar(s); h.name = 'novo-' + nome;
    parent.add(h); NOVOS.colocados++; return h;
  }).catch(e => { console.warn('Modelo novo não carregado:', nome, e && e.message); NOVOS.falhas.push(nome); return null; });
}

// Cópia com esqueleto (pessoa ou animal): devolve { g, mixer, clips, ... } ou null. Cada cópia tem o seu AnimationMixer.
export function criarVivo(nome, { s = 1 } = {}) {
  return carregarNovo(nome).then(gl => {
    const o = THREE.SkeletonUtils.clone(gl.scene); ajustar(o, nome);
    o.traverse(m => { if (m.isSkinnedMesh) { m.frustumCulled = false; } });
    const g = new THREE.Group(); g.add(o); g.scale.setScalar(s); g.name = 'novo-' + nome;
    const mixer = new THREE.AnimationMixer(o), acoes = {};
    for (const c of gl.animations) acoes[c.name] = mixer.clipAction(c);
    const v = { nome, g, o, mixer, acoes, atual: null, lento: 0 };
    NOVOS.vivos.push(v); NOVOS.colocados++; return v;
  }).catch(e => { console.warn('Modelo novo não carregado:', nome, e && e.message); NOVOS.falhas.push(nome); return null; });
}

// Troca de animação com fusão suave. começo aleatório para o grupo não andar sincronizado.
export function tocar(v, nome, { fade = .3, escala = 1, aleatorio = true } = {}) {
  const a = v.acoes[nome]; if (!a || v.atual === nome) { if (a && v.atual === nome) a.setEffectiveTimeScale(escala); return; }
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setEffectiveTimeScale(escala);
  if (aleatorio) a.time = Math.random() * a.getClip().duration;
  a.fadeIn(fade).play();
  if (v.atual) v.acoes[v.atual].fadeOut(fade);
  v.atual = nome;
}
