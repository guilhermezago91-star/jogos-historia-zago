// Lado de fora do Partenon (peça de teste, só com ?partenon=novo): colunas dóricas caneladas, friso de tríglifos e métopas
// em relevo, friso das Panateneias, cornija, dois frontões esculpidos, telhado de mármore e acrotérios.
// Aparência pelos cortes do professor (partenon-corte-1 e 2), SEM o telhado de barro deles: o do Partenon era de mármore.
// Esculturas: modelos/acropole/partenon-esculturas.glb (roteiro em docs/modelagem/partenon-esculturas.py); com ?esculturas=novas, as da D-107.
// As colisões das colunas continuam em partenon-aberto.js.
import { LOC } from './planta.js';
import { OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { ESCULTURAS_NOVAS } from '../config.js';

const MARMORE = 0xd9d0ba, FUSTE = 0xddd4bf, SOMBRA = 0xc9bfa6, TELHA = 0xcdc7b6, NERVURA = 0xbcb5a2;
const AZUL = 0x2a4274, VERMELHO = 0x93392c, FUNDO = 0x8f4535;

// posições em relação ao centro (x = leste, z = sul)
const EIXO_X = 19.6, EIXO_Z = 7.2;                    // eixos das colunas de fora
const X_OPIST = -16.4, X_PRONAOS = 17.5;              // colunas dos pórticos
const FACE_X = EIXO_X + .72, FACE_Z = EIXO_Z + .72;   // face do friso
const BEIRA_X = 20.95, BEIRA_Z = 8.6;                 // beiral
const H_ARQ = 8.4, H_FRISO = 8.98, H_CORNIJA = 9.88, H_FRONTAO = 10.25, FLECHA = 2.75;

const cache = {};
let oeste = null;
// translúcidas com Nikos no pórtico oeste (mesma técnica do telhado dos Propileus)
export function desbotarColunasOeste(sim) {
  if (!oeste) return;
  const m = oeste.material, alvo = sim ? .22 : 1;
  if (m.opacity === alvo) return;
  m.opacity += Math.sign(alvo - m.opacity) * Math.min(.08, Math.abs(alvo - m.opacity));
  const t = m.opacity < 1; if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; }
}
// fuste canelado: 20 caneluras
function canelada(rt, rb, h) {
  const key = rt + '|' + rb + '|' + h; if (cache[key]) return cache[key];
  const g = new THREE.CylinderGeometry(rt, rb, h, 40, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); if (Math.hypot(x, z) < .01) continue;
    if (Math.abs(Math.round(Math.atan2(x, z) / (Math.PI / 20))) % 2) { p.setX(i, x * .9); p.setZ(i, z * .9); }
  }
  const n = g.toNonIndexed(); n.computeVertexNormals(); return (cache[key] = n);
}
// coluna dórica: fuste que afina, coxim (equino) e ábaco quadrado
function dorica(B, x, y, z, h, r) {
  const hf = h - r * .95, eq = cache['eq' + r] || (cache['eq' + r] = new THREE.CylinderGeometry(r * 1.17, r * .8, r * .5, 20));
  B.parte(canelada(r * .8, r, hf), FUSTE, x, y + hf / 2, z);
  B.parte(eq, MARMORE, x, y + hf + r * .25, z);
  B.box(x, y + h - r * .45, z, r * 2.4, r * .45, r * 2.4, 0, MARMORE);
}
// anel retangular (quatro vigas) entre y0 e y0 + h, com a face de fora em ±fx e ±fz
function anel(B, cx, cz, y0, h, fx, fz, esp, hex) {
  for (const s of [-1, 1]) {
    B.box(cx, y0, cz + s * (fz - esp / 2), fx * 2, h, esp, 0, hex);
    B.box(cx + s * (fx - esp / 2), y0, cz, esp, h, (fz - esp) * 2, 0, hex);
  }
}

