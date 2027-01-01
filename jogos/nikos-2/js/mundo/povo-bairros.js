// Gente dos bairros (D-190): moradores às portas, crianças, velhos, escravizados, soldados em patrulha, gente andando pelas ruas da Planta C,
// rodas nas estoas, pintores de vasos no Cerâmico e atenienses reais de 415 a.C. que conversam (falas em missao/povo-textos.js).
// Quem anda usa agora-passantes.js; quem fica parado usa npcs.js. Longe ou fora da tela ninguém é desenhado. ?povo=nao desliga tudo.
import { D, slopeAt, riverDist } from './planta.js';
import { groundY, canStand, solidHit, addCirc, linhaLivre } from './colisao.js';
import { Batch } from './geometria.js';
import { PORTAS } from './casas-bairro.js';
import { AGORA } from './agora.js';
import { CERAMICO } from './ceramico.js';
import { caminhante, equipar, PASSANTES } from './agora-passantes.js';
import { criarConversas } from './gente-do-lugar.js';
import { VISITAS } from './casas-visita.js';
import { apontar } from '../personagens/animado.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc, permitirCorte } from '../personagens/npcs.js';
import { anfora } from '../missao/agora-conversas.js';
import { CARTOES } from '../missao/agora-lugares.js';
import { POVO_TXT } from '../missao/povo-textos.js';
import { hash2, pointInPoly } from '../util.js';

export const POVO = { ativo: new URLSearchParams(location.search).get('povo') !== 'nao', pronto: false, conversas: [], gente: {}, parados: [], andando: [], cenas: [], estoas: [], semLugar: [] };
const conversas = criarConversas(POVO, 'b_', POVO_TXT);
// lã crua, branco, ruiva-dos-tintureiros, açafrão, azul de ísatis, verde-oliva, vinho e castanhos
const TUN = [0xe4dac4, 0xcfc0a0, 0xe9e1cf, 0x985c44, 0xb0523a, 0xc9963f, 0xd8b56a, 0x58627a, 0x3f5574, 0x76764f, 0x5f6b45, 0x7a2f3a, 0x6d4a63, 0x8c6c4e, 0xb99a68],
  CABELO = [0x1f1712, 0x2e2018, 0x3a2a1c, 0x4a3424, 0x5e412a, 0x74502f, 0x8a6236], PELE = [0xd2a682, 0xc79a74, 0xbd8d66, 0xb4865f, 0xa87650, 0x9c6c4a, 0x865a3e], CRU = 0x8a7a62, GRIS = 0x9a948a, PERTO = 34;
let semente = 4151230; const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }, T = () => TUN[Math.floor(rnd() * TUN.length)];

// aparências
const um = L => L[Math.floor(rnd() * L.length)], cor = o => ({ hair: um(CABELO), skin: um(PELE), ...o });
const homem = () => cor({ tunic: T(), himation: T(), beard: true, ...(rnd() > .8 && { hair: GRIS }) }), jovem = () => cor({ tunic: T(), himation: T() }), mulher = () => cor({ dress: true, tunic: T(), veil: T() });
const velho = () => ({ tunic: 0xcfc0a0, himation: T(), beard: true, hair: GRIS }), velha = () => ({ dress: true, tunic: 0x8c6c4e, veil: 0x7c6a52, hair: GRIS });
const LA = [CRU, 0x9a8a6c, 0x7a6a52, 0x8c7f66], servo = () => cor({ tunic: um(LA), short: true, beard: rnd() > .5 }), serva = () => cor({ dress: true, tunic: um(LA) }), menino = () => cor({ tunic: T(), short: true }), menina = () => cor({ dress: true, tunic: T() });
const CRI = () => .62 + rnd() * .14;

