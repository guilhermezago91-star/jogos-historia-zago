/**
 * Corrida do estádio — cena em Canvas 2D (resolução lógica 1920×1080).
 *
 * - Atleta e três rivais se deslocam pelo mundo (metros → pixels).
 * - Câmera suave acompanha o jogador, com limites no início e no fim da pista.
 * - Cenário panorâmico em parallax + pista em velocidade real.
 * - Controle: alternar A e D. Segurar a tecla (repetição automática) não conta;
 *   repetir a mesma tecla faz o atleta tropeçar.
 * - Velocidade depende do RITMO (toques alternados por segundo), com teto:
 *   apertar muito rápido não dá vantagem extra, para não exigir esforço excessivo.
 * - Rivais têm velocidade própria e pequenas variações; não há ajuste
 *   artificial para o jogador ganhar ou perder.
 * - Classificação pelo instante exato de cruzamento da chegada
 *   (interpolado dentro do quadro); tempos iguais em centésimos = empate.
 * - Delta time limitado; a prova pausa ao perder o foco ou trocar de aba.
 */

export const CONFIG_CORRIDA = {
  W: 1920, H: 1080,
  wMax: 2880,             // em palcos largos a cena mostra mais pista (sem distorcer)
  metros: 192,            // estádio de Olímpia ≈ 192 m (600 pés)
  pxPorMetro: 34,
  inicioX: 430,           // x do mundo da linha de partida
  sobraFinal: 950,        // pista visível depois da chegada
  vmaxJogador: 11,        // m/s com o ritmo ideal
  ritmoIdeal: 4.2,        // toques alternados por segundo para a velocidade máxima
  tauSubida: .55, tauDescida: 1.1,
  penalidadeTropeco: .82,
  limiteTempo: 45,        // s depois da largada: a prova termina mesmo sem chegada
  dtMax: 1 / 20,          // passo máximo de simulação (evita saltos)
  topoPista: 756,
  cisalhamento: .9,       // inclinação das linhas de partida/chegada (profundidade)
  passada: 3.4            // metros por ciclo completo de animação
};

// Raias de trás para a frente. O jogador fica na raia mais próxima da câmera.
const RAIAS = [
  { y: 792, escala: .72 },
  { y: 878, escala: .80 },
  { y: 966, escala: .89 },
  { y: 1058, escala: 1 }
];

const RIVAIS = [
  { nome: 'Corinto', cor: '#3f7f6a', linha: 2, vmax: 9.35, reacao: .24, tau: .75, estilo: 'final' },
  { nome: 'Esparta', cor: '#a8452e', linha: 1, vmax: 9.9, reacao: .17, tau: .6, estilo: 'largada' },
  { nome: 'Atenas', cor: '#3c6a8f', linha: 0, vmax: 10.35, reacao: .27, tau: .7, estilo: 'constante' }
];

const ALTURA_ATLETA = 385; // px na tela lógica para a raia da frente

const ARQUIVOS = {
  panorama: 'assets/cenarios/bg_corrida-panorama.webp',
  atleta: 'assets/animacoes/atleta-corrida-6q-normalizado.webp',
  rivais: 'assets/personagens/adversarios-corrida-4x3-normalizado.webp',
  pedra: 'assets/objetos/pedra-de-partida.webp'
};

const FOLHA_ATLETA = { celW: 300, celH: 420, troncoX: 150, chaoY: 404, quadros: 6, alturaRef: 389, parado: 1 };
const FOLHA_RIVAIS = { celW: 320, celH: 362, troncoX: 170, chaoY: 356, quadros: 4, alturaRef: 337, parado: 1 };

function carregar(src) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error('Não foi possível carregar ' + src));
    img.src = src;
  });
}

