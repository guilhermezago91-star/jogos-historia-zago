import json,struct,numpy as np
def ler(p):
    b=open(p,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l])
    o=20+l; bl=struct.unpack('<I',b[o:o+4])[0]; bin_=b[o+8:o+8+bl]; return j,bin_
NC={5126:('f',4),5123:('H',2),5125:('I',4),5121:('B',1)}
NT={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(j,bin_,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    t,s=NC[a['componentType']]; n=NT[a['type']]
    return np.frombuffer(bin_,dtype='<'+t,count=a['count']*n,offset=o).reshape(a['count'],n).astype(float)
# quats x,y,z,w
def qmul(a,b):
    x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2],-1)
def qinv(q): return q*np.array([-1,-1,-1,1])
def qrot(q,v):
    u=q[...,:3]; w=q[...,3:4]; t=2*np.cross(u,v); return v+w*t+np.cross(u,t)
def qaxis(ax,ang):
    ax=np.asarray(ax,float); ax=ax/np.linalg.norm(ax,axis=-1,keepdims=True); h=np.asarray(ang)[...,None]/2
    return np.concatenate([ax*np.sin(h),np.cos(h)],-1)
def qfromto(a,b):
    a=a/np.linalg.norm(a,axis=-1,keepdims=True); b=b/np.linalg.norm(b,axis=-1,keepdims=True)
    c=np.cross(a,b); d=np.sum(a*b,-1,keepdims=True); q=np.concatenate([c,1+d],-1); return q/np.linalg.norm(q,axis=-1,keepdims=True)
def qnorm(q): return q/np.linalg.norm(q,axis=-1,keepdims=True)
def slerp(a,b,t):
    d=np.sum(a*b); 
    if d<0: b=-b; d=-d
    if d>.9995: return qnorm(a+(b-a)*t)
    th=np.arccos(d); return (np.sin((1-t)*th)*a+np.sin(t*th)*b)/np.sin(th)
class Esq:
    def __init__(s,j,bin_):
        s.j=j; s.bin=bin_; s.N=j['nodes']; s.nome=[n.get('name','') for n in s.N]; s.idx={n:i for i,n in enumerate(s.nome)}
        s.par={}
        for i,n in enumerate(s.N):
            for c in n.get('children',[]): s.par[c]=i
        s.T=np.array([n.get('translation',[0,0,0]) for n in s.N],float); s.R=np.array([n.get('rotation',[0,0,0,1]) for n in s.N],float)
        s.ordem=[]; 
        def vis(i):
            s.ordem.append(i)
            for c in s.N[i].get('children',[]): vis(c)
        for r in [i for i in range(len(s.N)) if i not in s.par]: vis(r)
        s.clips={}
        for a in j.get('animations',[]):
            d={}
            for ch in a['channels']:
                sm=a['samplers'][ch['sampler']]; d[(ch['target']['node'],ch['target']['path'])]=(acc(j,bin_,sm['input'])[:,0],acc(j,bin_,sm['output']))
            s.clips[a['name']]=d
    def pose(s,clip,t):
        "local T,R arrays at time t (linear/slerp)"
        T=s.T.copy(); R=s.R.copy()
        for (n,p),(ti,v) in s.clips[clip].items():
            if p not in('translation','rotation'): continue
            t2=min(max(t,ti[0]),ti[-1]); k=np.searchsorted(ti,t2); k=min(max(k,1),len(ti)-1); u=(t2-ti[k-1])/max(ti[k]-ti[k-1],1e-9)
            if p=='translation': T[n]=v[k-1]*(1-u)+v[k]*u
            else: R[n]=slerp(v[k-1],v[k],u)
        return T,R
    def fk(s,T,R):
        WP=np.zeros((len(s.N),3)); WR=np.zeros((len(s.N),4))
        for i in s.ordem:
            if i in s.par: p=s.par[i]; WR[i]=qmul(WR[p],R[i]); WP[i]=WP[p]+qrot(WR[p],T[i])
            else: WR[i]=R[i]; WP[i]=T[i]
        return WP,WR
