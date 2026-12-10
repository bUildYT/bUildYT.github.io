/* his wordmark: "clone" over "bUild", same weight, the narrower line spaced until both INKS are equally wide (b over b) */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var cv = document.createElement("canvas").getContext("2d");
  function ink(text, font, ls) {
    cv.font = font; if ("letterSpacing" in cv) cv.letterSpacing = ls + "px";
    var m = cv.measureText(text);
    return { l: -m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight };
  }
  function fit(mark) {
    var a = mark.querySelector(".mark__word"), b = mark.querySelector(".mark__build");
    [a, b].forEach(function (e) { e.style.letterSpacing = ""; e.style.marginLeft = ""; e.style.marginRight = ""; });
    var cs = getComputedStyle(a), font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily, base = parseFloat(cs.letterSpacing) || 0;
    var ia = ink(a.textContent, font, base), ib = ink(b.textContent, font, base), wa = ia.r - ia.l, wb = ib.r - ib.l;
    var nar = wa < wb ? a : b, wide = Math.max(wa, wb), txt = nar.textContent, lo = base, hi = base + parseFloat(cs.fontSize), ls = base;
    if ("letterSpacing" in cv) { for (var it = 0; it < 30; it++) { ls = (lo + hi) / 2; var i = ink(txt, font, ls); if (i.r - i.l < wide) lo = ls; else hi = ls; } }
    else ls = base + (wide - Math.min(wa, wb)) / Math.max(1, txt.length - 1);
    nar.style.letterSpacing = ls + "px"; nar.style.marginRight = (base - ls) + "px";
    var fa = ink(a.textContent, font, parseFloat(a.style.letterSpacing) || base), fb = ink(b.textContent, font, parseFloat(b.style.letterSpacing) || base);
    a.style.marginLeft = (-fa.l) + "px"; b.style.marginLeft = (-fb.l) + "px";
    mark.classList.add("is-fit");
  }
  function all() { Array.prototype.forEach.call(document.querySelectorAll(".mark"), fit); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(all);
  var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(all, 120); });
  setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll(".mark:not(.is-fit)"), function (m) { m.classList.add("is-fit"); }); }, 2500);
})();
