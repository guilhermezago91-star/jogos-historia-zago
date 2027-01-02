// D-210. Gerador de viva.bin.gz: cada uma das dez pessoas é posada em todas as poses e "fotografada" sem esqueleto;
// os pontos vizinhos são agrupados (um agrupamento só, que vale para todas as poses) e tudo vai para um arquivo compacto.
// Quem usa é js/mundo/pnyx-viva.js. Roda no navegador: abrir jogo.html?pnyx=parada#teste, entrar em "Explorar Atenas" e:
//   await (await import('./modelos/pnyx-pessoas/viva/gerar-viva.js')).gravar()
// gravar() baixa o arquivo; gravar(endereço) manda para um recebedor local.
import { grupo, posar, pos, vestirColo, malha, tecido, GENTE, POSES as PERNAS, PELE, NUCA } from './base.js';
import { aplicar, NOMES } from './poses.js';
import { groundY } from '../../../js/mundo/colisao.js';
import { criarFigura } from '../../../js/personagens/figura.js';
import { animarPessoas } from '../../../js/personagens/animado.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const P = Object.fromEntries(NOMES.map((n, i) => [n, i])), NP = NOMES.length;
const N = () => window.__nikos2;

// ---------- a saia de quem levanta: mesmo desenho de pontos do pano do colo, em volta das pernas ----------
function saiaEmPe(f, roupa) {
  const o = f.ossos, q = f.g.getWorldQuaternion(new THREE.Quaternion()), frente = V(0, 0, 1).applyQuaternion(q);
  const pelve = pos(o.pelvis), cintura = pos(o.spine_02), L = pos(o.thigh_l), R = pos(o.thigh_r), lado = L.clone().sub(R).setY(0).normalize();
  const joelho = pos(o.calf_l).add(pos(o.calf_r)).multiplyScalar(.5), pes = pos(o.foot_l).add(pos(o.foot_r)).multiplyScalar(.5);
  const barra = joelho.clone().lerp(pes, .42), anel = (c, rx, rz, j, prega) => Array.from({ length: 41 }, (_, i) => {
    const a = i / 40 * Math.PI * 2, k = 1 + prega * Math.sin(a * 11 + j * .4);
    return c.clone().addScaledVector(lado, Math.sin(a) * rx * k).addScaledVector(frente, -Math.cos(a) * rz * k);
  });
  const topo = pelve.clone().add(V(0, .02, 0));
  malha(Array.from({ length: 31 }, (_, j) => {
    const s = j / 30, c = s < .55 ? topo.clone().lerp(joelho, s / .55) : joelho.clone().lerp(barra, (s - .55) / .45);
    return anel(c, .175 + .035 * s, .135 + .025 * s, j, .02 + .06 * s);
  }), tecido(roupa.himation ?? roupa.tunic));
  const aneis = [[cintura.clone().lerp(pelve, .25), .128, .112], [pelve.clone().lerp(cintura, .3), .162, .14], [pelve.clone(), .18, .15], [pelve.clone().add(V(0, -.085, 0)), .185, .15]];
  malha(aneis.map(([c, rx, rz], j) => anel(c, rx, rz, j, .03)), tecido(roupa.tunic));
}

