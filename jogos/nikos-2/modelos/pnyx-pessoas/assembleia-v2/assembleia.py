# Blender 4.5 em processo separado: blender -b --factory-startup -P assembleia.py
import bpy,math
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
out=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.materials.new("Paleta");m.use_nodes=True
nt=m.node_tree;vc=nt.nodes.new("ShaderNodeVertexColor");vc.layer_name="Cor"
nt.links.new(vc.outputs[0],nt.nodes.get("Principled BSDF").inputs[0])
skin=(.76,.53,.36);wool=(.9,.86,.73);blue=(.22,.36,.54);dark=(.1,.064,.043);shoe=(.36,.21,.12)
def start():
 global vs,fs,cs
 vs=[];fs=[];cs=[]
def ring(rows,n,color,fold=0):
 off=len(vs)
 for j,(x,y,z,w,d,*tilt) in enumerate(rows):
  for i in range(n):
   a=2*pi*i/n;u=sin(a);b=cos(a);q=cos(a*(n//2)+z*1.5)
   r=1+fold*q
   vs.append((x+w*r*u,-y-d*r*b,z+(tilt[0] if tilt else 0)*u+(tilt[1] if len(tilt)>1 else 0)*b))
   cs.append([k*(1+fold*q*2)*(.81 if j==0 else 1) for k in color]+[1])
   t=off+j*n+i;h=off+j*n+(i+1)%n
   if j:fs.append((t-n,h-n,h,t))
 fs.extend([tuple(reversed(range(off,off+n))),tuple(range(len(vs)-n,len(vs)))])
def tube(rows,n,color):
 off=len(vs);ps=[Vector((x,-y,z)) for x,y,z,r in rows]
 for j,p in enumerate(ps):
  v=(ps[min(j+1,len(ps)-1)]-ps[max(j-1,0)]).normalized()
  u=v.cross(Vector((1,0,0))).normalized();b=v.cross(u)
  for i in range(n):
   a=2*pi*i/n;vs.append(tuple(p+rows[j][3]*(u*cos(a)+b*sin(a))));cs.append([*color,1])
   t=off+j*n+i;h=off+j*n+(i+1)%n
   if j:fs.append((t-n,h-n,h,t))
 fs.extend([tuple(reversed(range(off,off+n))),tuple(range(len(vs)-n,len(vs)))])
def finish(name,limit):
 geo=bpy.data.meshes.new(name)
 # Eliminar tampas internas sob o pano, na base da cabeça e no pescoço.
 faces=fs
 if name.startswith('LB'):
  # Sem tampas nas conexões internas entre torso, manto e pernas
  calf=54 if name!='LB4' else 36
  faces=[f for f in fs if len(f)<5 and not (len(f)==4 and max(f)-min(f)==3 and min(f) in (calf,calf+16))]
 if name.startswith('LH'):faces=[f for f in fs if len(f)<5 or max(f)==35]
 if name.startswith('B'):faces=[f for f in fs if len(f)<=4 or max(f)<12 or max(f)==len(vs)-9 or len(f)==8]
 if name.startswith('H'):faces=[f for f in fs if len(f)<=5 or max(f) in (39,87,97)]
 geo.from_pydata(vs,[],faces);geo.update()
 ca=geo.color_attributes.new(name='Cor',type='FLOAT_COLOR',domain='POINT')
 for a,c in zip(ca.data,cs):a.color=c
 for f in geo.polygons:f.use_smooth=True
 ob=bpy.data.objects.new(name,geo);bpy.context.collection.objects.link(ob);geo.materials.append(m)
 if limit:
  bpy.context.view_layer.objects.active=ob
  mod=ob.modifiers.new('Detalhe','DECIMATE');mod.ratio=.71 if name[0]=='B' else .96
  bpy.ops.object.modifier_apply(modifier=mod.name)
for i in range(6):
 start();w=[.164,.192,.171,.201,.175,.184][i];lean=[.04,0,.02,-.021,.034,0][i]
 ring([(0,0,.013,.156,.129),(0,0,.13,w+.015,.15),(0,0,.325,w,.131),(0,lean,.54,w+.005,.132),(0,0,.674,.219,.107),(0,0,.724,.125,.087),(0,0,.735,.054,.06)],12,wool,.058)
 ring([(0,0,.71,.07,.06),(0,.014,.863,.053,.052)],7,skin)
 # Coxas sob o tecido, joelhos dobrados e pés recolhidos
 knees=[]
 for s in [-1,1]:
  h=[.345,.445,.27,.38,.31,.46][i] if s==1 else [.31,.252,.41,.36,.421,.3][i]
  x=s*(.144+(.43-h)*.39);y=.31+(.4-h)*.45
  knees.append((x,y,h))
  tube([(s*.084,0,.134,.109),(x*.84,y*.63,h*.64+.042,.106),(x,y,h,.076),(x,y+.03,h-.088,.059)],7,wool if i%2 else blue)
  tube([(x,y+.015,h-.026,.061),(x*.79,y+.071,h*.53,.058),(s*.084,.515,.051,.041)],6,skin)
  # Calcanhar, peito do pé, sola e tira de couro
  ring([(s*.09,.56,.004,.059,.123),(s*.09,.56,.024,.057,.12)],8,shoe)
  ring([(s*.09,.56,.021,.053,.113),(s*.09,.562,.058,.049,.108,0,-.012),(s*.084,.514,.084,.038,.053)],8,skin)
  tube([(s*.037,.599,.023,.013),(s*.063,.599,.074,.014),(s*.114,.599,.074,.014),(s*.143,.599,.023,.013)],4,shoe)
 # Pano contínuo sobre os dois joelhos, com vinco central
 off=len(vs)
 for j,(yf,zf,extra) in enumerate([(.27,.55,.16),(.68,.79,.147),(.79,.81,.124),(1,1,.094),(1.19,.96,.055),(1.34,.78,.006),(1.38,.7,.003)]):
  for k in range(7):
   t=k/6;u=t*2-1
   x,y,h=[(1-t)*a+t*b for a,b in zip(*knees)]
   q=abs(u);fold=.009*cos(3*pi*u+.24*j+i*.39)
   vs.append((x*(.93+.39*yf),-y*yf-.022*(1-q)-fold,h*zf+extra-(1-q*q)*.059+fold*.65-.024*q**8))
   cs.append([v*(.83+.14*q+fold*9+(.19 if j==6 else -.16 if j==5 else 0)) for v in (wool if i%2 else blue)]+[1])
   a=off+j*7+k
   if j and k:fs.append((a-8,a-1,a,a-7))
 h=[.31,.252,.41,.36,.421,.3][i]
 if i!=4:
  ring([(0,0,.17,.216,.168,-.075),(0,0,.299,.212,.17,-.045),(-.017,.012,.423,.218,.19,-.1),(-.022,.012,.466,.211,.15,-.116),(-.028,.014,.513,.218,.191,-.128),(-.04,.014,.537,.206,.158,-.137),(-.051,.01,.591,.201,.186,-.149),(-.063,0,.61,.193,.177,-.156)],12,blue,.046)
  for j in range(96):
   shade=[.88,.93,1.1,.62,1.1,.62,1.14,.92][j//12]
   cs[-96+j]=[a*shade for a in cs[-96+j][:3]]+[1]
  tube([(-.158,-.095,.629,.089),(-.161,0,.711,.091),(-.154,.099,.642,.085)],7,blue)
 x,y,h=knees[0]
 tube([(-.184,.008,.681,.067),(-.246,.078,.459,.052),(x-.012,y-.071,h+.128,.032),(x+.013,y+.012,h+.112,.041),(x+.062,y+.084,h+.06,.02)],6,skin)
 tube([(x+.02,y-.025,h+.115,.016),(x+.072,y+.022,h+.10,.012)],4,skin)
 finish('B'+str(i),111)
 start()
 ring([(0,0,.008,.178,.152),(0,.014,.225,.203,.171),(0,lean,.521,.19,.14),(0,0,.686,.228,.128),(0,0,.748,.077,.075),(0,.016,.861,.056,.057)],6,wool)
 for j in range(24,36):cs[j]=[*skin,1]
 if i!=4:
  ring([(0,0,.12,.215,.19),(-.01,.014,.371,.231,.177,-.088),(-.05,.012,.611,.204,.186,-.155)],6,blue)
 for x,y,h0 in knees:
  tube([(x,y,h0,.07),(x*.8,y+.069,h0*.58,.066),(x*.46,.505,.054,.048),(x*.46,.64,.033,.041)],4,skin)
 hl=knees[0][2];hr=knees[1][2]
 ring([(0,.155,.08,.182,.162),(0,.224,.19,.263,.202,(hr-hl)*.42),(0,.29,(hl+hr)*.5+.064,.237,.133,(hr-hl)*.52)],6,wool if i%2 else blue)
 tube([(-.19,0,.685,.066),(-.244,.09,.437,.051),(-.147,.344,hl+.045,.042)],4,skin)
 finish('LB'+str(i),0)
for i in range(10):
 start();w=[.08,.076,.085,.083,.079][i%5];grey=i in (2,5,8)
 hair=[(.19,.124,.085),(.32,.19,.104),(.58,.53,.47),(.117,.08,.06),(.24,.145,.091),(.37,.326,.27),(.16,.106,.075),(.26,.172,.11),(.5,.47,.44),(.16,.1,.054)][i]
 ring([(0,.036,-.104,.042,.048),(0,.008,-.059,w*.93,.086),(0,0,.002,w,.096),(0,-.009,.065,w,.096),(0,-.012,.1,.05,.063)],10,skin)
 ring([(0,-.012,.003 if i%3 else -.022,w*1.04,.099,.006,.061),(0,-.015,.064,w*(1.06+.025*(i%4)),.107),(0,-.017,.1+i%3*.008,w*.88,.087),(0,-.019,.119+i%3*.009,.038,.049)],12,hair,.065)
 if i in (5,9):
  # Barba curta arredondada e barba longa com laterais estreitas.
  long=i==5
  ring([(0,.034,-.123 if long else -.105,.032 if long else .048,.044),
        (0,.033,-.087,.062,.069),(0,.022,-.052,.077,.067,0,-.021),
        (0,.015,-.027,.076,.061,0,-.036)],12,hair,.035)
  for side in (-1,1):
   def face(points,col,depth):
    first=len(vs)
    for x,z in points:
     y=.096-.009*max(z,0)/.065-.366*x+depth
     vs.append((side*x,-y,z));cs.append([*col,1])
    fs.append(tuple(range(first,len(vs)))[::side])
   face([(.012,0),(.029,-.006),(.048,.001),(.03,.006)],(.85,.78,.67),.0006)
   face([(.023,.002),(.026,-.005),(.034,-.004),(.036,.003),(.03,.005)],dark,.001)
   arch=.022 if long else .017
   face([(.012,.012),(.033,arch-.005),(.048,.013),(.034,arch),(.012,.017)],hair,.0008)
   ring([(side*w,-.002,-.038,.01,.014),(side*w,0,.003,.013,.017)],5,skin)
  ring([(0,.095,-.035,.013,.014),(0,.087,.014,.009,.007)],7,skin)
  tube([(-.023,.088,-.056,.002),(0,.098,-.059,.004),(.023,.088,-.056,.002)],6,(.32,.099,.062))
  for side in (-1,1):
   tube([(0,.096,-.042,.003),(side*.013,.095,-.044,.005),(side*.028,.086,-.051,.003)],5,hair)
  finish('H'+str(i),0)
 elif i not in (0,4,7):
  ring([(0,.052,-.11-(i%3)*.012,.034,.037),(0,.035,-.084,.066,.067),(0,.026,-.033,.079,.074,0,-.028),(0,.025,-.015,.075,.069,0,-.038)],10,hair,.074)
 if i not in (5,9):
  for s in [-1,1]:
   # Olho amendoado, íris e sobrancelha em camadas
   def patch(points,color):
    a=len(vs)
    for x,y,z in points:vs.append((s*x,-y,z));cs.append([*color,1])
    fs.append(tuple(range(a,len(vs)))[::s])
   patch([(.012,.095,.001),(.029,.094,-.007),(.049,.085,.001),(.031,.094,.007)],(.83,.776,.648))
   patch([(.022,.096,.003),(.026,.096,-.006),(.035,.095,-.006),(.038,.093,.004),(.03,.096,.006)],dark)
   brow=.015+.002*(i%3)
   patch([(.011,.096,.012),(.034,.094,brow),(.051,.083,.014),(.037,.092,brow+.005),(.01,.095,.017)],hair)
   ring([(s*w,-.002,-.038,.01,.014),(s*w,0,.003,.013,.017)],5,skin)
  ring([(0,.099,-.037,.014,.02),(0,.084,.014,.01,.009)],5,skin)
  tube([(-.019,.096,-.056,.0016),(0,.101,-.058,.003),(.019,.096,-.055,.0017)],4,(.28,.105,.062))
  if i not in (0,4,7):
   tube([(-.029,.096,-.06,.004),(-.012,.101,-.047,.007),(0,.101,-.048,.004),(.014,.101,-.047,.007),(.029,.096,-.06,.004)],4,hair)
  finish('H'+str(i),53)
 start()
 ring([(0,.03,-.114,.055,.065),(0,.006,-.019,.087,.107),(0,-.01,.082,.079,.092)],6,skin)
 ring([(0,-.013,-.012,.09,.109,0,.062),(0,-.015,.073,.091,.107),(0,-.018,.12,.05,.059)],6,hair)
 if i not in (0,4,7):
  ring([(0,.048,-.128,.05,.049),(0,.03,-.041,.077,.087,0,-.016)],5,hair)
 finish('LH'+str(i),0)
start()
ring([(0,0,-.039,.035,.041),(0,0,.029,.061,.064),(0,0,.285,.044,.044),(0,0,.364,.046,.047),(0,.003,.519,.026,.027),(0,.009,.593,.05,.026),(0,.018,.669,.035,.019)],4,(1,1,1))
tube([(0,.009,.54,.019),(.058,.031,.602,.009)],3,(1,1,1))
finish('Voto',0)
bpy.ops.export_scene.gltf(filepath=str(out/'assembleia.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_animations=False)