/* ---------- lugares ---------- */
const RUAS = [];
function distRua(x, z) { let m = 1e9; for (const [ax, az, bx, bz] of RUAS) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }
const ocupados = [];
// passagens que ficam vazias (ninguém novo para ali): rua e interior da oficina, entrada da Estoa Sul e salão da Estoa de Zeus. [ax, az, bx, bz, folga]
const PASSAGENS = [[-145, -62, -145, -44, 1.4], [-145, -50, -142.5, -48, 1.4], [-139.2, -50.4, -139, -46.4, 1.3], [-140, -48, -142.2, -48.4, 1.3], [-24, 6.4, -22.9, 11.9, 2], [-65, -49, -69.2, -49, 1.6], [-66.7, -52, -66.7, -52, 1.4], [-69.2, -45, -69.2, -45, 1.4]];
const naPassagem = (x, z) => PASSAGENS.some(([ax, az, bx, bz, f]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < f; });
const cabe = (x, z, r = .42, rua = 1.5) => canStand(x, z) && !naPassagem(x, z) && !solidHit(x, z, r) && riverDist(x, z) > 3.8 && !D.urban_blocks.some(b => pointInPoly(x, z, b.polygon)) && slopeAt(x, z) < .4 && distRua(x, z) > rua && !CARTOES.some(c => Math.hypot(c.x - x, c.z - z) < 1.3 + r) && !ocupados.some(([a, b]) => Math.hypot(a - x, b - z) < .75);
function vaga(x, z, r, rua) { for (let d = 0; d < 9; d += .5) for (let k = 0, n = d ? Math.ceil(d * 5) : 1; k < n; k++) { const a = k / n * 6.283, q = [x + Math.cos(a) * d, z + Math.sin(a) * d]; if (cabe(...q, r, rua)) return q; } return null; }

function por(scene, o, x, z, olhar, { escala = 1, senta = false, ajoelha = false, unico = false, tarefa, extra, fala = 0, longe = PERTO, y = groundY(x, z) } = {}) {
  const f = criarFigura(o); f.livre = !unico; f.x = x; f.z = z; f.longe = longe; f.g.position.set(x, y + (senta ? .42 - .72 * escala : 0), z); f.g.rotation.y = Math.atan2(olhar[0] - x, olhar[1] - z); f.g.scale.setScalar(escala);
  if (senta) { f.seated = true; f.legs.forEach(l => { l.visible = false; }); } if (ajoelha) f.kneel = true;
  if (extra) extra(f); if (tarefa) f.tarefa = t => tarefa(f, t); f.gesture = fala;
  scene.add(f.g); registrarNpc(f); addCirc(x, z, .28, 'povo'); ocupados.push([x, z]); POVO.parados.push(f); return f;
}
// objeto preso à mão direita (vassoura, fuso, vara)
const naMao = (geo, cor, y = .8) => f => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor })); m.position.set(.3, y, .2); f.g.add(m); };
const VASSOURA = () => { const g = new THREE.CylinderGeometry(.018, .1, 1.35, 7); g.translate(0, -.1, 0); return g; };
const varrer = (f, t) => { const s = Math.sin(t * 2.4); f.arms[0].rotation.x = -.7 + s * .2; f.arms[1].rotation.x = -.7 - s * .2; };
const fiar = (f, t) => { f.arms[0].rotation.x = -1.7; f.arms[1].rotation.x = -.6 + Math.sin(t * 1.8) * .18; };

