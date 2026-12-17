// Teste do relevo do Areópago (D-129, etapa 1). Página recém-aberta com #teste:
//   (await (await import('/jogos/nikos-2/tests/areopago.js?' + Date.now())).rodar()).resumo
// Verifica: patamar plano, altura das rochas, inclinação e largura da trilha, e a subida e a descida com as teclas do jogo nas duas câmeras.
const N = () => window.__nikos2, $ = id => document.getElementById(id);
export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); };
  const { P, colisao: C, Hg, CAM, teclas, scene, simular } = N(), { slopeAt } = await import('../js/mundo/planta.js'), { MOV } = await import('../js/config.js');
  const rel = await import('../js/mundo/areopago-relevo.js'), { AREOPAGO } = await import('../js/mundo/areopago.js'), T = rel.TRILHA, c = rel.C;
  await AREOPAGO.pronto; $('inicio').hidden = true; P.locked = false;

  let plano = true, livre = true;
  for (let x = -6; x <= 6; x += .25) for (let z = -4; z <= 4; z += .25) { if (Math.abs(Hg(c.x + x, c.z + z) - 8.3) > .001) plano = false; const h = C.solidHit(c.x + x, c.z + z, .01); if (h && !/^areopago-tribunal/.test(h.tag || '')) livre = false; }
  ok('Patamar de 12 × 8 plano em 8,3, ocupado só pelo tribunal', plano && livre);

  let topo = 0, quem = null; const m = new THREE.Matrix4();
  scene.traverse(o => { if (!/^Areópago: rochas/.test(o.name)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const b = o.geometry.boundingBox.clone().applyMatrix4(m); if (b.max.y > topo) { topo = b.max.y; quem = [(b.min.x + b.max.x) / 2 - c.x, (b.min.z + b.max.z) / 2 - c.z]; } } });
  ok('A rocha mais alta chega a 10, do lado contrário à trilha (sudoeste)', Math.abs(topo - 10) < .01 && quem[0] < 0 && quem[1] > 0, [topo, quem]);

  const incl = Math.max(...T.map(q => slopeAt(q[0], q[1])));
  ok('A trilha respeita a inclinação máxima', incl < MOV.INCLINACAO_MAX, incl);
  const largura = Math.min(...T.slice(1, -1).map((q, i) => { const a = T[i], b = T[i + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; let w = 0; for (const s of [-1, 1]) for (let k = .05; k <= 1.5 && C.canStand(q[0] + nx * s * k, q[1] + nz * s * k); k += .05) w += .05; return w; }));
  ok('A trilha tem perto de 2 u livres em todo o percurso', largura >= 1.8, largura);

  const sobe = [[2, 53.9], ...T.map(q => q.slice(0, 2)), [c.x + 5.2, c.z - 2.6], [c.x + 5.2, c.z + .4], [c.x + 3.6, c.z + 2.7], [c.x + .9, c.z + 2.7], [c.x - .8, c.z + 1.4], [c.x - .8, c.z - .6], [c.x + 1.6, c.z - .3], [c.x + 3.6, c.z + .8]], primeira = CAM.first;
  for (const camera of [false, true]) for (const pts of [sobe, sobe.slice().reverse()]) {
    [P.x, P.z] = pts[0]; P.y = C.groundY(P.x, P.z); P.face = Math.atan2(pts[3][0] - P.x, pts[3][1] - P.z); CAM.first = camera; CAM.freeLook = false; CAM.snap = true;
    let k = 1, quadros = 0, travou = 0, dentro = 0;
    while (k < pts.length && quadros < 2500) {
      const dx = pts[k][0] - P.x, dz = pts[k][1] - P.z; if (Math.hypot(dx, dz) < .45) { k++; continue; }
      const a = Math.atan2(Math.sin(Math.atan2(dx, dz) - P.face), Math.cos(Math.atan2(dx, dz) - P.face)), x = P.x, z = P.z;
      teclas.arrowleft = a > .06; teclas.arrowright = a < -.06; teclas.arrowup = Math.abs(a) < .7;
      simular(1); quadros++; if (teclas.arrowup && Math.hypot(P.x - x, P.z - z) < .005) travou++; if (C.solidHit(P.x, P.z, .2)) dentro++;
    }
    N().limparEntrada();
    ok((pts === sobe ? 'Sobe' : 'Desce') + ' a trilha em ' + (camera ? '1ª' : '3ª') + ' pessoa, sem travar nem entrar em rocha', k >= pts.length && !travou && !dentro, { quadros, travou, dentro });
  }
  CAM.first = primeira;
  // etapa 2 (D-130): o tribunal
  const { TRIBUNAL, BANCOS, PEDRAS, ALTAR } = await import('../js/mundo/areopago-tribunal.js'), gente = Object.values(TRIBUNAL.pessoas);
  ok('Três bancos, duas pedras, altar, nove conselheiros, acusador e acusado', BANCOS.length === 3 && PEDRAS.length === 2 && TRIBUNAL.fogo && TRIBUNAL.conselheiros.length === 9 && TRIBUNAL.pessoas.acusador && TRIBUNAL.pessoas.acusado);
  ok('Tudo dentro do patamar', [...BANCOS, ...PEDRAS, ALTAR].every(q => Math.abs(q.x) < 5.8 && Math.abs(q.z) < 3.8) && gente.every(f => Math.abs(f.x - c.x) < 6 && Math.abs(f.z - c.z) < 4));
  ok('Bancos, pedras e altar barram Nikos', [...BANCOS, ...PEDRAS, ALTAR].every(q => C.solidHit(c.x + q.x, c.z + q.z, .05)));
  P.x = c.x + 5; P.z = c.z; simular(2); const perto = gente.every(f => f.g.visible); P.x = 120; P.z = 0; simular(2); const longe = gente.every(f => !f.g.visible);
  ok('As pessoas aparecem de perto e deixam de ser desenhadas de longe', perto && longe, [perto, longe]);
  const bons = R.passos.filter(q => q.ok).length; R.resumo = bons + ' de ' + R.passos.length; return R;
}
