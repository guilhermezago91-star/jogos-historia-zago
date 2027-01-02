// Teste de fumaça do protótipo modular. Roda dentro da página aberta com #teste:
//   const t = await import('/jogos/nikos-2/tests/fumaca.js?' + Date.now()); await t.rodar();
// Simula as teclas seguradas (W/A/D) quadro a quadro com __nikos2.simular (funciona mesmo com a aba oculta).
// Na casa, Nikos anda de verdade da rua até a cozinha. Depois de Héstia, o teste usa "Mostrar o caminho" (C)
// para chegar perto de cada destino e anda os últimos metros: Atena (Acrópole, Partenon, olival), Hermes (hermas,
// mercado) e a volta ao avô.

const N = () => window.__nikos2;
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const local = (lx, lz) => [N().CASA.x + lx, N().CASA.z + lz];

function soltarTeclas() { const k = N().teclas; ['w', 'a', 'd', 's', 'shift'].forEach(x => { k[x] = false; }); }
function ang(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

// anda até (x,z) só com W e A/D; registra problemas de câmera a cada quadro
function andarAte(x, z, raio, cam, maxQ = 1200) {
  const { P, teclas } = N();
  for (let q = 0; q < maxQ; q++) {
    const d = Math.hypot(x - P.x, z - P.z); if (d < raio) { soltarTeclas(); return { ok: true, q }; }
    const quer = Math.atan2(x - P.x, z - P.z), dif = ang(quer - P.face);
    teclas.a = dif > 0.08; teclas.d = dif < -0.08; teclas.w = Math.abs(dif) < 0.6;
    const antes = N().CAM.dcur;
    N().simular(1);
    vigiarCamera(cam, antes);
  }
  soltarTeclas(); return { ok: false, P: [P.x, P.z] };
}
function vigiarCamera(cam, dAntes) {
  const c = N().camera.position, C = N().colisao;
  cam.quadros++;
  const parede = C.solidHit(c.x, c.z, 0.05);
  if (parede && c.y < N().P.y + 3.2 && (parede.y1 === undefined || c.y <= parede.y1)) {
    cam.dentroDeParede++;
    if (!cam.parede) cam.parede = { tag: parede.tag, camera: c.toArray(), jogador: [N().P.x, N().P.y, N().P.z] };
  }
  if (c.y < N().Hg(c.x, c.z) + 0.45) cam.abaixoDoChao++;
  const salto = dAntes - N().CAM.dcur; // aproximação num quadro
  if (salto > cam.maiorSalto) { cam.maiorSalto = salto; cam.onde = { P: [N().P.x - N().CASA.x, N().P.z - N().CASA.z].map(v => +v.toFixed(2)), de: +dAntes.toFixed(2), para: +N().CAM.dcur.toFixed(2), livre: +N().CAM.allowed.toFixed(2), foco: !!N().CAM.foco }; }
}
const principal = () => { const b = $('dBtns').querySelector('[data-main]') || $('dBtns').firstChild; b.click(); };
const botao = txt => [...$('dBtns').querySelectorAll('button')].find(b => b.textContent.includes(txt));
// clica a alternativa certa e depois Continuar
const responder = txt => { const b = botao(txt); if (!b) throw new Error('sem botão: ' + txt + ' em ' + $('dBtns').textContent); b.click(); principal(); };

// D-158: carpintaria da praça das Oficinas — entrar, circular, sair, câmera, barreiras, rotas das pessoas e fases do dia
export async function testarCarpintaria() {
  const { P, CAM, colisao: C, carpintaria: K } = N(), { MOV } = await import('../js/config.js'), { prenderHora } = await import('../js/mundo/ceu.js');
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, v = MOV.ANDAR, r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info });
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Carpintaria: modelo carregado', K.pronto && !K.falhou);
  const livre = f => f.rota.slice(1).every((b, i) => { const a = f.rota[i]; for (let k = 0; k <= 1; k += .05) if (C.solidHit(...K.mundo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), .2)) return false; return true; });
  ok('Carpintaria: ajudante e carregador não atravessam nada no caminho', livre(K.ajudante) && livre(K.carregador));
  ok('Carpintaria: paredes, muros, bancada e estante barram', [[0, 2.5], [-3.3, 0], [3.3, 0], [1.5, -3.3], [.6, -1.45], [1.1, 1.26]].every(p => C.solidHit(...K.mundo(...p), .1)));
  const cam = { quadros: 0, dentroDeParede: 0, abaixoDoChao: 0, maiorSalto: 0 };
  try {
    MOV.ANDAR = 4.45;
    const vistas = {};
    for (const [h, nome] of [[-1, 'amanhecer'], [0, 'dia'], [1, 'entardecer'], [2, 'noite']]) {
      [P.x, P.z] = K.mundo(-1.5, -7); P.face = 0; P.y = C.groundY(P.x, P.z); CAM.snap = true; prenderHora(h); N().simular(3);
      const gente = [K.mestre, K.ajudante, K.carregador].map(f => f.g.visible);
      const ida = [[-1.5, -4.2], [-1.45, -1.2]].map(p => andarAte(...K.mundo(...p), .3, cam).ok), dentro = [P.x, P.z];
      const volta = [[-1.5, -2.6], [-1.5, -6]].map(p => andarAte(...K.mundo(...p), .4, cam).ok);
      vistas[nome] = { fase: K.fase, gente, ida, volta, dentro };
    }
    const n = Object.entries(vistas);
    ok('Carpintaria: Nikos entra pela porta e sai, nas quatro horas do dia', n.every(([, x]) => [...x.ida, ...x.volta].every(Boolean)), vistas);
    ok('Carpintaria: três pessoas de manhã e de dia, duas à tarde, ninguém à noite', n.every(([k, x]) => x.fase === k) && n.map(([, x]) => x.gente.filter(Boolean).length).join() === '3,3,2,0', vistas);
    ok('Carpintaria: a câmera não entra em parede nem no chão e não salta', cam.dentroDeParede === 0 && cam.abaixoDoChao === 0 && cam.maiorSalto <= 1.5, cam);
  } finally { MOV.ANDAR = v; prenderHora(null); Object.assign(P, antes); CAM.snap = true; N().simular(2); }
  return r;
}

// D-159: curtume na beira do Ilisso — entrar, circular, sair, câmera, barreiras, caminho da água e fases do dia
export async function testarCurtume() {
  const { P, CAM, colisao: C, curtume: K } = N(), { MOV } = await import('../js/config.js'), { prenderHora } = await import('../js/mundo/ceu.js');
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, v = MOV.ANDAR, r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info });
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Curtume: modelo carregado', K.pronto && !K.falhou);
  const f = K.aguadeiro, preso = [];
  f.rota.slice(1).forEach((b, i) => { const a = f.rota[i]; for (let k = 0; k <= 1; k += .04) { const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], c = C.solidHit(...K.mundo(...q), .2); if (c && c.tag !== 'curtume:gente') preso.push(q); } });
  ok('Curtume: o caminho da água, do rio ao tanque, está livre', preso.length === 0, preso);
  ok('Curtume: muro, abrigo, mesa, tanque, armação e árvore barram', [[1.5, -2.3], [3.3, 0], [-3.3, -1.5], [1, 2.3], [-2, 2.36], [-3.36, 1], [-2, 0], [1.5, -1.36], [1.9, 0], [2.5, 1.55]].every(p => C.solidHit(...K.mundo(...p), .1)));
  const cam = { quadros: 0, dentroDeParede: 0, abaixoDoChao: 0, maiorSalto: 0 };
  try {
    MOV.ANDAR = 4.45;
    const vistas = {};
    for (const [h, nome] of [[-1, 'amanhecer'], [0, 'dia'], [1, 'entardecer'], [2, 'noite']]) {
      [P.x, P.z] = K.mundo(-.8, -6); P.face = .25 * Math.PI; P.y = C.groundY(P.x, P.z); CAM.snap = true; prenderHora(h); N().simular(3);
      const gente = [K.raspador, K.secador, K.aguadeiro].map(q => q.g.visible);
      const ida = [[-.8, -3.4], [-.4, -1.3], [.15, .3], [.7, .95]].map(p => andarAte(...K.mundo(...p), .3, cam).ok);
      const volta = [[.15, .3], [-.4, -1.3], [-.8, -3], [-.8, -6]].map(p => andarAte(...K.mundo(...p), .35, cam).ok);
      vistas[nome] = { fase: K.fase, gente, ida, volta };
    }
    const n = Object.entries(vistas);
    ok('Curtume: Nikos entra, chega à esteira e sai, nas quatro horas do dia', n.every(([, x]) => [...x.ida, ...x.volta].every(Boolean)), vistas);
    ok('Curtume: três pessoas até a tarde e ninguém à noite', n.every(([k, x]) => x.fase === k) && n.map(([, x]) => x.gente.filter(Boolean).length).join() === '3,3,3,0', vistas);
    ok('Curtume: a câmera não entra em parede nem no chão e não salta', cam.dentroDeParede === 0 && cam.abaixoDoChao === 0 && cam.maiorSalto <= 1.5, cam);
  } finally { MOV.ANDAR = v; prenderHora(null); Object.assign(P, antes); CAM.snap = true; N().simular(2); }
  return r;
}

// D-160: pátio de cargas ao lado da estalagem — caminhos livres, barreiras, volta do burro, entrar e sair, câmera e fases do dia
const presosNaRota = (K, f, tag, raio = .2) => { const C = N().colisao, preso = []; f.rota.slice(1).forEach((b, i) => { const a = f.rota[i]; for (let k = 0; k <= 1; k += .04) { const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], c = C.solidHit(...K.mundo(...q), raio); if (c && c.tag !== tag) preso.push([...q.map(n => +n.toFixed(2)), c.tag]); } }); return preso; };
// visita de um lugar do Lote 01 nas quatro horas do dia; devolve o que Nikos conseguiu, quem estava lá e a câmera
async function visitarLugar(K, gente, inicio, face, ida, volta, passeio = []) {   // passeio: volta longa feita só de dia (o que há nela não muda com a hora)
  const { P, CAM, colisao: C } = N(), { MOV } = await import('../js/config.js'), { prenderHora } = await import('../js/mundo/ceu.js');
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, v = MOV.ANDAR, cam = { quadros: 0, dentroDeParede: 0, abaixoDoChao: 0, maiorSalto: 0 }, vistas = {};
  try {
    MOV.ANDAR = 4.45;
    for (const [h, nome] of [[-1, 'amanhecer'], [0, 'dia'], [1, 'entardecer'], [2, 'noite']]) {
      [P.x, P.z] = K.mundo(...inicio); P.face = face; P.y = C.groundY(P.x, P.z); CAM.snap = true; if (K.estacionar) K.estacionar(); prenderHora(h); N().simular(3);
      const g = gente.map(f => f.g.visible), a = ida.map(p => andarAte(...K.mundo(...p), .3, cam).ok), alto = P.y, b = (h === 0 ? [...passeio, ...volta] : volta).map(p => andarAte(...K.mundo(...p), .35, cam).ok);
      vistas[nome] = { fase: K.fase, gente: g.filter(Boolean).length, ida: a, volta: b, alto };
    }
  } finally { MOV.ANDAR = v; prenderHora(null); Object.assign(P, antes); CAM.snap = true; N().simular(2); }
  const n = Object.entries(vistas);
  return { vistas, cam, andou: n.every(([, x]) => [...x.ida, ...x.volta].every(Boolean)), gente: n.every(([k, x]) => x.fase === k) && n.map(([, x]) => x.gente).join(), camera: cam.dentroDeParede === 0 && cam.abaixoDoChao === 0 && cam.maiorSalto <= 1.5 };
}
export async function testarCantaria() {
  const { colisao: C, cantaria: K } = N(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info });
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Cantaria: modelo carregado', K.pronto && !K.falhou);
  const preso = presosNaRota(K, K.ajudante, 'cantaria:gente'); ok('Cantaria: o caminho do ajudante, do estoque ao corte, está livre', preso.length === 0, preso);
  ok('Cantaria: paredes, muretas, blocos, bancada, esteios e oliveira barram', [[-2, 1.86], [2, 1.86], [2.86, 0], [-2.8, 0], [-2, -1.8], [-2, 1], [-2.2, -.7], [1.7, -.7], [1.7, 1.35], [-1, -1.85], [.5, -1.85], [-4.05, 1.35]].every(p => C.solidHit(...K.mundo(...p), .05)));
  const v = await visitarLugar(K, [K.mestre, K.ajudante], [-.25, -6], -.609 + Math.PI, [[-.25, -3.2], [-.25, -1], [-.1, .75]], [[-.25, -1], [-.25, -3.2], [-.25, -6]]);
  ok('Cantaria: Nikos entra pelo caminho do meio e sai, nas quatro horas do dia', v.andou, v.vistas);
  ok('Cantaria: dois canteiros até a tarde e ninguém à noite', v.gente === '2,2,2,0', v.vistas);
  ok('Cantaria: a câmera não entra em parede nem no chão e não salta', v.camera, v.cam);
  return r;
}
export async function testarEira() {
  const { colisao: C, eira: K } = N(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info });
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Eira: modelo carregado', K.pronto && !K.falhou);
  const preso = presosNaRota(K, K.carregador, 'eira:gente'); ok('Eira: o caminho do carregador até a escada está livre', preso.length === 0, preso);
  ok('Eira: depósito, escada, talhas, feixes, cestos, cerca e oliveira barram', [[3, 0], [2.8, -2.4], [4.3, -2.32], [1.42, -1.98], [1.02, -2.5], [-3.05, 2.98], [-3.62, -2.72], [-5.05, 1.85], [.95, 3.35]].every(p => C.solidHit(...K.mundo(...p), .05)));
  const fora = [], chao = N().Hg; for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2, y = C.groundY(...K.mundo(-1.5 + 2.85 * Math.cos(q), 2.85 * Math.sin(q))); if (y < .2 || y > .32) fora.push([i, y]); }
  ok('Eira: as pedras do anel sustentam os pés em toda a volta', fora.length === 0 && Math.abs(C.groundY(...K.mundo(-1.5, 0)) - chao(...K.mundo(-1.5, 0))) < .02, fora);
  const v = await visitarLugar(K, [K.batedor, K.peneirador, K.carregador], [-1, -7], -.2236 + Math.PI, [[-.6, -4.8], [-.5, -1.6], [.1, .4]], [[-.5, -1.6], [-.6, -4.8], [-1, -7]]);
  ok('Eira: Nikos passa por cima do anel, anda no piso e sai, nas quatro horas do dia', v.andou, v.vistas);
  ok('Eira: três lavradores até a tarde e ninguém à noite', v.gente === '3,3,3,0', v.vistas);
  ok('Eira: a câmera não entra em parede nem no chão e não salta', v.camera, v.cam);
  const T = (await import('../js/mundo/planta.js')).D.rural_plots.find(p => p.id === 'trigal'); ok('Eira: o conjunto cabe no campo de trigo da Planta C', [[-4.5, -3], [4.5, -3], [-4.5, 3], [4.5, 3]].every(p => { const [x, z] = K.mundo(...p); return Math.abs(x - T.x) <= T.w / 2 && Math.abs(z - T.z) <= T.h / 2; }));
  return r;
}
// D-163: sítio de família — cômodos, barreiras, caminhos das pessoas, viagem da carroça, conversas e as quatro horas do dia
export async function testarSitio() {
  const { P, colisao: C, sitio: K } = N(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info }), { prenderHora } = await import('../js/mundo/ceu.js');
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Sítio: modelo carregado', K.pronto && !K.falhou);
  const preso = [...presosNaRota(K, K.sira, 'sitio:gente'), ...presosNaRota(K, K.licon, 'sitio:gente').filter(q => q[2] !== 'sitio:carro')]; ok('Sítio: os caminhos de quem mói e de quem carrega estão livres', preso.length === 0, preso);
  const trava = []; for (const [nome, linha] of [['ida', K.ida], ['volta', K.volta]]) linha.forEach(([x, z], i) => { const c = C.solidHit(x, z, .9); if ((c && !c.tag.startsWith('sitio:')) || C.groundY(x, z) > 6) trava.push([nome, i, +x.toFixed(1), +z.toFixed(1), c && c.tag]); }); ok('Sítio: a carroça tem caminho livre até perto do portão norte e na volta', trava.length === 0, trava.slice(0, 12));
  ok('Sítio: paredes, curral, móveis, lareira, moinho, poço, tanque, cerca, videiras e oliveiras barram', [[0, 4.9], [5.9, 0], [4, -4.9], [2.74, 0], [4, 1.7], [-2.45, 3], [-5.9, 0], [-4.5, -1.3], [-3, -3], [-2, -3.3], [.3, 4.1], [-5.1, 0], [8.6, .7], [10.7, .7], [16.1, 0], [12, 3], [13, -7.2], [4.7, -4.2]].every(p => C.solidHit(...K.mundo(...p), .05)) && C.solidHit(198, -166.5, .05));
  const v = await visitarLugar(K, [K.dono, K.sira, K.licon], [-.45, -12], Math.PI, [[-.45, -7], [-.42, -4], [-.42, -1], [-.8, 3], [-.4, .9], [1.85, .9], [1.85, 3.1], [1.85, .9], [1.7, -1.8], [4, -1.8]], [[1.7, -1.8], [-.4, 1], [-2.6, 1.02], [-4.35, 1.02], [-4.35, 3.15], [-6.75, 3.2], [-6.75, -6.5], [-.45, -12]]);
  ok('Sítio: Nikos entra pelo portão, visita cozinha, quartos, moagem e depósito e sai pela porta da carga, nas quatro horas do dia', v.andou, v.vistas);
  ok('Sítio: três pessoas até a tarde e ninguém à noite', v.gente === '3,3,3,0', v.vistas);
  ok('Sítio: a câmera não entra em parede nem no chão e não salta', v.camera, v.cam);
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, falas = [], I = await import('../js/sistemas/interacao.js'), Dsc = await import('../js/sistemas/descobertas.js'), ouvidas = Dsc.exportarDescobertas();
  try {
    [P.x, P.z] = K.mundo(-.4, -8); P.y = C.groundY(P.x, P.z); K.estacionar(); prenderHora(0); N().simular(5);
    for (const c of K.conversas) { [P.x, P.z] = [c.f.x + (c.id === 's_dono' ? -1 : 1), c.f.z]; P.y = C.groundY(P.x, P.z); N().simular(2); const a = I.acaoAtual(), id = a && a.id; let telas = 0;
      if (id) { N().interagir(); const quem = document.getElementById('dWho').textContent; while (P.locked && telas < 9) { document.querySelector('#dBtns button').click(); telas++; await sleep(5); } falas.push([c.id, id, quem === c.dados.who, telas, c.dados.pages.length]); N().simular(2); } else falas.push([c.id, null]); }
    ok('Sítio: dá para conversar com o dono, com a trabalhadora escravizada e com o transportador', falas.length === 3 && falas.every(q => q[1] === 'conversa:' + q[0] && q[2] && q[3] === q[4]) && !P.locked, falas);
    // Nikos acompanha a carroça: carrega, vai, descarrega perto do portão, volta e estaciona
    [P.x, P.z] = K.mundo(-6.7, 7); N().simular(5); const passou = new Set(); let quadros = 0, portao = null;
    while (quadros < 9000 && !(passou.has('volta') && (K.viagem === 'carga' || K.viagem === 'descanso'))) { if (K.viagem !== 'carga' && K.viagem !== 'chamando') { const q = K.carro; P.x = q.x - Math.sin(q.r) * 5; P.z = q.z - Math.cos(q.r) * 5; P.y = C.groundY(P.x, P.z); } N().simular(1, .1); quadros++; passou.add(K.viagem); if (K.viagem === 'portao') portao = [+K.carro.hx.toFixed(1), +K.carro.hz.toFixed(1)]; if (quadros % 400 === 0) await sleep(0); }
    ok('Sítio: a carroça sai carregada, chega perto do portão norte, volta vazia e estaciona', ['carga', 'chamando', 'ida', 'portao', 'volta'].every(q => passou.has(q)) && portao && Math.hypot(portao[0] - 3, portao[1] + 169) < 22, { passou: [...passou], portao, segundos: quadros / 10 });
  } finally { Dsc.importarDescobertas(ouvidas); prenderHora(null); Object.assign(P, antes); N().simular(5); }   // as conversas do teste não ficam no caderno
  return r;
}
// D-164: vinhas com lagar e casa do azeite. As duas partes não dependem uma da outra e podem rodar em janelas separadas.
export async function testarVinhas(partes = ['vinhas', 'azeite']) {
  const faz = q => partes.includes(q);
  const { P, colisao: C, vinhas: V, azeite: Z } = N(), { LOC } = await import('../js/mundo/planta.js'), t0 = performance.now(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info, s: Math.round((performance.now() - t0) / 1000) }), { prenderHora } = await import('../js/mundo/ceu.js');
  const chegou = K => K.pronto || K.falhou; for (let i = 0; i < 200 && !(chegou(V) && chegou(Z)); i++) await sleep(50);
  ok('Vinhas e azeite: modelos carregados', V.pronto && Z.pronto && !V.falhou && !Z.falhou); if (!V.pronto || !Z.pronto) return r;
  const g = V.gente, a = Z.gente, preso = presosNaRota(V, g.filine, 'vinhas:gente'); ok('Vinhas: o caminho de quem colhe, da fileira ao cesto, está livre', preso.length === 0, preso);
  const barra = (K, L) => L.filter(p => !C.solidHit(...K.mundo(...p), .05)), solto = [
    barra(V, [[3, 3.9], [-5.9, 2], [-.14, 2], [-5.8, -2], [-5, -3.8], [4, -3.8], [5.8, -2], [-3.4, 1.9], [-2.55, .4], [-5.1, -2.5], [2.1, 3], [3.7, -2.9], [-20, -1], [-20, 14.5], [18, 8.4], [-24, -7.3], [-12.2, 5], [10.2, 12], [2.05, 1]]),
    barra(Z, [[0, 3.6], [4.9, 1], [-4.9, 1], [-3.5, .9], [-4.8, -2], [-3, -3.5], [3, -3.5], [-2.7, -2], [-.5, .55], [1.1, .55], [2.5, -1.7], [3.7, -3], [2, 3], [-1.5, 3], [-20, 8.75], [-7.8, 4], [-7.8, -8]])];
  ok('Vinhas e azeite: paredes, muros, tanque, vasos, videiras, esmagador, prensa e bacias barram', !solto.flat().length, solto);
  if (faz('vinhas')) {
    const v = await visitarLugar(V, Object.values(g), [-1.5, -10], Math.PI, [[-1.9, -5.2], [-1.9, -2.6], [-3.9, -.4], [-1.4, -.4], [1.1, -2.2], [1.6, 1.75], [4.2, 1.85], [3, 0], [6.9, -.2]], [[1.4, -1.6], [1.4, -5.6]], [[1.4, -1.6], [1.4, -5.6], [-7, -5], [-11, 0], [-13.6, 0], [-13.6, -2.2], [-20, -2.2], [-13.6, -2.2], [-13.6, 0], [-9.5, -1], [-7, -6], [1.4, -5.6]]);
    ok('Vinhas: Nikos entra no lagar, passa pelos vasos, anda entre as videiras e volta, nas quatro horas do dia', v.andou, v.vistas);
    ok('Vinhas: quatro pessoas até a tarde e ninguém à noite', v.gente === '4,4,4,0', v.vistas); ok('Vinhas: a câmera não entra em parede nem no chão e não salta', v.camera, v.cam);
  }
  if (faz('azeite')) {
    const z = await visitarLugar(Z, Object.values(a), [0, -9], Math.PI, [[.1, -4.4], [.15, -2.2], [-.3, -.85], [-1.72, 0], [-1.7, 2.1], [-2.95, 2.1]], [[-1.7, 2.1], [.6, 1.9], [-1.7, 1.9], [-1.72, 0], [-.3, -.85], [.15, -2.2], [.1, -4.4]], [[-1.7, 2.1], [-1.72, 0], [-.3, -.85], [.15, -2.2], [.1, -4.4], [-6, -5.6], [-6.6, -1.8], [-9.6, -1.8], [-6.6, -1.8], [-5, -6], [.1, -4.4], [.15, -2.2], [-.3, -.85], [-1.72, 0]]);
    ok('Azeite: Nikos entra, passa pela prensa, vai ao depósito e ao olival e volta, nas quatro horas do dia', z.andou, z.vistas);
    ok('Azeite: cinco pessoas até a tarde e ninguém à noite', z.gente === '5,5,5,0', z.vistas); ok('Azeite: a câmera não entra em parede nem no chão e não salta', z.camera, z.cam);
  }
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, falas = [], I = await import('../js/sistemas/interacao.js'), Dsc = await import('../js/sistemas/descobertas.js'), ouvidas = Dsc.exportarDescobertas();
  try {
    prenderHora(0);
    for (const [K, id, x, y] of [[V, 'dicon', .6, -1.9], [V, 'manes', -3.4, .2], [V, 'filine'], [Z, 'timon', .9, -5.8], [Z, 'gelon', .15, -2.1], [Z, 'trata', .95, -2.7]].filter(q => faz(q[0] === V ? 'vinhas' : 'azeite'))) {
      const c = K.conversas.find(q => q.id === 'v_' + id), ir = () => { [P.x, P.z] = id === 'filine' ? [c.f.x + 1, c.f.z] : K.mundo(x, y); P.y = C.groundY(P.x, P.z); }; [P.x, P.z] = K.mundo(0, -9); N().simular(3); ir(); N().simular(2);
      const q = I.acaoAtual(), qual = q && q.id; let telas = 0; if (!qual) { falas.push([id, null]); continue; }
      N().interagir(); const quem = document.getElementById('dWho').textContent; while (P.locked && telas < 9) { document.querySelector('#dBtns button').click(); telas++; await sleep(5); }
      falas.push([id, qual === 'conversa:v_' + id && quem === c.dados.who && telas === c.dados.pages.length, qual]); N().simular(2);
    }
    ok('Vinhas e azeite: dá para conversar com as pessoas do lugar', falas.length === 3 * partes.length && falas.every(q => q[1] === true) && !P.locked, falas);
    ok('Olival: o agricultor da missão de Atena continua com caminho livre', C.canStand(LOC.olives.x + 12, LOC.olives.z + 16.5) && C.canStand(LOC.olives.x + 12, LOC.olives.z + 19));
  } finally { Dsc.importarDescobertas(ouvidas); prenderHora(null); Object.assign(P, antes); N().simular(5); }   // as conversas do teste não ficam no caderno
  return r;
}
export async function testarPatio() {
  const { P, CAM, colisao: C, patio: K } = N(), { MOV } = await import('../js/config.js'), { prenderHora } = await import('../js/mundo/ceu.js');
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, v = MOV.ANDAR, r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info });
  for (let i = 0; i < 200 && !K.pronto && !K.falhou; i++) await sleep(50);
  ok('Pátio de cargas: modelo e burro carregados', K.pronto && !K.falhou);
  const preso = [], ver = (R, raio, fechada) => R.forEach((b, i) => { if (!i && !fechada) return; const a = R[(i || R.length) - 1]; for (let k = 0; k <= 1; k += .04) { const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], c = C.solidHit(...K.mundo(...q), raio); if (c && c.tag !== 'patio-cargas:gente') preso.push([...q.map(n => +n.toFixed(1)), c.tag]); } });
  ver(K.rota, .3, true); ver(K.ajudante.rota, .2); ver(K.estalajadeiro.rota, .2);
  ok('Pátio de cargas: os caminhos do burro, do ajudante e do estalajadeiro estão livres', preso.length === 0, preso.slice(0, 12));
  ok('Pátio de cargas: muros, depósito, cocho, estacas, carroça e cargas barram', [[-2, -3.8], [-4.8, -2], [3.5, 3.8], [-2, 3.86], [-4.86, 2.5], [-4.1, -.7], [-2.8, -2.2], [.8, -2.7], [-1, -2.75], [-1.42, 1.11], [-3.4, 3.4], [4.5, 1.6]].every(p => C.solidHit(...K.mundo(...p), .1)));
  const cam = { quadros: 0, dentroDeParede: 0, abaixoDoChao: 0, maiorSalto: 0 };
  try {
    MOV.ANDAR = 4.45;
    const vistas = {};
    for (const [h, nome] of [[-1, 'amanhecer'], [0, 'dia'], [1, 'entardecer'], [2, 'noite']]) {
      [P.x, P.z] = K.mundo(3.4, -8); P.face = -.81 + Math.PI; P.y = C.groundY(P.x, P.z); CAM.snap = true; prenderHora(h); N().simular(3);
      const gente = [K.condutor, K.ajudante, K.estalajadeiro].map(q => q.g.visible);
      const ida = [[3.4, -5], [3.3, -1.5], [2.95, .9], [-.4, 2.1], [-2.6, 1.9]].map(p => andarAte(...K.mundo(...p), .35, cam).ok);
      const volta = [[-.4, 2.1], [2.95, .9], [3.3, -1.5], [3.4, -5], [3.4, -8]].map(p => andarAte(...K.mundo(...p), .35, cam).ok);
      vistas[nome] = { fase: K.fase, gente, ida, volta, burro: K.burro.visible };
    }
    const n = Object.entries(vistas);
    ok('Pátio de cargas: Nikos entra, anda no depósito e sai, nas quatro horas do dia', n.every(([, x]) => [...x.ida, ...x.volta].every(Boolean)), vistas);
    ok('Pátio de cargas: três pessoas até a tarde; à noite só o burro', n.every(([k, x]) => x.fase === k && x.burro) && n.map(([, x]) => x.gente.filter(Boolean).length).join() === '3,3,3,0', vistas);
    ok('Pátio de cargas: a câmera não entra em parede nem no chão e não salta', cam.dentroDeParede === 0 && cam.abaixoDoChao === 0 && cam.maiorSalto <= 1.5, cam);
    // volta inteira do burro, com Nikos fora do caminho: nunca atravessa barreira nem se solta do condutor
    [P.x, P.z] = K.mundo(9, -5.2); prenderHora(0); N().simular(3);
    const batidas = []; let solto = 0, longe = 0, girou = 0, antesR = K.burro.rotation.y;
    for (let i = 0; i < 1100; i++) {
      N().simular(1, .1); const g = K.burro, R = g.rotation.y; for (const d of [-.6, 0, .6]) { const c = C.solidHit(g.position.x + Math.sin(R) * d, g.position.z + Math.cos(R) * d, .22); if (c && c.tag !== 'patio-cargas:gente') batidas.push([i, c.tag]); }
      solto = Math.max(solto, Math.hypot(K.condutor.x - g.position.x, K.condutor.z - g.position.z)); girou = Math.max(girou, Math.abs(Math.atan2(Math.sin(R - antesR), Math.cos(R - antesR)))); antesR = R; longe = Math.max(longe, Math.hypot(g.position.x + 167.2, g.position.z + 176.7));
    }
    ok('Pátio de cargas: o burro vai até a estrada e volta sem bater', batidas.length === 0 && solto < 2 && girou < .35 && longe > 28, { batidas: batidas.length, primeiras: batidas.slice(0, 5), solto, girou, longe });
  } finally { MOV.ANDAR = v; prenderHora(null); Object.assign(P, antes); CAM.snap = true; N().simular(2); }
  return r;
}

