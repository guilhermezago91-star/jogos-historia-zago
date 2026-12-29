// Aldeia ao norte, Clepsidra, campo com curral e porto de comércio (D-174 a D-177): dá para chegar em tudo, ninguém fica preso e as rotas estão livres.
// Uso: (await import('/jogos/nikos-2/tests/campo-e-porto.js')).rodar() com o jogo aberto em #teste.
const N = () => window.__nikos2, k = Math.SQRT1_2, uv = (u, v) => [-252 + k * (u + v), 204 + k * (u - v)], espera = ms => new Promise(r => setTimeout(r, ms));
const AREAS = {
  aldeia: { x: [-158, -40], z: [-243, -182], ini: [-60, -206.5], alvos: { poco: [-84.5, -205.6], altar: [-142, -226.2], torre: [-113.5, -231], leste: [-71, -220], oeste: [-113, -208], sul: [-96, -203], sudeste: [-57, -198] } },
  campo: { x: [88, 225], z: [-243, -150], ini: [134, -216], alvos: { trigo: [140, -232], cevada: [107, -232], curral: [163, -168], ceifado: [126, -236] } },
  clepsidra: { x: [4, 26], z: [44, 60], ini: [14.4, 47], alvos: { patio: [14.4, 52.5], cartao: [14.7, 49.7] } },
  porto: { x: [-296, -196], z: [130, 244], ini: [-245, 176], alvos: { cais: uv(-10, -15), caisDoTrigo: uv(21.5, -15), colunataDoTrigo: uv(33, 9.5), colunataDoMercado: uv(-31, 18), templo: uv(27.8, 23), praca: uv(-5, 16), altar: uv(23.2, 21.4), abrigos: uv(-37.5, 10) } }
};
export async function rodar() {
  const r = [], ok = (nome, passou, info) => r.push({ nome, passou: !!passou, info }), C = await import('../js/mundo/colisao.js'), { P } = N(), volta = { x: P.x, z: P.z };
  for (let i = 0; i < 300 && !(['aldeia', 'campo', 'porto'].every(n => N()[n].pronto || N()[n].falhou)); i++) await espera(50);
  ok('Modelos carregados', ['aldeia', 'campo', 'porto'].every(n => N()[n].pronto) && N().porto.muralha, ['aldeia', 'campo', 'porto'].map(n => N()[n].pronto));
  for (const n of ['aldeia', 'campo', 'porto']) { [P.x, P.z] = AREAS[n].ini; N().simular(.4); }
  for (const n in AREAS) {
    const A = AREAS[n], q = .4, W = Math.ceil((A.x[1] - A.x[0]) / q), H = Math.ceil((A.z[1] - A.z[0]) / q), v = new Uint8Array(W * H), id = (x, z) => [Math.round((x - A.x[0]) / q), Math.round((z - A.z[0]) / q)], pilha = [id(...A.ini)];
    while (pilha.length) { const [i, j] = pilha.pop(); if (i < 0 || j < 0 || i >= W || j >= H || v[j * W + i]) continue; if (!C.canStand(A.x[0] + i * q, A.z[0] + j * q)) continue; v[j * W + i] = 1; pilha.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    const chega = (x, z, R) => { const [i, j] = id(x, z), m = Math.ceil(R / q); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (v[(j + b) * W + i + a] && Math.hypot(a, b) * q <= R) return true; return false; };
    const longe = Object.entries(A.alvos).filter(([, p]) => !chega(...p, .9)).map(e => e[0]); ok(n + ': dá para chegar a pé em todos os pontos', !longe.length, longe);
    const E = N()[n]; if (E && E.conversas) { const mudos = E.conversas.filter(c => !chega(c.x, c.z, 1.8)).map(c => c.id); ok(n + ': dá para conversar com todos', E.conversas.length === { aldeia: 4, campo: 2, porto: 2 }[n] && !mudos.length, mudos); }
  }
  const batidas = [];
  for (const [E, mundo] of [[N().aldeia, N().aldeia.mundo], [N().porto, uv]]) for (const n in E.gente) {
    const f = E.gente[n]; if (!f.rota) continue;
    for (let i = 1; i < f.rota.length; i++) { const a = mundo(...f.rota[i - 1]), b = mundo(...f.rota[i]), D = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= D; t += .3) if (C.solidHit(a[0] + (b[0] - a[0]) * t / D, a[1] + (b[1] - a[1]) * t / D, .2, f)) { batidas.push([n, i]); break; } }
  }
  ok('Quem anda não atravessa parede, coluna nem muro', !batidas.length, batidas);
  P.x = volta.x; P.z = volta.z; const falhas = r.filter(t => !t.passou);
  return { resumo: (r.length - falhas.length) + ' de ' + r.length, falhas, r };
}
