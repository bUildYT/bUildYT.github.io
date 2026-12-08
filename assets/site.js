/* bUild site: applies config.js, scroll reveals, nav, compare slider */
(function () {
  "use strict";
  var C = window.BUILD || { products: {} };
  var P = C.products || {};
  var cur = C.currency || "€";
  document.documentElement.classList.add("js");

  var ARROW = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h11M8 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function money(n) {
    if (n == null || n === "") return "";
    var s = Number(n).toFixed(2).replace(/\.00$/, "");
    return cur + s;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---- links ---- */
  $all('[data-link="discord"]').forEach(function (a) { if (C.discord) a.href = C.discord; });
  $all('[data-link="gumroad"]').forEach(function (a) { if (C.gumroad) a.href = C.gumroad; });
  $all("[data-year]").forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* ---- buy rows + price cards ---- */
  $all("[data-buy]").forEach(function (el) {
    var p = P[el.getAttribute("data-buy")]; if (!p) return;
    var live = p.status === "live";
    var url = esc(p.url || C.gumroad || "#");
    var inCard = !!el.closest(".pricecard");
    if (live) {
      el.innerHTML = '<a class="btn btn--solid" href="' + url + '" target="_blank" rel="noopener">Get it on Gumroad ' + ARROW + "</a>" +
        (inCard ? "" : '<span class="buy__price">' + (p.was ? "<s>" + money(p.was) + "</s>" : "") + money(p.price) + "</span>");
    } else {
      el.innerHTML = '<a class="btn btn--line" href="' + url + '" target="_blank" rel="noopener">Follow on Gumroad ' + ARROW + "</a>" +
        (inCard ? "" : '<span class="buy__soon">Coming soon</span>');
    }
  });
  $all("[data-price]").forEach(function (card) {
    var p = P[card.getAttribute("data-price")]; if (!p) return;
    var v = card.querySelector("[data-price-value]");
    if (!v) return;
    if (p.status === "live") v.innerHTML = (p.was ? "<s>" + money(p.was) + "</s>" : "") + money(p.price);
    else v.innerHTML = '<span class="soon">Coming soon</span>';
  });
  $all("[data-status]").forEach(function (e) {
    var p = P[e.getAttribute("data-status")];
    e.textContent = p && p.status === "live" ? "Available" : "Coming soon";
  });

  /* ---- image slots ---- */
  function img(src, alt) { var i = new Image(); i.decoding = "async"; i.loading = "lazy"; i.alt = alt || ""; i.src = src; return i; }
  $all("[data-slot]").forEach(function (el) {
    var k = el.getAttribute("data-slot").split("."), p = P[k[0]];
    var imgs = (p && p.images) || {};
    var key = k[1];
    if (key === "hero") {
      if (imgs.hero) {
        el.classList.add("has-image");
        var c = el.querySelector("canvas"); if (c) c.remove();
        el.insertBefore(img(imgs.hero, k[0] + " bUild"), el.firstChild);
      }
    } else if (key === "showcase") {
      var t = el.querySelector("img");
      if (imgs.showcase && t) t.src = imgs.showcase; else el.hidden = true;
    } else if (key === "how") {
      var hs = (imgs.how || []), figs = $all("figure", el);
      if (!hs.filter(Boolean).length) { el.hidden = true; return; }
      figs.forEach(function (f, i) { if (hs[i]) f.querySelector("img").src = hs[i]; else f.hidden = true; });
    } else if (key === "gallery") {
      (imgs.gallery || []).filter(Boolean).slice(0, 6).forEach(function (src) {
        var f = document.createElement("figure"); f.className = "reveal"; f.appendChild(img(src, k[0] + " bUild")); el.appendChild(f);
      });
    } else if (key === "compare") {
      setupCompare(el, imgs);
    }
  });

  /* ---- bake compare slider ---- */
  function setupCompare(el, imgs) {
    if (!imgs.high || !imgs.low) { el.hidden = true; return; }
    var frame = el.querySelector(".compare__frame");
    var hi = el.querySelector(".compare__img--high"), lo = el.querySelector(".compare__img--low");
    var range = el.querySelector(".compare__range");
    var pairs = [[imgs.high, imgs.low]].concat(imgs.pairs || []).filter(function (p) { return p && p[0] && p[1]; });
    function show(i) {
      hi.src = pairs[i][0]; lo.src = pairs[i][1];
      $all("button", thumbs).forEach(function (b, j) { b.setAttribute("aria-current", j === i ? "true" : "false"); });
    }
    function set(v) { frame.style.setProperty("--pos", v + "%"); }
    range.addEventListener("input", function () { set(range.value); touched = true; });
    var thumbs = el.querySelector(".compare__thumbs");
    if (pairs.length > 1) pairs.forEach(function (p, i) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Example " + (i + 1));
      b.appendChild(img(p[0], "")); b.addEventListener("click", function () { show(i); }); thumbs.appendChild(b);
    });
    show(0);
    // gentle intro sweep once in view, until touched
    var touched = false;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var t0 = performance.now();
      (function step(t) {
        if (touched) return;
        var u = Math.min(1, (t - t0) / 2600);
        var v = 50 + Math.sin(u * Math.PI * 2) * 28 * (1 - u);
        set(v); range.value = v;
        if (u < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: .5 });
    io.observe(frame);
  }

  /* ---- reveals (staggered per parent) ---- */
  var rs = $all(".reveal");
  rs.forEach(function (e) {
    var sib = $all(":scope > .reveal", e.parentElement);
    var i = sib.indexOf(e);
    if (i > 0) e.style.setProperty("--d", Math.min(i, 6) * 0.07 + "s");
  });
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rs.forEach(function (e) { ro.observe(e); });
    // gallery figures were added later
    $all(".gallery .reveal").forEach(function (e) { ro.observe(e); });
  } else rs.forEach(function (e) { e.classList.add("is-in"); });

  /* ---- nav: border + active section ---- */
  var nav = document.getElementById("nav");
  var links = $all("[data-nav]");
  function onScroll() { nav.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var so = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var id = en.target.id;
      links.forEach(function (a) {
        var on = a.getAttribute("data-nav") === id;
        a.classList.toggle("is-active", on);
        if (on && a.scrollIntoView && window.innerWidth < 640) {
          var box = a.parentElement; box.scrollTo({ left: a.offsetLeft - 40, behavior: "smooth" });
        }
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $all("section.product").forEach(function (s) { so.observe(s); });

  /* ---- touch screens: no wheel, so say what works ---- */
  if (window.matchMedia && matchMedia("(pointer: coarse)").matches) {
    var h = document.querySelector(".stage--clone .stage__hint > span");
    if (h) h.textContent = "Drag. Tap";
  }

  /* ---- card light follows pointer ---- */
  $all(".card").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();

/* ---- V2: Linktree logo, his wordmark fit, render switches in the field ---- */
(function () {
  "use strict";
  var C = window.BUILD || { products: {} };
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  $all('[data-link="linktree"]').forEach(function (a) { if (C.linktree) a.href = C.linktree; });

  /* "blend" over "bUild": same weight, and the narrower line is spaced out until its INK is exactly
     as wide as the other's, both inks starting at the same x (b over b, d over d). Measured on a canvas
     with the real font, so side bearings of c / t / b count too. */
  var cv = document.createElement("canvas").getContext("2d");
  function ink(text, font, ls) {
    cv.font = font; if ("letterSpacing" in cv) cv.letterSpacing = ls + "px";
    var m = cv.measureText(text);
    return { l: -m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight };
  }
  function fit(mark) {
    var a = mark.querySelector(".mark__word"), b = mark.querySelector(".mark__build");
    [a, b].forEach(function (e) { e.style.letterSpacing = ""; e.style.marginLeft = ""; e.style.marginRight = ""; });
    var cs = getComputedStyle(a), font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    var base = parseFloat(cs.letterSpacing) || 0;
    var ia = ink(a.textContent, font, base), ib = ink(b.textContent, font, base);
    var wa = ia.r - ia.l, wb = ib.r - ib.l;
    var nar = wa < wb ? a : b, wide = Math.max(wa, wb), txt = nar.textContent;
    var lo = base, hi = base + parseFloat(cs.fontSize), ls = base, it = 0;
    if ("letterSpacing" in cv) {
      for (; it < 30; it++) { ls = (lo + hi) / 2; var i = ink(txt, font, ls); if (i.r - i.l < wide) lo = ls; else hi = ls; }
    } else ls = base + (wide - Math.min(wa, wb)) / Math.max(1, txt.length - 1);
    nar.style.letterSpacing = ls + "px";
    nar.style.marginRight = (base - ls) + "px";
    var fa = ink(a.textContent, font, parseFloat(a.style.letterSpacing) || base), fb = ink(b.textContent, font, parseFloat(b.style.letterSpacing) || base);
    a.style.marginLeft = (-fa.l) + "px"; b.style.marginLeft = (-fb.l) + "px";   // both inks start at x = 0
    mark.classList.add("is-fit");
  }
  function fitAll() { $all(".mark").forEach(fit); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(fitAll);
  var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fitAll, 120); });
  setTimeout(function () { $all(".mark:not(.is-fit)").forEach(function (m) { m.classList.add("is-fit"); }); }, 2500);

  /* Live | render | render ... switches inside the field */
  $all("[data-views]").forEach(function (stage) {
    var p = (C.products || {})[stage.getAttribute("data-views")] || {};
    var list = ((p.images || {}).views || []).filter(Boolean);
    if (!list.length) return;
    var big = new Image(); big.className = "view-img"; big.alt = ""; big.decoding = "async"; stage.appendChild(big);
    var bar = document.createElement("div"); bar.className = "views"; stage.appendChild(bar);
    var btns = [];
    function pick(i) {
      btns.forEach(function (b, j) { b.setAttribute("aria-current", j === i ? "true" : "false"); });
      if (i === 0) stage.classList.remove("is-image");
      else { big.src = list[i - 1]; stage.classList.add("is-image"); }
    }
    var live = document.createElement("button"); live.type = "button"; live.textContent = "Live"; live.setAttribute("aria-label", "Live demo");
    live.addEventListener("click", function () { pick(0); }); bar.appendChild(live); btns.push(live);
    list.forEach(function (src, i) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Picture " + (i + 1));
      var im = new Image(); im.src = src; im.alt = ""; im.loading = "lazy"; b.appendChild(im);
      b.addEventListener("click", function () { pick(i + 1); }); bar.appendChild(b); btns.push(b);
    });
    pick(0);
  });
})();
