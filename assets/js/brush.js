/* Pinselstrich: Ein Pinsel fährt über die Seite und malt Mittellinie, Anstoßkreis und Anstoßpunkt.
   Der Strich selbst (Farbfläche, Kern, Borstenspuren, ausgefranste Kanten) wird einmal als Bild
   gerendert. Während der Animation wird nur eine Maske verlängert und der Pinsel verschoben,
   das hält die Bewegung auch auf dem Handy flüssig. */
(function () {
  "use strict";
  var uid = 0, reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeStroke(t) { return 0.3 * t + 0.7 * (0.5 - 0.5 * Math.cos(Math.PI * t)); }
  function easeMove(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // Mittellinie des Strichs als Punktfolge, leicht unregelmäßig wie von Hand
  function centre(s, n) {
    var pts = [], i, t;
    if (s.type === "line") {
      var bow = s.bow || 0;
      for (i = 0; i <= n; i++) {
        t = i / n;
        pts.push([s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t + bow * 4 * t * (1 - t) + Math.sin(t * 9.3 + 1) * bow * 0.15]);
      }
      return pts;
    }
    // Kreis: beginnt links auf der Linie und läuft ein Stück über den Anfang hinaus
    var over = s.over != null ? s.over : 0.1, ry = s.r * (s.squash || 0.988);
    for (i = 0; i <= n; i++) {
      t = i / n;
      var a = Math.PI + Math.PI * 2 * (1 + over) * t, drift = 1 + Math.sin(a * 1.7 + 0.6) * 0.006 + t * 0.012;
      pts.push([s.cx + Math.cos(a) * s.r * drift, s.cy - Math.sin(a) * ry * drift]);
    }
    return pts;
  }
  function normals(p) {
    return p.map(function (q, i) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [-dy / l, dx / l];
    });
  }
  // Pinseldruck: setzt satt an, bleibt breit, wird zum Ende dünn
  function press(t, r) { return (0.42 + 0.58 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)), 0.55)) * (0.94 + r() * 0.12); }
  function line(p) { return "M" + p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join(" L"); }
  function ribbon(p, nm, wd, k) {
    var a = [], b = [];
    p.forEach(function (q, i) {
      var h = wd[i] * k / 2;
      a.push([q[0] + nm[i][0] * h, q[1] + nm[i][1] * h]);
      b.push([q[0] - nm[i][0] * h, q[1] - nm[i][1] * h]);
    });
    return line(a.concat(b.reverse())) + " Z";
  }
  function offset(p, nm, wd, k) { return p.map(function (q, i) { return [q[0] + nm[i][0] * wd[i] * k, q[1] + nm[i][1] * wd[i] * k]; }); }
  function cumul(p) { var c = [0]; for (var i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return c; }
  // Strich mit Lücken, die zum Ende hin größer werden (Farbe geht aus)
  function dry(L, seed, w, dryFrom) {
    var r = rng(seed), out = [], t = 0;
    while (t < L) {
      var dash = (0.5 + r() * 2.8) * w * 8, p = t / L, gap = 0;
      if (p > dryFrom) gap = r() < 0.3 + (p - dryFrom) * 1.8 ? r() * w * (1.5 + (p - dryFrom) * 18) : 0;
      else if (r() < 0.16) gap = r() * w * 1.4;
      out.push(f(dash), Math.max(0.1, f(gap)));
      t += dash + gap;
    }
    return out.join(" ");
  }

  // Der Pinsel, gezeichnet entlang +x mit der Spitze bei 0, u = Strichbreite
  function tool(id, u, paint) {
    var U = function (n) { return f(n * u); };
    return '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="' + paint + '"/><stop offset=".42" stop-color="' + paint + '"/><stop offset=".62" stop-color="#6d625a"/><stop offset="1" stop-color="#2a231f"/></linearGradient>' +
      '<linearGradient id="' + id + 'm" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8e8b86"/><stop offset=".28" stop-color="#f4f1ec"/><stop offset=".55" stop-color="#a9a6a0"/><stop offset="1" stop-color="#5d5a56"/></linearGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7c4d4"/><stop offset=".35" stop-color="#eea3bd"/><stop offset="1" stop-color="#a9617b"/></linearGradient>' +
      '</defs>' +
      // Schatten auf dem Untergrund
      '<g class="bt-shadow" opacity=".32"><path d="M' + U(5) + " " + U(-0.7) + " C" + U(9) + " " + U(-0.85) + " " + U(13) + " " + U(-0.6) + " " + U(17.4) + " " + U(-0.4) + " Q" + U(18.4) + " 0 " + U(17.4) + " " + U(0.4) + " C" + U(13) + " " + U(0.6) + " " + U(9) + " " + U(0.85) + " " + U(5) + " " + U(0.7) + 'Z" fill="#000"/></g>' +
      '<g class="bt-body">' +
      // Borsten mit Farbe an der Spitze
      '<path d="M0 0 C' + U(0.35) + " " + U(-0.42) + " " + U(1.7) + " " + U(-0.8) + " " + U(3.5) + " " + U(-0.74) + " L" + U(3.5) + " " + U(0.74) + " C" + U(1.7) + " " + U(0.8) + " " + U(0.35) + " " + U(0.42) + ' 0 0Z" fill="url(#' + id + 'b)"/>' +
      '<path d="M' + U(0.9) + " " + U(-0.18) + " L" + U(3.3) + " " + U(-0.4) + " M" + U(1.2) + " " + U(0.2) + " L" + U(3.3) + " " + U(0.36) + '" stroke="rgba(0,0,0,.22)" stroke-width="' + U(0.06) + '" fill="none"/>' +
      // Zwinge aus Metall
      '<rect x="' + U(3.4) + '" y="' + U(-0.82) + '" width="' + U(2.3) + '" height="' + U(1.64) + '" rx="' + U(0.14) + '" fill="url(#' + id + 'm)"/>' +
      '<path d="M' + U(4.9) + " " + U(-0.82) + " V" + U(0.82) + " M" + U(5.15) + " " + U(-0.82) + " V" + U(0.82) + '" stroke="rgba(0,0,0,.25)" stroke-width="' + U(0.07) + '"/>' +
      // Stiel, lackiert
      '<path d="M' + U(5.65) + " " + U(-0.78) + " C" + U(9) + " " + U(-0.92) + " " + U(13) + " " + U(-0.64) + " " + U(17.2) + " " + U(-0.42) + " Q" + U(18.2) + " 0 " + U(17.2) + " " + U(0.42) + " C" + U(13) + " " + U(0.64) + " " + U(9) + " " + U(0.92) + " " + U(5.65) + " " + U(0.78) + 'Z" fill="url(#' + id + 'h)"/>' +
      '<path d="M' + U(6.2) + " " + U(-0.4) + " C" + U(10) + " " + U(-0.5) + " " + U(13.5) + " " + U(-0.36) + " " + U(16.8) + " " + U(-0.22) + '" stroke="rgba(255,255,255,.55)" stroke-width="' + U(0.12) + '" stroke-linecap="round" fill="none"/>' +
      "</g>";
  }

  /* svg: das <svg> mit viewBox; o: { w, color, opacity, rough, tool, toolSize, speed, mode: "now"|"view", done, shapes: [...] }
     Formen: {type:"line", x1,y1,x2,y2, bow, dur} · {type:"circle", cx,cy,r, over, dur} · {type:"dot", cx,cy,r} */
  function brush(svg, o) {
    var w = o.w, id = "br" + (++uid), fr = o.rough != null ? o.rough : 0.45, color = o.color || "#ece7df";
    var vb = svg.viewBox.baseVal, VW = vb.width, VH = vb.height;
    var mask = [], parts = [], art;
    // jede Form bekommt ihr eigenes Bild, sonst würde die Maske der Linie Teile des Kreises freilegen
    var head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + VW + " " + VH + '" width="' + VW + '" height="' + VH + '">' +
      '<filter id="r" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + (1.4 / w).toFixed(3) + '" numOctaves="3" seed="7" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(w * fr) + '" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<g filter="url(#r)" fill="none" stroke="' + color + '" stroke-linecap="round" stroke-linejoin="round">';
    function pic(a) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(head + a.join("") + "</g></svg>"); }
    o.shapes.forEach(function (s, i) {
      art = [];
      if (s.type === "dot") {
        art.push('<circle cx="' + f(s.cx) + '" cy="' + f(s.cy) + '" r="' + f(s.r) + '" fill="' + color + '" stroke="none" opacity=".9"/>');
        mask.push('<mask id="' + id + "k" + i + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + VW + '" height="' + VH + '"><circle class="br-m" cx="' + f(s.cx) + '" cy="' + f(s.cy) + '" r="0" fill="#fff"/></mask>');
        parts.push({ s: s, kind: "dot", href: pic(art), i: i });
        return;
      }
      var n = s.type === "line" ? 90 : 140, p = centre(s, n), nm = normals(p), r = rng(97 + i * 31), c = cumul(p), L = c[c.length - 1];
      var wd = p.map(function (q, j) { return w * press(j / n, r); });
      art.push('<path d="' + ribbon(p, nm, wd, 1) + '" fill="' + color + '" stroke="none" opacity=".26"/>');
      art.push('<path d="' + ribbon(p, nm, wd, 0.5) + '" fill="' + color + '" stroke="none" opacity=".22"/>');
      [-0.44, -0.33, -0.21, -0.1, 0.02, 0.13, 0.25, 0.36, 0.45].forEach(function (k, j) {
        var bw = w * (0.07 + ((j * 7) % 5) * 0.022), op = (0.52 + ((j * 3) % 4) * 0.13).toFixed(2);
        art.push('<path d="' + line(offset(p, nm, wd, k)) + '" stroke-width="' + f(bw) + '" opacity="' + op + '" stroke-dasharray="' + dry(L, 31 + i * 13 + j * 5, w * 0.8, 0.28 + ((j * 5) % 6) * 0.08) + '"/>');
      });
      art.push('<ellipse cx="' + f(p[1][0]) + '" cy="' + f(p[1][1]) + '" rx="' + f(w * 0.75) + '" ry="' + f(w * 0.55) + '" fill="' + color + '" stroke="none" opacity=".32"/>');
      mask.push('<mask id="' + id + "k" + i + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + VW + '" height="' + VH + '"><path class="br-m" d="' + line(p) + '" pathLength="1" fill="none" stroke="#fff" stroke-width="' + f(w * 4) + '" stroke-linecap="butt" stroke-linejoin="round" stroke-dasharray="1 2" stroke-dashoffset="1"/></mask>');
      parts.push({ s: s, kind: "stroke", p: p, c: c, L: L, href: pic(art), i: i });
    });
    var useTool = o.tool !== false && !reduced;
    svg.innerHTML =
      "<defs>" + mask.join("") + "</defs>" +
      "<g" + (o.opacity != null ? ' opacity="' + o.opacity + '"' : "") + ">" + parts.map(function (pt) {
        return '<image href="' + pt.href + '" x="0" y="0" width="' + VW + '" height="' + VH + '" preserveAspectRatio="none" mask="url(#' + id + "k" + pt.i + ')"/>';
      }).join("") + "</g>" +
      (useTool ? '<g class="br-tool" opacity="0" style="pointer-events:none">' + tool(id + "t", o.toolSize || w, color) + "</g>" : "");
    svg.classList.add("brush");
    var ms = svg.querySelectorAll(".br-m"), toolEl = svg.querySelector(".br-tool"), shadow = toolEl && toolEl.querySelector(".bt-shadow");
    parts.forEach(function (pt, i) { pt.el = ms[i]; });

    function at(pt, t) {
      var target = t * pt.L, c = pt.c, lo = 0, hi = c.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (c[mid] < target) lo = mid; else hi = mid; }
      var k = (target - c[lo]) / ((c[hi] - c[lo]) || 1), a = pt.p[lo], b = pt.p[hi];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
    function setStroke(pt, t) { pt.el.setAttribute("stroke-dashoffset", (1 - t).toFixed(4)); }
    function setDot(pt, t) { pt.el.setAttribute("r", f(pt.s.r * 1.8 * t)); }
    var BASE = -36, u = o.toolSize || w;
    function pose(x, y, lift, tilt, alpha) {
      if (!toolEl) return;
      var lx = u * 1.1 * lift, ly = -u * 2.6 * lift;
      toolEl.setAttribute("transform", "translate(" + f(x + lx) + " " + f(y + ly) + ") rotate(" + (BASE + tilt).toFixed(1) + ") scale(" + (1 + lift * 0.06).toFixed(3) + ")");
      toolEl.setAttribute("opacity", alpha.toFixed(3));
      if (shadow) shadow.setAttribute("transform", "translate(" + f(u * (0.5 + lift * 1.6)) + " " + f(u * (1 + lift * 2.4)) + ")");
    }

    // Ablauf: anfliegen, Linie malen, absetzen und zum Kreis, Kreis malen, Punkt tupfen, abheben
    var sp = o.speed || 1, steps = [], last = null;
    function travel(to, d) { var from = last; steps.push({ d: d * sp, run: function (t) {
      var e = easeMove(t), arc = Math.sin(Math.PI * t);
      if (!from) pose(to[0], to[1], 1 - e, 0, e);
      else pose(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, Math.max(0, arc * 0.9), 0, 1);
    } }); last = to; }
    parts.forEach(function (pt) {
      if (pt.kind === "stroke") {
        var start = pt.p[0];
        travel([start[0], start[1]], last ? 0.38 : 0.42);
        steps.push({ d: (pt.s.dur || 1.4) * sp, run: function (t) {
          var e = easeStroke(t), q = at(pt, e);
          setStroke(pt, e);
          pose(q[0], q[1], 0, Math.sin(q[2]) * 9, 1);
        }, end: function () { setStroke(pt, 1); } });
        var endp = pt.p[pt.p.length - 1]; last = [endp[0], endp[1]];
      } else {
        travel([pt.s.cx, pt.s.cy], 0.34);
        steps.push({ d: 0.26 * sp, run: function (t) {
          var dip = Math.sin(Math.PI * t);
          setDot(pt, Math.min(1, t * 1.6));
          pose(pt.s.cx, pt.s.cy, 0.25 * (1 - dip), 0, 1);
        }, end: function () { setDot(pt, 1); } });
      }
    });
    if (last) { var lf = last; steps.push({ d: 0.5 * sp, run: function (t) { var e = easeMove(t); pose(lf[0], lf[1], e * 1.6, 0, 1 - e); } }); }
    var total = steps.reduce(function (a, s) { return a + s.d; }, 0);

    var imgs = svg.querySelectorAll("image");
    // jedes Strichbild einmal in ein Pixelbild umrechnen und danach nur noch das zeigen
    parts.forEach(function (pt, i) {
      var im = new Image();
      im.onload = function () {
        try {
          var r = Math.min(2, window.devicePixelRatio || 1), sc = Math.min(r * (svg.getBoundingClientRect().width || VW) / VW, 4096 / VW, 4096 / VH);
          var cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(VW * sc)); cv.height = Math.max(1, Math.round(VH * sc));
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) { if (b && imgs[i]) imgs[i].setAttribute("href", URL.createObjectURL(b)); });
        } catch (e) {}
      };
      im.src = pt.href;
    });
    function finish() {
      parts.forEach(function (pt) { if (pt.kind === "dot") setDot(pt, 1); else setStroke(pt, 1); });
      if (toolEl) toolEl.setAttribute("opacity", "0");
      svg.__brushDone = true;
    }
    var playing = false;
    function play() {
      if (playing || svg.__brushDone) return;
      if (reduced) { finish(); return; }
      playing = true;
      var t0 = performance.now(), idx = 0, acc = 0;
      function frame(now) {
        if (!svg.isConnected) return;
        var el = (now - t0) / 1000;
        while (idx < steps.length && el > acc + steps[idx].d) { var s = steps[idx]; s.run(1); if (s.end) s.end(); acc += s.d; idx++; }
        if (idx >= steps.length) { finish(); return; }
        steps[idx].run(clamp((el - acc) / steps[idx].d, 0, 1));
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    if (o.done) finish();
    else if (o.mode === "now") play();
    else if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); play(); } });
      }, { rootMargin: "0px 0px -22% 0px", threshold: 0.35 });
      io.observe(svg);
    } else finish();
    return { play: play, finish: finish, duration: total };
  }
  window.brush = brush;

  // Ladebildschirm: sofort malen
  var ld = document.querySelector(".loader-pitch");
  if (ld) {
    var ctl = brush(ld, { w: 10, toolSize: 9, mode: "now", speed: 0.8, shapes: [
      { type: "line", x1: 40, y1: 200, x2: 960, y2: 200, bow: 2.5, dur: 1.15 },
      { type: "circle", cx: 500, cy: 200, r: 92, dur: 1.0 },
      { type: "dot", cx: 500, cy: 200, r: 6.5 }
    ] });
    window.__loaderPaint = Math.round(ctl.duration * 1000);
  }
})();
