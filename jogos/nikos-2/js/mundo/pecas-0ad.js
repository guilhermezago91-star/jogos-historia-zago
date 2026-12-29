// Cinco peças do 0 A.D. que o Nikos 1.0 já usava e o 2.0 ainda não (D-072): santuário pequeno (shrine1), santuário redondo (shrine2),
// armazém (storehouse) de bairros.glb; sítio (farm) e curral (corral) de campo.glb. Arquivos só lidos de ../nikos/modelos/0ad/ (D-004).
// No 1.0 as posições eram sorteadas; aqui são fixas, escolhidas na Planta C v1.6 em chão livre: nada sobre via, quarteirão, rio, cartão,
// conversa ou pessoa, e fora das regiões consolidadas. Santuários e armazéns ficam nos bairros ao redor da Ágora e ao pé da Acrópole; sítio
// e curral, no campo fora da muralha. Escalas menores que as do 1.0 (que usava 5,6 / 10 / 14 / 11), na linha das oficinas do Cerâmico (D-051).
// As colisões nascem na construção, a partir das medidas gravadas abaixo (conferidas no GLB pelo teste): funcionam mesmo se o modelo
// falhar ou estiver oculto. Padrão do ceramico.js: perto de Nikos o modelo; mais longe, um bloco simples (armazéns, sítio e curral); muito longe, nada.
import { P } from '../estado.js';
import { groundY, addOBB, addCirc, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB, carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { CAMPO_NOVO } from '../config.js';

// medidas do nó no GLB, em unidades do modelo (x, altura sobre o chão do 0 A.D., z); maior lado em jogo = tam (u)
export const NATIVO = {
  shrine1: { arq: '0ad/bairros.glb', tam: 5, tag: 'santuario-0ad', size: [.647, .421, .507], cor: 0xcfc6b0, bloco: false, perto: 75, frac: .44 },
  shrine2: { arq: '0ad/bairros.glb', tam: 5, tag: 'santuario-0ad', size: [15.364, 11.6, 15.364], cor: 0xcfc6b0, bloco: false, perto: 75, redondo: true, frac: .46 },
  storehouse: { arq: '0ad/bairros.glb', tam: 8, tag: 'armazem-0ad', size: [.377, .304, .387], cor: 0xbfae8a, bloco: true, perto: 90, frac: .46 },
  farm: { arq: '0ad/campo.glb', tam: 12, tag: 'sitio-0ad', size: [.425, .198, .32], cor: 0xb8a07c, bloco: true, perto: 110, frac: .46 },
  corral: { arq: '0ad/campo.glb', tam: 9, tag: 'curral-0ad', size: [.408, .214, .378], cor: 0x9a8a6a, bloco: true, perto: 110, frac: .46 }
};
// ry = giro da frente (a frente do modelo é +z; aqui aponta para a via mais próxima)
const SITIOS = [
  { k: 'shrine1', x: 13.5, z: -94, ry: -1.47, onde: 'Ágora, norte (entre a estrada do norte e os quarteirões)' },
  { k: 'shrine1', x: -3.5, z: 101, ry: 2.27, onde: 'pé da Acrópole, a oeste (estrada do teatro)' },
  { k: 'shrine2', x: -4, z: -118, ry: 1.6, onde: 'Ágora, norte (entre a estrada do norte e o Pórtico Pintado)' },
  { k: 'shrine2', x: 137, z: 157, ry: -2.32, onde: 'pé da Acrópole, ao sul do teatro' },
  { k: 'storehouse', x: 142.5, z: 55, ry: -.76, onde: 'pé da Acrópole, a leste (estrada do Olimpieion)' },
  { k: 'storehouse', x: 143.5, z: 130.5, ry: -2.32, onde: 'pé da Acrópole, a leste do teatro' },
  { k: 'storehouse', x: 123, z: 160.5, ry: -2.32, onde: 'pé da Acrópole, ao sul do teatro' },
  { k: 'farm', x: 190, z: -150, ry: 2.65, onde: 'campo a nordeste, fora da muralha (perto das Fazendas e currais)' },
  { k: 'corral', x: 205, z: -150, ry: 2.65, onde: 'campo a nordeste, ao lado do sítio' }
];
const LONGE = 170, HIST = 3;     // u: até aqui os armazéns, o sítio e o curral viram bloco; depois, nada. HIST evita piscar na fronteira
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export const PECAS_0AD = { sitios: [], kits: {}, blocos: null, pronto: false, falhou: false, gp: null };

// `carregar` só muda nos testes (simula o GLB que falha); no jogo é sempre carregarGLB
export function construirPecas0ad(scene, carregar = carregarGLB) {
  const g = new THREE.Group(); scene.add(g); PECAS_0AD.gp = g;
  const occ = new Batch();
  for (const def of SITIOS) {
    const n = NATIVO[def.k], sc = n.tam / Math.max(n.size[0], n.size[2]);
    const w = n.size[0] * sc, h = n.size[1] * sc, d = n.size[2] * sc;
    // assenta no relevo: o chão mais alto da pegada (a saia de fundação do modelo cobre o lado mais baixo)
    const c = Math.cos(def.ry), s = Math.sin(def.ry);
    let y = -1e9;
    for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) y = Math.max(y, groundY(def.x + (a * w * c + b * d * s) / 2, def.z + (-a * w * s + b * d * c) / 2));
    const sit = { ...def, y, sc, w, h, d, estado: 'nada', M: matriz(def.x, y, def.z, def.ry, sc, sc, sc) };
    // colisão pela posição da peça (não depende do GLB nem de ele estar visível)
    if (n.redondo) { sit.R = w * n.frac; addCirc(def.x, def.z, sit.R, n.tag); }
    else { sit.hx = w * n.frac; sit.hz = d * n.frac; addOBB(def.x, def.z, sit.hx, sit.hz, -def.ry, n.tag); }
    // a câmera não entra nas peças (caixa de contorno um pouco menor que a colisão)
    occ.box(def.x, y, def.z, n.redondo ? sit.R * 1.6 : w * .7, h * .85, n.redondo ? sit.R * 1.6 : d * .7, def.ry, 0);
    sit.Mb = matriz(def.x, y - .05, def.z, def.ry, w * .94, h * .8, d * .94);
    PECAS_0AD.sitios.push(sit);
  }
  const om = occ.mesh(); om.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(om); OCLUSORES.push(om);
  // blocos simples (de longe, ou no lugar de um modelo que não carregou): uma malha instanciada para todos
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const blocos = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), SITIOS.length);
  PECAS_0AD.sitios.forEach((s, i) => { blocos.setColorAt(i, new THREE.Color(NATIVO[s.k].cor)); blocos.setMatrixAt(i, ZERO); });
  blocos.frustumCulled = false; blocos.visible = false; blocos.receiveShadow = true; g.add(blocos); PECAS_0AD.blocos = blocos;
  // modelos: um kit por peça (um InstancedMesh por parte do modelo, com todas as cópias da peça)
  const arquivos = [...new Set(Object.values(NATIVO).map(n => n.arq))];
  Promise.all(arquivos.map(a => carregar(a).then(gl => [a, gl]))).then(lista => {
    const gls = Object.fromEntries(lista);
    for (const k of Object.keys(NATIVO)) {
      const sits = PECAS_0AD.sitios.filter(s => s.k === k); if (!sits.length) continue;
      try {
        if (BARRIS[k] && CAMPO_NOVO) trocarBarris(gls[NATIVO[k].arq].scene.getObjectByName(k), BARRIS[k], sits[0], g);
        const kit = criarKit(gls[NATIVO[k].arq], k, true);
        const ims = instanciarKit(kit, sits.map(s => s.M), g); ims.forEach(im => { im.visible = false; im.count = 0; });
        PECAS_0AD.kits[k] = { kit, ims, sits };
      } catch (e) { PECAS_0AD.falhou = true; console.warn('Peça do 0 A.D. não montada:', k, e && e.message); }   // as outras seguem; esta fica como bloco
    }
    PECAS_0AD.pronto = true; atualizar(true);
  }).catch(e => { PECAS_0AD.falhou = true; console.warn('Peças do 0 A.D. (santuários, armazéns, sítio e curral) não carregadas:', e && e.message); atualizar(true); });
  return PECAS_0AD;
}

