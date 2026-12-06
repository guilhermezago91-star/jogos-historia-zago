// Teste das cinco peças do 0 A.D. que entraram na D-072: santuários (shrine1, shrine2), armazéns (storehouse), sítio (farm) e curral (corral).
// Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/pecas-0ad.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: peças montadas (quantidades, partes, medidas do GLB), arquivos lidos só de ../nikos/modelos/0ad, colisão ativa mesmo sem o modelo
// (oculto, ou com o GLB falhando), nada sobre via, rio, fosso, quarteirão, zona consolidada, cartão, conversa, pessoa ou alvo de missão,
// nada flutuante ou enterrado, nada sobreposto a outra construção, fachada voltada para a via, escala, modelo/bloco/nada por distância e console sem erro.
const N = () => window.__nikos2, sleep = ms => new Promise(r => setTimeout(r, ms));

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const errosConsole = [], ce = console.error; console.error = (...a) => { errosConsole.push(a.map(String).join(' ')); ce.apply(console, a); };
  const { P, colisao: C, CARTOES, CONVERSAS, MIS, etapa } = N();
  const { PECAS_0AD, NATIVO } = await import('../js/mundo/pecas-0ad.js'), PL = await import('../js/mundo/planta.js'), U = await import('../js/util.js');
  const { FIGURAS } = await import('../js/personagens/figura.js'), { criarKit, carregarGLB } = await import('../js/motor/assets.js'), { D, LOC, Hg, riverDist, emFosso } = PL;
  document.getElementById('inicio').hidden = true; P.locked = false;
  const S = PECAS_0AD.sitios, por = k => S.filter(s => s.k === k);
  const sal = { x: P.x, z: P.z, face: P.face };
  const instVisivel = (arr, i) => Math.hypot(arr[i * 16], arr[i * 16 + 1], arr[i * 16 + 2]) > 1e-6;   // ZERO = escala 0 (a matriz ainda tem 1 no canto)
  const em = (x, z) => { P.x = x; P.z = z; P.y = C.groundY(x, z); N().simular(2); };

  // ---------- montagem ----------
  ok('Peças montadas sem falha de carga', PECAS_0AD.pronto && !PECAS_0AD.falhou);
  ok('Quantidades: 2 santuários pequenos, 2 redondos, 3 armazéns, 1 sítio e 1 curral (máximos pedidos)',
    por('shrine1').length === 2 && por('shrine2').length === 2 && por('storehouse').length === 3 && por('farm').length === 1 && por('corral').length === 1 && S.length === 9, S.map(s => s.k));
  const partes = { shrine1: 6, shrine2: 1, storehouse: 5, farm: 4, corral: 6 }, tris = { shrine1: 3754, shrine2: 3277, storehouse: 3625, farm: 2783, corral: 1661 };
  ok('Cada peça virou um kit instanciado, com as partes e os triângulos do GLB (6/1/5/4/6 partes; 3754/3277/3625/2783/1661 triângulos)',
    Object.keys(partes).every(k => { const kk = PECAS_0AD.kits[k]; return kk && kk.kit.parts.length === partes[k] && kk.ims.length === partes[k] && kk.kit.parts.reduce((t, p) => t + (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3, 0) === tris[k]; }),
    Object.keys(partes).map(k => PECAS_0AD.kits[k] && PECAS_0AD.kits[k].kit.parts.length));
  // medidas gravadas no módulo (usadas pela colisão antes de o GLB chegar) = medidas reais do GLB
  { const gls = { '0ad/bairros.glb': await carregarGLB('0ad/bairros.glb'), '0ad/campo.glb': await carregarGLB('0ad/campo.glb') }, difs = [];
    for (const k in NATIVO) { const kit = criarKit(gls[NATIVO[k].arq], k, true); NATIVO[k].size.forEach((v, i) => { if (Math.abs(kit.size.getComponent(i) - v) / v > .005) difs.push([k, i, v, kit.size.getComponent(i)]); }); }
    ok('Medidas gravadas no módulo conferem com o GLB (0,5%)', difs.length === 0, difs); }
  // arquivos: só de ../nikos/modelos/0ad/, nenhum com erro
  { const res = performance.getEntriesByType('resource').filter(e => /(bairros|campo)\.glb/.test(e.name));
    ok('GLBs lidos só de jogos/nikos/modelos/0ad (bairros.glb e campo.glb), sem cópia em nikos-2 e sem erro HTTP', res.length >= 2 && res.every(e => /\/jogos\/nikos\/modelos\/0ad\//.test(e.name) && (!e.responseStatus || e.responseStatus < 400)), res.map(e => e.name.slice(-40))); }
  // escala coerente (Nikos = 1,83 u; casas do Cerâmico 6,6 × 3,8 × 5,5; oficinas do 0 A.D. 9 u)
  ok('Escala: santuários 5 u (altura 3 a 4,5), armazéns 8 u (até 7 de altura), sítio 12 u, curral 9 u; nada alto como a muralha (6,5)',
    S.every(s => { const m = Math.max(s.w, s.d); return Math.abs(m - NATIVO[s.k].tam) < .05; }) && por('shrine1').concat(por('shrine2')).every(s => s.h > 3 && s.h < 4.5) &&
    por('storehouse').every(s => s.h < 7) && por('farm').every(s => s.h < 6) && por('corral').every(s => s.h < 5), S.map(s => [s.k, +s.w.toFixed(2), +s.h.toFixed(2), +s.d.toFixed(2)]));

  // ---------- colisão ----------
  const aCada = (s, f) => { // grade na pegada visível da peça (retângulo girado, ou círculo no santuário redondo); f(px, pz)
    const c = Math.cos(s.ry), sn = Math.sin(s.ry), out = [];
    for (let a = -s.w / 2; a <= s.w / 2 + 1e-6; a += .5) for (let b = -s.d / 2; b <= s.d / 2 + 1e-6; b += .5) {
      if (NATIVO[s.k].redondo && Math.hypot(a, b) > s.w / 2) continue;
      const px = s.x + a * c + b * sn, pz = s.z - a * sn + b * c; out.push(f(px, pz, a, b)); }
    return out; };
  const proprio = (s, c) => c && c.tag === NATIVO[s.k].tag && Math.hypot(c.cx - s.x, c.cz - s.z) < .01;
  ok('Colisão registrada em cada peça (tag certa, no centro), e Nikos não pisa no centro', S.every(s => proprio(s, C.solidHit(s.x, s.z, .05)) && !C.canStand(s.x, s.z)));
  ok('Colisão cobre o miolo da peça (pelo menos 55% dos pontos da pegada) e nenhuma colisão alheia a invade', S.every(s => {
    const r = aCada(s, (px, pz) => C.solidHit(px, pz, .05)); const meus = r.filter(c => proprio(s, c)).length, alheios = r.filter(c => c && !proprio(s, c)).length;
    return meus / r.length > .55 && alheios === 0; }), S.map(s => { const r = aCada(s, (px, pz) => C.solidHit(px, pz, .05)); return [s.k, r.filter(c => proprio(s, c)).length, r.length, r.filter(c => c && !proprio(s, c)).map(c => c.tag)]; }).filter(a => a[3].length));
  // com o modelo oculto (grupo, partes e blocos escondidos) a colisão continua
  { const g = PECAS_0AD.gp, vis = g.visible; g.visible = false; Object.values(PECAS_0AD.kits).forEach(k => k.ims.forEach(im => { im.visible = false; })); PECAS_0AD.blocos.visible = false;
    ok('Colisão ativa com o modelo oculto', S.every(s => !C.canStand(s.x, s.z) && proprio(s, C.solidHit(s.x, s.z, .05))));
    g.visible = vis; N().simular(1); em(P.x, P.z); }
  // com o GLB falhando: uma cópia nova do módulo, com um carregador que sempre falha, numa cena à parte
  { const n0 = C.OCLUSORES.length, cena = new THREE.Scene(), M = await import('../js/mundo/pecas-0ad.js?semmodelo=' + Date.now()), w = console.warn, avisos = []; console.warn = (...a) => { avisos.push(a.join(' ')); };
    M.construirPecas0ad(cena, () => Promise.reject(new Error('falha simulada'))); await sleep(60); console.warn = w;
    const T = M.PECAS_0AD, perto = T.sitios.find(s => s.k === 'storehouse'); const antes = [P.x, P.z]; em(perto.x + 6, perto.z + 12); M.atualizarPecas0ad();
    const i = T.sitios.indexOf(perto), visivel = instVisivel(T.blocos.instanceMatrix.array, i);
    ok('Sem o GLB: falha registrada, as 9 colisões continuam e o bloco simples fica no lugar da peça', T.falhou && !T.pronto && T.sitios.length === 9 && T.sitios.every(s => proprio(s, C.solidHit(s.x, s.z, .05))) && T.blocos.visible && visivel && Object.keys(T.kits).length === 0 && avisos.some(a => /não carregadas/.test(a)), [T.falhou, T.pronto, T.blocos.visible, visivel, avisos]);
    C.OCLUSORES.length = n0; em(...antes); }

  // ---------- chão: via, rio, fosso, quarteirão, zona, reservas ----------
  const dVia = (x, z) => { let m = 1e9; for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) m = Math.min(m, U.segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]).d - r.width / 2); return m; };
  const viaPerto = (x, z) => { let b = { d: 1e9 }; for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) { const s = U.segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]); if (s.d < b.d) b = { d: s.d, x: r.points[i][0] + (r.points[i + 1][0] - r.points[i][0]) * s.t, z: r.points[i][1] + (r.points[i + 1][1] - r.points[i][1]) * s.t }; } return b; };
  ok('Nada sobre via (toda a pegada a pelo menos 1 u da borda de qualquer via, incluindo as de pedestres)', S.every(s => Math.min(...aCada(s, (px, pz) => dVia(px, pz))) >= 1), S.map(s => [s.k, +Math.min(...aCada(s, (px, pz) => dVia(px, pz))).toFixed(1)]));
  ok('Nada sobre rio nem fosso', S.every(s => aCada(s, (px, pz) => riverDist(px, pz) > 3 && !emFosso(px, pz)).every(Boolean)));
  ok('Nada dentro de quarteirão da Planta C (107 envelopes), nem encostado nele (a menos de 0,8 u)', S.every(s => aCada(s, (px, pz) => D.urban_blocks.every(b => !U.pointInPoly(px, pz, b.polygon) && U.polyDist(px, pz, b.polygon) > .8)).every(Boolean)));
  const zonas = D.zones.filter(z => !['urban', 'rural'].includes(z.id));
  ok('Nada dentro das regiões consolidadas (Ágora, Cerâmico, Pnyx, Acrópole e teatro, Areópago): toda a pegada fora delas e a 1,5 u ou mais do contorno',
    S.every(s => zonas.every(z => aCada(s, (px, pz) => !U.pointInPoly(px, pz, z.polygon) && U.polyDist(px, pz, z.polygon) >= 1.5).every(Boolean))),
    S.map(s => [s.k, s.x, s.z, +Math.min(...zonas.flatMap(z => aCada(s, (px, pz) => U.polyDist(px, pz, z.polygon)))).toFixed(1)]));
  { const lotes = D.kerameikos_lots, ancoras = [...new Set(D.activity_reservations.map(r => r.anchor))].filter(a => LOC[a]);
    ok('Longe das reservas: lotes do Cerâmico (10 u), âncoras das atividades da Planta C (15 u) e dos lugares da missão (casa, oficinas, Academia)',
      S.every(s => lotes.every(l => Math.hypot(l.x - s.x, l.z - s.z) >= 10) && ancoras.every(a => Math.hypot(LOC[a].x - s.x, LOC[a].z - s.z) >= 15)), ancoras); }
  ok('Nada sobre parcela rural (olival, vinhedo, trigal, fazenda, necrópole, bosques)', S.every(s => aCada(s, (px, pz) => D.rural_plots.every(r => Math.abs(px - r.x) > r.w / 2 || Math.abs(pz - r.z) > r.h / 2)).every(Boolean)));
  // santuários e armazéns dentro da muralha; sítio e curral fora, longe dela; muralha e portões intactos (ninguém a menos de 10 / 20 u)
  const dentroMuro = s => U.pointInPoly(s.x, s.z, D.wall);
  ok('Santuários e armazéns dentro da muralha; sítio e curral fora dela, a 15 u ou mais', S.every(s => ['farm', 'corral'].includes(s.k) ? !dentroMuro(s) && U.polyDist(s.x, s.z, D.wall) >= 15 : dentroMuro(s)), S.map(s => [s.k, dentroMuro(s), +U.polyDist(s.x, s.z, D.wall).toFixed(1)]));
  ok('Folga de 1 u de qualquer colisor alheio (muralha, torres e quarteirões incluídos), a 20 u dos portões; nenhuma peça usa tag de muralha ou torre',
    S.every(s => aCada(s, (px, pz) => { const c = C.solidHit(px, pz, 1); return !c || proprio(s, c); }).every(Boolean) && D.gates.every(g => Math.hypot(g.x - s.x, g.z - s.z) >= 20)) && !Object.values(NATIVO).some(n => /wall|tower/.test(n.tag)),
    S.map(s => [s.k, +Math.min(...aCada(s, (px, pz) => { let r = 1; while (r < 6 && !C.solidHit(px, pz, r)) r += .5; return r; })).toFixed(1)]));

  // ---------- gente e missão ----------
  const alvos = []; { const a = MIS.s; for (let i = 0; i < 40; i++) { try { MIS.s = i; const e = etapa(); if (!e) break; const t = e.alvo && e.alvo(); if (t) alvos.push([t[0], t[1], 'alvo' + i]); } catch (e) { break; } } MIS.s = a; }
  const pontos = [...CARTOES.map(c => [c.x, c.z, 'cartão ' + c.id]), ...CONVERSAS.filter(c => c.x != null).map(c => [c.x, c.z, 'conversa']), ...alvos,
    ...FIGURAS.map(f => { const v = new THREE.Vector3(); f.g.getWorldPosition(v); return [v.x, v.z, 'pessoa']; })];
  const dentroInfl = (s, x, z, infl) => { const c = Math.cos(s.ry), sn = Math.sin(s.ry), a = (x - s.x) * c - (z - s.z) * sn, b = (x - s.x) * sn + (z - s.z) * c; return Math.abs(a) < s.w / 2 + infl && Math.abs(b) < s.d / 2 + infl; };
  { const dentro = S.flatMap(s => pontos.filter(p => dentroInfl(s, p[0], p[1], 4)).map(p => [s.k, s.x, s.z, p[2]]));
    ok('Nenhum cartão, conversa, pessoa ou alvo de missão a menos de 4 u da pegada (' + pontos.length + ' pontos conferidos)', dentro.length === 0, dentro); }
  ok('Há espaço livre para chegar a cada peça: o ponto a 1,6 u da frente é chão livre', S.every(s => { const f = Math.max(s.w, s.d) / 2 + 1.6; return C.canStand(s.x + Math.sin(s.ry) * f, s.z + Math.cos(s.ry) * f); }));

  // ---------- relevo: nada flutuante nem enterrado ----------
  { const problemas = [];
    S.forEach(s => {
      const kit = PECAS_0AD.kits[s.k].kit; let minY = 1e9; kit.parts.forEach(p => { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); const b = p.geo.boundingBox.clone().applyMatrix4(p.m); minY = Math.min(minY, b.min.y); });
      const saia = Math.max(0, -minY) * s.sc, hs = aCada(s, (px, pz) => Hg(px, pz)), lo = Math.min(...hs), hi = Math.max(...hs);
      if (hi > s.y + .05) problemas.push([s.k, 'enterrada', +hi.toFixed(2), +s.y.toFixed(2)]);          // o chão sobe acima da base: enterra
      if (s.y - lo > saia + .05) problemas.push([s.k, 'flutuando', +lo.toFixed(2), +s.y.toFixed(2), +saia.toFixed(2)]);   // o chão desce além da saia de fundação: abre vão
      if (Math.abs(s.y - Hg(s.x, s.z)) > .5) problemas.push([s.k, 'longe do chão do centro']);
    });
    ok('Assentadas no relevo (groundY): base no chão mais alto da pegada, sem vão sob a saia de fundação e sem enterrar', problemas.length === 0, problemas); }
  { // sem sobreposição entre as peças (retângulos girados, com folga de 1 u)
    const cruza = (a, b) => aCada(a, (px, pz) => dentroInfl(b, px, pz, 1)).some(Boolean) || aCada(b, (px, pz) => dentroInfl(a, px, pz, 1)).some(Boolean), pares = [];
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (cruza(S[i], S[j])) pares.push([i, j]);
    ok('Nenhuma peça sobreposta a outra (folga de 1 u)', pares.length === 0, pares); }
  { // fachada para a via mais próxima (a frente é +z no modelo, depois do giro: (sen ry, cos ry))
    const ruins = S.map(s => { const v = viaPerto(s.x, s.z), a = Math.atan2(v.x - s.x, v.z - s.z); return [s.k, Math.abs(U.angDiff(a - s.ry)) * 180 / Math.PI]; }).filter(a => a[1] > 40 && a[0] !== 'shrine2');
    ok('Fachada voltada para a via mais próxima (até 40°; o santuário redondo não tem fachada)', ruins.length === 0, ruins); }

  // ---------- modelo, bloco ou nada por distância ----------
  { const estados = s => s.estado, longeDe = (s, d) => [s.x + Math.sin(s.ry) * d, s.z + Math.cos(s.ry) * d];
    const arm = por('storehouse')[1], sit = por('farm')[0], san = por('shrine1')[1], cur = por('corral')[0];
    em(...longeDe(arm, 40)); const perto = [estados(arm), PECAS_0AD.kits.storehouse.ims.every(i => i.visible)];
    em(...longeDe(arm, 130)); const meio = [estados(arm), PECAS_0AD.blocos.visible, PECAS_0AD.kits.storehouse.ims.some(i => i.visible)], mS = [estados(san)];
    em(...longeDe(arm, 400)); const longe = [estados(arm), estados(sit)];
    ok('Perto de Nikos: o modelo (armazém, todas as partes visíveis); a 130 u: bloco simples; a 400 u: nada',
      perto[0] === 'modelo' && perto[1] && meio[0] === 'bloco' && meio[1] && !meio[2] && longe[0] === 'nada', [perto, meio, longe]);
    em(...longeDe(san, 40)); const sp = estados(san); em(...longeDe(san, 130)); const sl = estados(san), blocoSantuario = !instVisivel(PECAS_0AD.blocos.instanceMatrix.array, S.indexOf(san));
    ok('Santuário: modelo perto, nada longe (nunca bloco)', sp === 'modelo' && sl === 'nada' && blocoSantuario, [sp, sl]);
    em(...longeDe(sit, 20)); const e1 = [estados(sit), estados(cur)]; em(...longeDe(sit, 120)); const e2 = [estados(sit), estados(cur)];
    ok('Sítio e curral: modelo a 20 u, bloco a 120 u', e1[0] === 'modelo' && e1[1] === 'modelo' && e2[0] === 'bloco' && e2[1] === 'bloco', [e1, e2]);
    // cada peça aparece no total certo de instâncias quando Nikos está do lado delas
    em(sit.x, sit.z - 30); const k = PECAS_0AD.kits; ok('Uma instância por peça perto (sítio: 1 de cada parte)', k.farm.ims.every(i => i.count === 1) && k.corral.ims.every(i => i.count === 1));
    em(sal.x, sal.z); }

  // ---------- erros ----------
  ok('Sem erro de JavaScript nem console.error durante o teste', errosJS.length === 0 && errosConsole.length === 0, [errosJS, errosConsole]);
  P.x = sal.x; P.z = sal.z; P.face = sal.face; console.error = ce;
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  R.falhas = R.passos.filter(p => !p.ok); R.resumo = (R.passos.length - R.falhas.length) + ' de ' + R.passos.length + ' passaram';
  return R;
}