// D-141/D-142: no jogo o W anda a MOV.ANDAR (4,45 u/s hoje); as caminhadas destes testes foram medidas a 6 u/s e conferem caminho e paredes, não velocidade
// NIK-020: quantas posições e direções em volta da Prisão deixam o prédio entre a câmera e Nikos
export async function vistasTapadasPelaPrisao() {
  const { P, CAM, colisao: C } = N(), { AGORA } = await import('../js/mundo/agora.js'), b = AGORA.predios.prisao;
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y };
  const caixa = new THREE.Box3(new THREE.Vector3(b.x - b.w / 2 - .2, -5, b.z - b.d / 2 - .2), new THREE.Vector3(b.x + b.w / 2 + .2, C.groundY(b.x, b.z + b.d / 2 + 1) + 4.25, b.z + b.d / 2 + .2));
  const olho = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  let vistas = 0, tapadas = 0;
  for (let x = b.x - b.w / 2 - 8; x <= b.x + b.w / 2 + 8; x += 2) for (let z = b.z - b.d / 2 - 8; z <= b.z + b.d / 2 + 8; z += 2) {
    if (!C.canStand(x, z)) continue;
    for (let k = 0; k < 8; k++) {
      Object.assign(P, { x, z, face: k * Math.PI / 4, y: C.groundY(x, z) }); CAM.snap = true; N().simular(1); vistas++;
      olho.set(x, P.y + 1.55, z); const c = N().camera.position;
      ray.origin.copy(olho); ray.direction.copy(c).sub(olho).normalize();
      if (ray.intersectBox(caixa, hit) && hit.distanceTo(olho) < olho.distanceTo(c)) tapadas++;
    }
  }
  Object.assign(P, antes); CAM.snap = true; N().simular(1);
  return { vistas, tapadas };
}
export async function rodar() {
  const { MOV } = await import('../js/config.js'), v = MOV.ANDAR; MOV.ANDAR = 6;
  try { return await rodarTudo(); } finally { MOV.ANDAR = v; }
}
async function rodarTudo() {
  const R = window.__passosTeste = { erros: [], passos: [] }, ok = (nome, cond, info) => { R.passos.push({ nome, ok: !!cond, info }); return cond; };
  const errosJS = []; const onErr = e => errosJS.push(String(e.message || e.reason || e)); window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onErr);
  const cam = { quadros: 0, dentroDeParede: 0, abaixoDoChao: 0, maiorSalto: 0 };
  const { P, CASA, colisao: C } = N();

  ok('Three.js r128', THREE.REVISION === '128', THREE.REVISION);
  // Assets compartilhados e exceções locais documentadas.
  const res = performance.getEntriesByType('resource').map(e => ({ u: e.name, s: e.responseStatus }));
  const glbs = res.filter(e => /\.glb/.test(e.u));
  const horizonte = new URLSearchParams(location.search).get('horizonte') !== 'nao';
  const { scene: mundoAtica } = await import('../js/motor/cena.js');
  const atica = mundoAtica.getObjectByName('horizonte-atica');
  const plano = mundoAtica.getObjectByName('terreno-longe');
  ok('D-148: fundo correto para a opcao de horizonte',
    horizonte ? atica?.visible && plano?.visible === false : !atica && plano?.visible);
  const excecoesGLB = [
    ...(horizonte ? [/\/jogos\/nikos-2\/modelos\/horizonte\/Nikos-Atica\.glb$/] : []), // D-148
    /\/jogos\/nikos-2\/modelos\/pnyx-pessoas\/(assembleia-v[23]\/assembleia|v2\/(orador|distancia))\.glb$/, // D-139
    /\/jogos\/nikos-2\/modelos\/(padaria\/padaria-moinho|hospedaria\/hospedaria|banhos\/banhos)\.glb$/, // D-087
    /\/jogos\/nikos-2\/modelos\/0ad\/flora-(trees-mediterranean-cypress|bushes-medit-scrub-01)\.glb$/, // D-064
    /\/jogos\/nikos-2\/modelos\/residencial\/(casas(-v2)?\/H0[1-7]_[A-C]_[A-Za-z]+|casas-q022\/H0[1-7]_[A-C]_[A-Za-z]+|pilotos\/implantacao-(019|065|067))\.glb$/, // D-074, D-076
    /\/jogos\/nikos-2\/modelos\/estatuas\/athena_promachos_nikos2\.glb$/, // D-077
    /\/jogos\/nikos-2\/modelos\/ceramico\/taverna\.glb$/, // D-080
    /\/jogos\/nikos-2\/modelos\/agora\/(estoa-pintada|estoa-real|hefesteion-cela)\.glb$/, // D-090, D-091
    /\/jogos\/nikos-2\/modelos\/agora\/estatuas-(agora|hefesteion)\.glb$/, // D-095 (heróis e bicas) e D-097 (Hefesto e Atena)
    /\/jogos\/nikos-2\/modelos\/flora\/(oliveira|platano|platano-alto|loureiro)\.glb$/, // D-195
    /\/jogos\/nikos-2\/modelos\/agora\/tiranicidas\.glb$/, // D-098
    /\/jogos\/nikos-2\/modelos\/agora\/zeus-eleutherios\.glb$/, // D-111
    /\/jogos\/nikos-2\/modelos\/jogo\/(objetos|pessoas|animais)\/[A-Za-z0-9_\-]+\.glb$/, // D-085: modelos novos (cópias leves)
    /\/jogos\/nikos-2\/modelos\/jogo\/pessoas\/nikos\/(corpo|cabeca)\.glb$/, // D-130
    /\/jogos\/nikos-2\/modelos\/jogo\/pessoas\/turma\/(adultos|maduro|velho|crianca)\.glb$/, // D-186
    /\/jogos\/nikos-2\/modelos\/0ad\/(props-(table-rect|well|hoe|pick)|flora-trees-(olive|carob))\.glb$/, // D-079
    /\/jogos\/nikos-2\/modelos\/0ad\/geology-rocks\.glb$/, // D-129
    /\/jogos\/nikos-2\/modelos\/acropole\/montanha-(norte|leste|sul|oeste)\.glb$/, // D-102
    /\/jogos\/nikos-2\/modelos\/acropole\/propileu\.glb$/, // D-103
    /\/jogos\/nikos-2\/modelos\/acropole\/bronzes\.glb$/, // D-116
    /\/jogos\/nikos-2\/modelos\/acropole\/cavalo-troia\.glb$/, // D-119
    /\/jogos\/nikos-2\/modelos\/acropole\/partenon-(esculturas(-teste)?|(frontoes|relevos)-(figuras|cavalos))\.glb$/, // D-105 a D-107
    /\/jogos\/nikos-2\/modelos\/acropole\/erecteion-cariatide\.glb$/, // D-108
    /\/jogos\/nikos-2\/modelos\/quarteirao-024\/(casa-da-tecela|poco-da-esquina|patio-do-escultor)\.glb$/, // D-150
    /\/jogos\/nikos-2\/modelos\/carpintaria\/carpintaria\.glb$/, // D-158
    /\/jogos\/nikos-2\/modelos\/curtume\/curtume\.glb$/, // D-159
    /\/jogos\/nikos-2\/modelos\/patio-de-cargas\/patio\.glb$/, // D-160
    /\/jogos\/nikos-2\/modelos\/(cantaria\/cantaria|eira\/eira|sitio\/sitio|vinhas-e-olival\/(vinho|azeite)|muralhas-longas\/muralhas-longas|rio\/rio|calirroe\/calirroe|necropole\/necropole)\.glb$/, // D-161 a D-171
    /\/jogos\/nikos-2\/modelos\/pireu\/(zea-cais|bairro-pireu)\.glb$/, // Pireu
    /\/jogos\/nikos-2\/modelos\/(aldeia\/aldeia|clepsidra\/clepsidra|campo\/campo|pireu-comercio\/pireu-comercio|santuarios\/(santuarios|tripodes|odeao|teseion|aglauro|agrotera))\.glb$/, // D-174 a D-183
    /\/jogos\/nikos-2\/modelos\/(atenas-viva\/AV-[A-Z\-]+|escola\/AV-ESCOLA-(ESTRUTURA|TELHADO|MOBILIARIO))\.glb$/, // D-206, D-207
  ];
  ok('GLBs vêm do acervo compartilhado ou dos arquivos locais autorizados',
    glbs.length > 0 && glbs.every(e => /\/jogos\/nikos\/modelos\//.test(e.u) || excecoesGLB.some(padrao => padrao.test(e.u))),
    glbs.map(e => e.u.split('/modelos/')[1] + ' ' + e.s));
  ok('Nenhum recurso com erro HTTP', res.every(e => !e.s || e.s < 400), res.filter(e => e.s >= 400));
  ok('Modelos GLB presos na casa', CASA.g.children.filter(o => o.type === 'Group' && o.children.some(c => c.isMesh || c.isGroup) && !o.children.some(c => c.isSprite)).length >= 3);

  // colisões da casa: paredes bloqueiam, cômodos livres, portão aberto
  const livre = (lx, lz) => C.canStand(...local(lx, lz));
  ok('Paredes externas bloqueiam', !livre(0, -8) && !livre(0, 8) && !livre(-9, 0) && !livre(9, -5) && !livre(9, 5));
  ok('Portão, pátio, cozinha e quartos livres', livre(9, 0) && livre(3, 1) && livre(2.6, -5.4) && livre(-5.2, -1.5) && livre(-6, 6));
  ok('Mesa, fogareiro, colunas e pithos bloqueiam', !livre(4.5, -1.55) && !livre(5.4, -6.2) && !livre(-2.5, 2.9) && !livre(7.7, 4.2));

  // quarteirão 024 (D-150): bloco trocado, paredes barram, rua e pátio do escultor livres
  { for (let i = 0; i < 300 && !N().q024.pronto && !N().q024.falhou; i++) await sleep(50);
    const q = N().q024, c = C.COLLIDERS || [];
    ok('D-150: quarteirão 024 com três construções e colisão, sem o bloco simples', q.pronto && q.pecas.length === 3 && q.colisores > 100 && !c.some(o => o.tag === 'block:block_024'), q);
    ok('D-150: dá para andar na rua do poço', C.canStand(-6, -82) && C.canStand(-13, -85.2) && C.canStand(-17.2, -95)); }

  // começar do zero
  localStorage.removeItem('atenas-nikos2-modular-missao-v1');
  $('btComecar').click(); await sleep(50);
  ok('Missão começa na etapa 0', N().MIS.on && N().MIS.s === 0 && !P.locked);

  // ---------- pessoas: família da casa e corpo animado (Quaternius) ----------
  for (let i = 0; i < 400 && !N().PESSOAS.pronto; i++) await sleep(50);   // o GLB carrega em segundo plano
  const PS = N().PESSOAS, { FAMILIA } = await import('../js/mundo/familia.js');
  ok('Pessoas animadas: GLB carregou, sem erro', PS.pronto && !PS.erro && PS.animadas === PS.total && PS.total >= 17, PS);
  ok('Família da casa: 8 pessoas (mãe, avó, filha, 2 crianças, menino, escravizada, cozinheira)', FAMILIA.length === 8 && ['mae', 'avo-fiando', 'filha', 'crianca', 'menino', 'escravizada', 'cozinheira'].every(id => FAMILIA.some(x => x.id === id)), FAMILIA.map(x => x.id));
  if (!FAMILIA.every(x => x.f.man)) throw new Error('Pessoas animadas não ficaram prontas: ' + JSON.stringify(PS));
  {
    const { figuraNikos } = await import('../js/jogador/nikos.js');
    const nikos = figuraNikos();
    let corpo, silhueta;
    nikos.man?.traverse(o => {
      if (o.isSkinnedMesh && o.material.depthFunc === THREE.GreaterDepth) silhueta = o;
      else if (o.isSkinnedMesh) corpo = o;
    });
    ok('Paridade: Nikos usa o corpo original e sua silhueta acompanha o esqueleto', corpo && silhueta?.skeleton === corpo.skeleton, nikos.cur);
    const clipes = [0, 1.4, 6, 11, 0].map(vel => { nikos.anim(1 / 60, vel); return nikos.cur; });
    ok('Nikos alterna repouso, caminhada, trote e sprint por velocidade', clipes.join(',') === 'Idle_Loop,Walk_Loop,Jog_Fwd_Loop,Sprint_Loop,Idle_Loop', clipes);
    const { HOPLITA } = await import('../js/missao/agora-povo.js');
    await HOPLITA.equipamento;
    const f = HOPLITA.f.f, pais = ['helmet', 'shield', 'spear'].map(nome => f.g.getObjectByName('0ad/' + nome + '.glb')?.parent?.name);
    ok('Paridade: elmo, escudo e lança originais do patrulheiro acompanham os ossos', pais.join(',') === 'Head,lowerarm_l,hand_r', pais);
  }
  N().simular(40);   // fora da tela a pose só atualiza a cada 0,4 s (D-156)
  const pt = new THREE.Vector3();   // corpo já na pose, ponto por ponto (D-186): a caixa da forma em repouso não diz onde o pé está
  const pes = FAMILIA.map(({ id, f }) => { f.g.updateMatrixWorld(true); const bx = new THREE.Box3(); f.man.traverse(o => { if (o.isSkinnedMesh && o.name !== 'pessoa numa peça só') { o.skeleton.update(); const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { pt.fromBufferAttribute(q, i); o.boneTransform(i, pt); bx.expandByPoint(o.localToWorld(pt)); } } }); return { id, pe: +(bx.min.y - CASA.y).toFixed(2), alt: +(bx.max.y - bx.min.y).toFixed(2), anim: f.cur }; });
  ok('Família: pés no piso da casa e altura plausível', pes.every(x => x.pe >= .15 && x.pe <= .3 && x.alt > (/^Crouch/.test(x.anim) ? .6 : 1) && x.alt < 2.2), pes);
  ok('Família: animações certas (sentada, agachada, em pé)', FAMILIA.every(({ id, f }) => f.cur === (/avo-fiando|escravizada/.test(id) ? 'Sitting_Idle_Loop' : id === 'crianca' ? 'Crouch_Idle_Loop' : 'Idle_Loop')), FAMILIA.map(x => x.f.cur));
  { const mae = FAMILIA[0].f, q0 = mae.armBones[0][0].quaternion.clone(), t0 = mae.mixer.time; N().simular(40);
    ok('Animação roda: mixer avança e a mãe mexe os braços tecendo', mae.mixer.time > t0 && q0.angleTo(mae.armBones[0][0].quaternion) > .01, [mae.mixer.time - t0, q0.angleTo(mae.armBones[0][0].quaternion)]); }
  { const px = P.x, pz = P.z; P.x = CASA.x + 130; N().simular(3);   // longe de Nikos: a pessoa some e a animação para (sem custo)
    const mae = FAMILIA[0].f, t0 = mae.mixer.time; N().simular(30);
    ok('Pessoas longe (> 90 u) ficam ocultas e paradas', !mae.g.visible && mae.mixer.time === t0);
    P.x = px; P.z = pz; N().simular(3); ok('Pessoas voltam ao chegar perto', mae.g.visible); }
  { const L = (lx, lz) => C.canStand(...local(lx, lz));
    ok('Colisões da família: mãe, tear, avó, menino, mó e cozinheira bloqueiam', !L(-5.75, .95) && !L(-5.75, 1.6) && !L(-7, -2.6) && !L(2.8, -2.4) && !L(4.6, 5) && !L(5.4, -5.2)); }

  // ---------- Cerâmico: oficina de cerâmica, portão do Dípilo e casas das fachadas ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const { CERAMICO } = await import('../js/mundo/ceramico.js'), { D } = await import('../js/mundo/planta.js'), { pointInPoly } = await import('../js/util.js');
    const zona = D.zones.find(z => z.id === 'kerameikos'), loc = D.locations.find(l => l.id === 'workshops'), gate = D.gates.find(g => g.id === 'dipylon');
    ok('Cerâmico: oficina dentro da zona da Planta C e perto de "Oficinas"', pointInPoly(CERAMICO.x, CERAMICO.z, zona.polygon) && Math.hypot(CERAMICO.x - loc.x, CERAMICO.z - loc.z) < 12, [CERAMICO.x, CERAMICO.z]);
    // colisão por objeto (D-034); coordenadas locais da oficina (x ao longo do telheiro, z para a frente aberta)
    const Lo = (lx, lz) => [CERAMICO.x - lz, CERAMICO.z + lx];   // a oficina está girada de -90°
    const objetos = { postes: [[-3, -2], [3, -2], [-3, 2], [3, 2]], torno: [[-1.2, .4]], mestre: [[-1.2, 1]], menino: [[1.4, .6]], anfora: [[.85, .6]], argila: [[2, 1.6]], prateleira: [[-1.3, -2.1], [0, -2.1], [1.3, -2.1]], lenha: [[5.35, 1.1], [5.35, 2.1]], forno: [[4.8, -.6], [4.8, .7]] };
    const furosOf = Object.entries(objetos).filter(([, ps]) => !ps.every(p => C.solidHit(...Lo(...p), .01))).map(([k]) => k);
    ok('Oficina: cada objeto no chão bloqueia (postes, torno, mestre, menino, ânfora, argila, prateleira, lenha, forno)', furosOf.length === 0, furosOf);
    const abertos = [[0, -.8], [-2.4, -.8], [1.6, -1], [-.4, 2.2], [0, 0]];
    ok('Oficina: sob o telheiro, entre os objetos, dá para andar; a frente e a rua das Oficinas ficam livres', abertos.every(p => C.canStand(...Lo(...p))) && C.canStand(...CERAMICO.frente) && [[-145, -57], [-145, -50], [-145, -44]].every(p => C.canStand(...p)), abertos.filter(p => !C.canStand(...Lo(...p))));
    {
      P.x = CERAMICO.frente[0]; P.z = CERAMICO.frente[1]; N().CAM.snap = true; N().simular(5);
      const rota = [Lo(-.4, 2.2), Lo(-2.4, -.8), Lo(1.6, -1), Lo(-.4, 2.2), CERAMICO.frente].map(([x, z]) => andarAte(x, z, .5, cam).ok);
      P.x = Lo(0, -.8)[0]; P.z = Lo(0, -.8)[1]; N().simular(20); const dentro = CERAMICO.telhado.material.opacity;
      P.x = CERAMICO.frente[0]; P.z = CERAMICO.frente[1]; N().simular(20); const fora = CERAMICO.telhado.material.opacity;
      ok('Oficina: a pé por baixo do telheiro e de volta (câmera vigiada); telhado translúcido só com Nikos embaixo', rota.every(Boolean) && dentro < .5 && fora === 1, [rota, dentro, fora]);
    }
    // circulação: do lado de fora do Dípilo até a frente da oficina, andando por onde dá (grade de 1 m)
    const caminho = (de, para) => {
      const X0 = -200, Z0 = -150, W = 110, H = 130, d = new Float32Array(W * H).fill(-1), q = [[Math.round(de[0] - X0), Math.round(de[1] - Z0)]]; d[q[0][1] * W + q[0][0]] = 0;
      for (let i = 0; i < q.length; i++) {
        const [a, b] = q[i], dd = d[b * W + a];
        if (Math.hypot(X0 + a - para[0], Z0 + b - para[1]) < 2) return dd;
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= W || nb >= H || d[nb * W + na] >= 0 || !C.canStand(X0 + na, Z0 + nb)) continue; d[nb * W + na] = dd + 1; q.push([na, nb]); }
      }
      return -1;
    };
    const km = caminho([gate.x, gate.z - 8], CERAMICO.frente);
    ok('Cerâmico: do lado de fora do Dípilo dá para chegar andando à oficina', km > 0 && km < 250, km);
    // muralha do Cerâmico (D-037): sem furos fora dos portões; a Porta Sagrada atravessável; o Erídano passa sob um arco
    {
      const { riverDist, RIVER } = await import('../js/mundo/planta.js'), { OCLUSORES } = await import('../js/mundo/colisao.js');
      const furos = [];
      for (let i = 0; i < D.wall.length - 1; i++) { const a = D.wall[i], b = D.wall[i + 1], Lw = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s <= Lw; s += .5) { const x = a[0] + (b[0] - a[0]) * s / Lw, z = a[1] + (b[1] - a[1]) * s / Lw;
          if (D.gates.some(g => Math.hypot(g.x - x, g.z - z) < g.width / 2 + .6)) continue; if (!C.solidHit(x, z, .55)) furos.push([+x.toFixed(1), +z.toFixed(1)]); } }
      ok('Muralha: nenhum ponto da linha da muralha deixa Nikos passar fora dos portões (inclusive onde o rio cruza)', furos.length === 0, furos.slice(0, 5));
      const sg = D.gates.find(g => g.id === 'sacred_gate'), ts = [.172, -.985], ns = [.985, .172];
      ok('Muralha: Porta Sagrada atravessável (fora, vão e dentro)', [-4, 0, 4].every(h => C.canStand(sg.x + ns[0] * h, sg.z + ns[1] * h)) && !C.solidHit(sg.x + ts[0] * 2, sg.z + ts[1] * 2, .55) && C.solidHit(sg.x + ts[0] * 6, sg.z + ts[1] * 6, .01));
      // cruzamento do Erídano com a muralha a oeste: raio horizontal ao longo do rio, a 1 u do chão, passa; a 4 u, bate na verga
      const rc = new THREE.Raycaster(), alvo = OCLUSORES.filter(o => o.visible);
      const ri = RIVER.findIndex(p => p[0] === -177 && p[1] === -116), [p0, p1] = [RIVER[ri], RIVER[ri + 1]], [w0, w1] = [D.wall[0], D.wall[1]];
      const ux = w1[0] - w0[0], uz = w1[1] - w0[1], dx = p1[0] - p0[0], dz = p1[1] - p0[1], den = ux * dz - uz * dx, tc = ((p0[0] - w0[0]) * dz - (p0[1] - w0[1]) * dx) / den;
      const cruz = [w0[0] + ux * tc, w0[1] + uz * tc], dirR = new THREE.Vector3(dx, 0, dz).normalize();   // rio de dentro para fora
      const bate = y => { rc.set(new THREE.Vector3(cruz[0] - dirR.x * 4, y, cruz[1] - dirR.z * 4), dirR); rc.far = 8; return rc.intersectObjects(alvo, false).length > 0; };
      ok('Muralha: o Erídano passa sob um arco (vão livre embaixo, verga em cima) e a colisão continua', !bate(N().Hg(...cruz) + 1) && bate(N().Hg(...cruz) + 4) && C.solidHit(cruz[0], cruz[1], .55) && riverDist(...cruz) < 1.5, [bate(N().Hg(...cruz) + 1), bate(N().Hg(...cruz) + 4)]);
    }
    // Dípilo como portão de pátio (D-033): d = ao longo da muralha, h = para dentro da cidade
    {
      const { DIPILO } = await import('../js/mundo/ceramico.js'), { riverDist } = await import('../js/mundo/planta.js'), K = DIPILO.c;
      const Wd = (d, h) => [DIPILO.x + DIPILO.t[0] * d + DIPILO.n[0] * h, DIPILO.z + DIPILO.t[1] * d + DIPILO.n[1] * h];
      const L = K.largura_interna / 2, mp = K.pilar / 2 + K.passagem / 2, fundo = K.profundidade + K.muro_fundo / 2;
      ok('Dípilo: pátio da Planta C v1.3 montado (7 peças sólidas, 2 passagens)', !!K && D.version === '1.3' && DIPILO.pecas.length === 7 && DIPILO.passagens.length === 2, [D.version, DIPILO.pecas.length]);
      // toda pedra visível bloqueia: grade de 0,5 u dentro de cada muro, torre e pilar, e nas torres externas da muralha
      const furos = [];
      for (const p of DIPILO.pecas) for (let a = -p.cd / 2 + .1; a <= p.cd / 2 - .1; a += .5) for (let b = -p.ch / 2 + .1; b <= p.ch / 2 - .1; b += .5) { const q = Wd(p.d + a, p.h + b); if (!C.solidHit(q[0], q[1], .01)) furos.push(p.tag); }
      for (const s of [-1, 1]) for (let a = -2; a <= 2; a += .5) for (let b = -2; b <= 2; b += .5) { const q = Wd(s * (L + 2.2) + a, b); if (!C.solidHit(q[0], q[1], .01)) furos.push('torre externa'); }
      ok('Dípilo: toda pedra visível bloqueia (muros, torres, pilar; grade de 0,5 u)', furos.length === 0, furos.slice(0, 5));
      const livres = [];   // .8 de folga = raio de Nikos + a ponta da muralha no vão
      for (let d = -L + .8; d <= L - .8 + 1e-6; d += (2 * L - 1.6) / 6) for (let h = -1; h <= K.profundidade - .6; h += 1) if (!C.canStand(...Wd(d, h))) livres.push([d, h]);
      ok('Dípilo: boca e pátio livres para andar', livres.length === 0, livres.slice(0, 5));
      ok('Dípilo: as duas passagens do fundo atravessáveis', [-1, 1].every(s => [K.profundidade - .5, fundo, K.profundidade + K.muro_fundo + .5].every(h => C.canStand(...Wd(s * mp, h)))));
      const rio = Math.min(...DIPILO.pecas.flatMap(p => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => riverDist(...Wd(p.d + a * p.cd / 2, p.h + b * p.ch / 2)))));
      ok('Dípilo: muros e torres a pelo menos 1 u da margem do Erídano', rio - 1.35 >= 1, +rio.toFixed(2));
      const noPatio = []; for (let d = -L - 3; d <= L + 3; d += 1) for (let h = 0; h <= K.profundidade + K.muro_fundo + 2; h += 1) { const q = Wd(d, h); D.urban_blocks.forEach(b => { if (pointInPoly(q[0], q[1], b.polygon)) noPatio.push(b.id); }); }
      ok('Dípilo: nenhum quarteirão sobre o pátio (block_009 removido)', noPatio.length === 0 && !D.urban_blocks.some(b => b.id === 'block_009'), [...new Set(noPatio)]);
      // a pé, nos dois sentidos, por cada passagem, com a câmera vigiada
      const rotas = [];
      for (const s of [-1, 1]) {
        const ida = [Wd(0, -6), Wd(s * mp, 4), Wd(s * mp, K.profundidade + K.muro_fundo + 3)], volta = ida.slice().reverse();
        P.x = ida[0][0]; P.z = ida[0][1]; N().CAM.snap = true; N().simular(5);
        for (const [x, z] of ida.slice(1).concat(volta.slice(1))) rotas.push(andarAte(x, z, .8, cam).ok);
      }
      ok('Dípilo: a pé de fora para dentro e de volta, pelas duas passagens (câmera vigiada)', rotas.every(Boolean), rotas);
    }
    // fosso seco e muro de proteção do Dípilo (D-050, Planta C v1.5): o = distância para fora da muralha, d = ao longo dela
    {
      const { DIPILO, PROTEICHISMA } = await import('../js/mundo/ceramico.js'), { FOSSO, Hv, Hg: Hgg, emFosso } = await import('../js/mundo/planta.js'), OW = DIPILO.c && D.gates.find(g => g.id === 'dipylon').outworks;
      const Wo = (d, o) => [DIPILO.x + DIPILO.t[0] * d - DIPILO.n[0] * o, DIPILO.z + DIPILO.t[1] * d - DIPILO.n[1] * o];   // fora = -n
      const F = OW.fosso, nt = FOSSO.trechos.length;
      ok('Fosso: seco, com trechos e passagens de terra nas estradas (Planta C v1.5)', !!OW && F.seco === true && nt >= 2 && FOSSO.passagens.length >= 1 && D.lab_revisions.some(r => r.id === 'PC-1.5'), [nt, FOSSO.passagens.map(p => p.map(v => +v.toFixed(1)))]);
      // fundo: a terra é cavada no relevo visual (Hv) em cada trecho, sem mexer na altura de jogo (Hg)
      const fundos = FOSSO.trechos.map(([a, b]) => { const [x, z] = Wo((a + b) / 2, F.distancia); return +(Hgg(x, z) - Hv(x, z)).toFixed(2); });
      ok('Fosso: cavado no relevo visual até a profundidade da Planta C', fundos.every(f => Math.abs(f - F.profundidade) < .05), fundos);
      // Nikos não entra: grade de 0,5 u dentro de cada trecho; fora dos trechos, nas passagens, anda
      const entra = []; let amostras = 0;
      for (const [a, b] of FOSSO.trechos) for (let d = a + .5; d <= b - .5; d += 1) for (let o = F.distancia - F.largura / 2 + .6; o <= F.distancia + F.largura / 2 - .6; o += .8) { amostras++; const q = Wo(d, o); if (C.canStand(...q)) entra.push([+d.toFixed(1), +o.toFixed(1)]); }
      ok('Fosso: Nikos não consegue entrar em nenhum ponto do fosso (grade)', entra.length === 0 && amostras > 40, [amostras, entra.slice(0, 4)]);
      // passagens de terra: toda estrada que cruza a faixa do fosso é atravessável por inteiro (amostra a cada 0,5 u ao longo do eixo da estrada)
      const preso = [];
      for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) {
        const A = r.points[i], B = r.points[i + 1], nn = Math.max(2, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / .5));
        for (let k = 0; k <= nn; k++) { const x = A[0] + (B[0] - A[0]) * k / nn, z = A[1] + (B[1] - A[1]) * k / nn, dx = x - DIPILO.x, dz = z - DIPILO.z, o = -(dx * DIPILO.n[0] + dz * DIPILO.n[1]), d = dx * DIPILO.t[0] + dz * DIPILO.t[1];
          if (Math.abs(o - F.distancia) < F.largura / 2 + .3 && d > F.d_de - 8 && d < F.d_ate + 8 && emFosso(x, z)) preso.push([r.id, +x.toFixed(1), +z.toFixed(1)]); } }
      ok('Fosso: nenhuma estrada passa por dentro do fosso (as passagens de terra cobrem o cruzamento)', preso.length === 0, preso.slice(0, 4));
      // a pé, de dentro do Dípilo para fora, pela estrada da Academia, atravessando a faixa do fosso (câmera vigiada)
      { const ac = D.roads.find(r => r.id === 'academia');
        const pa = ac.points[2], pb = ac.points[1], rota = [];   // do portão (fim da lista) até a curva da estrada, pelo eixo dela
        P.x = Wo(0, 6)[0]; P.z = Wo(0, 6)[1]; N().CAM.snap = true; N().simular(5);
        for (const f of [.2, .4, .6, .8, 1]) rota.push(andarAte(pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f, 1.2, cam, 1500).ok);
        ok('Fosso: a pé pela estrada da Academia, atravessando a passagem de terra (câmera vigiada)', rota.every(Boolean), rota); }
      // muro de proteção: bloqueia por inteiro, a poucos passos da muralha, e o corredor entre os dois (estrada de ronda) fica livre
      const pr = PROTEICHISMA, cx = Math.cos(pr.ang), sx = Math.sin(pr.ang), onde = (a, b) => [pr.x + a * pr.hx * cx - b * pr.hz * sx, pr.z + a * pr.hx * sx + b * pr.hz * cx];
      ok('Proteichisma: bloqueia por inteiro e fica diante da torre oeste, a 6 u da face da muralha', pr.hx > 5 && [[0, 0], [.9, 0], [-.9, 0], [.9, .9], [-.9, -.9]].every(([a, b]) => C.solidHit(...onde(a, b), .01)) && Math.abs((OW.proteichisma.distancia - OW.proteichisma.espessura / 2) - 1.5 - 6) < .5 && OW.proteichisma.d_ate < -(DIPILO.c.largura_interna / 2 + DIPILO.c.muro_lateral + 1), [pr.hx, pr.alt]);
      const corredor = []; for (let d = OW.proteichisma.d_de + 1; d <= OW.proteichisma.d_ate - 1; d += 2) for (const o of [4, 5, 6]) if (!C.canStand(...Wo(d, o))) corredor.push([d, o]);
      ok('Proteichisma: o corredor entre o muro e a muralha é livre para andar', corredor.length === 0, corredor.slice(0, 4));
    }
    // oficinas do 0 A.D. fora do Dípilo, gente trabalhando e passantes do bairro (D-051)
    {
      const G = await import('../js/mundo/ceramico-gente.js'), { FOSSO, emFosso } = await import('../js/mundo/planta.js'), { segNearest } = await import('../js/util.js');
      for (let i = 0; i < 200 && !G.OFICINAS.ims.length; i++) await sleep(50);
      const O = G.OFICINAS.lista, ia = (o, d) => [o.x + o.f[0] * d, o.z + o.f[1] * d];
      ok('Oficinas: 3 oficinas do 0 A.D. instanciadas (uma malha por parte do modelo), com 6 trabalhadores, 8 passantes e 5 viajantes (D-063: os 2 passantes da Academia viraram jovens)', O.length === 3 && G.OFICINAS.ims.length > 0 && G.OFICINAS.ims.length <= 12 && G.GENTE.trabalhadores.length === 6 && G.GENTE.passantes.length === 8 && G.GENTE.viajantes.length === 5 && !!G.GENTE.oleiro, [O.length, G.OFICINAS.ims.length, G.GENTE.trabalhadores.length, G.GENTE.passantes.length, G.GENTE.viajantes.length]);
      // cada oficina bloqueia, fica fora do fosso e de qualquer quarteirão, e a frente (para a estrada) é livre
      const furos = [], fosso = [], em = [], frente = [];
      for (const o of O) {
        for (const [a, b] of [[0, 0], [.8, .8], [-.8, .8], [.8, -.8], [-.8, -.8]]) { const q = [o.x + (a * o.hx) * Math.cos(o.ry) + (b * o.hz) * Math.sin(o.ry), o.z - (a * o.hx) * Math.sin(o.ry) + (b * o.hz) * Math.cos(o.ry)]; if (!C.solidHit(...q, .01)) furos.push([o.x, o.z, a, b]); if (emFosso(...q)) fosso.push([o.x, o.z]); D.urban_blocks.forEach(bl => { if (pointInPoly(...q, bl.polygon)) em.push(bl.id); }); }
        if (!C.canStand(...ia(o, 9)) || !C.canStand(...ia(o, 6.5))) frente.push([o.x, o.z]);
      }
      ok('Oficinas: cada uma bloqueia por inteiro, fica fora do fosso e dos quarteirões, e tem a frente livre', furos.length === 0 && fosso.length === 0 && em.length === 0 && frente.length === 0, { furos, fosso, em, frente });
      // a frente de cada oficina olha para a estrada mais próxima (até 20 u); a pé, de dentro do Dípilo até a frente de cada uma, pela passagem de terra do fosso
      const vira = O.every(o => { let m = null; for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) { const s = segNearest(o.x, o.z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]); if (!m || s.d < m.d) m = { d: s.d, x: r.points[i][0] + (r.points[i + 1][0] - r.points[i][0]) * s.t, z: r.points[i][1] + (r.points[i + 1][1] - r.points[i][1]) * s.t }; } return m.d < 20 && ((m.x - o.x) * o.f[0] + (m.z - o.z) * o.f[1]) / m.d > .99; });
      ok('Oficinas: a frente de cada uma olha para a estrada mais próxima (a menos de 20 u)', vira);
      const gate = FOSSO.g; P.x = gate.x + FOSSO.out[0] * 6; P.z = gate.z + FOSSO.out[1] * 6; N().CAM.snap = true; N().simular(5);
      const rotaO = O.map(o => andarAte(...ia(o, 7.5), .9, cam, 2500).ok);
      ok('Oficinas: a pé do portão do Dípilo até a frente de cada oficina, pela passagem de terra do fosso (câmera vigiada)', rotaO.every(Boolean), rotaO);
      { // procissão do Hefesteion (D-204): volta inteira por chão livre, uma parada por volta no altar, e a fila espera quando Nikos está na frente
        const V = await import('../js/mundo/procissao.js'), R = V.PROCISSAO, pX = P.x, pZ = P.z; for (let i = 0; i < 100 && !R.boi; i++) await sleep(50);
        const ruins = []; for (let s = 0; s < R.comprimento; s += .25) { const [x, z] = V.noCaminho(s); if (!C.canStand(x, z)) ruins.push([Math.round(x), Math.round(z)]); }
        P.x = -230; P.z = -60; let paradas = 0, antes = R.parada, andou = 0, sA = R.s; const voltas = 2;
        while (andou < R.comprimento * voltas) { V.atualizarProcissao(.1, 0); if (R.parada > 0 && !(antes > 0)) paradas++; antes = R.parada; andou += (R.s - sA + R.comprimento) % R.comprimento; sA = R.s; if (paradas > 5) break; }
        ok('Procissão: 12 pessoas e o boi, caminho livre e uma parada no altar por volta', R.gente.length === 13 && !!R.boi && !ruins.length && Math.abs(paradas - voltas) <= 1 && paradas > 0, [R.gente.length, ruins.slice(0, 5), paradas]);
        R.parada = 0; R.saiu = false; R.s = (R.sParada + 30) % R.comprimento; V.atualizarProcissao(.1, 0); const [nx, nz] = V.noCaminho(R.s + .8); P.x = nx; P.z = nz; for (let i = 0; i < 40; i++) V.atualizarProcissao(.1, 0); const s1 = R.s; for (let i = 0; i < 40; i++) V.atualizarProcissao(.1, 0); const parou = Math.abs(R.s - s1) < .05;
        P.x = -230; P.z = -60; for (let i = 0; i < 40; i++) V.atualizarProcissao(.1, 0); ok('Procissão: espera Nikos sair da frente e depois segue', parou && R.s - s1 > 1.5, [s1, R.s]); P.x = pX; P.z = pZ;
      }
      { // cenas com movimento (D-200 a D-203): o cavaleiro dá a volta inteira só por chão livre; a falange marcha e volta; o rebanho segue o pastor
        const V = await import('../js/mundo/cenas-vivas.js'), K = V.CENAS, pX = P.x, pZ = P.z; for (let i = 0; i < 100 && !(K.cavalo && K.falange.homens.length === 12 && K.rebanho.bichos.length === 8 && K.vigias.length === 10); i++) await sleep(50);
        P.x = -230; P.z = -60; const c = K.cavalo, ruins = [], pontos = new Set(); let zMin = 1e9, zMax = -1e9;
        for (let k = 0; k < 3600; k++) { V.atualizarCenas(.1); pontos.add(c.i); if (!C.canStand(c.x, c.z)) ruins.push([Math.round(c.x), Math.round(c.z)]); }
        P.x = 210; P.z = 40; for (let k = 0; k < 450; k++) { V.atualizarCenas(.1); zMin = Math.min(zMin, K.falange.z); zMax = Math.max(zMax, K.falange.z); }
        P.x = pX; P.z = pZ;
        ok('Cenas vivas: cavaleiro dá a volta inteira sem entrar em nada', pontos.size === 9 && !ruins.length, [pontos.size, ruins.slice(0, 5)]);
        ok('Cenas vivas: 12 hoplitas marcham e voltam no campo do Liceu, 8 animais com o pastor e 10 vigias na muralha', K.falange.homens.length === 12 && zMax - zMin > 8 && zMax - zMin < 14 && K.rebanho.bichos.length === 8 && K.vigias.length === 10, [K.falange.homens.length, zMin, zMax, K.rebanho.bichos.length, K.vigias.length]);
      }
      // passantes: andam de verdade e nunca ficam em lugar onde Nikos não pode pisar (muro, rio, fosso, casa)
      const ant = G.GENTE.passantes.map(w => [w.x, w.z]), presos = new Set(), longe = G.GENTE.passantes.map(() => 0); let movidos = 0;   // `longe`: maior distância do ponto de partida (quem vai e volta termina perto de onde saiu)
      for (let k = 0; k < 40; k++) { N().simular(60); G.GENTE.passantes.forEach((w, i) => { if (!C.canStand(w.x, w.z)) presos.add(i); longe[i] = Math.max(longe[i], Math.hypot(w.x - ant[i][0], w.z - ant[i][1])); }); }
      movidos = longe.filter(d => d > 2).length;
      ok('Passantes do Cerâmico: andam pelas estradas (pelo menos 7 dos passantes saíram do lugar em algum momento) e nunca entram em muro, rio, fosso ou casa', movidos >= 7 && presos.size === 0, [movidos, [...presos]]);
      Object.assign(P, origP); N().CAM.snap = true; N().simular(5);   // volta para onde estava: o teste seguinte (atividade do vaso) começa da praça
    }
    // Academia (D-062): ginásio do 0 A.D. do Nikos 1.0 sem escudos, lanças, relevo do frontão e ciprestes; palestra e pista livres
    {
      const { ACADEMIA: A } = await import('../js/mundo/academia.js');
      for (let i = 0; i < 200 && !A.pronto; i++) await sleep(50);
      let malhas = 0, tris = 0; const campo = A.g.getObjectByName('campo de treino'); A.g.traverse(m => { let p = m; while (p && p !== campo) p = p.parent; if (m.isMesh && !p) { malhas++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
      ok('Academia: ginásio montado na pegada academy, sem as malhas de escudos e ciprestes (4 do GLB + 1 do chão)', A.pronto && malhas === 5 && tris < 5311 && Math.hypot(A.x - D.locations.find(l => l.id === 'academy').x, A.z - D.locations.find(l => l.id === 'academy').z) < .01, [malhas, tris]);
      const K = A.corpo, bloq = [[0, 0], [.8, .8], [-.8, .8], [.8, -.8], [-.8, -.8]].every(([a, b]) => C.solidHit(K.x + a * K.hx, K.z + b * K.hz, .01));
      const pal = A.palestra, dr = A.dromos, livres = [];
      for (const R of [pal, dr]) for (let x = R.x - R.w / 2 + 1; x <= R.x + R.w / 2 - 1; x += 2) for (let z = R.z - R.d / 2 + 1; z <= R.z + R.d / 2 - 1; z += 1) if (!C.canStand(x, z)) livres.push([x, z]);
      ok('Academia: o prédio bloqueia; palestra e pista são livres para andar', bloq && livres.length === 0, livres.slice(0, 4));
      const fim = D.roads.find(r => r.id === 'academia').points[0];
      ok('Academia: a frente (sul) olha para o fim da estrada da Academia', fim[1] > K.z + K.hz && Math.abs(fim[0] - A.x) < 12, fim);
      P.x = -205; P.z = -165; N().CAM.snap = true; N().simular(5);
      const rota = [[fim[0], fim[1] + 2], [A.x, A.z + 14], [pal.x, pal.z], [pal.x - 3, dr.z], [dr.x + dr.w / 2 - 2, dr.z]].map(([x, z]) => andarAte(x, z, .9, cam, 2500).ok);
      ok('Academia: a pé pela estrada até a frente do ginásio, a palestra e a pista (câmera vigiada)', rota.every(Boolean), rota);
      Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
      // flora do corredor (D-064): cipreste e arbusto do 0 A.D., instanciados, sem colisão, fora do leito, da saída do Dípilo e da palestra
      {
        const F = await import('../js/mundo/flora-corredor.js'), { D: DD } = await import('../js/mundo/planta.js'), { segNearest: segN } = await import('../js/util.js');
        for (let i = 0; i < 200 && !F.FLORA.pronto; i++) await sleep(50);
        const est = DD.roads.find(r => r.id === 'academia'), todos = [...F.FLORA.pontos.cip, ...F.FLORA.pontos.arb];
        const noLeito = todos.filter(([x, z]) => { let m = 1e9; for (let i = 0; i < est.points.length - 1; i++) m = Math.min(m, segN(x, z, est.points[i][0], est.points[i][1], est.points[i + 1][0], est.points[i + 1][1]).d); return m < est.width / 2 + 1.5; });
        const nasInst = []; N().scene.traverse(o => { if (o.isInstancedMesh && (o.count === F.FLORA.cipreste || o.count === F.FLORA.arbusto) && o.material.alphaTest > 0) nasInst.push(o.count); });
        const perto = todos.filter(([x, z]) => Math.hypot(x + 155, z + 130) < 15 || Math.hypot(x - A.x, z - A.z - 15) < 6);
        ok('Flora do corredor: modelos 0 A.D. carregados e instanciados (4 a 10 ciprestes, 10 a 30 arbustos)', F.FLORA.pronto && F.FLORA.cipreste >= 4 && F.FLORA.cipreste <= 10 && F.FLORA.arbusto >= 10 && F.FLORA.arbusto <= 30 && nasInst.length >= 2, [F.FLORA.cipreste, F.FLORA.arbusto, nasInst]);
        ok('Flora do corredor: nada no leito da estrada, na saída do Dípilo nem na frente da fachada', noLeito.length === 0 && perto.length === 0, { noLeito: noLeito.slice(0, 3), perto: perto.slice(0, 3) });
      }
    }
    // modelos: as casas são instâncias (kits do 0 A.D.); os vasos viraram poucas malhas
    for (let i = 0; i < 200 && !(CERAMICO.vasos.children.length > 0 && CERAMICO.vasos.children.every(m => m.isMesh)); i++) await sleep(50);
    // casas do 0 A.D. nos lotes recortados (D-035, D-048): 4 na praça das Oficinas e 7 nas frentes de rua dos quarteirões do caminho
    {
      const { LOTES, CASAS } = await import('../js/mundo/ceramico.js');
      const CF = await import('../js/config.js'), V2 = CF.RESID_V2, NCASAS = (V2 ? 9 : 11) - (CF.CARPINTARIA_NOVA ? 1 : 0),   // D-158: a carpintaria ocupa o lote do 051
        PERTO = 95;   // Interiores 06/12/2026: os 2 lotes do 019 têm casas da biblioteca residencial
      for (let i = 0; i < 200 && LOTES.casas.length < NCASAS; i++) await sleep(50);
      // ponto do lote no eixo do modelo (a casa gira por ry): a = -1..1 ao longo de hx, b = -1..1 ao longo de hz
      const pt = (c, a, b) => [c.x + a * c.hx * Math.cos(c.ry) + b * c.hz * Math.sin(c.ry), c.z - a * c.hx * Math.sin(c.ry) + b * c.hz * Math.cos(c.ry)];
      const dentro = []; LOTES.casas.forEach(c => { for (let a = -.98; a <= .98; a += .245) for (let b = -.98; b <= .98; b += .245) { const [x, z] = pt(c, a, b); D.urban_blocks.forEach(bl => { if (pointInPoly(x, z, bl.polygon)) dentro.push(c.k + '/' + bl.id); }); } });
      ok('Casas: as ' + NCASAS + ' casas inteiras do 0 A.D. (4 na praça, ' + (NCASAS - 4) + ' nas ruas), fora dos quarteirões (lotes recortados na Planta C v1.4)', LOTES.casas.length === NCASAS && D.kerameikos_lots.length === 7 && dentro.length === 0, [LOTES.casas.length, [...new Set(dentro)]]);
      // a porta do modelo (eixo local) girada pela casa tem de apontar para a rua ou a praça; na frente da casa dá para andar
      const frente = (c, d) => [c.x + c.f[0] * (c.fundo / 2 + d), c.z + c.f[1] * (c.fundo / 2 + d)];
      const portaRua = LOTES.casas.every(c => { const a = Math.atan2(c.porta[0], c.porta[1]) + c.ry; return Math.sin(a) * c.f[0] + Math.cos(a) * c.f[1] > .99; });
      const semFrente = LOTES.casas.filter(c => !C.canStand(...frente(c, 1.2))).map(c => c.bloco || c.k);
      ok('Casas: porta virada para a rua ou a praça e frente livre para andar', portaRua && semFrente.length === 0, [portaRua, semFrente]);
      ok('Casas: cada casa bloqueia por inteiro (colisão do tamanho da casa, girada com ela)', LOTES.casas.every(c => [[0, 0], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]].every(([a, b]) => C.solidHit(...pt(c, a, b), .01))));
      // cada casa nova encosta no quarteirão de onde saiu o lote (o recorte é 7 u de fundo na frente de rua), sem invadir a rua
      const naRua = LOTES.casas.filter(c => c.bloco).filter(c => { const bl = D.urban_blocks.find(b => b.id === c.bloco); return !bl || !pointInPoly(c.x - c.f[0] * 7.3, c.z - c.f[1] * 7.3, bl.polygon); }).map(c => c.bloco);
      ok('Casas: o fundo de cada casa nova toca o quarteirão do lote', naRua.length === 0, naRua);
      // perto aparecem as casas; longe, blocos simples no lugar (sem buraco no quarteirão); cada casa decide pela distância
      const salvoP = [P.x, P.z];
      P.x = -145; P.z = -43; N().simular(2); const nPerto = LOTES.casas.filter(c => c.perto).length, certoP = LOTES.casas.every(c => c.perto === (Math.hypot(P.x - c.x, P.z - c.z) < PERTO));
      const pertoOk = nPerto >= 4 && certoP && CASAS.some(m => m.visible) && LOTES.longe === NCASAS - nPerto;
      P.x = -20; P.z = 40; N().simular(2); const longeOk = LOTES.casas.every(c => !c.perto) && CASAS.every(m => !m.visible) && LOTES.longe === NCASAS && LOTES.blocos.visible;
      P.x = -125; P.z = -100; N().simular(2); const nRua = LOTES.casas.filter(c => c.perto).length, meioOk = nRua > 0 && nRua < NCASAS && LOTES.longe === NCASAS - nRua && CASAS.some(m => m.visible);
      const drawCasas = CASAS.filter(m => m.visible).length;
      P.x = salvoP[0]; P.z = salvoP[1]; N().simular(2);
      ok('Casas: perto aparecem as casas, longe os blocos simples; cada casa troca pela própria distância; no máximo 24 malhas', pertoOk && longeOk && meioOk && drawCasas <= 24 && CASAS.length <= 24, [pertoOk, longeOk, meioOk, nRua, drawCasas, CASAS.length]);
      // a pé pela frente das casas da praça (câmera vigiada)
      const pf = c => frente(c, 1.2);
      const [cA, cC, cB, cD] = ['houseA', 'houseC', 'houseB', 'houseD'].map(k => LOTES.casas.find(c => c.k === k && !c.bloco));
      P.x = pf(cA)[0]; P.z = pf(cA)[1]; N().CAM.snap = true; N().simular(5);
      const rota = [pf(cC), [-145, -37], pf(cD), pf(cB), [-145, -50]].map(([x, z]) => andarAte(x, z, .8, cam).ok);
      ok('Casas: a pé pela frente das quatro casas da praça (câmera vigiada)', rota.every(Boolean), rota);
      // a pé pela frente das 7 casas das ruas, de uma em uma, a partir da frente da casa anterior mais próxima (a 4 u o teste só anda no trecho livre)
      { const novas = LOTES.casas.filter(c => c.bloco), falhas = [];
        for (const c of novas) {
          const [fx, fz] = frente(c, 1.6), [gx, gz] = frente(c, 3.2);
          P.x = gx; P.z = gz; N().CAM.snap = true; N().simular(3);
          const r1 = andarAte(fx, fz, .8, cam, 200).ok; if (!r1) falhas.push([c.bloco, c.k]);
        }
        ok('Casas das ruas: de 3 u da frente, Nikos anda até a porta de cada uma (câmera vigiada)', falhas.length === 0 && novas.length === NCASAS - 4, falhas); }   // 7, ou 5 com as casas revisadas do 019 (Interiores 06/12)
    }
    const vasos = CERAMICO.vasos;
    ok('Cerâmico: vasos fundidos em 3 malhas (cores lisas numa só, com a cor por vértice; dourado e fogo à parte)', vasos.children.length === 3 && vasos.children.every(m => m.isMesh) && vasos.children.filter(m => m.material.vertexColors && m.geometry.attributes.color).length === 1, vasos.children.map(m => m.material.name || 'cores'));
    ok('Cerâmico: mestre e menino com corpo animado, sentados', [CERAMICO.mestre, CERAMICO.pintor].every(f => f.man && /Sitting/.test(f.cur)), [CERAMICO.mestre.cur, CERAMICO.pintor.cur]);
    const y0 = CERAMICO.roda.rotation.y, e0 = CERAMICO.fogo.scale.x; P.x = CERAMICO.frente[0]; P.z = CERAMICO.frente[1]; N().simular(30);
    ok('Cerâmico: o torno gira e o fogo do forno tremula', CERAMICO.roda.rotation.y !== y0 && CERAMICO.fogo.scale.x !== e0);
    ok('Cerâmico: oficina some e para longe (> 90 u)', (() => { const px = P.x; P.x = CERAMICO.x + 150; N().simular(3); const sumiu = !CERAMICO.mestre.g.visible; P.x = px; N().simular(3); return sumiu && CERAMICO.mestre.g.visible; })());
    // D-036: a oficina inteira some a mais de 90 u; vasos, torno e argila somem a mais de 30 u; corpos animados cortados fora da tela
    {
      const px = P.x, pz = P.z, vis = () => [CERAMICO.g.visible, ...CERAMICO.detalhes.map(o => o.visible)];
      P.x = CERAMICO.x; P.z = CERAMICO.z + 5; N().simular(2); const perto = vis();
      P.z = CERAMICO.z + 40; N().simular(2); const meio = vis();
      P.z = CERAMICO.z + 100; N().simular(2); const longe = vis();
      P.x = px; P.z = pz; N().simular(2);
      ok('Oficina: tudo perto; a 40 u só os detalhes somem; a 100 u ela some inteira', perto.every(Boolean) && meio[0] && meio.slice(1).every(v => !v) && !longe[0], { perto, meio, longe });
      const corpos = []; [CERAMICO.mestre, CERAMICO.pintor].forEach(f => f.g.traverse(o => { if (o.isSkinnedMesh) corpos.push(o.frustumCulled); }));
      ok('Oficina: corpos animados do mestre e do menino não são desenhados fora da tela', corpos.length > 0 && corpos.every(Boolean), corpos);
    }

    // andar de verdade pela rua das Oficinas até a frente da oficina (câmera vigiada, como no resto do roteiro)
    P.x = -145; P.z = -62; P.face = 0; N().CAM.snap = true; N().simular(5);
    { const r1 = andarAte(-145, -50, 0.8, cam), r2 = andarAte(CERAMICO.frente[0], CERAMICO.frente[1], 1.2, cam);
      ok('Cerâmico: a pé pela rua das Oficinas até a frente da oficina (câmera sem entrar em parede)', r1.ok && r2.ok, [r1, r2]); }

    // a atividade do vaso, só pelo teclado/botões: Enter na frente da oficina, cinco passos, pagamento
    const Dsc0 = await import('../js/sistemas/descobertas.js'); Dsc0.importarDescobertas(null); (await import('../js/missao/oficina.js')).rearmarOficina();   // rodar o teste duas vezes na mesma página (D-049)
    const obolosAntes = Dsc0.obolos();
    P.x = CERAMICO.frente[0]; P.z = CERAMICO.frente[1]; N().simular(3);
    ok('Cerâmico: aviso "Fazer um vaso com o mestre" perto da oficina', /vaso/.test($('acao').textContent), $('acao').textContent);
    N().interagir(); await sleep(20);
    ok('Cerâmico: atividade abre o quadro e prende Nikos (1 de 5, amassar)', !$('dlg').hidden && P.locked && /1 de 5/.test($('dRole').textContent));
    for (let i = 0; i < 8; i++) principal();
    ok('Cerâmico: 8 amassadas → torno (2 de 5)', /2 de 5/.test($('dRole').textContent) && !!N().tempoAtivo(), $('dRole').textContent);
    N().tempoAtivo().pos = 0; principal(); ok('Cerâmico: marcador fora da faixa não passa', /2 de 5/.test($('dRole').textContent));
    N().tempoAtivo().pos = .5; principal(); ok('Cerâmico: marcador na faixa passa → forma (3 de 5)', /3 de 5/.test($('dRole').textContent) && !N().tempoAtivo(), $('dRole').textContent);
    ok('Cerâmico: escolhas numeradas para o teclado (1, 2, 3)', [...$('dBtns').querySelectorAll('button')].every((b, i) => b.textContent.startsWith((i + 1) + '. ')));
    botao('Hídria').click(); botao('Figuras vermelhas').click();
    ok('Cerâmico: pintura → explicação das figuras vermelhas', /figuras vermelhas/i.test($('dTxt').textContent) && /4 de 5/.test($('dRole').textContent)); principal();
    ok('Cerâmico: pergunta do forno (5 de 5)', /5 de 5/.test($('dRole').textContent) && /Queimar/.test($('dWho').textContent));
    botao('Usa dois fornos').click(); ok('Cerâmico: resposta errada mostra a resposta certa', /Fecha a entrada de ar/.test($('dTxt').textContent) && /Não foi assim/.test($('dTxt').textContent)); principal();
    ok('Cerâmico: o mestre paga 3 óbolos, e eles entram na bolsa', /3 óbolos/.test($('dTxt').textContent) && Dsc0.obolos() === obolosAntes + 3 && Dsc0.feito('vaso'), [obolosAntes, Dsc0.obolos()]); principal();
    for (let i = 0; i < 100 && !CERAMICO.vasoFeito; i++) await sleep(50);
    { const v = CERAMICO.vasoFeito, [wx, wz] = v ? [v.position.x, v.position.z] : [0, 0];
      ok('Cerâmico: o vaso feito (hídria) está na prateleira, no lugar livre do andar de cima', !!v && Math.abs(wx - 1.25) < .01 && Math.abs(wz + 2.1) < .01 && Math.abs(v.position.y - 1.24) < .01 && CERAMICO.detalhes.includes(v), v && v.position.toArray()); }
    N().simular(3);
    const argilaConsumida = !CERAMICO.argila.visible;
    const xOficina = P.x;
    P.x = CERAMICO.x + 40; N().simular(3);
    P.x = xOficina; N().simular(3);
    const estadoFim = { solto: !P.locked, dialogoFechado: $('dlg').hidden, argilaConsumida, argilaOcultaAoVoltar: !CERAMICO.argila.visible, acao: $('acao').textContent };
    ok('Cerâmico: termina, mantém a argila usada ao voltar e oferece ver o vaso',
      estadoFim.solto && estadoFim.dialogoFechado && estadoFim.argilaConsumida && estadoFim.argilaOcultaAoVoltar &&
      !$('acao').hidden && /Ver o seu vaso na prateleira/.test(estadoFim.acao), estadoFim);
    { const O = await import('../js/missao/oficina.js'), antes = Dsc0.obolos(); O.rearmarOficina(); ok('Cerâmico: rearmar devolve a argila e tira o vaso da prateleira', CERAMICO.argila.visible && !CERAMICO.vasoFeito && Dsc0.obolos() === antes); }
    Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Pnyx I (D-053, lote 1): relevo, muro de contenção, bema, banco dos prítanes e acessos ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const PL = await import('../js/mundo/planta.js'), { PNYX } = await import('../js/mundo/pnyx.js'), PI = PL.PNYX_I, cfg = PI.cfg;
    ok('Pnyx I: Planta C v1.6 (PC-1.6), colina da Pnyx intacta (centro -110; 80, raios 33 × 46, altura 14) e arquitetura montada', !!cfg && PNYX.ok && PL.D.lab_revisions.some(r => r.id === 'PC-1.6') && (h => h && h.x === -110 && h.z === 80 && h.rx === 33 && h.rz === 46 && h.height === 14)(PL.D.terrain_hills.find(h => h.id === 'pnyx')), [PNYX.ok, PNYX.muro.length]);
    // relevo visual = relevo caminhável (sem rio nem fosso aqui) e nenhum degrau intransponível na área trabalhada, fora do próprio muro
    const dif = [], ingr = []; let amostras = 0;
    for (let x = -145; x <= -65; x += 1) for (let z = 40; z <= 120; z += 1) { if (PL.pnyxMasc(x, z) <= .02) continue; amostras++; if (Math.abs(PL.Hv(x, z) - PL.Hg(x, z)) > 1e-9) dif.push([x, z]); if (PL.slopeAt(x, z) > .78) ingr.push([x, z]); }
    ok('Pnyx I: relevo visual (Hv) = caminhável (Hg) e nenhum declive acima de 38° na área trabalhada', amostras > 1000 && dif.length === 0 && ingr.length === 0, { amostras, dif: dif.length, ingr: ingr.slice(0, 4) });
    // área de reunião caminhável: tudo livre exceto bema, banco e muro
    const presos = []; let n = 0;
    for (let x = -140; x <= -70; x += 1.5) for (let z = 45; z <= 110; z += 1.5) { const [u, v] = PL.pnyxUV(x, z), A = cfg.area; if (Math.hypot((u - A.u0) / A.a, v / A.b) > .7 || u < -4.5) continue; n++; if (!C.canStand(x, z)) { const o = C.solidHit(x, z, .6); if (!o || !/^(pnyx-|npc)/.test(o.tag || '')) presos.push([x, z, o && o.tag]); } }
    ok('Pnyx I: área de reunião inteira caminhável, salvo bema, banco e muro (sem pontos presos)', n > 150 && presos.length === 0, { n, presos: presos.slice(0, 4) });
    // muro de contenção bloqueia por inteiro; a abertura do acesso oriental está livre e a estrada passa por ela
    const muroOk = PNYX.muro.every(m => C.solidHit(m.x, m.z, .01)), [ax, az] = PNYX.loc(cfg.terraco.profundidade * -1 - .9, cfg.acesso.v);
    ok('Pnyx I: muro de contenção (14 trechos) bloqueia e deixa a abertura do acesso livre', PNYX.muro.length === 14 && muroOk && C.canStand(ax, az) && !C.solidHit(ax, az, 1.2), [PNYX.muro.length, muroOk, C.canStand(ax, az)]);
    // bema e banco dos prítanes: sólidos; o orador pisa no topo da bema
    const bm = PNYX.bema, bc = PNYX.banco;
    ok('Pnyx I: bema e banco dos prítanes bloqueiam; a tribuna fica 1,8 u acima do terraço', !!bm && !!bc && C.solidHit(bm.x, bm.z, .01) && C.solidHit(bc.x, bc.z, .01) && Math.abs(PNYX.tribuna.y - bm.y - 1.8) < .01, [bm && bm.y, PNYX.tribuna && PNYX.tribuna.y]);
    // estradas: a da Ágora (acesso oriental) e a das Muralhas Longas continuam atravessáveis; nenhum bloqueio novo (os da v1.5 ficam a oeste de x -170)
    const bloq = id => { const r = PL.D.roads.find(q => q.id === id), out = []; for (let i = 0; i < r.points.length - 1; i++) { const a2 = r.points[i], b2 = r.points[i + 1], nn = Math.ceil(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / .5); for (let k = 0; k <= nn; k++) { const x = a2[0] + (b2[0] - a2[0]) * k / nn, z = a2[1] + (b2[1] - a2[1]) * k / nn; if (!C.canStand(x, z)) out.push([x, z]); } } return out; };
    const bP = bloq('pnyx'), bL = bloq('longas').filter(q => q[0] > -170);
    ok('Pnyx I: estrada Ágora–Pnyx inteira livre; estrada das Muralhas Longas sem bloqueio novo (antes de x = -170)', bP.length === 0 && bL.length === 0, [bP.slice(0, 3), bL.slice(0, 3)]);
    // a pé: da Ágora até a frente da bema, pelo acesso oriental, e de lá até o alto da área e à saída para as Muralhas Longas (câmera vigiada)
    const r0 = PL.D.roads.find(q => q.id === 'pnyx').points, rota = [[-55, 28], [-90, 45], PNYX.loc(-12, -8), PNYX.loc(2, -5), PNYX.bema.L(0, 5.5), PNYX.loc(14, -2), [-110, 80], [-121, 77], PNYX.loc(14, -2), PNYX.loc(2, -5), [-90, 45]];
    P.x = r0[0][0]; P.z = r0[0][1]; N().CAM.snap = true; N().simular(5);
    for (const [x, z] of r0.slice(1)) { if (x < -88) break; andarAte(x, z, 1.1, cam, 1500); }   // pela rua (D-194): em linha reta, o canto do quarteirão 076 segurava Nikos conforme a direção inicial, com o andar antigo e com o novo
    const andou = rota.slice(1).map(([x, z]) => andarAte(x, z, 1.1, cam, 2500).ok);
    ok('Pnyx I: a pé da Ágora até a bema, ao alto da área e à saída das Muralhas Longas, e de volta (câmera vigiada)', andou.every(Boolean), andou);
    Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Pnyx I (D-053, lote 2): multidão, oradores, prítanes, escriba e cartões ----------
  {
    const { POVO, falar } = await import('../js/mundo/pnyx-povo.js'), { PNYX } = await import('../js/mundo/pnyx.js'), PL = await import('../js/mundo/planta.js'), { segNearest } = await import('../js/util.js');
    const cs = POVO.cidadaos, dEstrada = (x, z) => Math.min(...['pnyx', 'longas'].flatMap(id => { const rd = PL.D.roads.find(q => q.id === id); return rd.points.slice(0, -1).map((a2, i) => segNearest(x, z, a2[0], a2[1], rd.points[i + 1][0], rd.points[i + 1][1]).d); }));
    ok('Pnyx I: multidão de cidadãos instanciada (pelo menos 250, como no original com ~300), sem colocar ninguém em lugar proibido nem nos corredores das estradas', cs.length >= 250 && cs.every(p => C.canStand(p.x, p.z) && dEstrada(p.x, p.z) >= 2.4), [cs.length]);
    ok('Pnyx I: todos de frente para a bema; a vaga de Nikos na multidão é livre', cs.every(p => { const a2 = Math.atan2(PNYX.bema.x - p.x, PNYX.bema.z - p.z); return Math.abs(Math.atan2(Math.sin(a2 - p.rot), Math.cos(a2 - p.rot))) < 1e-6; }) && C.canStand(...POVO.vaga), [POVO.vaga]);
    ok('Pnyx: assembleia sentada com braço articulado e dois níveis do orador geral',
      POVO.assembleia?.arms === POVO.bracos && POVO.bracos.count === cs.length &&
      cs.every(p => p.assento > .5 && p.assento < .8) && POVO.oradores.geral.niveis?.levels.length === 2 &&
      cs.every(p => Math.hypot(p.x - POVO.vaga[0], p.z - POVO.vaga[1]) >= 1), [cs.length]);
    { const v = POVO.assembleia?.situacao?.();
      ok('D-210: multidão animada, com pelo menos dez ações e no máximo 16 em pé', !!v && v.pessoas === cs.length && v.emPe <= 16 && Object.keys(v.acoes).length >= 10, v); }
    // mãos: levantar uma lista, braços sobem; baixar, descem
    { const m = POVO.bracos; const { levantarMaos, atualizarBracos } = await import('../js/mundo/pnyx-povo.js'); levantarMaos(cs.map((_, i) => i % 2 === 0)); for (let i = 0; i < 60; i++) atualizarBracos(.05);
      const subiu = cs.filter(p => p.raise > .95).length; levantarMaos(null); for (let i = 0; i < 80; i++) atualizarBracos(.05); const desceu = cs.every(p => p.raise < .02);
      ok('Pnyx I: levantar e baixar as mãos (metade da multidão, depois todos baixam)', Math.abs(subiu - Math.ceil(cs.length / 2)) <= 1 && desceu && !POVO.sujo, [subiu, cs.length]); }
    const bancoReal = PNYX.banco;
    ok('Pnyx: os seis assentos usam o eixo do banco e ficam fora da tribuna', POVO.prytanes.every((f,i) => {
      const [u,v] = PNYX.local(f.g.position.x,f.g.position.z);
      return Math.abs(u-1.2)<.02 && Math.abs(v-(10+i))<.02 && Math.hypot(f.x-bancoReal.x,f.z-bancoReal.z)<2.6;
    }));
    // oradores: um de cada vez, no alto da bema; prítanes sentados no banco; escriba perto
    const orad = Object.entries(POVO.oradores), T = PNYX.tribuna;
    ok('Pnyx I: 6 oradores no lugar certo da bema (só o geral aparece sem debate); falar(id) troca de orador', orad.length === 6 && orad.every(([, f]) => Math.hypot(f.g.position.x - T.x, f.g.position.z - T.z) < .01 && Math.abs(f.g.position.y - T.y) < .01) && (falar('nicias'), POVO.ativo === 'nicias' && POVO.oradores.nicias.g.visible && !POVO.oradores.geral.g.visible) && (falar(null), POVO.oradores.geral.g.visible && POVO.ativo === 'geral'), orad.map(o => o[0]));
    ok('Pnyx I: seis prítanes sentados no banco de pedra, voltados para a encosta, e o escriba ao lado com a tábua', POVO.prytanes.length === 6 && POVO.prytanes.every(f => Math.abs(f.g.position.y + .72 - PNYX.banco.y) < .01 && f.seated) && !!POVO.escriba && Math.hypot(POVO.escriba.x - PNYX.bema.x, POVO.escriba.z - PNYX.bema.z) < 12, [POVO.prytanes.length]);
    // cartões: três, no mapa, com a região "Pnyx", todos livres e alcançáveis (o teste da Ágora os abre e fecha)
    { const { CARTOES } = await import('../js/missao/agora-lugares.js'), cp = CARTOES.filter(c => c.regiao === 'Pnyx');
      ok('Pnyx I: três cartões (colina, bema, prítanes) com a região "Pnyx", em chão livre, sem alcance sobreposto', cp.length === 3 && cp.every(c => C.canStand(c.x, c.z)) && cp.every((c, i) => cp.every((d, j) => i === j || Math.hypot(c.x - d.x, c.z - d.z) > c.r + d.r)), cp.map(c => c.id)); }
  }

  // ---------- Pnyx I (D-053, lote 3): a assembleia da Sicília, jogada pela interface ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const Dsc = await import('../js/sistemas/descobertas.js'), { ASSEMBLEIA, DEBATES } = await import('../js/missao/pnyx-assembleia.js'), { POVO } = await import('../js/mundo/pnyx-povo.js');
    const { CARTOES } = await import('../js/missao/agora-lugares.js'), { ACOES } = await import('../js/missao/agora-atividades.js'), { figuraNikos } = await import('../js/jogador/nikos.js');
    Dsc.importarDescobertas(null); ASSEMBLEIA.ms = .002;
    const ate = async (f, ms = 8000) => { for (let t = 0; t < ms && !f(); t += 10) await sleep(10); return f(); };
    const bt = txt => [...$('dBtns').querySelectorAll('button')].find(b => b.textContent.includes(txt));
    const cb = CARTOES.find(c => c.id === 'bema');
    P.x = cb.x; P.z = cb.z; P.y = C.groundY(P.x, P.z); N().simular(3);
    ok('Assembleia: o cartão da bema avisa "Ler sobre: A bema" e a ação é "Assistir à assembleia"', /A bema/.test($('acao').textContent) && ACOES.bema && ACOES.bema().l === 'Assistir à assembleia', $('acao').textContent);
    N().interagir(); await sleep(10);
    for (let i = 0; i < 6 && !bt('Assistir à assembleia'); i++) { const m = bt('Mais'); if (!m) break; m.click(); await sleep(5); }
    ok('Assembleia: o cartão leva ao botão "Assistir à assembleia" (com o menu dos debates)', !!bt('Assistir à assembleia') && DEBATES.length >= 1);
    bt('Assistir à assembleia').click(); await sleep(20);
    ok('Assembleia: o menu oferece três reuniões (a Sicília é a principal, com ★) e nenhuma é marcada como certa', DEBATES.length === 3 && !!bt('★ A expedição à Sicília') && !!bt('O trigo para o pão') && !!bt('A ponte do Erídano') && /simulação/.test($('dTxt').textContent) && /fato histórico/.test($('dTxt').textContent), [...$('dBtns').querySelectorAll('button')].map(b => b.textContent));
    bt('A expedição à Sicília').click(); await sleep(20);
    ok('Assembleia: Nikos vai para a vaga da multidão, de frente para a bema, preso e com o quadro aberto', P.locked && !$('dlg').hidden && ASSEMBLEIA.ativa && Math.hypot(P.x - POVO.vaga[0], P.z - POVO.vaga[1]) < .01 && /A assembleia está lotada/.test($('dWho').textContent), [P.x, P.z]);
    // passo a passo: oradores certos aparecem; a clepsidra não é apresentada como controle habitual
    const textos = [], falas = []; let guard = 0;
    while (!bt('Pela guerra') && guard++ < 14) { textos.push($('dTxt').textContent); falas.push(POVO.ativo); principal(); await sleep(5); }
    const tudo = textos.join(' ');
    ok('Pnyx: abertura ritual identificada como hipótese e síntese dos argumentos acessível antes do voto', /purificavam/.test(tudo) && /hipótese/.test(tudo) && !!$('dTxt').querySelector('details'));
    ok('Assembleia: ordem do dia, mapa, Nícias, Alcibíades e a segunda fala de Nícias, sem relógio de água', /Egeste/.test(tudo) && /Siracusa/.test(tudo) && /Onde fica a Sicília/.test(tudo) === false && /Nícias/.test(tudo) && /Alcibíades/.test(tudo) && !/relógio de água|clepsidra/i.test(tudo) && falas.includes('nicias') && falas.includes('alcibiades') && falas.includes('arauto'), falas);
    ok('Assembleia: o mapa da Sicília aparece no quadro do arauto', textos.length >= 3, textos.length);
    ok('Assembleia: o voto aparece com duas opções (pela guerra / contra), sem marcar nenhuma como certa', !!bt('Pela guerra') && !!bt('Contra a guerra') && ![...$('dBtns').querySelectorAll('button')].some(b => /certa|errada/i.test(b.textContent)), [...$('dBtns').querySelectorAll('button')].map(b => b.textContent));
    ASSEMBLEIA.ms = .04;   // dá tempo de observar a mão durante a chamada
    bt('Contra a guerra').click();   // vota contra: o resultado histórico tem de valer mesmo assim
    await ate(() => figuraNikos().raiseT === 1 || /Resultado/.test($('dRole').textContent));
    const nik = figuraNikos();
    N().simular(24);
    const anguloVoto = nik.arms[1].rotation.x;
    ok('Paridade: Nikos ergue o braço enquanto vota', nik.raiseT === 1 && anguloVoto < -2, anguloVoto);
    ASSEMBLEIA.ms = .002;
    await ate(() => /Resultado/.test($('dRole').textContent)); const vot = ASSEMBLEIA.contagem, rez = $('dTxt').textContent;
    ok('Assembleia: a multidão vota (contagens) e o resultado histórico vale mesmo contra o voto de Nikos', !!vot && vot[0] > vot[1] * 4 && /poucos que eram contra/.test(rez) && /plenos poderes/.test(rez) && /A favor da frota/.test(rez), vot);
    ok('Assembleia: o voto de Nikos fica registrado (contra) e a assembleia histórica destrava a oferenda a Zeus', Dsc.feito('voto_sicilia_paz') && !Dsc.feito('voto_sicilia_guerra') && Dsc.feito('assembleia') && Dsc.feito('assembleia_sicilia') && !!ACOES.zeus && ACOES.zeus().l === 'Fazer a oferenda a Zeus');
    // o resto: nota sobre as duas assembleias de Tucídides e o que aconteceu depois; no fim, solta tudo
    principal(); await sleep(5); const nota = $('dTxt').textContent; principal(); await sleep(5); const dep = $('dTxt').textContent;
    ok('Assembleia: a nota diz que o jogo juntou as duas assembleias de Tucídides e o desfecho (413 a.C.) é contado', /duas assembleias/.test(nota) && /livro VI/.test(nota) && /413 a\.C\./.test(dep), [nota.slice(0, 50), dep.slice(0, 50)]);
    bt('Voltar à colina').click(); await sleep(20);
    ok('Assembleia: ao terminar, Nikos volta ao ponto de onde saiu, os controles são liberados, o orador geral volta e as mãos estão baixadas', !P.locked && $('dlg').hidden && !ASSEMBLEIA.ativa && Math.hypot(P.x - cb.x, P.z - cb.z) < .01 && POVO.ativo === 'geral' && POVO.cidadaos.every(p => p.target === 0) && (!figuraNikos() || figuraNikos().raiseT === 0), [P.x, P.z, POVO.ativo]);
    // revisitar: de novo, votando a favor desta vez; o último voto vale
    N().simular(3); N().interagir(); await sleep(10);
    for (let i = 0; i < 6 && !bt('Assistir à assembleia'); i++) { const m = bt('Mais'); if (!m) break; m.click(); await sleep(5); }
    bt('Assistir à assembleia').click(); await sleep(20); bt('A expedição à Sicília').click(); await sleep(20); guard = 0; while (!bt('Pela guerra') && guard++ < 14) { principal(); await sleep(5); }
    bt('Pela guerra').click(); await ate(() => /Resultado/.test($('dRole').textContent)); const rez2 = $('dTxt').textContent;
    ok('Assembleia: dá para revisitar; o novo voto substitui o anterior ("Nikos votou com a maioria")', /votou com a maioria/.test(rez2) && Dsc.feito('voto_sicilia_guerra') && !Dsc.feito('voto_sicilia_paz'));
    for (let i = 0; i < 3 && !bt('Voltar à colina'); i++) { principal(); await sleep(5); } if (bt('Voltar à colina')) bt('Voltar à colina').click(); await sleep(20);
    ok('Assembleia: encerrada de novo, sem travar (controles liberados)', !P.locked && $('dlg').hidden);
    ASSEMBLEIA.ms = 1; Dsc.importarDescobertas(null); Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Pnyx I (D-053, lote 4): debates sobre o trigo e a ponte (simulações), mesma mecânica ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const Dsc = await import('../js/sistemas/descobertas.js'), { ASSEMBLEIA } = await import('../js/missao/pnyx-assembleia.js'), { POVO } = await import('../js/mundo/pnyx-povo.js'), { CARTOES } = await import('../js/missao/agora-lugares.js'), { ACOES } = await import('../js/missao/agora-atividades.js');
    Dsc.importarDescobertas(null); ASSEMBLEIA.ms = .002;
    const ate = async (f, ms = 8000) => { for (let t = 0; t < ms && !f(); t += 10) await sleep(10); return f(); };
    const botoes = () => [...$('dBtns').querySelectorAll('button')], bt = txt => botoes().find(b => b.textContent.includes(txt)), cb = CARTOES.find(c => c.id === 'bema');
    const abrir = async nome => { P.x = cb.x; P.z = cb.z; P.y = C.groundY(P.x, P.z); N().simular(3); N().interagir(); await sleep(10); for (let i = 0; i < 6 && !bt('Assistir à assembleia'); i++) { const m = bt('Mais'); if (!m) break; m.click(); await sleep(5); } bt('Assistir à assembleia').click(); await sleep(15); bt(nome).click(); await sleep(15); };
    const percorrer = async () => { const textos = [], quem = []; let g = 0; while (botoes().length < 2 && g++ < 14) { textos.push($('dTxt').textContent); quem.push(POVO.ativo); principal(); await sleep(5); } return { textos: textos.join(' '), quem }; };
    for (const [nome, id, esperados, opA, opB] of [['O trigo para o pão', 'trigo', /pão|trigo|mar Negro/, 'A cidade compra e guarda trigo', 'Incentivar os comerciantes'], ['A ponte do Erídano', 'ponte', /ponte|Erídano|Panateneias/, 'Reformar a ponte inteira', 'Só os reparos indispensáveis']]) {
      await abrir(nome); const abriu = P.locked && ASSEMBLEIA.ativa && ASSEMBLEIA.debate === id;
      const { textos, quem } = await percorrer();
      ok('Debate ' + id + ': abre numa assembleia comum (não a da Sicília), avisa que é simulação, ouve dois oradores e não usa relógio de água', abriu && /simulação/.test(textos) && esperados.test(textos) && /outro dia/.test(textos) && quem.includes('orador1') && quem.includes('orador2') && !/relógio de água|clepsidra/i.test(textos), quem);
      ok('Debate ' + id + ': duas opções de voto, sem "certa" nem "errada"', !!bt(opA) && !!bt(opB) && !botoes().some(b => /certa|errada/i.test(b.textContent)), botoes().map(b => b.textContent));
      bt(opB).click(); await ate(() => /Resultado/.test($('dRole').textContent)); const cont = ASSEMBLEIA.contagem, rez = $('dTxt').textContent;
      ok('Debate ' + id + ': a multidão vota; o resultado é da maioria e nada diz que alguém acertou ou errou', cont[0] > 0 && cont[1] > 0 && /venceu/.test(rez) && /Nikos votou com a (maioria|minoria)/.test(rez) && !/Isso mesmo|Não foi assim|resposta certa/i.test(rez) && Math.abs(cont[0] + cont[1] - POVO.n) < POVO.n * .1, cont);
      ok('Debate ' + id + ': voto registrado, reunião acompanhada, e a Sicília (Zeus) NÃO é destravada por ele', Dsc.feito('voto_' + id + '_' + (id === 'trigo' ? 'incentivar' : 'reparos')) && Dsc.feito('assembleia_' + id) && !Dsc.feito('assembleia') && !ACOES.zeus());
      for (let i = 0; i < 3 && !bt('Voltar à colina'); i++) { principal(); await sleep(5); } bt('Voltar à colina').click(); await sleep(20);
      ok('Debate ' + id + ': ao terminar, Nikos volta ao ponto de partida, controles liberados e mãos baixadas', !P.locked && $('dlg').hidden && !ASSEMBLEIA.ativa && Math.hypot(P.x - cb.x, P.z - cb.z) < .01 && POVO.cidadaos.every(p => p.target === 0) && POVO.ativo === 'geral');
    }
    // depois dos alternativos, a Sicília continua disponível e destrava Zeus
    await abrir('A expedição à Sicília'); let g2 = 0; while (!bt('Pela guerra') && g2++ < 14) { principal(); await sleep(5); } bt('Pela guerra').click(); await ate(() => /Resultado/.test($('dRole').textContent));
    ok('Assembleia: depois dos debates alternativos, a Sicília continua na narrativa principal e destrava a oferenda a Zeus', Dsc.feito('assembleia') && !!ACOES.zeus() && Dsc.feito('assembleia_trigo') && Dsc.feito('assembleia_ponte') && Dsc.feito('assembleia_sicilia'));
    for (let i = 0; i < 4 && !bt('Voltar à colina'); i++) { principal(); await sleep(5); } if (bt('Voltar à colina')) bt('Voltar à colina').click(); await sleep(20);
    ASSEMBLEIA.ms = 1; Dsc.importarDescobertas(null); Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Pnyx I (D-053, lote 5): integração com o jantar da família e com a oferenda a Zeus ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const Dsc = await import('../js/sistemas/descobertas.js'), { ASSEMBLEIA } = await import('../js/missao/pnyx-assembleia.js'), { CARTOES } = await import('../js/missao/agora-lugares.js'), { ACOES } = await import('../js/missao/agora-atividades.js'), { JANTAR } = await import('../js/mundo/casa-detalhes.js');
    Dsc.importarDescobertas(null); ASSEMBLEIA.ms = .002;
    const ate = async (f, ms = 8000) => { for (let t = 0; t < ms && !f(); t += 10) await sleep(10); return f(); };
    const botoes = () => [...$('dBtns').querySelectorAll('button')], bt = txt => botoes().find(b => b.textContent.includes(txt));
    const noCartao = async id => { const c = CARTOES.find(q => q.id === id); P.x = c.x; P.z = c.z; P.y = C.groundY(P.x, P.z); N().simular(3); N().interagir(); await sleep(10); return c; };
    const jogar = async (nome, voto) => { await noCartao('bema'); for (let i = 0; i < 6 && !bt('Assistir à assembleia'); i++) { const m = bt('Mais'); if (!m) break; m.click(); await sleep(5); } bt('Assistir à assembleia').click(); await sleep(15); bt(nome).click(); await sleep(15);
      let g = 0; while (botoes().length < 2 && g++ < 14) { principal(); await sleep(5); } bt(voto).click(); await ate(() => /Resultado/.test($('dRole').textContent));
      for (let i = 0; i < 4 && !bt('Voltar à colina'); i++) { principal(); await sleep(5); } bt('Voltar à colina').click(); await sleep(20); };
    const jantar = async () => { await noCartao('jantar'); for (let i = 0; i < 6 && !bt('Jantar com a família'); i++) { const m = bt('Mais'); if (!m) break; m.click(); await sleep(5); } bt('Jantar com a família').click(); await sleep(15);
      let relato = '', g = 0; while (g++ < 40 && !bt('Boa noite')) { if (/Como foi na Pnyx/.test($('dWho').textContent)) relato = $('dTxt').textContent; if (botoes().length > 1) botoes()[0].click(); else principal(); await sleep(8); if (/Como foi na Pnyx/.test($('dWho').textContent) && !relato) relato = $('dTxt').textContent; }
      if (bt('Boa noite')) bt('Boa noite').click(); await sleep(20); return relato; };
    // 1) Nikos não foi à Pnyx: a mãe pergunta se ele foi, e ele diz que não
    const r1 = await jantar();
    ok('Jantar: sem ter ido à Pnyx, Nikos diz à mãe que ainda não foi (e o jogo segue coerente)', /Você foi à Pnyx hoje/.test(r1) && /Não fui, mãe/.test(r1) && !/levantou a mão/.test(r1) && !P.locked && Dsc.feito('jantar'), r1.slice(0, 80));
    // 2) votou contra a guerra na Sicília: o relato traz o voto
    Dsc.importarDescobertas(null); await jogar('A expedição à Sicília', 'Contra a guerra'); const r2 = await jantar();
    ok('Jantar: depois de votar contra a guerra, o relato da mãe traz o voto de Nikos (com os poucos que queriam ficar)', /contra a guerra/.test(r2) && /poucos que queriam ficar/.test(r2) && /Nícias falou contra/.test(r2) && !P.locked, r2.slice(0, 120));
    // 3) revisitou e votou a favor, e ainda acompanhou o debate do trigo: o último voto vale e a outra reunião aparece
    await jogar('O trigo para o pão', 'Incentivar os comerciantes'); await jogar('A expedição à Sicília', 'Pela guerra'); const r3 = await jantar();
    ok('Jantar: com o último voto (pela guerra) e a menção à reunião sobre o preço do pão, a história continua coerente', /pela guerra/.test(r3) && !/contra a guerra/.test(r3) && /preço do pão/.test(r3) && !P.locked && $('dlg').hidden, r3.slice(0, 120));
    ok('Zeus: depois da assembleia histórica, a oferenda a Zeus fica disponível; as outras atividades da Ágora seguem intactas', !!ACOES.zeus() && ACOES.zeus().l === 'Fazer a oferenda a Zeus' && !!ACOES.casa, ACOES.zeus && ACOES.zeus() && ACOES.zeus().l);
    ASSEMBLEIA.ms = 1; Dsc.importarDescobertas(null); void JANTAR; Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Ágora (Fase 6.1): prédios, monumentos, pessoas, circulação ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const { AGORA } = await import('../js/mundo/agora.js'), { MERCADO } = await import('../js/mundo/mercado.js');
    const { LOC, D, Hg: Hh } = await import('../js/mundo/planta.js'), { OCLUSORES } = await import('../js/mundo/colisao.js'), { pointInPoly } = await import('../js/util.js');
    const pre = AGORA.predios, sol = (x, z) => C.solidHit(x, z, .01);
    const ESTOAS = ['royal_stoa', 'painted_stoa', 'zeus_stoa', 'south_stoa'];
    ok('Ágora: prédios e monumentos montados (Hefesteion, Tholos, Bouleutério, Heliaia, Fonte, 4 estoas, 2 altares, Epônimos, Tiranicidas, marco)',
      ['hephaestus', 'tolos', 'bouleuterio', 'heliaia', 'fountain', ...ESTOAS, 'altar', 'zeus_altar', 'eponymous', 'tyrannicides', 'horos'].every(k => pre[k]), Object.keys(pre));
    const [templo, real, pintada] = await Promise.all([AGORA.hefesteionGLB, AGORA.estoaRealGLB, AGORA.estoaPintadaGLB]);
    const pp = AGORA.entradas.painted_stoa;
    const ep = pre.painted_stoa;
    ok('Estoa Pintada: entrada por um vão, salão caminhável e paredes sólidas',
      pintada && C.canStand(...pp.porta) && C.canStand(...pp.dentro) &&
      !C.canStand(ep.x, ep.z + 2.46) && !C.canStand(ep.x, ep.z - 2.71) &&
      C.groundY(...pp.dentro) === pintada.position.y + .638);
    ok('Ágora: quatro estoas montadas, uma por lote', AGORA.estoasGLB && AGORA.conjuntosEstoa.length === 4 && AGORA.conjuntosEstoa.every(c => c.ims.length > 0) && new Set(AGORA.conjuntosEstoa.map(c => `${c.x},${c.z}`)).size === 4, [AGORA.estoasGLB, AGORA.conjuntosEstoa.length]);
    ok('Hefesteion e Estoa Real: modelos locais carregados e 34 mais 8 colunas com colisão', templo && real && C.COLLIDERS.filter(c => c.tag === 'hefesteion-coluna').length === 34 && C.COLLIDERS.filter(c => c.tag === 'estoa-real-coluna').length === 8);
    if (templo && real) {
      const x = pre.hephaestus.x, z = pre.hephaestus.z, xr = pre.royal_stoa.x, zr = pre.royal_stoa.z;
      const e = AGORA.entradas;
      ok('Hefesteion: cela visitável, laterais e porta posterior bloqueadas', C.canStand(...e.hephaestus.porta) && C.canStand(...e.hephaestus.dentro) && !C.canStand(x, z + 1.65) && !C.canStand(x - 6.2, z) && C.groundY(x, z) === templo.position.y + .785);
      ok('Estoa Real: vão e salão livres, colunas e paredes bloqueadas', C.canStand(...e.royal_stoa.porta) && C.canStand(...e.royal_stoa.dentro) && !C.canStand(xr + .975, zr + 2.14) && !C.canStand(xr, zr - 2.44) && C.groundY(xr, zr) === real.position.y + .473);
    }
    // D-097: aviso de lugar no alto, interior da Estoa Real e estátuas de culto do Hefesteion
    { const { lugarEm } = await import('../js/ui/onde.js');
      const r = [[-35, -35], [-25, -20], [75, 88], [-130, -60], [-73, -65]].map(p => lugarEm(...p).nome);
      ok('Onde estou: via, região e prédio pelo nome', r.join('|') === 'Via Panatenaica|Ágora|Partenon|Cerâmico|Stoa Real' && lugarEm(75, 88).area === 'Acrópole', r);
      P.x = -35; P.z = -35; P.y = C.groundY(P.x, P.z); N().simular(2);
      ok('Onde estou: o nome aparece no alto da tela', document.getElementById('ondeNome').textContent === 'Via Panatenaica' && !document.getElementById('onde').hidden);
      await AGORA.estatuasHefesteion; const nomes = []; N().scene.traverse(o => { if (o.name.startsWith('culto-')) nomes.push(o.name); });
      ok('Hefesteion: estátuas de Hefesto e Atena no fundo da cela', nomes.sort().join() === 'culto-atena,culto-hefesto' && !C.canStand(pre.hephaestus.x - 5.45, pre.hephaestus.z), nomes);
      const zr = pre.royal_stoa.z, xr = pre.royal_stoa.x;
      ok('Estoa Real: painéis de leis entre as colunas, entrada e corredor livres', !C.canStand(xr - 3.9, zr + 2) && !C.canStand(xr + 3.9, zr + 2) && C.canStand(xr, zr + 2.1) && C.canStand(xr, zr + 1.2) && C.canStand(xr - 2.9, zr - 1) && [-7, -3.9, 3.9, 6].every(d => C.canStand(xr + d, zr + 1.05))); }
    // cada volume sólido bloqueia em todo o lote (grade de 0,5 u)
    const furos = [];
    for (const k of ['eponymous', 'tyrannicides', 'zeus_altar']) {
      const b = pre[k]; for (let x = b.x - b.w / 2 + .3; x < b.x + b.w / 2 - .2; x += .5) for (let z = b.z - b.d / 2 + .3; z < b.z + b.d / 2 - .2; z += .5) if (!sol(x, z)) furos.push([k, +x.toFixed(1), +z.toFixed(1)]);
    }
    ok('Ágora: lotes de edifícios e monumentos sólidos bloqueiam em toda a área', furos.length === 0, furos.slice(0, 6));
    { const g = await AGORA.tiranicidasGLB, t = pre.tyrannicides, malhas = []; if (g) g.traverse(o => { if (o.isMesh) malhas.push(o); });
      ok('Tiranicidas: as duas estátuas de bronze sobre o pedestal de 3,6 × 2,6 u, com a frente livre (D-098)', !!g && ['harmodio', 'aristogiton'].every(n => g.getObjectByName(n)) && malhas.every(m => m.material.map && m.material.normalMap) &&
        t.w === 3.6 && t.d === 2.6 && !C.canStand(t.x, t.z) && C.canStand(t.x, t.z + 3.4), malhas.length); }
    // D-095: Fonte, Altar dos Doze Deuses e Estoa Sul passaram a ser visitáveis
    { const F = AGORA.entradas.fonte, f = pre.fountain;
      ok('Fonte: entrada e sala central livres; bacias, paredes e colunas bloqueiam', C.canStand(...F.porta) && C.canStand(...F.dentro) &&
        !C.canStand(f.x - 3, f.z + .5) && !C.canStand(f.x + 3, f.z + .5) && !C.canStand(f.x, f.z + 3.3) && !C.canStand(f.x + 4.8, f.z) && !C.canStand(f.x + 1.75, f.z - 2.55) &&
        Math.abs(C.groundY(...F.dentro) - (Hh(f.x, f.z) + .5)) < .01); }
    { const A = AGORA.entradas.altar, a = pre.altar;
      ok('Altar dos Doze Deuses: entra-se só pelo vão oeste; placas, altar e base de Leagros bloqueiam', C.canStand(...A.porta) && C.canStand(...A.dentro) &&
        [[0, -2.33], [0, 2.33], [2.33, 0], [-2.33, 1.6], [-2.33, -1.6], [0, 0], [-3.13, 1.35]].every(([dx, dz]) => !C.canStand(a.x + dx, a.z + dz))); }
    { const E = AGORA.estoaSul, S = AGORA.entradas.south_stoa, s = pre.south_stoa;
      const portas = E.salas.every(q => C.canStand(q.porta, E.zSala + .13) && C.canStand(q.porta, E.zSala + 1.2));
      ok('Estoa Sul: pórtico e as 8 salas com porta livres; paredes, divisórias e colunas bloqueiam', E.salas.length === 8 && portas && C.canStand(...S.porta) && C.canStand(...S.dentro) &&
        !C.canStand(s.x, s.z + s.d / 2 - .25) && !C.canStand(s.x - s.w / 2 + .2, s.z) && !C.canStand(E.salas[3].a, E.zSala + 1.5) && !C.canStand(s.x - s.w / 2 + .55, E.zCol), [E.salas.length, portas]); }
    // Estoa de Zeus (D-088): entra-se pela colunata; paredes, bancos e colunas bloqueiam; o salão é livre e tem piso a 0,68 u
    { const { ESTOA_ZEUS, medidasEstoaZeus } = await import('../js/mundo/estoa-zeus.js'), m = medidasEstoaZeus(), E = ESTOA_ZEUS, zs = E.zsColunas || [];
      const livre = [[m.colunata, m.L.z], [m.meio + 1.3, m.L.z - 3], [m.meio - 1.2, m.L.z + 4], [m.meio, m.L.z]].every(([x, z]) => C.canStand(x, z));   // vão da colunata e o salão
      const bloqueia = [[m.fundo - .2, m.L.z], [m.L.x, m.norte + .4], [m.L.x, m.sul - .4], [m.fundo + .4, m.L.z], [m.colunata, m.L.z - 1], ...zs.map(z => [m.meio, z])].every(([x, z]) => !C.canStand(x, z));
      const piso = Math.abs(C.groundY(m.meio + 1.3, m.L.z - 3) - (E.y0 + m.piso)) < .01;
      ok('Estoa de Zeus: colunata e salão livres; paredes, bancos, colunas internas e da frente bloqueiam; piso do salão', E.pronto && zs.length === 4 && E.colunas.length >= 3 && livre && bloqueia && piso, { livre, bloqueia, piso, colunas: zs.length }); }
    // Tholos: parede inteira (menos a porta), porta e interior livres, mesa bloqueia
    const Wt = (e, lx, lz) => [LOC[e.id].x + lx * Math.cos(e.ry) + lz * Math.sin(e.ry), LOC[e.id].z - lx * Math.sin(e.ry) + lz * Math.cos(e.ry)];
    const eT = { id: 'tholos', ry: AGORA.entradas.tolos.ry }, RT = AGORA.entradas.tolos.R;
    { const furosT = []; for (let a = .45; a < Math.PI * 2 - .45; a += .05) if (C.canStand(...Wt(eT, Math.sin(a) * RT, Math.cos(a) * RT))) furosT.push(+a.toFixed(2));
      const T = AGORA.entradas.tolos, cols = [0, 60, 120, 180, 240, 300].map(a => [LOC.tholos.x + 2.85 * Math.cos(a * Math.PI / 180), LOC.tholos.z - 2.85 * Math.sin(a * Math.PI / 180)]);
      ok('Tholos: a parede bloqueia em volta toda; a porta e o meio ficam livres; as mesas, a estante, a balança e as 6 colunas bloqueiam (D-096)', furosT.length === 0 && C.canStand(...T.porta) && C.canStand(...T.passo) && C.canStand(...T.dentro) && !C.canStand(...T.mesa) && !C.canStand(...Wt(eT, 0, -5.0)) && !C.canStand(...Wt(eT, 5.0, 0)) && cols.every(c => !C.canStand(...c)), furosT); }
    ok('Tholos: porta a leste (D-096)', Math.abs(AGORA.entradas.tolos.porta[0] - LOC.tholos.x - AGORA.entradas.tolos.R) < .01 && Math.abs(AGORA.entradas.tolos.porta[1] - LOC.tholos.z) < .01, AGORA.entradas.tolos.porta);
    // bouleutério e heliaia: paredes e móveis bloqueiam, entradas livres
    { const B = AGORA.entradas.bouleuterio, H = AGORA.entradas.heliaia, eB = { id: 'bouleuterion', ry: B.ry }, eH = { id: 'heliaia', ry: H.ry };
      ok('Bouleutério: fundo, laterais e degraus bloqueiam; frente aberta e sala livres', !C.canStand(...Wt(eB, 0, -6.2)) && !C.canStand(...Wt(eB, 7.2, 0)) && !C.canStand(...Wt(eB, -7.2, 0)) && !C.canStand(...Wt(eB, 3, -4)) && C.canStand(...B.fora) && C.canStand(...B.dentro) && C.canStand(...Wt(eB, -3, 2.6)), [B.fora, B.dentro]);
      ok('Heliaia: paredes, bancos e tribunas bloqueiam; porta e corredor livres', !C.canStand(...Wt(eH, 0, -4.7)) && !C.canStand(...Wt(eH, 6.8, 0)) && !C.canStand(...Wt(eH, -4, -.9)) && !C.canStand(...Wt(eH, 2.4, -3)) && !C.canStand(...Wt(eH, 0, -1.55)) && C.canStand(...H.porta) && C.canStand(...H.dentro) && C.canStand(...Wt(eH, 1.5, -2)), [H.porta, H.dentro]); }   // D-095: a mesa das urnas fica no meio
    for (const c of await testarCarpintaria()) ok(c.nome, c.ok, c.info);   // D-158
    for (const c of await testarCurtume()) ok(c.nome, c.ok, c.info);   // D-159
    for (const c of await testarPatio()) ok(c.nome, c.ok, c.info);   // D-160
    for (const c of [...await testarCantaria(), ...await testarEira(), ...await testarSitio(), ...await testarVinhas(), ...await testarLongas(), ...await testarRio(), ...await testarCachorros()]) ok(c.nome, c.ok, c.info);   // D-161 a D-168
    { const v = await vistasTapadasPelaPrisao(); ok('Prisão: a câmera não entra no telhado nem deixa o prédio na frente de Nikos (NIK-020)', v.vistas > 500 && v.tapadas === 0, v); }
    // circulação (grade de 1 m): do centro da praça a cada entrada, a cada barraca, às hermas, às frentes das estoas e dos monumentos
    {
      const frente = e => { const E = AGORA.estoas.find(q => q.id === e); return [E.x + Math.sin(E.ry) * (E.prof / 2 + 2), E.z + Math.cos(E.ry) * (E.prof / 2 + 2)]; };
      const alvos = { 'salão da estoa de Zeus': (await import('../js/mundo/estoa-zeus.js')).ESTOA_ZEUS.entrada.dentro, tholos: AGORA.entradas.tolos.dentro, bouleuterio: AGORA.entradas.bouleuterio.dentro, heliaia: AGORA.entradas.heliaia.dentro, fonte: AGORA.entradas.fonte.fora,
        hermas: [LOC.herms.x, LOC.herms.z + 3], altar: [LOC.altar.x, LOC.altar.z + 4], tiranicidas: [LOC.tyrannicides.x, LOC.tyrannicides.z + 3], epônimos: [LOC.eponymous.x + 3.5, LOC.eponymous.z], marco: [LOC.horos.x, LOC.horos.z - 2], zeus: [pre.zeus_altar.x + 3, pre.zeus_altar.z],
        ...Object.fromEntries(ESTOAS.map(e => [e, frente(e)])), ...Object.fromEntries(Object.entries(MERCADO).map(([k, v]) => ['barraca ' + k, v.frente])) };
      const X0 = -125, Z0 = -90, W = 160, H2 = 150, d = new Int16Array(W * H2).fill(-1), q = [[Math.round(LOC.agora.x - X0), Math.round(LOC.agora.z - Z0)]]; d[q[0][1] * W + q[0][0]] = 0;
      for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= W || nb >= H2 || d[nb * W + na] >= 0 || !C.canStand(X0 + na, Z0 + nb)) continue; d[nb * W + na] = d[b * W + a] + 1; q.push([na, nb]); } }
      const longe = [], inacessiveis = [];
      for (const [nome, [x, z]] of Object.entries(alvos)) {
        let melhor = -1; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = d[(Math.round(z - Z0) + b) * W + Math.round(x - X0) + a]; if (v >= 0 && (melhor < 0 || v < melhor)) melhor = v; }
        if (melhor < 0) inacessiveis.push(nome); else if (melhor > 200) longe.push([nome, melhor]);
      }
      ok('Ágora: do centro da praça dá para chegar andando a cada prédio, monumento, barraca e às hermas (sem bolsões)', inacessiveis.length === 0 && longe.length === 0, { inacessiveis, longe });
    }
    // nenhum prédio sobre outro, sobre a praça central ou sobre um quarteirão
    {
      const ks = Object.keys(pre), sobre = [];
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = pre[ks[i]], b = pre[ks[j]]; if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - .05 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - .05) sobre.push([ks[i], ks[j]]); }
      const c = LOC.agora, praca = ks.filter(k => Math.abs(pre[k].x - c.x) < pre[k].w / 2 + 14 && Math.abs(pre[k].z - c.z) < pre[k].d / 2 + 14);
      const emQuarteirao = ks.filter(k => { const b = pre[k]; return D.urban_blocks.some(u => [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].some(([sx, sz]) => pointInPoly(b.x + sx * b.w / 2, b.z + sz * b.d / 2, u.polygon))); });
      ok('Ágora: nenhum prédio sobre outro, sobre a praça central (14 u livres do centro) ou sobre um quarteirão', sobre.length === 0 && praca.length === 0 && emQuarteirao.length === 0, { sobre, praca, emQuarteirao });
    }
    // nada flutua nem está enterrado: de baixo do chão, o primeiro raio encontra pedra encostada no chão; de cima, a pedra passa de 1 u do chão (o pedestal dos Tiranicidas tem 0,8 u na prancha, D-098)
    {
      const rc = new THREE.Raycaster(), V = THREE.Vector3, pts = [], falhas = [];
      const alvo = [...OCLUSORES.filter(o => o.visible), ...AGORA.conjuntosEstoa[ESTOAS.indexOf('zeus_stoa')].ims, ...AGORA.conjuntosEstoa[ESTOAS.indexOf('south_stoa')].ims];   // a de Zeus não tem mais a caixa invisível (D-088): vale o próprio modelo
      for (const modelo of [templo, real, pintada]) if (modelo) {
        modelo.updateMatrixWorld(true);
        modelo.traverse(o => { if (o.isMesh) alvo.push(o); });
      }
      for (const c of AGORA.telhados) if (['fountain', 'south_stoa', 'heliaia', 'tolos'].includes(c.id)) alvo.push(c.mesh);   // D-095: coberturas também contam
      for (const k of ['hephaestus', ...ESTOAS, 'bouleuterio', 'heliaia', 'fountain', 'altar', 'tyrannicides', 'zeus_altar']) { const b = pre[k]; const ins = k === 'bouleuterio' ? .25 : k === 'heliaia' ? .3 : k === 'altar' ? .17 : .7; const dz = k === 'zeus_stoa' ? -1 : 0, hd = k === 'zeus_stoa' ? b.d / 2 - 1 : b.d / 2;   // o modelo da de Zeus ocupa z −59…−41 (o lote vai a −39)
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push([k, b.x + sx * (b.w / 2 - ins), b.z + dz + sz * (hd - ins)]); }
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push(['eponymous', pre.eponymous.x - .42 + sx * .55, pre.eponymous.z + sz * 4.8]);   // o pedestal
      for (const a of [1.5, 3.1, 4.7]) pts.push(['tolos', ...Wt(eT, Math.sin(a) * 5.0, Math.cos(a) * 5.0)]);
      for (const [k, x, z] of pts) {
        const g = Hh(x, z);
        rc.set(new V(x, g - 6, z), new V(0, 1, 0)); rc.far = 40; const baixo = rc.intersectObjects(alvo, false)[0];
        rc.set(new V(x, g + 40, z), new V(0, -1, 0)); rc.far = 80; const cima = rc.intersectObjects(alvo, false)[0];
        if (!baixo || baixo.point.y > g + .3) falhas.push([k, 'flutua', +x.toFixed(1), +z.toFixed(1), baixo && +(baixo.point.y - g).toFixed(2)]);
        else if (!cima || cima.point.y < g + (k === 'tyrannicides' ? .75 : 1)) falhas.push([k, 'enterrado', +x.toFixed(1), +z.toFixed(1), cima && +(cima.point.y - g).toFixed(2)]);
      }
      ok('Ágora: nenhum prédio flutua nem fica enterrado (raios por baixo e por cima nos cantos)', falhas.length === 0, falhas.slice(0, 6));
    }
    // a pé pelas portas, com a câmera vigiada, em terceira e em primeira pessoa
    const rotaA = (pontos) => { const r = []; P.x = pontos[0][0]; P.z = pontos[0][1]; N().CAM.snap = true; N().simular(5); for (const [x, z] of pontos.slice(1)) r.push(andarAte(x, z, .7, cam).ok); return r; };
    const eB2 = { id: 'bouleuterion', ry: AGORA.entradas.bouleuterio.ry }, eH2 = { id: 'heliaia', ry: AGORA.entradas.heliaia.ry }, ent = AGORA.entradas;
    for (const primeira of [false, true]) {
      N().CAM.first = primeira; const rot = primeira ? ' (primeira pessoa)' : '';
      // D-096: a coluna do leste fica diante da porta; passa-se pelo lado dela e anda-se pelo meio
      const rT = rotaA([ent.tolos.fora, ent.tolos.porta, ent.tolos.passo, ent.tolos.dentro, Wt(eT, 0, -1.8), ent.tolos.dentro, ent.tolos.passo, ent.tolos.porta, ent.tolos.fora]);
      ok('Tholos: a pé pela porta, dentro e de volta' + rot + ' (câmera vigiada)', rT.every(Boolean), rT);
      const rB = rotaA([ent.bouleuterio.fora, ent.bouleuterio.dentro, Wt(eB2, -4.5, 2.6), ent.bouleuterio.dentro, ent.bouleuterio.fora]);
      ok('Bouleutério: a pé pela frente aberta, na sala e de volta' + rot + ' (câmera vigiada)', rB.every(Boolean), rB);
      // D-095: a mesa das urnas fica no meio do pátio; passa-se ao lado dela
      const rH = rotaA([ent.heliaia.fora, ent.heliaia.porta, ent.heliaia.dentro, Wt(eH2, 1.5, -.5), Wt(eH2, 1.5, -2.3), Wt(eH2, 1.5, -.5), ent.heliaia.dentro, ent.heliaia.porta, ent.heliaia.fora]);
      ok('Heliaia: a pé pela porta, pelo corredor dos bancos e de volta' + rot + ' (câmera vigiada)', rH.every(Boolean), rH);
      for (const [id, nome] of [['fonte', 'Fonte'], ['altar', 'Altar dos Doze Deuses']]) {
        const e = ent[id], r = rotaA([e.fora, e.porta, e.dentro, e.porta, e.fora]);
        ok(nome + ': a pé até o interior e de volta' + rot + ' (câmera vigiada)', r.every(Boolean), r);
      }
      { const e = ent.south_stoa, q = AGORA.estoaSul.salas[2], z = AGORA.estoaSul.zSala;
        const r = rotaA([e.fora, e.porta, e.dentro, [q.porta, z - .8], [q.porta, z + 1.2], [q.porta, z - .8], e.dentro, e.porta, e.fora]);
        ok('Estoa Sul: a pé pela colunata, até a sala dos pesos e medidas e de volta' + rot + ' (câmera vigiada)', r.every(Boolean), r); }
      for (const [id, nome] of [['hephaestus', 'Hefesteion'], ['royal_stoa', 'Estoa Real']]) {
        const e = ent[id], r = e ? rotaA([e.fora, e.porta, e.dentro, e.porta, e.fora]) : [];
        ok(nome + ': a pé até o interior e de volta' + rot, r.length === 4 && r.every(Boolean), r);
      }
    }
    N().CAM.first = false;
    // telhados translúcidos só com Nikos embaixo
    { const tl = id => AGORA.telhados.find(t => t.id === id).mesh.material.opacity;
      const V = THREE.Vector3, fixa = N().CAM.fixo;
      // D-096: na sala do Tólos a cobertura fica opaca (veem-se as vigas); vista de cima, fica translúcida
      P.x = ent.tolos.dentro[0]; P.z = ent.tolos.dentro[1]; const yT = C.groundY(P.x, P.z);
      N().CAM.fixo = { pos: new V(P.x, yT + 16, P.z), alvo: new V(P.x - 2, yT + 1, P.z), corte: true }; N().simular(25); const t1 = tl('tolos');
      P.x = ent.bouleuterio.dentro[0]; P.z = ent.bouleuterio.dentro[1];
      const y = C.groundY(P.x, P.z);
      const enquadrar = h => { N().CAM.fixo = { pos: new V(P.x, y + h, P.z), alvo: new V(P.x - 2, y + 1, P.z), corte: true }; N().simular(25); };
      enquadrar(9); const b1 = tl('bouleuterio'), t2 = tl('tolos');
      enquadrar(2); const interior = tl('bouleuterio');
      N().CAM.fixo = fixa;
      P.x = ent.bouleuterio.fora[0]; P.z = ent.bouleuterio.fora[1]; N().simular(25); const b2 = tl('bouleuterio');
      ok('Ágora: cobertura do Bouleutério translúcida vista de cima e opaca na sala', t1 < .5 && b1 < .5 && t2 === 1 && b2 === 1 && interior === 1, [t1, b1, t2, b2, interior]); }
    // pessoas por distância e pela tela: sentados nos prédios, somem longe; conselho, prítanes e jurados contados
    { const [gT, gB, gH] = AGORA.grupos;
      const sentados = g => g.figs.filter(f => f.seated).length;
      ok('Ágora: prítanes (Tholos), Conselho (Bouleutério) e jurados (Heliaia) sentados', sentados(gT) >= 4 && sentados(gB) >= 12 && sentados(gH) >= 8, [sentados(gT), sentados(gB), sentados(gH)]);
      P.x = ent.bouleuterio.fora[0]; P.z = ent.bouleuterio.fora[1]; P.face = -Math.PI / 2; N().CAM.snap = true; N().simular(90); const perto = gB.g.visible;
      const an = gB.figs.filter(f => f.man), cortados = an.every(f => f.cortavel);
      P.x += 14; P.face = Math.PI / 2; N().CAM.snap = true; N().simular(120); const deCostas = gB.g.visible;   // 14 u adiante, de costas para a sala: a câmera fica fora da esfera do prédio
      P.x = LOC.parthenon.x; P.z = LOC.parthenon.z; N().simular(4); const longe = AGORA.grupos.some(g => g.g.visible);
      ok('Ágora: o Conselho só aparece perto e com o prédio na tela; longe nenhum grupo é desenhado', perto && !deCostas && !longe, { perto, deCostas, longe });
      const corpos = []; an.forEach(f => f.g.traverse(o => { if (o.isSkinnedMesh) corpos.push(o.frustumCulled); }));
      ok('Ágora: corpos animados do Conselho cortados fora da tela (esfera folgada)', an.length > 0 && cortados && corpos.length > 0 && corpos.every(Boolean), [an.length, cortados, corpos.length]); }
    // estátua de Zeus (D-111): modelo próprio numa malha só, sobre o pedestal; some de longe; lugar e colisão de antes
    { const g = await AGORA.zeusGLB, malhas = []; if (g) g.traverse(o => { if (o.isMesh) malhas.push(o); }); const za = pre.zeus_altar;
      P.x = LOC.agora.x; P.z = LOC.agora.z; N().simular(3); const perto = !!g && g.visible; P.x = LOC.agora.x + 200; N().simular(3); const longe = !!g && g.visible;
      ok('Ágora: estátua de Zeus em 1 malha com textura e relevo; aparece só perto; altar e pedestal bloqueiam no lugar de antes', malhas.length === 1 && !!malhas[0].material.map && !!malhas[0].material.normalMap && perto && !longe &&
        g.position.x === za.x && g.position.z === za.z + 5.5 && za.w === 1.8 && za.d === 2.6 && !C.canStand(za.x, za.z + 5.5) && C.canStand(za.x + 2, za.z + 5.5) && C.canStand(za.x + 2, za.z), [malhas.length, perto, longe]); }
    Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // ---------- Ágora: cartões dos lugares, conversas e perguntas de moradores (Fase 6.3) ----------
  {
    const origP = { x: P.x, z: P.z, face: P.face, y: P.y };
    const { CARTOES, CONVERSAS } = N(), Dsc = await import('../js/sistemas/descobertas.js'), { AGORA } = await import('../js/mundo/agora.js');
    const { MERCADO } = await import('../js/mundo/mercado.js'), { LOC } = await import('../js/mundo/planta.js');
    const em = (x, z) => { P.x = x; P.z = z; P.y = C.groundY(x, z); N().simular(3); return $('acao').hidden ? '' : $('acao').textContent; };
    const pontos = [...CARTOES.map(c => ['lugar:' + c.id, c.x, c.z, c.r]), ...CONVERSAS.map(c => ['conversa:' + c.id, c.ponto[0], c.ponto[1], 2.4]),
      ['cena:boule', ...AGORA.entradas.bouleuterio.dentro, 2.5], ['cena:tolos', ...AGORA.entradas.tolos.dentro, 2.2]];
    ok('Ágora: 90 cartões (9 dos santuários da D-152 + 15 das casas de visita, banhos e templos + 44 com o Strategeion + 3 da Pnyx + 11 da Acrópole + 5 do teatro + 2 da Academia: a palestra e o marco + 1 do santuário de Asclépio), 10 conversas (com o ator) e 6 perguntas com ponto de interação', CARTOES.length === 90 && CONVERSAS.filter(c => c.tipo === 'conversa').length === 10 && CONVERSAS.filter(c => c.tipo === 'pergunta').length === 6, [CARTOES.length, CONVERSAS.length]);
    ok('Ágora: todo ponto de interação fica em chão caminhável', pontos.every(p => C.canStand(p[1], p[2])), pontos.filter(p => !C.canStand(p[1], p[2])).map(p => p[0]));
    // alcançáveis a pé a partir do centro da praça (grade de 0,7 u)
    { const S = .5, X0 = -300, Z0 = -230, W = 900, H = 800, st = new Uint8Array(W * H), I = (i, j) => j * W + i;
      let q = [[Math.round((LOC.agora.x - X0) / S), Math.round((LOC.agora.z - Z0) / S)]]; st[I(...q[0])] = 1;
      while (q.length) { const nq = []; for (const [i, j] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || st[I(u, v)]) continue; st[I(u, v)] = C.canStand(X0 + u * S, Z0 + v * S) ? 1 : 2; if (st[I(u, v)] === 1) nq.push([u, v]); } q = nq; }
      const chega = (x, z) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (st[I(i + a, j + b)] === 1) return true; return false; };
      ok('Ágora: dá para chegar andando a todo cartão, conversa e pergunta', pontos.every(p => chega(p[1], p[2])), pontos.filter(p => !chega(p[1], p[2])).map(p => p[0])); }
    // nenhum alcance encosta em outro (prioridade nunca precisa decidir entre dois alvos novos), nem no contador de histórias de Hermes
    { const CASA_IDS = new Set(['lugar:casa', 'lugar:tear', 'lugar:fuso_tocar', 'lugar:pano_tocar', 'lugar:criancas', 'lugar:patio', 'lugar:cozinha', 'lugar:despensa', 'lugar:jantar']); const H0 = LOC.herms, outros = [...pontos, ['hermes:contador', H0.x + 2.6, H0.z + 5.4, 2.6]], juntos = [];
      for (let i = 0; i < outros.length; i++) for (let j = i + 1; j < outros.length; j++) if (Math.hypot(outros[i][1] - outros[j][1], outros[i][2] - outros[j][2]) < outros[i][3] + outros[j][3] && !(CASA_IDS.has(outros[i][0]) && CASA_IDS.has(outros[j][0]))) juntos.push([outros[i][0], outros[j][0]]);   // dentro da casa de Nikos os cartões ficam a poucos passos um do outro: vence o mais perto
      ok('Ágora: alcances dos cartões e conversas não se sobrepõem (nem ao contador de Hermes)', juntos.length === 0, juntos); }
    // abrir, avançar e fechar cada um, pelo teclado (Enter = botão principal); Nikos fica preso só durante o quadro
    { const falhas = [];
      for (const [id, x, z] of pontos) {
        const txt = em(x, z); if (!txt) { falhas.push([id, 'sem aviso']); continue; }
        N().interagir(); await sleep(5);
        if ($('dlg').hidden || !P.locked) { falhas.push([id, 'não abriu', txt, $('dlg').hidden, P.locked]); continue; }
        let telas = 0;
        for (; telas < 12 && !$('dlg').hidden; telas++) { const bs = [...$('dBtns').querySelectorAll('button')]; (bs.find(b => b.dataset.main && /^(Mais|Continuar|Voltar)/.test(b.textContent)) || bs.find(b => /^Voltar/.test(b.textContent)) || bs.find(b => b.dataset.main) || bs[0]).click(); await sleep(3); }
        if (!$('dlg').hidden || P.locked) falhas.push([id, 'não fechou', telas]);
      }
      ok('Ágora: cada cartão, conversa, pergunta e cena abre, avança e devolve Nikos ao passeio', falhas.length === 0, falhas); }
    ok('Ágora: lidos, ouvidas e respondidas registrados (anel verde, ✓, "Reler"/"de novo")', CARTOES.every(c => Dsc.lido(c.id)) && CONVERSAS.every(c => c.tipo === 'conversa' ? Dsc.ouvida(c.id) : Dsc.respondida(c.id)) && /^Enter Reler/.test(em(CARTOES[0].x, CARTOES[0].z)) && /de novo/.test(em(...CONVERSAS[0].ponto)));
    // pergunta: só uma resposta; a certa aparece mesmo quando Nikos erra, com a explicação do original
    { const q = CONVERSAS.find(c => c.id === 'q_meteco'); em(...q.ponto); N().interagir(); await sleep(5);
      const errada = [...$('dBtns').querySelectorAll('button')].find(b => /Pode, se pagar/.test(b.textContent)); errada.click(); await sleep(5);
      const t = $('dTxt').innerHTML, so1 = $('dBtns').querySelectorAll('button').length;
      principal(); await sleep(5);
      ok('Ágora: pergunta do meteco mostra a resposta certa e a explicação, com um botão só para voltar', /Não é bem assim/.test(t) && /os metecos, não votam/.test(t) && /Péricles/.test(t) && so1 === 1 && $('dlg').hidden && !P.locked, so1); }
    // teclado: 1, 2, 3 respondem (Enter não escolhe alternativa)
    { const q = CONVERSAS.find(c => c.id === 'q_mulher'); em(...q.ponto); N().interagir(); await sleep(5);
      const aperta = k => { window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); };   // soltar: senão o quadro espera a tecla subir (D-021)
      aperta('Enter'); await sleep(5); const aindaPergunta = /Ajude Nikos/.test($('dTxt').innerHTML);
      aperta('1'); await sleep(5); const respondeu = /Isso mesmo/.test($('dTxt').innerHTML) && /1932/.test($('dTxt').innerHTML);
      principal(); await sleep(5);
      ok('Ágora: pergunta pelo teclado (Enter não responde; 1 escolhe a primeira alternativa)', aindaPergunta && respondeu && $('dlg').hidden, [aindaPergunta, respondeu]); }
    // prioridade: no recado da missão de Hermes, a barraca mostra a missão, não o cartão
    { const s0 = N().MIS.s; let hs = -1; for (let s = 0; s < 20; s++) { N().MIS.s = s; const e = N().etapa(); if (e && /recado 1/.test(e.titulo)) { hs = s; break; } }
      const naMissao = em(...N().etapa().alvo()); N().MIS.s = s0; const fora = em(...MERCADO.oleiro.frente);
      ok('Ágora: na barraca, o recado de Hermes tem prioridade sobre o cartão; fora da missão, o cartão volta', hs >= 0 && /Dar o recado/.test(naMissao) && /Vendedor de vasos/.test(fora), [naMissao, fora]); }
    // parede no meio: sem interação através dela (linha de visada)
    { const H = AGORA.entradas.heliaia, j = CARTOES.find(c => c.id === 'julgamento');
      ok('Ágora: linha de visada bloqueada pela parede da Heliaia e livre pela porta', !C.linhaLivre(j.x - 5, H.porta[1] - 1.5, j.x - 5, j.z) && C.linhaLivre(H.fora[0], H.fora[1], j.x, j.z)); }
    // salvamento: as descobertas vão junto com a missão; começar de novo apaga; continuar recupera
    { const s = JSON.parse(localStorage.getItem('atenas-nikos2-modular-missao-v1')), d = s && s.desc;
      const gravou = d && d.lugares.length === 92 && d.conversas.length === 10 && Object.keys(d.perguntas).length === 6 && d.perguntas.q_meteco === false;
      Dsc.importarDescobertas(null); const limpo = !Dsc.lido('fonte') && !Dsc.respondida('q_cor');
      Dsc.importarDescobertas(d); const volta = Dsc.lido('fonte') && Dsc.respondida('q_cor') && Dsc.ouvida('t_manes');
      ok('Ágora: descobertas gravadas no salvamento; apagar e recuperar', gravou && limpo && volta, d && [d.lugares.length, d.conversas.length, Object.keys(d.perguntas).length]); }
    // custo: anéis numa malha só; selos só perto
    { const sc = N().scene, aneis = sc.children.filter(o => o.isInstancedMesh && o.count === CARTOES.length), selos = (await import('../js/sistemas/marcadores.js')).selos;
      P.x = LOC.parthenon.x - 30; P.z = LOC.parthenon.z; N().simular(2); const longe = selos.filter(e => e.s.visible && Math.hypot(P.x - e.x, P.z - e.z) >= 45).length;   // os três do santuário de Asclépio (D-120) ficam a menos de 45 u daqui
      const vend = (await import('../js/mundo/barracas-prancha.js')).VENDEDORES.length;
      ok('Ágora: anéis dos cartões numa malha instanciada; 19 selos (3 do santuário de Asclépio) + 10 dos vendedores + 3 do sítio + 6 das vinhas e do azeite + 10 das Muralhas Longas e do Pireu + 4 da aldeia + 2 do campo + 2 do porto de comércio + 1 da casa de ensino, escondidos longe', aneis.length === 1 && vend === 10 && selos.length === 19 + vend + (N().ensino.pronta ? 1 : 0) + (N().sitio.pronto ? 3 : 0) + (N().vinhas.pronto ? 3 : 0) + (N().azeite.pronto ? 3 : 0) + (N().longas.pronto ? 10 : 0) + N().aldeia.conversas.length + N().campo.conversas.length + N().porto.conversas.length + N().POVO.conversas.length && longe === 0, [aneis.length, selos.length, vend, longe]); }
    // atividades da ágora (Fase 7.3): compras e bolsa, sorteio, julgamento, oferenda a Zeus, ânfora, direitos
    { const A = await import('../js/missao/agora-atividades.js'); A.ATIV.ms = 1;
      const botoes = () => [...$('dBtns').querySelectorAll('button')], clica = re => { const b = botoes().find(x => re.test(x.textContent)); if (b) b.click(); return !!b; };
      const abre = async id => { const c = CARTOES.find(x => x.id === id); em(c.x, c.z); N().interagir(); await sleep(5);
        for (let i = 0; i < 12 && !$('dlg').hidden; i++) { if (botoes().some(b => /^(Comprar|Colocar|Assistir|Sortear|Fazer a oferenda|Pegar|Examinar|Comparar|Observar|Ver a diferença|Jogar astrágalos|Jantar com|Investigar|Conversar com)/.test(b.textContent))) break; if (!clica(/^Mais/)) break; await sleep(3); } return botoes().map(b => b.textContent); };
      const fecha = async () => { for (let i = 0; i < 12 && !$('dlg').hidden; i++) { if (!clica(/^Voltar/)) { const b = botoes()[0]; if (b) b.click(); } await sleep(3); } $('toast').hidden = true; };
      const espera = async (f, ms = 30000) => { for (let t = 0; t < ms && !f(); t += 100) await sleep(100); return f(); };
      const ob = () => Dsc.exportarDescobertas().obolos;
      // compras: 12 óbolos; vaso 4, azeite 3, pão 1, peixe 2; cada produto uma vez; sem moeda, não compra
      Dsc.importarDescobertas(null);
      const b1 = await abre('oleiro'); clica(/Comprar um vaso \(4 óbolos\)/); await sleep(5);
      const apos = ob(), bolsaTxt = $('bolsa').textContent; await fecha();
      const b2 = await abre('oleiro'); await fecha();
      await abre('azeite'); clica(/Comprar azeite \(3 óbolos\)/); await fecha(); await abre('pao'); clica(/Comprar pão \(1 óbolo\)/); await fecha(); await abre('peixe'); clica(/Comprar peixe \(2 óbolos\)/); await fecha();
      const sobra = ob(), fim = $('bolsa').textContent;
      Dsc.importarDescobertas({ obolos: 1 }); await abre('oleiro'); clica(/Comprar um vaso/); await sleep(5); const toast = $('toast').textContent, semMoeda = ob(); await fecha();
      ok('Ágora: compras com a bolsa (vaso 4, azeite 3, pão 1, peixe 2 de 12 óbolos), uma vez cada; sem moedas, avisa e não compra',
        b1.some(t => /Comprar um vaso/.test(t)) && apos === 8 && /1 dracma e 2 óbolos/.test(bolsaTxt) && !b2.some(t => /Comprar/.test(t)) && sobra === 2 && /2 óbolos/.test(fim) && /Comprou: vaso, azeite, pão, peixe/.test(fim) && /insuficientes/.test(toast) && semMoeda === 1,
        [b1, apos, bolsaTxt, b2, sobra, fim, toast, semMoeda]);
      // klerotério: o sorteio acende as plaquinhas e termina com a fileira de Nikos; o cartão do sorteio livre sorteia de novo
      Dsc.importarDescobertas(null);
      await abre('heliaia'); const temSorteio = clica(/Colocar minha plaquinha/); const feitoSorteio = await espera(() => /foi sorteada/.test($('dWho').textContent)); await fecha();
      const sem = await abre('heliaia'); await fecha();
      await abre('sorteio_tocar'); clica(/Sortear uma plaquinha/); const livre = await espera(() => /Você experimentou um sorteio/.test($('dWho').textContent)); const txtLivre = $('dTxt').textContent; await fecha();
      ok('Ágora: sorteio no klerotério (plaquinha de Nikos sorteada, uma vez) e cartão "Sorteio de cidadãos" sorteia de novo',
        temSorteio && feitoSorteio && Dsc.feito('jurado') && !sem.some(t => /Colocar minha plaquinha/.test(t)) && livre && /plaquinha \d saiu/.test(txtLivre), [temSorteio, feitoSorteio, sem, livre, txtLivre]);
      // julgamento da oliveira sagrada: relógio de água nas falas, voto e explicação final
      await abre('julgamento'); clica(/Assistir ao julgamento/); await sleep(5); const caso = $('dWho').textContent;
      clica(/Continuar/); await sleep(5); const relLigado = !$('relogio').hidden, fala1 = $('dRole').textContent;
      clica(/Continuar/); await sleep(5); clica(/Continuar/); await sleep(5); const relDesligado = $('relogio').hidden, urnas = botoes().map(b => b.textContent);
      clica(/^Inocente/); await sleep(5); const apuracao = $('dTxt').textContent; clica(/Continuar/); await sleep(5); const fimJ = $('dWho').textContent; await fecha();
      ok('Ágora: julgamento (caso, relógio de água ligado nas falas, voto Culpado/Inocente, apuração 312 × 189, fecha o relógio)',
        /O caso de hoje/.test(caso) && relLigado && /acusador/.test(fala1) && relDesligado && urnas.join() === 'Culpado,Inocente' && /312 inocente, 189 culpado/.test(apuracao) && /Justiça feita/.test(fimJ) && $('relogio').hidden && Dsc.feito('julgamento'), [caso, relLigado, fala1, relDesligado, urnas, fimJ]);
      // oferenda a Zeus: só depois da assembleia (Pnyx, ainda ausente); depois, fogo, fumaça e bolo no altar
      Dsc.importarDescobertas(null);
      const antes = await abre('zeus'); await fecha(); Dsc.marcarFeito('assembleia');
      const depois = await abre('zeus'); const altar = N().scene.children.find(g => g.isGroup && g.children.some(c => c.name === 'fogo do altar de Zeus')), apagado = altar && !altar.visible;
      clica(/Fazer a oferenda a Zeus/); await sleep(5); const txtZ = $('dTxt').textContent; await fecha();
      const deNovo = await abre('zeus'); await fecha();
      ok('Ágora: oferenda a Zeus só depois da assembleia (Pnyx); acende fogo, fumaça e bolo; some a ação depois',
        !antes.some(t => /oferenda/.test(t)) && depois.some(t => /Fazer a oferenda a Zeus/.test(t)) && apagado && /bolo de mel/.test(txtZ) && Dsc.feito('zeus') && altar.visible && !deNovo.some(t => /oferenda/.test(t)), [antes, depois, apagado, deNovo]);
      // ânfora para segurar e direitos políticos
      const a1 = await abre('anfora_tocar'); clica(/Pegar a ânfora/); await sleep(5); const pegou = $('dWho').textContent; await fecha(); const a2 = await abre('anfora_tocar'); await fecha();
      await abre('direitos'); clica(/Comparar quatro pessoas/); await sleep(5); clica(/Mulher ateniense/); const nao = $('dTxt').textContent; clica(/Homem adulto/); const sim = $('dTxt').textContent; await fecha();
      ok('Ágora: ânfora para pegar e examinar; "Quem pode entrar na assembleia?" compara quatro pessoas',
        a1.some(t => /Pegar a ânfora/.test(t)) && /pegou a ânfora/.test(pegou) && a2.some(t => /Examinar a ânfora novamente/.test(t)) && /NÃO PODIA/.test(nao) && /PODIA/.test(sim) && !/NÃO PODIA/.test(sim), [a1, pegou, a2]);
      // mistério das hermas e armeiro (Fase 7.4)
      { const H = await import('../js/mundo/hermas.js'); Dsc.importarDescobertas(null);
        await abre('hermas_misterio'); clica(/Investigar o mistério/); await sleep(5);
        const quebradas = H.HERMAS.quebradas.visible && !H.HERMAS.inteiras.visible, abre1 = $('dWho').textContent;
        clica(/Continuar/); await sleep(5); const pista1 = $('dRole').textContent; clica(/porque a maior frota|Porque a maior frota/i) || botoes()[1].click(); await sleep(5); const fb1 = $('dTxt').textContent; clica(/Continuar/); await sleep(5);
        botoes()[1].click(); await sleep(5); clica(/Continuar/); await sleep(5); botoes()[1].click(); await sleep(5); clica(/Continuar/); await sleep(5);
        const fimM = $('dWho').textContent; clica(/Voltar ao dia da assembleia/); await sleep(5);
        ok('Ágora: mistério das hermas (as hermas viram quebradas, três pistas com pergunta, desfecho e as hermas voltam inteiras)',
          quebradas && /acorda assustada/.test(abre1) && /Pista 1 de 3/.test(pista1) && /Boa pista/.test(fb1) && /nunca foi resolvido/.test(fimM) && H.HERMAS.inteiras.visible && !H.HERMAS.quebradas.visible && $('dlg').hidden && Dsc.feito('misterio'), [quebradas, abre1, pista1, fb1, fimM]);
        const { ARMEIRO } = await import('../js/mundo/agora-extras.js');
        const oficinasArmeiro = C.COLLIDERS.filter(c => c.tag === 'armeiro');
        const cartoesArmeiro = CARTOES.filter(c => c.id === 'armeiro');
        ok('Cerâmico: uma oficina do armeiro na praça das Oficinas, com acesso livre pela rua',
          oficinasArmeiro.length === 1 && oficinasArmeiro[0].cx === LOC.workshops.x - 4.2 && oficinasArmeiro[0].cz === LOC.workshops.z - 9.8 &&
          cartoesArmeiro.length === 1 && cartoesArmeiro[0].x === ARMEIRO.ponto[0] && cartoesArmeiro[0].z === ARMEIRO.ponto[1] &&
          C.canStand(...ARMEIRO.ponto) && C.canStand(LOC.workshops.x, LOC.workshops.z), [oficinasArmeiro, cartoesArmeiro]);
        await abre('armeiro'); clica(/Conversar com o armeiro/); await sleep(5); clica(/Continuar/); await sleep(5);
        for (const n of ['Elmo de bronze', 'Escudo redondo', 'Couraça', 'Caneleiras', 'Lança comprida', 'Espada curta']) { botoes().find(b => b.textContent.includes(n)).click(); await sleep(3); }
        const marcadas = botoes().filter(b => /^✓/.test(b.textContent)).length; clica(/^Pronto/); await sleep(5); const certo = $('dTxt').textContent; clica(/Continuar/); await sleep(5);
        botoes()[1].click(); await sleep(5); const preco = $('dTxt').textContent; clica(/Continuar/); await sleep(5); const fimA = $('dWho').textContent; clica(/Agradecer e sair/); await sleep(5);
        ok('Cerâmico: armeiro (monta a panóplia de hoplita, acerta; pergunta do preço; os pobres na frota; fecha)',
          marcadas === 6 && /Equipamento completo/.test(certo) && /Isso mesmo/.test(preco) && /Os pobres na frota/.test(fimA) && $('dlg').hidden && Dsc.feito('armeiro'), [marcadas, certo.slice(0, 80), preco.slice(0, 60), fimA]);
        Dsc.importarDescobertas(null); }
      // Cerâmico (Fase 8.1): casa, fuso, taverna com astrágalos, jantar da família, mensageiro, colisão da taverna
      { const J = await import('../js/mundo/casa-detalhes.js'), CP = await import('../js/mundo/ceramico-povo.js'); Dsc.importarDescobertas(null);
        await abre('casa'); clica(/Observar os cômodos da casa/); await sleep(5); const planta = $('dTxt').innerHTML, rolePlanta = $('dRole').textContent; await fecha();
        const c0 = await abre('tear'); const roleTear = $('dRole').textContent; await fecha();
        await abre('fuso_tocar'); clica(/Ver a diferença entre fiar e tecer/); await sleep(5); const fuso = $('dTxt').textContent; await fecha();
        ok('Cerâmico: cartões da casa (planta dos cômodos, tear, fuso) com o nome da região e a ação do original', /house-plan/.test(planta) && /Pátio sem teto/.test(planta) && /Cerâmico/.test(roleTear) && /Fiar:/.test(fuso) && /Tecer:/.test(fuso), [rolePlanta, roleTear, fuso.slice(0, 40)]);
        await abre('taverna'); clica(/Jogar astrágalos/); await sleep(5); clica(/^Jogar 🎲/); await sleep(5); const r1 = $('dRole').textContent, placar = $('dTxt').textContent;
        clica(/Jogar de novo/); await sleep(5); clica(/Jogar de novo/); await sleep(5); clica(/Ver o resultado/); await sleep(5); const fimT = $('dWho').textContent; await fecha();
        ok('Cerâmico: taverna, jogo de astrágalos em três rodadas e o fim com a explicação dos lados 1, 3, 4 e 6', /rodada 1 de 3/.test(r1) && /Placar: Nikos/.test(placar) && /Fim do jogo/.test(fimT) && Dsc.feito('taverna'), [r1, fimT]);
        await abre('jantar'); clica(/Jantar com a família/); await sleep(5);
        const durante = J.JANTAR.familia.mae.g.visible && J.JANTAR.familia.avo.g.visible && J.JANTAR.chama.visible; let fb = '', passos = 0;
        for (; passos < 16 && !$('dlg').hidden; passos++) {
          if (clica(/Boa noite/)) { await sleep(5); break; }
          const bata = botoes().find(b => /Batata/.test(b.textContent)); if (bata) { bata.click(); await sleep(5); fb = $('dTxt').textContent; continue; }
          if (!clica(/^Continuar/)) { const b0 = botoes()[0]; if (b0) b0.click(); } await sleep(5);
        }
        const depois = !J.JANTAR.familia.mae.g.visible && !J.JANTAR.chama.visible;
        ok('Cerâmico: jantar da família (mãe, irmã e avô aparecem, lamparina acesa, perguntas, libação a Héstia; tudo some no fim)', durante && /Isso mesmo/.test(fb) && depois && $('dlg').hidden && Dsc.feito('jantar'), [durante, fb.slice(0, 40), depois, passos]);
        const x0 = CP.MENSAGEIRO.x, z0 = CP.MENSAGEIRO.z; N().simular(1500); const andou = Math.hypot(CP.MENSAGEIRO.x - x0, CP.MENSAGEIRO.z - z0) > 20;
        const T = CP.TAVERNA, atras = C.canStand(T.x, T.z - T.d / 2), frente = C.canStand(...T.frente), dentro = C.canStand(T.x, T.z);
        ok('Cerâmico: mensageiro corre pela estrada do Dípilo; a taverna tem parede no fundo e a frente aberta', andou && !atras && frente && dentro, [andou, atras, frente, dentro]);
        Dsc.importarDescobertas(null); void c0; }
      // a bolsa e as atividades vão no salvamento
      Dsc.importarDescobertas(null); Dsc.comprar('vaso', 4); Dsc.marcarFeito('jurado'); const ex = Dsc.exportarDescobertas(); Dsc.importarDescobertas(null); Dsc.importarDescobertas(ex);
      ok('Ágora: bolsa, produtos comprados e atividades feitas são gravados e recuperados', Dsc.obolos() === 8 && Dsc.comprou('vaso') && Dsc.feito('jurado'), [Dsc.obolos()]);
      Dsc.importarDescobertas(null);
    }
    Object.assign(P, origP); N().CAM.snap = true; N().simular(5);
  }

  // NIK-013: de frente contra a bacia redonda do pátio, Nikos desliza e passa (nas 4 direções); a parede reta continua parando
  {
    const bx = CASA.x + 0.5, bz = CASA.z + 0.1, falhas = [];
    for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const q = { x: bx - Math.sin(h) * 1.8, z: bz - Math.cos(h) * 1.8 };   // perto da bacia: a família ocupa o pátio mais longe
      for (let i = 0; i < 100; i++) C.tryMove(q, Math.sin(h) * 0.1, Math.cos(h) * 0.1);
      const alem = (q.x - bx) * Math.sin(h) + (q.z - bz) * Math.cos(h);   // posição ao longo do rumo, a partir da bacia
      if (alem < 2) falhas.push({ h, alem: +alem.toFixed(2) });
    }
    ok('NIK-013: bacia do pátio não prende Nikos de frente', falhas.length === 0, falhas);
    const w = { x: CASA.x + 8.4, z: CASA.z - 4 }; for (let i = 0; i < 40; i++) C.tryMove(w, 0.1, 0);
    ok('Parede reta continua parando de frente', w.x - CASA.x < 9.7, w.x - CASA.x);
  }
  const ini = [P.x, P.z];

  // andar de frente contra a parede leste (ao lado do portão): Nikos para, não atravessa
  let r = andarAte(...local(11.5, 6), 0.4, cam);
  andarAte(...local(11.4, 6), 0.05, cam, 60);                       // só para virar
  for (let i = 0; i < 90 && Math.abs(ang(-Math.PI / 2 - P.face)) > 0.05; i++) { N().teclas.a = ang(-Math.PI / 2 - P.face) > 0; N().teclas.d = !N().teclas.a; N().simular(1); }
  soltarTeclas(); N().teclas.w = true; N().simular(150); soltarTeclas();
  ok('Parede externa segura Nikos', P.x - CASA.x > 9.7, [P.x - CASA.x, P.z - CASA.z]);
  // entrar pelo portão e ir até o avô
  r = andarAte(...local(11, 0), 0.6, cam); ok('Chega diante do portão', r.ok, r);
  r = andarAte(...local(7, 0), 0.6, cam); ok('Entra pelo portão', r.ok, r);
  r = andarAte(...local(4.5, 0), 0.5, cam); ok('Chega perto do avô', r.ok, r);
  N().simular(2);
  ok('Aviso de interação com o avô', !$('acao').hidden && /avô/.test($('acao').textContent), $('acao').textContent);
  N().interagir(); await sleep(20);
  ok('Diálogo abre e prende Nikos', !$('dlg').hidden && P.locked);
  const p0 = [P.x, P.z]; N().teclas.w = true; N().simular(60); N().teclas.w = false;
  ok('Teclado não move Nikos no diálogo', Math.hypot(P.x - p0[0], P.z - p0[1]) < 1e-6);
  ok('Câmera em modo conversa', !!N().CAM.foco);
  N().desenhar();
  { const v = N().camera.view, h = $('dlg').offsetHeight + 16;
    ok('NIK-014/016: quadro de texto aberto sobe a imagem', v && v.enabled && Math.abs(v.offsetY - Math.min(h, innerHeight * 0.6) / 2) < 1, v && v.offsetY); }
  // ---------- vozes: leitura em voz alta (speechSynthesis trocado por um gravador; nada toca de verdade) ----------
  const VZ = (await import('../js/ui/voz.js')).VOZ, ss = window.speechSynthesis, vozGuardada = localStorage.getItem('nikos2Voz');
  const log = [], orig = { speak: ss.speak, cancel: ss.cancel };
  ss.speak = u => { log.push({ op: 'speak', t: u.text, pitch: u.pitch, rate: u.rate, lang: u.lang }); };
  ss.cancel = () => { log.push({ op: 'cancel' }); };
  const tecla = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })), vozLog = () => log.filter(x => x.op === 'speak');
  ok('Vozes: começam desligadas e nada é lido', VZ.disponivel && !VZ.ligada && vozLog().length === 0 && /desligadas/.test($('btVoz').textContent), $('btVoz').textContent);
  tecla('o'); await sleep(30);
  ok('Vozes: tecla O liga, lê o quadro aberto e guarda a escolha', VZ.ligada && /ligadas/.test($('btVoz').textContent) && vozLog().length === 1 && /papiro/.test(vozLog()[0].t) && !/</.test(vozLog()[0].t) && vozLog()[0].lang === 'pt-BR' && localStorage.getItem('nikos2Voz') === '1', vozLog()[0]);
  ok('Vozes: o avô fala grave e devagar (perfil de velho)', vozLog()[0].pitch < 0.8 && vozLog()[0].rate < 0.85, vozLog()[0]);
  principal(); await sleep(30);
  ok('Vozes: ao avançar a fala, a anterior é cortada antes da nova (sem sobreposição)', vozLog().length === 2 && /Livro dos Deuses/.test(vozLog()[1].t) && log.slice(-2).map(x => x.op).join() === 'cancel,speak', log.slice(-3).map(x => x.op + (x.t || '').slice(0, 20)));
  for (let i = 0; i < 2; i++) { principal(); await sleep(30); }
  ok('Vozes: ao fechar o quadro, a leitura para', log[log.length - 1].op === 'cancel' && $('dlg').hidden, log.slice(-2).map(x => x.op));
  { const nSpeak = vozLog().length; tecla('o'); await sleep(10);
    ok('Vozes: tecla O desliga e para', !VZ.ligada && log[log.length - 1].op === 'cancel' && localStorage.getItem('nikos2Voz') === '0' && /desligadas/.test($('btVoz').textContent) && vozLog().length === nSpeak); }
  tecla('o'); await sleep(10);   // volta a ligar: o resto do roteiro roda com as vozes ligadas
  ok('Vozes: ligar sem quadro aberto fala o aviso', VZ.ligada && /Vozes ligadas/.test(vozLog()[vozLog().length - 1].t));
  ok('Etapa 1 (coleta) liberada', N().MIS.s === 1 && !P.locked && $('dlg').hidden, N().MIS.s);
  ok('Câmera volta a seguir Nikos', !N().CAM.foco);

  // recolher os três objetos andando
  const ordem = [['lenha', 7.0, -2.7], ['hidria', 1.7, 2.7], ['panela', -1.7, -2.4]];
  for (const [id, lx, lz] of ordem) {
    if (id === 'panela') { andarAte(...local(3, 1.2), 0.5, cam); andarAte(...local(-1.3, 0.6), 0.4, cam); } // contorna as crianças (em linha reta o roteiro prendia entre elas) e a bacia do pátio
    r = andarAte(...local(lx, lz), 1.2, cam);
    N().simular(2);
    const txt = $('acao').textContent;
    ok('Perto de ' + id, r.ok && /Pegar/.test(txt), { r, txt });
    N().interagir(); await sleep(10);
    if (id === 'hidria') { // recarga no meio da coleta: o salvo guarda os itens já recolhidos
      const s = JSON.parse(localStorage.getItem('atenas-nikos2-modular-missao-v1'));
      ok('Salvamento guarda coleta parcial', s.s === 1 && s.itens.includes('lenha') && s.itens.includes('hidria'), s.itens);
    }
  }
  ok('Coleta completa → etapa 2', N().MIS.s === 2, N().MIS.s);

  // ir à cozinha pela abertura do corredor
  r = andarAte(...local(2.2, -2.8), 0.5, cam); ok('Atravessa o pátio', r.ok, r);
  r = andarAte(...local(2.6, -5.0), 0.6, cam); ok('Chega à cozinha', r.ok, r);
  N().simular(2);
  ok('Aviso "Acender o fogo"', /fogo/.test($('acao').textContent), $('acao').textContent);
  N().interagir(); await sleep(10);
  // minijogo: um sopro fora da faixa e três na faixa
  const T = N().tempoAtivo(); ok('Minijogo do fogo ativo', !!T);
  { N().simular(30); N().desenhar();   // NIK-014: na cozinha, Nikos fica acima do quadro de texto
    const c = N().camera, v = new THREE.Vector3(P.x, P.y + 1.0, P.z).project(c), yTela = (1 - v.y) / 2 * innerHeight, topo = $('dlg').getBoundingClientRect().top;
    ok('NIK-014: cozinha, Nikos fica acima do quadro de texto', yTela > 0 && yTela < topo - 10, { yTela: Math.round(yTela), topo: Math.round(topo) }); }
  T.pos = 0; principal(); ok('Sopro fora da faixa não conta', /0 de 3/.test($('fireN').textContent));
  for (let i = 0; i < 3; i++) { N().tempoAtivo().pos = 0.5; principal(); }
  ok('Fogo aceso → história do avô', /fogo pegou/i.test($('dRole').textContent), $('dRole').textContent);
  principal(); principal(); // duas falas do avô
  // perguntas: na 1ª, errar uma vez e depois acertar; nas outras, acertar de primeira
  const certas = ['A deusa do fogo do lar e da casa', 'Servia para cozinhar e aquecer, e era o centro da casa', 'Dava um pouco de comida ou vinho a Héstia, no fogo'];
  for (let i = 0; i < 3; i++) {
    const btns = [...$('dBtns').querySelectorAll('button')];
    if (i === 0) { btns.find(b => !b.textContent.includes(certas[i])).click(); ok('Erro dá dica e nova tentativa', /Dica/.test($('dTxt').textContent)); principal(); }
    [...$('dBtns').querySelectorAll('button')].find(b => b.textContent.includes(certas[i])).click();
    principal();
  }
  ok('Placar conta só a 1ª tentativa', N().MIS.right === 2 && N().MIS.total === 3, [N().MIS.right, N().MIS.total]);
  ok('Página do livro: Héstia', /Héstia/.test($('dTxt').textContent) && N().MIS.got.join() === 'hestia');
  principal();
  ok('Héstia concluída → Atena', N().MIS.s === 3 && !P.locked && /Atena/.test($('mTit').textContent) && /MISSÃO 2 DE 3/i.test($('mCab').textContent), $('mCab').textContent + ' / ' + $('mTit').textContent);
  ok('Recompensa uma vez só', N().MIS.got.length === 1);

  // "Mostrar o caminho" + últimos metros a pé + Enter no ponto da etapa
  const chegar = (nome, re) => {
    const s0 = N().MIS.s; N().levarPerto(); N().simular(1);   // o salto é um corte de propósito: não entra na conta de saltos
    const a = N().etapa().alvo(), longe = Math.hypot(P.x - a[0], P.z - a[1]);
    let rr = andarAte(a[0], a[1], 1.2, cam, 900); N().simular(2);
    const b = N().etapa().alvo(); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .5) { rr = andarAte(b[0], b[1], 1.2, cam, 300); N().simular(2); }   // Partenon: primeiro a porta, depois o guarda
    const txt = $('acao').textContent;
    ok(nome, longe < 9 && re.test(txt), { longe: +longe.toFixed(1), rr, txt });   // o ponto pode ficar na própria pessoa (colisor): basta o aviso aparecer
    N().interagir(); return N().MIS.s === s0 && P.locked;
  };

  // ---------- Atena ----------
  chegar('Acrópole: aviso da sacerdotisa', /sacerdotisa/);
  principal(); principal(); principal();
  responder('Uma oliveira');
  principal(); ok('Sacerdotisa → Partenon', N().MIS.s === 4 && !P.locked, N().MIS.s);
  const { PARTENON_NOVO: ABERTO } = await import('../js/config.js');   // D-104: no Partenon aberto, o ponto é o guarda, lá dentro, e Nikos sai andando
  chegar(ABERTO ? 'Guarda do Partenon' : 'Porta leste do Partenon', ABERTO ? /guarda/ : /Partenon/);
  ok('Dentro do Partenon: interior e câmera parada', N().CAM.fixo && N().interiorVisivel(), !!N().CAM.fixo);
  principal();
  N().simular(120); N().desenhar();   // NIK-016: com a pergunta aberta, a estátua (alvo da câmera) fica acima do quadro
  { const F = N().CAM.fixo, v = F.alvo.clone().project(N().camera), yTela = (1 - v.y) / 2 * innerHeight, topo = $('dlg').getBoundingClientRect().top;
    ok('NIK-016: Partenon, alvo da câmera acima do quadro de texto', yTela > 0 && yTela < topo - 10, { yTela: Math.round(yTela), topo: Math.round(topo) }); }
  responder('Uma pequena Nike'); responder('Um grande escudo'); responder('Uma serpente');
  ok('Guarda manda ao olival', /olivais/.test($('dTxt').textContent));
  principal();
  ok('Sai do Partenon: tudo de volta', !N().CAM.fixo && N().interiorVisivel() === ABERTO && !P.locked && N().MIS.s === 5 && C.canStand(P.x, P.z));
  chegar('Olival: aviso do agricultor', /agricultor/);
  principal();
  for (let i = 0; i < 4; i++) { N().tempoAtivo().pos = 0.5; principal(); }
  ok('Colheita: 4 batidas → ordem do azeite', /ordem certa/.test($('dTxt').textContent));
  botao('Pôr a massa').click(); ok('Etapa fora de ordem não conta', /Ainda não/.test($('ordInfo').textContent));
  for (const e of ['Amassar', 'Pôr a massa', 'Esperar o azeite', 'Guardar o azeite']) botao(e).click();
  principal();
  responder('Para cozinhar, acender'); responder('A Nike, a Vitória');
  ok('Página do livro: Atena', /Atena/.test($('dTxt').textContent) && N().MIS.got.join() === 'hestia,atena');
  principal(); ok('Atena concluída → Hermes', N().MIS.s === 6 && /Hermes/.test($('mTit').textContent), $('mTit').textContent);

  // ---------- Hermes ----------
  chegar('Hermas: aviso do contador', /contador/);
  ok('Fala da mutilação das hermas (regra da Planta C)', /quebradas/.test($('dTxt').textContent));
  principal(); principal(); principal(); principal();
  for (let n = 1; n <= 3; n++) { chegar('Recado ' + n + ' de 3', /recado/); principal(); }
  ok('Três recados → pagamento', N().MIS.s === 10, N().MIS.s);
  chegar('De volta ao contador', /contador/); principal();
  chegar('Barraca de figos', /jantar/);
  botao('queijo').click(); botao('Pagar').click();
  ok('Compra errada é recusada', /Falta|não pediu/.test($('dTxt').textContent));
  botao('queijo').click(); botao('azeitonas').click(); botao('figos').click(); botao('Pagar').click();
  responder('3 óbolos'); responder('Atena');
  responder('Porque ele protegia os caminhos'); responder('A primeira lira');
  ok('Página do livro: Hermes', /Hermes/.test($('dTxt').textContent) && N().MIS.got.join() === 'hestia,atena,hermes');
  principal(); ok('Hermes concluído → volta ao avô', N().MIS.s === 12, N().MIS.s);

  // ---------- fim do capítulo ----------
  chegar('Casa: mostrar o livro ao avô', /livro/);
  principal();
  for (let i = 0; i < 3; i++) responder(['Nas hermas e no mercado', 'Uma fonte de água salgada', 'Porque ela protege o fogo e a casa'].find(t => botao(t)));
  ok('Capítulo 1 concluído', /Capítulo 1 concluído/.test($('dRole').textContent) && /3 de 15/.test($('dTxt').textContent));
  botao('Abrir o livro').click();
  ok('Livro abre com 3 deuses descobertos', N().livroAberto() && document.querySelectorAll('#livro .g.on').length === 3 && document.querySelectorAll('#livro .g.off').length === 12);
  document.querySelector('#livro .g.on[data-g="hermes"]').click();
  ok('Página de Hermes no livro', /HERMES/.test($('lvCarta').textContent));
  [...document.querySelectorAll('#lvOpcoes button')].find(b => b.textContent.includes('Viajantes')).click();
  ok('Pergunta do livro responde', /Isso mesmo/.test($('lvResp').textContent));
  $('lvFechar').click();
  ok('Passeio livre depois do capítulo', !N().livroAberto() && N().MIS.s === 13 && !P.locked && /Passeie/.test($('mTit').textContent));
  const salvo = JSON.parse(localStorage.getItem('atenas-nikos2-modular-missao-v1'));
  ok('Salvamento no fim', salvo.s === 13 && salvo.got.length === 3, salvo);

  // vozes: o roteiro inteiro rodou com elas ligadas; cada fala nova cortou a anterior
  { let sobrepos = 0; log.forEach((x, i) => { if (x.op === 'speak' && i > 0 && log[i - 1].op !== 'cancel') sobrepos++; });
    ok('Vozes: no capítulo inteiro nenhuma leitura começou sem cortar a anterior', vozLog().length >= 5 && sobrepos === 0, { falas: vozLog().length, sobrepos }); }
  { // pergunta: o enunciado, a dica do erro e a explicação do acerto são lidos, um de cada vez
    const { perguntas, fecharDialogo } = await import('../js/ui/dialogo.js'), antes = vozLog().length;
    perguntas('Teste', [{ who: 'Quem pergunta', q: 'Quem era <b>Héstia</b>?', o: ['Alternativa certa', 'Alternativa errada', 'Outra errada'], c: 0, h: 'dica de teste', e: 'explicação de teste' }], () => { }, () => { });
    await sleep(30); const l1 = vozLog().length;
    botao('Alternativa errada').click(); await sleep(30); const l2 = vozLog().length;
    principal(); await sleep(30);
    botao('Alternativa certa').click(); await sleep(30);
    const t = vozLog().slice(antes).map(x => x.t);
    ok('Vozes: enunciado, dica e explicação são lidos, cada um cortando o anterior', l1 === antes + 1 && /Quem era Héstia/.test(t[0]) && l2 === antes + 2 && /dica de teste/.test(t[1]) && /explicação de teste/.test(t[t.length - 1]) && log.every((x, i) => x.op !== 'speak' || log[i - 1].op === 'cancel'), t);
    fecharDialogo(); }
  VZ.ligada = false; ss.speak = orig.speak; ss.cancel = orig.cancel;
  if (vozGuardada === null) localStorage.removeItem('nikos2Voz'); else localStorage.setItem('nikos2Voz', vozGuardada);

  // ---------- visita livre ao Partenon (D-073) ----------
  { const V = await import('../js/missao/partenon-visita.js'), A = await import('../js/mundo/acropole.js'), { luzes } = await import('../js/motor/cena.js'), { fecharDialogo } = await import('../js/ui/dialogo.js');
    const I = A.ACROPOLE.interior, [px, pz] = ABERTO ? A.ACROPOLE.guarda : A.ACROPOLE.porta, esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fecharDialogo(); P.locked = false; N().CAM.fixo = null; [P.x, P.z] = [px, pz]; P.y = C.groundY(px, pz); N().simular(ABERTO ? 240 : 2);
    const guardado = { promessa: I.promessa, glb: I.glb }, s0 = N().MIS.s, luz0 = [luzes.hemi.intensity, luzes.sol.intensity];
    // (a) o ponto aparece fora da missão (missão desligada, como antes de começar) e some quando a etapa atual já é a do Partenon
    const missaoLigada = N().MIS.on; N().MIS.on = false; N().simular(2);
    ok('Visita: no Partenon aberto não há botão fora da missão (D-109); no antigo, o ponto aparece na porta', ABERTO ? !/Conversar com o guarda|Visitar o Partenon/.test($('acao').textContent) : /Visitar o Partenon/.test($('acao').textContent), $('acao').textContent);
    N().MIS.on = true; N().MIS.s = 4; N().simular(2); const naMissao = $('acao').textContent; N().MIS.s = s0; N().MIS.on = false; N().simular(2);
    ok('Visita: na etapa do Partenon só o ponto da missão aparece (não competem)', (ABERTO ? /Falar com o guarda/ : /Entrar no Partenon/).test(naMissao) && !/Visitar|Conversar/.test(naMissao), naMissao);
    // a promessa é a mesma em chamadas repetidas
    I.promessa = null; I.glb = false;
    { const p1 = A.prepararEstatua(() => new Promise(() => { })), p2 = A.prepararEstatua(); ok('Estátua: chamadas repetidas devolvem a mesma promessa', p1 === p2 && p1 instanceof Promise); }
    I.promessa = guardado.promessa; I.glb = guardado.glb;
    // (b) o interior só liga depois da promessa da estátua
    { let abre; const espera = new Promise(r => { abre = r; });
      const v = V.visitarPartenon({ preparar: () => espera }); await sleep(30);
      const b = botao('Carregando a estátua');
      ok('Visita: enquanto a estátua baixa, botão "Carregando a estátua…" desativado e interior desligado', b && b.disabled && N().interiorVisivel() === ABERTO && !P.locked, { b: !!b, off: b && b.disabled });
      abre(); await v; await sleep(30);
      ok('Visita: depois da promessa o interior liga, Nikos trava e a câmera fica parada', N().interiorVisivel() && P.locked && !!N().CAM.fixo && /Dentro do Partenon/.test($('dRole').textContent), { dentro: N().interiorVisivel(), locked: P.locked });
      principal(); principal(); await sleep(10);
      ok('Visita: o guarda dá curiosidades sem perguntas e sem mexer no placar', /40 talentos/.test($('dTxt').textContent) && !$('dBtns').querySelector('[data-main]').textContent.match(/^\d\./) && N().MIS.s === s0);
      // (d) Esc sai e restaura tudo
      esc(); await sleep(10);
      ok('Visita: Esc sai, solta a câmera, devolve a luz e destrava; a missão não muda', N().interiorVisivel() === ABERTO && !N().CAM.fixo && !P.locked && luzes.hemi.intensity === luz0[0] && luzes.sol.intensity === luz0[1] && N().MIS.s === s0 && Math.hypot(P.x - px, P.z - pz) < .01 && !V.visitaAtiva(), { s: N().MIS.s, hemi: luzes.hemi.intensity }); }
    // o botão "Sair do Partenon" faz o mesmo
    await V.visitarPartenon({ preparar: () => Promise.resolve() }); botao(ABERTO ? 'Voltar a passear' : 'Sair do Partenon').click(); await sleep(10);
    ok('Visita: o botão "Sair do Partenon" também sai', N().interiorVisivel() === ABERTO && !P.locked && !N().CAM.fixo && !V.visitaAtiva());
    // (c) se o carregamento falhar, entra com a estátua simples (e a próxima visita pode tentar de novo)
    { I.promessa = null; I.glb = false; const filhos = I.st.children.length, aviso = console.warn; console.warn = () => { };
      await V.visitarPartenon({ preparar: () => A.prepararEstatua(() => Promise.reject(new Error('falha de teste'))) }); console.warn = aviso;
      ok('Visita: carregamento falhou → entra mesmo assim, com a estátua simples, e pode tentar de novo', N().interiorVisivel() && P.locked && I.st.children.length === filhos && I.promessa === null, { dentro: N().interiorVisivel(), filhos: I.st.children.length - filhos }); }
    esc(); await sleep(10); I.promessa = guardado.promessa; I.glb = guardado.glb;
    N().MIS.on = missaoLigada;
    ok('Visita: Esc enquanto carrega cancela e não liga o interior depois', await (async () => { let abre; const e = new Promise(r => { abre = r; }); const v = V.visitarPartenon({ preparar: () => e }); await sleep(10); esc(); abre(); await v; return N().interiorVisivel() === ABERTO && !P.locked && !V.visitaCarregando(); })());
  }

  // ---------- quarteirão experimental block_022 (padrão desde a aprovação da D-076; ?quarteirao=antigo desliga) ----------
  // A página do teste roda num modo (normalmente o antigo); o outro modo e a falha de carga são abertos num iframe invisível.
  await testarQuarteirao022(ok);

  // isolamento do armazenamento
  const chaves = Object.keys(localStorage).filter(k => /nikos/i.test(k));
  ok('Só chaves atenas-nikos2-*', chaves.every(k => /^atenas-nikos2-|^nikos2/.test(k)), chaves);

  ok('Câmera nunca dentro de parede', cam.dentroDeParede === 0, cam);
  ok('Câmera nunca abaixo do chão', cam.abaixoDoChao === 0, cam);
  ok('Sem salto de câmera > 1,5 por quadro', cam.maiorSalto <= 1.5, cam.maiorSalto <= 1.5 ? cam.maiorSalto : [cam.maiorSalto, cam.onde]);
  ok('Sem erro de JavaScript', errosJS.length === 0, errosJS);
  window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr);
  R.falhas = R.passos.filter(p => !p.ok);
  R.resumo = (R.passos.length - R.falhas.length) + ' de ' + R.passos.length + ' passaram';
  R.camera = cam; R.inicio = ini;
  return R;
}

