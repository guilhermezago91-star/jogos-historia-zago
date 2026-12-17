# Acrópole: arrumação em fases (passagem)

Roteiro completo aprovado pelo professor: `entregas/PROMPT-Acropole-arrumar-tudo.md` (pasta principal). Branch `nikos-2-partenon-interior`, a partir de `a440ece` (nikos-2-paridade). Pasta `wt-nikos-partenon`. Nada enviado ao GitHub.

## Decisões do professor (14/12/2026)
- Partenon **aberto**: Nikos entra andando. Interior primeiro, depois o exterior.
- **Cariátides prontas** (fase 3), mesmo tendo terminado um pouco depois de 415 a.C.
- Fazer no modelo Sonnet.

## Fase 1: peça de teste, aguardando o ok dele
Só com `?partenon=novo`. Sem a chave, o jogo fica como antes.

- `js/mundo/partenon-aberto.js`: paredes, pórtico oeste, sala do tesouro (4 jônicas), colunata em U, teto de madeira, espelho d'água, braseiros, oferendas, colisões, pisos, luz e câmera.
- `js/mundo/acropole.js`: sem a cela maciça e sem o colisor único; estátua 0,6 u mais a leste, com reflexo no ouro; guarda junto da porta.
- Missão de Atena e visita livre: o ponto passa a ser o guarda, lá dentro; ao terminar, Nikos continua no templo.
- `tests/partenon.js`: 27 de 27 (1366 × 768). `acropole-teatro` 40 de 40; `fumaca` (modo atual) 283 de 283.
- Fotos: `entregas/partenon-fase1/` (pasta principal).

### Mudanças de texto (só no modo novo), para ele aprovar
- "O guarda abre a grande porta. Lá dentro, só a luz das lamparinas" → "O guarda recebe você. Aqui dentro, a luz é pouca: a da porta e a dos braseiros."
- Botões "Sair do templo / Sair do Partenon" → "Continuar / Voltar a passear"; "Visitar o Partenon" → "Conversar com o guarda"; "Entrar no Partenon" → "Falar com o guarda".

### Diferenças da prancha
- Teto de madeira pelos cortes; o jogo antigo tinha caixotões azuis com estrelas. Reconstrução hipotética.
- Grades do pórtico oeste (opistódomo) não representadas: as duas portas ficam abertas.
- Paredes com faixa pintada em meandro, sem os painéis com figuras do corte 2.

### A conferir antes de ligar por padrão
- Desempenho em computador de escola e no celular.
- Pórtico oeste: a câmera fica entre as colunas, que tapam a tela e estouram no branco (tratar junto com o exterior, fase 2).
- Braseiro pode passar na frente de Nikos no corredor das colunas.

## Fase 2: lado de fora, peça de teste aguardando o ok dele

O interior (fase 1) foi aprovado por ele. Ainda só com `?partenon=novo`; ligar por padrão quando ele aprovar o prédio inteiro.

- `js/mundo/partenon-exterior.js`: degraus, colunas caneladas (as do oeste desbotam com Nikos no pórtico), entablamento, métopas, friso, frontões, telhado, acrotérios. D-105.
- `modelos/acropole/partenon-esculturas.glb` + `docs/modelagem/partenon-esculturas.py`.
- `tests/partenon.js`: 30 de 30. Fotos antes e depois em `entregas/partenon-fase2/`.
- Diferenças: figuras simples (sem rosto detalhado), 4 cenas de métopa e 2 trechos de friso repetidos, telhado liso com nervuras; sem as grades dos pórticos.

## Parada de 14/12/2026

O professor parou o trabalho aqui para continuar em outra conversa, com o modelo Opus: **refazer as esculturas**, depois o **Erecteion com as Cariátides**. O resto do lado de fora não foi aprovado nem reprovado. Prompt da nova conversa: `entregas/PROMPT-Esculturas-Erecteion.md` (pasta principal).

## Fase A das esculturas: aprovada (14/12/2026)

- Abrir `jogo.html?partenon=novo&esculturas=novas`. D-106 (peça aprovada) e D-107 (o resto). Fotos: `entregas/partenon-esculturas/` (pasta principal).
- Refazer os arquivos: baixar `artemisio.glb` pelo endereço da `LICENCA-partenon-figuras.txt` e rodar `docs/modelagem/partenon-esculturas-completas.py` (modo `previa` gera fotos; `final` gera os GLBs, uns 8 minutos). As malhas do 0 A.D. vêm de `0ad-assets`.
- Pequenos defeitos conhecidos: calcanhares soltos em algumas figuras, rosto do guerreiro da métopa Sul II sem boca.
- Falta: crédito no Livro, computador da escola, celular e o ok dele para ligar por padrão.
- O professor aprovou em 14/12/2026.

## Fase B, Erecteion: aprovada e ligada por padrão (14/12/2026)

- Vale no `jogo.html` normal: Partenon aberto, esculturas e Erecteion. Voltam atrás com `?partenon=antigo`, `?esculturas=antigas`, `?erecteion=antigo`. D-108. Fotos: `entregas/erecteion-fase-b/` (pasta principal).
- Planta C v1.8 (lote 18 × 15) e créditos no Livro: feitos. Falta testar em computador da escola e celular.
- Pedido dele: "depois do erecteion vamos subir no nikos paridade". Juntar na `nikos-2-paridade` depois do teste completo. Push para o GitHub só com "pode subir".
- Parcial: desnível do terreno, interior, frontões dos pórticos norte e leste.

## Próximas fases (não começadas)
4 Grande Altar e cerimônia (perguntar o tamanho: as pranchas divergem) · 5 chão do planalto · 6 Brauronion, Zeus Polieus, Arréforion e muro norte.
