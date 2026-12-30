// Quarteirão experimental block_022 (D-076, 06/12/2026; aprovada pelo professor).
// Alternativa B: sete casas contíguas (biblioteca residencial, alturas na escala do Nikos: modelos/residencial/casas-q022/),
// muros de 2,3 u nos pátios voltados para a rua e poucos objetos do dia a dia nos pátios.
// Ligado por padrão (Q022_PADRAO='novo' em config.js); ?quarteirao=antigo desliga. O prisma antigo e o colisor dele ('block:block_022') só saem
// DEPOIS que todas as casas carregaram (NIK-006/NIK-007); se algo falhar na troca, o bloco antigo volta inteiro.
// Colisão (1C): uma caixa por lote de casa (casa + quintal próprio, portas cenográficas), caixas/polígonos nos pátios privados;
// só a viela V1 (2,2 u, da margem do Erídano até o largo nos fundos da B6) fica livre para andar.
// Reaproveitar noutro quarteirão (não feito): o que é do 022 está só nas tabelas CASAS, MUROS e PATIOS; o resto não depende do lugar.
import { Q022_NOVO, TESTE } from '../config.js';
import { D, Hg } from './planta.js';
import { addOBB, addPoly, removerColisores, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { OLIVE_CROWN, OLIVE_TRUNK } from './vegetacao.js';
import { ARVORES_NOVAS, colocarPeca } from '../motor/assets.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';

// ?q022falha (só com #teste): pasta inexistente, para o teste de fumaça conferir que o bloco antigo fica inteiro se um GLB falhar
const PASTA = TESTE && /q022falha/.test(location.search) ? 'modelos/residencial/q022-falha-de-teste/' : 'modelos/residencial/casas-q022/';
const G = Math.PI / 180;
// id, GLB, centro do lote (x, z), giro (graus; frente da casa = +Z local), lote (largura, fundo). Planta: docs/img/quarteirao-022/.
const CASAS = [
  ['B1', 'H06_A_Comerciante', -56.5, -91.5, 0, 7, 9],           // loja, frente para a margem do Erídano (sul)
  ['B2', 'H01_A_Popular', -62.5, -91.0, 1.5, 5, 7],
  ['B3', 'H02_C_PatioPopular', -70.2, -91.8, -1, 6, 8],         // sobrado
  ['B4', 'H01_A_Popular', -77.05, -92.24, -26.57, 5, 7],        // paralela ao chanfro sudoeste
  ['B5', 'H03_C_Intermediaria', -76.5, -101.0, -92, 8, 9],      // frente para a ruela oeste
  ['B6', 'H04_C_Abastada', -66.0, -102.1, 181, 12, 13],         // sobrado, frente para a ruela norte
  ['B7', 'H05_B_Artesao', -56.0, -105.5, 180, 6, 7]             // oficina, frente para a ruela norte
];
// Muros dos pátios nas ruas (linha do eixo, já 0,2 u para dentro da borda do quarteirão); altura 2,3 u (pedido: ≥ 2,2).
const MUROS = [
  [[-72, -108.8], [-80.8, -108.8], [-80.8, -105]],   // P1: pátio da B5 (ruelas norte e oeste)
  [[-60, -108.8], [-59, -108.8]],                     // P2: fecho junto à B7
  [[-53.2, -102], [-53.2, -96]],                       // P2: pátio de trabalho da B7 (ruela leste)
  [[-76.3, -88.2], [-73.2, -88.0]],                    // P3: antepátio entre B4 e B3 (margem)
  [[-80.8, -97], [-80.8, -90.1]]                       // P4: horta da B4 (ruela oeste)
];
const MURO_H = 2.3, MURO_E = .4;
// Pátios privados (sem acesso): retângulos [x0, x1, z0, z1] ou polígonos. Planta e áreas: docs/img/quarteirao-022/propostas-etapa0.html.
const PATIOS = [
  ['P1', [-81, -72, -109, -105]],
  ['P2', [-60, -59, -109, -102]], ['P2', [-60, -53, -102, -96]],
  ['P3', [[-76.38, -87.99], [-75.06, -87], [-73.2, -87], [-73.2, -94.0]]],
  ['P4', [[-81, -89.97], [-79.0, -88.97], [-77.72, -96.49], [-77.72, -97], [-81, -97]]],
  ['P5', [[-77.72, -96.49], [-73.25, -94.25], [-73.2, -95.8], [-72, -95.8], [-72, -97], [-77.72, -97]]]
];
const FUNDIR = true;   // junta as malhas das sete casas por material (menos chamadas de desenho; as casas não têm interior aqui)
const FOLGA = .1;   // u: a caixa do lote fica 0,1 u para dentro (as paredes do gerador ficam ~0,1–0,2 u dentro do lote)

export const Q022_ESTADO = { ativo: Q022_NOVO, pronto: false, falhou: false, casas: [], muros: MUROS.length, tris: 0, malhas: 0, antigoOculto: false, colisores: 0, oclusores: 0 };

export function construirQuarteirao022(scene, blocoAntigo) {
  if (!Q022_NOVO) return Promise.resolve(false);
  Object.defineProperty(Q022_ESTADO, 'antigo', { value: blocoAntigo, enumerable: false });   // para os testes
  const nomes = [...new Set(CASAS.map(c => c[1]))];
  return Promise.all(nomes.map(n => carregarGLBLocal(PASTA + n + '.glb')))
    .then(gs => {
      const glb = Object.fromEntries(nomes.map((n, i) => [n, gs[i]]));
      const grupo = new THREE.Group(); grupo.name = 'quarteirão experimental 022';
      for (const [id, nome, x, z, rot, w, d] of CASAS) {
        const r = rot * G, cs = Math.cos(r), sn = Math.sin(r);
        let lo = 1e9, hi = -1e9;
        for (let a = -.5; a <= .5; a += .125) for (let b = -.5; b <= .5; b += .125) {
          const h = Hg(x + a * w * cs + b * d * sn, z - a * w * sn + b * d * cs); lo = Math.min(lo, h); hi = Math.max(hi, h);
        }
        const g = glb[nome].scene.clone(true);
        g.position.set(x, hi + .02, z); g.rotation.y = r; g.name = id + ' ' + nome; corrigirMateriais(g); grupo.add(g);
        Q022_ESTADO.casas.push({ id, glb: nome, x, z, rot, cota: +(hi + .02).toFixed(3), desnivel: +(hi - lo).toFixed(3) });
      }
      Q022_ESTADO.raizes = grupo.children.slice();   // as casas antes de juntar as malhas: as tochas procuram a porta nelas
      // paredes, telhados e andar de cima barram a câmera; móveis, escadas e objetos dos pátios não
      const barra = o => /^(Alvenaria|Cobert|Pavimento)/.test(o.name) || /^(Alvenaria|Cobert|Pavimento)/.test(o.parent.name);
      const final = FUNDIR ? fundir(grupo, barra) : grupo, ocl = [];
      // a câmera testa as malhas de cada casa (fora da cena, só para o raio): com as malhas juntas, cada raio percorreria
      // o quarteirão inteiro (medido: 6,1 ms por raio, contra 0,11 ms casa a casa)
      grupo.traverse(o => { if (o.isMesh && barra(o)) ocl.push(o); });
      const [muros, objetos] = murosEObjetos(); final.add(muros, objetos); ocl.push(muros);
      trocar(scene, blocoAntigo, final, ocl);
      final.traverse(o => { if (o.isMesh) { Q022_ESTADO.malhas++; const g = o.geometry; Q022_ESTADO.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      Q022_ESTADO.pronto = true;
      return true;
    })
    .catch(e => { console.warn('Quarteirão experimental 022 não carregado; fica o bloco antigo:', e && e.message); Q022_ESTADO.falhou = true; return false; });
}

// Junta todas as malhas das casas numa malha por material (e por "barra a câmera ou não"). Só posição e normal: os materiais
// das casas não têm textura. Devolve um grupo novo; as casas originais não vão para a cena.
function fundir(grupo, barra) {
  grupo.updateMatrixWorld(true);
  const lotes = new Map();
  grupo.traverse(o => {
    if (!o.isMesh) return;
    const mat = o.material, chave = (barra(o) ? 'o|' : 'n|') + mat.name + '|' + mat.color.getHexString() + '|' + mat.side;
    if (!lotes.has(chave)) lotes.set(chave, { mat, barra: barra(o), partes: [] });
    lotes.get(chave).partes.push(o);
  });
  const out = new THREE.Group(); out.name = grupo.name;
  const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const { mat, barra: b, partes } of lotes.values()) {
    let nv = 0, ni = 0;
    for (const m of partes) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const m of partes) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pos.set([v.x, v.y, v.z], (ov + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (ov + i) * 3);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.getX(i) + ov;
      else for (let i = 0; i < n; i++) idx[oi + i] = i + ov;
      ov += n; oi += g.index ? g.index.count : n;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat); mesh.name = 'q022 · ' + mat.name; mesh.userData.barra = b; out.add(mesh);
  }
  return out;
}

// Troca o bloco antigo pelo novo de uma vez. Se qualquer passo falhar, desfaz tudo e o bloco antigo fica como era.
function trocar(scene, antigo, grupo, ocl) {
  const TAG = 'q022', velhos = antigo ? antigo.children.filter(m => OCLUSORES.includes(m)) : [];
  try {
    for (const [id, , x, z, rot, w, d] of CASAS) addOBB(x, z, w / 2 - FOLGA, d / 2 - FOLGA, -rot * G, TAG), Q022_ESTADO.colisores++;
    for (const [, f] of PATIOS) {
      if (typeof f[0] === 'number') addOBB((f[0] + f[1]) / 2, (f[2] + f[3]) / 2, (f[1] - f[0]) / 2, (f[3] - f[2]) / 2, 0, TAG);
      else addPoly(f.concat([f[0]]), TAG);
      Q022_ESTADO.colisores++;
    }
    scene.add(grupo); OCLUSORES.push(...ocl); Q022_ESTADO.oclusores = ocl.length;
    removerColisores('block:block_022');
    if (antigo) { scene.remove(antigo); for (const m of velhos) OCLUSORES.splice(OCLUSORES.indexOf(m), 1); Q022_ESTADO.antigoOculto = true; }
  } catch (e) {
    removerColisores(TAG); removerColisores('block:block_022');
    const b = D.urban_blocks.find(b => b.id === 'block_022'); addPoly(b.polygon.slice(), 'block:block_022');
    scene.remove(grupo); for (const m of ocl) { const i = OCLUSORES.indexOf(m); if (i >= 0) OCLUSORES.splice(i, 1); }
    if (antigo) { scene.add(antigo); for (const m of velhos) if (!OCLUSORES.includes(m)) OCLUSORES.push(m); }
    Q022_ESTADO.colisores = Q022_ESTADO.oclusores = 0; Q022_ESTADO.antigoOculto = false;
    throw e;
  }
}

// Muros (uma malha, barra a câmera) e objetos dos pátios (outra malha): duas chamadas de desenho.
function murosEObjetos() {
  const mb = new Batch(), chao = (x, z) => Hg(x, z);
  const REBOCO = 0xd8c3a0, CAPA = 0xa4573a, PEDRA = 0xb9ad98, MADEIRA = 0x7a5634, BARRO = 0xb06a45, TERRA = 0x6d5a3c, VERDE = 0x6f7f45, CESTO = 0xb8955a;
  for (const linha of MUROS) for (let i = 0; i < linha.length - 1; i++) {
    const [ax, az] = linha[i], [bx, bz] = linha[i + 1], L = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2;
    const ang = Math.atan2(-(bz - az), bx - ax), y = Math.min(chao(ax, az), chao(bx, bz)) - .1;
    mb.box(cx, y, cz, L + MURO_E, .35, MURO_E + .06, ang, PEDRA);                    // embasamento de pedra
    mb.box(cx, y + .35, cz, L + MURO_E, MURO_H + .1 - .35, MURO_E, ang, REBOCO);
    mb.box(cx, y + MURO_H + .1, cz, L + MURO_E + .1, .1, MURO_E + .14, ang, CAPA);  // capa de telha
  }
  const bt = new Batch();
  // P1: poço e oliveira (pátio da B5)
  const poco = (x, z) => { const y = chao(x, z); bt.parte(new THREE.CylinderGeometry(.62, .7, .75, 10), PEDRA, x, y + .375, z); bt.parte(new THREE.CylinderGeometry(.48, .48, .02, 10), 0x3f5560, x, y + .76, z); };
  poco(-77.6, -106.9);
  { const x = -74.2, z = -107.0, y = chao(x, z); if (!ARVORES_NOVAS) { bt.parte(OLIVE_TRUNK, 0x6b5a45, x, y, z, { sx: .7, sy: .7, sz: .7 }); bt.parte(OLIVE_CROWN, 0x7d8a55, x, y, z, { sx: .7, sy: .7, sz: .7 }); } }
  // P2: pátio de trabalho da B7: lenha, cestos e ânforas
  const lenha = (x, z, r) => { const y = chao(x, z); for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) bt.parte(new THREE.CylinderGeometry(.09, .09, 1.5, 6), MADEIRA, x + Math.cos(r) * 0, y + .1 + k * .17, z + (j - (3 - k) / 2) * .19, { rz: Math.PI / 2, ry: r }); };
  lenha(-56.0, -100.2, 0);
  const anfora = (x, z, s = 1) => { const y = chao(x, z); bt.parte(new THREE.LatheGeometry([[0, 0], [.16, .02], [.3, .35], [.32, .6], [.22, .9], [.12, 1.02], [.14, 1.12], [0, 1.12]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 10), BARRO, x, y, z); };
  const cesto = (x, z) => { const y = chao(x, z); bt.parte(new THREE.CylinderGeometry(.32, .25, .38, 9), CESTO, x, y + .19, z); };
  anfora(-58.3, -97.4); anfora(-57.6, -97.2, .85); cesto(-54.5, -97.6); cesto(-55.1, -97.2);
  // P3: antepátio: dois vasos e um banco de pedra junto ao muro
  anfora(-74.3, -89.3, .7); anfora(-73.8, -89.7, .6);
  { const x = -74.6, z = -88.7, y = chao(x, z); bt.box(x, y, z, 1.3, .42, .4, 0, PEDRA); }
  // P4: horta e forno da B4
  { const x = -80.0, z = -95.2, y = chao(x, z); bt.box(x, y, z, 1.5, .18, 2.4, 0, TERRA);
    for (let k = -2; k <= 2; k++) bt.parte(new THREE.IcosahedronGeometry(.2, 0), VERDE, x + (k % 2) * .35, y + .25, z + k * .42); }
  { const x = -80.1, z = -92.6, y = chao(x, z); bt.parte(new THREE.SphereGeometry(.65, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xb38a5e, x, y, z); }
  // P5: quintal de fundo: pithos
  anfora(-75.4, -96.3, 1.25);
  const muros = mb.mesh(), obj = bt.mesh(); muros.name = 'quarteirão 022 · muros'; obj.name = 'quarteirão 022 · objetos dos pátios'; if (ARVORES_NOVAS) colocarPeca('gregos/olive-grove-set.glb', 'OliveTree_A', obj, { x: -74.2, y: chao(-74.2, -107), z: -107, s: .2 });
  return [muros, obj];
}
