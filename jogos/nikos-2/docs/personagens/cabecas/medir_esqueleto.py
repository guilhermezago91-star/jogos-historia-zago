# Mede o esqueleto do corpo animado. Rodar: python medir_esqueleto.py esqueleto.npz <caminho de UAL1_leve.glb>
import json,struct,numpy as np,sys
b=open(sys.argv[2],"rb").read()
n=struct.unpack("<I",b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
print(J.get("extensionsUsed"),[ (m["name"],[p["attributes"] for p in m["primitives"]]) for m in J["meshes"]])
def acc(i):
    a=J["accessors"][i]; v=J["bufferViews"][a["bufferView"]]; t={5121:"u1",5123:"<u2",5125:"<u4",5126:"<f4",5122:"<i2",5120:"i1"}[a["componentType"]]; k={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}[a["type"]]
    o=v.get("byteOffset",0)+a.get("byteOffset",0); sz=np.dtype(t).itemsize*k; st=v.get("byteStride",sz)
    return np.array([np.frombuffer(B,t,k,o+q*st) for q in range(a["count"])])
def M(nd):
    if "matrix" in nd: return np.array(nd["matrix"]).reshape(4,4).T
    x,y,z,w=nd.get("rotation",[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    m=np.eye(4); m[:3,:3]=R*np.array(nd.get("scale",[1,1,1])); m[:3,3]=nd.get("translation",[0,0,0]); return m
W={}
def rec(i,P):
    W[i]=P@M(J["nodes"][i]); [rec(c,W[i]) for c in J["nodes"][i].get("children",[])]
[rec(r,np.eye(4)) for r in J["scenes"][0]["nodes"]]
sk=J["skins"][0]; ibm=acc(sk["inverseBindMatrices"]).reshape(-1,4,4).transpose(0,2,1)
nm=[J["nodes"][j]["name"] for j in sk["joints"]]; bind=[np.linalg.inv(x)[:3,3] for x in ibm]
for a,j,p in zip(nm,sk["joints"],bind): print(a,np.round(p,3),"" if np.allclose(W[j][:3,3],p,atol=2e-3) else "cena "+str(np.round(W[j][:3,3],3)))
P=[];JJ=[];WW=[]
for i,nd in enumerate(J["nodes"]):
    if "mesh" in nd:
        print("no malha",nd["name"],np.round(W[i],3).tolist())
        for p in J["meshes"][nd["mesh"]]["primitives"]: a=p["attributes"]; P.append(acc(a["POSITION"]).astype(float));JJ.append(acc(a["JOINTS_0"]));w=acc(a["WEIGHTS_0"]).astype(float);WW.append(w/w.sum(1,keepdims=True)); 
P=np.concatenate(P);JJ=np.concatenate(JJ).astype(int);WW=np.concatenate(WW); print("caixa",P.min(0),P.max(0))
np.savez(S:=sys.argv[1],P=P,J=JJ,W=WW,nomes=nm,ossos=np.array(bind))
