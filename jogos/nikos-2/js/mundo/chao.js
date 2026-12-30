// Chão da cidade e dos arredores (pedido do professor, 16/12/2026). Ligado por padrão; ?chao=antigo volta ao chão anterior.
// Só aparência: Hg, inclinação e colisão não mudam. O terreno continua sendo a mesma malha; muda o material.
//   - cor de base por vértice (corChao, usada por cidade.js; a Via Panatenaica se funde a ela nos ombros);
//   - um mapa desenhado uma vez a partir da Planta C diz onde é cidade (vermelho), rua (verde) e pé de parede (azul);
//   - uma textura de detalhe feita na hora: terra (R), capim (G), cascalho (B) e manchas largas (A);
//   - por cima, tufos de capim seco e pedras soltas, em duas malhas instanciadas.
// Em 415 a.C. a praça da Ágora e as ruas eram de terra batida e cascalho; calçamento de laje é posterior.
import { clamp, hash2, pointInPoly, smooth } from '../util.js';
import { semCapim, ilissoDist } from './santuarios.js';
import { RIO_NOVO } from '../config.js';
import { noCurtume } from './curtume.js';
import { noPatio } from './patio-cargas.js';
import { naCantaria } from './cantaria.js';
import { nasVinhas } from './vinhas-e-olival.js';
import { naAldeia } from './aldeia.js';
import { noCampo } from './campo.js';
import { D, LOC, FP, Hg, riverDist, slopeAt, pnyxMasc, fossoProf, marDist } from './planta.js';
import { naLonga } from './muralhas-longas.js';
import { canStand, groundY } from './colisao.js';
import { CAMINHOS_PLATO } from './acropole-chao.js';

export const CHAO_NOVO = new URLSearchParams(location.search).get('chao') !== 'antigo';

const mistura = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ruido(x, z, esc) {
  const u = x / esc, v = z / esc, i = Math.floor(u), j = Math.floor(v), f = smooth(0, 1, u - i), g = smooth(0, 1, v - j);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
}

const RURAL = { olive: [.63, .59, .37], vine: [.62, .54, .34], grain: [.80, .69, .37], farm: [.69, .60, .38], cemetery: [.69, .63, .45], grove: [.50, .53, .28] };
export function corChao(x, z, h) {
  const largo = ruido(x + 700, z + 300, 46), medio = ruido(x + 90, z - 210, 13);
  let c;
  if (pointInPoly(x, z, D.wall)) c = mistura([.69, .57, .39], [.79, .69, .48], largo * .7 + medio * .3);            // terra da cidade
  else c = mistura([.69, .61, .39], [.56, .55, .30], smooth(.3, .7, largo * .65 + medio * .35));                    // campo seco
  const ac = D.agora_core.bounds, da = Math.max(ac[0] - x, x - ac[2], ac[1] - z, z - ac[3]);
  if (da < 9) c = mistura(c, mistura([.79, .70, .50], [.86, .79, .60], medio), 1 - smooth(-4, 9, da));               // praça: cascalho claro
  if (h > 22.5) c = [.78, .73, .62];
  for (const r of D.rural_plots) {
    const d = Math.max(Math.abs(x - r.x) - r.w / 2, Math.abs(z - r.z) - r.h / 2);
    if (d < 3) c = mistura(c, RURAL[r.kind] || c, 1 - smooth(-2, 3, d));
  }
  if (h > 3) c = mistura(c, [.68, .63, .51], Math.min(h / 24, 1) * .5);
  const rio = riverDist(x, z);
  if (RIO_NOVO) { const il = ilissoDist(x, z); if (il < 11) c = mistura(c, [.47, .52, .27], (1 - smooth(4, 11, il)) * .7); }   // beira do Ilisso mais verde (D-166)
  if (rio < 7) c = mistura(c, mistura([.46, .50, .25], [.52, .43, .28], 1 - smooth(1, 2.6, rio)), (1 - smooth(1.5, 7, rio)) * .85);
  if (RIO_NOVO && rio < 2.6) c = mistura(c, [.34, .29, .20], (1 - smooth(1.5, 2.6, rio)) * .8);   // barranco de terra úmida (D-166)
    // margem: verde, e lama junto da água
  const pm = pnyxMasc(x, z); if (pm > 0) {
    // Calcário exposto entre faixas de terra compactada. Mantém os caminhos do mapa.
    const veio = ruido(x + z*.55, z, 2.7)*.64 + ruido(x, z, 7)*.36;
    const cor = mistura([.64,.51,.35], [.72,.675,.58], smooth(.28,.66,veio));
    c = mistura(c, cor, pm*.93);
  }
  const dg = LOC.dipylon; if (dg) { const dd = Math.hypot(x - dg.x, z - dg.z); if (dd < 14) c = mistura(c, [.78, .68, .48], (1 - smooth(6, 14, dd)) * .75); }
  const f = fossoProf(x, z); if (f > .05) c = mistura(c, [.48, .38, .26], Math.min(f / 1.2, 1) * .5);
  const mar = marDist(x, z); if (mar > -12) c = mistura(c, mistura([.84, .74, .53], [.55, .49, .36], smooth(-1.6, .8, mar)), smooth(-12, -5, mar + medio * 3));   // praia: areia clara, molhada junto da água
  const n = (ruido(x, z, 4.5) - .5) * .07;
  return [clamp(c[0] + n, 0, 1), clamp(c[1] + n, 0, 1), clamp(c[2] + n * .8, 0, 1)];
}

