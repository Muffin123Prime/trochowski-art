/* Piotr Trochowski · Malerei – Oberfläche
   Kapitel: Intro, Statement, Ausstellungswand, Werkverzeichnis, Aus der Nähe,
   Navigation, Detailansicht */
(function () {
  "use strict";

  var WORKS = window.WORKS || [];
  var SITE = window.SITE || {};
  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var IMG = "assets/img/works/";

  // Bildpfade: "-m" für Listen und Raster, groß für die Detailansicht
  function src(id, big) {
    var map = window.__IMG;
    if (map && big && map[id + "@big"]) return map[id + "@big"];
    if (map && map[id]) return map[id];
    return IMG + id + (big ? ".webp" : "-m.webp");
  }
  function file(name) { return (window.__IMG && window.__IMG[name]) || IMG + name + ".webp"; }
  // vorab weichgezeichneter Farbschein je Werk (assets/img/glow)
  function glowSrc(id) { return (window.__IMG && window.__IMG["glow-" + id]) || "assets/img/glow/" + id + ".webp"; }
  function ambSrc(id) { return (window.__IMG && window.__IMG["amb-" + id]) || "assets/img/amb/" + id + ".webp"; }

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  function priceText(w) {
    if (w.status === "verkauft") return "Verkauft";
    return typeof w.price === "number" ? euro.format(w.price) : "Preis auf Anfrage";
  }
  function untitled(w) { return !w.title || /^ohne titel$/i.test(w.title); }
  function mailto(subject) { return "mailto:" + (SITE.email || "") + "?subject=" + encodeURIComponent(subject); }
  function idxOf(id) { for (var i = 0; i < WORKS.length; i++) if (WORKS[i].id === id) return i; return -1; }
  function cm(size) {
    var m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(size || "");
    return m ? [parseFloat(m[1].replace(",", ".")), parseFloat(m[2].replace(",", "."))] : null;
  }

  /* ---------- WebGL vorhanden? ---------- */
  (function () {
    var ok = false;
    try { var c = document.createElement("canvas"); ok = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) {}
    if (!ok) { root.classList.add("no-webgl"); buildFallback(); }
  })();
  function buildFallback() {
    var box = $(".hero-fallback"); if (!box) return;
    var spots = [["w01", 58, 8, 19, -3], ["w09", 78, 30, 16, 4], ["w07", 40, 40, 13, 2], ["w14", 84, 2, 11, -5], ["w08", 66, 52, 12, -2]];
    box.innerHTML = spots.map(function (s) {
      return '<img src="' + src(s[0]) + '" alt="" style="left:' + s[1] + "%;top:" + s[2] + "%;--w:" + s[3] + "vw;--r:" + s[4] + 'deg">';
    }).join("");
  }

  /* ---------- Kontakt, Zahlen ---------- */
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  var mail = $("#mailLink");
  if (mail) { mail.href = mailto("Anfrage über die Website"); if (SITE.email) mail.textContent = SITE.email; }
  /* ---------- Kontaktformular (Netlify Forms) ---------- */
  var cform = $("#cform");
  if (cform) {
    var thema = $("#cfThema"), cfStatus = $("#cfStatus"), cfBtn = $(".cf-send", cform), cfLabel = $(".cf-label", cform);
    if (thema) {
      var last = thema.lastElementChild;
      WORKS.forEach(function (w, i) {
        if (untitled(w)) return;
        var o = document.createElement("option"); o.textContent = w.title; o.value = "Werk: " + w.title; thema.insertBefore(o, last);
      });
    }
    window.__cfPick = function (w) {
      if (!thema || !w || untitled(w)) return;
      for (var k = 0; k < thema.options.length; k++) if (thema.options[k].value === "Werk: " + w.title) thema.selectedIndex = k;
    };
    cform.addEventListener("submit", function (e) {
      e.preventDefault();
      if (cform.firma && cform.firma.value) return;
      var bad = null;
      ["name", "email", "nachricht"].forEach(function (n) {
        var f = cform[n], v = (f.value || "").trim(), err = !v || (n === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
        f.closest(".cf-field").classList.toggle("cf-err", err); if (err && !bad) bad = f;
      });
      if (bad) { cfStatus.textContent = "Bitte Name, eine gültige E-Mail-Adresse und Ihre Nachricht ausfüllen."; cfStatus.className = "cf-status is-err"; bad.focus(); return; }
      cfBtn.disabled = true; cfLabel.textContent = "Wird gesendet …"; cfStatus.textContent = ""; cfStatus.className = "cf-status";
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(new FormData(cform)).toString() })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () { cform.classList.add("is-sent"); cfStatus.textContent = "Danke! Ihre Nachricht ist angekommen. Piotr Trochowski meldet sich so bald wie möglich."; cfStatus.className = "cf-status is-ok"; cform.reset(); })
        .catch(function () { cfStatus.innerHTML = 'Das hat leider nicht geklappt. Bitte schreiben Sie direkt an <a href="' + mailto("Anfrage über die Website") + '">' + SITE.email + "</a>."; cfStatus.className = "cf-status is-err"; })
        .then(function () { cfBtn.disabled = false; cfLabel.textContent = "Nachricht senden"; });
    });
    $$(".cf-field input, .cf-field textarea", cform).forEach(function (f) { f.addEventListener("input", function () { f.closest(".cf-field").classList.remove("cf-err"); }); });
  }
  var insta = $("#instaLink"); if (insta && SITE.instagram) { insta.href = SITE.instagram; insta.hidden = false; }
  $$("#walkCount").forEach(function (el) { el.textContent = WORKS.length; });
  var wm = $("#worksMeta"); if (wm) wm.textContent = WORKS.length + " Arbeiten";

  /* ---------- Statement: Wort für Wort ---------- */
  var statement = $("#statement"), words = [];
  if (statement) {
    statement.innerHTML = statement.textContent.trim().split(/\s+/).map(function (t) { return '<span class="w">' + esc(t) + "</span>"; }).join(" ");
    words = $$(".w", statement);
    if (reduced) words.forEach(function (w) { w.classList.add("on"); });
  }

  /* ---------- Einblenden ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
  $$(".halfway, .contact").forEach(function (el) { io.observe(el); });

  /* ---------- Pinselstrich: Mittellinie mit Anstoßkreis (malt sich beim Hinscrollen) ---------- */
  var hwSvg = $("#halfwayBrush"), hwW = 0;
  function layoutHalfway() {
    if (!hwSvg || !window.brush) return;
    var r = hwSvg.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H || Math.abs(W - hwW) < 2) return;
    hwW = W;
    var bw = W < 640 ? 6 : 9, cr = H / 2 - bw * 1.4, side = W < 640 ? 20 : bw * 3;
    hwSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
    window.brush(hwSvg, { w: bw, toolSize: W < 640 ? 6.5 : 8.5, opacity: 0.78, done: hwSvg.__brushDone, shapes: [
      { type: "line", x1: side, y1: H / 2, x2: W - side, y2: H / 2, bow: bw * 0.5, dur: W < 640 ? 1.25 : 1.6 },
      { type: "circle", cx: W / 2, cy: H / 2, r: cr, dur: 1.4 },
      { type: "dot", cx: W / 2, cy: H / 2, r: bw * 0.85 }
    ] });
  }
  var ctSvg = $("#contactBrush");
  if (ctSvg && window.brush) window.brush(ctSvg, { w: 2.2, rough: 0.8, tool: false, opacity: 0.4, shapes: [
    { type: "circle", cx: 200, cy: 200, r: 194, over: 0.08, dur: 2.4 }
  ] });

  /* ---------- 01 Ausstellung: Wand ---------- */
  var walk = $("#ausstellung"), track = $("#walkTrack"), walkEnd = track && $(".walk-end", track);
  var shown = WORKS.map(function (w, i) { return { w: w, i: i, s: cm(w.size) }; }).filter(function (o) { return o.w.exhibition && o.s; });
  var hangs = [];
  if (walk && !shown.length) walk.hidden = true;
  if (walk && shown.length) {
    shown.forEach(function (o) {
      var w = o.w, el = document.createElement("div");
      el.className = "hang";
      el.innerHTML =
        '<button class="canvas" type="button" data-idx="' + o.i + '" style="--avg:' + w.avg + '" aria-label="' + esc(w.title) + ' groß ansehen">' +
          '<img src="' + src(w.id) + '" alt="' + esc(w.title) + ", " + esc(SITE.artist || "") + '" width="' + w.w + '" height="' + w.h + '" decoding="async"></button>' +
        '<p class="wall-label"><b>' + esc(w.title) + "</b>" +
          (w.technique ? "<span>" + esc(w.technique) + "</span>" : "") +
          "<span>" + esc(w.size) + "</span>" +
          '<span class="pr">' + esc(priceText(w)) + "</span></p>";
      track.insertBefore(el, walkEnd);
      hangs.push({ el: el, o: o });
    });
    track.addEventListener("click", function (e) { var c = e.target.closest(".canvas"); if (c) open(+c.dataset.idx, c); });
  }
  var walkStops = null, walkSticky = walk && $(".walk-sticky", walk), walkTop = 0, walkLen = 1, walkShift = 0, walkNow = $("#walkNow"), walkBar = $("#walkBar"), walkLast = "";
  function layoutWalk() {
    if (!walk || walk.hidden) return;
    var vw = window.innerWidth, vh = walkSticky ? walkSticky.offsetHeight : window.innerHeight, small = vw < 640;
    var maxH = 0, maxW = 0;
    shown.forEach(function (o) { maxH = Math.max(maxH, o.s[1]); maxW = Math.max(maxW, o.s[0]); });
    // Pixel pro Zentimeter: alle Bilder im selben Maßstab
    var k = Math.min(vh * (small ? 0.46 : 0.56) / maxH, vw * (small ? 0.72 : 0.34) / maxW);
    hangs.forEach(function (h) {
      var s = h.o.s, st = h.el.style;
      st.setProperty("--w", Math.round(s[0] * k) + "px");
      st.setProperty("--h", Math.round(s[1] * k) + "px");
      st.setProperty("--axis", Math.round(vh * (small ? 0.42 : 0.47)) + "px");
      st.setProperty("--labw", (small ? Math.round(s[0] * k) : 170) + "px");
      st.setProperty("--gap", (small ? 0 : 9) + "vw");
    });
    var trackW = track.scrollWidth;
    hangs.forEach(function (h) { h.cx = h.el.offsetLeft + h.el.offsetWidth * 0.4; });
    walkShift = Math.max(0, trackW - vw);
    walk.style.height = Math.round(walkShift * (small ? 1.15 : 1) + vh) + "px";
    walkLen = Math.max(1, walkShift * (small ? 1.15 : 1));
    hangs.forEach(function (h) { h.cx = h.el.offsetLeft + h.el.offsetWidth * (small ? 0.5 : 0.4); });
    // Handy: jedes Bild bleibt kurz in der Mitte stehen und gleitet dann zum nächsten
    walkStops = small ? [0].concat(hangs.map(function (h) { return clamp(h.el.offsetLeft + h.el.offsetWidth / 2 - vw / 2, 0, walkShift); }), [walkShift]) : null;
  }
  var walkLit = -1, walkX = null;
  function renderWalk(scrollY) {
    if (!walk || walk.hidden) return;
    var vh = window.innerHeight;
    // nur rechnen, solange die Wand in der Nähe ist
    if (scrollY < walkTop - vh * 1.2 || scrollY > walkTop + walkLen + vh * 1.2) return;
    var p = clamp((scrollY - walkTop) / walkLen, 0, 1);
    // Licht an der Wand erst einschalten, wenn die Wand im Bild ist
    var lit = smooth(-0.85, -0.1, (scrollY - walkTop) / window.innerHeight);
    if (Math.abs(lit - walkLit) > 0.002) { walkLit = lit; walk.style.setProperty("--lit", lit.toFixed(3)); }
    var px = p * walkShift;
    if (walkStops) {
      var seg = p * (walkStops.length - 1), i = Math.min(walkStops.length - 2, Math.floor(seg)), e = smooth(0.32, 0.82, seg - i);
      px = walkStops[i] + (walkStops[i + 1] - walkStops[i]) * e;
    }
    var x = (-px).toFixed(1);
    if (x !== walkX) {
      walkX = x;
      track.style.transform = "translate3d(" + x + "px,0,0)";
      walkBar.style.setProperty("--p", p.toFixed(4));
    }
    walk.classList.toggle("past-start", p > 0.04);
    // Welches Bild ist gerade vorn?
    var cx = window.innerWidth * 0.5 + px, best = null, bd = 1e9;
    hangs.forEach(function (h, n) {
      var d = Math.abs(h.cx - cx);
      if (d < bd) { bd = d; best = n; }
    });
    var txt = (best !== null && bd < window.innerWidth * (walkStops ? 0.75 : 0.4)) ? (pad(best + 1) + " / " + pad(hangs.length) + "   " + hangs[best].o.w.title) : "A New Playground";
    if (txt !== walkLast) { walkLast = txt; walkNow.textContent = txt; }
  }

  /* ---------- 02 Werkverzeichnis: 3D-Galerie zum Wischen ----------
     Die Reihe scrollt ganz normal (Wischen, Trackpad, Ziehen). Jedes Bild wird
     je nach Abstand zur Mitte gedreht, nach hinten geschoben und abgedunkelt. */
  var catGrid = $("#catGrid"), stripWrap = $("#stripWrap"), catList = $("#catList"), pieces = [], pw = [];
  var stripNow = $("#stripNow"), stripBar = $("#stripBar"), stripPrev = $("#stripPrev"), stripNext = $("#stripNext");
  var bigNum = $("#bigNum"), amb = $$("#ambient i"), ambOn = 0, center = -1, stTick = false;
  if (catGrid) {
    catGrid.innerHTML = WORKS.map(function (w, i) {
      return '<figure class="piece" data-idx="' + i + '" style="--r:' + (w.w / w.h).toFixed(4) + ";--ar:" + w.w + "/" + w.h + '"><div class="piece-in">' +
        '<span class="glow" aria-hidden="true" style="background-image:url(&quot;' + glowSrc(w.id) + '&quot;)"></span>' +
        '<button class="frame" type="button" style="--ar:' + w.w + "/" + w.h + ";--avg:" + w.avg + '" aria-label="Nº ' + pad(i + 1) + ", " + esc(w.title) + ' groß ansehen">' +
          '<img src="' + src(w.id) + '" alt="' + esc(w.title) + ", " + esc(SITE.artist || "") + '" width="' + w.w + '" height="' + w.h + '" loading="lazy" decoding="async" draggable="false"><span class="shade"></span></button>' +
      "</div></figure>";
    }).join("");
    pieces = $$(".piece", catGrid);
    pieces.forEach(function (p) { p._sh = $(".shade", p); p._near = false; });
    // Hintergrund-Animation nur laufen lassen, solange die Reihe zu sehen ist
    var stage = $(".strip-stage");
    if (stage) new IntersectionObserver(function (en) { stage.classList.toggle("live", en[0].isIntersecting); }).observe(stage);

    // Einflug: die Bilder im Blickfeld steigen nacheinander auf
    var dio = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      dio.disconnect();
      var n = 0;
      pieces.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.right > 0 && r.left < window.innerWidth) p.style.setProperty("--dl", (0.1 + n++ * 0.11) + "s"); });
      catGrid.classList.add("dealt");
      setTimeout(function () { catGrid.classList.add("settled"); }, 2600);
    }, { threshold: 0.2 });
    dio.observe(catGrid);

    // Mit der Maus ziehen (Touch und Trackpad scrollen von selbst)
    var drag = null, dragged = false;
    catGrid.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, sl: catGrid.scrollLeft, moved: false, t: e.timeStamp, v: 0, lx: e.clientX };
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; catGrid.classList.add("dragging"); }
      if (drag.moved) {
        catGrid.scrollLeft = drag.sl - dx;
        var dt = Math.max(1, e.timeStamp - drag.t); drag.v = (e.clientX - drag.lx) / dt; drag.t = e.timeStamp; drag.lx = e.clientX;
      }
    });
    window.addEventListener("pointerup", function () {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved) return;
      dragged = true; setTimeout(function () { dragged = false; }, 0);
      // Schwung mitnehmen und auf dem nächsten Bild landen
      var target = catGrid.scrollLeft - d.v * 280 + catGrid.clientWidth / 2;
      catGrid.classList.remove("dragging");
      centerOn(nearest(target));
    });
    catGrid.addEventListener("click", function (e) {
      if (dragged) { e.preventDefault(); return; }
      var pc = e.target.closest(".piece"); if (!pc) return;
      var i = +pc.dataset.idx;
      // Bild am Rand: erst in die Mitte holen, das mittlere öffnet sich
      if (i !== center && !reduced) centerOn(i); else open(i, $(".frame", pc));
    });
    // Glanz und leichte Neigung am mittleren Bild
    if (finePointer && !reduced) {
      catGrid.addEventListener("pointermove", function (e) {
        if (drag) return;
        var pc = e.target.closest(".piece.is-center"); if (!pc) return;
        var r = $(".frame", pc).getBoundingClientRect(), gx = (e.clientX - r.left) / r.width, gy = (e.clientY - r.top) / r.height;
        pc.style.setProperty("--gx", (gx * 100).toFixed(1) + "%"); pc.style.setProperty("--gy", (gy * 100).toFixed(1) + "%");
        pc.style.setProperty("--tiltY", ((gx - 0.5) * 9).toFixed(2) + "deg"); pc.style.setProperty("--tiltX", ((0.5 - gy) * 7).toFixed(2) + "deg");
      });
      catGrid.addEventListener("pointerout", function (e) {
        var pc = e.target.closest(".piece"); if (!pc || pc.contains(e.relatedTarget)) return;
        pc.style.setProperty("--tiltX", "0deg"); pc.style.setProperty("--tiltY", "0deg");
      });
    }
    if (stripPrev) stripPrev.addEventListener("click", function () { centerOn(center - 1); });
    if (stripNext) stripNext.addEventListener("click", function () { centerOn(center + 1); });
    catGrid.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); centerOn(center + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); centerOn(center - 1); }
    });
    catGrid.addEventListener("scroll", function () { if (!stTick) { stTick = true; requestAnimationFrame(renderStrip); } }, { passive: true });
  }
  function nearest(x) {
    var best = 0, bd = 1e9;
    for (var i = 0; i < pw.length; i++) { var d = Math.abs(pw[i][0] + pw[i][1] / 2 - x); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function centerOn(i, instant) {
    if (!pw.length) return;
    i = clamp(i, 0, pw.length - 1);
    catGrid.scrollTo({ left: pw[i][0] + pw[i][1] / 2 - catGrid.clientWidth / 2, behavior: instant || reduced ? "auto" : "smooth" });
  }
  function layoutStrip() {
    if (!catGrid || stripWrap.hidden || !pieces.length) return;
    var vw = catGrid.clientWidth;
    // so viel Rand, dass auch das erste und das letzte Bild in die Mitte rücken können
    catGrid.style.paddingLeft = Math.max(0, vw / 2 - pieces[0].offsetWidth / 2) + "px";
    catGrid.style.paddingRight = Math.max(0, vw / 2 - pieces[pieces.length - 1].offsetWidth / 2) + "px";
    pw = pieces.map(function (p) { return [p.offsetLeft, p.offsetWidth]; });
    pieces.forEach(function (p) { p._a = -1; });
  }
  function renderStrip() {
    stTick = false;
    if (!catGrid || stripWrap.hidden || !pw.length) return;
    var vw = catGrid.clientWidth, sl = catGrid.scrollLeft, mid = sl + vw / 2, half = Math.max(320, vw / 2);
    var small = window.innerWidth < 640;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i], d = (pw[i][0] + pw[i][1] / 2 - mid) / half, a = Math.min(Math.abs(d), 1.7), s = d < 0 ? -1 : 1;
      if (reduced) continue;
      if (a >= 1.7 && p._a >= 1.7) continue;
      p._a = a;
      var ry = -s * Math.min(a, 1.25) * (small ? 30 : 36);
      var tz = -Math.pow(a, 1.25) * (small ? 170 : 300);
      var tx = -s * Math.pow(a, 1.5) * vw * (small ? 0.06 : 0.035);
      p.style.transform = "perspective(" + (small ? 900 : 1400) + "px) translate3d(" + tx.toFixed(1) + "px,0," + tz.toFixed(1) + "px) rotateY(" + ry.toFixed(2) + "deg)";
      p.style.zIndex = 100 - Math.round(a * 20);
      // Deckkraft direkt setzen (keine CSS-Variablen): der Browser muss dann nichts neu berechnen
      var near = a < 1.5;
      if (near !== p._near) { p._near = near; p.classList.toggle("near", near); }
      p._sh.style.opacity = Math.min(0.66, a * 0.5).toFixed(3);
    }
    var max = catGrid.scrollWidth - vw;
    stripBar.style.setProperty("--p", max > 0 ? (sl / max).toFixed(4) : "1");
    setCenter(nearest(mid));
  }
  function setCenter(i) {
    if (i === center) return;
    var dir = i > center ? 1 : -1, first = center < 0;
    if (center >= 0 && pieces[center]) pieces[center].classList.remove("is-center");
    center = i; pieces[i].classList.add("is-center");
    stripNow.textContent = pad(i + 1) + " / " + pad(pieces.length);
    stripPrev.disabled = i <= 0; stripNext.disabled = i >= pieces.length - 1;
    // große Nummer rollt mit
    if (bigNum) {
      bigNum.classList.remove("roll-l", "roll-r"); void bigNum.offsetWidth;
      bigNum.textContent = pad(i + 1);
      if (!first && !reduced) bigNum.classList.add(dir > 0 ? "roll-r" : "roll-l");
    }
    // Farbschein des mittleren Bildes
    if (amb.length === 2 && !reduced) {
      var next = amb[1 - ambOn];
      next.style.backgroundImage = 'url("' + ambSrc(WORKS[i].id) + '")';
      next.classList.add("on"); amb[ambOn].classList.remove("on"); ambOn = 1 - ambOn;
    }
  }
  // nach der Detailansicht dort stehen, wo man zuletzt war
  function showInStrip(i) {
    if (!catGrid || stripWrap.hidden || !pieces[i]) return;
    centerOn(i, true);
  }
  if (catList) {
    catList.innerHTML = WORKS.map(function (w, i) {
      return '<li><button class="row" type="button" data-idx="' + i + '" style="--c:' + (w.palette ? w.palette[0] : w.avg) + '">' +
        '<img class="thumb" src="' + src(w.id) + '" alt="" loading="lazy" decoding="async">' +
        '<span class="num">' + pad(i + 1) + '</span><span class="t' + (untitled(w) ? " untitled" : "") + '">' + esc(w.title) + "</span>" +
        '<span class="tech">' + esc(w.technique || "–") + '</span><span class="size">' + esc(w.size || "–") + "</span>" +
        '<span class="price">' + esc(priceText(w)) + '</span><span class="go" aria-hidden="true">→</span></button></li>';
    }).join("");
    catList.addEventListener("click", function (e) { var r = e.target.closest(".row"); if (r) open(+r.dataset.idx, r); });
    // Vorschau neben dem Mauszeiger
    var peek = $("#peek"), peekImg = peek && $("img", peek), px = 0, py = 0, tx = 0, ty = 0, peekOn = false, peekRun = false;
    if (finePointer && peek) {
      catList.addEventListener("pointermove", function (e) {
        var r = e.target.closest(".row");
        tx = e.clientX + 28; ty = e.clientY - 150;
        if (!r) { hidePeek(); return; }
        var w = WORKS[+r.dataset.idx], s = src(w.id);
        if (peekImg.getAttribute("src") !== s) peekImg.src = s;
        if (!peekOn) { peekOn = true; px = tx; py = ty; peek.classList.add("on"); }
        if (!peekRun) { peekRun = true; requestAnimationFrame(movePeek); }
      });
      catList.addEventListener("pointerleave", hidePeek);
    }
    function hidePeek() { peekOn = false; if (peek) peek.classList.remove("on"); }
    function movePeek() {
      px += (tx - px) * 0.18; py += (ty - py) * 0.18;
      var maxX = window.innerWidth - 250;
      peek.style.setProperty("--x", Math.min(px, maxX).toFixed(1) + "px");
      peek.style.setProperty("--y", clamp(py, 70, window.innerHeight - 340).toFixed(1) + "px");
      if (peekOn || Math.abs(tx - px) > 0.5) requestAnimationFrame(movePeek); else peekRun = false;
    }
  }
  $$(".view-switch button").forEach(function (b) {
    b.addEventListener("click", function () {
      var list = b.dataset.view === "list";
      $$(".view-switch button").forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      stripWrap.hidden = list; catList.hidden = !list;
      measure();
    });
  });

  /* ---------- 03 Aus der Nähe ---------- */
  var cuDetailOp = "", cuDetail = $("#closeArt .cu-detail"), close = $("#naehe"), closeArt = $("#closeArt"), cuZoom = $("#cuZoom"), closeText = close && $(".closeup-text", close);
  var closeTop = 0, closeLen = 1, closeLoaded = false, zoomLast = "", closeZ = 3;
  var focus = ((closeArt && closeArt.dataset.focus) || "50 50").split(/\s+/).map(function (v) { return clamp(parseFloat(v) / 100, 0.05, 0.95); });
  if (closeArt) closeArt.style.setProperty("--fo", (focus[0] * 100) + "% " + (focus[1] * 100) + "%");
  // so weit zoomen, dass das Bild am Ende den ganzen Schirm füllt
  function layoutClose() {
    if (!closeArt) return;
    var vw = window.innerWidth, vh = window.innerHeight, w = closeArt.offsetWidth, h = closeArt.offsetHeight;
    if (!w || !h) return;
    var ox = (vw - w) / 2 + focus[0] * w, oy = (vh - h) / 2 + focus[1] * h;
    var cover = Math.max(ox / (focus[0] * w), (vw - ox) / ((1 - focus[0]) * w), oy / (focus[1] * h), (vh - oy) / ((1 - focus[1]) * h));
    closeZ = Math.max((parseFloat(closeArt.dataset.zoom) || 3) + (vw < 640 ? 0.3 : 0), cover * 1.03);
  }
  if (close) {
    var cio = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !closeLoaded) {
        closeLoaded = true;
        var ds = closeArt.dataset;
        $(".cu-full", close).src = ds.img ? file(ds.img) : src(ds.open, true);
        if (ds.detail) $(".cu-detail", close).src = file(ds.detail); else $(".cu-detail", close).hidden = true;
        cio.disconnect();
      }
    }, { rootMargin: "150% 0px" });
    cio.observe(close);
  }
  function renderClose(scrollY) {
    if (!close) return;
    var vh = window.innerHeight;
    if (scrollY < closeTop - vh * 1.2 || scrollY > closeTop + closeLen + vh * 1.2) return;
    var p = clamp((scrollY - closeTop) / closeLen, 0, 1);
    var Z = closeZ;
    var e = smooth(0.1, 0.82, p);
    var z = 1 + (Z - 1) * e;
    closeArt.style.transform = "scale(" + z.toFixed(4) + ")";
    var dOp = smooth(1.45, 2.1, z).toFixed(3);
    if (cuDetail && dOp !== cuDetailOp) { cuDetailOp = dOp; cuDetail.style.opacity = dOp; }
    closeText.style.setProperty("--t1", (1 - smooth(0.04, 0.26, p)).toFixed(3));
    closeText.style.setProperty("--t2", smooth(0.66, 0.8, p).toFixed(3));
    closeText.style.setProperty("--sc", smooth(0.2, 0.45, p).toFixed(3));
    var zt = z.toFixed(1).replace(".", ",") + "×";
    if (zt !== zoomLast) { zoomLast = zt; cuZoom.textContent = zt; }
  }

  /* Maus oder Tastatur? Der Fokusrahmen in der Detailansicht nur bei Tastaturbedienung */
  root.classList.add("pointer-input");
  document.addEventListener("pointerdown", function () { root.classList.add("pointer-input"); }, true);
  document.addEventListener("keydown", function (e) { var k = e.key || ""; if (k === "Tab" || k.indexOf("Arrow") === 0) root.classList.remove("pointer-input"); }, true);

  /* ---------- Navigation hell oder dunkel, je nach Kapitel darunter ---------- */
  var zones = [], nav = $("#nav"), navLight = null;
  function renderNav(scrollY) {
    if (!zones.length) return;
    var under = zones[0].bg, ny = scrollY + 36;
    zones.forEach(function (z) { if (ny >= z.top) under = z.bg; });
    var light = (under === "paper" || under === "pink") && !document.body.classList.contains("menu-open");
    if (light !== navLight) { navLight = light; nav.classList.toggle("light", light); }
  }

  /* ---------- Messen ---------- */
  function absTop(el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; }
  function measure() {
    layoutHalfway();
    layoutWalk();
    layoutClose();
    layoutStrip();
    renderStrip();
    if (walk && !walk.hidden) walkTop = absTop(walk);
    if (close) { closeTop = absTop(close); closeLen = Math.max(1, close.offsetHeight - window.innerHeight); }
    zones = $$("[data-bg]").filter(function (el) { return !el.hidden; }).map(function (el) { return { bg: el.dataset.bg, top: absTop(el) }; });
    if (statement) { stTop = absTop(statement); stBottom = stTop + statement.offsetHeight; wordTops = words.map(absTop); wordOn = words.map(function (w) { return w.classList.contains("on"); }); }
    onScroll();
  }

  /* ---------- Navigation ---------- */
  var lastY = window.scrollY, menuBtn = $(".nav-menu"), menu = $("#menu");
  function setMenu(openIt) {
    menuBtn.setAttribute("aria-expanded", openIt ? "true" : "false");
    menuBtn.textContent = openIt ? "Schließen" : "Menü";
    document.body.classList.toggle("menu-open", openIt);
    navLight = null;
    if (openIt) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add("open"); }); nav.classList.remove("hide"); }
    else { menu.classList.remove("open"); setTimeout(function () { if (!menu.classList.contains("open")) menu.hidden = true; }, 700); }
    onScroll();
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
  if (menu) menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  var navLinks = $$(".nav-links a"), chapterBar = $("#chapters");
  // Kapitel antippen: direkt hinspringen (ohne langes Durchscrollen)
  navLinks.forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = $(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: absTop(t), behavior: "instant" });
      if (history.replaceState) history.replaceState(null, "", a.getAttribute("href"));
      nav.classList.remove("hide");
    });
  });
  var sio = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      navLinks.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + en.target.id;
        a.classList.toggle("active", on);
        if (on && chapterBar && chapterBar.scrollWidth > chapterBar.clientWidth + 4) {
          chapterBar.scrollTo({ left: a.offsetLeft - (chapterBar.clientWidth - a.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
        }
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(function (s) { sio.observe(s); });

  /* ---------- Scroll ---------- */
  var ticking = false;
  function onScroll() {
    ticking = false;
    var sy = window.scrollY, vh = window.innerHeight;
    if (nav && !document.body.classList.contains("menu-open")) {
      if (sy > 160 && sy > lastY + 4) nav.classList.add("hide");
      else if (sy < lastY - 4 || sy < 160) nav.classList.remove("hide");
    }
    lastY = sy;
    if (nav) nav.classList.toggle("solid", sy > 40);
    renderNav(sy);
    renderWalk(sy);
    renderClose(sy);
    // Statement: Wörter leuchten nacheinander auf
    if (words.length && !reduced && wordTops.length && stTop - sy < vh && stBottom - sy > -200) {
      var line = sy + vh * (window.innerWidth < 640 ? 0.62 : 0.56);
      for (var i = 0; i < words.length; i++) {
        var on = wordTops[i] < line;
        if (on !== wordOn[i]) { wordOn[i] = on; words[i].classList.toggle("on", on); }
      }
    }
  }
  var stTop = 0, stBottom = 0, wordTops = [], wordOn = [];
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Sanftes Scrollen mit dem Mausrad (nur am Computer) ----------
     Die Schritte des Mausrads werden weich ausgeglichen, dadurch gleiten alle
     Kapitel. Touch, Seitwärts-Wischen, Tastatur und Scrollbalken bleiben beim Browser. */
  if (finePointer && !reduced) (function () {
    var cur = 0, goal = 0, on = false, setY = -1, lastT = 0;
    function maxY() { return document.documentElement.scrollHeight - window.innerHeight; }
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
      if (document.body.classList.contains("lb-open") || document.body.classList.contains("menu-open") || document.body.classList.contains("room-open")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!on) { cur = goal = window.scrollY; }
      goal = clamp(goal + d, 0, maxY());
      if (!on) { on = true; setY = -1; lastT = performance.now(); requestAnimationFrame(step); }
    }, { passive: false });
    function step(now) {
      // hat zwischendurch etwas anderes gescrollt (Taste, Scrollbalken, Link)? Dann loslassen.
      if (setY >= 0 && Math.abs(window.scrollY - setY) > 3) { on = false; return; }
      var dt = Math.min(64, now - lastT); lastT = now;
      cur += (goal - cur) * (1 - Math.pow(1 - 0.12, dt / 16.67));
      if (Math.abs(goal - cur) < 0.5) cur = goal;
      window.scrollTo({ top: cur, behavior: "instant" });
      setY = window.scrollY;
      onScroll();   // im selben Bild nachziehen, nicht erst im nächsten
      if (cur !== goal) requestAnimationFrame(step); else on = false;
    }
  })();
  var rt;
  var lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener("resize", function () {
    var W = window.innerWidth, H = window.innerHeight;
    if (W === lastW && Math.abs(H - lastH) < 160 && matchMedia("(pointer: coarse)").matches) return;
    lastW = W; lastH = H;
    clearTimeout(rt); rt = setTimeout(measure, 120);
  });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  /* ---------- Detailansicht ---------- */
  var lb = $("#lightbox"), lbImg = $("#lbImg"), lbWrap = $("#lbWrap");
  var cur = -1, lastTrigger = null, closeTimer = null, keepY = 0, resetZoom = function () {};

  function fill(i) {
    var w = WORKS[i]; cur = i;
    $("#lbNum").textContent = "Nº " + pad(i + 1) + " / " + pad(WORKS.length);
    var t = $("#lbTitle"); t.textContent = w.title; t.classList.toggle("untitled", untitled(w));
    var rows = [["Technik", w.technique], ["Maße", w.size], ["Jahr", w.year]].filter(function (r) { return r[1]; });
    var dl = $("#lbDetails");
    dl.innerHTML = rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("");
    dl.hidden = !rows.length;
    var ex = $("#lbEx");
    if (w.exhibition) { ex.innerHTML = "Ausgestellt: <i>" + esc(w.exhibition.split(",")[0]) + "</i>" + esc(w.exhibition.slice(w.exhibition.indexOf(","))); ex.hidden = false; }
    else ex.hidden = true;
    $("#lbColors").innerHTML = (w.palette || []).map(function (c) { return '<span style="--c:' + c + '"></span>'; }).join("");
    var price = $("#lbPrice"), st = w.status || "";
    var sub = st === "reserviert" ? "Reserviert" : (st !== "verkauft" && w.exhibition && !w.buyLink ? "Verfügbarkeit auf Anfrage" : "");
    price.innerHTML = esc(priceText(w)) + (sub ? "<small>" + sub + "</small>" : "");
    var buy = $("#lbBuy"), note = $("#lbNote"), subject = "Anfrage: Nº " + pad(i + 1) + " – " + w.title;
    buy.removeAttribute("target"); buy.removeAttribute("rel");
    if (!st && w.buyLink) {
      buy.innerHTML = "Kaufen <span aria-hidden=\"true\">→</span>"; buy.href = w.buyLink; buy.target = "_blank"; buy.rel = "noopener";
      note.textContent = "Sichere Zahlung über Stripe. Die Versandkosten sehen Sie vor dem Bezahlen.";
    } else {
      buy.innerHTML = (st === "verkauft" ? "Ähnliches Werk anfragen" : "Werk anfragen") + " <span aria-hidden=\"true\">→</span>";
      buy.href = mailto(subject);
      note.textContent = st === "verkauft" ? "" : "Sie schreiben direkt an Piotr Trochowski und bekommen alle Details zu diesem Bild.";
    }
    resetZoom();
    lbImg.alt = w.title + ", " + (SITE.artist || "");
    lbImg.width = w.w; lbImg.height = w.h;
    lbImg.src = src(w.id);
    var big = new Image(); big.decoding = "async";
    big.onload = function () { if (cur === i) lbImg.src = big.src; };
    big.src = src(w.id, true);
    [i + 1, i - 1].forEach(function (j) { (new Image()).src = src(WORKS[(j + WORKS.length) % WORKS.length].id); });
    if (history.replaceState) history.replaceState(null, "", "#werk-" + pad(i + 1));
  }
  function open(i, trigger) {
    if (!WORKS[i]) return;
    clearTimeout(closeTimer);
    lastTrigger = trigger || document.activeElement;
    if (lb.hidden) keepY = window.scrollY;
    fill(i);
    lb.hidden = false;
    document.body.classList.add("lb-open");
    requestAnimationFrame(function () { requestAnimationFrame(function () { lb.classList.add("open"); }); });
    window.dispatchEvent(new CustomEvent("tro:lightbox", { detail: { open: true } }));
    setTimeout(function () { $(".lb-close", lb).focus({ preventScroll: true }); }, 60);

  }
  function shut() {
    if (lb.hidden) return;
    lb.classList.remove("open");
    document.body.classList.remove("lb-open");
    closeTimer = setTimeout(function () { lb.hidden = true; }, 500);
    window.dispatchEvent(new CustomEvent("tro:lightbox", { detail: { open: false } }));
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    showInStrip(cur);
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus({ preventScroll: true });
    // Manche Handys (iPhone) springen nach dem Schließen nach oben: zurück an dieselbe Stelle
    var back = function () { if (Math.abs(window.scrollY - keepY) > 2) window.scrollTo({ top: keepY, behavior: "instant" }); };
    back(); requestAnimationFrame(back); setTimeout(back, 120);
  }
  function step(d) { fill((cur + d + WORKS.length) % WORKS.length); }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-open]");
    if (b) { var i = idxOf(b.dataset.open); if (i >= 0) open(i, b); }
  });
  if (lb) {
    lb.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) shut(); });
    $("#lbPrev").addEventListener("click", function () { step(-1); });
    $("#lbNext").addEventListener("click", function () { step(1); });
    $("#lbShare").addEventListener("click", function () {
      var url = location.href.split("#")[0] + "#werk-" + pad(cur + 1), w = WORKS[cur];
      if (navigator.share && !finePointer) { navigator.share({ title: w.title + " – " + (SITE.artist || ""), url: url }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(url).then(function () { toast("Link kopiert"); }, function () { toast(url); }); }
      else toast(url);
    });
    /* Zoom in der Detailansicht */
    var Z = { s: 1, x: 0, y: 0 }, pts = {}, nPts = 0, pinch = null, pan = null, moved = false, downT = 0, zHint = $("#lbZoomHint");
    function applyZ(anim) {
      lbImg.style.transition = anim ? "" : "none";
      lbImg.style.transform = Z.s > 1 ? "translate3d(" + Z.x.toFixed(1) + "px," + Z.y.toFixed(1) + "px,0) scale(" + Z.s.toFixed(3) + ")" : "";
      lbWrap.classList.toggle("zoom", Z.s > 1);
      if (zHint) zHint.textContent = Z.s > 1 ? "Zum Verkleinern tippen" : (finePointer ? "Zum Vergrößern klicken oder Mausrad" : "Zum Vergrößern tippen oder mit zwei Fingern");
    }
    function clampZ() {
      var mx = lbWrap.clientWidth * (Z.s - 1) / 2, my = lbWrap.clientHeight * (Z.s - 1) / 2;
      Z.x = clamp(Z.x, -mx, mx); Z.y = clamp(Z.y, -my, my);
    }
    function zoomAt(ns, cx, cy) {
      var r = lbWrap.getBoundingClientRect(), px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
      ns = clamp(ns, 1, 5);
      Z.x = px - (px - Z.x) * ns / Z.s; Z.y = py - (py - Z.y) * ns / Z.s; Z.s = ns;
      if (Z.s < 1.02) { Z.s = 1; Z.x = 0; Z.y = 0; }
      clampZ();
    }
    resetZoom = function () { Z = { s: 1, x: 0, y: 0 }; pts = {}; nPts = 0; pinch = pan = null; applyZ(false); };
    function two() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    lbWrap.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      try { lbWrap.setPointerCapture(e.pointerId); } catch (err) {}
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; nPts = Object.keys(pts).length;
      if (nPts === 2) {
        var p = two();
        pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, s: Z.s, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, x: Z.x, y: Z.y };
        moved = true;
      } else if (nPts === 1) {
        pan = { x: e.clientX, y: e.clientY, zx: Z.x, zy: Z.y }; moved = false; downT = Date.now();
      }
    });
    lbWrap.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (nPts >= 2 && pinch) {
        var p = two(), d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        Z.s = pinch.s; Z.x = pinch.x + (mx - pinch.mx); Z.y = pinch.y + (my - pinch.my);
        zoomAt(pinch.s * d / pinch.d, mx, my);
        applyZ(false);
      } else if (pan) {
        var dx = e.clientX - pan.x, dy = e.clientY - pan.y;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
        if (Z.s > 1) { Z.x = pan.zx + dx; Z.y = pan.zy + dy; clampZ(); applyZ(false); }
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      var start = pan;
      delete pts[e.pointerId]; nPts = Object.keys(pts).length;
      if (nPts < 2) pinch = null;
      if (nPts === 1) { var k = Object.keys(pts)[0]; pan = { x: pts[k].x, y: pts[k].y, zx: Z.x, zy: Z.y }; return; }
      pan = null;
      if (e.type === "pointercancel") return;
      if (!moved && start && Date.now() - downT < 500) {
        // Tippen: rein oder raus
        if (Z.s > 1) { Z = { s: 1, x: 0, y: 0 }; } else { zoomAt(2.5, e.clientX, e.clientY); }
        applyZ(true);
      } else if (start && Z.s === 1) {
        // Wischen ohne Zoom: nächstes oder vorheriges Bild
        var dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
      }
    }
    lbWrap.addEventListener("pointerup", up);
    lbWrap.addEventListener("pointercancel", up);
    lbWrap.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoomAt(Z.s * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0022)), e.clientX, e.clientY);
      applyZ(false);
    }, { passive: false });
    // iPhone: das Zoomen der ganzen Seite in der Detailansicht verhindern, das Bild zoomt selbst
    ["gesturestart", "gesturechange"].forEach(function (t) { lb.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    applyZ(false);
    var sx = 0, sy0 = 0, media = $("#lbMedia");
    media.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, { passive: true });
    media.addEventListener("touchend", function (e) {
      if (e.target.closest && e.target.closest("#lbWrap")) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (document.body.classList.contains("room-open")) return;
      if (lb.hidden) { if (e.key === "Escape" && menu && !menu.hidden) setMenu(false); return; }
      if (e.key === "Escape") shut();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Tab") {
        var f = $$("button, a[href]", lb).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2200);
  }
  function fromHash() {
    var m = /^#werk-(\d+)$/.exec(location.hash);
    if (m) { var i = parseInt(m[1], 10) - 1; if (WORKS[i]) open(i); }
  }
  // geteilter Link, während die Seite schon offen ist
  window.addEventListener("hashchange", function () { if (lb && lb.hidden) fromHash(); });

  /* ---------- An Ihrer Wand ----------
     Raumansicht als Aufriss: das Bild hängt in Originalgröße über einem 200 cm breiten Sofa,
     daneben steht eine Figur von 1,75 m als Maßstab.
     Auf iPhone und iPad baut die Seite zusätzlich ein AR-Modell (USDZ) in echter Größe;
     AR Quick Look hängt es dann an die echte Wand. */
  var room = $("#room"), roomScene = $("#roomScene"), roomArt = $("#roomArt"), roomImg = $("#roomImg");
  var ri = -1, roomWall = "kalk", roomBack = null;
  var WALLS = { kalk: ["#e9e4dc", 0, "Kalkweiß"], stein: ["#bfbab2", 0, "Steingrau"], salbei: ["#a4ac99", 0, "Salbei"], nacht: ["#2c3441", 1, "Nachtblau"], kohle: ["#252428", 1, "Anthrazit"] };
  var canAR = (function () { try { return document.createElement("a").relList.supports("ar"); } catch (e) { return false; } })();
  var arLink = null, arURL = null, arFor = -1, arJob = 0;

  // Maße in cm (Breite, Höhe). Ohne Angabe: lange Seite 70 cm geschätzt.
  function dims(w) {
    var d = cm(w.size);
    if (d) {
      if ((d[0] > d[1]) !== (w.w > w.h) && d[0] !== d[1]) d = [d[1], d[0]];   // Angabe als Höhe × Breite
      return { w: d[0], h: d[1], est: false };
    }
    var k = 70 / Math.max(w.w, w.h);
    return { w: Math.round(w.w * k), h: Math.round(w.h * k), est: true };
  }
  function cmText(n, est) { return (est ? "ca. " : "") + String(n).replace(".", ",") + " cm"; }

  function layoutRoom() {
    if (!room || room.hidden || ri < 0) return;
    var W = roomScene.clientWidth, H = roomScene.clientHeight, small = W < 700;
    var d = dims(WORKS[ri]);
    // Bildmitte auf Augenhöhe (155 cm), bei hohen Bildern mindestens 20 cm über der Sofalehne
    var center = Math.max(155, 100 + d.h / 2);
    var top = center + d.h / 2;
    var floorY = H * (small ? 0.71 : 0.8);
    var pcm = floorY / Math.max(small ? 205 : 215, top + (small ? 62 : 46));
    pcm = Math.min(pcm, W * (small ? 0.8 : 0.58) / d.w);
    var fig = W >= 1000;                                     // Figur links vom Sofa, wenn Platz ist
    if (fig) pcm = Math.min(pcm, (W / 2 - 14) / 180);
    else pcm = Math.min(pcm, W * (small ? 0.9 : 0.84) / 200);   // Sofa passt ganz ins Bild
    var s = roomScene.style;
    s.setProperty("--pcm", pcm.toFixed(4) + "px");
    s.setProperty("--floor", floorY.toFixed(1) + "px");
    s.setProperty("--aw", (d.w * pcm).toFixed(1) + "px");
    s.setProperty("--ah", (d.h * pcm).toFixed(1) + "px");
    s.setProperty("--at", (floorY - top * pcm).toFixed(1) + "px");
    s.setProperty("--ly", (floorY - (center + d.h * 0.18) * pcm).toFixed(1) + "px");
    $("#roomFig").classList.toggle("gone", !fig);
    $("#roomCapFig").classList.toggle("gone", !fig);
    $("#roomCapSofa").classList.toggle("plain", 200 * pcm > W - 36);   // Sofa angeschnitten: nur Text
  }
  function setWall(k) {
    roomWall = WALLS[k] ? k : "kalk";
    room.style.setProperty("--wall-c", WALLS[roomWall][0]);
    room.classList.toggle("dark", WALLS[roomWall][1] === 1);
    $("#roomWallName").textContent = WALLS[roomWall][2];
    $$(".room-walls button", room).forEach(function (b) { b.setAttribute("aria-checked", b.dataset.wall === roomWall ? "true" : "false"); });
  }
  function fillRoom(i) {
    ri = (i + WORKS.length) % WORKS.length;
    var w = WORKS[ri], d = dims(w);
    $("#roomCount").textContent = pad(ri + 1) + " / " + pad(WORKS.length);
    var t = $("#roomTitle"); t.textContent = w.title; t.classList.toggle("untitled", untitled(w));
    $("#roomSize").textContent = d.est ? "Maße folgen, hier geschätzt: ca. " + d.w + " × " + d.h + " cm"
      : [w.size, w.technique, w.status !== "verkauft" && typeof w.price === "number" ? euro.format(w.price) : ""].filter(Boolean).join(" · ");
    $("#roomDimW").innerHTML = "<b>" + cmText(d.w, d.est) + "</b>";
    $("#roomDimH").innerHTML = "<b>" + cmText(d.h, d.est) + "</b>";
    roomImg.alt = w.title + ", " + (SITE.artist || "") + ", an einer Wand über einem Sofa";
    roomImg.src = src(w.id);
    var big = new Image(); big.decoding = "async";
    big.onload = function () { if (ri === WORKS.indexOf(w)) roomImg.src = big.src; };
    big.src = src(w.id, true);
    layoutRoom();
    // neu aufhängen: Bild schwingt kurz aus, danach erscheinen die Maßlinien
    room.classList.remove("hang", "measured"); void roomArt.offsetWidth;
    room.classList.add("hang");
    setTimeout(function () { room.classList.add("measured"); }, 30);
    prepareAR();
  }
  function openRoom(i) {
    if (!room || !WORKS[i]) return;
    roomBack = document.activeElement;
    room.hidden = false;
    document.body.classList.add("room-open");
    setWall(roomWall);
    fillRoom(i);
    requestAnimationFrame(function () { requestAnimationFrame(function () { room.classList.add("open"); }); });
    setTimeout(function () { $(".room-close", room).focus({ preventScroll: true }); }, 60);
  }
  function shutRoom() {
    if (!room || room.hidden) return;
    room.classList.remove("open");
    document.body.classList.remove("room-open");
    setTimeout(function () { if (!room.classList.contains("open")) { room.hidden = true; room.classList.remove("hang", "measured"); } }, 500);
    if (ri !== cur && WORKS[ri]) fill(ri);     // Detailansicht zeigt das zuletzt angesehene Werk
    if (roomBack && roomBack.focus) roomBack.focus({ preventScroll: true });
  }

  // ---- AR auf iPhone und iPad ----
  function loadScript(u) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function makeUSDZ(w) {
    var libs = Promise.resolve()
      .then(function () { if (!window.THREE) return loadScript("assets/vendor/three.min.js"); })
      .then(function () { if (!window.USDZExporter) return loadScript("assets/vendor/usdz.min.js"); });
    var img = new Image();
    var pic = new Promise(function (res, rej) { img.onload = res; img.onerror = rej; img.src = src(w.id, true); });
    return Promise.all([libs, pic]).then(function () {
      var T = window.THREE, d = dims(w), W = d.w / 100, H = d.h / 100, D = 0.028;   // Meter, Keilrahmen 2,8 cm
      var tex = new T.Texture(img);
      tex.colorSpace = T.SRGBColorSpace; tex.userData.mimeType = "image/jpeg"; tex.needsUpdate = true;
      // AR Quick Look legt bei Wand-Verankerung die Grundfläche des Modells (XZ) an die Wand:
      // +Y zeigt aus der Wand heraus, -Z an der Wand nach oben. Das Bild wird deshalb liegend gebaut,
      // Rückseite bei y = 0, Motiv nach +Y, Oberkante nach -Z.
      var g = new T.Group();
      var body = new T.Mesh(new T.BoxGeometry(W, D, H).translate(0, D / 2, 0), new T.MeshStandardMaterial({ color: new T.Color(w.avg || "#8a8580"), roughness: 0.95, metalness: 0 }));
      var face = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2).translate(0, D + 0.0008, 0), new T.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 }));
      g.add(body); g.add(face);
      g.updateMatrixWorld(true);
      return new window.USDZExporter().parseAsync(g, {
        ar: { anchoring: { type: "plane" }, planeAnchoring: { alignment: "vertical" } },
        quickLookCompatible: true, maxTextureSize: 2048
      });
    }).then(function (buf) { return new Blob([buf], { type: "model/vnd.usdz+zip" }); });
  }
  function prepareAR() {
    var btn = $("#roomAR"), txt = $("#roomARText"), note = $("#roomNote");
    if (!canAR) {
      btn.hidden = true;
      note.textContent = "Auf iPhone und iPad hängen Sie das Bild hier per AR auch an Ihre echte Wand.";
      return;
    }
    btn.hidden = false;
    note.textContent = dims(WORKS[ri]).est ? "Größe geschätzt, bis die Maße feststehen. Kamera langsam über eine freie, helle Wand bewegen." : "In Originalgröße. Kamera auf eine freie, helle Wand richten und langsam hin und her bewegen.";
    if (arFor === ri && arURL) { btn.disabled = false; txt.textContent = "An Ihrer echten Wand (AR)"; return; }
    btn.disabled = true; txt.textContent = "AR wird vorbereitet …";
    var job = ++arJob, i = ri;
    makeUSDZ(WORKS[i]).then(function (blob) {
      if (job !== arJob) return;
      if (arURL) URL.revokeObjectURL(arURL);
      arURL = URL.createObjectURL(blob); arFor = i;
      btn.disabled = false; txt.textContent = "An Ihrer echten Wand (AR)";
    }).catch(function () {
      if (job !== arJob) return;
      btn.hidden = true; note.textContent = "AR ist auf diesem Gerät gerade nicht verfügbar.";
    });
  }
  function launchAR() {
    if (!arURL || arFor !== ri) return;
    var w = WORKS[ri];
    if (!arLink) {
      // AR Quick Look erkennt nur Links mit rel="ar", die ein Bild enthalten
      arLink = document.createElement("a");
      arLink.setAttribute("rel", "ar");
      arLink.setAttribute("download", "werk.usdz");
      arLink.style.display = "none";
      arLink.appendChild(document.createElement("img"));
      document.body.appendChild(arLink);
      // Knopf im AR-Banner: Anfrage schreiben
      arLink.addEventListener("message", function (e) {
        if (e.data === "_apple_ar_quicklook_button_tapped" && WORKS[arFor]) location.href = mailto("Anfrage: Nº " + pad(arFor + 1) + " – " + WORKS[arFor].title);
      });
    }
    var q = ["allowsContentScaling=0", "callToAction=" + encodeURIComponent("Werk anfragen"),
      "checkoutTitle=" + encodeURIComponent(w.title), "checkoutSubtitle=" + encodeURIComponent([SITE.artist, w.size].filter(Boolean).join(", "))];
    if (typeof w.price === "number" && w.status !== "verkauft") q.push("price=" + encodeURIComponent(euro.format(w.price)));
    arLink.setAttribute("href", arURL + "#" + q.join("&"));
    arLink.click();
  }

  if (room) {
    var lbRoom = $("#lbRoom");
    if (lbRoom) {
      $("#lbRoomSub").textContent = canAR ? "In Originalgröße, auch per AR an Ihrer Wand" : "In Originalgröße im Raum";
      lbRoom.addEventListener("click", function () { openRoom(cur); });
    }
    room.addEventListener("click", function (e) {
      if (e.target.closest("[data-room-close]")) shutRoom();
      var sw = e.target.closest("[data-wall]"); if (sw) setWall(sw.dataset.wall);
    });
    $("#roomPrev").addEventListener("click", function () { fillRoom(ri - 1); });
    $("#roomNext").addEventListener("click", function () { fillRoom(ri + 1); });
    $("#roomAR").addEventListener("click", launchAR);
    var rsx = 0, rsy = 0;
    roomScene.addEventListener("touchstart", function (e) { rsx = e.touches[0].clientX; rsy = e.touches[0].clientY; }, { passive: true });
    roomScene.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - rsx, dy = e.changedTouches[0].clientY - rsy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) fillRoom(ri + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (room.hidden) return;
      if (e.key === "Escape") shutRoom();
      else if (e.key === "ArrowRight") fillRoom(ri + 1);
      else if (e.key === "ArrowLeft") fillRoom(ri - 1);
      else if (e.key === "Tab") {
        var f = $$("button, a[href]", room).filter(function (x) { return x.offsetParent !== null && !x.disabled; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener("resize", function () { if (!room.hidden) layoutRoom(); });
  }

  /* ---------- Intro ---------- */
  var started = Date.now(), done = false;
  function finish() {
    if (done) return; done = true;
    var wait = Math.max(0, (reduced ? 300 : Math.max(1750, (window.__loaderPaint || 0) + 120)) - (Date.now() - started));
    setTimeout(function () {
      root.classList.add("loaded");
      window.dispatchEvent(new Event("tro:loaded"));
      measure();
      fromHash();
    }, wait);
  }
  window.addEventListener("tro:stage-ready", finish);
  if (root.classList.contains("no-webgl")) window.addEventListener("load", finish);
  setTimeout(finish, 3800);

  measure();
  window.TRO = { open: open, close: shut, room: function (i) { openRoom(i === undefined ? cur : i); }, works: WORKS };
})();
