// Ornamentação da Ágora (Fase 7.1, lote 1): o que o Nikos 1.0 pintava e enfeitava e a Ágora modular ainda não tinha.
// Reaproveita as peças recuperadas na Acrópole (texturas e Faixas de acropole-ornatos.js; acroterio e estatuasFrontao de acropole.js).
//   Hefesteion: friso dórico (tríglifos e métopas), meandro dourado, estátuas coloridas nos dois frontões, acrotérios,
//               anéis vermelho e azul nos capitéis, portas de bronze da cela (Nikos 1.0, "paintTemple")
//   Stoa Pintada: os quadros da batalha de Maratona (canvas do original)
//   Altares: guirlanda de folhas e flores; fumaça do incenso no altar dos Doze Deuses
// Nada de modelo novo: caixas, cilindros e texturas de canvas, numa malha só por material (poucas chamadas de desenho).
import { LOC, FP } from './planta.js';
import { footprintBase } from './cidade.js';
import { groundY } from './colisao.js';
import { Batch, tileMesh } from './geometria.js';
import { texturas, Faixas } from './acropole-ornatos.js';
import { acroterio, estatuasFrontao } from './acropole.js';
import { arteEstoaPintada, pinturaPoikile } from './estoa-pintada.js';

const OURO = 0xd9a93c, VERMELHO = 0xa8322a, AZUL = 0x24468f, MADEIRA = 0x6b4a2a;

export function ornamentarAgora(scene) {
  const B = new Batch(), F = new Faixas(), T = texturas();
  hefesteion(B, F, T);
  const templo = [tileMesh(B.mesh(), 40), ...F.meshes()];
  scene.add(...templo);
  const altares = new Batch();
  guirlandas(altares);
  scene.add(tileMesh(altares.mesh(), 40));
  maratona(arteEstoaPintada(scene));
  fumacaDoAltar(scene);
  return templo;
}

/* ---------- Hefesteion: o mesmo desenho do paintTemple do original, nas medidas do templo da Ágora (frente para leste) ---------- */
function hefesteion(B, F, T) {
  const L = LOC.hephaestus, f = FP.hephaestus, b = footprintBase(L.x, L.z, f.width, f.depth), y0 = b.hi;
  const Wl = f.depth, Dl = f.width, y = .75, ch = 4.2, ax = 3.2, az = Dl / 2 - 1.3, yt = y0 + y + ch;   // as mesmas medidas de agora.js
  // friso dórico sobre o friso azul e meandro dourado sobre a cornija (templo girado 90°: comprimento ao longo de x)
  F.quatro(T.DORIC, L.x, L.z, 2 * (az + .38), 2 * (ax + .38), yt + .72, .44, 2 * az / 12 * 4, .02);
  F.quatro(T.MEANDER, L.x, L.z, Dl - 1.2, Wl - 1.2, yt + 1.075, .16, 2.56, .02);
  // estátuas coloridas e acrotérios dourados nos dois frontões (leste e oeste)
  const yb = yt + 1.2, hf = 1.7, xf = (Dl - 1.0) / 2 + .1;
  for (const s of [-1, 1]) {
    B.box(L.x + s * (xf - .1), yb - .12, L.z, .5, .12, Wl - .6, 0, 0xece4d0);                  // ressalto onde ficam as estátuas
    estatuasFrontao(B, L.x + s * xf, yb, L.z, Wl - 1.0, hf - .3);
    acroterio(B, L.x + s * (xf - .05), yb + hf + .02, L.z, 1.3);
    for (const k of [-1, 1]) acroterio(B, L.x + s * (xf - .05), yb + .1, L.z + k * (Wl / 2 - .5), .8);
  }
  // anéis vermelho e azul sob os capitéis (como as colunas do Partenon)
  const ringR = new THREE.CylinderGeometry(.29, .29, .1, 10), ringB = new THREE.CylinderGeometry(.32, .31, .12, 10), top = y0 + y + ch;
  const col = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) col.push([s * az, -ax + i * (2 * ax / 5)]);          // [x mundo, z mundo]
  for (let j = 1; j < 12; j++) for (const s of [-1, 1]) col.push([-az + j * (2 * az / 12), s * ax]);
  for (const [dx, dz] of col) { B.parte(ringR, VERMELHO, L.x + dx, top - .42, L.z + dz); B.parte(ringB, AZUL, L.x + dx, top - .12, L.z + dz); }
  // portas de madeira com verga dourada, nas duas pontas da cela
  const xd = (Dl - 7.4) / 2 + .06;
  for (const s of [-1, 1]) { B.box(L.x + s * xd, y0 + y, L.z, .1, ch * .55, 2.6, 0, MADEIRA); B.box(L.x + s * xd, y0 + y + ch * .55, L.z, .12, .12, 2.8, 0, OURO); }
}