// Esculturas novas (D-106 e D-107): centro do frontão leste e métopa Sul II (partenon-esculturas-teste.glb), o resto das
// figuras (partenon-*-figuras.glb) e cavalos, mulheres e boi (partenon-*-cavalos.glb; arquivos separados por causa da licença).
const lados = [];   // { malha, x, z, perto }: o que só aparece de um lado do templo
// Esconde as esculturas viradas para o outro lado, e o friso (por dentro da colunata) quando a câmera está longe
export function esconderEsculturas(camera) {
  const dx = camera.position.x - LOC.parthenon.x, dz = camera.position.z - LOC.parthenon.z, longe = Math.hypot(dx, dz) > 75;
  for (const l of lados) l.malha.visible = !(l.friso && longe) && (l.x ? dx * l.x > 14 : dz * l.z > 4);
}
// Cada cena pode ter uma malha em cada arquivo, com os nomes cena_A e cena_B.
const CENAS_METOPAS = { leste: ['met_e1', 'met_e2', 'met_e3'], oeste: ['met_w1', 'met_w2', 'met_w3'], sul: ['met_s1', 'sul2', 'met_s2'], norte: ['met_n1', 'met_n2', 'met_n3'] };
const CENTRAR = { met_s1: [.04, .56], met_s2: [.08, .6], met_w1: [.085, .48], met_w2: [.035, .48] };   // cenas largas: [deslocamento, largura], para caberem entre os tríglifos
const PROCISSAO = ['fri_cav1', 'fri_cav2', 'fri_cav1', 'fri_cav2', 'fri_cav1', 'fri_cav2', 'fri_cav1', 'fri_carro', 'fri_carro', 'fri_carro', 'fri_homens', 'fri_homens', 'fri_bois', 'fri_bois'];   // do oeste para o leste
const SOL = 0x080807, SOMBRA_FORA = 0x383530, SOMBRA_DENTRO = 0x4a463f;   // luz própria: o que está na sombra precisa de mais

