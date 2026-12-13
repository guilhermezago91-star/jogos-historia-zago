import { carregarGLBLocal } from '../motor/assets.js';
import { addPiso, groundY, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';

const REBOCO = 0xeed2ad;
const CALCARIO = 0xead7b6;
const OCRE = 0xa44732;
const AZUL = 0x405875;
const MADEIRA = 0x855026;
const MADEIRA_CLARA = 0xa56e36;
const TOPO = 5.56;
const CIMALHA = 5.86;
const PAREDE = .46;
const VESTIBULO = 4.15;

export function montarExteriorBouleuterio(scene, T, Tr, criarRef, L, largura, fundo) {
  const hx = largura / 2, hz = fundo / 2;
  const xParede = hx - PAREDE / 2 - .04;
  const zFundo = -hz + PAREDE / 2 + .02;
  const zPortico = hz - .42;
  const fimDegrau = hz;
  const vao = 2.45;
  const colunas = [-4.92, -1.84, 1.84, 4.92];
  const pedra = new Batch(), reboco = new Batch(), colunasLisas = new Batch();
  const P = criarRef(pedra, L.x, L.z, T.ry, T.y0);
  const R = criarRef(reboco, L.x, L.z, T.ry, T.y0);
  const C = criarRef(colunasLisas, L.x, L.z, T.ry, T.y0);

  // Fundação contínua, com blocos aparentes acima do terreno e patamar no vão central.
  T.box(0, -.60, -.14, largura - .16, .70, fundo - .35, 0x8e795e);
  P.box(0, -.16, -.17, largura - .16, .26, fundo - .36, CALCARIO);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      P.box((i - 7.5) * .926, -.16, s * (hz - .056) - (s > 0 ? .24 : 0), .914, .43, .105, CALCARIO);
    }
    for (let i = 0; i < 14; i++) {
      P.box(s * (hx - .056), -.16, (i - 6.5) * .916, .106, .43, .904, CALCARIO);
    }
  }
  for (let i = -2; i <= 2; i++) {
    C.box(i * .73, -.13, fimDegrau - .15, .721, .245, .30, CALCARIO);
    C.box(i * .66, .083, hz - .367, .652, .152, .376, CALCARIO);
  }
  P.box(0, .098, (VESTIBULO + hz - .26) / 2, largura - .13, .137, hz - .26 - VESTIBULO, CALCARIO);
  const [entradaX, entradaZ] = T.W(0, fimDegrau - .15);
  addPiso(entradaX - .15, entradaX + .15, entradaZ - 1.82, entradaZ + 1.82, T.y0 + .115);

  const [patamarX, patamarZ] = T.W(0, VESTIBULO);
  addPiso(patamarX, entradaX - .11, patamarZ - hx + .05, patamarZ + hx - .05, T.y0 + .235);
  addPiso(entradaX - .42, entradaX - .029, entradaZ - 1.65, entradaZ + 1.65, T.y0 + .235);

  // O eixo da régua é o comprimento de cada parede. Janelas são vãos reais com treliça.
  function parede(lateral, pos, inicio, fim, janelas) {
    function bloco(u, y, comprimento, altura, cor, material = T, espessura = PAREDE) {
      if (lateral) material.box(pos, y, u, espessura, altura, comprimento, cor);
      else material.box(u, y, pos, comprimento, altura, espessura, cor);
    }
    const centro = (inicio + fim) / 2, comprimento = fim - inicio;
    bloco(centro, .267, comprimento, 1.083, OCRE);
    bloco(centro, 1.35, comprimento, 1.00, REBOCO, R);
    bloco(centro, 4.04, comprimento, TOPO - 4.04, REBOCO, R);
    bloco(centro, TOPO, comprimento, .26, AZUL);
    let borda = inicio;
    for (const u of janelas) {
      const w = 1.12;
      bloco((borda + u - w / 2) / 2, 2.35, u - w / 2 - borda, 1.69, REBOCO, R);
      bloco(u, 2.28, 1.30, .13, MADEIRA_CLARA, T, .54);
      bloco(u, 3.94, 1.28, .12, MADEIRA, T, .51);
      for (const s of [-1, 1]) {
        bloco(u + s * (w / 2 - .041), 2.40, .082, 1.56, MADEIRA, T, .43);
      }
      const passo = .255, peitoril = 2.42, altura = 1.52;
      for (let i = -7; i <= 2; i++) {
        const a = i * passo;
        const ini = Math.max(0, (-.51 - a) / altura);
        const fim = Math.min(1, (.51 - a) / altura);
        if (fim <= ini) continue;
        const y0 = peitoril + ini * altura, y1 = peitoril + fim * altura;
        linha(T, lateral, pos + .026, u + a + ini * altura, y0, u + a + fim * altura, y1, .047, MADEIRA_CLARA);
        linha(T, lateral, pos - .026, u - a - ini * altura, y0, u - a - fim * altura, y1, .047, MADEIRA);
      }
      borda = u + w / 2;
    }
    bloco((borda + fim) / 2, 2.35, fim - borda, 1.69, REBOCO, R);
  }
  parede(false, zFundo, -xParede, xParede, [-3.8, 3.8]);
  for (const s of [-1, 1]) parede(true, s * xParede, zFundo, zPortico, [-.22]);
  T.solid(0, zFundo, hx, .30, 'boule-fundo');
  for (const s of [-1, 1]) T.solid(s * (hx - .25), 0, .30, hz, 'boule-lado');

  // Parede recuada do vestíbulo e porta aberta para o salão.
  for (const s of [-1, 1]) {
    const w = xParede - vao / 2, x = s * (vao / 2 + w / 2);
    T.box(x, .10, VESTIBULO, w, 1.25, PAREDE, OCRE);
    R.box(x, 1.35, VESTIBULO, w, TOPO - 1.35, PAREDE, REBOCO);
    T.solid(x, VESTIBULO, w / 2, PAREDE / 2, 'boule-vestibulo');
    T.box(s * (vao / 2 - .066), .10, VESTIBULO, .132, 3.54, .59, MADEIRA_CLARA);
    T.box(s * (vao / 2 - .21), .10, VESTIBULO - .62, .085, 3.34, 1.02, MADEIRA);
    for (let i = 0; i < 5; i++) {
      const z = VESTIBULO - 1.08 + i * .21;
      T.box(s * (vao / 2 - .255), .14, z, .024, 3.24, .024, 0x674021);
    }
  }
  R.box(0, 3.64, VESTIBULO, vao, TOPO - 3.64, PAREDE, REBOCO);
  T.box(0, TOPO, VESTIBULO, 2 * xParede, .25, PAREDE, AZUL);
  T.box(0, 3.51, VESTIBULO, vao + .21, .16, .65, MADEIRA_CLARA);
  P.box(0, .095, VESTIBULO, vao, .038, .72, CALCARIO);

  // Antas com juntas, quatro colunas dóricas lisas e capitéis simples.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      P.box(s * xParede, .10 + i * .55, zPortico, .55, .541, .69, CALCARIO);
    }
  }
  for (const x of colunas) {
    C.col(x, .235, zPortico, .53, .55, .13, CALCARIO, 20);
    C.col(x, .365, zPortico, .32, .48, 4.485, CALCARIO, 20);
    C.col(x, 4.85, zPortico, .36, .32, .13, CALCARIO, 20);
    C.col(x, 4.98, zPortico, .51, .36, .25, CALCARIO, 20);
    C.box(x, 5.23, zPortico, 1.06, .19, .95, CALCARIO);
    T.circ(x, zPortico, .45, 'boule-coluna');
  }

  for (const [a, b] of [[-xParede, colunas[0]], [colunas[0], colunas[1]], [colunas[2], colunas[3]], [colunas[3], xParede]]) {
    const esquerda = a + .46, direita = b - .46, larguraGrade = direita - esquerda;
    const x = (esquerda + direita) / 2;
    for (const y of [.25, 1.40]) T.box(x, y, zPortico, larguraGrade + .16, .14, .19, MADEIRA_CLARA);
    for (const ponta of [esquerda, direita]) T.box(ponta, .15, zPortico, .15, 1.40, .20, MADEIRA);
    linha(T, false, zPortico + .015, esquerda, .36, direita, 1.43, .11, MADEIRA, 1);
    linha(T, false, zPortico - .045, esquerda, .36, direita, 1.43, .11, MADEIRA_CLARA, -1);
    T.solid(x, zPortico, (b - a) / 2, .15, 'boule-grade');
  }

  T.box(0, 5.42, zPortico, largura - .06, .25, .72, MADEIRA_CLARA);
  T.box(0, 5.67, zPortico, largura - .07, .16, .64, MADEIRA);
  for (let i = 0; i < 24; i++) {
    const x = (i - 11.5) * .60;
    T.box(x, 5.60, zPortico + .34, .19, .19, .22, MADEIRA_CLARA);
    T.box(x, 5.63, zPortico - .28, .18, .21, .91, MADEIRA);
  }

  const telhas = montarCobertura(scene, Tr, T, R, hx, hz, xParede);
  const bases = [[pedra, 'calcario', 'Calcário poroso'], [reboco, 'reboco', 'Reboco claro'], [colunasLisas, 'colunas', 'Reboco claro']];
  const acabamentos = bases.map(([lote, id, nome]) => {
    const mesh = lote.mesh();
    mesh.name = 'boule-exterior-' + id;
    mesh.material.emissive.setHex(id === 'colunas' ? 0x3b291a : 0x221910);
    mesh.material.side = THREE.DoubleSide;
    projetarUV(mesh.geometry, 1.8);
    scene.add(mesh);
    OCLUSORES.push(mesh);
    return [mesh.material, nome];
  });
  const materiais = Promise.all([
    carregarGLBLocal('./modelos/agora/estoa-real.glb').then(gl => {
      const fontes = new Map();
      gl.scene.traverse(o => {
        if (o.isMesh) for (const m of [].concat(o.material)) fontes.set(m.name, m);
      });
      for (const [m, nome] of [...acabamentos, [telhas.material, 'roof-tile-low-01ab']]) {
        const mapa = fontes.get(nome)?.map;
        if (!mapa) throw new Error(nome + ' não encontrado na Estoa Real');
        m.map = mapa.clone();
        m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
        m.map.needsUpdate = m.needsUpdate = true;
      }
    }),
    povoarEntrada(scene, T),
  ]).catch(e => console.warn('Detalhes do exterior do Bouleutério:', e.message));
  return { telhas, materiais };
}

