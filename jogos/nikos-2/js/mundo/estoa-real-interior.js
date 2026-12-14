// Interior da Estoa Real, segundo docs/referencia/"Leis expostas na Estoa Real.png" (D-097).
// Oito painéis de leis entre as colunas da frente, quatro colunas internas, paredes de reboco liso, piso de lajes, bancos de madeira,
// o escriba na mesa do canto nordeste, mesinhas com rolos e algumas pessoas lendo. A pedra do juramento (lithos), diante da entrada,
// vem da prancha geral da estoa. Medidas locais: x para leste, z para sul, a partir do centro do lote.
import { addOBB, addCirc, groundY } from './colisao.js';
import { novaObra, salao } from './agora-obra.js';
import { vaso } from './tolos.js';
import { carregarGLBLocal } from '../motor/assets.js';

const CHAO = .48;                                   // altura das lajes sobre a base do prédio
const LAJE = [0xa89c84, 0x9d917a, 0xb1a58d, 0x968a73, 0xa39780], JUNTA = 0x7d7058;
const REBOCO = 0xcdbb98, SOCO = 0xab9b7d;
const MAD = 0x6a4224, MAD_CLARA = 0x8a5f36;
const COLUNAS = [-5.85, -1.95, 1.95, 5.85];         // internas, no meio do salão (planta)
const PAINEIS = [-7.75, -5.85, -3.9, -1.95, 1.95, 3.9, 5.85, 7.75];   // quatro de cada lado da entrada
const PAREDE_X = 8.53, PAREDE_Z = -2.19;            // faces internas
const LEIS = ['ΠΕΡΙ ΔΙΚΗΣ', 'ΠΕΡΙ ΤΕΛΩΝ', 'ΠΕΡΙ ΓΗΣ', 'ΠΕΡΙ ΣΤΡΑΤΕΙΑΣ', 'ΠΕΡΙ ΑΡΧΩΝ'];   // como na prancha

// Uma coluna da frente do próprio modelo (a segunda à direita do vão central), copiada para o meio do salão e alongada até a viga.
function fusteInterno(origem) {
  const g = origem.geometry.index ? origem.geometry.toNonIndexed() : origem.geometry;
  const at = g.attributes, p = at.position, nomes = ['position', 'normal', 'uv'].filter(n => at[n]);
  const saida = Object.fromEntries(nomes.map(n => [n, []]));
  const cx = .975, cz = 2.14, pe = .46, k = (4.2 - pe) / (3.78 - pe);
  for (let t = 0; t < p.count; t += 3) {
    if (![0, 1, 2].every(v => Math.abs(p.getX(t + v) - cx) < .5 && Math.abs(p.getZ(t + v) - cz) < .5)) continue;
    for (const n of nomes) for (let v = 0; v < 3; v++) for (let c = 0; c < at[n].itemSize; c++) saida[n].push(at[n].array[(t + v) * at[n].itemSize + c]);
  }
  for (let i = 0; i < saida.position.length; i += 3) { saida.position[i] -= cx; saida.position[i + 1] = pe + (saida.position[i + 1] - pe) * k; saida.position[i + 2] -= cz; }
  const nova = new THREE.BufferGeometry();
  for (const n of nomes) nova.setAttribute(n, new THREE.Float32BufferAttribute(saida[n], at[n].itemSize));
  return { geo: nova, material: origem.material };
}

function texLei() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const c = cv.getContext('2d');
  c.fillStyle = '#ead6ae'; c.fillRect(0, 0, 256, 320);
  c.fillStyle = '#4a3522'; c.textAlign = 'center';
  c.font = 'bold 23px Georgia, serif'; c.fillText('ΝΟΜΟΙ ΤΗΣ ΠΟΛΕΩΣ', 128, 44, 240);
  c.fillRect(28, 58, 200, 3);
  c.font = '24px Georgia, serif';
  LEIS.forEach((t, i) => c.fillText(t, 128, 104 + i * 46, 236));
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}

// mesa do 0 A.D. (a mesma do Bouleutério), no tamanho pedido; se não carregar, fica uma mesa de caixas
export function mesaDeMadeira(scene, x, y, z, larg, alt, fundo) {
  carregarGLBLocal('./modelos/0ad/props-table-rect.glb').then(({ scene: src }) => {
    const g = new THREE.Group(), o = src.clone(true);
    o.updateMatrixWorld(true);
    let caixa = new THREE.Box3().setFromObject(o);
    const tam = caixa.getSize(new THREE.Vector3());
    if (tam.z > tam.x !== fundo > larg) { o.rotation.y += Math.PI / 2; o.updateMatrixWorld(true); caixa = new THREE.Box3().setFromObject(o); caixa.getSize(tam); }
    const c = caixa.getCenter(new THREE.Vector3());
    o.position.x -= c.x; o.position.y -= caixa.min.y; o.position.z -= c.z;
    o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiply(new THREE.Color(0xe6b882)); m.material.emissive?.setHex(0x1c0f06); } });
    g.add(o); g.scale.set(larg / tam.x, alt / tam.y, fundo / tam.z); g.position.set(x, y, z); g.name = 'estoa-real-mesa';
    scene.add(g);
  }).catch(e => {
    console.warn('Mesa da Estoa Real indisponível; fica a mesa simples:', e.message);
    const R = novaObra();
    R.box('madeira', x, y + alt - .08, z, larg, .08, fundo, MAD_CLARA);
    for (const a of [-1, 1]) for (const b of [-1, 1]) R.box('madeira', x + a * (larg / 2 - .08), y, z + b * (fundo / 2 - .08), .08, alt - .08, .08, MAD);
    R.fechar(scene, 'estoa-real-mesa', { oclui: false });
  });
}

