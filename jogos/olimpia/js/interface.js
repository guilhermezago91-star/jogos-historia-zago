import { MotorJogo } from './motor.js';
import { posicionarPersonagem, prepararPersonagem } from './personagem.js';
import { embaralharAlternativas } from './perguntas.js';
import { corrida } from './provas/corrida.js';
import { salto } from './provas/salto.js';
import { disco } from './provas/disco.js';
import { dardo } from './provas/dardo.js';
import { luta } from './provas/luta.js';
import { iniciarCorrida } from './provas/corrida-cena.js';

const motor = new MotorJogo();
const events = [corrida, salto, disco, dardo, luta];
prepararPersonagem();

let current = 0;
let score = 0;
let pontosPerguntas = 0; // acertos nas perguntas (20 cada), somados às marcas das provas
let scores = [];
let best = 0;
let active = false;
let modeData = {};
let soundOn = true;
let ctx = null;
const $ = id => document.getElementById(id);

function show(id) {
  document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
  $(id).classList.add('active');
  updateProgress();
}

function updateProgress() {
  const count = Math.min(current, 5);
  $('stepCount').textContent = `${count} / 5`;
  $('progressBar').style.width = `${count * 20}%`;
  $('stepLabel').textContent = count === 0 ? 'JORNADA' : count === 5 ? 'CONCLUÍDA' : 'PROGRESSO';
}

function showIntro() {
  current = 0;
  score = 0;
  pontosPerguntas = 0;
  scores = [];
  show('intro');
}

function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  motor.agendar(() => $('toast').classList.remove('show'), 1100);
}

function playTone(freq = 540, duration = .08) {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.frequency.value = freq;
    oscillator.type = 'sine';
    gain.gain.setValueAtTime(.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + duration);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  } catch (error) {
    // O jogo continua funcionando mesmo se o navegador bloquear o áudio.
  }
}

$('soundBtn').onclick = () => {
  soundOn = !soundOn;
  $('soundBtn').textContent = soundOn ? '♫' : '♪';
  if (soundOn) playTone();
};

function encerrarCorrida() {
  if (modeData.corrida) modeData.corrida.destruir();
  modeData.corrida = null;
  $('stage').classList.remove('corrida-ativa');
}

function startEvent(index) {
  motor.cancelarTudo();
  encerrarCorrida();
  current = index;
  modeData = {};
  const event = events[index];
  active = event.mode !== 'race';
  show('competition');
  $('eventTitle').textContent = event.name;
  $('stage').classList.remove('racing', 'race-finished');
  document.querySelectorAll('.lane-line').forEach(line => { line.style.left = ''; });
  $('stage').style.backgroundImage = `linear-gradient(#fff0,#4c2d0c0b),url('assets/cenarios/${event.background}')`;
  $('stage').style.backgroundSize = '';
  $('stage').style.backgroundPosition = '';
  $('stage').style.backgroundRepeat = '';
  $('eventIndex').textContent = `PROVA ${index + 1} DE 5`;
  $('eventType').textContent = event.kind;
  $('stageHint').innerHTML = event.hint + '<small>Olhe os comandos abaixo</small>';
  $('instruction').innerHTML = event.help;
  $('athlete').classList.remove('race-running');
  document.querySelectorAll('.rival').forEach((rival, index) => {
    rival.classList.remove('rival-running');
    rival.style.left = rival.dataset.start + '%';
  });
  posicionarPersonagem($('athlete'), 9);
  $('controls').innerHTML = '';
  setupMode(event);
  updateProgress();
}

function finish(value, texto) {
  if (!active) return;
  active = false;
  motor.cancelar(modeData.timer);
  motor.cancelar(modeData.countdownTimer);
  value = Math.max(0, Math.round(value));
  scores[current] = value;
  score = scores.reduce((sum, item) => sum + item, 0) + pontosPerguntas;
  best = Math.max(best, score);
  $('scoreValue').textContent = value;
  $('scoreUnit').textContent = events[current].unit;
  $('resultTitle').textContent = value >= (events[current].mode === 'wrestle' ? 3 : events[current].mode === 'race' ? 90 : 35)
    ? 'Excelente desempenho!' : 'Prova concluída!';
  $('resultText').textContent = [
    'Você cruzou a linha de chegada da prova do estádio em Olímpia.',
    'Boa impulsão! A marca ficou registrada.',
    'O disco voou pela arena.',
    'Um lançamento forte e bem direcionado!',
    'Você leu os movimentos e marcou pontos.'
  ][current];
  if (texto) $('resultText').textContent = texto;
  $('resultIcon').textContent = ['🏁', '🦵', '🥏', '➶', '🤼'][current];
  playTone(680, .22);
  show('result');
}

