// Areópago, etapa 2 (D-130): o tribunal a céu aberto no patamar, segundo a prancha de 15/12/2026. Três bancos baixos de pedra em U aberto
// para o sul, duas pedras brutas, o altar de Atena Areia e as pessoas; ao pé da colina, só o lugar das Semnai Theai (as Veneráveis).
// Base: Pausânias 1.28.5-6 cita as duas pedras, o altar e o santuário, uns seis séculos depois do jogo. Hipótese: bancos, medidas,
// posições, a coruja no altar e o número de conselheiros (9 representam um conselho bem maior). Sem falas: elas são da etapa 3.
import { Hg } from './planta.js';
import { C, PATAMAR } from './areopago-relevo.js';
import { addOBB, addCirc } from './colisao.js';
import { criarFogo } from './fogo.js';
import { plantar } from './flora-corredor.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc, permitirCorte } from '../personagens/npcs.js';
import { hash2 } from '../util.js';
import { ruido } from './musas-relevo.js';

const T = 'areopago-tribunal', Y = PATAMAR.y, ASSENTO = .46, LARGO = 3.5, FUNDO = .78;
// medidas a partir do centro do patamar: x leste, z sul. Tudo 0,8 para oeste em relação à prancha, para dar passagem a quem chega pelo nordeste
export const BANCOS = [{ x: -.8, z: -3, ry: 0 }, { x: -4.35, z: -1.35, ry: .72 }, { x: 2.75, z: -1.35, ry: -.72 }];
export const PEDRAS = [{ x: -2.6, z: 1.1 }, { x: 1, z: 1.1 }];   // acusador, acusado
export const ALTAR = { x: -.8, z: 3.4 };
export const SEMNAI = { x: -14.5, z: 47.4 };                      // coordenadas do mundo; lugar incerto
export const TRIBUNAL = { ok: false, pessoas: {}, conselheiros: [], fogo: null };

/* ---------- pedra talhada à mão: caixa de quinas gastas, com a face ondulada de leve ---------- */
function bruta(w, h, d, semente, rugoso) {
  const n = v => Math.max(3, Math.round(v / .09)), g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, m = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), q = new THREE.Vector3();
  const onda = (a, b, c, e) => ruido(a + semente * 7.3 + c * 1.7, b + c * 1.3 - semente, e) - .5;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const raio = Math.min(Math.min(...m) * .8, rugoso * (1.1 + onda(v.x, v.z, v.y, .35) * 1.5) + .012);
    q.set(...m.map((k, a) => Math.max(raio - k, Math.min(k - raio, v.getComponent(a))))); v.sub(q).normalize();   // v: para fora da pedra
    const k = raio + (onda(q.x + v.x, q.z + v.z, q.y + v.y, .5) * 1.5 + onda(q.x + v.x, q.y + v.y, q.z + v.z, .17) * .6) * rugoso; q.addScaledVector(v, k); p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  // a caixa repete os pontos nas quinas: a média das normais deixa a quina lisa
  const N = g.attributes.normal, soma = new Map(), ch = i => [p.getX(i), p.getY(i), p.getZ(i)].map(a => Math.round(a * 2000)).join();
  for (let i = 0; i < p.count; i++) { const c = ch(i), t = soma.get(c) || new THREE.Vector3(); soma.set(c, t.add(v.fromBufferAttribute(N, i))); }
  for (let i = 0; i < p.count; i++) { v.copy(soma.get(ch(i))).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g.toNonIndexed();
}
function lote() {
  const pos = [], nor = [], cor = [], c = new THREE.Color();
  return {
    por(g, x, y, z, ry, hex) { g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); c.setHex(hex); for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (let i = 0; i < g.attributes.position.count; i++) cor.push(c.r, c.g, c.b); },
    malha(material, nome) {
      const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', cor]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
      const m = new THREE.Mesh(g, material); m.name = nome; m.castShadow = true; TRIBUNAL.triangulos = pos.length / 9; return m;
    }
  };
}

