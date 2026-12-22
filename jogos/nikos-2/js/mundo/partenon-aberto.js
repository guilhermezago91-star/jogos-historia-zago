// Partenon aberto (D-104): Nikos sobe os degraus, passa entre as colunas e entra.
// Disposição pela prancha do professor (partenon-planta.jpg); medidas na escala do jogo, dentro da pegada 44 × 19 da Planta C.
// Aqui: paredes, portas, sala do tesouro, colunata em U, teto de madeira, espelho d'água, braseiros, oferendas,
// colisões, pisos, luz e câmera. A estátua e o guarda continuam em acropole.js; degraus, colunas, friso, frontões e telhado em partenon-exterior.js.
import { LOC } from './planta.js';
import { OCLUSORES, addOBB, addCirc, addPisoOBB, groundY } from './colisao.js';
import { aviso } from '../ui/dialogo.js';
import { Batch } from './geometria.js';
import { luzes, camera } from '../motor/cena.js';
import { P } from '../estado.js';
import { hash2 } from '../util.js';
import { desbotarColunasOeste, esconderEsculturas } from './partenon-exterior.js';

// posições em relação ao centro do templo (x = leste, z = sul)
const X_OPIST = -16.4, X_PORTA_O = -14.2, X_DIVISA = -5.2, X_PORTA_L = 15.3, X_PRONAOS = 17.5;
const Z_PAREDE = 5.05, ESP = .5, Z_COL = 3.15, VAO_L = 1.9, VAO_O = 1.7, ALT = 8.4, TETO = 8.05;
export const GUARDA = { x: 13.2, z: -2.2 };       // lugar do guarda, junto da porta leste (relativo ao centro)
export const ESTATUA_X = -1.8;                    // onde fica a Atena Pártenos
const FOLGA = .2;                                 // entre as colunas Nikos passa de lado

const caixa = (x0, x1, z0, z1, tag) => addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, tag);
let mobilia = null, chamas = [], perto = false, k = 0, base = null;

// caminho de pedras dos Propileus até a porta leste, por fora do lado norte (D-110). Pontos no mapa do jogo (x, z).
export const CAMINHO_LESTE = [[34, 77], [50, 76.6], [101, 76.6], [101, 88], [97.6, 88]];
export const RAMAL_OESTE = [[50, 76.6], [50.6, 88], [52.6, 88]];   // até os degraus do lado oeste, onde aparece o aviso
let avisoEm = -1e9;
function caminhoDePedras(scene) {
  const B = new Batch();
  for (const pontos of [CAMINHO_LESTE, RAMAL_OESTE]) for (let i = 1; i < pontos.length; i++) {
    const [ax, az] = pontos[i - 1], [bx, bz] = pontos[i], L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
    for (let d = .6; d < L; d += 1.45) {
      const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L;
      B.box(x, groundY(x, z) + .01, z, 1.15, .07, 1.5, -ang, hash2(x, z) > .5 ? 0x9c7f5e : 0xae9270);
    }
  }
  const m = B.mesh(); m.name = 'Partenon: caminho até a porta leste'; scene.add(m);
}

