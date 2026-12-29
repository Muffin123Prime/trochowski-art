/* Startbühne: Leinwände im dunklen Raum, dazwischen der Name (Three.js).
   Beim Scrollen fliegt die Kamera durch die Bilder hindurch. */
(function () {
  "use strict";
  var root = document.documentElement;
  function ready() { window.dispatchEvent(new Event("tro:stage-ready")); }
  if (root.classList.contains("no-webgl") || !window.THREE) { ready(); return; }

  var T = window.THREE;
  var WORKS = window.WORKS || [];
  var canvas = document.getElementById("stage");
  var tag = document.getElementById("hoverTag");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { root.classList.add("no-webgl"); ready(); return; }
  T.ColorManagement.enabled = false;
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  root.classList.add("has-stage");

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(38, 1, 0.1, 80);
  var CAMZ = 7;
  camera.position.set(0, 0, CAMZ);
  var world = new T.Group();
  scene.add(world);
  var TAN = Math.tan(T.MathUtils.degToRad(camera.fov / 2));

  /* Anordnung: [Werk, x, y (Bildschirm -1..1), Abstand, Höhe als Anteil der Bildhöhe, Drehung]
     Der Name steht in Tiefe NAME_D; was näher ist, liegt davor. */
  var NAME_D = 9.2;
  var LAYOUT_WIDE = [
    ["w01", 0.68, 0.12, 7.0, 0.50, -0.28],
    ["w09", 0.97, -0.52, 9.8, 0.40, -0.36],
    ["w08", 0.02, 0.50, 8.3, 0.22, 0.20],
    ["w07", 0.36, 0.84, 12.5, 0.28, 0.08],
    ["w14", -0.42, 0.86, 14.5, 0.28, 0.18],
    ["w11", 0.40, -0.84, 12.5, 0.26, 0.12],
    ["w03", 0.88, 0.80, 14.0, 0.30, -0.22],
    ["w05", -1.04, 0.56, 16.0, 0.28, 0.30],
    ["w22", 1.16, 0.10, 18.0, 0.30, -0.40],
    ["w04", -0.30, -0.96, 19.0, 0.24, 0.18],
    ["w12", 0.70, -1.02, 22.0, 0.24, -0.10]
  ];
  var LAYOUT_TALL = [
    ["w01", 0.36, 0.42, 7.0, 0.29, -0.26],
    ["w09", -0.56, 0.66, 9.6, 0.25, 0.26],
    ["w08", 0.86, -0.04, 8.4, 0.13, -0.30],
    ["w07", 0.98, 0.96, 12.5, 0.19, -0.22],
    ["w14", -0.16, 0.12, 13.5, 0.17, 0.10],
    ["w02", -1.02, 0.12, 12.5, 0.19, 0.30],
    ["w11", 0.10, 1.04, 17.0, 0.19, 0.0],
    ["w22", 0.62, -0.88, 19.0, 0.16, -0.20]
  ];

  var byId = {};
  WORKS.forEach(function (w, i) { byId[w.id] = { w: w, i: i }; });

  /* ---------- Shader ---------- */
  var artVS = [
    "varying vec2 vUv; varying float vDepth; varying vec3 vN;",
    "void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z;",
    "  vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }"
  ].join("\n");
  // Leinwand: leichtes Streiflicht; mit der Tiefe verlieren die Bilder Kontrast und Farbe
  var artFS = [
    "uniform sampler2D map; uniform float uOpacity; uniform float uTime; uniform float uHover; uniform float uPhase;",
    "varying vec2 vUv; varying float vDepth; varying vec3 vN;",
    "void main(){",
    "  vec3 c = texture2D(map, vUv).rgb;",
    "  float d = vUv.x * 0.6 + vUv.y;",
    "  float band = fract(uTime * 0.035 + uPhase) * 3.4 - 1.0;",
    "  float sheen = smoothstep(0.45, 0.0, abs(d - band)) * 0.035;",
    "  float edge = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x) * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);",
    "  c *= 0.9 + 0.1 * edge;",
    "  c += sheen + uHover * 0.04;",
    "  float fog = smoothstep(10.0, 27.0, vDepth);",
    "  float g = dot(c, vec3(0.299, 0.587, 0.114));",
    "  c = mix(c, vec3(g), fog * 0.25) * (1.0 - fog * 0.2);",
    "  gl_FragColor = vec4(c, uOpacity * (1.0 - fog * 0.78));",
    "}"
  ].join("\n");
  var edgeFS = [
    "uniform float uOpacity; uniform vec3 uColor;",
    "varying vec2 vUv; varying float vDepth; varying vec3 vN;",
    "void main(){ vec3 c = uColor * (0.5 + 0.5 * abs(vN.x)); float fog = smoothstep(10.0, 27.0, vDepth);",
    "  gl_FragColor = vec4(c, uOpacity * (1.0 - fog * 0.78)); }"
  ].join("\n");
  var glowFS = [
    "uniform float uOpacity; uniform vec3 uA; uniform vec3 uB;",
    "varying vec2 vUv; varying float vDepth;",
    "void main(){ vec2 p = vUv - 0.5; float r = length(p * vec2(1.0, 1.1));",
    "  float a = smoothstep(0.5, 0.0, r); a *= a * a;",
    "  vec3 c = mix(uA, uB, vUv.x);",
    "  float fog = 1.0 - smoothstep(8.0, 26.0, vDepth) * 0.7;",
    "  gl_FragColor = vec4(c * a * uOpacity * fog, 0.0); }"
  ].join("\n");

  /* ---------- Leinwände ---------- */
  var items = [], fronts = [];
  var loader = new T.TextureLoader();
  var maxAniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  var isTall = false, layout;
  var loadedCount = 0, total = 0, readyFired = false;

  function build() {
    isTall = window.innerWidth / window.innerHeight < 0.9;
    layout = isTall ? LAYOUT_TALL : LAYOUT_WIDE;
    total = layout.length + 1; // + Name
    layout.forEach(function (L, k) {
      var ref = byId[L[0]]; if (!ref) { total--; return; }
      var w = ref.w, aspect = w.w / w.h;
      var g = new T.Group();
      var phase = k * 0.613;
      var frontMat = new T.ShaderMaterial({
        uniforms: { map: { value: null }, uOpacity: { value: 0 }, uTime: { value: 0 }, uHover: { value: 0 }, uPhase: { value: phase } },
        vertexShader: artVS, fragmentShader: artFS, transparent: true
      });
      var front = new T.Mesh(new T.PlaneGeometry(aspect, 1), frontMat);
      front.position.z = 0.036;
      front.userData.item = items.length;
      var edgeMat = new T.ShaderMaterial({
        uniforms: { uOpacity: { value: 0 }, uColor: { value: new T.Color(w.avg).multiplyScalar(0.55) } },
        vertexShader: artVS, fragmentShader: edgeFS, transparent: true
      });
      var edge = new T.Mesh(new T.BoxGeometry(aspect, 1, 0.06), edgeMat);
      var glowMat = new T.ShaderMaterial({
        uniforms: { uOpacity: { value: 0 }, uA: { value: new T.Color(w.glow[0]) }, uB: { value: new T.Color(w.glow[1]) } },
        vertexShader: artVS, fragmentShader: glowFS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true
      });
      var glow = new T.Mesh(new T.PlaneGeometry(aspect * 2.2, 1.9), glowMat);
      glow.position.z = -0.3;
      g.add(glow); g.add(edge); g.add(front);
      world.add(g);
      var it = { g: g, front: front, edge: edge, glow: glow, idx: ref.i, work: w, L: L, phase: phase, base: new T.Vector3(), size: 1, hover: 0, introDelay: 0.15 + k * 0.07, loaded: false };
      items.push(it); fronts.push(front);
      loader.load((window.__IMG && window.__IMG[w.id]) || "assets/img/works/" + w.id + "-m.webp", function (tex) {
        tex.anisotropy = maxAniso;
        tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;
        frontMat.uniforms.map.value = tex; it.loaded = true; progress();
      }, undefined, function () { progress(); });
    });
    buildName();
    place();
  }

  /* ---------- Der Name als Fläche im Raum ---------- */
  var name = null, nameToken = 0;
  function buildName() {
    var token = ++nameToken;
    var go = function () {
      if (token !== nameToken) return;
      var lines = ["PIOTR", "TROCHOWSKI"];
      var c = document.createElement("canvas"), ctx = c.getContext("2d");
      var fs = 300, lh = 0.8;
      var font = "640 " + fs + 'px "Sofia Cond", "Arial Narrow", sans-serif';
      ctx.font = font;
      var wMax = 0;
      lines.forEach(function (l) { wMax = Math.max(wMax, ctx.measureText(l).width); });
      var padX = fs * 0.06, padY = fs * 0.14;
      c.width = Math.ceil(wMax + padX * 2);
      c.height = Math.ceil(fs * lh * lines.length + padY * 2);
      ctx.font = font; ctx.fillStyle = "#ece7df"; ctx.textBaseline = "alphabetic";
      lines.forEach(function (l, n) { ctx.fillText(l, padX, padY + fs * lh * (n + 1) - fs * 0.06); });
      var tex = new T.CanvasTexture(c);
      tex.anisotropy = maxAniso; tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter;
      var mat = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
      var mesh = new T.Mesh(new T.PlaneGeometry(1, c.height / c.width), mat);
      world.add(mesh);
      name = { mesh: mesh, aspect: c.width / c.height, padX: padX / c.width, base: new T.Vector3(), size: 1 };
      place();
      progress();
    };
    if (document.fonts && document.fonts.load) {
      var done = false, once = function () { if (!done) { done = true; go(); } };
      document.fonts.load('640 100px "Sofia Cond"').then(once, once);
      setTimeout(once, 1500);
    } else go();
  }

  function progress() {
    loadedCount++;
    if (loadedCount >= total && !readyFired) { readyFired = true; ready(); }
  }
  setTimeout(function () { if (!readyFired) { readyFired = true; ready(); } }, 3000);

  function place() {
    var aspect = window.innerWidth / window.innerHeight;
    items.forEach(function (it) {
      var L = it.L, D = L[3];
      var halfH = D * TAN, halfW = halfH * aspect;
      it.base.set(L[1] * halfW, L[2] * halfH, CAMZ - D);
      it.size = L[4] * halfH * 2;
      it.g.scale.setScalar(it.size);
    });
    if (name) {
      var halfH = NAME_D * TAN, halfW = halfH * aspect;
      var vw = window.innerWidth;
      var m = Math.min(Math.max(20, vw * 0.04), 64) / vw * 2;   // Seitenrand wie im Layout
      var width = isTall ? 2 * halfW * (1 - m) / (1 - 2 * name.padX) : Math.min(0.6, 1.0 / aspect + 0.04) * 2 * halfW;
      var height = width / name.aspect;
      var left = -halfW + m * halfW - name.padX * width;
      var bottom = (isTall ? -0.5 : -0.64) * halfH;
      name.size = width;
      name.base.set(left + width / 2, bottom + height / 2, CAMZ - NAME_D);
      name.mesh.scale.setScalar(width);
    }
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    // auf Touch-Geräten etwas weniger Pixel: spart Akku und hält die Bewegung flüssig
    var dpr = Math.min(window.devicePixelRatio || 1, !finePointer ? 1.25 : w < 700 ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    var nowTall = w / h < 0.9;
    if (items.length && nowTall !== isTall) rebuild(); else place();
  }
  function rebuild() {
    items.forEach(function (it) {
      world.remove(it.g);
      [it.front, it.edge, it.glow].forEach(function (m) { m.geometry.dispose(); if (m.material.uniforms.map && m.material.uniforms.map.value) m.material.uniforms.map.value.dispose(); m.material.dispose(); });
    });
    if (name) { world.remove(name.mesh); name.mesh.geometry.dispose(); name.mesh.material.map.dispose(); name.mesh.material.dispose(); name = null; }
    items = []; fronts = []; loadedCount = 0;
    build();
  }

  /* ---------- Maus & Klick ---------- */
  var mouse = new T.Vector2(0, 0), target = new T.Vector2(0, 0), ndc = new T.Vector2(-9, -9);
  var ray = new T.Raycaster(), hovered = -1, lastPX = 0, lastPY = 0;
  window.addEventListener("pointermove", function (e) {
    target.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ndc.copy(target); lastPX = e.clientX; lastPY = e.clientY;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { ndc.set(-9, -9); });
  window.addEventListener("click", function (e) {
    if (scrollP > 0.8 || paused || !e.target.closest || !e.target.closest(".hero") || e.target.closest("a, button")) return;
    ndc.set(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    var hit = pick();
    if (hit >= 0 && window.TRO) window.TRO.open(items[hit].idx);
  });
  function pick() {
    if (scrollP > 0.8) return -1;
    ray.setFromCamera(ndc, camera);
    var hits = ray.intersectObjects(fronts, false);
    for (var h = 0; h < hits.length; h++) {
      var it = items[hits[h].object.userData.item];
      if (it && it.front.material.uniforms.uOpacity.value > 0.5) return hits[h].object.userData.item;
    }
    return -1;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }

  /* ---------- Schleife ---------- */
  var scrollP = 0, paused = false, running = true, introStart = -1, clockLast = performance.now(), time = 0;
  window.addEventListener("tro:loaded", function () { introStart = time; });
  window.addEventListener("tro:lightbox", function (e) { paused = e.detail.open; if (!paused) kick(); });
  window.addEventListener("scroll", function () { if (!running && window.scrollY / window.innerHeight < 1.05) kick(); }, { passive: true });
  window.addEventListener("resize", resize);
  function kick() { if (!running) { running = true; root.classList.remove("stage-off"); clockLast = performance.now(); requestAnimationFrame(frame); } }

  function resetHover() { hovered = -1; root.style.cursor = ""; if (tag) tag.classList.remove("on"); }
  function ease(x) { return 1 - Math.pow(1 - x, 3); }
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function frame(now) {
    if (paused) { running = false; resetHover(); return; }
    var dt = Math.min((now - clockLast) / 1000, 0.05); clockLast = now;
    time += dt;
    scrollP = window.scrollY / window.innerHeight;
    if (scrollP > 1.05) { running = false; root.classList.add("stage-off"); resetHover(); return; }

    mouse.x += (target.x - mouse.x) * 0.05; mouse.y += (target.y - mouse.y) * 0.05;
    var sp = reduced ? 0 : ease(Math.min(scrollP, 1.2) / 1.2);
    var camZ = CAMZ - sp * 10.5;
    camera.position.set(mouse.x * (reduced ? 0 : 0.5), mouse.y * (reduced ? 0 : 0.3), camZ);
    camera.lookAt(camera.position.x * 0.25, camera.position.y * 0.25, camZ - 12);
    canvas.style.opacity = (1 - smooth(0.55, 0.98, scrollP)).toFixed(3);

    var hit = (finePointer && introStart >= 0) ? pick() : -1;
    if (hit !== hovered) {
      hovered = hit;
      root.style.cursor = hit >= 0 ? "pointer" : "";
      if (tag) {
        if (hit >= 0) {
          var w = items[hit].work;
          tag.innerHTML = "Nº " + pad(items[hit].idx + 1) + " &nbsp;" + (/^ohne titel$/i.test(w.title) ? "Ohne Titel" : "<i>" + esc(w.title) + "</i>") + " &nbsp;→";
          tag.classList.add("on");
        } else tag.classList.remove("on");
      }
    }
    if (tag && hovered >= 0) { tag.style.setProperty("--hx", (lastPX + 16) + "px"); tag.style.setProperty("--hy", (lastPY + 18) + "px"); }

    var t = reduced ? 0 : time;
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var intro = introStart < 0 ? 0 : (reduced ? 1 : ease(Math.min(1, Math.max(0, (time - introStart - it.introDelay) / 1.9))));
      it.hover += ((k === hovered ? 1 : 0) - it.hover) * 0.12;
      var spread = 1 + sp * 0.55;
      var x = it.base.x * spread + Math.cos(t * 0.31 + it.phase * 3) * 0.05 * it.size;
      var y = it.base.y * spread + Math.sin(t * 0.43 + it.phase * 2) * 0.06 * it.size;
      var z = it.base.z - (1 - intro) * 8 + it.hover * 0.3;
      it.g.position.set(x, y, z);
      it.g.rotation.y = it.L[5] + Math.sin(t * 0.27 + it.phase) * 0.06 + mouse.x * 0.1 - it.hover * it.L[5] * 0.6;
      it.g.rotation.x = Math.cos(t * 0.21 + it.phase) * 0.04 - mouse.y * 0.05;
      it.g.rotation.z = Math.sin(t * 0.17 + it.phase * 1.7) * 0.01;
      it.g.scale.setScalar(it.size * (1 + it.hover * 0.04));
      var op = (it.loaded ? 1 : 0) * intro * smooth(0.6, 2.4, camZ - z);
      var fu = it.front.material.uniforms;
      fu.uOpacity.value = op; fu.uTime.value = t; fu.uHover.value = it.hover;
      it.edge.material.uniforms.uOpacity.value = op;
      it.glow.material.uniforms.uOpacity.value = op * (0.3 + it.hover * 0.35);
      it.g.visible = op > 0.002;
    }
    if (name) {
      var ni = introStart < 0 ? 0 : (reduced ? 1 : ease(Math.min(1, Math.max(0, (time - introStart - 0.05) / 1.6))));
      name.mesh.position.set(name.base.x, name.base.y - (1 - ni) * name.size * 0.04, name.base.z);
      name.mesh.material.opacity = ni * smooth(0.4, 2.2, camZ - name.base.z);
      name.mesh.visible = name.mesh.material.opacity > 0.002;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  resize();
  build();
  requestAnimationFrame(frame);
})();
