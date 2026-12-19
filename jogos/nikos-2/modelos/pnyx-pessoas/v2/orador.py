# Blender 4.5 - executar em processo separado com --background --factory-startup -P orador.py
from pathlib import Path
from math import sin,cos,pi
import bpy,sys
base=Path(__file__).resolve().parent
fonte=base/'modelar.py'
if not fonte.exists(): fonte=base.parents[1]/'docs/personagens/cabecas/modelar.py'
exec(fonte.read_text(encoding='utf-8').replace("raios(6)","raios(5)").replace("g < 12","g < 15").replace("g < 29","g < 34").replace("U, W = 15, 15","U, W = 10, 13").replace("math.pi * .62","math.pi * .35").replace(".0017",".0011").split('for nome, o in PESSOAS.items():')[0])
bpy.ops.wm.read_factory_settings(use_empty=True)
old=objeto
def objeto(nome,verts,faces,cor,mat,dec=None,liso=True):
 o=old(nome,verts,faces,cor,mat,{'cabelo':550,'cabeca':685,'orelha':48}.get(nome),liso)
 if nome in ('cabelo','cabeca'):
  bpy.context.view_layer.objects.active=o
  sm=o.modifiers.new('Polimento','SMOOTH');sm.factor=.42 if nome=='cabelo' else .16;sm.iterations=2 if nome=='cabelo' else 1
  bpy.ops.object.modifier_apply(modifier=sm.name)
 if not dec and len(faces)>3:
  bpy.context.view_layer.objects.active=o
  m=o.modifiers.new('reduzir','DECIMATE');m.ratio={'olho':.58,'palpebra':.32,'sobrancelha':.22}.get(nome,.6)
  bpy.ops.object.modifier_apply(modifier=m.name)
 return o
head=fazer('orador',dict(PESSOAS['nikos'],franja=.053,cachos=.014,olho=.0147,oz=.066,iris=(54,32,21),rosto=1.05,nariz=1.12,sobr=1.26,Hu=20,Hl=12,cabelo=(56,40,32)))
head.location=(0,-.008,1.638);head.rotation_euler[2]=-.12
mat=material('Orador',.81);mat.use_backface_culling=False
skin='bf855e';hair='392920';linen='e7d6af';blue='344e70';trim='bc9558';leather='70442b'
def rgb(h):return np.array(list(bytes.fromhex(h)))/255
def mesh(name,v,f,c,parent=False):
 o=old(name,np.array(v)[:,[0,2,1]],f,np.array(c),mat)
 if parent:o.parent=head
 return o
# x, profundidade positiva para a frente, altura
def robe(name,rows,N,col,k=0,amp=0,parent=False):
 v=[];c=[];f=[]
 for j,(x,y,z,w,d,tilt,*opts) in enumerate(rows):
  for i in range(N):
   a=2*pi*i/N;u=sin(a);b=cos(a);q=cos(k*a+z*2+.55*b)
   if name=='Barba':q=.64*cos(9*a+z*11)+.36*sin(5*a-z*18)
   if name=='Himátion' and j<5:q=cos(8*a+1.7*z+.65*b)
   r=1+amp*q
   if name=='Himátion':
    if j<5:
     x=.012
     if i==0:w+=.008;d+=.009
     r=1+.084*q
    if j>=5:
     x=[.018,.019,.027,.03,.043,.047,.061,.064][j-5]
     w=[.242,.243,.237,.236,.228,.228,.228,.224][j-5]
     d=[.198,.172,.202,.178,.208,.177,.216,.212][j-5]
     r=1+.022*q
     zshift=.086*(1-u)*.5-.034*max(u,0)**4
     y=.006
     x-=.055*max(0,-u)**3
    elif j==4:zshift=-.06*b

    else:zshift=0
   else:zshift=0
   v.append((x+w*u*r,y+d*b*r,z+zshift+tilt*u+(opts[0] if opts else 0)*b))
   shade=1
   if name=='Himátion':shade=[.77,1,.94,1,.79,1.04,.59,1.13,.66,1.12,.65,1.06,1][j]
   if name=='Himátion' and j<5:shade*=1+.105*q
   if name=='Barba':shade=(.92+.35*q)*(.69 if j==0 else 1)
   c.append(shade*rgb(opts[1] if len(opts)>1 else col)*(1+amp*q*1.8)*(.86 if j==0 else 1))
   t=j*N+i;h=j*N+(i+1)%N
   if j:f.append((t-N,h-N,h,t))
 return mesh(name,v,f,c,parent)