/* ---------- cenas às portas: cada uma cabe em 2 m, encostada na casa ---------- */
const CENAS = {
  vizinhas: (p, B, s) => [por(s, mulher(), ...p(-.5, .7), p(.6, .9), { fala: 1.4 }), por(s, mulher(), ...p(.6, .9), p(-.5, .7))],
  velho: (p, B, s) => { const q = p(-.6, .5), n = p(.5, 1.1); B.box(q[0], groundY(...q), q[1], .5, .4, .42, p.giro, 0x8a6a45); return [por(s, velho(), ...q, p(-.6, 4), { senta: true, fala: 1.2 }), por(s, menino(), ...n, q, { escala: CRI() })]; },
  varre: (p, B, s) => [por(s, serva(), ...p(0, .9), p(1, 2), { tarefa: varrer, extra: naMao(VASSOURA(), 0xb08d5b, .75) })],
  criancas: (p, B, s) => [por(s, menino(), ...p(-.5, 1), p(.5, 1.1), { escala: CRI(), ajoelha: true }), por(s, menina(), ...p(.5, 1.1), p(-.5, 1), { escala: CRI() })],
  senhor: (p, B, s) => [por(s, homem(), ...p(-.5, .8), p(.6, 1), { fala: 1.7 }), por(s, servo(), ...p(.6, 1), p(-.5, .8), { extra: anfora })],
  fia: (p, B, s) => { const q = p(.5, .5); B.box(q[0], groundY(...q), q[1], .5, .4, .42, p.giro, 0x8a6a45); return [por(s, velha(), ...q, p(.5, 4), { senta: true, tarefa: fiar }), por(s, menina(), ...p(-.5, 1), q, { escala: CRI() })]; },
  rapazes: (p, B, s) => [por(s, jovem(), ...p(-.6, .8), p(.5, 1), { fala: 1.3 }), por(s, jovem(), ...p(.5, .7), p(-.6, .8))],
  tres: (p, B, s) => [por(s, homem(), ...p(-.8, .7), p(0, 1), { fala: 1.5 }), por(s, homem(), ...p(.7, .6), p(0, 1)), por(s, servo(), ...p(0, 1.5), p(0, .4))]
};
const ORDEM = ['vizinhas', 'velho', 'varre', 'criancas', 'senhor', 'fia', 'rapazes', 'tres'];
const CAMINHO = [[-117, -76], [-95, -84], [-80, -78], [-54, -77]];   // da casa de Nikos à Ágora: mais gente
const noCaminho = (x, z) => CAMINHO.some(([a, b], i) => i && [0, .33, .66, 1].some(t => Math.hypot(CAMINHO[i - 1][0] + (a - CAMINHO[i - 1][0]) * t - x, CAMINHO[i - 1][1] + (b - CAMINHO[i - 1][1]) * t - z) < 16));
function portas(scene, B) {
  const postas = [], lista = PORTAS.filter(q => distRua(q.x, q.z) < 9).sort((a, b) => hash2(Math.round(a.x), Math.round(a.z)) - hash2(Math.round(b.x), Math.round(b.z)));
  for (const q of lista) {
    const perto = noCaminho(q.x, q.z) ? 8 : 13; if (postas.some(o => Math.hypot(o.x - q.x, o.z - q.z) < perto)) continue;
    for (const lado of [1, -1]) {
      const p = (a, d) => { const u = lado * 1.7 + a; return [q.x + q.ux * u + q.nx * d, q.z + q.uz * u + q.nz * d]; }; p.giro = Math.atan2(q.nx, q.nz);
      if (![[-.8, .7], [.7, .7], [0, 1.4], [0, .6]].every(c => cabe(...p(...c), .3, 1.2))) continue;
      const nome = ORDEM[postas.length % ORDEM.length]; CENAS[nome](p, B, scene); postas.push(q); POVO.cenas.push({ nome, x: q.x, z: q.z }); break;
    }
  }
}

