// Quarteirões-piloto residenciais (D-074): 019 Cerâmico, 067 Kydathenaion e 065 Melite, com as casas gregas da revisão do Opus
// (06/12/2026; 21 GLBs em modelos/residencial/casas/, implantação em fileiras geminadas) no lugar do envelope simples do quarteirão.
// Dados: data/residencial/pilotos.json (casa, centro, giro e cota de cada lote) e data/residencial/colisoes.json (paredes, muros,
// bancadas, portões e degraus lidos dos próprios GLBs por modelos/residencial/gerar-colisoes.py). Muros, fundações, degraus, terraços e
// pátios de cada piloto vêm de modelos/residencial/pilotos/implantacao-NNN.glb (já nas coordenadas do mundo).
// Só mexe nesses três quarteirões. As duas casas antigas do 019 (0 A.D.) continuam em ceramico.js.
import { D, Hg } from './planta.js';
import { addOBB, addPiso, addPisoOBB, solidHit, canStand, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { reconstruirBlocosPiloto } from './cidade.js';
import { Batch } from './geometria.js';
import { RESIDENCIAL, BLOCOS_PILOTO, MOV, RESID_V2 } from '../config.js';
import { P } from '../estado.js';
import { texturizarCasa, copiaCorCheia } from './casas-textura.js';

const BASE = 'modelos/residencial/', DADOS = 'data/residencial/';
// Interiores 06/12/2026: casas revisadas (casas-v2/: portas abertas de 1,25 u ou mais, cômodos, escadas e sobrados percorríveis,
// sem janela em parede geminada) com colisoes-v2.json (térreo, andar de cima, pisos, escadas e guardas). ?casasv1 volta às do Opus.
const V2 = RESID_V2;
// RES-07: os dois lotes do 019 que tinham casas do 0 A.D. (kerameikos_lots da Planta C) recebem casas populares da biblioteca,
// de frente para a mesma rua oblíqua (frente do lote = meio da fachada; f = para onde a frente olha). Sem missão ligada a elas.
const LOTES_019 = ['H01_B_Popular', 'H01_C_Popular'], MEDIDAS = { H01_B_Popular: [7, 5], H01_C_Popular: [5, 7] };
const CASAS = V2 ? 'casas-v2/' : 'casas/', COLISOES = V2 ? 'colisoes-v2.json' : 'colisoes.json';
const RAIO_CASA = .32, PERTO = 1.2;   // u: dentro e em volta dos lotes Nikos usa um raio de colisão mais justo ao corpo (portas de 1,25 u)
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
    fetch(DADOS + COLISOES).then(r => { if (!r.ok) throw new Error(COLISOES + ': HTTP ' + r.status); return r.json(); })
  ]).then(([pilotos, colisoes]) => {
    if (V2) D.kerameikos_lots.filter(l => l.block === 'block_019').forEach((l, i) => {
      const glb = LOTES_019[i % 2], [w, d] = MEDIDAS[glb], x = l.x - l.f[0] * d / 2, z = l.z - l.f[1] * d / 2, rot = Math.atan2(l.f[0], l.f[1]);
      let cota = -1e9; const cs = Math.cos(rot), sn = Math.sin(rot);
      for (let a = -.5; a <= .5; a += .125) for (let b = -.5; b <= .5; b += .125) cota = Math.max(cota, Hg(x + a * w * cs + b * d * sn, z - a * w * sn + b * d * cs));
      pilotos['019'].casas.push({ glb, x, z, rot, cota: cota + .055, w, d, interior: false, lote0ad: true });
    });
    const nomes = [...new Set(Object.values(pilotos).flatMap(p => p.casas.map(c => c.glb)))];
    return Promise.all([
      Promise.all(nomes.map(n => carregarGLBLocal(BASE + CASAS + n + '.glb'))).then(gs => Object.fromEntries(nomes.map((n, i) => [n, gs[i]]))),
      Promise.all(Object.keys(pilotos).map(id => carregarGLBLocal(BASE + 'pilotos/implantacao-' + id + '.glb'))).then(gs => Object.fromEntries(Object.keys(pilotos).map((id, i) => [id, gs[i]])))
    ]).then(([casas, implantacoes]) => montar(scene, pilotos, colisoes, casas, implantacoes));
  }).catch(e => {
    console.warn('Quarteirões residenciais não carregados; ficam os blocos simples:', e && e.message);
    RESIDENCIAL_ESTADO.falhou = true; reconstruirBlocosPiloto(scene); return false;
  });
}

