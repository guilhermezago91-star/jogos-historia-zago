// Rios Erídano e Ilisso (prancha "Águas e portões de Atenas"; D-166): água rasa com correnteza e fundo de seixos, pontes, pedras,
// juncos, espadanas e loendros. As peças foram modeladas no Blender (modelos/rio/); aqui só há a água, o encaixe e a distância.
// O traçado do Erídano é o da Planta C e o do Ilisso é o da D-152. ?rio=nao volta ao rio antigo.
import { P } from '../estado.js';
import { hash2, smooth, segNearest } from '../util.js';
import { Hg, Hv, RIVER, riverDist } from './planta.js';
import { BRIDGES, inBridge, solidHit } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz } from '../motor/assets.js';

export const RIOS = { pronto: false, falhou: false, aguas: [], lotes: [], pontes: [], contagem: {} };
const tempo = { value: 0 }, NIVEL = -.45, LONGE = 85, TRECHO = 45;

/* ---------- água ---------- */
// aRio = (distância com sinal até o eixo, comprimento já corrido). "raso" = 1: rio sem calha (Ilisso), com praia de seixos dos lados.
const FRAG = `
  vec2 celula(vec2 p) {   // seixos: x = distância até a borda, y = número da pedra
    vec2 n = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j)), h = fract(sin(vec2(dot(n + g, vec2(127.1, 311.7)), dot(n + g, vec2(269.5, 183.3)))) * 43758.5453);
      float d = length(g + .15 + h * .7 - f); if (d < a) { b = a; a = d; id = h.x; } else if (d < b) b = d;
    }
    return vec2(b - a, id);
  }
  float grao(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1., 0.), vec2(12.9, 78.2)), dot(i + vec2(0., 1.), vec2(12.9, 78.2)), dot(i + 1., vec2(12.9, 78.2)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`;
const COR = `
  float s = vRio.x, l = vRio.y, longe = length(cameraPosition - vM), perto = 1. - smoothstep(20., 60., longe);
  float beira = mix(1.42, 1.62 + (grao(vec2(l * .23, s > 0. ? 3. : 9.)) - .5) * .9, raso), fora = abs(s) - beira, fundo = clamp(-fora / beira, 0., 1.);
  float corre = l - uT * .85;
  float o1 = grao(vec2(s * 2.6 + sin(l * .4) * .4, corre * .9)), o2 = grao(vec2(s * 5.5 - l * .3, (l - uT * 1.25) * 2.1)), onda = o1 * .62 + o2 * .38;
  vec2 p = vM.xz + (onda - .5) * .10 * smoothstep(0., .3, fundo);
  vec2 c1 = celula(p * 3.3), c2 = celula(p * 7.3 + 7.);
  float mancha = grao(p * .7);
  vec3 areia = mix(vec3(.66, .57, .41), vec3(.54, .48, .37), mancha);
  vec3 seixo = mix(vec3(.50, .47, .40), vec3(.80, .74, .62), c1.y); seixo = mix(seixo, vec3(.62, .47, .33), step(.82, c1.y) * .6);
  vec3 miudo = mix(vec3(.52, .47, .38), vec3(.76, .69, .55), c2.y);
  vec3 leito = mix(areia, mix(miudo * .70, miudo, smoothstep(.03, .16, c2.x)), .75 * perto);
  leito = mix(leito, mix(seixo * .55, seixo, smoothstep(.12, .34, c1.x)), smoothstep(.06, .13, c1.x) * step(.45, fract(c1.y * 7.3 + mancha * .4)) * (.35 + .65 * perto));
  float molhado = 1. - smoothstep(.0, .55, fora);
  vec3 seco = leito * mix(1., .66, molhado);
  float prof = smoothstep(.0, .75, fundo);
  vec3 agua = mix(leito, leito * leito * 1.75, .8) * mix(vec3(.54, .55, .47), vec3(.52, .66, .58), prof);
  agua = mix(agua, vec3(.07, .20, .23), prof * .30);
  agua *= .90 + onda * .24;
  vec3 v = normalize(cameraPosition - vM); float rasante = pow(1. - clamp(v.y, 0., 1.), 4.);
  agua = mix(agua, vec3(.30, .45, .54), clamp(rasante * .60 + smoothstep(.50, .78, onda) * .26, 0., .6));
  agua += vec3(1., .97, .86) * smoothstep(.72, .88, onda) * .22 * (.25 + .75 * perto);
  float espuma = smoothstep(.13, .0, abs(fora + .07 + (o2 - .5) * .12)) * smoothstep(.35, .7, o1);
  agua = mix(agua, vec3(.74, .80, .76), espuma * .38);
  float dentro = smoothstep(.03, -.05, fora);
  diffuseColor.rgb = mix(seco, agua, dentro);
  float margem = 1. - smoothstep(.7, 2.1 + grao(vM.xz * .6) * .9, fora);
  diffuseColor.a = mix(max(dentro * mix(.80, .97, prof), molhado * .7), max(dentro, margem * margem), raso);`;
