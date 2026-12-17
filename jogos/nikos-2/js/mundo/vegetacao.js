// Geometrias das oliveiras e dos ciprestes do Nikos 1.0.
function mergeGeos(list){const pos=[],nor=[];list.forEach(([g,m])=>{const q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(m);
  pos.push(q.attributes.position.array);nor.push(q.attributes.normal.array);});
  const cat=a=>{let n=0;a.forEach(x=>n+=x.length);const r=new Float32Array(n);let k=0;a.forEach(x=>{r.set(x,k);k+=x.length;});return r;};
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(cat(pos),3));out.setAttribute('normal',new THREE.BufferAttribute(cat(nor),3));return out;}
// normais suaves (sem facetas) para geometrias sem índice
function smoothNormals(g){const q=g.attributes.position,n=q.count,acc=new Map(),key=i=>(Math.round(q.getX(i)*1e3))+','+(Math.round(q.getY(i)*1e3))+','+(Math.round(q.getZ(i)*1e3));
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),fn=new THREE.Vector3();
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,i+1);c.fromBufferAttribute(q,i+2);fn.subVectors(c,b).cross(a.clone().sub(b));
    for(let k=0;k<3;k++){const kk=key(i+k);const v=acc.get(kk)||new THREE.Vector3();v.add(fn);acc.set(kk,v);}}
  const nor=new Float32Array(n*3);for(let i=0;i<n;i++){const v=acc.get(key(i)).clone().normalize();nor[i*3]=v.x;nor[i*3+1]=v.y;nor[i*3+2]=v.z;}
  g.setAttribute('normal',new THREE.BufferAttribute(nor,3));return g;}
function bumpy(g,amp,f){const q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i);
  const n=1+amp*(Math.sin(x*f+y*1.3)*Math.cos(z*f*1.1-x*.7)+.5*Math.sin(y*f*2.1+z*1.9));q.setXYZ(i,x*n,y*n,z*n);}if(g.index)g.computeVertexNormals();else smoothNormals(g);return g;}
const _m4=(x,y,z,sx,sy,sz,rx=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,0,rz)),new THREE.Vector3(sx,sy,sz));
export const OLIVE_CROWN = mergeGeos([[bumpy(new THREE.IcosahedronGeometry(1,2),.16,3.1),_m4(0,3.1,0,1.9,1.05,1.7)],[bumpy(new THREE.IcosahedronGeometry(1,2),.18,2.7),_m4(1.2,2.7,.5,1.2,.8,1.1)],
  [bumpy(new THREE.IcosahedronGeometry(1,2),.18,3.3),_m4(-1.1,2.8,-.4,1.3,.85,1.2)],[bumpy(new THREE.IcosahedronGeometry(1,2),.2,2.9),_m4(.2,2.6,-1.1,1.1,.75,1.0)]]);
export const OLIVE_TRUNK = mergeGeos([[new THREE.CylinderGeometry(.16,.3,2.4,7),_m4(0,1.2,0,1,1,1,.12,.1)],[new THREE.CylinderGeometry(.09,.15,1.5,6),_m4(.45,2.3,.1,1,1,1,0,-.6)],[new THREE.CylinderGeometry(.08,.14,1.4,6),_m4(-.4,2.3,-.15,1,1,1,.2,.55)]]);
export const CYPRESS = (()=>{const pts=[[0,0],[.45,.25],[.7,1.2],[.72,2.6],[.6,4.2],[.4,5.6],[.16,6.8],[0,7.4]].map(([r,y])=>new THREE.Vector2(r,y));
  const g=new THREE.LatheGeometry(pts,14);return bumpy(g,.1,4.5);})();
