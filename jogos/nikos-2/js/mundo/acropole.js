// Acrópole (Fase 6.3, D-041): recinto, Propileus, Partenon (exterior), Erecteion em obras, Pandroseion com a oliveira,
// Atena Nice, Atena Promacos, Grande Altar e o interior do Partenon com a Atena Pártenos (do Nikos original).
// Relevo e rampa ocidental: planta.js + Planta C. Aqui só entram as peças e as colisões do alto do platô.
// A arquitetura procedural usa Batch. A Prómacos usa um GLB local com a representação anterior de reserva.
import { D as PLANTA, LOC, Hg } from './planta.js';
import { footprintBase } from './cidade.js';
import { addCirc, addOBB, OCLUSORES } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { carregarGLB, carregarGLBLocal, fundirMalhas } from '../motor/assets.js';
import { luzes } from '../motor/cena.js';
import { criarFigura } from '../personagens/figura.js';
import { P } from '../estado.js';
import { texturas, Faixas } from './acropole-ornatos.js';
import { trocarMontanha, naFace, pecaAntiga } from './acropole-montanha.js';
import { MONTANHA_NOVA, PROPILEU_NOVO, PARTENON_NOVO, ERECTEION_NOVO } from '../config.js';
import { construirErecteion, construirPandroseion } from './erecteion.js';
import { construirPartenonAberto, atualizarPartenonAberto, dentroDoPartenon, GUARDA, ESTATUA_X } from './partenon-aberto.js';
import { trocarPropileu, colisoesPropileu } from './acropole-propileu.js';
import { construirChaoAcropole } from './acropole-chao.js';
import { construirExteriorPartenon } from './partenon-exterior.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
export const ACROPOLE = { oliveira: [0, 0], porta: [0, 0], altar: [0, 0], guarda: [0, 0], interior: null, telhado: null };
const PEDRA = 0xd8cfb8, MARMORE = 0xece4d0, MARMORE2 = 0xe2d9c3, MADEIRA = 0x7a5a30, BRONZE = 0x8a6a2a, ESCURO = 0x2e2824;
const OURO = 0xd9a93c, VERMELHO = 0xa8322a, AZUL = 0x24468f, VERDE = 0x3f6b3a, OCRE = 0xc28a3a;
export const ALTAR = { x: 82, z: 65 };   // Grande Altar de Atena: a leste do Erecteion, com a área ritual a leste (Valavanis et al. 2022, fig. 5)

export function construirAcropole(scene) {
  const B = new Batch(), F = new Faixas(), BT = new Batch(), Y = Hg(LOC.parthenon.x, LOC.parthenon.z);   // altura do platô
  const antigo = new Batch(); recinto(B, Y, antigo);
  const PB = PROPILEU_NOVO ? new Batch() : B, PF = PROPILEU_NOVO ? new Faixas() : F; propileus(PB, PF, BT, Y);   // com o modelo novo, o desenho antigo só entra se o GLB falhar
  if (PROPILEU_NOVO) colisoesPropileu(Y);
  if (PARTENON_NOVO) partenonNovo(scene, F, Y); else partenon(B, F, Y);
  if (ERECTEION_NOVO) construirErecteion(scene, Y); else { erecteion(B, Y); pandroseion(B, Y); }
  atenaNice(B, F, Y); grandeAltar(B, Y);
  const g = tileMesh(B.mesh(), 60); scene.add(g); OCLUSORES.push(...g.children);
  F.meshes().forEach(m => scene.add(m));   // faixas pintadas: uma malha por textura (não são oclusoras)
  ACROPOLE.telhado = { mesh: BT.mesh(), x0: 19, x1: 31, z0: 72, z1: 82 };   // cobertura da passagem dos Propileus: fica translúcida com Nikos embaixo, como os telhados da Ágora
  if (!PROPILEU_NOVO) scene.add(ACROPOLE.telhado.mesh);
  else { const velho = ACROPOLE.telhado.mesh; Object.assign(ACROPOLE.telhado, { x0: 21, x1: 33, z0: 70.4, z1: 83.6 }); trocarPropileu(scene, ACROPOLE.telhado, () => { const m = PB.mesh(); scene.add(m, velho); PF.meshes().forEach(f => scene.add(f)); }); }
  promacos(scene, Y);
  if (ERECTEION_NOVO) {
    ACROPOLE.oliveira = [LOC.sacred_olive.x, LOC.sacred_olive.z];
    construirPandroseion(scene, Y, (x0, z0, x1, z1) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2, .25, Math.atan2(z1 - z0, x1 - x0), 'pandroseion'))
      .catch(e => { console.warn('Oliveira sagrada: fica o desenho antigo.', e); construirOliveira(scene); });
  } else construirOliveira(scene);
  construirChaoAcropole(scene);   // rocha e caminhos de terra do platô (D-112): só aparência
  construirInterior(scene);
  if (PARTENON_NOVO) construirPartenonAberto(scene, Y);
  if (MONTANHA_NOVA) { const m = antigo.mesh(); scene.add(m); OCLUSORES.push(m); pecaAntiga(m, true); trocarMontanha(scene); }
}