export function mobiliarEstoaReal(scene, { x: X, z: Z, y0 }, modelo, camera, gente) {
  const Y = y => y0 + y, C = Y(CHAO);
  const O = novaObra(), M = novaObra();            // O: paredes e vigas (seguram a câmera); M: chão e móveis
  const cx = (obra, k, x0, x1, ya, yb, z0, z1, cor) => obra.cx(k, X + x0, X + x1, ya, yb, Z + z0, Z + z1, cor);

  /* ---------- piso de lajes ---------- */
  cx(M, 'liso', -PAREDE_X, PAREDE_X, Y(.462), Y(.474), PAREDE_Z, 2.42, JUNTA);
  for (let j = 0, z = PAREDE_Z; z < 2.4; j++, z += .92) {
    for (let i = 0, x = -PAREDE_X - (j % 2) * .6; x < PAREDE_X; i++, x += 1.22) {
      cx(M, 'liso', Math.max(x, -PAREDE_X) + .012, Math.min(x + 1.22, PAREDE_X) - .012, Y(.466), C, z + .012, Math.min(z + .92, 2.42) - .012, LAJE[(i * 7 + j * 3 + (i * j) % 4) % LAJE.length]);
    }
  }

  /* ---------- paredes de reboco liso, com um soco de pedra ---------- */
  cx(O, 'liso', -PAREDE_X, PAREDE_X, Y(.47), Y(4.44), PAREDE_Z - .14, PAREDE_Z + .02, REBOCO);
  cx(O, 'liso', -PAREDE_X, PAREDE_X, Y(.47), Y(.8), PAREDE_Z + .02, PAREDE_Z + .05, SOCO);
  for (const s of [-1, 1]) {
    const lado = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    cx(O, 'liso', ...lado(PAREDE_X - .02, PAREDE_X + .06), Y(.47), Y(4.44), PAREDE_Z, 1.84, REBOCO);
    cx(O, 'liso', ...lado(PAREDE_X - .05, PAREDE_X - .02), Y(.47), Y(.8), PAREDE_Z, 1.84, SOCO);
  }

  /* ---------- quatro colunas internas, viga ao comprido e travessas até as paredes ---------- */
  // poros claro nas colunas, como na prancha: as da frente (vistas de dentro) e as quatro novas usam o mesmo material
  const portico = modelo.getObjectByName(THREE.PropertyBinding.sanitizeNodeName('Pórtico dórico e antas'));
  portico.material = portico.material.clone();
  portico.material.emissiveIntensity = .78;
  const fuste = fusteInterno(portico);
  const cilindro = new THREE.CylinderGeometry(.24, .3, 3.72, 10);
  for (const lx of COLUNAS) {
    const col = new THREE.Mesh(fuste.geo, fuste.material);
    col.position.set(X + lx, y0, Z); col.name = 'estoa-real-coluna-interna'; col.receiveShadow = true;
    scene.add(col);
    camera.parte(cilindro, 0, X + lx, Y(2.33), Z);
    addCirc(X + lx, Z, .3, 'estoa-real-interna');
  }
  cx(O, 'madeira', -PAREDE_X, PAREDE_X, Y(4.2), Y(4.48), -.16, .16, MAD);
  for (const lx of PAINEIS) cx(O, 'madeira', lx - .08, lx + .08, Y(4.26), Y(4.47), PAREDE_Z, 2.14, MAD_CLARA);

  /* ---------- oito painéis de leis entre as colunas da frente, virados para dentro ---------- */
  const texto = new THREE.MeshLambertMaterial({ map: texLei(), emissive: 0x33261a }), placa = new THREE.PlaneGeometry(1.0, 1.25);
  const caixaCamera = new THREE.BoxGeometry(1.2, 2.1, .12);
  for (const lx of PAINEIS) {
    const x = X + lx, z = Z + 2.0;
    for (const s of [-1, 1]) {
      M.box('madeira', x + s * .56, C, z, .09, 2.12, .09, MAD);
      M.box('madeira', x + s * .56, C, z - .03, .12, .08, .38, MAD);
    }
    for (const h of [.6, 2.0]) M.box('madeira', x, C + h, z, 1.21, .1, .09, MAD);
    M.box('madeira', x, C + .68, z + .012, 1.04, 1.34, .04, MAD_CLARA);
    for (const [dz, ry] of [[-.012, Math.PI], [.036, 0]]) {   // o texto aparece por dentro e para quem passa na praça
      const t = new THREE.Mesh(placa, texto); t.position.set(x, C + 1.35, z + dz); t.rotation.y = ry; t.name = 'estoa-real-lei'; scene.add(t);
    }
    camera.parte(caixaCamera, 0, x, C + 1.05, z);
    addOBB(x, z, .62, .1, 0, 'estoa-real-leis', [-1e9, C + 2.3]);
  }

  /* ---------- bancos de madeira com encosto, junto da parede norte ---------- */
  for (const lx of [1.1, 3.05, 5.0]) {
    const x = X + lx, z = Z - 1.82;
    M.box('madeira', x, C + .42, z, 1.7, .08, .5, MAD_CLARA);
    for (const a of [-.77, .77]) {
      for (const b of [-.2, .2]) M.box('madeira', x + a, C, z + b, .09, .42, .09, MAD);
      M.box('madeira', x + a, C + .42, z - .23, .09, .62, .08, MAD);
    }
    for (const h of [.72, .94]) M.box('madeira', x, C + h, z - .23, 1.7, .11, .05, MAD_CLARA);
    addOBB(x, z, .86, .3, 0, 'estoa-real-bancos', [-1e9, C + 1.1]);
  }

  /* ---------- mesa do escriba, no canto nordeste ---------- */
  {
    const x = X + 7.1, z = Z - 1.2, xc = X + 7.82;
    mesaDeMadeira(scene, x, C, z, .72, .78, 1.3);
    M.box('madeira', x, C + .78, z - .15, .3, .035, .4, MAD);
    M.box('liso', x, C + .815, z - .15, .24, .008, .32, 0x6b5638);
    vaso(M, x - .12, C + .78, z + .42, .09, .22, 0x2a1c14);
    M.box('madeira', xc, C + .4, z, .46, .08, .5, MAD_CLARA);
    M.box('madeira', xc + .22, C + .48, z, .06, .6, .48, MAD);
    for (const a of [-.18, .18]) for (const b of [-.2, .2]) M.box('madeira', xc + a, C, z + b, .07, .41, .07, MAD);
    addOBB(x, z, .38, .68, 0, 'estoa-real-mesa', [-1e9, C + 1.1]);
    addCirc(xc, z, .3, 'estoa-real-escriba', [-1e9, C + 1.6]);
  }

  /* ---------- duas mesinhas com ânfora e rolos, entre as colunas internas ---------- */
  const rolo = new THREE.CylinderGeometry(.055, .055, .5, 10).rotateZ(Math.PI / 2);
  for (const lx of [-3.9, 3.9]) {
    const x = X + lx, z = Z - .02;
    mesaDeMadeira(scene, x, C, z, 1.05, .72, .52);
    vaso(M, x - .3, C + .72, z, .13, .46, 0x2a1c14);
    for (const [a, b, h] of [[.18, -.1, 0], [.2, .04, 0], [.19, -.03, .09]]) M.parte('liso', rolo, 0xd9c394, x + a, C + .775 + h, z + b);
    addOBB(x, z, .55, .29, 0, 'estoa-real-mesa', [-1e9, C + 1.1]);
  }

  /* ---------- pedra do juramento, no chão diante da colunata ---------- */
  {
    const x = X + 3.9, z = Z + 4.25, y = groundY(x, z);
    M.box('liso', x, y - .05, z, 2.6, .36, .62, 0xbab29f);
    M.box('liso', x + .06, y + .31, z - .01, 2.38, .07, .52, 0xc8c1ae);
    addOBB(x, z, 1.3, .31, 0, 'estoa-real-lithos', [-1e9, y + .7]);
  }

  O.fechar(scene, 'estoa-real-int');
  M.fechar(scene, 'estoa-real-moveis', { oclui: false });

  /* ---------- o escriba sentado e quatro pessoas lendo as leis ---------- */
  const G = gente.grupo(scene, X, Z);
  gente.poe(G, gente.sentada({ tunic: 0x35547a, beard: true }, X + 7.82, C + .48, Z - 1.2, -Math.PI / 2));
  // só nas pontas, para não fechar o corredor entre os painéis e as mesinhas
  const leitores = [[-7.95, 1.32, .25, 0xe6dcc4, 0x7a3b2b, true], [-7.95, .2, .9, 0xd8c6a4, null, false], [7.75, 1.3, -.1, 0xcbb994, 0x3f5a70, true]];
  leitores.forEach(([lx, lz, giro, tunic, himation, beard], i) => {
    const f = gente.poe(G, gente.emPe({ tunic, himation, beard }, X + lx, C, Z + lz, giro));
    if (i % 2 === 0) f.gesture = i + 2;
    addCirc(X + lx, Z + lz, .3, 'estoa-real-leitor', [-1e9, C + 1.6]);
  });

  // com Nikos dentro, a câmera chega mais perto e mais baixa, sob as vigas
  salao({ x0: X - 8.5, x1: X + 8.5, z0: Z + PAREDE_Z, z1: Z + 2.0, cam: { dist: 4, pitch: .3 } });
}