function bancos(L) {
  BANCOS.forEach(({ x, z, ry }, i) => {
    const cx = C.x + x, cz = C.z + z, ux = Math.cos(ry), uz = -Math.sin(ry);
    // assento em duas lajes sobre três pés; um tom por pedra
    for (const [s, w] of [[-1, 1.72], [1, 1.76]]) L.por(bruta(w, .2, FUNDO, i * 4 + s + 2, .05), cx + ux * s * .88, Y + ASSENTO - .1, cz + uz * s * .88, ry, [0xc4b698, 0xb9ab8e, 0xcbbd9f][(i + s + 1) % 3]);
    for (const s of [-1.4, 0, 1.4]) L.por(bruta(.46, .34, FUNDO - .16, i * 5 + s * 10, .06), cx + ux * s, Y + .14, cz + uz * s, ry, 0xa89a7f);
    addOBB(cx, cz, LARGO / 2, FUNDO / 2, -ry, T + '-banco');
  });
}
function pedras(L) {
  PEDRAS.forEach(({ x, z }, i) => { L.por(bruta(1.25, .72, 1.05, 40 + i * 9, .09), C.x + x, Y + .3, C.z + z, i ? -.14 : .1, i ? 0xaea58f : 0xb5aa92); addOBB(C.x + x, C.z + z, .62, .53, 0, T + '-pedra'); });
}