// caixa de colisão de uma peça da casa, sem repetir a parede que outra casa já tem
function criarRect(obbs, info) {
  return (r, ox, oz, rot, dono, faixa) => {   // r = [x0, x1, z0, z1] no referencial da casa → caixa orientada no mundo
    const hx = (r[1] - r[0]) / 2, hz = (r[3] - r[2]) / 2, [wx, wz] = girar(rot, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2);
    const cx = ox + wx, cz = oz + wz, ang = -rot, cs = Math.cos(ang), sn = Math.sin(ang);
    const o = { cx, cz, hx, hz, c: cs, s: sn, dono };
    // parede compartilhada: um retângulo inteiro dentro de outro de outra casa não vira colisor de novo
    const amostras = [[0, 0], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]].map(([a, b]) => [cx + cs * a * hx - sn * b * hz, cz + sn * a * hx + cs * b * hz]);
    if (obbs.some(q => q.dono !== dono && amostras.every(([x, z]) => dentroObb(q, x, z)))) { info.descartados++; return; }
    if (!faixa) obbs.push(o);
    addOBB(cx, cz, hx, hz, ang, 'residencial', faixa); info.colisores++;
  };
}
// uma casa da biblioteca num lote: modelo, paredes, pisos, escadas e telhado que some quando Nikos entra (também em casas-visita.js)
export function porCasa(cs, id, { grupo, glb, colisoes, obbs, info, dono = id }) {
  const rect = criarRect(obbs, info);
  const g = glb.scene.clone(true), kz = cs.kz || 1;   // kz: casa encurtada no fundo para caber no lote (RES-03)
  g.position.set(cs.x, cs.cota, cs.z); g.rotation.y = cs.rot; g.scale.z = kz;
  g.name = cs.glb; corrigirMateriais(g); texturizarCasa(g); grupo.add(g);
  const noLote = r => (kz === 1 ? r : [r[0], r[1], r[2] * kz, r[3] * kz, ...r.slice(4)]);   // o mesmo encurtamento nas colisões e nos pisos
  const no = ini => g.children.find(n => n.name.startsWith(ini));
  const paredes = no('Alvenaria'), telhado = no('Cobert'), vida = no('Vida'), sup = no('Pavimento'), escadas = no('Escadas');
  for (const o of [paredes, telhado, sup]) if (o) o.traverse(m => { if (m.isMesh) { m.userData.residencial = true; OCLUSORES.push(m); } });
  const cc = colisoes.casas[cs.glb] || [], niv = (colisoes.niveis || {})[cs.glb] || { pisos: [], guardas: [], altos: [] };
  const corte = niv.altos.length ? cs.cota + niv.altos[0].corte : null, F = v => (v === null ? null : cs.cota + v);
  (Array.isArray(cc) ? cc : cc.r).forEach(r => rect(noLote(r), cs.x, cs.z, cs.rot, dono, corte === null ? undefined : [-1e9, corte]));
  (cc.alto || []).forEach(r => rect(noLote(r), cs.x, cs.z, cs.rot, dono + ':alto', [corte, 1e9]));
  // chão próprio da casa (pisos dos cômodos, soleiras, degraus da escada e laje do sobrado) e guardas da escada
  for (const p of niv.pisos.map(noLote)) {
    const [wx, wz] = girar(cs.rot, (p[0] + p[1]) / 2, (p[2] + p[3]) / 2);
    addPisoOBB(cs.x + wx, cs.z + wz, (p[1] - p[0]) / 2, (p[3] - p[2]) / 2, -cs.rot, cs.cota + p[4], p[5] === null ? -1e9 : cs.cota + p[5]); info.pisos++;
  }
  for (const g of niv.guardas.map(noLote)) {
    const [wx, wz] = girar(cs.rot, (g[0] + g[1]) / 2, (g[2] + g[3]) / 2);
    addOBB(cs.x + wx, cs.z + wz, (g[1] - g[0]) / 2, (g[3] - g[2]) / 2, -cs.rot, 'residencial-guarda', [g[4] === null ? -1e9 : F(g[4]), g[5] === null ? 1e9 : F(g[5])]); info.colisores++;
  }
  // chão elevado dentro da casa quando o terreno do lote fica abaixo da soleira (só para lotes alinhados aos eixos)
  const quarto = Math.abs(Math.sin(cs.rot * 2)) < .01, meio = Math.abs(Math.cos(cs.rot)) < .01, w = meio ? cs.d : cs.w, d = meio ? cs.w : cs.d;
  if (quarto && cs.cota - Hg(cs.x, cs.z) > .1) { addPiso(cs.x - w / 2, cs.x + w / 2, cs.z - d / 2, cs.z + d / 2, cs.cota); info.pisos++; }
  // Interiores 06/12: com Nikos no andar de cima, as paredes do sobrado são cortadas na altura do peito (materiais próprios desta casa)
  let corteSup = null;
  if (sup) { corteSup = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6); for (const o of [sup, paredes]) if (o) o.traverse(m => { if (m.isMesh) { m.material = copiaCorCheia(m.material); m.material.clippingPlanes = [corteSup]; m.material.clipShadows = true; } }); }   // paredes também: os oitões do sobrado ficam na alvenaria
  const casa = { id: cs.glb, piloto: id, x: cs.x, z: cs.z, rot: cs.rot, w: cs.w, d: cs.d, cota: cs.cota, interior: cs.interior, grupo: g, paredes, telhado, vida, sup, escadas, corte, corteSup, altos: niv.altos, dentro: false };
  info.casas.push(casa); RESIDENCIAL_ESTADO.casas.push(casa); return casa;
}

