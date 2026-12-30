// Barracas do mercado pela prancha "Ágora de Atenas: Dez Barracas Comerciais" (docs/referencia). Dez barracas (D-099).
// Módulo da prancha: quatro postes de madeira, mesa simples e toldo de pano; 2,9 u de frente x 2,4 u de fundo (a mesma base das barracas antigas).
// Ficam numa segunda fileira, de frente para o leste (para as barracas antigas), e numa segunda ruazinha ao sul da Via Panatenaica; nada entra no centro livre da praça nem nas vias.
import { groundY, addOBB } from './colisao.js';
import { Batch } from './geometria.js';
import { colocarPeca } from '../motor/assets.js';
import { anforaGeo } from './mercado.js';
import { criarNpc } from '../personagens/npcs.js';
import { cortar, conversar } from '../missao/agora-conversas.js';
import { FALAS_BARRACAS } from '../missao/barracas-textos.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { ouvida } from '../sistemas/descobertas.js';
import { criarSelo } from '../sistemas/marcadores.js';

const MADEIRA = 0x8a6238, MADEIRA_ESC = 0x6e4b2a, MADEIRA_CLARA = 0xa87c4c;

export const BARRACAS_PRANCHA = [
  { id: 'cereais', x: -18, z: -34, fundo: '#eee0c2', listra: '#a9483a', vendedor: { tunic: 0xcfc0a0, himation: 0x8c6c4e, beard: true } },
  { id: 'verduras', x: -18, z: -28.5, fundo: '#76803c', listra: null, vendedor: { dress: true, tunic: 0xe4dac4, veil: 0x985c44 } },
  { id: 'carne', x: -18, z: -23, fundo: '#a9503c', listra: null, vendedor: { tunic: 0x985c44, short: true, beard: true } },
  // do outro lado dos Tiranicidas e da rua, de frente para as barracas de azeite e de vinho
  { id: 'cestaria', x: -18, z: -48, fundo: '#e0c695', listra: null, vendedor: { dress: true, tunic: 0xb99a68, veil: 0x76764f } },
  { id: 'ferramentas', x: -18, z: -54, fundo: '#98a2b6', listra: null, vendedor: { tunic: 0x76764f, short: true, beard: true } },
  // segunda ruazinha, ao sul da Via Panatenaica: três olhando para o leste e duas olhando para o oeste (lado: -1)
  // não passar de z = 1: a porta da Estoa Sul fica em (-24, 6.4)
  { id: 'queijos', x: -24, z: -8, fundo: '#ecdfc2', listra: '#8597b0', vendedor: { dress: true, tunic: 0xcfc0a0, veil: 0x8c6c4e } },
  { id: 'mel', x: -24, z: -3.6, fundo: '#f0d468', listra: null, vendedor: { tunic: 0x8a7a62, himation: 0xb99a68, beard: true } },
  { id: 'perfumes', x: -24, z: .8, fundo: '#c98ea0', listra: null, vendedor: { dress: true, tunic: 0xe4dac4, veil: 0x58627a } },
  { id: 'tecidos', x: -18, z: -9.5, lado: -1, fundo: '#efe3c8', listra: '#a47a98', vendedor: { dress: true, tunic: 0x985c44, veil: 0xe4dac4 } },
  { id: 'calcados', x: -18, z: -4, lado: -1, fundo: '#cbab80', listra: null, vendedor: { tunic: 0x76764f, short: true, beard: true } }
];

/* ---------- toldo: pano com cumeeira, caimento, barra na frente e atrás (como o desenho) ---------- */
function texturaToldo(fundo, listra) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = fundo; c.fillRect(0, 0, 256, 256);
  if (listra) {
    c.fillStyle = listra;
    for (const x of [18, 70, 122, 174, 226]) { c.fillRect(x, 0, 14, 256); c.fillRect(x + 19, 0, 4, 256); }
  }
  for (let i = 0; i < 1400; i++) {                               // trama do tecido
    const x = (i * 97) % 256, y = (i * 57) % 256;
    c.fillStyle = i % 2 ? 'rgba(60,40,20,.09)' : 'rgba(255,245,225,.10)';
    c.fillRect(x, y, i % 3 ? 7 : 1, i % 3 ? 1 : 7);
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
}
// perfil do fundo para a frente: [z, y]
const PERFIL = [[-1.34, 2.06], [-.85, 2.3], [-.35, 2.46], [.15, 2.38], [.65, 2.25], [1.1, 2.11], [1.36, 2.02], [1.38, 1.8]];
function toldo(grupo, def) {
  const W = 3.1, NX = 12, pos = [], uv = [], idx = [];
  for (let j = 0; j < PERFIL.length; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, x = (u - .5) * W, [z, y] = PERFIL[j];
    const barriga = j === 0 || j >= PERFIL.length - 2 ? 0 : -.07 * Math.abs(Math.sin(u * Math.PI * 3));
    const barra = j === PERFIL.length - 1 ? .05 * Math.abs(Math.sin(u * Math.PI * 9)) : 0;
    pos.push(x, y + barriga + barra, z); uv.push(u, j / (PERFIL.length - 1));
  }
  for (let j = 0; j < PERFIL.length - 1; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + NX + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  grupo.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texturaToldo(def.fundo, def.listra), side: THREE.DoubleSide })));
}

