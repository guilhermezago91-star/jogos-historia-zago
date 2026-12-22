// Exploração dos interiores das 14 casas dos pilotos residenciais (Interiores 06/12/2026). Roda numa página com #teste:
//   const t = await import('/jogos/nikos-2/tests/residencial-interiores.js?' + Date.now()); (await t.rodar()).resumo
// 1. Mapa de alcance: a partir da rua em frente a cada casa, uma busca em grade de 0,2 u anda como Nikos (mesmo raio, mesmas
//    colisões, sobe no máximo 0,45 u por passo, colisores e pisos por altura). Mede quanto de cada piso (cômodos, degraus,
//    laje do sobrado) fica alcançável. 2. Caminhada real com o teclado (simular): da rua até o fundo de cada cômodo e, nos
//    sobrados, até o andar de cima, e volta para a rua. Também confere telhado/pavimento superior escondidos e câmera.
const N = () => window.__nikos2;
let PASSO = .2; const SOBE = .45;

function local2mundo(c, lx, lz) { return [c.x + lx * Math.cos(c.rot) + lz * Math.sin(c.rot), c.z - lx * Math.sin(c.rot) + lz * Math.cos(c.rot)]; }

// busca em grade (x, z, altura) a partir de (x0, z0); devolve mapa de estados e caminhos
export function alcance(c, x0, z0) {
  const C = N().colisao, lim = Math.max(c.w, c.d) / 2 + 3;
  const chave = (i, k, y) => i + ',' + k + ',' + Math.round(y * 4);
  const y0 = C.groundY(x0, z0), ini = { i: Math.round(x0 / PASSO), k: Math.round(z0 / PASSO), y: y0 };
  const vistos = new Map([[chave(ini.i, ini.k, y0), null]]), fila = [ini], estados = [ini];
  while (fila.length) {
    const a = fila.shift();
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = a.i + di, k = a.k + dk, x = i * PASSO, z = k * PASSO;
      if (Math.abs(x - c.x) > lim || Math.abs(z - c.z) > lim) continue;
      if (!C.podeFicar(x, z, a.y)) continue;
      const y = C.groundY(x, z, a.y); if (y - a.y > SOBE) continue;
      const ch = chave(i, k, y); if (vistos.has(ch)) continue;
      const b = { i, k, y, de: a }; vistos.set(ch, a); fila.push(b); estados.push(b);
    }
  }
  return estados;
}

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const { P, residencial: E, colisao: C, CAM } = N();
  document.getElementById('inicio').hidden = true; P.locked = false;
  for (let i = 0; i < 150 && !E.pronto && !E.falhou; i++) await new Promise(r => setTimeout(r, 200));
  for (let i = 0; i < 150 && !N().visitasEstado.pronto && !N().visitasEstado.falhou; i++) await new Promise(r => setTimeout(r, 200));
  ok('Casas carregadas', E.pronto && !E.falhou);
  const col = await (await fetch('data/residencial/colisoes-v2.json')).json();
  R.casas = {};
  for (const c of E.casas) {
    if (!col.casas[c.id]) continue;   // casas fechadas (H07): sem interior
    PASSO = c.piloto === 'v_sobrado' ? .1 : .2;   // lote fora da grade de 0,2: a amostra grossa perde um canto do andar de cima
    const niv = col.niveis[c.id], nome = c.piloto + ' · ' + c.id;
    // rua: 1,4 u à frente do lote (frente = +z local); se cair em obstáculo, procura ao lado
    let x0, z0;
    P.x = c.x; P.z = c.z; P.y = C.groundY(c.x, c.z); N().simular(1);   // perto da casa (raio de colisão justo ao corpo)
    for (const dx of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4]) { [x0, z0] = local2mundo(c, dx, c.d / 2 + 1.4); if (C.canStand(x0, z0)) break; }
    const est = alcance(c, x0, z0);
    const idx = new Map(); for (const s of est) { const k = s.i + ',' + s.k; (idx.get(k) || idx.set(k, []).get(k)).push(s); }
    // estado alcançado na mesma célula da grade ou numa vizinha (a amostra pode cair a poucos cm de uma parede)
    const achar = (x, z, y) => {
      const i0 = Math.round(x / PASSO), k0 = Math.round(z / PASSO);
      for (const [di, dk] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const L = idx.get((i0 + di) + ',' + (k0 + dk)), s = L && L.find(s => Math.abs(s.y - y) < .2); if (s) return s; }
      return null;
    };
    // cada piso: amostras internas (afastadas 0,45 u das bordas; degraus pelo centro)
    const res = [];
    for (const p of niv.pisos) {
      const larg = p[1] - p[0], fund = p[3] - p[2], degrau = p[5] !== null && (larg < 1.1 || fund < 1.1) && p[4] < Math.max(...niv.altos.map(a => a.piso), 0) - .05;
      if (larg < .5 && fund < .5 && !degrau) continue;
      const pts = [];
      if (degrau) pts.push([(p[0] + p[1]) / 2, (p[2] + p[3]) / 2]);
      else for (let u = p[0] + .45; u <= p[1] - .44; u += .5) for (let v = p[2] + .45; v <= p[3] - .44; v += .5) pts.push([u, v]);
      if (!pts.length) continue;
      let alc = 0, livres = 0, exemplo = null; const falta = [];
      for (const [u, v] of pts) {
        const [x, z] = local2mundo(c, u, v), y = c.cota + p[4];
        if (!C.podeFicar(x, z, y)) continue;   // ponto ocupado (parede, móvel): não conta
        if (C.groundY(x, z, y) > y + .1) continue;   // embaixo da escada (o chão ali é o degrau): não conta
        livres++; const s = achar(x, z, y); if (s) { alc++; exemplo = exemplo || s; } else if (falta.length < 4) falta.push([+u.toFixed(2), +v.toFixed(2)]);
      }
      res.push({ tipo: p[5] === null ? 'térreo' : (degrau ? 'degrau' : 'alto'), y: p[4], livres, alc, frac: livres ? +(alc / livres).toFixed(2) : null, alvo: exemplo, falta });
    }
    const terreo = res.filter(r => r.tipo === 'térreo' && r.livres >= 2), alto = res.filter(r => r.tipo === 'alto' && r.livres >= 2), degs = res.filter(r => r.tipo === 'degrau');
    const fr = L => L.length ? Math.min(...L.map(r => r.frac)) : null;
    R.casas[nome] = { terreo: terreo.map(r => r.frac), alto: alto.map(r => r.frac), degraus: degs.map(r => r.alc + '/' + r.livres) };
    const faltas = [...terreo, ...alto].filter(r => r.frac < .8).map(r => [r.tipo, r.falta]); if (faltas.length) R.casas[nome].faltam = faltas;   // pontos locais não alcançados
    ok(nome + ': todos os cômodos do térreo alcançáveis a pé (≥ 80% de cada piso)', fr(terreo) >= .8, R.casas[nome]);
    if (niv.altos.length) ok(nome + ': escada e andar de cima alcançáveis', degs.every(r => r.alc === r.livres) && fr(alto) >= .8, R.casas[nome]);

    // caminhada real até o cômodo mais fundo (ou ao sobrado) e volta à rua
    const alvoR = [...(alto.length ? alto : terreo)].sort((a, b) => b.y - a.y || a.frac - b.frac)[0];
    if (alvoR && alvoR.alvo) {
      const rota = []; for (let s = alvoR.alvo; s; s = s.de) rota.unshift([s.i * PASSO, s.k * PASSO, s.y]);
      const trilha = [];   // onde Nikos parou em cada ponto da rota (só aparece no relatório se a caminhada falhar)
      const ir = pts => {
        P.locked = false; CAM.snap = true; trilha.length = 0;
        for (const [x, z, y] of pts.filter((_, j) => j % 2 === 0 || j === pts.length - 1)) {
          for (let q = 0; q < 40 && Math.hypot(x - P.x, z - P.z) > .15; q++) { P.face = Math.atan2(x - P.x, z - P.z); N().teclas.w = true; N().simular(2); }
          trilha.push([+x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +P.x.toFixed(2), +P.z.toFixed(2), +P.y.toFixed(2)]);
        }
        N().teclas.w = false; N().simular(20);
      };
      P.x = x0; P.z = z0; P.y = C.groundY(x0, z0); ir(rota);
      const chegou = Math.hypot(P.x - rota.at(-1)[0], P.z - rota.at(-1)[1]) < .5 && Math.abs(P.y - rota.at(-1)[2]) < .25;
      const telhado = c.telhado ? !c.telhado.visible : true, supOk = c.sup ? c.sup.visible === (P.y >= c.corte) : true;
      const cam = { pitch: +CAM.cp.toFixed(2), op: +CAM.op.toFixed(2), dist: +CAM.dcur.toFixed(2) };
      ok(nome + ': caminhada com o teclado até ' + (alto.length ? 'o andar de cima' : 'o fundo da casa') + ' (telhado escondido, câmera abaixo de 55°)', chegou && telhado && supOk && P.interior && CAM.cp + CAM.op < .97, { P: [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)], alvo: rota.at(-1).map(v => +v.toFixed(2)), telhado, supOk, cam, ...(chegou ? {} : { trilha: trilha.filter((t, j) => j === 0 || Math.hypot(t[0] - t[3], t[1] - t[4]) > .3).slice(0, 6) }) });
      ir(rota.slice().reverse());
      ok(nome + ': volta à rua sem ficar preso', Math.hypot(P.x - x0, P.z - z0) < .6 && !c.dentro, [+P.x.toFixed(2), +P.z.toFixed(2)]);
    }
  }
  const falhas = R.passos.filter(p => !p.ok);
  R.resumo = `${R.passos.length - falhas.length} de ${R.passos.length} passaram` + (falhas.length ? ' · falhas: ' + falhas.map(f => f.nome).join(' | ') : '');
  return R;
}
