// DocX AI custom scripts

// Copy button for code blocks
document.querySelectorAll('.code-wrap').forEach(function (wrap) {
  var btn = wrap.querySelector('.copy-btn');
  var code = wrap.querySelector('code');
  btn.addEventListener('click', function () {
    var done = function () {
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = 'Copy'; }, 2000);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(code.innerText).then(done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = code.innerText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    }
  });
});

// Content switcher: "Commands only" / "Detailed guide" in the Get started section
(function () {
  var tabs = document.querySelectorAll('.install-switch__btn');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      // Page height changed: let the smooth-scroll/scroll-trigger layout recalculate
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });
})();

// Sources marquee (same behaviour as the template's client slider, separate instance)
if (document.querySelector('.sources-slider')) {
  new Swiper('.sources-slider', {
    slidesPerView: 'auto',
    loop: true,
    spaceBetween: 100,
    speed: 5000,
    allowTouchMove: false,
    autoplay: { delay: 1, disableOnInteraction: false },
    breakpoints: {
      0: { spaceBetween: 50 },
      768: { spaceBetween: 100 },
      1200: { spaceBetween: 145 }
    }
  });
}

// Start the "sources -> document" illustration animation when it scrolls into view
(function () {
  var flow = document.querySelector('.flow');
  if (!flow) return;
  if (!('IntersectionObserver' in window)) { flow.classList.add('is-in'); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { flow.classList.add('is-in'); io.disconnect(); }
    });
  }, { threshold: 0.25 });
  io.observe(flow);
})();
