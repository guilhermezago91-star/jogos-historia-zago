// Apoio das oficinas do Lote 01 a partir do curtume (D-159): posição no mundo, barreiras, câmera e gente que vai e volta numa rota.
// Medidas da oficina: x para a direita de quem olha da porta, y para o fundo, centro do lote em 0 (as mesmas do Blender).
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addOBB, addCirc, OCLUSORES } from './colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { horaDoDia } from './ceu.js';

const FASES = { '-1': 'amanhecer', 0: 'dia', 1: 'entardecer', 2: 'noite' }, PISO = .03;
export const faseDoDia = () => FASES[Math.max(-1, Math.min(2, Math.round(horaDoDia())))];
export const braco = (f, i, x) => { f.arms[i].rotation.x = x; };
export const mao = (f, i, v) => { const m = f.armBones && f.armBones[i][2]; return m ? m.getWorldPosition(v) : null; };

// giro: rotação do modelo em torno do eixo vertical; com 0, a porta olha para o sul
export function criarOficina(tag, cx, cz, giro, meiaLargura, meioFundo) {
  const c = Math.cos(giro), s = Math.sin(giro);
  const mundo = (x, y) => [cx + x * c - y * s, cz - x * s - y * c];
  const O = { cx, cz, giro, cota: 0, mundo };
  O.medirChao = () => { let m = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, Hg(...mundo(i / 2 * meiaLargura, j / 2 * meioFundo))); return O.cota = m + .01; };
  O.barrar = (caixas, circulos) => {   // caixas [x0, x1, y0, y1, altura]; círculos [x, y, raio, altura (sem ela, sem limite)]
    for (const [x0, x1, y0, y1, alto = 1.2] of caixas) addOBB(...mundo((x0 + x1) / 2, (y0 + y1) / 2), (x1 - x0) / 2, (y1 - y0) / 2, -giro, tag, [-Infinity, O.cota + alto]);
    for (const [x, y, r, alto] of circulos) addCirc(...mundo(x, y), r, tag, alto && [-Infinity, O.cota + alto]);
  };
  O.taparCamera = (caixas, grupo) => {   // volumes que não se veem e seguram a câmera; base: altura de baixo (forros e telhados)
    for (const [x0, x1, y0, y1, alto, base = 0] of caixas) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, alto - base, y1 - y0), new THREE.MeshBasicMaterial({ visible: false })), [x, z] = mundo((x0 + x1) / 2, (y0 + y1) / 2);
      m.position.set(x, O.cota + (alto + base) / 2, z); m.rotation.y = giro; grupo.add(m); m.updateMatrixWorld(true); OCLUSORES.push(m);
    }
  };
  O.pessoa = (aparencia, escala, nome) => { const f = criarFigura(aparencia); f.g.name = tag + ' · ' + nome; f.g.scale.setScalar(escala); f.g.visible = false; return f; };
  O.por = (f, x, y, olhaX, olhaY) => { [f.x, f.z] = mundo(x, y); const [ox, oz] = mundo(olhaX, olhaY); f.g.position.set(f.x, O.cota + PISO, f.z); f.g.rotation.y = Math.atan2(ox - f.x, oz - f.z); };
  O.reiniciar = f => { f.i = 0; f.ida = true; f.para = f.espera; O.por(f, ...f.rota[0], ...f.rota[1]); };
  // vai e volta pela rota, parando nas pontas; espera se Nikos estiver na frente. Devolve a velocidade.
  O.andar = (f, dt) => {
    if (f.para > 0) { f.para -= dt; return 0; }
    const k = f.ida ? f.i + 1 : f.i - 1, [tx, tz] = mundo(...f.rota[k]), dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
    if (d < .08) { f.i = k; if (k === 0 || k === f.rota.length - 1) { f.ida = k === 0; f.para = f.espera; } return 0; }
    if (Math.hypot(P.x - f.x - dx / d * .7, P.z - f.z - dz / d * .7) < .8) return 0;
    const p = Math.min(d, f.vel * dt); f.x += dx / d * p; f.z += dz / d * p;
    const alvo = Math.atan2(dx, dz), falta = Math.atan2(Math.sin(alvo - f.g.rotation.y), Math.cos(alvo - f.g.rotation.y)); f.g.rotation.y += falta * Math.min(1, dt * 7);
    const a = f.x - cx, b = f.z - cz, dentro = Math.abs(a * c - b * s) < meiaLargura && Math.abs(a * s + b * c) < meioFundo;
    f.g.position.set(f.x, dentro ? O.cota + PISO : Hg(f.x, f.z), f.z); return f.vel;
  };
  return O;
}
