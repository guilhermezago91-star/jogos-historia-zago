// Menu principal e abertura (D-132, D-149). Reaproveita a cidade e a câmera fixa (fixar/soltarFixo);
// não modela nada novo. Contrato com o resto do jogo: #inicio visível = jogo parado (main.js, onde.js, testes).
// O menu aparece na hora, sobre uma foto da própria cidade (#menuFundo). Quando a cidade fica pronta, a foto some e as duas cenas da
// abertura passam atrás do menu. Têm versão parada (Configurações ou "menos movimento" no computador) e são puladas no modo #teste.
import { $ } from '../util.js';
import { P } from '../estado.js';
import { KEY_CONFIG, lerConfig } from '../config.js';
import { fixar, soltarFixo, CAM, alternarPrimeiraPessoa } from '../jogador/camera.js';
import { prenderHora } from '../mundo/ceu.js';
import { alternarRotulos } from '../mundo/rotulos.js';
import { VOZ, alternarVoz } from './voz.js';
import { dialogoAberto } from './dialogo.js';
import { livroAberto } from './livro.js';
import { interiorVisivel } from '../mundo/acropole.js';

const AMANHECER = -1;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Câmeras: [posição, alvo] na Planta C. Escolhidas na prévia aprovada em 18/12/2026.
const PLANOS = {
  // a cidade vista do Cerâmico: Ágora, Hefesteion e a Acrópole ao fundo
  cidade: { de: [V(-118, 24, -82), V(46, 30, 72)], ate: [V(-104, 21, -70), V(52, 30, 74)] },
  // a Acrópole por cima dos telhados, ao sul da Ágora
  acropole: { de: [V(-34, 19, -60), V(66, 24, 60)], ate: [V(-26, 17, -52), V(62, 24, 62)] },
};
// onde a câmera fica parada atrás do menu, conforme o formato da tela
function planoMenu() {
  const w = innerWidth, h = innerHeight;
  if (h > w) return [V(-20, 14, -40), V(40, 2, 62)];        // celular em pé: Acrópole no alto, menu embaixo
  if (h <= 500) return [V(-30, 16, -48), V(100, 14, -6)];   // celular deitado: Acrópole à direita do menu
  return PLANOS.acropole.ate;
}
const CENAS = [
  { plano: 'cidade', seg: 6, legenda: 'O sol nasce sobre Atenas.' },
  { plano: 'acropole', seg: 6, legenda: 'Mais um dia começa na cidade.' },
];

let acoes = null, estado = 'fechado', emJogo = false, rotulosAntes = null, raf = 0, passeando = false, voltarFoco = null;

const salvarConfig = c => { try { localStorage.setItem(KEY_CONFIG, JSON.stringify(c)); } catch (e) { } };
const menosMovimento = () => lerConfig().abertura === 'parada' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- cena parada atrás do menu ---------- */
function prepararCena() {
  document.body.classList.add('em-menu');
  P.locked = true;
  prenderHora(AMANHECER);
  if (rotulosAntes === null) {   // esconde os nomes dos lugares e lembra como estavam
    const agora = alternarRotulos();
    rotulosAntes = !agora;
    if (agora) alternarRotulos();
  }
}
function liberarCena() {
  document.body.classList.remove('em-menu');
  pararPasseio();
  prenderHora(null);
  soltarFixo();
  if (rotulosAntes) alternarRotulos();
  rotulosAntes = null;
}
const pararCamera = () => { const [pos, alvo] = planoMenu(); fixar(pos, alvo, true); };