/* ---------- gente andando pelas ruas ---------- */
const rua = id => D.roads.find(r => r.id === id).points;
// ida por um lado da rua e volta pelo outro, em passos de ~8 u, desviando do que estiver no lugar
function trilha(pts, d) {
  const P = [];
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 8)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let k = 0; k < n; k++) P.push([a[0] + ux * L * k / n, a[1] + uz * L * k / n, uz, -ux]); }
  const lado = (s, L) => { const r = []; for (const [x, z, nx, nz] of L) for (const e of [d, d * .5, 0, -d * .5]) { const q = [x + nx * e * s, z + nz * e * s], u = r[r.length - 1]; if (canStand(...q) && !solidHit(...q, .3) && (!u || linhaLivre(...u, ...q))) { r.push(q); break; } } return r; };
  const R = [...lado(1, P), ...lado(-1, [...P].reverse())]; R.corrida = true; return R;
}
function ruas(scene) {
  const anda = (R, o, onde, sp, extra, escala = 1) => { const w = caminhante(scene, o, R, Math.floor(onde * R.length) % R.length, sp, extra); w.f.g.scale.setScalar(escala); w.perto = PERTO; POVO.andando.push(w); return w; };
  const segue = (w, o, extra, escala = 1) => { const s = anda(w.rota, o, 0, w.sp, extra, escala); s.rota = null; s.seguir = w; s.x = w.x + 1; s.z = w.z + 1; return s; };
  const TIPOS = [
    (R, k) => segue(anda(R, homem(), k, 1.1), servo(), anfora),                                   // cidadão e o escravizado que carrega
    (R, k) => segue(anda(R, mulher(), k, .95), rnd() > .5 ? menino() : menina(), null, CRI()),     // mãe e criança
    (R, k) => anda(R, servo(), k, 1.15, anfora),
    (R, k) => anda(R, velho(), k, .62),
    (R, k) => segue(anda(R, jovem(), k, 1.3), jovem()),
    (R, k) => anda(R, serva(), k, 1, f => anfora(f, true)),
    (R, k) => anda(R, homem(), k, 1.05)
  ];
  const pan = rua('panatenaica').slice(1, 7), of = rua('oficinas');
  let n = 0;
  for (const [pts, quantos] of [[[...rua('casa').slice(1), ...pan.slice(3)], 9], [pan, 6], [of, 7], [rua('pnyx'), 4], [rua('teatro'), 6], [rua('leste'), 7], [rua('norte').slice(0, 3), 5], [rua('rua_nordeste'), 5], [rua('bairros_oeste'), 4], [rua('necropole'), 4]]) {
    const R = trilha(pts, .95); if (R.length < 4) { POVO.semLugar.push('rua ' + pts[0]); continue; } for (let k = 0; k < quantos; k++) TIPOS[n++ % TIPOS.length](R, (k + rnd() * .6) / quantos);
  }
  // D-205: dez pessoas da praça (nenhuma nova) passeiam pelas ruas vizinhas mais vazias; o mercado e o centro continuam cheios
  const vizinhas = [[rua('leste')[1], [30, -1], [12, -4]], rua('ligacao_pnyx'), rua('oficinas').slice(4), rua('pnyx').slice(1, 3), pan.slice(0, 3)].map(p => trilha(p, .95)).filter(R => R.length > 3);
  PASSANTES.lista.filter(w => w.espalha).forEach((w, k) => {
    const R = vizinhas[k % vizinhas.length], i = Math.floor((k < vizinhas.length ? .15 : .65) * R.length), b = (i + 1) % R.length;
    Object.assign(w, { rota: R, i: b, x: R[i][0], z: R[i][1], tx: R[b][0], tz: R[b][1], espera: 0, perto: PERTO }); w.f.g.position.set(w.x, groundY(w.x, w.z), w.z);
  });
  // soldados em patrulha, aos pares: da casa à Ágora, pelos bairros do oeste, e a leste até o teatro
  for (const [pts, k] of [[[...pan, ...rua('ligacao_norte').slice(1)], .2], [[...of.slice(1, 4), ...rua('bairros_oeste').slice(1)], .3], [[...rua('leste')], .1], [rua('teatro'), .6]]) { const R = trilha(pts, .5), o = () => ({ tunic: 0xb9a186, short: true, beard: true, skin: 0xb4865f }); segue(anda(R, o(), k, 1.4, equipar), o(), equipar); }
}

/* ---------- rodas à sombra das estoas ---------- */
function estoas(scene) {
  const LUG = {};
  for (const id in AGORA.predios) {
    if (!/sto?a/i.test(id)) continue; const E = AGORA.predios[id], bons = [], fora = groundY(E.x + E.w / 2 + 4, E.z + E.d / 2 + 4);
    for (let x = E.x - E.w / 2; x <= E.x + E.w / 2; x += .5) for (let z = E.z - E.d / 2; z <= E.z + E.d / 2; z += .5) if (groundY(x, z) > fora + .12 && canStand(x, z)) { const roda = raso => [0, 1, 2, 3, 4, 5].every(k => cabe(x + Math.cos(k * 1.047) * .85, z + Math.sin(k * 1.047) * (raso ? .42 : .85), .28, 0)); if (roda(false)) bons.push([x, z]); else if (roda(true)) bons.push([x, z, true]); }
    if (id === 'painted_stoa') for (const k of [-.36, .3]) { const q = vaga(E.x + E.w * k, E.z + E.d / 2 + 2.4, 1.2, 0); if (q) bons.push(q); }   // o interior é fechado: rodas nos degraus da frente
    LUG[id] = []; while (bons.length && LUG[id].length < 3) {   // espalhados: cada roda o mais longe possível das outras
      bons.sort((a, b) => Math.min(...LUG[id].map(q => Math.hypot(q[0] - b[0], q[1] - b[1])), 99) - Math.min(...LUG[id].map(q => Math.hypot(q[0] - a[0], q[1] - a[1])), 99));
      const q = bons[0]; if (LUG[id].some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 4)) break; LUG[id].push(q);
    }
  }
  return LUG;
}
const emRoda = (scene, [cx, cz, raso], quem, r = .85, g0 = .6) => quem.map((o, k) => { const a = (raso ? .3 : g0) + k / quem.length * 6.283; return por(scene, o, cx + Math.cos(a) * r, cz + Math.sin(a) * (raso ? .42 : r), [cx, cz], { fala: k ? 0 : 1.4 }); });   // raso: pórtico estreito, roda achatada

