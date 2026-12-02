// Cerâmico, o bairro dos oleiros (D-051, Fase 8.1): três oficinas do 0 A.D. fora do Dípilo, às margens das estradas da Academia e do cemitério,
// com gente trabalhando, e gente passando pelas ruas do bairro. Do Nikos 1.0: pickSpots(SPOTS.workshop) "oleiros e ferreiros perto do Cerâmico",
// o modelo `workshop` de bairros.glb e os "walkers" de rua. As posições do original eram sorteadas; aqui são escolhidas na Planta C v1.5, em terreno
// livre fora da muralha, depois do fosso (as estradas cruzam o fosso pela passagem de terra), voltadas para a estrada mais próxima.
import { CERAMICO } from './ceramico.js';
import { CASA } from './casa-nikos.js';
import { colocarPeca } from '../motor/assets.js';
import { P } from '../estado.js';
import { D } from './planta.js';
import { groundY, addOBB, canStand, OCLUSORES } from './colisao.js';
import { Batch } from './geometria.js';
import { carregarGLB, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { anfora, cortar } from '../missao/agora-conversas.js';
import { segNearest } from '../util.js';

const TAM = 9, PORTA = [0, 1], PERTO_OF = 110;                  // maior lado da oficina (u); lado da porta no eixo do modelo (conferido numa prancha); distância em que some
const LOCAIS = [[-167, -158], [-181, -158], [-207, -178]];       // centros das três oficinas (Planta C v1.5, fora do fosso)
export const OFICINAS = { lista: [], kit: null, ims: [], g: null };
export const GENTE = { passantes: [], trabalhadores: [] };
const animais = [];
const angDe = f => Math.atan2(f[0], f[1]);
const lam = c => new THREE.MeshLambertMaterial({ color: c });

// ponto de estrada mais próximo (para virar a frente da oficina para a estrada)
function estradaPerto(x, z) {
  let m = null;
  for (const r of D.roads) for (let i = 0; i < r.points.length - 1; i++) { const s = segNearest(x, z, r.points[i][0], r.points[i][1], r.points[i + 1][0], r.points[i + 1][1]); if (!m || s.d < m.d) m = { d: s.d, x: r.points[i][0] + (r.points[i + 1][0] - r.points[i][0]) * s.t, z: r.points[i][1] + (r.points[i + 1][1] - r.points[i][1]) * s.t }; }
  return m;
}

export function construirCeramicoGente(scene) {
  const g = new THREE.Group(); scene.add(g); OFICINAS.g = g;
  for (const [x, z] of LOCAIS) { const e = estradaPerto(x, z), f = [(e.x - x) / e.d, (e.z - z) / e.d]; OFICINAS.lista.push({ x, z, f, ry: angDe(f) - angDe(PORTA), perto: null }); }
  carregarGLB('0ad/bairros.glb').then(gl => {
    const kit = criarKit(gl, 'workshop', true), sc = TAM / Math.max(kit.size.x, kit.size.z); OFICINAS.kit = kit;
    const occ = new Batch(), mats = [];
    for (const o of OFICINAS.lista) {
      const y = groundY(o.x, o.z), hx = kit.size.x * sc * .45, hz = kit.size.z * sc * .45;
      o.M = matriz(o.x, y, o.z, o.ry, sc, sc, sc); o.hx = hx; o.hz = hz; mats.push(o.M);
      addOBB(o.x, o.z, hx, hz, -o.ry, 'oficina-0ad');
      occ.box(o.x, y, o.z, kit.size.x * sc * .6, kit.size.y * sc * .8, kit.size.z * sc * .6, o.ry, 0);   // menor que a colisão: a câmera não dá salto quando Nikos contorna a oficina
    }
    OFICINAS.ims = instanciarKit(kit, mats, g);
    const m = occ.mesh(); m.material = new THREE.MeshBasicMaterial({ visible: false }); scene.add(m); OCLUSORES.push(m);
  }).catch(e => console.warn('Oficinas do Cerâmico não carregadas:', e && e.message));
  trabalhadores(scene); passantes(scene);
  for (const [tipo, cx, cz, n, escala] of [
    ['chicken', CASA.x + 10, CASA.z + 8, 3, .2],
    ['chicken', CERAMICO.x - 5, CERAMICO.z + 3, 6, .2],
    ['pig', CERAMICO.x - 7, CERAMICO.z + 2, 1, .38],
    ['dog', CERAMICO.x - 5, CERAMICO.z + 5, 1, .4]
  ]) {
    for (let i = 0; i < n; i++) {
      const x = cx + Math.cos(i * 2.4) * 2, z = cz + Math.sin(i * 2.4) * 2;
      if (!canStand(x, z)) continue;
      colocarPeca('0ad/' + tipo + '.glb', null, scene, { x, y: groundY(x, z), z, s: escala, rot: i * 2.4 }).then(g => {
        if (g) animais.push({ g, tipo, x, z, origemX: x, origemZ: z, alvoX: x, alvoZ: z, espera: i * .42, fase: i * 2.4 });
      });
    }
  }
}

// duas pessoas por oficina: o ferreiro bate no ferro (martelo) e o oleiro leva um vaso; ficam na frente, perto da porta
function trabalhadores(scene) {
  OFICINAS.lista.forEach((o, i) => {
    const lado = [-1, 1].map(s => { const px = o.x + o.f[0] * (TAM / 2 + 1.6) - o.f[1] * s * 1.6, pz = o.z + o.f[1] * (TAM / 2 + 1.6) + o.f[0] * s * 1.6; return [px, pz]; });
    lado.forEach(([px, pz], k) => {
      const f = criarFigura({ tunic: [0x8a7a62, 0x76764f, 0x985c44, 0x8c6c4e][(i + k) % 4], short: true, beard: k === 0 });
      f.g.position.set(px, groundY(px, pz), pz); f.g.rotation.y = Math.atan2(o.x - px, o.z - pz) + (k ? .6 : -.6); scene.add(f.g); f.x = px; f.z = pz;
      registrarNpc(f); cortar(f);
      if (k === 0) {
        const martelo = new THREE.Group();
        const madeira = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .36, 8), lam(0x78553b));
        madeira.position.y = -.16;
        const ferro = new THREE.Mesh(new THREE.BoxGeometry(.26, .115, .11), lam(0x4a4643));
        ferro.position.y = -.34;
        martelo.add(madeira, ferro);
        martelo.position.set(0, -.62, .1);
        f.arms[1].add(martelo);
      } else {
        anfora(f);
      }
      f.tarefa = t => { if (k === 0) { f.arms[1].rotation.x = -1.3 + Math.abs(Math.sin(t * 3.1 + i)) * 1.1; f.arms[0].rotation.x = -.5; } else { f.arms[0].rotation.x = -.9; f.arms[1].rotation.x = -2.6 + Math.sin(t * 1.2 + i) * .15; } };
      GENTE.trabalhadores.push(f);
    });
  });
}