/* ---------- armação e mesa ---------- */
function barra(B, a, b, esp, cor) {                               // viga entre dois pontos quaisquer
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  const g = new THREE.BoxGeometry(esp, L, esp).toNonIndexed();
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())));
  g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2);
  B.geom(g, cor);
}
function armacao(B) {
  for (const x of [-1.36, 1.36]) {
    B.box(x, 0, 1.08, .13, 1.98, .13, 0, MADEIRA);                 // poste da frente
    B.box(x, 0, -1.08, .13, 2.08, .13, 0, MADEIRA);                // poste de trás
    barra(B, [x, 1.95, 1.3], [x, 2.3, -.35], .08, MADEIRA_ESC);   // caibros laterais
    barra(B, [x, 2.3, -.35], [x, 1.98, -1.3], .08, MADEIRA_ESC);
    barra(B, [x, 1.5, 1.08], [x - Math.sign(x) * .42, 1.9, 1.08], .07, MADEIRA_ESC);   // mão-francesa
    for (const z of [-1.08, 1.08]) B.box(x, 1.84, z, .19, .07, .19, 0, 0x3f3025);        // amarração
  }
  barra(B, [-1.5, 1.93, 1.08], [1.5, 1.93, 1.08], .1, MADEIRA_ESC);
  barra(B, [-1.5, 2.03, -1.08], [1.5, 2.03, -1.08], .1, MADEIRA_ESC);
  barra(B, [-1.55, 2.31, -.35], [1.55, 2.31, -.35], .08, MADEIRA_ESC);
  // mesa: três tábuas, pés, travessas e prateleira baixa
  [-.3, 0, .3].forEach((dz, i) => B.box(0, .78, .62 + dz, 2.52, .09, .28, 0, i === 1 ? MADEIRA_CLARA : 0x9a7044));
  for (const x of [-1.14, 1.14]) for (const z of [.3, .94]) B.box(x, 0, z, .11, .78, .11, 0, MADEIRA);
  for (const z of [.3, .94]) B.box(0, .66, z, 2.4, .08, .06, 0, MADEIRA_ESC);
  B.box(0, .24, .62, 2.34, .06, .6, 0, MADEIRA);
}

/* ---------- peças das mercadorias ---------- */
// D-205: menos lados nas peças miúdas (grãos, aros, flores); a forma da prancha é a mesma
const GRAO = r => new THREE.OctahedronGeometry(r * 1.15);
const revolucao = (pts, lados = 10) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), lados);
const DOMO = () => new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
function cesto(B, x, y, z, r, conteudo, graos) {
  B.parte(revolucao([[0, 0], [r * .78, 0], [r * .96, r * .34], [r, r * .66], [r * .9, r * .66]]), 0xa9793f, x, y, z);
  for (const [h, k] of [[.18, .9], [.42, .99], [.68, 1.02]]) B.parte(new THREE.TorusGeometry(r * k, r * .055, 4, 10), 0x8a5f2e, x, y + r * h, z, { rx: Math.PI / 2 });
  B.parte(DOMO(), conteudo, x, y + r * .56, z, { sx: r * .9, sy: r * .36, sz: r * .9 });
  for (let i = 0; i < 22; i++) {                                   // grãos soltos no monte
    const a = i * 2.399, d = r * .82 * Math.sqrt((i + .5) / 22);
    const h = r * .56 + r * .36 * Math.sqrt(Math.max(0, 1 - (d / (r * .9)) ** 2));
    B.parte(GRAO(r * .085), graos, x + Math.cos(a) * d, y + h, z + Math.sin(a) * d);
  }
}
function saco(B, x, y, z, conteudo) {
  B.parte(revolucao([[0, 0], [.24, .02], [.31, .2], [.27, .42], [.2, .5]]), 0xd3bd92, x, y, z);
  B.parte(new THREE.TorusGeometry(.21, .045, 5, 10), 0xe0cda4, x, y + .5, z, { rx: Math.PI / 2 });
  B.parte(DOMO(), conteudo, x, y + .46, z, { sx: .2, sy: .11, sz: .2 });
}
function vasoBarro(B, x, y, z, s) { B.parte(anforaGeo(), 0xb0603a, x, y, z, { sx: s, sy: s, sz: s }); }
function caixote(B, x, y, z, w, h, d) {
  B.box(x, y, z, w - .08, h - .06, d - .08, 0, 0x5d4026);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    B.box(x, y + .04 + k * h / 3, z + s * d / 2, w, h / 3 - .05, .035, 0, MADEIRA_CLARA);
    B.box(x + s * w / 2, y + .04 + k * h / 3, z, .035, h / 3 - .05, d, 0, 0x946a3e);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(x + sx * w / 2, y, z + sz * d / 2, .07, h, .07, 0, MADEIRA_ESC);
}

