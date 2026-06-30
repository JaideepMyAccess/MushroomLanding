/* =========================================================
   Misty Mushroom — scroll-scrubbed hero + interactions
   ========================================================= */
(function () {
  'use strict';

  /* ---------- config ---------- */
  var FRAME_COUNT = 79;                  // frames in assets/frames
  var FRAME_PATH  = function (i) {
    return 'assets/frames/frame_' + String(i).padStart(3, '0') + '.jpg';
  };

  // The most important growth happens in frames 35–60 — give that band far more
  // scroll distance (slow scrub) so it reads as the hero of the story.
  var KEY_START = 35, KEY_END = 60;                       // 1-based frame numbers
  var A = (KEY_START - 1) / (FRAME_COUNT - 1);            // key band start (frame fraction)
  var B = (KEY_END   - 1) / (FRAME_COUNT - 1);            // key band end   (frame fraction)
  var S1 = 0.22, S2 = 0.80;                               // scroll splits feeding the key band

  // Map linear scroll progress -> frame fraction, dwelling on the key band.
  function frameFraction(p) {
    if (p < S1)  return A * (p / S1);
    if (p < S2)  return A + (B - A) * ((p - S1) / (S2 - S1));
    return B + (1 - B) * ((p - S2) / (1 - S2));
  }
  // 0 outside the key band, rising to 1 in its middle — drives the zoom/brighten highlight.
  function keyEmphasis(f) {
    if (f <= A || f >= B) return 0;
    return Math.sin(((f - A) / (B - A)) * Math.PI);
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- canvas frame scrubber ---------- */
  var canvas = document.getElementById('growthCanvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var heroSpacer = document.getElementById('heroSpacer');
  var heroSection = document.getElementById('top');
  var nav = document.getElementById('nav');

  /* ---------- scroll-spy: keep the URL #hash in sync with the section in view ---------- */
  var spySections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
  var lastHash = '';
  function updateHash() {
    var line = window.innerHeight * 0.35;            // a section is "current" once its top passes here
    var current = spySections[0];
    for (var i = 0; i < spySections.length; i++) {
      if (spySections[i].getBoundingClientRect().top <= line) current = spySections[i];
    }
    var id = '#' + current.id;
    if (id !== lastHash) {
      lastHash = id;
      // replaceState => updates the address bar without a history entry or a scroll jump
      if (history.replaceState) history.replaceState(null, '', id);
      else location.hash = id;
    }
  }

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

  // each caption is centred at an even point of the scroll; it crossfades and
  // glides as you scroll through it, so the text animates *with* the scroll.
  var n = caps.length;
  var HALF = 0.18;        // a caption is only visible within ±HALF of its centre
  var centers = caps.map(function (_, i) { return i / (n - 1); });  // 0, .33, .67, 1

  function updateCaptions(p) {
    var nearest = 0, nearestD = 2;
    caps.forEach(function (c, i) {
      var d = p - centers[i];                       // signed distance from this caption's centre
      var o = clamp(1 - Math.abs(d) / HALF, 0, 1);
      o = o * o * (3 - 2 * o);                       // smoothstep ease
      var ty = -(d / HALF) * 48;                     // slides up as you scroll past
      var sc = 0.95 + 0.05 * o;
      c.style.opacity = o.toFixed(3);
      c.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      var ad = Math.abs(d);
      if (ad < nearestD) { nearestD = ad; nearest = i; }
    });
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i === nearest); });
    if (scrollHint) scrollHint.classList.toggle('is-hidden', p > 0.04);
  }

  /* ---------- main scroll loop (rAF throttled) ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var p = heroProgress();
      var f = frameFraction(p);
      drawFrame(Math.round(f * (FRAME_COUNT - 1)));
      updateCaptions(p);

      // highlight the key growth: gently zoom + brighten the canvas while it plays
      var e = keyEmphasis(f);
      canvas.style.transform = 'scale(' + (1 + 0.07 * e).toFixed(3) + ')';
      canvas.style.filter = 'brightness(' + (1 + 0.10 * e).toFixed(3) +
                            ') saturate(' + (1 + 0.18 * e).toFixed(3) + ')';

      // header only switches once the hero has fully scrolled away
      nav.classList.toggle('is-stuck', p >= 0.999);

      updateHash();                          // keep the URL #hash in sync with scroll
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
