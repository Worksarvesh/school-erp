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
    return e;
  }
  function http(method, path, body, opt) {
    opt = opt || {};
    var h = { accept: 'application/json' };
    if (body !== undefined) h['content-type'] = 'application/json';
    if (!opt.anon && sess && sess.at) h.authorization = 'Bearer ' + sess.at;
    return fetch('/v1' + path, {
      method: method,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body),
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
            j = t ? JSON.parse(t) : null;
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
      var want = ROLE_KEY[roleKey],
        m = (me.schools || []).filter(function (s) {
          return (s.roles || []).indexOf(want) > -1;
        })[0];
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
  BR.otpRequest = function (phone) {
    return http('POST', '/auth/otp/request', { phone: '+91' + phone }, { anon: true }).then(
      function () {},
      function (e) {
        throw msg(e);
      },
    );
  };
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
    if (!S.role && sess && sess.role && sess.rt && ROLE_KEY[sess.role]) {
      /* Signed in but the page's own place was lost (the app was closed): open the role's home. */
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
          if (S.role === 'admin') admMode(false);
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
          return;
        }
        var jobs = [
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
    var lead = staff.filter(function (x) {
      return x.staffType === 'admin' || x.staffType === 'vice_principal';
    });
    ADM.length = 0;
    lead.forEach(function (x) {
      ADM.push({
        n: x.fullName,
        d: x.staffType === 'admin' ? 'Admin' : 'Vice Principal',
        u: x.username,
        id: x.id,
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
        });
      });
    }

    /* setup checklist: done once the school has an academic year and classes */
    var done = !!R.year && CLS12.length > 0;
    window.FS = done
      ? { pending: false, year: true, days: true, cls: true, onb: true }
      : { pending: true, year: !!R.year, days: !!R.timings, cls: CLS12.length > 0 };
    window.ADM_FRESH = false;

    /* approvals are not in the API yet: start from an empty Approval Center, not sample requests */
    APPROVALS.length = 0;
  }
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
  function createStudent(body, admGen, tries) {
    tries = tries || 0;
    body.admissionNumber = admGen(tries);
    return http('POST', sp('/students'), body).catch(function (e) {
      /* The API names admission and roll clashes in one message, so move both on and count every
         try: a clash on either one ends within 8 tries. */
      if (e.status === 409 && tries < 8) {
        body.rollNumber = (body.rollNumber || 0) + 1;
        return createStudent(body, admGen, tries + 1);
      }
      throw e;
    });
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

  BR.act1 = function (a) {
    if (!S.role) return false;
    /* Download credentials (Login details, right after adding a student or staff member) */
    if (a === 'rqdl') {
      var dr = S.req;
      if (dr && dr.rec && dr.rec.u && dr.rec.pw)
        downloadCredentials({ n: dr.n, role: dr.role, u: dr.rec.u, pw: dr.rec.pw });
      return true;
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
      var body = { fullName: nm, sectionId: IDS.sec[cn + '|' + sv], rollNumber: roll };
      run(createStudent(body, nextAdm()), function (r) {
        var s = r.student,
          en = s.enrollment || {};
        var ns = {
          i: STU.length,
          id: s.id,
          u: s.username,
          pw: r.credentials && r.credentials.temporaryPassword,
          n: s.fullName,
          g: false,
          c: cn,
          s: sv,
          yr: SCHOOL.year,
          k: en.rollNumber || body.rollNumber,
          adm: s.admissionNumber,
        };
        STU.push(ns);
        S.seg.asN = '';
        S.seg.asOpen = true;
        var sT = stuTim(ns),
          sinf = CLN(cn) + '-' + sv + ' · Roll ' + ns.k + ' · ' + ns.adm + ' · ' + SCHOOL.year;
        reqShow({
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
        });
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
      run(
        http('POST', sp('/staff'), {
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
        function (r) {
          TCH.unshift({
            i: 0,
            id: r.staff.id,
            u: r.staff.username,
            pw: r.credentials && r.credentials.temporaryPassword,
            n: tn,
            sub: subs.join(', '),
            subs: subs,
            lv: ct ? tLv(tcn) : null,
            exp: 0,
            p: true,
            ct: cs,
            cls: cs,
            g: tg,
          });
          TCH.forEach(function (x, j) {
            x.i = j;
          });
          delete G.trN;
          delete G.trG;
          delete G.trSubs;
          G.trOpen = true;
          var tinfo = ct
            ? 'Class teacher of ' + cs + ' · ' + subs.join(', ')
            : 'Subject teacher · ' + subs.join(', ');
          reqShow({
            rec: TCH[0],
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
          });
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
      run(
        mk.then(function (id) {
          return http('POST', sp('/staff'), {
            fullName: nN,
            staffType: 'non_teaching',
            designationId: id,
            gender: gOut(nG),
          });
        }),
        function (r) {
          var gi = Math.max(0, NS_DEPT.indexOf(nD));
          var nr = {
            i: NON.length,
            id: r.staff.id,
            u: r.staff.username,
            pw: r.credentials && r.credentials.temporaryPassword,
            n: nN,
            gi: gi,
            role: NGR[gi][2],
            p: true,
            g: nG,
          };
          NON.push(nr);
          NGR[gi][1]++;
          delete S.seg.nsN;
          delete S.seg.nsG;
          S.seg.nsOpen = true;
          reqShow({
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
          });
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
    return false;
  };

  /* ---------- part 2 actions: Principal and Vice Principal ---------- */
  BR.act2 = function (a) {
    var P2 = window.__P2;
    if (!P2) return false;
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
      http('POST', sp('/staff/' + rx.id + '/reset-password'), {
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
      http('PATCH', sp('/staff/' + tx.id), { status: on ? 'active' : 'inactive' }).then(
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
        };
        if (window.__P2) __P2.ADM.push(row);
        ADM.push({ n: name, d: row.role, u: row.u, id: row.id });
        return { u: res.staff.username, p: res.credentials.temporaryPassword };
      },
      function (e) {
        throw msg(e);
      },
    );
  };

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
          .join(''),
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