/* ---------- altar baixo, com coruja riscada na pedra, bacia de bronze e fogo pequeno ---------- */
function coruja() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const k = c.getContext('2d');
  k.strokeStyle = 'rgba(62,48,32,.9)'; k.fillStyle = 'rgba(62,48,32,.9)'; k.lineWidth = 6; k.lineCap = k.lineJoin = 'round';
  const risco = f => { k.beginPath(); f(); k.stroke(); };
  risco(() => { k.moveTo(30, 26); k.quadraticCurveTo(64, 10, 98, 26); k.quadraticCurveTo(106, 50, 94, 66); k.quadraticCurveTo(106, 108, 70, 136); k.lineTo(58, 136); k.quadraticCurveTo(22, 108, 34, 66); k.quadraticCurveTo(22, 50, 30, 26); });
  for (const x of [47, 81]) { risco(() => k.arc(x, 44, 13, 0, 7)); k.beginPath(); k.arc(x, 44, 5, 0, 7); k.fill(); }
  risco(() => { k.moveTo(64, 50); k.lineTo(59, 62); k.lineTo(69, 62); k.closePath(); });
  k.lineWidth = 4; risco(() => { k.moveTo(42, 72); k.quadraticCurveTo(40, 106, 62, 128); }); risco(() => { k.moveTo(86, 72); k.quadraticCurveTo(88, 106, 66, 128); });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) risco(() => { k.moveTo(52 + i * 10, 78 + j * 11); k.lineTo(55 + i * 10, 83 + j * 11); });
  k.lineWidth = 5; for (const x of [56, 72]) risco(() => { k.moveTo(x, 136); k.lineTo(x, 147); k.moveTo(x - 6, 149); k.lineTo(x + 6, 149); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function altar(scene, L) {
  const x = C.x + ALTAR.x, z = C.z + ALTAR.z;
  L.por(bruta(1.14, .22, 1.14, 61, .05), x, Y + .06, z, 0, 0xb3a68a); L.por(bruta(.86, .82, .86, 62, .025), x, Y + .56, z, 0, 0xcdbf9f); L.por(bruta(1.04, .16, 1.04, 63, .04), x, Y + 1.03, z, 0, 0xc2b494);
  addOBB(x, z, .56, .56, 0, T + '-altar');
  const face = new THREE.MeshLambertMaterial({ map: coruja(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.52, .65), face); m.position.set(x, Y + .56, z + s * .452); m.rotation.y = s < 0 ? Math.PI : 0; m.name = 'Areópago: coruja do altar'; scene.add(m); }   // uma para o tribunal, outra para o sul
  const bacia = new THREE.Mesh(new THREE.LatheGeometry([[.02, 0], [.16, .01], [.2, .05], [.34, .13], [.4, .2], [.37, .2], [.3, .14], [.02, .1]].map(q => new THREE.Vector2(...q)), 24), new THREE.MeshLambertMaterial({ color: 0x8a6a34, emissive: 0x1c1206, side: THREE.DoubleSide }));
  bacia.position.set(x, Y + 1.1, z); bacia.name = 'Areópago: bacia do altar'; scene.add(bacia);
  const f = TRIBUNAL.fogo = criarFogo({ lx: .17, lz: .17, alt: .42, linguas: 7, rolos: 10, subida: 2.6, abre: .34 }); f.g.position.set(x, Y + 1.23, z); f.g.name = 'fogo do altar de Atena Areia'; scene.add(f.g);
}

/* ---------- nove conselheiros (homens velhos, ex-arcontes), o acusador e o acusado ---------- */
// pano do manto sobre o colo: acompanha as coxas e cai na frente das canelas até o tornozelo (medidas do corpo sentado de animado.js)
function colo(semente, hex) {
  const eixo = new THREE.CatmullRomCurve3([[.85, -.37], [.835, -.14], [.825, .06], [.775, .19], [.6, .235], [.42, .245], [.25, .27]].map(([y, z]) => new THREE.Vector3(0, y, z))), NU = 26, NV = 22, g = new THREE.PlaneGeometry(1, 1, NU, NV), q = g.attributes.position;
  for (let j = 0; j <= NV; j++) {
    const v = j / NV, c = eixo.getPoint(v), t = eixo.getTangent(v), ny = t.z, nz = -t.y;   // normal: para cima no colo, para a frente nas canelas
    for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, a = Math.abs(u), larg = .255 + .03 * v, fora = -.2 * a ** 3.2 - .022 * Math.exp(-u * u * 18) + (Math.sin(u * 13 + semente * 2 + v * 2) * .013 + Math.sin(u * 27 + semente) * .006) * (.35 + v) + Math.sin(v * 17 + u * 3 + semente) * .006;
      q.setXYZ(j * (NU + 1) + i, u * larg * (1 - .12 * a ** 4) + Math.sin(v * 5 + semente) * .008, c.y + ny * fora + (v > .97 ? Math.sin(u * 9 + semente) * .012 : 0), c.z + nz * fora);
    }
  }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: hex, roughness: .95, side: THREE.DoubleSide })); m.name = 'manto no colo'; return m;
}
function pessoas(scene) {
  const por = (id, o, x, z, ry, y = Y) => { const f = criarFigura(o); f.g.position.set(x, y, z); f.g.rotation.y = ry; scene.add(f.g); f.x = x; f.z = z; f.longe = 60; registrarNpc(f);
    // ao trocar o corpo, o jogo deixa cabelo e barba uns centímetros para trás do rosto; aqui eles voltam ao lugar (medidas da cabeça no osso)
    f.aoAnimar = () => { const [cabelo, barba] = f.headItems; cabelo.position.set(0, .165, -.022); cabelo.rotation.set(-.38, 0, 0); barba.position.set(0, .062, .052); barba.rotation.set(0, 0, 0); barba.scale.set(1.12, 1.12, .95); };
    TRIBUNAL.pessoas[id] = f; return f; };
  const PANOS = [[0xe6dcc4, 0xcbbd9c], [0xd9cdb0, 0x8d8467], [0xe9e1cf, 0xb7a27c], [0xcfc2a2, 0x7d6b52], [0xe4d8bd, 0x9b8f78], [0xddd2b8, 0x6f7360], [0xe9dfc8, 0xc2b08a], [0xd4c8ab, 0x8a6f55], [0xe6dcc4, 0xa89a7a]], CAS = [0xd9d4c8, 0xb9b3a6, 0x9a948a, 0xcfc8bb];
  BANCOS.forEach(({ x, z, ry }, b) => [-1.12, 0, 1.12].forEach((t, k) => {
    const i = b * 3 + k, s = t + (hash2(i, 4) - .5) * .12, f = por('conselheiro' + i, { tunic: PANOS[i][0], himation: PANOS[i][1], beard: true, hair: CAS[(i * 3 + b) % 4] }, C.x + x + Math.cos(ry) * s + Math.sin(ry) * .27, C.z + z - Math.sin(ry) * s + Math.cos(ry) * .27, ry + (hash2(i, 8) - .5) * .3, Y + ASSENTO - .62);
    f.seated = true; f.legs.forEach(l => { l.visible = false; }); f.bodyItems[f.bodyItems.length - 1].visible = false;   // sentado, a faixa do manto ficaria solta no ar
    f.g.add(colo(i, PANOS[i][1])); TRIBUNAL.conselheiros.push(f);
  }));
  // de pé ao lado das pedras, como na prancha (Pausânias diz que ficavam sobre elas)
  const [a, r] = PEDRAS, olha = (x, z, px, pz) => Math.atan2(px - x, pz - z), ax = a.x - 1.15, rx = r.x + 1.15, pz = a.z + .1;
  const ac = por('acusador', { tunic: 0xb9573a, himation: 0x8e3324, beard: true, hair: 0x2e2018, skin: 0xb4865f }, C.x + ax, C.z + pz, olha(ax, pz, .2, -1.2)); ac.tarefa = t => { ac.arms[1].rotation.x = -1.35 + Math.sin(t * 1.1) * .14; };
  const re = por('acusado', { tunic: 0xd8ccb0, himation: 0xb3a283, beard: true, hair: 0x4a3424, skin: 0xc79a74 }, C.x + rx, C.z + pz, olha(rx, pz, -1.6, -1.4));
  for (const f of [ac, re]) addCirc(f.x, f.z, .34, T + '-pessoa');
}

