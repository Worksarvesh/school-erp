/*
 * UI language for the staff app: English (default), Hindi, Marathi.
 *
 * The design (design/school-app-v2.html) builds every screen as English HTML strings, so this file
 * translates the rendered page instead of the design's code. A MutationObserver on #app replaces:
 *   - text nodes and the placeholder, aria-label and title attributes whose whole (trimmed) text is
 *     a known UI string (packages/i18n/src/locales/<lang>/staff.json, inlined by the build);
 *   - texts that match a pattern of that file ("Good morning, {{name}}"); the values keep their
 *     English text unless they are UI strings themselves ("Sign in as {{role}}");
 *   - dates made only of month and weekday names, numbers and punctuation ("Thursday, 26 November").
 * Anything else, such as names, classes, sample records and times, stays as it is. User data
 * containers never change: [data-i18n-skip] and the SKIP selectors below.
 * In English nothing on the page changes except the language picker (sign-in screens and Profile).
 */
(function () {
  'use strict';
  var KEY = 'app.language';
  var LANGS = ['en', 'hi', 'mr'];
  var NAMES = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };
  var SHORT = { en: 'EN', hi: 'हि', mr: 'मरा' };
  var ATTRS = ['placeholder', 'aria-label', 'title'];
  /*
   * Containers that only ever hold data (found on every screen of every role): initials, register
   * names, the school monogram, chat messages, request IDs, tags, period labels, names in mark
   * entry, old and new values of a change, the teacher list of a picker. Messages and notices share
   * containers with UI text, so there the exact-match rule is what keeps data as it is.
   */
  var SKIP =
    '[data-i18n-skip],.ava,.nm,.mono,.bub,.aid,.ytag,.ttr .tm,.mrow .rm,.diff .o,.diff .n,optgroup,script,style,textarea';
  var DATA = window.I18N_DATA || {};
  /* Medium (language) names are translated only inside these elements: elsewhere "Hindi" may be a
     subject the school named, which stays as named. */
  var MEDIUM = '[data-i18n-medium]';

  var lang = 'en';
  try {
    var saved = localStorage.getItem(KEY);
    if (LANGS.indexOf(saved) > -1) lang = saved;
  } catch (e) {}

  /* ---------- dictionary ---------- */
  var VALUE = {
    time: '\\d{1,2}:\\d{2}(?: ?[AaPp][Mm])?',
    pct: '\\d+(?:\\.\\d+)?%',
    section: '[A-Z]',
    year: '\\d{4}(?:–\\d{2})?',
    day: '[A-Z][a-z]+day',
    /* 8, 8-B, 11-Science A, 1–4 */
    class: '\\d{1,2}(?:-[A-Za-z][A-Za-z ]*|–\\d{1,2})?',
    n: '[\\d,]+',
    a: '[\\d,]+',
    b: '[\\d,]+',
    roll: '\\d+',
    /* "{{start}} to {{end}}": a time or a date only, so "Welcome back to Sunrise" stays as it is. */
    start: '\\d{1,2}:\\d{2}(?: ?[ap]m)?|\\d{1,2} [A-Z][a-z]{2,8}(?: \\d{4})?',
    end: '\\d{1,2}:\\d{2}(?: ?[ap]m)?|\\d{1,2} [A-Z][a-z]{2,8}(?: \\d{4})?',
  };
  var escRe = function (s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };
  var dicts = {};
  function dict(l) {
    if (dicts[l]) return dicts[l];
    var exact = new Map(),
      patterns = [];
    (DATA[l] || []).forEach(function (pair) {
      var en = pair[0],
        tr = pair[1];
      if (en.indexOf('{{') < 0) {
        exact.set(en, tr);
        return;
      }
      var names = [];
      var src = en
        .split(/(\{\{\w+\}\})/)
        .map(function (part) {
          var m = /^\{\{(\w+)\}\}$/.exec(part);
          if (!m) return escRe(part);
          names.push(m[1]);
          return '(' + (VALUE[m[1]] || '.+?') + ')';
        })
        .join('');
      patterns.push({ re: new RegExp('^' + src + '$'), names: names, tr: tr, fixed: en.length });
    });
    /* The most specific pattern (most fixed text) wins. */
    patterns.sort(function (x, y) {
      return y.fixed - x.fixed;
    });
    dicts[l] = { exact: exact, patterns: patterns, dates: dateNames(l) };
    return dicts[l];
  }

  /* English month and weekday names (long and short, as the design writes them) -> the language's. */
  function dateNames(l) {
    var map = new Map(),
      loc = l + '-IN';
    var put = function (o, d) {
      /* Hindi and Marathi short months are abbreviations with a mark (नव॰); full names read better. */
      var en = new Intl.DateTimeFormat('en-US', o).format(d),
        tr = new Intl.DateTimeFormat(loc, o.month ? { month: 'long' } : o).format(d);
      map.set(en, tr);
      if (o.month === 'short' && en === 'Sep') map.set('Sept', tr);
    };
    for (var m = 0; m < 12; m++) {
      put({ month: 'long' }, new Date(2026, m, 1));
      put({ month: 'short' }, new Date(2026, m, 1));
    }
    for (var w = 0; w < 7; w++) {
      put({ weekday: 'long' }, new Date(2026, 10, 1 + w));
      put({ weekday: 'short' }, new Date(2026, 10, 1 + w));
    }
    return map;
  }

  function dateText(text, d) {
    if (!/^[A-Za-z0-9\s,·•:%/–-]+$/.test(text)) return null;
    var words = text.match(/[A-Za-z]+/g);
    if (!words) return null;
    var named = 0;
    for (var i = 0; i < words.length; i++) {
      if (d.dates.has(words[i])) named++;
      else if (!d.exact.has(words[i]) && !/^(am|pm)$/.test(words[i])) return null;
    }
    if (!named) return null;
    return text.replace(/[A-Za-z]+/g, function (w) {
      return d.dates.get(w) || d.exact.get(w) || w;
    });
  }

  /* "Semi-English Marathi, English" -> each medium name in the language; longest first, whole
     words only ("English" inside "Semi-English" is left to the longer name). */
  var mediumRes = {};
  function mediumify(text, l) {
    var res =
      mediumRes[l] ||
      (mediumRes[l] = ((DATA.mediums && DATA.mediums[l]) || [])
        .slice()
        .sort(function (x, y) {
          return y[0].length - x[0].length;
        })
        .map(function (p) {
          return [new RegExp('(^|[^A-Za-z-])' + escRe(p[0]) + '(?![A-Za-z])', 'g'), p[1]];
        }));
    return res.reduce(function (t, r) {
      return t.replace(r[0], function (_m, pre) {
        return pre + r[1];
      });
    }, text);
  }

  /* A whole text first; else its parts between " · ", " • " and ", " ("Roll 3 · Attendance"):
     each part that is a UI text is translated, the rest (names, classes) stays. */
  var SEP = /(\s+[·•]\s*|,\s+)/;
  function translate(text, l) {
    var whole = translateOne(text, l);
    if (whole != null || !SEP.test(text)) return whole;
    var changed = false;
    var out = text.split(SEP).map(function (part, i) {
      if (i % 2 || !part) return part;
      var t = translateOne(part, l);
      if (t == null) return part;
      changed = true;
      return t;
    });
    return changed ? out.join('') : null;
  }

  function translateOne(text, l) {
    var d = dict(l);
    var hit = d.exact.get(text);
    if (hit !== undefined) return hit;
    var date = dateText(text, d);
    if (date) return date;
    for (var i = 0; i < d.patterns.length; i++) {
      var p = d.patterns[i],
        m = p.re.exec(text);
      if (!m) continue;
      var out = p.tr;
      p.names.forEach(function (name, j) {
        var v = m[j + 1];
        var tv = d.exact.get(v);
        if (tv === undefined) tv = dateText(v, d) || v;
        out = out.split('{{' + name + '}}').join(tv);
      });
      return out;
    }
    return null;
  }

  /* ---------- the page ---------- */
  var app = document.getElementById('app');
  var origText = new WeakMap(),
    wroteText = new WeakMap(),
    origAttr = new WeakMap(),
    wroteAttr = new WeakMap();
  var skipped = function (el) {
    return !el || !!el.closest(SKIP);
  };

  /* Calendar weekday initials (S M T W T F S): seven .h cells, translated by position. */
  function weekdayInitial(node) {
    var cell = node.parentElement;
    if (!cell || !cell.classList.contains('h') || !cell.parentElement) return null;
    var cells = Array.prototype.filter.call(cell.parentElement.children, function (c) {
      return c.classList.contains('h');
    });
    if (cells.length !== 7) return null;
    var first = origText.get(cells[0].firstChild) || cells[0].textContent.trim();
    var idx = cells.indexOf(cell);
    var day = first === 'M' ? (idx + 1) % 7 : idx;
    return new Intl.DateTimeFormat(lang + '-IN', { weekday: 'narrow' }).format(
      new Date(2026, 10, 1 + day),
    );
  }

  function doText(n) {
    var v = n.nodeValue;
    if (wroteText.get(n) !== v) origText.set(n, v);
    var en = origText.get(n),
      t = en.trim(),
      next = en;
    if (lang !== 'en' && t && /[A-Za-z]/.test(t) && !skipped(n.parentElement)) {
      var tr = /^[A-Z]$/.test(t) ? weekdayInitial(n) : translate(t, lang);
      if (n.parentElement.closest(MEDIUM)) tr = mediumify(tr == null ? t : tr, lang);
      if (tr != null) next = en.replace(t, tr);
    }
    wroteText.set(n, next);
    if (v !== next) n.nodeValue = next;
  }

  function doAttr(el, a) {
    if (!el.hasAttribute(a)) return;
    var v = el.getAttribute(a),
      o = origAttr.get(el) || {},
      w = wroteAttr.get(el) || {};
    if (w[a] !== v) o[a] = v;
    origAttr.set(el, o);
    var next = o[a];
    if (lang !== 'en' && /[A-Za-z]/.test(next) && !skipped(el)) {
      var tr = translate(next.trim(), lang);
      if (el.closest(MEDIUM)) tr = mediumify(tr == null ? next.trim() : tr, lang);
      if (tr != null) next = tr;
    }
    w[a] = next;
    wroteAttr.set(el, w);
    if (v !== next) el.setAttribute(a, next);
  }

  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (var n = tw.nextNode(); n; n = tw.nextNode()) doText(n);
    var els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    els.forEach(function (el) {
      ATTRS.forEach(function (a) {
        doAttr(el, a);
      });
    });
  }

  /* ---------- language picker ---------- */
  var ui = function (key) {
    return dict(lang).exact.get(key) || key;
  };
  function chips(cls) {
    return LANGS.map(function (l) {
      return (
        '<button type="button" class="chip' +
        (l === lang ? ' on' : '') +
        '" data-i18n-lang="' +
        l +
        '" lang="' +
        l +
        '" aria-pressed="' +
        (l === lang) +
        '" aria-label="' +
        NAMES[l] +
        '">' +
        (cls === 'short' ? SHORT[l] : NAMES[l]) +
        '</button>'
      );
    }).join('');
  }
  /* Sign-in screens: compact "EN | हि | मरा" in the top-right corner, over the page. */
  function pickers() {
    var S = window.S;
    var signedIn = !!(S && S.role);
    var top = app.querySelector('#i18n-picker');
    if (!signedIn) {
      if (!top) {
        top = document.createElement('div');
        top.id = 'i18n-picker';
        top.className = 'chips';
        top.setAttribute('data-i18n-skip', '');
        top.setAttribute('role', 'group');
        top.style.cssText =
          'position:absolute;top:10px;right:12px;z-index:30;padding:0;gap:4px;overflow:visible';
        app.appendChild(top);
      }
      /* Only real changes: every write is a mutation that calls pickers() again. */
      if (top.getAttribute('aria-label') !== ui('Language'))
        top.setAttribute('aria-label', ui('Language'));
      var html = chips('short');
      if (top._html !== html) top.innerHTML = top._html = html;
    } else if (top) top.remove();
    /* Profile tab: a Language section at the end of the page. */
    var main = app.querySelector('#main');
    var onProfile = signedIn && S.tab === 'more' && !(S.stack && S.stack.length) && main;
    var row = app.querySelector('#i18n-profile');
    if (onProfile) {
      if (!row || row.parentElement !== main) {
        row = document.createElement('div');
        row.id = 'i18n-profile';
        row.setAttribute('data-i18n-skip', '');
        /* Above the Log out button (and Switch role), else at the end. */
        var out = main.querySelector('.bt.dg'),
          before = out;
        while (before && before.parentElement !== main) before = before.parentElement;
        var prev = before && before.previousElementSibling;
        if (prev && prev.matches('.bt.ol')) before = prev;
        main.insertBefore(row, before || null);
      }
      var inner =
        '<div class="sec"><h2>' +
        ui('Language') +
        '</h2></div><div class="chips" role="group" aria-label="' +
        ui('Language') +
        '">' +
        chips('long') +
        '</div>';
      if (row._html !== inner) row.innerHTML = row._html = inner;
    } else if (row) row.remove();
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-i18n-lang]');
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    setLanguage(b.getAttribute('data-i18n-lang'));
  });

  /* ---------- Devanagari font ---------- */
  /*
   * Same family names as the design's fonts, limited to Devanagari letters: in Hindi and Marathi the
   * browser takes those letters from Noto Sans Devanagari and every Latin letter and shared sign
   * (such as ₹) from the design's own font. The rules exist only while hi or mr is on, so English
   * renders exactly as the design, including its own Devanagari icon letters.
   */
  var RANGE = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+A830-A839,U+A8E0-A8FF';
  var face = function (family, weight) {
    return (
      "@font-face{font-family:'" +
      family +
      "';font-style:normal;font-weight:" +
      weight +
      ';font-display:swap;src:url(fonts/NotoSansDevanagari-' +
      weight +
      '.ttf) format("truetype");unicode-range:' +
      RANGE +
      '}'
    );
  };
  var addStyle = function (id, css) {
    var st = document.createElement('style');
    st.id = id;
    st.textContent = css;
    document.head.appendChild(st);
    return st;
  };
  var fonts = addStyle(
    'i18n-fonts',
    [400, 500, 600, 700]
      .map(function (w) {
        return face('Public Sans', w);
      })
      .concat([face('Source Serif 4', 600)])
      .join('\n'),
  );
  addStyle(
    'i18n-ui',
    [
      /* Devanagari needs taller lines than Latin; only for hi and mr. */
      'html[lang=hi] #app,html[lang=mr] #app{line-height:1.5}',
      /* Sign-in picker: sits on the dark header, so the chosen language gets an outline. */
      '#i18n-picker .chip{padding:5px 10px;font-size:12px}',
      '#i18n-picker .chip.on{border-color:#fff;box-shadow:0 0 0 1px #fff}',
      'html[lang=hi] nav .nl,html[lang=mr] nav .nl{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    ].join('\n'),
  );
  var useFonts = function () {
    fonts.disabled = lang === 'en';
    if (fonts.sheet) fonts.sheet.disabled = lang === 'en';
  };
  useFonts();

  /* ---------- switching ---------- */
  function setLanguage(l, opt) {
    if (LANGS.indexOf(l) < 0) return;
    var changed = l !== lang;
    lang = l;
    try {
      localStorage.setItem(KEY, l);
    } catch (e) {}
    document.documentElement.lang = l;
    useFonts();
    walk(app);
    pickers();
    if (changed && !(opt && opt.fromServer) && window.BR && BR.savePreferredLanguage)
      BR.savePreferredLanguage(l);
  }

  window.I18N = {
    get: function () {
      return lang;
    },
    set: setLanguage,
    /* After sign-in the account's saved language wins over the device's. */
    fromServer: function (l) {
      if (LANGS.indexOf(l) > -1) setLanguage(l, { fromServer: true });
    },
    translate: function (text) {
      return lang === 'en' ? text : translate(text, lang) || text;
    },
  };

  if (lang !== 'en') document.documentElement.lang = lang;
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.type === 'childList')
        Array.prototype.forEach.call(r.addedNodes, function (n) {
          walk(n);
        });
      else if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttr(r.target, r.attributeName);
    });
    pickers();
  }).observe(app, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });
  walk(app);
  /* The design renders on DOMContentLoaded; the observer picks that up. */
})();
