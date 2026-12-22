# Texturas das casas de bairro, nas cores da prancha "Vida de Bairro em Atenas, 415 a.C." (as mesmas do quarteirão 024).
# Uso: python gerar-texturas.py   (precisa de numpy e Pillow; grava os quatro .jpg nesta pasta)
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
Q, AQUI = 512, Path(__file__).parent
g = np.random.default_rng(24); yy, xx = np.mgrid[0:Q, 0:Q]/Q
c = lambda h: np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255
def onda(esc, ax=1, ay=1):
    fy, fx = np.fft.fftfreq(Q)[:, None]*esc*ay, np.fft.fftfreq(Q)[None]*esc*ax
    r = np.fft.ifft2(np.fft.fft2(g.standard_normal((Q, Q)))*np.exp(-(fx**2+fy**2)*6)).real
    return (r-r.mean())/r.std()
def deg(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mist(a, b, t): return a*(1-t[..., None])+b*t[..., None]
chapa = lambda h: np.broadcast_to(c(h), (Q, Q, 3))
def salva(nome, t): Image.fromarray((np.clip(t, 0, 1)*255).astype('uint8')).save(AQUI/(nome+'.jpg'), quality=86)

# reboco gasto: 4 x 4 u, o pé da parede fica embaixo
t = mist(chapa('E0B273'), c('EDD3A0'), deg(onda(60)+.5*onda(18), -.3, 1.2)); t = mist(t, c('CE8D4C'), .5*deg(onda(46)+.5*onda(14), .6, 1.8))
t = mist(t, c('F0DCB0'), .5*deg(onda(34)+.6*onda(9), 1.2, 2.1)); t = mist(t, c('A8693A'), .3*deg(onda(40, .22, 1.8), 1.1, 2.3))
r = np.abs(onda(44)+.35*onda(12)); t = mist(t, c('8E5D34'), .5*(1-deg(r, 0, .03))*deg(onda(70), .3, 1))
salva('reboco', t*(1+.035*onda(4)+.02*g.standard_normal((Q, Q)))[..., None])

# base de pedra irregular: 2,4 x 2,4 u (células que emendam nas bordas)
n = 7; P = np.array([[(i+.5+(.25 if j % 2 else -.25)+.34*(g.random()-.5))/n, (j+.5+.34*(g.random()-.5))/(n+2)] for j in range(n+2) for i in range(n)])
D = []
for px, py in P:
    dx = np.abs(xx-px); dx = np.minimum(dx, 1-dx); dy = np.abs(yy-py); dy = np.minimum(dy, 1-dy); D.append(np.hypot(dx, dy*1.3))
D = np.array(D); o = np.sort(D, axis=0); borda = o[1]-o[0]+.004*onda(7); k = D.argmin(0)
tons = np.array([c(h) for h in ('CDB68C', 'BFA57A', 'D9C49A', 'B89B72', 'C9AE86', 'D2BD95')])[g.integers(0, 6, len(P))]
t = tons[k]*(1+.07*onda(9)+.04*onda(3))[..., None]*(.72+.33*deg(borda, .0, .05))[..., None]
salva('pedra', mist(t, c('7A5B3C'), 1-deg(borda, .006, .02)))

# telha: 2 x 2 u, seis fileiras de capa e canal, quatro carreiras; o beiral fica embaixo
F, L = 6, 4; u = xx*F; v = yy*L; f = u.astype(int); l = v.astype(int); du, dv = u-f, v-l
tom = np.array([c(h) for h in ('C46F48', 'CC7C50', 'B7623F', 'D48D5F', 'BF7450', 'C86C45', 'B46A4A')])[g.integers(0, 7, (L, F, 2))]
capa = np.abs(du-.5) < .27; x = np.where(capa, (du-.5)/.27, ((du+.5) % 1-.5)/.23)
luz = np.where(capa, 1.12*np.sqrt(np.clip(1-.62*x**2, 0, 1)), .60+.12*x**2)*(.55+.45*deg(dv, 0, .16))*(1+.12*deg(dv, .88, 1))
t = tom[l, f, capa.astype(int)]*luz[..., None]*(1+.06*onda(12)+.05*onda(4))[..., None]
t = mist(t, c('8A7A4C'), .28*deg(onda(24), 1.1, 2.2)); salva('telha', t)

# detalhes, quatro quadros de 256: porta (alto esq.), janela (alto dir.), madeira (baixo esq.), tijolo cru (baixo dir.)
veio = 1+.10*onda(10, 1, .03)+.06*onda(4, 1, .02)
im = np.zeros((Q, Q, 3)); X, Y = np.mgrid[0:Q, 0:Q][1] % 256/256, np.mgrid[0:Q, 0:Q][0] % 256/256; cima, esq = yy < .5, xx < .5
tab = (X*5).astype(int); junta = np.abs(X*5 % 1-.5) > .465
porta = np.array([c(h) for h in ('7A4B2B', '87552F', '6E4226', '80502D', '754629')])[tab]*veio[..., None]*np.where(junta, .45, 1)[..., None]
for y0 in (.13, .50, .84):
    m = np.abs(Y-y0) < .035; porta = np.where(m[..., None], c('5E3820')*veio.T[..., None], porta); s = np.abs(Y-y0-.045) < .01; porta = porta*np.where(s, .7, 1)[..., None]
    porta = np.where(((np.abs(Y-y0) < .012) & (np.abs(X*5 % 1-.5) < .07))[..., None], c('3A3029'), porta)
porta = np.where((np.hypot(X-.84, Y-.60) < .03)[..., None], c('8C6A35'), porta)
jan = np.where((np.abs(X*4 % 1-.5) < .15)[..., None], c('6E4226')*veio[..., None], chapa('2E2119')); jan = np.where((np.abs(Y-.5) < .05)[..., None], c('63391F'), jan); jan = jan*(.55+.45*deg(Y, 0, .25))[..., None]
mad = c('8A5832')*veio[..., None]
fl = (Y*7).astype(int); bx = X*4+.5*(fl % 2); jt = (np.abs(bx % 1-.5) > .46) | (np.abs(Y*7 % 1-.5) > .43)
tij = np.array([c(h) for h in ('A9683F', 'B5774B', '9C5F3A')])[(fl*3+bx.astype(int)*2) % 3]*(1+.07*onda(6))[..., None]; tij = np.where(jt[..., None], c('C29A6C')*.85, tij)
im = np.where(cima[..., None], np.where(esq[..., None], porta, jan), np.where(esq[..., None], mad, tij)); salva('detalhe', im)
