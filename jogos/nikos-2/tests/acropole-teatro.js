// Teste da Acrópole e do Teatro de Dioniso (D-057, D-058). Roda numa página recém-aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/acropole-teatro.js?' + Date.now()); (await t.rodar()).resumo
// Verifica: cartões e oração da Acrópole, acesso à Acrópole só pelos Propileus, arquitetura e colisões do teatro, escada central,
// personagens e coro, a peça "As Troianas" do começo ao fim (câmera, Nikos escondido, pergunta, volta) e o ator que conversa.
const N = () => window.__nikos2, $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
const botoes = () => [...$('dBtns').querySelectorAll('button')];
const clicar = re => { const b = botoes().find(x => re.test(x.textContent)); if (!b) throw new Error('sem botão ' + re + ' em: ' + botoes().map(x => x.textContent).join(' | ')); b.click(); return b; };

export async function rodar() {
  const R = { passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = [], onErr = e => errosJS.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  const { P, colisao: C, CARTOES, CONVERSAS, abrirCartao, CAM } = N();
  const { TEATRO } = await import('../js/mundo/teatro.js'), { LOC, D, Hg } = await import('../js/mundo/planta.js');
  const Dsc = await import('../js/sistemas/descobertas.js'), { figuraNikos } = await import('../js/jogador/nikos.js'), { ACROPOLE } = await import('../js/mundo/acropole.js');
  const em = (x, z) => { P.x = x; P.z = z; P.y = C.groundY(x, z); N().simular(3); };
  const fecharTudo = () => { for (let i = 0; i < 14 && !$('dlg').hidden; i++) { const bs = botoes(); (bs.find(b => /^(Mais|Continuar|Voltar|Levantar)/.test(b.textContent)) || bs[0]).click(); } };
  document.getElementById('inicio').hidden = true; P.locked = false;

  // ---------- Acrópole: cartões do Nikos 1.0 ----------
  const ids = ['subida', 'propileus', 'erecteion', 'atena'], ac = ids.map(i => CARTOES.find(c => c.id === i));
  ok('Acrópole: 4 cartões (subida, Propileus, Erecteion, Atena Prómacos) na região Acrópole, com texto do original',
    ac.every(c => c && c.regiao === 'Acrópole' && c.txt && c.txt.length > 150) && /Péricles/.test(ac[1].txt) && /andaimes/.test(ac[2].txt) && /Fídias/.test(ac[3].txt) && /Acrópole/.test(ac[0].txt), ac.map(c => c && c.id));
  ok('Acrópole: cada cartão fica em chão caminhável, perto do monumento', ac.every(c => C.canStand(c.x, c.z)) && Math.hypot(ac[1].x - LOC.propylaea.x, ac[1].z - LOC.propylaea.z) < 8 && Math.hypot(ac[2].x - LOC.erechtheion.x, ac[2].z - LOC.erechtheion.z) < (/erecteion=antigo/.test(location.search) ? 12 : 15) && Math.hypot(ac[3].x - LOC.promachos.x, ac[3].z - LOC.promachos.z) < 8, ac.map(c => [c.x, c.z]));
  // oração a Atena: só depois da oferenda a Zeus
  { const c = ac[3], ler = () => { abrirCartao(c); for (let i = 0; i < 6 && /Mais/.test(botoes().map(b => b.textContent).join('|')); i++) clicar(/^Mais/); const t = botoes().map(b => b.textContent); return t; };
    const antes = ler(); fecharTudo(); await sleep(5);
    Dsc.marcarFeito('zeus'); const depois = ler();
    ok('Acrópole: "Rezar a Atena" só aparece depois da oferenda a Zeus', !antes.some(t => /Rezar/.test(t)) && depois.some(t => /Rezar a Atena/.test(t)), [antes, depois]);
    clicar(/Rezar a Atena/); await sleep(5);
    const msg = $('dTxt').textContent; ok('Acrópole: a oração é registrada e manda Nikos de volta para casa (Dípilon)', Dsc.feito('atena') && /Hora de voltar para casa/.test(msg) && /Dípilon/.test(msg), msg.slice(0, 120));
    fecharTudo(); await sleep(5); N().simular(3);
    const de_novo = ler(); ok('Acrópole: depois de rezar, o botão não volta', !de_novo.some(t => /Rezar/.test(t)), de_novo); fecharTudo();
    Dsc.desmarcarFeito('atena'); Dsc.desmarcarFeito('zeus'); P.locked = false; }

  // ---------- acesso à Acrópole só pelos Propileus ----------
  { const S = .5, X0 = -200, Z0 = -150, W = 700, H = 640, I = (i, j) => j * W + i, rampa = D.acropolis_access.western_ramp_control_points.slice(5);
    const longe = (x, z) => rampa.every(p => Math.hypot(x - p[0], z - p[1]) > 7.5);
    const bfs = (livre) => { const st = new Uint8Array(W * H), q0 = [Math.round((LOC.agora.x - X0) / S), Math.round((LOC.agora.z - Z0) / S)]; let q = [q0]; st[I(...q0)] = 1;
      while (q.length) { const nq = []; for (const [i, j] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || st[I(u, v)]) continue; const x = X0 + u * S, z = Z0 + v * S; st[I(u, v)] = C.canStand(x, z) && livre(x, z) ? 1 : 2; if (st[I(u, v)] === 1) nq.push([u, v]); } q = nq; } return st; };
    const alto = (st) => { let n = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (st[I(i, j)] === 1 && X0 + i * S > 0 && Hg(X0 + i * S, Z0 + j * S) > 15) n++; return n; };   // x > 0: só a Acrópole (a Colina das Musas, a oeste, também passa de 15 desde a D-121)
    const com = bfs(() => true), sem = bfs(longe), chega = (st, x, z) => st[I(Math.round((x - X0) / S), Math.round((z - Z0) / S))] === 1;
    ok('Acesso: a pé, da Ágora chega-se ao alto da Acrópole, ao Partenon e ao teatro', alto(com) > 4000 && chega(com, ...ACROPOLE.porta) && chega(com, TEATRO.cx, TEATRO.oz + 2) && chega(com, ac[3].x, ac[3].z) && ['estelas', 'sacrificios', 'construcao_erecteion'].every(id => CARTOES.some(c => c.id === id && chega(com, c.x, c.z))), [alto(com)]);
    ok('Acesso: sem a rampa dos Propileus nenhuma célula do alto da Acrópole é alcançável (escarpas e muralha bloqueiam; o teatro não dá acesso)', alto(sem) === 0 && !chega(sem, ...ACROPOLE.porta) && chega(sem, TEATRO.cx, TEATRO.oz + 2), [alto(sem)]); }

  // ---------- D-060, etapa 5 ----------
  { const ids = ['estelas', 'sacrificios', 'construcao_erecteion'];
    const novos = ids.map(id => CARTOES.find(c => c.id === id));
    ok('D-060: três cartões novos da Acrópole em chão livre, sem sobrepor outros anéis',
      novos.every(c => c && c.regiao === 'Acrópole' && C.canStand(c.x, c.z) &&
        CARTOES.every(o => o === c || Math.hypot(o.x - c.x, o.z - c.z) > o.r + c.r)));
    ok('D-060: Brauronion tem entrada caminhável, pátio e muros sólidos',
      C.canStand(42, 86) && C.canStand(42, 90) &&
      C.solidHit(31.7, 92, .1)?.tag === 'brauronion' &&
      C.solidHit(42, 98.5, .1)?.tag === 'brauronion');
    const recinto = N().scene.getObjectByName('Brauronion-liso');
    const cobertura = N().scene.getObjectByName('Pórtico do Brauronion');
    ok('D-061: recinto montado e cobertura entre os oclusores da câmera',
      recinto?.isMesh && cobertura?.isMesh && C.OCLUSORES.includes(cobertura));
    for (const c of novos.filter(Boolean)) {
      const passos = 12, passo = .25;
      const direcao = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dz]) =>
        Array.from({ length: passos + 1 }, (_, i) => i * passo).every(d => C.canStand(c.x - dx * d, c.z - dz * d)));
      let chegou = false;
      if (direcao) {
        const [dx, dz] = direcao;
        em(c.x - dx * passos * passo, c.z - dz * passos * passo);
        for (let i = 0; i < passos; i++) C.tryMove(P, dx * passo, dz * passo);
        N().simular(3);
        chegou = Math.hypot(P.x - c.x, P.z - c.z) < .1;
        N().interagir(); await sleep(5);
      }
      ok('D-061: chega a pé, abre e registra ' + c.id,
        chegou && !$('dlg').hidden && Dsc.lido(c.id) && c.txt.includes('(P)') && c.txt.includes('class="src"'));
      fecharTudo(); await sleep(5); N().simular(3);
    }
  }

  // ---------- D-117: casa das arréforas ----------
  { const c = CARTOES.find(o => o.id === 'arreforas'), { ARREFORAS } = await import('../js/mundo/casa-arreforas.js');
    const anda = (x0, z0, x1, z1) => { em(x0, z0); const n = 60; for (let i = 0; i < n; i++) C.tryMove(P, (x1 - x0) / n, (z1 - z0) / n); return Math.hypot(P.x - x1, P.z - z1) < .1; };
    ok('D-117: do anel do cartão entra-se a pé no pórtico, na sala e no pátio', anda(37.8, 65.2, 39.5, 64.6) && anda(39.5, 64.6, 39.5, 60) && anda(34.4, 65.2, 34.4, 62.6));
    ok('D-117: paredes, colunas e muro do pátio são sólidos', !anda(39.5, 60, 39.5, 56.6) && !anda(38.2, 60, 34.4, 60.8) && !anda(44, 62, 42, 62) && !anda(38.45, 65, 38.45, 63.46) && !anda(31.9, 62, 33.3, 62));
    ok('D-117: mulher no tear, duas meninas, e o cartão diz o que é hipótese e a fonte', ARREFORAS.pessoas.length === 3 && c && c.regiao === 'Acrópole' && C.canStand(c.x, c.z) && /\(P\)/.test(c.txt) && /Pausânias/.test(c.txt) &&
      CARTOES.every(o => o === c || Math.hypot(o.x - c.x, o.z - c.z) > o.r + c.r));
    em(39.2, 60.2); N().simular(60); const some = ARREFORAS.teto.length > 1 && ARREFORAS.teto.every(m => !m.visible), dentro = P.interior; em(37.8, 66); N().simular(60);
    ok('D-117: dentro da sala a câmera usa o modo de interior e o telhado some; fora, ele volta', dentro && some && ARREFORAS.teto.every(m => m.visible), [dentro, some]);
    em(c.x, c.z); N().interagir(); await sleep(5); ok('D-117: o cartão abre e fica registrado', !$('dlg').hidden && Dsc.lido('arreforas')); fecharTudo(); await sleep(5); N().simular(3); }

  // ---------- D-118: santuário de Zeus Polieu ----------
  { const c = CARTOES.find(o => o.id === 'zeus_polieu'), { ZEUS_POLIEU: Z } = await import('../js/mundo/zeus-polieu.js');
    const anda = (x0, z0, x1, z1) => { em(x0, z0); const n = 60; for (let i = 0; i < n; i++) C.tryMove(P, (x1 - x0) / n, (z1 - z0) / n); return Math.hypot(P.x - x1, P.z - z1) < .1; };
    ok('D-118: entra-se a pé pelo portão oeste e chega-se ao cartão e à pedra do machado', anda(93.2, 64.5, 96.6, 64.5) && anda(96.6, 64.5, c.x, c.z) && C.canStand(99.6, 71.2) && anda(103, 68.6, 103, 69.4));
    ok('D-118: muro, altar, casa, cercado e boi são sólidos', !anda(93.6, 69, 96, 69) && !anda(100, 73.6, 100, 71.4) && !anda(108.6, 66.6, 106, 66.2) && !C.canStand(...Z.altar) && !C.canStand(97, 70) && !C.canStand(103.9, 65) && !C.canStand(101.9, 65.4));
    ok('D-118: boi vivo, duas pessoas e cartão com hipótese e fonte', !!Z.boi && Z.pessoas.length === 2 && c.regiao === 'Acrópole' && /\(P\)/.test(c.txt) && /Pausânias/.test(c.txt) && /machado a julgamento/.test(c.txt) &&
      CARTOES.every(o => o === c || Math.hypot(o.x - c.x, o.z - c.z) > o.r + c.r));
    ok('D-118: a Via Sagrada e a volta do Partenon continuam livres', anda(90, 74.5, 104, 74.5) && anda(104, 74.5, 106, 80));
    em(c.x, c.z); N().interagir(); await sleep(5); ok('D-118: o cartão abre e fica registrado', !$('dlg').hidden && Dsc.lido('zeus_polieu')); fecharTudo(); await sleep(5); N().simular(3); }

  // ---------- D-119: Ártemis Braurônia e o cavalo de Troia ----------
  { const c = CARTOES.find(o => o.id === 'brauronion'), q = CARTOES.find(o => o.id === 'cavalo_troia'), { BRAURONION: B } = await import('../js/mundo/brauronion.js');
    const anda = (x0, z0, x1, z1) => { em(x0, z0); const n = 60; for (let i = 0; i < n; i++) C.tryMove(P, (x1 - x0) / n, (z1 - z0) / n); return Math.hypot(P.x - x1, P.z - z1) < .1; };
    ok('D-119: do norte entra-se no pátio, passa-se ao lado do cavalo e chega-se aos dois cartões', anda(37, 85, 37, 94.1) && anda(37, 94.1, c.x, c.z) && anda(37, 87, q.x, q.z));
    ok('D-119: anda-se sob todo o pórtico, do pátio até a ponta das duas alas', anda(37.6, 94.1, 37.6, 96.3) && anda(37.6, 96.3, 33.7, 96.3) && anda(33.7, 96.3, 33.7, 89.6) && anda(43.4, 94.1, 43.4, 96.3) && anda(43.4, 96.3, 47.3, 96.3) && anda(47.3, 96.3, 47.3, 89.6));
    ok('D-119: paredes, pontas das alas, base do cavalo e altar são sólidos', !anda(40.5, 101, 40.5, 97) && !anda(30.6, 93, 33, 93) && !anda(50.6, 93, 48, 93) && !anda(33.5, 87, 33.5, 90) && !C.canStand(...B.cavalo) && !C.canStand(44.6, 89.6));
    ok('D-119: a volta por fora continua livre (entrada, sul e oeste do Partenon)', anda(33, 86.4, 50, 86.4) && anda(50.3, 86.4, 50.3, 100.5) && anda(50.3, 100.5, 31, 100.5));
    for (let i = 0; i < 200 && !B.modelo; i++) await sleep(50);
    ok('D-119: cavalo de bronze carregado, três pessoas e dois cartões com hipótese e fonte', !!B.modelo && B.pessoas.length === 3 && [c, q].every(k => k.regiao === 'Acrópole' && /\(P\)/.test(k.txt) && /Pausânias/.test(k.txt) &&
      CARTOES.every(o => o === k || Math.hypot(o.x - k.x, o.z - k.z) > o.r + k.r)));
    for (const k of [c, q]) { em(k.x, k.z); N().interagir(); await sleep(5); ok('D-119: o cartão abre e fica registrado: ' + k.id, !$('dlg').hidden && Dsc.lido(k.id)); fecharTudo(); await sleep(5); N().simular(3); } }

  // ---------- Teatro: arquitetura, relevo e colisões ----------
  const T = TEATRO, F = D.footprints.find(f => f.id === 'theatre'), zN = LOC.theatre.z - F.depth / 2, zS = LOC.theatre.z + F.depth / 2, xW = LOC.theatre.x - F.width / 2, xE = LOC.theatre.x + F.width / 2;
  ok('Teatro: montado dentro da pegada de 26 × 18 da Planta C (nada de arquibancada, skené ou ala fora dela)', T.ok && T.cx - T.R >= xW && T.cx + T.R <= xE && T.oz - T.R >= zN - .01 && T.zk + .8 <= zS + .01, { R: T.R, oz: T.oz, zk: T.zk, xW, xE, zN, zS });
  ok('Teatro: seis fileiras de arquibancada em semicírculo; a escarpa da Acrópole engole parte delas, sem desenhar pranchas enterradas', T.filasVisiveis.length === 6 && T.filasVisiveis.every(n => n > 0), T.filasVisiveis);
  ok('Teatro: orquestra caminhável; altar de Dioniso, skené, alas laterais, muros de contenção e arquibancada bloqueiam',
    C.canStand(T.cx - 2.5, T.oz + .5) && C.canStand(T.cx + 1.8, T.oz - .3) && !C.canStand(T.cx, T.oz - 1.1) && !C.canStand(T.cx, T.zk) && !C.canStand(T.cx - 5.3, T.zk - .3) && !C.canStand(T.cx + 5.3, T.zk - .3) && !C.canStand(T.cx + 7, T.oz + .5) && !C.canStand(T.cx + 5, T.oz - 5) && !C.canStand(T.cx - 5, T.oz - 5));
  ok('Teatro: acessos laterais (párodos) livres, ligando a entrada oeste, a orquestra e o ator a leste', [T.pontoCartao, T.pontoPeca, [T.pontoAtor[0] - 1.3, T.pontoAtor[1]], T.saida].every(p => C.canStand(...p)));
  // escada central: andar para cima pelo eixo, só com W
  { em(T.cx, T.oz - 3.6); P.face = Math.PI; const k = N().teclas; k.w = true; N().simular(70); k.w = false; N().simular(20);
    ok('Teatro: a escada central sobe a arquibancada (Nikos anda até a fileira de cima livre e fica acima do chão)', P.z < T.oz - 5.2 && P.y > .85 && C.canStand(P.x, P.z), [P.x, P.z, P.y]); }

  // ---------- plateia: cada pessoa sentada em cima de uma prancha, nenhuma afundada no morro desenhado (D-068) ----------
  { const rc = new THREE.Raycaster(), alvos = [], baixo = new THREE.Vector3(0, -1, 0), dono = new Map();
    N().scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) alvos.push(o); });
    T.sentados.forEach(f => f.g.traverse(o => dono.set(o, f)));
    const TABUA = '9d7b4d', hex = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    const sob = (x, z) => { rc.set(new THREE.Vector3(x, 9, z), baixo); for (const h of rc.intersectObjects(alvos, false)) { if (dono.has(h.object)) continue; const a = h.object.geometry.attributes.color; if (a) return { y: h.point.y, c: hex(a, h.face.a) }; } return null; };
    const fora = [...T.plateia.map(([x, y, z]) => [x, y, z]), ...T.sentados.map(f => [f.x, f.g.position.y + .72, f.z])]
      .filter(([x, y, z]) => { const s = sob(x, z); return !s || s.c !== TABUA || Math.abs(s.y - y) > .02; }).map(p => p.map(v => +v.toFixed(2)));
    ok('Teatro: toda a plateia (instanciada e de corpo inteiro) senta em prancha de madeira; ninguém afundado no morro', fora.length === 0 && T.plateia.length > 60 && T.sentados.length >= 8, fora); }

  // ---------- câmera junto do templo de Dioniso e do Odeão (regressão do D-060, etapa 4: só os telhados barravam a câmera) ----------
  { const { SANTUARIO, ODEAO } = await import('../js/mundo/teatro-santuario.js'), Sd = D.footprints.find(f => f.id === 'dionysus');
    // corpo do prédio (paredes e cela), sem a folga dos degraus que o colisor tem: câmera em cima do degrau, fora da parede, não é falha
    const templo = [Sd.x, Sd.z, Sd.width / 2, Sd.depth / 2], odeao = [ODEAO.x, ODEAO.z, ODEAO.lado / 2, ODEAO.lado / 2];
    const casos = [   // Nikos encostado do lado de fora, de costas para o prédio: a câmera, atrás dele, não pode entrar nas paredes
      ['templo, lado norte', T.cx, Sd.z - Sd.depth / 2 - 2.2, Math.PI, templo],
      ['templo, lado leste', SANTUARIO.pontos.templo.p[0], SANTUARIO.pontos.templo.p[1] + 1.5, Math.PI / 2, templo],
      ['Odeão, lado norte', ODEAO.x, ODEAO.z - ODEAO.lado / 2 - 2.2, Math.PI, odeao],
      ['Odeão, lado sul', ODEAO.x, ODEAO.z + ODEAO.lado / 2 + 2.2, 0, odeao]];
    const dentro = [];
    for (const [nome, x, z, face, [bx, bz, hx, hz]] of casos) {
      em(x, z); P.face = face; N().simular(40); const c = N().camera.position, naParede = Math.abs(c.x - bx) < hx && Math.abs(c.z - bz) < hz;
      if (!C.canStand(x, z) || naParede) dentro.push([nome, C.canStand(x, z), +c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)]);
    }
    ok('Teatro: de costas para o templo de Dioniso ou para o Odeão, a câmera não entra nas paredes', dentro.length === 0, dentro); }

  // ---------- personagens ----------
  ok('Teatro: três atores mascarados, aulo, coro de 15 (D-066) e 12 espectadores com corpo inteiro; plateia instanciada', T.atores.length === 3 && T.atores.every(a => a.mascara && a.mascara.visible) && T.aulete && T.coro.length === 15 && T.sentados.length >= 8 && T.plateia.length > 60 && T.publico.length === 3, [T.sentados.length, T.plateia.length]);
  ok('Teatro: Hécuba ajoelhada, Taltíbio com bastão e Andrômaca; o tocador de aulo não usa máscara', T.hecuba.kneel === true && T.taltibio.g.children.some(o => o.geometry && o.geometry.parameters && o.geometry.parameters.height === 2.2) && !T.aulete.mascara.visible);
  { em(T.cx, T.oz + 6); const antes = T.coro.map(f => [f.g.position.x, f.g.position.z]); N().simular(120); const dist = T.coro.map((f, i) => Math.hypot(f.g.position.x - antes[i][0], f.g.position.z - antes[i][1]));
    ok('Teatro: o coro dança em roda em volta do altar', dist.every(d => d > .3) && T.coro.every(f => Math.abs(Math.hypot(f.g.position.x - T.cx, f.g.position.z - (T.oz - .25)) - 2.2) < .05), dist.map(d => +d.toFixed(2))); }
  { em(-60, -30); N().simular(2); const longe = T.coro.every(f => !f.g.visible) && T.publico.every(m => !m.visible); em(T.cx, T.oz + 6); N().simular(2);
    ok('Teatro: longe de Nikos o coro e a plateia não são desenhados; perto, voltam', longe && T.coro.every(f => f.g.visible) && T.publico.every(m => m.visible)); }

  // ---------- cartões, ator que conversa e a peça ----------
  const ct = CARTOES.find(c => c.id === 'teatro'), cp = CARTOES.find(c => c.id === 'peca'), ca = CONVERSAS.find(c => c.id === 't_ator');
  ok('Teatro: cartão da entrada, cartão da peça e o ator que conversa, com os textos do original', ct && cp && ca && ct.regiao === 'Acrópole' && /Dioniso/.test(ct.txt) && /As Troianas/.test(cp.txt) && ca.dados.pages.length === 6 && /Elafebólion/.test(ca.dados.pages[0]));
  ok('Teatro: textos corrigidos (D-067): bancos de madeira na encosta, pouco mais de 100 anos, vários dias de festa',
    /bancos de madeira/.test(ct.txt) && /pouco mais de 100 anos/.test(ct.txt) && !/degraus do morro|menos de 100 anos/.test(ct.txt) && /Vários dias de teatro/.test(ca.dados.pages[0]) && !/Quatro dias/.test(ca.dados.pages.join('')));
  { em(...ca.ponto); N().simular(2); const aviso = $('acao').hidden ? '' : $('acao').textContent; N().interagir(); await sleep(5);
    ok('Teatro: conversar com o ator abre as seis telas e devolve Nikos ao passeio', /Conversar/.test(aviso) && !$('dlg').hidden && /ator/.test($('dWho').textContent) && (fecharTudo(), $('dlg').hidden && !P.locked && Dsc.ouvida('t_ator')), aviso); }
  const roteiro = [];
  { em(cp.x, cp.z); N().simular(2); abrirCartao(cp); for (let i = 0; i < 6 && botoes().some(b => /^Mais/.test(b.textContent)); i++) clicar(/^Mais/);
    ok('Teatro: o cartão da peça oferece "Sentar e assistir à peça"', botoes().some(b => /Sentar e assistir/.test(b.textContent)));
    clicar(/Sentar e assistir/); await sleep(5); N().simular(30);
    const nik = figuraNikos(), c = N().camera.position;
    ok('Teatro: durante a peça a câmera fica parada na arquibancada, acima do chão, e Nikos fica escondido na plateia', T.ativo && P.locked && CAM.fixo && !nik.g.visible && c.y > Hg(c.x, c.z) + 1 && c.z < T.oz - 5, [c.x, c.y, c.z]);
    for (let i = 0; i < 9 && !$('dlg').hidden && !botoes().some(b => /^1\./.test(b.textContent)); i++) {
      roteiro.push([$('dRole').textContent, $('dWho').textContent, T.atores.map(a => a.gesture).join('')]); clicar(/^Continuar/); await sleep(3); }
    const falas = roteiro.map(r => r[1]);
    ok('Teatro: a peça tem 8 telas, na ordem do original, e quem fala faz o gesto (Hécuba, Taltíbio, Andrômaca)',
      roteiro.length === 8 && falas[0] === 'A peça vai começar' && falas[1] === 'Hécuba' && falas[3] === 'Taltíbio' && falas[5] === 'Andrômaca' && roteiro[1][2] === '100' && roteiro[3][2] === '010' && roteiro[5][2] === '001' && roteiro[0][2] === '000', roteiro);
    const alt = botoes().map(b => b.textContent);
    ok('Teatro: a pergunta final do original (três alternativas, só uma resposta)', alt.length === 3 && /Homens com máscaras/.test(alt.join('|')) && /mulheres troianas/.test($('dTxt').textContent), alt);
    clicar(/Atrizes mulheres/); await sleep(5);
    ok('Teatro: errar mostra a resposta certa e a explicação; o botão devolve Nikos', /Homens com máscaras/.test($('dTxt').textContent) && /todos os atores/.test($('dTxt').textContent) && botoes().length === 1);
    clicar(/Levantar e voltar a passear/); await sleep(5); N().simular(40);
    ok('Teatro: ao fim, câmera solta, Nikos visível ao lado da orquestra, em chão livre, e a peça fica registrada', !T.ativo && !P.locked && !CAM.fixo && nik.g.visible && Math.hypot(P.x - T.saida[0], P.z - T.saida[1]) < .5 && C.canStand(P.x, P.z) && Dsc.feito('peca') && T.atores.every(a => a.gesture === 0), [P.x, P.z]); }
  { abrirCartao(cp); for (let i = 0; i < 6 && botoes().some(b => /^Mais/.test(b.textContent)); i++) clicar(/^Mais/); clicar(/Sentar e assistir/); await sleep(5); fecharTudo(); await sleep(5);
    ok('Teatro: dá para assistir de novo (a ação não trava)', !T.ativo && !P.locked && !CAM.fixo, [T.ativo, P.locked]); }

  // ---------- D-059: vida da Acrópole, do teatro e da Ágora (pessoas novas não ocupam pontos de interação nem caminhos) ----------
  { const { VIDA_ACRO } = await import('../js/mundo/acropole-vida.js'), { VIDA_TEATRO } = await import('../js/mundo/teatro-vida.js');
    const { MULTIDAO } = await import('../js/mundo/agora-multidao.js'), { PASSANTES } = await import('../js/mundo/agora-passantes.js'), { FIGURAS } = await import('../js/personagens/figura.js');
    ok('D-059: lamparinas do Nikos 1.0 (7 na Acrópole, 2 no teatro), canteiro do Erecteion (4), sacrifício no altar (5), 2 visitantes, 2 vendedores no teatro',
      VIDA_ACRO.lamparinas === 7 && VIDA_TEATRO.lamparinas === 2 && VIDA_ACRO.pedreiros.length === 4 && VIDA_ACRO.altar.length === 5 && VIDA_ACRO.visitantes.length === 2 && VIDA_TEATRO.vendedores.length === 2);
    const pts = [...CARTOES.map(c => [c.id, c.x, c.z, c.r]), ...CONVERSAS.map(c => [c.id, c.ponto[0], c.ponto[1], 2.4])];
    const novas = [...MULTIDAO.pessoas, ...VIDA_ACRO.pedreiros, ...VIDA_TEATRO.vendedores];
    const perto = novas.filter(f => pts.some(p => Math.hypot(p[1] - f.x, p[2] - f.z) < p[3] + 1.2)).map(f => [f.x.toFixed(1), f.z.toFixed(1)]);
    ok('D-059: nenhuma pessoa nova fica a menos de 1,2 u do alcance de um cartão ou conversa', perto.length === 0, perto);
    const area = VIDA_ACRO.altar.every(f => !C.COLLIDERS.some(c => c.tag === 'npc' && Math.hypot(c.cx - f.x, c.cz - f.z) < .05));
    ok('D-059: o sacrifício no Grande Altar não põe colisor na área ritual', area);
    const v = new THREE.Vector3(), povo = new Set([...window.__nikos2.POVO.parados, ...window.__nikos2.POVO.andando.map(w => w.f)]), daPraca = PASSANTES.lista.filter(w => !povo.has(w.f) && !w.perto) /* sem a gente dos bairros (D-190), o pastor (D-199) e os dez das ruas vizinhas (D-205) */, andam = new Set(PASSANTES.lista.map(w => w.f)), parados = FIGURAS.filter(f => { if (povo.has(f)) return false; f.g.getWorldPosition(v); return !andam.has(f) && v.x > -80 && v.x < 10 && v.z > -62 && v.z < 18; }).length;
    const naAgora = parados + daPraca.length;   // quem anda conta inteiro (às vezes sai da caixa da praça pelas vias)
    ok('D-059: Ágora com pelo menos 190 pessoas (antes do D-059: 118, 73 paradas e 45 andando), 55 delas andando (mais 10 nas ruas vizinhas)', naAgora >= 190 && MULTIDAO.pessoas.length >= 45 && daPraca.length === 55 && PASSANTES.lista.filter(w => w.espalha && w.rota).length === 10, [naAgora, MULTIDAO.pessoas.length, daPraca.length]);
    const presos = new Set(); for (let k = 0; k < 20; k++) { N().simular(60); PASSANTES.lista.forEach((w, i) => { const c = !w.seguir && C.solidHit(w.x, w.z, .01); if (c && c.t !== 'c') presos.add(i + ':' + c.tag); }); }   // paredes e prédios (pessoas e colunas redondas não contam: os passantes desviam pela linha livre, como antes)
    ok('D-059: quem anda pela ágora (vias principais incluídas) nunca entra em muro ou prédio', presos.size === 0, [...presos]); }

  ok('Sem erro de JavaScript', errosJS.length === 0, errosJS);
  // ---------- D-120: santuário de Asclépio, a oeste do teatro ----------
  { const c = CARTOES.find(o => o.id === 'asclepio'), { ASCLEPIO: A } = await import('../js/mundo/asclepio.js');
    const anda = (x0, z0, x1, z1) => { em(x0, z0); const n = 60; for (let i = 0; i < n; i++) C.tryMove(P, (x1 - x0) / n, (z1 - z0) / n); return Math.hypot(P.x - x1, P.z - z1) < .1; };
    ok('D-120: entra-se a pé pelo portão sul e o caminho da rua ao teatro continua livre', anda(49, 138, 49, 129.4) && anda(42, 138, 66, 138));
    ok('D-120: muro, templo, altar e fonte são sólidos', !anda(43, 126, 47, 126) && !anda(58, 135, 58, 131) && !C.canStand(51.5, 126.2) && !C.canStand(...A.altar) && !C.canStand(61.6, 119.6));
    ok('D-120: onze pessoas e cartão com hipótese e fonte', Object.keys(A.pessoas).length === 11 && /\(P\)/.test(c.txt) && /IG II³ 4, 665/.test(c.txt) && CARTOES.every(o => o === c || Math.hypot(o.x - c.x, o.z - c.z) > o.r + c.r));
    em(c.x, c.z); N().interagir(); await sleep(5); ok('D-120: o cartão abre e fica registrado', !$('dlg').hidden && Dsc.lido('asclepio')); fecharTudo(); await sleep(5); N().simular(3);
    const f = A.pessoas.velho; em(f.x, f.z + 1.6); N().interagir(); await sleep(5); ok('D-120: o velho fala da peste e a fala fecha', /peste/.test($('dlg').textContent) && !$('dlg').hidden); fecharTudo(); await sleep(5); N().simular(3); }
  // ---------- D-121: Colina das Musas, muralha e trilha ----------
  { const { TRILHA, musasAlt } = await import('../js/mundo/musas-relevo.js'), { pointInPoly } = await import('../js/util.js');
    const vai = T => { em(T[0][0], T[0][1]); for (const [x, z] of T.slice(1)) { for (let n = 0; n < 400 && Math.hypot(x - P.x, z - P.z) > .15; n++) { const l = Math.hypot(x - P.x, z - P.z), k = Math.min(.1, l); C.tryMove(P, (x - P.x) / l * k, (z - P.z) / l * k); } if (Math.hypot(x - P.x, z - P.z) > .3) return false; } return true; };
    ok('D-121: Nikos sobe e desce a trilha inteira a pé', vai(TRILHA) && vai(TRILHA.slice().reverse()));
    let cume = 0, casas = 0, pnyx = 0; for (let x = -116; x <= -44; x++) for (let z = 102; z <= 196; z++) { const h = Hg(x, z), d = Math.abs(musasAlt(x, z, 0)); cume = Math.max(cume, h); if (d > .01 && D.urban_blocks.some(b => pointInPoly(x, z, b.polygon))) casas++; if (d > .01 && ((x + 110) / 33) ** 2 + ((z - 80) / 46) ** 2 < 1) pnyx++; }
    ok('D-121: cume perto de 20, abaixo da Acrópole; nenhuma casa nem a Pnyx mudam de chão', cume > 19 && cume < 21 && casas === 0 && pnyx === 0, [cume, casas, pnyx]);
    ok('D-121: a encosta continua fora da muralha e a muralha segue fechada', Hg(-78, 172) > 5 && [-100, -90, -80, -70, -60].every(x => { const z = 180 + (x + 35) / 3; return !C.canStand(x, z); })); }
  removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  R.falhas = R.passos.filter(p => !p.ok); R.resumo = (R.passos.length - R.falhas.length) + ' de ' + R.passos.length + ' passaram';
  return R;
}
