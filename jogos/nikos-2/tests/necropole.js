// Teste da necrópole e do Demósion Sema (D-171). Página recém-aberta com ?inicio=necropole#teste:
//   (await (await import('/jogos/nikos-2/tests/necropole.js?' + Date.now())).rodar()).resumo
export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); };
  const N = window.__nikos2, { colisao: C, scene, necropole: Q, P } = N, { D } = await import('../js/mundo/planta.js');
  ok('Modelo carregado e no lugar', Q.pronto && !Q.falhou && Q.pecas.length > 30, Q.pecas.length);
  // área alcançada a pé a partir da estrada (grade de meio passo)
  const s = .5, k = (i, j) => i + ',' + j, vis = new Set(), fila = [[-444, -266]]; vis.add(k(-444, -266));
  while (fila.length) { const [i, j] = fila.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, q = k(m, n); if (vis.has(q) || m < -560 || m > -400 || n < -410 || n > -240 || !C.canStand(m * s, n * s)) continue; vis.add(q); fila.push([m, n]); } }
  const chega = (x, z, r) => { for (let i = Math.ceil((x - r) / s); i * s <= x + r; i++) for (let j = Math.ceil((z - r) / s); j * s <= z + r; j++) if (vis.has(k(i, j)) && Math.hypot(i * s - x, j * s - z) <= r) return true; return false; };
  const longe = Q.pecas.filter(([, x, z]) => !chega(x, z, 2.4)); ok('Chega-se a pé a todos os túmulos e lápides', !longe.length, longe);
  ok('Corredor entre as lápides públicas livre', [-3, 0, 3].every(dx => vis.has(k((-258 + dx) / s, -175 / s))));
  // vias livres no eixo
  const presos = []; for (const r of D.roads.filter(r => ['sagrada', 'necropole', 'academia', 'acesso_demosion', 'acesso_olival'].includes(r.id))) for (let i = 1; i < r.points.length; i++) { const [a, b] = [r.points[i - 1], r.points[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= L; d += .5) { const x = a[0] + (b[0] - a[0]) * d / L, z = a[1] + (b[1] - a[1]) * d / L; const c = C.solidHit(x, z, .35); if (c && /^necropole/.test(c.tag)) presos.push([r.id, x, z]); } }
  ok('Nada da necrópole barra as estradas', !presos.length, presos.slice(0, 5));
  const dentro = Q.pecas.filter(([n]) => !/Borda/.test(n)).filter(([, x, z]) => C.canStand(x, z)); ok('Os túmulos barram Nikos', !dentro.length, dentro);
  let grade = 0; const nomes = new Set(); scene.traverse(o => { nomes.add(o.name); if (o.isMesh && /^necrópole: /.test(o.name)) grade++; }); ok('Peças juntas em poucas malhas', grade > 0 && grade <= 7, grade);
  // gente: família de dia, passantes andando, ninguém à noite
  P.x = -229.6; P.z = -139.5; N.porHora(0, N.camera); N.simular(30);
  const a = Q.passantes.map(f => [f.x, f.z]); N.simular(900); const andou = Q.passantes.map((f, i) => Math.hypot(f.x - a[i][0], f.z - a[i][1]));
  ok('Família presente e passantes andando', Q.familia.length === 4 && Q.familia.every(f => f.g.visible) && andou.every(d => d > 3), andou);
  ok('Família em chão livre de túmulos', Q.familia.every(f => { const c = C.solidHit(f.x, f.z, .1); return !c || c.tag === 'necropole:gente'; }));
  R.resumo = R.passos.filter(p => p.ok).length + ' de ' + R.passos.length; return R;
}