function cereais(B) {
  const tipos = [[0xb08a3c, 0x8f6f2c], [0xd9b45a, 0xf0d080], [0xa65f2e, 0xc87a40], [0x8a8a48, 0xa8a860]];   // lentilha, trigo, lentilha vermelha, fava
  [[-.92, .46], [-.3, .42], [.34, .46], [.95, .44]].forEach(([x, z], i) => cesto(B, x, .87, z, .28, ...tipos[i]));
  [[-.6, .86], [.08, .84], [.68, .86]].forEach(([x, z], i) => cesto(B, x, .87, z, .22, ...tipos[(i + 1) % 4]));
  saco(B, -1.0, 0, 1.4, 0xd9b45a); saco(B, .92, 0, 1.42, 0xcaa452);
  cesto(B, -.28, 0, 1.38, .34, 0xd2a84c, 0xecca74); cesto(B, .36, 0, 1.3, .27, 0x8a8a48, 0xa8a860);
  cesto(B, .5, .3, .62, .2, ...tipos[0]); cesto(B, -.5, .3, .62, .2, ...tipos[2]);
}

function verduras(B, grupo) {
  caixote(B, .12, 0, 1.36, .84, .26, .5); caixote(B, .12, .27, 1.36, .84, .26, .5);
  vasoBarro(B, -.92, 0, 1.36, .62);
  for (let i = 0; i < 16; i++) {                                   // ervas no vaso
    const a = i * 2.399, d = .04 + (i % 4) * .035;
    B.parte(new THREE.ConeGeometry(.06, .28, 5), i % 2 ? 0x4f7a2c : 0x66923a, -.92 + Math.cos(a) * d, .7 + (i % 3) * .03, 1.36 + Math.sin(a) * d, { rx: Math.sin(a) * .5, rz: -Math.cos(a) * .5 });
  }
  for (let i = 0; i < 11; i++) B.parte(new THREE.SphereGeometry(.072, 7, 6), i % 3 ? 0xeee3cc : 0xd9c6a4, -1.36 + (i % 2 ? .06 : -.06), 1.74 - i * .08, 1.19);   // réstia de alho
  barra(B, [-1.36, 1.9, 1.19], [-1.36, .94, 1.19], .018, 0xb99a68);
  const poe = (nome, x, y, z, s, rot = 0) => colocarPeca('comida/' + nome + '.glb', null, grupo, { x, y, z, s, rot });
  [[.62, .4], [1.02, .42], [.82, .78], [.42, .76], [1.06, .8]].forEach(([x, z], i) => poe('cabbage', x, .87, z, .72, i * 1.7));
  cesto(B, -.98, .87, .5, .24, 0x4f7a2c, 0x66923a);
  [-.6, -.48, -.36, -.24].forEach((x, i) => poe('leek', x, .87, .58, .66, i * .9));
  [[-.06, .42], [.1, .5], [.0, .66], [.16, .76], [-.1, .84]].forEach(([x, z], i) => poe('onion', x, .87, z, .42, i * 2.1));
  [[-.18, 1.27], [-.02, 1.44], [.04, 1.26], [.16, 1.42], [.26, 1.27], [.4, 1.43], [.44, 1.27]].forEach(([x, z], i) => poe('onion', x, .5, z, .52, i * 1.3));
  [[-.66, .88], [-.46, .9], [-.82, .84]].forEach(([x, z], i) => poe('radish', x, .87, z, .46, i * 2));
}

function pernil(B, x, y, z, s) {                                   // peça pendurada: corda, osso, carne e capa de gordura
  barra(B, [x, y + .02, z], [x, y - .2 * s, z], .018, 0xb99a68);
  B.parte(new THREE.CylinderGeometry(.038 * s, .038 * s, .16 * s, 8), 0xede4d0, x, y - .25 * s, z);
  B.parte(revolucao([[0, 0], [.12, .04], [.19, .17], [.17, .32], [.08, .46], [.05, .54]]), 0xa8433a, x, y - .84 * s, z, { sx: s, sy: s, sz: s * .62 });
  B.parte(new THREE.TorusGeometry(.145 * s, .024 * s, 6, 16), 0xe9d9c2, x, y - .66 * s, z, { sz: 1.4 });
  for (const [dx, h, comp, giro] of [[-.07, .62, .19, .45], [.05, .7, .15, -.35], [.02, .52, .11, .9]])   // veios de gordura na frente
    B.parte(new THREE.SphereGeometry(1, 8, 6), 0xf0e2cc, x + dx * s, y - h * s, z + .112 * s, { rz: giro, sx: .022 * s, sy: comp * s * .55, sz: .016 });
}
function posta(B, x, y, z, w, d, giro) {                          // peça de carne deitada: bloco, capa de gordura atrás e veios
  const lado = (dx, dz) => [x + dx * Math.cos(giro) + dz * Math.sin(giro), z - dx * Math.sin(giro) + dz * Math.cos(giro)];
  B.box(x, y, z, w, .1, d, giro, 0xa8362f);
  { const [px, pz] = lado(0, -d * .5); B.box(px, y, pz, w, .115, .045, giro, 0xf0e2cc); }
  for (const [dx, dz] of [[-.22, .1], [.12, -.06], [.28, .2]]) { const [px, pz] = lado(dx * w, dz * d); B.box(px, y + .1, pz, .035, .006, d * .42, giro + .5, 0xf0e2cc); }
}
function carne(B) {
  barra(B, [-1.3, 1.9, 1.02], [1.3, 1.9, 1.02], .055, MADEIRA_ESC);
  [[-.72, 1.02], [-.12, .9], [.72, 1.06]].forEach(([x, s]) => pernil(B, x, 1.9, 1.02, s));
  B.box(-.68, .87, .5, .8, .04, .5, 0, 0xc19a66); B.box(.6, .87, .56, .98, .04, .58, 0, 0xc19a66);      // tábuas de corte
  posta(B, -.88, .91, .44, .36, .2, .3); posta(B, -.5, .91, .58, .38, .22, -.4);
  posta(B, .34, .91, .46, .4, .24, .2); posta(B, .82, .91, .44, .34, .22, -.3); posta(B, .6, .91, .76, .46, .24, .1);
  vasoBarro(B, -.98, 0, 1.38, .66);
  caixote(B, .82, 0, 1.34, .62, .34, .46);
}

