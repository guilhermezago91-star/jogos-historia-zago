// D-139. Corpos e cabeças em lote estático, voto instanciado com cotovelo articulado.
// D-209. O kit novo (assembleia-v3) traz em "_mao" o peso do antebraço que gesticula; o antigo (v2) não tem.
export function montarAssembleia(kit,scene,P,C,original){
 const T=THREE,cs=P.cidadaos,parts={},pal=[0xf3e7cf,0xc5ac83,0xdab991,0xe5d8bd,0xa89a80,0xaea490,0xc5c0ad,0xe3cfb2],mantos=[0x784435,0x42566c,0x88815b,0x965943,0xb89965,0xd2bf98,0x6b493e,0x555962],skins=[0xbf855e,0xa8754f,0xd1a178,0xb07f57,0xd39c70]
 kit.traverse(o=>{if(o.isMesh)parts[o.name]=o.geometry})
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
 // O giro original da votação fornece o ângulo por instância.
 // No referencial do cidadão, o ombro avança e o cotovelo estende.
 const armMat=mat.clone()
 const rests=new T.InstancedBufferAttribute(new Float32Array(cs.length),1)
 parts.Voto.setAttribute('repouso',rests)
 armMat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute float repouso;\n'+sh.vertexShader
   .replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    float cz=instanceMatrix[1].y, sz=instanceMatrix[0].y;
    float vote=clamp((3.141593-acos(clamp(cz,-1.,1.)))/2.941593,0.,1.);
    float upper=mix(2.79,.09,vote);
    float lower=mix(repouso,.025,vote);
    mat3 undo=mat3(cz,-sz,0.,sz,cz,0.,0.,0.,1.);
    float side=mix(-.035,-.19,vote);
    mat3 orient=undo*mat3(cos(side),sin(side),0.,-sin(side),cos(side),0.,0.,0.,1.);
    mat3 shoulder=orient*mat3(1.,0.,0.,0.,cos(upper),sin(upper),0.,-sin(upper),cos(upper));
    mat3 forearm=orient*mat3(1.,0.,0.,0.,cos(lower),sin(lower),0.,-sin(lower),cos(lower));
    float bend=smoothstep(.28,.36,position.y);
    objectNormal=mix(shoulder*objectNormal,forearm*objectNormal,bend);`)
   .replace('#include <begin_vertex>',`
    vec3 joint=vec3(0.,.285,0.);
    vec3 transformed=shoulder*joint+mix(shoulder*(position-joint),forearm*(position-joint),bend);`)
 }
 const arms=new T.InstancedMesh(parts.Voto,armMat,cs.length);arms.frustumCulled=false
 const contact=[],pos=[],color=[],norm=[],indices=[],ranges=[],hist=[],ids=new Set()
 let seed=415,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=a=>Math.floor(rand()*a)
 const armY=.671
 for(let [i,p] of cs.entries()){
  const sn=Math.sin(p.rot),co=Math.cos(p.rot)
  const adj=hist.filter(q=>Math.hypot(q.p.x-p.x,q.p.z-p.z)<1.55)
  function different(key,n){let v=pick(n);for(let j=0;j<n&&adj.some(q=>q[key]===v);j++)v=(v+1)%n;return v}
  const b=different('b',6),h=different('h',10),m=different('m',8),sk=pick(5)
  let t=pick(8)
  for(let j=0;j<8&&ids.has([b,h,m,t,sk].join());j++)t=(t+1)%8
  hist.push({p,b,h,m,t,sk});ids.add([b,h,m,t,sk].join())
  const skin=new T.Color(skins[sk]),cl=new T.Color(pal[t]),cloak=new T.Color(mantos[m]),turn=(rand()-.5)*.44
  arms.setColorAt(i,skin);rests.setX(i,[1.57,1.32,1.77,1.53,1.64,1.29][b])
  const across=(C.groundY(p.x+co*.16,p.z-sn*.16)-C.groundY(p.x-co*.16,p.z+sn*.16))/.32
  const slope=(C.groundY(p.x+sn*.55,p.z+co*.55)-p.y)/.55
  // Sombra de contato ajustada ao chão em cada canto
  for(const [x,z] of [[-.42,-.34],[-.42,.77],[.42,-.34],[.42,-.34],[-.42,.77],[.42,.77]]){
   const X=p.x+co*x+sn*z,Z=p.z+co*z-sn*x
   contact.push(X,C.groundY(X,Z)+.018,Z,(x+.42)/.84,(z+.34)/1.11)
  }
  const height=.925+rand()*.135;hist[i].altura=height;hist[i].partes=[]
  p.assento=height*armY
  const pair=[]
  for(const prefix of ['L','']){
   const start=indices.length
   for(const key of ['B'+b,'H'+h]){
    const head=key[0]==='H',g=parts[prefix+key],a=g.attributes,offset=pos.length/3
    if(!prefix && [4,5,8,9,11,12].includes(i))hist[i].partes.push({head,offset,total:a.position.count,angle:p.rot+(head?turn:0),peso:a._mao?.array});const angle=p.rot+(head?turn:0),u=Math.sin(angle),v=Math.cos(angle)
    for(let j=0;j<a.position.count;j++){
     let x=a.position.getX(j),y=a.position.getY(j),z=a.position.getZ(j)
     if(head){y+=.883*height;z+=.021}
     else {
      const delta=y<.10?C.groundY(p.x+v*x+u*z,p.z+v*z-u*x)-p.y:slope*z+across*x
      y=y*height+Math.max(0,1-Math.max(0,y-.095)/.53)*delta
     }
     pos.push(p.x+v*x+u*z,p.y+y,p.z+v*z-u*x)
     x=a.normal.getX(j);z=a.normal.getZ(j);norm.push(v*x+u*z,a.normal.getY(j),v*z-u*x)
     let r=a.color.getX(j),g0=a.color.getY(j),l=a.color.getZ(j)
     let dye=!head&&l>r*1.3?cloak:!head&&g0>r*.88?cl:r>.48&&g0/r>.64&&g0/r<.76?skin:null
     if(dye){let k=dye===skin?r/.76:dye===cl?r/.9:l/.54;color.push(dye.r*k,dye.g*k,dye.b*k)}else color.push(r,g0,l)
    }
    for(let k of g.index.array)indices.push(k+offset)
   }
   pair.push([start,indices.length])
  }
  ranges.push(pair)
 }
 const geo=new T.BufferGeometry()
 for(const [key,arr] of Object.entries({position:pos,normal:norm,color}))geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 const index=new T.BufferAttribute(new Uint32Array(indices.length),1);geo.setIndex(index)
 const crowd=new T.Mesh(geo,mat);crowd.frustumCulled=false;crowd.castShadow=true
 const shadeGeo=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(contact),5)
 shadeGeo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 shadeGeo.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
 const shade=new T.Mesh(shadeGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 pt;void main(){pt=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 pt;void main(){float a=1.-smoothstep(.08,.49,length(pt-vec2(.5,.43)));float b=1.-smoothstep(.02,.23,length(pt-vec2(.5,.76)));gl_FragColor=vec4(.16,.085,.04,.53*a+.30*b);}'
 }))
 crowd.name='Cidadãos sentados'; arms.name='Votação'; shade.name='Sombras da assembleia'
 scene.add(crowd,arms,shade);original.forEach(o=>scene.remove(o));P.bracos=arms;P.sujo=true
 let previous='';const centro=new T.Sphere(new T.Vector3(P.vaga[0],cs[0].y,P.vaga[1]),40)
 const vp=new T.Matrix4(),frustum=new T.Frustum(),sph=new T.Sphere(new T.Vector3(),1.12)
 function vista(camera){
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(vp)
  const visible=frustum.intersectsSphere(centro)
  crowd.visible=shade.visible=arms.visible=visible
  if(!visible)return 0
  const list=[]
  for(let [i,p] of cs.entries()){
   sph.center.set(p.x,p.y+.53,p.z)
   if(frustum.intersectsSphere(sph))list.push({i,d:camera.position.distanceToSquared(sph.center)})
  }
  list.sort((a,b)=>a.d-b.d)
  const choices=list.map(({i,d},j)=>i*2+Number(d<48&&j<22)).sort((a,b)=>a-b)
  const key=choices.join(',')
  if(key!==previous||!previous){
   previous=key;let n=0
   for(const code of choices){let [a,b]=ranges[code>>1][code%2];for(let j=a;j<b;j++)index.array[n++]=indices[j]}
   index.needsUpdate=true;geo.setDrawRange(0,n)
  }
  return list.length
 }
 const vertical=new T.Vector3(0,1,0),nova=!!parts.B0.attributes._mao
 // Preservar apenas os vértices das seis pessoas em detalhe.
 for(const cidadao of hist)for(const parte of cidadao.partes){
  const {offset,total}=parte
  parte.base=geo.attributes.position.array.slice(offset*3,(offset+total)*3)
 }
 function gesto(id,virada,aceno,mao,fala){
  const {p,altura,partes}=hist[id]
  const attr=geo.attributes.position
  for(const parte of partes){
   const {head,offset,total,angle,base,peso}=parte
   const eixoX=new T.Vector3(Math.cos(angle),0,-Math.sin(angle))
   const frente=new T.Vector3(Math.sin(angle),0,Math.cos(angle))
   const centro=new T.Vector3(p.x,p.y,p.z)
   const ponto=new T.Vector3()
   if(peso&&!parte.cotovelo){ // o cotovelo fica onde o peso do antebraço está pela metade
    const soma=new T.Vector3();let n=0
    for(let j=0;j<total;j++)if(peso[j]>.2&&peso[j]<.8){soma.add(ponto.fromArray(base,j*3));n++}
    parte.cotovelo=soma.divideScalar(n||1).sub(centro)
   }
   for(let j=offset;j<offset+total;j++){
    ponto.fromArray(base,(j-offset)*3).sub(centro)
    const x=ponto.dot(eixoX),z=ponto.dot(frente)
    if(head){
     const h=ponto.y-.883*altura
     if(Math.abs(h+.058)<(nova?.009:.006) && z>(nova?.05:.105) && Math.abs(x)<.025) ponto.y-=fala*.008
     ponto.y-=.80*altura
     ponto.applyAxisAngle(eixoX,aceno).applyAxisAngle(vertical,virada)
     ponto.y+=.80*altura
    }else if(peso){
     const w=peso[j-offset]
     if(w>0) ponto.sub(parte.cotovelo).applyAxisAngle(eixoX,-.75*mao*w).add(parte.cotovelo)
    }else if(x<-.045 && z>.13 && ponto.y>.32*altura && geo.attributes.color.getY(j)/geo.attributes.color.getX(j)<.78 && geo.attributes.color.getZ(j)<geo.attributes.color.getX(j)){
     const peso=T.MathUtils.smoothstep(z,.14,.43)*T.MathUtils.smoothstep(-x,.045,.11)
     ponto.y+=peso*mao*.145
     ponto.addScaledVector(frente,.055*peso*mao)
    }
    ponto.add(centro)
    attr.setXYZ(j,ponto.x,ponto.y,ponto.z)
   }
   attr.addUpdateRange?.(offset*3,total*3)
  }
  attr.needsUpdate=true
 }
 return {gesto,vista,arms,hist,unicos:ids.size,tri:ranges[0].map(([a,b])=>(b-a+parts.Voto.index.count)/3)}
}

