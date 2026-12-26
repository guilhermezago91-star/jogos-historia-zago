import { LOC, FP, Hg } from './planta.js';
import { footprintBase } from './cidade.js';
import { paredesEstoaReal } from './estoa-paredes.js';
import { addCirc, addOBB, addPisoOBB, OCLUSORES, removerColisores } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { mobiliarEstoaReal } from './estoa-real-interior.js';
import { salao } from './agora-obra.js';

const achar = (modelo, nome) => modelo.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(nome));

async function carregar(nome, x, y, z, giro, partes) {
  const { scene } = await carregarGLBLocal(`./modelos/agora/${nome}.glb`);
  const modelo = scene.clone(true);
  if (partes.some(p => !achar(modelo, p))) throw new Error('GLB incompleto');
  modelo.name = `${nome}-modular`;
  modelo.position.set(x, y, z);
  modelo.rotation.y = giro;
  modelo.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return modelo;
}

function retirar(scene, objetos) {
  for (const o of objetos) {
    scene.remove(o);
    const indice = OCLUSORES.indexOf(o);
    if (indice >= 0) OCLUSORES.splice(indice, 1);
  }
}

function cobertura(agora, modelo, id, area, nomes) {
  const materiais = [];
  for (const nome of nomes) achar(modelo, nome).traverse(o => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    materiais.push(o.material);
  });
  agora.telhados.push({ id, materiais, ...area });
}

// Cada caixa conserva as mesmas faces para o jogador e para a câmera, sem testar a malha renderizada a cada raio.
function paredes(local, piso, giro, tag, caixas) {
  const batch = new Batch();
  for (const [lx, lz, w, d, h] of caixas) {
    const [x, z] = local(lx, lz);
    addOBB(x, z, w / 2, d / 2, -giro, tag, [-1e9, piso + h]);
    batch.box(x, piso, z, w, h, d, giro, 0);
  }
  return batch;
}

function ocluirCamera(scene, batch) {
  const m = batch.mesh(); m.material.visible = false;
  scene.add(m); OCLUSORES.push(m);
}

function escadaHefesteion(scene, x, z, y0) {
  const inicio = x + 17.3, fim = x + 9.99, largura = 2.3;
  const baixo = Hg(inicio, z), alto = y0 + .25;
  const n = Math.ceil((alto - baixo) / .24), p = (inicio - fim) / n;
  const escada = new Batch();
  for (let i = 0; i < n; i++) {
    const leste = inicio - i * p, oeste = leste - p, meio = (leste + oeste) / 2;
    const degrau = baixo + (alto - baixo) * (i + 1) / n;
    const fundo = Math.min(Hg(leste, z + largura / 2), Hg(leste, z - largura / 2)) - .10;
    escada.box(meio, fundo, z, p + .002, degrau - fundo, largura, 0, i % 2 ? 0xb8aa91 : 0xc0b299);
    addPisoOBB(meio, z, p / 2 + .001, largura / 2, 0, degrau);
  }
  const pedra = escada.mesh(); pedra.name = 'acesso-escalonado-hefesteion';
  scene.add(pedra); OCLUSORES.push(pedra);
  // O embasamento alto barra a subida pelas faces sem degraus.
  const faixa = [-1e9, y0 + .02], tag = 'hefesteion-base';
  for (const s of [-1, 1]) {
    addOBB(x, z + s * 4.49, 9.99, .04, 0, tag, faixa);
    addOBB(x + 9.99, z + s * (4.49 + largura / 2) / 2, .04, (4.49 - largura / 2) / 2, 0, tag, faixa);
  }
  addOBB(x - 9.99, z, .04, 4.49, 0, tag, faixa);
  return inicio + .75;
}