// braços numa pose fixa (medidas da pessoa: x para a esquerda dela, y para cima, z para a frente); mexe: balanço leve do antebraço direito
function pose(l, r, mexe = 0, vel = 1.7, depois) {
  let guardada = null; const V = d => new THREE.Vector3(...d).normalize();
  return (f, t) => {
    if (!f.animado) return; const B = f.ossos;
    if (!guardada) {
      // quem senta: medir a mão só depois que o corpo assentou; antes disso ele ainda está em pé e o vaso ficava no ar
      if (f.seated && !(f.cur?.startsWith('Sitting') && f.curA.getEffectiveWeight() > .99)) return;
      f.g.updateMatrixWorld(true); const q = f.g.getWorldQuaternion(new THREE.Quaternion()), W = d => V(d).applyQuaternion(q);
      for (const [lado, d] of [['l', l], ['r', r]]) { apontar(B['upperarm_' + lado], B['lowerarm_' + lado], W(d[0])); apontar(B['lowerarm_' + lado], B['hand_' + lado], W(d[1])); }
      guardada = ['upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r'].map(n => [B[n], B[n].quaternion.clone()]); f.g.updateMatrixWorld(true); if (depois) depois(f, n => f.g.worldToLocal(B[n].getWorldPosition(new THREE.Vector3())));
    }
    for (const [b, q] of guardada) b.quaternion.copy(q); if (mexe) B.lowerarm_r.rotateX(Math.sin(t * vel) * mexe);
  };
}
/* ---------- pintores de vasos ---------- */
let vasoGeo = null;
function pintarVaso(f, pos) {   // vaso de figuras vermelhas no colo e pincel na mão direita
  if (!vasoGeo) { vasoGeo = new THREE.LatheGeometry([[0, 0], [.07, 0], [.05, .04], [.13, .14], [.15, .22], [.11, .31], [.06, .36], [.09, .42], [.08, .42]].map(([r, y]) => new THREE.Vector2(r, y)), 16); const c = [], p = vasoGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), figura = y > .12 && y < .33 && Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 4) > -.2; c.push(...(figura ? [.72, .33, .16] : [.09, .07, .06])); } vasoGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const v = new THREE.Mesh(vasoGeo, new THREE.MeshLambertMaterial({ vertexColors: true })), e = pos('hand_l'), d = pos('hand_r'); v.scale.setScalar(.72); v.position.set(e.x - .1, pos('calf_l').y + .05, e.z - .04); f.g.add(v);   // base apoiada na coxa
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.007, .004, .2, 5), new THREE.MeshLambertMaterial({ color: 0x5c4630 })); m.position.set(d.x + .03, d.y, d.z + .1); m.rotation.set(1.2, 0, -.5); f.g.add(m); f.g.updateMatrixWorld(true); f.ossos.hand_r.attach(m);
}
const pincelar = () => pose([[.3, -.8, .5], [-.3, .0, .95]], [[-.35, -.85, .35], [.55, .12, .8]], .06, 1.7, pintarVaso);
function pintores(scene, B) {
  const G = CERAMICO.g; if (!G) return;
  const c = Math.cos(G.rotation.y), s = Math.sin(G.rotation.y), M = (a, b) => [CERAMICO.x + a * c + b * s, CERAMICO.z - a * s + b * c];
  const QUEM = [['pintora', [-4.1, -.6], { dress: true, tunic: 0xcfc0a0, hair: 0x3a2a1c }], [null, [-4.1, 2.2], { tunic: 0x985c44, short: true, beard: true }], [null, [-4.1, .9], { tunic: 0x76764f, short: true }]];
  for (const [nome, [a, b], o] of QUEM) {
    const [x, z] = M(a, b), y = G.position.y, frente = M(a, b + 3); if (solidHit(x, z, .3)) { POVO.semLugar.push('pintor ' + a); continue; }
    B.box(x, y, z, .46, .42, .4, G.rotation.y, 0x8a6a45); const f = por(scene, o, x, z, frente, { senta: true, tarefa: pincelar(), y }); if (nome) POVO.gente[nome] = f;
  }
}