// Gerador pseudoaleatório com semente (variações reproduzíveis por corrida).
function aleatorio(semente) {
  let s = semente >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

const fmtTempo = t => t.toFixed(2).replace('.', ',') + ' s';
const ordinal = n => n + 'º';

/**
 * Inicia a corrida dentro de `palco` (elemento #stage).
 * opcoes: { medidor, botoes: {a,d}, tocar(freq,dur), aoTerminar(resultado), semente }
 * Retorna { destruir() }.
 */
export function iniciarCorrida(palco, opcoes = {}) {
  const C = CONFIG_CORRIDA;
  let W = C.W; // largura lógica: 1920 ou mais em telas largas (altura sempre 1080)
  const canvas = document.createElement('canvas');
  canvas.className = 'corrida-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Corrida do estádio: você e três atletas rivais na pista de Olímpia');
  canvas.tabIndex = 0;
  palco.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  const tocar = opcoes.tocar || (() => {});
  const rnd = aleatorio(opcoes.semente ?? (Date.now() & 0xffffff));

  const chegadaX = C.inicioX + C.metros * C.pxPorMetro;
  const mundoW = chegadaX + C.sobraFinal;

  const estado = {
    fase: 'carregando',      // carregando → contagem → correndo → chegada → resultado
    t: 0,                    // tempo desde a largada (s)
    contagem: 3,
    pausado: false,
    camX: 0,
    ultimaTecla: '',
    teclaFlash: { a: 0, d: 0 },
    erroFlash: 0,
    aviso: '', avisoT: 0,
    resultadoT: 0,
    destruido: false,
    ultimoQuadro: 0,
    custoDesenho: 0,
    fpsAmostras: []
  };

  const jogador = {
    nome: 'Você', cor: '#d9a531', raia: 3, d: 0, v: 0, fase: 0, chegada: null, jogador: true, tropeco: 0
  };
  const rivais = RIVAIS.map((r, i) => ({
    ...r,
    raia: i,
    d: 0, v: 0, fase: rnd(),
    chegada: null,
    vmax: r.vmax + (rnd() - .5) * .4,     // pequena variação por corrida
    reacao: r.reacao + rnd() * .08,
    onda: 1.6 + rnd() * 1.2, ondaFase: rnd() * 6.28
  }));
  const corredores = [...rivais, jogador]; // ordem de desenho: trás → frente

  let imgs = null;
  let pista = null; // textura pré-renderizada da pista

  // ---------- Dimensionamento responsivo (mantém 16:9 com tarjas) ----------
  function ajustarTamanho() {
    const r = palco.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    // Mantém a altura lógica de 1080 e amplia a largura (sem distorcer) em palcos largos.
    W = Math.round(Math.max(C.W, Math.min(C.wMax, C.H * r.width / r.height)));
    const escala = Math.min(r.width / W, r.height / C.H);
    const alvoW = Math.round(Math.min(W, Math.max(640, W * escala * dpr)));
    const alvoH = Math.round(alvoW * C.H / W);
    if (canvas.width !== alvoW || canvas.height !== alvoH) {
      canvas.width = alvoW;
      canvas.height = alvoH;
    }
  }
  const observador = new ResizeObserver(ajustarTamanho);
  observador.observe(palco);
  ajustarTamanho();

  // ---------- Pista: textura recortada do próprio panorama ----------
  function prepararPista() {
    const p = imgs.panorama;
    const escala = C.H / p.height;
    const srcY = C.topoPista / escala + 6;
    const srcH = p.height - srcY;
    const largura = Math.round(p.width * escala);
    const tile = document.createElement('canvas');
    tile.width = largura * 2;
    tile.height = C.H - C.topoPista;
    const t = tile.getContext('2d');
    // terra batida em espelho (emenda invisível)
    t.drawImage(p, 0, srcY, p.width, srcH, 0, 0, largura, tile.height);
    t.save(); t.translate(largura * 2, 0); t.scale(-1, 1);
    t.drawImage(p, 0, srcY, p.width, srcH, 0, 0, largura, tile.height);
    t.restore();
    // canaleta de pedra que margeava a pista
    const g = aleatorio(77);
    let x = 0;
    while (x < tile.width) {
      const w = 96 + g() * 60;
      const tom = 196 + Math.round(g() * 26);
      t.fillStyle = `rgb(${tom},${tom - 14},${tom - 38})`;
      t.fillRect(x, 0, w - 3, 15);
      t.fillStyle = 'rgba(70,48,28,.55)';
      t.fillRect(x + w - 3, 0, 3, 15);
      t.fillStyle = 'rgba(255,255,240,.35)';
      t.fillRect(x, 0, w - 3, 3);
      x += w;
    }
    t.fillStyle = 'rgba(80,45,20,.35)';
    t.fillRect(0, 15, tile.width, 4);
    // pedrinhas e marcas de passos (referência de movimento)
    for (let i = 0; i < 900; i++) {
      const px = g() * tile.width;
      const py = 24 + Math.pow(g(), .8) * (tile.height - 26);
      const prof = (py / tile.height) * .9 + .4;
      const r = (1.2 + g() * 3.2) * prof;
      const claro = g() > .5;
      t.fillStyle = claro ? 'rgba(244,208,160,.55)' : 'rgba(96,48,22,.38)';
      t.beginPath(); t.ellipse(px, py, r * 1.6, r, 0, 0, Math.PI * 2); t.fill();
    }
    for (let i = 0; i < 70; i++) {
      const px = g() * tile.width;
      const py = 60 + g() * (tile.height - 80);
      t.fillStyle = 'rgba(110,56,26,.18)';
      t.beginPath(); t.ellipse(px, py, 15, 5, 0, 0, Math.PI * 2); t.fill();
    }
    pista = tile;
  }

  // ---------- Entrada ----------
  function aoTeclar(ev) {
    const k = (ev.key || '').toLowerCase();
    if (k !== 'a' && k !== 'd') {
      if (estado.fase === 'resultado' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); concluir(); }
      return;
    }
    ev.preventDefault();
    if (ev.repeat) { // tecla mantida pressionada: não conta
      if (estado.fase === 'correndo') avisar('Segurar a tecla não funciona: alterne A e D!');
      return;
    }
    pressionar(k);
  }

  function pressionar(k) {
    if (estado.destruido) return;
    estado.teclaFlash[k] = 1;
    const b = opcoes.botoes && opcoes.botoes[k];
    if (b) { b.classList.remove('key-pop'); void b.offsetWidth; b.classList.add('key-pop'); }
    if (estado.pausado) { retomar(); return; }
    if (estado.fase === 'contagem') { avisar('Espere o sinal de largada!'); return; }
    if (estado.fase !== 'correndo' || jogador.chegada) return;
    if (k === estado.ultimaTecla) {
      jogador.v *= C.penalidadeTropeco;
      jogador.tropeco = .35;
      estado.erroFlash = 1;
      if (estado.intervalo) estado.intervalo = Math.min(1.2, estado.intervalo * 1.6);
      tocar(190, .08);
      avisar('Tropeço! Alterne: A, D, A, D…');
      return;
    }
    estado.ultimaTecla = k;
    if (estado.ultimoToque !== undefined) {
      const intervalo = Math.min(1.2, Math.max(.06, estado.t - estado.ultimoToque));
      estado.intervalo = estado.intervalo ? estado.intervalo * .65 + intervalo * .35 : intervalo;
    }
    estado.ultimoToque = estado.t;
    tocar(k === 'a' ? 430 : 470, .04);
  }

  function avisar(texto) { estado.aviso = texto; estado.avisoT = 1.6; }

  const botoesHandlers = [];
  if (opcoes.botoes) {
    for (const k of ['a', 'd']) {
      const b = opcoes.botoes[k];
      if (!b) continue;
      const h = ev => { ev.preventDefault(); pressionar(k); };
      b.addEventListener('pointerdown', h);
      b.disabled = false;
      botoesHandlers.push([b, h]);
    }
  }
  const aoClicarCanvas = () => {
    if (estado.pausado) retomar();
    else if (estado.fase === 'resultado' && estado.resultadoT > .8) concluir();
  };
  canvas.addEventListener('pointerdown', aoClicarCanvas);
  window.addEventListener('keydown', aoTeclar);

  // ---------- Pausa ao perder o foco ----------
  function pausar() {
    if (estado.fase === 'contagem' || estado.fase === 'correndo' || estado.fase === 'chegada') estado.pausado = true;
  }
  function retomar() {
    if (!estado.pausado) return;
    estado.pausado = false;
    estado.ultimoQuadro = performance.now();
  }
  const aoVisibilidade = () => { if (document.hidden) pausar(); };
  window.addEventListener('blur', pausar);
  document.addEventListener('visibilitychange', aoVisibilidade);

  // ---------- Simulação ----------
  function ritmoAtual() {
    // Ritmo = 1 / intervalo médio entre toques alternados (média móvel).
    // Sem toques, o ritmo cai conforme o tempo desde o último toque.
    if (!estado.intervalo || estado.ultimoToque === undefined) return 0;
    const desde = estado.t - estado.ultimoToque;
    return 1 / Math.max(estado.intervalo, desde);
  }

  function moverCorredor(c, vAlvo, tauSubida, tauDescida, dt) {
    const tau = vAlvo > c.v ? tauSubida : tauDescida;
    c.v += (vAlvo - c.v) * (1 - Math.exp(-dt / tau));
    if (c.v < .02 && vAlvo === 0) c.v = 0;
    const d0 = c.d;
    c.d += c.v * dt;
    c.fase = (c.fase + (c.v * dt) / C.passada) % 1;
    if (!c.chegada && d0 < C.metros && c.d >= C.metros) {
      const frac = (C.metros - d0) / Math.max(1e-6, c.d - d0);
      const tempo = estado.t - dt + frac * dt;
      c.chegada = { tempo, ordem: corredores.filter(o => o.chegada).length };
      if (c.jogador) { tocar(860, .3); }
      else tocar(320, .06);
    }
  }

  function velocidadeRival(r) {
    if (estado.t < r.reacao) return 0;
    if (r.chegada) return Math.max(0, r.v - 3); // desacelera depois da chegada
    const p = r.d / C.metros;
    let fator = 1 + .025 * Math.sin(estado.t * r.onda + r.ondaFase);
    if (r.estilo === 'largada') fator *= p < .45 ? 1.035 : p > .75 ? .965 : 1;
    if (r.estilo === 'final') fator *= p < .5 ? .975 : p > .7 ? 1.03 : 1;
    return r.vmax * fator;
  }

  function simular(dt) {
    if (estado.fase === 'contagem') {
      const antes = Math.ceil(estado.contagem);
      estado.contagem -= dt;
      const depois = Math.ceil(estado.contagem);
      if (depois !== antes && depois > 0) tocar(420, .1);
      if (estado.contagem <= 0) {
        estado.fase = 'correndo';
        estado.t = 0;
        tocar(780, .22);
        avisar('VAI! Alterne A e D!');
      }
      return;
    }
    if (estado.fase !== 'correndo' && estado.fase !== 'chegada' && estado.fase !== 'resultado') return;
    estado.t += dt;

    // jogador
    let vAlvo = 0;
    if (!jogador.chegada) {
      const ritmo = ritmoAtual();
      estado.ritmo = ritmo;
      vAlvo = C.vmaxJogador * Math.pow(Math.min(1, ritmo / C.ritmoIdeal), .85);
      if (jogador.tropeco > 0) { jogador.tropeco -= dt; vAlvo *= .6; }
    } else {
      estado.ritmo = 0;
      vAlvo = 0; // depois da chegada, desacelera sozinho
    }
    moverCorredor(jogador, vAlvo, C.tauSubida, jogador.chegada ? .7 : C.tauDescida, dt);

    for (const r of rivais) moverCorredor(r, velocidadeRival(r), r.tau, .7, dt);

    if (opcoes.medidor) opcoes.medidor.style.width = Math.min(100, (estado.ritmo || 0) / C.ritmoIdeal * 100) + '%';

    const todos = corredores.every(c => c.chegada);
    if (estado.fase === 'correndo' && jogador.chegada) estado.fase = 'chegada';
    if (estado.fase === 'correndo' && rivais.every(r => r.chegada) && !jogador.chegada && estado.avisoT <= 0) {
      avisar('Continue alternando A e D para cruzar a chegada!');
    }
    if ((estado.fase === 'chegada' && todos && jogador.v < 2.5) || (estado.fase === 'correndo' && estado.t >= C.limiteTempo)) {
      estado.fase = 'resultado';
      estado.resultadoT = 0;
      estado.classificacao = classificar();
    }
    if (estado.fase === 'resultado') {
      estado.resultadoT += dt;
      if (estado.resultadoT > 6) concluir();
    }
  }

  function classificar() {
    const lista = corredores.map(c => ({
      nome: c.nome, cor: c.cor, jogador: !!c.jogador,
      tempo: c.chegada ? Math.round(c.chegada.tempo * 100) / 100 : null,
      d: Math.min(C.metros, c.d)
    }));
    lista.sort((a, b) => {
      if (a.tempo === null && b.tempo === null) return b.d - a.d;
      if (a.tempo === null) return 1;
      if (b.tempo === null) return -1;
      return a.tempo - b.tempo || (a.jogador ? -1 : b.jogador ? 1 : 0);
    });
    lista.forEach(item => {
      item.lugar = item.tempo === null
        ? lista.filter(o => o.tempo !== null).length + 1
        : 1 + lista.filter(o => o.tempo !== null && o.tempo < item.tempo).length;
      item.empate = item.tempo !== null && lista.some(o => o !== item && o.tempo === item.tempo);
    });
    return lista;
  }

  function concluir() {
    if (estado.concluido) return;
    estado.concluido = true;
    const cl = estado.classificacao || classificar();
    const eu = cl.find(c => c.jogador);
    let pontos, texto;
    if (eu.tempo !== null) {
      const bonus = Math.max(0, Math.min(10, Math.round((24 - eu.tempo) * 2)));
      pontos = [100, 85, 70, 60][eu.lugar - 1] + bonus;
      const empate = eu.empate ? ' (empate)' : '';
      texto = eu.lugar === 1
        ? `Você venceu a corrida do estádio em ${fmtTempo(eu.tempo)}${empate}! Em Olímpia, o vencedor recebia uma coroa de ramos de oliveira.`
        : `Você chegou em ${ordinal(eu.lugar)} lugar${empate}, com ${fmtTempo(eu.tempo)}. Em Olímpia, só o vencedor de cada prova recebia a coroa de oliveira.`;
    } else {
      pontos = 40 + Math.round(eu.d / C.metros * 20);
      texto = `O tempo acabou antes da chegada: você percorreu ${Math.round(eu.d)} m dos ${C.metros} m do estádio.`;
    }
    if (opcoes.aoTerminar) opcoes.aoTerminar({ pontos, texto, lugar: eu.lugar, tempo: eu.tempo, classificacao: cl });
  }

  // ---------- Desenho ----------
  const xTela = (c) => C.inicioX + c.d * C.pxPorMetro + (C.H - RAIAS[c.raia].y) * C.cisalhamento - estado.camX;

  function atualizarCamera(dt, inicial) {
    const alvo = C.inicioX + jogador.d * C.pxPorMetro + jogador.v * C.pxPorMetro * .35 - W * .36;
    const lim = Math.max(0, Math.min(mundoW - W, alvo));
    if (inicial) estado.camX = lim;
    else estado.camX += (lim - estado.camX) * (1 - Math.exp(-dt * 5));
  }

  function desenharFundo() {
    const p = imgs.panorama;
    const escala = C.H / p.height;
    const larguraBg = p.width * escala;
    const paralaxe = (larguraBg - W) / Math.max(1, mundoW - W);
    const bx = estado.camX * paralaxe;
    ctx.drawImage(p, bx / escala, 0, W / escala, p.height, 0, 0, W, C.H);
    // pista na velocidade da câmera
    const tw = pista.width;
    let x = -((estado.camX % tw) + tw) % tw;
    for (; x < W; x += tw) ctx.drawImage(pista, x, C.topoPista);
  }

  function linhaPedra(xMundo, rotulo) {
    // linha de pedra (balbís) atravessando a pista, inclinada pela profundidade
    const xb = xMundo - estado.camX;
    const topo = C.topoPista + 18;
    const k = C.cisalhamento;
    const xTopo = xb + (C.H - topo) * k;
    if (xTopo < -200 || xb > W + 200) return;
    ctx.fillStyle = '#d9ccb0';
    ctx.beginPath();
    ctx.moveTo(xb - 16, C.H); ctx.lineTo(xb + 16, C.H);
    ctx.lineTo(xTopo + 11, topo); ctx.lineTo(xTopo - 11, topo);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,45,.55)'; ctx.lineWidth = 2; ctx.stroke();
    // sulcos para os pés
    ctx.strokeStyle = 'rgba(120,96,66,.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xb - 5, C.H); ctx.lineTo(xTopo - 3, topo);
    ctx.moveTo(xb + 6, C.H); ctx.lineTo(xTopo + 4, topo);
    ctx.stroke();
    // pedras de partida sob cada raia e postes de madeira entre as raias
    RAIAS.forEach((r, i) => {
      const x = xb + (C.H - r.y) * k;
      const w = 120 * r.escala, h = w * imgs.pedra.height / imgs.pedra.width;
      ctx.drawImage(imgs.pedra, x - w / 2, r.y - h * .55, w, h);
      if (i < RAIAS.length) {
        const yPoste = (i === 0 ? topo + 30 : (RAIAS[i - 1].y + r.y) / 2);
        const xp = xb + (C.H - yPoste) * k;
        const hp = 120 * (.7 + .3 * (yPoste - topo) / (C.H - topo));
        ctx.fillStyle = '#6e4a2a';
        ctx.fillRect(xp - 4, yPoste - hp, 8, hp);
        ctx.fillStyle = 'rgba(255,230,190,.4)';
        ctx.fillRect(xp - 4, yPoste - hp, 3, hp);
      }
    });
    if (rotulo) {
      // poste do marco (atrás dos atletas); a placa vem na passada de rótulos
      ctx.fillStyle = '#6e4a2a';
      ctx.fillRect(xTopo - 4, topo - 90, 8, 90);
      rotulos.push({ linha: true, texto: rotulo, x: xTopo, cabeca: topo - 90 });
    }
  }

  function arred(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function desenharCorredor(c) {
    const raia = RAIAS[c.raia];
    const folha = c.jogador ? FOLHA_ATLETA : FOLHA_RIVAIS;
    const img = c.jogador ? imgs.atleta : imgs.rivais;
    const alt = ALTURA_ATLETA * raia.escala * (c.jogador ? 1.06 : 1); // arte do jogador é mais esguia
    const s = alt / folha.alturaRef;
    const parado = c.v < .35;
    const quadro = parado ? folha.parado : Math.floor(c.fase * folha.quadros) % folha.quadros;
    const linha = c.jogador ? 0 : c.linha;
    const x = xTela(c);
    if (x < -300 || x > W + 300) return;
    const y = raia.y + (c.tropeco > 0 ? 6 : 0);
    // sombra (dourada sob o jogador, para identificá-lo de relance)
    if (c.jogador) {
      ctx.fillStyle = 'rgba(246,210,123,.55)';
      ctx.beginPath(); ctx.ellipse(x + 8 * s, raia.y + 3, 120 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(70,35,15,.28)';
    ctx.beginPath(); ctx.ellipse(x + 8 * s, raia.y + 2, 95 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(img,
      quadro * folha.celW, linha * folha.celH, folha.celW, folha.celH,
      x - folha.troncoX * s, y - folha.chaoY * s, folha.celW * s, folha.celH * s);
    rotulos.push({ c, x, cabeca: y - alt });
  }

  // Etiquetas desenhadas depois de todos os atletas, sem se sobreporem.
  const rotulos = [];
  function desenharRotulos() {
    const colocados = [];
    // prioridade: jogador, rivais, marcos da pista (estes sobem se necessário)
    const prio = r => r.linha ? 2 : r.c.jogador ? 0 : 1;
    rotulos.sort((a, b) => prio(a) - prio(b));
    for (const r of rotulos) {
      const { x } = r;
      if (r.linha) {
        ctx.font = '700 40px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(r.texto).width + 36, th = 60;
        let yc = r.cabeca - th / 2;
        for (let i = 0; i < 8 && colocados.some(o => Math.abs(o.x - x) < (o.w + tw) / 2 + 6 && Math.abs(o.y - yc) < (th + 44) / 2 + 4); i++) yc -= 52;
        colocados.push({ x, y: yc, w: tw });
        if (yc + th / 2 < r.cabeca) {
          ctx.strokeStyle = 'rgba(110,74,42,.85)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x, yc + th / 2); ctx.lineTo(x, r.cabeca); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(38,42,37,.88)';
        arred(x - tw / 2, yc - th / 2, tw, th, 14); ctx.fill();
        ctx.fillStyle = '#f6d27b';
        ctx.fillText(r.texto, x, yc + 2);
        continue;
      }
      const { c } = r;
      ctx.font = `700 ${c.jogador ? 34 : 28}px Arial, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const texto = c.jogador ? 'VOCÊ' : c.nome;
      const tw = ctx.measureText(texto).width + 24, th = 44;
      let yc = r.cabeca - 34;
      for (let tentativa = 0; tentativa < 6; tentativa++) {
        const bate = colocados.some(o => Math.abs(o.x - x) < (o.w + tw) / 2 + 6 && Math.abs(o.y - yc) < th + 4);
        if (!bate) break;
        yc -= th + 6;
      }
      colocados.push({ x, y: yc, w: tw });
      if (yc < r.cabeca - 40) { // linha guia até a cabeça quando a etiqueta subiu
        ctx.strokeStyle = c.jogador ? 'rgba(38,42,37,.8)' : 'rgba(255,249,235,.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, yc + th / 2); ctx.lineTo(x, r.cabeca - 8); ctx.stroke();
      }
      ctx.fillStyle = c.jogador ? 'rgba(38,42,37,.92)' : 'rgba(255,249,235,.9)';
      arred(x - tw / 2, yc - th / 2, tw, th, 12); ctx.fill();
      ctx.fillStyle = c.jogador ? '#f6d27b' : c.cor;
      ctx.fillText(texto, x, yc + 1);
      if (c.jogador) {
        ctx.beginPath(); ctx.moveTo(x - 12, yc + th / 2); ctx.lineTo(x + 12, yc + th / 2); ctx.lineTo(x, yc + th / 2 + 14); ctx.closePath();
        ctx.fillStyle = 'rgba(38,42,37,.92)'; ctx.fill();
      }
    }
    rotulos.length = 0;
  }

  function desenharIndicadores() {
    // rivais fora da tela: seta na borda com a diferença em metros
    for (const r of rivais) {
      const x = xTela(r);
      const dif = Math.round(r.d - jogador.d);
      if (x > W + 40 || x < -40) {
        const direita = x > W;
        const y = RAIAS[r.raia].y - 200;
        const bx = direita ? W - 300 : 20;
        ctx.fillStyle = 'rgba(38,42,37,.86)';
        arred(bx, y - 30, 280, 60, 14); ctx.fill();
        ctx.fillStyle = r.cor === '#a8452e' ? '#f19a7f' : r.cor === '#3c6a8f' ? '#9cc7ea' : '#9fd8c3';
        ctx.font = '700 30px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`${direita ? '' : '◀ '}${r.nome} ${dif > 0 ? '+' : ''}${dif} m${direita ? ' ▶' : ''}`, bx + 140, y + 1);
      }
    }
  }

  function painel(x, y, w, h) { ctx.fillStyle = 'rgba(38,42,37,.86)'; arred(x, y, w, h, 20); ctx.fill(); }

  function desenharHUD() {
    ctx.textBaseline = 'middle';
    // barra de progresso do estádio (posição de todos os atletas)
    const bw = Math.min(1150, W - 1060), bx = (W - bw) / 2, by = 26;
    painel(bx - 34, by, bw + 68, 128);
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillStyle = '#e8dcc4'; ctx.textAlign = 'left'; ctx.fillText('PARTIDA', bx, by + 32);
    ctx.textAlign = 'right'; ctx.fillText(`CHEGADA · ${C.metros} m`, bx + bw, by + 32);
    const ly = by + 88;
    ctx.fillStyle = '#7b6a50'; ctx.fillRect(bx, ly - 4, bw, 8);
    ctx.fillStyle = '#f6d27b'; ctx.fillRect(bx, ly - 4, bw * Math.min(1, jogador.d / C.metros), 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + bw - 4, ly - 20, 8, 40);
    for (const c of [...rivais, jogador]) {
      const px = bx + bw * Math.min(1, c.d / C.metros);
      ctx.beginPath(); ctx.arc(px, ly, c.jogador ? 18 : 14, 0, Math.PI * 2);
      ctx.fillStyle = c.cor; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = c.jogador ? '#fff7dc' : '#262a25'; ctx.stroke();
    }
    // tempo, posição e ritmo
    painel(26, 26, 470, 196);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8dcc4'; ctx.font = '700 26px Arial, sans-serif';
    ctx.fillText('TEMPO', 54, 60);
    ctx.fillText('POSIÇÃO', 290, 60);
    ctx.fillStyle = '#fff7dc'; ctx.font = '800 62px Georgia, serif';
    const tempo = jogador.chegada ? jogador.chegada.tempo : (estado.fase === 'contagem' ? 0 : estado.t);
    ctx.fillText(tempo.toFixed(1).replace('.', ','), 54, 116);
    const pos = jogador.chegada
      ? 1 + corredores.filter(c => c.chegada && c.chegada.tempo < jogador.chegada.tempo).length
      : 1 + corredores.filter(c => !c.jogador && (c.chegada || c.d > jogador.d)).length;
    ctx.fillStyle = pos === 1 ? '#f6d27b' : '#fff7dc';
    ctx.fillText(ordinal(pos), 290, 116);
    const rit = Math.min(1, (estado.ritmo || 0) / C.ritmoIdeal);
    ctx.fillStyle = '#e8dcc4'; ctx.font = '700 26px Arial, sans-serif';
    ctx.fillText('RITMO', 54, 184);
    ctx.fillStyle = '#5b513f'; arred(160, 170, 306, 28, 10); ctx.fill();
    ctx.fillStyle = rit > .92 ? '#8da75a' : '#e0a64a'; arred(160, 170, Math.max(14, 306 * rit), 28, 10); ctx.fill();

    // teclas: destaca a próxima tecla esperada
    const prox = estado.ultimaTecla === 'a' ? 'd' : estado.ultimaTecla === 'd' ? 'a' : '';
    const kx = W - 400, ky = 26;
    painel(kx, ky, 374, 196);
    ['a', 'd'].forEach((k, i) => {
      const x = kx + 26 + i * 172, f = estado.teclaFlash[k];
      const esperado = estado.fase === 'correndo' && !jogador.chegada && (!prox || prox === k);
      ctx.fillStyle = f > 0 ? '#f0d17d' : esperado ? '#fff7dc' : '#8c8473';
      arred(x, ky + 22 + f * 8, 150, 108, 18); ctx.fill();
      if (esperado) { ctx.lineWidth = 6; ctx.strokeStyle = '#f6d27b'; ctx.stroke(); }
      ctx.fillStyle = '#262a25'; ctx.font = '800 66px Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(k.toUpperCase(), x + 75, ky + 80 + f * 8);
    });
    ctx.fillStyle = estado.erroFlash > 0 ? '#f19a7f' : '#e8dcc4'; ctx.font = '700 26px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(estado.erroFlash > 0 ? 'TROPEÇO!' : 'ALTERNE', kx + 187, ky + 166);
  }

  function desenharMensagens() {
    if (estado.fase === 'carregando') {
      ctx.fillStyle = '#2d2a24'; ctx.fillRect(0, 0, W, C.H);
      ctx.fillStyle = '#fff7dc'; ctx.font = '700 44px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(estado.erro || 'Preparando o estádio…', W / 2, C.H / 2);
      return;
    }
    if (estado.fase === 'contagem') {
      const n = Math.ceil(estado.contagem);
      ctx.fillStyle = 'rgba(38,42,37,.86)';
      const cx = Math.max(W / 2, W - 760); // à direita dos atletas na largada
      arred(cx - 700, 250, 1400, 190, 26); ctx.fill();
      ctx.fillStyle = '#fff7dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 52px Georgia, serif';
      ctx.fillText('Corrida do estádio: cerca de 192 metros em linha reta', cx, 310);
      ctx.font = '400 38px Arial, sans-serif'; ctx.fillStyle = '#e8dcc4';
      ctx.fillText('Alterne A e D no ritmo certo. Segurar a tecla não faz correr.', cx, 390);
      const frac = estado.contagem - Math.floor(estado.contagem);
      ctx.save();
      ctx.translate(cx, 580); ctx.scale(.8 + frac * .3, .8 + frac * .3);
      ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(39,49,45,.92)'; ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = '#f5d27c'; ctx.stroke();
      ctx.fillStyle = '#fff5d7'; ctx.font = '800 124px Georgia, serif';
      ctx.fillText(String(Math.max(1, n)), 0, 6);
      ctx.restore();
    }
    if (estado.avisoT > 0) {
      ctx.globalAlpha = Math.min(1, estado.avisoT * 2);
      ctx.font = '700 48px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(estado.aviso).width + 80;
      ctx.fillStyle = estado.erroFlash > 0 ? 'rgba(164,78,52,.94)' : 'rgba(97,116,65,.94)';
      const ax = Math.min(W - w / 2 - 20, Math.max(W * .62, w / 2 + 20));
      arred(ax - w / 2, 250, w, 90, 22); ctx.fill();
      ctx.fillStyle = '#fff7dc'; ctx.fillText(estado.aviso, ax, 297);
      ctx.globalAlpha = 1;
    }
    if (estado.fase === 'resultado') desenharClassificacao();
    if (estado.pausado) {
      ctx.fillStyle = 'rgba(20,22,20,.6)'; ctx.fillRect(0, 0, W, C.H);
      ctx.fillStyle = '#fff7dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 72px Georgia, serif'; ctx.fillText('PAUSA', W / 2, C.H / 2 - 30);
      ctx.font = '400 42px Arial, sans-serif';
      ctx.fillText('Clique aqui ou aperte A ou D para continuar', W / 2, C.H / 2 + 40);
    }
  }

  function desenharClassificacao() {
    const cl = estado.classificacao;
    const a = Math.min(1, estado.resultadoT * 3);
    ctx.globalAlpha = a;
    const w = 1000, h = 140 + cl.length * 92 + 80, x = W / 2 - w / 2, y = 200;
    ctx.fillStyle = 'rgba(38,42,37,.92)'; arred(x, y, w, h, 26); ctx.fill();
    ctx.fillStyle = '#f6d27b'; ctx.font = '800 60px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Classificação', W / 2, y + 70);
    cl.forEach((c, i) => {
      const ly = y + 170 + i * 92;
      if (c.jogador) { ctx.fillStyle = 'rgba(246,210,123,.2)'; arred(x + 30, ly - 40, w - 60, 80, 16); ctx.fill(); }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff7dc'; ctx.font = '800 48px Georgia, serif';
      ctx.fillText(ordinal(c.lugar), x + 60, ly);
      ctx.beginPath(); ctx.arc(x + 170, ly, 16, 0, Math.PI * 2); ctx.fillStyle = c.cor; ctx.fill();
      ctx.fillStyle = '#fff7dc'; ctx.font = `${c.jogador ? 800 : 400} 44px Arial, sans-serif`;
      ctx.fillText(c.jogador ? 'Você' : `Atleta de ${c.nome}`, x + 205, ly);
      ctx.textAlign = 'right';
      ctx.fillText(c.tempo === null ? `${Math.round(c.d)} m` : fmtTempo(c.tempo) + (c.empate ? ' (empate)' : ''), x + w - 60, ly);
    });
    ctx.textAlign = 'center'; ctx.font = '400 34px Arial, sans-serif'; ctx.fillStyle = '#e8dcc4';
    ctx.fillText('Clique ou aperte Enter para continuar', W / 2, y + h - 46);
    ctx.globalAlpha = 1;
  }

  function desenhar() {
    const s = canvas.width / W;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    if (estado.fase === 'carregando') { desenharMensagens(); return; }
    desenharFundo();
    linhaPedra(C.inicioX, estado.fase === 'contagem' ? 'PARTIDA' : '');
    linhaPedra(chegadaX, 'CHEGADA');
    for (const c of corredores) desenharCorredor(c);
    if (estado.fase !== 'resultado') desenharRotulos(); else rotulos.length = 0;
    desenharIndicadores();
    if (estado.fase !== 'resultado') desenharHUD();
    desenharMensagens();
  }

  // ---------- Laço principal ----------
  function avancar(dt) {
    if (estado.fase === 'carregando' || estado.pausado || dt <= 0 || estado.destruido) return;
    const passos = Math.ceil(dt / C.dtMax);
    const h = dt / passos;
    for (let i = 0; i < passos && !estado.concluido; i++) {
      simular(h);
      atualizarCamera(h, false);
    }
    estado.teclaFlash.a = Math.max(0, estado.teclaFlash.a - dt * 6);
    estado.teclaFlash.d = Math.max(0, estado.teclaFlash.d - dt * 6);
    estado.erroFlash = Math.max(0, estado.erroFlash - dt * 1.2);
    estado.avisoT = Math.max(0, estado.avisoT - dt);
    if (jogador.tropeco > 0 && jogador.chegada) jogador.tropeco = 0;
  }

  function quadro(agora) {
    if (estado.destruido) return;
    let dt = (agora - (estado.ultimoQuadro || agora)) / 1000;
    estado.ultimoQuadro = agora;
    // Limite: um quadro nunca avança mais que 0,1 s (troca de aba, travada do
    // computador). Em máquinas lentas a simulação roda em subpassos estáveis.
    dt = Math.max(0, Math.min(dt, .1));
    if (!estado.congelado) avancar(dt);
    if (agora && estado.ultimoMedido) estado.fpsAmostras.push(agora - estado.ultimoMedido);
    if (estado.fpsAmostras.length > 240) estado.fpsAmostras.shift();
    estado.ultimoMedido = agora;
    const t0 = performance.now();
    desenhar();
    estado.custoDesenho = estado.custoDesenho * .95 + (performance.now() - t0) * .05;
    estado.raf = requestAnimationFrame(quadro);
  }

  Promise.all(Object.values(ARQUIVOS).map(carregar)).then(lista => {
    if (estado.destruido) return;
    imgs = Object.fromEntries(Object.keys(ARQUIVOS).map((k, i) => [k, lista[i]]));
    prepararPista();
    atualizarCamera(0, true);
    estado.fase = 'contagem';
    tocar(420, .1);
    canvas.focus({ preventScroll: true });
  }).catch(err => { estado.erro = err.message; });
  estado.raf = requestAnimationFrame(quadro);

  return {
    destruir() {
      estado.destruido = true;
      cancelAnimationFrame(estado.raf);
      observador.disconnect();
      window.removeEventListener('keydown', aoTeclar);
      window.removeEventListener('blur', pausar);
      document.removeEventListener('visibilitychange', aoVisibilidade);
      canvas.removeEventListener('pointerdown', aoClicarCanvas);
      for (const [b, h] of botoesHandlers) b.removeEventListener('pointerdown', h);
      canvas.remove();
    },
    // usado nos testes automatizados e para medir desempenho
    _estado: () => ({
      fase: estado.fase, t: estado.t, pausado: estado.pausado, camX: estado.camX,
      jogador: { d: jogador.d, v: jogador.v, chegada: jogador.chegada },
      rivais: rivais.map(r => ({ nome: r.nome, d: r.d, v: r.v, chegada: r.chegada })),
      classificacao: estado.classificacao,
      frameMs: estado.fpsAmostras.length ? estado.fpsAmostras.reduce((a, b) => a + b, 0) / estado.fpsAmostras.length : null,
      custoDesenhoMs: estado.custoDesenho, larguraLogica: W, canvas: [canvas.width, canvas.height]
    }),
    // avanço determinístico para testes (independe do requestAnimationFrame)
    _avancar(segundos, passo = 1 / 60) {
      for (let t = 0; t < segundos - 1e-9; t += passo) avancar(passo);
      desenhar();
    },
    _congelar(sim = true) { estado.congelado = sim; },
    _desenharMs(n = 30) { const t0 = performance.now(); for (let i = 0; i < n; i++) desenhar(); return (performance.now() - t0) / n; },
    _pressionar: pressionar
  };
}
