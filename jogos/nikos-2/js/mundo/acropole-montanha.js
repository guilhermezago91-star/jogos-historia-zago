// Montanha da Acrópole modelada no Blender (docs/modelagem/acropole-montanha.py → modelos/acropole/montanha-<lado>.glb).
// Aqui só se troca o que se VÊ: o chão onde se pisa, a inclinação e a colisão continuam em planta.js e acropole.js.
// Se o GLB falhar, a encosta e a muralha antigas ficam no lugar.
import { D as PLANTA, Hg, slopeAt } from './planta.js';
import { MOV } from '../config.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';
import { TEATRO } from './teatro.js';

// trecho coberto: ângulo em volta do centro da colina (atan2(z, x), em graus; norte = -90, leste = 0, sul = 90). O oeste (rampa, pátio dos Propileus e bastião de Nice) tem o chão tratado à parte, por chao-oeste.json.
const LADOS = ['norte', 'leste', 'sul', 'oeste'], VOLTA = [-162.7, 163.6];
const antigas = [];
let colina = null, trocada = false;
const C = () => colina || (colina = PLANTA.terrain_hills.find(h => h.id === 'acropole'));
const angulo = (x, z) => Math.atan2(z - C().z, x - C().x) * 180 / Math.PI;
export const naFace = (x, z, folga = 0) => { const g = angulo(x, z); return g > VOLTA[0] + folga && g < VOLTA[1] - folga; };

// peça que a montanha nova substitui. oclusor: some da tela, mas continua segurando a câmera (bem mais leve que a malha nova)
export function pecaAntiga(mesh, oclusor = false) { antigas.push({ mesh, oclusor }); if (trocada) esconder({ mesh, oclusor }); }
function esconder({ mesh, oclusor }) { if (oclusor) { mesh.material = mesh.material.clone(); mesh.material.visible = false; } else mesh.visible = false; }

const PERTO = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]];
const pertoDePisar = (x, z) => PERTO.some(([a, b]) => { const h = Hg(x + a, z + b); return h > .04 && h < 12 && slopeAt(x + a, z + b) <= MOV.INCLINACAO_MAX; });

// Rebaixa o terreno só debaixo da rocha nova. As normais antigas ficam: o chão em volta não muda de luz.
function abaixarTerreno(scene, oeste) {
  const t = scene.getObjectByName('terreno'), p = t.geometry.attributes.position, p0 = p.array.slice(), h = C();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), dx = Math.abs(x - h.x) / h.rx, dz = Math.abs(z - h.z) / h.rz;
    if (dx >= 1 || dz >= 1) continue;
    const k = Math.cbrt(dx ** 3 + dz ** 3);
    if (!naFace(x, z, 3) || (k > .9 && pertoDePisar(x, z))) continue;   // onde Nikos pisa, nada muda
    // atrás das arquibancadas o chão vira um terraço logo acima da última fila (2,7 u), e a rocha sobe a partir dele
    const teatro = TEATRO.ok && Math.hypot(x - TEATRO.cx, z - TEATRO.oz) < TEATRO.R + 2.5, fundo = teatro ? 2.9 : -.8;
    const puxar = (alvo, y) => { const e = alvo / k; p.setXYZ(i, h.x + (x - h.x) * e, y, h.z + (z - h.z) * e); };
    if (k > .9) p.setY(i, Math.min(p.getY(i), teatro ? fundo : 0));        // a rua continua plana por baixo do pé da rocha: sem fresta
    else if (k > .83 && k <= .9) puxar(.815, fundo);        // a queda do topo até o chão fica em pé, escondida atrás da muralha e da rocha
    else if (k > .8 && k <= .83) puxar(.8, h.height);
  }
  // oeste: vértices que ficariam na frente do arrimo vão para trás dele: [x, z] de origem -> [x, y, z]
  const onde = new Map(); for (let i = 0; i < p.count; i++) { const x = p0[i * 3], z = p0[i * 3 + 2]; if (x > -16 && x < 36 && z > 40 && z < 110) onde.set(x + ',' + z, i); }
  for (const [X, Z, x, y, z] of oeste) { const i = onde.get(X + ',' + Z); if (i !== undefined) p.setXYZ(i, x, y, z); }
  p.needsUpdate = true;
}

