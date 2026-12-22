// D-087: coloca os GLBs da D-086 nas posições aprovadas da Planta C.
// Os arquivos medidas.json usam a planta do Blender: +Y local vira -Z no jogo.
import { P } from '../estado.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { CASAS_BAIRRO } from '../config.js';
import { VISITAS, abrirLote } from './casas-visita.js';
import { addCirc, addOBB, addPisoOBB, OCLUSORES } from './colisao.js';

const EDIFICIOS = [
  { id: 'padaria', pasta: 'padaria', arquivo: 'padaria-moinho', x: -199.1746103617395, z: -131.1325652322913, y: .015, rot: -2.775845352327449, rua: [-2, -7.9] },
  { id: 'estalagem', pasta: 'hospedaria', arquivo: 'hospedaria', x: -152.58366798431376, z: -167.12528514951484, y: -.06124724106338433, rot: -.8097835725701669, rua: [2.9, -26.5] },
  { id: 'banhos', pasta: 'banhos', arquivo: 'banhos', x: -206.95592575072624, z: -147.8421821952723, y: .015, rot: .36574730126234445, rua: [-2, -8.7] }
];

export const EDIFICIOS_CERAMICO = new Map();

async function lerMedidas(url) {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(url + ': HTTP ' + resposta.status);
  return resposta.json();
}

function transformacao(c) {
  const co = Math.cos(c.rot), si = Math.sin(c.rot);
  return {
    mundo(x, y) { return [c.x + x * co - y * si, c.z - x * si - y * co]; },
    local(x, z) { return [(x - c.x) * co - (z - c.z) * si, -(x - c.x) * si - (z - c.z) * co]; }
  };
}

function registrarGeometria(c, med) {
  const { mundo } = c;
  const { casca, escada } = med;
  const faixaSuperior = escada && [c.y + casca.piso_superior - .30, Infinity];
  const faixaTerrea = escada && [-Infinity, faixaSuperior[0] - .0001];
  const piso = (x0, y0, x1, y1, altura, minimo = -Infinity) => {
    const [x, z] = mundo((x0 + x1) / 2, (y0 + y1) / 2);
    addPisoOBB(x, z, (x1 - x0) / 2, (y1 - y0) / 2, -c.rot, c.y + altura, c.y + minimo);
  };
  const caixa = (x0, y0, x1, y1, nome, faixa) => {
    const [x, z] = mundo((x0 + x1) / 2, (y0 + y1) / 2);
    addOBB(x, z, (x1 - x0) / 2, (y1 - y0) / 2, -c.rot, c.id + ':' + nome, faixa);
  };
  function registrarItem(item, faixa) {
    const [x, z] = mundo(item.x, item.y);
    const tag = c.id + ':' + item.nome;
    if (item.tipo === 'circulo') {
      addCirc(x, z, item.r, tag, faixa);
    } else {
      addOBB(x, z, item.sx / 2, item.sy / 2, -c.rot - item.rot, tag, faixa);
    }
  }

  if (casca.externa) {
    const [largura, profundidade] = casca.externa;
    piso(-largura / 2, -profundidade / 2, largura / 2, profundidade / 2, casca.piso);
  }
  if (c.id === 'padaria') {
    const [ix, iy] = casca.interna.map(n => n / 2);
    const [ex, ey] = casca.externa.map(n => n / 2);
    caixa(-ex, iy, ex, ey, 'fundo');
    caixa(-ex, -ey, -ix, ey, 'parede oeste');
    caixa(ix, -ey, ex, ey, 'parede leste');
    caixa(-ex, -ey, casca.porta.x0, -iy, 'fachada oeste');
    caixa(casca.porta.x1, -ey, ex, -iy, 'fachada leste');
    const { pino, ponta } = med.alavanca;
    const [x, z] = mundo((pino[0] + ponta[0]) / 2, (pino[1] + ponta[1]) / 2);
    addOBB(x, z, Math.hypot(ponta[0] - pino[0], ponta[1] - pino[1]) / 2, .06,
      -c.rot - Math.atan2(ponta[1] - pino[1], ponta[0] - pino[0]), c.id + ':alavanca');
  }
  if (c.pasta === 'banhos') {
    // Disco do piso sob a sala curva, aproximado por faixas baixas dentro da parede.
    const raio = 3.85, cx = -2, cy = .6, faixas = 20;
    for (let i = 0; i < faixas; i++) {
      const y0 = -raio + 2 * raio * i / faixas, y1 = -raio + 2 * raio * (i + 1) / faixas;
      const x = Math.sqrt(raio * raio - ((y0 + y1) / 2) ** 2);
      piso(cx - x, cy + y0, cx + x, cy + y1, casca.piso);
    }
    piso(2.15, -3.4, 5.85, 4.6, casca.piso);
    piso(-2.6, -4.4, -1.4, -3.05, casca.piso);
    piso(1.65, -.66, 2.65, .66, casca.piso);
    piso(3.3, 4.35, 4.6, 5, casca.piso);
  }

  if (escada) {
    const { x0, x1, y0, y1, degraus, piso: passo } = escada;
    const espelho = (casca.piso_superior - casca.piso) / degraus;
    for (let i = 0; i < degraus; i++) {
      const altura = casca.piso + (i + 1) * espelho;
      piso(x0, y0 + i * passo, x1, y0 + (i + 1) * passo, altura, altura - .52);
    }
    const pisosSuperiores = [
      [-11.6, 3.9, 5.8, 7.6], [-11.6, -2, -7.9, 3.95],
      [-7.95, 2, 5.8, 3.95], [-7.95, -1.95, -6, 2], [x0, y1, 5.6, 2]
    ];
    for (const ret of pisosSuperiores) piso(...ret, casca.piso_superior, casca.piso_superior - .35);
    // Os corrimãos deixam uma pequena folga ao raio de caminhada, sem atravessar de lado.
    caixa(x0 - .20, y0 + .1, x0 - .06, y1, 'lado oeste da escada');
    caixa(x1 + .06, y0 + .1, x1 + .20, y1, 'lado leste da escada');
    for (const item of med.colisores.terreo) {
      if (item.nome !== 'escada' && item.nome !== 'esteio do patamar') registrarItem(item, faixaTerrea);
    }
    for (const item of med.colisores.superior) registrarItem(item, faixaSuperior);
  } else {
    for (const item of Array.isArray(med.colisores) ? med.colisores : med.colisores.terreo) registrarItem(item);
  }

  const noInterior = (x, y) => {
    if (!casca.externa) return Math.hypot(x + 2, y - .6) < 3.85 || x > 2 && x < 5.85 && y > -3.4 && y < 4.6;
    return Math.abs(x) < casca.externa[0] / 2 && Math.abs(y) < casca.externa[1] / 2;
  };
  return noInterior;
}

