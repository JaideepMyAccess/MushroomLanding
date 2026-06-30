/* =========================================================
   Misty Mushroom — scroll-scrubbed hero + interactions
   ========================================================= */
(function () {
  'use strict';

  /* ---------- config ---------- */
  var FRAME_COUNT = 112;                 // frames in assets/frames
  var FRAME_PATH  = function (i) {
    return 'assets/frames/frame_' + String(i).padStart(3, '0') + '.jpg';
  };

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- canvas frame scrubber ---------- */
  var canvas = document.getElementById('growthCanvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var heroSpacer = document.getElementById('heroSpacer');
  var heroSection = document.getElementById('top');

  var images = [];
  var loaded = 0;
  var currentIndex = -1;
  var ready = false;

  // size the canvas to the device pixels of its box
  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width  = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (ready) drawFrame(currentIndex < 0 ? 0 : currentIndex, true);
  }

  // cover-fit draw of an image onto the canvas
  function drawFrame(index, force) {
    index = Math.max(0, Math.min(FRAME_COUNT - 1, index));
    if (index === currentIndex && !force) return;
    var img = images[index];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    currentIndex = index;

    var cw = canvas.width, ch = canvas.height;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var scale = Math.max(cw / iw, ch / ih);
    var dw = iw * scale, dh = ih * scale;
    var dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // progress 0..1 through the hero scroll region
  function heroProgress() {
    var rect = heroSection.getBoundingClientRect();
    var total = heroSection.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    var p = -rect.top / total;
    return Math.max(0, Math.min(1, p));
  }

  /* ---------- captions + dots driven by progress ---------- */
  var caps = Array.prototype.slice.call(document.querySelectorAll('.cap'));
  var dotsWrap = document.getElementById('heroDots');
  var dots = [];
  caps.forEach(function () {
    var d = document.createElement('span');
    d.className = 'dot';
    dotsWrap.appendChild(d);
    dots.push(d);
  });
  var scrollHint = document.getElementById('scrollHint');

  function updateCaptions(p) {
    // divide the scroll into equal caption bands
    var n = caps.length;
    var active = Math.min(n - 1, Math.floor(p * n));
    // keep last caption from flashing right at the very end edge
    if (p >= 0.999) active = n - 1;
    caps.forEach(function (c, i) { c.classList.toggle('is-active', i === active); });
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i === active); });
    if (scrollHint) scrollHint.classList.toggle('is-hidden', p > 0.04);
  }

  /* ---------- main scroll loop (rAF throttled) ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var p = heroProgress();
      var frame = Math.round(p * (FRAME_COUNT - 1));
      drawFrame(frame);
      updateCaptions(p);
      ticking = false;
    });
  }

  /* ---------- preload frames ---------- */
  function preload() {
    // load the first frame immediately so the hero isn't black
    for (var i = 0; i < FRAME_COUNT; i++) {
      (function (i) {
        var img = new Image();
        img.onload = function () {
          loaded++;
          if (i === 0) { ready = true; sizeCanvas(); drawFrame(0, true); updateCaptions(0); }
          if (loaded === FRAME_COUNT) { onScroll(); }
        };
        img.onerror = function () { loaded++; };
        img.src = FRAME_PATH(i + 1);
        images[i] = img;
      })(i);
    }
  }

  preload();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', sizeCanvas);
  window.addEventListener('orientationchange', sizeCanvas);

  /* =========================================================
     Nav background on scroll
     ========================================================= */
  var nav = document.getElementById('nav');
  window.addEventListener('scroll', function () {
    nav.classList.toggle('is-stuck', window.scrollY > window.innerHeight * 0.6);
  }, { passive: true });

  /* =========================================================
     Reveal-on-scroll for sections
     ========================================================= */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.18 });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 4, 3) * 0.08) + 's';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* =========================================================
     Live-ish monitoring gauges (simulated gentle drift)
     ========================================================= */
  var tempVal = document.getElementById('tempVal');
  var humVal  = document.getElementById('humVal');
  var tempRing = document.getElementById('tempRing');
  var humRing  = document.getElementById('humRing');

  // deterministic gentle oscillation (no Math.random needed for the look)
  var t0 = 0;
  function setGauge(ring, frac) {
    if (ring) ring.style.setProperty('--p', (Math.max(0, Math.min(1, frac)) * 360) + 'deg');
  }
  function tickGauges() {
    t0 += 1;
    var temp = 21.4 + Math.sin(t0 / 9) * 1.6;        // ~19.8–23.0 °C
    var hum  = 87  + Math.cos(t0 / 11) * 3.5;        // ~83.5–90.5 %
    if (tempVal) tempVal.textContent = temp.toFixed(1) + '°';
    if (humVal)  humVal.textContent  = Math.round(hum) + '%';
    setGauge(tempRing, (temp - 10) / 25);            // map onto a friendly arc
    setGauge(humRing, hum / 100);
  }
  tickGauges();
  if (!prefersReduced) setInterval(tickGauges, 2200);

  /* footer year */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
