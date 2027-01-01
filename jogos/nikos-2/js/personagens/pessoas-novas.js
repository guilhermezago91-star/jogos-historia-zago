// Pessoas novas (D-186): corpos do MakeHuman por idade, vestidos com roupa grega, presos ao mesmo esqueleto animado (animado.js).
// Cada pessoa é vestida conforme o que o jogo já diz sobre ela (roupa, barba, véu, gorro, cores e tamanho) e vira uma peça só;
// a forma é dividida entre iguais e só as cores são próprias. O que ela carrega continua preso aos ossos.
// ?pessoas=antigas volta às pessoas e ao Nikos anteriores. Se um arquivo não carregar, a pessoa fica com o corpo anterior.
// Modelos: modelos/jogo/pessoas/turma/ (scripts em docs/personagens/teste-makehuman/).
import { PESSOAS_NOVAS } from '../config.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { criarFigura } from './figura.js';
import { FAMILIA } from '../mundo/familia.js';
import { JANTAR } from '../mundo/casa-detalhes.js';
import { CERAMICO } from '../mundo/ceramico.js';

const PASTA = 'modelos/jogo/pessoas/turma/', CORPOS = {};
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
let pedidos = null;

// Começa a carga dos quatro corpos; devolve a do corpo jovem, o único que Nikos espera.
export function pedirTurma() {
  if (!PESSOAS_NOVAS) return Promise.resolve(false);
  if (!pedidos) {
    pedidos = {};
    for (const n of ['adultos', 'maduro', 'velho', 'crianca']) pedidos[n] = carregarGLBLocal(PASTA + n + '.glb')
      .then(g => { CORPOS[n] = criarGuardaRoupa(g); return true; }).catch(e => { console.warn('Pessoas novas, corpo ' + n + ':', e && e.message); return false; });
  }
  return pedidos.adultos;
}
export const turmaPronta = () => pedirTurma().then(() => pedidos ? Promise.all(Object.values(pedidos)) : null);

let ordem = 0;
// Chamar logo depois de o corpo antigo estar no esqueleto. Devolve false quando a pessoa fica como era.
export function vestirPessoa(f, quem = f.quem || null) {
  const base = CORPOS.adultos || CORPOS.velho; if (!base) return false;
  const n = f.semente ?? ordem++, d = base.descrever(f, n, quem), G = CORPOS[qualCorpo(d, f.livre && n % 3 === 0)]; if (!G) return false;
  return !!G.trocar(f, d);
}
function qualCorpo(d, maduro) {   // maduro: homem sem barba com o corpo mais velho, para variar o rosto
  if (d.corpo) return d.corpo;
  if (d.crianca) return 'crianca';
  if (d.tipo === 'velho' || d.grisalho) return 'velho';
  return d.tipo !== 'mulher' && d.tipo !== 'nikos' && (d.receita.includes('m_barba') || d.tipo === 'trabalhador' || maduro && d.tipo === 'homem') ? 'maduro' : 'adultos';
}
export const pesoDaTurma = () => Object.values(CORPOS).map(c => c.peso()).reduce((a, b) => ({ formas: a.formas + b.formas, cores: a.cores + b.cores, mb: a.mb + b.mb }), { formas: 0, cores: 0, mb: 0 });

