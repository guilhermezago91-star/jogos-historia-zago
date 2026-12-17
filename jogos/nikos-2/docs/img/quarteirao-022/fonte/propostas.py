"""Três alternativas de implantação do block_022 (Etapa 0): validação geométrica, áreas e página HTML com plantas em escala.
Coordenadas do mundo (Planta C): X leste, Z sul. Frente da casa = +Z local; rot = giro em Y do Three (frente vai para (sin rot, cos rot))."""
import json, math, os, sys
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
POLY = [(-53, -87), (-53, -109), (-81, -109), (-81, -89.97), (-75.06, -87)]
COB = json.load(open(os.path.join(AQUI, 'coberto.json')))
MED = json.load(open(os.path.join(AQUI, 'medidas.json')))
DIM = {'H01_A': (5, 7), 'H01_B': (7, 5), 'H01_C': (5, 7), 'H02_A': (6, 8), 'H02_B': (8, 6), 'H02_C': (6, 8),
       'H03_A': (8, 9), 'H03_B': (9, 10), 'H03_C': (8, 9), 'H04_A': (12, 13), 'H04_B': (14, 11), 'H04_C': (12, 13),
       'H05_A': (8, 9), 'H05_B': (6, 7), 'H05_C': (9, 10), 'H06_A': (7, 9), 'H06_B': (9, 8), 'H06_C': (9, 9)}
NOME = {'H01': 'Popular', 'H02': 'PatioPopular', 'H03': 'Intermediaria', 'H04': 'Abastada', 'H05': 'Artesao', 'H06': 'Comerciante'}
ROT = {'S': 0.0, 'N': 180.0, 'L': 90.0, 'O': -90.0}

def razao_coberta(tipo):
    k = 'casas/' + tipo + '_' + NOME[tipo[:3]]
    w, d = DIM[tipo]
    return COB[k] / (w * d)

def casa(id_, tipo, frente, caixa=None, centro=None, rot=None, desvio=0.0, nota='', loja=False, sobrado=False):
    """caixa=(x0,x1,z0,z1) do lote alinhado; frente S/N/L/O; desvio = graus de irregularidade."""
    w, d = DIM[tipo]
    if caixa:
        x0, x1, z0, z1 = caixa
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        ex, ez = (w, d) if frente in 'SN' else (d, w)
        assert abs((x1 - x0) - ex) < .01 and abs((z1 - z0) - ez) < .01, (id_, tipo, x1 - x0, z1 - z0, ex, ez)
        r = ROT[frente] + desvio
    else:
        cx, cz = centro; r = rot
    return dict(id=id_, cat='casa', tipo=tipo, frente=frente, cx=cx, cz=cz, w=w, d=d, rot=r, nota=nota, loja=loja, sobrado=sobrado)

def area(id_, cat, pts, nota=''):
    return dict(id=id_, cat=cat, pts=pts, nota=nota)

