/* Werke benennen: ein Werk pro Bildschirm, Titel eintippen, weiterwischen.
   Alles wird automatisch im Browser gespeichert (localStorage) und kann
   am Ende als Text geteilt, kopiert oder als Datei gespeichert werden. */
(function () {
  "use strict";
  var WORKS = window.WORKS || [];
  var KEY = "trochowski-titel-v1";
  var IMG = "assets/img/works/";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };

  /* ---------- Daten ---------- */
  function fromWork(w) {
    var m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(w.size || "");
    return {
      title: w.title && w.title !== "Ohne Titel" ? w.title : "",
      year: w.year || "",
      w: m ? m[1] : "", h: m ? m[2] : "",
      technique: w.technique || "",
      price: w.price != null ? String(w.price) : "",
      note: ""
    };
  }
  var data = {};
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
  WORKS.forEach(function (w) {
    var d = fromWork(w), s = saved[w.id];
    if (s) Object.keys(d).forEach(function (k) { if (typeof s[k] === "string") d[k] = s[k]; });
    data[w.id] = d;
  });

  // Werke ohne Titel zuerst, die schon benannten am Ende (zum Prüfen)
  var order = WORKS.filter(function (w) { return !fromWork(w).title; })
    .concat(WORKS.filter(function (w) { return fromWork(w).title; }));
  var firstNamed = WORKS.filter(function (w) { return !fromWork(w).title; }).length;

  // Speichern; kurz "Gespeichert" oben anzeigen, dann wieder den Zähler
  var doneEl = $("#tDone"), savedT, flashing = false;
  function persist() {
    var ok = true;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { ok = false; }
    flashing = true;
    doneEl.textContent = ok ? "Gespeichert ✓" : "Nicht gespeichert";
    doneEl.classList.add("saved");
    clearTimeout(savedT);
    savedT = setTimeout(function () { flashing = false; doneEl.classList.remove("saved"); updateDone(); }, 1100);
    updateDone();
  }

  function sizeText(d) { return d.w && d.h ? d.w + " × " + d.h + " cm" : ""; }
  function priceText(d) {
    if (!d.price) return "";
    var n = Number(String(d.price).replace(/\./g, "").replace(",", "."));
    return isFinite(n) && n > 0 ? n.toLocaleString("de-DE") + " €" : d.price;
  }
  function infoLine(d) {
    return [d.year, sizeText(d), d.technique, priceText(d)].filter(Boolean).join(" · ");
  }
  function named() { return WORKS.filter(function (w) { return data[w.id].title.trim(); }).length; }

  /* ---------- Folien bauen ---------- */
  var deck = $("#tDeck");
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  order.forEach(function (w, i) {
    var d = data[w.id], nr = WORKS.indexOf(w) + 1;
    var sec = document.createElement("section");
    sec.className = "t-slide";
    sec.dataset.id = w.id;
    sec.setAttribute("aria-roledescription", "Folie");
    sec.setAttribute("aria-label", "Werk " + pad(nr));
    var tag = "Werk " + pad(nr) + (i >= firstNamed ? " · bitte prüfen" : d.title ? " · benannt" : " · noch ohne Titel");
    sec.innerHTML =
      '<figure class="t-fig">' +
        '<button type="button" aria-label="Bild groß ansehen"><img alt="" width="' + w.w + '" height="' + w.h + '" decoding="async" data-src="' + IMG + w.id + '-m.webp"></button>' +
      "</figure>" +
      '<div class="t-form">' +
        '<span class="t-tag' + (d.title ? " ok" : "") + '">' + esc(tag) + "</span>" +
        '<label class="t-lab" for="t-' + w.id + '">Titel</label>' +
        '<input class="t-title" id="t-' + w.id + '" data-k="title" type="text" enterkeyhint="next" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Titel eingeben" value="' + esc(d.title) + '">' +
        '<details class="t-more">' +
          '<summary>Mehr Angaben <em>' + esc(infoLine(d) || "optional") + "</em></summary>" +
          '<div class="t-grid">' +
            '<div><label class="t-lab" for="y-' + w.id + '">Jahr</label><input class="t-in" id="y-' + w.id + '" data-k="year" inputmode="numeric" placeholder="2025" value="' + esc(d.year) + '"></div>' +
            '<div><label class="t-lab" for="p-' + w.id + '">Preis in €</label><input class="t-in" id="p-' + w.id + '" data-k="price" inputmode="decimal" placeholder="z. B. 4800" value="' + esc(d.price) + '"></div>' +
            '<div class="wide"><span class="t-lab">Maße in cm (Breite × Höhe)</span><div class="t-size">' +
              '<input class="t-in" data-k="w" inputmode="decimal" aria-label="Breite in cm" placeholder="Breite" value="' + esc(d.w) + '"><span>×</span>' +
              '<input class="t-in" data-k="h" inputmode="decimal" aria-label="Höhe in cm" placeholder="Höhe" value="' + esc(d.h) + '"></div></div>' +
            '<div class="wide"><label class="t-lab" for="m-' + w.id + '">Technik</label><input class="t-in" id="m-' + w.id + '" data-k="technique" list="tTech" placeholder="z. B. Acryl auf Leinwand" value="' + esc(d.technique) + '"></div>' +
            '<div class="wide"><label class="t-lab" for="n-' + w.id + '">Notiz</label><input class="t-in" id="n-' + w.id + '" data-k="note" placeholder="z. B. verkauft, Serie, Geschichte zum Bild" value="' + esc(d.note) + '"></div>' +
          "</div>" +
        "</details>" +
        (i === 0 ? '<p class="t-hint">Titel eintippen, dann wischen oder Enter drücken. Alles wird automatisch gespeichert.</p>' : "") +
      "</div>";
    deck.appendChild(sec);

    sec.addEventListener("input", function (e) {
      var k = e.target.dataset.k;
      if (!k) return;
      d[k] = e.target.value;
      if (k === "title") {
        var tg = sec.querySelector(".t-tag"), has = !!d.title.trim();
        tg.classList.toggle("ok", has);
        tg.textContent = "Werk " + pad(nr) + (has ? " · benannt" : i < firstNamed ? " · noch ohne Titel" : " · bitte prüfen");
      }
      else sec.querySelector(".t-more summary em").textContent = infoLine(d) || "optional";
      persist();
    });
    sec.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); go(cur + 1, true); }
    });
    sec.querySelector(".t-fig button").addEventListener("click", function () { openZoom(w); });
  });

  // Letzte Folie: Übersicht und Weitergeben
  var sum = document.createElement("section");
  sum.className = "t-slide t-sum";
  sum.setAttribute("aria-label", "Übersicht");
  sum.innerHTML =
    '<div class="t-sum-in">' +
      "<h1>Fertig? <em>Übersicht</em></h1>" +
      '<p class="lead">Hier sehen Sie alle Werke mit ihren Titeln. Tippen Sie auf ein Werk, um es zu ändern. Wenn alles passt, schicken Sie die Liste weiter.</p>' +
      '<div class="t-actions">' +
        '<button type="button" class="t-btn main" id="tShare">Liste teilen</button>' +
        '<button type="button" class="t-btn" id="tCopy">Text kopieren</button>' +
        '<button type="button" class="t-btn" id="tFile">Als Datei speichern</button>' +
      "</div>" +
      '<p class="t-msg" id="tMsg" aria-live="polite"></p>' +
      '<ol class="t-list" id="tList"></ol>' +
      '<button type="button" class="t-reset" id="tReset">Alle Eingaben löschen</button>' +
    "</div>";
  deck.appendChild(sum);

  function renderList() {
    $("#tList").innerHTML = WORKS.map(function (w, i) {
      var d = data[w.id], t = d.title.trim(), info = infoLine(d);
      return '<li><button type="button" data-id="' + w.id + '"><span class="n">' + pad(i + 1) + '</span>' +
        '<img src="' + IMG + w.id + '-m.webp" alt="" loading="lazy">' +
        "<span>" + (t ? "<b>" + esc(t) + "</b>" : '<b class="no">noch ohne Titel</b>') +
        (info || d.note ? "<small>" + esc([info, d.note].filter(Boolean).join(" · ")) + "</small>" : "") + "</span></button></li>";
    }).join("");
  }
  $("#tList").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-id]");
    if (!b) return;
    var i = order.findIndex(function (w) { return w.id === b.dataset.id; });
    go(i, true);
  });

  /* ---------- Text zum Weitergeben ---------- */
  function exportText() {
    var lines = ["Werke von Piotr Trochowski: Titel und Angaben", named() + " von " + WORKS.length + " Werken benannt", ""];
    WORKS.forEach(function (w, i) {
      var d = data[w.id];
      var parts = [w.id + " (Werk " + pad(i + 1) + ")", d.title.trim() || "(noch ohne Titel)"];
      var info = infoLine(d);
      if (info) parts.push(info);
      if (d.note.trim()) parts.push("Notiz: " + d.note.trim());
      lines.push(parts.join(" | "));
    });
    return lines.join("\n");
  }
  var msg = $("#tMsg"), msgT;
  function say(t) { msg.textContent = t; clearTimeout(msgT); msgT = setTimeout(function () { msg.textContent = ""; }, 5000); }

  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return fallbackCopy(t); });
    }
    return Promise.resolve(fallbackCopy(t));
  }
  function fallbackCopy(t) {
    var ta = document.createElement("textarea");
    ta.className = "t-copy"; ta.value = t; ta.setAttribute("readonly", "");
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  $("#tCopy").addEventListener("click", function () {
    copyText(exportText()).then(function (ok) {
      say(ok ? "Kopiert. Jetzt in WhatsApp oder eine Mail einfügen." : "Kopieren ging nicht. Bitte „Als Datei speichern“ nehmen.");
    });
  });
  $("#tShare").addEventListener("click", function () {
    var t = exportText();
    if (navigator.share) {
      navigator.share({ title: "Werke von Piotr Trochowski", text: t }).catch(function (e) {
        if (e && e.name !== "AbortError") copyText(t).then(function (ok) { say(ok ? "Teilen ging nicht, der Text ist jetzt kopiert." : "Teilen ging nicht."); });
      });
    } else {
      copyText(t).then(function (ok) { say(ok ? "Teilen gibt es hier nicht. Der Text ist jetzt kopiert." : "Bitte „Als Datei speichern“ nehmen."); });
    }
  });
  $("#tFile").addEventListener("click", function () {
    var blob = new Blob([exportText() + "\n"], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "trochowski-titel.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    say("Datei „trochowski-titel.txt“ gespeichert.");
  });
  $("#tReset").addEventListener("click", function () {
    if (!confirm("Wirklich alle Eingaben auf diesem Gerät löschen?")) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.reload();
  });

  /* ---------- Blättern ---------- */
  var slides = Array.prototype.slice.call(deck.children);
  var total = slides.length;           // Werke + Übersicht
  var cur = 0;
  var prevB = $("#tPrev"), nextB = $("#tNext");

  function loadNear(i) {
    for (var j = i - 1; j <= i + 2; j++) {
      var img = slides[j] && slides[j].querySelector("img[data-src]");
      if (img) {
        img.onload = function () { this.classList.add("in"); };
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
        if (img.complete) img.classList.add("in");
      }
    }
  }
  function updateDone() {
    var n = named();
    if (!flashing) doneEl.innerHTML = "<b>" + n + "</b> von " + WORKS.length + " benannt";
    $("#tProgress").style.width = (n / WORKS.length * 100) + "%";
  }
  function setCur(i) {
    if (i === cur && slides[i].dataset.seen) return;
    cur = i;
    slides[i].dataset.seen = "1";
    $("#tCount").textContent = i < order.length ? pad(i + 1) + " / " + pad(order.length) : "Ende";
    prevB.disabled = i === 0;
    nextB.disabled = i === total - 1;
    if (i === total - 1) renderList();
    loadNear(i);
  }
  function go(i, focusTitle) {
    i = Math.max(0, Math.min(total - 1, i));
    var active = document.activeElement;
    var keepKeyboard = focusTitle && active && active.tagName === "INPUT" && i < order.length;
    deck.scrollTo({ left: i * deck.clientWidth, behavior: Math.abs(i - cur) > 1 || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setCur(i);
    if (keepKeyboard) {
      // Tastatur offen lassen: gleich ins nächste Titelfeld springen
      slides[i].querySelector(".t-title").focus({ preventScroll: true });
    } else if (active && active.blur && i >= order.length) {
      active.blur();
    }
  }
  var raf = 0;
  deck.addEventListener("scroll", function () {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var i = Math.round(deck.scrollLeft / deck.clientWidth);
      if (i !== cur) setCur(Math.max(0, Math.min(total - 1, i)));
    });
  }, { passive: true });
  prevB.addEventListener("click", function () { go(cur - 1); });
  nextB.addEventListener("click", function () { go(cur + 1); });
  $("#tToSummary").addEventListener("click", function () { go(total - 1); });
  document.addEventListener("keydown", function (e) {
    if (!$("#tZoom").hidden) { if (e.key === "Escape") closeZoom(); return; }
    var t = e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA") return;
    if (e.key === "ArrowRight") go(cur + 1);
    if (e.key === "ArrowLeft") go(cur - 1);
  });
  // Nach Drehen des Geräts auf der aktuellen Folie bleiben
  var rT;
  addEventListener("resize", function () {
    clearTimeout(rT);
    rT = setTimeout(function () { deck.scrollTo({ left: cur * deck.clientWidth, behavior: "auto" }); }, 120);
  });

  /* ---------- Großansicht ---------- */
  var zoom = $("#tZoom"), zImg = $("#tZoomImg"), lastFocus;
  function openZoom(w) {
    lastFocus = document.activeElement;
    zImg.src = IMG + w.id + ".webp";
    zImg.alt = data[w.id].title || "Werk";
    zoom.hidden = false;
    $("#tZoomX").focus();
  }
  function closeZoom() {
    zoom.hidden = true;
    zImg.removeAttribute("src");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  zoom.addEventListener("click", closeZoom);

  updateDone();
  setCur(0);
})();
