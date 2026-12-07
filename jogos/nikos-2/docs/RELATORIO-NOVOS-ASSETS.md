# Relatório — modelos novos do Nikos 2.0 (D-078, 07/12/2026)

Branch: `nikos-2-novos-assets-objetos-pessoas-animais` (sem push, sem merge). Capturas: `docs/img/novos-assets/`.

## Quantos modelos vieram

| Pasta | Arquivos | Usados | Não usados |
|---|---|---|---|
| objetos | 22 | 18 | 4 |
| pessoas | 3 | 3 | 0 |
| animais | 4 | 4 | 0 |
| **Total** | **29** | **25** | **4** |

## Preparação (cópias em `modelos/jogo/`, originais intactos)

Triângulos antes → depois (Blender 4.5, em lote): estela 80.000 → 8.000 · krater volutas (`greek_jar_2`) 93.248 → 6.000 · lira grega 77.172 → 6.000 · kylix de museu 70.712 → 5.000 · ânfora figuras negras 47.111 → 5.000 · rack de ânforas 46.632 → 9.000 · bell-krater 40.240 → 5.000 · boi 61.548 → 6.500 · vaca 60.435 → 6.500 · ovelha 53.429 → 5.500 · cordeiro 53.132 → 4.500 · hoplita 31.252 → 7.500 · general 25.548 → 7.000 · arqueiro 21.416 → 6.500. Os demais já eram leves e ficaram como vieram. Texturas até 1024 px em JPEG; o tear foi de 8 MB para 2,5 MB. Objetos ajustados à escala real (jarra 0,70 m, aulo 0,55 m, estela 1,7 m, braseiro 1,0 m, tear 1,8 m).

## Onde entraram

| Lugar | O que | Modelos |
|---|---|---|
| Barraca de vasos do mercado | cinco vasos na mesa e uma prateleira atrás | black-figure-amphora, bell-krater, greek_jar_2, 1915_718_kylix, ancient_greek_jar, amphorae-rack |
| Taverna do Cerâmico | lamparinas nas mesas, krater, kylix no balcão, prateleira de ânforas | clay-oil-lamp ×3, bell-krater, 1915_718_kylix, amphorae-rack |
| 3 oficinas do Cerâmico | prateleira e louça secando ao lado de cada uma | amphorae-rack, greek_jar, ancient_greek_jar, bell-krater, greek_jar_2 |
| 4 santuários de rua (0 A.D.) | altar de mármore na frente e um braseiro | marble-altar ×4, bronze-brazier ×4 |
| Cemitério do Cerâmico | quatro estelas funerárias | grabstele__abschied_ |
| Odeão de Péricles | mesa com duas liras e um aulo | greek_lyre, lyre, ancient_greek_aulos |
| Strategeion (ágora) | dois escudos de hoplita junto à porta | hoplite-shield |
| Cerâmico, ao lado da oficina 2 | tear de pesos ao ar livre | greco-roman_loom |
| Dípilo | dois hoplitas de guarda | greek-hoplite |
| Ágora | um arqueiro de guarda e outro patrulhando (polícia cita) | greek-archer |
| Pnyx | um estratego | greek-general |
| Grande Altar (Acrópole) | ovelha nova e uma novilha para o sacrifício | sheep, dairy-cow |
| Santuário de Dioniso | touro do sacrifício | bull |
| Campo (curral/sítio, olival, lavouras) | 8 ovelhas, 3 cordeiros, 4 vacas, 1 boi, que pastam e dão passeios curtos | sheep, lamb, dairy-cow, bull |

## Provisórios substituídos

- Cinco vasos pintados provisórios da barraca de vasos (`vaso-pintado-mercado`): removidos da cena depois que os modelos novos carregam.
- A ovelha do 0 A.D. do Grande Altar: trocada pela ovelha nova (a antiga volta se a nova falhar).
- O que não foi trocado de propósito: braseiros procedurais da Tólos e da Heliaia (são geometria misturada com colisão e fogo animado), cálices do 0 A.D. da taverna (ficam ao lado dos novos), teares de Nikos (ligados à mãe tecendo e a um cartão da missão), cão e burro do 0 A.D. (não há modelo novo de cão ou burro).

## Não aproveitados

- `ancient_greek_vase.glb`: licença **CC BY-NC-SA 4.0** (não comercial). **Decisão sua.**
- `Barrel.glb`: barril de aduelas é anacrônico em Atenas (usavam pítoi e ânforas); sem licença registrada.
- `FireTorch01_Art.glb`: dois triângulos (cartão plano), sem licença registrada.
- `doric-column.glb`: os prédios já têm colunas; repetir só poluiria. Pode servir depois para um monumento votivo.
- Não há modelos de mulheres, crianças, comerciantes, artesãos, cavalos, burros, cães ou galinhas: a diversidade de pessoas ficou em soldados (hoplita, arqueiro, general).

## Problemas encontrados

- Metal saía preto no jogo (sem mapa de reflexos): metalicidade limitada a 0,3.
- O touro tem textura muito escura (fica quase preto na luz do jogo).
- Os escudos do Strategeion aparecem de lado, como fatias finas, vistos de certos ângulos; os rótulos do hoplita no escudo (tridente) são de um modelo genérico.
- O tear traz uma lajota de base e um pano vermelho e branco que não conferem com a casa de Nikos; só foi testado ao ar livre.
- O aulo é só duas varetas; vale a pena apenas de perto.
- Renderização por software no Chrome do app: 1 a 10 quadros por segundo; **desempenho real em computador da escola e celular não medido**.
- Chaves antigas de cache do navegador escondiam as mudanças até recarregar com cache limpo.

## Testes

`tests/novos-assets.js` 20/20 e suíte de fumaça 259/259 (detalhes em `TESTES.md`).
