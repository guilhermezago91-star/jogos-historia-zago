// Teste da Via Panatenaica (D-078): terra batida e cascalho por material procedural, só visual.
// Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/via-panatenaica.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: malha própria e única; seção de 13 vértices; traçado e largura da Planta C intactos; eixo sobre o traçado; alturas (rente ao
// chão na praça, +0,14 fora, ombros +0,005); ombros com a cor do chão; contraste e variação de tom na praça; diferença para as ruas
// comuns; textura 256 × 256 repetível sem arquivo novo; custo (1 chamada de desenho a mais, poucos triângulos); Nikos pisa na altura certa;
// as outras ruas continuam na malha comum; console sem erro. Não mede FPS (ver docs/TESTES.md).
const N = () => window.__nikos2;

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return !!cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const errosConsole = [], ce = console.error; console.error = (...a) => { errosConsole.push(a.map(String).join(' ')); ce.apply(console, a); };
  const { D, Hg } = await import('../js/mundo/planta.js');
  const { VIA } = await import('../js/mundo/via-panatenaica.js');
  const scene = N().scene, C = N().colisao, via = scene.getObjectByName('via-panatenaica');
  const todas = []; scene.traverse(o => { if (o.name === 'via-panatenaica') todas.push(o); });

  // ---------- malha, material e seção ----------
  ok('A malha da via existe e é única', via && todas.length === 1, todas.length);
  if (!via) { R.resumo = 'malha ausente'; return R; }
  const g = via.geometry, pos = g.attributes.position, col = g.attributes.color, uv = g.attributes.uv, U = via.userData, m = U.vertices, c0 = U.centro, n = U.secoes;
  ok('Seção de 13 vértices com o eixo no índice 6; posição, cor e UV em todos os vértices', m === 13 && c0 === 6 && pos.count === n * m && col.count === pos.count && uv.count === pos.count, { m, c0, n, vertices: pos.count });
  const mat = via.material;
  ok('Material: textura (map), cor por vértice, polygonOffset e dupla face', !!mat.map && mat.vertexColors === true && mat.polygonOffset === true && mat.side === THREE.DoubleSide);
  ok('Nenhum NaN em posição, cor ou UV', [pos, col, uv].every(a => a.array.every(Number.isFinite)));

  // ---------- Planta C intacta e eixo sobre o traçado ----------
  const via0 = D.roads.find(r => r.id === 'panatenaica'), pts = via0.points;
  const soma = pts.reduce((s, p) => s + p[0] + p[1], 0);
  ok('Planta C intacta: 35 pontos, largura 4, soma das coordenadas 583,5', pts.length === 35 && via0.width === 4 && Math.abs(soma - 583.5) < 1e-6, { n: pts.length, w: via0.width, soma });
  const dSeg = (x, z) => { let mn = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); mn = Math.min(mn, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return mn; };
  let maxEixo = 0; for (let i = 0; i < n; i++) maxEixo = Math.max(maxEixo, dSeg(pos.getX(i * m + c0), pos.getZ(i * m + c0)));
  ok('Eixo (vértices centrais) sobre o traçado da Planta C, no máximo 0,01 u de desvio', maxEixo < .01, maxEixo);
  const ini = [pos.getX(c0), pos.getZ(c0)], fim = [pos.getX((n - 1) * m + c0), pos.getZ((n - 1) * m + c0)];
  ok('Começa e termina nos extremos da Planta C', Math.hypot(ini[0] - pts[0][0], ini[1] - pts[0][1]) < .01 && Math.hypot(fim[0] - pts.at(-1)[0], fim[1] - pts.at(-1)[1]) < .01, { ini, fim });

  // ---------- alturas ----------
  let prac = { eixoMin: 9, eixoMax: -9, ombroMin: 9, ombroMax: -9, n: 0 }, fora = { eixo: [], ombro: [] };
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i * m + c0), z = pos.getZ(i * m + c0);
    const dy = k => pos.getY(i * m + k) - Hg(pos.getX(i * m + k), pos.getZ(i * m + k));
    if (z >= -49 && z <= 7) { prac.n++; prac.eixoMin = Math.min(prac.eixoMin, dy(c0)); prac.eixoMax = Math.max(prac.eixoMax, dy(c0)); for (const k of [0, m - 1]) { prac.ombroMin = Math.min(prac.ombroMin, dy(k)); prac.ombroMax = Math.max(prac.ombroMax, dy(k)); } }
    else if (z < -61 || z > 19) { fora.eixo.push(dy(c0)); fora.ombro.push(dy(0), dy(m - 1)); }
  }
  ok('Na praça plana o eixo fica a +0,005 do chão e os ombros externos também (nível em que Nikos pisa)', prac.n > 20 && prac.eixoMin > .004 && prac.eixoMax < .02 && prac.ombroMin > .004 && prac.ombroMax < .02, prac);
  const mmx = a => [Math.min(...a), Math.max(...a)];
  ok('Fora da praça o eixo fica a +0,14 do chão (como antes) e os ombros externos descem a +0,005', fora.eixo.length > 50 && mmx(fora.eixo)[0] > .13 && mmx(fora.eixo)[1] < .15 && mmx(fora.ombro)[0] > .004 && mmx(fora.ombro)[1] < .02, { eixo: mmx(fora.eixo), ombro: mmx(fora.ombro) });

  // ---------- cor ----------
  const media = U.media, cor = (i, k) => [0, 1, 2].map(c => col.array[(i * m + k) * 3 + c] * media);
  // cor do terreno como aparece na tela: interpolação das cores da malha do terreno (os primeiros 301 × 251 vértices, a cada 2 u; os da calha do rio, D-166, vêm depois)
  let terreno = null; scene.traverse(o => { if (o.isMesh && o.name === 'terreno') terreno = o; });
  const tc = terreno && terreno.geometry.attributes.color;
  // interpolação nos triângulos da malha (diagonal de b a c2), como o desenho do terreno
  const solo = (x, z) => { const u = (x + 300) / 2, v = (z + 250) / 2, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, g = (a, b, q) => tc.array[(b * 301 + a) * 3 + q];
    return [0, 1, 2].map(q => fu + fv <= 1 ? g(i, j, q) + (g(i + 1, j, q) - g(i, j, q)) * fu + (g(i, j + 1, q) - g(i, j, q)) * fv : g(i + 1, j + 1, q) + (g(i + 1, j, q) - g(i + 1, j + 1, q)) * (1 - fv) + (g(i, j + 1, q) - g(i + 1, j + 1, q)) * (1 - fu)); };
  ok('A malha do terreno foi encontrada (ao menos 301 × 251 vértices com cor)', !!tc && tc.count >= 301 * 251);
  let maxOmbro = 0;
  for (let i = 0; i < n; i++) for (const k of [0, m - 1]) {
    const x = pos.getX(i * m + k), z = pos.getZ(i * m + k), s = solo(x, z), c = cor(i, k);
    maxOmbro = Math.max(maxOmbro, ...[0, 1, 2].map(q => Math.abs(c[q] - Math.min(s[q], media))));   // o vértice guarda solo / media, cortado em 1: depois de multiplicar por media, o limite é media
  }
  ok('Ombros externos têm a cor do terreno que aparece na tela (diferença máxima menor que 0,02): a borda não vira degrau de cor', tc && maxOmbro < .02, maxOmbro);
  const praca = []; for (let i = 0; i < n; i++) { const z = pos.getZ(i * m + c0); if (z >= -49 && z <= 7) praca.push(i); }
  const media3 = a => [0, 1, 2].map(q => a.reduce((s, c) => s + c[q], 0) / a.length);
  const eixoPraca = praca.map(i => cor(i, c0)), solos = praca.map(i => solo(pos.getX(i * m + c0), pos.getZ(i * m + c0)));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), cm = media3(eixoPraca), sm = media3(solos);
  ok('Contraste na praça: a cor média do eixo difere da cor do chão em pelo menos 0,10 (antes era cerca de 0,05)', dist(cm, sm) >= .10, { eixo: cm.map(v => +v.toFixed(3)), chao: sm.map(v => +v.toFixed(3)), dist: +dist(cm, sm).toFixed(3) });
  const brilho = eixoPraca.map(c => (c[0] + c[1] + c[2]) / 3), mb = brilho.reduce((s, v) => s + v, 0) / brilho.length, dp = Math.sqrt(brilho.reduce((s, v) => s + (v - mb) ** 2, 0) / brilho.length);
  ok('Variação natural de tom ao longo do eixo (desvio de brilho entre 0,008 e 0,08)', dp > .008 && dp < .08, +dp.toFixed(4));
  const estiloMain = [.9019, .8392, .6588];
  ok('Diferente das ruas comuns do tipo principal (cor sólida e6d6a8): distância de pelo menos 0,10', dist(cm, estiloMain) >= .10, +dist(cm, estiloMain).toFixed(3));
  let nVar = 0; for (let i = 1; i < n; i++) if (dist(cor(i, c0), cor(i - 1, c0)) > .08) nVar++;
  ok('Sem saltos bruscos de cor entre seções vizinhas (nenhum acima de 0,08)', nVar === 0, nVar);

  // ---------- textura ----------
  const tex = mat.map, img = tex.image;
  ok('Textura de 256 × 256, repetível, gerada em código (nenhum arquivo de imagem)', img.width === 256 && img.height === 256 && tex.wrapS === THREE.RepeatWrapping && tex.wrapT === THREE.RepeatWrapping && img instanceof HTMLCanvasElement, { w: img.width, wrap: tex.wrapS });
  ok('Brilho médio da textura entre 0,80 e 0,92 (as cores dos vértices compensam)', media > .80 && media < .92, +media.toFixed(3));
  const px = img.getContext('2d').getImageData(0, 0, 256, 256).data, at = (x, y) => px[(y * 256 + x) * 4];
  let dBorda = 0, dViz = 0; for (let y = 0; y < 256; y++) { dBorda += Math.abs(at(0, y) - at(255, y)); dViz += Math.abs(at(100, y) - at(101, y)); }
  let dBordaY = 0, dVizY = 0; for (let x = 0; x < 256; x++) { dBordaY += Math.abs(at(x, 0) - at(x, 255)); dVizY += Math.abs(at(x, 100) - at(x, 101)); }
  ok('Repetível: a diferença entre bordas opostas não passa de 1,5 vez a de colunas e linhas vizinhas', dBorda <= 1.5 * dViz + 256 && dBordaY <= 1.5 * dVizY + 256, { dBorda, dViz, dBordaY, dVizY });

  // ---------- custo ----------
  const { renderer } = N(); N().desenhar(); const comVia = renderer.info.render.calls, triComVia = renderer.info.render.triangles;
  via.visible = false; N().desenhar(); const semVia = renderer.info.render.calls, triSemVia = renderer.info.render.triangles; via.visible = true;
  ok('Custo: exatamente 1 chamada de desenho a mais que sem a via', comVia - semVia === 1, { comVia, semVia });
  ok('Custo: no máximo 20 mil triângulos de via e 12 mil vértices (a via inteira, visível ou não)', g.index.count / 3 <= 20000 && pos.count <= 12000, { triangulos: g.index.count / 3, vertices: pos.count, emQuadro: triComVia - triSemVia });

  // ---------- as outras ruas e o jogador ----------
  const malhas = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.polygonOffset && o.material.vertexColors && o !== via && o.geometry.attributes.color && !o.geometry.attributes.uv) malhas.push(o); });
  ok('As outras 23 ruas continuam numa malha comum (sem textura), à parte da via', malhas.length >= 1, malhas.length);
  const P = N().P, sal = { x: P.x, z: P.z, y: P.y }; let maxPy = 0, nPy = 0;
  for (const i of praca.filter((_, k) => k % 8 === 0)) { const x = pos.getX(i * m + c0), z = pos.getZ(i * m + c0); P.x = x; P.z = z; P.y = C.groundY(x, z); maxPy = Math.max(maxPy, Math.abs(pos.getY(i * m + c0) - P.y)); nPy++; }
  ok('Nikos pisa na altura da via na praça (diferença de no máximo 0,03 em pontos do eixo)', nPy > 3 && maxPy < .03, { nPy, maxPy: +maxPy.toFixed(4) });
  P.x = sal.x; P.z = sal.z; P.y = sal.y;
  ok('VIA exporta largura da pista igual à Planta C (meia largura 2)', VIA.meia * 2 === via0.width);

  // ---------- erros ----------
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); console.error = ce;
  const errosFiltrados = errosConsole.filter(e => !/ERR_FAILED|Failed to load resource/.test(e));
  ok('Console e página sem erro durante o teste', errosJS.length === 0 && errosFiltrados.length === 0, { errosJS, errosConsole: errosFiltrados });

  const total = R.passos.length, passou = R.passos.filter(p => p.ok).length;
  R.resumo = `${passou} de ${total} passaram`; R.falhas = R.passos.filter(p => !p.ok);
  return R;
}
