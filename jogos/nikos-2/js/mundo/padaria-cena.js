// Padaria em funcionamento (D-206, etapa C): o padeiro amassa, tira o pão do forno, leva ao balcão e entrega ao freguês,
// que vai embora com ele. Um pão de cada vez, sempre num só lugar. O prédio é o que já existia (ceramico-edificios.js).
import { variar } from '../personagens/variantes.js';
import { ATIVIDADES_AV } from '../config.js';
import { P } from '../estado.js';
import { addCirc, removerColisores, groundY } from './colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { permitirCorte } from '../personagens/npcs.js';
import { EDIFICIOS_CERAMICO } from './ceramico-edificios.js';
import { faseDoDia, braco } from './oficina.js';
import * as A from '../personagens/atividades.js';

const M06 = 'AV_M06_Amassar_Loop', M07 = 'AV_M07_EntregarPao', M07B = 'AV_M07B_ReceberPao';
const PISO = .2, AMASSA = 9;   // piso do modelo acima da base; segundos amassando
// medidas do lote da padaria no Three (x, z; frente em +z), as do modelo
const MESA = [1.55, .52], FORNO = [3.45, -.2], BALCAO = [.77, 2.76], FRENTE = [.77, 3.74];   // no vão entre os cestos, para o pão ficar à vista
const IR_FORNO = [[2.9, .8], FORNO], IR_BALCAO = [[3, 1.3], BALCAO], IR_MESA = [[1.2, 1.4], MESA];
const CHEGA = [[-1.6, 6.6], [.3, 4.9], FRENTE], SAI = [[.3, 4.9], [-2, 7], [-7, 8.6], [-15, 9]];
export const PADARIA = { padeiro: null, fregues: null, estado: 'amassar', t: 0, ciclos: 0, pao: null, massa: null, grupo: null, casa: null };
const Q = PADARIA, _v = new THREE.Vector3();

export function construirPadariaCena(scene) {
  if (!ATIVIDADES_AV) return;
  Q.padeiro = variar(criarFigura({ dress: true, tunic: 0xd7c49f, skin: 0xd2a682, hair: 0x26211c }), 'pao'); Q.padeiro.g.name = 'padaria · padeira';
  Q.fregues = criarFigura({ tunic: 0x985c44, himation: 0xcfc0a0, beard: true, skin: 0xc09068, hair: 0x2e2018 }); Q.fregues.g.name = 'padaria · freguês';
  Q.padeiro.g.visible = Q.fregues.g.visible = false;
  Q.grupo = new THREE.Group(); Q.grupo.name = 'padaria · pão e massa';
  const barro = (cor) => new THREE.MeshLambertMaterial({ color: cor });
  Q.pao = new THREE.Mesh(new THREE.SphereGeometry(.5, 14, 10).scale(1, .5, 1), barro(0xb9793a));   // escala dos contatos: .28
  Q.massa = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10).scale(1.2, .45, 1), barro(0xe6d3a8));
  Q.grupo.add(Q.pao, Q.massa); Q.pao.visible = Q.massa.visible = false; scene.add(Q.padeiro.g, Q.fregues.g, Q.grupo);
}

// coloca as medidas do lote no mundo
function preparar() {
  const c = EDIFICIOS_CERAMICO.get('padaria'); if (!c) return false;
  const co = Math.cos(c.rot), si = Math.sin(c.rot), M = ([x, z]) => [c.x + x * co + z * si, c.z - x * si + z * co];
  Q.casa = { c, M, y: c.y + PISO, rumo: r => r + c.rot, centro: M([1.2, 2]), rotas: {} };
  for (const [n, r] of Object.entries({ forno: IR_FORNO, balcao: IR_BALCAO, mesa: IR_MESA, chega: CHEGA, sai: SAI })) Q.casa.rotas[n] = r.map(M);
  reiniciar(); return true;
}
function por(f, ponto, rumo) { const [x, z] = Q.casa.M(ponto); A.por(f, x, z, Q.casa.rumo(rumo), Q.casa.y); }
function reiniciar() {
  Q.estado = 'amassar'; Q.t = 0; Q.pao.visible = false; A.soltar(Q.padeiro); A.soltar(Q.fregues);
  por(Q.padeiro, MESA, Math.PI); por(Q.fregues, CHEGA[0], Math.PI); Q.freg = 'longe';
}
function barrar(fAtivos) { removerColisores('padaria:gente'); for (const f of fAtivos) addCirc(f.x, f.z, .24, 'padaria:gente', [-1e9, Q.casa.y + 1.6]); }
function seguir(f, dt, vel) {   // como A.seguir, mas no piso da padaria
  const v = A.seguir(f, f.rota, dt, vel); f.g.position.y = Q.casa.y; return v;
}
function ir(f, nome) { f.rota = Q.casa.rotas[nome]; f.k = 0; }
// o pão nas duas mãos, à frente do peito, enquanto a pessoa anda (lado: onde o movimento de entrega o deixa em cada um)
function levar(f, lado = -.12) {
  braco(f, 0, -.9); braco(f, 1, -.9);
  A.diante(f, lado, 1.1, .34, Q.pao.position); Q.pao.scale.setScalar(.28); Q.pao.quaternion.identity(); Q.pao.visible = true;
}