/* ---------- cestaria: tudo trançado numa malha só (textura de palha desenhada em canvas) ---------- */
function texturaPalha() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#8d7a5c'; c.fillRect(0, 0, 64, 64);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const deitada = (i + j) % 2 === 0;
    c.fillStyle = deitada ? '#fff6df' : '#e3d2ac';
    if (deitada) c.fillRect(i * 8, j * 8 + 1, 8, 6); else c.fillRect(i * 8 + 1, j * 8, 6, 8);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;   // sem sRGB: a palha fica clara como na prancha
}
function trancado() {
  const P = [], N = [], U = [], C = [];
  return {
    // geometria posicionada como em Batch.parte; rep = quantas vezes a palha se repete (volta, altura)
    parte(geo, hex, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}, rep = [8, 3]) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = new THREE.Color(hex);
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i));
        U.push(u.getX(i) * rep[0], u.getY(i) * rep[1]); C.push(c.r, c.g, c.b);
      }
    },
    mesh() {
      const g = new THREE.BufferGeometry();
      for (const [nome, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(a, k));
      return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texturaPalha(), vertexColors: true, side: THREE.DoubleSide }));
    }
  };
}
const PALHA = [0xd6a55c, 0xc08a46, 0xe0b874];
function balaio(T, B, x, y, z, r, h, cor, alca) {                  // cesto aberto: fundo, parede, borda e, se tiver, alça
  T.parte(revolucao([[0, 0], [r * .74, 0], [r * .93, h * .45], [r, h]], 16), cor, x, y, z, {}, [Math.round(r * 40), 3]);
  T.parte(new THREE.TorusGeometry(r, r * .075, 4, 16), 0xa87538, x, y + h, z, { rx: Math.PI / 2 }, [30, 1]);
  B.parte(new THREE.CircleGeometry(r * .92, 16), 0x7c5a30, x, y + h * .55, z, { rx: -Math.PI / 2 });   // sombra de dentro
  if (alca) T.parte(new THREE.TorusGeometry(r * .92, r * .07, 4, 12, Math.PI), 0x9c6c34, x, y + h, z, {}, [24, 1]);
}
function esteiraEmPe(T, x, z, r, h) {                             // esteira enrolada, em pé
  T.parte(new THREE.CylinderGeometry(r, r, h, 16, 1, true), 0xdcb873, x, h / 2, z, {}, [8, 16]);
  T.parte(new THREE.CircleGeometry(r, 16), 0xc9a060, x, h, z, { rx: -Math.PI / 2 }, [3, 3]);
  for (const k of [.45, .78]) T.parte(new THREE.TorusGeometry(r * k, .012, 4, 16), 0x8a6432, x, h + .005, z, { rx: Math.PI / 2 }, [1, 1]);
  for (const a of [.22, .8]) T.parte(new THREE.TorusGeometry(r, .022, 4, 12), 0x8a6432, x, h * a, z, { rx: Math.PI / 2 }, [1, 1]);
}
function cestaria(B, grupo) {
  const T = trancado();
  balaio(T, B, -.82, .87, .56, .34, .24, PALHA[0]); balaio(T, B, -.82, 1.11, .56, .26, .17, PALHA[2]);   // dois empilhados
  balaio(T, B, -.08, .87, .5, .36, .34, PALHA[1], true);
  balaio(T, B, .62, .87, .62, .3, .22, PALHA[2]);
  balaio(T, B, .42, .87, .28, .2, .18, PALHA[0]);
  balaio(T, B, -.6, .3, .62, .24, .2, PALHA[1]); balaio(T, B, .3, .3, .62, .26, .18, PALHA[2]);
  balaio(T, B, -.86, 0, 1.4, .42, .3, PALHA[1]); balaio(T, B, -.04, 0, 1.46, .34, .24, PALHA[0]); balaio(T, B, .56, 0, 1.34, .26, .38, PALHA[2], true);
  esteiraEmPe(T, 1.12, 1.34, .16, 1.55); esteiraEmPe(T, 1.45, 1.2, .14, 1.38);
  // bandeja redonda pendurada no poste e cesto de alça pendurado na viga
  T.parte(new THREE.CircleGeometry(.34, 22), PALHA[2], -1.34, 1.42, 1.19, {}, [6, 6]);
  for (const r of [.34, .22, .1]) T.parte(new THREE.TorusGeometry(r, r > .3 ? .035 : .012, 4, 16), 0x9c6c34, -1.34, 1.42, 1.2, {}, [1, 1]);
  barra(B, [.42, 1.9, 1.14], [.42, 1.76, 1.14], .018, 0xb99a68);
  balaio(T, B, .42, 1.24, 1.14, .24, .26, PALHA[0], true);
  grupo.add(T.mesh());
}

