// Estudo de volumes. u acompanha a praia, v cresce para o interior.
import { PIREU } from '../config.js';
import { addCirc, addOBB, addPisoOBB, OCLUSORES } from './colisao.js';
import { carregarGLBLocal, corrigirMateriais } from '../motor/assets.js';
import { montarComercio, loteComercio } from './pireu-comercio.js';
const modo = PIREU;
export const porto = modo === 'blocos' || modo === 'amostra' || modo === 'completo';
const k = Math.SQRT1_2, giro = Math.PI / 4;
const ponto = (u,v) => [-252+k*(u+v),204+k*(u-v)];
const barreira = (u,v,w,l) => addOBB(...ponto(u,v),w/2,l/2,giro,'pireu');

export function montarPireu(pai) {
  const grupo = new THREE.Group();
  grupo.name = 'Pireu • volumes';
  pai.add(grupo);
  const materiais = new Map();
  function bloco(nome,u,v,y,w,l,h,cor,angulo=0,inclina=0) {
    if (!materiais.has(cor)) materiais.set(cor,new THREE.MeshLambertMaterial({color:cor}));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,l),materiais.get(cor));
    const [x,z] = ponto(u,v);
    m.position.set(x,y,z);
    m.rotation.set(inclina,-giro+angulo,0,'YXZ');
    m.name=nome;
    m.castShadow=m.receiveShadow=true;
    grupo.add(m);
    m.updateMatrixWorld(true);
    if(y>1) OCLUSORES.push(m);
    return m;
  }
  const telha=0xb45d3c, madeira=0x885334, cal=0xedd6ac;
  function predio(u,v,w,l,h,nome) {
    barreira(u,v,w,l);
    bloco(nome,u,v,h/2-.1,w-.2,l-.2,h+.2,cal);
    bloco('Cobertura',u,v,h+.13,w,l,.26,telha);
    bloco('Entrada',u,v-l/2,1.2,w*.28,.08,2.4,madeira);
  }
  for (const v of [38,49]) for (const u of [-18,-7,4]) predio(u,v,8,7,3.5,'Casa');
  predio(13,12,16,10,5,'Armazém');
  bloco('Praça',10,25,.015,16,12,.06,0xe3c591);
  addPisoOBB(...ponto(10,25),8,6,giro,.045);
  const reserva = [];
  for(const u of [-53,-43]) {
    const inicio = grupo.children.length;
    // Rampa de 1:14. A área de manobra fica reservada aos barcos.
    barreira(u,23,8,42);
    bloco('Rampa',u,23,1.37,7.6,41.98,.3,0xc29b71,0,Math.atan(1/14));
    for(const lado of [-1,1]) {
      for(let v=2.25;v<44;v+=4.15) bloco('Pilar',u+lado*3.78,v,3.6,.4,.4,7.2,madeira);
      bloco('Viga',u+lado*3.78,23,7,.4,42,.4,madeira);
      bloco('Telhado',u+lado*2,23,7.75,4.1,42,.24,telha).rotateZ(-lado*.25);
    }
    if (u === -53) reserva.push(...grupo.children.slice(inicio));
  }
  reserva.push(bloco('Cais',-10,-6,-.1,5,12,.44,0xb98550));
  bloco('Cais',-10,-16,-.1,5,8,.44,0xb98550);
  addPisoOBB(...ponto(-10,-10),2.5,10,giro,.12);
  for(const u of [-12.5,-7.5]) {
    barreira(u,-10,.16,20);
    for(let v=-1;v>=-19;v-=4) {
      const poste = bloco('Estaca',u+Math.sign(-10-u)*.2,v,-.48,.36,.36,1.95,madeira);
      if (v > -12) reserva.push(poste);
    }
  }
  barreira(-10,-20,5,.15);
  if (modo === 'amostra') {
    carregarGLBLocal('modelos/pireu/zea-cais.glb').then(gl => {
      const partes = ['Zea_Estrutura','Zea_Cobertura','Cais_Passarela'].map(nome => {
        const m = gl.scene.getObjectByName(nome).clone();
        const cais = nome === 'Cais_Passarela';
        const [x,z] = cais ? ponto(-10,-6) : ponto(-53,23);
        m.position.set(x,cais ? -1.4 : 0,z);
        m.rotation.y = -giro;
        corrigirMateriais(m);
        m.receiveShadow = m.castShadow = true;
        return m;
      });
      grupo.add(...partes);
      grupo.updateMatrixWorld(true);
      for (const m of reserva) {
        grupo.remove(m);
        const i = OCLUSORES.indexOf(m);
        if (i >= 0) OCLUSORES.splice(i,1);
        m.geometry.dispose();
      }
      OCLUSORES.push(partes[0],partes[1]);
    }).catch(e => console.warn('Pireu em blocos mantido',e));
  }
  function casco(nome,u,v,l,transversal,cor) {
    const ang=transversal?giro:-giro;
    const forma=new THREE.Shape();
    forma.moveTo(-3,-l*.32);
    forma.quadraticCurveTo(-3,-l*.45,0,-l/2);
    forma.quadraticCurveTo(3,-l*.45,3,-l*.32);
    forma.lineTo(3,l*.32); forma.lineTo(0,l/2); forma.lineTo(-3,l*.32); forma.closePath();
    const m=new THREE.Mesh(new THREE.ExtrudeGeometry(forma,{depth:2.1,bevelEnabled:false}),new THREE.MeshLambertMaterial({color:cor}));
    const [x,z]=ponto(u,v);
    m.rotation.set(-Math.PI/2,ang,0,'YXZ'); m.position.set(x,-.9,z);
    m.name=nome; grupo.add(m);
    bloco('Convés',u,v,1.21,5,l*.66,.12,0xd7ae78,transversal?2*giro:0);
    if(!transversal) {
      bloco('Mastro',u,v,5,.3,.3,8,madeira);
      bloco('Verga',u,v,8,5.8,.22,.22,madeira);
    } else for(const lado of [-1,1]) bloco('Borda',u,v+lado*2.8,1.42,.32,23,.45,0x883a26,2*giro);
  }
  casco('Mercante',-4,-13,22,false,0x80472a);
  casco('Trirreme',-12,-31,37,true,0x533326);
  if (modo === 'completo') completarPorto(grupo).catch(e => console.warn('Pireu em blocos mantido',e));
}
export function lotePorto(x,z) {
  const u=(x+z+48)*k, v=(x-z+456)*k;
  return porto && (loteComercio(u,v) || (Math.abs(u+48)<12 && v>0 && v<47)
    || (u>-25 && u<11 && v>31 && v<56)
    || (u>-1 && u<24 && v>4 && v<34));
}


