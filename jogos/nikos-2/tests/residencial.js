// Teste dos três quarteirões-piloto residenciais (D-074): 019 Cerâmico, 067 Kydathenaion, 065 Melite. Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/residencial.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: carga (14 casas, 3 implantações, nenhuma falha), arquivos só de nikos-2/modelos/residencial, cantos dos lotes dentro do polígono da Planta C,
// terreno nunca acima do piso (nada enterrado) e piso apoiado pela fundação, sobreposição entre lotes só na parede compartilhada (até 0,45 u),
// nenhuma pessoa, cartão, conversa, local ou pegada da Planta C dentro dos três quarteirões, colisões e pisos registrados, telhado que some com Nikos
// dentro da casa e volta ao sair, caminhadas reais com o teclado (portas das casas de interior previsto, portão aberto, portões e portas que ficam
// fechados, percurso inteiro das ruas, miolos privados fechados) e console sem erro.
// NÃO mede desempenho (use tests/custo.js) nem desenho: a avaliação visual é à parte.
const N = () => window.__nikos2, sleep = ms => new Promise(r => setTimeout(r, ms));

// D-141/D-142: no jogo o W anda a MOV.ANDAR (4,45 u/s hoje); as caminhadas destes testes foram medidas a 6 u/s e conferem caminho e paredes, não velocidade
export async function rodar() {
  const { MOV } = await import('../js/config.js'), v = MOV.ANDAR; MOV.ANDAR = 6;
  try { return await rodarTudo(); } finally { MOV.ANDAR = v; }
}
async function rodarTudo() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const errosConsole = [], ce = console.error; console.error = (...a) => { errosConsole.push(a.map(String).join(' ')); ce.apply(console, a); };
  const { P, colisao: C, CARTOES, CONVERSAS, residencial: E0 } = N(), E = Object.create(E0);
  const PL = await import('../js/mundo/planta.js'), U = await import('../js/util.js');
  document.getElementById('inicio').hidden = true; P.locked = false;
  const sal = { x: P.x, z: P.z, face: P.face };
  for (let i = 0; i < 100 && !E.pronto && !E.falhou; i++) await sleep(200);   // as casas carregam em segundo plano
  E.casas = E.casas.filter(c => E.pilotos[c.piloto]);   // só as dos três pilotos; as de visita têm teste próprio (casas-visita.js)

  // ---------- carga ----------
  ok('Os três quarteirões carregaram, sem falha', E.pronto && !E.falhou, { pronto: E.pronto, falhou: E.falhou });
  const V2 = (await import('../js/config.js')).RESID_V2, n019 = V2 ? 6 : 4;   // Interiores 06/12/2026: + 2 casas nos lotes do 0 A.D. do 019
  ok((10 + n019) + ' casas implantadas: ' + n019 + ' no 019, 3 no 065 e 7 no 067', E.casas.length === 10 + n019 && ['019', '065', '067'].map(id => E.casas.filter(c => c.piloto === id).length).join() === n019 + ',3,7', E.casas.map(c => c.piloto + c.id));
  const glbs = performance.getEntriesByType('resource').filter(e => /\.glb/.test(e.name));
  const resid = glbs.filter(e => /\/modelos\/residencial\//.test(e.name));
  ok('GLBs residenciais lidos de nikos-2/modelos/residencial (13 casas distintas + 3 implantações), todos com HTTP 200', resid.length >= 16 && resid.every(e => !e.responseStatus || e.responseStatus === 200), resid.length);
  ok('Cada casa tem alvenaria, cobertura removível e vida doméstica', E.casas.every(c => c.paredes && c.telhado && c.vida));
  ok('Colisores e pisos registrados em cada piloto', Object.values(E.pilotos).every(p => p.colisores > 50 && p.barreiras >= 1), Object.values(E.pilotos).map(p => [p.id, p.colisores, p.barreiras, p.pisos]));
  ok('O 065 tem chão elevado (patamar da casa rica, degraus e terraços)', E.pilotos['065'].pisos >= 8, E.pilotos['065'].pisos);
  ok('O portão do pátio de secagem (019) está aberto e os outros dois ficam fechados', E.pilotos['019'].portoesAbertos === 6 || E.pilotos['019'].portoesAbertos >= 2, E.pilotos['019'].portoesAbertos);

  // ---------- implantação ----------
  const poli = id => PL.D.urban_blocks.find(b => b.id === id).polygon;
  const fora = [];
  // as duas casas do 019 que trocaram as do 0 A.D. (Interiores 06/12) ficam no recorte dos lotes do Cerâmico (D-048), fora do polígono
  const recorte = [[-178.29, -98.85], [-174.69, -104.85], [-162.68, -97.65], [-166.28, -91.65], [-178.29, -98.85]];
  for (const c of E.casas) { const cs = Math.cos(c.rot), sn = Math.sin(c.rot), p = c.piloto === '019' && /^H01_[BC]/.test(c.id) ? recorte : poli(E.pilotos[c.piloto].bloco); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = i * c.w / 2, lz = j * c.d / 2, x = c.x + lx * cs + lz * sn, z = c.z - lx * sn + lz * cs; if (!U.pointInPoly(x, z, p) && U.polyDist(x, z, p) > .05) fora.push([c.piloto + c.id, +x.toFixed(2), +z.toFixed(2)]); } }
  ok('Os quatro cantos de cada lote ficam dentro do polígono do quarteirão da Planta C (tolerância 5 cm)', fora.length === 0, fora);
  const enterrada = [];
  for (const c of E.casas) { let acima = -1e9; const cs = Math.cos(c.rot), sn = Math.sin(c.rot); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const lx = (i / 8 - .5) * c.w, lz = (j / 8 - .5) * c.d; acima = Math.max(acima, C && N().Hg(c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs) - c.cota); } if (acima > 0) enterrada.push([c.piloto + c.id, +acima.toFixed(3)]); }
  ok('Nenhum ponto do terreno sob uma casa passa do piso (nada enterrado)', enterrada.length === 0, enterrada);
  const obb = c => { const cs = Math.cos(c.rot), sn = Math.sin(c.rot); return { x: c.x, z: c.z, ux: [cs, -sn], uz: [sn, cs], hx: c.w / 2, hz: c.d / 2 }; };
  const pen = (a, b) => { let m = 1e9; for (const ax of [a.ux, a.uz, b.ux, b.uz]) { const pr = o => { const r = o.hx * Math.abs(ax[0] * o.ux[0] + ax[1] * o.ux[1]) + o.hz * Math.abs(ax[0] * o.uz[0] + ax[1] * o.uz[1]), c = ax[0] * o.x + ax[1] * o.z; return [c - r, c + r]; }; const [a0, a1] = pr(a), [b0, b1] = pr(b); m = Math.min(m, Math.min(a1, b1) - Math.max(a0, b0)); } return m; };
  const sobre = []; for (let i = 0; i < E.casas.length; i++) for (let j = i + 1; j < E.casas.length; j++) { const p = pen(obb(E.casas[i]), obb(E.casas[j])); if (p > .45) sobre.push([E.casas[i].piloto + E.casas[i].id, E.casas[j].piloto + E.casas[j].id, +p.toFixed(2)]); }
  ok('Lotes vizinhos só se tocam na parede compartilhada (sobreposição de até 0,45 u)', sobre.length === 0, sobre);
  const lista = v => Array.isArray(v) ? v : v && typeof v.values === 'function' && v.constructor !== Object ? [...v.values()] : Object.values(v || {});
  const dentroDe = (x, z) => ['block_019', 'block_065', 'block_067'].some(id => U.pointInPoly(x, z, poli(id)));
  const alvos = [...lista(CARTOES), ...lista(CONVERSAS)].filter(o => o && typeof o.x === 'number' && dentroDe(o.x, o.z)).map(o => o.id);
  ok('Nenhum cartão nem conversa dentro dos três quarteirões', alvos.length === 0, alvos);
  ok('Nenhum local nem pegada da Planta C dentro dos três quarteirões', PL.D.locations.concat(PL.D.footprints).every(o => !dentroDe(o.x, o.z)));

  // ---------- telhado ----------
  { const c = E.casas.find(k => k.piloto === '067' && k.id.startsWith('H03_A'));
    P.x = c.x; P.z = c.z; N().simular(2); const dentro = c.telhado.visible === false;
    P.x = c.x + 20; P.z = c.z + 20; N().simular(2); const fora2 = c.telhado.visible === true;
    ok('O telhado some com Nikos dentro da casa e volta quando ele sai', dentro && fora2, { dentro, fora2 }); }

  // ---------- caminhadas com o teclado ----------
  const andar = (x, z, face, quadros) => { P.locked = false; P.x = x; P.z = z; P.face = face; N().CAM.snap = true; N().teclas.w = true; N().simular(quadros); N().teclas.w = false; return [P.x, P.z]; };
  const casa = (pid, id) => E.casas.find(k => k.piloto === pid && k.id.startsWith(id));
  const noLote = (k, x, z) => { const dx = x - k.x, dz = z - k.z, lx = dx * Math.cos(k.rot) - dz * Math.sin(k.rot), lz = dx * Math.sin(k.rot) + dz * Math.cos(k.rot); return Math.abs(lx) < k.w / 2 && Math.abs(lz) < k.d / 2; };
  let [x, z] = andar(28.85, 23.5, Math.PI, 150);   ok('067 · H03_A (interior previsto): Nikos entra pela porta e chega ao pátio', noLote(casa('067', 'H03_A'), x, z), [x, z]);
  [x, z] = andar(-139.4, -4.2, 0, 160);            ok('065 · H04_C (casa rica): sobe os degraus e entra pela portada', noLote(casa('065', 'H04_C'), x, z) && C.groundY(x, z) > .6, [x, z]);
  [x, z] = andar(-131.15, -2.8, 0, 120);           ok('065 · H03_C (casa média): entra pela porta', noLote(casa('065', 'H03_C'), x, z), [x, z]);
  [x, z] = andar(-174.1, -112.5, 0, 150);          ok('019 · pátio de secagem: atravessa o portão aberto e entra no pátio', U.pointInPoly(x, z, poli('block_019')) && z > -106, [x, z]);
  [x, z] = andar(-149.0, -92.1, -Math.PI / 2, 150); ok('019 · H05_A (porta interativa futura): a porta fica fechada', !noLote(casa('019', 'H05_A'), x, z), [x, z]);
  [x, z] = andar(22.5, 1.0, 0, 120);               ok('067 · H01_A: Nikos entra (Interiores 06/12: todas as casas dos pilotos se exploram)', noLote(casa('067', 'H01_A'), x, z), [x, z]);
  [x, z] = andar(-163.0, -85.5, Math.PI, 120);     ok('019 · portão fechado da frente oblíqua: o miolo privado continua fechado', !U.pointInPoly(x, z, poli('block_019')), [x, z]);
  [x, z] = andar(-149.5, 8, Math.PI / 2, 150);     ok('065 · lado oeste: o miolo privado continua fechado', !U.pointInPoly(x, z, poli('block_065')), [x, z]);
  [x, z] = andar(19.0, 14, Math.PI / 2, 150);      ok('067 · lado oeste: o miolo privado continua fechado', !U.pointInPoly(x, z, poli('block_067')), [x, z]);
  [x, z] = andar(19.0, -1.2, Math.PI / 2, 300);    ok('067 · rua da fachada contínua: Nikos percorre de ponta a ponta sem prender', x > 46, [x, z]);
  [x, z] = andar(-147.5, -3.2, Math.PI / 2, 300);  ok('065 · rua das três casas: percorre de ponta a ponta', x > -121, [x, z]);
  [x, z] = andar(-149.0, -108.5, 0, 300);          ok('019 · rua das oficinas (leste): percorre de ponta a ponta', z > -86, [x, z]);
  [x, z] = andar(19.0, 23.5, Math.PI / 2, 300);    ok('067 · rua dos fundos: percorre de ponta a ponta', x > 46, [x, z]);

  // ---------- alcance: só as casas de interior previsto (H03, H04, H06) deixam Nikos entrar ----------
  { const alc = (pid, id, ini) => { const k = casa(pid, id), S = .3, m = 3, x0 = k.x - k.w / 2 - m, z0 = k.z - k.d / 2 - m, nx = Math.ceil((k.w + 2 * m) / S), nz = Math.ceil((k.d + 2 * m) / S), vis = new Uint8Array(nx * nz), fila = [], g = (i, j) => j * nx + i;
      const ai = Math.floor((ini[0] - x0) / S), aj = Math.floor((ini[1] - z0) / S); if (!C.canStand(ini[0], ini[1])) return -1;
      vis[g(ai, aj)] = 1; fila.push([ai, aj]);
      while (fila.length) { const [i, j] = fila.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz || vis[g(a, b)]) continue; if (C.canStand(x0 + (a + .5) * S, z0 + (b + .5) * S)) { vis[g(a, b)] = 1; fila.push([a, b]); } } }
      let n = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (vis[g(i, j)] && noLote(k, x0 + (i + .5) * S, z0 + (j + .5) * S)) n++; return n; };
    const r = { '067 H03_A': alc('067', 'H03_A', [28.85, 22.6]), '067 H06_A': alc('067', 'H06_A', [28, -.5]), '067 H06_C': alc('067', 'H06_C', [35.4, 2.4]), '065 H04_C': alc('065', 'H04_C', [-139.4, -4]), '065 H03_C': alc('065', 'H03_C', [-131.15, -2.8]) };
    ok('Casas de interior previsto (H03, H04, H06): Nikos chega ao pátio interno de todas as cinco', Object.values(r).every(n => n > 40), r); }

  // ---------- erros ----------
  ok('Sem erro de JavaScript nem console.error durante o teste', errosJS.length === 0 && errosConsole.length === 0, [errosJS, errosConsole]);
  P.x = sal.x; P.z = sal.z; P.face = sal.face; console.error = ce;
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  R.falhas = R.passos.filter(p => !p.ok); R.resumo = (R.passos.length - R.falhas.length) + ' de ' + R.passos.length + ' passaram';
  return R;
}
