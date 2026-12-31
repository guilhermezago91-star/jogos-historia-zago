// Sítio de família na parcela "fazenda", a nordeste da cidade (pranchas AGR-14, AGR-08, AGR-10 e AGR-06; D-163).
// Casa, poço, horta, videiras, cevada e carroça modelados no Blender (modelos/sitio/). Aqui só há o encaixe, as barreiras, a rotina
// das três pessoas, uma conversa curta com cada uma (sem missão) e a viagem da carroça até perto do portão norte, que Nikos pode seguir.
// ?sitio=nao volta às duas casas simples.
import { SITIO_NOVO, ATIVIDADES_AV } from '../config.js';
import * as A from '../personagens/atividades.js';
import { receber } from './recepcao.js';
import { P } from '../estado.js';
import { Hg } from './planta.js';
import { addCirc, addOBB, groundY, removerColisores } from './colisao.js';
import { carregarGLB, carregarGLBLocal, corrigirMateriais, criarKit, instanciarKit, matriz, colocarPeca } from '../motor/assets.js';
import { permitirCorte } from '../personagens/npcs.js';
import { criarOficina, faseDoDia, braco, mao } from './oficina.js';
import { porBurro } from './patio-cargas.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { criarSelo, selos as TODOS } from '../sistemas/marcadores.js';
import { ouvida } from '../sistemas/descobertas.js';
import { conversar } from '../missao/agora-conversas.js';
import { SITIO_TXT } from '../missao/sitio-textos.js';

const O = criarOficina('sitio', 221, -182, 0, 6, 5);
export const INICIO_SITIO = [...O.mundo(-1.5, -12.5), Math.PI];
export const SITIO = { ativo: SITIO_NOVO, pronto: false, falhou: false, grupo: null, dono: null, sira: null, licon: null, fase: null, viagem: 'carga', conversas: [], mundo: O.mundo, partes: {}, ida: null, volta: null, carro: null };

const PAREDES = [   // [x0, x1, y0, y1, altura]
  [-6, 6, 4.72, 5, 2.9], [5.72, 6, -5, 4.72, 2.5], [2.6, 5.72, -5, -4.72, 2.9], [2.6, 2.88, -1.1, 1.6, 2.5], [2.6, 2.88, -4.72, -2.5, 2.5],
  [.9, 1.175, 1.6, 1.88, 2.5], [2.525, 5.72, 1.6, 1.88, 2.5], [.9, 1.18, 1.88, 4.72, 2.5], [-2.6, -2.32, 1.6, 4.72, 2.5],
  [-6, -5.72, 3.9, 4.72, 2.5], [-6, -5.72, -1.4, 2.5, 2.4], [-5.72, -5.1, 1.6, 1.88, 2.4], [-3.7, -2.6, 1.6, 1.88, 2.4], [-5.72, -3.2, -1.4, -1.12, 2.4]];
const TETOS = [   // [..., altura de cima, altura de baixo]: a câmera não sobe por dentro do forro nem do telhado
  [2.6, 6, -5, 5, 3.2, 2.35], [-2.6, 2.6, 1.6, 5, 3.2, 2.4], [-6, -2.6, 1.6, 5, 2.9, 2.3], [-6, -3.1, -1.4, 1.6, 2.6, 2.2]];
const CAIXAS = [...PAREDES,
  [-6, -2.83, -5, -1.4, 1.2], [-2.83, -1.17, -5, -4.44, .95], [.37, 2.6, -5, -4.58, .95],                              // curral, muros do pátio e portão aberto
  [-2.3, -1.6, -3.95, -2.65], [1.5, 2.6, -3.75, -3.0, .7], [.95, 1.5, -4.05, -3.6, .7], [2.2, 2.6, -.85, -.3],                       // mesa, arado, ferramentas
  [-.24, .8, 3.5, 4.7, .5], [-2.25, -.9, 4.2, 4.72, .5], [-5.5, -4.7, -.65, .65, 1], [-3.3, -2.6, 1.9, 4.72],              // lareira, banco, moinho, sacos e ânforas
  [3.75, 5.72, -4.7, -3.75, .6], [5.15, 5.72, -2.85, -1.75, .6], [3.5, 5.4, .7, 1.6], [4.5, 5.4, -.2, .24, .5],                     // cama, arca, tear, banco
  [3.75, 5.72, 3.75, 4.72, .6], [2.0, 3.1, 4.1, 4.72, .6], [6, 6.8, 2.05, 3.35, .8],                                     // cama, arca e lenha
  [9.98, 11.45, .2, 1.2, .5], [11.3, 13.9, .45, .95, .12], [11.9, 16.35, 4.1, 4.5, .7], [15.95, 16.35, -3.6, 4.5, .7], [11.9, 16.35, -3.6, -3.2, .7], [11.85, 12.05, -3.4, .15, .9], [11.85, 12.05, 1.25, 4.3, .9]];   // tanque, canal e cerca da horta