// Os barris de madeira do estábulo e do sítio não são de Atenas em 415 a.C. (lá se guardava em vaso de barro): saem da cópia usada aqui
// e entram talhas no lugar (D-176). O arquivo do 0 A.D. não muda. Caixas em volta de cada barril, nas medidas do modelo.
const BARRIS = { corral: [[-.109, -.002, -.182, -.067, .049, -.136], [-.156, -.002, -.189, -.110, .040, -.137]], farm: [[-.164, -.002, -.124, -.115, .056, -.079], [-.059, .005, .006, -.027, .043, .041]] };
function trocarBarris(no, caixas, s, g) {
  let tirados = 0;
  no.traverse(o => {
    if (!o.isMesh || tirados) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count, fica = [], em = (i, b) => p.getX(i) >= b[0] && p.getX(i) <= b[3] && p.getY(i) >= b[1] && p.getY(i) <= b[4] && p.getZ(i) >= b[2] && p.getZ(i) <= b[5];
    if (/^mesh_[04]$/.test(o.name)) return;   // paredes e carroça: nada a tirar
    let q = 0; for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); if (caixas.some(b => t.every(v => em(v, b)))) q++; else fica.push(...t); }
    if (q >= 40) { tirados = q; o.geometry = o.geometry.clone(); o.geometry.setIndex(fica); }
  });
  PECAS_0AD.barris = (PECAS_0AD.barris || 0) + tirados; if (!tirados) return;
  carregarGLBLocal('modelos/campo/campo.glb').then(gl => {
    corrigirMateriais(gl.scene); const t = gl.scene.children.find(o => /^Talhas/.test(o.name)).clone(true), n = caixas === BARRIS.corral ? 2 : 1, c = i => caixas.slice(0, n).reduce((q, r) => q + (r[i] + r[i + 3]) / 2 / n, 0), v = new THREE.Vector3(c(0), 0, c(2)).applyMatrix4(s.M);
    t.position.set(v.x, groundY(v.x, v.z), v.z); t.rotation.y = s.ry; g.add(t);
  }).catch(e => console.warn('Talhas do sítio indisponíveis:', e && e.message));
}

