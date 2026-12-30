// Marcos e pequenos monumentos da Ágora em 415 a.C. (D-060, etapa 3 do pacote Ágora/Teatro/Acrópole).
// Nada muda na Planta C: são peças pequenas em pontos livres (medidos no jogo), fora dos cartões, das conversas, das vias e das entradas.
//   - Pórtico Pintado: os outros três quadros de Pausânias (1.15) — Énoe, Amazonas, Troia — e três escudos de bronze tomados
//     dos espartanos em Esfactéria (425 a.C.; Tucídides IV, 38; um deles foi achado na Ágora). A data em que os escudos foram
//     pendurados não é conhecida: hipótese plausível. Maratona fica em agora-ornatos.js.
//   - Altar de Afrodite Urânia, a oeste do Pórtico Pintado (Pausânias 1.14.7; altar achado em 1981).
//   - Dois marcos (horoi) a mais: no canto sudoeste, perto da Tólos (onde um deles foi achado no lugar), e no acesso noroeste.
//   - Estelas de pedra com leis e decretos diante da Estoa Real e do Bouleutério.
//   - Grande Dreno: lajes que cobrem o canal no lado oeste da praça, de sul a norte, com dois trechos abertos (sem colisão).
//   - Plátanos de sombra (Plutarco, Címon 13: Címon mandou plantá-los na Ágora; fonte tardia), poucos e nas bordas.
// Tudo em caixas, cilindros e texturas de canvas, numa malha por material (poucas chamadas de desenho).
import { LOC } from './planta.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { ARVORES_NOVAS, carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';
import { texEstela } from './acropole-vida.js';
import { PAREDE_POIKILE } from './agora-ornatos.js';
import { arteEstoaPintada, pinturaPoikile } from './estoa-pintada.js';

const PEDRA = 0xd8cfb8, MARMORE = 0xece4d0, BRONZE = 0x9a7038;

export function construirMarcos(scene) {
  const B = new Batch();
  const arte = arteEstoaPintada(scene), escudos = new Batch();
  quadros(arte, escudos);
  arte.add(escudos.mesh());
  afrodite(B);
  marcos(scene, B);
  estelas(scene, B);
  dreno(B);
  platanos(scene, B);
  scene.add(B.mesh());
}

