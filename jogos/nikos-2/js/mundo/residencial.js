// Quarteirões-piloto residenciais (D-074): 019 Cerâmico, 067 Kydathenaion e 065 Melite, com as casas gregas da revisão do Opus
// (06/12/2026; 21 GLBs em modelos/residencial/casas/, implantação em fileiras geminadas) no lugar do envelope simples do quarteirão.
// Dados: data/residencial/pilotos.json (casa, centro, giro e cota de cada lote) e data/residencial/colisoes.json (paredes, muros,
// bancadas, portões e degraus lidos dos próprios GLBs por modelos/residencial/gerar-colisoes.py). Muros, fundações, degraus, terraços e
// pátios de cada piloto vêm de modelos/residencial/pilotos/implantacao-NNN.glb (já nas coordenadas do mundo).
// Só mexe nesses três quarteirões. As duas casas antigas do 019 (0 A.D.) continuam em ceramico.js.
import { D, Hg } from './planta.js';
import { addOBB, addPiso, solidHit, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { reconstruirBlocosPiloto } from './cidade.js';
import { RESIDENCIAL, BLOCOS_PILOTO } from '../config.js';
import { P } from '../estado.js';

const BASE = 'modelos/residencial/', DADOS = 'data/residencial/';
// portões de pátio que ficam abertos (folhas escondidas, sem colisão): o pátio de secagem da olaria, no 019. Os outros ficam fechados.
const PORTOES_ABERTOS = [[-174.1, -108.8]];
const RAIO_PORTAO = 1.5, TRECHO_FECHAR = 3;   // u: tamanho da folga no perímetro que ainda é porta; acima disso, vira muro invisível

export const RESIDENCIAL_ESTADO = { pronto: false, falhou: false, casas: [], pilotos: {}, colisores: 0, descartados: 0, barreiras: 0, pisos: 0 };

const girar = (rot, x, z) => [x * Math.cos(rot) + z * Math.sin(rot), -x * Math.sin(rot) + z * Math.cos(rot)];   // local da casa → mundo (giro em Y do Three)
const dentroObb = (o, x, z) => { const dx = x - o.cx, dz = z - o.cz, u = dx * o.c + dz * o.s, v = -dx * o.s + dz * o.c; return Math.abs(u) <= o.hx && Math.abs(v) <= o.hz; };

export function construirResidencial(scene) {
  if (!RESIDENCIAL) return Promise.resolve(false);
  return Promise.all([
    fetch(DADOS + 'pilotos.json').then(r => { if (!r.ok) throw new Error('pilotos.json: HTTP ' + r.status); return r.json(); }),
    fetch(DADOS + 'colisoes.json').then(r => { if (!r.ok) throw new Error('colisoes.json: HTTP ' + r.status); return r.json(); })
  ]).then(([pilotos, colisoes]) => {
    const nomes = [...new Set(Object.values(pilotos).flatMap(p => p.casas.map(c => c.glb)))];
    return Promise.all([
      Promise.all(nomes.map(n => carregarGLBLocal(BASE + 'casas/' + n + '.glb'))).then(gs => Object.fromEntries(nomes.map((n, i) => [n, gs[i]]))),
      Promise.all(Object.keys(pilotos).map(id => carregarGLBLocal(BASE + 'pilotos/implantacao-' + id + '.glb'))).then(gs => Object.fromEntries(Object.keys(pilotos).map((id, i) => [id, gs[i]])))
    ]).then(([casas, implantacoes]) => montar(scene, pilotos, colisoes, casas, implantacoes));
  }).catch(e => {
    console.warn('Quarteirões residenciais não carregados; ficam os blocos simples:', e && e.message);
    RESIDENCIAL_ESTADO.falhou = true; reconstruirBlocosPiloto(scene); return false;
  });
}

function montar(scene, pilotos, colisoes, glbCasas, glbImpl) {
  const E = RESIDENCIAL_ESTADO;
  for (const id of Object.keys(pilotos)) {
    const pil = pilotos[id], obbs = [], bloco = D.urban_blocks.find(b => b.id === pil.bloco);
    const info = E.pilotos[id] = { id, nome: pil.nome, bloco: pil.bloco, casas: [], colisores: 0, descartados: 0, barreiras: 0, pisos: 0, portoesAbertos: 0 };
    const grupo = new THREE.Group(); grupo.name = 'residencial-' + id; scene.add(grupo); info.grupo = grupo;

    // implantação do piloto: fundações, muros, pátios, degraus, terraços (coordenadas do mundo)
    const impl = glbImpl[id].scene.clone(true); grupo.add(impl);
    const folhas = [];
    impl.traverse(o => { if (o.name && /folha/.test(o.name)) folhas.push(o); });
    const ci = colisoes.implantacao[id];
    // as folhas dos portões abertos são escondidas pelo centro (o GLTFLoader troca espaços por "_" nos nomes)
    const caixa = new THREE.Box3(), c = new THREE.Vector3();
    impl.updateMatrixWorld(true);
    for (const o of folhas) {
      caixa.setFromObject(o).getCenter(c);
      if (PORTOES_ABERTOS.some(p => Math.hypot(p[0] - c.x, p[1] - c.z) < RAIO_PORTAO)) { o.visible = false; info.portoesAbertos++; }
    }
    const caixas = [];
    const rect = (r, ox, oz, rot, dono) => {   // r = [x0, x1, z0, z1] no referencial da casa → caixa orientada no mundo
      const hx = (r[1] - r[0]) / 2, hz = (r[3] - r[2]) / 2, [wx, wz] = girar(rot, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2);
      const cx = ox + wx, cz = oz + wz, ang = -rot, cs = Math.cos(ang), sn = Math.sin(ang);
      const o = { cx, cz, hx, hz, c: cs, s: sn, dono };
      // parede compartilhada: um retângulo inteiro dentro de outro de outra casa não vira colisor de novo
      const amostras = [[0, 0], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]].map(([a, b]) => [cx + cs * a * hx - sn * b * hz, cz + sn * a * hx + cs * b * hz]);
      if (obbs.some(q => q.dono !== dono && amostras.every(([x, z]) => dentroObb(q, x, z)))) { info.descartados++; return; }
      obbs.push(o); addOBB(cx, cz, hx, hz, ang, 'residencial'); info.colisores++;
    };
    ci.r.forEach(r => rect(r, 0, 0, 0, 'impl'));
    ci.folhas.forEach(f => { if (!PORTOES_ABERTOS.some(p => Math.hypot(p[0] - f.c[0], p[1] - f.c[1]) < RAIO_PORTAO)) f.r.forEach(r => rect(r, 0, 0, 0, 'impl')); });
    // degraus e terraços acima do chão: chão elevado, para Nikos não afundar neles
    for (const p of ci.pisos) {
      const gy = Hg((p[0] + p[1]) / 2, (p[2] + p[3]) / 2);
      if (p[4] - gy > .08 && p[4] - gy < 3) { addPiso(p[0], p[1], p[2], p[3], p[4]); info.pisos++; }
    }

    // casas
    pil.casas.forEach((cs, i) => {
      const g = glbCasas[cs.glb].scene.clone(true), dono = id + ':' + i;
      g.position.set(cs.x, cs.cota, cs.z); g.rotation.y = cs.rot; g.name = cs.glb; corrigirMateriais(g); grupo.add(g);
      const no = ini => g.children.find(n => n.name.startsWith(ini));
      const paredes = no('Alvenaria'), telhado = no('Cobert'), vida = no('Vida');
      for (const o of [paredes, telhado]) if (o) o.traverse(m => { if (m.isMesh) { m.userData.residencial = true; OCLUSORES.push(m); } });
      (colisoes.casas[cs.glb] || []).forEach(r => rect(r, cs.x, cs.z, cs.rot, dono));
      // chão elevado dentro da casa quando o terreno do lote fica abaixo da soleira (só para lotes alinhados aos eixos)
      const quarto = Math.abs(Math.sin(cs.rot * 2)) < .01, meio = Math.abs(Math.cos(cs.rot)) < .01, w = meio ? cs.d : cs.w, d = meio ? cs.w : cs.d;
      if (quarto && cs.cota - Hg(cs.x, cs.z) > .1) { addPiso(cs.x - w / 2, cs.x + w / 2, cs.z - d / 2, cs.z + d / 2, cs.cota); info.pisos++; }
      const casa = { id: cs.glb, piloto: id, x: cs.x, z: cs.z, rot: cs.rot, w: cs.w, d: cs.d, cota: cs.cota, interior: cs.interior, grupo: g, paredes, telhado, vida, dentro: false };
      info.casas.push(casa); E.casas.push(casa);
    });

    // perímetro do quarteirão: onde não há parede nem casa por mais de TRECHO_FECHAR u, o miolo é privado e fica fechado por colisão
    const poly = bloco.polygon;
    for (let k = 0; k < poly.length - 1; k++) {
      const [ax, az] = poly[k], [bx, bz] = poly[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / .4)), ux = (bx - ax) / L, uz = (bz - az) / L;
      let ini = -1;
      for (let j = 0; j <= n; j++) {
        const t = L * j / n, x = ax + ux * t, z = az + uz * t;
        const aberto = j < n && !solidHit(x, z, .3);
        if (aberto && ini < 0) ini = j;
        if (!aberto && ini >= 0) {
          const t0 = L * ini / n, t1 = L * j / n;
          if (t1 - t0 >= TRECHO_FECHAR) {
            const m = (t0 + t1) / 2; addOBB(ax + ux * m, az + uz * m, (t1 - t0) / 2, .15, Math.atan2(uz, ux), 'residencial-limite'); info.barreiras++;
          }
          ini = -1;
        }
      }
    }
    E.colisores += info.colisores; E.descartados += info.descartados; E.barreiras += info.barreiras; E.pisos += info.pisos;
    implantacaoParaOclusores(impl);
  }
  E.pronto = true;
  return true;
}