/* ---------- texturas ---------- */
function tela(w, h, pintar) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pintar(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// blocos de mármore em fiadas alternadas (uma repetição = 4 × 2 u)
const blocos = () => tela(256, 128, c => {
  for (let f = 0; f < 4; f++) for (let i = -1; i < 3; i++) {
    const x = i * 128 + (f % 2) * 64, y = f * 32, v = Math.round(214 + hash2(i + 7, f + 3) * 22);
    c.fillStyle = `rgb(${v},${v - 8},${v - 30})`; c.fillRect(x, y, 128, 32);
    c.strokeStyle = 'rgba(120,104,76,.55)'; c.lineWidth = 2; c.strokeRect(x, y, 128, 32);
  }
});
const lajes = () => tela(256, 256, c => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = Math.round(198 + hash2(i + 1, j + 9) * 24);
    c.fillStyle = `rgb(${v},${v - 8},${v - 28})`; c.fillRect(i * 64, j * 64, 64, 64);
    c.strokeStyle = 'rgba(110,96,72,.6)'; c.lineWidth = 2; c.strokeRect(i * 64, j * 64, 64, 64);
  }
});
// faixa pintada: filetes vermelhos e azuis com um meandro dourado
const faixaPintada = () => tela(128, 64, c => {
  c.fillStyle = '#8e2f26'; c.fillRect(0, 0, 128, 64);
  c.fillStyle = '#24468f'; c.fillRect(0, 12, 128, 40);
  c.strokeStyle = '#d9b25a'; c.lineWidth = 5; c.beginPath();
  for (let x = 0; x < 128; x += 32) { c.moveTo(x, 44); c.lineTo(x, 20); c.lineTo(x + 24, 20); c.lineTo(x + 24, 36); c.lineTo(x + 12, 36); c.moveTo(x, 44); c.lineTo(x + 32, 44); }
  c.stroke();
});
const madeira = () => tela(128, 128, c => {
  c.fillStyle = '#5a3d24'; c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) { c.fillStyle = `rgba(30,18,8,${.25 + hash2(y, 4) * .3})`; c.fillRect(0, y, 128, 2); }
});