async function montar(scene, spec) {
  const base = 'modelos/' + spec.pasta + '/';
  const [glb, medidas] = await Promise.all([
    carregarGLBLocal(base + spec.arquivo + '.glb'),
    lerMedidas(base + 'fonte/medidas.json')
  ]);
  const construcao = corrigirMateriais(glb.scene.clone(true));
  construcao.position.set(spec.x, spec.y, spec.z);
  construcao.rotation.y = spec.rot;
  construcao.name = 'ceramico-' + spec.id;
  const coberturas = [], superior = [], oclusores = [];
  construcao.traverse(m => {
    if (!m.isMesh) return;
    let parte = m;
    while (parte !== construcao && !parte.userData.grupo_validacao) parte = parte.parent;
    const grupo = parte.userData.grupo_validacao;
    if (grupo === 'cobertura' || grupo === 'tecido') coberturas.push(m);
    if (grupo === 'pavimento_superior') superior.push(m);
    if (grupo === 'corpo' || grupo === 'cobertura' || grupo === 'pavimento_superior') {
      m.userData.residencial = true;
      oclusores.push(m);
    }
  });
  if (!coberturas.length || !oclusores.length || (medidas.escada && !superior.length)) {
    throw new Error('Grupos do modelo incompletos');
  }
  const c = { ...spec, ...transformacao(spec), construcao, coberturas, superior, medidas };
  if (spec.lote) abrirLote(spec.lote);
  c.noInterior = registrarGeometria(c, medidas);
  scene.add(construcao);
  construcao.updateMatrixWorld(true);
  OCLUSORES.push(...oclusores);
  EDIFICIOS_CERAMICO.set(c.id, c);
}

export function construirEdificiosCeramico(scene) {
  const v = CASAS_BAIRRO && VISITAS.find(q => q.id === 'v_banhos' && q.e);   // banhos do bairro, dentro do quarteirão 023
  if (v && !EDIFICIOS.some(e => e.id === 'banhos-bairro')) EDIFICIOS.push({ id: 'banhos-bairro', pasta: 'banhos', arquivo: 'banhos', x: v.x, z: v.z, y: v.cota + .015, rot: v.rot, rua: [-2, -8.7], lote: v });
  return Promise.all(EDIFICIOS.map(spec => montar(scene, spec).catch(e => console.warn('Edifício do Cerâmico não carregado (' + spec.id + '):', e.message))));
}

export function atualizarEdificiosCeramico() {
  let interior = false;
  for (const c of EDIFICIOS_CERAMICO.values()) {
    const [x, y] = c.local(P.x, P.z);
    const dentro = c.noInterior(x, y);
    for (const m of c.coberturas) m.visible = !dentro;
    const noAlto = P.y >= c.y + c.medidas.casca.piso_superior - .3;
    const e = c.medidas.escada;
    const naEscada = e && x >= e.x0 && x <= e.x1 && y >= e.y0 && y <= e.y1 && P.y > c.y + 1.4;
    for (const m of c.superior) m.visible = !dentro || noAlto || naEscada;
    if (dentro) interior = true;
  }
  return interior;
}

export function inicioEdificioCeramico(id) {
  const c = EDIFICIOS_CERAMICO.get(id);
  return c && [...c.mundo(...c.rua), c.rot + Math.PI];
}
