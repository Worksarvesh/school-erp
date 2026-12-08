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
  function http(method, path, body, opt) {
    opt = opt || {};
    var h = { accept: 'application/json' };
    if (body !== undefined) h['content-type'] = 'application/json';
    if (!opt.anon && sess && sess.at) h.authorization = 'Bearer ' + sess.at;
    return fetch('/v1' + path, {
      method: method,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body, plainBody),
    }).then(
      function (r) {
        if (r.status === 401 && !opt.anon && !opt.retried && sess && sess.rt) {
          return refresh().then(function (ok) {
            if (!ok) {
              expired();
              throw fail(401, { error: { message: 'Your session has ended. Sign in again.' } });
            }
            return http(method, path, body, { retried: true });
          });
        }
        if (r.status === 204) return null;
        return r.text().then(function (t) {
          var j;
          try {
            j = t ? JSON.parse(t, htmlSafe) : null;
          } catch (_) {
            j = null;
          }
          if (!r.ok) throw fail(r.status, j);
          return j;
        });
      },
      function () {
        throw new Error('The server can’t be reached. Check your connection and try again.');
      },
    );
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
      /* The API refuses school data until a temporary password is replaced. */
      return sess.mustChange ? false : BR.hydrate();
    });
  }
  /* Who is signed in, and in which school with which permissions. */
  function loadMe(roleKey) {
    return http('GET', '/me').then(function (me) {
      /* UI language: one picked on the sign-in screen in this visit is saved to the account;
         otherwise the account's saved choice wins over the device's (i18n.js). */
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
      if (!m) {
        var e = new Error(
          roleKey === 'principal'
            ? 'No school is linked to this number yet.'
            : 'This account can’t sign in as ' + ROLE_NAME[roleKey] + '. Choose your own role.',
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
     A temporary password (new account, or reset by the school) must be replaced before anything
     else; the API refuses every other route until then. The step is drawn with the design's own
     sign-in parts (aHead, aField, aIn, aBtn). The temporary password stays in memory only. */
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
          'You signed in with a temporary password. Choose your own password to continue.',
        ) +
        P2.aField('New password', 'np', pwIn('np', 'At least 10 characters')) +
        P2.aField('Confirm new password', 'np2', pwIn('np2', 'Type it again')),
      dock: P2.aBtn('Save and continue', 'next') + P2.aBtn('Sign out', 'signout', 'ol'),
    };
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
        return BR.hydrate();
      })
      .then(
        function () {
          A.busy = false;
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

  /* ---------- credentials file ----------
     Right after an account is created, from what the screen already shows: the plain password
     is never asked of the API again (it only returns it once, in the create response). */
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
        'Sign in with the username and the initial password, then set your own password.',
      ].join('\r\n') + '\r\n';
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
          if (go === false) {
            tempPw = pw;
            showSetPw();
          }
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
        throw e.status === 429 ? msg(e) : 'That code is incorrect. Check the SMS and try again.';
      })
      .then(function (t) {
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
      });
  };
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

  /* ---------- start-up ---------- */
  BR.boot = function (render) {
    __P2.AS.setpw = setPwView;
    BR._render2 = render;
    apPoll();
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
    /* the signed-in person */
    var name = (myStaff && myStaff.fullName) || me.name || ROLE_NAME[sess.role];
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
    window.FS = done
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

  /* School calendar (Principal, Vice Principal, Admin): the current month with today marked, in the
     design's own grid. The prototype's sample month (November 2026) and its sample events are not
     real; school events have no backend yet, so the list says there are none. h holds the design's
     helpers of the calling part (isheet exists only in part 2, where days and Add event open sheets). */
  BR.calendar = function (h) {
    var now = new Date(),
      y = now.getFullYear(),
      mo = now.getMonth(),
      n = new Date(y, mo + 1, 0).getDate(),
      lead = (new Date(y, mo, 1).getDay() + 6) % 7,
      mon = MONTH[mo] + ' ' + y,
      c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (d) {
          return '<div class="h">' + d + '</div>';
        })
        .join('');
    for (var i = 0; i < lead; i++) c += '<div></div>';
    for (var d = 1; d <= n; d++) {
      var cls =
        'd' + (d === now.getDate() ? ' today' : '') + ((lead + d - 1) % 7 === 6 ? ' hol' : '');
      if (h.isheet) {
        var s = h.isheet(
          d + ' ' + mon,
          (lead + d - 1) % 7 === 6 ? 'Sunday' : '',
          { Events: 'None' },
          '<button class="bt ol" data-act="close">Close</button><button class="bt" data-act="addEv">Add event</button>',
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
    return {
      title: mon,
      sub: 'School calendar',
      body:
        '<div class="card"><div class="cal">' +
        c +
        '</div></div><p class="note">Shaded days have events. Sundays and holidays are in red.</p>' +
        h.sec('Events this month') +
        '<div class="card"><div class="empty">No events this month.</div></div>' +
        '<button class="bt ol w"' +
        (h.isheet ? ' data-act="addEv"' : '') +
        '>' +
        h.ic('plus', 's') +
        'Add event</button>',
    };
  };

  /* Staff leave (Principal, Vice Principal): the school's staff_leave requests from the API (APPROVALS,
     tag Leave) instead of the prototype's sample people. Each pending request shows Reject and Approve
     under it, as in the Approval Center list, and again in its details sheet: Approve asks to confirm,
     Reject opens the request, where a reason is required. The server decides; a member's own request
     (the VP's own leave goes to the Principal) shows no buttons. */
  BR.leaves = function (h) {
    var L = APPROVALS.filter(function (a) {
      return a.tag === 'Leave';
    });
    var tone = {
      pending: ['wait', 'Pending'],
      approved: ['ok', 'Approved'],
      rejected: ['no', 'Rejected'],
    };
    function rows(list) {
      return list.map(function (a) {
        var t = tone[a.status] || ['', a.status],
          kvs = {
            Type: h.esc(a.type || 'Staff leave'),
            Role: h.esc(a.role || '—'),
            Classes: h.esc(a.scope || '—'),
            Details: h.esc(a.detail || '—'),
            Requested: h.esc(a.date || '—'),
            Status: h.st(t[0], t[1]),
          },
          dec = a.status === 'pending' && !a.mine,
          btns = dec
            ? '<button class="bt ol" data-go="appr:' +
              a.id +
              '">Reject</button><button class="bt" data-act="approve:' +
              a.id +
              '">Approve</button>'
            : null;
        var r = h.row({
          av: h.ini(a.by || '?'),
          t: h.esc(a.by || 'Staff member'),
          d: h.esc(a.type || 'Staff leave'),
          end: h.st(t[0], t[1]),
          is: h.isheet(h.esc(a.by || 'Staff member'), h.esc(a.type || 'Staff leave'), kvs, btns),
        });
        return dec
          ? '<div class="card">' +
              r +
              '<div class="btns" style="padding:0 14px 14px;margin:0">' +
              btns +
              '</div></div>'
          : r;
      });
    }
    function block(title, list, none) {
      return (
        h.sec(title) +
        (list.length
          ? list[0].status === 'pending'
            ? rows(list)
                .map(function (x) {
                  return x.indexOf('<div class="card">') === 0 ? x : h.card([x]);
                })
                .join('')
            : h.card(rows(list))
          : '<div class="card"><div class="empty">' + none + '</div></div>')
      );
    }
    return {
      title: 'Staff leave',
      sub: 'Leave requests',
      body:
        block(
          'Pending',
          L.filter(function (a) {
            return a.status === 'pending';
          }),
          'No leave requests waiting.',
        ) +
        block(
          'Decided',
          L.filter(function (a) {
            return a.status !== 'pending';
          }),
          'No decided leave requests yet.',
        ),
    };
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
  function apMerge(mine, queue) {
    (mine || []).forEach(function (r) {
      MINE[r.id] = true;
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
  BR.loadApprovals = function () {
    if (!sess || !sess.school) return Promise.resolve(false);
    var before = JSON.stringify(
      APPROVALS.map(function (x) {
        return [x.sid || x.id, x.status];
      }),
    );
    return apFetch().then(function (r) {
      apMerge(r.mine, r.queue);
      apCredentials();
      if (SETUP_DONE) {
        SETUP_DONE = false;
        return BR.hydrate().then(function () {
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
      if (!(g >= 1 && g <= 12)) return { err: 'Only Classes 1 to 12 can be added for now' };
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
  var CRED_ASKED = {};
  function apCredentials() {
    var r = S.req,
      it =
        r &&
        APPROVALS.find(function (x) {
          return x.id === r.id;
        });
    if (!it || !it.sid || it.status !== 'approved' || !it.rec || it.rec.pw) return;
    if (
      ['student_admission', 'teacher_addition', 'non_teaching_staff_addition'].indexOf(it.atype) < 0
    )
      return;
    if (CRED_ASKED[it.sid]) return;
    CRED_ASKED[it.sid] = true;
    http('POST', sp('/approvals/' + it.sid + '/credentials')).then(
      function (c) {
        it.rec.u = c.credentials.username;
        it.rec.pw = c.credentials.temporaryPassword;
        if (S.req === r && curKey() === 'reqpend') render(true);
      },
      function (e) {
        // Given out once only (409 after that, e.g. after a reload): asking again cannot help.
        CRED_ASKED[it.sid] = !!e && (e.status === 409 || e.status === 403);
      },
    );
  }
  /* New requests and decisions from other devices show up within half a minute. Screens are only
     redrawn where nothing is being typed: lists of requests, Request pending, and tab roots. */
  var apTimer = null;
  function apPoll() {
    if (apTimer || typeof setInterval !== 'function') return;
    apTimer = setInterval(function () {
      if (!sess || !S.role || document.hidden) return;
      BR.loadApprovals().then(
        function (changed) {
          if (!changed) return;
          var sh = document.getElementById('bk');
          if (sh && !sh.hidden) return;
          var key = S.stack.length ? S.stack[S.stack.length - 1] : '';
          if (!key || key === 'reqpend' || key === 'myreq' || key.indexOf('appr') === 0) {
            if ((S.role === 'principal' || S.role === 'vp') && BR._render2) BR._render2(true);
            else render(true);
          }
        },
        function () {},
      );
    }, 30000);
  }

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
    if (sylAct1(a)) return true;
    if (setupAct1(a)) return true;
    if (/^(chgDrop:|setDaysSave$|subAddOk:|subRm:)/.test(a)) return false;
    if (a.indexOf('approve:') === 0 || a.indexOf('reject:') === 0) return apDecide(a, 1);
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
    /* approve: opens the "Are you sure" sheet (prototype); approveY: and reject: decide */
    if (a.indexOf('approveY:') === 0 || a.indexOf('reject:') === 0) return apDecide(a, 2);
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
})();