/* ---------- peças ---------- */
const colG = {};
function coluna(B, x, y0, z, h, r, hex = MARMORE, topo = .8, aneis = false) {   // fuste: tronco de cone baixo e ábaco; aneis: faixas vermelha e azul sob o capitel (Nikos 1.0)
  const k = h + '|' + r + '|' + topo, geo = colG[k] || (colG[k] = new THREE.CylinderGeometry(r * topo, r, h, 9));
  B.parte(geo, hex, x, y0 + h / 2, z); B.box(x, y0 + h, z, r * 2.5, r * .5, r * 2.5, 0, hex);
  if (aneis) {
    const a = 'aR' + r, b = 'aB' + r;
    B.parte(colG[a] || (colG[a] = new THREE.CylinderGeometry(r * topo * 1.1, r * topo * 1.1, .1, 9)), VERMELHO, x, y0 + h - .42, z);
    B.parte(colG[b] || (colG[b] = new THREE.CylinderGeometry(r * topo * 1.22, r * topo * 1.16, .12, 9)), AZUL, x, y0 + h - .12, z);
  }
}
// acrotério dourado (palmeta): do Nikos 1.0, em formas simples; lado = ±1 (a palmeta fica no plano do frontão, que olha para ±x)
export function acroterio(B, x, y, z, s) {
  B.parte(new THREE.SphereGeometry(.22, 8, 6), OURO, x, y + .28 * s, z, { sx: .35 * s, sy: 1.4 * s, sz: s });
  for (const k of [-1, 1]) B.parte(new THREE.SphereGeometry(.12, 6, 5), OURO, x, y + .16 * s, z + k * .2 * s, { sx: .35 * s, sy: 1.6 * s, sz: s, rx: -k * .6 });
  B.parte(new THREE.CylinderGeometry(.08 * s, .12 * s, .14 * s, 8), OURO, x, y, z);
}
// estátuas coloridas no frontão (Nikos 1.0, pedimentStatues): nove figuras que descem de altura para as pontas; Atena (elmo e lança dourados) ao centro.
// Só este conjunto: o Nikos 1.0 tinha também as estátuas cinzentas de addPediment, por cima destas (duplicadas, descartadas aqui).
export function estatuasFrontao(B, xFace, base, cz, w, hMax) {
  const mantos = [VERMELHO, AZUL, VERDE, OCRE, VERMELHO, AZUL, VERDE, OCRE, AZUL];
  for (let i = 0; i < 9; i++) {
    const u = -1 + 2 * (i + .5) / 9, hAv = hMax * (1 - Math.abs(u)) - .08, z = cz + u * (w / 2 - .9);
    if (hAv < .75) { B.parte(new THREE.CylinderGeometry(.15, .18, .95, 7), mantos[i], xFace, base + .17, z, { rx: Math.PI / 2, rz: 0, ry: 0 }); B.parte(new THREE.SphereGeometry(.12, 7, 5), 0xe9dcc6, xFace, base + .27, z + (u > 0 ? -.5 : .5)); continue; }   // figuras deitadas nos cantos
    const hh = Math.min(hAv, 2.2), k = hh / 1.8;
    B.parte(new THREE.CylinderGeometry(.14 * k, .24 * k, 1.3 * k, 8), mantos[i], xFace, base + .65 * k, z);
    B.parte(new THREE.SphereGeometry(.13 * k, 8, 6), 0xe9dcc6, xFace, base + 1.43 * k, z);
    B.parte(new THREE.SphereGeometry(.135 * k, 8, 5, 0, Math.PI * 2, 0, Math.PI * .55), 0x5a3a22, xFace, base + 1.47 * k, z);
    if (i === 4) {
      B.parte(new THREE.ConeGeometry(.15 * k, .3 * k, 8), OURO, xFace, base + 1.62 * k, z);
      B.parte(new THREE.CylinderGeometry(.025 * k, .025 * k, 2.1 * k, 5), OURO, xFace, base + 1.05 * k, z + .3 * k);
      B.parte(new THREE.CylinderGeometry(.3 * k, .3 * k, .04, 12), OURO, xFace, base + .9 * k, z - .28 * k, { rz: Math.PI / 2 });
    }
  }
}
function prisma(B, cx, y0, cz, vao, comp, h, hex) {   // telhado de duas águas (cumeeira ao longo de x); as pontas são os frontões
  const sh = new THREE.Shape(); sh.moveTo(-vao / 2, 0); sh.lineTo(vao / 2, 0); sh.lineTo(0, h); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: comp, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(cx - comp / 2, y0, cz);
  B.geom(g, hex); g.dispose();
}
function parede(B, x0, z0, x1, z1, y0, h, esp, hex, tag) {   // segmento reto, com colisão
  const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  B.box(mx, y0, mz, L, h, esp, -ang, hex); addOBB(mx, mz, L / 2, esp / 2, ang, tag);
}

/* ---------- muralha do recinto sagrado ---------- */
// Segue a borda do platô (superelipse da Planta C), com um vão no oeste: o pátio diante dos Propileus, onde a rampa chega.
function recinto(B, Y, antigo) {   // antigo: trechos que a montanha nova substitui na tela (a colisão é a mesma)
  const h = PLANTA.terrain_hills.find(o => o.id === 'acropole'), N = 84, P = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = .81 / Math.pow(Math.abs(c) ** 3 + Math.abs(s) ** 3, 1 / 3); P.push([h.x + h.rx * c * k, h.z + h.rz * s * k]); }
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[(i + 1) % N], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (mx < 22.5 && mz > 68.5 && mz < 87.5) continue;   // pátio dos Propileus
    const base = Math.min(Hg(a[0], a[1]), Hg(b[0], b[1]), Hg(mx, mz)) - 1.5;
    parede(MONTANHA_NOVA && (naFace(mx, mz) || mz > 87) ? antigo : B, a[0], a[1], b[0], b[1], base, Y + 1.9 - base, 1.1, 0xcfc2a0, 'recinto');
  }
  parede(B, 17.9, 68.4, 20.5, 68.4, Y - .5, 2.4, 1, 0xcfc2a0, 'recinto');   // liga o recinto à ala norte dos Propileus
}

