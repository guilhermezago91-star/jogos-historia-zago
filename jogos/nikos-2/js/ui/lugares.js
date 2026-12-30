// Lugares descobertos por bairro e viagem rápida, na janela do mapa (D-189). Conta os cartões de lugar (agora-lugares.js) já lidos.
// Só dá para viajar a um bairro onde Nikos já pisou; a visita fica no salvamento, junto das atividades feitas ('bairro:…').
import { $ } from '../util.js';
import { P } from '../estado.js';
import { lugarEm } from './onde.js';
import { aviso } from './dialogo.js';
import { lido, feito, marcarFeito, quandoMudar } from '../sistemas/descobertas.js';

// chegada: ponto livre perto do coração do bairro
const BAIRROS = [
  { id: 'ceramico', nome: 'Cerâmico', chegada: [-121, -82] }, { id: 'agora', nome: 'Ágora', chegada: [-32, -49] },
  { id: 'bairros', nome: 'Bairros de Atenas', chegada: [16, -44] }, { id: 'acropole', nome: 'Acrópole', chegada: [17, 77] },
  { id: 'teatro', nome: 'Teatro e encosta sul', chegada: [75, 127] }, { id: 'pnyx', nome: 'Pnyx', chegada: [-98, 56] },
  { id: 'academia', nome: 'Academia', chegada: [-246, -190] }, { id: 'necropole', nome: 'Necrópole', chegada: [-218, -128] },
  { id: 'pireu', nome: 'Porto do Pireu', chegada: [-227, 193] }
];
const POR_AREA = { 'Cerâmico': 'ceramico', 'Ágora': 'agora', 'Acrópole': 'acropole', Pnyx: 'pnyx', Academia: 'academia', 'Necrópole': 'necropole', Pireu: 'pireu' };
export function bairroEm(x, z) {
  const l = lugarEm(x, z), id = POR_AREA[l.area] || POR_AREA[l.nome]; if (id) return id;
  if (z > 105 && x > 0) return 'teatro';
  return l.area === 'Atenas' || l.nome === 'Atenas' ? 'bairros' : null;
}

let cartoes = () => [], viajar = () => { }, bairroDe = new Map(), antes = -1, proxima = 0;
const conta = l => l.filter(c => lido(c.id)).length;
function doBairro(id) {
  return cartoes().filter(c => { if (!bairroDe.has(c.id)) bairroDe.set(c.id, bairroEm(c.x, c.z) || 'bairros'); return bairroDe.get(c.id) === id; });
}
export function ligarLugares(fnCartoes, fnViajar) {
  cartoes = fnCartoes; viajar = fnViajar;
  quandoMudar(() => {
    const n = conta(cartoes());
    // um cartão novo por vez: carregar um jogo salvo muda vários de uma vez e não avisa
    if (antes >= 0 && n === antes + 1) aviso('Lugares descobertos: ' + n + ' de ' + cartoes().length);
    antes = n; pintarConta();
  });
  antes = conta(cartoes()); pintarConta();
}
function pintarConta() { const t = conta(cartoes()) + ' de ' + cartoes().length; $('miniConta').textContent = t + ' lugares'; $('mpConta').textContent = 'Lugares descobertos: ' + t; }

// chamada a cada quadro; confere o bairro uma vez por segundo
export function atualizarVisita(t) {
  if (t < proxima && proxima - t < 2) return; proxima = t + 1;
  const id = !P.locked && $('inicio').hidden && bairroEm(P.x, P.z); if (id && !feito('bairro:' + id)) marcarFeito('bairro:' + id);
}

export function pintarLugares() {
  const el = $('mpLista'); el.replaceChildren(); pintarConta();
  for (const b of BAIRROS) {
    const lista = doBairro(b.id), foi = feito('bairro:' + b.id), linha = document.createElement('div'); linha.className = 'mp-bairro';
    const det = document.createElement(lista.length ? 'details' : 'div'), cab = document.createElement(lista.length ? 'summary' : 'div');
    const nome = document.createElement('b'), num = document.createElement('small'); nome.textContent = b.nome; num.textContent = lista.length ? conta(lista) + ' de ' + lista.length : foi ? 'visitado' : 'ainda não visitado';
    cab.append(nome, num); det.append(cab);
    if (lista.length) { const ul = document.createElement('ul'); for (const c of lista) { const li = document.createElement('li'); li.textContent = c.t; if (lido(c.id)) li.className = 'lido'; ul.append(li); } det.append(ul); }
    const ir = document.createElement('button'); ir.className = 'ghost'; ir.textContent = foi ? 'Ir ▸' : 'Vá a pé'; ir.disabled = !foi;
    ir.setAttribute('aria-label', foi ? 'Ir para ' + b.nome : b.nome + ': vá a pé na primeira vez'); ir.onclick = () => viajar(b.chegada);
    linha.append(det, ir); el.append(linha);
  }
}