function setupMode(event) {
  const controls = $('controls');
  if (event.mode === 'race') {
    controls.innerHTML = '<div class="meter" aria-label="Ritmo da corrida"><i id="meterFill"></i></div><button class="tap race-key" data-key="a" aria-label="Pressionar A">A</button><button class="tap race-key" data-key="d" aria-label="Pressionar D">D</button><button class="tap tela-cheia" id="telaCheia" aria-label="Tela cheia">⛶</button>';
    active = true;
    $('stage').classList.add('corrida-ativa');
    $('stage').style.backgroundImage = 'none';
    $('telaCheia').onclick = () => {
      const palco = $('stage');
      if (document.fullscreenElement) document.exitFullscreen();
      else if (palco.requestFullscreen) palco.requestFullscreen().catch(() => {});
    };
    modeData.corrida = iniciarCorrida($('stage'), {
      medidor: $('meterFill'),
      botoes: { a: document.querySelector('[data-key="a"]'), d: document.querySelector('[data-key="d"]') },
      tocar: playTone,
      aoTerminar: resultado => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        modeData.ultimaCorrida = resultado;
        encerrarCorrida();
        finish(resultado.pontos, resultado.texto);
      }
    });
    window.__corrida = modeData.corrida; // apoio a testes no console
    return;
  }

  if (event.mode === 'jump') {
    controls.innerHTML = '<div class="meter"><i id="meterFill"></i></div><button class="tap" id="jumpBtn">SALTAR</button>';
    modeData.phase = 0;
    modeData.timer = motor.repetir(() => {
      if (!active) return;
      modeData.phase = (modeData.phase + 2.1) % 100;
      const fill = $('meterFill');
      if (fill) fill.style.width = modeData.phase + '%';
      if (fill) fill.style.background = modeData.phase > 68 && modeData.phase < 84 ? '#8da75a' : '';
    }, 45);
    $('jumpBtn').onclick = () => {
      const quality = Math.max(0, 1 - Math.abs(modeData.phase - 76) / 50);
      finish(3 + quality * 5 + Math.random() * .35);
    };
  }

  if (event.mode === 'disk' || event.mode === 'javelin') {
    const isDisk = event.mode === 'disk';
    controls.innerHTML = `<label style="font-size:12px;font-weight:700">Força <input class="range-control" id="power" type="range" min="25" max="100" value="72"></label><label style="font-size:12px;font-weight:700">Ângulo <input class="range-control" id="angle" type="range" min="15" max="75" value="${isDisk ? 43 : 38}"></label><button class="tap" id="throwBtn">LANÇAR ↗</button>`;
    $('throwBtn').onclick = () => {
      const power = +$('power').value;
      const angle = +$('angle').value;
      const optimum = isDisk ? 42 : 36;
      const angleFactor = Math.max(.15, 1 - Math.abs(angle - optimum) / 58);
      const distance = (isDisk ? 34 : 43) * (power / 100) * angleFactor + Math.random() * 2;
      playTone(400, .18);
      $('athlete').style.left = '46%';
      motor.agendar(() => finish(distance), 600);
    };
  }

  if (event.mode === 'wrestle') {
    controls.innerHTML = '<div class="meter"><i id="meterFill"></i></div><button class="tap" id="attack">ATACAR</button><button class="tap" id="defend">DEFENDER</button>';
    modeData.points = 0;
    modeData.state = 'ready';
    modeData.timer = motor.agendar(wrestleCue, 1400);
    $('attack').onclick = () => {
      if (!active) return;
      if (modeData.state === 'opening') {
        modeData.points++;
        modeData.state = 'ready';
        toast('Ponto marcado!');
        playTone(600);
        $('meterFill').style.width = modeData.points * 25 + '%';
        modeData.timer = motor.agendar(wrestleCue, 900);
        if (modeData.points >= 4) finish(4);
      } else {
        modeData.points = Math.max(0, modeData.points - 1);
        toast('Espere a abertura!');
        playTone(190);
      }
    };
    $('defend').onclick = () => {
      if (!active) return;
      if (modeData.state === 'opening') {
        modeData.state = 'ready';
        toast('Boa defesa!');
        $('meterFill').style.width = modeData.points * 25 + '%';
        modeData.timer = motor.agendar(wrestleCue, 800);
      } else toast('Aguarde o ataque rival.');
    };
  }
}

function wrestleCue() {
  if (!active) return;
  modeData.state = 'opening';
  toast('Abertura! Ataque ou defenda!');
  playTone(800, .15);
  $('meterFill').style.width = Math.max(18, modeData.points * 25) + '%';
  modeData.timer = motor.agendar(() => {
    if (modeData.state === 'opening') {
      modeData.state = 'ready';
      toast('O rival se moveu!');
      playTone(220);
      modeData.timer = motor.agendar(wrestleCue, 850);
    }
  }, 1050);
}

function showQuiz() {
  const event = events[current];
  $('quizTitle').textContent = event.q;
  $('feedback').textContent = '';
  $('continueBtn').style.display = 'none';
  $('answers').innerHTML = '';
  const alternatives = embaralharAlternativas(event);
  alternatives.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'answer';
    button.textContent = String.fromCharCode(65 + index) + ') ' + option.texto;
    button.onclick = () => {
      if ($('feedback').dataset.answered) return;
      $('feedback').dataset.answered = '1';
      button.classList.add(option.correta ? 'correct' : 'wrong');
      if (!option.correta) $('answers').children[alternatives.findIndex(item => item.correta)].classList.add('correct');
      $('feedback').textContent = (option.correta ? '✓ Correto! ' : 'Quase! ') + event.why;
      $('feedback').style.color = option.correta ? '#5b7738' : '#a44e34';
      if (option.correta) {
        pontosPerguntas += 20;
        score += 20;
        playTone(720, .2);
      } else playTone(240);
      $('continueBtn').style.display = 'inline-block';
    };
    $('answers').appendChild(button);
  });
  $('feedback').dataset.answered = '';
  show('quiz');
}

function continueJourney() {
  best = Math.max(best, score);
  if (current < events.length - 1) startEvent(current + 1);
  else {
    current = events.length; // jornada concluída: progresso 5 / 5
    show('award');
    $('totalScore').textContent = score;
    $('bestLine').textContent = `Seu melhor total nesta sessão: ${best} pontos. Cada resposta histórica valeu 20 pontos.`;
    updateProgress();
  }
}

function restart() {
  motor.cancelarTudo();
  encerrarCorrida();
  active = false;
  window.onkeydown = null;
  show('home');
  current = 0;
  score = 0;
  pontosPerguntas = 0;
  scores = [];
  updateProgress();
}

Object.assign(window, { showIntro, startEvent, showQuiz, continueJourney, restart });