const CIRCULOS = [[-5.28, 4.34, .4], [-4.52, 4.34, .4], [-3.78, 4.34, .4], [-2.02, 3.55, .2], [-2, 3.1, .2], [-5.42, 1.26, .2], [-5.42, -.86, .18], [-4.55, -.86, .18], [-3.85, -.82, .28],
  [-2.38, -1.02, .32], [-2.42, -1.62, .24], [2.3, -3.3, .2], [.35, -4.3, .1], [3.62, .05, .2], [5.35, 2.3, .2], [5, 2.22, .18], [8.6, .7, .86], [7.62, .7, .1], [9.58, .7, .1], [7.42, .08, .3], [8.5, -.65, .3], [7.62, 0, .06], [9.58, 0, .06]];
const OLIVEIRAS = [[198, -166.5, 3.9], [203, -163.5, 3.4], [208, -164.6, 3.7], [211.5, -161.6, 4.1], [225.6, -173.2, 3.8], [224.5, -189.8, 3.5]];

/* ---------- a viagem: caminho de quem guia (a canga), em coordenadas do mundo ---------- */
const PARADO = [-8.4, -.7], LANCA = 2.7, VEL = 1.35, ESPERA_PORTAO = 14;
const IDA = [[212.6, -181.3], [212.5, -176], [211, -171], [206, -170.2], [188, -180.2], [160, -195.2], [127, -202.6], [94, -210.2], [74, -201.6], [55, -192.4], [32, -187.2], [15, -183.6]];
const VOLTA = [[15, -183.6], [10.6, -182.6], [8.2, -184.6], [8.8, -188], [13, -189.4], [32, -189.6], [54, -194.9], [74, -203.9], [94, -212.4], [127, -204.4], [161, -197.2], [189, -182], [206, -172.2], [211, -173.6], [211.4, -180], [211.4, -187], [213, -191], [216.4, -192.4], [219.4, -191.4], [218.2, -190], [215.8, -189.6], [213.7, -188.4], [212.7, -185.8], [212.6, -183.6], [212.6, -181.3]];
const curva = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / .5); return c.getSpacedPoints(n).map(p => [p.x, p.z]); };
SITIO.ida = curva(IDA); SITIO.volta = curva(VOLTA);

const LUGAR = {   // [x, y, para onde olha]
  amanhecer: { dono: [-6.9, 4.9, -8.3, 3.2] }, dia: { dono: [8.05, -7.75, 8.72, -7.2] },
  entardecer: { dono: [-1.05, -2.9, -1.95, -3.3], sira: [.1, 3.02, .28, 4.1], licon: [-9.75, 1.9, -8.4, 2] }
};
const LONGE = 190, LONGE_MIUDEZA = 60, LONGE_HORTA = 85, LONGE_CAMPO = 115, LONGE_GENTE = 60;
const a = new THREE.Vector3(), carro = new THREE.Group(), burros = [new THREE.Group(), new THREE.Group()], passo = { fase: { value: 0 }, forca: { value: 0 } };
const C = SITIO.carro = { hx: 0, hz: 0, x: 0, z: 0, r: 0, i: 0, espera: 0, viagens: 0, g: carro };
let dono, sira, licon, miudezas, horta, campo, moenda, hidria, saco, carga, rodas = [], bichos = [], selos = {}, barraCarro = false;
const aBordo = [], VAGAS = [[0, 1.55, -.6], [0, 1.55, -.22], [0, 1.55, .16]];   // sacos que Lícon põe sobre a carga (D-206)
const M01 = 'AV_M01_ErguerSaco', M02 = 'AV_M02_AndarComSaco_Loop', M03 = 'AV_M03_DepositarSaco', _mao = new THREE.Vector3(), _vaga = new THREE.Vector3();
const comClipes = () => ATIVIDADES_AV && licon.animado && !!A.AV.clipes[M01];

