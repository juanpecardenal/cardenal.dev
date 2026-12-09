(function () {
  "use strict";
  var html = document.documentElement;
  var LANG_KEY = "cardenal-lang", THEME_KEY = "cardenal-theme";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- Idioma y tema ---------- */
  var langBtn = document.getElementById("lang-toggle");
  var themeBtn = document.getElementById("theme-toggle");
  var menuBtn = document.getElementById("menu-toggle");
  var navLinks = document.getElementById("nav-links");

  var T = {
    es: { light: "Claro", dark: "Oscuro", toLight: "Cambiar a modo claro", toDark: "Cambiar a modo oscuro", menu: "Menú", close: "Cerrar", lang: "Switch to English" },
    en: { light: "Light", dark: "Dark", toLight: "Switch to light mode", toDark: "Switch to dark mode", menu: "Menu", close: "Close", lang: "Cambiar a español" }
  };
  function lang() { return html.lang === "en" ? "en" : "es"; }
  function isLight() { return html.getAttribute("data-theme") === "light"; }

  function labels() {
    var t = T[lang()];
    themeBtn.textContent = isLight() ? t.dark : t.light;
    themeBtn.setAttribute("aria-label", isLight() ? t.toDark : t.toLight);
    menuBtn.textContent = navLinks.classList.contains("is-open") ? t.close : t.menu;
    langBtn.textContent = lang() === "es" ? "EN" : "ES";
    langBtn.setAttribute("aria-label", t.lang);
  }

  function applyLang(next) {
    html.lang = next;
    document.querySelectorAll("[data-es]").forEach(function (el) {
      var v = el.getAttribute("data-" + next);
      if (v) el.textContent = v;
    });
    document.querySelectorAll("[data-alt-es]").forEach(function (img) { img.alt = img.getAttribute("data-alt-" + next); });
    labels();
  }

  function applyTheme(t) {
    if (t === "light") html.setAttribute("data-theme", "light"); else html.removeAttribute("data-theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#EDEDEA" : "#0E0E10");
    labels();
  }

  applyLang(read(LANG_KEY) === "en" ? "en" : "es");
  applyTheme(isLight() ? "light" : "dark");

  langBtn.addEventListener("click", function () { var n = lang() === "es" ? "en" : "es"; applyLang(n); store(LANG_KEY, n); });
  themeBtn.addEventListener("click", function () { var n = isLight() ? "dark" : "light"; applyTheme(n); store(THEME_KEY, n); });

  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    labels();
  }
  menuBtn.addEventListener("click", function () { setMenu(!navLinks.classList.contains("is-open")); });
  navLinks.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Título de portada: línea a línea al cargar ---------- */
  var heroTitle = document.getElementById("hero-title");
  requestAnimationFrame(function () { requestAnimationFrame(function () { heroTitle.classList.add("is-in"); }); });

  /* ---------- Contador animado ---------- */
  function easeOut(t) { return 1 - Math.pow(1 - t, 4); }
  function runCounters(root) {
    root.querySelectorAll(".count").forEach(function (el) {
      var to = parseInt(el.getAttribute("data-to"), 10);
      var from = parseInt(el.getAttribute("data-from") || "0", 10);
      if (reduce) { el.textContent = to; return; }
      var start = null, dur = 1400;
      el.textContent = from;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        el.textContent = Math.round(from + (to - from) * easeOut(p));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- Apariciones al hacer scroll ---------- */
  var watched = document.querySelectorAll(".fade, .reveal-title");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        if (e.target.id === "counters") runCounters(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    watched.forEach(function (el) { io.observe(el); });
  } else {
    watched.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* A partir de aquí: solo con ratón (no táctil) */
  if (!finePointer) return;

  /* ---------- Cursor personalizado ---------- */
  var cursor = document.createElement("div");
  cursor.className = "cursor";
  cursor.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursor);
  html.classList.add("has-cursor");

  var mx = -100, my = -100, cx = -100, cy = -100;
  window.addEventListener("mousemove", function (e) {
    mx = e.clientX; my = e.clientY;
    cursor.classList.add("is-visible");
  }, { passive: true });
  document.addEventListener("mouseleave", function () { cursor.classList.remove("is-visible"); });
  document.addEventListener("mouseover", function (e) {
    cursor.classList.toggle("is-hover", !!e.target.closest("a, button"));
  });

  /* ---------- Preview de proyectos que sigue al cursor ---------- */
  var preview = document.getElementById("preview");
  var shots = preview.querySelectorAll("svg");
  var px = 0, py = 0;
  document.querySelectorAll("[data-preview]").forEach(function (link) {
    link.addEventListener("mouseenter", function () {
      var i = parseInt(link.getAttribute("data-preview"), 10);
      shots.forEach(function (s, n) { s.classList.toggle("is-active", n === i); });
      if (!preview.classList.contains("is-on")) { px = mx; py = my; }
      preview.classList.add("is-on");
    });
    link.addEventListener("mouseleave", function () { preview.classList.remove("is-on"); });
  });

  /* ---------- Botones magnéticos ---------- */
  if (!reduce) {
    document.querySelectorAll(".magnetic").forEach(function (btn) {
      var label = btn.querySelector(".btn-label");
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        btn.style.transform = "translate(" + dx * 0.25 + "px," + dy * 0.35 + "px)";
        if (label) label.style.transform = "translate(" + dx * 0.1 + "px," + dy * 0.12 + "px)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "";
        if (label) label.style.transform = "";
      });
    });
  }

  /* ---------- Bucle de animación (cursor y preview) ---------- */
  var k = reduce ? 1 : 0.2, kp = reduce ? 1 : 0.12;
  (function loop() {
    cx += (mx - cx) * k; cy += (my - cy) * k;
    cursor.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
    px += (mx - px) * kp; py += (my - py) * kp;
    preview.style.left = px + "px";
    preview.style.top = py + "px";
    requestAnimationFrame(loop);
  })();
})();