/* ---------- ferramentas: cabos de madeira e ferro ---------- */
const FERRO = 0x6b6e76, FERRO_CLARO = 0x9a9da5, CABO = 0xb0854e;
function pendurada(B, tipo, x) {                                   // ferramenta pendurada na frente, com a cabeça para cima
  const z = 1.17, topo = 1.74;
  barra(B, [x, 1.9, 1.1], [x, topo - .02, z], .016, 0x6a5a40);
  barra(B, [x, topo - .04, z], [x, topo - .62, z], .055, CABO);
  if (tipo === 'martelo') { B.box(x, topo - .15, z, .28, .14, .12, 0, FERRO); B.box(x + .165, topo - .135, z, .06, .11, .1, 0, FERRO_CLARO); }
  if (tipo === 'foice') {
    B.parte(new THREE.TorusGeometry(.15, .03, 4, 18, Math.PI * 1.25), FERRO_CLARO, x - .14, topo - .1, z, { sz: .5 });
    B.box(x, topo - .15, z, .08, .1, .08, 0, FERRO);
  }
  if (tipo === 'enxada') { barra(B, [x, topo - .1, z], [x + .11, topo - .08, z], .055, FERRO); B.box(x + .13, topo - .3, z, .05, .24, .22, 0, FERRO); }
  if (tipo === 'picareta') for (const s of [-1, 1]) barra(B, [x, topo - .08, z], [x + s * .17, topo - .2, z], .06, FERRO);
}
function deitada(B, x, z, giro, tipo) {                             // ferramenta deitada no tampo
  const y = .9, dx = Math.sin(giro), dz = Math.cos(giro);
  barra(B, [x - dx * .2, y, z - dz * .2], [x + dx * .14, y, z + dz * .14], .042, CABO);
  if (tipo === 'martelo') B.box(x + dx * .16, y - .03, z + dz * .16, .2, .08, .085, giro, FERRO);
  if (tipo === 'machadinha') { B.box(x + dx * .14, y - .02, z + dz * .14, .17, .035, .1, giro, FERRO); B.box(x + dx * .14 + dz * .09, y - .02, z + dz * .14 - dx * .09, .03, .035, .15, giro, FERRO_CLARO); }
  if (tipo === 'formao') barra(B, [x + dx * .14, y, z + dz * .14], [x + dx * .3, y, z + dz * .3], .024, FERRO_CLARO);
}
function ferramentas(B) {
  ['martelo', 'enxada', 'foice', 'picareta', 'foice', 'enxada', 'martelo'].forEach((t, i) => pendurada(B, t, -1.02 + i * .34));   // presas na viga da frente
  [['martelo', -.98, .6, .2], ['martelo', -.66, .66, -.15], ['machadinha', -.3, .6, .1], ['machadinha', .08, .66, -.2], ['formao', .42, .58, .05], ['formao', .58, .62, -.1], ['formao', .74, .6, .2], ['martelo', 1.04, .64, -.3]]
    .forEach(([t, x, z, giro]) => deitada(B, x, z, giro, t));
  for (let i = 0; i < 4; i++) B.parte(new THREE.TorusGeometry(.2 - i * .012, .026, 6, 20), i % 2 ? 0xb99a68 : 0xcdb07c, -1.36 + i * .006, 1.36 - i * .022, 1.18 + i * .012);   // rolo de corda
  B.box(-.9, 0, 1.42, .42, .34, .34, .25, 0xcfc4ac);                                              // pedra de amolar
  B.box(-.9, .34, 1.42, .3, .05, .12, .25, FERRO);
  barra(B, [.95, .03, 1.62], [1.05, 1.02, 1.3], .05, CABO); B.box(.94, 0, 1.64, .26, .07, .14, 0, FERRO);   // enxadão encostado
  barra(B, [.62, .03, 1.62], [.74, .98, 1.3], .05, CABO); B.parte(new THREE.TorusGeometry(.17, .02, 4, 16, Math.PI * 1.2), FERRO_CLARO, .57, .98, 1.3, { sz: .5 });
  B.box(0, .3, .62, .7, .14, .36, 0, 0x8a6238); for (let i = 0; i < 5; i++) barra(B, [-.28 + i * .13, .46, .5], [-.28 + i * .13, .46, .76], .03, i % 2 ? FERRO : CABO);
}