// ---------- quarteirão experimental block_022 ----------
const Q022 = {
  poly: [[-53, -87], [-53, -109], [-81, -109], [-81, -89.97], [-75.06, -87], [-53, -87]],   // fechado (polyDist usa os lados i→i+1)
  viela: (x, z) => (x > -67.2 && x < -65 && z < -87 && z > -94.5) || (x > -67.2 && x < -60 && z <= -94.5 && z > -95.6),
  centros: [[-56.5, -91.5], [-62.5, -91.0], [-70.2, -91.8], [-77.05, -92.24], [-76.5, -101.0], [-66.0, -102.1], [-56.0, -105.5]],
  // de fora para dentro, pela rua: pátio P1 (oeste e norte), oficina B7 (norte), pátio P2 (leste), loja B1 (sul), muro do P3 (sul), horta P4 (oeste), B6 (norte)
  entradas: [[-84, -107, .1, 0], [-77, -112, 0, .1], [-56, -112, 0, .1], [-50, -99, -.1, 0], [-56.5, -84, 0, -.1], [-74.5, -84, 0, -.1], [-84, -93.5, .1, 0], [-66, -112, 0, .1]]
};
// abre o jogo num iframe invisível e espera o quarteirão terminar (montado, falhou ou desligado)
async function abrirJogo(qs) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;left:0;top:0;width:1366px;height:768px;opacity:0;pointer-events:none;z-index:-1;border:0';
  f.src = location.pathname + '?' + qs + '#teste'; document.body.appendChild(f);
  for (let i = 0; i < 600; i++) {
    await sleep(100);
    const n = f.contentWindow && f.contentWindow.__nikos2;
    if (n && (n.q022.pronto || n.q022.falhou || !n.q022.ativo)) return { f, n, W: f.contentWindow };
  }
  f.remove(); return null;
}
// primeiro objeto visível que um raio de cima encontra em (x, z)
function topo(n, W, x, z) {
  const rc = new W.THREE.Raycaster(new W.THREE.Vector3(x, 60, z), new W.THREE.Vector3(0, -1, 0)); rc.camera = n.camera;
  const vis = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return rc.intersectObject(n.scene, true).find(h => !h.object.isSprite && vis(h.object)) || null;
}
const doQ022 = (n, o) => { const g = n.scene.getObjectByName('quarteirão experimental 022'); for (; o; o = o.parent) if (o === g) return true; return false; };
const tags = (n, t) => n.colisao.COLLIDERS.filter(c => c.tag === t).length;
// (e) caminhabilidade fora do quarteirão: Panatenaica (Dípilo–Ágora) a cada 1 u e o entorno do block_022 (grade de 0,5 u)
function amostraCaminho(n, D, U) {
  const C = n.colisao, out = [];
  const pan = D.roads.find(r => r.id === 'panatenaica').points;
  for (let i = 0; i < pan.length - 1; i++) {
    const [ax, az] = pan[i], [bx, bz] = pan[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s < L; s += 1) out.push(C.canStand(ax + (bx - ax) * s / L, az + (bz - az) * s / L));
  }
  for (let x = -91; x <= -43; x += .5) for (let z = -119; z <= -77; z += .5)
    if (!U.pointInPoly(x, z, Q022.poly) && U.polyDist(x, z, Q022.poly) > .9) out.push(C.canStand(x, z));
  return out;
}
function checarNovo(ok, n, W, onde) {
  const C = n.colisao, q = n.q022, A = q.antigo;
  // (a) o bloco antigo sai (malha, oclusores e colisor) e o novo entra
  const t = topo(n, W, -62.5, -91.5);
  ok(`Q022 (a) ${onde}: com ?quarteirao=novo o bloco antigo sai (cena, câmera, colisão) e as casas entram`,
    q.pronto && !q.falhou && A && !A.parent && !A.children.some(m => C.OCLUSORES.includes(m)) && tags(n, 'block:block_022') === 0 && tags(n, 'q022') === 13 && t && doQ022(n, t.object) && t.point.y > 3,
    { pronto: q.pronto, antigoNaCena: !!(A && A.parent), velho: tags(n, 'block:block_022'), novos: tags(n, 'q022'), topo: t && +t.point.y.toFixed(2) });
  // (c) dentro do quarteirão, fora da viela, nada é caminhável (só recuos de fachada até 0,9 u da borda); não se entra pela rua
  const dentro = [];
  for (let x = -81; x <= -53; x += .25) for (let z = -109; z <= -87; z += .25)
    if (n.__U.pointInPoly(x, z, Q022.poly) && !Q022.viela(x, z) && n.__U.polyDist(x, z, Q022.poly) > .9 && C.canStand(x, z)) dentro.push([x, z]);
  const entrou = Q022.entradas.filter(([x, z, dx, dz]) => { const p = { x, z }; for (let i = 0; i < 120; i++) C.tryMove(p, dx, dz); return n.__U.pointInPoly(p.x, p.z, Q022.poly) && n.__U.polyDist(p.x, p.z, Q022.poly) > .9; });
  ok(`Q022 (c) ${onde}: Nikos não entra nas casas nem nos pátios e não atravessa os muros`, dentro.length === 0 && entrou.length === 0 && Q022.centros.every(([x, z]) => !C.canStand(x, z)), { dentro: dentro.slice(0, 5), entrou });
  // (d) a viela e o largo do fundo são caminháveis, e dá para ir a pé da margem até o fim
  const pts = []; for (let z = -86; z >= -95.05; z -= .25) pts.push([-66.1, z]); for (let x = -66.1; x <= -61; x += .25) pts.push([x, -95.05]);
  const p = { x: -66.1, z: -84 }; for (let i = 0; i < 120; i++) C.tryMove(p, 0, -.1); for (let i = 0; i < 60; i++) C.tryMove(p, .1, 0);
  ok(`Q022 (d) ${onde}: a viela V1 e o largo são caminháveis (canStand) e percorríveis a pé da margem do Erídano até o fundo`, pts.every(([x, z]) => C.canStand(x, z)) && p.z < -94.6 && p.x > -61.2, { fim: [+p.x.toFixed(2), +p.z.toFixed(2)], bloqueados: pts.filter(([x, z]) => !C.canStand(x, z)).slice(0, 5) });
}
function checarAntigo(ok, n, W, onde) {
  const C = n.colisao, t = topo(n, W, -62.5, -91.5);
  ok(`Q022 (g) ${onde}: com ?quarteirao=antigo fica o estado anterior (bloco simples, colisor inteiro, viela fechada, nada do quarteirão novo)`,
    !n.q022.ativo && !n.scene.getObjectByName('quarteirão experimental 022') && tags(n, 'block:block_022') === 1 && tags(n, 'q022') === 0 && !C.canStand(-66.1, -91) && t && !doQ022(n, t.object) && t.point.y > 3,
    { ativo: n.q022.ativo, velho: tags(n, 'block:block_022'), novos: tags(n, 'q022'), topo: t && +t.point.y.toFixed(2) });
}
export async function testarQuarteirao022(ok) {   // também roda sozinha: const t = await import(...fumaca.js); const p = []; await t.testarQuarteirao022((n, c, i) => (p.push({ n, ok: !!c, i }), c))
  const { D } = await import('../js/mundo/planta.js'), U = await import('../js/util.js'), W0 = window, n0 = N();
  n0.__U = U;
  const novoAqui = n0.q022.ativo;
  if (novoAqui) checarNovo(ok, n0, W0, 'nesta página'); else checarAntigo(ok, n0, W0, 'nesta página');
  // o outro modo, num iframe
  const outro = await abrirJogo(novoAqui ? 'quarteirao=antigo' : 'quarteirao=novo');
  if (!ok('Q022: o outro modo abre num iframe', !!outro)) return;
  outro.n.__U = U;
  if (novoAqui) checarAntigo(ok, outro.n, outro.W, 'no iframe'); else checarNovo(ok, outro.n, outro.W, 'no iframe');
  // (e) Dípilo–Ágora e entorno: caminhável exatamente nos mesmos pontos nos dois modos
  const a = amostraCaminho(n0, D, U), b = amostraCaminho(outro.n, D, U), dif = a.map((v, i) => v !== b[i] ? i : -1).filter(i => i >= 0);
  const nPan = (() => { const pan = D.roads.find(r => r.id === 'panatenaica').points; let k = 0; for (let i = 0; i < pan.length - 1; i++) k += Math.ceil(Math.hypot(pan[i + 1][0] - pan[i][0], pan[i + 1][1] - pan[i][1])); return k; })();
  ok('Q022 (e): a Panatenaica (Dípilo–Ágora, a cada 1 u) e o entorno do quarteirão são caminháveis nos mesmos pontos nos dois modos', a.length === b.length && dif.length === 0 && a.slice(0, nPan).filter(Boolean).length > nPan * .9,
    { pontos: a.length, panatenaica: nPan, livresNaPanatenaica: a.slice(0, nPan).filter(Boolean).length, diferentes: dif.slice(0, 5) });
  outro.f.remove();
  // (b) se um GLB não carrega, o bloco antigo fica inteiro: malha visível, câmera e colisor; nada do novo entra
  const fx = await abrirJogo('quarteirao=novo&q022falha');
  if (ok('Q022: o jogo abre com a falha de carga simulada (?q022falha)', !!fx)) {
    const { n, W } = fx, q = n.q022, A = q.antigo, t = topo(n, W, -62.5, -91.5);
    ok('Q022 (b): GLB falhou → bloco antigo inteiro (malha visível, oclusores e colisor) e nenhum colisor ou malha do novo',
      q.falhou && !q.pronto && A && A.parent === n.scene && A.visible && A.children.every(m => n.colisao.OCLUSORES.includes(m)) && tags(n, 'block:block_022') === 1 && tags(n, 'q022') === 0 && !n.scene.getObjectByName('quarteirão experimental 022') && !n.colisao.canStand(-66.1, -91) && t && t.point.y > 3,
      { falhou: q.falhou, naCena: !!(A && A.parent), velho: tags(n, 'block:block_022'), novos: tags(n, 'q022') });
    fx.f.remove();
  }
  // (f) alturas medidas nos GLBs (fonte/medidas-q022.json) dentro das faixas, e o arquivo de medidas confere com os GLBs servidos
  const med = await fetch('docs/img/quarteirao-022/fonte/medidas-q022.json').then(r => r.json());
  const { carregarGLBLocal } = await import('../js/motor/assets.js');
  const faixa = (v, a, b) => v >= a - 1e-6 && v <= b + 1e-6, sobrado = { H02_C_PatioPopular: 1, H04_C_Abastada: 1 }, fora = [];
  for (const [nome, m] of Object.entries(med)) {
    if (!m.porta_livre.some(v => faixa(v, 2.1, 2.4))) fora.push([nome, 'porta', m.porta_livre]);
    if (!m.beirais.some(v => faixa(v, 3.0, 3.4))) fora.push([nome, 'pé-direito/beiral', m.beirais]);
    if (sobrado[nome] && !m.beirais.some(v => faixa(v, 5.8, 6.5))) fora.push([nome, 'beiral do sobrado', m.beirais]);
    // peitoril do térreo (do piso, 0,165) e do sobrado (do piso de cima, 3,205 acima do térreo); a peça de 2,3–2,7 da H04_C é a portada do portão, não janela
    if (!m.janelas.every(([p]) => (p < 2 && faixa(p, 1.0, 1.3)) || (p > 3.5 && faixa(p - 3.205, .99, 1.3)) || (p >= 2 && p <= 3.5))) fora.push([nome, 'peitoril', m.janelas]);
    const g = await carregarGLBLocal('modelos/residencial/casas-q022/' + nome + '.glb'); let cume = -1e9;   // só as telhas, como no medir_q022.py
    g.scene.children.find(o => o.name.startsWith('Cobert')).traverse(o => { if (o.isMesh && /telha/i.test(o.material.name)) { o.geometry.computeBoundingBox(); cume = Math.max(cume, o.geometry.boundingBox.max.y); } }); if (Math.abs(cume - m.cumeeira) > .05) fora.push([nome, 'medidas desatualizadas', +cume.toFixed(2), m.cumeeira]);
  }
  ok('Q022 (f): porta 2,1–2,4, peitoril 1,0–1,3, pé-direito (beiral do térreo) 3,0–3,4 e beiral do sobrado 5,8–6,5 nas seis casas', Object.keys(med).length === 6 && fora.length === 0, fora);
}
// D-165: Muralhas Longas, saída do portão aberta, estrada até a praia e mar.
export async function testarLongas() {
  const { P, colisao: C, longas: K } = N(), t0 = performance.now(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info, s: Math.round((performance.now() - t0) / 1000) }), { prenderHora } = await import('../js/mundo/ceu.js'), { D, marDist } = await import('../js/mundo/planta.js');
  for (let i = 0; i < 200 && !(K.pronto || K.falhou); i++) await sleep(50);
  ok('Muralhas Longas: modelo carregado', K.pronto && !K.falhou); if (!K.pronto) return r;
  const antes = { x: P.x, z: P.z, face: P.face, y: P.y }, I = await import('../js/sistemas/interacao.js'), Dsc = await import('../js/sistemas/descobertas.js'), ouvidas = Dsc.exportarDescobertas();
  const anda = pts => { const p = { x: pts[0][0], z: pts[0][1] }, presos = []; for (const [x, z] of pts) { for (let n = 0; n < 900 && Math.hypot(x - p.x, z - p.z) > .3; n++) { const d = Math.hypot(x - p.x, z - p.z); C.tryMove(p, (x - p.x) / d * .2, (z - p.z) / d * .2); } if (Math.hypot(x - p.x, z - p.z) > .4) { presos.push([x, z, +p.x.toFixed(1), +p.z.toFixed(1)]); p.x = x; p.z = z; } } return presos; };
  const estrada = D.roads.find(q => q.id === 'pireu').points, ida = [[-160, 70], ...estrada], preso = anda([...ida, ...ida.slice().reverse()]);
  ok('Muralhas Longas: Nikos sai pelo portão, chega à praia e volta', !preso.length, preso);
  const furos = []; for (const { a, b, L, nx, nz } of K.trechos) for (let t = 2; t < L; t += 1.5) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L; if (!C.solidHit(x, z, .3)) furos.push([x | 0, z | 0]); }
  ok('Muralhas Longas: muros inteiros, sem furo', !furos.length, furos);
  const agua = []; for (let x = -293; x < -215; x += 1) for (let z = 145; z < 244; z += 1) { const d = marDist(x, z), u = (x + z + 48) * Math.SQRT1_2, v = (x - z + 456) * Math.SQRT1_2, noCais = (Math.abs(u + 10) < 2.6 || (N().porto.pronto && Math.abs(u - 21.5) < 2.6)) && v > -20.2 && v < 3; if (d > 1.3 && d < 2.8 && !noCais && C.canStand(x, z)) agua.push([x, z]); } ok('Mar: ninguém entra na água', !agua.length, agua.slice(0, 8));
  const L = K.volta.getLength(), pr = []; for (let s = 0; s < L; s += .4) { const p = K.volta.getPointAt(s / L), h = C.solidHit(p.x, p.z, .5); if (h && h.tag !== 'longas:gente') pr.push([p.x | 0, p.z | 0, h.tag]); } ok('Muralhas Longas: o caminho do burro está livre', !pr.length, pr.slice(0, 8));
  const serv = presosNaRota(K.B, K.gente.servente, 'longas:gente'); ok('Muralhas Longas: o caminho do ajudante da obra está livre', !serv.length, serv);
  const falas = [], vistas = [], cam = [];
  try {
    for (const h of [-1, 0, 1, 2]) { prenderHora(h); [P.x, P.z] = K.O.mundo(0, -12); N().simular(5); const vig = K.gente.vigia.g.visible; [P.x, P.z] = K.B.mundo(0, -9); N().simular(5); vistas.push([h, vig, ['mestre', 'pedreiro', 'servente'].filter(n => K.gente[n].g.visible).length].join()); }
    ok('Muralhas Longas: vigia o dia todo; obra só de manhã e de dia', vistas.join('|') === '-1,true,3|0,true,3|1,true,0|2,true,0', vistas);
    prenderHora(0);
    for (const id of ['vigia', 'mestre', 'sosias']) {
      const c = K.conversas.find(q => q.id === 'l_' + id), f = c.f; [P.x, P.z] = id === 'sosias' ? [-240, 150] : K.B.mundo(0, -9); N().simular(3);
      const g = f.g.rotation.y; [P.x, P.z] = id === 'sosias' ? [f.x + Math.cos(g) * 1.2, f.z - Math.sin(g) * 1.2] : [f.x + Math.sin(g) * 1.3, f.z + Math.cos(g) * 1.3]; N().simular(2);
      const q = I.acaoAtual(), qual = q && q.id; let telas = 0; if (!qual) { falas.push([id, null]); continue; }
      N().interagir(); const quem = document.getElementById('dWho').textContent; while (P.locked && telas < 9) { document.querySelector('#dBtns button').click(); telas++; await sleep(5); }
      falas.push([id, qual === 'conversa:l_' + id && quem === c.dados.who && telas === c.dados.pages.length, qual]); N().simular(2);
    }
    ok('Muralhas Longas: as três conversas abrem e terminam', falas.length === 3 && falas.every(f => f[1]), falas);
    const s0 = K.gente.sosias.x; [P.x, P.z] = [-200, 140]; N().simular(600, .1); ok('Muralhas Longas: o burro anda pela estrada', Math.abs(K.gente.sosias.x - s0) > 3, [s0, K.gente.sosias.x]);
  } finally { prenderHora(null); Dsc.importarDescobertas(ouvidas); Object.assign(P, antes); N().CAM.snap = true; N().simular(3); }
  return r;
}