export function construirSitio(scene) {
  if (!SITIO_NOVO) return Promise.resolve(false);
  // criadas já aqui, para animarPessoas() encontrar as figuras
  dono = SITIO.dono = O.pessoa({ tunic: 0xd8c49c, skin: 0xa87650, hair: 0x4a4038 }, 1, 'dono do sítio');
  sira = SITIO.sira = O.pessoa({ tunic: 0xa89272, skin: 0xb98a63, hair: 0x241a12, veil: 0x9a8566 }, .95, 'trabalhadora escravizada');
  licon = SITIO.licon = O.pessoa({ short: true, tunic: 0xb59a6e, skin: 0x9c6b47, hair: 0x1f1712 }, 1, 'transportador');
  for (const f of [dono, sira, licon]) f.bodyItems[0].scale.set(1.12, 1, 1.32);   // túnica mais folgada: a perna não atravessa o pano
  sira.rota = [[-3.95, .04], [-2.7, .1], [-1.2, -.6], [-.42, -3.4], [-.42, -5.7], [2.6, -6.9], [6.2, -6.2], [7.5, -4.2], [8.5, -1.35]]; sira.vel = 1; sira.espera = 30;   // do moinho ao poço
  licon.rota = [[-4.2, 3], [-5.86, 3.2], [-7.1, 3.35], [-8.35, 3.75]]; licon.vel = .95; licon.espera = 3;   // do depósito à carroça
  O.medirChao();
  return Promise.all([carregarGLBLocal('modelos/sitio/sitio.glb'), carregarGLB('0ad/donkey.glb')]).then(([gl, bu]) => {
    const g = gl.scene.clone(true); g.name = 'sitio'; corrigirMateriais(g); g.position.set(O.cx, O.cota, O.cz);
    const parte = re => g.children.find(o => re.test(o.name));
    miudezas = parte(/^Vida/); horta = parte(/^Horta/); campo = parte(/^Campo/); moenda = parte(/^Moenda/); hidria = parte(/^Hidria/); saco = parte(/^Saco/); carga = parte(/^Carga/);
    const corpo = parte(/^Carroca/), roda = parte(/^Roda/); g.remove(moenda, hidria, saco, carga, corpo, roda);
    const grupo = SITIO.grupo = new THREE.Group(); grupo.name = 'sítio e gente'; grupo.add(g); scene.add(grupo); grupo.updateMatrixWorld(true);
    for (const p of [miudezas, horta, campo]) assentar(p);
    const eixo = new THREE.Group(); eixo.position.set(...((p) => [p[0], O.cota + .925 + .03, p[1]])(O.mundo(-5.72, .02))); moenda.position.x = .6; eixo.add(moenda); moenda = eixo;   // a alavanca gira presa à parede
    for (const s of [-.66, .66]) { const r = new THREE.Group(); r.add(roda.clone(true)); r.position.set(s, .55, -.08); carro.add(r); rodas.push(r); }
    carro.add(corpo, carga); carro.rotation.order = 'YXZ'; carro.name = 'sitio · carroça';
    burros.forEach((b, i) => { porBurro(bu, b, passo); b.position.set(i ? .45 : -.45, 0, 1.95); carro.add(b); });
    grupo.add(moenda, hidria, saco, carro, dono.g, sira.g, licon.g); hidria.visible = saco.visible = false;
    if (ATIVIDADES_AV) for (const p of VAGAS) { const m = saco.clone(true); m.position.set(...p); m.rotation.set(0, 0, 0); m.visible = false; carro.add(m); aBordo.push(m); }
    O.barrar(CAIXAS, CIRCULOS.map(q => [...q, 1.2])); for (const y of [-1.26, 1.48]) addCirc(...O.mundo(-3.23, y), .1, 'sitio', undefined, .3);   // passagem estreita entre os esteios da moagem
    for (let j = 0; j < 4; j++) addOBB(...O.mundo(13.02, -7.2 - j * 1.65), 4.45, .1, 0, 'sitio', [-Infinity, O.cota + 5]);
    O.taparCamera([...PAREDES, ...TETOS], grupo); criacao(grupo); oliveiras(grupo); ligarConversas(scene); estacionar();
    Object.assign(SITIO.partes, { construcao: [parte(/^Alv/), parte(/^Cob/), miudezas], vegetacao: [horta, campo], pessoas: [dono.g, sira.g, licon.g, carro] });
    return SITIO.pronto = true;
  }).catch(e => { console.warn('Sítio não carregado; o campo fica livre:', e && e.message); SITIO.falhou = true; return false; });
}
// Plantas, poço e terra pisada descem ou sobem com o relevo; o que está dentro da casa não muda.
function assentar(raiz) {
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.x - O.cx) < 6.05 && Math.abs(v.z - O.cz) < 5.05) continue; v.y += Hg(v.x, v.z) - O.cota + .012; v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z); }
    p.needsUpdate = true; o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox();
  });
}
function criacao(grupo) {
  const G = [[1.2, -1.6, 1.1], [1.9, -.6, 4], [-.9, .4, 2.6], [3.2, -7, .5], [1.4, -7.8, 5]];
  G.forEach(([x, y, r], i) => { const [mx, mz] = O.mundo(x, y); colocarPeca('0ad/chicken.glb', null, grupo, { x: mx, y: groundY(mx, mz) + (i < 3 ? .035 : 0), z: mz, s: 20, rot: r }).then(g => { if (g) bichos.push({ g, i, x: mx, z: mz, r }); }); });
  carregarGLB('0ad/goat.glb').then(({ scene: src }) => {
    const b = new THREE.Box3().setFromObject(src), k = .9 / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3());
    [[-3.7, -3.9, 2.3, 1], [-3.6, -2.3, .4, .85]].forEach(([x, y, r, s]) => { const g = new THREE.Group(), o = src.clone(true); o.scale.multiplyScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.add(o); const [mx, mz] = O.mundo(x, y); g.position.set(mx, O.cota + .03, mz); g.rotation.y = r; g.scale.setScalar(s); g.name = 'cabra do sítio'; corrigirMateriais(g); grupo.add(g); bichos.push({ g, cabra: true }); });
  }).catch(e => console.warn('Cabras do sítio indisponíveis:', e && e.message));
}
function oliveiras(grupo) {
  carregarGLBLocal('modelos/0ad/flora-trees-olive.glb').then(gl => {
    const kit = criarKit(gl, gl.scene.children[0].name, true);
    instanciarKit(kit, OLIVEIRAS.map(([x, z, h], i) => { const k = h / kit.size.y; addCirc(x, z, .4, 'sitio'); return matriz(x, Hg(x, z), z, i * 1.9, k, k, k); }), grupo);
  }).catch(e => console.warn('Oliveiras do sítio indisponíveis:', e && e.message));
}

