/* Shared case-study effects: scroll reveal, progress bar, section dock, tabs, scrollers, lightbox. */
(function () {
    document.documentElement.classList.add('js');
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

    // scroll reveal
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { threshold: 0.06 });
        $$('.reveal').forEach(function (el) { io.observe(el); });
    } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

    // progress bar
    var bar = document.createElement('div');
    bar.className = 'progress';
    document.body.appendChild(bar);

    // dock scrollspy
    var dockLinks = $$('#dock a');
    var targets = dockLinks.map(function (a) { var h = a.getAttribute('href'); return h === '#top' ? document.body : $(h); });
    function onScroll() {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
        var cur = 0;
        targets.forEach(function (t, i) { if (i > 0 && t && t.getBoundingClientRect().top < window.innerHeight * 0.4) cur = i; });
        dockLinks.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    // tabs: <div data-tabs><div class="seg"><button>..</button></div> <div class="tab-panel">..</div> ...</div>
    $$('[data-tabs]').forEach(function (root) {
        var btns = $$('.seg button', root);
        var panels = Array.prototype.slice.call(root.children).filter(function (c) { return c.classList.contains('tab-panel'); });
        function show(i) {
            btns.forEach(function (b, j) { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', i === j); });
            panels.forEach(function (p, j) { p.classList.toggle('on', i === j); });
        }
        btns.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
        show(0);
    });

    // horizontal scrollers: <div data-scroller><div class="arrows"><button data-dir="-1">..</button>..</div><div class="track">..</div></div>
    $$('[data-scroller]').forEach(function (root) {
        var track = $('.track', root);
        $$('.arrows button', root).forEach(function (b) {
            b.addEventListener('click', function () { track.scrollBy({ left: parseInt(b.dataset.dir, 10) * track.clientWidth * 0.7, behavior: 'smooth' }); });
        });
    });

    // lightbox
    var lb = document.createElement('div');
    lb.className = 'lb';
    lb.innerHTML = '<span class="lb-x">Close \u2715</span><img alt="">';
    document.body.appendChild(lb);
    var lbImg = $('img', lb);
    $$('[data-zoom]').forEach(function (w) {
        w.addEventListener('click', function () {
            var im = $('img', w);
            lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; lb.classList.add('open');
        });
    });
    // sources -> document animation starts when it scrolls into view
    $$('.flow').forEach(function (f) {
        if (!('IntersectionObserver' in window)) { f.classList.add('is-in'); return; }
        var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { f.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.25 });
        o.observe(f);
    });

    lb.addEventListener('click', function () { lb.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });
})();
