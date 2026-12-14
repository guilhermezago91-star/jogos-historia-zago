import { Q056_EXPERIMENTAL } from '../config.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { addOBB, OCLUSORES, removerColisores } from './colisao.js';
import { texturizarCasa } from './casas-textura.js';
import { Hg } from './planta.js';
import { prepararFachadas056 } from './fachadas-056.js';

const PASTA = 'modelos/residencial/casas-v2/';
const TAG = 'q056';
const MOSTRAR_FACHADAS = new URLSearchParams(location.search).get('fachadas056') !== '02b';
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

export async function construirQuarteirao056(scene, antigo) {
  if (!Q056_EXPERIMENTAL || !antigo) return false;
  Q056_ESTADO.antigo = antigo;
  const grupo = new THREE.Group();
  grupo.name = 'quarteirão experimental 056';
  try {
    const acabamento = MOSTRAR_FACHADAS ? prepararFachadas056().catch(erro => {
      console.warn('Q056: mantida a implantação aprovada sem as divisas e soleiras.', erro);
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
    for (const { x, z, caixa } of casas) {
      const { x: largura, z: fundo } = caixa.getSize(new THREE.Vector3());
      addOBB(x, z, largura / 2, fundo / 2, 0, TAG);
    }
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
