// key buttons = chapters. With a clip: each button jumps to its data-t. Without one (clip missing, e.g. drive.mp4
// not made yet): each button shows its still (data-img index), and the stills step on by themselves.
(function () {
  var st = document.querySelector('.stage'), v = document.getElementById('v'), b = [].slice.call(document.querySelectorAll('.kp button')), s = [].slice.call(document.querySelectorAll('.still'));
  var cap = document.getElementById('cap'), cur = -1, stills = false, t0 = performance.now(), STEP = 3600, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var many = b.filter(function (x, i, a) { return x.dataset.img !== a[0].dataset.img; }).length > 0;
  var t = b.map(function (x) { return parseFloat(x.dataset.t || 0); });
  function noclip() { if (stills || !s.length) return; stills = true; st.classList.add('stills'); if (many) show(0); else s[0].classList.add('on'); }  // one still: keys stay plain caps
  if (v) { v.addEventListener('error', noclip); if (v.error || v.networkState === 3) noclip(); } else noclip();
  function show(i) {
    if (i !== cur) { cur = i; t0 = performance.now(); b.forEach(function (x, k) { x.classList.toggle('on', k === i); x.setAttribute('aria-pressed', k === i); x.lastElementChild.style.width = '0'; }); if (cap) cap.textContent = b[i].dataset.c; }
    if (stills) { var n = +(b[i].dataset.img || 0); s.forEach(function (x, k) { x.classList.toggle('on', k === n); }); }
  }
  b.forEach(function (x, i) { x.addEventListener('click', function () { if (stills) { if (many) { cur = -1; show(i); } return; } v.currentTime = t[i] + .02; v.play().catch(function () {}); }); });
  (function loop() {
    var now, i, end, f = 0;
    if (stills && !many) f = 0; else if (stills) { f = (performance.now() - t0) / STEP; if (f >= 1 && !calm) { show((cur + 1) % b.length); f = 0; } }
    else if (v && v.readyState > 0) { now = v.currentTime; i = t.length - 1; while (i > 0 && now < t[i]) i--; show(i); end = t[i + 1] || v.duration || t[i] + 4; f = (now - t[i]) / (end - t[i]); }
    if (cur > -1) b[cur].lastElementChild.style.width = Math.min(100, f * 100) + '%';
    requestAnimationFrame(loop);
  })();
  // iOS low power mode blocks autoplay: start on the first touch
  addEventListener('touchstart', function () { if (v && !stills) v.play().catch(function () {}); }, { once: true, passive: true });
})();