/* ---------- Propileus: fachada dórica a oeste, passagem central com colunas jônicas, alas laterais ---------- */
function propileus(B, F, BT, Y) {
  const L = LOC.propylaea, x0 = L.x - 4.5, zc = L.z, H = 7.4, PASSA = 4, T = texturas();   // passagem livre: zc ± 4
  B.box(L.x, Y - .35, zc, 10, .7, 18.8, 0, 0xc9bfa5);   // soleira
  for (const s of [-1, 1]) {
    const za = zc + s * PASSA, zb = zc + s * 9;   // ala: da passagem até a borda do lote
    B.box(L.x + 1, Y, (za + zb) / 2, 7.1, H, Math.abs(zb - za), 0, PEDRA);
    for (let k = 0; k < 3; k++) coluna(B, x0 + 1, Y, zc + s * (PASSA + .9 + k * 1.6), 6.2, .5, MARMORE, .8, true);
    if (!PROPILEU_NOVO) addOBB(L.x, (za + zb) / 2, 4.5, Math.abs(zb - za) / 2, 0, s < 0 ? 'propylaea_n' : 'propylaea_s');
  }
  B.box(x0 + .9, Y + 6.7, zc, 1.8, 1.1, 18, 0, MARMORE);      // arquitrave e friso sobre as seis colunas
  F.add(T.DORIC, x0 - .02, Y + 7.3, zc, 18, .6, -Math.PI / 2, 0, 18 / 6.4);      // tríglifos e métopas na fachada oeste
  F.add(T.MEANDER, x0 - .02, Y + 7.72, zc, 18, .16, -Math.PI / 2, 0, 18 / 2.56);  // meandro sob o frontão
  prisma(B, x0 + .9, Y + 7.8, zc, 18, 1.8, 2.3, MARMORE2);    // frontão
  prisma(B, x0 - .02, Y + 7.8, zc, 17.2, .06, 2.15, AZUL);    // tímpano azul
  acroterio(B, x0 + .9, Y + 10.1, zc, 1.2); for (const s of [-1, 1]) acroterio(B, x0 + .9, Y + 7.9, zc + s * 9.1, .8);
  // cobertura da passagem: laje de mármore com forro azul; malha à parte (translúcida com Nikos embaixo), sem colisão e fora dos oclusores
  BT.box(L.x, Y + 6.9, zc, 9, .5, PASSA * 2, 0, 0xcfc6ad); BT.box(L.x, Y + 6.85, zc, 8.8, .06, PASSA * 2 - .2, 0, AZUL);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = L.x - 1.5 + k * 1.5, z = zc + s * 2.7; coluna(B, x, Y, z, 5.4, .38, MARMORE2, .85); if (!PROPILEU_NOVO) addCirc(x, z, .45, 'propylaea_col'); }   // colunas jônicas da passagem
}

/* ---------- Partenon: 8 × 17 colunas dóricas, cela com a porta a leste (o interior é construído abaixo) ---------- */
function partenon(B, F, Y) {
  const L = LOC.parthenon, cx = L.x, cz = L.z, T = Y + 1.4, O = texturas();   // piso do templo = piso do interior (Y + 1,4)
  [[44, 19], [43.2, 18.2], [42.4, 17.4]].forEach(([w, d], i) => B.box(cx, Y + i * .467, cz, w, .467, d, 0, 0xe6dcc4));   // três degraus
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) coluna(B, cx - 19.6 + i * 2.45, T, cz + s * 7.2, 8.4, .62, MARMORE, .8, true);
  for (let j = 1; j < 7; j++) for (const s of [-1, 1]) coluna(B, cx + s * 19.6, T, cz - 7.2 + j * 14.4 / 7, 8.4, .62, MARMORE, .8, true);
  const cel = { x: cx + 4.1, l: 22.4, w: 10.6, h: 8.4 };
  B.box(cel.x, T, cz, cel.l, cel.h, cel.w, 0, MARMORE);
  F.quatro(O.PROCESSION, cel.x, cz, cel.l, cel.w, T + 7.7, .75, 8, .03);   // friso das Panateneias no alto da cela (Nikos 1.0)
  for (let j = 0; j < 6; j++) coluna(B, cel.x + cel.l / 2 + 2.2, T, cz - 5 + j * 2, 7.6, .5, MARMORE2);   // pórtico de entrada, a leste
  const pf = cel.x + cel.l / 2;   // face leste da cela: a porta
  B.box(pf + .06, T, cz, .3, 5.9, 3.8, 0, ESCURO); B.box(pf + .2, T + 5.9, cz, .5, .5, 4.6, 0, 0xc9a24a);   // vão escuro e verga dourada
  B.box(pf + .2, T, cz - 2.1, .5, 5.9, .4, 0, 0xc9a24a); B.box(pf + .2, T, cz + 2.1, .5, 5.9, .4, 0, 0xc9a24a);
  for (const s of [-1, 1]) {   // folhas de madeira abertas para fora, com fecho de bronze e cravos dourados
    const a = s * 50 * Math.PI / 180, hx = pf + .25, hz = cz + s * 1.9, mx = hx + Math.cos(a) * .85, mz = hz + Math.sin(a) * .85;
    B.box(mx, T, mz, 1.7, 5.7, .16, -a, 0x6b4a2a); B.box(mx, T + 2.7, mz, 1.72, .14, .2, -a, OURO);
    for (let k = 0; k < 3; k++) B.box(hx + Math.cos(a) * (.35 + k * .5), T + 1.4 + k * .9, hz + Math.sin(a) * (.35 + k * .5) - Math.sin(a) * .1, .12, .12, .22, -a, OURO);
  }
  B.box(cx, T + 8.4, cz, 43, 1.4, 17.2, 0, MARMORE);          // arquitrave e friso
  F.quatro(O.DORIC, cx, cz, 43, 17.2, T + 9.25, .8, 9.8, .02);          // tríglifos azuis e métopas vermelhas com combates (um tríglifo por 2,45 u)
  B.box(cx, T + 9.8, cz, 43.8, .4, 17.8, 0, 0xd9cfb6);        // cornija
  F.quatro(O.MEANDER, cx, cz, 43.8, 17.8, T + 10.0, .16, 2.56, .02);    // meandro dourado sobre vermelho
  prisma(B, cx, T + 10.2, cz, 17.8, 43.6, 2.7, MARMORE2);     // telhado e frontões
  for (const s of [-1, 1]) {   // tímpano azul, geison, estátuas coloridas e acrotérios dourados nos dois frontões
    prisma(B, cx + s * 21.83, T + 10.2, cz, 17.4, .06, 2.6, AZUL);
    B.box(cx + s * 22.1, T + 10.1, cz, .6, .14, 17.8, 0, 0xd9cfb6);
    estatuasFrontao(B, cx + s * 22.0, T + 10.24, cz, 17.8, 2.45);
    acroterio(B, cx + s * 21.8, T + 12.95, cz, 1.4); for (const k of [-1, 1]) acroterio(B, cx + s * 21.8, T + 10.3, cz + k * 9.05, .9);
  }
  B.box(cx + 24.5, Y + .02, cz, 5, .06, 7, 0, 0xcdb98a);       // lajes diante da escada leste: o caminho até a porta
  addOBB(cx, cz, 22, 9.5, 0, 'parthenon');
  ACROPOLE.porta = [cx + 25, cz];
}