function esculturasNovas(grupo, cx, cz, T, metopas, painel) {
  return Promise.all(['esculturas-teste', 'frontoes-figuras', 'relevos-figuras', 'frontoes-cavalos', 'relevos-cavalos'].map(n => carregarGLBLocal('modelos/acropole/partenon-' + n + '.glb'))).then(([t, ...resto]) => {
    const mats = new Map();
    const mat = (v, brilho) => {
      const k = v.uuid + brilho; if (mats.has(k)) return mats.get(k);
      let n;
      if (v.map) {
        v.map.encoding = THREE.LinearEncoding; v.map.anisotropy = 4;
        n = new THREE.MeshPhongMaterial({ map: v.map, normalMap: v.normalMap, shininess: 8, specular: 0x111111, emissive: brilho, emissiveMap: v.map });
        n.normalScale.copy(v.normalScale);
      } else n = new THREE.MeshLambertMaterial({ color: v.color.clone().convertLinearToSRGB() });
      mats.set(k, n); return n;
    };
    const malhas = raiz => { const l = []; if (raiz) raiz.traverse(o => { if (o.isMesh) l.push(o); }); return l; };
    const cena = nome => nome === 'sul2' ? malhas(t.scene.getObjectByName('metopa_centauro')) : resto.flatMap(r => [...malhas(r.scene.getObjectByName(nome + '_A')), ...malhas(r.scene.getObjectByName(nome + '_B'))]);
    const tudo = new THREE.Group(); tudo.name = 'Partenon: esculturas novas';

    // frontões: peças únicas
    const frontao = (lista, s) => {
      const g = new THREE.Group(); g.position.set(cx + s * 20.5, T + H_FRONTAO, cz); g.rotation.y = s * Math.PI / 2; lados.push({ malha: g, x: s });
      lista.forEach(o => g.add(new THREE.Mesh(o.geometry, mat(o.material, SOMBRA_FORA)))); tudo.add(g);
    };
    frontao([...malhas(t.scene.getObjectByName('frontao_leste_centro')), ...cena('frontao_leste_lados')], 1);
    frontao(cena('frontao_oeste'), -1);

    // cenas repetidas: uma malha instanciada por cena, por lado e por sentido. As espelhadas usam a malha inteira virada
    const eu = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), E = new THREE.Vector3(), vira = new THREE.Matrix4().makeScale(-1, 1, 1);
    const repetir = (nome, lista, espelho, brilho) => {
      if (!lista.length) return;
      const nx = Math.round(Math.sin(lista[0].ry)), nz = Math.round(Math.cos(lista[0].ry));
      const partes = cena(nome); if (!partes.length) throw new Error('cena ausente: ' + nome);
      const caixa = new THREE.Box3(); lista.forEach(p => caixa.expandByPoint(V.set(espelho ? -(cx + p.x) : cx + p.x, p.y, cz + p.z)));
      const esfera = caixa.getBoundingSphere(new THREE.Sphere()); esfera.radius += 2;
      partes.forEach(o => {
        const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index); Object.entries(o.geometry.attributes).forEach(([k, v]) => g.setAttribute(k, v)); g.boundingSphere = esfera;   // mesma malha, com a esfera do lado inteiro: o lado fora da tela não é desenhado
        const im = new THREE.InstancedMesh(g, mat(o.material, brilho), lista.length);
        lista.forEach((p, i) => {
          q.setFromEuler(eu.set(0, p.ry, 0)); M.compose(V.set(cx + p.x, p.y, cz + p.z), q, E.set(p.sx, p.sy, p.sz));
          if (espelho) { M.multiply(vira); M.premultiply(vira); }
          im.setMatrixAt(i, M);
        });
        if (espelho) im.scale.x = -1;
        tudo.add(im); lados.push({ malha: im, x: nx, z: nz, friso: nome.startsWith('fri_') });
      });
    };
    const monte = {};
    const anotar = (nome, espelho, brilho, p) => { const k = nome + '|' + (espelho ? 1 : 0) + '|' + brilho + '|' + p.ry; (monte[k] || (monte[k] = [])).push(p); };
    metopas.forEach(m => {
      const l = CENAS_METOPAS[m.lado], nome = l[m.i % l.length], longo = m.lado === 'sul' || m.lado === 'norte';
      const e = nome === 'sul2' ? [m.largura * .9, .74, .9] : longo ? [.66, .69, .8] : [.53, .62, .8];
      const [desvio, sx] = CENTRAR[nome] || [0, e[0]], aoLado = desvio * sx;
      anotar(nome, false, m.lado === 'sul' ? SOL : SOMBRA_FORA, { x: m.x + Math.cos(m.ry) * aoLado, y: T + H_FRISO + .02, z: m.z - Math.sin(m.ry) * aoLado, ry: m.ry, sx, sy: e[1], sz: e[2] });
    });
    // friso: a procissão sai do oeste e chega aos deuses, no leste
    const LESTE = [['fri_mocas', true], ['fri_peplo', false], ['fri_deuses', true], ['fri_mocas', false]];
    painel.forEach(p => {
      const [nome, espelho] = p.lado === 'leste' ? LESTE[p.i] : p.lado === 'oeste' ? [p.i % 2 ? 'fri_cav2' : 'fri_cav1', true] : [PROCISSAO[p.i], p.lado === 'norte'];
      anotar(nome, espelho, SOMBRA_DENTRO, { x: p.x, y: T + H_ARQ + .03, z: p.z, ry: p.ry, sx: .74 * p.w / 2.514, sy: .74, sz: .8 });
    });
    Object.entries(monte).forEach(([k, l]) => { const [nome, esp, brilho] = k.split('|'); repetir(nome, l, esp === '1', +brilho); });
    grupo.add(tudo);
  });
}