// D-166: rios com água corrente, margens, plantas e pontes novas.
export async function testarRio() {
  const { P, colisao: C, rios: R, scene } = N(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info }), { D, RIVER, riverDist, Hg } = await import('../js/mundo/planta.js'), { ILISSO } = await import('../js/mundo/santuarios.js');
  ok('Rio: pontes, pedras e plantas carregadas', R.pronto && !R.falhou && R.pontes.length === 4 && R.aguas.length === 2, R.contagem); if (!R.pronto) return r;
  ok('Rio: a ponte simples sumiu', scene.getObjectByName('pontes simples').visible === false);
  const falhas = [];
  for (const b of C.BRIDGES) for (const lado of [-1, -.5, 0, .5, 1]) {   // atravessa a pé nos dois sentidos, em cinco faixas da ponte
    for (const s of [-1, 1]) {
      const v = lado * (b.hw - .95), at = u => [b.x + b.c * (u + v * b.k) - b.s * v, b.z + b.s * (u + v * b.k) + b.c * v], [x0, z0] = at(-s * (b.hl + .9)), [x1, z1] = at(s * (b.hl + .9)); if (!C.canStand(x0, z0) || !C.canStand(x1, z1)) { falhas.push([b.id, lado, 'ponta', C.solidHit(x0, z0, .55), C.solidHit(x1, z1, .55)]); continue; }
      const p = { x: x0, z: z0 }, d = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < 400 && Math.hypot(x1 - p.x, z1 - p.z) > .3; i++) C.tryMove(p, (x1 - x0) / d * .06, (z1 - z0) / d * .06);
      if (Math.hypot(x1 - p.x, z1 - p.z) > .4) falhas.push([b.id, lado, s, +p.x.toFixed(1), +p.z.toFixed(1)]);
    }
  }
  ok('Rio: as quatro pontes se atravessam nos dois sentidos', !falhas.length, falhas);
  const agua = []; for (let i = 1; i < RIVER.length; i++) { const [a, b] = [RIVER[i - 1], RIVER[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0; q < L; q += .5) for (const e of [-.9, 0, .9]) { const x = a[0] + (b[0] - a[0]) * q / L - (b[1] - a[1]) / L * e, z = a[1] + (b[1] - a[1]) * q / L + (b[0] - a[0]) / L * e; if (C.canStand(x, z) && !C.inBridge(x, z)) agua.push([x | 0, z | 0]); } }
  ok('Rio: ninguém anda dentro do Erídano fora das pontes', !agua.length, agua.slice(0, 5));
  const seco = []; for (let i = 3; i < 11; i++) { const [x, z] = ILISSO[i], [x2, z2] = ILISSO[i + 1], L = Math.hypot(x2 - x, z2 - z), nx = -(z2 - z) / L, nz = (x2 - x) / L; let livre = false; for (let t = .1; t < 1 && !livre; t += .1) { livre = true; for (let q = -5; q <= 5; q += .5) if (!C.canStand(x + (x2 - x) * t + nx * q, z + (z2 - z) * t + nz * q)) livre = false; } if (!livre) seco.push(i); }
  ok('Rio: o Ilisso, raso, continua dando passagem a pé', !seco.length, seco);
  [P.x, P.z] = [-131, -101]; N().simular(3); const perto = R.lotes.filter(l => l.g.visible).length; ok('Rio: plantas e pedras de longe não são desenhadas', perto > 0 && perto < R.lotes.length, [perto, R.lotes.length]);
  return r;
}

