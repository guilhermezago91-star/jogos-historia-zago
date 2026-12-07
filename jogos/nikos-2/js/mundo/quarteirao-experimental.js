// Quarteirão experimental block_022 (Etapa 1A, 06/12/2026; experimental, aguarda aprovação do professor).
// Alternativa B: sete casas contíguas (biblioteca residencial, alturas na escala do Nikos: modelos/residencial/casas-q022/),
// muros de 2,3 u nos pátios voltados para a rua e poucos objetos do dia a dia nos pátios.
// Só com ?quarteirao=novo (ou Q022_PADRAO='novo' em config.js). Nesta etapa é só visual: a colisão do bloco antigo continua
// inteira (addPoly 'block:block_022') e o prisma antigo só some DEPOIS que todas as casas carregaram (NIK-006/NIK-007).
import { Q022_NOVO } from '../config.js';
import { Hg } from './planta.js';
import { Batch } from './geometria.js';
import { OLIVE_CROWN, OLIVE_TRUNK } from './vegetacao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';

const PASTA = 'modelos/residencial/casas-q022/';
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

export const Q022_ESTADO = { ativo: Q022_NOVO, pronto: false, falhou: false, casas: [], muros: MUROS.length, tris: 0, malhas: 0, antigoOculto: false };

export function construirQuarteirao022(scene, blocoAntigo) {
  if (!Q022_NOVO) return Promise.resolve(false);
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
      grupo.add(murosEObjetos());
      scene.add(grupo);
      // só agora, com tudo carregado, o prisma antigo sai de vista (a colisão dele continua nesta etapa)
      if (blocoAntigo) { blocoAntigo.visible = false; Q022_ESTADO.antigoOculto = true; }
      grupo.traverse(o => { if (o.isMesh) { Q022_ESTADO.malhas++; const g = o.geometry; Q022_ESTADO.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      Q022_ESTADO.pronto = true;
      return true;
    })
    .catch(e => { console.warn('Quarteirão experimental 022 não carregado; fica o bloco antigo:', e && e.message); Q022_ESTADO.falhou = true; return false; });
}

// Muros e objetos dos pátios numa malha só (uma chamada de desenho).
function murosEObjetos() {
  const bt = new Batch(), chao = (x, z) => Hg(x, z);
  const REBOCO = 0xd8c3a0, CAPA = 0xa4573a, PEDRA = 0xb9ad98, MADEIRA = 0x7a5634, BARRO = 0xb06a45, TERRA = 0x6d5a3c, VERDE = 0x6f7f45, CESTO = 0xb8955a;
  for (const linha of MUROS) for (let i = 0; i < linha.length - 1; i++) {
    const [ax, az] = linha[i], [bx, bz] = linha[i + 1], L = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2;
    const ang = Math.atan2(-(bz - az), bx - ax), y = Math.min(chao(ax, az), chao(bx, bz)) - .1;
    bt.box(cx, y, cz, L + MURO_E, .35, MURO_E + .06, ang, PEDRA);                    // embasamento de pedra
    bt.box(cx, y + .35, cz, L + MURO_E, MURO_H + .1 - .35, MURO_E, ang, REBOCO);
    bt.box(cx, y + MURO_H + .1, cz, L + MURO_E + .1, .1, MURO_E + .14, ang, CAPA);  // capa de telha
  }
  // P1: poço e oliveira (pátio da B5)
  const poco = (x, z) => { const y = chao(x, z); bt.parte(new THREE.CylinderGeometry(.62, .7, .75, 10), PEDRA, x, y + .375, z); bt.parte(new THREE.CylinderGeometry(.48, .48, .02, 10), 0x3f5560, x, y + .76, z); };
  poco(-77.6, -106.9);
  { const x = -74.2, z = -107.0, y = chao(x, z); bt.parte(OLIVE_TRUNK, 0x6b5a45, x, y, z, { sx: .7, sy: .7, sz: .7 }); bt.parte(OLIVE_CROWN, 0x7d8a55, x, y, z, { sx: .7, sy: .7, sz: .7 }); }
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
  const m = bt.mesh(); m.name = 'quarteirão 022 · muros e pátios';
  return m;
}