// gente passando pelas ruas do bairro: cada pessoa vai e volta por um trecho de estrada (o mesmo caminho em que Nikos anda)
const TRECHOS = [
  ['oficinas', [[-117, -65], [-145, -57], [-145, -44]]],
  ['oficinas', [[-145, -44], [-120, -14], [-100, 5]]],
  ['casa', [[-110, -93], [-117, -76]]],
  ['necropole', [[-155, -130], [-175, -151], [-222, -133]]],
  ['academia', [[-155, -130], [-205, -165], [-245, -195]]]
];
function passantes(scene) {
  const TUN = [0xe4dac4, 0xcfc0a0, 0x985c44, 0x76764f, 0x58627a, 0xb99a68, 0x8c6c4e];
  TRECHOS.forEach(([, pts], i) => {
    for (let k = 0; k < 2; k++) {
      const mulher = (i + k) % 3 === 0, f = criarFigura(mulher ? { dress: true, tunic: TUN[(i * 2 + k) % 7], veil: TUN[(i + k + 3) % 7] } : { tunic: TUN[(i * 2 + k) % 7], himation: k ? TUN[(i + 2) % 7] : null, beard: k === 0, short: k === 1 });
      scene.add(f.g); cortar(f);
      const w = { f, pts, i: 1, dir: 1, x: pts[0][0], z: pts[0][1], sp: .9 + ((i * 3 + k) % 5) * .1, espera: k * 7 + i * 2 };
      // começa em pontos diferentes do trecho (o segundo parte do fim)
      if (k) { w.x = pts[pts.length - 1][0]; w.z = pts[pts.length - 1][1]; w.i = pts.length - 2; w.dir = -1; }
      f.g.position.set(w.x, groundY(w.x, w.z), w.z); GENTE.passantes.push(w);
    }
  });
}