/* ---------- queijos: rodas inteiras, fatias, tábuas, pote e caixa redonda ---------- */
const CILINDRO = (r, h, ini = 0, arco = Math.PI * 2) => new THREE.CylinderGeometry(r, r, h, 20, 1, false, ini, arco);
function queijo(B, x, y, z, r, h, cor, falta = 0, giro = 0) {   // falta: fatia tirada (em radianos)
  B.parte(CILINDRO(r, h, 0, Math.PI * 2 - falta), cor, x, y + h / 2, z, { ry: giro });
  if (falta) for (const a of [giro, giro + Math.PI * 2 - falta]) B.parte(new THREE.PlaneGeometry(r, h), 0xf6e3a8, x + Math.sin(a) * r / 2, y + h / 2, z + Math.cos(a) * r / 2, { ry: a - Math.PI / 2 });
}
function fatia(B, x, y, z, r, h, cor, giro) { queijo(B, x, y, z, r, h, cor, Math.PI * 1.7, giro); }
function pote(B, x, y, z, r, h, cor, tampa = true) {              // pote bojudo de barro, com tampa e botão
  B.parte(revolucao([[0, 0], [r * .6, 0], [r, h * .32], [r * .96, h * .62], [r * .55, h * .85], [r * .66, h]], r > .14 ? 14 : 9), cor, x, y, z);
  if (tampa) { B.parte(new THREE.CylinderGeometry(r * .6, r * .72, h * .09, 10), 0x8a4a2a, x, y + h * 1.04, z); B.parte(new THREE.SphereGeometry(r * .17, 6, 4), 0x8a4a2a, x, y + h * 1.14, z); }
}
function queijos(B) {
  for (const [x, z] of [[-.8, .52], [.3, .48]]) B.box(x, .87, z, .7, .035, .5, 0, 0xc19a66);
  queijo(B, -.86, .905, .5, .24, .14, 0xf1e2b4); queijo(B, -.86, 1.045, .5, .21, .12, 0xf6ecc8);
  queijo(B, -.34, .87, .7, .17, .1, 0xf4ead0, 1.1, .4);
  queijo(B, .22, .905, .42, .27, .3, 0xe6b23c);
  queijo(B, .68, .87, .74, .16, .09, 0xf1e2b4, 1.3, -.5);
  fatia(B, .1, .87, .82, .2, .1, 0xe6b23c, .3); fatia(B, .34, .87, .84, .16, .1, 0xe6b23c, -.5);
  pote(B, .94, .87, .42, .19, .42, 0xb0603a);
  queijo(B, -.5, .3, .62, .2, .11, 0xf4ead0); queijo(B, .1, .3, .62, .22, .12, 0xf1e2b4); queijo(B, .66, .3, .6, .17, .1, 0xe9cf7c);
  B.parte(CILINDRO(.3, .42), 0xd8bd8a, .72, .21, 1.38);                                 // caixa redonda no chão
  for (const h of [.05, .3, .43]) B.parte(new THREE.TorusGeometry(.305, .022, 5, 22), 0x9a7440, .72, h, 1.38, { rx: Math.PI / 2 });
  queijo(B, .72, .44, 1.38, .24, .09, 0xf4ead0);
  cesto(B, -.8, 0, 1.38, .3, 0xf1e2b4, 0xf6ecc8);
}

/* ---------- mel: potes com tampa, quadros de favo e caixote ---------- */
function texturaFavo() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#c98a1c'; c.fillRect(0, 0, 128, 128);
  const r = 9, dx = r * Math.sqrt(3), dy = r * 1.5;
  for (let j = 0; j < 11; j++) for (let i = 0; i < 10; i++) {
    const x = i * dx + (j % 2 ? dx / 2 : 0), y = j * dy;
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * .84, y + Math.sin(a) * r * .84); }
    c.fillStyle = (i + j) % 3 ? '#f2b62f' : '#ffd35c'; c.fill();
  }
  return new THREE.CanvasTexture(cv);
}
function mel(B, grupo) {
  pote(B, -.86, .87, .46, .23, .42, 0xb0603a); pote(B, -.3, .87, .42, .25, .46, 0x9c5232);
  [[-.98, .84, .1], [-.66, .86, .12], [-.34, .86, .1], [-.04, .82, .11], [.2, .5, .12]].forEach(([x, z, r]) => pote(B, x, .87, z, r, r * 1.7, 0xc07a44));
  [-.62, -.22, .2].forEach(x => pote(B, x, .3, .62, .13, .24, 0xb0603a));
  const favo = new THREE.MeshLambertMaterial({ map: texturaFavo() });
  for (const [x, y, z] of [[.56, 1.08, .42], [.98, 1.08, .42], [.56, .98, .84], [.98, .98, .84]]) {
    const giro = z > .6 ? -.55 : -.28;                            // quadro inclinado, virado para quem passa
    const q = new THREE.Mesh(new THREE.PlaneGeometry(.34, .28), favo); q.position.set(x, y, z + .03); q.rotation.x = giro; grupo.add(q);
    B.parte(new THREE.BoxGeometry(.4, .34, .05), 0x9a7040, x, y, z, { rx: giro });
  }
  caixote(B, .78, 0, 1.36, .72, .36, .5); B.box(.78, .36, 1.36, .78, .045, .56, 0, 0x9c6c3e);   // com tampa
  [[-.92, 1.38, .17], [-.52, 1.46, .13], [-.16, 1.36, .15], [.16, 1.48, .1]].forEach(([x, z, r]) => pote(B, x, 0, z, r, r * 1.8, 0xb0603a));
}

