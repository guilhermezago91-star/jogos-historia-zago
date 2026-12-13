import { Batch } from './geometria.js';
import { carregarGLB, carregarGLBLocal, criarKit, instanciarKit, matriz } from '../motor/assets.js';
import { addPisoOBB } from './colisao.js';

const FUNDO = -5.98, LIMITE = 6.99, FRENTE = 3.91, CHAO = .11;
const MADEIRAS = [0x815332, 0x895b37, 0x956541, 0x9b6d45, 0x74482d];
const ACABAMENTO = 0xb88656, ESCURO = 0x674127, CANTARIA = 0xc1ae91;
const VERMELHO = 0xa34b37;
const COLUNAS = [[-4.28, 1.18], [-4.28, -2.55], [0, -2.55], [4.28, -2.55], [4.28, 1.18]];
const TRIBUNA = [0, -.5], MESA = [4.28, 1.98], CESTO = [3.18, 2.58];
const CADEIRA_Z = 2.75;

export function montarSalaConselho(T, scene, criarRef, L) {
  pisoEPintura(T);
  const cadeiras = bancos(T);
  for (const [x, z] of COLUNAS) {
    T.box(x, CHAO, z, .71, .105, .71, CANTARIA);
    T.col(x, .215, z, .35, .37, .10, 0xe0caac, 18);
    T.col(x, .315, z, .25, .32, 5.08, 0xe1c7a0, 20);
    T.col(x, 5.395, z, .36, .25, .23, 0xe8d4ad, 18);
    T.box(x, 5.625, z, .77, .22, .71, CANTARIA);
    T.circ(x, z, .37, 'boule-apoio-interno');
  }
  const orador = montarTribuna(T);
  montarMesa(T, scene, criarRef, L);
  return { cadeiras, orador, escriba: [MESA[0], CADEIRA_Z, .62, Math.PI] };
}

function pisoEPintura(T) {
  const largura = 2 * LIMITE, comprimento = FRENTE - FUNDO;
  const centro = (FRENTE + FUNDO) / 2;
  T.box(0, .098, centro, largura, .012, comprimento, 0x9c684d);
  const borda = .40;
  for (let i = 0; i < 14; i++) {
    const x = (i - 6.5) * largura / 14;
    for (const z of [FUNDO + .20, FRENTE - .20]) {
      T.box(x, CHAO, z, largura / 14 - .012, .022, borda, i % 3 ? CANTARIA : 0xb7a485);
    }
  }
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const passo = (comprimento - .8) / 10;
      T.box(lado * (LIMITE - .2), CHAO, FUNDO + .4 + (i + .5) * passo,
        borda, .022, passo - .012, i % 2 ? CANTARIA : 0xbbaa90);
    }
    T.box(lado * (LIMITE - .012), .133, centro, .034, 2.05, comprimento, VERMELHO);
  }
  T.box(0, .133, FUNDO + .013, largura, 2.05, .035, VERMELHO);

  // Pequenas marcas planas dão variação à terra compactada longe das lajes.
  const mancha = new THREE.CircleGeometry(1, 7);
  mancha.rotateX(-Math.PI / 2);
  let semente = 415;
  function variacao() {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  }
  for (let i = 0; i < 260; i++) {
    const x = (variacao() - .5) * 12.9;
    const z = FUNDO + .6 + variacao() * (comprimento - 1.2);
    const raio = .018 + variacao() * .038;
    T.parte(mancha, i % 4 === 0 ? 0x98654c : 0xa06e52, x, CHAO + .002, z,
      { sx: raio * 1.5, sz: raio, ry: i * .64 });
  }
}

