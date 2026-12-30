// Teatro de Dioniso, na encosta sul da Acrópole, em 415 a.C. (D-058). Substitui as caixas de pedra de cidade.js e traz do Nikos 1.0 a orquestra,
// o altar de Dioniso, a skené pintada, os três atores mascarados, o aulo, o coro de quinze mulheres (D-066), a plateia e as personagens da cena.
// Configuração histórica (hipótese de trabalho, não planta arqueológica): em 415 a.C. o teatro ainda NÃO é o de pedra de Licurgo (c. 330 a.C.).
// Os lugares são bancos de madeira (ikria) sobre terraços de terra batida, contidos nas pontas por muros de pedra (analemmata); a orquestra é de terra batida;
// a skené é uma construção de madeira com cenário pintado e duas alas laterais baixas (paraskénia, mantidas do original como hipótese), sem telhas e sem proscênio.
// Ficam de fora tudo o que é posterior: assentos e tronos de mármore, proscênio de pedra, estoa, monumento corágico, pórtico romano.
// Relevo: a Planta C tem uma escarpa a norte do lote (o declive da Acrópole). A arquibancada é montada sobre o chão plano e encosta na escarpa; as fileiras
// que a escarpa engole não são desenhadas (nem recebem gente). Pegada da Planta C: 26 × 18 em (85, 121); nada passa dela.
import { LOC, FP, Hg } from './planta.js';
import { addOBB, addCirc, addPoly, addPiso, OCLUSORES } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { criarFigura, clothGeo } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { colocarPeca, carregarGLBLocal } from '../motor/assets.js';
import { montarPlateia } from './teatro-plateia.js';
import { alturaDesenhada } from './cidade.js';
import { cortar } from '../missao/agora-conversas.js';
import { P } from '../estado.js';

const MADEIRA = 0x8a6a45, MADEIRA2 = 0x6b4f30, TABUA = 0x9d7b4d, TERRA = 0xb39a76, PEDRA = 0xcbbf9f, PEDRA2 = 0xbdb08f, CHAO = 0xc9b48a;
const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e, 0xe9e1cf, 0x8a7a62];
const PELE = [0xc08a62, 0xb4865f, 0xd2a682, 0xa8754f, 0xcf9a72];
const R0 = 4.0, PASSO = 1.05, FILAS = 6, SUBIDA = .45, RO = 3.4, ESK = 1.6, CORO_R = 2.2;   // medidas do teatro (u)
const CORO_N = 15;   // coro trágico de 15 no tempo de Eurípides, como diz a tela 8 da peça (D-066; o 1.0 tinha 12)
export const TEATRO = { ok: false, cx: 0, oz: 0, RO, top: .05, fundo: [0, 0], atores: [], coro: [], plateia: [], ativo: false };
let semente = 4152024;
const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

