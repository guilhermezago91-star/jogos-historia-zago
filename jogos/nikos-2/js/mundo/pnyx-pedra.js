// Pnyx I, D-133. Cantaria local em unidades do jogo. As fiadas são uma hipótese visual.
import { Batch } from './geometria.js';
import { groundY, addCirc } from './colisao.js';
import { carregarGLBLocal } from '../motor/assets.js';
import { plantar } from './flora-corredor.js';
import { vaso } from './mercado.js';
import { D } from './planta.js';
import { segNearest } from '../util.js';

// Blocos com arestas gastas e juntas sombreadas. As faces internas ficam no núcleo.
export function cantaria(B, loc, rot) {
  let seed = 415;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cor = new THREE.Color(), normal = new THREE.Vector3(), lado = new THREE.Vector3();
  function face(a,b,c,d, k, luz=1) {
    normal.subVectors(b,a).cross(lado.subVectors(c,a)).normalize();
    for (const p of [a,b,c,a,c,d]) {
      B.p.push(p.x,p.y,p.z); B.n.push(normal.x,normal.y,normal.z);
      const t = k * ((p===a || p===b) ? luz : 1);
      B.c.push(cor.r*t,cor.g*t,cor.b*t);
    }
    B.tris+=2;
  }
  function pedra(v,u,y,w,h,d,hex,chanfro=.036) {
    const e=Math.min(chanfro,h*.22,w*.12,d*.15), tom=.87+rnd()*.18;
    cor.setHex(hex);
    const plano=(a,b,alt) => [[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>{
      const [x,z]=loc(u+j*b,v+i*a);
      return new THREE.Vector3(x,alt,z);
    });
    const pe=plano(w/2,d/2,y), borda=plano(w/2,d/2,y+h-e), cima=plano(w/2-e,d/2-e,y+h);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(pe[i],pe[j],borda[j],borda[i],tom,.73);
      face(borda[i],borda[j],cima[j],cima[i],tom*1.05);
    }
    face(...cima,tom);
  }
  function fiada(v,u,y,w,h,d,n,hex) {
    const [x,z]=loc(u,v);
    B.box(x,y+.006,z,w-.065,h-.022,d-.065,rot,0x655345);
    let a=v-w/2;
    for(let i=1;i<=n;i++){
      const b=v-w/2+w*i/n+(i===n?0:(rnd()-.5)*.28);
      pedra((a+b)/2,u,y,b-a-.014,h-.009,d,hex);
      a=b;
    }
  }
  return { pedra, fiada, rnd };
}

export function pedestal(B,L,y,rot) {
  // Objetos de abertura sobre uma pedra lateral. Não há altar permanente comprovado.
  const [x,z]=L(-2.69,.58);
  B.box(x,y,z,.93,.46,.72,rot,0x98856a);
  B.box(x,y+.46,z,1.04,.085,.79,rot,0xc5af88);
  const [jx,jz]=L(-2.92,.51), h=y+.547;
  B.parte(vaso(),0x9d4826,jx,h,jz,{ry:rot,sx:.82,sy:.86,sz:.82});
  for(const [a,r] of [[.018,.11],[.178,.165],[.225,.164],[.436,.102]]){
    B.parte(new THREE.TorusGeometry(r,.012,4,16),0x39271e,jx,h+a,jz,{rx:Math.PI/2});
  }
  B.parte(new THREE.TorusGeometry(.103,.018,5,12),0x73331e,jx-.12,h+.309,jz,{ry:rot});
  const [px,pz]=L(-2.47,.74);
  const prato=new THREE.LatheGeometry([[0,0],[.08,.006],[.18,.071],[.174,.086],[.076,.026],[0,.024]].map(([r,a])=>new THREE.Vector2(r,a)),16);
  B.parte(prato,0xa46829,px,h,pz);
  const [rx,rz]=L(-2.47,.39);
  B.parte(new THREE.CylinderGeometry(.135,.099,.147,12),0x946332,rx,h+.075,rz);
  for(let i=0;i<4;i++) B.parte(new THREE.TorusGeometry(.106+i*.01,.009,4,12),0xd3a35a,rx,h+.025+i*.039,rz,{rx:Math.PI/2});
  for(let i=0;i<9;i++){
    const a=i*2.4;
    B.parte(new THREE.OctahedronGeometry(.065),i%2?0x64713d:0x394925,rx+Math.sin(a)*.08,h+.16+.011*i,rz+Math.cos(a)*.07,{ry:a,sx:.43,sz:1.6,rx:.45});
  }
}

