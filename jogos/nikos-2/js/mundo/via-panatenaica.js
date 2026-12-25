// Via Panatenaica (D-078): aparência de terra batida e cascalho compactado, só com material procedural (nenhum arquivo novo).
// Só visual: traçado, largura da pista (Planta C: 4 u), posição e colisões ficam como estavam. Quem monta é buildRoads (cidade.js),
// que passa os pontos da Planta C, a função de altura (a mesma de antes) e a cor do chão, para os ombros se fundirem ao terreno.
// Evidência (Agora/Hesperia): a via era feita de camadas de cascalho compactado, renovadas várias vezes na época clássica; as lajes
// grandes são da época romana, e nos cortes do canto noroeste não há marcas de roda, só desgaste de quem andava a pé. Por isso há
// uma faixa central compactada pelos pés e manchas de cascalho renovado, mas nenhum sulco de carroça.
import { clamp, hash2 } from '../util.js';
import { ribbonSecao } from './geometria.js';

export const VIA = {
  meia: 2,                                                                   // meia largura da pista (Planta C)
  offsets: [-2.8, -2.4, -2.0, -1.5, -1.0, -.5, 0, .5, 1.0, 1.5, 2.0, 2.4, 2.8],   // pista (|d| ≤ 2) + ombros de 0,8 u que se fundem ao chão
  passo: 1.5,                                                                // uma seção a cada 1,5 u ao longo do traçado
  ladoTextura: 256, escalaUV: 6,                                             // textura de 256 × 256 que se repete a cada 6 u
  ocre: [.74, .61, .40], claro: [.82, .72, .52], compactado: [.80, .70, .50]   // cascalho ocre; cascalho novo; faixa central pisada
};

const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mistura = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// ruído de valor suave em 2D (hash2 do projeto): manchas de tamanho ~esc unidades, valores em [0, 1)
function ruido(x, z, esc) {
  const u = x / esc, v = z / esc, i = Math.floor(u), j = Math.floor(v), fu = suave(u - i), fv = suave(v - j);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
}

// textura em tons de cinza, repetível (tudo é desenhado com volta nas bordas): grão fino, manchas largas e pedrinhas claras e escuras
export function texturaCascalho() {
  const N = VIA.ladoTextura, g = new Float32Array(N * N);
  let semente = 20261207; const rnd = () => { semente = (semente + 0x6D2B79F5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < g.length; k++) g[k] = .86 + (rnd() - .5) * .08;                               // grão fino
  const disco = (cx, cy, r, v, forca) => {                                                           // disco macio com volta nas bordas
    const R = Math.ceil(r) + 1;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const q = Math.hypot(dx, dy) / r; if (q >= 1) continue;
      const x = ((Math.floor(cx) + dx) % N + N) % N, y = ((Math.floor(cy) + dy) % N + N) % N, w = forca * (1 - q * q);
      g[y * N + x] += (v - g[y * N + x]) * w;
    }
  };
  for (let k = 0; k < 26; k++) disco(rnd() * N, rnd() * N, 22 + rnd() * 26, .80 + rnd() * .1, .35);   // manchas largas e suaves
  for (let k = 0; k < 330; k++) {                                                                      // pedrinhas
    const clara = rnd() < .3, r = .9 + Math.pow(rnd(), 2.2) * 2.4;
    disco(rnd() * N, rnd() * N, r, clara ? .98 + rnd() * .02 : .60 + rnd() * .16, .85);
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d'), im = cx.createImageData(N, N); let soma = 0;
  for (let k = 0; k < g.length; k++) { const v = clamp(g[k], 0, 1); soma += v; const b = Math.round(v * 255); im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = b; im.data[k * 4 + 3] = 255; }
  cx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  t.media = soma / g.length;   // brilho médio: as cores dos vértices são divididas por ele, para a via ter a cor pensada
  return t;
}

// cor de um vértice. t = 0 no eixo, 1 na borda da pista, > 1 nos ombros. solo(x, z) = cor do terreno naquele ponto.
function corVia(x, z, d, s, solo, media) {
  const t = Math.abs(d) / VIA.meia;
  const novo = suave((ruido(x * .7 + 40, z * .7 - 17, 26) - .35) / .45);                  // trechos de cascalho renovado (mais claros)
  let c = mistura(VIA.ocre, VIA.claro, novo * .8);
  const manchas = (ruido(x, z, 7) - .5) * .12 + (ruido(x * 2.3, z * 2.3, 3) - .5) * .05;  // variação de tom sem repetição visível
  c = [c[0] * (1 + manchas), c[1] * (1 + manchas), c[2] * (1 + manchas)];
  c = mistura(c, VIA.compactado, (1 - suave(t / .6)) * .5);                               // faixa central pisada: mais clara e lisa
  const poeira = suave((t - .55) / .45) * .09; c = [c[0] * (1 - poeira), c[1] * (1 - poeira * 1.1), c[2] * (1 - poeira * 1.3)];   // terra acumulada nas bordas
  c = mistura(c, solo(x, z), suave((t - .8) / .55));                                      // ombros: voltam à cor do chão (w = 1 em |d| ≥ 2,7)
  return [clamp(c[0] / media, 0, 1), clamp(c[1] / media, 0, 1), clamp(c[2] / media, 0, 1)];
}

// altura(x, z, d): função de altura do eixo (a mesma que a via já tinha); os ombros descem até +0,005 sobre o chão
export function construirViaPanatenaica({ pontos, altura, chao, solo, rio }) {
  const tex = texturaCascalho();
  const { geo, secoes, vertices } = ribbonSecao(pontos, {
    offsets: VIA.offsets, passo: VIA.passo, uvEscala: VIA.escalaUV,
    altura: (x, z, d) => { const y = altura(x, z), h = chao(x, z), ombro = clamp((Math.abs(d) / VIA.meia - 1) / .4, 0, 1); return y - (y - h - .005) * ombro; },
    cor: (x, z, d, s) => corVia(x, z, d, s, solo, tex.media)
  });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (rio) {   // a faixa não é desenhada sobre a calha do Erídano: ali quem aparece é a ponte (D-166). Só os trechos do rio perto da ponte.
    const S = rio.slice(1).map((b, i) => [...rio[i], ...b]).filter(s => Math.max(s[0], s[2]) > -160 && Math.min(s[0], s[2]) < -90);
    mat.onBeforeCompile = s => {
      s.uniforms.uRio = { value: S.map(q => new THREE.Vector4(...q)) };
      s.vertexShader = 'varying vec2 vPl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPl = (modelMatrix * vec4(transformed, 1.)).xz;');
      s.fragmentShader = `uniform vec4 uRio[${S.length}]; varying vec2 vPl;\n` + s.fragmentShader.replace('#include <map_fragment>', `for (int i = 0; i < ${S.length}; i++) { vec2 a = uRio[i].xy, d = uRio[i].zw - a, p = vPl - a; if (length(p - d * clamp(dot(p, d) / dot(d, d), 0., 1.)) < 2.12) discard; }\n#include <map_fragment>`);
    };
  }
  const m = new THREE.Mesh(geo, mat);
  m.name = 'via-panatenaica'; m.userData = { secoes, vertices, centro: VIA.offsets.indexOf(0), media: tex.media };
  return m;
}
