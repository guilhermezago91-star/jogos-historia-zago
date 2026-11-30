// Estado compartilhado do jogador. O estado da missão fica em missao/missao.js; o da câmera, em jogador/camera.js.
export const P = {
  x: 0, z: 0, y: 0,
  face: 0,          // direção do corpo (rad): avanço = (sin face, cos face)
  locked: false,    // true durante diálogo ou atividade: teclado não move Nikos
  andou: 0          // distância percorrida (teste)
};