// máscaras de teatro desenhadas em canvas (Nikos 1.0): mulher, homem e mulher idosa; boca aberta para a voz sair mais forte
function mascara(fem, velha) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 176; const c = cv.getContext('2d');
  c.fillStyle = velha ? '#9a948a' : fem ? '#2b1d14' : '#3a2a1c'; c.beginPath(); c.ellipse(64, 62, 58, 60, 0, 0, 7); c.fill();           // cabeleira alta (ónkos)
  c.fillStyle = fem ? '#efe3cf' : '#d9b48a'; c.beginPath(); c.ellipse(64, 104, 44, 62, 0, 0, 7); c.fill();                        // rosto
  c.strokeStyle = '#5a3a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 80); c.lineTo(54, 70); c.moveTo(98, 80); c.lineTo(74, 70); c.stroke(); // sobrancelhas de tristeza
  c.fillStyle = '#120b08'; c.beginPath(); c.ellipse(46, 92, 9, 7, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(82, 92, 9, 7, 0, 0, 7); c.fill(); // olhos vazados
  c.fillStyle = fem ? '#e4cdb2' : '#c9a074'; c.beginPath(); c.moveTo(64, 94); c.lineTo(58, 122); c.lineTo(70, 122); c.fill();    // nariz
  c.fillStyle = '#120b08'; c.beginPath(); c.ellipse(64, 140, 15, 12, 0, 0, 7); c.fill();                                        // boca aberta
  if (!fem) { c.fillStyle = velha ? '#bdb6aa' : '#3a2a1c'; c.beginPath(); c.moveTo(24, 128); c.quadraticCurveTo(64, 196, 104, 128); c.lineTo(84, 150); c.quadraticCurveTo(64, 176, 44, 150); c.fill(); }
  if (velha) { c.strokeStyle = '#8a6a4a'; c.lineWidth = 1.5; for (const y of [112, 118]) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(64 + s * 22, y); c.lineTo(64 + s * 34, y - 3); c.stroke(); } }
  return new THREE.CanvasTexture(cv);
}
// pintura do cenário (skenographia): Troia em chamas, as tendas e os navios gregos (Nikos 1.0)
function cenario() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 340; const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 340); sky.addColorStop(0, '#3b3550'); sky.addColorStop(.45, '#c8603a'); sky.addColorStop(1, '#e9a35a'); c.fillStyle = sky; c.fillRect(0, 0, 1024, 340);
  c.fillStyle = 'rgba(60,50,50,.55)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(260 + i * 55, 90 - i * 8, 70, 30, 0, 0, 7); c.fill(); }            // fumaça
  c.fillStyle = '#6b4a3a'; c.fillRect(140, 150, 420, 120); for (let i = 0; i < 6; i++) c.fillRect(140 + i * 80, 120, 40, 40);                            // muralhas de Troia
  c.fillStyle = '#4f362a'; c.fillRect(300, 100, 60, 170); c.fillRect(470, 110, 50, 160);
  for (let i = 0; i < 14; i++) { const x = 150 + i * 30, h = 40 + ((i * 37) % 50), g = c.createLinearGradient(0, 270 - h - 60, 0, 270); g.addColorStop(0, 'rgba(255,220,90,0)'); g.addColorStop(.4, '#ffb43a'); g.addColorStop(1, '#e2421c'); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 18, 180); c.quadraticCurveTo(x - 8, 180 - h, x, 180 - h - 50); c.quadraticCurveTo(x + 8, 180 - h, x + 18, 180); c.fill(); }       // chamas
  c.fillStyle = '#3f6f8f'; c.fillRect(0, 270, 1024, 70);                                                                                    // mar
  for (let i = 0; i < 4; i++) { const x = 640 + i * 90; c.fillStyle = '#2a1d15'; c.beginPath(); c.moveTo(x, 280); c.lineTo(x + 70, 280); c.lineTo(x + 60, 295); c.lineTo(x + 8, 295); c.fill(); c.fillRect(x + 33, 230, 3, 50); c.fillStyle = '#d8c6a4'; c.fillRect(x + 20, 236, 30, 22); }
  for (let i = 0; i < 5; i++) { const x = 600 + i * 80; c.fillStyle = i % 2 ? '#cfc0a0' : '#b99a68'; c.beginPath(); c.moveTo(x, 265); c.lineTo(x + 28, 225); c.lineTo(x + 56, 265); c.fill(); } // tendas
  c.fillStyle = '#120b08'; c.fillRect(472, 200, 80, 140);                                                                                    // porta central da skené
  c.strokeStyle = '#5a3a2a'; c.lineWidth = 14; c.strokeRect(0, 0, 1024, 340);
  return new THREE.CanvasTexture(cv);
}