function bancos(T) {
  const xExt = LIMITE - .12, zExt = FUNDO + .12, zFrente = 2.60;
  const cadeiras = [];
  for (let nivel = 0; nivel < 3; nivel++) {
    const recuo = nivel * .59;
    const xDentro = xExt - (1.82 - recuo), zDentro = zExt + (2.13 - recuo);
    const y = .69 + nivel * .48;
    const profundidade = .63;
    const larguraFundo = 2 * (nivel < 2 ? xDentro + .63 : xExt);
    const centroFundo = zDentro - profundidade / 2;
    banco(T, 0, centroFundo, larguraFundo, profundidade, y, false);
    const comprimento = zFrente - zDentro;
    for (const lado of [-1, 1]) {
      banco(T, lado * (xDentro + profundidade / 2), (zDentro + zFrente) / 2, comprimento, profundidade, y, true);
    }
    if (nivel === 0) {
      T.solid(0, (zExt + zDentro) / 2, xExt, (zDentro - zExt) / 2, 'boule-banco-oeste');
      for (const lado of [-1, 1]) {
        T.solid(lado * (xDentro + xExt) / 2, (zDentro + zFrente) / 2,
          (xExt - xDentro) / 2, comprimento / 2, 'boule-banco-lateral');
      }
    }
    const xAssento = xDentro + .10, zAssento = zDentro - .10, hAssento = y + .065;
    cadeiras.push([-2.7 + nivel * .29, zAssento, hAssento, 0], [2.65 - nivel * .3, zAssento, hAssento, 0]);
    cadeiras.push([-xAssento, -.97 + .88 * nivel, hAssento, Math.PI / 2],
      [xAssento, .93 - .92 * nivel, hAssento, -Math.PI / 2]);
  }
  return cadeiras;
}

function banco(T, x, z, comprimento, profundidade, y, lateral) {
  const largura = lateral ? profundidade : comprimento, fundo = lateral ? comprimento : profundidade;
  // O tampo avança sobre a frente fechada, deixando um rebaixo para os pés.
  const recuo = .185;
  T.box(x + (lateral ? Math.sign(x) * recuo / 2 : 0), CHAO, z - (lateral ? 0 : recuo / 2),
    largura - (lateral ? recuo : 0), y - CHAO, fundo - (lateral ? 0 : recuo), ESCURO);
  for (let i = 0; i < 3; i++) {
    const desl = (i - 1) * profundidade / 3;
    T.box(x + (lateral ? desl : 0), y - .052, z + (lateral ? 0 : desl),
      lateral ? profundidade / 3 - .012 : largura + .018, .058,
      lateral ? fundo + .01 : profundidade / 3 - .012, MADEIRAS[i + 1]);
  }
  const frente = lateral ? x - Math.sign(x) * largura / 2 : z + fundo / 2;
  const face = frente + (lateral ? Math.sign(x) * recuo : -recuo);
  const n = Math.ceil(comprimento / 1.00), passo = comprimento / n;
  for (let i = 0; i < n; i++) {
    const desl = (i + .5) * passo - comprimento / 2;
    const base = Math.max(CHAO, y - .48);
    T.box(lateral ? face : x + desl, base, lateral ? z + desl : face,
      lateral ? .04 : passo - .019, y - base - .054, lateral ? passo - .019 : .04, MADEIRAS[i % MADEIRAS.length]);
  }
  T.box(lateral ? frente : x, y - .082, lateral ? z : frente,
    lateral ? .068 : largura, .086, lateral ? fundo : .068, ACABAMENTO);
}

function montarTribuna(T) {
  const [x, z] = TRIBUNA;
  for (const [w, h, d, y] of [[1.9, .10, 1.66, CHAO], [1.75, .14, 1.49, .21], [1.64, .085, 1.39, .35]]) {
    T.box(x, y, z, w, h, d, MADEIRAS[1]);
  }
  for (let i = 0; i < 5; i++) {
    T.box(x + (i - 2) * .313, .435, z, .302, .04, 1.36, MADEIRAS[i]);
  }
  const px = x + .13, pz = z - .48;
  T.box(px, .475, pz, .67, .88, .34, ESCURO);
  T.box(px, 1.355, pz, .86, .085, .52, ACABAMENTO);
  for (const dx of [-.24, .24]) T.box(px + dx, .53, pz - .18, .070, .77, .047, MADEIRAS[3]);
  T.box(px, .54, pz - .184, .39, .048, .055, MADEIRAS[3]);
  T.solid(px, pz, .36, .20, 'boule-pulpito');
  const [wx, wz] = T.W(x, z);
  addPisoOBB(wx, wz, .90, .78, -T.ry, T.y0 + .475);
  return [x, z + .23, .475, -.24];
}