// Partenon aberto: o lado de fora está em partenon-exterior.js; aqui ficam o caminho e o ponto da porta.
function partenonNovo(scene, F, Y) {
  const L = LOC.parthenon, T = Y + 1.4;
  construirExteriorPartenon(scene, F, texturas(), Y, () => {   // sem o arquivo das esculturas, os frontões levam as figuras antigas
    const R = new Batch(); for (const s of [-1, 1]) estatuasFrontao(R, L.x + s * 20.4, T + 10.25, L.z, 17.2, 2.45); scene.add(R.mesh());
  });
  // diante da escada leste o chão é terra batida, desenhada em acropole-chao.js (D-112)
  ACROPOLE.porta = [L.x + 25, L.z];
}

/* ---------- Erecteion em obras (415 a.C.) ---------- */
// Hipótese: as obras recomeçaram por volta de 421 a.C. e pararam em 413. Em 415 há fundação, trechos de parede erguidos
// (mais altos a norte e a oeste), blocos empilhados, andaimes e um guindaste de madeira; sem telhado nem colunas.
function erecteion(B, Y) {
  const L = LOC.erechtheion, w = 18, d = 10, x0 = L.x - w / 2, z0 = L.z - d / 2;
  B.box(L.x, Y - .2, L.z, w + .8, .9, d + .8, 0, 0xcfc6ad);
  B.box(L.x, Y + .7, L.z, w, .3, d, 0, 0xbfb7a3);
  [[x0, z0, w, .8, 3.4], [x0, z0, .8, d, 3.4], [x0, z0 + d - .8, 9, .8, 2.2], [x0 + w - .8, z0, .8, 5, 1.4]].forEach(([x, z, ww, dd, hh]) => B.box(x + ww / 2, Y + 1, z + dd / 2, ww, hh, dd, 0, MARMORE));
  for (let i = 0; i < 6; i++) B.box(x0 + 3 + i * 2.4, Y + 1, z0 + d + 1.4 + (i % 2) * .5, 1.6, .5 + (i % 3) * .3, .9, 0, 0xe0d8c4);   // blocos de pedra no chão
  for (const px of [x0 + .5, x0 + 6, x0 + 11.5, x0 + w + .2]) B.box(px, Y + 1, z0 - .9, .3, 6, .3, 0, MADEIRA);   // andaime, lado norte
  B.box(L.x, Y + 4.8, z0 - .9, w + .6, .3, .3, 0, MADEIRA);
  B.box(x0 - .8, Y + 1, L.z, .35, 8.2, .35, 0, MADEIRA); B.box(x0 + 1.6, Y + 8.3, L.z, 4.8, .3, .3, 0, MADEIRA);   // guindaste
  addOBB(L.x, L.z, w / 2 + .4, d / 2 + .4, 0, 'erechtheion');
}

/* ---------- Pandroseion: recinto murado a oeste do Erecteion; a oliveira fica dentro, com um portão ao sul ---------- */
function pandroseion(B, Y) {
  const L = LOC.sacred_olive, r = 3.2, x0 = L.x - r, x1 = L.x + r, z0 = L.z - r, z1 = L.z + r, h = 1.3, e = .5, c = 0xd2c6a6;
  parede(B, x0, z0, x1, z0, Y, h, e, c, 'pandroseion'); parede(B, x0, z0, x0, z1, Y, h, e, c, 'pandroseion'); parede(B, x1, z0, x1, z1, Y, h, e, c, 'pandroseion');
  parede(B, x0, z1, L.x - 1.2, z1, Y, h, e, c, 'pandroseion'); parede(B, L.x + 1.2, z1, x1, z1, Y, h, e, c, 'pandroseion');   // portão de 2,4 u ao sul
  B.box(L.x - 1.3, Y, z1, .4, 2, .6, 0, MARMORE); B.box(L.x + 1.3, Y, z1, .4, 2, .6, 0, MARMORE);
}

