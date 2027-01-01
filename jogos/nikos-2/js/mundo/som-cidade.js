// Sons da cidade (D-207, fase 6 do Atenas Viva), com o módulo do GPT (som-atenas-viva.js). Os quatro sons gerados (mercado, água,
// saco de grãos e madeira) NÃO chegaram ao computador: a lista fica vazia e nada toca. Quando os arquivos existirem, pô-los em
// modelos/atenas-viva/audio/ e listar aqui como no CATALOGO-SONORO.json. O som do porto do Pireu continua como era.
import { criarSomAtenas } from './som-atenas-viva.js';

const CATALOGO = { base: 'modelos/atenas-viva/audio/', sons: [] };
export const som = criarSomAtenas({ catalogo: CATALOGO });
som.setZona('agora', { x: -22, z: -22 });   // sem efeito enquanto a lista estiver vazia
