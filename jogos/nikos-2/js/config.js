// Configurações compartilhadas por vários módulos. Constantes de um sistema só ficam no próprio módulo.

export const ASSETS = '../nikos/';                       // D-004: assets da versão estável, somente leitura
// Erecteion em obras com as Cariátides, ligado por padrão desde 14/12/2026 (D-108). ?erecteion=antigo volta ao anterior, com a planta v1.7.
export const ERECTEION_NOVO = !/erecteion=antigo/.test(location.search);
// Muralhas Longas, estrada até o mar e saída do portão aberta (D-165). ?longas=nao volta à barreira e à planta v1.8.
export const LONGAS_NOVAS = new URLSearchParams(location.search).get('longas') !== 'nao';
// Aldeia ao norte (D-174), Clepsidra pela prancha C04 (D-175) e campo com cereais, curral e fim das estradas (D-176). ?aldeia=nao, ?clepsidra=antiga e ?campo=nao voltam ao que era.
export const ALDEIA_NOVA = new URLSearchParams(location.search).get('aldeia') !== 'nao';
export const CLEPSIDRA_NOVA = new URLSearchParams(location.search).get('clepsidra') !== 'antiga';
export const ODEAO_NOVO = new URLSearchParams(location.search).get('odeao') !== 'antigo';   // Odeão de Péricles pela prancha, com o salão aberto (D-180)
export const CAPELAS_NOVAS = new URLSearchParams(location.search).get('capelas') !== 'antigas';   // Pândemos, Ninfa, Dióscuros e rua dos Trípodes pelas pranchas (D-178, D-179)
export const CAMPO_NOVO = new URLSearchParams(location.search).get('campo') !== 'nao';
export const DATA_URL = ERECTEION_NOVO ? (LONGAS_NOVAS ? (ALDEIA_NOVA && CAMPO_NOVO ? 'data/planta-c-v2.0.json' : 'data/planta-c-v1.9.json') : 'data/planta-c-v1.8.json') : 'data/planta-c-v1.7.json';   // v2.0 = v1.9 + fim das estradas do norte, dos campos e do Liceu (D-174, D-176). v1.9 = v1.8 + Muralhas Longas, estrada do Pireu e costa (D-165). Planta C v1.8 (= v1.7 + lote maior do Erecteion, D-108; v1.7 = v1.6 + lote maior dos Propileus, D-103; v1.6 = v1.5 + Pnyx I, D-053; v1.5 = v1.4 + fosso e muro de proteção do Dípilo, D-050; v1.4 = v1.3 + lotes das casas do Cerâmico, D-048; v1.3 = v1.2 + Dípilo com pátio, D-033); o map-lab segue na v1.2
export const KEY_MISSAO = 'atenas-nikos2-modular-missao-v1'; // prefixo obrigatório atenas-nikos2- (D-005)