/* ---------- abertura: as duas cenas passam atrás do menu ---------- */
// chamado por main.js quando a cidade inteira está pronta e ninguém entrou no jogo ainda
export function mostrarCidade(parada) {
  if (estado === 'fechado') return;
  $('menuFundo').classList.add('some');
  if (parada || menosMovimento() || innerHeight > innerWidth) { pararCamera(); return; }   // em pé, o menu cobre a cidade das cenas
  // o tempo anda por quadro, no máximo 1/4 s: um engasgo longo não pula a cena, e computador lento ainda termina
  const total = CENAS.reduce((s, c) => s + c.seg, 0);
  let decorrido = 0, antes = performance.now();
  passeando = true;
  const passo = agora => {
    decorrido += Math.min(.25, Math.max(0, (agora - antes) / 1000)); antes = agora;
    let t = decorrido;
    if (t >= total) { pararPasseio(); pararCamera(); return; }
    let i = 0; while (t > CENAS[i].seg) { t -= CENAS[i].seg; i++; }
    const C = CENAS[i], k = t / C.seg, ease = k * k * (3 - 2 * k), p = PLANOS[C.plano];
    fixar(p.de[0].clone().lerp(p.ate[0], ease), p.de[1].clone().lerp(p.ate[1], ease), true);
    // escurece um instante na troca de cena
    const borda = Math.min(t, C.seg - t);
    $('abFade').style.opacity = i > 0 && t < .6 ? 1 - t / .6 : (i < CENAS.length - 1 && borda < .6 ? 1 - borda / .6 : 0);
    if ($('abLegenda').textContent !== C.legenda) $('abLegenda').textContent = C.legenda;
    raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
}
function pararPasseio() { passeando = false; cancelAnimationFrame(raf); $('abFade').style.opacity = 0; $('abLegenda').textContent = ''; }

/* ---------- menu principal ---------- */
function botoesMenu() { return [...$('menuPrincipal').querySelectorAll('button')].filter(b => !b.hidden); }

function mostrarMenu() {
  estado = 'menu';
  $('menuSub').hidden = true; $('menuPrincipal').hidden = false;
  if (!passeando) pararCamera();
  $('btContinuar').hidden = !acoes.temSalvo();
  const foco = voltarFoco && !voltarFoco.hidden ? voltarFoco : ($('btContinuar').hidden ? $('btComecar') : $('btContinuar'));
  voltarFoco = null;
  foco.focus();
}

export function fecharMenu() {
  estado = 'fechado';
  $('menuPrincipal').hidden = true; $('menuSub').hidden = true; $('menuFundo').classList.add('some');
  $('inicio').hidden = true;
  liberarCena();
  P.locked = false;
  emJogo = true;
}

/* ---------- telas internas: em breve, configurações, créditos ---------- */
function subtela(olho, titulo, html, origem) {
  estado = 'sub';
  voltarFoco = origem;
  $('subOlho').textContent = olho; $('subTit').textContent = titulo; $('subCorpo').innerHTML = html;
  $('menuPrincipal').hidden = true; $('menuSub').hidden = false;
  ($('subCorpo').querySelector('button') || $('btVoltarMenu')).focus();
}

const EM_BREVE = {
  btAulas: ['Aulas de História', 'Aqui vão ficar as aulas em vídeo do professor Zago sobre a Grécia Antiga.'],
  btEnciclopedia: ['Enciclopédia', 'Aqui vai ficar uma enciclopédia ilustrada para consultar lugares, pessoas, objetos e palavras de Atenas.'],
};

function opcao(id, rotulo, valores, atual, ajuda) {
  return '<div class="cfg"><span class="cfg-nome">' + rotulo + '</span><div class="cfg-opcoes" role="group" aria-label="' + rotulo + '">' +
    valores.map(([v, t]) => '<button class="ghost" data-cfg="' + id + '" data-v="' + v + '" aria-pressed="' + (v === atual) + '">' + t + '</button>').join('') +
    '</div>' + (ajuda ? '<small>' + ajuda + '</small>' : '') + '</div>';
}

function configuracoes(origem) {
  const c = lerConfig();
  const html =
    opcao('voz', 'Som: vozes lidas em voz alta', [['nao', 'Desligadas'], ['sim', 'Ligadas']], VOZ.ligada ? 'sim' : 'nao', VOZ.disponivel ? 'É o único som do jogo por enquanto. Também muda com a tecla O.' : 'Este navegador não lê textos em voz alta.') +
    opcao('qualidade', 'Qualidade gráfica', [['normal', 'Normal'], ['leve', 'Leve']], c.qualidade === 'leve' ? 'leve' : 'normal', 'Leve é para computador fraco. Vale na próxima vez que o jogo abrir.') +
    opcao('abertura', 'Abertura', [['movimento', 'Com movimento'], ['parada', 'Parada']], c.abertura === 'parada' ? 'parada' : 'movimento') +
    opcao('camera', 'Câmera', [['3', '3ª pessoa'], ['1', '1ª pessoa']], CAM.first ? '1' : '3', 'Também muda com a tecla V.') +
    '<div class="cfg"><span class="cfg-nome">Controles</span><p class="cfg-teclas">' +
    '<kbd>W</kbd>/<kbd>S</kbd> ou <kbd>↑</kbd>/<kbd>↓</kbd> andam · <kbd>A</kbd>/<kbd>D</kbd> ou <kbd>←</kbd>/<kbd>→</kbd> viram · <kbd>Shift</kbd> corre · ' +
    '<kbd>Enter</kbd> ou <kbd>Espaço</kbd> conversam · <kbd>M</kbd> mapa · <kbd>B</kbd> livro · <kbd>C</kbd> caminho · <kbd>V</kbd> câmera · <kbd>Esc</kbd> menu. ' +
    'No celular, toque e arraste.</p></div>';
  subtela('Menu', 'Configurações', html, origem);
}

function mudarConfig(b) {
  const id = b.dataset.cfg, v = b.dataset.v;
  if (id === 'voz') { if ((v === 'sim') !== VOZ.ligada && VOZ.disponivel) alternarVoz(); }
  else if (id === 'camera') { if ((v === '1') !== CAM.first) alternarPrimeiraPessoa(); const c = lerConfig(); c.camera = v; salvarConfig(c); }
  else { const c = lerConfig(); c[id] = v; salvarConfig(c); }
  const atual = id === 'voz' ? (VOZ.ligada ? 'sim' : 'nao') : id === 'camera' ? (CAM.first ? '1' : '3') : v;
  b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === atual)));
}

