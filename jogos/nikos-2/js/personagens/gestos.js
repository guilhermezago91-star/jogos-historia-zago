// Um gesto de vez em quando: a pessoa faz o movimento inteiro uma vez, volta ao que fazia, espera e repete.
// Usa os movimentos que já vêm no UAL1_leve.glb (animado.js). Sem o corpo animado, não faz nada.
// Chamar a cada quadro, na tarefa da pessoa: gesto(segundos, pode). Quando pode = false, o gesto para.
export function gestoDeVezEmQuando(f, clipe, { pausa = 5, ritmo = 1 } = {}) {
  let proximo = 0, antes = 0;
  const espera = t => t + pausa * (.8 + Math.random() * .5);
  return (t, pode = true) => {
    if (!f.man) return;
    const dt = Math.min(.1, t - antes); antes = t;
    (f.gestos || (f.gestos = {}))[clipe] = ritmo;          // toca uma vez só, neste ritmo
    if (!proximo) proximo = t + pausa * Math.random();
    if (f.forceAnim === clipe) {
      if (!pode || (f.cur === clipe && f.curA.paused)) { f.forceAnim = null; proximo = espera(t); }
    } else if (pode && t >= proximo) f.forceAnim = clipe;
    // braços posados pelo jogo (tarefas) saem de cena aos poucos durante o gesto e voltam aos poucos depois
    f.pesoBracos = Math.max(0, Math.min(1, (f.pesoBracos ?? 1) + (f.forceAnim === clipe ? -dt : dt) * 3.5));
  };
}