/* ---------- altares: guirlanda de folhas e flores (toro achatado) na frente do bloco de mármore ---------- */
function guirlandas(B) {
  const altar = (x, z, topo, w, ry) => {
    const r = w * .5, c = Math.cos(ry), s = Math.sin(ry);
    B.parte(new THREE.TorusGeometry(r, .07, 6, 20), 0x5f7a3a, x, topo - .5, z, { rx: Math.PI / 2, sy: .4 });
    for (let i = 0; i < 8; i++) B.parte(new THREE.SphereGeometry(.06, 5, 4), 0xe8c35a, x + Math.cos(i * .8) * r, topo - .45, z + Math.sin(i * .8) * r * .4);
  };
  const zs = LOC.zeus_stoa, ax = zs.x + FP.zeus_stoa.width / 2 + 3.2;
  altar(ax, zs.z, groundY(ax, zs.z) + 1.3 + .5, 2.6, 0);                     // Zeus Libertador
}

/* ---------- a batalha de Maratona: dois quadros pintados na parede do fundo da Stoa Pintada ---------- */
function maratona(scene) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 310; const c = cv.getContext('2d');
  const ceu = c.createLinearGradient(0, 0, 0, 310); ceu.addColorStop(0, '#8fb3c9'); ceu.addColorStop(.55, '#d9c9a0'); ceu.addColorStop(1, '#a88a58');
  c.fillStyle = ceu; c.fillRect(0, 0, 512, 310);
  c.fillStyle = '#4f86a8'; c.fillRect(380, 150, 132, 60);                                          // o mar, com os navios persas
  for (let i = 0; i < 3; i++) { c.fillStyle = '#4a2e1c'; c.beginPath(); c.moveTo(390 + i * 40, 170); c.lineTo(425 + i * 40, 170); c.lineTo(420 + i * 40, 180); c.lineTo(395 + i * 40, 180); c.fill(); c.fillRect(406 + i * 40, 140, 3, 30); }
  // guerreiros: gregos de vermelho (à esquerda), persas de azul (à direita); corpo, cabeça, escudo ou arco
  const guerreiro = (x, y, cor, grego) => {
    c.fillStyle = cor; c.strokeStyle = '#1b130e'; c.lineWidth = 4;
    c.beginPath(); c.arc(x, y - 92, 12, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 16, y - 78); c.lineTo(x + 16, y - 78); c.lineTo(x + 22, y - 20); c.lineTo(x - 22, y - 20); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 10, y - 20); c.lineTo(x - 16, y + 14); c.moveTo(x + 10, y - 20); c.lineTo(x + 18, y + 14); c.stroke();
    if (grego) { c.fillStyle = '#d9a93c'; c.beginPath(); c.arc(x - 24, y - 52, 17, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 20, y - 70); c.lineTo(x + 36, y - 120); c.stroke(); }
    else { c.beginPath(); c.arc(x + 26, y - 56, 26, -1.2, 1.2); c.stroke(); }
  };
  [[60, 1], [130, 1], [200, 1], [270, 0], [330, 0], [390, 0]].forEach(([x, g], i) => guerreiro(x, 280 - (i % 2) * 14, g ? '#9e2f25' : '#2f4a6a', g));
  c.strokeStyle = '#5a3a2a'; c.lineWidth = 10; c.strokeRect(5, 5, 502, 300);
  // D-060: o quadro ficava em z −68, atrás da parede do fundo do modelo (face interna em z −65,1), e não aparecia. Agora fica encostado
  // na face interna, abaixo da viga da colunata (a parede só é vista até ~4,3 u), no fim da parede leste, como o último dos quatro
  // quadros que Pausânias (1.15) descreve; os outros três (Énoe, Amazonas, Troia) estão em agora-marcos.js.
  const tex = new THREE.CanvasTexture(cv), mat = new THREE.MeshLambertMaterial({ map: tex }), geo = new THREE.PlaneGeometry(5, 3);
  const L = LOC.painted_stoa, y = groundY(L.x, L.z) + 2.7;
  const p = new THREE.Mesh(geo, mat); p.position.set(L.x + 8, y, PAREDE_POIKILE); scene.add(p);
  pinturaPoikile(p, 'maratona');
}
export const PAREDE_POIKILE = -64.98;   // face interna da parede do fundo do Pórtico Pintado (medida no modelo do 0 A.D., D-060)

/* ---------- fumaça do incenso no altar dos Doze Deuses (o de Zeus só acende com a oferenda, que não está no protótipo) ---------- */
function fumacaDoAltar(scene) {
  const a = LOC.altar, y = groundY(a.x, a.z);
  // fio de fumaça: bolinhas cada vez maiores e mais claras, serpenteando para cima
  const bola = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ color: 0xe6e9ec, transparent: true, opacity: .34 - i * .03, depthWrite: false }));
    m.scale.set(.035 + i * .012, .09 + i * .012, .035 + i * .012);
    m.position.set(a.x + .12 + Math.sin(i * 1.1) * .02 * i, y + 1.0 + i * .16, a.z + .42 + Math.cos(i * .9) * .012 * i);
    scene.add(m);
  }
}