/* ---------- conversas ---------- */
let falando = null;
function ligarConversas(scene) {
  for (const id of ['dono', 'sira', 'licon']) {
    const f = SITIO[id], c = { id: 's_' + id, tipo: 'conversa', dados: SITIO_TXT[id], f, x: 0, z: 0, ponto: [0, 0] }; f.gesture = 2; SITIO.conversas.push(c);
    const s = criarSelo(scene, 0, 0, 2.3, 'conversa', () => ouvida(c.id)); selos[id] = TODOS.find(e => e.s === s);
  }
}
registrarFonte(() => SITIO.pronto ? SITIO.conversas.filter(c => c.f.g.visible).map(c => ({ id: 'conversa:' + c.id, x: c.x, z: c.z, r: 2.1, texto: (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who, f: () => { virar(c.f); conversar(c); } })) : [], { prio: 1, vista: true });
const virar = f => { f.antes = f.g.rotation.y; f.g.rotation.y = Math.atan2(P.x - f.x, P.z - f.z); falando = f; };
function acompanhar() {
  if (falando && !P.locked) { falando.g.rotation.y = falando.antes; falando = null; }
  for (const c of SITIO.conversas) {
    c.x = c.ponto[0] = c.f.x; c.z = c.ponto[1] = c.f.z;
    const e = selos[c.id.slice(2)]; if (!e) continue;
    const some = !c.f.g.visible; e.x = some ? 1e6 : c.f.x; e.z = c.f.z; e.s.position.set(c.f.x, c.f.g.position.y + 2.3, c.f.z); if (some) e.s.visible = false;
  }
}

/* ---------- carroça ---------- */
const naFrente = (d, raio) => Math.hypot(P.x - C.hx - Math.sin(C.r) * d, P.z - C.hz - Math.cos(C.r) * d) < raio;
const sobreCarro = folga => { const dx = P.x - C.x, dz = P.z - C.z, s = Math.sin(C.r), c = Math.cos(C.r); return Math.abs(dx * c - dz * s) < .95 + folga && dx * s + dz * c > -1 - folga && dx * s + dz * c < 3.2 + folga; };
function assentarCarro() {
  const y0 = groundY(C.x, C.z), y1 = groundY(C.hx, C.hz); carro.position.set(C.x, y0, C.z); carro.rotation.set(-Math.atan2(y1 - y0, LANCA), C.r, 0);
}
function barrarCarro(sim) {
  if (sim === barraCarro || (sim && sobreCarro(.7))) return; barraCarro = sim;
  if (!sim) { removerColisores('sitio:carro'); return; }
  const s = Math.sin(C.r), c = Math.cos(C.r); addOBB(C.x, C.z, .9, 1, -C.r, 'sitio:carro'); if (burros[0].visible) addOBB(C.x + s * 1.95, C.z + c * 1.95, .75, 1, -C.r, 'sitio:carro');
}
SITIO.estacionar = estacionar;
function estacionar() {
  [C.hx, C.hz] = O.mundo(...PARADO); C.r = 0; C.x = C.hx; C.z = C.hz - LANCA; C.i = 0; C.viagens = 0; SITIO.viagem = 'carga'; carga.visible = true; if (carga.parent !== carro) { carro.add(carga); } carga.position.set(0, 0, 0); carga.rotation.set(0, 0, 0);
  assentarCarro(); removerColisores('sitio:carro'); barraCarro = false; O.reiniciar(licon);
  C.sacos = 0; C.passo = 0; licon.deposto = false; for (const m of aBordo) m.visible = false; A.soltar(licon);
}
// a canga segue o caminho e o carro vem atrás dela; Lícon anda ao lado dos burros
function rodar(dt, linha) {
  if (naFrente(1.1, 1.15) || (falando === licon)) return 0;
  let resta = VEL * dt; const x0 = C.x, z0 = C.z;
  while (resta > 0 && C.i < linha.length - 1) { const [tx, tz] = linha[C.i + 1], dx = tx - C.hx, dz = tz - C.hz, d = Math.hypot(dx, dz); if (d <= resta) { C.hx = tx; C.hz = tz; C.i++; resta -= d; } else { C.hx += dx / d * resta; C.hz += dz / d * resta; resta = 0; } }
  const ex = C.hx - C.x, ez = C.hz - C.z, e = Math.hypot(ex, ez) || 1; C.r = Math.atan2(ex, ez); C.x = C.hx - ex / e * LANCA; C.z = C.hz - ez / e * LANCA;
  const q = Math.hypot(C.x - x0, C.z - z0) / .55; for (const r of rodas) r.rotation.x += q;
  assentarCarro(); return VEL;
}
function porGuia() { const s = Math.sin(C.r), c = Math.cos(C.r); licon.x = C.hx + c * 1.25 - s * .35; licon.z = C.hz - s * 1.25 - c * .35; licon.g.position.set(licon.x, groundY(licon.x, licon.z), licon.z); if (falando !== licon) licon.g.rotation.y = C.r; }
function largarCarga() {   // a carga fica no chão, à beira da estrada, à espera do comprador
  const s = Math.sin(C.r), c = Math.cos(C.r), x = C.x - c * 2, z = C.z + s * 2; (ATIVIDADES_AV ? SITIO.grupo.parent : SITIO.grupo).add(carga); carga.position.set(x, groundY(x, z) - .69, z); carga.rotation.y = C.r;
  if (C.sacos) { receber(saco, [-.7, 0, .7].slice(0, C.sacos).map(o => [x + s * 1.5 + c * o, z + c * 1.5 - s * o])); C.sacos = 0; for (const m of aBordo) m.visible = false; }   // os sacos vão para o chão, ao lado da carga
}
/* Lícon com a biblioteca de animações: ergue o saco no depósito, anda com ele e o ajeita sobre a carga. Com três, espera a partida. */
function abastecer(dt) {
  const f = licon, ultimo = f.rota.length - 1;
  if (C.sacos >= 3 && !f.ida && f.i === ultimo) { A.soltar(f); return 0; }
  const chegava = f.ida, v = falando === f ? 0 : O.andar(f, dt);
  if (chegava && !f.ida) { C.viagens++; f.deposto = false; }
  const noDeposito = f.i === 0 && f.para > 0, naCarroca = f.i === ultimo && !f.ida && f.para > 0;
  if (noDeposito) {
    const k = f.espera - f.para - .5;
    if (falando !== f) A.virarPara(f, Math.PI / 2, dt);
    A.posar(f, M01, Math.max(0, k));
    if (k > 0) A.segurar(saco, f, M01, 'saco', k);
    else { A.soltar(f); const [x, z] = O.mundo(-3.66, 2.95); saco.position.set(x, O.cota + .16, z); saco.rotation.set(0, Math.PI / 2, 0); }
    saco.visible = true;
  } else if (f.ida) {
    C.passo += v ? dt * Math.max(.4, v / 1.2) : 0; const nome = v ? M02 : M03, t = v ? C.passo : 0;
    A.posar(f, nome, t); A.segurar(saco, f, nome, 'saco', t); saco.visible = true;
  } else if (naCarroca && !f.deposto) {
    const k = f.espera - f.para;
    if (falando !== f) A.virarPara(f, 0, dt);
    A.posar(f, M03, 0); A.segurar(saco, f, M03, 'saco', 0); saco.visible = true;
    const u = Math.min(1, Math.max(0, (k - .8) / .7));
    if (u > 0) { carro.updateWorldMatrix(true, false); _mao.copy(saco.position); saco.position.lerpVectors(_mao, carro.localToWorld(_vaga.set(...VAGAS[C.sacos])), u); }
    if (u >= 1) { f.deposto = true; aBordo[C.sacos++].visible = true; saco.visible = false; A.soltar(f); }
  } else {
    A.soltar(f);
    if (C.sacos < 3 && !f.ida && !(f.i === ultimo && f.para > 0)) { const [x, z] = O.mundo(-3.66, 2.95); saco.position.set(x, O.cota + .16, z); saco.rotation.set(0, Math.PI / 2, 0); saco.visible = true; }
  }
  return v;
}
function viajar(dt, dSitio, dCarro) {
  let v = 0;
  if (SITIO.viagem === 'carga') {   // leva sacos do depósito à carroça; sai depois de três idas, se Nikos estiver por perto para seguir
    barrarCarro(true); const av = comClipes();
    if (av) v = abastecer(dt);
    else if (falando !== licon) { const antes = licon.ida; v = O.andar(licon, dt); if (antes && !licon.ida) C.viagens++; }
    const carregada = av ? C.sacos >= 3 : C.viagens >= 3 && licon.i === licon.rota.length - 1 && licon.para > 0;
    if (carregada && dCarro < 40 && falando !== licon && !sobreCarro(.4)) { barrarCarro(false); A.soltar(licon); SITIO.viagem = 'chamando'; C.i = 0; }
    return v;
  }
  if (SITIO.viagem === 'chamando') {   // vai da traseira até a cabeça dos burros
    const s = Math.sin(C.r), c = Math.cos(C.r), tx = C.hx + c * 1.25 - s * .35, tz = C.hz - s * 1.25 - c * .35, lado = licon.z < C.z + .4 && Math.abs(licon.x - tx) > .1 ? [tx, C.z - 1.6] : [tx, tz], dx = lado[0] - licon.x, dz = lado[1] - licon.z, d = Math.hypot(dx, dz);
    if (falando === licon) return 0;
    if (d < .12) { if (lado[1] === tz) SITIO.viagem = 'ida'; else licon.x = tx; return 0; }
    const p = Math.min(d, dt); licon.x += dx / d * p; licon.z += dz / d * p; licon.g.rotation.y = Math.atan2(dx, dz); licon.g.position.set(licon.x, groundY(licon.x, licon.z), licon.z); return 1;
  }
  if (SITIO.viagem === 'ida') { v = rodar(dt, SITIO.ida); if (C.i >= SITIO.ida.length - 1) { SITIO.viagem = 'portao'; C.espera = ESPERA_PORTAO; } }
  else if (SITIO.viagem === 'portao') { C.espera -= dt; if (C.espera < ESPERA_PORTAO / 2 && carga.parent === carro) largarCarga(); if (C.espera <= 0 && falando !== licon) { SITIO.viagem = 'volta'; C.i = 0; } }
  else if (SITIO.viagem === 'volta') { v = rodar(dt, SITIO.volta); if (C.i >= SITIO.volta.length - 1 && dSitio > 25) estacionar(); else if (C.i >= SITIO.volta.length - 1) { C.espera = 0; SITIO.viagem = 'descanso'; } }
  else if (SITIO.viagem === 'descanso') { barrarCarro(true); if (dSitio > 60) estacionar(); }
  if (SITIO.viagem !== 'carga') porGuia();
  if (dSitio > 95 && dCarro > 95) estacionar();   // ninguém está vendo: a próxima visita encontra a carroça sendo carregada
  return v;
}

/* ---------- rotina ---------- */
function mudarFase(fase, dSitio, dCarro) {
  if (SITIO.viagem !== 'carga' && dCarro < LONGE_GENTE) return;   // Nikos está vendo a carroça: ela não some na frente dele
  const perto = dSitio < 60, L = LUGAR[fase] || {}, tarde = fase === 'entardecer' || fase === 'noite', era = SITIO.fase === 'entardecer' || SITIO.fase === 'noite' || !SITIO.fase;
  const pontos = [...Object.values(L), ...(era && !tarde ? [sira.rota[0], licon.rota[0]] : [])];
  if (perto && (falando || pontos.some(([x, y]) => { const [mx, mz] = O.mundo(x, y); return Math.hypot(P.x - mx, P.z - mz) < 1; }) || sobreCarro(.6))) return;   // ninguém aparece em cima de Nikos
  SITIO.fase = fase; removerColisores('sitio:gente');
  for (const n in L) { const f = SITIO[n]; O.por(f, ...L[n]); f.g.position.y = groundY(f.x, f.z) + (n === 'dono' ? 0 : .03); addCirc(f.x, f.z, .24, 'sitio:gente'); }
  if (tarde || era) { burros[0].visible = burros[1].visible = !tarde; estacionar(); if (tarde) { carga.visible = false; if (L.licon) O.por(licon, ...L.licon); } else O.reiniciar(sira); }
}

export function atualizarSitio(dt, t = performance.now() / 1000) {
  if (!SITIO.pronto) return;
  const d = Math.hypot(P.x - O.cx, P.z - O.cz), dc = Math.hypot(P.x - C.x, P.z - C.z), perto = d < LONGE; SITIO.grupo.visible = perto || dc < LONGE_GENTE;
  SITIO.grupo.children[0].visible = perto; miudezas.visible = d < LONGE_MIUDEZA; horta.visible = d < LONGE_HORTA; campo.visible = d < LONGE_CAMPO; moenda.visible = d < LONGE_MIUDEZA; carro.visible = dc < 90;
  carga.visible = SITIO.fase !== 'entardecer' && SITIO.fase !== 'noite' && (ATIVIDADES_AV && carga.parent !== carro ? Math.hypot(P.x - carga.position.x, P.z - carga.position.z) : dc) < 90;   // a carga largada continua à vista
  if (ATIVIDADES_AV && d < LONGE_GENTE) A.carregarAtividade('CARGAS');
  const fase = faseDoDia(); if (fase !== SITIO.fase) mudarFase(fase, d, dc);
  const agora = SITIO.fase, tarde = agora === 'entardecer' || agora === 'noite', acordados = agora !== 'noite' && agora !== null, gente = d < LONGE_GENTE && acordados;
  dono.g.visible = sira.g.visible = gente; licon.g.visible = acordados && Math.hypot(P.x - licon.x, P.z - licon.z) < LONGE_GENTE; hidria.visible = saco.visible = false;
  for (const b of bichos) { b.g.visible = d < LONGE_GENTE; if (!b.cabra && b.g.visible) { const q = Math.sin(t * .8 + b.i * 2.1); b.g.rotation.set(q > .2 ? Math.max(0, Math.sin(t * 7 + b.i)) * .35 : 0, b.r + Math.sin(t * .25 + b.i) * .7, 0); } }

  let v = 0; if (!tarde && agora) v = viajar(dt, d, dc);
  const puxa = v && SITIO.viagem !== 'carga' && SITIO.viagem !== 'chamando' ? 1 : 0; passo.forca.value += (puxa - passo.forca.value) * Math.min(1, dt * 6); passo.fase.value = (passo.fase.value + dt * 7.4 * puxa) % (Math.PI * 2);
  if (licon.g.visible) {
    licon.anim(dt, v);
    if (falando === licon) { /* conversa: braços livres */ }
    else if (tarde) { const s = Math.sin(t * 1.5) * .25; braco(licon, 0, -.7 + s); braco(licon, 1, -.7 - s); }   // confere a roda
    else if (SITIO.viagem === 'carga') { if (comClipes()) { /* abastecer() cuida dos braços e do saco */ } else {
      const leva = licon.ida ? licon.i > 0 || licon.para < 1 : licon.i === licon.rota.length - 1 && licon.para > 2;
      if (leva) { braco(licon, 0, -1.05); braco(licon, 1, -1.05); const r = licon.g.rotation.y; saco.visible = true; saco.position.set(licon.x + Math.sin(r) * .4, licon.g.position.y + 1, licon.z + Math.cos(r) * .4); saco.rotation.y = r; }
    } } else if (SITIO.viagem !== 'chamando') braco(licon, 0, -.75);   // a mão nas rédeas
    permitirCorte(licon);
  }
  if (gente) {
    dono.anim(dt, 0);
    if (falando !== dono) {
      if (agora === 'dia') { const s = Math.sin(t * 1.3) * .12; braco(dono, 0, -1.15 + s); braco(dono, 1, -1.3 - s); }        // amarra a videira na estaca
      else if (agora === 'amanhecer') braco(dono, 1, -1.05 + Math.max(0, Math.sin(t * .9)) * .35);                                      // aponta o que vai na carroça
      else { const s = Math.sin(t * 1.1) * .1; braco(dono, 0, -.6 + s); braco(dono, 1, -.6 - s); }
    }
    let vs = 0;
    if (!tarde && falando !== sira) { const ia = sira.ida; vs = O.andar(sira, dt); if (ia && !sira.ida) sira.para = 7; }
    sira.anim(dt, vs);
    if (falando !== sira) {
      if (tarde) { const s = Math.sin(t * 2) * .15; braco(sira, 1, -.95 + s); braco(sira, 0, -.3); }   // mexe a panela
      else if (sira.i === 0 && !vs && sira.ida) { const s = Math.sin(t * 2.4); moenda.rotation.y = s * .17; sira.g.rotation.y += Math.atan2(Math.sin(-Math.PI / 2 - sira.g.rotation.y), Math.cos(-Math.PI / 2 - sira.g.rotation.y)) * Math.min(1, dt * 5); braco(sira, 0, -1.0 - s * .16); braco(sira, 1, -1.0 + s * .16); }
      else if (sira.ida && sira.i < sira.rota.length - 1) { const m = mao(sira, 1, a); if (m) { hidria.visible = true; hidria.position.set(m.x, m.y - .42, m.z); } }
      else if (!sira.ida && sira.para > 0 && sira.i > 0) { const s = Math.sin(t * 3); braco(sira, 0, -1.2 - s * .3); braco(sira, 1, -1.2 + s * .3); }   // puxa a corda
      else { hidria.visible = true; hidria.position.set(sira.x, sira.g.position.y + 1.72, sira.z); braco(sira, 1, -2.9); }
    }
    permitirCorte(dono); permitirCorte(sira);
  }
  acompanhar();
}