/* ---------- Pórtico Pintado: Énoe, Amazonas e Troia (Maratona é o quarto), escudos de Esfactéria ---------- */
function quadro(scene, tema, x, y, w, h, desenhar) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = Math.round(320 * h / w); const c = cv.getContext('2d');
  const ceu = c.createLinearGradient(0, 0, 0, cv.height); ceu.addColorStop(0, '#8fb3c9'); ceu.addColorStop(.6, '#d9c9a0'); ceu.addColorStop(1, '#a88a58');
  c.fillStyle = ceu; c.fillRect(0, 0, cv.width, cv.height);
  desenhar(c, cv.width, cv.height);
  c.strokeStyle = '#5a3a2a'; c.lineWidth = 8; c.strokeRect(4, 4, cv.width - 8, cv.height - 8);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) }));
  p.position.set(x, y, PAREDE_POIKILE); scene.add(p); pinturaPoikile(p, tema);
}
// figura no estilo do quadro de Maratona: cabeça, corpo, pernas; escudo redondo (hoplita), meia-lua (amazona) ou nenhum
function figura(c, x, y, cor, escudo, s = .7) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = cor; c.strokeStyle = '#1b130e'; c.lineWidth = 4;
  c.beginPath(); c.arc(0, -92, 12, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-16, -78); c.lineTo(16, -78); c.lineTo(22, -20); c.lineTo(-22, -20); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-10, -20); c.lineTo(-16, 14); c.moveTo(10, -20); c.lineTo(18, 14); c.stroke();
  c.beginPath(); c.moveTo(20, -70); c.lineTo(36, -120); c.stroke();   // lança
  if (escudo === 'redondo') { c.fillStyle = '#d9a93c'; c.beginPath(); c.arc(-24, -52, 17, 0, 7); c.fill(); c.stroke(); }
  if (escudo === 'lua') { c.fillStyle = '#e9e1cf'; c.beginPath(); c.arc(-24, -52, 17, .4, Math.PI * 2 - .4); c.lineTo(-24, -52); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
function cavalo(c, x, y, cor) {
  c.fillStyle = cor; c.strokeStyle = '#1b130e'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x, y - 34, 30, 13, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + 24, y - 40); c.lineTo(x + 40, y - 64); c.lineTo(x + 48, y - 58); c.lineTo(x + 32, y - 34); c.fill(); c.stroke();
  c.beginPath(); for (const dx of [-20, -10, 14, 22]) { c.moveTo(x + dx, y - 26); c.lineTo(x + dx + (dx < 0 ? -4 : 4), y); } c.stroke();
}
function quadros(scene, B) {
  const L = LOC.painted_stoa, y0 = groundY(L.x, L.z);
  // Énoe: atenienses (vermelho) e espartanos (ocre) em duas filas de hoplitas, em campo aberto
    quadro(scene, 'enoe', L.x - 6.6, y0 + 2.5, 3.6, 2.4, (c, W, H) => {
    c.fillStyle = '#8a7a4a'; c.fillRect(0, H * .78, W, H * .22);
    [30, 75, 120].forEach(x => figura(c, x, H - 18, '#9e2f25', 'redondo'));
    [200, 245, 290].forEach(x => figura(c, x, H - 18, '#b8862e', 'redondo'));
  });
  // Amazonas: os atenienses de Teseu contra as amazonas, a cavalo e a pé, com escudos em meia-lua
    quadro(scene, 'amazonas', L.x - 3, y0 + 2.5, 3, 2.4, (c, W, H) => {
    c.fillStyle = '#8a7a4a'; c.fillRect(0, H * .8, W, H * .2);
    figura(c, 45, H - 18, '#9e2f25', 'redondo'); figura(c, 100, H - 22, '#9e2f25', 'redondo');
    cavalo(c, 200, H - 14, '#e9e1cf'); figura(c, 195, H - 52, '#2f6a5a', 'lua', .55); figura(c, 275, H - 18, '#2f6a5a', 'lua');
  });
  // Troia tomada: as muralhas com torres e os reis gregos reunidos depois da vitória
    quadro(scene, 'troia', L.x + 3.1, y0 + 2.5, 3.2, 2.4, (c, W, H) => {
    c.fillStyle = '#c9b48a'; c.strokeStyle = '#5a4a3a'; c.lineWidth = 3;
    c.fillRect(150, 40, 170, H - 70); c.strokeRect(150, 40, 170, H - 70);
    for (const tx of [150, 230, 300]) { c.fillRect(tx - 10, 20, 34, H - 50); c.strokeRect(tx - 10, 20, 34, H - 50); }
    c.fillStyle = '#c8703f'; c.beginPath(); c.moveTo(200, 70); c.lineTo(212, 40); c.lineTo(224, 70); c.fill();   // fogo na cidade
    [40, 90, 135].forEach((x, i) => figura(c, x, H - 18, ['#9e2f25', '#58627a', '#76764f'][i], i === 1 ? null : 'redondo'));
  });
  // escudos de bronze de Esfactéria, pregados na parede entre os quadros e a ponta oeste
  const esc = new THREE.CylinderGeometry(.42, .42, .06, 18), aro = new THREE.TorusGeometry(.42, .04, 6, 18);
  for (const [x, y] of [[L.x - 8.92, y0 + 1.7], [L.x - 8.92, y0 + 3.2], [L.x + 11.4, y0 + 2.5]]) {
    B.parte(esc, BRONZE, x, y, PAREDE_POIKILE + .04, { rx: Math.PI / 2 });
    B.parte(aro, 0x7a5a2a, x, y, PAREDE_POIKILE + .08);
  }
}

