// Teste do Partenon aberto . Roda numa página recém-aberta com #teste, em 1366 × 768:
//   const t = await import('/jogos/nikos-2/tests/partenon.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: entrar a pé pelas duas portas, chegar à sala da deusa e à do tesouro, paredes e colunas sólidas, câmera,
// luz, o lado de fora (esculturas e colunas), o caminho até a porta leste, a etapa de Atena e o salvamento lá dentro.
const N = () => window.__nikos2, $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
const botao = re => [...$('dBtns').querySelectorAll('button')].find(b => re.test(b.textContent));
const clicar = re => { const b = botao(re); if (!b) throw new Error('sem botão ' + re + ' em: ' + $('dBtns').textContent); b.click(); };

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const erros = [], onErr = e => erros.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const { P, colisao: C, CAM, MIS } = N();
  const { LOC } = await import('../js/mundo/planta.js'), A = await import('../js/mundo/acropole.js'), { luzes } = await import('../js/motor/cena.js');
  const { salvar } = await import('../js/missao/missao.js'), { KEY_MISSAO } = await import('../js/config.js');
  const cx = LOC.parthenon.x, cz = LOC.parthenon.z, T = C.groundY(cx, cz);
  const em = (x, z) => { P.x = cx + x; P.z = cz + z; P.y = C.groundY(P.x, P.z, T); N().simular(3); };
  // anda como o jogador, com as colisões de verdade, por uma lista de pontos (relativos ao centro do templo)
  const andar = pontos => pontos.every(([x, z]) => {
    for (let i = 0; i < 500; i++) {
      const dx = cx + x - P.x, dz = cz + z - P.z, d = Math.hypot(dx, dz); if (d < .4) break;
      P.face = Math.atan2(dx, dz); C.tryMove(P, dx / d * .1, dz / d * .1); if (i % 5 === 0) N().simular(1);
    }
    N().simular(8);
    return Math.hypot(cx + x - P.x, cz + z - P.z) < .6;
  });
  (await import('../js/ui/menu.js')).fecharMenu();   // encerra também o passeio da câmera atrás do menu (D-132)
  $('inicio').hidden = true; P.locked = false; MIS.on = false;
  const luzFora = [luzes.hemi.intensity, luzes.sol.intensity];

  em(25, 0);
  ok('Começa no chão do planalto, diante da porta leste', Math.abs(P.y - (T - 1.4)) < .2, P.y - T);
  ok('Sobe os degraus e passa entre as colunas até o pórtico leste', andar([[21, 0], [18.6, 0], [16.3, 0]]) && Math.abs(P.y - T) < .1, [P.x - cx, P.z - cz]);
  ok('Entra pela porta leste na sala da deusa', andar([[14, 0], [11, 0]]) && !!P.interior, [P.x - cx, P.z - cz]);
  N().simular(120);
  ok('Dentro: a luz de fora baixa e os braseiros e a estátua aparecem', luzes.hemi.intensity < luzFora[0] - .2 && A.interiorVisivel() && N().scene.getObjectByName('Partenon: interior').visible, [luzes.hemi.intensity, luzes.sol.intensity]);
  ok('Câmera fica dentro do templo, abaixo do teto e acima do piso', N().camera.position.y < T + 8 && N().camera.position.y > T && Math.abs(N().camera.position.z - cz) < 5, [N().camera.position.x - cx, N().camera.position.y - T, N().camera.position.z - cz]);
  ok('Contorna o espelho d’água pelo corredor das colunas até perto da estátua', andar([[9, -2.45], [6, -2.45], [2, -2.45], [.7, -2.45]]), [P.x - cx, P.z - cz]);
  ok('Contorna também pelo outro lado', andar([[2, -2.45], [6, -2.45], [9, -2.45], [9, 0], [9, 2.45], [6, 2.45], [2, 2.45], [.7, 2.45]]), [P.x - cx, P.z - cz]);
  ok('Sai pela porta leste e desce os degraus', andar([[2, 2.45], [6, 2.45], [9, 2.45], [11, 0], [14, 0], [16.3, 0], [18.6, 0], [21, 0], [25, 0]]) && Math.abs(P.y - (T - 1.4)) < .2 && !A.interiorVisivel(), [P.x - cx, P.y - T]);
  N().simular(150);
  ok('Fora: a luz volta ao que era', Math.abs(luzes.hemi.intensity - luzFora[0]) < .01 && Math.abs(luzes.sol.intensity - luzFora[1]) < .01, [luzes.hemi.intensity, luzes.sol.intensity]);

  em(-25, 0);
  ok('Pelo lado oeste: sobe, passa as colunas e entra na sala do tesouro', andar([[-21, 0], [-18, 0], [-15.3, 0], [-12.8, 0], [-9.7, 0], [-6.6, 0]]) && !!P.interior, [P.x - cx, P.z - cz]);
  ok('Anda na sala do tesouro entre as 4 colunas e as prateleiras', andar([[-6.9, -1], [-9.7, -3], [-12.5, -2], [-12.5, 2], [-9.7, 3], [-7, 1], [-9.7, 0]]), [P.x - cx, P.z - cz]);
  const parado = (de, para) => { em(...de); andar([para]); return [P.x - cx, P.z - cz]; };
  let q = parado([-7, 0], [-3, 0]); ok('A parede entre as duas salas não deixa passar', q[0] < -5.6, q);
  q = parado([5, -2.45], [5, -8]); ok('A parede lateral não deixa passar', q[1] > -4.9, q);
  q = parado([8, 0], [1, 0]); ok('Não se anda por cima do espelho d’água', q[0] > 5.4, q);
  q = parado([-1.8, -2.4], [-1.8, 0]); ok('Não se atravessa o pedestal da estátua', q[1] < -1.9, q);
  q = parado([25, 7.2 - 14.4 / 7 * 3], [19, 7.2 - 14.4 / 7 * 3]); ok('Coluna de fora é sólida', Math.hypot(q[0] - 19.6, q[1] - (7.2 - 14.4 / 7 * 3)) > .6, q);

  // lado de fora: esculturas carregadas e colunas do oeste translúcidas quando Nikos está no pórtico
  for (let i = 0; i < 80 && !N().scene.getObjectByName('Partenon: esculturas'); i++) await sleep(100);
  const esc = N().scene.getObjectByName('Partenon: esculturas');
  const comNovas = !/esculturas=antigas/.test(location.search), onde = esc && (comNovas ? esc.getObjectByName('Partenon: esculturas novas') : esc);   // D-107: as novas ficam num grupo próprio
  ok('Frontões, métopas e friso esculpidos carregam', onde && onde.children.filter(o => o.isGroup).length === 2 && onde.children.filter(o => o.isInstancedMesh).length > (comNovas ? 20 : 6), onde && onde.children.length);
  const colO = N().scene.getObjectByName('Partenon: colunas do oeste');
  em(-15.6, 0); N().simular(60);
  ok('No pórtico oeste as colunas ficam translúcidas', colO && colO.material.opacity < .3, colO && colO.material.opacity);
  em(-25, 0); N().simular(60);
  ok('Fora do pórtico, as colunas voltam ao normal', colO && colO.material.opacity === 1 && !colO.material.transparent, colO && colO.material.opacity);

  // sem botão de visita: entra-se andando (D-109)
  em(11.5, -.6);
  ok('Perto do guarda, fora da missão, não há botão', !/Conversar com o guarda|Visitar o Partenon/.test($('acao').textContent), $('acao').textContent);

  // caminho de pedras dos Propileus até a porta leste, com o aviso do lado oeste (D-110)
  const { CAMINHO_LESTE } = await import('../js/mundo/partenon-aberto.js');
  ok('O caminho de pedras existe', !!N().scene.getObjectByName('Partenon: caminho até a porta leste'));
  em(-23, 0);
  ok('Do lado oeste aparece o aviso sobre a entrada', /nascer do sol/.test($('toast').textContent), $('toast').textContent);
  em(CAMINHO_LESTE[0][0] - cx, CAMINHO_LESTE[0][1] - cz);
  ok('Seguindo as pedras a pé, chega à porta leste e entra', andar([CAMINHO_LESTE[1], [75, CAMINHO_LESTE[1][1]], ...CAMINHO_LESTE.slice(2)].map(([x, z]) => [x - cx, z - cz]).concat([[21, 0], [18.6, 0], [16.3, 0], [14, 0], [11, 0]])) && !!P.interior, [P.x - cx, P.z - cz]);

  // a etapa de Atena no Partenon (etapa 4 do capítulo)
  MIS.on = true; MIS.s = 4; const placar0 = MIS.total;
  em(11.5, -.6);
  ok('Na missão, o ponto é "Falar com o guarda"', /Falar com o guarda/.test($('acao').textContent), $('acao').textContent);
  N().interagir(); await sleep(20);
  clicar(/Continuar/); await sleep(10);
  for (const r of [/Nike/, /escudo/, /serpente/]) {
    N().simular(120); N().desenhar();
    const F = CAM.fixo;
    ok('Pergunta ' + r.source + ': câmera parada dentro das colunas, sem entrar nelas', F && Math.abs(F.pos.z - cz) <= 1.41 && F.pos.x < cx + 15, F && [F.pos.x - cx, F.pos.z - cz]);
    clicar(r); await sleep(10); clicar(/Continuar/); await sleep(10);
  }
  clicar(/Continuar/); await sleep(10); N().simular(5);
  ok('Termina a etapa dentro do templo e segue para o olival', MIS.s === 5 && !P.locked && !CAM.fixo && !!P.interior && MIS.total === placar0 + 3, [MIS.s, MIS.total - placar0]);

  // salvar lá dentro e voltar
  salvar();
  const s = JSON.parse(localStorage.getItem(KEY_MISSAO));
  ok('Salvo dentro do templo, o lugar é caminhável (não prende o Nikos)', C.canStand(s.P.x, s.P.z) && Math.abs(C.groundY(s.P.x, s.P.z) - T) < .01, s.P);
  MIS.on = false; MIS.s = 0; localStorage.removeItem(KEY_MISSAO);

  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  ok('Sem erros de JavaScript', !erros.length, erros);
  const falhas = R.passos.filter(p => !p.ok);
  R.resumo = (R.passos.length - falhas.length) + ' de ' + R.passos.length + (falhas.length ? ' · falhas: ' + falhas.map(f => f.nome + ' ' + JSON.stringify(f.info)).join(' | ') : '');
  return R;
}