export function atualizarPadariaCena(dt) {
  if (!Q.padeiro || (!Q.casa && !preparar())) return;
  const f = Q.padeiro, g = Q.fregues, [cx, cz] = Q.casa.centro, d = Math.hypot(P.x - cx, P.z - cz), fase = faseDoDia(), aberta = fase === 'dia' || fase === 'amanhecer';
  const gente = d < 55 && aberta; f.g.visible = gente; Q.grupo.visible = gente; g.g.visible = gente && Q.freg !== 'longe';
  if (d > 70 || !aberta) { if (Q.estado !== 'amassar' || Q.freg !== 'longe') reiniciar(); removerColisores('padaria:gente'); return; }
  if (!gente) return;
  A.carregarAtividade('OFICIOS');
  if (!A.pronta(f, g) || !A.AV.clipes[M06]) return;
  let v = 0, vg = 0; f.arms[0].rotation.x = f.arms[1].rotation.x = g.arms[0].rotation.x = g.arms[1].rotation.x = 0;
  Q.massa.visible = true; const [mx, mz] = Q.casa.M([1.55, .05]); Q.massa.position.set(mx, Q.casa.y + .9, mz);

  if (Q.ocupado) { /* D-207: o padeiro está recebendo o grão (acontecimentos-cidade.js) */ }
  else if (Q.estado === 'amassar') {
    if (A.virarPara(f, Q.casa.rumo(Math.PI), dt)) { Q.t += dt; A.posar(f, M06, Q.t); }
    if (Q.t > AMASSA && Q.freg === 'longe') { A.soltar(f); ir(f, 'forno'); Q.estado = 'ao forno'; }   // um pão de cada vez: só depois que o freguês foi embora
  } else if (Q.estado === 'ao forno') {
    v = seguir(f, dt, 1); if (f.chegou) { Q.estado = 'forno'; Q.t = 0; }
  } else if (Q.estado === 'forno') {
    Q.t += dt; A.virarPara(f, Q.casa.rumo(Math.PI), dt); const s = Math.sin(Math.min(1, Q.t / 2.4) * Math.PI); braco(f, 0, -1.3 * s); braco(f, 1, -1.3 * s);
    if (Q.t > 2.4) { ir(f, 'balcao'); Q.estado = 'ao balcão'; }
  } else if (Q.estado === 'ao balcão') {
    v = seguir(f, dt, .95); levar(f);
    if (f.chegou) { Q.estado = 'no balcão'; if (Q.freg === 'longe') { por(g, CHEGA[0], Math.PI); ir(g, 'chega'); Q.freg = 'vem'; } }
  } else if (Q.estado === 'no balcão') {
    A.virarPara(f, Q.casa.rumo(0), dt); levar(f);
    if (Q.freg === 'na frente' && A.virarPara(g, Q.casa.rumo(Math.PI), dt) && A.virarPara(f, Q.casa.rumo(0), dt)) { Q.estado = 'entrega'; Q.t = 0; }
  } else if (Q.estado === 'entrega') {
    Q.t += dt; A.posar(f, M07, Q.t); A.posar(g, M07B, Q.t);
    if (Q.t < A.marca(M07, 'transferir')) A.segurar(Q.pao, f, M07, 'pao', Q.t); else A.segurar(Q.pao, g, M07B, 'pao', Q.t);
    Q.pao.visible = true;
    if (Q.t >= A.duracao(M07)) { A.soltar(f); A.soltar(g); ir(g, 'sai'); Q.freg = 'vai'; ir(f, 'mesa'); Q.estado = 'à mesa'; Q.ciclos++; }
  } else if (Q.estado === 'à mesa') {
    v = seguir(f, dt, 1); if (f.chegou) { Q.estado = 'amassar'; Q.t = 0; }
  }

  if (Q.freg === 'vem') { vg = seguir(g, dt, 1.05); if (g.chegou) Q.freg = 'na frente'; }
  else if (Q.freg === 'vai') {
    vg = seguir(g, dt, 1.05); levar(g, .12);
    if (g.chegou) { g.arms[0].rotation.x = g.arms[1].rotation.x = -.9; if (A.foraDaVista(g.x, g.z, 25) || Math.hypot(P.x - g.x, P.z - g.z) > 11) { Q.freg = 'longe'; Q.pao.visible = false; } }   // já foi longe na rua
  }
  if (!Q.ocupado) f.anim(dt, v); permitirCorte(f); if (Q.freg !== 'longe') { g.anim(dt, vg); permitirCorte(g); }
  barrar([f, g].filter((q, i) => !(i ? vg || Q.freg === 'longe' : v)));
}