// muros e fundações de implantação também barram a câmera
function implantacaoParaOclusores(raiz) { raiz.traverse(m => { if (m.isMesh && m.visible && m.parent.visible) { m.userData.residencial = true; OCLUSORES.push(m); } }); }

// Dentro da casa (no lote, longe da rua e da divisa), o telhado some para a câmera ver o pátio e Nikos; fora, volta.
export function atualizarResidencial() {
  for (const c of RESIDENCIAL_ESTADO.casas) {
    const dx = P.x - c.x, dz = P.z - c.z;
    if (Math.abs(dx) > 14 || Math.abs(dz) > 14) { if (c.dentro) { c.dentro = false; if (c.telhado) c.telhado.visible = true; } continue; }
    const lx = dx * Math.cos(c.rot) - dz * Math.sin(c.rot), lz = dx * Math.sin(c.rot) + dz * Math.cos(c.rot);   // mundo → local da casa
    const margem = c.dentro ? -.2 : .3, dentro = Math.abs(lx) < c.w / 2 - margem && Math.abs(lz) < c.d / 2 - margem;
    if (dentro !== c.dentro) { c.dentro = dentro; if (c.telhado) c.telhado.visible = !dentro; }
  }
}

// pontos de partida para explorar cada piloto (?inicio=NNN): na rua, de frente para a fileira de casas
export const INICIOS = { '019': [-149.0, -108.5, 0], '065': [-147.5, -3.2, Math.PI / 2], '067': [19.0, -1.2, Math.PI / 2] };

export { BLOCOS_PILOTO };
