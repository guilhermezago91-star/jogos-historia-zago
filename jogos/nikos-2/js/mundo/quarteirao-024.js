// "Vida de bairro" no quarteirão 024 (D-150), aprovado pelo professor. ?quarteirao024=antigo volta ao bloco simples.
// Poço da esquina, casa da tecelã e pátio do escultor, modelados a partir da prancha "Vida de Bairro em Atenas, 415 a.C.".
// Como no 022 e no 056, o bloco simples só sai depois que os três modelos carregaram; se algo falhar, ele fica.
import { Q024_NOVO } from '../config.js';
import { Hg } from './planta.js';
import { agendar } from '../motor/tarefas.js';
import { addOBB, removerColisores, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { criarGente024, ativarGente024, atualizarGente024 } from './gente-024.js';

export const INICIO_024 = [-6, -82, Math.PI];   // na rua do sul, de frente para o poço e a casa da tecelã
export const Q024_ESTADO = { ativo: Q024_NOVO, pronto: false, falhou: false, pecas: [], colisores: 0 };

const PASTA = 'modelos/quarteirao-024/';
// arquivo, giro (a frente da peça é +Z) e onde encostar no quarteirão (x -15 a ~1, z -109 a -87)
const PECAS = [
  ['casa-da-tecela', -90, { minX: -14.9, maxZ: -87.1 }],     // frente para a rua oeste
  ['poco-da-esquina', 0, { minX: -6.3, maxZ: -87.1 }],       // esquina aberta para a rua do sul
  ['patio-do-escultor', 180, { maxX: .5, minZ: -108.9 }]     // portão para a rua do norte
];
const CELULA = .4;
let gente = null;
export const atualizarQuarteirao024 = dt => atualizarGente024(gente, dt);

export function construirQuarteirao024(scene, antigo) {
  if (!Q024_NOVO) return Promise.resolve(false);
  gente = criarGente024();   // já aqui, para animarPessoas() encontrar as figuras
  return Promise.all(PECAS.map(p => carregarGLBLocal(PASTA + p[0] + '.glb'))).then(async gs => {
    const grupo = new THREE.Group(); grupo.name = 'quarteirão 024';
    PECAS.forEach(([nome, giro, borda], i) => {
      const g = gs[i].scene.clone(true); g.name = nome; g.rotation.y = giro * Math.PI / 180;
      corrigirMateriais(g); g.updateMatrixWorld(true);
      const cx = new THREE.Box3().setFromObject(g);
      g.position.x = borda.minX !== undefined ? borda.minX - cx.min.x : borda.maxX - cx.max.x;
      g.position.z = borda.minZ !== undefined ? borda.minZ - cx.min.z : borda.maxZ - cx.max.z;
      g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g);
      let lo = 1e9, hi = -1e9;
      for (let a = 0; a <= 8; a++) for (let c = 0; c <= 8; c++) {
        const h = Hg(b.min.x + (b.max.x - b.min.x) * a / 8, b.min.z + (b.max.z - b.min.z) * c / 8);
        lo = Math.min(lo, h); hi = Math.max(hi, h);
      }
      g.position.y = hi + .02; g.updateMatrixWorld(true); grupo.add(g);
      Q024_ESTADO.pecas.push({ nome, x: +g.position.x.toFixed(2), z: +g.position.z.toFixed(2), cota: +(hi + .02).toFixed(2), desnivel: +(hi - lo).toFixed(2), caixa: [b.min.x, b.max.x, b.min.z, b.max.z].map(v => +v.toFixed(2)) });
    });
    const caixas = await agendar(() => colidir(grupo));   // em fatias: é conta pesada
    scene.add(grupo);
    for (const c of caixas) addOBB(...c);
    Q024_ESTADO.colisores = caixas.length;
    grupo.traverse(o => { if (o.isMesh && /^(Alvenaria|Cobert)/.test(o.name + '|' + o.parent.name)) OCLUSORES.push(o); });
    ativarGente024(gente, grupo, 'q024');
    removerColisores('block:block_024');
    if (antigo) {
      for (const m of antigo.children) { const i = OCLUSORES.indexOf(m); if (i >= 0) OCLUSORES.splice(i, 1); }
      scene.remove(antigo);
    }
    Q024_ESTADO.pronto = true;
    return true;
  }).catch(e => { console.warn('Quarteirão 024 não carregado; fica o bloco simples:', e && e.message); Q024_ESTADO.falhou = true; return false; });
}

// Barra o que existe entre o joelho e o ombro (paredes, muros, móveis, poço): assim dá para entrar pelos vãos e pátios.
function* colidir(grupo) {
  const caixas = [], cheias = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  for (const peca of grupo.children) {
    const y0 = peca.position.y + .45, y1 = peca.position.y + 1.6;
    const malhas = []; peca.traverse(o => { if (o.isMesh && !/^Cobert/.test(o.name) && !/^Cobert/.test(o.parent.name) && !/recorte/.test(o.material.name)) malhas.push(o); });
    for (const o of malhas) {
      const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
      for (let t = 0; t < n; t += 3) {
        if (t % 600 === 0) yield;
        [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(t + k) : t + k).applyMatrix4(o.matrixWorld));
        if (Math.max(a.y, b.y, c.y) < y0 || Math.min(a.y, b.y, c.y) > y1) continue;
        const passos = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELULA * .5)));
        for (let i = 0; i <= passos; i++) for (let j = 0; j <= passos - i; j++) {
          p.set(0, 0, 0).addScaledVector(a, i / passos).addScaledVector(b, j / passos).addScaledVector(c, 1 - (i + j) / passos);
          if (p.y >= y0 && p.y <= y1) cheias.add(Math.floor(p.x / CELULA) + ',' + Math.floor(p.z / CELULA));
        }
      }
    }
  }
  // junta as células vizinhas de cada linha numa caixa só
  const linhas = new Map();
  cheias.forEach(k => { const [i, j] = k.split(',').map(Number); (linhas.get(j) || linhas.set(j, []).get(j)).push(i); });
  linhas.forEach((is, j) => {
    is.sort((x, y) => x - y);
    for (let s = 0, e = 1; e <= is.length; e++) if (e === is.length || is[e] !== is[e - 1] + 1) {
      const n = is[e - 1] - is[s] + 1;
      caixas.push([(is[s] + n / 2) * CELULA, (j + .5) * CELULA, n * CELULA / 2, CELULA / 2, 0, 'q024']); s = e;
    }
  });
  return caixas;
}