function materialAgua(raso) {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: !!raso, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = tempo; s.uniforms.raso = { value: raso };
    s.vertexShader = 'attribute vec2 aRio; varying vec2 vRio; varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRio = aRio; vM = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'uniform float uT, raso; varying vec2 vRio; varying vec3 vM;\n' + FRAG + s.fragmentShader.replace('#include <color_fragment>', COR);
  };
  return m;
}
// pontos a cada ~passo ao longo do rio, com a direção de cada um
function percurso(pontos, passo) {
  const c = new THREE.CurvePath(); pontos.slice(1).forEach((p, i) => c.add(new THREE.LineCurve3(new THREE.Vector3(pontos[i][0], 0, pontos[i][1]), new THREE.Vector3(p[0], 0, p[1]))));
  const L = c.getLength(), n = Math.round(L / passo), o = [];
  for (let i = 0; i <= n; i++) o.push(c.getPointAt(i / n));
  return o.map((p, i) => { const a = o[Math.max(0, i - 2)], b = o[Math.min(n, i + 2)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x, z: p.z, tx: (b.x - a.x) / d, tz: (b.z - a.z) / d, l: i * L / n }; });
}
function fitaAgua(pts, larg, altura, raso, nome) {
  const K = raso ? 8 : 2, pos = [], rio = [], nor = [], idx = [];
  pts.forEach(p => { for (let k = 0; k <= K; k++) { const s = (k / K * 2 - 1) * larg, x = p.x - p.tz * s, z = p.z + p.tx * s; pos.push(x, altura(x, z), z); rio.push(s, p.l); nor.push(0, 1, 0); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aRio', new THREE.Float32BufferAttribute(rio, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, materialAgua(raso)); m.name = nome; m.renderOrder = 2; m.raycast = () => { }; RIOS.aguas.push(m); return m;
}
export const aguaEridano = () => fitaAgua(percurso(RIVER, 1.5), 1.85, () => NIVEL, 0, 'Erídano: água');
export function aguaIlisso(curva) {   // curva = pontos já suavizados do Ilisso
  RIOS.ilisso = curva; return fitaAgua(percurso(curva.map(p => [p.x, p.z]), 1.5), 4.6, (x, z) => Hg(x, z) + .035, 1, 'Ilisso: água');
}

/* ---------- pontes, pedras e plantas ---------- */
export function construirRios(scene) {
  return carregarGLBLocal('modelos/rio/rio.glb').then(gl => {
    const G = new THREE.Group(); G.name = 'rios: pontes, pedras e plantas'; scene.add(G);
    for (const b of BRIDGES) {
      const o = gl.scene.children.find(q => q.name === 'Ponte-' + b.id.replace('bridge_', '')); if (!o) throw new Error('ponte ausente: ' + b.id);
      const c = o.clone(true); corrigirMateriais(c); c.position.set(b.x, Hg(b.x, b.z), b.z); c.rotation.y = -b.ang; c.traverse(q => { q.castShadow = q.receiveShadow = true; }); G.add(c); RIOS.pontes.push(c);
    }
    const antiga = scene.getObjectByName('pontes simples'); if (antiga) antiga.visible = false;
    const kit = Object.fromEntries(['Pedra-A', 'Pedra-B', 'Pedra-C', 'Junco', 'Espadana', 'Loendro'].map(n => [n, criarKit(gl, n)]));
    for (const [nome, larg] of [['eridano', 1.42], ['ilisso', 1.62]]) {
      const er = nome === 'eridano', pts = percurso(er ? RIVER : RIOS.ilisso.map(p => [p.x, p.z]), .5); let lote = {}, ini = 0;
      const fecha = i => {
        const a = pts[ini], b = pts[i], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, r = Math.hypot(a.x - b.x, a.z - b.z) / 2 + 6, g = new THREE.Group(); g.name = 'margem do ' + nome;
        for (const [n, m] of Object.entries(lote)) for (const im of instanciarKit(kit[n], m, g)) { const q = new THREE.BufferGeometry(); q.index = im.geometry.index; q.attributes = im.geometry.attributes; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0, z), r); im.geometry = q; im.frustumCulled = true; im.raycast = () => { }; RIOS.contagem[n] = (RIOS.contagem[n] || 0) + m.length; }
        if (g.children.length) { G.add(g); RIOS.lotes.push({ g, x, z, r }); } lote = {}; ini = i;
      };
      pts.forEach((p, i) => {
        if (p.l - pts[ini].l > TRECHO) fecha(i);
        for (const lado of [-1, 1]) {
          const h = k => hash2(i * 3 + lado, k + (er ? 0 : 50)), moita = smooth(.42, .70, ruido(p.l * .11 + lado * 40, er ? 5 : 8));
          const por = (n, d, e, afunda, ey = 1) => {
            const x = p.x - p.tz * d * lado, z = p.z + p.tx * d * lado; if (Math.abs(x) > 296 || Math.abs(z) > 246 || pertoDaPonte(x, z) || solidHit(x, z, .3) || semPlanta(x, z)) return;
            (lote[n] = lote[n] || []).push(matriz(x, (er ? Hv(x, z) : Hg(x, z)) - afunda, z, h(9) * 6.28, e, e * ey, e * (.85 + h(8) * .3)));
          };
          if (h(1) < .16 + moita * .62) por(h(2) < .17 ? 'Espadana' : 'Junco', larg + (er ? .02 + h(3) * .42 : -.15 + h(3) * .8), .62 + h(4) * .5, .03, .8 + h(5) * .45);
          if (h(11) < .30) { const e = .09 + h(13) ** 3 * (er ? .30 : .42); por('Pedra-' + 'ABC'[h(12) * 3 | 0], larg - .25 + h(14) * (er ? .55 : 1.7), e, e * .12); }
          if (!er && h(21) < .26) { const e = .10 + h(23) ** 2 * .20; por('Pedra-' + 'ABC'[h(22) * 3 | 0], h(24) * 1.25, e, e * .1); }   // pedras no meio da água, baixas: dá para atravessar
          if (!er && h(31) < .035) por('Loendro', 2.7 + h(32) * 1.1, .8 + h(33) * .4, .02);
        }
      });
      fecha(pts.length - 1);
    }
    return RIOS.pronto = true;
  }).catch(e => { console.warn('Peças do rio indisponíveis:', e && e.message); RIOS.falhou = true; return false; });
}
const ruido = (x, k) => { const i = Math.floor(x), f = smooth(0, 1, x - i); return hash2(i, k) * (1 - f) + hash2(i + 1, k) * f; };
const pertoDaPonte = (x, z) => BRIDGES.some(b => { const dx = x - b.x, dz = z - b.z; return Math.abs(-dx * b.s + dz * b.c) < b.hw + .7 && Math.abs(dx * b.c + dz * b.s) < b.hl + 6; });
// passagem livre até a água: a frente da fonte Calírroe, o templo de Ártemis e o aguadeiro do curtume
const semPlanta = (x, z) => Math.hypot(x - 207, z - 117.6) < 5.2 || Math.hypot(x - 182, z - 170) < 11;
export function atualizarRios(dt) {
  tempo.value = (tempo.value + dt) % 3600;
  for (const { g, x, z, r } of RIOS.lotes) g.visible = Math.hypot(P.x - x, P.z - z) - r < LONGE;
}
