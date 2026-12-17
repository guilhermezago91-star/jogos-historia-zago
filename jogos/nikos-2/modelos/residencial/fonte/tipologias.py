"""Medidas em unidades do jogo. Frente do lote em y local = 0."""

NOMES = ['Popular', 'PatioPopular', 'Intermediaria', 'Abastada', 'Artesao',
         'Comerciante', 'Periferica']
ALTURAS = [2.18, 2.3, 2.7, 3.0, 2.5, 2.5, 2.25]
ACESSO = ['Cenográfica', 'Porta interativa futura', 'Interior futuro', 'Interior futuro',
          'Porta interativa futura', 'Interior futuro', 'Cenográfica']
PORTA = [0.95, 1.05, 1.38, 1.45, 1.05, 1.36, 1.02]

# Cada ala: função, x inicial, y inicial, x final, y final, orientação da cumeeira.
# As fachadas para o pátio são indicadas por F (frente), R (direita), L ou B (fundo).
TIPOS = [
    (1,'A',5,7,'Estreita geminada',[
        ('Sala comum',.34,1.88,4.64,6.58,'y','F')]),
    (1,'B',7,5,'Esquina com porta no lado maior',[
        ('Sala comum',.40,.48,5.22,4.57,'x','F')]),
    (1,'C',5,7,'Soleira elevada',[
        ('Sala e depósito',.40,1.45,4.55,6.5,'x','F')]),
    (2,'A',6,8,'Pátio em L',[
        ('Sala doméstica',.40,4.8,5.55,7.53,'x','F'),
        ('Serviço e guarda',.42,1.04,2.26,4.76,'y','R')]),
    (2,'B',8,6,'Frente larga e pátio descentrado',[
        ('Sala doméstica',.46,2.25,3.56,5.57,'y','R'),
        ('Serviço sob beiral',3.58,3.63,7.48,5.53,'s','F')]),
    (2,'C',6,8,'Geminada com entrada recuada',[
        ('Habitação de fundo',.29,4.76,5.58,7.57,'x','F'),
        ('Cozinha junto à divisa',3.63,1.62,5.61,4.72,'y','L')]),
    (3,'A',8,9,'L com cozinha e despensa',[
        ('Dormir e conviver',.46,5.59,7.52,8.46,'x','F'),
        ('Cozinha e despensa',.46,1.03,3.12,5.55,'y','R')]),
    (3,'B',9,10,'U compacto com alpendre curto',[
        ('Sala e dormitório',.48,6.7,8.48,9.46,'x','F'),
        ('Despensa',.48,1.8,2.85,6.66,'y','R'),
        ('Cozinha',6.61,2.4,8.48,6.65,'s','L')]),
    (3,'C',8,9,'Pátio e alas em duas cotas',[
        ('Ala superior',.46,5.62,7.52,8.5,'x','F'),
        ('Cozinha e guarda',.49,1.04,3.14,5.56,'y','R')]),
    (4,'A',12,13,'U com recepção e galeria doméstica',[
        ('Recepção e sala de leitos',.58,8.26,11.42,12.39,'x','F'),
        ('Serviço e despensa',.58,1.76,3.77,8.23,'y','R'),
        ('Sala de convivência',8.77,3.0,11.43,8.23,'y','L')]),
    (4,'B',14,11,'L largo com andron lateral',[
        ('Recepção e dormitório',.55,6.53,13.38,10.43,'x','F'),
        ('Andron e serviço',.58,1.55,4.5,6.5,'y','R')]),
    (4,'C',12,13,'Sobrado parcial com escada no pátio',[
        ('Recepção e sala familiar',.56,8.14,11.44,12.43,'x','F'),
        ('Ala de serviço',.58,1.65,3.82,8.09,'y','R'),
        ('Ala privada',8.81,2.08,11.43,8.08,'y','L')]),
    (5,'A',8,9,'Olaria leve com pátio de secagem',[
        ('Oficina de olaria',.48,.44,4.74,3.75,'x','F'),
        ('Habitação e depósito',.48,5.45,7.47,8.48,'x','F')]),
    (5,'B',6,7,'Bancada seca compacta',[
        ('Oficina seca',.37,.43,3.94,3.15,'s','F'),
        ('Habitação com guarda',.39,4.15,5.58,6.55,'x','F')]),
    (5,'C',9,10,'Carpintaria de esquina',[
        ('Carpintaria',.44,.62,4.75,4.38,'y','L'),
        ('Habitação e estoque',4.84,5.65,8.52,9.45,'x','F'),
        ('Telheiro de madeira',.45,6.72,3.35,9.43,'s','R')]),
    (6,'A',7,9,'Loja para a rua e moradia nos fundos',[
        ('Loja',.47,.40,4.88,3.31,'x','F'),
        ('Moradia',.49,6.08,6.51,8.54,'x','F'),
        ('Estoque lateral',.48,3.35,2.58,6.04,'y','R')]),
    (6,'B',9,8,'Frentes independentes na esquina',[
        ('Loja de esquina',.49,.45,4.54,3.98,'y','L'),
        ('Estoque',.49,4.01,3.41,7.53,'s','R'),
        ('Moradia lateral',5.22,4.27,8.54,7.53,'x','R')]),
    (6,'C',9,9,'Dois postigos e estoque lateral',[
        ('Loja de dois postigos',.5,.50,6.75,3.48,'x','F'),
        ('Moradia',2.61,6.05,8.5,8.54,'x','F'),
        ('Estoque',.47,4.14,2.52,8.54,'y','R')]),
    (7,'A',11,12,'Horta com moradia lateral',[
        ('Moradia',.60,1.13,5.83,6.19,'x','F'),
        ('Anexo de ferramentas',.66,8.41,3.85,11.36,'s','R')]),
    (7,'B',12,12,'Horta e anexo de trabalho',[
        ('Moradia',5.12,1.31,11.38,6.1,'x','L'),
        ('Anexo de trabalho',.64,6.8,4.85,11.38,'y','R')]),
    (7,'C',10,14,'Horta em patamar',[
        ('Moradia',.53,2.35,5.93,7.72,'x','F'),
        ('Anexo alto',.55,9.6,3.78,13.33,'s','R')]),
]
