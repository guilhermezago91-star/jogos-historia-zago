// Teste dos nove lugares da D-152, dos moradores e das coisas nas portas. Página recém-aberta com #teste:
//   (await (await import('/jogos/nikos-2/tests/santuarios.js?' + Date.now())).rodar()).resumo
export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); };
  const { colisao: C, CARTOES, scene } = window.__nikos2, { D } = await import('../js/mundo/planta.js'), { SANTUARIOS, TRIPODES } = await import('../js/mundo/santuarios.js'), { MORADORES } = await import('../js/mundo/gente-casas.js'), { SOLEIRAS } = await import('../js/mundo/casas-bairro.js'), { MOV } = await import('../js/config.js');
  const ids = ['s_teseion', 's_dioscuros', 's_aglauro', 's_clepsidra', 's_pandemos', 's_tripodes', 's_ninfa', 's_calirroe', 's_agrotera'];
  await SANTUARIOS.pronto; ok('Santuários montados', SANTUARIOS.ok && SANTUARIOS.tripodes === TRIPODES.length && SANTUARIOS.fogos.length >= 7, SANTUARIOS.fogos.length);
  // área alcançada a pé desde a rua, na cidade e fora da muralha
  const s = .5, k = (i, j) => i * 4001 + j, vis = new Set(), fila = [[0, 88]];   // começa em (0, 44), na Via Panatenaica
  vis.add(k(0, 88));
  while (fila.length) { const [i, j] = fila.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, q = k(m, n); if (vis.has(q) || m < -520 || m > 580 || n < -480 || n > 480) continue; if (C.canStand(m * s, n * s)) { vis.add(q); fila.push([m, n]); } } }
  const chega = (x, z, r = .8) => { for (let i = Math.ceil((x - r) / s); i * s <= x + r; i++) for (let j = Math.ceil((z - r) / s); j * s <= z + r; j++) if (vis.has(k(i, j))) return true; return false; };
  for (const id of ids) { const c = CARTOES.find(q => q.id === id); ok(id + ': cartão com texto, em chão livre, aonde se chega andando', c && c.t && c.txt && C.canStand(c.x, c.z) && chega(c.x, c.z), c && [c.x, c.z]); }
  const perto = CARTOES.filter(c => ids.includes(c.id)).flatMap(c => CARTOES.filter(o => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 3).map(o => c.id + '/' + o.id)); ok('Nenhum cartão novo colado em outro', !perto.length, perto);
  // ruas da Planta C
  const presos = []; for (const r of D.roads) for (let i = 1; i < r.points.length; i++) { const [a, b] = [r.points[i - 1], r.points[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; for (let d = 0; d < L; d += .5) for (const o of [-1.1, 0, 1.1]) { const x = a[0] + (b[0] - a[0]) * d / L + n[0] * o, z = a[1] + (b[1] - a[1]) * d / L + n[1] * o, h = C.solidHit(x, z, .3); if (h && /santuario|teseion|anakeion|aglauro|clepsidra|pandemos|tripode|ninfa|calirroe|agrotera|soleira|morador/.test(h.tag)) presos.push([r.id, h.tag, +x.toFixed(1), +z.toFixed(1)]); } }
  ok('Nada novo dentro das ruas da Planta C', !presos.length, presos.slice(0, 5));
  const presas = SOLEIRAS.filter(([x, z]) => !chega(x, z, 1.9)); ok('Coisas nas portas: ' + SOLEIRAS.length + ', com passagem na rua', SOLEIRAS.length > 25 && !presas.length, presas.slice(0, 4));
  const parede = MORADORES.filter(f => !f.seated).filter(f => { const a = MOV.RAIO; MOV.RAIO = .05; let n = 0; for (let t = 0; t < 6.3; t += .4) if (C.canStand(f.x + Math.cos(t) * .42, f.z + Math.sin(t) * .42)) n++; MOV.RAIO = a; return n < 5; }).map(f => f.casa); ok('Moradores: ' + MORADORES.length + ', nenhum dentro de parede', MORADORES.length === 14 && !parede.length, parede);
  const nomes = new Set(); scene.traverse(o => nomes.add(o.name)); ok('Rio, trípodes, vasos, pinturas e cabras na cena', ['Ilisso: água', 'trípodes de bronze', 'vasos de santuário', 'pintura de santuário', 'cabra de Ártemis', 'Dióscuro'].every(n => nomes.has(n)), [...nomes].filter(n => /Ilisso|cabra|Diósc/.test(n)));
  R.resumo = R.passos.filter(p => p.ok).length + ' de ' + R.passos.length; return R;
}