/* ---------- peças ---------- */
// caixa com a textura na medida certa (uma repetição a cada tx × ty u)
function bloco(w, h, d, mat, x, y, z, tx = 4, ty = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  faces.forEach(([a, b], f) => { for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * a / tx, uv.getY(n) * b / ty); } });
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m;
}
// fuste canelado (20 caneluras)
const cache = {};
function canelada(rt, rb, h) {
  const key = rt + '|' + rb + '|' + h; if (cache[key]) return cache[key];
  const g = new THREE.CylinderGeometry(rt, rb, h, 40, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) < .01) continue;
    if (Math.abs(Math.round(Math.atan2(x, z) / (Math.PI / 20))) % 2) { p.setX(i, x * .9); p.setZ(i, z * .9); }
  }
  const n = g.toNonIndexed(); n.computeVertexNormals(); return (cache[key] = n);
}
const G = {};
const cil = (rt, rb, h, s = 12) => G['c' + [rt, rb, h, s]] || (G['c' + [rt, rb, h, s]] = new THREE.CylinderGeometry(rt, rb, h, s));
const vaso = () => G.vaso || (G.vaso = new THREE.LatheGeometry([[0, 0], [.16, 0], [.34, .28], [.38, .55], [.24, .82], [.13, .95], [.18, 1.08], [.14, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 14));

const MARMORE = 0xe6ddc6, INTERNO = 0xc9bd9f, PEDRA = 0xc9bea2, OURO = 0xd9a93c, BRONZE = 0x8a6a2a, BARRO = 0xa85a34, PRETO = 0x2e2420, MAD = 0x6b4a2a;

export function construirPartenonAberto(scene, Y) {
  const cx = LOC.parthenon.x, cz = LOC.parthenon.z, T = Y + 1.4;
  caminhoDePedras(scene);
  const tBlocos = blocos(), parede = new THREE.MeshLambertMaterial({ map: tBlocos });
  const folha = new THREE.MeshLambertMaterial({ color: MAD }), dourado = new THREE.MeshLambertMaterial({ color: OURO });

  /* ----- degraus: sobe de qualquer lado (vale o piso mais alto) ----- */
  [[22, 9.5], [21.6, 9.1], [21.2, 8.7]].forEach(([hx, hz], i) => addPisoOBB(cx, cz, hx, hz, 0, Y + (i + 1) * (1.4 / 3)));

  /* ----- paredes (sempre visíveis; bloqueiam a câmera) ----- */
  const muros = new THREE.Group(); muros.name = 'Partenon: paredes'; scene.add(muros);
  const muro = (x0, x1, z0, z1, y0 = 0, h = ALT, colide = true) => {
    const m = bloco(x1 - x0, h, z1 - z0, parede, cx + (x0 + x1) / 2, T + y0 + h / 2, cz + (z0 + z1) / 2);
    muros.add(m); OCLUSORES.push(m); if (colide) caixa(cx + x0, cx + x1, cz + z0, cz + z1, 'parthenon_parede');
  };
  const x0 = X_PORTA_O - ESP / 2, x1 = X_PORTA_L + ESP / 2;
  for (const s of [-1, 1]) muro(x0, x1, s * Z_PAREDE - ESP / 2, s * Z_PAREDE + ESP / 2);
  muro(X_DIVISA - ESP / 2, X_DIVISA + ESP / 2, -Z_PAREDE, Z_PAREDE);
  for (const [x, vao, alt] of [[X_PORTA_L, VAO_L, 5.9], [X_PORTA_O, VAO_O, 5.4]]) {
    for (const s of [-1, 1]) muro(x - ESP / 2, x + ESP / 2, Math.min(s * vao, s * Z_PAREDE), Math.max(s * vao, s * Z_PAREDE));
    muro(x - ESP / 2, x + ESP / 2, -vao, vao, alt, ALT - alt, false);
    const fora = x > 0 ? 1 : -1;   // verga e batentes dourados, folhas de madeira abertas para fora
    const enfeite = (w, h, d, px, py, pz, ry = 0, mat = dourado) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(cx + px, T + py, cz + pz); m.rotation.y = ry; muros.add(m); };
    enfeite(.62, .45, vao * 2 + .8, x, alt + .2, 0);
    for (const s of [-1, 1]) {
      enfeite(.62, alt, .28, x, alt / 2, s * (vao + .13));
      const a = s * 50 * Math.PI / 180, hx = x + fora * .25, comp = vao - .2;
      const mx = hx + fora * Math.cos(a * s) * comp / 2, mz = s * vao + Math.sin(a) * comp / 2;
      const ry = -fora * a;
      enfeite(comp, alt - .2, .16, mx, (alt - .2) / 2, mz, ry, folha);
      for (const h of [1.2, alt / 2, alt - 1.2]) enfeite(comp, .12, .2, mx, h, mz, ry);
      addOBB(cx + mx, cz + mz, comp / 2, .12, -ry, 'parthenon_porta');
    }
  }

  /* ----- colunas (o desenho está em partenon-exterior.js) ----- */
  for (let j = 0; j < 6; j++) for (const x of [X_OPIST, X_PRONAOS]) addCirc(cx + x, cz - 5 + j * 2, .5, 'parthenon_col', null, FOLGA);
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) addCirc(cx - 19.6 + i * 2.45, cz + s * 7.2, .62, 'parthenon_col', null, FOLGA);
  for (let j = 1; j < 7; j++) for (const s of [-1, 1]) addCirc(cx + s * 19.6, cz - 7.2 + j * 14.4 / 7, .62, 'parthenon_col', null, FOLGA);

  /* ----- o que só se vê de perto ----- */
  mobilia = new THREE.Group(); mobilia.name = 'Partenon: interior'; mobilia.visible = false; scene.add(mobilia);
  const B = new Batch();
  const meioX = (X_PORTA_O + X_PORTA_L) / 2, compX = X_PORTA_L - X_PORTA_O;

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(compX, Z_PAREDE * 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: lajes() }));
  chao.material.map.repeat.set(compX / 5, Z_PAREDE * 2 / 5); chao.position.set(cx + meioX, T + .015, cz); mobilia.add(chao);

  // teto de madeira: forro e vigas atravessadas (pelos cortes da prancha; reconstrução hipotética)
  const tMad = madeira(); tMad.repeat.set(compX / 4, 3);
  const forro = new THREE.Mesh(new THREE.PlaneGeometry(compX, Z_PAREDE * 2).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ map: tMad, color: 0xd8c4a8, emissive: 0x241608 }));
  forro.position.set(cx + meioX, T + TETO, cz); mobilia.add(forro);
  for (let x = X_PORTA_O + 1.4; x < X_PORTA_L - .6; x += 2.3) B.box(cx + x, T + TETO - .42, cz, .42, .42, Z_PAREDE * 2 - .3, 0, 0x4a3018);
  for (const s of [-1, 1]) B.box(cx + meioX, T + TETO - .5, cz + s * (Z_PAREDE - .45), compX - .4, .5, .4, 0, 0x4a3018);

  // faixa pintada nas paredes, por dentro
  const pint = new THREE.MeshLambertMaterial({ map: faixaPintada() });
  const faixa = (w, x, z, ry) => { const g = new THREE.PlaneGeometry(w, .8), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 1.6); const m = new THREE.Mesh(g, pint); m.position.set(cx + x, T + 5.2, cz + z); m.rotation.y = ry; mobilia.add(m); };
  const dentroZ = Z_PAREDE - ESP / 2 - .01;
  for (const [a, b] of [[X_PORTA_O, X_DIVISA], [X_DIVISA, X_PORTA_L]]) {
    faixa(b - a - ESP, (a + b) / 2, -dentroZ, 0); faixa(b - a - ESP, (a + b) / 2, dentroZ, Math.PI);
    B.box(cx + (a + b) / 2, T, cz - dentroZ + .03, b - a - ESP, 1.1, .05, 0, 0x9a4a36);   // rodapé vermelho
    B.box(cx + (a + b) / 2, T, cz + dentroZ - .03, b - a - ESP, 1.1, .05, 0, 0x9a4a36);
  }

  /* ----- cela: colunata dórica de dois andares, em U ----- */
  const colDorica = (x, z) => {   // tom um pouco mais fechado que o de fora: com os braseiros, o branco estourava
    B.parte(canelada(.22, .28, 3.8), INTERNO, x, T + 1.9, z); B.box(x, T + 3.8, z, .66, .16, .66, 0, INTERNO);
    B.parte(canelada(.17, .21, 3.3), INTERNO, x, T + 5.9, z); B.box(x, T + 7.55, z, .5, .14, .5, 0, INTERNO);
    addCirc(x, z, .28, 'parthenon_col_int', null, FOLGA);
  };
  const UX0 = -3.9, PASSO = 1.45;
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const x = cx + UX0 + i * PASSO, z = cz + s * Z_COL;
    if (i === 0 || i === 8) { B.box(x, T, z, .6, TETO - .5, .6, 0, MARMORE); caixa(x - .3, x + .3, z - .3, z + .3, 'parthenon_col_int'); }
    else colDorica(x, z);
  }
  for (const z of [-1.55, 0, 1.55]) colDorica(cx + UX0, cz + z);
  for (const s of [-1, 1]) { B.box(cx + UX0 + PASSO * 4, T + 3.96, cz + s * Z_COL, PASSO * 8 + .6, .34, .5, 0, PEDRA); B.box(cx + UX0 + PASSO * 4, T + 7.69, cz + s * Z_COL, PASSO * 8 + .6, .36, .5, 0, PEDRA); }
  for (const y of [3.96, 7.69]) B.box(cx + UX0, T + y, cz, .5, .34, Z_COL * 2, 0, PEDRA);

  // pedestal da estátua (colisão) e espelho d'água raso diante dela
  caixa(cx + ESTATUA_X - 1.25, cx + ESTATUA_X + 1.25, cz - 1.75, cz + 1.75, 'parthenon_estatua');
  const agua = new THREE.Mesh(new THREE.BoxGeometry(4.2, .05, 2.8), new THREE.MeshStandardMaterial({ color: 0x3f6a80, metalness: .5, roughness: .1 }));
  agua.position.set(cx + 3.3, T + .04, cz); mobilia.add(agua);
  for (const s of [-1, 1]) { B.box(cx + 3.3, T, cz + s * 1.45, 4.5, .14, .16, 0, PEDRA); B.box(cx + 3.3 + s * 2.18, T, cz, .16, .14, 2.9, 0, PEDRA); }
  caixa(cx + 1.15, cx + 5.45, cz - 1.52, cz + 1.52, 'parthenon_agua');

  // braseiros de bronze sobre três pés
  const fogo = [new THREE.MeshBasicMaterial({ color: 0xff8a22, transparent: true, opacity: .9 }), new THREE.MeshBasicMaterial({ color: 0xffd860 })];
  chamas = [];
  const braseiro = (x, z) => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; B.parte(cil(.035, .05, 1.05, 6), BRONZE, x + Math.cos(a) * .18, T + .5, z + Math.sin(a) * .18, { rz: Math.cos(a) * .22, rx: -Math.sin(a) * .22 }); }
    B.parte(cil(.36, .2, .24), BRONZE, x, T + 1.1, z);
    const g = new THREE.Group(); g.position.set(x, T + 1.2, z); mobilia.add(g);
    [[0, 0, .2, .55, 0], [.1, .06, .11, .34, 0], [-.09, -.05, .1, .3, 0], [0, 0, .09, .3, 1]].forEach(([dx, dz, r, h, m]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), fogo[m]); c.position.set(dx, h / 2, dz); g.add(c); });
    chamas.push(g); addCirc(x, z, .34, 'parthenon_brasa');
  };
  for (const [x, z] of [[-.5, -2.3], [-.5, 2.3], [9.6, -2.3], [9.6, 2.3]]) braseiro(cx + x, cz + z);

  // oferendas junto às paredes da cela (ânforas) e à entrada
  for (const [x, z, s] of [[11.2, -4.3, 1.1], [12, -4.35, .8], [11.4, 4.3, 1], [-3.2, -4.3, .9], [-3.3, 4.3, 1.15], [13.9, 4.2, .9]]) {
    B.parte(vaso(), hash2(x, z) > .5 ? BARRO : PRETO, cx + x, T, cz + z, { sx: s, sy: s, sz: s }); addCirc(cx + x, cz + z, .38 * s, 'parthenon_oferenda');
  }

  /* ----- sala do tesouro: 4 colunas jônicas, prateleiras, taças, cofres e escudos ----- */
  for (const x of [-11.4, -8.1]) for (const s of [-1, 1]) {
    const px = cx + x, pz = cz + s * 2.1;
    B.box(px, T, pz, .8, .18, .8, 0, PEDRA); B.parte(canelada(.25, .32, 7.3), MARMORE, px, T + 3.83, pz);
    B.box(px, T + 7.48, pz, .9, .2, .55, 0, MARMORE); B.box(px, T + 7.68, pz, .7, .37, .7, 0, MARMORE);
    for (const v of [-1, 1]) B.parte(cil(.16, .16, .6, 10), MARMORE, px + v * .36, T + 7.42, pz, { rx: Math.PI / 2 });
    addCirc(px, pz, .32, 'parthenon_col_int', null, FOLGA);
  }
  for (const s of [-1, 1]) {
    const z = cz + s * 4.35;
    for (const h of [1.1, 2.1, 3.1]) B.box(cx - 9.7, T + h, z, 6.4, .12, .62, 0, MAD);
    for (let i = 0; i < 5; i++) B.box(cx - 12.8 + i * 1.55, T, z, .14, 3.2, .6, 0, MAD);
    for (let i = 0; i < 12; i++) {
      const x = cx - 12.5 + i * .52;
      if (hash2(i, s + 2) > .25) B.parte(cil(.2, .1, .1, 12), OURO, x, T + 1.27, z);   // taças (phíalai)
      if (hash2(i + 5, s + 4) > .45) B.parte(vaso(), hash2(i, s) > .5 ? BARRO : PRETO, x, T + 2.22, z, { sx: .6, sy: .6, sz: .6 });
      if (i % 3 === 1) { B.box(x, T + 3.22, z, .7, .36, .42, 0, 0x54361c); B.box(x, T + 3.56, z, .72, .07, .44, 0, BRONZE); }
    }
    caixa(cx - 12.95, cx - 6.45, z - .34, z + .34, 'parthenon_prateleira');
    for (const x of [-12, -9.7, -7.4]) { B.parte(cil(.62, .62, .1, 24), BRONZE, cx + x, T + 4.5, cz + s * (dentroZ - .08), { rx: Math.PI / 2 }); B.parte(cil(.2, .2, .18, 16), OURO, cx + x, T + 4.5, cz + s * (dentroZ - .1), { rx: Math.PI / 2 }); }
  }
  for (const [x, z, w, d] of [[-6.1, -3.2, .9, 1.5], [-6.1, 3.2, .9, 1.5]]) {   // cofres junto da parede divisória
    B.box(cx + x, T, cz + z, w, .75, d, 0, 0x54361c); B.box(cx + x, T + .75, cz + z, w + .06, .12, d + .06, 0, MAD);
    for (const v of [-.45, .45]) B.box(cx + x, T + .02, cz + z + v, w + .04, .86, .1, 0, BRONZE);
    caixa(cx + x - w / 2, cx + x + w / 2, cz + z - d / 2, cz + z + d / 2, 'parthenon_cofre');
  }
  const moveis = B.mesh(); moveis.material.emissive.set(0x17120b); mobilia.add(moveis);   // um pouco de luz própria: a sala do tesouro não fica preta
  addCirc(cx + GUARDA.x, cz + GUARDA.z, .42, 'parthenon_guarda');
}