/* ---------- o banquete na casa rica: convidados deitados, copeiro, tocadora de aulos ---------- */
let tacaGeo = null;
const taca = () => new THREE.Mesh(tacaGeo = tacaGeo || new THREE.LatheGeometry([[0, 0], [.05, 0], [.015, .02], [.015, .05], [.1, .08], [.12, .12], [.11, .12], [0, .085]].map(([r, y]) => new THREE.Vector2(r, y)), 14), new THREE.MeshLambertMaterial({ color: 0x1e1713, side: THREE.DoubleSide }));
function banquete(scene) {
  const v = VISITAS.find(q => q.id === 'v_rica'); if (!v || !v.e) return POVO.semLugar.push('banquete');
  const c = Math.cos(v.rot), s = Math.sin(v.rot), M = (a, b) => [v.x + a * c + b * s, v.z - a * s + b * c], D3 = (a, b) => new THREE.Vector3(a * c + b * s, 0, -a * s + b * c), chao = v.cota + .255, Y = new THREE.Vector3(0, 1, 0), J = (...l) => { const r = new THREE.Vector3(); for (let i = 0; i < l.length; i += 2) r.addScaledVector(l[i], l[i + 1]); return r.normalize(); };
  // leito: centro, lado dos pés e lado da mesa (medidas do lote); apoiado no cotovelo esquerdo, como nos vasos
  const deitar = (o, x, z, pes, mesa) => {
    const p = D3(...pes), m = D3(...mesa), U = J(p, -.8, Y, .62), X = new THREE.Vector3().crossVectors(U, J(m, .6, Y, .6, p, .4)).normalize(), F = new THREE.Vector3().crossVectors(X, U), [hx, hz] = M(x, z), f = criarFigura(o); f.fixo = true;
    f.x = hx; f.z = hz; f.longe = 26; f.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U, F)); f.g.position.set(hx, chao + .68, hz).addScaledVector(U, -.92);
    const fase = rnd() * 6; let pose = null;
    f.tarefa = t => {
      if (!f.animado) return; const B = f.ossos;
      if (!pose) {
        f.g.updateMatrixWorld(true); const osso = n => B[n];
        for (const l of ['l', 'r']) { const e = l === 'l' ? -.05 : .1; apontar(osso('thigh_' + l), osso('calf_' + l), J(p, 1, Y, .1 + e, m, e)); apontar(osso('calf_' + l), osso('foot_' + l), J(p, 1, Y, -.14)); }
        apontar(B.upperarm_l, B.lowerarm_l, J(Y, -.9, m, .35, p, -.2)); apontar(B.lowerarm_l, B.hand_l, J(m, .8, p, .5, Y, .05)); apontar(B.upperarm_r, B.lowerarm_r, J(p, .55, Y, -.45, m, .45)); apontar(B.lowerarm_r, B.hand_r, J(m, .85, Y, .4, p, .1));
        const h = B.Head, q = h.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromUnitVectors(U, J(U, .3, Y, .7))); h.quaternion.copy(h.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); f.g.updateMatrixWorld(true);
        const k = taca(), a = B.hand_r.getWorldPosition(new THREE.Vector3()); scene.add(k); k.position.copy(a).addScaledVector(m, .09); k.position.y -= .03; B.hand_r.attach(k);
        pose = ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'Head'].map(n => [B[n], B[n].quaternion.clone()]);
      }
      for (const [b, q] of pose) b.quaternion.copy(q); B.Head.rotateY(Math.sin(t * .5 + fase) * .16); B.lowerarm_r.rotateX(Math.sin(t * .8 + fase) * .05);
    };
    scene.add(f.g); registrarNpc(f); POVO.parados.push(f); return f;
  };
  const de = (o, x, z, ox, oz, op = {}) => { const f = por(scene, o, ...M(x, z), M(ox, oz), { unico: true, longe: 26, y: chao, ...op }); f.fixo = true; return f; };
  POVO.gente.banquete = deitar({ tunic: 0xe9e1cf, himation: 0x7a2f3a, beard: true, hair: 0x3a2a1c, skin: 0xc79a74 }, -2.15, -5.2, [-1, 0], [0, 1]);   // Cálias
  deitar({ tunic: 0xd8b56a, himation: 0x3f5574, hair: 0x74502f, skin: 0xd2a682 }, -4.5, -3.3, [0, 1], [1, 0]);   // Agatão
  deitar({ tunic: 0xe4dac4, himation: 0x5f6b45, hair: 0x2e2018, skin: 0xbd8d66 }, -.1, -5.2, [-1, 0], [0, 1]);   // Nicerato
  de({ tunic: 0x9a8a6c, short: true, hair: 0x2e2018, skin: 0x9c6c4a }, -2.0, -2.9, -2.6, -3.3, { escala: .9, tarefa: pose([[.2, -1, .2], [-.3, -.1, .9]], [[-.2, -.95, .3], [.15, -.05, 1]], .1, 1.3) });   // copeiro
  const aulos = (f, pos) => {   // flauta dupla: da boca até as mãos
    const mat = new THREE.MeshLambertMaterial({ color: 0xc9a86a }), b = pos('Head'); for (const l of ['l', 'r']) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.009, .013, .5, 6), mat), a = new THREE.Vector3(0, b.y + .05, b.z + .11), d = pos('hand_' + l); d.y += .03; d.z += .05; d.sub(a).normalize(); m.position.copy(a).addScaledVector(d, .25); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); f.g.add(m); }
  };
  de({ dress: true, tunic: 0xc9963f, hair: 0x3a2a1c, skin: 0xb4865f }, -3.0, -2.2, -2.2, -4.4, { tarefa: pose([[.35, -.8, .5], [-.42, .62, .6]], [[-.35, -.8, .5], [.42, .62, .6]], .02, 2, aulos) });   // tocadora
}

