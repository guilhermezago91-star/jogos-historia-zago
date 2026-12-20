// Corpo, roupa e cabeça de Nikos modelados no Blender (D-130), presos ao mesmo esqueleto animado das outras pessoas.
// Scripts de modelagem: docs/personagens/cabecas/. Se os arquivos não carregarem, Nikos continua com o corpo anterior.
import { carregarGLBLocal } from '../motor/assets.js';

const PASTA = 'modelos/jogo/pessoas/nikos/';
const ALTURA_OLHOS = 1.7;   // a origem do modelo da cabeça fica na altura dos olhos

export const carregarCorpoNovo = () => Promise.all(['corpo', 'cabeca'].map(n => carregarGLBLocal(PASTA + n + '.glb')))
  .then(([corpo, cabeca]) => ({ corpo, cabeca: cabeca.scene }))
  .catch(e => { console.warn('Nikos novo não carregado; fica o corpo anterior:', e && e.message); return null; });

// Textura lateral presa às coordenadas de repouso. A sola e as tiras
// acompanham a flexão do próprio pé sem adicionar chamadas de desenho.
function pernasESandalias(original, material) {
  const g = original.clone(), a = g.attributes.position;
  const uv = new Float32Array(a.count * 2);
  const suave = THREE.MathUtils.smoothstep;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    uv[i * 2] = (z + .12) / .34;
    uv[i * 2 + 1] = Math.min(1, y / .34);
    // Antebraço em pose de referência, com transição gradual no cotovelo e no pulso.
    const d = Math.abs(x);
    if (d > .42 && d < .77 && Math.abs(y - 1.441) < .11) {
      const ganho = .14 * suave(d, .42, .53) * (1 - suave(d, .61, .77));
      a.setY(i, y + (y - 1.441) * ganho);
      a.setZ(i, z + (z + .07) * ganho);
    }
    if (y > .71 || Math.abs(x) > .21) continue;
    const volume = suave(y, .07, .16) * (1 - suave(y, .56, .71))
      * (.16 + .12 * suave(y, .15, .32) * (1 - suave(y, .39, .49)));
    const centro = .09 * Math.sign(x);
    const eixo = -.025 + .032 * suave(y, .42, .55);
    a.setX(i, x + (x - centro) * volume);
    a.setZ(i, z + (z - eixo) * volume);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const tela = document.createElement('canvas');
  tela.width = tela.height = 512;
  const c = tela.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
  c.scale(512 / 34, -512 / 34); c.translate(12, -34);
  function tira(x, y, u, v, largura) {
    for (const [cor, w] of [['#331d12', largura], ['#794528', largura - .35]]) {
      c.strokeStyle = cor; c.lineWidth = w;
      c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke();
    }
  }
  tira(-9, 1, -6, 10, 2);
  tira(-8, 10, 4, 9, 2.4);
  tira(-4, 1, 4, 9, 2.2);
  tira(5, 1, -2, 10, 2.2);
  tira(12, 1, 9, 7, 3);
  c.fillStyle = '#321d15'; c.fillRect(-12, -1, 34, 2.8);
  c.fillStyle = '#9d613a'; c.fillRect(-12, 1.4, 34, .35);
  material.map = new THREE.CanvasTexture(tela);
  material.map.encoding = THREE.sRGBEncoding;
  return g;
}