// O porto do Pireu faz parte do jogo. ?pireu=nao volta à praia vazia; ?pireu=blocos e ?pireu=amostra mostram as etapas do estudo.
export const PIREU = new URLSearchParams(location.search).get('pireu') || 'completo';
export const COMERCIO = PIREU === 'completo' && new URLSearchParams(location.search).get('comercio') !== 'nao';   // porto de comércio (D-177); ?comercio=nao volta ao porto anterior
export const TESTE = /teste/.test(location.hash);        // expõe window.__nikos2
export const RESIDENCIAL = !/semresidencial/.test(location.search);   // ?semresidencial: volta aos quarteirões 019, 065 e 067 como blocos simples (D-074)
export const BLOCOS_PILOTO = ['block_019', 'block_065', 'block_067'];
// Interiores 06/12/2026: casas revisadas (casas-v2, interiores percorríveis) e, no 019, as duas casas do 0 A.D. trocadas por casas da
// biblioteca nova nos mesmos lotes da Planta C. ?casasv1 volta às casas do Opus e às casas do 0 A.D.
export const RESID_V2 = RESIDENCIAL && !/casasv1/.test(location.search);   // pilotos residenciais (Cerâmico, Melite, Kydathenaion)
export const INICIO_PILOTO = (location.search.match(/inicio=(019|065|067)/) || [])[1] || null;   // ?inicio=019|065|067: Nikos começa na rua daquele quarteirão-piloto (D-074)
// Quarteirão experimental block_022 (06/12/2026, aguarda aprovação): ?quarteirao=novo mostra as casas novas; ?quarteirao=antigo, o bloco simples.
// Q022_PADRAO diz o que vale sem nada no endereço; 'novo' desde a aprovação da D-076 (06/12/2026); ?quarteirao=antigo volta ao bloco simples.
const Q022_PADRAO = 'novo';
export const Q022_NOVO = ((location.search.match(/quarteirao=(novo|antigo)/) || [])[1] || Q022_PADRAO) === 'novo';
// Quarteirão 056 (seis casas, loja, oficina e gente), aprovado pelo professor e ligado por padrão (D-123). ?urb056=0 volta ao bloco simples.
export const Q056_EXPERIMENTAL = new URLSearchParams(location.search).get('urb056') !== '0';
// Quarteirão 024 "Vida de bairro" (poço, casa da tecelã, pátio do escultor e gente), aprovado pelo professor (D-150). ?quarteirao024=antigo volta ao bloco simples.
export const Q024_NOVO = new URLSearchParams(location.search).get('quarteirao024') !== 'antigo';
// Carpintaria na praça das Oficinas (D-158), no lugar da casa de fachada do block_051. ?carpintaria=antiga volta à casa.
export const CARPINTARIA_NOVA = new URLSearchParams(location.search).get('carpintaria') !== 'antiga';
// Rotinas com a biblioteca de animações "Atenas Viva" (D-206): abastecimento, água, pão, oficina, escola e oferenda. ?atividades=antigas volta ao jeito anterior.
export const ATIVIDADES_AV = new URLSearchParams(location.search).get('atividades') !== 'antigas';
// Atenas Viva (D-207): acontecimentos encadeados e a casa de ensino
export const ACONTECIMENTOS = ATIVIDADES_AV && new URLSearchParams(location.search).get('acontecimentos') !== 'nao';
export const CASA_DE_ENSINO = ATIVIDADES_AV && new URLSearchParams(location.search).get('ensino') !== 'nao';
// Rios Erídano e Ilisso com água corrente, margens, plantas e pontes novas (D-166). ?rio=nao volta ao rio antigo.
export const RIO_NOVO = new URLSearchParams(location.search).get('rio') !== 'nao';
// Curtume na beira do Ilisso (D-159). ?curtume=nao deixa o campo como era.
export const CURTUME_NOVO = new URLSearchParams(location.search).get('curtume') !== 'nao';
// Pátio de cargas ao lado da estalagem (D-160). ?patio=nao deixa o campo como era.
export const PATIO_NOVO = new URLSearchParams(location.search).get('patio') !== 'nao';
// Cantaria fora do portão leste (D-161) e eira no campo de trigo (D-162). ?cantaria=nao e ?eira=nao deixam o campo como era.
export const CANTARIA_NOVA = new URLSearchParams(location.search).get('cantaria') !== 'nao';
export const EIRA_NOVA = new URLSearchParams(location.search).get('eira') !== 'nao';
// Necrópole e Demósion Sema pela prancha (D-171). ?necropole=nao volta à laje simples e à parcela sem túmulos.
export const NECROPOLE_NOVA = new URLSearchParams(location.search).get('necropole') !== 'nao';
// Sítio de família na parcela das fazendas (D-163), no lugar de duas casas simples. ?sitio=nao volta às casas.
export const SITIO_NOVO = new URLSearchParams(location.search).get('sitio') !== 'nao';
// Vinhas com lagar e casa do azeite ao lado do olival (D-164). ?vinhas=nao deixa os dois lugares como eram.
export const VINHAS_NOVAS = new URLSearchParams(location.search).get('vinhas') !== 'nao';
// Casas de bairro no lugar dos blocos simples (casas-bairro.js). Em teste, aguardando aprovação: só com ?casas=teste.
export const CASAS_BAIRRO = new URLSearchParams(location.search).get('casas') !== 'antigas';   // casas dos quarteirões (D-151); ?casas=antigas volta aos volumes simples
// Muralha da cidade com as peças do 0 A.D. do Nikos 1.0, aprovada pelo professor (D-122). ?muralha=antiga volta aos volumes simples.
export const MURALHA_NOVA = !/muralha=antiga/.test(location.search);
export const OLIVAL_NOVO = !/olival=antigo/.test(location.search);   // padrão desde 07/12/2026 (D-079): oliveiras do 0 A.D.; ?olival=antigo volta às antigas
// Montanha da Acrópole modelada no Blender (13/12/2026): estilo aprovado pelo professor, ligada por padrão em 14/12/2026 (D-102). ?montanha=antiga volta à encosta anterior.
export const MONTANHA_NOVA = !/montanha=antiga/.test(location.search);
// Propileus reconstruídos, tamanho maior escolhido pelo professor (D-103). ?propileu=antigo volta à representação anterior.
export const PROPILEU_NOVO = !/propileu=antigo/.test(location.search);
// Partenon aberto: Nikos entra andando (D-104, D-105). Ligado por padrão desde 14/12/2026; ?partenon=antigo volta ao anterior.
export const PARTENON_NOVO = !/partenon=antigo/.test(location.search);
// Esculturas do Partenon feitas com escaneamentos antigos (D-106, D-107). ?esculturas=antigas volta às figuras simples.
export const ESCULTURAS_NOVAS = !/esculturas=antigas/.test(location.search);
// Nikos com corpo, roupa e rosto modelados no Blender (D-130). ?nikos=antigo volta ao boneco anterior.
export const NIKOS_NOVO = !/[?&]nikos=antigo/.test(location.search);
// Pessoas e Nikos com corpos do MakeHuman e roupa grega (D-186). ?pessoas=antigas volta aos de antes.
export const PESSOAS_NOVAS = new URLSearchParams(location.search).get('pessoas') !== 'antigas';
// Configurações escolhidas no menu (D-132). Chave própria do Nikos 2.0.
export const KEY_CONFIG = 'nikos2-config-v1';
export function lerConfig() { try { return JSON.parse(localStorage.getItem(KEY_CONFIG)) || {}; } catch (e) { return {}; } }
export const BAIXO = /baixo/.test(location.search) || lerConfig().qualidade === 'leve';   // ?baixo ou "Leve" no menu: sem antialias, pixel ratio 1

// Movimento de Nikos (valores validados no map-lab, D-016 a D-018)
export const MOV = {
  ANDAR: 4.45, CORRER: 5.2, RECUAR: 2,  // trote no W, Shift acelera, S recua
  ARRANQUE: 18, FREIO: 26,    // u/s²: chega ao trote em ~0,25 s e para em ~0,17 s
  GIRO: 1.8,                  // rad/s
  RAIO: 0.55,                 // raio de colisão
  INCLINACAO_MAX: 0.78        // tan 38°: acima disso é escarpa
};
