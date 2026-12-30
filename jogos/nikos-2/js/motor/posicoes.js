// D-153: a cidade tem dezenas de milhares de peças, quase todas paradas, e a r128 remontava a posição de todas a cada quadro.
// Aqui ela só é remontada quando posição, giro, tamanho ou grupo mudam de verdade. A imagem é a mesma.
// E, na conta de cada quadro, o que está escondido (quase tudo é o esqueleto de quem está longe) só é recalculado quando volta a aparecer.
// Depende do interior do Three.js r128 (versão fixa do projeto, regra 4 do CLAUDE.md).
export const PESO = { antigo: /pessoas-peso=antigo/.test(location.search) };   // antigo = true volta ao jeito de antes (comparação nos testes)
// D-205: o esqueleto só vai de novo para a placa de vídeo quando algum osso mudou (quem está parado ao longe se mexe 10 vezes por segundo).
function esqueletoParado() {
  const S = THREE.Skeleton.prototype, montar = S.update;
  S.update = function () {
    const b = this.bones; let soma = 0; for (let i = 0; i < b.length; i++) if (b[i]) soma += (b[i]._versao | 0) * (i + 1);
    if (!PESO.antigo && this.boneTexture && this.boneTexture.version > 0 && this._soma === soma) return;
    this._soma = this.boneTexture ? soma : NaN; montar.call(this);
  };
}
export function ligarPosicoesParadas() {
  if (/posicoes=antigo/.test(location.search)) return;
  const O = THREE.Object3D.prototype, montar = O.updateMatrix;
  O.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale;
    let a = this._antes;
    if (a === undefined) a = this._antes = new Float64Array(10).fill(NaN);
    else if (a[0] === p.x && a[1] === p.y && a[2] === p.z && a[3] === q.x && a[4] === q.y && a[5] === q.z && a[6] === q.w && a[7] === s.x && a[8] === s.y && a[9] === s.z) return;
    a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z;
    montar.call(this);
  };
  esqueletoParado();
  let daCena = false;   // só a conta do quadro inteiro pula o escondido; quem pede a conta de uma peça recebe tudo
  O.updateMatrixWorld = function (force) {
    const quadro = this.isScene === true && !force;
    if (quadro) daCena = true;
    if (this.matrixAutoUpdate) this.updateMatrix();
    // o grupo de cima pode ter andado sem esta peça mudar (troca de grupo, peça recolocada): cada um conta as próprias mudanças
    const pai = this.parent, versao = pai === null ? 0 : pai._versao | 0;
    if (this.matrixWorldNeedsUpdate || force || pai !== this._pai || versao !== this._versaoPai) {
      if (pai === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(pai.matrixWorld, this.matrix);
      this.matrixWorldNeedsUpdate = false;
      this._pai = pai; this._versaoPai = versao; this._versao = (this._versao | 0) + 1;
    }
    const filhos = this.children, l = filhos.length;
    // escondido e já calculado uma vez: os filhos ficam como estão; o contador acima os atualiza quando voltarem
    if (daCena && !this.visible && !force && this._inteiro === l && (this._vazio !== true || this._dorme === true)) return;
    for (let i = 0; i < l; i++) filhos[i].updateMatrixWorld(force);
    // D-205: osso que não carrega nada à vista fica fora da lista de coisas a desenhar (a conta dele continua). O que for preso nele depois volta a contar no mesmo quadro.
    if (this.isBone === true && this._dorme !== true) {
      let tem = PESO.antigo; for (let i = 0; i < l && !tem; i++) tem = filhos[i].visible;
      this.visible = tem; this._vazio = !tem;
    }
    this._inteiro = l;
    if (quadro) daCena = false;
  };
}