/* ---------- formas recortadas: túnica, couro cru e sola ---------- */
function recorte(B, pontos, esp, cor, x, y, z, giros) {
  const forma = new THREE.Shape(pontos.map(([a, b]) => new THREE.Vector2(a, b)));
  B.parte(new THREE.ExtrudeGeometry(forma, { depth: esp, bevelEnabled: false }), cor, x, y, z, giros);
}
const TUNICA = [[-.09, 0], [-.25, -.03], [-.3, -.19], [-.18, -.21], [-.21, -.7], [.21, -.7], [.18, -.21], [.3, -.19], [.25, -.03], [.09, 0], [0, -.07]];
function tecidos(B) {
  [0xefe8d8, 0x4f6488, 0xa8473c, 0x8a5a48].forEach((c, i) => {   // na frente, do meio para a direita
    const x = -.36 + i * .48, z = 1.13 + (i % 2) * .03;
    recorte(B, TUNICA.map(([a, b]) => [a * .84, b * .92]), .035, c, x, 1.82, z);
    B.box(x, 1.47, z + .045, .26, .04, .012, 0, i % 2 ? 0xd9c39a : 0x7d4a66);   // cordão na cintura
  });
  const rolo = (x, y, z, r, c, comp = .72) => {
    B.parte(CILINDRO(r, comp), c, x, y + r, z, { rz: Math.PI / 2 });
    for (const s of [-1, 1]) { B.parte(new THREE.TorusGeometry(r * .55, .012, 4, 14), 0xe9dcc0, x + s * comp / 2, y + r, z, { ry: Math.PI / 2 }); }
  };
  rolo(-.84, .87, .62, .12, 0x46628a); rolo(-.84, .87, .9, .09, 0xd8c29a); rolo(-.84, 1.08, .7, .09, 0x46628a, .66);
  rolo(-.04, .87, .8, .11, 0xe6d6b2, .76);
  [0xa8473c, 0xd9c39a, 0x8a3c34].forEach((c, i) => B.box(.68, .87 + i * .07, .74, .52 - i * .03, .065, .4, .04 * i, c));
  rolo(1.04, .87, .5, .085, 0x8a5a48, .34);
  [[.5, 0x8a5a78, 0xe6d6b2], [.96, 0x46628a, 0xd8c29a]].forEach(([x, c, fio]) => {      // panos caídos pela frente da mesa
    B.box(x, .34, .93, .36, .57, .02, 0, c); B.box(x, .895, .8, .36, .02, .28, 0, c);
    for (const h of [.4, .5]) B.box(x, h, .944, .36, .035, .006, 0, fio);
  });
  [0x46628a, 0xe4dac4].forEach((c, i) => B.box(-.5, .3 + i * .08, .62, .56, .075, .44, 0, c));
  [0xa8473c, 0xd9c39a].forEach((c, i) => B.box(.46, .3 + i * .08, .62, .56, .075, .44, 0, c));
}

/* ---------- calçados e couro: sandálias aos pares, couros pendurados e tiras enroladas ---------- */
const SOLA = [[-.045, -.13], [.045, -.13], [.06, -.04], [.05, .04], [.065, .1], [.03, .14], [-.03, .14], [-.065, .1], [-.05, .04], [-.06, -.04]];
function sandalia(B, x, y, z, giro) {
  const k = 1.5, c = Math.cos(giro), n = Math.sin(giro), tira = 0x3f2212;
  const P = (a, h, b) => [x + a * c + b * n, y + h, z - a * n + b * c];              // a = largura, b = comprimento
  recorte(B, SOLA.map(([a, b]) => [a * k, b * k]), .03, 0xa9743f, x, y + .03, z, { rx: Math.PI / 2, rz: -giro });
  for (const s of [-1, 1]) barra(B, P(0, .045, .17), P(s * .08, .04, .02), .022, tira);   // tiras em V, rentes à sola
  barra(B, P(-.07, .045, -.04), P(.07, .045, -.04), .026, tira);                      // tira do peito do pé
  barra(B, P(-.065, .045, -.15), P(.065, .045, -.15), .03, tira);                     // calcanheira
}

const COURO = [[-.16, 0], [.16, 0], [.24, -.1], [.17, -.24], [.26, -.5], [.1, -.44], [0, -.56], [-.12, -.45], [-.25, -.52], [-.18, -.25], [-.25, -.09]];
function calcados(B) {
  [[.02, 0x9a5a34, .95], [.55, 0x7c3f26, 1.05], [1.06, 0xa86a3c, .9]].forEach(([x, c, k]) => recorte(B, COURO.map(([a, b]) => [a * k, b * k]), .025, c, x, 1.82, 1.13));
  for (let i = 0; i < 4; i++) barra(B, [-1.14 + i * .11, 1.9, 1.13], [-1.14 + i * .11, 1.28 + (i % 2) * .14, 1.13], .036, i % 2 ? 0x5a3018 : 0x8a5a30);   // cintos
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = -.9 + i * .6 + s * .11;
    sandalia(B, x, .87, .46, .1 * s); sandalia(B, x, .87, .84, .1 * s);
    if (i < 3) sandalia(B, x + .3, .3, .64, .1 * s);
  }
  for (let i = 0; i < 4; i++) B.parte(new THREE.TorusGeometry(.19 - i * .018, .022, 5, 20), i % 2 ? 0x8a5a30 : 0x6a3c22, 1.36 - i * .006, 1.28 - i * .016, 1.18 + i * .012);
}