/* ---------- Altar de Afrodite Urânia: altar de mármore com degrau, guirlanda e uma oferenda (bolo e flores) ---------- */
function afrodite(B) {
  const x = -31, z = -69, y = groundY(x, z);
  B.box(x, y, z, 2.0, .2, 1.3, 0, PEDRA);
  B.box(x, y + .2, z, 1.6, .85, .9, 0, MARMORE);
  B.box(x, y + 1.05, z, 1.75, .12, 1.05, 0, MARMORE);
  B.parte(new THREE.TorusGeometry(.5, .06, 6, 18), 0x5f7a3a, x, y + .7, z + .46, { sy: .45 });
  for (let i = 0; i < 6; i++) B.parte(new THREE.SphereGeometry(.06, 5, 4), [0xe8a0a8, 0xe8c35a][i % 2], x - .4 + i * .16, y + 1.22, z + (i % 2 ? .2 : -.15));
  B.parte(new THREE.CylinderGeometry(.16, .16, .08, 10), 0xca9a58, x + .35, y + 1.21, z);
  addOBB(x, z, 1.0, .65, 0, 'altar-afrodite');
}

/* ---------- marcos de limite (horoi): pedra baixa com a inscrição ΗΟΡΟΣ ΕΙΜΙ ΤΕΣ ΑΓΟΡΑΣ ("sou o limite da ágora") ---------- */
export function texHoros() {   // a inscrição corre no alto e desce pelo lado direito, como na prancha (D-101)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#efe6d4'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#5a3a2a'; c.font = 'bold 19px serif';
  c.fillText('ΗΟΡΟΣ ΕΙΜΙ', 6, 30, 116);
  c.textAlign = 'center'; [...'ΤΕΣΑΓΟΡΑΣ'].forEach((t, i) => c.fillText(t, 108, 56 + i * 21));
  return new THREE.CanvasTexture(cv);
}
function marcos(scene, B) {
  const mat = new THREE.MeshStandardMaterial({ map: texHoros() }), geo = new THREE.PlaneGeometry(.45, .95);
  for (const [x, z, ry] of [[-72.5, 9.5, Math.PI / 2], [-58, -72, Math.PI / 4], [-56.3, -9, Math.PI / 2], [-56.3, 4, Math.PI / 2]]) {   // virados para quem entra na praça
    const y = groundY(x, z);
    B.box(x, y, z, .55, 1.2, .5, ry, PEDRA);
    const p = new THREE.Mesh(geo, mat); p.position.set(x + Math.sin(ry) * .26, y + .7, z + Math.cos(ry) * .26); p.rotation.y = ry; scene.add(p);
    addCirc(x, z, .4, 'horos');
  }
  // a mesma inscrição no marco do sul da praça (a pedra é de agora.js)
  { const L = LOC.horos, p = new THREE.Mesh(geo, mat); p.position.set(L.x, groundY(L.x, L.z) + .68, L.z + .285); scene.add(p); }
  // perirrantério (bacia de água para se purificar) na entrada noroeste, junto das hermas (prancha, D-101)
  const bx = -57.5, bz = -77, y = groundY(bx, bz), pedra = new THREE.MeshStandardMaterial({ color: 0xf1eadc, roughness: .6, side: THREE.DoubleSide });
  B.parte(new THREE.CylinderGeometry(.13, .18, .9, 12), 0xbfb7a3, bx, y + .45, bz);
  const perfil = [[0, 0], [.2, 0], [.36, .07], [.48, .21], [.52, .25], [.47, .25], [.33, .1], [0, .07]].map(([r, h]) => new THREE.Vector2(r, h));
  const bacia = new THREE.Mesh(new THREE.LatheGeometry(perfil, 24), pedra); bacia.position.set(bx, y + .88, bz); scene.add(bacia);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(.46, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6fb4d6, emissive: 0x1a3a50, roughness: .3 }));
  agua.position.set(bx, y + 1.09, bz); scene.add(agua);
  addCirc(bx, bz, .52, 'horos-bacia');
}

/* ---------- estelas com leis e decretos diante da Estoa Real (leis) e do Bouleutério (decretos do Conselho) ---------- */
function estelas(scene, B) {
  const tex = texEstela(), m = new THREE.MeshLambertMaterial({ map: tex }), lado = new THREE.MeshLambertMaterial({ color: 0xe0d6c0 });
  for (const [x, z, r] of [[-79, -59.5, .08], [-76.5, -59.7, -.06], [-58.6, -31, .1], [-57.2, -31.4, -.05]]) {
    const y = groundY(x, z);
    B.box(x, y, z, .9, .25, .5, r, 0xc9bfa5);
    const s = new THREE.Mesh(new THREE.BoxGeometry(.62, 1.9, .14), [m, m, lado, lado, m, m]);
    s.position.set(x, y + .25 + .95, z); s.rotation.y = r; scene.add(s);
    B.parte(new THREE.ConeGeometry(.46, .3, 4, 1), 0xe0d6c0, x, y + 2.3, z, { ry: Math.PI / 4 + r, sz: .35 });
    addCirc(x, z, .45, 'estela');
  }
}

