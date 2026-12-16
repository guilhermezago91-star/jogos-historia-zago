# Cariátide do Erecteion (D-108). Gera modelos/acropole/erecteion-cariatide.glb (uma estátua; o jogo repete seis, três espelhadas). Uso:
#   blender --background --python docs/modelagem/erecteion-cariatide.py -- <cariatide.glb> <saida.glb> [previa]
# Fonte: Caryatid from the Erechtheion (a do Museu Britânico), Scan-the-World, CC BY-NC-SA 4.0, 10.5281/zenodo.21376100
# COMPLETADO: antebraços, mãos, tigela de libação (phiale) e o capitel, quebrado atrás no original. Frente = -Y, altura total 1.
import os, sys
aqui = os.path.dirname(os.path.abspath(__file__))
_t = open(os.path.join(aqui, 'partenon-esculturas-antigas.py'), encoding='utf-8').read()
exec(compile(_t.split('# ---------- fontes ----------')[0], 'ferramentas', 'exec'), globals())
TRI = 8000


def malha(bm, nome):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); return objeto(nome, me)


def torno(perfil, n=72, gomos=0, fundo=0):
    """Sólido de revolução: perfil = [(raio, z, quanto dos gomos)]."""
    bm = bmesh.new(); v = []
    for r, z, g in perfil:
        v.append([bm.verts.new(((r - g * fundo * (1 - abs(math.sin(a * gomos / 2)) ** .6)) * math.cos(a), (r - g * fundo * (1 - abs(math.sin(a * gomos / 2)) ** .6)) * math.sin(a), z)) for a in (i * 2 * math.pi / n for i in range(n))])
    for a, b in zip(v, v[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(v[0][::-1]); bm.faces.new(v[-1]); return malha(bm, 'torno')


def corda(pontos, raios):
    l = []
    for (a, ra), (b, rb) in zip(zip(pontos, raios), list(zip(pontos, raios))[1:]):
        a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=ra, radius2=rb, depth=(b - a).length)
        bm.transform(T((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); l.append(malha(bm, 'c'))
    for p, r in zip(pontos, raios):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=r); bm.transform(T(p)); l.append(malha(bm, 'e'))
    return juntar('corda', *l)


o = abrir(FONTES, Matrix(), 260000)                           # centrada em x e y, base em z = 0, altura 130
cortar(o, (0, 0, 1.6), (0, 0, -1)); cortar(o, (0, 0, 114.8), (0, 0, 1))   # sem a placa do museu e sem o capitel quebrado
c = coords(o); topo = c[c[:, 2] > 112]; cx, cy = (topo.min(0) + topo.max(0))[:2] / 2; print('cabeca', cx, cy)
for lado in (-1, 1):                                          # onde os braços se quebraram
    b = c[(c[:, 2] > 69) & (c[:, 2] < 74) & (lado * c[:, 0] > 12)]; print('cotovelo', lado, b.min(0), b.max(0), b.mean(0))
partes = [o]
for lado in (-1, 1):
    cot = (lado * 14.9, 2.2, 73.5); pul = (lado * 15.7, -2.6, 56.5)
    partes.append(corda([cot, (lado * 15.6, .6, 66), pul], [3.3, 3.2, 2.1]))
    partes.append(corda([pul, (lado * 15.7, -3.6, 52.5), (lado * 15.3, -3.6, 48.6)], [2.1, 2.5, 1.7]))
    for k in range(4): partes.append(corda([(lado * 16.2, -5.4 + k * 1.35, 51), (lado * 15.6, -5.2 + k * 1.35, 47), (lado * 14.3, -5 + k * 1.3, 45)], [.85, .75, .6]))
    if lado < 0:                                              # a tigela, na mão direita
        p = torno([(1, 0, 0), (5.2, 1.2, 0), (5.6, 2.2, 0), (5, 2.2, 0), (.6, 1.2, 0)], 40); p.data.transform(T((lado * 15.6, -4.4, 44.6)) @ R(rad(lado * 72), 4, 'Y') @ T((0, 0, -1))); partes.append(p)
cap = torno([(7.4, 113.5, 0), (7.6, 115, 0), (8.6, 115.4, 0), (8.6, 116.4, 0), (7.9, 116.7, 0), (8.4, 117.4, 1), (10.6, 119.4, 1), (12.1, 121.6, 1), (12.4, 122.6, .3), (11.4, 123, 0)], 144, 20, 1.1)
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(T((0, 0, 126.4)) @ Matrix.Diagonal((27, 27, 7, 1))); ab = malha(bm, 'abaco'); modificar(ab, 'BEVEL', width=.5, segments=2)
for x in (cap, ab): x.data.transform(T((cx * .6, cy * .6, 0)))
partes += [cap, ab]
o = fundir(juntar('cariatide', *partes), .36, 0); maior_parte(o, 3000)
c = coords(o); lo, hi = c.min(0), c.max(0); print('caixa', lo, hi)
o.data.transform(Matrix.Scale(1 / (hi[2] - lo[2]), 4) @ T((-cx * .6, -cy * .6, -lo[2])))
leve, fina = finalizar(o, TRI)
gravar_relevo(leve, fina, 'cariatide', 2048, .012)
img = bpy.data.images['cariatide_ao']; a = np.empty(2048 * 2048 * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(-1, 4)
a[:, :3] = a[:, :3] * .6 + np.array([.885, .85, .775]) * .4; img.pixels.foreach_set(a.ravel()); img.pack()   # sombras mais leves: de longe viravam manchas
leve.name = 'cariatide'; bpy.data.objects.remove(fina)
ativo(leve)
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=82, export_yup=True)
print('triangulos', sum(len(p.vertices) - 2 for p in leve.data.polygons), 'bytes', os.path.getsize(SAIDA))
