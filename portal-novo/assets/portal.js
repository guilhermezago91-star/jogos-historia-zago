// Abre e fecha o menu em telas pequenas.
document.addEventListener('DOMContentLoaded', function () {
  var botao = document.querySelector('.abrir-menu');
  var menu = document.getElementById('menu');
  if (!botao || !menu) return;
  botao.addEventListener('click', function () {
    var aberto = menu.classList.toggle('aberto');
    botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    botao.textContent = aberto ? 'Fechar' : 'Menu';
  });
});
