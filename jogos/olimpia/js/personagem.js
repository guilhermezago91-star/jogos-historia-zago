/** Controla o posicionamento do personagem sem acoplar a lógica à prova. */
export function posicionarPersonagem(elemento, percentual) {
  if (elemento) elemento.style.left = `${percentual}%`;
}

export function prepararPersonagem(seletor = '#athlete') {
  const elemento = document.querySelector(seletor);
  if (!elemento) return null;
  elemento.setAttribute('draggable', 'false');
  return elemento;
}