// Peças inclinadas no plano XY ou ZY, sem girar o referencial do edifício.
function linha(T, lateral, pos, u0, y0, u1, y1, grossura, cor, s = 1) {
  if (s < 0) [y0, y1] = [y1, y0];
  const u = (u0 + u1) / 2, y = (y0 + y1) / 2;
  const ang = Math.atan2(y1 - y0, u1 - u0);
  const geo = new THREE.BoxGeometry(Math.hypot(u1 - u0, y1 - y0), grossura, grossura);
  if (lateral) geo.rotateZ(ang).rotateY(-Math.PI / 2);
  else geo.rotateZ(ang);
  T.parte(geo, cor, lateral ? pos : u, y, lateral ? u : pos);
}

function montarCobertura(scene, Tr, T, R, hx, hz, xParede) {
  const agua = hz - .065, altura = 1.94;
  const inclinacao = altura / agua;
  const topo = CIMALHA + altura;
  const s = new THREE.Shape();
  s.moveTo(-agua, 0); s.lineTo(agua, 0); s.lineTo(0, altura); s.closePath();
  const empena = new THREE.ExtrudeGeometry(s, { depth: .37, bevelEnabled: false });
  empena.translate(0, 0, -.185).rotateY(-Math.PI / 2);
  for (const lado of [-1, 1]) {
    R.parte(empena, REBOCO, lado * xParede, CIMALHA, 0);
    T.box(lado * xParede, 5.81, 0, .63, .16, agua * 2, MADEIRA_CLARA);
    for (const ponta of [-1, 1]) linha(Tr, true, lado * (hx - .12), 0, topo, ponta * agua, CIMALHA, .22, MADEIRA);
    Tr.box(0, CIMALHA - .10, lado * agua, hx * 2 - .04, .22, .12, MADEIRA);
    const suporte = new THREE.BoxGeometry(hx * 2 - .10, .10, Math.hypot(agua, altura));
    suporte.rotateX(lado * Math.atan(inclinacao));
    Tr.parte(suporte, MADEIRA, 0, topo - altura / 2 - .063, lado * agua / 2);
  }
  // Tesouras transversais e terças longitudinais sob as duas águas.
  for (const x of [-6.82, -4.28, -2.14, 0, 2.14, 4.28, 6.82]) {
    Tr.box(x, 5.80, 0, .23, .24, 12.48, MADEIRA);
    Tr.box(x, 6.02, 0, .20, 1.62, .21, MADEIRA_CLARA);
    for (const s of [-1, 1]) {
      linha(Tr, true, x, s * 6.22, 6.00, 0, topo - .20, .19, MADEIRA_CLARA);
      linha(Tr, true, x, s * 3.15, 6.01, s * 1.40, 7.13, .16, MADEIRA);
    }
  }
  for (const z of [-5.75, -4.25, -2.85, -1.43, 0, 1.43, 2.85, 4.25, 5.75]) {
    Tr.box(0, topo - Math.abs(z) * inclinacao - .33, z, hx * 2 - .43, .18, .14, MADEIRA);
  }
  Tr.box(0, 5.78, -2.55, 9.25, .25, .25, MADEIRA);
  for (const x of [-4.28, 4.28]) Tr.box(x, 5.79, -.64, .25, .23, 4.3, MADEIRA_CLARA);

  const pos = [], uv = [], idx = [], col = [];
  const fiadas = 12, faixas = 40, du = (hx * 2 - .11) / faixas;
  const perfil = [0, .10, .14, .10, 0, -.018];
  const tons = [0xffddba, 0xffd4af, 0xf2c7a0, 0xf7c99d, 0xffdfb7].map(c => new THREE.Color(c));
  for (const lado of [-1, 1]) {
    for (let i = 0; i < faixas; i++) {
      for (let j = 0; j < fiadas; j++) {
        const a = j * agua / fiadas;
        const b = Math.min(agua, (j + 1) * agua / fiadas + .035);
        const n = perfil.length, off = pos.length / 3;
        const tom = tons[(i * 17 + j * 11 + i * j) % tons.length];
        for (const d of [a, b]) perfil.forEach((h, k) => {
          pos.push(-hx + .055 + du * (i + k / (n - 1)), topo - d * inclinacao + h + (d === b ? .038 : 0), lado * d);
          uv.push(k / (n - 1), d === a ? 0 : 1);
          col.push(tom.r, tom.g, tom.b);
        });
        for (let k = 0; k < n - 1; k++) {
          const v = off + k;
          if (lado > 0) idx.push(v, v + n, v + 1, v + 1, v + n, v + n + 1);
          else idx.push(v, v + 1, v + n, v + 1, v + n + 1, v + n);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x46200d }));
  const [x, z] = T.W(0, 0);
  m.position.set(x, T.y0, z);
  m.rotation.y = T.ry;
  m.name = 'boule-telhas';
  scene.add(m);

  const cumeeira = new THREE.CylinderGeometry(.235, .235, .46, 10, 1, true, 0, Math.PI);
  cumeeira.rotateZ(Math.PI / 2);
  for (let i = 0; i < 33; i++) {
    Tr.parte(cumeeira, i % 3 ? 0xb86341 : 0xa95536, (i - 16) * .445, topo + .03, 0);
  }
  return m;
}

function projetarUV(g, escala) {
  const uv = [], p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const normalY = Math.abs(n.getY(i)), normalX = Math.abs(n.getX(i));
    uv.push((normalX > .7 ? z : x) / escala, (normalY > .7 ? z : y) / escala);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

function povoarEntrada(scene, T) {
  const barro = new THREE.MeshLambertMaterial({ color: 0xb2663a, emissive: 0x3a1a08 });
  const itens = [
    ['jogo/objetos/ancient_greek_jar', [[-7.94, 6.06, .91, true], [7.90, 6.08, .87, true]]],
    ['jogo/objetos/greek_jar', [[-7.86, 5.24, .72, true], [7.84, 5.26, .66, true]]],
    ['0ad/flora-trees-olive', [[-9.6, -3.60, 5.0], [9.8, -3.20, 4.25]]],
    ['0ad/flora-trees-mediterranean-cypress', [[-8.65, -5.80, 6.8], [8.85, -5.7, 7.25]]],
  ];
  return Promise.all(itens.map(async ([arquivo, pontos]) => {
    const { scene: src } = await carregarGLBLocal('./modelos/' + arquivo + '.glb');
    const caixa = new THREE.Box3().setFromObject(src);
    const c = caixa.getCenter(new THREE.Vector3());
    for (const [lx, lz, altura, vaso] of pontos) {
      const [x, z] = T.W(lx, lz), y = groundY(x, z);
      const grupo = new THREE.Group(), obj = src.clone(true);
      if (vaso) obj.traverse(o => { if (o.isMesh) o.material = barro; });
      obj.position.sub(new THREE.Vector3(c.x, caixa.min.y, c.z));
      grupo.name = vaso ? 'boule-vaso' : 'boule-arvore';
      grupo.position.set(x, y, z);
      grupo.scale.setScalar(altura / (caixa.max.y - caixa.min.y));
      grupo.rotation.y = T.ry + lx * 1.27;
      grupo.add(obj); scene.add(grupo);
    }
  }));
}
