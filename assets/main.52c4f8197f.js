/* MEYAR marketing site — navigation and forms. No dependencies.
   Progressive enhancement: without JavaScript, top-level nav items are plain links to the index
   pages and the forms post normally. */
(function () {
  'use strict';
  var desktop = window.matchMedia('(min-width: 1100px)');

  /* ---------- Mega menu (desktop) */
  var triggers = Array.prototype.slice.call(document.querySelectorAll('.nav-trigger[data-mega]'));
  var openTrigger = null;

  var HOVER_OPEN_MS = 150, HOVER_CLOSE_MS = 300, hoverTimer = 0, hoverOpenedAt = 0;
  function leaveSoon(e) {
    if (e.pointerType !== 'mouse' || !desktop.matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () {
      if (!openTrigger) return;
      var over = document.querySelectorAll('.mega:hover, .nav-trigger:hover');
      if (!over.length && !openTrigger.parentNode.contains(document.activeElement) && !panelOf(openTrigger).contains(document.activeElement)) closeMega(false);
    }, HOVER_CLOSE_MS);
  }
  function panelOf(t) { return document.getElementById(t.getAttribute('data-mega')); }
  function closeMega(focusBack) {
    if (!openTrigger) return;
    var t = openTrigger;
    t.setAttribute('aria-expanded', 'false');
    panelOf(t).hidden = true;
    openTrigger = null;
    if (focusBack) t.focus();
  }
  function openMega(t) {
    if (openTrigger === t) return;
    closeMega(false);
    t.setAttribute('aria-expanded', 'true');
    panelOf(t).hidden = false;
    openTrigger = t;
  }
  triggers.forEach(function (t) {
    t.setAttribute('role', 'button');
    t.setAttribute('aria-controls', t.getAttribute('data-mega'));
    t.addEventListener('click', function (e) {
      if (!desktop.matches) return;
      e.preventDefault();
      if (openTrigger === t && Date.now() - hoverOpenedAt > 600) closeMega(false); else openMega(t);
    });
    /* Hover intent for mouse users only; click and keyboard keep working as before. */
    t.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !desktop.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { if (openTrigger !== t) { openMega(t); hoverOpenedAt = Date.now(); } }, HOVER_OPEN_MS);
    });
    t.addEventListener('pointerleave', leaveSoon);
    panelOf(t).addEventListener('pointerenter', function () { clearTimeout(hoverTimer); });
    panelOf(t).addEventListener('pointerleave', leaveSoon);
    panelOf(t).addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !desktop.matches) return;
      var links = panelOf(t).querySelectorAll('a');
      if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
        /* leave the panel to the next top-level item */
        var i = triggers.indexOf(t), next = triggers[i + 1];
        if (next) { e.preventDefault(); closeMega(false); next.focus(); } else closeMega(false);
      } else if (e.shiftKey && document.activeElement === links[0]) { e.preventDefault(); t.focus(); }
    });
    t.addEventListener('keydown', function (e) {
      if (e.key === ' ' && desktop.matches) { e.preventDefault(); if (openTrigger === t) closeMega(false); else openMega(t); }
      /* Tab from an open trigger enters its panel (the panel is not next in DOM order). */
      if (e.key === 'Tab' && !e.shiftKey && openTrigger === t && desktop.matches) {
        var f = panelOf(t).querySelector('a'); if (f) { e.preventDefault(); f.focus(); }
      }
      if (e.key === 'ArrowDown' && desktop.matches) {
        e.preventDefault(); openMega(t);
        var first = panelOf(t).querySelector('a'); if (first) first.focus();
      }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (openTrigger) closeMega(true); else if (drawerOpen()) setDrawer(false, true); }
  });
  document.addEventListener('click', function (e) {
    if (openTrigger && !e.target.closest('.mega') && !e.target.closest('.nav-trigger')) closeMega(false);
  });
  document.addEventListener('focusin', function (e) {
    if (openTrigger && !e.target.closest('.mega') && !e.target.closest('.nav-trigger')) closeMega(false);
  });

  /* ---------- Drawer (mobile / tablet) */
  var toggle = document.querySelector('.nav-toggle');
  var drawer = document.getElementById('drawer');
  function drawerOpen() { return drawer && !drawer.hidden; }
  function setDrawer(open, focusBack) {
    if (!toggle || !drawer) return;
    drawer.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', toggle.getAttribute(open ? 'data-label-close' : 'data-label-open'));
    toggle.querySelector('.i-open').toggleAttribute('hidden', open);
    toggle.querySelector('.i-close').toggleAttribute('hidden', !open);
    document.body.classList.toggle('nav-open', open);
    if (!open && focusBack) toggle.focus();
  }
  if (toggle) toggle.addEventListener('click', function () { setDrawer(!drawerOpen(), false); });
  Array.prototype.forEach.call(document.querySelectorAll('.drawer-group > button'), function (b) {
    b.addEventListener('click', function () {
      var list = document.getElementById(b.getAttribute('aria-controls'));
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      list.hidden = !open;
    });
  });
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setDrawer(false, false); });
  desktop.addEventListener('change', function (m) { if (m.matches) setDrawer(false, false); else closeMega(false); });

  /* ---------- Forms */
  var EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
  var PHONE = /^\+?[0-9\s-]{7,20}$/;

  Array.prototype.forEach.call(document.querySelectorAll('form[data-form]'), function (form) {
    var msgs = JSON.parse(form.getAttribute('data-msgs'));
    var status = form.querySelector('.form-status');
    var btn = form.querySelector('button[type="submit"]');
    var started = Date.now();
    form.elements.ts.value = String(started);

    // Prefill ?interest=<product> and ?industry=<industry> (only values that match an option).
    var params = new URLSearchParams(window.location.search);
    ['interest', 'industry'].forEach(function (name) {
      var q = params.get(name), sel = form.elements[name];
      if (!q || !sel || !sel.options) return;
      var match = Array.prototype.some.call(sel.options, function (o) { return o.value === q; });
      if (match) sel.value = q;
    });

    function setErr(name, text) {
      var el = form.elements[name], out = document.getElementById('e-' + name);
      if (!el || !out) return;
      out.textContent = text || '';
      if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    }
    function validate() {
      var errs = {}, f = form.elements;
      ['name', 'org', 'email', 'industry', 'message'].forEach(function (n) {
        if (f[n] && f[n].required && !String(f[n].value).trim()) errs[n] = msgs.required;
      });
      if (!errs.email && f.email && !EMAIL.test(String(f.email.value).trim())) errs.email = msgs.email;
      if (f.phone && String(f.phone.value).trim() && !PHONE.test(String(f.phone.value).trim())) errs.phone = msgs.phone;
      if (!f.consent.checked) errs.consent = msgs.consent;
      ['name', 'org', 'email', 'phone', 'industry', 'message', 'consent'].forEach(function (n) { setErr(n, errs[n]); });
      return errs;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form-status'; status.textContent = '';
      var errs = validate(), first = Object.keys(errs)[0];
      if (first) { form.elements[first].focus(); return; }
      var data = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name) return;
        data[el.name] = el.type === 'checkbox' ? (el.checked ? 'yes' : '') : String(el.value).trim();
      });
      if (form.getAttribute('data-mailto')) {
        // Static hosting: no API. Hand the request to the visitor's mail app; nothing is stored on our side.
        var lines = [];
        Array.prototype.forEach.call(form.elements, function (el) {
          if (!el.name || el.type === 'hidden' || el.name === 'website' || el.type === 'checkbox' || !data[el.name]) return;
          var lab = form.querySelector('label[for="' + el.id + '"]');
          var val = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : data[el.name];
          lines.push((lab ? lab.textContent.replace(/[*]|\(.*\)/g, '').trim() : el.name) + ': ' + val);
        });
        window.location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(msgs.mailSubject) + '&body=' + encodeURIComponent(lines.join('\n'));
        status.className = 'form-status form-status--ok'; status.textContent = msgs.mailto;
        return;
      }
      btn.disabled = true; var label = btn.textContent; btn.textContent = msgs.sending;
      fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'omit' })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
        .then(function (res) {
          if (res.s === 202 && res.j.test) {
            status.className = 'form-status form-status--ok'; status.textContent = msgs.test;
          } else if (res.s === 200 && res.j.ok) {
            status.className = 'form-status form-status--ok'; status.textContent = msgs.ok; form.reset();
            form.elements.ts.value = String(Date.now());
          } else if (res.s === 400 && res.j.fields) {
            Object.keys(res.j.fields).forEach(function (n) { setErr(n, msgs[res.j.fields[n]] || msgs.required); });
          } else {
            status.className = 'form-status form-status--err';
            status.textContent = res.s === 503 ? msgs.config : res.s === 429 ? msgs.rate : msgs.server;
          }
        })
        .catch(function () { status.className = 'form-status form-status--err'; status.textContent = msgs.server; })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });
})();