/* ---------- o mapa: cidade, rua, pé de parede ---------- */
const MW = 2048, MH = 1707, ESC = MW / 600;
function desenharMapa() {
  const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
  const c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, MW, MH);
  c.globalCompositeOperation = 'lighter';
  const P = p => [(p[0] + 300) * ESC, (p[1] + 250) * ESC];
  const caminho = (pts, fecha) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(p))); if (fecha) c.closePath(); };
  // vermelho: dentro da muralha
  c.filter = `blur(${4 * ESC}px)`; c.fillStyle = '#f00'; caminho(D.wall, true); c.fill();
  // verde: ruas e estradas
  c.filter = `blur(${.55 * ESC}px)`; c.strokeStyle = '#0f0'; c.lineJoin = c.lineCap = 'round';
  c.globalCompositeOperation = 'lighten';
  for (const r of D.roads) {
    if (CAMINHOS_PLATO.includes(r.id)) continue;
    c.lineWidth = ((r.width || 3) + (r.id === 'panatenaica' ? 1.4 : .5)) * ESC; caminho(r.points, false); c.stroke();
  }
  if (D.long_walls) { c.filter = `blur(${2.2 * ESC}px)`; c.lineWidth = 15 * ESC; caminho(D.long_walls.costa, false); c.stroke(); }   // praia sem capim (D-165)
  // azul: pé de quarteirão e de muralha, numa camada à parte e somada por cima
  const b = document.createElement('canvas'); b.width = MW; b.height = MH;
  const k = b.getContext('2d');
  k.filter = `blur(${1.5 * ESC}px)`; k.fillStyle = k.strokeStyle = '#00f'; k.lineJoin = 'round';
  const forma = (pts, fecha) => { k.beginPath(); pts.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...P(p))); if (fecha) k.closePath(); };
  for (const q of D.urban_blocks) { forma(q.polygon, true); k.fill(); }
  for (const id of Object.keys(FP)) {
    const l = LOC[id], f = FP[id];
    if (!l || !f.width || !f.depth || ['agora', 'market', 'pnyx', 'theatre'].includes(id) || f.width > 40 || Hg(l.x, l.z) > 22) continue;
    const z = l.z + (f.dz || 0), w = f.width / 2, d = f.depth / 2;
    forma([[l.x - w, z - d], [l.x + w, z - d], [l.x + w, z + d], [l.x - w, z + d]], true); k.fill();
  }
  k.lineWidth = 4.5 * ESC; forma(D.wall, false); k.stroke();
  if (D.long_walls) for (const l of D.long_walls.lados) { forma(l, false); k.stroke(); }
  c.filter = 'none'; c.globalCompositeOperation = 'lighter'; c.drawImage(b, 0, 0);
  return cv;
}

