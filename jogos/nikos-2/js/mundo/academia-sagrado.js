// Academia, lote «sagrado» (D-070): o marco de delimitação (horos), um ponto de água e três altares. Tudo em escala discreta.
// Evidência: o marco IG I³ 1091 (c. 500 a.C.) é achado in situ (grau A); a água e as pistas vêm de Plutarco, Címon 13.8 (B);
// os altares de Eros, Prometeu e Atena vêm de Pausânias 1.30 (B, tradição arcaica). A FORMA, a POSIÇÃO e o TAMANHO de cada um
// são composição didática (P): não se conhece a planta do recinto em 415 a.C. Nada aqui é reconstrução arqueológica.
import { LOC, Hg } from './planta.js';
import { ACADEMIA } from './academia.js';
import { addOBB, addCirc, canStand } from './colisao.js';
import { Batch } from './geometria.js';

export const SAGRADO = { horos: null, agua: null, altares: [], g: null };
const PEDRA = 0xb9b19c, PEDRA_ESC = 0x9d957f, MARMORE = 0xd6cdb8;

// Texto do marco: transcrição tradicional de IG I³ 1091 (a conferir na edição epigráfica antes de qualquer uso didático além do jogo)
export const HOROS_TEXTO = ['ΗΟΡΟΣ', 'ΤΕΣ', 'ΗΕΚΑΔΕΜΕΙΑΣ'];

// onde ficam as peças, em coordenadas do mundo. Conferidas com canStand em construirAcademiaSagrada.
export function posicoesSagrado() {
  const L = LOC.academy, A = ACADEMIA.palestra, R = ACADEMIA.dromos;
  return {
    horos: { x: -247.2, z: -191.6, ry: Math.atan2(.8, .6) },                  // ao lado do fim da estrada, voltado para quem chega do Dípilo
    eros: { x: -241.6, z: -192.6, ry: Math.atan2(.8, .6) },                   // junto à entrada (Pausânias 1.30.1)
    prometeu: { x: R.x + R.w / 2 + 3.5, z: R.z + .4, ry: -Math.PI / 2 },      // na ponta leste do dromos, de onde partia a corrida de tochas para a cidade (P)
    atena: { x: L.x - 17, z: L.z - 4, ry: Math.PI / 2 },                      // ao lado oeste do prédio, perto das oliveiras (P)
    agua: { x: A.x - A.w / 2 - 3.2, z: A.z - 3.5 }                            // ao lado da palestra: bebedouro de pedra com água (P, Címon 13.8)
  };
}

function texturaHoros() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384;
  const x = c.getContext('2d');
  x.fillStyle = '#b9b19c'; x.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${85 + Math.random() * 55 | 0},${70 + Math.random() * 50 | 0},.09)`; x.fillRect(Math.random() * 256, Math.random() * 384, 3, 3); }
  x.fillStyle = '#4a4338'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 54px serif'; x.fillText(HOROS_TEXTO[0], 128, 120);
  x.font = 'bold 44px serif'; x.fillText(HOROS_TEXTO[1], 128, 195);
  x.font = 'bold 29px serif'; x.fillText(HOROS_TEXTO[2], 128, 270);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

function altar(b, x, z, ry, w = 1.0, h = 1.05) {
  const y = Hg(x, z);
  b.box(x, y - .05, z, w + .5, .22, w * .8 + .5, ry, PEDRA_ESC);       // base
  b.box(x, y + .17, z, w + .2, .16, w * .8 + .2, ry, PEDRA);           // degrau
  b.box(x, y + .33, z, w, h - .45, w * .8, ry, MARMORE);               // bloco
  b.box(x, y + h - .12, z, w + .3, .14, w * .8 + .3, ry, PEDRA);       // tampo (sem volutas: forma desconhecida)
}

export function construirAcademiaSagrada(scene) {
  const g = new THREE.Group(); scene.add(g); SAGRADO.g = g;
  const p = posicoesSagrado(), b = new Batch();
  // horos: pilar de pedra baixo, com o texto numa placa na face voltada para a estrada
  const hy = Hg(p.horos.x, p.horos.z), c = Math.cos(p.horos.ry), s = Math.sin(p.horos.ry);
  b.box(p.horos.x, hy - .05, p.horos.z, .95, .2, .75, p.horos.ry, PEDRA_ESC);
  b.box(p.horos.x, hy + .15, p.horos.z, .62, 1.25, .26, p.horos.ry, PEDRA);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(.56, .84), new THREE.MeshLambertMaterial({ map: texturaHoros() }));
  placa.position.set(p.horos.x + s * .14, hy + .85, p.horos.z + c * .14); placa.rotation.y = p.horos.ry; g.add(placa);
  addOBB(p.horos.x, p.horos.z, .5, .4, p.horos.ry, 'horos');
  SAGRADO.horos = { ...p.horos };
  // altares: Eros (entrada), Prometeu (fim do dromos), Atena (perto das oliveiras)
  for (const [id, a] of [['eros', p.eros], ['prometeu', p.prometeu], ['atena', p.atena]]) {
    altar(b, a.x, a.z, a.ry); addOBB(a.x, a.z, .75, .65, a.ry, 'altar_' + id); SAGRADO.altares.push({ id, x: a.x, z: a.z });
  }
  // ponto de água: bebedouro de pedra (cocho) com a lâmina de água, e um jarro ao lado (P)
  const A = p.agua, ay = Hg(A.x, A.z);
  b.box(A.x, ay - .05, A.z, 3.0, .12, 1.3, 0, PEDRA_ESC);
  b.box(A.x, ay + .07, A.z - .6, 2.6, .55, .22, 0, PEDRA);
  b.box(A.x, ay + .07, A.z + .6, 2.6, .55, .22, 0, PEDRA);
  for (const sx of [-1, 1]) b.box(A.x + sx * 1.2, ay + .07, A.z, .22, .55, 1.0, 0, PEDRA);
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .9), new THREE.MeshLambertMaterial({ color: 0x5f95b0, transparent: true, opacity: .85 }));
  agua.rotation.x = -Math.PI / 2; agua.position.set(A.x, ay + .46, A.z); g.add(agua);
  addOBB(A.x, A.z, 1.5, .7, 0, 'agua_academia'); SAGRADO.agua = { x: A.x, z: A.z };
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; g.add(m);
  // aviso de desenvolvimento: peça fora do chão andável (acontece só se a Planta C mudar)
  for (const [id, q] of Object.entries(p)) if (q.x !== undefined && canStand(q.x + 2.4, q.z + 2.4) === false && id !== 'agua') console.warn('Academia sagrada: peça perto de obstáculo:', id);
}
