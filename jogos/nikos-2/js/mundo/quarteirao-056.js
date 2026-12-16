import { Q056_EXPERIMENTAL } from '../config.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { addOBB, addPiso, OCLUSORES, removerColisores } from './colisao.js';
import { texturizarCasa } from './casas-textura.js';
import { Hg } from './planta.js';
import { prepararFachadas056 } from './fachadas-056.js';
import { prepararUsos056 } from './usos-056.js';
import { PISO_SALA, criarGente056, ativarGente056, atualizarGente056 } from './gente-056.js';

const PASTA = 'modelos/residencial/casas-v2/';
const TAG = 'q056';
const OPCOES = new URLSearchParams(location.search);
const MOSTRAR_FACHADAS = OPCOES.get('fachadas056') !== '02b';
const MOSTRAR_USOS = MOSTRAR_FACHADAS && OPCOES.get('uso056') !== '02c';
const MOSTRAR_GENTE = MOSTRAR_USOS && OPCOES.get('gente056') !== '02de';
const LIMITE = { x0: 29, x1: 57, z0: -28, z1: -6 };
const VIELA = { x0: 41.5, x1: 44.5 };
export const INICIO_056 = [43, -30.5, 0];

// O centro é o do envelope real. A frente dos GLBs V2 aponta para +Z local.
const CASAS = [
  ['P1', 'H01_A_Popular',      31.75,  -24.25, 180], // rua norte
  ['P2', 'H01_C_Popular',      37.05,  -24.25, 180], // rua norte
  ['R1', 'H04_C_Abastada',     35.25,  -13.175,  0], // rua sul
  ['C1', 'H06_A_Comerciante',  49.445, -24.30,  90], // rua leste
  ['M1', 'H03_A_Intermediaria',49.395, -16.50, -90], // viela
  ['A1', 'H05_B_Artesao',      48.43,   -9.20, -90]  // viela
];

export const Q056_ESTADO = { ativo: Q056_EXPERIMENTAL, pronto: false, falhou: false, casas: [] };

function cabeNaQuadra(caixa) {
  return !caixa.isEmpty() && caixa.min.x >= LIMITE.x0 && caixa.max.x <= LIMITE.x1 &&
    caixa.min.z >= LIMITE.z0 && caixa.max.z <= LIMITE.z1 &&
    (caixa.max.x <= VIELA.x0 || caixa.min.x >= VIELA.x1);
}

function sobrepoe(a, b) {
  return a.min.x < b.max.x && a.max.x > b.min.x && a.min.z < b.max.z && a.max.z > b.min.z;
}

async function prepararCasa([id, nome, x, z, graus]) {
  const glb = await carregarGLBLocal(PASTA + nome + '.glb');
  const modelo = glb.scene.clone(true);
  const casa = new THREE.Group();
  casa.name = id + ' ' + nome;
  casa.rotation.y = THREE.MathUtils.degToRad(graus);
  casa.add(modelo);

  // Compensa o pivô assimétrico de casas com soleira ou beiral saliente.
  const caixa = new THREE.Box3().setFromObject(casa);
  const centro = caixa.getCenter(new THREE.Vector3());
  casa.position.set(x - centro.x, 0, z - centro.z);
  caixa.translate(casa.position);
  if (!cabeNaQuadra(caixa)) {
    throw new Error(id + ' invade o perímetro ou a viela');
  }

  let baixa = Infinity, alta = -Infinity;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const h = Hg(THREE.MathUtils.lerp(caixa.min.x, caixa.max.x, i / 8),
                 THREE.MathUtils.lerp(caixa.min.z, caixa.max.z, j / 8));
    baixa = Math.min(baixa, h);
    alta = Math.max(alta, h);
  }
  casa.position.y = baixa - caixa.min.y;
  caixa.translate(new THREE.Vector3(0, casa.position.y, 0));

  const oclusores = [];
  for (const parte of modelo.children) {
    if (parte.name.startsWith('Vida')) parte.visible = false;
    if (/^(Alvenaria|Cobert|Pavimento)/.test(parte.name)) {
      parte.traverse(obj => { if (obj.isMesh) oclusores.push(obj); });
    }
  }
  corrigirMateriais(modelo);
  texturizarCasa(modelo);
  return { id, nome, casa, caixa, oclusores, graus, x, z, baixa, alta };
}

