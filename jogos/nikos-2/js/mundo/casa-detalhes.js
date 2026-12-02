// Casa de Nikos: o que o Nikos 1.0 tinha e a casa modular ainda não (Fase 8.1, Cerâmico): cesto de azeitonas e azeitonas na mesa, cortes no pão,
// vasinho na mesa, lamparina da cozinha, esteira de fibra e banquinhos no pátio; e a mesa baixa do jantar (RODADA 4 do original) com a mãe,
// a irmã e o avô sentados, que só aparecem na cena do jantar. Coordenadas locais da casa (iguais às do original: x leste, z sul, y do piso).
import { addCirc } from './colisao.js';
import { ceramicaPintada } from './ceramica-pintada.js';
import { carregarEmbutido, colocarPeca } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const tecidos = [];
let chamaPatio;
const MADEIRA = 0x9c7a58, BARRO = 0xb4643c, PECA = 'gregos/classical-pottery-set.glb';
export const JANTAR = { g: null, familia: {}, ativo: false, mesa: [5.5, .2], chama: null, brilho: null };

function brilho() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,176,1)'); gr.addColorStop(1, 'rgba(255,240,176,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function detalhesDaCasa(g, CX, CZ) {
  const add = (geo, cor, x, y, z, pai = g) => { const m = new THREE.Mesh(geo, typeof cor === 'number' ? lam(cor) : cor); m.position.set(x, y, z); pai.add(m); return m; };
  const caixa = (w, h, d, cor, x, y, z, pai = g) => add(new THREE.BoxGeometry(w, h, d), cor, x, y, z, pai);
  // Texturas originais do pátio e do tapete, com o piso existente como reserva.
  for (const [arquivo, w, h, x, z, giro, repeticao] of [
    ['calcada.png', 8.1, 4.9, 2.3, 0, 0, 2],
    ['tecido.png', 2.1, 1.15, .1, -2.3, .16, 1]
  ]) {
    carregarEmbutido('texturas/' + arquivo).then(url => {
      new THREE.TextureLoader().load(url, textura => {
        textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
        textura.repeat.set(repeticao, repeticao);
        const tapete = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textura, side: THREE.DoubleSide }));
        tapete.rotation.set(-Math.PI / 2, 0, giro);
        tapete.position.set(x, arquivo === 'calcada.png' ? .306 : .314, z);
        g.add(tapete);
      }, undefined, e => console.warn('Textura da casa:', arquivo, e));
    }).catch(e => console.warn('Textura da casa:', arquivo, e.message));
  }
  // despensa: cesto de azeitonas ao lado das ânforas
  add(new THREE.CylinderGeometry(.46, .37, .29, 14), MADEIRA, 6.4, .44, 4.65);
  for (let i = 0; i < 12; i++) { const a = i * 2.399, r = .12 + .22 * (i % 3) / 2; add(new THREE.SphereGeometry(.12, 8, 6), i % 3 === 0 ? 0x48492b : 0x697438, 6.4 + Math.cos(a) * r, .64 + (i % 2) * .09, 4.65 + Math.sin(a) * r); }
  // mesa do pátio: sete azeitonas no prato, cortes na crosta do pão e o vasinho de figuras negras
  for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; add(new THREE.SphereGeometry(.105, 8, 6), 0x616637, 3.97 + Math.cos(a) * .25, 1.27, -1.52 + Math.sin(a) * .25); }
  for (const dz of [-.10, .07]) caixa(.28, .015, .025, 0x9d6a34, 4.83, 1.391, -1.55 + dz).rotation.y = .15;
  const vasinho = add(new THREE.LatheGeometry([[0, 0], [.1, .01], [.17, .1], [.17, .22], [.1, .33], [.07, .4], [.1, .45]].map(([r, h]) => new THREE.Vector2(r, h)), 12), ceramicaPintada(true), 5.22, 1.105, -1.34); vasinho.scale.setScalar(.9);
  // lamparina de azeite na cozinha (sem luz de ponto: o dia e a noite ainda não foram migrados)
  add(new THREE.CylinderGeometry(.27, .38, .13, 16), BARRO, 5.6, 1.15, -6.25); add(new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffad40 }), 5.68, 1.32, -6.25);
  // pátio: esteira de fibras vegetais e dois banquinhos
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#c7aa76'; c.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 5) { c.fillStyle = x % 2 ? '#a38b5d' : '#dbbf86'; c.fillRect(x, 0, 2, 128); }
  for (let y = 0; y < 128; y += 6) { c.fillStyle = 'rgba(68,48,25,.20)'; c.fillRect(0, y, 128, 1); }
  const esteira = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 1, side: THREE.DoubleSide }));
  esteira.rotation.x = -Math.PI / 2; esteira.rotation.z = .12; esteira.position.set(2.8, .32, 2.7); g.add(esteira);
  for (const x of [-1.1, 1.0]) { caixa(.8, .11, .6, MADEIRA, x, .44 + .0, -2.7); for (const dx of [-.25, .25]) caixa(.1, .37, .12, MADEIRA, x + dx, .22, -2.7); }
  add(new THREE.CylinderGeometry(.24, .27, .09, 14), BARRO, 2.2, .38, -1);
  chamaPatio = add(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffbe65 }), 2.2, .52, -1);
  const reflexo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), depthWrite: false, transparent: true, opacity: .55 }));
  reflexo.position.copy(chamaPatio.position);
  reflexo.scale.set(.6, .6, 1);
  g.add(reflexo);
  for (let i = 0; i < 2; i++) {
    const tecido = add(new THREE.PlaneGeometry(i ? .73 : .83, i ? 1.08 : 1.18, 14, 8), new THREE.MeshStandardMaterial({ color: i ? 0x995747 : 0xcbb48a, side: THREE.DoubleSide }), -1.45 + i * .85, 2.04, 1.5);
    const v = tecido.geometry.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const queda = .52 - v.getY(j);
      v.setZ(j, Math.sin(v.getX(j) * 24) * .055 * Math.max(0, queda));
    }
    tecido.geometry.computeVertexNormals();
    tecidos.push(tecido);
  }
  caixa(1.8, .045, .045, -1, 2.61, 1.5, MADEIRA);  // varal
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    caixa(.11, .85, .11, 5.8 + Math.cos(a) * .47, .55, -4.6 + Math.sin(a) * .47, MADEIRA).rotation.z = .1 * Math.sin(a);
  }
  add(new THREE.CylinderGeometry(.55, .35, .32, 14), BARRO, 5.8, 1.03, -4.6);
  for (let i = 0; i < 6; i++) {
    const pote = add(new THREE.SphereGeometry(.24, 10, 8), BARRO, 4.6 + i % 3 * .43, .37, 5.5 + Math.floor(i / 3) * .54);
    pote.scale.set(.75, 1.25, .75);
  }
  add(new THREE.CylinderGeometry(.35, .45, .44, 14), BARRO, 1.3, .55, 5.35);
  caixa(.08, 1.65, .08, 1.3, 1.22, 5.35, MADEIRA);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399, r = .25 + (.4 * i % 5) / 6;
    const folha = add(new THREE.SphereGeometry(.34, 8, 6), i % 2 ? 0x596b43 : 0x7c8b51, 1.3 + Math.cos(a) * r, 2 + Math.sin(i) * .22, 5.35 + Math.sin(a) * r);
    folha.scale.set(1, .55, .65);
  }
  jantar(g, CX, CZ, add, caixa);
}

