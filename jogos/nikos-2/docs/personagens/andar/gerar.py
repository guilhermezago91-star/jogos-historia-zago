# Gera ciclos de andar/trote para o esqueleto UAL1 (Quaternius), animação no lugar, pé sem escorregar.
import sys,json,struct,numpy as np
sys.path.insert(0,'.')
from glb import *
X=np.array([1.,0,0]);Y=np.array([0.,1,0]);Z=np.array([0.,0,1])
def herm(p0,p1,v0,v1,s):
    s2=s*s;s3=s2*s; return (2*s3-3*s2+1)*p0+(s3-2*s2+s)*v0+(-2*s3+3*s2)*p1+(s3-s2)*v1
def quadro(a,b):
    "rotação que leva a base (a0,a1) para (b0,b1) (vetores y e x, ortogonalizados)"
    def m(y,x):
        y=y/np.linalg.norm(y); x=x-y*np.dot(x,y); x/=np.linalg.norm(x); z=np.cross(x,y); return np.stack([x,y,z],1)
    M=m(*b)@m(*a).T
    t=np.trace(M)
    w=np.sqrt(max(0,1+t))/2; x=np.copysign(np.sqrt(max(0,1+M[0,0]-M[1,1]-M[2,2]))/2,M[2,1]-M[1,2])
    y=np.copysign(np.sqrt(max(0,1-M[0,0]+M[1,1]-M[2,2]))/2,M[0,2]-M[2,0]); z=np.copysign(np.sqrt(max(0,1-M[0,0]-M[1,1]+M[2,2]))/2,M[1,0]-M[0,1])
    return qnorm(np.array([x,y,z,w]))
def media(E,clip,idx):
    d=E.clips[clip]
    if (idx,'rotation') not in d: return E.R[idx].copy()
    v=d[(idx,'rotation')][1].copy(); r=v[0]
    v[np.sum(v*r,1)<0]*=-1; return qnorm(v.mean(0))