export function atualizarCeramicoGente(dt) {
  for (const a of animais) {
    a.g.visible = Math.hypot(P.x - a.x, P.z - a.z) < 60;
    if (!a.g.visible) continue;
    const vx = a.alvoX - a.x, vz = a.alvoZ - a.z, d = Math.hypot(vx, vz);
    if (a.espera > 0) a.espera -= dt;
    else if (d < .18) {
      const ang = Math.random() * Math.PI * 2;
      const raio = Math.random() * (a.tipo === 'chicken' ? 2.5 : 4);
      a.alvoX = a.origemX + Math.cos(ang) * raio;
      a.alvoZ = a.origemZ + Math.sin(ang) * raio;
      a.espera = 1 + Math.random() * 4;
    } else {
      const passo = Math.min(d, dt * (a.tipo === 'dog' ? 2.2 : a.tipo === 'pig' ? .6 : .7));
      const x = a.x + vx / d * passo, z = a.z + vz / d * passo;
      if (canStand(x, z)) {
        a.x = x; a.z = z;
        const giro = Math.atan2(vx, vz) - a.g.rotation.y;
        a.g.rotation.y += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 4);
      } else { a.alvoX = a.x; a.alvoZ = a.z; }
    }
    const anda = a.espera <= 0 && d > .18;
    a.fase += dt * (anda ? 6 : 2);
    const oscilacao = Math.sin(a.fase);
    a.g.position.set(a.x, groundY(a.x, a.z) + (anda ? Math.abs(oscilacao) * .035 : 0), a.z);
    a.g.rotation.x = anda || a.tipo === 'dog' ? 0 : Math.max(0, oscilacao) * (a.tipo === 'chicken' ? .5 : .12);
    a.g.rotation.z = anda ? oscilacao * .04 : 0;
  }
  // as oficinas somem a mais de 110 u (de lá, poucos pixels)
  const lista = OFICINAS.lista;
  if (lista.length && OFICINAS.ims.length) { const perto = lista.some(o => Math.hypot(P.x - o.x, P.z - o.z) < PERTO_OF); for (const im of OFICINAS.ims) if (im.visible !== perto) im.visible = perto; }
  for (const w of GENTE.passantes) {
    let sp = 0;
    if (w.espera > 0) w.espera -= dt;
    else {
      const [tx, tz] = w.pts[w.i], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
      if (d < .3) {
        const prox = w.i + w.dir; if (prox < 0 || prox >= w.pts.length) { w.dir = -w.dir; w.espera = 2 + (w.sp * 7) % 5; w.i += w.dir; } else w.i = prox;
      } else if (Math.hypot(P.x - w.x, P.z - w.z) > 1.2) {   // não atropela Nikos
        sp = w.sp; const nx = w.x + dx / d * sp * dt, nz = w.z + dz / d * sp * dt;
        if (canStand(nx, nz)) { w.x = nx; w.z = nz; } else sp = 0;
        let da = Math.atan2(dx, dz) - w.f.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); w.f.g.rotation.y += da * Math.min(1, dt * 5);
      }
    }
    const perto = Math.hypot(P.x - w.x, P.z - w.z) < 60; if (w.f.g.visible !== perto) w.f.g.visible = perto;
    if (!perto) continue;
    w.f.g.position.set(w.x, groundY(w.x, w.z), w.z); w.f.anim(dt, sp);
  }
}
