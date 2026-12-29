// Santuário de Dioniso Eleutério e Odeão de Péricles em 415 a.C. (D-060, etapa 4). Complementa teatro.js e teatro-vida.js.
//   Templo antigo de Dioniso: na pegada `dionysus` da Planta C (14 × 6 u, ao sul da skené), com a forma de um templo pequeno (degraus,
//     cela, duas colunas entre as antas, telhado de duas águas), de frente para o leste. Só existia o templo antigo: o novo, ao lado, é do
//     século IV a.C. A estátua de madeira do deus ficava lá dentro (Pausânias 1.20.3); o templo é fechado, como a prisão.
//   Odeão de Péricles: versão reduzida (~14 × 14 u) na área livre a leste do teatro, fora de qualquer pegada da Planta C (a Planta C não
//     tem o Odeão; posição medida: sem colisores, a ~6 u da rua do teatro). Sala quadrada com telhado em pirâmide e pórtico de colunas
//     voltado para o teatro. O prédio real era muito maior (cerca de 62 × 68 m), com uma "floresta" de colunas por dentro.
// Os pontos dos três cartões (templo, Odeão e vendedores) ficam em SANTUARIO.pontos; teatro-atividades.js os registra.
import { STRUCT, footprintBase } from './cidade.js';
import { addOBB, addCirc, groundY, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { ODEAO_NOVO } from '../config.js';
import { construirOdeao } from './odeao.js';
import { TEATRO } from './teatro.js';
import { VIDA_TEATRO } from './teatro-vida.js';

const PEDRA = 0xbfb7a3, CALCARIO = 0xd9d0b8, MARMORE = 0xece4d2, TELHA = 0xb5623a, ESCURO = 0x3a2e24;
export const ODEAO = { x: 113, z: 122, lado: 14 };
export const SANTUARIO = { ok: false, pontos: {} };

export function construirSantuario(scene) {
  if (!TEATRO.ok || !STRUCT.dionysus) return SANTUARIO;
  const B = new Batch(), R = new Batch();   // B: degraus, paredes e colunas; R: telhados (os dois entram nos OCLUSORES)
  templo(B, R);
  if (ODEAO_NOVO) { construirOdeao(scene, ODEAO); SANTUARIO.pontos.odeao = { p: [ODEAO.x - 11.9, ODEAO.z], foco: [ODEAO.x, ODEAO.z, 3], r: 2.4 }; } else odeao(B, R);
  const b = B.mesh(); scene.add(b);
  const r = R.mesh(); scene.add(r); OCLUSORES.push(b, r);   // paredes e telhados barram a câmera, como a caixa antiga de cidade.js (correção D-065)
  // ponto do cartão dos vendedores: perto da vendedora de figos (oeste), do lado de fora; a 3,8 u dela (o anel não encosta em pessoa)
  const v = VIDA_TEATRO.vendedores[0];
  if (v) SANTUARIO.pontos.vendedores = { p: [v.x - 2.2, v.z + 3.1], foco: [v.x, v.z, 1.0], r: 2.2 };
  SANTUARIO.ok = true;
  return SANTUARIO;
}

// telhado de duas águas: prisma triangular (largura span, altura h) com a cumeeira ao longo de x
function prisma(span, h, len) {
  const s = new THREE.Shape(); s.moveTo(-span / 2, 0); s.lineTo(span / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g;
}

/* ---------- templo antigo de Dioniso Eleutério, na pegada da Planta C, frente para o leste ---------- */
function templo(B, R) {
  const S = STRUCT.dionysus, { x, z, w, d } = S, b = footprintBase(x, z, w, d), y0 = b.hi + .6, H = 3.6;
  // três degraus (crepidoma) descendo até o chão mais baixo
  for (let i = 0; i < 3; i++) B.box(x, b.lo - .3, z, w + .9 - i * .45, (y0 - b.lo + .3) - (2 - i) * .2, d + .9 - i * .45, 0, PEDRA);
  // cela: fundo (oeste), lados e a parede da porta; o pronau (entrada) fica aberto entre as antas
  const xF = x + w / 2 - .3, xP = x + w / 2 - 3;          // frente dos degraus e parede da porta
  B.box(x - w / 2 + .5, y0, z, .6, H, d - .4, 0, CALCARIO);
  for (const s of [-1, 1]) B.box(x + .1, y0, z + s * (d / 2 - .5), w - .6, H, .6, 0, CALCARIO);
  for (const s of [-1, 1]) B.box(xP, y0, z + s * 1.55, .6, H, 1.7, 0, CALCARIO);   // parede da porta, com o vão no meio
  B.box(xP, y0 + 2.6, z, .6, H - 2.6, 1.4, 0, CALCARIO);                          // verga
  B.box(xP + .05, y0, z, .5, 2.6, 1.4, 0, ESCURO);                                 // a porta: escuro de dentro da cela
  for (const s of [-1, 1]) B.parte(new THREE.CylinderGeometry(.3, .36, H, 12), MARMORE, xF - .5, y0 + H / 2, z + s * 1.25);   // duas colunas
  B.box(x + .1, y0 + H, z, w - .2, .45, d - .2, 0, MARMORE);                       // arquitrave e friso
  R.parte(prisma(d + .3, 1.3, w + .3), TELHA, x + .1, y0 + H + .45, z, { ry: Math.PI / 2 });
  for (const s of [-1, 1]) B.parte(new THREE.ShapeGeometry(triangulo(d - .5, 1.05)), MARMORE, x + .1 + s * (w / 2 + .17), y0 + H + .48, z, { ry: Math.PI / 2 * s });   // frontões
  addOBB(x, z, w / 2 + .3, d / 2 + .3, 0, 'dionysus');
  // cartão: no chão, diante da escada leste, de frente para a porta
  SANTUARIO.pontos.templo = { p: [x + w / 2 + 2.6, z], foco: [x + w / 2 - 2, z, 2.2], r: 2.4 };
}
function triangulo(span, h) { const s = new THREE.Shape(); s.moveTo(-span / 2, 0); s.lineTo(span / 2, 0); s.lineTo(0, h); s.closePath(); return s; }

/* ---------- Odeão de Péricles, reduzido: sala quadrada, telhado em pirâmide, pórtico voltado para o teatro (oeste) ---------- */
function odeao(B, R) {
  const { x, z, lado } = ODEAO, m = lado / 2, b = footprintBase(x, z, lado + 3, lado), y0 = b.hi + .3, H = 4.2;
  B.box(x - 1.2, b.lo - .3, z, lado + 2.6, y0 - b.lo + .3, lado + .6, 0, PEDRA);                          // embasamento, com o piso do pórtico
  for (const s of [-1, 1]) B.box(x, y0, z + s * (m - .3), lado, H, .6, 0, CALCARIO);                     // paredes norte e sul
  B.box(x + m - .3, y0, z, .6, H, lado - 1.2, 0, CALCARIO);                                              // leste
  for (const s of [-1, 1]) B.box(x - m + .3, y0, z + s * 4.1, .6, H, 4.6, 0, CALCARIO);                  // oeste, com a porta grande no meio
  B.box(x - m + .3, y0 + 3, z, .6, H - 3, 3.6, 0, CALCARIO);                                              // verga
  B.box(x - m + .35, y0, z, .5, 3, 3.6, 0, ESCURO);                                                       // vão escuro: o salão de colunas
  for (let i = 0; i < 6; i++) {                                                                           // pórtico de seis colunas
    const cz = z - 5.5 + i * 2.2;
    B.parte(new THREE.CylinderGeometry(.27, .32, H, 12), MARMORE, x - m - 2, y0 + H / 2, cz);
    addCirc(x - m - 2, cz, .34, 'odeao-coluna');
  }
  B.box(x - m - 1, y0 + H, z, 2.6, .4, lado - .4, 0, MARMORE);                                            // viga e teto do pórtico
  B.box(x, y0 + H, z, lado + .2, .4, lado + .2, 0, MARMORE);                                              // cornija
  // telhado em pirâmide (Plutarco, Péricles 13: o povo comparava a forma à tenda do rei persa Xerxes) e o lanternim no topo
  R.parte(new THREE.ConeGeometry(lado * .72, 5.2, 4, 1), TELHA, x, y0 + H + .4 + 2.6, z, { ry: Math.PI / 4 });
  R.parte(new THREE.CylinderGeometry(.6, .7, .7, 8), MARMORE, x, y0 + H + .4 + 5.0, z);
  addOBB(x, z, m, m, 0, 'odeao');
  SANTUARIO.pontos.odeao = { p: [x - m - 4.6, z], foco: [x, z, 3], r: 2.4 };
}