def gerar(E,P):
    I=E.idx; v=P['v']; D=P['D']; beta=P['beta']; S=v*D; fps=30; nq=int(round(D*fps)); 
    base=P['base']   # clipe de onde vem a postura média do tronco, braços e dedos
    Rb=E.R.copy()
    for i in range(len(E.N)):
        if E.nome[i] not in('root','Armature','Mannequin'): Rb[i]=media(E,base,i)
    Tb=E.T.copy()
    # geometria do pé (no repouso)
    WP0,WR0=E.fk(E.T,E.R)
    a=np.linalg.norm(E.T[I['calf_l']]); b=np.linalg.norm(E.T[I['foot_l']]); L=a+b
    ank_h=WP0[I['foot_l']][1]
    heel=np.array([0,-ank_h,-0.055]); ballp=np.array([0,-ank_h,WP0[I['ball_l']][2]-WP0[I['foot_l']][2]])
    Lhb=ballp[2]-heel[2]
    out={k:[] for k in ['t']}; trilhas={}
    def put(n,p,val): trilhas.setdefault((I[n],p),[]).append(np.array(val,float))
    th_s,th_f=np.radians(P['th_strike']),np.radians(P['th_off'])
    def pe(p,lado):
        "ângulo do pé (pos = ponta para cima) e posição do tornozelo, no espaço do personagem, para a fase p (0 = calcanhar toca)"
        x=P['largura']*(1 if lado=='l' else -1)
        if p<beta:
            g=-v*p*D   # chão andando para trás
            H0=S*beta/2- (heel[2]*0)  # calcanhar na chegada
            q1,q2=P['rola'][0]*beta,P['rola'][1]*beta
            if p<q1: th=th_s*(1-p/q1)**2   # rolando sobre o calcanhar
            elif p<q2: th=0.
            else: u=(p-q2)/(beta-q2); th=th_f*(u**1.6)
            hz=H0+g
            if th>=0:   # pivô no calcanhar
                piv=np.array([0,0,hz]); off=-heel; ang=th
            else:
                piv=np.array([0,0,hz+Lhb]); off=-ballp; ang=th
            q=qaxis(X,-ang); A=piv+qrot(q,off); A[0]=x; return th,A,True
        # balanço
        s=(p-beta)/(1-beta)
        th0,A0,_=pe(beta-1e-6,lado); th1,A1,_=pe(0.,lado)
        Dsw=(1-beta)*D
        sz=s**P.get('zwarp',1)
        z=herm(A0[2],A1[2],-v*Dsw*P.get('saida',1),-v*Dsw*P['chega'],sz)
        y=A0[1]*(1-s)+A1[1]*s+P['ergue']*np.sin(np.pi*s**P['pico'])
        th=herm(th0,th1,P['thv0'],0,s) if False else (th0*(1-s)**2+ (th0+th1)*0.5*0+ th1*s**2 + 2*s*(1-s)*P['th_meio'])
        return th,np.array([x,y,z]),False
    # pré-cálculo para altura da pelve
    def quadro_t(p,h0,so_pelve=False):
        T=Tb.copy(); R=Rb.copy()
        if P['corre']: hh=h0-P['quica']*np.cos(4*np.pi*(p-beta/2))
        else: hh=h0-P['quica']*np.cos(4*np.pi*(p-P['quica_fase']))
        px=P['balanca']*np.sin(2*np.pi*(p-P['balanca_fase']))
        psi=-np.radians(P['giro'])*np.cos(2*np.pi*p)
        phi=np.radians(P['quadril'])*np.sin(2*np.pi*(p-0.08))
        tilt=np.radians(P['inclina'])
        # pelve
        rootW=E.R[I['root']]
        Wp=qmul(qmul(qmul(qaxis(Y,psi),qaxis(Z,phi)),qaxis(X,tilt)),qmul(rootW,Rb[I['pelvis']]))
        R[I['pelvis']]=qmul(qinv(rootW),Wp)
        T[I['pelvis']]=qrot(qinv(rootW),np.array([px,hh,WP0[I['pelvis']][2]+P['avanca']]))
        WP,WR=E.fk(T,R)
        if so_pelve: return T,R,WP,None
        # tronco: gira contra a pelve; cabeça olha para a frente
        def delta(n,qd):
            nonlocal WP,WR
            i=I[n]; pw=WR[E.par[i]]; w=qmul(qd,qmul(pw,R[i])); R[i]=qmul(qinv(pw),w); WP,WR=E.fk(T,R)
        tw=-(1+P['ombros'])*psi/3
        lag=lambda k:-np.radians(P['giro'])*np.cos(2*np.pi*(p-k))
        for n in ['spine_01','spine_02','spine_03']: delta(n,qmul(qaxis(Y,-(1+P['ombros'])*lag(P['atraso_tronco'])/3),qaxis(Z,-phi/3)))
        delta('spine_02',qaxis(X,-np.radians(P.get('peito',0))))
        delta('neck_01',qmul(qaxis(Y,P['ombros']*psi*.7),qaxis(X,-np.radians(P.get('pescoco',0)))))
        # braços
        for lado,sg in (('l',1),('r',-1)):
            c=np.cos(2*np.pi*(p-P['atraso_bracos']))*sg   # +1: braço esquerdo atrás (perna esquerda à frente)
            ang=np.radians(P['braco'])*c+np.radians(P['braco_med'])
            delta('upperarm_'+lado,qaxis(X,ang))
            fr=(1-c)/2   # 1 quando o braço está à frente
            delta('lowerarm_'+lado,qaxis(X,-np.radians(P['cotovelo'][0]+P['cotovelo'][1]*fr)))
        # pernas por IK
        for lado,off in (('l',0.),('r',.5)):
            pp=(p+1-off)%1 if lado=='l' else (p-off)%1
            th,A,apoio=pe(pp,lado)
            ti,ci,fi,bi=I['thigh_'+lado],I['calf_'+lado],I['foot_'+lado],I['ball_'+lado]
            Hp=WP[ti]; d=A-Hp; dn=np.linalg.norm(d); dc=min(dn,L*.9995); u=d/dn
            pole=Z+np.array([P['joelho_fora']*(1 if lado=='l' else -1),0,0]); pole=pole-u*np.dot(pole,u); pole/=np.linalg.norm(pole)
            ca=(a*a+dc*dc-b*b)/(2*a*dc); sa=np.sqrt(max(0,1-ca*ca)); K=Hp+a*(u*ca+pole*sa)
            Ae=Hp+u*dc
            n=np.cross(u,pole)   # eixo da dobra (lateral)
            for idx,ini,fim in ((ti,Hp,K),(ci,K,Ae)):
                yl=Y; xl=qrot(qinv(WR0[idx]),X)    # eixo local que no repouso aponta para o lado
                wq=quadro((yl,xl),((fim-ini),qrot(qaxis(Z,0),np.sign(np.dot(qrot(WR0[idx],xl),X))*np.cross(fim-ini,np.cross(n,fim-ini)) if False else n)))
                if np.dot(qrot(wq,xl),X)<0 and False: pass
                pw=WR[E.par[idx]]; R[idx]=qmul(qinv(pw),wq); WP,WR=E.fk(T,R)
            # pé: rotação do repouso inclinada pelo ângulo th (sem o giro da pelve)
            wf=qmul(qaxis(X,-th),WR0[fi]); pw=WR[ci]; R[fi]=qmul(qinv(pw),wf)
            # dedos: no chão quando o pé gira sobre a bola; soltos no balanço
            tb=0 if (apoio and th<0) else th*P['dedos_seguem']
            wb=qmul(qaxis(X,-tb),WR0[bi]); R[bi]=qmul(qinv(wf),wb)
            WP,WR=E.fk(T,R)
        return T,R,WP,dn if False else None
    # altura da pelve: a perna mais esticada fica em 'estica' do comprimento
    def maxd(h0):
        m=0
        for p in np.linspace(0,1,24,endpoint=False):
            T=Tb.copy()
            # aproximação: usa o quadro completo
            Tq,Rq,WPq,_=quadro_t(p,h0,True)
            for lado,off in (('l',0.),('r',.5)):
                pp=(p+1-off)%1 if lado=='l' else (p-off)%1
                th,A,_=pe(pp,lado); m=max(m,np.linalg.norm(A-WPq[I['thigh_'+lado]]))
        return m
    lo,hi=0.6,1.0
    for _ in range(12):
        h=(lo+hi)/2
        if maxd(h)>P['estica']*L: hi=h
        else: lo=h
    h0=lo
    ts=[];
    for k in range(nq+1):
        p=k/nq; T,R,WP,_=quadro_t(p%1,h0); ts.append(p*D)
        for i in range(len(E.N)):
            if E.nome[i] in('Armature','Mannequin','root'): continue
            trilhas.setdefault((i,'rotation'),[]).append(R[i].copy())
        trilhas.setdefault((I['pelvis'],'translation'),[]).append(T[I['pelvis']].copy())
    # continuidade de sinal dos quatérnios
    for k,lst in trilhas.items():
        if k[1]=='rotation':
            for q in range(1,len(lst)):
                if np.dot(lst[q],lst[q-1])<0: lst[q]=-lst[q]
    return {'nome':P['nome'],'t':np.array(ts),'trilhas':trilhas,'h0':h0,'S':S,'pe':pe,'quadro':lambda p:quadro_t(p,h0)}

