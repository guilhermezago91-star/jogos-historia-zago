# Passagem — Paridade da Casa, da Ágora e do Cerâmico

01/12/2026 · Codex · Branch `nikos-2-paridade` · Base `1b2e5e0`

## Onde retomar

O protótipo atual abre em `jogos/nikos-2/jogo.html`. A referência original está em `jogos/nikos/index.html`. A Pnyx continua documentada em [HANDOFF-PNYX.md](HANDOFF-PNYX.md). Esta rodada recupera elementos das regiões existentes antes de iniciar outra migração regional.

- **D-054 — Personagens.** Nikos usa o corpo original, com animações por velocidade, silhueta por oclusão e gesto de voto na Pnyx. A patrulha da Ágora recuperou os três GLBs do equipamento, com reserva procedural. Foram recuperados também vestuário, poses com recipientes e dobras das túnicas da Pnyx. O piso visual da Panatenaica na Ágora foi alinhado aos pés.
- **D-055 — Cerâmica e decoração.** Vasos pintados, prensa de azeite, ânfora decorativa, taças, barraca de queijo e mel, objetos de trabalho, detalhes domésticos e vegetação recuperados. Os recursos embutidos são lidos do original como dados.
- **D-056 — Mercadorias e oficina.** Barracas com os modelos originais. O último vaso volta à prateleira ao continuar a partida, com pagamento limitado ao primeiro vaso. Luz local na boca do forno.

## Verificação

`tests/fumaca.js`: 233 de 233 no Chrome de desktop automatizado. Verificados também o carregamento dos alimentos, o vaso após recarregar e continuar, o pagamento único e os substitutos dos personagens quando um GLB falha. Detalhes em [TESTES.md](TESTES.md) e [DECISOES.md](DECISOES.md). Celular físico segue pendente.

## Pendências para consulta

Biga decorativa, movimento do varal, brilho da lamparina do pátio, distribuição completa de oliveiras, loureiros e mato, e oclusão das copas. Os animais recuperados usam deslocamento simples. Armazéns, santuários em escala urbana e sons ambientais ficam para etapas próprias. O roteiro não fixa qual região vem depois.

Linha para o diário: 01/12/2026 | Codex | Nikos 2.0 | D-054 a D-056, paridade nas regiões já migradas e passagem na branch nikos-2-paridade | 233/233 no Chrome.

## Terceira rodada — lote concluído

- Casa: varal com tecido ondulado e movimento, lamparina com brilho no pátio e fio de lã na roca e no fuso.
- Cerâmico: lamparinas da taverna, martelo do ferreiro, ânfora do oleiro e deslocamento com pausas e gestos dos animais.
- Próximas pendências: biga, distribuição completa da vegetação, oclusão das copas e eventual expansão do inventário da Ágora. A Pnyx está fora desta rodada.