/* ---------- Grande Dreno: lajes sobre o canal, de sul a norte, a leste dos prédios públicos (piso: não bloqueia) ---------- */
function dreno(B) {
  const x = -54.9, abertos = [[-36, -33.4], [0, 2.6]];   // dois trechos sem tampa: o canal de pedra aparece
  for (let z = 3.4; z > -59; z -= 1.25) {
    const y = groundY(x, z);
    if (abertos.some(([a, b]) => z > a && z < b)) {
      B.box(x, y, z, 1.0, .03, 1.25, 0, 0x4a4238);                         // fundo escuro do canal
      for (const s of [-1, 1]) B.box(x + s * .45, y, z, .12, .1, 1.25, 0, 0xb8ad94);   // paredes de pedra
    } else B.box(x, y, z, 1.0, .05, 1.1, 0, (Math.round(z) % 3) ? 0xb8ad94 : 0xa89e86);
  }
}

/* ---------- plátanos de sombra nas bordas (tronco claro, copa larga) ----------
   Plátanos são árvores altas: a copa começa a ~5,9 u, acima da câmera do jogo (1,55 + 9 · sen 0,42 ≈ 5,2 u), que passa por baixo
   dela sem tapar Nikos. As copas também entram nos OCLUSORES, para quando a câmera sobe com o mouse (como nos prédios).
   Nenhum plátano no caminho sul (Heliaia → Pnyx): lá a copa tapava a tela de quem passa (testado). */
function platanos(scene, B) {
  const locais = [[13.5, -53, 0], [12.5, -44, 1], [-36, -72, 2]];
  if (ARVORES_NOVAS) {   // D-195: árvore com galhos e folhas; uma copa simples e invisível continua avisando a câmera
    // sob a luz do jogo a textura escurece demais: clareia a cor e um pouco da sombra, sem perder o desenho das folhas
    const clarear = g => g.traverse(m => { if (m.isMesh) { m.material.color.setRGB(1.35, 1.2, 1.35); m.material.emissiveMap = m.material.map; m.material.emissive.setHex(0x2e2e2c); } });
    const O = new Batch();
    for (const [x, z] of locais) { O.parte(new THREE.IcosahedronGeometry(1, 1), 0xffffff, x, groundY(x, z) + 8.1, z, { sx: 2.9, sy: 1.7, sz: 2.9 }); addCirc(x, z, .35, 'platano'); }
    const oc = O.mesh(); oc.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); oc.castShadow = oc.receiveShadow = false; scene.add(oc); OCLUSORES.push(oc);
    carregarGLBLocal('modelos/flora/platano-alto.glb').then(gl => { clarear(gl.scene); plantar(scene, gl, locais.map(([x, z, k]) => [x, z, 1 + k * .03, k * 2.1, groundY(x, z)]), 10.4, 0); }).catch(e => console.warn('Plátanos da Ágora não carregados:', e && e.message));
    return;
  }
  const copa = new THREE.IcosahedronGeometry(1, 1), C = new Batch();
  for (const [x, z, k] of locais) {
    const y = groundY(x, z);
    B.parte(new THREE.CylinderGeometry(.24, .36, 6.2, 8), 0xa89c82, x, y + 3.1, z);
    const v = [0x6f8a45, 0x7a9450, 0x627d3c];
    C.parte(copa, v[k % 3], x, y + 7, z, { sx: 2.4, sy: 1.1, sz: 2.3 });
    C.parte(copa, v[(k + 1) % 3], x + 1, y + 7.5, z - .6, { sx: 1.5, sy: 1, sz: 1.5 });
    C.parte(copa, v[(k + 2) % 3], x - .9, y + 7.4, z + .8, { sx: 1.4, sy: 1, sz: 1.4 });
    addCirc(x, z, .35, 'platano');
  }
  const m = C.mesh(); scene.add(m); OCLUSORES.push(m);
}