// Muros dos quintais [u0, v0, u1, v1]: os mesmos de modelos/pireu/fonte/quintais.py; os vãos são os portões.
const F=34.75, T=41.25, G=45.75, U=55.75;
const MUROS=[[-25,F,-24.3,F],[-22.7,F,-22.1,F],[-25,F,-25,T],[-25,T,-22.1,T],
  [-2.9,F,-2.3,F],[-.7,F,-.1,F],[-2.9,T,-.1,T],[8.1,F,8.7,F],[10.3,F,11,F],[11,F,11,T],[8.1,T,11,T],
  [-25,G,-24.3,G],[-22.7,G,-22.1,G],[-25,G,-25,U],[-25,U,-14,U],[-14,52.6,-14,U],[-11,52.6,-11,U],[-11,U,11,U],[11,G,11,U],
  [-2.9,G,-2.3,G],[-.7,G,-.1,G],[8.1,G,8.7,G],[10.3,G,11,G]];
// troncos, poços e fornos
const VOLUMES=[[-1.5,38.6,.3],[-24.3,54.9,.3],[-1.4,50.6,.3],[-18.5,55,.55],[9.4,49,.65],[9.8,39.6,.62],[-4.6,54.4,.62]];
// Troca apenas depois de ler as duas bibliotecas. O piso e as barreiras
// do estudo continuam valendo, inclusive durante o carregamento.
const flutuantes = [];
export function ondasPireu(t) {
  flutuantes.forEach((m,i) => { m.position.y = -1.33 + .045*Math.sin(.81*t+i); });
}
async function completarPorto(grupo) {
  const [zea,bairro] = await Promise.all(['zea-cais','bairro-pireu'].map(
    nome => carregarGLBLocal('modelos/pireu/'+nome+'.glb')));
  const novos = [], camera = [], navios = [];
  function colocar(gl,nome,u,v,y=0,g=-giro,tamanho=1) {
    const m = gl.scene.getObjectByName(nome).clone();
    const [x,z] = ponto(u,v);
    m.position.set(x,y,z);
    m.rotation.y = g;
    m.scale.z = tamanho;
    corrigirMateriais(m);
    m.castShadow = m.receiveShadow = true;
    novos.push(m);
    if (!['Largo','Cais_Passarela','Ruas','Quintais'].includes(nome)) camera.push(m);
    return m;
  }
  for (const u of [-53,-43]) {
    colocar(zea,'Zea_Estrutura',u,23);
    colocar(zea,'Zea_Cobertura',u,23);
  }
  colocar(zea,'Cais_Passarela',-10,-6,-1.4);
  colocar(zea,'Cais_Passarela',-10,-16,-1.4,-giro,2/3);
  for (const [j,v] of [38,49].entries()) {
    [-18,-7,4].forEach((u,i) => colocar(bairro,'Casa'+((i+j)%3),u,v));
  }
  colocar(bairro,'Ruas',0,0);
  colocar(bairro,'Quintais',0,0);
  for (const [u0,v0,u1,v1] of MUROS) barreira((u0+u1)/2,(v0+v1)/2,Math.max(u1-u0,.3),Math.max(v1-v0,.3));
  for (const [u,v,r] of VOLUMES) addCirc(...ponto(u,v),r,'pireu');
  colocar(bairro,'Armazem',13,12);
  colocar(bairro,'Largo',10,25);
  colocar(bairro,'Bancas',10,25,.045);
  navios.push(colocar(bairro,'Mercante',-4,-13,-1.33),
              colocar(bairro,'Trirreme',-12,-31,-1.33,-3*giro));
  // trirreme guardada na rampa do primeiro abrigo: popa para a terra, acompanhando a inclinação de 1:14
  const guardada = colocar(bairro,'Trirreme_Guardada',-53,23,1.55,Math.PI-giro);
  guardada.rotation.order='YXZ'; guardada.rotation.x=-Math.atan(1/14);
  for (const antigo of [...grupo.children]) {
    const i=OCLUSORES.indexOf(antigo);
    if (i>=0) OCLUSORES.splice(i,1);
    grupo.remove(antigo);
    antigo.geometry.dispose();
  }
  grupo.add(...novos);
  grupo.updateMatrixWorld(true);
  OCLUSORES.push(...camera);
  flutuantes.push(...navios);
  for (const s of [-1,1]) {
    barreira(10+s*6.35,25,2.52,4.8);
    for (const v of [-1,-5,-9,-12-2/3,-15-1/3,-18]) {
      addCirc(...ponto(-10+s*2.27,v),.23,'pireu');
    }
  }
  grupo.name='Pireu • completo';
  await montarComercio(grupo.parent, zea, bairro);
}