/* ---------- a textura de detalhe, repetível ---------- */
function desenharDetalhe() {
  const N = 512, px = new Uint8Array(N * N * 4);
  let s = 415; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const m = (a, n) => ((a % n) + n) % n;
  const fbm = (oitavas, semente) => {
    const out = new Float32Array(N * N); let soma = 0;
    oitavas.forEach(([n, amp]) => {
      soma += amp;
      // mesma conta de antes, mas o valor de cada canto da grade, o índice e a suavização de cada coluna e de cada linha
      // são calculados uma vez só (antes eram refeitos em todo pixel): o resultado sai idêntico, bem mais rápido (D-138)
      const passo = N / n, W = n + 1, grade = new Float64Array(W * W);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) grade[j * W + i] = hash2(m(i, n) + semente + n, m(j, n) + semente * 3);
      const ind = new Int32Array(N), supe = new Float64Array(N);
      for (let t = 0; t < N; t++) { ind[t] = Math.floor(t / passo); supe[t] = smooth(0, 1, t / passo - ind[t]); }
      for (let y = 0; y < N; y++) {
        const j = ind[y], g = supe[y], l0 = j * W, l1 = l0 + W;
        for (let x = 0; x < N; x++) {
          const i = ind[x], f = supe[x];
          out[y * N + x] += amp * ((grade[l0 + i] * (1 - f) + grade[l0 + i + 1] * f) * (1 - g) + (grade[l1 + i] * (1 - f) + grade[l1 + i + 1] * f) * g);
        }
      }
    });
    for (let t = 0; t < out.length; t++) out[t] /= soma;
    return out;
  };
  const terra = fbm([[8, 1], [32, .8], [128, .6]], 11), largo = fbm([[4, 1], [9, .55], [21, .3]], 57);
  const capim = new Float32Array(N * N).fill(.32), cascalho = new Float32Array(N * N).fill(.5);
  for (let t = 0; t < terra.length; t++) terra[t] = clamp(.5 + (terra[t] - .5) * 2.1 + (R() - .5) * .16, 0, 1);
  for (let k = 0; k < 5200; k++) {   // folhas de capim: riscos curtos, claros e escuros, quase na mesma direção
    let x = R() * N, y = R() * N; const a = -1.57 + (R() - .5) * 1.7, L = 7 + R() * 16, v = R() < .25 ? .12 : .55 + R() * .45;
    for (let t = 0; t < L; t++) { capim[m(Math.round(y), N) * N + m(Math.round(x), N)] = v * (.65 + .35 * t / L); x += Math.cos(a); y += Math.sin(a); }
  }
  for (let k = 0; k < 1900; k++) {   // pedrinhas: claras em cima e à esquerda, com sombra embaixo e à direita
    const cx = R() * N, cy = R() * N, r = .8 + Math.pow(R(), 3.2) * 3.4, ach = .55 + R() * .45, tom = .56 + R() * .26, Rr = Math.ceil(r) + 2;
    for (let dy = -Rr; dy <= Rr; dy++) for (let dx = -Rr; dx <= Rr; dx++) {
      const i = m(Math.round(cy) + dy, N) * N + m(Math.round(cx) + dx, N);
      const d = Math.hypot(dx / r, dy / (r * ach)), ds = Math.hypot((dx - r * .45) / r, (dy - r * .45) / (r * ach));
      if (d < 1) cascalho[i] = clamp(tom + (-dx - dy) / r * .14, 0, 1);
      else if (ds < 1.05) cascalho[i] = Math.min(cascalho[i], .38);
    }
  }
  for (let t = 0; t < N * N; t++) { px[t * 4] = terra[t] * 255; px[t * 4 + 1] = capim[t] * 255; px[t * 4 + 2] = cascalho[t] * 255; px[t * 4 + 3] = clamp(.5 + (largo[t] - .5) * 1.9, 0, 1) * 255; }
  const tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 8; tex.needsUpdate = true;
  return tex;
}

