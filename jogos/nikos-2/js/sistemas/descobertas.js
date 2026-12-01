// Descobertas do passeio: cartões de lugar já lidos, conversas já ouvidas e perguntas de moradores já respondidas.
// Fica fora da missão (vale em qualquer etapa) e é gravado junto com ela, no mesmo salvamento (campo "desc", D-040).
// Começar a missão de novo apaga as descobertas; continuar as recupera.
const DESC = { lugares: new Set(), conversas: new Set(), perguntas: {} };   // perguntas: id → true (acertou) / false (errou)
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

export function exportarDescobertas() { return { lugares: [...DESC.lugares], conversas: [...DESC.conversas], perguntas: { ...DESC.perguntas } }; }
export function importarDescobertas(d) {
  DESC.lugares = new Set(d && Array.isArray(d.lugares) ? d.lugares : []);
  DESC.conversas = new Set(d && Array.isArray(d.conversas) ? d.conversas : []);
  DESC.perguntas = d && d.perguntas && typeof d.perguntas === 'object' ? { ...d.perguntas } : {};
  ouvintes.forEach(f => f());
}
