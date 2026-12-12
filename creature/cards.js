// every card scrolls on its own; videos load and play only while you can see them
(function () {
  document.querySelectorAll('.card').forEach(function (c) {
    var sc = c.querySelector('.sc'), dn = c.querySelector('.dn');
    sc.addEventListener('scroll', function () { c.classList.toggle('in', sc.scrollTop > 24); }, { passive: true });
    dn.addEventListener('click', function () { sc.scrollTo({ top: sc.clientHeight * .8, behavior: 'smooth' }); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } v.play().catch(function () {}); } else v.pause(); }); }, { root: sc, rootMargin: '10% 0px' });
    c.querySelectorAll('video').forEach(function (v) { io.observe(v); });
  });
  // iOS low power mode blocks autoplay: start on the first touch
  addEventListener('touchstart', function () { document.querySelectorAll('video[src]').forEach(function (v) { v.play().catch(function () {}); }); }, { once: true, passive: true });
})();