/* ---------- a mesa baixa do jantar, no pátio (RODADA 4 do original); a família sentada só aparece na cena ---------- */
function jantar(g, CX, CZ, add, caixa) {
  const [mx, mz] = JANTAR.mesa, d = new THREE.Group(); d.position.set(mx, .25, mz); g.add(d); JANTAR.g = d;
  add(new THREE.CylinderGeometry(.75, .75, .07, 20), MADEIRA, 0, .5, 0, d);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; caixa(.07, .47, .07, MADEIRA, Math.cos(a) * .5, .24, Math.sin(a) * .5, d); }
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) {
    const x = Math.sin(a) * 1.25, z = Math.cos(a) * 1.25;
    add(new THREE.CylinderGeometry(.22, .2, .08, 12), MADEIRA, x, .42, z, d); for (const k of [-1, 1]) caixa(.05, .4, .05, MADEIRA, x + k * .13, .2, z, d);
  }
  // comida: pães, queijo, cebolas, tigela de lentilhas, azeitonas, figos; lamparina no meio e um krater no chão
  const peca = (arq, no, x, y, z, s, rot = 0) => colocarPeca(arq, no, d, { x, y, z, s, rot });
  peca('comida/loaf-round.glb', null, .25, .54, -.2, .32); peca('comida/loaf-round.glb', null, .05, .54, -.35, .26, 1);
  peca('comida/cheese.glb', null, -.35, .54, .2, .3);
  peca('comida/onion.glb', null, -.15, .54, .42, .24); peca('comida/onion.glb', null, -.02, .54, .48, .22, 2);
  peca(PECA, 'Bowl_1', .38, .54, .3, .09); add(new THREE.CylinderGeometry(.11, .11, .02, 14), 0x6b4a2a, .38, .6, .3, d);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; add(new THREE.SphereGeometry(.03, 6, 5), 0x48492b, -.4 + Math.cos(a) * .07, .57, -.25 + Math.sin(a) * .07, d); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3, f = add(new THREE.SphereGeometry(.045, 8, 6), 0x5a3550, -.1 + Math.cos(a) * .08, .58, -.05 + Math.sin(a) * .08, d); f.scale.y = 1.2; }
  peca(PECA, 'Vase_Wide', 1.15, 0, .75, .16); peca(PECA, 'Oil_Lamp', 0, .54, .05, .07);
  JANTAR.chama = add(new THREE.ConeGeometry(.035, .12, 7), new THREE.MeshBasicMaterial({ color: 0xffb040 }), .05, .66, .05, d);
  JANTAR.brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); JANTAR.brilho.scale.setScalar(1.3); JANTAR.brilho.position.set(.05, .68, .05); d.add(JANTAR.brilho);
  JANTAR.chama.visible = JANTAR.brilho.visible = false;
  void CX; void CZ;   // sem colisão, como no original: a mesa fica na linha reta do portão ao avô
  // a família: mãe, irmã mais nova e avô (aparecem só no jantar)
  const sentar = (o, a, esc = 1) => {
    const f = criarFigura(o); f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.g.scale.setScalar(esc);
    f.g.position.set(Math.sin(a) * 1.25, .46 - .72 * esc, Math.cos(a) * 1.25); f.g.rotation.y = a + Math.PI; f.g.visible = false; d.add(f.g); return f;
  };
  JANTAR.familia.mae = sentar({ dress: true, tunic: 0x7c6a52, veil: 0x8c6c4e }, Math.PI / 2);
  JANTAR.familia.irma = sentar({ dress: true, tunic: 0xb99a68, hair: 0x2e2018 }, 0, .82);
  JANTAR.familia.avo = sentar({ tunic: 0xcfc0a0, himation: 0x6a6a64, beard: true, hair: 0xbdb6aa }, -Math.PI / 2);
  JANTAR.familia.mae.arms[1].rotation.x = -.9; JANTAR.familia.avo.arms[0].rotation.x = -.8;
}

// a cena liga e desliga a família e a lamparina; por quadro, só no jantar, a família respira e gesticula (corpo animado)
export function ligarJantar(sim) {
  JANTAR.ativo = sim;
  for (const k in JANTAR.familia) { JANTAR.familia[k].g.visible = sim; JANTAR.familia[k].gesture = 0; }
  JANTAR.chama.visible = JANTAR.brilho.visible = sim;
}
export function atualizarDecoracaoCasa(t) {
  tecidos.forEach((tecido, i) => { tecido.rotation.z = Math.sin(t * 1.5 + i) * .022; });
  if (chamaPatio) chamaPatio.scale.setScalar(1 + .12 * Math.sin(t * 11));
}

export function atualizarJantar(dt, t) {
  if (!JANTAR.ativo) return;
  for (const k in JANTAR.familia) JANTAR.familia[k].anim(dt, 0);
  JANTAR.familia.irma.arms[1].rotation.x = -.6 - Math.max(0, Math.sin(t * 1.3)) * .4;
  JANTAR.chama.scale.y = 1 + Math.sin(t * 13) * .18; JANTAR.brilho.material.opacity = .75 + Math.sin(t * 9) * .1;
}
