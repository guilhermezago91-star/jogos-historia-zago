// Conversas das pessoas de um lugar (D-174): selo por cima da cabeça, virar-se para Nikos e voltar. Usado pela aldeia, pelo campo e pelo porto novo.
import { P } from '../estado.js';
import { registrarFonte } from '../sistemas/interacao.js';
import { criarSelo, selos as TODOS } from '../sistemas/marcadores.js';
import { ouvida } from '../sistemas/descobertas.js';
import { conversar } from '../missao/agora-conversas.js';

// K: estado do lugar ({ pronto, conversas: [] }); gente: { id: figura }; textos: { id: fala }
export function criarConversas(K, prefixo, textos) {
  const V = { falando: null };
  V.ligar = (scene, gente) => {
    for (const id in textos) {
      const f = gente[id], c = { id: prefixo + id, tipo: 'conversa', dados: textos[id], f, x: 0, z: 0, ponto: [0, 0] }; f.gesture = 2; K.conversas.push(c);
      const s = criarSelo(scene, 0, 0, 2.3, 'conversa', () => ouvida(c.id)); c.selo = TODOS.find(e => e.s === s);
    }
  };
  const virar = f => { if (f.fixo) return; f.antes = f.g.rotation.y; f.g.rotation.y = Math.atan2(P.x - f.x, P.z - f.z); V.falando = f; };
  registrarFonte(() => K.pronto ? K.conversas.filter(c => c.f.g.visible).map(c => ({ id: 'conversa:' + c.id, x: c.x, z: c.z, r: 2.3, texto: (ouvida(c.id) ? 'Conversar de novo: ' : 'Conversar: ') + c.dados.who, f: () => { virar(c.f); conversar(c); } })) : [], { prio: 1, vista: true });
  V.acompanhar = () => {
    if (V.falando && !P.locked) { V.falando.g.rotation.y = V.falando.antes; V.falando = null; }
    for (const c of K.conversas) {
      c.x = c.ponto[0] = c.f.x; c.z = c.ponto[1] = c.f.z; const e = c.selo, some = !c.f.g.visible; if (!e) continue;
      e.x = some ? 1e6 : c.f.x; e.z = c.f.z; e.s.position.set(c.f.x, c.f.g.position.y + 2.3, c.f.z); if (some) e.s.visible = false;
    }
  };
  return V;
}