// ---------- fotografar cada pessoa em todas as poses ----------
const GRUPOS = [[/^(Head|neck)/, 'cab'], [/^(hand|thumb|index|middle|ring|pinky)\w*_l$/, 'mL'], [/^(hand|thumb|index|middle|ring|pinky)\w*_r$/, 'mR'], [/^lowerarm.*_l$/, 'aL'], [/^lowerarm.*_r$/, 'aR'], [/^upperarm.*_l$/, 'bL'], [/^upperarm.*_r$/, 'bR'], [/^thigh.*_l$/, 'cL'], [/^thigh.*_r$/, 'cR'], [/^(calf|foot|ball).*_l$/, 'pL'], [/^(calf|foot|ball).*_r$/, 'pR']];
function fotografar(f, variante, indice) {
  f.mixer.update(.001);
  const estilo = PERNAS[indice % 6];
  posar(f, { ...estilo, tronco: estilo.tronco * .6 });
  const guarda = { lugar: f.g.position.clone(), ossos: [] };
  f.man.traverse(o => { if (o.isBone) guarda.ossos.push([o, o.quaternion.clone(), o.position.clone()]); });
  const chao = groundY(f.g.position.x, f.g.position.z);
  const roupa = { himation: variante.receita.includes('m_himation') ? 0x38578a : undefined, tunic: 0xe6e6e6 };
  aplicar(f, 'ouvir', guarda, chao);
  guarda.lugar.y += chao + NUCA - pos(f.ossos.neck_01).y;
  const base = V(guarda.lugar.x, chao, guarda.lugar.z), meu = p => p.sub(base);

  const m = f.man.getObjectByName('pessoa nova');
  let G, usados, info;
  const fotos = [], nucas = [], cabecas = [];
  const pano = (antes) => {
    const verts = [], idx = [], cores = [];
    for (const p of grupo.children.slice(antes)) {
      const a = p.geometry.attributes.position, inicio = verts.length, c = p.material.color.getHex() === 0x38578a ? [.22, .34, .54] : [.9, .9, .9];
      for (let k = 0; k < a.count; k++) { const s = .88 + .12 * Math.abs(Math.sin(k * .73)); verts.push(meu(V().fromBufferAttribute(a, k))); cores.push(c.map(v => v * s)); }
      for (const k of p.geometry.index.array) idx.push(k + inicio);
      grupo.remove(p); p.geometry.dispose();
    }
    return { verts, idx, cores };
  };
  let tris, dadosPano;
  for (const nome of NOMES) {
    const emPe = aplicar(f, nome, guarda, chao), antes = grupo.children.length;
    (emPe ? saiaEmPe : vestirColo)(f, roupa, indice * 1.9);
    const roupaPosta = pano(antes);
    f.g.updateMatrixWorld(true);
    if (!G) {   // uma vez só: quais pontos existem, de que cor, de que osso
      G = m.geometry;
      const I = G.index.array, fim = G.drawRange.count === Infinity ? I.length : G.drawRange.count;
      usados = [...new Set(I.slice(0, fim))];
      const nomes = m.skeleton.bones.map(b => b.name), C = G.attributes.color, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight;
      const doOsso = nomes.map(n => (GRUPOS.find(([re]) => re.test(n)) || [0, 't'])[1]);
      const nucaY = pos(f.ossos.neck_01).y - chao;
      aplicar(f, nome, guarda, chao);
      info = usados.map(i => {
        const soma = {}; for (let k = 0; k < 4; k++) { const b = doOsso[SI.array[i * 4 + k]], w = SW.array[i * 4 + k]; soma[b] = (soma[b] || 0) + w; }
        const c = [C.getX(i) / 255, C.getY(i) / 255, C.getZ(i) / 255];
        const p = V().fromBufferAttribute(G.attributes.position, i); m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); meu(p);
        const gola = (c[1] > c[0] * .88 && c[0] > .35 || c[2] > c[0] * 1.3) && p.y < nucaY + .05;
        const osso = Object.entries(soma).sort((a, b) => b[1] - a[1])[0][0];
        const voto = (soma.mL || 0) + (soma.aL || 0) + (soma.bL || 0);
        return { c, osso, voto, cab: (soma.cab || 0) > .5 && !gola, fino: /^(mL|mR|pL|pR)$/.test(osso) };
      });
      const local = new Map(usados.map((v, j) => [v, j]));
      tris = { corpo: [], cabeca: [] };
      for (let t = 0; t < fim; t += 3) { const v = [0, 1, 2].map(k => local.get(I[t + k])); tris[v.filter(j => info[j].cab).length >= 2 ? 'cabeca' : 'corpo'].push(...v); }
      dadosPano = roupaPosta;
      const n = usados.length;
      roupaPosta.cores.forEach((c, k) => info.push({ c, osso: 'r' + (k < 1271 ? (k / 41 / 3 | 0) + '.' + (k % 41 / 5 | 0) : 'anel' + ((k - 1271) % 41 / 5 | 0)), voto: 0, cab: false, fino: false }));
      for (const k of roupaPosta.idx) tris.corpo.push(n + k);
    }
    const foto = usados.map(i => { const p = V().fromBufferAttribute(G.attributes.position, i); m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); return meu(p); });
    fotos.push(foto.concat(roupaPosta.verts));
    nucas.push(meu(pos(f.ossos.neck_01)));
    cabecas.push(f.ossos.Head.getWorldQuaternion(new THREE.Quaternion()));
  }
  const n0 = nucas[P.ouvir].clone(), zera = V(n0.x, 0, n0.z);
  fotos.forEach(l => l.forEach(p => p.sub(zera))); nucas.forEach(p => p.sub(zera));
  const q0 = cabecas[P.ouvir].clone().invert();
  return { fotos, info, tris, nucas, giros: cabecas.map(q => q.multiply(q0)), manto: !!roupa.himation };
}

