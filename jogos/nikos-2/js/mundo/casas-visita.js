// Lugares abertos à visita dentro dos quarteirões (junto das casas de bairro): oito casas aprovadas da biblioteca residencial, com
// cômodos e objetos, os banhos do bairro e dois recintos sagrados (Ártemis Aristóbule e Eleusínion). Todas as outras portas da cidade ficam fechadas.
// casas-bairro.js reserva o lote e desenha as casas em volta; aqui o quarteirão ganha um vão de colisão no lote, e entram o modelo,
// as paredes e os pisos dele (os mesmos dados dos pilotos 019, 065 e 067).
import { Hg } from './planta.js';
import { COLLIDERS, OCLUSORES, addOBB } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { porCasa } from './residencial.js';
import { mobiliar } from './casas-mobilia.js';

// bloco · fora: para que lado fica a rua · t: posição na beirada (0 a 1) · w × d: lote
export const VISITAS = [
  { id: 'v_popular', bloco: 'block_033', glb: 'H01_A_Popular', w: 5, d: 7, fora: [.82, -.57], t: .3 },
  { id: 'v_artesao', bloco: 'block_043', glb: 'H05_A_Artesao', w: 8, d: 9, fora: [1, 0], t: .5 },
  { id: 'v_media', bloco: 'block_066', glb: 'H03_C_Intermediaria', w: 8, d: 9, fora: [.67, -.74], t: .62 },
  { id: 'v_simao', bloco: 'block_076', glb: 'H05_B_Artesao', w: 6, d: 7, fora: [-.44, -.9], t: .25 },
  { id: 'v_rica', bloco: 'block_045', glb: 'H04_C_Abastada', w: 12, d: 13, fora: [-1, 0], t: .5 },
  { id: 'v_loja', bloco: 'block_023', glb: 'H06_A_Comerciante', w: 7, d: 9, fora: [0, 1], t: .05 },
  { id: 'v_sobrado', bloco: 'block_078', glb: 'H02_C_PatioPopular', w: 6, d: 8, fora: [0, -1], t: .3 },
  { id: 'v_patio', bloco: 'block_057', glb: 'H02_A_PatioPopular', w: 6, d: 8, fora: [-1, 0], t: .5 },
  // D-190: mais quatro casas abertas, no caminho da casa de Nikos à Ágora, ao norte da praça e no bairro do leste
  { id: 'v_familia', bloco: 'block_021', glb: 'H03_A_Intermediaria', w: 8, d: 9, fora: [-.45, .89], t: .6 },
  { id: 'v_avos', bloco: 'block_020', glb: 'H01_A_Popular', w: 5, d: 7, fora: [.6, -.8], t: .5 },
  { id: 'v_meteco', bloco: 'block_035', glb: 'H01_B_Popular', w: 7, d: 5, fora: [-1, 0], t: .5 },
  { id: 'v_leste', bloco: 'block_068', glb: 'H02_B_PatioPopular', w: 8, d: 6, fora: [0, -1], t: .5 },
  { id: 'v_banhos', bloco: 'block_023', w: 12.9, d: 10.6, fora: [0, 1], t: .95 },
  { id: 'v_artemis', bloco: 'block_054', w: 9, d: 9.4, fora: [-1, 0], t: .35, colunas: 2 },
  { id: 'v_eleusinion', bloco: 'block_077', w: 9.4, d: 9.2, fora: [-.89, -.46], t: .5, colunas: 4 },
  // recinto aberto: o lote fica vazio aqui e santuarios.js constrói o Teseion nele
  { id: 's_teseion', bloco: 'block_079', w: 17, d: 13.5, fora: [0, 1], t: .5, recinto: true },
  // fechadas (tipo H07, periférica, com horta): só o exterior, perto da muralha e na fazenda
  { id: 'p_fazenda', glb: 'H07_A_Periferica', w: 11, d: 12, fixo: [204, -185, 0], fechada: true },
  { id: 'p_leste', bloco: 'block_060', glb: 'H07_B_Periferica', w: 12, d: 12, fora: [-1, 0], t: .5, fechada: true },
  { id: 'p_oeste', bloco: 'block_072', glb: 'H07_C_Periferica', w: 10, d: 14, fora: [1, 0], t: .5, fechada: true }
];
export const VISITAS_ESTADO = { pronto: false, falhou: false };

