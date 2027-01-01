// Atenas Viva (D-207): as 12 variantes de habitantes do catálogo do GPT. Cada uma é só uma receita de roupa e cores sobre os corpos
// que o jogo já tem (pessoas-novas.js), aplicada a pessoas que já existem. A aparência não diz quem é livre ou escravizado.
import { ATIVIDADES_AV } from '../config.js';
import { carregarGLBLocal } from '../motor/assets.js';

export const VARIANTES = {
  agricultor: { corpo: 'maduro', perfil: 'trabalhador', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_exomis', 'm_raspado', 'm_ombro', 'm_coxa', 'm_tronco', 'm_cinto_t', 'm_barba', 'm_pilos'], cores: { pele: 0xc79a74, cabelo: 0x2e2018, tunica: 0x99815e, manto: 0x756549, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  carregador: { corpo: 'maduro', perfil: 'trabalhador', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_exomis', 'm_raspado', 'm_ombro', 'm_coxa', 'm_tronco', 'm_cinto_t'], cores: { pele: 0xa97b57, cabelo: 0x463326, tunica: 0xb2a491, manto: 0x82735e, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  oleiro: { corpo: 'maduro', perfil: 'trabalhador', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_exomis', 'm_raspado', 'm_ombro', 'm_coxa', 'm_tronco', 'm_cinto_t', 'm_barba', 'm_pilos'], cores: { pele: 0xd2a682, cabelo: 0x26211c, tunica: 0xa66a4f, manto: 0x736344, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  carpinteiro: { corpo: 'maduro', perfil: 'trabalhador', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_exomis', 'm_cabelo', 'm_ombro', 'm_coxa', 'm_tronco', 'm_cinto_t', 'm_barba'], cores: { pele: 0x9c6c4a, cabelo: 0x2e2018, tunica: 0xb5b48a, manto: 0x82785c, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  mercador: { corpo: 'adultos', perfil: 'homem', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_quiton_m', 'm_cabelo', 'm_himation', 'm_sandalia'], cores: { pele: 0xb4865f, cabelo: 0x463326, tunica: 0xcfc1a0, manto: 0x8b593e, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  agua: { corpo: 'adultos', perfil: 'mulher', receita: ['f_pele', 'f_olhos', 'f_sobr', 'f_coque', 'f_vestido', 'f_cinto', 'f_sandalia', 'f_veu'], cores: { pele: 0xc79a74, cabelo: 0x2e2018, tunica: 0xb7a18b, manto: 0x778165, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  tece: { corpo: 'adultos', perfil: 'mulher', receita: ['f_pele', 'f_olhos', 'f_sobr', 'f_coque', 'f_vestido', 'f_cinto', 'f_rede'], cores: { pele: 0xa97b57, cabelo: 0x463326, tunica: 0xb5a27d, manto: 0x8f674c, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  pao: { corpo: 'adultos', perfil: 'mulher', receita: ['f_pele', 'f_olhos', 'f_sobr', 'f_coque', 'f_vestido', 'f_cinto', 'f_rede'], cores: { pele: 0xd2a682, cabelo: 0x26211c, tunica: 0xd7c49f, manto: 0x827962, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  marinheiro: { corpo: 'adultos', perfil: 'capa', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_curta', 'm_cabelo', 'm_coxa', 'm_cinto', 'm_clamide', 'm_fibula', 'm_sandalia'], cores: { pele: 0x9c6c4a, cabelo: 0x2e2018, tunica: 0xa38b67, manto: 0x727a7d, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  mestre: { corpo: 'velho', perfil: 'velho', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_quiton_m', 'm_ralo', 'm_rugas', 'm_barba', 'm_himation', 'm_sandalia'], cores: { pele: 0xb4865f, cabelo: 0x79746a, tunica: 0xd9c9ad, manto: 0x84674e, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  estudante: { corpo: 'crianca', perfil: 'criança', receita: ['m_pele', 'm_olhos', 'm_sobr', 'm_curta', 'm_cabelo', 'm_coxa', 'm_cinto', 'm_barra', 'm_colar', 'm_sandalia'], cores: { pele: 0xc79a74, cabelo: 0x2e2018, tunica: 0xcabfa4, manto: 0x82795e, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
  oferente: { corpo: 'velho', perfil: 'mulher', receita: ['f_pele', 'f_olhos', 'f_sobr', 'f_coque', 'f_vestido', 'f_cinto', 'f_sandalia', 'f_veu', 'f_rugas'], cores: { pele: 0xa97b57, cabelo: 0x79746a, tunica: 0xc7b79b, manto: 0x9a7658, couro: 0x6b4a2e, gorro: 0xac9168, fixo: 0xffffff, barra: 0xb99a68 } },
};

// antes de a pessoa ganhar o corpo (animarPessoas)
export function variar(f, id) { if (ATIVIDADES_AV && f) f.variante = VARIANTES[id]; return f; }

// acessório na mão ou no cinto, preso ao osso quando o corpo estiver pronto. osso: nome do esqueleto; d: deslocamento na pessoa (+x esquerda, +z frente)
const PENDENTES = [];
export function usar(f, nome, osso, d = [0, 0, 0], giro = [0, 0, 0]) { if (ATIVIDADES_AV && f) PENDENTES.push({ f, nome, osso, d, giro }); }
const pedidos = {}, _v = new THREE.Vector3();
const modelo = n => pedidos[n] || (pedidos[n] = carregarGLBLocal('modelos/jogo/objetos/AV-' + n + '.glb').then(g => g.scene).catch(e => { console.warn('Acessório ' + n + ':', e && e.message); return null; }));
export function atualizarAcessorios(P) {
  for (let i = PENDENTES.length - 1; i >= 0; i--) {
    const p = PENDENTES[i], f = p.f;
    if (!f.animado || !f.ossos || !f.ossos[p.osso] || Math.hypot(P.x - f.g.position.x, P.z - f.g.position.z) > 30) continue;
    PENDENTES.splice(i, 1);
    modelo(p.nome).then(src => {
      if (!src) return;
      const m = src.clone(true); m.name = 'acessório · ' + p.nome; f.g.updateWorldMatrix(true, true);
      f.g.worldToLocal(f.ossos[p.osso].getWorldPosition(_v));
      m.position.set(_v.x + p.d[0], _v.y + p.d[1], _v.z + p.d[2]); m.rotation.set(...p.giro); f.g.add(m); f.ossos[p.osso].attach(m); (f.acessorios || (f.acessorios = [])).push(m);
    });
  }
}