def escrever(E,clipes,saida):
    j={'asset':{'version':'2.0','generator':'nikos2 gerar.py'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'animations':[],'accessors':[],'bufferViews':[],'buffers':[]}
    for i,n in enumerate(E.N):
        nn={'name':E.nome[i]}
        for k in ('translation','rotation','scale','children'):
            if k in n: nn[k]=n[k]
        j['nodes'].append(nn)
    j['scenes'][0]['nodes']=[i for i in range(len(E.N)) if i not in E.par and E.nome[i]!='Mannequin']
    # Mannequin era malha; fica como nó vazio
    blob=bytearray()
    def add(arr,tipo,minmax=False):
        arr=np.asarray(arr,'<f4'); o=len(blob); blob.extend(arr.tobytes())
        while len(blob)%4: blob.append(0)
        j['bufferViews'].append({'buffer':0,'byteOffset':o,'byteLength':arr.nbytes})
        a={'bufferView':len(j['bufferViews'])-1,'componentType':5126,'count':len(arr),'type':tipo}
        if minmax: a['min']=[float(arr.min())]; a['max']=[float(arr.max())]
        j['accessors'].append(a); return len(j['accessors'])-1
    for c in clipes:
        ti=add(c['t'],'SCALAR',True); an={'name':c['nome'],'samplers':[],'channels':[]}
        for (node,path),lst in c['trilhas'].items():
            oi=add(np.array(lst),'VEC4' if path=='rotation' else 'VEC3')
            an['samplers'].append({'input':ti,'output':oi,'interpolation':'LINEAR'}); an['channels'].append({'sampler':len(an['samplers'])-1,'target':{'node':node,'path':path}})
        j['animations'].append(an)
    j['buffers']=[{'byteLength':len(blob)}]
    js=json.dumps(j,separators=(',',':')).encode()
    while len(js)%4: js+=b' '
    tot=12+8+len(js)+8+len(blob)
    with open(saida,'wb') as f:
        f.write(struct.pack('<III',0x46546C67,2,tot)); f.write(struct.pack('<II',len(js),0x4E4F534A)); f.write(js); f.write(struct.pack('<II',len(blob),0x004E4942)); f.write(bytes(blob))

ANDAR=dict(nome='Nikos_Andar',v=1.8,D=1.0,beta=.6,base='Walk_Loop',corre=False,largura=.085,th_strike=16,th_off=-38,rola=(.18,.55),
  chega=.3,ergue=.13,pico=.62,th_meio=-8,quica=.022,quica_fase=0.0,balanca=.022,balanca_fase=.0,giro=7,quadril=4,inclina=3,avanca=0.,
  ombros=.55,atraso_tronco=.03,atraso_bracos=.05,braco=22,braco_med=-3,cotovelo=(4,22),joelho_fora=.12,dedos_seguem=.3,estica=.975)
if __name__=='__main__':
    j,b=ler(sys.argv[1]); E=Esq(j,b)
    c=gerar(E,ANDAR); print('h0',round(c['h0'],3),'passada',round(c['S'],2))
    escrever(E,[c],sys.argv[2])