/* ---------- perfumes: alabastros, aríbalos, alfazema, espelho de bronze e cofre ---------- */
function alabastro(B, x, y, z, k, cor) {
  B.parte(revolucao([[0, 0], [.04, .01], [.072, .07], [.066, .17], [.032, .24], [.026, .29], [.055, .31], [.05, .33], [0, .33]], 9), cor, x, y, z, { sx: k, sy: k, sz: k });
}
function aribalo(B, x, y, z, k, cor) {
  B.parte(new THREE.SphereGeometry(.09, 9, 6), cor, x, y + .08 * k, z, { sx: k, sy: k * .9, sz: k });
  B.parte(new THREE.CylinderGeometry(.028, .028, .07, 8), cor, x, y + .175 * k, z, { sx: k, sy: k, sz: k });
  B.parte(new THREE.CylinderGeometry(.055, .045, .022, 10), 0x6a3a24, x, y + .215 * k, z, { sx: k, sy: k, sz: k });
}
function alfazema(B, x, y, z) {
  for (let i = 0; i < 17; i++) {
    const a = i * 2.399, abre = .06 + (i % 5) * .038, h = .34 + (i % 4) * .05;
    const topo = [x + Math.cos(a) * abre, y + h, z + Math.sin(a) * abre * .6];
    barra(B, [x, y, z], topo, .012, 0x6d8a46);
    for (let k = 0; k < 3; k++) B.parte(GRAO(.028 - k * .004), k % 2 ? 0x8a6cb4 : 0x6f559c, topo[0], topo[1] + k * .042, topo[2]);
  }
}
function perfumes(B) {
  pote(B, -.92, .87, .5, .16, .3, 0xe9ddc4, false); alfazema(B, -.92, 1.14, .5);
  [[-.54, .4, 1.15], [-.34, .7, 1], [-.1, .44, 1.3], [.12, .74, .95]].forEach(([x, z, k]) => alabastro(B, x, .87, z, k, 0xefe6d2));
  [[-.62, .8, .95], [-.36, .42, 1.2]].forEach(([x, z, k]) => aribalo(B, x, .87, z, k, 0xc8703f));
  B.parte(new THREE.CylinderGeometry(.09, .12, .05, 14), 0xb8863c, .42, .9, .46);       // espelho de bronze em pé
  barra(B, [.42, .9, .46], [.42, 1.12, .46], .036, 0xb8863c);
  B.parte(CILINDRO(.21, .035), 0xb8863c, .42, 1.32, .46, { rx: Math.PI / 2 });
  B.parte(CILINDRO(.17, .012), 0xf0cf82, .42, 1.32, .486, { rx: Math.PI / 2 });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) pote(B, .68 + i * .15, .87 + k * .001, .62 + (i % 2) * .08 + k * .2, .062, .11, k ? 0xe4d2ae : 0xd9a866);
  [-.6, -.3, 0].forEach((x, i) => aribalo(B, x, .3, .64, 1.1, i % 2 ? 0x2f2824 : 0xc8703f));
  [.34, .6].forEach(x => alabastro(B, x, .3, .64, 1.1, 0xefe6d2));
  B.box(.74, 0, 1.38, .56, .26, .38, 0, 0x8a5c34); B.box(.74, .26, 1.38, .6, .07, .42, 0, 0x9c6c3e);   // cofre
  B.box(.74, .17, 1.575, .09, .11, .02, 0, 0xb8863c);
  pote(B, -.8, 0, 1.4, .2, .46, 0xb0603a); pote(B, -.34, 0, 1.46, .12, .24, 0xe9ddc4);
}

// Conversas com os vendedores (D-100). Ficam fora de CONVERSAS (as 10 conversas do original continuam contadas à parte).
export const VENDEDORES = [];   // {id, dados, f, x, z, ponto, r}

export function construirBarracasPrancha(scene) {
  for (const def of BARRACAS_PRANCHA) {
    const y = groundY(def.x, def.z);
    const grupo = new THREE.Group(); grupo.name = 'barraca-' + def.id;
    const lado = def.lado || 1;
    grupo.position.set(def.x, y, def.z); grupo.rotation.y = lado * Math.PI / 2;     // +z local = leste (lado -1: oeste)
    scene.add(grupo);
    const B = new Batch();
    armacao(B);
    toldo(grupo, def);
    ({ cereais, verduras, carne, cestaria, ferramentas, queijos, mel, perfumes, tecidos, calcados })[def.id](B, grupo);
    grupo.add(B.mesh());
    addOBB(def.x, def.z, 1.2, 1.45, 0, 'barraca-' + def.id);                        // caixa da prancha: 2,4 x 2,9
    const f = criarNpc(scene, def.vendedor, def.x - .7 * lado, def.z, [def.x + 3 * lado, def.z]); cortar(f); f.longe = 55;
    const id = 'b_' + def.id;   // alcance curto, bem na frente da banca: não toma o lugar de quem já conversava na praça
    criarSelo(scene, def.x + .3 * lado, def.z, 3.05, 'conversa', () => ouvida(id));
    VENDEDORES.push({ id, tipo: 'conversa', dados: FALAS_BARRACAS[def.id], f, x: def.x - .7 * lado, z: def.z, ponto: [def.x + 1.75 * lado, def.z], r: 1.1 });
  }
  registrarFonte(() => VENDEDORES.map(c => ({
    id: 'conversa:' + c.id, x: c.ponto[0], z: c.ponto[1], r: c.r,
    texto: (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who, f: () => conversar(c)
  })), { prio: 1, vista: true });
}
