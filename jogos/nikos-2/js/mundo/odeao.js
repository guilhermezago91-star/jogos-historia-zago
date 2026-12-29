// Odeão de Péricles pela prancha "arquitetura e música" (D-180): prédio, colunas, madeiramento e bancos vêm do Blender (modelos/santuarios/odeao.glb);
// aqui ficam pisos, barreiras, câmera, músicos e plateia do ensaio. Mesmo lugar e tamanho da versão anterior (?odeao=antigo volta a ela).
import { addOBB, addCirc, addPiso, OCLUSORES } from './colisao.js';
import { pecaCapela, arquivoCapela, pecaDe, pessoa, SANTUARIOS } from './santuarios.js';
import { TEATRO_TXT } from '../missao/teatro-textos.js';

export const PISO_ODEAO = .72;
const T = 'odeao', H = 5.2;
const PELE = [0xc79a74, 0xb4865f, 0xa87650], CABELO = [0x2e2018, 0x3a2a1c, 0x4a3424, 0x9a948a];

export function construirOdeao(scene, { x, z, lado }) {
  const m = lado / 2, F = PISO_ODEAO, W = F + H;
  pecaCapela(scene, x, z, ['Odeao'], 'odeao', 0, 400); pecaCapela(scene, x, z, ['Odeao dentro'], 'odeao', 0, 42);
  const barra = (x0, x1, z0, z1, tag = T) => addOBB(x + (x0 + x1) / 2, z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, tag);
  // chão: sala, pórtico e quatro degraus
  addPiso(x - 9.35, x + 6.5, z - 6.5, z + 6.5, F); for (let i = 0; i < 3; i++) addPiso(x - 10.55 + i * .3, x - 10.25 + i * .3, z - 6.15, z + 6.15, .18 * (i + 1)); addPiso(x - 9.65, x - 9.35, z - 6.15, z + 6.15, F);
  // paredes com a porta a oeste, lados do pórtico, colunas, bancos
  barra(-m, m, -m - .15, -m + .5); barra(-m, m, m - .5, m + .15); barra(m - .5, m + .15, -m, m); for (const s of [-1, 1]) { barra(-m, -m + .7, Math.min(s * 1.5, s * m), Math.max(s * 1.5, s * m)); barra(-9.35, -m, s * 6.35 - .2, s * 6.35 + .2); }
  for (let i = 0; i < 6; i++) addCirc(x - 9, z - 5.5 + i * 2.2, .4, T + '-coluna');
  for (const a of [-5, -2.5, 0, 2.5, 5]) for (const b of [-4.7, -1.7, 1.7, 4.7]) addCirc(x + a, z + b, .3, T + '-coluna');
  for (const s of [-1, 1]) barra(.2, 4.65, Math.min(s * 2.2, s * 4.1), Math.max(s * 2.2, s * 4.1), T + '-banco');
  addOBB(x, z + 7.95, 5.95, .62, 0, T + '-terraco');
  // câmera: caixas e pirâmide simples, que não aparecem
  const escondido = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }), pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), caixa = (x0, x1, y0, y1, z0, z1) => { const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; quad(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)); quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)); quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)); quad(p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)); };
  caixa(-m, m, 0, W, -m, -m + .5); caixa(-m, m, 0, W, m - .5, m); caixa(m - .5, m, 0, W, -m, m); caixa(-m, -m + .5, 0, W, -m, -1.5); caixa(-m, -m + .5, 0, W, 1.5, m); caixa(-m, -m + .5, F + 3, W, -1.5, 1.5);
  const B = 7.55, y0 = W + .06, y1 = W + 4.6, Q = [[-B, y0, -B], [B, y0, -B], [B, y0, B], [-B, y0, B]]; Q.forEach((a, i) => pos.push(...a, ...Q[(i + 1) % 4], 0, y1, 0));
  quad([-9.62, 4.95, -6.42], [-9.62, 4.95, 6.42], [-7, 5.8, 6.42], [-7, 5.8, -6.42]);
  const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), escondido); o.geometry.computeVertexNormals(); o.position.set(x, 0, z); o.name = 'Odeão: barreira da câmera'; scene.add(o); o.updateMatrixWorld(true); OCLUSORES.push(o);
  gente(scene, x, z, F);
  if (TEATRO_TXT.odeao.txt) TEATRO_TXT.odeao.txt = TEATRO_TXT.odeao.txt.replace('no jogo ele aparece menor e só por fora', 'no jogo ele aparece menor e com bem menos colunas');
}

function gente(scene, x, z, y) {
  const homem = (i, tunic, himation, barba = true) => ({ tunic, himation, beard: barba, skin: PELE[i % 3], hair: CABELO[i % 4] });
  // ensaio: um toca cítara sentado, o outro toca aulo em pé
  const cit = pessoa(scene, x + 3.45, z + .55, [x - 6, z + .3], homem(1, 0xe9e1cf, 0xd8c9a2), { y, sentada: .46, colide: false, tarefa: (f, t) => { f.arms[0].rotation.x = -1.15; f.arms[1].rotation.x = -1.0 + Math.sin(t * 5.2) * .09; } });
  addOBB(x + 3.5, z + .55, .4, .36, 0, 'odeao-musico');
  const aul = pessoa(scene, x + 2.0, z - .75, [x - 6, z - .4], homem(0, 0xcfc0a0, 0x5a7690), { y, tarefa: f => { f.arms[0].rotation.x = -1.25; f.arms[1].rotation.x = -1.25; } });
  arquivoCapela('odeao').then(src => {
    src.traverse(m => { if (m.isMesh && /dourado|Junta|Madeira/.test(m.material.name)) m.material.emissive.setHex(/dourado/.test(m.material.name) ? 0x2c2416 : 0x140e08); });   // sombra mais clara, para o salão não ficar cinza
    const c = pecaDe(src, 'Citara').clone(true); c.position.set(.24, .74, .30); c.rotation.set(.08, -.25, -.14); cit.g.add(c);
    const a = pecaDe(src, 'Aulo').clone(true); a.position.set(0, 1.585, .14); aul.g.add(a);
  }).catch(e => console.warn('Instrumentos do Odeão:', e && e.message));
  // quem ouve, nos bancos dos dois lados
  [[1.2, -2.42, 0x8e3b28, 0], [2.0, -3.17, 0xe4dac4, 1], [2.9, -2.42, 0xd9cdb0, 2], [3.9, -3.92, 0x58627a, 3], [1.5, 2.42, 0xe6dcc4, 1], [3.1, 3.17, 0x9a4f36, 2], [4.1, 2.42, 0xcbbd9c, 0]].forEach(([a, b, cor, i]) =>
    pessoa(scene, x + a, z + b, [x + 2.6, z], homem(i, 0xe6dcc4, cor, i !== 1), { y, sentada: .44, colide: false }));
  // na escada: dois que chegam conversando
  pessoa(scene, x - 8.1, z + 2.4, [x - 8.1, z + 1.3], homem(2, 0xe9e1cf, 0x5a7690), { y }); pessoa(scene, x - 8.0, z + 1.3, [x - 8.1, z + 2.4], homem(0, 0xd9cdb0, 0xb98a4a), { y, tarefa: (f, t) => { f.arms[1].rotation.x = -.7 + Math.sin(t * 1.6) * .2; } });
  SANTUARIOS.arvoresDoOdeao = [[x - 3.9, z + 7.85, .85, 1], [x + .1, z + 7.9, .95, 3], [x + 4.1, z + 7.85, .85, 5]];
}