// perto: o modelo; longe: um bloco (armazéns, sítio, curral) ou nada (santuários); sem o modelo, o bloco fica no lugar dele
function atualizar(forcar) {
  let mudou = !!forcar;
  for (const s of PECAS_0AD.sitios) {
    const n = NATIVO[s.k], d = Math.hypot(P.x - s.x, P.z - s.z);
    const novo = d < n.perto + (s.estado === 'modelo' ? HIST : -HIST) ? 'modelo' : n.bloco && d < LONGE + (s.estado === 'bloco' ? HIST : -HIST) ? 'bloco' : 'nada';
    if (novo !== s.estado) { s.estado = novo; mudou = true; }
  }
  if (!mudou) return;
  const t = new THREE.Matrix4();
  for (const k in PECAS_0AD.kits) {
    const { kit, ims, sits } = PECAS_0AD.kits[k], ativas = sits.filter(s => s.estado === 'modelo');
    ims.forEach((im, pi) => { ativas.forEach((s, j) => { t.multiplyMatrices(s.M, kit.parts[pi].m); im.setMatrixAt(j, t); }); im.count = ativas.length; im.visible = ativas.length > 0; im.instanceMatrix.needsUpdate = true; });
  }
  let algum = false;
  PECAS_0AD.sitios.forEach((s, i) => {
    const semModelo = !PECAS_0AD.kits[s.k] && (PECAS_0AD.pronto || PECAS_0AD.falhou), mostra = s.estado === 'bloco' || (s.estado === 'modelo' && semModelo);
    PECAS_0AD.blocos.setMatrixAt(i, mostra ? s.Mb : ZERO); algum = algum || mostra;
  });
  PECAS_0AD.blocos.visible = algum; PECAS_0AD.blocos.instanceMatrix.needsUpdate = true;
}
export function atualizarPecas0ad() { if (PECAS_0AD.sitios.length) atualizar(false); }
