# Dá esqueleto e dois movimentos (andar, parado) ao dog.glb do 0 A.D. Uso: blender -b -P animar_cachorro.py -- dog.glb saida.glb pasta_renders
import bpy,sys,math
from mathutils import Vector,Matrix
SRC,OUT,REN=sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
sc=bpy.context.scene; sc.render.fps=24
ms=[o for o in bpy.data.objects if o.type=='MESH']
for o in ms:
    M=o.matrix_world.copy(); o.parent=None; o.data.transform(M); o.matrix_world=Matrix()
import bmesh
for o in ms:   # junta as faces soltas e alisa o corpo (vinha todo facetado)
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0005); b.to_mesh(o.data); b.free()
    if o.data.has_custom_normals:
        bpy.context.view_layer.objects.active=o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
    o.data.shade_smooth()
for o in [o for o in bpy.data.objects if o.type=='EMPTY']: bpy.data.objects.remove(o)
# frente = -Y, cima = +Z. Juntas em (y,z)
FR=[(-.70,1.60),(-.50,1.00),(-.60,.34),(-.74,.05)]; TR=[(1.00,1.60),(.80,1.00),(1.28,.45),(1.02,.05)]
X=.19; SEG=('coxa','canela','pe')
arm=bpy.data.objects.new('cachorro',bpy.data.armatures.new('esqueleto')); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
def osso(n,a,b,pai=None):
    e=arm.data.edit_bones.new(n); e.head=a; e.tail=b; e.parent=arm.data.edit_bones.get(pai) if pai else None; return e
osso('corpo',(0,.9,1.55),(0,-.6,1.6)); osso('pescoco',(0,-.75,1.65),(0,-1.2,2.2),'corpo'); osso('cabeca',(0,-1.2,2.2),(0,-1.75,2.25),'pescoco')
osso('rabo1',(0,1.28,1.55),(0,1.33,1.0),'corpo'); osso('rabo2',(0,1.33,1.0),(0,1.6,.45),'rabo1')
for p,J in (('F',FR),('T',TR)):
    for l,s in (('E',1),('D',-1)):
        for i,k in enumerate(SEG): osso(k+p+l,(s*X,*J[i]),(s*X,*J[i+1]),'corpo' if i==0 else SEG[i-1]+p+l)
bpy.ops.object.mode_set(mode='OBJECT')
def ss(a,b,v): t=max(0,min(1,(v-a)/(b-a))); return t*t*(3-2*t)
def pesos(v):
    x,y,z=v; ax=abs(x); l='E' if x>=0 else 'D'
    if ax<.095 and y>1.1 and z<1.62:
        t=ss(1.62,1.40,z); b=ss(1.12,.88,z); return {'corpo':1-t,'rabo1':t*(1-b),'rabo2':t*b}
    if y<-.75 and z>1.4:
        n=ss(-.75,-1.1,y)*ss(1.4,1.75,z); c=ss(-1.15,-1.45,y)*ss(1.85,2.1,z); return {'corpo':1-n,'pescoco':n*(1-c),'cabeca':n*c}
    if y<.1:
        w=ss(1.5,1.0,z)*(ss(-.2,-.38,y) if z>.7 else 1)*(ss(-.98,-.78,y) if z>1 else 1)*(ss(.03,.12,ax) if z>.9 else 1); p='F'; a=ss(1.12,.86,z); b=ss(.44,.24,z)
    else:
        w=ss(1.7,1.08,z)*(ss(.5,.76,y) if z>.7 else 1); p='T'; a=ss(1.18,.82,z); b=ss(.58,.34,z)
    return {'corpo':1-w,'coxa'+p+l:w*(1-a),'canela'+p+l:w*a*(1-b),'pe'+p+l:w*a*b}
for o in ms:
    g={b.name:o.vertex_groups.new(name=b.name) for b in arm.data.bones}
    for v in o.data.vertices:
        for n,w in pesos(v.co).items():
            if w>.002: g[n].add([v.index],w,'REPLACE')
    o.parent=arm; m=o.modifiers.new('esqueleto','ARMATURE'); m.object=arm
R={b.name:b.matrix_local.copy() for b in arm.data.bones}
def por(n,cab,ang):   # cabeça do osso em cab, girado ang no plano y-z
    pb=arm.pose.bones[n]; h=R[n].translation; pb.matrix=Matrix.Translation(cab)@Matrix.Rotation(ang,4,'X')@Matrix.Translation(-h)@R[n]; bpy.context.view_layer.update()
def angulo(a,b): return math.atan2(b[1]-a[1],b[0]-a[0])
falta=[0]
def perna(p,l,s,dy,dz,giro,corpo):
    J=FR if p=='F' else TR; pata=(J[3][0]+dy,J[3][1]+dz); c,q=math.cos(giro),math.sin(giro); vy,vz=J[2][0]-J[3][0],J[2][1]-J[3][1]
    alvo=(pata[0]+vy*c-vz*q,pata[1]+vy*q+vz*c); r=corpo@Vector((s*X,*J[0])); o=(r.y,r.z)
    A=math.dist(J[0],J[1]); B=math.dist(J[1],J[2]); d=math.dist(o,alvo); falta[0]=max(falta[0],d-(A+B)*.998); d=min(d,(A+B)*.998)
    t=angulo(o,alvo); k=math.acos(max(-1,min(1,(A*A+d*d-B*B)/(2*A*d)))); dobra=1 if p=='F' else -1   # cotovelo para trás, joelho para a frente
    ac=t+dobra*k; j=(o[0]+A*math.cos(ac),o[1]+A*math.sin(ac)); h=(o[0]+d*math.cos(t),o[1]+d*math.sin(t))
    por('coxa'+p+l,Vector((s*X,*o)),ac-angulo(J[0],J[1])); por('canela'+p+l,Vector((s*X,*j)),angulo(j,h)-angulo(J[1],J[2])); por('pe'+p+l,Vector((s*X,*h)),giro)