function criarGuardaRoupa(gltf) {
  const pecas = {};
  for (const o of gltf.scene.children) { const [nome, papel] = o.name.split('__'); pecas[nome] = { g: o.geometry, papel }; }
  const OSSOS = gltf.parser.json.extras.ossos;
  const BRACO = new Set(OSSOS.map((n, i) => /^(lowerarm|hand)_/.test(n) ? i : -1).filter(i => i >= 0));

  // o que é cada peça do boneco antigo (as formas são as mesmas para todo mundo)
  const ref = o => criarFigura({ ...o, proprio: true });
  const a = ref({ dress: true, veil: 1, beard: true, cap: 1, himation: 1 }), b = ref({ short: true }), c = ref({});
  const EH = new Map([...['vestido', 'manto', 'faixa', 'veu'].map((n, i) => [a.bodyItems[i].geometry, n]), ...['cabelo', 'capuz', 'barba', 'gorro'].map((n, i) => [a.headItems[i].geometry, n]), [b.bodyItems[0].geometry, 'curta'], [c.bodyItems[0].geometry, 'tunica']]);

  function descrever(f, n = 0, quem = null) {   // quem (f.quem): 'nikos' ou 'viajante', os dois que o jogo não descreve pela roupa
    const o = {}; for (const m of [...f.bodyItems, ...f.headItems]) { const k = EH.get(m.geometry); if (k) o[k] = m; }
    const s = new THREE.Vector3(); f.g.getWorldScale(s);
    const crianca = s.y < .85, cab = o.cabelo ? o.cabelo.material.color : null;
    const grisalho = cab && Math.max(cab.r, cab.g, cab.b) - Math.min(cab.r, cab.g, cab.b) < .14 && (cab.r + cab.g + cab.b) / 3 > .38;
    const mestre = !!CERAMICO.mestre && f === CERAMICO.mestre;   // o mestre oleiro da prancha: gorro pilos e argila nos braços
    const emCasa = FAMILIA.some(p => p.f === f) || Object.values(JANTAR.familia).includes(f);   // em casa: descalça, sem o manto na cabeça, coque na rede
    const tipo = quem || (o.vestido ? 'mulher' : crianca ? 'criança' : o.curta && o.manto ? 'capa' : o.curta ? 'trabalhador' : grisalho ? 'velho' : 'homem');
    const opc = (se, k) => se ? [k] : [];
    const receita = {
      mulher: ['f_pele', ...opc(grisalho, 'f_rugas'), 'f_olhos', 'f_sobr', 'f_coque', 'f_vestido', 'f_cinto', ...(emCasa ? opc(!crianca, 'f_rede') : ['f_sandalia', ...opc(o.veu, 'f_veu')])],
      nikos: ['m_pele', 'm_ombro', 'm_olhos', 'm_sobr', 'm_cabelo', 'm_nikos', 'm_himation', 'm_sandalia'],
      viajante: ['m_pele', 'm_coxa', 'm_olhos', 'm_sobr', 'm_raspado', 'm_curta', 'm_cinto', 'm_clamide', 'm_fibula', 'm_petaso', 'm_sandalia'],
      capa: ['m_pele', 'm_coxa', 'm_olhos', 'm_sobr', 'm_cabelo', ...opc(o.barba, 'm_barba'), 'm_curta', 'm_cinto', 'm_clamide', 'm_fibula', 'm_sandalia'],   // túnica curta e manto preso no ombro: vigias
      'criança': ['m_pele', 'm_coxa', 'm_olhos', 'm_sobr', 'm_cabelo', 'm_curta', 'm_barra', 'm_cinto', 'm_colar', 'm_sandalia', ...opc(o.manto, 'm_himation')],
      trabalhador: ['m_pele', 'm_ombro', 'm_coxa', 'm_tronco', 'm_olhos', 'm_sobr', 'm_raspado', 'm_exomis', 'm_cinto_t', ...opc(o.barba, 'm_barba'), ...opc(o.gorro || mestre, 'm_pilos')],
      velho: ['m_pele', 'm_rugas', 'm_olhos', 'm_sobr', 'm_ralo', 'm_barba', ...(o.manto ? ['m_quiton_m', 'm_himation'] : ['m_quiton', 'm_cinto']), 'm_sandalia'],
      homem: ['m_pele', 'm_olhos', 'm_sobr', o.barba && n % 2 ? 'm_raspado' : 'm_cabelo', ...opc(o.barba, 'm_barba'), ...(o.manto ? ['m_quiton_m', 'm_himation'] : ['m_quiton', 'm_cinto']), 'm_sandalia', ...opc(o.gorro, 'm_pilos')]
    }[tipo].filter(k => !(f.semCabelo && /cabelo|raspado|ralo/.test(k)));   // f.semCabelo: usa elmo
    if (f.livre) {   // D-190: gente da rua sem papel na história: cabelo, manto, véu e chapéu variam
      const troca = (a, b) => { const i = receita.indexOf(a); if (i >= 0) receita.splice(i, 1, ...b); };
      if (tipo === 'homem') { if (!o.barba && n % 5 === 1) troca('m_cabelo', ['m_raspado']); if (n % 6 === 2 && !grisalho) { troca('m_quiton_m', ['m_quiton', 'm_cinto']); troca('m_himation', []); } if (n % 11 === 5 && !o.gorro) receita.push('m_petaso'); }
      if (tipo === 'mulher' && n % 5 > 2) troca('f_veu', []);
      if (tipo === 'trabalhador' && n % 5 === 2 && !receita.includes('m_pilos')) receita.push('m_pilos');
    }
    const roupa = o.vestido || o.curta || o.tunica, manto = o.veu || o.manto;
    const cor = m => m ? [m.material.color.r, m.material.color.g, m.material.color.b] : [1, 1, 1];
    const cores = { pele: rgb(f.skinHex), cabelo: cor(o.cabelo), tunica: cor(roupa), manto: cor(manto), couro: rgb(0x6b4a2e), gorro: o.gorro ? cor(o.gorro) : rgb(0xa98d63), fixo: [1, 1, 1] };
    cores.barra = rgb(0xb99a68);   // a cor da barra na prancha
    if (quem === 'nikos') Object.assign(cores, { pele: rgb(0xc08a62), cabelo: rgb(0x2e2018), tunica: rgb(0xf2ead9), manto: rgb(0x8c3b2a) });   // as cores do Nikos no jogo
    if (quem === 'viajante') Object.assign(cores, { manto: rgb(0x76764f), gorro: rgb(0xb08d5b) });
    const V = f.variante;   // D-207: habitante com receita e cores próprias (variantes.js)
    if (V) { for (const k in V.cores) cores[k] = rgb(V.cores[k]); return { tipo: V.perfil, corpo: V.corpo, crianca: V.corpo === 'crianca', mestre, grisalho: V.corpo === 'velho', receita: V.receita.filter(k => !(f.semCabelo && /cabelo|raspado|ralo/.test(k))), cores, antigas: Object.values(o) }; }
    return { tipo, crianca, mestre, grisalho, receita, cores, antigas: Object.values(o) };
  }

  const formas = new Map(), coloridas = new Map();
  function forma(receita) {
    const chave = receita.join(); if (formas.has(chave)) return formas.get(chave);
    const L = receita.map(k => pecas[k]);
    let N = 0, I = 0; for (const p of L) { N += p.g.attributes.position.count; I += p.g.index.count; }
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), ind = new Uint8Array(N * 4), pes = new Float32Array(N * 4), sombra = new Float32Array(N * 3), papel = [], idx = new Uint16Array(I);
    let v = 0, k = 0;
    for (const p of L) {
      const A = p.g.attributes;
      for (let i = 0; i < A.position.count; i++, v++) {
        const si = [A.skinIndex.getX(i), A.skinIndex.getY(i), A.skinIndex.getZ(i), A.skinIndex.getW(i)], sw = [A.skinWeight.getX(i), A.skinWeight.getY(i), A.skinWeight.getZ(i), A.skinWeight.getW(i)];
        const q = [A.position.getX(i), A.position.getY(i), A.position.getZ(i)];
        pos.set(q, v * 3); nor.set([A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)], v * 3); ind.set(si, v * 4); pes.set(sw, v * 4);
        sombra.set([A.color.getX(i), A.color.getY(i), A.color.getZ(i)], v * 3); papel.push(p.papel);
      }
      const base = v - A.position.count; for (let i = 0; i < p.g.index.count; i++) idx[k++] = base + p.g.index.getX(i);
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    G.setAttribute('skinIndex', new THREE.BufferAttribute(ind, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(pes, 4)); G.setIndex(new THREE.BufferAttribute(idx, 1));
    const braco = Uint8Array.from({ length: N }, (_, i) => [0, 1, 2, 3].reduce((s, m) => s + (BRACO.has(ind[i * 4 + m]) ? pes[i * 4 + m] : 0), 0) > .5);
    const F = { G, sombra, papel, braco, N, I }; formas.set(chave, F); return F;
  }

  function vestir(d) {
    const F = forma(d.receita), chave = d.receita.join() + d.mestre + JSON.stringify(d.cores);
    if (coloridas.has(chave)) return coloridas.get(chave);
    const G = new THREE.BufferGeometry(); G.setIndex(F.G.index);
    for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) G.setAttribute(n, F.G.attributes[n]);
    const c = new Uint8Array(F.N * 4);
    const argila = rgb(0x857263), barro = rgb(0x46362a);
    for (let i = 0; i < F.N; i++) {
      let base = d.cores[F.papel[i]];
      if (d.mestre && F.braco[i] && F.papel[i] === 'pele') { const t = .55 + .45 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); base = base.map((x, j) => x + (argila[j] - x) * t); }
      if (d.mestre && F.papel[i] === 'tunica') {   // barra suja de barro: manchas que sobem de altura desigual
        const x = F.G.attributes.position.getX(i), y = F.G.attributes.position.getY(i), z = F.G.attributes.position.getZ(i);
        const sobe = .80 + .05 * Math.sin(x * 23 + z * 17) + .03 * Math.sin(x * 51 - z * 38), t = .85 * Math.min(1, Math.max(0, (sobe - y) / .09)); base = base.map((q, j) => q + (barro[j] - q) * t);
      }
      for (let j = 0; j < 3; j++) c[i * 4 + j] = Math.min(255, Math.round(base[j] * F.sombra[i * 3 + j] * 255)); c[i * 4 + 3] = 255;
    }
    G.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    coloridas.set(chave, G); return G;
  }

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, side: THREE.DoubleSide, roughness: .85, metalness: 0 });
  // ---- proporções de criança: braços e pernas mais curtos (o corpo desce o que as pernas perderam) ----
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), CURTO = .83;
  function encurtar(f) {
    f.g.updateWorldMatrix(true, true);
    const altura = n => f.g.worldToLocal(f.ossos[n].getWorldPosition(_v)).y;
    const perna = altura('thigh_l') - Math.min(altura('foot_l'), altura('foot_r')) + .1;   // do quadril à sola
    for (const n of ['thigh_l', 'thigh_r', 'upperarm_l', 'upperarm_r']) f.ossos[n].scale.setScalar(CURTO);
    if (!f.seated) f.man.position.y -= (1 - CURTO) * perna;
  }
  // ---- costas curvadas do velho: uma dobradiça parada entre dois ossos; a animação continua por cima ----
  function dobrar(f, nome, ang) {
    const osso = f.ossos[nome], pai = osso.parent, no = new THREE.Object3D();
    f.g.updateWorldMatrix(true, true);
    const eixo = new THREE.Vector3(1, 0, 0).applyQuaternion(f.g.getWorldQuaternion(_q)).applyQuaternion(pai.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    no.quaternion.setFromAxisAngle(eixo, ang); pai.add(no); no.add(osso);
  }
  // ---- bengala: a ponta fica no chão e o cabo acompanha a mão ----
  const madeira = new THREE.MeshStandardMaterial({ color: 0x5a3d22, roughness: .8 });
  const bastao = new THREE.LatheBufferGeometry([[0, -.5], [.013, -.5], [.017, .44], [.030, .46], [.030, .50], [0, .50]].map(p => new THREE.Vector2(...p)), 7);
  const EM_PE = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function bengala(f) {
    const m = new THREE.Mesh(bastao, madeira); m.matrixAutoUpdate = false; m.frustumCulled = false; m.name = 'bengala'; f.g.add(m);
    m.onBeforeRender = () => {
      f.g.worldToLocal(f.ossos.hand_l.getWorldPosition(_a)); _a.y -= .02; _a.z += .05; _a.x += .015;
      _b.set(_a.x + .03, 0, _a.z + .13); const dir = _v.subVectors(_a, _b), comp = dir.length() + .05;
      m.quaternion.setFromUnitVectors(EM_PE, dir.normalize()); m.position.copy(_b).addScaledVector(dir, comp / 2); m.scale.set(1, comp, 1);
      m.updateMatrix(); m.matrixWorld.multiplyMatrices(f.g.matrixWorld, m.matrix);
    };
  }
  // ---- máscara de ator no rosto; ânfora e cesto apoiados na cabeça ----
  const olhos = (() => { const k = Object.keys(pecas).filter(n => /_olhos$/.test(n)), r = {}; for (const n of k) { const b = new THREE.Box3().setFromBufferAttribute(pecas[n].g.attributes.position); r[n[0]] = [(b.min.y + b.max.y) / 2, b.max.z]; } return r; })();
  const _m = new THREE.Matrix4(), ACIMA = 1.80, DESCE = .06;
  function encaixar(f, d, esqueleto) {
    const cab = f.ossos.Head, inv = esqueleto.boneInverses[esqueleto.bones.indexOf(cab)];
    f.g.updateWorldMatrix(true, true);
    for (const o of cab.children.filter(o => !o.isBone && o.visible && !d.antigas.includes(o))) {
      if (o.geometry && o.geometry.type === 'PlaneGeometry' && o.material.map) {   // máscara
        const [y, z] = olhos[d.receita[0][0]]; _m.makeTranslation(0, y - .03, z + .05).premultiply(inv); _m.decompose(o.position, o.quaternion, o.scale);
      } else if (f.headItems.includes(o) && f.g.worldToLocal(o.getWorldPosition(_v)).y > ACIMA) {
        _v.y -= DESCE; o.position.copy(cab.worldToLocal(f.g.localToWorld(_v)));
      }
    }
  }
  const ocupado = (f, d) => !!f.tarefa || !!f.seated || !!f.kneel || [...f.bodyItems, ...f.headItems].some(o => !d.antigas.includes(o) && o.visible) || f.ossos.hand_l.children.some(o => !o.isBone && o.visible);

  function trocar(f, d) {   // a pessoa passa a usar o corpo novo; o que ela carrega continua
    const velhas = []; f.man.traverse(o => { if (o.isSkinnedMesh) velhas.push(o); });
    const base = velhas.find(o => o.skeleton.bones.length === 65); if (!base) return false;
    const m = new THREE.SkinnedMesh(vestir(d), f.proprio ? material.clone() : material);   // Nikos fica transparente: material só dele
    m.frustumCulled = false; base.parent.add(m); m.bind(base.skeleton, base.bindMatrix); m.name = 'pessoa nova';
    velhas.forEach(o => o.parent.remove(o)); d.antigas.forEach(o => { o.visible = false; }); f.leve = null; f.novo = d.tipo;   // leve = null: já é uma peça só (gente-leve.js)
    encaixar(f, d, base.skeleton);
    if (d.crianca && d.tipo === 'criança') encurtar(f);
    if (d.tipo === 'velho') { const livre = !ocupado(f, d); dobrar(f, 'spine_02', .17); dobrar(f, 'spine_03', .13); dobrar(f, 'Head', -.20); if (livre) bengala(f); }
    if (f.livre) variar(f, d);
    return true;
  }
  // altura, largura e formato do rosto próprios (D-190). Quem está sentado ou com a mão num objeto só muda o rosto.
  function variar(f, d) {
    const r = () => Math.random(), a = d.crianca ? 1 : (d.tipo === 'mulher' ? .91 : d.tipo === 'velho' ? .92 : .94) + r() * .12, l = a * (.95 + r() * .15);
    if (!f.seated && !f.kneel && !f.tarefa && !d.crianca) { f.man.scale.set(l, a, l); f.man.position.y *= a; }
    f.ossos.Head.scale.set(.94 + r() * .12, .96 + r() * .09, .96 + r() * .08);
  }

  // memória ocupada: cada forma uma vez e as cores de cada combinação
  const peso = () => {
    let bytes = 0; for (const F of formas.values()) bytes += F.N * (12 + 12 + 4 + 16) + F.I * 2;
    for (const G of coloridas.values()) bytes += G.attributes.color.array.length;
    return { formas: formas.size, cores: coloridas.size, mb: bytes / 1048576 };
  };
  return { descrever, trocar, peso };
}
