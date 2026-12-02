// Descobertas do passeio: cartões de lugar já lidos, conversas já ouvidas e perguntas de moradores já respondidas.
// Fica fora da missão (vale em qualquer etapa) e é gravado junto com ela, no mesmo salvamento (campo "desc", D-040).
// Começar a missão de novo apaga as descobertas; continuar as recupera.
const OBOLOS = 12;   // a bolsa de Nikos no começo do passeio (2 dracmas, como no original)
const DESC = { lugares: new Set(), conversas: new Set(), perguntas: {}, feitos: new Set(), obolos: OBOLOS, comprado: {}, vaso: null };   // feitos: atividades já feitas (sorteio, julgamento, oferenda...); obolos/comprado: a bolsa   // perguntas: id → true (acertou) / false (errou)
let aoMudar = () => { };
const ouvintes = [];

export function aoDescobrir(fn) { aoMudar = fn; }              // a missão passa a função de salvar
export function quandoMudar(fn) { ouvintes.push(fn); }         // marcadores e mapa redesenham
function mudou() { aoMudar(); ouvintes.forEach(f => f()); }

export const lido = id => DESC.lugares.has(id);
export const ouvida = id => DESC.conversas.has(id);
export const respondida = id => id in DESC.perguntas;

export function marcarLido(id) { if (lido(id)) return false; DESC.lugares.add(id); mudou(); return true; }
export function marcarOuvida(id) { if (ouvida(id)) return false; DESC.conversas.add(id); mudou(); return true; }
// vale a primeira resposta (como o placar das missões); responder de novo não muda o registro
export function marcarRespondida(id, acertou) { if (respondida(id)) return false; DESC.perguntas[id] = !!acertou; mudou(); return true; }

// atividades da ágora (agora-atividades.js): feito('jurado'), feito('zeus'), feito('assembleia' — a assembleia é na Pnyx, ainda não existe)...
export const feito = id => DESC.feitos.has(id);
export function desmarcarFeito(id) { if (!DESC.feitos.delete(id)) return false; mudou(); return true; }   // só para escolhas que mudam (o voto da assembleia)
export function marcarFeito(id) { if (feito(id)) return false; DESC.feitos.add(id); mudou(); return true; }
// bolsa: óbolos (6 óbolos = 1 dracma) e produtos comprados; cada produto só uma vez, como no original
export const obolos = () => DESC.obolos;
export const comprou = item => !!DESC.comprado[item];
export function comprar(item, preco) {
  if (comprou(item)) return 'ja'; if (DESC.obolos < preco) return 'falta';
  DESC.obolos -= preco; DESC.comprado[item] = true; mudou(); return 'ok';
}
// recompensa em óbolos (a oficina do Cerâmico paga o vaso)
export function receber(n) { DESC.obolos += n; mudou(); return DESC.obolos; }
export const produtos = () => Object.keys(DESC.comprado);

const FORMAS_VASO = ['Amphora_Tall', 'Vase_Wide', 'Bowl_1'];
const TECNICAS_VASO = ['negras', 'vermelhas'];
export const vasoDaOficina = () => DESC.vaso;
export function registrarVaso(forma, tecnica) {
  if (!FORMAS_VASO.includes(forma) || !TECNICAS_VASO.includes(tecnica)) return false;
  const paga = !feito('vaso');
  DESC.vaso = { forma, tecnica };
  DESC.feitos.add('vaso');
  if (paga) DESC.obolos += 3;
  mudou();
  return paga;
}

export function exportarDescobertas() { return { lugares: [...DESC.lugares], conversas: [...DESC.conversas], perguntas: { ...DESC.perguntas }, feitos: [...DESC.feitos], obolos: DESC.obolos, comprado: { ...DESC.comprado }, vaso: DESC.vaso && { ...DESC.vaso } }; }
export function importarDescobertas(d) {
  DESC.lugares = new Set(d && Array.isArray(d.lugares) ? d.lugares : []);
  DESC.conversas = new Set(d && Array.isArray(d.conversas) ? d.conversas : []);
  DESC.perguntas = d && d.perguntas && typeof d.perguntas === 'object' ? { ...d.perguntas } : {};
  DESC.feitos = new Set(d && Array.isArray(d.feitos) ? d.feitos : []);
  DESC.obolos = d && Number.isFinite(d.obolos) ? d.obolos : OBOLOS;
  DESC.comprado = d && d.comprado && typeof d.comprado === 'object' ? { ...d.comprado } : {};
  const v = d?.vaso;
  DESC.vaso = FORMAS_VASO.includes(v?.forma) && TECNICAS_VASO.includes(v?.tecnica) ? { forma: v.forma, tecnica: v.tecnica } : null;
  if (DESC.vaso) DESC.feitos.add('vaso');
  ouvintes.forEach(f => f());
}
