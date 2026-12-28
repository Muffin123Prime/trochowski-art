/* Pinselstrich: Mittellinie und Mittelkreis sehen aus, als würden sie mit dem Pinsel gemalt.
   Ein Strich besteht aus einer Farbfläche, die am Anfang satt ansetzt und zum Ende dünner wird,
   einem dichteren Kern und einzelnen Borsten, die zum Ende hin trocken werden (Lücken).
   Eine Maske legt den Strich nach und nach frei, so entsteht die Malbewegung.
   Ausgelöst wird sie mit der Klasse "paint" am <svg> oder an .halfway.in / .contact.in. */
(function () {
  "use strict";
  var uid = 0;

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
  }
  function f(n) { return Math.round(n * 10) / 10; }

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
    // Kreis: beginnt links auf der Linie, im Uhrzeigersinn, ein Stück über den Anfang hinaus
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
  function length(p) { var L = 0; for (var i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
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

  /* svg: das <svg>; o: { w: Strichbreite in viewBox-Einheiten, rough: Kantenrauheit, shapes: [...] }
     Formen: {type:"line", x1,y1,x2,y2, bow, delay, dur} · {type:"circle", cx,cy,r, over, delay, dur} · {type:"dot", cx,cy,r, delay} */
  function brush(svg, o) {
    var w = o.w, id = "br" + (++uid), html = [], fr = o.rough != null ? o.rough : 0.45;
    html.push('<defs><filter id="' + id + 'f" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="' + (1.4 / w).toFixed(3) + '" numOctaves="3" seed="7" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(w * fr) + '" xChannelSelector="R" yChannelSelector="G"/></filter>');
    var geo = o.shapes.map(function (s, i) {
      if (s.type === "dot") return null;
      var n = s.type === "line" ? 90 : 140, p = centre(s, n), nm = normals(p), r = rng(97 + i * 31);
      var wd = p.map(function (q, j) { return w * press(j / n, r); });
      html.push('<mask id="' + id + "m" + i + '" maskUnits="userSpaceOnUse">' +
        '<path class="br-reveal" d="' + line(p) + '" pathLength="1" fill="none" stroke="#fff" stroke-width="' + f(w * 4) + '" stroke-linecap="round" stroke-linejoin="round" style="--d:' + (s.delay || 0) + "s;--t:" + (s.dur || 1.4) + 's"/></mask>');
      return { p: p, nm: nm, wd: wd, L: length(p) };
    });
    html.push("</defs>");
    o.shapes.forEach(function (s, i) {
      if (s.type === "dot") {
        html.push('<circle class="br-dot" cx="' + f(s.cx) + '" cy="' + f(s.cy) + '" r="' + f(s.r) + '" fill="currentColor" filter="url(#' + id + 'f)" style="--d:' + (s.delay || 0) + 's"/>');
        return;
      }
      var G = geo[i], g = ['<g mask="url(#' + id + "m" + i + ')"><g filter="url(#' + id + 'f)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'];
      // Farbfläche und dichter Kern, beide mit Pinseldruck
      g.push('<path d="' + ribbon(G.p, G.nm, G.wd, 1) + '" fill="currentColor" stroke="none" opacity=".24"/>');
      g.push('<path d="' + ribbon(G.p, G.nm, G.wd, 0.5) + '" fill="currentColor" stroke="none" opacity=".2"/>');
      // Borsten, folgen dem Druck und werden zum Ende trocken
      var bk = [-0.44, -0.33, -0.21, -0.1, 0.02, 0.13, 0.25, 0.36, 0.45];
      bk.forEach(function (k, j) {
        var bw = w * (0.07 + ((j * 7) % 5) * 0.022), op = (0.5 + ((j * 3) % 4) * 0.13).toFixed(2);
        g.push('<path d="' + line(offset(G.p, G.nm, G.wd, k)) + '" stroke-width="' + f(bw) + '" opacity="' + op + '" stroke-dasharray="' + dry(G.L, 31 + i * 13 + j * 5, w * 0.8, 0.28 + ((j * 5) % 6) * 0.08) + '"/>');
      });
      // Farbklecks am Ansatz
      var q = G.p[1];
      g.push('<ellipse cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" rx="' + f(w * 0.75) + '" ry="' + f(w * 0.55) + '" fill="currentColor" stroke="none" opacity=".3"/>');
      g.push("</g></g>");
      html.push(g.join(""));
    });
    svg.innerHTML = html.join("");
    svg.classList.add("brush");
    return svg;
  }
  window.brush = brush;

  // Ladebildschirm sofort malen: Mittellinie, dann Kreis, dann Anstoßpunkt
  var ld = document.querySelector(".loader-pitch");
  if (ld) {
    brush(ld, { w: 10, shapes: [
      { type: "line", x1: 18, y1: 200, x2: 982, y2: 200, bow: 2.5, delay: 0.05, dur: 1.15 },
      { type: "circle", cx: 500, cy: 200, r: 92, delay: 0.75, dur: 1.0 },
      { type: "dot", cx: 500, cy: 200, r: 6.5, delay: 1.6 }
    ] });
    ld.classList.add("paint");
  }
})();
