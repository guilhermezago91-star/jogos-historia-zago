// D-153: peças paradas não são recalculadas e peças iguais são desenhadas juntas, sem mudar o que se vê.
// Roda na página aberta com #teste, depois de "Explorar Atenas" e da cidade montada:
//   const t = await import('/jogos/nikos-2/tests/desempenho.js?' + Date.now()); (await t.rodar()).resumo

export async function rodar() {
  const n = window.__nikos2, s = n.scene, r = [];
  const ok = (nome, cond, info = '') => r.push({ nome, ok: !!cond, info });
  const esperar = ms => new Promise(f => setTimeout(f, ms));

  // 1. peça parada não é remontada
  n.simular(1); s.updateMatrixWorld();
  const compor = THREE.Matrix4.prototype.compose; let contas = 0;
  THREE.Matrix4.prototype.compose = function (...a) { contas++; return compor.apply(this, a); };
  s.updateMatrixWorld();
  THREE.Matrix4.prototype.compose = compor;
  ok('peças paradas não são recalculadas', contas < 2000, contas);

  // 2. todas as posições continuam certas depois de o jogo andar
  n.simular(240); s.updateMatrixWorld();
  const local = new THREE.Matrix4(), mundo = new THREE.Matrix4(); let erradas = 0, total = 0;
  s.traverseVisible(o => {
    if (!o.matrixAutoUpdate) return; total++;
    local.compose(o.position, o.quaternion, o.scale);
    if (o.parent) mundo.multiplyMatrices(o.parent.matrixWorld, local); else mundo.copy(local);
    if (mundo.elements.some((v, i) => Math.abs(v - o.matrixWorld.elements[i]) > 1e-3)) erradas++;
  });
  ok('posição de tudo o que aparece continua certa', erradas === 0, erradas + ' de ' + total);

  // 3. mover, trocar de grupo e recolocar levam os filhos junto
  const a = new THREE.Group(), b = new THREE.Group(), f = new THREE.Object3D(), neto = new THREE.Object3D();
  f.add(neto); neto.position.x = 1; a.add(f); s.add(a, b); s.updateMatrixWorld();
  const x = () => { s.updateMatrixWorld(); return neto.matrixWorld.elements[12]; };
  a.position.x = 10; ok('mover o grupo leva o que está dentro', x() === 11, x());
  b.position.x = 30; s.updateMatrixWorld(); b.add(f); ok('trocar de grupo atualiza', x() === 31, x());
  b.remove(f); b.position.x = 50; s.updateMatrixWorld(); b.add(f); ok('recolocar depois de o grupo andar atualiza', x() === 51, x());

  // escondido não é recalculado; quando volta, volta no lugar certo
  a.add(f); s.updateMatrixWorld(); a.visible = false; s.updateMatrixWorld();
  a.position.x = 70; neto.position.x = 2; s.updateMatrixWorld();
  ok('o que está escondido não é recalculado', neto.matrixWorld.elements[12] !== 72, neto.matrixWorld.elements[12]);
  a.visible = true; ok('o que volta a aparecer volta no lugar certo', x() === 72, x());
  a.visible = false; a.position.x = 80; a.updateMatrixWorld();
  ok('quem pede a conta de uma peça escondida recebe a conta', neto.matrixWorld.elements[12] === 82, neto.matrixWorld.elements[12]);
  const oculto = new THREE.Group(), dentro = new THREE.Object3D(); oculto.visible = false; oculto.position.x = 5; oculto.add(dentro); s.add(oculto); s.updateMatrixWorld();
  ok('o que nasce escondido é calculado uma vez', dentro.matrixWorld.elements[12] === 5, dentro.matrixWorld.elements[12]);
  s.remove(a, b, oculto);

  // 4. peças iguais juntas
  const J = n.juntas;
  if (!J) { ok('peças iguais são desenhadas juntas', false, 'sem juntas'); return fim(r); }
  for (let i = 0; i < 600 && !J.pronto; i++) await esperar(200);
  const forca = J.longe; J.longe = 0;   // os blocos são conferidos sem a regra das miudezas longe (D-154), testada adiante
  for (let i = 0; i < 200; i++) n.desenhar();
  const vivos = J.blocos.filter(q => q.ligado);
  ok('peças iguais são desenhadas juntas', J.pecas > 1000 && vivos.length > 100, J.pecas + ' peças em ' + J.blocos.length + ' blocos, ' + vivos.length + ' ligados');

  // um raio qualquer, de outra parte do jogo ou de outro teste, continua acertando as peças juntadas
  const alvos = vivos.slice(0, 60).map(q => q.pecas[0].o), comum = new THREE.Raycaster();
  const acertos = () => alvos.map(o => {
    const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
    comum.set(c.clone().add(new THREE.Vector3(0, 80, 0)), new THREE.Vector3(0, -1, 0));
    return comum.intersectObjects([o], false).length + ':' + comum.intersectObject(o, false).length;
  }).join();
  const comBloco = acertos(); J.forcar(true); const semBloco = acertos(); J.forcar(false);
  ok('um raio comum continua enxergando as peças juntadas', comBloco === semBloco && /[1-9]/.test(semBloco));

  const bloco = vivos.find(q => q.pecas.length > 2), [p, outra] = bloco.pecas.map(q => q.o);
  const desenhada = o => o.layers.mask === 1;
  p.visible = false; n.desenhar();
  ok('peça que some: o bloco sai e as outras voltam uma a uma', !bloco.m.visible && desenhada(outra));
  p.visible = true; n.desenhar();
  ok('peça que volta: o bloco volta', bloco.m.visible && !desenhada(outra));
  p.position.x += .5; n.desenhar(); n.desenhar();
  ok('peça que se mexe: o bloco é desfeito', !bloco.m.visible && desenhada(p) && desenhada(outra));
  p.position.x -= .5; n.desenhar();

  // 5. a câmera continua enxergando as paredes juntadas
  const poses = [];
  for (const q of J.blocos.filter(q => q.ligado).slice(0, 120)) {
    const o = q.pecas[0].o, e = o.matrixWorld.elements;
    for (let g = 0; g < 6.28; g += 1.57) poses.push([e[12], e[13] + 1, e[14], g, .25, 9]);
  }
  const ver = () => poses.map(q => +n.camFree(...q, true).toFixed(3));
  const junto = ver(); J.forcar(true); n.desenhar(); const solto = ver(); J.forcar(false); n.desenhar();
  const dif = junto.filter((v, i) => v !== solto[i]).length;
  ok('câmera enxerga as mesmas paredes', dif === 0, dif + ' de ' + poses.length);


  // 6. miudezas longe (D-154)
  ok('a regra das miudezas longe vem ligada', forca === 120, forca);
  J.longe = 120; n.desenhar();
  const fora = J.soltas.filter(q => q.escondida);
  ok('miudezas longe não são desenhadas', J.escondidas > 500 && fora.length > 0, J.escondidas);
  const alvo = fora[0], centro = () => alvo.o.geometry.boundingSphere.center.clone().applyMatrix4(alvo.o.matrixWorld);
  ok('só some o que está a mais de 60 passos', fora.every(q => q.o.geometry.boundingSphere.center.clone().applyMatrix4(q.o.matrixWorld).distanceTo(n.camera.position) > 55));
  const antes = n.camera.position.clone(); n.camera.position.copy(centro()).x += 5; n.desenhar();
  ok('chegando perto, a miudeza volta', !alvo.escondida && alvo.o.layers.mask === 1);
  n.camera.position.copy(antes); J.longe = 0; n.desenhar();
  ok('desligando, todas voltam', J.escondidas === 0 && J.soltas.every(q => !q.escondida) && J.blocos.every(q => q.m.visible === q.ligado));
  J.longe = forca; n.desenhar();

  // 7. gente mais leve (D-156)
  const G = n.LEVE, { FIGURAS } = await import('../js/personagens/figura.js');
  ok('gente leve vem ligada', G.ligada);
  n.P.x = -35; n.P.z = -22; n.P.face = Math.PI / 2; n.CAM.snap = true; n.simular(60);
  for (let i = 0; i < 150; i++) n.desenhar();
  const novas = FIGURAS.filter(f => f.novo), pecas = f => { let k = 0; f.man.traverse(o => { if (o.isSkinnedMesh) k++; }); return k; };
  if (novas.length) ok('cada pessoa nova é uma peça só (D-186)', novas.length > 400 && novas.every(f => f.leve === null && pecas(f) === 1), novas.length);
  const leves = FIGURAS.filter(f => f.leve && f.leve.ligada && f.g.visible && f.man.visible);
  if (!novas.length) ok('pessoas longe viram uma peça só', leves.length > 20 && leves.every(f => f.leve.malha.visible && f.leve.peles.every(p => !p.visible)), leves.length);
  ok('quem está fora da tela não é desenhado', G.foraDaTela > 0 && FIGURAS.some(f => f.man && f.g.visible && !f.man.visible), G.foraDaTela);
  if (!novas.length) ok('os pesos de cada ponto somam 1', leves.every(f => { const a = f.leve.malha.geometry.attributes.skinWeight.array; for (let i = 0; i < a.length; i += 4) if (a[i] + a[i + 1] + a[i + 2] + a[i + 3] !== 255) return false; return true; }));
  const longeDe = G.longe; G.longe = 1e4; n.desenhar();
  if (!novas.length) ok('chegando perto, a pessoa volta ao corpo inteiro', leves.every(f => !f.leve.ligada && !f.leve.malha.visible && f.leve.peles.every(p => p.visible) && f.leve.pecas.every(p => p.o.layers.mask === 1)));
  G.longe = longeDe; n.desenhar();

  return fim(r);
}

function fim(r) {
  const passou = r.filter(q => q.ok).length;
  return { resumo: passou + ' de ' + r.length, falhas: r.filter(q => !q.ok), tudo: r };
}
