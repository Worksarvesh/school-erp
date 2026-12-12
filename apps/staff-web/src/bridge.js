/* Brand Campus staff web: API bridge.
   Loaded before the prototype script on every role page. The prototype keeps drawing every screen
   exactly as designed; this file only
     - signs in against the API (username + password, Principal OTP) and keeps the session,
     - loads the signed-in school's real data into the prototype's own data structures,
     - sends the prototype's actions to the API before the prototype updates its screen.
   Modules whose backend is not built yet keep the prototype's behaviour (see the app README). */
(function () {
  'use strict';
  var BR = (window.BR = { live: true });
  /* Home quick actions on narrow phones: a label that wraps ("Academic Setup") stays centred under
     its icon instead of sitting on the left (user's request 2026-12-03). */
  /* (skipped where there is no page head, as in the bridge unit tests) */
  var hasPage = !!document.head && typeof MutationObserver !== 'undefined';
  if (hasPage) {
    var fix = document.createElement('style');
    fix.textContent = '.qa button{text-align:center}';
    document.head.appendChild(fix);
  }

  /* Every time field uses the app's clock (user's request 2026-12-03): the scroll-wheel picker of
     Working days and timings (hour, minutes, AM/PM) instead of the browser's own time box. Each
     <input type="time"> becomes a hidden input with a button showing "9:00 AM"; Done writes the
     value back and fires input/change, so the screen's own handlers run as before. Self-contained,
     so the same function also runs inside the Admin Timetable frame (BR.tpSrc). */
  function timePickers(doc, btnClass) {
    if (doc.__tpx) return;
    doc.__tpx = 1;
    var TPH = 40;
    var mins = [];
    for (var mi = 0; mi < 60; mi++) mins.push((mi < 10 ? '0' : '') + mi);
    var W = {
      h: { v: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rep: 7, lbl: 'Hour' },
      m: { v: mins, rep: 5, lbl: 'Minutes' },
      a: { v: ['AM', 'PM'], rep: 1, lbl: 'AM or PM' },
    };
    var ac = 'var(--ac,var(--acc))';
    var mut = 'var(--mut,var(--mute))';
    var css =
      '.tpx-ov{position:fixed;inset:0;z-index:60;background:rgba(8,12,20,.5);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.tpx-p{width:320px;max-width:100%;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.35);padding:12px;color:var(--ink)}' +
      '.tpx-v{text-align:center;font-size:28px;font-weight:800;letter-spacing:.5px;margin:2px 0 10px}' +
      '.tpx-l{display:flex;gap:6px}.tpx-l span{flex:1;text-align:center;font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:' +
      mut +
      '}' +
      '.tpx-w{position:relative;display:flex;gap:6px;height:200px;margin:4px 0 6px}' +
      '.tpx-w::before{content:"";position:absolute;left:0;right:0;top:80px;height:40px;border-radius:10px;background:color-mix(in srgb,' +
      ac +
      ' 16%,transparent);border:1px solid color-mix(in srgb,' +
      ac +
      ' 45%,transparent);pointer-events:none}' +
      '.tpx-w::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(var(--card),color-mix(in srgb,var(--card) 0%,transparent) 38%,color-mix(in srgb,var(--card) 0%,transparent) 62%,var(--card))}' +
      '.tpx-c{flex:1;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none;overscroll-behavior:contain;position:relative;z-index:1;outline:none;border-radius:10px;touch-action:pan-y}' +
      '.tpx-c::-webkit-scrollbar{display:none}.tpx-c i{display:block;height:80px}' +
      '.tpx-c button{display:block;width:100%;height:40px;border:0;background:none;font:inherit;scroll-snap-align:center;font-size:19px;font-weight:600;color:' +
      mut +
      ';text-align:center;font-variant-numeric:tabular-nums;cursor:pointer;transition:color .12s,font-size .12s}' +
      '.tpx-c button.on{color:var(--ink);font-size:23px;font-weight:700}' +
      '.tpx-bb{display:flex;gap:8px;margin-top:8px}.tpx-bb button{flex:1;border-radius:10px;padding:12px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;text-align:center}' +
      '.tpx-bb .ok{border:0;background:' +
      ac +
      ';color:var(--on,var(--accT))}.tpx-bb .no{background:none;border:1px solid var(--line);color:var(--ink)}' +
      '.tpx-b{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:120px;padding:8px 10px;border:1.5px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:inherit;cursor:pointer;text-align:left}' +
      '.tpx-i{color:' +
      mut +
      ';display:grid;flex:none}';
    var st = doc.createElement('style');
    st.textContent = css;
    doc.head.appendChild(st);
    var ICON =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    var tp = null;
    var tm = null;
    function t12(v) {
      if (!v) return 'Select time';
      var q = v.split(':');
      var h = +q[0];
      return (h % 12 || 12) + ':' + q[1] + ' ' + (h < 12 ? 'AM' : 'PM');
    }
    function enhance() {
      var list = doc.querySelectorAll('input[type="time"]');
      Array.prototype.forEach.call(list, function (inp) {
        inp.type = 'hidden';
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = btnClass;
        b.innerHTML = '<b style="font-weight:600"></b><span class="tpx-i">' + ICON + '</span>';
        b.firstChild.textContent = t12(inp.value);
        b.addEventListener('click', function (e) {
          e.preventDefault();
          open(inp, b);
        });
        inp.parentNode.insertBefore(b, inp.nextSibling);
      });
    }
    function col(k) {
      var w = W[k];
      var h = '<i></i>';
      for (var r = 0; r < w.rep; r++) {
        w.v.forEach(function (v, n) {
          h +=
            '<button type="button" tabindex="-1" data-tx="' +
            (r * w.v.length + n) +
            '">' +
            v +
            '</button>';
        });
      }
      return (
        '<div class="tpx-c" data-k="' +
        k +
        '" tabindex="0" role="listbox" aria-label="' +
        w.lbl +
        '">' +
        h +
        '<i></i></div>'
      );
    }
    function read(c) {
      var w = W[c.getAttribute('data-k')];
      var L = w.v.length;
      var i = Math.max(0, Math.min(L * w.rep - 1, Math.round(c.scrollTop / TPH)));
      tp[c.getAttribute('data-k')] = w.v[i % L];
      Array.prototype.forEach.call(c.querySelectorAll('button'), function (bt, j) {
        bt.classList.toggle('on', j === i);
      });
      tp.o.querySelector('.tpx-v').textContent = tp.h + ':' + tp.m + ' ' + tp.a;
      return i;
    }
    function open(inp, b) {
      var q = (inp.value || '08:00').split(':');
      var h = +q[0];
      tp = { inp: inp, b: b, h: h % 12 || 12, m: q[1], a: h < 12 ? 'AM' : 'PM' };
      var o = doc.createElement('div');
      o.className = 'tpx-ov';
      o.innerHTML =
        '<div class="tpx-p" role="dialog" aria-modal="true" aria-label="Choose time"><div class="tpx-v"></div>' +
        '<div class="tpx-l"><span>Hour</span><span>Min</span><span>AM / PM</span></div>' +
        '<div class="tpx-w">' +
        col('h') +
        col('m') +
        col('a') +
        '</div>' +
        '<div class="tpx-bb"><button type="button" class="no">Cancel</button><button type="button" class="ok">Done</button></div></div>';
      tp.o = o;
      (doc.getElementById('app') || doc.body).appendChild(o);
      ['h', 'm', 'a'].forEach(function (k) {
        var c = o.querySelector('[data-k="' + k + '"]');
        var w = W[k];
        var n = w.v.map(String).indexOf(String(tp[k]));
        if (n < 0) n = 0;
        c.scrollTop = (Math.floor(w.rep / 2) * w.v.length + n) * TPH;
        read(c);
      });
      o.querySelector('[data-k="h"]').focus();
    }
    function close(ok) {
      if (!tp) return;
      var t = tp;
      tp = null;
      t.o.remove();
      if (!ok) return;
      var h = (t.h % 12) + (t.a === 'PM' ? 12 : 0);
      var v = (h < 10 ? '0' : '') + h + ':' + t.m;
      t.inp.value = v;
      t.b.firstChild.textContent = t12(v);
      t.inp.dispatchEvent(new Event('input', { bubbles: true }));
      t.inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    doc.addEventListener(
      'click',
      function (e) {
        if (!tp || !e.target.closest) return;
        var x = e.target.closest('[data-tx]');
        if (x) {
          x.parentNode.scrollTo({ top: +x.getAttribute('data-tx') * TPH, behavior: 'smooth' });
          return;
        }
        if (e.target.closest('.tpx-bb .ok')) close(true);
        else if (e.target.closest('.tpx-bb .no') || e.target === tp.o) close(false);
      },
      true,
    );
    doc.addEventListener(
      'scroll',
      function (e) {
        var c = e.target;
        if (!tp || !c.classList || !c.classList.contains('tpx-c')) return;
        var i = read(c);
        clearTimeout(tm);
        tm = setTimeout(function () {
          var w = W[c.getAttribute('data-k')];
          var L = w.v.length;
          if (w.rep > 1 && (i < L || i >= L * (w.rep - 1))) {
            c.scrollTop = (Math.floor(w.rep / 2) * L + (i % L)) * TPH;
          }
        }, 140);
      },
      true,
    );
    doc.addEventListener(
      'wheel',
      function (e) {
        var c = e.target.closest && e.target.closest('.tpx-c');
        if (!c) return;
        e.preventDefault();
        c.scrollBy({ top: e.deltaY > 0 ? TPH : -TPH, behavior: 'smooth' });
      },
      { passive: false },
    );
    doc.addEventListener('keydown', function (e) {
      if (!tp) return;
      if (e.key === 'Escape') return close(false);
      var c = e.target;
      if (!c.classList || !c.classList.contains('tpx-c')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        c.scrollBy({ top: e.key === 'ArrowDown' ? TPH : -TPH, behavior: 'smooth' });
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        close(true);
      }
    });
    enhance();
    new MutationObserver(enhance).observe(doc.body, { childList: true, subtree: true });
  }
  if (hasPage) timePickers(document, 'in calt');
  BR.tpSrc = '(' + timePickers.toString() + ')(document,"tpx-b")';
  /* exam form: custom start and end times stay in the form when it is redrawn */
  document.addEventListener('change', function (e) {
    var id = e.target && e.target.id;
    if ((id === 'exTs' || id === 'exTe') && window.S && S.exF)
      S.exF[id === 'exTs' ? 'ts' : 'te'] = e.target.value;
  });

  var SK = 'bc-session';
  var ROLE_KEY = {
    principal: 'principal',
    vp: 'vice_principal',
    admin: 'school_admin',
    teacher: 'teacher',
    staff: 'non_teaching_staff',
  };
  var ROLE_NAME = {
    principal: 'Principal',
    vp: 'Vice Principal',
    admin: 'Admin',
    teacher: 'Teaching Staff',
    staff: 'Non-Teaching Staff',
  };
  var MONTH = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY3 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /* ---------- session ----------
     In a browser the session lasts for this tab. In the phone app (apps/school-app, a WebView of
     this page) the app keeps {refresh token, role} in the phone's secure storage and puts it back
     into this tab before the page loads, so the user stays signed in after the app is closed. */
  var sess = null;
  try {
    sess = JSON.parse(sessionStorage.getItem(SK) || 'null');
  } catch (_) {
    sess = null;
  }
  var NATIVE = window.ReactNativeWebView;
  function saveSess() {
    /* A session on a temporary password lives in memory only: after a reload or an app restart
       the person signs in again, so the temporary password is never kept anywhere. */
    var keep = sess && !sess.mustChange ? sess : null;
    try {
      if (keep) sessionStorage.setItem(SK, JSON.stringify(keep));
      else sessionStorage.removeItem(SK);
    } catch (_) {}
    if (NATIVE) {
      try {
        NATIVE.postMessage(
          JSON.stringify({
            type: 'session',
            value: keep && keep.rt && keep.role ? { rt: keep.rt, role: keep.role } : null,
          }),
        );
      } catch (_) {}
    }
  }

  /* ---------- HTTP ---------- */
  var refreshing = null;
  function fail(status, j) {
    var er = (j && j.error) || {};
    /* A rejected field: its message is written for people (e.g. the temporary password rule). */
    var e = new Error(
      (er.details && er.details[0]) || er.message || 'Something went wrong. Try again.',
    );
    e.status = status;
    e.code = j && j.error && j.error.code;
    e.retryAfterSeconds = er.retryAfterSeconds;
    return e;
  }
  /* Every string the API returns is HTML-escaped (& < > " ') here, once: the design writes many of
     them into HTML without esc() (names, school, titles), so a name like <img onerror=...> must
     never become markup, nor break out of a quoted attribute. "&" and "'" become &#38; and &#39;,
     which the design's esc() (patched) leaves alone, so "D'Souza" shows as written there too; a
     name that really contains <, > or " shows them as entities where esc() is used. Sign-in secrets
     are kept exactly as sent: they are shown once and downloaded as text. */
  var RAW_KEYS = { accessToken: 1, refreshToken: 1, temporaryPassword: 1 };
  function htmlSafe(k, v) {
    return typeof v === 'string' && !RAW_KEYS[k] ? v.replace(/[&<>"']/g, escChar) : v;
  }
  function escChar(c) {
    return { '&': '&#38;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  }
  /* API text back to what was typed: for toasts (text, not HTML) and for request bodies, so a
     name read from the screen and saved again is never stored with entities in it. */
  var ENTITY = { '&#38;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
  function plainText(v) {
    return String(v).replace(/&(?:#38|lt|gt|quot|#39);/g, function (e) {
      return ENTITY[e];
    });
  }
  /* Passwords, codes and tokens are sent exactly as typed. */
  var SECRET_KEY = /password|token|code/i;
  function plainBody(k, v) {
    return typeof v === 'string' && !SECRET_KEY.test(k) ? plainText(v) : v;
  }
  var HTTP_TIMEOUT_MS = 20000;
  /* Cold start (Play Store finding 6): a sleeping host answers 502/503 or nothing for ~50 s. One
     retry after 2 s with a 60 s limit, and a calm note instead of an error. 502/503 never reached the
     API, so any call is retried; after a timeout the API may have run it, so only reads and sign-in. */
  var COLD = { delayMs: 2000, timeoutMs: 60000, firstMs: HTTP_TIMEOUT_MS };
  BR.COLD = COLD;
  function http(method, path, body, opt) {
    opt = opt || {};
    return httpOnce(method, path, body, opt).catch(function (e) {
      var again =
        e.status === 502 ||
        e.status === 503 ||
        (e.timedOut && (method === 'GET' || path.indexOf('/auth/') === 0));
      if (opt.cold || !again) throw e;
      say('Connecting to your school… this can take a minute');
      return new Promise(function (r) {
        setTimeout(r, COLD.delayMs);
      }).then(function () {
        return httpOnce(method, path, body, Object.assign({}, opt, { cold: true }));
      });
    });
  }
  function httpOnce(method, path, body, opt) {
    var h = { accept: 'application/json' };
    if (body !== undefined) h['content-type'] = 'application/json';
    if (!opt.anon && sess && sess.at) h.authorization = 'Bearer ' + sess.at;
    /* Every call ends within 20 s, so a screen never waits for ever (OTP "Verifying...", lists). */
    var ac = typeof AbortController === 'function' ? new AbortController() : null,
      timedOut = false,
      timer =
        typeof clearTimeout === 'function' &&
        setTimeout(
          function () {
            timedOut = true;
            if (ac) ac.abort();
          },
          opt.cold ? COLD.timeoutMs : COLD.firstMs,
        ),
      unlock = function () {
        if (timer) clearTimeout(timer);
      };
    return fetch('/v1' + path, {
      method: method,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body, plainBody),
      signal: ac ? ac.signal : undefined,
    }).then(function (r) {
      if (r.status === 401 && !opt.anon && !opt.retried && sess && sess.rt) {
        unlock();
        return refresh().then(function (ok) {
          if (!ok) {
            expired();
            throw fail(401, { error: { message: 'Your session has ended. Sign in again.' } });
          }
          return http(method, path, body, { retried: true });
        });
      }
      if (r.status === 204) {
        unlock();
        return null;
      }
      return r.text().then(function (t) {
        unlock();
        var j;
        try {
          j = t ? JSON.parse(t, htmlSafe) : null;
        } catch (_) {
          j = null;
        }
        if (!r.ok) throw fail(r.status, j);
        return j;
      }, netError);
    }, netError);
    function netError(e) {
      unlock();
      if (e && e.status) throw e;
      var ne = new Error(
        timedOut
          ? 'The server is taking too long to respond. Check your connection and try again.'
          : 'The server can’t be reached. Check your connection and try again.',
      );
      ne.timedOut = timedOut;
      throw ne;
    }
  }
  function refresh() {
    if (refreshing) return refreshing;
    refreshing = http('POST', '/auth/refresh', { refreshToken: sess.rt }, { anon: true }).then(
      function (t) {
        sess.at = t.accessToken;
        sess.rt = t.refreshToken;
        saveSess();
        return true;
      },
      function (e) {
        /* Only a refused token ends the session; no connection or a server error keeps it. */
        if (refused(e)) return false;
        throw e;
      },
    );
    var done = function () {
      refreshing = null;
    };
    refreshing.then(done, done);
    return refreshing;
  }
  /* The server answered that this session or account is no longer valid. */
  function refused(e) {
    return !!e && [400, 401, 403, 404].indexOf(e.status) > -1;
  }
  function expired() {
    sess = null;
    saveSess();
    if (window.S && S.role) {
      S.role = null;
      S.stack = [];
      try {
        history.replaceState(null, '', '#role');
        render();
      } catch (_) {}
    }
  }
  function sp(p) {
    return '/schools/' + sess.school + (p || '');
  }
  function all(path) {
    var out = [];
    function page(c) {
      return http(
        'GET',
        path +
          (path.indexOf('?') > -1 ? '&' : '?') +
          'limit=100' +
          (c ? '&cursor=' + encodeURIComponent(c) : ''),
      ).then(function (r) {
        out = out.concat(r.items || []);
        return r.nextCursor ? page(r.nextCursor) : out;
      });
    }
    return page(null);
  }
  function can(k) {
    return !!(sess && sess.perms && sess.perms.indexOf(k) > -1);
  }

  /* ---------- small helpers ---------- */
  function today() {
    var d = new Date();
    return DAY[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH[d.getMonth()];
  }
  function initials(n) {
    var w = String(n || '')
      .replace(/^(Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '')
      .split(/\s+/)
      .filter(Boolean);
    return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
  }
  function shortName(n) {
    var m = /^(Dr|Mr|Mrs|Ms|Prof)\.?\s+(.+)$/i.exec(n || '');
    if (m) {
      var w = m[2].split(/\s+/);
      return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + '. ' + w[w.length - 1];
    }
    return String(n || '').split(/\s+/)[0];
  }
  function gIn(g) {
    return g === 'female' ? 'Female' : g === 'male' ? 'Male' : g === 'other' ? 'Other' : '';
  }
  function gOut(g) {
    return g === 'Female' ? 'female' : g === 'Male' ? 'male' : g === 'Other' ? 'other' : undefined;
  }
  function yrsSince(d) {
    if (!d) return 0;
    var y = (Date.now() - new Date(d + 'T00:00:00').getTime()) / 31557600000;
    return Math.max(0, Math.floor(y));
  }
  function busy(on) {
    var a = document.getElementById('app');
    if (a) a.style.pointerEvents = on ? 'none' : '';
    document.documentElement.style.cursor = on ? 'progress' : '';
  }
  function msg(e) {
    return (e && e.message) || 'Something went wrong. Try again.';
  }
  function say(m) {
    /* The toast writes text, not HTML: undo the API escaping (htmlSafe). */
    m = plainText(m);
    if (typeof toast === 'function' && S.role && S.role !== 'principal' && S.role !== 'vp')
      toast(m);
    else if (window.__P2) __P2.toast(m);
  }

  /* Temporary password for "Generate new password": the API's rule (6 characters, a capital, a
     small letter and a digit, no character twice, no look-alikes 0 O 1 l I), drawn with
     crypto.getRandomValues instead of the design's Math.random. 224 = 4 x 56 keeps it unbiased. */
  var PW_SET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  BR.pass = function () {
    for (;;) {
      var p = '',
        b = new Uint8Array(32);
      crypto.getRandomValues(b);
      for (var i = 0; i < b.length && p.length < 6; i++) {
        var c = b[i] < 224 && PW_SET[b[i] % 56];
        if (c && p.indexOf(c) < 0) p += c;
      }
      if (/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6}$/.test(p)) return p;
    }
  };

  /* Values with no records behind them yet are shown as a dash, not invented. */
  BR.pct = function (v) {
    return v == null || isNaN(v) ? '—' : v + '%';
  };

  /* A language picked in the app is saved to the signed-in account. One picked on the sign-in
     screen is kept for this visit and saved once the user is signed in (loadMe). Best effort: the
     page has already switched. */
  var pickedLang = null;
  BR.savePreferredLanguage = function (lang) {
    if (!(sess && sess.at)) pickedLang = lang;
    else http('PATCH', '/me/preferences', { preferredLanguage: lang }).catch(function () {});
  };

  /* ---------- sign-in ---------- */
  function startSession(t, roleKey) {
    sess = { at: t.accessToken, rt: t.refreshToken, mustChange: !!t.mustChangePassword };
    return loadMe(roleKey).then(function () {
      /* The API refuses school data until a temporary password is replaced, and to an account
         the Principal or Vice Principal has not verified yet. */
      return sess.mustChange || sess.pending ? false : BR.hydrate();
    });
  }
  /* Who is signed in, and in which school with which permissions. */
  function loadMe(roleKey) {
    return http('GET', '/me').then(function (me) {
      /* UI language: one picked on the sign-in screen in this visit is saved to the account;
         otherwise the account's saved choice wins over the device's (i18n.js). */
      /* Staff may skip "Set your password" (user decision 2026-12-12): until this date. */
      if (me.temporaryPasswordExpiresAt) sess.tempUntil = me.temporaryPasswordExpiresAt;
      else delete sess.tempUntil;
      if (pickedLang) {
        BR.savePreferredLanguage(pickedLang);
        pickedLang = null;
      } else if (window.I18N && me.preferredLanguage) I18N.fromServer(me.preferredLanguage);
      var want = ROLE_KEY[roleKey],
        mine = (me.schools || []).filter(function (s) {
          return (s.roles || []).indexOf(want) > -1;
        }),
        /* A Principal opens the main school first; each Admin's own school is one tap away. */
        m =
          mine.filter(function (s) {
            return !s.parentSchoolId;
          })[0] || mine[0];
      /* A staff account the Admin made that waits for (or was refused) verification: signed in,
         no school yet; the "Verification pending" screen shows instead (staffPendingView). */
      var pend = m
        ? null
        : (me.pendingSchools || []).filter(function (s) {
            return s.role === want;
          })[0];
      if (pend) {
        sess.role = roleKey;
        sess.pending = { school: pend.name, status: pend.status, addedAt: pend.addedAt };
        sess.me = { id: me.id, name: me.fullName, username: me.username };
        saveSess();
        return;
      }
      delete sess.pending;
      if (!m) {
        var e = new Error(
          roleKey === 'principal'
            ? 'No school is linked to this number yet.'
            : 'This account can’t sign in as ' +
                ROLE_NAME[roleKey] +
                '. Choose your own role, or ask your school admin if your account was made inactive.',
        );
        e.code = 'wrong_role';
        return http('POST', '/auth/logout')
          .catch(function () {})
          .then(function () {
            sess = null;
            saveSess();
            throw e;
          });
      }
      sess.role = roleKey;
      sess.school = m.schoolId;
      sess.schoolCode = String(m.code || '').toUpperCase();
      sess.schoolName = m.name;
      sess.schools = me.schools;
      sess.perms = m.permissions || [];
      sess.roles = me.schools.filter(function (s) {
        return s.schoolId === m.schoolId;
      })[0].roles;
      sess.me = { id: me.id, name: me.fullName, username: me.username, phone: me.phone };
      saveSess();
    });
  }
  /* ---------- first sign-in: set your own password ----------
     A temporary password (new account, or reset by the school) asks for the person's own one;
     "Skip for now" goes on until it expires, then the API refuses every other route. The step is
     drawn with the design's own sign-in parts (aHead, aField, aIn, aBtn). The temporary password
     stays in memory only. */
  var tempPw = null;
  function showSetPw() {
    var A = __P2.A;
    A.err = {};
    A.busy = false;
    A.scr = 'setpw';
    history.replaceState(null, '', '#setpw');
    __P2.renderAuth();
  }
  function setPwView() {
    var P2 = __P2,
      A = P2.A;
    if (!tempPw || !sess) {
      /* Opened from the address bar or after a reload: start from the role choice. */
      A.scr = 'role';
      history.replaceState(null, '', '#role');
      return P2.AS.role();
    }
    var pwIn = function (k, ph) {
      return P2.aIn(k, A[k], ph, 'password', ' autocomplete="new-password" maxlength="128"');
    };
    return {
      title: 'Set your password',
      sub: P2.aRoleName(A.role),
      body:
        P2.aHead(
          'Set your password',
          'You signed in with a temporary password. Choose your own password.',
        ) +
        P2.aField('New password', 'np', pwIn('np', 'At least 10 characters')) +
        P2.aField('Confirm new password', 'np2', pwIn('np2', 'Type it again')) +
        (sess.tempUntil
          ? '<p class="note">You can skip this for now. Your temporary password works until ' +
            pwDate() +
            '.</p>'
          : ''),
      dock:
        P2.aBtn('Save and continue', 'next') +
        (sess.tempUntil ? P2.aBtn('Skip for now', 'pwskip', 'ol') : '') +
        P2.aBtn('Sign out', 'signout', 'ol'),
    };
  }
  /* ---------- staff account waiting for verification ----------
     The Admin's teacher / non-teaching staff request makes the login at once; it opens the school
     only after the Principal or Vice Principal approves. Until then the account sees this step
     (the design's sign-in parts, like "Pending verification" for a Principal). It looks again
     every 20 s and when the app is opened again, and goes in as soon as it is approved. */
  function showStaffPending() {
    var A = __P2.A;
    A.err = {};
    A.busy = false;
    A.scr = 'spend';
    history.replaceState(null, '', '#spend');
    __P2.renderAuth();
  }
  function staffPendingView() {
    var P2 = __P2,
      p = sess && sess.pending;
    if (!p) {
      P2.A.scr = 'role';
      history.replaceState(null, '', '#role');
      return P2.AS.role();
    }
    var no = p.status === 'rejected',
      added = p.addedAt
        ? new Date(p.addedAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '—';
    return {
      title: no ? 'Account not approved' : 'Verification pending',
      sub: P2.aRoleName(sess.role),
      body:
        '<div class="hero warn">' +
        ic(no ? 'alert' : 'clock') +
        '</div>' +
        P2.aHead(no ? 'Account Not Approved' : 'Verification Pending', '') +
        (no
          ? '<p class="gs">The Principal or Vice Principal did not approve this account. Please contact your school admin.</p>'
          : '<p class="lead">Your school admin has created your account.</p><p class="gs">The Principal or Vice Principal has not verified it yet. Please wait; the app opens here as soon as you are verified.</p>') +
        kv({
          Name: esc((sess.me && sess.me.name) || '—'),
          Username: esc((sess.me && sess.me.username) || '—'),
          Role: ROLE_NAME[sess.role] || '—',
          School: esc(p.school || '—'),
          'Account created': added,
          'Verification status': no ? st('no', 'Not approved') : st('wait', 'Pending'),
        }) +
        (no ? '' : '<p class="note">You can close the app; your sign-in is saved.</p>'),
      dock: P2.aBtn('Sign out', 'signout', 'ol'),
    };
  }
  function spWaiting() {
    return !!(window.__P2 && __P2.A && __P2.A.scr === 'spend' && sess && sess.pending);
  }
  var spBusy = false;
  function spCheck() {
    if (!spWaiting() || spBusy) return;
    spBusy = true;
    var was = sess.pending.status;
    loadMe(sess.role)
      .then(function () {
        if (!sess.pending)
          return BR.hydrate().then(function () {
            __P2.aEnter(sess.role);
          });
        if (sess.pending.status !== was) __P2.renderAuth(true);
      })
      .catch(function () {})
      .then(function () {
        spBusy = false;
      });
  }

  /* The sign-in "next" button on the Set your password step. */
  BR.aNext = function () {
    var P2 = window.__P2;
    if (!P2 || P2.A.scr !== 'setpw') return false;
    var A = P2.A;
    if (A.busy) return true;
    var np = (document.getElementById('f-np') || {}).value || '',
      np2 = (document.getElementById('f-np2') || {}).value || '';
    A.np = np;
    A.np2 = np2;
    A.err = {};
    if (np.length < 10 || np.length > 128) A.err.np = 'Use 10 to 128 characters.';
    else if (np2 !== np) A.err.np2 = 'The passwords don’t match.';
    if (A.err.np || A.err.np2) {
      P2.renderAuth(true);
      return true;
    }
    A.busy = true;
    P2.renderAuth(true);
    http('POST', '/me/password', { currentPassword: tempPw, newPassword: np })
      .then(function () {
        tempPw = null;
        delete A.np;
        delete A.np2;
        sess.mustChange = false;
        saveSess();
        return sess.pending ? 'pending' : BR.hydrate();
      })
      .then(
        function (r) {
          A.busy = false;
          if (r === 'pending') return showStaffPending();
          P2.aEnter(A.role);
        },
        function (e) {
          A.busy = false;
          A.err = { np: msg(e) };
          P2.renderAuth(true);
        },
      );
    return true;
  };

  /* ---------- optional password change (user decisions 2026-12-12) ----------
     "Skip for now" keeps the temporary password until it expires (GET /me
     temporaryPasswordExpiresAt); the API records the choice. Home shows a reminder that can be
     dismissed for this sign-in. There is no self-service change: the person sets their own password
     at the next first sign-in step, or asks the Principal (Admin, VP) or the Admin (everyone else)
     for a reset; Profile says so. */
  function pwDate() {
    var d = new Date(sess.tempUntil);
    return [d.getDate(), d.getMonth() + 1, d.getFullYear()]
      .map(function (n) {
        return String(n).padStart(2, '0');
      })
      .join('/');
  }
  function pwSkip() {
    var P2 = __P2,
      A = P2.A;
    if (A.busy || !sess) return;
    A.busy = true;
    P2.renderAuth(true);
    http('POST', '/me/password/skip')
      .then(function () {
        tempPw = null;
        delete A.np;
        delete A.np2;
        sess.mustChange = false;
        saveSess();
        return sess.pending ? 'pending' : BR.hydrate();
      })
      .then(
        function (r) {
          A.busy = false;
          if (r === 'pending') return showStaffPending();
          P2.aEnter(A.role);
        },
        function (e) {
          A.busy = false;
          A.err = { np: msg(e) };
          P2.renderAuth(true);
        },
      );
  }
  /* Home: "still on a temporary password" until it is changed or dismissed. */
  BR.pwNote = function () {
    if (!sess || !sess.tempUntil || sess.pwNoteOff) return '';
    var who = S.role === 'admin' || S.role === 'vp' ? 'the Principal' : 'the Admin';
    return (
      '<div class="flag info" style="margin-bottom:14px">' +
      ic('info', 's') +
      '<div><b>You are still using a temporary password.</b><br>Set your own password when you next sign in, before ' +
      pwDate() +
      ', or ask ' +
      who +
      ' to reset it.<div style="margin-top:4px"><button class="lk" data-act="pwNoteOff">Dismiss</button></div></div></div>'
    );
  };
  /* Profile: who resets passwords (no self-service change). */
  BR.pwRow = function (h) {
    return (
      h.sec('Account') +
      '<p class="note">Passwords are reset only by the Principal (for Admin and Vice Principal) or the Admin (for teaching staff, non-teaching staff and students).</p>'
    );
  };
  document.addEventListener(
    'click',
    function (ev) {
      var b =
        ev.target &&
        ev.target.closest &&
        ev.target.closest('[data-aact="pwskip"],[data-act="pwNoteOff"]');
      if (!b) return;
      ev.stopPropagation();
      ev.preventDefault();
      if (b.dataset.aact === 'pwskip') return pwSkip();
      sess.pwNoteOff = true;
      saveSess();
      ((S.role === 'principal' || S.role === 'vp') && BR._render2 ? BR._render2 : render)();
    },
    true,
  );

  /* ---------- credentials file ----------
     Right after an account is created, from what the screen already shows: the plain password
     is never asked of the API again (it only returns it once, in the create response). */
  /* Inside the School App (Android WebView) there are no blob downloads and no navigator.share:
     the app opens the phone's share sheet instead (AUDIT.md findings 10 and 11). */
  function nativeShare(title, text) {
    var w = window.ReactNativeWebView;
    if (!w) return false;
    w.postMessage(JSON.stringify({ type: 'share', title: title, text: text }));
    return true;
  }
  BR.nativeShare = nativeShare;

  function downloadCredentials(c) {
    var text =
      [
        'Brand Campus login details',
        '',
        'School ID: ' + (sess.schoolCode || ''),
        'School: ' + (sess.schoolName || ''),
        'Name: ' + c.n,
        'Role: ' + c.role,
        'Username: ' + c.u,
        'Initial password: ' + c.pw,
        '',
        'Sign in with the username and the initial password. You are asked to set your own password (you may skip that for now); the initial password expires after 7 days.',
      ].join('\r\n') + '\r\n';
    if (nativeShare(c.u + '-login.txt', text)) return say('Choose where to save the login details');
    var url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })),
      link = document.createElement('a');
    link.href = url;
    link.download = c.u + '-login.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    say('Login details downloaded');
  }

  BR.signIn = function (roleKey, user, pw) {
    return http(
      'POST',
      '/auth/login',
      {
        identifier: String(user).trim(),
        password: pw,
        deviceName: NATIVE ? 'Brand Campus app' : 'Brand Campus web',
      },
      { anon: true },
    )
      .then(function (t) {
        return startSession(t, roleKey).then(function (go) {
          if (go === false && sess.mustChange) {
            tempPw = pw;
            showSetPw();
          } else if (go === false) showStaffPending();
          return go;
        });
      })
      .catch(function (e) {
        if (e.status === 401 || e.code === 'invalid_credentials')
          throw 'Username or password is incorrect.';
        throw msg(e);
      });
  };
  /* Resolves with where the resend timer starts: null when a new code was sent (the app's
     cooldown applies), or the server's seconds left when it is too soon (otp_resend_too_soon: the
     code sent earlier is still valid). */
  BR.otpRequest = function (phone) {
    return http('POST', '/auth/otp/request', { phone: '+91' + phone }, { anon: true }).then(
      function () {
        return null;
      },
      function (e) {
        if (e.code === 'otp_resend_too_soon' && e.retryAfterSeconds > 0) return e.retryAfterSeconds;
        throw msg(e);
      },
    );
  };
  /* OTP_PROVIDER=disabled (public staging): no OTP, so the Principal signs in with a password on
     the username/password screen (patches.mjs, "principal: password sign-in when OTP is off"). */
  BR.otpOff = false;
  http('GET', '/auth/options', undefined, { anon: true }).then(
    function (o) {
      BR.otpOff = !!o && o.otp === false;
    },
    function () {},
  );
  /* Returns what the sign-in screens need: {status:'verified'} (school is live), a pending/rejected
     registration, or null (new number: start registration). */
  BR.otpVerify = function (phone, code) {
    return http(
      'POST',
      '/auth/otp/verify',
      {
        phone: '+91' + phone,
        code: code,
        deviceName: NATIVE ? 'Brand Campus app' : 'Brand Campus web',
      },
      { anon: true },
    )
      .catch(function (e) {
        /* Only a refused code is "incorrect"; a timeout or a server error says what happened. */
        throw e.status === 400 || e.status === 401 || e.status === 403
          ? 'That code is incorrect. Check the SMS and try again.'
          : msg(e);
      })
      .then(afterOtp)
      .catch(function (e) {
        throw typeof e === 'string' ? e : msg(e);
      });
  };
  /* The signed-in account after OTP: the school is live, or the registration is waiting / refused. */
  function afterOtp(t) {
    {
      {
        sess = { at: t.accessToken, rt: t.refreshToken };
        saveSess();
        return http('GET', '/me').then(function (me) {
          var m = (me.schools || []).filter(function (s) {
            return (s.roles || []).indexOf('principal') > -1;
          })[0];
          if (m) {
            return startSession(t, 'principal').then(function () {
              var A = __P2.A;
              A.name = me.fullName;
              A.school = { n: m.name };
              A.newSchool = null;
              /* first sign-in after verification: offer Add Admin / Add Vice Principal, as designed */
              return { status: BR.leaders().length ? 'verified' : 'firstrun' };
            });
          }
          sess.me = { id: me.id, name: me.fullName, phone: me.phone };
          saveSess();
          return http('GET', '/me/school-verification-requests').then(function (r) {
            var q = (r.items || [])[0];
            if (!q) return null;
            return {
              status: q.status === 'pending' ? 'pending' : q.status,
              name: q.principalName,
              loc: __P2.A.loc,
              school: q.school ? { n: q.school.name } : null,
              newSchool: q.school
                ? null
                : { n: q.proposedName, addr: q.proposedAddress, pin: q.proposedPinCode },
              submitted: new Date(q.submittedAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
            };
          });
        });
      }
    }
  }
  /* "Pending verification": looks again every 20 s and when the app is opened again, and moves on
     as soon as the school is verified (no sign-out needed). */
  var pvTimer = null;
  function pvWaiting() {
    return !!(window.__P2 && __P2.A && __P2.A.scr === 'pending' && sess && sess.at && !sess.school);
  }
  function pvCheck() {
    if (!pvWaiting() || pvTimer === 'busy') return;
    pvTimer = 'busy';
    afterOtp({ accessToken: sess.at, refreshToken: sess.rt }).then(
      function (r) {
        pvTimer = null;
        if (r && r.status !== 'pending' && pvWaiting()) __P2.aPrincipalLogin(r);
      },
      function () {
        pvTimer = null;
      },
    );
  }
  var pvStarted = false;
  function pvStart() {
    if (pvStarted || typeof setInterval !== 'function') return;
    pvStarted = true;
    setInterval(function () {
      pvCheck();
      spCheck();
    }, 20000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        pvCheck();
        spCheck();
      }
    });
    window.addEventListener('focus', function () {
      pvCheck();
      spCheck();
    });
  }
  /* ---------- principal registration: the national UDISE school directory ----------
     "Where is your school?" takes State and District from the API and Taluka from the district's
     UDISE blocks. City and Village have no UDISE data, so they stay empty (disabled, with the
     design's own "Select … first" text). "Select your school" lists the first 50 schools of the
     place; typing 2+ letters or digits (3+ without state and district) searches the API after 300 ms. */
  /* Dev: localhost or a LAN address (the phone app in development). Timing logs only there. */
  var DEV =
    !!window.location && /^(localhost|127\.0\.0\.1|10\.|192\.168\.)/.test(window.location.hostname);
  var PAGE = 50;
  var STATES = null; // [{ stateCode, state }]
  var LISTS = {}; // API path -> loaded names (districts, blocks)
  var LOADING = {};
  var SCHOOLS = [];
  var FIRST = []; // the place's first page, shown again when the search box is too short
  var searchTimer = null;
  var searchSeq = 0;
  function dirMsg(e) {
    if (e && e.status === 429) return 'Too many searches. Wait a minute and try again.';
    return msg(e); // 400 query_too_broad carries a message written for people
  }
  function stateCode(loc) {
    var s = (STATES || []).find(function (x) {
      return x.state === loc.state;
    });
    return s ? s.stateCode : null;
  }
  function placePath(loc) {
    var code = stateCode(loc);
    return code == null ? null : '/school-directory/states/' + code + '/districts';
  }
  /* Names for one dropdown, or [] while they load (the select shows disabled, then redraws). */
  function names(path, redraw) {
    if (!path) return [];
    if (LISTS[path]) return LISTS[path];
    if (!LOADING[path]) {
      LOADING[path] = http('GET', path).then(
        function (r) {
          LISTS[path] = r.items || [];
          delete LOADING[path];
          redraw();
        },
        function (e) {
          delete LOADING[path];
          say(dirMsg(e));
        },
      );
    }
    return [];
  }
  BR.loadStates = function () {
    if (STATES) return Promise.resolve();
    return http('GET', '/school-directory/states').then(
      function (r) {
        STATES = r.items || [];
      },
      function (e) {
        throw dirMsg(e);
      },
    );
  };
  BR.locOpts = function (key, loc, redraw) {
    if (key === 'state') {
      if (!STATES) {
        BR.loadStates().then(redraw, say);
        /* The design's State select needs at least one option to draw. */
        return [loc.state || ''];
      }
      return STATES.map(function (s) {
        return s.state;
      });
    }
    if (key === 'district') return loc.state ? names(placePath(loc), redraw) : [];
    if (key === 'taluka' && loc.state && loc.district) {
      var p = placePath(loc);
      return names(p && p + '/' + encodeURIComponent(loc.district) + '/blocks', redraw);
    }
    return []; // city, village: not in UDISE
  };
  function schoolQuery(loc, q) {
    var qs = ['stateCode=' + stateCode(loc), 'district=' + encodeURIComponent(loc.district)];
    if (loc.taluka) qs.push('block=' + encodeURIComponent(loc.taluka));
    if (q) qs.push('q=' + encodeURIComponent(q));
    qs.push('limit=' + PAGE);
    return '/school-directory?' + qs.join('&');
  }
  function fetchSchools(loc, q) {
    var t0 = Date.now();
    return http('GET', schoolQuery(loc, q)).then(
      function (r) {
        if (DEV) console.log('[school-search] q=' + q + ' took ' + (Date.now() - t0) + ' ms');
        return (r.items || []).map(function (s) {
          /* Same-name schools differ by locality and PIN; city schools often have no block. */
          var place = s.village || s.block || s.district;
          return {
            base: s.name,
            n: s.name + (place ? ', ' + place : ''),
            /* The design adds " · UDISE <code>" after this. */
            b:
              (s.board || s.management || 'School directory') +
              (s.pincode != null ? ' · PIN ' + s.pincode : ''),
            u: s.udiseCode,
          };
        });
      },
      function (e) {
        if (DEV)
          console.log('[school-search] q=' + q + ' failed after ' + (Date.now() - t0) + ' ms');
        throw dirMsg(e);
      },
    );
  }
  BR.loadSchools = function (loc) {
    clearTimeout(searchTimer);
    searchSeq++;
    return fetchSchools(loc, '').then(function (list) {
      FIRST = SCHOOLS = list;
    });
  };
  /* Search box: 300 ms after the last key. Too short (the API's rule: letters and digits only,
     2 with state and district, else 3): the place's first page again.
     A slower, older answer never replaces a newer one. */
  BR.searchSchools = function (loc, text, done, failed) {
    clearTimeout(searchTimer);
    var seq = ++searchSeq;
    var q = String(text || '').trim();
    searchTimer = setTimeout(function () {
      var min = loc.state && loc.district ? 2 : 3;
      if (q.toLowerCase().replace(/[^a-z0-9]/g, '').length < min) {
        if (SCHOOLS !== FIRST) {
          SCHOOLS = FIRST;
          done();
        }
        return;
      }
      fetchSchools(loc, q).then(
        function (list) {
          if (seq !== searchSeq) return;
          SCHOOLS = list;
          done();
        },
        function (m) {
          if (seq === searchSeq) failed(m);
        },
      );
    }, 300);
  };
  BR.schoolList = function () {
    return SCHOOLS;
  };
  BR.submitRegistration = function (A) {
    /* A school picked from the list is a UDISE directory row (u = its UDISE code); the verifier
       creates or links the school on approval. "School not listed" sends the typed details. */
    var body = A.newSchool
      ? {
          principalName: A.name,
          proposedName: A.newSchool.n,
          proposedAddress: A.newSchool.addr,
          proposedPinCode: A.newSchool.pin,
        }
      : { principalName: A.name, udiseCode: A.school && A.school.u };
    return http('POST', '/me/school-verification-requests', body).then(
      function (q) {
        return new Date((q && q.submittedAt) || Date.now()).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      },
      function (e) {
        throw REG_MSG[e && e.code] || msg(e);
      },
    );
  };
  var REG_MSG = {
    already_registered:
      'This school is already registered on the app. Ask its principal or the school office for access.',
    request_pending: 'You already have a request waiting for verification.',
  };
  BR.signOut = function () {
    if (sess && sess.at) http('POST', '/auth/logout').catch(function () {});
    tempPw = null;
    if (window.__P2) {
      delete __P2.A.np;
      delete __P2.A.np2;
    }
    sess = null;
    saveSess();
  };
  /* Sign-out buttons: end the API session before the prototype shows the role screen. */
  document.addEventListener(
    'click',
    function (ev) {
      var b =
        ev.target &&
        ev.target.closest &&
        ev.target.closest('[data-act="signout"],[data-aact="signout"]');
      if (b) BR.signOut();
    },
    true,
  );

  /* ---------- school logo and default avatars (pilot 2026-12-15, live mode only) ----------
     The design draws its sample marks and initials; once signed in, the school's logo fills the
     header mark (.mono, .glogo.sch) and every initials circle (.ava) without a photo shows a
     vector avatar for the person's gender (unknown -> other). bridge-off.js has none of this, so
     the API-off proof still matches the design. */
  var AVA_SHIRT = {
    principal: '#8A2D43',
    vp: '#4B3FA0',
    admin: '#1E6B6B',
    teacher: '#1F3A5F',
    staff: '#9A6A1C',
    student: '#4B18AA',
  };
  /* female = long hair, male = short hair, other = soft rounded crop; the design's skin, hair and
     background colours (its avatar() for the signed-in person). */
  function avatarSvg(g, role, sz) {
    var f = g === 'female',
      m = g === 'male',
      skin = '#F2C4A0',
      hair = f ? '#4A2E22' : m ? '#2B2724' : '#5B3A29',
      shirt = AVA_SHIRT[role] || AVA_SHIRT.teacher;
    return (
      '<svg viewBox="0 0 64 64" width="' +
      sz +
      '" height="' +
      sz +
      '" aria-hidden="true" focusable="false">' +
      '<rect width="64" height="64" fill="#DCE6F2"/>' +
      (f ? '<path d="M13 40c0-17 8-28 19-28s19 11 19 28v24H13z" fill="' + hair + '"/>' : '') +
      '<path d="M10 64c0-11 10-18 22-18s22 7 22 18z" fill="' +
      shirt +
      '"/><path d="M27 41h10v7c0 3-10 3-10 0z" fill="#E3AE88"/>' +
      '<ellipse cx="32" cy="30" rx="11.5" ry="13" fill="' +
      skin +
      '"/><ellipse cx="20.5" cy="31" rx="2" ry="3" fill="' +
      skin +
      '"/><ellipse cx="43.5" cy="31" rx="2" ry="3" fill="' +
      skin +
      '"/>' +
      (f
        ? '<path d="M20 30c0-10 5-16 12-16s12 6 12 15c-6-1-10-4-12-8-2 5-7 8-12 9z" fill="' +
          hair +
          '"/>'
        : m
          ? '<path d="M20.5 29c-1-10 4-15.5 11.5-15.5S44.5 19 43.5 29c-1-4-2-6-3.5-7-3 2-10 2-16 0-1.5 1-2.5 3-3.5 7z" fill="' +
            hair +
            '"/>'
          : '<path d="M19.5 32c-1.5-12 4.5-19 12.5-19s14 7 12.5 19c-.8-4-2.4-7-4.5-8.5-4 3.5-11 4.5-17 1.5-1.6 1.5-2.8 4-3.5 7z" fill="' +
            hair +
            '"/>') +
      '<circle cx="27.5" cy="31" r="1.4" fill="#2B2724"/><circle cx="36.5" cy="31" r="1.4" fill="#2B2724"/>' +
      '<path d="M28.5 38.6c2 1.6 5 1.6 7 0" stroke="#B5603F" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M23.3 27.8c1.4-.9 3.1-1.1 4.7-.5M36 27.3c1.6-.6 3.3-.4 4.7.5" stroke="' +
      hair +
      '" stroke-width="' +
      (m ? 1.6 : 1.2) +
      '" fill="none" stroke-linecap="round"/></svg>'
    );
  }
  BR.avatarSvg = avatarSvg;
  /* full name -> [gender, role]; filled from the loaded students and staff */
  var WHO = {};
  var LOGO = null; /* blob: URL of the school logo, or null */
  function who(name, gender, role) {
    if (name) WHO[plainText(String(name)).trim()] = [gender || 'other', role];
  }
  var STAFF_ROLE = {
    teaching: 'teacher',
    non_teaching: 'staff',
    admin: 'admin',
    vice_principal: 'vp',
  };
  function knowPeople(R) {
    WHO = {};
    (R.students || []).forEach(function (x) {
      who(x.fullName, x.gender, 'student');
    });
    (R.staff || (R.dir && R.dir.items) || []).concat(R.wsAdmins || []).forEach(function (x) {
      who(x.fullName, x.gender, STAFF_ROLE[x.staffType] || 'staff');
    });
  }
  function myGender() {
    var me = WHO[(window.ROLES && ROLES[sess.role] && plainText(ROLES[sess.role].person)) || ''];
    return me ? me[0] : 'other';
  }
  function loadLogo(url) {
    if (LOGO) URL.revokeObjectURL(LOGO);
    LOGO = null;
    if (!url || !sess) return Promise.resolve();
    return fetch(plainText(url), { headers: { authorization: 'Bearer ' + sess.at } })
      .then(function (r) {
        return r.status === 200 ? r.blob() : null;
      })
      .then(function (b) {
        if (b) LOGO = URL.createObjectURL(b);
        if (hasPage) decorate();
      })
      .catch(function () {});
  }
  function decorate() {
    if (!sess) return;
    var root = document.body;
    root.querySelectorAll('.mono:not(.wm), .glogo.sch').forEach(function (el) {
      if (!LOGO || el.getAttribute('data-logo') === LOGO) return;
      el.setAttribute('data-logo', LOGO);
      el.style.background = '#fff center / contain no-repeat url("' + LOGO + '")';
      el.style.color = 'transparent';
    });
    root.querySelectorAll('.ava:not(.sq):not([data-av])').forEach(function (el) {
      var t = el.textContent.trim();
      if (!/^[A-Z]{1,3}$/.test(t)) return; /* only initials circles, never icons or photos */
      var row = el.parentElement,
        h = row && row.querySelector('h3, b'),
        p = WHO[h ? h.textContent.trim() : ''] || [
          'other',
          row && row.hasAttribute('data-sp') ? 'student' : 'teacher',
        ];
      el.setAttribute('data-av', '1');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = avatarSvg(p[0], p[1], '100%');
    });
    root.querySelectorAll('.ib[data-go="tab:more"]:not([data-av])').forEach(function (el) {
      if (!/^[A-Z]{1,3}$/.test(el.textContent.trim())) return;
      el.setAttribute('data-av', '1');
      el.innerHTML = avatarSvg(myGender(), sess.role, '100%');
    });
    root.querySelectorAll('.avt:not([data-av])').forEach(function (el) {
      el.setAttribute('data-av', '1');
      el.innerHTML = avatarSvg(myGender(), sess.role, parseInt(el.style.width, 10) || 24);
    });
  }
  if (hasPage) {
    var avs = document.createElement('style');
    avs.textContent =
      '.ava[data-av],.ib[data-av]{overflow:hidden;padding:0;line-height:0}.ava[data-av] svg,.ib[data-av] svg{display:block;width:100%;height:100%}';
    document.head.appendChild(avs);
    new MutationObserver(decorate).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  /* Branding -> "Replace logo" (the API lets the Principal and the Admin): PNG, JPEG or WEBP up to
     512 KB, sent as the raw request body. The design has a button (first half) and a label with a
     file input (Principal and VP half); both end here instead of the design's toast. */
  function pickLogo(file) {
    if (!file) return;
    if (['image/png', 'image/jpeg', 'image/webp'].indexOf(file.type) < 0)
      return say('Choose a PNG, JPEG or WEBP image');
    if (file.size > 512 * 1024) return say('The logo must be 512 KB or smaller');
    uploadLogo(file, false);
  }
  function isReplaceLogo(el) {
    return !!el && !!sess && el.textContent.trim() === 'Replace logo';
  }
  document.addEventListener(
    'click',
    function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest('button.inf');
      if (!isReplaceLogo(b)) return;
      ev.preventDefault();
      ev.stopPropagation();
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp';
      input.onchange = function () {
        pickLogo(input.files && input.files[0]);
      };
      input.click();
    },
    true,
  );
  document.addEventListener(
    'change',
    function (ev) {
      var t = ev.target;
      if (!t || t.type !== 'file' || !isReplaceLogo(t.closest && t.closest('label.inf'))) return;
      ev.stopPropagation();
      pickLogo(t.files && t.files[0]);
      t.value = '';
    },
    true,
  );
  function uploadLogo(file, retried) {
    return fetch('/v1' + sp('/logo'), {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + sess.at, 'content-type': file.type },
      body: file,
    })
      .then(function (r) {
        if (r.status === 401 && !retried)
          return refresh().then(function (ok) {
            return ok ? uploadLogo(file, true) : expired();
          });
        return r.json().then(function (j) {
          if (!r.ok) throw fail(r.status, j);
          return loadLogo(j.logoUrl).then(function () {
            say('Logo updated');
          });
        });
      })
      .catch(function (e) {
        say(msg(e));
      });
  }

  /* ---------- start-up ---------- */
  BR.boot = function (render) {
    __P2.AS.setpw = setPwView;
    __P2.AS.spend = staffPendingView;
    BR._render2 = render;
    apPoll();
    pvStart();
    /* Reopened while waiting for verification: back to that step (a temporary password not yet
       replaced is not kept, so that one signs in again). */
    if (sess && sess.pending) {
      if (sess.mustChange) {
        sess = null;
        saveSess();
      } else {
        S.role = null;
        S.stack = [];
        render();
        showStaffPending();
        spCheck();
        return;
      }
    }
    var first = function () {
      try {
        render();
      } catch (e) {
        S.stack = [];
        S.tab = 'home';
        S.seg = {};
        render();
      }
    };
    var reopened = false;
    if (!S.role && sess && sess.role && sess.rt && ROLE_KEY[sess.role]) {
      /* Signed in but the page's own place was lost (the app was closed): open the role's home,
         or, for an Admin whose academic setup is pending, the setup, as signing in does. */
      reopened = true;
      S.role = sess.role;
      S.tab = 'home';
      S.stack = [];
      S.seg = {};
    }
    if (!S.role) return first();
    if (!sess || sess.role !== S.role) {
      S.role = null;
      S.stack = [];
      sess = null;
      saveSess();
      history.replaceState(null, '', '#role');
      return first();
    }
    var app = document.getElementById('app');
    app.style.visibility = 'hidden';
    (sess.me ? Promise.resolve() : loadMe(sess.role))
      .then(function () {
        return BR.hydrate();
      })
      .then(
        function () {
          if (S.role === 'admin') {
            admMode(false);
            if (reopened) fsAfterLogin('admin');
          }
          app.style.visibility = '';
          first();
        },
        function (e) {
          /* The server refused the session: sign in again. No connection or a server error (the API
             restarting answers 502 through serve.mjs): keep the saved session for the next try, and
             show the sign-in screens meanwhile. */
          app.style.visibility = '';
          S.role = null;
          S.stack = [];
          if (refused(e)) {
            sess = null;
            saveSess();
          } else {
            say(msg(e));
          }
          history.replaceState(null, '', '#role');
          first();
        },
      );
  };
  /* Admin: there is one school, the one loaded from the API; setup is pending until it has classes. */
  BR.admMode = function () {
    window.ADM_FRESH = false;
  };

  /* ---------- loading the school ---------- */
  var IDS = { cls: {}, clsOf: {}, sec: {}, secOf: {}, subj: {}, desig: {}, year: null };
  BR.ids = IDS;
  BR.hydrate = function () {
    var R = {};
    var get = function (k, p, fb) {
      return http('GET', p).then(
        function (v) {
          R[k] = v;
        },
        function (e) {
          if (fb !== undefined) R[k] = fb;
          else throw e;
        },
      );
    };
    return Promise.all([
      get('school', sp('')),
      get('years', sp('/academic-years'), { items: [] }),
      get('classes', sp('/classes'), { items: [] }),
      get('subjects', sp('/subjects'), { items: [] }),
      get('profile', sp('/profile'), null),
      get('mediums', sp('/mediums'), { items: [] }),
      get('me', sp('/staff/me'), { staff: null }),
      can('staff.read')
        ? all(sp('/staff')).then(function (v) {
            R.staff = v;
          })
        : get('dir', sp('/staff-directory'), { items: [] }),
      can('staff.read') ? get('desig', sp('/staff-designations'), { items: [] }) : null,
      can('students.read')
        ? all(sp('/students')).then(function (v) {
            R.students = v;
          })
        : null,
      sess.role === 'principal' ? loadWorkspaceAdmins(R) : null,
      apFetch().then(
        function (v) {
          R.appr = v;
        },
        function () {
          R.appr = null;
        },
      ),
    ])
      .then(function () {
        var ys = R.years.items || [];
        R.year =
          ys.filter(function (y) {
            return y.status === 'active';
          })[0] ||
          ys[0] ||
          null;
        if (!R.year) {
          R.sections = [];
          R.csub = {};
          R.syllabi = [];
          return;
        }
        var jobs = [
          http('GET', sp('/syllabi?academicYearId=' + R.year.id)).then(
            function (v) {
              R.syllabi = v.items || [];
            },
            function () {
              R.syllabi = [];
            },
          ),
          http('GET', sp('/sections?academicYearId=' + R.year.id)).then(function (v) {
            R.sections = v.items || [];
          }),
          http('GET', sp('/academic-years/' + R.year.id + '/timings')).then(
            function (v) {
              R.timings = v;
            },
            function () {
              R.timings = null;
            },
          ),
        ];
        R.csub = {};
        (R.classes.items || []).forEach(function (c) {
          jobs.push(
            http('GET', sp('/classes/' + c.id + '/subjects')).then(
              function (v) {
                R.csub[c.id] = v.items || [];
              },
              function () {
                R.csub[c.id] = [];
              },
            ),
          );
        });
        return Promise.all(jobs);
      })
      .then(function () {
        apply(R);
        return Promise.all([BR.ncLoad(), lvBoot(R)]);
      });
  };

  function apply(R) {
    var P2 = window.__P2,
      me = sess.me,
      myStaff = R.me && R.me.staff;
    /* school, in both halves of the prototype */
    [window.SCHOOL, P2 && P2.SCHOOL].forEach(function (s) {
      if (!s) return;
      s.name = R.school.name;
      s.mono = initials(R.school.name);
      s.code = String(R.school.code || '').toUpperCase();
      s.year = R.year ? R.year.name : '';
      s.date = today();
      s.city = '';
    });
    knowPeople(R);
    loadLogo(R.school.logoUrl);
    /* the signed-in person */
    var name = (myStaff && myStaff.fullName) || me.name || ROLE_NAME[sess.role];
    who(name, myStaff && myStaff.gender, sess.role);
    [window.ROLES, P2 && P2.ROLES].forEach(function (RO) {
      if (!RO || !RO[sess.role]) return;
      var r = RO[sess.role];
      r.person = name;
      r.short = shortName(name);
      r.init = initials(name);
      if (sess.role === 'teacher') r.console = 'Teacher';
      if (sess.role === 'staff')
        r.console =
          (myStaff && myStaff.designation && myStaff.designation.name) || 'Non-teaching staff';
    });

    /* academic year and timings */
    IDS.year = R.year ? R.year.id : null;
    IDS.yearName = R.year ? R.year.name : null;
    if (R.year) {
      SETUP.start = R.year.startsOn;
      SETUP.end = R.year.endsOn;
    } else {
      SETUP.start = '';
      SETUP.end = '';
    }
    if (R.timings) {
      var on = {};
      DAY3.forEach(function (d, i) {
        on[d] = R.timings.workingDays.indexOf(i + 1) > -1 ? 1 : 0;
      });
      SETUP.days = on;
      SETUP.from = R.timings.dayStart;
      SETUP.to = R.timings.dayEnd;
      SETUP.tim = null;
      timInit();
    }

    /* classes, sections and subjects */
    CLS12.length = 0;
    [CNAME, CPOS, SECX, CSUBJ, CSUBJS, SUBJ_NEW, SECCAP].forEach(function (o) {
      objSet(o);
    });
    XSTR.length = 0;
    IDS.cls = {};
    IDS.clsOf = {};
    IDS.sec = {};
    IDS.secOf = {};
    IDS.subj = {};
    (R.subjects.items || []).forEach(function (s) {
      IDS.subj[s.name] = s.id;
    });
    var used = {},
      next = 13;
    (R.classes.items || [])
      .filter(function (c) {
        return c.status === 'active';
      })
      .sort(function (a, b) {
        return a.displayOrder - b.displayOrder;
      })
      .forEach(function (c) {
        var id = c.grade >= 1 && c.grade <= 12 && !used[c.grade] ? c.grade : next++;
        used[id] = 1;
        if (c.name !== 'Class ' + id) CNAME[id] = c.name;
        if (id > 12) CPOS[id] = c.grade < 1 ? 'start' : 'end';
        CLS12.push(id);
        IDS.cls[id] = c.id;
        IDS.clsOf[c.id] = id;
        SECX[id] = (R.sections || [])
          .filter(function (s) {
            return s.classId === c.id && s.status === 'active';
          })
          .sort(function (a, b) {
            return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
          })
          .map(function (s) {
            IDS.sec[id + '|' + s.name] = s.id;
            IDS.secOf[s.id] = [id, s.name];
            if (s.capacity != null) SECCAP[id + '|' + s.name] = s.capacity;
            return s.name;
          });
        CSUBJ[id] = (R.csub[c.id] || []).map(function (s) {
          return s.name;
        });
        var sts = streamsOf(id);
        if (sts.length) {
          CSUBJS[id] = {};
          sts.forEach(function (st) {
            CSUBJS[id][st] = CSUBJ[id].slice();
          });
        }
      });
    SUBJ.length = 0;
    (R.subjects.items || [])
      .filter(function (s) {
        return s.status === 'active';
      })
      .forEach(function (s) {
        SUBJ.push(s.name);
      });
    SUBJ_CUSTOM.length = 0;
    SUBJ.forEach(function (s) {
      if (
        SUB_GEN.indexOf(s) < 0 &&
        !Object.keys(SUB_STR).some(function (k) {
          return SUB_STR[k].indexOf(s) > -1;
        })
      )
        SUBJ_CUSTOM.push(s);
    });

    sylApply(R);

    /* students */
    window.STU = (R.students || []).map(function (x, i) {
      var en = x.enrollment,
        at = en && IDS.secOf[en.sectionId];
      return {
        i: i,
        id: x.id,
        u: x.username,
        n: x.fullName,
        g: x.gender === 'female',
        gd: x.gender,
        c: at ? at[0] : 0,
        s: at ? at[1] : '',
        k: (en && en.rollNumber) || 0,
        adm: x.admissionNumber,
        yr: SCHOOL.year,
        off: x.status === 'inactive' || x.status === 'transferred',
        st: x.status,
      };
    });

    /* staff: teaching, non-teaching, admins and vice principals */
    var staff = R.staff || (R.dir && R.dir.items) || [];
    var desig = (R.desig && R.desig.items) || [];
    IDS.desig = {};
    NS_DEPT.length = 0;
    NGR.length = 0;
    desig
      .filter(function (d) {
        return d.status === 'active';
      })
      .forEach(function (d) {
        IDS.desig[d.name] = d.id;
        NS_DEPT.push(d.name);
        NGR.push([d.name, 0, d.name]);
      });
    window.TCH = staff
      .filter(function (x) {
        return x.staffType === 'teaching';
      })
      .map(function (x, i) {
        return {
          i: i,
          id: x.id,
          u: x.username,
          n: x.fullName,
          sub: '',
          subs: [],
          lv: null,
          exp: yrsSince(x.joiningDate),
          p: true,
          ct: null,
          g: gIn(x.gender),
          off: x.status === 'inactive',
        };
      });
    window.NON = staff
      .filter(function (x) {
        return x.staffType === 'non_teaching';
      })
      .map(function (x, i) {
        var dn = (x.designation && (x.designation.name || x.designation)) || '';
        var gi = NS_DEPT.indexOf(dn);
        if (gi < 0) {
          NS_DEPT.push(dn || 'Other');
          NGR.push([dn || 'Other', 0, dn || 'Staff']);
          gi = NS_DEPT.length - 1;
        }
        return {
          i: i,
          id: x.id,
          u: x.username,
          n: x.fullName,
          gi: gi,
          role: NGR[gi][2],
          p: true,
          g: gIn(x.gender),
          off: x.status === 'inactive',
        };
      });
    NGR.forEach(function (r, gi) {
      r[1] = NON.filter(function (x) {
        return x.gi === gi;
      }).length;
    });
    var lead = staff
      .filter(function (x) {
        return x.staffType === 'admin' || x.staffType === 'vice_principal';
      })
      .concat(R.wsAdmins || []);
    ADM.length = 0;
    lead.forEach(function (x) {
      ADM.push({
        n: x.fullName,
        d: x.staffType === 'admin' ? 'Admin' : 'Vice Principal',
        u: x.username,
        id: x.id,
        sc: x.sc,
      });
    });
    if (P2) {
      P2.ADM.length = 0;
      lead.forEach(function (x) {
        P2.ADM.push({
          id: x.id,
          n: x.fullName,
          role: x.staffType === 'admin' ? 'Admin' : 'Vice Principal',
          u: x.username,
          g: gIn(x.gender),
          st: x.status === 'active' ? 'Active' : 'Deactivated',
          last: '',
          sc: x.sc,
        });
      });
    }

    /* setup checklist: done once the school has an academic year and classes */
    var done = !!R.year && CLS12.length > 0;
    /* An Admin's setup that the Principal has not decided yet: it is not asked for again */
    var waiting =
      !done &&
      sess.role === 'admin' &&
      !!R.appr &&
      R.appr.mine.some(function (x) {
        return x.status === 'pending' && (x.type === 'setup_change' || x.type === 'academic_year');
      });
    window.FS = waiting
      ? { pending: false, waiting: true, year: true, days: true, cls: true, onb: true }
      : done
        ? { pending: false, year: true, days: true, cls: true, onb: true }
        : {
            pending: true,
            prof: !!PROF.board && MEDS.length > 0,
            year: !!R.year,
            days: !!R.timings,
            cls: CLS12.length > 0,
          };
    window.ADM_FRESH = false;

    /* approvals come from the API (slice 3 rest): never the prototype's sample requests */
    APPROVALS.length = 0;
    apHook();
    if (R.appr) apMerge(R.appr.mine, R.appr.queue);
  }
  /* Exam timetable: a saved form (S.exF: name, class, section, rows of [subject, date, time]) becomes
     an exam in the prototype's EXAMS list, so it shows under Upcoming and opens in its detail page.
     Exams have no API yet; this keeps the list in the app until that slice is built. */
  function minutesOf(t, suffix) {
    var m = String(t).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!m) return null;
    var h = +m[1] % 12;
    if ((m[3] || suffix || '').toUpperCase() === 'PM') h += 12;
    return h * 60 + +m[2];
  }
  function examHours(tm) {
    var parts = String(tm).split('–');
    if (parts.length !== 2) return '';
    var endSuffix = (parts[1].match(/AM|PM/i) || [''])[0];
    var e = minutesOf(parts[1]);
    var s = minutesOf(parts[0], /AM|PM/i.test(parts[0]) ? '' : endSuffix);
    if (s != null && e != null && s > e) s = minutesOf(parts[0], 'AM');
    if (s == null || e == null || e <= s) return '';
    var h = (e - s) / 60;
    return (Math.round(h * 10) / 10).toString() + (h === 1 ? ' hr' : ' hrs');
  }
  BR.addExam = function (F) {
    var rows = F.rows.slice().sort(function (x, y) {
      return x[1] < y[1] ? -1 : 1;
    });
    var tm = rows[0][2];
    var unit = /unit|test/i.test(F.n) && !/term|annual|yearly/i.test(F.n);
    window.EXAMS.push({
      id: 'x' + Date.now(),
      n: F.n,
      ic: unit ? 'doc' : 'pen',
      col: unit ? '--c2' : '--c1',
      cl: F.c + ' · ' + (F.s === 'All Sections' ? 'All Sections' : 'Section ' + F.s),
      from: rows[0][1],
      to: rows[rows.length - 1][1],
      tm: tm,
      hr: examHours(tm) || '—',
      mk: unit ? 50 : 100,
      pp: rows.map(function (r) {
        return [r[1], r[0]];
      }),
    });
  };
  BR.leaders = function () {
    return (window.__P2 && __P2.ADM) || [];
  };

  /* ---------- part 1 actions: Admin, Teaching and Non-teaching staff ---------- */
  var $ = function (s) {
    return document.querySelector(s);
  };
  function val(id) {
    var e = $('#' + id);
    return e ? String(e.value || '').trim() : '';
  }
  function nextAdm() {
    var y = String(SCHOOL.year || new Date().getFullYear()).slice(0, 4),
      n = 0;
    STU.forEach(function (x) {
      var m = /^ADM\/(\d{4})\/(\d+)$/.exec(x.adm || '');
      if (m && m[1] === y) n = Math.max(n, +m[2]);
    });
    return function (k) {
      return 'ADM/' + y + '/' + String(n + 1 + k).padStart(4, '0');
    };
  }
  /* "Role, department" in the prototype; the API has one designation, so it is named once. */
  function jobOf(gi) {
    return NGR[gi][2] === NS_DEPT[gi] ? NS_DEPT[gi] : NGR[gi][2] + ', ' + NS_DEPT[gi];
  }

  function run(p, ok) {
    busy(true);
    return p.then(
      function (r) {
        busy(false);
        return ok(r);
      },
      function (e) {
        busy(false);
        say(msg(e));
      },
    );
  }

  /* ---------- Notices and the school calendar (slice 5b) ----------
     Notices: GET /notices (current; scheduled and expired too for people who publish). The Admin's
     School Notice screen (SNOT), the Principal and Vice Principal's Notices (NOTICES, part 2) and
     the dashboards' NOTICES (part 1) are filled from it. Calendar: GET /calendar-events from the first
     of this month for a year; holidays fill the Admin's HOL list (requests still waiting for approval
     stay as the prototype keeps them), events and holidays mark the calendar month. */
  var NT = { cur: [], sch: [], exp: [] },
    CAL = [];
  var NT_AU = {
    all: ['Everyone', 'All'],
    students: ['All Students', 'Students'],
    staff: ['All Staff', 'Staff'],
    teaching_staff: ['Teaching Staff', 'Teachers'],
    non_teaching_staff: ['Non-Teaching Staff', 'Non-teaching staff'],
    sections: ['Selected classes', 'Selected classes'],
  };
  var HOL_KIND = {
    public_holiday: 'Public holiday',
    school_holiday: 'School holiday',
    vacation: 'Vacation',
    exam_break: 'Exam break',
  };
  var HOL_AUD = { whole_school: 'Whole school', students: 'Students only', staff: 'Staff only' };
  function isoPlus(iso, n) {
    return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  }
  function dmy(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    return d.getDate() + ' ' + MONTH[d.getMonth()].slice(0, 3);
  }
  BR.isoToday = function () {
    return atToday();
  };
  function ncFill() {
    var t = atToday();
    var snot = window.SNOT;
    if (snot) {
      snot.length = 0;
      NT.sch.concat(NT.cur).forEach(function (n) {
        snot.push({
          id: n.id,
          t: n.title,
          d: n.body || '',
          f: '',
          sz: '',
          au: NT_AU[n.audience][0],
          pd: n.publishOn,
          ed: n.expiresOn || '',
        });
      });
    }
    [window.NOTICES, window.__P2 && __P2.NOTICES].forEach(function (L) {
      if (!L) return;
      L.length = 0;
      NT.cur.forEach(function (n) {
        L.push({
          id: n.id,
          t: n.title,
          a: NT_AU[n.audience][1],
          w: n.publishOn === t ? 'Today' : dmy(n.publishOn),
          imp: n.important ? 1 : 0,
        });
      });
    });
    var hol = window.HOL;
    if (hol) {
      var keep = hol.filter(function (h) {
        return !h.id && h.pend;
      });
      hol.length = 0;
      CAL.forEach(function (e) {
        if (!e.holiday || e.status !== 'active') return;
        hol.push({
          id: e.id,
          n: e.name,
          t: HOL_KIND[e.kind],
          a: HOL_AUD[e.audience],
          f: e.startsOn,
          to: e.kind === 'vacation' || e.kind === 'exam_break' ? e.endsOn : '',
          ds: e.description || '',
        });
      });
      keep.forEach(function (h) {
        hol.push(h);
      });
    }
  }
  function listOf(path) {
    return http('GET', sp(path)).then(
      function (r) {
        return r.items || [];
      },
      function () {
        return [];
      },
    );
  }
  BR.ncLoad = function () {
    if (!sess || !sess.school) return Promise.resolve();
    var pub = can('notices.publish'),
      from = atToday().slice(0, 8) + '01';
    return Promise.all([
      can('notices.read') ? listOf('/notices') : [],
      pub ? listOf('/notices?state=scheduled') : [],
      pub ? listOf('/notices?state=expired') : [],
      can('calendar.read')
        ? listOf('/calendar-events?from=' + from + '&to=' + isoPlus(from, 390))
        : [],
    ]).then(function (v) {
      NT = { cur: v[0], sch: v[1], exp: v[2] };
      CAL = v[3];
      ncFill();
    });
  };
  function ncRedraw() {
    if ((S.role === 'principal' || S.role === 'vp') && BR._render2) BR._render2(true);
    else render(true);
  }
  function ncFail(e) {
    busy(false);
    say(msg(e));
  }
  /* Principal / Vice Principal: Expired notices under the Notices list (in place of the sample). */
  BR.ntExp = function (h) {
    return function () {
      if (!NT.exp.length)
        return '<div class="card"><div class="empty">No expired notices.</div></div>';
      return h.card(
        NT.exp.map(function (n) {
          return h.row({ t: h.esc(n.title), d: NT_AU[n.audience][1], end: h.st('', 'Expired') });
        }),
      );
    };
  };
  /* Teacher and non-teaching staff: the notices meant for them, on their Home (user's request
     2026-12-07; the design has no notice screen for these roles). Read only, in the design's own
     section, card and row. */
  BR.ntHome = function (h) {
    var t = atToday();
    return (
      h.sec('Notices') +
      (NT.cur.length
        ? h.card(
            NT.cur.map(function (n) {
              return h.row({
                ico: 'bell',
                t: '<span style="overflow-wrap:anywhere">' + h.esc(n.title) + '</span>',
                d:
                  (n.body
                    ? '<span style="overflow-wrap:anywhere">' + h.esc(n.body) + '</span><br>'
                    : '') +
                  (n.publishOn === t ? 'Today' : dmy(n.publishOn)) +
                  (n.important ? ' · <span class="bad">Important</span>' : ''),
              });
            }),
          )
        : '<div class="card"><div class="empty">No notices right now.</div></div>')
    );
  };
  /* Admin School Notice: Send / Schedule (new) or save (edit), after the prototype's own checks. */
  var AU_KEY = {};
  Object.keys(NT_AU).forEach(function (k) {
    AU_KEY[NT_AU[k][0]] = k;
  });
  BR.snSave = function (H, rec) {
    var old = H.i === '' ? null : window.SNOT[H.i],
      body = {
        title: rec.t,
        body: rec.d,
        audience: AU_KEY[rec.au] || 'all',
        publishOn: rec.pd,
        expiresOn: rec.ed || null,
      };
    busy(true);
    (old && old.id
      ? http('PATCH', sp('/notices/' + old.id), body)
      : http('POST', sp('/notices'), body)
    ).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        S.snF = null;
        toast(
          rec.pd > atToday()
            ? 'Notice scheduled for ' + snDate(rec.pd) + ' · ' + rec.au
            : (old ? 'Notice updated for ' : 'Notice sent to ') + rec.au,
        );
        act('back');
      });
    }, ncFail);
  };
  function snDel(a) {
    var dp = a.slice(6).split('|'),
      n = window.SNOT[+dp[0]];
    if (!n || !n.id) return false;
    busy(true);
    http('POST', sp('/notices/' + n.id + '/withdraw')).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        if (dp[1] === 'back') {
          S.snF = null;
          S.stack.pop();
        }
        render(true);
        toast('Notice deleted: ' + n.t);
      });
    }, ncFail);
    return true;
  }
  /* Principal / Vice Principal: New notice (title, message, audience chip, dates, important). */
  var CHIP_AU = { All: 'all', Students: 'students', Teachers: 'teaching_staff' };
  function ntPublish() {
    var nt = $('#nt'),
      v = nt ? nt.value.trim() : '';
    if (!v) return false;
    var chip = document.querySelector('#main [data-noop].on'),
      au = CHIP_AU[chip ? chip.dataset.noop : 'All'];
    if (!au) {
      say('Choosing classes is not available yet. Send to All, Students or Teachers.');
      return true;
    }
    var ta = document.querySelector('#main textarea'),
      ds = document.querySelectorAll('#main input[type=date]'),
      body = { title: v, audience: au, important: !!document.querySelector('#main .tg.on') };
    if (ta && ta.value.trim()) body.body = ta.value.trim();
    if (ds[0] && ds[0].value) body.publishOn = ds[0].value;
    if (ds[1] && ds[1].value) body.expiresOn = ds[1].value;
    busy(true);
    http('POST', sp('/notices'), body).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        S.stack.pop();
        ncRedraw();
        say(body.publishOn > atToday() ? 'Notice scheduled' : 'Notice published');
      });
    }, ncFail);
    return true;
  }
  function ntRemove(id) {
    busy(true);
    http('POST', sp('/notices/' + id + '/withdraw')).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        __P2.closeSheet();
        ncRedraw();
        say('Notice removed');
      });
    }, ncFail);
    return true;
  }
  /* Admin: removing an approved holiday cancels it on the calendar (kept in the record). */
  function holRemove(a) {
    var dk = a.slice(5).split(':'),
      h = (window.HOL || [])[+dk[1]];
    if (!h || !h.id) return false;
    busy(true);
    http('POST', sp('/calendar-events/' + h.id + '/cancel')).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        closeSheet();
        S.stack.pop();
        render();
        toast(h.n + ' removed');
      });
    }, ncFail);
    return true;
  }
  /* Calendar: Add event (name, date, who it is for). */
  var EV_AU = { 'All students': 'students', Teachers: 'staff' };
  function evSave() {
    var et = $('#evt'),
      v = et ? et.value.trim() : '';
    if (!v) return false;
    var box = et.parentElement,
      dt = box.querySelector('input[type=date]'),
      sl = box.querySelector('select'),
      au = EV_AU[sl ? sl.value : 'All students'];
    if (!au) {
      say('Choosing classes is not available yet. Pick All students or Teachers.');
      return true;
    }
    busy(true);
    http('POST', sp('/calendar-events'), {
      name: v,
      startsOn: dt && dt.value ? dt.value : atToday(),
      audience: au,
    }).then(function () {
      return BR.ncLoad().then(function () {
        busy(false);
        if (window.__P2 && (S.role === 'principal' || S.role === 'vp')) __P2.closeSheet();
        else closeSheet();
        ncRedraw();
        say('Event added: ' + v);
      });
    }, ncFail);
    return true;
  }

  /* School calendar (Principal, Vice Principal, Admin): the current month with today marked, in the
     design's own grid. Holidays (and Sundays) are red, days with events are shaded, and the month's
     events and holidays are listed. h holds the design's helpers of the calling part (isheet exists
     only in part 2, where days and Add event open sheets). */
  BR.calendar = function (h) {
    var now = new Date(),
      y = now.getFullYear(),
      mo = now.getMonth(),
      n = new Date(y, mo + 1, 0).getDate(),
      lead = (new Date(y, mo, 1).getDay() + 6) % 7,
      mon = MONTH[mo] + ' ' + y,
      pre = y + '-' + String(mo + 1).padStart(2, '0') + '-',
      esc = h.esc || String,
      c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (d) {
          return '<div class="h">' + d + '</div>';
        })
        .join('');
    var live = CAL.filter(function (e) {
      return e.status === 'active';
    });
    for (var i = 0; i < lead; i++) c += '<div></div>';
    for (var d = 1; d <= n; d++) {
      var iso = pre + String(d).padStart(2, '0'),
        es = live.filter(function (e) {
          return e.startsOn <= iso && iso <= e.endsOn;
        }),
        hol = es.filter(function (e) {
          return e.holiday;
        }),
        ev = es.filter(function (e) {
          return !e.holiday;
        }),
        sun = (lead + d - 1) % 7 === 6;
      var cls =
        'd' +
        (ev.length ? ' ev' : '') +
        (d === now.getDate() ? ' today' : '') +
        (sun || hol.length ? ' hol' : '');
      if (h.isheet) {
        var s = h.isheet(
          d + ' ' + mon,
          hol.length ? esc(hol[0].name) : sun ? 'Sunday' : '',
          {
            Events: ev.length
              ? ev
                  .map(function (e) {
                    return esc(e.name);
                  })
                  .join(', ')
              : 'None',
          },
          '<button class="bt ol" data-act="close">Close</button>' +
            (can('calendar.manage')
              ? '<button class="bt" data-act="addEv">Add event</button>'
              : ''),
        );
        c +=
          '<button class="' +
          cls +
          '" data-act="is:' +
          s +
          '" aria-label="' +
          d +
          ' ' +
          MONTH[mo] +
          '">' +
          d +
          '</button>';
      } else c += '<div class="' + cls + '">' + d + '</div>';
    }
    var rows = live
      .filter(function (e) {
        return e.startsOn <= pre + '31' && e.endsOn >= pre + '01';
      })
      .map(function (e) {
        var when =
          e.startsOn === e.endsOn ? dmy(e.startsOn) : dmy(e.startsOn) + ' – ' + dmy(e.endsOn);
        return h.row({
          ico: e.holiday ? 'cal' : 'flag',
          t: esc(e.name),
          d: when + (e.description ? ', ' + esc(e.description) : ''),
          end: h.st(
            e.holiday ? 'no' : 'info',
            e.holiday ? 'Holiday' : HOL_AUD[e.audience].replace(' only', ''),
          ),
        });
      });
    return {
      title: mon,
      sub: 'School calendar',
      body:
        '<div class="card"><div class="cal">' +
        c +
        '</div></div><p class="note">Shaded days have events. Sundays and holidays are in red.</p>' +
        h.sec('Events this month') +
        '<div class="card">' +
        (rows.length ? rows.join('') : '<div class="empty">No events this month.</div>') +
        '</div>' +
        (can('calendar.manage')
          ? '<button class="bt ol w"' +
            (h.isheet ? ' data-act="addEv"' : '') +
            '>' +
            h.ic('plus', 's') +
            'Add event</button>'
          : ''),
    };
  };

  /* Staff leave (Principal, Vice Principal): the school's staff_leave requests from the API (APPROVALS,
     tag Leave) instead of the prototype's sample people. Each pending request shows Reject and Approve
     under it, as in the Approval Center list, and again in its details sheet: Approve asks to confirm,
     Reject opens the request, where a reason is required. The server decides; a member's own request
     (the VP's own leave goes to the Principal) shows no buttons. */
  /* ---------- Teaching staff attendance (live) ----------
     Daily: the section's class teacher. Period: the subject teacher picks the period and subject,
     then either "Mark same attendance as class teacher" (one copy of the daily sheet, editable
     afterwards) or "Take attendance". Marks live in S.att by roster index, so the design's own
     tap handler and tally work unchanged. */
  var AT = { mine: null, sec: null, reg: null, period: 1, subject: null, own: false, key: '' };
  var AT_PERIODS = 8;
  function atSection() {
    return (AT.mine || []).filter(function (x) {
      return x.sectionId === AT.sec;
    })[0];
  }
  function atLabel(x) {
    return x ? String(x.className || '').replace(/^Class\s+/i, '') + '-' + x.sectionName : '';
  }
  function atToday() {
    var d = new Date(Date.now() + 330 * 60000);
    return d.toISOString().slice(0, 10);
  }
  function atLoad() {
    AT.busy = true;
    var p = AT.mine
      ? Promise.resolve(AT.mine)
      : http('GET', sp('/attendance/mine')).then(function (r) {
          AT.mine = r.items || [];
          var ct = AT.mine.filter(function (x) {
            return x.classTeacher;
          })[0];
          AT.sec = (ct || AT.mine[0] || {}).sectionId || null;
          if (!ct) S.attMode = 'period';
          return AT.mine;
        });
    return p
      .then(function () {
        if (!AT.sec) return null;
        return http('GET', sp('/attendance/registers?sectionId=' + AT.sec + '&date=' + atToday()));
      })
      .then(
        function (r) {
          AT.reg = r;
          AT.key = '';
          AT.err = null;
        },
        function (e) {
          AT.err = msg(e);
        },
      )
      .then(function () {
        AT.busy = false;
        render(true);
      });
  }
  function atSheetOf() {
    if (!AT.reg) return null;
    if (S.attMode === 'daily') return AT.reg.daily;
    return (
      AT.reg.periods.filter(function (p) {
        return p.periodNo === AT.period;
      })[0] || null
    );
  }
  /* Fill S.att from the saved sheet (or everyone present) when the shown sheet changes. */
  function atSync() {
    var key = [AT.sec, S.attMode, AT.period, AT.subject, AT.reg && AT.reg.date].join('|');
    if (key === AT.key) return;
    AT.key = key;
    AT.own = false;
    var saved = atSheetOf(),
      by = {};
    (saved ? saved.marks : []).forEach(function (m) {
      by[m.studentId] = m.status === 'absent' ? 'A' : 'P';
    });
    S.att = {};
    (AT.reg ? AT.reg.roster : []).forEach(function (st, i) {
      S.att[i] = by[st.studentId] || 'P';
    });
  }
  BR.att = function (h) {
    var esc = h.esc;
    atViews(h);
    if (!AT.mine && !AT.busy && !AT.err) atLoad();
    if (AT.err)
      return {
        title: 'Attendance',
        body:
          '<p class="note">' +
          esc(AT.err) +
          '</p><div class="btns"><button class="bt ol" data-act="atReload">Try again</button></div>',
      };
    if (!AT.reg)
      return {
        title: 'Attendance',
        body:
          '<p class="note">' +
          (AT.mine && !AT.mine.length
            ? 'You are not a class teacher or subject teacher of any section yet. Ask your school admin to assign you.'
            : 'Loading attendance…') +
          '</p>',
      };
    var x = atSection(),
      lbl = atLabel(x),
      subs = (x && x.subjects) || [];
    if (
      !AT.subject ||
      !subs.some(function (s) {
        return s.id === AT.subject;
      })
    )
      AT.subject = subs.length ? subs[0].id : null;
    atSync();
    var roster = AT.reg.roster,
      saved = atSheetOf(),
      tabs = [];
    if (x && x.classTeacher) tabs.push(['daily', 'Today']);
    if (subs.length) tabs.push(['period', 'Period attendance']);
    tabs.push(['month', 'History']);
    if (
      !tabs.some(function (t) {
        return t[0] === S.attMode;
      })
    )
      S.attMode = tabs.length ? tabs[0][0] : 'daily';
    var body =
      (AT.mine.length > 1
        ? h.chips(
            AT.mine.map(function (m) {
              return ['atSec:' + m.sectionId, atLabel(m)];
            }),
            'atSec:' + AT.sec,
            'act',
          )
        : '') +
      /* Today / History as pills, like the Select / Present all / Absent all row below. */
      (tabs.length > 1
        ? '<div class="apf" role="tablist">' +
          tabs
            .map(function (t) {
              var on = t[0] === S.attMode;
              return (
                '<button role="tab" data-am="' +
                t[0] +
                '"' +
                (on ? ' class="on" aria-selected="true"' : ' aria-selected="false"') +
                '>' +
                t[1] +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '');
    if (S.attMode === 'month') return atMonths(h, body, lbl);
    var showGrid = true;
    if (S.attMode === 'period') {
      var pc = [];
      for (var n = 1; n <= AT_PERIODS; n++) pc.push(['atP:' + n, 'P' + n]);
      body +=
        '<p class="lbl" style="margin:6px 2px 6px">Period</p>' +
        h.chips(pc, 'atP:' + AT.period, 'act') +
        (subs.length > 1
          ? '<p class="lbl" style="margin:6px 2px 6px">Subject</p>' +
            h.chips(
              subs.map(function (s) {
                return ['atS:' + s.id, esc(s.name || 'Subject')];
              }),
              'atS:' + AT.subject,
              'act',
            )
          : '');
      var other = saved && saved.subject && saved.subject.id !== AT.subject;
      if (other) {
        body +=
          '<p class="note">Period ' +
          AT.period +
          ' was already taken for ' +
          esc(saved.subject.name || 'another subject') +
          '. Choose another period.</p>';
        showGrid = false;
      } else {
        body +=
          '<div class="btns"><button class="bt ol" data-act="atCopy">Mark same attendance as class teacher</button><button class="bt' +
          (AT.own || saved ? '' : ' ol') +
          '" data-act="atOwn">Take attendance</button></div>' +
          (saved
            ? '<p class="note">' +
              (saved.source === 'copied_from_daily'
                ? 'Copied from the class teacher’s attendance. You can still change it.'
                : 'Attendance saved for this period. You can still change it today.') +
              '</p>'
            : '');
        showGrid = !!(AT.own || saved);
      }
    } else if (saved) {
      body += '<p class="note">Today’s attendance is saved. You can still change it today.</p>';
    }
    var c = { P: 0, A: 0 };
    Object.keys(S.att).forEach(function (k) {
      c[S.att[k]]++;
    });
    var mode = !roster.length
      ? 'S'
      : c.P === roster.length
        ? 'P'
        : c.A === roster.length
          ? 'A'
          : 'S';
    if (showGrid && roster.length)
      body +=
        '<div class="apf" role="group" aria-label="Mark students">' +
        [
          ['S', 'Select'],
          ['P', 'Present all'],
          ['A', 'Absent all'],
        ]
          .map(function (b) {
            /* Present all in the present colour, Absent all in the absent colour: filled when
               chosen, coloured text otherwise. Select keeps the design's accent. */
            var tone = b[0] === 'P' ? 'ok' : b[0] === 'A' ? 'bad' : '',
              on = mode === b[0],
              css = !tone
                ? ''
                : on
                  ? ' style="background:var(--' +
                    tone +
                    ');color:#fff;box-shadow:0 2px 6px color-mix(in srgb,var(--' +
                    tone +
                    ') 35%,transparent)"'
                  : ' style="color:var(--' + tone + ')"';
            return (
              '<button data-act="atBulk:' +
              b[0] +
              '"' +
              (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') +
              css +
              '>' +
              b[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        '<div class="tally"><span><b class="ok">' +
        c.P +
        '</b>present</span><span><b class="bad">' +
        c.A +
        '</b>absent</span></div>' +
        '<div class="reg" role="group" aria-label="Tap a student to change status">' +
        roster
          .map(function (st, i) {
            var adm = String(st.admissionNumber || '');
            return (
              '<button class="cell" data-cell="' +
              i +
              '" data-s="' +
              S.att[i] +
              '" aria-label="' +
              esc(st.fullName) +
              ', roll ' +
              (st.rollNumber || i + 1) +
              ', ID ' +
              esc(adm) +
              ', ' +
              (S.att[i] === 'A' ? 'absent' : 'present') +
              '"><span class="roll">' +
              String(st.rollNumber || i + 1).padStart(2, '0') +
              '</span><span class="mk">' +
              S.att[i] +
              '</span><span class="nm">' +
              esc(String(st.fullName).split(' ')[0]) +
              '</span><span class="nm" style="font-size:9px;opacity:.85">' +
              esc(adm.slice(-9)) +
              '</span></button>'
            );
          })
          .join('') +
        '</div><p class="note">Tap a student to switch between Present and Absent. The office sees absences as soon as you submit.</p>';
    else if (showGrid)
      body += '<p class="note">No students are enrolled in ' + esc(lbl) + ' yet.</p>';
    return {
      title: 'Attendance, ' + lbl,
      sub: today(),
      body: body,
      dock:
        showGrid && roster.length
          ? '<div class="btns"><button class="bt" data-act="submitAtt">Submit attendance (' +
            c.P +
            '/' +
            roster.length +
            ')</button></div>'
          : '',
    };
  };
  /* ---------- Monthly attendance (live): GET /attendance/month ----------
     The section's daily sheets of one month on a calendar (each day's present percentage, green
     from 75%, red below), the month's percentage, a tapped day's absentees and every student's
     percentage. Only the design's own classes (cal, calh, tally, bar2, card, row, st). */
  function atMonthLoad() {
    var k = AT.sec + '|' + AT.mon;
    if (AT.mk === k || AT.mbusy) return;
    AT.mbusy = true;
    AT.merr = null;
    http('GET', sp('/attendance/month?sectionId=' + AT.sec + '&month=' + AT.mon))
      .then(
        function (r) {
          AT.md = r;
        },
        function (e) {
          AT.md = null;
          AT.merr = msg(e);
        },
      )
      .then(function () {
        AT.mk = k;
        AT.mbusy = false;
        render(true);
      });
  }
  function atPctTone(p) {
    return p == null ? 'mut' : p >= 75 ? 'ok' : 'no';
  }
  function atMonth(h, body, lbl) {
    var esc = h.esc,
      now = atToday();
    if (!AT.mon) AT.mon = now.slice(0, 7);
    atMonthLoad();
    var y = +AT.mon.slice(0, 4),
      mo = +AT.mon.slice(5, 7) - 1,
      last = AT.mon >= now.slice(0, 7),
      r = AT.mk === AT.sec + '|' + AT.mon && !AT.mbusy ? AT.md : null;
    body +=
      '<div class="card"><div class="calh" style="padding:10px 10px 0"><button data-act="atM:-1" aria-label="Previous month">‹</button><b>' +
      MONTH[mo] +
      ' ' +
      y +
      '</b><button data-act="atM:1" aria-label="Next month"' +
      (last ? ' disabled style="opacity:.3;cursor:default"' : '') +
      '>›</button></div>';
    if (!r) {
      body +=
        '<div class="empty">' +
        (AT.merr && !AT.mbusy
          ? esc(AT.merr) +
            '</div><div class="btns" style="padding:0 12px 12px"><button class="bt ol" data-act="atMRetry">Try again</button>'
          : 'Loading attendance…') +
        '</div></div>';
      return { title: 'Attendance, ' + lbl, sub: 'Monthly attendance', body: body, dock: '' };
    }
    var byDay = {},
      names = {};
    r.days.forEach(function (d) {
      byDay[d.date] = d;
    });
    r.students.forEach(function (st) {
      names[st.studentId] = st;
    });
    var n = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(),
      lead = (new Date(Date.UTC(y, mo, 1)).getUTCDay() + 6) % 7,
      c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (d) {
          return '<div class="h">' + d + '</div>';
        })
        .join('');
    for (var i = 0; i < lead; i++) c += '<div></div>';
    for (var d = 1; d <= n; d++) {
      var iso = AT.mon + '-' + String(d).padStart(2, '0'),
        rec = byDay[iso],
        hol = r.holidays.filter(function (x) {
          return x.startsOn <= iso && iso <= x.endsOn;
        })[0],
        sun = (lead + d - 1) % 7 === 6,
        p =
          rec && rec.present + rec.absent
            ? Math.round((rec.present * 100) / (rec.present + rec.absent))
            : null,
        cls = 'd' + (iso === now ? ' today' : '') + (sun || hol ? ' hol' : ''),
        bg =
          p == null
            ? ''
            : 'background:color-mix(in srgb,var(--' +
              (p >= 75 ? 'ok' : 'bad') +
              ') 24%,var(--card));',
        sel = AT.mday === iso ? 'box-shadow:inset 0 0 0 2px var(--ac);' : '',
        inner =
          '<span style="display:grid;line-height:1.15">' +
          d +
          (p == null
            ? ''
            : '<small style="font-size:9px;font-weight:600;opacity:.85">' + p + '%</small>') +
          '</span>',
        lab =
          d +
          ' ' +
          MONTH[mo] +
          (hol ? ', ' + hol.name : sun ? ', Sunday' : '') +
          (p == null ? '' : ', ' + p + '% present');
      c +=
        iso <= now
          ? '<button class="' +
            cls +
            '" style="' +
            bg +
            sel +
            '" data-act="atD:' +
            iso +
            '" aria-label="' +
            esc(lab) +
            '">' +
            inner +
            '</button>'
          : '<div class="' + cls + '" aria-label="' + esc(lab) + '">' + inner + '</div>';
    }
    var sm = r.summary,
      tone = atPctTone(sm.percent);
    body +=
      '<div class="cal">' +
      c +
      '</div></div><p class="note">Tap a day to see who was present and absent. Green: 75% or more present, red: below 75%. Sundays and holidays are in red.</p>' +
      h.sec('This month') +
      '<div class="card" style="padding:14px"><div class="tally" style="margin-bottom:0"><span><b class="' +
      (tone === 'no' ? 'bad' : tone) +
      '">' +
      (sm.percent == null ? '—' : sm.percent + '%') +
      '</b>attendance</span><span><b>' +
      sm.daysTaken +
      '</b>' +
      (sm.daysTaken === 1 ? 'day' : 'days') +
      ' taken</span></div>' +
      (sm.percent == null
        ? '<p class="note" style="margin:8px 0 0">No daily attendance was taken in ' +
          MONTH[mo] +
          '.</p>'
        : '<div class="bar2"><i' +
          (sm.percent < 75 ? ' class="lo"' : '') +
          ' style="width:' +
          sm.percent +
          '%"></i></div>' +
          '<p class="note" style="margin:8px 0 0">' +
          sm.present +
          ' present and ' +
          sm.absent +
          ' absent marks in all.</p>') +
      '</div>';
    body +=
      h.sec('Students') +
      '<div class="card">' +
      (r.students.length
        ? r.students
            .map(function (st) {
              var t = st.present + st.absent;
              return h.row({
                ico: 'users',
                t: String(st.rollNumber || '—').padStart(2, '0') + '. ' + esc(st.fullName),
                d: t
                  ? 'Present ' + st.present + ' of ' + t + (t === 1 ? ' day' : ' days')
                  : 'No attendance this month',
                end: h.st(atPctTone(st.percent), st.percent == null ? '—' : st.percent + '%'),
                go: 'aths:' + st.studentId,
              });
            })
            .join('')
        : '<div class="empty">No students are enrolled in ' + esc(lbl) + ' yet.</div>') +
      '</div>';
    if (r.holidays.length)
      body +=
        h.sec('Holidays') +
        '<div class="card">' +
        r.holidays
          .map(function (x) {
            return h.row({
              ico: 'cal',
              t: esc(x.name),
              d:
                x.startsOn === x.endsOn ? dmy(x.startsOn) : dmy(x.startsOn) + ' – ' + dmy(x.endsOn),
              end: h.st('no', 'Holiday'),
            });
          })
          .join('') +
        '</div>';
    return { title: MONTH[mo] + ' ' + y, sub: 'Attendance, ' + lbl, body: body, dock: '' };
  }
  /* ---------- Attendance history (user's flow, 2026-12-07) ----------
     History tab: the months of the academic year with the class's present percentage
     (GET /attendance/months). A month opens its calendar (athm), a day its present and absent
     students with each one's month percentage (athd), a student their months and overall (aths,
     GET /attendance/students/:id), and a month of that student its days as P / A (athsm).
     Only the design's own classes (card, row, st, sec, tally, bar2, cal, calh, d, hol). */
  function atGet(path) {
    AT.hc = AT.hc || {};
    var e = AT.hc[path];
    if (e) return e;
    e = AT.hc[path] = { busy: true };
    http('GET', sp(path)).then(
      function (r) {
        e.data = r;
        e.busy = false;
        render(true);
      },
      function (x) {
        e.err = msg(x);
        e.busy = false;
        render(true);
      },
    );
    return e;
  }
  function atWait(e, h) {
    return e.err
      ? '<div class="card"><div class="empty">' +
          h.esc(e.err) +
          '</div><div class="btns" style="padding:0 12px 12px"><button class="bt ol" data-act="athRetry">Try again</button></div></div>'
      : '<div class="card"><div class="empty">Loading attendance…</div></div>';
  }
  function atMonName(m) {
    return MONTH[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
  }
  function atPct(p) {
    return p == null ? '—' : p + '%';
  }
  function atMonths(h, body, lbl) {
    var e = atGet('/attendance/months?sectionId=' + AT.sec);
    if (!e.data)
      return {
        title: 'Attendance, ' + lbl,
        sub: 'Attendance history',
        body: body + atWait(e, h),
        dock: '',
      };
    var r = e.data;
    body +=
      h.sec('Months') +
      h.card(
        r.months.map(function (m) {
          return h.row({
            ico: 'cal',
            t: atMonName(m.month),
            d: m.daysTaken
              ? m.daysTaken + ' day' + (m.daysTaken === 1 ? '' : 's') + ' taken'
              : 'No attendance taken',
            end: h.st(atPctTone(m.percent), atPct(m.percent)),
            go: 'athm:' + m.month,
          });
        }),
      ) +
      '<p class="note">Class present percentage for each month. Tap a month to open its calendar.</p>';
    return { title: 'Attendance, ' + lbl, sub: 'Attendance history', body: body, dock: '' };
  }
  function atDay(h, iso) {
    var lbl = atLabel(atSection()),
      mon = iso.slice(0, 7);
    if (AT.mon !== mon) AT.mon = mon;
    atMonthLoad();
    var r = AT.mk === AT.sec + '|' + AT.mon && !AT.mbusy ? AT.md : null,
      title = +iso.slice(8) + ' ' + atMonName(mon);
    if (!r) return { title: title, sub: 'Attendance, ' + lbl, body: atWait({ err: AT.merr }, h) };
    var day = r.days.filter(function (d) {
        return d.date === iso;
      })[0],
      ab = {};
    if (!day) {
      var hol = r.holidays.filter(function (x) {
          return x.startsOn <= iso && iso <= x.endsOn;
        })[0],
        why = hol
          ? 'Holiday: ' + h.esc(hol.name) + '. No attendance on this day.'
          : new Date(iso + 'T00:00:00Z').getUTCDay() === 0
            ? 'Sunday. No attendance on this day.'
            : iso > atToday()
              ? 'This day has not come yet.'
              : 'No attendance was taken on this day.';
      return {
        title: title,
        sub: 'Attendance, ' + lbl,
        body: '<div class="card"><div class="empty">' + why + '</div></div>',
      };
    }
    day.absentIds.forEach(function (x) {
      ab[x] = 1;
    });
    AT.open = AT.open || { P: true, A: true };
    var group = function (k, label, list) {
      var open = AT.open[k];
      return (
        '<div class="card"><button class="row" data-act="athT:' +
        k +
        '" aria-expanded="' +
        open +
        '"><div class="rm"><h3>' +
        label +
        ' (' +
        list.length +
        ')</h3></div><span class="rt">' +
        h.st(k === 'P' ? 'ok' : 'no', open ? 'Hide' : 'Show') +
        '</span></button>' +
        (open
          ? list.length
            ? list
                .map(function (st) {
                  return h.row({
                    ico: 'users',
                    t: String(st.rollNumber || '—').padStart(2, '0') + '. ' + h.esc(st.fullName),
                    d:
                      'Present ' +
                      st.present +
                      ' of ' +
                      (st.present + st.absent) +
                      ' days in ' +
                      MONTH[+mon.slice(5, 7) - 1],
                    end: h.st(atPctTone(st.percent), atPct(st.percent)),
                    go: 'aths:' + st.studentId,
                  });
                })
                .join('')
            : '<div class="empty">Nobody.</div>'
          : '') +
        '</div>'
      );
    };
    var P = r.students.filter(function (st) {
        return !ab[st.studentId];
      }),
      A = r.students.filter(function (st) {
        return ab[st.studentId];
      });
    return {
      title: title,
      sub: 'Attendance, ' + lbl,
      body:
        '<div class="card" style="padding:14px"><div class="tally" style="margin-bottom:0"><span><b class="ok">' +
        day.present +
        '</b>present</span><span><b class="bad">' +
        day.absent +
        '</b>absent</span></div></div>' +
        group('P', 'Present', P) +
        group('A', 'Absent', A) +
        '<p class="note">The percentage is each student’s attendance in ' +
        MONTH[+mon.slice(5, 7) - 1] +
        '. Tap a student to see every month.</p>',
    };
  }
  function atStudent(h, sid) {
    var e = atGet('/attendance/students/' + sid + '?sectionId=' + AT.sec),
      lbl = atLabel(atSection());
    if (!e.data) return { title: 'Student attendance', sub: lbl, body: atWait(e, h) };
    var r = e.data,
      o = r.overall,
      taken = r.months.filter(function (m) {
        return m.present + m.absent > 0;
      });
    return {
      title: h.esc(r.student.fullName),
      sub: 'Roll ' + (r.student.rollNumber || '—') + ', ' + lbl,
      body:
        '<div class="card" style="padding:14px"><div class="tally" style="margin-bottom:0"><span><b class="' +
        (atPctTone(o.percent) === 'no' ? 'bad' : atPctTone(o.percent)) +
        '">' +
        atPct(o.percent) +
        '</b>overall</span><span><b class="ok">' +
        o.present +
        '</b>present</span><span><b class="bad">' +
        o.absent +
        '</b>absent</span></div>' +
        (o.percent == null
          ? ''
          : '<div class="bar2"><i' +
            (o.percent < 75 ? ' class="lo"' : '') +
            ' style="width:' +
            o.percent +
            '%"></i></div>') +
        '</div>' +
        h.sec('Months') +
        (taken.length
          ? h.card(
              taken.map(function (m) {
                return h.row({
                  ico: 'cal',
                  t: atMonName(m.month),
                  d: m.present + ' present, ' + m.absent + ' absent',
                  end: h.st(atPctTone(m.percent), atPct(m.percent)),
                  go: 'athsm:' + sid + '|' + m.month,
                });
              }),
            )
          : '<div class="card"><div class="empty">No attendance yet this year.</div></div>') +
        '<p class="note">Tap a month to see each day.</p>',
    };
  }
  function atStudentMonth(h, arg) {
    var sid = arg.split('|')[0],
      mon = arg.split('|')[1],
      e = atGet('/attendance/students/' + sid + '?sectionId=' + AT.sec + '&month=' + mon),
      lbl = atLabel(atSection());
    if (!e.data) return { title: atMonName(mon), sub: lbl, body: atWait(e, h) };
    var r = e.data,
      md = r.month,
      st = {},
      now = atToday();
    md.days.forEach(function (d) {
      st[d.date] = d.status;
    });
    /* Edit mode (class teacher only, today only since 2026-12-09): tap today to cycle this
       student's P / A / not marked; Save re-saves the daily sheet, or resets the mark
       (POST /attendance/reset) for "not marked". */
    var sec = atSection(),
      canEdit = !!(sec && sec.classTeacher),
      ed = canEdit && AT.ed && AT.ed.key === arg ? AT.ed : null,
      was = Object.assign({}, st);
    if (ed)
      Object.keys(ed.ch).forEach(function (iso) {
        st[iso] = ed.ch[iso] === 'none' ? null : ed.ch[iso];
      });
    var y = +mon.slice(0, 4),
      mo = +mon.slice(5, 7) - 1,
      n = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(),
      lead = (new Date(Date.UTC(y, mo, 1)).getUTCDay() + 6) % 7,
      c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (d) {
          return '<div class="h">' + d + '</div>';
        })
        .join('');
    for (var i = 0; i < lead; i++) c += '<div></div>';
    for (var d = 1; d <= n; d++) {
      var iso = mon + '-' + String(d).padStart(2, '0'),
        s = st[iso],
        hol = md.holidays.filter(function (x) {
          return x.startsOn <= iso && iso <= x.endsOn;
        })[0],
        sun = (lead + d - 1) % 7 === 6,
        bg = s
          ? 'background:color-mix(in srgb,var(--' +
            (s === 'present' ? 'ok' : 'bad') +
            ') 24%,var(--card));'
          : '',
        lab = d + ' ' + MONTH[mo] + (s ? ', ' + s : hol ? ', ' + hol.name : sun ? ', Sunday' : '');
      /* Teachers change only today's mark; later corrections are the Admin's (2026-12-09). */
      var tap =
          ed &&
          iso === now &&
          md.days.some(function (x) {
            return x.date === iso;
          }),
        tag = tap ? 'button' : 'div';
      if (ed && ed.ch[iso]) bg += 'outline:1.5px dashed var(--ac);';
      c +=
        '<' +
        tag +
        ' class="d' +
        (iso === now ? ' today' : '') +
        (!s && (sun || hol) ? ' hol' : '') +
        '" style="' +
        bg +
        '"' +
        (tap ? ' data-act="athE:' + iso + '"' : '') +
        ' aria-label="' +
        h.esc(lab + (tap ? ', tap to change' : '')) +
        '"><span style="display:grid;line-height:1.15">' +
        d +
        (s
          ? '<small style="font-size:9px;font-weight:600;opacity:.85">' +
            (s === 'present' ? 'P' : 'A') +
            '</small>'
          : '') +
        '</span></' +
        tag +
        '>';
    }
    var nch = ed ? Object.keys(ed.ch).length : 0,
      tools = !canEdit
        ? ''
        : ed
          ? '<p class="note">Tap today to switch between P, A and not marked.' +
            (nch ? ' ' + nch + (nch === 1 ? ' day' : ' days') + ' changed.' : '') +
            '</p><div class="btns"><button class="bt ol" data-act="athEx">Cancel</button><button class="bt" data-act="athEs"' +
            (nch ? '' : ' disabled') +
            '>Save changes</button></div>'
          : '';
    var editBtn =
      canEdit &&
      !ed &&
      md.days.some(function (x) {
        return x.date === now;
      })
        ? '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="bt ol" style="flex:0 0 auto;width:auto;padding:8px 18px" data-act="athEo:' +
          h.esc(arg) +
          '">Edit</button></div>'
        : '';
    /* The tally follows the changes while editing. */
    var pr = md.present,
      ab = md.absent;
    if (ed)
      Object.keys(ed.ch).forEach(function (iso) {
        var to = ed.ch[iso],
          from = was[iso];
        pr += (to === 'present' ? 1 : 0) - (from === 'present' ? 1 : 0);
        ab += (to === 'absent' ? 1 : 0) - (from === 'absent' ? 1 : 0);
      });
    var pct = pr + ab ? Math.round((pr * 1000) / (pr + ab)) / 10 : null;
    return {
      title: atMonName(mon),
      sub: h.esc(r.student.fullName) + ', ' + lbl,
      body:
        '<div class="card"><div class="cal" style="padding:10px">' +
        c +
        '</div></div>' +
        editBtn +
        '<p class="note">P: present, A: absent. Sundays and holidays are in red.</p>' +
        tools +
        '<div class="card" style="padding:14px"><div class="tally" style="margin-bottom:0"><span><b class="ok">' +
        pr +
        '</b>present</span><span><b class="bad">' +
        ab +
        '</b>absent</span><span><b>' +
        atPct(ed ? pct : md.percent) +
        '</b>this month</span></div></div>',
    };
  }
  /* The history screens, registered as the design's own views so its header and Back work. */
  function atViews(h) {
    AT.h = h;
    if (!window.V || window.V.athm) return;
    window.V.athm = function (mon) {
      if (mon && AT.mon !== mon) {
        AT.mon = mon;
        AT.mday = null;
      }
      return atMonth(AT.h, '', atLabel(atSection()));
    };
    window.V.athd = function (iso) {
      return atDay(AT.h, iso);
    };
    window.V.aths = function (sid) {
      return atStudent(AT.h, sid);
    };
    window.V.athsm = function (arg) {
      return atStudentMonth(AT.h, arg);
    };
  }
  function atMarks() {
    return AT.reg.roster.map(function (st, i) {
      return { studentId: st.studentId, status: S.att[i] === 'A' ? 'absent' : 'present' };
    });
  }
  function atSave() {
    var x = atSection(),
      daily = S.attMode === 'daily',
      body = { sectionId: AT.sec, date: atToday(), marks: atMarks() };
    if (!daily) {
      body.periodNo = AT.period;
      body.subjectId = AT.subject;
    }
    closeSheet();
    busy(true);
    http('PUT', sp(daily ? '/attendance/daily' : '/attendance/period'), body)
      .then(
        function () {
          say('Attendance submitted for ' + atLabel(x));
          AT.mk = '';
          AT.hc = {};
          return atLoad();
        },
        function (e) {
          say(msg(e));
        },
      )
      .then(function () {
        busy(false);
      });
  }
  function atCopy() {
    busy(true);
    http('POST', sp('/attendance/period/copy-from-daily'), {
      sectionId: AT.sec,
      date: atToday(),
      periodNo: AT.period,
      subjectId: AT.subject,
    })
      .then(
        function () {
          say('Copied the class teacher’s attendance');
          return atLoad();
        },
        function (e) {
          say(
            e.code === 'daily_not_taken'
              ? 'The class teacher has not taken attendance yet'
              : msg(e),
          );
        },
      )
      .then(function () {
        busy(false);
      });
  }
  /* The student-month being edited: its saved status on a day (before any change). */
  function atEdSaved(iso) {
    var p = AT.ed.key.split('|'),
      e = atGet('/attendance/students/' + p[0] + '?sectionId=' + AT.sec + '&month=' + p[1]),
      d = e.data
        ? e.data.month.days.filter(function (x) {
            return x.date === iso;
          })[0]
        : null;
    return d ? d.status : null;
  }
  function atEditDay(iso) {
    if (!AT.ed) return;
    var saved = atEdSaved(iso) || 'none',
      cur = AT.ed.ch[iso] || saved,
      next = cur === 'present' ? 'absent' : cur === 'absent' ? 'none' : 'present';
    if (next === saved) delete AT.ed.ch[iso];
    else AT.ed.ch[iso] = next;
    render(true);
  }
  /* Each changed day: read that day's daily sheet, switch this student, save the whole sheet. */
  function atEditSave() {
    var ed = AT.ed,
      sid = ed.key.split('|')[0],
      days = Object.keys(ed.ch).sort(),
      done = 0;
    if (!days.length) return;
    busy(true);
    days
      .reduce(function (p, iso) {
        return p.then(function () {
          if (ed.ch[iso] === 'none')
            return http('POST', sp('/attendance/reset'), {
              sectionId: AT.sec,
              date: iso,
              studentId: sid,
            }).then(function () {
              done++;
            });
          return http('GET', sp('/attendance/registers?sectionId=' + AT.sec + '&date=' + iso)).then(
            function (r) {
              var by = {};
              ((r.daily && r.daily.marks) || []).forEach(function (m) {
                by[m.studentId] = m.status;
              });
              by[sid] = ed.ch[iso];
              return http('PUT', sp('/attendance/daily'), {
                sectionId: AT.sec,
                date: iso,
                marks: r.roster.map(function (st) {
                  return { studentId: st.studentId, status: by[st.studentId] || 'present' };
                }),
              }).then(function () {
                done++;
              });
            },
          );
        });
      }, Promise.resolve())
      .then(
        function () {
          AT.ed = null;
          AT.hc = {};
          AT.mk = '';
          say('Attendance saved for ' + done + (done === 1 ? ' day' : ' days'));
          act('back');
        },
        function (e) {
          say((done ? done + ' saved. ' : '') + msg(e));
          days.slice(0, done).forEach(function (iso) {
            delete ed.ch[iso];
          });
        },
      )
      .then(function () {
        AT.hc = {};
        AT.mk = '';
        busy(false);
        render(true);
      });
  }
  /* Actions on the live teacher attendance screen; true = handled. */
  function atAct(a) {
    if (!BR.live || S.role !== 'teacher' || !AT.reg) {
      if (a === 'atReload') {
        AT.err = null;
        AT.mine = null;
        render(true);
        return true;
      }
      return false;
    }
    if (a.indexOf('atSec:') === 0) {
      AT.sec = a.slice(6);
      AT.reg = null;
      AT.mday = null;
      atLoad();
      render(true);
      return true;
    }
    if (a.indexOf('atM:') === 0) {
      var y = +AT.mon.slice(0, 4),
        m = +AT.mon.slice(5, 7) - 1 + +a.slice(4),
        nx = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
      if (nx > atToday().slice(0, 7)) return true;
      AT.mon = nx;
      AT.mday = null;
      if (S.stack.length && S.stack[S.stack.length - 1].indexOf('athm:') === 0)
        S.stack[S.stack.length - 1] = 'athm:' + nx;
      render(true);
      return true;
    }
    if (a.indexOf('atD:') === 0) {
      AT.mday = a.slice(4);
      go('athd:' + a.slice(4));
      return true;
    }
    if (a.indexOf('atBulk:') === 0) {
      var to = a.slice(7);
      if (to === 'S') {
        say('Tap a student to switch between Present and Absent');
        return true;
      }
      AT.reg.roster.forEach(function (_, i) {
        S.att[i] = to;
      });
      render(true);
      return true;
    }
    if (a.indexOf('athT:') === 0) {
      AT.open = AT.open || { P: true, A: true };
      AT.open[a.slice(5)] = !AT.open[a.slice(5)];
      render(true);
      return true;
    }
    if (a.indexOf('athEo:') === 0) {
      AT.ed = { key: a.slice(6), ch: {} };
      render(true);
      return true;
    }
    if (a === 'athEx') {
      AT.ed = null;
      render(true);
      return true;
    }
    if (a.indexOf('athE:') === 0) {
      atEditDay(a.slice(5));
      return true;
    }
    if (a === 'athEs') {
      atEditSave();
      return true;
    }
    if (a === 'athRetry') {
      AT.hc = {};
      AT.mk = '';
      render(true);
      return true;
    }
    if (a === 'atMRetry') {
      AT.mk = '';
      render(true);
      return true;
    }
    if (a.indexOf('atP:') === 0) {
      AT.period = +a.slice(4);
      render(true);
      return true;
    }
    if (a.indexOf('atS:') === 0) {
      AT.subject = a.slice(4);
      AT.key = '';
      render(true);
      return true;
    }
    if (a === 'atOwn') {
      AT.own = true;
      render(true);
      return true;
    }
    if (a === 'atCopy') {
      atCopy();
      return true;
    }
    if (a === 'allP') {
      AT.reg.roster.forEach(function (_, i) {
        S.att[i] = 'P';
      });
      render(true);
      return true;
    }
    if (a === 'submitAtt') {
      var lbl = atLabel(atSection()),
        ab = AT.reg.roster
          .filter(function (_, i) {
            return S.att[i] === 'A';
          })
          .map(function (st) {
            return st.fullName;
          }),
        what = S.attMode === 'daily' ? lbl : lbl + ', period ' + AT.period;
      sheet(
        '<h2>Submit attendance for ' +
          escH(what) +
          '?</h2><p class="sub">You can change it until the end of today.</p><div class="kv"><span>Absent</span><b class="bad">' +
          escH(ab.join(', ') || 'None') +
          '</b></div><div class="btns"><button class="bt ol" data-act="close">Keep editing</button><button class="bt" data-act="atSave">Submit</button></div>',
      );
      return true;
    }
    if (a === 'atSave') {
      atSave();
      return true;
    }
    return false;
  }

  /* Principal and Vice Principal home (pilot): today's figures from the API in place of the
     design's sample numbers. Attendance from the daily sheets, leave = approved teacher leave that
     covers today, events from the school calendar. Each part is empty (not invented) until known. */
  BR.today = function () {
    var day = atToday(),
      st = lvGet('/attendance/daily-status?date=' + day),
      lv = lvGet('/leave?status=approved'),
      done = {},
      p = 0,
      t = 0;
    ((st.data && st.data.marked) || []).forEach(function (m) {
      done[m.sectionId] = 1;
      p += m.present || 0;
      t += m.total || 0;
    });
    return {
      stuPct: t ? Math.round((p * 100) / t) : null,
      unmarked: st.data
        ? ((LV.R && LV.R.sections) || [])
            .filter(function (s) {
              return !done[s.id];
            })
            .map(function (s) {
              var x = lvSection(s.id);
              return x ? x.short + '-' + x.name : s.name;
            })
        : [],
      away: ((lv.data && lv.data.items) || []).filter(function (x) {
        var a = x.from || x.fromDate,
          b = x.to || x.toDate || a;
        return a <= day && day <= b;
      }),
      events: CAL.filter(function (e) {
        return e.status === 'active' && e.startsOn <= day && day <= e.endsOn;
      }),
    };
  };
  BR.homeAtt = function (h) {
    var T = BR.today();
    return (
      '<div class="card pad">' +
      (T.stuPct === null
        ? '<p class="faint">No class attendance marked yet today.</p>'
        : h.bgo(h.bar('Students', T.stuPct), 'data-go="dir:stu"')) +
      '<p class="faint">Staff attendance is not recorded in the app yet.</p></div>'
    );
  };
  function awayRows(h, T) {
    return T.away.length
      ? h.card(
          T.away.map(function (x) {
            return h.row({
              av: initials(x.staffName),
              t: x.staffName,
              d: lvRange(x) + ' · ' + x.reason,
            });
          }),
        )
      : '<div class="card pad"><p class="faint">No one is on leave today.</p></div>';
  }
  BR.vpHome = function (h) {
    var T = BR.today(),
      n = h.TCH.length,
      cover = T.away.filter(function (x) {
        return x.affectedPeriods > 0;
      }).length;
    return (
      (cover
        ? '<div class="flag">' +
          h.ic('alert', 's') +
          '<div><b>' +
          cover +
          ' teacher' +
          (cover > 1 ? 's' : '') +
          ' on leave today with periods to cover.</b><br><button class="lk" data-go="tab:substitutes">Assign substitutes</button></div></div>'
        : '') +
      h.tiles([
        ['tab:approvals', String(h.pending().length), 'Approvals waiting', '--c1'],
        ['tab:classrooms', T.stuPct === null ? '0%' : T.stuPct + '%', 'Students present', '--c2'],
        ['leaves', Math.max(n - T.away.length, 0) + '/' + n, 'Teachers in', '--c3'],
        ['unmarked', String(T.unmarked.length), 'Sections without attendance', '--c4'],
      ]) +
      h.sec('Staff away today', 'All', 'leaves') +
      awayRows(h, T) +
      h.sk([
        ['exams', 'Exams', 'doc'],
        ['tab:approvals', 'Approvals', 'chk'],
        ['leaves', 'Staff leave', 'clock'],
        ['calendar', 'Calendar', 'cal'],
      ]) +
      h.sec('Today at school') +
      (T.events.length
        ? h.card(
            T.events.map(function (e) {
              return h.row({ ico: e.holiday ? 'cal' : 'users', t: escH(e.name) });
            }),
          )
        : '<div class="card pad"><p class="faint">Nothing on the school calendar today.</p></div>')
    );
  };
  BR.unmarked = function (h) {
    var T = BR.today();
    return {
      title: 'Sections without attendance',
      sub: dmy(atToday()),
      body: T.unmarked.length
        ? h.card(
            T.unmarked.map(function (n) {
              return h.row({ av: n.split('-')[0], t: escH(n), end: h.st('wait', 'Not marked') });
            }),
          )
        : '<div class="card pad"><p class="faint">Every section has today\'s attendance.</p></div>',
    };
  };

  /* Principal and Vice Principal: the same teacher leave requests the Admin sees (Prompt 14). */
  BR.leaves = function (h) {
    var e = lvGet('/leave');
    function rows(list) {
      return h.card(
        list.map(function (x) {
          var t = LV_ST[x.status];
          return h.row({
            av: initials(x.staffName),
            t: x.staffName,
            d:
              lvRange(x) +
              ' · ' +
              x.reason +
              ' · ' +
              x.affectedPeriods +
              ' periods affected' +
              (x.status === 'rejected' ? '<br>Rejected: ' + x.rejectReason : '') +
              (x.status === 'pending'
                ? '<br><button class="chip" data-act="lvRejectAsk:' +
                  x.id +
                  '">Reject</button> <button class="chip on" data-act="lvApproveAsk:' +
                  x.id +
                  '">Approve</button>'
                : ''),
            end: h.st(t[0], t[1]),
          });
        }),
      );
    }
    function block(title, list, none) {
      return h.sec(title) + (list.length ? rows(list) : lvEmpty(none));
    }
    var body = !e.data
      ? lvWait(e)
      : block(
          'Pending',
          e.data.items.filter(function (x) {
            return x.status === 'pending';
          }),
          'No leave requests waiting.',
        ) +
        block(
          'Decided',
          e.data.items.filter(function (x) {
            return x.status !== 'pending';
          }),
          'No decided leave requests yet.',
        );
    return { title: 'Staff leave', sub: 'Leave requests', body: body };
  };

  /* Academic performance filters (Principal, Vice Principal): Subject and Result are multi-select
     dropdowns built from the design's own pieces (.dd, .ddb, .ddl.msel, .cbx). PF.sbs and PF.bands
     hold the chosen values; empty means all. One chosen subject keeps the design's own PF.sb path. */
  var PF_KEY = { sb: 'sbs', band: 'bands' };
  var pfKeep = null,
    pfOpts = [];
  var CBX =
    '<span class="cbx"><svg class="i s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></span>';
  BR.pfDD = function (f, kind, opts, allLabel, noun, ic, esc) {
    /* Subjects typed through "Other" join the list (they have no marks, so they match no student). */
    if (kind === 'sb') {
      opts = opts.concat(
        (f.sbx || [])
          .filter(function (s) {
            return !opts.some(function (o) {
              return o[0] === s;
            });
          })
          .map(function (s) {
            return [s, s];
          }),
      );
      pfOpts = opts;
    }
    var sel = f[PF_KEY[kind]] || [],
      open = pfKeep === kind,
      names = opts
        .filter(function (o) {
          return sel.indexOf(o[0]) > -1;
        })
        .map(function (o) {
          return o[1];
        }),
      txt = !names.length
        ? allLabel
        : names.length <= 2
          ? names.join(', ')
          : names.length + ' ' + noun;
    if (open) pfKeep = null;
    function opt(v, label, on) {
      return (
        '<button type="button" role="option" aria-selected="' +
        on +
        '" class="' +
        (on ? 'on' : '') +
        '" data-act="pfT:' +
        kind +
        ':' +
        esc(v) +
        '">' +
        CBX +
        esc(label) +
        '</button>'
      );
    }
    return (
      '<div class="dd" style="margin-bottom:14px"><button type="button" class="in ddb" data-act="pfDD:' +
      kind +
      '" aria-haspopup="listbox" aria-expanded="' +
      open +
      '" style="margin:0">' +
      ic(kind === 'sb' ? 'book' : 'chart') +
      '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
      esc(txt) +
      '</span><svg class="i s ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="ddl msel" role="listbox" aria-multiselectable="true" aria-label="' +
      esc(allLabel) +
      '"' +
      (open ? '' : ' hidden') +
      '>' +
      opt('All', allLabel, !sel.length) +
      opts
        .map(function (o) {
          return opt(o[0], o[1], sel.indexOf(o[0]) > -1);
        })
        .join('') +
      (kind === 'sb'
        ? '<button type="button" class="othb" data-act="pfO:sb">' +
          ic('plus', 's') +
          'Other</button><div class="oth" hidden><input class="in" id="pfNew" type="text" maxlength="30" placeholder="Type a subject name"><button type="button" class="bt" data-act="pfA:sb">Add</button></div>'
        : '') +
      '</div></div>'
    );
  };
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || !ev.target || ev.target.id !== 'pfNew') return;
    ev.preventDefault();
    var add = document.querySelector('[data-act="pfA:sb"]');
    if (add) add.click();
  });
  /* Returns true when the screen must redraw (a checkbox changed). */
  BR.pfAct = function (a, f) {
    var p = a.split(':'),
      kind = p[1];
    if (!PF_KEY[kind]) return false;
    if (p[0] === 'pfDD') {
      var b = document.querySelector('[data-act="pfDD:' + kind + '"]'),
        l = b && b.parentNode.querySelector('.ddl');
      if (!l) return false;
      var op = l.hidden;
      if (window.ddClose) window.ddClose(b.parentNode);
      l.hidden = !op;
      b.setAttribute('aria-expanded', op);
      return false;
    }
    if (p[0] === 'pfO') {
      var box = document.querySelector('.msel .oth');
      if (box) {
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
      }
      return false;
    }
    if (p[0] === 'pfA') {
      var inp = document.getElementById('pfNew'),
        name = inp ? inp.value.replace(/\s+/g, ' ').trim() : '';
      if (!name) {
        if (inp) inp.focus();
        return false;
      }
      var hit = pfOpts.filter(function (o) {
        return o[0].toLowerCase() === name.toLowerCase();
      })[0];
      if (hit) name = hit[0];
      else f.sbx = (f.sbx || []).concat([name]);
      f.sbs = (f.sbs || []).filter(function (s) {
        return s !== name;
      });
      f.sbs.push(name);
      pfKeep = 'sb';
      return true;
    }
    var v = p.slice(2).join(':'),
      k = PF_KEY[kind],
      sel = (f[k] || []).slice();
    if (v === 'All') sel = [];
    else if (sel.indexOf(v) > -1) sel.splice(sel.indexOf(v), 1);
    else sel.push(v);
    f[k] = sel;
    pfKeep = v === 'All' ? null : kind;
    return true;
  };
  BR.pfSync = function (f, subjects) {
    f.sbs = (f.sbs || []).filter(function (s) {
      return subjects.indexOf(s) > -1 || (f.sbx || []).indexOf(s) > -1;
    });
    if (f.sbs.length === subjects.length && subjects.length > 1) f.sbs = [];
    f.sb = f.sbs.length === 1 ? f.sbs[0] : 'All';
    f.bands = f.bands || [];
    f.band = 'All';
  };
  BR.pfRow = function (f, x, pct, passed) {
    var L = f.sbs || [];
    // One subject with marks: the design's own path. A typed subject has no marks (the design's
    // pfFix turns it back into 'All'), so it goes through the path below and matches no one.
    if (!L.length || (L.length === 1 && f.sb === L[0]))
      return { x: x, v: pct(x, f.e, f.sb), ok: passed(x, f.e, f.sb) };
    var vs = L.map(function (s) {
      return pct(x, f.e, s);
    }).filter(function (v) {
      return v != null;
    });
    return {
      x: x,
      v: vs.length
        ? Math.round(
            (vs.reduce(function (t, v) {
              return t + v;
            }, 0) /
              vs.length) *
              10,
          ) / 10
        : null,
      ok:
        vs.length > 0 &&
        L.every(function (s) {
          var v = pct(x, f.e, s);
          return v == null || passed(x, f.e, s);
        }),
    };
  };
  BR.pfBand = function (f, o) {
    var B = f.bands || [];
    if (o.v == null) return false; // only subjects without marks chosen
    return (
      !B.length ||
      B.some(function (b) {
        return (
          (b === 'Pass' && o.ok) ||
          (b === 'Fail' && !o.ok) ||
          (b === '75' && o.v >= 75) ||
          (b === '40' && o.v < 40)
        );
      })
    );
  };

  /* Exam timetable date: the app calendar (CALK entry) reads and writes the form's date. */
  BR.examCal = function () {
    return {
      get: function () {
        return (S.exF && S.exF.d) || '';
      },
      set: function (v) {
        if (S.exF) S.exF.d = v;
      },
      lbl: 'exam date',
    };
  };
  /* Opening the calendar redraws the form: keep what is filled in so far. */
  function keepExamForm() {
    var F = S.exF;
    if (!F || !$('#exN')) return;
    F.n = $('#exN').value === '__o' ? val('exNo') : $('#exN').value;
    F.c = $('#exC').value;
    F.s = $('#exS').value;
    F.sub = $('#exSub').value;
    F.t = $('#exT').value;
    F.ts = val('exTs');
    F.te = val('exTe');
  }

  /* ---------- Approvals (slice 3 rest, docs/api/3b-approvals.md) ----------
     The Approval Center, "My requests" and the Request pending screen read the API; approving and
     rejecting go to the API, so the Vice Principal and the Principal see the same requests on every
     device and the first decision wins (a later one shows "already approved by …"). Staff and student
     additions are created by the server when approved, and so are academic setup changes (Phase 2,
     decided by the user 2026-12-09): an Admin's setup change is a request; nothing changes until the
     Principal or Vice Principal approves it (an academic year: the Principal). The Principal and the
     Vice Principal read one inbox: their school's requests and those of every Admin workspace under
     it; each decision goes to the request's own school. */
  var AP_TAG = {
    student_admission: 'Admission',
    teacher_addition: 'Staff',
    non_teaching_staff_addition: 'Staff',
    teacher_assignment_change: 'Staff',
    setup_change: 'Setup',
    academic_year: 'Setup',
    holiday: 'Holiday',
    fee_structure: 'Finance',
    fees_allocation: 'Finance',
    timetable: 'Timetable',
    timetable_publication: 'Timetable',
    staff_leave: 'Leave',
    room_swap: 'Room',
    results_publication: 'Results',
  };
  var AP_ROLE = {
    principal: 'Principal',
    vice_principal: 'Vice Principal',
    school_admin: 'Admin',
    teacher: 'Teacher',
    non_teaching_staff: 'Non-Teaching Staff',
  };
  var AP_MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* "26 Nov, 9:42 am", as the prototype writes request times */
  function apDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return (
      d.getDate() +
      ' ' +
      AP_MN[d.getMonth()] +
      ', ' +
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase()
    );
  }
  /* The fields of a prototype approval item that come from an API request */
  function apFields(r) {
    var pl = r.payload || {};
    return {
      sid: r.id,
      tag: AP_TAG[r.type] || 'Setup',
      type: r.title,
      by: (r.requestedBy && r.requestedBy.name) || '',
      /* from the combined inbox: the Admin's workspace goes into the requester line */
      role:
        (AP_ROLE[r.requesterRole] || '') +
        (r.school && r.school.workspace ? ' · ' + r.school.name : ''),
      sch: r.school ? r.school.id : '',
      scope: r.scope,
      /* the person to be added (staff and student additions) */
      who: pl.fullName || '',
      cls: pl.cls || r.scope,
      date: apDate(r.createdAt),
      status: r.status,
      detail: r.detail,
      docs: pl.docs || '—',
      decidedBy: r.decidedBy ? r.decidedBy.name : '',
      decidedRole: r.decidedBy ? AP_ROLE[r.decidedBy.role] || '' : '',
      decidedAt: apDate(r.decidedAt),
      comment: r.rejectReason || r.decisionNote || '',
      mine: !!(sess && sess.me && r.requestedBy && r.requestedBy.name && isMine(r)),
      atype: r.type,
      credp: !!r.credentialsPending,
      _t: r.createdAt,
    };
  }
  var MINE = {};
  /* An approved setup change of mine: the school is loaded again to show it. */
  var SETUP_TYPES = { setup_change: 1, academic_year: 1 },
    SETUP_DONE = false;
  function chgOf(sid) {
    return (window.CHG || []).find(function (y) {
      return y.sid === sid;
    });
  }
  function isMine(r) {
    return !!MINE[r.id];
  }
  /* Puts API requests into the prototype's APPROVALS list. Items made on this page keep their own
     id and record link; cancelled requests are left out (the prototype has no such status). */
  /* A class or section request that is still waiting (or was refused) comes back after a reload as
     the design's own request row (CHG), so the setup screens list it as waiting for approval. */
  function chgRebuild(r) {
    var pl = r.payload || {},
      d = null,
      op = '';
    if (pl.change === 'classes.bulk' && pl.classes && pl.classes[0]) {
      op = 'addClass';
      d = { nm: pl.classes[0].name, cn: pl.classes[0].grade, sl: pl.sectionNames || [] };
    } else if (pl.change === 'section.create' && IDS.clsOf[pl.classId]) {
      op = 'addSec';
      d = { c: IDS.clsOf[pl.classId], v: pl.name, m: pl.schoolMediumId };
    }
    if (!op || !window.CHG) return;
    CHG.push({
      id: 'CH' + r.id.replace(/-/g, '').slice(-8),
      op: op,
      d: d,
      fresh: false,
      sid: r.id,
      status: r.status,
      reason: r.rejectReason || '',
      by2: '',
      role2: '',
      at2: '',
      apr: 'APR-' + r.id.replace(/-/g, '').slice(-8).toUpperCase(),
      at: apDate(r.createdAt),
    });
  }
  function apMerge(mine, queue) {
    (mine || []).forEach(function (r) {
      MINE[r.id] = true;
      if (
        r.type === 'setup_change' &&
        (r.status === 'pending' || r.status === 'rejected') &&
        !chgOf(r.id)
      )
        chgRebuild(r);
    });
    var seen = {};
    (mine || []).concat(queue || []).forEach(function (r) {
      if (seen[r.id]) return;
      seen[r.id] = true;
      var it = APPROVALS.find(function (x) {
        return (x.sid || x.id) === r.id;
      });
      if (r.status === 'cancelled') {
        if (it) APPROVALS.splice(APPROVALS.indexOf(it), 1);
        return;
      }
      var f = apFields(r);
      var x = chgOf(r.id);
      if (!it && x) {
        /* the design's own class / section request (CHG): keep its id so its screens find it */
        it = APPROVALS.find(function (y) {
          return y.id === x.apr;
        });
        if (!it) {
          f.id = x.apr;
          f.chg = x.id;
          Array.prototype.push.call(APPROVALS, f);
          it = f;
        }
      }
      if (x && r.status !== 'pending') {
        x.status = r.status;
        x.reason = r.rejectReason || r.decisionNote || '';
        x.by2 = f.decidedBy;
        x.role2 = f.decidedRole;
        x.at2 = f.decidedAt;
      }
      if (it) {
        var was = it.status;
        if (was === 'pending' && r.status === 'approved' && SETUP_TYPES[r.type] && MINE[r.id])
          SETUP_DONE = true;
        Object.assign(it, f);
        if (it.rec && was !== it.status) it.rec.pend = it.status === 'approved' ? 0 : 'rej';
        if (it.atype === 'holiday' && was !== it.status) BR.ncLoad();
        if (it.fee && window.FSST) FSST[it.fee] = it.status;
      } else {
        /* a short request code like the prototype's "APR-2611-0384" (the id is a UUIDv7) */
        f.id = 'APR-' + r.id.replace(/-/g, '').slice(-8).toUpperCase();
        if ((r.payload || {}).feeKey) f.fee = r.payload.feeKey;
        Array.prototype.push.call(APPROVALS, f);
      }
    });
    APPROVALS.sort(function (a, b) {
      return String(b._t || '9').localeCompare(String(a._t || '9'));
    });
  }
  function apFetch() {
    return Promise.all([
      can('approvals.request') ? http('GET', sp('/approvals/mine')) : null,
      can('approvals.decide') ? http('GET', sp('/approvals/inbox')) : null,
    ]).then(function (v) {
      return { mine: (v[0] && v[0].items) || [], queue: (v[1] && v[1].items) || [] };
    });
  }
  function sidOfReq(id) {
    var it = APPROVALS.find(function (x) {
      return x.id === id;
    });
    return it && it.sid;
  }
  /* One toast per decision, in plain words. */
  function apTell(r) {
    var ok = r.status === 'approved';
    say(
      (ok ? 'Approved: ' : 'Rejected: ') +
        r.title +
        (ok && r.credentialsPending
          ? '. Open it in My approval requests to get the login details.'
          : ''),
    );
  }
  BR.loadApprovals = function () {
    if (!sess || !sess.school) return Promise.resolve(false);
    var before = JSON.stringify(
      APPROVALS.map(function (x) {
        return [x.sid || x.id, x.status];
      }),
    );
    /* my requests that were waiting: told when the Principal or Vice Principal decides */
    var waiting = {};
    APPROVALS.forEach(function (x) {
      if (x.sid && x.mine && x.status === 'pending') waiting[x.sid] = x;
    });
    return apFetch().then(function (r) {
      apMerge(r.mine, r.queue);
      var decided = (r.mine || []).filter(function (x) {
        return waiting[x.id] && (x.status === 'approved' || x.status === 'rejected');
      });
      decided.forEach(apTell);
      apCredentials();
      if (SETUP_DONE || decided.length) {
        SETUP_DONE = false;
        /* the school's lists (staff, students, classes) now include what was approved; the Request
           pending screen of the same request keeps working under its new id */
        var rs = S.req && sidOfReq(S.req.id);
        return BR.hydrate().then(function () {
          if (rs) {
            var again = APPROVALS.find(function (x) {
              return x.sid === rs;
            });
            if (again) S.req.id = again.id;
          }
          apCredentials();
          return true;
        });
      }
      return (
        before !==
        JSON.stringify(
          APPROVALS.map(function (x) {
            return [x.sid || x.id, x.status];
          }),
        )
      );
    });
  };
  /* Sends one request. Resolves with the request id. */
  function apRequest(type, it, payload) {
    var body = {
      type: type,
      title: it.type,
      scope: it.scope || '',
      detail: it.detail || '',
      payload: payload,
    };
    return http('POST', sp('/approvals'), body).then(function (r) {
      MINE[r.request.id] = true;
      /* the Principal's own addition applies at once: the sign-in details come back here, once */
      if (r.credentials && it.rec) {
        it.rec.u = r.credentials.username;
        it.rec.pw = r.credentials.temporaryPassword;
        CRED_ASKED[r.request.id] = true;
      }
      return r.request.id;
    });
  }
  /* Type and payload of a request the prototype adds to APPROVALS by itself (holiday, fee structure,
     timetable, academic year, setup change). */
  function apTypeOf(it) {
    var t = it.type || '';
    return {
      Admission: 'student_admission',
      Staff: /Non-teaching/i.test(t)
        ? 'non_teaching_staff_addition'
        : /Teacher addition/i.test(t)
          ? 'teacher_addition'
          : 'teacher_assignment_change',
      Setup: it.chg ? 'setup_change' : 'academic_year',
      Holiday: 'holiday',
      Finance: /allocation/i.test(t) ? 'fees_allocation' : 'fee_structure',
      Timetable: /publication/i.test(t) ? 'timetable_publication' : 'timetable',
      Leave: 'staff_leave',
      Room: 'room_swap',
      Results: 'results_publication',
    }[it.tag];
  }
  function apPayload(it) {
    var p = { cls: it.cls || '', docs: it.docs || '—' };
    var r = it.rec || {};
    if (it.tag === 'Holiday') {
      p.name = r.n || String(it.type || '').replace(/^.*?,\s*/, '');
      p.kind = r.t || '';
      p.audience = r.a || '';
      p.from = r.f || '';
      if (r.to) p.to = r.to;
      if (r.ds) p.note = r.ds;
      if (r.id) p.eventId = r.id;
    } else if (it.tag === 'Finance') {
      p.classes = it.cls || it.scope || '';
      if (it.fee) p.feeKey = String(it.fee);
    } else if (it.tag === 'Timetable') {
      p.section = it.cls || it.scope || '';
    } else if (it.tag === 'Setup') {
      if (it.chg) {
        var x = (window.CHG || []).find(function (y) {
          return y.id === it.chg;
        });
        return Object.assign(p, x ? chgPayload(x) : { err: 'This request no longer exists' });
      }
      if (it.yr) return Object.assign(p, it.yr);
      /* "Start new academic year": the year after the current one, April to March */
      var ny = +String(SETUP.start || '').slice(0, 4) + 1;
      if (!ny || ny < 2000) return { err: 'Save the current academic year first' };
      return Object.assign(p, {
        name: ny + '–' + String(ny + 1).slice(2),
        startsOn: ny + '-04-01',
        endsOn: ny + 1 + '-03-31',
        status: 'planned',
      });
    }
    return p;
  }
  /* The API change for one of the design's class / section requests (CHG: op and data d). */
  function chgPayload(x) {
    var d = x.d || {},
      cid = IDS.cls[d.c],
      sec = function (n) {
        return IDS.sec[d.c + '|' + n];
      };
    if (!IDS.year) return { err: 'Save the academic year first' };
    if (x.op === 'addClass') {
      var g = +(d.cn || (/^class\s+(\d{1,2})$/i.exec(d.nm || '') || [])[1] || 0);
      /* pre-primary grades: Nursery -2, LKG / KG1 -1, UKG / KG2 0 (before Class 1) */
      var pp = /^(nursery|(lkg|kg\s*1)|(ukg|kg\s*2))$/i.exec(String(d.nm || '').trim());
      if (pp) g = pp[1].toLowerCase() === 'nursery' ? -2 : pp[2] ? -1 : 0;
      if (!pp && !(g >= 1 && g <= 12))
        return { err: 'Only Nursery, LKG, UKG and Classes 1 to 12 can be added for now' };
      return {
        change: 'classes.bulk',
        academicYearId: IDS.year,
        classes: [{ name: d.nm, grade: g }],
        sectionNames: d.sl,
      };
    }
    if (x.op === 'addSec')
      return {
        change: 'section.create',
        academicYearId: IDS.year,
        classId: cid,
        name: d.v,
        schoolMediumId: d.m && medById(d.m) ? d.m : undefined,
      };
    if (x.op === 'editClass') {
      var q = { change: 'class.update', classId: cid, name: d.nm };
      if (d.sl) {
        q.academicYearId = IDS.year;
        q.sectionNames = d.sl;
      }
      return q;
    }
    if (x.op === 'delClass') return { change: 'class.delete', classId: cid };
    if (x.op === 'editSec') return { change: 'section.update', sectionId: sec(d.s), name: d.nv };
    if (x.op === 'delSec') return { change: 'section.delete', sectionId: sec(d.s) };
    return { err: 'Unknown change' };
  }
  BR.chgPayload = chgPayload; /* for tests */
  /* Every request the prototype adds goes to the API. Staff and student additions were sent before
     the prototype adds them (BR._nextSid); the rest are sent here. */
  function apSend(it) {
    if (!it || it.sid || !sess || !sess.school) return;
    it.by = (sess.me && sess.me.name) || it.by;
    it.mine = true;
    if (BR._nextSid) {
      it.sid = BR._nextSid;
      BR._nextSid = null;
      return;
    }
    var type = apTypeOf(it);
    if (!type) return;
    var payload = apPayload(it),
      x;
    var fail = function (m) {
      var i = APPROVALS.indexOf(it);
      if (i > -1) APPROVALS.splice(i, 1);
      if (it.rec) it.rec.pend = 0;
      if (it.chg) {
        var cx = (window.CHG || []).find(function (y) {
          return y.id === it.chg;
        });
        if (cx) CHG.splice(CHG.indexOf(cx), 1);
      }
      say('Request not sent: ' + m);
      render(true);
    };
    /* Fees are out of V1 (decision 2026-11-18): a fee structure is never sent */
    if (type === 'fee_structure') return fail('fee structures are not part of this version');
    if (payload.err) return fail(payload.err);
    apRequest(type, it, payload).then(
      function (sid) {
        it.sid = sid;
        if (it.chg) {
          x = (window.CHG || []).find(function (y) {
            return y.id === it.chg;
          });
          if (x) x.sid = sid;
        }
      },
      function (e) {
        fail(msg(e));
      },
    );
  }
  function apHook() {
    if (APPROVALS.__api) return;
    Object.defineProperty(APPROVALS, '__api', { value: true });
    APPROVALS.unshift = function () {
      var items = [].slice.call(arguments);
      var n = Array.prototype.unshift.apply(this, items);
      items.forEach(apSend);
      return n;
    };
  }
  /* Approve / reject (part 1: Admin's prototype half; part 2: Principal and Vice Principal). The
     server decides; the screen then shows its answer. A 409 says who decided first. */
  function apDecide(a, part) {
    var k = a.indexOf('reject:') === 0 ? 'reject' : 'approve',
      id = a.slice(a.indexOf(':') + 1),
      it = APPROVALS.find(function (x) {
        return x.id === id;
      });
    if (!it || !it.sid || it.status !== 'pending') return false;
    var cEl = $('#apprC'),
      c = cEl ? cEl.value.trim() : '';
    if (k === 'reject' && !c) return false;
    var close = part === 2 && window.__P2 ? __P2.closeSheet : closeSheet;
    var draw = function () {
      (part === 2 && BR._render2 ? BR._render2 : render)(true);
    };
    busy(true);
    /* decided in the request's own school (an Admin workspace's request from the inbox) */
    http(
      'POST',
      (it.sch ? '/schools/' + it.sch : sp('')) + '/approvals/' + it.sid + '/' + k,
      k === 'reject' ? { reason: c } : c ? { note: c } : {},
    ).then(
      function (r) {
        busy(false);
        close();
        apMerge(it.mine ? [r] : [], it.mine ? [] : [r]);
        if (S.stack.length && S.stack[S.stack.length - 1].indexOf('appr:') === 0) S.stack.pop();
        draw();
        say((k === 'approve' ? 'Approved. ' : 'Rejected. ') + it.by + ' notified');
      },
      function (e) {
        busy(false);
        close();
        say(msg(e));
        if (e.status === 409 || e.status === 404) {
          BR.loadApprovals().then(draw, draw);
        }
      },
    );
    return true;
  }
  /* Login details for an approved staff or student addition: asked once, for the Request pending
     screen of the person who sent it (the approval never shows a password to the approver). The
     API gives them out once per request; after that the temporary password is not shown again. */
  var CRED_ASKED = {},
    CREDS = {};
  /* Asks the API for the sign-in details of one approved request (once), keeps them on screen. */
  function credClaim(it, then) {
    if (!it || !it.sid || CRED_ASKED[it.sid]) return;
    CRED_ASKED[it.sid] = true;
    http('POST', sp('/approvals/' + it.sid + '/credentials')).then(
      function (c) {
        CREDS[it.sid] = { u: c.credentials.username, pw: c.credentials.temporaryPassword };
        it.credp = false;
        if (then) then(CREDS[it.sid]);
        redrawCred();
      },
      function (e) {
        // Given out once only (409 after that, e.g. after a reload): asking again cannot help.
        CRED_ASKED[it.sid] = !!e && (e.status === 409 || e.status === 403);
        if (e && e.status === 409) it.credp = false;
        redrawCred();
      },
    );
  }
  function redrawCred() {
    var key = S.stack.length ? S.stack[S.stack.length - 1] : '';
    if (key === 'reqpend' || key.indexOf('appr') === 0) render(true);
  }
  function apCredentials() {
    var r = S.req,
      it =
        r &&
        APPROVALS.find(function (x) {
          return x.id === r.id;
        });
    if (!it || !it.sid || it.status !== 'approved' || !r.rec || r.rec.pw) return;
    if (CRED_TYPES.indexOf(it.atype) < 0) return;
    credClaim(it, function (c) {
      r.rec.u = c.u;
      r.rec.pw = c.pw;
    });
  }
  var CRED_TYPES = ['student_admission', 'teacher_addition', 'non_teaching_staff_addition'];
  /* The request's page (Admin: My approval requests): the one-time login details of the account an
     approved request created, or the button that gets them, or where to ask if they are gone. */
  BR.credCard = function (a) {
    if (!a || !a.sid || a.status !== 'approved' || CRED_TYPES.indexOf(a.atype) < 0 || !a.mine)
      return '';
    var c = CREDS[a.sid];
    var row = function (l, v, k) {
      return (
        '<div class="row"><div class="rm"><p style="margin:0 0 2px">' +
        l +
        '</p><h3 class="crv">' +
        v +
        '</h3></div><button class="lk" data-act="apcp:' +
        a.sid +
        ':' +
        k +
        '">Copy</button></div>'
      );
    };
    if (c)
      return (
        '<span class="lbl">Login details</span><div class="card">' +
        row('Username', esc(c.u), 'u') +
        row('Password', esc(c.pw), 'p') +
        '</div><div class="btns" style="margin:-4px 0 6px">' +
        '<button class="bt ol" data-act="apcp:' +
        a.sid +
        ':all">' +
        ic('attach', 's') +
        'Copy login details</button><button class="bt ol" data-act="apdl:' +
        a.sid +
        '">' +
        ic('upload', 's dl') +
        'Download credentials</button></div>' +
        '<p class="note">Shown once. Copy or download them now; they cannot be shown again.</p>'
      );
    if (a.credp)
      return (
        '<span class="lbl">Login details</span><div class="btns" style="margin:0 0 6px"><button class="bt" data-act="apget:' +
        a.sid +
        '">' +
        ic('key', 's') +
        'Get login details</button></div>' +
        '<p class="note">Approved. The username and temporary password are shown once.</p>'
      );
    return '<p class="note">Login details were already given out. If they are lost, ask the Principal to reset the password.</p>';
  };
  /* copy / download / get, for the buttons of BR.credCard */
  function credAct(a) {
    var m = /^(apcp|apdl|apget):([^:]+)(?::(u|p|all))?$/.exec(a);
    if (!m) return false;
    var it = APPROVALS.find(function (x) {
        return x.sid === m[2];
      }),
      c = CREDS[m[2]];
    if (m[1] === 'apget') {
      credClaim(it);
      return true;
    }
    if (!it || !c) return true;
    if (m[1] === 'apdl') {
      downloadCredentials({
        n: it.who,
        role: it.atype === 'student_admission' ? 'Student' : 'Staff',
        u: c.u,
        pw: c.pw,
      });
      return true;
    }
    copyText(
      m[3] === 'u'
        ? c.u
        : m[3] === 'p'
          ? c.pw
          : BRAND.name +
            ' login for ' +
            it.who +
            '\nSchool: ' +
            SCHOOL.name +
            '\nUsername: ' +
            c.u +
            '\nPassword: ' +
            c.pw,
      m[3] === 'u' ? 'Username copied' : m[3] === 'p' ? 'Password copied' : 'Login details copied',
    );
    return true;
  }
  /* New requests and decisions from other devices show up within 15 seconds (and on focus). Screens are only
     redrawn where nothing is being typed: lists of requests, Request pending, and tab roots. */
  var apTimer = null;
  function apPoll() {
    if (apTimer || typeof setInterval !== 'function') return;
    apTimer = setInterval(function () {
      apRefresh();
    }, 15000);
    /* and as soon as the app is opened again */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) apRefresh();
    });
    window.addEventListener('focus', apRefresh);
  }
  function apRefresh() {
    if (!sess || !sess.school || !S.role || document.hidden || apBusy) return;
    apBusy = true;
    BR.loadApprovals().then(
      function (changed) {
        apBusy = false;
        if (!changed) return;
        var sh = document.getElementById('bk');
        if (sh && !sh.hidden) return;
        var key = S.stack.length ? S.stack[S.stack.length - 1] : '';
        if (!key || key === 'reqpend' || key === 'myreq' || key.indexOf('appr') === 0) {
          if ((S.role === 'principal' || S.role === 'vp') && BR._render2) BR._render2(true);
          else render(true);
        }
      },
      function () {
        apBusy = false;
      },
    );
  }
  var apBusy = false;

  /* ---------- timetable, teacher leave and substitutes (Prompt 14) ---------- */
  var LV = { h: null, c: {}, form: {}, tab: 'pending', day: null, marks: null, R: null, tt: null };
  var LV_TYPE = {
    casual: 'Casual leave',
    sick: 'Sick leave',
    earned: 'Earned leave',
    other: 'Other',
  };
  var LV_ST = {
    pending: ['wait', 'Pending'],
    approved: ['ok', 'Approved'],
    rejected: ['no', 'Rejected'],
    cancelled: ['', 'Cancelled'],
  };
  /* The Principal and Vice Principal screens are the design's other script, with their own redraw
     and sheet. */
  function lvP2() {
    return S.role === 'principal' || S.role === 'vp';
  }
  function lvDraw() {
    /* A redraw replaces the toast too: show a message that is still on screen again. */
    var shown = document.querySelector('#toast.show'),
      text = shown && shown.textContent;
    if (lvP2() && BR._render2) BR._render2(true);
    else render(true);
    if (text) say(text);
  }
  function lvSheet(html) {
    (lvP2() ? window.__P2 : LV.h).sheet(html);
  }
  function lvClose() {
    (lvP2() ? window.__P2 : LV.h).closeSheet();
  }
  /* One GET per screen, refreshed when older than 8 s; the screen redraws only if it changed. */
  function lvGet(path) {
    var e = LV.c[path] || (LV.c[path] = {});
    if (!e.busy && (!e.at || Date.now() - e.at > 8000)) {
      e.busy = true;
      http('GET', sp(path)).then(
        function (v) {
          lvDone(e, v, null);
        },
        function (x) {
          lvDone(e, null, x);
        },
      );
    }
    return e;
  }
  function lvDone(e, v, x) {
    var key = JSON.stringify([v, x && x.message]);
    e.busy = false;
    e.at = Date.now();
    if (key === e.key) return;
    e.key = key;
    e.data = v;
    e.err = x;
    lvDraw();
  }
  function lvEmpty(t) {
    return '<div class="card"><div class="empty">' + t + '</div></div>';
  }
  function lvWait(e) {
    if (e.err)
      return lvEmpty(msg(e.err)) + '<button class="bt ol w" data-act="lvRetry">Retry</button>';
    return lvEmpty('Loading…');
  }
  function lvRange(x) {
    var a = x.from || x.fromDate,
      b = x.to || x.toDate;
    return !b || a === b ? dmy(a) : dmy(a) + ' to ' + dmy(b);
  }
  /* Runs a write, then reloads the screens that were showing old data. */
  function lvSend(method, path, body, done, after) {
    function end(text) {
      busy(false);
      LV.c = {};
      lvDraw();
      say(text);
    }
    lvClose();
    busy(true);
    http(method, sp(path), body).then(
      function () {
        if (after) after();
        end(done);
      },
      function (e) {
        end(msg(e));
      },
    );
  }

  /* --- T1: apply leave and leave status --- */
  function lvLeave() {
    var h = LV.h,
      f = LV.form,
      e = lvGet('/leave/mine');
    f.type = f.type || 'casual';
    f.from = f.from || atToday();
    f.to = f.to || f.from;
    var list = !e.data
      ? lvWait(e)
      : !e.data.items.length
        ? lvEmpty('No leave requests yet.')
        : h.card(
            e.data.items.map(function (x) {
              var t = LV_ST[x.status];
              return h.row({
                t: LV_TYPE[x.leaveType] + ', ' + lvRange(x),
                d:
                  x.reason +
                  (x.status === 'rejected' ? '<br>Rejected: ' + x.rejectReason : '') +
                  (x.status === 'approved' && x.decidedByName
                    ? '<br>Approved by ' + x.decidedByName
                    : '') +
                  (x.status === 'pending'
                    ? '<br><button class="chip" data-act="lvWithdraw:' +
                      x.id +
                      '">Withdraw</button>'
                    : ''),
                end: h.st(t[0], t[1]),
              });
            }),
          );
    var options = Object.keys(LV_TYPE)
      .map(function (k) {
        return (
          '<option value="' +
          k +
          '"' +
          (k === f.type ? ' selected' : '') +
          '>' +
          LV_TYPE[k] +
          '</option>'
        );
      })
      .join('');
    return {
      title: 'Leave',
      sub: 'Apply and see the status',
      body:
        h.field('Leave type', '<select class="in" id="lvType">' + options + '</select>') +
        '<div class="two">' +
        h.field('From', h.input(f.from, '', 'date', 'lvFrom')) +
        h.field('To', h.input(f.to, '', 'date', 'lvTo')) +
        '</div>' +
        h.field(
          'Reason',
          '<textarea class="in" id="lvReason" rows="3" maxlength="300" placeholder="Short reason for your approver">' +
            escH(f.reason || '') +
            '</textarea>',
        ) +
        '<button class="bt w" data-act="lvApply">Apply for leave</button>' +
        h.sec('Your requests') +
        list,
    };
  }

  function lvDecider(view) {
    return function () {
      if (can('leave.decide')) return view.apply(this, arguments);
      return {
        title: 'Leave requests',
        body: '<div class="card"><div class="empty">You do not decide staff leave.</div></div>',
      };
    };
  }

  /* --- A1: leave requests --- */
  function lvRequests() {
    var h = LV.h,
      e = lvGet('/leave?status=' + LV.tab);
    return {
      title: 'Leave requests',
      body:
        h.tabsH(
          [
            ['pending', 'Pending'],
            ['approved', 'Approved'],
            ['rejected', 'Rejected'],
          ],
          LV.tab,
          'lvtab',
        ) +
        (!e.data
          ? lvWait(e)
          : !e.data.items.length
            ? lvEmpty('No ' + LV.tab + ' leave requests.')
            : h.card(
                e.data.items.map(function (x) {
                  return h.row({
                    av: initials(x.staffName),
                    t: x.staffName,
                    d: lvRange(x) + ' · ' + x.reason,
                    end: x.affectedPeriods + '<small>periods</small>',
                    go: 'lvd:' + x.id,
                  });
                }),
              )),
    };
  }
  function lvPeriodText(p) {
    return 'Period ' + p.periodNo + ', ' + p.from + ' to ' + p.to;
  }
  function lvPeriodRows(periods, assign) {
    var h = LV.h,
      today = atToday();
    LV.periods = periods;
    return h.card(
      periods.map(function (p, i) {
        var s = p.substitution,
          tools = '';
        if (assign && p.date >= today)
          tools =
            ' <button class="chip" data-act="lvPick:' +
            i +
            '">' +
            (s ? 'Change' : 'Assign') +
            '</button>' +
            (s ? ' <button class="chip" data-act="lvUnassign:' + s.id + '">Cancel</button>' : '');
        return h.row({
          t: p.sectionLabel + (p.subjectName ? ', ' + p.subjectName : ''),
          d:
            dmy(p.date) +
            ' · ' +
            lvPeriodText(p) +
            (p.attendancePeriod ? ' <span class="st inf">Attendance period</span>' : '') +
            (assign
              ? '<br>' +
                (s
                  ? '<span class="ok">' + s.substituteName + '</span>'
                  : '<span class="bad">Not assigned</span>') +
                tools
              : ''),
        });
      }),
    );
  }
  /* --- A2 and A3: leave detail, then assign substitutes once approved --- */
  function lvDetail(id) {
    var h = LV.h,
      e = lvGet('/leave/' + id);
    if (!e.data) return { title: 'Leave', body: lvWait(e) };
    var x = e.data,
      t = LV_ST[x.status],
      ok = x.status === 'approved';
    return {
      title: x.staffName,
      sub: LV_TYPE[x.leaveType] + ', ' + lvRange(x),
      body:
        '<div class="card pad"><p>' +
        x.reason +
        '</p><p>' +
        h.st(t[0], t[1]) +
        (x.decidedByName ? ' by ' + x.decidedByName : '') +
        '</p>' +
        (x.status === 'rejected' ? '<p class="bad">' + x.rejectReason + '</p>' : '') +
        '</div>' +
        h.sec(ok ? 'Assign substitutes' : 'Affected periods') +
        (x.periods.length
          ? lvPeriodRows(x.periods, ok)
          : lvEmpty('No timetable periods fall on these dates.')),
      dock:
        x.status === 'pending' && !x.mine
          ? '<div class="btns"><button class="bt ol" data-act="lvRejectAsk:' +
            id +
            '">Reject</button><button class="bt" data-act="lvApproveAsk:' +
            id +
            '">Approve</button></div>'
          : '',
    };
  }
  function lvConfirm(title, sub, extra, no, yes, act, tone) {
    lvSheet(
      '<h2>' +
        title +
        '</h2><p class="sub">' +
        sub +
        '</p>' +
        extra +
        '<div class="btns"><button class="bt ol" data-act="close">' +
        no +
        '</button><button class="bt' +
        (tone || '') +
        '" data-act="' +
        act +
        '">' +
        yes +
        '</button></div>',
    );
  }
  /* --- A4: free teachers, A5: confirm --- */
  function lvPick(i) {
    var p = LV.periods[i];
    LV.pick = { p: p };
    lvSheet('<h2>Free teachers</h2><p class="sub">Loading…</p>');
    http(
      'GET',
      sp(
        '/substitutions/free?date=' +
          p.date +
          '&periodNo=' +
          p.periodNo +
          (p.subjectId ? '&subjectId=' + p.subjectId : ''),
      ),
    ).then(
      function (v) {
        LV.free = v.items;
        var rows = v.items.map(function (t, n) {
          return (
            '<button class="row" data-act="lvAsk:' +
            n +
            '"><span class="ava">' +
            initials(t.fullName) +
            '</span><div class="rm"><h3>' +
            t.fullName +
            '</h3><p>' +
            (t.subjects.join(', ') || 'No subjects set') +
            (t.sameSubject ? ' <span class="st ok">same subject</span>' : '') +
            '</p></div><span class="rt">' +
            t.substitutionsToday +
            '<small>that day</small></span></button>'
          );
        });
        lvSheet(
          '<h2>Free teachers</h2><p class="sub">' +
            p.sectionLabel +
            ', Period ' +
            p.periodNo +
            ', ' +
            dmy(p.date) +
            '</p>' +
            (rows.length ? LV.h.card(rows) : lvEmpty('No teacher is free in this period.')) +
            '<div class="btns"><button class="bt ol" data-act="close">Close</button></div>',
        );
      },
      function (e) {
        lvClose();
        say(msg(e));
      },
    );
  }
  function lvAsk(n) {
    var t = LV.free[n],
      p = LV.pick.p;
    LV.pick.staffId = t.staffId;
    LV.pick.name = t.fullName;
    lvConfirm(
      'Assign ' + t.fullName + ' to ' + p.sectionLabel + ' for Period ' + p.periodNo + '?',
      dmy(p.date) + '. They are notified now.',
      '',
      'Not now',
      'Assign',
      'lvAssign',
    );
  }
  function lvAssign() {
    var x = LV.pick,
      p = x.p,
      done = x.name + ' assigned';
    if (p.substitution)
      lvSend(
        'PATCH',
        '/substitutions/' + p.substitution.id,
        { substituteStaffId: x.staffId },
        done,
      );
    else
      lvSend(
        'POST',
        '/substitutions',
        {
          date: p.date,
          sectionId: p.sectionId,
          periodNo: p.periodNo,
          substituteStaffId: x.staffId,
        },
        done,
      );
  }
  /* --- A6: today's substitutions --- */
  function lvToday() {
    var h = LV.h,
      date = atToday(),
      e = lvGet('/substitutions?date=' + date),
      m = lvGet('/attendance/daily-status?date=' + date);
    if (!e.data || !m.data) return { title: 'Today’s substitutions', body: lvWait(e.data ? m : e) };
    var d = e.data,
      marked = {},
      cls = {},
      unmarked = [];
    m.data.marked.forEach(function (x) {
      marked[x.sectionId] = x;
    });
    d.periods.forEach(function (p) {
      cls[p.sectionId] = p.sectionLabel;
    });
    Object.keys(cls).forEach(function (id) {
      if (!marked[id]) unmarked.push(cls[id]);
    });
    return {
      title: 'Today’s substitutions',
      sub: dmy(date),
      body: !d.periods.length
        ? lvEmpty('No teacher on leave has classes today.')
        : h.ms([
            [d.covered, 'Covered'],
            [d.uncovered, 'Uncovered'],
            [unmarked.length, 'Not marked'],
          ]) +
          (d.uncovered
            ? '<p class="note bad">' + d.uncovered + ' period(s) have no substitute.</p>'
            : '') +
          (unmarked.length
            ? '<p class="note bad">Attendance not marked: ' + unmarked.join(', ') + '</p>'
            : '') +
          h.sec('Periods') +
          lvPeriodRows(d.periods, true) +
          h.sec('Class attendance') +
          h.card(
            Object.keys(cls).map(function (id) {
              var x = marked[id];
              return h.row({
                t: cls[id],
                d: x ? 'Marked by ' + x.takenByName + (x.bySubstitute ? ' (Substitute)' : '') : '',
                end: x ? h.st('ok', 'Marked') : h.st('no', 'Not marked'),
              });
            }),
          ),
    };
  }

  /* --- T4 and T5: the substitute's class and its attendance --- */
  function lvClass(id) {
    var h = LV.h,
      e = lvGet('/attendance/substitute/' + id),
      mine = lvGet('/substitutions/mine?date=' + atToday());
    if (e.err && (e.err.status === 403 || e.err.status === 404))
      return {
        title: 'Substitute class',
        body: lvEmpty(
          e.err.status === 403
            ? 'Permission denied. You can open this class only on the day you cover it.'
            : 'This substitution was cancelled or is not yours.',
        ),
      };
    if (!e.data || !mine.data)
      return { title: 'Substitute class', body: lvWait(e.data ? mine : e) };
    var d = e.data,
      info =
        mine.data.items.filter(function (x) {
          return x.id === id;
        })[0] || {},
      saved = d.daily,
      edit = d.canMark;
    if (!LV.marks || LV.marks.id !== id) LV.marks = { id: id, m: {} };
    var present = 0,
      absent = 0,
      by = {};
    ((saved && saved.marks) || []).forEach(function (x) {
      by[x.studentId] = x.status;
    });
    var cells = d.roster.map(function (st) {
      var v = LV.marks.m[st.studentId] || by[st.studentId] || (edit ? 'present' : ''),
        a = v === 'absent';
      if (a) absent++;
      else if (v) present++;
      return h.row({
        av: String(st.rollNumber || '—'),
        t: st.fullName,
        end: edit
          ? '<button class="chip' +
            (a ? '' : ' on') +
            '" data-act="lvMark:' +
            st.studentId +
            ':' +
            (a ? 'present' : 'absent') +
            '">' +
            (a ? 'Absent' : 'Present') +
            '</button>'
          : v
            ? h.st(a ? 'no' : 'ok', a ? 'Absent' : 'Present')
            : '',
      });
    });
    LV.cls = { d: d, label: info.sectionLabel || '', present: present, absent: absent, by: by };
    return {
      title: info.sectionLabel || 'Substitute class',
      sub:
        'Period ' +
        d.periodNo +
        (info.subjectName ? ', ' + info.subjectName : '') +
        (info.absentStaffName ? ' · for ' + info.absentStaffName : ''),
      body:
        (saved
          ? '<p class="note">Marked by ' +
            saved.takenByName +
            (saved.bySubstitute ? ' (Substitute)' : '') +
            '</p>'
          : '') +
        (!d.attendancePeriod
          ? '<p class="note">Attendance is taken in Period 1. You can only view this class.</p>'
          : '') +
        '<div class="card" style="padding:14px"><div class="tally" style="margin-bottom:0"><span><b class="ok">' +
        present +
        '</b>present</span><span><b class="bad">' +
        absent +
        '</b>absent</span>' +
        (edit ? '<button data-act="lvReset">Reset</button>' : '') +
        '</div></div>' +
        (cells.length ? h.card(cells) : lvEmpty('No students in this class.')),
      dock:
        edit && cells.length
          ? '<div class="btns"><button class="bt" data-act="lvSaveAsk">Save attendance</button></div>'
          : '',
    };
  }
  function lvSave() {
    var c = LV.cls;
    lvSend(
      'PUT',
      '/attendance/daily',
      {
        sectionId: c.d.sectionId,
        date: c.d.date,
        marks: c.d.roster.map(function (st) {
          return {
            studentId: st.studentId,
            status: LV.marks.m[st.studentId] || c.by[st.studentId] || 'present',
          };
        }),
      },
      'Attendance saved',
      function () {
        LV.marks = null;
      },
    );
  }

  /* --- T3: substitution rows on Home, and the live timetable --- */
  function lvSubRows(items) {
    return LV.h.card(
      items.map(function (x) {
        return LV.h.row({
          ico: 'swap',
          t: x.sectionLabel + (x.subjectName ? ', ' + x.subjectName : ''),
          d:
            lvPeriodText(x) +
            ' · for ' +
            x.absentStaffName +
            ' <span class="st inf">Substitute</span>',
        });
      }),
    );
  }
  function lvSection(id) {
    var R = LV.R,
      s = ((R && R.sections) || []).filter(function (x) {
        return x.id === id;
      })[0];
    if (!s) return null;
    var c = ((R.classes && R.classes.items) || []).filter(function (x) {
      return x.id === s.classId;
    })[0];
    return { short: c ? String(c.name).replace(/^Class\s+/i, '') : '', name: s.name };
  }
  /* --- Admin timetable: the live screen is its own page in a frame and keeps its data in
     localStorage, so the school's timetable is written there and every change is sent back. --- */
  var TT_KEY = 'school_tt_v4';
  function ttToLocal(v) {
    var R = LV.R,
      classes = [],
      keyOf = {},
      cp = {},
      tt = {};
    (R.sections || []).forEach(function (s) {
      var x = lvSection(s.id),
        k = x.short + x.name;
      classes.push(k);
      keyOf[s.id] = k;
      cp[k] = v.config.periods;
    });
    var teachers = (R.staff || [])
      .filter(function (s) {
        return s.staffType === 'teaching' && s.status === 'active';
      })
      .map(function (s) {
        var sub = (s.subjects || [])[0];
        return { id: s.id, name: s.fullName, sub: sub ? sub.name : 'General', sid: sub && sub.id };
      });
    v.slots.forEach(function (s) {
      if (keyOf[s.sectionId])
        tt[keyOf[s.sectionId] + '|' + s.day + '|' + (s.periodNo - 1)] = s.staffId;
    });
    LV.tt = { keyOf: keyOf, last: v };
    localStorage.setItem(
      TT_KEY,
      JSON.stringify({
        cfg: {
          periods: v.config.periods,
          dur: v.config.periodMinutes,
          start: v.config.startsAt,
          brA: v.config.breakAfter,
          brD: v.config.breakMinutes,
        },
        teachers: teachers,
        classes: classes,
        cp: cp,
        tt: tt,
        sub: {},
        abs: {},
        pre: {},
        chk: {},
      }),
    );
    localStorage.setItem(
      'school_ui',
      JSON.stringify({ tab: 'admin', cls: classes[0], tch: teachers[0] && teachers[0].id }),
    );
  }
  function ttFromLocal(d) {
    var secOf = {},
      old = {},
      slots = [],
      subject = {};
    Object.keys(LV.tt.keyOf).forEach(function (id) {
      secOf[LV.tt.keyOf[id]] = id;
    });
    LV.tt.last.slots.forEach(function (s) {
      old[s.sectionId + '|' + s.day + '|' + s.periodNo] = s;
    });
    d.teachers.forEach(function (t) {
      subject[t.id] = t.sid || null;
    });
    Object.keys(d.tt).forEach(function (k) {
      var p = k.split('|'),
        sectionId = secOf[p[0]],
        day = +p[1],
        periodNo = +p[2] + 1;
      if (!sectionId || periodNo > d.cfg.periods) return;
      var was = old[sectionId + '|' + day + '|' + periodNo],
        /* A one-day cover marked inside the frame never changes the weekly timetable. */
        staffId = d.sub && d.sub[k] ? was && was.staffId : d.tt[k];
      if (!staffId || !(staffId in subject)) return;
      var slot = { sectionId: sectionId, day: day, periodNo: periodNo, staffId: staffId },
        sid = was && was.staffId === staffId ? was.subjectId : subject[staffId];
      if (sid) slot.subjectId = sid;
      slots.push(slot);
    });
    return {
      config: {
        periods: +d.cfg.periods,
        periodMinutes: +d.cfg.dur,
        startsAt: d.cfg.start,
        breakAfter: +d.cfg.brA,
        breakMinutes: +d.cfg.brD,
      },
      slots: slots,
    };
  }
  function ttSame(a, b) {
    function norm(v) {
      var c = v.config;
      return JSON.stringify([
        [c.periods, c.periodMinutes, c.startsAt, c.breakAfter, c.breakMinutes],
        v.slots
          .map(function (s) {
            return [s.sectionId, s.day, s.periodNo, s.staffId].join('|');
          })
          .sort(),
      ]);
    }
    return norm(a) === norm(b);
  }
  function ttPush() {
    var d;
    try {
      d = JSON.parse(localStorage.getItem(TT_KEY));
    } catch {
      return;
    }
    if (!LV.tt || !d) return;
    var body = ttFromLocal(d);
    if (ttSame(body, LV.tt.last)) return;
    http('PUT', sp('/timetable'), body).then(
      function () {
        LV.tt.last = body;
        delete LV.c['/timetable'];
        say('Timetable saved');
      },
      function (e) {
        say('Timetable not saved: ' + msg(e));
      },
    );
  }
  function ttLoad() {
    return http('GET', sp('/timetable')).then(ttToLocal, function () {
      LV.tt = null;
      localStorage.removeItem(TT_KEY);
    });
  }

  /* Teacher: the school timetable as the Admin made it, in the same page, showing only this teacher's
     periods. Read only: nothing is sent back (LV.tt stays empty). */
  function ttLoadTeacher() {
    return http('GET', sp('/timetable')).then(
      function (v) {
        ttToLocal(v);
        LV.tt = null;
        var me = LV.R && LV.R.me && LV.R.me.staff;
        try {
          var d = JSON.parse(localStorage.getItem(TT_KEY));
          if (me) {
            d.teachers = [
              {
                id: me.id,
                name: me.fullName,
                sub: ((me.subjects || [])[0] || {}).name || 'Teaching',
              },
            ];
            localStorage.setItem(TT_KEY, JSON.stringify(d));
            localStorage.setItem('school_ui', JSON.stringify({ tab: 'teacher', tch: me.id }));
          }
        } catch {
          /* keeps the page's own sample */
        }
      },
      function () {
        LV.tt = null;
      },
    );
  }
  /* What this teacher teaches: subjects, the classes they have periods in, and their own class. */
  BR.tchInfo = function () {
    var me = LV.R && LV.R.me && LV.R.me.staff;
    if (!sess || sess.role !== 'teacher' || !me) return null;
    var e = lvGet('/timetable'),
      taught = [],
      subs = (me.subjects || []).map(function (x) {
        return x.name;
      }),
      ct = me.classTeacherSectionId ? lvSection(me.classTeacherSectionId) : null;
    ((e.data && e.data.slots) || []).forEach(function (x) {
      var c = x.staffId === me.id && lvSection(x.sectionId),
        k = c && c.short + '-' + c.name;
      if (k && taught.indexOf(k) < 0) taught.push(k);
      if (k && x.subjectId) {
        var sj = ((LV.R.subjects && LV.R.subjects.items) || []).filter(function (y) {
          return y.id === x.subjectId;
        })[0];
        if (sj && subs.indexOf(sj.name) < 0) subs.push(sj.name);
      }
    });
    return {
      subjects: subs,
      taught: taught,
      ct: ct ? ct.short + '-' + ct.name : '',
    };
  };
  /* Which period is running now for this teacher (home tile). */
  function lvNowPeriod() {
    var e = lvGet('/timetable'),
      me = LV.R && LV.R.me && LV.R.me.staff;
    if (!e.data || !me) return { b: '…', s: 'Timetable' };
    var c = e.data.config,
      now = new Date(),
      m = now.getHours() * 60 + now.getMinutes(),
      day = (now.getDay() + 6) % 7,
      hm = String(c.startsAt).split(':'),
      t0 = +hm[0] * 60 + +hm[1],
      start = function (p) {
        return (
          t0 + p * c.periodMinutes + (c.breakAfter > 0 && p >= c.breakAfter ? c.breakMinutes : 0)
        );
      };
    if (day > 5) return { b: '—', s: 'No school today' };
    for (var p = 0; p < c.periods; p++) {
      if (m >= start(p) && m < start(p) + c.periodMinutes) {
        var slot = e.data.slots.filter(function (x) {
            return x.staffId === me.id && x.day === day && x.periodNo === p + 1;
          })[0],
          sec = slot && lvSection(slot.sectionId);
        return sec
          ? { b: sec.short + '-' + sec.name, s: 'Period ' + (p + 1) + ' now' }
          : { b: 'Free', s: 'Period ' + (p + 1) + ' now' };
      }
    }
    return { b: '—', s: m < t0 ? 'School not started' : 'No class now' };
  }

  /* --- Exam marks: the Admin sets up exams, a teacher enters the marks of the classes and
     subjects the timetable gives them; a submitted sheet is corrected only by the Admin. --- */
  var MK = { exam: null, key: '', v: {}, form: {} };
  function mkExams(e) {
    var items = e.data.items;
    if (
      !items.some(function (x) {
        return x.id === MK.exam;
      })
    )
      MK.exam = items.length ? items[items.length - 1].id : null;
    return LV.h.chips(
      items.map(function (x) {
        return [x.id, x.name];
      }),
      MK.exam,
      'mkexam',
    );
  }
  function mkOpen(sectionId, subjectId) {
    return 'mks:' + MK.exam + '|' + sectionId + '|' + subjectId;
  }
  /* Teacher: choose the exam, then one of my classes. */
  function mkTeacher() {
    var h = LV.h,
      e = lvGet('/exams'),
      m = lvGet('/marks/mine'),
      body;
    if (!e.data || !m.data) body = lvWait(e.data ? m : e);
    else if (!e.data.items.length) body = lvEmpty('The Admin has not created an exam yet.');
    else if (!m.data.items.length)
      body = lvEmpty('No class and subject is given to you in the timetable yet.');
    else
      body =
        mkExams(e) +
        h.sec('Your classes') +
        h.card(
          m.data.items.map(function (x) {
            return h.row({
              ico: 'pen',
              t: x.sectionLabel + ', ' + x.subjectName,
              d: 'Enter or see marks',
              go: mkOpen(x.sectionId, x.subjectId),
            });
          }),
        );
    return { title: 'Marks entry', body: body };
  }
  /* Admin: create exams, and open the sheets teachers have started. */
  function mkAdmin() {
    var h = LV.h,
      e = lvGet('/exams'),
      f = MK.form,
      body =
        h.sec('New exam') +
        h.field('Name', h.input(f.name, 'e.g. Unit Test 3', 'text', 'mkName')) +
        '<div class="two">' +
        h.field('Max marks', h.input(f.max, '50', 'number', 'mkMax')) +
        h.field('Passing marks', h.input(f.pass, '17', 'number', 'mkPass')) +
        '</div><button class="bt w" data-act="lvMkNew">Create exam</button>' +
        h.sec('Exams');
    if (!e.data) body += lvWait(e);
    else if (!e.data.items.length) body += lvEmpty('No exam yet.');
    else
      body += h.card(
        e.data.items.map(function (x) {
          return h.row({
            ico: 'doc',
            t: x.name,
            d: 'Max ' + x.maxMarks + ', passing ' + x.passMarks,
            go: 'mkex:' + x.id,
          });
        }),
      );
    return { title: 'Exam marks', body: body };
  }
  function mkExam(examId) {
    var h = LV.h,
      e = lvGet('/marks/sheets?examId=' + examId),
      body;
    MK.exam = examId;
    if (!e.data) body = lvWait(e);
    else if (!e.data.items.length)
      body = lvEmpty('No teacher has entered marks for this exam yet.');
    else
      body = h.card(
        e.data.items.map(function (x) {
          return h.row({
            t: x.sectionLabel + ', ' + x.subjectName,
            d: x.entries + ' students entered',
            end: x.status === 'submitted' ? h.st('ok', 'Submitted') : h.st('wait', 'Draft'),
            go: mkOpen(x.sectionId, x.subjectId),
          });
        }),
      );
    return { title: 'Marks by class', body: body };
  }
  function mkSheet(key) {
    var p = String(key).split('|'),
      e = lvGet('/marks/sheet?examId=' + p[0] + '&sectionId=' + p[1] + '&subjectId=' + p[2]);
    if (!e.data) return { title: 'Marks', body: lvWait(e) };
    var d = e.data,
      done = d.status === 'submitted';
    if (MK.key !== key) {
      MK.key = key;
      MK.v = {};
    }
    d.students.forEach(function (s) {
      if (!MK.v[s.studentId])
        MK.v[s.studentId] = { m: s.marks == null ? '' : String(s.marks), a: s.absent };
    });
    MK.sheet = d;
    var rows = d.students.map(function (s) {
      var v = MK.v[s.studentId];
      return (
        '<div class="mrow"><span class="faint" style="width:20px">' +
        (s.rollNumber || '—') +
        '</span><span class="rm">' +
        s.fullName +
        '</span>' +
        (d.canEdit
          ? '<button class="chip' +
            (v.a ? ' on' : '') +
            '" data-act="lvMkAbsent:' +
            s.studentId +
            '">Absent</button><input class="mk-in" inputmode="numeric" maxlength="4" data-mkv="' +
            s.studentId +
            '" value="' +
            v.m +
            '"' +
            (v.a ? ' disabled' : '') +
            ' aria-label="Marks for ' +
            s.fullName +
            '">'
          : '<b>' + (v.a ? 'Absent' : v.m || '—') + '</b>') +
        '</div>'
      );
    });
    var dock = '';
    if (d.canEdit && rows.length)
      dock = done
        ? '<div class="btns"><button class="bt" data-act="lvMkFixAsk">Save correction</button></div>'
        : '<div class="btns"><button class="bt ol" data-act="lvMkDraft">Save draft</button><button class="bt" data-act="lvMkSubmitAsk">Submit marks</button></div>';
    return {
      title: d.sectionLabel + ', ' + d.subjectName,
      sub: d.exam.name + ' · max ' + d.exam.maxMarks + ', passing ' + d.exam.passMarks,
      body:
        (done
          ? '<p class="note">Submitted.' +
            (d.canEdit
              ? ' Your changes are recorded in the audit log.'
              : ' Only the Admin can change it.') +
            '</p>'
          : '') +
        (rows.length
          ? '<div class="card">' + rows.join('') + '</div>'
          : lvEmpty('No students in this class.')),
      dock: dock,
    };
  }
  /* The entries to send, or null (with a message) when a number is wrong or, to submit, missing. */
  function mkEntries(all) {
    var d = MK.sheet,
      bad = '';
    var list = d.students.map(function (s) {
      var v = MK.v[s.studentId],
        n = v.a || v.m === '' ? null : +v.m;
      if (n != null && n > d.exam.maxMarks)
        bad = s.fullName + ': marks cannot be more than ' + d.exam.maxMarks;
      else if (all && n == null && !v.a) bad = bad || 'Enter marks or Absent for ' + s.fullName;
      return { studentId: s.studentId, marks: n, absent: v.a };
    });
    if (bad) say(bad);
    return bad ? null : list;
  }
  /* fix: the Admin's correction of a submitted sheet (its own route, marks.correct). */
  function mkSave(submit, done, fix) {
    var d = MK.sheet,
      entries = mkEntries(submit);
    if (!entries) return lvClose();
    lvSend(
      'PUT',
      fix ? '/marks/sheet/correction' : '/marks/sheet',
      {
        examId: d.exam.id,
        sectionId: d.sectionId,
        subjectId: d.subjectId,
        submit: submit,
        entries: entries,
      },
      done,
      function () {
        MK.key = '';
      },
    );
  }
  function mkAct(c, v) {
    if (c === 'lvMkNew') {
      var f = MK.form,
        max = +f.max,
        pass = +f.pass;
      if (!String(f.name || '').trim() || !(max >= 1) || f.pass === undefined || f.pass === '')
        say('Enter the name, max marks and passing marks');
      else if (pass > max) say('Passing marks cannot be more than the maximum');
      else
        lvSend(
          'POST',
          '/exams',
          { name: f.name.trim(), maxMarks: max, passMarks: pass },
          'Exam created',
          function () {
            MK.form = {};
          },
        );
    } else if (c === 'lvMkAbsent') {
      MK.v[v].a = !MK.v[v].a;
      if (MK.v[v].a) MK.v[v].m = '';
      lvDraw();
    } else if (c === 'lvMkDraft') mkSave(false, 'Draft saved');
    else if (c === 'lvMkSubmitAsk') {
      if (mkEntries(true))
        lvConfirm(
          'Submit these marks?',
          'After this only the Admin can change them.',
          '',
          'Not now',
          'Submit',
          'lvMkSubmit',
        );
    } else if (c === 'lvMkSubmit') mkSave(true, 'Marks submitted');
    else if (c === 'lvMkFixAsk') {
      if (mkEntries(true))
        lvConfirm(
          'Save this correction?',
          'The old and new marks are kept in the audit log.',
          '',
          'Not now',
          'Save',
          'lvMkFix',
        );
    } else if (c === 'lvMkFix') mkSave(true, 'Marks corrected', true);
    else return false;
    return true;
  }
  function mkInput(t) {
    var k = { mkName: 'name', mkMax: 'max', mkPass: 'pass' }[t.id];
    if (k) MK.form[k] = t.value;
    if (t.dataset && t.dataset.mkv) {
      t.value = t.value.replace(/\D/g, '');
      MK.v[t.dataset.mkv].m = t.value;
    }
  }

  /* --- Assignments: a teacher gives work to a class, section and subject of their timetable, ticks
     who did it and, when the work carries marks, enters them. Others only look. --- */
  var HW = { form: {}, key: '', v: {} };
  function hwList() {
    var h = LV.h,
      teacher = can('homework.manage'),
      e = lvGet('/homework'),
      body = teacher ? '<button class="bt w" data-go="hwadd">New assignment</button>' : '';
    function rows(list) {
      return h.card(
        list.map(function (x) {
          return h.row({
            ico: 'doc',
            t: x.title,
            d: x.sectionLabel + ' · ' + x.subjectName + ', due ' + dmy(x.dueDate),
            end: x.done + '/' + x.students + '<small>done</small>',
            go: 'hwd:' + x.id,
          });
        }),
      );
    }
    if (!e.data) body += lvWait(e);
    else if (!e.data.items.length) body += lvEmpty('No assignment yet.');
    else {
      var today = atToday(),
        open = e.data.items.filter(function (x) {
          return x.dueDate >= today;
        }),
        closed = e.data.items.filter(function (x) {
          return x.dueDate < today;
        });
      if (open.length) body += h.sec('Open') + rows(open.reverse());
      if (closed.length) body += h.sec('Closed') + rows(closed);
    }
    return { title: 'Assignments', body: body };
  }
  function hwSelect(id, options, value) {
    return (
      '<select class="in" id="' +
      id +
      '">' +
      options
        .map(function (o) {
          return (
            '<option value="' +
            o[0] +
            '"' +
            (o[0] === value ? ' selected' : '') +
            '>' +
            o[1] +
            '</option>'
          );
        })
        .join('') +
      '</select>'
    );
  }
  /* The distinct values of one field, as dropdown options. */
  function hwOptions(list, value, label) {
    var seen = {},
      out = [];
    list.forEach(function (x) {
      if (seen[x[value]]) return;
      seen[x[value]] = 1;
      out.push([x[value], x[label]]);
    });
    return out;
  }
  function hwPick(list, key, field) {
    var f = HW.form;
    if (
      !list.some(function (x) {
        return x[field] === f[key];
      })
    )
      f[key] = list[0][field];
    return list.filter(function (x) {
      return x[field] === f[key];
    });
  }
  function hwAdd() {
    var h = LV.h,
      e = lvGet('/homework/targets'),
      f = HW.form;
    if (!e.data) return { title: 'New assignment', body: lvWait(e) };
    var all = e.data.items;
    if (!all.length)
      return {
        title: 'New assignment',
        body: lvEmpty('No class and subject is given to you in the timetable yet.'),
      };
    var inClass = hwPick(all, 'cls', 'className'),
      inSection = hwPick(inClass, 'section', 'sectionId');
    HW.target = hwPick(inSection, 'subject', 'subjectId')[0];
    f.due = f.due || atToday();
    return {
      title: 'New assignment',
      body:
        '<div class="two">' +
        h.field('Class', hwSelect('hwClass', hwOptions(all, 'className', 'className'), f.cls)) +
        h.field(
          'Section',
          hwSelect('hwSection', hwOptions(inClass, 'sectionId', 'sectionName'), f.section),
        ) +
        '</div>' +
        h.field(
          'Subject',
          hwSelect('hwSubject', hwOptions(inSection, 'subjectId', 'subjectName'), f.subject),
        ) +
        '<p class="note">' +
        HW.target.students +
        ' students will get this assignment.</p>' +
        h.field('Title', h.input(f.title, 'e.g. Exercise 7.3, Q1 to Q8', 'text', 'hwTitle')) +
        h.field(
          'Details',
          '<textarea class="in" id="hwDetails" rows="3" maxlength="2000" placeholder="What should students do?">' +
            escH(f.details || '') +
            '</textarea>',
          true,
        ) +
        h.field('Due date', h.input(f.due, '', 'date', 'hwDue')) +
        h.field('Marks', h.input(f.max, 'Leave empty for no marks', 'number', 'hwMax'), true),
      dock: '<div class="btns"><button class="bt" data-act="lvHwAsk">Assign to class</button></div>',
    };
  }
  function hwOne(id) {
    var e = lvGet('/homework/' + id);
    if (!e.data) return { title: 'Assignment', body: lvWait(e) };
    var d = e.data,
      marked = d.maxMarks != null;
    if (HW.key !== id) {
      HW.key = id;
      HW.v = {};
    }
    d.students.forEach(function (s) {
      if (!HW.v[s.studentId])
        HW.v[s.studentId] = { done: s.done, m: s.marks == null ? '' : String(s.marks) };
    });
    HW.one = d;
    var count = 0,
      rows = d.students.map(function (s) {
        var v = HW.v[s.studentId];
        if (v.done) count++;
        return (
          '<div class="mrow"><span class="faint" style="width:20px">' +
          (s.rollNumber || '—') +
          '</span><span class="rm">' +
          s.fullName +
          '</span>' +
          (d.canRecord
            ? '<button class="chip' +
              (v.done ? ' on' : '') +
              '" data-act="lvHwDone:' +
              s.studentId +
              '">' +
              (v.done ? 'Done' : 'Not done') +
              '</button>' +
              (marked
                ? '<input class="mk-in" inputmode="numeric" maxlength="4" data-hwv="' +
                  s.studentId +
                  '" value="' +
                  v.m +
                  '" aria-label="Marks for ' +
                  s.fullName +
                  '">'
                : '')
            : '<b>' + (v.done ? 'Done' : 'Not done') + (v.m ? ' · ' + v.m : '') + '</b>') +
          '</div>'
        );
      });
    return {
      title: d.title,
      sub: d.sectionLabel + ' · ' + d.subjectName + ', due ' + dmy(d.dueDate),
      body:
        (d.details ? '<div class="card pad">' + d.details + '</div>' : '') +
        '<p class="note">' +
        count +
        ' of ' +
        d.students.length +
        ' done' +
        (marked ? '. Marks out of ' + d.maxMarks + ' (optional).' : '.') +
        '</p>' +
        (rows.length
          ? '<div class="card">' + rows.join('') + '</div>'
          : lvEmpty('No students in this class.')),
      dock:
        d.canRecord && rows.length
          ? '<div class="btns"><button class="bt" data-act="lvHwSave">Save</button></div>'
          : '',
    };
  }
  function hwAct(c, v) {
    var f = HW.form;
    if (c === 'lvHwAsk') {
      var max = String(f.max || '');
      if (!String(f.title || '').trim()) say('Write a title');
      else if (!f.due || f.due < atToday()) say('Choose a due date from today');
      else if (max && !(+max >= 1 && +max <= 1000)) say('Marks must be between 1 and 1000');
      else
        lvConfirm(
          'Assign to ' + HW.target.students + ' students?',
          HW.target.className +
            ' ' +
            HW.target.sectionName +
            ' · ' +
            HW.target.subjectName +
            ', due ' +
            dmy(f.due),
          '',
          'Not now',
          'Assign',
          'lvHwSend',
        );
    } else if (c === 'lvHwSend') {
      var body = {
        sectionId: HW.target.sectionId,
        subjectId: HW.target.subjectId,
        title: f.title.trim(),
        details: f.details || '',
        dueDate: f.due,
      };
      if (f.max) body.maxMarks = +f.max;
      lvSend('POST', '/homework', body, 'Assignment given', function () {
        HW.form = {};
        S.stack.pop();
      });
    } else if (c === 'lvHwDone') {
      HW.v[v].done = !HW.v[v].done;
      lvDraw();
    } else if (c === 'lvHwSave') {
      var over = false,
        records = HW.one.students.map(function (s) {
          var x = HW.v[s.studentId],
            r = { studentId: s.studentId, done: x.done };
          if (x.m !== '') {
            r.marks = +x.m;
            if (r.marks > HW.one.maxMarks) over = true;
          }
          return r;
        });
      if (over) say('Marks cannot be more than ' + HW.one.maxMarks);
      else
        lvSend(
          'PUT',
          '/homework/' + HW.key + '/records',
          { records: records },
          'Saved',
          function () {
            HW.key = '';
          },
        );
    } else return false;
    return true;
  }
  function hwInput(t) {
    var k = { hwTitle: 'title', hwDetails: 'details', hwDue: 'due', hwMax: 'max' }[t.id],
      pick = { hwClass: 'cls', hwSection: 'section', hwSubject: 'subject' }[t.id];
    if (k) HW.form[k] = t.value;
    if (pick) {
      HW.form[pick] = t.value;
      lvDraw();
    }
    if (t.dataset && t.dataset.hwv) {
      var v = HW.v[t.dataset.hwv];
      t.value = t.value.replace(/\D/g, '');
      v.m = t.value;
    }
  }

  /* --- T2: the bell shows the person's in-app notifications --- */
  var NT_ICO = { homework: 'doc', leave: 'clock', substitution: 'swap', attendance: 'chk' };
  function lvBell() {
    if (!LV.h || !sess || !can('notifications.read') || sess.role === 'principal') return;
    http('GET', sp('/notifications')).then(
      function (v) {
        var list = v.items.map(function (n, i) {
            return {
              id: i + 1,
              nid: n.id,
              ico: NT_ICO[String(n.kind).split('.')[0]] || 'bell',
              t: n.title,
              d: (n.body ? n.body + ' · ' : '') + dmy(String(n.createdAt).slice(0, 10)),
              read: !!n.readAt,
            };
          }),
          key = JSON.stringify(list);
        if (key === LV.bell) return;
        LV.bell = key;
        var L = LV.h.NOTIFS;
        L.splice.apply(L, [0, L.length].concat(list));
        /* The Vice Principal's page is the design's second app: same list, its own shape. */
        var L2 = LV.n2 && LV.n2[sess.role];
        if (L2)
          L2.splice.apply(
            L2,
            [0, L2.length].concat(
              list.map(function (n) {
                return { ico: n.ico, t: n.t, d: n.d, read: n.read };
              }),
            ),
          );
        /* Redraw only where nothing is being typed. */
        var el = document.activeElement;
        if (!el || !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) render(true);
      },
      function () {},
    );
  }
  function lvRead(a) {
    var n = LV.h.NOTIFS.filter(function (x) {
        return x.id === +a.slice(6);
      })[0],
      path =
        a === 'nAllRead'
          ? '/notifications/read-all'
          : n && n.nid && '/notifications/' + n.nid + '/read';
    if (path) http('POST', sp(path)).catch(function () {});
  }

  /* --- Play Store (docs/play-store/AUDIT.md finding 4, decided by the user 2026-12-12): no
     design sample data in live mode. Audit log, Results and Attendance read the API; screens with
     no backend yet show the design's own "Coming soon" card (the Community pattern), no numbers.
     Every tab and menu item stays. --- */
  function soon(title, what) {
    return function () {
      return {
        title: title,
        sub: 'Coming soon',
        body: '<div class="card empty">' + what + ' are coming soon.</div>',
      };
    };
  }
  BR.soon = function (title, what) {
    return soon(title, what)();
  };
  /* "26 Nov, 10:02 am", as the design writes times. */
  function dmyTime(iso) {
    var d = new Date(iso),
      h = d.getHours(),
      m = String(d.getMinutes()).padStart(2, '0');
    return (
      dmy(iso.slice(0, 10)).replace(/ \d{4}$/, '') +
      ', ' +
      (h % 12 || 12) +
      ':' +
      m +
      (h < 12 ? ' am' : ' pm')
    );
  }
  var AU_FIELD = {
    status: 'Status',
    sectionId: 'Section',
    fullName: 'Name',
    dateOfBirth: 'Date of birth',
  };
  var AU_ACTION = {
    'students.created': 'Student added',
    'students.updated': 'Student record changed',
    'students.enrolled': 'Class and section set',
    'students.password_reset': 'New temporary password',
  };
  function auValue(k, v) {
    if (v == null || v === '') return '—';
    if (k === 'sectionId') {
      var x = lvSection(v);
      return x ? escH(x.short + '-' + x.name) : '—';
    }
    return escH(String(v).replace(/_/g, ' '));
  }
  /* Admin Audit log tab: changes to student records, from GET /audit-logs?module=students. */
  function auditLog() {
    var e = lvGet('/audit-logs?module=students&limit=50'),
      body;
    if (!e.data) body = lvWait(e);
    else if (!e.data.items.length) body = lvEmpty('No changes to student records yet.');
    else
      body = e.data.items
        .map(function (a) {
          var o = a.oldValue || {},
            n = a.newValue || {},
            keys = Object.keys(n).concat(
              Object.keys(o).filter(function (k) {
                return !(k in n);
              }),
            ),
            diff = keys
              .map(function (k) {
                return (
                  '<span class="mut">' +
                  (AU_FIELD[k] || escH(k)) +
                  '</span><span>' +
                  (k in o ? '<span class="o">' + auValue(k, o[k]) + '</span>&nbsp; ' : '') +
                  '<span class="n">' +
                  auValue(k, n[k]) +
                  '</span></span>'
                );
              })
              .join('');
          return (
            '<div class="card pad"><h3 style="font-size:14px;font-weight:600">' +
            (AU_ACTION[a.action] || escH(a.action)) +
            '</h3><p class="faint">' +
            (a.actorName || 'Someone') +
            ', ' +
            dmyTime(a.createdAt) +
            '</p>' +
            (diff || a.reason
              ? '<div class="diff">' +
                diff +
                (a.reason ? '<span class="mut">Reason</span><span>' + a.reason + '</span>' : '') +
                '</div>'
              : '') +
            '</div>'
          );
        })
        .join('');
    return { title: 'Audit log', sub: 'Changes to student records', body: body };
  }
  /* Admin Results tab: the year's exams from GET /exams; a row opens its marks by class. */
  function resultsTab() {
    var h = LV.h,
      e = lvGet('/exams'),
      body;
    if (!e.data) body = lvWait(e);
    else if (!e.data.items.length) body = lvEmpty('No exam yet. Create one in Exams and marks.');
    else
      body = h.card(
        e.data.items.map(function (x) {
          return h.row({
            ico: 'doc',
            t: x.name,
            d: 'Max ' + x.maxMarks + ', passing ' + x.passMarks,
            end: x.resultsPublishedAt ? h.st('ok', 'Published') : h.st('', 'Not published'),
            go: 'mkex:' + x.id,
          });
        }),
      );
    return {
      title: 'Results',
      sub: 'Exam results',
      body:
        body +
        '<p class="note">Teachers enter marks, Principal or VP publish, then results reach students.</p>',
    };
  }
  /* Admin Attendance: today's daily sheets per section (GET /attendance/daily-status). */
  function attAdmin() {
    var h = LV.h,
      tab = (S.seg && S.seg.attT) || 's',
      tabs =
        '<div class="tabs">' +
        [
          ['s', 'Students'],
          ['t', 'Staff'],
        ]
          .map(function (x) {
            return (
              '<button class="' +
              (tab === x[0] ? 'on' : '') +
              '" data-act="attT:' +
              x[0] +
              '">' +
              x[1] +
              '</button>'
            );
          })
          .join('') +
        '</div>',
      day = atToday(),
      v = { title: 'Attendance', sub: dmy(day) };
    if (tab === 't') {
      v.body = tabs + lvEmpty('Staff attendance is not recorded in the app yet.');
      return v;
    }
    var e = lvGet('/attendance/daily-status?date=' + day);
    if (!e.data) {
      v.body = tabs + lvWait(e);
      return v;
    }
    var by = {},
      p = 0,
      t = 0;
    e.data.marked.forEach(function (m) {
      by[m.sectionId] = m;
      p += m.present;
      t += m.total;
    });
    var secs = ((LV.R && LV.R.sections) || []).map(function (s) {
        var x = lvSection(s.id);
        return { id: s.id, label: x ? x.short + '-' + x.name : s.name };
      }),
      left = secs.filter(function (s) {
        return !by[s.id];
      });
    v.body =
      tabs +
      h.ms([
        [String(p), 'Present'],
        [String(t - p), 'Absent'],
        [String(left.length), 'Not marked'],
      ]) +
      h.sec('Sections') +
      (secs.length
        ? h.card(
            secs.map(function (s) {
              var m = by[s.id];
              return h.row({
                t: 'Class ' + escH(s.label),
                d: m
                  ? 'Marked by ' +
                    (m.takenByName || 'a teacher') +
                    (m.bySubstitute ? ' (substitute)' : '')
                  : 'Not marked yet',
                end: m
                  ? m.present + '/' + m.total + '<small>present</small>'
                  : h.st('wait', 'Not marked'),
              });
            }),
          )
        : lvEmpty('No sections yet.'));
    return v;
  }
  /* Profile of a non-teaching staff member: what the school's records hold, nothing invented. */
  function staffProfile() {
    var me = (sess && sess.me) || {},
      R = LV.R || {},
      k = {};
    k['Name'] = escH(me.name || '—');
    k['Username'] = escH(me.username || '—');
    if (me.phone) k['Mobile'] = escH(me.phone);
    k['School'] = escH((R.school && R.school.name) || (window.SCHOOL && SCHOOL.name) || '—');
    return {
      title: 'My profile',
      body:
        '<div class="card pad kvw">' +
        Object.keys(k)
          .map(function (x) {
            return '<div class="kv"><span>' + x + '</span><b>' + k[x] + '</b></div>';
          })
          .join('') +
        '</div>',
    };
  }
  function lvHonest(h) {
    var V = h.V,
      staffHome = V['staff.home'],
      comm = V.comm;
    V.audit = auditLog;
    V.exams_a = resultsTab;
    V.exres = soon('Results by class', 'Results by class');
    V.att_a = attAdmin;
    V['admin.fees'] = soon('Pending fees', 'Fee records');
    V.feestr = soon('Fee structure', 'Fee structures');
    V.reports = V.rep = soon('Reports', 'Reports');
    V.docs = soon('Documents', 'Documents');
    V.examtt = V.examdet = V.examadd = soon('Exam timetable', 'Exam timetables');
    V.promo = soon('Transfer and promotion', 'Transfers and promotions');
    V['staff.tasks'] = V.task = soon('Tasks', 'Tasks');
    V['staff.assets'] = V.asset = V.dmg = soon('Assets', 'Assets and damage reports');
    V.satt = soon('My attendance', 'Staff check-in and attendance');
    V.tsyll = V.tsylc = V.tsyll1 = soon('Syllabus', 'Syllabus progress');
    V.texam = soon('Exam timetable', 'Exam timetables');
    V.classperf = soon('Student performance', 'Class performance reports');
    V.staffperf = soon('Staff performance', 'Staff performance reports');
    V.perf = soon('Academic performance', 'Exam results and rankings');
    V.profile = staffProfile;
    V['teacher.homework'] = V.tassign;
    /* Menu subtitles that were sample counts. */
    (h.MORE.teacher || []).forEach(function (g) {
      if (/^My class/.test(g[0])) {
        g[0] = 'My class';
        g[1].forEach(function (x) {
          if (x[0] === 'classperf') x[3] = 'Coming soon';
        });
      }
    });
    (h.MORE.admin || []).forEach(function (g) {
      g[1].forEach(function (x) {
        if (x[0] === 'myreq') x[3] = 'Requests you sent';
        if (x[0] === 'promo') x[3] = 'Coming soon';
      });
    });
    /* Communication: the "Recent" list was sample notices and circulars. */
    V.comm = function () {
      var v = comm.apply(this, arguments);
      v.body = v.body.replace(/<div class="sec"><h2>Recent[\s\S]*$/, '');
      return v;
    };
    /* Non-teaching home: no invented check-in, month figures or tasks. */
    V['staff.home'] = function () {
      var v = staffHome.apply(this, arguments);
      v.body =
        lvEmpty('Staff attendance is not recorded in the app yet.') +
        h.sec('Today’s tasks') +
        '<div class="card empty">Tasks are coming soon.</div>' +
        (v.body.indexOf('<div class="sk') > -1
          ? v.body.slice(v.body.indexOf('<div class="sk'))
          : '');
      return v;
    };
  }

  /* Teacher home (Play Store finding 4): today's periods, the period card and the tiles from the
     API instead of the design's sample day; nothing shown that is not known. */
  function tchToday() {
    var e = lvGet('/timetable'),
      me = LV.R && LV.R.me && LV.R.me.staff,
      now = new Date(),
      day = (now.getDay() + 6) % 7,
      out = [];
    if (!e.data || !me || day > 5) return out;
    var c = e.data.config,
      hm = String(c.startsAt).split(':'),
      t0 = +hm[0] * 60 + +hm[1],
      m = now.getHours() * 60 + now.getMinutes(),
      subj = {};
    ((LV.R.subjects && LV.R.subjects.items) || []).forEach(function (x) {
      subj[x.id] = x.name;
    });
    for (var p = 0; p < c.periods; p++) {
      var st =
          t0 + p * c.periodMinutes + (c.breakAfter > 0 && p >= c.breakAfter ? c.breakMinutes : 0),
        slot = e.data.slots.filter(function (x) {
          return x.staffId === me.id && x.day === day && x.periodNo === p + 1;
        })[0],
        sec = slot && lvSection(slot.sectionId);
      out.push({
        n: 'P' + (p + 1),
        tm: (Math.floor(st / 60) % 12 || 12) + ':' + String(st % 60).padStart(2, '0'),
        c: sec ? sec.short + '-' + sec.name : '',
        s: slot ? subj[slot.subjectId] || '' : '',
        now: m >= st && m < st + c.periodMinutes,
      });
    }
    return out;
  }
  function tchHonest(v) {
    var day = tchToday(),
      mine = day.filter(function (p) {
        return p.c;
      }),
      hw = lvGet('/homework'),
      due = hw.data
        ? String(
            hw.data.items.filter(function (x) {
              return x.dueDate >= atToday();
            }).length,
          )
        : '—';
    v.body = v.body.replace(/<div class="periods">[\s\S]*?(?=<div class="card pad")/, function () {
      return mine.length
        ? '<div class="periods">' +
            day
              .map(function (p) {
                return (
                  '<div class="per' +
                  (p.now ? ' now' : '') +
                  '"><div class="n">' +
                  (p.now ? 'Now, ' : p.n + ', ') +
                  p.tm +
                  '</div>' +
                  (p.c
                    ? '<div class="c">' +
                      escH(p.c) +
                      '</div><div class="sj">' +
                      escH(p.s) +
                      '</div>'
                    : '<div class="c na">Not assigned</div>') +
                  '</div>'
                );
              })
              .join('') +
            '</div>'
        : '';
    });
    var cur = day.filter(function (p) {
      return p.now && p.c;
    })[0];
    v.body = v.body
      .replace(
        /<p class="faint">10:45 – 11:30<\/p>/,
        '<p class="faint">' + (cur ? 'Now' : 'No class right now') + '</p>',
      )
      .replace(
        />8-B Mathematics<\/h3>/,
        '>' + (cur ? escH(cur.c + ' ' + cur.s) : 'Your timetable') + '</h3>',
      );
    var tile = function (go, val) {
      v.body = v.body.replace(
        new RegExp('(data-go="' + go + '"[^>]*><span[^>]*>)<b>[^<]*</b>'),
        '$1<b>' + val + '</b>',
      );
    };
    tile('tab:homework', due);
    tile('tsyll', '—');
    tile('texam', '—');
    return v;
  }

  /* Principal and Vice Principal (the design's second app): the same honest screens. */
  BR.lv2 = function (h) {
    var V = h.V;
    V.perf = soon('Academic performance', 'Exam results and rankings');
    V.staffperf = soon('Staff performance', 'Staff performance reports');
    V.classperf = soon('Student performance', 'Class performance reports');
    V.lesson = soon('Lesson plans', 'Lesson plans');
    V.reports = soon('Reports', 'Reports');
    V.docs = soon('Documents', 'Documents');
    /* No sample notifications: the bell lists the person's own (lvBell), none for now otherwise. */
    h.NOTIFS.principal.length = 0;
    h.NOTIFS.vp.length = 0;
    LV.n2 = h.NOTIFS;
  };
  /* My profile (Principal, VP): only what the account holds. */
  BR.myKv = function (role, code) {
    var me = (sess && sess.me) || {},
      k = { Designation: role };
    k['Registered mobile'] = me.phone ? escH(me.phone) : '—';
    if (me.username) k.Username = escH(me.username);
    k['School code'] = code;
    return k;
  };

  /* Called by the design's script once its views and helpers exist. */
  BR.lv = function (h) {
    LV.h = h;
    var V = h.V,
      adminHome = V['admin.home'],
      teacherHome = V['teacher.home'];
    /* The design's menu shows an invented leave balance and a second way to ask for cover. */
    var me = h.MORE.teacher[h.MORE.teacher.length - 1][1];
    me.splice(0, me.length, ['leave', 'Leave', 'clock', 'Apply and see the status']);
    V.leave = V['staff.leave'] = lvLeave;
    /* Deciding staff leave needs leave.decide (Principal, VP); without it the screen is closed. */
    V.lvreq = lvDecider(lvRequests);
    V.lvd = lvDecider(lvDetail);
    V.lvtoday = lvToday;
    V.lvsub = lvClass;
    V.marks = V['teacher.marks'] = mkTeacher;
    V.mkadmin = mkAdmin;
    V.mkex = mkExam;
    V.mks = mkSheet;
    V.tassign = V.hwall = hwList;
    V.hwadd = hwAdd;
    V.hwd = hwOne;
    lvHonest(h);
    V['admin.home'] = function () {
      var v = adminHome.apply(this, arguments);
      v.body =
        h.sec('Teacher leave') +
        h.card([
          /* Only members who decide staff leave (Principal, VP) see the requests (2026-12-09). */
          can('leave.decide')
            ? h.row({ ico: 'clock', t: 'Leave requests', d: 'Approve or reject', go: 'lvreq' })
            : '',
          h.row({
            ico: 'swap',
            t: 'Today’s substitutions',
            d: 'Covered periods and attendance',
            go: 'lvtoday',
          }),
        ]) +
        h.sec('Assignments') +
        h.card([h.row({ ico: 'doc', t: 'Assignments', d: 'Given by teachers', go: 'hwall' })]) +
        h.sec('Exam marks') +
        h.card([
          h.row({
            ico: 'pen',
            t: 'Exams and marks',
            d: 'Create exams, see and correct marks',
            go: 'mkadmin',
          }),
        ]) +
        v.body;
      return v;
    };
    V['teacher.home'] = function () {
      var v = teacherHome.apply(this, arguments);
      /* Real substitution periods when there are any, else a sample row. */
      var e = sess ? lvGet('/substitutions/mine?date=' + atToday()) : {};
      /* Bold, larger tile labels (user's request 2026-12-08). */
      v.body = v.body.replace(
        '<div class="grid">',
        '<style>.tchtiles{gap:8px}.tchtiles .tile{min-height:86px;padding:16px 14px}.tchtiles .tile b{font-size:25px;margin:0}.tchtiles .tile small{font-size:14px;font-weight:600;color:inherit;line-height:1.3}.periods .per{width:100px;min-height:0;height:auto;padding:7px 9px}.periods .per .n{font-size:13px;font-weight:800;white-space:nowrap}.periods .per .c{font-size:18px;margin:1px 0 0}.periods .per .sj{font-size:11px}.periods{align-items:stretch}.periods .per{text-align:center}.periods .per .c.na{font-size:12px;line-height:22px;white-space:nowrap}</style><div class="grid tchtiles">',
      );
      /* An empty period: small text, one line (user's request 2026-12-08). */
      v.body = v.body.replace(
        /<div class="c">(?:<span[^>]*>)?Not assigned(?:<\/span>)?<\/div>/g,
        '<div class="c na">Not assigned</div>',
      );
      /* The Timetable tile shows the period running now (user's request 2026-12-08). */
      var np = sess && sess.role === 'teacher' ? lvNowPeriod() : { b: '8-B', s: 'Period 4 now' };
      v.body = v.body.replace(
        /(data-go="tt"[^>]*><span[^>]*>)<b>[^<]*<\/b><small>[^<]*<\/small>/,
        function (_, head) {
          return head + '<b>' + np.b + '</b><small>' + np.s + '</small>';
        },
      );
      /* The "Your class" list is not shown (user's request 2026-12-08). */
      v.body = v.body.replace(
        /<div class="sec"><h2>Your class, [\s\S]*?(?=<div class="sec"><h2>Substitution today)/,
        '',
      );
      v.body = v.body.replace(
        /<div class="sec"><h2>Substitution today<\/h2>[\s\S]*?(?=<div class="sec"><h2>Notices|$)/,
        function () {
          return (
            h.sec('Substitution today') +
            (e.data && e.data.items.length
              ? lvSubRows(e.data.items)
              : lvEmpty('No substitution for you today.'))
          );
        },
      );
      return tchHonest(v);
    };
  };
  function lvListen() {
    var later;
    setInterval(lvBell, 30000);
    window.addEventListener('storage', function (e) {
      if (e.key !== TT_KEY || !e.newValue) return;
      clearTimeout(later);
      later = setTimeout(ttPush, 800);
    });
    document.addEventListener(
      'click',
      function (e) {
        var b = e.target.closest && e.target.closest('[data-lvtab],[data-lvday],[data-mkexam]');
        if (!b || !sess) return;
        if (b.dataset.mkexam) MK.exam = b.dataset.mkexam;
        else if (b.dataset.lvtab) LV.tab = b.dataset.lvtab;
        else LV.day = +b.dataset.lvday;
        render(true);
      },
      true,
    );
    document.addEventListener('input', function (e) {
      var k = { lvType: 'type', lvFrom: 'from', lvTo: 'to', lvReason: 'reason' }[e.target.id];
      if (k) LV.form[k] = e.target.value;
      mkInput(e.target);
      hwInput(e.target);
    });
  }
  function lvBoot(R) {
    LV.R = R;
    LV.c = {};
    LV.form = {};
    LV.marks = null;
    MK.key = '';
    MK.exam = null;
    HW.key = '';
    HW.form = {};
    LV.day = null;
    LV.bell = '';
    if (!LV.on) {
      LV.on = true;
      lvListen();
    }
    lvBell();
    return sess.role === 'admin' && can('timetable.manage')
      ? ttLoad()
      : sess.role === 'teacher'
        ? ttLoadTeacher()
        : null;
  }
  function lvAct(a) {
    var i = a.indexOf(':'),
      c = i < 0 ? a : a.slice(0, i),
      v = i < 0 ? '' : a.slice(i + 1);
    if (mkAct(c, v) || hwAct(c, v)) return true;
    /* Profile → Delete account (Google Play; AUDIT.md finding 8): confirm, then file the request. */
    if (c === 'lvDelAcct') {
      lvSheet(
        '<h2>Delete account</h2><p class="sub">We delete your sign-in account: the name on it, username, mobile number, email and password, and every device is signed out. Your school’s records (attendance, marks, leave) stay with the school.</p>' +
          '<p class="sub">We reply within 7 days and complete the deletion within 30 days.' +
          (lvP2()
            ? ' To delete the whole school, write to us from the email on the deletion web page.'
            : '') +
          '</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt del" data-act="lvDelAcctY">Request deletion</button></div>',
      );
      return true;
    }
    if (c === 'lvDelAcctY') {
      busy(true);
      http('POST', '/me/deletion-request', {}).then(
        function () {
          busy(false);
          lvClose();
          say('Request received. We will reply within 7 days.');
        },
        function (e) {
          busy(false);
          say(msg(e));
        },
      );
      return true;
    }
    if (c === 'lvRetry') {
      LV.c = {};
      lvDraw();
    } else if (c === 'lvApply') {
      var f = LV.form;
      if (!String(f.reason || '').trim()) say('Write a short reason');
      else if (f.to < f.from) say('The To date is before the From date');
      else
        lvSend(
          'POST',
          '/leave',
          { leaveType: f.type, from: f.from, to: f.to, reason: f.reason.trim() },
          'Leave request sent',
          function () {
            LV.form = {};
          },
        );
    } else if (c === 'lvWithdraw')
      lvSend('POST', '/leave/' + v + '/cancel', undefined, 'Request withdrawn');
    else if (c === 'lvApproveAsk')
      lvConfirm(
        'Approve this leave?',
        'You can then assign substitutes for the affected periods.',
        '',
        'Not now',
        'Approve',
        'lvApprove:' + v,
      );
    else if (c === 'lvApprove')
      lvSend('POST', '/leave/' + v + '/approve', undefined, 'Leave approved');
    else if (c === 'lvRejectAsk')
      lvConfirm(
        'Reject this leave?',
        'The teacher sees your reason.',
        '<textarea class="in" id="lvWhy" rows="3" maxlength="300" placeholder="Reason (required)"></textarea>',
        'Not now',
        'Reject',
        'lvReject:' + v,
        ' dg',
      );
    else if (c === 'lvReject') {
      var why = val('lvWhy');
      if (!why) say('Write the reason for rejecting');
      else lvSend('POST', '/leave/' + v + '/reject', { reason: why }, 'Leave rejected');
    } else if (c === 'lvPick') lvPick(+v);
    else if (c === 'lvAsk') lvAsk(+v);
    else if (c === 'lvAssign') lvAssign();
    else if (c === 'lvUnassign')
      lvConfirm(
        'Cancel this substitution?',
        'The teacher loses access to the class now and is notified.',
        '',
        'Keep',
        'Cancel substitution',
        'lvUnassignY:' + v,
        ' dg',
      );
    else if (c === 'lvUnassignY')
      lvSend('POST', '/substitutions/' + v + '/cancel', undefined, 'Substitution cancelled');
    else if (c === 'lvMark') {
      var p = v.split(':');
      LV.marks.m[p[0]] = p[1];
      lvDraw();
    } else if (c === 'lvReset') {
      LV.marks.m = {};
      lvDraw();
    } else if (c === 'lvSaveAsk')
      lvConfirm(
        'Save attendance for ' + LV.cls.label + '?',
        LV.cls.present + ' present, ' + LV.cls.absent + ' absent.',
        '',
        'Not now',
        'Save',
        'lvSave',
      );
    else if (c === 'lvSave') lvSave();
    else return false;
    return true;
  }

  /* --- Add Teacher: the Section dropdown also offers the next letters and "Other" with a typed
     name; the Admin creates the section at once (user's choice 2026-12-08). --- */
  var NS = { cn: 0, busy: false };
  var NS_NEW = ' (new)';
  var NS_OTHER = 'Other (new section)';
  BR.secOpts = function (cn) {
    var have = SEC(cn),
      more = [];
    if (!streamsOf(cn).length)
      'ABCDEFGH'.split('').forEach(function (l) {
        if (more.length < 3 && have.indexOf(l) < 0) more.push(l + NS_NEW);
      });
    return have.concat(more, NS_OTHER);
  };
  function nsSheet(name) {
    LV.h.sheet(
      '<h2>New section</h2><p class="sub">It is added to ' +
        CLN(NS.cn) +
        ' right away.</p><input class="in" id="nsName" maxlength="30" placeholder="Section name, e.g. C" value="' +
        name +
        '"><div class="btns"><button class="bt ol" data-act="brSecNo">Cancel</button><button class="bt" data-act="brSecOk">Create section</button></div>',
    );
  }
  function nsCreate() {
    var e = document.getElementById('nsName'),
      name = ((e && e.value) || '').replace(/-/g, '').trim().replace(/\s+/g, ' '),
      cn = NS.cn;
    if (name.length === 1) name = name.toUpperCase();
    if (!name) return say('Enter the section name');
    if (
      SEC(cn).some(function (x) {
        return x.toLowerCase() === name.toLowerCase();
      })
    )
      return say('Section ' + name + ' already exists');
    if (NS.busy) return;
    NS.busy = true;
    http('POST', sp('/sections'), {
      academicYearId: IDS.year,
      classId: IDS.cls[cn],
      name: name,
    }).then(
      function (s) {
        NS.busy = false;
        (SECX[cn] || (SECX[cn] = [])).push(s.name);
        SECX[cn].sort();
        IDS.sec[cn + '|' + s.name] = s.id;
        IDS.secOf[s.id] = [cn, s.name];
        S.seg.trS = s.name;
        LV.h.closeSheet();
        render(true);
        say('Section ' + s.name + ' added');
      },
      function (err) {
        NS.busy = false;
        say(msg(err));
      },
    );
  }
  /* Runs before the design's own change listener, which would keep the menu entry as the section. */
  if (window.addEventListener)
    window.addEventListener(
      'change',
      function (ev) {
        var t = ev.target;
        if (!t || t.id !== 'trS') return;
        var v = t.value,
          other = v === NS_OTHER;
        if (!other && v.slice(-NS_NEW.length) !== NS_NEW) return;
        ev.stopPropagation();
        NS.cn = CLID(S.seg.trC || '');
        S.seg.trS = '';
        t.value = '';
        nsSheet(other ? '' : v.slice(0, -NS_NEW.length));
      },
      true,
    );

  /* ---------- school profile, mediums and syllabus (docs/api/school-syllabus.md) ----------
     The API's records go into the design's own variables: PROF, MEDS (id, l = language code,
     se = semi-English), SECMED ("class|section" -> medium id, '' when not set) and SYLB
     ("class|stream|subject|medium" -> { id, st, src, ch }). A syllabus's chapters are fetched when
     its screen opens; until then `ch` holds placeholders so the chapter counts are right. */
  var SUGG = {},
    BOOKS = {};
  function sylChapter(c) {
    return { id: c.id, t: c.title, no: c.chapterNo || '', sc: c.section || '', tp: c.topics || [] };
  }
  function sylBook(b) {
    var x = {
      id: b.bookId,
      sub: b.subjectName,
      m: b.medium,
      t: b.title,
      ch: new Array(b.chapterCount || 0).fill(''),
      match: b.match,
    };
    BOOKS[x.id] = x;
    return x;
  }
  /* Every design key of one API syllabus: the class without a stream and each of its streams. */
  function sylKeys(c, sb, m) {
    return [''].concat(streamsOf(c)).map(function (st) {
      return sylKey(c, st, sb, m);
    });
  }
  function sylFill(y, full) {
    y.id = full.id;
    y.st = full.status === 'published' ? 'pub' : 'draft';
    y.src = full.sourceBookId || '';
    y.ch = (full.chapters || []).map(sylChapter);
    y.lazy = false;
    if (full.sourceBook) sylBook(full.sourceBook);
    return y;
  }
  function sylApply(R) {
    var p = R.profile || {};
    window.PROF = {
      board: p.board || '',
      bstate: p.boardState || '',
      bother: p.boardOther || '',
      min: p.minorityStatus || '',
      mdet: p.minorityDetail || '',
    };
    window.MEDS = ((R.mediums && R.mediums.items) || []).map(function (m) {
      return { id: m.id, l: m.languageCode, se: !!m.semiEnglish };
    });
    window.SECMED = {};
    (R.sections || []).forEach(function (x) {
      var at = IDS.secOf[x.id];
      if (at) SECMED[at[0] + '|' + at[1]] = x.schoolMediumId || '';
    });
    window.SYLB = {};
    SUGG = {};
    (R.syllabi || []).forEach(function (x) {
      var c = IDS.clsOf[x.classId];
      if (!c) return;
      var y = {
        id: x.id,
        st: x.status === 'published' ? 'pub' : 'draft',
        src: x.sourceBookId || '',
        ch: new Array(x.chapterCount || 0).fill(0).map(function () {
          return { t: '…', no: '', sc: '', tp: [] };
        }),
        lazy: true,
      };
      sylKeys(c, x.subjectName, x.schoolMediumId).forEach(function (k) {
        SYLB[k] = y;
      });
    });
  }
  /* The syllabus screen opened: fetch its chapters once. */
  BR.sylOpen = function (c, st, sb, m) {
    var y = SYLB[sylKey(c, st, sb, m)];
    if (!y || !y.lazy || y.loading) return;
    y.loading = true;
    http('GET', sp('/syllabi/' + y.id)).then(
      function (full) {
        y.loading = false;
        sylFill(y, full);
        if (/^syl(set|books):/.test(curKey())) render(true);
      },
      function (e) {
        y.loading = false;
        say(msg(e));
      },
    );
  };
  /* Suggested textbooks of a class subject in one medium, in the design's own shape:
     { why: 'board' | 'medium' } or { L: books }. Empty while the request runs. */
  BR.sylBooks = function (c, sb, m) {
    var k = c + '|' + sb + '|' + m;
    if (SUGG[k]) return SUGG[k];
    if (!IDS.cls[c] || !IDS.subj[sb] || !m) return { why: 'medium' };
    SUGG[k] = { L: [] };
    http(
      'GET',
      sp(
        '/syllabus-suggestions?classId=' +
          IDS.cls[c] +
          '&subjectId=' +
          IDS.subj[sb] +
          '&schoolMediumId=' +
          m,
      ),
    ).then(
      function (r) {
        SUGG[k] =
          r.reason === 'board_not_supported'
            ? { why: 'board' }
            : r.reason === 'no_books_for_medium'
              ? { why: 'medium' }
              : { L: (r.items || []).map(sylBook) };
        if (/^syl(set|books):/.test(curKey())) render(true);
      },
      function (e) {
        delete SUGG[k];
        say(msg(e));
      },
    );
    return SUGG[k];
  };
  BR.book = function (id) {
    return BOOKS[id] || null;
  };
  /* Principal's Academic setup summary: the school's own profile line. */
  BR.profLine = function () {
    if (!PROF.board) return 'Not set';
    return (
      esc(boardLine()) +
      (MEDS.length ? ' · <span data-i18n-medium>' + MEDS.map(medName).join(', ') + '</span>' : '')
    );
  };
  /* The open syllabus on the server: created on its first change. */
  function sylEnsure(cur) {
    var y = cur.y;
    if (y.id) return Promise.resolve(y);
    var q = cur.key.split('|'),
      c = +q[0],
      sb = q[2],
      m = q[3];
    return http('POST', sp('/syllabi'), {
      academicYearId: IDS.year,
      classId: IDS.cls[c],
      subjectId: IDS.subj[sb],
      schoolMediumId: m,
    }).then(function (full) {
      sylFill(y, full);
      sylKeys(c, sb, m).forEach(function (k) {
        SYLB[k] = y;
      });
      return y;
    });
  }
  /* An academic setup change goes to the API as a request (setup_change or academic_year). Resolves
     true when it applied at once (the Principal's own), false when it waits for approval; the
     school is loaded again after an applied change. A refused request shows the API's message. */
  function setupReq(type, payload, title, scope) {
    busy(true);
    return http('POST', sp('/approvals'), {
      type: type,
      title: title,
      scope: scope || 'Academic setup',
      detail: '',
      payload: payload,
    }).then(
      function (r) {
        busy(false);
        MINE[r.request.id] = true;
        apMerge([r.request], []);
        if (r.applied) {
          return BR.hydrate().then(function () {
            render(true);
            toast(title + ' saved');
            return true;
          });
        }
        toast(
          title +
            (type === 'academic_year'
              ? ' sent to the Principal for approval'
              : ' sent to the Principal or Vice Principal for approval'),
        );
        return false;
      },
      function (e) {
        busy(false);
        say(msg(e));
        throw e;
      },
    );
  }
  function quiet() {}
  /* Lets the design check and apply an edit on its own copy (its messages and validation), then
     puts the copy back and sends the edit as a request: nothing changes until it is approved. */
  function viaDesign(take, put, send) {
    var before = JSON.stringify(take());
    setTimeout(function () {
      var now = take();
      put(JSON.parse(before));
      render(true);
      if (JSON.stringify(now) !== before) send(now);
    }, 0);
    return false;
  }
  function write(p, done) {
    busy(true);
    return p.then(
      function (v) {
        busy(false);
        return done(v);
      },
      function (e) {
        busy(false);
        say(msg(e));
      },
    );
  }
  /* Chapter order after a drag: shown at once, saved, put back if the API refuses. */
  BR.sylOrder = function (y, ord) {
    if (y.lazy) return true;
    var before = y.ch;
    y.ch = ord.map(function (i) {
      return before[i];
    });
    render(true);
    busy(true);
    http('PUT', sp('/syllabi/' + y.id + '/chapters/order'), {
      chapterIds: y.ch.map(function (x) {
        return x.id;
      }),
    }).then(
      function (full) {
        busy(false);
        sylFill(y, full);
        render(true);
        toast('Chapter order saved');
      },
      function (e) {
        busy(false);
        y.ch = before;
        render(true);
        say(msg(e));
      },
    );
    return true;
  };
  /* Returns true when the action was handled here (live and valid); false lets the design run
     (its validation messages, confirm sheets, or the API-off sample behaviour). */
  function sylAct1(a) {
    var x, y, cur, i;
    if (a === 'prSave') {
      var P = S.prf || PROF;
      prKeep(P);
      if (!P.board || (P.board === 'other' && !P.bother.trim()) || !P.min || !MEDS.length)
        return false;
      var body = {
        board: P.board,
        boardState: P.board === 'state_board' ? 'Maharashtra' : null,
        boardOther: P.board === 'other' ? P.bother.trim() : null,
        minorityStatus: P.min,
        minorityDetail: P.min === 'none' ? null : P.mdet.trim() || null,
      };
      setupReq('setup_change', Object.assign({ change: 'profile' }, body), 'School profile').then(
        function (applied) {
          if (applied) return;
          delete S.prf;
          fsMark('prof');
          S.stack.pop();
          render();
        },
        quiet,
      );
      return true;
    }
    if (a === 'medAddOk') {
      var sel = document.getElementById('mdL'),
        l = sel && sel.value,
        se = !!document.getElementById('mdSe').checked && l !== 'english';
      if (
        !l ||
        MEDS.some(function (m) {
          return m.l === l && !!m.se === se;
        })
      )
        return false;
      setupReq(
        'setup_change',
        { change: 'medium.add', languageCode: l, semiEnglish: se },
        'New medium: ' + medName({ l: l, se: se }),
        'School profile · mediums',
      ).then(function () {
        closeSheet();
        render(true);
      }, quiet);
      return true;
    }
    if (a.indexOf('medDel:') === 0) {
      var id = a.slice(7),
        md = medById(id);
      if (!md || (MEDS.length > 1 && medUse(id)) || sylUse(id)) return false;
      if (
        MEDS.length === 1 &&
        CLS12.some(function (c) {
          return SEC(c).length;
        })
      )
        return false;
      setupReq(
        'setup_change',
        { change: 'medium.remove', mediumId: id },
        'Remove medium: ' + medName(md),
        'School profile · mediums',
      ).then(function () {
        render(true);
      }, quiet);
      return true;
    }
    if (a.indexOf('secMedSet:') === 0) {
      var z = a.slice(10).split('~'),
        q = z[0].split('-'),
        cs = q[0] + '|' + q.slice(1).join('-'),
        sid = IDS.sec[cs];
      if (!sid) return false;
      setupReq(
        'setup_change',
        {
          change: 'section.update',
          sectionId: sid,
          schoolMediumId: z[1],
          cls: CLN(+q[0]) + '-' + cs.split('|')[1],
        },
        'Section medium: ' + CLN(+q[0]) + '-' + cs.split('|')[1],
        'Academic setup · sections',
      ).then(function () {
        S.stack.pop();
        render(true);
      }, quiet);
      return true;
    }
    if (!/^(sylUse|chAddOk$|chEdOk:|chDelOk:|sylPub:)/.test(a)) return false;
    cur = sylCur();
    if (!cur) return false;
    y = cur.y;
    if (y.lazy) return true; /* its chapters are still loading */
    if (a.indexOf('sylUse:') === 0) {
      if (y.ch.length) return false; /* the design asks before replacing chapters */
      a = 'sylUseOk:' + a.slice(7);
    }
    if (a.indexOf('sylUseOk:') === 0) {
      var bid = a.slice(9),
        replace = y.ch.length > 0;
      write(
        sylEnsure(cur).then(function () {
          return http('POST', sp('/syllabi/' + y.id + '/import'), {
            bookId: bid,
            replace: replace,
          });
        }),
        function (full) {
          sylFill(y, full);
          closeSheet();
          if (curKey().indexOf('sylbooks:') === 0) S.stack.pop();
          render();
          if (y.ch.length) toast(y.ch.length + ' chapters copied');
        },
      );
      return true;
    }
    if (a === 'chAddOk' || a.indexOf('chEdOk:') === 0) {
      x = chRead();
      if (!x) return true; /* chRead showed what is missing */
      var data = { title: x.t, chapterNo: x.no || null, section: x.sc || null, topics: x.tp };
      if (a === 'chAddOk') {
        write(
          sylEnsure(cur).then(function () {
            return http('POST', sp('/syllabi/' + y.id + '/chapters'), data);
          }),
          function (c) {
            y.ch.push(sylChapter(c));
            closeSheet();
            render(true);
            toast('Chapter added');
          },
        );
      } else {
        i = +a.slice(7);
        write(
          http('PATCH', sp('/syllabi/' + y.id + '/chapters/' + y.ch[i].id), data),
          function (c) {
            y.ch[i] = sylChapter(c);
            closeSheet();
            render(true);
            toast('Chapter saved');
          },
        );
      }
      return true;
    }
    if (a.indexOf('chDelOk:') === 0) {
      i = +a.slice(8);
      var gone = y.ch[i];
      write(
        http('DELETE', sp('/syllabi/' + y.id + '/chapters/' + gone.id)).then(function () {
          y.ch.splice(i, 1);
          /* a published syllabus with no chapters left goes back to draft (the API does it too) */
          if (!y.ch.length && y.st === 'pub') y.st = 'draft';
        }),
        function () {
          closeSheet();
          render(true);
          toast('Chapter deleted');
        },
      );
      return true;
    }
    if (a.indexOf('sylPub:') === 0) {
      var on = a === 'sylPub:1';
      if (on && !y.ch.length) return false;
      /* drafts are the Admin's own; publishing and unpublishing are approved like setup changes */
      setupReq(
        'setup_change',
        { change: on ? 'syllabus.publish' : 'syllabus.unpublish', syllabusId: y.id },
        (on ? 'Publish syllabus' : 'Unpublish syllabus') + (y.sub ? ': ' + y.sub : ''),
        'Syllabus',
      ).then(function () {
        render(true);
      }, quiet);
      return true;
    }
    return false;
  }

  /* Academic setup actions the design applies on its own: sent as requests instead. */
  function setupAct1(a) {
    var x;
    /* the prototype's "Approve now (prototype bypass)": only the Principal or VP approve */
    if (a.indexOf('chgBypass:') === 0) {
      toast('Waiting for the Principal or Vice Principal to approve');
      return true;
    }
    /* withdraw: the request is cancelled in the API too */
    if (a.indexOf('chgDrop:') === 0) {
      x = (window.CHG || []).find(function (y) {
        return y.id === a.slice(8);
      });
      if (x && x.sid && x.status === 'pending')
        http('POST', sp('/approvals/' + x.sid + '/cancel')).then(quiet, function (e) {
          say(msg(e));
        });
      return false;
    }
    if (a === 'fssave') {
      toast('Fee structures are not part of this version');
      return true;
    }
    if (a === 'setYearSave') {
      var D = syDraft(),
        ys = D.s,
        ye = D.e;
      /* the design's own checks and messages */
      if (!ys || !ye || ye <= ys || ye < todayIso()) return false;
      var len = (new Date(ye + 'T00:00:00') - new Date(ys + 'T00:00:00')) / 864e5;
      if (len < 180 || len > 400) return false;
      var name = IDS.yearName || ys.slice(0, 4) + '–' + ye.slice(2, 4);
      var yr = IDS.year
        ? { yearId: IDS.year, name: name, startsOn: ys, endsOn: ye }
        : { name: name, startsOn: ys, endsOn: ye, status: 'active' };
      setupReq(
        'academic_year',
        Object.assign({ cls: 'All classes', docs: '—' }, yr),
        (IDS.year ? 'Academic year dates ' : 'Academic year ') + name,
        'Whole school',
      ).then(function (applied) {
        if (applied) return;
        FS.year = true;
        fsSave();
        S.stack.pop();
        render();
      }, quiet);
      return true;
    }
    if (a === 'setDaysSave') {
      if (!IDS.year) return false;
      var keys = ['days', 'from', 'to', 'tim', 'stf', 'slots', 'sat2', 'sat4'];
      return viaDesign(
        function () {
          var o = {};
          keys.forEach(function (k) {
            o[k] = SETUP[k];
          });
          return JSON.parse(JSON.stringify(o));
        },
        function (o) {
          keys.forEach(function (k) {
            SETUP[k] = o[k];
          });
        },
        function (now) {
          var m = function (t) {
              var q = String(t).split(':');
              return +q[0] * 60 + +q[1];
            },
            span = m(now.to) - m(now.from),
            pm = 45,
            pc = Math.min(15, Math.floor(span / 45));
          if (pc < 1) {
            pm = Math.max(10, Math.min(120, span));
            pc = 1;
          }
          setupReq(
            'setup_change',
            {
              change: 'timings',
              academicYearId: IDS.year,
              workingDays: DAY3.map(function (d, i) {
                return now.days[d] ? i + 1 : 0;
              }).filter(Boolean),
              dayStart: now.from,
              dayEnd: now.to,
              periodMinutes: pm,
              periodCount: pc,
              cls: 'All classes',
            },
            'Working days and timings',
          ).then(quiet, quiet);
        },
      );
    }
    if (a.indexOf('subAddOk:') === 0 || a.indexOf('subRm:') === 0) {
      var c = +a.slice(a.indexOf(':') + 1).split('~')[0],
        cid = IDS.cls[c];
      if (!cid) return false;
      return viaDesign(
        function () {
          return {
            names: subjFor(c).slice(),
            c: CSUBJ[c] || null,
            s: CSUBJS[c] || null,
            sub: SUBJ.slice(),
            cust: SUBJ_CUSTOM.slice(),
          };
        },
        function (o) {
          if (o.c) CSUBJ[c] = o.c;
          else delete CSUBJ[c];
          if (o.s) CSUBJS[c] = o.s;
          else delete CSUBJS[c];
          SUBJ.length = 0;
          [].push.apply(SUBJ, o.sub);
          SUBJ_CUSTOM.length = 0;
          [].push.apply(SUBJ_CUSTOM, o.cust);
        },
        function (now) {
          setupReq(
            'setup_change',
            { change: 'class.subjects', classId: cid, subjectNames: now.names, cls: CLN(c) },
            'Subjects of ' + CLN(c),
          ).then(quiet, quiet);
        },
      );
    }
    return false;
  }

  BR.act1 = function (a) {
    if (!S.role) return false;
    if (a === 'crsh:more' && S.cred && typeof credText === 'function') {
      if (nativeShare(BRAND.name + ' login', credText(S.cred))) return true;
    }
    if (sylAct1(a)) return true;
    if (setupAct1(a)) return true;
    if (/^(chgDrop:|setDaysSave$|subAddOk:|subRm:)/.test(a)) return false;
    if (a === 'brSecOk') {
      nsCreate();
      return true;
    }
    if (a === 'brSecNo') {
      LV.h.closeSheet();
      render(true);
      return true;
    }
    if (a === 'nAllRead' || a.indexOf('nOpen:') === 0) lvRead(a);
    if (/^lv[A-Z]/.test(a) && lvAct(a)) return true;
    if (/^(at[A-Z]|ath[A-Z]|allP$|submitAtt$)/.test(a) && atAct(a)) return true;
    if (a.indexOf('sndel:') === 0 && snDel(a)) return true;
    if (a.indexOf('rmDo:hol:') === 0 && holRemove(a)) return true;
    if (a === 'saveEv' && evSave()) return true;
    if (a.indexOf('approve:') === 0 || a.indexOf('reject:') === 0) return apDecide(a, 1);
    if (/^ap(cp|dl|get):/.test(a) && credAct(a)) return true;
    /* Download credentials (Login details, right after adding a student or staff member) */
    if (a === 'rqdl') {
      var dr = S.req;
      if (dr && dr.rec && dr.rec.u && dr.rec.pw)
        downloadCredentials({ n: dr.n, role: dr.role, u: dr.rec.u, pw: dr.rec.pw });
      return true;
    }
    if (a === 'calOpen:exD') {
      keepExamForm();
      return false;
    }
    /* Add Student: the prototype checks the form; only a complete form reaches the API */
    if (a === 'addStu') {
      if (FS.pending) return false;
      var nm = val('asN'),
        cv = val('asC'),
        sv = val('asS');
      if (!nm || !cv || !sv) return false;
      var cn = CLID(cv);
      if (CLS12.indexOf(cn) < 0 || SEC(cn).indexOf(sv) < 0) return false;
      var roll = 1;
      STU.forEach(function (x) {
        if (x.c === cn && x.s === sv) roll = Math.max(roll, x.k + 1);
      });
      /* Slice 3 approvals: the student is admitted when the Principal or Vice Principal approves. */
      var body = {
        fullName: nm,
        admissionNumber: nextAdm()(0),
        sectionId: IDS.sec[cn + '|' + sv],
        rollNumber: roll,
      };
      var ns = {
        i: STU.length,
        n: nm,
        g: false,
        c: cn,
        s: sv,
        yr: SCHOOL.year,
        k: roll,
        adm: body.admissionNumber,
      };
      var sT = stuTim(ns),
        sinf = CLN(cn) + '-' + sv + ' · Roll ' + ns.k + ' · ' + ns.adm + ' · ' + SCHOOL.year;
      var rq = {
        rec: ns,
        tag: 'Admission',
        type: 'Student admission',
        scope: CLN(cn) + '-' + sv + ', ' + SCHOOL.year,
        cls: CLN(cn) + '-' + sv,
        detail:
          'New student: ' +
          nm +
          '. ' +
          sinf +
          '. Follows the ' +
          sT.n +
          ' timing (' +
          timLine(sT) +
          ').',
        n: nm,
        role: 'Student',
        info: sinf,
        again: 'Student',
      };
      run(apRequest('student_admission', rq, body), function (sid) {
        BR._nextSid = sid;
        STU.push(ns);
        S.seg.asN = '';
        S.seg.asOpen = true;
        reqShow(rq);
      });
      return true;
    }
    /* Add Teacher */
    if (a === 'addTch') {
      if (FS.pending) return false;
      trSave();
      var G = S.seg,
        ct = G.trT === 'Class Teacher';
      if (
        !(G.trN || '').trim() ||
        !G.trG ||
        !G.trT ||
        (ct && (!G.trC || !G.trS)) ||
        !(G.trSubs || []).length
      )
        return false;
      var tn = G.trN.trim(),
        tg = G.trG,
        subs = G.trSubs.slice(),
        tcn = ct ? CLID(G.trC) : 0,
        cs = ct ? tcn + '-' + G.trS : null;
      var tinfo = ct
        ? 'Class teacher of ' + cs + ' · ' + subs.join(', ')
        : 'Subject teacher · ' + subs.join(', ');
      var trec = {
        i: 0,
        n: tn,
        sub: subs.join(', '),
        subs: subs,
        lv: ct ? tLv(tcn) : null,
        exp: 0,
        p: true,
        ct: cs,
        cls: cs,
        g: tg,
      };
      var trq = {
        rec: trec,
        tag: 'Staff',
        type: 'Teacher addition',
        scope: ct ? 'Class teacher, ' + cs : 'Subject teacher',
        cls: cs || subs.join(', '),
        detail: 'New teacher: ' + tn + ' (' + tg + '). ' + tinfo + '.',
        n: tn,
        role: 'Teacher',
        g: tg,
        info: tinfo,
        again: 'Teacher',
      };
      /* Slice 3 approvals: the teacher's account is created when the request is approved. */
      run(
        apRequest('teacher_addition', trq, {
          fullName: tn,
          staffType: 'teaching',
          gender: gOut(tg),
          subjectIds: subs
            .map(function (x) {
              return IDS.subj[x];
            })
            .filter(Boolean),
          classTeacherOfSectionId: ct ? IDS.sec[tcn + '|' + G.trS] : undefined,
        }),
        function (sid) {
          BR._nextSid = sid;
          TCH.unshift(trec);
          TCH.forEach(function (x, j) {
            x.i = j;
          });
          delete G.trN;
          delete G.trG;
          delete G.trSubs;
          G.trOpen = true;
          reqShow(trq);
        },
      );
      return true;
    }
    /* Add Non-Teaching Staff */
    if (a === 'addNs') {
      var nN = val('nsN'),
        nG = val('nsG'),
        nD = ($('#nsD') && $('#nsD').value) || '';
      if (!nN || !nG || !nD) return false;
      var dId = IDS.desig[nD];
      var mk = dId
        ? Promise.resolve(dId)
        : http('POST', sp('/staff-designations'), { name: nD }).then(function (d) {
            IDS.desig[nD] = d.id;
            return d.id;
          });
      var gi = Math.max(0, NS_DEPT.indexOf(nD));
      var nr = { i: NON.length, n: nN, gi: gi, role: NGR[gi][2], p: true, g: nG };
      var nrq = {
        rec: nr,
        tag: 'Staff',
        type: 'Non-teaching staff addition',
        scope: NS_DEPT[gi] + ' department',
        cls: NS_DEPT[gi],
        detail: 'New staff: ' + nN + ' (' + nG + '), ' + jobOf(gi) + '.',
        n: nN,
        role: 'Non-Teaching Staff',
        g: nG,
        info: jobOf(gi),
        again: 'Staff',
      };
      /* Slice 3 approvals: the account is created when the request is approved. */
      run(
        mk.then(function (id) {
          return apRequest('non_teaching_staff_addition', nrq, {
            fullName: nN,
            staffType: 'non_teaching',
            designationId: id,
            gender: gOut(nG),
          });
        }),
        function (sid) {
          BR._nextSid = sid;
          NON.push(nr);
          NGR[gi][1]++;
          delete S.seg.nsN;
          delete S.seg.nsG;
          S.seg.nsOpen = true;
          reqShow(nrq);
        },
      );
      return true;
    }
    /* Edit a student */
    if (a.indexOf('stuSave:') === 0) {
      var x = STU[+a.slice(8)];
      if (!x) return false;
      var nm2 = val('seN'),
        c2 = CLID(val('seC')),
        s2 = val('seS'),
        r2 = +val('seR'),
        pw = val('sePw');
      if (
        !nm2 ||
        !(r2 > 0) ||
        STU.some(function (y) {
          return y !== x && y.c === c2 && y.s === s2 && y.k === r2;
        })
      )
        return false;
      if (pw && pw !== (x.pw || '') && (pw.length < 6 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)))
        return false;
      var gd = val('seG') === 'Female' ? 'female' : 'male',
        off = val('seSt') === 'Inactive';
      var jobs = http('PATCH', sp('/students/' + x.id), {
        fullName: nm2,
        gender: gd,
        status: off ? 'inactive' : 'active',
      });
      if (c2 !== x.c || s2 !== x.s || r2 !== x.k)
        jobs = jobs.then(function () {
          return http('POST', sp('/students/' + x.id + '/enrollment'), {
            sectionId: IDS.sec[c2 + '|' + s2],
            rollNumber: r2,
          });
        });
      if (pw && pw !== (x.pw || ''))
        jobs = jobs.then(function () {
          return http('POST', sp('/students/' + x.id + '/reset-password'), {
            password: pw,
            reason: 'Changed by admin',
          });
        });
      run(jobs, function () {
        x.n = nm2;
        x.c = c2;
        x.s = s2;
        x.k = r2;
        x.g = gd === 'female';
        x.off = off;
        if (pw) x.pw = pw;
        toast('Changes saved to audit log');
        act('back');
      });
      return true;
    }
    /* Edit a teacher */
    if (a.indexOf('tchSave:') === 0) {
      var tx = TCH[+a.slice(8)];
      if (!tx) return false;
      var tnm = val('teN'),
        tsb = [].slice.call(document.querySelectorAll('[data-tes].on')).map(function (b) {
          return b.dataset.tes;
        }),
        tg2 = val('teG'),
        tpw = val('tePw');
      if (!tnm || !tsb.length) return false;
      if (
        tpw &&
        tpw !== (tx.pw || '') &&
        (tpw.length < 6 || !/[A-Za-z]/.test(tpw) || !/\d/.test(tpw))
      )
        return false;
      var toff = val('teSt') === 'Inactive';
      var hp = HON.test(tx.n),
        full = (hp ? (tg2 === 'Female' ? 'Ms. ' : tg2 === 'Male' ? 'Mr. ' : '') : '') + tnm;
      var tj = http('PATCH', sp('/staff/' + tx.id), {
        fullName: full,
        gender: gOut(tg2),
        status: toff ? 'inactive' : 'active',
        subjectIds: tsb
          .map(function (s) {
            return IDS.subj[s];
          })
          .filter(Boolean),
      });
      if (tpw && tpw !== (tx.pw || ''))
        tj = tj.then(function () {
          return http('POST', sp('/staff/' + tx.id + '/reset-password'), {
            password: tpw,
            reason: 'Changed by admin',
          });
        });
      run(tj, function () {
        tx.n = full;
        tx.g = tg2;
        tx.subs = tsb;
        tx.sub = tsb.join(', ');
        tx.off = toff;
        if (tpw) tx.pw = tpw;
        toast('Changes saved to audit log');
        act('back');
      });
      return true;
    }
    /* Edit a non-teaching staff member */
    if (a.indexOf('nsSave:') === 0) {
      var nx = NON[+a.slice(7)];
      if (!nx) return false;
      var nnm = val('neN'),
        npw = val('nePw'),
        ndept = val('neD');
      if (!nnm) return false;
      if (
        npw &&
        npw !== (nx.pw || '') &&
        (npw.length < 6 || !/[A-Za-z]/.test(npw) || !/\d/.test(npw))
      )
        return false;
      var noff = val('neSt') === 'Inactive',
        ng = val('neG');
      var nj = http('PATCH', sp('/staff/' + nx.id), {
        fullName: nnm,
        gender: gOut(ng),
        status: noff ? 'inactive' : 'active',
        designationId: IDS.desig[ndept],
      });
      if (npw && npw !== (nx.pw || ''))
        nj = nj.then(function () {
          return http('POST', sp('/staff/' + nx.id + '/reset-password'), {
            password: npw,
            reason: 'Changed by admin',
          });
        });
      run(nj, function () {
        var ngi = Math.max(0, NS_DEPT.indexOf(ndept));
        nx.n = nnm;
        nx.g = ng;
        if (ngi !== nx.gi) {
          nx.gi = ngi;
          nx.role = NGR[ngi][2];
        }
        nx.off = noff;
        if (npw) nx.pw = npw;
        toast('Changes saved to audit log');
        act('back');
      });
      return true;
    }
    /* Remove a student / teacher / staff member: the record is kept (history) and the login stops working */
    if (a.indexOf('rmDo:') === 0) {
      var dk = a.slice(5).split(':');
      if (dk[0] === 'hol') return false;
      var RL = rmList(dk[0]),
        di = +dk[1],
        dx = RL[di];
      if (!dx || !dx.id) return false;
      var path = dk[0] === 'stu' ? '/students/' : '/staff/';
      run(http('PATCH', sp(path + dx.id), { status: 'inactive' }), function () {
        RL.splice(di, 1);
        RL.forEach(function (y, j) {
          y.i = j;
        });
        closeSheet();
        S.stack.pop();
        render();
        toast(dx.n + ' removed');
      });
      return true;
    }
    /* Switch role: only the roles this account really has in this school */
    if (a === 'roles') {
      BR.rolesSheet();
      return true;
    }
    if (a.indexOf('role:') === 0) {
      BR.switchRole(a.slice(5));
      return true;
    }
    if (a.indexOf('school:') === 0) {
      BR.switchSchool(a.slice(7));
      return true;
    }
    return false;
  };

  /* ---------- part 2 actions: Principal and Vice Principal ---------- */
  BR.act2 = function (a) {
    var P2 = window.__P2;
    if (!P2) return false;
    if (/^lv[A-Z]/.test(a) && lvAct(a)) return true;
    /* approve: opens the "Are you sure" sheet (prototype); approveY: and reject: decide */
    if (a.indexOf('approveY:') === 0 || a.indexOf('reject:') === 0) return apDecide(a, 2);
    if (a === 'publish' && ntPublish()) return true;
    if (a.indexOf('ntRm:') === 0) return ntRemove(a.slice(5));
    if (a === 'saveEv' && evSave()) return true;
    if (a === 'roles') {
      BR.rolesSheet();
      return true;
    }
    if (a.indexOf('role:') === 0) {
      BR.switchRole(a.slice(5));
      return true;
    }
    /* Download credentials (Principal, right after adding an Admin or Vice Principal) */
    if (a === 'credDl') {
      var dc = P2.getCR();
      if (dc && dc.pw && !dc.reset) downloadCredentials(dc);
      return true;
    }
    if (a.indexOf('school:') === 0) {
      BR.switchSchool(a.slice(7));
      return true;
    }
    /* Add admin / Add Vice Principal (Principal) */
    if (a.indexOf('nagen:') === 0) {
      var nr = a.slice(6),
        m = P2.NA[nr],
        ne = document.getElementById('naN');
      m.n = ne ? ne.value.trim() : m.n;
      if (!m.n || !m.g) return false;
      busy(true);
      BR.addLeader(nr, m.n, m.g).then(
        function (c) {
          busy(false);
          P2.setCR({
            n: m.n,
            role: nr === 'vp' ? 'Vice Principal' : 'Admin',
            u: c.u,
            g: m.g,
            pw: c.p,
            r: nr,
            add: nr,
          });
          P2.NA[nr] = { n: '', g: '' };
          S.stack[S.stack.length - 1] = 'cred';
          render();
        },
        function (e) {
          busy(false);
          P2.toast(String(e));
        },
      );
      return true;
    }
    /* Reset an admin's / VP's password */
    if (a.indexOf('rstAY:') === 0) {
      var rx = P2.ADM[+a.slice(6)];
      if (!rx || !rx.id) return false;
      busy(true);
      http('POST', leaderPath(rx, '/reset-password'), {
        reason: 'Reset by Principal',
      }).then(
        function (r) {
          busy(false);
          rx.pwAt =
            'today, ' +
            new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
          P2.setCR({
            n: rx.n,
            role: rx.role,
            u: r.credentials.username || rx.u,
            g: rx.g,
            pw: r.credentials.temporaryPassword,
            r: rx.role === 'Admin' ? 'admin' : 'vp',
            reset: 1,
          });
          P2.closeSheet();
          S.stack.push('cred');
          render();
        },
        function (e) {
          busy(false);
          P2.closeSheet();
          P2.toast(msg(e));
        },
      );
      return true;
    }
    /* Deactivate / reactivate an admin or VP (the confirm sheet is the prototype's) */
    if (a.indexOf('tglA:') === 0) {
      var ti = +a.slice(5),
        tx = P2.ADM[ti];
      if (!tx || !tx.id) return false;
      if (tx.st === 'Active' && !document.querySelector('#bk.show')) return false;
      busy(true);
      var on = tx.st !== 'Active';
      http('PATCH', leaderPath(tx, ''), { status: on ? 'active' : 'inactive' }).then(
        function () {
          busy(false);
          tx.st = on ? 'Active' : 'Deactivated';
          P2.closeSheet();
          render(true);
          P2.toast(tx.n + (on ? ' reactivated' : ' deactivated'));
        },
        function (e) {
          busy(false);
          P2.closeSheet();
          P2.toast(msg(e));
        },
      );
      return true;
    }
    return false;
  };

  /* Principal, Admin accounts: a Reset password section, one Reset per active Admin and Vice
     Principal. Reset opens the design's confirm sheet (rstA), then the shown-once password. */
  BR.pwResetSec = function (adm, h) {
    var rows = adm
      .map(function (x, i) {
        return x.st !== 'Active'
          ? ''
          : '<div class="row"><span class="ava">' +
              h.ini(x.n) +
              '</span><div class="rm"><h3>' +
              h.esc(x.n) +
              '</h3><p>' +
              x.role +
              ' · <span class="cred">' +
              h.esc(x.u || '') +
              '</span></p></div><button class="lk" data-act="rstA:' +
              i +
              '">Reset</button></div>';
      })
      .join('');
    return (
      h.sec('Reset password') +
      (rows
        ? '<div class="card">' + rows + '</div>'
        : '<div class="card empty">No active admins or vice principals.</div>') +
      '<p class="note" style="margin-top:12px">Only the Principal resets Admin and Vice Principal passwords. The new temporary password is shown once.</p>'
    );
  };

  /* Add Admin / Add Vice Principal: used by the Principal's Admin accounts page and by first-run setup */
  BR.addLeader = function (r, name, gender) {
    return http('POST', sp('/staff'), {
      fullName: name,
      staffType: r === 'vp' ? 'vice_principal' : 'admin',
      gender: gOut(gender),
    }).then(
      function (res) {
        var row = {
          id: res.staff.id,
          n: name,
          role: r === 'vp' ? 'Vice Principal' : 'Admin',
          u: res.staff.username,
          g: gender,
          st: 'Active',
          last: 'Never signed in',
          sc: res.schoolId && res.schoolId !== sess.school ? res.schoolId : undefined,
        };
        if (window.__P2) __P2.ADM.push(row);
        ADM.push({ n: name, d: row.role, u: row.u, id: row.id, sc: row.sc });
        var out = { u: res.staff.username, p: res.credentials.temporaryPassword };
        if (!row.sc) return out;
        /* the new Admin's school now appears in the Principal's school list */
        return http('GET', '/me').then(
          function (me) {
            sess.schools = me.schools;
            saveSess();
            return out;
          },
          function () {
            return out;
          },
        );
      },
      function (e) {
        throw msg(e);
      },
    );
  };

  /* ---------- Admin workspaces: every Admin has a school of their own ---------- */
  /* Schools of this account that belong to the given main school (Admin workspaces). */
  function workspacesOf(main) {
    return ((sess && sess.schools) || []).filter(function (s) {
      return s.parentSchoolId === main;
    });
  }
  /* The main school of the school that is open now. */
  function mainSchool() {
    var cur = ((sess && sess.schools) || []).filter(function (s) {
      return s.schoolId === sess.school;
    })[0];
    return (cur && cur.parentSchoolId) || sess.school;
  }
  /* Principal: the Admins of every Admin workspace, for the Admin accounts page. */
  function loadWorkspaceAdmins(R) {
    var main = mainSchool();
    if (main !== sess.school) {
      R.wsAdmins = [];
      return null;
    }
    return Promise.all(
      workspacesOf(main).map(function (w) {
        return http('GET', '/schools/' + w.schoolId + '/staff?staffType=admin&limit=100').then(
          function (v) {
            return (v.items || []).map(function (x) {
              return Object.assign({}, x, { sc: w.schoolId });
            });
          },
          function () {
            return [];
          },
        );
      }),
    ).then(function (lists) {
      R.wsAdmins = [].concat.apply([], lists);
    });
  }
  /* An Admin or Vice Principal record lives in its own school (Admins) or in this one. */
  function leaderPath(x, rest) {
    return '/schools/' + (x.sc || sess.school) + '/staff/' + x.id + rest;
  }
  /* Opens another school of this account: the main school or one Admin's school. */
  BR.switchSchool = function (id) {
    var cs = window.__P2 ? __P2.closeSheet : closeSheet;
    cs();
    var s = ((sess && sess.schools) || []).filter(function (x) {
      return x.schoolId === id;
    })[0];
    if (!s || id === sess.school) return;
    var prev = { school: sess.school, perms: sess.perms, roles: sess.roles };
    sess.school = id;
    sess.perms = s.permissions || [];
    sess.roles = s.roles || [];
    saveSess();
    busy(true);
    BR.hydrate().then(
      function () {
        busy(false);
        S.tab = 'home';
        S.stack = [];
        render();
      },
      function (e) {
        busy(false);
        Object.assign(sess, prev);
        saveSess();
        say(msg(e));
      },
    );
  };
  /* For API text only (already escaped by htmlSafe): its entities stay, anything else is escaped. */
  function escH(v) {
    return String(v).replace(/&(?!(?:lt|gt|quot|#38|#39);)|[<>"']/g, escChar);
  }
  /* Sheet rows for the school switcher (Principal with Admin workspaces). */
  function schoolRows() {
    if (!sess || sess.role !== 'principal') return '';
    var main = mainSchool(),
      ws = workspacesOf(main);
    if (!ws.length) return '';
    var list = (sess.schools || [])
      .filter(function (s) {
        return s.schoolId === main;
      })
      .concat(ws);
    return (
      '<h2 style="margin-top:18px">Switch school</h2><p class="sub">Your main school and each Admin’s own school.</p>' +
      list
        .map(function (s) {
          var nm = String(s.name || ''),
            ix = nm.lastIndexOf(' · '),
            t = s.parentSchoolId && ix > -1 ? nm.slice(ix + 3) + '’s school' : nm,
            d = s.parentSchoolId
              ? 'Admin school · ' + String(s.code || '').toUpperCase()
              : 'Main school';
          return (
            '<button class="row" data-act="school:' +
            s.schoolId +
            '"><span class="ava">' +
            initials(s.parentSchoolId && ix > -1 ? nm.slice(ix + 3) : nm) +
            '</span><div class="rm"><h3>' +
            escH(t) +
            '</h3><p>' +
            escH(d) +
            '</p></div><span class="rt ok">' +
            (s.schoolId === sess.school ? 'Current' : '') +
            '</span></button>'
          );
        })
        .join('')
    );
  }

  /* ---------- switch role (only between this account's own roles) ---------- */
  var KEY_OF = {
    principal: 'principal',
    vice_principal: 'vp',
    school_admin: 'admin',
    teacher: 'teacher',
    non_teaching_staff: 'staff',
  };
  BR.rolesSheet = function () {
    var R2 = (window.__P2 && __P2.ROLES) || ROLES,
      mine = ((sess && sess.roles) || [])
        .map(function (k) {
          return KEY_OF[k];
        })
        .filter(Boolean);
    var sh = window.__P2 ? __P2.sheet : sheet;
    sh(
      '<h2>Switch role</h2><p class="sub">Your roles in this school.</p>' +
        mine
          .map(function (k) {
            var r = R2[k];
            return (
              '<button class="row" data-act="role:' +
              k +
              '"><span class="ava">' +
              r.init +
              '</span><div class="rm"><h3>' +
              r.name +
              '</h3><p>' +
              r.person +
              '</p></div><span class="rt ok">' +
              (S.role === k ? 'Current' : '') +
              '</span></button>'
            );
          })
          .join('') +
        schoolRows(),
    );
  };
  BR.switchRole = function (k) {
    var cs = window.__P2 ? __P2.closeSheet : closeSheet;
    cs();
    if (k === S.role || !sess) return;
    sess.role = k;
    saveSess();
    busy(true);
    BR.hydrate().then(
      function () {
        busy(false);
        S.role = k;
        S.tab = 'home';
        S.stack = [];
        if (k === 'admin') {
          admMode(false);
          fsAfterLogin('admin');
        }
        render();
      },
      function (e) {
        busy(false);
        say(msg(e));
      },
    );
  };

  /* --- Principal and VP side, registration included: date boxes open the app's calendar (as on the
     Admin side) instead of the browser's (user's request 2026-12-08). The box keeps its value, min
     and max, and the usual input and change events fire. --- */
  var DP = null;
  var DPM =
    'January February March April May June July August September October November December'.split(
      ' ',
    );
  function dpClose() {
    if (DP) DP.el.remove();
    DP = null;
  }
  function dpBtn(k, text, off, cls) {
    return (
      '<button type="button" data-dp="' +
      k +
      '"' +
      (off ? ' disabled' : '') +
      (cls ? ' class="' + cls + '"' : '') +
      '>' +
      text +
      '</button>'
    );
  }
  function dpDraw() {
    var d = DP,
      y = d.y,
      m = d.m,
      ym = y * 12 + m,
      lo = +d.min.slice(0, 4) * 12 + +d.min.slice(5, 7) - 1,
      hi = +d.max.slice(0, 4) * 12 + +d.max.slice(5, 7) - 1,
      iso = function (day) {
        return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + day).slice(-2);
      },
      h = '',
      i;
    if (d.view === 'y') {
      for (i = Math.floor(lo / 12); i <= Math.floor(hi / 12); i++)
        h += dpBtn('y:' + i, i, false, i === y ? 'on' : '');
      h =
        '<div class="calh" style="justify-content:center"><b>Choose year</b></div><div class="calm tpg" style="max-height:340px;overflow:auto">' +
        h +
        '</div>';
    } else if (d.view === 'm') {
      for (i = 0; i < 12; i++)
        h += dpBtn(
          'm:' + i,
          DPM[i].slice(0, 3),
          y * 12 + i < lo || y * 12 + i > hi,
          i === m ? 'on' : '',
        );
      h =
        '<div class="calh" style="justify-content:center">' +
        dpBtn('years', y + ' ▾', false) +
        '</div><div class="calm">' +
        h +
        '</div>';
    } else {
      for (i = new Date(y, m, 1).getDay(); i > 0; i--) h += '<span></span>';
      for (i = 1; i <= new Date(y, m + 1, 0).getDate(); i++)
        h += dpBtn(
          'd:' + iso(i),
          i,
          iso(i) < d.min || iso(i) > d.max,
          iso(i) === d.input.value ? 'on' : iso(i) === atToday() ? 'td' : '',
        );
      h =
        '<div class="calh">' +
        dpBtn('nav:-1', '‹', ym <= lo) +
        dpBtn('years', DPM[m] + ' ' + y + ' ▾', false) +
        dpBtn('nav:1', '›', ym >= hi) +
        '</div><div class="calg">' +
        ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
          .map(function (w) {
            return '<i>' + w + '</i>';
          })
          .join('') +
        h +
        '</div><div class="calf">' +
        dpBtn('d:', 'Clear', false) +
        (atToday() < d.min || atToday() > d.max ? '' : dpBtn('d:' + atToday(), 'Today')) +
        '</div>';
    }
    d.el.innerHTML =
      '<div class="calp" role="dialog" aria-modal="true" aria-label="Choose date">' + h + '</div>';
    /* The wide "Month Year" and "Year" buttons need more room than the arrows. */
    var wide = d.el.querySelector('.calh [data-dp="years"]');
    if (wide) wide.style.cssText = 'width:auto;padding:0 10px;font-size:15px;font-weight:700';
  }
  function dpOpen(input) {
    dpClose();
    var min = input.min || '1940-01-01',
      max = input.max || +atToday().slice(0, 4) + 6 + '-12-31',
      at = input.value || atToday();
    if (at < min) at = min;
    if (at > max) at = max;
    var el = document.createElement('div');
    el.className = 'calov';
    DP = { input: input, el: el, min: min, max: max, y: +at.slice(0, 4), m: +at.slice(5, 7) - 1 };
    /* An empty box far in the past (date of birth) starts at the year list. */
    if (!input.value && max < atToday()) DP.view = 'y';
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.target === el) return dpClose();
      var b = ev.target.closest('[data-dp]');
      if (!b) return;
      var k = b.getAttribute('data-dp'),
        c = k.split(':')[0],
        v = k.slice(c.length + 1);
      if (c === 'd') {
        var box = DP.input;
        dpClose();
        box.value = v;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      if (c === 'years') DP.view = 'y';
      if (c === 'y') {
        DP.y = +v;
        DP.view = 'm';
      }
      if (c === 'm') {
        DP.m = +v;
        DP.view = '';
      }
      if (c === 'nav') {
        var n = new Date(DP.y, DP.m + +v, 1);
        DP.y = n.getFullYear();
        DP.m = n.getMonth();
      }
      dpDraw();
    });
    input.parentNode.appendChild(el);
    dpDraw();
  }
  function dpBox(ev) {
    var t = ev.target,
      role = typeof S !== 'undefined' && S && S.role;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'date') return null;
    return !role || role === 'principal' || role === 'vp' ? t : null;
  }
  /* The unit tests run the bridge with a window that takes no listeners. */
  if (window.addEventListener) {
    /* A read-only date box opens no browser calendar; it has to be set before the click. */
    ['pointerdown', 'focusin'].forEach(function (type) {
      window.addEventListener(
        type,
        function (ev) {
          var t = dpBox(ev);
          if (t) t.readOnly = true;
        },
        true,
      );
    });
    window.addEventListener(
      'click',
      function (ev) {
        var t = dpBox(ev);
        if (!t || t.disabled) return;
        ev.preventDefault();
        t.readOnly = true;
        dpOpen(t);
      },
      true,
    );
    window.addEventListener(
      'keydown',
      function (ev) {
        if (DP && ev.key === 'Escape') return dpClose();
        var t = dpBox(ev);
        if (t && (ev.key === 'Enter' || ev.key === ' ')) {
          ev.preventDefault();
          dpOpen(t);
        }
      },
      true,
    );
  }
})();
