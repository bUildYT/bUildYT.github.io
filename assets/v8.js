/* 10.12 V8 flip book: every feature = one image strip of frames, stepped like stop motion, then the next one. Chips jump. */
(function () {
  "use strict";
  var B = [
    { id: "city", k: ["Shift D", "Ctrl J", "Shift D"], t: "One turret. A whole city.", n: 5, ms: 900, hold: 2600, chip: "City" },
    { id: "shiftd", k: ["Shift D", "~"], t: "Scroll. A row.", n: 10, chip: "Row" },
    { id: "bend", k: ["G R S"], t: "Horns. Spines.", n: 10, chip: "Bend" },
    { id: "spiral", k: ["R"], t: "Past 360°. Spirals.", n: 10, chip: "Spiral" },
    { id: "circle", k: ["C"], t: "Around the 3D cursor.", n: 10, chip: "Circle" },
    { id: "mirror", k: ["M"], t: "Mirrored.", n: 10, chip: "Mirror" },
    { id: "arch", k: ["V"], t: "Bend the middle.", n: 10, chip: "Arch" },
    { id: "fill", k: ["F", "~"], t: "Edge to edge.", n: 10, chip: "Fill" },
    { id: "surface", k: ["T"], t: "On any surface.", n: 10, chip: "Surface" },
    { id: "random", k: ["K"], t: "A bit random.", n: 10, chip: "Random" },
    { id: "twist", k: ["W"], t: "Twist.", n: 10, chip: "Twist" },
    { id: "chain", k: ["Q"], t: "Every 2nd turned.", n: 10, chip: "Chain" },
    { id: "stairs", k: ["R", "G"], t: "Turn and rise.", n: 10, chip: "Stairs" },
  ];
  var book = document.getElementById("book"), K = document.getElementById("k"), T = document.getElementById("t"), cap = document.querySelector(".cap"), chips = document.getElementById("chips");
  function keys(list) {
    return list.map(function (g) {
      if (g === "~") return '<kbd class="wheel" aria-label="mouse wheel"><i></i></kbd>';
      return g.split(" ").map(function (x) { return x === "Shift" || x === "Ctrl" ? "<kbd>" + x + "</kbd>" : "<kbd>" + x + "</kbd>"; }).join("");
    }).join('<span class="plus">·</span>');
  }
  // "Shift D" -> two caps
  B.forEach(function (b) { b.html = keys(b.k.map(function (g) { return g; })); });
  B.forEach(function (b, i) {
    var img = new Image(); img.src = "assets/img/flip/" + b.id + ".webp";      // preload
    var c = document.createElement("button"); c.innerHTML = b.chip + "<i></i>"; c.addEventListener("click", function () { go(i, true); }); chips.appendChild(c); b.chip = c;
  });
  var cur = 0, frame = 0, timer = null, user = false;
  function size() {          // fit one 4:3 frame into the box
    var w = book.clientWidth, h = book.clientHeight, fw = Math.min(w, h * 4 / 3), fh = fw * 3 / 4, b = B[cur];
    book.style.backgroundSize = (fw * b.n) + "px " + fh + "px";
    book.style.backgroundPosition = ((w - fw) / 2 - frame * fw) + "px " + ((h - fh) / 2) + "px";
  }
  function show(i) {
    var b = B[i]; cap.classList.add("fade");
    setTimeout(function () { K.innerHTML = b.html; T.textContent = b.t; cap.classList.remove("fade"); }, 150);
    book.style.backgroundImage = 'url("assets/img/flip/' + b.id + '.webp")';
    B.forEach(function (x, j) { x.chip.classList.toggle("on", j === i); });
    if (b.chip.scrollIntoView && chips.scrollWidth > chips.clientWidth) b.chip.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
  function go(i, byUser) { clearTimeout(timer); if (byUser) user = true; cur = (i + B.length) % B.length; frame = 0; show(cur); size(); tick(); }
  function tick() {
    var b = B[cur], last = frame >= b.n - 1;
    timer = setTimeout(function () {
      if (last) { go(cur + 1); return; }
      frame++; size(); tick();
    }, last ? (b.hold || 1400) : (frame === 0 ? 700 : (b.ms || 170)));
  }
  addEventListener("resize", size);
  addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(cur + 1, true); if (e.key === "ArrowLeft") go(cur - 1, true); });
  go(0);
})();
