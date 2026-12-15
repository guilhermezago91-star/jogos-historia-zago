// Família e trabalhadores da Casa de Nikos, como no Nikos original (index.html, "mulheres e crianças dentro da casa"):
// a mãe tecendo, a avó fiando, a filha no 2º tear, duas crianças com astrágalos, o menino com o pião,
// uma escravizada moendo trigo e uma mulher cozinhando. Coordenadas locais da casa (iguais às do original).
// Cada pessoa pode ter uma `tarefa(t)` que mexe nos braços (tecer, fiar...); o corpo animado vem de personagens/animado.js.
import { addCirc, addOBB } from './colisao.js';
import { Batch } from './geometria.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const MADEIRA = 0x9c7a58, PEDRA = 0xc8bba2;
const Y = .2;   // altura dos pés, como no original (crianças e moleira: ajustadas ao piso desta casa, .18 nos cômodos e .24 no pátio)

export function texPano(base, faixa) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const c = cv.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, 256, 160); c.globalAlpha = .18; c.fillStyle = '#000';
  for (let x = 0; x < 256; x += 3) c.fillRect(x, 0, 1, 160);
  for (let y = 0; y < 160; y += 3) c.fillRect(0, y, 256, 1);
  c.globalAlpha = 1; c.fillStyle = faixa; c.fillRect(0, 24, 256, 10); c.fillRect(0, 64, 256, 4); c.strokeStyle = faixa; c.lineWidth = 4; c.beginPath();
  for (let x = 0; x < 256; x += 24) { c.moveTo(x, 52); c.lineTo(x + 18, 52); c.lineTo(x + 18, 40); c.lineTo(x + 6, 40); c.lineTo(x + 6, 48); c.lineTo(x + 12, 48); }
  c.stroke(); return new THREE.CanvasTexture(cv);
}

export const FAMILIA = [];   // {id, f}: mãe, avó, filha, 2 crianças, menino, escravizada, cozinheira

