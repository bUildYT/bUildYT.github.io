// one video, five chapters: the picture buttons jump, the caption and the bar follow the video
(function () {
  var v = document.getElementById('v'), cap = document.getElementById('cap'), b = [].slice.call(document.querySelectorAll('#ch button')), cur = -1;
  var t = b.map(function (x) { return parseFloat(x.dataset.t); });
  b.forEach(function (x, i) { x.addEventListener('click', function () { v.currentTime = t[i] + .02; v.play().catch(function () {}); paint(); }); });
  function paint() {
    var now = v.currentTime, i = t.length - 1; while (i > 0 && now < t[i]) i--;
    if (i !== cur) { cur = i; b.forEach(function (x, k) { x.classList.toggle('on', k === i); x.setAttribute('aria-pressed', k === i); x.lastElementChild.style.width = '0'; }); cap.textContent = b[i].dataset.c; }
    var end = t[i + 1] || v.duration || t[i] + 4; b[i].lastElementChild.style.width = Math.min(100, (now - t[i]) / (end - t[i]) * 100) + '%';
  }
  (function loop() { paint(); requestAnimationFrame(loop); })();
  // iOS low power mode blocks autoplay: start on the first touch
  addEventListener('touchstart', function () { document.querySelectorAll('video').forEach(function (x) { x.play().catch(function () {}); }); }, { once: true, passive: true });
})();
