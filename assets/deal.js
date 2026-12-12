// first click shows the discount, second click opens the shop. Without JavaScript the normal pill stays.
document.querySelectorAll('a.buy').forEach(function (a) {
  var s = a.querySelector('.pr s'), i = a.querySelector('i'); if (!s) return;
  var label = a.getAttribute('aria-label'), go = i.textContent;
  a.classList.add('deal', 'wait'); i.textContent = 'Get discount'; a.setAttribute('aria-label', 'Price ' + s.textContent + '. Get discount');
  a.addEventListener('click', function (e) {
    if (!a.classList.contains('wait')) return;
    e.preventDefault(); a.classList.remove('wait'); a.classList.add('got'); i.textContent = go; a.setAttribute('aria-label', label);
  });
});