// para onde a luz dourada aponta: primeiro a soleira da porta leste; com Nikos nela ou na sala da deusa, o guarda
export function rumoAoGuarda() {
  const { x: cx, z: cz } = LOC.parthenon, x = P.x - cx, z = P.z - cz, soleira = [cx + X_PORTA_L + 1.2, cz];
  const naSala = dentroDoPartenon() && x > X_DIVISA, naPorta = Math.hypot(P.x - soleira[0], z) < 1.5;
  return naSala || naPorta || (Math.abs(x - X_PORTA_L) < 1.5 && Math.abs(z) < VAO_L) ? [cx + GUARDA.x, cz + GUARDA.z] : soleira;
}

export function dentroDoPartenon() {
  const x = P.x - LOC.parthenon.x, z = P.z - LOC.parthenon.z;
  return x > X_PORTA_O + .2 && x < X_PORTA_L - .2 && Math.abs(z) < Z_PAREDE - .2;
}

// Luz, câmera e o que aparece, pela posição de Nikos. I = interior montado em acropole.js (estátua, guarda, luzes).
export function atualizarPartenonAberto(dt, t, I, carregarEstatua) {
  if (!base) base = [luzes.hemi.intensity, luzes.sol.intensity];
  const d = Math.hypot((P.x - LOC.parthenon.x) * .6, P.z - LOC.parthenon.z), longe = perto ? d > 34 : d > 30;
  if (longe === perto) { perto = !longe; I.g.visible = mobilia.visible = perto; if (perto) carregarEstatua(); }
  const dentro = dentroDoPartenon(), alvo = dentro ? 1 : 0;
  if (dentro) { P.interior = true; P.interiorCam = { dist: 5.2, pitch: .02 }; }
  // no pórtico oeste as colunas ficam entre a câmera e Nikos: desbotam enquanto ele está lá
  const px = P.x - LOC.parthenon.x, pz = P.z - LOC.parthenon.z;
  desbotarColunasOeste(!dentro && px < X_PORTA_O + .2 && px > -22.5 && Math.abs(pz) < 8.5);
  esconderEsculturas(camera);
  // do lado oeste (o primeiro que se vê dos Propileus): avisa onde é a entrada da deusa
  if (!dentro && px < X_PORTA_O && px > -27 && Math.abs(pz) < 8 && performance.now() - avisoEm > 30000) {
    avisoEm = performance.now();
    aviso('A deusa olha para o nascer do sol. A entrada da Atena é do outro lado: siga as pedras do chão.', 8000);
  }
  if (k !== alvo) {
    k = Math.abs(alvo - k) < .02 ? alvo : k + (alvo - k) * Math.min(1, dt * 3);
    luzes.hemi.intensity = base[0] + (.5 - base[0]) * k; luzes.sol.intensity = base[1] + (.14 - base[1]) * k;
  }
  if (!perto) { I.L1.intensity = I.L2.intensity = 0; return; }
  const f = 1 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .03;
  I.L1.intensity = 1.1 * f * k; I.L2.intensity = .7 * f * k;
  chamas.forEach((c, i) => c.scale.set(1, .9 + Math.sin(t * 11 + i * 2) * .16 + Math.sin(t * 17 + i) * .08, 1));
  I.guarda.anim(dt, 0);
}
