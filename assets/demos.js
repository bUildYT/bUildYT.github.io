/* bUild site: small live canvas demos (monochrome, no libraries).
   Each runs only while visible. Pointer = you drive it; idle = it plays itself. */
(function () {
  "use strict";
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function grey(v, a) { v = Math.round(clamp(v, 0, 1) * 255); return "rgba(" + v + "," + v + "," + v + "," + (a == null ? 1 : a) + ")"; }

  /* ---------- shared runner ---------- */
  function Runner(canvas, impl) {
    var self = this, ctx = canvas.getContext("2d");
    self.c = canvas; self.ctx = ctx; self.w = 1; self.h = 1; self.dpr = 1;
    self.p = { x: 0, y: 0, in: false, last: -1e9, down: false };
    self.t = 0; self.visible = false; self.impl = impl;
    function size() {
      var r = canvas.getBoundingClientRect();
      self.dpr = Math.min(window.devicePixelRatio || 1, 2);
      self.w = Math.max(1, r.width); self.h = Math.max(1, r.height);
      canvas.width = Math.round(self.w * self.dpr); canvas.height = Math.round(self.h * self.dpr);
      if (impl.resize) impl.resize(self);
      if (!self.visible || REDUCED) draw(0);
    }
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      self.p.x = e.clientX - r.left; self.p.y = e.clientY - r.top; self.p.last = performance.now();
    }
    canvas.addEventListener("pointermove", function (e) { pos(e); self.p.in = true; });
    canvas.addEventListener("pointerdown", function (e) { pos(e); self.p.in = true; self.p.down = true; if (impl.down) impl.down(self); });
    canvas.addEventListener("pointerup", function () { self.p.down = false; });
    canvas.addEventListener("pointerleave", function () { self.p.in = false; self.p.down = false; if (impl.leave) impl.leave(self); });
    var prev = 0;
    function draw(now) {
      var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016; prev = now;
      self.t += dt;
      ctx.setTransform(self.dpr, 0, 0, self.dpr, 0, 0);
      ctx.clearRect(0, 0, self.w, self.h);
      impl.frame(self, dt, now);
    }
    var raf = 0;
    function loop(now) { if (!self.visible) { raf = 0; prev = 0; return; } draw(now); raf = requestAnimationFrame(loop); }
    self.idle = function () { return performance.now() - self.p.last > 2600; };
    new IntersectionObserver(function (es) {
      self.visible = es[0].isIntersecting;
      if (self.visible && !raf && !REDUCED) raf = requestAnimationFrame(loop);
      if (self.visible && REDUCED) draw(performance.now());
    }, { threshold: 0.01 }).observe(canvas);
    if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); else window.addEventListener("resize", size);
    size();
  }

  function glow(ctx, x, y, r, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255," + a + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* chrome piece in local frame: x along the row, y = up (normal). w = width, h = height. */
  function piece(ctx, x, y, ang, w, h, light, flip) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    var L = clamp(light, 0, 1);
    // body (vertebra)
    var bw = w * .5, bh = Math.max(2, Math.abs(h) * .16 + w * .12);
    var gb = ctx.createLinearGradient(0, -bh, 0, bh);
    gb.addColorStop(0, grey(.25 + .6 * L)); gb.addColorStop(.5, grey(.12 + .3 * L)); gb.addColorStop(1, grey(.04));
    ctx.fillStyle = gb;
    ctx.beginPath();
    ctx.moveTo(-bw, -bh * .2); ctx.quadraticCurveTo(-bw, -bh, 0, -bh); ctx.quadraticCurveTo(bw, -bh, bw, -bh * .2);
    ctx.quadraticCurveTo(bw * .9, bh, 0, bh * .9); ctx.quadraticCurveTo(-bw * .9, bh, -bw, -bh * .2); ctx.fill();
    // blade
    if (Math.abs(h) > .5) {
      var s = h < 0 ? -1 : 1, H = Math.abs(h) * -s; // up is -y on canvas
      var g = ctx.createLinearGradient(-w * .5, 0, w * .5, 0);
      var top = flip ? .35 : 1;
      g.addColorStop(0, grey((.10 + .25 * L) * top));
      g.addColorStop(.45, grey((.35 + .62 * L) * top));
      g.addColorStop(.62, grey((.18 + .35 * L) * top));
      g.addColorStop(1, grey(.06));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w * .48, -bh * .6 * s);
      ctx.bezierCurveTo(-w * .42, H * .55, -w * .05, H * .9, w * .34, H);
      ctx.bezierCurveTo(w * .1, H * .62, w * .22, H * .3, w * .48, -bh * .6 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = grey(1, .10 + .22 * L * top); ctx.lineWidth = .8; ctx.stroke();
    }
    ctx.restore();
  }

  /* ======================= clone bUild ======================= */
  var CLONE_KEYS = { c: false, m: false, w: false, q: false };
  var cloneListeners = [];
  function setCloneKey(k, on) {
    CLONE_KEYS[k] = on;
    cloneListeners.forEach(function (f) { f(k, on); });
  }
  var cloneDemo = {
    n: 14, nShow: 14, A: { x: 0, y: 0 }, B: { x: 0, y: 0 }, armed: false, user: false, mode: 0, mt: 0,
    tw: 0, al: 0, ci: 0, mi: 0,
    resize: function (r) { this.A.x = r.w * .5; this.A.y = r.h * .7; if (!this.B.x) { this.B.x = r.w * .82; this.B.y = r.h * .34; } },
    down: function () { this.armed = true; this.user = true; },
    leave: function () { this.armed = false; },
    frame: function (r, dt) {
      var ctx = r.ctx, W = r.w, H = r.h, S = Math.min(W, H), me = this;
      var K = CLONE_KEYS;
      // idle: show each key by itself
      if (r.idle() && !me.user) {
        me.mt += dt;
        if (me.mt > 3.4) {
          me.mt = 0; me.mode = (me.mode + 1) % 6;
          var seq = [{}, { w: 1 }, { m: 1 }, { m: 1, q: 1 }, { c: 1 }, { c: 1, w: 1 }][me.mode];
          ["c", "m", "w", "q"].forEach(function (k) { if (!!seq[k] !== K[k]) setCloneKey(k, !!seq[k]); });
        }
      }
      // target B
      var tx, ty;
      if (!r.idle() || me.armed) { tx = r.p.x; ty = r.p.y; }
      else {
        var a = r.t * .45;
        tx = me.A.x + Math.cos(-.55 - .5 * Math.sin(a)) * S * .40 * (K.c ? .72 : 1);
        ty = me.A.y + Math.sin(-.55 - .5 * Math.sin(a)) * S * .52 * (K.c ? .72 : 1);
        me.n = K.c ? 18 : Math.round(12 + 6 * Math.sin(a * .7));
      }
      me.B.x = lerp(me.B.x, tx, 1 - Math.exp(-dt * 9)); me.B.y = lerp(me.B.y, ty, 1 - Math.exp(-dt * 9));
      me.nShow = lerp(me.nShow, me.n, 1 - Math.exp(-dt * 12));
      me.tw = lerp(me.tw, K.w ? 1 : 0, 1 - Math.exp(-dt * 4));
      me.al = lerp(me.al, K.q ? 1 : 0, 1 - Math.exp(-dt * 6));
      me.ci = lerp(me.ci, K.c ? 1 : 0, 1 - Math.exp(-dt * 5));
      me.mi = lerp(me.mi, K.m ? 1 : 0, 1 - Math.exp(-dt * 6));

      // floor glow
      glow(ctx, W * .5, H * .62, S * .62, .07);

      var A = me.A, B = me.B, n = Math.max(2, Math.round(me.nShow));
      var dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len, ny = dx / len; // normal
      var bend = len * .32 * (me.armed || !r.idle() ? 1 : (.6 + .4 * Math.sin(r.t * .8)));
      var Cx = (A.x + B.x) / 2 + nx * -bend, Cy = (A.y + B.y) / 2 + ny * -bend; // curve control
      var R = clamp(len, S * .2, S * .38);
      var Ox = lerp(A.x, W * .5, me.ci), Oy = lerp(A.y, H * .5, me.ci);
      var list = [];
      var spacing = (len * 1.08) / (n - 1);
      var ww = clamp(spacing * 1.05, 6, S * .09);
      var hh = clamp(S * .2, 34, 170) * clamp(len / (S * .5), .55, 1.1);
      for (var k = 0; k < n; k++) {
        var t = k / (n - 1);
        // row on the curve
        var u = 1 - t;
        var px = u * u * A.x + 2 * u * t * Cx + t * t * B.x, py = u * u * A.y + 2 * u * t * Cy + t * t * B.y;
        var txx = 2 * u * (Cx - A.x) + 2 * t * (B.x - Cx), tyy = 2 * u * (Cy - A.y) + 2 * t * (B.y - Cy);
        var ang = Math.atan2(tyy, txx);
        // circle
        var ca = Math.atan2(B.y - A.y, B.x - A.x) + t * TAU * (n - 1) / n;
        var cx = Ox + Math.cos(ca) * R * .8, cy = Oy + Math.sin(ca) * R * .8, cang = ca + Math.PI / 2;
        var X = lerp(px, cx, me.ci), Y = lerp(py, cy, me.ci);
        var ANG = me.ci > .5 ? cang : ang; if (me.ci > 0 && me.ci < 1) ANG = lerpAng(ang, cang, me.ci);
        var cw = lerp(ww, clamp(TAU * R * .8 / n * 1.0, 6, S * .09), me.ci);
        // twist + alternate
        var phi = me.tw * (k + 1) / n * TAU * 1.25 + me.tw * r.t * 1.2;
        var hy = Math.cos(phi);
        if (k % 2 === 1) hy *= lerp(1, .14, me.al);
        var size = 1 - t * .35;
        var light = .55 + .45 * Math.cos(ANG - Math.PI / 2 + .6) * (hy >= 0 ? 1 : -.4);
        list.push([X, Y, ANG, cw, hh * lerp(size, .62, me.ci) * hy, light, hy < 0]);
      }
      // mirror (M): copy of everything across the middle line
      var all = list.slice();
      if (me.mi > .01) list.forEach(function (q) {
        var mx = W - q[0];
        all.push([lerp(q[0], mx, me.mi), q[1], q[2], q[3], q[4], q[5] * .85, q[6], 1]);
      });
      // guide line
      ctx.save();
      ctx.setLineDash([3, 6]); ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1;
      if (me.ci < .5) { ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(Cx, Cy, B.x, B.y); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(Ox, Oy, R * .8, 0, TAU); ctx.stroke(); }
      if (me.mi > .5) { ctx.globalAlpha = .5 * me.mi; ctx.beginPath(); ctx.moveTo(W / 2, H * .08); ctx.lineTo(W / 2, H * .92); ctx.stroke(); }
      ctx.restore();
      // draw far (small y) first for depth
      all.sort(function (a, b) { return a[1] - b[1]; });
      all.forEach(function (q) {
        if (q[7]) { ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(-1, 1); piece(ctx, 0, 0, q[2], q[3], q[4], q[5], q[6]); ctx.restore(); }
        else piece(ctx, q[0], q[1], q[2], q[3], q[4], q[5], q[6]);
      });
      // A and B handles
      ring(ctx, Ox, Oy, 5, .9);
      if (me.ci < .5) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(B.x, B.y, 4.5, 0, TAU); ctx.fill(); ring(ctx, B.x, B.y, 9, .35); }
      // HUD
      ctx.font = "500 12px 'Geist Mono', ui-monospace, monospace"; ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.textBaseline = "top";
      var hud = n * (me.mi > .5 ? 2 : 1) + " copies";
      ctx.fillText(hud, 20, 20);
      var on = []; if (K.c) on.push("C circle"); if (K.m) on.push("M mirror"); if (K.w) on.push("W twist"); if (K.q) on.push("Q alternate");
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillText(on.join("   ") || "Shift D", 20, 38);
    }
  };
  function lerpAng(a, b, t) { var d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; }
  function ring(ctx, x, y, r, a) { ctx.strokeStyle = "rgba(255,255,255," + a + ")"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }

  /* ======================= blend bUild ======================= */
  var blendDemo = {
    tip: { x: 0, y: 0 },
    resize: function (r) { if (!this.tip.x) { this.tip.x = r.w * .8; this.tip.y = r.h * .3; } },
    frame: function (r, dt) {
      var ctx = r.ctx, W = r.w, H = r.h, S = Math.min(W, H), me = this;
      var px = W * .5, pw = S * .17, top = H * .3, bot = H * 1.02;
      var A = { x: px + pw * .2, y: H * .5 };
      var tx, ty;
      if (!r.idle()) { tx = r.p.x; ty = r.p.y; }
      else { var a = r.t * .6; tx = W * (.8 + .08 * Math.sin(a * 1.3)); ty = H * (.38 + .22 * Math.sin(a)); }
      tx = Math.max(tx, A.x + S * .08);
      me.tip.x = lerp(me.tip.x, tx, 1 - Math.exp(-dt * 8)); me.tip.y = lerp(me.tip.y, ty, 1 - Math.exp(-dt * 8));
      glow(ctx, W * .5, H * .55, S * .65, .07);
      var rad = S * .045;
      function arm(sx) {
        var T = { x: sx(me.tip.x), y: me.tip.y }, A2 = { x: sx(A.x), y: A.y };
        var dir = sx(1) - sx(0);
        var d = Math.hypot(T.x - A2.x, T.y - A2.y);
        var c1 = { x: A2.x + dir * d * .45, y: A2.y }, c2 = { x: T.x - dir * d * .2, y: T.y + d * .25 };
        var N = 48, pts = [];
        for (var i = 0; i <= N; i++) {
          var t = i / N, u = 1 - t;
          pts.push({ x: u * u * u * A2.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * T.x,
                     y: u * u * u * A2.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * T.y, t: t });
        }
        ctx.lineCap = "round";
        [[1, .06, 0], [.94, .14, -.04], [.84, .24, -.09], [.72, .34, -.15], [.58, .45, -.21], [.44, .56, -.27], [.30, .68, -.33], [.16, .8, -.4]].forEach(function (L) {
          for (var i = 0; i < N; i++) {
            var a = pts[i], b = pts[i + 1], wr = rad * (1 - a.t * .45);
            ctx.strokeStyle = grey(L[1]); ctx.lineWidth = wr * 2 * L[0];
            ctx.beginPath(); ctx.moveTo(a.x, a.y + wr * L[2]); ctx.lineTo(b.x, b.y + wr * L[2]); ctx.stroke();
          }
        });
        return { T: T, M: pts[N >> 1], A: A2 };
      }
      // pillar
      var g = ctx.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0);
      g.addColorStop(0, grey(.08)); g.addColorStop(.35, grey(.62)); g.addColorStop(.55, grey(.4)); g.addColorStop(1, grey(.07));
      var m1 = arm(function (x) { return 2 * px - x; });
      var m = arm(function (x) { return x; });
      ctx.save(); roundRect(ctx, px - pw / 2, top, pw, bot - top, pw * .5); ctx.fillStyle = g; ctx.fill(); ctx.clip();
      var gt = ctx.createRadialGradient(px - pw * .12, top + pw * .25, 0, px, top + pw * .3, pw * .7);
      gt.addColorStop(0, "rgba(255,255,255,.3)"); gt.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gt; ctx.fillRect(px - pw / 2, top, pw, pw * 1.2);
      // soft contact shadow where the arms leave the pillar
      [[m.A.x, 1], [m1.A.x, -1]].forEach(function (q) {
        var sg = ctx.createRadialGradient(q[0], A.y, 0, q[0], A.y, rad * 2.2);
        sg.addColorStop(0, "rgba(0,0,0,.45)"); sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg; ctx.fillRect(q[0] - rad * 2.2, A.y - rad * 2.2, rad * 4.4, rad * 4.4);
      });
      ctx.restore();
      // arms come out of the pillar surface: redraw the visible part on top
      ctx.save(); ctx.beginPath(); ctx.rect(px + pw / 2 - 1, 0, W, H); ctx.rect(0, 0, px - pw / 2 + 1, H); ctx.clip();
      arm(function (x) { return 2 * px - x; }); m = arm(function (x) { return x; });
      ctx.restore();
      // dots: A, middle, tip
      var ax = px + pw / 2; ring(ctx, ax + rad * .6, m.A.y, 6, .9);
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(m.M.x, m.M.y, 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(m.T.x, m.T.y, 4.5, 0, TAU); ctx.fill(); ring(ctx, m.T.x, m.T.y, 11, .4);
      ctx.font = "500 12px 'Geist Mono', ui-monospace, monospace"; ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.textBaseline = "middle";
      ctx.fillText("A", ax + rad * .6 - 4, m.A.y + rad + 14); ctx.fillText("B", m.T.x + 16, m.T.y);
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.textBaseline = "top"; ctx.fillText("Y mirror", 20, 20);
      void m1;
    }
  };
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ======================= time bUild ======================= */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var timeDemo = {
    steps: null, N: 128, k: 0, user: false, slider: null, label: null,
    build: function () {
      var rand = rng(7), f = [], i;
      for (i = 0; i < this.N; i++) {
        var type = i < 14 ? "blob" : (i % 9 === 0 ? "row" : (rand() < .42 ? "spike" : "blob"));
        var c = (type === "spike" || type === "row") ? (-Math.PI / 2 + (rand() - .5) * 2.6) : rand() * TAU;
        f.push({ type: type, c: c, w: type === "blob" ? .25 + rand() * .55 : .05 + rand() * .07,
                 a: type === "blob" ? .012 + rand() * .03 : .14 + rand() * .3, n: 4 + Math.floor(rand() * 5) });
      }
      this.steps = f; this.sc = 1;
      var M = 0; for (i = 0; i < 180; i++) M = Math.max(M, this.radius(i / 180 * TAU, this.N - 1) - .17);
      this.sc = .2 / M;
    },
    radius: function (th, k) {
      var r = .17, sc = this.sc || 1, f = this.steps, kk = Math.floor(k), part = k - kk;
      for (var i = 0; i <= kk && i < f.length; i++) {
        var s = (i < kk ? 1 : ease(part)) * sc;
        if (s <= 0) continue;
        var q = f[i];
        if (q.type === "row") {
          for (var j = 0; j < q.n; j++) {
            var cc = q.c + (j - q.n / 2) * .16, dd = angd(th, cc);
            r += s * q.a * .55 * Math.exp(-(dd * dd) / (2 * .03 * .03)) * (1 - j / q.n * .5);
          }
        } else {
          var d = angd(th, q.c);
          r += s * q.a * Math.exp(-(d * d) / (2 * q.w * q.w));
        }
      }
      return r;
    },
    path: function (ctx, cx, cy, S, k) {
      ctx.beginPath();
      for (var i = 0; i <= 360; i++) {
        var th = i / 360 * TAU, r = this.radius(th, k) * S;
        var x = cx + Math.cos(th) * r * 1.08, y = cy + Math.sin(th) * r * .92;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
    },
    resize: function () { if (!this.steps) this.build(); },
    frame: function (r, dt) {
      var ctx = r.ctx, W = r.w, H = r.h, S = Math.min(W, H), me = this;
      if (!me.slider) {
        var fig = r.c.closest("figure");
        me.slider = fig && fig.querySelector(".scrub"); me.label = fig && fig.querySelector("[data-step]");
        if (me.slider) me.slider.addEventListener("input", function () { me.user = true; me.userT = performance.now(); me.k = me.slider.value / 1000 * (me.N - 1); });
      }
      if (me.user && performance.now() - me.userT > 5000) me.user = false;
      if (!me.user) {
        me.play = (me.play || 0) + dt;
        var len = 9, hold = 1.8, cyc = len + hold;
        var u = (me.play % cyc) / len;
        me.k = clamp(u, 0, 1) * (me.N - 1);
        if (me.slider) me.slider.value = Math.round(me.k / (me.N - 1) * 1000);
      }
      var cx = W * .5, cy = H * .56;
      glow(ctx, cx, cy, S * .62, .08);
      // onion skins (earlier steps)
      ctx.lineWidth = 1;
      [24, 16, 8].forEach(function (back, i) {
        var kk = me.k - back; if (kk < 0) return;
        me.path(ctx, cx, cy, S, kk); ctx.strokeStyle = "rgba(255,255,255," + (.05 + i * .03) + ")"; ctx.stroke();
      });
      // body
      me.path(ctx, cx, cy, S, me.k);
      var g = ctx.createRadialGradient(cx - S * .1, cy - S * .14, S * .02, cx, cy, S * .52);
      g.addColorStop(0, grey(.82)); g.addColorStop(.35, grey(.46)); g.addColorStop(.75, grey(.16)); g.addColorStop(1, grey(.05));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 1.2; ctx.stroke();
      // step ticks
      var n = me.N, y0 = H * .1, x0 = W * .14, x1 = W * .86;
      for (var i = 0; i < n; i += 2) {
        var x = lerp(x0, x1, i / (n - 1)), on = i <= me.k;
        ctx.fillStyle = on ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.14)";
        ctx.fillRect(x, y0, 1.2, on && Math.abs(i - me.k) < 2.5 ? 14 : 7);
      }
      if (me.label) me.label.textContent = Math.floor(me.k) + 1;
    }
  };
  function angd(a, b) { return ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI; }

  /* ======================= chain bUild ======================= */
  var chainDemo = {
    head: null, trail: [], N: 44,
    ghost: function (r, t) { var a = t * .55; return { x: r.w * .5 + Math.sin(a) * r.w * .32, y: r.h * .5 + Math.sin(a * 2) * r.h * .2 }; },
    resize: function (r) {
      if (this.head) return;
      this.trail = [];
      for (var t = 0; t > -14; t -= .01) this.trail.push(this.ghost(r, t));
      this.head = { x: this.trail[0].x, y: this.trail[0].y };
    },
    frame: function (r, dt) {
      var ctx = r.ctx, W = r.w, H = r.h, S = Math.min(W, H), me = this;
      var tx, ty;
      if (!r.idle()) { tx = r.p.x; ty = r.p.y; }
      else { var gq = me.ghost(r, r.t); tx = gq.x; ty = gq.y; }
      // weight: the head eases toward the target
      var hx = lerp(me.head.x, tx, 1 - Math.exp(-dt * 3.2)), hy = lerp(me.head.y, ty, 1 - Math.exp(-dt * 3.2));
      me.head.x = hx; me.head.y = hy;
      var last = me.trail[0];
      if (Math.hypot(hx - last.x, hy - last.y) > 1.5) me.trail.unshift({ x: hx, y: hy });
      var seg = S * .032;
      // pieces at chord distance along the trail
      var pts = [{ x: hx, y: hy }], j = 0, cur = { x: hx, y: hy };
      for (var i = 1; i < me.N; i++) {
        var want = seg * (1 - i / me.N * .45), found = false;
        while (j < me.trail.length - 1) {
          var q = me.trail[j + 1];
          if (Math.hypot(q.x - cur.x, q.y - cur.y) >= want) {
            var a2 = me.trail[j], dx = q.x - a2.x, dy = q.y - a2.y, lo = 0, hi = 1;
            for (var it = 0; it < 12; it++) { var mid = (lo + hi) / 2; var mx = a2.x + dx * mid, my = a2.y + dy * mid; if (Math.hypot(mx - cur.x, my - cur.y) < want) lo = mid; else hi = mid; }
            cur = { x: a2.x + dx * lo, y: a2.y + dy * lo }; found = true; break;
          }
          j++;
        }
        if (!found) { var p0 = pts[pts.length - 1]; cur = { x: p0.x - want, y: p0.y }; }
        pts.push(cur);
      }
      if (me.trail.length > j + 40) me.trail.length = j + 40;
      // loss: the tail cuts corners a little
      for (var s = 0; s < 2; s++) for (var i2 = 2; i2 < pts.length - 1; i2++) {
        var w = .18 * i2 / pts.length;
        pts[i2] = { x: lerp(pts[i2].x, (pts[i2 - 1].x + pts[i2 + 1].x) / 2, w), y: lerp(pts[i2].y, (pts[i2 - 1].y + pts[i2 + 1].y) / 2, w) };
      }
      glow(ctx, W * .5, H * .5, S * .7, .06);
      // tail first
      for (var k = pts.length - 1; k >= 0; k--) {
        var p = pts[k], pn = pts[Math.max(0, k - 1)], pp = pts[Math.min(pts.length - 1, k + 1)];
        var ang = Math.atan2(pn.y - pp.y, pn.x - pp.x);
        var t = k / pts.length, size = S * (.04 * (1 - t * .75) + .008);
        var light = .55 + .45 * Math.cos(ang + 1.0);
        // fins
        if (k === 4 || k === 6 || k === 18) {
          var fl = size * (k === 18 ? 1.8 : 2.6);
          piece(ctx, p.x, p.y, ang + Math.PI - .6, size * .9, fl, light, false);
          piece(ctx, p.x, p.y, ang + .6, size * .9, fl, light * .8, false);
        }
        chevron(ctx, p.x, p.y, ang, size, light, k === 0);
      }
    }
  };
  function chevron(ctx, x, y, ang, s, L, head) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(0, -s, 0, s);
    g.addColorStop(0, grey(.12 + .2 * L)); g.addColorStop(.42, grey(.4 + .55 * L)); g.addColorStop(.6, grey(.2 + .3 * L)); g.addColorStop(1, grey(.05));
    ctx.fillStyle = g;
    ctx.beginPath();
    if (head) {
      ctx.moveTo(s * 1.5, 0); ctx.quadraticCurveTo(s * .6, -s * 1.1, -s * .6, -s * .9);
      ctx.quadraticCurveTo(-s * .2, 0, -s * .6, s * .9); ctx.quadraticCurveTo(s * .6, s * 1.1, s * 1.5, 0);
    } else {
      ctx.moveTo(s * .6, 0); ctx.quadraticCurveTo(s * .35, -s * .8, -s * .35, -s * .85);
      ctx.quadraticCurveTo(-s * .05, -s * .3, -s * .3, 0);
      ctx.quadraticCurveTo(-s * .05, s * .3, -s * .35, s * .85); ctx.quadraticCurveTo(s * .35, s * .8, s * .6, 0);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = grey(1, .12 + .2 * L); ctx.lineWidth = .8; ctx.stroke();
    ctx.restore();
  }

  /* ---------- boot ---------- */
  var IMPLS = { clone: cloneDemo, blend: blendDemo, time: timeDemo, chain: chainDemo };
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("canvas[data-demo]"), function (c) {
      var impl = IMPLS[c.getAttribute("data-demo")]; if (impl) new Runner(c, impl);
    });
    // clone key buttons + real keyboard while the demo is on screen
    var btns = document.querySelectorAll(".kbd--toggle[data-key]");
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener("click", function () { cloneDemo.user = true; setCloneKey(b.dataset.key, !CLONE_KEYS[b.dataset.key]); });
    });
    cloneListeners.push(function (k, on) {
      Array.prototype.forEach.call(btns, function (b) { if (b.dataset.key === k) b.setAttribute("aria-pressed", on ? "true" : "false"); });
    });
    var stage = document.querySelector('canvas[data-demo="clone"]');
    var stageVis = false;
    if (stage) {
      new IntersectionObserver(function (es) { stageVis = es[0].intersectionRatio > .35; }, { threshold: [0, .35, .7] }).observe(stage);
      document.addEventListener("keydown", function (e) {
        if (!stageVis || e.ctrlKey || e.metaKey || e.altKey) return;
        var tag = (document.activeElement && document.activeElement.tagName) || "";
        if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
        var k = e.key.toLowerCase();
        if (k in CLONE_KEYS) { cloneDemo.user = true; setCloneKey(k, !CLONE_KEYS[k]); }
        else if (/^[2-9]$/.test(k)) { cloneDemo.user = true; cloneDemo.n = +k; }
        else if (k === "0") { cloneDemo.user = true; cloneDemo.n = 10; }
      });
      stage.addEventListener("wheel", function (e) {
        if (!cloneDemo.armed) return;
        e.preventDefault();
        cloneDemo.user = true;
        cloneDemo.n = clamp(cloneDemo.n + (e.deltaY < 0 ? 1 : -1), 2, 40);
      }, { passive: false });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