def limb(name,rows,col,N=8,parent=False):
 v=[];c=[];f=[];p=[Vector(a[:3]) for a in rows]
 axis=Vector((0,1,0)) if abs((p[-1]-p[0]).normalized().y)<.85 else Vector((1,0,0))
 for j,pt in enumerate(p):
  t=(p[min(j+1,len(p)-1)]-p[max(j-1,0)]).normalized();u=t.cross(axis).normalized();b=u.cross(t)
  for i in range(N):
   a=2*pi*i/N;v.append(tuple(pt+u*rows[j][3]*cos(a)+b*rows[j][-1]*sin(a)));c.append(rgb(col)*(.88 if j==0 else 1))
   l=j*N+i;h=j*N+(i+1)%N
   if j:f.append((l-N,h-N,h,l))
 f.extend([tuple(reversed(range(N))),tuple(range(len(v)-N,len(v)))])
 return mesh(name,v,f,c,parent)
# Barba contorna o maxilar e deixa os lábios livres
robe('Barba',[(0,.059,-.125,.021,.021,0),(0,.05,-.112,.05,.051,0),(0,.037,-.086,.066,.069,0),(0,.032,-.04,.074,.069,0,-.027),(0,.03,-.018,.071,.066,0,-.051)],22,hair,6,.046,True)
for s in [-1,1]:
 limb('Bigode',[(0,.102,-.049,.004),(.016*s,.101,-.051,.007),(.032*s,.09,-.061,.008),(.039*s,.089,-.076,.004)],hair,6,True)
 limb('Costeleta',[(.068*s,.018,.029,.010),(.069*s,.02,-.014,.009),(.061*s,.034,-.06,.012)],hair,6,True)
limb('Boca',[(-.021,.097,-.061,.002),(0,.105,-.062,.003),(.021,.097,-.061,.002)],'61342a',6,True)
limb('Pescoço',[(0,0,1.365,.09),(0,0,1.49,.059),(0,0,1.59,.065)],skin,10)
for s in [-1,1]:
 x=s*.112;y=-s*.058
 limb('Perna',[(x,y,.042,.037),(x,y,.145,.032),(x,y,.305,.056),(s*.09,0,.57,.063),(s*.085,0,.84,.082)],skin)
 for z,h,w,col in [(.004,.021,.052,leather),(.021,.065,.049,skin)]:
  robe('Sandália',[(x,y+.055,z,w,.125,0),(x,y+.055,h,w,.125,0),(x,y+.04,h+.004,w*.87,.108,0,-.003),(x,y,h+.022,.018,.025,0)],10,col)
 for yy in [.008,.102]:
  limb('Tira',[(x-.049,y+yy,.025,.009),(x-.038,y+yy,.067,.009),(x,y+yy,.081,.01),(x+.035,y+yy,.067,.009),(x+.049,y+yy,.025,.009)],leather,5)
robe('Quíton',[(0,0,.402,.237,.174,.015),(0,0,.421,.24,.175,.015,0,trim),(0,0,.435,.24,.175,.015),(0,0,.74,.211,.15,-.012),(0,0,.99,.169,.126,0),(0,0,1.04,.157,.117,0),(0,0,1.08,.181,.14,.018),(0,0,1.29,.184,.137,0),(0,0,1.406,.229,.119,.006),(0,0,1.46,.167,.09,0,-.024),(0,0,1.465,.058,.058,0,-.035)],18,linen,7,.062)
robe('Cinto',[(0,0,1.006,.18,.138,0),(0,0,1.05,.179,.137,0)],16,leather)
# braço direito em gesto aberto
limb('Braço direito',[(-.166,0,1.39,.068),(-.235,.017,1.357,.066),(-.303,.07,1.211,.052),(-.349,.112,1.172,.044),(-.397,.168,1.21,.051),(-.503,.269,1.342,.029)],skin,10)
limb('Manga',[(-.13,0,1.395,.078),(-.205,.006,1.378,.088),(-.265,.045,1.293,.081)],linen,12)
limb('Palma',[(-.493,.26,1.331,.03),(-.535,.286,1.382,.046,.024),(-.555,.301,1.421,.042,.019)],skin)
for i in range(4):
 x=-.527-.019*i;z=1.406+.009*(3-i);l=[.068,.081,.075,.056][i]
 limb('Dedo',[(x,.301,z,.011),(x-.02-i*.004,.309,z+l*.62,.009),(x-.03-i*.007,.326,z+l,.006)],skin,5)