PASSO,APOIO=.38,.62   # meia passada (unidades do modelo) e fração do ciclo com a pata no chão
FASE={('T','E'):0,('F','E'):.25,('T','D'):.5,('F','D'):.75}   # passo de quatro tempos
def andar(u):
    corpo=Matrix.Translation((0,0,-.075+.018*math.cos(4*math.pi*u)))@Matrix.Rotation(.02*math.sin(4*math.pi*u),4,'X')@Matrix.Rotation(.025*math.sin(2*math.pi*u),4,'Y')
    pb=arm.pose.bones['corpo']; pb.matrix=corpo@R['corpo']; bpy.context.view_layer.update()
    giros={'pescoco':(.045*math.sin(4*math.pi*u+.6),0),'cabeca':(-.04*math.sin(4*math.pi*u+.6),0),'rabo1':(.12,.13*math.sin(2*math.pi*u)),'rabo2':(.16,.2*math.sin(2*math.pi*u-.8))}
    for n,(a,b) in giros.items(): junta(n,a,b)
    for (p,l),f in FASE.items():
        v=(u+f)%1
        if v<APOIO: t=v/APOIO; dy=-PASSO+2*PASSO*t; dz=0; g=-.30*ss(.72,1,t) if p=='T' else .38*ss(.72,1,t)*-1; dz=.05*ss(.8,1,t)
        else:
            t=(v-APOIO)/(1-APOIO); e=t*t*(3-2*t); dy=PASSO-2*PASSO*e; dz=.05*(1-t)+.20*math.sin(math.pi*t); g=(-.30 if p=='T' else -.38)*(1-ss(0,.85,t))-(.55 if p=='F' else .25)*math.sin(math.pi*t)
        perna(p,l,1 if l=='E' else -1,dy,dz,g,corpo)
def junta(n,a,b=0,c=0):   # giro local em torno da própria cabeça: a = sobe/desce, b = lado a lado
    pb=arm.pose.bones[n]; pai=arm.pose.bones[n].parent; base=pai.matrix@R[pai.name].inverted()@R[n]; h=base.translation.copy()
    pb.matrix=Matrix.Translation(h)@Matrix.Rotation(c,4,'Z')@Matrix.Rotation(b,4,'Y')@Matrix.Rotation(a,4,'X')@Matrix.Translation(-h)@base; bpy.context.view_layer.update()
def parado(u):
    r=math.sin(4*math.pi*u); corpo=Matrix.Translation((0,0,-.02+.008*r)); arm.pose.bones['corpo'].matrix=corpo@R['corpo']; bpy.context.view_layer.update()
    junta('pescoco',.03*r,0,.22*math.sin(2*math.pi*u)); junta('cabeca',-.03*r,0,.25*math.sin(2*math.pi*u-.3)); junta('rabo1',.1,.16*math.sin(12*math.pi*u)); junta('rabo2',.1,.24*math.sin(12*math.pi*u-.8))
    for p in 'FT':
        for l,s in (('E',1),('D',-1)): perna(p,l,s,0,0,0,corpo)
arm.animation_data_create()
for b in arm.pose.bones: b.rotation_mode='QUATERNION'
for nome,f,n in (('andar',andar,24),('parado',parado,96)):
    a=bpy.data.actions.new(nome); a.use_fake_user=True; arm.animation_data.action=a
    ant={}
    for k in range(0,n+1,1 if n==24 else 4):
        f(k/n)
        for b in arm.pose.bones:
            q=b.rotation_quaternion
            if b.name in ant and q.dot(ant[b.name])<0: b.rotation_quaternion=-q
            ant[b.name]=b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion',frame=k); b.keyframe_insert('location',frame=k)
print('MEDIDA falta de alcance',round(falta[0],3),'distancia por ciclo',round(2*PASSO/APOIO,3))
import os
# conferência: a pata apoiada anda para trás na velocidade certa?
arm.animation_data.action=bpy.data.actions['andar']
for p in ('peFE','peTE'):
    L=[]
    for k in range(25): sc.frame_set(k); t=arm.pose.bones[p].tail; L.append((round(t.y,2),round(t.z,2)))
    print('PATA',p,L[::3])
mn=[1e9]*3; mx=[-1e9]*3
sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.color_type='TEXTURE'; sc.display.shading.light='STUDIO'; sc.render.resolution_x=440; sc.render.resolution_y=360
sc.world=bpy.data.worlds.new('w'); sc.display.shading.background_type='VIEWPORT'; sc.display.shading.background_color=(.75,.7,.6)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=4.2
for nome,ks in (('andar',range(0,24,2)),('parado',(0,24))):
    arm.animation_data.action=bpy.data.actions[nome]
    for k in ks:
        sc.frame_set(k)
        for v,d in (('lado',(1,0,.05)),('tres',(1,-1,.5))):
            d=Vector(d).normalized(); cam.location=Vector((0,-.1,1.3))+d*12; cam.rotation_euler=d.to_track_quat('Z','Y').to_euler(); sc.render.filepath=os.path.join(REN,f'{nome}-{v}-{k:02d}.png'); bpy.ops.render.render(write_still=True)
bpy.data.objects.remove(cam); sc.frame_set(0)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True,export_image_format='AUTO')
