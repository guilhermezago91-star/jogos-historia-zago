import { carregarGLB, carregarGLBLocal, corrigirMateriais, fundirMalhas } from '../motor/assets.js';
import { CERAMICO } from './ceramico.js';

const LOJA = { id: 'C1', lado: 'leste', x: 51.64, z0: -24.54, z1: -22.35, porta: 53.58 };
const OFICINA = { id: 'A1', lado: 'oeste', x: 47.26, z0: -10.67, z1: -9.04, porta: 45.33 };
const MODELOS = {
  mesa: [true, 'modelos/0ad/props-table-rect.glb'],
  anfora: [false, 'gregos/classical-pottery-set.glb', 'Amphora_Lidded'],
  tigela: [false, 'gregos/classical-pottery-set.glb', 'Bowl_1'],
  vaso: [false, 'gregos/classical-pottery-set.glb', 'Vase_Wide'],
  cesto: [false, '0ad/basket.glb'],
  pithos: [false, 'lowpoly/pithos_jar.glb'],
  kylix: [false, 'lowpoly/kylix_cup.glb'],
  estilete: [false, 'gregos/ancient-greek-items-set.glb', 'Stylus'],
  banco: [false, 'lowpoly/marble_bench.glb']
};

export async function prepararUsos056() {
  const fontes = new Map(await Promise.all(Object.entries(MODELOS).map(async ([id, [local, url, nome]]) => {
    const glb = await (local ? carregarGLBLocal(url) : carregarGLB(url));
    const no = nome ? glb.scene.getObjectByName(nome) : glb.scene;
    if (!no) throw new Error('Peça ausente no acervo: ' + nome);
    corrigirMateriais(no);
    return [id, no];
  })));
  if (!CERAMICO.argila) throw new Error('A amostra de argila da olaria não foi montada');
  fontes.set('argila', CERAMICO.argila);

  const grupo = new THREE.Group();
  grupo.name = 'Q056 · loja, oficina e recuo';
  const objetos = [];
  const solidos = [];
  function colocar(nome, id, x, y, z, largura, altura, profundidade, giro = 0, solido = false) {
    const parte = fontes.get(id).clone(true);
    parte.position.set(0, 0, 0);
    const peca = new THREE.Group();
    peca.name = nome;
    const orientada = new THREE.Group();
    orientada.rotation.y = giro;
    orientada.add(parte);
    peca.add(orientada);
    const caixa = new THREE.Box3().setFromObject(peca);
    const tamanho = caixa.getSize(new THREE.Vector3());
    if (Math.min(tamanho.x, tamanho.y, tamanho.z) <= 0) throw new Error('Dimensão inválida: ' + nome);
    peca.scale.set(largura / tamanho.x, altura / tamanho.y, profundidade / tamanho.z);
    caixa.setFromObject(peca);
    const centro = caixa.getCenter(new THREE.Vector3());
    peca.position.set(x - centro.x, y - caixa.min.y, z - centro.z);
    grupo.add(peca);
    const limites = new THREE.Box3().setFromObject(peca);
    objetos.push({ nome, limites });
    if (solido) solidos.push(limites);
    return limites.max.y;
  }

  const giro = Math.PI / 2;
  const balcao = colocar('C1 · balcão de venda', 'mesa', 51.62, .045, -23.45, .63, .91, 1.78, giro, true);
  colocar('C1 · ânfora com tampa', 'anfora', 51.62, balcao, -24.00, .39, .52, .40, -.2);
  colocar('C1 · cesto de mercadoria', 'cesto', 51.63, balcao, -23.47, .44, .26, .43, .15);
  colocar('C1 · louça exposta', 'tigela', 51.61, balcao, -22.89, .34, .14, .36);
  colocar('C1 · vasilha de reserva', 'pithos', 53.64, .045, -22.06, .45, .64, .46, .3, true);
  colocar('C1 · vaso de venda', 'vaso', 51.78, .045, -22.21, .36, .57, .36, -.35);

  const bancada = colocar('A1 · bancada de acabamento', 'mesa', 47.26, .045, -9.83, .60, .87, 1.46, giro, true);
  colocar('A1 · argila em preparação', 'argila', 47.27, bancada, -10.10, .24, .15, .27);
  colocar('A1 · estilete para incisão', 'estilete', 47.06, bancada, -9.87, .30, .035, .055, -.08);
  colocar('A1 · tigela de trabalho', 'tigela', 47.30, bancada, -9.38, .32, .12, .33);
  colocar('A1 · taça acabada', 'kylix', 47.24, bancada, -10.38, .25, .13, .31, .1);
  colocar('A1 · talha de reserva', 'pithos', 46.66, .045, -10.92, .37, .58, .37, -.23, true);
  colocar('A1 · vaso acabado', 'vaso', 46.37, .045, -9.00, .28, .46, .28, .4);

  colocar('Recuo leste · banco de vizinhança', 'banco', 54.91, 0, -16.99, .56, .43, 1.40, giro, true);

  fundirMalhas(grupo);
  return { grupo, objetos, solidos, acessos: [LOJA, OFICINA] };
}
