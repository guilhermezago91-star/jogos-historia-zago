// Teste do lote «sagrado» e «atletas» da Academia (D-070). Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/academia-sagrado.js?' + Date.now()); (await t.rodar()).resumo
const N = () => window.__nikos2, $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const { P, colisao: C, CARTOES, abrirCartao } = N();
  const { ACADEMIA } = await import('../js/mundo/academia.js'), { SAGRADO, HOROS_TEXTO } = await import('../js/mundo/academia-sagrado.js');
  const { ATLETAS } = await import('../js/mundo/academia-atletas.js'), { COLLIDERS } = await import('../js/mundo/colisao.js');
  const A = ACADEMIA.palestra, Rd = ACADEMIA.dromos;
  document.getElementById('inicio').hidden = true; P.locked = false;
  const dentro = (r, x, z, m = 0) => Math.abs(x - r.x) < r.w / 2 + m && Math.abs(z - r.z) < r.d / 2 + m;

  // marco (horos)
  ok('Marco: existe, com o texto tradicional de IG I³ 1091 em três linhas', SAGRADO.horos && HOROS_TEXTO.join(' ') === 'ΗΟΡΟΣ ΤΕΣ ΗΕΚΑΔΕΜΕΙΑΣ');
  ok('Marco: tem colisor e fica fora da estrada (4 u de largura) e do prédio', COLLIDERS.some(c => c.tag === 'horos') && !C.solidHit(SAGRADO.horos.x + Math.sin(SAGRADO.horos.ry) * 1.9, SAGRADO.horos.z + Math.cos(SAGRADO.horos.ry) * 1.9, .3));
  const c = CARTOES.find(k => k.id === 'horos_academia');
  ok('Cartão do marco: na região Academia, em chão caminhável, com a ressalva de que a posição é imaginada', c && c.regiao === 'Academia' && C.canStand(c.x, c.z) && /imaginados/.test(c.txt) && /Pausânias/.test(c.txt), c && [c.x, c.z]);
  if (c) { abrirCartao(c); await sleep(10); ok('Cartão do marco abre e mostra HOROS', /HOROS/.test($('dTxt').textContent)); for (let i = 0; i < 12 && !$('dlg').hidden; i++) { const bs = [...$('dBtns').querySelectorAll('button')]; (bs.find(b => /^(Mais|Continuar|Voltar)/.test(b.textContent)) || bs[0]).click(); } }

  // altares e água
  ok('Altares: três (Eros, Prometeu, Atena), cada um com colisor', ['eros', 'prometeu', 'atena'].every(id => SAGRADO.altares.some(a => a.id === id) && COLLIDERS.some(k => k.tag === 'altar_' + id)));
  ok('Altares: nenhum dentro da palestra, da pista ou do prédio', SAGRADO.altares.every(a => !dentro(A, a.x, a.z, .8) && !dentro(Rd, a.x, a.z, .8) && Math.hypot(a.x - ACADEMIA.x, a.z - ACADEMIA.z) > 13), SAGRADO.altares);
  ok('Água: bebedouro com colisor, fora da palestra', SAGRADO.agua && COLLIDERS.some(k => k.tag === 'agua_academia') && !dentro(A, SAGRADO.agua.x, SAGRADO.agua.z, 1.6));
  ok('Altares e água não bloqueiam o caminho: o centro da palestra e da pista continua livre', C.canStand(A.x, A.z) && C.canStand(Rd.x, Rd.z) && C.canStand(A.x + 7, A.z + 7) && C.canStand(Rd.x + 25, Rd.z));
  ok('Altares: o chão ao redor é caminhável (dá para chegar perto de cada um)', SAGRADO.altares.every(a => [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([dx, dz]) => C.canStand(a.x + dx, a.z + dz))));

  // atletas
  ok('Atletas: 2 lutadores e 1 discóbolo', ATLETAS.lutadores.length === 2 && !!ATLETAS.discobolo && !!ATLETAS.disco);
  ok('Atletas: ficam na areia da palestra e não têm colisor (a palestra segue livre)', [...ATLETAS.lutadores, ATLETAS.discobolo].every(f => dentro(A, f.x, f.z) && C.canStand(f.x, f.z)));
  P.x = A.x + 7; P.z = A.z + 5; P.y = C.groundY(P.x, P.z); N().simular(2);
  ok('Atletas aparecem com Nikos perto', ATLETAS.lutadores.every(f => f.g.visible) && ATLETAS.discobolo.g.visible);
  const braco = () => ATLETAS.lutadores.map(f => f.arms[0].rotation.x.toFixed(3)).join();
  const a0 = braco(); await sleep(400); N().simular(1); const a1 = braco(); await sleep(400); N().simular(1); const a2 = braco();
  ok('Lutadores se mexem (braços mudam com o tempo)', new Set([a0, a1, a2]).size >= 2, [a0, a1, a2]);
  ok('Lutadores ficam de frente um para o outro, a menos de 1,5 u', Math.hypot(ATLETAS.lutadores[0].x - ATLETAS.lutadores[1].x, ATLETAS.lutadores[0].z - ATLETAS.lutadores[1].z) < 1.5);
  // disco: ciclo completo (6,5 s): some e volta, voa e cai na areia
  let viuVoo = false, viuCaido = null, viuEscondido = false, zMin = 1e9, zMax = -1e9;
  for (let i = 0; i < 160; i++) {
    N().simular(1); const d = ATLETAS.disco;
    if (!d.visible) viuEscondido = true;
    else { zMin = Math.min(zMin, d.position.z); zMax = Math.max(zMax, d.position.z); if (d.position.y > ATLETAS.discobolo.g.position.y + 2) viuVoo = true; if (Math.abs(d.rotation.x - Math.PI / 2) < .01 && d.position.z < ATLETAS.discobolo.z - 5) viuCaido = [d.position.x, d.position.z]; }
    await sleep(50);
  }
  ok('Disco: sobe em arco', viuVoo);
  ok('Disco: cai dentro da areia da palestra', viuCaido && dentro(A, viuCaido[0], viuCaido[1]), viuCaido);
  ok('Disco: some no fim do ciclo e o rapaz pega outro', viuEscondido);
  ok('Disco: percorre uns 7 u de alcance', zMax - zMin > 5, [zMin, zMax]);
  P.x = -120; P.z = -82; N().simular(3);
  ok('Disco some quando Nikos se afasta', ATLETAS.disco.visible === false && ATLETAS.discobolo.g.visible === false);

  ok('Sem erro de JavaScript', errosJS.length === 0, errosJS);
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  R.falhas = R.passos.filter(p => !p.ok); R.resumo = (R.passos.length - R.falhas.length) + ' de ' + R.passos.length + ' passaram';
  return R;
}