/* ---------- quem conversa ---------- */
function conhecidos(scene, B, LUG) {
  const g = POVO.gente, estoa = (re, k) => { const id = Object.keys(LUG).find(i => re.test(i) && LUG[i].length > k); return id && LUG[id].splice(k, 1)[0]; };
  const grupo = (nome, x, z, quem, r = .8) => { const q = vaga(x, z, r + .35, 2.4); if (!q) return POVO.semLugar.push(nome); const L = emRoda(scene, q, quem, r); L.forEach((f, i) => { f.livre = false; f.semente = nome.length + i * 3; }); g[nome] = L[0]; };
  const so = (nome, x, z, o, op) => { const q = vaga(x, z, .45, 1.7); if (!q) return POVO.semLugar.push(nome); g[nome] = por(scene, o, ...q, [q[0] + 1, q[1] + 1], { unico: true, ...op }); g[nome].semente = nome.length; return q; };
  const menor = (nome, e) => { const f = g[nome]; if (f) f.g.scale.setScalar(e); };
  // Platão menino, com os dois irmãos mais velhos e o pedagogo (escravizado que leva à escola)
  grupo('platao', -72, -80, [{ tunic: 0xe9e1cf, short: true, hair: 0x3a2a1c }, { tunic: 0xcfc0a0, himation: 0x58627a, hair: 0x2e2018 }, { tunic: 0xe4dac4, himation: 0x985c44, hair: 0x3a2a1c }, { tunic: CRU, short: true, beard: true, hair: GRIS }], .95); menor('platao', .78);
  so('xenofonte', -86, -83, { tunic: 0x985c44, himation: 0xe4dac4, hair: 0x4a3424 }); menor('xenofonte', .9);
  so('ciro', -112, -75, { tunic: 0xb99a68, short: true }, { escala: .68, ajoelha: true });
  if (g.ciro) { const q = vaga(g.ciro.x + .9, g.ciro.z, .3, 1.4); if (q) { const m = por(scene, { dress: true, tunic: 0x985c44 }, ...q, [g.ciro.x, g.ciro.z], { escala: .64, ajoelha: true }); g.ciro.g.rotation.y = Math.atan2(m.x - g.ciro.x, m.z - g.ciro.z); } }
  const naEstoa = (nome, re, quem, x, z) => { const q = estoa(re, 0); if (q) { const L = emRoda(scene, q, quem); L.forEach((f, i) => { f.livre = false; f.semente = nome.length + i * 3; }); g[nome] = L[0]; } else grupo(nome, x, z, quem); };
  naEstoa('querefonte', /zeus/i, [{ tunic: 0xcfc0a0, himation: 0x76764f, beard: true, hair: 0x4a3424 }, { tunic: 0xe9e1cf, himation: 0x58627a, beard: true, hair: GRIS }, { tunic: 0x8c6c4e, himation: 0xb99a68, beard: true }, { tunic: 0x76764f, himation: 0x8c6c4e, beard: true, hair: 0x241a12 }], -56, -44);
  naEstoa('critias', /real|royal|basil/i, [{ tunic: 0xe9e1cf, himation: 0x7a2f3a, beard: true, hair: 0x3a2a1c }, { tunic: 0xe4dac4, himation: 0x58627a, hair: 0x4a3424 }], -52, -52);
  naEstoa('isocrates', /sul|south/i, [{ tunic: 0xe4dac4, himation: 0x76764f, hair: 0x2e2018 }, jovem()], -24, 6);
  const H = D.locations.find(l => l.id === 'herms'); so('andocides', H.x + 6, H.z - 2, { tunic: 0xe9e1cf, himation: 0x9a4f36, hair: 0x4a3424 });
  grupo('fedro', 42, -3.4, [{ tunic: 0xe4dac4, himation: 0xb99a68, hair: 0x4a3424 }, { tunic: 0xe9e1cf, himation: 0x58627a, beard: true, hair: GRIS }, { tunic: 0xcfc0a0, himation: 0x76764f, beard: true, hair: 0x2e2018 }]);
  so('trata', 8, -68, { dress: true, tunic: CRU, hair: 0x9c5a2c, skin: 0xd2a682 }, { extra: f => anfora(f, true) });
  { const q = so('velho', -100, 10, { tunic: 0xcfc0a0, himation: 0x8c6c4e, beard: true, hair: GRIS }, { senta: true }); if (q) B.box(q[0], groundY(...q), q[1], .5, .42, .42, 0, 0x8a6a45); }
  so('soldado', -150, -34, { tunic: 0xb9a186, short: true, beard: true, skin: 0xb4865f }, { extra: equipar });
  so('lamaco', -64, 32, { tunic: 0x7a2f3a, short: true, beard: true, hair: GRIS, skin: 0xa87650 }, { extra: equipar });
  so('euctemon', -84, 42, { tunic: 0xcfc0a0, himation: 0x3f5574, beard: true, hair: 0x5e412a });
  so('hipocrates', 54, 146, { tunic: 0xe9e1cf, himation: 0x76764f, beard: true, hair: 0x5e412a });
  grupo('aspasia', -72, 24, [{ dress: true, tunic: 0x6d4a63, veil: 0xe4dac4, hair: GRIS }, serva()], .6);
  so('agarista', 112, 128, { dress: true, tunic: 0xb0523a, veil: 0xe4dac4, hair: 0x3a2a1c });
  so('aristofanes', -8, 64, { tunic: 0xe4dac4, himation: 0x76764f, beard: true, hair: 0x3a2a1c });
  so('euripides', 4, 101, { tunic: 0xcfc0a0, himation: 0x58627a, beard: true, hair: GRIS });
  { const q = so('sofocles', 38, 136, { tunic: 0xe9e1cf, himation: 0xb99a68, beard: true, hair: 0xb8b2a6 }, { senta: true }); if (q) B.box(q[0], groundY(...q), q[1], .5, .42, .42, 0, 0x8a6a45); }
}