export function construirTeatro(scene) {
  const L = LOC.theatre, F = FP.theatre; if (!L || !F) return TEATRO;
  const cx = L.x, zS = L.z + F.depth / 2, zk = zS - ESK / 2 - .1, oz = zk - ESK / 2 - .4 - RO, R = R0 + FILAS * PASSO, top = TEATRO.top;
  const rowY = i => SUBIDA * (i + 1), B = new Batch();
  // chão que se vê: a malha do terreno pode passar acima de Hg na escarpa (D-068); prancha e pessoa só onde o morro desenhado não as cobre
  const chao = (x, z) => Math.max(Hg(x, z), alturaDesenhada(x, z)), pranchas = new Set();
  Object.assign(TEATRO, { ok: true, cx, oz, zk, R });

  // ---------- orquestra de terra batida, com a borda de pedra, e o altar de Dioniso (thymele) ----------
  B.parte(new THREE.CylinderGeometry(RO, RO, .04, 40), CHAO, cx, .02, oz);
  B.parte(new THREE.RingGeometry(RO, RO + .25, 40), PEDRA, cx, .045, oz, { rx: -Math.PI / 2 });
  B.box(cx, .02, oz - 1.1, 1.0, .7, 1.0, 0, PEDRA2); B.box(cx, .72, oz - 1.1, 1.2, .12, 1.2, 0, PEDRA); addCirc(cx, oz - 1.1, .85, 'teatro-timele');

  // ---------- arquibancada: terraços de terra batida com pranchas de madeira, em semicírculo voltado para o sul ----------
  // phi = ângulo a partir do eixo norte (para a Acrópole); -90° é oeste e +90° é leste. As fileiras enterradas na escarpa não são desenhadas.
  const cobertas = [];
  for (let i = 0; i < FILAS; i++) {
    const r = R0 + i * PASSO + PASSO / 2, n = Math.ceil(Math.PI * r / 1.0), dphi = Math.PI / n, y = rowY(i); let vis = 0;
    for (let k = 0; k < n; k++) {
      const phi = -Math.PI / 2 + (k + .5) * dphi, x = cx + r * Math.sin(phi), z = oz - r * Math.cos(phi);
      if (chao(x, z) > y) continue;                                 // o morro desenhado cobriria a prancha (D-068)
      pranchas.add(i + ':' + k);
      const w = 2 * r * Math.sin(dphi / 2) + .14; vis++;
      B.box(x, -.25, z, w, y + .25 - .1, PASSO, -phi, TERRA);      // terraço de terra batida
      B.box(x, y - .1, z, w, .1, PASSO * .92, -phi, TABUA);        // prancha de madeira (ikrion)
    }
    cobertas.push(vis);
  }
  TEATRO.filasVisiveis = cobertas;
  // lugar para sentar: a prancha daquela fileira existe e o morro desenhado fica abaixo do assento em volta da pessoa (D-068)
  const temBanco = (x, z, fila) => {
    const r = R0 + fila * PASSO + PASSO / 2, n = Math.ceil(Math.PI * r / 1.0), dphi = Math.PI / n, k = Math.floor((Math.atan2(x - cx, oz - z) + Math.PI / 2) / dphi);
    return pranchas.has(fila + ':' + k) && [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([a, b]) => chao(x + a, z + b) <= rowY(fila) - .05);
  };
  // muros de contenção de pedra nas duas pontas (analemmata), em degraus, e colisão
  for (const s of [-1, 1]) {
    for (let i = 0; i < FILAS; i++) B.box(cx + s * (R0 + i * PASSO + PASSO / 2), -.3, oz + .5, PASSO + .02, rowY(i) + .3, 1.0, 0, i % 2 ? PEDRA : PEDRA2);
    addOBB(cx + s * (R0 + R) / 2, oz + .5, (R - R0) / 2, .5, 0, 'teatro-analemma');
    // a arquibancada bloqueia, menos a escada central de 2,4 u (as pranchas do eixo viram degraus: pisos)
    const arco = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, j) => { const a = a0 + (a1 - a0) * j / n; return [cx + s * r * Math.sin(a), oz - r * Math.cos(a)]; });
    const poly = [...arco(R0, Math.asin(1.2 / R0), Math.PI / 2, 12), ...arco(R, Math.PI / 2, Math.asin(1.2 / R), 12)]; poly.push(poly[0]); addPoly(poly, 'teatro-cavea');
  }
  for (let i = 0; i < FILAS; i++) {
    const zf = oz - (R0 + i * PASSO), zb = zf - PASSO;
    if (Hg(cx, (zf + zb) / 2) > rowY(i) + .3) break;
    addPiso(cx - 1.2, cx + 1.2, zb, zf, rowY(i));
  }

  // ---------- skené de madeira, com o cenário pintado, e as duas alas laterais ----------
  B.box(cx, 0, zk, 9, 3.2, ESK, 0, MADEIRA);
  for (let k = -2; k <= 2; k++) B.box(cx + k * 2.1, 0, zk - ESK / 2 - .08, .24, 3.3, .22, 0, MADEIRA2);   // postes da frente
  B.box(cx, 3.2, zk, 9.6, .25, ESK + .5, 0, MADEIRA2);                                                      // cobertura plana de tábuas (sem telhas)
  B.box(cx, 3.45, zk + ESK / 2 + .1, 9.6, .5, .12, 0, MADEIRA2);                                            // parapeito
  // costas da skené (D-196): esteios, travessas, juntas das tábuas e a porta por onde os atores entram
  { const zt = zk + ESK / 2;
    for (let k = -2; k <= 2; k++) B.box(cx + k * 2.1, 0, zt + .08, .2, 3.2, .18, 0, MADEIRA2);
    for (const y of [.35, 1.65, 2.85]) B.box(cx, y, zt + .05, 9, .14, .1, 0, MADEIRA2);
    for (let k = -14; k <= 14; k++) if (k % 7) B.box(cx + k * .3, 0, zt + .012, .03, 3.2, .024, 0, 0x5d4428);
    B.box(cx + 1.05, 0, zt + .1, 1.24, 2.2, .1, 0, TABUA); B.box(cx + 1.05, 2.2, zt + .12, 1.5, .16, .16, 0, MADEIRA2);
    for (const y of [.45, 1.65]) B.box(cx + 1.05, y, zt + .17, 1.2, .1, .05, 0, MADEIRA2);
    for (const s of [-1, 1]) for (let j = -2; j <= 2; j++) { B.box(cx + s * 6.11, 0, zk - .3 + j * .42, .03, 3, .03, 0, 0x5d4428); B.box(cx + s * 5.3 + j * .32, 0, zk + .81, .03, 3, .03, 0, 0x5d4428); }
    for (const s of [-1, 1]) for (const y of [.35, 2.6]) { B.box(cx + s * 6.12, y, zk - .3, .08, .14, 2.2, 0, MADEIRA2); B.box(cx + s * 5.3, y, zk + .82, 1.6, .14, .08, 0, MADEIRA2); }
  }
  addOBB(cx, zk, 4.5, ESK / 2 + .1, 0, 'teatro-skene');
  for (const s of [-1, 1]) {
    const x = cx + s * 5.3, z = zk - .3;
    B.box(x, 0, z, 1.6, 3.0, 2.2, 0, MADEIRA); B.box(x, 3.0, z, 1.9, .22, 2.5, 0, MADEIRA2);
    for (const q of [-.7, .7]) B.box(x + q, 0, z - 1.15, .2, 3.1, .2, 0, MADEIRA2);
    addOBB(x, z, .8, 1.1, 0, 'teatro-ala');
  }
  const g = tileMesh(B.mesh(), 40); scene.add(g); OCLUSORES.push(...g.children);
  const pin = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.86), new THREE.MeshStandardMaterial({ map: cenario(), roughness: .95 }));
  pin.position.set(cx, 1.62, zk - ESK / 2 - .24); pin.rotation.y = Math.PI; scene.add(pin);   // pinax (painel pintado) pregado na frente da skené

  // ---------- personagens: três atores mascarados fazem todos os papéis; o aulo acompanha o coro de quinze mulheres ----------
  const M = { f: mascara(true, false), m: mascara(false, false), o: mascara(true, true) }, geoMascara = new THREE.PlaneGeometry(.3, .41);
  const noPalco = (o, dx, dz, rot, tipo) => {
    const f = criarFigura(o), x = cx + dx, z = oz + dz;
    f.g.position.set(x, top, z); f.g.rotation.y = rot; scene.add(f.g); f.x = x; f.z = z;
    const m = new THREE.Mesh(geoMascara, new THREE.MeshStandardMaterial({ map: M[tipo], transparent: true, alphaTest: .3, roughness: .8, side: THREE.DoubleSide }));
    m.position.set(0, 1.71, .13); f.g.add(m); f.headItems.push(m); f.mascara = m;
    registrarNpc(f); cortar(f); addCirc(x, z, .35, 'teatro-ator'); return f;
  };
  const hecuba = noPalco({ dress: true, tunic: 0x2b2433, veil: 0x3a3040, beard: false }, .3, 1.1, Math.PI, 'o');
  hecuba.kneel = true; hecuba.legs.forEach(l => { l.visible = false; }); hecuba.g.position.y -= .3;
  const taltibio = noPalco({ tunic: 0x9e2f25, himation: 0xd8c6a4, beard: false }, 2.2, 1.7, Math.PI * 1.12, 'm');
  { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, 2.2, .05), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .9 })); b.position.set(.3, 1.1, .1); taltibio.g.add(b); }   // bastão de arauto
  const andromaca = noPalco({ dress: true, tunic: 0x2f4a6a, veil: 0xcfc0a0 }, -2.1, 1.6, Math.PI * .88, 'f');
  const aulete = noPalco({ tunic: 0xb99a68, himation: 0x7a2f5a, beard: true }, 3.0, .5, -Math.PI / 2, 'm'); aulete.headItems.pop(); aulete.mascara.visible = false;   // o tocador de aulo não usa máscara
  { const madeira = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .9 });
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.025, .5, .025), madeira); t.position.set(s * .05, 1.48, .32); t.rotation.set(1.15, 0, s * .12); aulete.g.add(t); } }   // a flauta dupla
  aulete.tarefa = () => { aulete.arms[0].rotation.x = -1.25; aulete.arms[1].rotation.x = -1.25; };
  Object.assign(TEATRO, { hecuba, taltibio, andromaca, aulete, atores: [hecuba, taltibio, andromaca] });

  const coro = TEATRO.coro; semente = 41520;
  for (let i = 0; i < CORO_N; i++) {
    const f = criarFigura({ dress: true, tunic: [0x3a3040, 0x4a3a2e, 0x58627a, 0x2b2433][i % 4], veil: [0x6a6a64, 0x8c6c4e, 0x4f5f7a][i % 3] });
    const m = new THREE.Mesh(geoMascara, new THREE.MeshStandardMaterial({ map: M.f, transparent: true, alphaTest: .3, roughness: .8, side: THREE.DoubleSide })); m.position.set(0, 1.71, .13); f.g.add(m); f.headItems.push(m);
    f.phi = i / CORO_N * Math.PI * 2; f.x = cx; f.z = oz; scene.add(f.g); cortar(f); coro.push(f);
  }
  TEATRO.coroDir = 1; TEATRO.coroT = 8;

  // 12 espectadores com corpo inteiro e animação, sentados nas primeiras fileiras (Nikos 1.0); o resto da plateia é instanciado
  const aleat = [];
  for (let i = 0; i < 12; i++) {
    const fila = i % 4, r = R0 + fila * PASSO + .5, a0 = -1.1 + (i * .53) % 2.2, y = rowY(fila);
    // se o lugar ficar no morro, a pessoa procura o banco livre mais próximo na mesma fileira, primeiro para longe do meio (D-068: continuam 12)
    let x = 0, z = 0, achou = false;
    for (const d of [0, .12, -.12, .24, -.24, .36, -.36, .48, -.48, .6, -.6]) {
      const a = Math.max(-1.45, Math.min(1.45, a0 + d * Math.sign(a0 || 1))); x = cx + r * Math.sin(a); z = oz - r * Math.cos(a);
      if (temBanco(x, z, fila) && aleat.every(o => Math.hypot(o.x - x, o.z - z) > .8)) { achou = true; break; }
    }
    if (!achou) continue;
    const f = criarFigura({ tunic: TUN[i % TUN.length], himation: i % 2 ? TUN[(i + 3) % TUN.length] : null, beard: i % 3 !== 0 });
    f.legs.forEach(l => { l.visible = false; }); f.seated = true; f.g.position.set(x, y - .72, z); f.g.rotation.y = Math.atan2(cx - x, oz - z);
    scene.add(f.g); f.x = x; f.z = z; registrarNpc(f); cortar(f); aleat.push(f);
  }
  TEATRO.sentados = aleat;
  const lugares = [];
  for (let i = 0; i < FILAS; i++) {
    const r = R0 + i * PASSO + .45, n = Math.floor(r * Math.PI * .96 / .7), y = rowY(i);   // .7 u entre pessoas (era .8): repõe os lugares que ficaram no morro (D-068)
    for (let k = 0; k < n; k++) {
      const a = -Math.PI * .48 + Math.PI * .96 * (k + .5 * (i % 2)) / n, x = cx + r * Math.sin(a), z = oz - r * Math.cos(a);
      if (Math.abs(x - cx) < 1.7 || rnd() < .08 || !temBanco(x, z, i)) continue;
      if (aleat.some(f => Math.hypot(f.x - x, f.z - z) < .7)) continue;
      lugares.push([x, y, z]);
    }
  }
  const N = lugares.length; TEATRO.plateia = lugares;
  const corpo = new THREE.InstancedMesh(clothGeo([[.26, .0], [.25, .25], [.21, .55], [.2, .75], [.2, .9], [.09, .98]], 10, .08, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), N);
  const cabeca = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 8, 6).scale(.94, 1.13, 1.04), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62 }), N);
  const cabelo = new THREE.InstancedMesh(new THREE.SphereGeometry(.118, 8, 4, 0, Math.PI * 2, 0, Math.PI * .58), new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: .8 }), N);
  const o = new THREE.Object3D(), cor = new THREE.Color();
  lugares.forEach(([x, y, z], i) => {
    o.position.set(x, y, z); o.rotation.set(0, Math.atan2(cx - x, oz - z), 0); o.scale.set(1, .95 + rnd() * .12, 1); o.updateMatrix(); corpo.setMatrixAt(i, o.matrix);
    corpo.setColorAt(i, cor.setHex(TUN[Math.floor(rnd() * TUN.length)]));
    o.position.set(x, y + 1.0, z); o.scale.set(1, 1, 1); o.updateMatrix(); cabeca.setMatrixAt(i, o.matrix); cabeca.setColorAt(i, cor.setHex(PELE[i % PELE.length]));
    o.position.set(x, y + 1.015, z); o.updateMatrix(); cabelo.setMatrixAt(i, o.matrix);
  });
  for (const m of [corpo, cabeca, cabelo]) { m.frustumCulled = false; scene.add(m); }
  TEATRO.publico = [corpo, cabeca, cabelo];
  // D-197: pessoas com rosto no lugar dos bonecos lisos, que ficam se o modelo não carregar. ?plateia=antiga volta.
  if (new URLSearchParams(location.search).get('plateia') !== 'antiga') carregarGLBLocal('modelos/pnyx-pessoas/assembleia-v2/assembleia.glb').then(({ scene: kit }) => {
    const novas = montarPlateia(kit, lugares, cx, oz); scene.add(...novas); TEATRO.publico.forEach(m => scene.remove(m)); TEATRO.publico = novas;
  }).catch(e => console.warn('Teatro: plateia antiga mantida', e && e.message));

  // ---------- vegetação do original: loureiros nas pontas da arquibancada e atrás da skené; oliveiras na entrada ----------
  [[cx - 11.8, oz + .5], [cx + 11.8, oz + .5], [cx - 6.2, zS + 3.2], [cx + 6.2, zS + 3.2]].forEach(([x, z], i) => { colocarPeca('lowpoly/laurel_bush.glb', null, scene, { x, y: Hg(x, z), z, s: 1.1, rot: i }); addCirc(x, z, .6, 'teatro-louro'); });
  [[cx - 13.5, oz + 11, 'OliveTree_A'], [cx + 15, oz + 11.5, 'OliveTree_B']].forEach(([x, z, n], i) => { colocarPeca('gregos/olive-grove-set.glb', n, scene, { x, y: Hg(x, z), z, s: .3, rot: i * 1.3 }); addCirc(x, z, .5, 'teatro-oliveira'); });

  // ---------- pontos de uso (Planta C): cartão da entrada, lugar da peça, o ator que conversa, o assento e a câmera da encenação ----------
  Object.assign(TEATRO, {
    pontoCartao: [cx - 9.6, oz + 2.4], pontoPeca: [cx - 3.8, oz + 1.6], pontoAtor: [cx + 9.0, oz + 2.6],
    assento: [cx - 1.3, oz - 5.9], saida: [cx - 4.4, oz + 1.9],
    cam: { pos: [cx - 3.2, 7.0, oz - 6.0], alvo: [cx, .8, oz + 1.6] }
  });
  return TEATRO;
}

// por quadro: o coro dança em roda em volta do altar e muda de sentido a cada estrofe; longe de Nikos, não é desenhado
export function atualizarTeatro(dt) {
  if (!TEATRO.ok) return;
  const T = TEATRO, vis = Math.hypot(P.x - T.cx, P.z - T.oz) < 60;
  T.publico.forEach(m => { if (m.visible !== vis) m.visible = vis; });
  for (const f of T.coro) if (f.g.visible !== vis) f.g.visible = vis;
  if (!vis) return;
  T.coroT -= dt; if (T.coroT <= 0) { T.coroDir = -T.coroDir; T.coroT = 9 + rnd() * 4; }   // estrofe e antístrofe
  const w = .42 / CORO_R * T.coroDir, cz = T.oz - .25;
  for (const f of T.coro) {
    f.phi += w * dt; const x = T.cx + Math.sin(f.phi) * CORO_R, z = cz + Math.cos(f.phi) * CORO_R;
    f.g.position.set(x, T.top, z); f.g.rotation.y = f.phi + (T.coroDir > 0 ? Math.PI / 2 : -Math.PI / 2); f.anim(dt, .42);
  }
}
