/* ===== Notion-replica behaviour ===== */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- theme ---------- */
  var root = document.documentElement;
  var saved = localStorage.getItem('nx-theme');
  if (saved) root.setAttribute('data-theme', saved);
  var bt = $('#btn-theme');
  if (bt) bt.onclick = function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('nx-theme', next);
  };

  /* ---------- sidebar ---------- */
  var side = $('#sidebar');
  function setSide(hidden) {
    side.classList.toggle('hidden', hidden);
    localStorage.setItem('nx-side', hidden ? '1' : '0');
  }
  if (localStorage.getItem('nx-side') === '1') side.classList.add('hidden');
  if (window.innerWidth < 820) side.classList.add('hidden');
  var bh = $('#btn-hide'), bs = $('#btn-show');
  if (bh) bh.onclick = function () { setSide(true); };
  if (bs) bs.onclick = function () { setSide(!side.classList.contains('hidden') ? true : false); };

  /* ---------- tree ---------- */
  $$('.trow').forEach(function (row) {
    var wrap = row.parentElement;
    var kidsEl = wrap.querySelector(':scope > .tkids');
    var arrow = row.querySelector('.tarrow');
    if (arrow && kidsEl) {
      arrow.onclick = function (e) {
        e.stopPropagation();
        kidsEl.classList.toggle('open');
        arrow.classList.toggle('open');
      };
    }
    row.onclick = function () {
      var h = row.getAttribute('data-href');
      if (h) location.href = h;
    };
  });
  /* auto-expand the branch leading to the active page */
  var act = $('.trow.active');
  if (act) {
    var n = act.parentElement;
    while (n && n.id !== 'tree') {
      if (n.classList && n.classList.contains('tkids')) {
        n.classList.add('open');
        var pr = n.parentElement.querySelector(':scope > .trow > .tarrow');
        if (pr) pr.classList.add('open');
      }
      n = n.parentElement;
    }
    var ok = act.parentElement.querySelector(':scope > .tkids');
    if (ok) { ok.classList.add('open'); var a2 = act.querySelector('.tarrow'); if (a2) a2.classList.add('open'); }
    setTimeout(function () { act.scrollIntoView({ block: 'center' }); }, 30);
  } else {
    /* no active page in the tree (e.g. the files page) -> at least open the root */
    var rootKids = document.querySelector('#tree > .tw > .tkids');
    if (rootKids) {
      rootKids.classList.add('open');
      var ra = document.querySelector('#tree > .tw > .trow > .tarrow');
      if (ra) ra.classList.add('open');
    }
  }

  /* ---------- sidebar filter ---------- */
  var q = $('#q');
  if (q) q.oninput = function () {
    var v = q.value.trim().toLowerCase();
    $$('.tw').forEach(function (w) {
      var lab = w.querySelector(':scope > .trow .tlabel');
      var hit = !v || (lab && lab.textContent.toLowerCase().indexOf(v) >= 0);
      var kidHit = v && $$('.tlabel', w).some(function (l) { return l.textContent.toLowerCase().indexOf(v) >= 0; });
      w.style.display = (hit || kidHit) ? '' : 'none';
      if (v && kidHit) {
        var k = w.querySelector(':scope > .tkids');
        if (k) k.classList.add('open');
        var a = w.querySelector(':scope > .trow .tarrow');
        if (a) a.classList.add('open');
      }
    });
  };

  /* ---------- copy code ---------- */
  $$('.b-code .copy').forEach(function (b) {
    b.onclick = function () {
      var t = b.getAttribute('data-c') || '';
      var done = function () { b.textContent = 'Copied!'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done);
      else {
        var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta);
        ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done();
      }
    };
  });

  /* ---------- lightbox ---------- */
  var lb = $('#lb');
  $$('.b-img img').forEach(function (im) {
    im.onclick = function () { lb.querySelector('img').src = im.src; lb.classList.add('on'); };
  });
  if (lb) lb.onclick = function () { lb.classList.remove('on'); };

  /* ---------- lazy youtube ---------- */
  $$('.b-video .vfr').forEach(function (fr) {
    var play = function () {
      var src = fr.getAttribute('data-src');
      if (!src) return;
      fr.innerHTML = '<iframe src="' + src + '?autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>';
    };
    var t = fr.querySelector('.vthumb'), p = fr.querySelector('.vplay');
    if (t) t.onclick = play;
    if (p) p.onclick = play;
  });

  /* ---------- full-text search ---------- */
  var so = $('#so'), sq = $('#sq'), sres = $('#sres'), DATA = null, sel = 0;
  function openSearch() {
    so.classList.add('on'); sq.value = ''; sres.innerHTML = ''; sq.focus();
    if (!DATA) fetch('search.json').then(function (r) { return r.json(); }).then(function (d) { DATA = d; run(); });
  }
  function closeSearch() { so.classList.remove('on'); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function run() {
    if (!DATA) return;
    var v = sq.value.trim().toLowerCase();
    var res = [];
    DATA.forEach(function (p) {
      if (!v) { res.push({ p: p, s: 0, snip: '' }); return; }
      var ti = p.t.toLowerCase().indexOf(v), xi = p.x.toLowerCase().indexOf(v);
      if (ti < 0 && xi < 0) return;
      var snip = '';
      if (xi >= 0) {
        var a = Math.max(0, xi - 60);
        snip = (a > 0 ? '…' : '') + p.x.slice(a, xi) + '<<' + p.x.substr(xi, v.length) + '>>' + p.x.slice(xi + v.length, xi + 90);
      }
      res.push({ p: p, s: (ti >= 0 ? 100 - ti : 0) + (xi >= 0 ? 10 : 0), snip: snip });
    });
    res.sort(function (a, b) { return b.s - a.s; });
    res = res.slice(0, 40); sel = 0;
    sres.innerHTML = res.map(function (r, i) {
      var sn = esc(r.snip).replace('&lt;&lt;', '<mark>').replace('&gt;&gt;', '</mark>');
      return '<a href="' + r.p.u + '" class="' + (i === 0 ? 'sel' : '') + '">' +
        '<div class="st">' + (r.p.i ? '<span>' + esc(r.p.i) + '</span>' : '<span>📄</span>') + esc(r.p.t) + '</div>' +
        (sn ? '<div class="sc">' + sn + '</div>' : '') + '</a>';
    }).join('') || '<div style="padding:18px;color:var(--fg-3);font-size:14px">No results</div>';
  }
  if (sq) sq.oninput = run;
  var bsr = $('#btn-search'); if (bsr) bsr.onclick = openSearch;
  if (so) so.onclick = function (e) { if (e.target === so) closeSearch(); };
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
    if (!so.classList.contains('on')) {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); openSearch(); }
      return;
    }
    var items = $$('#sres a');
    if (e.key === 'Escape') { closeSearch(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, items.length - 1); paint(items); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); paint(items); }
    else if (e.key === 'Enter' && items[sel]) { location.href = items[sel].getAttribute('href'); }
  });
  function paint(items) {
    items.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
    if (items[sel]) items[sel].scrollIntoView({ block: 'nearest' });
  }
})();

