// Academia, lote «atletas» (D-070): dois lutadores na palestra e um discóbolo. Pessoas sem colisão (a palestra continua livre para andar),
// com a mesma convenção didática das túnicas curtas (a nudez atlética era a prática; ver NIKOS-ACADEMIA-415-REVISAO.md, seção 5).
// Luta (palē) e lançamento de disco: grau B (modalidades gregas conhecidas; a prática neste lugar não é demonstrada). Disco, quantidades e
// posições são composição didática (P).
import { ACADEMIA } from './academia.js';
import { groundY } from './colisao.js';
import { criarFigura } from '../personagens/figura.js';
import { registrarNpc } from '../personagens/npcs.js';
import { cortar } from '../missao/agora-conversas.js';

export const ATLETAS = { lutadores: [], discobolo: null, disco: null };

export function construirAtletas(scene) {
  const A = ACADEMIA.palestra; if (!A) return;
  // lutadores: dois rapazes de frente um para o outro no canto sudoeste da areia, inclinados, com os braços na pegada
  const cx = A.x - 3.2, cz = A.z + 2.6, sep = .62;
  [-1, 1].forEach((lado, k) => {
    const f = criarFigura({ tunic: [0xcfc0a0, 0xe4dac4][k], short: true, beard: false, hair: [0x3b2a1e, 0x5a4030][k] });
    const x = cx + lado * sep, z = cz;
    f.g.position.set(x, groundY(x, z), z); f.g.rotation.y = lado < 0 ? Math.PI / 2 : -Math.PI / 2; f.x = x; f.z = z; f.g.rotation.order = 'YXZ'; scene.add(f.g);
    f.tarefa = t => {
      const e = Math.sin(t * 1.7 + k * Math.PI), ofs = .14 * e;
      f.g.rotation.x = .28 + Math.abs(e) * .1; f.g.position.x = x - lado * ofs * .4;
      f.arms[0].rotation.x = -1.35 - e * .25 * lado; f.arms[1].rotation.x = -1.2 + e * .25 * lado;
      f.legs[0].rotation.x = -.3 - Math.abs(e) * .2; f.legs[1].rotation.x = .35 + e * .1;
    };
    registrarNpc(f); cortar(f); ATLETAS.lutadores.push(f);
  });
  // discóbolo: gira o braço, solta o disco, que voa em arco e cai na areia; some, e o rapaz pega outro
  const px = A.x - 1, pz = A.z + 6;                       // parte do lado sul da areia e lança para o norte, por cima da palestra
  const d = criarFigura({ tunic: 0xcfc0a0, short: true, beard: false, hair: 0x2f2218 });
  d.g.position.set(px, groundY(px, pz), pz); d.g.rotation.y = Math.PI; d.x = px; d.z = pz; scene.add(d.g);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .035, 18), new THREE.MeshLambertMaterial({ color: 0x7a5a3c }));
  disco.rotation.z = Math.PI / 2; disco.visible = false; scene.add(disco); ATLETAS.disco = disco;
  const T = 6.5, ALC = 7.5;                                  // período do ciclo (s); alcance do arremesso (u)
  d.tarefa = t => {
    const c = t % T;
    if (c < 3.2) {                                          // prepara: balança o corpo e segura o disco
      const w = Math.sin(c * 2.2) * .5;
      d.g.rotation.y = Math.PI - .7 + w * .5; d.arms[1].rotation.x = -.3 - Math.abs(w) * .5; d.arms[1].rotation.z = .9 + w * .3;
      disco.visible = true; disco.position.set(d.g.position.x + .28, d.g.position.y + 1.05, d.g.position.z - .15);
    } else if (c < 3.55) {                                  // giro e lançamento
      const q = (c - 3.2) / .35;
      d.g.rotation.y = Math.PI - .7 + q * 1.5; d.arms[1].rotation.x = -.3 - q * 1.9; d.arms[1].rotation.z = .9 - q * .5;
      disco.visible = true; disco.position.set(d.g.position.x + .3, d.g.position.y + 1.1 + q * .2, d.g.position.z - .3 - q * .3);
    } else if (c < 5.2) {                                   // voo em arco
      const q = (c - 3.55) / 1.65, y = d.g.position.y + 1.4 + 3.2 * 4 * q * (1 - q) - 1.35 * q;
      disco.visible = true; disco.position.set(d.g.position.x + .3 - q * 1.2, y, d.g.position.z - .3 - q * ALC);
      disco.rotation.y += .5; d.arms[1].rotation.x = -.6; d.arms[1].rotation.z = .5;
    } else if (c < 6.1) {                                   // disco caído na areia
      disco.visible = true; disco.position.set(d.g.position.x - .9, groundY(d.g.position.x - .9, d.g.position.z - ALC - .3) + .03, d.g.position.z - .3 - ALC);
      disco.rotation.x = Math.PI / 2; disco.rotation.y = 0; d.arms[1].rotation.x = -.1; d.arms[1].rotation.z = .1;
    } else { disco.visible = false; disco.rotation.set(0, 0, Math.PI / 2); d.arms[1].rotation.set(-.1, 0, .1); d.g.rotation.y = Math.PI; }
  };
  registrarNpc(d); cortar(d); ATLETAS.discobolo = d;
}

// o disco não é filho do discóbolo: some junto com ele quando Nikos se afasta (atualizarNpcs esconde o rapaz e para a tarefa)
export function atualizarAtletas() { if (ATLETAS.discobolo && ATLETAS.disco && !ATLETAS.discobolo.g.visible) ATLETAS.disco.visible = false; }
