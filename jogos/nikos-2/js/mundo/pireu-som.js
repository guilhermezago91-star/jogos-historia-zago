// Ambiente local do Pireu. O primeiro gesto libera áudio no navegador.
export function ambientePorto() {
  const som = new Audio('modelos/pireu/porto.mp3');
  som.loop = true;
  som.volume = 0;
  const botao = document.createElement('button');
  botao.id = 'somPireu';
  botao.className = 'ghost';
  botao.hidden = true;
  document.body.append(botao);
  let ligado = true, perto = false, pendente = false;
  function rotulo() {
    botao.textContent = !ligado || som.paused ? 'Ouvir porto' : 'Silenciar porto';
    botao.setAttribute('aria-pressed',String(ligado && !som.paused));
  }
  function iniciar() {
    if (!ligado || !som.paused || pendente || document.hidden) return;
    pendente = true;
    som.play().catch(() => {}).finally(() => { pendente = false; rotulo(); });
  }
  botao.onclick = () => {
    ligado = som.paused;
    if (ligado) iniciar(); else som.pause();
    botao.blur(); rotulo();
  };
  function liberar(e) { if (e.target !== botao && perto) iniciar(); }
  document.addEventListener('keydown',liberar);
  document.addEventListener('pointerdown',liberar);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) som.pause(); else if (perto) iniciar();
    rotulo();
  });
  rotulo();
  return (dt,dist,noite,conversa) => {
    const agora = dist < 64;
    if (agora !== perto) {
      perto = agora;
      if (perto) iniciar(); else som.pause();
      rotulo();
    }
    botao.hidden = !perto || conversa;
    const volume = Math.min(1,Math.max(0,(64-dist)/38)) * (noite ? .09 : .72) * (conversa ? .12 : 1);
    const v = som.volume + (volume-som.volume)*Math.min(1,dt*6);
    if (Math.abs(som.volume-v)>.0001) som.volume=v;
  };
}