function montar(scene, pilotos, colisoes, glbCasas, glbImpl) {
  const E = RESIDENCIAL_ESTADO;
  for (const id of Object.keys(pilotos)) {
    const pil = pilotos[id], obbs = [], bloco = D.urban_blocks.find(b => b.id === pil.bloco);
    const info = E.pilotos[id] = { id, nome: pil.nome, bloco: pil.bloco, casas: [], colisores: 0, descartados: 0, barreiras: 0, pisos: 0, portoesAbertos: 0 };
    const grupo = new THREE.Group(); grupo.name = 'residencial-' + id; scene.add(grupo); info.grupo = grupo;

    // implantação do piloto: fundações, muros, pátios, degraus, terraços (coordenadas do mundo)
    const impl = glbImpl[id].scene.clone(true); corrigirMateriais(impl); texturizarCasa(impl); grupo.add(impl);   // RES-05: sem isto as cores da implantação ficavam lineares (fundação quase preta)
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
    const rect = criarRect(obbs, info);
    ci.r.forEach(r => rect(r, 0, 0, 0, 'impl'));
    ci.folhas.forEach(f => { if (!PORTOES_ABERTOS.some(p => Math.hypot(p[0] - f.c[0], p[1] - f.c[1]) < RAIO_PORTAO)) f.r.forEach(r => rect(r, 0, 0, 0, 'impl')); });
    // degraus e terraços acima do chão: chão elevado, para Nikos não afundar neles
    for (const p of ci.pisos) {
      const gy = Hg((p[0] + p[1]) / 2, (p[2] + p[3]) / 2);
      if (p[4] - gy > .08 && p[4] - gy < 3) { addPiso(p[0], p[1], p[2], p[3], p[4]); info.pisos++; }
    }

    // casas
    pil.casas.forEach((cs, i) => porCasa(cs, id, { grupo, glb: glbCasas[cs.glb], colisoes, obbs, info, dono: id + ':' + i }));

    // perímetro do quarteirão: onde não há parede nem casa por mais de TRECHO_FECHAR u, o miolo é privado e fica fechado por colisão
    const poly = bloco.polygon, muros = new Batch();
    for (let k = 0; k < poly.length - 1; k++) {
      const [ax, az] = poly[k], [bx, bz] = poly[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / .4)), ux = (bx - ax) / L, uz = (bz - az) / L;
      let ini = -1;
      for (let j = 0; j <= n; j++) {
        const t = L * j / n, x = ax + ux * t, z = az + uz * t;
        // RES-09: diante de um lote de casa não há fechamento (a casa é o limite; a frente pode ser recuada, com a porta voltada para a rua)
        const emLote = info.casas.some(c => { const dx = x - c.x, dz = z - c.z, lx = dx * Math.cos(c.rot) - dz * Math.sin(c.rot), lz = dx * Math.sin(c.rot) + dz * Math.cos(c.rot); return Math.abs(lx) < c.w / 2 + .15 && Math.abs(lz) < c.d / 2 + .15; });
        const aberto = j < n && !solidHit(x, z, .3) && !emLote;
        if (aberto && ini < 0) ini = j;
        if (!aberto && ini >= 0) {
          const t0 = L * ini / n, t1 = L * j / n;
          if (t1 - t0 >= TRECHO_FECHAR) {
            const m = (t0 + t1) / 2; addOBB(ax + ux * m, az + uz * m, (t1 - t0) / 2, .15, Math.atan2(uz, ux), 'residencial-limite'); info.barreiras++;
            // RES-09: o fechamento do miolo é um muro de verdade (adobe sobre base de pedra, capa de barro), não um bloqueio invisível
            const n = Math.ceil((t1 - t0) / 2), ry = -Math.atan2(uz, ux);
            for (let q = 0; q < n; q++) {
              const a0 = t0 + (t1 - t0) * q / n, a1 = t0 + (t1 - t0) * (q + 1) / n, cm = (a0 + a1) / 2, L = a1 - a0 + .02, mx = ax + ux * cm, mz = az + uz * cm, y = Hg(mx, mz) - .15;
              muros.box(mx, y, mz, L, .45, .34, ry, 0xac9f87); muros.box(mx, y + .45, mz, L, 1.45, .28, ry, 0xc99a71); muros.box(mx, y + 1.9, mz, L, .08, .34, ry, 0x9e7a58);
            }
          }
          ini = -1;
        }
      }
    }
    if (muros.tris) { const mm = muros.mesh(); mm.name = 'muros do miolo'; mm.userData.residencial = true; grupo.add(mm); OCLUSORES.push(mm); }
    E.colisores += info.colisores; E.descartados += info.descartados; E.barreiras += info.barreiras; E.pisos += info.pisos;
    implantacaoParaOclusores(impl);
  }
  E.pronto = true;
  return true;
}