// ---------- menos pontos (o mesmo agrupamento vale para todas as poses) ----------
function agrupar(F, idx, celula) {
  const detalhe = celula < .055, ref = F.fotos[P.ouvir], chaves = new Map(), grupos = [], id = new Map(), out = [], vistos = new Set();
  const mapa = i => {
    const { c, osso, fino } = F.info[i], p = ref[i], cel = fino && detalhe ? .008 : celula;
    const k = cel + ':' + Math.round(p.x / cel) + ',' + Math.round(p.y / cel) + ',' + Math.round(p.z / cel) + '|' + c.map(x => Math.round(x * 5)).join() + osso;
    let j = chaves.get(k); if (j === undefined) { j = grupos.length; chaves.set(k, j); grupos.push([]); }
    grupos[j].push(i); return j;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const v = [0, 1, 2].map(k => { const i = idx[t + k]; if (!id.has(i)) id.set(i, mapa(i)); return id.get(i); });
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    const s = [...v].sort((a, b) => a - b).join(); if (vistos.has(s)) continue; vistos.add(s);
    out.push(...v);
  }
  return { grupos, idx: out };
}
const media = (foto, g) => { const p = V(); for (const i of g) p.add(foto[i]); return p.divideScalar(g.length); };
function tingir(c, soPele) {   // as cores de marca viram manto, túnica ou pele de cada um
  const [r, g, b] = c;
  if (!soPele && b > r * 1.3) return [1, b / .54];
  if (!soPele && g > r * .88) return [2, r / .9];
  if (r > .48 && g / r > .64 && g / r < .76) return [3, r / .76];
  return [0, 0];
}
// ---------- gravação ----------
// Posições em inteiros de 16 bits (1/8192 m); a partir da segunda pose grava-se só a diferença para a primeira,
// separada por eixo: quem não mexe vira zero e o arquivo encolhe muito na compressão.
export const ESCALA = 8192;
const pedacos = []; let total = 0;
function guardar(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), sobra = (4 - bytes.length % 4) % 4, onde = [total, arr.length];
  pedacos.push(bytes, new Uint8Array(sobra)); total += bytes.length + sobra; return onde;
}
function cores(F, grupos, soPele) {
  const cor = new Uint8Array(grupos.length * 3), tinta = new Uint8Array(grupos.length), tom = new Float32Array(grupos.length);
  grupos.forEach((m, j) => { const c = F.info[m[0]].c, [t, k] = tingir(c, soPele); cor.set(c.map(x => Math.round(x * 255)), j * 3); tinta[j] = t; tom[j] = k; });
  return { cor: guardar(cor), tinta: guardar(tinta), tom: guardar(tom) };
}
function empacotar(F, grupos, idx, fotos, centro) {
  const n = grupos.length, q = new Int16Array(fotos.length * 3 * n), nor = new Int8Array(fotos.length * 3 * n);
  const temp = new THREE.BufferGeometry(); temp.setIndex(idx);
  temp.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  temp.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const a = temp.attributes.position, b = temp.attributes.normal;
  fotos.forEach((foto, k) => {
    grupos.forEach((g, j) => { const p = media(foto, g); if (centro) p.sub(centro); a.setXYZ(j, p.x, p.y, p.z); });
    temp.computeVertexNormals();
    for (let e = 0; e < 3; e++) for (let j = 0; j < n; j++) {
      const o = (k * 3 + e) * n + j;
      q[o] = Math.round(a.array[j * 3 + e] * ESCALA); nor[o] = Math.round(b.array[j * 3 + e] * 127);
    }
  });
  for (let k = fotos.length - 1; k > 0; k--) for (let o = 0; o < 3 * n; o++) q[k * 3 * n + o] -= q[o];
  return { n, idx: guardar(Uint16Array.from(idx)), pos: guardar(q), nor: guardar(nor) };
}
async function montarArquivo() {
  pedacos.length = 0; total = 0;
  const oficina = GENTE.map((variante, i) => {
    const f = criarFigura({ tunic: 0xe6e6e6, himation: variante.receita.includes('m_himation') ? 0x38578a : undefined, beard: variante.receita.includes('m_barba') });
    f.seated = true; f.semente = 100 + i; f.variante = { perfil: 'homem', ...variante }; f.skinHex = PELE; f.legs.forEach(l => { l.visible = false; });
    const x = -60 + i * 2, z = 40; f.g.position.set(x, groundY(x, z), z); grupo.add(f.g); return f;
  });
  N().scene.add(grupo);
  for (const _ of animarPessoas()) { }
  const tipos = [];
  for (let i = 0; i < oficina.length; i++) {
    await new Promise(r => setTimeout(r, 0));
    const F = fotografar(oficina[i], GENTE[i], i), n0 = F.nucas[P.ouvir];
    const corpo = [.042, .115].map(c => {
      const { grupos, idx } = agrupar(F, F.tris.corpo, c), voto = Uint8Array.from(grupos, m => Math.round(Math.min(1, F.info[m[0]].voto) * 255));
      return { ...empacotar(F, grupos, idx, F.fotos), ...cores(F, grupos, false), voto: guardar(voto) };
    });
    const cabeca = [.006, .062].map(c => {
      const { grupos, idx } = agrupar(F, F.tris.cabeca, c);
      return { ...empacotar(F, grupos, idx, [F.fotos[P.ouvir]], n0), ...cores(F, grupos, true) };
    });
    tipos.push({ corpo, cabeca, nucas: F.nucas.map(v => v.toArray().map(x => +x.toFixed(4))), giros: F.giros.map(g => g.toArray().map(x => +x.toFixed(5))) });
  }
  oficina.forEach(f => grupo.remove(f.g)); N().scene.remove(grupo);
  let cabecalho = new TextEncoder().encode(JSON.stringify({ v: 1, poses: NOMES, escala: ESCALA, tipos }));
  cabecalho = new Uint8Array([...cabecalho, ...new Array((4 - cabecalho.length % 4) % 4).fill(32)]);
  const bruto = new Blob([new Uint32Array([cabecalho.length]), cabecalho, ...pedacos]);
  return new Response(bruto.stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
export async function gravar(endereco) {
  const arquivo = await montarArquivo();
  if (endereco) await fetch(endereco, { method: 'POST', body: arquivo });
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(arquivo); a.download = 'viva.bin.gz'; a.click(); }
  return arquivo.size;
}