function montarMesa(T, scene, criarRef, L) {
  const [x, z] = MESA, [cx, cz] = CESTO;
  const [wx, wz] = T.W(x, z), [wcx, wcz] = T.W(cx, cz);
  const reserva = new Batch(), R = criarRef(reserva, L.x, L.z, T.ry, T.y0);
  R.box(x, 1.01, z, 1.4, .08, .8, MADEIRAS[1]);
  for (const dx of [-.6, .6]) for (const dz of [-.3, .3]) {
    R.box(x + dx, CHAO, z + dz, .08, .90, .08, ESCURO);
  }
  for (const a of [-.18, .18]) {
    T.box(x + a, 1.092, z, .345, .042, .41, ACABAMENTO);
    T.box(x + a, 1.134, z, .285, .005, .337, 0x56443a);
  }
  T.box(x + .19, 1.142, z + .02, .27, .025, .029, 0xe7cf9c, .47);
  T.box(x, .575, CADEIRA_Z, .58, .06, .46, ACABAMENTO);
  for (const a of [-.22, .22]) for (const b of [-.16, .16]) {
    T.box(x + a, CHAO, CADEIRA_Z + b, .075, .465, .075, ESCURO);
  }
  T.solid(x, z, .73, .43, 'boule-mesa');
  T.solid(x, CADEIRA_Z, .31, .27, 'boule-assento');
  T.circ(cx, cz, .28, 'boule-cesto');
  const mesaReserva = reserva.mesh();
  mesaReserva.name = 'boule-mesa-reserva';
  scene.add(mesaReserva);
  carregarGLBLocal('modelos/0ad/props-table-rect.glb').then(gl => {
    const kit = criarKit(gl, 'table_rectangle-Pivot');
    const mesas = instanciarKit(kit, [matriz(wx, T.y0 + CHAO, wz, T.ry + Math.PI / 2,
      .8 / kit.size.x, .98 / kit.size.y, 1.4 / kit.size.z)], scene);
    for (const mesa of mesas) {
      mesa.name = 'boule-mesa-escriba';
      const tingir = original => {
        const madeira = original.clone();
        madeira.color.multiply(new THREE.Color(0xe6b882));
        return madeira;
      };
      mesa.material = Array.isArray(mesa.material) ? mesa.material.map(tingir) : tingir(mesa.material);
    }
    scene.remove(mesaReserva);
  }).catch(e => console.warn('Mesa do escriba indisponível; mantida a reserva:', e.message));

  const cestoReserva = new Batch(), V = criarRef(cestoReserva, L.x, L.z, T.ry, T.y0);
  V.parte(new THREE.CylinderGeometry(.27, .21, .39, 14, 1, true), 0x9e7849, cx, .32, cz);
  V.col(cx, .12, cz, .21, .20, .035, ESCURO, 14);
  const malhaReserva = cestoReserva.mesh();
  malhaReserva.material.side = THREE.DoubleSide;
  malhaReserva.name = 'boule-cesto-reserva';
  scene.add(malhaReserva);
  carregarGLB('0ad/basket.glb').then(gl => {
    const cesto = gl.scene.clone(true);
    const caixa = new THREE.Box3().setFromObject(cesto), med = caixa.getCenter(new THREE.Vector3());
    const escala = .50 / caixa.getSize(new THREE.Vector3()).y;
    cesto.scale.setScalar(escala);
    cesto.position.set(wcx - med.x * escala, T.y0 + CHAO - caixa.min.y * escala, wcz - med.z * escala);
    cesto.name = 'boule-cesto-escriba';
    scene.add(cesto);
    scene.remove(malhaReserva);
  }).catch(e => console.warn('Cesto do escriba indisponível; mantida a reserva:', e.message));
}
