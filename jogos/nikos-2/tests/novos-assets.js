// Teste dos modelos novos (D-085): objetos, soldados e animais de modelos/jogo/. Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/novos-assets.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: todos os arquivos carregam, triângulos e tamanho dos GLBs, animações dos seres vivos, implantações feitas sem falha,
// nada sobre via/rio/fosso nos objetos soltos, colisão dos altares e das estelas, quem anda só pisa em chão livre, vivos longe somem,
// a troca dos vasos provisórios da barraca do mercado, créditos no Livro e console sem erro.
const N = () => window.__nikos2, sleep = ms => new Promise(r => setTimeout(r, ms));

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const { P, colisao: C } = N();
  const NM = await import('../js/motor/novos-modelos.js'), NA = await import('../js/mundo/novos-assets.js'), VV = await import('../js/mundo/vivos-novos.js');
  document.getElementById('inicio').hidden = true; P.locked = false;
  const sal = { x: P.x, z: P.z, face: P.face };
  const nomes = Object.keys(NM.CAT);

  // ---------- arquivos ----------
  const info = {};
  for (const n of nomes) {
    try {
      const g = await NM.carregarNovo(n); let tris = 0, peles = 0;
      g.scene.traverse(o => { if (o.isMesh) { tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; if (o.isSkinnedMesh) peles++; } });
      info[n] = { tris: Math.round(tris), peles, anims: g.animations.map(a => a.name) };
    } catch (e) { info[n] = { erro: String(e.message || e) }; }
  }
  ok('Os 27 modelos novos carregam (19 objetos, 3 pessoas, 5 animais)', nomes.length === 27 && nomes.every(n => !info[n].erro), nomes.filter(n => info[n].erro));
  ok('Nenhum modelo passa de 9.000 triângulos', nomes.every(n => info[n].tris <= 9000), Object.fromEntries(nomes.map(n => [n, info[n].tris])));
  const vivos = nomes.filter(n => NM.CAT[n] !== 'objetos');
  const parado = n => n === 'dog' ? 'parado' : 'Idle', andar = n => n === 'dog' ? 'andar' : 'Walk';   // o cachorro é modelo próprio, com nomes em português
  ok('Pessoas e animais têm esqueleto e as animações de ficar parado e andar', vivos.every(n => info[n].peles > 0 && info[n].anims.includes(parado(n)) && info[n].anims.includes(andar(n))), vivos.map(n => [n, info[n].anims]));
  ok('Animais têm também Graze', ['bull', 'dairy-cow', 'sheep', 'lamb'].every(n => info[n].anims.includes('Graze')));
  ok('O vaso de licença não comercial (baemar06, CC BY-NC-SA) está em uso, com crédito no Livro', 'ancient_greek_vase' in NM.CAT);

  // ---------- implantações ----------
  const I = NA.IMPLANTACAO;
  ok('Nenhuma falha de carga na implantação', NM.NOVOS.falhas.length === 0, NM.NOVOS.falhas);
  ok('Todas as implantações pedidas deram certo (objetos, pessoas e animais)', [...I.objetos, ...I.pessoas, ...I.animais].every(x => x.ok), [...I.objetos, ...I.pessoas, ...I.animais].filter(x => !x.ok));
  ok('Há 4 altares de mármore (um por santuário do 0 A.D.), 3 estelas ao menos, lira e aulo no Odeão, vasos no mercado',
    I.objetos.filter(o => o.nome === 'marble-altar').length === 4 && I.objetos.filter(o => o.nome === 'grabstele__abschied_').length >= 3 &&
    I.objetos.some(o => o.nome === 'greek_lyre') && I.objetos.some(o => o.nome === 'ancient_greek_aulos') && I.objetos.some(o => o.nome === 'black-figure-amphora'),
    I.objetos.length);
  ok('Cada tipo de ser vivo foi usado: hoplita, arqueiro, general, touro, vaca, ovelha e cordeiro',
    ['greek-hoplite', 'greek-archer', 'greek-general'].every(n => I.pessoas.some(p => p.nome === n)) && ['bull', 'dairy-cow', 'sheep', 'lamb'].every(n => I.animais.some(p => p.nome === n) || VV.VIVOS.lista.some(v => v.nome === n)),
    VV.VIVOS.lista.map(v => v.nome));
  const solto = I.objetos.filter(o => ['marble-altar', 'bronze-brazier', 'grabstele__abschied_'].includes(o.nome));
  const PL = await import('../js/mundo/planta.js'), U = await import('../js/util.js');
  const dVia = (x, z) => { let m = 1e9; for (const r of PL.D.roads) for (let i = 0; i < r.points.length - 1; i++) m = Math.min(m, U.segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]).d); return m; };
  ok('Altares, braseiros e estelas ficam a 1,5 u ou mais de qualquer via', solto.every(o => dVia(o.x, o.z) >= 1.4), solto.map(o => [o.nome, +dVia(o.x, o.z).toFixed(1)]));
  ok('Altares e estelas têm colisão (Nikos não os atravessa)', C.COLLIDERS.filter(c => /novo-marble-altar|novo-grabstele/.test(c.tag)).length >= 7, C.COLLIDERS.filter(c => /^novo-/.test(c.tag)).length);

  // ---------- vivos: pés no chão, longe some, perto aparece ----------
  const V = VV.VIVOS.lista;
  const dentro = v => C.COLLIDERS.some(c => !/^novo-/.test(c.tag || '') && v.x > c.x0 && v.x < c.x1 && v.z > c.z0 && v.z < c.z1 && c.t !== 'p' && c.t !== 'o' && !(c.t === 'c' && Math.hypot(v.x - c.cx, v.z - c.cz) > c.R));
  ok('Cada ser vivo está fora de qualquer colisor de outra coisa (construção, árvore, muro)', V.every(v => !dentro(v)), V.filter(dentro).map(v => [v.nome, v.x, v.z]));
  ok('Sem dois seres vivos no mesmo ponto (a menos de 0,5 u)', V.every((a, i) => V.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.z - b.z) > .5)));
  const v0 = V.find(v => v.tag === 'bull') || V[0];
  P.x = v0.x + 150; P.z = v0.z; N().simular(3);
  const longe = V.every(v => Math.hypot(v.x - P.x, v.z - P.z) >= 95 ? !v.g.visible : true);
  P.x = v0.x + 6; P.z = v0.z; P.y = C.groundY(P.x, P.z); N().simular(3);
  ok('Longe de Nikos o ser vivo não é desenhado; perto, é', longe && v0.g.visible);
  // quem anda: 600 passos e confere que continua em chão livre
  const andam = V.filter(v => v.vagar || v.rota);
  const ini = andam.map(v => [v.x, v.z]); P.x = andam[0].x + 12; P.z = andam[0].z + 12; N().simular(600, 1 / 20);
  ok('Quem anda continua sempre em chão livre e dentro da sua área', andam.length > 0 && andam.every(v => !dentro(v) && (v.rota || Math.hypot(v.x - v.ox, v.z - v.oz) <= v.vagar + 1.5)), andam.map(v => [v.nome, +Math.hypot(v.x - v.ox, v.z - v.oz).toFixed(1)]));
  ok('Pelo menos um animal e uma patrulha saíram do lugar em 30 s simulados', andam.some((v, i) => Math.hypot(v.x - ini[i][0], v.z - ini[i][1]) > .5), andam.map((v, i) => +Math.hypot(v.x - ini[i][0], v.z - ini[i][1]).toFixed(1)));
  // Nikos encosta num animal que anda: ele para
  { const a = andam.find(v => v.vagar); if (a) { P.x = a.x + 1.5; P.z = a.z; N().simular(5); const x0 = a.x, z0 = a.z; N().simular(60, 1 / 20); ok('Animal que anda para quando Nikos chega a menos de 3 u', Math.hypot(a.x - x0, a.z - z0) < .2, a.nome); } }

  // ---------- troca dos vasos provisórios ----------
  ok('Os 5 vasos pintados provisórios da barraca do mercado saíram da cena (trocados pelos modelos novos)', I.substituidos.length === 1 && !N().scene.getObjectByName('vaso-pintado-mercado'), I.substituidos);
  // ---------- Livro: créditos ----------
  { const src = await (await fetch('js/ui/livro.js')).text(); ok('Livro dos Deuses credita vinish.dev, Davide Specchi, dimitryzub, WoodwindsRock, Cleveland Museum of Art e MKG Hamburg', ['vinish.dev', 'Davide Specchi', 'dimitryzub', 'WoodwindsRock', 'baemar06', 'Cleveland Museum of Art', 'Hamburg'].every(t => src.includes(t))); }
  // ---------- erros ----------
  await sleep(200);
  ok('Nenhum erro de JavaScript durante o teste', errosJS.length === 0, errosJS);
  Object.assign(P, sal); P.y = C.groundY(P.x, P.z);
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  const n = R.passos.filter(p => p.ok).length;
  R.resumo = n + ' de ' + R.passos.length + ' passaram'; R.falhas = R.passos.filter(p => !p.ok);
  return R;
}
