// Céu e passar do dia, trazidos do Nikos 1.0 (pedido do professor, 16/12/2026). Aprovado e ligado por padrão (D-125); ?ceu=antigo volta ao azul parado.
// A hora é um número: -1 amanhecer, 0 dia, 1 entardecer, 2 noite. A missão define a hora; o botão troca à mão
// até a história mudar de hora. Só a COR das luzes muda aqui: a intensidade continua com quem já mandava nela
// (o Partenon baixa a luz por dentro).
import { luzes } from '../motor/cena.js';
import { MIS, etapa } from '../missao/missao.js';
import { atualizarTochas } from './tochas.js';

const LIGADO = new URLSearchParams(location.search).get('ceu') !== 'antigo';

const HORAS = [
  { d: -1, nome: '🌅 Amanhecer', alto: 0x8c9fd0, baixo: 0xf6c3a8, neblina: 0xe7c9b8, ceuLuz: 0xe4d8e6, chaoLuz: 0x80706a, sol: 0xffbf9a, de: [330, 110, 90], nuvem: 0xffd9c9 },
  { d: 0, nome: '☀️ Dia', alto: 0x6f9fcc, baixo: 0xd3e5f1, neblina: 0xbcd8ee, ceuLuz: 0xffffff, chaoLuz: 0x8d8267, sol: 0xfff0d2, de: [-220, 320, 140], nuvem: 0xffffff },
  { d: 1, nome: '🌇 Entardecer', alto: 0x3a4f86, baixo: 0xf2a066, neblina: 0xd9a07a, ceuLuz: 0xe8c4ae, chaoLuz: 0x7c6352, sol: 0xff9a50, de: [-340, 85, 90], nuvem: 0xf7a98a },
  { d: 2, nome: '🌙 Noite', alto: 0x050b1f, baixo: 0x1c2846, neblina: 0x1a2236, ceuLuz: 0x6275a8, chaoLuz: 0x2c3046, sol: 0x6f83b8, de: [-180, 300, -260], nuvem: 0x2b3350 },
];
// O capítulo 1 é um dia só: começa cedo em casa, sobe à Acrópole de dia, volta ao avô no fim da tarde.
const DA_MISSAO = { intro: -1, hestia: -.55, atena: 0, hermes: .45, fim: 1, livre: 2 };

let ceu = null, hora = 0, escolhida = null, daHistoria = 0, botao = null, fixa = null;   // fixa: hora presa pela abertura e pelo menu (D-132)
let cena, abobada, estrelas, astro, halo, nuvens, matNuvem, U;
const v1 = new THREE.Vector3(), c2 = new THREE.Color();
const misturar = (cor, a, b, k) => cor.set(a).lerp(c2.set(b), k);

function textura(desenho) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  desenho(c.getContext('2d')); return new THREE.CanvasTexture(c);
}
function bola(g, x, y, r, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function montar(scene) {
  cena = scene;
  ceu = new THREE.Group(); ceu.name = 'ceu';
  U = { alto: { value: new THREE.Color() }, baixo: { value: new THREE.Color() } };
  abobada = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 alto, baixo; varying vec3 v; void main(){ float h = pow(clamp(v.y * 1.6, 0.0, 1.0), 0.65); gl_FragColor = vec4(mix(baixo, alto, h), 1.0); }'
  }));
  abobada.renderOrder = -10; ceu.add(abobada);

  const n = 900, p = new Float32Array(n * 3);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, e = (R() * .95 + .05) * 1.5, r = 2300;
    p.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  estrelas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  estrelas.renderOrder = -9; ceu.add(estrelas);

  astro = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(t => { t.fillStyle = '#fff'; t.beginPath(); t.arc(128, 128, 118, 0, 6.3); t.fill(); }), fog: false, depthWrite: false, transparent: true }));
  halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(t => bola(t, 128, 128, 128, 1)), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  astro.renderOrder = -7; halo.renderOrder = -8; ceu.add(halo, astro);

  matNuvem = new THREE.SpriteMaterial({ map: textura(t => {
    for (const [x, y, r] of [[70, 150, 60], [115, 125, 78], [165, 140, 66], [200, 158, 48], [135, 165, 70], [45, 168, 40]]) bola(t, x, y, r, .75);
  }), fog: false, depthWrite: false, transparent: true, opacity: .85 });
  nuvens = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const sp = new THREE.Sprite(matNuvem), a = R() * 6.283, r = 650 + R() * 1350, w = 320 + R() * 420;
    sp.position.set(Math.cos(a) * r, 130 + R() * 430, Math.sin(a) * r); sp.scale.set(w, w * (.32 + R() * .14), 1);
    sp.renderOrder = -6; nuvens.add(sp);
  }
  ceu.add(nuvens);
  ceu.traverse(o => { o.frustumCulled = false; o.raycast = () => { }; });
  scene.add(ceu);

  botao = document.createElement('button');
  botao.id = 'btHora'; botao.className = 'ghost'; botao.hidden = true; botao.title = 'Mudar a hora do dia';
  botao.style.cssText = 'position:fixed;right:12px;top:294px;z-index:3;font-size:16px;min-height:38px;padding:4px 10px';
  botao.onclick = () => {
    const i = HORAS.indexOf(maisPerto(escolhida === null ? daHistoria : escolhida));
    escolhida = HORAS[(i + 1) % HORAS.length].d; botao.blur();
  };
  document.body.appendChild(botao);
}