limb('Polegar',[(-.511,.29,1.37,.019),(-.487,.316,1.403,.014),(-.472,.332,1.43,.008)],skin,6)
limb('Braço esquerdo',[(.19,0,1.38,.066),(.245,0,1.12,.054),(.195,.133,1.051,.047),(.104,.204,1.081,.03)],skin)
limb('Mão',[(.119,.195,1.08,.031),(.07,.231,1.085,.039,.02),(.037,.231,1.092,.034,.018)],skin)
for i in range(4):
 z=1.066+i*.016
 limb('Dedo',[(.045,.232,z,.01),(-.015,.221,z+.012,.008)],skin,5)
limb('Polegar',[(.087,.235,1.102,.015),(.04,.232,1.134,.009)],skin,6)
# Manto diagonal, borda tecida e pregas em tensão no ombro
robe('Himátion',[(.035,0,.49,.26,.205,-.214),(.035,0,.51,.264,.208,-.214,0,trim),(.035,0,.523,.263,.208,-.214),(.035,0,.73,.252,.195,-.134),(.026,0,.926,.243,.178,-.046),(.024,0,1.037,.236,.173,.102,-.032),(.026,0,1.093,.242,.181,.156,-.055),(.044,0,1.154,.224,.165,.188,-.053),(.053,0,1.216,.215,.174,.195,-.052),(.066,0,1.258,.2,.157,.192,-.055),(.074,0,1.288,.185,.17,.19,-.041),(.082,0,1.307,.175,.158,.183,-.038,trim),(.089,0,1.315,.165,.147,.176,-.036)],24,blue,7,.069)
limb('Ombro',[(.18,-.085,1.26,.084),(.174,-.081,1.409,.1),(.17,-.006,1.418,.076),(.17,.079,1.398,.079),(.134,.109,1.29,.077)],blue,10)
for o in list(bpy.context.scene.objects):
 if o!=head and o.name.split('.')[0] not in ('Himátion','Barba','Bigode','Boca'):
  bpy.context.view_layer.objects.active=o
  mod=o.modifiers.new('Simplificar','DECIMATE');mod.ratio=.71
  bpy.ops.object.modifier_apply(modifier=mod.name)
for o in bpy.context.scene.objects:
 if o.type=='MESH':
  for q in o.data.polygons:q.material_index=0
  o.data.materials.clear();o.data.materials.append(mat)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=head
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
head.name='Orador da Pnyx'
# Uma malha por nível. O gesto mantém o cotovelo no lugar.
from mathutils import Matrix
def gesto(ob):
 ob.shape_key_add(name='Base')
 key=ob.shape_key_add(name='Discurso')
 pivot=Vector((-.349,-.112,1.172))
 for pt in key.data:
  a=max(0,min(1,(-pt.co.x-.34)/.082))
  if a and pt.co.z>1.08:
   pt.co=pivot+Matrix.Rotation(.32*a,3,'Y')@ (pt.co-pivot)
 return key
low=head.copy();low.data=head.data.copy();bpy.context.scene.collection.objects.link(low)
bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low
mod=low.modifiers.new('Distância','DECIMATE');mod.ratio=.306
bpy.ops.object.modifier_apply(modifier=mod.name)
gesto(low)
print('DISTANCIA',sum(len(q.vertices)-2 for q in low.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(base/'distancia.glb'),export_format='GLB',use_selection=True,export_vertex_color='MATERIAL',export_animations=False)
bpy.data.objects.remove(low,do_unlink=True)
head.select_set(True);bpy.context.view_layer.objects.active=head
gesto(head)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'orador.blend'))
print('TRIS',sum(len(q.vertices)-2 for q in head.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(base/'orador.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_animations=False)
