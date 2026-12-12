// the page stands still. Clips play only in the card under the mouse (or the one you scroll on a phone)
(function () {
  var cards = [].slice.call(document.querySelectorAll('.card')), act = null;
  function upd() {
    cards.forEach(function (c) {
      var box = c.getBoundingClientRect();
      c.querySelectorAll('video').forEach(function (v) {
        var r = v.getBoundingClientRect(), seen = r.bottom > box.top + 30 && r.top < box.bottom - 120;
        if (c === act && seen) { if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } if (v.paused) v.play().catch(function () {}); } else { if (!v.paused) v.pause(); if (c !== act) v.classList.remove('on'); }
      });
    });
  }
  document.querySelectorAll('.hero').forEach(function (v) { v.addEventListener('timeupdate', function () { if (!v.paused) v.classList.add('on'); }); });
  cards.forEach(function (c) {
    var sc = c.querySelector('.sc'), dn = c.querySelector('.dn');
    function on() { if (act !== c) { act = c; } upd(); }
    c.addEventListener('pointerenter', on); c.addEventListener('focusin', on); c.addEventListener('touchstart', on, { passive: true });
    c.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && act === c) { act = null; upd(); } });
    sc.addEventListener('scroll', function () { c.classList.toggle('in', sc.scrollTop > 24); if (act === c) upd(); }, { passive: true });
    dn.addEventListener('click', function () { on(); sc.scrollTo({ top: sc.clientHeight * .8, behavior: 'smooth' }); });
  });
})();
// comment banner: the list twice, moved by half = endless
(function () {
  var t = document.querySelector('.talk'), u = t.querySelector('ul'), r = document.createElement('div'), c = u.cloneNode(true), b = document.querySelector('.pz');
  r.className = 'run'; c.setAttribute('aria-hidden', 'true'); t.appendChild(r); r.appendChild(u); r.appendChild(c); r.style.setProperty('--t', Math.round(u.scrollWidth / 38) + 's');
  b.addEventListener('click', function () { var s = t.classList.toggle('stop'); b.setAttribute('aria-pressed', s); b.setAttribute('aria-label', s ? 'Play comments' : 'Pause comments'); });
})();
