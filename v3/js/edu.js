/* Esteem Dental All-on-X: small additions for the guide pages */
(function () {
  'use strict';

  /* print button on the aftercare page */
  [].forEach.call(document.querySelectorAll('[data-print]'), function (b) {
    b.addEventListener('click', function () { window.print(); });
  });

  /* treatment journey: the line fills in as the page passes each stage */
  var tl = document.querySelector('[data-tl]');
  if (tl) {
    var steps = [].slice.call(tl.querySelectorAll('.tl-step'));
    var nodes = steps.map(function (st) { return st.querySelector('.tl-node'); });
    var line = tl.querySelector('.tl-line');
    /* the line runs from the first number to the last, not past them */
    var fit = function () {
      var r = tl.getBoundingClientRect(), a = nodes[0].getBoundingClientRect(), z = nodes[nodes.length - 1].getBoundingClientRect();
      tl.style.setProperty('--t0', (a.top + a.height / 2 - r.top) + 'px');
      tl.style.setProperty('--t1', (r.bottom - z.top - z.height / 2) + 'px');
    };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(tl); else window.addEventListener('resize', fit);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tl.style.setProperty('--p', 1);
      steps.forEach(function (st) { st.classList.add('is-on'); });
    } else {
      var tlTick = false;
      var paintTl = function () {
        var r = line.getBoundingClientRect(), at = window.innerHeight * 0.62;
        tl.style.setProperty('--p', Math.max(0, Math.min(1, (at - r.top) / Math.max(1, r.height))).toFixed(4));
        nodes.forEach(function (n, k) {
          var b = n.getBoundingClientRect();
          steps[k].classList.toggle('is-on', b.top + b.height / 2 < at);
        });
        tlTick = false;
      };
      window.addEventListener('scroll', function () {
        if (!tlTick) { requestAnimationFrame(paintTl); tlTick = true; }
      }, { passive: true });
      window.addEventListener('resize', paintTl, { passive: true });
      paintTl();
    }
  }

  /* aftercare contents: mark the section being read, and keep that chip in
     view in the phone's sideways list */
  var toc = document.querySelector('.po-toc nav');
  if (toc) {
    var links = [].slice.call(toc.querySelectorAll('a'));
    var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var current = -1;
    function mark(i) {
      if (i === current || i < 0) return;
      current = i;
      links.forEach(function (a, k) { a.classList.toggle('is-on', k === i); });
      var a = links[i];
      if (toc.scrollWidth > toc.clientWidth) {
        toc.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
      }
    }
    var ticking = false;
    function check() {
      var line = window.innerHeight * 0.3, best = 0;
      secs.forEach(function (s, k) { if (s && s.getBoundingClientRect().top < line) best = k; });
      mark(best);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(check); ticking = true; }
    }, { passive: true });
    check();

    /* the bar of chips sits under the header on smaller screens, so a jump
       has to clear both; caught here before the page-wide anchor handler */
    toc.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault(); e.stopPropagation();
      var off = window.innerWidth < 1200 ? 150 : 100;
      if (window.__lenis) { window.__lenis.scrollTo(el, { offset: -off, duration: 1.1 }); }
      else { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' }); }
    }, true);
  }
})();

/* ------------------------------------------------------------
   Reviews: two endless rows. Slows to a stop under the pointer,
   can be dragged or swiped, rests while off screen. With reduced
   motion (or no script) each row is a plain sideways scroller.
   ------------------------------------------------------------ */
(function () {
  var rows = [].slice.call(document.querySelectorAll('[data-rev-row]'));
  if (!rows.length || !Element.prototype.animate) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  rows.forEach(function (row) {
    var dir = row.getAttribute('data-rev-row');
    var track = row.querySelector('.rev-track');
    var belt = document.createElement('div');
    belt.className = 'rev-belt';
    row.insertBefore(belt, track);
    belt.appendChild(track);
    var copies = 0, anim = null, setW = 0, dur = 0, speed = 34;
    var rate = 1, want = 1, raf = 0, seen = false, hover = false, drag = null, rest = 0;

    function fill() {
      setW = track.getBoundingClientRect().width;
      var need = Math.ceil(window.innerWidth / setW);
      while (copies < need) {
        var c = track.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        belt.appendChild(c);
        copies++;
      }
    }
    function build() {
      var at = anim && dur ? (anim.currentTime % dur) / dur : 0;
      fill();
      dur = setW / speed * 1000;
      if (anim) anim.cancel();
      var a = 'translate3d(0,0,0)', b = 'translate3d(' + (-setW) + 'px,0,0)';
      anim = belt.animate({ transform: dir === 'left' ? [a, b] : [b, a] }, { duration: dur, iterations: Infinity });
      anim.currentTime = at * dur;
      anim.playbackRate = rate;
      if (!seen) anim.pause();
    }
    /* ease the speed, so a row settles instead of freezing */
    function ease() {
      raf = 0;
      rate += (want - rate) * 0.14;
      if (Math.abs(want - rate) < 0.01) rate = want;
      anim.playbackRate = rate;
      if (rate !== want) raf = requestAnimationFrame(ease);
    }
    function go(v) { want = v; if (!raf) raf = requestAnimationFrame(ease); }

    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; go(0); } });
    row.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; if (!drag) go(1); } });
    row.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      clearTimeout(rest);
      drag = { x: e.clientX, id: e.pointerId };
      try { row.setPointerCapture(e.pointerId); } catch (err) {}
      rate = want = 0; anim.playbackRate = 0;
    });
    row.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      drag.x = e.clientX;
      var t = anim.currentTime + (dir === 'left' ? -1 : 1) * dx / setW * dur;
      anim.currentTime = ((t % dur) + dur) % dur;
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      rest = setTimeout(function () { if (!hover && !drag) go(1); }, e.pointerType === 'mouse' ? 0 : 900);
    }
    row.addEventListener('pointerup', drop);
    row.addEventListener('pointercancel', drop);

    row.classList.add('is-live');
    build();
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (seen) anim.play(); else anim.pause();
    }, { rootMargin: '120px 0px' }).observe(row);
    var w = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      build();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
      if (Math.abs(track.getBoundingClientRect().width - setW) > 1) build();
    });
  });
})();
