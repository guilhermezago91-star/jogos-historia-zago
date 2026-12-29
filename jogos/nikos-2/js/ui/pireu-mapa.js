import { LONGAS_NOVAS, PIREU } from '../config.js';
import { lugarComercio, LOTES_COMERCIO } from '../mundo/pireu-comercio.js';
import { ALTAR_ARTEMIS } from '../mundo/pireu-vida.js';
import { COMERCIO } from '../config.js';

export const mostrarPorto = LONGAS_NOVAS && PIREU === 'completo';
const altares = new URLSearchParams(location.search).get('vida') !== 'nao';
export function nomePorto(x,z) {
  if (!mostrarPorto || x > -210 || z < 125) return '';
  const u=(x+z+48)*Math.SQRT1_2, v=(x-z+456)*Math.SQRT1_2;
  if (Math.abs(u+10)<3.5 && v>=-20 && v<3) return 'Cais de comércio';
  if (altares && Math.hypot(u-ALTAR_ARTEMIS[0],v-ALTAR_ARTEMIS[1])<2.6) return 'Altar de Ártemis';
  const novo = lugarComercio(u,v); if (novo) return novo;
  if (u < -60 || u > (COMERCIO ? 48 : 27) || v < -12 || v > 56 || u > 55-1.21*v+18) return '';
  if (altares && Math.hypot(u+25,v-6)<3.6) return 'Altar de Poseidon';
  if (u<-34 && v<47) return 'Abrigos de Zea';
  if (Math.abs(u-10)<8 && Math.abs(v-25)<6) return 'Praça do porto';
  if (Math.abs(u-13)<9 && Math.abs(v-12)<6) return 'Armazém';
  return 'Pireu';
}
export function marcarPorto(ctx,linha) {
  function lote(u,v,w,l,cor) {
    linha([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => {
      const i=u+a*w/2, j=v+b*l/2;
      return [-252+(i+j)*Math.SQRT1_2,204+(i-j)*Math.SQRT1_2];
    }));
    ctx.fillStyle=cor;
    ctx.fill();
  }
  for (const u of [-53,-43]) lote(u,23,8,42,'#823d2d');
  for (const v of [38,49]) for (const u of [-18,-7,4]) lote(u,v,8,7,'#fae6bc');
  lote(13,12,16,10,'#9b472b');
  lote(10,25,16,12,'#dfc090');
  lote(-10,-10,5,20,'#ffdf97');
  lote(-4,-13,6,22,'#563824');
  lote(-12,-31,37,6,'#563824');
  if (COMERCIO) for (const l of LOTES_COMERCIO) lote(...l);
}