// Distribui a dobra da barra entre a coxa e a canela, preservando o GLB em cache.
function ajustarBarra(geo, ossos, material) {
  const g = geo.clone();
  const { position, skinIndex, skinWeight } = g.attributes;
  const uv = new Float32Array(position.count * 2);
  const pernas = ['l', 'r'].map(l => ['thigh_', 'calf_'].map(n => ossos.findIndex(b => b.name === n + l)));
  if (pernas.flat().includes(-1)) return geo;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const suave = THREE.MathUtils.smoothstep;
    const barra = 1 - suave(y, .44, .88);
    // Encurta a barra e delineia a camada de linho sob a diagonal do manto.
    const linha = .605 - .44*x + .02*z;
    const cor = g.attributes.color;
    const luz = cor.getX(i)/.42;
    uv[2*i] = .5;
    uv[2*i+1] = THREE.MathUtils.clamp(.5 + (y-linha),0,1);
    if (y < .86) cor.setXYZ(i, .73*luz, .71*luz, .67*luz);
    else cor.setXYZ(i,cor.getX(i)*.73/.42,cor.getY(i)*.71/.21,cor.getZ(i)*.67/.16);
    const costas = 1-suave(z,-.16,.02);
    position.setY(i, y+(.085+.163*costas)*barra);
    position.setX(i, x*(1-.06*barra));
    position.setZ(i, z*(1+(.02-.235*costas)*barra));
    if (y < .78) {
      const l = suave(x, -.073, .073);
      const c = (.12-.12*costas)*(1-suave(y,.39,.57));
      skinIndex.setXYZW(i,pernas[0][0],pernas[1][0],pernas[0][1],pernas[1][1]);
      skinWeight.setXYZW(i,l*(1-c),(1-l)*(1-c),l*c,(1-l)*c);
      continue;
    }
  }
  // Borda definida entre o linho e a lã na pose de referência.
  const faixa = new Uint8Array(512*4);
  for (let i=0;i<512;i++) {
    const rgb = i<249 ? [241,238,232] : i<252 ? [120,62,35] : i<256 ? [197,111,55] : [147,75,61];
    faixa.set([...rgb,255],4*i);
  }
  const mapa = new THREE.DataTexture(faixa,1,512,THREE.RGBAFormat);
  mapa.magFilter = mapa.minFilter = THREE.LinearFilter;
  mapa.needsUpdate = true;
  material.map = mapa;
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

// Chamar logo depois de trocarCorpo (animado.js), com Nikos na pose de repouso.
export function vestir(f, { corpo, cabeca }) {
  const antigas = []; f.man.traverse(o => { if (o.isSkinnedMesh) antigas.push(o); });
  const base = antigas[0], ossos = base.skeleton.bones, nomes = corpo.parser.json.extras.ossos;
  if (ossos.some((b, i) => b.name !== nomes[i])) throw new Error('Esqueleto diferente do esperado');
  corpo.scene.children.slice().forEach(o => {
    const mat = o.material.clone(); mat.skinning = true;
    const geo = o.name === 'manto' ? ajustarBarra(o.geometry, ossos, mat)
      : o.name === 'pele' ? pernasESandalias(o.geometry, mat) : o.geometry;
    const n = new THREE.SkinnedMesh(geo, mat); n.frustumCulled = false;
    base.parent.add(n); n.bind(base.skeleton, base.bindMatrix);
  });
  // A cabeça segue o osso. A pose de repouso olha para o chão: mantém só o giro para o lado.
  const head = f.ossos.Head, c = cabeca.clone(true);
  new THREE.Matrix4().multiplyMatrices(base.skeleton.boneInverses[ossos.indexOf(head)], new THREE.Matrix4().makeTranslation(0, ALTURA_OLHOS, 0)).decompose(c.position, c.quaternion, c.scale);
  head.add(c); f.g.updateWorldMatrix(true, true);
  const qg = f.g.getWorldQuaternion(new THREE.Quaternion()).invert();
  const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()).premultiply(qg));
  const giro = Math.atan2(frente.x, frente.z), p = f.g.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  f.g.attach(c); c.rotation.set(.04, giro, 0);
  c.position.set(p.x + Math.sin(giro) * .022, p.y + .114, p.z + Math.cos(giro) * .022);
  c.updateWorldMatrix(true, true); head.attach(c);
  // só agora o corpo anterior sai de cena
  antigas.forEach(o => o.parent.remove(o));
  [...f.headItems, ...f.bodyItems].forEach(o => { o.visible = false; });
}
