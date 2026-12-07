/* =========================================================
   Générateur d'affiche « Je serai là » – FSEG
   Tout fonctionne dans le navigateur (aucun envoi de photo).
   ========================================================= */
(function () {
  "use strict";

  var C = window.CONFIG;
  var SIZE = 2000;
  var BOX = C.photoBox;
  var NB = C.nameBox;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("canvas"), ctx = canvas.getContext("2d");
  var wrap = $("canvasWrap");
  var canvas2 = $("canvas2"), ctx2 = canvas2.getContext("2d");
  var modal = $("modal");

  var template = new Image();
  var templateReady = false;
  var fontReady = false;

  var state = {
    img: null,      // photo (canvas ou Image)
    zoom: 1,        // 1 = la photo couvre juste le cadre
    ox: 0, oy: 0,   // décalage en pixels (espace 2000×2000)
    flip: false,
    name: ""
  };

  /* ---------- Chargement modèle + police ---------- */
  template.onload = function () { templateReady = true; schedule(); };
  template.src = window.TEMPLATE_DATA || "assets/template.jpg";

  var fontFace = new FontFace("Anton", "url(assets/Anton-Regular.ttf)");
  fontFace.load().then(function (f) {
    document.fonts.add(f); fontReady = true; schedule();
  }).catch(function () { fontReady = true; schedule(); });

  /* ---------- Rendu ---------- */
  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; draw(false); mirror(); syncSliders(); });
  }

  function mirror() {
    if (modal.hidden) return;
    ctx2.clearRect(0, 0, 800, 800);
    ctx2.imageSmoothingQuality = "high";
    ctx2.drawImage(canvas, 0, 0, 800, 800);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function geometry() {
    var img = state.img;
    if (!img) return null;
    var base = Math.max(BOX.w / img.width, BOX.h / img.height);
    var s = base * state.zoom;
    var w = img.width * s, h = img.height * s;
    var slackX = Math.max(0, (w - BOX.w) / 2);
    var slackY = Math.max(0, (h - BOX.h) / 2);
    state.ox = Math.max(-slackX, Math.min(slackX, state.ox));
    state.oy = Math.max(-slackY, Math.min(slackY, state.oy));
    return { w: w, h: h, slackX: slackX, slackY: slackY };
  }

  function draw(forExport) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (templateReady) ctx.drawImage(template, 0, 0, SIZE, SIZE);
    else { ctx.fillStyle = "#eee"; ctx.fillRect(0, 0, SIZE, SIZE); }

    /* Photo */
    ctx.save();
    roundRect(ctx, BOX.x - 1, BOX.y - 1, BOX.w + 2, BOX.h + 2, BOX.radius);
    ctx.clip();
    var g = geometry();
    if (g) {
      var cx = BOX.x + BOX.w / 2 + state.ox;
      var cy = BOX.y + BOX.h / 2 + state.oy;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(cx, cy);
      if (state.flip) ctx.scale(-1, 1);
      ctx.drawImage(state.img, -g.w / 2, -g.h / 2, g.w, g.h);
    } else {
      var grad = ctx.createLinearGradient(0, BOX.y, 0, BOX.y + BOX.h);
      grad.addColorStop(0, "#2b2f3a"); grad.addColorStop(1, "#14161c");
      ctx.fillStyle = grad;
      ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
      if (!forExport) {
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "72px Anton, Impact, sans-serif";
        ctx.fillText("AJOUTE TA PHOTO", BOX.x + BOX.w / 2, BOX.y + BOX.h / 2);
      }
    }
    ctx.restore();

    /* Nom */
    drawName(state.name.trim() || (forExport ? "" : "NOM ET PRENOMS"), !state.name.trim());
  }

  /* ---------- Nom : taille automatique, retour à la ligne si long ---------- */
  var FONT = function (px) { return px + "px Anton, Impact, 'Arial Narrow', sans-serif"; };
  var LS = 0.045; // espacement des lettres (en em)

  function textWidth(str, px) {
    ctx.font = FONT(px);
    var w = 0;
    for (var i = 0; i < str.length; i++) w += ctx.measureText(str[i]).width;
    return w + LS * px * Math.max(0, str.length - 1);
  }

  function splits(words, n) {
    // toutes les façons de couper les mots en n lignes
    if (n === 1) return [[words.join(" ")]];
    var out = [];
    (function rec(start, left, acc) {
      if (left === 1) { out.push(acc.concat([words.slice(start).join(" ")])); return; }
      for (var i = start + 1; i <= words.length - left + 1; i++)
        rec(i, left - 1, acc.concat([words.slice(start, i).join(" ")]));
    })(0, n, []);
    return out;
  }

  function layoutName(text) {
    var words = text.split(/\s+/).filter(Boolean);
    var MAXPX = 100, MINNICE = 62;
    var best = null;
    for (var n = 1; n <= Math.min(3, words.length); n++) {
      var opts = splits(words, n);
      for (var k = 0; k < opts.length; k++) {
        var lines = opts[k], widest = 0;
        for (var j = 0; j < lines.length; j++) widest = Math.max(widest, textWidth(lines[j], 100));
        var size = Math.min(MAXPX, NB.maxW / widest * 100, NB.maxH / (n * 1.12));
        if (!best || size > best.size + 0.01) best = { lines: lines, size: size };
      }
      if (best && best.size >= MINNICE) break; // assez grand : on garde le moins de lignes
    }
    // un seul mot très long : on réduit simplement
    if (!best) best = { lines: [text], size: Math.min(MAXPX, NB.maxW / textWidth(text, 100) * 100) };
    best.size = Math.max(18, Math.floor(best.size));
    return best;
  }

  function drawName(text, isPlaceholder) {
    if (!text) return;
    var L = layoutName(text.toUpperCase());
    var px = L.size;
    ctx.save();
    ctx.font = FONT(px);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = isPlaceholder ? "rgba(255,255,255,.55)" : "#ffffff";
    var cap = ctx.measureText("H").actualBoundingBoxAscent || px * 0.73;
    var gap = px * 0.22;
    var total = L.lines.length * cap + (L.lines.length - 1) * gap;
    var top = NB.cy - total / 2;
    for (var i = 0; i < L.lines.length; i++) {
      var line = L.lines[i];
      var w = textWidth(line, px);
      var x = NB.cx - w / 2;
      var y = top + cap + i * (cap + gap);
      for (var c = 0; c < line.length; c++) {
        ctx.fillText(line[c], x, y);
        x += ctx.measureText(line[c]).width + LS * px;
      }
    }
    ctx.restore();
  }

  /* ---------- Chargement de la photo ---------- */
  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) { say("Choisis un fichier image (JPG, PNG…).", true); return; }
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var max = 2600, w = im.naturalWidth, h = im.naturalHeight;
      var k = Math.min(1, max / Math.max(w, h));
      var off = document.createElement("canvas");
      off.width = Math.round(w * k); off.height = Math.round(h * k);
      off.getContext("2d").drawImage(im, 0, 0, off.width, off.height);
      URL.revokeObjectURL(url);
      state.img = off; state.zoom = 1; state.ox = 0; state.oy = 0; state.flip = false;
      $("zoom").value = 1;
      $("dropTitle").textContent = "Changer de photo";
      document.body.classList.add("has-photo");
      say("Photo ajoutée. Ajuste-la si besoin.");
      schedule();
    };
    im.onerror = function () { say("Impossible de lire cette image.", true); };
    im.src = url;
  }

  $("file").addEventListener("change", function (e) { loadFile(e.target.files[0]); e.target.value = ""; });

  ["dragover", "dragenter"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); wrap.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); wrap.classList.remove("over"); });
  });
  document.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files.length) loadFile(e.dataTransfer.files[0]);
  });

  /* ---------- Nom ---------- */
  $("name").addEventListener("input", function (e) { state.name = e.target.value; schedule(); });

  /* ---------- Réglages ---------- */
  function setZoom(z) {
    var old = state.zoom;
    state.zoom = Math.max(1, Math.min(4, z));
    var r = state.zoom / old; // garde le point visé au centre
    state.ox *= r; state.oy *= r;
    schedule();
  }
  $("zoom").addEventListener("input", function (e) { setZoom(parseFloat(e.target.value)); });
  $("zoomIn").addEventListener("click", function () { setZoom(state.zoom + 0.15); });
  $("zoomOut").addEventListener("click", function () { setZoom(state.zoom - 0.15); });

  $("posX").addEventListener("input", function (e) {
    var g = geometry(); if (!g) return;
    state.ox = parseFloat(e.target.value) * g.slackX; schedule();
  });
  $("posY").addEventListener("input", function (e) {
    var g = geometry(); if (!g) return;
    state.oy = parseFloat(e.target.value) * g.slackY; schedule();
  });
  $("flip").addEventListener("click", function () { state.flip = !state.flip; schedule(); });
  $("reset").addEventListener("click", function () {
    state.zoom = 1; state.ox = 0; state.oy = 0; state.flip = false; $("zoom").value = 1; schedule();
  });
  $("remove").addEventListener("click", function () {
    state.img = null; state.ox = state.oy = 0; state.zoom = 1; $("zoom").value = 1;
    $("dropTitle").textContent = "Choisir une photo";
    document.body.classList.remove("has-photo");
    schedule();
  });

  function syncSliders() {
    var g = geometry();
    $("zoom").value = state.zoom;
    $("posX").value = g && g.slackX ? state.ox / g.slackX : 0;
    $("posY").value = g && g.slackY ? state.oy / g.slackY : 0;
    $("posX").disabled = !g || !g.slackX;
    $("posY").disabled = !g || !g.slackY;
  }

  /* ---------- Glisser / pincer directement sur la photo ---------- */
  function hideHint() { $("hint").classList.add("gone"); }

  function attachDrag(container, cv) {
    var zone = document.createElement("div");
    zone.className = "dragzone";
    zone.style.left   = (BOX.x / SIZE * 100) + "%";
    zone.style.top    = (BOX.y / SIZE * 100) + "%";
    zone.style.width  = (BOX.w / SIZE * 100) + "%";
    zone.style.height = (BOX.h / SIZE * 100) + "%";
    container.appendChild(zone);

    var pointers = {}, lastDist = 0, moved = false;
    function pt(e) { return { x: e.clientX, y: e.clientY }; }
    function count() { return Object.keys(pointers).length; }
    function dist() {
      var k = Object.keys(pointers), a = pointers[k[0]], b = pointers[k[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    zone.addEventListener("pointerdown", function (e) {
      zone.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = pt(e); moved = false;
      if (count() === 2) lastDist = dist();
    });
    zone.addEventListener("pointermove", function (e) {
      if (!pointers[e.pointerId] || !state.img) return;
      var prev = pointers[e.pointerId], cur = pt(e);
      var k = SIZE / cv.getBoundingClientRect().width;
      if (count() === 1) {
        state.ox += (cur.x - prev.x) * k;
        state.oy += (cur.y - prev.y) * k;
        if (Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y) > 1) moved = true;
        pointers[e.pointerId] = cur; hideHint(); schedule();
      } else if (count() === 2) {
        pointers[e.pointerId] = cur;
        var d = dist();
        if (lastDist) setZoom(state.zoom * d / lastDist);
        lastDist = d; moved = true; hideHint();
      }
    });
    function up(e) {
      var wasOne = count() === 1;
      delete pointers[e.pointerId]; lastDist = 0;
      if (wasOne && !moved && !state.img) {
        if (modal.hidden) openModal(); else $("file").click();
      }
    }
    zone.addEventListener("pointerup", up);
    zone.addEventListener("pointercancel", up);
    zone.addEventListener("wheel", function (e) {
      if (!state.img) return;
      e.preventDefault();
      setZoom(state.zoom * (e.deltaY < 0 ? 1.06 : 0.94)); hideHint();
    }, { passive: false });
  }
  attachDrag(wrap, canvas);
  attachDrag($("miniWrap"), canvas2);

  /* ---------- Fenêtre formulaire ---------- */
  function openModal() {
    modal.hidden = false;
    document.body.classList.add("lock");
    $("mMsg").textContent = "";
    mirror(); schedule();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("lock");
    $("openLabel").textContent = (state.img || state.name.trim()) ? "Modifier mon visuel" : "Créer mon visuel";
  }
  $("openForm").addEventListener("click", openModal);
  $("edit").addEventListener("click", openModal);
  $("done").addEventListener("click", function () {
    if (!state.img) { say("Ajoute d'abord ta photo.", true); return; }
    if (!state.name.trim()) { say("Écris ton nom et prénoms.", true); $("name").focus(); return; }
    closeModal();
    $("msg").textContent = "Ton visuel est prêt. Télécharge-le ou enregistre-le dans ta galerie.";
    $("msg").className = "muted msg ok";
    wrap.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (el) {
    el.addEventListener("click", closeModal);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  /* ---------- Export ---------- */
  function ready() {
    if (!state.img) { say("Ajoute d'abord ta photo.", true); openModal(); return false; }
    if (!state.name.trim()) { say("Écris ton nom et prénoms.", true); openModal(); setTimeout(function () { $("name").focus(); }, 300); return false; }
    return true;
  }
  function fileName() {
    var slug = state.name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    return (C.fileName || "affiche") + (slug ? "-" + slug : "") + ".png";
  }
  function toBlob(cb) {
    draw(true);
    canvas.toBlob(function (b) { draw(false); cb(b); }, "image/png");
  }
  function say(t, err) {
    ["msg", "mMsg"].forEach(function (id) {
      var m = $(id); m.textContent = t; m.className = "muted" + (id === "msg" ? " msg" : " err-line") + (err ? " err" : " ok");
    });
  }

  $("download").addEventListener("click", function () {
    if (!ready()) return;
    toBlob(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      say("Image téléchargée. Retrouve-la dans ta galerie ou tes téléchargements.");
    });
  });

  $("share").addEventListener("click", function () {
    if (!ready()) return;
    toBlob(function (blob) {
      var file = new File([blob], fileName(), { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Je serai là – 19èmes Journées de l'Excellence" })
          .then(function () { say("Affiche prête."); })
          .catch(function () { /* annulé */ });
      } else {
        $("download").click();
      }
    });
  });

  /* ---------- Section développeur ---------- */
  (function () {
    var d = C.dev;
    $("devName").textContent = d.name;
    $("devRole").textContent = d.role;
    $("devBio").textContent = d.bio;
    var av = $("devAvatar");
    if (d.photo) { av.textContent = ""; av.style.backgroundImage = "url(" + d.photo + ")"; av.classList.add("photo"); }
    else av.textContent = d.name.split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
    var ul = $("devLinks");
    (d.links || []).forEach(function (l) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = l.href; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = "<b><i></i><em></em></b><span></span>";
      var b = a.firstChild;
      b.firstChild.className = "bi " + (l.icon || "bi-link-45deg");
      b.lastChild.textContent = l.label; b.lastChild.style.fontStyle = "normal";
      a.lastChild.textContent = l.text;
      li.appendChild(a); ul.appendChild(li);
    });
    $("year").textContent = new Date().getFullYear();
  })();

  schedule();
})();