/* ---------- Semnai Theai: só o lugar, entre a oliveira e o mato, sem construção ---------- */
function semnai(scene) {
  const { x, z } = SEMNAI, mato = [], capim = [];
  for (let i = 0; i < 9; i++) { const a = i * .698 + .2; if (Math.sin(a) < -.75) continue; mato.push([x + Math.cos(a) * 2.5, z + Math.sin(a) * 1.5, .5 + hash2(i, 41) * .4, a * 3]); }   // aberto do lado norte, por onde se chega
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .5 + hash2(i, 43) * 1.4; capim.push([x + Math.cos(a) * r * 1.4, z + Math.sin(a) * r * .8, .45 + hash2(i, 44) * .4, a]); }
  const chao = L => L.map(([a, b, e, g]) => [a, b, e, g, Hg(a, b) - .05]), tronco = [x - .9, z + .5];
  addCirc(...tronco, .4, 'areopago-oliveira');
  const b = 'modelos/0ad/';
  return [['flora-bushes-medit-scrub-01', chao(mato), .95, 0x5f7a3f], ['flora-bushes-medit-scrub-01', chao(capim), .5, 0x8a7d35], ['flora-trees-olive', chao([[...tronco, 1.15, 2.1]]), 3.2, 0x3c4a2a]].map(([q, pts, alt, claro]) => carregarGLBLocal(b + q + '.glb').then(g => plantar(scene, g, pts, alt, claro)).catch(e => console.warn('Planta do Areópago não carregada:', e && e.message)));
}

export function construirTribunal(scene, material) {
  const L = lote(); bancos(L); pedras(L); altar(scene, L); scene.add(L.malha(material, 'Areópago: bancos, pedras e altar')); pessoas(scene);
  TRIBUNAL.pronto = Promise.all(semnai(scene)); TRIBUNAL.ok = true;
}
let falta = true;
export function atualizarTribunal(t) {
  if (TRIBUNAL.fogo) TRIBUNAL.fogo.atualizar(t);
  if (falta && TRIBUNAL.ok) falta = Object.values(TRIBUNAL.pessoas).some(f => !permitirCorte(f) && !f.cortavel);
}