export function construirPovo(scene) {
  if (!POVO.ativo) return;
  const pnyx = rua('pnyx'); for (let i = 1; i < pnyx.length; i++) PASSAGENS.push([...pnyx[i - 1], ...pnyx[i], 3.5]);   // o caminho da Pnyx fica largo e livre
  for (const r of D.roads) if (r.type !== 'pedestrian') for (let i = 1; i < r.points.length; i++) RUAS.push([...r.points[i - 1], ...r.points[i]]);
  const B = new Batch(), LUG = estoas(scene);
  pintores(scene, B); banquete(scene); conhecidos(scene, B, LUG);
  for (const id in LUG) LUG[id].forEach((q, k) => { emRoda(scene, q, [[homem(), velho(), homem()], [homem(), jovem(), jovem(), homem()], [velho(), homem()]][k % 3]); POVO.estoas.push([id, ...q]); });
  portas(scene, B); ruas(scene);
  const m = B.mesh(); m.name = 'bancos do povo'; m.castShadow = m.receiveShadow = true; scene.add(m);
  const falam = {}; for (const id in POVO_TXT) if (POVO.gente[id]) falam[id] = POVO.gente[id]; for (const id in POVO_TXT) if (!falam[id]) delete POVO_TXT[id];   // sem lugar, sem conversa
  conversas.ligar(scene, falam); POVO.pronto = true;
}
let falta = true;
export function atualizarPovo() {
  if (!POVO.pronto) return;
  if (falta) falta = POVO.parados.some(f => !permitirCorte(f) && !f.cortavel);
  conversas.acompanhar();
}