export function construirFamilia(g, CX, CZ) {
  const B = new Batch();
  // ---------- teares (peças fixas numa malha só; o pano pronto tem textura) ----------
  const tear = (cx, cz, rot, base, faixa) => {
    const c = Math.cos(rot), s = Math.sin(rot), P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const caixa = (lx, y0, lz, w, h, d, hex) => { const [x, z] = P(lx, lz); B.box(x, Y + y0, z, w, h, d, rot, hex); };
    for (const x of [-1.05, 1.05]) caixa(x, 0, 0, .13, 2.7, .13, MADEIRA);
    caixa(0, 2.7, -.1, 2.5, .16, .16, MADEIRA);      // travessa de cima, onde o tecido é enrolado
    caixa(0, 1.275, .02, 2.1, .05, .05, MADEIRA);    // vara dos liços
    for (let i = 0; i < 34; i++) caixa(-.98 + i * .06, .55, 0, .008, .95, .008, 0xe8dcc0);   // fios esticados
    for (let i = 0; i < 12; i++) { const [x, z] = P(-.95 + i * .173, .02); B.parte(new THREE.CylinderGeometry(.06, .08, .16, 8), 0x9a5a3a, x, Y + .5 + (i % 2) * .06, z); }
    const [px, pz] = P(0, -.05);
    const pano = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, .04), new THREE.MeshStandardMaterial({ map: texPano(base, faixa), roughness: .95 }));
    pano.position.set(px, Y + 2.1 - .1, pz); pano.rotation.y = rot; g.add(pano);
    addOBB(CX + cx, CZ + cz, 1.1, .2, rot, 'tear');
  };
  tear(-5.75, 1.6, 0, '#e9dcc0', '#8c3b2a');
  tear(-8.2, -1.6, Math.PI / 2, '#c9b48a', '#2f4a6a');
  // cesto de lã, banco e roca da avó, mó da escravizada, astrágalos e pião
  B.parte(new THREE.CylinderGeometry(.32, .26, .3, 14), MADEIRA, -4.3, .35, 2.6);
  for (let i = 0; i < 5; i++) B.parte(new THREE.SphereGeometry(.11, 8, 6), 0xf1ead8, -4.3 + Math.cos(i * 1.3) * .13, .55, 2.6 + Math.sin(i * 1.3) * .13);
  B.box(-7.0, .2, -2.6, .45, .42, .45, 0, MADEIRA);                       // banco da avó
  B.box(-6.75, .4, -2.35, .03, .7, .03, 0, MADEIRA);                      // roca (haste)
  B.parte(new THREE.SphereGeometry(.1, 8, 6), 0xf1ead8, -6.86, 1.86, -2.35);   // chumaço de lã
  B.parte(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-6.78, 1.87, -2.35), new THREE.Vector3(-6.6, 1.42, -2.34), new THREE.Vector3(-6.55, .88, -2.3)]), 14, .009, 4, false), 0xe9e1c9, 0, 0, 0);
  B.box(4.9, .21, 5.0, .9, .18, .5, 0, PEDRA); B.box(4.9, .39, 5.0, .35, .1, .3, 0, PEDRA);   // mó
  for (let i = 0; i < 5; i++) B.box(1.0 + Math.cos(i * 1.7) * .22, .23, 2.4 + Math.sin(i * 1.7) * .18, .06, .04, .04, 0, 0xf4efe2);   // astrágalos
  B.parte(new THREE.ConeGeometry(.07, .12, 10).rotateX(Math.PI), 0xb4643c, 3.1, .27, -2.0);   // pião
  g.add(B.mesh());
  addCirc(CX - 7, CZ - 2.6, .45, 'banco'); addCirc(CX + 4.6, CZ + 5, .6, 'mo');
  const fio = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.78, 1.87, -2.35),
    new THREE.Vector3(-6.6, 1.42, -2.34),
    new THREE.Vector3(-6.55, .88, -2.3)
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(fio, 14, .009, 4, false), lam(0xe9e1c9)));
  const fuso = new THREE.Mesh(new THREE.BoxGeometry(.025, .35, .025), lam(MADEIRA)); fuso.position.set(-6.55, .8, -2.3); g.add(fuso);
  const verticilo = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .04, 12), lam(0xb4643c)); verticilo.position.set(-6.55, .7, -2.3); g.add(verticilo);

  // ---------- pessoas ----------
  const por = (id, o, x, z, rot, { esc = 1, y = Y, colisor = .32, sentada, ajoelhada } = {}) => {
    const f = criarFigura(o);
    if (sentada) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); }
    if (ajoelhada) { f.kneel = true; f.legs.forEach(l => { l.visible = false; }); }
    f.g.position.set(x, y, z); f.g.rotation.y = rot; f.g.scale.setScalar(esc); g.add(f.g);
    if (colisor) addCirc(CX + x, CZ + z, colisor, 'familia');
    f.x = CX + x; f.z = CZ + z; registrarNpc(f); FAMILIA.push({ id, f });
    return f;
  };
  const mae = por('mae', { dress: true, tunic: 0x985c44, veil: 0xcfc0a0 }, -5.75, .95, 0);
  mae.tarefa = t => { mae.arms[0].rotation.x = -1.25 + Math.sin(t * 2.9) * .45; mae.arms[1].rotation.x = -1.35 + Math.cos(t * 2.9) * .43; };
  const avo = por('avo-fiando', { dress: true, tunic: 0x58627a, veil: 0x8c6c4e, hair: 0x9a948a }, -7.0, -2.6, Math.PI * .25, { y: .75 - .72, sentada: true, colisor: 0 });
  avo.tarefa = t => {
    avo.arms[0].rotation.x = -1.15 + Math.sin(t * 3.3) * .28; avo.arms[1].rotation.x = -.95 + Math.cos(t * 3.3) * .32;
    fuso.rotation.y = verticilo.rotation.y = t * 5;
  };
  const filha = por('filha', { dress: true, tunic: 0xcfc0a0, hair: 0x3a2a1c }, -7.5, -1.6, -Math.PI / 2, { esc: .74 });
  filha.tarefa = t => { filha.arms[0].rotation.x = -1.25 + Math.sin(t * 2.5 + 1) * .3; filha.arms[1].rotation.x = -1.3 + Math.cos(t * 2.5 + 1) * .3; };
  for (const [x, z, r] of [[.6, 2.85, Math.PI], [1.6, 2.3, -Math.PI * .6]]) {
    const k = por('crianca', { tunic: x < 1 ? 0xe4dac4 : 0xb99a68, short: true, hair: 0x2e2018 }, x, z, r, { esc: .66, y: .04, colisor: .3, ajoelhada: true });
    k.gesture = x * 3;
  }
  por('menino', { tunic: 0x76764f, short: true }, 2.8, -2.4, -.6, { esc: .6 });
  const moleira = por('escravizada', { dress: true, tunic: 0x8a7a62, veil: 0x7a6a52 }, 4.3, 5.0, Math.PI * .5, { y: 0, sentada: true, colisor: 0 });
  moleira.tarefa = () => { moleira.arms[0].rotation.x = -1.0; moleira.arms[1].rotation.x = -1.0; };
  const cozinheira = por('cozinheira', { dress: true, tunic: 0x76764f, veil: 0xb99a68 }, 5.4, -5.2, Math.PI);
  cozinheira.tarefa = () => { cozinheira.arms[1].rotation.x = -1.2; };
  return FAMILIA;
}