// Estátuas de culto em bronze no fundo da cela (D-097), como na prancha do interior: Hefesto à esquerda e Atena à direita de quem entra.
// Modelos próprios e leves (docs/modelagem/estatuas-hefesteion.py): a Atena Prómacos do jogo passaria de 90 mil triângulos.
// As estátuas de Alcamenes para este templo foram encomendadas entre 421 e 415 a.C.
function estatuasDeCulto(scene, x, z, y0, camera) {
  const piso = y0 + .785, alto = .5, px = x - 5.45;
  const bronze = new THREE.MeshStandardMaterial({ color: 0x86602f, metalness: .3, roughness: .45, emissive: 0x1a1006 });
  const marmore = new THREE.MeshLambertMaterial({ color: 0xe9e2d2, emissive: 0x2a251c });
  const grupo = new THREE.Group(); grupo.name = 'hefesteion-estatuas'; scene.add(grupo);
  const caixa = new THREE.BoxGeometry(.9, 3.0, 1.05);
  for (const s of [1, -1]) {
    const cz = z + s * .72;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, alto, 1.18), marmore); base.position.set(px, piso + alto / 2, cz); grupo.add(base);
    camera.parte(caixa, 0, px, piso + 1.5, cz);
  }
  addOBB(px, z, .55, 1.4, 0, 'hefesteion-estatuas', [-1e9, piso + 3]);
  // na cela a câmera chega perto e baixa, senão o telhado esconde as estátuas
  salao({ x0: x - 6.0, x1: x + 6.0, z0: z - 1.5, z1: z + 1.5, cam: { dist: 3.2, pitch: .2 } });
  // cada figura é posta com os pés no alto do pedestal, na altura pedida, virada para a porta (leste)
  const por = (nome, cz, altura) => carregarGLBLocal('./modelos/agora/estatuas-hefesteion.glb').then(({ scene: src }) => {
    const o = src.getObjectByName(nome).clone(true);
    o.traverse(m => { if (m.isMesh) { m.material = bronze; m.receiveShadow = true; } });
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), k = altura / (b.max.y - b.min.y);
    const g = new THREE.Group(); o.position.set(o.position.x - c.x, o.position.y - b.min.y, o.position.z - c.z); g.add(o);
    g.scale.setScalar(k); g.rotation.y = Math.PI / 2; g.position.set(px, piso + alto, cz); g.name = 'culto-' + nome; grupo.add(g);
  }).catch(e => console.warn('Estátua de culto indisponível:', nome, e.message));
  return Promise.all([por('hefesto', z + .72, 2.3), por('atena', z - .72, 2.75)]);
}

export async function montarHefesteion(scene, reserva, agora) {
  const { x, z } = LOC.hephaestus, f = FP.hephaestus, giro = Math.PI / 2;
  const y0 = footprintBase(x, z, f.width, f.depth).hi;
  const local = (lx, lz) => [x + lz, z - lx];
  const teto = ['Cobertura removível', 'Forro removível'];
  try {
    const modelo = await carregar('hefesteion-cela', x, y0, z, giro,
      ['Colunata períptera', 'Pinturas murais da cela', ...teto]);
    achar(modelo, 'Pinturas murais da cela').traverse(o => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.emissive.setHex(0xffffff);
      o.material.emissiveMap = o.material.map;
      o.material.emissiveIntensity = .16;
    });
    cobertura(agora, modelo, 'hephaestus', { x0: x - 8.9, x1: x + 8.9, z0: z - 3.35, z1: z + 3.35 }, teto);
    for (const [hx, hz, h] of [[4.49, 9.99, .25], [4.20, 9.70, .5], [3.92, 9.40, .75], [1.53, 6.08, .785]]) {
      addPisoOBB(x, z, hx, hz, -giro, y0 + h);
    }
    const camera = paredes(local, y0 + .75, giro, 'hefesteion-parede', [
      [-1.665, 0, .27, 12.66, 4.2], [1.665, 0, .27, 12.66, 4.2],
      [0, -6.205, 3.06, .25, 4.2],
      [-1.225, 6.205, .61, .25, 4.2], [1.225, 6.205, .61, .25, 4.2],
      [-.965, 5.93, .12, .95, 2.32], [.965, 5.93, .12, .95, 2.32],
    ]);
    // O fuste tem raio de 0,34 u. Nos vãos estreitos, a folga segue o corpo do personagem.
    const geo = new THREE.CylinderGeometry(.28, .34, 4.2, 10);
    const coluna = (lx, lz) => {
      const [cx, cz] = local(lx, lz);
      addCirc(cx, cz, .34, 'hefesteion-coluna', null, .27);
      camera.parte(geo, 0, cx, y0 + 2.85, cz);
    };
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) coluna(-3.2 + i * 1.28, s * 8.7);
      for (let j = 1; j < 12; j++) coluna(s * 3.2, -8.7 + j * 1.45);
    }
    agora.estatuasHefesteion = estatuasDeCulto(scene, x, z, y0, camera);
    ocluirCamera(scene, camera);
    const inicio = escadaHefesteion(scene, x, z, y0);
    agora.entradas.hephaestus = { fora: [inicio, z], porta: local(0, 6.3), dentro: local(0, 2.5) };
    removerColisores('hephaestus');
    retirar(scene, reserva);
    scene.add(modelo);
    return modelo;
  } catch (erro) {
    console.warn('Hefesteion modular indisponível; mantido o modelo anterior:', erro.message);
    return null;
  }
}