const maisPerto = d => HORAS.reduce((m, h) => Math.abs(h.d - d) < Math.abs(m.d - d) ? h : m);

function aplicar(camera, interior) {
  const d = Math.max(-1, Math.min(2, hora)), i = Math.min(2, Math.floor(d + 1)), a = HORAS[i], b = HORAS[i + 1], k = d - a.d;
  const noite = Math.max(0, d - 1);
  atualizarTochas(cena, d);
  misturar(U.alto.value, a.alto, b.alto, k); misturar(U.baixo.value, a.baixo, b.baixo, k);
  misturar(cena.fog.color, a.neblina, b.neblina, k); cena.background.copy(cena.fog.color);
  const L = interior ? HORAS[1] : null;   // dentro do Partenon a luz é a de sempre
  misturar(luzes.hemi.color, L ? L.ceuLuz : a.ceuLuz, L ? L.ceuLuz : b.ceuLuz, k);
  misturar(luzes.hemi.groundColor, L ? L.chaoLuz : a.chaoLuz, L ? L.chaoLuz : b.chaoLuz, k);
  misturar(luzes.sol.color, L ? L.sol : a.sol, L ? L.sol : b.sol, k);
  luzes.sol.position.set(...a.de.map((v, j) => v + (b.de[j] - v) * k));

  ceu.position.set(camera.position.x, 0, camera.position.z);
  abobada.position.y = estrelas.position.y = camera.position.y;
  estrelas.visible = noite > .02; estrelas.material.opacity = noite;
  v1.copy(luzes.sol.position).normalize().multiplyScalar(2100); v1.y += camera.position.y;
  astro.position.copy(v1); halo.position.copy(v1);
  const lua = noite > .5;
  misturar(astro.material.color, a.sol, b.sol, k).lerp(c2.set(lua ? 0xf3efdc : 0xfff8e0), .75);
  halo.material.color.copy(luzes.sol.color);
  astro.scale.setScalar(lua ? 110 : 150); halo.scale.setScalar(lua ? 520 : 900);
  halo.material.opacity = lua ? .28 : .6;
  astro.material.opacity = Math.abs(noite - .5) * 2;   // o sol some e a lua aparece
  misturar(matNuvem.color, a.nuvem, b.nuvem, k); matNuvem.opacity = .85 - .5 * noite;
}

// -1 amanhecer, 0 dia, 1 entardecer, 2 noite (sem o céu novo, é sempre dia)
export const horaDoDia = () => ceu ? hora : 0;
export function iniciarCeu(scene) { if (LIGADO) montar(scene); }

export function atualizarCeu(dt, camera, interior) {
  if (!ceu) return;
  const st = MIS.on && etapa(), h = st ? (DA_MISSAO[st.m] ?? 0) : 0;
  if (h !== daHistoria) { daHistoria = h; escolhida = null; }   // a história andou: ela volta a mandar na hora
  const alvo = fixa !== null ? fixa : escolhida === null ? daHistoria : escolhida;
  hora += (alvo - hora) * Math.min(1, dt * .8);
  aplicar(camera, interior);
  const nome = maisPerto(alvo).nome;
  if (botao.textContent !== nome) botao.textContent = nome;
  botao.hidden = !MIS.on || fixa !== null;
}

// abertura e menu (D-132): prende a hora (ex.: -1 amanhecer) até receber null
export function prenderHora(h) { fixa = h; if (h !== null) hora = h; }   // entra já no amanhecer; ao soltar, volta aos poucos
// para os testes e as fotos: põe a hora na marra, sem transição
export function porHora(d, camera) { if (!ceu) return; hora = d; aplicar(camera, false); }
