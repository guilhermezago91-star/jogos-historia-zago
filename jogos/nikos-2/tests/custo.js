// Custo de desenho (NÃO é FPS real): mediana de 30 × render + gl.finish em poses fixas, com a mesma janela e a mesma câmera.
// Roda na página aberta com #teste, depois de apertar "Começar a missão":
//   const c = await import('/jogos/nikos-2/tests/custo.js?' + Date.now()); await c.medir()
// Compare antes e depois de uma mudança na MESMA janela (ex.: 1366 × 768).

const N = () => window.__nikos2;

export async function medir(rodadas = 3) {
  const { P, CASA, MIS, etapa, CAM, renderer } = N(), gl = renderer.getContext();
  const alvoDaEtapa = s => { const a = MIS.s; MIS.s = s; const t = etapa().alvo(); MIS.s = a; return t; };
  const sac = alvoDaEtapa(3), cont = alvoDaEtapa(7);
  const poses = {
    'casa, olhando o tear (oeste)': [CASA.x - 1, CASA.z + 0.5, -Math.PI / 2],
    'casa, pátio e cozinha (leste)': [CASA.x + 3, CASA.z + 0.8, Math.PI * 0.9],
    'acrópole, sacerdotisa': [sac[0], sac[1] + 3, Math.PI],
    'hermas, contador': [cont[0], cont[1] + 3, Math.PI],
    'cerâmico, oficinas (praça)': [-147.5, -41, 2.4],
    'cerâmico, pátio do Dípilo': [-153.0, -125.4, 0.4],
    'cerâmico, ruas das casas': [-145, -62, Math.PI / 2],
    'dípilo, saída para a Academia (fora)': [-163, -137, -2.2],
    'oficinas fora do Dípilo': [-176, -150, 2.3],
    'academia, chegada pela estrada': [-238, -189, -2.45],
    'ágora, centro olhando o mercado': [-35, -22, Math.PI / 2],
    'ágora, diante do Bouleutério': [-50, -21, -Math.PI / 2],
    'ágora, estoas do norte': [-30, -52, Math.PI],
    'ágora, Tholos': [-50, -7, -2.3],
    'ágora, estoa sul e Heliaia': [-40, 4, 0.2],
    'ágora, fonte': [1, 14, 0],
    'ágora, Hefesteion': [-72, -38, -Math.PI / 2],
    'ágora, vista geral (sudeste)': [-8, 8, -2.4]
  };
  const salvo = { x: P.x, z: P.z, face: P.face, locked: P.locked };
  const R = {};
  P.locked = false;
  for (const [nome, [x, z, face]] of Object.entries(poses)) {
    const med = [];
    for (let r = 0; r < rodadas; r++) {
      P.x = x; P.z = z; P.face = face; CAM.snap = true; N().simular(40);
      const a = [];
      for (let i = 0; i < 30; i++) { const t = performance.now(); N().desenhar(); gl.finish(); a.push(performance.now() - t); }
      a.sort((p, q) => p - q); med.push(a[15]);
    }
    const inf = renderer.info.render;
    med.sort((p, q) => p - q);
    R[nome] = { ms: +med[Math.floor(med.length / 2)].toFixed(1), chamadas: inf.calls, trianguloMil: Math.round(inf.triangles / 1000) };
  }
  Object.assign(P, salvo);
  return R;
}
