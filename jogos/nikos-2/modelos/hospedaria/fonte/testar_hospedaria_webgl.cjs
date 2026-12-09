// Teste técnico da estalagem no Three.js r128 (GLTFLoader), em cena isolada.
// node testar_hospedaria_webgl.cjs <hospedaria.glb> <pasta com three.min.js, GLTFLoader.js e node_modules/playwright-core> <pasta de saída>
const fs = require('node:fs');
const path = require('node:path');
const [glb, libs, saida] = process.argv.slice(2);
const { chromium } = require(path.join(libs, 'node_modules', 'playwright-core'));
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
fs.mkdirSync(saida, { recursive: true });
const erros = [];

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 780 } });
  page.on('pageerror', e => erros.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await page.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'hospedaria.test') return route.abort();
    if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<title>Estalagem · cena isolada</title><style>body{margin:0;background:#cfd8e3}canvas{display:block}</style><canvas></canvas>' });
    if (u.pathname === '/modelo.glb') return route.fulfill({ path: glb, contentType: 'model/gltf-binary' });
    return route.abort();
  });
  await page.goto('http://hospedaria.test/');
  await page.addScriptTag({ path: path.join(libs, 'three.min.js') });
  await page.addScriptTag({ path: path.join(libs, 'GLTFLoader.js') });
  const r = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(innerWidth, innerHeight); renderer.outputEncoding = THREE.sRGBEncoding;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfd8e3);
    const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a7a60, 0.75));
    const sol = new THREE.DirectionalLight(0xffffff, 0.9); sol.position.set(-8, 14, 10); scene.add(sol);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0xbbab8a }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = -0.003; scene.add(chao);
    const t0 = performance.now();
    const gltf = await new THREE.GLTFLoader().loadAsync('/modelo.glb');
    const tempo = performance.now() - t0;
    const modelo = gltf.scene; scene.add(modelo); modelo.updateMatrixWorld(true);
    let tri = 0, malhas = 0, semNormal = 0, materiais = new Set(), texturas = new Set(), texturasOk = 0;
    const grupos = {}, translucidos = [];
    modelo.traverse(o => {
      if (!o.isMesh) return;
      malhas++;
      const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!g.attributes.normal) semNormal++;
      let p = o; while (p && !(p.userData && p.userData.grupo_validacao)) p = p.parent;
      const grupo = p ? p.userData.grupo_validacao : '(sem grupo)';
      grupos[grupo] = (grupos[grupo] || 0) + 1;
      if (grupo === 'cobertura' || grupo === 'pavimento_superior') translucidos.push(o);
      for (const m of [].concat(o.material)) {
        materiais.add(m);
        for (const k of ['map', 'normalMap']) if (m[k]) texturas.add(m[k]);
      }
    });
    for (const t of texturas) if (t.image && (t.image.width || t.image.naturalWidth)) texturasOk++;
    const caixa = new THREE.Box3().setFromObject(modelo), tam = caixa.getSize(new THREE.Vector3());
    const gl = renderer.getContext();
    const fotos = {};
    const foto = (nome, pos, alvo) => {
      camera.position.set(...pos); camera.lookAt(...alvo); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
      renderer.render(scene, camera); fotos[nome] = renderer.domElement.toDataURL('image/png');
    };
    // eixos: x = X do Blender, y = Z, z = -Y. Fachada comercial voltada para +z.
    foto('webgl-fachada', [-17, 13, 25], [0, 2.0, 1.0]);
    // transparência da cobertura e do pavimento superior como no jogo (opacidade 0,25)
    const clones = new Map();
    for (const o of translucidos) o.material = [].concat(o.material).map(m => {
      if (!clones.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = 0.25; c.depthWrite = false; clones.set(m, c); }
      return clones.get(m);
    }).reduce((a, m, i, arr) => arr.length === 1 ? m : arr, null);
    foto('webgl-cobertura-translucida', [10, 22, 22], [0, 1.0, 0]);
    for (const o of translucidos) o.visible = false;
    foto('webgl-terreo-sem-cobertura', [8, 24, 20], [0, 0.4, -0.5]);
    camera.fov = 60;
    foto('webgl-camera-patio', [0.5, 1.7, 6.0], [-4.0, 2.4, -3.5]);
    for (const o of translucidos) o.visible = true;
    camera.fov = 45; window.__P = { renderer, scene, camera };
    return { revisao: THREE.REVISION, tempo_carga_ms: Math.round(tempo), triangulos: tri, malhas, semNormal,
      materiais: materiais.size, texturas: texturas.size, texturasOk, grupos,
      extensao: [tam.x, tam.y, tam.z].map(v => +v.toFixed(3)), y_min: +caixa.min.y.toFixed(3),
      erro_webgl: gl.getError(), fotos };
  });
  for (const [nome, url] of Object.entries(r.fotos)) fs.writeFileSync(path.join(saida, nome + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  delete r.fotos;
  await page.setViewportSize({ width: 480, height: 800 });
  const estreito = await page.evaluate(() => {
    const { renderer, scene, camera } = window.__P;
    renderer.setSize(480, 800); camera.aspect = 480 / 800; camera.updateProjectionMatrix();
    camera.position.set(-10, 14, 30); camera.lookAt(0, 2.0, 0); renderer.render(scene, camera);
    return { w: renderer.domElement.width, h: renderer.domElement.height, url: renderer.domElement.toDataURL('image/png'),
      erro_webgl: renderer.getContext().getError() };
  });
  fs.writeFileSync(path.join(saida, 'webgl-estreito.png'), Buffer.from(estreito.url.split(',')[1], 'base64'));
  r.estreito = { largura: estreito.w, altura: estreito.h, erro_webgl: estreito.erro_webgl };
  await browser.close();
  const esperados = ['corpo', 'pavimento_superior', 'cobertura', 'equipamentos', 'moveis', 'utensilios', 'vegetacao'];
  r.grupos_completos = esperados.every(g => r.grupos[g] > 0) && !r.grupos['(sem grupo)'];
  r.erros_console = erros;
  r.aprovado = r.revisao === '128' && r.semNormal === 0 && r.erro_webgl === 0 && r.grupos_completos &&
    r.texturasOk === r.texturas && Math.abs(r.y_min) < 0.01 && erros.length === 0;
  fs.writeFileSync(path.join(saida, 'teste-webgl.json'), JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r));
  process.exit(r.aprovado ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