// escolhe a beirada voltada para `fora` e fixa o lugar do lote
export function reservar(E, v) {
  const e = E.filter(q => q.L >= v.w).sort((a, b) => (b.nx * -v.fora[0] + b.nz * -v.fora[1]) * 40 + b.L - ((a.nx * -v.fora[0] + a.nz * -v.fora[1]) * 40 + a.L))[0];
  if (!e) return null;
  v.e = e; v.s = (e.L - v.w) * v.t; v.rot = Math.atan2(-e.nx, -e.nz);
  const P = (u, k) => [e.a[0] + e.ux * u + e.nx * k, e.a[1] + e.uz * u + e.nz * k], m = v.s + v.w / 2;
  [v.x, v.z] = P(m, v.d / 2 + .08); v.porta = P(m, -1.7); v.c = [P(v.s, .02), P(v.s + v.w, .02), P(v.s + v.w, v.d + .1), P(v.s, v.d + .1)];
  v.cota = -1e9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) v.cota = Math.max(v.cota, Hg(...P(v.s + v.w * i / 8, v.d * j / 8)));
  return v;
}
// o quarteirão deixa de barrar dentro do lote (e no passo diante da porta)
export function abrirLote(v) {
  const c = COLLIDERS.find(q => q.tag === 'block:' + v.bloco); if (!c) return;
  (c.furos || (c.furos = [])).push({ x: v.x, z: v.z, c: Math.cos(v.rot), s: Math.sin(v.rot), hw: v.w / 2, z0: -v.d / 2, z1: v.d / 2 + 1.4 });
}

// reboco e telha no tom das casas em volta (a cor multiplica a textura; o modelo não muda)
function aquecer(casa) {
  for (const [parte, r, g, b] of [[casa.paredes, .92, .8, .65], [casa.sup, .92, .8, .65], [casa.telhado, 1, .74, .62]]) if (parte) parte.traverse(m => {
    if (!m.isMesh) return;
    if (!casa.sup) m.material = m.material.clone();   // nos sobrados o material já é só desta casa (tem o corte do andar de cima)
    const c = m.material.color; if (!m.material.userData.quente) { c.setRGB(c.r * r, c.g * g, c.b * b); m.material.userData.quente = true; }
  });
}
export function construirCasasVisita(scene) {
  for (const v of VISITAS) if (v.fixo) {
    [v.x, v.z, v.rot] = v.fixo; v.cota = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) v.cota = Math.max(v.cota, Hg(v.x + v.w * (i / 4 - .5), v.z + v.d * (j / 4 - .5)));
    addOBB(v.x, v.z, v.w / 2, v.d / 2, 0, 'farm-casa');
  }
  const casas = VISITAS.filter(v => v.glb && (v.e || v.fixo)), nomes = casas.map(v => v.glb);
  return Promise.all([
    fetch('data/residencial/colisoes-v2.json').then(r => { if (!r.ok) throw new Error('colisoes-v2.json: HTTP ' + r.status); return r.json(); }),
    ...nomes.map(n => carregarGLBLocal('modelos/residencial/' + (/^H07/.test(n) ? 'casas/' : 'casas-v2/') + n + '.glb'))
  ]).then(([colisoes, ...glbs]) => {
    const grupo = new THREE.Group(); grupo.name = 'casas de visita'; scene.add(grupo);
    casas.forEach((v, i) => {
      if (!v.fechada) abrirLote(v);
      const info = { id: v.id, bloco: v.bloco, casas: [], colisores: 0, descartados: 0, pisos: 0 };
      v.casa = porCasa({ glb: v.glb, x: v.x, z: v.z, rot: v.rot, cota: v.cota + .055, w: v.w, d: v.d, interior: !v.fechada }, v.id, { grupo, glb: glbs[i], colisoes, obbs: [], info });
      aquecer(v.casa); mobiliar(v, v.casa);
    });
    VISITAS_ESTADO.pronto = true; return true;
  }).catch(e => {   // sem os modelos, os lotes ficam fechados e ganham um volume simples
    console.warn('Casas de visita não carregadas; ficam volumes simples:', e && e.message); VISITAS_ESTADO.falhou = true;
    const b = new Batch(); for (const v of casas) b.box(v.x, v.cota - .6, v.z, v.w, 3.6, v.d, v.rot, 0xd9b27c); const m = b.mesh(); scene.add(m); OCLUSORES.push(m); return false;
  });
}