/* ---------- Templo de Atena Nice, no bastião sudoeste ---------- */
function atenaNice(B, F, Y) {
  const L = LOC.nike, T = Y + 1.8, O = texturas(), cxT = L.x - .2;
  B.box(L.x, Y - 1.2, L.z + .2, 13, 3, 9.6, 0, 0xc9bfa5);    // bastião, ligado à ala sul dos Propileus e ao recinto
  addOBB(L.x, L.z + .2, 6.5, 4.8, 0, 'bastiao');
  B.box(L.x, T, L.z, 6.6, .3, 4.6, 0, 0xe2d9c3);
  // cela aberta para leste (a fachada), com a estátua de culto de madeira: Atena Nice sem asas, com o elmo numa mão e a romã na outra
  B.box(L.x - 1.65, T + .3, L.z, .3, 3, 2.8, 0, MARMORE);                                  // parede do fundo
  for (const s of [-1, 1]) B.box(cxT, T + .3, L.z + s * 1.25, 3.2, 3, .3, 0, MARMORE);      // paredes laterais
  B.box(cxT, T + .3, L.z, 3, .1, 2.2, 0, 0xcfc6ad);                                          // piso da cela
  B.box(L.x - .9, T + .4, L.z, .8, .5, .8, 0, 0xc2b79d);                                      // pedestal
  B.parte(new THREE.CylinderGeometry(.2, .3, 1.5, 8), 0x9a7a4a, L.x - .9, T + 1.4, L.z);     // corpo, de madeira (xoanon)
  B.parte(new THREE.SphereGeometry(.17, 8, 6), 0xb08a5a, L.x - .9, T + 2.3, L.z);            // cabeça
  B.parte(new THREE.SphereGeometry(.19, 8, 5, 0, Math.PI * 2, 0, Math.PI * .55), OURO, L.x - .9, T + 2.35, L.z);   // elmo
  B.parte(new THREE.SphereGeometry(.09, 6, 5), OURO, L.x - .6, T + 1.9, L.z - .3);           // elmo na mão estendida
  B.parte(new THREE.SphereGeometry(.07, 6, 5), VERMELHO, L.x - .6, T + 1.9, L.z + .3);       // romã
  for (const fx of [L.x + 2.4, L.x - 2.8]) for (let k = 0; k < 4; k++) {   // quatro colunas jônicas à frente (leste) e quatro atrás, com volutas azuis nos dois lados
    const z = L.z - 1.5 + k; coluna(B, fx, T + .3, z, 3, .24, MARMORE, .85);
    for (const v of [-1, 1]) B.parte(new THREE.CylinderGeometry(.11, .11, .14, 8), AZUL, fx, T + 3.2, z + v * .2, { rz: Math.PI / 2 });
  }
  B.box(cxT, T + 3.3, L.z, 6.2, .6, 3.6, 0, MARMORE);                                        // entablamento
  F.add(O.NICE, cxT + 3.12, T + 3.6, L.z, 3.6, .5, Math.PI / 2, 0, .5);                       // leste: assembleia dos deuses
  F.add(O.NICE, cxT - 3.12, T + 3.6, L.z, 3.6, .5, -Math.PI / 2, .5, 1);                      // oeste: combate
  F.add(O.NICE, cxT, T + 3.6, L.z + 1.82, 6.2, .5, 0, .5, 1); F.add(O.NICE, cxT, T + 3.6, L.z - 1.82, 6.2, .5, Math.PI, .5, 1);   // lados: combate
  B.box(cxT, T + 3.9, L.z, 6.4, .12, 3.8, 0, 0xd9cfb6); F.quatro(O.MEANDER, cxT, L.z, 6.4, 3.8, T + 3.96, .12, 2.56, .02);
  prisma(B, cxT, T + 4.02, L.z, 3.6, 6.2, 1.1, MARMORE2);
  for (const s of [-1, 1]) { prisma(B, cxT + s * 3.1, T + 4.02, L.z, 3.4, .06, 1.0, AZUL); acroterio(B, cxT + s * 3.1, T + 5.1, L.z, .8); for (const k of [-1, 1]) acroterio(B, cxT + s * 3.1, T + 4.1, L.z + k * 1.8, .5); }   // tímpano azul e acrotérios
}

/* ---------- Atena Prómacos ---------- */
function promacos(scene, Y) {
  const { x, z } = LOC.promachos;
  const reserva = promacosProcedural(scene, Y);
  const base = PLANTA.footprints.find(f => f.id === 'promachos');
  addOBB(x, z, base.width / 2, base.depth / 2, 0, 'promachos');
  carregarGLBLocal('modelos/estatuas/athena_promachos_nikos2.glb').then(({ scene: modelo }) => {
    const grupo = modelo.clone(true);
    const pedestal = grupo.getObjectByName('Pedestal_Promachos');
    const estatua = grupo.getObjectByName('Atena_Promachos');
    if (!pedestal?.isMesh || !estatua?.isMesh) throw new Error('Estátua ou pedestal ausente');
    estatua.material = estatua.material.clone();
    estatua.material.envMap = reflexoPromacos();
    // O renderizador r128 do jogo usa saída linear. Preserva o desenho do atlas no bronze.
    estatua.material.map = estatua.material.map.clone();
    estatua.material.map.encoding = THREE.LinearEncoding;
    estatua.material.map.needsUpdate = true;
    estatua.material.color.setRGB(1.08, 1.05, .98);
    estatua.material.metalness = .38;
    estatua.material.roughness = .54;
    estatua.material.envMapIntensity = .95;
    pedestal.material = pedestal.material.clone();
    pedestal.material.vertexColors = false;
    pedestal.material.color.setHex(0xd6c9ae);
    pedestal.material.metalness = 0;
    pedestal.material.roughness = .88;
    grupo.name = 'Atena Prómacos';
    grupo.position.set(x, Y, z);  // o GLB já tem a frente a oeste e o pedestal a partir do chão
    scene.add(grupo);
    grupo.updateMatrixWorld(true);
    OCLUSORES.push(pedestal);
    reserva.visible = false;
  }).catch(erro => console.warn('Atena Prómacos: representação de reserva em uso.', erro.message));
}

// Preenchimento difuso do céu e do chão no bronze. Afeta apenas a Prómacos.
function reflexoPromacos() {
  const largura = 128, altura = 64, pixels = new Uint8Array(largura * altura * 4);
  for (let linha = 0; linha < altura; linha++) {
    const ceu = THREE.MathUtils.smoothstep(linha / (altura - 1), .35, .72);
    const tons = [63 + 24 * ceu, 48 + 55 * ceu, 32 + 90 * ceu, 255];
    for (let coluna = 0; coluna < largura; coluna++) pixels.set(tons, 4 * (linha * largura + coluna));
  }
  const mapa = new THREE.DataTexture(pixels, largura, altura);
  mapa.mapping = THREE.EquirectangularReflectionMapping;
  mapa.needsUpdate = true;
  return mapa;
}

function promacosProcedural(scene, Y) {
  const L = LOC.promachos, g = new THREE.Group(), bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, metalness: .3, roughness: .45, emissive: 0x140c04 });
  g.name = 'Atena Prómacos (reserva)';
  g.position.set(L.x, Y, L.z); g.rotation.y = -Math.PI / 2; scene.add(g);   // olha para oeste: de frente para quem chega pelos Propileus
  const base = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0xc2b79d, roughness: .9 })); base.position.y = 1.1; g.add(base);
  const f = criarFigura({ dress: true, veil: null, cap: 0xffffff, skin: 0xffffff, proprio: true });
  f.g.traverse(m => { if (m.isMesh) m.material = bronze; });
  f.g.scale.setScalar(3.6); f.g.position.y = 2.2; g.add(f.g);
  f.arms[1].rotation.x = -.5; f.arms[0].rotation.x = -.4;
  const peca = (geo, y, x, z, rot) => { const m = new THREE.Mesh(geo, bronze); m.position.set(x, y, z); if (rot) m.rotation.z = rot; f.g.add(m); return m; };
  peca(new THREE.CylinderGeometry(.025, .025, 2.6, 6), 1.5, .5, .18);                       // lança (em unidades da figura; escala 3,6)
  peca(new THREE.ConeGeometry(.06, .25, 6), 2.9, .5, .18);                                   // ponta
  peca(new THREE.CylinderGeometry(.42, .42, .05, 18), 1.05, -.52, .08, Math.PI / 2);         // escudo redondo
  peca(new THREE.SphereGeometry(.15, 10, 6, 0, Math.PI * 2, 0, Math.PI * .6), 1.6, 0, 0);    // elmo
  peca(new THREE.BoxGeometry(.05, .16, .3), 1.77, 0, 0);                                     // penacho do elmo
  fundirMalhas(g);
  return g;
}

