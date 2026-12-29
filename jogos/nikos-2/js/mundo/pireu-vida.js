import { PIREU, COMERCIO } from '../config.js';
import { criarOficina } from './oficina.js';
import { groundY, addCirc, registrarCorpoMovel } from './colisao.js';
import { colocarNovo } from '../motor/novos-modelos.js';
import { criarVivoNoMundo } from './vivos-novos.js';
import { permitirCorte } from '../personagens/npcs.js';
import { P } from '../estado.js';
import { ambientePorto } from './pireu-som.js';

const arg = new URLSearchParams(location.search);
export const vida = PIREU === 'completo' && arg.get('vida') !== 'nao';
const giro = -Math.PI/4;
const O = criarOficina('pireu',-252,204,giro,0,0);
const ponto = O.mundo, gente = [], objetos = [];
let som, tempo = 0;
// com o porto de comércio (D-177), o altar de Ártemis fica diante do templo e a ronda passa na frente da colunata
export const ALTAR_ARTEMIS = COMERCIO ? [23.2,23.2] : [-2.5,28];
const LADO = COMERCIO ? -25.6 : -31;
function habitante(g,id,u,v,a,b,cor,op={},destino=null) {
  const f = O.pessoa({tunic:cor,...op},op.dress ? .94 : 1,id);
  O.por(f,u,v,a,b);
  f.g.position.y=groundY(f.x,f.z);
  if (destino) {
    f.rota=[[u,v],destino]; f.vel=1.05; f.espera=2.6; O.reiniciar(f);
  }
  g[id]=f;
  gente.push(f);
  registrarCorpoMovel(f,.24);
  return f;
}
function objeto(pai,nome,u,v,altura,raio,rot=giro) {
  const [x,z]=ponto(u,v);
  return colocarNovo(nome,pai,{x,z,y:groundY(x,z),rot}).then(o=>{
    if(!o) return;
    const b=new THREE.Box3().setFromObject(o),size=b.getSize(new THREE.Vector3());
    const escala=Math.min(altura/size.y,raio*2/Math.max(size.x,size.z));
    o.scale.setScalar(escala);
    o.position.y-=(b.min.y-groundY(x,z))*escala;
    if (['amphorae-rack','ancient_greek_jar','greek_jar','black-figure-amphora'].includes(nome)) cargaDistante(pai,nome,o,altura);
    else objetos.push(o);
    addCirc(x,z,raio,'pireu:carga');
  });
}
export function povoar(pai,g) {
  som=ambientePorto();
  habitante(g,'trigo',-8.55,-6,-10,-4,0xe9daa8,{beard:true,himation:0x245969});
  habitante(g,'carga',-3,4,-6,4,0xb85f3c,{short:true,skin:0xa66845});
  habitante(g,'oleo',14.1,25,10,24,0xeee0b7,{dress:true,veil:0xa3442c});
  habitante(g,'meteco',5.9,25,10,26,0xbccbbd,{beard:true,himation:0x34515c});
  habitante(g,'remo',-37,4,-35,2,0x476f76,{short:true,beard:true});
  habitante(g,'mar',-23,6,-25,6,0xd3b475,{short:true,cap:0x784229});
  habitante(g,'artemis',...(COMERCIO ? [23.2,25.4,23.2,23.2] : [-.5,28,-2.5,28]),0x62838a,{dress:true,veil:0xdfbd76});
  const carregador=habitante(g,'transporte',-5,2,11,2,0x977042,{short:true},[11,2]);
  colocarNovo('greek_jar',carregador.g,{y:.85,z:.35}).then(o=>{
    if(!o)return;
    const tam=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
    carregador.comVaso=true;
    o.scale.setScalar(.51/Math.max(tam.x,tam.y,tam.z));
  });
  habitante(g,'ajudante',-11.3,-16,-11.3,-3,0xdcc28b,{short:true},[-11.3,-3]);
  habitante(g,'cliente',8,21,8,30,0xd48645,{dress:true},[8,30]);
  habitante(g,'oleiro',12,30,12,22,0x69887d,{beard:true},[12,22]);
  habitante(g,'vizinha',-21,32,3,32,0x9c4941,{dress:true,veil:0xf4dfbe},[3,32]);
  habitante(g,'marujo',-34,8,-19,8,0xcd9f5e,{short:true},[-19,8]);
  habitante(g,'fregues',-5,6,-3,4,0xe8c77c,{beard:true,himation:0x984532});
  habitante(g,'conferente',15,5,12,4,0x5e7873,{beard:true});
  habitante(g,'compradora',13.7,22.2,14,25,0xf2dcac,{dress:true,veil:0x60776e});
  habitante(g,'pescador',-19,1,-18,4,0x396379,{short:true,cap:0xc19b68});
  habitante(g,'ajudanteBarco',-16.7,2.7,-19,1,0xd6b178,{short:true});
  habitante(g,'comprador',6.9,26.4,5.9,25,0x803d23,{beard:true});
  habitante(g,'vendedor',-1.7,3.6,1.5,3.6,0xc49758,{short:true},[1.5,3.6]);
  for(const [u,v,a,b] of [[-38,1,-34,4],[-48.2,4,-48,0],[1,8,-3,4]]) {
    criarVivoNoMundo(pai,'greek-hoplite',...ponto(u,v),{s:.8,olhar:ponto(a,b),colisor:.38,tag:'guarda-pireu'});
  }
  criarVivoNoMundo(pai,'greek-hoplite',...ponto(LADO,13),{s:.8,rota:[ponto(LADO,13),ponto(LADO,28)],vel:1.05,tag:'patrulha-pireu'}).then(v=>{if(v)registrarCorpoMovel(v,.33);});
  for(const [u,v] of [[-25,6],ALTAR_ARTEMIS]) {
    objeto(pai,'marble-altar',u,v,1.14,.94);
    objeto(pai,'bell-krater',u+1.36,v,.61,.36);
    objeto(pai,'bronze-brazier',u-1.43,v,.84,.43);
  }
  for (const [u,v] of [[-15,3],[-15,5.8],[6,5],[9,5],[18,5],[22.8,12],[21,21],[-17,13]]) {
    objeto(pai,'amphorae-rack',u,v,1.44,1.05);
  }
  for (const [u,v] of [[-6,6],[3,5],[23,9],[20,26],[-18,4],[-14,11]]) {
    objeto(pai,'ancient_greek_jar',u,v,1.15,.53);
    objeto(pai,'greek_jar',u+.94,v+.26,.78,.36);
    objeto(pai,'black-figure-amphora',u+.2,v+.91,.73,.36);
  }
}
export function animarPorto(dt,fase,falando) {
  if(!som)return;
  const noite=fase==='noite';
  som(dt,Math.hypot(P.x+248,P.z-186),noite,P.locked);
  tempo+=dt;
  atualizarCarga();
  for (const o of objetos) o.visible=Math.hypot(P.x-o.position.x,P.z-o.position.z)<56;
  for(const f of gente) {
    const dist=Math.hypot(f.x-P.x,f.z-P.z);
    f.g.visible=f===falando||(!noite && dist<46);
    if(!f.g.visible)continue;
    f.acum=(f.acum||0)+dt;
    if(dist>23 && f.acum<.14)continue;
    const passo=Math.min(.2,f.acum); f.acum=0;
    const v=f.rota && f!==falando ? O.andar(f,passo) : 0;
    f.g.position.y=groundY(f.x,f.z);
    if(f!==falando)f.gesture=!f.rota && Math.sin(tempo*1.35+f.x)>.32 ? 2 : 0;
    f.anim(passo,v);
    if (f.comVaso) f.arms.forEach((a,i) => { a.rotation.x=-.79; a.rotation.z=i ? -.10 : .10; });
    permitirCorte(f);
  }
}
// À distância, todos os vasos passam a duas malhas instanciadas.
// O desenho próximo continua sendo o acervo original do jogo.
const cargas = [];
let lote, suportes;
function vasoLeve() {
  const perfil = [[.135,0],[.145,.07],[.105,.12],[.262,.49],[.27,.69],[.12,.82],[.11,.94],[.15,.95],[.15,1],[.08,1],[.08,.91]].map(([r,y])=>new THREE.Vector2(r,y));
  const partes=[new THREE.LatheGeometry(perfil,9).toNonIndexed()];
  for(const lado of [-1,1]) {
    const alca=new THREE.TorusGeometry(.124,.026,4,9).toNonIndexed();
    alca.scale(.74,1,1).translate(lado*.19,.8,0);
    partes.push(alca);
  }
  const geo=new THREE.BufferGeometry();
  for(const attr of ['position','normal']) {
    const dados=partes.flatMap(p=>Array.from(p.attributes[attr].array));
    geo.setAttribute(attr,new THREE.Float32BufferAttribute(dados,3));
  }
  return geo;
}
function cargaDistante(pai,nome,o,altura) {
  if (!lote) {

    lote=new THREE.InstancedMesh(vasoLeve(),new THREE.MeshLambertMaterial({color:0xc06b3c}),64);
    lote.name='Vasos distantes'; lote.count=0; lote.frustumCulled=false;
    suportes=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial({color:0x68432d}),64);
    suportes.count=0; suportes.frustumCulled=false;
    pai.add(lote,suportes);
  }
  const matrizes=[], tabuas=[];
  const rack=nome==='amphorae-rack';
  const base=new THREE.Matrix4().makeRotationY(giro).setPosition(o.position);
  function local(x,y,z,w,h,l) {
    return base.clone().multiply(new THREE.Matrix4().makeScale(w,h,l).setPosition(x,y,z));
  }
  for(const x of rack?[-.5,0,.5]:[0]) {
    const h=rack ? .92 : altura;
    matrizes.push(local(x,rack ? .12 : 0,0,h*.9,h,h*.9));
  }
  if(rack) {
    for(const s of [-1,1]){
      tabuas.push(local(s*.78,.6,0,.09,1.2,.39));
      tabuas.push(local(0,.5,s*.22,1.64,.09,.06));
    }
    tabuas.push(local(0,.08,0,1.64,.1,.5));
  }
  cargas.push({o,matrizes,tabuas});
}
function atualizarCarga() {
  if(!lote)return;
  let n=0,t=0;
  for(const {o,matrizes,tabuas} of cargas) {
    const d=Math.hypot(P.x-o.position.x,P.z-o.position.z);
    o.visible=d<(o.visible ? 16 : 14);
    if(!o.visible && d<62) {
      for(const m of matrizes) lote.setMatrixAt(n++,m);
      for(const m of tabuas) suportes.setMatrixAt(t++,m);
    }
  }
  for (const [grupo,total] of [[lote,n],[suportes,t]]) {
    grupo.count=total;
    grupo.visible=total>0;
    grupo.instanceMatrix.needsUpdate=true;
  }
}