function caixaColisao(x0, x1, z0, z1) {
  addOBB((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, TAG);
}

function colisaoDaCasa(caixa, acesso) {
  const { min, max } = caixa;
  if (!acesso) {
    caixaColisao(min.x, max.x, min.z, max.z);
    return;
  }
  // Recorta somente o vão e o trecho visitável da sala da frente. A moradia permanece privada.
  const { x, z0, z1, lado, porta } = acesso;
  const [x0, x1] = lado === 'leste' ? [x, max.x] : [min.x, x];
  const [fundo0, fundo1] = lado === 'leste' ? [min.x, x] : [x, max.x];
  caixaColisao(fundo0, fundo1, min.z, max.z);
  caixaColisao(x0, x1, min.z, z0);
  caixaColisao(x0, x1, z1, max.z);
  // Da porta para dentro vale o piso da sala; vem antes porque o primeiro piso que contém o ponto prevalece.
  if (lado === 'leste') addPiso(x0, porta, z0, z1, PISO_SALA);
  else addPiso(porta, x1, z0, z1, PISO_SALA);
  addPiso(x0, x1, z0, z1, .045);
}

export async function construirQuarteirao056(scene, antigo) {
  if (!Q056_EXPERIMENTAL || !antigo) return false;
  Q056_ESTADO.antigo = antigo;
  const grupo = new THREE.Group();
  grupo.name = 'quarteirão experimental 056';
  const gente = MOSTRAR_GENTE ? criarGente056() : null;   // já aqui, para animarPessoas() encontrar as figuras
  try {
    const acabamento = MOSTRAR_FACHADAS ? prepararFachadas056().catch(erro => {
      console.warn('Q056: mantida a implantação aprovada sem as divisas e soleiras.', erro);
      return null;
    }) : null;
    const usosPendente = MOSTRAR_USOS ? prepararUsos056().catch(erro => {
      console.warn('Q056: mantida a arquitetura aprovada sem ambientação.', erro);
      return null;
    }) : null;
    const casas = await Promise.all(CASAS.map(prepararCasa));
    casas.forEach(({ id, casa, caixa }, i) => {
      if (casas.slice(0, i).some(outra => sobrepoe(caixa, outra.caixa))) {
        throw new Error(id + ' sobrepõe outra casa');
      }
      grupo.add(casa);
    });
    const oclusores = casas.flatMap(c => c.oclusores);

    const fachadas = await acabamento;
    if (fachadas) {
      if (fachadas.grupo.children.every(peca => cabeNaQuadra(new THREE.Box3().setFromObject(peca)))) {
        grupo.add(fachadas.grupo);
        oclusores.push(...fachadas.oclusores);
        for (const caixa of fachadas.caixas) {
          const centro = caixa.getCenter(new THREE.Vector3());
          const tamanho = caixa.getSize(new THREE.Vector3());
          addOBB(centro.x, centro.z, tamanho.x / 2, tamanho.z / 2, 0, TAG);
        }
        Q056_ESTADO.fachadas = fachadas;
      } else {
        console.warn('Q056: mantida a implantação aprovada porque o acabamento toca o limite ou a viela.');
      }
    }
    const usos = Q056_ESTADO.fachadas ? await usosPendente : null;
    const emUso = usos && usos.objetos.every(peca => cabeNaQuadra(peca.limites));
    for (const { id, caixa } of casas) {
      colisaoDaCasa(caixa, emUso ? usos.acessos.find(a => a.id === id) : null);
    }
    if (emUso) {
      for (const { min, max } of usos.solidos) caixaColisao(min.x, max.x, min.z, max.z);
      grupo.add(usos.grupo);
      Q056_ESTADO.usos = usos;
      if (gente) {
        ativarGente056(gente, grupo, TAG);
        Q056_ESTADO.gente = gente;
      }
    }
    scene.add(grupo);
    OCLUSORES.push(...oclusores);
    Q056_ESTADO.casas = casas;
    Q056_ESTADO.grupo = grupo;

    // Como no Q022, o prisma e seus obstáculos saem só com o conjunto pronto.
    removerColisores('block:block_056');
    for (const malha of antigo.children) {
      const indice = OCLUSORES.indexOf(malha);
      if (indice >= 0) OCLUSORES.splice(indice, 1);
    }
    scene.remove(antigo);
    Q056_ESTADO.pronto = true;
    return true;
  } catch (erro) {
    removerColisores(TAG);
    scene.remove(grupo);
    Q056_ESTADO.falhou = true;
    console.warn('Quarteirão experimental 056: mantido o prisma original.', erro);
    return false;
  }
}

export const atualizarQuarteirao056 = dt => atualizarGente056(Q056_ESTADO.gente, dt);