/* ---------- Grande Altar de Atena e a área ritual (reservada, sem obstáculos) ---------- */
function grandeAltar(B, Y) {
  const { x, z } = ALTAR; ACROPOLE.altar = [x, z];
  B.box(x + 8, Y + .02, z + 1, 14, .06, 14, 0, 0xdcd1b4);        // lajes da área ritual, x de 83 a 97, z de 58 a 72 (≈ 200 u², sem colisão)
  B.box(x, Y, z, 7, .4, 4.6, 0, 0xcfc6ad); B.box(x, Y + .4, z, 5.6, 1.4, 3.2, 0, 0xd8cfb8); B.box(x, Y + 1.8, z, 5.2, .3, 2.8, 0, 0x3a302a);
  for (const sx of [-2.6, 2.6]) for (const sz of [-1.4, 1.4]) B.box(x + sx, Y + 1.8, z + sz, .5, .5, .5, 0, 0xd8cfb8);
  addOBB(x, z, 3.5, 2.3, 0, 'grande_altar');
}

/* ---------- a oliveira sagrada, dentro do Pandroseion (só se observa: não se colhe nela) ---------- */
function construirOliveira(scene) {
  const L = LOC.sacred_olive, y = footprintBase(L.x, L.z, 6, 6).hi, B = new Batch();
  ACROPOLE.oliveira = [L.x, L.z];
  const tronco = new THREE.CylinderGeometry(.14, .24, 2.2, 7);
  for (let i = 0; i < 3; i++) B.parte(tronco, 0x6b5a46, L.x + (i - 1) * .18, y + 1.1, L.z + (i % 2) * .15, { rz: (i - 1) * .22 });
  for (const [x, yy, z, r, c] of [[0, 2.6, 0, 1.3, 0x7d8a5a], [.9, 2.3, .3, .9, 0x9aa274], [-.8, 2.4, -.2, 1, 0x9aa274], [.2, 3.1, -.5, .8, 0x7d8a5a]])
    B.parte(new THREE.DodecahedronGeometry(r, 0), c, L.x + x, y + yy, L.z + z, { sy: .7 });
  scene.add(B.mesh());
  addCirc(L.x, L.z, 1.3, 'sacred_olive');
}

/* ---------- dentro do Partenon ---------- */
const D = 20.4, W = 9.8, FL = 1.2, CH = 8.06, TOP = FL + CH;
const CX = 4;   // a cela fica a leste do centro do Partenon (porta a leste)