// Grão de calcário em coordenadas mundiais. Um único material para o conjunto.
export function acabamento(B) {
  const m=B.mesh(), g=m.geometry, pos=g.attributes.position, n=g.attributes.normal, uv=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(Math.abs(n.getY(i))>.72) uv.push(x*.47,z*.47);
    else uv.push((x*Math.sign(n.getZ(i))-z*Math.sign(n.getX(i)))*.4,y*.48);
  }
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const size=256, data=new Uint8Array(size*size*4);
  let s=415;
  for(let i=0;i<size*size;i++){
    s=s*16807%2147483647;
    const a=(i%size)*Math.PI/128,b=Math.floor(i/size)*Math.PI/128;
    const l=204+Math.sin(a*3+Math.sin(b*5))*6+Math.sin(a*7+b*9)*3+Math.sin(b*17+Math.sin(a*4))*3+(s/2147483647-.5)*62;
    data.set([l,l,l,255],i*4);
  }
  const tex=new THREE.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.generateMipmaps=true;
  tex.magFilter=THREE.LinearFilter; tex.minFilter=THREE.LinearMipmapLinearFilter; tex.needsUpdate=true;
  m.material.map=tex; m.name='Pnyx I • terraço e tribuna';
  return m;
}

export function bordas(scene,loc,rnd) {
  const rocha=new Batch(), olivas=[], ciprestes=[], mato=[];
  const vias=D.roads.filter(r=>['pnyx','longas','ligacao_pnyx'].includes(r.id));
  const livre=(x,z)=>vias.every(r=>r.points.slice(1).every((b,i)=>segNearest(x,z,...r.points[i],...b).d>3.4));
  const forma=new THREE.DodecahedronGeometry(1);
  // Só além da área ocupada ou abaixo do muro. Nada sobre os caminhos ou no campo de votação.
  for(const [u,v,t] of [[-9,-14,0],[-10,-3,1],[-9,2,0],[-8.8,7,1],[-7,14,0],[-3,18,1],[1,20,0],[5,-17,0],[7,-20,1],[6,29,1],[12,28,0],[14,-24,0],[2,-19,1],[23,19,1],[26,12,0],[28,3,1],[26,-11,0],[22,-19,1]]){
    const [x,z]=loc(u,v);
    if(!livre(x,z))continue;
    (t?ciprestes:olivas).push([x,z,.8+rnd()*.42,rnd()*6,groundY(x,z)-.17]);
    addCirc(x,z,.23,'pnyx-tronco');
    for(let i=0;i<7;i++){
      const [a,b]=loc(u+2*rnd()-1,v+4*rnd()-2);
      if(!livre(a,b))continue;
      if(i===1||i===4)mato.push([a,b,.6+rnd()*.7,rnd()*6,groundY(a,b)-.13]);
      else rocha.parte(forma,[0x9c8d79,0xc8bca5,0xa99c8a][i%3],a,groundY(a,b)-.095,b,{ry:rnd()*6,rx:rnd()*.28,sx:.35+rnd()*.9,sy:.16+rnd()*.43,sz:.38+rnd()*.62});
    }
  }
  const grupo=new THREE.Group(); grupo.name='Pnyx I • afloramentos e vegetação';
  grupo.add(acabamento(rocha)); scene.add(grupo);
  for(const [a,pts,alt,claro] of [['trees-olive',olivas,4.9,0x263119],['trees-mediterranean-cypress',ciprestes,6,0x36492a],['bushes-medit-scrub-01',mato,1.2,0x3d4922]]){
    if (!pts.length) continue;
    carregarGLBLocal('modelos/0ad/flora-'+a+'.glb').then(gl=>{
      const lote = new THREE.Group();
      plantar(lote,gl,pts,alt,claro);
      // Na r128 o teste de visibilidade usa a esfera da geometria, não a das instâncias.
      // Clone local para preservar os mesmos modelos usados nos outros bairros.
      const esfera = new THREE.Sphere().setFromPoints(pts.map(([x,z,,,y])=>new THREE.Vector3(x,y,z)));
      esfera.radius += alt*1.6;
      for (const im of lote.children) {
        im.geometry = im.geometry.clone();
        im.geometry.boundingSphere = esfera;
        im.frustumCulled = true;
      }
      grupo.add(lote);
    }).catch(e=>console.warn('Flora da Pnyx',e));
  }
  return grupo;
}
