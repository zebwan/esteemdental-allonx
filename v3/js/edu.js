/* Esteem Dental All-on-X: small additions for the guide pages */
(function () {
  'use strict';

  /* print button on the aftercare page */
  [].forEach.call(document.querySelectorAll('[data-print]'), function (b) {
    b.addEventListener('click', function () { window.print(); });
  });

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