function construirInterior(scene) {
  const L = LOC.parthenon, b = footprintBase(L.x, L.z, 44, 19);
  const g = new THREE.Group(); g.visible = false;
  g.position.set(L.x + CX, b.hi + 1.4 - FL + .01, L.z); scene.add(g);
  ACROPOLE.porta = [L.x + 22 + 3, L.z];   // diante da fachada leste, fora do pódio
  ACROPOLE.guarda = [L.x + GUARDA.x, L.z + GUARDA.z];
  const wallM = new THREE.MeshStandardMaterial({ color: 0x5e5240, roughness: .9, side: THREE.DoubleSide });
  const floorM = new THREE.MeshStandardMaterial({ color: 0x6e6452, roughness: .45, metalness: .1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b04a, metalness: .85, roughness: .28 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf1e2c4, roughness: .38 });
  const darkGold = new THREE.MeshStandardMaterial({ color: 0xb5862e, metalness: .8, roughness: .35 });
  const add = (m, x, y, z, par = g) => { m.position.set(x, y, z); par.add(m); return m; };
  const lamps = [], lampM = new THREE.MeshBasicMaterial({ color: 0xffb040 });
  if (!PARTENON_NOVO) {
  add(new THREE.Mesh(new THREE.PlaneGeometry(D, W).rotateX(-Math.PI / 2), floorM), 0, FL + .01, 0);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.PlaneGeometry(D, CH), wallM), 0, FL + CH / 2, s * W / 2);
    add(new THREE.Mesh(new THREE.PlaneGeometry(W, CH).rotateY(Math.PI / 2), wallM), s * D / 2, FL + CH / 2, 0);
  }
  // teto de caixotões, azul com estrelas douradas
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#1d3a7a'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#c9a24a'; c.lineWidth = 3;
  for (let x = 0; x < 256; x += 32) for (let y = 0; y < 128; y += 32) { c.strokeRect(x + 2, y + 2, 28, 28); c.fillStyle = '#e3c060'; c.beginPath(); c.arc(x + 16, y + 16, 3, 0, 7); c.fill(); }
  const ceil = new THREE.CanvasTexture(cv); ceil.wrapS = ceil.wrapT = THREE.RepeatWrapping; ceil.repeat.set(6, 3);
  add(new THREE.Mesh(new THREE.PlaneGeometry(D, W).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: ceil, roughness: .8, color: 0x6a6a6a })), 0, TOP - .02, 0);
  // colunata interna de dois andares, em U em volta da estátua
  const colGeo = new THREE.CylinderGeometry(.24, .28, 3.8, 12), colGeo2 = new THREE.CylinderGeometry(.18, .22, 3.4, 12), capGeo = new THREE.BoxGeometry(.7, .16, .7);
  const colM = new THREE.MeshStandardMaterial({ color: 0x8f8670, roughness: .6 });
  const cols = []; for (let i = 0; i < 8; i++) { const x = -8.6 + i * 2.2; for (const s of [-1, 1]) cols.push([x, s * 3.4]); } for (const z of [-2.2, 0, 2.2]) cols.push([-8.6, z]);
  for (const [x, z] of cols) { add(new THREE.Mesh(colGeo, colM), x, FL + 1.9, z); add(new THREE.Mesh(capGeo, colM), x, FL + 3.88, z); add(new THREE.Mesh(colGeo2, colM), x, FL + 5.66, z); }
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(17.6, .3, .6), colM), -.9, FL + 3.95, s * 3.4);
  // espelho d'água raso diante da estátua
  add(new THREE.Mesh(new THREE.BoxGeometry(5.2, .06, 4.2), new THREE.MeshStandardMaterial({ color: 0x1c2f3a, metalness: .6, roughness: .08 })), -2.2, FL + .02, 0);
  const borda = new THREE.MeshStandardMaterial({ color: 0x2a2420 });
  for (const z of [2.2, -2.2]) add(new THREE.Mesh(new THREE.BoxGeometry(5.6, .14, .2), borda), -2.2, FL + .07, z);
  }
  // ----- a estátua (versão simples; troca pela escaneada quando o GLB carrega) -----
  const st = new THREE.Group(); st.position.set(PARTENON_NOVO ? ESTATUA_X - CX : -6.4, FL, 0); st.rotation.y = Math.PI / 2; g.add(st);   // olha para a porta (leste)
  const S = (geo, mat, x, y, z, par = st) => add(new THREE.Mesh(geo, mat), x, y, z, par);
  S(new THREE.BoxGeometry(3.4, 1.1, 2.4), new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: .5 }), 0, .55, 0);
  S(new THREE.BoxGeometry(3.42, .32, 2.42), gold, 0, .86, 0);
  const B = 1.1;
  const prof = [[1.05, 0], [1.0, .6], [.85, 1.8], [.72, 2.9], [.62, 3.5], [.66, 3.95], [.58, 4.25], [.32, 4.45]].map(([r, y]) => new THREE.Vector2(r, y));
  S(new THREE.LatheGeometry(prof, 36), gold, 0, B, 0).scale.z = .78;
  const fold = new THREE.CylinderGeometry(.05, .07, 2.8, 6); for (let i = 0; i < 14; i++) { const a = -1.1 + i * .17; S(fold, darkGold, Math.sin(a) * .95, B + 1.4, Math.cos(a) * .74); }
  S(new THREE.SphereGeometry(.62, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .5, .82), darkGold, 0, B + 3.9, 0);
  S(new THREE.CircleGeometry(.16, 16), ivory, 0, B + 3.95, .53);
  S(new THREE.CylinderGeometry(.17, .2, .35, 12), ivory, 0, B + 4.55, 0);
  S(new THREE.SphereGeometry(.34, 20, 16).scale(.9, 1.12, .95), ivory, 0, B + 4.95, .02);
  S(new THREE.SphereGeometry(.38, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), gold, 0, B + 5.05, -.02);
  S(new THREE.BoxGeometry(.05, .28, .7), gold, 0, B + 5.25, 0).rotation.x = .1;
  const ra = S(new THREE.CylinderGeometry(.13, .15, 1.5, 10), ivory, .72, B + 3.55, .55); ra.rotation.x = Math.PI / 2.4; ra.rotation.z = -.25;
  S(new THREE.CylinderGeometry(.12, .14, 3.0, 10), new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: .5 }), .9, B + 1.65, 1.25);   // coluna sob a mão
  const nike = new THREE.Group(); nike.position.set(.86, B + 3.45, 1.25); st.add(nike);   // a Nice, a Vitória alada
  S(new THREE.ConeGeometry(.13, .5, 10), gold, 0, .25, 0, nike); S(new THREE.SphereGeometry(.07, 8, 6), ivory, 0, .56, 0, nike);
  for (const s of [-1, 1]) { const w = S(new THREE.PlaneGeometry(.38, .22), new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: .8, roughness: .3, side: THREE.DoubleSide }), s * .18, .4, -.06, nike); w.rotation.z = s * .5; w.rotation.y = s * .4; }
  S(new THREE.CylinderGeometry(.13, .15, 1.4, 10), ivory, -.78, B + 3.4, .1).rotation.z = .35;
  const escudo = S(new THREE.CylinderGeometry(1.35, 1.35, .12, 32), gold, -1.55, B + 1.45, .1); escudo.rotation.z = Math.PI / 2; escudo.rotation.y = .25;
  S(new THREE.TorusGeometry(1.2, .06, 6, 32), darkGold, -1.62, B + 1.45, .1).rotation.y = Math.PI / 2 + .25;
  S(new THREE.TorusKnotGeometry(.32, .08, 64, 8, 2, 3), new THREE.MeshStandardMaterial({ color: 0x4f6b3a, roughness: .5, metalness: .2 }), -.95, B + .55, .25).scale.y = .6;
  S(new THREE.CylinderGeometry(.04, .04, 6.4, 8), gold, -1.1, B + 3.2, -.35).rotation.z = .1;
  // lamparinas e duas luzes quentes, ligadas só com Nikos lá dentro
  const pe = lam(0x7a5a3a);
  if (!PARTENON_NOVO) for (const [x, z] of [[-3.8, 1.6], [-3.8, -1.6], [1, 2.6], [1, -2.6], [5, 2.6], [5, -2.6]]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .08, .9, 8), pe), x, FL + .45, z);
    lamps.push(add(new THREE.Mesh(new THREE.ConeGeometry(.06, .18, 6), lampM), x, FL + 1.0, z));
  }
  const L1 = new THREE.PointLight(PARTENON_NOVO ? 0xffd2a0 : 0xffa860, 0, 30, 1.3); L1.position.set(PARTENON_NOVO ? -.5 : -2, FL + 2.6, 0); g.add(L1);
  const L2 = new THREE.PointLight(PARTENON_NOVO ? 0xffe6c8 : 0xffc890, 0, 22, 1.8); L2.position.set(PARTENON_NOVO ? 6 : 3, FL + 4, 0); g.add(L2);
  // o guarda do templo
  const guarda = criarFigura({ tunic: 0x7a2f2f, himation: 0xcfc0a0, beard: true, hair: 0x6a6a64 });
  if (PARTENON_NOVO) { guarda.g.position.set(GUARDA.x - CX, FL, GUARDA.z); guarda.g.rotation.y = Math.PI / 5; }
  else { guarda.g.position.set(6.6, FL, -3); guarda.g.rotation.y = -Math.PI / 2 - .4; }
  g.add(guarda.g);
  ACROPOLE.interior = { g, st, L1, L2, lamps, guarda, glb: false, promessa: null, antes: null };
}

