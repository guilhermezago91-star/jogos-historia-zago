import { nomePorto } from './pireu-mapa.js';
// "Onde estou": nome do lugar no alto da tela, sempre (pedido do professor, 13/12/2026, D-097).
// Ordem: prédio ou monumento em que Nikos está → via histórica em que pisa → região (Ágora, Cerâmico, Acrópole...).
import { $, pointInPoly, segNearest } from '../util.js';
import { D, LOC } from '../mundo/planta.js';
import { AGORA } from '../mundo/agora.js';
import { P } from '../estado.js';
import { ALDEIA_NOVA, CAMPO_NOVO } from '../config.js';

// vias com nome próprio; as outras ruas mostram só a região
const VIAS = { panatenaica: 'Via Panatenaica', sagrada: 'Via Sagrada', sagrada_interna: 'Via Sagrada', academia: 'Estrada da Academia', necropole: 'Caminho da Necrópole', longas: 'Caminho dos Muros Longos' };
const ZONAS = { agora: 'Ágora', pnyx: 'Pnyx', areopagus: 'Areópago', kerameikos: 'Cerâmico' };
const CAMPOS = { olival: 'Olival sagrado', vinhedo: 'Vinhas', trigal: 'Trigais', fazenda: 'Fazendas', necropole: 'Necrópole', bosque_academia: 'Academia', bosque_liceu: 'Liceu' };
const NOMES = { herms: 'Hermas', sacred_olive: 'Oliveira sagrada', demosion_sema: 'Demósion Sema', dionysus: 'Santuário de Dioniso', theatre: 'Teatro de Dionísio' };
const SEM_AVISO = new Set(['horos']);
// construções que não têm lote na Planta C (posições dos próprios módulos: D-060, D-080, D-087)
const EXTRAS = [['Strategeion', -82, -4, 10, 8], ['Casa da Moeda', 6.5, -11.5, 7, 9], ['Prisão', -77, 16, 10, 8],
  ['Taverna', -131, -67, 12, 10], ['Padaria e moinho', -199.17, -131.13, 12, 12], ['Estalagem', -152.58, -167.13, 12, 12], ['Banhos', -206.96, -147.84, 12, 12], ['Santuário de Asclépio', 55.5, 125.7, 22, 15.4]];

if (ALDEIA_NOVA) EXTRAS.push(['Santuário da estrada', -142, -228, 8.5, 10], ['Aldeia ao norte', -90, -214, 78, 58]);
if (CAMPO_NOVO) EXTRAS.push(['Curral', 163, -168, 21, 21]);

const limpo = nome => nome.replace(/\*+$/, '');

function predio(x, z) {
  for (const f of D.footprints) {
    if (SEM_AVISO.has(f.id)) continue;
    const l = LOC[f.id], p = AGORA.predios[f.id];
    const cx = p?.x ?? l?.x ?? f.x, cz = (p?.z ?? l?.z ?? f.z) + (f.dz || 0);   // dz: lote deslocado do ponto do lugar (Erecteion, D-108)
    if (cx === undefined) continue;
    const dentro = f.shape === 'circle' ? Math.hypot(x - cx, z - cz) < f.width / 2 + .6
      : Math.abs(x - cx) < f.width / 2 + .6 && Math.abs(z - cz) < f.depth / 2 + .6;
    if (dentro) return NOMES[f.id] || limpo(l?.name || f.id);
  }
  for (const [nome, cx, cz, w, d] of EXTRAS) if (Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2) return nome;
  return null;
}

function via(x, z) {
  for (const r of D.roads) {
    const nome = VIAS[r.id]; if (!nome) continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1];
      if (segNearest(x, z, a[0], a[1], b[0], b[1]).d < r.width / 2 + .4) return nome;
    }
  }
  return null;
}

function regiao(x, z) {
  const morro = D.terrain_hills.find(h => h.id === 'acropole');
  if (((x - morro.x) / morro.rx) ** 2 + ((z - morro.z) / morro.rz) ** 2 <= 1) return 'Acrópole';
  for (const zona of D.zones) if (ZONAS[zona.id] && pointInPoly(x, z, zona.polygon)) return ZONAS[zona.id];
  for (const t of D.rural_plots) if (CAMPOS[t.id] && Math.abs(x - t.x) < t.w / 2 && Math.abs(z - t.z) < t.h / 2) return CAMPOS[t.id];
  return pointInPoly(x, z, D.wall) ? 'Atenas' : 'Arredores de Atenas';
}

export function lugarEm(x, z) {
  const porto = D.long_walls && nomePorto(x,z);
  if (porto) return { nome: porto, area: porto === 'Pireu' ? '' : 'Pireu' };
  const nome0 = predio(x, z), area = nome0 === 'Hefesteion' ? 'Ágora' : regiao(x, z), nome = nome0 || via(x, z) || area;   // o templo fica na borda da Ágora
  return { nome, area: area === nome ? '' : area };
}

let atual = '';
export function atualizarOnde() {
  const el = $('onde');
  if (!$('inicio').hidden) { el.hidden = true; return; }
  const { nome, area } = lugarEm(P.x, P.z), chave = nome + '|' + area;
  el.hidden = false;
  if (chave === atual) return;
  atual = chave;
  $('ondeNome').textContent = nome;
  $('ondeArea').textContent = area;
}
