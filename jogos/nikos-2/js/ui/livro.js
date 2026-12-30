// Painel do Livro dos Deuses (do Nikos original): 15 lugares; os deuses descobertos abrem uma página com
// mito, lugar, recompensa e uma pergunta para relembrar. Abre no botão 📖 ou na tecla B; fecha com Esc ou B.
import { $, shuffle } from '../util.js';

let deuses = [], descobertos = () => [];
export function ligarLivro(lista, fnDescobertos) { deuses = lista; descobertos = fnDescobertos; }
export function livroAberto() { return !$('livro').hidden; }
export function fecharLivro() { $('livro').hidden = true; $('c').focus(); }
export function alternarLivro() { if (livroAberto()) fecharLivro(); else abrirLivro(); }

export function abrirLivro(sel) {
  const got = new Set(descobertos()), el = $('livro');
  el.innerHTML = '<div class="caixa panel"><div class="lv-topo"><h3>Livro dos Deuses</h3><button id="lvFechar" aria-label="Fechar o livro">✕ Fechar</button></div><p>Descobertos: <b>' + got.size + ' de ' + deuses.length + '</b>. Escolha um deus que você já encontrou para relembrar.</p><div class="grade">' +
    deuses.map(g => got.has(g.id)
      ? '<button class="g on" data-g="' + g.id + '"><span class="s">' + g.sym + '</span>' + g.n + '</button>'
      : '<div class="g off" title="' + (g.p || '') + '"><span class="s">' + g.sym + '</span>???</div>').join('') +
    '</div><div id="lvCarta"></div><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Créditos: cipreste e arbusto do corredor da Academia, rochas do Areópago, oliveiras das casas e do pátio do escultor, cabras de Ártemis Agrótera, tecido adaptado do toldo da Taverna do Cerâmico e demais modelos 3D do acervo do 0 A.D., arte de Wildfire Games (<a style="color:#f0c58a" href="https://www.wildfiregames.com/" target="_blank" rel="noopener">wildfiregames.com</a>), licença <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by-sa/3.0/deed.pt_BR" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Montanhas do horizonte: relevo real da Ática, adaptado. Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.</p><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Estante, ânfora, kylix e lamparina da Taverna do Cerâmico: <a style="color:#f0c58a" href="https://vinish.dev/free-3d-models/" target="_blank" rel="noopener">vinish.dev</a>, <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by/4.0/deed.pt_BR" target="_blank" rel="noopener">CC BY 4.0</a>.</p><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Modelos 3D adicionais (licença <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by/4.0/deed.pt_BR" target="_blank" rel="noopener">CC BY 4.0</a>): vinish.dev (<a style="color:#f0c58a" href="https://vinish.dev/free-3d-models/" target="_blank" rel="noopener">vinish.dev</a>): hoplita, arqueiro, general, touro, vaca, ovelha, cordeiro, ânforas, crátera, cálice, lamparina, braseiro, altar, escudo, lira e prateleira de ânforas; Davide Specchi: jarros gregos e ânfora; dimitryzub: lira grega; WoodwindsRock: aulo; Albert Gregl: tear. Vaso grego de baemar06 (CC BY-NC-SA 4.0, uso não comercial, <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt_BR" target="_blank" rel="noopener">licença</a>). Domínio público (CC0): kylix 1915.718 do Cleveland Museum of Art e estela funerária do Museum für Kunst und Gewerbe Hamburg (via Sketchfab).</p><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Estoa Pintada: coluna interna e telhas adaptadas de <a style="color:#f0c58a" href="https://sketchfab.com/3d-models/ancient-temple-modular-kit-89243c2c9fe2409e9297fbbe58ba32e3" target="_blank" rel="noopener">Ancient Temple Modular Kit, MMC Works</a>, <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by/4.0/deed.pt_BR" target="_blank" rel="noopener">CC BY 4.0</a>.</p><p class="cred" style="font-size:.72em;opacity:.75;margin:.6em 0">Esculturas do Partenon e do Erecteion (adaptadas: novas poses, partes completadas e malhas simplificadas). Escaneamentos de Scan-the-World, <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt_BR" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>, uso não comercial: <a style="color:#f0c58a" href="https://doi.org/10.5281/zenodo.21376100" target="_blank" rel="noopener">Cariátide do Erecteion</a>, <a style="color:#f0c58a" href="https://doi.org/10.5281/zenodo.21679263" target="_blank" rel="noopener">métopa sul II do Partenon</a>, <a style="color:#f0c58a" href="https://doi.org/10.5281/zenodo.21172861" target="_blank" rel="noopener">Bronze de Artemísio</a>, <a style="color:#f0c58a" href="https://doi.org/10.5281/zenodo.21376305" target="_blank" rel="noopener">Júpiter sentado</a> e <a style="color:#f0c58a" href="https://doi.org/10.5281/zenodo.21375907" target="_blank" rel="noopener">Atena Varvakeion</a>. Cavalos, boi e mulheres de vestido: 0 A.D., Wildfire Games, CC BY-SA 3.0; adaptação em <a style="color:#f0c58a" href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p></div>';
  el.hidden = false;
  el.querySelectorAll('.g.on').forEach(b => { b.onclick = () => pagina(b.dataset.g); });
  $('lvFechar').onclick = fecharLivro;
  if (sel) pagina(sel);
  else { const prox = deuses.find(g => !got.has(g.id)); $('lvCarta').innerHTML = prox ? '<div class="carta"><b>Próxima pista:</b> ' + (prox.p || 'Siga a missão.') + '</div>' : ''; }
  (el.querySelector('.g.on') || $('lvFechar')).focus({ preventScroll: true });
}

function pagina(id) {
  const g = deuses.find(x => x.id === id), i = deuses.indexOf(g) + 1, R = g.r;
  $('lvCarta').innerHTML = '<div class="carta"><h4><span class="sym">' + g.sym + '</span> ' + g.n.toUpperCase() + ' · descoberta ' + i + ' de ' + deuses.length + '</h4><p>' + g.d + '</p><p><b>Mito:</b> ' + g.m + '</p><p><b>Onde Nikos encontrou:</b> ' + g.l + '</p><p><b>Recompensa:</b> ' + g.rw + '</p><p><b>Relembre:</b> ' + R.q + '</p><div class="btns" id="lvOpcoes"></div><div id="lvResp"></div></div>';
  shuffle(R.o.map((t, k) => ({ t, ok: k === R.c }))).forEach((o, n) => {
    const b = document.createElement('button'); b.className = 'ghost'; b.textContent = (n + 1) + '. ' + o.t;
    b.onclick = () => { $('lvResp').innerHTML = '<div class="fb ' + (o.ok ? 'ok' : 'no') + '"><b>' + (o.ok ? 'Isso mesmo!' : 'Ainda não. Tente outra.') + '</b> ' + (o.ok ? R.e : '') + '</div>'; };
    $('lvOpcoes').appendChild(b);
  });
  $('lvCarta').scrollIntoView({ block: 'nearest' });
}

// fora do painel fecha; Esc fecha; 1, 2, 3 respondem a pergunta da página
window.addEventListener('keydown', e => {
  if (!livroAberto() || e.repeat) return;
  if (e.key === 'Escape') { e.preventDefault(); fecharLivro(); }
  else if (/^[1-3]$/.test(e.key)) { const b = document.querySelectorAll('#lvOpcoes button')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
});
document.addEventListener('click', e => { if (e.target && e.target.id === 'livro') fecharLivro(); });
