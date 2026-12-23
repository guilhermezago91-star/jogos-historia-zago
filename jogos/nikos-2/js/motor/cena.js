// Renderizador, cena, câmera do Three.js e iluminação básica.
import { BAIXO } from '../config.js';

import { iniciarEstreia } from './estreia.js';
import { ligarPosicoesParadas } from './posicoes.js';

export let renderer, scene, camera;
export const luzes = { hemi: null, sol: null };

// Luz de lamparina apagada ou longe não entra na conta de cada ponto da tela (D-149): a imagem é a mesma e custa menos.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');

// O número de luzes da cena não pode mudar durante o jogo: a cada mudança o Three.js refaz TODOS os materiais e a tela para por segundos
// (D-149). Por isso as luzes de lamparina e de forno moram direto na cena, sempre ligadas; quem some com o lugar apaga só a intensidade.
export function luzFixa(luz) { scene.attach(luz); return luz; }

export function criarCena(canvas) {
  ligarPosicoesParadas();   // D-153
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !BAIXO });
  renderer.setPixelRatio(BAIXO ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.localClippingEnabled = true;   // corte das paredes do sobrado com Nikos no andar de cima (Interiores 06/12/2026)
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbcd8ee);
  scene.fog = new THREE.Fog(0xbcd8ee, 320, 1500);
  camera = new THREE.PerspectiveCamera(60, 1, 0.2, 3000);
  luzes.hemi = new THREE.HemisphereLight(0xffffff, 0x8d8267, 0.82); scene.add(luzes.hemi);
  luzes.sol = new THREE.DirectionalLight(0xfff0d2, 0.65); luzes.sol.position.set(-220, 320, 140); scene.add(luzes.sol);
  iniciarEstreia(renderer, scene, camera);
  redimensionar();
  window.addEventListener('resize', redimensionar);
}

// Com o quadro de texto aberto, sobe a imagem pela metade da altura do quadro: o que estava no centro da tela
// (Nikos, a estátua) fica na parte livre acima do quadro. NIK-014 e NIK-016.
export function ajustarVista(alturaQuadro) {
  const w = window.innerWidth, h = window.innerHeight, dy = Math.min(alturaQuadro, h * 0.6) / 2;
  if (dy < 1) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); return; }
  camera.setViewOffset(w, h, 0, dy, w, h);
}

function redimensionar() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
