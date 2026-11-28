/** Retorna uma cópia das alternativas em ordem aleatória para recuperação ativa. */
export function embaralharAlternativas(pergunta) {
  return pergunta.opcoes
    .map((texto, indice) => ({ texto, correta: indice === pergunta.correta }))
    .sort(() => Math.random() - 0.5);
}
