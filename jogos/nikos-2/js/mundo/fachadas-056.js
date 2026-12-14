import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { texturizarCasa } from './casas-textura.js';
import { Hg } from './planta.js';

const PASTA = 'modelos/residencial/pilotos/';

// Trechos curtos nas frestas. Os extremos entram ligeiramente nas paredes existentes.
const DIVISAS = [
  ['P1–P2, frente norte',        34.01, 34.79, -27.60, -27.24, 1.66],
  ['P1–R1, encontro oeste',      29.41, 29.79, -20.98, -19.72, 1.36],
  ['C1–M1, frente leste',        53.29, 53.71, -21.02, -20.29, 1.76],
  ['C1–M1, fundo junto à viela', 45.17, 45.57, -21.02, -20.29, 1.43],
  ['M1–A1, frente da viela',      45.26, 45.66, -12.72, -12.01, 1.52]
];

// Clona o nó do piloto e encaixa sua geometria no trecho. Os seis GLBs de casa não passam por aqui.
function encaixar(fonte, x0, x1, z0, z1, y0, y1) {
  const parte = fonte.clone(true);
  parte.position.set(0, 0, 0);
  const caixa = new THREE.Box3().setFromObject(parte);
  const tamanho = caixa.getSize(new THREE.Vector3());
  parte.scale.multiply(new THREE.Vector3((x1 - x0) / tamanho.x, (y1 - y0) / tamanho.y, (z1 - z0) / tamanho.z));
  const centro = caixa.getCenter(new THREE.Vector3());
  const nova = new THREE.Box3().setFromObject(parte);
  nova.getCenter(centro);
  parte.position.set((x0 + x1) / 2 - centro.x, y0 - nova.min.y, (z0 + z1) / 2 - centro.z);
  return parte;
}

export async function prepararFachadas056() {
  const [q019, q065] = await Promise.all([
    carregarGLBLocal(PASTA + 'implantacao-019.glb'),
    carregarGLBLocal(PASTA + 'implantacao-065.glb')
  ]);
  // O GLTFLoader sanitiza os nomes. Os prefixos identificam os nós da implantação original do piloto.
  const no = (gltf, inicio) => {
    const parte = gltf.scene.children.find(n => n.name.startsWith(inicio));
    if (!parte) throw new Error('Módulo residencial ausente: ' + inicio);
    return parte;
  };
  const adobe = no(q019, 'Muro_de_liga');
  const pedra = no(q019, 'Muro_de_liga' + 'ção_·_embasamento');
  const terra = no(q019, 'Pátio_de_secagem');
  const piso = no(q065, 'Terraço_inferior');

  const grupo = new THREE.Group();
  grupo.name = 'Q056 · divisas e soleiras';
  const oclusores = [];
  const caixas = DIVISAS.map(([nome, x0, x1, z0, z1, altura]) => {
    const y = Hg((x0 + x1) / 2, (z0 + z1) / 2);
    const muro = new THREE.Group();
    muro.name = nome;
    muro.add(encaixar(pedra, x0, x1, z0, z1, y - .03, y + .27));
    muro.add(encaixar(adobe, x0 + .025, x1 - .025, z0 + .02, z1 - .02, y + .27, y + altura));
    muro.traverse(obj => { if (obj.isMesh) oclusores.push(obj); });
    grupo.add(muro);
    return new THREE.Box3().setFromObject(muro);
  });

  const acessos = [
    ['C1 · laje diante da loja', piso, 53.38, 56.85, -24.62, -22.28, .035],
    ['A1 · terra batida diante da oficina', terra, 44.54, 45.56, -11.12, -8.96, .022]
  ];
  for (const [nome, fonte, x0, x1, z0, z1, altura] of acessos) {
    const y = Hg((x0 + x1) / 2, (z0 + z1) / 2);
    const soleira = encaixar(fonte, x0, x1, z0, z1, y - .035, y + altura);
    soleira.name = nome;
    grupo.add(soleira);
  }
  corrigirMateriais(grupo);
  texturizarCasa(grupo);
  return { grupo, caixas, oclusores };
}