function material(base, uniformes) {
  base.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniformes);
    s.vertexShader = 'varying vec3 vMundo; varying float vDeitado;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vDeitado = normalize(mat3(modelMatrix) * objectNormal).y;`);
    s.fragmentShader = 'uniform sampler2D mapaChao, detalhe; varying vec3 vMundo; varying float vDeitado;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vMundo.xz;
      vec3 onde = texture2D(mapaChao, vec2((p.x + 300.0) / 600.0, 1.0 - (p.y + 250.0) / 500.0)).rgb;
      mat2 giro = mat2(.8, .6, -.6, .8);
      vec4 fino = texture2D(detalhe, p * .21);
      vec4 medio = texture2D(detalhe, giro * p * .057 + .31);
      vec4 largo = texture2D(detalhe, giro * giro * p * .0093 + .73);
      float ruidoBorda = (medio.a - .5) * .75 + (fino.r - .5) * .22;
      float cidade = smoothstep(.38, .62, onde.r + ruidoBorda * .5);
      float rua = smoothstep(.34, .72, onde.g + ruidoBorda);
      float pe = onde.b;
      vec3 base = diffuseColor.rgb;
      // terra: grão fino, torrões e manchas de poeira
      vec3 cor = base * (1.0 + (fino.r - .5) * .30 + (medio.r - .5) * .17 + (largo.a - .5) * .20);
      cor = mix(cor, cor * vec3(.97, .88, .74), smoothstep(.45, .2, medio.a) * .45);   // terra úmida: mais marrom, não mais cinza
      cor = mix(cor, cor * vec3(1.10, 1.07, .98), smoothstep(.58, .82, medio.a) * .7);
      float ondeBrita = smoothstep(.48, .78, medio.a);
      float brita = smoothstep(.55, .63, fino.b) * ondeBrita;
      cor = mix(cor, base * vec3(1.10, 1.10, 1.08) * (.72 + fino.b * .5), brita * .6);
      cor *= 1.0 - smoothstep(.46, .39, fino.b) * .12 * ondeBrita;
      // capim: muito fora da muralha, um pouco junto das paredes dentro dela
      float mato = (1.0 - cidade) * smoothstep(.30, .58, largo.a * .65 + medio.a * .55);
      mato = max(mato, cidade * smoothstep(.16, .42, pe) * smoothstep(.55, .75, medio.a) * .55);
      mato *= (1.0 - rua);
      vec3 palha = mix(vec3(.47, .48, .21), vec3(.72, .63, .33), smoothstep(.3, .7, largo.a)) * (.62 + fino.g * .72);
      cor = mix(cor, palha, mato * (.45 + .55 * smoothstep(.25, .6, fino.g)));
      // rua: cascalho batido, mais claro no meio, com pedrinhas
      vec3 via = mix(base, vec3(.83, .72, .50), .62) * (1.0 + (fino.r - .5) * .22 + (medio.r - .5) * .20);
      via = mix(via, vec3(.87, .80, .64) * (.72 + fino.b * .42), smoothstep(.55, .63, fino.b) * .6);
      via *= 1.0 - smoothstep(.46, .39, fino.b) * .13;
      via *= 1.0 + smoothstep(.75, 1.0, onde.g) * .07;
      cor = mix(cor, via, rua);
      // encosta: o calcário aparece onde o morro empina
      float rocha = smoothstep(.12, .32, 1.0 - vDeitado + (medio.a - .5) * .20) * .85;
      rocha *= 1.0 - smoothstep(.0, .2, -vMundo.y) * smoothstep(.47, .39, base.r) * .9;   // barranco do rio: terra, não calcário (D-166)
      vec3 pedra = vec3(.78, .73, .61) * (1.0 + (medio.r - .5) * .55 + (fino.r - .5) * .32);
      pedra *= 1.0 - smoothstep(.46, .38, medio.b) * .18;
      cor = mix(cor, pedra, rocha);
      // sombra no pé das paredes, que assenta os prédios no chão
      cor *= 1.0 - smoothstep(.06, .55, pe) * .30;
      diffuseColor.rgb = cor;`);
  };
  base.needsUpdate = true;
  return base;
}

/* ---------- tufos de capim e pedras soltas ---------- */
function* soltos(scene, mapa) {
  const px = mapa.getContext('2d').getImageData(0, 0, MW, MH).data;
  const ler = (x, z) => { const i = (Math.round((z + 250) * ESC) * MW + Math.round((x + 300) * ESC)) * 4; return [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255]; };
  let s = 1415; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tufos = [], pedras = [];
  for (let k = 0; k < 160000 && (tufos.length < 7000 || pedras.length < 1500); k++) {
    if (k % 100 === 0) yield;
    const x = -296 + R() * 560, z = -246 + R() * 440, [cid, rua, pe] = ler(x, z);
    if (rua > .2 || (cid > .5 && (pe < .12 || pe > .5))) continue;   // os testes baratos vêm antes (D-149); nenhum deles gasta sorteio
    if (D.rural_plots.some(r => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.h / 2)) continue;
    if (riverDist(x, z) < 1.6 || semCapim(x, z) || noCurtume(x, z) || noPatio(x, z) || naCantaria(x, z) || nasVinhas(x, z) || naAldeia(x, z) || noCampo(x, z) || naLonga(x, z)) continue;   // semCapim: Ilisso, Calírroe e Agrótera (D-152)
    const h = Hg(x, z); if (h > 21) continue;
    const incl = slopeAt(x, z); if (incl > 1.1) continue;
    let chance;
    if (cid > .5) { if (!canStand(x, z) || Math.abs(groundY(x, z) - h) > .12) continue; chance = .5; }
    else chance = smooth(.3, .62, ruido(x + 40, z + 80, 31)) * .55 + .04;
    if (R() > chance) continue;
    if (R() < (incl > .35 ? .5 : .16)) { if (pedras.length < 1500) pedras.push([x, h, z]); }
    else if (tufos.length < 7000) tufos.push([x, h, z, cid > .5]);
  }
  const o = new THREE.Object3D(), cor = new THREE.Color();
  // tufo: três folhas cruzadas com o desenho de um maço de capim
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x0 = 40 + R() * 48, alt = 55 + R() * 70, desvio = (R() - .5) * 90;
    g.strokeStyle = `rgb(${200 + R() * 55},${200 + R() * 55},${150 + R() * 60})`; g.lineWidth = 2.2 + R() * 2.4;
    g.beginPath(); g.moveTo(x0, 128); g.quadraticCurveTo(x0 + desvio * .2, 128 - alt * .6, x0 + desvio, 128 - alt); g.stroke();
  }
  const folha = new THREE.PlaneGeometry(.95, .62).translate(0, .29, 0), pos = [], uv = [], nor = [];
  for (let f = 0; f < 3; f++) {
    const q = folha.clone().rotateY(f * Math.PI / 3).toNonIndexed();
    pos.push(...q.attributes.position.array); uv.push(...q.attributes.uv.array);
    for (let v = 0; v < 6; v++) nor.push(0, 1, 0);
  }
  const gt = new THREE.BufferGeometry();
  gt.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gt.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gt.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const T = new THREE.InstancedMesh(gt, new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), alphaTest: .35, side: THREE.DoubleSide, emissive: 0x16180a }), tufos.length);
  tufos.forEach(([x, h, z, naCidade], i) => {
    const e = (naCidade ? .5 : .7) + R() * .75;
    o.position.set(x, h - .03, z); o.rotation.set(0, R() * 6.28, 0); o.scale.set(e, e * (.75 + R() * .6), e); o.updateMatrix(); T.setMatrixAt(i, o.matrix);
    const t = R(); T.setColorAt(i, cor.setRGB(.56 + t * .2, .57 + t * .14, .33 + t * .12));   // palha seca misturada com verde (D-192: o amarelo forte parecia enfeite)
  });
  const Pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), pedras.length);
  const casa = LOC.house, fc = FP.house, naEntrada = (x, z) => Math.abs(x - casa.x) < fc.width / 2 + 3 && Math.abs(z - casa.z) < fc.depth / 2 + 3;   // nada de pedra solta nos degraus da Casa de Nikos (D-196)
  pedras.forEach(([x, h, z], i) => {
    const e = .09 + Math.pow(R(), 2.4) * .42;
    o.position.set(x, h + e * .12, z); o.rotation.set(R() * 6.28, R() * 6.28, R() * 6.28); o.scale.set(e * (1 + R()), e * .55, e * (.8 + R() * .7)); if (naEntrada(x, z)) o.scale.setScalar(0); o.updateMatrix(); Pm.setMatrixAt(i, o.matrix);
    const t = R(); Pm.setColorAt(i, cor.setRGB(.60 + t * .17, .57 + t * .16, .48 + t * .14));
  });
  const grupo = new THREE.Group(); grupo.name = 'chao-soltos'; grupo.add(T, Pm);
  grupo.traverse(q => { q.frustumCulled = false; q.raycast = () => { }; });
  scene.add(grupo);
  return { tufos: tufos.length, pedras: pedras.length };
}

// Material do chão: só precisa da Planta C, então entra antes de o jogador ver a cidade.
let mapaPronto = null;
export function vestirChao(scene) {
  if (!CHAO_NOVO) return;
  const mapa = mapaPronto = desenharMapa(), tex = new THREE.CanvasTexture(mapa);
  tex.anisotropy = 4;
  const U = { mapaChao: { value: tex }, detalhe: { value: desenharDetalhe() } };
  const terreno = scene.getObjectByName('terreno');
  material(terreno.material, U);
  const longe = scene.getObjectByName('terreno-longe');
  if (longe) { longe.material.color.setRGB(.63, .58, .35); material(longe.material, U); }
  const fitas = scene.getObjectByName('ruas-fitas');
  if (fitas) fitas.visible = false;   // as ruas passam a ser desenhadas no próprio chão
}
// chamado depois que o mundo está montado (os tufos e as pedras consultam a colisão)
export function* espalharSoltos(scene) {
  if (!CHAO_NOVO) return;
  scene.getObjectByName('terreno').userData.chao = yield* soltos(scene, mapaPronto);
  mapaPronto = null;
}
