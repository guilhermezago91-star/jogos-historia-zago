// Teste do Erecteion novo (D-108). Página recém-aberta com #teste:
//   (await (await import('/jogos/nikos-2/tests/erecteion.js?' + Date.now())).rodar()).resumo
// Verifica: peças na cena, prédio sólido, passagens livres em volta, cartões, e a missão de Atena ao lado da oliveira.
const N = () => window.__nikos2, $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); };
  const { P, colisao: C, CARTOES, scene } = N(), { LOC } = await import('../js/mundo/planta.js'), { etapasAtena } = await import('../js/missao/atena.js');
  $('inicio').hidden = true; P.locked = false;
  const er = LOC.erechtheion, ol = LOC.sacred_olive;
  const contar = nome => { let n = 0; scene.traverse(o => { if (o.name === nome && o.isInstancedMesh) n += o.count; }); return n; };
  for (let i = 0; i < 80 && contar('Cariátides') < 6; i++) await sleep(100);
  ok('Seis Cariátides e dez colunas jônicas (6 a leste, 4 ao norte)', contar('Cariátides') === 6 && contar('Erecteion: colunas') === 10, [contar('Cariátides'), contar('Erecteion: colunas')]);
  ok('O prédio, os pórticos e os andaimes são sólidos', [[0, 3], [-6, -3], [-5, 8.5], [8.5, 3], [2, 7.9], [2, -2.6]].every(([x, z]) => !C.canStand(er.x + x, er.z + z)));
  // enche o chão livre a partir dos Propileus
  const S = .25, K = (i, j) => i + ',' + j, vis = new Set(), q = [[Math.round(40 / S), Math.round(75 / S)]]; vis.add(K(...q[0]));
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, x = u * S, z = v * S; if (x < 36 || x > 100 || z < 52 || z > 78 || vis.has(K(u, v)) || !C.canStand(x, z)) continue; vis.add(K(u, v)); q.push([u, v]); } }
  const chega = (x, z) => vis.has(K(Math.round(x / S), Math.round(z / S)));
  ok('Via Sagrada livre, do oeste ao altar', [45, 52, 58, 64, 70, 76, 84].every(x => chega(x, 74)));
  ok('Nikos passa entre o Erecteion e o altar, e entre o Erecteion e o Pandroseion', chega(77.4, 63) && chega(55.5, 60));
  const cs = ['erecteion', 'construcao_erecteion'].map(id => CARTOES.find(c => c.id === id));
  ok('Os dois cartões são alcançáveis e falam da obra', cs.every(c => c && chega(c.x, c.z)) && /seis mulheres de pedra/.test(cs[0].txt) && /continuavam/.test(cs[1].txt));
  ok('Pandroseion: entra-se pelo portão, e a oliveira é sólida', chega(ol.x, ol.z + 3.2) && !C.canStand(ol.x, ol.z) && !C.canStand(ol.x + 3.2, ol.z));
  // missão de Atena: a primeira etapa, junto da oliveira
  const et = etapasAtena(scene), lista = Array.isArray(et) ? et : et.etapas || Object.values(et), e = lista.find(x => x && /disputa/.test(x.titulo || '')), p = e && e.pontos()[0];
  ok('Missão de Atena: Nikos chega à sacerdotisa', p && chega(p.x, p.z), p && [p.x, p.z]);
  if (p) {
    P.x = p.x; P.z = p.z; P.y = C.groundY(p.x, p.z); N().simular(3); p.f(); await sleep(50);
    ok('Missão de Atena: a conversa abre', !$('dlg').hidden && /oliveira/.test($('dTxt').textContent), $('dTxt').textContent.slice(0, 60));
  }
  const bons = R.passos.filter(x => x.ok).length; R.resumo = bons + ' de ' + R.passos.length; return R;
}
