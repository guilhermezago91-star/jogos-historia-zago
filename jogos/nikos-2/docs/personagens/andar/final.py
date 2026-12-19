import sys,json; sys.path.insert(0,'.')
import gerar as G
from glb import *
j,b=ler("UAL1_leve.glb"); E=Esq(j,b)
andar=dict(G.ANDAR); andar.update(json.loads('{"v":1.7,"D":0.9,"avanca":0.15,"estica":0.99,"quica":0.045,"ergue":0.08,"pico":0.55,"inclina":0,"saida":0.0,"zwarp":0.8,"braco":15,"braco_med":3,"cotovelo":[-6,14],"peito":7,"pescoco":6}'))
trote=dict(G.ANDAR); trote.update(json.load(open('trote.json')))
json.dump({'Nikos_Andar':andar,'Nikos_Trote':trote},open('parametros-finais.json','w'),indent=1)
cs=[G.gerar(E,andar),G.gerar(E,trote)]
for c in cs: print(c['nome'],round(c['h0'],3),round(c['S'],2),round(c['t'][-1],3))
G.escrever(E,cs,sys.argv[1])