// mato nas fendas e na encosta: posições do roteiro do Blender, plantas que o jogo já usa (0 A.D., CC BY-SA 3.0): [arquivo, altura, clareado]
const PLANTAS = { arbusto: ['flora-bushes-medit-scrub-01', 1.3, 0x5f7a3f], oliveira: ['flora-trees-olive', 3.2, 0x3c4a2a], cipreste: ['flora-trees-mediterranean-cypress', 4.4, 0x4a6a38] };
function plantarMato(scene) {
  fetch('modelos/acropole/mato.json').then(r => r.json()).then(lista => Object.entries(PLANTAS).forEach(([tipo, [arq, alt, claro]]) => {
    const pts = lista.filter(p => p[5] === tipo).map(([x, y, z, s, giro]) => [x, z, s, giro, y]);
    if (pts.length) carregarGLBLocal('modelos/0ad/' + arq + '.glb').then(gl => plantar(scene, gl, pts, alt, claro));
  })).catch(e => console.warn('Mato da Acrópole não carregado:', e && e.message));
}

// Grão da pedra visto de perto: um desenho cinza repetível (relevo miúdo iluminado de lado), feito aqui mesmo. Só clareia e escurece a cor pintada nos vértices.
function graoDaPedra() {
  const N = 256, h = new Float32Array(N * N), cv = document.createElement('canvas'); cv.width = cv.height = N;
  const r = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (const [n, peso] of [[4, 1], [9, .8], [21, .55], [48, .3], [100, .16]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = x / N * n, b = y / N * n, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (p, o) => r(p % n, o % n, n);
    const w = (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
    h[y * N + x] += peso * (1 - Math.abs(2 * w - 1)) ** 1.5;                   // cristas e rachas, em vez de manchas moles
  }
  const c = cv.getContext('2d'), im = c.createImageData(N, N), H = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = Math.max(40, Math.min(225, 128 + (H(x - 1, y - 1) - H(x + 1, y + 1)) * 210 + (H(x, y) - 1.15) * 26)), i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255;
  }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function comGrao(mat) {   // projeta o grão pelos três lados (a malha não tem coordenadas de textura), em dois tamanhos
  const grao = { value: graoDaPedra() };
  mat.onBeforeCompile = s => {
    s.uniforms.grao = grao;
    s.vertexShader = 'varying vec3 vPed; varying vec3 vLado;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPed = (modelMatrix * vec4(position, 1.)).xyz; vLado = mat3(modelMatrix) * normal;');
    s.fragmentShader = 'uniform sampler2D grao; varying vec3 vPed; varying vec3 vLado;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pl = pow(abs(normalize(vLado)), vec3(4.)); pl /= pl.x + pl.y + pl.z;
      #define GR(e) (texture2D(grao, vPed.zy * e).r * pl.x + texture2D(grao, vPed.xz * e).r * pl.y + texture2D(grao, vPed.xy * e).r * pl.z)
      diffuseColor.rgb *= 1. + (GR(.19) - .48) * .75 + (GR(.71) - .48) * .6;`);
  };
  return mat;
}

export function trocarMontanha(scene) {
  return Promise.all([fetch('modelos/acropole/chao-oeste.json').then(r => r.json()), ...LADOS.map(f => carregarGLBLocal('modelos/acropole/montanha-' + f + '.glb'))]).then(([oeste, ...glbs]) => {
    const piso = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.1, 1.1, 1.1) }), mat = comGrao(piso.clone());   // cor e sombra das fendas já vêm pintadas nos vértices
    const rocha = mat.clone(); rocha.onBeforeCompile = mat.onBeforeCompile; rocha.color.setRGB(.86, .80, .70);   // D-170: calcário bege só na rocha; a muralha continua clara
    const grupo = new THREE.Group(); grupo.name = 'Montanha da Acrópole';
    glbs.forEach(g => { const o = g.scene.clone(true); o.traverse(m => { if (m.isMesh) m.material = /^Piso/.test(m.name) ? piso : /^Rocha/.test(m.name) ? rocha : mat; }); grupo.add(o); });
    scene.add(grupo); abaixarTerreno(scene, oeste); plantarMato(scene);
    trocada = true; antigas.forEach(esconder);
  }).catch(erro => console.warn('Montanha da Acrópole: relevo antigo em uso.', erro && erro.message));
}
