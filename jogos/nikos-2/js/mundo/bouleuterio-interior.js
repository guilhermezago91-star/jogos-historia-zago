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
// Sala de arquivos (prancha "Arquivos Públicos no Bouleutérion Ateniense", D-101): canto sudoeste da sala do Conselho.
// Em coordenadas locais ocupa x de -LIMITE a ARQ_X e z de FUNDO a ARQ_Z; a porta fica na parede ARQ_X.
const ARQ_X = -4.6, ARQ_Z = -3.1, PORTA_ARQ = -4.45, FUNDO_OESTE = -2.75;

export function montarSalaConselho(T, scene, criarRef, L) {
  pisoEPintura(T);
  const cadeiras = bancos(T);
  salaDeArquivos(T);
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
    const leste = larguraFundo / 2;                       // o banco do fundo para antes da porta do arquivo
    banco(T, (leste + FUNDO_OESTE) / 2, centroFundo, leste - FUNDO_OESTE, profundidade, y, false);
    const inicio = lado => lado < 0 ? ARQ_Z + .08 : zDentro;   // e o lateral sul começa depois da parede do arquivo
    for (const lado of [-1, 1]) {
      banco(T, lado * (xDentro + profundidade / 2), (inicio(lado) + zFrente) / 2, zFrente - inicio(lado), profundidade, y, true);
    }
    if (nivel === 0) {
      T.solid((xExt + FUNDO_OESTE) / 2, (zExt + zDentro) / 2, (xExt - FUNDO_OESTE) / 2, (zDentro - zExt) / 2, 'boule-banco-oeste');
      for (const lado of [-1, 1]) {
        T.solid(lado * (xDentro + xExt) / 2, (inicio(lado) + zFrente) / 2,
          (xExt - xDentro) / 2, (zFrente - inicio(lado)) / 2, 'boule-banco-lateral');
      }
    }
    const xAssento = xDentro + .10, zAssento = zDentro - .10, hAssento = y + .065;
    cadeiras.push([-2.45 + nivel * .29, zAssento, hAssento, 0], [2.65 - nivel * .3, zAssento, hAssento, 0]);
    cadeiras.push([-xAssento, -.97 + .88 * nivel, hAssento, Math.PI / 2],
      [xAssento, .93 - .92 * nivel, hAssento, -Math.PI / 2]);
  }
  return cadeiras;
}

