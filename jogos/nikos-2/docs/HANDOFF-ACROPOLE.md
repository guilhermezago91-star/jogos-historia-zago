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

## Fase A das esculturas: peça de teste APROVADA; falta o resto (14/12/2026)

- Abrir `jogo.html?partenon=novo&esculturas=novas`. D-106. Fotos: `entregas/partenon-esculturas/` (pasta principal).
- Feito: Hefesto, Zeus e Atena no frontão leste e uma métopa do centauro (lado sul, perto do canto leste).
- Escaneamentos de origem (22,5 MB) fora do Git: baixar de novo pelos endereços da `LICENCA-esculturas-antigas.txt` e salvar como `metopa2.glb`, `artemisio.glb` e `jupiter.glb`.
- No Zenodo, do mesmo autor e licença a conferir em cada ficha: outras métopas sul (III a IX, XXVI, XXIX a XXXI), trechos do friso, Héstia, deusa K, cavalo de Selene. Gigantes, amazonas e Troia ainda não procurados. **Pedir autorização antes de baixar.**
- A melhorar: rosto do guerreiro da métopa (sem boca definida) e pequena mancha no joelho dele.
- **Ok dele em 14/12/2026:** terminar o resto das esculturas no mesmo estilo; "não precisa ser perfeito". Depois ele pediu para parar, porque ia para casa.
- **Onde parou:** nada do resto foi modelado. Plano: pôr esqueleto no Bronze de Artemísio e usar o cavalo com ossos do 0 A.D. (`0ad-assets/.../art/meshes/skeletal/horse.dae`) para variar poses, sem baixar nada novo. `props/statue_aphrodite_small.dae` serve de figura feminina vestida.
- **Ordem:** dois frontões, métopas dos quatro temas, friso, pôr no jogo, comparar com a prancha, testar.
- Os arquivos de trabalho ficam em pasta temporária e podem sumir: refazer com o roteiro `partenon-esculturas-antigas.py`.
- A fase B (Erecteion) só começa depois da A.

## Próximas fases (não começadas)
3 Erecteion com Cariátides · 4 Grande Altar e cerimônia (perguntar o tamanho: as pranchas divergem) · 5 chão do planalto · 6 Brauronion, Zeus Polieus, Arréforion e muro norte.