// D-168: os cães andam com as pernas e a pata apoiada não escorrega
export async function testarCachorros() {
  const { P, cachorros: L } = N(), r = [], ok = (nome, cond, info) => r.push({ nome, ok: !!cond, info }), { atualizarCachorros } = await import('../js/mundo/cachorro.js');
  ok('Cachorros: três, com esqueleto e os dois movimentos', L.length === 3 && L.every(c => c.vivo && c.vivo.acoes.andar && c.vivo.acoes.parado), L.map(c => !!c.vivo)); if (!L.every(c => c.vivo)) return r;
  const antes = [P.x, P.z];
  for (const [i, c] of L.entries()) {
    P.x = c.x + 12; P.z = c.z; const pe = c.vivo.o.getObjectByName('peFE'), v = new THREE.Vector3(), desl = []; let ant = null, andou = 0, ox = c.x, oz = c.z, seguidos = 0, vai = 1; const alvoDele = c.novoAlvo;
    if (c.vel) c.novoAlvo = () => [c.x + (vai = -vai) * 5, c.z];   // o cão do pastor só anda atrás do rebanho, que aqui está parado
    for (let k = 0; k < 3600; k++) {
      atualizarCachorros(1 / 60); c.vivo.g.updateMatrixWorld(true); v.set(0, .323, 0); pe.localToWorld(v); const alt = v.y - c.vivo.g.position.y, da = Math.hypot(c.x - ox, c.z - oz); andou += da; seguidos = c.v > .78 ? seguidos + 1 : 0;
      if (ant && seguidos > 60 && alt < .02 && ant.alt < .02) desl.push(Math.hypot(v.x - ant.x, v.z - ant.z) * 60);
      ant = { x: v.x, z: v.z, alt }; ox = c.x; oz = c.z;
    }
    c.novoAlvo = alvoDele; desl.sort((a, b) => a - b); const meio = desl[desl.length >> 1];
    ok('Cachorro ' + (i + 1) + ': anda, e a pata no chão fica parada', andou > 4 && desl.length > 30 && meio < .12, { andou, amostras: desl.length, meio });
  }
  [P.x, P.z] = antes; return r;
}