/* pdf collapse */
(function(){
  Array.prototype.forEach.call(document.querySelectorAll('.b-pdf .ptog'), function(btn){
    btn.onclick = function(){
      var body = btn.closest('.b-pdf').querySelector('.pbody');
      var closed = body.classList.toggle('closed');
      btn.textContent = closed ? 'Show' : 'Hide';
    };
  });
})();

/* ---- "Download everything as one ZIP": served dynamically by server.py.
        If the site is hosted as plain static files, fall back to downloading
        each file in turn. ---------------------------------------------------- */
(function () {
  var z = document.querySelector('a[href="all-files.zip"]');
  if (!z) return;
  z.addEventListener('click', function (e) {
    e.preventDefault();
    var old = z.innerHTML;
    z.innerHTML = '<span class="bico">⏳</span>Preparing…';
    fetch('all-files.zip', { method: 'HEAD' }).then(function (r) {
      if (r.ok && (r.headers.get('content-type') || '').indexOf('zip') > -1) {
        location.href = 'all-files.zip';
        setTimeout(function () { z.innerHTML = old; }, 4000);
      } else { throw 0; }
    }).catch(function () {
      z.innerHTML = '<span class="bico">⤓</span>Downloading files one by one…';
      fetch('files.json').then(function (r) { return r.json(); }).then(function (fl) {
        var seen = {}, list = fl.filter(function (f) {
          if (seen[f.u]) return false; seen[f.u] = 1; return true;
        });
        list.forEach(function (f, i) {
          setTimeout(function () {
            var a = document.createElement('a');
            a.href = f.u; a.download = f.n; document.body.appendChild(a); a.click(); a.remove();
            if (i === list.length - 1) setTimeout(function () { z.innerHTML = old; }, 1500);
          }, i * 700);
        });
      }).catch(function () { z.innerHTML = old; });
    });
  });
})();