// muros e fundações de implantação também barram a câmera
function implantacaoParaOclusores(raiz) { raiz.traverse(m => { if (m.isMesh && m.visible && m.parent.visible) { m.userData.residencial = true; OCLUSORES.push(m); } }); }

// Dentro da casa (no lote, longe da rua e da divisa), o telhado some para a câmera ver o pátio e Nikos; fora, volta.
// Interiores 06/12/2026: com Nikos no térreo do lote, o pavimento superior também some (volta quando ele sobe a escada);
// P.interior avisa a câmera (mais baixa e mais perto, sem desviar das paredes da casa) e, perto dos lotes, o raio de colisão fica justo ao corpo.
export function atualizarResidencial(interiorCeramico = false) {
  let interior = interiorCeramico, perto = interiorCeramico;
  for (const c of RESIDENCIAL_ESTADO.casas) {
    const dx = P.x - c.x, dz = P.z - c.z;
    if (Math.abs(dx) > 14 || Math.abs(dz) > 14) {
      if (c.dentro) { c.dentro = false; if (c.telhado) c.telhado.visible = true; if (c.sup) { c.sup.visible = true; c.corteSup.constant = 1e6; } }
      continue;
    }
    const lx = dx * Math.cos(c.rot) - dz * Math.sin(c.rot), lz = dx * Math.sin(c.rot) + dz * Math.cos(c.rot);   // mundo → local da casa
    const margem = c.dentro ? -.2 : .3, dentro = Math.abs(lx) < c.w / 2 - margem && Math.abs(lz) < c.d / 2 - margem;
    if (dentro !== c.dentro) { c.dentro = dentro; if (c.telhado) c.telhado.visible = !dentro; }
    if (c.sup) { c.sup.visible = !(dentro && P.y < c.corte); c.corteSup.constant = !dentro ? 1e6 : (P.y >= c.corte ? P.y + .7 : c.corte + .62); }   // no térreo: corta na altura do piso de cima (sem oitão solto)
    if (dentro) interior = true;
    if (Math.abs(lx) < c.w / 2 + PERTO && Math.abs(lz) < c.d / 2 + PERTO) perto = true;
  }
  P.interior = interior;
  if (perto) MOV.RAIO = RAIO_CASA;
  else if (MOV.RAIO !== RAIO_RUA) { MOV.RAIO = RAIO_RUA; if (!canStand(P.x, P.z)) MOV.RAIO = RAIO_CASA; }   // só volta ao raio da rua com folga
}
const RAIO_RUA = MOV.RAIO;

// pontos de partida para explorar cada piloto (?inicio=NNN): na rua, de frente para a fileira de casas
export const INICIOS = { '019': [-149.0, -108.5, 0], '065': [-147.5, -3.2, Math.PI / 2], '067': [19.0, -1.2, Math.PI / 2] };

export { BLOCOS_PILOTO };