export function construirExteriorPartenon(scene, F, O, Y, reserva) {
  const cx = LOC.parthenon.x, cz = LOC.parthenon.z, T = Y + 1.4;

  /* ----- degraus ----- */
  const chao = new Batch();
  [[44, 19, 0xbcb096], [43.2, 18.2, 0xc4b9a0], [42.4, 17.4, 0xc9bfa7]].forEach(([w, d, c], i) => chao.box(cx, Y + i * .467, cz, w, .467, d, 0, c));
  scene.add(chao.mesh());

  /* ----- colunas: 8 × 17 por fora e 6 em cada pórtico. As do lado oeste vão numa malha à parte, que desbota ----- */
  const C = new Batch(), W = new Batch();
  for (let i = 0; i < 17; i++) for (const s of [-1, 1]) dorica(i === 0 ? W : C, cx - EIXO_X + i * 2.45, T, cz + s * EIXO_Z, H_ARQ, .64);
  for (let j = 1; j < 7; j++) for (const s of [-1, 1]) dorica(s < 0 ? W : C, cx + s * EIXO_X, T, cz - EIXO_Z + j * EIXO_Z * 2 / 7, H_ARQ, .64);
  for (let j = 0; j < 6; j++) { dorica(W, cx + X_OPIST, T, cz - 5 + j * 2, H_ARQ, .5); dorica(C, cx + X_PRONAOS, T, cz - 5 + j * 2, H_ARQ, .5); }
  const colunas = C.mesh(); scene.add(colunas); OCLUSORES.push(colunas);
  oeste = W.mesh(); oeste.name = 'Partenon: colunas do oeste'; scene.add(oeste);   // não bloqueia a câmera

  /* ----- entablamento ----- */
  const E = new Batch();
  anel(E, cx, cz, T + H_ARQ, .5, EIXO_X + .72, EIXO_Z + .72, 1.45, MARMORE);                 // arquitrave
  anel(E, cx, cz, T + H_ARQ + .5, .08, EIXO_X + .8, EIXO_Z + .8, .5, VERMELHO);              // filete
  anel(E, cx, cz, T + H_FRISO, H_CORNIJA - H_FRISO, FACE_X - .12, FACE_Z - .12, 1.1, FUNDO); // fundo das métopas
  anel(E, cx, cz, T + H_CORNIJA, H_FRONTAO - H_CORNIJA, BEIRA_X, BEIRA_Z, 2.1, MARMORE);     // cornija saliente
  anel(E, cx, cz, T + H_CORNIJA - .07, .07, BEIRA_X - .08, BEIRA_Z - .08, .7, SOMBRA);

  // tríglifos: um sobre cada coluna e um entre duas; métopas nos vãos
  const metopas = [];   // { x, z, ry, largura, lado, i }
  const fila = (lado, n, pos, ry, nx, nz) => {
    const ps = []; for (let i = 0; i <= n; i++) ps.push(pos(i / n));
    ps.forEach(([x, z]) => {
      const w = .5, alt = H_CORNIJA - H_FRISO, ao = nx === 0;   // ao longo de x
      for (const d of [-.17, 0, .17]) E.box(cx + x + (ao ? d : 0), T + H_FRISO, cz + z + (ao ? 0 : d), ao ? .12 : .16, alt - .09, ao ? .16 : .12, 0, AZUL);
      E.box(cx + x, T + H_CORNIJA - .09, cz + z, ao ? w : .18, .09, ao ? .18 : w, 0, AZUL);
      E.box(cx + x + nx * .28, T + H_CORNIJA - .14, cz + z + nz * .28, ao ? w : .34, .07, ao ? .34 : w, 0, AZUL);   // mútulo sob o beiral
    });
    for (let i = 0; i < ps.length - 1; i++) {
      const x = (ps[i][0] + ps[i + 1][0]) / 2, z = (ps[i][1] + ps[i + 1][1]) / 2;
      const largura = Math.hypot(ps[i + 1][0] - ps[i][0], ps[i + 1][1] - ps[i][1]) - .5;
      metopas.push({ x: x - nx * .04, z: z - nz * .04, ry, largura, lado, i });
      E.box(cx + x + nx * .28, T + H_CORNIJA - .14, cz + z + nz * .28, nx === 0 ? largura * .7 : .34, .07, nx === 0 ? .34 : largura * .7, 0, AZUL);
    }
  };
  const meio = FACE_X - .24;
  fila('sul', 32, u => [-meio + u * meio * 2, FACE_Z - .08], 0, 0, 1);
  fila('norte', 32, u => [-meio + u * meio * 2, -(FACE_Z - .08)], Math.PI, 0, -1);
  fila('leste', 14, u => [FACE_X - .08, -(FACE_Z - .32) + u * (FACE_Z - .32) * 2], Math.PI / 2, 1, 0);
  fila('oeste', 14, u => [-(FACE_X - .08), -(FACE_Z - .32) + u * (FACE_Z - .32) * 2], -Math.PI / 2, -1, 0);

  // friso das Panateneias: viga no alto das paredes e dos pórticos, por dentro da colunata
  const xo = X_OPIST - .65, xl = X_PRONAOS + .65, zf = 5.5;
  for (const s of [-1, 1]) E.box(cx + (xo + xl) / 2, T + H_ARQ, cz + s * 5.2, xl - xo, .8, .42, 0, SOMBRA);
  for (const x of [X_OPIST, X_PRONAOS]) E.box(cx + x, T + H_ARQ, cz, 1.2, .8, 10, 0, SOMBRA);
  const painel = [];
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) painel.push({ x: xo + (xl - xo) * (i + .5) / 14, z: s * 5.44, ry: s > 0 ? 0 : Math.PI, w: (xl - xo) / 14, qual: i % 2, lado: s > 0 ? 'sul' : 'norte', i });
  for (const [x, s] of [[X_OPIST - .63, -1], [X_PRONAOS + .63, 1]]) for (let i = 0; i < 4; i++) painel.push({ x, z: -zf + zf * 2 * (i + .5) / 4, ry: s * Math.PI / 2, w: zf / 2, qual: 1, lado: s > 0 ? 'leste' : 'oeste', i });

  const entablamento = E.mesh(); scene.add(entablamento); OCLUSORES.push(entablamento);
  F.quatro(O.MEANDER, cx, cz, BEIRA_X * 2, BEIRA_Z * 2, T + H_CORNIJA + .19, .16, 2.56, .012);

  /* ----- frontões e telhado ----- */
  const R = new Batch();
  const triangulo = (x0, comp, vao, h, hex) => {
    const sh = new THREE.Shape(); sh.moveTo(-vao / 2, 0); sh.lineTo(vao / 2, 0); sh.lineTo(0, h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: comp, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(cx + x0, T + H_FRONTAO, cz);
    R.geom(g, hex); g.dispose();
  };
  triangulo(-20.1, 40.2, BEIRA_Z * 2 - .5, FLECHA - .1, MARMORE);       // miolo
  triangulo(-20.16, .07, BEIRA_Z * 2 - .9, FLECHA - .22, AZUL);         // tímpano azul, recuado
  triangulo(20.09, .07, BEIRA_Z * 2 - .9, FLECHA - .22, AZUL);
  const ang = Math.atan2(FLECHA, BEIRA_Z), agua = Math.hypot(BEIRA_Z, FLECHA);
  const inclinada = (w, h, d, x, z, lado, sobe, hex) => {   // peça deitada sobre a água do telhado; lado = ±1 (sul/norte)
    const g = new THREE.BoxGeometry(w, h, d);
    R.parte(g, hex, cx + x, T + H_FRONTAO + FLECHA / 2 + sobe * Math.cos(ang), cz + z + lado * sobe * Math.sin(ang), { rx: lado * ang });
    g.dispose();
  };
  for (const s of [-1, 1]) {
    inclinada(BEIRA_X * 2, .14, agua + .1, 0, s * BEIRA_Z / 2, s, .07, TELHA);
    for (let i = 0; i <= 42; i++) inclinada(.16, .1, agua + .1, -BEIRA_X + .08 + i * (BEIRA_X * 2 - .16) / 42, s * BEIRA_Z / 2, s, .17, NERVURA);   // telhas de cobertura (imbrices)
    for (const e of [-1, 1]) {   // cornija inclinada do frontão
      inclinada(1.0, .26, agua, e * (BEIRA_X - .5), s * BEIRA_Z / 2, s, -.04, MARMORE);
      inclinada(.06, .08, agua, e * (BEIRA_X + .02), s * BEIRA_Z / 2, s, .02, VERMELHO);
    }
  }
  R.box(cx, T + H_FRONTAO + FLECHA + .06, cz, BEIRA_X * 2, .24, .5, 0, NERVURA);   // cumeeira
  const telhado = R.mesh(); scene.add(telhado); OCLUSORES.push(telhado);

  /* ----- esculturas ----- */
  carregarGLBLocal('modelos/acropole/partenon-esculturas.glb').then(async ({ scene: m }) => {
    const mats = {};
    const lambert = velho => mats[velho.name] || (mats[velho.name] = (() => {
      const c = velho.color.clone().convertLinearToSRGB(), n = new THREE.MeshLambertMaterial({ color: c });
      n.emissive.copy(c).multiplyScalar(.12); n.name = velho.name; return n;
    })());
    const pecas = nome => {   // as malhas de uma peça do arquivo, uma por cor
      const o = m.getObjectByName(nome); if (!o) throw new Error('peça ausente: ' + nome);
      const l = []; o.traverse(c => { if (c.isMesh) l.push({ geo: c.geometry, mat: lambert(c.material) }); }); return l;
    };
    const grupo = new THREE.Group(); grupo.name = 'Partenon: esculturas';
    let novas = false;
    if (ESCULTURAS_NOVAS) novas = await esculturasNovas(grupo, cx, cz, T, metopas, painel)
      .then(() => true).catch(e => { console.warn('Esculturas novas não carregadas; ficam as antigas:', e); return false; });
    if (!novas) for (const [nome, s] of [['frontao_leste', 1], ['frontao_oeste', -1]]) {
      const g = new THREE.Group(); g.position.set(cx + s * 20.5, T + H_FRONTAO, cz); g.rotation.y = s * Math.PI / 2;
      pecas(nome).forEach(p => g.add(new THREE.Mesh(p.geo, p.mat))); grupo.add(g);
    }
    const eu = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4();
    const repetir = (nome, lista, mat) => {   // lista: { x, y, z, ry, sx, sy, sz }; mat: troca a cor da peça
      if (!lista.length) return;
      pecas(nome).forEach(p => {
        const im = new THREE.InstancedMesh(p.geo, mat || p.mat, lista.length);
        lista.forEach((a, i) => { q.setFromEuler(eu.set(0, a.ry, 0)); M.compose(new THREE.Vector3(cx + a.x, a.y, cz + a.z), q, new THREE.Vector3(a.sx, a.sy, a.sz)); im.setMatrixAt(i, M); });
        im.frustumCulled = false; grupo.add(im);
      });
    };
    // métopas: gigantes a leste, amazonas a oeste, centauros ao sul, Troia ao norte
    const temas = { leste: ['metopa_c', 'metopa_c', 'metopa_d'], oeste: ['metopa_b'], sul: ['metopa_a', 'metopa_a', 'metopa_d'], norte: ['metopa_d', 'metopa_b'] };
    const porTema = {};
    if (!novas) metopas.forEach(a => {
      const nome = temas[a.lado][a.i % temas[a.lado].length], w = Math.min(.95, a.largura);
      (porTema[nome] || (porTema[nome] = [])).push({ x: a.x, y: T + H_FRISO + .02, z: a.z, ry: a.ry, sx: w, sy: .86, sz: .62 });
    });
    Object.entries(porTema).forEach(([nome, l]) => repetir(nome, l));
    if (!novas) for (const [nome, qual] of [['friso_a', 0], ['friso_b', 1]])
      repetir(nome, painel.filter(p => p.qual === qual).map(p => ({ x: p.x, y: T + H_ARQ + .03, z: p.z, ry: p.ry, sx: p.w / 3, sy: .78, sz: .5 })));
    // acrotérios no alto e nos cantos; antefixas ao longo dos beirais
    const acro = [], ante = [];
    for (const s of [-1, 1]) {
      acro.push({ x: s * (BEIRA_X - .45), y: T + H_FRONTAO + FLECHA + .14, z: 0, ry: s * Math.PI / 2, sx: 1.6, sy: 1.6, sz: 1.6 });
      for (const k of [-1, 1]) acro.push({ x: s * (BEIRA_X - .5), y: T + H_FRONTAO + .1, z: k * (BEIRA_Z - .2), ry: s * Math.PI / 2, sx: 1, sy: 1, sz: 1 });
      for (let i = 1; i < 42; i++) ante.push({ x: -BEIRA_X + .08 + i * (BEIRA_X * 2 - .16) / 42, y: T + H_FRONTAO + .08, z: s * (BEIRA_Z + .02), ry: s > 0 ? 0 : Math.PI, sx: .34, sy: .38, sz: .34 });
    }
    repetir('acroterio', acro); repetir('antefixa', ante, new THREE.MeshLambertMaterial({ color: MARMORE }));
    scene.add(grupo);
  }).catch(e => { console.warn('Esculturas do Partenon: fica o desenho antigo.', e); reserva(); });
}