// ponto do interior (coordenadas locais do original) → mundo
export function pontoInterior(lx, ly, lz) { const I = ACROPOLE.interior; I.g.updateMatrixWorld(true); return I.g.localToWorld(new THREE.Vector3(lx, ly, lz)); }

// posição de câmera e alvo da missão, ajustados ao interior novo (a câmera não entra nas colunas)
export function quadroInterior(a, b) {
  if (!PARTENON_NOVO) return [pontoInterior(a[0], a[1], a[2]), pontoInterior(b[0], b[1], b[2])];
  const dx = ESTATUA_X - CX + 6.4;
  return [pontoInterior(Math.min(a[0] + (a[0] < 0 ? dx : 0), 8.6), a[1], Math.max(-1.4, Math.min(1.4, a[2]))), pontoInterior(b[0] + dx, b[1], b[2])];
}

// troca a estátua simples pela escaneada (Atena Varvakeion, Scan-the-World, CC BY-NC-SA 4.0). Só carrega quando a missão chega lá.
const parteDaAtena = (x, y, z) => {
  if (y < 14.6) return 2;                                   // base de pedra
  if (x < 10.5 && y < 75) return 3;                         // coluna sob a mão direita
  if (y > 96.5 && y < 110 && x > 20.5 && x < 31.5 && z > -21.5) return 1;   // rosto
  if (y > 91 && y < 97.5 && x > 21.5 && x < 30.5 && z > -26) return 1;      // pescoço
  if (y > 76 && y < 91.5 && x > 11.5 && x < 19.5) return 1;                 // braço direito (segura a Nice)
  if (y > 67 && y < 91 && x > 33.5 && x < 43.5 && z > -30) return 1;        // braço esquerdo (sobre o escudo)
  return 0;
};
// Devolve uma Promise que resolve quando a estátua escaneada termina de carregar ou quando falha (nesse caso a simples fica).
// Chamadas repetidas devolvem a mesma promessa; depois de uma falha, a próxima chamada tenta de novo. `carregar` existe só para os testes.
export function prepararEstatua(carregar = carregarGLB) {
  const I = ACROPOLE.interior; if (I.promessa) return I.promessa; I.glb = true;
  const minha = I.promessa = carregar('estatuas/athena-varvakeion.glb').then(gl => {
    const src = gl.scene.getObjectByProperty('isMesh', true); if (!src) return;
    const gg = src.geometry.index ? src.geometry.toNonIndexed() : src.geometry, p = gg.attributes.position.array, parts = [[], [], [], []];
    for (let i = 0; i < p.length; i += 9) { const a = parts[parteDaAtena((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3)]; for (let k = 0; k < 9; k++) a.push(p[i + k]); }
    const mats = [new THREE.MeshStandardMaterial({ color: 0xe2b04a, metalness: .85, roughness: .28 }), new THREE.MeshStandardMaterial({ color: 0xd6bf98, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0x2c2c32, roughness: .5 }), new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: .5 })];
    const sc = 7.6 / 125, real = new THREE.Group(); real.scale.setScalar(sc); real.position.set(-26.36 * sc, 0, 24.9 * sc);
    parts.forEach((a, i) => { if (!a.length) return; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); bg.computeVertexNormals(); real.add(new THREE.Mesh(bg, mats[i])); });
    if (PARTENON_NOVO) { const ouro = mats[0]; ouro.envMap = reflexoPromacos(); ouro.envMapIntensity = 1.5; ouro.metalness = .7; ouro.roughness = .34; }
    I.st.children.forEach(c => { c.visible = false; }); I.st.add(real);
  }).catch(e => { I.glb = false; I.promessa = null; console.warn('Atena escaneada não carregou; fica a versão simples.', e && e.message); });
  return minha;
}

// liga/desliga o interior: a luz do dia baixa e as lamparinas acendem
export function mostrarInterior(on) {
  if (PARTENON_NOVO) return;   // no Partenon aberto, luz e visibilidade seguem a posição de Nikos
  const I = ACROPOLE.interior; I.g.visible = on;
  if (on) { I.antes = [luzes.hemi.intensity, luzes.sol.intensity]; luzes.hemi.intensity = .32; luzes.sol.intensity = .08; }
  else if (I.antes) { [luzes.hemi.intensity, luzes.sol.intensity] = I.antes; I.antes = null; I.L1.intensity = I.L2.intensity = 0; }
}
export function interiorVisivel() { return PARTENON_NOVO ? dentroDoPartenon() : !!(ACROPOLE.interior && ACROPOLE.interior.g.visible); }

export function atualizarAcropole(dt, t) {
  const R = ACROPOLE.telhado;   // cobertura da passagem dos Propileus: translúcida com Nikos embaixo (mesma técnica dos telhados da Ágora)
  if (R) {
    const m = R.mesh.material, alvo = P.x > R.x0 && P.x < R.x1 && P.z > R.z0 && P.z < R.z1 ? .25 : 1;
    if (m.opacity !== alvo) {
      m.opacity += Math.sign(alvo - m.opacity) * Math.min(.08, Math.abs(alvo - m.opacity));
      const transp = m.opacity < 1; if (m.transparent !== transp) { m.transparent = transp; m.depthWrite = !transp; m.needsUpdate = true; }
    }
  }
  if (PARTENON_NOVO) { atualizarPartenonAberto(dt, t, ACROPOLE.interior, prepararEstatua); return; }
  const I = ACROPOLE.interior; if (!I || !I.g.visible) return;
  const k = 1 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .03;
  I.L1.intensity = 3.2 * k; I.L2.intensity = 2.2 * k;
  I.lamps.forEach((l, i) => { l.scale.y = 1 + Math.sin(t * 11 + i) * .2; });
  I.guarda.anim(dt, 0);
}