/* ---------- sala de arquivos: rolos de papiro nas estantes, tabuinhas de cera, mesa do arquivista, arca e ânfora ---------- */
function salaDeArquivos(T) {
  const REBOCO_ARQ = 0xd9c6a0, PAPIRO = [0xe6d3a2, 0xd8bd85, 0xeedfb6], ALT = 2.7;
  const parede = (x, z, w, d, tag) => {
    T.box(x, CHAO, z, w, ALT, d, REBOCO_ARQ);
    T.box(x, CHAO, z, w + .02, .8, d + .02, VERMELHO);
    if (tag) T.solid(x, z, w / 2, d / 2, tag);
  };
  const a = PORTA_ARQ - .75, b = PORTA_ARQ + .75;
  parede(ARQ_X, (FUNDO + a) / 2, .15, a - FUNDO, 'boule-arquivo-parede');
  parede(ARQ_X, (b + ARQ_Z) / 2, .15, ARQ_Z - b, 'boule-arquivo-parede');
  parede((ARQ_X - LIMITE) / 2, ARQ_Z, ARQ_X + LIMITE + .15, .15, 'boule-arquivo-parede');
  T.box(ARQ_X, CHAO + 2.25, PORTA_ARQ, .15, ALT - 2.25, 1.5, REBOCO_ARQ);       // verga sobre a porta
  for (const z of [a, b]) T.box(ARQ_X, CHAO, z, .21, 2.25, .09, ESCURO);
  T.box(ARQ_X, CHAO + 2.2, PORTA_ARQ, .21, .11, 1.6, ESCURO);

  const rolo = new THREE.CylinderGeometry(.055, .055, .27, 9), miolo = new THREE.CylinderGeometry(.02, .02, .29, 6);
  const noX = [rolo.clone().rotateZ(Math.PI / 2), miolo.clone().rotateZ(Math.PI / 2)];
  const noZ = [rolo.clone().rotateX(Math.PI / 2), miolo.clone().rotateX(Math.PI / 2)];
  const estante = (x0, x1, z0, z1) => {
    const aoLongoX = x1 - x0 > z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, comp = aoLongoX ? x1 - x0 : z1 - z0;
    const geos = aoLongoX ? noZ : noX;
    for (const h of [.42, .92, 1.42, 1.92]) T.box(cx, CHAO + h, cz, x1 - x0, .045, z1 - z0, MADEIRAS[1]);
    for (const t of [0, .5, 1]) {
      const p = .03 + (comp - .06) * t - comp / 2;
      T.box(cx + (aoLongoX ? p : 0), CHAO, cz + (aoLongoX ? 0 : p), aoLongoX ? .06 : x1 - x0, 2.2, aoLongoX ? z1 - z0 : .06, ESCURO);
    }
    [.42, .92, 1.42, 1.92].forEach((h, andar) => {
      for (let i = 0, p = .12; p < comp - .1; i++, p += .13) {
        if (Math.abs(p - comp / 2) < .09 || (i * 7 + andar * 3) % 11 === 0) continue;   // falhas, para não parecer carimbado
        const px = aoLongoX ? x0 + p : cx, pz = aoLongoX ? cz : z0 + p, alto = (i + andar) % 4 === 0;
        T.parte(geos[0], PAPIRO[(i + andar) % 3], px, CHAO + h + .1, pz);
        T.parte(geos[1], ESCURO, px, CHAO + h + .1, pz);
        if (alto) { T.parte(geos[0], PAPIRO[(i + 1) % 3], px + (aoLongoX ? .06 : 0), CHAO + h + .2, pz + (aoLongoX ? 0 : .06)); }
      }
    });
    T.solid(cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 'boule-arquivo-estante');
  };
  estante(-LIMITE + .06, -5.05, FUNDO + .04, FUNDO + .36);                   // parede oeste
  estante(-LIMITE + .04, -LIMITE + .36, FUNDO + .42, ARQ_Z - .12);           // parede sul

  // mesa do arquivista junto da parede leste, com um rolo aberto, uma tabuinha e o tinteiro
  const mx = -5.55, mz = ARQ_Z - .33;
  T.box(mx, CHAO + .74, mz, 1.15, .07, .46, MADEIRAS[3]);
  for (const dx of [-.5, .5]) for (const dz of [-.17, .17]) T.box(mx + dx, CHAO, mz + dz, .07, .74, .07, ESCURO);
  T.box(mx - .18, CHAO + .81, mz, .46, .008, .3, PAPIRO[2]);
  for (const dx of [-.42, .06]) T.parte(noZ[0], PAPIRO[0], mx + dx, CHAO + .85, mz);
  T.box(mx + .34, CHAO + .81, mz, .24, .025, .18, ACABAMENTO);
  T.col(mx + .5, CHAO + .81, mz - .12, .03, .04, .07, 0x2a1c14, 8);
  T.solid(mx, mz, .58, .23, 'boule-arquivo-mesa');

  // tabuinhas de cera penduradas acima da mesa
  for (let i = 0; i < 4; i++) {
    const x = -6.05 + i * .34, y = CHAO + 1.45 + (i % 2) * .1, z = ARQ_Z - .1;
    T.box(x, y, z, .25, .34, .035, ACABAMENTO);
    T.box(x, y + .04, z - .022, .18, .26, .008, 0x4a3b2e);
    T.box(x, y + .34, z, .012, .1, .012, ESCURO);
  }
  // arca e ânfora
  T.box(-4.92, CHAO, ARQ_Z - .34, .46, .38, .4, ESCURO);
  T.box(-4.92, CHAO + .38, ARQ_Z - .34, .5, .08, .44, MADEIRAS[2]);
  T.solid(-4.92, ARQ_Z - .34, .25, .22, 'boule-arquivo-arca');
  T.col(-4.82, CHAO, FUNDO + .26, .19, .11, .34, 0xb0663c, 12);
  T.col(-4.82, CHAO + .34, FUNDO + .26, .09, .19, .22, 0xb0663c, 12);
  T.col(-4.82, CHAO + .56, FUNDO + .26, .06, .06, .14, 0xb0663c, 10);
  T.circ(-4.82, FUNDO + .26, .2, 'boule-arquivo-anfora');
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