def caixa_pts(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

def cantos(c):
    r = math.radians(c['rot']); cs, sn = math.cos(r), math.sin(r); out = []
    for lx, lz in [(-c['w'] / 2, -c['d'] / 2), (c['w'] / 2, -c['d'] / 2), (c['w'] / 2, c['d'] / 2), (-c['w'] / 2, c['d'] / 2)]:
        out.append((c['cx'] + lx * cs + lz * sn, c['cz'] - lx * sn + lz * cs))
    return out

def frente_seg(c):
    r = math.radians(c['rot']); cs, sn = math.cos(r), math.sin(r)
    return [(c['cx'] + lx * cs + c['d'] / 2 * sn, c['cz'] - lx * sn + c['d'] / 2 * cs) for lx in (-c['w'] / 2, c['w'] / 2)]

def dentro(px, pz, P):
    c = False; n = len(P)
    for i in range(n):
        a, b = P[i], P[i - 1]
        if (a[1] > pz) != (b[1] > pz) and px < (b[0] - a[0]) * (pz - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c

def mascara(P, X, Z):
    m = np.zeros(X.shape, bool); n = len(P)
    for i in range(n):
        a, b = P[i], P[i - 1]
        if a[1] == b[1]: continue
        cond = (a[1] > Z) != (b[1] > Z)
        xi = (b[0] - a[0]) * (Z - a[1]) / (b[1] - a[1]) + a[0]
        m ^= cond & (X < xi)
    return m

def avaliar(alt, passo=0.1):
    xs = np.arange(-81, -53, passo) + passo / 2; zs = np.arange(-109, -87, passo) + passo / 2
    X, Z = np.meshgrid(xs, zs)
    bloco = mascara(POLY, X, Z); A = bloco.sum() * passo * passo
    usado = np.zeros(X.shape, int); res = {'casas_lote': 0, 'coberto': 0, 'patios_externos': 0, 'vielas': 0}
    problemas = []
    for e in alt['itens']:
        P = cantos(e) if e['cat'] == 'casa' else e['pts']
        m = mascara(P, X, Z)
        fora = (m & ~bloco).sum() * passo * passo
        if fora > 0.05: problemas.append(f"{e['id']}: {fora:.2f} u² fora do quarteirão")
        sobre = (m & (usado > 0)).sum() * passo * passo
        # parede compartilhada: até ~0,5 u de sobreposição ao longo de uma divisa é aceitável
        if sobre > 0.6 * max(e.get('w', 0), e.get('d', 0), 3): problemas.append(f"{e['id']}: sobrepõe {sobre:.2f} u²")
        usado += m
        a = (m & bloco).sum() * passo * passo
        if e['cat'] == 'casa':
            res['casas_lote'] += a; res['coberto'] += a * razao_coberta(e['tipo'])
        elif e['cat'] == 'patio': res['patios_externos'] += a
        elif e['cat'] == 'viela': res['vielas'] += a
    muro_len = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for m in alt.get('muros', []) for a, b in zip(m['pts'], m['pts'][1:]))
    res['muros'] = muro_len * 0.45
    res['residual'] = ((usado == 0) & bloco).sum() * passo * passo
    res['patios_internos'] = res['casas_lote'] - res['coberto']
    pct = {k: round(100 * v / A, 1) for k, v in res.items()}
    pct['patios_total'] = round(100 * (res['patios_internos'] + res['patios_externos']) / A, 1)
    pct['muros_residuos'] = round(100 * (res['muros'] + max(res['residual'] - res['muros'], 0)) / A, 1)
    return dict(area=round(A, 1), m2={k: round(v, 1) for k, v in res.items()}, pct=pct, problemas=problemas, muro_m=round(muro_len, 1))

# ---------------- alternativas ----------------
CH = lambda x: -87 + (x + 75.06) * 0.5   # chanfro SO: z da borda para um x entre -81 e -75,06
ANG_CH = -math.degrees(math.atan2(0.447214, 0.894427))   # -26,57°: frente voltada para sudoeste, paralela ao chanfro

def alt_a():
    it = [
        casa('A1', 'H04_A', 'O', (-81, -68, -109, -97), desvio=0, nota='abastada em U, porta para a viela oeste'),
        casa('A2', 'H03_A', 'S', (-76.2, -68.2, -97, -88), desvio=-1.5, nota='intermediária em L, frente para a margem'),
        casa('A3', 'H04_C', 'N', (-65.4, -53.4, -109, -96), desvio=1, nota='abastada com sobrado, frente norte', sobrado=True),
        casa('A4', 'H06_C', 'S', (-62, -53, -96, -87), nota='loja de frente larga (dois postigos) na esquina SE', loja=True),
        area('V1', 'viela', caixa_pts(-68, -65.8, -109, -87), 'viela de passagem N–S (2,2 u), liga a rua norte à margem'),
        area('P1', 'patio', [(-81, -97), (-76.2, -97), (-76.2, -88), (-75.86, -87.4), (-81, -89.97)], 'pátio da A2: poço e figueira; muro 2,2 u no chanfro'),
        area('P2', 'patio', caixa_pts(-65.8, -62, -96, -87), 'quintal da loja: ânforas e cestos; portão para a viela'),
    ]
    muros = [dict(pts=[(-81, -97), (-81, -89.97), (-76.2, -87.57)]), dict(pts=[(-65.8, -87), (-62, -87)])]
    return dict(id='A', nome='A · Compacta', resumo='Quatro casas grandes em quadra 2 × 2, cortada por uma viela reta de passagem. Ocupação densa, pátios fechados atrás de muros.', itens=it, muros=muros)

def alt_b():
    c4 = (-77.05, -92.24)
    it = [
        casa('B1', 'H06_A', 'S', (-60, -53, -96, -87), nota='LOJA estreita (balcão na frente), esquina SE, à vista da curva da Panatenaica', loja=True),
        casa('B2', 'H01_A', 'S', (-65, -60, -94.5, -87.5), desvio=1.5, nota='popular estreita, recuada 0,5 u'),
        casa('B3', 'H02_C', 'S', (-73.2, -67.2, -95.8, -87.8), desvio=-1, nota='geminada com sobrado (variante), recuada 0,8 u', sobrado=True),
        casa('B4', 'H01_A', None, centro=c4, rot=ANG_CH, nota='popular girada 26,6°, frente paralela ao chanfro'),
        casa('B5', 'H03_C', 'O', (-81, -72, -105, -97), desvio=-2, nota='intermediária em terraços, frente para a viela oeste'),
        casa('B6', 'H04_C', 'N', (-72, -60, -108.6, -95.6), desvio=1, nota='abastada com sobrado, frente para a rua norte, recuo 0,4 u', sobrado=True),
        casa('B7', 'H05_B', 'N', (-59, -53, -109, -102), nota='artesão (bancada), entrada pela quina NE'),
        area('V1', 'viela', [(-67.2, -87), (-65, -87), (-65, -94.5), (-60, -94.5), (-60, -95.6), (-67.2, -95.6)], 'viela sem saída (2,2 u) da margem até a porta de serviço da B6, com largo no fim'),
        area('P1', 'patio', caixa_pts(-81, -72, -109, -105), 'pátio da B5: poço e oliveira; muro 2,2 u nas duas ruas'),
        area('P2', 'patio', [(-60, -109), (-59, -109), (-59, -102), (-53, -102), (-53, -96), (-60, -96)], 'pátio de trabalho da B7: lenha, cestos, ânforas, telheiro; portão para a rua leste'),
        area('P3', 'patio', [(-76.38, -87.99), (-73.2, -87.8), (-73.2, -94.0)], 'antepátio triangular entre B4 e B3: vasos, banco; muro 2,2 u na frente'),
        area('P4', 'patio', [(-81, -89.97), (-80.85, -90.23), (-77.72, -96.49), (-77.72, -97), (-81, -97)], 'horta e forno da B4, atrás de muro para a rua oeste'),
        area('P5', 'patio', [(-77.72, -96.49), (-73.25, -94.25), (-73.2, -95.8), (-72, -95.8), (-72, -97), (-77.72, -97)], 'quintal de fundo comum (B3, B4, B5): pithos e cestos'),
    ]
    muros = [dict(pts=[(-72, -109), (-81, -109), (-81, -105)]), dict(pts=[(-53, -102), (-53, -96)]), dict(pts=[(-76.38, -87.99), (-73.2, -87.8)]),
             dict(pts=[(-81, -97), (-81, -89.97)])]
    return dict(id='B', nome='B · Orgânica + loja (recomendada)', resumo='Sete casas contíguas de alturas e giros diferentes, fachadas recuadas de forma irregular, uma casa girada no chanfro, viela sem saída e pátios de fundo. Loja na esquina SE, voltada para a margem do Erídano.', itens=it, muros=muros)

def alt_c():
    it = [
        casa('C1', 'H05_C', 'L', (-63, -53, -109, -100), nota='OFICINA: carpintaria de esquina, pátio de carga para a rua leste', loja=True),
        casa('C6', 'H01_A', 'L', (-60, -53, -100, -95), nota='popular, frente leste'),
        casa('C2', 'H06_B', 'S', (-62, -53, -95, -87), nota='LOJA de esquina: venda para a margem, porta da casa na rua leste', loja=True),
        casa('C4', 'H03_A', 'S', (-70.2, -62.2, -96, -87), desvio=-1, nota='intermediária em L'),
        casa('C5', 'H02_B', 'O', (-81, -75, -98.2, -90.2), desvio=1.5, nota='popular de frente larga para a viela oeste'),
        casa('C3', 'H04_B', 'N', (-77, -63, -109, -98), nota='abastada em L largo, frente norte'),
        area('V1', 'viela', caixa_pts(-72.4, -70.2, -98, -87), 'viela sem saída (2,2 u) da margem até os fundos da C3'),
        area('P1', 'patio', caixa_pts(-81, -77, -109, -98), 'jardim da C3: poço e árvore'),
        area('P2', 'patio', [(-75, -98), (-72.4, -98), (-72.4, -87), (-75.06, -87), (-75, -87.03)], 'pátio da C5'),
        area('P3', 'patio', caixa_pts(-63, -60, -100, -95), 'depósito ao ar livre da oficina'),
    ]
    muros = [dict(pts=[(-77, -109), (-81, -109), (-81, -98)]), dict(pts=[(-75.06, -87), (-72.4, -87)])]
    return dict(id='C', nome='C · Mista', resumo='Casas de três tamanhos (abastada, intermediária, populares) com uma oficina de carpinteiro e uma loja de esquina voltadas para as ruas do leste e da margem.', itens=it, muros=muros)

# ---------------- página ----------------
COR = {'casa': '#c9a37e', 'loja': '#b5603a', 'patio': '#d9cfa0', 'viela': '#efe2bf'}

def svg(alt, ev):
    S = 14   # px por u
    X0, Z0, X1, Z1 = -93, -117, -40, -72
    T = lambda x, z: ((x - X0) * S, (z - Z0) * S)
    W, H = (X1 - X0) * S, (Z1 - Z0) * S
    o = [f'<svg viewBox="0 0 {W:.0f} {H:.0f}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Planta {alt["nome"]}">']
    o.append(f'<rect width="{W}" height="{H}" fill="#f4ecd8"/>')
    # quarteirões vizinhos
    for nome, P in [('block_021', [(-86, -109), (-114, -109), (-114, -106.47), (-86, -92.47)]), ('block_011', caixa_pts(-103, -75, -136, -114)),
                    ('block_012', caixa_pts(-70, -42, -136, -114)), ('block_023', caixa_pts(-48, -20, -109, -87))]:
        o.append('<polygon points="' + ' '.join('%.1f,%.1f' % T(*p) for p in P) + '" fill="#d8c7a8" stroke="#a89676" stroke-width="1"/>')
    o.append('<text x="%.0f" y="%.0f" class="viz">block_021</text>' % T(-93, -100))
    o.append('<text x="%.0f" y="%.0f" class="viz">block_011</text>' % T(-90, -116))
    o.append('<text x="%.0f" y="%.0f" class="viz">block_012</text>' % T(-62, -116))
    o.append('<text x="%.0f" y="%.0f" class="viz">block_023</text>' % T(-47, -100))
    # rio e Panatenaica
    rio = [(-12, -76), (-70, -80), (-120, -105)]
    o.append('<polyline points="' + ' '.join('%.1f,%.1f' % T(*p) for p in rio) + f'" fill="none" stroke="#7fb0cc" stroke-width="{2.7 * S:.0f}" stroke-linejoin="round"/>')
    o.append('<polyline points="' + ' '.join('%.1f,%.1f' % T(*p) for p in rio) + f'" fill="none" stroke="#3d7fa8" stroke-width="{1.2 * S:.0f}" stroke-linejoin="round" opacity=".6"/>')
    pan = [(-110, -93), (-80, -78), (-54, -77), (-54, -60)]
    o.append('<polyline points="' + ' '.join('%.1f,%.1f' % T(*p) for p in pan) + f'" fill="none" stroke="#e6d6a8" stroke-width="{4 * S}" stroke-linejoin="round"/>')
    o.append('<text x="%.0f" y="%.0f" class="rua">Via Panatenaica → Ágora</text>' % T(-74, -75.6))
    o.append('<text x="%.0f" y="%.0f" class="rio">Erídano</text>' % T(-92, -86.5))
    o.append('<text x="%.0f" y="%.0f" class="rua2">margem norte (caminhável, 5,5–7 u)</text>' % T(-74, -83.6))
    o.append('<text x="%.0f" y="%.0f" class="rua2">rua norte · 5 u</text>' % T(-72, -110.9))
    o.append('<text x="%.0f" y="%.0f" class="rua2" transform="rotate(-90 %.0f %.0f)">rua oeste · 5 u</text>' % (T(-83.2, -96) + T(-83.2, -96)))
    o.append('<text x="%.0f" y="%.0f" class="rua2" transform="rotate(90 %.0f %.0f)">rua leste · 5 u</text>' % (T(-50.2, -104) + T(-50.2, -104)))
    # contorno do quarteirão
    o.append('<polygon points="' + ' '.join('%.1f,%.1f' % T(*p) for p in POLY) + '" fill="#efe6cf" stroke="#5b4a3a" stroke-width="2" stroke-dasharray="6 4"/>')
    for e in alt['itens']:
        if e['cat'] == 'casa': continue
        o.append('<polygon points="' + ' '.join('%.1f,%.1f' % T(*p) for p in e['pts']) + f'" fill="{COR[e["cat"]]}" stroke="#8b7a5a" stroke-width="1"/>')
        cx = sum(p[0] for p in e['pts']) / len(e['pts']); cz = sum(p[1] for p in e['pts']) / len(e['pts'])
        o.append('<text x="%.0f" y="%.0f" class="rot">%s</text>' % (*T(cx, cz), e['id']))
    for m in alt.get('muros', []):
        o.append('<polyline points="' + ' '.join('%.1f,%.1f' % T(*p) for p in m['pts']) + f'" fill="none" stroke="#6d5a44" stroke-width="{0.45 * S:.1f}" stroke-linecap="square"/>')
    for e in alt['itens']:
        if e['cat'] != 'casa': continue
        P = cantos(e)
        o.append('<polygon points="' + ' '.join('%.1f,%.1f' % T(*p) for p in P) + f'" fill="{COR["loja" if e["loja"] else "casa"]}" stroke="#4a3a2a" stroke-width="1.5" fill-opacity="{0.95 if e["sobrado"] else 0.8}"/>')
        if e['sobrado']:
            o.append('<polygon points="' + ' '.join('%.1f,%.1f' % T(*p) for p in P) + '" fill="url(#hach)" stroke="none"/>')
        a, b = frente_seg(e)
        o.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#2f5d8a" stroke-width="4"/>' % (*T(*a), *T(*b)))
        o.append('<text x="%.0f" y="%.0f" class="rot">%s</text>' % (*T(e['cx'], e['cz'] - .6), e['id']))
        o.append('<text x="%.0f" y="%.0f" class="rot2">%s · %g×%g</text>' % (*T(e['cx'], e['cz'] + .9), e['tipo'], e['w'], e['d']))
    # norte, escala e Nikos
    nx, nz = T(-43.5, -117)
    o.append(f'<g transform="translate({nx:.0f},{nz:.0f})"><polygon points="0,-22 9,8 0,2 -9,8" fill="#4a3a2a"/><text x="0" y="26" class="rot">N</text></g>')
    sx, sz = T(-93, -74)
    o.append(f'<g transform="translate({sx:.0f},{sz:.0f})"><rect width="{10 * S}" height="6" fill="#4a3a2a"/><rect width="{5 * S}" height="6" fill="#f4ecd8" stroke="#4a3a2a"/><text x="0" y="-5" class="esc">0</text><text x="{10 * S}" y="-5" class="esc">10 u ≈ 10 m</text></g>')
    px, pz = T(-58, -84.5)
    o.append(f'<circle cx="{px:.0f}" cy="{pz:.0f}" r="{0.55 * S:.1f}" fill="#7a3b2a"/><text x="{px + 12:.0f}" y="{pz + 4:.0f}" class="esc">Nikos (ombro ≈ 1,1 u)</text>')
    o.append('<defs><pattern id="hach" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#4a3a2a" stroke-width="1.2" opacity=".45"/></pattern></defs>')
    o.append('</svg>')
    return '\n'.join(o)

def tabela_casas(alt):
    linhas = []
    for e in alt['itens']:
        if e['cat'] != 'casa': continue
        k = 'casas/' + e['tipo'] + '_' + NOME[e['tipo'][:3]]
        m = MED.get(k, {})
        porta = m.get('portas') or []
        p = ('%.2f' % (porta[-1][1] - porta[-1][0])) if porta else '—'
        frente = {'S': 'sul (margem)', 'N': 'norte (rua norte)', 'L': 'leste (rua leste)', 'O': 'oeste (rua oeste)', None: 'sudoeste (chanfro)'}[e['frente']]
        linhas.append(f"<tr><td>{e['id']}</td><td>{e['tipo']}</td><td>{e['w']} × {e['d']}</td><td>{frente}</td><td>{'%+.1f°' % ((e['rot'] - ROT.get(e['frente'], e['rot'])) if e['frente'] else e['rot'])}</td>"
                      f"<td>{m.get('beiral', '—')}</td><td>{m.get('cumeeira', '—')}</td><td>{p}</td><td>{round(razao_coberta(e['tipo']) * 100)}%</td><td>{e['nota']}</td></tr>")
    return ('<table><thead><tr><th>Casa</th><th>Modelo</th><th>Lote (frente × fundo, u)</th><th>Fachada para</th><th>Giro</th><th>Beiral medido</th><th>Cumeeira medida</th><th>Porta livre medida</th><th>Coberto do lote</th><th>Papel</th></tr></thead><tbody>'
            + ''.join(linhas) + '</tbody></table>')

def outros(alt):
    return '<ul>' + ''.join(f"<li><b>{e['id']}</b> · {e['nota']}</li>" for e in alt['itens'] if e['cat'] != 'casa') + '</ul>'

def pagina(alts, evs):
    css = '''body{font:15px/1.45 system-ui,Segoe UI,sans-serif;margin:0;background:#faf6ec;color:#2e261d}main{max-width:1200px;margin:auto;padding:16px}
h1{font-size:1.45em;margin:.2em 0}h2{font-size:1.2em;margin:1.2em 0 .3em;border-top:2px solid #d8c7a8;padding-top:.6em}
svg{width:100%;max-width:760px;display:block;height:auto;border:1px solid #c9b896;background:#f4ecd8}.viz{font-size:12px;fill:#7a6a50}.rua{font-size:15px;fill:#6a5530;font-weight:600}.rua2{font-size:12px;fill:#6a5530}
.rio{font-size:13px;fill:#2b5f80;font-style:italic}.rot{font-size:13px;font-weight:700;text-anchor:middle;fill:#2e261d}.rot2{font-size:10.5px;text-anchor:middle;fill:#2e261d}.esc{font-size:12px;fill:#2e261d}
table{border-collapse:collapse;font-size:13px;width:100%;margin:.5em 0}td,th{border:1px solid #d8c7a8;padding:3px 6px;text-align:left;vertical-align:top}th{background:#efe2bf}
.leg span{display:inline-block;width:14px;height:14px;vertical-align:middle;margin:0 4px 0 12px;border:1px solid #6d5a44}.aviso{background:#fbe3d6;border-left:5px solid #b5603a;padding:8px 12px}
.num{display:flex;gap:14px;flex-wrap:wrap}.num div{background:#efe6cf;padding:6px 10px;border-radius:6px}'''
    h = [f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nikos 2.0 · block_022 · três alternativas (Etapa 0)</title><style>{css}</style></head><body><main>']
    h.append('<h1>Quarteirão experimental block_022 · três alternativas de implantação</h1>')
    h.append('<p>Etapa 0 · 06/12/2026 · plantas esquemáticas em escala real (1 u ≈ 1 m), vistas de cima, norte para cima. Polígono da Planta C v1.6 sem alteração. Nada foi implantado no jogo.</p>')
    h.append('<p class="leg">Legenda:<span style="background:#c9a37e"></span>casa<span style="background:#b5603a"></span>loja ou oficina<span style="background:repeating-linear-gradient(45deg,#c9a37e 0 3px,#8b7a5a 3px 4px)"></span>casa com sobrado'
             '<span style="background:#d9cfa0"></span>pátio privado (fechado)<span style="background:#efe2bf"></span>viela<span style="background:#6d5a44"></span>muro de 2,2 u<span style="background:#2f5d8a"></span>fachada com porta</p>')
    h.append('<p class="aviso"><b>Atenção à escala:</b> todas as casas candidatas são baixas para o Nikos. Beiral medido 1,9–2,5 u (faixa pedida: pé-direito 3,0–3,4), porta livre 1,7–2,0 u (faixa: 2,1–2,4), sobrado com cumeeira 5,0–5,6 u (faixa: beiral 5,8–6,5). '
             'As plantas abaixo valem para as casas corrigidas, porque a correção proposta muda só alturas (paredes, portas, janelas), não o tamanho dos lotes.</p>')
    for alt, ev in zip(alts, evs):
        h.append(f'<h2>{alt["nome"]}</h2><p>{alt["resumo"]}</p>')
        h.append(svg(alt, ev))
        p = ev['pct']
        h.append(f'<div class="num"><div>Área do quarteirão: <b>{ev["area"]} u²</b></div><div>Coberto (telhados): <b>{p["coberto"]}%</b></div><div>Pátios privados (dentro e fora das casas): <b>{p["patios_total"]}%</b></div>'
                 f'<div>Vielas: <b>{p["vielas"]}%</b></div><div>Muros e sobras: <b>{p["muros_residuos"]}%</b></div><div>Muro de 2,2 u: <b>{ev["muro_m"]} u</b></div></div>')
        h.append(tabela_casas(alt)); h.append(outros(alt))
        if ev['problemas']: h.append('<p class="aviso">Conferência geométrica: ' + '; '.join(ev['problemas']) + '</p>')
        else: h.append('<p>Conferência geométrica: tudo dentro do polígono, sem sobreposição além das paredes compartilhadas.</p>')
    h.append('<p style="font-size:12px;color:#6a5a40">Medidas de beiral, cumeeira e porta tiradas dos próprios GLBs do Codex (06/12/2026), sem usar a escala declarada. "Coberto" = projeção real das telhas de cada casa sobre o lote. Os percentuais de composição são referência visual, não dado arqueológico.</p>')
    h.append('</main></body></html>')
    return '\n'.join(h)

if __name__ == '__main__':
    alts = [alt_a(), alt_b(), alt_c()]
    evs = [avaliar(a) for a in alts]
    for a, e in zip(alts, evs): print(a['id'], json.dumps(e, ensure_ascii=False))
    if len(sys.argv) > 1:
        open(sys.argv[1], 'w', encoding='utf-8').write(pagina(alts, evs))
        json.dump([dict(id=a['id'], itens=a['itens'], muros=a['muros']) for a in alts], open(os.path.join(AQUI, 'propostas.json'), 'w'), indent=1)