export function abrirEstoaPintada(scene, lote, modelo, reservaCamera, agora) {
  const { x, z, y0 } = lote, local = (lx, lz) => [x + lx, z + lz];
  const tag = 'estoa-pintada';
  cobertura(agora, modelo, 'painted_stoa', { x0: x - 13.56, x1: x + 13.56, z0: z - 2.46, z1: z + 2.46 }, ['Cobertura_removivel']);
  for (let i = 0; i < 3; i++) {
    const frente = 3.49 - .22 * i, fundo = -3.25 + .07 * i;
    addPisoOBB(x, z + (frente + fundo) / 2, 14.49 - .17 * i, (frente - fundo) / 2, 0, y0 + .21 * (i + 1));
  }
  addPisoOBB(x, z - .14, 14.07, 2.78, 0, y0 + .638);
  const camera = paredes(local, y0 + .63, 0, tag + '-parede', [
    [0, -2.71, 28.08, .50, 4.21],
    [-13.8, -.325, .48, 5.13, 3.35], [13.8, -.325, .48, 5.13, 3.35],
    [-13.8, 2.44, .52, .52, 3.35], [13.8, 2.44, .52, .52, 3.35],
  ]);
  const dorica = new THREE.CylinderGeometry(.23, .28, 3.35, 10);
  const jonica = new THREE.CylinderGeometry(.22, .29, 4.91, 10);
  for (let i = 1; i < 24; i++) {
    const cx = x + (i - 12) * 1.15;
    addCirc(cx, z + 2.46, .28, tag + '-coluna', null, .26);
    camera.parte(dorica, 0, cx, y0 + .63 + 3.35 / 2, z + 2.46);
    if (i % 2) {
      addCirc(cx, z - .05, .29, tag + '-coluna');
      camera.parte(jonica, 0, cx, y0 + .63 + 4.91 / 2, z - .05);
    }
  }
  ocluirCamera(scene, camera);
  retirar(scene, [reservaCamera]);
  removerColisores('painted_stoa');
  agora.entradas.painted_stoa = { fora: local(.575, 4.45), porta: local(.575, 2.46), dentro: local(0, -1.45) };
}

export async function montarEstoaReal(scene, lote, conjunto, reservaCamera, agora) {
  const { x, z, y0 } = lote, local = (lx, lz) => [x + lx, z + lz];
  const teto = ['Cobertura removível'];
  try {
    const modelo = await carregar('estoa-real', x, y0, z, 0, ['Pórtico dórico e antas', ...teto]);
    const materiais = new Map();
    modelo.traverse(o => {
      if (!o.isMesh || !/^(Calcário|Reboco)/.test(o.material.name)) return;
      const original = o.material;
      if (!materiais.has(original)) {
        const m = original.clone();
        m.emissive.setHex(0xfff1d9);
        m.emissiveMap = m.map;
        m.emissiveIntensity = original.name.startsWith('Calcário') ? .46 : .27;
        materiais.set(original, m);
      }
      o.material = materiais.get(original);
    });
    paredesEstoaReal(modelo, lote);   // fundo e laterais em cantaria (D-167)
    cobertura(agora, modelo, 'royal_stoa', { x0: x - 8.53, x1: x + 8.53, z0: z - 2.19, z1: z + 2.28, tetoY: y0 + 4.45 }, teto);
    addPisoOBB(x, z + .05, 9.98, 2.93, 0, y0 + .23);
    addPisoOBB(x, z - .04, 9.79, 2.67, 0, y0 + .46);
    addPisoOBB(x, z - .11, 9.49, 2.50, 0, y0 + .473);
    const camera = paredes(local, y0 + .46, 0, 'estoa-real-parede', [
      [0, -2.445, 18.04, .51, 4.11],
      [-8.775, -.305, .49, 4.49, 3.83], [8.775, -.305, .49, 4.49, 3.83],
      [-8.775, 2.10, .58, .50, 3.32], [8.775, 2.10, .58, .50, 3.32],
    ]);
    const geo = new THREE.CylinderGeometry(.26, .32, 3.32, 10);
    for (let i = 0; i < 8; i++) {
      const [cx, cz] = local((i - 3.5) * 1.95, 2.14);
      addCirc(cx, cz, .32, 'estoa-real-coluna');
      camera.parte(geo, 0, cx, y0 + 2.12, cz);
    }
    mobiliarEstoaReal(scene, lote, modelo, camera, agora.gente);   // colunas internas, painéis, móveis e pessoas (D-097)
    ocluirCamera(scene, camera);
    agora.entradas.royal_stoa = { fora: local(0, 4.4), porta: local(0, 2.14), dentro: local(0, -.8) };
    removerColisores('royal_stoa');
    modelo.visible = conjunto.ims[0].visible;
    retirar(scene, [...conjunto.ims, reservaCamera]);
    conjunto.ims = [modelo];
    scene.add(modelo);
    return modelo;
  } catch (erro) {
    console.warn('Estoa Real modular indisponível; mantido o modelo anterior:', erro.message);
    return null;
  }
}
