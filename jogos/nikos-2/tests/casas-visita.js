// Teste dos quarteirões com casas (D-151). Página recém-aberta com #teste:
//   (await (await import('/jogos/nikos-2/tests/casas-visita.js?' + Date.now())).rodar()).resumo
// Os cômodos das casas de visita são percorridos em residencial-interiores.js; aqui: cartões, entrada a pé, portas fechadas e ruas livres.
export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); };
  const { colisao: C, CARTOES, visitas: V, visitasEstado: VE, bairro } = window.__nikos2, { D } = await import('../js/mundo/planta.js'), { MOV } = await import('../js/config.js'), { pointInPoly } = await import('../js/util.js');
  for (let i = 0; i < 100 && !VE.pronto && !VE.falhou; i++) await new Promise(r => setTimeout(r, 200));
  const { EDIFICIOS_CERAMICO: CE } = await import('../js/mundo/ceramico-edificios.js'); for (let i = 0; i < 100 && !(CE.get('banhos-bairro') || {}).noInterior; i++) await new Promise(r => setTimeout(r, 200));
  ok('Casas de visita carregadas; nenhum quarteirão sem casa', VE.pronto && !bairro.semCasa.length, bairro.semCasa);
  const raio = MOV.RAIO; MOV.RAIO = .32;
  // área alcançada a pé, a partir do cartão, dentro do lote
  const area = v => {
    const co = Math.cos(v.rot), si = Math.sin(v.rot), s = .2, vis = new Set(['0,0']), q = [[0, 0]]; let n = 0;
    while (q.length) {
      const [i, j] = q.pop(), x = v.porta[0] + i * s, z = v.porta[1] + j * s, a = (x - v.x) * co - (z - v.z) * si, b = (x - v.x) * si + (z - v.z) * co;
      if (Math.abs(a) > v.w / 2 + 1 || b > v.d / 2 + 3 || b < -v.d / 2 - 1 || !C.canStand(x, z)) continue;
      if (Math.abs(a) < v.w / 2 && Math.abs(b) < v.d / 2) n++;
      for (const [k, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (i + k) + ',' + (j + l); if (!vis.has(c)) { vis.add(c); q.push([i + k, j + l]); } }
    }
    return +(n * s * s).toFixed(1);
  };
  const fora = V.filter(v => v.e).flatMap(v => V.filter(u => u !== v && u.e === v.e && u.s < v.s + v.w && v.s < u.s + u.w));
  ok('Lotes de visita não se sobrepõem', !fora.length, fora.map(v => v.id));
  for (const v of V.filter(v => !v.fechada)) {
    const c = CARTOES.find(q => q.id === v.id), m = v.e ? area(v) : 0;
    ok(v.id + ': cartão na rua e entrada a pé (> 5 m² livres entre os móveis)', c && c.txt && C.canStand(c.x, c.z) && m > 5, m);
  }
  for (const v of V.filter(v => v.fechada)) { let n = 0; const co = Math.cos(v.rot), si = Math.sin(v.rot); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = v.w * i / 9, b = v.d * j / 9; if (C.canStand(v.x + a * co + b * si, v.z - a * si + b * co)) n++; } ok(v.id + ': fechada, ninguém entra', n === 0, n); }
  // casas comuns: nenhuma sai do quarteirão (as portas dão para a rua e a rua fica livre)
  MOV.RAIO = raio;
  let presos = [];
  for (const r of D.roads) for (let i = 1; i < r.points.length; i++) { const [a, b] = [r.points[i - 1], r.points[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 1) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L, h = C.solidHit(x, z, .4); if (h && /block|visita|residencial|farm/.test(h.tag)) presos.push([r.id, Math.round(x), Math.round(z), h.tag]); } }
  ok('Todas as ruas da Planta C continuam livres', !presos.length, presos.slice(0, 5));
  const furos = D.urban_blocks.filter(b => !V.some(v => v.bloco === b.id)).filter(b => { const x = b.polygon.reduce((s, p) => s + p[0], 0) / b.polygon.length, z = b.polygon.reduce((s, p) => s + p[1], 0) / b.polygon.length; return pointInPoly(x, z, b.polygon) && !C.solidHit(x, z, .3); }).map(b => b.id);
  ok('Quarteirões sem visita continuam fechados (fora os visitáveis de antes)', furos.every(b => /019|022|024|056|065|067/.test(b)), furos);
  R.resumo = R.passos.filter(p => p.ok).length + ' de ' + R.passos.length; return R;
}