function creditos(origem) {
  subtela('Menu', 'Créditos',
    '<p><b>Criação e roteiro:</b> professor José Guilherme Zago, professor de História da rede pública de São Paulo, com ajuda de inteligência artificial.</p>' +
    '<p><b>Mapa:</b> a cidade segue a Planta C do projeto, feita a partir de mapas e plantas arqueológicas de Atenas.</p>' +
    '<p><b>Modelos 3D:</b> 0 A.D. (Wildfire Games, CC BY-SA 3.0), Kenney, Quaternius, MakeHuman (corpos das pessoas, CC0), Shuriken Studio, reodesuxz, vinish.dev, Davide Specchi, dimitryzub, WoodwindsRock, Albert Gregl e MMC Works (CC BY 4.0), baemar06 e Scan-the-World (CC BY-NC-SA 4.0, uso não comercial), Cleveland Museum of Art e Museum für Kunst und Gewerbe Hamburg (domínio público).</p>' +
    '<p><b>Programas e letras:</b> Three.js (licença MIT); fontes Marcellus e Alegreya Sans (Google Fonts, licença SIL OFL).</p>' +
    '<p class="dim">A lista completa, com links e licenças, está no fim do Livro dos Deuses e na pasta do projeto.</p>', origem);
}

/* ---------- teclado: setas andam pela lista, Esc volta ---------- */
function teclado(e) {
  if (!$('carregando').hidden) return;   // na tela de carregamento, as teclas são do mapa e do verdadeiro ou falso
  if (estado === 'fechado') {
    // Esc durante o jogo abre o menu, se nada estiver aberto por cima (o Livro, o mapa e o Partenon fecham com o próprio Esc)
    if (e.key === 'Escape' && !e.repeat && emJogo && !P.locked && !dialogoAberto() && !livroAberto() && $('mapaGrande').hidden && !interiorVisivel()) {
      e.preventDefault(); e.stopImmediatePropagation(); abrirMenu();
    }
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (estado === 'sub') mostrarMenu();
    else if (estado === 'menu' && emJogo) fecharMenu();   // de volta ao jogo, do jeito que estava
    return;
  }
  if (estado === 'menu' && /^Arrow(Up|Down)$/.test(e.key)) {
    const lista = botoesMenu(), i = lista.indexOf(document.activeElement);
    const n = e.key === 'ArrowDown' ? (i + 1) % lista.length : (i - 1 + lista.length) % lista.length;
    lista[i < 0 ? 0 : n].focus(); e.preventDefault(); e.stopImmediatePropagation();
  }
  if (estado === 'sub' && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) {
    const lista = [...$('menuSub').querySelectorAll('button')], i = lista.indexOf(document.activeElement);
    const n = /Down|Right/.test(e.key) ? (i + 1) % lista.length : (i - 1 + lista.length) % lista.length;
    lista[i < 0 ? 0 : n].focus(); e.preventDefault(); e.stopImmediatePropagation();
  }
}

/* ---------- entrada ---------- */
// acoes: { iniciar, continuar, explorar, temSalvo, preparar } (main.js). preparar(qual) devolve null se já dá para entrar, ou uma
// Promise que termina quando o lugar onde Nikos vai aparecer estiver pronto (a tela de carregamento fica por cima enquanto isso).
export function ligarMenu(a) {
  acoes = a;
  const entrar = f => { fecharMenu(); f(); };
  const sair = qual => () => {
    if (estado !== 'menu') return;
    const espera = acoes.preparar(qual);
    if (!espera) { entrar(acoes[qual]); return; }
    estado = 'entrando';
    espera.then(() => entrar(acoes[qual]));
  };
  $('btComecar').onclick = sair('iniciar');
  $('btContinuar').onclick = sair('continuar');
  $('btExplorar').onclick = sair('explorar');
  for (const id in EM_BREVE) $(id).onclick = e => subtela('Em breve', EM_BREVE[id][0], '<p>' + EM_BREVE[id][1] + '</p>', e.currentTarget);
  $('btConfig').onclick = e => configuracoes(e.currentTarget);
  $('btCreditos').onclick = e => creditos(e.currentTarget);
  $('btVoltarMenu').onclick = mostrarMenu;
  $('subCorpo').addEventListener('click', e => { const b = e.target.closest('button[data-cfg]'); if (b) mudarConfig(b); });
  window.addEventListener('keydown', teclado, true);
  window.addEventListener('resize', () => { if (!passeando && (estado === 'menu' || estado === 'sub')) pararCamera(); });   // celular virou: ângulo da nova posição   // na captura: decide antes dos atalhos do jogo
  if (lerConfig().camera === '1' && !CAM.first) alternarPrimeiraPessoa();
}

export function abrirMenu() {
  prepararCena();
  $('inicio').hidden = false;
  mostrarMenu();
}
export const menuAberto = () => estado !== 'fechado';
