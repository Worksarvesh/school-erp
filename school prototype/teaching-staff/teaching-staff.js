/* ===== Merged app. Admin, Teaching and Non-teaching staff come from this script.
   Principal, Vice Principal and sign-in come from the second script (school-app-v2), which has its own helpers.
   Each document/window listener below only runs for the side that is on screen. ===== */
function __isV2() {
  return typeof S === 'undefined' || !S || !S.role || S.role === 'principal' || S.role === 'vp';
}
[
  'click',
  'dblclick',
  'input',
  'change',
  'keydown',
  'keyup',
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
  'paste',
  'focusin',
  'focusout',
  'submit',
].forEach(function (t) {
  window.addEventListener(
    t,
    function (e) {
      e.__v2 = __isV2();
    },
    true,
  );
});
function __patchEL(want) {
  var add = EventTarget.prototype.addEventListener;
  [document, window].forEach(function (tg) {
    tg.addEventListener = function (t, f, o) {
      return add.call(
        tg,
        t,
        function (e) {
          var v = e && typeof e.__v2 === 'boolean' ? e.__v2 : __isV2();
          if (v === want) return f.apply(this, arguments);
        },
        o,
      );
    };
  });
}
function __unpatchEL() {
  delete document.addEventListener;
  delete window.addEventListener;
}
__patchEL(false);
/* ============ icons ============ */
var P = {
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  chk: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  ch: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8"/>',
  cap: '<path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 9v6"/>',
  teach:
    '<rect x="9" y="3" width="13" height="10" rx="1"/><circle cx="5" cy="9" r="2.5"/><path d="M1.5 21v-3.5A3.5 3.5 0 0 1 5 14h1.5l4-3"/><path d="M8 21v-5"/>',
  badge:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M10 3v3h4V3"/><circle cx="12" cy="11" r="2.5"/><path d="M8 17.5a4 4 0 0 1 8 0"/>',
  trash:
    '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  rupee: '<path d="M6 4h12M6 9h12M9 4c4 0 6 1.8 6 5s-2.5 5-6.5 5H6l8 7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  flag: '<path d="M4 22V4M4 4h12l-2 4 2 4H4"/>',
  box: '<path d="M21 16V8l-9-5-9 5v8l9 5z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  alert:
    '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3"/>',
  attach:
    '<path d="M21.4 11l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  layers: '<path d="M12 2L2 7l10 5 10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
  mega: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
};
function ic(n, c) {
  return (
    '<svg class="i' +
    (c ? ' ' + c : '') +
    '" viewBox="0 0 24 24" aria-hidden="true">' +
    (P[n] || '') +
    '</svg>'
  );
}

/* ============ colour schemes (same as reference) ============ */
var SCH = {
  navy: { n: 'Navy and brass', sw: ['#1F3A5F', '#1E6B6B', '#5B6B2E', '#9A6A1C'], l: null, d: null },
  forest: {
    n: 'Forest',
    sw: ['#1E5B43', '#2F6F7A', '#6B7A2B', '#A56A1B'],
    l: {
      bg: '#F2F4EF',
      hov: '#EAEEE6',
      line: '#DDE3D8',
      hdr: '#1E4D3A',
      c1: '#1E5B43',
      c2: '#2F6F7A',
      c3: '#6B7A2B',
      c4: '#A56A1B',
    },
    d: {
      bg: '#101612',
      card: '#172019',
      hov: '#1E2A22',
      line: '#25322A',
      hdr: '#14231C',
      c1: '#7FCBA0',
      c2: '#77BEC8',
      c3: '#B9C97A',
      c4: '#E0B15A',
    },
  },
  maroon: {
    n: 'Maroon',
    sw: ['#8A2D43', '#9A5B1E', '#6E5A2B', '#2F6F6A'],
    l: {
      bg: '#F7F2EE',
      hov: '#F1E9E3',
      line: '#E8DDD5',
      hdr: '#6B2433',
      c1: '#8A2D43',
      c2: '#9A5B1E',
      c3: '#6E5A2B',
      c4: '#2F6F6A',
    },
    d: {
      bg: '#161011',
      card: '#1F1719',
      hov: '#2A1F22',
      line: '#35272B',
      hdr: '#2A1218',
      c1: '#E59AAB',
      c2: '#E0B27A',
      c3: '#C9BB7C',
      c4: '#7FC4BD',
    },
  },
  indigo: {
    n: 'Indigo',
    sw: ['#4B3FA0', '#2A6F9A', '#3F7D5A', '#A0641F'],
    l: {
      bg: '#F4F3F8',
      hov: '#EDEBF4',
      line: '#E2E0EC',
      hdr: '#3A2F6B',
      c1: '#4B3FA0',
      c2: '#2A6F9A',
      c3: '#3F7D5A',
      c4: '#A0641F',
    },
    d: {
      bg: '#11101D',
      card: '#181730',
      hov: '#211F3B',
      line: '#2A2848',
      hdr: '#1A1735',
      c1: '#A99BF0',
      c2: '#7DB9E0',
      c3: '#7CCBA0',
      c4: '#E0B15A',
    },
  },
  graphite: {
    n: 'Graphite and saffron',
    sw: ['#2B2F36', '#5A6270', '#7A6A4F', '#C2791C'],
    l: {
      bg: '#F4F4F2',
      hov: '#ECECE9',
      line: '#E0E0DC',
      hdr: '#2B2F36',
      c1: '#2B2F36',
      c2: '#5A6270',
      c3: '#7A6A4F',
      c4: '#C2791C',
    },
    d: {
      bg: '#121315',
      card: '#1A1C1F',
      hov: '#212429',
      line: '#2A2D32',
      hdr: '#1A1C20',
      c1: '#D5D9E0',
      c2: '#A9B1BD',
      c3: '#CDBFA3',
      c4: '#F0A94A',
    },
  },
};
var SCHN = 'navy',
  KS = ['bg', 'card', 'hov', 'line', 'hdr', 'c1', 'c2', 'c3', 'c4'];
try {
  var sv = localStorage.getItem('vps-sch');
  if (sv && SCH[sv]) SCHN = sv;
  var th = localStorage.getItem('vps-theme');
  if (th) document.documentElement.dataset.theme = th;
} catch (_) {}
function applyScheme() {
  var r = document.documentElement,
    dk = r.dataset.theme === 'dark',
    p = SCH[SCHN][dk ? 'd' : 'l'];
  KS.forEach(function (k) {
    if (p && p[k]) r.style.setProperty('--' + k, p[k]);
    else r.style.removeProperty('--' + k);
  });
}
applyScheme();

/* ============ data ============ */
var SCHOOL = {
  name: 'Vidyanjali Public School',
  mono: 'VP',
  city: 'Nagpur',
  code: 'VPS-NGP-0142',
  year: '2026–27',
  date: 'Thursday, 26 November',
};

var APPROVALS = [
  {
    id: 'APR-2611-0384',
    tag: 'Timetable',
    type: 'Timetable publication',
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: 'Class 8, sections A–C',
    date: '26 Nov, 9:42 am',
    status: 'pending',
    detail:
      'Revised timetable for the winter session, effective 1 Dec. Period 1 moves to 8:10 am. Two teacher swaps between 8-B and 8-C for Science.',
    docs: 'timetable_8_winter.pdf',
  },
  {
    id: 'APR-2611-0381',
    tag: 'Leave',
    type: 'Staff leave, 2 days',
    by: 'Rahul Deshmukh',
    role: 'Teacher, Mathematics',
    scope: 'Classes 9-A, 9-B, 10-A',
    date: '26 Nov, 8:15 am',
    status: 'pending',
    detail:
      'Casual leave on 1–2 Dec for a family function in Amravati. 9 periods need substitutes.',
    docs: '—',
  },
  {
    id: 'APR-2511-0377',
    tag: 'Finance',
    type: 'Fees allocation, term 2',
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: 'Classes 5–7',
    date: '25 Nov, 4:30 pm',
    status: 'pending',
    detail:
      'Term 2 fee allocation with category concessions. Tuition unchanged; lab fee revised from ₹1,200 to ₹1,500.',
    docs: 'fees_term2_5-7.xlsx',
  },
  {
    id: 'APR-2511-0372',
    tag: 'Staff',
    type: 'Teacher addition',
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: 'Science department',
    date: '25 Nov, 11:05 am',
    status: 'pending',
    detail:
      'New appointment: Sneha Wankhede, M.Sc. Chemistry, B.Ed. Proposed for Chemistry, classes 9–10.',
    docs: 'sneha_w_resume.pdf',
  },
  {
    id: 'APR-2411-0366',
    tag: 'Results',
    type: 'Results publication',
    by: 'Meera Kulkarni',
    role: 'Vice Principal',
    scope: 'Class 10, Unit Test 2',
    date: '24 Nov, 2:20 pm',
    status: 'approved',
    detail: 'Unit Test 2 results for 10-A and 10-B. All marks verified by subject teachers.',
    docs: '—',
  },
  {
    id: 'APR-2311-0359',
    tag: 'Staff',
    type: 'Teacher assignment change',
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: '7-B, English',
    date: '23 Nov, 10:00 am',
    status: 'rejected',
    detail: 'Move Anjali Patil from 7-B English to 6-A English mid-term.',
    docs: '—',
  },
];
APPROVALS.unshift({
  id: 'APR-2611-0386',
  tag: 'Room',
  type: 'Room swap request',
  by: 'Swati Barapatre',
  role: 'Teacher, Science',
  scope: '10-A Science, Friday period 3',
  cls: 'Lab 1 → R-204',
  date: '26 Nov, 10:05 am',
  status: 'pending',
  detail:
    'Swap Lab 1 with R-204 for 10-A Science on Friday, period 3. Lab 1 is booked for the 12-Science practical.',
  docs: '—',
});
[
  ['APR-2611-0384', '8-A to 8-C'],
  ['APR-2611-0381', '9-A, 9-B, 10-A'],
  ['APR-2511-0377', '5 to 7'],
  ['APR-2511-0372', '9 to 10'],
  ['APR-2411-0366', '10-A, 10-B', { decidedRole: 'Principal' }],
  [
    'APR-2311-0359',
    '7-B',
    {
      decidedRole: 'Vice Principal',
      decidedBy: 'Meera Kulkarni',
      comment: 'Mid-term change would disrupt 7-B. Revisit in April.',
    },
  ],
].forEach(function (z) {
  var a = APPROVALS.find(function (x) {
    return x.id === z[0];
  });
  a.cls = z[1];
  if (z[2]) Object.assign(a, z[2]);
});
var STUDENTS_8B = [
  'Aarav Bhoyar',
  'Ananya Gawande',
  'Arjun Thakre',
  'Bhakti Raut',
  'Chinmay Pande',
  'Diya Meshram',
  'Eshan Kale',
  'Gauri Ingle',
  'Harsh Lonare',
  'Ishita Dhote',
  'Jay Wasnik',
  'Kavya Barde',
  'Krish Nagpure',
  'Mansi Chaudhari',
  'Neel Bawane',
  'Ojas Shende',
  'Pari Zade',
  'Pranav Hatwar',
  'Riya Khobragade',
  'Sahil Dongre',
  'Sanika Tidke',
  'Shaurya Bhagat',
  'Tanvi Mohod',
  'Vedant Ghodmare',
  'Yash Sontakke',
];
var TEACHER_DAY = [
  { n: 'Period 1', t: '8:10', c: '8-B', s: 'Mathematics', room: 'R-204', st: 'past' },
  { n: 'Period 2', t: '8:55', c: '9-A', s: 'Mathematics', room: 'R-301', st: 'past' },
  { n: 'Period 3', t: '9:40', c: 'Free', s: 'Staff room', st: 'past' },
  { n: 'Period 4', t: '10:45', c: '8-B', s: 'Mathematics', room: 'R-204', st: 'now' },
  { n: 'Period 5', t: '11:30', c: '10-A', s: 'Mathematics', room: 'R-402', st: '' },
  { n: 'Period 6', t: '12:15', c: '7-C', s: 'Substitution', room: 'R-112', st: '' },
  { n: 'Period 7', t: '1:30', c: '9-B', s: 'Mathematics', room: 'R-302', st: '' },
];
var NOTICES = [
  { t: 'Inter-school sports meet on Saturday, 28 Nov', a: 'Students', w: 'Today', imp: 1 },
  { t: 'Winter uniform from 1 Dec', a: 'All', w: '20 Nov', imp: 0 },
  { t: 'Annual day rehearsals begin 1 Dec', a: 'Teachers', w: '18 Nov', imp: 0 },
];

/* ============ state ============ */
var S = {
  role: null,
  pick: 'principal',
  tab: 'home',
  stack: [],
  att: {},
  apprFilter: 'all',
  dirMode: 'stu',
  ttDay: 'Mon',
  checkedIn: null,
  mark: {},
  taskF: 'open',
  attMode: 'daily',
  noticeF: 'All',
  seg: {},
};
STUDENTS_8B.forEach(function (_, i) {
  S.att[i] = 'P';
});

var ROLES = {
  principal: {
    name: 'Principal',
    g: 'F',
    console: 'Principal’s console',
    person: 'Dr. Sunita Mahajan',
    short: 'Dr. Mahajan',
    init: 'SM',
    desc: 'School overview, approvals, admins, branding',
    tabs: [
      ['home', 'Home', 'home'],
      ['directory', 'People', 'users'],
      ['approvals', 'Approvals', 'chk'],
      ['notices', 'Notices', 'bell'],
      ['more', 'Profile', 'avatar'],
    ],
  },
  vp: {
    name: 'Vice Principal',
    g: 'F',
    console: 'Vice Principal’s console',
    person: 'Meera Kulkarni',
    short: 'Meera',
    init: 'MK',
    desc: 'Daily operations, approvals, exams, substitutes',
    tabs: [
      ['home', 'Today', 'home'],
      ['approvals', 'Approvals', 'chk'],
      ['classrooms', 'Classes', 'layers'],
      ['substitutes', 'Cover', 'swap'],
      ['more', 'Profile', 'avatar'],
    ],
  },
  admin: {
    name: 'Admin',
    console: 'Admin console',
    person: 'Kavita Joshi',
    g: 'F',
    short: 'Kavita',
    init: 'KJ',
    desc: 'Admissions, setup, fees, timetable, records',
    tabs: [
      ['home', 'Home', 'home'],
      ['audit', 'Audit log', 'shield'],
      ['timetable', 'Timetable', 'cal'],
      ['exams_a', 'Results', 'chart'],
      ['more', 'Profile', 'avatar'],
    ],
  },
  teacher: {
    name: 'Teaching staff',
    g: 'M',
    console: 'Teacher, Class 8-B',
    person: 'Rahul Deshmukh',
    short: 'Rahul',
    init: 'RD',
    desc: 'Class teacher 8-B, Mathematics for 7–10',
    tabs: [
      ['home', 'Today', 'home'],
      ['attendance', 'Attendance', 'chk'],
      ['homework', 'Homework', 'book'],
      ['msgs', 'Messages', 'msg'],
      ['more', 'Profile', 'avatar'],
    ],
  },
  staff: {
    name: 'Non-teaching staff',
    g: 'M',
    console: 'Lab assistant, Science',
    person: 'Prakash Wagh',
    short: 'Prakash',
    init: 'PW',
    desc: 'Lab assistant, Science department',
    tabs: [
      ['home', 'Today', 'home'],
      ['tasks', 'Tasks', 'list'],
      ['assets', 'Assets', 'box'],
      ['leave', 'Leave', 'clock'],
      ['more', 'Profile', 'avatar'],
    ],
  },
};
var MORE = {
  principal: [
    [
      'School',
      [
        ['perf', 'Academic performance', 'chart', 'Class and subject results'],
        ['staffperf', 'Staff performance', 'users', 'Attendance, leave, assignments'],
        ['calendar', 'School calendar', 'cal', 'Events and holidays'],
        ['leaves', 'Staff leave', 'clock', 'Who is away and when'],
      ],
    ],
    [
      'Administration',
      [
        ['admins', 'Admin accounts', 'key', '2 admins, 1 vice principal'],
        ['branding', 'School branding', 'brush', 'Name, logo, colours'],
      ],
    ],
  ],
  vp: [
    ['Academics', [['exams', 'Exam coordination', 'doc', 'Unit Test 3 schedule']]],
    [
      'People',
      [
        ['discipline', 'Discipline records', 'flag', '2 open this week'],
        ['coord', 'Staff coordination', 'users', 'Assigned work and status'],
        ['leaves', 'Staff leave', 'clock', 'Who is away and when'],
      ],
    ],
  ],
  admin: [
    ['Academic', [['promo', 'Transfer and promotion', 'swap', 'Move students between classes']]],
    ['', [['myreq', 'My approval requests', 'chk', '3 waiting on Principal or VP']]],
  ],
  teacher: [
    [
      'Teaching',
      [
        ['marks', 'Marks entry', 'pen', 'Unit Test 3, open until 5 Dec'],
        ['tt', 'My timetable', 'cal', 'Today’s periods'],
      ],
    ],
    ['My class 8-B', [['classperf', 'Student performance', 'chart', '25 students']]],
    [
      'Me',
      [
        ['leave', 'Leave', 'clock', '8 casual leaves left'],
        ['subreq', 'Substitution requests', 'swap', 'Ask for cover'],
      ],
    ],
  ],
  staff: [
    [
      'Me',
      [
        ['satt', 'My attendance', 'chk', 'Check-in, check-out, status'],
        ['profile', 'My profile', 'users', 'Employee details'],
        ['smsgs', 'Messages', 'msg', 'Internal only'],
      ],
    ],
  ],
};
var TAB_AC = ['--c1', '--c2', '--c3', '--c4', '--c1'];

/* ============ helpers ============ */
function $(s) {
  return document.querySelector(s);
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function ini(n) {
  var w = n.replace(/^(Mr|Mrs|Ms|Dr)\.\s*/, '').split(' ');
  return (w[0][0] + (w[1] ? w[1][0] : '')).toUpperCase();
}
function st(k, l) {
  return (
    '<span class="st ' +
    ({ ok: 'ok', no: 'bad', wait: 'warn', info: 'inf' }[k] || 'mut') +
    '">' +
    l +
    '</span>'
  );
}
var stMap = {
  pending: ['wait', 'Pending'],
  approved: ['ok', 'Approved'],
  rejected: ['no', 'Rejected'],
};
function row(o) {
  var lead = o.av
    ? '<span class="ava">' + o.av + '</span>'
    : o.ico
      ? '<span class="ava sq"' +
        (o.done
          ? ' style="background:var(--ok);color:var(--on)" role="img" aria-label="Done"'
          : '') +
        '>' +
        ic(o.done ? 'tick' : o.ico, 's') +
        '</span>'
      : '';
  var tag = o.go ? 'button' : 'div';
  return (
    '<' +
    tag +
    ' class="row"' +
    (o.go ? ' data-go="' + o.go + '"' : '') +
    '>' +
    lead +
    '<div class="rm"><h3>' +
    o.t +
    '</h3>' +
    (o.d ? '<p>' + o.d + '</p>' : '') +
    '</div>' +
    (o.end != null && o.end !== '' ? '<span class="rt">' + o.end + '</span>' : '') +
    (o.go && o.chev !== false ? '<span class="ch">' + ic('ch', 's') + '</span>' : '') +
    '</' +
    tag +
    '>'
  );
}
function card(rows) {
  return '<div class="card">' + rows.join('') + '</div>';
}
function sec(t, a, go) {
  return (
    '<div class="sec"><h2>' +
    t +
    '</h2>' +
    (a ? '<button data-go="' + go + '">' + a + '</button>' : '') +
    '</div>'
  );
}
function kv(o) {
  return (
    '<div class="card pad kvw">' +
    Object.keys(o)
      .map(function (k) {
        return '<div class="kv"><span>' + k + '</span><b>' + o[k] + '</b></div>';
      })
      .join('') +
    '</div>'
  );
}
function ms(a) {
  return (
    '<div class="ms">' +
    a
      .map(function (x) {
        return '<div><b>' + x[0] + '</b><small>' + x[1] + '</small></div>';
      })
      .join('') +
    '</div>'
  );
}
function tiles(a) {
  return (
    '<div class="grid">' +
    a
      .map(function (t) {
        return (
          '<button class="tile" data-go="' +
          t[0] +
          '" style="--ac:var(' +
          t[3] +
          ')"><span style="min-width:0"><b>' +
          t[1] +
          '</b><small>' +
          t[2] +
          '</small></span><span class="ch">' +
          ic('ch') +
          '</span></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function sk(a) {
  return (
    '<div class="sk">' +
    a
      .map(function (s) {
        return '<button data-go="' + s[0] + '">' + ic(s[2]) + s[1] + '</button>';
      })
      .join('') +
    '</div>'
  );
}
function chips(a, cur, attr) {
  return (
    '<div class="chips">' +
    a
      .map(function (x) {
        return (
          '<button class="chip' +
          (String(cur) === String(x[0]) ? ' on' : '') +
          '" data-' +
          attr +
          '="' +
          x[0] +
          '">' +
          x[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function fakeChips(a) {
  return chips(
    a.map(function (x) {
      return [x, x];
    }),
    a[0],
    'noop',
  );
}
function tabsH(a, cur, attr) {
  return (
    '<div class="tabs">' +
    a
      .map(function (x) {
        return (
          '<button class="' +
          (String(cur) === String(x[0]) ? 'on' : '') +
          '" data-' +
          attr +
          '="' +
          x[0] +
          '">' +
          x[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function field(l, inp, opt) {
  return (
    '<div><label class="lbl">' +
    l +
    (opt ? ' <em>(optional)</em>' : '') +
    '</label>' +
    inp +
    '</div>'
  );
}
function input(v, ph, type, id) {
  return (
    '<input class="in" type="' +
    (type || 'text') +
    '" value="' +
    esc(v || '') +
    '" placeholder="' +
    esc(ph || '') +
    '"' +
    (id ? ' id="' + id + '"' : '') +
    '>'
  );
}
function select(opts, sel) {
  return (
    '<select class="in">' +
    opts
      .map(function (o) {
        return '<option' + (o === sel ? ' selected' : '') + '>' + o + '</option>';
      })
      .join('') +
    '</select>'
  );
}
function textarea(v, ph, id) {
  return (
    '<textarea class="in"' +
    (id ? ' id="' + id + '"' : '') +
    ' placeholder="' +
    esc(ph || '') +
    '">' +
    esc(v || '') +
    '</textarea>'
  );
}
function fileBtn(t) {
  return '<button class="in fileb">' + ic('attach', 's') + t + '</button>';
}
function bar(label, v, lo) {
  return (
    '<div class="mt"><b style="font-weight:600">' +
    label +
    '</b><span class="num">' +
    v +
    '%</span></div><div class="bar2"><i class="' +
    (lo ? 'lo' : '') +
    '" style="width:' +
    v +
    '%"></i></div>'
  );
}
function pending() {
  return APPROVALS.filter(function (a) {
    return a.status === 'pending';
  });
}

/* ============ screens ============ */
var V = {};

/* ---- Principal ---- */
V['principal.home'] = function () {
  var pend = pending();
  return {
    greet: true,
    title: 'Good morning, Dr. Mahajan',
    sub: SCHOOL.date,
    body:
      tiles([
        ['dir:stu', STU.length.toLocaleString('en-IN'), 'Students', '--c1'],
        ['dir:tch', String(TCH.length), 'Teaching staff', '--c2'],
        ['dir:non', String(NON.length), 'Non-teaching staff', '--c3'],
        ['perf', '36', 'Classes and sections', '--c4'],
      ]) +
      sec('Needs your attention') +
      card([
        row({
          t: 'Pending approvals',
          end: '<span class="num">' + pend.length + '</span>',
          go: 'tab:approvals',
        }),
        row({
          t: 'Sections without attendance',
          end: '<span class="num">2</span>',
          go: 'unmarked',
        }),
        row({ t: 'Staff away today', end: '<span class="num">4</span>', go: 'leaves' }),
        row({
          t: 'Sections without a class teacher',
          end: '<span class="num mut">0</span>',
          go: 'perf',
        }),
      ]) +
      sk([
        ['compose', 'Notice', 'bell'],
        ['calendar', 'Calendar', 'cal'],
        ['leaves', 'Staff leave', 'clock'],
        ['perf', 'Reports', 'chart'],
      ]) +
      sec('Attendance today') +
      '<div class="card pad">' +
      bar('Students', 95) +
      bar('Teaching staff', 94) +
      bar('Non-teaching staff', 92) +
      '</div>' +
      '<button class="tile" data-go="perf" style="--ac:var(--c2)"><span><b>89%</b><small>Pass rate, Unit Test 2</small></span><span class="ch">' +
      ic('ch') +
      '</span></button>' +
      sec('Notices', 'View all', 'tab:notices') +
      card(
        NOTICES.slice(0, 2).map(function (n) {
          return row({
            t: esc(n.t),
            d: n.a + ', ' + n.w + (n.imp ? ' · <span class="bad">Important</span>' : ''),
          });
        }),
      ),
  };
};

V['unmarked'] = function () {
  return {
    title: 'Sections without attendance',
    sub: 'Thursday 26 Nov, 10:40 am',
    body:
      card([
        row({
          av: 'PB',
          t: '6-C',
          d: 'Class teacher: Pooja Bhende. Reminder sent 9:30 am.',
          end: st('wait', 'Overdue'),
        }),
        row({
          av: 'NR',
          t: '11-Science',
          d: 'Class teacher Nitin Raut is on leave. No cover assigned.',
          end: st('no', 'No teacher'),
        }),
      ]) +
      '<div class="btns"><button class="bt" data-act="toast:Reminder sent to both sections">Send reminder</button></div>',
  };
};

var APIC = {
  Setup: ['layers', '--c3'],
  Timetable: ['cal', '--c1'],
  Leave: ['clock', '--c2'],
  Finance: ['rupee', '--c4'],
  Staff: ['users', '--c1'],
  Results: ['chart', '--c3'],
  Room: ['swap', '--c2'],
};
function apCard(a) {
  var x = APIC[a.tag] || ['doc', '--c1'],
    sm = {
      pending: ['s-w', 'Pending'],
      approved: ['s-o', 'Approved'],
      rejected: ['s-n', 'Rejected'],
    }[a.status],
    d = a.date.split(',')[0];
  return (
    '<div class="apc"><button class="aph" data-go="appr:' +
    a.id +
    '"><span class="qi" style="--qc:var(' +
    x[1] +
    ')">' +
    ic(x[0]) +
    '</span>' +
    '<div class="rm"><div class="aid">' +
    a.id +
    '</div><h3>' +
    a.type +
    '</h3><p>Requested by: <b>' +
    a.by +
    '</b></p><p>Class: <b>' +
    (a.cls || a.scope) +
    '</b></p><p>Date: <b>' +
    d +
    ' 2026' +
    (d === nowAt().split(',')[0] ? ' (Today)' : '') +
    '</b></p></div>' +
    '<span class="apr"><span class="aps ' +
    sm[0] +
    '">' +
    sm[1] +
    '</span>' +
    (a.status === 'pending' ? '' : '<span class="ch">' + ic('ch', 's') + '</span>') +
    '</span></button>' +
    (a.status === 'pending' && canDecide(a)
      ? '<div class="apb"><button class="bt rj" data-act="rejS:' +
        a.id +
        '">' +
        ic('x', 's') +
        'Reject</button><button class="bt apv" data-act="approve:' +
        a.id +
        '">' +
        ic('tick', 's') +
        'Approve</button></div>'
      : a.status === 'approved'
        ? '<div class="apft">' +
          ic('chk', 's') +
          'Approved by ' +
          (a.decidedRole || 'Principal') +
          '<button data-go="appr:' +
          a.id +
          '">View Log</button></div>'
        : '<div class="aprs">' +
          ic('alert', 's') +
          '<span>Reason: ' +
          esc(a.comment || 'No reason given.') +
          '</span></div>') +
    '</div>'
  );
}
V['approvals'] = function () {
  var f = S.apprFilter,
    items = APPROVALS.filter(function (a) {
      return f === 'all' || a.status === f;
    }),
    c = function (k) {
      return APPROVALS.filter(function (a) {
        return a.status === k;
      }).length;
    };
  return {
    title: 'Approval Center',
    body:
      '<div class="apf">' +
      [
        ['all', 'All (' + APPROVALS.length + ')'],
        ['pending', 'Pending (' + c('pending') + ')'],
        ['approved', 'Approved'],
        ['rejected', 'Rejected'],
      ]
        .map(function (t) {
          return (
            '<button class="' +
            (f === t[0] ? 'on' : '') +
            '" data-appr="' +
            t[0] +
            '">' +
            t[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (items.length
        ? items.map(apCard).join('')
        : '<div class="card empty">All caught up.<br>New requests show up here as soon as they are submitted.</div>'),
  };
};

/* Only the Principal or Vice Principal decide a request, and never one they raised themselves */
function canDecide(a) {
  return (S.role === 'principal' || S.role === 'vp') && !!a && a.by !== ROLES[S.role].person;
}
/* Notifications: its own page with New and Read tabs. Opening one marks it read; the bell dot shows only while something is unread */
var NOTIFS = [
  {
    id: 1,
    ico: 'chk',
    t: 'New request: Timetable publication',
    d: 'Kavita Joshi · Today, 9:42 am',
    req: 'Timetable publication',
  },
  { id: 2, ico: 'alert', t: '6-C attendance is overdue', d: 'Today, 9:30 am' },
  { id: 3, ico: 'clock', t: 'Rahul Deshmukh applied for leave', d: 'Today, 8:15 am' },
  {
    id: 4,
    ico: 'chk',
    t: 'Unit Test 2 results approved',
    d: 'Dr. Sunita Mahajan · Yesterday, 5:10 pm',
    read: true,
  },
  {
    id: 5,
    ico: 'bell',
    t: 'Parent-teacher meeting moved to 5 Dec',
    d: 'Office · 24 Nov, 11:00 am',
    read: true,
  },
  {
    id: 6,
    ico: 'users',
    t: '3 new admissions added to Class 1',
    d: '24 Nov, 10:20 am',
    read: true,
  },
];
function nUnread() {
  return NOTIFS.filter(function (n) {
    return !n.read;
  }).length;
}
V['notifs'] = function () {
  var f = S.seg.nf === 'read' ? 'read' : 'new',
    L = NOTIFS.filter(function (n) {
      return f === 'read' ? n.read : !n.read;
    }),
    u = nUnread();
  return {
    title: 'Notifications',
    sub: u ? u + ' new' : 'All caught up',
    body:
      '<div class="apf"><button class="' +
      (f === 'new' ? 'on' : '') +
      '" data-act="nf:new">New (' +
      u +
      ')</button><button class="' +
      (f === 'read' ? 'on' : '') +
      '" data-act="nf:read">Read (' +
      (NOTIFS.length - u) +
      ')</button></div>' +
      (L.length
        ? '<div class="card">' +
          L.map(function (n) {
            return (
              '<button class="row" data-act="nOpen:' +
              n.id +
              '"><span class="ava sq">' +
              ic(n.ico, 's') +
              '</span><div class="rm"><h3' +
              (n.read ? ' style="font-weight:500"' : '') +
              '>' +
              n.t +
              '</h3><p>' +
              n.d +
              '</p></div>' +
              (n.read
                ? ''
                : '<span class="rt"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ac)"></span></span>') +
              '</button>'
            );
          }).join('') +
          '</div>'
        : '<div class="card empty">' +
          (f === 'new' ? 'No new notifications.' : 'Nothing read yet.') +
          '</div>') +
      (f === 'new' && L.length
        ? '<button class="bt ol w" data-act="nAllRead">' +
          ic('chk', 's') +
          'Mark all as read</button>'
        : ''),
  };
};
V['appr'] = function (id) {
  var a = APPROVALS.find(function (x) {
      return x.id === id;
    }),
    dec = canDecide(a);
  var steps = '<li class="done"><h3>Submitted by ' + a.by + '</h3><p>' + a.date + '</p></li>';
  if (a.status === 'pending')
    steps +=
      '<li class="now"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li>';
  if (a.status === 'approved')
    steps +=
      '<li class="done"><h3>Approved by ' +
      (a.decidedBy || 'Dr. Sunita Mahajan') +
      '</h3><p>' +
      (a.decidedAt || '24 Nov, 5:10 pm') +
      '</p></li><li class="done"><h3>Published</h3><p>Students notified</p></li>';
  if (a.status === 'rejected')
    steps +=
      '<li class="x"><h3>Rejected by ' +
      (a.decidedBy || 'Meera Kulkarni') +
      '</h3><p>' +
      esc(a.comment || 'Mid-term change would disrupt 7-B. Revisit in April.') +
      '</p></li>';
  return {
    title: a.type,
    sub: a.id,
    body:
      '<span class="lbl">' +
      a.tag +
      '</span><p class="body">' +
      a.detail +
      '</p>' +
      kv({
        'Requested by': a.by + '<small>' + a.role + '</small>',
        'Applies to': a.scope,
        Submitted: a.date,
        Attachment: a.docs !== '—' ? '<span class="inf">' + a.docs + '</span>' : 'None',
        Status: st.apply(null, stMap[a.status]),
      }) +
      sec('Approval history') +
      '<div class="card"><ol class="tl">' +
      steps +
      '</ol></div>' +
      (a.status === 'pending' && dec
        ? field('Comment', textarea('', 'Required when rejecting', 'apprC'), true)
        : '') +
      (a.status === 'pending' && !dec
        ? '<div class="flag info">' +
          ic('info', 's') +
          '<div>Waiting for the Principal or Vice Principal to approve. You can’t approve or reject your own request.</div></div>'
        : ''),
    dock:
      a.status === 'pending' && dec
        ? '<div class="btns"><button class="bt dg" data-act="reject:' +
          a.id +
          '">Reject</button><button class="bt" data-act="approve:' +
          a.id +
          '">Approve</button></div>'
        : '',
  };
};

/* ---- People directory (generated roster) ---- */
function R(n) {
  n = (n * 9301 + 49297) % 233280;
  return n / 233280;
}
var BN = [
    'Aarav',
    'Reyansh',
    'Arjun',
    'Vivaan',
    'Om',
    'Sahil',
    'Harsh',
    'Yash',
    'Kabir',
    'Advait',
    'Pranav',
    'Shaurya',
    'Vedant',
    'Ojas',
    'Chinmay',
  ],
  GN = [
    'Saanvi',
    'Ananya',
    'Diya',
    'Ishita',
    'Gauri',
    'Kavya',
    'Riya',
    'Tanvi',
    'Mansi',
    'Pari',
    'Sanika',
    'Bhakti',
    'Navya',
    'Anvi',
    'Mihika',
  ],
  LN = [
    'Wankhede',
    'Bhoyar',
    'Deshmukh',
    'Thakre',
    'Gawande',
    'Raut',
    'Meshram',
    'Kale',
    'Ingle',
    'Dhote',
    'Wasnik',
    'Barde',
    'Nagpure',
    'Bawane',
    'Shende',
    'Zade',
    'Hatwar',
    'Dongre',
    'Tidke',
    'Bhagat',
    'Mohod',
    'Ghodmare',
    'Sontakke',
    'Kulkarni',
    'Patil',
    'Joshi',
    'Pande',
    'Khobragade',
    'Chaudhari',
    'Lonare',
  ];
/* Classes and sections added from Academic setup. Custom classes get ids 13+ and a name (Nursery, LKG...) */
var CNAME = {},
  CPOS = {},
  SECX = {},
  CSUBJ = {};
/* Class 11 and 12 streams. A stream's sections are named "<Stream> <Letter>" (e.g. "Science A") so each stream keeps its own sections.
   CSUBJS[class][stream] = that stream's subjects. SUBJ_CUSTOM = subjects the admin typed in. */
/* XSTR = custom Class 11/12 stream names (e.g. Vocational). SECCAP['class|section'] = planned students from Set up classes. */
var XSTR = [],
  SECCAP = {};
var CSUBJS = {},
  SUBJ_CUSTOM = [],
  STREAMS = ['Science', 'Commerce', 'Arts'],
  STRL = { Science: 'Science', Commerce: 'Commerce', Arts: 'Arts / Humanities' };
function stLabel(s) {
  return STRL[s] || s;
}
/* Subject catalogue: general list for Nursery to Class 10, and one list per stream for Classes 11 and 12 */
var SUB_GEN = [
  'English',
  'Hindi',
  'Marathi',
  'Sanskrit',
  'Mathematics',
  'Science',
  'Social Science',
  'EVS',
  'Environmental Studies',
  'History',
  'Geography',
  'Computer',
  'Coding & Programming',
  'Artificial Intelligence',
  'Robotics',
  'Physical education',
  'Yoga',
  'Art',
  'Drawing',
  'Music',
  'General Knowledge',
  'Moral Science',
  'Value Education',
  'Life Skills',
  'Financial Literacy',
];
var SUB_STR = {
  Science: [
    'English',
    'Hindi',
    'Marathi',
    'Sanskrit',
    'Physics',
    'Chemistry',
    'Biology',
    'Mathematics',
    'Computer',
    'Coding & Programming',
    'Artificial Intelligence',
    'Robotics',
    'Psychology',
    'Environmental Studies',
    'Informatics Practices',
    'Data Science',
    'Physical education',
    'Yoga',
    'Life Skills',
  ],
  Commerce: [
    'English',
    'Hindi',
    'Marathi',
    'Accountancy',
    'Business Studies',
    'Economics',
    'Mathematics',
    'Commerce',
    'Entrepreneurship',
    'Financial Literacy',
    'Computer',
    'Informatics Practices',
    'Legal Studies',
    'Artificial Intelligence',
    'Physical education',
    'Yoga',
    'Life Skills',
  ],
  Arts: [
    'English',
    'Hindi',
    'Marathi',
    'Sanskrit',
    'History',
    'Geography',
    'Political Science',
    'Economics',
    'Psychology',
    'Music',
    'Art',
    'Drawing',
    'Moral Science',
    'Value Education',
    'Entrepreneurship',
    'Sociology',
    'Legal Studies',
    'Informatics Practices',
    'Physical education',
    'Yoga',
    'Life Skills',
  ],
};
/* subjects the original (sample) classes 11 and 12 start with, per stream */
var SUB_STR_DEF = {
  Science: [
    'English',
    'Physics',
    'Chemistry',
    'Mathematics',
    'Biology',
    'Computer',
    'Physical education',
  ],
  Commerce: [
    'English',
    'Accountancy',
    'Business Studies',
    'Economics',
    'Mathematics',
    'Physical education',
  ],
  Arts: ['English', 'History', 'Geography', 'Political Science', 'Economics', 'Physical education'],
};
function subCat(st) {
  var L = (st ? SUB_STR[st] || SUB_GEN : SUB_GEN).slice();
  SUBJ_CUSTOM.forEach(function (x) {
    if (L.indexOf(x) < 0) L.push(x);
  });
  return L;
}
/* basic subjects of a class, ticked by default when adding subjects */
function subBasic(c, st) {
  if (st) return (SUB_STR_DEF[st] || []).slice();
  if (c > 12)
    return CPOS[c] === 'start'
      ? ['English', 'Hindi', 'Mathematics', 'EVS', 'Drawing', 'Music']
      : ['English', 'Hindi', 'Mathematics', 'Science', 'Computer'];
  return c <= 5
    ? ['English', 'Hindi', 'Marathi', 'Mathematics', 'EVS', 'Art', 'Physical education']
    : c <= 10
      ? [
          'English',
          'Hindi',
          'Marathi',
          'Mathematics',
          'Science',
          'Social Science',
          'Computer',
          'Physical education',
        ]
      : ['English', 'Mathematics', 'Physics', 'Chemistry', 'Physical education'];
}
function sbTxt(L) {
  return L.length
    ? L.length + ' selected · ' + esc(L.join(', '))
    : '<em class="faint" style="font-style:normal">Select subjects</em>';
}
function CLN(c) {
  return CNAME[c] || 'Class ' + c;
}
function CSH(c) {
  return CNAME[c] || String(c);
}
function CLID(v) {
  v = String(v || '');
  for (var i = 0; i < CLS12.length; i++) if (CLN(CLS12[i]) === v) return CLS12[i];
  return Number(v.replace('Class ', '')) || 0;
}
function SEC(c) {
  if (SECX[c]) return SECX[c];
  return c <= 5
    ? ['A', 'B', 'C', 'D']
    : c <= 10
      ? ['A', 'B', 'C']
      : ['Science A', 'Science B', 'Commerce A', 'Commerce B', 'Arts A'];
}
/* Stream sections look like 'Science A'. Helpers for stream classes (11-12) */
function secStream(x) {
  var m = /^(.+) ([A-Z])$/.exec(x);
  if (m) return m[1];
  x = String(x);
  return (
    XSTR.concat(STREAMS).filter(function (t) {
      return x.indexOf(t + ' ') === 0;
    })[0] || ''
  );
}
function secPart(x) {
  var st = secStream(x);
  return st ? x.slice(st.length + 1) : x;
}
function streamsOf(c) {
  var o = [];
  SEC(c).forEach(function (x) {
    var st = secStream(x);
    if (st && o.indexOf(st) < 0) o.push(st);
  });
  return o;
}
function nextLetter(c, st) {
  var L = SEC(c)
      .filter(function (x) {
        return secStream(x) === st;
      })
      .map(function (x) {
        return x.slice(-1);
      })
      .sort(),
    l = L[L.length - 1];
  return l ? (l < 'Z' ? String.fromCharCode(l.charCodeAt(0) + 1) : '') : 'A';
}
function secAv(x) {
  var st = secStream(x);
  return st ? st[0] + secPart(x).slice(0, 2) : x[0];
}
var LV = [
    ['Primary', 'Class 1–4'],
    ['Middle', 'Class 5–7'],
    ['Secondary', 'Class 8–10'],
    ['Senior', 'Class 11–12'],
  ],
  LV_ANY = ['All levels', 'All classes'];
var STU = [];
for (var c = 1; c <= 12; c++)
  SEC(c).forEach(function (s, si) {
    var n = 26 + Math.floor(R(c * 13 + si * 5) * 10);
    for (var k = 0; k < n; k++) {
      var q = c * 977 + si * 131 + k * 17,
        g = R(q) > 0.5,
        sur = LN[(q * 7 + 3) % 30];
      STU.push({
        i: STU.length,
        n: (g ? GN : BN)[q % 15] + ' ' + sur,
        g: g,
        c: c,
        s: s,
        k: k + 1,
        att: 68 + Math.floor(R(q + 1) * 32),
        adm: 'ADM/' + (2026 - c + 1) + '/' + String(100 + ((q * 3) % 900)).padStart(4, '0'),
      });
    }
  });
/* Student username: sch + 4-digit school no. + st + 5-digit serial, e.g. sch0001st00001 (s alone is non-teaching staff). Given once, never reused or changed. */
var STU_SEQ = 0;
function stuUser() {
  return 'sch0001st' + String(++STU_SEQ).padStart(5, '0');
}
STU.forEach(function (x) {
  x.u = stuUser();
});
var SUBJ = [
    'Mathematics',
    'Science',
    'English',
    'Hindi',
    'Marathi',
    'Social Science',
    'Computer',
    'Physical education',
    'Art',
    'Commerce',
  ],
  TCH = [];
for (var i = 0; i < 62; i++) {
  var g = R(i + 500) > 0.45,
    lv = Math.min(3, Math.floor(i / 16));
  TCH.push({
    i: i,
    n: (g ? 'Ms. ' : 'Mr. ') + (g ? GN : BN)[(i * 7) % 15] + ' ' + LN[(i * 11 + 5) % 30],
    sub: SUBJ[(i * 3 + lv) % 10],
    lv: lv,
    exp: 2 + Math.floor(R(i + 9) * 24),
    p: R(i + 77) > 0.07,
    ct: null,
    g: g ? 'Female' : 'Male',
  });
}
var ctI = 0;
for (var c2 = 1; c2 <= 12; c2++)
  SEC(c2).forEach(function (s) {
    var lv = c2 <= 4 ? 0 : c2 <= 7 ? 1 : c2 <= 10 ? 2 : 3,
      f = TCH.filter(function (t) {
        return t.lv === lv && !t.ct;
      });
    if (f.length) f[0].ct = c2 + '-' + s;
  });
var NGR = [
    ['Administration', 4, 'Office clerk'],
    ['Accounts', 2, 'Accountant'],
    ['Library', 2, 'Librarian'],
    ['Lab assistants', 4, 'Lab assistant'],
    ['Transport', 6, 'Bus driver'],
    ['Security', 3, 'Security guard'],
    ['Housekeeping', 5, 'Housekeeper'],
  ],
  NON = [];
NGR.forEach(function (r, gi) {
  for (var k = 0; k < r[1]; k++) {
    var q = gi * 50 + k,
      g = R(q + 300) > 0.5;
    NON.push({
      i: NON.length,
      n:
        gi === 3 && k === 0
          ? 'Prakash Wagh'
          : (g ? GN : BN)[(q * 3) % 15] + ' ' + LN[(q * 13 + 2) % 30],
      gi: gi,
      role: r[2],
      p: R(q + 40) > 0.1,
      g: (gi === 3 && k === 0) || !g ? 'Male' : 'Female',
    });
  }
});
var D = { c: 9, s: 'All', q: '', lv: 'All', sb: 'All', open: {} };

function dStu() {
  var q = D.q.toLowerCase(),
    A = STU.filter(function (x) {
      return x.c === D.c && (D.s === 'All' || x.s === D.s) && x.n.toLowerCase().indexOf(q) > -1;
    });
  return A.length
    ? A.map(function (x) {
        var r = R(x.i + 300),
          sv = r < 0.06 ? ['no', 'Absent'] : r < 0.09 ? ['wait', 'On Leave'] : ['ok', 'Present'];
        return (
          '<button class="row" data-sp="' +
          x.i +
          '"><span class="ava">' +
          ini(x.n) +
          '</span><div class="rm"><h3>' +
          esc(x.n) +
          '</h3><p>' +
          x.adm +
          ' • ' +
          CLN(x.c) +
          '-' +
          x.s +
          '</p><p>Roll ' +
          x.k +
          ' · Attendance <span class="' +
          (x.att < 75 ? 'bad' : '') +
          '">' +
          x.att +
          '%</span></p></div><span class="rt">' +
          st(sv[0], sv[1]) +
          '</span><span class="ch">' +
          ic('ch', 's') +
          '</span></button>'
        );
      }).join('')
    : '<div class="empty">No student found in Class ' + D.c + '.</div>';
}
function dTf() {
  var q = D.q.toLowerCase();
  return TCH.filter(function (x) {
    return (
      (D.lv === 'All' || x.lv === +D.lv) &&
      (D.sb === 'All' || x.sub === D.sb) &&
      x.n.toLowerCase().indexOf(q) > -1
    );
  });
}
function dTch() {
  var A = dTf();
  return A.length
    ? A.map(function (x) {
        return (
          '<button class="row" data-tp="' +
          x.i +
          '"><span class="ava">' +
          ini(x.n) +
          '</span><div class="rm"><h3>' +
          esc(x.n) +
          '</h3><p>' +
          esc(x.sub) +
          ' · ' +
          (LV[x.lv] || LV_ANY)[1] +
          '</p></div><span class="rt ' +
          (x.p ? 'ok' : 'bad') +
          '">' +
          (x.p ? 'Present' : 'Absent') +
          '<small>' +
          x.exp +
          ' yrs</small></span></button>'
        );
      }).join('')
    : '<div class="empty">No teacher found.</div>';
}
function dNon() {
  var q = D.q.toLowerCase(),
    h = '';
  NGR.forEach(function (r, gi) {
    var all = NON.filter(function (x) {
        return x.gi === gi;
      }),
      A = all.filter(function (x) {
        return x.n.toLowerCase().indexOf(q) > -1;
      });
    if (!A.length) return;
    var op = D.open[gi] || q;
    h +=
      '<div class="card"><button class="row gh2' +
      (op ? ' op' : '') +
      '" data-og="' +
      gi +
      '"><div class="rm"><h3>' +
      r[0] +
      '</h3><p>' +
      all.filter(function (x) {
        return x.p;
      }).length +
      ' of ' +
      all.length +
      ' present</p></div><span class="ch">' +
      ic('ch', 's') +
      '</span></button>' +
      (op
        ? A.map(function (x) {
            return (
              '<div class="row" style="border-top:1px solid var(--line)"><span class="ava">' +
              ini(x.n) +
              '</span><div class="rm"><h3>' +
              esc(x.n) +
              '</h3><p>' +
              x.role +
              '</p></div><button class="tg' +
              (x.p ? ' on' : '') +
              '" data-np="' +
              x.i +
              '" aria-label="' +
              esc(x.n) +
              ' present"></button></div>'
            );
          }).join('')
        : '') +
      '</div>';
  });
  return h || '<div class="empty">No staff found.</div>';
}

V['principal.directory'] = function () {
  var m = S.dirMode,
    T = { stu: 'Students', tch: 'Teaching staff', non: 'Non-teaching staff' },
    h =
      m === 'stu'
        ? ''
        : tabsH(
            [
              ['tch', 'Teaching'],
              ['non', 'Non-teaching'],
            ],
            m,
            'dir',
          );
  if (m === 'stu') {
    var base = STU.filter(function (x) {
        return x.c === D.c && (D.s === 'All' || x.s === D.s);
      }),
      bo = base.filter(function (x) {
        return !x.g;
      }).length,
      a = Math.round(
        base.reduce(function (s, x) {
          return s + x.att;
        }, 0) / base.length,
      );
    return {
      title: T[m],
      body:
        h +
        '<span class="lbl">Select class</span><div class="cg">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
          .map(function (i) {
            return (
              '<button class="' +
              (D.c === i ? 'on' : '') +
              '" data-sc="' +
              i +
              '">' +
              i +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        ms([
          [base.length, 'Students'],
          [bo + ' / ' + (base.length - bo), 'Boys / Girls'],
          [a + '%', 'Attendance'],
        ]) +
        chips(
          [['All', 'All sections']].concat(
            SEC(D.c).map(function (s) {
              return [s, s];
            }),
          ),
          D.s,
          'ss',
        ) +
        '<input class="in" id="q" placeholder="Search in Class ' +
        D.c +
        '" value="' +
        esc(D.q) +
        '"><div class="card" id="lst">' +
        dStu() +
        '</div>',
    };
  }
  if (m === 'tch') {
    var A = dTf(),
      pr = A.filter(function (x) {
        return x.p;
      }).length;
    return {
      title: T[m],
      body:
        h +
        '<span class="lbl">Level</span>' +
        chips(
          [['All', 'All']].concat(
            LV.map(function (l, i) {
              return [i, l[0]];
            }),
          ),
          D.lv,
          'tl',
        ) +
        '<span class="lbl">Subject</span>' +
        chips(
          [['All', 'All']].concat(
            SUBJ.map(function (s) {
              return [s, s];
            }),
          ),
          D.sb,
          'tsb',
        ) +
        ms([
          [A.length, 'Teachers'],
          [pr, 'Present today'],
          [A.length - pr, 'Absent today'],
        ]) +
        '<button class="bt ol w" data-act="addT">' +
        ic('plus', 's') +
        'Add a teacher</button>' +
        '<input class="in" id="q" placeholder="Search teacher" value="' +
        esc(D.q) +
        '"><div class="card" id="lst">' +
        dTch() +
        '</div>',
    };
  }
  var pn = NON.filter(function (x) {
    return x.p;
  }).length;
  return {
    title: T[m],
    body:
      h +
      ms([
        [NON.length, 'Total staff'],
        [pn, 'Present'],
        [NON.length - pn, 'Absent'],
      ]) +
      '<input class="in" id="q" placeholder="Search staff" value="' +
      esc(D.q) +
      '"><div id="lst">' +
      dNon() +
      '</div>',
  };
};
function stuSheet(i) {
  var x = STU[i];
  sheet(
    '<h2>' +
      esc(x.n) +
      '</h2><p class="sub">Class ' +
      (x.c > 10 ? x.c + ' ' + x.s : x.c + '-' + x.s) +
      ' · Roll ' +
      x.k +
      ' · ' +
      x.adm +
      '</p><div class="kv"><span>Attendance</span><b class="' +
      (x.att < 75 ? 'bad' : 'ok') +
      '">' +
      x.att +
      '%</b></div><div class="kv"><span>Academic year</span><b>' +
      SCHOOL.year +
      '</b></div><div class="kv"><span>Status</span><b class="ok">Active</b></div><p class="sub" style="margin-top:10px">View only. Admin makes corrections, saved to the audit log.</p><div class="btns"><button class="bt ol" data-act="close">Close</button><button class="bt" data-go="student:' +
      i +
      '">Full record</button></div>',
  );
}
function tchSheet(i) {
  var x = TCH[i];
  sheet(
    '<h2>' +
      esc(x.n) +
      '</h2><p class="sub">' +
      esc(x.sub) +
      ' · ' +
      (LV[x.lv] || LV_ANY)[0] +
      ' (' +
      (LV[x.lv] || LV_ANY)[1] +
      ')</p><div class="kv"><span>Class teacher of</span><b>' +
      (x.ct || 'None') +
      '</b></div><div class="kv"><span>Today</span><b class="' +
      (x.p ? 'ok' : 'bad') +
      '">' +
      (x.p ? 'Present' : 'Absent') +
      '</b></div><div class="btns"><button class="bt ol" data-act="toast:Message sent">Message</button><button class="bt" data-act="tpres:' +
      i +
      '">' +
      (x.p ? 'Mark absent' : 'Mark present') +
      '</button></div>',
  );
}
function addTSheet() {
  sheet(
    '<h2>Add a teacher</h2><p class="sub">Goes to Principal or VP for approval. A login is created once approved.</p><input class="in" id="tn" placeholder="Full name, e.g. Ms. Sneha Wankhede"><input class="in" id="ts" placeholder="Subject, e.g. Chemistry"><select class="in" id="tlv">' +
      LV.map(function (l, i) {
        return '<option value="' + i + '">' + l[0] + ' (' + l[1] + ')</option>';
      }).join('') +
      '</select><div class="btns"><button class="bt" data-act="saveT">Save teacher</button></div>',
  );
}

V['student'] = function (i) {
  var x = STU[+i] || STU[0];
  return {
    title: x.n,
    sub: 'Class ' + (x.c > 10 ? x.c + ' ' + x.s : x.c + '-' + x.s) + ', roll ' + x.k,
    body:
      '<div class="stud">' +
      kv({
        'Admission no.': x.adm,
        Username: '<span style="font-family:monospace;letter-spacing:.5px">' + x.u + '</span>',
        'Academic year': SCHOOL.year,
        Gender: x.g ? 'Female' : 'Male',
        Status: offSt(x),
      }).replace(
        /<\/div>$/,
        S.role === 'admin' ? kvAct('stuedit:' + x.i, 'stu:' + x.i) + '</div>' : '</div>',
      ) +
      sec('This term') +
      ms([
        [x.att + '%', 'Attendance'],
        ['412', 'UT2 of 500'],
        ['31/33', 'Homework'],
      ]) +
      '</div>',
  };
};

/* Edit (left) and Remove (right) on one line at the bottom of a details card. Admin only. */
function kvAct(editGo, rmKey) {
  return (
    '<div class="kvact"><button class="ked" data-go="' +
    editGo +
    '">' +
    ic('pen', 's') +
    'Edit</button><button class="kap" data-go="apst:' +
    rmKey +
    '">' +
    ic('chk', 's') +
    'Approval</button><button class="krm" data-act="rmAsk:' +
    rmKey +
    '">' +
    ic('trash', 's') +
    'Remove</button></div>'
  );
}
/* Approval status of a student / teacher / non-teaching staff record: where the add request has reached.
   Records added before approvals existed have no request and show as approved. */
V['apst'] = function (k) {
  var p = k.split(':'),
    x = rmList(p[0])[+p[1]] || rmList(p[0])[0],
    a = APPROVALS.find(function (r) {
      return r.rec === x;
    }),
    who = { stu: 'Student', tch: 'Teacher', non: 'Non-teaching staff', hol: 'Holiday' }[p[0]],
    fin =
      p[0] === 'stu'
        ? 'Added to class'
        : p[0] === 'hol'
          ? 'Added to school calendar'
          : 'Login created';
  if (!a)
    return {
      title: 'Approval status',
      sub: esc(x.n),
      body:
        '<div class="card pad" style="display:flex;align-items:center;gap:12px"><span class="hero ok" style="width:44px;height:44px;margin:0">' +
        ic('tick') +
        '</span><div><b style="font-weight:600">Approved</b><p class="faint">' +
        who +
        ' record is active. No request is waiting.</p></div></div>' +
        sec('Approval steps') +
        '<div class="card"><ol class="tl"><li class="done"><h3>Added by admin</h3><p>Before ' +
        SCHOOL.year +
        ' approvals</p></li><li class="done"><h3>Approved</h3><p>Principal</p></li><li class="done"><h3>' +
        fin +
        '</h3><p>Active</p></li></ol></div>',
    };
  var s = a.status,
    sm = {
      pending: ['wait', 'Pending', 'clock', 'warn', 'Waiting for Principal or Vice Principal'],
      approved: ['ok', 'Approved', 'tick', 'ok', 'Approved'],
      rejected: ['no', 'Rejected', 'x', '', 'Rejected'],
    }[s];
  var steps =
    '<li class="done"><h3>Submitted by ' +
    a.by +
    '</h3><p>' +
    a.date +
    '</p></li>' +
    (s === 'pending'
      ? '<li class="now"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li><li><h3>' +
        fin +
        '</h3><p>After approval</p></li>'
      : s === 'approved'
        ? '<li class="done"><h3>Approved by ' +
          a.decidedBy +
          '</h3><p>' +
          a.decidedRole +
          ', ' +
          a.decidedAt +
          '</p></li><li class="done"><h3>' +
          fin +
          '</h3><p>Active</p></li>'
        : '<li class="x"><h3>Rejected by ' +
          a.decidedBy +
          '</h3><p>' +
          esc(a.comment || 'No reason given.') +
          '</p></li>');
  return {
    title: 'Approval status',
    sub: esc(x.n) + ' · ' + who,
    body:
      '<div class="card pad" style="display:flex;align-items:center;gap:12px"><span class="hero ' +
      sm[3] +
      '" style="width:44px;height:44px;margin:0' +
      (s === 'rejected' ? ';color:var(--bad)' : '') +
      '">' +
      ic(sm[2]) +
      '</span><div style="flex:1;min-width:0"><b style="font-weight:600">' +
      sm[4] +
      '</b><p class="faint">' +
      a.id +
      ' · ' +
      a.type +
      '</p></div>' +
      st(sm[0], sm[1]) +
      '</div>' +
      kv({
        'Request ID': a.id,
        'Requested by': a.by + '<small>' + a.role + '</small>',
        Submitted: a.date,
        'Applies to': a.scope,
        Approver: 'Principal or Vice Principal',
      }) +
      sec('Approval steps') +
      '<div class="card"><ol class="tl">' +
      steps +
      '</ol></div>' +
      (s === 'pending'
        ? '<p class="note">You will be notified when the Principal or Vice Principal decides.</p>'
        : ''),
  };
};
var RM_K = { stu: 'student', tch: 'teacher', non: 'staff member' };
function rmList(k) {
  return { stu: STU, tch: TCH, non: NON, hol: HOL }[k];
}
function selH(id, a, v) {
  return (
    '<select class="in" id="' +
    id +
    '">' +
    a
      .map(function (o) {
        return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
      })
      .join('') +
    '</select>'
  );
}
function uLine(u) {
  return '<span style="font-family:monospace;letter-spacing:.5px">' + (u || '—') + '</span>';
}
function offSt(x) {
  return x.pend ? pendTag(x) : x.off ? st('no', 'Inactive') : st('ok', 'Active');
}
var HON = /^(Mr|Ms|Mrs|Dr)\.\s+/;
/* Editable username: a-z, 0-9, . and _, 4-20 characters, unique across students, staff and admin accounts */
function uField(id, v) {
  return field(
    'Username',
    '<input class="in" id="' +
      id +
      '" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20" readonly aria-readonly="true" title="Username can’t be changed" style="font-family:monospace;letter-spacing:.5px;opacity:.5;cursor:not-allowed" value="' +
      esc(v || '') +
      '">',
  );
}
function uErr(v, self) {
  if (!v) return 'Enter a username';
  if (v.length < 4) return 'Username must be at least 4 characters';
  if (!/^[a-z0-9._]+$/.test(v)) return 'Username can have only a–z, 0–9, dot and underscore';
  var all = STU.concat(TCH, NON, ADM);
  for (var k = 0; k < all.length; k++)
    if (all[k] !== self && all[k].u === v) return 'Username ' + v + ' is already taken';
  return '';
}
function uSave(id, x) {
  if ($('#' + id).readOnly) return true;
  var e = $('#' + id),
    v = e.value.trim().toLowerCase(),
    m = uErr(v, x);
  if (m) {
    e.classList.add('err');
    e.focus();
    toast(m);
    return false;
  }
  x.u = v;
  return true;
}
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'seU' || t.id === 'teU' || t.id === 'neU') {
    var p = t.selectionStart;
    t.value = t.value.toLowerCase().replace(/\s/g, '');
    try {
      t.setSelectionRange(p, p);
    } catch (e) {}
    t.classList.remove('err');
  }
});
/* Password on the edit pages (student, teacher, non-teaching staff): shown hidden, eye to show, Generate makes a new one.
   Rule: 6–20 characters with at least one letter and one number. Records made before passwords were stored get one on first view. */
function pwOf(x) {
  return x.pw || (x.pw = admPass());
}
function pwField(id, x) {
  return (
    '<div>' +
    field(
      'Password',
      '<div class="pw"><input class="in" id="' +
        id +
        '" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="20" style="font-family:monospace;letter-spacing:.5px;margin-bottom:8px" value="' +
        esc(pwOf(x)) +
        '"><button type="button" data-pwt="' +
        id +
        '" aria-label="Show password">' +
        ic('eye', 's') +
        '</button></div>',
    ) +
    '<div style="display:flex;gap:18px;margin:0 2px"><button type="button" class="lk" data-pwg="' +
    id +
    '">' +
    ic('key', 's') +
    ' Generate new password</button><button type="button" class="lk" data-pwc="' +
    id +
    '">Copy</button></div>' +
    '<p class="faint" style="margin:6px 2px 0;font-size:12.5px">If you change the password, share the new one with them. The old one stops working.</p></div>'
  );
}
function pwSave(id, x) {
  var e = $('#' + id),
    v = e.value.trim();
  if (v.length < 6 || !/[A-Za-z]/.test(v) || !/\d/.test(v)) {
    e.classList.add('err');
    e.type = 'text';
    e.focus();
    toast('Password needs at least 6 characters, with letters and numbers');
    return false;
  }
  x.pw = v;
  return true;
}
document.addEventListener('click', function (ev) {
  var t = ev.target.closest && ev.target.closest('[data-pwt],[data-pwg],[data-pwc]');
  if (!t) return;
  if (t.dataset.pwt) {
    var e = $('#' + t.dataset.pwt),
      sh = e.type === 'password';
    e.type = sh ? 'text' : 'password';
    t.innerHTML = ic(sh ? 'eyeoff' : 'eye', 's');
    t.setAttribute('aria-label', sh ? 'Hide password' : 'Show password');
    return;
  }
  if (t.dataset.pwg) {
    var g = $('#' + t.dataset.pwg);
    g.value = admPass();
    g.type = 'text';
    g.classList.remove('err');
    var b = document.querySelector('[data-pwt="' + t.dataset.pwg + '"]');
    if (b) {
      b.innerHTML = ic('eyeoff', 's');
      b.setAttribute('aria-label', 'Hide password');
    }
    return toast('New password generated. Save changes to keep it.');
  }
  if (t.dataset.pwc) return copyText($('#' + t.dataset.pwc).value, 'Password copied');
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'sePw' || t.id === 'tePw' || t.id === 'nePw') t.classList.remove('err');
});
var U_NOTE =
  '<p class="faint" style="margin:-4px 2px 0;font-size:12.5px">The username can’t be changed.</p>';

/* Teaching staff profile, opened from the list under Add Teacher */
V['tchp'] = function (i) {
  var x = TCH[+i] || TCH[0];
  return {
    title: x.n,
    sub: x.sub,
    body:
      '<div class="stud">' +
      kv({
        Username: uLine(x.u),
        Subjects: esc(x.sub),
        'Class teacher of': x.ct || 'None',
        Teaches: x.cls || (LV[x.lv] || LV_ANY)[1],
        Gender: x.g || '—',
        Status: offSt(x),
      }).replace(/<\/div>$/, kvAct('tchedit:' + x.i, 'tch:' + x.i) + '</div>') +
      '<button class="bt ol w" style="margin-top:14px" data-go="stfcal:t:' +
      x.i +
      '">' +
      ic('cal', 's') +
      'Attendance calendar</button></div>',
  };
};
V['tchedit'] = function (i) {
  var x = TCH[+i] || TCH[0],
    subs = x.subs || x.sub.split(', ');
  return {
    title: 'Edit details',
    sub: esc(x.n) + ' · ' + (x.u || ''),
    body:
      '<div style="display:flex;flex-direction:column;gap:12px">' +
      field(
        'Full name',
        '<input class="in" id="teN" type="text" placeholder="Teacher Name" value="' +
          esc(x.n.replace(HON, '')) +
          '">',
      ) +
      '<div class="two">' +
      uField('teU', x.u) +
      field(
        'Gender',
        selH('teG', ['Male', 'Female', 'Other', 'Prefer not to say'], x.g || 'Male'),
      ) +
      '</div>' +
      U_NOTE +
      pwField('tePw', x) +
      '<div><p class="lbl" style="margin:2px 2px 8px">Subjects <em>(choose one or more)</em></p><div class="chips wrap" style="padding-bottom:0" id="teSub">' +
      SUBJ.map(function (s) {
        return (
          '<button type="button" class="chip' +
          (subs.indexOf(s) > -1 ? ' on' : '') +
          '" data-tes="' +
          s +
          '">' +
          s +
          '</button>'
        );
      }).join('') +
      '</div></div>' +
      field('Status', selH('teSt', ['Active', 'Inactive'], x.off ? 'Inactive' : 'Active')) +
      '<p class="faint" style="margin:0 2px">Class and section are changed from Academic setup.</p>' +
      '<div class="flag info">' +
      ic('info', 's') +
      '<div>The old value, new value, your name and the time go to the audit log. The Principal can see every change.</div></div></div>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="tchSave:' +
      x.i +
      '">Save changes</button></div>',
  };
};
document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('[data-tes]');
  if (b) b.classList.toggle('on');
});

/* Non-teaching staff profile, opened from the list under Add Non-Teaching Staff */
V['nsp'] = function (i) {
  var x = NON[+i] || NON[0];
  return {
    title: x.n,
    sub: x.role + ', ' + NS_DEPT[x.gi],
    body:
      '<div class="stud">' +
      kv({
        Username: uLine(x.u),
        Department: NS_DEPT[x.gi],
        Role: x.role,
        Gender: x.g || '—',
        Status: offSt(x),
      }).replace(/<\/div>$/, kvAct('nsedit:' + x.i, 'non:' + x.i) + '</div>') +
      '<button class="bt ol w" style="margin-top:14px" data-go="stfcal:n:' +
      x.i +
      '">' +
      ic('cal', 's') +
      'Attendance calendar</button></div>',
  };
};
V['nsedit'] = function (i) {
  var x = NON[+i] || NON[0];
  return {
    title: 'Edit details',
    sub: esc(x.n) + ' · ' + (x.u || ''),
    body:
      '<div style="display:flex;flex-direction:column;gap:12px">' +
      field(
        'Full name',
        '<input class="in" id="neN" type="text" placeholder="Staff Name" value="' + esc(x.n) + '">',
      ) +
      '<div class="two">' +
      uField('neU', x.u) +
      field(
        'Gender',
        selH('neG', ['Male', 'Female', 'Other', 'Prefer not to say'], x.g || 'Male'),
      ) +
      '</div>' +
      U_NOTE +
      pwField('nePw', x) +
      field('Department', selH('neD', NS_DEPT, NS_DEPT[x.gi])) +
      field('Status', selH('neSt', ['Active', 'Inactive'], x.off ? 'Inactive' : 'Active')) +
      '<div class="flag info">' +
      ic('info', 's') +
      '<div>The old value, new value, your name and the time go to the audit log. The Principal can see every change.</div></div></div>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="nsSave:' +
      x.i +
      '">Save changes</button></div>',
  };
};
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'teN' || t.id === 'neN') t.classList.remove('err');
});

/* Admin edits a student's details. Admission no. and academic year are system values and stay read-only. */
V['stuedit'] = function (i) {
  var x = STU[+i] || STU[0],
    cls = [],
    ro = function (v) {
      return '<input class="in" type="text" value="' + esc(v) + '" disabled>';
    };
  CLS12.forEach(function (c) {
    cls.push(CLN(c));
  });
  var sel = function (id, a, v) {
    return (
      '<select class="in" id="' +
      id +
      '">' +
      a
        .map(function (o) {
          return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
        })
        .join('') +
      '</select>'
    );
  };
  return {
    title: 'Edit details',
    sub: esc(x.n) + ' · ' + x.adm,
    body:
      '<div style="display:flex;flex-direction:column;gap:12px">' +
      field(
        'Full name',
        '<input class="in" id="seN" type="text" placeholder="Student Name" value="' +
          esc(x.n) +
          '">',
      ) +
      uField('seU', x.u) +
      U_NOTE +
      pwField('sePw', x) +
      '<div class="two">' +
      field('Admission no.', ro(x.adm)) +
      field('Academic year', ro(SCHOOL.year)) +
      '</div>' +
      '<div class="two">' +
      field('Class', sel('seC', cls, 'Class ' + x.c)) +
      field('Section', sel('seS', SEC(x.c), x.s)) +
      '</div>' +
      '<div class="two">' +
      field(
        'Roll no.',
        '<input class="in" id="seR" type="text" inputmode="numeric" maxlength="3" value="' +
          x.k +
          '">',
      ) +
      field('Gender', sel('seG', ['Male', 'Female'], x.g ? 'Female' : 'Male')) +
      '</div>' +
      field('Status', sel('seSt', ['Active', 'Inactive'], x.off ? 'Inactive' : 'Active')) +
      '<div class="flag info">' +
      ic('info', 's') +
      '<div>The old value, new value, your name and the time go to the audit log. The Principal can see every change.</div></div></div>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="stuSave:' +
      x.i +
      '">Save changes</button></div>',
  };
};
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id !== 'seC') return;
  var s = $('#seS');
  if (s)
    s.innerHTML = SEC(CLID(t.value))
      .map(function (o) {
        return '<option>' + o + '</option>';
      })
      .join('');
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'seN') t.classList.remove('err');
  if (t.id === 'seR') {
    t.value = t.value.replace(/\D/g, '');
    t.classList.remove('err');
  }
});

V['perf'] = function () {
  return {
    title: 'Academic performance',
    sub: 'Unit Test 2, ' + SCHOOL.year,
    body:
      '<div class="card pad"><span class="lbl">Overall pass rate</span><div style="display:flex;align-items:baseline;gap:8px"><span class="num" style="font-size:36px">89%</span><span class="mut" style="font-size:12.5px">all classes</span></div><div class="bar2"><i style="width:89%"></i></div></div>' +
      sec('By subject, class 10') +
      fakeChips(['Class 10', 'Class 9', 'Class 8', 'Class 7', 'Class 6']) +
      '<div class="card pad">' +
      [
        ['English', 96],
        ['Mathematics', 88],
        ['Science', 78],
        ['Social Science', 94],
        ['Hindi', 97],
        ['Marathi', 95],
      ]
        .map(function (s) {
          return bar(s[0], s[1], s[1] < 80);
        })
        .join('') +
      '</div>' +
      '<p class="note">Red bars are below 80%. Passing marks are 33% per subject.</p>' +
      sec('By section') +
      card([
        row({
          t: '10-A',
          d: 'Class teacher: Swati Barapatre, 42 students',
          end: '<span class="ok">93%</span>',
        }),
        row({ t: '10-B', d: 'Class teacher: Amol Bisen, 40 students', end: '88%' }),
        row({ t: '10-C', d: 'Class teacher: Kiran Nandeshwar, 39 students', end: '86%' }),
      ]),
  };
};

V['staffperf'] = function () {
  return {
    title: 'Staff performance',
    sub: 'This term',
    body: card(
      [
        ['Rahul Deshmukh', 'Mathematics, 7–10', 98, 3],
        ['Anjali Patil', 'English, 6–7', 96, 5],
        ['Nitin Raut', 'Physics, 11–12', 84, 9],
        ['Swati Barapatre', 'Science, 10', 99, 1],
        ['Amol Bisen', 'Social Science, 9–10', 95, 4],
      ].map(function (s) {
        return row({
          av: ini(s[0]),
          t: s[0],
          d: s[1] + ', ' + s[3] + ' of 12 leaves used',
          end:
            '<span class="' +
            (s[2] < 90 ? 'bad' : '') +
            '">' +
            s[2] +
            '%</span><small>present</small>',
        });
      }),
    ),
  };
};

V['calendar'] = function () {
  var ev = { 2: 1, 14: 1, 28: 1 },
    hol = [1, 8, 15, 22, 29],
    c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      .map(function (d) {
        return '<div class="h">' + d + '</div>';
      })
      .join('');
  for (var i = 0; i < 6; i++) c += '<div></div>';
  for (var d = 1; d <= 30; d++)
    c +=
      '<div class="d' +
      (ev[d] ? ' ev' : '') +
      (d === 26 ? ' today' : '') +
      (hol.indexOf(d) > -1 ? ' hol' : '') +
      '">' +
      d +
      '</div>';
  return {
    title: 'November 2026',
    sub: 'School calendar',
    body:
      '<div class="card"><div class="cal">' +
      c +
      '</div></div><p class="note">Shaded days have events. Sundays and holidays are in red.</p>' +
      sec('Events this month') +
      card([
        row({
          ico: 'users',
          t: 'Inter-school sports meet',
          d: 'Sat 28 Nov, 9 am–1 pm, classes 6–10',
          end: st('info', 'Students'),
        }),
        row({
          ico: 'flag',
          t: 'Children’s Day assembly',
          d: 'Sat 14 Nov, all students',
          end: st('ok', 'Done'),
        }),
        row({
          ico: 'layers',
          t: 'Science exhibition setup',
          d: 'Mon 2 Nov, Science department',
          end: st('ok', 'Done'),
        }),
      ]) +
      '<button class="bt ol w">' +
      ic('plus', 's') +
      'Add event</button>',
  };
};

V['leaves'] = function () {
  return {
    title: 'Staff leave',
    sub: 'Today and next 7 days',
    body:
      sec('Away today') +
      card([
        row({ av: 'NR', t: 'Nitin Raut', d: 'Sick leave, 26–27 Nov', end: st('ok', 'Approved') }),
        row({
          av: 'PB',
          t: 'Pooja Bhende',
          d: 'Half day from 12:30 pm',
          end: st('ok', 'Approved'),
        }),
        row({
          av: 'AL',
          t: 'Ashok Lanjewar',
          d: 'Checked in late, 9:05 am',
          end: st('wait', 'Late'),
        }),
        row({ av: 'RU', t: 'Ramesh Uikey', d: 'Not checked in', end: st('no', 'Absent') }),
      ]) +
      sec('Upcoming') +
      card([
        row({
          av: 'RD',
          t: 'Rahul Deshmukh',
          d: 'Casual leave, 1–2 Dec',
          end: st('wait', 'Pending'),
          go: 'appr:APR-2611-0381',
          chev: false,
        }),
        row({ av: 'SG', t: 'Sanjay Gedam', d: 'Earned leave, 3–5 Dec', end: st('ok', 'Approved') }),
      ]),
  };
};

V['notices'] = function () {
  var AU = ['All', 'Students', 'Teachers'],
    N = NOTICES.filter(function (n) {
      return S.noticeF === 'All' || n.a === S.noticeF;
    });
  return {
    title: 'Notices',
    body:
      '<button class="bt w" data-go="compose">' +
      ic('plus', 's') +
      'New notice</button>' +
      chips(
        AU.map(function (a) {
          return [a, a];
        }),
        S.noticeF,
        'nf',
      ) +
      '<div class="card">' +
      (N.length
        ? N.map(function (n) {
            return row({
              t: esc(n.t),
              d: n.a + ', ' + n.w + (n.imp ? ' · <span class="bad">Important</span>' : ''),
            });
          }).join('')
        : '<div class="empty">No notices for this group.</div>') +
      '</div>' +
      sec('Expired') +
      card([row({ t: 'Diwali vacation, 9–13 Nov', d: 'All', end: st('', 'Expired') })]),
  };
};

V['compose'] = function () {
  return {
    title: 'New notice',
    sub: 'Published to the app and as a push notification',
    body:
      field('Title', input('', 'e.g. School closed on Friday', 'text', 'nt')) +
      field('Message', textarea('', 'What should people know?')) +
      '<label class="lbl">Send to</label>' +
      fakeChips(['All', 'Students', 'Teachers', 'Selected classes']) +
      '<div class="two">' +
      field('Publish on', input('2026-11-26', '', 'date')) +
      field('Expires on', input('2026-12-05', '', 'date')) +
      '</div>' +
      field('Attachment', fileBtn('Add PDF or image, up to 10 MB'), true) +
      '<div class="card pad" style="display:flex;align-items:center"><b style="font-weight:600">Mark as important</b><button class="tg" data-tg aria-label="Mark as important"></button></div>',
    dock: '<div class="btns"><button class="bt" data-act="publish">Publish notice</button></div>',
  };
};

var ADM = [
    { n: 'Kavita Joshi', d: 'Admin, full access' },
    { n: 'Vikas Tembhurne', d: 'Admin, fees and documents only' },
    { n: 'Meera Kulkarni', d: 'Vice Principal' },
  ],
  ADM_SEQ = 111,
  VP_SEQ = 101001,
  ADM_NEW = null;
/* Username: sch + 4-digit school no. + role code + serial.
   Admin: a + 4-digit serial, e.g. sch0001a0111.  Vice Principal: vp + 6-digit serial, e.g. sch0001vp101001 */
function admUser(role) {
  return role === 'Vice Principal'
    ? 'sch0001vp' + String(VP_SEQ).padStart(6, '0')
    : 'sch0001a' + String(ADM_SEQ).padStart(4, '0');
}
function admRole() {
  if (!ADM_NEW) return;
  ADM_NEW.r = $('#ar').value;
  ADM_NEW.u = admUser(ADM_NEW.r);
  showACred();
}
/* Password: 6 characters, letters and digits, at least one of each, no look-alikes (0/O, 1/l/I) */
function admPass() {
  var L = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ',
    N = '23456789',
    A = L + N,
    r = function (s) {
      return s[Math.floor(Math.random() * s.length)];
    },
    p = [r(L), r(N)];
  while (p.length < 6) p.push(r(A));
  for (var i = p.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)),
      t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  return p.join('');
}
function addASheet(role) {
  ADM_NEW = null;
  sheet(
    '<h2>Add ' +
      (role === 'Vice Principal' ? 'a Vice Principal' : 'an admin') +
      '</h2><p class="sub">A username and password are generated for the new account. Share them with the person directly.</p>' +
      '<input class="in" id="an" placeholder="Full name, e.g. Ms. Sneha Wankhede">' +
      '<select class="in" id="ar" onchange="admRole()">' +
      ['Admin', 'Vice Principal']
        .map(function (x) {
          return '<option' + (x === role ? ' selected' : '') + '>' + x + '</option>';
        })
        .join('') +
      '</select>' +
      '<div id="acr"></div><div class="btns" id="abt"><button class="bt" data-act="genA">Generate credentials</button></div>',
  );
}
function showACred() {
  var c = ADM_NEW;
  $('#acr').innerHTML =
    '<div class="card pad kvw" style="margin-top:4px"><div class="kv"><span>Username</span><b style="font-family:monospace;letter-spacing:.5px">' +
    c.u +
    '</b></div><div class="kv"><span>Password</span><b style="font-family:monospace;letter-spacing:.5px">' +
    c.p +
    '</b></div></div>';
  $('#abt').innerHTML =
    '<button class="bt ol" data-act="copyA">Copy</button><button class="bt ol" data-act="genA">New password</button><button class="bt" data-act="saveA">Create account</button>';
}
V['admins'] = function () {
  return {
    title: 'Admin accounts',
    sub: 'Only the Principal can create these',
    body:
      card(
        ADM.map(function (x) {
          return row({
            av: ini(x.n),
            t: x.n,
            d: x.d + (x.u ? ' · ' + x.u : ''),
            end: st('ok', 'Active'),
          });
        }),
      ) +
      sec('Permissions, Vikas Tembhurne') +
      '<div class="card">' +
      [
        ['Fees structure', 1],
        ['Documents', 1],
        ['Reports', 1],
        ['Admissions', 0],
        ['Timetable', 0],
      ]
        .map(function (p) {
          return (
            '<div class="row"><div class="rm"><h3>' +
            p[0] +
            '</h3></div><button class="tg' +
            (p[1] ? ' on' : '') +
            '" data-tg aria-label="' +
            p[0] +
            '"></button></div>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="btns"><button class="bt ol" data-act="addA:Admin">' +
      ic('plus', 's') +
      'Add admin</button><button class="bt ol" data-act="addA:Vice Principal">' +
      ic('plus', 's') +
      'Add Vice Principal</button></div>',
  };
};

V['branding'] = function () {
  return {
    title: 'School branding',
    body:
      '<div class="card pad" style="display:flex;gap:14px;align-items:center"><div class="mono" style="width:56px;height:56px;font-size:20px;background:var(--hdr)">VP</div><div><b style="font-weight:600">School logo</b><p class="faint">Square PNG, at least 512 px</p><button class="inf" style="font-weight:600;font-size:12.5px;margin-top:4px">Replace logo</button></div></div>' +
      field('School name', input(SCHOOL.name)) +
      field('Address', textarea('Plot 18, Trimurti Nagar, Ring Road, Nagpur, Maharashtra 440022')) +
      '<div class="two">' +
      field('Phone', input('0712 228 4410')) +
      field('School code', input(SCHOOL.code)) +
      '</div>',
    dock: '<div class="btns"><button class="bt" data-act="toast:Branding saved">Save branding</button></div>',
  };
};

/* ---- Vice principal ---- */
V['vp.home'] = function () {
  return {
    greet: true,
    title: 'Good morning, Meera',
    sub: SCHOOL.date,
    body:
      '<div class="flag">' +
      ic('alert', 's') +
      '<div><b>4 periods have no substitute.</b><br>Nitin Raut is on sick leave: periods 2, 3, 5 and 6 for 11 and 12 Science.<br><button class="lk" data-go="tab:substitutes">Assign substitutes</button></div></div>' +
      tiles([
        ['tab:approvals', String(pending().length), 'Approvals waiting', '--c1'],
        ['tab:classrooms', '95%', 'Students present', '--c2'],
        ['leaves', '58/62', 'Teachers in', '--c3'],
        ['discipline', '2', 'Open discipline cases', '--c4'],
      ]) +
      sec('Staff away today', 'All', 'leaves') +
      card([
        row({ av: 'NR', t: 'Nitin Raut', d: 'Sick leave, full day', end: st('no', 'Not covered') }),
        row({ av: 'PB', t: 'Pooja Bhende', d: 'Half day from 12:30 pm', end: st('ok', 'Covered') }),
        row({ av: 'AL', t: 'Ashok Lanjewar', d: 'Checked in 9:05 am', end: st('wait', 'Late') }),
      ]) +
      sk([
        ['exams', 'Exams', 'doc'],
        ['discipline', 'Discipline', 'flag'],
        ['coord', 'Staff tasks', 'list'],
        ['tab:approvals', 'Approvals', 'chk'],
      ]) +
      sec('Today at school') +
      card([
        row({ ico: 'users', t: 'Inter-house debate, 2:00 pm', d: 'Auditorium, classes 9–10' }),
        row({
          ico: 'doc',
          t: 'Unit Test 3 papers due by 5 pm',
          d: 'From subject teachers',
          go: 'exams',
        }),
        row({
          ico: 'flag',
          t: 'Counselling session, 9-C, 3:30 pm',
          d: 'Discipline follow-up',
          go: 'discipline',
        }),
      ]),
  };
};

V['vp.classrooms'] = function () {
  return {
    title: 'Classrooms',
    sub: 'Period 4, 10:45–11:30 am',
    body:
      ms([
        ['36', 'Sections'],
        ['34', 'Marked'],
        ['1', 'No teacher'],
      ]) +
      fakeChips(['All', 'Class 1–4', 'Class 5–7', 'Class 8–10', 'Class 11–12', 'Needs attention']) +
      card(
        [
          ['8-B', 'Mathematics', 'Rahul Deshmukh', '24/25', ''],
          ['9-A', 'English', 'Anjali Patil', '38/40', ''],
          ['10-A', 'Science', 'Swati Barapatre', '41/42', ''],
          ['11-Science', 'Physics', 'No teacher in class', '31/34', 'no'],
          ['6-C', 'Hindi', 'Pooja Bhende', 'Not marked', 'wait'],
          ['7-B', 'Social Science', 'Amol Bisen', '35/36', ''],
        ].map(function (r) {
          return row({
            av: r[0].split('-')[0],
            t: r[0] + ', ' + r[1],
            d: r[2],
            end: r[4] ? st(r[4], r[3]) : r[3] + '<small>present</small>',
          });
        }),
      ),
  };
};

V['vp.substitutes'] = function () {
  return {
    title: 'Substitute teachers',
    sub: 'Nitin Raut, Physics, sick leave today',
    body: [
      ['Period 2', '8:55 am', '11-Science', 'Physics'],
      ['Period 3', '9:40 am', '12-Science', 'Physics'],
      ['Period 5', '11:30 am', '11-Science', 'Physics lab'],
      ['Period 6', '12:15 pm', '12-Science', 'Physics'],
    ]
      .map(function (p, i) {
        return (
          '<div class="card pad"><div class="mt" style="margin-bottom:10px"><b style="font-weight:600">' +
          p[0] +
          ', ' +
          p[2] +
          '</b><span class="faint">' +
          p[1] +
          '</span></div>' +
          select(
            [
              'Choose a free teacher',
              'Swati Barapatre, Science (free)',
              'Amol Bisen, Social Science (free)',
              'Prakash Wagh, lab assistant (lab only)',
            ],
            i === 2 ? 'Prakash Wagh, lab assistant (lab only)' : '',
          ).replace('class="in"', 'class="in" style="margin:0"') +
          '</div>'
        );
      })
      .join(''),
    dock: '<div class="btns"><button class="bt" data-act="toast:Substitutes assigned, teachers notified">Assign and notify teachers</button></div>',
  };
};

V['exams'] = function () {
  return {
    title: 'Exam coordination',
    sub: 'Unit Test 3, 7–12 Dec',
    body:
      fakeChips(['Class 10', 'Class 9', 'Class 8']) +
      card(
        [
          ['Mon 7 Dec', 'English', 'Amol Bisen', 'ok', 'Ready'],
          ['Tue 8 Dec', 'Mathematics', 'Anjali Patil', 'ok', 'Ready'],
          ['Wed 9 Dec', 'Science', 'Not assigned', 'wait', 'Due today'],
          ['Thu 10 Dec', 'Social Science', 'Pooja Bhende', 'wait', 'Due today'],
          ['Fri 11 Dec', 'Hindi', 'Rahul Deshmukh', 'ok', 'Ready'],
        ].map(function (r) {
          return row({
            t: r[1],
            d: r[0] + ', 9:00–10:30 am. Supervisor: ' + r[2],
            end: st(r[3], r[4]) + '<small>question paper</small>',
          });
        }),
      ),
  };
};

/* ######################################################################
   ADMIN SECTION · COMMUNICATION (notices hub + text-only groups) · START
   ###################################################################### */
/* Communication hub (admin, front end only). Notices open the existing School Notice page; the rest are Coming soon. */
P.phone = '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>';
V['comm'] = function () {
  return {
    title: 'Communication',
    sub: 'Notices, circulars and messages',
    body:
      card([
        row({
          ico: 'mega',
          t: 'Notices',
          d: 'School notices for staff, students and parents',
          go: 'snotice',
        }),
        '<button class="row" data-act="commSoon"><span class="ava sq">' +
          ic('doc', 's') +
          '</span><div class="rm"><h3>Circulars</h3><p>Send a PDF circular to parents</p></div><span class="rt"><small>Coming soon</small></span></button>',
        '<button class="row" data-act="commSoon"><span class="ava sq">' +
          ic('phone', 's') +
          '</span><div class="rm"><h3>SMS / WhatsApp</h3><p>Reminders to parents by class</p></div><span class="rt"><small>Coming soon</small></span></button>',
        row({
          ico: 'msg',
          t: 'Messages',
          d: 'Text-only groups with staff',
          end: '<small>' + CGR.length + ' groups</small>',
          go: 'cgroups',
        }),
      ]) +
      sec('Recent') +
      card([
        row({
          ico: 'mega',
          t: 'Annual Day on 19 December',
          d: 'Notice · Whole school · Today 9:10 am',
          end: st('ok', 'Sent') + '<small>1,190 read</small>',
        }),
        row({
          ico: 'doc',
          t: 'Winter uniform circular',
          d: 'Circular · Parents, Class 1–10 · Yesterday',
          end: st('ok', 'Sent') + '<small>86% read</small>',
        }),
      ]),
  };
};

/* ===== Communication groups: text only, no files or photos. Every member can read.
   The admin who creates a group decides who can send: only admins, everyone, or selected members. ===== */
var CGR = [
  {
    id: 'g1',
    n: 'All teaching staff',
    by: 'Kavita Joshi',
    allT: 1,
    allN: 0,
    mem: [],
    who: 'admin',
    snd: [],
    m: [
      {
        w: 'Kavita Joshi',
        t: 'Unit Test 3 papers are due by 3 Dec. Please submit them to the exam cell.',
        at: '1 Dec, 10:05 am',
      },
    ],
  },
  {
    id: 'g2',
    n: 'Science department',
    by: 'Kavita Joshi',
    allT: 0,
    allN: 0,
    mem: ['Rahul Deshmukh', 'Prakash Wagh'],
    who: 'all',
    snd: [],
    m: [
      {
        w: 'Prakash Wagh',
        t: 'Chemistry lab is ready for the 10-A practical.',
        at: '30 Nov, 3:20 pm',
      },
    ],
  },
];
function cgNames(k) {
  var L = (k === 't' ? TCH : NON)
      .filter(function (x) {
        return !x.pend;
      })
      .map(function (x) {
        return x.n;
      }),
    me = ROLES[k === 't' ? 'teacher' : 'staff'].person;
  if (L.indexOf(me) < 0) L.unshift(me);
  return L;
}
function cgMem(g) {
  var o = [];
  if (g.allT) o = o.concat(cgNames('t'));
  if (g.allN) o = o.concat(cgNames('n'));
  g.mem.forEach(function (x) {
    if (o.indexOf(x) < 0) o.push(x);
  });
  return o;
}
function cgMe() {
  return ROLES[S.role].person;
}
function cgIn(g) {
  return S.role === 'admin' || cgMem(g).indexOf(cgMe()) > -1;
}
function cgCan(g) {
  var me = cgMe();
  return (
    S.role === 'admin' ||
    me === g.by ||
    g.who === 'all' ||
    (g.who === 'sel' && g.snd.indexOf(me) > -1)
  );
}
function cgWho(g) {
  return g.who === 'all'
    ? 'Everyone can send'
    : g.who === 'sel'
      ? g.snd.length + ' member' + (g.snd.length === 1 ? '' : 's') + ' can send'
      : 'Only admins can send';
}
function cgRow(g) {
  var l = g.m[g.m.length - 1];
  return row({
    ico: 'users',
    t: esc(g.n),
    d:
      (l ? esc(l.w.split(' ')[0]) + ': ' + esc(l.t) : 'No messages yet') +
      '<br><small>' +
      cgMem(g).length +
      ' members · ' +
      cgWho(g) +
      '</small>',
    end: l ? l.at.split(',')[0] : '',
    go: 'cgchat:' + g.id,
  });
}
V['cgroups'] = function () {
  var L = CGR.filter(cgIn);
  return {
    title: 'Messages',
    sub: 'Text-only groups',
    body:
      (S.role === 'admin'
        ? '<button class="bt w" data-act="cgNew">' + ic('plus', 's') + 'Create group</button>'
        : '') +
      (L.length ? card(L.map(cgRow)) : '<div class="card empty">No groups yet.</div>') +
      '<p class="note">Groups are text only: files and photos can’t be sent. Every member can read; the admin who created the group decides who can send.</p>',
  };
};
V['cgnew'] = function () {
  var G = S.seg.cg;
  if (!G) {
    S.stack.pop();
    return V['cgroups']();
  }
  var mem = cgMem(G),
    q = (G.q || '').toLowerCase(),
    ck = function (attr, v, on, t, sub, dis) {
      return (
        '<label class="pmr' +
        (on ? ' on' : '') +
        '"' +
        (dis ? ' style="opacity:.6"' : '') +
        '><input type="checkbox" ' +
        attr +
        '="' +
        esc(v) +
        '"' +
        (on ? ' checked' : '') +
        (dis ? ' disabled' : '') +
        '><span class="rm"><b>' +
        esc(t) +
        '</b>' +
        (sub ? '<small>' + sub + '</small>' : '') +
        '</span></label>'
      );
    },
    ppl = cgNames('t')
      .map(function (n) {
        return [n, 'Teaching staff', G.allT];
      })
      .concat(
        cgNames('n').map(function (n) {
          return [n, 'Non-teaching staff', G.allN];
        }),
      )
      .filter(function (x) {
        return !q || x[0].toLowerCase().indexOf(q) > -1;
      });
  return {
    title: G.id ? 'Group settings' : 'Create group',
    sub: 'Text-only group',
    body:
      field(
        'Group name',
        '<input class="in" id="cgN" maxlength="40" placeholder="e.g. Science department" value="' +
          esc(G.n) +
          '">',
      ) +
      '<span class="lbl">Members · ' +
      mem.length +
      '</span><div class="card pmc" style="margin-bottom:10px">' +
      ck('data-cga', 'T', G.allT, 'All teaching staff', cgNames('t').length + ' people') +
      ck('data-cga', 'N', G.allN, 'All non-teaching staff', cgNames('n').length + ' people') +
      '</div>' +
      '<input class="in" id="cgQ" type="search" placeholder="Search people to add one by one" value="' +
      esc(G.q || '') +
      '">' +
      '<div class="card pmc" style="margin-bottom:14px;max-height:260px">' +
      (ppl.length
        ? ppl
            .map(function (x) {
              return ck(
                'data-cgm',
                x[0],
                mem.indexOf(x[0]) > -1,
                x[0],
                x[1] + (x[2] ? ' · added with “All”' : ''),
                x[2],
              );
            })
            .join('')
        : '<div class="empty">No one found.</div>') +
      '</div>' +
      '<span class="lbl">Who can send messages</span><div class="card">' +
      [
        ['admin', 'Only admins', 'Members can read but not send'],
        ['all', 'Everyone in the group', 'Any member can send'],
        ['sel', 'Selected members', 'Choose who can send'],
      ]
        .map(function (o) {
          return (
            '<button class="row sch' +
            (G.who === o[0] ? ' sel' : '') +
            '" data-act="cgWho:' +
            o[0] +
            '"><div class="rm"><h3>' +
            o[1] +
            '</h3><p>' +
            o[2] +
            '</p></div><span class="rdo"></span></button>'
          );
        })
        .join('') +
      '</div>' +
      (G.who === 'sel'
        ? '<span class="lbl">Can send · ' +
          G.snd.length +
          ' selected</span><div class="card pmc" style="margin-bottom:14px;max-height:260px">' +
          (mem.length
            ? mem
                .map(function (n) {
                  return ck('data-cgs', n, G.snd.indexOf(n) > -1, n, '');
                })
                .join('')
            : '<div class="empty">Add members first.</div>') +
          '</div>'
        : '') +
      '<p class="note">Only text messages. Files, photos and other attachments can’t be sent. Every member can read the group.</p>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="cgSave">' +
      (G.id ? 'Save changes' : 'Create group') +
      '</button></div>',
  };
};
document.addEventListener('change', function (ev) {
  var t = ev.target,
    G = S.seg && S.seg.cg;
  if (!G || !t.dataset) return;
  var d = t.dataset,
    L,
    i;
  if (d.cga) G['all' + d.cga] = t.checked ? 1 : 0;
  else if (d.cgm || d.cgs) {
    L = d.cgm ? G.mem : G.snd;
    var v = d.cgm || d.cgs;
    i = L.indexOf(v);
    if (t.checked && i < 0) L.push(v);
    if (!t.checked && i > -1) L.splice(i, 1);
  } else return;
  var m = cgMem(G);
  G.snd = G.snd.filter(function (n) {
    return m.indexOf(n) > -1;
  });
  render(true);
});
document.addEventListener('input', function (ev) {
  var t = ev.target,
    G = S.seg && S.seg.cg;
  if (!G) return;
  if (t.id === 'cgN') {
    G.n = t.value;
    t.classList.remove('err');
  }
  if (t.id === 'cgQ') {
    G.q = t.value;
    render(true);
    var e = $('#cgQ');
    if (e) {
      e.focus();
      e.setSelectionRange(e.value.length, e.value.length);
    }
  }
});
V['cgchat'] = function (id) {
  var g = CGR.find(function (x) {
    return x.id === id;
  });
  if (!g) {
    S.stack.pop();
    return V['cgroups']();
  }
  var me = cgMe(),
    can = cgCan(g);
  return {
    title: esc(g.n),
    sub: cgMem(g).length + ' members · ' + cgWho(g),
    body:
      (S.role === 'admin'
        ? '<button class="bt ol w" data-act="cgEdit:' +
          g.id +
          '">' +
          ic('users', 's') +
          'Members and permissions</button>'
        : '') +
      (g.m.length
        ? g.m
            .map(function (m) {
              var mine = m.w === me;
              return (
                '<div style="display:flex;justify-content:' +
                (mine ? 'flex-end' : 'flex-start') +
                ';margin:0 0 10px"><div style="max-width:80%;padding:9px 12px;border-radius:14px;' +
                (mine
                  ? 'background:var(--ac);color:var(--on);border-bottom-right-radius:4px'
                  : 'background:var(--card);border:1px solid var(--line);border-bottom-left-radius:4px') +
                '">' +
                (mine
                  ? ''
                  : '<b style="display:block;font-size:12px;color:var(--ac);margin-bottom:2px">' +
                    esc(m.w) +
                    '</b>') +
                '<div style="line-height:1.4;white-space:pre-wrap;word-break:break-word">' +
                esc(m.t) +
                '</div><small style="display:block;text-align:right;font-size:11px;opacity:.7;margin-top:3px">' +
                m.at +
                '</small></div></div>'
              );
            })
            .join('')
        : '<div class="card empty">No messages yet.</div>') +
      '<p class="faint" style="text-align:center;font-size:12px;margin-top:6px">Text only · files and photos can’t be sent</p>',
    dock: can
      ? '<div class="btns" style="align-items:center"><input class="in" id="cgT" maxlength="1000" autocomplete="off" placeholder="Type a message" style="margin:0;flex:1"><button class="bt" style="flex:0 0 auto" data-act="cgSend:' +
        g.id +
        '">Send</button></div>'
      : '<p class="faint" style="text-align:center;margin:4px 0;display:flex;gap:6px;justify-content:center;align-items:center">' +
        ic('info', 's') +
        'Only ' +
        (g.who === 'sel' ? 'selected members' : 'admins') +
        ' can send here. You can read messages.</p>',
  };
};
document.addEventListener('keydown', function (ev) {
  if (ev.target.id === 'cgT' && ev.key === 'Enter') {
    ev.preventDefault();
    var k = curKey();
    if (k.indexOf('cgchat:') === 0) act('cgSend:' + k.slice(7));
  }
});
/* ######################################################################
   ADMIN SECTION · COMMUNICATION · END
   ###################################################################### */
V['discipline'] = function () {
  return {
    title: 'Discipline records',
    body:
      '<button class="bt ol w">' +
      ic('plus', 's') +
      'Record incident</button>' +
      sec('Open') +
      card([
        row({
          av: 'RK',
          t: 'Rohit Kumbhare, 9-C',
          d: 'Fight during recess, 24 Nov. Counselling session today 3:30 pm.',
          end: st('wait', 'Open'),
        }),
        row({
          av: 'TS',
          t: 'Tejas Sawarkar, 10-B',
          d: 'Mobile phone in exam hall, 23 Nov. Phone held at office.',
          end: st('wait', 'Open'),
        }),
      ]) +
      sec('Closed') +
      card([
        row({
          av: 'AN',
          t: 'Aditya Nimje, 8-A',
          d: 'Repeated late arrival. Written warning issued.',
          end: st('ok', 'Closed'),
        }),
      ]),
  };
};

V['coord'] = function () {
  return {
    title: 'Staff coordination',
    body: card([
      row({
        av: 'SB',
        t: 'Swati Barapatre',
        d: 'Science exhibition report, due 30 Nov',
        end: st('info', 'In progress'),
      }),
      row({
        av: 'AB',
        t: 'Amol Bisen',
        d: 'Annual day script, due 5 Dec',
        end: st('wait', 'Not started'),
      }),
      row({ av: 'PW', t: 'Prakash Wagh', d: 'Chemistry lab stock check', end: st('ok', 'Done') }),
    ]),
  };
};

/* ######################################################################
   ADMIN SECTION · SCREENS · START
   Dashboard, holidays, syllabus, notices, exams, add student / teacher / staff, timetable,
   fees, academic setup, results, attendance, transfer and promotion, reports, audit log
   ###################################################################### */
/* ---- Admin ---- */
V['admin.home'] = function () {
  var tp = TCH.filter(function (x) {
      return x.p;
    }).length,
    np = NON.filter(function (x) {
      return x.p;
    }).length,
    pc = pending().length;
  function stc(go, icon, label, val, col) {
    return (
      '<button class="stc" style="--ac:var(' +
      col +
      ')" data-go="' +
      go +
      '"><span class="sti">' +
      ic(icon) +
      '</span><small>' +
      label +
      '</small><b>' +
      val +
      '</b></button>'
    );
  }
  function qa(go, label, icon, col) {
    return (
      '<button data-go="' +
      go +
      '"><span class="qi" style="--qc:var(' +
      col +
      ')">' +
      ic(icon) +
      '</span>' +
      label +
      '</button>'
    );
  }
  return {
    greet: true,
    title: 'Good morning, Kavita',
    sub: SCHOOL.date + ' • Admin',
    body:
      '' +
      (FS.pending
        ? '<button class="flag" style="width:100%;text-align:left;border-left-color:var(--c4);margin-bottom:14px" data-go="setup">' +
          ic('alert', 's') +
          '<div><b>Academic setup is incomplete.</b><br>Finish it before adding students and attendance. Tap to continue.</div></button>'
        : !FS.onb
          ? '<button class="flag info" style="width:100%;text-align:left;margin-bottom:14px" data-go="onboard">' +
            ic('info', 's') +
            '<div><b>Next: add teachers and students.</b><br>Setup is complete. Tap to continue.</div></button>'
          : '') +
      '<div class="stat4">' +
      stc('admit', 'cap', 'Students', STU.length.toLocaleString('en-IN'), '--c1') +
      stc('staffreg:t', 'tchr', 'Teaching Staff', String(TCH.length), '--c2') +
      stc('staffreg:n', 'badge', 'Non-Teaching Staff', String(NON.length), '--c3') +
      stc('fees', 'bill', 'Pending Fees', '₹61,900', '--c4') +
      '</div>' +
      '<div class="qa">' +
      qa('setup', 'Academic Setup', 'layers', '--c2') +
      qa('holiday', 'Add Holidays', 'cal', '--c1') +
      qa('snotice', 'Notice', 'mega', '--bad') +
      qa('att_a', 'Attendance', 'chk', '--c3') +
      qa('reports', 'Reports', 'chart', '--c1') +
      qa('examtt', 'Exam', 'doc', '--c4') +
      '</div>' +
      '<div class="cbar"><button class="top" data-go="comm"><span class="ci">' +
      ic('msg') +
      '</span><span style="min-width:0"><h3>Communication</h3><p>Notices, circulars and SMS</p></span><span class="nb2">2 new</span><span class="ch">' +
      ic('ch', 's') +
      '</span></button></div>' +
      '<div class="sec ovh"><h2>Today’s overview</h2></div><div class="stat4 ov">' +
      '<button class="stc" style="--ac:var(--c3)" data-go="att_a"><small>Student Attendance</small><b>96%</b><small>1,186 of 1,229 present</small></button>' +
      '<button class="stc" style="--ac:var(--c1)" data-go="att_a"><small>Staff Attendance</small><b>' +
      Math.round(((tp + np) * 100) / (TCH.length + NON.length)) +
      '%</b><small>' +
      (tp + np) +
      ' of ' +
      (TCH.length + NON.length) +
      ' present</small></button></div>',
  };
};

/* Holidays: Public and School holidays are one day (single Date). Vacation and Exam break span days (From / To). Dates are optional. */
var HOL_T = ['Public holiday', 'School holiday', 'Vacation', 'Exam break'],
  HOL_MULTI = { Vacation: 1, 'Exam break': 1 },
  HOL_TAG = {
    'Public holiday': ['info', 'Public'],
    'School holiday': ['info', 'School'],
    Vacation: ['ok', 'Vacation'],
    'Exam break': ['wait', 'Exam break'],
  };
var HOL = [
  { n: 'Christmas', t: 'Public holiday', a: 'Whole school', f: '2026-12-25', to: '' },
  { n: 'Winter vacation', t: 'Vacation', a: 'Students only', f: '2026-12-28', to: '2027-01-02' },
  { n: 'Republic Day', t: 'Public holiday', a: 'Whole school', f: '2027-01-26', to: '' },
];
function holD(s, wd) {
  if (!s) return '';
  var d = new Date(s + 'T00:00:00');
  return (
    (wd ? WD[d.getDay()] + ' ' : '') + d.getDate() + ' ' + MN[d.getMonth()] + ' ' + d.getFullYear()
  );
}
function holWhen(h) {
  if (!h.f && !h.to) return 'Date not set';
  if (!HOL_MULTI[h.t] || !h.to || h.to === h.f) return holD(h.f || h.to, 1);
  if (!h.f) return 'Until ' + holD(h.to);
  return holD(h.f) + ' – ' + holD(h.to);
}
function holSave() {
  var G = S.seg;
  ['hN', 'hT', 'hA', 'hF', 'hTo', 'hDs'].forEach(function (k) {
    var e = $('#' + k);
    if (e) G[k] = e.value;
  });
}
/* Holidays need Principal or VP approval: a saved or edited holiday is Pending (h.pend) until approved in Approvals.
   holedit:i reuses this form in edit mode; holv:i is the holiday's detail page with Edit, Approval, Remove. */
var HOL_K = ['hN', 'hT', 'hA', 'hF', 'hTo', 'hDs', 'hDates'];
function holClear() {
  var G = S.seg;
  HOL_K.forEach(function (k) {
    delete G[k];
  });
  delete G.hEdit;
}
V['holedit'] = function (i) {
  var G = S.seg,
    h = HOL[+i];
  if (!h) {
    S.stack.pop();
    return V['holiday']();
  }
  if (G.hEdit !== +i) {
    delete G.hDates;
    G.hEdit = +i;
    G.hN = h.n;
    G.hT = h.t;
    G.hA = h.a;
    G.hF = h.f;
    G.hTo = h.to;
    G.hDs = h.ds || '';
  }
  return V['holiday'](1);
};
V['holv'] = function (i) {
  var h = HOL[+i];
  if (!h) {
    S.stack.pop();
    return V['holiday']();
  }
  var tg = HOL_TAG[h.t],
    multi = !!HOL_MULTI[h.t];
  var o = { 'Holiday name': esc(h.n), Type: st(tg[0], tg[1]), 'Applies to': h.a };
  if (multi) {
    o.From = h.f ? holD(h.f, 1) : 'Not set';
    o.To = h.to ? holD(h.to, 1) : 'Not set';
  } else o.Date = h.f ? holD(h.f, 1) : 'Not set';
  o.Description = h.ds ? esc(h.ds) : '—';
  o.Status = h.pend ? pendTag(h) : st('ok', 'Approved');
  return {
    title: esc(h.n),
    sub: holWhen(h),
    body:
      '<div class="stud">' +
      kv(o).replace(/<\/div>$/, kvAct('holedit:' + i, 'hol:' + i) + '</div>') +
      '</div>' +
      (h.pend === 1
        ? '<p class="note" style="margin-top:12px">Shown in the school calendar after the Principal or Vice Principal approves it.</p>'
        : ''),
  };
};
V['holiday'] = function (ed) {
  var G = S.seg;
  if (!ed && G.hEdit != null) holClear();
  var t = G.hT || 'Public holiday',
    multi = !!HOL_MULTI[t];
  var sel = function (id, a, v) {
    return (
      '<select class="in" id="' +
      id +
      '">' +
      a
        .map(function (o) {
          return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
        })
        .join('') +
      '</select>'
    );
  };
  var A = HOL.slice().sort(function (x, y) {
    return (x.f || x.to || '9') < (y.f || y.to || '9') ? -1 : 1;
  });
  return {
    title: ed ? 'Edit holiday' : multi ? 'Holidays' : 'Holiday',
    sub: ed ? esc(HOL[G.hEdit].n) : SCHOOL.year,
    body:
      (ed
        ? '<div class="flag info">' +
          ic('info', 's') +
          '<div>Saving changes sends this holiday to the Principal or Vice Principal for approval again.</div></div>'
        : '') +
      field(
        'Holiday name<span class="req">*</span>',
        '<input class="in" id="hN" placeholder="' +
          (multi ? 'e.g. Winter vacation' : 'e.g. Christmas') +
          '" value="' +
          esc(G.hN || '') +
          '">',
      ) +
      '<div class="two">' +
      field('Holiday type', sel('hT', HOL_T, t)) +
      field(
        'Applies to',
        sel('hA', ['Whole school', 'Students only', 'Staff only'], G.hA || 'Whole school'),
      ) +
      '</div>' +
      field(
        multi ? 'Dates' : 'Date',
        '<input type="hidden" id="hF" value="' +
          (G.hF || '') +
          '">' +
          (multi ? '<input type="hidden" id="hTo" value="' + (G.hTo || '') + '">' : '') +
          '<button type="button" class="in drb" id="hPick" data-act="hpick">' +
          ic('cal') +
          '<span>' +
          hpLabel(G.hF, multi ? G.hTo : '', multi) +
          '</span>' +
          ic('ch', 's') +
          '</button>',
        true,
      ) +
      field(
        'Description',
        '<textarea class="in" id="hDs" placeholder="Optional note shown in the calendar">' +
          esc(G.hDs || '') +
          '</textarea>',
        true,
      ) +
      (ed
        ? ''
        : sec('Upcoming holidays') +
          (A.length
            ? card(
                A.map(function (h) {
                  var tg = HOL_TAG[h.t];
                  return row({
                    ico: 'cal',
                    t: esc(h.n),
                    d: holWhen(h) + ', ' + h.a.replace(' only', '').toLowerCase(),
                    end:
                      st(tg[0], tg[1]) +
                      (h.pend
                        ? '<small class="' +
                          (h.pend === 'rej' ? 'bad' : 'warn') +
                          '">' +
                          (h.pend === 'rej' ? 'Rejected' : 'Pending') +
                          '</small>'
                        : ''),
                    go: 'holv:' + HOL.indexOf(h),
                  });
                }),
              )
            : '<div class="card empty">No holidays added yet.</div>')),
    dock:
      '<div class="btns">' +
      (ed
        ? '<button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="holsave">Save changes</button>'
        : '<button class="bt" data-act="holsave">Save ' +
          (multi ? 'holidays' : 'holiday') +
          '</button>') +
      '</div>',
  };
};
document.addEventListener('change', function (ev) {
  if (ev.target.id === 'hT') {
    holSave();
    if (!HOL_MULTI[S.seg.hT]) S.seg.hTo = '';
    render(true);
  }
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'hN') ev.target.classList.remove('err');
  if (ev.target.id === 'hF' || ev.target.id === 'hTo') {
    $('#hF').classList.remove('err');
    var e2 = $('#hTo');
    if (e2) e2.classList.remove('err');
  }
});
/* Holiday dates: nothing before today. To date: nothing before the From date (or today when From is empty). */
function holToday() {
  var d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
/* Holiday date picker (bottom sheet). One-day types: tap a date and it is set. Vacation / Exam break: tap the start, then the end;
   the days between are joined into one band, like flight and hotel booking apps. Days before today are disabled
   (an edited holiday may keep its original date). Days that are already holidays carry a red dot. */
function hpDays(a, b) {
  return Math.round((exDt(b) - exDt(a)) / 864e5) + 1;
}
function hpN(a, b) {
  var n = hpDays(a, b);
  return n + ' day' + (n === 1 ? '' : 's');
}
function hpLabel(a, b, multi) {
  var M = S.seg.hDates;
  if (!multi && M && M.length > 1)
    return (
      M.length +
      ' dates · ' +
      M.map(function (x) {
        return holD(x).replace(/ \d{4}$/, '');
      }).join(', ')
    );
  if (!a)
    return (
      '<em class="faint" style="font-style:normal">' +
      (multi ? 'Select start and end dates' : 'Select a date') +
      '</em>'
    );
  if (!multi) return holD(a, 1);
  if (!b) return holD(a) + ' → <span class="faint">end date</span>';
  return holD(a) + ' → ' + holD(b) + ' · <b>' + hpN(a, b) + '</b>';
}
function hpOpen() {
  holSave();
  var G = S.seg,
    multi = !!HOL_MULTI[G.hT || 'Public holiday'],
    t = holToday(),
    a = G.hF || '',
    ho = G.hEdit != null && curKey().indexOf('holedit:') === 0 ? HOL[G.hEdit] : null;
  var min = ho && ho.f && ho.f < t ? ho.f : t,
    st0 = exDt(a || t),
    now = new Date();
  S.hp = {
    multi: multi,
    ds: !multi && !ho ? (G.hDates ? G.hDates.slice() : a ? [a] : []) : null,
    a: a,
    b: multi ? G.hTo || '' : '',
    min: min,
    m: Math.max(0, (st0.getFullYear() - now.getFullYear()) * 12 + st0.getMonth() - now.getMonth()),
  };
  sheet(hpHtml());
}
function hpHtml() {
  var H = S.hp,
    now = new Date(),
    b0 = new Date(now.getFullYear(), now.getMonth() + H.m, 1),
    y = b0.getFullYear(),
    mo = b0.getMonth(),
    n = new Date(y, mo + 1, 0).getDate(),
    lead = (b0.getDay() + 6) % 7,
    ti = holToday();
  var hols = {};
  HOL.forEach(function (h, i) {
    if (S.seg.hEdit === i) return;
    var f = h.f || h.to;
    if (!f) return;
    var d = exDt(f),
      e = exDt(h.to || f);
    while (d <= e) {
      hols[exIso(d)] = h.n;
      d.setDate(d.getDate() + 1);
    }
  });
  var sub = H.ds
    ? H.ds.length
      ? H.ds.length +
        ' date' +
        (H.ds.length > 1 ? 's' : '') +
        ' selected. Tap more dates to add them too.'
      : 'Tap one or more dates'
    : !H.multi
      ? H.a
        ? holD(H.a, 1)
        : 'Tap a date'
      : !H.a
        ? 'Tap the first day'
        : !H.b
          ? 'From ' + holD(H.a) + '. Now tap the last day.'
          : holD(H.a) + ' → ' + holD(H.b) + ' · ' + hpN(H.a, H.b);
  var g =
    '<div class="hpc">' +
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
      .map(function (x) {
        return '<div class="h">' + x + '</div>';
      })
      .join('');
  for (var i = 0; i < lead; i++) g += '<div></div>';
  for (var d = 1; d <= n; d++) {
    var iso = exIso(new Date(y, mo, d)),
      col = (lead + d - 1) % 7,
      c = [];
    if (iso === ti) c.push('tdy');
    if (hols[iso]) c.push('hol');
    if (H.ds ? H.ds.indexOf(iso) > -1 : H.a && iso === H.a) c.push('s');
    if (H.b && iso === H.b) c.push('e');
    if (H.a && H.b && H.a !== H.b) {
      if (iso === H.a) c.push('rs');
      if (iso > H.a && iso < H.b) c.push('mid');
    }
    if (col === 0 || d === 1) c.push('ws');
    if (col === 6 || d === n) c.push('we');
    g +=
      '<button type="button" class="' +
      c.join(' ') +
      '" data-act="hpd:' +
      iso +
      '" aria-label="' +
      d +
      ' ' +
      MNL[mo] +
      (hols[iso] ? ', ' + esc(hols[iso]) : '') +
      '"' +
      (iso < H.min ? ' disabled' : '') +
      '><span>' +
      d +
      '</span></button>';
  }
  g += '</div>';
  var ok = !H.multi || !H.a || !!H.b;
  return (
    '<h2>' +
    (H.multi ? 'Select dates' : 'Select date') +
    '</h2><p class="sub">' +
    sub +
    '</p>' +
    '<div class="wkh"><button data-act="hpm:-1" aria-label="Previous month"' +
    (H.m <= 0 ? ' disabled' : '') +
    '>' +
    ic('back', 's') +
    '</button><b>' +
    MNL[mo] +
    ' ' +
    y +
    '</b><button data-act="hpm:1" aria-label="Next month"' +
    (H.m >= 18 ? ' disabled' : '') +
    '>' +
    ic('ch', 's') +
    '</button></div>' +
    g +
    '<p class="faint" style="font-size:12px;margin:0 2px 4px"><i class="hpdot"></i>Already a holiday</p>' +
    '<div class="btns"><button class="bt ol" data-act="hpclr">Clear</button><button class="bt" data-act="hpok"' +
    (ok ? '' : ' disabled') +
    '>' +
    (H.ds && H.ds.length > 1
      ? 'Select ' + H.ds.length + ' dates'
      : H.multi && H.a && H.b
        ? 'Select ' + hpN(H.a, H.b)
        : 'Done') +
    '</button></div>'
  );
}
function hpTap(iso) {
  var H = S.hp;
  if (!H || iso < H.min) return;
  if (H.ds) {
    var di = H.ds.indexOf(iso);
    if (di > -1) H.ds.splice(di, 1);
    else H.ds.push(iso);
    H.ds.sort();
    H.a = H.ds[0] || '';
    $('#sh').innerHTML = hpHtml();
    return;
  }
  if (!H.multi) {
    H.a = iso;
    return hpApply();
  }
  if (!H.a || H.b || iso < H.a) {
    H.a = iso;
    H.b = '';
  } else H.b = iso;
  $('#sh').innerHTML = hpHtml();
}
function hpApply() {
  var H = S.hp,
    G = S.seg;
  if (H.ds) {
    G.hDates = H.ds.slice();
    H.a = H.ds[0] || '';
  }
  G.hF = H.a;
  G.hTo = H.multi ? H.b : '';
  S.hp = null;
  closeSheet();
  render(true);
}

var SYL = [
  {
    t: 'Quadratic Equations',
    d: 'Revision Formula Sheet & Derivations',
    ty: 'PDF',
    s: 'Mathematics',
    c: 10,
    dt: '12 Sep 2026',
    dl: 184,
    sz: '1.2 MB',
    ok: true,
  },
  {
    t: 'Cell Structure & Functions',
    d: 'Master Diagrams & Histology Keys',
    ty: 'PDF',
    s: 'Science',
    c: 9,
    dt: '10 Sep 2026',
    dl: 210,
    sz: '2.4 MB',
    ok: true,
  },
  {
    t: 'Grammar Rules: Active/Passive',
    d: 'Quick Conversion Drill & Examples',
    ty: 'PDF',
    s: 'English',
    c: 8,
    dt: '08 Sep 2026',
    dl: 95,
    sz: '640 KB',
    ok: true,
  },
  {
    t: 'Maps & Monsoon Diagrams',
    d: 'Indian Climate System Slide Deck',
    ty: 'PPT',
    s: 'Social Science',
    c: 7,
    dt: '05 Sep 2026',
    dl: 142,
    sz: '4.8 MB',
    ok: true,
  },
  {
    t: 'Poem: Pushp ki Abhilasha',
    d: 'Bhavarth, Shabdarth & Prashn-Uttar',
    ty: 'PDF',
    s: 'Hindi',
    c: 8,
    dt: '02 Sep 2026',
    dl: 76,
    sz: '980 KB',
    ok: true,
  },
  {
    t: 'Cubes and Cube Roots',
    d: 'Chapter 7 notes with solved examples',
    ty: 'PDF',
    s: 'Mathematics',
    c: 8,
    dt: '28 Aug 2026',
    dl: 121,
    sz: '1.6 MB',
    ok: true,
  },
];
var SYSUB = {
  Mathematics: ['--c1', '÷', 10],
  Science: ['--c3', '⚗', 14],
  English: ['--c2', 'Aa', 8],
  'Social Science': ['--c4', '◍', 12],
  Hindi: ['--bad', 'अ', 9],
  Marathi: ['--c2', 'म', 9],
  Computer: ['--c1', '⌨', 7],
};
function syTag(s) {
  var x = SYSUB[s] || ['--c1', '•'];
  return (
    '<span class="sytag" style="--qc:var(' +
    x[0] +
    ')"><b>' +
    x[1] +
    '</b>' +
    (s === 'Social Science' ? 'SST' : s === 'Mathematics' ? 'Math' : s) +
    '</span>'
  );
}
var SNOT = [
  {
    t: 'Early Dismissal Notice: Heavy Rain Forecast for Friday',
    d: 'School transport will depart campus early at 1:30 PM due to regional meteorological advisory. Parent pick-ups must be completed by 2:00 PM. Classes resume as normal on Monday.',
    f: 'Early_Dismissal_Circular.pdf',
    sz: '1.1 MB',
    au: 'Everyone',
    pd: '2026-11-26',
    ed: '2026-11-30',
  },
  {
    t: 'Annual Sports Day',
    d: 'Our Annual Sports Day will be held on 28th November 2026. All students are requested to participate enthusiastically.',
    f: 'Sports_Day_Guidelines.pdf',
    sz: '2.5 MB',
    au: 'All Students',
    pd: '2026-11-20',
    ed: '2026-11-28',
  },
  {
    t: 'Winter Uniform from 1 December',
    d: 'All students must wear the winter uniform (navy blazer and grey trousers or skirt) from 1 December. Sweaters must be the school pattern.',
    f: 'Winter_Uniform.pdf',
    sz: '860 KB',
    au: 'All Students',
    pd: '2026-11-18',
    ed: '2026-12-05',
  },
];
/* notice audience, in this order, with the outline icon shown in front of the chosen one */
var SNAU = [
  ['Teaching Staff', 'book'],
  ['Non-Teaching Staff', 'tool'],
  ['All Staff', 'users'],
  ['All Students', 'cap'],
  ['Everyone', 'globe'],
];
P.cap =
  '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 9v6"/>';
P.globe =
  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>';
P.tool =
  '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>';
function snDate(s) {
  if (!s) return '';
  var d = new Date(s + 'T00:00:00');
  return (
    d.getDate() +
    ' ' +
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
      d.getMonth()
    ] +
    ' ' +
    d.getFullYear()
  );
}
function snFile(f, sz, btns) {
  return (
    '<div class="snf"><span class="snpdf">PDF</span><div style="flex:1;min-width:0"><b>' +
    esc(f) +
    '</b><small>(' +
    sz +
    ')</small></div>' +
    btns +
    '</div>'
  );
}
V['snotice'] = function () {
  return {
    title: 'School Notice',
    sub: SNOT.length + ' notice' + (SNOT.length === 1 ? '' : 's'),
    body:
      '<div style="display:flex;justify-content:flex-end;margin:-4px 0 10px"><button class="bt" style="width:auto;padding:0 16px;height:38px" data-act="snup:new">' +
      ic('plus', 's') +
      'Add Notice</button></div>' +
      (SNOT.length
        ? SNOT.map(function (n, i) {
            return (
              '<div class="card snc"><div class="snh"><h3>' +
              esc(n.t) +
              '</h3>' +
              (n.pd > holToday()
                ? '<span class="snd" style="background:var(--c1)">Scheduled · ' +
                  snDate(n.pd) +
                  '</span>'
                : '<span class="snd">' + snDate(n.pd) + '</span>') +
              '</div><p class="snp">' +
              esc(n.d) +
              '</p>' +
              '<div class="snm">' +
              ic(
                (SNAU.find(function (x) {
                  return x[0] === n.au;
                }) || ['', 'users'])[1],
                's',
              ) +
              n.au +
              ' · Expires ' +
              snDate(n.ed) +
              '</div>' +
              (n.f
                ? snFile(
                    n.f,
                    n.sz,
                    '<button class="snb" data-act="snup:' +
                      i +
                      '" aria-label="Edit notice">' +
                      ic('pen', 's') +
                      '</button><button class="snb del" data-act="sndel:' +
                      i +
                      '" aria-label="Delete notice">' +
                      ic('trash', 's') +
                      '</button>',
                  )
                : '<div class="snf" style="justify-content:flex-end;background:none;border:0;padding:0"><button class="snb" data-act="snup:' +
                  i +
                  '" aria-label="Edit notice">' +
                  ic('pen', 's') +
                  '</button><button class="snb del" data-act="sndel:' +
                  i +
                  '" aria-label="Delete notice">' +
                  ic('trash', 's') +
                  '</button></div>') +
              '</div>'
            );
          }).join('')
        : '<div class="empty">No notices yet. Tap Upload to send one.</div>'),
  };
};
V['snedit'] = function () {
  var F = S.snF;
  if (!F) return V['snotice']();
  var ed = F.i !== '';
  var au =
    SNAU.find(function (x) {
      return x[0] === F.au;
    }) || SNAU[0];
  return {
    title: 'School Notice',
    sub: ed ? 'Edit notice' : 'New notice',
    body:
      (ed
        ? '<div style="display:flex;justify-content:flex-end;margin:-4px 0 6px"><button class="snb del" style="width:42px;height:42px;border-radius:50%;background:color-mix(in srgb,var(--bad) 14%,var(--card))" data-act="sndel:' +
          F.i +
          '|back" aria-label="Delete this notice">' +
          ic('trash', 's') +
          '</button></div>'
        : '') +
      field(
        'Title<span class="req">*</span>',
        '<input class="in" id="snT" value="' + esc(F.t) + '" placeholder="e.g. Annual Sports Day">',
      ) +
      field(
        'Description<span class="req">*</span>',
        '<div style="position:relative"><textarea class="in" id="snD" maxlength="500" style="min-height:120px;padding-bottom:26px" placeholder="What should people know?">' +
          esc(F.d) +
          '</textarea><small id="snCnt" class="faint" style="position:absolute;right:12px;bottom:8px;font-size:12px">' +
          F.d.length +
          '/500</small></div>',
      ) +
      field(
        'Audience',
        '<div class="dd"><input type="hidden" id="snA" value="' +
          esc(au[0]) +
          '"><button type="button" class="in ddb" data-act="snaudd" aria-haspopup="listbox" aria-expanded="false">' +
          ic(au[1]) +
          '<span>' +
          au[0] +
          '</span><svg class="i s ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
          '<div class="ddl" role="listbox" aria-label="Audience" hidden>' +
          SNAU.map(function (x) {
            var on = x[0] === au[0];
            return (
              '<button type="button" role="option" aria-selected="' +
              on +
              '" class="' +
              (on ? 'on' : '') +
              '" data-act="snau:' +
              x[0] +
              '">' +
              ic(x[1], 's') +
              x[0] +
              '</button>'
            );
          }).join('') +
          '</div></div>',
      ) +
      '<span class="lbl">When to publish</span><div class="apf" style="margin-bottom:12px"><button class="' +
      (F.sch ? '' : 'on') +
      '" data-act="snWhen:0">Publish now</button><button class="' +
      (F.sch ? 'on' : '') +
      '" data-act="snWhen:1">' +
      ic('clock', 's') +
      ' Schedule</button></div>' +
      '<div class="two">' +
      (F.sch
        ? field('Publish on', calTrig('snP', F.pd ? dayShort(F.pd) : 'Choose date'))
        : field('Publish on', '<div class="in ro" style="margin-bottom:12px">Today</div>')) +
      field('Expires on', calTrig('snE', F.ed ? dayShort(F.ed) : 'Choose date')) +
      '</div>' +
      (F.sch && F.pd
        ? '<div class="flag info">' +
          ic('clock', 's') +
          '<div>This notice is released on <b>' +
          dayLong(F.pd) +
          '</b>. Until then only admins can see it.</div></div>'
        : ''),
    dock:
      '<div class="btns"><button class="bt" data-act="snsave">' +
      (F.sch ? ic('clock', 's') + 'Schedule Notice' : 'Send Notice') +
      '</button></div>',
  };
};
document.addEventListener('input', function (ev) {
  if (!S.snF) return;
  var t = ev.target;
  if (t.id === 'snT') S.snF.t = t.value;
  if (t.id === 'snD') S.snF.d = t.value;
});
/* Notice dates: publish date today or later (an edited notice may keep its original publish date);
   expiry date at least one day after the publish date. */
function dPlus(s, n) {
  var d = new Date(s + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return exIso(d);
}
function snPMin(F) {
  var t = holToday();
  if (F && F.sch) return dPlus(t, 1);
  return F && F.opd && F.opd < t ? F.opd : t;
}
function snEMin(pd) {
  var t = holToday();
  return dPlus(pd && pd > t ? pd : t, 1);
}
document.addEventListener('change', function (ev) {
  if (ev.target.id !== 'snP') return;
  var e = $('#snE');
  if (!e) return;
  ev.target.classList.remove('err');
  e.min = snEMin(ev.target.value);
  if (e.value && e.value < e.min) e.value = '';
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'snE' || ev.target.id === 'snP') ev.target.classList.remove('err');
});
V['syllabus'] = function () {
  var fc = S.seg.syC || '',
    fs = S.seg.syS || '';
  var L = SYL.map(function (x, i) {
    return [x, i];
  }).filter(function (z) {
    return (!fc || String(z[0].c) === fc) && (!fs || z[0].s === fs);
  });
  var co = '<option value="">All classes</option>';
  for (var c = 1; c <= 12; c++)
    co +=
      '<option value="' +
      c +
      '"' +
      (String(c) === fc ? ' selected' : '') +
      '>' +
      c +
      (c === 1 ? 'st' : c === 2 ? 'nd' : c === 3 ? 'rd' : 'th') +
      '</option>';
  var so =
    '<option value="">All subjects</option>' +
    Object.keys(SYSUB)
      .map(function (s) {
        return '<option' + (s === fs ? ' selected' : '') + '>' + s + '</option>';
      })
      .join('');
  return {
    title: 'Syllabus',
    sub: L.length + ' document' + (L.length === 1 ? '' : 's'),
    body:
      '<div style="display:flex;justify-content:flex-end;margin:-4px 0 10px"><button class="bt" style="width:auto;padding:0 16px;height:38px" data-act="syup:new">' +
      ic('plus', 's') +
      'Upload</button></div>' +
      '<div class="card pad" style="margin-bottom:12px"><div class="two"><div><label class="lbl">Class</label><select class="in" data-syf="syC">' +
      co +
      '</select></div><div><label class="lbl">Subject</label><select class="in" data-syf="syS">' +
      so +
      '</select></div></div></div>' +
      (L.length
        ? L.map(function (z) {
            var x = z[0],
              i = z[1],
              pp = x.ty === 'PPT';
            return (
              '<div class="card sydoc">' +
              '<div class="syh"><span class="syf" style="--qc:var(' +
              (pp ? '--c1' : '--bad') +
              ')">' +
              ic(pp ? 'layers' : 'doc') +
              '<small>' +
              x.ty +
              '</small></span><div style="min-width:0;flex:1"><h3>' +
              esc(x.t) +
              '</h3><p>' +
              esc(x.d) +
              '</p></div>' +
              (x.ok ? '' : st('wait', 'Draft')) +
              '</div>' +
              '<div class="sym">' +
              syTag(x.s) +
              '<span class="sytag" style="--qc:var(--c1)">Class ' +
              x.c +
              '</span><span class="sydt">' +
              ic('cal', 's') +
              x.dt +
              '</span></div>' +
              '<div class="syf2"><span class="sydl">' +
              ic('upload', 's') +
              x.dl +
              ' downloads · ' +
              x.sz +
              '</span><button class="syi" data-act="syup:' +
              i +
              '" aria-label="Edit ' +
              esc(x.t) +
              '">' +
              ic('pen', 's') +
              '</button><button class="syi del" data-act="sydel:' +
              i +
              '" aria-label="Delete ' +
              esc(x.t) +
              '">✕</button><button class="bt sydb" data-act="sydown:' +
              i +
              '">Download</button></div></div>'
            );
          }).join('')
        : '<div class="empty">No syllabus uploaded for this class and subject yet.</div>'),
  };
};
V['syup'] = function () {
  var F = S.syF;
  if (!F) return V['syllabus']();
  var cls = [];
  for (var c = 1; c <= 12; c++) cls.push(c);
  return {
    title: F.i === '' ? 'Upload Syllabus' : 'Edit Syllabus',
    body:
      '<div class="nx" style="margin-top:0"><span class="ni" style="background:color-mix(in srgb,var(--c1) 22%,var(--card));color:var(--c1)">' +
      ic('book') +
      '</span><div><h3 style="font-size:14.5px;font-weight:600">New Syllabus Document</h3><p class="faint" style="font-size:12.5px">Uploaded files are accessible instantly to enrolled students.</p></div></div>' +
      field(
        'Topic / Document Title<span class="req">*</span>',
        '<input class="in" id="syT" value="' +
          esc(F.t) +
          '" placeholder="e.g. Quadratic Equations Formula Sheet">',
      ) +
      '<label class="lbl">Target Class<span class="req">*</span></label><div class="chips">' +
      cls
        .map(function (c) {
          return (
            '<button class="chip' +
            (F.c === c ? ' on' : '') +
            '" data-act="syc:' +
            c +
            '">' +
            (F.c === c ? '✓ ' : '') +
            'Class ' +
            c +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<label class="lbl">Subject<span class="req">*</span></label><div class="sysg">' +
      Object.keys(SYSUB)
        .map(function (s) {
          var x = SYSUB[s];
          return (
            '<button class="' +
            (F.s === s ? 'on' : '') +
            '" data-act="sys:' +
            s +
            '"><span class="qi" style="--qc:var(' +
            x[0] +
            ')">' +
            x[1] +
            '</span><span><b>' +
            (s === 'Social Science' ? 'Soc. Science' : s) +
            '</b><small>' +
            x[2] +
            ' Chapters</small></span></button>'
          );
        })
        .join('') +
      '</div>' +
      field(
        'Summary &amp; Key Takeaways',
        '<textarea class="in" id="syD" placeholder="e.g. Revision Formula Sheet & Derivations">' +
          esc(F.d) +
          '</textarea>',
        true,
      ) +
      field(
        'File<span class="req">*</span>',
        F.f
          ? '<div class="card pad" style="display:flex;align-items:center;gap:8px">' +
              ic('doc', 's') +
              '<span style="flex:1">' +
              esc(F.f) +
              '</span><button class="syi del" data-act="syfile:" aria-label="Remove file">✕</button></div>'
          : '<button class="bt ol w" data-act="syfile:pick">' +
              ic('attach', 's') +
              'Choose PDF or PPT</button>',
      ) +
      '<div class="card pad" style="margin-top:12px"><p class="lbl" style="margin:0 0 8px">Distribution settings</p><label style="display:flex;align-items:center;gap:12px;cursor:pointer"><span style="flex:1"><b style="font-weight:600;display:block">Allow Student Downloads</b><small class="faint">Students can save offline copies on mobile</small></span><input type="checkbox" class="sysw" id="syDL"' +
      (F.dl ? ' checked' : '') +
      '></label></div>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="sysave:draft">' +
      ic('book', 's') +
      'Draft</button><button class="bt" data-act="sysave:pub">' +
      ic('upload', 's') +
      'Publish Syllabus</button></div>',
  };
};

var EXAMS = [
  {
    id: 'ut3',
    n: 'Unit Test 3',
    ic: 'doc',
    col: '--c2',
    cl: 'Class 1 – 12 · All Sections',
    from: '2026-12-07',
    to: '2026-12-11',
    tm: '9:00 – 10:30 AM',
    hr: '1.5 hrs',
    mk: 50,
    pp: [
      ['2026-12-07', 'English'],
      ['2026-12-08', 'Mathematics'],
      ['2026-12-09', 'Science'],
      ['2026-12-10', 'Social Science'],
      ['2026-12-11', 'Hindi'],
    ],
  },
  {
    id: 'mt',
    n: 'Mid Term Exam',
    ic: 'pen',
    col: '--c1',
    cl: 'Class 10 · All Sections',
    from: '2026-12-15',
    to: '2026-12-19',
    tm: '9:00 AM – 12:00 PM',
    hr: '3 hrs',
    mk: 100,
    pp: [
      ['2026-12-15', 'Mathematics'],
      ['2026-12-16', 'Science'],
      ['2026-12-17', 'English'],
      ['2026-12-18', 'Social Science'],
      ['2026-12-19', 'Hindi'],
    ],
  },
  {
    id: 'an',
    n: 'Annual Exam',
    ic: 'flag',
    col: '--c4',
    cl: 'Class 1 – 9 · All Sections',
    from: '2027-03-25',
    to: '2027-03-31',
    tm: '9:00 AM – 12:00 PM',
    hr: '3 hrs',
    mk: 100,
    pp: [
      ['2027-03-25', 'Mathematics'],
      ['2027-03-26', 'Science'],
      ['2027-03-27', 'English'],
      ['2027-03-29', 'Social Science'],
      ['2027-03-30', 'Hindi'],
      ['2027-03-31', 'Marathi'],
    ],
  },
  {
    id: 'ut2',
    n: 'Unit Test 2',
    ic: 'doc',
    col: '--c2',
    cl: 'Class 1 – 12 · All Sections',
    from: '2026-10-12',
    to: '2026-10-16',
    tm: '9:00 – 10:30 AM',
    hr: '1.5 hrs',
    mk: 50,
    pp: [
      ['2026-10-12', 'English'],
      ['2026-10-13', 'Mathematics'],
      ['2026-10-14', 'Science'],
      ['2026-10-15', 'Social Science'],
      ['2026-10-16', 'Hindi'],
    ],
  },
  {
    id: 'hy',
    n: 'Half Yearly Exam',
    ic: 'pen',
    col: '--c1',
    cl: 'Class 1 – 12 · All Sections',
    from: '2026-09-14',
    to: '2026-09-22',
    tm: '10:00 AM – 12:00 PM',
    hr: '2 hrs',
    mk: 100,
    pp: [
      ['2026-09-14', 'Mathematics'],
      ['2026-09-15', 'Science'],
      ['2026-09-17', 'English'],
      ['2026-09-21', 'Social Science'],
      ['2026-09-22', 'Hindi'],
    ],
  },
];
var EXTODAY = new Date('2026-11-26T00:00:00'),
  MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  MNL = [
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
  ],
  WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id !== 'exN') return;
  var o = $('#exNo');
  if (!o) return;
  o.hidden = t.value !== '__o';
  if (!o.hidden) o.focus();
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'exNo') ev.target.classList.remove('err');
});
function exDt(s) {
  return new Date(s + 'T00:00:00');
}
function exF(d) {
  return d.getDate() + ' ' + MN[d.getMonth()] + ' ' + d.getFullYear();
}
function exFs(d) {
  return d.getDate() + ' ' + MN[d.getMonth()];
}
function exDone(e) {
  return exDt(e.to) < EXTODAY;
}
function exIso(d) {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
V['examtt'] = function () {
  var f = S.seg.exf || 'up',
    srt = function (a, b) {
      return a.from < b.from ? -1 : 1;
    },
    up = EXAMS.filter(function (e) {
      return !exDone(e);
    }).sort(srt),
    nx = up[0];
  var L =
    f === 'up'
      ? up
      : f === 'done'
        ? EXAMS.filter(exDone).sort(srt).reverse()
        : EXAMS.slice().sort(srt);
  var upTab = f === 'up';
  return {
    title: 'Exam Timetable',
    body:
      (upTab
        ? '<button class="bt w" data-go="examadd">' +
          ic('plus', 's') +
          'Add Exam Time Table</button>'
        : '') +
      '<div class="tabs">' +
      [
        ['up', 'Upcoming'],
        ['done', 'Completed'],
        ['all', 'All'],
      ]
        .map(function (x) {
          return (
            '<button class="' +
            (f === x[0] ? 'on' : '') +
            '" data-act="exf:' +
            x[0] +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (upTab && nx
        ? '<button class="nx nxb" data-go="examdet:' +
          nx.id +
          '" aria-label="Open ' +
          nx.n +
          ' timetable"><span class="ni">' +
          ic('cal') +
          '</span><div style="min-width:0;flex:1;text-align:left"><p style="font-size:12px;color:var(--c1);font-weight:600">Next Exam</p><h3 style="font-size:16px;font-weight:700">' +
          nx.n +
          '</h3><p class="faint" style="font-size:12.5px">' +
          exFs(exDt(nx.from)) +
          ' – ' +
          exF(exDt(nx.to)) +
          ' · ' +
          nx.pp.length +
          ' papers</p></div><span class="pill">In ' +
          Math.round((exDt(nx.from) - EXTODAY) / 864e5) +
          ' Days</span><span class="ch" style="color:var(--c1)">' +
          ic('ch', 's') +
          '</span></button>'
        : '') +
      sec('Exam Schedule') +
      (L.length
        ? L.map(function (e) {
            var dn = exDone(e);
            return (
              '<button class="card exc" data-go="examdet:' +
              e.id +
              '"><span class="ei" style="--qc:var(' +
              e.col +
              ')">' +
              ic(e.ic) +
              '</span><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:6px;align-items:flex-start"><h3>' +
              e.n +
              '</h3>' +
              st(dn ? '' : 'ok', dn ? 'Completed' : 'Upcoming') +
              '</div><p>' +
              e.cl +
              '</p><p>' +
              ic('cal') +
              exFs(exDt(e.from)) +
              ' – ' +
              exF(exDt(e.to)) +
              '</p><p>' +
              ic('clock') +
              e.tm +
              '</p></div><span class="ch" style="align-self:center;color:var(--c1)">' +
              ic('ch', 's') +
              '</span></button>'
            );
          }).join('')
        : '<div class="empty">No exams here.</div>'),
  };
};
V['examdet'] = function (id) {
  var e =
      EXAMS.find(function (x) {
        return x.id === id;
      }) || EXAMS[0],
    ms2 = [];
  e.pp.forEach(function (p) {
    var m = p[0].slice(0, 7);
    if (ms2.indexOf(m) < 0) ms2.push(m);
  });
  var dn = exDone(e),
    n = Math.round((exDt(e.from) - EXTODAY) / 864e5);
  return {
    title: e.n,
    sub: e.cl,
    body:
      ms([
        [String(e.pp.length), 'Papers'],
        [e.hr, 'Per paper'],
        [String(e.mk), 'Max marks'],
      ]) +
      '<p class="faint" style="margin:-4px 2px 4px">' +
      exFs(exDt(e.from)) +
      ' – ' +
      exF(exDt(e.to)) +
      ' · ' +
      (dn ? 'Completed' : n > 0 ? 'Starts in ' + n + ' days' : 'In progress') +
      '</p>' +
      ms2
        .map(function (m) {
          var md = exDt(m + '-01');
          return (
            sec(MNL[md.getMonth()] + ' ' + md.getFullYear()) +
            e.pp
              .filter(function (p) {
                return p[0].slice(0, 7) === m;
              })
              .map(function (p) {
                var d = exDt(p[0]),
                  pd = d < EXTODAY;
                return (
                  '<div class="card exp"><div class="dd"><b>' +
                  d.getDate() +
                  '</b><small>' +
                  MN[d.getMonth()] +
                  '</small><em>' +
                  WD[d.getDay()] +
                  '</em></div><div style="flex:1;min-width:0"><h3>' +
                  p[1] +
                  ' ' +
                  st(pd ? '' : 'info', pd ? 'Done' : 'Upcoming') +
                  '</h3><p>' +
                  ic('clock') +
                  e.tm +
                  ' (' +
                  e.hr +
                  ')</p><p>' +
                  ic('doc') +
                  e.mk +
                  ' Marks</p></div></div>'
                );
              })
              .join('')
          );
        })
        .join(''),
  };
};
V['examadd'] = function () {
  var F =
    S.exF ||
    (S.exF = {
      n: '',
      c: '',
      s: '',
      rows: [
        ['Mathematics', '2026-12-15', '9:00 – 10:00 AM'],
        ['Science', '2026-12-16', '9:00 – 10:00 AM'],
        ['English', '2026-12-17', '9:00 – 10:00 AM'],
      ],
    });
  var sl = function (id, ph, opts, v) {
    return (
      '<select class="in" id="' +
      id +
      '"><option value=""' +
      (v ? '' : ' selected') +
      ' disabled hidden>' +
      ph +
      '</option>' +
      opts
        .map(function (o) {
          return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
        })
        .join('') +
      '</select>'
    );
  };
  var cls = [];
  CLS12.forEach(function (c) {
    cls.push(CLN(c));
  });
  var rq = '<span class="req">*</span>';
  return {
    title: 'Add Exam Timetable',
    body:
      field(
        'Exam Name' + rq,
        (function () {
          var EL = [
              'Unit Test 1',
              'Unit Test 2',
              'Unit Test 3',
              'Unit Test 4',
              'Half Yearly Exam',
              'Mid Term Exam',
              'Annual Exam',
            ],
            oth = !!F.n && EL.indexOf(F.n) < 0;
          return (
            '<div class="ifld">' +
            ic('doc') +
            sl('exN', 'Select Exam', EL, F.n).replace(
              '</select>',
              '<option value="__o"' + (oth ? ' selected' : '') + '>Other test…</option></select>',
            ) +
            '</div>' +
            '<input class="in" id="exNo" maxlength="40" placeholder="Test name, e.g. Surprise Test, Weekly Test 2" value="' +
            esc(oth ? F.n : '') +
            '"' +
            (oth ? '' : ' hidden') +
            '>'
          );
        })(),
      ) +
      '<div class="two">' +
      field(
        'Class' + rq,
        '<div class="ifld">' + ic('users') + sl('exC', 'Select Class', cls, F.c) + '</div>',
      ) +
      field(
        'Section' + rq,
        '<div class="ifld">' +
          ic('layers') +
          sl('exS', 'Select Section', ['All Sections', 'A', 'B', 'C', 'D'], F.s) +
          '</div>',
      ) +
      '</div>' +
      field(
        'Subject' + rq,
        '<div class="ifld">' + ic('book') + sl('exSub', 'Select Subject', SUBJ, '') + '</div>',
      ) +
      field(
        'Exam Date' + rq,
        '<div class="ifld">' + ic('cal') + '<input class="in" type="date" id="exD"></div>',
      ) +
      field(
        'Exam Time' + rq,
        '<div class="ifld">' +
          ic('clock') +
          sl(
            'exT',
            'Select Time',
            [
              '9:00 – 10:00 AM',
              '9:00 – 10:30 AM',
              '9:00 AM – 12:00 PM',
              '10:00 AM – 12:00 PM',
              '1:00 – 3:00 PM',
            ],
            '',
          ).replace('</select>', '<option value="custom">Custom time…</option></select>') +
          '</div>' +
          '<div class="two" id="exTC" hidden><div><label class="lbl sm" for="exTs">Start time</label><input class="in" type="time" id="exTs"></div><div><label class="lbl sm" for="exTe">End time</label><input class="in" type="time" id="exTe"></div></div>',
      ) +
      '<div class="card pad" style="margin-top:4px"><div class="exhd"><h3>Subjects &amp; Schedule</h3><button class="bt exaddb" data-act="exadd">' +
      ic('plus', 's') +
      'Add Subject</button></div>' +
      (F.rows.length
        ? '<div style="border:1px solid var(--line);border-radius:10px;overflow:hidden"><table class="extab"><thead><tr><th>Subject</th><th>Date</th><th>Time</th><th></th></tr></thead><tbody>' +
          F.rows
            .map(function (r, i) {
              return (
                '<tr><td>' +
                r[0] +
                '</td><td style="white-space:nowrap">' +
                exF(exDt(r[1])) +
                '</td><td>' +
                r[2] +
                '</td><td style="width:44px;text-align:right"><button class="del" data-act="exdel:' +
                i +
                '" aria-label="Remove ' +
                r[0] +
                '" title="Remove ' +
                r[0] +
                '">' +
                ic('trash', 's') +
                '</button></td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
        : '<div class="empty">No subjects added yet.</div>') +
      '</div>' +
      field('Additional Notes', input('', 'Enter any notes...'), true),
    dock: '<div class="btns"><button class="bt" data-act="exsave">Save Time Table</button></div>',
  };
};

V['admit'] = function () {
  var G = S.seg,
    cn = CLID(G.asC || ''),
    opt = function (ph, a, v) {
      return (
        '<option value=""' +
        (v ? '' : ' selected') +
        ' disabled hidden>' +
        ph +
        '</option>' +
        a
          .map(function (o) {
            return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
          })
          .join('')
      );
    },
    cls = [];
  CLS12.forEach(function (c) {
    cls.push(CLN(c));
  });
  return {
    title: 'Add Student',
    body:
      '<div class="frm" style="display:flex;flex-direction:column;gap:14px">' +
      '<input class="in" id="asN" type="text" placeholder="Student Name" style="margin:0" value="' +
      esc(G.asN || '') +
      '">' +
      '<select class="in" id="asC" style="margin:0">' +
      opt('Class', cls, G.asC) +
      '</select>' +
      '<select class="in" id="asS" style="margin:0"' +
      (cn ? '' : ' disabled') +
      '>' +
      opt('Section', cn ? SEC(cn) : [], G.asS) +
      '</select>' +
      '<button class="bt w" style="margin:4px 0 0" data-act="addStu">' +
      ic('plus', 's') +
      'Add Student</button>' +
      '<button class="bt ol gh2' +
      (G.asOpen ? ' op' : '') +
      '" style="margin:0;flex:none;justify-content:space-between;padding:14px 16px;font-size:15px" data-act="asList" aria-expanded="' +
      !!G.asOpen +
      '"><span style="display:flex;align-items:center;gap:8px">' +
      ic('list', 's') +
      'List of Students</span><span class="ch">' +
      ic('ch', 's') +
      '</span></button>' +
      '</div>' +
      (G.asOpen ? asList() : ''),
  };
};
function stuRow(x) {
  return (
    '<button class="row stu" data-sp="' +
    x.i +
    '"><span class="ava">' +
    ini(x.n) +
    '</span><div class="rm"><h3>' +
    esc(x.n) +
    '</h3><p>' +
    x.adm +
    ' • ' +
    CLN(x.c) +
    '-' +
    x.s +
    '</p><p>Roll ' +
    x.k +
    ' · Attendance <span class="' +
    (x.att < 75 ? 'bad' : '') +
    '">' +
    x.att +
    '%</span></p></div>' +
    (x.pend ? '<span class="rt">' + pendTag(x) + '</span>' : '') +
    '<span class="ch">' +
    ic('ch', 's') +
    '</span></button>'
  );
}
function stuSort(a, b) {
  return a.c - b.c || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0) || a.k - b.k;
}
function asList() {
  return (
    '<input class="in" id="asQ" type="search" placeholder="Search by name or username" style="margin:4px 0 0" value="' +
    esc(S.seg.asQ || '') +
    '"><div id="asL">' +
    asRows() +
    '</div>'
  );
}
/* List under Add Student: filtered by the Class / Section picked above and by the search text (name or username). */
function asRows() {
  var cn = CLID(S.seg.asC || ''),
    s = S.seg.asS || '',
    q = (S.seg.asQ || '').toLowerCase().trim(),
    A = STU.filter(function (x) {
      return (
        (!cn || x.c === cn) &&
        (!s || x.s === s) &&
        (!q || x.n.toLowerCase().indexOf(q) > -1 || x.u.indexOf(q) > -1)
      );
    }).sort(stuSort);
  var lbl = cn ? '' + CLN(cn) + (s ? '-' + s : ', all sections') : 'All classes';
  return (
    '<p class="faint" style="margin:10px 2px">' +
    lbl +
    ' · ' +
    A.length +
    ' student' +
    (A.length === 1 ? '' : 's') +
    (q ? ' found' : '') +
    '</p><div class="card">' +
    (A.length
      ? A.map(stuRow).join('')
      : '<div class="empty">' +
        (q
          ? 'No student found for “' + esc(S.seg.asQ.trim()) + '”.'
          : 'No students in ' + lbl + ' yet.') +
        '</div>') +
    '</div>'
  );
}
document.addEventListener('input', function (ev) {
  if (ev.target.id !== 'asQ') return;
  S.seg.asQ = ev.target.value;
  var l = $('#asL');
  if (l) l.innerHTML = asRows();
});
function dAll() {
  var q = D.q.toLowerCase().trim(),
    A = STU.slice()
      .sort(stuSort)
      .filter(function (x) {
        return !q || (x.n + ' ' + x.adm + ' ' + x.c + '-' + x.s).toLowerCase().indexOf(q) > -1;
      });
  return A.length ? A.map(stuRow).join('') : '<div class="empty">No student found.</div>';
}
V['stulist'] = function () {
  S.dirMode = 'all';
  return {
    title: 'List of Students',
    sub: STU.length.toLocaleString('en-IN') + ' students',
    body:
      '<input class="in" id="q" placeholder="Search by name, admission no. or class (e.g. 8-B)" value="' +
      esc(D.q) +
      '"><div class="card" id="lst">' +
      dAll() +
      '</div>',
  };
};

function phSel(ph, opts) {
  return (
    '<select class="in"><option value="" disabled selected hidden>' +
    ph +
    '</option>' +
    opts
      .map(function (o) {
        return '<option>' + o + '</option>';
      })
      .join('') +
    '</select>'
  );
}
/* Add Teacher: Teacher Type decides the fields. Class Teacher: class, section, classroom number, subject. Subject Teacher: class, section, subject. */
var TR_F = ['trN', 'trG', 'trT', 'trC', 'trS', 'trSub', 'trSubs'];
function trSave() {
  TR_F.forEach(function (k) {
    var e = $('#' + k);
    if (e) S.seg[k] = e.value;
  });
}
function trForm() {
  var G = S.seg,
    cn = CLID(G.trC || ''),
    ct = G.trT === 'Class Teacher',
    cls = [];
  CLS12.forEach(function (c) {
    cls.push(CLN(c));
  });
  var sel = function (id, ph, a, v, dis) {
    return (
      '<select class="in" id="' +
      id +
      '"' +
      (dis ? ' disabled' : '') +
      '><option value=""' +
      (v ? '' : ' selected') +
      ' disabled hidden>' +
      ph +
      '</option>' +
      a
        .map(function (o) {
          return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
        })
        .join('') +
      '</select>'
    );
  };
  var txt = function (id, ph, type, extra) {
    return (
      '<input class="in" id="' +
      id +
      '" type="' +
      (type || 'text') +
      '" placeholder="' +
      ph +
      '" value="' +
      esc(G[id] || '') +
      '"' +
      (extra || '') +
      '>'
    );
  };
  return (
    '<div class="frm" style="display:flex;flex-direction:column;gap:14px">' +
    txt('trN', 'Teacher Name') +
    sel('trG', 'Gender', ['Male', 'Female', 'Other', 'Prefer not to say'], G.trG) +
    sel('trT', 'Teacher Type', ['Class Teacher', 'Subject Teacher'], G.trT) +
    (G.trT
      ? (ct
          ? '<p class="lbl" style="margin:2px 2px -6px">Class teacher of</p>' +
            '<div class="two">' +
            sel('trC', 'Class', cls, G.trC) +
            sel('trS', 'Section', cn ? SEC(cn) : ['A', 'B', 'C', 'D'], G.trS) +
            '</div>'
          : '') + trSubDD()
      : '<p class="faint" style="margin:-4px 2px 0">Choose Teacher Type to add subjects (and class for a Class Teacher).</p>') +
    '<button class="bt w" style="margin-top:4px" data-act="addTch">' +
    ic('plus', 's') +
    'Add Teacher</button>' +
    '<button class="bt ol gh2' +
    (G.trOpen ? ' op' : '') +
    '" style="margin:0;flex:none;justify-content:space-between;padding:14px 16px;font-size:15px" data-act="trList" aria-expanded="' +
    !!G.trOpen +
    '"><span style="display:flex;align-items:center;gap:8px">' +
    ic('list', 's') +
    'List of Teachers</span><span class="ch">' +
    ic('ch', 's') +
    '</span></button>' +
    '</div>' +
    (G.trOpen ? trList() : '')
  );
}
/* Subjects for Add Teacher: multi-select dropdown. "Other" adds a new subject to SUBJ (used everywhere subjects are listed) and selects it. */
function trOkTxt() {
  var n = (S.seg.trSubs || []).length;
  return 'Add' + (n ? ' (' + n + ')' : '');
}
function trSubClose() {
  var l = document.querySelector('#trSubBox .ddl'),
    b = $('#trSubB');
  if (l) l.hidden = true;
  if (b) {
    b.setAttribute('aria-expanded', 'false');
    b.focus();
  }
}
function trSubTxt() {
  var L = S.seg.trSubs || [];
  return L.length
    ? esc(L.join(', '))
    : '<em class="faint" style="font-style:normal">Select subjects</em>';
}
function trSubDD() {
  var L = S.seg.trSubs || [],
    ck =
      '<span class="cbx"><svg class="i s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></span>';
  return (
    '<div id="trSubBox"><p class="lbl" style="margin:2px 2px 8px">Subjects <em>(choose one or more)</em></p><div class="dd">' +
    '<button type="button" class="in ddb" id="trSubB" data-trdd aria-haspopup="listbox" aria-expanded="false" style="margin:0">' +
    ic('book') +
    '<span id="trSubTxt">' +
    trSubTxt() +
    '</span><svg class="i s ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
    '<div class="ddl msel" role="listbox" aria-multiselectable="true" aria-label="Subjects" hidden>' +
    SUBJ.map(function (x) {
      var on = L.indexOf(x) > -1;
      return (
        '<button type="button" role="option" aria-selected="' +
        on +
        '" class="' +
        (on ? 'on' : '') +
        '" data-trs="' +
        esc(x) +
        '">' +
        ck +
        esc(x) +
        '</button>'
      );
    }).join('') +
    '<button type="button" class="othb" data-tro>' +
    ic('plus', 's') +
    'Other</button>' +
    '<div class="oth" hidden><input class="in" id="trNew" type="text" maxlength="30" placeholder="New subject name"><button type="button" class="bt" data-tra>Add</button></div>' +
    '<div class="msf"><button type="button" class="bt" id="trOk" data-trok>' +
    ic('plus', 's') +
    '<span>' +
    trOkTxt() +
    '</span></button></div>' +
    '</div></div></div>'
  );
}
function trSubAdd() {
  var e = $('#trNew'),
    v = e.value.trim().replace(/\s+/g, ' ');
  if (!v) {
    e.classList.add('err');
    e.focus();
    return toast('Enter the subject name');
  }
  if (!/^[A-Za-z0-9 &()\/.+-]+$/.test(v)) {
    e.classList.add('err');
    e.focus();
    return toast('Use letters, numbers and spaces only');
  }
  var ex = SUBJ.filter(function (x) {
      return x.toLowerCase() === v.toLowerCase();
    })[0],
    L = (S.seg.trSubs = (S.seg.trSubs || []).slice());
  if (!ex) SUBJ.push(v);
  var nm = ex || v;
  if (L.indexOf(nm) < 0) L.push(nm);
  trSave();
  render(true);
  toast(ex ? ex + ' is already in the list, selected' : v + ' added to subjects');
}
document.addEventListener('click', function (ev) {
  var t = ev.target;
  if (!t.closest) return;
  var b;
  if ((b = t.closest('[data-trdd]'))) {
    var l = b.parentNode.querySelector('.ddl'),
      op = l.hidden;
    l.hidden = !op;
    b.setAttribute('aria-expanded', op);
    return;
  }
  if ((b = t.closest('[data-trs]'))) {
    var v = b.dataset.trs,
      L = (S.seg.trSubs = (S.seg.trSubs || []).slice()),
      ix = L.indexOf(v);
    if (ix > -1) L.splice(ix, 1);
    else L.push(v);
    L.sort(function (a, c) {
      return SUBJ.indexOf(a) - SUBJ.indexOf(c);
    });
    b.classList.toggle('on', ix < 0);
    b.setAttribute('aria-selected', ix < 0);
    $('#trSubTxt').innerHTML = trSubTxt();
    $('#trSubB').classList.remove('err');
    $('#trOk span').textContent = trOkTxt();
    return;
  }
  if (t.closest('[data-trok]')) return trSubClose();
  if ((b = t.closest('[data-tro]'))) {
    var o = b.parentNode.querySelector('.oth');
    o.hidden = false;
    $('#trNew').focus();
    return;
  }
  if (t.closest('[data-tra]')) return trSubAdd();
});
document.addEventListener('keydown', function (ev) {
  if (ev.target.id === 'trNew' && ev.key === 'Enter') {
    ev.preventDefault();
    trSubAdd();
  }
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'trNew') ev.target.classList.remove('err');
});

/* inline teaching staff list for the class and section chosen above */
function tLv(c) {
  if (CPOS[c]) return CPOS[c] === 'start' ? 0 : 3;
  return c <= 4 ? 0 : c <= 7 ? 1 : c <= 10 ? 2 : 3;
}
function tRow(x, cs) {
  var tag = x.ct && x.ct === cs ? 'Class teacher' : x.cls === cs ? 'Subject teacher' : '';
  return (
    '<button class="row" data-go="tchp:' +
    x.i +
    '"><span class="ava">' +
    ini(x.n) +
    '</span><div class="rm"><h3>' +
    esc(x.n) +
    '</h3><p>' +
    esc(x.sub) +
    '</p><p>' +
    (x.ct && x.ct.indexOf('-') > 0
      ? 'Class teacher of ' + x.ct
      : x.cls
        ? 'Teaches ' + x.cls
        : (LV[x.lv] || LV_ANY)[1]) +
    '</p></div>' +
    (x.pend
      ? '<span class="rt">' + pendTag(x) + '</span>'
      : '<span class="rt ' +
        (x.p ? 'ok' : 'bad') +
        '">' +
        (tag
          ? '<span class="inf">' +
            tag +
            '</span><small>' +
            (x.p ? 'Present' : 'Absent') +
            '</small>'
          : x.p
            ? 'Present'
            : 'Absent') +
        '</span>') +
    '<span class="ch">' +
    ic('ch', 's') +
    '</span></button>'
  );
}
function trList() {
  var G = S.seg,
    cn = CLID(G.trC || ''),
    s = G.trS || '',
    cs = cn && s ? cn + '-' + s : '';
  var card2 = function (h, A) {
    return (
      '<p class="faint" style="margin:6px 2px 10px">' +
      h +
      ' · ' +
      A.length +
      ' teacher' +
      (A.length === 1 ? '' : 's') +
      '</p><div class="card">' +
      (A.length
        ? A.map(function (x) {
            return tRow(x, cs);
          }).join('')
        : '<div class="empty">No teachers yet.</div>') +
      '</div>'
    );
  };
  if (!cn) return card2('All teaching staff', TCH);
  var lvA = TCH.filter(function (x) {
    return x.lv === tLv(cn);
  });
  if (!cs) return card2('Teachers for ' + LV[tLv(cn)][1], lvA);
  var mine = lvA
      .filter(function (x) {
        return x.ct === cs || x.cls === cs;
      })
      .sort(function (a, b) {
        return (b.ct === cs) - (a.ct === cs);
      }),
    rest = lvA.filter(function (x) {
      return mine.indexOf(x) < 0;
    });
  return card2('Class ' + cs, mine) + card2('Other teachers for ' + LV[tLv(cn)][1], rest);
}
/* Credentials screen, shown after a teacher or non-teaching staff account is created */
var NS_DEPT = [
    'Administration',
    'Accounts',
    'Library',
    'Science',
    'Transport',
    'Security',
    'Housekeeping',
  ],
  CR_SEQ = { t: 201, s: 301 };
/* Existing staff get usernames below the new-account serials: teachers sch0001t0101…, non-teaching sch0001s0201… */
TCH.forEach(function (x, j) {
  x.u = 'sch0001t' + String(101 + j).padStart(4, '0');
});
NON.forEach(function (x, j) {
  x.u = 'sch0001s' + String(201 + j).padStart(4, '0');
});
P.link =
  '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>';
P.mail = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>';
P.dots =
  '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>';
P.chatp =
  '<path d="M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a3.5 3.5 0 0 1-1.8-1.8l.8-1-1-2z"/>';
/* Department for Add Non-Teaching Staff: single-select dropdown. "Other" adds a new department (and its role, "<name> staff") and selects it.
   The button keeps id nsD and carries the choice in its value, so addNs and nsSave read it like the old select. */
function nsDeptDD() {
  var v = S.seg.nsD || '',
    tk =
      '<svg class="i s" viewBox="0 0 24 24" aria-hidden="true" style="margin-left:auto"><path d="M5 12l5 5L20 7"/></svg>';
  return (
    '<div class="dd" id="nsDBox"><button type="button" class="in ddb" id="nsD" value="' +
    esc(v) +
    '" data-nsdd aria-haspopup="listbox" aria-expanded="false" style="margin:0"><span id="nsDTxt">' +
    (v ? esc(v) : 'Select Non-Teaching Staff') +
    '</span><svg class="i s ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
    '<div class="ddl msel" role="listbox" aria-label="Non-teaching staff department" hidden>' +
    NS_DEPT.map(function (d) {
      var on = d === v;
      return (
        '<button type="button" role="option" aria-selected="' +
        on +
        '" class="' +
        (on ? 'on' : '') +
        '" data-nsd="' +
        esc(d) +
        '">' +
        esc(d) +
        (on ? tk : '') +
        '</button>'
      );
    }).join('') +
    '<button type="button" class="othb" data-nso>' +
    ic('plus', 's') +
    'Other</button>' +
    '<div class="oth" hidden><input class="in" id="nsNew" type="text" maxlength="30" placeholder="New department, e.g. Canteen"><button type="button" class="bt" data-nsa>Add</button></div>' +
    '</div></div>'
  );
}
function nsDeptAdd() {
  var e = $('#nsNew'),
    v = e.value.trim().replace(/\s+/g, ' ');
  if (!v) {
    e.classList.add('err');
    e.focus();
    return toast('Enter the department name');
  }
  if (!/^[A-Za-z0-9 &()\/.+-]+$/.test(v)) {
    e.classList.add('err');
    e.focus();
    return toast('Use letters, numbers and spaces only');
  }
  var ex = NS_DEPT.filter(function (x) {
    return x.toLowerCase() === v.toLowerCase();
  })[0];
  if (!ex) {
    NS_DEPT.push(v);
    NGR.push([v, 0, v + ' staff']);
  }
  nsSave();
  S.seg.nsD = ex || v;
  render(true);
  toast(ex ? ex + ' is already in the list, selected' : v + ' added');
}
document.addEventListener('click', function (ev) {
  var t = ev.target;
  if (!t.closest) return;
  var b;
  if ((b = t.closest('[data-nsdd]'))) {
    var l = b.parentNode.querySelector('.ddl'),
      op = l.hidden;
    l.hidden = !op;
    b.setAttribute('aria-expanded', op);
    return;
  }
  if ((b = t.closest('[data-nsd]'))) {
    var v = b.dataset.nsd,
      btn = $('#nsD');
    S.seg.nsD = v;
    btn.value = v;
    $('#nsDTxt').textContent = v;
    btn.classList.remove('err');
    [].forEach.call(b.parentNode.querySelectorAll('[data-nsd]'), function (o) {
      var on = o === b;
      o.classList.toggle('on', on);
      o.setAttribute('aria-selected', on);
    });
    b.parentNode.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.focus();
    return;
  }
  if ((b = t.closest('[data-nso]'))) {
    b.parentNode.querySelector('.oth').hidden = false;
    $('#nsNew').focus();
    return;
  }
  if (t.closest('[data-nsa]')) return nsDeptAdd();
});
document.addEventListener('keydown', function (ev) {
  if (ev.target.id === 'nsNew' && ev.key === 'Enter') {
    ev.preventDefault();
    nsDeptAdd();
  }
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'nsNew') ev.target.classList.remove('err');
});
function nsSave() {
  ['nsN', 'nsG', 'nsD'].forEach(function (k) {
    var e = $('#' + k);
    if (e) S.seg[k] = e.value;
  });
}
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'nsN' || t.id === 'nsG' || t.id === 'nsD') {
    S.seg[t.id] = t.value;
    t.classList.remove('err');
  }
});
function credShow(c) {
  S.cred = c;
  S.stack.push('cred');
  render();
  return toast(c.role + ' account created');
}
/* New student / teacher / non-teaching staff: admin submits, request goes to Principal or VP, a "Request pending" screen is shown.
   The record is listed with a Pending tag (x.pend) until it is approved or rejected in Approvals. */
APIC.Admission = ['cap', '--c2'];
APIC.Holiday = ['cal', '--c4'];
function pendTag(x) {
  return x.pend === 'rej' ? st('no', 'Rejected') : st('wait', 'Pending');
}
/* Sends (or refreshes, if one is already pending) the approval request for a record. Returns the request ID. */
function reqSend(o) {
  o.rec.pend = 1;
  var ex = APPROVALS.find(function (r) {
    return r.rec === o.rec && r.status === 'pending';
  });
  if (ex) {
    Object.assign(ex, {
      type: o.type,
      scope: o.scope,
      cls: o.cls,
      detail: o.detail,
      date: nowAt(),
    });
    return ex.id;
  }
  var aid = 'APR-2611-' + String(400 + APPROVALS.length).padStart(4, '0');
  APPROVALS.unshift({
    id: aid,
    tag: o.tag,
    type: o.type,
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: o.scope,
    cls: o.cls,
    date: nowAt(),
    status: 'pending',
    detail: o.detail,
    docs: '—',
    rec: o.rec,
  });
  return aid;
}
function reqShow(o) {
  var aid = reqSend(o);
  S.req = {
    id: aid,
    n: o.n,
    role: o.role,
    g: o.g,
    info: o.info,
    again: o.again,
    fin: o.fin,
    finD: o.finD,
    rec: o.rec,
  };
  S.stack.push('reqpend');
  render();
  return toast('Request sent to Principal and Vice Principal');
}
V['reqpend'] = function () {
  var r = S.req;
  if (!r) {
    S.stack.pop();
    return V[curKey()] ? V[curKey()]() : V[S.role + '.' + S.tab]();
  }
  var a = APPROVALS.find(function (x) {
      return x.id === r.id;
    }) || { status: 'pending' },
    sm = {
      pending: ['wait', 'Pending'],
      approved: ['ok', 'Approved'],
      rejected: ['no', 'Rejected'],
    }[a.status];
  return {
    title: 'Add ' + r.again,
    body:
      '<div class="hero warn">' +
      ic('clock') +
      '</div><h1 class="gt">Request pending</h1><p class="gs">' +
      [esc(r.n), r.role, r.g].filter(Boolean).join(' · ') +
      '</p>' +
      (r.info ? '<p class="faint" style="margin:-10px 0 14px">' + esc(r.info) + '</p>' : '') +
      (r.rec && r.rec.u && r.rec.pw
        ? (function () {
            var cp = function (l, v, k) {
              return (
                '<div class="row"><div class="rm"><p style="margin:0 0 2px">' +
                l +
                '</p><h3 class="crv">' +
                esc(v) +
                '</h3></div><button class="lk" data-act="rqcp:' +
                k +
                '">Copy</button></div>'
              );
            };
            return (
              '<span class="lbl">Login details</span><div class="card">' +
              cp('Username', r.rec.u, 'u') +
              cp('Password', r.rec.pw, 'p') +
              '</div>' +
              '<div class="btns" style="margin:-4px 0 6px"><button class="bt ol" data-act="rqcp:all">' +
              ic('attach', 's') +
              'Copy login details</button></div>' +
              '<p class="note" style="margin-top:6px">Share these with ' +
              esc(r.n) +
              '. They can sign in once the request is approved.</p>'
            );
          })()
        : '') +
      sec('Request status') +
      kv({
        'Request ID': r.id,
        Submitted: a.date || '—',
        Approver: 'Principal or Vice Principal',
        Status: st(sm[0], sm[1]),
      }) +
      sec('Approval steps') +
      '<div class="card"><ol class="tl"><li class="done"><h3>Submitted by Kavita Joshi</h3><p>' +
      (a.date || '') +
      '</p></li>' +
      '<li class="now"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li>' +
      '<li><h3>' +
      (r.fin || (r.role === 'Student' ? 'Student added to class' : 'Login created')) +
      '</h3><p>' +
      (r.finD ||
        (r.role === 'Student'
          ? 'Shows as active in the class list'
          : 'Can sign in with the username and password above')) +
      '</p></li></ol></div>' +
      '<p class="note">' +
      esc(r.n) +
      ' is listed with a Pending tag until the request is approved.</p>' +
      '<div class="btns" style="margin-top:18px"><button class="bt" data-act="rqdone">Done</button></div><div style="text-align:center;margin-top:12px"><button class="lk" data-act="rqagain">Add another ' +
      r.again +
      '</button></div>',
  };
};
function credText(c) {
  return (
    BRAND.name +
    ' login for ' +
    c.n +
    ' (' +
    c.role +
    ')\nSchool: ' +
    SCHOOL.name +
    '\nUsername: ' +
    c.u +
    '\nPassword: ' +
    c.p
  );
}
function copyText(t, msg) {
  var done = function () {
      toast(msg);
    },
    fb = function () {
      var x = document.createElement('textarea');
      x.value = t;
      document.body.appendChild(x);
      x.select();
      try {
        document.execCommand('copy');
      } catch (_) {}
      x.remove();
      done();
    };
  try {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(t).then(done, fb);
      return;
    }
  } catch (_) {}
  fb();
}
V['cred'] = function () {
  var c = S.cred;
  if (!c) {
    S.stack.pop();
    return V[curKey()] ? V[curKey()]() : V[S.role + '.' + S.tab]();
  }
  var cp = function (l, v, k) {
    return (
      '<div class="row"><div class="rm"><p style="margin:0 0 2px">' +
      l +
      '</p><h3 class="crv">' +
      esc(v) +
      '</h3></div><button class="lk" data-act="crcp:' +
      k +
      '">Copy</button></div>'
    );
  };
  var lb = { Teacher: 'Teacher', Student: 'Student' }[c.role] || 'Staff';
  return {
    title: 'Add ' + lb,
    body:
      '<div class="hero ok">' +
      ic('tick') +
      '</div><h1 class="gt">Credentials created</h1><p class="gs">' +
      [esc(c.n), c.role, c.g].filter(Boolean).join(' · ') +
      '</p>' +
      (c.info ? '<p class="faint" style="margin:-10px 0 14px">' + esc(c.info) + '</p>' : '') +
      '<div class="card">' +
      cp('Username', c.u, 'u') +
      cp('Password', c.p, 'p') +
      '</div>' +
      '<span class="lbl" style="margin-top:6px">Share login details</span><div class="shr">' +
      [
        ['wa', 'chatp', 'WhatsApp'],
        ['link', 'link', 'Copy link'],
        ['sms', 'msg', 'SMS'],
        ['mail', 'mail', 'Email'],
        ['more', 'dots', 'More'],
      ]
        .map(function (x) {
          return (
            '<button data-act="crsh:' +
            x[0] +
            '"><span>' +
            ic(x[1], 's') +
            '</span>' +
            x[2] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<p class="note" style="margin-top:14px">Share these with ' +
      esc(c.n) +
      ' directly. The password is shown only once.</p>' +
      '<div class="btns" style="margin-top:18px"><button class="bt" data-act="crdone">Done</button></div><div style="text-align:center;margin-top:12px"><button class="lk" data-act="cragain" style="font-size:15.5px">Add another ' +
      lb +
      '</button></div>',
  };
};
V['staffreg'] = function (m) {
  var t = m === 't',
    cls = [];
  for (var c = 1; c <= 12; c++)
    SEC(c).forEach(function (s) {
      cls.push(c + '-' + s);
    });
  if (t) return { title: 'Add Teacher', body: trForm() };
  var G = S.seg,
    sel = function (id, ph, a, v) {
      return (
        '<select class="in" id="' +
        id +
        '"><option value=""' +
        (v ? '' : ' selected') +
        ' disabled hidden>' +
        ph +
        '</option>' +
        a
          .map(function (o) {
            return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>';
          })
          .join('') +
        '</select>'
      );
    };
  return {
    title: 'Add Non-Teaching Staff',
    body:
      '<div class="frm" style="display:flex;flex-direction:column;gap:14px">' +
      '<input class="in" id="nsN" type="text" placeholder="Staff Name" value="' +
      esc(G.nsN || '') +
      '">' +
      sel('nsG', 'Gender', ['Male', 'Female', 'Other', 'Prefer not to say'], G.nsG) +
      nsDeptDD() +
      '<button class="bt w" style="margin-top:4px" data-act="addNs">' +
      ic('plus', 's') +
      'Add Staff</button>' +
      '<button class="bt ol gh2' +
      (G.nsOpen ? ' op' : '') +
      '" style="margin:0;flex:none;justify-content:space-between;padding:14px 16px;font-size:15px" data-act="nsList" aria-expanded="' +
      !!G.nsOpen +
      '"><span style="display:flex;align-items:center;gap:8px">' +
      ic('list', 's') +
      'List of Non-Teaching Staff</span><span class="ch">' +
      ic('ch', 's') +
      '</span></button>' +
      '</div>' +
      (G.nsOpen ? nsList() : ''),
  };
};
function nsList() {
  var h =
    '<p class="faint" style="margin:6px 2px 10px">All non-teaching staff · ' + NON.length + '</p>';
  NGR.forEach(function (r, gi) {
    var A = NON.filter(function (x) {
      return x.gi === gi;
    });
    if (!A.length) return;
    h +=
      '<span class="lbl" style="margin:12px 2px 8px">' +
      NS_DEPT[gi] +
      ' · ' +
      A.length +
      '</span><div class="card">' +
      A.map(function (x) {
        return (
          '<button class="row" data-go="nsp:' +
          x.i +
          '"><span class="ava">' +
          ini(x.n) +
          '</span><div class="rm"><h3>' +
          esc(x.n) +
          '</h3><p>' +
          x.role +
          (x.g ? ' · ' + x.g : '') +
          '</p></div>' +
          (x.pend
            ? '<span class="rt">' + pendTag(x) + '</span>'
            : '<span class="rt ' +
              (x.p ? 'ok' : 'bad') +
              '">' +
              (x.p ? 'Present' : 'Absent') +
              '</span>') +
          '<span class="ch">' +
          ic('ch', 's') +
          '</span></button>'
        );
      }).join('') +
      '</div>';
  });
  return h;
}

V['edit'] = function () {
  return {
    title: 'Edit Aarav Bhoyar',
    sub: 'ADM/2021/0457, class 8-B',
    body:
      field('Full name', input('Aarav Bhoyar')) +
      field('Date of birth', input('2013-03-14', '', 'date', 'dob')) +
      '<div class="two">' +
      field('Class', select(['8'], '8')) +
      field('Section', select(['A', 'B', 'C'], 'B')) +
      '</div>' +
      field(
        'Reason for change',
        textarea('', 'e.g. Date of birth corrected as per birth certificate', 'reason'),
      ) +
      '<div class="flag info">' +
      ic('info', 's') +
      '<div>The old value, new value, your name and the time go to the audit log. The Principal can see every change.</div></div>',
    dock: '<div class="btns"><button class="bt" id="saveEdit" disabled data-act="toast:Changes saved to audit log|back">Save changes</button></div>',
  };
};

/* ============ Timetable (admin): one timetable per class and section, built from that class's subjects ============
   TT['class|section'] = {Mon:[{sb,t,r}, ... one per period], ...}. Periods come from the section's timing (Working days and
   timings), 45 minutes each, with a short break after period 3 and lunch after period 5. A teacher clash is checked
   against every other section's timetable by day and time. TTM[key] = {st:'draft'|'sent', apr:approval id}. */
var TT = {},
  TTM = {};
/* Period settings (school-wide, like School Timetable.html). TTCFG null = each section's own timing, 45 min periods,
   short break after period 3, lunch after period 5. TABS['teacher|Mon'] = 'a' absent | 'p' present (admin marks). */
var TTCFG = null,
  TABS = {};
function ttCfgSlots(st) {
  var C = TTCFG,
    a = tmM(st),
    o = [];
  for (var n = 0; n < C.n; n++) {
    var b =
      n > 0 && n === C.brA && C.brD > 0
        ? ['Short break', C.brD]
        : n > 0 && n === C.luA && C.luD > 0
          ? ['Lunch', C.luD]
          : null;
    if (b) a += b[1];
    o.push({ s: mTm(a), e: mTm(a + C.dur), brk: b ? b[0] : '', bs: b ? mTm(a - b[1]) : '' });
    a += C.dur;
  }
  return o;
}
function ttCfgDef() {
  var cs = ttSel();
  return {
    n: cs[0] == null ? 7 : ttSlots(cs[0], cs[1]).length || 7,
    dur: 45,
    start: '',
    brA: 3,
    brD: 20,
    luA: 5,
    luD: 30,
  };
}
function ttAbs(n, d) {
  return TABS[n + '|' + d] === 'a';
}
function ttStatT(n, d) {
  var v = TABS[n + '|' + d];
  return v === 'a' ? ['no', 'Absent'] : v === 'p' ? ['ok', 'Present'] : ['', 'Not marked'];
}
function ttFree(n, d, sl) {
  return sl.filter(function (q) {
    return !ttBusy(n, d, q.s, q.e, '');
  });
}
function ttToday() {
  return DAYS7[(new Date().getDay() + 6) % 7];
}
/* fill new empty periods of one timetable from the subjects it already uses, with a teacher free at that time */
function ttFill(key, from, to) {
  var q = key.split('|'),
    c = +q[0],
    s = q.slice(1).join('|'),
    T = TT[key],
    sl = ttSlots(c, s),
    subs = [];
  Object.keys(T).forEach(function (d) {
    T[d].forEach(function (x) {
      if (x && x.sb && subs.indexOf(x.sb) < 0) subs.push(x.sb);
    });
  });
  if (!subs.length) subs = subjFor(c, secStream(s) || undefined);
  if (!subs.length) return;
  Object.keys(T).forEach(function (d, di) {
    for (var i = from; i < to; i++) {
      if (T[d][i] && T[d][i].sb) continue;
      var sb = subs[(i + di * 2) % subs.length],
        pick = ttTeachers(sb).find(function (x) {
          return !ttBusy(x.n, d, sl[i].s, sl[i].e, key);
        });
      T[d][i] = { sb: sb, t: pick ? pick.n : '', r: ttRoom(c, s, sb) };
    }
  });
}
/* apply new period settings to every timetable; returns how many went back to draft */
function ttApply(cfg) {
  var old = {},
    nd = 0,
    ks = Object.keys(TT).filter(function (k) {
      var q = k.split('|'),
        c = +q[0];
      return CLS12.indexOf(c) > -1 && SEC(c).indexOf(q.slice(1).join('|')) > -1;
    });
  ks.forEach(function (k) {
    var q = k.split('|');
    old[k] = ttSlots(+q[0], q.slice(1).join('|')).length;
  });
  TTCFG = cfg;
  ks.forEach(function (k) {
    var q = k.split('|'),
      nn = ttSlots(+q[0], q.slice(1).join('|')).length;
    Object.keys(TT[k]).forEach(function (d) {
      TT[k][d] = TT[k][d].slice(0, nn);
    });
    if (nn > old[k]) ttFill(k, old[k], nn);
    if (TTM[k] && TTM[k].st === 'sent') {
      TTM[k] = { st: 'draft' };
      nd++;
    }
  });
  return nd;
}
function ttCfgRead() {
  var g = function (id) {
      var e = document.getElementById(id);
      return e ? e.value : '';
    },
    n = Math.round(+g('tcN')),
    du = Math.round(+g('tcD')),
    ba = Math.round(+g('tcBA') || 0),
    bd = Math.round(+g('tcBD') || 0),
    la = Math.round(+g('tcLA') || 0),
    ld = Math.round(+g('tcLD') || 0);
  if (!(n >= 1 && n <= 12)) return 'Periods per day must be between 1 and 12';
  if (!(du >= 10 && du <= 120)) return 'Minutes per period must be between 10 and 120';
  if (ba < 0 || la < 0 || bd < 0 || ld < 0) return 'Break values can’t be negative';
  if ((ba >= n && ba > 0) || (la >= n && la > 0))
    return 'A break must come after a period before the last one';
  if (ba && la && ba === la) return 'Short break and lunch can’t be after the same period';
  return { n: n, dur: du, start: g('tcS'), brA: ba, brD: bd, luA: la, luD: ld };
}
function ttKey(c, s) {
  return c + '|' + s;
}
function ttSel() {
  var G = S.seg;
  if (CLS12.indexOf(G.ttC) < 0) G.ttC = CLS12.indexOf(8) > -1 ? 8 : CLS12[0];
  if (G.ttC != null && SEC(G.ttC).indexOf(G.ttS) < 0) G.ttS = SEC(G.ttC)[0];
  return [G.ttC, G.ttS];
}
function ttDays() {
  return DAYS7.filter(function (d) {
    return SETUP.days[d];
  });
}
function tmM(v) {
  var q = v.split(':');
  return +q[0] * 60 + +q[1];
}
function mTm(m) {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function ttSlots(c, s) {
  var t = secTim(c, s).t;
  if (TTCFG) return ttCfgSlots(TTCFG.start || t.from);
  var a = tmM(t.from),
    e = tmM(t.to),
    o = [],
    n = 0;
  while (n < 10) {
    var b = n === 3 ? ['Short break', 20] : n === 5 ? ['Lunch', 30] : null;
    if (b) {
      if (a + b[1] + 45 > e) break;
      a += b[1];
    }
    if (a + 45 > e) break;
    o.push({ s: mTm(a), e: mTm(a + 45), brk: b ? b[0] : '', bs: b ? mTm(a - b[1]) : '' });
    a += 45;
    n++;
  }
  return o;
}
function tsubs(x) {
  return x.subs && x.subs.length
    ? x.subs
    : String(x.sub || '')
        .split(/\s*,\s*/)
        .filter(Boolean);
}
function ttTeachers(sb) {
  return TCH.filter(function (x) {
    return !x.pend && tsubs(x).indexOf(sb) > -1;
  });
}
function ttRoom(c, s, sb) {
  return /physical|yoga|sport/i.test(sb)
    ? 'Ground'
    : /science|physics|chemistry|biology|computer|coding|robotics|intelligence/i.test(sb)
      ? 'Lab 1'
      : secRoom(c, s);
}
function ttAb(sb) {
  return (
    {
      Mathematics: 'Maths',
      English: 'Eng',
      Science: 'Sci',
      'Social Science': 'SSt',
      'Physical education': 'PE',
      Computer: 'Comp',
      Marathi: 'Mar',
      Hindi: 'Hindi',
      Sanskrit: 'Skt',
      History: 'Hist',
      Geography: 'Geo',
      Physics: 'Phy',
      Chemistry: 'Chem',
      Biology: 'Bio',
      Accountancy: 'Acc',
      Economics: 'Eco',
      'Business Studies': 'BSt',
    }[sb] || (sb.length > 6 ? sb.slice(0, 5) + '.' : sb)
  );
}
/* the other section where a teacher already has a period at this time, or null */
function ttBusy(name, day, s0, e0, key) {
  if (!name) return null;
  var hit = null;
  Object.keys(TT).forEach(function (k) {
    if (hit || k === key) return;
    var q = k.split('|'),
      c = +q[0],
      s = q.slice(1).join('|');
    if (CLS12.indexOf(c) < 0 || SEC(c).indexOf(s) < 0) return;
    var sl = ttSlots(c, s);
    (TT[k][day] || []).forEach(function (x, i) {
      if (!hit && x && x.t === name && sl[i] && sl[i].s < e0 && s0 < sl[i].e)
        hit = CLN(c) + '-' + s + ' at ' + t12(sl[i].s);
    });
  });
  return hit;
}
function ttClash(c, s) {
  var key = ttKey(c, s),
    sl = ttSlots(c, s),
    o = [];
  if (!TT[key]) return o;
  Object.keys(TT[key]).forEach(function (d) {
    (TT[key][d] || []).forEach(function (x, i) {
      if (x && x.t && sl[i]) {
        var w = ttBusy(x.t, d, sl[i].s, sl[i].e, key);
        if (w) o.push({ d: d, i: i, t: x.t, w: w });
      }
    });
  });
  return o;
}
function ttStat(key) {
  if (!TT[key]) return ['', 'Not created yet'];
  var m = TTM[key] || {},
    a =
      m.st === 'sent' &&
      APPROVALS.find(function (x) {
        return x.id === m.apr;
      });
  if (!a) return ['wait', 'Draft, not submitted'];
  return a.status === 'pending'
    ? ['info', 'Waiting for approval']
    : a.status === 'approved'
      ? ['ok', 'Approved and published']
      : ['no', 'Rejected' + (a.comment ? ': ' + a.comment : '')];
}
/* spread the chosen subjects over the week; pick each subject's teacher, avoiding teachers busy in another section */
function ttGen(c, s, subs) {
  var key = ttKey(c, s),
    sl = ttSlots(c, s),
    days = ttDays(),
    T = {};
  days.forEach(function (d, di) {
    T[d] = sl.map(function (q, i) {
      var sb = subs[(i + di * 2) % subs.length],
        def = subjTeacher(c, sb, 0),
        cand = (def && !def.pend && TCH.indexOf(def) > -1 ? [def] : []).concat(
          ttTeachers(sb).filter(function (x) {
            return x !== def;
          }),
        ),
        pick =
          cand.find(function (x) {
            return !ttBusy(x.n, d, q.s, q.e, key);
          }) || cand[0];
      return { sb: sb, t: pick ? pick.n : '', r: ttRoom(c, s, sb) };
    });
  });
  TT[key] = T;
  TTM[key] = { st: 'draft' };
}
/* Admin Timetable tab = School Timetable.html exactly as given (period settings, class timetable,
   teacher availability, substitutes, plus its Teacher and Student tabs). The file is stored base64 below and shown
   in a frame; it keeps its own data in localStorage (school_tt_v3). The older class-section timetable is admin.timetable.old. */
var TTSRC =
  'PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIj48aGVhZD48bWV0YSBjaGFyc2V0PSJ1dGYtOCI+CjxtZXRhIG5hbWU9InZpZXdwb3J0IiBjb250ZW50PSJ3aWR0aD1kZXZpY2Utd2lkdGgsIGluaXRpYWwtc2NhbGU9MSwgdmlld3BvcnQtZml0PWNvdmVyIj4KPHRpdGxlPlNjaG9vbCBUaW1ldGFibGU8L3RpdGxlPgo8bGluayBocmVmPSJodHRwczovL2ZvbnRzLmdvb2dsZWFwaXMuY29tL2NzczI/ZmFtaWx5PUJyaWNvbGFnZStHcm90ZXNxdWU6d2dodEA0MDA7NjAwOzgwMCZkaXNwbGF5PXN3YXAiIHJlbD0ic3R5bGVzaGVldCI+CjxzdHlsZT4KOnJvb3R7LS1iZzojZWVmMmY2Oy0tY2FyZDojZmZmOy0taW5rOiMxNzI2M2M7LS1tdXRlOiM1YjZiODA7LS1saW5lOiNkNWRkZTc7LS1hY2M6IzE3MjYzYzstLWFjY1Q6I2ZmZjstLW5vdzojZjJhOTAwOy0tYmFkOiNjMDM5MmI7LS1vazojMWY4YTViO2JveC1zaXppbmc6Ym9yZGVyLWJveDtwYWRkaW5nLXRvcDplbnYoc2FmZS1hcmVhLWluc2V0LXRvcCwwcHgpO3BhZGRpbmctYm90dG9tOmVudihzYWZlLWFyZWEtaW5zZXQtYm90dG9tLDBweCl9CkBtZWRpYSAocHJlZmVycy1jb2xvci1zY2hlbWU6ZGFyayl7OnJvb3Q6bm90KFtkYXRhLXRoZW1lPSJsaWdodCJdKXstLWJnOiMwZjE4MjQ7LS1jYXJkOiMxODI0MzU7LS1pbms6I2U4ZWVmNjstLW11dGU6IzkzYTNiODstLWxpbmU6IzJhM2E1MDstLWFjYzojZThlZWY2Oy0tYWNjVDojMGYxODI0Oy0tYmFkOiNmZjdiNmI7LS1vazojNGZkMWEwfX0KOnJvb3RbZGF0YS10aGVtZT0iZGFyayJdey0tYmc6IzBmMTgyNDstLWNhcmQ6IzE4MjQzNTstLWluazojZThlZWY2Oy0tbXV0ZTojOTNhM2I4Oy0tbGluZTojMmEzYTUwOy0tYWNjOiNlOGVlZjY7LS1hY2NUOiMwZjE4MjQ7LS1iYWQ6I2ZmN2I2YjstLW9rOiM0ZmQxYTB9Cip7Ym94LXNpemluZzpib3JkZXItYm94fWh0bWx7c2Nyb2xsLXBhZGRpbmctdG9wOmVudihzYWZlLWFyZWEtaW5zZXQtdG9wLDBweCl9CmJvZHl7bWFyZ2luOjA7YmFja2dyb3VuZDp2YXIoLS1iZyk7Y29sb3I6dmFyKC0taW5rKTtmb250OjE1cHgvMS40NSAiQnJpY29sYWdlIEdyb3Rlc3F1ZSIsc3lzdGVtLXVpLHNhbnMtc2VyaWZ9Cm1haW57bWF4LXdpZHRoOjExMDBweDttYXJnaW46MCBhdXRvO3BhZGRpbmc6MTZweH0KaDF7Zm9udC1zaXplOjI2cHg7Zm9udC13ZWlnaHQ6ODAwO21hcmdpbjo0cHggMCAxMnB4O2xldHRlci1zcGFjaW5nOi0uMDJlbX0KaDJ7Zm9udC1zaXplOjE3cHg7bWFyZ2luOjAgMCAxMHB4fQpuYXZ7ZGlzcGxheTpmbGV4O2dhcDo2cHg7bWFyZ2luLWJvdHRvbToxNnB4O2ZsZXgtd3JhcDp3cmFwfQpuYXYgYnV0dG9uLC5idG57Zm9udDppbmhlcml0O2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7YmFja2dyb3VuZDp2YXIoLS1jYXJkKTtjb2xvcjp2YXIoLS1pbmspO3BhZGRpbmc6OHB4IDE2cHg7Ym9yZGVyLXJhZGl1czo4cHg7Y3Vyc29yOnBvaW50ZXJ9Cm5hdiBidXR0b25bYXJpYS1zZWxlY3RlZD0idHJ1ZSJdLC5idG4ucHtiYWNrZ3JvdW5kOnZhcigtLWFjYyk7Y29sb3I6dmFyKC0tYWNjVCk7Ym9yZGVyLWNvbG9yOnZhcigtLWFjYyk7Zm9udC13ZWlnaHQ6NjAwfQouY2FyZHtiYWNrZ3JvdW5kOnZhcigtLWNhcmQpO2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6MTRweDttYXJnaW4tYm90dG9tOjE0cHh9Ci5yb3d7ZGlzcGxheTpmbGV4O2dhcDoxMHB4O2ZsZXgtd3JhcDp3cmFwO2FsaWduLWl0ZW1zOmVuZH0KbGFiZWx7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtmb250LXNpemU6MTJweDtjb2xvcjp2YXIoLS1tdXRlKTtnYXA6M3B4fQpzZWxlY3QsaW5wdXR7Zm9udDppbmhlcml0O3BhZGRpbmc6N3B4IDlweDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO2JvcmRlci1yYWRpdXM6N3B4O2JhY2tncm91bmQ6dmFyKC0tYmcpO2NvbG9yOnZhcigtLWluayl9Ci53cmFwe292ZXJmbG93LXg6YXV0b30KdGFibGV7Ym9yZGVyLWNvbGxhcHNlOmNvbGxhcHNlO3dpZHRoOjEwMCU7bWluLXdpZHRoOjY0MHB4fQp0aCx0ZHtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO3BhZGRpbmc6NnB4O3RleHQtYWxpZ246Y2VudGVyO2ZvbnQtc2l6ZToxM3B4O2hlaWdodDo1MnB4fQp0aHtiYWNrZ3JvdW5kOnZhcigtLWJnKTtmb250LXdlaWdodDo2MDB9dGggc21hbGx7ZGlzcGxheTpibG9jaztjb2xvcjp2YXIoLS1tdXRlKTtmb250LXdlaWdodDo0MDB9CnRkLmN7Y3Vyc29yOnBvaW50ZXJ9dGQuYzpob3ZlcntvdXRsaW5lOjJweCBzb2xpZCB2YXIoLS1hY2MpO291dGxpbmUtb2Zmc2V0Oi0ycHh9CnRkIGJ7ZGlzcGxheTpibG9jaztmb250LXNpemU6MTNweH10ZCBzcGFue2NvbG9yOnZhcigtLW11dGUpO2ZvbnQtc2l6ZToxMnB4fQp0ZC5zdWJ7YmFja2dyb3VuZDpjb2xvci1taXgoaW4gc3JnYix2YXIoLS1ub3cpIDE0JSx0cmFuc3BhcmVudCl9CnRkLm5vd3tib3gtc2hhZG93Omluc2V0IDAgMCAwIDNweCB2YXIoLS1ub3cpfQouZW1wdHl7Y29sb3I6dmFyKC0tbXV0ZSl9Ci5ub3dib3h7Ym9yZGVyLWxlZnQ6NnB4IHNvbGlkIHZhcigtLW5vdyk7Zm9udC1zaXplOjE3cHh9Ci5tc2d7bWFyZ2luLXRvcDo4cHg7Zm9udC1zaXplOjEzcHh9Lm1zZy5iYWR7Y29sb3I6dmFyKC0tYmFkKX0ubXNnLm9re2NvbG9yOnZhcigtLW9rKX0KZGlhbG9ne2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7Ym9yZGVyLXJhZGl1czoxMnB4O2JhY2tncm91bmQ6dmFyKC0tY2FyZCk7Y29sb3I6dmFyKC0taW5rKTtwYWRkaW5nOjE4cHg7d2lkdGg6bWluKDkydncsMzYwcHgpfQpkaWFsb2c6OmJhY2tkcm9we2JhY2tncm91bmQ6IzAwMDh9Ci5sZWdlbmR7Zm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0tbXV0ZSk7bWFyZ2luLXRvcDo4cHh9CgovKiB0aW1lIHBpY2tlciwgc2FtZSBzY3JvbGwtd2hlZWwgc3R5bGUgYXMgdGhlIGFwcCdzIFdvcmtpbmcgZGF5cyBhbmQgdGltaW5ncyAqLwoudGJ0bntmb250OmluaGVyaXQ7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjtnYXA6MTBweDttaW4td2lkdGg6MTI0cHg7cGFkZGluZzo3cHggOXB4O2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7Ym9yZGVyLXJhZGl1czo3cHg7YmFja2dyb3VuZDp2YXIoLS1iZyk7Y29sb3I6dmFyKC0taW5rKTtjdXJzb3I6cG9pbnRlcjt0ZXh0LWFsaWduOmxlZnQ7Zm9udC13ZWlnaHQ6NjAwfQoudGJ0biBzdmd7Y29sb3I6dmFyKC0tbXV0ZSk7ZmxleDpub25lfQojdHBve3Bvc2l0aW9uOmZpeGVkO2luc2V0OjA7ei1pbmRleDo1MDtiYWNrZ3JvdW5kOnJnYmEoOCwxMiwyMCwuNSk7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO3BhZGRpbmc6MTZweH0KI3RwbyAucHB7d2lkdGg6MzIwcHg7bWF4LXdpZHRoOjEwMCU7YmFja2dyb3VuZDp2YXIoLS1jYXJkKTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO2JvcmRlci1yYWRpdXM6MTRweDtib3gtc2hhZG93OjAgMTZweCA0MHB4IHJnYmEoMCwwLDAsLjM1KTtwYWRkaW5nOjEycHh9CiN0cG8gLnR2e3RleHQtYWxpZ246Y2VudGVyO2ZvbnQtc2l6ZToyOHB4O2ZvbnQtd2VpZ2h0OjgwMDtsZXR0ZXItc3BhY2luZzouNXB4O21hcmdpbjoycHggMCAxMHB4fQojdHBvIC5sYntkaXNwbGF5OmZsZXg7Z2FwOjZweH0jdHBvIC5sYiBzcGFue2ZsZXg6MTt0ZXh0LWFsaWduOmNlbnRlcjtmb250LXNpemU6MTEuNXB4O2ZvbnQtd2VpZ2h0OjcwMDtsZXR0ZXItc3BhY2luZzouMDdlbTt0ZXh0LXRyYW5zZm9ybTp1cHBlcmNhc2U7Y29sb3I6dmFyKC0tbXV0ZSl9Ci53aGx7cG9zaXRpb246cmVsYXRpdmU7ZGlzcGxheTpmbGV4O2dhcDo2cHg7aGVpZ2h0OjIwMHB4O21hcmdpbjo0cHggMCA2cHh9Ci53aGw6OmJlZm9yZXtjb250ZW50OiIiO3Bvc2l0aW9uOmFic29sdXRlO2xlZnQ6MDtyaWdodDowO3RvcDo4MHB4O2hlaWdodDo0MHB4O2JvcmRlci1yYWRpdXM6MTBweDtiYWNrZ3JvdW5kOmNvbG9yLW1peChpbiBzcmdiLHZhcigtLWFjYykgMTIlLHRyYW5zcGFyZW50KTtib3JkZXI6MXB4IHNvbGlkIGNvbG9yLW1peChpbiBzcmdiLHZhcigtLWFjYykgNDAlLHRyYW5zcGFyZW50KTtwb2ludGVyLWV2ZW50czpub25lfQoud2hsOjphZnRlcntjb250ZW50OiIiO3Bvc2l0aW9uOmFic29sdXRlO2luc2V0OjA7cG9pbnRlci1ldmVudHM6bm9uZTt6LWluZGV4OjI7YmFja2dyb3VuZDpsaW5lYXItZ3JhZGllbnQodmFyKC0tY2FyZCksY29sb3ItbWl4KGluIHNyZ2IsdmFyKC0tY2FyZCkgMCUsdHJhbnNwYXJlbnQpIDM4JSxjb2xvci1taXgoaW4gc3JnYix2YXIoLS1jYXJkKSAwJSx0cmFuc3BhcmVudCkgNjIlLHZhcigtLWNhcmQpKX0KLndje2ZsZXg6MTtvdmVyZmxvdy15OmF1dG87c2Nyb2xsLXNuYXAtdHlwZTp5IG1hbmRhdG9yeTtzY3JvbGxiYXItd2lkdGg6bm9uZTtvdmVyc2Nyb2xsLWJlaGF2aW9yOmNvbnRhaW47cG9zaXRpb246cmVsYXRpdmU7ei1pbmRleDoxO291dGxpbmU6bm9uZTtib3JkZXItcmFkaXVzOjEwcHg7dG91Y2gtYWN0aW9uOnBhbi15fQoud2M6Oi13ZWJraXQtc2Nyb2xsYmFye2Rpc3BsYXk6bm9uZX0ud2M6Zm9jdXMtdmlzaWJsZXtib3gtc2hhZG93Omluc2V0IDAgMCAwIDJweCB2YXIoLS1hY2MpfQoud2MgaXtkaXNwbGF5OmJsb2NrO2hlaWdodDo4MHB4fQoud2MgYnV0dG9ue2Rpc3BsYXk6YmxvY2s7d2lkdGg6MTAwJTtoZWlnaHQ6NDBweDtib3JkZXI6MDtiYWNrZ3JvdW5kOm5vbmU7Zm9udDppbmhlcml0O3Njcm9sbC1zbmFwLWFsaWduOmNlbnRlcjtmb250LXNpemU6MTlweDtmb250LXdlaWdodDo2MDA7Y29sb3I6dmFyKC0tbXV0ZSk7dGV4dC1hbGlnbjpjZW50ZXI7Zm9udC12YXJpYW50LW51bWVyaWM6dGFidWxhci1udW1zO2N1cnNvcjpwb2ludGVyO3RyYW5zaXRpb246Y29sb3IgLjEycyxmb250LXNpemUgLjEyc30KLndjIGJ1dHRvbi5vbntjb2xvcjp2YXIoLS1pbmspO2ZvbnQtc2l6ZToyM3B4O2ZvbnQtd2VpZ2h0OjcwMH0KI3RwbyAuYmJ7ZGlzcGxheTpmbGV4O2dhcDo4cHg7bWFyZ2luLXRvcDo4cHh9I3RwbyAuYmIgLmJ0bntmbGV4OjE7cGFkZGluZzoxMHB4fQo8L3N0eWxlPjwvaGVhZD48Ym9keT48bWFpbj4KPGgxPlNjaG9vbCBUaW1ldGFibGU8L2gxPgo8bmF2IGlkPSJ0YWJzIiByb2xlPSJ0YWJsaXN0Ij48L25hdj4KPGRpdiBpZD0icGFnZSI+PC9kaXY+CjxkaWFsb2cgaWQ9ImRsZyI+PGZvcm0gbWV0aG9kPSJkaWFsb2ciIG9uc3VibWl0PSJyZXR1cm4gZmFsc2UiPjxoMiBpZD0iZHQiPjwvaDI+CjxsYWJlbD5UZWFjaGVyPHNlbGVjdCBpZD0iZHNlbCIgc3R5bGU9IndpZHRoOjEwMCUiPjwvc2VsZWN0PjwvbGFiZWw+CjxkaXYgY2xhc3M9Im1zZyBiYWQiIGlkPSJkbXNnIj48L2Rpdj4KPGRpdiBjbGFzcz0icm93IiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48YnV0dG9uIGNsYXNzPSJidG4gcCIgaWQ9ImRzYXZlIj5TYXZlIHNsb3Q8L2J1dHRvbj48YnV0dG9uIGNsYXNzPSJidG4iIGlkPSJkY2xyIj5DbGVhciBzbG90PC9idXR0b24+PGJ1dHRvbiBjbGFzcz0iYnRuIiBpZD0iZGNhbiI+Q2FuY2VsPC9idXR0b24+PC9kaXY+PC9mb3JtPjwvZGlhbG9nPgo8L21haW4+CjxzY3JpcHQ+CnZhciBEQVlTPVsiTW9uIiwiVHVlIiwiV2VkIiwiVGh1IiwiRnJpIiwiU2F0Il07CnZhciBLRVk9InNjaG9vbF90dF92MyI7CnZhciBTPWxvYWQoKXx8c2VlZCgpO2lmKFMuY2ZnLmJyQT09bnVsbCl7Uy5jZmcuYnJBPTQ7Uy5jZmcuYnJEPTMwfQp2YXIgdWk9e3RhYjoiYWRtaW4iLGNsczoiMSIsdGNoOiJ0MSIsc2ltT246ZmFsc2Usc2ltRGF5OjAsc2ltVGltZToiMDk6MTAiLGFkRGF5Ok1hdGgubWluKChuZXcgRGF0ZSgpLmdldERheSgpKzYpJTcsNSl9OwpmdW5jdGlvbiBzZWVkKCl7CiAgdmFyIFQ9W1siTXJzLiBTaGFybWEiLCJNYXRocyJdLFsiTXIuIFBhdGlsIiwiU2NpZW5jZSJdLFsiTXMuIERlc2htdWtoIiwiRW5nbGlzaCJdLFsiTXIuIEtoYW4iLCJIaW5kaSJdLFsiTXJzLiBKb3NoaSIsIlNvY2lhbCBTdHVkaWVzIl0sWyJNci4gS3Vsa2FybmkiLCJNYXJhdGhpIl0sWyJNcy4gSXllciIsIkNvbXB1dGVyIl0sWyJNci4gVmVybWEiLCJNYXRocyJdLFsiTXJzLiBHdXB0YSIsIlNjaWVuY2UiXSxbIk1yLiBOYWlyIiwiRW5nbGlzaCJdLFsiTXMuIEJob3NhbGUiLCJBcnQiXSxbIk1yLiBSYW8iLCJTcG9ydHMiXV0ubWFwKGZ1bmN0aW9uKHgsaSl7cmV0dXJuIHtpZDoidCIrKGkrMSksbmFtZTp4WzBdLHN1Yjp4WzFdfX0pOwogIHZhciBDPVsiMSIsIjIiLCIzIiwiNCIsIjUiLCI2IiwiNyIsIjgiLCI5IiwiMTAiXSx0dD17fTsKICBDLmZvckVhY2goZnVuY3Rpb24oYyxjaSl7Zm9yKHZhciBkPTA7ZDw2O2QrKylmb3IodmFyIHA9MDtwPDc7cCsrKXt0dFtjKyJ8IitkKyJ8IitwXT1UWyhwK2QrY2kpJTEyXS5pZH19KTsKICByZXR1cm4ge2NmZzp7cGVyaW9kczo3LGR1cjo0NSxzdGFydDoiMDg6MDAifSx0ZWFjaGVyczpULGNsYXNzZXM6Qyx0dDp0dH07Cn0KZnVuY3Rpb24gbG9hZCgpe3RyeXt2YXIgdj1sb2NhbFN0b3JhZ2UuZ2V0SXRlbShLRVkpO3JldHVybiB2P0pTT04ucGFyc2Uodik6bnVsbH1jYXRjaChlKXtyZXR1cm4gbnVsbH19CmZ1bmN0aW9uIHNhdmUoKXt0cnl7bG9jYWxTdG9yYWdlLnNldEl0ZW0oS0VZLEpTT04uc3RyaW5naWZ5KFMpKX1jYXRjaChlKXt9fQpmdW5jdGlvbiB0T2JqKGlkKXtyZXR1cm4gUy50ZWFjaGVycy5maWx0ZXIoZnVuY3Rpb24odCl7cmV0dXJuIHQuaWQ9PWlkfSlbMF19CmZ1bmN0aW9uIGlzQWJzKHQsZCl7cmV0dXJuIHN0YXQodCxkKT09ImFic2VudCJ9CmZ1bmN0aW9uIGF1dG9GaWxsKGZyb20sdG8pe1MuY2xhc3Nlcy5mb3JFYWNoKGZ1bmN0aW9uKGMsY2kpe2Zvcih2YXIgZD0wO2Q8NjtkKyspZm9yKHZhciBwPWZyb207cDx0bztwKyspe3ZhciBrPWMrInwiK2QrInwiK3A7aWYoUy50dFtrXSljb250aW51ZTtmb3IodmFyIGo9MDtqPFMudGVhY2hlcnMubGVuZ3RoO2orKyl7dmFyIHQ9Uy50ZWFjaGVyc1socCtkK2NpK2opJVMudGVhY2hlcnMubGVuZ3RoXTtpZighYnVzeSh0LmlkLGQscCxjKSl7Uy50dFtrXT10LmlkO2JyZWFrfX19fSl9CmZ1bmN0aW9uIHN0YXQodCxkKXsKIGlmKFMuYWJzJiZTLmFic1t0KyJ8IitkXSlyZXR1cm4gImFic2VudCI7CiBpZigoUy5wcmUmJlMucHJlW3QrInwiK2RdKXx8KFMuY2hrJiZTLmNoa1t0KyJ8IitkXSkpcmV0dXJuICJwcmVzZW50IjsKIHZhciBuPW5vd0luZm8oKTsKIGlmKGQ8PTUmJmQ9PW4uZCYmbi5tPm1pbnMoUy5jZmcuc3RhcnQpKzE1KXJldHVybiAiYWJzZW50IjsKIHJldHVybiAicGVuZGluZyI7Cn0KZnVuY3Rpb24gc3RhdHVzTGFiZWwodCxkKXt2YXIgcz1zdGF0KHQsZCksaz10KyJ8IitkOwogaWYocz09InByZXNlbnQiKXJldHVybiAiUHJlc2VudCIrKFMuY2hrJiZTLmNoa1trXT8iIMK3IGNoZWNrZWQgaW4gIitTLmNoa1trXToiIChzZXQgYnkgYWRtaW4pIik7CiBpZihzPT0iYWJzZW50IilyZXR1cm4gKFMuYWJzJiZTLmFic1trXSk/IkFic2VudCAoc2V0IGJ5IGFkbWluKSI6IkFic2VudCDCtyBubyBjaGVjay1pbiI7CiByZXR1cm4gIk5vdCBpbiB5ZXQiO30KZnVuY3Rpb24gbWlucyhzKXt2YXIgYT1zLnNwbGl0KCI6Iik7cmV0dXJuICthWzBdKjYwKyArYVsxXX0KZnVuY3Rpb24gZm10KG0pe209TWF0aC5yb3VuZChtKTt2YXIgaD1NYXRoLmZsb29yKG0vNjApJTI0LG1tPW0lNjA7cmV0dXJuIChoPDEwPyIwIjoiIikraCsiOiIrKG1tPDEwPyIwIjoiIikrbW19CmZ1bmN0aW9uIHBTdGFydChwKXtyZXR1cm4gbWlucyhTLmNmZy5zdGFydCkrcCpTLmNmZy5kdXIrKFMuY2ZnLmJyQT4wJiZwPj1TLmNmZy5ickE/Uy5jZmcuYnJEOjApfQpmdW5jdGlvbiBidXN5KHRpZCxkLHAsZXhjZXB0Q2xzKXsgLy8gY2xhc3Mgd2hlcmUgdGVhY2hlciBpcyBhbHJlYWR5IGJvb2tlZAogIGZvcih2YXIgaT0wO2k8Uy5jbGFzc2VzLmxlbmd0aDtpKyspe3ZhciBjPVMuY2xhc3Nlc1tpXTtpZihjIT1leGNlcHRDbHMmJlMudHRbYysifCIrZCsifCIrcF09PXRpZClyZXR1cm4gY31yZXR1cm4gbnVsbH0KZnVuY3Rpb24gbm93SW5mbygpewogIHZhciBkLG07CiAgaWYodWkuc2ltT24pe2Q9dWkuc2ltRGF5O209bWlucyh1aS5zaW1UaW1lKX1lbHNle3ZhciBuPW5ldyBEYXRlKCk7ZD0obi5nZXREYXkoKSs2KSU3O209bi5nZXRIb3VycygpKjYwK24uZ2V0TWludXRlcygpfQogIHZhciBwPS0xO2Zvcih2YXIgaT0wO2k8Uy5jZmcucGVyaW9kcztpKyspe2lmKG0+PXBTdGFydChpKSYmbTxwU3RhcnQoaSkrUy5jZmcuZHVyKXtwPWk7YnJlYWt9fQogIGlmKGQ+NSlwPS0xOwogIHZhciBicj1kPD01JiZTLmNmZy5ickE+MCYmUy5jZmcuYnJBPFMuY2ZnLnBlcmlvZHMmJm0+PXBTdGFydChTLmNmZy5ickEtMSkrUy5jZmcuZHVyJiZtPHBTdGFydChTLmNmZy5ickEpO3JldHVybiB7ZDpkLHA6cCxtOm0sYnI6YnJ9Owp9CmZ1bmN0aW9uIGdyaWQoY2VsbEZuLGNscyxub3dDZWxsKXsKICB2YXIgaD0nPGRpdiBjbGFzcz0id3JhcCI+PHRhYmxlPjx0cj48dGg+PC90aD4nK0RBWVMubWFwKGZ1bmN0aW9uKHgpe3JldHVybiAiPHRoPiIreCsiPC90aD4ifSkuam9pbigiIikrIjwvdHI+IjsKICBmb3IodmFyIHA9MDtwPFMuY2ZnLnBlcmlvZHM7cCsrKXsKICAgIGgrPSc8dHI+PHRoPlAnKyhwKzEpKyc8c21hbGw+JytmbXQocFN0YXJ0KHApKSsn4oCTJytmbXQocFN0YXJ0KHApK1MuY2ZnLmR1cikrJzwvc21hbGw+PC90aD4nOwogICAgZm9yKHZhciBkPTA7ZDw2O2QrKyl7dmFyIHI9Y2VsbEZuKGQscCk7dmFyIGlzTm93PW5vd0NlbGwmJm5vd0NlbGwuZD09ZCYmbm93Q2VsbC5wPT1wOwogICAgICBoKz0nPHRkIGNsYXNzPSInKyhyLmNsc3x8IiIpKyhpc05vdz8iIG5vdyI6IiIpKyciICcrKHIuYXR0cnx8IiIpKyc+JytyLmh0bWwrJzwvdGQ+J30KICAgIGgrPSc8L3RyPic7aWYoUy5jZmcuYnJBPjAmJnA9PVMuY2ZnLmJyQS0xJiZwPFMuY2ZnLnBlcmlvZHMtMSl7dmFyIGJzPXBTdGFydChwKStTLmNmZy5kdXI7aCs9Jzx0cj48dGggc3R5bGU9ImhlaWdodDozMnB4Ij5CcmVhazxzbWFsbD4nK2ZtdChicykrJ+KAkycrZm10KGJzK1MuY2ZnLmJyRCkrJzwvc21hbGw+PC90aD48dGQgY29sc3Bhbj0iNiIgc3R5bGU9ImhlaWdodDozMnB4O2JhY2tncm91bmQ6dmFyKC0tYmcpO2NvbG9yOnZhcigtLW11dGUpIj5CcmVhayDCtyAnK1MuY2ZnLmJyRCsnIG1pbjwvdGQ+PC90cj4nfX0KICByZXR1cm4gaCsnPC90YWJsZT48L2Rpdj4nOwp9CmZ1bmN0aW9uIG9wdHMoYXJyLHNlbCl7cmV0dXJuIGFyci5tYXAoZnVuY3Rpb24obyl7cmV0dXJuICc8b3B0aW9uIHZhbHVlPSInK29bMF0rJyInKyhvWzBdPT1zZWw/IiBzZWxlY3RlZCI6IiIpKyc+JytvWzFdKyc8L29wdGlvbj4nfSkuam9pbigiIil9CmZ1bmN0aW9uIHJlbmRlcigpewogIHZhciB0YWJzPVtbImFkbWluIiwiQWRtaW4iXSxbInRlYWNoZXIiLCJUZWFjaGVyIl0sWyJzdHVkZW50IiwiU3R1ZGVudCJdXTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgidGFicyIpLmlubmVySFRNTD10YWJzLm1hcChmdW5jdGlvbih0KXtyZXR1cm4gJzxidXR0b24gcm9sZT0idGFiIiBhcmlhLXNlbGVjdGVkPSInKyh1aS50YWI9PXRbMF0pKyciIGRhdGEtdGFiPSInK3RbMF0rJyI+Jyt0WzFdKyc8L2J1dHRvbj4nfSkuam9pbigiIik7CiAgdmFyIGVsPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJwYWdlIik7CiAgZWwuaW5uZXJIVE1MPXVpLnRhYj09ImFkbWluIj9hZG1pbigpOnVpLnRhYj09InRlYWNoZXIiP3RlYWNoZXIoKTpzdHVkZW50KCk7Cn0KZnVuY3Rpb24gYWRtaW4oKXsKICB2YXIgY2ZnPVMuY2ZnOwogIHZhciBoPSc8ZGl2IGNsYXNzPSJjYXJkIj48aDI+UGVyaW9kIHNldHRpbmdzPC9oMj48ZGl2IGNsYXNzPSJyb3ciPicrCiAgJzxsYWJlbD5QZXJpb2RzIHBlciBkYXk8aW5wdXQgdHlwZT0ibnVtYmVyIiBpZD0iY3AiIG1pbj0iMSIgbWF4PSIxNSIgdmFsdWU9IicrY2ZnLnBlcmlvZHMrJyI+PC9sYWJlbD4nKwogICc8bGFiZWw+TWludXRlcyBwZXIgcGVyaW9kPGlucHV0IHR5cGU9Im51bWJlciIgaWQ9ImNkIiBtaW49IjEwIiBtYXg9IjEyMCIgdmFsdWU9IicrY2ZnLmR1cisnIj48L2xhYmVsPicrCiAgJzxsYWJlbD5TY2hvb2wgc3RhcnRzPGlucHV0IHR5cGU9ImhpZGRlbiIgaWQ9ImNzIiB2YWx1ZT0iJytjZmcuc3RhcnQrJyI+PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJ0YnRuIiBpZD0iY3NiIiBhcmlhLWxhYmVsPSJTY2hvb2wgc3RhcnRzLCAnK3RwVDEyKGNmZy5zdGFydCkrJy4gQ2hhbmdlIHRpbWUiPjxzcGFuPicrdHBUMTIoY2ZnLnN0YXJ0KSsnPC9zcGFuPjxzdmcgd2lkdGg9IjE2IiBoZWlnaHQ9IjE2IiB2aWV3Qm94PSIwIDAgMjQgMjQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgYXJpYS1oaWRkZW49InRydWUiPjxjaXJjbGUgY3g9IjEyIiBjeT0iMTIiIHI9IjkiLz48cGF0aCBkPSJNMTIgN3Y1bDMgMiIvPjwvc3ZnPjwvYnV0dG9uPjwvbGFiZWw+JysKICAnPGxhYmVsPkJyZWFrIGFmdGVyIHBlcmlvZCAoMCA9IG5vbmUpPGlucHV0IHR5cGU9Im51bWJlciIgaWQ9ImNiIiBtaW49IjAiIG1heD0iMTQiIHZhbHVlPSInKyhjZmcuYnJBfHwwKSsnIj48L2xhYmVsPjxsYWJlbD5CcmVhayBtaW51dGVzPGlucHV0IHR5cGU9Im51bWJlciIgaWQ9ImNiZCIgbWluPSIwIiBtYXg9IjEyMCIgdmFsdWU9IicrKGNmZy5ickR8fDApKyciPjwvbGFiZWw+PGJ1dHRvbiBjbGFzcz0iYnRuIHAiIGlkPSJjc2F2ZSI+QXBwbHk8L2J1dHRvbj48L2Rpdj48L2Rpdj4nOwogIGgrPSc8ZGl2IGNsYXNzPSJjYXJkIj48ZGl2IGNsYXNzPSJyb3ciPjxoMiBzdHlsZT0ibWFyZ2luOjAiPkNsYXNzIHRpbWV0YWJsZTwvaDI+PGJ1dHRvbiBjbGFzcz0iYnRuIiBpZD0icGFkZCI+KyBBZGQgcGVyaW9kPC9idXR0b24+PGJ1dHRvbiBjbGFzcz0iYnRuIiBpZD0icGRlbCI+4oiSIFJlbW92ZSBwZXJpb2Q8L2J1dHRvbj48bGFiZWw+Q2xhc3M8c2VsZWN0IGlkPSJjY2xzIj4nK29wdHMoUy5jbGFzc2VzLm1hcChmdW5jdGlvbihjKXtyZXR1cm4gW2MsIkNsYXNzICIrY119KSx1aS5jbHMpKyc8L3NlbGVjdD48L2xhYmVsPjwvZGl2PicrCiAgJzxwIGNsYXNzPSJsZWdlbmQiPkNsaWNrIGFueSBzbG90IHRvIGFzc2lnbiBvciBjaGFuZ2UgaXRzIHRlYWNoZXIuIEEgdGVhY2hlciBjYW7igJl0IGJlIGJvb2tlZCBpbiB0d28gY2xhc3NlcyBpbiB0aGUgc2FtZSBwZXJpb2QuPC9wPicrCiAgZ3JpZChmdW5jdGlvbihkLHApe3ZhciB0PXRPYmooUy50dFt1aS5jbHMrInwiK2QrInwiK3BdKTsKICAgIHJldHVybiB7Y2xzOiJjIisoUy5zdWImJlMuc3ViW3VpLmNscysifCIrZCsifCIrcF0/IiBzdWIiOiIiKSxhdHRyOidkYXRhLWQ9IicrZCsnIiBkYXRhLXA9IicrcCsnIicsaHRtbDp0PyI8Yj4iK3Quc3ViKyI8L2I+PHNwYW4+Iit0Lm5hbWUrKGlzQWJzKHQuaWQsZCk/IiDCtyBhYnNlbnQiOiIiKSsiPC9zcGFuPiI6JzxzcGFuIGNsYXNzPSJlbXB0eSI+KyBhZGQ8L3NwYW4+J319KSsKICAnPGRpdiBjbGFzcz0ibGVnZW5kIj5BbWJlciB0aW50ID0gc3Vic3RpdHV0ZSBhc3NpZ25lZC48L2Rpdj48L2Rpdj4nOwogIGgrPWF2YWlsKCk7CiAgaCs9JzxkaXYgY2xhc3M9ImNhcmQiPjxoMj5UZWFjaGVyIGFic2VudD8gQXNzaWduIHN1YnN0aXR1dGVzPC9oMj48ZGl2IGNsYXNzPSJyb3ciPicrCiAgJzxsYWJlbD5BYnNlbnQgdGVhY2hlcjxzZWxlY3QgaWQ9ImFidCI+JytvcHRzKFMudGVhY2hlcnMubWFwKGZ1bmN0aW9uKHQpe3JldHVybiBbdC5pZCx0Lm5hbWVdfSksIiIpKyc8L3NlbGVjdD48L2xhYmVsPicrCiAgJzxsYWJlbD5EYXk8c2VsZWN0IGlkPSJhYmQiPicrb3B0cyhEQVlTLm1hcChmdW5jdGlvbih4LGkpe3JldHVybiBbaSx4XX0pLDApKyc8L3NlbGVjdD48L2xhYmVsPicrCiAgJzxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0iYWJnbyI+QXV0by1hc3NpZ24gZnJlZSB0ZWFjaGVyczwvYnV0dG9uPjwvZGl2PjxkaXYgY2xhc3M9Im1zZyIgaWQ9ImFibXNnIj48L2Rpdj48L2Rpdj4nOwogIHJldHVybiBoOwp9CmZ1bmN0aW9uIGF2YWlsKCl7CiB2YXIgZD11aS5hZERheSxnPXthYnNlbnQ6W10scHJlc2VudDpbXSxwZW5kaW5nOltdfTsKIFMudGVhY2hlcnMuZm9yRWFjaChmdW5jdGlvbih0KXtnW3N0YXQodC5pZCxkKV0ucHVzaCh0Lm5hbWUpfSk7CiB2YXIgaD0nPGRpdiBjbGFzcz0iY2FyZCI+PGRpdiBjbGFzcz0icm93Ij48aDIgc3R5bGU9Im1hcmdpbjowIj5UZWFjaGVyIGF2YWlsYWJpbGl0eTwvaDI+PGxhYmVsPkRheTxzZWxlY3QgaWQ9ImF2ZCI+JytvcHRzKERBWVMubWFwKGZ1bmN0aW9uKHgsaSl7cmV0dXJuIFtpLHhdfSksZCkrJzwvc2VsZWN0PjwvbGFiZWw+PC9kaXY+JysKICc8ZGl2IGNsYXNzPSJtc2cgJysoZy5hYnNlbnQubGVuZ3RoPydiYWQnOidvaycpKyciPjxiPkFic2VudCAoJytnLmFic2VudC5sZW5ndGgrJyk6PC9iPiAnKyhnLmFic2VudC5qb2luKCcsICcpfHwnbm9uZScpKyc8YnI+PGI+UHJlc2VudCAoJytnLnByZXNlbnQubGVuZ3RoKycpOjwvYj4gJysoZy5wcmVzZW50LmpvaW4oJywgJyl8fCdub25lJykrKGcucGVuZGluZy5sZW5ndGg/Jzxicj48Yj5Ob3QgaW4geWV0ICgnK2cucGVuZGluZy5sZW5ndGgrJyk6PC9iPiAnK2cucGVuZGluZy5qb2luKCcsICcpOicnKSsnPC9kaXY+PGRpdiBjbGFzcz0id3JhcCI+PHRhYmxlPjx0cj48dGg+VGVhY2hlcjwvdGg+PHRoPlN0YXR1czwvdGg+PHRoPkZyZWUgcGVyaW9kczwvdGg+PHRoPk1hbnVhbCBmaXg8L3RoPjwvdHI+JzsKIFMudGVhY2hlcnMuZm9yRWFjaChmdW5jdGlvbih0KXt2YXIgcz1zdGF0KHQuaWQsZCksZnJlZT1bXTsKICBpZihzIT0iYWJzZW50Iilmb3IodmFyIHA9MDtwPFMuY2ZnLnBlcmlvZHM7cCsrKXtpZighYnVzeSh0LmlkLGQscCxudWxsKSlmcmVlLnB1c2goJ1AnKyhwKzEpKycgJytmbXQocFN0YXJ0KHApKSl9CiAgaCs9Jzx0cj48dGQgc3R5bGU9InRleHQtYWxpZ246bGVmdCI+PGI+Jyt0Lm5hbWUrJzwvYj48c3Bhbj4nK3Quc3ViKyc8L3NwYW4+PC90ZD48dGQ+JytzdGF0dXNMYWJlbCh0LmlkLGQpKyc8L3RkPjx0ZCBzdHlsZT0idGV4dC1hbGlnbjpsZWZ0Ij4nKyhzPT0iYWJzZW50Ij8nPHNwYW4gY2xhc3M9ImVtcHR5Ij5PbiBsZWF2ZTwvc3Bhbj4nOmZyZWUubGVuZ3RoP2ZyZWUuam9pbignIMK3ICcpOic8c3BhbiBjbGFzcz0iZW1wdHkiPk5vIGZyZWUgcGVyaW9kczwvc3Bhbj4nKSsnPC90ZD48dGQ+PGJ1dHRvbiBjbGFzcz0iYnRuIiBkYXRhLXN0PSInK3QuaWQrJzpwIj5QcmVzZW50PC9idXR0b24+IDxidXR0b24gY2xhc3M9ImJ0biIgZGF0YS1zdD0iJyt0LmlkKyc6YSI+QWJzZW50PC9idXR0b24+IDxidXR0b24gY2xhc3M9ImJ0biIgZGF0YS1zdD0iJyt0LmlkKyc6ciI+QXV0bzwvYnV0dG9uPjwvdGQ+PC90cj4nfSk7CiByZXR1cm4gaCsnPC90YWJsZT48L2Rpdj48ZGl2IGNsYXNzPSJsZWdlbmQiPlN0YXR1cyB1cGRhdGVzIGJ5IGl0c2VsZiB3aGVuIHRlYWNoZXJzIGNoZWNrIGluIG9uIHRoZWlyIG93biBwYWdlLiBJZiBzb21lb25lIGhhc27igJl0IGNoZWNrZWQgaW4gMTUgbWludXRlcyBhZnRlciBzY2hvb2wgc3RhcnRzLCB0aGV5IHNob3cgYXMgYWJzZW50LiBVc2UgUHJlc2VudCBvciBBYnNlbnQgdG8gZml4IGEgbWlzdGFrZTsgQXV0byBnb2VzIGJhY2sgdG8gY2hlY2staW4gYmFzZWQgc3RhdHVzLjwvZGl2PjwvZGl2Pic7Cn0KZnVuY3Rpb24gYXZhaWxPbGQoKXsKIHZhciBkPXVpLmFkRGF5LGFiPVMudGVhY2hlcnMuZmlsdGVyKGZ1bmN0aW9uKHQpe3JldHVybiBpc0Ficyh0LmlkLGQpfSkscHI9Uy50ZWFjaGVycy5maWx0ZXIoZnVuY3Rpb24odCl7cmV0dXJuICFpc0Ficyh0LmlkLGQpfSk7CiB2YXIgaD0nPGRpdiBjbGFzcz0iY2FyZCI+PGRpdiBjbGFzcz0icm93Ij48aDIgc3R5bGU9Im1hcmdpbjowIj5UZWFjaGVyIGF2YWlsYWJpbGl0eTwvaDI+PGxhYmVsPkRheTxzZWxlY3QgaWQ9ImF2ZCI+JytvcHRzKERBWVMubWFwKGZ1bmN0aW9uKHgsaSl7cmV0dXJuIFtpLHhdfSksZCkrJzwvc2VsZWN0PjwvbGFiZWw+PC9kaXY+PGRpdiBjbGFzcz0ibXNnICcrKGFiLmxlbmd0aD8nYmFkJzonb2snKSsnIj48Yj5BYnNlbnQgKCcrYWIubGVuZ3RoKycpOjwvYj4gJysoYWIubGVuZ3RoP2FiLm1hcChmdW5jdGlvbih0KXtyZXR1cm4gdC5uYW1lfSkuam9pbignLCAnKTonbm9uZScpKyc8YnI+PGI+UHJlc2VudCAoJytwci5sZW5ndGgrJyk6PC9iPiAnK3ByLm1hcChmdW5jdGlvbih0KXtyZXR1cm4gdC5uYW1lfSkuam9pbignLCAnKSsnPC9kaXY+PGRpdiBjbGFzcz0id3JhcCI+PHRhYmxlPjx0cj48dGg+VGVhY2hlcjwvdGg+PHRoPlN0YXR1czwvdGg+PHRoPkZyZWUgcGVyaW9kczwvdGg+PC90cj4nOwogUy50ZWFjaGVycy5mb3JFYWNoKGZ1bmN0aW9uKHQpe3ZhciBhPWlzQWJzKHQuaWQsZCksZnJlZT1bXTsKICBpZighYSlmb3IodmFyIHA9MDtwPFMuY2ZnLnBlcmlvZHM7cCsrKXtpZighYnVzeSh0LmlkLGQscCxudWxsKSlmcmVlLnB1c2goJ1AnKyhwKzEpKycgJytmbXQocFN0YXJ0KHApKSl9CiAgaCs9Jzx0cj48dGQgc3R5bGU9InRleHQtYWxpZ246bGVmdCI+PGI+Jyt0Lm5hbWUrJzwvYj48c3Bhbj4nK3Quc3ViKyc8L3NwYW4+PC90ZD48dGQ+PGJ1dHRvbiBjbGFzcz0iYnRuJysoYT8nJzonIHAnKSsnIiBkYXRhLWFicz0iJyt0LmlkKyciPicrKGE/J0Fic2VudCc6J1ByZXNlbnQnKSsnPC9idXR0b24+PC90ZD48dGQgc3R5bGU9InRleHQtYWxpZ246bGVmdCI+JysoYT8nPHNwYW4gY2xhc3M9ImVtcHR5Ij5PbiBsZWF2ZTwvc3Bhbj4nOmZyZWUubGVuZ3RoP2ZyZWUuam9pbignIMK3ICcpOic8c3BhbiBjbGFzcz0iZW1wdHkiPk5vIGZyZWUgcGVyaW9kczwvc3Bhbj4nKSsnPC90ZD48L3RyPid9KTsKIHJldHVybiBoKyc8L3RhYmxlPjwvZGl2PjxkaXYgY2xhc3M9ImxlZ2VuZCI+VGFwIGEgc3RhdHVzIHRvIHN3aXRjaCBiZXR3ZWVuIHByZXNlbnQgYW5kIGFic2VudC4gQWJzZW50IHRlYWNoZXJzIGNhbuKAmXQgYmUgYXNzaWduZWQuIEZyZWUgcGVyaW9kcyBzaG93IHdobyBjYW4gdGFrZSBhbiBleHRyYSBjbGFzcy48L2Rpdj48L2Rpdj4nOwp9CmZ1bmN0aW9uIHRlYWNoZXIoKXsKICB2YXIgdD10T2JqKHVpLnRjaCksbj1ub3dJbmZvKCksaGVyZT0iIjsKICBpZighdClyZXR1cm4gIiI7CiAgaWYoaXNBYnModC5pZCxuLmQpKWhlcmU9IjxiPk1hcmtlZCBhYnNlbnQgdG9kYXk8L2I+IOKAlCBubyBjbGFzc2VzIHRvIHRha2UuIjtlbHNlIGlmKG4uYnIpaGVyZT0iQnJlYWsgdGltZSByaWdodCBub3cuIjtlbHNlIGlmKG4ucDwwKWhlcmU9Ik91dHNpZGUgc2Nob29sIGhvdXJzLiI7CiAgZWxzZXt2YXIgYz1udWxsO1MuY2xhc3Nlcy5mb3JFYWNoKGZ1bmN0aW9uKHgpe2lmKFMudHRbeCsifCIrbi5kKyJ8IituLnBdPT10LmlkKWM9eH0pOwogICAgaGVyZT1jPyJSaWdodCBub3c6IDxiPkNsYXNzICIrYysiPC9iPiDCtyAiK3Quc3ViKyIgwrcgUGVyaW9kICIrKG4ucCsxKSsiLCB1bnRpbCAiK2ZtdChwU3RhcnQobi5wKStTLmNmZy5kdXIpOiJSaWdodCBub3c6IGZyZWUgcGVyaW9kIChQZXJpb2QgIisobi5wKzEpKyIpLiJ9CiAgcmV0dXJuICc8ZGl2IGNsYXNzPSJjYXJkIj48ZGl2IGNsYXNzPSJyb3ciPjxsYWJlbD5UZWFjaGVyPHNlbGVjdCBpZD0idHNlbCI+JytvcHRzKFMudGVhY2hlcnMubWFwKGZ1bmN0aW9uKHgpe3JldHVybiBbeC5pZCx4Lm5hbWVdfSksdWkudGNoKSsnPC9zZWxlY3Q+PC9sYWJlbD4nK3RpbWVDdGwoKSsnPC9kaXY+PC9kaXY+JysKICAnPGRpdiBjbGFzcz0iY2FyZCI+PGRpdiBjbGFzcz0icm93Ij48ZGl2PjxiPlRvZGF5OjwvYj4gJytzdGF0dXNMYWJlbCh0LmlkLG4uZCkrJzwvZGl2PicrKG4uZDw9NSYmIShTLmNoayYmUy5jaGtbdC5pZCsifCIrbi5kXSk/JzxidXR0b24gY2xhc3M9ImJ0biBwIiBpZD0iY2hrIj5DaGVjayBpbjwvYnV0dG9uPic6JycpKyc8L2Rpdj48L2Rpdj48ZGl2IGNsYXNzPSJjYXJkIG5vd2JveCI+JytoZXJlKycgPHNwYW4gY2xhc3M9ImVtcHR5IiBzdHlsZT0iZm9udC1zaXplOjEzcHgiPignK0RBWVNbTWF0aC5taW4obi5kLDUpXSsobi5kPjU/IiDigJMgU3VuIjoiIikrIiwgIitmbXQobi5tKSsnKTwvc3Bhbj48L2Rpdj4nKwogICc8ZGl2IGNsYXNzPSJjYXJkIj48aDI+Jyt0Lm5hbWUrJyDigJQgd2Vla2x5IHRpbWV0YWJsZTwvaDI+JytncmlkKGZ1bmN0aW9uKGQscCl7CiAgICB2YXIgYz1udWxsO1MuY2xhc3Nlcy5mb3JFYWNoKGZ1bmN0aW9uKHgpe2lmKFMudHRbeCsifCIrZCsifCIrcF09PXQuaWQpYz14fSk7CiAgICByZXR1cm4ge2h0bWw6Yz8iPGI+Q2xhc3MgIitjKyI8L2I+PHNwYW4+Iit0LnN1YisiPC9zcGFuPiI6JzxzcGFuIGNsYXNzPSJlbXB0eSI+RnJlZTwvc3Bhbj4nLGNsczpjPyIiOiIifX0sbnVsbCxuLnA+PTA/bjpudWxsKSsnPC9kaXY+JzsKfQpmdW5jdGlvbiBzdHVkZW50KCl7CiAgdmFyIG49bm93SW5mbygpOwogIHJldHVybiAnPGRpdiBjbGFzcz0iY2FyZCI+PGRpdiBjbGFzcz0icm93Ij48bGFiZWw+Q2xhc3M8c2VsZWN0IGlkPSJzY2xzIj4nK29wdHMoUy5jbGFzc2VzLm1hcChmdW5jdGlvbihjKXtyZXR1cm4gW2MsIkNsYXNzICIrY119KSx1aS5jbHMpKyc8L3NlbGVjdD48L2xhYmVsPicrdGltZUN0bCgpKyc8L2Rpdj48L2Rpdj4nKwogICc8ZGl2IGNsYXNzPSJjYXJkIj48aDI+Q2xhc3MgJyt1aS5jbHMrJyDigJQgd2Vla2x5IHRpbWV0YWJsZTwvaDI+JytncmlkKGZ1bmN0aW9uKGQscCl7dmFyIHQ9dE9iaihTLnR0W3VpLmNscysifCIrZCsifCIrcF0pOwogICAgcmV0dXJuIHtodG1sOnQ/IjxiPiIrdC5zdWIrIjwvYj48c3Bhbj4iK3QubmFtZSsoaXNBYnModC5pZCxkKT8iIMK3IGFic2VudCI6IiIpKyI8L3NwYW4+IjonPHNwYW4gY2xhc3M9ImVtcHR5Ij7igJQ8L3NwYW4+J319LG51bGwsbi5wPj0wP246bnVsbCkrJzxkaXYgY2xhc3M9ImxlZ2VuZCI+QW1iZXIgb3V0bGluZSA9IGN1cnJlbnQgcGVyaW9kLjwvZGl2PjwvZGl2Pic7Cn0KZnVuY3Rpb24gdGltZUN0bCgpe3ZhciBuPW5vd0luZm8oKTtyZXR1cm4gJzxsYWJlbD5MaXZlIGNsb2NrPGIgc3R5bGU9InBhZGRpbmc6N3B4IDAiPicrKG4uZD41PyJTdW4iOkRBWVNbbi5kXSkrJyAnK2ZtdChuLm0pKyc8L2I+PC9sYWJlbD4nfQpmdW5jdGlvbiB0aW1lQ3RsT2xkKCl7CiAgcmV0dXJuICc8bGFiZWw+VGltZTxzZWxlY3QgaWQ9InNpbSI+JytvcHRzKFtbIjAiLCJMaXZlIGNsb2NrIl0sWyIxIiwiU2ltdWxhdGUiXV0sdWkuc2ltT24/IjEiOiIwIikrJzwvc2VsZWN0PjwvbGFiZWw+JysKICAodWkuc2ltT24/JzxsYWJlbD5EYXk8c2VsZWN0IGlkPSJzaW1kIj4nK29wdHMoREFZUy5tYXAoZnVuY3Rpb24oeCxpKXtyZXR1cm4gW2kseF19KSx1aS5zaW1EYXkpKyc8L3NlbGVjdD48L2xhYmVsPjxsYWJlbD5DbG9jazxpbnB1dCB0eXBlPSJ0aW1lIiBpZD0ic2ltdCIgdmFsdWU9IicrdWkuc2ltVGltZSsnIj48L2xhYmVsPic6IiIpOwp9CnZhciBlZGl0PW51bGwsZGxnPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJkbGciKTsKZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigiY2xpY2siLGZ1bmN0aW9uKGUpewogIHZhciBiPWUudGFyZ2V0LmNsb3Nlc3QoIltkYXRhLXRhYl0iKTtpZihiKXt1aS50YWI9Yi5kYXRhc2V0LnRhYjtyZW5kZXIoKTtyZXR1cm59CiAgdmFyIGM9ZS50YXJnZXQuY2xvc2VzdCgidGQuYyIpO2lmKGMpe29wZW5TbG90KCtjLmRhdGFzZXQuZCwrYy5kYXRhc2V0LnApO3JldHVybn0KICBpZihlLnRhcmdldC5pZD09ImNzYXZlIil7dmFyIHA9K2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJjcCIpLnZhbHVlLGQ9K2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJjZCIpLnZhbHVlLHM9ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoImNzIikudmFsdWU7CiAgICBpZihwPjAmJmQ+PTEwJiZzKXt2YXIgb2xkPVMuY2ZnLnBlcmlvZHM7Uy5jZmc9e3BlcmlvZHM6cCxkdXI6ZCxzdGFydDpzLGJyQTooK2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJjYmQiKS52YWx1ZT4wP01hdGgubWF4KDAsK2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJjYiIpLnZhbHVlfHwwKTowKSxickQ6TWF0aC5tYXgoMCwrZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoImNiZCIpLnZhbHVlfHwwKX07aWYocD5vbGQpYXV0b0ZpbGwob2xkLHApO3NhdmUoKTtyZW5kZXIoKX19CiAgdmFyIHN0PWUudGFyZ2V0LmNsb3Nlc3QoIltkYXRhLXN0XSIpO2lmKHN0KXt2YXIgcT1zdC5kYXRhc2V0LnN0LnNwbGl0KCI6IiksazI9cVswXSsifCIrdWkuYWREYXk7Uy5hYnM9Uy5hYnN8fHt9O1MucHJlPVMucHJlfHx7fTtkZWxldGUgUy5hYnNbazJdO2RlbGV0ZSBTLnByZVtrMl07aWYocVsxXT09ImEiKVMuYWJzW2syXT0xO2lmKHFbMV09PSJwIilTLnByZVtrMl09MTtpZihxWzFdPT0iciImJlMuY2hrKWRlbGV0ZSBTLmNoa1trMl07c2F2ZSgpO3JlbmRlcigpO3JldHVybn0KICBpZihlLnRhcmdldC5pZD09InBhZGQifHxlLnRhcmdldC5pZD09InBkZWwiKXt2YXIgbnA9Uy5jZmcucGVyaW9kcysoZS50YXJnZXQuaWQ9PSJwYWRkIj8xOi0xKTtpZihucD49MSYmbnA8PTE1KXt2YXIgbzI9Uy5jZmcucGVyaW9kcztTLmNmZy5wZXJpb2RzPW5wO2lmKG5wPm8yKWF1dG9GaWxsKG8yLG5wKTtzYXZlKCk7cmVuZGVyKCl9cmV0dXJufQogIGlmKGUudGFyZ2V0LmlkPT0iY2hrIil7dmFyIGNuPW5vd0luZm8oKTtpZihjbi5kPD01KXt2YXIgazM9dWkudGNoKyJ8Iitjbi5kO1MuY2hrPVMuY2hrfHx7fTtTLmFicz1TLmFic3x8e307ZGVsZXRlIFMuYWJzW2szXTtTLmNoa1trM109Zm10KGNuLm0pO3NhdmUoKTtyZW5kZXIoKX1yZXR1cm59CiAgdmFyIGFiPWUudGFyZ2V0LmNsb3Nlc3QoIltkYXRhLWFic10iKTtpZihhYil7dmFyIGFrPWFiLmRhdGFzZXQuYWJzKyJ8Iit1aS5hZERheTtTLmFicz1TLmFic3x8e307aWYoUy5hYnNbYWtdKWRlbGV0ZSBTLmFic1tha107ZWxzZSBTLmFic1tha109MTtzYXZlKCk7cmVuZGVyKCk7cmV0dXJufQogIGlmKGUudGFyZ2V0LmlkPT0iYWJnbyIpc3Vic3RpdHV0ZSgpOwp9KTsKZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigiY2hhbmdlIixmdW5jdGlvbihlKXsKICB2YXIgaT1lLnRhcmdldC5pZDsKICBpZihpPT0iY2NscyJ8fGk9PSJzY2xzIil7dWkuY2xzPWUudGFyZ2V0LnZhbHVlO3JlbmRlcigpfQogIGVsc2UgaWYoaT09ImF2ZCIpe3VpLmFkRGF5PStlLnRhcmdldC52YWx1ZTtyZW5kZXIoKX0KICBlbHNlIGlmKGk9PSJ0c2VsIil7dWkudGNoPWUudGFyZ2V0LnZhbHVlO3JlbmRlcigpfQogIGVsc2UgaWYoaT09InNpbSIpe3VpLnNpbU9uPWUudGFyZ2V0LnZhbHVlPT0iMSI7cmVuZGVyKCl9CiAgZWxzZSBpZihpPT0ic2ltZCIpe3VpLnNpbURheT0rZS50YXJnZXQudmFsdWU7cmVuZGVyKCl9CiAgZWxzZSBpZihpPT0ic2ltdCIpe3VpLnNpbVRpbWU9ZS50YXJnZXQudmFsdWV8fCIwOTowMCI7cmVuZGVyKCl9Cn0pOwpmdW5jdGlvbiBvcGVuU2xvdChkLHApewogIGVkaXQ9e2Q6ZCxwOnB9O3ZhciBrPXVpLmNscysifCIrZCsifCIrcCxjdXI9Uy50dFtrXTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiZHQiKS50ZXh0Q29udGVudD0iQ2xhc3MgIit1aS5jbHMrIiDCtyAiK0RBWVNbZF0rIiDCtyBQZXJpb2QgIisocCsxKTsKICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiZHNlbCIpLmlubmVySFRNTD1TLnRlYWNoZXJzLm1hcChmdW5jdGlvbih0KXt2YXIgYj1idXN5KHQuaWQsZCxwLHVpLmNscyl8fChpc0Ficyh0LmlkLGQpPyJsZWF2ZSI6bnVsbCk7CiAgICByZXR1cm4gJzxvcHRpb24gdmFsdWU9IicrdC5pZCsnIicrKHQuaWQ9PWN1cj8iIHNlbGVjdGVkIjoiIikrKGI/IiBkaXNhYmxlZCI6IiIpKyc+Jyt0Lm5hbWUrIiAoIit0LnN1YisiKSIrKGI/IiDigJQgIisoYj09ImxlYXZlIj8iYWJzZW50IjoiYnVzeSBpbiAiK2IpOiIiKSsnPC9vcHRpb24+J30pLmpvaW4oIiIpOwogIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJkbXNnIikudGV4dENvbnRlbnQ9IiI7ZGxnLnNob3dNb2RhbCgpOwp9CmRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJkc2F2ZSIpLm9uY2xpY2s9ZnVuY3Rpb24oKXsKICB2YXIgdGlkPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJkc2VsIikudmFsdWUsYj1idXN5KHRpZCxlZGl0LmQsZWRpdC5wLHVpLmNscyk7CiAgaWYoYil7ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoImRtc2ciKS50ZXh0Q29udGVudD0iQ29uZmxpY3Q6ICIrdE9iaih0aWQpLm5hbWUrIiBhbHJlYWR5IHRlYWNoZXMgQ2xhc3MgIitiKyIgaW4gdGhpcyBwZXJpb2QuIjtyZXR1cm59CiAgUy50dFt1aS5jbHMrInwiK2VkaXQuZCsifCIrZWRpdC5wXT10aWQ7c2F2ZSgpO2RsZy5jbG9zZSgpO3JlbmRlcigpOwp9Owpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiZGNsciIpLm9uY2xpY2s9ZnVuY3Rpb24oKXtkZWxldGUgUy50dFt1aS5jbHMrInwiK2VkaXQuZCsifCIrZWRpdC5wXTtzYXZlKCk7ZGxnLmNsb3NlKCk7cmVuZGVyKCl9Owpkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiZGNhbiIpLm9uY2xpY2s9ZnVuY3Rpb24oKXtkbGcuY2xvc2UoKX07CmZ1bmN0aW9uIHN1YnN0aXR1dGUoKXsKICB2YXIgdGlkPWRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJhYnQiKS52YWx1ZSxkPStkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiYWJkIikudmFsdWUsb3V0PVtdLGZhaWw9W107CiAgUy5zdWI9Uy5zdWJ8fHt9O1MuYWJzPVMuYWJzfHx7fTtTLmFic1t0aWQrInwiK2RdPTE7CiAgUy5jbGFzc2VzLmZvckVhY2goZnVuY3Rpb24oYyl7Zm9yKHZhciBwPTA7cDxTLmNmZy5wZXJpb2RzO3ArKyl7dmFyIGs9YysifCIrZCsifCIrcDtpZihTLnR0W2tdIT10aWQpY29udGludWU7CiAgICB2YXIgcGljaz1udWxsLHBvb2w9Uy50ZWFjaGVycy5maWx0ZXIoZnVuY3Rpb24odCl7cmV0dXJuIHQuaWQhPXRpZCYmIWlzQWJzKHQuaWQsZCkmJiFidXN5KHQuaWQsZCxwLG51bGwpfSk7CiAgICBwaWNrPXBvb2wuZmlsdGVyKGZ1bmN0aW9uKHQpe3JldHVybiB0LnN1Yj09dE9iaih0aWQpLnN1Yn0pWzBdfHxwb29sWzBdOwogICAgaWYocGljayl7Uy50dFtrXT1waWNrLmlkO1Muc3ViW2tdPTE7b3V0LnB1c2goYysiIFAiKyhwKzEpKyIg4oaSICIrcGljay5uYW1lKX1lbHNlIGZhaWwucHVzaChjKyIgUCIrKHArMSkpfX0pOwogIHNhdmUoKTtyZW5kZXIoKTsKICB2YXIgbT1kb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiYWJtc2ciKTsKICBtLmNsYXNzTmFtZT0ibXNnICIrKGZhaWwubGVuZ3RoPyJiYWQiOiJvayIpOwogIG0udGV4dENvbnRlbnQ9KG91dC5sZW5ndGg/IlJlYXNzaWduZWQ6ICIrb3V0LmpvaW4oIiwgIikrIi4gIjoiTm8gY2xhc3NlcyB0byByZWFzc2lnbiBvbiAiK0RBWVNbZF0rIi4gIikrKGZhaWwubGVuZ3RoPyJObyBmcmVlIHRlYWNoZXIgZm9yOiAiK2ZhaWwuam9pbigiLCAiKSsiLiI6IiIpOwp9CnNldEludGVydmFsKGZ1bmN0aW9uKCl7aWYoIXVpLnNpbU9uJiYhZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoInRwbyIpJiYhL0lOUFVUfFNFTEVDVC8udGVzdChkb2N1bWVudC5hY3RpdmVFbGVtZW50LnRhZ05hbWUpKXJlbmRlcigpfSw2MDAwMCk7Ci8qIC0tLS0gdGltZSBwaWNrZXI6IHNjcm9sbCB3aGVlbHMgZm9yIGhvdXIsIG1pbnV0ZSBhbmQgQU0vUE0gKGhvdXIgYW5kIG1pbnV0ZSBsb29wKSAtLS0tICovCnZhciBUUFc9e2g6e3Y6WzEsMiwzLDQsNSw2LDcsOCw5LDEwLDExLDEyXSxyZXA6N30sbTp7djpBcnJheS5mcm9tKHtsZW5ndGg6NjB9LGZ1bmN0aW9uKF8saSl7cmV0dXJuIChpPDEwPyIwIjoiIikraX0pLHJlcDo1fSxhOnt2OlsiQU0iLCJQTSJdLHJlcDoxfX0sVFBIPTQwLHRwPW51bGwsdHBUbT1udWxsOwpmdW5jdGlvbiB0cFQxMih2KXt2YXIgcT0odnx8IjA4OjAwIikuc3BsaXQoIjoiKSxoPStxWzBdO3JldHVybiAoaCUxMnx8MTIpKyI6IitxWzFdKyIgIisoaDwxMj8iQU0iOiJQTSIpfQpmdW5jdGlvbiB0cENvbChrLGxibCl7dmFyIHc9VFBXW2tdLGg9IjxpPjwvaT4iO2Zvcih2YXIgcj0wO3I8dy5yZXA7cisrKXcudi5mb3JFYWNoKGZ1bmN0aW9uKHYsbil7aCs9JzxidXR0b24gdHlwZT0iYnV0dG9uIiB0YWJpbmRleD0iLTEiIGRhdGEtd3Y9IicrKHIqdy52Lmxlbmd0aCtuKSsnIj4nK3YrJzwvYnV0dG9uPid9KTtyZXR1cm4gJzxkaXYgY2xhc3M9IndjIiBkYXRhLXdjPSInK2srJyIgdGFiaW5kZXg9IjAiIHJvbGU9Imxpc3Rib3giIGFyaWEtbGFiZWw9IicrbGJsKyciPicraCsnPGk+PC9pPjwvZGl2Pid9CmZ1bmN0aW9uIHRwUmVhZChjKXt2YXIgaz1jLmRhdGFzZXQud2Msdz1UUFdba10sTD13LnYubGVuZ3RoLGk9TWF0aC5tYXgoMCxNYXRoLm1pbihMKncucmVwLTEsTWF0aC5yb3VuZChjLnNjcm9sbFRvcC9UUEgpKSk7dHBba109dy52W2klTF07CiBbXS5mb3JFYWNoLmNhbGwoYy5xdWVyeVNlbGVjdG9yQWxsKCJidXR0b24iKSxmdW5jdGlvbihiLGope2IuY2xhc3NMaXN0LnRvZ2dsZSgib24iLGo9PT1pKX0pO2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJ0cHYiKS50ZXh0Q29udGVudD10cC5oKyI6Iit0cC5tKyIgIit0cC5hO3JldHVybiBpfQpmdW5jdGlvbiB0cE9wZW4oKXt2YXIgdj1kb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiY3MiKS52YWx1ZXx8IjA4OjAwIixxPXYuc3BsaXQoIjoiKSxoPStxWzBdO3RwPXtoOmglMTJ8fDEyLG06cVsxXSxhOmg8MTI/IkFNIjoiUE0ifTsKIHZhciBvPWRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoImRpdiIpO28uaWQ9InRwbyI7by5pbm5lckhUTUw9JzxkaXYgY2xhc3M9InBwIiByb2xlPSJkaWFsb2ciIGFyaWEtbW9kYWw9InRydWUiIGFyaWEtbGFiZWw9IkNob29zZSB0aW1lIj48ZGl2IGNsYXNzPSJ0diIgaWQ9InRwdiI+PC9kaXY+PGRpdiBjbGFzcz0ibGIiPjxzcGFuPkhvdXI8L3NwYW4+PHNwYW4+TWluPC9zcGFuPjxzcGFuPkFNIC8gUE08L3NwYW4+PC9kaXY+PGRpdiBjbGFzcz0id2hsIj4nK3RwQ29sKCJoIiwiSG91ciIpK3RwQ29sKCJtIiwiTWludXRlcyIpK3RwQ29sKCJhIiwiQU0gb3IgUE0iKSsnPC9kaXY+PGRpdiBjbGFzcz0iYmIiPjxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iYnRuIiBpZD0idHBjIj5DYW5jZWw8L2J1dHRvbj48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImJ0biBwIiBpZD0idHBrIj5Eb25lPC9idXR0b24+PC9kaXY+PC9kaXY+JzsKIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQobyk7WyJoIiwibSIsImEiXS5mb3JFYWNoKGZ1bmN0aW9uKGspe3ZhciBjPW8ucXVlcnlTZWxlY3RvcignW2RhdGEtd2M9IicraysnIl0nKSx3PVRQV1trXSxuPXcudi5tYXAoU3RyaW5nKS5pbmRleE9mKFN0cmluZyh0cFtrXSkpO2lmKG48MCluPTA7Yy5zY3JvbGxUb3A9KE1hdGguZmxvb3Iody5yZXAvMikqdy52Lmxlbmd0aCtuKSpUUEg7dHBSZWFkKGMpfSk7by5xdWVyeVNlbGVjdG9yKCIud2MiKS5mb2N1cygpfQpmdW5jdGlvbiB0cENsb3NlKG9rKXt2YXIgbz1kb2N1bWVudC5nZXRFbGVtZW50QnlJZCgidHBvIik7aWYob2smJnRwKXt2YXIgaD10cC5oJTEyKyh0cC5hPT0iUE0iPzEyOjApLHY9KGg8MTA/IjAiOiIiKStoKyI6Iit0cC5tLGI9ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoImNzYiIpO2RvY3VtZW50LmdldEVsZW1lbnRCeUlkKCJjcyIpLnZhbHVlPXY7aWYoYil7Yi5maXJzdENoaWxkLnRleHRDb250ZW50PXRwVDEyKHYpO2Iuc2V0QXR0cmlidXRlKCJhcmlhLWxhYmVsIiwiU2Nob29sIHN0YXJ0cywgIit0cFQxMih2KSsiLiBDaGFuZ2UgdGltZSIpfX0KIGlmKG8pby5yZW1vdmUoKTt0cD1udWxsO3ZhciBjYj1kb2N1bWVudC5nZXRFbGVtZW50QnlJZCgiY3NiIik7aWYoY2IpY2IuZm9jdXMoKX0KZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigic2Nyb2xsIixmdW5jdGlvbihldil7dmFyIGM9ZXYudGFyZ2V0O2lmKCF0cHx8IWMuY2xhc3NMaXN0fHwhYy5jbGFzc0xpc3QuY29udGFpbnMoIndjIikpcmV0dXJuO3ZhciBpPXRwUmVhZChjKTtjbGVhclRpbWVvdXQodHBUbSk7CiB0cFRtPXNldFRpbWVvdXQoZnVuY3Rpb24oKXt2YXIgdz1UUFdbYy5kYXRhc2V0LndjXSxMPXcudi5sZW5ndGg7aWYody5yZXA+MSYmKGk8THx8aT49TCoody5yZXAtMSkpKWMuc2Nyb2xsVG9wPShNYXRoLmZsb29yKHcucmVwLzIpKkwraSVMKSpUUEh9LDE0MCl9LHRydWUpOwpkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCJjbGljayIsZnVuY3Rpb24oZSl7aWYoZS50YXJnZXQuY2xvc2VzdCgiI2NzYiIpKXt0cE9wZW4oKTtyZXR1cm59aWYoIXRwKXJldHVybjt2YXIgYj1lLnRhcmdldC5jbG9zZXN0KCJbZGF0YS13dl0iKTtpZihiKXtiLnBhcmVudE5vZGUuc2Nyb2xsVG8oe3RvcDorYi5kYXRhc2V0Lnd2KlRQSCxiZWhhdmlvcjoic21vb3RoIn0pO3JldHVybn0KIGlmKGUudGFyZ2V0LmlkPT0idHBrIil0cENsb3NlKHRydWUpO2Vsc2UgaWYoZS50YXJnZXQuaWQ9PSJ0cGMifHxlLnRhcmdldC5pZD09InRwbyIpdHBDbG9zZShmYWxzZSl9KTsKZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigid2hlZWwiLGZ1bmN0aW9uKGUpe3ZhciBjPWUudGFyZ2V0LmNsb3Nlc3QmJmUudGFyZ2V0LmNsb3Nlc3QoIi53YyIpO2lmKCFjKXJldHVybjtlLnByZXZlbnREZWZhdWx0KCk7Yy5zY3JvbGxCeSh7dG9wOmUuZGVsdGFZPjA/VFBIOi1UUEgsYmVoYXZpb3I6InNtb290aCJ9KX0se3Bhc3NpdmU6ZmFsc2V9KTsKZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigia2V5ZG93biIsZnVuY3Rpb24oZSl7aWYoIXRwKXJldHVybjtpZihlLmtleT09IkVzY2FwZSIpe2UucHJldmVudERlZmF1bHQoKTtyZXR1cm4gdHBDbG9zZShmYWxzZSl9aWYoZS5rZXk9PSJFbnRlciIpe2UucHJldmVudERlZmF1bHQoKTtyZXR1cm4gdHBDbG9zZSh0cnVlKX0KIHZhciBjPWUudGFyZ2V0O2lmKGMuY2xhc3NMaXN0JiZjLmNsYXNzTGlzdC5jb250YWlucygid2MiKSYmKGUua2V5PT0iQXJyb3dEb3duInx8ZS5rZXk9PSJBcnJvd1VwIikpe2UucHJldmVudERlZmF1bHQoKTtjLnNjcm9sbEJ5KHt0b3A6ZS5rZXk9PSJBcnJvd0Rvd24iP1RQSDotVFBILGJlaGF2aW9yOiJzbW9vdGgifSl9fSk7CnJlbmRlcigpOwo8L3NjcmlwdD48L2JvZHk+PC9odG1sPgo=';
function ttSrc(m) {
  if (!ttSrc.c)
    ttSrc.c = decodeURIComponent(escape(atob(TTSRC))).replace(
      '</style>',
      'html,body{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}</style>',
    );
  if (m !== 'teacher') return ttSrc.c;
  /* teacher login: same file and same saved data, opened on its Teacher tab (admin and student tabs hidden) */
  return ttSrc.c
    .replace('var ui={tab:"admin"', 'var ui={tab:"teacher"')
    .replace('</style>', '#tabs{display:none}</style>');
}
function ttFrame(m) {
  return (
    '<iframe id="ttFrame" title="School Timetable" style="width:100%;border:0;border-radius:10px;display:block" srcdoc="' +
    esc(ttSrc(m)) +
    '" onload="ttFit(this)"></iframe>'
  );
}
/* frame fills the space under the title so only the frame scrolls (no second scroll bar on the page) */
function ttFit(f) {
  var m = document.getElementById('main');
  if (!m || !f) return;
  var h = Math.max(
    300,
    Math.floor(m.getBoundingClientRect().bottom - f.getBoundingClientRect().top),
  );
  f.style.height = h + 'px';
  var o = m.scrollHeight - m.clientHeight;
  if (o > 0) f.style.height = Math.max(300, h - o) + 'px';
  /* fit again once fonts and layout settle, so the page never gets a second scroll bar */
  if (!f.__fit2) {
    f.__fit2 = 1;
    setTimeout(function () {
      f.__fit2 = 0;
      if (f.isConnected) {
        f.__fit2 = 1;
        ttFit(f);
        f.__fit2 = 0;
      }
    }, 400);
  }
}
window.addEventListener('resize', function () {
  ttFit(document.getElementById('ttFrame'));
});
V['admin.timetable'] = function () {
  return { title: 'Timetable', body: ttFrame() };
};
V['admin.timetable.old'] = function () {
  var cs = ttSel(),
    c = cs[0],
    s = cs[1];
  if (c == null)
    return {
      title: 'Timetable',
      body: '<div class="card empty">No classes yet. Add classes in Academic setup first.</div>',
    };
  var key = ttKey(c, s),
    T = TT[key],
    sl = ttSlots(c, s),
    days = ttDays(),
    G = S.seg,
    all = subjFor(c, secStream(s) || undefined),
    sel = (G.ttSb && G.ttSb.k === key ? G.ttSb.v : all.slice()).filter(function (x) {
      return all.indexOf(x) > -1;
    }),
    cl = ttClash(c, s),
    stt = ttStat(key),
    tim = secTim(c, s).t,
    d = days.indexOf(S.ttDay) > -1 ? S.ttDay : days[0];
  G.ttSb = { k: key, v: sel };
  var nab = TCH.filter(function (x) {
    return !x.pend && ttAbs(x.n, ttToday());
  }).length;
  var head =
    '<div class="card">' +
    row({
      ico: 'clock',
      t: 'Period settings',
      d: sl.length
        ? sl.length +
          ' periods · ' +
          (TTCFG ? TTCFG.dur : 45) +
          ' min each · starts ' +
          t12(sl[0].s)
        : 'Periods, timings and breaks',
      go: 'ttcfg',
    }) +
    row({
      ico: 'users',
      t: 'Teacher availability',
      d: nab
        ? nab + ' absent today · assign substitutes'
        : 'Mark present or absent, assign substitutes',
      go: 'ttavail',
    }) +
    '</div>' +
    field('Academic year', '<select class="in"><option>' + SCHOOL.year + '</option></select>') +
    '<div class="two">' +
    field(
      'Class',
      '<select class="in" aria-label="Class" onchange="ttPick(\'c\',this.value)">' +
        CLS12.map(function (x) {
          return (
            '<option value="' + x + '"' + (x === c ? ' selected' : '') + '>' + CLN(x) + '</option>'
          );
        }).join('') +
        '</select>',
    ) +
    field(
      'Section',
      '<select class="in" aria-label="Section" onchange="ttPick(\'s\',this.value)">' +
        SEC(c)
          .map(function (x) {
            return (
              '<option value="' +
              esc(x) +
              '"' +
              (x === s ? ' selected' : '') +
              '>Section ' +
              esc(x) +
              '</option>'
            );
          })
          .join('') +
        '</select>',
    ) +
    '</div>' +
    '<span class="lbl">Subjects · ' +
    sel.length +
    ' of ' +
    all.length +
    ' selected</span>' +
    (all.length
      ? '<div class="chips wrap">' +
        all
          .map(function (sb) {
            var on = sel.indexOf(sb) > -1;
            return (
              '<button class="chip' +
              (on ? ' on' : '') +
              '" aria-pressed="' +
              on +
              '" data-act="ttSb:' +
              esc(sb) +
              '">' +
              (on ? '✓ ' : '') +
              esc(sb) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      : '<div class="flag">' +
        ic('alert', 's') +
        '<div>' +
        CLN(c) +
        (secStream(s) ? ' ' + esc(stLabel(secStream(s))) : '') +
        ' has no subjects yet. Add them in Academic setup, Subjects.</div></div>') +
    '<p class="faint" style="margin:-6px 2px 12px">' +
    (TTCFG && sl.length
      ? 'Period settings · ' + t12(sl[0].s) + ' – ' + t12(sl[sl.length - 1].e)
      : esc(tim.n) + ' · ' + t12(tim.from) + ' – ' + t12(tim.to)) +
    ' · ' +
    sl.length +
    ' periods a day · ' +
    days.length +
    ' school days</p>' +
    '<button class="bt' +
    (T ? ' ol' : '') +
    ' w" data-act="ttGen"' +
    (sel.length && sl.length && days.length ? '' : ' disabled') +
    '>' +
    ic(T ? 'swap' : 'plus', 's') +
    (T ? 'Re-create from selected subjects' : 'Create timetable') +
    '</button>' +
    '<div class="kv" style="margin:0 0 10px"><span>Timetable status</span><b>' +
    st(stt[0], stt[1]) +
    '</b></div>';
  if (!T)
    return {
      title: 'Timetable',
      sub: CLN(c) + '-' + s + ', ' + SCHOOL.year,
      body:
        head +
        '<div class="card empty">No timetable for ' +
        CLN(c) +
        '-' +
        esc(s) +
        ' yet.<br>Tick the subjects to include, then tap Create timetable.</div>',
    };
  var cell = function (dd, i) {
      return (T[dd] || [])[i] || { sb: '', t: '', r: '' };
    },
    bad = function (dd, i) {
      return cl.some(function (x) {
        return x.d === dd && x.i === i;
      });
    },
    v = G.ttv || 'd',
    body = '';
  if (v === 'w') {
    body =
      '<p class="faint" style="margin:0 0 8px">Tap a period to change it.</p><div class="card" style="overflow-x:auto"><table class="ftab" style="font-size:12px"><thead><tr><th style="padding:8px">Period</th>' +
      days
        .map(function (x) {
          return '<th style="padding:8px;text-align:center">' + x + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      sl
        .map(function (q, i) {
          return (
            '<tr><td style="padding:8px;white-space:nowrap"><b>P' +
            (i + 1) +
            '</b><div class="faint">' +
            t12(q.s).replace(' AM', '').replace(' PM', '') +
            '–' +
            t12(q.e).replace(' AM', '').replace(' PM', '') +
            '</div></td>' +
            days
              .map(function (dd) {
                var x = cell(dd, i),
                  b = bad(dd, i);
                return (
                  '<td style="padding:4px;text-align:center"><button data-go="ttadd:' +
                  dd +
                  '|' +
                  i +
                  '" style="width:100%;padding:4px 2px;border-radius:6px' +
                  (b
                    ? ';color:var(--bad);font-weight:700;background:color-mix(in srgb,var(--bad) 12%,transparent)'
                    : x.sub
                      ? ';background:color-mix(in srgb,var(--c4) 16%,transparent)'
                      : '') +
                  '" aria-label="' +
                  DAYFULL[dd] +
                  ' period ' +
                  (i + 1) +
                  ': ' +
                  esc(x.sb || 'Free') +
                  '">' +
                  (x.sb ? esc(ttAb(x.sb)) : '<span class="faint">Free</span>') +
                  '<div class="faint" style="font-size:10.5px">' +
                  esc(x.r || '') +
                  '</div></button></td>'
                );
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div>' +
      (cl.length
        ? '<p class="note bad">Red cells: the teacher is busy in another section at that time.</p>'
        : '') +
      '<p class="note">Amber cells have a substitute teacher.</p>';
  } else if (v === 'm') {
    var now = new Date(),
      y = now.getFullYear(),
      mo = now.getMonth(),
      n = new Date(y, mo + 1, 0).getDate(),
      wd = 0,
      off = 0,
      per = 0,
      g = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (x) {
          return '<div class="h">' + x + '</div>';
        })
        .join(''),
      lead = (new Date(y, mo, 1).getDay() + 6) % 7;
    for (var k = 0; k < lead; k++) g += '<div></div>';
    for (var dd = 1; dd <= n; dd++) {
      var iso = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0'),
        dk = DAYS7[(new Date(y, mo, dd).getDay() + 6) % 7],
        hol = HOL.some(function (h) {
          return h.f === iso || (h.f && h.to && h.f <= iso && iso <= h.to);
        }),
        on = SETUP.days[dk] && !hol;
      if (on) {
        wd++;
        per += (T[dk] || []).filter(function (x) {
          return x.sb;
        }).length;
      } else off++;
      g +=
        '<div class="d' +
        (on ? ' ev' : ' hol') +
        (iso === todayIso() ? ' today' : '') +
        '">' +
        dd +
        '</div>';
    }
    body =
      '<div class="card"><div class="cal">' +
      g +
      '</div></div><p class="note">' +
      MNF[mo] +
      ' ' +
      y +
      '. Shaded days follow this timetable. Red days are days off and holidays.</p>' +
      ms([
        [String(wd), 'School days'],
        [String(off), 'Days off'],
        [String(per), 'Periods this month'],
      ]);
  } else
    body =
      tabsH(
        days.map(function (x) {
          return [x, x];
        }),
        d,
        'tt',
      ) +
      cl
        .filter(function (x) {
          return x.d === d;
        })
        .map(function (x) {
          return (
            '<button class="flag" style="width:100%;text-align:left" data-go="ttadd:' +
            x.d +
            '|' +
            x.i +
            '">' +
            ic('alert', 's') +
            '<div><b>Conflict in period ' +
            (x.i + 1) +
            '.</b> ' +
            esc(x.t) +
            ' is also teaching ' +
            esc(x.w) +
            '. <b style="color:var(--c1)">Tap to change</b></div></button>'
          );
        })
        .join('') +
      '<div class="card">' +
      sl
        .map(function (q, i) {
          var x = cell(d, i),
            b = bad(d, i);
          return (
            (q.brk
              ? '<div class="brk">' + q.brk + ', ' + t12(q.bs) + ' – ' + t12(q.s) + '</div>'
              : '') +
            '<button class="ttr' +
            (b ? ' clash' : x.sub ? ' subx' : '') +
            '" data-go="ttadd:' +
            d +
            '|' +
            i +
            '" style="width:100%;text-align:left;color:var(--ink)"><span class="tm" style="width:78px">P' +
            (i + 1) +
            '<br><small style="font-weight:400;white-space:nowrap">' +
            t12(q.s) +
            '</small></span><div class="rm"><h3 style="font-size:14px;font-weight:600">' +
            (x.sb ? esc(x.sb) : 'Free period') +
            '</h3><p class="faint">' +
            (x.sb
              ? (x.t
                  ? esc(x.t) +
                    (x.sub
                      ? ' <span style="color:var(--c4);font-weight:600">(substitute for ' +
                        esc(x.sub) +
                        ')</span>'
                      : ttAbs(x.t, d)
                        ? ' <span style="color:var(--bad);font-weight:600">(absent)</span>'
                        : '')
                  : '<span class="warn">No teacher</span>') +
                ' · Room ' +
                esc(x.r || '—')
              : 'No class') +
            '</p></div><span class="ch">' +
            ic('pen', 's') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>';
  var sent = (TTM[key] || {}).st === 'sent' && stt[1] !== 'Draft, not submitted';
  return {
    title: 'Timetable',
    sub: CLN(c) + '-' + s + ', ' + SCHOOL.year,
    body:
      head +
      '<div class="tabs">' +
      [
        ['d', 'Daily'],
        ['w', 'Weekly'],
        ['m', 'Monthly'],
      ]
        .map(function (x) {
          return (
            '<button class="' +
            (v === x[0] ? 'on' : '') +
            '" data-act="ttv:' +
            x[0] +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      body +
      '<p class="note">Admin creates the timetable, submits it for approval, and the Principal or VP approves and publishes it to staff, students and parents.</p>',
    dock:
      '<div class="btns"><button class="bt" data-act="ttSubmit"' +
      (cl.length || sent ? ' disabled' : '') +
      '>' +
      (cl.length
        ? 'Fix ' + cl.length + ' conflict' + (cl.length > 1 ? 's' : '') + ' to submit'
        : sent
          ? stt[1]
          : 'Submit for approval') +
      '</button></div>',
  };
};
/* Period settings: periods per day, minutes, start time, short break and lunch, for every class */
V['ttcfg'] = function () {
  var cs = ttSel(),
    C = TTCFG || ttCfgDef(),
    sl = cs[0] == null ? [] : ttSlots(cs[0], cs[1]),
    num = function (id, l, v, mn, mx) {
      return field(
        l,
        '<input class="in" type="number" id="' +
          id +
          '" min="' +
          mn +
          '" max="' +
          mx +
          '" value="' +
          v +
          '" inputmode="numeric">',
      );
    };
  return {
    title: 'Period settings',
    sub: 'All classes and sections',
    body:
      '<div class="frm">' +
      '<div class="two">' +
      num('tcN', 'Periods per day', C.n, 1, 12) +
      num('tcD', 'Minutes per period', C.dur, 10, 120) +
      '</div>' +
      field(
        'School starts at',
        '<input class="in" type="time" id="tcS" value="' + esc(C.start || '') + '">',
        1,
      ) +
      '<p class="faint" style="margin:-6px 2px 12px">Leave empty to use each section’s start time from Working days and timings.</p>' +
      '<div class="two">' +
      num('tcBA', 'Break after period', C.brA, 0, 11) +
      num('tcBD', 'Break minutes', C.brD, 0, 60) +
      '</div>' +
      '<div class="two">' +
      num('tcLA', 'Lunch after period', C.luA, 0, 11) +
      num('tcLD', 'Lunch minutes', C.luD, 0, 90) +
      '</div>' +
      '<p class="faint" style="margin:-6px 2px 12px">Enter 0 for no break.</p></div>' +
      '<div class="two" style="margin-bottom:14px"><button class="bt ol" style="margin:0" data-act="ttPer:1">' +
      ic('plus', 's') +
      'Add period</button><button class="bt ol" style="margin:0" data-act="ttPer:-1"' +
      (C.n <= 1 ? ' disabled' : '') +
      '>Remove period</button></div>' +
      (sl.length
        ? sec('Day plan, ' + CLN(cs[0]) + '-' + esc(cs[1])) +
          '<div class="card">' +
          sl
            .map(function (q, i) {
              return (
                (q.brk
                  ? '<div class="brk">' + q.brk + ', ' + t12(q.bs) + ' – ' + t12(q.s) + '</div>'
                  : '') +
                '<div class="ttr"><span class="tm" style="width:78px">P' +
                (i + 1) +
                '</span><div class="rm"><h3 style="font-size:14px;font-weight:600">' +
                t12(q.s) +
                ' – ' +
                t12(q.e) +
                '</h3></div></div>'
              );
            })
            .join('') +
          '</div>' +
          '<p class="faint" style="margin:-4px 2px 12px">School day ends at ' +
          t12(sl[sl.length - 1].e) +
          '.</p>'
        : '') +
      '<p class="note">Applies to every class and section. New periods are filled from each class’s subjects with a free teacher. Timetables already sent for approval go back to draft and must be sent again.</p>',
    dock:
      '<div class="btns">' +
      (TTCFG
        ? '<button class="bt ol" data-act="ttCfgReset">Use section timings</button>'
        : '<button class="bt ol" data-act="back">Cancel</button>') +
      '<button class="bt" data-act="ttCfgSave">Apply</button></div>',
  };
};
/* Teacher availability: who is absent or present on a school day, their free periods, and auto substitutes */
V['ttavail'] = function () {
  var days = ttDays(),
    G = S.seg,
    td = ttToday(),
    d = days.indexOf(G.avD) > -1 ? G.avD : days.indexOf(td) > -1 ? td : days[0],
    cs = ttSel(),
    sl = cs[0] == null ? [] : ttSlots(cs[0], cs[1]),
    L = TCH.filter(function (x) {
      return !x.pend;
    }),
    g = { a: 0, p: 0, n: 0 };
  G.avD = d;
  if (!L.length)
    return {
      title: 'Teacher availability',
      body: '<div class="card empty">No teachers yet. Add teachers first.</div>',
    };
  if (!d)
    return {
      title: 'Teacher availability',
      body: '<div class="card empty">No school days set. Set working days in Academic setup first.</div>',
    };
  L.forEach(function (x) {
    var v = TABS[x.n + '|' + d];
    g[v === 'a' ? 'a' : v === 'p' ? 'p' : 'n']++;
  });
  var abs = L.filter(function (x) {
      return ttAbs(x.n, d);
    }),
    sT = L.some(function (x) {
      return x.n === G.subT;
    })
      ? G.subT
      : (abs[0] || L[0]).n,
    R = G.ttRes && G.ttRes.d === d ? G.ttRes : null;
  return {
    title: 'Teacher availability',
    sub: DAYFULL[d] + (d === td ? ' (today)' : ''),
    body:
      tabsH(
        days.map(function (x) {
          return [x, x];
        }),
        d,
        'avd',
      ) +
      ms([
        [String(g.a), 'Absent'],
        [String(g.p), 'Present'],
        [String(g.n), 'Not marked'],
      ]) +
      sec('Teacher absent? Assign substitutes') +
      '<div class="frm">' +
      field(
        'Absent teacher',
        '<select class="in" id="subT" onchange="S.seg.subT=this.value">' +
          L.map(function (x) {
            return (
              '<option value="' +
              esc(x.n) +
              '"' +
              (x.n === sT ? ' selected' : '') +
              '>' +
              esc(x.n) +
              ' · ' +
              esc(tsubs(x).join(', ')) +
              '</option>'
            );
          }).join('') +
          '</select>',
      ) +
      '<button class="bt w" data-act="ttSubGo">' +
      ic('swap', 's') +
      'Mark absent and assign free teachers</button></div>' +
      (R
        ? '<div class="card pad" style="margin-top:12px;border-left:3px solid ' +
          (R.fail.length ? 'var(--bad)' : 'var(--ok)') +
          '"><p style="font-weight:700;margin-bottom:6px">' +
          esc(R.n) +
          ', ' +
          DAYFULL[R.d] +
          '</p>' +
          (R.out.length
            ? '<p style="font-size:13px;line-height:1.5">Reassigned: ' +
              R.out.map(esc).join(', ') +
              '</p>'
            : '<p class="faint" style="font-size:13px">No classes to reassign on ' +
              DAYFULL[R.d] +
              '.</p>') +
          (R.fail.length
            ? '<p style="font-size:13px;color:var(--bad);margin-top:4px">No free teacher for: ' +
              R.fail.map(esc).join(', ') +
              '</p>'
            : '') +
          (R.out.length
            ? '<button class="bt ol w" style="margin:10px 0 0" data-act="ttSubUndo">Undo, give classes back to ' +
              esc(R.n) +
              '</button>'
            : '') +
          '</div>'
        : '') +
      sec('Teachers on ' + DAYFULL[d]) +
      '<div class="card">' +
      L.map(function (x, i) {
        var stt = ttStatT(x.n, d),
          a = stt[0] === 'no',
          fr = a ? [] : ttFree(x.n, d, sl),
          cur = TABS[x.n + '|' + d] || 'r';
        return (
          '<div class="row" style="flex-wrap:wrap"><span class="ava">' +
          ini(x.n) +
          '</span><div class="rm"><h3>' +
          esc(x.n) +
          '</h3><p>' +
          esc(tsubs(x).join(', ')) +
          '</p><p style="font-size:12px;margin-top:2px">' +
          (a
            ? 'On leave'
            : !sl.length
              ? ''
              : fr.length
                ? fr.length === sl.length
                  ? 'Free all day'
                  : 'Free: ' +
                    fr
                      .map(function (q) {
                        return 'P' + (sl.indexOf(q) + 1);
                      })
                      .join(', ')
                : 'No free periods') +
          '</p></div><span class="rt">' +
          st(stt[0], stt[1]) +
          '</span>' +
          '<div style="display:flex;gap:6px;width:100%;padding:8px 0 0 50px">' +
          [
            ['p', 'Present'],
            ['a', 'Absent'],
            ['r', 'Not marked'],
          ]
            .map(function (o) {
              var on = cur === o[0];
              return (
                '<button class="chip' +
                (on ? ' on' : '') +
                '" aria-pressed="' +
                on +
                '" data-act="ttSt:' +
                o[0] +
                ':' +
                i +
                '" aria-label="' +
                esc(x.n) +
                ', ' +
                o[1] +
                '">' +
                o[1] +
                '</button>'
              );
            })
            .join('') +
          '</div></div>'
        );
      }).join('') +
      '</div>' +
      '<p class="note">Free periods use the period times of ' +
      (sl.length ? CLN(cs[0]) + '-' + esc(cs[1]) : 'the selected class') +
      '. Marking a teacher absent here doesn’t move their classes. Use Assign substitutes for that.</p>',
  };
};
/* change one period: subject (from the class's subjects), teacher, room */
function ttPick(f, v) {
  if (f === 'c') {
    S.seg.ttC = +v;
    S.seg.ttS = null;
  } else S.seg.ttS = v;
  ttSel();
  render(true);
}
function ttE(f, v, nr) {
  var E = S.seg.tte;
  if (!E) return;
  if (f === 'd' || f === 'i') {
    var dd = f === 'd' ? v : E.d,
      ii = f === 'i' ? +v : E.i;
    S.seg.tte = null;
    S.stack[S.stack.length - 1] = 'ttadd:' + dd + '|' + ii;
    return render(true);
  }
  E[f] = v;
  if (f === 'sb') {
    var cs = ttSel(),
      def = v ? subjTeacher(cs[0], v, 0) : null,
      tl = v ? ttTeachers(v) : [];
    E.t = v ? (def && !def.pend && TCH.indexOf(def) > -1 ? def.n : (tl[0] || {}).n) || '' : '';
    E.r = v ? ttRoom(cs[0], cs[1], v) : '';
  }
  if (!nr) render(true);
}
V['ttadd'] = function (a) {
  var cs = ttSel(),
    c = cs[0],
    s = cs[1],
    key = ttKey(c, s),
    T = TT[key],
    days = ttDays(),
    sl = ttSlots(c, s);
  if (!T || !sl.length) {
    S.stack.pop();
    return V['admin.timetable']();
  }
  var q = String(a || '').split('|'),
    d = days.indexOf(q[0]) > -1 ? q[0] : days[0],
    i = Math.max(0, Math.min(+q[1] || 0, sl.length - 1)),
    E = S.seg.tte;
  if (!E || E.key !== key + '|' + d + '|' + i) {
    var cur = (T[d] || [])[i] || { sb: '', t: '', r: '' };
    E = S.seg.tte = { key: key + '|' + d + '|' + i, d: d, i: i, sb: cur.sb, t: cur.t, r: cur.r };
  }
  var subs = subjFor(c, secStream(s) || undefined),
    tl = E.sb ? ttTeachers(E.sb) : [],
    oth = TCH.filter(function (x) {
      return !x.pend && tl.indexOf(x) < 0;
    }),
    w = E.t ? ttBusy(E.t, d, sl[i].s, sl[i].e, key) : null,
    opt = function (x) {
      return (
        '<option value="' +
        esc(x.n) +
        '"' +
        (x.n === E.t ? ' selected' : '') +
        '>' +
        esc(x.n) +
        (tl.indexOf(x) > -1 ? '' : ' · ' + esc(tsubs(x).join(', '))) +
        '</option>'
      );
    };
  return {
    title: 'Change a period',
    sub: CLN(c) + '-' + s + ' · ' + DAYFULL[d] + ', period ' + (i + 1),
    body:
      '<div class="two">' +
      field(
        'Day',
        '<select class="in" onchange="ttE(\'d\',this.value)">' +
          days
            .map(function (x) {
              return (
                '<option value="' +
                x +
                '"' +
                (x === d ? ' selected' : '') +
                '>' +
                DAYFULL[x] +
                '</option>'
              );
            })
            .join('') +
          '</select>',
      ) +
      field(
        'Period',
        '<select class="in" onchange="ttE(\'i\',this.value)">' +
          sl
            .map(function (p, k) {
              return (
                '<option value="' +
                k +
                '"' +
                (k === i ? ' selected' : '') +
                '>P' +
                (k + 1) +
                ' · ' +
                t12(p.s) +
                '</option>'
              );
            })
            .join('') +
          '</select>',
      ) +
      '</div>' +
      field(
        'Subject',
        '<select class="in" onchange="ttE(\'sb\',this.value)"><option value="">Free period</option>' +
          subs
            .map(function (x) {
              return '<option' + (x === E.sb ? ' selected' : '') + '>' + esc(x) + '</option>';
            })
            .join('') +
          '</select>',
      ) +
      (E.sb
        ? field(
            'Teacher',
            '<select class="in" onchange="ttE(\'t\',this.value)"><option value="">No teacher yet</option>' +
              (tl.length
                ? '<optgroup label="' +
                  esc(E.sb) +
                  ' teachers">' +
                  tl.map(opt).join('') +
                  '</optgroup>'
                : '') +
              '<optgroup label="' +
              (tl.length ? 'Other teachers' : 'All teachers') +
              '">' +
              oth.map(opt).join('') +
              '</optgroup></select>',
          ) +
          field(
            'Room',
            '<input class="in" value="' +
              esc(E.r || '') +
              '" placeholder="e.g. R-204, Lab 1, Ground" oninput="ttE(\'r\',this.value,1)">',
          )
        : '') +
      (w
        ? '<div class="flag">' +
          ic('alert', 's') +
          '<div><b>' +
          esc(E.t) +
          ' is busy.</b> Already teaching ' +
          esc(w) +
          '. Choose another teacher.</div></div>'
        : '') +
      (E.t && !w && ttAbs(E.t, d)
        ? '<div class="flag">' +
          ic('alert', 's') +
          '<div><b>' +
          esc(E.t) +
          ' is marked absent on ' +
          DAYFULL[d] +
          '.</b> Choose another teacher.</div></div>'
        : '') +
      '<p class="note">' +
      t12(sl[i].s) +
      ' – ' +
      t12(sl[i].e) +
      '. Only ' +
      CLN(c) +
      (secStream(s) ? ' ' + esc(stLabel(secStream(s))) : '') +
      ' subjects are offered. Teachers are checked against every other section’s timetable.</p>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="ttSave"' +
      (w ? ' disabled' : '') +
      '>Save period</button></div>',
  };
};

var PFEES = [
  ['Aarav Bhoyar', '8-B', 'Tuition, term 2', 14500, '15 Dec'],
  ['Kavya Barde', '8-B', 'Tuition, term 2', 14500, '15 Dec'],
  ['Rohan Kawle', '9-C', 'Tuition, term 1', 12800, '15 Sep'],
  ['Saanvi Raut', '9-A', 'Transport', 2400, '31 Dec'],
  ['Om Meshram', '10-A', 'Laboratory', 1500, '15 Dec'],
  ['Mihika Thool', '4-B', 'Admission fee', 5000, '30 Nov'],
  ['Kabir Sahu', '7-A', 'Tuition, term 2', 11200, '15 Nov'],
];
/* Fee structure: admin picks a class, ticks fee types, enters amounts; total is calculated and saved for that class */
var FEE_T = [
  'Admission Fee',
  'Tuition Fee',
  'Annual Charges',
  'Development Fee',
  'Examination Fee',
];
var FSST = {}; /* class -> pending | approved | rejected; missing means approved (seed data) */
var FEESTR = {
  8: {
    'Admission Fee': 5000,
    'Tuition Fee': 29000,
    'Annual Charges': 4500,
    'Examination Fee': 2000,
  },
  10: {
    'Tuition Fee': 34000,
    'Annual Charges': 5000,
    'Development Fee': 3000,
    'Examination Fee': 2500,
  },
};
function inr(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}
function fsCls() {
  var o = ['Nursery', 'LKG', 'UKG'],
    e = [];
  CLS12.forEach(function (c) {
    if (c > 12 && o.indexOf(CNAME[c]) < 0 && e.indexOf(CNAME[c]) < 0)
      (CPOS[c] === 'start' ? o : e).push(CNAME[c]);
  });
  for (var i = 1; i <= 12; i++) o.push(String(i));
  return o.concat(e);
}
function fsL(k) {
  return /^\d+$/.test(String(k)) ? 'Class ' + k : String(k);
}
function fsOrd(a, b) {
  var L = fsCls();
  return L.indexOf(String(a)) - L.indexOf(String(b));
}
function fsTotal(o) {
  return Object.keys(o).reduce(function (t, k) {
    return t + (+o[k] || 0);
  }, 0);
}
function fsPick(c) {
  var G = S.seg;
  G.fsC = c;
  G.fs = {};
  var s = FEESTR[c];
  if (s)
    Object.keys(s).forEach(function (k) {
      G.fs[k] = String(s[k]);
    });
}
V['feestr'] = function () {
  var G = S.seg,
    F = G.fs || (G.fs = {}),
    c = G.fsC || '',
    cls = fsCls();
  var on = FEE_T.filter(function (k) {
      return k in F;
    }),
    tot = fsTotal(F),
    saved = Object.keys(FEESTR).sort(fsOrd);
  return {
    title: 'Fee Structure',
    sub: SCHOOL.year,
    body:
      '<select class="in" id="fsC"><option value=""' +
      (c ? '' : ' selected') +
      ' disabled hidden>Select Class</option>' +
      cls
        .map(function (i) {
          return (
            '<option value="' +
            esc(i) +
            '"' +
            (String(i) === String(c) ? ' selected' : '') +
            '>' +
            esc(fsL(i)) +
            '</option>'
          );
        })
        .join('') +
      '</select>' +
      (c
        ? (FEESTR[c]
            ? '<p class="faint" style="margin:-4px 2px 12px">Saved structure for ' +
              fsL(c) +
              ' loaded. Change it and save again.</p>'
            : '') +
          '<div class="card fst"><div class="fsh">Fee Type</div>' +
          FEE_T.map(function (k) {
            var o = k in F;
            return (
              '<div class="fsr' +
              (o ? ' on' : '') +
              '"><label><input type="checkbox" data-fst="' +
              k +
              '"' +
              (o ? ' checked' : '') +
              '><span>' +
              k +
              '</span></label>' +
              (o
                ? '<div class="fsa"><span>₹</span><input class="in" inputmode="numeric" data-fsa="' +
                  k +
                  '" value="' +
                  esc(F[k]) +
                  '" placeholder="Enter amount" aria-label="' +
                  k +
                  ' amount"></div>'
                : '') +
              '</div>'
            );
          }).join('') +
          (G.fsAdd
            ? '<div class="fsr fsnew"><input class="in" id="fsNew" maxlength="40" placeholder="Fee name, e.g. Transport Fee"><div class="btns" style="margin-top:8px"><button class="bt ol" data-act="fsaddx">Cancel</button><button class="bt" data-act="fsaddok">Add fee</button></div></div>'
            : '<button class="fsr fsplus" data-act="fsadd">' +
              ic('plus', 's') +
              'Add other fee</button>') +
          '</div>' +
          '<div class="card pad fstot"><span>Total fee for ' +
          fsL(c) +
          '<small id="fsN">' +
          on.length +
          ' fee type' +
          (on.length === 1 ? '' : 's') +
          ' selected</small></span><b id="fsTot">' +
          inr(tot) +
          '</b></div>'
        : '<p class="faint" style="margin:-4px 2px 14px">Select a class to add its fee structure.</p>') +
      (saved.length
        ? sec('Saved fee structures') +
          card(
            saved.map(function (k) {
              var s = FEESTR[k],
                ss = FSST[k] || 'approved',
                sl = {
                  pending: ['wait', 'Pending approval'],
                  approved: ['ok', 'Approved'],
                  rejected: ['no', 'Rejected'],
                }[ss];
              return (
                '<button class="row" data-act="fsopen:' +
                k +
                '"><span class="ava sq">' +
                (/^\d+$/.test(k) ? k : k.slice(0, 2)) +
                '</span><div class="rm"><h3>' +
                fsL(k) +
                '</h3><p>' +
                Object.keys(s).join(', ') +
                '</p><p>' +
                st(sl[0], sl[1]) +
                '</p></div><span class="rt">' +
                inr(fsTotal(s)) +
                '<small>per year</small></span><span class="ch">' +
                ic('ch', 's') +
                '</span></button>'
              );
            }),
          )
        : '') +
      '<p class="note">Saved fee structures go to the Principal for approval. They apply to students only after approval.</p>',
    dock: c
      ? '<div class="btns"><button class="bt" data-act="fssave">Save Fee Structure</button></div>'
      : '',
  };
};
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id === 'fsC') {
    fsPick(t.value);
    render(true);
  }
  if (t.dataset && t.dataset.fst) {
    var F = S.seg.fs;
    if (t.checked) F[t.dataset.fst] = '';
    else delete F[t.dataset.fst];
    render(true);
    if (t.checked) {
      var a = document.querySelector('[data-fsa="' + t.dataset.fst + '"]');
      if (a) a.focus();
    }
  }
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (!t.dataset || !t.dataset.fsa) return;
  t.value = t.value.replace(/\D/g, '').slice(0, 7);
  t.classList.remove('err');
  S.seg.fs[t.dataset.fsa] = t.value;
  var b = $('#fsTot');
  if (b) b.textContent = inr(fsTotal(S.seg.fs));
});
function ddClose(keep) {
  [].forEach.call(document.querySelectorAll('.ddl'), function (l) {
    if (l.hidden || (keep && keep.contains(l))) return;
    l.hidden = true;
    var b = l.parentNode.querySelector('.ddb');
    if (b) b.setAttribute('aria-expanded', 'false');
  });
}
document.addEventListener(
  'click',
  function (ev) {
    ddClose(ev.target.closest && ev.target.closest('.dd'));
  },
  true,
);
document.addEventListener('keydown', function (ev) {
  var l = document.querySelector('.ddl:not([hidden])');
  if (!l) return;
  if (ev.key === 'Escape') {
    ddClose();
    var eb = l.parentNode.querySelector('.ddb');
    if (eb) eb.focus();
    return;
  }
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    var B = [].slice.call(l.querySelectorAll('button')),
      i = B.indexOf(document.activeElement);
    i = ev.key === 'ArrowDown' ? Math.min(B.length - 1, i + 1) : Math.max(0, i - 1);
    B[i].focus();
  }
});
function nowAt() {
  var d = new Date();
  return (
    d.getDate() +
    ' ' +
    MN[d.getMonth()] +
    ', ' +
    d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase()
  );
}
function t12(v) {
  var p = v.split(':'),
    h = +p[0];
  return (h % 12 || 12) + ':' + p[1] + ' ' + (h < 12 ? 'AM' : 'PM');
}
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id === 'exT') {
    t.classList.remove('err');
    var c = $('#exTC');
    if (c) {
      c.hidden = t.value !== 'custom';
      if (!c.hidden) $('#exTs').focus();
    }
  }
  if (
    t.id === 'exTs' ||
    t.id === 'exTe' ||
    t.id === 'exSub' ||
    t.id === 'exD' ||
    t.id === 'exN' ||
    t.id === 'exC' ||
    t.id === 'exS'
  )
    t.classList.remove('err');
});
document.addEventListener('keydown', function (ev) {
  if (ev.target.id === 'fsNew' && ev.key === 'Enter') {
    ev.preventDefault();
    act('fsaddok');
  }
});
V['admin.fees'] = function () {
  var f = function (n) {
      return '₹' + n.toLocaleString('en-IN');
    },
    tot = PFEES.reduce(function (t, x) {
      return t + x[3];
    }, 0),
    od = PFEES.filter(function (x) {
      return x[4] === '15 Sep' || x[4] === '15 Nov';
    }).length;
  return {
    title: 'Pending fees',
    sub: SCHOOL.year,
    body:
      '<button class="bt w" data-go="feestr">' +
      ic('plus', 's') +
      'Add Fee Structure</button>' +
      ms([
        [f(tot), 'Total pending'],
        [String(PFEES.length), 'Students'],
        [String(od), 'Overdue'],
      ]) +
      card(
        PFEES.map(function (x) {
          var o = x[4] === '15 Sep' || x[4] === '15 Nov';
          return row({
            av: ini(x[0]),
            t: x[0],
            d: x[1] + ' · ' + x[2] + ' · due ' + x[4],
            end:
              f(x[3]) +
              '<small class="' +
              (o ? 'bad' : '') +
              '">' +
              (o ? 'Overdue' : 'Pending') +
              '</small>',
          });
        }),
      ),
  };
};

/* ============ Academic setup (admin): year, working days, classes, sections, subjects ============ */
var SETUP = {
  start: '2026-04-01',
  end: '2027-03-31',
  days: { Mon: 1, Tue: 1, Wed: 1, Thu: 1, Fri: 1, Sat: 1, Sun: 0 },
  sat2: false,
  sat4: false,
  from: '07:45',
  to: '14:15',
  slots: [],
  newYear: false,
  stf: [
    {
      id: 's1',
      n: 'Teaching staff',
      from: '07:30',
      to: '14:45',
      who: 'Teaching staff',
      full: false,
    },
    {
      id: 's2',
      n: 'Office staff, full-time',
      from: '09:00',
      to: '17:30',
      who: 'Non-teaching staff',
      full: true,
    },
  ],
};
var SCHOOL_YEAR0 = SCHOOL.year;
/* Timings.
   SETUP.tim  : student timing schedules [{id,n,from,to}]. The first one is the default every class follows.
   SETUP.ctim : class default, {classId: timingId}. SETUP.stim: section override, {'classId|section': timingId}.
   A student has no timing of their own: they follow their section (secTim), which follows its class unless overridden.
   SETUP.stf  : staff schedules [{id,n,from,to,who,full}], kept apart from student timings.
   SETUP.from/to stay equal to the default student timing, for period times and older screens. */
function timInit() {
  if (!SETUP.tim || !SETUP.tim.length)
    SETUP.tim = [
      {
        id: 't1',
        n: 'Regular school timing',
        from: SETUP.from || '07:45',
        to: SETUP.to || '14:15',
      },
    ].concat(
      (SETUP.slots || []).map(function (z, i) {
        return { id: 't' + (i + 2), n: z.n, from: z.from, to: z.to };
      }),
    );
  if (!SETUP.ctim) SETUP.ctim = {};
  if (!SETUP.stim) SETUP.stim = {};
  if (!SETUP.stf) SETUP.stf = [];
  SETUP.from = SETUP.tim[0].from;
  SETUP.to = SETUP.tim[0].to;
}
timInit();
function timById(id) {
  return SETUP.tim.find(function (t) {
    return t.id === id;
  });
}
function clsTim(c) {
  return timById(SETUP.ctim[c]) || SETUP.tim[0];
}
function secTim(c, s) {
  var o = timById(SETUP.stim[c + '|' + s]);
  if (o) return { t: o, src: 'section' };
  if (timById(SETUP.ctim[c])) return { t: clsTim(c), src: 'class' };
  return { t: SETUP.tim[0], src: 'default' };
}
function stuTim(x) {
  return secTim(x.c, x.s).t;
}
function timLine(t) {
  return t12(t.from) + ' – ' + t12(t.to);
}
function timUsers(id) {
  var L = [];
  CLS12.forEach(function (c) {
    if (SETUP.ctim[c] === id) L.push(CLN(c));
    SEC(c).forEach(function (s) {
      if (SETUP.stim[c + '|' + s] === id) L.push(CLN(c) + '-' + s);
    });
  });
  return L;
}
function hrs(f, t) {
  var a = f.split(':'),
    b = t.split(':'),
    m = +b[0] * 60 + +b[1] - (+a[0] * 60 + +a[1]);
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
}
/* Academic year status from today's date: a year that started in the past is Active while today is inside it */
function yrStat() {
  var s0 = SETUP.start,
    e0 = SETUP.end,
    t = todayIso();
  if (!s0 || !e0) return ['wait', 'Not set'];
  return t < s0 ? ['info', 'Upcoming'] : t > e0 ? ['', 'Completed'] : ['ok', 'Active'];
}
/* Class and section changes need Principal (or VP) approval. Each request is kept in CHG; nothing in it is live until approved,
   and approving checks it again against the live setup, so an approved configuration is never overwritten by a stale request.
   A rejected request keeps its reason and can be edited and sent again, or withdrawn. */
var CHG = [],
  CHG_OP = {
    addClass: 'New class',
    addSec: 'New section',
    editClass: 'Class change',
    delClass: 'Delete class',
    editSec: 'Section rename',
    delSec: 'Delete section',
  };
function chgMine() {
  return CHG.filter(function (x) {
    return !!x.fresh === ADM_FRESH;
  });
}
function chgPend(f) {
  return chgMine().filter(function (x) {
    return x.status === 'pending' && f(x);
  });
}
function chgLabel(x) {
  var d = x.d;
  return x.op === 'addClass'
    ? d.nm + ' · ' + d.sl.join(', ')
    : x.op === 'addSec'
      ? CLN(d.c) + '-' + d.v
      : x.op === 'editClass'
        ? d.old +
          (d.nm !== d.old ? ' → ' + d.nm : '') +
          (d.sl ? ' · sections ' + d.sl.join(', ') : '')
        : x.op === 'delClass'
          ? d.old
          : x.op === 'editSec'
            ? CLN(d.c) + '-' + d.s + ' → ' + d.nv
            : CLN(d.c) + '-' + d.s;
}
function chgDetail(x) {
  var d = x.d;
  return {
    addClass: function () {
      return (
        'Add ' +
        d.nm +
        ' with ' +
        (d.strm ? 'stream sections ' : 'sections ') +
        d.sl
          .map(function (z) {
            return d.cap && d.cap[z] != null ? z + ' (' + d.cap[z] + ' students)' : z;
          })
          .join(', ') +
        '. ' +
        (d.ssubs
          ? Object.keys(d.ssubs)
              .map(function (z) {
                return z + ' subjects: ' + (d.ssubs[z].join(', ') || 'none yet');
              })
              .join('. ') + '. '
          : d.subs
            ? 'Subjects: ' + (d.subs.join(', ') || 'none yet') + '. '
            : '') +
        'It becomes available for subjects, timings, attendance and admissions only after approval.'
      );
    },
    addSec: function () {
      return 'Add section ' + d.v + ' to ' + CLN(d.c) + '.';
    },
    editClass: function () {
      return (
        'Change ' +
        d.old +
        (d.nm !== d.old ? ': rename to ' + d.nm : '') +
        (d.sl ? '; sections become ' + d.sl.join(', ') : '') +
        '.'
      );
    },
    delClass: function () {
      return (
        'Delete ' + d.old + ' and its sections (' + d.secs.join(', ') + '). It has no students.'
      );
    },
    editSec: function () {
      return (
        'Rename section ' + CLN(d.c) + '-' + d.s + ' to ' + d.nv + '. Its students move with it.'
      );
    },
    delSec: function () {
      return 'Delete section ' + CLN(d.c) + '-' + d.s + '. It has no students.';
    },
  }[x.op]();
}
function chgAppr(x) {
  return {
    id: x.apr,
    tag: 'Setup',
    type: CHG_OP[x.op] + ': ' + chgLabel(x),
    by: 'Kavita Joshi',
    role: 'Admin',
    scope: 'Academic setup · classes and sections',
    cls: chgLabel(x),
    date: x.at,
    status: x.status,
    detail: chgDetail(x),
    docs: '—',
    chg: x.id,
    fresh: x.fresh ? 1 : 0,
    comment: x.reason,
    decidedBy: x.by2,
    decidedRole: x.role2,
    decidedAt: x.at2,
  };
}
function chgSend(op, d, x) {
  var aid =
    'APR-SET-' +
    (Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36))
      .toUpperCase()
      .slice(-6);
  if (!x) {
    x = { id: 'CH' + Date.now().toString(36) + CHG.length, op: op, fresh: ADM_FRESH };
    CHG.push(x);
  }
  x.d = d;
  x.status = 'pending';
  x.reason = '';
  x.by2 = x.role2 = x.at2 = '';
  x.apr = aid;
  x.at = nowAt();
  APPROVALS.unshift(chgAppr(x));
  render(true);
  return toast(CHG_OP[op] + ' sent to the Principal for approval');
}
function chgLoad(list) {
  CHG = CHG.filter(function (x) {
    return !x.fresh;
  }).concat(list);
  APPROVALS = APPROVALS.filter(function (a) {
    return !a.fresh;
  });
  list.forEach(function (x) {
    if (x.apr) APPROVALS.unshift(chgAppr(x));
  });
}
/* Applies an approved request to the live setup. Returns '' or the reason it can no longer be applied. */
function chgApply(x) {
  var d = x.d;
  if (x.op === 'addClass') {
    if (
      CLS12.some(function (c) {
        return CLN(c).toLowerCase() === d.nm.toLowerCase();
      })
    )
      return d.nm + ' already exists';
    if (d.cn) {
      if (CLS12.indexOf(d.cn) > -1) return CLN(d.cn) + ' already exists';
      var cn = d.cn;
      SECX[cn] = d.sl.slice();
      SUBJ_NEW[cn] = 1;
      if (d.strm) {
        CSUBJS[cn] = {};
        streamsOf(cn).forEach(function (z) {
          CSUBJS[cn][z] = [];
        });
      } else CSUBJ[cn] = [];
      var at = 0;
      while (
        at < CLS12.length &&
        !(CLS12[at] <= 12 && CLS12[at] > cn) &&
        !(CLS12[at] > 12 && CPOS[CLS12[at]] === 'end')
      )
        at++;
      CLS12.splice(at, 0, cn);
    } else {
      var id = Math.max(12, Math.max.apply(null, CLS12.concat([12]))) + 1,
        pos = /^(nursery|lkg|ukg|play ?group|pre.?primary)/i.test(d.nm) ? 'start' : 'end';
      CNAME[id] = d.nm;
      CPOS[id] = pos;
      SUBJ_NEW[id] = 1;
      SECX[id] = d.sl.slice();
      CSUBJ[id] = [];
      if (pos === 'start') {
        var a2 = 0;
        while (a2 < CLS12.length && CPOS[CLS12[a2]] === 'start') a2++;
        CLS12.splice(a2, 0, id);
      } else CLS12.push(id);
    }
    var nc =
        d.cn ||
        CLS12.filter(function (c) {
          return CLN(c).toLowerCase() === d.nm.toLowerCase();
        })[0],
      addS = function (L) {
        L.forEach(function (z) {
          if (SUBJ.indexOf(z) < 0) {
            SUBJ.push(z);
            if (SUBJ_CUSTOM.indexOf(z) < 0) SUBJ_CUSTOM.push(z);
          }
        });
        return L.slice();
      };
    (d.xs || []).forEach(function (z) {
      if (XSTR.indexOf(z) < 0) XSTR.push(z);
    });
    if (d.subs) CSUBJ[nc] = addS(d.subs);
    if (d.ssubs) {
      CSUBJS[nc] = {};
      Object.keys(d.ssubs).forEach(function (z) {
        CSUBJS[nc][z] = addS(d.ssubs[z]);
      });
    }
    if (d.cap)
      Object.keys(d.cap).forEach(function (z) {
        SECCAP[nc + '|' + z] = d.cap[z];
      });
    fsMark('cls');
  } else if (x.op === 'addSec') {
    if (CLS12.indexOf(d.c) < 0) return 'the class no longer exists';
    if (
      SEC(d.c).some(function (z) {
        return z.toLowerCase() === d.v.toLowerCase();
      })
    )
      return 'section ' + d.v + ' already exists';
    var cur = SEC(d.c).slice(),
      st = secStream(d.v),
      at2 = -1;
    cur.forEach(function (z, j) {
      if (st && secStream(z) === st) at2 = j;
    });
    if (at2 > -1) cur.splice(at2 + 1, 0, d.v);
    else cur.push(d.v);
    SECX[d.c] = cur;
  } else if (x.op === 'editClass') {
    if (CLS12.indexOf(d.c) < 0) return 'the class no longer exists';
    if (
      CLS12.some(function (c) {
        return c !== d.c && CLN(c).toLowerCase() === d.nm.toLowerCase();
      })
    )
      return d.nm + ' already exists';
    if (d.sl) {
      var gone = SEC(d.c).filter(function (z) {
        return (
          d.sl.indexOf(z) < 0 &&
          STU.some(function (y) {
            return y.c === d.c && y.s === z;
          })
        );
      });
      if (gone.length) return 'section ' + gone[0] + ' now has students';
      SEC(d.c).forEach(function (z) {
        if (d.sl.indexOf(z) < 0) delete SETUP.stim[d.c + '|' + z];
      });
      SECX[d.c] = d.sl.slice();
    }
    if (d.nm === 'Class ' + d.c) delete CNAME[d.c];
    else CNAME[d.c] = d.nm;
  } else if (x.op === 'delClass') {
    var ix = CLS12.indexOf(d.c);
    if (ix < 0) return 'the class no longer exists';
    if (
      STU.some(function (y) {
        return y.c === d.c;
      })
    )
      return CLN(d.c) + ' now has students';
    if (CLS12.length < 2) return 'the school needs at least one class';
    CLS12.splice(ix, 1);
    [CNAME, CPOS, SECX, CSUBJ, CSUBJS, SUBJ_NEW, SETUP.ctim].forEach(function (o) {
      delete o[d.c];
    });
    [SETUP.stim, SUBJA].forEach(function (o) {
      Object.keys(o).forEach(function (k) {
        if (k.split('|')[0] === String(d.c)) delete o[k];
      });
    });
    if (S.seg.setC === d.c) delete S.seg.setC;
  } else if (x.op === 'editSec') {
    if (SEC(d.c).indexOf(d.s) < 0) return 'section ' + d.s + ' no longer exists';
    if (
      SEC(d.c).some(function (z) {
        return z !== d.s && z.toLowerCase() === d.nv.toLowerCase();
      })
    )
      return 'section ' + d.nv + ' already exists';
    SECX[d.c] = SEC(d.c).map(function (z) {
      return z === d.s ? d.nv : z;
    });
    STU.forEach(function (y) {
      if (y.c === d.c && y.s === d.s) y.s = d.nv;
    });
    var k0 = d.c + '|' + d.s;
    if (SETUP.stim[k0]) {
      SETUP.stim[d.c + '|' + d.nv] = SETUP.stim[k0];
      delete SETUP.stim[k0];
    }
  } else if (x.op === 'delSec') {
    if (SEC(d.c).indexOf(d.s) < 0) return 'section ' + d.s + ' no longer exists';
    if (SEC(d.c).length < 2) return CLN(d.c) + ' needs at least one section';
    if (
      STU.some(function (y) {
        return y.c === d.c && y.s === d.s;
      })
    )
      return 'section ' + d.s + ' now has students';
    SECX[d.c] = SEC(d.c).filter(function (z) {
      return z !== d.s;
    });
    delete SETUP.stim[d.c + '|' + d.s];
  }
  return '';
}
/* Principal / VP decision on a setup request. Loads the school the request belongs to, applies it if approved. */
function chgDecide(it, k, c) {
  var cid = it.chg,
    x = CHG.find(function (y) {
      return y.id === cid;
    });
  if (!x) return { err: 'this request no longer exists' };
  if (!!x.fresh !== ADM_FRESH) {
    admMode(!!x.fresh);
    x = CHG.find(function (y) {
      return y.id === cid;
    });
    it =
      APPROVALS.find(function (a) {
        return a.id === it.id;
      }) || it;
    if (!x) return { err: 'this request no longer exists' };
  }
  if (x.apr !== it.id) return { err: 'a newer version of this request was sent' };
  if (k === 'approve') {
    var e = chgApply(x);
    if (e) return { err: e };
  }
  x.status = k === 'approve' ? 'approved' : 'rejected';
  x.reason = c || '';
  x.by2 = ROLES[S.role].person;
  x.role2 = ROLES[S.role].name;
  x.at2 = nowAt();
  setupPersist();
  return { it: it };
}
function chgRow(x) {
  var sm = {
    pending: ['wait', 'Pending'],
    approved: ['ok', 'Approved'],
    rejected: ['no', 'Rejected'],
  }[x.status];
  var d =
    x.status === 'pending'
      ? 'Sent ' + x.at + ' · waiting for the Principal'
      : x.status === 'rejected'
        ? 'Rejected by ' + esc(x.by2 || 'Principal') + ': ' + esc(x.reason || 'No reason given')
        : 'Approved by ' + esc(x.by2 || 'Principal');
  return (
    '<button class="row" data-act="chgOpen:' +
    x.id +
    '"><span class="ava sq">' +
    ic(x.status === 'approved' ? 'tick' : x.status === 'rejected' ? 'alert' : 'clock', 's') +
    '</span><div class="rm"><h3>' +
    CHG_OP[x.op] +
    ': ' +
    esc(chgLabel(x)) +
    '</h3><p>' +
    d +
    '</p></div><span class="rt">' +
    st(sm[0], sm[1]) +
    '</span><span class="ch">' +
    ic('ch', 's') +
    '</span></button>'
  );
}
/* Prototype only: approve a pending setup request without switching to the Principal. It goes through the same checks as a real approval. */
function chgRowB(x) {
  return (
    chgRow(x) +
    (x.status === 'pending'
      ? '<div style="padding:0 14px 12px"><button class="bt ol w" style="margin:0" data-act="chgBypass:' +
        x.id +
        '">' +
        ic('tick', 's') +
        'Approve now (prototype bypass)</button></div>'
      : '')
  );
}
function chgBypass(id) {
  var x = CHG.find(function (y) {
    return y.id === id;
  });
  if (!x || x.status !== 'pending') return toast('This request is no longer pending');
  var it = APPROVALS.find(function (a) {
      return a.id === x.apr;
    }),
    e = chgApply(x);
  if (e) return toast('Can’t approve: ' + e);
  x.status = 'approved';
  x.reason = '';
  x.by2 = 'Prototype bypass';
  x.role2 = 'Principal';
  x.at2 = nowAt();
  if (it) {
    it.status = 'approved';
    it.decidedBy = 'Prototype bypass';
    it.decidedRole = 'Principal';
    it.decidedAt = x.at2;
    it.comment = '';
  }
  setupPersist();
  closeSheet();
  render(true);
  return toast(CHG_OP[x.op] + ' approved (prototype bypass)');
}
function chgList() {
  var L = chgMine();
  return L.length ? card(L.slice().reverse().map(chgRowB)) : '';
}
function chgSecParse(v, strm) {
  var o = [],
    bad = '';
  v.split(/\s*,\s*/).forEach(function (z) {
    z = z.replace(/-/g, '').trim().replace(/\s+/g, ' ');
    if (!z) return;
    if (strm) {
      var m = /^(science|commerce|arts) ([a-z])$/i.exec(z);
      if (!m) {
        bad = z;
        return;
      }
      z = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2].toUpperCase();
    } else if (z.length === 1) z = z.toUpperCase();
    if (
      !o.some(function (y) {
        return y.toLowerCase() === z.toLowerCase();
      })
    )
      o.push(z);
  });
  return { L: o, bad: bad };
}
var DAYS7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  DAYFULL = {
    Mon: 'Monday',
    Tue: 'Tuesday',
    Wed: 'Wednesday',
    Thu: 'Thursday',
    Fri: 'Friday',
    Sat: 'Saturday',
    Sun: 'Sunday',
  };
/* subjFor(c): subjects of a class. For a class with streams, subjFor(c,stream) is that stream's list and subjFor(c) is all streams together.
   Classes made from Add class (SUBJ_NEW) start with none; the admin picks them. */
function subjFor(c, st) {
  var sts = streamsOf(c);
  if (sts.length) {
    if (st)
      return (CSUBJS[c] && CSUBJS[c][st]) || (SUBJ_NEW[c] ? [] : (SUB_STR_DEF[st] || []).slice());
    var u = [];
    sts.forEach(function (s) {
      subjFor(c, s).forEach(function (x) {
        if (u.indexOf(x) < 0) u.push(x);
      });
    });
    return u;
  }
  if (CSUBJ[c]) return CSUBJ[c];
  return c <= 5
    ? ['English', 'Hindi', 'Marathi', 'Mathematics', 'Science', 'Art', 'Physical education']
    : c <= 10
      ? [
          'English',
          'Hindi',
          'Marathi',
          'Mathematics',
          'Science',
          'Social Science',
          'Computer',
          'Physical education',
        ]
      : ['English', 'Mathematics', 'Science', 'Computer', 'Commerce', 'Physical education'];
}
/* Subject teachers the admin assigns by hand: SUBJA['8|Mathematics']={t:teacher name,d:['Mon',...],p:period no.}.
   Classes added from Add class (SUBJ_NEW) start with no teachers; the original classes keep their sample teachers until changed. */
var SUBJA = {},
  SUBJ_NEW = {};
function CLS12_ALL() {
  var o = [];
  for (var i = 1; i <= 12; i++) o.push('Class ' + i);
  return o;
}
function perTime(p) {
  var q = SETUP.from.split(':'),
    m = +q[0] * 60 + +q[1] + (p - 1) * 45,
    f = function (x) {
      return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
    };
  return t12(f(m)) + ' – ' + t12(f(m + 45));
}
function subjTeacher(c, sub, k) {
  var sa = SUBJA[c + '|' + sub];
  if (sa) return sa.o || { n: sa.t, sub: sub };
  if (SUBJ_NEW[c]) return null;
  var lv = tLv(c),
    A = TCH.filter(function (x) {
      return x.lv === lv && x.sub.indexOf(sub) > -1;
    });
  if (!A.length)
    A = TCH.filter(function (x) {
      return x.lv === lv;
    });
  return A.length ? A[(k || 0) % A.length] : null;
}
function daysLine() {
  var on = DAYS7.filter(function (d) {
    return SETUP.days[d];
  });
  var t =
    on.length === 6 && !SETUP.days.Sun
      ? 'Monday to Saturday'
      : on.length === 5 && !SETUP.days.Sat && !SETUP.days.Sun
        ? 'Monday to Friday'
        : on.join(', ');
  var off = [SETUP.sat2 ? '2nd' : '', SETUP.sat4 ? '4th' : ''].filter(Boolean);
  return t + (SETUP.days.Sat && off.length ? ', ' + off.join(' and ') + ' Saturday off' : '');
}
function secCount() {
  return CLS12.reduce(function (s, c) {
    return s + SEC(c).length;
  }, 0);
}
function secRoom(c, s) {
  return (
    'R-' +
    (c <= 5 ? 1 : c <= 10 ? 2 : 3) +
    String(c).padStart(2, '0').slice(-1) +
    (SEC(c).indexOf(s) + 1)
  );
}
/* First-run setup: after a school is registered, the Admin's first login opens Academic setup with a checklist.
   "Finish setup" marks it done; from then on login goes straight to the Dashboard. Kept in this browser. */
var FS_K = 'vps-setup',
  FS = { pending: true, year: false, days: false, cls: false };
try {
  var fsv = JSON.parse(localStorage.getItem(FS_K) || 'null');
  if (fsv) FS = fsv;
} catch (_) {}
/* ADM_FRESH: the signed-in admin belongs to the new school (setup from scratch). Its whole setup (classes, sections, streams,
   subjects, academic year, working days, checklist) is saved in this browser under the school code, so progress survives
   sign-out and refresh. The sample school is never saved over. */
var ADM_FRESH = false,
  SET_K = 'vps-acad-' + SCHOOL.code,
  SETUP0 = null;
function fsSave() {
  if (ADM_FRESH) return setupPersist();
  try {
    localStorage.setItem(FS_K, JSON.stringify(FS));
  } catch (_) {}
}
function fsMark(k) {
  if (FS.pending && !FS[k]) {
    FS[k] = true;
    fsSave();
  }
}
function fsAfterLogin(role) {
  if (role === 'admin' && FS.pending) {
    S.tab = 'home';
    S.stack = ['setup'];
  }
}
function setupPersist() {
  if (!ADM_FRESH) return;
  try {
    localStorage.setItem(
      SET_K,
      JSON.stringify({
        school: SCHOOL.code,
        year: SCHOOL.year,
        cls: CLS12,
        cname: CNAME,
        cpos: CPOS,
        secx: SECX,
        csubj: CSUBJ,
        csubjs: CSUBJS,
        subjNew: SUBJ_NEW,
        custom: SUBJ_CUSTOM,
        xstr: XSTR,
        seccap: SECCAP,
        setup: SETUP,
        fs: FS,
        tt: TT,
        ttm: TTM,
        ttcfg: TTCFG,
        tabs: TABS,
        chg: chgMine(),
        stu: STU.map(recAp),
        tch: TCH.map(recAp),
      }),
    );
  } catch (_) {}
}
/* a pending student or teacher is saved with its approval request, so the request is still there after a reload */
function recAp(x) {
  var a =
    x.pend === 1 &&
    APPROVALS.find(function (r) {
      return r.rec === x && r.status === 'pending';
    });
  return a
    ? Object.assign({}, x, {
        ap: {
          id: a.id,
          date: a.date,
          tag: a.tag,
          type: a.type,
          scope: a.scope,
          cls: a.cls,
          detail: a.detail,
        },
      })
    : x;
}
function recLoad(L, tag) {
  var o = (L || []).map(function (x) {
    var y = Object.assign({}, x);
    delete y.ap;
    return y;
  });
  o.forEach(function (x, j) {
    x.i = j;
    var ap = L[j].ap;
    if (x.pend === 1 && ap)
      APPROVALS.unshift(
        Object.assign(
          {
            tag: tag,
            by: 'Kavita Joshi',
            role: 'Admin',
            date: nowAt(),
            status: 'pending',
            docs: '—',
            fresh: 1,
          },
          ap,
          { rec: x },
        ),
      );
  });
  return o;
}
function objSet(o, v) {
  Object.keys(o).forEach(function (k) {
    delete o[k];
  });
  if (v)
    Object.keys(v).forEach(function (k) {
      o[k] = v[k];
    });
}
/* Two prototype Admin logins. A_DEMO.admin: a school that is already set up, opens the Dashboard.
   A_ADM_NEW: a new school with no classes, sections or students; opens Academic setup and continues where it was left. */
var A_ADM_NEW = 'sch0001a0112',
  CLS0 = null,
  STU0 = null,
  TCH0 = null;
function admMode(fresh) {
  if (!CLS0) {
    CLS0 = CLS12.slice();
    STU0 = STU.slice();
    TCH0 = TCH.slice();
    SETUP0 = JSON.parse(JSON.stringify(SETUP));
  }
  ADM_FRESH = fresh;
  try {
    localStorage.setItem('vps-adm-mode', fresh ? 'new' : 'old');
  } catch (_) {}
  XSTR.length = 0;
  objSet(SECCAP);
  [CNAME, CPOS, SECX, CSUBJ, CSUBJS, SUBJA, SUBJ_NEW, TT, TTM].forEach(function (o) {
    objSet(o);
  });
  CLS12.length = 0;
  delete S.seg.setC;
  delete S.seg.sst;
  if (fresh) {
    var d = null;
    try {
      d = JSON.parse(localStorage.getItem(SET_K) || 'null');
    } catch (_) {}
    if (!d || d.school !== SCHOOL.code)
      d = {
        cls: [],
        setup: Object.assign(JSON.parse(JSON.stringify(SETUP0)), {
          start: '',
          end: '',
          stf: [],
          tim: null,
          ctim: {},
          stim: {},
          slots: [],
        }),
        fs: { pending: true, year: false, days: false, cls: false },
        chg: [],
        stu: [],
        tch: [],
      };
    (d.cls || []).forEach(function (c) {
      CLS12.push(c);
    });
    objSet(CNAME, d.cname);
    objSet(CPOS, d.cpos);
    objSet(SECX, d.secx);
    objSet(CSUBJ, d.csubj);
    objSet(CSUBJS, d.csubjs);
    objSet(SUBJ_NEW, d.subjNew);
    (d.xstr || []).forEach(function (x) {
      XSTR.push(x);
    });
    objSet(SECCAP, d.seccap);
    SUBJ_CUSTOM.length = 0;
    (d.custom || []).forEach(function (x) {
      SUBJ_CUSTOM.push(x);
      if (SUBJ.indexOf(x) < 0) SUBJ.push(x);
    });
    objSet(SETUP, d.setup || JSON.parse(JSON.stringify(SETUP0)));
    timInit();
    FS = d.fs || { pending: true };
    SCHOOL.year = d.year || SCHOOL_YEAR0;
    objSet(TT, d.tt);
    objSet(TTM, d.ttm);
    if (d.ttcfg) TTCFG = d.ttcfg;
    if (d.tabs) objSet(TABS, d.tabs);
    Object.keys(TTM).forEach(function (k) {
      if (
        TTM[k].st === 'sent' &&
        !APPROVALS.some(function (x) {
          return x.id === TTM[k].apr;
        })
      )
        TTM[k] = { st: 'draft' };
    });
    chgLoad(d.chg || []);
    STU = recLoad(d.stu, 'Admission');
    TCH = recLoad(d.tch, 'Staff');
    setupPersist();
  } else {
    CLS0.forEach(function (c) {
      CLS12.push(c);
    });
    objSet(SETUP, JSON.parse(JSON.stringify(SETUP0)));
    timInit();
    SCHOOL.year = SCHOOL_YEAR0;
    STU = STU0.slice();
    STU.forEach(function (x, j) {
      x.i = j;
    });
    TCH = TCH0.slice();
    TCH.forEach(function (x, j) {
      x.i = j;
    });
    FS = { pending: false, year: true, days: true, cls: true, onb: true };
    try {
      localStorage.setItem(FS_K, JSON.stringify(FS));
    } catch (_) {}
  }
}
/* Setup checks: a class (or each stream of Class 11/12) needs at least one subject */
function subjGaps() {
  var g = [];
  CLS12.forEach(function (c) {
    var sts = streamsOf(c);
    if (sts.length)
      sts.forEach(function (s) {
        if (!subjFor(c, s).length) g.push([c, s]);
      });
    else if (!subjFor(c).length) g.push([c, '']);
  });
  return g;
}
function setupIssues() {
  var L = [],
    cp = chgMine(),
    pn = cp.filter(function (x) {
      return x.status === 'pending';
    }).length,
    rj = cp.filter(function (x) {
      return x.status === 'rejected';
    }).length;
  if (!SETUP.start || !SETUP.end) L.push('Choose the academic year start and end dates.');
  else if (yrStat()[1] === 'Completed')
    L.push('The academic year has already ended. Choose current dates.');
  if (!FS.days) L.push('Save working days and timings.');
  if (!SETUP.stf.length) L.push('Add at least one staff timing.');
  if (!CLS12.length) L.push('Add at least one class and get it approved.');
  subjGaps().forEach(function (g) {
    L.push(CLN(g[0]) + (g[1] ? ' (' + stLabel(g[1]) + ')' : '') + ' has no subjects.');
  });
  if (pn)
    L.push(
      pn +
        ' class or section request' +
        (pn > 1 ? 's are' : ' is') +
        ' waiting for Principal approval.',
    );
  if (rj)
    L.push(
      rj +
        ' rejected request' +
        (rj > 1 ? 's need' : ' needs') +
        ' to be edited and sent again, or withdrawn.',
    );
  return L;
}
function fsSteps() {
  return [
    [
      'year',
      'Academic year',
      'Check the start and end, then save',
      'setyear',
      !!FS.year && !!SETUP.start,
    ],
    [
      'days',
      'Working days and timings',
      'School days, student and staff timings',
      'setdays',
      !!FS.days && SETUP.stf.length > 0,
    ],
    [
      'cls',
      'Classes and sections',
      'Classes, sections and Class 11–12 streams',
      'setclasses',
      CLS12.length > 0,
    ],
    [
      'subj',
      'Subjects',
      'Choose the subjects of each class',
      'setsubjall',
      CLS12.length > 0 && !subjGaps().length,
    ],
  ];
}
function fsDone(k) {
  if (!FS.pending) return false;
  var x = fsSteps().find(function (y) {
    return y[0] === k;
  });
  return !!(x && x[4]);
}
function fsCard() {
  if (!FS.pending) return '';
  var n = fsSteps().filter(function (x) {
    return x[4];
  }).length;
  return (
    '<div class="card pad" style="border-color:color-mix(in srgb,var(--ac) 45%,var(--line));margin-bottom:14px"><div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px"><h3 style="font-size:16px;font-weight:700">Welcome! Set up your school first</h3><b style="font-size:12.5px;white-space:nowrap;color:var(--ac)">' +
    n +
    ' of 4 done</b></div>' +
    '<div class="bar2" role="progressbar" aria-label="Setup progress" aria-valuemin="0" aria-valuemax="4" aria-valuenow="' +
    n +
    '"><i style="width:' +
    n * 25 +
    '%"></i></div>' +
    '<p class="faint" style="margin-top:8px">Finish the four steps below, then review and complete. Your progress is saved, and you can change these later.</p></div>'
  );
}
V['setup'] = function () {
  delete S.seg.sd;
  delete S.seg.sy;
  delete S.seg.cal;
  var none = !CLS12.length,
    ys = yrStat(),
    cp = chgMine(),
    pn = cp.filter(function (x) {
      return x.status === 'pending';
    }).length,
    rj = cp.filter(function (x) {
      return x.status === 'rejected';
    }).length,
    nt = SETUP.tim.length,
    ns = SETUP.stf.length;
  return {
    title: 'Academic setup',
    sub: SETUP.start ? 'Year ' + SCHOOL.year + ' · ' + ys[1] : 'Academic year not set',
    dock: FS.pending
      ? '<div class="btns"><button class="bt" data-go="setreview">' +
        ic('chk', 's') +
        'Review & complete setup</button></div>'
      : '',
    body:
      fsCard() +
      card([
        row({
          ico: 'cal',
          done: fsDone('year'),
          t: 'Academic year',
          d: SETUP.start
            ? holD(SETUP.start) + ' to ' + holD(SETUP.end)
            : 'Choose the start and end dates',
          end: st(SETUP.newYear ? 'wait' : ys[0], SETUP.newYear ? 'New year pending' : ys[1]),
          go: 'setyear',
        }),
        row({
          ico: 'clock',
          done: fsDone('days'),
          t: 'Working days and timings',
          d: daysLine(),
          go: 'setdays',
        }),
        row({
          ico: 'layers',
          done: fsDone('cls'),
          t: 'Classes and sections',
          d:
            (none
              ? 'No approved classes yet'
              : CLN(CLS12[0]) + ' to ' + CLN(CLS12[CLS12.length - 1])) +
            (pn ? ' · ' + pn + ' waiting for approval' : '') +
            (rj ? ' · <span class="bad">' + rj + ' rejected</span>' : ''),
          end: secCount() + '<small>sections</small>',
          go: 'setclasses',
        }),
        row({
          ico: 'book',
          done: fsDone('subj'),
          t: 'Subjects',
          d: none
            ? 'Add classes first'
            : subjGaps().length
              ? subjGaps().length +
                ' class' +
                (subjGaps().length > 1 ? 'es' : '') +
                ' without subjects'
              : 'Every class has subjects',
          go: 'setsubjall',
        }),
      ]) +
      (FS.pending
        ? ''
        : '<button class="bt ol w" data-go="setreview">' +
          ic('list', 's') +
          'View setup summary</button>'),
  };
};
/* Class tiles in Academic setup: press and drag with a finger or mouse to change the class order (CLS12).
   A short tap still selects the class; the click right after a drag is ignored. */
var CDR = null,
  CDR_T = 0;
document.addEventListener('pointerdown', function (e) {
  var b = e.target.closest && e.target.closest('.cg [data-cid]');
  if (!b || e.button > 0) return;
  CDR = { b: b, x: e.clientX, y: e.clientY, on: false };
});
document.addEventListener(
  'pointermove',
  function (e) {
    if (!CDR) return;
    if (!CDR.on) {
      if (Math.abs(e.clientX - CDR.x) + Math.abs(e.clientY - CDR.y) < 8) return;
      CDR.on = true;
      CDR.b.classList.add('drag');
    }
    e.preventDefault();
    var el = document.elementFromPoint(e.clientX, e.clientY),
      t = el && el.closest('.cg [data-cid]');
    if (t && t !== CDR.b && t.parentNode === CDR.b.parentNode) {
      var ch = [].slice.call(t.parentNode.children);
      t.parentNode.insertBefore(CDR.b, ch.indexOf(t) > ch.indexOf(CDR.b) ? t.nextSibling : t);
    }
  },
  { passive: false },
);
function cdrEnd() {
  if (!CDR) return;
  var d = CDR;
  CDR = null;
  if (!d.on) return;
  d.b.classList.remove('drag');
  CDR_T = Date.now();
  var ids = [].map.call(d.b.parentNode.querySelectorAll('[data-cid]'), function (x) {
    return +x.dataset.cid;
  });
  if (ids.join() === CLS12.join()) return;
  CLS12.length = 0;
  ids.forEach(function (i) {
    CLS12.push(i);
  });
  S.seg.setC = +d.b.dataset.cid;
  render(true);
  toast('Class order updated');
}
document.addEventListener('pointerup', cdrEnd);
document.addEventListener('pointercancel', cdrEnd);
document.addEventListener(
  'click',
  function (e) {
    if (Date.now() - CDR_T < 350 && e.target.closest && e.target.closest('.cg')) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
function setupCls(c) {
  return (
    '<div class="cg">' +
    CLS12.map(function (i) {
      return (
        '<button class="' +
        (c === i ? 'on' : '') +
        '" data-act="setC:' +
        i +
        '" data-cid="' +
        i +
        '"' +
        (CNAME[i] ? ' style="font-size:13px"' : '') +
        '>' +
        CSH(i) +
        '</button>'
      );
    }).join('') +
    '</div>' +
    (CLS12.length > 1
      ? '<p class="faint" style="font-size:12px;margin:-6px 2px 12px">Drag a class with your finger to change the order.</p>'
      : '') +
    secRows(c) +
    clsBtns(c) +
    sec('Subjects · ' + CLN(c)) +
    subjRows(c) +
    '<div class="flag info">' +
    ic('info', 's') +
    '<div>Starting a new academic year needs Principal approval.</div></div>'
  );
}
/* Sections of a class as rows; Class 11/12 rows are grouped under each stream */
function secRow(c, s) {
  var n = STU.filter(function (x) {
    return x.c === c && x.s === s;
  }).length;
  return row({
    av: secAv(s),
    t: CLN(c) + '-' + s,
    d: 'Room ' + secRoom(c, s),
    end: n + '<small>students</small>',
    go: 'setsec:' + c + '-' + s,
  });
}
function secRows(c) {
  var sts = streamsOf(c);
  if (!sts.length)
    return card(
      SEC(c).map(function (s) {
        return secRow(c, s);
      }),
    );
  return sts
    .map(function (st) {
      var L = SEC(c).filter(function (x) {
        return secStream(x) === st;
      });
      return (
        '<span class="lbl" style="margin:4px 2px 8px">' +
        esc(stLabel(st)) +
        ' stream · ' +
        L.length +
        ' section' +
        (L.length === 1 ? '' : 's') +
        '</span>' +
        card(
          L.map(function (s) {
            return secRow(c, s);
          }),
        )
      );
    })
    .join('');
}
function secLine(c) {
  var sts = streamsOf(c);
  if (!sts.length) return 'Sections ' + SEC(c).join(', ');
  return sts
    .map(function (st) {
      return (
        stLabel(st) +
        ': ' +
        SEC(c)
          .filter(function (x) {
            return secStream(x) === st;
          })
          .map(secPart)
          .join(', ')
      );
    })
    .join(' · ');
}
function clsBtns(c) {
  return (
    '<div class="two"><button class="bt ol w" style="margin:0" data-act="addSec:' +
    c +
    '">' +
    ic('plus', 's') +
    'Add section' +
    '</button><button class="bt ol w" style="margin:0" data-act="clsEdit:' +
    c +
    '">' +
    ic('pen', 's') +
    'Edit class</button></div>' +
    '<button class="bt dg w" style="margin:10px 0 0" data-act="clsDel:' +
    c +
    '">' +
    ic('trash', 's') +
    'Delete ' +
    (CNAME[c] ? 'class ' + CNAME[c] : CLN(c)) +
    '</button>'
  );
}
/* Add class sheet: "Other" shows a name box; Class 11 or 12 swaps plain sections for the stream picker */
function acPick(s) {
  var o = s.value === '__o',
    i = $('#acN'),
    st = s.value === 'Class 11' || s.value === 'Class 12';
  i.hidden = !o;
  if (o) i.focus();
  $('#acPlain').hidden = st;
  $('#acStr').hidden = !st;
}
/* Subject summary rows of a class: one row, or one per stream */
function subjRows(c) {
  var sts = streamsOf(c),
    one = function (st) {
      var L = subjFor(c, st || undefined),
        k = c + (st ? '|' + st : ''),
        t = st ? stLabel(st) + ' stream' : '';
      return L.length
        ? row({
            ico: 'book',
            t: (t ? t + ' · ' : '') + L.length + ' subject' + (L.length === 1 ? '' : 's'),
            d: L.map(esc).join(', '),
            end: '<small>Manage</small>',
            go: 'setsubj:' + k,
          })
        : row({
            ico: 'book',
            t: (t ? t + ' · ' : '') + 'No subjects yet',
            d: 'Tap to choose the subjects',
            end: '<small class="warn">Add</small>',
            go: 'setsubj:' + k,
          });
    };
  return card(sts.length ? sts.map(one) : [one('')]);
}
function isoD(d) {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
function todayIso() {
  return isoD(new Date());
}
function lastDay(y, m) {
  return isoD(new Date(y, m + 1, 0));
}
var MNF = [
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
function syDraft() {
  return S.seg.sy || (S.seg.sy = { s: SETUP.start, e: SETUP.end });
}
/* Smallest month the end can be: the month after the start, and never a past month */
function syEndMin() {
  var D = syDraft(),
    t = new Date(),
    b = t.getFullYear() * 12 + t.getMonth();
  if (!D.s) return b;
  var sd = new Date(D.s + 'T00:00:00'),
    a = sd.getFullYear() * 12 + sd.getMonth() + 1;
  return Math.max(a, b);
}
/* The start date may be in the past (up to a year back) as long as the year is still running when it is saved */
function syMinStart() {
  return '2025-01-01';
}
/* Date fields using the app calendar: key -> how to read and write its value */
var CALK = {
  syS: {
    get: function () {
      return syDraft().s;
    },
    set: function (v) {
      syDraft().s = v;
    },
    lbl: 'start date',
  },
  pmD: {
    get: function () {
      return S.seg.pmD || '';
    },
    set: function (v) {
      S.seg.pmD = v;
    },
    lbl: 'effective date',
  },
};
CALK.snP = {
  get: function () {
    return S.snF ? S.snF.pd : '';
  },
  set: function (v) {
    S.snF.pd = v;
    if (!S.snF.ed || S.snF.ed <= v) S.snF.ed = dPlus(v, 7);
  },
  lbl: 'publish date',
  min: function () {
    return snPMin(S.snF);
  },
};
CALK.snE = {
  get: function () {
    return S.snF ? S.snF.ed : '';
  },
  set: function (v) {
    S.snF.ed = v;
  },
  lbl: 'expiry date',
  min: function () {
    return snEMin(S.snF && S.snF.pd);
  },
};
function calMin(k) {
  return CALK[k] && CALK[k].min ? CALK[k].min() : k === 'syS' ? syMinStart() : todayIso();
}
function calErr(k) {
  var e = $('.calt[data-act="calOpen:' + k + '"]');
  if (e) e.classList.add('err');
}
var WDF = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function dayLong(iso) {
  if (!iso) return '';
  var d = new Date(iso + 'T00:00:00');
  return WDF[d.getDay()] + ', ' + d.getDate() + ' ' + MNF[d.getMonth()] + ' ' + d.getFullYear();
}
function dayShort(iso) {
  if (!iso) return '';
  var d = new Date(iso + 'T00:00:00');
  return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MN[d.getMonth()] + ' ' + d.getFullYear();
}
function calView() {
  var C = S.seg.cal,
    D = syDraft();
  if (!C) return '';
  if (C.k !== 'syE') {
    var cur = CALK[C.k].get();
    var pastOk = C.k === 'syS',
      t = todayIso(),
      lo = calMin(C.k),
      tm = new Date(),
      minYm = +lo.slice(0, 4) * 12 + +lo.slice(5, 7) - 1,
      ym = C.y * 12 + C.m,
      first = new Date(C.y, C.m, 1).getDay(),
      n = new Date(C.y, C.m + 1, 0).getDate(),
      h = '';
    for (var i = 0; i < first; i++) h += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var iso = C.y + '-' + String(C.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      h +=
        '<button data-act="calPick:' +
        iso +
        '"' +
        (iso < lo ? ' disabled' : '') +
        ' class="' +
        (iso === cur ? 'on' : iso === t ? 'td' : '') +
        '" aria-label="' +
        dayLong(iso) +
        '">' +
        d +
        '</button>';
    }
    if (C.v) {
      var y0 = Math.floor(minYm / 12),
        gb = '';
      if (C.v === 'y') {
        for (var yy = y0; yy <= tm.getFullYear() + 6; yy++)
          gb +=
            '<button data-act="calY:' +
            yy +
            '" class="' +
            (yy === C.y ? 'on' : '') +
            '">' +
            yy +
            '</button>';
      } else
        MN.forEach(function (mn, mi) {
          gb +=
            '<button data-act="calMo:' +
            mi +
            '"' +
            (C.y * 12 + mi < minYm ? ' disabled' : '') +
            ' class="' +
            (mi === C.m ? 'on' : '') +
            '">' +
            mn +
            '</button>';
        });
      return (
        '<div class="calov"><div class="calp" role="dialog" aria-modal="true" aria-label="Choose ' +
        (C.v === 'y' ? 'year' : 'month') +
        '"><div class="calh" style="justify-content:center">' +
        (C.v === 'y'
          ? '<b>Choose year</b>'
          : '<button data-act="calV:y" style="width:auto;padding:0 10px;font-size:15px;font-weight:700" aria-label="Choose another year">' +
            C.y +
            ' ▾</button>') +
        '</div>' +
        '<div class="calm">' +
        gb +
        '</div><div class="calf"><span>' +
        (C.v === 'y' ? 'Tap a year' : 'Tap a month') +
        '</span><button data-act="calV:">Back to days</button></div></div></div>'
      );
    }
    return (
      '<div class="calov"><div class="calp" role="dialog" aria-modal="true" aria-label="Choose ' +
      CALK[C.k].lbl +
      '"><p style="font-size:12.5px;color:var(--mut);margin:0 0 6px;text-align:center">' +
      (cur
        ? 'Selected: <b style="color:var(--ink)">' + dayLong(cur) + '</b>'
        : 'No date selected') +
      '</p><div class="calh"><button data-act="calNav:-1" aria-label="Previous month"' +
      (ym <= minYm ? ' disabled' : '') +
      '>‹</button><button data-act="calV:y" style="width:auto;padding:0 10px;font-size:15px;font-weight:700" aria-label="Choose year and month">' +
      MNF[C.m] +
      ' ' +
      C.y +
      ' ▾</button><button data-act="calNav:1" aria-label="Next month">›</button></div>' +
      '<div class="calg">' +
      ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
        .map(function (w) {
          return '<i>' + w + '</i>';
        })
        .join('') +
      h +
      '</div>' +
      '<div class="calf"><span>' +
      (pastOk ? 'A past start is fine while the year is running' : 'Past dates can’t be chosen') +
      '</span><button data-act="calPick:' +
      t +
      '">Today</button></div></div></div>'
    );
  }
  var mn = syEndMin(),
    ed = new Date(D.e + 'T00:00:00'),
    sel = ed.getFullYear() * 12 + ed.getMonth();
  return (
    '<div class="calov"><div class="calp" role="dialog" aria-modal="true" aria-label="Choose end month"><div class="calh"><button data-act="calNav:-1" aria-label="Previous year"' +
    ((C.y - 1) * 12 + 11 < mn ? ' disabled' : '') +
    '>‹</button><b>' +
    C.y +
    '</b><button data-act="calNav:1" aria-label="Next year">›</button></div>' +
    '<div class="calm">' +
    MN.map(function (m, i) {
      var v = C.y * 12 + i;
      return (
        '<button data-act="calPickM:' +
        C.y +
        '-' +
        i +
        '"' +
        (v < mn ? ' disabled' : '') +
        ' class="' +
        (v === sel ? 'on' : '') +
        '">' +
        m +
        '</button>'
      );
    }).join('') +
    '</div>' +
    '<div class="calf"><span>Year ends on the last day of the month</span></div></div></div>'
  );
}
function calTrig(k, label) {
  var C = S.seg.cal,
    op = C && C.k === k;
  return (
    '<div class="cw"><input type="hidden" id="' +
    k +
    '" value="' +
    (CALK[k] ? CALK[k].get() : syDraft().e) +
    '"><button class="in calt' +
    (op ? ' op' : '') +
    '" data-act="calOpen:' +
    k +
    '" aria-expanded="' +
    !!op +
    '"><b style="font-weight:600">' +
    label +
    '</b><span>' +
    ic('cal', 's') +
    '</span></button>' +
    (op ? calView() : '') +
    '</div>'
  );
}
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id !== 'asecSt') return;
  var nw = t.value === '__new',
    box = $('#asecNew'),
    ln = $('#asecN'),
    m = /addSecSave:(\d+)/.exec($('#sh').innerHTML || '');
  if (box) box.hidden = !nw;
  if (ln && m) ln.value = nw ? 'A' : nextLetter(+m[1], t.value);
});
document.addEventListener('click', function (ev) {
  if (!S.seg.cal || !ev.target.closest) return;
  if (ev.target.closest('.calp,[data-act^="calOpen"]')) return;
  S.seg.cal = null;
  render(true);
});
V['setyear'] = function () {
  var D = syDraft(),
    nx = +(SETUP.start || todayIso()).slice(0, 4) + 1,
    ed = D.e ? new Date(D.e + 'T00:00:00') : null,
    ys = yrStat();
  var terms = '';
  if (SETUP.start && SETUP.end) {
    var sd = new Date(SETUP.start + 'T00:00:00'),
      t1e = lastDay(sd.getFullYear(), sd.getMonth() + 5),
      t2s = isoD(new Date(new Date(t1e + 'T00:00:00').getTime() + 864e5)),
      tt = todayIso(),
      tst = function (a, b) {
        return tt > b ? st('ok', 'Done') : tt < a ? st('', 'Upcoming') : st('info', 'Current');
      };
    terms =
      sec('Terms') +
      card([
        row({
          ico: 'cal',
          t: 'Term 1',
          d: holD(SETUP.start) + ' to ' + holD(t1e),
          end: tst(SETUP.start, t1e),
        }),
        row({
          ico: 'cal',
          t: 'Term 2',
          d: holD(t2s) + ' to ' + holD(SETUP.end),
          end: tst(t2s, SETUP.end),
        }),
      ]);
  }
  return {
    title: 'Academic year',
    sub: SETUP.start ? SCHOOL.year + ' · ' + ys[1] : 'Not set yet',
    body:
      '<div class="two">' +
      field('Starts on', calTrig('syS', D.s ? dayShort(D.s) : 'Choose date')) +
      field(
        'Ends on',
        calTrig('syE', ed ? MN[ed.getMonth()] + ' ' + ed.getFullYear() : 'Choose month'),
      ) +
      '</div>' +
      '<p class="note">A start date in the past is fine while today falls inside the year. The year ends on the last day of the chosen month. Saved years show as Active, Upcoming or Completed.</p>' +
      (SETUP.start
        ? kv({
            'Saved dates': holD(SETUP.start) + ' to ' + holD(SETUP.end),
            Status: st(ys[0], ys[1]),
          })
        : '') +
      terms +
      (SETUP.start
        ? sec('Next academic year') +
          (SETUP.newYear
            ? '<div class="flag info">' +
              ic('clock', 's') +
              '<div><b>' +
              nx +
              '–' +
              String(nx + 1).slice(2) +
              ' sent for approval.</b><br>The Principal will see it in Approvals.</div></div>'
            : '<div class="card pad"><p style="line-height:1.5;margin-bottom:10px">Start ' +
              nx +
              '–' +
              String(nx + 1).slice(2) +
              ' after annual results. Students move up a class and the timetable is cleared.</p><button class="bt ol w" style="margin:0" data-act="setNewYear">Start new academic year</button></div>')
        : ''),
    dock: '<div class="btns"><button class="bt" data-act="setYearSave">Save dates</button></div>',
  };
};
/* Working days and timings: student timings and staff timings are edited in a draft and saved together */
function sdDraft() {
  return (
    S.seg.sd ||
    (S.seg.sd = {
      tim: SETUP.tim.map(function (z) {
        return { id: z.id, n: z.n, from: z.from, to: z.to };
      }),
      stf: SETUP.stf.map(function (z) {
        return { id: z.id, n: z.n, from: z.from, to: z.to, who: z.who, full: !!z.full };
      }),
    })
  );
}
document.addEventListener('input', function (ev) {
  var t = ev.target,
    m = (t.id || '').match(/^(tm|ss)N(\d+)$/);
  if (!m || !S.seg.sd) return;
  var z = S.seg.sd[m[1] === 'tm' ? 'tim' : 'stf'][+m[2]];
  if (z) z.n = t.value;
  t.classList.remove('err');
});
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (!S.role) return;
  var m = (t.id || '').match(/^ss([WX])(\d+)$/);
  if (m && S.seg.sd) {
    var z = S.seg.sd.stf[+m[2]];
    if (z) {
      if (m[1] === 'W') z.who = t.value;
      else z.full = t.checked;
    }
    return;
  }
  if (t.dataset && t.dataset.ctim != null) {
    var c = +t.dataset.ctim;
    if (t.value === SETUP.tim[0].id) delete SETUP.ctim[c];
    else SETUP.ctim[c] = t.value;
    render(true);
    return toast(CLN(c) + ' now follows ' + clsTim(c).n);
  }
  if (t.dataset && t.dataset.stim != null) {
    var k = t.dataset.stim,
      p = k.split('|');
    if (!t.value) delete SETUP.stim[k];
    else SETUP.stim[k] = t.value;
    render(true);
    return toast(CLN(+p[0]) + '-' + p[1] + ' now follows ' + secTim(+p[0], p[1]).t.n);
  }
});
function t12s(v) {
  var p = (v || '08:00').split(':'),
    h = +p[0];
  return (h % 12 || 12) + ':' + p[1] + ' ' + (h < 12 ? 'AM' : 'PM');
}
function tpField(id, v) {
  var T = S.seg.tp,
    op = T && T.id === id;
  return (
    '<div class="cw"><input type="hidden" id="' +
    id +
    '" value="' +
    v +
    '"><button class="in calt' +
    (op ? ' op' : '') +
    '" data-for="' +
    id +
    '" data-act="tpOpen:' +
    id +
    '" aria-expanded="' +
    !!op +
    '"><b style="font-weight:600">' +
    t12s(v) +
    '</b><span>' +
    ic('clock', 's') +
    '</span></button>' +
    (op ? tpView() : '') +
    '</div>'
  );
}
/* Time picker: scroll wheels for hour, minute and AM/PM. Hour and minute loop (12 → 1, 59 → 00), so they are drawn
   several times over and quietly re-centred while scrolling. The value in the middle band is the selected one. */
var TPW = {
    h: { v: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rep: 7, lbl: 'Hour' },
    m: {
      v: Array.from({ length: 60 }, function (_, i) {
        return String(i).padStart(2, '0');
      }),
      rep: 5,
      lbl: 'Minutes',
    },
    a: { v: ['AM', 'PM'], rep: 1, lbl: 'AM or PM' },
  },
  TPH = 40;
function tpCol(k) {
  var w = TPW[k],
    T = S.seg.tp,
    cur = k === 'h' ? T.h : k === 'm' ? T.m : T.ap,
    h = '<i></i>';
  for (var r = 0; r < w.rep; r++)
    w.v.forEach(function (v, n) {
      h +=
        '<button tabindex="-1" data-wv="' +
        k +
        ':' +
        (r * w.v.length + n) +
        '" class="' +
        (String(v) === String(cur) ? 'on' : '') +
        '">' +
        v +
        '</button>';
    });
  return (
    '<div class="wc" data-wc="' +
    k +
    '" tabindex="0" role="listbox" aria-label="' +
    w.lbl +
    '">' +
    h +
    '<i></i></div>'
  );
}
function tpView() {
  var T = S.seg.tp;
  return (
    '<div class="calov"><div class="calp" role="dialog" aria-modal="true" aria-label="Choose time"><div class="tpv" id="tpv">' +
    T.h +
    ':' +
    T.m +
    ' ' +
    T.ap +
    '</div>' +
    '<div class="wlb"><span>Hour</span><span>Min</span><span>AM / PM</span></div><div class="whl">' +
    tpCol('h') +
    tpCol('m') +
    tpCol('a') +
    '</div>' +
    '<div class="btns" style="margin-top:8px"><button class="bt ol" data-act="tpCancel">Cancel</button><button class="bt" data-act="tpOk">Done</button></div></div></div>'
  );
}
/* put each wheel on the current value (middle copy for the looping ones) */
function tpSync() {
  var T = S.seg.tp;
  if (!T) return;
  ['h', 'm', 'a'].forEach(function (k) {
    var c = document.querySelector('.wc[data-wc="' + k + '"]');
    if (!c) return;
    var w = TPW[k],
      cur = k === 'h' ? T.h : k === 'm' ? T.m : T.ap,
      n = w.v.map(String).indexOf(String(cur));
    if (n < 0) n = 0;
    c.scrollTop = (Math.floor(w.rep / 2) * w.v.length + n) * TPH;
  });
}
function tpRead(c) {
  var k = c.dataset.wc,
    w = TPW[k],
    L = w.v.length,
    idx = Math.max(0, Math.min(L * w.rep - 1, Math.round(c.scrollTop / TPH))),
    v = w.v[idx % L],
    T = S.seg.tp;
  if (!T) return;
  if (k === 'h') T.h = v;
  else if (k === 'm') T.m = v;
  else T.ap = v;
  c.querySelectorAll('button').forEach(function (b, i) {
    b.classList.toggle('on', i === idx);
  });
  var tv = document.getElementById('tpv');
  if (tv) tv.textContent = T.h + ':' + T.m + ' ' + T.ap;
  return idx;
}
var tpTm = null;
document.addEventListener(
  'scroll',
  function (ev) {
    var c = ev.target;
    if (!c.classList || !c.classList.contains('wc')) return;
    var idx = tpRead(c);
    clearTimeout(tpTm);
    tpTm = setTimeout(function () {
      var w = TPW[c.dataset.wc],
        L = w.v.length;
      if (w.rep > 1 && (idx < L || idx >= L * (w.rep - 1)))
        c.scrollTop = (Math.floor(w.rep / 2) * L + (idx % L)) * TPH;
    }, 140);
  },
  true,
);
document.addEventListener(
  'click',
  function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-wv]');
    if (!b) return;
    ev.stopPropagation();
    var c = b.parentNode;
    c.scrollTo({ top: +b.dataset.wv.split(':')[1] * TPH, behavior: 'smooth' });
  },
  true,
);
document.addEventListener('keydown', function (ev) {
  var c = ev.target;
  if (!c.classList || !c.classList.contains('wc')) return;
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault();
    c.scrollBy({ top: ev.key === 'ArrowDown' ? TPH : -TPH, behavior: 'smooth' });
  }
  if (ev.key === 'Enter') {
    ev.preventDefault();
    act('tpOk');
  }
});
document.addEventListener(
  'wheel',
  function (ev) {
    var c = ev.target.closest && ev.target.closest('.wc');
    if (!c) return;
    ev.preventDefault();
    c.scrollBy({ top: ev.deltaY > 0 ? TPH : -TPH, behavior: 'smooth' });
  },
  { passive: false },
);
function tpEl(id) {
  return $('.calt[data-for="' + id + '"]') || $('#' + id);
}
function tpSet(id, v) {
  var mm = id.match(/^(tm|ss)([FT])(\d+)$/);
  if (!mm) return;
  var z = sdDraft()[mm[1] === 'tm' ? 'tim' : 'stf'][+mm[3]];
  if (z) z[mm[2] === 'F' ? 'from' : 'to'] = v;
}
document.addEventListener('click', function (ev) {
  if (!S.seg.tp || !ev.target.closest) return;
  if (ev.target.closest('.calp,[data-act^="tpOpen"]')) return;
  S.seg.tp = null;
  render(true);
});
V['setdays'] = function () {
  var D = sdDraft(),
    W = ['Teaching staff', 'Non-teaching staff', 'All staff'];
  return {
    title: 'Working days and timings',
    sub: SCHOOL.year,
    body:
      '<span class="lbl">School days</span><div class="chips wrap">' +
      DAYS7.map(function (d) {
        var on = !!SETUP.days[d];
        return (
          '<button class="chip' +
          (on ? ' on' : '') +
          '" data-act="setDay:' +
          d +
          '" aria-pressed="' +
          on +
          '">' +
          (on ? '✓ ' : '') +
          DAYFULL[d] +
          '</button>'
        );
      }).join('') +
      '</div>' +
      (SETUP.days.Sat
        ? '<div class="card">' +
          [
            ['sat2', '2nd Saturday off'],
            ['sat4', '4th Saturday off'],
          ]
            .map(function (x) {
              return (
                '<div class="row"><div class="rm"><h3>' +
                x[1] +
                '</h3></div><button class="tg' +
                (SETUP[x[0]] ? ' on' : '') +
                '" data-act="setTog:' +
                x[0] +
                '" aria-label="' +
                x[1] +
                '"></button></div>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      sec('Student timings') +
      '<p class="note" style="margin-top:-4px">Every class follows the default timing unless you give the class, or one of its sections, another timing.</p>' +
      D.tim
        .map(function (z, i) {
          var u = z.id ? timUsers(z.id) : [];
          return (
            '<div class="card pad" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:flex-end;margin-bottom:10px"><div style="flex:1;min-width:0">' +
            field(
              i ? 'Timing name' : 'Timing name · default',
              '<input class="in" id="tmN' +
                i +
                '" style="margin:0" placeholder="e.g. Pre-primary timing" value="' +
                esc(z.n) +
                '">',
            ) +
            '</div>' +
            (i
              ? '<button class="del" style="width:44px;height:44px" data-act="tmDel:' +
                i +
                '" aria-label="Remove ' +
                esc(z.n || 'this timing') +
                '" title="Remove this timing">' +
                ic('trash', 's') +
                '</button>'
              : '') +
            '</div>' +
            '<div class="two">' +
            field('Starts at', tpField('tmF' + i, z.from)) +
            field('Ends at', tpField('tmT' + i, z.to)) +
            '</div>' +
            (u.length
              ? '<p class="faint" style="font-size:12px;margin-top:8px">Used by ' +
                u.join(', ') +
                '</p>'
              : '') +
            '</div>'
          );
        })
        .join('') +
      (D.tim.length < 8
        ? '<button class="bt ol w" data-act="tmAdd">' +
          ic('plus', 's') +
          'Add student timing</button>'
        : '') +
      (CLS12.length
        ? card([
            row({
              ico: 'layers',
              t: 'Assign timings to classes and sections',
              d: 'Class default, with section overrides. Save new timings first.',
              go: 'settimcls',
            }),
          ])
        : '') +
      sec('Staff timings') +
      '<p class="note" style="margin-top:-4px">Staff timings are separate from student timings. Mark full-time schedules, such as office hours.</p>' +
      (D.stf.length
        ? D.stf
            .map(function (z, i) {
              return (
                '<div class="card pad" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:flex-end;margin-bottom:10px"><div style="flex:1;min-width:0">' +
                field(
                  'Applies to',
                  '<select class="in" id="ssW' +
                    i +
                    '" style="margin:0">' +
                    W.map(function (w) {
                      return '<option' + (w === z.who ? ' selected' : '') + '>' + w + '</option>';
                    }).join('') +
                    '</select>',
                ) +
                '</div>' +
                '<button class="del" style="width:44px;height:44px" data-act="ssDel:' +
                i +
                '" aria-label="Remove this staff timing" title="Remove this staff timing">' +
                ic('trash', 's') +
                '</button></div>' +
                '<div class="two">' +
                field('Starts at', tpField('ssF' + i, z.from)) +
                field('Ends at', tpField('ssT' + i, z.to)) +
                '</div>' +
                '<label style="display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13.5px;cursor:pointer"><input type="checkbox" id="ssX' +
                i +
                '"' +
                (z.full ? ' checked' : '') +
                '> Full-time working hours <span class="faint" style="margin-left:auto">' +
                (z.to > z.from ? hrs(z.from, z.to) : '') +
                '</span></label></div>'
              );
            })
            .join('')
        : '<div class="card empty">No staff timing yet. Add one for teaching staff and one for office staff.</div>') +
      '<button class="bt ol w" data-act="ssAdd">' +
      ic('plus', 's') +
      'Add staff timing</button>' +
      '<p class="note">' +
      daysLine() +
      '. Holidays are added from Add Holidays.</p>',
    dock: '<div class="btns"><button class="bt" data-act="setDaysSave">Save working days and timings</button></div>',
  };
};
/* Class and section timings: class default, sections inherit it unless overridden. Students follow their section. */
V['settimcls'] = function () {
  var opt = function (sel, inh) {
    return (
      (inh != null
        ? '<option value=""' + (sel ? '' : ' selected') + '>' + esc(inh) + '</option>'
        : '') +
      SETUP.tim
        .map(function (t, i) {
          return (
            '<option value="' +
            t.id +
            '"' +
            (t.id === sel ? ' selected' : '') +
            '>' +
            esc(t.n) +
            (i ? '' : ' (default)') +
            ' · ' +
            timLine(t) +
            '</option>'
          );
        })
        .join('')
    );
  };
  return {
    title: 'Class timings',
    sub: SETUP.tim.length + ' student timing' + (SETUP.tim.length === 1 ? '' : 's'),
    body:
      '<p class="note">Sections follow their class timing unless you pick another one. Students always follow their section’s timing; there are no per-student timings.</p>' +
      (CLS12.length
        ? CLS12.map(function (c) {
            return (
              '<div class="card pad" style="margin-bottom:12px"><label class="lbl" for="ct' +
              c +
              '">' +
              CLN(c) +
              ' · class timing</label><select class="in" id="ct' +
              c +
              '" data-ctim="' +
              c +
              '" style="margin:0">' +
              opt(clsTim(c).id) +
              '</select>' +
              SEC(c)
                .map(function (z) {
                  var k = c + '|' + z;
                  return (
                    '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><span class="ava" style="flex:none">' +
                    secAv(z) +
                    '</span><select class="in" aria-label="Timing for ' +
                    CLN(c) +
                    '-' +
                    esc(z) +
                    '" data-stim="' +
                    esc(k) +
                    '" style="margin:0;flex:1;min-width:0">' +
                    opt(
                      SETUP.stim[k] && timById(SETUP.stim[k]) ? SETUP.stim[k] : '',
                      'Same as class · ' + clsTim(c).n,
                    ) +
                    '</select></div>'
                  );
                })
                .join('') +
              '</div>'
            );
          }).join('')
        : '<div class="card empty">No approved classes yet.</div>'),
  };
};
/* Set up classes: the Class & Section Setup page (Class Setup.html) shown as it is. Every class it confirms is sent to the
   Principal as one "New class" request; approving it adds the sections, Class 11/12 streams, subjects and planned students. */
var CLSSRC =
  'PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIj48aGVhZD48bWV0YSBjaGFyc2V0PSJ1dGYtOCI+PHRpdGxlPkNsYXNzIFNldHVwPC90aXRsZT4KPG1ldGEgbmFtZT0idmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xLCB2aWV3cG9ydC1maXQ9Y292ZXIiPgo8c3R5bGU+Cjpyb290ey0tYmc6I2Y2ZjdmYjstLWNhcmQ6I2ZmZjstLXR4OiMxYjFmMmE7LS1tdTojNmI3MjgwOy0tYWM6IzRmNDZlNTstLWJkOiNlM2U2ZWU7LS1vazojMTZhMzRhOy0tZXI6I2RjMjYyNjtjb2xvci1zY2hlbWU6bGlnaHQ7Ym94LXNpemluZzpib3JkZXItYm94O3BhZGRpbmctdG9wOmVudihzYWZlLWFyZWEtaW5zZXQtdG9wLDBweCk7cGFkZGluZy1ib3R0b206ZW52KHNhZmUtYXJlYS1pbnNldC1ib3R0b20sMHB4KX0KQG1lZGlhIChwcmVmZXJzLWNvbG9yLXNjaGVtZTpkYXJrKXs6cm9vdDpub3QoW2RhdGEtdGhlbWU9ImxpZ2h0Il0pey0tYmc6IzEyMTQxYjstLWNhcmQ6IzFjMWYyYTstLXR4OiNlZWYwZjY7LS1tdTojOThhMGIzOy0tYWM6IzgxOGNmODstLWJkOiMyYzMwNDA7LS1lcjojZjg3MTcxO2NvbG9yLXNjaGVtZTpkYXJrfX0KOnJvb3RbZGF0YS10aGVtZT0iZGFyayJdey0tYmc6IzEyMTQxYjstLWNhcmQ6IzFjMWYyYTstLXR4OiNlZWYwZjY7LS1tdTojOThhMGIzOy0tYWM6IzgxOGNmODstLWJkOiMyYzMwNDA7LS1lcjojZjg3MTcxO2NvbG9yLXNjaGVtZTpkYXJrfQoqe2JveC1zaXppbmc6Ym9yZGVyLWJveH1ib2R5e21hcmdpbjowO2JhY2tncm91bmQ6dmFyKC0tYmcpO2NvbG9yOnZhcigtLXR4KTtmb250OjE1cHggc3lzdGVtLXVpLHNhbnMtc2VyaWZ9Ci53e21heC13aWR0aDo4NjBweDttYXJnaW46MCBhdXRvO3BhZGRpbmc6MTZweH0KaDF7Zm9udC1zaXplOjIwcHg7bWFyZ2luOjRweCAwfS5zdWJ7Y29sb3I6dmFyKC0tbXUpO21hcmdpbjowIDAgMTJweH0KLnN0ZXBze2Rpc3BsYXk6ZmxleDtnYXA6OHB4O21hcmdpbjo4cHggMCAxNHB4fS5zdHtmbGV4OjE7cGFkZGluZzo4cHg7Ym9yZGVyLXJhZGl1czo4cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1iZCk7dGV4dC1hbGlnbjpjZW50ZXI7Y29sb3I6dmFyKC0tbXUpO2ZvbnQtc2l6ZToxM3B4fS5zdC5vbntiYWNrZ3JvdW5kOnZhcigtLWFjKTtjb2xvcjojZmZmO2JvcmRlci1jb2xvcjp2YXIoLS1hYyl9CmJ1dHRvbi5zdHtiYWNrZ3JvdW5kOnRyYW5zcGFyZW50O2NvbG9yOnZhcigtLW11KTtmb250OmluaGVyaXQ7Zm9udC1zaXplOjEzcHg7Zm9udC13ZWlnaHQ6NjAwO2N1cnNvcjpwb2ludGVyfWJ1dHRvbi5zdDpob3Zlcntib3JkZXItY29sb3I6dmFyKC0tYWMpfWJ1dHRvbi5zdC5vbntiYWNrZ3JvdW5kOnZhcigtLWFjKTtjb2xvcjojZmZmfQoucm93e2JhY2tncm91bmQ6dmFyKC0tY2FyZCk7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1iZCk7Ym9yZGVyLXJhZGl1czoxMnB4O3BhZGRpbmc6MTBweCAxMnB4O21hcmdpbi1ib3R0b206OHB4O2Rpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweCAxMnB4fQoucm93Lm9mZntvcGFjaXR5Oi43NX0KLmNue2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweDtmb250LXdlaWdodDo2MDA7bWluLXdpZHRoOjEyMHB4fQppbnB1dFt0eXBlPWNoZWNrYm94XXt3aWR0aDoxOHB4O2hlaWdodDoxOHB4O2FjY2VudC1jb2xvcjp2YXIoLS1hYyl9Ci5zZWNze2Rpc3BsYXk6ZmxleDtmbGV4LXdyYXA6d3JhcDtnYXA6NnB4O2ZsZXg6MTthbGlnbi1pdGVtczpjZW50ZXJ9Ci5jaGlwe2Rpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjZweDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJkKTtib3JkZXItcmFkaXVzOjhweDtwYWRkaW5nOjRweCA4cHh9Ci5jaGlwLm9ue2JvcmRlci1jb2xvcjp2YXIoLS1hYyl9Ci5ue3dpZHRoOjY0cHg7cGFkZGluZzo0cHggNnB4O2JvcmRlcjoxcHggc29saWQgdmFyKC0tYmQpO2JvcmRlci1yYWRpdXM6NnB4O2JhY2tncm91bmQ6dmFyKC0tYmcpO2NvbG9yOnZhcigtLXR4KX0KLmFkZHt3aWR0aDo1NnB4O3BhZGRpbmc6NXB4IDZweDtib3JkZXI6MXB4IGRhc2hlZCB2YXIoLS1iZCk7Ym9yZGVyLXJhZGl1czo2cHg7YmFja2dyb3VuZDp0cmFuc3BhcmVudDtjb2xvcjp2YXIoLS10eCl9CmJ1dHRvbntib3JkZXI6MDtib3JkZXItcmFkaXVzOjhweDtwYWRkaW5nOjhweCAxMnB4O2JhY2tncm91bmQ6dmFyKC0tYWMpO2NvbG9yOiNmZmY7Zm9udC13ZWlnaHQ6NjAwO2N1cnNvcjpwb2ludGVyfQpidXR0b24uZ3tiYWNrZ3JvdW5kOnRyYW5zcGFyZW50O2NvbG9yOnZhcigtLWFjKTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWFjKX0KYnV0dG9uLnNte3BhZGRpbmc6NXB4IDEwcHg7Zm9udC1zaXplOjEzcHh9CmJ1dHRvbi5pY3tiYWNrZ3JvdW5kOnRyYW5zcGFyZW50O2NvbG9yOnZhcigtLW11KTtwYWRkaW5nOjAgM3B4O2ZvbnQtc2l6ZToxNHB4O2xpbmUtaGVpZ2h0OjE7Zm9udC13ZWlnaHQ6NjAwfQpidXR0b24uaWM6aG92ZXJ7Y29sb3I6dmFyKC0tYWMpfWJ1dHRvbi5pYy54OmhvdmVye2NvbG9yOnZhcigtLWVyKX0KLnRvdHttYXJnaW4tbGVmdDphdXRvO2ZvbnQtd2VpZ2h0OjYwMDtjb2xvcjp2YXIoLS1vayk7d2hpdGUtc3BhY2U6bm93cmFwfQouYmFye3Bvc2l0aW9uOnN0aWNreTtib3R0b206MDtiYWNrZ3JvdW5kOnZhcigtLWJnKTtwYWRkaW5nOjEwcHggMDtkaXNwbGF5OmZsZXg7Z2FwOjhweDthbGlnbi1pdGVtczpjZW50ZXI7anVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW59CnRhYmxle3dpZHRoOjEwMCU7Ym9yZGVyLWNvbGxhcHNlOmNvbGxhcHNlO2JhY2tncm91bmQ6dmFyKC0tY2FyZCk7Ym9yZGVyLXJhZGl1czoxMnB4O292ZXJmbG93OmhpZGRlbn0KdGgsdGR7cGFkZGluZzoxMHB4O3RleHQtYWxpZ246bGVmdDtib3JkZXItYm90dG9tOjFweCBzb2xpZCB2YXIoLS1iZCk7dmVydGljYWwtYWxpZ246dG9wfXRoe2NvbG9yOnZhcigtLW11KTtmb250LXNpemU6MTNweH0KdGQuY2x7Zm9udC13ZWlnaHQ6NjAwO2JvcmRlci1yaWdodDoxcHggc29saWQgdmFyKC0tYmQpfXRyLnN1YnQgdGR7YmFja2dyb3VuZDp2YXIoLS1iZyk7Zm9udC13ZWlnaHQ6NjAwO2ZvbnQtc2l6ZToxM3B4fS5tdXtjb2xvcjp2YXIoLS1tdSl9Ci5zdWJze2ZsZXgtYmFzaXM6MTAwJTtkaXNwbGF5OmZsZXg7ZmxleC13cmFwOndyYXA7Z2FwOjZweDthbGlnbi1pdGVtczpjZW50ZXI7Ym9yZGVyLXRvcDoxcHggZGFzaGVkIHZhcigtLWJkKTtwYWRkaW5nLXRvcDo4cHh9Lmxie2NvbG9yOnZhcigtLW11KTtmb250LXNpemU6MTNweDtmb250LXdlaWdodDo2MDB9Ci5kZHtwb3NpdGlvbjpyZWxhdGl2ZX0uZGQgYnV0dG9ue3BhZGRpbmc6NXB4IDEwcHg7Zm9udC1zaXplOjEzcHh9LnBue3Bvc2l0aW9uOmFic29sdXRlO3RvcDoxMDAlO2xlZnQ6MDt6LWluZGV4OjIwO21hcmdpbi10b3A6NHB4O2JhY2tncm91bmQ6dmFyKC0tY2FyZCk7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1iZCk7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6NnB4O21pbi13aWR0aDoyMTBweDttYXgtaGVpZ2h0OjIyMHB4O292ZXJmbG93OmF1dG87Ym94LXNoYWRvdzowIDhweCAyNHB4IHJnYmEoMCwwLDAsLjIpfS5vcHR7ZGlzcGxheTpmbGV4O2dhcDo4cHg7YWxpZ24taXRlbXM6Y2VudGVyO3BhZGRpbmc6NnB4IDhweDtib3JkZXItcmFkaXVzOjZweDtjdXJzb3I6cG9pbnRlcn0ub3B0OmhvdmVye2JhY2tncm91bmQ6dmFyKC0tYmcpfQoub3Z7b3ZlcmZsb3cteDphdXRvfS50b2FzdHtjb2xvcjp2YXIoLS1vayk7Zm9udC13ZWlnaHQ6NjAwfQovKiBDbGFzcyAxMSBhbmQgMTI6IHN0cmVhbSBjYXJkcywgdGhlbiB0aGUgY2hvc2VuIHN0cmVhbSdzIHNlY3Rpb25zIGFuZCBzdWJqZWN0cyAqLwouc3RybXtmbGV4LWJhc2lzOjEwMCU7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maWxsLG1pbm1heCgxMzBweCwxZnIpKTtnYXA6OHB4O2JvcmRlci10b3A6MXB4IGRhc2hlZCB2YXIoLS1iZCk7cGFkZGluZy10b3A6MTBweH0KLnNje2JhY2tncm91bmQ6dmFyKC0tYmcpO2NvbG9yOnZhcigtLXR4KTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJkKTt0ZXh0LWFsaWduOmxlZnQ7ZGlzcGxheTpmbGV4O2ZsZXgtZGlyZWN0aW9uOmNvbHVtbjtnYXA6MnB4O3BhZGRpbmc6OXB4IDEycHg7Zm9udC13ZWlnaHQ6NjAwfQouc2Mgc21hbGx7Y29sb3I6dmFyKC0tbXUpO2ZvbnQtd2VpZ2h0OjUwMDtmb250LXNpemU6MTJweH0KLnNjLm9ue2JvcmRlci1jb2xvcjp2YXIoLS1hYyl9LnNjLm9uIC5zY3R7Y29sb3I6dmFyKC0tYWMpfQouc2MuY3Vye2JveC1zaGFkb3c6aW5zZXQgMCAwIDAgMnB4IHZhcigtLWFjKTtiYWNrZ3JvdW5kOmNvbG9yLW1peChpbiBzcmdiLHZhcigtLWFjKSAxMCUsdmFyKC0tY2FyZCkpfQouc2MucGx1c3tib3JkZXItc3R5bGU6ZGFzaGVkO2NvbG9yOnZhcigtLWFjKTtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO2FsaWduLWl0ZW1zOmNlbnRlcn0KLnNwe2ZsZXgtYmFzaXM6MTAwJTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJkKTtib3JkZXItcmFkaXVzOjEwcHg7cGFkZGluZzoxMnB4O2Rpc3BsYXk6ZmxleDtmbGV4LWRpcmVjdGlvbjpjb2x1bW47Z2FwOjEycHg7YmFja2dyb3VuZDp2YXIoLS1iZyl9Ci5zcCAuc3Vic3tib3JkZXItdG9wOjA7cGFkZGluZy10b3A6MH0KLnBoe2Rpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweDtmbGV4LXdyYXA6d3JhcH0KLmluY3tkaXNwbGF5OmZsZXg7Z2FwOjhweDthbGlnbi1pdGVtczpjZW50ZXI7Zm9udC13ZWlnaHQ6NjAwO2N1cnNvcjpwb2ludGVyfQouZmx7ZGlzcGxheTpmbGV4O2ZsZXgtd3JhcDp3cmFwO2dhcDo2cHg7YWxpZ24taXRlbXM6Y2VudGVyfS5mbD4ubGJ7bWluLXdpZHRoOjY0cHh9Ci50eHtwYWRkaW5nOjZweCA4cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1iZCk7Ym9yZGVyLXJhZGl1czo2cHg7YmFja2dyb3VuZDp2YXIoLS1jYXJkKTtjb2xvcjp2YXIoLS10eCk7bWluLXdpZHRoOjIyMHB4O2ZvbnQ6aW5oZXJpdDtmbGV4OjE7bWF4LXdpZHRoOjMyMHB4fQoubm17d2lkdGg6NzBweDtwYWRkaW5nOjNweCA2cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1hYyk7Ym9yZGVyLXJhZGl1czo2cHg7YmFja2dyb3VuZDp2YXIoLS1jYXJkKTtjb2xvcjp2YXIoLS10eCk7Zm9udDppbmhlcml0fQouaGludHtjb2xvcjp2YXIoLS1tdSk7Zm9udC1zaXplOjEzcHg7bWFyZ2luOjB9Ci5iYWR7Ym9yZGVyLWNvbG9yOnZhcigtLWVyKSFpbXBvcnRhbnQ7Ym94LXNoYWRvdzowIDAgMCAxcHggdmFyKC0tZXIpfQouZXJ7Y29sb3I6dmFyKC0tZXIpO2ZvbnQtc2l6ZToxM3B4O21hcmdpbjowO2ZsZXgtYmFzaXM6MTAwJTtmb250LXdlaWdodDo2MDB9Ci5lYntib3JkZXI6MXB4IHNvbGlkIHZhcigtLWVyKTtiYWNrZ3JvdW5kOmNvbG9yLW1peChpbiBzcmdiLHZhcigtLWVyKSA4JSx2YXIoLS1jYXJkKSk7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6MTBweCAxMnB4O21hcmdpbi1ib3R0b206MTBweDtmb250LXNpemU6MTMuNXB4fQouZWIgdWx7bWFyZ2luOjZweCAwIDA7cGFkZGluZy1sZWZ0OjE4cHh9Cmh0bWwsYm9keXtzY3JvbGxiYXItd2lkdGg6bm9uZX1odG1sOjotd2Via2l0LXNjcm9sbGJhcixib2R5Ojotd2Via2l0LXNjcm9sbGJhcntkaXNwbGF5Om5vbmV9PC9zdHlsZT48L2hlYWQ+PGJvZHk+PGRpdiBjbGFzcz0idyI+CjxoMT5DbGFzcyAmYW1wOyBTZWN0aW9uIFNldHVwPC9oMT48cCBjbGFzcz0ic3ViIj5DbGFzc2VzIHNlbGVjdCBrYXJvLCBzZWN0aW9ucyB0aWNrIGthcm8sIHN0dWRlbnRzIGthIGNvdW50IGRhYWxvLiBDbGFzcyAxMSBhdXIgMTIgbWVpbiBwZWhsZSBzdHJlYW0gY2h1bm8uPC9wPgo8ZGl2IGNsYXNzPSJzdGVwcyIgcm9sZT0idGFibGlzdCI+PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJzdCBvbiIgaWQ9InMxIiByb2xlPSJ0YWIiIGFyaWEtc2VsZWN0ZWQ9InRydWUiPjEgwrcgU2V0dXA8L2J1dHRvbj48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InN0IiBpZD0iczIiIHJvbGU9InRhYiIgYXJpYS1zZWxlY3RlZD0iZmFsc2UiPjIgwrcgUmV2aWV3PC9idXR0b24+PC9kaXY+CjxkaXYgaWQ9InAxIj48ZGl2IGlkPSJlcnIiIGNsYXNzPSJlYiIgcm9sZT0iYWxlcnQiIGhpZGRlbj48L2Rpdj48bGFiZWwgY2xhc3M9InJvdyIgc3R5bGU9ImN1cnNvcjpwb2ludGVyIj48c3BhbiBjbGFzcz0iY24iPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgaWQ9ImFsbCI+IFNlbGVjdCBhbGwgY2xhc3Nlczwvc3Bhbj48L2xhYmVsPjxkaXYgaWQ9Imxpc3QiPjwvZGl2Pgo8ZGl2IGNsYXNzPSJiYXIiPjxiIGlkPSJndCI+MCBzdHVkZW50czwvYj48YnV0dG9uIGlkPSJuZXh0Ij5OZXh0IOKGkjwvYnV0dG9uPjwvZGl2PjwvZGl2Pgo8ZGl2IGlkPSJwMiIgaGlkZGVuPjxkaXYgY2xhc3M9Im92Ij48dGFibGU+PHRoZWFkPjx0cj48dGg+Q2xhc3M8L3RoPjx0aD5TdHJlYW08L3RoPjx0aD5TZWN0aW9uczwvdGg+PHRoPlN0dWRlbnRzPC90aD48dGg+U3ViamVjdHM8L3RoPjwvdHI+PC90aGVhZD48dGJvZHkgaWQ9InRiIj48L3Rib2R5PjwvdGFibGU+PC9kaXY+CjxkaXYgY2xhc3M9ImJhciI+PGJ1dHRvbiBjbGFzcz0iZyIgaWQ9ImJhY2siPuKGkCBCYWNrPC9idXR0b24+PHNwYW4gaWQ9Im1zZyIgY2xhc3M9InRvYXN0Ij48L3NwYW4+PGJ1dHRvbiBpZD0ic2F2ZSI+Q29uZmlybTwvYnV0dG9uPjwvZGl2PjwvZGl2Pgo8L2Rpdj4KPHNjcmlwdD4KY29uc3QgbmFtZXM9WydOdXJzZXJ5JywnTEtHJywnVUtHJywuLi5BcnJheS5mcm9tKHtsZW5ndGg6MTJ9LChfLGkpPT4nQ2xhc3MgJysoaSsxKSldOwpjb25zdCBzdWJqRm9yPW49Pntjb25zdCBrPW5hbWVzLmluZGV4T2Yobik7aWYoazwzKXJldHVyblsnRW5nbGlzaCcsJ0hpbmRpJywnTWFyYXRoaScsJ01hdGhzJywnRVZTJywnUmh5bWVzJywnRHJhd2luZycsJ0NvbG91cmluZycsJ1N0b3J5IFRlbGxpbmcnLCdQaG9uaWNzJywnSGFuZHdyaXRpbmcnLCdBcnQgJiBDcmFmdCcsJ011c2ljJywnRGFuY2UnLCdNb3JhbCBTY2llbmNlJywnR2VuZXJhbCBLbm93bGVkZ2UnLCdQaHlzaWNhbCBFZHVjYXRpb24nLCdDb21wdXRlcicsJ09yYWwgU2tpbGxzJywnQWN0aXZpdHknXTtpZihrPD03KXJldHVyblsnRW5nbGlzaCcsJ0hpbmRpJywnTWFyYXRoaScsJ1NhbnNrcml0JywnTWF0aHMnLCdFVlMnLCdTY2llbmNlJywnU29jaWFsIFN0dWRpZXMnLCdDb21wdXRlcicsJ0dlbmVyYWwgS25vd2xlZGdlJywnTW9yYWwgU2NpZW5jZScsJ0RyYXdpbmcnLCdBcnQgJiBDcmFmdCcsJ011c2ljJywnRGFuY2UnLCdQaHlzaWNhbCBFZHVjYXRpb24nLCdZb2dhJywnSGFuZHdyaXRpbmcnLCdMaWJyYXJ5JywnU3Bva2VuIEVuZ2xpc2gnXTtpZihrPD0xMilyZXR1cm5bJ0VuZ2xpc2gnLCdIaW5kaScsJ01hcmF0aGknLCdTYW5za3JpdCcsJ01hdGhzJywnU2NpZW5jZScsJ1BoeXNpY3MnLCdDaGVtaXN0cnknLCdCaW9sb2d5JywnU29jaWFsIFNjaWVuY2UnLCdIaXN0b3J5JywnR2VvZ3JhcGh5JywnQ2l2aWNzJywnQ29tcHV0ZXInLCdJbmZvcm1hdGlvbiBUZWNobm9sb2d5JywnTW9yYWwgU2NpZW5jZScsJ0RyYXdpbmcnLCdNdXNpYycsJ1BoeXNpY2FsIEVkdWNhdGlvbicsJ0dlbmVyYWwgS25vd2xlZGdlJ107cmV0dXJuWydFbmdsaXNoJywnSGluZGknLCdNYXJhdGhpJywnTWF0aHMnLCdQaHlzaWNzJywnQ2hlbWlzdHJ5JywnQmlvbG9neScsJ0NvbXB1dGVyIFNjaWVuY2UnLCdJbmZvcm1hdGlvbiBQcmFjdGljZXMnLCdBY2NvdW50YW5jeScsJ0J1c2luZXNzIFN0dWRpZXMnLCdFY29ub21pY3MnLCdTdGF0aXN0aWNzJywnSGlzdG9yeScsJ0dlb2dyYXBoeScsJ1BvbGl0aWNhbCBTY2llbmNlJywnU29jaW9sb2d5JywnUHN5Y2hvbG9neScsJ1BoeXNpY2FsIEVkdWNhdGlvbicsJ0VudHJlcHJlbmV1cnNoaXAnXX07Ci8qIENsYXNzIDExIGFuZCAxMjogc3ViamVjdHMgb2ZmZXJlZCBpbiBlYWNoIHN0cmVhbSdzIGRyb3Bkb3duLiBOb3RoaW5nIGlzIHRpY2tlZCBieSBkZWZhdWx0OyBjdXN0b20gc3ViamVjdHMgY2FuIGJlIGFkZGVkLiAqLwpjb25zdCBTVFJFQU1fU1VCUz17CiBTY2llbmNlOlsnUGh5c2ljcycsJ0NoZW1pc3RyeScsJ01hdGhlbWF0aWNzJywnQmlvbG9neScsJ0VuZ2xpc2gnLCdDb21wdXRlciBTY2llbmNlJywnSW5mb3JtYXRpb24gUHJhY3RpY2VzJywnQmlvdGVjaG5vbG9neScsJ0VsZWN0cm9uaWNzJywnUGh5c2ljYWwgRWR1Y2F0aW9uJywnSGluZGknLCdNYXJhdGhpJ10sCiBDb21tZXJjZTpbJ0FjY291bnRhbmN5JywnQnVzaW5lc3MgU3R1ZGllcycsJ0Vjb25vbWljcycsJ01hdGhlbWF0aWNzJywnRW5nbGlzaCcsJ1N0YXRpc3RpY3MnLCdJbmZvcm1hdGlvbiBQcmFjdGljZXMnLCdFbnRyZXByZW5ldXJzaGlwJywnUGh5c2ljYWwgRWR1Y2F0aW9uJywnSGluZGknLCdNYXJhdGhpJ10sCiBBcnRzOlsnSGlzdG9yeScsJ0dlb2dyYXBoeScsJ1BvbGl0aWNhbCBTY2llbmNlJywnRWNvbm9taWNzJywnU29jaW9sb2d5JywnUHN5Y2hvbG9neScsJ0VuZ2xpc2gnLCdQaGlsb3NvcGh5JywnRmluZSBBcnRzJywnUGh5c2ljYWwgRWR1Y2F0aW9uJywnSGluZGknLCdNYXJhdGhpJ10sCiBPdGhlcnM6WydFbmdsaXNoJywnSGluZGknLCdNYXJhdGhpJywnQ29tcHV0ZXIgU2NpZW5jZScsJ1BoeXNpY2FsIEVkdWNhdGlvbiddfTsKY29uc3QgQlVJTFRJTj1bJ1NjaWVuY2UnLCdDb21tZXJjZScsJ0FydHMnXTsKLyogZXZlcnkgc3RyZWFtIGdldHMgaXRzIG93biBjb3B5IG9mIHNlY3Rpb25zIGFuZCBzdWJqZWN0cywgc28gbm90aGluZyBpcyBzaGFyZWQgYmV0d2VlbiBzdHJlYW1zIG9yIGNsYXNzZXMgKi8KY29uc3QgbWtTZWNzPSgpPT5bJ0EnLCdCJywnQycsJ0QnXS5tYXAoeD0+KHt4LG9uOmZhbHNlLGM6JycsY3U6ZmFsc2V9KSk7CmNvbnN0IG1rU3RyZWFtPWtleT0+KHtrZXksbmFtZTprZXk9PT0nT3RoZXJzJz8nJzprZXksb246ZmFsc2Usb3BlbjpmYWxzZSxzZWNzOm1rU2VjcygpLHN1YnM6U1RSRUFNX1NVQlNba2V5XS5tYXAoeD0+KHt4LG9uOmZhbHNlLGN1OmZhbHNlfSkpfSk7Ci8qIGluc2lkZSB0aGUgc2Nob29sIGFwcDogY2xhc3NlcyBhbHJlYWR5IGFkZGVkIChvciB3YWl0aW5nIGZvciBhcHByb3ZhbCkgY2FuJ3QgYmUgYWRkZWQgYWdhaW4gKi8KY29uc3QgRVhJU1Q9KCgpPT57dHJ5e3JldHVybiBwYXJlbnQhPT13aW5kb3cmJnBhcmVudC5jbHNUYWtlbj9wYXJlbnQuY2xzVGFrZW4oKTpbXX1jYXRjaChfKXtyZXR1cm4gW119fSkoKTsKY29uc3QgUz1uYW1lcy5tYXAobj0+e2NvbnN0IGhzPW49PT0nQ2xhc3MgMTEnfHxuPT09J0NsYXNzIDEyJzsKIHJldHVybiB7bixvbjpmYWxzZSxocyxlcnI6Jycsc3ViczpzdWJqRm9yKG4pLm1hcCh4PT4oe3gsb246ZmFsc2UsY3U6ZmFsc2V9KSksc2VjczpbJ0EnLCdCJywnQycsJ0QnXS5tYXAoeD0+KHt4LG9uOmZhbHNlLGM6JycsY3U6ZmFsc2V9KSksCiAgc3RyZWFtczpocz9bLi4uQlVJTFRJTi5tYXAobWtTdHJlYW0pLG1rU3RyZWFtKCdPdGhlcnMnKV06bnVsbCxjdXI6MH19KTsKbGV0IEVEPW51bGwsdHJpZWQ9ZmFsc2U7LyogRUQgPSBjdXN0b20gZW50cnkgYmVpbmcgcmVuYW1lZDogJ3NlY3xpLHMsaicgb3IgJ3N1YnxpLHMsaycgKi8KY29uc3QgJD1pZD0+ZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpOwpjb25zdCBlc2M9dj0+U3RyaW5nKHYpLnJlcGxhY2UoL1smPD4iXS9nLGNoPT4oeycmJzonJmFtcDsnLCc8JzonJmx0OycsJz4nOicmZ3Q7JywnIic6JyZxdW90Oyd9W2NoXSkpOwpjb25zdCBsb3c9dj0+U3RyaW5nKHYpLnRyaW0oKS50b0xvd2VyQ2FzZSgpOwovKiBzID0gLTEgZm9yIGEgbm9ybWFsIGNsYXNzLCBvdGhlcndpc2UgdGhlIHN0cmVhbSBpbmRleCBvZiBDbGFzcyAxMSBvciAxMiAqLwpjb25zdCB0Zz0oaSxzKT0+czwwP1NbaV06U1tpXS5zdHJlYW1zW3NdOwpjb25zdCBva0NudD12PT4vXlxkKyQvLnRlc3QoU3RyaW5nKHYpLnRyaW0oKSk7CmNvbnN0IGNudE9mPW89Pm8uc2Vjcy5maWx0ZXIoeD0+eC5vbikucmVkdWNlKChhLHgpPT5hKyhva0NudCh4LmMpPyt4LmM6MCksMCk7CmNvbnN0IGNudD1jPT5jLmhzP2Muc3RyZWFtcy5maWx0ZXIodD0+dC5vbikucmVkdWNlKChhLHQpPT5hK2NudE9mKHQpLDApOmNudE9mKGMpOwpjb25zdCBzTmFtZT10PT50LmtleT09PSdPdGhlcnMnPyh0Lm5hbWUudHJpbSgpfHwnT3RoZXJzJyk6dC5rZXk7CmNvbnN0IGFsbFRhcmdldHM9KCk9PlMuZmxhdE1hcChjPT5jLmhzP1tjLC4uLmMuc3RyZWFtc106W2NdKTsKZnVuY3Rpb24gdG90KCl7JCgnZ3QnKS50ZXh0Q29udGVudD1TLmZpbHRlcihjPT5jLm9uKS5yZWR1Y2UoKGEsYyk9PmErY250KGMpLDApKycgc3R1ZGVudHMgdG90YWwnfQoKZnVuY3Rpb24gc2VjQ2hpcHMoaSxzLG8pe3JldHVybiBvLnNlY3MubWFwKCh4LGopPT57Y29uc3QgcD1gJHtpfSwke3N9LCR7an1gLGJhZD14Lm9uJiYoU3RyaW5nKHguYykudHJpbSgpIT09Jyd8fHRyaWVkKSYmIW9rQ250KHguYyk7CiBpZihFRD09PSdzZWN8JytwKXJldHVybiBgPHNwYW4gY2xhc3M9ImNoaXAgb24iPjxpbnB1dCBjbGFzcz0ibm0iIGRhdGEtcmVuPSJzZWN8JHtwfSIgdmFsdWU9IiR7ZXNjKHgueCl9IiBtYXhsZW5ndGg9IjYiIGFyaWEtbGFiZWw9IlJlbmFtZSBzZWN0aW9uICR7ZXNjKHgueCl9Ij48L3NwYW4+YDsKIHJldHVybiBgPHNwYW4gY2xhc3M9ImNoaXAgJHt4Lm9uPydvbic6Jyd9Ij48bGFiZWwgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6NnB4O2FsaWduLWl0ZW1zOmNlbnRlciI+PGlucHV0IHR5cGU9ImNoZWNrYm94IiAke3gub24/J2NoZWNrZWQnOicnfSBkYXRhLXM9IiR7cH0iPiR7ZXNjKHgueCl9PC9sYWJlbD5gCiAgKyh4LmN1P2A8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImljIiBkYXRhLWVkPSJzZWN8JHtwfSIgYXJpYS1sYWJlbD0iUmVuYW1lIHNlY3Rpb24gJHtlc2MoeC54KX0iIHRpdGxlPSJSZW5hbWUiPuKcjjwvYnV0dG9uPjxidXR0b24gdHlwZT0iYnV0dG9uIiBjbGFzcz0iaWMgeCIgZGF0YS1ybT0ic2VjfCR7cH0iIGFyaWEtbGFiZWw9IlJlbW92ZSBzZWN0aW9uICR7ZXNjKHgueCl9IiB0aXRsZT0iUmVtb3ZlIj7DlzwvYnV0dG9uPmA6JycpCiAgKyh4Lm9uP2A8aW5wdXQgY2xhc3M9Im4ke2JhZD8nIGJhZCc6Jyd9IiB0eXBlPSJudW1iZXIiIG1pbj0iMCIgc3RlcD0iMSIgcGxhY2Vob2xkZXI9IlN0dS4iIHZhbHVlPSIke2VzYyh4LmMpfSIgZGF0YS1uPSIke3B9IiBhcmlhLWxhYmVsPSJTdHVkZW50cyBpbiBzZWN0aW9uICR7ZXNjKHgueCl9Ij5gOicnKStgPC9zcGFuPmB9KS5qb2luKCcnKQogK2A8aW5wdXQgY2xhc3M9ImFkZCIgcGxhY2Vob2xkZXI9IisgRSIgbWF4bGVuZ3RoPSI2IiBkYXRhLWE9IiR7aX0sJHtzfSIgYXJpYS1sYWJlbD0iQWRkIGEgc2VjdGlvbiI+YH0KCmZ1bmN0aW9uIHN1YlBpY2tlcihpLHMsbyl7Y29uc3QgcD1gJHtpfSwke3N9YDsKIHJldHVybiBgPHNwYW4gY2xhc3M9ImxiIj5TdWJqZWN0czwvc3Bhbj48ZGl2IGNsYXNzPSJkZCI+PGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJnIiBkYXRhLWRkPSIke3B9Ij5TZWxlY3Qgc3ViamVjdHMgJHtvLm9wZW4/J+KWtCc6J+KWvid9PC9idXR0b24+YAogICsoby5vcGVuPyc8ZGl2IGNsYXNzPSJwbiI+Jysoby5zdWJzLnNvbWUoeD0+IXgub24pP2A8bGFiZWwgY2xhc3M9Im9wdCI+PGlucHV0IHR5cGU9ImNoZWNrYm94IiBkYXRhLXNhbGw9IiR7cH0iPkFsbDwvbGFiZWw+YCtvLnN1YnMubWFwKCh4LGspPT54Lm9uPycnOmA8bGFiZWwgY2xhc3M9Im9wdCI+PGlucHV0IHR5cGU9ImNoZWNrYm94IiBkYXRhLXNiPSIke3B9LCR7a30iPiR7ZXNjKHgueCl9PC9sYWJlbD5gKS5qb2luKCcnKTonPHNwYW4gY2xhc3M9ImxiIj5TYWIgc2VsZWN0IGhvIGdheWU8L3NwYW4+JykrJzwvZGl2Pic6JycpK2A8L2Rpdj5gCiAgK28uc3Vicy5tYXAoKHgsayk9Pntjb25zdCBxPWAke3B9LCR7a31gO2lmKCF4Lm9uKXJldHVybiAnJzsKICAgaWYoRUQ9PT0nc3VifCcrcSlyZXR1cm4gYDxzcGFuIGNsYXNzPSJjaGlwIG9uIj48aW5wdXQgY2xhc3M9Im5tIiBzdHlsZT0id2lkdGg6MTQwcHgiIGRhdGEtcmVuPSJzdWJ8JHtxfSIgdmFsdWU9IiR7ZXNjKHgueCl9IiBtYXhsZW5ndGg9IjQwIiBhcmlhLWxhYmVsPSJSZW5hbWUgc3ViamVjdCAke2VzYyh4LngpfSI+PC9zcGFuPmA7CiAgIHJldHVybiBgPHNwYW4gY2xhc3M9ImNoaXAgb24iPjxsYWJlbCBzdHlsZT0iZGlzcGxheTpmbGV4O2dhcDo2cHg7YWxpZ24taXRlbXM6Y2VudGVyIj48aW5wdXQgdHlwZT0iY2hlY2tib3giIGNoZWNrZWQgZGF0YS1zYj0iJHtxfSI+JHtlc2MoeC54KX08L2xhYmVsPmAKICAgICsoeC5jdT9gPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJpYyIgZGF0YS1lZD0ic3VifCR7cX0iIGFyaWEtbGFiZWw9IlJlbmFtZSBzdWJqZWN0ICR7ZXNjKHgueCl9IiB0aXRsZT0iUmVuYW1lIj7inI48L2J1dHRvbj48YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9ImljIHgiIGRhdGEtcm09InN1Ynwke3F9IiBhcmlhLWxhYmVsPSJSZW1vdmUgc3ViamVjdCAke2VzYyh4LngpfSIgdGl0bGU9IlJlbW92ZSI+w5c8L2J1dHRvbj5gOicnKStgPC9zcGFuPmB9KS5qb2luKCcnKQogICtgPGlucHV0IGNsYXNzPSJhZGQiIHN0eWxlPSJ3aWR0aDoxMTBweCIgcGxhY2Vob2xkZXI9IisgU3ViamVjdCIgbWF4bGVuZ3RoPSI0MCIgZGF0YS1zYT0iJHtwfSIgYXJpYS1sYWJlbD0iQWRkIGEgY3VzdG9tIHN1YmplY3QiPmB9CgovKiBDbGFzcyAxMSAvIDEyOiBzdHJlYW0gY2FyZHMsIHRoZW4gdGhlIGNvbmZpZ3VyYXRpb24gb2YgdGhlIHN0cmVhbSBiZWluZyB2aWV3ZWQgKi8KZnVuY3Rpb24gc3RyZWFtQmxvY2soaSl7Y29uc3QgYz1TW2ldLGs9Yy5jdXIsdD1jLnN0cmVhbXNba10sbm09c05hbWUodCksbmFtZWQ9dC5rZXkhPT0nT3RoZXJzJ3x8dC5uYW1lLnRyaW0oKSxuQ3U9Yy5zdHJlYW1zLmZpbHRlcih4PT54LmtleT09PSdPdGhlcnMnKS5sZW5ndGg7CiBjb25zdCBjYXJkcz1jLnN0cmVhbXMubWFwKCh4LGopPT57Y29uc3QgbnM9eC5zZWNzLmZpbHRlcih5PT55Lm9uKS5sZW5ndGg7CiAgcmV0dXJuIGA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNjJHtqPT09az8nIGN1cic6Jyd9JHt4Lm9uPycgb24nOicnfSIgZGF0YS1zdj0iJHtpfSwke2p9IiBhcmlhLXByZXNzZWQ9IiR7aj09PWt9Ij48c3BhbiBjbGFzcz0ic2N0Ij4ke3gub24/J+KckyAnOicnfSR7ZXNjKHNOYW1lKHgpKX08L3NwYW4+PHNtYWxsPiR7eC5vbj9gJHtuc30gc2VjdGlvbiR7bnM9PT0xPycnOidzJ30gwrcgJHtjbnRPZih4KX0gc3R1ZGVudHNgOngua2V5PT09J090aGVycycmJiF4Lm5hbWUudHJpbSgpPydDdXN0b20gc3RyZWFtJzonTm90IG9mZmVyZWQnfTwvc21hbGw+PC9idXR0b24+YH0pLmpvaW4oJycpCiAgK2A8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9InNjIHBsdXMiIGRhdGEtc2FkZD0iJHtpfSIgYXJpYS1sYWJlbD0iQWRkIGFub3RoZXIgY3VzdG9tIHN0cmVhbSB0byAke2Mubn0iPisgQW5vdGhlciBzdHJlYW08L2J1dHRvbj5gOwogY29uc3QgYmFkTmFtZT10LmtleT09PSdPdGhlcnMnJiZ0Lm9uJiZ0cmllZCYmIXQubmFtZS50cmltKCk7CiByZXR1cm4gYDxkaXYgY2xhc3M9InN0cm0iIHJvbGU9Imdyb3VwIiBhcmlhLWxhYmVsPSIke2Mubn0gc3RyZWFtcyI+JHtjYXJkc308L2Rpdj48ZGl2IGNsYXNzPSJzcCI+YAogICtgPGRpdiBjbGFzcz0icGgiPjxsYWJlbCBjbGFzcz0iaW5jIj48aW5wdXQgdHlwZT0iY2hlY2tib3giIGRhdGEtc29uPSIke2l9LCR7a30iICR7dC5vbj8nY2hlY2tlZCc6Jyd9JHtuYW1lZD8nJzonIGRpc2FibGVkJ30+IE9mZmVyICR7ZXNjKG5tKX0gaW4gJHtjLm59PC9sYWJlbD5gCiAgKyh0LmtleT09PSdPdGhlcnMnJiYobkN1PjF8fHQubmFtZS50cmltKCkpP2A8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgY2xhc3M9Imcgc20iIGRhdGEtc3JtPSIke2l9LCR7a30iPlJlbW92ZSB0aGlzIHN0cmVhbTwvYnV0dG9uPmA6JycpK2A8L2Rpdj5gCiAgKyh0LmtleT09PSdPdGhlcnMnP2A8ZGl2IGNsYXNzPSJmbCI+PHNwYW4gY2xhc3M9ImxiIj5TdHJlYW0gbmFtZTwvc3Bhbj48aW5wdXQgY2xhc3M9InR4JHtiYWROYW1lPycgYmFkJzonJ30iIGRhdGEtc249IiR7aX0sJHtrfSIgdmFsdWU9IiR7ZXNjKHQubmFtZSl9IiBwbGFjZWhvbGRlcj0iZS5nLiBWb2NhdGlvbmFsLCBJVCwgQWdyaWN1bHR1cmUiIG1heGxlbmd0aD0iMzAiIGFyaWEtbGFiZWw9IkN1c3RvbSBzdHJlYW0gbmFtZSI+PC9kaXY+YDonJykKICArKG5hbWVkP2A8ZGl2IGNsYXNzPSJmbCI+PHNwYW4gY2xhc3M9ImxiIj5TZWN0aW9uczwvc3Bhbj48ZGl2IGNsYXNzPSJzZWNzIj4ke3NlY0NoaXBzKGksayx0KX08L2Rpdj48L2Rpdj48ZGl2IGNsYXNzPSJzdWJzIj4ke3N1YlBpY2tlcihpLGssdCl9PC9kaXY+YAogICA6YDxwIGNsYXNzPSJoaW50Ij5TdHJlYW0ga2EgbmFhbSBsaWtobywgcGhpciBzZWN0aW9ucyBhdXIgc3ViamVjdHMgZGlraGVuZ2UuPC9wPmApCiAgK2A8L2Rpdj5gfQoKZnVuY3Rpb24gcmVuZGVyKCl7CiAkKCdsaXN0JykuaW5uZXJIVE1MPScnOwogUy5mb3JFYWNoKChjLGkpPT57aWYoRVhJU1QuaW5jbHVkZXMoYy5uKSl7Y29uc3Qgcj1kb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtyLmNsYXNzTmFtZT0ncm93IG9mZic7ci5pbm5lckhUTUw9YDxsYWJlbCBjbGFzcz0iY24iPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgZGlzYWJsZWQ+ICR7Yy5ufTwvbGFiZWw+PHNwYW4gY2xhc3M9ImhpbnQiIHN0eWxlPSJmbGV4OjEiPkFscmVhZHkgYWRkZWQsIG9yIHdhaXRpbmcgZm9yIGFwcHJvdmFsPC9zcGFuPmA7JCgnbGlzdCcpLmFwcGVuZENoaWxkKHIpO3JldHVybn0KICBjb25zdCByPWRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO3IuY2xhc3NOYW1lPSdyb3cnKyhjLm9uPycnOicgb2ZmJyk7CiAgci5pbm5lckhUTUw9YDxsYWJlbCBjbGFzcz0iY24iPjxpbnB1dCB0eXBlPSJjaGVja2JveCIgJHtjLm9uPydjaGVja2VkJzonJ30gZGF0YS1jPSIke2l9Ij4gJHtjLm59PC9sYWJlbD5gCiAgICsoYy5ocz9gPHNwYW4gY2xhc3M9ImhpbnQiIHN0eWxlPSJmbGV4OjEiPiR7Yy5vbj8nSGFyIHN0cmVhbSBrZSBhcG5lIHNlY3Rpb25zIGF1ciBzdWJqZWN0cyc6J1NjaWVuY2UsIENvbW1lcmNlLCBBcnRzLCBPdGhlcnMnfTwvc3Bhbj5gOmA8ZGl2IGNsYXNzPSJzZWNzIj4ke3NlY0NoaXBzKGksLTEsYyl9PC9kaXY+YCkKICAgK2A8c3BhbiBjbGFzcz0idG90IiBpZD0idCR7aX0iPiR7Yy5vbj9jbnQoYyk6MH08L3NwYW4+YAogICArKGMub24/KGMuaHM/c3RyZWFtQmxvY2soaSk6YDxkaXYgY2xhc3M9InN1YnMiPiR7c3ViUGlja2VyKGksLTEsYyl9PC9kaXY+YCk6JycpCiAgICsoYy5lcnI/YDxwIGNsYXNzPSJlciIgcm9sZT0iYWxlcnQiPiR7ZXNjKGMuZXJyKX08L3A+YDonJyk7CiAgJCgnbGlzdCcpLmFwcGVuZENoaWxkKHIpfSk7CiB0b3QoKTsKIGlmKEVEKXtjb25zdCBlPWRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJlbl0nKTtpZihlKXtlLmZvY3VzKCk7ZS5zZWxlY3QoKX19fQoKY29uc3QgUD12PT52LnNwbGl0KCcsJykubWFwKE51bWJlcik7CmZ1bmN0aW9uIHNheShpLG0pe1NbaV0uZXJyPW19CiQoJ2xpc3QnKS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLGU9PnsKIGNvbnN0IHQ9ZS50YXJnZXQsZD10LmRhdGFzZXQ7CiBpZihkLmMhPT11bmRlZmluZWQpe2NvbnN0IGM9U1tkLmNdO2Mub249dC5jaGVja2VkO2MuZXJyPScnO2lmKGMub24mJiFjLmhzJiYhYy5zZWNzLnNvbWUocz0+cy5vbikpYy5zZWNzWzBdLm9uPXRydWU7cmVuZGVyKCl9CiBlbHNlIGlmKGQucyl7Y29uc3RbaSxzLGpdPVAoZC5zKSxvPXRnKGkscyk7by5zZWNzW2pdLm9uPXQuY2hlY2tlZDtTW2ldLmVycj0nJztpZih0LmNoZWNrZWQpe1NbaV0ub249dHJ1ZTtvLm9uPXRydWV9cmVuZGVyKCl9CiBlbHNlIGlmKGQuc29uKXtjb25zdFtpLGtdPVAoZC5zb24pO1NbaV0uc3RyZWFtc1trXS5vbj10LmNoZWNrZWQ7U1tpXS5lcnI9Jyc7cmVuZGVyKCl9CiBlbHNlIGlmKGQuc24pe2NvbnN0W2ksa109UChkLnNuKSxjPVNbaV0sc3Q9Yy5zdHJlYW1zW2tdLHY9dC52YWx1ZS50cmltKCkucmVwbGFjZSgvXHMrL2csJyAnKTsKICBpZih2JiYoQlVJTFRJTi5zb21lKGI9PmxvdyhiKT09PWxvdyh2KSl8fGxvdyh2KT09PSdvdGhlcnMnfHxjLnN0cmVhbXMuc29tZSgoeCxqKT0+aiE9PWsmJngua2V5PT09J090aGVycycmJmxvdyh4Lm5hbWUpPT09bG93KHYpKSkpe3NheShpLGAiJHt2fSIgc3RyZWFtICR7Yy5ufSBtZWluIHBlaGxlIHNlIGhhaS4gRG9vc3JhIG5hYW0gbGlraG8uYCk7c3QubmFtZT1zdC5zYXZlZHx8Jyd9CiAgZWxzZXtzdC5uYW1lPXY7c3Quc2F2ZWQ9djtjLmVycj0nJztpZih2KXN0Lm9uPXRydWV9cmVuZGVyKCl9CiBlbHNlIGlmKGQuc2FsbCl7Y29uc3RbaSxzXT1QKGQuc2FsbCk7dGcoaSxzKS5zdWJzLmZvckVhY2goeD0+eC5vbj10LmNoZWNrZWQpO3JlbmRlcigpfQogZWxzZSBpZihkLnNiKXtjb25zdFtpLHMsa109UChkLnNiKTt0ZyhpLHMpLnN1YnNba10ub249dC5jaGVja2VkO3JlbmRlcigpfQogZWxzZSBpZihkLnNhKXtjb25zdFtpLHNdPVAoZC5zYSksbz10ZyhpLHMpLHY9dC52YWx1ZS50cmltKCkucmVwbGFjZSgvXHMrL2csJyAnKTsKICBpZih2KXtjb25zdCBleD1vLnN1YnMuZmluZCh4PT5sb3coeC54KT09PWxvdyh2KSk7aWYoZXgpe2lmKGV4Lm9uKXNheShpLGAke2V4Lnh9IHBlaGxlIHNlIGxpc3QgbWVpbiBoYWkuYCk7ZWxzZXtleC5vbj10cnVlO1NbaV0uZXJyPScnfX1lbHNle28uc3Vicy5wdXNoKHt4OnYsb246dHJ1ZSxjdTp0cnVlfSk7U1tpXS5lcnI9Jyd9fXJlbmRlcigpfQogZWxzZSBpZihkLmEpe2NvbnN0W2ksc109UChkLmEpLG89dGcoaSxzKSx2PXQudmFsdWUudHJpbSgpLnRvVXBwZXJDYXNlKCk7CiAgaWYodil7aWYoby5zZWNzLnNvbWUoeD0+eC54PT09dikpc2F5KGksYFNlY3Rpb24gJHt2fSBwZWhsZSBzZSBoYWkke3M8MD8nJzonICgnK3NOYW1lKG8pKycpJ30uYCk7ZWxzZXtvLnNlY3MucHVzaCh7eDp2LG9uOnRydWUsYzonJyxjdTp0cnVlfSk7U1tpXS5vbj10cnVlO2lmKHM+PTApby5vbj10cnVlO1NbaV0uZXJyPScnfX1yZW5kZXIoKX0KIGVsc2UgaWYoZC5yZW4pY29tbWl0UmVuKHQpfSk7CmZ1bmN0aW9uIGNvbW1pdFJlbih0KXtjb25zdFt0eSxwXT10LmRhdGFzZXQucmVuLnNwbGl0KCd8JyksW2kscyxqXT1QKHApLG89dGcoaSxzKSxMPXR5PT09J3NlYyc/by5zZWNzOm8uc3Vicyx2PXR5PT09J3NlYyc/dC52YWx1ZS50cmltKCkudG9VcHBlckNhc2UoKTp0LnZhbHVlLnRyaW0oKS5yZXBsYWNlKC9ccysvZywnICcpOwogRUQ9bnVsbDtpZighdilzYXkoaSwnTmFhbSBraGFhbGkgbmFoaSBobyBzYWt0YS4nKTtlbHNlIGlmKEwuc29tZSgoeCxrKT0+ayE9PWomJmxvdyh4LngpPT09bG93KHYpKSlzYXkoaSxgJHt2fSBwZWhsZSBzZSBoYWkuYCk7ZWxzZXtMW2pdLng9djtTW2ldLmVycj0nJ31yZW5kZXIoKX0KJCgnbGlzdCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLGU9Pntjb25zdCBkPWUudGFyZ2V0LmRhdGFzZXQ7CiBpZihlLmtleT09PSdFbnRlcicmJihkLmEhPT11bmRlZmluZWR8fGQuc2EhPT11bmRlZmluZWR8fGQuc24hPT11bmRlZmluZWR8fGQucmVuIT09dW5kZWZpbmVkKSllLnRhcmdldC5ibHVyKCk7CiBpZihlLmtleT09PSdFc2NhcGUnJiZkLnJlbiE9PXVuZGVmaW5lZCl7RUQ9bnVsbDtyZW5kZXIoKX19KTsKJCgnbGlzdCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3Vzb3V0JyxlPT57aWYoZS50YXJnZXQuZGF0YXNldC5yZW4mJkVEPT09ZS50YXJnZXQuZGF0YXNldC5yZW4pe0VEPW51bGw7cmVuZGVyKCl9fSk7CiQoJ2xpc3QnKS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsZT0+e2NvbnN0IGQ9ZS50YXJnZXQuZGF0YXNldDsKIGlmKGQubil7Y29uc3RbaSxzLGpdPVAoZC5uKSxvPXRnKGkscyk7by5zZWNzW2pdLmM9ZS50YXJnZXQudmFsdWU7ZS50YXJnZXQuY2xhc3NMaXN0LnRvZ2dsZSgnYmFkJywhb2tDbnQoZS50YXJnZXQudmFsdWUpJiYoZS50YXJnZXQudmFsdWUhPT0nJ3x8dHJpZWQpKTskKCd0JytpKS50ZXh0Q29udGVudD1jbnQoU1tpXSk7dG90KCl9CiBpZihkLnNuKXtjb25zdFtpLGtdPVAoZC5zbik7U1tpXS5zdHJlYW1zW2tdLm5hbWU9ZS50YXJnZXQudmFsdWV9fSk7CiQoJ2xpc3QnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsZT0+e2NvbnN0IGI9ZS50YXJnZXQuY2xvc2VzdCgnYnV0dG9uJyk7aWYoIWIpcmV0dXJuO2NvbnN0IGQ9Yi5kYXRhc2V0OwogaWYoZC5kZCl7Y29uc3Qgbz10ZyguLi5QKGQuZGQpKSx3YXM9by5vcGVuO2FsbFRhcmdldHMoKS5mb3JFYWNoKHg9Pngub3Blbj1mYWxzZSk7by5vcGVuPSF3YXM7cmVuZGVyKCl9CiBlbHNlIGlmKGQuc3Ype2NvbnN0W2ksa109UChkLnN2KTtTW2ldLmN1cj1rO1NbaV0uZXJyPScnO0VEPW51bGw7cmVuZGVyKCl9CiBlbHNlIGlmKGQuc2FkZCl7Y29uc3QgaT0rZC5zYWRkLGM9U1tpXTtjLnN0cmVhbXMucHVzaChta1N0cmVhbSgnT3RoZXJzJykpO2MuY3VyPWMuc3RyZWFtcy5sZW5ndGgtMTtjLmVycj0nJztyZW5kZXIoKX0KIGVsc2UgaWYoZC5zcm0pe2NvbnN0W2ksa109UChkLnNybSksYz1TW2ldLHN0PWMuc3RyZWFtc1trXTsKICBpZighY29uZmlybShgJHtzTmFtZShzdCl9IHN0cmVhbSBhdXIgdXNrZSBzZWN0aW9ucywgc3ViamVjdHMgaGF0YSBkZWluP2ApKXJldHVybjsKICBpZihjLnN0cmVhbXMuZmlsdGVyKHg9Pngua2V5PT09J090aGVycycpLmxlbmd0aD4xKWMuc3RyZWFtcy5zcGxpY2UoaywxKTtlbHNlIGMuc3RyZWFtc1trXT1ta1N0cmVhbSgnT3RoZXJzJyk7Yy5jdXI9TWF0aC5taW4oayxjLnN0cmVhbXMubGVuZ3RoLTEpO3JlbmRlcigpfQogZWxzZSBpZihkLmVkKXtFRD1kLmVkO3JlbmRlcigpfQogZWxzZSBpZihkLnJtKXtjb25zdFt0eSxwXT1kLnJtLnNwbGl0KCd8JyksW2kscyxqXT1QKHApLG89dGcoaSxzKTsodHk9PT0nc2VjJz9vLnNlY3M6by5zdWJzKS5zcGxpY2UoaiwxKTtFRD1udWxsO3JlbmRlcigpfX0pOwpkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsZT0+e2lmKCFlLnRhcmdldC5jbG9zZXN0KCcuZGQnKSYmYWxsVGFyZ2V0cygpLnNvbWUoYz0+Yy5vcGVuKSl7YWxsVGFyZ2V0cygpLmZvckVhY2goYz0+Yy5vcGVuPWZhbHNlKTtyZW5kZXIoKX19KTsKJCgnYWxsJykub25jaGFuZ2U9ZT0+e1MuZm9yRWFjaChjPT57aWYoRVhJU1QuaW5jbHVkZXMoYy5uKSlyZXR1cm47Yy5vbj1lLnRhcmdldC5jaGVja2VkO2lmKGMub24mJiFjLmhzJiYhYy5zZWNzLnNvbWUocz0+cy5vbikpYy5zZWNzWzBdLm9uPXRydWV9KTtyZW5kZXIoKX07CmZ1bmN0aW9uIHNob3cocCl7JCgncDEnKS5oaWRkZW49cCE9PTE7JCgncDInKS5oaWRkZW49cCE9PTI7JCgnczEnKS5jbGFzc0xpc3QudG9nZ2xlKCdvbicscD09PTEpOyQoJ3MyJykuY2xhc3NMaXN0LnRvZ2dsZSgnb24nLHA9PT0yKTskKCdzMScpLnNldEF0dHJpYnV0ZSgnYXJpYS1zZWxlY3RlZCcscD09PTEpOyQoJ3MyJykuc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJyxwPT09Mik7JCgnbXNnJykudGV4dENvbnRlbnQ9Jyd9CgovKiBldmVyeXRoaW5nIHRoYXQgbXVzdCBiZSByaWdodCBiZWZvcmUgdGhlIHJldmlldyBzY3JlZW4gKi8KZnVuY3Rpb24gY2hlY2soKXtjb25zdCBFPVtdLHNlbD1TLmZpbHRlcihjPT5jLm9uKTsKIGlmKCFzZWwubGVuZ3RoKXJldHVybiBbJ0thbSBzZSBrYW0gZWsgY2xhc3Mgc2VsZWN0IGthcm8uJ107CiBjb25zdCBzZWNFcnI9KHdoZXJlLG8pPT57Y29uc3Qgb249by5zZWNzLmZpbHRlcih4PT54Lm9uKTtpZighb24ubGVuZ3RoKUUucHVzaChgJHt3aGVyZX06IGthbSBzZSBrYW0gZWsgc2VjdGlvbiB0aWNrIGthcm8uYCk7CiAgb24uZm9yRWFjaCh4PT57aWYoIW9rQ250KHguYykpRS5wdXNoKGAke3doZXJlfSwgc2VjdGlvbiAke3gueH06IHN0dWRlbnRzIGthIGNvdW50IGxpa2hvICgwIHlhIHVzc2UgenlhZGEsIHBvb3JhIG51bWJlcikuYCl9KX07CiBzZWwuZm9yRWFjaChjPT57CiAgaWYoIWMuaHMpcmV0dXJuIHNlY0VycihjLm4sYyk7CiAgY29uc3Qgb249Yy5zdHJlYW1zLmZpbHRlcih0PT50Lm9uKTtpZighb24ubGVuZ3RoKUUucHVzaChgJHtjLm59OiBrYW0gc2Uga2FtIGVrIHN0cmVhbSBjaHVubyAoU2NpZW5jZSwgQ29tbWVyY2UsIEFydHMgeWEgT3RoZXJzKS5gKTsKICBjb25zdCBzZWVuPXt9OwogIG9uLmZvckVhY2godD0+e2NvbnN0IG5tPXQubmFtZS50cmltKCk7CiAgIGlmKHQua2V5PT09J090aGVycycmJiFubSl7RS5wdXNoKGAke2Mubn06IE90aGVycyBzdHJlYW0ga2EgbmFhbSBsaWtoby5gKTtyZXR1cm59CiAgIGlmKHNlZW5bbG93KG5tKV0pRS5wdXNoKGAke2Mubn06ICIke25tfSIgc3RyZWFtIGRvIGJhYXIgaGFpLmApO3NlZW5bbG93KG5tKV09MTsKICAgc2VjRXJyKGAke2Mubn0gJHtubX1gLHQpfSl9KTsKIHJldHVybiBFfQokKCduZXh0Jykub25jbGljaz0oKT0+e3RyaWVkPXRydWU7Y29uc3QgRT1jaGVjaygpLGViPSQoJ2VycicpOwogaWYoRS5sZW5ndGgpe2ViLmlubmVySFRNTD1gPGI+JHtFLmxlbmd0aH0gY2hlZXoke0UubGVuZ3RoPjE/J2Vpbic6Jyd9IHRoZWVrIGthcm5pIGhhaTo8L2I+PHVsPiR7RS5tYXAoeD0+JzxsaT4nK2VzYyh4KSsnPC9saT4nKS5qb2luKCcnKX08L3VsPmA7ZWIuaGlkZGVuPWZhbHNlO3JlbmRlcigpO2ViLnNjcm9sbEludG9WaWV3KHtiZWhhdmlvcjonc21vb3RoJyxibG9jazonc3RhcnQnfSk7cmV0dXJufQogZWIuaGlkZGVuPXRydWU7dHJpZWQ9ZmFsc2U7CiBjb25zdCBzZWw9Uy5maWx0ZXIoYz0+Yy5vbiksc2VjVHh0PW89Pm8uc2Vjcy5maWx0ZXIocz0+cy5vbikubWFwKHM9PmVzYyhzLngpKycgKCcrKCtzLmMpKycpJykuam9pbignLCAnKSxzdWJUeHQ9bz0+by5zdWJzLmZpbHRlcihzPT5zLm9uKS5tYXAocz0+ZXNjKHMueCkpLmpvaW4oJywgJyl8fCc8c3BhbiBjbGFzcz0ibXUiPuKAlDwvc3Bhbj4nOwogbGV0IGc9MCxyb3dzPScnOwogc2VsLmZvckVhY2goYz0+ewogIGlmKCFjLmhzKXtjb25zdCBrPWNudChjKTtnKz1rO3Jvd3MrPWA8dHI+PHRkIGNsYXNzPSJjbCI+JHtjLm59PC90ZD48dGQgY2xhc3M9Im11Ij7igJQ8L3RkPjx0ZD4ke3NlY1R4dChjKX08L3RkPjx0ZD4ke2t9PC90ZD48dGQ+JHtzdWJUeHQoYyl9PC90ZD48L3RyPmA7cmV0dXJufQogIGNvbnN0IHRzPWMuc3RyZWFtcy5maWx0ZXIodD0+dC5vbik7CiAgdHMuZm9yRWFjaCgodCxpeCk9Pntyb3dzKz1gPHRyPiR7aXg9PT0wP2A8dGQgY2xhc3M9ImNsIiByb3dzcGFuPSIke3RzLmxlbmd0aCsxfSI+JHtjLm59PC90ZD5gOicnfTx0ZD48Yj4ke2VzYyhzTmFtZSh0KSl9PC9iPjwvdGQ+PHRkPiR7c2VjVHh0KHQpfTwvdGQ+PHRkPiR7Y250T2YodCl9PC90ZD48dGQ+JHtzdWJUeHQodCl9PC90ZD48L3RyPmB9KTsKICBjb25zdCBrPWNudChjKTtnKz1rO3Jvd3MrPWA8dHIgY2xhc3M9InN1YnQiPjx0ZCBjb2xzcGFuPSIyIj4ke2Mubn0gdG90YWw8L3RkPjx0ZD4ke2t9PC90ZD48dGQ+PC90ZD48L3RyPmB9KTsKICQoJ3RiJykuaW5uZXJIVE1MPXJvd3MrYDx0cj48dGggY29sc3Bhbj0iMyI+VG90YWw8L3RoPjx0aD4ke2d9PC90aD48dGg+PC90aD48L3RyPmA7CiBzaG93KDIpfTsKJCgnYmFjaycpLm9uY2xpY2s9KCk9PnNob3coMSk7Ci8qIHN0ZXAgdGFiczogU2V0dXAgZ29lcyBiYWNrLCBSZXZpZXcgY2hlY2tzIGV2ZXJ5dGhpbmcgZmlyc3QgKHNhbWUgYXMgTmV4dCkgKi8KJCgnczEnKS5vbmNsaWNrPSgpPT5zaG93KDEpOyQoJ3MyJykub25jbGljaz0oKT0+e2lmKCQoJ3AyJykuaGlkZGVuKSQoJ25leHQnKS5jbGljaygpfTsKJCgnc2F2ZScpLm9uY2xpY2s9KCk9Pntjb25zdCBzZWM9bz0+by5zZWNzLmZpbHRlcih4PT54Lm9uKS5tYXAoeD0+KHt4OngueCxjOit4LmN9KSksc3ViPW89Pm8uc3Vicy5maWx0ZXIoeD0+eC5vbikubWFwKHg9PngueCk7CiBjb25zdCBvdXQ9Uy5maWx0ZXIoYz0+Yy5vbiYmIUVYSVNULmluY2x1ZGVzKGMubikpLm1hcChjPT5jLmhzP3tuOmMubixoczp0cnVlLHN0cmVhbXM6Yy5zdHJlYW1zLmZpbHRlcih0PT50Lm9uKS5tYXAodD0+KHtuYW1lOnNOYW1lKHQpLHNlY3M6c2VjKHQpLHN1YnM6c3ViKHQpfSkpfTp7bjpjLm4saHM6ZmFsc2Usc2VjczpzZWMoYyksc3ViczpzdWIoYyl9KTsKIGxldCBvaz1mYWxzZTt0cnl7aWYocGFyZW50IT09d2luZG93JiZwYXJlbnQuY2xzSW1wb3J0KXtwYXJlbnQuY2xzSW1wb3J0KG91dCk7b2s9dHJ1ZX19Y2F0Y2goXyl7fQogaWYoIW9rKSQoJ21zZycpLnRleHRDb250ZW50PSfinJMgU2F2ZWQgKHByb3RvdHlwZSknfTsKdHJ5e2lmKHBhcmVudCE9PXdpbmRvdyYmcGFyZW50LmNsc0ltcG9ydCkkKCdzYXZlJykudGV4dENvbnRlbnQ9J1NlbmQgZm9yIGFwcHJvdmFsJ31jYXRjaChfKXt9CnJlbmRlcigpOwo8L3NjcmlwdD48L2JvZHk+PC9odG1sPgo=';
function clsSrc() {
  if (!clsSrc.c) clsSrc.c = decodeURIComponent(escape(atob(CLSSRC)));
  return clsSrc.c;
}
function clsTaken() {
  return CLS12.map(CLN).concat(
    chgPend(function (x) {
      return x.op === 'addClass';
    }).map(function (x) {
      return x.d.nm;
    }),
  );
}
window.clsTaken = clsTaken;
window.clsImport = function (L) {
  var SM = {
      Maths: 'Mathematics',
      'Physical Education': 'Physical education',
      Computer: 'Computer',
    },
    fx = function (a) {
      return a.map(function (z) {
        return SM[z] || z;
      });
    },
    n = 0,
    skip = [];
  L.forEach(function (c) {
    var nm = c.n,
      cm = /^Class (\d+)$/.exec(nm),
      cn = cm ? +cm[1] : 0;
    if (
      clsTaken().some(function (z) {
        return z.toLowerCase() === nm.toLowerCase();
      })
    ) {
      skip.push(nm);
      return;
    }
    var sl = [],
      cap = {},
      d = { nm: nm, cn: cn >= 1 && cn <= 12 ? cn : 0, strm: !!c.hs };
    if (c.hs) {
      d.ssubs = {};
      d.xs = [];
      c.streams.forEach(function (t) {
        if (STREAMS.indexOf(t.name) < 0) d.xs.push(t.name);
        d.ssubs[t.name] = fx(t.subs);
        t.secs.forEach(function (z) {
          var k = t.name + ' ' + z.x;
          sl.push(k);
          cap[k] = z.c;
        });
      });
    } else {
      d.subs = fx(c.subs);
      c.secs.forEach(function (z) {
        sl.push(z.x);
        cap[z.x] = z.c;
      });
    }
    d.sl = sl;
    d.cap = cap;
    chgSend('addClass', d);
    n++;
  });
  if (curKey() === 'clsbulk') S.stack.pop();
  render();
  toast(
    n
      ? n +
          ' class' +
          (n > 1 ? 'es' : '') +
          ' sent to the Principal for approval' +
          (skip.length ? ' · ' + skip.join(', ') + ' skipped' : '')
      : 'Nothing new to send',
  );
};
V['clsbulk'] = function () {
  return {
    title: 'Set up classes',
    body:
      '<iframe id="ttFrame" title="Class and section setup" style="width:100%;border:0;border-radius:10px;display:block" srcdoc="' +
      esc(clsSrc()) +
      '" onload="ttFit(this)"></iframe>',
  };
};
V['setclasses'] = function () {
  if (CLS12.length) fsMark('cls');
  var cp = chgMine();
  return {
    title: 'Classes and sections',
    sub:
      CLS12.length + ' class' + (CLS12.length === 1 ? '' : 'es') + ' · ' + secCount() + ' sections',
    body:
      (CLS12.length > 1
        ? '<div class="cg">' +
          CLS12.map(function (i) {
            return (
              '<button data-act="setCgo:' +
              i +
              '" data-cid="' +
              i +
              '"' +
              (CNAME[i] ? ' style="font-size:13px"' : '') +
              '>' +
              CSH(i) +
              '</button>'
            );
          }).join('') +
          '</div><p class="faint" style="font-size:12px;margin:-6px 2px 12px">Drag a class to change the order. Tap a class to open it.</p>'
        : '') +
      (CLS12.length
        ? card(
            CLS12.map(function (c) {
              var n = STU.filter(function (x) {
                return x.c === c;
              }).length;
              return row({
                av: CNAME[c] ? CNAME[c].slice(0, 2) : String(c),
                t: CLN(c),
                d: secLine(c),
                end: (function () {
                  var pl = SEC(c).reduce(function (a, z) {
                    return a + (+SECCAP[c + '|' + z] || 0);
                  }, 0);
                  return n || !pl ? n + '<small>students</small>' : pl + '<small>planned</small>';
                })(),
                go: 'setclass:' + c,
              });
            }),
          )
        : '<div class="card empty">No approved classes yet. Add a class below; it becomes active once the Principal approves it.</div>') +
      '<button class="bt w" data-go="clsbulk">' +
      ic('layers', 's') +
      'Set up classes, sections and subjects</button>' +
      '<button class="bt ol w" data-act="addClass">' +
      ic('plus', 's') +
      'Add one class</button>' +
      (cp.length ? sec('Approval requests') + chgList() : '') +
      '<p class="note">New classes and sections, renames and deletions go to the Principal for approval. They change nothing until approved.</p>',
  };
};
/* Class page: sections (by stream for Class 11/12), subjects, edit and delete. Students and staff are managed in their own modules. */
V['setclass'] = function (c) {
  c = +c;
  if (CLS12.indexOf(c) < 0) {
    S.stack.pop();
    return V[curKey()] ? V[curKey()]() : V['setup']();
  }
  fsMark('cls');
  var sts = streamsOf(c);
  return {
    title: CLN(c),
    sub:
      SEC(c).length +
      ' section' +
      (SEC(c).length === 1 ? '' : 's') +
      (sts.length ? ' · ' + sts.map(stLabel).join(', ') : ''),
    body:
      secRows(c) +
      (function () {
        var L = chgMine().filter(function (x) {
          return x.status !== 'approved' && x.d.c === c;
        });
        return L.length ? sec('Requests for this class') + card(L.map(chgRowB)) : '';
      })() +
      clsBtns(c) +
      sec('Subjects') +
      subjRows(c),
  };
};
/* Section page: students count, room, the subjects of its class (or stream), edit and delete */
V['setsec'] = function (k) {
  var p = k.split('-'),
    c = +p[0],
    s = p.slice(1).join('-'),
    st = secStream(s),
    n = STU.filter(function (x) {
      return x.c === c && x.s === s;
    }).length,
    L = subjFor(c, st || undefined),
    sk = c + (st ? '|' + st : '');
  if (SEC(c).indexOf(s) < 0) {
    S.stack.pop();
    return V[curKey()] ? V[curKey()]() : V['setup']();
  }
  return {
    title: CLN(c) + '-' + s,
    sub: (st ? stLabel(st) + ' stream · ' : '') + n + ' student' + (n === 1 ? '' : 's'),
    body:
      ms([
        [String(n), 'Students'],
        [secRoom(c, s), 'Room'],
        [String(L.length), 'Subjects'],
      ]) +
      (function () {
        var T = secTim(c, s);
        return card([
          row({
            ico: 'clock',
            t: 'Timing · ' + esc(T.t.n),
            d:
              timLine(T.t) +
              ' · ' +
              (T.src === 'section'
                ? 'set for this section'
                : T.src === 'class'
                  ? 'same as ' + CLN(c)
                  : 'school default') +
              '. Students in this section follow it.',
            go: 'settimcls',
          }),
        ]);
      })() +
      sec('Subjects' + (st ? ' · ' + stLabel(st) : '')) +
      (L.length
        ? card([
            row({
              ico: 'book',
              t: L.length + ' subject' + (L.length === 1 ? '' : 's'),
              d: L.map(esc).join(', '),
              end: '<small>Manage</small>',
              go: 'setsubj:' + sk,
            }),
          ])
        : card([
            row({
              ico: 'book',
              t: '0 subjects',
              d: 'Tap to add subjects for ' + CLN(c) + (st ? ' ' + stLabel(st) : ''),
              end: '<small class="warn">Add</small>',
              go: 'setsubj:' + sk,
            }),
          ])) +
      '<p class="note">Subjects are set for the whole ' +
      (st ? stLabel(st) + ' stream of ' : '') +
      CLN(c) +
      ', so every ' +
      (st ? 'stream ' : '') +
      'section gets the same list.</p>' +
      '<div class="two" style="margin-bottom:4px"><button class="bt ol w" style="margin:0" data-act="secEdit:' +
      c +
      '-' +
      s +
      '">' +
      ic('pen', 's') +
      'Edit section</button><button class="bt dg w" style="margin:0" data-act="secDel:' +
      c +
      '-' +
      s +
      '">' +
      ic('trash', 's') +
      'Delete section ' +
      s +
      '</button></div>',
  };
};
/* Subjects of a class (or of one stream of Class 11/12). Add subjects picks only which subjects the class has. */
V['setsubj'] = function (k) {
  var p = String(k).split('|'),
    c = +p[0],
    sts = streamsOf(c),
    st = sts.length
      ? sts.indexOf(p[1]) > -1
        ? p[1]
        : sts.indexOf(S.seg.sst) > -1
          ? S.seg.sst
          : sts[0]
      : '';
  delete S.seg.sa;
  if (CLS12.indexOf(c) < 0) {
    S.stack.pop();
    return V[curKey()] ? V[curKey()]() : V['setup']();
  }
  var L = subjFor(c, st || undefined),
    key = c + '~' + st;
  return {
    title: 'Subjects, ' + CLN(c),
    sub:
      (st ? stLabel(st) + ' stream · ' : '') + L.length + ' subject' + (L.length === 1 ? '' : 's'),
    body:
      (sts.length
        ? '<div class="tabs">' +
          sts
            .map(function (x) {
              return (
                '<button class="' +
                (x === st ? 'on' : '') +
                '" data-act="sst:' +
                c +
                '|' +
                x +
                '">' +
                esc(stLabel(x)) +
                ' (' +
                subjFor(c, x).length +
                ')</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '<button class="bt w" data-act="subAdd:' +
      key +
      '">' +
      ic('plus', 's') +
      'Add subjects</button>' +
      (L.length
        ? '<div class="card">' +
          L.map(function (sb) {
            return (
              '<div class="srw"><div class="row"><span class="ava sq">' +
              ic('book', 's') +
              '</span><div class="rm"><h3>' +
              esc(sb) +
              '</h3></div></div><button class="del" data-act="subRm:' +
              esc(key + '~' + sb) +
              '" aria-label="Remove ' +
              esc(sb) +
              '" title="Remove ' +
              esc(sb) +
              '">' +
              ic('trash', 's') +
              '</button></div>'
            );
          }).join('') +
          '</div>'
        : '<div class="card empty" style="padding:22px 16px;text-align:center"><b style="display:block;font-size:15px;color:var(--ink);margin-bottom:4px">No subjects yet</b>Add the subjects taught in ' +
          CLN(c) +
          (st ? ', ' + esc(stLabel(st)) + ' stream' : '') +
          '.</div>') +
      '<p class="note">' +
      (st
        ? 'These subjects apply to every ' + esc(stLabel(st)) + ' section of ' + CLN(c) + '.'
        : 'Subjects apply to every section of ' + CLN(c) + '.') +
      '</p>',
  };
};
/* Subjects step of the checklist: every class (and stream) with its subject count */
V['setsubjall'] = function () {
  var R2 = [];
  CLS12.forEach(function (c) {
    var sts = streamsOf(c);
    (sts.length ? sts : ['']).forEach(function (st) {
      var L = subjFor(c, st || undefined);
      R2.push(
        row({
          av: CNAME[c] ? CNAME[c].slice(0, 2) : String(c),
          t: CLN(c) + (st ? ' · ' + esc(stLabel(st)) : ''),
          d: L.length ? L.map(esc).join(', ') : '<span class="warn">No subjects yet</span>',
          end: L.length + '<small>subjects</small>',
          go: 'setsubj:' + c + (st ? '|' + st : ''),
        }),
      );
    });
  });
  return {
    title: 'Subjects',
    sub: 'Choose the subjects of each class',
    body: CLS12.length
      ? card(R2) +
        '<p class="note">Only the subjects you add are used for a class. Class 11 and 12 subjects are set per stream.</p>'
      : '<div class="card empty">Add classes first, then choose their subjects.</div><button class="bt w" data-go="setclasses">' +
        ic('layers', 's') +
        'Go to classes</button>',
  };
};
/* Review & complete: summary of the whole setup, each part with Edit. Finishing needs at least one class and subjects for every class and stream. */
V['setreview'] = function () {
  var iss = setupIssues(),
    cp = chgMine(),
    ys = yrStat(),
    ed = function (go) {
      return '<button class="lk" data-go="' + go + '" style="font-size:13px">Edit</button>';
    },
    hd = function (t, go) {
      return '<div class="sec"><h2>' + t + '</h2>' + ed(go) + '</div>';
    },
    miss = function (t) {
      return '<span class="bad">' + t + '</span>';
    };
  return {
    title: 'Review & complete',
    sub: 'Academic year ' + SCHOOL.year,
    body:
      (iss.length
        ? '<div class="flag">' +
          ic('alert', 's') +
          '<div><b>Incomplete, fix these before finishing:</b><br>' +
          iss.map(esc).join('<br>') +
          '</div></div>'
        : FS.pending
          ? '<div class="flag info">' +
            ic('info', 's') +
            '<div>Everything is ready and approved. Check the summary, then complete setup.</div></div>'
          : '') +
      hd('Academic year', 'setyear') +
      kv({
        Starts: SETUP.start ? holD(SETUP.start) : miss('Not set'),
        Ends: SETUP.end ? holD(SETUP.end) : miss('Not set'),
        Status: SETUP.newYear ? st('wait', 'New year pending') : st(ys[0], ys[1]),
      }) +
      hd('Working days', 'setdays') +
      kv({ 'School days': daysLine(), Saved: FS.days ? st('ok', 'Yes') : miss('Not saved yet') }) +
      hd('Student timings', 'setdays') +
      card(
        SETUP.tim.map(function (t, i) {
          var u = timUsers(t.id);
          return row({
            ico: 'clock',
            t: esc(t.n) + (i ? '' : ' · default'),
            d:
              timLine(t) +
              ' · ' +
              (i
                ? u.length
                  ? 'Used by ' + u.join(', ')
                  : '<span class="warn">Not assigned to any class yet</span>'
                : 'Every class and section without another timing' +
                  (u.length ? '; also set on ' + u.join(', ') : '')),
            go: 'settimcls',
          });
        }),
      ) +
      hd('Staff timings', 'setdays') +
      (SETUP.stf.length
        ? card(
            SETUP.stf.map(function (t) {
              return row({
                ico: 'users',
                t: esc(t.n),
                d:
                  esc(t.who) +
                  ' · ' +
                  timLine(t) +
                  ' · ' +
                  (t.full ? 'full-time, ' : '') +
                  hrs(t.from, t.to),
              });
            }),
          )
        : '<div class="card empty">' + miss('No staff timing yet.') + '</div>') +
      hd('Classes, sections and streams · ' + CLS12.length, 'setclasses') +
      (CLS12.length
        ? card(
            CLS12.map(function (c) {
              return row({
                t: CLN(c),
                d: secLine(c),
                end:
                  SEC(c).length + '<small>section' + (SEC(c).length === 1 ? '' : 's') + '</small>',
              });
            }),
          )
        : '<div class="card empty">' + miss('No approved classes yet.') + '</div>') +
      (cp.length ? hd('Approval requests', 'setclasses') + chgList() : '') +
      hd('Subjects', 'setsubjall') +
      (CLS12.length
        ? card(
            CLS12.reduce(function (a, c) {
              var sts = streamsOf(c);
              (sts.length ? sts : ['']).forEach(function (x) {
                var L = subjFor(c, x || undefined);
                a.push(
                  row({
                    t: CLN(c) + (x ? ' · ' + esc(stLabel(x)) : ''),
                    d: L.length ? L.map(esc).join(', ') : miss('No subjects'),
                    go: 'setsubj:' + c + (x ? '|' + x : ''),
                    end: L.length + '<small>subjects</small>',
                  }),
                );
              });
              return a;
            }, []),
          )
        : '<div class="card empty">' + miss('No classes yet.') + '</div>'),
    dock: FS.pending
      ? '<div class="btns"><button class="bt ol" data-act="back">Keep editing</button><button class="bt" data-act="fsDone"' +
        (iss.length ? ' disabled' : '') +
        '>' +
        ic('tick', 's') +
        'Complete setup</button></div>'
      : '',
  };
};
/* After setup: guide the admin to the existing Add Teacher and Add Student forms (both still go to the Principal for approval) */
V['onboard'] = function () {
  var tp = TCH.filter(function (x) {
      return x.pend === 1;
    }).length,
    sp = STU.filter(function (x) {
      return x.pend === 1;
    }).length;
  return {
    title: 'Next steps',
    sub: SCHOOL.name,
    body:
      '<div class="hero ok">' +
      ic('tick') +
      '</div><h1 class="gt">Academic setup complete</h1><p class="gs">Now add your teachers and students. Every new teacher and student goes to the Principal for approval, as before.</p>' +
      card([
        row({
          ico: 'tchr',
          t: 'Add teachers',
          d:
            'Name, gender, teacher type, class and subjects' +
            (tp ? ' · ' + tp + ' waiting for approval' : ''),
          end: TCH.length + '<small>teachers</small>',
          go: 'staffreg:t',
        }),
        row({
          ico: 'cap',
          t: 'Add students',
          d:
            'Admitted to ' +
            SCHOOL.year +
            ', into an approved class and section' +
            (sp ? ' · ' + sp + ' waiting for approval' : ''),
          end: STU.length + '<small>students</small>',
          go: 'admit',
        }),
      ]) +
      '<p class="note">Students are linked to academic year ' +
      SCHOOL.year +
      ' and to their class and section, and follow that section’s timing.</p>',
    dock: '<div class="btns"><button class="bt" data-act="onbDone">Go to dashboard</button></div>',
  };
};
/* Subject set-up page: teacher, periods a week, days, and time. Choosing a period fills the time from Working days
   (school start + 45-minute periods); the start and end time can also be picked by hand.
   Two teachers can share a name, so the draft keeps the teacher object (D.o) and the dropdown uses its position in TCH. */
function perSE(p) {
  var q = SETUP.from.split(':'),
    m = +q[0] * 60 + +q[1] + (p - 1) * 45,
    f = function (x) {
      return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
    };
  return [f(m), f(m + 45)];
}
function saKeep() {
  var D = S.seg.sa,
    t = $('#saT'),
    s = $('#saS'),
    e = $('#saE');
  if (!D) return;
  if (t) {
    D.o = t.value === '' ? null : TCH[+t.value] || null;
    D.t = D.o ? D.o.n : '';
  }
  if (s && s.value) D.s = s.value;
  if (e && e.value) D.e = e.value;
  D.p = perSE(D.p)[0] === D.s && perSE(D.p)[1] === D.e ? D.p : 0;
}
function saPer(v) {
  saKeep();
  var D = S.seg.sa;
  D.p = +v;
  if (D.p) {
    var se = perSE(D.p);
    D.s = se[0];
    D.e = se[1];
  }
  render(true);
}
function saN(v) {
  saKeep();
  var D = S.seg.sa,
    days = DAYS7.filter(function (d) {
      return SETUP.days[d];
    });
  D.n = +v;
  D.d = days.slice(0, D.n);
  render(true);
}
function saClash(D) {
  var hit = null;
  Object.keys(SUBJA).forEach(function (k) {
    var x = SUBJA[k];
    if (
      !hit &&
      k !== D.key &&
      D.o &&
      x.o === D.o &&
      D.s < x.e &&
      x.s < D.e &&
      x.d.some(function (d) {
        return D.d.indexOf(d) > -1;
      })
    )
      hit = k;
  });
  return hit;
}
V['subjas'] = function (k) {
  var q = String(k).split('|'),
    c = +q[0],
    sb = q[1],
    key = c + '|' + sb,
    cur = SUBJA[key],
    D = S.seg.sa,
    days = DAYS7.filter(function (d) {
      return SETUP.days[d];
    });
  if (!D || D.key !== key) {
    var a0 = subjTeacher(c, sb, 0),
      n0 = Math.min(5, days.length),
      se = perSE(1);
    D = S.seg.sa = cur
      ? { key: key, o: cur.o, t: cur.t, n: cur.n, d: cur.d.slice(), p: cur.p, s: cur.s, e: cur.e }
      : { key: key, o: null, t: '', n: n0, d: days.slice(0, n0), p: 1, s: se[0], e: se[1] };
    if (!cur && a0 && !SUBJ_NEW[c] && TCH.indexOf(a0) > -1) {
      D.o = a0;
      D.t = a0.n;
    }
  }
  var mine = TCH.filter(function (x) {
      return x.sub === sb;
    }),
    rest = TCH.filter(function (x) {
      return x.sub !== sb;
    }),
    opt = function (x) {
      return (
        '<option value="' +
        TCH.indexOf(x) +
        '"' +
        (x === D.o ? ' selected' : '') +
        '>' +
        esc(x.n) +
        (x.sub === sb ? '' : ' · ' + x.sub) +
        '</option>'
      );
    };
  var cl = saClash(D),
    P = [],
    N = [];
  for (var p = 1; p <= 8; p++) P.push(p);
  for (var n = 1; n <= days.length; n++) N.push(n);
  return {
    title: esc(sb),
    sub: CLN(c) + ', all sections',
    body:
      field(
        'Teacher',
        '<select class="in" id="saT" onchange="saKeep();render(true)"><option value="">Choose a teacher</option>' +
          (mine.length
            ? '<optgroup label="' + esc(sb) + ' teachers">' + mine.map(opt).join('') + '</optgroup>'
            : '') +
          '<optgroup label="' +
          (mine.length ? 'Other teachers' : 'All teachers') +
          '">' +
          rest.map(opt).join('') +
          '</optgroup></select>',
      ) +
      field(
        'Periods a week',
        '<select class="in" onchange="saN(this.value)">' +
          N.map(function (n) {
            return (
              '<option value="' +
              n +
              '"' +
              (n === D.n ? ' selected' : '') +
              '>' +
              n +
              ' period' +
              (n > 1 ? 's' : '') +
              ' a week</option>'
            );
          }).join('') +
          '</select>',
      ) +
      '<label class="lbl">Days · choose ' +
      D.n +
      ' <span class="' +
      (D.d.length === D.n ? 'ok' : 'warn') +
      '" style="text-transform:none;letter-spacing:0">(' +
      D.d.length +
      ' chosen)</span></label><div class="chips wrap">' +
      days
        .map(function (d) {
          return (
            '<button class="chip' +
            (D.d.indexOf(d) > -1 ? ' on' : '') +
            '" data-act="saDay:' +
            d +
            '">' +
            d +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      field(
        'Period',
        '<select class="in" onchange="saPer(this.value)">' +
          P.map(function (p) {
            var se = perSE(p);
            return (
              '<option value="' +
              p +
              '"' +
              (p === D.p ? ' selected' : '') +
              '>Period ' +
              p +
              ' · ' +
              t12(se[0]) +
              ' – ' +
              t12(se[1]) +
              '</option>'
            );
          }).join('') +
          '<option value="0"' +
          (D.p ? '' : ' selected') +
          '>Custom time</option></select>',
      ) +
      '<div class="two">' +
      field(
        'Start time',
        '<input class="in" type="time" id="saS" value="' +
          D.s +
          '" onchange="saKeep();render(true)">',
      ) +
      field(
        'End time',
        '<input class="in" type="time" id="saE" value="' +
          D.e +
          '" onchange="saKeep();render(true)">',
      ) +
      '</div>' +
      (cl
        ? '<div class="flag">' +
          ic('alert', 's') +
          '<div><b>' +
          esc(D.t) +
          ' is busy.</b> Already teaching ' +
          esc(cl.split('|')[1]) +
          ' to ' +
          CLN(+cl.split('|')[0]) +
          ', ' +
          t12(SUBJA[cl].s) +
          ' – ' +
          t12(SUBJA[cl].e) +
          ' on ' +
          SUBJA[cl].d
            .filter(function (d) {
              return D.d.indexOf(d) > -1;
            })
            .join(', ') +
          '.</div></div>'
        : '') +
      '<p class="note">Choosing a period fills the time from Working days (school starts ' +
      t12(SETUP.from) +
      ', 45-minute periods). You can also set the start and end time yourself.</p>',
    dock:
      '<div class="btns"><button class="bt ol" data-act="subRm:' +
      esc(c + '~~' + sb) +
      '">' +
      ic('trash', 's') +
      'Remove subject</button><button class="bt" data-act="saSave:' +
      esc(key) +
      '">Save</button></div>',
  };
};

/* ============ Examinations and results (admin) ============ */
var EXR = [
  {
    id: 'ut3',
    n: 'Unit Test 3',
    d: '7–12 Dec 2026 · classes 1–12 · max 50',
    st: ['', 'Draft'],
    mx: 50,
    live: false,
  },
  {
    id: 'ut2',
    n: 'Unit Test 2',
    d: '12–16 Oct 2026 · published 24 Nov',
    st: ['ok', 'Published'],
    mx: 50,
    live: true,
  },
  {
    id: 'hy',
    n: 'Half-yearly',
    d: '14–22 Sep 2026 · published 10 Oct',
    st: ['ok', 'Published'],
    mx: 100,
    live: true,
  },
  {
    id: 'ut1',
    n: 'Unit Test 1',
    d: '20–24 Jul 2026 · published 5 Aug',
    st: ['ok', 'Published'],
    mx: 50,
    live: true,
  },
];
function exrF(id) {
  return (
    EXR.find(function (e) {
      return e.id === id;
    }) || EXR[0]
  );
}
function exMark(e, x, sb) {
  var q = x.i * 7 + e.id.charCodeAt(1) * 13 + sb.length * 31,
    b = R(x.c * 17 + e.id.charCodeAt(1) * 3 + sb.length) * 0.16;
  return Math.min(e.mx, Math.round(e.mx * (0.2 + b + R(q) * 0.7)));
}
function exPass(e) {
  return Math.ceil(e.mx * 0.33);
}
function exClassStats(e, c, sb) {
  var A = STU.filter(function (x) {
      return x.c === c;
    }),
    subs = sb
      ? [sb]
      : subjFor(c).filter(function (s) {
          return s !== 'Physical education' && s !== 'Art';
        }),
    tot = 0,
    pass = 0,
    n = 0;
  A.forEach(function (x) {
    subs.forEach(function (s) {
      var m = exMark(e, x, s);
      tot += m;
      n++;
      if (m >= exPass(e)) pass++;
    });
  });
  return {
    pass: n ? Math.round((pass * 100) / n) : 0,
    avg: n ? Math.round(tot / n) : 0,
    n: A.length,
  };
}
V['exams_a'] = function () {
  return {
    title: 'Results',
    sub: 'Exam results, ' + SCHOOL.year,
    body:
      card(
        EXR.map(function (e) {
          return row({
            ico: 'doc',
            t: e.n,
            d: e.d,
            end: st(e.st[0], e.st[1]),
            go: 'exres:' + e.id,
          });
        }),
      ) +
      '<p class="note">Teachers enter marks, Principal or VP approve, then results reach students.</p>',
  };
};
V['exres'] = function (id) {
  var e = exrF(id);
  if (!e.live) {
    var x = EXAMS.find(function (z) {
      return z.id === 'ut3';
    });
    return {
      title: e.n,
      sub: e.d,
      body:
        '<div class="flag info">' +
        ic('info', 's') +
        '<div><b>Marks entry opens on 7 Dec.</b><br>Teachers enter marks after each paper. You can publish once all classes are submitted.</div></div>' +
        sec('Papers') +
        card(
          x.pp.map(function (p) {
            var d = exDt(p[0]);
            return row({
              ico: 'cal',
              t: p[1],
              d: WD[d.getDay()] + ' ' + exFs(d) + ' · ' + x.tm,
              end: st('info', 'Scheduled'),
              go: 'examdet:ut3',
            });
          }),
        ) +
        sec('Classes') +
        card(
          CLS12.map(function (c) {
            return row({
              av: String(c),
              t: 'Class ' + c,
              d: SEC(c).length + ' sections · ' + subjFor(c).length + ' subjects',
              end: st('', 'Not started'),
            });
          }),
        ),
    };
  }
  var all = CLS12.map(function (c) {
      return [c, exClassStats(e, c)];
    }),
    ov = Math.round(
      all.reduce(function (s, z) {
        return s + z[1].pass;
      }, 0) / all.length,
    );
  return {
    title: e.n,
    sub: e.d,
    body:
      ms([
        [ov + '%', 'Pass rate'],
        ['12', 'Classes'],
        [String(e.mx), 'Max marks'],
      ]) +
      sec('Results by class') +
      card(
        all.map(function (z) {
          return row({
            av: String(z[0]),
            t: 'Class ' + z[0],
            d: 'Average ' + z[1].avg + ' / ' + e.mx + ' · ' + z[1].n + ' students',
            end:
              '<span class="' +
              (z[1].pass < 80 ? 'bad' : 'ok') +
              '">' +
              z[1].pass +
              '%</span><small>passed</small>',
            go: 'excls:' + e.id + ':' + z[0],
          });
        }),
      ),
  };
};
V['excls'] = function (a) {
  var p = a.split(':'),
    e = exrF(p[0]),
    c = +p[1],
    L = subjFor(c);
  return {
    title: e.n + ', Class ' + c,
    sub: 'Max ' + e.mx + ' · pass mark ' + exPass(e),
    body:
      sec('Subjects') +
      card(
        L.map(function (sb, i) {
          var t = subjTeacher(c, sb, i + c),
            k = exClassStats(e, c, sb);
          return row({
            ico: 'book',
            t: sb,
            d: (t ? t.n : '—') + ' · average ' + k.avg + ' / ' + e.mx,
            end:
              '<span class="' +
              (k.pass < 80 ? 'bad' : 'ok') +
              '">' +
              k.pass +
              '%</span><small>passed</small>',
            go: 'exmarks:' + e.id + ':' + c + ':' + sb,
          });
        }),
      ) +
      sec('Sections') +
      card(
        SEC(c).map(function (s) {
          var A = STU.filter(function (x) {
            return x.c === c && x.s === s;
          });
          return row({
            av: secAv(s),
            t: 'Class ' + c + '-' + s,
            d: A.length + ' students · class teacher ' + secTeacher(c, s),
            end: st('ok', 'Submitted'),
          });
        }),
      ),
  };
};
V['exmarks'] = function (a) {
  var p = a.split(':'),
    e = exrF(p[0]),
    c = +p[1],
    sb = p.slice(2).join(':'),
    pm = exPass(e),
    q = S.seg.exq || '';
  var A = STU.filter(function (x) {
      return x.c === c && (!q || x.s === q);
    }).sort(stuSort),
    M = A.map(function (x) {
      return [x, exMark(e, x, sb)];
    }),
    fail = M.filter(function (z) {
      return z[1] < pm;
    }).length,
    top = M.reduce(function (b, z) {
      return z[1] > b ? z[1] : b;
    }, 0);
  return {
    title: sb,
    sub: e.n + ' · Class ' + c,
    body:
      chips(
        [['', 'All sections']].concat(
          SEC(c).map(function (s) {
            return [s, c + '-' + s];
          }),
        ),
        q,
        'exq',
      ) +
      ms([
        [String(M.length), 'Students'],
        [
          String(
            M.length
              ? Math.round(
                  M.reduce(function (s, z) {
                    return s + z[1];
                  }, 0) / M.length,
                )
              : 0,
          ),
          'Average',
        ],
        [top + '/' + e.mx, 'Highest'],
        [String(fail), 'Below ' + pm],
      ]) +
      '<div class="card">' +
      M.map(function (z) {
        var x = z[0],
          ok = z[1] >= pm;
        return (
          '<div class="row"><span class="ava">' +
          ini(x.n) +
          '</span><div class="rm"><h3>' +
          esc(x.n) +
          '</h3><p>' +
          c +
          '-' +
          x.s +
          ' · Roll ' +
          x.k +
          '</p></div><span class="rt">' +
          z[1] +
          ' / ' +
          e.mx +
          '<small class="' +
          (ok ? 'ok' : 'bad') +
          '">' +
          (ok ? 'Pass' : 'Fail') +
          '</small></span></div>'
        );
      }).join('') +
      '</div>',
  };
};

/* Attendance (admin): Students tab = per class / section; Staff tab = teaching and non-teaching staff */
var ATT_UNMARKED = {
  '6-C': ['wait', 'Overdue', 'Not marked, reminder sent 9:30 am'],
  '11-Science': ['no', 'No teacher', 'Class teacher on leave, no cover'],
};
/* Reminder to class teachers of sections with no attendance today. A teacher on leave starts unticked. */
function attRemSheet() {
  var K = Object.keys(ATT_UNMARKED);
  if (!K.length) return toast('All sections have marked attendance');
  sheet(
    '<h2>Send reminder</h2><p class="sub">To class teachers whose class has not marked attendance today.</p>' +
      '<div class="card pmc" style="margin-bottom:12px">' +
      K.map(function (k) {
        var p = k.split('-'),
          t = secTeacher(+p[0], p.slice(1).join('-')),
          lv = ATT_UNMARKED[k][0] === 'no';
        return (
          '<label class="pmr"><input type="checkbox" data-arm="' +
          k +
          '"' +
          (lv ? '' : ' checked') +
          '><span class="ava">' +
          ini(t) +
          '</span><span class="rm"><b>' +
          esc(t) +
          '</b><small>Class teacher, ' +
          k +
          (lv ? ' · on leave today' : '') +
          '</small></span></label>'
        );
      }).join('') +
      '</div>' +
      '<label class="lbl">Message</label><textarea class="in" id="armMsg">Please mark today’s attendance for your class in the app.</textarea>' +
      '<div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="attRemSend">' +
      ic('bell', 's') +
      'Send reminder</button></div>',
  );
}
function attRemSend() {
  var C = [].slice.call(document.querySelectorAll('[data-arm]:checked')),
    m = $('#armMsg');
  if (!C.length) return toast('Select at least one class teacher');
  if (!m.value.trim()) {
    m.classList.add('err');
    m.focus();
    return toast('Enter a message');
  }
  var tm = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    who = C.map(function (b) {
      var k = b.dataset.arm,
        p = k.split('-'),
        t = secTeacher(+p[0], p.slice(1).join('-'));
      ATT_UNMARKED[k][2] = 'Not marked, reminder sent ' + tm + ' to ' + t;
      return t + ' (' + k + ')';
    });
  closeSheet();
  render(true);
  return toast('Reminder sent to ' + who.join(' and '));
}
/* One section's attendance for today, opened from the Attendance page (admin) */
function attRem1(k) {
  var u = ATT_UNMARKED[k];
  if (!u) return;
  var p = k.split('-'),
    t = secTeacher(+p[0], p.slice(1).join('-')),
    tm = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  u[2] = 'Not marked, reminder sent ' + tm + ' to ' + t;
  render(true);
  return toast('Reminder sent to ' + t + ' (' + k + ')');
}
/* ===== Attendance calendar (admin): month grid, each school day coloured by attendance; tap a day to see it.
   Today is EXTODAY (26 Nov 2026). Past days are sample data, the same every time. Month and selected day live in S.seg.ac per page. ===== */
var OFFD = {
  '2026-08-15': 'Independence Day',
  '2026-10-02': 'Gandhi Jayanti',
  '2026-11-09': 'Diwali vacation',
  '2026-11-10': 'Diwali vacation',
  '2026-11-11': 'Diwali vacation',
  '2026-11-12': 'Diwali vacation',
  '2026-11-13': 'Diwali vacation',
};
function dNum(dt) {
  return Math.round(dt / 864e5);
}
function schOff(dt, iso) {
  var w = dt.getDay();
  if (w === 0) return 'Sunday';
  if (w === 6) {
    var n = Math.ceil(dt.getDate() / 7);
    if (n === 2 && SETUP.sat2) return '2nd Saturday off';
    if (n === 4 && SETUP.sat4) return '4th Saturday off';
  }
  if (OFFD[iso]) return OFFD[iso];
  var h = HOL.find(function (x) {
    return !x.pend && x.f && x.f <= iso && iso <= (x.to || x.f);
  });
  return h ? h.n : '';
}
function attCal(key, fn, legend) {
  var A = S.seg.ac;
  if (!A || A.key !== key) A = S.seg.ac = { key: key, m: 0, d: exIso(EXTODAY) };
  var b = new Date(EXTODAY.getFullYear(), EXTODAY.getMonth() + A.m, 1),
    y = b.getFullYear(),
    mo = b.getMonth(),
    n = new Date(y, mo + 1, 0).getDate(),
    ti = exIso(EXTODAY);
  var h =
    '<div class="card"><div class="wkh" style="padding:10px 10px 0"><button data-act="acm:-1" aria-label="Previous month"' +
    (A.m <= -11 ? ' disabled' : '') +
    '>' +
    ic('back', 's') +
    '</button><b>' +
    MNL[mo] +
    ' ' +
    y +
    '</b><button data-act="acm:1" aria-label="Next month"' +
    (A.m >= 0 ? ' disabled' : '') +
    '>' +
    ic('ch', 's') +
    '</button></div>' +
    '<div class="cal acal">' +
    ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      .map(function (x) {
        return '<div class="h">' + x + '</div>';
      })
      .join('');
  for (var i = 0, l = (b.getDay() + 6) % 7; i < l; i++) h += '<div></div>';
  for (var d = 1; d <= n; d++) {
    var dt = new Date(y, mo, d),
      iso = exIso(dt),
      f = dt > EXTODAY ? { k: 'fut' } : fn(dt, iso),
      cl = 'd ' + f.k + (iso === ti ? ' tdy' : '') + (iso === A.d ? ' sel' : ''),
      lb = d + ' ' + MN[mo] + (f.t ? ', ' + f.t : '');
    h +=
      f.k === 'fut'
        ? '<div class="' + cl + '">' + d + '</div>'
        : '<button class="' +
          cl +
          '" data-act="acd:' +
          iso +
          '" aria-label="' +
          esc(lb) +
          '" title="' +
          esc(lb) +
          '">' +
          d +
          '</button>';
  }
  return {
    h:
      h +
      '</div><div class="alg">' +
      legend
        .map(function (z) {
          return '<span><i style="background:' + z[0] + '"></i>' + z[1] + '</span>';
        })
        .join('') +
      '</div></div>',
    d: A.d,
    dt: exDt(A.d),
    today: A.d === ti,
  };
}
var LG_P = 'color-mix(in srgb,var(--ok) 35%,var(--card))',
  LG_L = 'color-mix(in srgb,var(--c4) 35%,var(--card))',
  LG_A = 'color-mix(in srgb,var(--bad) 35%,var(--card))',
  LG_O = 'var(--hov)';
/* one student's status on a day: today uses the live register, past days are sample data */
function stuDay(x, dt, iso) {
  if (iso === exIso(EXTODAY)) return stuSt(x);
  var r = R(x.i * 7 + dNum(dt) * 13),
    pa = ((100 - x.att) / 100) * 0.85;
  return r < pa ? 'A' : r < pa + 0.03 ? 'L' : 'P';
}
function dayLbl(dt, today) {
  return WD[dt.getDay()] + ' ' + exF(dt) + (today ? ' · Today' : '');
}
V['attsec'] = function (k) {
  var p = k.split('-'),
    c = +p[0],
    s = p.slice(1).join('-'),
    t = secTeacher(c, s),
    u = ATT_UNMARKED[k],
    A = STU.filter(function (x) {
      return x.c === c && x.s === s;
    }).sort(stuSort),
    n = A.length;
  var sr = function (x, v) {
    var m = {
      P: ['ok', 'Present'],
      A: ['no', 'Absent'],
      L: ['wait', 'On leave'],
      N: ['', 'Not marked'],
    }[v];
    return (
      '<button class="row" data-sp="' +
      x.i +
      '"><span class="ava">' +
      ini(x.n) +
      '</span><div class="rm"><h3>' +
      esc(x.n) +
      '</h3><p>Roll ' +
      x.k +
      ' · ' +
      x.adm +
      '</p></div><span class="rt">' +
      st(m[0], m[1]) +
      '</span></button>'
    );
  };
  var C = attCal(
    'sec:' + k,
    function (dt, iso) {
      var o = schOff(dt, iso);
      if (o) return { k: 'off', t: o };
      if (iso === exIso(EXTODAY) && u) return { k: 'nm', t: 'not marked' };
      var pr = A.filter(function (x) {
          return stuDay(x, dt, iso) !== 'A';
        }).length,
        pc = n ? Math.round((pr * 100) / n) : 0;
      return { k: pc >= 90 ? 'p' : pc >= 80 ? 'l' : 'a', t: pr + ' of ' + n + ' present' };
    },
    [
      [LG_P, '90%+ present'],
      [LG_L, '80–89%'],
      [LG_A, 'Below 80%'],
      [LG_O, 'Holiday'],
    ],
  );
  var dt = C.dt,
    iso = C.d,
    off = schOff(dt, iso),
    G = { P: [], A: [], L: [] },
    tm = 8 + ((c * 7 + dt.getDate() + s.charCodeAt(0)) % 20),
    day;
  var dock = u
    ? '<div class="btns"><button class="bt" data-act="attRem1:' +
      k +
      '">' +
      ic('bell', 's') +
      'Send reminder to ' +
      esc(t.split(' ')[0]) +
      '</button></div>'
    : '';
  if (off) day = '<div class="card empty">' + esc(off) + '. No school, no attendance.</div>';
  else if (C.today && u)
    day =
      '<div class="flag">' +
      ic('alert', 's') +
      '<div><b>Attendance not marked.</b><br>' +
      esc(u[2]) +
      '</div></div>' +
      ms([
        [String(n), 'Students'],
        ['—', 'Present'],
        ['—', 'Absent'],
      ]) +
      '<div class="card">' +
      A.map(function (x) {
        return sr(x, 'N');
      }).join('') +
      '</div>';
  else {
    A.forEach(function (x) {
      G[stuDay(x, dt, iso)].push(x);
    });
    day =
      '<p class="faint" style="margin:-4px 2px 10px">Marked by ' +
      esc(t) +
      ', 8:' +
      String(tm).padStart(2, '0') +
      ' am</p>' +
      ms([
        [G.P.length + G.L.length + '/' + n, 'Present'],
        [String(G.A.length), 'Absent'],
        [String(G.L.length), 'On leave'],
      ]) +
      (G.A.length
        ? '<span class="lbl">Absent · ' +
          G.A.length +
          '</span><div class="card">' +
          G.A.map(function (x) {
            return sr(x, 'A');
          }).join('') +
          '</div>'
        : '') +
      (G.L.length
        ? '<span class="lbl">On leave · ' +
          G.L.length +
          '</span><div class="card">' +
          G.L.map(function (x) {
            return sr(x, 'L');
          }).join('') +
          '</div>'
        : '') +
      '<span class="lbl">Present · ' +
      G.P.length +
      '</span><div class="card">' +
      G.P.map(function (x) {
        return sr(x, 'P');
      }).join('') +
      '</div>';
  }
  return {
    title: 'Class ' + k,
    sub: 'Class teacher: ' + t + ' · ' + n + ' students',
    body:
      sec('Attendance calendar') +
      C.h +
      '<p class="note" style="margin-top:8px">Tap a day to see who was present and absent.</p>' +
      sec(dayLbl(dt, C.today)) +
      day,
    dock: dock,
  };
};
/* one staff member's status on a day: today uses the live check-in, past days are sample data */
function stfDay(x, t, dt, iso) {
  if (iso === exIso(EXTODAY)) return x.p ? 'P' : 'A';
  var r = R((t ? 1000 : 5000) + x.i * 37 + dNum(dt) * 11);
  return r < 0.04 ? 'A' : r < 0.09 ? 'L' : 'P';
}
V['stfcal'] = function (a) {
  var p = a.split(':'),
    t = p[0] === 't',
    x = (t ? TCH : NON)[+p[1]];
  if (!x) {
    S.stack.pop();
    return V[curKey()]();
  }
  var cnt = { P: 0, A: 0, L: 0 },
    C = attCal(
      'stf:' + a,
      function (dt, iso) {
        var o = schOff(dt, iso);
        if (o) return { k: 'off', t: o };
        var v = stfDay(x, t, dt, iso);
        cnt[v]++;
        return {
          k: { P: 'p', A: 'a', L: 'l' }[v],
          t: { P: 'present', A: 'absent', L: 'on leave' }[v],
        };
      },
      [
        [LG_P, 'Present'],
        [LG_L, 'On leave'],
        [LG_A, 'Absent'],
        [LG_O, 'Holiday'],
      ],
    );
  var dt = C.dt,
    iso = C.d,
    off = schOff(dt, iso),
    v = off ? '' : stfDay(x, t, dt, iso),
    q = x.i + dNum(dt),
    o;
  if (off) o = { Status: '<span class="mut">' + esc(off) + '</span>' };
  else if (v === 'P')
    o = {
      Status: st('ok', 'Present'),
      'Check-in': '7:' + String(38 + (q % 20)).padStart(2, '0') + ' am',
      'Check-out': C.today ? '—' : '3:' + String(45 + (q % 12)).padStart(2, '0') + ' pm',
      Source: q % 5 ? 'Biometric' : 'Manual (app)',
    };
  else if (v === 'L')
    o = {
      Status: st('wait', 'On leave'),
      'Leave type': ['Casual leave', 'Sick leave', 'Earned leave'][q % 3],
      'Approved by': 'Meera Kulkarni',
    };
  else o = { Status: st('no', 'Absent'), 'Check-in': '—', Note: 'No check-in, no leave applied' };
  return {
    title: x.n,
    sub: (t ? x.sub : x.role + ', ' + NS_DEPT[x.gi]) + ' · attendance',
    body:
      ms([
        [String(cnt.P), 'Present'],
        [String(cnt.L), 'On leave'],
        [String(cnt.A), 'Absent'],
      ]) +
      C.h +
      '<p class="note" style="margin-top:8px">Counts are for the month shown, up to today. Tap a day to see check-in details.</p>' +
      sec(dayLbl(dt, C.today)) +
      kv(o) +
      '<button class="bt ol w" data-go="' +
      (t ? 'tchp:' : 'nsp:') +
      x.i +
      '">' +
      ic('users', 's') +
      'View profile</button>',
  };
};
function stuSt(x) {
  var r = R(x.i + 300);
  return r < 0.06 ? 'A' : r < 0.09 ? 'L' : 'P';
}
function secTeacher(c, s) {
  var k = c > 10 ? s : c + '-' + s,
    t = TCH.find(function (x) {
      return x.ct === k || x.ct === c + '-' + s;
    });
  return t ? t.n.replace(/^(Mr|Ms|Mrs)\.\s*/, '') : 'Not assigned';
}
V['att_a'] = function () {
  var G = S.seg,
    tab = G.attT || 's';
  var tabs =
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
    '</div>';
  if (tab === 's') {
    var c = G.attC || 8,
      P = 0,
      A = 0,
      L = 0,
      nm = 0;
    STU.forEach(function (x) {
      var k = x.c + '-' + x.s;
      if (ATT_UNMARKED[k]) {
        nm++;
        return;
      }
      var v = stuSt(x);
      if (v === 'P') P++;
      else if (v === 'A') A++;
      else L++;
    });
    var rows = SEC(c).map(function (s) {
      var k = c + '-' + s,
        A2 = STU.filter(function (x) {
          return x.c === c && x.s === s;
        }),
        u = ATT_UNMARKED[k];
      if (u)
        return row({
          av: String(c),
          t: 'Class ' + k,
          d: secTeacher(c, s) + ' · ' + u[2],
          end: st(u[0], u[1]),
          go: 'attsec:' + k,
        });
      var p = A2.filter(function (x) {
          return stuSt(x) !== 'A';
        }).length,
        ab = A2.length - p,
        tm = 8 + ((c * 7 + s.charCodeAt(0)) % 20);
      return row({
        av: String(c),
        t: 'Class ' + k,
        d:
          'Marked by ' +
          secTeacher(c, s) +
          ', 8:' +
          String(tm).padStart(2, '0') +
          ' am' +
          (ab ? ' · <span class="bad">' + ab + ' absent</span>' : ''),
        end: p + '/' + A2.length + '<small>present</small>',
        go: 'attsec:' + k,
      });
    });
    return {
      title: 'Attendance',
      sub: 'Thursday 26 Nov',
      body:
        tabs +
        ms([
          [(P + L).toLocaleString('en-IN'), 'Present'],
          [String(A), 'Absent'],
          [String(nm), 'Not marked'],
        ]) +
        sec('Needs attention') +
        card(
          Object.keys(ATT_UNMARKED).map(function (k) {
            var u = ATT_UNMARKED[k],
              p = k.split('-');
            return row({ t: 'Class ' + k, d: u[2], end: st(u[0], u[1]), go: 'attsec:' + k });
          }),
        ) +
        '<div class="btns" style="margin:-4px 0 6px"><button class="bt ol" data-act="attRemind">' +
        ic('bell', 's') +
        'Send reminder</button></div>' +
        sec('Classes') +
        '<div class="cg">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
          .map(function (i) {
            return (
              '<button class="' +
              (c === i ? 'on' : '') +
              '" data-act="attC:' +
              i +
              '">' +
              i +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        card(rows),
    };
  }
  var tp = TCH.filter(function (x) {
      return x.p;
    }),
    np = NON.filter(function (x) {
      return x.p;
    }),
    tA = TCH.filter(function (x) {
      return !x.p;
    }),
    nA = NON.filter(function (x) {
      return !x.p;
    }),
    ok = G.ciOk;
  var pc = function (a, b) {
    return Math.round((a * 100) / b);
  };
  return {
    title: 'Attendance',
    sub: 'Thursday 26 Nov',
    body:
      tabs +
      ms([
        [String(tp.length + np.length), 'Present'],
        [String(tA.length + nA.length), 'Absent'],
        [ok ? '0' : '1', 'To approve'],
      ]) +
      sec('By staff type') +
      '<div class="card">' +
      [
        ['t', 'Teaching staff', tp.length, TCH.length],
        ['n', 'Non-teaching staff', np.length, NON.length],
      ]
        .map(function (z) {
          return (
            '<button class="stb" data-go="attstf:' +
            z[0] +
            '">' +
            bar(z[1] + ' · ' + z[2] + '/' + z[3], pc(z[2], z[3])) +
            '<span class="stbv">View list' +
            ic('ch', 's') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>' +
      sec('Check-ins to approve') +
      (ok
        ? '<div class="card empty">No check-ins waiting.</div>'
        : card([
            row({
              av: 'AL',
              t: 'Ashok Lanjewar',
              d: 'Teacher, Science · Manual entry, 9:05 am (late)',
              end: '<button class="inf" data-act="ciOk">Approve</button>',
            }),
          ])) +
      sec('Absent today · teaching') +
      (tA.length
        ? card(
            tA.map(function (x) {
              return row({
                av: ini(x.n),
                t: esc(x.n),
                d: esc(x.sub) + ' · ' + (LV[x.lv] || LV_ANY)[1],
                end: st('no', 'Absent'),
                go: 'stfcal:t:' + x.i,
              });
            }),
          )
        : '<div class="card empty">All teachers are present.</div>') +
      sec('Absent today · non-teaching') +
      (nA.length
        ? card(
            nA.map(function (x) {
              return row({
                av: ini(x.n),
                t: esc(x.n),
                d: x.role + ' · ' + NS_DEPT[x.gi],
                end: st('no', 'Absent'),
                go: 'stfcal:n:' + x.i,
              });
            }),
          )
        : '<div class="card empty">All non-teaching staff are present.</div>'),
  };
};
/* Staff type list from Attendance > Staff: absent first, then present. Rows open the staff profile. */
V['attstf'] = function (m) {
  var t = m === 't',
    L = t ? TCH : NON,
    ab = L.filter(function (x) {
      return !x.p;
    }),
    pr = L.filter(function (x) {
      return x.p;
    });
  var r = function (x) {
    return row({
      av: ini(x.n),
      t: esc(x.n),
      d: t ? esc(x.sub) + ' · ' + (LV[x.lv] || LV_ANY)[1] : x.role + ' · ' + NS_DEPT[x.gi],
      end: x.p ? st('ok', 'Present') : st('no', 'Absent'),
      go: 'stfcal:' + (t ? 't:' : 'n:') + x.i,
    });
  };
  return {
    title: t ? 'Teaching staff' : 'Non-teaching staff',
    sub: 'Attendance, Thursday 26 Nov',
    body:
      ms([
        [String(L.length), 'Total'],
        [String(pr.length), 'Present'],
        [String(ab.length), 'Absent'],
      ]) +
      sec('Absent · ' + ab.length) +
      (ab.length ? card(ab.map(r)) : '<div class="card empty">Nobody is absent today.</div>') +
      sec('Present · ' + pr.length) +
      card(pr.map(r)),
  };
};

/* Transfer and promotion: pick class + section, tick some or all students, then choose the action */
var PM_ACT = ['Promote to next class', 'Change section'],
  PM_LOG = [];
/* Promote keeps the student's section by default (A stays A) when the new class has it */
function pmNs(G, s, nc) {
  return G.pmNS || (nc && s && SEC(nc).indexOf(s) > -1 ? s : '');
}
function pmSave() {
  ['pmD', 'pmR', 'pmSch'].forEach(function (k) {
    var e = $('#' + k);
    if (e) S.seg[k] = e.value;
  });
}
V['promo'] = function () {
  if (S.seg.pmA && PM_ACT.indexOf(S.seg.pmA) < 0) delete S.seg.pmA;
  var G = S.seg,
    c = +(G.pmC || 0),
    s = G.pmS || '',
    act = G.pmA || '',
    sel = G.pmSel || [],
    cls = CLS12.slice();
  var opt = function (ph, a, v, lab) {
    return (
      '<option value=""' +
      (v ? '' : ' selected') +
      ' disabled hidden>' +
      ph +
      '</option>' +
      a
        .map(function (o) {
          return (
            '<option value="' +
            o +
            '"' +
            (String(o) === String(v) ? ' selected' : '') +
            '>' +
            (lab ? lab(o) : o) +
            '</option>'
          );
        })
        .join('')
    );
  };
  var A =
      c && s
        ? STU.filter(function (x) {
            return x.c === c && x.s === s;
          }).sort(stuSort)
        : [],
    all =
      A.length &&
      A.every(function (x) {
        return sel.indexOf(x.i) > -1;
      });
  var nc = +(G.pmNC || 0) || CLS12[CLS12.indexOf(c) + 1] || 0,
    body =
      '<div class="two">' +
      field(
        'Class',
        '<select class="in" id="pmC">' + opt('Select Class', cls, c || '', CLN) + '</select>',
      ) +
      field(
        'Section',
        '<select class="in" id="pmS"' +
          (c ? '' : ' disabled') +
          '>' +
          opt('Select Section', c ? SEC(c) : [], s) +
          '</select>',
      ) +
      '</div>';
  if (!(c && s))
    body += '<div class="card empty">Select a class and section to see its students.</div>';
  else
    body +=
      '<div class="card pmc"><label class="pmh"><input type="checkbox" data-pmall' +
      (all ? ' checked' : '') +
      '><span><b>Select all</b><small>' +
      sel.length +
      ' of ' +
      A.length +
      ' selected</small></span></label>' +
      A.map(function (x) {
        var on = sel.indexOf(x.i) > -1;
        return (
          '<label class="pmr' +
          (on ? ' on' : '') +
          '"><input type="checkbox" data-pm="' +
          x.i +
          '"' +
          (on ? ' checked' : '') +
          '><span class="ava">' +
          ini(x.n) +
          '</span><span class="rm"><b>' +
          esc(x.n) +
          '</b><small>Roll ' +
          x.k +
          ' · ' +
          x.adm +
          '</small></span></label>'
        );
      }).join('') +
      '</div>' +
      field(
        'Action',
        '<select class="in" id="pmA">' + opt('Select Action', PM_ACT, act) + '</select>',
      ) +
      (act === 'Transfer to another school'
        ? field(
            'New school',
            '<input class="in" id="pmSch" placeholder="e.g. Kendriya Vidyalaya, Pune" value="' +
              esc(G.pmSch || '') +
              '">',
            true,
          )
        : act === 'Promote to next class'
          ? '<div class="two">' +
            field(
              'New class',
              '<select class="in" id="pmNC">' +
                opt(
                  'Select Class',
                  cls.filter(function (o) {
                    return CLS12.indexOf(o) > CLS12.indexOf(c);
                  }),
                  nc || '',
                  CLN,
                ) +
                '</select>',
            ) +
            field(
              'New section',
              '<select class="in" id="pmNS"' +
                (nc ? '' : ' disabled') +
                '>' +
                opt('Select Section', nc ? SEC(nc) : [], pmNs(G, s, nc)) +
                '</select>',
            ) +
            '</div>'
          : act === 'Change section'
            ? field(
                'New section',
                '<select class="in" id="pmNS">' +
                  opt(
                    'Select Section',
                    SEC(c).filter(function (o) {
                      return o !== s;
                    }),
                    G.pmNS || '',
                  ) +
                  '</select>',
              )
            : '') +
      (act
        ? '<div class="two">' +
          field(
            'Effective date',
            calTrig(
              'pmD',
              G.pmD
                ? dayShort(G.pmD)
                : '<span style="color:var(--mut);font-weight:500">Select date</span>',
            ),
          ) +
          '<div></div></div>' +
          field(
            'Reason',
            '<textarea class="in" id="pmR" placeholder="Why is this change being made?">' +
              esc(G.pmR || '') +
              '</textarea>',
            true,
          )
        : '');
  body +=
    '<p class="note">Previous enrolment, marks and attendance stay in each student’s history.</p>' +
    (PM_LOG.length
      ? sec('Recent changes') +
        card(
          PM_LOG.map(function (l) {
            return row({ ico: l.ico, t: l.t, d: l.d, end: st('ok', 'Done') });
          }),
        )
      : '');
  var lbl =
    act === 'Promote to next class'
      ? 'Promote'
      : act === 'Change section'
        ? 'Move'
        : act
          ? 'Transfer'
          : 'Process';
  return {
    title: 'Transfer and promotion',
    body: body,
    dock:
      '<div class="btns"><button class="bt" data-act="pmGo"' +
      (c && s ? '' : ' disabled') +
      '>' +
      lbl +
      (sel.length ? ' ' + sel.length + ' student' + (sel.length === 1 ? '' : 's') : '') +
      '</button></div>',
  };
};
document.addEventListener('change', function (ev) {
  var t = ev.target,
    G = S.seg;
  if (t.id === 'pmC') {
    pmSave();
    G.pmC = t.value;
    G.pmS = '';
    G.pmSel = [];
    G.pmNC = '';
    G.pmNS = '';
    return render(true);
  }
  if (t.id === 'pmS') {
    pmSave();
    G.pmS = t.value;
    G.pmSel = [];
    return render(true);
  }
  if (t.id === 'pmA') {
    pmSave();
    G.pmA = t.value;
    G.pmNC = '';
    G.pmNS = '';
    return render(true);
  }
  if (t.id === 'pmNC') {
    pmSave();
    G.pmNC = t.value;
    G.pmNS = '';
    return render(true);
  }
  if (t.id === 'pmNS') {
    G.pmNS = t.value;
    t.classList.remove('err');
    return;
  }
  if (t.dataset && t.dataset.pmall != null) {
    pmSave();
    var c = +G.pmC,
      s = G.pmS;
    G.pmSel = t.checked
      ? STU.filter(function (x) {
          return x.c === c && x.s === s;
        }).map(function (x) {
          return x.i;
        })
      : [];
    return render(true);
  }
  if (t.dataset && t.dataset.pm != null) {
    pmSave();
    var L = (G.pmSel || []).slice(),
      id = +t.dataset.pm,
      ix = L.indexOf(id);
    if (t.checked && ix < 0) L.push(id);
    if (!t.checked && ix > -1) L.splice(ix, 1);
    G.pmSel = L;
    return render(true);
  }
});
function pmGo() {
  pmSave();
  var G = S.seg,
    c = +G.pmC,
    s = G.pmS,
    act = G.pmA,
    sel = G.pmSel || [];
  if (!sel.length) return toast('Select at least one student, or Select all');
  if (!act) {
    $('#pmA').classList.add('err');
    return toast('Select an action');
  }
  var nc = +(G.pmNC || 0) || CLS12[CLS12.indexOf(c) + 1] || 0,
    ns = act === 'Promote to next class' ? pmNs(G, s, nc) : G.pmNS || '';
  if (act === 'Promote to next class' && (!nc || !ns)) {
    var e1 = $('#pmNS');
    if (e1) e1.classList.add('err');
    return toast('Select the new class and section');
  }
  if (act === 'Change section' && !ns) {
    $('#pmNS').classList.add('err');
    return toast('Select the new section');
  }
  if (!G.pmD) {
    $('[data-act="calOpen:pmD"]').classList.add('err');
    return toast('Select the effective date');
  }
  var n = sel.length,
    who =
      n ===
      STU.filter(function (x) {
        return x.c === c && x.s === s;
      }).length
        ? 'All ' + n + ' students'
        : n + ' student' + (n === 1 ? '' : 's'),
    msg,
    ico;
  if (act === 'Transfer to another school') {
    STU = STU.filter(function (x) {
      return sel.indexOf(x.i) < 0;
    });
    STU.forEach(function (x, j) {
      x.i = j;
    });
    msg = who + ' of ' + c + '-' + s + ' transferred' + (G.pmSch ? ' to ' + G.pmSch : '');
    ico = 'out';
  } else {
    var tc = act === 'Change section' ? c : nc,
      base = STU.filter(function (x) {
        return x.c === tc && x.s === ns;
      }).length;
    STU.filter(function (x) {
      return sel.indexOf(x.i) > -1;
    }).forEach(function (x, j) {
      x.c = tc;
      x.s = ns;
      x.k = base + j + 1;
    });
    msg =
      who +
      ' of ' +
      c +
      '-' +
      s +
      (act === 'Change section'
        ? ' moved to ' + tc + '-' + ns
        : ' promoted to ' + CLN(tc) + '-' + ns);
    ico = 'swap';
  }
  PM_LOG.unshift({
    t: msg,
    d: 'Effective ' + holD(G.pmD) + (G.pmR ? ' · ' + G.pmR : ''),
    ico: ico,
  });
  ['pmSel', 'pmA', 'pmNC', 'pmNS', 'pmD', 'pmR', 'pmSch'].forEach(function (k) {
    delete G[k];
  });
  G.pmSel = [];
  render(true);
  toast(msg);
}

/* ============ Reports: each report has filters, a summary and tables; PDF is generated in the browser ============ */
var CLS12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  RP_MON = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November'];
/* Last 12 months for reports, newest first (e.g. November 2026 … December 2025) */
var RP_M12 = [];
for (var mi0 = 0; mi0 < 12; mi0++) {
  var md0 = new Date(EXTODAY.getFullYear(), EXTODAY.getMonth() - mi0, 1);
  RP_M12.push(MNL[md0.getMonth()] + ' ' + md0.getFullYear());
}
/* school days of a month up to today: no Sundays, Saturdays off or holidays */
function schDays(b) {
  var y = b.getFullYear(),
    mo = b.getMonth(),
    n = new Date(y, mo + 1, 0).getDate(),
    L = [];
  for (var d = 1; d <= n; d++) {
    var dt = new Date(y, mo, d);
    if (dt > EXTODAY) break;
    if (!schOff(dt, exIso(dt))) L.push(dt);
  }
  return L;
}
function pctS(a, b) {
  return b ? Math.round((a * 100) / b) + '%' : '—';
}
var REP = {
  att: {
    t: 'Attendance',
    d: 'Daily, monthly, by class · last 12 months',
    ico: 'chk',
    f: [
      ['view', 'Report', ['Daily', 'Monthly']],
      ['cls', 'Class', ['All classes'].concat(CLS12.map(CLN))],
      ['mon', 'Month', RP_M12],
    ],
    build: function (F) {
      var cn = F.cls === 'All classes' ? 0 : CLID(F.cls),
        mi = Math.max(0, RP_M12.indexOf(F.mon)),
        cur = mi === 0,
        D = schDays(new Date(EXTODAY.getFullYear(), EXTODAY.getMonth() - mi, 1)),
        wd = D.length,
        ti = exIso(EXTODAY),
        wdl = wd + ' working days' + (cur ? ' so far' : '');
      var grp = cn
        ? SEC(cn).map(function (s) {
            return {
              k: cn + '-' + s,
              A: STU.filter(function (x) {
                return x.c === cn && x.s === s;
              }),
            };
          })
        : CLS12.map(function (c) {
            return {
              k: 'Class ' + c,
              A: STU.filter(function (x) {
                return x.c === c;
              }),
            };
          });
      var all = grp.reduce(function (a, g) {
        return a.concat(g.A);
      }, []);
      if (F.view === 'Daily') {
        var T = [];
        if (cur) {
          var tp = 0,
            ta = 0,
            tl = 0,
            tn = 0;
          var rows = grp.map(function (g) {
            var p = 0,
              a = 0,
              l = 0,
              nm = 0;
            g.A.forEach(function (x) {
              if (ATT_UNMARKED[x.c + '-' + x.s]) {
                nm++;
                return;
              }
              var v = stuSt(x);
              if (v === 'P') p++;
              else if (v === 'A') a++;
              else l++;
            });
            tp += p;
            ta += a;
            tl += l;
            tn += nm;
            return [g.k, g.A.length, p, a, l, nm ? 'Not marked: ' + nm : pctS(p + l, g.A.length)];
          });
          T.push({
            h: 'Today, ' + (cn ? 'by section' : 'by class'),
            cols: [
              cn ? 'Section' : 'Class',
              'Students',
              'Present',
              'Absent',
              'Leave',
              'Attendance',
            ],
            rows: rows,
          });
        }
        var low = null,
          sumP = 0,
          days = D.map(function (dt) {
            var iso = exIso(dt),
              p = 0,
              a = 0,
              l = 0,
              nm = 0;
            all.forEach(function (x) {
              if (iso === ti && ATT_UNMARKED[x.c + '-' + x.s]) {
                nm++;
                return;
              }
              var v = stuDay(x, dt, iso);
              if (v === 'P') p++;
              else if (v === 'A') a++;
              else l++;
            });
            var pc = all.length - nm ? Math.round(((p + l) * 100) / (all.length - nm)) : 0;
            sumP += pc;
            if (!low || pc < low[1]) low = [exFs(dt), pc];
            return [
              WD[dt.getDay()] + ' ' + exFs(dt),
              all.length,
              p + l,
              a,
              l,
              (nm ? 'Not marked: ' + nm + ' · ' : '') + pc + '%',
            ];
          }).reverse();
        T.push({
          h: 'Day by day, ' + F.mon,
          cols: ['Date', 'Students', 'Present', 'Absent', 'Leave', 'Attendance'],
          rows: days,
        });
        return {
          sub: F.mon + ' · ' + wdl + ' · ' + F.cls,
          sum: [
            [wd ? Math.round(sumP / wd) + '%' : '—', 'Daily average'],
            [low ? low[1] + '%' : '—', 'Lowest, ' + (low ? low[0] : '')],
            [wd, 'Working days'],
          ],
          tables: T,
        };
      }
      var mp = function (x) {
        if (!wd) return 0;
        var p = 0;
        D.forEach(function (dt) {
          if (stuDay(x, dt, exIso(dt)) !== 'A') p++;
        });
        return Math.round((p * 100) / wd);
      };
      var M = all.map(function (x) {
          return [x, mp(x)];
        }),
        by = function (A) {
          return M.filter(function (z) {
            return A.indexOf(z[0]) > -1;
          });
        };
      var rows2 = grp.map(function (g) {
        var G2 = by(g.A),
          av = G2.length
            ? Math.round(
                G2.reduce(function (s, z) {
                  return s + z[1];
                }, 0) / G2.length,
              )
            : 0;
        return [
          g.k,
          g.A.length,
          wd,
          av + '%',
          G2.filter(function (z) {
            return z[1] < 75;
          }).length,
        ];
      });
      return {
        sub: F.mon + ' · ' + wdl + ' · ' + F.cls,
        sum: [
          [
            M.length
              ? Math.round(
                  M.reduce(function (s, z) {
                    return s + z[1];
                  }, 0) / M.length,
                ) + '%'
              : '—',
            'Average',
          ],
          [
            M.filter(function (z) {
              return z[1] < 75;
            }).length,
            'Below 75%',
          ],
          [wd, 'Working days'],
        ],
        tables: [
          {
            h: 'Monthly attendance, ' + F.mon,
            cols: [cn ? 'Section' : 'Class', 'Students', 'Working days', 'Average', 'Below 75%'],
            rows: rows2,
          },
        ],
      };
    },
  },
  adm: {
    t: 'Admissions',
    d: 'By month and class',
    ico: 'users',
    f: [
      ['mon', 'Month', ['All months'].concat(RP_MON)],
      ['cls', 'Class', ['All classes'].concat(CLS12.map(CLN))],
    ],
    build: function (F) {
      var ms2 = F.mon === 'All months' ? RP_MON : [F.mon],
        cl = F.cls === 'All classes' ? CLS12 : [CLID(F.cls)];
      var cnt = function (c, m) {
        var mi = RP_MON.indexOf(m);
        return Math.floor(R(c * 31 + mi * 7 + 3) * (mi < 2 ? 14 : 4));
      };
      var ta = 0,
        tp = 0,
        rows = cl.map(function (c) {
          var n = ms2.reduce(function (s, m) {
              return s + cnt(c, m);
            }, 0),
            pd = Math.floor(R(c * 5 + ms2.length) * Math.min(3, n + 1));
          ta += n;
          tp += pd;
          return ['Class ' + c, n, n - pd, pd];
        });
      var mrows = ms2.map(function (m) {
        var n = cl.reduce(function (s, c) {
          return s + cnt(c, m);
        }, 0);
        return [m + ' 2026', n];
      });
      return {
        sub: SCHOOL.year + ' · ' + F.mon + ' · ' + F.cls,
        sum: [
          [ta, 'Applications'],
          [ta - tp, 'Admitted'],
          [tp, 'Documents pending'],
        ],
        tables: [
          {
            h: 'By class',
            cols: ['Class', 'Applications', 'Admitted', 'Docs pending'],
            rows: rows,
          },
        ].concat(
          ms2.length > 1 ? [{ h: 'By month', cols: ['Month', 'Applications'], rows: mrows }] : [],
        ),
      };
    },
  },
  fee: {
    t: 'Fee allocation',
    d: 'By class and category',
    ico: 'rupee',
    f: [['cls', 'Class', ['All classes'].concat(CLS12.map(CLN))]],
    build: function (F) {
      var cn = F.cls === 'All classes' ? 0 : CLID(F.cls),
        SL = { pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected' };
      var keys = Object.keys(FEESTR)
        .map(Number)
        .filter(function (k) {
          return !cn || k === cn;
        })
        .sort(function (a, b) {
          return a - b;
        });
      var T = cn
        ? [
            {
              h: 'Fee structure, Class ' + cn,
              cols: ['Fee type', 'Amount per year'],
              rows: keys.length
                ? Object.keys(FEESTR[cn])
                    .map(function (k) {
                      return [k, inr(FEESTR[cn][k])];
                    })
                    .concat([['Total', inr(fsTotal(FEESTR[cn]))]])
                : [],
            },
          ]
        : [
            {
              h: 'Fee structures by class',
              cols: ['Class', 'Fee types', 'Total per year', 'Status'],
              rows: keys.map(function (k) {
                return [
                  'Class ' + k,
                  Object.keys(FEESTR[k]).length,
                  inr(fsTotal(FEESTR[k])),
                  SL[FSST[k] || 'approved'],
                ];
              }),
            },
          ];
      var pf = PFEES.filter(function (x) {
        return !cn || parseInt(x[1]) === cn;
      });
      T.push({
        h: 'Pending fees',
        cols: ['Student', 'Class', 'Fee', 'Amount', 'Due'],
        rows: pf.map(function (x) {
          return [x[0], x[1], x[2], inr(x[3]), x[4]];
        }),
      });
      return {
        sub: SCHOOL.year + ' · ' + F.cls,
        sum: [
          [keys.length, 'Structures'],
          [
            inr(
              pf.reduce(function (s, x) {
                return s + x[3];
              }, 0),
            ),
            'Pending',
          ],
          [pf.length, 'Students'],
        ],
        tables: T,
      };
    },
  },
  exam: {
    t: 'Examination results',
    d: 'By exam, class, subject',
    ico: 'doc',
    f: [
      [
        'ex',
        'Exam',
        ['Unit Test 1', 'Unit Test 2', 'Unit Test 3', 'Unit Test 4', 'Half Yearly Exam'],
      ],
      ['cls', 'Class', CLS12.map(CLN)],
    ],
    build: function (F) {
      var cn = CLID(F.cls),
        ut = F.ex.indexOf('Unit Test') === 0,
        mx = ut ? 50 : 100,
        sd =
          cn * 13 +
          ['Unit Test 1', 'Unit Test 2', 'Unit Test 3', 'Unit Test 4', 'Half Yearly Exam'].indexOf(
            F.ex,
          ) *
            7 +
          1;
      /* Unit Test 3 (7–12 Dec) and Unit Test 4 have not been held yet: no results to show */
      if (F.ex === 'Unit Test 3' || F.ex === 'Unit Test 4')
        return {
          sub: F.ex + ' · ' + F.cls + ' · ' + SCHOOL.year + ' · results not published yet',
          emp:
            'Results for ' +
            F.ex +
            ' are not published yet. They show here after the Principal or VP approves them.',
          sum: [
            ['—', 'Pass rate'],
            [mx, 'Max marks'],
            ['—', 'Subjects below 80%'],
          ],
          tables: [
            { h: 'By subject', cols: ['Subject', 'Pass %', 'Average', 'Highest'], rows: [] },
            { h: 'By section', cols: ['Section', 'Students', 'Pass %', 'Class teacher'], rows: [] },
          ],
        };
      var sub = subjFor(cn)
        .filter(function (x) {
          return x !== 'Physical education' && x !== 'Art';
        })
        .map(function (s, i) {
          var ps = Math.min(99, 74 + Math.floor(R(sd + i * 3) * 25)),
            av = Math.round(mx * (0.52 + R(sd + i * 5) * 0.3));
          return [
            s,
            ps + '%',
            av + ' / ' + mx,
            Math.min(mx, av + Math.round(mx * 0.2 + R(sd + i) * mx * 0.15)) + ' / ' + mx,
          ];
        });
      var secs = SEC(cn).map(function (s, i) {
        var n = STU.filter(function (x) {
          return x.c === cn && x.s === s;
        }).length;
        return [cn + '-' + s, n, 80 + Math.floor(R(sd + i * 11) * 19) + '%', secTeacher(cn, s)];
      });
      var avg = Math.round(
        sub.reduce(function (t, r) {
          return t + parseInt(r[1]);
        }, 0) / sub.length,
      );
      return {
        sub: F.ex + ' · ' + F.cls + ' · ' + SCHOOL.year,
        sum: [
          [avg + '%', 'Pass rate'],
          [mx, 'Max marks'],
          [
            sub.filter(function (r) {
              return parseInt(r[1]) < 80;
            }).length,
            'Subjects below 80%',
          ],
        ],
        tables: [
          { h: 'By subject', cols: ['Subject', 'Pass %', 'Average', 'Highest'], rows: sub },
          { h: 'By section', cols: ['Section', 'Students', 'Pass %', 'Class teacher'], rows: secs },
        ],
      };
    },
  },
  staff: {
    t: 'Staff',
    d: 'Attendance and leave',
    ico: 'users',
    f: [
      ['type', 'Staff', ['All staff', 'Teaching staff', 'Non-teaching staff']],
      ['mon', 'Month', ['November 2026', 'October 2026']],
    ],
    build: function (F) {
      var o = F.mon === 'October 2026' ? 40 : 0,
        L = [];
      if (F.type !== 'Non-teaching staff')
        TCH.forEach(function (x) {
          L.push([x.n, x.sub.split(',')[0], x.i + o]);
        });
      if (F.type !== 'Teaching staff')
        NON.forEach(function (x) {
          L.push([x.n, x.role, x.i + 500 + o]);
        });
      var rows = L.map(function (r) {
        var lv = Math.floor(R(r[2] + 7) * 3),
          ab = R(r[2] + 11) < 0.12 ? 1 : 0;
        return [r[0], r[1], 24 - lv - ab, lv, ab];
      });
      return {
        sub: F.mon + ' · 24 working days · ' + F.type,
        sum: [
          [rows.length, 'Staff'],
          [
            rows.reduce(function (s, r) {
              return s + r[3];
            }, 0),
            'Leave days',
          ],
          [
            rows.reduce(function (s, r) {
              return s + r[4];
            }, 0),
            'Absent days',
          ],
        ],
        tables: [
          { h: F.type, cols: ['Name', 'Subject / role', 'Present', 'Leave', 'Absent'], rows: rows },
        ],
      };
    },
  },
};
var REP_ORDER = [
  'att',
  'exam',
  'staff',
]; /* fee allocation report removed from the list (REP.fee kept, not shown) */
function repF(k) {
  var r = REP[k],
    G = S.seg,
    F = G['rp_' + k] || (G['rp_' + k] = {});
  r.f.forEach(function (f) {
    if (F[f[0]] == null) F[f[0]] = f[2][0];
  });
  return F;
}
V['reports'] = function () {
  return {
    title: 'Reports',
    body:
      '<div class="card">' +
      REP_ORDER.map(function (k) {
        var r = REP[k];
        return (
          '<div class="row rprow"><button class="rpgo" data-go="rep:' +
          k +
          '"><span class="ava sq">' +
          ic(r.ico, 's') +
          '</span><div class="rm"><h3>' +
          r.t +
          '</h3><p>' +
          r.d +
          '</p></div></button><button class="rppdf" data-act="rpdf:' +
          k +
          '" aria-label="Download ' +
          r.t +
          ' report as PDF">' +
          ic('upload', 's') +
          'PDF</button></div>'
        );
      }).join('') +
      '</div>' +
      '<p class="note">Tap a report to choose filters and preview it. PDF downloads the report with its current filters.</p>',
  };
};
V['rep'] = function (k) {
  var r = REP[k],
    F = repF(k),
    D2 = r.build(F);
  return {
    title: r.t + ' report',
    sub: D2.sub,
    body:
      '<div class="card pad"><div class="two">' +
      r.f
        .map(function (f) {
          return (
            '<div><label class="lbl">' +
            f[1] +
            '</label><select class="in" style="margin:0" data-rpf="' +
            k +
            '|' +
            f[0] +
            '">' +
            f[2]
              .map(function (o) {
                return '<option' + (o === F[f[0]] ? ' selected' : '') + '>' + o + '</option>';
              })
              .join('') +
            '</select></div>'
          );
        })
        .join('') +
      '</div></div>' +
      ms(
        D2.sum.map(function (x) {
          return [typeof x[0] === 'number' ? x[0].toLocaleString('en-IN') : x[0], x[1]];
        }),
      ) +
      D2.tables
        .map(function (t) {
          return (
            sec(t.h + ' · ' + t.rows.length) +
            (t.rows.length
              ? '<div class="card rptab"><table class="ftab"><thead><tr>' +
                t.cols
                  .map(function (c) {
                    return '<th>' + c + '</th>';
                  })
                  .join('') +
                '</tr></thead><tbody>' +
                t.rows
                  .map(function (rw) {
                    return (
                      '<tr>' +
                      rw
                        .map(function (v) {
                          return (
                            '<td>' +
                            esc(typeof v === 'number' ? v.toLocaleString('en-IN') : v) +
                            '</td>'
                          );
                        })
                        .join('') +
                      '</tr>'
                    );
                  })
                  .join('') +
                '</tbody></table></div>'
              : '<div class="card empty">' + (D2.emp || 'No data for these filters.') + '</div>')
          );
        })
        .join(''),
    dock:
      '<div class="btns"><button class="bt" data-act="rpdf:' +
      k +
      '">' +
      ic('upload', 's dl') +
      'Download PDF</button></div>',
  };
};
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (!t.dataset || !t.dataset.rpf) return;
  var p = t.dataset.rpf.split('|');
  repF(p[0])[p[1]] = t.value;
  render(true);
});

/* minimal PDF writer: A4 pages, Helvetica, text and table rules; no external library */
function pdfTxt(s) {
  return String(s)
    .replace(/₹/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/[·•]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/→/g, '->')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/([\\()])/g, '\\$1');
}
function pdfBuild(title, sub, D2, filters) {
  var W = 595,
    H = 842,
    M = 40,
    pages = [],
    ops,
    y,
    cw = function (s, z) {
      return pdfTxt(s).length * z * 0.52;
    };
  var np = function () {
    ops = [];
    pages.push(ops);
    y = H - M;
  };
  var tx = function (x, yy, s, z, b, col) {
    ops.push(
      (col || '0.11 0.14 0.19') +
        ' rg BT /' +
        (b ? 'F2' : 'F1') +
        ' ' +
        z +
        ' Tf ' +
        x.toFixed(1) +
        ' ' +
        yy.toFixed(1) +
        ' Td (' +
        pdfTxt(s) +
        ') Tj ET',
    );
  };
  var ln = function (x1, y1, x2, y2) {
    ops.push(
      '0.85 0.85 0.85 RG 0.6 w ' +
        x1 +
        ' ' +
        y1.toFixed(1) +
        ' m ' +
        x2 +
        ' ' +
        y2.toFixed(1) +
        ' l S',
    );
  };
  var fit = function (s, w, z) {
    s = String(s);
    while (s.length > 1 && cw(s, z) > w) s = s.slice(0, -1);
    return s;
  };
  np();
  tx(M, y, SCHOOL.name + '  -  ' + SCHOOL.city, 10, false, '0.42 0.45 0.5');
  y -= 26;
  tx(M, y, title, 20, true);
  y -= 17;
  tx(M, y, sub, 10.5, false, '0.42 0.45 0.5');
  y -= 14;
  tx(M, y, filters, 9.5, false, '0.42 0.45 0.5');
  y -= 12;
  ln(M, y, W - M, y);
  y -= 24;
  tx(
    M,
    y,
    D2.sum
      .map(function (x) {
        return x[1] + ': ' + (typeof x[0] === 'number' ? x[0].toLocaleString('en-IN') : x[0]);
      })
      .join('     '),
    11,
    true,
  );
  y -= 30;
  D2.tables.forEach(function (t) {
    var n = t.cols.length,
      tw = W - 2 * M,
      first = n > 2 ? tw * 0.34 : tw * 0.6,
      rest = (tw - first) / (n - 1),
      xs = [M];
    for (var i = 1; i < n; i++) xs.push(M + first + rest * (i - 1));
    var ww = function (i) {
      return i ? rest : first;
    };
    var head = function () {
      ops.push('0.94 0.94 0.93 rg ' + M + ' ' + (y - 5).toFixed(1) + ' ' + tw + ' 18 re f');
      t.cols.forEach(function (c, i) {
        var s = fit(c, ww(i) - 8, 9);
        tx(i ? xs[i] + ww(i) - 6 - cw(s, 9) : xs[i] + 6, y, s, 9, true);
      });
      y -= 20;
    };
    if (y < M + 80) np();
    tx(M, y, t.h, 12.5, true);
    y -= 20;
    head();
    if (!t.rows.length) {
      tx(M + 6, y, 'No data for these filters.', 9.5);
      y -= 18;
    }
    t.rows.forEach(function (rw) {
      if (y < M + 24) {
        np();
        head();
      }
      rw.forEach(function (v, i) {
        var s = fit(typeof v === 'number' ? v.toLocaleString('en-IN') : v, ww(i) - 8, 9.5);
        tx(i ? xs[i] + ww(i) - 6 - cw(s, 9.5) : xs[i] + 6, y, s, 9.5);
      });
      ln(M, y - 6, W - M, y - 6);
      y -= 17;
    });
    y -= 18;
  });
  var stamp =
    'Generated ' +
    new Date().toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }) +
    ' by ' +
    ROLES[S.role || 'admin'].person;
  pages.forEach(function (p, i) {
    ops = p;
    tx(M, 22, stamp, 8, false, '0.55 0.57 0.6');
    tx(W - M - 40, 22, 'Page ' + (i + 1) + ' of ' + pages.length, 8, false, '0.55 0.57 0.6');
  });
  var obj = [],
    kids = [],
    n0 = 5;
  obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach(function (p, i) {
    var po = n0 + i * 2,
      co = po + 1,
      st = p.join('\n');
    kids.push(po + ' 0 R');
    obj[po] =
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
      W +
      ' ' +
      H +
      '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' +
      co +
      ' 0 R >>';
    obj[co] = '<< /Length ' + st.length + ' >>\nstream\n' + st + '\nendstream';
  });
  obj[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
  var out = '%PDF-1.4\n',
    off = [];
  for (var j = 1; j < obj.length; j++) {
    off[j] = out.length;
    out += j + ' 0 obj\n' + obj[j] + '\nendobj\n';
  }
  var xr = out.length;
  out += 'xref\n0 ' + obj.length + '\n0000000000 65535 f \n';
  for (j = 1; j < obj.length; j++) out += String(off[j]).padStart(10, '0') + ' 00000 n \n';
  out +=
    'trailer\n<< /Size ' +
    obj.length +
    ' /Root 1 0 R /Info << /Title (' +
    pdfTxt(title) +
    ') /Producer (Brand Campus prototype) >> >>\nstartxref\n' +
    xr +
    '\n%%EOF';
  return out;
}
function repPdf(k) {
  var r = REP[k],
    F = repF(k),
    D2 = r.build(F),
    filters =
      'Filters: ' +
      r.f
        .map(function (f) {
          return f[1] + ' = ' + F[f[0]];
        })
        .join(', ');
  var pdf = pdfBuild(r.t + ' report', D2.sub, D2, filters),
    name =
      (
        SCHOOL.code +
        '_' +
        r.t +
        '_report_' +
        Object.keys(F)
          .map(function (x) {
            return F[x];
          })
          .join('_')
      ).replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
  toast('Downloading ' + name);
  return pdf;
}

V['docs'] = function () {
  return {
    title: 'Documents',
    body:
      '<button class="bt ol w">' +
      ic('upload', 's') +
      'Upload document</button>' +
      sec('Recent') +
      card([
        row({
          ico: 'doc',
          t: 'Transfer certificate, Rohan Kawle',
          d: 'Uploaded by Kavita Joshi, 25 Nov',
          end: 'Admin<small>access</small>',
        }),
        row({
          ico: 'doc',
          t: 'Bonafide certificate, Ishita Dhote',
          d: '24 Nov',
          end: 'Student<small>access</small>',
        }),
        row({
          ico: 'doc',
          t: 'Appointment letter, Sneha Wankhede',
          d: '25 Nov',
          end: 'Principal<small>access</small>',
        }),
      ]),
  };
};

V['audit'] = function () {
  return {
    title: 'Audit log',
    sub: 'Changes to student records',
    body: [
      [
        'Aarav Bhoyar, ADM/2021/0457',
        'Date of birth',
        '12 Mar 2013',
        '14 Mar 2013',
        'Corrected as per birth certificate',
        'Kavita Joshi',
        '26 Nov, 10:02 am',
      ],
      [
        'Ishita Dhote, ADM/2021/0466',
        'Section',
        '8-A',
        '8-B',
        'Entered in wrong section at admission',
        'Kavita Joshi',
        '25 Nov, 3:47 pm',
      ],
      [
        'Rohan Kawle, ADM/2020/0388',
        'Status',
        'Active',
        'Transferred',
        'Family relocating to Pune',
        'Vikas Tembhurne',
        '25 Nov, 12:10 pm',
      ],
    ]
      .map(function (a) {
        return (
          '<div class="card pad"><h3 style="font-size:14px;font-weight:600">' +
          a[0] +
          '</h3><p class="faint">' +
          a[5] +
          ', ' +
          a[6] +
          '</p><div class="diff"><span class="mut">' +
          a[1] +
          '</span><span><span class="o">' +
          a[2] +
          '</span>&nbsp; <span class="n">' +
          a[3] +
          '</span></span><span class="mut">Reason</span><span>' +
          a[4] +
          '</span></div></div>'
        );
      })
      .join(''),
  };
};

V['myreq'] = function () {
  return {
    title: 'My approval requests',
    body: card(
      APPROVALS.filter(function (a) {
        return a.by === 'Kavita Joshi';
      }).map(function (a) {
        return row({
          t: a.type,
          d: a.scope + ', ' + a.date,
          end: st.apply(null, stMap[a.status]),
          go: 'appr:' + a.id,
          chev: false,
        });
      }),
    ),
  };
};

/* ######################################################################
   ADMIN SECTION · SCREENS · END
   ###################################################################### */
/* ---- Teacher ---- */
V['teacher.home'] = function () {
  return {
    greet: true,
    title: 'Good morning, Rahul',
    sub: SCHOOL.date,
    body:
      '<div class="periods">' +
      TEACHER_DAY.map(function (p) {
        return (
          '<div class="per ' +
          p.st +
          '"><div class="n">' +
          (p.st === 'now' ? 'Now, ' + p.t : p.n.replace('Period ', 'P') + ', ' + p.t) +
          '</div><div class="c">' +
          p.c +
          '</div><div class="sj">' +
          p.s +
          '</div></div>'
        );
      }).join('') +
      '</div>' +
      '<div class="card pad" style="border-left:3px solid var(--ac)"><p class="faint">Now in R-204, until 11:30</p><h3 class="serif" style="font-size:19px;margin:4px 0 0;line-height:1.25">8-B Mathematics: Cubes and cube roots</h3><div class="btns"><button class="bt ol" data-go="tab:attendance">Attendance</button></div></div>' +
      tiles([
        ['tab:attendance', '24/25', 'Present in 8-B today', '--c1'],
        ['tab:homework', '3', 'Homework due this week', '--c2'],
        ['tab:msgs', '2', 'Unread messages', '--c3'],
        ['marks', '15', 'Marks left to enter', '--c4'],
      ]) +
      sec('Your class, 8-B') +
      card([
        row({ av: 'ID', t: 'Ishita Dhote is absent', d: 'Fever, informed office at 8:20 am' }),
        row({
          av: 'OS',
          t: 'Ojas Shende needs attention',
          d: 'Attendance 72%, below 40% in Unit Test 2',
          go: 'classperf',
        }),
      ]) +
      sec('Substitution today') +
      card([
        row({
          ico: 'swap',
          t: '7-C, Social Science',
          d: 'Covering for Amol Bisen. Assigned by Meera Kulkarni.',
          end: '12:15',
        }),
      ]),
  };
};

V['teacher.attendance'] = function () {
  var c = { P: 0, A: 0, L: 0 };
  Object.keys(S.att).forEach(function (k) {
    c[S.att[k]]++;
  });
  return {
    title: 'Attendance, 8-B',
    sub: 'Thursday 26 Nov',
    body:
      tabsH(
        [
          ['daily', 'Daily, class teacher'],
          ['period', 'Period 4, Mathematics'],
        ],
        S.attMode,
        'am',
      ) +
      '<div class="tally"><span><b class="ok">' +
      c.P +
      '</b>present</span><span><b class="bad">' +
      c.A +
      '</b>absent</span><span><b class="warn">' +
      c.L +
      '</b>late</span><button data-act="allP">All present</button></div>' +
      '<div class="reg" role="group" aria-label="Tap a student to change status">' +
      STUDENTS_8B.map(function (n, i) {
        return (
          '<button class="cell" data-cell="' +
          i +
          '" data-s="' +
          S.att[i] +
          '" aria-label="' +
          n +
          ', roll ' +
          (i + 1) +
          ', ID ADM/2021/' +
          String(457 + i).padStart(4, '0') +
          ', ' +
          { P: 'present', A: 'absent', L: 'late' }[S.att[i]] +
          '"><span class="roll">' +
          String(i + 1).padStart(2, '0') +
          '</span><span class="mk">' +
          S.att[i] +
          '</span><span class="nm">' +
          n.split(' ')[0] +
          '</span><span class="nm" style="font-size:9px;opacity:.85">2021/' +
          String(457 + i).padStart(4, '0') +
          '</span></button>'
        );
      }).join('') +
      '</div>' +
      '<p class="note">Tap a student to switch between Present, Absent and Late. The office sees absences as soon as you submit.</p>',
    dock:
      '<div class="btns"><button class="bt" data-act="submitAtt">Submit attendance (' +
      (c.P + c.L) +
      '/' +
      STUDENTS_8B.length +
      ')</button></div>',
  };
};

V['teacher.homework'] = function () {
  return {
    title: 'Homework',
    body:
      '<button class="bt w" data-go="hwnew">' +
      ic('plus', 's') +
      'Assign homework</button>' +
      sec('Due soon') +
      card([
        row({
          t: 'Exercise 7.3, Q1–Q8',
          d: '8-B Mathematics, due Fri 27 Nov',
          end: '9/25<small>submitted</small>',
        }),
        row({
          t: 'Worksheet: Linear equations',
          d: '9-A Mathematics, due Sat 28 Nov',
          end: '14/40<small>submitted</small>',
        }),
        row({
          t: 'Chapter 5 revision test',
          d: '10-A Mathematics, due Mon 30 Nov',
          end: '0/42<small>submitted</small>',
        }),
      ]) +
      sec('Closed') +
      card([
        row({ t: 'Exercise 7.2', d: '8-B, closed 24 Nov', end: '22/25' }),
        row({ t: 'Exercise 7.1', d: '8-B, closed 20 Nov', end: '<span class="ok">25/25</span>' }),
      ]),
  };
};

V['hwnew'] = function () {
  return {
    title: 'Assign homework',
    body:
      '<div class="two">' +
      field(
        'Class',
        '<select class="in">' +
          [
            [1, 4],
            [5, 7],
            [8, 10],
            [11, 12],
          ]
            .map(function (r, li) {
              var o = '';
              for (var c = r[0]; c <= r[1]; c++)
                SEC(c).forEach(function (s) {
                  var v = c + '-' + s;
                  o += '<option' + (v === '8-B' ? ' selected' : '') + '>' + v + '</option>';
                });
              return '<optgroup label="' + LV[li][0] + ' (' + LV[li][1] + ')">' + o + '</optgroup>';
            })
            .join('') +
          '</select>',
      ) +
      field(
        'Subject',
        select(
          ['Mathematics'].concat(
            SUBJ.filter(function (s) {
              return s !== 'Mathematics';
            }),
          ),
        ),
      ) +
      '</div>' +
      field('Title', input('', 'e.g. Exercise 7.4, Q1–Q10')) +
      field('Instructions', textarea('', 'What should students do?')) +
      '<div class="two">' +
      field('Assigned on', input('2026-11-26', '', 'date')) +
      field('Submit by', input('2026-11-28', '', 'date')) +
      '</div>' +
      field('Attachment', fileBtn('Add worksheet'), true),
    dock: '<div class="btns"><button class="bt" data-act="toast:Homework assigned to 8-B|back">Assign to class</button></div>',
  };
};

var GROUPS = {
  '8-B': {
    t: '8-B Class group',
    d: '25 students, Mathematics + class teacher',
    m: [
      ['Aarav Bhoyar', 'Will we get extra time for Exercise 7.3?', '9:12 am'],
      ['Ishita Dhote', 'I have fever, I will be absent today.', '8:05 am'],
      ['You', 'Exercise 7.3 deadline is extended to Saturday.', '9:20 am'],
    ],
  },
  '9-A': {
    t: '9-A Class group',
    d: '40 students, Mathematics',
    m: [
      ['You', 'Worksheet on linear equations is due Saturday.', 'Yesterday'],
      ['Saanvi Raut', 'Should we write it in the classwork notebook?', 'Yesterday'],
    ],
  },
  '9-B': {
    t: '9-B Class group',
    d: 'Mathematics',
    m: [['You', 'Test on Chapter 4 next Wednesday.', '24 Nov']],
  },
  '10-A': {
    t: '10-A Class group',
    d: '42 students, Mathematics',
    m: [
      ['You', 'Chapter 5 revision test on Monday.', '25 Nov'],
      ['Om Meshram', 'Will it include word problems?', '25 Nov'],
    ],
  },
  staff: {
    t: 'All staff',
    d: 'Teaching and non-teaching staff',
    m: [
      ['Meera Kulkarni', 'Please cover 7-C in period 6 today.', 'Yesterday'],
      ['Kavita Joshi', 'Winter uniform from 1 Dec. Please inform your classes.', '20 Nov'],
      ['You', 'Noted.', '20 Nov'],
    ],
  },
  maths: {
    t: 'Mathematics department',
    d: 'Maths teachers, classes 6–10',
    m: [
      ['Swati Barapatre', 'Unit Test 3 papers to be submitted by 3 Dec.', '10:02 am'],
      ['You', '8-B and 10-A papers are ready.', '10:15 am'],
    ],
  },
};
function grpRow(k) {
  var g = GROUPS[k],
    l = g.m[g.m.length - 1];
  return row({
    ico: 'users',
    t: g.t,
    d: (l[0] === 'You' ? 'You' : l[0].split(' ')[0]) + ': ' + l[1],
    end: l[2],
    go: 'grp:' + k,
  });
}
V['teacher.msgs'] = function () {
  return {
    title: 'Messages',
    sub: 'Class and staff groups',
    body:
      (CGR.some(cgIn) ? sec('School groups') + card(CGR.filter(cgIn).map(cgRow)) : '') +
      sec('Class groups') +
      card(['8-B', '9-A', '9-B', '10-A'].map(grpRow)) +
      sec('Staff groups') +
      card(['staff', 'maths'].map(grpRow)),
  };
};
V['grp'] = function (k) {
  var g = GROUPS[k];
  return {
    title: g.t,
    sub: g.d,
    body: g.m
      .map(function (m) {
        var me = m[0] === 'You';
        return (
          '<div style="display:flex;justify-content:' +
          (me ? 'flex-end' : 'flex-start') +
          ';margin:0 0 10px"><div style="max-width:80%;padding:9px 12px;border-radius:14px;' +
          (me
            ? 'background:var(--ac);color:var(--on);border-bottom-right-radius:4px'
            : 'background:var(--card);border:1px solid var(--line);border-bottom-left-radius:4px') +
          '">' +
          (me
            ? ''
            : '<b style="display:block;font-size:12px;color:var(--ac);margin-bottom:2px">' +
              m[0] +
              '</b>') +
          '<div style="line-height:1.4">' +
          m[1] +
          '</div><small style="display:block;text-align:right;font-size:11px;opacity:.7;margin-top:3px">' +
          m[2] +
          '</small></div></div>'
        );
      })
      .join(''),
    dock:
      '<div class="btns">' +
      input('', 'Message ' + g.t) +
      '<button class="bt" style="flex:0 0 auto" data-act="toast:Message sent to ' +
      g.t +
      '">Send</button></div>',
  };
};

V['marks'] = function () {
  var s8 = STUDENTS_8B.slice(0, 10),
    done = s8.filter(function (_, i) {
      return S.mark[i];
    }).length;
  return {
    title: 'Marks entry',
    sub: 'Unit Test 3, 8-B Mathematics',
    body:
      '<div class="two">' +
      select(['Unit Test 3']) +
      select(
        TEACHER_DAY.filter(function (p) {
          return p.c !== 'Free' && p.s !== 'Substitution';
        })
          .map(function (p) {
            return p.c;
          })
          .filter(function (c, i, a) {
            return a.indexOf(c) === i;
          })
          .sort(function (a, b) {
            return parseInt(a) - parseInt(b) || (a < b ? -1 : 1);
          }),
      ) +
      '</div>' +
      '<div style="margin-top:10px">' +
      field(
        'Subject',
        select(
          ['Mathematics'].concat(
            SUBJ.filter(function (s) {
              return s !== 'Mathematics';
            }),
          ),
        ),
      ) +
      '</div>' +
      ms([
        ['50', 'Max marks'],
        ['17', 'Passing'],
        [done + '/25', 'Entered'],
      ]) +
      '<div class="card">' +
      s8
        .map(function (n, i) {
          return (
            '<div class="mrow" style="flex-wrap:wrap;row-gap:8px"><span class="faint" style="width:20px">' +
            String(i + 1).padStart(2, '0') +
            '</span><span class="rm">' +
            n +
            '</span><input class="mk-in" inputmode="numeric" maxlength="2" data-mark="' +
            i +
            '" value="' +
            (S.mark[i] || '') +
            '" placeholder="–" aria-label="Marks for ' +
            n +
            ' out of 50"><span style="font-size:15px;font-weight:600;color:var(--mut);white-space:nowrap">/ 50</span><input class="in" data-rem="' +
            i +
            '" value="' +
            esc((S.rem && S.rem[i]) || '') +
            '" placeholder="Remark (e.g. Good, needs practice)" aria-label="Remark for ' +
            n +
            '" style="flex:1 1 100%;margin-left:32px;height:36px;font-size:13px"></div>'
          );
        })
        .join('') +
      '</div>' +
      '<p class="note">Marks go to Principal or VP for approval before students can see them.</p>',
    dock: '<div class="btns"><button class="bt ol" data-act="toast:Draft saved">Save draft</button><button class="bt" data-act="toast:Sent for result approval|back">Submit marks</button></div>',
  };
};

V['tt'] = function () {
  return { title: 'My timetable', body: ttFrame('teacher') };
};
V['tt.old'] = function () {
  return {
    title: 'My timetable',
    sub: 'Thursday',
    body:
      '<div class="card">' +
      TEACHER_DAY.map(function (p) {
        return (
          '<div class="ttr"><span class="tm">' +
          p.t +
          '</span><div class="rm"><h3 style="font-size:14px;font-weight:600">' +
          (p.c === 'Free' ? 'Free period' : p.c + ', ' + p.s) +
          '</h3><p class="faint">' +
          (p.room || 'Staff room') +
          '</p></div></div>'
        );
      }).join('') +
      '</div>',
  };
};

V['classperf'] = function () {
  return {
    title: 'Student performance',
    sub: '8-B, Unit Test 2',
    body:
      ms([
        ['82%', 'Class average'],
        ['24', 'Passed'],
        ['1', 'Below 40%'],
      ]) +
      card(
        [
          ['Pari Zade', '474', 98],
          ['Aarav Bhoyar', '412', 94],
          ['Krish Nagpure', '301', 81],
          ['Ojas Shende', '188', 72],
        ].map(function (r) {
          return row({
            av: ini(r[0]),
            t: r[0],
            d: 'Attendance ' + r[2] + '%',
            end:
              '<span class="' +
              (+r[1] < 200 ? 'bad' : '') +
              '">' +
              r[1] +
              '</span><small>of 500</small>',
          });
        }),
      ),
  };
};

V['leave'] = function () {
  return {
    title: 'Leave',
    sub: '8 casual, 6 sick, 10 earned left',
    body:
      ms([
        ['8', 'Casual'],
        ['6', 'Sick'],
        ['10', 'Earned'],
      ]) +
      field('Leave type', select(['Casual leave', 'Sick leave', 'Earned leave'])) +
      '<div class="two">' +
      field('From', input('2026-12-01', '', 'date')) +
      field('To', input('2026-12-02', '', 'date')) +
      '</div>' +
      field('Reason', textarea('', 'Short reason for your approver')) +
      field('Supporting document', fileBtn('Medical certificate for sick leave'), true) +
      '<button class="bt w" data-act="toast:Leave request sent">Apply for leave</button>' +
      sec('History') +
      card([
        row({ t: 'Casual leave, 1–2 Dec', d: 'Applied 26 Nov', end: st('wait', 'Pending') }),
        row({ t: 'Sick leave, 3 Oct', d: 'Approved by Meera Kulkarni', end: st('ok', 'Approved') }),
      ]),
  };
};
V['staff.leave'] = V['leave'];

V['subreq'] = function () {
  return {
    title: 'Substitution request',
    body:
      field('Date', input('2026-12-01', '', 'date')) +
      '<label class="lbl">Periods to cover</label>' +
      '<div class="chips">' +
      ['P1 8-B', 'P2 9-A', 'P4 8-B', 'P5 10-A', 'P7 9-B']
        .map(function (c) {
          return '<button class="chip on" data-tgc>' + c + '</button>';
        })
        .join('') +
      '</div>' +
      field(
        'Substitute teacher',
        select([
          'Let Vice Principal assign',
          'Swati Barapatre, Science',
          'Anjali Patil, English',
          'Amol Bisen, Social Science',
          'Pooja Bhende, Hindi',
          'Meera Kulkarni',
        ]),
      ) +
      field('Reason', textarea('On casual leave, request APR-2611-0381')) +
      sec('My requests') +
      card([
        row({
          t: '1 Dec, periods 1, 2, 4, 5, 7',
          d: 'Casual leave. Substitute: not assigned yet',
          end: st('wait', 'Pending'),
        }),
        row({
          t: '19 Nov, periods 3, 6',
          d: 'Staff training. Substitute: Swati Barapatre',
          end: st('ok', 'Approved'),
        }),
        row({
          t: '12 Nov, period 2',
          d: 'Parent meeting. Substitute: Anjali Patil',
          end: st('ok', 'Approved'),
        }),
        row({
          t: '5 Nov, periods 1–7',
          d: 'Full day leave. Rejected: exam week, no cover available',
          end: st('no', 'Rejected'),
        }),
      ]),
    dock: '<div class="btns"><button class="bt" data-act="toast:Request sent to Vice Principal|back">Send to Vice Principal</button></div>',
  };
};

/* ---- Non-teaching ---- */
V['staff.home'] = function () {
  var ci = S.checkedIn;
  return {
    greet: true,
    title: 'Good morning, Prakash',
    sub: SCHOOL.date,
    body:
      '<div class="card pad" style="text-align:center;border-left:3px solid var(--ac)"><p class="faint">' +
      (ci ? 'Checked in at' : 'You have not checked in yet') +
      '</p><div class="clock">' +
      (ci || '—') +
      '</div><p class="faint">' +
      (ci ? 'Manual entry, waiting for office approval' : 'Shift 7:45 am to 3:45 pm') +
      '</p>' +
      (ci
        ? S.checkedOut
          ? '<p style="margin-top:8px"><b>Checked out at ' + S.checkedOut + '</b></p>'
          : '<div class="btns"><button class="bt ol" data-act="checkout">Check out now</button></div>'
        : '<div class="btns"><button class="bt" data-act="checkin">Check in now</button></div>') +
      '</div>' +
      sec('This month', 'Details', 'satt') +
      ms([
        ['21', 'Present'],
        ['1', 'Late'],
        ['0', 'Absent'],
      ]) +
      sec('Today’s tasks', 'All', 'tab:tasks') +
      card([
        row({
          ico: 'list',
          t: 'Prepare Chemistry lab for 10-A',
          d: 'Period 3, titration setup. From Swati Barapatre.',
          end: '<span class="bad">High</span>',
          go: 'task:TSK-1192',
        }),
        row({
          ico: 'list',
          t: 'Glassware stock count',
          d: 'Due Fri 27 Nov',
          end: '<span class="mut">Normal</span>',
          go: 'task:TSK-1188',
        }),
      ]) +
      sk([
        ['tab:assets', 'Assets', 'box'],
        ['tab:leave', 'Leave', 'clock'],
        ['smsgs', 'Messages', 'msg'],
        ['profile', 'Profile', 'users'],
      ]),
  };
};

var TASKS = [
  {
    id: 'TSK-1192',
    t: 'Prepare Chemistry lab for 10-A',
    ds: 'Set up titration apparatus for 21 students: burettes, pipettes, conical flasks and phenolphthalein. Lab must be ready before period 3.',
    by: 'Swati Barapatre, Science teacher',
    on: '25 Nov 2026',
    dl: '26 Nov 2026, 9:40 am',
    p: 'High',
    s: 'Not started',
  },
  {
    id: 'TSK-1188',
    t: 'Glassware stock count',
    ds: 'Count all beakers, test tubes and flasks in Chemistry lab. Note broken items in the stock register.',
    by: 'Meera Kulkarni, Vice Principal',
    on: '23 Nov 2026',
    dl: '27 Nov 2026',
    p: 'Normal',
    s: 'In progress',
  },
  {
    id: 'TSK-1171',
    t: 'Return microscope to supplier',
    ds: 'Pack faulty microscope AST-SCI-0045 with its invoice and hand it to the supplier for repair.',
    by: 'Office',
    on: '20 Nov 2026',
    dl: '30 Nov 2026',
    p: 'Low',
    s: 'Not started',
  },
  {
    id: 'TSK-1160',
    t: 'Chemistry lab stock check',
    ds: 'Check chemical stock and list items below minimum quantity.',
    by: 'Swati Barapatre, Science teacher',
    on: '18 Nov 2026',
    dl: '22 Nov 2026',
    p: 'Normal',
    s: 'Done',
  },
  {
    id: 'TSK-1154',
    t: 'Set up Physics practical, 12-Science',
    ds: 'Arrange Ohm’s law kits and multimeters for the 12-Science practical.',
    by: 'Nitin Raut, Physics teacher',
    on: '17 Nov 2026',
    dl: '20 Nov 2026',
    p: 'High',
    s: 'Done',
  },
];
function tskF(id) {
  return TASKS.find(function (x) {
    return x.id === id;
  });
}
function tskSt(s) {
  return st(s === 'Done' ? 'ok' : s === 'In progress' ? 'info' : '', s);
}
function tskP(p) {
  return (
    '<span class="' + (p === 'High' ? 'bad' : 'mut') + '">' + p + '</span><small>priority</small>'
  );
}
function tskRow(x) {
  return row({
    t: x.t,
    d: x.id + '. Due ' + x.dl + '. From ' + x.by.split(',')[0] + '.',
    end: x.s === 'Done' ? tskSt(x.s) : tskP(x.p) + '<br>' + tskSt(x.s),
    go: 'task:' + x.id,
  });
}
V['staff.tasks'] = function () {
  var f = S.taskF,
    op = TASKS.filter(function (x) {
      return x.s !== 'Done';
    }),
    dn = TASKS.filter(function (x) {
      return x.s === 'Done';
    });
  return {
    title: 'Tasks',
    body:
      tabsH(
        [
          ['open', 'Open (' + op.length + ')'],
          ['done', 'Done (' + dn.length + ')'],
        ],
        f,
        'tf',
      ) +
      ((f === 'open' ? op : dn).length
        ? card((f === 'open' ? op : dn).map(tskRow))
        : '<div class="empty">No tasks here.</div>'),
  };
};
V['task'] = function (id) {
  var x = tskF(id);
  return {
    title: x.id,
    sub: x.t,
    body:
      '<div class="card pad" style="margin-bottom:12px"><h3 style="font-size:16px;margin:0 0 6px">' +
      x.t +
      '</h3><p style="line-height:1.5;margin:0">' +
      x.ds +
      '</p></div>' +
      kv({
        'Task ID': x.id,
        'Assigned by': x.by,
        'Assigned date': x.on,
        Deadline: x.dl,
        Priority: x.p,
        Status: x.s,
      }),
    dock:
      x.s === 'Done'
        ? ''
        : '<div class="btns">' +
          (x.s === 'Not started'
            ? '<button class="bt ol" data-act="tsk:' + x.id + ':In progress">Start task</button>'
            : '') +
          '<button class="bt" data-act="tsk:' +
          x.id +
          ':Done">Mark as done</button></div>',
  };
};

var ASSETS = [
  {
    id: 'AST-SCI-0041',
    n: 'Compound microscope',
    cat: 'Lab equipment',
    q: '12',
    dep: 'Science (Biology lab)',
    emp: 'Swati Barapatre',
    pd: '14 Jun 2022',
    c: ['ok', 'Good'],
    s: 'In use',
  },
  {
    id: 'AST-SCI-0107',
    n: 'Burette, 50 ml',
    cat: 'Glassware',
    q: '30 (4 broken)',
    dep: 'Science (Chemistry lab)',
    emp: 'Prakash Wagh',
    pd: '3 Jul 2024',
    c: ['wait', 'Partly damaged'],
    s: 'In use',
  },
  {
    id: 'AST-SCI-0019',
    n: 'Digital balance',
    cat: 'Lab equipment',
    q: '2',
    dep: 'Science (Chemistry lab)',
    emp: 'Prakash Wagh (you)',
    pd: '22 Aug 2021',
    c: ['ok', 'Good'],
    s: 'In use',
  },
  {
    id: 'AST-SCI-0045',
    n: 'Microscope',
    cat: 'Lab equipment',
    q: '1',
    dep: 'Science (Biology lab)',
    emp: 'Prakash Wagh (you)',
    pd: '10 Jan 2019',
    c: ['no', 'Faulty'],
    s: 'Sent for repair',
  },
];
V['staff.assets'] = function () {
  return {
    title: 'Assets',
    sub: 'Science department',
    body:
      ms([
        ['148', 'Items'],
        ['5', 'Need repair'],
        ['2', 'Assigned to you'],
      ]) +
      input('', 'Search by asset ID or name') +
      card(
        ASSETS.map(function (a) {
          return row({
            t: a.n,
            d: a.id + ', ' + a.cat + ', qty ' + a.q + '<br>' + a.s + ', ' + a.emp,
            end: st(a.c[0], a.c[1]),
            go: 'asset:' + a.id,
          });
        }),
      ) +
      '<button class="bt ol w" data-go="dmg">' +
      ic('plus', 's') +
      'Report damage</button>',
  };
};
V['dmg'] = function () {
  return {
    title: 'Report damage',
    sub: 'Science department',
    body:
      field(
        'Asset',
        select(
          ASSETS.map(function (a) {
            return a.id + ', ' + a.n;
          }),
        ),
      ) +
      '<div class="two">' +
      field('Quantity damaged', input('1', '', 'number')) +
      field('Condition', select(['Partly damaged', 'Faulty', 'Broken', 'Missing'])) +
      '</div>' +
      field('Date noticed', input('2026-11-26', '', 'date')) +
      field('What happened', textarea('', 'e.g. Lens cracked during practical')) +
      field('Photo', fileBtn('Add photo'), true),
    dock: '<div class="btns"><button class="bt" data-act="toast:Damage reported to office|back">Submit report</button></div>',
  };
};
V['asset'] = function (id) {
  var a = ASSETS.find(function (x) {
    return x.id === id;
  });
  return {
    title: a.n,
    sub: a.id,
    body: kv({
      'Asset ID': a.id,
      'Asset name': a.n,
      Category: a.cat,
      Quantity: a.q,
      'Assigned department': a.dep,
      'Assigned employee': a.emp,
      'Purchase date': a.pd,
      Condition: st(a.c[0], a.c[1]),
      Status: a.s,
    }),
  };
};

V['satt'] = function () {
  var ci = S.checkedIn;
  var L = [
    [
      '26 Nov 2026',
      ci || '—',
      S.checkedOut || '—',
      ci ? ['wait', 'Pending'] : ['no', 'Not marked'],
      ci ? 'Manual (app)' : '—',
    ],
    ['25 Nov 2026', '7:41 am', '3:52 pm', ['ok', 'Present'], 'Biometric'],
    ['24 Nov 2026', '8:06 am', '3:48 pm', ['wait', 'Late'], 'Biometric'],
    ['23 Nov 2026', '7:39 am', '3:46 pm', ['ok', 'Present'], 'Biometric'],
    ['21 Nov 2026', '7:44 am', '1:00 pm', ['info', 'Half day'], 'Manual (office)'],
    ['20 Nov 2026', '7:42 am', '3:50 pm', ['ok', 'Present'], 'Biometric'],
  ];
  return {
    title: 'My attendance',
    sub: 'November 2026',
    body:
      kv({ 'Employee ID': 'EMP-NT-0233', Name: 'Prakash Wagh', Shift: '7:45 am to 3:45 pm' }) +
      ms([
        ['21', 'Present'],
        ['1', 'Late'],
        ['0', 'Absent'],
      ]) +
      sec('Daily record') +
      L.map(function (r) {
        return (
          '<div class="card pad" style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>' +
          r[0] +
          '</b>' +
          st(r[3][0], r[3][1]) +
          '</div>' +
          '<div class="kv"><span>Check-in</span><b>' +
          r[1] +
          '</b></div><div class="kv"><span>Check-out</span><b>' +
          r[2] +
          '</b></div><div class="kv"><span>Source</span><b>' +
          r[4] +
          '</b></div></div>'
        );
      }).join(''),
  };
};
V['profile'] = function () {
  return {
    title: 'My profile',
    body: kv({
      'Employee ID': 'EMP-NT-0233',
      Name: 'Prakash Wagh',
      Designation: 'Lab assistant',
      Department: 'Science',
      Mobile: '+91 97660 32118',
      Email: 'prakash.wagh@vidyanjali.edu.in',
      Joined: '12 Jul 2018',
    }),
  };
};
var SMSG = {
  sb: {
    w: 'Swati Barapatre',
    r: 'Science teacher',
    m: [
      [
        'Swati Barapatre',
        'Prakash Wagh',
        'Please keep 12 burettes ready for period 3.',
        '26 Nov 2026, 8:02 am',
        'titration_setup.pdf',
      ],
      [
        'Prakash Wagh',
        'Swati Barapatre',
        'Okay ma’am, will be ready by 9:30 am.',
        '26 Nov 2026, 8:10 am',
        '',
      ],
    ],
  },
  of: {
    w: 'Office',
    r: 'Administration',
    m: [
      [
        'Office',
        'Prakash Wagh',
        'Supplier pickup for microscope on 30 Nov. Keep the invoice ready.',
        '25 Nov 2026, 3:15 pm',
        'invoice_AST-SCI-0045.pdf',
      ],
      ['Prakash Wagh', 'Office', 'Noted. Microscope is packed.', '25 Nov 2026, 3:40 pm', ''],
    ],
  },
  mk: {
    w: 'Meera Kulkarni',
    r: 'Vice Principal',
    m: [
      [
        'Meera Kulkarni',
        'All non-teaching staff',
        'Staff meeting on Saturday 28 Nov at 2 pm in the conference room.',
        '24 Nov 2026, 11:00 am',
        'meeting_agenda.pdf',
      ],
    ],
  },
};
function smLast(k) {
  var c = SMSG[k],
    l = c.m[c.m.length - 1];
  return l;
}
V['smsgs'] = function () {
  return {
    title: 'Messages',
    sub: 'Internal only',
    body:
      '<button class="bt w" data-go="smnew">' +
      ic('plus', 's') +
      'New message</button>' +
      (CGR.some(cgIn) ? sec('School groups') + card(CGR.filter(cgIn).map(cgRow)) : '') +
      sec('Conversations') +
      card(
        Object.keys(SMSG).map(function (k) {
          var c = SMSG[k],
            l = smLast(k);
          return row({
            av: ini(c.w),
            t: c.w,
            d: (l[0] === 'Prakash Wagh' ? 'You: ' : '') + l[2] + (l[4] ? ' 📎' : ''),
            end:
              l[3].split(', ')[1] +
              '<small>' +
              l[3].split(', ')[0].replace(' 2026', '') +
              '</small>',
            go: 'smchat:' + k,
          });
        }),
      ),
  };
};
V['smchat'] = function (k) {
  var c = SMSG[k];
  return {
    title: c.w,
    sub: c.r,
    body: c.m
      .map(function (m) {
        var me = m[0] === 'Prakash Wagh';
        return (
          '<div class="card pad" style="margin-bottom:10px' +
          (me ? ';border-left:3px solid var(--ac)' : '') +
          '">' +
          '<div class="kv"><span>From</span><b>' +
          (me ? 'You (Prakash Wagh)' : m[0]) +
          '</b></div><div class="kv"><span>To</span><b>' +
          (m[1] === 'Prakash Wagh' ? 'You' : m[1]) +
          '</b></div>' +
          '<p style="line-height:1.5;margin:8px 0">' +
          m[2] +
          '</p>' +
          (m[4]
            ? '<div style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;margin-bottom:6px">' +
              ic('doc', 's') +
              m[4] +
              '</div>'
            : '') +
          '<p class="faint" style="font-size:12px;margin:0">' +
          m[3] +
          '</p></div>'
        );
      })
      .join(''),
    dock: '<div class="btns"><button class="bt" data-go="smnew">Reply</button></div>',
  };
};
V['smnew'] = function () {
  return {
    title: 'New message',
    sub: 'Internal only',
    body:
      field('From', input('Prakash Wagh, Lab assistant').replace('>', ' readonly>')) +
      field(
        'To',
        select([
          'Office',
          'Swati Barapatre, Science teacher',
          'Meera Kulkarni, Vice Principal',
          'Kavita Joshi, Admin',
          'All non-teaching staff',
          'Science department',
        ]),
      ) +
      field('Message', textarea('', 'Type your message')) +
      field('Attachment', fileBtn('Add file'), true) +
      field(
        'Date/time',
        input(
          '26 Nov 2026, ' +
            new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
        ).replace('>', ' readonly>'),
      ),
    dock: '<div class="btns"><button class="bt" data-act="toast:Message sent|back">Send</button></div>',
  };
};

/* ---- More ---- */
function schemeCard() {
  return (
    '<div class="card">' +
    Object.keys(SCH)
      .map(function (k) {
        var s = SCH[k];
        return (
          '<button class="row" data-sch="' +
          k +
          '"><span class="sw">' +
          s.sw
            .map(function (c) {
              return '<i style="background:' + c + '"></i>';
            })
            .join('') +
          '</span><div class="rm"><h3>' +
          s.n +
          '</h3></div><span class="rt ok">' +
          (SCHN === k ? 'Active' : '') +
          '</span></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
V['more'] = function () {
  var r = ROLES[S.role];
  return {
    title: 'Profile',
    body:
      '<div class="card pad" style="display:flex;align-items:center;gap:14px">' +
      avatar(S.role, 60) +
      '<div><h3 style="font-size:17px;font-weight:600">' +
      r.person +
      '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">' +
      r.name +
      ', ' +
      SCHOOL.name +
      '</p></div></div>' +
      MORE[S.role]
        .map(function (g) {
          return (
            (g[0] ? sec(g[0]) : '<div style="height:14px"></div>') +
            card(
              g[1].map(function (x) {
                return row({ ico: x[2], t: x[1], d: x[3], go: x[0] });
              }),
            )
          );
        })
        .join('') +
      (S.role === 'admin'
        ? ''
        : sec('Settings') +
          '<div class="card"><div class="row"><div class="rm"><h3>Push notifications</h3></div><button class="tg on" data-tg aria-label="Push notifications"></button></div><div class="row"><div class="rm"><h3>Dark mode</h3></div><button class="tg' +
          (document.documentElement.dataset.theme === 'dark' ? ' on' : '') +
          '" data-act="dark" aria-label="Dark mode"></button></div></div>') +
      '<div class="btns"><button class="bt dg" data-act="signout">' +
      ic('out', 's') +
      'Log out</button></div>',
  };
};
/* vector-art avatar: female = long hair, male = short hair, male teacher = moustache */
function avatar(role, sz) {
  var r = ROLES[role] || {},
    f = (r.g || 'M') === 'F',
    mo = !f && role === 'teacher',
    skin = '#F2C4A0',
    hair = f ? '#4A2E22' : '#2B2724',
    shirt =
      {
        principal: '#8A2D43',
        vp: '#4B3FA0',
        admin: '#1E6B6B',
        teacher: '#1F3A5F',
        staff: '#9A6A1C',
      }[role] || '#1F3A5F';
  return (
    '<span class="avt" style="width:' +
    sz +
    'px;height:' +
    sz +
    'px" aria-hidden="true"><svg viewBox="0 0 64 64" width="' +
    sz +
    '" height="' +
    sz +
    '">' +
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
      : '<path d="M20.5 29c-1-10 4-15.5 11.5-15.5S44.5 19 43.5 29c-1-4-2-6-3.5-7-3 2-10 2-16 0-1.5 1-2.5 3-3.5 7z" fill="' +
        hair +
        '"/>') +
    '<circle cx="27.5" cy="31" r="1.4" fill="#2B2724"/><circle cx="36.5" cy="31" r="1.4" fill="#2B2724"/>' +
    (mo
      ? '<path d="M25.5 37.2c2.2-1.8 4.6-1.6 6.5 0 1.9-1.6 4.3-1.8 6.5 0-1.8 2-4.6 2-6.5.6-1.9 1.4-4.7 1.4-6.5-.6z" fill="' +
        hair +
        '"/>'
      : '') +
    '<path d="M28.5 38.6c2 1.6 5 1.6 7 0" stroke="#B5603F" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    (f
      ? '<path d="M23 28.5c1.4-1 3-1.2 4.6-.6M36.4 27.9c1.6-.6 3.2-.4 4.6.6" stroke="' +
        hair +
        '" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
      : '<path d="M23.5 27.6c1.4-.8 3.2-1 4.8-.4M35.7 27.2c1.6-.6 3.4-.4 4.8.4" stroke="' +
        hair +
        '" stroke-width="1.6" fill="none" stroke-linecap="round"/>') +
    '</svg></span>'
  );
}

/* ============ render ============ */
function curKey() {
  var t = S.stack[S.stack.length - 1];
  if (t) return t;
  return V[S.role + '.' + S.tab] ? S.role + '.' + S.tab : S.tab;
}
function render(keep) {
  var app = $('#app');
  if (!S.role) {
    renderAuth(keep);
    return;
  }
  var key = curKey(),
    parts = key.split(':'),
    fn = V[parts[0]] || V[S.role + '.' + parts[0]],
    v = fn(parts.slice(1).join(':')),
    r = ROLES[S.role];
  var y = keep && $('#main') ? $('#main').scrollTop : 0,
    inStack = S.stack.length > 0,
    canBack = inStack || S.tab !== r.tabs[0][0];
  var ti = r.tabs.findIndex(function (t) {
    return t[0] === S.tab;
  });
  app.style.setProperty('--ac', 'var(' + TAB_AC[ti < 0 ? 0 : ti] + ')');
  var pc = pending().length;
  app.innerHTML =
    '<header class="hd">' +
    (canBack
      ? '<button class="ib" data-act="back" aria-label="Back">' + ic('back') + '</button>'
      : '<div class="mono">' + SCHOOL.mono + '</div>') +
    '<div class="ttl"><h1>' +
    (inStack ? v.title : SCHOOL.name) +
    '</h1><p>' +
    (inStack ? v.sub || SCHOOL.name : r.console) +
    '</p></div>' +
    '<button class="ib" data-act="notif" aria-label="Notifications">' +
    ic('bell') +
    (nUnread() ? '<span class="dt"></span>' : '') +
    '</button>' +
    '</header>' +
    '<main id="main">' +
    (inStack
      ? ''
      : v.greet
        ? '<h1 class="gt">' + v.title + '</h1><p class="gs">' + v.sub + '</p>'
        : '<div class="pt">' +
          v.title +
          '</div>' +
          (v.sub ? '<p class="gs">' + v.sub + '</p>' : '')) +
    v.body +
    '</main>' +
    (v.dock ? '<div class="dock">' + v.dock + '</div>' : '') +
    (inStack
      ? ''
      : '<nav style="grid-template-columns:repeat(' +
        r.tabs.length +
        ',1fr)">' +
        r.tabs
          .map(function (t, i) {
            return (
              '<button data-tab="' +
              t[0] +
              '" class="' +
              (S.tab === t[0] ? 'on' : '') +
              '">' +
              (t[2] === 'avatar' ? avatar(S.role, 24) : ic(t[2])) +
              t[1] +
              (t[0] === 'approvals' && pc ? '<span class="nb">' + pc + '</span>' : '') +
              '</button>'
            );
          })
          .join('') +
        '</nav>') +
    '<div class="toast" id="toast" role="status"></div><div class="bk" id="bk" hidden><div class="sh" id="sh" role="dialog" aria-modal="true"></div></div>';
  $('#main').scrollTop = y;
  var now = app.querySelector('.per.now');
  if (now) now.parentElement.scrollLeft = now.offsetLeft - 16;
}
/* ============ Brand Campus: sign-in and onboarding (front end only, dummy data) ============ */
P.tchr =
  '<circle cx="12" cy="6.5" r="3.5"/><path d="M4.5 21v-1.5A5.5 5.5 0 0 1 10 14h4a5.5 5.5 0 0 1 5.5 5.5V21"/><path d="M12 14l-1.2 2.2L12 21l1.2-4.8z"/>';
P.bill =
  '<path d="M5 2.5h14v19l-2.3-1.6-2.4 1.6-2.3-1.6-2.3 1.6-2.4-1.6L5 21.5z"/><path d="M9 7h6M9 10h6M11.5 7c1.8 0 2.8.9 2.8 2.3S13 12 11 12h-1.5l4 4.5"/>';
P.eye = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
P.eyeoff =
  '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>';
P.school =
  '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/><path d="M12 5V2l3 1.5L12 5"/>';
P.pin =
  '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>';
P.tick = '<path d="M20 6L9 17l-5-5"/>';
P.x = '<path d="M18 6L6 18M6 6l12 12"/>';
P.trash = '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>';
P.phone = '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>';

var BRAND = { name: 'Brand Campus', mono: 'BC' };

/* State > District > City > Town > Taluka > [Villages] (dummy) */
var LOC = {
  Maharashtra: {
    Nagpur: {
      Nagpur: {
        Hingna: {
          Hingna: ['Wanadongri', 'Nildoh', 'Raipur'],
          'Nagpur Rural': ['Dongargaon', 'Gumgaon'],
        },
        Kamptee: { Kamptee: ['Bhilgaon', 'Kadholi', 'Lihigaon'] },
      },
      Umred: {
        Umred: { Umred: ['Bela', 'Makardhokda'] },
        Bhiwapur: { Bhiwapur: ['Nand', 'Jawali'] },
      },
    },
    Pune: {
      Pune: {
        Wagholi: { Haveli: ['Lonikand', 'Kesnand'] },
        Pirangut: { Mulshi: ['Paud', 'Bhugaon'] },
      },
      Baramati: { Baramati: { Baramati: ['Malegaon', 'Supe'] } },
    },
    Amravati: {
      Amravati: {
        Badnera: { Amravati: ['Anjangaon Bari', 'Wadali'] },
        'Chandur Railway': { 'Chandur Railway': ['Ghuikhed', 'Palaskhed'] },
      },
    },
  },
  'Madhya Pradesh': {
    Bhopal: {
      Bhopal: {
        Berasia: { Berasia: ['Nazirabad', 'Gunga'] },
        Kolar: { Huzur: ['Bilkhiriya', 'Kerwa'] },
      },
    },
    Indore: {
      Indore: {
        Mhow: { Mhow: ['Manpur', 'Simrol'] },
        Sanwer: { Sanwer: ['Kshipra', 'Dharawara'] },
      },
    },
  },
  Karnataka: {
    Belagavi: {
      Belagavi: {
        Khanapur: { Khanapur: ['Nandgad', 'Jamboti'] },
        Sankeshwar: { Hukkeri: ['Yamakanmardi', 'Nidasoshi'] },
      },
    },
    Mysuru: { Mysuru: { Nanjangud: { Nanjangud: ['Hullahalli', 'Debur'] } } },
  },
};
var LK = ['state', 'district', 'city', 'town', 'taluka', 'village'],
  LN_ = ['State', 'District', 'City', 'Town', 'Taluka', 'Village'];
var A_ROLES = [
  ['principal', 'Principal', 'PR', 'Register your school and manage it'],
  ['vp', 'Vice Principal', 'VP', 'Sign in with the username from your Principal'],
  ['admin', 'Admin', 'AD', 'Sign in with the username from your Principal'],
  ['staff', 'Non-Teaching Staff', 'NT', 'Sign in with the username from your school admin'],
  ['teacher', 'Teaching Staff', 'TS', 'Sign in with the username from your school admin'],
];
var A_DEMO = {
  vp: 'sch0001vp101001',
  admin: 'sch0001a0111',
  teacher: 'sch0001t0201',
  staff: 'sch0001s0301',
};
var A_STEPS = [
  'Mobile number',
  'Verify OTP',
  'Your details',
  'School location',
  'Select school',
  'Add your school',
];
var A_OTP = '123456';

var A = {
  scr: 'welcome',
  role: null,
  phone: '',
  otp: '',
  name: '',
  dob: '',
  gender: '',
  loc: { state: '', district: '', city: '', town: '', taluka: '', village: '' },
  school: null,
  newSchool: null,
  submitted: '',
  err: {},
  user: '',
  sname: '',
  addr: '',
  pin: '',
  rs: 30,
  busy: false,
  forgotSent: false,
  schq: '',
};

function aRoleName(k) {
  var r = A_ROLES.find(function (x) {
    return x[0] === k;
  });
  return r ? r[1] : '';
}
function aPhone(p) {
  return '+91 ' + p.slice(0, 5) + ' ' + p.slice(5);
}
function aToday() {
  return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}
function aIso(d) {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
function locOpts(i) {
  var n = LOC;
  for (var j = 0; j < i; j++) {
    var v = A.loc[LK[j]];
    if (!v || !n || Array.isArray(n)) return [];
    n = n[v];
  }
  return !n ? [] : Array.isArray(n) ? n : Object.keys(n);
}
function locLine() {
  return LK.map(function (k) {
    return A.loc[k];
  })
    .filter(Boolean)
    .filter(function (v, i, a) {
      return a.indexOf(v) === i;
    })
    .reverse()
    .join(', ');
}
function aHash(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
function schoolsFor() {
  var place = A.loc.village || A.loc.town,
    h = aHash(
      LK.map(function (k) {
        return A.loc[k];
      }).join('|'),
    ),
    T = [
      'Zilla Parishad High School',
      'Saraswati Vidya Mandir',
      'Government Model School',
      'Vidyanjali Public School',
      'St. Xavier’s Convent School',
      'Adarsh Vidyalaya',
      'Sant Gadge Baba Vidyalaya',
      'Jawahar Navodaya Vidyalaya',
    ],
    B = ['State Board', 'CBSE', 'State Board', 'ICSE'],
    n = 3 + (h % 3),
    out = [];
  for (var i = 0; i < n; i++) {
    var k = (h + i * 3) % T.length;
    while (
      out.some(function (o) {
        return o.base === T[k];
      })
    )
      k = (k + 1) % T.length;
    var t = T[k];
    out.push({
      base: t,
      n: t + ', ' + place,
      b: B[(h + i) % B.length],
      u: '27' + String(1000000000 + ((h * (i + 7)) % 8999999999)).slice(0, 9),
    });
  }
  return out;
}

/* small builders */
function aErr(k) {
  return A.err[k] ? '<p class="ferr" id="e-' + k + '" role="alert">' + A.err[k] + '</p>' : '';
}
function aAria(k) {
  return A.err[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : '';
}
function aField(l, k, inner, opt) {
  return (
    '<div class="fd"><label class="lbl" for="f-' +
    k +
    '">' +
    l +
    (opt ? ' <em>(optional)</em>' : '') +
    '</label>' +
    inner +
    aErr(k) +
    '</div>'
  );
}
function aIn(k, v, ph, type, extra) {
  return (
    '<input class="in' +
    (A.err[k] ? ' err' : '') +
    '" id="f-' +
    k +
    '" data-k="' +
    k +
    '" type="' +
    (type || 'text') +
    '" value="' +
    esc(v || '') +
    '" placeholder="' +
    esc(ph || '') +
    '"' +
    aAria(k) +
    (extra || '') +
    '>'
  );
}
function aHead(h, p) {
  return '<h1 class="gt">' + h + '</h1>' + (p ? '<p class="gs">' + p + '</p>' : '');
}
function aProg(n) {
  return (
    '<div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="6" aria-valuenow="' +
    n +
    '" aria-label="Registration progress"><div class="pbar">' +
    A_STEPS.map(function (_, i) {
      return '<i class="' + (i < n ? 'on' : '') + '"></i>';
    }).join('') +
    '</div><p>Step ' +
    n +
    ' of 6 · ' +
    A_STEPS[n - 1] +
    '</p></div>'
  );
}
function aBtn(label, act, cls) {
  return (
    '<button class="bt' +
    (cls ? ' ' + cls : '') +
    '" data-aact="' +
    act +
    '"' +
    (A.busy && !cls ? ' disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
function rsHtml() {
  return A.rs > 0
    ? 'Resend OTP in 0:' + String(A.rs).padStart(2, '0')
    : 'Didn’t get the code? <button class="lk" data-aact="resend">Resend OTP</button>';
}

/* screens */
var AS = {};
AS.welcome = function () {
  return {
    full:
      '<section class="wel" aria-label="Welcome"><div class="wtop"><div class="mono wm">' +
      BRAND.mono +
      '</div><h1>' +
      BRAND.name +
      '</h1><p>One app for your whole school. Attendance, approvals, notices and records, for principals, staff and administrators.</p>' +
      '<ul class="wfe">' +
      [
        ['chk', 'Approvals and attendance in one place'],
        ['users', 'Separate access for every role'],
        ['shield', 'Every school is verified before it goes live'],
      ]
        .map(function (f) {
          return '<li>' + ic(f[0], 's') + f[1] + '</li>';
        })
        .join('') +
      '</ul></div>' +
      '<div class="wft"><button class="bt" data-ago="role">Get Started</button><p>Principals register their school. Everyone else signs in with the username their school gave them.</p></div></section>',
  };
};

AS.role = function () {
  return {
    back: 'welcome',
    title: 'Select your role',
    sub: BRAND.name,
    body:
      aHead('Who is signing in?', 'Choose your role at the school.') +
      '<div class="card" role="list">' +
      A_ROLES.map(function (r) {
        return (
          '<button class="row" role="listitem" data-arole="' +
          r[0] +
          '"><span class="ava">' +
          r[2] +
          '</span><div class="rm"><h3>' +
          r[1] +
          '</h3><p>' +
          r[3] +
          '</p></div><span class="ch">' +
          ic('ch', 's') +
          '</span></button>'
        );
      }).join('') +
      '</div>',
  };
};

function aProto() {
  return (
    '<button class="bt ol" style="width:100%" data-aact="proto">' +
    ic('chk', 's') +
    'Login for prototype</button>'
  );
}
AS['p-phone'] = function () {
  return {
    back: 'role',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 1,
    body:
      aHead('Enter your mobile number', 'We’ll send a 6-digit code by SMS to verify it.') +
      aField(
        'Mobile number',
        'phone',
        '<div class="ph"><span class="cc" aria-label="Country code India">+91</span>' +
          aIn(
            'phone',
            A.phone,
            '10-digit mobile number',
            'tel',
            ' inputmode="numeric" maxlength="10" autocomplete="tel-national"',
          ) +
          '</div>',
      ) +
      '<p class="note">Use the number you want to sign in with. It becomes your principal login.</p>',
    dock: aBtn('Continue', 'next'),
    foot: aProto(),
  };
};

AS['p-otp'] = function () {
  return {
    back: 'p-phone',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 2,
    body:
      aHead(
        'Verify your number',
        'Enter the 6-digit code sent to <b>' +
          aPhone(A.phone) +
          '</b>. <button class="lk" data-ago="p-phone">Change</button>',
      ) +
      '<label class="lbl" for="otp0">OTP</label><div class="otp' +
      (A.err.otp ? ' err' : '') +
      '" role="group" aria-label="6-digit OTP">' +
      [0, 1, 2, 3, 4, 5]
        .map(function (i) {
          return (
            '<input id="otp' +
            i +
            '" maxlength="1" inputmode="numeric" autocomplete="' +
            (i ? 'off' : 'one-time-code') +
            '" value="' +
            (A.otp[i] || '') +
            '" aria-label="Digit ' +
            (i + 1) +
            '"' +
            aAria('otp') +
            '>'
          );
        })
        .join('') +
      '</div>' +
      aErr('otp') +
      '<p class="rs" id="rs" aria-live="polite">' +
      rsHtml() +
      '</p>' +
      '<div class="flag info">' +
      ic('info', 's') +
      '<div>Prototype: no SMS is sent. Use <b>' +
      A_OTP +
      '</b>.</div></div>',
    dock: aBtn(A.busy ? 'Verifying…' : 'Verify', 'next'),
  };
};

AS['p-details'] = function () {
  var mx = new Date();
  mx.setFullYear(mx.getFullYear() - 21);
  return {
    back: 'p-otp',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 3,
    body:
      aHead('Your details', 'As they appear on your official ID.') +
      aField(
        'Full name',
        'name',
        aIn('name', A.name, 'e.g. Dr. Sunita Mahajan', 'text', ' autocomplete="name"'),
      ) +
      aField(
        'Date of birth',
        'dob',
        aIn('dob', A.dob, '', 'date', ' min="1940-01-01" max="' + aIso(mx) + '"'),
      ) +
      '<div class="fd"><span class="lbl" id="l-gender">Gender</span><div class="chips wrap" role="radiogroup" aria-labelledby="l-gender"' +
      aAria('gender') +
      '>' +
      ['Male', 'Female', 'Other', 'Prefer not to say']
        .map(function (g) {
          return (
            '<button class="chip' +
            (A.gender === g ? ' on' : '') +
            '" role="radio" aria-checked="' +
            (A.gender === g) +
            '" data-agender="' +
            g +
            '">' +
            g +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      aErr('gender') +
      '</div>',
    dock: aBtn('Continue', 'next'),
  };
};

AS['p-location'] = function () {
  return {
    back: 'p-details',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 4,
    body:
      aHead(
        'Where is your school?',
        'Choose each level in order. We use this to find your school.',
      ) +
      LK.map(function (k, i) {
        var o = locOpts(i),
          dis = !o.length;
        return aField(
          LN_[i],
          k,
          '<select class="in' +
            (A.err[k] ? ' err' : '') +
            '" id="f-' +
            k +
            '" data-k="loc.' +
            k +
            '" data-aloc="' +
            i +
            '"' +
            (dis ? ' disabled' : '') +
            aAria(k) +
            '><option value="">' +
            (dis
              ? 'Select ' + LN_[i - 1].toLowerCase() + ' first'
              : 'Select ' + LN_[i].toLowerCase()) +
            '</option>' +
            o
              .map(function (x) {
                return '<option' + (A.loc[k] === x ? ' selected' : '') + '>' + esc(x) + '</option>';
              })
              .join('') +
            '</select>',
          k === 'village',
        );
      }).join(''),
    dock: aBtn('Find schools', 'next'),
  };
};

AS['p-school'] = function () {
  var L = schoolsFor(),
    q = A.schq.toLowerCase();
  return {
    back: 'p-location',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 5,
    body:
      aHead(
        'Select your school',
        'Schools listed in <b>' +
          esc(locLine()) +
          '</b>. <button class="lk" data-ago="p-location">Change</button>',
      ) +
      '<input class="in" id="schq" type="search" placeholder="Search by school name or UDISE code" value="' +
      esc(A.schq) +
      '" aria-label="Search schools">' +
      '<div class="card' +
      (A.err.school ? ' errc' : '') +
      '" role="radiogroup" aria-label="Schools" id="schl">' +
      L.map(function (s, i) {
        var hit = !q || s.n.toLowerCase().indexOf(q) > -1 || s.u.indexOf(q) > -1;
        return (
          '<button class="row sch' +
          (A.school && A.school.u === s.u ? ' sel' : '') +
          '" role="radio" aria-checked="' +
          !!(A.school && A.school.u === s.u) +
          '" data-aschool="' +
          i +
          '"' +
          (hit ? '' : ' hidden') +
          '><span class="ava sq">' +
          ic('school', 's') +
          '</span><div class="rm"><h3>' +
          esc(s.n) +
          '</h3><p>' +
          s.b +
          ' · UDISE ' +
          s.u +
          '</p></div><span class="rdo" aria-hidden="true"></span></button>'
        );
      }).join('') +
      '<p class="empty" id="schn"' +
      (L.some(function (s) {
        return !q || s.n.toLowerCase().indexOf(q) > -1 || s.u.indexOf(q) > -1;
      })
        ? ' hidden'
        : '') +
      '>No school matches “' +
      esc(A.schq) +
      '”.</p></div>' +
      aErr('school') +
      '<div class="card"><div class="row"><span class="ava sq">' +
      ic('plus', 's') +
      '</span><div class="rm"><h3>Can’t find your school?</h3><p>Add it and we’ll verify it with you.</p></div><button class="lk" data-ago="p-add-school">List Your School</button></div></div>',
    dock: aBtn('Continue', 'next'),
  };
};

AS['p-add-school'] = function () {
  return {
    back: 'p-school',
    title: 'Principal registration',
    sub: BRAND.name,
    step: 6,
    body:
      aHead('Add your school', 'Tell us about your school. Our team checks every new listing.') +
      aField(
        'School name',
        'sname',
        aIn(
          'sname',
          A.sname,
          'e.g. Vidyanjali Public School',
          'text',
          ' autocomplete="organization"',
        ),
      ) +
      '<div class="lblrow"><span class="lbl">Location</span><button class="lk" data-ago="p-location">Change</button></div>' +
      '<div class="two">' +
      LK.map(function (k, i) {
        return (
          '<div><label class="lbl sm" for="ro-' +
          k +
          '">' +
          LN_[i] +
          '</label><input class="in ro" id="ro-' +
          k +
          '" value="' +
          esc(A.loc[k] || '—') +
          '" readonly></div>'
        );
      }).join('') +
      '</div>' +
      aField(
        'Full school address',
        'addr',
        '<textarea class="in' +
          (A.err.addr ? ' err' : '') +
          '" id="f-addr" data-k="addr" placeholder="Building, street, area, landmark" autocomplete="street-address"' +
          aAria('addr') +
          '>' +
          esc(A.addr || '') +
          '</textarea>',
      ) +
      aField(
        'PIN code',
        'pin',
        aIn(
          'pin',
          A.pin,
          '6-digit PIN code',
          'text',
          ' inputmode="numeric" maxlength="6" autocomplete="postal-code"',
        ),
      ),
    dock: aBtn(A.busy ? 'Submitting…' : 'Submit', 'next'),
  };
};

AS.pending = function () {
  var sc = A.newSchool || A.school;
  return {
    title: 'Verification pending',
    sub: BRAND.name,
    body:
      '<div class="hero warn">' +
      ic('clock') +
      '</div>' +
      aHead('Pending Verification', '') +
      '<p class="lead">Thank you for registering with Brand Campus!</p><p class="gs">Our verification team will review your application and reach out to you within 48 hours.</p>' +
      kv({
        'Principal name': esc(A.name),
        'School name': esc(sc.n) + '<small>' + esc(locLine()) + '</small>',
        Request: A.newSchool ? 'New school listing' : 'Existing school',
        'Verification status': st('wait', 'Pending'),
        'Submitted date': A.submitted,
      }) +
      '<p class="note">We’ll call or SMS ' +
      aPhone(A.phone) +
      '. You can close the app; your application is saved.</p>',
    dock: aBtn('Sign out', 'signout', 'ol'),
    foot: '<button class="lk sm" data-ago="verified">Prototype: simulate verification approved</button>',
  };
};

AS.verified = function () {
  var sc = A.newSchool || A.school;
  return {
    title: 'School verified',
    sub: BRAND.name,
    body:
      '<div class="hero ok">' +
      ic('tick') +
      '</div>' +
      aHead(
        'Your School Has Been Verified!',
        esc(sc.n) + ' is now live on Brand Campus. Set up your team to get started.',
      ) +
      '<div class="card">' +
      [
        ['add-admin', 'key', 'Add Admin', 'Admissions, fees, timetable and records'],
        ['add-principal', 'users', 'Add Principal', 'Share principal access with another person'],
      ]
        .map(function (o) {
          return (
            '<button class="row" data-ago="' +
            o[0] +
            '"><span class="ava sq">' +
            ic(o[1], 's') +
            '</span><div class="rm"><h3>' +
            o[2] +
            '</h3><p>' +
            o[3] +
            '</p></div><span class="ch">' +
            ic('ch', 's') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>',
    dock: aBtn('Go to dashboard', 'enter'),
  };
};

function aPlaceholder(t, ico, what) {
  return function () {
    return {
      back: 'verified',
      title: t,
      sub: BRAND.name,
      body:
        '<div class="hero">' +
        ic(ico) +
        '</div>' +
        aHead(t, what) +
        '<div class="card pad ph-card"><b>Detailed screen coming soon</b><p>This is a placeholder. The full form will be designed separately.</p></div>',
      dock: aBtn('Back to setup', 'back:verified', 'ol'),
    };
  };
}
AS['add-admin'] = aPlaceholder(
  'Add Admin',
  'key',
  'Create an admin account for your school office.',
);
AS['add-principal'] = aPlaceholder(
  'Add Principal',
  'users',
  'Give another person principal access to your school.',
);

AS.login = function () {
  var r = A.role,
    who = r === 'vp' || r === 'admin' ? 'your Principal' : 'your school admin';
  return {
    back: 'role',
    title: 'Sign in',
    sub: aRoleName(r),
    body:
      aHead(
        'Sign in as ' + aRoleName(r),
        'Use the username and password ' + who + ' shared with you.',
      ) +
      (A.err.login
        ? '<div class="flag" role="alert">' +
          ic('alert', 's') +
          '<div>' +
          A.err.login +
          '</div></div>'
        : '') +
      aField(
        'Username',
        'user',
        aIn(
          'user',
          A.user,
          'e.g. ' + A_DEMO[r],
          'text',
          ' autocomplete="username" autocapitalize="none" spellcheck="false"',
        ),
      ) +
      aField(
        'Password',
        'pw',
        '<div class="pw">' +
          aIn('pw', '', 'Your password', 'password', ' autocomplete="current-password"') +
          '<button type="button" data-aact="pwtoggle" aria-label="Show password" aria-pressed="false">' +
          ic('eye', 's') +
          '</button></div>',
      ) +
      '<div class="fgt"><button class="lk" data-ago="forgot">Forgot password?</button></div>' +
      (r === 'admin'
        ? '<span class="lbl" style="margin:16px 2px 8px">Prototype admin logins · tap to fill</span><div class="card">' +
          [
            [A_DEMO.admin, 'home', 'School already set up', 'Opens the Dashboard directly'],
            [
              A_ADM_NEW,
              'layers',
              'New school, setup from scratch',
              'Opens Academic setup with no classes or sections',
            ],
          ]
            .map(function (x) {
              return (
                '<button class="row" data-aact="fillU:' +
                x[0] +
                '"><span class="ava sq">' +
                ic(x[1], 's') +
                '</span><div class="rm"><h3 style="font-family:ui-monospace,Consolas,monospace;font-size:14px">' +
                x[0] +
                '</h3><p><b style="color:var(--ink)">' +
                x[2] +
                '</b><br>' +
                x[3] +
                '</p></div></button>'
              );
            })
            .join('') +
          '</div><p class="faint" style="font-size:12px;margin:0 2px">Password: any 6 or more characters, for example <b>123456</b>.</p>' +
          '<p class="faint" style="font-size:12px;margin:8px 2px 0">The new school’s setup is saved in this browser. <button class="lk" style="font-size:12px" data-aact="admReset">Start the new school over</button></p>'
        : '<div class="flag info">' +
          ic('info', 's') +
          '<div>Prototype: username <b>' +
          A_DEMO[r] +
          '</b> with any password of 6 or more characters.</div></div>'),
    dock: aBtn(A.busy ? 'Signing in…' : 'Login', 'next'),
    foot: aProto(),
  };
};

AS.forgot = function () {
  var r = A.role,
    who = r === 'vp' || r === 'admin' ? 'your Principal' : 'your school admin';
  if (A.forgotSent)
    return {
      back: 'login',
      title: 'Forgot password',
      sub: aRoleName(r),
      body:
        '<div class="hero ok">' +
        ic('tick') +
        '</div>' +
        aHead(
          'Request sent',
          'We’ve asked ' +
            who +
            ' to reset the password for <b>' +
            esc(A.user) +
            '</b>. The new password will be sent to your registered mobile number.',
        ),
      dock: aBtn('Back to sign in', 'back:login'),
    };
  return {
    back: 'login',
    title: 'Forgot password',
    sub: aRoleName(r),
    body:
      aHead('Reset your password', 'Enter your username. We’ll ask ' + who + ' to reset it.') +
      aField(
        'Username',
        'user',
        aIn(
          'user',
          A.user,
          'e.g. ' + A_DEMO[r],
          'text',
          ' autocomplete="username" autocapitalize="none" spellcheck="false"',
        ),
      ),
    dock: aBtn('Send reset request', 'next'),
  };
};

var A_BK =
  '<div class="toast" id="toast" role="status"></div><div class="bk" id="bk" hidden><div class="sh" id="sh" role="dialog" aria-modal="true"></div></div>';
function authView() {
  var v = (AS[A.scr] || AS.welcome)();
  if (v.full) return v.full + A_BK;
  return (
    '<header class="hd">' +
    (v.back
      ? '<button class="ib" data-aback="' +
        v.back +
        '" aria-label="Back">' +
        ic('back') +
        '</button>'
      : '<div class="mono">' + BRAND.mono + '</div>') +
    '<div class="ttl"><h1>' +
    v.title +
    '</h1><p>' +
    v.sub +
    '</p></div></header>' +
    '<main id="main" class="au" data-screen="' +
    A.scr +
    '">' +
    (v.step ? aProg(v.step) : '') +
    v.body +
    '</main>' +
    (v.dock
      ? '<div class="dock"><div class="btns">' +
        v.dock +
        '</div>' +
        (v.foot ? '<div class="foot">' + v.foot + '</div>' : '') +
        '</div>'
      : '') +
    A_BK
  );
}
function renderAuth(keep) {
  var app = $('#app'),
    y = keep && $('#main') ? $('#main').scrollTop : 0;
  app.style.setProperty('--ac', 'var(--c1)');
  app.innerHTML = authView();
  if ($('#main')) $('#main').scrollTop = y;
  var e = app.querySelector('.err,[aria-invalid="true"]');
  if (e && e.focus && !keep) e.focus();
}

/* navigation: each screen has its own URL hash (#welcome, #p-otp, #login/vp …) so it can be opened or imported on its own */
function aHashFor() {
  return A.scr === 'login' || A.scr === 'forgot' ? A.scr + '/' + A.role : A.scr;
}
function ago(s, replace) {
  A.err = {};
  A.busy = false;
  if (s !== 'forgot') A.forgotSent = false;
  A.scr = s;
  if (s === 'p-otp') {
    A.rs = 30;
  }
  var h = '#' + aHashFor();
  if (location.hash !== h) history[replace ? 'replaceState' : 'pushState'](null, '', h);
  renderAuth();
}
function aFromHash() {
  var h = location.hash.slice(1).split('/'),
    s = h[0];
  if (!AS[s]) return false;
  A.scr = s;
  A.err = {};
  A.busy = false;
  if (s === 'login' || s === 'forgot') A.role = A_DEMO[h[1]] ? h[1] : 'vp';
  aDemoFill();
  return true;
}
/* opening a later screen directly: fill sample answers so the screen is complete */
function aDemoFill() {
  var i = [
    'p-phone',
    'p-otp',
    'p-details',
    'p-location',
    'p-school',
    'p-add-school',
    'pending',
    'verified',
    'add-admin',
    'add-principal',
  ].indexOf(A.scr);
  if (i >= 1 && !A.phone) A.phone = '9823055120';
  if (i >= 3 && !A.name) {
    A.name = 'Dr. Sunita Mahajan';
    A.dob = '1978-06-12';
    A.gender = 'Female';
  }
  if (i >= 4 && !A.loc.taluka)
    A.loc = {
      state: 'Maharashtra',
      district: 'Nagpur',
      city: 'Nagpur',
      town: 'Hingna',
      taluka: 'Hingna',
      village: '',
    };
  if (i >= 6 && !A.school && !A.newSchool) {
    A.school = schoolsFor()[0];
    A.submitted = aToday();
  }
}
function aEnter(role) {
  S.role = role;
  S.tab = 'home';
  S.stack = [];
  fsAfterLogin(role);
  history.replaceState(null, '', location.pathname + location.search);
  render();
}

function aCollect() {
  document.querySelectorAll('#app [data-k]').forEach(function (el) {
    var k = el.dataset.k;
    if (k.indexOf('loc.') === 0) A.loc[k.slice(4)] = el.value;
    else if (k !== 'pw') A[k] = el.value.trim();
  });
  var o = document.querySelectorAll('.otp input');
  if (o.length)
    A.otp = [].map
      .call(o, function (x) {
        return x.value;
      })
      .join('');
}

function aNext() {
  if (A.busy) return;
  aCollect();
  var E = {};
  switch (A.scr) {
    case 'p-phone':
      if (!A.phone) E.phone = 'Enter your mobile number.';
      else if (!/^\d{10}$/.test(A.phone)) E.phone = 'Mobile number must be 10 digits.';
      else if (!/^[6-9]/.test(A.phone)) E.phone = 'Indian mobile numbers start with 6, 7, 8 or 9.';
      if (!E.phone) {
        A.otp = '';
        A.err = {};
        renderAuthBusy(500, function () {
          ago('p-otp');
          toast('OTP sent to ' + aPhone(A.phone));
        });
        return;
      }
      break;
    case 'p-otp':
      if (A.otp.length < 6) E.otp = 'Enter all 6 digits.';
      if (!E.otp) {
        A.busy = true;
        A.err = {};
        renderAuth(true);
        setTimeout(function () {
          A.busy = false;
          if (A.otp !== A_OTP) {
            A.err = { otp: 'That code is incorrect. Check the SMS and try again.' };
            A.otp = '';
            renderAuth();
          } else {
            ago('p-details');
            toast('Number verified');
          }
        }, 800);
        return;
      }
      break;
    case 'p-details':
      if (A.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s*/i, '').length < 3) E.name = 'Enter your full name.';
      else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(A.name))
        E.name = 'Use letters, spaces, dots and hyphens only.';
      if (!A.dob) E.dob = 'Enter your date of birth.';
      else {
        var d = new Date(A.dob),
          m = new Date();
        m.setFullYear(m.getFullYear() - 21);
        if (isNaN(d) || d.getFullYear() < 1940) E.dob = 'Enter a valid date.';
        else if (d > m) E.dob = 'You must be at least 21 to register as a principal.';
      }
      if (!A.gender) E.gender = 'Choose an option.';
      if (!Object.keys(E).length) return ago('p-location');
      break;
    case 'p-location':
      LK.forEach(function (k, i) {
        if (k !== 'village' && !A.loc[k]) E[k] = 'Select a ' + LN_[i].toLowerCase() + '.';
      });
      if (!Object.keys(E).length) {
        A.school = null;
        A.schq = '';
        return ago('p-school');
      }
      break;
    case 'p-school':
      if (!A.school) E.school = 'Select your school, or list it if it isn’t here.';
      else {
        A.newSchool = null;
        return aSubmit();
      }
      break;
    case 'p-add-school':
      if (A.sname.length < 3) E.sname = 'Enter the school’s name.';
      if (A.addr.length < 10) E.addr = 'Enter the full address, including street and area.';
      if (!/^[1-9]\d{5}$/.test(A.pin)) E.pin = 'PIN code must be 6 digits and can’t start with 0.';
      if (!Object.keys(E).length) {
        A.newSchool = { n: A.sname, addr: A.addr, pin: A.pin };
        A.school = null;
        return aSubmit();
      }
      break;
    case 'login':
      var pw = ($('#f-pw') || {}).value || '';
      if (!A.user) E.user = 'Enter your username.';
      else if (!/^sch\d{4}[a-z]{1,2}\d{4,6}$/i.test(A.user))
        E.user = 'Usernames look like ' + A_DEMO[A.role] + '.';
      if (!pw) E.pw = 'Enter your password.';
      else if (pw.length < 6) E.pw = 'Password must be at least 6 characters.';
      if (!Object.keys(E).length) {
        A.busy = true;
        A.err = {};
        renderAuth(true);
        $('#f-pw').value = pw;
        setTimeout(function () {
          A.busy = false;
          if (A.role === 'admin') admMode(A.user.toLowerCase() === A_ADM_NEW);
          aEnter(A.role);
        }, 700);
        return;
      }
      break;
    case 'forgot':
      if (!A.user) E.user = 'Enter your username.';
      else if (!/^sch\d{4}[a-z]{1,2}\d{4,6}$/i.test(A.user))
        E.user = 'Usernames look like ' + A_DEMO[A.role] + '.';
      if (!Object.keys(E).length) {
        A.forgotSent = true;
        A.err = {};
        return renderAuth();
      }
      break;
  }
  A.err = E;
  renderAuth();
}
function renderAuthBusy(ms, fn) {
  A.busy = true;
  renderAuth(true);
  setTimeout(function () {
    A.busy = false;
    fn();
  }, ms);
}
function aSubmit() {
  renderAuthBusy(700, function () {
    A.submitted = aToday();
    ago('pending');
  });
}

function authClick(t) {
  var b;
  if ((b = t.closest('[data-ago]'))) {
    aCollect();
    ago(b.dataset.ago);
    return true;
  }
  if ((b = t.closest('[data-aback]'))) {
    aCollect();
    ago(b.dataset.aback);
    return true;
  }
  if ((b = t.closest('[data-arole]'))) {
    A.role = b.dataset.arole;
    A.user = '';
    ago(A.role === 'principal' ? 'p-phone' : 'login');
    return true;
  }
  if ((b = t.closest('[data-agender]'))) {
    aCollect();
    A.gender = b.dataset.agender;
    delete A.err.gender;
    renderAuth(true);
    return true;
  }
  if ((b = t.closest('[data-aschool]'))) {
    A.school = schoolsFor()[+b.dataset.aschool];
    delete A.err.school;
    document.querySelectorAll('#schl .sch').forEach(function (x) {
      var on = x === b;
      x.classList.toggle('sel', on);
      x.setAttribute('aria-checked', on);
    });
    $('#schl').classList.remove('errc');
    var e = $('#e-school');
    if (e) e.remove();
    return true;
  }
  if ((b = t.closest('[data-aact]'))) {
    var a = b.dataset.aact;
    if (a === 'next') {
      aNext();
      return true;
    }
    if (a === 'enter') {
      FS = { pending: true, year: false, days: false, cls: false };
      fsSave();
      aEnter('principal');
      return true;
    }
    if (a === 'proto') {
      if (A.scr === 'login' && A.role === 'admin') admMode(false);
      aEnter(A.scr === 'login' ? A.role : 'principal');
      return true;
    }
    if (a === 'admReset') {
      try {
        localStorage.removeItem(SET_K);
      } catch (_) {}
      toast('New school setup cleared. Sign in with ' + A_ADM_NEW + ' to start again');
      return true;
    }
    if (a.indexOf('fillU:') === 0) {
      A.user = a.slice(6);
      var fu = $('#f-user');
      if (fu) {
        fu.value = A.user;
        aClearErr(fu);
      }
      delete A.err.user;
      var fp = $('#f-pw');
      if (fp) fp.focus();
      return true;
    }
    if (a === 'signout') {
      A.scr = 'welcome';
      ago('role');
      return true;
    }
    if (a.indexOf('back:') === 0) {
      ago(a.slice(5));
      return true;
    }
    if (a === 'resend') {
      A.rs = 30;
      A.otp = '';
      A.err = {};
      renderAuth();
      toast('New OTP sent to ' + aPhone(A.phone));
      return true;
    }
    if (a === 'pwtoggle') {
      var f = $('#f-pw'),
        show = f.type === 'password';
      f.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', show);
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.innerHTML = ic(show ? 'eyeoff' : 'eye', 's');
      f.focus();
      return true;
    }
  }
  return false;
}

/* typing helpers: digits-only fields, OTP boxes, clearing errors, Enter to continue */
function aClearErr(el) {
  if (!el) return;
  el.classList.remove('err');
  el.removeAttribute('aria-invalid');
  var fd = el.closest('.fd');
  if (fd) {
    var e = fd.querySelector('.ferr');
    if (e) e.remove();
  }
}
document.addEventListener('input', function (ev) {
  if (S.role) return;
  var t = ev.target;
  if (t.id === 'f-phone' || t.id === 'f-pin') t.value = t.value.replace(/\D/g, '');
  if (t.closest('.otp')) {
    var v = t.value.replace(/\D/g, '');
    if (v.length > 1) {
      aOtpFill(v);
      return;
    }
    t.value = v;
    if (v && t.nextElementSibling) t.nextElementSibling.focus();
    t.closest('.otp').classList.remove('err');
    var e = $('#e-otp');
    if (e) e.remove();
    aCollect();
    if (A.otp.length === 6 && /^\d{6}$/.test(A.otp)) aNext();
    return;
  }
  if (t.id === 'schq') {
    A.schq = t.value;
    var q = t.value.toLowerCase(),
      any = false;
    document.querySelectorAll('#schl .sch').forEach(function (r) {
      var hit = !q || r.textContent.toLowerCase().indexOf(q) > -1;
      r.hidden = !hit;
      any = any || hit;
    });
    $('#schn').hidden = any;
    $('#schn').textContent = 'No school matches “' + t.value + '”.';
    return;
  }
  if (A.err[t.dataset.k]) {
    delete A.err[t.dataset.k];
    aClearErr(t);
  }
  if (A.scr === 'login' && A.err.login) {
    delete A.err.login;
  }
});
function aOtpFill(v) {
  var o = document.querySelectorAll('.otp input');
  v = v.replace(/\D/g, '').slice(0, 6);
  o.forEach(function (x, i) {
    x.value = v[i] || '';
  });
  o[Math.min(v.length, 5)].focus();
  aCollect();
  if (v.length === 6) aNext();
}
document.addEventListener('paste', function (ev) {
  if (S.role) return;
  var t = ev.target;
  if (t.closest && t.closest('.otp')) {
    ev.preventDefault();
    aOtpFill((ev.clipboardData || window.clipboardData).getData('text'));
  }
});
document.addEventListener('keydown', function (ev) {
  if (S.role) return;
  var t = ev.target;
  if (t.closest && t.closest('.otp')) {
    if (ev.key === 'Backspace' && !t.value && t.previousElementSibling) {
      t.previousElementSibling.focus();
      t.previousElementSibling.value = '';
      ev.preventDefault();
    }
    if (ev.key === 'ArrowLeft' && t.previousElementSibling) t.previousElementSibling.focus();
    if (ev.key === 'ArrowRight' && t.nextElementSibling) t.nextElementSibling.focus();
  }
  if (ev.key === 'Enter' && t.tagName === 'INPUT' && t.id !== 'schq' && !A.busy) {
    ev.preventDefault();
    aNext();
  }
});
document.addEventListener('change', function (ev) {
  var t0 = ev.target;
  if (t0 && t0.dataset && t0.dataset.syf) {
    S.seg[t0.dataset.syf] = t0.value;
    render(true);
  }
  if (t0 && t0.dataset && t0.dataset.snau != null && S.snF) {
    var H = S.snF;
    H.t = $('#snT').value;
    H.d = $('#snD').value;
    H.au = t0.value;
    render(true);
  }
});
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.id === 'trG') {
    S.seg.trG = t.value;
    t.classList.remove('err');
  }
  if (t.id === 'trT' || t.id === 'trC' || t.id === 'trS' || t.id === 'trSub') {
    trSave();
    t.classList.remove('err');
    if (t.id === 'trC' && SEC(CLID(t.value)).indexOf(S.seg.trS) < 0) S.seg.trS = '';
    render(true);
    return;
  }
  if (t.id === 'asC' || t.id === 'asS') {
    S.seg.asN = $('#asN').value;
    if (t.id === 'asC') {
      S.seg.asC = t.value;
      S.seg.asS = '';
    } else S.seg.asS = t.value;
    render(true);
  }
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (TR_F.indexOf(t.id) > -1) {
    t.classList.remove('err');
    S.seg[t.id] = t.value;
  }
});
document.addEventListener('input', function (ev) {
  if (ev.target.id === 'asN') {
    ev.target.classList.remove('err');
    S.seg.asN = ev.target.value;
  }
});
document.addEventListener('change', function (ev) {
  if (S.role) return;
  var t = ev.target;
  if (t.dataset.aloc == null) return;
  var i = +t.dataset.aloc;
  A.loc[LK[i]] = t.value;
  for (var j = i + 1; j < LK.length; j++) A.loc[LK[j]] = '';
  delete A.err[LK[i]];
  renderAuth(true);
  var nx = $('#f-' + LK[i + 1]);
  if (nx && !nx.disabled && t.value) nx.focus();
});
setInterval(function () {
  if (S.role || A.scr !== 'p-otp' || A.rs <= 0) return;
  A.rs--;
  var e = $('#rs');
  if (e) e.innerHTML = rsHtml();
}, 1000);
window.addEventListener('popstate', function () {
  if (S.role) return;
  if (!aFromHash()) {
    A.scr = 'welcome';
  }
  renderAuth();
});
aFromHash();

/* ============ interactions ============ */
var tT;
function toast(m) {
  var t = $('#toast');
  if (!t) return;
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(tT);
  tT = setTimeout(function () {
    t.classList.remove('show');
  }, 2000);
}
function sheet(h, pop) {
  $('#sh').innerHTML = h;
  var b = $('#bk');
  b.classList.toggle('pop', !!pop);
  b.hidden = false;
  requestAnimationFrame(function () {
    b.classList.add('show');
  });
}
function closeSheet() {
  var b = $('#bk');
  if (!b) return;
  b.classList.remove('show');
  setTimeout(function () {
    b.hidden = true;
  }, 220);
}
function go(g) {
  if (g.indexOf('tab:') === 0) {
    S.tab = g.slice(4);
    S.stack = [];
    if (S.tab === 'directory') S.dirMode = 'stu';
  } else if (g.indexOf('dir:') === 0) {
    S.dirMode = g.slice(4);
    S.tab = 'directory';
    S.stack = [];
  } else S.stack.push(g);
  closeSheet();
  render();
}
function act(a, el) {
  if (a === 'back') {
    if (S.stack.length) S.stack.pop();
    else S.tab = ROLES[S.role].tabs[0][0];
    return render();
  }
  if (a === 'login') {
    S.role = S.pick;
    S.tab = 'home';
    S.stack = [];
    fsAfterLogin(S.role);
    return render();
  }
  if (a.indexOf('toast:') === 0) {
    var p = a.slice(6).split('|');
    if (p[1] === 'back') {
      S.stack.pop();
      render();
    }
    closeSheet();
    return toast(p[0]);
  }
  if (a === 'close') return closeSheet();
  if (a === 'addT') return addTSheet();
  if (a.indexOf('addA:') === 0) return addASheet(a.slice(5));
  if (a === 'genA') {
    var an = $('#an').value.trim(),
      ar = $('#ar').value;
    if (!an) {
      $('#an').classList.add('err');
      return;
    }
    $('#an').classList.remove('err');
    ADM_NEW = { n: an, r: ar, u: admUser(ar), p: admPass() };
    return showACred();
  }
  if (a === 'copyA') {
    var c = ADM_NEW;
    if (navigator.clipboard)
      navigator.clipboard.writeText('Username: ' + c.u + '\nPassword: ' + c.p);
    return toast('Credentials copied');
  }
  if (a === 'saveA') {
    var c = ADM_NEW,
      an2 = $('#an').value.trim(),
      ar2 = $('#ar').value;
    if (!c) return;
    if (!an2) {
      $('#an').classList.add('err');
      return;
    }
    c.u = admUser(ar2);
    ADM.push({ n: an2, d: ar2 === 'Admin' ? 'Admin, full access' : 'Vice Principal', u: c.u });
    if (ar2 === 'Vice Principal') VP_SEQ++;
    else ADM_SEQ++;
    ADM_NEW = null;
    closeSheet();
    render(true);
    return toast(ar2 + ' account created: ' + c.u);
  }
  if (a === 'saveT') {
    var tn = $('#tn').value.trim(),
      ts = $('#ts').value.trim();
    if (!tn || !ts) {
      (tn ? $('#ts') : $('#tn')).classList.add('err');
      return;
    }
    TCH.unshift({ i: TCH.length, n: tn, sub: ts, lv: +$('#tlv').value, exp: 0, p: true, ct: null });
    TCH.forEach(function (t, j) {
      t.i = j;
    });
    closeSheet();
    render(true);
    return toast('Sent for approval: ' + tn);
  }
  if (a.indexOf('tpres:') === 0) {
    var tx = TCH[+a.slice(6)];
    tx.p = !tx.p;
    closeSheet();
    render(true);
    return toast(tx.n + (tx.p ? ' marked present' : ' marked absent'));
  }
  if (a === 'allP') {
    STUDENTS_8B.forEach(function (_, i) {
      S.att[i] = 'P';
    });
    return render(true);
  }
  if (a === 'submitAtt') {
    var ab = STUDENTS_8B.filter(function (_, i) {
        return S.att[i] === 'A';
      }),
      la = STUDENTS_8B.filter(function (_, i) {
        return S.att[i] === 'L';
      });
    return sheet(
      '<h2>Submit attendance for 8-B?</h2><p class="sub">You can edit it until 11:00 am.</p><div class="kv"><span>Absent</span><b class="bad">' +
        (ab.join(', ') || 'None') +
        '</b></div><div class="kv"><span>Late</span><b class="warn">' +
        (la.join(', ') || 'None') +
        '</b></div><div class="btns"><button class="bt ol" data-act="close">Keep editing</button><button class="bt" data-act="toast:Attendance submitted for 8-B">Submit</button></div>',
    );
  }
  if (a.indexOf('rmAsk:') === 0) {
    var rk = a.slice(6).split(':'),
      rx = rmList(rk[0])[+rk[1]];
    if (!rx) return;
    if (rk[0] === 'hol')
      return sheet(
        '<h2>Remove ' +
          esc(rx.n) +
          '?</h2><p class="sub">This holiday will be removed from the school calendar.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt del" data-act="rmDo:' +
          rk.join(':') +
          '">' +
          ic('trash', 's') +
          'Remove</button></div>',
      );
    return sheet(
      '<h2>Remove ' +
        esc(rx.n) +
        '?</h2><p class="sub">This ' +
        RM_K[rk[0]] +
        ' will be removed from the school list and their login will stop working. The change goes to the audit log.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt del" data-act="rmDo:' +
        rk.join(':') +
        '">' +
        ic('trash', 's') +
        'Remove</button></div>',
    );
  }
  if (a.indexOf('rmDo:') === 0) {
    var dk = a.slice(5).split(':'),
      RL = rmList(dk[0]),
      di = +dk[1],
      dx = RL[di];
    if (!dx) return closeSheet();
    RL.splice(di, 1);
    RL.forEach(function (y, j) {
      y.i = j;
    });
    closeSheet();
    S.stack.pop();
    render();
    return toast(dx.n + ' removed');
  }
  if (a.indexOf('tchSave:') === 0) {
    var tx = TCH[+a.slice(8)];
    if (!tx) return act('back');
    var tnE = $('#teN'),
      tnm = tnE.value.trim(),
      tsb = [].slice.call(document.querySelectorAll('[data-tes].on')).map(function (b) {
        return b.dataset.tes;
      }),
      tg2 = $('#teG').value;
    if (!tnm) {
      tnE.classList.add('err');
      tnE.focus();
      return toast('Enter the teacher name');
    }
    if (!tsb.length) return toast('Select at least one subject');
    if (!uSave('teU', tx) || !pwSave('tePw', tx)) return;
    var hp = HON.test(tx.n);
    tx.n = (hp ? (tg2 === 'Female' ? 'Ms. ' : tg2 === 'Male' ? 'Mr. ' : '') : '') + tnm;
    tx.g = tg2;
    tx.subs = tsb;
    tx.sub = tsb.join(', ');
    tx.off = $('#teSt').value === 'Inactive';
    toast('Changes saved to audit log');
    return act('back');
  }
  if (a.indexOf('nsSave:') === 0) {
    var nx = NON[+a.slice(7)];
    if (!nx) return act('back');
    var neE = $('#neN'),
      nnm = neE.value.trim();
    if (!nnm) {
      neE.classList.add('err');
      neE.focus();
      return toast('Enter the staff name');
    }
    if (!uSave('neU', nx) || !pwSave('nePw', nx)) return;
    var ngi = Math.max(0, NS_DEPT.indexOf($('#neD').value));
    nx.n = nnm;
    nx.g = $('#neG').value;
    if (ngi !== nx.gi) {
      nx.gi = ngi;
      nx.role = NGR[ngi][2];
    }
    nx.off = $('#neSt').value === 'Inactive';
    toast('Changes saved to audit log');
    return act('back');
  }
  if (a.indexOf('stuSave:') === 0) {
    var x = STU[+a.slice(8)];
    if (!x) return act('back');
    var nE = $('#seN'),
      rE = $('#seR'),
      nm2 = nE.value.trim(),
      c2 = CLID($('#seC').value),
      s2 = $('#seS').value,
      r2 = +rE.value;
    if (!nm2) {
      nE.classList.add('err');
      nE.focus();
      return toast('Enter the student name');
    }
    if (!(r2 > 0)) {
      rE.classList.add('err');
      rE.focus();
      return toast('Enter a roll number');
    }
    if (
      STU.some(function (y) {
        return y !== x && y.c === c2 && y.s === s2 && y.k === r2;
      })
    ) {
      rE.classList.add('err');
      rE.focus();
      return toast('Roll ' + r2 + ' is already used in Class ' + c2 + '-' + s2);
    }
    if (!uSave('seU', x) || !pwSave('sePw', x)) return;
    x.n = nm2;
    x.c = c2;
    x.s = s2;
    x.k = r2;
    x.g = $('#seG').value === 'Female';
    x.off = $('#seSt').value === 'Inactive';
    toast('Changes saved to audit log');
    return act('back');
  }
  /* ######################################################################
   ADMIN SECTION · BUTTON ACTIONS · START
   ###################################################################### */
  if (a === 'addStu' && FS.pending) {
    toast('Finish academic setup first');
    return go('setup');
  }
  if (a === 'addStu') {
    var sn = $('#asN'),
      sc = $('#asC'),
      ss = $('#asS'),
      bad = [];
    [
      [sn, sn.value.trim()],
      [sc, sc.value],
      [ss, ss.value],
    ].forEach(function (z) {
      z[0].classList.toggle('err', !z[1]);
      if (!z[1]) bad.push(z[0]);
    });
    if (bad.length) {
      bad[0].focus();
      return toast(
        !sn.value.trim()
          ? 'Enter the student name'
          : !sc.value
            ? 'Select a class'
            : 'Select a section',
      );
    }
    var cn = CLID(sc.value),
      nm = sn.value.trim(),
      sv = ss.value;
    if (CLS12.indexOf(cn) < 0 || SEC(cn).indexOf(sv) < 0)
      return toast('Choose an approved class and section');
    var ns = {
      i: STU.length,
      u: stuUser(),
      n: nm,
      g: false,
      c: cn,
      s: sv,
      yr: SCHOOL.year,
      k:
        STU.filter(function (x) {
          return x.c === cn && x.s === sv;
        }).length + 1,
      att: 100,
      adm:
        'ADM/' + SCHOOL.year.slice(0, 4) + '/' + String(512 + (STU.length % 400)).padStart(4, '0'),
    };
    STU.push(ns);
    pwOf(ns);
    S.seg.asN = '';
    S.seg.asOpen = true;
    var sT = stuTim(ns),
      sinf = CLN(cn) + '-' + sv + ' · Roll ' + ns.k + ' · ' + ns.adm + ' · ' + SCHOOL.year;
    return reqShow({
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
  }
  if (a === 'trList') {
    trSave();
    S.seg.trOpen = !S.seg.trOpen;
    return render(true);
  }
  if (a === 'addTch' && FS.pending) {
    toast('Finish academic setup first');
    return go('setup');
  }
  if (a === 'addTch') {
    trSave();
    var G = S.seg,
      ct = G.trT === 'Class Teacher',
      need = [
        ['trN', 'Enter the teacher name'],
        ['trG', 'Select gender'],
        ['trT', 'Choose Teacher Type'],
      ].concat(
        ct
          ? [
              ['trC', 'Select a class'],
              ['trS', 'Select a section'],
            ]
          : [],
      ),
      miss = null;
    need.forEach(function (z) {
      var e = $('#' + z[0]),
        bad = !(G[z[0]] || '').trim();
      if (e) e.classList.toggle('err', bad);
      if (bad && !miss) miss = [e, z[1]];
    });
    if (!miss && !(G.trSubs || []).length) {
      miss = [$('#trSubB'), 'Select at least one subject'];
      if (miss[0]) miss[0].classList.add('err');
    }
    if (miss) {
      if (miss[0]) miss[0].focus();
      return toast(miss[1]);
    }
    var cn = ct ? CLID(G.trC) : 0,
      cs = ct ? cn + '-' + G.trS : null,
      subs = G.trSubs.slice();
    var tu = 'sch0001t' + String(CR_SEQ.t++).padStart(4, '0');
    TCH.unshift({
      i: 0,
      u: tu,
      pw: admPass(),
      n: G.trN.trim(),
      sub: subs.join(', '),
      subs: subs,
      lv: ct ? tLv(cn) : null,
      exp: 0,
      p: true,
      ct: cs,
      cls: cs,
      g: G.trG,
    });
    TCH.forEach(function (x, j) {
      x.i = j;
    });
    var tn = G.trN.trim(),
      tg = G.trG;
    delete G.trN;
    delete G.trG;
    delete G.trSubs;
    G.trOpen = true;
    var tinfo = ct
      ? 'Class teacher of ' + cs + ' · ' + subs.join(', ')
      : 'Subject teacher · ' + subs.join(', ');
    return reqShow({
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
  }
  if (a === 'pmGo') return pmGo();
  /* Add class: class name and sections are dropdowns of common choices; "Other" shows a box to type your own. Order is changed later by dragging the class tiles. */
  /* Add class: class name and sections are dropdowns ("Other" lets you type). Class 11 and 12 ask for streams instead,
    each stream with its own sections. Order is changed later by dragging the class tiles. */
  if (a === 'addClass') {
    var cOpt = ['Nursery', 'LKG', 'UKG'].concat(CLS12_ALL()).filter(function (n) {
        return (
          !CLS12.some(function (c) {
            return CLN(c).toLowerCase() === n.toLowerCase();
          }) &&
          !chgPend(function (x) {
            return x.op === 'addClass' && x.d.nm.toLowerCase() === n.toLowerCase();
          }).length
        );
      }),
      oth =
        " onchange=\"var o=this.value==='__o',i=this.parentNode.querySelector('input');i.hidden=!o;if(o)i.focus()\"",
      s0 = cOpt[0] === 'Class 11' || cOpt[0] === 'Class 12',
      SO = ['A', 'A, B', 'A, B, C', 'A, B, C, D', 'A, B, C, D, E'];
    return sheet(
      '<h2>Add class</h2><p class="sub">Choose a class and its sections. For Class 11 and 12, choose the streams first; each stream has its own sections. The class becomes active once the Principal approves it.</p><div style="display:flex;flex-direction:column;gap:12px">' +
        field(
          'Class name',
          '<select class="in" id="acSel" onchange="acPick(this)">' +
            cOpt
              .map(function (n) {
                return '<option>' + n + '</option>';
              })
              .join('') +
            '<option value="__o">Other, type a name</option></select>' +
            input('', 'e.g. Play group', 'text', 'acN').replace('<input', '<input hidden'),
        ) +
        '<div id="acPlain"' +
        (s0 ? ' hidden' : '') +
        '>' +
        field(
          'Sections',
          '<select class="in" id="acSS"' +
            oth +
            '>' +
            SO.map(function (n, k) {
              return '<option' + (k === 1 ? ' selected' : '') + '>' + n + '</option>';
            }).join('') +
            '<option value="__o">Other, type sections</option></select>' +
            input('', 'e.g. A, B, Rose, Lotus', 'text', 'acS').replace('<input', '<input hidden'),
        ) +
        '</div>' +
        '<div id="acStr"' +
        (s0 ? '' : ' hidden') +
        '><label class="lbl">Streams · choose one or more</label><div class="card" style="margin:0">' +
        STREAMS.map(function (x, i) {
          return (
            '<div class="pmr" style="cursor:default"><input type="checkbox" id="acSt' +
            i +
            '" data-acst="' +
            x +
            '"' +
            (i ? '' : ' checked') +
            ' onchange="this.parentNode.querySelector(\'select\').disabled=!this.checked"><label class="rm" for="acSt' +
            i +
            '" style="flex:1;cursor:pointer"><b>' +
            esc(stLabel(x)) +
            '</b><small>Sections</small></label><select class="in" style="margin:0;width:auto;min-width:120px" data-acss="' +
            x +
            '"' +
            (i ? ' disabled' : '') +
            '>' +
            SO.map(function (n) {
              return '<option>' + n + '</option>';
            }).join('') +
            '</select></div>'
          );
        }).join('') +
        '</div></div>' +
        '</div><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="addClassSave">Send for approval</button></div>',
    );
  }
  if (a === 'addClassSave') {
    var aSel = $('#acSel'),
      aSS = $('#acSS'),
      nE = $('#acN'),
      sE = $('#acS');
    if (aSel.value !== '__o') nE.value = aSel.value;
    if (aSS.value !== '__o') sE.value = aSS.value;
    var nm = nE.value.trim().replace(/\s+/g, ' ');
    if (/^\d+$/.test(nm)) nm = 'Class ' + nm;
    if (!nm) {
      nE.classList.add('err');
      nE.focus();
      return toast('Enter the class name');
    }
    if (
      CLS12.some(function (c) {
        return CLN(c).toLowerCase() === nm.toLowerCase();
      })
    ) {
      nE.classList.add('err');
      nE.focus();
      return toast(nm + ' already exists');
    }
    /* "Class 1" to "Class 12" keep their number as id and sit in number order; other names (Nursery, LKG) get ids 13+ */
    var cm = /^Class (\d+)$/i.exec(nm),
      cn = cm ? +cm[1] : 0,
      strm = cn === 11 || cn === 12,
      sl = [];
    nm = cn ? 'Class ' + cn : nm;
    if (strm) {
      if (aSel.value === '__o')
        return toast('Choose Class ' + cn + ' from the list to pick its streams');
      [].forEach.call(document.querySelectorAll('[data-acst]'), function (b) {
        if (!b.checked) return;
        var stx = b.dataset.acst;
        document
          .querySelector('[data-acss="' + stx + '"]')
          .value.split(/\s*,\s*/)
          .forEach(function (l) {
            if (l) sl.push(stx + ' ' + l);
          });
      });
      if (!sl.length) return toast('Choose at least one stream');
    } else {
      sE.value.split(/\s*,\s*/).forEach(function (x) {
        x = x.replace(/-/g, '').trim();
        if (
          x &&
          !sl.some(function (y) {
            return y.toLowerCase() === x.toLowerCase();
          })
        )
          sl.push(x.length === 1 ? x.toUpperCase() : x);
      });
      if (!sl.length) {
        sE.classList.add('err');
        sE.focus();
        return toast('Enter at least one section');
      }
    }
    if (
      chgPend(function (x) {
        return x.op === 'addClass' && x.d.nm.toLowerCase() === nm.toLowerCase();
      }).length
    ) {
      nE.classList.add('err');
      return toast(nm + ' is already waiting for approval');
    }
    closeSheet();
    return chgSend('addClass', { nm: nm, cn: cn >= 1 && cn <= 12 ? cn : 0, sl: sl, strm: strm });
  }
  if (a.indexOf('clsEdit:') === 0) {
    var ce = +a.slice(8),
      cst = streamsOf(ce).length;
    return sheet(
      '<h2>Edit ' +
        CLN(ce) +
        '</h2><p class="sub">' +
        (cst
          ? 'Rename the class. Add a section or stream with Add section, and delete one from its section page.'
          : 'Rename the class or change its sections. A section that still has students can’t be removed.') +
        '</p><div style="display:flex;flex-direction:column;gap:12px">' +
        field('Class name', input(CLN(ce), 'e.g. Class 3 or Nursery', 'text', 'ceN')) +
        (cst ? '' : field('Sections', input(SEC(ce).join(', '), 'e.g. A, B, C', 'text', 'ceS'))) +
        '</div><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="clsEditSave:' +
        ce +
        '">Send for approval</button></div>',
    );
  }
  if (a.indexOf('clsEditSave:') === 0) {
    var cs = +a.slice(12),
      eN = $('#ceN'),
      eS = $('#ceS'),
      nm2 = eN.value.trim().replace(/\s+/g, ' ');
    if (/^\d+$/.test(nm2)) nm2 = 'Class ' + nm2;
    if (!nm2) {
      eN.classList.add('err');
      eN.focus();
      return toast('Enter the class name');
    }
    if (
      CLS12.some(function (c) {
        return c !== cs && CLN(c).toLowerCase() === nm2.toLowerCase();
      })
    ) {
      eN.classList.add('err');
      eN.focus();
      return toast(nm2 + ' already exists');
    }
    var sl2 = eS ? [] : SEC(cs).slice();
    if (eS)
      eS.value.split(/\s*,\s*/).forEach(function (x) {
        x = x.replace(/-/g, '').trim();
        if (
          x &&
          !sl2.some(function (y) {
            return y.toLowerCase() === x.toLowerCase();
          })
        )
          sl2.push(x.length === 1 ? x.toUpperCase() : x);
      });
    if (!sl2.length) {
      eS.classList.add('err');
      eS.focus();
      return toast('Keep at least one section');
    }
    var gone = SEC(cs).filter(function (x) {
      return (
        sl2.indexOf(x) < 0 &&
        STU.some(function (st) {
          return st.c === cs && st.s === x;
        })
      );
    });
    if (gone.length) {
      eS.classList.add('err');
      var gn = STU.filter(function (st) {
        return st.c === cs && st.s === gone[0];
      }).length;
      return toast(
        'Section ' +
          gone[0] +
          ' has ' +
          gn +
          ' students. Move them first from Transfer and promotion',
      );
    }
    var old = CLN(cs);
    if (old === nm2 && sl2.join() === SEC(cs).join()) {
      closeSheet();
      return toast('No changes to send');
    }
    if (
      chgPend(function (x) {
        return x.d.c === cs && (x.op === 'editClass' || x.op === 'delClass');
      }).length
    )
      return toast('A change to ' + old + ' is already waiting for approval');
    closeSheet();
    return chgSend('editClass', { c: cs, old: old, nm: nm2, sl: eS ? sl2 : null });
  }
  if (a.indexOf('clsDel:') === 0) {
    var cd = +a.slice(7),
      cn2 = STU.filter(function (st) {
        return st.c === cd;
      }).length;
    if (CLS12.length < 2) return toast('The school needs at least one class');
    if (cn2)
      return sheet(
        '<h2>' +
          CLN(cd) +
          ' can’t be deleted</h2><p class="sub">It has ' +
          cn2 +
          ' student' +
          (cn2 === 1 ? '' : 's') +
          '. Their records stay safe: move them to another class first in Transfer and promotion, then delete the class.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="clsDelGo">Transfer and promotion</button></div>',
      );
    return sheet(
      '<h2>Delete ' +
        CLN(cd) +
        '?</h2><p class="sub">Its sections (' +
        SEC(cd).join(', ') +
        '), subjects and timings are removed once the Principal approves. Until then nothing changes.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt dg" data-act="clsDelOk:' +
        cd +
        '">Send delete request</button></div>',
    );
  }
  if (a === 'clsDelGo') {
    closeSheet();
    S.stack.push('promo');
    return render();
  }
  if (a.indexOf('clsDelOk:') === 0) {
    var cx = +a.slice(9);
    if (CLS12.indexOf(cx) < 0 || CLS12.length < 2) return closeSheet();
    if (
      STU.some(function (st) {
        return st.c === cx;
      })
    ) {
      closeSheet();
      return toast(CLN(cx) + ' has students. Move them first');
    }
    if (
      chgPend(function (x) {
        return x.d.c === cx && (x.op === 'editClass' || x.op === 'delClass');
      }).length
    ) {
      closeSheet();
      return toast('A change to ' + CLN(cx) + ' is already waiting for approval');
    }
    closeSheet();
    return chgSend('delClass', { c: cx, old: CLN(cx), secs: SEC(cx).slice() });
  }
  if (
    a.indexOf('secEdit:') === 0 ||
    a.indexOf('secDel:') === 0 ||
    a.indexOf('secDelOk:') === 0 ||
    a.indexOf('secEditSave:') === 0
  ) {
    var k0 = a.slice(a.indexOf(':') + 1),
      pz = k0.split('-'),
      sc = +pz[0],
      ss = pz.slice(1).join('-'),
      op = a.slice(0, a.indexOf(':')),
      inS = STU.filter(function (x) {
        return x.c === sc && x.s === ss;
      }).length;
    var sst0 = secStream(ss);
    if (op === 'secEdit')
      return sheet(
        '<h2>Edit section ' +
          CLN(sc) +
          '-' +
          ss +
          '</h2><p class="sub">' +
          (sst0 ? esc(stLabel(sst0)) + ' stream. ' : '') +
          'Renaming moves all ' +
          inS +
          ' students with it.</p>' +
          field(
            sst0 ? 'Section letter' : 'Section name',
            input(sst0 ? ss.slice(-1) : ss, 'e.g. A', 'text', 'seNm'),
          ) +
          '<div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="secEditSave:' +
          k0 +
          '">Send for approval</button></div>',
      );
    if (op === 'secEditSave') {
      var se = $('#seNm'),
        nv = se.value.replace(/-/g, '').trim();
      if (nv.length === 1) nv = nv.toUpperCase();
      if (!nv) {
        se.classList.add('err');
        se.focus();
        return toast('Enter the section name');
      }
      if (sst0) {
        if (!/^[A-Z]$/.test(nv)) {
          se.classList.add('err');
          se.focus();
          return toast('Use one letter, like A or B');
        }
        nv = sst0 + ' ' + nv;
      }
      if (
        nv !== ss &&
        SEC(sc).some(function (x) {
          return x.toLowerCase() === nv.toLowerCase();
        })
      ) {
        se.classList.add('err');
        se.focus();
        return toast('Section ' + nv + ' already exists in ' + CLN(sc));
      }
      if (nv === ss) {
        closeSheet();
        return toast('No change');
      }
      if (
        chgPend(function (x) {
          return x.d.c === sc && (x.d.s === ss || x.d.v === nv || x.d.nv === nv);
        }).length
      )
        return toast('A change to this section is already waiting for approval');
      closeSheet();
      return chgSend('editSec', { c: sc, s: ss, nv: nv });
    }
    /* Delete section: deletes straight away, with its students taken off the list (no Transfer and promotion step). A class keeps at least one section. */
    if (op === 'secDel' || op === 'secDelOk') {
      if (SEC(sc).length < 2)
        return toast(CLN(sc) + ' needs at least one section. Delete the class instead');
      if (inS)
        return sheet(
          '<h2>Section ' +
            CLN(sc) +
            '-' +
            ss +
            ' can’t be deleted</h2><p class="sub">It has ' +
            inS +
            ' student' +
            (inS === 1 ? '' : 's') +
            '. Move them to another section first in Transfer and promotion, so their records are kept.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="clsDelGo">Transfer and promotion</button></div>',
        );
      if (op === 'secDel')
        return sheet(
          '<h2>Delete section ' +
            CLN(sc) +
            '-' +
            ss +
            '?</h2><p class="sub">It is removed once the Principal approves. Until then nothing changes.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt dg" data-act="secDelOk:' +
            k0 +
            '">Send delete request</button></div>',
        );
      if (
        chgPend(function (x) {
          return x.d.c === sc && x.d.s === ss;
        }).length
      ) {
        closeSheet();
        return toast('A change to this section is already waiting for approval');
      }
      closeSheet();
      return chgSend('delSec', { c: sc, s: ss });
    }
  }
  if (a.indexOf('stuRm:') === 0) {
    var sx = STU[+a.slice(6)];
    if (!sx) return;
    return sheet(
      '<h2>Remove ' +
        esc(sx.n) +
        '?</h2><p class="sub">' +
        sx.adm +
        ' · ' +
        CLN(sx.c) +
        '-' +
        sx.s +
        ', roll ' +
        sx.k +
        '. The student is taken off this class list and can no longer sign in. Past marks and attendance stay in records.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt dg" data-act="stuRmOk:' +
        sx.i +
        '">Remove student</button></div>',
    );
  }
  if (a.indexOf('stuRmOk:') === 0) {
    var ri = +a.slice(8),
      rx2 = STU[ri];
    if (!rx2) return closeSheet();
    STU.splice(ri, 1);
    STU.forEach(function (x, j) {
      x.i = j;
    });
    S.seg.pmSel = [];
    closeSheet();
    render(true);
    return toast(rx2.n + ' removed from ' + CLN(rx2.c) + '-' + rx2.s);
  }
  if (a.indexOf('addSec:') === 0 && streamsOf(+a.slice(7)).length) {
    var scS = +a.slice(7),
      sts = streamsOf(scS);
    return sheet(
      '<h2>Add section to ' +
        CLN(scS) +
        '</h2><p class="sub">Current sections: ' +
        SEC(scS).join(', ') +
        '</p><div style="display:flex;flex-direction:column;gap:12px">' +
        field(
          'Stream',
          '<select class="in" id="asecSt" style="margin:0">' +
            sts
              .map(function (x) {
                return '<option value="' + esc(x) + '">' + esc(stLabel(x)) + '</option>';
              })
              .join('') +
            STREAMS.filter(function (x) {
              return sts.indexOf(x) < 0;
            })
              .map(function (x) {
                return '<option value="' + x + '">+ New stream: ' + esc(stLabel(x)) + '</option>';
              })
              .join('') +
            '</select>',
        ) +
        field('Section', input(nextLetter(scS, sts[0]), 'e.g. A', 'text', 'asecN')) +
        '</div><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="addSecSave:' +
        scS +
        '">Send for approval</button></div>',
    );
  }
  if (a.indexOf('addSec:') === 0) {
    var sc0 = +a.slice(7),
      cur = SEC(sc0),
      last = cur[cur.length - 1] || '',
      nx = /^[A-Y]$/.test(last) ? String.fromCharCode(last.charCodeAt(0) + 1) : '';
    return sheet(
      '<h2>Add section to ' +
        CLN(sc0) +
        '</h2><p class="sub">Current sections: ' +
        cur.join(', ') +
        '</p>' +
        field('Section name', input(nx, 'e.g. ' + (nx || 'E'), 'text', 'asecN')) +
        '<div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="addSecSave:' +
        sc0 +
        '">Send for approval</button></div>',
    );
  }
  if (a.indexOf('addSecSave:') === 0) {
    var sc1 = +a.slice(11),
      e = $('#asecN'),
      v = e.value.replace(/-/g, '').trim();
    if (v.length === 1) v = v.toUpperCase();
    var stE = $('#asecSt'),
      stN = '';
    if (stE) {
      stN =
        stE.value === '__new'
          ? $('#asecSN').value.replace(/-/g, '').trim().replace(/\s+/g, ' ')
          : stE.value;
      if (!stN) {
        $('#asecSN').classList.add('err');
        $('#asecSN').focus();
        return toast('Enter the stream name');
      }
      stN = stN.charAt(0).toUpperCase() + stN.slice(1);
      if (!/^[A-Z]$/.test(v)) {
        e.classList.add('err');
        e.focus();
        return toast('Section must be one letter, like A or B');
      }
      v = stN + ' ' + v;
    }
    if (!v) {
      e.classList.add('err');
      e.focus();
      return toast('Enter the section name');
    }
    if (
      SEC(sc1).some(function (x) {
        return x.toLowerCase() === v.toLowerCase();
      })
    ) {
      e.classList.add('err');
      e.focus();
      return toast('Section ' + v + ' already exists in ' + CLN(sc1));
    }
    if (
      chgPend(function (x) {
        return x.op === 'addSec' && x.d.c === sc1 && x.d.v.toLowerCase() === v.toLowerCase();
      }).length
    ) {
      e.classList.add('err');
      return toast('Section ' + v + ' is already waiting for approval');
    }
    closeSheet();
    return chgSend('addSec', { c: sc1, v: v });
  }
  if (a.indexOf('addStuTo:') === 0) {
    var p2 = a.slice(9).split('-'),
      c3 = +p2[0];
    S.seg.asC = CLN(c3);
    S.seg.asS = p2.slice(1).join('-');
    S.seg.asN = '';
    S.stack.push('admit');
    return render();
  }
  if (a === 'commSoon') return toast('Coming soon');
  if (a === 'cgNew') {
    S.seg.cg = { id: '', n: '', allT: 0, allN: 0, mem: [], who: 'admin', snd: [], q: '' };
    return go('cgnew');
  }
  if (a.indexOf('cgEdit:') === 0) {
    var ge = CGR.find(function (x) {
      return x.id === a.slice(7);
    });
    if (!ge) return;
    S.seg.cg = {
      id: ge.id,
      n: ge.n,
      allT: ge.allT,
      allN: ge.allN,
      mem: ge.mem.slice(),
      who: ge.who,
      snd: ge.snd.slice(),
      q: '',
    };
    return go('cgnew');
  }
  if (a.indexOf('cgWho:') === 0) {
    S.seg.cg.who = a.slice(6);
    return render(true);
  }
  if (a === 'cgSave') {
    var GC = S.seg.cg,
      nE = $('#cgN'),
      gn = GC.n.trim().replace(/\s+/g, ' ');
    if (!gn) {
      nE.classList.add('err');
      nE.focus();
      return toast('Enter the group name');
    }
    if (
      CGR.some(function (x) {
        return x.id !== GC.id && x.n.toLowerCase() === gn.toLowerCase();
      })
    ) {
      nE.classList.add('err');
      return toast('A group called ' + gn + ' already exists');
    }
    if (!cgMem(GC).length) return toast('Add at least one member');
    if (GC.who === 'sel' && !GC.snd.length)
      return toast('Choose who can send, or pick another option');
    var gv = {
      n: gn,
      allT: GC.allT,
      allN: GC.allN,
      mem: GC.mem.slice(),
      who: GC.who,
      snd: GC.who === 'sel' ? GC.snd.slice() : [],
    };
    S.seg.cg = null;
    if (GC.id) {
      Object.assign(
        CGR.find(function (x) {
          return x.id === GC.id;
        }),
        gv,
      );
      S.stack.pop();
      render();
      return toast('Group settings saved');
    }
    var gid = 'g' + Date.now().toString(36);
    CGR.unshift(Object.assign({ id: gid, by: cgMe(), m: [] }, gv));
    S.stack[S.stack.length - 1] = 'cgchat:' + gid;
    render();
    return toast('Group created: ' + gn);
  }
  if (a.indexOf('cgSend:') === 0) {
    var gs = CGR.find(function (x) {
        return x.id === a.slice(7);
      }),
      te = $('#cgT');
    if (!gs || !te) return;
    var tv = te.value.trim();
    if (!tv) {
      te.focus();
      return;
    }
    if (!cgCan(gs)) return toast('You can’t send messages in this group');
    gs.m.push({ w: cgMe(), t: tv, at: nowAt() });
    render(true);
    var mm = $('#main');
    if (mm) mm.scrollTop = mm.scrollHeight;
    var t2 = $('#cgT');
    if (t2) t2.focus();
    return;
  }
  if (a.indexOf('saDay:') === 0) {
    saKeep();
    var D0 = S.seg.sa,
      dy = a.slice(6),
      di = D0.d.indexOf(dy);
    if (di > -1) D0.d.splice(di, 1);
    else D0.d.push(dy);
    D0.d.sort(function (x, y) {
      return DAYS7.indexOf(x) - DAYS7.indexOf(y);
    });
    return render(true);
  }
  if (a.indexOf('saSave:') === 0) {
    saKeep();
    var D1 = S.seg.sa,
      k1 = a.slice(7);
    if (!D1.t) {
      var tq = $('#saT');
      if (tq) tq.classList.add('err');
      return toast('Choose a teacher');
    }
    if (D1.d.length !== D1.n)
      return toast(
        'Choose ' +
          D1.n +
          ' day' +
          (D1.n > 1 ? 's' : '') +
          ' for ' +
          D1.n +
          ' period' +
          (D1.n > 1 ? 's' : '') +
          ' a week',
      );
    if (!D1.s || !D1.e || D1.e <= D1.s) return toast('End time must be after the start time');
    if (saClash(D1)) return toast(D1.t + ' is busy at that time. Choose another time or teacher');
    SUBJA[k1] = { o: D1.o, t: D1.t, n: D1.n, d: D1.d.slice(), p: D1.p, s: D1.s, e: D1.e };
    delete S.seg.sa;
    S.stack.pop();
    render();
    return toast(k1.split('|')[1] + ' saved: ' + D1.t + ', ' + D1.n + ' a week, ' + t12(D1.s));
  }
  /* add subjects to a class: only which subjects the class has. Tap one or more, or type others (comma separated). */
  /* Subjects of a class or stream. Keys are "class~stream" ("8~" for a class without streams).
    The list offered comes from the catalogue for that class or stream; typed subjects become custom subjects. Duplicates are ignored. */
  if (a.indexOf('sst:') === 0) {
    var qs = a.slice(4).split('|');
    S.seg.sst = qs[1];
    S.stack[S.stack.length - 1] = 'setsubj:' + qs[0] + '|' + qs[1];
    return render(true);
  }
  if (a.indexOf('subAdd:') === 0) {
    var q1 = a.slice(7).split('~'),
      sc1 = +q1[0],
      st1 = q1[1] || '',
      have = subjFor(sc1, st1 || undefined),
      bs1 = subBasic(sc1, st1),
      so = subCat(st1).filter(function (x) {
        return !have.some(function (y) {
          return y.toLowerCase() === x.toLowerCase();
        });
      });
    bs1.forEach(function (x) {
      if (
        so.indexOf(x) < 0 &&
        !have.some(function (y) {
          return y.toLowerCase() === x.toLowerCase();
        })
      )
        so.push(x);
    });
    so.sort(function (x, y) {
      return (bs1.indexOf(y) > -1) - (bs1.indexOf(x) > -1);
    });
    return sheet(
      '<h2>Add subjects</h2><p class="sub">' +
        CLN(sc1) +
        (st1 ? ', ' + esc(stLabel(st1)) + ' stream' : ', all sections') +
        '. Tap every subject it has.</p>' +
        (so.length
          ? '<div class="dd" style="margin-bottom:12px"><button type="button" class="in ddb" data-act="sbDD" aria-haspopup="listbox" aria-expanded="true" style="margin:0">' +
            ic('book') +
            '<span id="sbTxt" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
            sbTxt(
              so.filter(function (x) {
                return bs1.indexOf(x) > -1;
              }),
            ) +
            '</span><svg class="i s ddc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
            '<div class="ddl msel" id="sbChips" role="listbox" aria-multiselectable="true" aria-label="Subjects" style="position:static;box-shadow:none;margin-top:6px">' +
            so
              .map(function (x) {
                var b = bs1.indexOf(x) > -1;
                return (
                  '<button type="button" role="option" aria-selected="' +
                  b +
                  '" class="' +
                  (b ? 'on' : '') +
                  '" data-act="sbTog" data-sb="' +
                  esc(x) +
                  '" style="justify-content:flex-start;text-align:left' +
                  (b ? ';font-weight:700' : '') +
                  '"><span class="cbx"><svg class="i s" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></span>' +
                  esc(x) +
                  (b
                    ? '<small class="faint" style="margin-left:auto;font-weight:600">Basic</small>'
                    : '') +
                  '</button>'
                );
              })
              .join('') +
            '</div></div>'
          : '<p class="faint" style="margin:0 2px 12px">Every suggested subject is already added. Type others below.</p>') +
        field('Other subjects (optional)', input('', 'e.g. Robotics Lab, French', 'text', 'sbN')) +
        '<div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="subAddOk:' +
        sc1 +
        '~' +
        st1 +
        '">Add subjects</button></div>',
    );
  }
  if (a === 'sbTog') {
    if (el) {
      var on1 = el.classList.toggle('on');
      el.setAttribute('aria-selected', on1);
      var tx1 = $('#sbTxt');
      if (tx1)
        tx1.innerHTML = sbTxt(
          [].map.call(document.querySelectorAll('#sbChips .on[data-sb]'), function (b) {
            return b.dataset.sb;
          }),
        );
    }
    return;
  }
  if (a === 'sbDD') {
    var l1 = $('#sbChips');
    if (l1) {
      l1.hidden = !l1.hidden;
      if (el) el.setAttribute('aria-expanded', !l1.hidden);
    }
    return;
  }
  if (a.indexOf('subAddOk:') === 0) {
    var q2 = a.slice(9).split('~'),
      sc2 = +q2[0],
      st2 = q2[1] || '',
      pick = [].map.call(document.querySelectorAll('#sbChips .on[data-sb]'), function (x) {
        return x.dataset.sb;
      }),
      known = SUB_GEN.concat(SUB_STR.Science, SUB_STR.Commerce, SUB_STR.Arts, SUBJ_CUSTOM, SUBJ);
    ($('#sbN').value || '').split(',').forEach(function (x) {
      x = x
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[|:~<>"]/g, '');
      if (!x) return;
      var k = known.find(function (y) {
        return y.toLowerCase() === x.toLowerCase();
      });
      pick.push(k || x.charAt(0).toUpperCase() + x.slice(1));
    });
    var cur2 = subjFor(sc2, st2 || undefined).slice(),
      added = pick.filter(function (x, i) {
        return (
          pick.findIndex(function (y) {
            return y.toLowerCase() === x.toLowerCase();
          }) === i &&
          !cur2.some(function (y) {
            return y.toLowerCase() === x.toLowerCase();
          })
        );
      });
    if (!added.length) {
      var ni = $('#sbN');
      if (ni && ni.value.trim()) ni.classList.add('err');
      return toast(
        pick.length
          ? 'Already added to ' + CLN(sc2) + (st2 ? ' ' + stLabel(st2) : '')
          : 'Tap at least one subject',
      );
    }
    added.forEach(function (x) {
      cur2.push(x);
      if (
        !known.some(function (y) {
          return y.toLowerCase() === x.toLowerCase();
        })
      ) {
        SUBJ_CUSTOM.push(x);
        if (SUBJ.indexOf(x) < 0) SUBJ.push(x);
      }
    });
    if (st2) {
      CSUBJS[sc2] = CSUBJS[sc2] || {};
      CSUBJS[sc2][st2] = cur2;
    } else CSUBJ[sc2] = cur2;
    closeSheet();
    render(true);
    return toast(added.length === 1 ? added[0] + ' added' : added.length + ' subjects added');
  }
  if (a.indexOf('subRm:') === 0) {
    var q3 = a.slice(6).split('~'),
      c3 = +q3[0],
      st3 = q3[1] || '',
      s3 = q3.slice(2).join('~'),
      cur3 = subjFor(c3, st3 || undefined).filter(function (x) {
        return x !== s3;
      });
    if (st3) {
      CSUBJS[c3] = CSUBJS[c3] || {};
      CSUBJS[c3][st3] = cur3;
    } else CSUBJ[c3] = cur3;
    delete SUBJA[c3 + '|' + s3];
    delete S.seg.sa;
    if (curKey().indexOf('subjas:') === 0) S.stack.pop();
    render(true);
    return toast(s3 + ' removed from ' + CLN(c3) + (st3 ? ' ' + stLabel(st3) : ''));
  }
  if (a === 'ttSwap') {
    var cur = S.seg.ttP4 || 'Rahul Deshmukh';
    return sheet(
      '<h2>Change teacher for P4</h2><p class="sub">Class 8-B, Monday, 10:45–11:30, Mathematics</p>' +
        ttMathT()
          .map(function (n, k) {
            var busy = k === 0;
            return (
              '<button class="row" data-act="' +
              (busy ? 'ttBusy' : 'ttPick:' + k) +
              '"><span class="ava">' +
              ini(n) +
              '</span><div class="rm"><h3>' +
              esc(n) +
              '</h3><p>Mathematics</p></div><span class="rt">' +
              (n === cur ? '<span class="st inf">Current</span>' + '<small>' : '') +
              (busy ? '<span class="st bad">Busy, 9-A</span>' : '<span class="st ok">Free</span>') +
              (n === cur ? '</small>' : '') +
              '</span></button>'
            );
          })
          .join('') +
        '<div class="btns" style="margin-top:12px"><button class="bt ol" data-act="close">Cancel</button></div>',
    );
  }
  if (a.indexOf('ttSb:') === 0) {
    var tsv = a.slice(5),
      TS = S.seg.ttSb;
    if (!TS) return;
    var tix = TS.v.indexOf(tsv);
    if (tix > -1) TS.v.splice(tix, 1);
    else TS.v.push(tsv);
    return render(true);
  }
  if (a === 'ttGen') {
    var tcs = ttSel(),
      tk = ttKey(tcs[0], tcs[1]);
    if (!S.seg.ttSb || !S.seg.ttSb.v.length) return toast('Tick at least one subject');
    if (TT[tk])
      return sheet(
        '<h2>Re-create the timetable?</h2><p class="sub">' +
          CLN(tcs[0]) +
          '-' +
          tcs[1] +
          ' gets a new timetable from the ' +
          S.seg.ttSb.v.length +
          ' selected subjects. Changes you made by hand are replaced.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="ttGenY">Re-create</button></div>',
      );
    return act('ttGenY');
  }
  if (a === 'ttGenY') {
    var tc2 = ttSel(),
      all2 = subjFor(tc2[0], secStream(tc2[1]) || undefined),
      sv2 = S.seg.ttSb.v.filter(function (x) {
        return all2.indexOf(x) > -1;
      });
    ttGen(tc2[0], tc2[1], sv2);
    closeSheet();
    var ncl = ttClash(tc2[0], tc2[1]).length;
    render(true);
    return toast(
      'Timetable created for ' +
        CLN(tc2[0]) +
        '-' +
        tc2[1] +
        (ncl ? ', ' + ncl + ' conflict' + (ncl > 1 ? 's' : '') + ' to fix' : ''),
    );
  }
  if (a === 'ttSave') {
    var E2 = S.seg.tte,
      tc3 = ttSel(),
      tk3 = ttKey(tc3[0], tc3[1]);
    if (!E2 || !TT[tk3]) return act('back');
    var sl3 = ttSlots(tc3[0], tc3[1]);
    if (E2.t && ttBusy(E2.t, E2.d, sl3[E2.i].s, sl3[E2.i].e, tk3))
      return toast(E2.t + ' is busy at that time');
    TT[tk3][E2.d] = TT[tk3][E2.d] || [];
    TT[tk3][E2.d][E2.i] = E2.sb
      ? { sb: E2.sb, t: E2.t, r: (E2.r || '').trim() }
      : { sb: '', t: '', r: '' };
    TTM[tk3] = { st: 'draft' };
    S.seg.tte = null;
    S.ttDay = E2.d;
    S.stack.pop();
    render();
    return toast(DAYFULL[E2.d] + ', period ' + (E2.i + 1) + ' saved');
  }
  if (a === 'ttCfgSave' || a.indexOf('ttPer:') === 0) {
    var cf = ttCfgRead();
    if (typeof cf === 'string') return toast(cf);
    if (a !== 'ttCfgSave') {
      cf.n = Math.max(1, Math.min(12, cf.n + +a.slice(6)));
      if (cf.brA >= cf.n) cf.brA = 0;
      if (cf.luA >= cf.n) cf.luA = 0;
    }
    var ndr = ttApply(cf);
    if (a === 'ttCfgSave') {
      S.stack.pop();
      render();
    } else render(true);
    return toast(
      (a === 'ttCfgSave' ? 'Period settings applied' : cf.n + ' periods a day') +
        (ndr ? '. ' + ndr + ' timetable' + (ndr > 1 ? 's' : '') + ' back to draft' : ''),
    );
  }
  if (a === 'ttCfgReset') {
    var ndr2 = ttApply(null);
    render(true);
    return toast(
      'Using each section’s own timing' +
        (ndr2 ? '. ' + ndr2 + ' timetable' + (ndr2 > 1 ? 's' : '') + ' back to draft' : ''),
    );
  }
  if (a.indexOf('ttSt:') === 0) {
    var sp = a.split(':'),
      Lt = TCH.filter(function (x) {
        return !x.pend;
      }),
      tx = Lt[+sp[2]],
      tkey = tx && tx.n + '|' + S.seg.avD;
    if (!tx) return;
    if (sp[1] === 'r') delete TABS[tkey];
    else TABS[tkey] = sp[1];
    render(true);
    return toast(
      tx.n +
        ': ' +
        (sp[1] === 'a' ? 'absent' : sp[1] === 'p' ? 'present' : 'not marked') +
        ' on ' +
        DAYFULL[S.seg.avD],
    );
  }
  if (a === 'ttSubGo' || a === 'ttSubUndo') {
    var d5 = S.seg.avD,
      nm5 = a === 'ttSubGo' ? (document.getElementById('subT') || {}).value : (S.seg.ttRes || {}).n,
      out5 = [],
      fail5 = [];
    if (!nm5 || !d5) return;
    Object.keys(TT).forEach(function (k) {
      var q = k.split('|'),
        c = +q[0],
        s = q.slice(1).join('|');
      if (CLS12.indexOf(c) < 0 || SEC(c).indexOf(s) < 0) return;
      var sl = ttSlots(c, s);
      (TT[k][d5] || []).forEach(function (x, i) {
        if (!x || !sl[i]) return;
        var lb = CLN(c) + '-' + s + ' P' + (i + 1);
        if (a === 'ttSubUndo') {
          if (x.sub === nm5) {
            x.t = nm5;
            delete x.sub;
            out5.push(lb);
          }
          return;
        }
        if (x.t !== nm5) return;
        var pool = TCH.filter(function (y) {
            return (
              !y.pend && y.n !== nm5 && !ttAbs(y.n, d5) && !ttBusy(y.n, d5, sl[i].s, sl[i].e, '')
            );
          }),
          pick =
            pool.find(function (y) {
              return tsubs(y).indexOf(x.sb) > -1;
            }) || pool[0];
        if (pick) {
          x.sub = x.sub || nm5;
          x.t = pick.n;
          out5.push(lb + ' → ' + pick.n);
        } else fail5.push(lb);
      });
    });
    if (a === 'ttSubUndo') {
      delete TABS[nm5 + '|' + d5];
      S.seg.ttRes = null;
      render(true);
      return toast(
        out5.length + ' period' + (out5.length === 1 ? '' : 's') + ' given back to ' + nm5,
      );
    }
    TABS[nm5 + '|' + d5] = 'a';
    S.seg.subT = nm5;
    S.seg.ttRes = { d: d5, n: nm5, out: out5, fail: fail5 };
    render(true);
    return toast(
      out5.length
        ? out5.length + ' period' + (out5.length > 1 ? 's' : '') + ' reassigned'
        : 'No classes to reassign on ' + DAYFULL[d5],
    );
  }
  if (a === 'ttSubmit') {
    var tc4 = ttSel(),
      tk4 = ttKey(tc4[0], tc4[1]);
    if (!TT[tk4]) return;
    if (ttClash(tc4[0], tc4[1]).length) return toast('Fix the conflicts first');
    var nper = 0,
      nsb = {};
    Object.keys(TT[tk4]).forEach(function (dd) {
      TT[tk4][dd].forEach(function (x) {
        if (x && x.sb) {
          nper++;
          nsb[x.sb] = 1;
        }
      });
    });
    var taid = 'APR-TT-' + Date.now().toString(36).toUpperCase().slice(-6);
    APPROVALS.unshift({
      id: taid,
      tag: 'Timetable',
      type: 'Timetable, ' + CLN(tc4[0]) + '-' + tc4[1],
      by: 'Kavita Joshi',
      role: 'Admin',
      scope: CLN(tc4[0]) + '-' + tc4[1] + ', ' + SCHOOL.year,
      cls: CLN(tc4[0]) + '-' + tc4[1],
      date: nowAt(),
      status: 'pending',
      detail:
        'Weekly timetable for ' +
        CLN(tc4[0]) +
        '-' +
        tc4[1] +
        ': ' +
        nper +
        ' periods a week over ' +
        ttDays().length +
        ' days, ' +
        Object.keys(nsb).length +
        ' subjects (' +
        Object.keys(nsb).join(', ') +
        '). No teacher conflicts.',
      docs: '—',
      ttk: tk4,
    });
    TTM[tk4] = { st: 'sent', apr: taid };
    render(true);
    return toast('Timetable sent to Principal and VP for approval');
  }
  if (a === 'ttBusy') return toast('Rahul Deshmukh is teaching 9-A at 10:45');
  if (a.indexOf('ttPick:') === 0) {
    var nm = ttMathT()[+a.slice(7)];
    S.seg.ttP4 = nm;
    closeSheet();
    render();
    return toast(nm + ' assigned to period 4. Conflict fixed');
  }
  if (a === 'ttAddSave') {
    var q = document.querySelectorAll('#main select'),
      tv = q[6] ? q[6].value.split(',')[0] : '';
    if (
      q[1] &&
      q[1].value === '8' &&
      q[2].value === 'B' &&
      q[3].value === 'Monday' &&
      q[4].value === '4' &&
      tv
    ) {
      if (tv === 'Rahul Deshmukh')
        return toast('Rahul Deshmukh is busy with 9-A at 10:45. Choose another teacher');
      S.seg.ttP4 = tv;
    }
    S.stack.pop();
    render();
    return toast('Period saved to draft timetable');
  }
  if (a === 'fsDone') {
    var iss0 = setupIssues();
    if (iss0.length) {
      if (curKey() !== 'setreview') {
        S.stack.push('setreview');
        render();
      }
      return toast(iss0[0]);
    }
  }
  if (a === 'fsDone') {
    FS.pending = false;
    fsSave();
    S.tab = 'home';
    S.stack = ['onboard'];
    render();
    return toast('Setup complete');
  }
  if (a === 'onbDone') {
    FS.onb = true;
    fsSave();
    S.tab = 'home';
    S.stack = [];
    return render();
  }
  if (a.indexOf('setCgo:') === 0) {
    S.seg.setC = +a.slice(6);
    return go('setclass:' + a.slice(6));
  }
  if (a.indexOf('chgOpen:') === 0) {
    var cx0 = chgMine().find(function (y) {
      return y.id === a.slice(8);
    });
    if (!cx0) return;
    var csm = {
      pending: ['wait', 'Pending'],
      approved: ['ok', 'Approved'],
      rejected: ['no', 'Rejected'],
    }[cx0.status];
    return sheet(
      '<h2>' +
        CHG_OP[cx0.op] +
        '</h2><p class="sub">' +
        esc(chgDetail(cx0)) +
        '</p><div class="kv"><span>Status</span><b>' +
        window.st(csm[0], csm[1]) +
        '</b></div><div class="kv"><span>Sent</span><b>' +
        cx0.at +
        '</b></div>' +
        (cx0.status !== 'pending'
          ? '<div class="kv"><span>Decided by</span><b>' + esc(cx0.by2 || '—') + '</b></div>'
          : '') +
        (cx0.status === 'rejected'
          ? '<div class="kv"><span>Reason</span><b>' +
            esc(cx0.reason || 'No reason given') +
            '</b></div>'
          : '') +
        '<div class="btns">' +
        (cx0.status === 'approved'
          ? '<button class="bt ol" data-act="close">Close</button>'
          : '<button class="bt ol" data-act="chgDrop:' +
            cx0.id +
            '">Withdraw</button>' +
            (cx0.status === 'rejected'
              ? '<button class="bt" data-act="chgEdit:' + cx0.id + '">Edit and send again</button>'
              : '<button class="bt" data-act="chgBypass:' +
                cx0.id +
                '">Approve now (prototype)</button>')) +
        '</div>',
    );
  }
  if (a.indexOf('chgBypass:') === 0) return chgBypass(a.slice(10));
  if (a.indexOf('chgDrop:') === 0) {
    var dx = CHG.find(function (y) {
      return y.id === a.slice(8);
    });
    if (!dx) return closeSheet();
    var dap = APPROVALS.find(function (r) {
      return r.id === dx.apr;
    });
    if (dap && dap.status === 'pending') APPROVALS.splice(APPROVALS.indexOf(dap), 1);
    CHG.splice(CHG.indexOf(dx), 1);
    closeSheet();
    render(true);
    return toast('Request withdrawn');
  }
  if (a.indexOf('chgEdit:') === 0) {
    var ex0 = CHG.find(function (y) {
      return y.id === a.slice(8);
    });
    if (!ex0) return;
    var d0 = ex0.d,
      f = [];
    if (ex0.op === 'addClass' || ex0.op === 'editClass')
      f.push(field('Class name', input(d0.nm, 'e.g. Class 3', 'text', 'cgN')));
    if (ex0.op === 'addClass' || (ex0.op === 'editClass' && d0.sl))
      f.push(
        field(
          d0.strm ? 'Stream sections' : 'Sections',
          input(
            d0.sl.join(', '),
            d0.strm ? 'e.g. Science A, Commerce A' : 'e.g. A, B, C',
            'text',
            'cgS',
          ),
        ),
      );
    if (ex0.op === 'addSec') f.push(field('Section', input(d0.v, 'e.g. D', 'text', 'cgS')));
    if (ex0.op === 'editSec')
      f.push(field('New section name', input(d0.nv, 'e.g. B', 'text', 'cgS')));
    return sheet(
      '<h2>Edit and send again</h2><p class="sub">Rejected: ' +
        esc(ex0.reason || 'No reason given') +
        '</p><div style="display:flex;flex-direction:column;gap:12px">' +
        (f.join('') || '<p class="faint">Nothing to change. Send the same request again.</p>') +
        '</div><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="chgRe:' +
        ex0.id +
        '">Send for approval</button></div>',
    );
  }
  if (a.indexOf('chgRe:') === 0) {
    var rx0 = CHG.find(function (y) {
      return y.id === a.slice(6);
    });
    if (!rx0) return closeSheet();
    var nd = JSON.parse(JSON.stringify(rx0.d)),
      nE0 = $('#cgN'),
      sE0 = $('#cgS'),
      bad0 = function (e, m) {
        if (e) {
          e.classList.add('err');
          e.focus();
        }
        return toast(m);
      };
    if (nE0) {
      var nv0 = nE0.value.trim().replace(/\s+/g, ' ');
      if (/^\d+$/.test(nv0)) nv0 = 'Class ' + nv0;
      if (!nv0) return bad0(nE0, 'Enter the class name');
      if (
        CLS12.some(function (c) {
          return c !== nd.c && CLN(c).toLowerCase() === nv0.toLowerCase();
        })
      )
        return bad0(nE0, nv0 + ' already exists');
      nd.nm = nv0;
      if (rx0.op === 'addClass') {
        var cm0 = /^Class (\d+)$/i.exec(nv0);
        nd.cn = cm0 && +cm0[1] >= 1 && +cm0[1] <= 12 ? +cm0[1] : 0;
        nd.strm = nd.cn === 11 || nd.cn === 12;
      }
    }
    if (sE0 && (rx0.op === 'addClass' || rx0.op === 'editClass')) {
      var ps = chgSecParse(sE0.value, nd.strm);
      if (ps.bad) return bad0(sE0, 'Use stream sections like Science A, Commerce A or Arts A');
      if (!ps.L.length) return bad0(sE0, 'Enter at least one section');
      nd.sl = ps.L;
    }
    if (sE0 && (rx0.op === 'addSec' || rx0.op === 'editSec')) {
      var sv0 = sE0.value.replace(/-/g, '').trim();
      if (sv0.length === 1) sv0 = sv0.toUpperCase();
      var ost = secStream(rx0.op === 'addSec' ? nd.v : nd.s);
      if (ost && /^[A-Z]$/.test(sv0)) sv0 = ost + ' ' + sv0;
      if (!sv0) return bad0(sE0, 'Enter the section name');
      if (
        SEC(nd.c).some(function (z) {
          return z !== nd.s && z.toLowerCase() === sv0.toLowerCase();
        })
      )
        return bad0(sE0, 'Section ' + sv0 + ' already exists');
      if (rx0.op === 'addSec') nd.v = sv0;
      else nd.nv = sv0;
    }
    closeSheet();
    return chgSend(rx0.op, nd, rx0);
  }
  if (a.indexOf('setC:') === 0) {
    S.seg.setC = +a.slice(5);
    return render(true);
  }
  if (a.indexOf('setDay:') === 0) {
    var dk = a.slice(7);
    SETUP.days[dk] = SETUP.days[dk] ? 0 : 1;
    if (
      !DAYS7.some(function (d) {
        return SETUP.days[d];
      })
    ) {
      SETUP.days[dk] = 1;
      return toast('Keep at least one school day');
    }
    return render(true);
  }
  if (a.indexOf('setTog:') === 0) {
    var tk = a.slice(7);
    SETUP[tk] = !SETUP[tk];
    return render(true);
  }
  if (a.indexOf('tpOpen:') === 0) {
    var tid = a.slice(7),
      hv = $('#' + tid).value || '08:00',
      hp = hv.split(':'),
      hh = +hp[0],
      mmv = hp[1];
    S.seg.tp = { id: tid, h: hh % 12 || 12, m: mmv, ap: hh < 12 ? 'AM' : 'PM' };
    return render(true);
  }
  if (a.indexOf('tpH:') === 0 || a.indexOf('tpM:') === 0 || a.indexOf('tpA:') === 0) {
    var T = S.seg.tp;
    if (!T) return;
    var tv = a.slice(4);
    if (a[2] === 'H') T.h = +tv;
    else if (a[2] === 'M') T.m = tv;
    else T.ap = tv;
    return render(true);
  }
  if (a === 'tpCancel') {
    S.seg.tp = null;
    return render(true);
  }
  if (a === 'tpOk') {
    var T2 = S.seg.tp;
    if (!T2) return;
    var h24 = (T2.h % 12) + (T2.ap === 'PM' ? 12 : 0),
      val = String(h24).padStart(2, '0') + ':' + T2.m;
    tpSet(T2.id, val);
    S.seg.tp = null;
    return render(true);
  }
  if (a === 'tmAdd') {
    var Dt = sdDraft();
    if (Dt.tim.length < 8) Dt.tim.push({ id: '', n: '', from: Dt.tim[0].from, to: Dt.tim[0].to });
    render(true);
    var nn = $('#tmN' + (Dt.tim.length - 1));
    if (nn) nn.focus();
    return;
  }
  if (a.indexOf('tmDel:') === 0) {
    var Dd0 = sdDraft(),
      ti0 = +a.slice(6),
      z0 = Dd0.tim[ti0];
    if (!z0 || !ti0) return;
    var u0 = z0.id ? timUsers(z0.id) : [];
    if (u0.length) return toast('Used by ' + u0.join(', ') + '. Give them another timing first');
    Dd0.tim.splice(ti0, 1);
    return render(true);
  }
  if (a === 'ssAdd') {
    var Ds = sdDraft();
    Ds.stf.push({ id: '', n: '', from: '09:00', to: '17:00', who: 'Teaching staff', full: false });
    return render(true);
  }
  if (a.indexOf('ssDel:') === 0) {
    sdDraft().stf.splice(+a.slice(6), 1);
    return render(true);
  }
  if (a === 'setDaysSave') {
    var D1 = sdDraft(),
      chk = function (L, pre, what) {
        var seen = {};
        for (var q = 0; q < L.length; q++) {
          var z = L[q],
            nm = (z.n || '').trim();
          if (!nm) {
            var ne = $('#' + pre + 'N' + q);
            if (ne) {
              ne.classList.add('err');
              ne.focus();
            }
            return 'Enter a name for ' + what + ' ' + (q + 1);
          }
          if (seen[nm.toLowerCase()]) {
            var ne2 = $('#' + pre + 'N' + q);
            if (ne2) ne2.classList.add('err');
            return 'Two ' + what + 's are called ' + nm;
          }
          seen[nm.toLowerCase()] = 1;
          if (!z.from || !z.to || z.to <= z.from) {
            var te = tpEl(pre + 'T' + q);
            if (te) te.classList.add('err');
            return 'End time must be after start time for ' + nm;
          }
        }
        return '';
      };
    var e1 = chk(D1.tim, 'tm', 'student timing');
    if (!e1)
      D1.stf.forEach(function (z, q) {
        if (!e1 && (!z.from || !z.to || z.to <= z.from)) {
          var te = tpEl('ssT' + q);
          if (te) te.classList.add('err');
          e1 = 'End time must be after start time for ' + z.who;
        }
      });
    if (e1) return toast(e1);
    var nid = function (p, i) {
      return p + Date.now().toString(36) + i;
    };
    SETUP.tim = D1.tim.map(function (z, i) {
      return { id: z.id || nid('t', i), n: z.n.trim(), from: z.from, to: z.to };
    });
    SETUP.stf = D1.stf.map(function (z, i) {
      return {
        id: z.id || nid('s', i),
        n: z.who,
        from: z.from,
        to: z.to,
        who: z.who,
        full: !!z.full,
      };
    });
    SETUP.from = SETUP.tim[0].from;
    SETUP.to = SETUP.tim[0].to;
    SETUP.slots = SETUP.tim.slice(1).map(function (z) {
      return { n: z.n, from: z.from, to: z.to };
    });
    FS.days = true;
    fsSave();
    delete S.seg.sd;
    S.stack.pop();
    render();
    return toast(
      'Saved: ' +
        daysLine() +
        ', ' +
        SETUP.tim.length +
        ' student and ' +
        SETUP.stf.length +
        ' staff timing' +
        (SETUP.stf.length === 1 ? '' : 's'),
    );
  }
  if (a.indexOf('calOpen:') === 0) {
    var ck = a.slice(8);
    if (S.seg.cal && S.seg.cal.k === ck) {
      S.seg.cal = null;
      return render(true);
    }
    var Dd = syDraft(),
      cvs = CALK[ck] ? CALK[ck].get() : Dd.e,
      now = new Date(),
      cv = cvs ? new Date(cvs + 'T00:00:00') : now;
    if (ck !== 'syE') {
      if (isoD(cv) < calMin(ck)) cv = exDt(calMin(ck));
      S.seg.cal = { k: ck, y: cv.getFullYear(), m: cv.getMonth() };
    } else {
      var emn = syEndMin(),
        cy = cv.getFullYear();
      if (cy * 12 + 11 < emn) cy = Math.floor(emn / 12);
      S.seg.cal = { k: ck, y: cy };
    }
    return render(true);
  }
  if (a.indexOf('calV:') === 0) {
    if (S.seg.cal) S.seg.cal.v = a.slice(5) || null;
    return render(true);
  }
  if (a.indexOf('calY:') === 0) {
    var CY = S.seg.cal;
    if (CY) {
      CY.y = +a.slice(5);
      CY.v = 'm';
      var lo0 = calMin(CY.k),
        mn0 = +lo0.slice(0, 4) * 12 + +lo0.slice(5, 7) - 1;
      if (CY.y * 12 + CY.m < mn0) CY.m = mn0 % 12;
    }
    return render(true);
  }
  if (a.indexOf('calMo:') === 0) {
    var CM = S.seg.cal;
    if (CM) {
      CM.m = +a.slice(6);
      CM.v = null;
    }
    return render(true);
  }
  if (a.indexOf('calNav:') === 0) {
    var C = S.seg.cal,
      st = +a.slice(7);
    if (!C) return;
    if (C.k !== 'syE') {
      var nd = new Date(C.y, C.m + st, 1);
      C.y = nd.getFullYear();
      C.m = nd.getMonth();
    } else C.y += st;
    return render(true);
  }
  if (a.indexOf('calPick:') === 0) {
    var pv = a.slice(8),
      pk = S.seg.cal && S.seg.cal.k;
    if (!CALK[pk] || pv < calMin(pk)) return;
    if (pk === 'pmD') pmSave();
    CALK[pk].set(pv);
    S.seg.cal = null;
    render(true);
    if (pk !== 'syS') return;
    var De = syDraft();
    if (!De.e || De.e <= De.s) {
      var sd2 = new Date(pv + 'T00:00:00');
      De.e = lastDay(sd2.getFullYear() + 1, sd2.getMonth() - 1);
      render(true);
      return toast('Ends on moved to ' + holD(De.e).replace(/^\d+ /, ''));
    }
    return;
  }
  if (a.indexOf('calPickM:') === 0) {
    var pm = a.slice(9).split('-');
    syDraft().e = lastDay(+pm[0], +pm[1]);
    S.seg.cal = null;
    return render(true);
  }
  if (a === 'setYearSave') {
    var ys = syDraft().s,
      ye = syDraft().e,
      yb = function (id, m) {
        var e = $('.calt[data-act="calOpen:' + id + '"]');
        if (e) e.classList.add('err');
        return toast(m);
      };
    if (!ys) return yb('syS', 'Choose the start date');
    if (!ye) return yb('syE', 'Choose the end month');
    if (ye <= ys) return yb('syE', 'The end must be after the start');
    var ylen = (new Date(ye + 'T00:00:00') - new Date(ys + 'T00:00:00')) / 864e5;
    if (ylen < 180 || ylen > 400) return yb('syE', 'An academic year must be 6 to 13 months long');
    if (ye < todayIso())
      return yb('syE', 'These dates have already ended. Choose a current or upcoming year');
    SETUP.start = ys;
    SETUP.end = ye;
    SCHOOL.year = ys.slice(0, 4) + '–' + ye.slice(2, 4);
    FS.year = true;
    fsSave();
    var yst = yrStat();
    S.stack.pop();
    render();
    return toast('Academic year saved · ' + yst[1]);
  }
  if (a === 'setNewYear') {
    var ny = +SETUP.start.slice(0, 4) + 1,
      lbl = ny + '–' + String(ny + 1).slice(2);
    SETUP.newYear = true;
    APPROVALS.unshift({
      id: 'APR-2611-' + String(400 + APPROVALS.length).padStart(4, '0'),
      tag: 'Setup',
      type: 'New academic year ' + lbl,
      by: 'Kavita Joshi',
      role: 'Admin',
      scope: 'Whole school',
      cls: 'All classes',
      date: nowAt(),
      status: 'pending',
      detail:
        'Start academic year ' +
        lbl +
        ' from 1 Apr ' +
        ny +
        '. Students are promoted after annual results.',
      docs: '—',
    });
    render(true);
    return toast('New academic year ' + lbl + ' sent to Principal for approval');
  }
  if (a.indexOf('rpdf:') === 0) {
    repPdf(a.slice(5));
    return;
  }
  if (a.indexOf('attT:') === 0) {
    S.seg.attT = a.slice(5);
    return render(true);
  }
  if (a.indexOf('attC:') === 0) {
    S.seg.attC = +a.slice(5);
    return render(true);
  }
  if (a === 'attRemind') return attRemSheet();
  if (a === 'attRemSend') return attRemSend();
  if (a.indexOf('attRem1:') === 0) return attRem1(a.slice(8));
  if (a === 'hpick') return hpOpen();
  if (a.indexOf('hpd:') === 0) return hpTap(a.slice(4));
  if (a.indexOf('hpm:') === 0) {
    S.hp.m = Math.max(0, Math.min(18, S.hp.m + +a.slice(4)));
    $('#sh').innerHTML = hpHtml();
    return;
  }
  if (a === 'hpclr') {
    S.hp.a = '';
    S.hp.b = '';
    if (S.hp.ds) S.hp.ds = [];
    $('#sh').innerHTML = hpHtml();
    return;
  }
  if (a === 'hpok') return hpApply();
  if (a.indexOf('acm:') === 0) {
    var AC = S.seg.ac;
    if (AC) {
      AC.m = Math.max(-11, Math.min(0, AC.m + +a.slice(4)));
    }
    return render(true);
  }
  if (a.indexOf('acd:') === 0) {
    if (S.seg.ac) S.seg.ac.d = a.slice(4);
    return render(true);
  }
  if (a === 'ciOk') {
    S.seg.ciOk = true;
    render(true);
    return toast('Late check-in approved for Ashok Lanjewar');
  }
  if (a.indexOf('snWhen:') === 0) {
    var HW = S.snF,
      tw = holToday();
    HW.sch = a.slice(7) === '1';
    if (HW.sch) {
      if (!HW.pd || HW.pd <= tw) HW.pd = dPlus(tw, 1);
    } else HW.pd = HW.opd && HW.opd <= tw ? HW.opd : tw;
    if (!HW.ed || HW.ed <= HW.pd) HW.ed = dPlus(HW.pd, 7);
    S.seg.cal = null;
    return render(true);
  }
  if (a === 'snaudd') {
    var bt = document.querySelector('.ddb'),
      ls = document.querySelector('.ddl'),
      op = ls.hidden;
    ls.hidden = !op;
    bt.setAttribute('aria-expanded', op);
    if (op) {
      var cur = ls.querySelector('.on');
      if (cur) cur.focus();
    }
    return;
  }
  if (a.indexOf('snau:') === 0) {
    var H = S.snF;
    H.t = $('#snT').value;
    H.d = $('#snD').value;
    H.au = a.slice(5);
    render(true);
    var b2 = document.querySelector('.ddb');
    if (b2) b2.focus();
    return;
  }
  if (a === 'holsave') {
    holSave();
    var G = S.seg,
      hn = (G.hN || '').trim(),
      ht = G.hT || 'Public holiday',
      mu = !!HOL_MULTI[ht];
    if (!hn) {
      $('#hN').classList.add('err');
      $('#hN').focus();
      return toast('Enter the holiday name');
    }
    var tdy = holToday(),
      ed = G.hEdit != null && curKey().indexOf('holedit:') === 0,
      ho = ed ? HOL[G.hEdit] : null;
    if (G.hF && G.hF < tdy && !(ho && G.hF === ho.f)) {
      $('#hPick').classList.add('err');
      return toast('Choose today or a later date');
    }
    if (mu && G.hTo && G.hTo < tdy && !(ho && G.hTo === ho.to)) {
      $('#hPick').classList.add('err');
      return toast('To date must be today or later');
    }
    if (mu && G.hF && G.hTo && G.hTo < G.hF) {
      $('#hPick').classList.add('err');
      return toast('To date must be on or after From date');
    }
    if (!mu && !ho && G.hDates && G.hDates.length > 1) {
      var dts = G.hDates.slice();
      dts.forEach(function (dd) {
        var h2 = { n: hn, t: ht, a: G.hA || 'Whole school', f: dd, to: '', ds: G.hDs || '' };
        HOL.push(h2);
        var w2 = holWhen(h2);
        reqSend({
          rec: h2,
          tag: 'Holiday',
          type: 'New holiday, ' + hn,
          scope: h2.a,
          cls: w2,
          detail:
            h2.t +
            ': ' +
            hn +
            ', ' +
            w2 +
            ', ' +
            h2.a.toLowerCase() +
            '.' +
            (h2.ds ? ' ' + h2.ds : ''),
        });
      });
      holClear();
      render(true);
      return toast(dts.length + ' holidays sent to Principal and Vice Principal for approval');
    }
    var h = ho || {};
    Object.assign(h, {
      n: hn,
      t: ht,
      a: G.hA || 'Whole school',
      f: G.hF || '',
      to: mu ? G.hTo || '' : '',
      ds: G.hDs || '',
    });
    if (!ho) HOL.push(h);
    var when = holWhen(h),
      rq = {
        rec: h,
        tag: 'Holiday',
        type: (ho ? 'Holiday change, ' : 'New holiday, ') + hn,
        scope: h.a,
        cls: when,
        detail:
          h.t + ': ' + hn + ', ' + when + ', ' + h.a.toLowerCase() + '.' + (h.ds ? ' ' + h.ds : ''),
      };
    holClear();
    if (ho) {
      reqSend(rq);
      S.stack.pop();
      render();
      return toast('Changes sent to Principal and Vice Principal for approval');
    }
    rq.n = hn;
    rq.role = ht;
    rq.info = when + ' · ' + h.a;
    rq.again = 'Holiday';
    rq.fin = 'Added to school calendar';
    rq.finD = 'Shown to everyone after approval';
    return reqShow(rq);
  }
  if (a.indexOf('fsopen:') === 0) {
    fsPick(a.slice(7));
    render();
    $('#main').scrollTop = 0;
    return;
  }
  if (a === 'fssave') {
    var G = S.seg,
      F = G.fs,
      ks = FEE_T.filter(function (k) {
        return k in F;
      });
    if (!ks.length) return toast('Tick at least one fee type');
    var empty = ks.filter(function (k) {
      return !(+F[k] > 0);
    });
    if (empty.length) {
      empty.forEach(function (k) {
        var e = document.querySelector('[data-fsa="' + k + '"]');
        if (e) e.classList.add('err');
      });
      document.querySelector('[data-fsa="' + empty[0] + '"]').focus();
      return toast('Enter the amount for ' + empty[0]);
    }
    var o = {};
    ks.forEach(function (k) {
      o[k] = +F[k];
    });
    var cc = G.fsC;
    FEESTR[cc] = o;
    FSST[cc] = 'pending';
    var det =
      'Fee structure for ' +
      fsL(cc) +
      ', ' +
      SCHOOL.year +
      ': ' +
      ks
        .map(function (k) {
          return k + ' ' + inr(o[k]);
        })
        .join(', ') +
      '. Total ' +
      inr(fsTotal(o)) +
      ' per year.';
    var ex = APPROVALS.find(function (x) {
      return x.fee === cc && x.status === 'pending';
    });
    if (ex) {
      ex.detail = det;
      ex.date = nowAt();
    } else {
      var aid = 'APR-2611-' + String(400 + APPROVALS.length).padStart(4, '0');
      APPROVALS.unshift({
        id: aid,
        tag: 'Finance',
        type: 'Fee structure, ' + fsL(cc),
        by: 'Kavita Joshi',
        role: 'Admin',
        scope: '' + fsL(cc) + ', all sections',
        cls: '' + fsL(cc),
        date: nowAt(),
        status: 'pending',
        detail: det,
        docs: '—',
        fee: cc,
      });
    }
    delete G.fsC;
    delete G.fs;
    delete G.fsAdd;
    render();
    return toast('Fee structure for ' + fsL(cc) + ' sent to Principal for approval');
  }
  if (a === 'fsadd') {
    S.seg.fsAdd = true;
    render(true);
    var ni = $('#fsNew');
    if (ni) ni.focus();
    return;
  }
  if (a === 'fsaddx') {
    S.seg.fsAdd = false;
    return render(true);
  }
  if (a === 'fsaddok') {
    var ni2 = $('#fsNew'),
      nm3 = ni2.value.trim().replace(/\s+/g, ' ');
    if (!nm3) {
      ni2.classList.add('err');
      ni2.focus();
      return toast('Enter the fee name');
    }
    if (!/^[A-Za-z0-9 &()\/.-]+$/.test(nm3)) {
      ni2.classList.add('err');
      return toast('Use letters, numbers and spaces only');
    }
    if (
      FEE_T.some(function (x) {
        return x.toLowerCase() === nm3.toLowerCase();
      })
    ) {
      ni2.classList.add('err');
      return toast(nm3 + ' is already in the list');
    }
    FEE_T.push(nm3);
    S.seg.fs[nm3] = '';
    S.seg.fsAdd = false;
    render(true);
    var na = document.querySelector('[data-fsa="' + nm3 + '"]');
    if (na) na.focus();
    return toast(nm3 + ' added');
  }
  if (a === 'nsList') {
    nsSave();
    S.seg.nsOpen = !S.seg.nsOpen;
    return render(true);
  }
  if (a === 'addNs') {
    var nN = $('#nsN'),
      nG = $('#nsG'),
      nD = $('#nsD'),
      nm2 = nN.value.trim(),
      bad2 = null;
    [
      [nN, nm2, 'Enter the staff name'],
      [nG, nG.value, 'Select gender'],
      [nD, nD.value, 'Select non-teaching staff'],
    ].forEach(function (z) {
      z[0].classList.toggle('err', !z[1]);
      if (!z[1] && !bad2) bad2 = z;
    });
    if (bad2) {
      bad2[0].focus();
      return toast(bad2[2]);
    }
    var gi = Math.max(0, NS_DEPT.indexOf(nD.value)),
      nu = 'sch0001s' + String(CR_SEQ.s++).padStart(4, '0'),
      nr = {
        i: NON.length,
        u: nu,
        pw: admPass(),
        n: nm2,
        gi: gi,
        role: NGR[gi][2],
        p: true,
        g: nG.value,
      };
    NON.push(nr);
    var ng = nG.value;
    delete S.seg.nsN;
    delete S.seg.nsG;
    S.seg.nsOpen = true;
    return reqShow({
      rec: nr,
      tag: 'Staff',
      type: 'Non-teaching staff addition',
      scope: NS_DEPT[gi] + ' department',
      cls: NS_DEPT[gi],
      detail: 'New staff: ' + nm2 + ' (' + ng + '), ' + NGR[gi][2] + ', ' + NS_DEPT[gi] + '.',
      n: nm2,
      role: 'Non-Teaching Staff',
      g: ng,
      info: NGR[gi][2] + ', ' + NS_DEPT[gi],
      again: 'Staff',
    });
  }
  if (a.indexOf('rqcp:') === 0) {
    var rr = S.req && S.req.rec;
    if (!rr) return;
    var w = a.slice(5);
    return copyText(
      w === 'u'
        ? rr.u
        : w === 'p'
          ? rr.pw
          : BRAND.name +
            ' login for ' +
            S.req.n +
            ' (' +
            S.req.role +
            ')\nSchool: ' +
            SCHOOL.name +
            '\nUsername: ' +
            rr.u +
            '\nPassword: ' +
            rr.pw,
      w === 'u' ? 'Username copied' : w === 'p' ? 'Password copied' : 'Login details copied',
    );
  }
  if (a === 'rqdone') {
    S.req = null;
    S.stack.splice(-2, 2);
    return render();
  }
  if (a === 'rqagain') {
    S.req = null;
    S.stack.pop();
    return render();
  }
  if (a === 'crcp:u' || a === 'crcp:p') {
    var cr = S.cred;
    return copyText(
      a === 'crcp:u' ? cr.u : cr.p,
      (a === 'crcp:u' ? 'Username' : 'Password') + ' copied',
    );
  }
  if (a.indexOf('crsh:') === 0) {
    var cr2 = S.cred,
      txt = credText(cr2),
      how = a.slice(5),
      enc = encodeURIComponent(txt);
    if (how === 'wa') {
      window.open('https://wa.me/?text=' + enc, '_blank');
      return;
    }
    if (how === 'sms') {
      location.href = 'sms:?&body=' + enc;
      return;
    }
    if (how === 'mail') {
      location.href =
        'mailto:?subject=' +
        encodeURIComponent(BRAND.name + ' login for ' + cr2.n) +
        '&body=' +
        enc;
      return;
    }
    if (how === 'more' && navigator.share) {
      navigator.share({ title: BRAND.name + ' login', text: txt }).catch(function () {});
      return;
    }
    return copyText(txt, 'Login details copied');
  }
  if (a === 'crdone') {
    S.cred = null;
    S.stack.splice(-2, 2);
    return render();
  }
  if (a === 'cragain') {
    S.cred = null;
    S.stack.pop();
    return render();
  }
  if (a === 'asList') {
    S.seg.asN = $('#asN').value;
    S.seg.asOpen = !S.seg.asOpen;
    return render(true);
  }
  /* ######################################################################
   ADMIN SECTION · BUTTON ACTIONS · END
   ###################################################################### */
  if (a === 'checkin') {
    S.checkedIn = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    render(true);
    return toast('Checked in');
  }
  if (a.indexOf('snup:') === 0) {
    var ni = a.slice(5),
      nx = ni === 'new' ? null : SNOT[+ni];
    var tdy2 = holToday();
    S.snF = nx
      ? {
          i: +ni,
          t: nx.t,
          d: nx.d,
          f: nx.f,
          sz: nx.sz,
          au: nx.au,
          pd: nx.pd,
          ed: nx.ed,
          opd: nx.pd,
          sch: nx.pd > tdy2,
        }
      : { i: '', t: '', d: '', f: '', sz: '', au: 'All Students', pd: tdy2, ed: dPlus(tdy2, 7) };
    return go('snedit');
  }
  if (a.indexOf('sndel:') === 0) {
    var dp = a.slice(6).split('|'),
      dn = SNOT.splice(+dp[0], 1)[0];
    if (dp[1] === 'back') {
      S.snF = null;
      S.stack.pop();
    }
    render(true);
    return toast('Notice deleted: ' + dn.t);
  }
  if (a === 'snview' || a === 'snsave' || a.indexOf('snfile:') === 0) {
    var H = S.snF;
    H.t = $('#snT').value;
    H.d = $('#snD').value;
    H.au = $('#snA').value;
    if (a === 'snview') return toast('Opening ' + H.f);
    if (a.indexOf('snfile:') === 0) {
      if (a.slice(7)) {
        H.f = (H.t.trim() || 'Notice').replace(/\W+/g, '_').replace(/_+$/, '') + '.pdf';
        H.sz = '1.4 MB';
      } else {
        H.f = '';
        H.sz = '';
      }
      return render(true);
    }
    var bad = false;
    [
      ['#snT', H.t.trim()],
      ['#snD', H.d.trim()],
    ].forEach(function (z) {
      if (!z[1]) {
        $(z[0]).classList.add('err');
        bad = true;
      }
    });
    if (bad) return toast('Title and description are required');
    if (!H.sch) H.pd = H.opd && H.opd <= holToday() ? H.opd : holToday();
    if (!H.pd) {
      calErr('snP');
      return toast('Select the publish date');
    }
    if (H.pd < snPMin(H)) {
      calErr('snP');
      return toast(
        H.sch ? 'Choose a date after today to schedule' : 'Publish date must be today or later',
      );
    }
    if (!H.ed) {
      calErr('snE');
      return toast('Select the expiry date');
    }
    if (H.ed <= H.pd) {
      calErr('snE');
      return toast('Expiry date must be after the publish date');
    }
    var rec = { t: H.t.trim(), d: H.d.trim(), f: H.f, sz: H.sz, au: H.au, pd: H.pd, ed: H.ed };
    if (H.i === '') {
      SNOT.unshift(rec);
    } else {
      SNOT[H.i] = rec;
    }
    S.snF = null;
    toast(
      rec.pd > holToday()
        ? 'Notice scheduled for ' + snDate(rec.pd) + ' · ' + rec.au
        : (H.i === '' ? 'Notice sent to ' : 'Notice updated for ') + rec.au,
    );
    return act('back');
  }
  if (a.indexOf('syup:') === 0) {
    var si = a.slice(5),
      sx = si === 'new' ? null : SYL[+si];
    S.syF = sx
      ? {
          i: +si,
          t: sx.t,
          d: sx.d,
          c: sx.c,
          s: sx.s,
          f: sx.t.replace(/\W+/g, '_') + '.' + sx.ty.toLowerCase(),
          dl: true,
        }
      : { i: '', t: '', d: '', c: 10, s: 'Mathematics', f: '', dl: true };
    return go('syup');
  }
  if (a.indexOf('sydel:') === 0) {
    var dx = SYL.splice(+a.slice(6), 1)[0];
    render(true);
    return toast('Deleted: ' + dx.t);
  }
  if (a.indexOf('sydown:') === 0) {
    var dw = SYL[+a.slice(7)];
    dw.dl++;
    render(true);
    return toast('Downloading ' + dw.t + ' (' + dw.sz + ')');
  }
  if (/^sy(c|s|file|save):/.test(a)) {
    var G = S.syF;
    G.t = $('#syT').value;
    G.d = $('#syD').value;
    G.dl = $('#syDL').checked;
    if (a.indexOf('syc:') === 0) {
      G.c = +a.slice(4);
      return render(true);
    }
    if (a.indexOf('sys:') === 0) {
      G.s = a.slice(4);
      return render(true);
    }
    if (a.indexOf('syfile:') === 0) {
      G.f = a.slice(7) ? (G.t.trim() || 'Syllabus').replace(/\W+/g, '_') + '.pdf' : '';
      return render(true);
    }
    var pub = a === 'sysave:pub';
    if (!G.t.trim()) {
      $('#syT').classList.add('err');
      return toast('Enter a topic or document title');
    }
    if (pub && !G.f) return toast('Choose a file to publish');
    var rec = {
      t: G.t.trim(),
      d: G.d.trim() || 'Syllabus document',
      ty: /\.ppt/.test(G.f) ? 'PPT' : 'PDF',
      s: G.s,
      c: G.c,
      dt: '26 Nov 2026',
      dl: 0,
      sz: '1.0 MB',
      ok: pub,
    };
    if (G.i === '') {
      SYL.unshift(rec);
    } else {
      rec.dl = SYL[G.i].dl;
      rec.sz = SYL[G.i].sz;
      rec.dt = SYL[G.i].dt;
      SYL[G.i] = rec;
    }
    S.syF = null;
    toast(pub ? 'Syllabus published to Class ' + rec.c + ' students' : 'Saved as draft');
    return act('back');
  }
  if (a.indexOf('exf:') === 0) {
    S.seg.exf = a.slice(4);
    return render(true);
  }
  if (a.indexOf('exw:') === 0) {
    S.seg.exw = (S.seg.exw || 0) + +a.slice(4);
    return render(true);
  }
  if (a.indexOf('exsel:') === 0) {
    S.seg.exsel = a.slice(6);
    return render(true);
  }
  if (a.indexOf('exm:') === 0) {
    var xp = a.split(':'),
      xk = 'exm' + xp[1];
    S.seg[xk] = (S.seg[xk] || 0) + +xp[2];
    return render(true);
  }
  if (a === 'exadd' || a === 'exsave' || a.indexOf('exdel:') === 0) {
    var F = S.exF;
    F.n = $('#exN').value === '__o' ? $('#exNo').value.trim() : $('#exN').value;
    F.c = $('#exC').value;
    F.s = $('#exS').value;
    if (a.indexOf('exdel:') === 0) {
      F.rows.splice(+a.slice(6), 1);
      return render(true);
    }
    if (a === 'exadd') {
      var su = $('#exSub').value,
        dt = $('#exD').value,
        tm = $('#exT').value;
      if (tm === 'custom') {
        var ts = $('#exTs').value,
          te = $('#exTe').value;
        if (!ts || !te || te <= ts) {
          [
            ['#exTs', ts],
            ['#exTe', te && te > ts ? te : ''],
          ].forEach(function (z) {
            if (!z[1]) $(z[0]).classList.add('err');
          });
          return toast(
            !ts || !te ? 'Enter start and end time' : 'End time must be after start time',
          );
        }
        tm = t12(ts) + ' – ' + t12(te);
      }
      if (!su || !dt || !tm) {
        [
          ['#exSub', su],
          ['#exD', dt],
          ['#exT', tm],
        ].forEach(function (z) {
          if (!z[1]) $(z[0]).classList.add('err');
        });
        return toast('Choose subject, date and time');
      }
      F.rows.push([su, dt, tm]);
      F.rows.sort(function (x, y) {
        return x[1] < y[1] ? -1 : 1;
      });
      return render(true);
    }
    if (!F.n || !F.c || !F.s) {
      [
        [$('#exN').value === '__o' ? '#exNo' : '#exN', F.n],
        ['#exC', F.c],
        ['#exS', F.s],
      ].forEach(function (z) {
        if (!z[1]) $(z[0]).classList.add('err');
      });
      return toast('Fill exam name, class and section');
    }
    if (!F.rows.length) return toast('Add at least one subject');
    S.exF = null;
    toast('Exam timetable saved. Sent for approval');
    return act('back');
  }
  if (a.indexOf('ttv:') === 0) {
    S.seg.ttv = a.slice(4);
    return render(true);
  }
  if (a.indexOf('tsk:') === 0) {
    var tp = a.split(':'),
      tk = tskF(tp[1]);
    tk.s = tp[2];
    render(true);
    return toast(tk.id + (tp[2] === 'Done' ? ' marked as done' : ' started'));
  }
  if (a === 'checkout') {
    S.checkedOut = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    render(true);
    return toast('Checked out');
  }
  if (a === 'publish') {
    var nt = $('#nt'),
      v = nt.value.trim();
    if (!v) {
      nt.classList.add('err');
      nt.focus();
      return toast('Write a title first');
    }
    NOTICES.unshift({ t: v, a: 'All', w: 'Just now', imp: $('.tg.on') ? 1 : 0 });
    S.stack.pop();
    render();
    return toast('Notice published');
  }
  if (a === 'nf:new' || a === 'nf:read') {
    S.seg.nf = a.slice(3);
    return render(true);
  }
  if (a === 'nAllRead') {
    NOTIFS.forEach(function (n) {
      n.read = true;
    });
    render(true);
    return toast('All notifications marked as read');
  }
  if (a.indexOf('nOpen:') === 0) {
    var nn = NOTIFS.find(function (n) {
      return n.id === +a.slice(6);
    });
    if (!nn) return;
    var was = nn.read;
    nn.read = true;
    var ap =
      nn.req &&
      APPROVALS.find(function (x) {
        return x.type === nn.req;
      });
    if (ap) {
      S.stack.push('appr:' + ap.id);
      return render();
    }
    render(true);
    if (!was) toast('Marked as read');
    return;
  }
  if (a === 'notif') {
    if (curKey() !== 'notifs') S.stack.push('notifs');
    return render();
  }
  if (a === 'roles')
    return sheet(
      '<h2>Switch role</h2><p class="sub">For reviewing the prototype. Real accounts have one role per school.</p>' +
        Object.keys(ROLES)
          .map(function (k) {
            var r = ROLES[k];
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
  if (a.indexOf('role:') === 0) {
    closeSheet();
    S.role = a.slice(5);
    S.tab = 'home';
    S.stack = [];
    return render();
  }
  if (a === 'signout') {
    S.role = null;
    S.stack = [];
    A.err = {};
    A.busy = false;
    A.scr = 'role';
    history.replaceState(null, '', '#role');
    return render();
  }
  if (a === 'dark') {
    var r = document.documentElement;
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
    applyScheme();
    try {
      localStorage.setItem('vps-theme', r.dataset.theme);
    } catch (_) {}
    return render(true);
  }
  if (a.indexOf('rejS:') === 0) {
    var rx = APPROVALS.find(function (x) {
      return x.id === a.slice(5);
    });
    return sheet(
      '<h2>Reject ' +
        rx.type.toLowerCase() +
        '?</h2><p class="sub">' +
        rx.id +
        ' · ' +
        rx.by +
        '. The requester will see this reason.</p>' +
        textarea('', 'Reason for rejecting', 'apprC') +
        '<div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt dg" data-act="reject:' +
        rx.id +
        '">Reject</button></div>',
    );
  }
  if (a.indexOf('approve:') === 0 || a.indexOf('reject:') === 0) {
    var k = a.split(':')[0],
      id = a.slice(k.length + 1),
      it = APPROVALS.find(function (x) {
        return x.id === id;
      }),
      cEl = $('#apprC'),
      c = cEl ? cEl.value.trim() : '';
    if (!canDecide(it)) {
      closeSheet();
      return toast('Only the Principal or Vice Principal can decide this request');
    }
    if (it.status !== 'pending') {
      closeSheet();
      render(true);
      return toast('This request was already ' + it.status);
    }
    if (k === 'reject' && !c) {
      cEl.classList.add('err');
      cEl.placeholder = 'Add a comment so the requester knows why';
      cEl.focus();
      return;
    }
    if (it.chg) {
      var cr = chgDecide(it, k, c);
      if (cr.err) {
        closeSheet();
        return toast('Can’t approve: ' + cr.err + '. Reject it with this reason instead');
      }
      it = cr.it;
    }
    it.status = k === 'approve' ? 'approved' : 'rejected';
    it.decidedBy = ROLES[S.role].person;
    it.decidedRole = ROLES[S.role].name;
    it.decidedAt = nowAt();
    it.comment = c;
    if (it.fee) FSST[it.fee] = it.status;
    if (it.rec) it.rec.pend = it.status === 'approved' ? 0 : 'rej';
    if (S.stack.length && S.stack[S.stack.length - 1].indexOf('appr:') === 0) S.stack.pop();
    render(true);
    return toast((k === 'approve' ? 'Approved. ' : 'Rejected. ') + it.by + ' notified');
  }
}
document.addEventListener('click', function (ev) {
  var t = ev.target,
    b;
  if ((b = t.closest('#bk'))) {
    if (t.id === 'bk') return closeSheet();
  }
  if (!S.role && authClick(t)) return;
  if ((b = t.closest('[data-role]'))) {
    S.pick = b.dataset.role;
    return render();
  }
  if ((b = t.closest('[data-tab]'))) return go('tab:' + b.dataset.tab);
  if ((b = t.closest('[data-act]'))) return act(b.dataset.act, b);
  if ((b = t.closest('[data-go]'))) return go(b.dataset.go);
  if ((b = t.closest('[data-appr]'))) {
    S.apprFilter = b.dataset.appr;
    return render(true);
  }
  if ((b = t.closest('[data-dir]'))) {
    S.dirMode = b.dataset.dir;
    D.q = '';
    return render(true);
  }
  if ((b = t.closest('[data-sc]'))) {
    D.c = +b.dataset.sc;
    D.s = 'All';
    D.q = '';
    return render(true);
  }
  if ((b = t.closest('[data-ss]'))) {
    D.s = b.dataset.ss;
    return render(true);
  }
  if ((b = t.closest('[data-tl]'))) {
    D.lv = b.dataset.tl;
    return render(true);
  }
  if ((b = t.closest('[data-tsb]'))) {
    D.sb = b.dataset.tsb;
    return render(true);
  }
  if ((b = t.closest('[data-sp]'))) return stuSheet(+b.dataset.sp);
  if ((b = t.closest('[data-tp]'))) return tchSheet(+b.dataset.tp);
  if ((b = t.closest('[data-og]'))) {
    D.open[b.dataset.og] = !D.open[b.dataset.og];
    return render(true);
  }
  if ((b = t.closest('[data-np]'))) {
    var nx = NON[+b.dataset.np];
    nx.p = !nx.p;
    render(true);
    return toast(nx.n + (nx.p ? ' marked present' : ' marked absent'));
  }
  if ((b = t.closest('[data-avd]'))) {
    S.seg.avD = b.dataset.avd;
    S.seg.ttRes = null;
    return render(true);
  }
  if ((b = t.closest('[data-tt]'))) {
    S.ttDay = b.dataset.tt;
    return render(true);
  }
  if ((b = t.closest('[data-am]'))) {
    S.attMode = b.dataset.am;
    return render(true);
  }
  if ((b = t.closest('[data-tf]'))) {
    S.taskF = b.dataset.tf;
    return render(true);
  }
  if ((b = t.closest('[data-exq]'))) {
    S.seg.exq = b.dataset.exq;
    return render(true);
  }
  if ((b = t.closest('[data-nf]'))) {
    S.noticeF = b.dataset.nf;
    return render(true);
  }
  if ((b = t.closest('[data-fee]'))) {
    S.seg.fee = b.dataset.fee;
    return render(true);
  }
  if ((b = t.closest('[data-sch]'))) {
    SCHN = b.dataset.sch;
    applyScheme();
    try {
      localStorage.setItem('vps-sch', SCHN);
    } catch (_) {}
    return render(true);
  }
  if ((b = t.closest('[data-noop]'))) {
    b.parentElement.querySelectorAll('[data-noop]').forEach(function (x) {
      x.classList.remove('on');
    });
    return b.classList.add('on');
  }
  if ((b = t.closest('[data-tg]'))) return b.classList.toggle('on');
  if ((b = t.closest('[data-tgc]'))) return b.classList.toggle('on');
  if ((b = t.closest('[data-cell]'))) {
    var i = +b.dataset.cell;
    S.att[i] = { P: 'A', A: 'L', L: 'P' }[S.att[i]];
    render(true);
    var c = document.querySelector('[data-cell="' + i + '"]');
    c.classList.add('pop');
    c.focus({ preventScroll: true });
    return;
  }
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'snD') {
    var cn = $('#snCnt');
    if (cn) cn.textContent = t.value.length + '/500';
  }
  if (t.dataset.mark != null) {
    var v = t.value.replace(/\D/g, '');
    t.value = v;
    S.mark[t.dataset.mark] = v;
    t.classList.toggle('err', v !== '' && +v > 50);
    t.title = +v > 50 ? 'Cannot be more than 50' : '';
  }
  if (t.dataset.rem != null) {
    S.rem = S.rem || {};
    S.rem[t.dataset.rem] = t.value;
  }
  if (t.id === 'reason') {
    $('#saveEdit').disabled = t.value.trim().length < 5;
  }
  if (t.id === 'nt') t.classList.remove('err');
  if (t.id === 'q' && $('#lst')) {
    D.q = t.value;
    $('#lst').innerHTML = { stu: dStu, tch: dTch, non: dNon, all: dAll }[S.dirMode]();
  }
  if (t.id === 'apprC') t.classList.remove('err');
});
/* Refresh keeps you on the same screen: role, tab, open pages, form picks and scroll are kept for this browser tab */
var NAV_K = 'vps-nav';
try {
  var nv = JSON.parse(sessionStorage.getItem(NAV_K) || 'null');
  if (nv && nv.role && ROLES[nv.role]) {
    S.role = nv.role;
    S.tab = nv.tab || 'home';
    S.stack = nv.stack || [];
    S.seg = nv.seg || {};
  }
} catch (_) {}
var render0 = render;
render = function (k) {
  render0(k);
  if (S.seg && S.seg.tp) tpSync();
  setupPersist();
  try {
    sessionStorage.setItem(
      NAV_K,
      JSON.stringify(S.role ? { role: S.role, tab: S.tab, stack: S.stack, seg: S.seg } : null),
    );
  } catch (_) {}
};
window.addEventListener('beforeunload', function () {
  try {
    var m = $('#main');
    sessionStorage.setItem(NAV_K + '-y', m ? m.scrollTop : 0);
  } catch (_) {}
});
/* after a refresh, an admin gets their own school's data back (the new school from its saved setup, or the sample school) */
{
  var amd = null;
  try {
    amd = localStorage.getItem('vps-adm-mode');
  } catch (_) {}
  if (S.role === 'admin') admMode(amd === 'new');
}
try {
  render();
} catch (e) {
  S.stack = [];
  S.tab = 'home';
  S.seg = {};
  render();
}
try {
  var ny = +sessionStorage.getItem(NAV_K + '-y') || 0;
  if (ny && $('#main')) $('#main').scrollTop = ny;
} catch (_) {}

/* this script's own sign-in screens are not used; the second script draws them */
A.scr = '__off';
__unpatchEL();

/* ===== second part: Principal, Vice Principal and sign-in (runs in its own scope) ===== */
/* ===== Principal, Vice Principal and sign-in (from school-app-v2), in their own scope ===== */
(function () {
  var JROLES = window.ROLES;
  __patchEL(true);
  /* ============ icons ============ */
  var P = {
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    chk: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    ch: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8"/>',
    rupee: '<path d="M6 4h12M6 9h12M9 4c4 0 6 1.8 6 5s-2.5 5-6.5 5H6l8 7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    flag: '<path d="M4 22V4M4 4h12l-2 4 2 4H4"/>',
    box: '<path d="M21 16V8l-9-5-9 5v8l9 5z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    alert:
      '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3"/>',
    chat: '<path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.500-.5l-3 3a5 5 0 0 0 7 7l1.700-1.700"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    insta:
      '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.500 6.500h.01"/>',
    inbox:
      '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    attach:
      '<path d="M21.4 11l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    layers: '<path d="M12 2L2 7l10 5 10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
    mega: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  };
  function ic(n, c) {
    return (
      '<svg class="i' +
      (c ? ' ' + c : '') +
      '" viewBox="0 0 24 24" aria-hidden="true">' +
      (P[n] || '') +
      '</svg>'
    );
  }

  /* ============ colour schemes (same as reference) ============ */
  var SCH = {
    navy: {
      n: 'Navy and brass',
      sw: ['#1F3A5F', '#1E6B6B', '#5B6B2E', '#9A6A1C'],
      l: null,
      d: null,
    },
    forest: {
      n: 'Forest',
      sw: ['#1E5B43', '#2F6F7A', '#6B7A2B', '#A56A1B'],
      l: {
        bg: '#F2F4EF',
        hov: '#EAEEE6',
        line: '#DDE3D8',
        hdr: '#1E4D3A',
        c1: '#1E5B43',
        c2: '#2F6F7A',
        c3: '#6B7A2B',
        c4: '#A56A1B',
      },
      d: {
        bg: '#101612',
        card: '#172019',
        hov: '#1E2A22',
        line: '#25322A',
        hdr: '#14231C',
        c1: '#7FCBA0',
        c2: '#77BEC8',
        c3: '#B9C97A',
        c4: '#E0B15A',
      },
    },
    maroon: {
      n: 'Maroon',
      sw: ['#8A2D43', '#9A5B1E', '#6E5A2B', '#2F6F6A'],
      l: {
        bg: '#F7F2EE',
        hov: '#F1E9E3',
        line: '#E8DDD5',
        hdr: '#6B2433',
        c1: '#8A2D43',
        c2: '#9A5B1E',
        c3: '#6E5A2B',
        c4: '#2F6F6A',
      },
      d: {
        bg: '#161011',
        card: '#1F1719',
        hov: '#2A1F22',
        line: '#35272B',
        hdr: '#2A1218',
        c1: '#E59AAB',
        c2: '#E0B27A',
        c3: '#C9BB7C',
        c4: '#7FC4BD',
      },
    },
    indigo: {
      n: 'Indigo',
      sw: ['#4B3FA0', '#2A6F9A', '#3F7D5A', '#A0641F'],
      l: {
        bg: '#F4F3F8',
        hov: '#EDEBF4',
        line: '#E2E0EC',
        hdr: '#3A2F6B',
        c1: '#4B3FA0',
        c2: '#2A6F9A',
        c3: '#3F7D5A',
        c4: '#A0641F',
      },
      d: {
        bg: '#11101D',
        card: '#181730',
        hov: '#211F3B',
        line: '#2A2848',
        hdr: '#1A1735',
        c1: '#A99BF0',
        c2: '#7DB9E0',
        c3: '#7CCBA0',
        c4: '#E0B15A',
      },
    },
    graphite: {
      n: 'Graphite and saffron',
      sw: ['#2B2F36', '#5A6270', '#7A6A4F', '#C2791C'],
      l: {
        bg: '#F4F4F2',
        hov: '#ECECE9',
        line: '#E0E0DC',
        hdr: '#2B2F36',
        c1: '#2B2F36',
        c2: '#5A6270',
        c3: '#7A6A4F',
        c4: '#C2791C',
      },
      d: {
        bg: '#121315',
        card: '#1A1C1F',
        hov: '#212429',
        line: '#2A2D32',
        hdr: '#1A1C20',
        c1: '#D5D9E0',
        c2: '#A9B1BD',
        c3: '#CDBFA3',
        c4: '#F0A94A',
      },
    },
  };
  var SCHN = 'navy',
    KS = ['bg', 'card', 'hov', 'line', 'hdr', 'c1', 'c2', 'c3', 'c4'];
  try {
    var sv = localStorage.getItem('vps-sch');
    if (sv && SCH[sv]) SCHN = sv;
    var th = localStorage.getItem('vps-theme');
    if (th) document.documentElement.dataset.theme = th;
  } catch (_) {}
  function applyScheme() {
    var r = document.documentElement,
      dk = r.dataset.theme === 'dark',
      p = SCH[SCHN][dk ? 'd' : 'l'];
    KS.forEach(function (k) {
      if (p && p[k]) r.style.setProperty('--' + k, p[k]);
      else r.style.removeProperty('--' + k);
    });
  }
  applyScheme();

  /* ============ data ============ */
  var SCHOOL = {
    name: 'Vidyanjali Public School',
    mono: 'VP',
    city: 'Nagpur',
    code: 'VPS-NGP-0142',
    year: '2026–27',
    date: 'Thursday, 26 November',
  };

  var STUDENTS_8B = [
    'Aarav Bhoyar',
    'Ananya Gawande',
    'Arjun Thakre',
    'Bhakti Raut',
    'Chinmay Pande',
    'Diya Meshram',
    'Eshan Kale',
    'Gauri Ingle',
    'Harsh Lonare',
    'Ishita Dhote',
    'Jay Wasnik',
    'Kavya Barde',
    'Krish Nagpure',
    'Mansi Chaudhari',
    'Neel Bawane',
    'Ojas Shende',
    'Pari Zade',
    'Pranav Hatwar',
    'Riya Khobragade',
    'Sahil Dongre',
    'Sanika Tidke',
    'Shaurya Bhagat',
    'Tanvi Mohod',
    'Vedant Ghodmare',
    'Yash Sontakke',
  ];
  var TEACHER_DAY = [
    { n: 'Period 1', t: '8:10', c: '8-B', s: 'Mathematics', room: 'R-204', st: 'past' },
    { n: 'Period 2', t: '8:55', c: '9-A', s: 'Mathematics', room: 'R-301', st: 'past' },
    { n: 'Period 3', t: '9:40', c: 'Free', s: 'Staff room', st: 'past' },
    { n: 'Period 4', t: '10:45', c: '8-B', s: 'Mathematics', room: 'R-204', st: 'now' },
    { n: 'Period 5', t: '11:30', c: '10-A', s: 'Mathematics', room: 'R-402', st: '' },
    { n: 'Period 6', t: '12:15', c: '7-C', s: 'Substitution', room: 'R-112', st: '' },
    { n: 'Period 7', t: '1:30', c: '9-B', s: 'Mathematics', room: 'R-302', st: '' },
  ];

  /* ============ state ============ */
  STUDENTS_8B.forEach(function (_, i) {
    S.att[i] = 'P';
  });

  var ROLES = {
    principal: {
      name: 'Principal',
      console: 'Principal’s console',
      person: 'Dr. Sunita Mahajan',
      short: 'Dr. Mahajan',
      init: 'SM',
      desc: 'School overview, approvals, admins, branding',
      tabs: [
        ['home', 'Home', 'home'],
        ['perf', 'Performance', 'chart'],
        ['approvals', 'Approvals', 'chk'],
        ['notices', 'Notices', 'bell'],
        ['more', 'Profile', 'users'],
      ],
    },
    vp: {
      name: 'Vice Principal',
      console: 'Vice Principal’s console',
      person: 'Meera Kulkarni',
      short: 'Meera',
      init: 'MK',
      desc: 'Daily operations, approvals, exams, substitutes',
      tabs: [
        ['home', 'Today', 'home'],
        ['approvals', 'Approvals', 'chk'],
        ['classrooms', 'Classes', 'layers'],
        ['substitutes', 'Cover', 'swap'],
        ['more', 'More', 'grid'],
      ],
    },
    admin: {
      name: 'Admin',
      console: 'Admin console',
      person: 'Kavita Joshi',
      short: 'Kavita',
      init: 'KJ',
      desc: 'Admissions, setup, fees, timetable, records',
      tabs: [
        ['home', 'Home', 'home'],
        ['students', 'Students', 'users'],
        ['timetable', 'Timetable', 'cal'],
        ['fees', 'Fees', 'rupee'],
        ['more', 'More', 'grid'],
      ],
    },
    teacher: {
      name: 'Teaching staff',
      console: 'Teacher, Class 8-B',
      person: 'Rahul Deshmukh',
      short: 'Rahul',
      init: 'RD',
      desc: 'Class teacher 8-B, Mathematics for 7–10',
      tabs: [
        ['home', 'Today', 'home'],
        ['attendance', 'Attendance', 'chk'],
        ['homework', 'Homework', 'book'],
        ['msgs', 'Messages', 'msg'],
        ['more', 'More', 'grid'],
      ],
    },
    staff: {
      name: 'Non-teaching staff',
      console: 'Lab assistant, Science',
      person: 'Prakash Wagh',
      short: 'Prakash',
      init: 'PW',
      desc: 'Lab assistant, Science department',
      tabs: [
        ['home', 'Today', 'home'],
        ['tasks', 'Tasks', 'list'],
        ['assets', 'Assets', 'box'],
        ['leave', 'Leave', 'clock'],
        ['more', 'More', 'grid'],
      ],
    },
  };
  var MORE = {
    principal: [
      [
        'Administration',
        [
          ['admins', 'Admin accounts', 'key', 'Admins and vice principals'],
          ['branding', 'School branding', 'brush', 'Name, logo, colours'],
        ],
      ],
    ],
    vp: [
      ['Academics', [['exams', 'Exam coordination', 'doc', 'Unit Test 3 schedule']]],
      [
        'People',
        [
          ['discipline', 'Discipline records', 'flag', '2 open this week'],
          ['coord', 'Staff coordination', 'users', 'Assigned work and status'],
          ['leaves', 'Staff leave', 'clock', 'Who is away and when'],
        ],
      ],
    ],
    admin: [
      [
        'Academic',
        [
          ['setup', 'Academic setup', 'layers', 'Year, classes, sections, subjects'],
          ['exams_a', 'Examinations and results', 'doc', 'Unit Test 3 in draft'],
          ['promo', 'Transfer and promotion', 'swap', 'Move students between classes'],
        ],
      ],
      [
        'Daily',
        [
          ['att_a', 'Attendance', 'chk', 'Students and staff'],
          ['notices', 'Notices and circulars', 'mega', 'Publish to classes or staff'],
        ],
      ],
      [
        'Records',
        [
          ['docs', 'Documents', 'doc', 'Certificates and files'],
          ['reports', 'Reports', 'chart', 'Export as PDF or Excel'],
          ['audit', 'Audit log', 'shield', 'Every change to student records'],
          ['myreq', 'My approval requests', 'chk', '3 waiting on Principal or VP'],
        ],
      ],
    ],
    teacher: [
      [
        'Teaching',
        [
          ['marks', 'Marks entry', 'pen', 'Unit Test 3, open until 5 Dec'],
          ['lesson', 'Lesson plans', 'book', 'Chapter 7 in progress'],
          ['tt', 'My timetable', 'cal', 'Today’s periods'],
        ],
      ],
      ['My class 8-B', [['classperf', 'Student performance', 'chart', '25 students']]],
      [
        'Me',
        [
          ['leave', 'Leave', 'clock', '8 casual leaves left'],
          ['subreq', 'Substitution requests', 'swap', 'Ask for cover'],
        ],
      ],
    ],
    staff: [
      [
        'Me',
        [
          ['profile', 'My profile', 'users', 'Employee details'],
          ['smsgs', 'Messages', 'msg', 'Internal only'],
        ],
      ],
    ],
  };
  var TAB_AC = ['--c1', '--c2', '--c3', '--c4', '--c1'];

  /* ============ helpers ============ */
  function $(s) {
    return document.querySelector(s);
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function ini(n) {
    var w = n.replace(/^(Mr|Mrs|Ms|Dr)\.\s*/, '').split(' ');
    return (w[0][0] + (w[1] ? w[1][0] : '')).toUpperCase();
  }
  function st(k, l) {
    return (
      '<span class="st ' +
      ({ ok: 'ok', no: 'bad', wait: 'warn', info: 'inf' }[k] || 'mut') +
      '">' +
      l +
      '</span>'
    );
  }
  var stMap = {
    pending: ['wait', 'Pending'],
    approved: ['ok', 'Approved'],
    rejected: ['no', 'Rejected'],
  };
  var IS = [];
  function isheet(t, sub, kvs, btns) {
    IS.push(
      '<h2>' +
        t +
        '</h2>' +
        (sub ? '<p class="sub">' + sub + '</p>' : '') +
        (kvs
          ? Object.keys(kvs)
              .map(function (k) {
                return '<div class="kv"><span>' + k + '</span><b>' + kvs[k] + '</b></div>';
              })
              .join('')
          : '') +
        '<div class="btns">' +
        (btns || '<button class="bt ol" data-act="close">Close</button>') +
        '</div>',
    );
    return IS.length - 1;
  }
  function bgo(h, at) {
    return '<button class="bgo" ' + at + '>' + h + '</button>';
  }
  function row(o) {
    var lead = o.av
      ? '<span class="ava">' + o.av + '</span>'
      : o.ico
        ? '<span class="ava sq">' + ic(o.ico, 's') + '</span>'
        : '';
    var cl = o.go || o.is != null,
      tag = cl ? 'button' : 'div';
    return (
      '<' +
      tag +
      ' class="row"' +
      (o.go ? ' data-go="' + o.go + '"' : o.is != null ? ' data-act="is:' + o.is + '"' : '') +
      '>' +
      lead +
      '<div class="rm"><h3>' +
      o.t +
      '</h3>' +
      (o.d ? '<p>' + o.d + '</p>' : '') +
      '</div>' +
      (o.end != null && o.end !== '' ? '<span class="rt">' + o.end + '</span>' : '') +
      (cl && o.chev !== false ? '<span class="ch">' + ic('ch', 's') + '</span>' : '') +
      '</' +
      tag +
      '>'
    );
  }
  function card(rows) {
    return '<div class="card">' + rows.join('') + '</div>';
  }
  function sec(t, a, go) {
    return (
      '<div class="sec"><h2>' +
      t +
      '</h2>' +
      (a ? '<button data-go="' + go + '">' + a + '</button>' : '') +
      '</div>'
    );
  }
  function kv(o) {
    return (
      '<div class="card pad kvw">' +
      Object.keys(o)
        .map(function (k) {
          return '<div class="kv"><span>' + k + '</span><b>' + o[k] + '</b></div>';
        })
        .join('') +
      '</div>'
    );
  }
  function ms(a) {
    return (
      '<div class="ms">' +
      a
        .map(function (x) {
          return '<div><b>' + x[0] + '</b><small>' + x[1] + '</small></div>';
        })
        .join('') +
      '</div>'
    );
  }
  function tiles(a) {
    return (
      '<div class="grid">' +
      a
        .map(function (t) {
          return (
            '<button class="tile" data-go="' +
            t[0] +
            '" style="--ac:var(' +
            t[3] +
            ')"><span style="min-width:0"><b>' +
            t[1] +
            '</b><small>' +
            t[2] +
            '</small></span><span class="ch">' +
            ic('ch') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function sk(a) {
    return (
      '<div class="sk">' +
      a
        .map(function (s) {
          return '<button data-go="' + s[0] + '">' + ic(s[2]) + s[1] + '</button>';
        })
        .join('') +
      '</div>'
    );
  }
  function chips(a, cur, attr) {
    return (
      '<div class="chips">' +
      a
        .map(function (x) {
          return (
            '<button class="chip' +
            (String(cur) === String(x[0]) ? ' on' : '') +
            '" data-' +
            attr +
            '="' +
            x[0] +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function fakeChips(a) {
    return chips(
      a.map(function (x) {
        return [x, x];
      }),
      a[0],
      'noop',
    );
  }
  function tabsH(a, cur, attr) {
    return (
      '<div class="tabs">' +
      a
        .map(function (x) {
          return (
            '<button class="' +
            (String(cur) === String(x[0]) ? 'on' : '') +
            '" data-' +
            attr +
            '="' +
            x[0] +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function field(l, inp, opt) {
    return (
      '<div><label class="lbl">' +
      l +
      (opt ? ' <em>(optional)</em>' : '') +
      '</label>' +
      inp +
      '</div>'
    );
  }
  function input(v, ph, type, id) {
    return (
      '<input class="in" type="' +
      (type || 'text') +
      '" value="' +
      esc(v || '') +
      '" placeholder="' +
      esc(ph || '') +
      '"' +
      (id ? ' id="' + id + '"' : '') +
      '>'
    );
  }
  function select(opts, sel) {
    return (
      '<select class="in">' +
      opts
        .map(function (o) {
          return '<option' + (o === sel ? ' selected' : '') + '>' + o + '</option>';
        })
        .join('') +
      '</select>'
    );
  }
  function textarea(v, ph, id) {
    return (
      '<textarea class="in"' +
      (id ? ' id="' + id + '"' : '') +
      ' placeholder="' +
      esc(ph || '') +
      '">' +
      esc(v || '') +
      '</textarea>'
    );
  }
  function fileBtn(t) {
    return '<button class="in fileb">' + ic('attach', 's') + t + '</button>';
  }
  function bar(label, v, lo) {
    return (
      '<div class="mt"><b style="font-weight:600">' +
      label +
      '</b><span class="num">' +
      v +
      '%</span></div><div class="bar2"><i class="' +
      (lo ? 'lo' : '') +
      '" style="width:' +
      v +
      '%"></i></div>'
    );
  }
  function pending() {
    return APPROVALS.filter(function (a) {
      return a.status === 'pending';
    });
  }

  /* ============ screens ============ */
  var V = {};

  /* ---- Principal ---- */
  V['principal.home'] = function () {
    var pend = pending();
    return {
      greet: true,
      title: 'Good morning, ' + ROLES.principal.short,
      sub: SCHOOL.date,
      body:
        tiles([
          ['dir:stu', STU.length.toLocaleString('en-IN'), 'Students', '--c1'],
          ['dir:tch', String(TCH.length), 'Teaching staff', '--c2'],
          ['dir:non', String(NON.length), 'Non-teaching staff', '--c3'],
          ['classes', String(SECS().length), 'Classes and sections', '--c4'],
        ]) +
        (function () {
          var it = [
              ['Pending approvals', pend.length, 'tab:approvals'],
              ['Sections without attendance', 2, 'unmarked'],
              ['Staff away today', 4, 'leaves'],
              [
                'Sections without a class teacher',
                SECS().filter(function (x) {
                  return !x.t;
                }).length,
                'classes',
              ],
            ],
            tot = it.reduce(function (s, x) {
              return s + x[1];
            }, 0);
          return (
            '<div class="na" id="na"><button class="na-bar" data-act="na" aria-expanded="false" aria-controls="na-pop"><span class="na-ic">' +
            ic('alert', 's') +
            '</span><div class="rm"><h3>Needs your attention</h3><p>' +
            it.filter(function (x) {
              return x[1];
            }).length +
            ' areas need action</p></div><span class="na-ct">' +
            tot +
            '</span><span class="ch">' +
            ic('ch', 's') +
            '</span></button>' +
            '<div class="na-pop" id="na-pop">' +
            it
              .map(function (x) {
                return row({
                  t: x[0],
                  end: '<span class="num' + (x[1] ? '' : ' mut') + '">' + x[1] + '</span>',
                  go: x[2],
                });
              })
              .join('') +
            '</div></div>'
          );
        })() +
        sk([
          ['comm', 'Messages', 'msg'],
          ['calendar', 'Calendar', 'cal'],
          ['leaves', 'Staff leave', 'clock'],
          ['perf', 'Reports', 'chart'],
        ]) +
        sec('Attendance today') +
        '<div class="card pad">' +
        bgo(bar('Students', 95), 'data-go="dir:stu"') +
        bgo(bar('Teaching staff', 94), 'data-go="dir:tch"') +
        bgo(bar('Non-teaching staff', 92), 'data-go="dir:non"') +
        '</div>',
    };
  };

  V['unmarked'] = function () {
    return {
      title: 'Sections without attendance',
      sub: 'Thursday 26 Nov, 10:40 am',
      body:
        card([
          row({
            av: 'PB',
            t: '6-C',
            d: 'Class teacher: Pooja Bhende. Reminder sent 9:30 am.',
            end: st('wait', 'Overdue'),
            is: isheet(
              '6-C attendance',
              'Class teacher: Pooja Bhende',
              {
                Students: '34',
                'Due by': '9:30 am',
                Reminder: 'Sent 9:30 am',
                Status: st('wait', 'Overdue'),
              },
              '<button class="bt ol" data-act="toast:Calling Pooja Bhende">Call teacher</button><button class="bt" data-act="toast:Reminder sent to Pooja Bhende">Send reminder</button>',
            ),
          }),
          row({
            av: 'NR',
            t: '11-Science',
            d: 'Class teacher Nitin Raut is on leave. No cover assigned.',
            end: st('no', 'No teacher'),
            is: isheet(
              '11-Science attendance',
              'Class teacher Nitin Raut is on sick leave',
              {
                Students: '41',
                Cover: '<span class="bad">Not assigned</span>',
                Status: st('no', 'No teacher'),
              },
              '<button class="bt ol" data-act="toast:Request sent to Meera Kulkarni">Ask VP</button><button class="bt" data-act="toast:Cover request sent to the VP">Assign cover</button>',
            ),
          }),
        ]) +
        '<div class="btns"><button class="bt" data-act="toast:Reminder sent to both sections">Send reminder</button></div>',
    };
  };

  V['approvals'] = function () {
    var f = S.apprFilter,
      items = APPROVALS.filter(function (a) {
        return a.status === f;
      }),
      c = function (k) {
        return APPROVALS.filter(function (a) {
          return a.status === k;
        }).length;
      };
    return {
      title: 'Approvals',
      body:
        tabsH(
          [
            ['pending', 'Pending (' + c('pending') + ')'],
            ['approved', 'Approved'],
            ['rejected', 'Rejected'],
          ],
          f,
          'appr',
        ) +
        (items.length
          ? items
              .map(function (a) {
                return (
                  '<div class="card"><button class="row" data-go="appr:' +
                  a.id +
                  '" style="align-items:flex-start"><div class="rm"><span class="lbl" style="margin:0 0 6px">' +
                  a.tag +
                  '</span><h3 style="font-size:15px">' +
                  a.type +
                  '</h3><p>' +
                  a.by +
                  ', ' +
                  a.scope +
                  '</p><p>' +
                  a.date +
                  '</p></div>' +
                  (a.status !== 'pending'
                    ? '<span class="rt">' + st.apply(null, stMap[a.status]) + '</span>'
                    : '<span class="ch">' + ic('ch', 's') + '</span>') +
                  '</button>' +
                  (a.status === 'pending'
                    ? '<div class="btns" style="padding:0 14px 14px;margin:0"><button class="bt ol" data-go="appr:' +
                      a.id +
                      '">Reject</button><button class="bt" data-act="approve:' +
                      a.id +
                      '">Approve</button></div>'
                    : '') +
                  '</div>'
                );
              })
              .join('')
          : '<div class="card empty">All caught up.<br>New requests show up here as soon as they are submitted.</div>') +
        '<p class="note">Approval rights are checked on the server, not only hidden in the app.</p>',
    };
  };

  V['appr'] = function (id) {
    var a = APPROVALS.find(function (x) {
      return x.id === id;
    });
    var steps = '<li class="done"><h3>Submitted by ' + a.by + '</h3><p>' + a.date + '</p></li>';
    if (a.status === 'pending')
      steps +=
        '<li class="now"><h3>Waiting for Principal or Vice Principal</h3><p>Either can approve</p></li>';
    if (a.status === 'approved')
      steps +=
        '<li class="done"><h3>Approved by ' +
        (a.decidedBy || 'Dr. Sunita Mahajan') +
        '</h3><p>' +
        (a.decidedAt || '24 Nov, 5:10 pm') +
        '</p></li><li class="done"><h3>Published</h3><p>Students notified</p></li>';
    if (a.status === 'rejected')
      steps +=
        '<li class="x"><h3>Rejected by ' +
        (a.decidedBy || 'Meera Kulkarni') +
        '</h3><p>' +
        esc(a.comment || 'Mid-term change would disrupt 7-B. Revisit in April.') +
        '</p></li>';
    return {
      title: a.type,
      sub: a.id,
      body:
        '<span class="lbl">' +
        a.tag +
        '</span><p class="body">' +
        a.detail +
        '</p>' +
        kv({
          'Requested by': a.by + '<small>' + a.role + '</small>',
          'Applies to': a.scope,
          Submitted: a.date,
          Attachment: a.docs !== '—' ? '<span class="inf">' + a.docs + '</span>' : 'None',
          Status: st.apply(null, stMap[a.status]),
        }) +
        sec('Approval history') +
        '<div class="card"><ol class="tl">' +
        steps +
        '</ol></div>' +
        (a.status === 'pending'
          ? field('Comment', textarea('', 'Required when rejecting', 'apprC'), true)
          : ''),
      dock:
        a.status === 'pending'
          ? '<div class="btns"><button class="bt dg" data-act="reject:' +
            a.id +
            '">Reject</button><button class="bt" data-act="approve:' +
            a.id +
            '">Approve</button></div>'
          : '',
    };
  };

  /* ---- People directory (generated roster) ---- */
  /* ---- adapters: the Principal screens read the shared school data (students, teachers, staff, classes, subjects) ---- */
  var CITY = [
    'Dharampeth, Nagpur',
    'Sitabuldi, Nagpur',
    'Manish Nagar, Nagpur',
    'Civil Lines, Nagpur',
    'Wardha',
    'Hingna, Nagpur',
    'Kamptee',
    'Sadar, Nagpur',
  ];
  var DEG = {
    Mathematics: 'M.Sc. Mathematics',
    'Math 1': 'M.Sc. Mathematics',
    'Math 2': 'M.Sc. Mathematics',
    Science: 'M.Sc. Physics',
    English: 'M.A. English',
    Hindi: 'M.A. Hindi',
    Marathi: 'M.A. Marathi',
    History: 'M.A. History',
    Geography: 'M.A. Geography',
    Physics: 'M.Sc. Physics',
    Chemistry: 'M.Sc. Chemistry',
    Computer: 'MCA',
    'Social Science': 'M.A. History',
    Commerce: 'M.Com.',
    Art: 'B.F.A.',
    'Physical education': 'B.P.Ed.',
  };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dob(seed, y0, span) {
    return (
      1 +
      Math.floor(R(seed + 2) * 28) +
      ' ' +
      MON[Math.floor(R(seed + 1) * 12)] +
      ' ' +
      (y0 + Math.floor(R(seed) * span))
    );
  }
  function mob(seed) {
    var d = '9' + String(Math.floor(R(seed) * 1e9)).padStart(9, '0');
    return '+91 ' + d.slice(0, 5) + ' ' + d.slice(5);
  }
  function mail(n) {
    var w = n
      .replace(/^(Mr|Mrs|Ms|Dr)\.\s*/, '')
      .toLowerCase()
      .split(' ');
    return w[0] + '.' + w[w.length - 1] + '@vidyanjali.edu.in';
  }
  var LVC = [
    [1, 4],
    [5, 7],
    [8, 10],
    [11, 12],
  ];
  function secName(c, s) {
    return CSH(c) + '-' + s;
  }
  function tSubs(x) {
    return x.subs && x.subs.length
      ? x.subs
      : String(x.sub || '')
          .split(/\s*,\s*/)
          .filter(Boolean);
  }
  function tG(x) {
    return typeof x.g === 'string' ? x.g : x.g ? 'Female' : 'Male';
  }
  /* classes a teacher teaches: class teacher section, plus every class where they are the subject teacher */
  function tCls(x) {
    if (Array.isArray(x.cls)) return x.cls;
    var o = [];
    if (x.ct) o.push(x.ct);
    if (typeof x.cls === 'string' && x.cls && o.indexOf(x.cls) < 0) o.push(x.cls);
    CLS12.forEach(function (c) {
      if (
        subjFor(c).some(function (sb) {
          return subjTeacher(c, sb, 0) === x;
        })
      ) {
        var k = String(CSH(c));
        if (
          !o.some(function (y) {
            return y === k || y.indexOf(k + '-') === 0;
          })
        )
          o.push(k);
      }
    });
    return o;
  }
  function SUBJ_ALL() {
    var o = [
      'Mathematics',
      'Math 1',
      'Math 2',
      'Science',
      'English',
      'Hindi',
      'Marathi',
      'History',
      'Geography',
      'Physics',
      'Chemistry',
      'Computer',
    ];
    TCH.forEach(function (x) {
      tSubs(x).forEach(function (sb) {
        if (o.indexOf(sb) < 0) o.push(sb);
      });
    });
    return o;
  }
  var D = { c: 9, s: 'All', q: '', sb: [], open: {} };

  function dStu() {
    var q = D.q.toLowerCase(),
      A = STU.filter(function (x) {
        return x.c === D.c && (D.s === 'All' || x.s === D.s) && x.n.toLowerCase().indexOf(q) > -1;
      });
    return A.length
      ? A.map(function (x) {
          return (
            '<button class="row" data-sp="' +
            x.i +
            '"><span class="ava">' +
            ini(x.n) +
            '</span><div class="rm"><h3>' +
            esc(x.n) +
            '</h3><p>Roll ' +
            x.k +
            ' · Section ' +
            x.s +
            '</p></div><span class="rt' +
            (x.att < 75 ? ' bad' : '') +
            '">' +
            x.att +
            '%<small>Attendance</small></span></button>'
          );
        }).join('')
      : '<div class="empty">No student found in ' + CLN(D.c) + '.</div>';
  }
  function dTf() {
    var q = D.q.toLowerCase();
    return TCH.filter(function (x) {
      return (
        (!D.sb.length ||
          tSubs(x).some(function (s) {
            return D.sb.indexOf(s) > -1;
          })) &&
        x.n.toLowerCase().indexOf(q) > -1
      );
    });
  }
  function dTch() {
    var A = dTf();
    return A.length
      ? A.map(function (x) {
          return (
            '<button class="row" data-tp="' +
            x.i +
            '"><span class="ava">' +
            ini(x.n) +
            '</span><div class="rm"><h3>' +
            esc(x.n) +
            '</h3><p>' +
            esc(tSubs(x).join(', ')) +
            (tCls(x).length ? ' · ' + tCls(x).join(', ') : '') +
            '</p></div><span class="rt ' +
            (x.p ? 'ok' : 'bad') +
            '">' +
            (x.p ? 'Present' : 'Absent') +
            '<small>Today</small></span><span class="ch">' +
            ic('ch', 's') +
            '</span></button>'
          );
        }).join('')
      : '<div class="empty">No teacher found.</div>';
  }
  function dNon() {
    var q = D.q.toLowerCase(),
      h = '';
    NGR.forEach(function (r, gi) {
      var all = NON.filter(function (x) {
          return x.gi === gi;
        }),
        A = all.filter(function (x) {
          return x.n.toLowerCase().indexOf(q) > -1;
        });
      if (!A.length) return;
      var op = D.open[gi] || q;
      h +=
        '<div class="card"><button class="row gh2' +
        (op ? ' op' : '') +
        '" data-og="' +
        gi +
        '"><div class="rm"><h3>' +
        r[0] +
        '</h3><p>' +
        all.filter(function (x) {
          return x.p;
        }).length +
        ' of ' +
        all.length +
        ' present</p></div><span class="ch">' +
        ic('ch', 's') +
        '</span></button>' +
        (op
          ? A.map(function (x) {
              return (
                '<div class="row" style="border-top:1px solid var(--line)"><span class="ava">' +
                ini(x.n) +
                '</span><div class="rm"><h3>' +
                esc(x.n) +
                '</h3><p>' +
                x.role +
                '</p></div><span class="rt ' +
                (x.p ? 'ok' : 'bad') +
                '">' +
                (x.p ? 'Present' : 'Absent') +
                '<small>Today</small></span></div>'
              );
            }).join('')
          : '') +
        '</div>';
    });
    return h || '<div class="empty">No staff found.</div>';
  }

  V['principal.directory'] = function () {
    var m = S.dirMode,
      T = { stu: 'Students', tch: 'Teaching staff', non: 'Non-teaching staff' };
    if (m === 'stu') {
      var base = STU.filter(function (x) {
          return x.c === D.c && (D.s === 'All' || x.s === D.s);
        }),
        bo = base.filter(function (x) {
          return !x.g;
        }).length,
        a = Math.round(
          base.reduce(function (s, x) {
            return s + x.att;
          }, 0) / (base.length || 1),
        );
      return {
        title: T[m],
        body:
          '<span class="lbl">Select class</span><div class="cg">' +
          CLS12.map(function (i) {
            return (
              '<button class="' +
              (D.c === i ? 'on' : '') +
              '" data-sc="' +
              i +
              '"' +
              (CNAME[i] ? ' style="font-size:13px"' : '') +
              '>' +
              CSH(i) +
              '</button>'
            );
          }).join('') +
          '</div>' +
          ms([
            [base.length, 'Students'],
            [bo + ' / ' + (base.length - bo), 'Boys / Girls'],
            [a + '%', 'Attendance'],
          ]) +
          chips(
            [['All', 'All sections']].concat(
              SEC(D.c).map(function (s) {
                return [s, s];
              }),
            ),
            D.s,
            'ss',
          ) +
          '<input class="in" id="q" placeholder="Search in ' +
          CLN(D.c) +
          '" value="' +
          esc(D.q) +
          '"><div class="card" id="lst">' +
          dStu() +
          '</div>',
      };
    }
    if (m === 'tch') {
      var A = dTf(),
        pr = A.filter(function (x) {
          return x.p;
        }).length;
      return {
        title: T[m],
        body:
          '<div class="lblrow"><span class="lbl">Subjects' +
          (D.sb.length ? ' · ' + D.sb.length + ' selected' : '') +
          '</span>' +
          (D.sb.length ? '<button class="lk" data-tsb="__all">Clear</button>' : '') +
          '</div>' +
          '<div class="chips mw" role="group" aria-label="Filter by subject">' +
          [['__all', 'All subjects']]
            .concat(
              SUBJ_ALL().map(function (s) {
                return [s, s];
              }),
            )
            .map(function (x) {
              var on = x[0] === '__all' ? !D.sb.length : D.sb.indexOf(x[0]) > -1;
              return (
                '<button class="chip' +
                (on ? ' on' : '') +
                '" aria-pressed="' +
                on +
                '" data-tsb="' +
                x[0] +
                '">' +
                x[1] +
                '</button>'
              );
            })
            .join('') +
          '</div>' +
          ms([
            [A.length, 'Teachers'],
            [pr, 'Present today'],
            [A.length - pr, 'Absent today'],
          ]) +
          '<input class="in" id="q" placeholder="Search teacher" value="' +
          esc(D.q) +
          '"><div class="card" id="lst">' +
          dTch() +
          '</div>' +
          '<p class="note">View only. Teachers are added and their attendance is marked by the Admin.</p>',
      };
    }
    var pn = NON.filter(function (x) {
      return x.p;
    }).length;
    return {
      title: T[m],
      body:
        ms([
          [NON.length, 'Total staff'],
          [pn, 'Present'],
          [NON.length - pn, 'Absent'],
        ]) +
        '<input class="in" id="q" placeholder="Search staff" value="' +
        esc(D.q) +
        '"><div id="lst">' +
        dNon() +
        '</div><p class="note">View only. Staff attendance is marked by the Admin.</p>',
    };
  };

  /* ---- marks (deterministic demo data shared by student profiles and rankings) ---- */
  var EXAMS = ['Unit Test 1', 'Unit Test 2', 'Half-yearly'];
  function subjOf(c, s) {
    var st = secStream(s),
      L = subjFor(c, st || undefined);
    return L && L.length ? L : ['English', 'Mathematics', 'Science'];
  }
  function subjList(c, s) {
    if (s !== 'All') return subjOf(c, s);
    return SEC(c)
      .map(function (x) {
        return subjOf(c, x);
      })
      .reduce(function (a, b) {
        return a.filter(function (v) {
          return b.indexOf(v) > -1;
        });
      });
  }
  function mk(x, j, e) {
    var a = 38 + R(x.i * 7 + 3) * 58,
      v = a + (R(x.i * 31 + j * 17 + e * 101 + 7) - 0.5) * 26 - (e === 2 ? 3 : 0);
    return Math.max(12, Math.min(100, Math.round(v)));
  }
  function pct(x, e, sb) {
    var L = subjOf(x.c, x.s);
    if (sb && sb !== 'All') {
      var j = L.indexOf(sb);
      return j < 0 ? null : mk(x, j, e);
    }
    var t = 0;
    L.forEach(function (_, j) {
      t += mk(x, j, e);
    });
    return Math.round((t / L.length) * 10) / 10;
  }
  function passed(x, e, sb) {
    if (sb && sb !== 'All') return pct(x, e, sb) >= 33;
    return subjOf(x.c, x.s).every(function (_, j) {
      return mk(x, j, e) >= 33;
    });
  }
  function grade(v) {
    return v >= 90
      ? 'A1'
      : v >= 80
        ? 'A2'
        : v >= 70
          ? 'B1'
          : v >= 60
            ? 'B2'
            : v >= 50
              ? 'C1'
              : v >= 40
                ? 'C2'
                : v >= 33
                  ? 'D'
                  : 'E';
  }
  function rankOf(x, e) {
    var L = STU.filter(function (y) {
      return y.c === x.c && y.s === x.s;
    })
      .map(function (y) {
        return pct(y, e);
      })
      .sort(function (a, b) {
        return b - a;
      });
    return [L.indexOf(pct(x, e)) + 1, L.length];
  }
  function stuInfo(x) {
    var q = x.i * 13 + 5,
      sur = x.n.split(' ').slice(1).join(' ');
    return {
      dob: dob(q, 2026 - x.c - 6, 1),
      father: 'Mr. ' + BN[(x.i * 3 + 1) % 15] + ' ' + sur,
      mother: 'Mrs. ' + GN[(x.i * 5 + 2) % 15] + ' ' + sur,
      fm: mob(q + 1),
      mm: mob(q + 2),
      blood: ['A+', 'B+', 'O+', 'AB+', 'A-', 'B-', 'O-'][x.i % 7],
      addr: CITY[x.i % 8],
      aad: 'XXXX XXXX ' + String(1000 + Math.floor(R(q + 3) * 9000)),
      fo: ['Business', 'Farmer', 'Government service', 'Teacher', 'Engineer', 'Shop owner'][
        x.i % 6
      ],
    };
  }
  V['student'] = function (i) {
    var x = STU[+i] || STU[0],
      f = stuInfo(x),
      tb = S.stuTab || 'info',
      cl = secName(x.c, x.s),
      h = '';
    if (tb === 'info')
      h =
        sec('Personal') +
        kv({
          'Full name': esc(x.n),
          Gender: x.g ? 'Female' : 'Male',
          'Date of birth': f.dob,
          'Blood group': f.blood,
          Aadhaar: f.aad,
          Address: f.addr,
          Nationality: 'Indian',
        }) +
        sec('Parents and guardian') +
        kv({
          Father: f.father + '<small>' + f.fo + '</small>',
          'Father’s mobile': '<a href="tel:' + f.fm.replace(/\s/g, '') + '">' + f.fm + '</a>',
          Mother: f.mother,
          'Mother’s mobile': '<a href="tel:' + f.mm.replace(/\s/g, '') + '">' + f.mm + '</a>',
          Guardian: f.father + '<small>Father, primary contact</small>',
        }) +
        sec('School') +
        kv({
          'Admission no.': x.adm,
          'Class and section': cl,
          'Roll no.': x.k,
          Admitted: 'Jun ' + (2026 - x.c + 1) + ', class 1',
          'Academic year': SCHOOL.year,
          Status: st('ok', 'Active'),
        });
    if (tb === 'att') {
      var wd = [
          ['Jun', 18],
          ['Jul', 25],
          ['Aug', 23],
          ['Sep', 24],
          ['Oct', 20],
          ['Nov', 21],
        ],
        tp = 0,
        tw = 0;
      h =
        ms([
          [x.att + '%', 'This year'],
          [x.att < 75 ? '<span class="bad">Low</span>' : '<span class="ok">Good</span>', 'Status'],
          ['75%', 'Required'],
        ]) +
        '<div class="card"><table class="tbl"><thead><tr><th>Month</th><th class="n">Present</th><th class="n">Absent</th><th class="n">%</th></tr></thead><tbody>' +
        wd
          .map(function (m, k) {
            var pr = Math.max(
              0,
              Math.min(m[1], Math.round(m[1] * (x.att / 100 + (R(x.i * 5 + k * 11) - 0.5) * 0.08))),
            );
            tp += pr;
            tw += m[1];
            var v = Math.round((pr / m[1]) * 100);
            return (
              '<tr><td>' +
              m[0] +
              ' 2026</td><td class="n">' +
              pr +
              ' / ' +
              m[1] +
              '</td><td class="n">' +
              (m[1] - pr) +
              '</td><td class="n ' +
              (v < 75 ? 'bad' : '') +
              '">' +
              v +
              '%</td></tr>'
            );
          })
          .join('') +
        '</tbody><tfoot><tr><td>Total</td><td class="n">' +
        tp +
        ' / ' +
        tw +
        '</td><td class="n">' +
        (tw - tp) +
        '</td><td class="n">' +
        Math.round((tp / tw) * 100) +
        '%</td></tr></tfoot></table></div>' +
        '<p class="note">Working days only. Sundays and school holidays are not counted.</p>';
    }
    if (tb === 'acad') {
      var L = subjOf(x.c, x.s);
      h = EXAMS.map(function (en, e) {
        var tot = 0,
          rk = rankOf(x, e),
          p = pct(x, e),
          ok = passed(x, e);
        return (
          sec(en) +
          '<div class="card"><table class="tbl"><thead><tr><th>Subject</th><th class="n">Marks</th><th class="n">Grade</th></tr></thead><tbody>' +
          L.map(function (sb, j) {
            var v = mk(x, j, e);
            tot += v;
            return (
              '<tr><td>' +
              sb +
              '</td><td class="n ' +
              (v < 33 ? 'bad' : '') +
              '">' +
              v +
              ' / 100</td><td class="n">' +
              grade(v) +
              '</td></tr>'
            );
          }).join('') +
          '</tbody><tfoot><tr><td>Total</td><td class="n">' +
          tot +
          ' / ' +
          L.length * 100 +
          '</td><td class="n">' +
          grade(p) +
          '</td></tr></tfoot></table></div>' +
          ms([
            [p + '%', 'Percentage'],
            [rk[0] + ' / ' + rk[1], 'Rank in ' + cl],
            [ok ? '<span class="ok">Pass</span>' : '<span class="bad">Fail</span>', 'Result'],
          ])
        );
      }).join('');
    }
    if (tb === 'hist') {
      var H = [];
      for (var c = (x.c <= 12 ? x.c : 1) - 1; c >= 1; c--) {
        var y = 2026 - (x.c - c),
          v = Math.round((55 + R(x.i * 3 + c * 29) * 40) * 10) / 10;
        H.push([
          y + '–' + String(y + 1).slice(2),
          'Class ' + c,
          v,
          66 + Math.floor(R(x.i + c * 7) * 33),
        ]);
      }
      var cur = pct(x, 2);
      h =
        sec('Current year') +
        card([
          row({
            t: SCHOOL.year + ' · Class ' + cl,
            d: 'Half-yearly ' + cur + '%, attendance ' + x.att + '%',
            end: st('info', 'In progress'),
          }),
        ]) +
        sec('Previous years') +
        (H.length
          ? '<div class="card"><table class="tbl"><thead><tr><th>Year</th><th>Class</th><th class="n">Final %</th><th class="n">Attendance</th></tr></thead><tbody>' +
            H.map(function (r) {
              return (
                '<tr><td>' +
                r[0] +
                '</td><td>' +
                r[1] +
                '</td><td class="n">' +
                r[2] +
                '%</td><td class="n">' +
                r[3] +
                '%</td></tr>'
              );
            }).join('') +
            '</tbody></table></div><p class="note">Promoted every year. Final % is the annual exam result.</p>'
          : '<div class="card empty">First year at this school.</div>') +
        (H.length
          ? sec('Trend') +
            '<div class="card pad">' +
            H.slice(0, 5)
              .reverse()
              .concat([[SCHOOL.year, 'Class ' + x.c + ' (now)', cur]])
              .map(function (r) {
                return bar(r[1] + ' · ' + r[0], Math.round(r[2]), r[2] < 40);
              })
              .join('') +
            '</div>'
          : '');
    }
    return {
      title: x.n,
      sub: 'Class ' + cl + ', roll ' + x.k,
      body:
        '<div class="card pad" style="display:flex;align-items:center;gap:14px"><span class="ava" style="width:56px;height:56px;font-size:18px">' +
        ini(x.n) +
        '</span><div style="min-width:0"><h3 style="font-size:17px;font-weight:600">' +
        esc(x.n) +
        '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">Class ' +
        cl +
        ' · Roll ' +
        x.k +
        ' · ' +
        x.adm +
        '</p></div></div>' +
        tabsH(
          [
            ['info', 'Profile'],
            ['att', 'Attendance'],
            ['acad', 'Academics'],
            ['hist', 'History'],
          ],
          tb,
          'stab',
        ) +
        h,
    };
  };

  V['teacher'] = function (i) {
    var x = TCH[+i] || TCH[0],
      su = tSubs(x),
      cl = tCls(x),
      mb = x.mob || mob(x.i + 700),
      lv = LV[x.lv];
    return {
      title: x.n,
      sub: su.join(', '),
      body:
        '<div class="card pad" style="display:flex;align-items:center;gap:14px"><span class="ava" style="width:56px;height:56px;font-size:18px">' +
        ini(x.n) +
        '</span><div style="min-width:0"><h3 style="font-size:17px;font-weight:600">' +
        esc(x.n) +
        '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">Teacher · ' +
        esc(su.join(', ')) +
        '</p><p class="' +
        (x.pend ? 'warn' : x.p ? 'ok' : 'bad') +
        '" style="font-size:12px;font-weight:600;margin-top:4px">' +
        (x.pend === 1
          ? 'Waiting for approval'
          : x.pend
            ? 'Rejected'
            : x.p
              ? 'Present today'
              : 'Absent today') +
        '</p></div></div>' +
        sec('Personal') +
        kv({
          'Full name': esc(x.n),
          Gender: tG(x),
          'Date of birth': x.dob || dob(x.i + 900, 1972, 26),
          Location: x.loc || CITY[x.i % 8],
          Mobile: '<a href="tel:' + mb.replace(/\s/g, '') + '">' + mb + '</a>',
          Email: '<a href="mailto:' + mail(x.n) + '">' + mail(x.n) + '</a>',
        }) +
        sec('Education') +
        kv({
          Degree: DEG[su[0]] || 'Graduate in ' + (su[0] || '—'),
          'Teaching qualification': 'B.Ed.',
          'Other qualifications': x.i % 3 ? 'CTET qualified' : 'UGC NET qualified',
        }) +
        sec('Teaching') +
        kv({
          'Subjects taught': esc(su.join(', ')) || '—',
          'Assigned classes': cl.length ? cl.join(', ') : 'None yet',
          'Class teacher of': x.ct || 'None',
          Level: lv ? lv[0] + ' (' + lv[1] + ')' : '—',
        }) +
        sec('Account') +
        kv({
          'Employee ID': x.emp || 'EMP-T-' + String(101 + x.i).padStart(4, '0'),
          Username: '<span class="cred">' + (x.u || '—') + '</span>',
          Joined: x.join || dob(x.i + 950, 2008, 17),
          'Account status':
            x.pend === 1
              ? st('wait', 'Pending approval')
              : x.pend
                ? st('no', 'Rejected')
                : st('ok', 'Active'),
        }) +
        '<p class="note">View only. Teacher accounts and attendance are managed by the Admin.</p>',
    };
  };

  var PF = { e: 1, c: 10, s: 'All', sb: 'All', g: 'All', band: 'All' };
  function pfFix() {
    if (SEC(PF.c).indexOf(PF.s) < 0) PF.s = 'All';
    if (PF.sb !== 'All' && subjList(PF.c, PF.s).indexOf(PF.sb) < 0) PF.sb = 'All';
  }
  V['perf'] = function () {
    pfFix();
    var f = PF,
      SL = subjList(f.c, f.s),
      lab = f.s === 'All' ? CLN(f.c) : 'Class ' + secName(f.c, f.s),
      pop = STU.filter(function (x) {
        return x.c === f.c && (f.s === 'All' || x.s === f.s);
      })
        .map(function (x) {
          return { x: x, v: pct(x, f.e, f.sb), ok: passed(x, f.e, f.sb) };
        })
        .sort(function (a, b) {
          return b.v - a.v || a.x.n.localeCompare(b.x.n);
        });
    pop.forEach(function (o, k) {
      o.r = k && o.v === pop[k - 1].v ? pop[k - 1].r : k + 1;
    });
    var V2 = pop.filter(function (o) {
        return (
          (f.g === 'All' || (f.g === 'Girls') === o.x.g) &&
          (f.band === 'All' ||
            (f.band === 'Pass' && o.ok) ||
            (f.band === 'Fail' && !o.ok) ||
            (f.band === '75' && o.v >= 75) ||
            (f.band === '40' && o.v < 40))
        );
      }),
      n = V2.length,
      avg = n
        ? Math.round(
            (V2.reduce(function (a, o) {
              return a + o.v;
            }, 0) /
              n) *
              10,
          ) / 10
        : 0,
      pr = n
        ? Math.round(
            (V2.filter(function (o) {
              return o.ok;
            }).length /
              n) *
              100,
          )
        : 0,
      cs = STU.filter(function (x) {
        return (
          x.c === f.c &&
          (f.s === 'All' || x.s === f.s) &&
          (f.g === 'All' || (f.g === 'Girls') === x.g)
        );
      });
    return {
      title: 'Academic performance',
      sub: EXAMS[f.e] + ', ' + SCHOOL.year,
      body:
        '<span class="lbl">Exam</span>' +
        chips(
          EXAMS.map(function (x, k) {
            return [k, x];
          }),
          f.e,
          'pfe',
        ) +
        '<span class="lbl">Class</span><div class="cg">' +
        CLS12.map(function (c) {
          return (
            '<button class="' +
            (f.c === c ? 'on' : '') +
            '" data-pfc="' +
            c +
            '" aria-pressed="' +
            (f.c === c) +
            '"' +
            (CNAME[c] ? ' style="font-size:13px"' : '') +
            '>' +
            CSH(c) +
            '</button>'
          );
        }).join('') +
        '</div>' +
        '<span class="lbl">Section</span>' +
        chips(
          [['All', 'All sections']].concat(
            SEC(f.c).map(function (s) {
              return [s, s];
            }),
          ),
          f.s,
          'pfs',
        ) +
        '<span class="lbl">Subject</span>' +
        chips(
          [['All', 'All subjects']].concat(
            SL.map(function (s) {
              return [s, s];
            }),
          ),
          f.sb,
          'pfsb',
        ) +
        '<span class="lbl">Students</span>' +
        chips(
          [
            ['All', 'Everyone'],
            ['Boys', 'Boys'],
            ['Girls', 'Girls'],
          ],
          f.g,
          'pfg',
        ) +
        '<span class="lbl">Result</span>' +
        chips(
          [
            ['All', 'All results'],
            ['Pass', 'Passed'],
            ['Fail', 'Failed'],
            ['75', '75% and above'],
            ['40', 'Below 40%'],
          ],
          f.band,
          'pfb',
        ) +
        ms([
          [n, 'Students'],
          [avg + '%', 'Average'],
          [pr + '%', 'Pass rate'],
          [n ? V2[0].v + '%' : '—', 'Highest'],
        ]) +
        (f.sb === 'All'
          ? sec('Subject average · ' + lab) +
            '<div class="card pad">' +
            SL.map(function (sb) {
              var a = cs.length
                ? Math.round(
                    cs.reduce(function (t, x) {
                      return t + pct(x, f.e, sb);
                    }, 0) / cs.length,
                  )
                : 0;
              return bgo(bar(sb, a, a < 50), 'data-pfsb="' + sb + '"');
            }).join('') +
            '</div><p class="note">Tap a subject to rank students by it. Red bars average below 50%.</p>'
          : '') +
        (f.s === 'All'
          ? sec('Sections · ' + lab) +
            card(
              SEC(f.c).map(function (s) {
                var P = pop.filter(function (o) {
                    return o.x.s === s;
                  }),
                  a = P.length
                    ? Math.round(
                        (P.reduce(function (t, o) {
                          return t + o.v;
                        }, 0) /
                          P.length) *
                          10,
                      ) / 10
                    : 0,
                  p = P.length
                    ? Math.round(
                        (P.filter(function (o) {
                          return o.ok;
                        }).length /
                          P.length) *
                          100,
                      )
                    : 0;
                return (
                  '<button class="row" data-pfs="' +
                  s +
                  '"><div class="rm"><h3>' +
                  secName(f.c, s) +
                  '</h3><p>' +
                  P.length +
                  ' students · pass rate ' +
                  p +
                  '%</p></div><span class="rt">' +
                  a +
                  '%<small>average</small></span><span class="ch">' +
                  ic('ch', 's') +
                  '</span></button>'
                );
              }),
            )
          : '') +
        sec('Ranking · ' + lab + (f.sb !== 'All' ? ' · ' + f.sb : '')) +
        (n
          ? '<div class="card">' +
            V2.map(function (o) {
              return (
                '<button class="row" data-go="student:' +
                o.x.i +
                '"><span class="rk' +
                (o.r <= 3 ? ' t' + o.r : '') +
                '">' +
                o.r +
                '</span><div class="rm"><h3>' +
                esc(o.x.n) +
                '</h3><p>' +
                secName(o.x.c, o.x.s) +
                ' · Roll ' +
                o.x.k +
                '</p></div><span class="rt ' +
                (o.ok ? '' : 'bad') +
                '">' +
                o.v +
                '%<small>' +
                (o.ok ? grade(o.v) : 'Fail') +
                '</small></span><span class="ch">' +
                ic('ch', 's') +
                '</span></button>'
              );
            }).join('') +
            '</div>'
          : '<div class="card empty">No students match these filters.</div>') +
        '<p class="note">Ranked from highest to lowest. Students with the same score share a rank. Pass mark is 33 in every subject.</p>',
    };
  };

  /* ---- Classes and sections overview ---- */
  function SECS() {
    var o = [];
    CLS12.forEach(function (c) {
      SEC(c).forEach(function (s) {
        o.push({
          c: c,
          s: s,
          t: TCH.find(function (t) {
            return t.ct === c + '-' + s && !t.pend;
          }),
        });
      });
    });
    return o;
  }
  function secStat(c, s) {
    var L = STU.filter(function (x) {
        return x.c === c && x.s === s;
      }),
      n = L.length,
      g = L.filter(function (x) {
        return x.g;
      }).length,
      P = L.map(function (x) {
        return { x: x, v: pct(x, 1) };
      }).sort(function (a, b) {
        return b.v - a.v;
      });
    return {
      n: n,
      g: g,
      b: n - g,
      att: n
        ? Math.round(
            L.reduce(function (t, x) {
              return t + x.att;
            }, 0) / n,
          )
        : 0,
      avg: n
        ? Math.round(
            (P.reduce(function (t, o) {
              return t + o.v;
            }, 0) /
              n) *
              10,
          ) / 10
        : 0,
      pass: n
        ? Math.round(
            (L.filter(function (x) {
              return passed(x, 1);
            }).length /
              n) *
              100,
          )
        : 0,
      top: P[0],
    };
  }
  V['classes'] = function () {
    var all = SECS(),
      tot = 0,
      ta = 0,
      h = '';
    LV.concat([['Pre-primary and other classes', '']]).forEach(function (l, li) {
      var rg = LVC[li],
        CS = CLS12.filter(function (c) {
          return rg ? c >= rg[0] && c <= rg[1] : c > 12;
        });
      if (!CS.length) return;
      h += sec(l[0] + (l[1] ? ' · ' + l[1] : ''));
      CS.forEach(function (c) {
        var rows = [],
          cn = 0,
          cp = 0;
        SEC(c).forEach(function (s) {
          var st2 = secStat(c, s),
            t = TCH.find(function (x) {
              return x.ct === c + '-' + s && !x.pend;
            });
          cn += st2.n;
          cp += st2.pass * st2.n;
          tot += st2.n;
          ta += st2.att * st2.n;
          rows.push(
            row({
              av: s.length > 1 ? s.slice(0, 3) : s,
              t: secName(c, s),
              d:
                (t ? 'Class teacher: ' + esc(t.n) : '<span class="bad">No class teacher</span>') +
                ' · ' +
                st2.n +
                ' students',
              end:
                '<span class="' +
                (st2.pass < 85 ? 'warn' : '') +
                '">' +
                st2.pass +
                '%</span><small>pass rate</small>',
              is: isheet(
                'Class ' + secName(c, s),
                t ? 'Class teacher: ' + esc(t.n) : 'No class teacher assigned',
                {
                  Students: st2.n + '<small>' + st2.b + ' boys, ' + st2.g + ' girls</small>',
                  Attendance:
                    '<span class="' + (st2.att < 80 ? 'bad' : 'ok') + '">' + st2.att + '%</span>',
                  'Average, Unit Test 2': st2.avg + '%',
                  'Pass rate, Unit Test 2': st2.pass + '%',
                  Topper: st2.top ? esc(st2.top.x.n) + '<small>' + st2.top.v + '%</small>' : '—',
                  Subjects: subjOf(c, s).join(', '),
                },
                '<button class="bt ol" data-act="clsStu:' +
                  c +
                  ':' +
                  s +
                  '">Students</button><button class="bt" data-act="clsPerf:' +
                  c +
                  ':' +
                  s +
                  '">Performance</button>',
              ),
            }),
          );
        });
        h +=
          '<div class="card"><button class="row" data-act="clsPerf:' +
          c +
          ':All" style="background:var(--hov)"><div class="rm"><h3>' +
          CLN(c) +
          '</h3><p>' +
          SEC(c).length +
          ' sections · ' +
          cn +
          ' students · pass rate ' +
          (cn ? Math.round(cp / cn) : 0) +
          '%</p></div><span class="lk" style="font-size:12px">Ranking</span><span class="ch">' +
          ic('ch', 's') +
          '</span></button>' +
          rows.join('') +
          '</div>';
      });
    });
    return {
      title: 'Classes and sections',
      sub: SCHOOL.year + ' · Unit Test 2',
      body:
        ms([
          [String(CLS12.length), 'Classes'],
          [all.length, 'Sections'],
          [tot.toLocaleString('en-IN'), 'Students'],
          [(tot ? Math.round(ta / tot) : 0) + '%', 'Attendance'],
        ]) +
        '<p class="note">Tap a section for details, its student list and performance. Tap a class for the full class ranking.</p>' +
        h,
    };
  };

  V['staffperf'] = function () {
    return {
      title: 'Staff performance',
      sub: 'This term',
      body: card(
        [
          ['Rahul Deshmukh', 'Mathematics, 7–10', 98, 3],
          ['Anjali Patil', 'English, 6–7', 96, 5],
          ['Nitin Raut', 'Physics, 11–12', 84, 9],
          ['Swati Barapatre', 'Science, 10', 99, 1],
          ['Amol Bisen', 'Social Science, 9–10', 95, 4],
        ].map(function (s) {
          return row({
            av: ini(s[0]),
            t: s[0],
            d: s[1] + ', ' + s[3] + ' of 12 leaves used',
            end:
              '<span class="' +
              (s[2] < 90 ? 'bad' : '') +
              '">' +
              s[2] +
              '%</span><small>present</small>',
            is: isheet(
              s[0],
              s[1],
              {
                Attendance: '<span class="' + (s[2] < 90 ? 'bad' : 'ok') + '">' + s[2] + '%</span>',
                'Leaves used': s[3] + ' of 12',
                Assignments: s[2] > 95 ? 'All on time' : '2 late',
              },
              '<button class="bt ol" data-go="leaves">Leave history</button><button class="bt" data-act="toast:Message sent to ' +
                s[0] +
                '">Message</button>',
            ),
          });
        }),
      ),
    };
  };

  V['calendar'] = function () {
    var ev = { 2: 1, 14: 1, 28: 1 },
      hol = [1, 8, 15, 22, 29],
      c = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        .map(function (d) {
          return '<div class="h">' + d + '</div>';
        })
        .join('');
    for (var i = 0; i < 6; i++) c += '<div></div>';
    var EVN = {
      2: 'Science exhibition setup',
      14: 'Children’s Day assembly',
      28: 'Inter-school sports meet',
    };
    for (var d = 1; d <= 30; d++) {
      var n = isheet(
        d + ' November 2026',
        hol.indexOf(d) > -1 ? 'Holiday' : '',
        { Events: EVN[d] || 'None' },
        '<button class="bt ol" data-act="close">Close</button><button class="bt" data-act="addEv">Add event</button>',
      );
      c +=
        '<button class="d' +
        (ev[d] ? ' ev' : '') +
        (d === 26 ? ' today' : '') +
        (hol.indexOf(d) > -1 ? ' hol' : '') +
        '" data-act="is:' +
        n +
        '" aria-label="' +
        d +
        ' November">' +
        d +
        '</button>';
    }
    return {
      title: 'November 2026',
      sub: 'School calendar',
      body:
        '<div class="card"><div class="cal">' +
        c +
        '</div></div><p class="note">Shaded days have events. Sundays and holidays are in red.</p>' +
        sec('Events this month') +
        card([
          row({
            ico: 'users',
            t: 'Inter-school sports meet',
            d: 'Sat 28 Nov, 9 am–1 pm, classes 6–10',
            end: st('info', 'Students'),
            is: isheet(
              'Inter-school sports meet',
              'Sat 28 Nov, 9 am–1 pm',
              { For: 'Classes 6–10', Venue: 'School ground', 'In charge': 'Amol Bisen' },
              '<button class="bt ol" data-act="toast:Event editing opens here">Edit</button><button class="bt" data-act="toast:Reminder sent to classes 6–10">Send reminder</button>',
            ),
          }),
          row({
            ico: 'flag',
            t: 'Children’s Day assembly',
            d: 'Sat 14 Nov, all students',
            end: st('ok', 'Done'),
            is: isheet('Children’s Day assembly', 'Sat 14 Nov', {
              For: 'All students',
              Status: st('ok', 'Done'),
            }),
          }),
          row({
            ico: 'layers',
            t: 'Science exhibition setup',
            d: 'Mon 2 Nov, Science department',
            end: st('ok', 'Done'),
            is: isheet('Science exhibition setup', 'Mon 2 Nov', {
              For: 'Science department',
              Status: st('ok', 'Done'),
            }),
          }),
        ]) +
        '<button class="bt ol w" data-act="addEv">' +
        ic('plus', 's') +
        'Add event</button>',
    };
  };

  V['leaves'] = function () {
    return {
      title: 'Staff leave',
      sub: 'Today and next 7 days',
      body:
        sec('Away today') +
        card([
          row({
            av: 'NR',
            t: 'Nitin Raut',
            d: 'Sick leave, 26–27 Nov',
            end: st('ok', 'Approved'),
            is: isheet(
              'Nitin Raut',
              'Sick leave, 26–27 Nov',
              {
                Type: 'Sick leave',
                Dates: '26–27 Nov',
                Cover: '<span class="bad">4 periods open</span>',
              },
              '<button class="bt ol" data-act="toast:Calling Nitin Raut">Call</button><button class="bt" data-act="toast:Message sent to Nitin Raut">Message</button>',
            ),
          }),
          row({
            av: 'PB',
            t: 'Pooja Bhende',
            d: 'Half day from 12:30 pm',
            end: st('ok', 'Approved'),
            is: isheet(
              'Pooja Bhende',
              'Half day from 12:30 pm',
              { Type: 'Half day', From: '12:30 pm', 'Approved by': 'Meera Kulkarni' },
              '<button class="bt ol" data-act="toast:Calling Pooja Bhende">Call</button><button class="bt" data-act="toast:Message sent to Pooja Bhende">Message</button>',
            ),
          }),
          row({
            av: 'AL',
            t: 'Ashok Lanjewar',
            d: 'Checked in late, 9:05 am',
            end: st('wait', 'Late'),
            is: isheet(
              'Ashok Lanjewar',
              'Checked in late, 9:05 am',
              { 'Check-in': '9:05 am', 'Late this month': '2 times' },
              '<button class="bt ol" data-act="toast:Calling Ashok Lanjewar">Call</button><button class="bt" data-act="toast:Message sent to Ashok Lanjewar">Message</button>',
            ),
          }),
          row({
            av: 'RU',
            t: 'Ramesh Uikey',
            d: 'Not checked in',
            end: st('no', 'Absent'),
            is: isheet(
              'Ramesh Uikey',
              'Not checked in',
              { 'Check-in': '<span class="bad">None</span>', 'Leave applied': 'No' },
              '<button class="bt ol" data-act="toast:Calling Ramesh Uikey">Call</button><button class="bt" data-act="toast:Message sent to Ramesh Uikey">Message</button>',
            ),
          }),
        ]) +
        sec('Upcoming') +
        card([
          row({
            av: 'RD',
            t: 'Rahul Deshmukh',
            d: 'Casual leave, 1–2 Dec',
            end: st('wait', 'Pending'),
            go: 'appr:APR-2611-0381',
          }),
          row({
            av: 'SG',
            t: 'Sanjay Gedam',
            d: 'Earned leave, 3–5 Dec',
            end: st('ok', 'Approved'),
            is: isheet(
              'Sanjay Gedam',
              'Earned leave, 3–5 Dec',
              { Type: 'Earned leave', Dates: '3–5 Dec', 'Approved by': 'Dr. Sunita Mahajan' },
              '<button class="bt ol" data-act="toast:Calling Sanjay Gedam">Call</button><button class="bt" data-act="toast:Message sent to Sanjay Gedam">Message</button>',
            ),
          }),
        ]),
    };
  };

  V['notices'] = function () {
    var AU = ['All', 'Students', 'Teachers'],
      N = NOTICES.filter(function (n) {
        return S.noticeF === 'All' || n.a === S.noticeF;
      });
    return {
      title: 'Notices',
      body:
        '<button class="bt w" data-go="compose">' +
        ic('plus', 's') +
        'New notice</button>' +
        chips(
          AU.map(function (a) {
            return [a, a];
          }),
          S.noticeF,
          'nf',
        ) +
        '<div class="card">' +
        (N.length
          ? N.map(function (n) {
              return row({
                t: esc(n.t),
                d: n.a + ', ' + n.w + (n.imp ? ' · <span class="bad">Important</span>' : ''),
                is: isheet(
                  esc(n.t),
                  'Published ' + n.w,
                  {
                    'Sent to': n.a,
                    Priority: n.imp ? '<span class="bad">Important</span>' : 'Normal',
                    'Seen by': n.a === 'Teachers' ? '58 of 62' : '1,102 of 1,248',
                  },
                  '<button class="bt ol" data-act="toast:Notice removed">Remove</button><button class="bt" data-act="toast:Notice sent again">Resend</button>',
                ),
              });
            }).join('')
          : '<div class="empty">No notices for this group.</div>') +
        '</div>' +
        sec('Expired') +
        card([
          row({
            t: 'Diwali vacation, 9–13 Nov',
            d: 'All',
            end: st('', 'Expired'),
            is: isheet(
              'Diwali vacation, 9–13 Nov',
              'Expired 13 Nov',
              { 'Sent to': 'All', Status: st('', 'Expired') },
              '<button class="bt" data-act="toast:Notice republished">Republish</button>',
            ),
          }),
        ]),
    };
  };

  /* ---- Communication: groups ---- */
  var GLOGO = [
    ['users', '--c1'],
    ['book', '--c2'],
    ['flag', '--c3'],
    ['chart', '--c4'],
    ['cal', '--c1'],
    ['mega', '--c2'],
    ['shield', '--c3'],
    ['msg', '--c4'],
  ];
  var GROUPS = [
    {
      id: 'g1',
      n: 'All Staff',
      d: 'Teaching and non-teaching staff',
      def: 'staff',
      logo: { sch: 1, b: 'users' },
      msgs: [
        {
          by: 'Dr. Sunita Mahajan',
          me: 1,
          t: 'Staff meeting on Friday at 2:30 pm in the conference hall.',
          w: 'Yesterday, 4:10 pm',
        },
        {
          by: 'Meera Kulkarni',
          t: 'Noted. I will share the agenda by Thursday.',
          w: 'Yesterday, 4:22 pm',
        },
      ],
    },
    {
      id: 'g2',
      n: 'Whole School',
      d: 'All students and all school staff',
      def: 'school',
      logo: { sch: 1, b: 'school' },
      msgs: [
        {
          by: 'Dr. Sunita Mahajan',
          me: 1,
          t: 'Winter uniform is compulsory from 1 December.',
          w: '20 Nov, 9:00 am',
        },
      ],
    },
  ];
  function gCount(g) {
    return g.def === 'staff'
      ? 1 + ADM.length + TCH.length + NON.length
      : g.def === 'school'
        ? 1 + ADM.length + TCH.length + NON.length + STU.length
        : g.keys.length + 1;
  }
  function gLogo(lg, big) {
    if (lg.img)
      return (
        '<span class="glogo' +
        (big ? ' lg' : '') +
        '" style="background-image:url(' +
        lg.img +
        ')"></span>'
      );
    if (lg.sch)
      return (
        '<span class="glogo sch' +
        (big ? ' lg' : '') +
        '">' +
        SCHOOL.mono +
        '<span class="gb">' +
        ic(lg.b) +
        '</span></span>'
      );
    var o = GLOGO[lg.i || 0];
    return (
      '<span class="glogo' +
      (big ? ' lg' : '') +
      '" style="--gc:var(' +
      o[1] +
      ')">' +
      ic(o[0]) +
      '</span>'
    );
  }
  function gFind(id) {
    return GROUPS.find(function (g) {
      return g.id === id;
    });
  }
  function gRow(g) {
    var m = g.msgs[g.msgs.length - 1];
    return (
      '<button class="grow" data-go="group:' +
      g.id +
      '">' +
      gLogo(g.logo) +
      '<div class="rm" style="min-width:0;flex:1"><h3>' +
      esc(g.n) +
      '</h3><p>' +
      (m ? (m.me ? 'You: ' : esc(m.by.split(' ')[0]) + ': ') + esc(m.t) : esc(g.d)) +
      '</p></div><span class="rt">' +
      gCount(g).toLocaleString('en-IN') +
      '<small>members</small></span></button>'
    );
  }
  V['comm'] = function () {
    var D2 = GROUPS.filter(function (g) {
        return g.def;
      }),
      C = GROUPS.filter(function (g) {
        return !g.def;
      });
    return {
      title: 'Communication',
      sub: 'Message staff and students in groups',
      body:
        '<button class="bt w" data-go="newgroup">' +
        ic('plus', 's') +
        'Create group</button>' +
        sec('Default groups') +
        '<div class="card">' +
        D2.map(gRow).join('') +
        '</div>' +
        sec('Your groups') +
        (C.length
          ? '<div class="card">' + C.map(gRow).join('') + '</div>'
          : '<div class="card empty">No custom groups yet.<br>Create one to message any mix of staff and students.</div>') +
        sec('Notices and circulars') +
        card([
          row({
            ico: 'mega',
            t: 'Notices',
            d: NOTICES.length + ' active · publish to classes or staff',
            go: 'notices',
          }),
        ]),
    };
  };
  V['group'] = function (id) {
    var g = gFind(id);
    if (!g)
      return { title: 'Group', body: '<div class="card empty">This group no longer exists.</div>' };
    var mem = g.keys ? g.keys.map(gName) : null;
    return {
      title: g.n,
      sub: gCount(g).toLocaleString('en-IN') + ' members',
      body:
        '<div class="card pad" style="display:flex;align-items:center;gap:14px">' +
        gLogo(g.logo, 1) +
        '<div style="min-width:0"><h3 style="font-size:17px;font-weight:600">' +
        esc(g.n) +
        '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">' +
        esc(g.d) +
        '</p><p style="font-size:12px;margin-top:4px;color:var(--ac);font-weight:600">' +
        (g.def ? 'Default group · ' + SCHOOL.name : 'Custom group · created by you') +
        '</p></div></div>' +
        (mem
          ? '<details class="card pad" style="font-size:13px"><summary style="cursor:pointer;font-weight:600">Members (' +
            (mem.length + 1) +
            ')</summary><p class="mut" style="margin-top:8px;line-height:1.6">You, ' +
            esc(mem.slice(0, 40).join(', ')) +
            (mem.length > 40 ? ' and ' + (mem.length - 40) + ' more' : '') +
            '</p></details>'
          : '') +
        '<div class="msgs" id="msgs">' +
        (g.msgs.length
          ? g.msgs
              .map(function (m) {
                return (
                  '<div class="bub' +
                  (m.me ? ' me' : '') +
                  '">' +
                  (m.me ? '' : '<b>' + esc(m.by) + '</b>') +
                  esc(m.t) +
                  '<small>' +
                  m.w +
                  '</small></div>'
                );
              })
              .join('')
          : '<div class="empty">No messages yet. Say hello to the group.</div>') +
        '</div>',
      dock:
        '<div class="cmp"><input class="in" id="gmsg" data-g="' +
        g.id +
        '" placeholder="Message ' +
        esc(g.n) +
        '" autocomplete="off" aria-label="Message"><button class="bt" data-act="gsend:' +
        g.id +
        '" aria-label="Send">' +
        ic('send', 's') +
        '</button></div>',
    };
  };

  /* create group */
  var G = { n: '', logo: 0, img: null, sel: {}, q: '', open: {} };
  function gReset() {
    G = { n: '', logo: 0, img: null, sel: {}, q: '', open: {} };
  }
  function gName(k) {
    var p = k.split(':'),
      i = +p[1];
    return p[0] === 'adm' || p[0] === 'vp'
      ? ADM[i].n
      : p[0] === 'tch'
        ? TCH[i].n
        : p[0] === 'non'
          ? NON[i].n
          : STU[i].n;
  }
  function gRoles() {
    return [
      [
        'adm',
        'Admin',
        ADM.map(function (x, i) {
          return x.role === 'Admin' ? { k: 'adm:' + i, n: x.n, d: 'Admin · ' + x.u } : null;
        }).filter(Boolean),
      ],
      [
        'vp',
        'Vice Principal',
        ADM.map(function (x, i) {
          return x.role === 'Vice Principal'
            ? { k: 'vp:' + i, n: x.n, d: 'Vice Principal · ' + x.u }
            : null;
        }).filter(Boolean),
      ],
      [
        'tch',
        'Teaching staff',
        TCH.map(function (x) {
          return { k: 'tch:' + x.i, n: x.n, d: tSubs(x).join(', ') };
        }),
      ],
      [
        'non',
        'Non-teaching staff',
        NON.map(function (x) {
          return { k: 'non:' + x.i, n: x.n, d: x.role };
        }),
      ],
      [
        'stu',
        'Students',
        STU.map(function (x) {
          return {
            k: 'stu:' + x.i,
            n: x.n,
            d: 'Class ' + secName(x.c, x.s) + ' · Roll ' + x.k,
            c: x.c,
          };
        }),
      ],
    ];
  }
  function gBox(L) {
    var n = L.filter(function (m) {
      return G.sel[m.k];
    }).length;
    return (
      '<span class="cbx' +
      (n && n === L.length ? ' on' : n ? ' part' : '') +
      '" aria-hidden="true">' +
      (n && n === L.length ? ic('tick') : '') +
      '</span>'
    );
  }
  function gMem(m) {
    var on = !!G.sel[m.k];
    return (
      '<button class="row" data-gm="' +
      m.k +
      '" role="checkbox" aria-checked="' +
      on +
      '"><span class="ava">' +
      ini(m.n) +
      '</span><div class="rm"><h3>' +
      esc(m.n) +
      '</h3><p>' +
      esc(m.d) +
      '</p></div><span class="cbx' +
      (on ? ' on' : '') +
      '" aria-hidden="true">' +
      (on ? ic('tick') : '') +
      '</span></button>'
    );
  }
  function gHead(key, t, L, op) {
    var n = L.filter(function (m) {
      return G.sel[m.k];
    }).length;
    return (
      '<div class="grh' +
      (op ? ' op' : '') +
      '"><button data-gopen="' +
      key +
      '" style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;text-align:left" aria-expanded="' +
      !!op +
      '"><span class="tw">' +
      ic('ch', 's') +
      '</span><div class="rm"><h3>' +
      t +
      '</h3><p>' +
      n +
      ' of ' +
      L.length +
      ' selected</p></div></button><button data-gall="' +
      key +
      '" role="checkbox" aria-checked="' +
      (n === L.length) +
      '" aria-label="Select all ' +
      t +
      '" style="display:grid;padding:4px">' +
      gBox(L) +
      '</button></div>'
    );
  }
  function gList() {
    var q = G.q.trim().toLowerCase(),
      RL = gRoles(),
      h = '';
    if (q) {
      RL.forEach(function (r) {
        var M = r[2].filter(function (m) {
          return m.n.toLowerCase().indexOf(q) > -1 || m.d.toLowerCase().indexOf(q) > -1;
        });
        if (!M.length) return;
        h +=
          '<div class="card"><div class="grh"><div class="rm"><h3>' +
          r[1] +
          '</h3><p>' +
          M.length +
          ' match' +
          (M.length > 1 ? 'es' : '') +
          '</p></div></div><div class="gsub">' +
          M.slice(0, 60).map(gMem).join('') +
          (M.length > 60
            ? '<p class="note" style="padding:10px 8px;margin:0">Showing 60 of ' +
              M.length +
              '. Type more to narrow down.</p>'
            : '') +
          '</div></div>';
      });
      return h || '<div class="card empty">No one matches “' + esc(G.q) + '”.</div>';
    }
    RL.forEach(function (r) {
      var op = G.open[r[0]];
      h += '<div class="card">' + gHead(r[0], r[1], r[2], op);
      if (op) {
        if (r[0] === 'stu') {
          h += '<div class="gsub">';
          CLS12.forEach(function (c) {
            var CM = r[2].filter(function (m) {
                return m.c === c;
              }),
              ok = 'stu:' + c;
            h += gHead(ok, CLN(c), CM, G.open[ok]);
            if (G.open[ok]) h += '<div class="gsub">' + CM.map(gMem).join('') + '</div>';
          });
          h += '</div>';
        } else
          h +=
            '<div class="gsub">' +
            (r[2].length
              ? r[2].map(gMem).join('')
              : '<p class="note" style="padding:10px 8px;margin:0">No accounts yet.</p>') +
            '</div>';
      }
      h += '</div>';
    });
    return h;
  }
  function gSelN() {
    return Object.keys(G.sel).length;
  }
  function gRefresh() {
    var l = $('#glist');
    if (l) l.innerHTML = gList();
    var n = gSelN(),
      c = $('#gcount');
    if (c)
      c.innerHTML = n
        ? n + ' selected · <button class="lk" data-gclear>Clear</button>'
        : 'None selected';
    var b = $('#gcbtn');
    if (b) b.textContent = n ? 'Create group (' + (n + 1) + ')' : 'Create group';
  }
  function gLogoGrid() {
    return (
      '<div class="lgrid" role="radiogroup" aria-label="Group logo">' +
      GLOGO.map(function (o, i) {
        var on = !G.img && G.logo === i;
        return (
          '<button class="' +
          (on ? 'on' : '') +
          '" data-glogo="' +
          i +
          '" role="radio" aria-checked="' +
          on +
          '">' +
          gLogo({ i: i }) +
          '</button>'
        );
      }).join('') +
      (G.img
        ? '<button class="on" role="radio" aria-checked="true">' +
          gLogo({ img: G.img }) +
          '</button>'
        : '') +
      '<label class="up">' +
      ic('upload', 's') +
      'Upload<input type="file" accept="image/*" hidden onchange="gImg(this)"></label></div>'
    );
  }
  window.gImg = gImg;
  function gImg(inp) {
    var f = inp.files[0];
    if (!f) return;
    if (f.size > 2e6) return toast('Choose an image under 2 MB');
    var rd = new FileReader();
    rd.onload = function () {
      G.img = rd.result;
      $('#glogos').innerHTML = gLogoGrid();
    };
    rd.readAsDataURL(f);
  }
  V['newgroup'] = function () {
    return {
      title: 'Create group',
      sub: 'Pick a name, a logo and members',
      body:
        field('Group name', input(G.n, 'e.g. Class 10 teachers', 'text', 'gname')) +
        '<span class="lbl">Group logo</span><div id="glogos">' +
        gLogoGrid() +
        '</div>' +
        '<div class="lblrow"><span class="lbl">Members</span><span class="faint" id="gcount"></span></div>' +
        '<p class="note">You are added automatically. Pick people from any role, or tick a role or class to add everyone in it.</p>' +
        '<input class="in" id="gq" placeholder="Search by name, class or subject" value="' +
        esc(G.q) +
        '" autocomplete="off"><div id="glist">' +
        gList() +
        '</div>',
      dock: '<div class="btns"><button class="bt ol" data-act="back">Cancel</button><button class="bt" data-act="gcreate" id="gcbtn">Create group</button></div>',
    };
  };

  V['compose'] = function () {
    return {
      title: 'New notice',
      sub: 'Published to the app and as a push notification',
      body:
        field('Title', input('', 'e.g. School closed on Friday', 'text', 'nt')) +
        field('Message', textarea('', 'What should people know?')) +
        '<label class="lbl">Send to</label>' +
        fakeChips(['All', 'Students', 'Teachers', 'Selected classes']) +
        '<div class="two">' +
        field('Publish on', input('2026-11-26', '', 'date')) +
        field('Expires on', input('2026-12-05', '', 'date')) +
        '</div>' +
        field('Attachment', fileBtn('Add PDF or image, up to 10 MB'), true) +
        '<div class="card pad" style="display:flex;align-items:center"><b style="font-weight:600">Mark as important</b><button class="tg" data-tg aria-label="Mark as important"></button></div>',
      dock: '<div class="btns"><button class="bt" data-act="publish">Publish notice</button></div>',
    };
  };

  var ADM = [
      {
        n: 'Kavita Joshi',
        role: 'Admin',
        u: 'sch0001a0109',
        g: 'Female',
        st: 'Active',
        last: 'Today, 9:42 am',
      },
      {
        n: 'Vikas Tembhurne',
        role: 'Admin',
        u: 'sch0001a0110',
        g: 'Male',
        st: 'Active',
        last: 'Yesterday, 5:18 pm',
      },
      {
        n: 'Meera Kulkarni',
        role: 'Vice Principal',
        u: 'sch0001vp101000',
        g: 'Female',
        st: 'Active',
        last: 'Today, 8:40 am',
      },
    ],
    ADM_SEQ = 111,
    VP_SEQ = 101001;
  /* Username: sch + 4-digit school no. + role code + serial.
   Admin: a + 4-digit serial, e.g. sch0001a0111.  Vice Principal: vp + 6-digit serial, e.g. sch0001vp101001 */
  function admUser(role) {
    return role === 'Vice Principal'
      ? 'sch0001vp' + String(VP_SEQ).padStart(6, '0')
      : 'sch0001a' + String(ADM_SEQ).padStart(4, '0');
  }
  function acctRow(x, i) {
    return (
      '<button class="row" data-go="acct:' +
      i +
      '"><span class="ava">' +
      ini(x.n) +
      '</span><div class="rm"><h3>' +
      esc(x.n) +
      '</h3><p><span class="cred">' +
      x.u +
      '</span></p></div><span class="rt">' +
      st(x.st === 'Active' ? 'ok' : 'no', x.st) +
      '<small>' +
      x.last +
      '</small></span><span class="ch">' +
      ic('ch', 's') +
      '</span></button>'
    );
  }
  V['admins'] = function () {
    var ad = [],
      vp = [];
    ADM.forEach(function (x, i) {
      (x.role === 'Admin' ? ad : vp).push(acctRow(x, i));
    });
    return {
      title: 'Admin accounts',
      sub: 'Only the Principal can create these',
      body:
        sec('Admins') +
        (ad.length
          ? '<div class="card">' + ad.join('') + '</div>'
          : '<div class="card empty">No admins yet.</div>') +
        sec('Vice Principals') +
        (vp.length
          ? '<div class="card">' + vp.join('') + '</div>'
          : '<div class="card empty">No vice principals yet.</div>') +
        '<div class="btns"><button class="bt ol" data-go="addacct:admin">' +
        ic('plus', 's') +
        'Add admin</button><button class="bt ol" data-go="addacct:vp">' +
        ic('plus', 's') +
        'Add Vice Principal</button></div>' +
        '<p class="note" style="margin-top:12px">New admins get full admin access by default. Passwords are never shown here; use Reset password to issue a new one.</p>',
    };
  };
  V['acct'] = function (i) {
    var x = ADM[+i];
    if (!x) return { title: 'Account', body: '<div class="card empty">Account not found.</div>' };
    var on = x.st === 'Active';
    return {
      title: x.n,
      sub: x.role,
      body:
        '<div class="card pad" style="display:flex;align-items:center;gap:14px"><span class="ava" style="width:56px;height:56px;font-size:18px">' +
        ini(x.n) +
        '</span><div style="min-width:0"><h3 style="font-size:17px;font-weight:600">' +
        esc(x.n) +
        '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">' +
        x.role +
        ', ' +
        SCHOOL.name +
        '</p></div></div>' +
        kv({
          Username: '<span class="cred">' + x.u + '</span>',
          'Account status': st(on ? 'ok' : 'no', x.st),
          'Last sign-in': x.last,
          Password:
            '<span class="pwd">••••••••</span><small>' +
            (x.pwAt ? 'Reset ' + x.pwAt : 'Hidden. Never shown after creation.') +
            '</small>',
          Access: x.role === 'Admin' ? 'Full admin access (default)' : 'Vice Principal access',
        }) +
        '<div class="btns"><button class="bt ol" data-act="rstA:' +
        i +
        '">' +
        ic('key', 's') +
        'Reset password</button><button class="bt ' +
        (on ? 'dg' : 'ol') +
        '" data-act="tglA:' +
        i +
        '">' +
        (on ? 'Deactivate' : 'Reactivate') +
        '</button></div>' +
        '<p class="note" style="margin-top:12px">Resetting creates a new temporary password and the old one stops working at once. The person must set their own password at next sign-in.</p>',
    };
  };
  /* add Admin / Vice Principal: same flow as the first-run setup: details, generated credentials, share */
  var NA = { admin: { n: '', g: '' }, vp: { n: '', g: '' } },
    CR = null;
  V['addacct'] = function (r) {
    var m = NA[r],
      rl = r === 'vp' ? 'Vice Principal' : 'Admin';
    return {
      title: r === 'vp' ? 'Add Vice Principal' : 'Add admin',
      sub: SCHOOL.name,
      body:
        '<h1 class="gt">' +
        rl +
        ' details</h1><p class="gs">' +
        (r === 'vp'
          ? 'Create a Vice Principal account for your school.'
          : 'Create an admin account for your school office.') +
        '</p>' +
        field('Full name', input(m.n, 'e.g. Sneha Wankhede', 'text', 'naN')) +
        '<span class="lbl">Gender</span><div class="chips wrap" role="radiogroup" aria-label="Gender">' +
        ['Male', 'Female', 'Other', 'Prefer not to say']
          .map(function (g) {
            return (
              '<button class="chip' +
              (m.g === g ? ' on' : '') +
              '" role="radio" aria-checked="' +
              (m.g === g) +
              '" data-nag="' +
              g +
              '">' +
              g +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        kv({
          Role: rl,
          Access: r === 'vp' ? 'Vice Principal access' : 'Full admin access (default)',
          Username:
            '<span class="cred">' + admUser(rl) + '</span><small>Generated automatically</small>',
        }),
      dock:
        '<div class="btns"><button class="bt" data-act="nagen:' +
        r +
        '">Generate credentials</button></div>',
    };
  };
  function pCredRow(l, v, k) {
    return (
      '<div class="row"><div class="rm"><p>' +
      l +
      '</p><h3 class="cred">' +
      esc(v) +
      '</h3></div><button class="lk" data-pcopy="' +
      k +
      '" aria-label="Copy ' +
      l.toLowerCase() +
      '">Copy</button></div>'
    );
  }
  function pShareBtn(k) {
    return (
      '<button class="shb" data-pshare="' +
      k +
      '"><span>' +
      ic(A_SHARE[k][1], 's') +
      '</span>' +
      A_SHARE[k][0] +
      '</button>'
    );
  }
  V['cred'] = function () {
    var c = CR;
    if (!c || !c.pw)
      return {
        title: 'Credentials',
        body: '<div class="card empty">For security, the password is shown only once.<br>Use Reset password to issue a new one.</div>',
      };
    return {
      title: c.reset ? 'Password reset' : 'Credentials created',
      sub: c.n,
      body:
        '<div class="hero ok">' +
        ic('tick') +
        '</div><h1 class="gt">' +
        (c.reset ? 'New password issued' : 'Credentials created') +
        '</h1><p class="gs">' +
        esc(c.n) +
        ' · ' +
        c.role +
        (c.g ? ' · ' + c.g : '') +
        '</p>' +
        '<div class="card">' +
        pCredRow('Username', c.u, 'user') +
        pCredRow('Password', c.pw, 'pw') +
        '</div>' +
        '<span class="lbl">Share login details</span><div class="shr v2s">' +
        ['whatsapp', 'copy', 'sms', 'email', 'more'].map(pShareBtn).join('') +
        '</div>' +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>This password is shown only once. Share it directly with ' +
        esc(c.n.split(' ')[0]) +
        '. They must set a new password at first sign-in.</div></div>',
      dock:
        '<div class="btns">' +
        (c.reset ? '' : '<button class="bt ol" data-act="credMore">Add another</button>') +
        '<button class="bt" data-act="credDone">Done</button></div>',
    };
  };
  function pShare(k) {
    var c = CR;
    if (!c || !c.pw) return;
    var url = location.href.split('#')[0] + '#login/' + c.r,
      q = encodeURIComponent,
      sub = BRAND.name + ' login details',
      txt =
        'Hello ' +
        c.n +
        ', your ' +
        BRAND.name +
        ' ' +
        c.role +
        ' account ' +
        (c.reset ? 'password has been reset' : 'is ready') +
        '.\nUsername: ' +
        c.u +
        '\nPassword: ' +
        c.pw,
      full = txt + '\nSign in: ' + url;
    if (k === 'more')
      return sheet(
        '<h2>More options</h2><p class="sub">Share login details</p><div class="shr v2s">' +
          ['instagram', 'outlook', 'telegram'].map(pShareBtn).join('') +
          '</div>',
      );
    closeSheet();
    if (k === 'copy') return aCopy(full, 'Link and login details copied');
    if (k === 'whatsapp')
      return window.open('https://wa.me/?text=' + q(full), '_blank', 'noopener');
    if (k === 'sms') return void (location.href = 'sms:?body=' + q(full));
    if (k === 'email')
      return void (location.href = 'mailto:?subject=' + q(sub) + '&body=' + q(full));
    if (k === 'outlook')
      return window.open(
        'https://outlook.office.com/mail/deeplink/compose?subject=' + q(sub) + '&body=' + q(full),
        '_blank',
        'noopener',
      );
    if (k === 'telegram')
      return window.open(
        'https://t.me/share/url?url=' + q(url) + '&text=' + q(txt),
        '_blank',
        'noopener',
      );
    if (k === 'instagram') {
      aCopy(full, 'Copied. Paste it in an Instagram message');
      window.open('https://www.instagram.com/direct/inbox/', '_blank', 'noopener');
    }
  }

  V['branding'] = function () {
    return {
      title: 'School branding',
      body:
        '<div class="card pad" style="display:flex;gap:14px;align-items:center"><div class="mono" style="width:56px;height:56px;font-size:20px;background:var(--hdr)">VP</div><div><b style="font-weight:600">School logo</b><p class="faint">Square PNG, at least 512 px</p><label class="inf" style="font-weight:600;font-size:12.5px;margin-top:4px;display:inline-block;cursor:pointer">Replace logo<input type="file" accept="image/png,image/jpeg" hidden onchange="if(this.files[0])toast(\'Logo selected: \'+this.files[0].name)"></label></div></div>' +
        field('School name', input(SCHOOL.name)) +
        field(
          'Address',
          textarea('Plot 18, Trimurti Nagar, Ring Road, Nagpur, Maharashtra 440022'),
        ) +
        '<div class="two">' +
        field('Phone', input('0712 228 4410')) +
        field('School code', input(SCHOOL.code)) +
        '</div>',
      dock: '<div class="btns"><button class="bt" data-act="toast:Branding saved">Save branding</button></div>',
    };
  };

  /* ---- Vice principal ---- */
  V['vp.home'] = function () {
    return {
      greet: true,
      title: 'Good morning, Meera',
      sub: SCHOOL.date,
      body:
        '<div class="flag">' +
        ic('alert', 's') +
        '<div><b>4 periods have no substitute.</b><br>Nitin Raut is on sick leave: periods 2, 3, 5 and 6 for 11 and 12 Science.<br><button class="lk" data-go="tab:substitutes">Assign substitutes</button></div></div>' +
        tiles([
          ['tab:approvals', String(pending().length), 'Approvals waiting', '--c1'],
          ['tab:classrooms', '95%', 'Students present', '--c2'],
          ['leaves', '58/62', 'Teachers in', '--c3'],
          ['discipline', '2', 'Open discipline cases', '--c4'],
        ]) +
        sec('Staff away today', 'All', 'leaves') +
        card([
          row({
            av: 'NR',
            t: 'Nitin Raut',
            d: 'Sick leave, full day',
            end: st('no', 'Not covered'),
          }),
          row({
            av: 'PB',
            t: 'Pooja Bhende',
            d: 'Half day from 12:30 pm',
            end: st('ok', 'Covered'),
          }),
          row({ av: 'AL', t: 'Ashok Lanjewar', d: 'Checked in 9:05 am', end: st('wait', 'Late') }),
        ]) +
        sk([
          ['exams', 'Exams', 'doc'],
          ['discipline', 'Discipline', 'flag'],
          ['coord', 'Staff tasks', 'list'],
          ['tab:approvals', 'Approvals', 'chk'],
        ]) +
        sec('Today at school') +
        card([
          row({ ico: 'users', t: 'Inter-house debate, 2:00 pm', d: 'Auditorium, classes 9–10' }),
          row({
            ico: 'doc',
            t: 'Unit Test 3 papers due by 5 pm',
            d: 'From subject teachers',
            go: 'exams',
          }),
          row({
            ico: 'flag',
            t: 'Counselling session, 9-C, 3:30 pm',
            d: 'Discipline follow-up',
            go: 'discipline',
          }),
        ]),
    };
  };

  V['vp.classrooms'] = function () {
    return {
      title: 'Classrooms',
      sub: 'Period 4, 10:45–11:30 am',
      body:
        ms([
          ['36', 'Sections'],
          ['34', 'Marked'],
          ['1', 'No teacher'],
        ]) +
        fakeChips([
          'All',
          'Class 1–4',
          'Class 5–7',
          'Class 8–10',
          'Class 11–12',
          'Needs attention',
        ]) +
        card(
          [
            ['8-B', 'Mathematics', 'Rahul Deshmukh', '24/25', ''],
            ['9-A', 'English', 'Anjali Patil', '38/40', ''],
            ['10-A', 'Science', 'Swati Barapatre', '41/42', ''],
            ['11-Science', 'Physics', 'No teacher in class', '31/34', 'no'],
            ['6-C', 'Hindi', 'Pooja Bhende', 'Not marked', 'wait'],
            ['7-B', 'Social Science', 'Amol Bisen', '35/36', ''],
          ].map(function (r) {
            return row({
              av: r[0].split('-')[0],
              t: r[0] + ', ' + r[1],
              d: r[2],
              end: r[4] ? st(r[4], r[3]) : r[3] + '<small>present</small>',
            });
          }),
        ),
    };
  };

  V['vp.substitutes'] = function () {
    return {
      title: 'Substitute teachers',
      sub: 'Nitin Raut, Physics, sick leave today',
      body: [
        ['Period 2', '8:55 am', '11-Science', 'Physics'],
        ['Period 3', '9:40 am', '12-Science', 'Physics'],
        ['Period 5', '11:30 am', '11-Science', 'Physics lab'],
        ['Period 6', '12:15 pm', '12-Science', 'Physics'],
      ]
        .map(function (p, i) {
          return (
            '<div class="card pad"><div class="mt" style="margin-bottom:10px"><b style="font-weight:600">' +
            p[0] +
            ', ' +
            p[2] +
            '</b><span class="faint">' +
            p[1] +
            '</span></div>' +
            select(
              [
                'Choose a free teacher',
                'Swati Barapatre, Science (free)',
                'Amol Bisen, Social Science (free)',
                'Prakash Wagh, lab assistant (lab only)',
              ],
              i === 2 ? 'Prakash Wagh, lab assistant (lab only)' : '',
            ).replace('class="in"', 'class="in" style="margin:0"') +
            '</div>'
          );
        })
        .join(''),
      dock: '<div class="btns"><button class="bt" data-act="toast:Substitutes assigned, teachers notified">Assign and notify teachers</button></div>',
    };
  };

  V['exams'] = function () {
    return {
      title: 'Exam coordination',
      sub: 'Unit Test 3, 7–12 Dec',
      body:
        fakeChips(['Class 10', 'Class 9', 'Class 8']) +
        card(
          [
            ['Mon 7 Dec', 'English', 'Amol Bisen', 'ok', 'Ready'],
            ['Tue 8 Dec', 'Mathematics', 'Anjali Patil', 'ok', 'Ready'],
            ['Wed 9 Dec', 'Science', 'Not assigned', 'wait', 'Due today'],
            ['Thu 10 Dec', 'Social Science', 'Pooja Bhende', 'wait', 'Due today'],
            ['Fri 11 Dec', 'Hindi', 'Rahul Deshmukh', 'ok', 'Ready'],
          ].map(function (r) {
            return row({
              t: r[1],
              d: r[0] + ', 9:00–10:30 am. Supervisor: ' + r[2],
              end: st(r[3], r[4]) + '<small>question paper</small>',
            });
          }),
        ),
    };
  };

  V['discipline'] = function () {
    return {
      title: 'Discipline records',
      body:
        '<button class="bt ol w">' +
        ic('plus', 's') +
        'Record incident</button>' +
        sec('Open') +
        card([
          row({
            av: 'RK',
            t: 'Rohit Kumbhare, 9-C',
            d: 'Fight during recess, 24 Nov. Counselling session today 3:30 pm.',
            end: st('wait', 'Open'),
          }),
          row({
            av: 'TS',
            t: 'Tejas Sawarkar, 10-B',
            d: 'Mobile phone in exam hall, 23 Nov. Phone held at office.',
            end: st('wait', 'Open'),
          }),
        ]) +
        sec('Closed') +
        card([
          row({
            av: 'AN',
            t: 'Aditya Nimje, 8-A',
            d: 'Repeated late arrival. Written warning issued.',
            end: st('ok', 'Closed'),
          }),
        ]),
    };
  };

  V['coord'] = function () {
    return {
      title: 'Staff coordination',
      body: card([
        row({
          av: 'SB',
          t: 'Swati Barapatre',
          d: 'Science exhibition report, due 30 Nov',
          end: st('info', 'In progress'),
        }),
        row({
          av: 'AB',
          t: 'Amol Bisen',
          d: 'Annual day script, due 5 Dec',
          end: st('wait', 'Not started'),
        }),
        row({ av: 'PW', t: 'Prakash Wagh', d: 'Chemistry lab stock check', end: st('ok', 'Done') }),
      ]),
    };
  };

  /* ---- Admin ---- */
  V['admin.home'] = function () {
    return {
      greet: true,
      title: 'Good morning, Kavita',
      sub: SCHOOL.date,
      body:
        tiles([
          ['tab:students', '1,248', 'Students enrolled', '--c1'],
          ['myreq', '3', 'Waiting on approval', '--c2'],
          ['tab:students', '12', 'Admissions in Nov', '--c3'],
          ['att_a', '2', 'Sections not marked', '--c4'],
        ]) +
        sec('Needs your attention') +
        card([
          row({
            ico: 'cal',
            t: 'Timetable conflict, class 8',
            d: 'Rahul Deshmukh booked twice on Monday, period 4',
            go: 'tab:timetable',
          }),
          row({
            ico: 'doc',
            t: '2 admissions missing documents',
            d: 'Transfer certificate not uploaded',
            go: 'tab:students',
          }),
          row({
            ico: 'chk',
            t: '6-C attendance not marked',
            d: 'Class teacher reminded at 9:30 am',
            go: 'att_a',
          }),
        ]) +
        sk([
          ['admit', 'Admit', 'plus'],
          ['notices', 'Notice', 'bell'],
          ['audit', 'Audit log', 'shield'],
          ['reports', 'Reports', 'chart'],
        ]) +
        sec('Your requests', 'All', 'myreq') +
        card(
          APPROVALS.filter(function (a) {
            return a.by === 'Kavita Joshi';
          })
            .slice(0, 3)
            .map(function (a) {
              return row({
                t: a.type,
                d: a.scope,
                end: st.apply(null, stMap[a.status]),
                go: 'appr:' + a.id,
                chev: false,
              });
            }),
        ),
    };
  };

  V['admin.students'] = function () {
    return {
      title: 'Students',
      sub: '1,248 enrolled in ' + SCHOOL.year,
      body:
        '<button class="bt w" data-go="admit">' +
        ic('plus', 's') +
        'Register student</button>' +
        input('', 'Search by name, admission no. or roll') +
        sec('Admissions in progress') +
        card([
          row({
            av: 'MT',
            t: 'Mihika Thool',
            d: 'Class 4-B, applied 22 Nov',
            end: st('wait', 'TC missing'),
          }),
          row({
            av: 'KS',
            t: 'Kabir Sahu',
            d: 'Class 7-A, applied 20 Nov',
            end: st('wait', 'TC missing'),
          }),
          row({
            av: 'NP',
            t: 'Navya Parate',
            d: 'Class 1-A, applied 19 Nov',
            end: st('ok', 'Admitted'),
          }),
        ]) +
        sec('Recently edited') +
        card([
          row({ av: 'AB', t: 'Aarav Bhoyar', d: '8-B, ADM/2021/0457', go: 'edit' }),
          row({ av: 'ID', t: 'Ishita Dhote', d: '8-B, ADM/2021/0466', go: 'edit' }),
        ]),
    };
  };

  V['admit'] = function () {
    return {
      title: 'Register student',
      sub: 'Step 1 of 3, student details',
      body:
        field('Full name', input('', 'As on birth certificate')) +
        '<div class="two">' +
        field('Date of birth', input('', '', 'date')) +
        field('Gender', select(['Select', 'Female', 'Male', 'Other'])) +
        '</div>' +
        '<div class="two">' +
        field(
          'Class',
          select(['Select', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']),
        ) +
        field('Section', select(['Select', 'A', 'B', 'C'])) +
        '</div>' +
        field('Previous school', input(''), true) +
        '<p class="note">A student login is created when you save.</p>',
      dock: '<div class="btns"><button class="bt" data-act="toast:Saved. Next: address and documents">Continue</button></div>',
    };
  };

  V['edit'] = function () {
    return {
      title: 'Edit Aarav Bhoyar',
      sub: 'ADM/2021/0457, class 8-B',
      body:
        field('Full name', input('Aarav Bhoyar')) +
        field('Date of birth', input('2013-03-14', '', 'date', 'dob')) +
        '<div class="two">' +
        field('Class', select(['8'], '8')) +
        field('Section', select(['A', 'B', 'C'], 'B')) +
        '</div>' +
        field(
          'Reason for change',
          textarea('', 'e.g. Date of birth corrected as per birth certificate', 'reason'),
        ) +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>The old value, new value, your name and the time go to the audit log. The Principal can see every change.</div></div>',
      dock: '<div class="btns"><button class="bt" id="saveEdit" disabled data-act="toast:Changes saved to audit log|back">Save changes</button></div>',
    };
  };

  V['admin.timetable'] = function () {
    var d = S.ttDay,
      clash = d === 'Mon';
    var R = [
      ['8:10', 'Mathematics', 'Rahul Deshmukh, R-204'],
      ['8:55', 'English', 'Anjali Patil, R-204'],
      ['9:40', 'Science', 'Swati Barapatre, Lab 1'],
      ['brk', 'Short break, 10:25–10:45'],
      ['10:45', 'Mathematics', 'Rahul Deshmukh, R-204', 1],
      ['11:30', 'Hindi', 'Pooja Bhende, R-204'],
      ['brk', 'Lunch, 12:15–12:45'],
      ['12:45', 'Social Science', 'Amol Bisen, R-204'],
      ['1:30', 'Physical education', 'Ground'],
    ];
    return {
      title: 'Timetable',
      sub: 'Class 8-B, winter session',
      body:
        '<div class="two">' +
        select(['Class 8']) +
        select(['Section B']) +
        '</div>' +
        tabsH(
          ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (x) {
            return [x, x];
          }),
          d,
          'tt',
        ) +
        (clash
          ? '<div class="flag">' +
            ic('alert', 's') +
            '<div><b>Conflict in period 4.</b> Rahul Deshmukh is also assigned to 9-A at 10:45 on Monday.</div></div>'
          : '') +
        '<div class="card">' +
        R.map(function (r) {
          return r[0] === 'brk'
            ? '<div class="brk">' + r[1] + '</div>'
            : '<div class="ttr' +
                (clash && r[3] ? ' clash' : '') +
                '"><span class="tm">' +
                r[0] +
                '</span><div class="rm"><h3 style="font-size:14px;font-weight:600">' +
                r[1] +
                '</h3><p class="faint">' +
                r[2] +
                '</p></div></div>';
        }).join('') +
        '</div>' +
        '<p class="note">After Principal or VP approval, the timetable is published to teachers and students.</p>',
      dock:
        '<div class="btns"><button class="bt"' +
        (clash ? ' disabled' : '') +
        ' data-act="toast:Sent to Principal and VP for approval">' +
        (clash ? 'Fix the conflict to submit' : 'Submit for approval') +
        '</button></div>',
    };
  };

  V['admin.fees'] = function () {
    var c = S.seg.fee || 'General';
    return {
      title: 'Fees structure',
      sub: 'Class 8, term 2, ' + SCHOOL.year,
      body:
        chips(
          ['General', 'OBC', 'SC', 'ST', 'EWS'].map(function (x) {
            return [x, x];
          }),
          c,
          'fee',
        ) +
        '<div class="card"><table class="ftab"><thead><tr><th>Fee type</th><th>Amount</th><th>Due</th></tr></thead><tbody>' +
        (function () {
          var t = c === 'General' ? 14500 : c === 'OBC' ? 13050 : c === 'EWS' ? 0 : 7250,
            tot = t + 1500 + 1800 + 900,
            f = function (n) {
              return '₹' + n.toLocaleString('en-IN');
            };
          return (
            '<tr><td>Tuition</td><td>' +
            f(t) +
            (c !== 'General'
              ? '<div class="faint">' +
                { OBC: '10% off', SC: '50% off', ST: '50% off', EWS: 'Waived' }[c] +
                '</div>'
              : '') +
            '</td><td>15 Dec</td></tr><tr><td>Laboratory</td><td>₹1,500<div class="faint">was ₹1,200</div></td><td>15 Dec</td></tr><tr><td>Computer</td><td>₹1,800</td><td>15 Dec</td></tr><tr><td>Activity</td><td>₹900</td><td>15 Dec</td></tr><tr class="tot"><td>Total</td><td class="serif">' +
            f(tot) +
            '</td><td></td></tr>'
          );
        })() +
        '</tbody></table></div>' +
        kv({
          Status: st('wait', 'Waiting for Principal or VP'),
          Submitted: '25 Nov, 4:30 pm',
          Request: '<span class="inf">APR-2511-0377</span>',
        }) +
        '<p class="note">Fees are collected at the school office. Online payment is not part of this version.</p>',
    };
  };

  V['setup'] = function () {
    return {
      title: 'Academic setup',
      sub: 'Year ' + SCHOOL.year + ', active',
      body:
        card([
          row({ t: 'Academic year', d: '1 Apr 2026 to 31 Mar 2027', end: st('ok', 'Active') }),
          row({ t: 'Working days', d: 'Monday to Saturday, 2nd Saturday off' }),
          row({ t: 'Classes', d: 'Nursery to 12', end: '36<small>sections</small>' }),
        ]) +
        sec('Class 8') +
        card([
          row({ av: 'A', t: '8-A', d: 'Class teacher: Rupali Dongre', end: '40/42' }),
          row({ av: 'B', t: '8-B', d: 'Class teacher: Rahul Deshmukh', end: '25/42' }),
          row({ av: 'C', t: '8-C', d: 'Class teacher: Kiran Nandeshwar', end: '38/42' }),
        ]) +
        sec('Subjects, class 8') +
        '<div class="card pad" style="line-height:1.6">English, Hindi, Marathi, Mathematics, Science, Social Science, Computer, Physical education</div>' +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>Starting a new academic year needs Principal approval.</div></div>',
    };
  };

  V['att_a'] = function () {
    return {
      title: 'Attendance',
      sub: 'Thursday 26 Nov',
      body:
        tabsH(
          [
            ['s', 'Students'],
            ['t', 'Staff'],
          ],
          's',
          'noop',
        ) +
        ms([
          ['1,186', 'Present'],
          ['41', 'Absent'],
          ['2', 'Not marked'],
        ]) +
        sec('Sections') +
        card([
          row({ t: '8-B', d: 'Marked by Rahul Deshmukh, 8:14 am', end: '24/25' }),
          row({ t: '6-C', d: 'Not marked', end: st('wait', 'Overdue') }),
          row({ t: '11-Science', d: 'Teacher on leave', end: st('no', 'No teacher') }),
          row({ t: '10-A', d: 'Marked by Swati Barapatre, 8:12 am', end: '41/42' }),
        ]) +
        sec('Staff check-ins to approve') +
        card([
          row({
            av: 'AL',
            t: 'Ashok Lanjewar',
            d: 'Manual entry, 9:05 am',
            end: '<button class="inf" data-act="toast:Late check-in approved">Approve</button>',
          }),
        ]),
    };
  };

  V['exams_a'] = function () {
    return {
      title: 'Examinations',
      body:
        card([
          row({
            t: 'Unit Test 3',
            d: '7–12 Dec, classes 1–12, max 50 per subject',
            end: st('', 'Draft'),
          }),
          row({
            t: 'Unit Test 2',
            d: 'Classes 9–10, published 24 Nov',
            end: st('ok', 'Published'),
          }),
          row({ t: 'Half-yearly', d: 'September, all classes', end: st('ok', 'Published') }),
        ]) +
        sec('Unit Test 2, class 10 marks') +
        card([
          row({ t: 'English', d: 'Amol Bisen', end: st('ok', 'Submitted') }),
          row({ t: 'Mathematics', d: 'Rahul Deshmukh', end: st('ok', 'Submitted') }),
          row({ t: 'Science', d: 'Swati Barapatre', end: st('ok', 'Submitted') }),
        ]) +
        '<p class="note">Teachers enter marks, Principal or VP approve, then results reach students.</p>',
    };
  };

  V['promo'] = function () {
    return {
      title: 'Transfer and promotion',
      body:
        field('Student', input('Rohan Kawle, 9-C, ADM/2020/0388')) +
        field(
          'Action',
          select(
            ['Transfer to another school', 'Promote to next class', 'Change section'],
            'Transfer to another school',
          ),
        ) +
        '<div class="two">' +
        field('Effective date', input('2026-11-30', '', 'date')) +
        field('New class', select(['—'])) +
        '</div>' +
        field('Reason', textarea('Family relocating to Pune')) +
        '<p class="note">Previous enrolment, marks and attendance stay in the student’s history.</p>',
      dock: '<div class="btns"><button class="bt" data-act="toast:Transfer processed|back">Process transfer</button></div>',
    };
  };

  V['reports'] = function () {
    return {
      title: 'Reports',
      body: card(
        [
          ['Attendance', 'Daily, monthly, by class'],
          ['Admissions', 'By month and class'],
          ['Fee allocation', 'By class and category'],
          ['Examination results', 'By exam, class, subject'],
          ['Staff', 'Attendance and leave'],
        ].map(function (r) {
          return row({
            ico: 'chart',
            t: r[0],
            d: r[1],
            end: '<span class="inf">PDF</span><small>or Excel</small>',
          });
        }),
      ),
    };
  };

  V['docs'] = function () {
    return {
      title: 'Documents',
      body:
        '<button class="bt ol w">' +
        ic('upload', 's') +
        'Upload document</button>' +
        sec('Recent') +
        card([
          row({
            ico: 'doc',
            t: 'Transfer certificate, Rohan Kawle',
            d: 'Uploaded by Kavita Joshi, 25 Nov',
            end: 'Admin<small>access</small>',
          }),
          row({
            ico: 'doc',
            t: 'Bonafide certificate, Ishita Dhote',
            d: '24 Nov',
            end: 'Student<small>access</small>',
          }),
          row({
            ico: 'doc',
            t: 'Appointment letter, Sneha Wankhede',
            d: '25 Nov',
            end: 'Principal<small>access</small>',
          }),
        ]),
    };
  };

  V['audit'] = function () {
    return {
      title: 'Audit log',
      sub: 'Changes to student records',
      body: [
        [
          'Aarav Bhoyar, ADM/2021/0457',
          'Date of birth',
          '12 Mar 2013',
          '14 Mar 2013',
          'Corrected as per birth certificate',
          'Kavita Joshi',
          '26 Nov, 10:02 am',
        ],
        [
          'Ishita Dhote, ADM/2021/0466',
          'Section',
          '8-A',
          '8-B',
          'Entered in wrong section at admission',
          'Kavita Joshi',
          '25 Nov, 3:47 pm',
        ],
        [
          'Rohan Kawle, ADM/2020/0388',
          'Status',
          'Active',
          'Transferred',
          'Family relocating to Pune',
          'Vikas Tembhurne',
          '25 Nov, 12:10 pm',
        ],
      ]
        .map(function (a) {
          return (
            '<div class="card pad"><h3 style="font-size:14px;font-weight:600">' +
            a[0] +
            '</h3><p class="faint">' +
            a[5] +
            ', ' +
            a[6] +
            '</p><div class="diff"><span class="mut">' +
            a[1] +
            '</span><span><span class="o">' +
            a[2] +
            '</span>&nbsp; <span class="n">' +
            a[3] +
            '</span></span><span class="mut">Reason</span><span>' +
            a[4] +
            '</span></div></div>'
          );
        })
        .join(''),
    };
  };

  V['myreq'] = function () {
    return {
      title: 'My approval requests',
      body: card(
        APPROVALS.filter(function (a) {
          return a.by === 'Kavita Joshi';
        }).map(function (a) {
          return row({
            t: a.type,
            d: a.scope + ', ' + a.date,
            end: st.apply(null, stMap[a.status]),
            go: 'appr:' + a.id,
            chev: false,
          });
        }),
      ),
    };
  };

  /* ---- Teacher ---- */
  V['teacher.home'] = function () {
    return {
      greet: true,
      title: 'Good morning, Rahul',
      sub: SCHOOL.date,
      body:
        '<div class="periods">' +
        TEACHER_DAY.map(function (p) {
          return (
            '<div class="per ' +
            p.st +
            '"><div class="n">' +
            (p.st === 'now' ? 'Now, ' + p.t : p.n.replace('Period ', 'P') + ', ' + p.t) +
            '</div><div class="c">' +
            p.c +
            '</div><div class="sj">' +
            p.s +
            '</div></div>'
          );
        }).join('') +
        '</div>' +
        '<div class="card pad" style="border-left:3px solid var(--ac)"><p class="faint">Now in R-204, until 11:30</p><h3 class="serif" style="font-size:19px;margin:4px 0 0;line-height:1.25">8-B Mathematics: Cubes and cube roots</h3><div class="btns"><button class="bt ol" data-go="tab:attendance">Attendance</button><button class="bt ol" data-go="lesson">Lesson plan</button></div></div>' +
        tiles([
          ['tab:attendance', '24/25', 'Present in 8-B today', '--c1'],
          ['tab:homework', '3', 'Homework due this week', '--c2'],
          ['tab:msgs', '2', 'Unread messages', '--c3'],
          ['marks', '15', 'Marks left to enter', '--c4'],
        ]) +
        sec('Your class, 8-B') +
        card([
          row({ av: 'ID', t: 'Ishita Dhote is absent', d: 'Fever, informed office at 8:20 am' }),
          row({
            av: 'OS',
            t: 'Ojas Shende needs attention',
            d: 'Attendance 72%, below 40% in Unit Test 2',
            go: 'classperf',
          }),
        ]) +
        sec('Substitution today') +
        card([
          row({
            ico: 'swap',
            t: '7-C, Social Science',
            d: 'Covering for Amol Bisen. Assigned by Meera Kulkarni.',
            end: '12:15',
          }),
        ]),
    };
  };

  V['teacher.attendance'] = function () {
    var c = { P: 0, A: 0, L: 0 };
    Object.keys(S.att).forEach(function (k) {
      c[S.att[k]]++;
    });
    return {
      title: 'Attendance, 8-B',
      sub: 'Thursday 26 Nov',
      body:
        tabsH(
          [
            ['daily', 'Daily, class teacher'],
            ['period', 'Period 4, Mathematics'],
          ],
          S.attMode,
          'am',
        ) +
        '<div class="tally"><span><b class="ok">' +
        c.P +
        '</b>present</span><span><b class="bad">' +
        c.A +
        '</b>absent</span><span><b class="warn">' +
        c.L +
        '</b>late</span><button data-act="allP">All present</button></div>' +
        '<div class="reg" role="group" aria-label="Tap a student to change status">' +
        STUDENTS_8B.map(function (n, i) {
          return (
            '<button class="cell" data-cell="' +
            i +
            '" data-s="' +
            S.att[i] +
            '" aria-label="' +
            n +
            ', roll ' +
            (i + 1) +
            ', ' +
            { P: 'present', A: 'absent', L: 'late' }[S.att[i]] +
            '"><span class="roll">' +
            String(i + 1).padStart(2, '0') +
            '</span><span class="mk">' +
            S.att[i] +
            '</span><span class="nm">' +
            n.split(' ')[0] +
            '</span></button>'
          );
        }).join('') +
        '</div>' +
        '<p class="note">Tap a student to switch between Present, Absent and Late. The office sees absences as soon as you submit.</p>',
      dock:
        '<div class="btns"><button class="bt" data-act="submitAtt">Submit attendance (' +
        (c.P + c.L) +
        '/' +
        STUDENTS_8B.length +
        ')</button></div>',
    };
  };

  V['teacher.homework'] = function () {
    return {
      title: 'Homework',
      body:
        '<button class="bt w" data-go="hwnew">' +
        ic('plus', 's') +
        'Assign homework</button>' +
        sec('Due soon') +
        card([
          row({
            t: 'Exercise 7.3, Q1–Q8',
            d: '8-B Mathematics, due Fri 27 Nov',
            end: '9/25<small>submitted</small>',
          }),
          row({
            t: 'Worksheet: Linear equations',
            d: '9-A Mathematics, due Sat 28 Nov',
            end: '14/40<small>submitted</small>',
          }),
          row({
            t: 'Chapter 5 revision test',
            d: '10-A Mathematics, due Mon 30 Nov',
            end: '0/42<small>submitted</small>',
          }),
        ]) +
        sec('Closed') +
        card([
          row({ t: 'Exercise 7.2', d: '8-B, closed 24 Nov', end: '22/25' }),
          row({ t: 'Exercise 7.1', d: '8-B, closed 20 Nov', end: '<span class="ok">25/25</span>' }),
        ]),
    };
  };

  V['hwnew'] = function () {
    return {
      title: 'Assign homework',
      body:
        '<div class="two">' +
        field('Class', select(['8-B', '9-A', '9-B', '10-A'])) +
        field('Subject', select(['Mathematics'])) +
        '</div>' +
        field('Title', input('', 'e.g. Exercise 7.4, Q1–Q10')) +
        field('Instructions', textarea('', 'What should students do?')) +
        '<div class="two">' +
        field('Assigned on', input('2026-11-26', '', 'date')) +
        field('Submit by', input('2026-11-28', '', 'date')) +
        '</div>' +
        field('Attachment', fileBtn('Add worksheet'), true),
      dock: '<div class="btns"><button class="bt" data-act="toast:Homework assigned to 8-B|back">Assign to class</button></div>',
    };
  };

  V['teacher.msgs'] = function () {
    return {
      title: 'Messages',
      sub: 'From students and staff',
      body: card([
        row({
          av: 'AB',
          t: 'Aarav Bhoyar',
          d: '8-B: Will we get extra time for Exercise 7.3?',
          end: '9:12 am<small class="inf">Unread</small>',
        }),
        row({
          av: 'ID',
          t: 'Ishita Dhote',
          d: '8-B: I have fever, I will be absent today.',
          end: '8:05 am<small class="inf">Unread</small>',
        }),
        row({
          av: 'MK',
          t: 'Meera Kulkarni',
          d: 'Please cover 7-C in period 6 today.',
          end: 'Yesterday',
        }),
      ]),
    };
  };

  V['marks'] = function () {
    var s8 = STUDENTS_8B.slice(0, 10),
      done = s8.filter(function (_, i) {
        return S.mark[i];
      }).length;
    return {
      title: 'Marks entry',
      sub: 'Unit Test 3, 8-B Mathematics',
      body:
        '<div class="two">' +
        select(['Unit Test 3']) +
        select(['8-B']) +
        '</div>' +
        ms([
          ['50', 'Max marks'],
          ['17', 'Passing'],
          [done + '/25', 'Entered'],
        ]) +
        '<div class="card">' +
        s8
          .map(function (n, i) {
            return (
              '<div class="mrow"><span class="faint" style="width:20px">' +
              String(i + 1).padStart(2, '0') +
              '</span><span class="rm">' +
              n +
              '</span><input class="mk-in" inputmode="numeric" maxlength="2" data-mark="' +
              i +
              '" value="' +
              (S.mark[i] || '') +
              '" aria-label="Marks for ' +
              n +
              '"></div>'
            );
          })
          .join('') +
        '</div>' +
        '<p class="note">Marks go to Principal or VP for approval before students can see them.</p>',
      dock: '<div class="btns"><button class="bt ol" data-act="toast:Draft saved">Save draft</button><button class="bt" data-act="toast:Sent for result approval|back">Submit marks</button></div>',
    };
  };

  V['lesson'] = function () {
    return {
      title: 'Lesson plan',
      sub: '8-B Mathematics, Chapter 7',
      body:
        card([
          row({ av: '7.1', t: 'Cube numbers', d: 'Planned 18 Nov', end: st('ok', 'Done') }),
          row({ av: '7.2', t: 'Patterns in cubes', d: 'Planned 21 Nov', end: st('ok', 'Done') }),
          row({
            av: '7.3',
            t: 'Cube roots by prime factorisation',
            d: 'Planned 26 Nov',
            end: st('info', 'Today'),
          }),
          row({
            av: '7.4',
            t: 'Cube roots by estimation',
            d: 'Planned 30 Nov',
            end: st('', 'Planned'),
          }),
        ]) +
        sec('Today’s objectives') +
        '<div class="card pad" style="line-height:1.55">Find cube roots of perfect cubes up to 4 digits using prime factorisation. Check whether a number is a perfect cube.</div>',
      dock: '<div class="btns"><button class="bt" data-act="toast:Topic marked complete|back">Mark today’s topic complete</button></div>',
    };
  };

  V['tt'] = function () {
    return {
      title: 'My timetable',
      sub: 'Thursday',
      body:
        '<div class="card">' +
        TEACHER_DAY.map(function (p) {
          return (
            '<div class="ttr"><span class="tm">' +
            p.t +
            '</span><div class="rm"><h3 style="font-size:14px;font-weight:600">' +
            (p.c === 'Free' ? 'Free period' : p.c + ', ' + p.s) +
            '</h3><p class="faint">' +
            (p.room || 'Staff room') +
            '</p></div></div>'
          );
        }).join('') +
        '</div>',
    };
  };

  V['classperf'] = function () {
    return {
      title: 'Student performance',
      sub: '8-B, Unit Test 2',
      body:
        ms([
          ['82%', 'Class average'],
          ['24', 'Passed'],
          ['1', 'Below 40%'],
        ]) +
        card(
          [
            ['Pari Zade', '474', 98],
            ['Aarav Bhoyar', '412', 94],
            ['Krish Nagpure', '301', 81],
            ['Ojas Shende', '188', 72],
          ].map(function (r) {
            return row({
              av: ini(r[0]),
              t: r[0],
              d: 'Attendance ' + r[2] + '%',
              end:
                '<span class="' +
                (+r[1] < 200 ? 'bad' : '') +
                '">' +
                r[1] +
                '</span><small>of 500</small>',
            });
          }),
        ),
    };
  };

  V['leave'] = function () {
    return {
      title: 'Leave',
      sub: '8 casual, 6 sick, 10 earned left',
      body:
        ms([
          ['8', 'Casual'],
          ['6', 'Sick'],
          ['10', 'Earned'],
        ]) +
        field('Leave type', select(['Casual leave', 'Sick leave', 'Earned leave'])) +
        '<div class="two">' +
        field('From', input('2026-12-01', '', 'date')) +
        field('To', input('2026-12-02', '', 'date')) +
        '</div>' +
        field('Reason', textarea('', 'Short reason for your approver')) +
        field('Supporting document', fileBtn('Medical certificate for sick leave'), true) +
        '<button class="bt w" data-act="toast:Leave request sent">Apply for leave</button>' +
        sec('History') +
        card([
          row({ t: 'Casual leave, 1–2 Dec', d: 'Applied 26 Nov', end: st('wait', 'Pending') }),
          row({
            t: 'Sick leave, 3 Oct',
            d: 'Approved by Meera Kulkarni',
            end: st('ok', 'Approved'),
          }),
        ]),
    };
  };
  V['staff.leave'] = V['leave'];

  V['subreq'] = function () {
    return {
      title: 'Substitution request',
      body:
        field('Date', input('2026-12-01', '', 'date')) +
        '<label class="lbl">Periods to cover</label>' +
        '<div class="chips">' +
        ['P1 8-B', 'P2 9-A', 'P4 8-B', 'P5 10-A', 'P7 9-B']
          .map(function (c) {
            return '<button class="chip on" data-tgc>' + c + '</button>';
          })
          .join('') +
        '</div>' +
        field('Reason', textarea('On casual leave, request APR-2611-0381')),
      dock: '<div class="btns"><button class="bt" data-act="toast:Request sent to Vice Principal|back">Send to Vice Principal</button></div>',
    };
  };

  /* ---- Non-teaching ---- */
  V['staff.home'] = function () {
    var ci = S.checkedIn;
    return {
      greet: true,
      title: 'Good morning, Prakash',
      sub: SCHOOL.date,
      body:
        '<div class="card pad" style="text-align:center;border-left:3px solid var(--ac)"><p class="faint">' +
        (ci ? 'Checked in at' : 'You have not checked in yet') +
        '</p><div class="clock">' +
        (ci || '—') +
        '</div><p class="faint">' +
        (ci ? 'Manual entry, waiting for office approval' : 'Shift 7:45 am to 3:45 pm') +
        '</p>' +
        (ci
          ? ''
          : '<div class="btns"><button class="bt" data-act="checkin">Check in now</button></div>') +
        '</div>' +
        sec('This month') +
        ms([
          ['21', 'Present'],
          ['1', 'Late'],
          ['0', 'Absent'],
        ]) +
        sec('Today’s tasks', 'All', 'tab:tasks') +
        card([
          row({
            ico: 'list',
            t: 'Prepare Chemistry lab for 10-A',
            d: 'Period 3, titration setup. From Swati Barapatre.',
            end: '<span class="bad">High</span>',
          }),
          row({
            ico: 'list',
            t: 'Glassware stock count',
            d: 'Due Fri 27 Nov',
            end: '<span class="mut">Normal</span>',
          }),
        ]) +
        sk([
          ['tab:assets', 'Assets', 'box'],
          ['tab:leave', 'Leave', 'clock'],
          ['smsgs', 'Messages', 'msg'],
          ['profile', 'Profile', 'users'],
        ]),
    };
  };

  V['staff.tasks'] = function () {
    var f = S.taskF;
    return {
      title: 'Tasks',
      body:
        tabsH(
          [
            ['open', 'Open (3)'],
            ['done', 'Done (12)'],
          ],
          f,
          'tf',
        ) +
        (f === 'open'
          ? card([
              row({
                t: 'Prepare Chemistry lab for 10-A',
                d: 'TSK-1192. Due today 9:40 am. From Swati Barapatre.',
                end: '<span class="bad">High</span><small>priority</small>',
              }),
              row({
                t: 'Glassware stock count',
                d: 'TSK-1188. Due 27 Nov. From Meera Kulkarni.',
                end: st('info', 'In progress'),
              }),
              row({
                t: 'Return microscope to supplier',
                d: 'TSK-1171. Due 30 Nov. From Office.',
                end: st('', 'Not started'),
              }),
            ])
          : card([
              row({
                t: 'Chemistry lab stock check',
                d: 'TSK-1160. Done 22 Nov.',
                end: st('ok', 'Done'),
              }),
              row({
                t: 'Set up Physics practical, 12-Science',
                d: 'TSK-1154. Done 20 Nov.',
                end: st('ok', 'Done'),
              }),
            ])),
    };
  };

  V['staff.assets'] = function () {
    return {
      title: 'Assets',
      sub: 'Science department',
      body:
        ms([
          ['148', 'Items'],
          ['5', 'Need repair'],
          ['2', 'Assigned to you'],
        ]) +
        input('', 'Search by asset ID or name') +
        card([
          row({
            t: 'Compound microscope',
            d: 'AST-SCI-0041, qty 12, bought Jun 2022',
            end: st('ok', 'Good'),
          }),
          row({ t: 'Burette, 50 ml', d: 'AST-SCI-0107, qty 30', end: st('wait', '4 broken') }),
          row({
            t: 'Digital balance',
            d: 'AST-SCI-0019, qty 2, assigned to you',
            end: st('ok', 'Good'),
          }),
          row({ t: 'Microscope', d: 'AST-SCI-0045, qty 1', end: st('no', 'Faulty') }),
        ]) +
        '<button class="bt ol w">' +
        ic('plus', 's') +
        'Report damage</button>',
    };
  };

  V['profile'] = function () {
    return {
      title: 'My profile',
      body: kv({
        'Employee ID': 'EMP-NT-0233',
        Name: 'Prakash Wagh',
        Designation: 'Lab assistant',
        Department: 'Science',
        Mobile: '+91 97660 32118',
        Email: 'prakash.wagh@vidyanjali.edu.in',
        Joined: '12 Jul 2018',
      }),
    };
  };
  V['smsgs'] = function () {
    return {
      title: 'Messages',
      sub: 'Internal only',
      body: card([
        row({
          av: 'SB',
          t: 'Swati Barapatre',
          d: 'Please keep 12 burettes ready for period 3.',
          end: '8:02 am',
        }),
        row({
          av: 'OF',
          t: 'Office',
          d: 'Supplier pickup for microscope on 30 Nov.',
          end: 'Yesterday',
        }),
      ]),
    };
  };

  /* ---- More ---- */
  V['pprofile'] = function () {
    var r = ROLES.principal;
    return {
      title: 'My profile',
      sub: r.name,
      body:
        '<div class="card pad" style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:22px 14px"><span class="ava" style="width:72px;height:72px;font-size:22px">' +
        r.init +
        '</span><h3 style="font-size:18px;font-weight:600">' +
        r.person +
        '</h3><p class="mut" style="font-size:12.5px">' +
        r.name +
        ', ' +
        SCHOOL.name +
        '</p></div>' +
        kv({
          'Employee ID': 'EMP-PR-0001',
          Designation: 'Principal',
          Qualification: 'Ph.D. (Education)',
          'Registered mobile': '<a href="tel:+919822041567">+91 98220 41567</a>',
          'Registered email':
            '<a href="mailto:principal@vidyanjali.edu.in">principal@vidyanjali.edu.in</a>',
          'School code': SCHOOL.code,
          Joined: '1 Jun 2014',
        }) +
        '<button class="bt ol w" data-act="editP">' +
        ic('pen', 's') +
        'Edit name</button>',
    };
  };
  function schemeCard() {
    return (
      '<div class="card">' +
      Object.keys(SCH)
        .map(function (k) {
          var s = SCH[k];
          return (
            '<button class="row" data-sch="' +
            k +
            '"><span class="sw">' +
            s.sw
              .map(function (c) {
                return '<i style="background:' + c + '"></i>';
              })
              .join('') +
            '</span><div class="rm"><h3>' +
            s.n +
            '</h3></div><span class="rt ok">' +
            (SCHN === k ? 'Active' : '') +
            '</span></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  V['more'] = function () {
    var r = ROLES[S.role];
    return {
      title: S.role === 'principal' ? 'Profile' : 'More',
      body:
        (function () {
          var pr = S.role === 'principal',
            tg = pr ? 'button' : 'div';
          return (
            '<' +
            tg +
            ' class="card pad' +
            (pr ? ' pcard' : '') +
            '"' +
            (pr ? ' data-go="pprofile" aria-label="Open my profile"' : '') +
            ' style="display:flex;align-items:center;gap:14px;width:100%;text-align:left"><span class="ava" style="width:56px;height:56px;font-size:18px">' +
            r.init +
            '</span><div style="min-width:0"><h3 style="font-size:17px;font-weight:600">' +
            r.person +
            '</h3><p class="mut" style="font-size:12.5px;margin-top:2px">' +
            r.name +
            ', ' +
            SCHOOL.name +
            '</p>' +
            (pr
              ? '<p style="font-size:12px;margin-top:6px;color:var(--ac);font-weight:600">View profile</p>'
              : '') +
            '</div>' +
            (pr
              ? '<span class="ch" style="margin-left:auto;color:var(--ac)">' +
                ic('ch', 's') +
                '</span>'
              : '') +
            '</' +
            tg +
            '>'
          );
        })() +
        MORE[S.role]
          .map(function (g) {
            return (
              sec(g[0]) +
              card(
                g[1].map(function (x) {
                  return row({ ico: x[2], t: x[1], d: x[3], go: x[0] });
                }),
              )
            );
          })
          .join('') +
        '<div class="btns"><button class="bt ol" data-act="roles">Switch role</button><button class="bt dg" data-act="signout">Log out</button></div>',
    };
  };

  /* ============ render ============ */
  /* ---- Notifications: full page for every role, split into New and Read ---- */
  function ntf(ico, t, d, read) {
    return { ico: ico, t: t, d: d, read: !!read };
  }
  var NOTIFS = {
    principal: [
      ntf('chk', 'New request: Timetable publication', 'Kavita Joshi, today 9:42 am'),
      ntf('alert', '6-C attendance is overdue', 'Today, 9:30 am'),
      ntf('clock', 'Rahul Deshmukh applied for leave', 'Today, 8:15 am'),
      ntf('chart', 'Unit Test 2 report is ready', '25 Nov, 4:00 pm', 1),
      ntf('cal', 'Sports meet added to the calendar', '24 Nov, 11:20 am', 1),
    ],
    vp: [
      ntf('swap', '4 periods need a substitute', 'Today, 8:40 am'),
      ntf('clock', 'Nitin Raut is on sick leave', 'Today, 7:55 am'),
      ntf('doc', 'Unit Test 3 schedule shared for review', '25 Nov, 3:15 pm', 1),
      ntf('flag', 'Discipline record updated', '24 Nov, 1:05 pm', 1),
    ],
    admin: [
      ntf('chk', 'Approval needed: Timetable publication', 'Today, 9:42 am'),
      ntf('rupee', 'Fee payment received', 'Today, 9:05 am'),
      ntf('doc', 'Certificate request received', '25 Nov, 2:30 pm', 1),
      ntf('users', 'New admission form submitted', '24 Nov, 10:10 am', 1),
    ],
    teacher: [
      ntf('chk', 'Mark attendance for 8-B', 'Today, 8:00 am'),
      ntf('msg', 'New message from the school office', 'Today, 7:45 am'),
      ntf('pen', 'Marks entry is open until 5 Dec', '25 Nov, 9:00 am', 1),
      ntf('mega', 'Annual day rehearsals begin 1 Dec', '18 Nov', 1),
    ],
    staff: [
      ntf('list', 'New task assigned: Science lab setup', 'Today, 8:20 am'),
      ntf('box', 'Equipment check is due', 'Today, 8:00 am'),
      ntf('clock', 'Your leave balance was updated', '25 Nov, 5:00 pm', 1),
      ntf('mega', 'Winter uniform from 1 Dec', '20 Nov', 1),
    ],
  };
  function unread() {
    return NOTIFS[S.role].filter(function (n) {
      return !n.read;
    });
  }
  V['notifications'] = function () {
    var isNew = S.ntab !== 'read',
      un = unread().length,
      all = NOTIFS[S.role],
      L = all
        .map(function (n, i) {
          return [n, i];
        })
        .filter(function (x) {
          return x[0].read !== isNew;
        });
    return {
      title: 'Notifications',
      sub: un ? un + ' new' : 'You’re all caught up',
      body:
        tabsH(
          [
            ['new', 'New (' + un + ')'],
            ['read', 'Read (' + (all.length - un) + ')'],
          ],
          isNew ? 'new' : 'read',
          'ntab',
        ) +
        (L.length
          ? '<div class="card">' +
            L.map(function (x) {
              var n = x[0],
                tag = n.read ? 'div' : 'button';
              return (
                '<' +
                tag +
                ' class="row"' +
                (n.read ? '' : ' data-nread="' + x[1] + '"') +
                '><span class="ava sq">' +
                ic(n.ico, 's') +
                '</span><div class="rm"><h3>' +
                n.t +
                '</h3><p>' +
                n.d +
                '</p></div>' +
                (n.read ? '' : '<span class="udot" role="img" aria-label="New"></span>') +
                '</' +
                tag +
                '>'
              );
            }).join('') +
            '</div>'
          : '<div class="card"><div class="empty">' +
            (isNew ? 'No new notifications.' : 'Nothing read yet.') +
            '</div></div>') +
        (isNew && un ? '<p class="note">Tap a notification to mark it as read.</p>' : ''),
      dock:
        isNew && un
          ? '<div class="btns"><button class="bt" data-act="readAll">Mark all as read</button></div>'
          : '',
    };
  };

  function curKey() {
    var t = S.stack[S.stack.length - 1];
    if (t) return t;
    return V[S.role + '.' + S.tab] ? S.role + '.' + S.tab : S.tab;
  }
  function v2render(keep) {
    var app = $('#app');
    if (!S.role) {
      renderAuth(keep);
      return;
    }
    IS = [];
    var key = curKey(),
      parts = key.split(':'),
      fn = V[parts[0]] || V[S.role + '.' + parts[0]],
      v = fn(parts.slice(1).join(':')),
      r = ROLES[S.role];
    var y = keep && $('#main') ? $('#main').scrollTop : 0,
      inStack = S.stack.length > 0,
      hb = inStack || (S.role === 'principal' && S.tab === 'perf');
    var ti = r.tabs.findIndex(function (t) {
      return t[0] === S.tab;
    });
    app.style.setProperty('--ac', 'var(' + TAB_AC[ti < 0 ? 0 : ti] + ')');
    var pc = pending().length;
    app.innerHTML =
      '<header class="hd">' +
      (hb
        ? '<button class="ib" data-act="back" aria-label="Back">' + ic('back') + '</button>'
        : '<div class="mono">' + SCHOOL.mono + '</div>') +
      '<div class="ttl"><h1>' +
      (hb ? v.title : SCHOOL.name) +
      '</h1><p>' +
      (hb ? v.sub || SCHOOL.name : r.console) +
      '</p></div>' +
      (parts[0] === 'notifications'
        ? ''
        : '<button class="ib" data-go="notifications" aria-label="Notifications' +
          (unread().length ? ', ' + unread().length + ' new' : '') +
          '">' +
          ic('bell') +
          (unread().length ? '<span class="dt"></span>' : '') +
          '</button>') +
      (inStack || S.role === 'principal'
        ? ''
        : '<button class="ib" data-go="tab:more" aria-label="Profile">' + r.init + '</button>') +
      '</header>' +
      '<main id="main">' +
      (hb
        ? ''
        : v.greet
          ? '<h1 class="gt">' + v.title + '</h1><p class="gs">' + v.sub + '</p>'
          : '<div class="pt">' +
            v.title +
            '</div>' +
            (v.sub ? '<p class="gs">' + v.sub + '</p>' : '')) +
      v.body +
      '</main>' +
      (v.dock ? '<div class="dock">' + v.dock + '</div>' : '') +
      (inStack
        ? ''
        : '<nav style="grid-template-columns:repeat(' +
          r.tabs.length +
          ',1fr)">' +
          r.tabs
            .map(function (t, i) {
              return (
                '<button data-tab="' +
                t[0] +
                '" class="' +
                (S.tab === t[0] ? 'on' : '') +
                '">' +
                ic(t[2]) +
                '<span class="nl">' +
                t[1] +
                '</span>' +
                (t[0] === 'approvals' && pc ? '<span class="nb">' + pc + '</span>' : '') +
                '</button>'
              );
            })
            .join('') +
          '</nav>') +
      '<div class="toast" id="toast" role="status"></div><div class="bk" id="bk" hidden><div class="sh" id="sh" role="dialog" aria-modal="true"></div></div>';
    $('#main').scrollTop = y;
    var now = app.querySelector('.per.now');
    if (now) now.parentElement.scrollLeft = now.offsetLeft - 16;
  }
  /* ============ Brand Campus: sign-in and onboarding (front end only, dummy data) ============ */
  P.eye = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  P.eyeoff =
    '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>';
  P.school =
    '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/><path d="M12 5V2l3 1.5L12 5"/>';
  P.pin =
    '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>';
  P.tick = '<path d="M20 6L9 17l-5-5"/>';
  P.phone = '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>';

  var BRAND = { name: 'Brand Campus', mono: 'BC' };

  /* State > District > Taluka > City > [Villages] (dummy) */
  var LOC = {
    Maharashtra: {
      Nagpur: {
        Hingna: { Hingna: ['Wanadongri', 'Nildoh', 'Raipur'] },
        'Nagpur Rural': { Nagpur: ['Dongargaon', 'Gumgaon'] },
        Kamptee: { Kamptee: ['Bhilgaon', 'Kadholi', 'Lihigaon'] },
        Umred: { Umred: ['Bela', 'Makardhokda'] },
        Bhiwapur: { Bhiwapur: ['Nand', 'Jawali'] },
      },
      Pune: {
        Haveli: { Wagholi: ['Lonikand', 'Kesnand'] },
        Mulshi: { Pirangut: ['Paud', 'Bhugaon'] },
        Baramati: { Baramati: ['Malegaon', 'Supe'] },
      },
      Amravati: {
        Amravati: { Badnera: ['Anjangaon Bari', 'Wadali'] },
        'Chandur Railway': { 'Chandur Railway': ['Ghuikhed', 'Palaskhed'] },
      },
    },
    'Madhya Pradesh': {
      Bhopal: {
        Berasia: { Berasia: ['Nazirabad', 'Gunga'] },
        Huzur: { Kolar: ['Bilkhiriya', 'Kerwa'] },
      },
      Indore: {
        Mhow: { Mhow: ['Manpur', 'Simrol'] },
        Sanwer: { Sanwer: ['Kshipra', 'Dharawara'] },
      },
    },
    Karnataka: {
      Belagavi: {
        Khanapur: { Khanapur: ['Nandgad', 'Jamboti'] },
        Hukkeri: { Sankeshwar: ['Yamakanmardi', 'Nidasoshi'] },
      },
      Mysuru: { Nanjangud: { Nanjangud: ['Hullahalli', 'Debur'] } },
    },
  };
  var LK = ['state', 'district', 'taluka', 'city', 'village'],
    LN_ = ['State', 'District', 'Taluka', 'City', 'Village'];
  var A_ROLES = [
    ['principal', 'Principal', 'PR', 'Sign in, or register your school'],
    ['vp', 'Vice Principal', 'VP', 'Sign in with the username from your Principal'],
    ['admin', 'Admin', 'AD', 'Sign in with the username from your Principal'],
    ['staff', 'Non-Teaching Staff', 'NT', 'Sign in with the username from your school admin'],
    ['teacher', 'Teaching Staff', 'TS', 'Sign in with the username from your school admin'],
  ];
  var A_DEMO = {
    vp: 'sch0001vp101001',
    admin: 'sch0001a0111',
    teacher: 'sch0001t0201',
    staff: 'sch0001s0301',
  };
  var A_STEPS = ['Your details', 'School location', 'Select school', 'Add your school'];
  var A_OTP = '123456';

  var A = {
    scr: 'welcome',
    role: null,
    phone: '',
    otp: '',
    name: '',
    dob: '',
    gender: '',
    loc: { state: '', district: '', taluka: '', city: '', village: '' },
    school: null,
    newSchool: null,
    submitted: '',
    err: {},
    user: '',
    sname: '',
    addr: '',
    pin: '',
    rs: 30,
    busy: false,
    forgotSent: false,
    schq: '',
  };

  function aRoleName(k) {
    var r = A_ROLES.find(function (x) {
      return x[0] === k;
    });
    return r ? r[1] : '';
  }
  function aPhone(p) {
    return '+91 ' + p.slice(0, 5) + ' ' + p.slice(5);
  }
  function aToday() {
    return new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  function aIso(d) {
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }
  function locOpts(i) {
    var n = LOC;
    for (var j = 0; j < i; j++) {
      var v = A.loc[LK[j]];
      if (!v || !n || Array.isArray(n)) return [];
      n = n[v];
    }
    return !n ? [] : Array.isArray(n) ? n : Object.keys(n);
  }
  function locLine() {
    return LK.map(function (k) {
      return A.loc[k];
    })
      .filter(Boolean)
      .filter(function (v, i, a) {
        return a.indexOf(v) === i;
      })
      .reverse()
      .join(', ');
  }
  function aHash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function schoolsFor() {
    var place = A.loc.village || A.loc.city,
      h = aHash(
        LK.map(function (k) {
          return A.loc[k];
        }).join('|'),
      ),
      T = [
        'Zilla Parishad High School',
        'Saraswati Vidya Mandir',
        'Government Model School',
        'Vidyanjali Public School',
        'St. Xavier’s Convent School',
        'Adarsh Vidyalaya',
        'Sant Gadge Baba Vidyalaya',
        'Jawahar Navodaya Vidyalaya',
      ],
      B = ['State Board', 'CBSE', 'State Board', 'ICSE'],
      n = 3 + (h % 3),
      out = [];
    for (var i = 0; i < n; i++) {
      var k = (h + i * 3) % T.length;
      while (
        out.some(function (o) {
          return o.base === T[k];
        })
      )
        k = (k + 1) % T.length;
      var t = T[k];
      out.push({
        base: t,
        n: t + ', ' + place,
        b: B[(h + i) % B.length],
        u: '27' + String(1000000000 + ((h * (i + 7)) % 8999999999)).slice(0, 9),
      });
    }
    return out;
  }

  /* small builders */
  function aErr(k) {
    return A.err[k] ? '<p class="ferr" id="e-' + k + '" role="alert">' + A.err[k] + '</p>' : '';
  }
  function aAria(k) {
    return A.err[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : '';
  }
  function aField(l, k, inner, opt) {
    return (
      '<div class="fd"><label class="lbl" for="f-' +
      k +
      '">' +
      l +
      (opt ? ' <em>(optional)</em>' : '') +
      '</label>' +
      inner +
      aErr(k) +
      '</div>'
    );
  }
  function aIn(k, v, ph, type, extra) {
    return (
      '<input class="in' +
      (A.err[k] ? ' err' : '') +
      '" id="f-' +
      k +
      '" data-k="' +
      k +
      '" type="' +
      (type || 'text') +
      '" value="' +
      esc(v || '') +
      '" placeholder="' +
      esc(ph || '') +
      '"' +
      aAria(k) +
      (extra || '') +
      '>'
    );
  }
  function aHead(h, p) {
    return '<h1 class="gt">' + h + '</h1>' + (p ? '<p class="gs">' + p + '</p>' : '');
  }
  function aProg(n) {
    return (
      '<div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="' +
      A_STEPS.length +
      '" aria-valuenow="' +
      n +
      '" aria-label="Registration progress"><div class="pbar">' +
      A_STEPS.map(function (_, i) {
        return '<i class="' + (i < n ? 'on' : '') + '"></i>';
      }).join('') +
      '</div><p>Step ' +
      n +
      ' of ' +
      A_STEPS.length +
      ' · ' +
      A_STEPS[n - 1] +
      '</p></div>'
    );
  }
  function aBtn(label, act, cls) {
    return (
      '<button class="bt' +
      (cls ? ' ' + cls : '') +
      '" data-aact="' +
      act +
      '"' +
      (A.busy && !cls ? ' disabled' : '') +
      '>' +
      label +
      '</button>'
    );
  }
  function rsHtml() {
    return A.rs > 0
      ? 'Resend OTP in 0:' + String(A.rs).padStart(2, '0')
      : 'Didn’t get the code? <button class="lk" data-aact="resend">Resend OTP</button>';
  }

  /* screens */
  var AS = {};
  AS.welcome = function () {
    return {
      full:
        '<section class="wel" aria-label="Welcome"><div class="wtop"><div class="mono wm">' +
        BRAND.mono +
        '</div><h1>' +
        BRAND.name +
        '</h1><p>One app for your whole school. Attendance, approvals, notices and records, for principals, staff and administrators.</p>' +
        '<ul class="wfe">' +
        [
          ['chk', 'Approvals and attendance in one place'],
          ['users', 'Separate access for every role'],
          ['shield', 'Every school is verified before it goes live'],
        ]
          .map(function (f) {
            return '<li>' + ic(f[0], 's') + f[1] + '</li>';
          })
          .join('') +
        '</ul></div>' +
        '<div class="wft"><button class="bt" data-ago="role">Get Started</button><p>Principals register their school. Everyone else signs in with the username their school gave them.</p></div></section>',
    };
  };

  AS.role = function () {
    return {
      back: 'welcome',
      title: 'Select your role',
      sub: BRAND.name,
      body:
        aHead('Who is signing in?', 'Choose your role.') +
        '<div class="card" role="list">' +
        A_ROLES.map(function (r) {
          return (
            '<button class="row" role="listitem" data-arole="' +
            r[0] +
            '"><span class="ava">' +
            r[2] +
            '</span><div class="rm"><h3>' +
            r[1] +
            '</h3><p>' +
            r[3] +
            '</p></div><span class="ch">' +
            ic('ch', 's') +
            '</span></button>'
          );
        }).join('') +
        '</div>',
    };
  };

  AS['p-phone'] = function () {
    return {
      back: 'role',
      title: 'Principal sign in',
      sub: BRAND.name,
      body:
        aHead('Enter your mobile number', 'We’ll send a 6-digit code by SMS to verify it.') +
        aField(
          'Mobile number',
          'phone',
          '<div class="ph"><span class="cc" aria-label="Country code India">+91</span>' +
            aIn(
              'phone',
              A.phone,
              '10-digit mobile number',
              'tel',
              ' inputmode="numeric" maxlength="10" autocomplete="tel-national"',
            ) +
            '</div>',
        ) +
        '<p class="note">Already registered? You’ll go straight to your dashboard. New here? We’ll help you register your school.</p>' +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>Prototype: <b>' +
        A_DEMO_PHONE +
        '</b> is a registered principal. Any other number starts registration.</div></div>',
      dock: aBtn('Continue', 'next'),
    };
  };

  AS['p-otp'] = function () {
    return {
      back: 'p-phone',
      title: 'Principal sign in',
      sub: BRAND.name,
      body:
        aHead(
          'Verify your number',
          'Enter the 6-digit code sent to <b>' +
            aPhone(A.phone) +
            '</b>. <button class="lk" data-ago="p-phone">Change</button>',
        ) +
        '<label class="lbl" for="otp0">OTP</label><div class="otp' +
        (A.err.otp ? ' err' : '') +
        '" role="group" aria-label="6-digit OTP">' +
        [0, 1, 2, 3, 4, 5]
          .map(function (i) {
            return (
              '<input id="otp' +
              i +
              '" maxlength="1" inputmode="numeric" autocomplete="' +
              (i ? 'off' : 'one-time-code') +
              '" value="' +
              (A.otp[i] || '') +
              '" aria-label="Digit ' +
              (i + 1) +
              '"' +
              aAria('otp') +
              '>'
            );
          })
          .join('') +
        '</div>' +
        aErr('otp') +
        '<p class="rs" id="rs" aria-live="polite">' +
        rsHtml() +
        '</p>' +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>Prototype: no SMS is sent. Use <b>' +
        A_OTP +
        '</b>.</div></div>',
      dock: aBtn(A.busy ? 'Verifying…' : 'Verify', 'next'),
    };
  };

  AS['p-details'] = function () {
    var mx = new Date();
    mx.setFullYear(mx.getFullYear() - 21);
    return {
      back: 'p-phone',
      title: 'Principal registration',
      sub: BRAND.name,
      step: 1,
      body:
        aHead('Your details', 'As they appear on your official ID.') +
        aField(
          'Full name',
          'name',
          aIn('name', A.name, 'e.g. Dr. Sunita Mahajan', 'text', ' autocomplete="name"'),
        ) +
        aField(
          'Date of birth',
          'dob',
          aIn('dob', A.dob, '', 'date', ' min="1940-01-01" max="' + aIso(mx) + '"'),
        ) +
        '<div class="fd"><span class="lbl" id="l-gender">Gender</span><div class="chips wrap" role="radiogroup" aria-labelledby="l-gender"' +
        aAria('gender') +
        '>' +
        ['Male', 'Female', 'Other', 'Prefer not to say']
          .map(function (g) {
            return (
              '<button class="chip' +
              (A.gender === g ? ' on' : '') +
              '" role="radio" aria-checked="' +
              (A.gender === g) +
              '" data-agender="' +
              g +
              '">' +
              g +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        aErr('gender') +
        '</div>',
      dock: aBtn('Continue', 'next'),
    };
  };

  AS['p-location'] = function () {
    return {
      back: 'p-details',
      title: 'Principal registration',
      sub: BRAND.name,
      step: 2,
      body:
        aHead(
          'Where is your school?',
          'Choose each level in order. We use this to find your school.',
        ) +
        LK.map(function (k, i) {
          var o = locOpts(i),
            dis = !o.length;
          return aField(
            LN_[i],
            k,
            '<select class="in' +
              (A.err[k] ? ' err' : '') +
              '" id="f-' +
              k +
              '" data-k="loc.' +
              k +
              '" data-aloc="' +
              i +
              '"' +
              (dis ? ' disabled' : '') +
              aAria(k) +
              '><option value="">' +
              (dis
                ? 'Select ' + LN_[i - 1].toLowerCase() + ' first'
                : 'Select ' + LN_[i].toLowerCase()) +
              '</option>' +
              o
                .map(function (x) {
                  return (
                    '<option' + (A.loc[k] === x ? ' selected' : '') + '>' + esc(x) + '</option>'
                  );
                })
                .join('') +
              '</select>',
            k === 'village',
          );
        }).join(''),
      dock: aBtn('Find schools', 'next'),
    };
  };

  AS['p-school'] = function () {
    var L = schoolsFor(),
      q = A.schq.toLowerCase();
    return {
      back: 'p-location',
      title: 'Principal registration',
      sub: BRAND.name,
      step: 3,
      body:
        aHead(
          'Select your school',
          'Schools listed in <b>' +
            esc(locLine()) +
            '</b>. <button class="lk" data-ago="p-location">Change</button>',
        ) +
        '<input class="in" id="schq" type="search" placeholder="Search by school name or UDISE code" value="' +
        esc(A.schq) +
        '" aria-label="Search schools">' +
        '<div class="card' +
        (A.err.school ? ' errc' : '') +
        '" role="radiogroup" aria-label="Schools" id="schl">' +
        L.map(function (s, i) {
          var hit = !q || s.n.toLowerCase().indexOf(q) > -1 || s.u.indexOf(q) > -1;
          return (
            '<button class="row sch' +
            (A.school && A.school.u === s.u ? ' sel' : '') +
            '" role="radio" aria-checked="' +
            !!(A.school && A.school.u === s.u) +
            '" data-aschool="' +
            i +
            '"' +
            (hit ? '' : ' hidden') +
            '><span class="ava sq">' +
            ic('school', 's') +
            '</span><div class="rm"><h3>' +
            esc(s.n) +
            '</h3><p>' +
            s.b +
            ' · UDISE ' +
            s.u +
            '</p></div><span class="rdo" aria-hidden="true"></span></button>'
          );
        }).join('') +
        '<p class="empty" id="schn"' +
        (L.some(function (s) {
          return !q || s.n.toLowerCase().indexOf(q) > -1 || s.u.indexOf(q) > -1;
        })
          ? ' hidden'
          : '') +
        '>No school matches “' +
        esc(A.schq) +
        '”.</p></div>' +
        aErr('school') +
        '<div class="card"><div class="row"><span class="ava sq">' +
        ic('plus', 's') +
        '</span><div class="rm"><h3>Can’t find your school?</h3><p>Add it and we’ll verify it with you.</p></div><button class="lk" data-ago="p-add-school">List Your School</button></div></div>',
      dock: aBtn('Continue', 'next'),
    };
  };

  AS['p-add-school'] = function () {
    return {
      back: 'p-school',
      title: 'Principal registration',
      sub: BRAND.name,
      step: 4,
      body:
        aHead('Add your school', 'Tell us about your school. Our team checks every new listing.') +
        aField(
          'School name',
          'sname',
          aIn(
            'sname',
            A.sname,
            'e.g. Vidyanjali Public School',
            'text',
            ' autocomplete="organization"',
          ),
        ) +
        '<div class="lblrow"><span class="lbl">Location</span><button class="lk" data-ago="p-location">Change</button></div>' +
        '<div class="two">' +
        LK.map(function (k, i) {
          return (
            '<div><label class="lbl sm" for="ro-' +
            k +
            '">' +
            LN_[i] +
            '</label><input class="in ro" id="ro-' +
            k +
            '" value="' +
            esc(A.loc[k] || '—') +
            '" readonly></div>'
          );
        }).join('') +
        '</div>' +
        aField(
          'Full school address',
          'addr',
          '<textarea class="in' +
            (A.err.addr ? ' err' : '') +
            '" id="f-addr" data-k="addr" placeholder="Building, street, area, landmark" autocomplete="street-address"' +
            aAria('addr') +
            '>' +
            esc(A.addr || '') +
            '</textarea>',
        ) +
        aField(
          'PIN code',
          'pin',
          aIn(
            'pin',
            A.pin,
            '6-digit PIN code',
            'text',
            ' inputmode="numeric" maxlength="6" autocomplete="postal-code"',
          ),
        ),
      dock: aBtn(A.busy ? 'Submitting…' : 'Submit', 'next'),
    };
  };

  AS.pending = function () {
    var sc = A.newSchool || A.school;
    return {
      title: 'Verification pending',
      sub: BRAND.name,
      body:
        '<div class="hero warn">' +
        ic('clock') +
        '</div>' +
        aHead('Pending Verification', '') +
        '<p class="lead">Thank you for registering with Brand Campus!</p><p class="gs">Our verification team will review your application and reach out to you within 48 hours.</p>' +
        kv({
          'Principal name': esc(A.name),
          'School name': esc(sc.n) + '<small>' + esc(locLine()) + '</small>',
          Request: A.newSchool ? 'New school listing' : 'Existing school',
          'Verification status': st('wait', 'Pending'),
          'Submitted date': A.submitted,
        }) +
        '<p class="note">We’ll call or SMS ' +
        aPhone(A.phone) +
        '. You can close the app; your application is saved.</p>',
      dock: aBtn('Sign out', 'signout', 'ol'),
      foot: '<button class="lk sm" data-ago="verified">Prototype: simulate verification approved</button>',
    };
  };

  AS.verified = function () {
    var sc = A.newSchool || A.school;
    return {
      title: 'School verified',
      sub: BRAND.name,
      body:
        '<div class="hero ok">' +
        ic('tick') +
        '</div>' +
        aHead(
          'Your School Has Been Verified!',
          esc(sc.n) + ' is now live on Brand Campus. Set up your team to get started.',
        ) +
        '<div class="card">' +
        [
          ['add-admin', 'key', 'Add Admin', 'Admissions, fees, timetable and records'],
          ['add-vp', 'users', 'Add Vice Principal', 'Create a login for your Vice Principal'],
        ]
          .map(function (o) {
            return (
              '<button class="row" data-ago="' +
              o[0] +
              '"><span class="ava sq">' +
              ic(o[1], 's') +
              '</span><div class="rm"><h3>' +
              o[2] +
              '</h3><p>' +
              o[3] +
              '</p></div><span class="ch">' +
              ic('ch', 's') +
              '</span></button>'
            );
          })
          .join('') +
        '</div>',
      dock: aBtn('Go to dashboard', 'enter'),
    };
  };

  /* add Admin / Vice Principal: details, then generated credentials and sharing */
  var A_ADD = {
    'add-admin': {
      role: 'admin',
      title: 'Add Admin',
      head: 'Admin details',
      sub: 'Create an admin account for your school office.',
      prefix: 'sch0001a',
      start: 112,
      pad: 4,
    },
    'add-vp': {
      role: 'vp',
      title: 'Add Vice Principal',
      head: 'Vice Principal details',
      sub: 'Create a Vice Principal account for your school.',
      prefix: 'sch0001vp',
      start: 101002,
      pad: 6,
    },
  };
  var A_SHARE = {
    whatsapp: ['WhatsApp', 'chat'],
    copy: ['Copy link', 'link'],
    sms: ['SMS', 'msg'],
    email: ['Email', 'mail'],
    more: ['More', 'more'],
    instagram: ['Instagram', 'insta'],
    outlook: ['Outlook', 'inbox'],
    telegram: ['Telegram', 'send'],
  };
  function aShareBtn(k) {
    return (
      '<button class="shb" data-ashare="' +
      k +
      '"><span>' +
      ic(A_SHARE[k][1], 's') +
      '</span>' +
      A_SHARE[k][0] +
      '</button>'
    );
  }
  function aCredRow(l, v, k) {
    return (
      '<div class="row"><div class="rm"><p>' +
      l +
      '</p><h3 class="cred">' +
      esc(v) +
      '</h3></div><button class="lk" data-acopy="' +
      k +
      '" aria-label="Copy ' +
      l.toLowerCase() +
      '">Copy</button></div>'
    );
  }
  function aAddScreen() {
    var s = A.scr,
      m = A_ADD[s],
      r = m.role,
      c = A['cred_' + r],
      nk = 'mname_' + r,
      gk = 'mgender_' + r;
    if (c)
      return {
        back: 'verified',
        title: m.title,
        sub: BRAND.name,
        body:
          '<div class="hero ok">' +
          ic('tick') +
          '</div>' +
          aHead('Credentials created', esc(c.name) + ' · ' + aRoleName(r) + ' · ' + c.gender) +
          '<div class="card">' +
          aCredRow('Username', c.user, 'user') +
          aCredRow('Password', c.pw, 'pw') +
          '</div>' +
          '<span class="lbl">Share login details</span><div class="shr v2s">' +
          ['whatsapp', 'copy', 'sms', 'email', 'more'].map(aShareBtn).join('') +
          '</div>',
        dock: aBtn('Done', 'back:verified'),
        foot: '<button class="lk sm" data-aact="another">Add another ' + aRoleName(r) + '</button>',
      };
    return {
      back: 'verified',
      title: m.title,
      sub: BRAND.name,
      body:
        aHead(m.head, m.sub) +
        aField(
          'Full name',
          nk,
          aIn(nk, A[nk], 'e.g. Rahul Deshmukh', 'text', ' autocomplete="off"'),
        ) +
        '<div class="fd"><span class="lbl" id="l-' +
        gk +
        '">Gender</span><div class="chips wrap" role="radiogroup" aria-labelledby="l-' +
        gk +
        '"' +
        aAria(gk) +
        '>' +
        ['Male', 'Female', 'Other', 'Prefer not to say']
          .map(function (g) {
            return (
              '<button class="chip' +
              (A[gk] === g ? ' on' : '') +
              '" role="radio" aria-checked="' +
              (A[gk] === g) +
              '" data-amgender="' +
              g +
              '">' +
              g +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        aErr(gk) +
        '</div>',
      dock: aBtn(A.busy ? 'Generating…' : 'Generate credentials', 'next'),
    };
  }
  AS['add-admin'] = AS['add-vp'] = aAddScreen;
  var A_SEQ = {};
  function aPassword() {
    var set = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%'],
      all = set.join(''),
      r = crypto.getRandomValues(new Uint32Array(20)),
      p = [];
    for (var i = 0; i < 10; i++) {
      var s = set[i] || all;
      p.push(s[r[i] % s.length]);
    }
    for (var j = 9; j > 0; j--) {
      var k = r[10 + j] % (j + 1),
        t = p[j];
      p[j] = p[k];
      p[k] = t;
    }
    return p.join('');
  }
  function aMakeCred(m) {
    var r = m.role,
      n = A_SEQ[r] || m.start;
    A_SEQ[r] = n + 1;
    A['cred_' + r] = {
      name: A['mname_' + r],
      gender: A['mgender_' + r],
      user: m.prefix + String(n).padStart(m.pad, '0'),
      pw: aPassword(),
    };
  }
  function aResetAdd(r) {
    A['mname_' + r] = '';
    A['mgender_' + r] = '';
    A['cred_' + r] = null;
  }
  function aCopy(text, msg) {
    function old() {
      var x = document.createElement('textarea');
      x.value = text;
      document.body.appendChild(x);
      x.select();
      var ok = document.execCommand('copy');
      x.remove();
      toast(ok ? msg : 'Couldn’t copy. Copy it manually.');
    }
    if (navigator.clipboard)
      navigator.clipboard.writeText(text).then(function () {
        toast(msg);
      }, old);
    else old();
  }
  function aShare(k) {
    var r = A_ADD[A.scr].role,
      c = A['cred_' + r],
      url = location.href.split('#')[0] + '#login/' + r,
      sub = BRAND.name + ' login details',
      txt =
        'Hello ' +
        c.name +
        ', your ' +
        BRAND.name +
        ' ' +
        aRoleName(r) +
        ' account is ready.\nUsername: ' +
        c.user +
        '\nPassword: ' +
        c.pw,
      full = txt + '\nSign in: ' + url,
      q = encodeURIComponent;
    if (k === 'more')
      return sheet(
        '<h2>More options</h2><p class="sub">Share login details</p><div class="shr v2s">' +
          ['instagram', 'outlook', 'telegram'].map(aShareBtn).join('') +
          '</div>',
      );
    closeSheet();
    if (k === 'copy') return aCopy(full, 'Link and login details copied');
    if (k === 'whatsapp')
      return window.open('https://wa.me/?text=' + q(full), '_blank', 'noopener');
    if (k === 'sms') return void (location.href = 'sms:?body=' + q(full));
    if (k === 'email')
      return void (location.href = 'mailto:?subject=' + q(sub) + '&body=' + q(full));
    if (k === 'outlook')
      return window.open(
        'https://outlook.office.com/mail/deeplink/compose?subject=' + q(sub) + '&body=' + q(full),
        '_blank',
        'noopener',
      );
    if (k === 'telegram')
      return window.open(
        'https://t.me/share/url?url=' + q(url) + '&text=' + q(txt),
        '_blank',
        'noopener',
      );
    /* Instagram has no prefilled-message link, so copy first and open the inbox */
    if (k === 'instagram') {
      aCopy(full, 'Copied. Paste it in an Instagram message');
      window.open('https://www.instagram.com/direct/inbox/', '_blank', 'noopener');
    }
  }

  AS.login = function () {
    var r = A.role,
      who = r === 'vp' || r === 'admin' ? 'your Principal' : 'your school admin';
    return {
      back: 'role',
      title: 'Sign in',
      sub: aRoleName(r),
      body:
        aHead(
          'Sign in as ' + aRoleName(r),
          'Use the username and password ' + who + ' shared with you.',
        ) +
        (A.err.login
          ? '<div class="flag" role="alert">' +
            ic('alert', 's') +
            '<div>' +
            A.err.login +
            '</div></div>'
          : '') +
        aField(
          'Username',
          'user',
          aIn(
            'user',
            A.user,
            'e.g. ' + A_DEMO[r],
            'text',
            ' autocomplete="username" autocapitalize="none" spellcheck="false"',
          ),
        ) +
        aField(
          'Password',
          'pw',
          '<div class="pw">' +
            aIn('pw', '', 'Your password', 'password', ' autocomplete="current-password"') +
            '<button type="button" data-aact="pwtoggle" aria-label="Show password" aria-pressed="false">' +
            ic('eye', 's') +
            '</button></div>',
        ) +
        '<div class="fgt"><button class="lk" data-ago="forgot">Forgot password?</button></div>' +
        '<div class="flag info">' +
        ic('info', 's') +
        '<div>Prototype: username <b>' +
        A_DEMO[r] +
        '</b> with any password of 6 or more characters.</div></div>',
      dock: aBtn(A.busy ? 'Signing in…' : 'Login', 'next'),
    };
  };

  AS.forgot = function () {
    var r = A.role,
      who = r === 'vp' || r === 'admin' ? 'your Principal' : 'your school admin';
    if (A.forgotSent)
      return {
        back: 'login',
        title: 'Forgot password',
        sub: aRoleName(r),
        body:
          '<div class="hero ok">' +
          ic('tick') +
          '</div>' +
          aHead(
            'Request sent',
            'We’ve asked ' +
              who +
              ' to reset the password for <b>' +
              esc(A.user) +
              '</b>. The new password will be sent to your registered mobile number.',
          ),
        dock: aBtn('Back to sign in', 'back:login'),
      };
    return {
      back: 'login',
      title: 'Forgot password',
      sub: aRoleName(r),
      body:
        aHead('Reset your password', 'Enter your username. We’ll ask ' + who + ' to reset it.') +
        aField(
          'Username',
          'user',
          aIn(
            'user',
            A.user,
            'e.g. ' + A_DEMO[r],
            'text',
            ' autocomplete="username" autocapitalize="none" spellcheck="false"',
          ),
        ),
      dock: aBtn('Send reset request', 'next'),
    };
  };

  var A_BK =
    '<div class="toast" id="toast" role="status"></div><div class="bk" id="bk" hidden><div class="sh" id="sh" role="dialog" aria-modal="true"></div></div>';
  function authView() {
    var v = (AS[A.scr] || AS.welcome)();
    if (v.full) return v.full + A_BK;
    return (
      '<header class="hd">' +
      (v.back
        ? '<button class="ib" data-aback="' +
          v.back +
          '" aria-label="Back">' +
          ic('back') +
          '</button>'
        : '<div class="mono">' + BRAND.mono + '</div>') +
      '<div class="ttl"><h1>' +
      v.title +
      '</h1><p>' +
      v.sub +
      '</p></div></header>' +
      '<main id="main" class="au" data-screen="' +
      A.scr +
      '">' +
      (v.step ? aProg(v.step) : '') +
      v.body +
      '</main>' +
      (v.dock
        ? '<div class="dock"><div class="btns">' +
          v.dock +
          '</div>' +
          (v.foot ? '<div class="foot">' + v.foot + '</div>' : '') +
          '</div>'
        : '') +
      A_BK
    );
  }
  function renderAuth(keep) {
    var app = $('#app'),
      y = keep && $('#main') ? $('#main').scrollTop : 0;
    app.style.setProperty('--ac', 'var(--c1)');
    app.innerHTML = authView();
    if ($('#main')) $('#main').scrollTop = y;
    var e = app.querySelector('.err,[aria-invalid="true"]');
    if (e && e.focus && !keep) e.focus();
  }

  /* navigation: each screen has its own URL hash (#welcome, #p-otp, #login/vp …) so it can be opened or imported on its own */
  function aHashFor() {
    return A.scr === 'login' || A.scr === 'forgot' ? A.scr + '/' + A.role : A.scr;
  }
  function ago(s, replace) {
    if (s === 'verified') {
      if (A.scr === 'pending') aSavePrincipal('verified');
      aResetAdd('admin');
      aResetAdd('vp');
    }
    A.err = {};
    A.busy = false;
    if (s !== 'forgot') A.forgotSent = false;
    A.scr = s;
    if (s === 'p-otp') {
      A.rs = 30;
    }
    var h = '#' + aHashFor();
    if (location.hash !== h) history[replace ? 'replaceState' : 'pushState'](null, '', h);
    renderAuth();
  }
  function aFromHash() {
    var h = location.hash.slice(1).split('/'),
      s = h[0];
    if (!AS[s]) return false;
    A.scr = s;
    A.err = {};
    A.busy = false;
    if (s === 'login' || s === 'forgot') A.role = A_DEMO[h[1]] ? h[1] : 'vp';
    aDemoFill();
    return true;
  }
  /* opening a later screen directly: fill sample answers so the screen is complete */
  function aDemoFill() {
    var i = [
      'p-phone',
      'p-otp',
      'p-details',
      'p-location',
      'p-school',
      'p-add-school',
      'pending',
      'verified',
      'add-admin',
      'add-vp',
    ].indexOf(A.scr);
    if (i >= 1 && !A.phone) A.phone = '9823055120';
    if (i >= 3 && !A.name) {
      A.name = 'Dr. Sunita Mahajan';
      A.dob = '1978-06-12';
      A.gender = 'Female';
    }
    if (i >= 4 && !A.loc.city)
      A.loc = {
        state: 'Maharashtra',
        district: 'Nagpur',
        taluka: 'Hingna',
        city: 'Hingna',
        village: '',
      };
    if (i >= 6 && !A.school && !A.newSchool) {
      A.school = schoolsFor()[0];
      A.submitted = aToday();
    }
  }
  function aEnter(role) {
    if (role === 'admin') {
      admMode(!!window.__admNew);
      window.__admNew = false;
      fsAfterLogin('admin');
    }
    S.role = role;
    S.tab = 'home';
    S.stack = [];
    if (role === 'admin') fsAfterLogin('admin');
    history.replaceState(null, '', location.pathname + location.search);
    render();
  }

  function aCollect() {
    document.querySelectorAll('#app [data-k]').forEach(function (el) {
      var k = el.dataset.k;
      if (k.indexOf('loc.') === 0) A.loc[k.slice(4)] = el.value;
      else if (k !== 'pw') A[k] = el.value.trim();
    });
    var o = document.querySelectorAll('.otp input');
    if (o.length)
      A.otp = [].map
        .call(o, function (x) {
          return x.value;
        })
        .join('');
  }

  function aNext() {
    if (A.busy) return;
    aCollect();
    var E = {};
    switch (A.scr) {
      case 'p-phone':
        if (!A.phone) E.phone = 'Enter your mobile number.';
        else if (!/^\d{10}$/.test(A.phone)) E.phone = 'Mobile number must be 10 digits.';
        else if (!/^[6-9]/.test(A.phone))
          E.phone = 'Indian mobile numbers start with 6, 7, 8 or 9.';
        if (!E.phone) {
          A.otp = '';
          A.err = {};
          renderAuthBusy(500, function () {
            ago('p-otp');
            toast('OTP sent to ' + aPhone(A.phone));
          });
          return;
        }
        break;
      case 'p-otp':
        if (A.otp.length < 6) E.otp = 'Enter all 6 digits.';
        if (!E.otp) {
          A.busy = true;
          A.err = {};
          renderAuth(true);
          setTimeout(function () {
            A.busy = false;
            if (A.otp !== A_OTP) {
              A.err = { otp: 'That code is incorrect. Check the SMS and try again.' };
              A.otp = '';
              renderAuth();
            } else aPrincipalLogin();
          }, 800);
          return;
        }
        break;
      case 'p-details':
        if (A.name.replace(/^(Dr|Mr|Mrs|Ms)\.?\s*/i, '').length < 3)
          E.name = 'Enter your full name.';
        else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(A.name))
          E.name = 'Use letters, spaces, dots and hyphens only.';
        if (!A.dob) E.dob = 'Enter your date of birth.';
        else {
          var d = new Date(A.dob),
            m = new Date();
          m.setFullYear(m.getFullYear() - 21);
          if (isNaN(d) || d.getFullYear() < 1940) E.dob = 'Enter a valid date.';
          else if (d > m) E.dob = 'You must be at least 21 to register as a principal.';
        }
        if (!A.gender) E.gender = 'Choose an option.';
        if (!Object.keys(E).length) return ago('p-location');
        break;
      case 'p-location':
        LK.forEach(function (k, i) {
          if (k !== 'village' && !A.loc[k]) E[k] = 'Select a ' + LN_[i].toLowerCase() + '.';
        });
        if (!Object.keys(E).length) {
          A.school = null;
          A.schq = '';
          return ago('p-school');
        }
        break;
      case 'p-school':
        if (!A.school) E.school = 'Select your school, or list it if it isn’t here.';
        else {
          A.newSchool = null;
          return aSubmit();
        }
        break;
      case 'p-add-school':
        if (A.sname.length < 3) E.sname = 'Enter the school’s name.';
        if (A.addr.length < 10) E.addr = 'Enter the full address, including street and area.';
        if (!/^[1-9]\d{5}$/.test(A.pin))
          E.pin = 'PIN code must be 6 digits and can’t start with 0.';
        if (!Object.keys(E).length) {
          A.newSchool = { n: A.sname, addr: A.addr, pin: A.pin };
          A.school = null;
          return aSubmit();
        }
        break;
      case 'login':
        var pw = ($('#f-pw') || {}).value || '';
        if (!A.user) E.user = 'Enter your username.';
        else if (!/^sch\d{4}[a-z]{1,2}\d{4,6}$/i.test(A.user))
          E.user = 'Usernames look like ' + A_DEMO[A.role] + '.';
        if (!pw) E.pw = 'Enter your password.';
        else if (pw.length < 6) E.pw = 'Password must be at least 6 characters.';
        if (!Object.keys(E).length) {
          A.busy = true;
          A.err = {};
          renderAuth(true);
          $('#f-pw').value = pw;
          setTimeout(function () {
            A.busy = false;
            window.__admNew =
              A.role === 'admin' && String(A.user || '').toLowerCase() === A_ADM_NEW;
            aEnter(A.role);
          }, 700);
          return;
        }
        break;
      case 'add-admin':
      case 'add-vp':
        var m = A_ADD[A.scr],
          nk = 'mname_' + m.role,
          gk = 'mgender_' + m.role;
        if (A['cred_' + m.role]) return;
        if (!A[nk] || A[nk].length < 3) E[nk] = 'Enter the full name.';
        else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(A[nk]))
          E[nk] = 'Use letters, spaces, dots and hyphens only.';
        if (!A[gk]) E[gk] = 'Choose an option.';
        if (!Object.keys(E).length) {
          A.err = {};
          renderAuthBusy(600, function () {
            aMakeCred(m);
            renderAuth();
          });
          return;
        }
        break;
      case 'forgot':
        if (!A.user) E.user = 'Enter your username.';
        else if (!/^sch\d{4}[a-z]{1,2}\d{4,6}$/i.test(A.user))
          E.user = 'Usernames look like ' + A_DEMO[A.role] + '.';
        if (!Object.keys(E).length) {
          A.forgotSent = true;
          A.err = {};
          return renderAuth();
        }
        break;
    }
    A.err = E;
    renderAuth();
  }
  function renderAuthBusy(ms, fn) {
    A.busy = true;
    renderAuth(true);
    setTimeout(function () {
      A.busy = false;
      fn();
    }, ms);
  }
  function aSubmit() {
    renderAuthBusy(700, function () {
      A.submitted = aToday();
      aSavePrincipal('pending');
      ago('pending');
    });
  }

  /* principal accounts: one demo account, plus registrations remembered in this browser */
  var A_DEMO_PHONE = '9876543210',
    A_MEM = {};
  function aPrincipals() {
    var o = {};
    o[A_DEMO_PHONE] = { status: 'verified' };
    try {
      Object.assign(o, JSON.parse(localStorage.getItem('bc-principals') || '{}'));
    } catch (_) {}
    return Object.assign(o, A_MEM);
  }
  function aSavePrincipal(status) {
    var rec = {
      status: status,
      name: A.name,
      loc: A.loc,
      school: A.school,
      newSchool: A.newSchool,
      submitted: A.submitted,
    };
    A_MEM[A.phone] = rec;
    try {
      var o = JSON.parse(localStorage.getItem('bc-principals') || '{}');
      o[A.phone] = rec;
      localStorage.setItem('bc-principals', JSON.stringify(o));
    } catch (_) {}
  }
  /* after OTP: verified principals open the dashboard, pending ones see their status, new numbers register */
  function aPrincipalLogin() {
    var rec = aPrincipals()[A.phone];
    A.otp = '';
    if (rec && rec.status === 'verified') {
      aEnter('principal');
      return;
    }
    if (rec) {
      ['name', 'loc', 'school', 'newSchool', 'submitted'].forEach(function (k) {
        A[k] = rec[k];
      });
      A.regPhone = A.phone;
      ago('pending');
      return;
    }
    if (A.regPhone !== A.phone) {
      A.regPhone = A.phone;
      A.name = A.dob = A.gender = A.sname = A.addr = A.pin = A.schq = A.submitted = '';
      A.school = A.newSchool = null;
      LK.forEach(function (k) {
        A.loc[k] = '';
      });
    }
    ago('p-details');
    toast('Number verified. Complete your registration');
  }

  function authClick(t) {
    var b;
    if ((b = t.closest('[data-ago]'))) {
      aCollect();
      ago(b.dataset.ago);
      return true;
    }
    if ((b = t.closest('[data-aback]'))) {
      aCollect();
      ago(b.dataset.aback);
      return true;
    }
    if ((b = t.closest('[data-arole]'))) {
      A.role = b.dataset.arole;
      A.user = '';
      ago(A.role === 'principal' ? 'p-phone' : 'login');
      return true;
    }
    if ((b = t.closest('[data-agender]'))) {
      aCollect();
      A.gender = b.dataset.agender;
      delete A.err.gender;
      renderAuth(true);
      return true;
    }
    if ((b = t.closest('[data-amgender]'))) {
      aCollect();
      var gk = 'mgender_' + A_ADD[A.scr].role;
      A[gk] = b.dataset.amgender;
      delete A.err[gk];
      renderAuth(true);
      return true;
    }
    if ((b = t.closest('[data-ashare]'))) {
      aShare(b.dataset.ashare);
      return true;
    }
    if ((b = t.closest('[data-acopy]'))) {
      var k = b.dataset.acopy;
      aCopy(A['cred_' + A_ADD[A.scr].role][k], (k === 'pw' ? 'Password' : 'Username') + ' copied');
      return true;
    }
    if ((b = t.closest('[data-aschool]'))) {
      A.school = schoolsFor()[+b.dataset.aschool];
      delete A.err.school;
      document.querySelectorAll('#schl .sch').forEach(function (x) {
        var on = x === b;
        x.classList.toggle('sel', on);
        x.setAttribute('aria-checked', on);
      });
      $('#schl').classList.remove('errc');
      var e = $('#e-school');
      if (e) e.remove();
      return true;
    }
    if ((b = t.closest('[data-aact]'))) {
      var a = b.dataset.aact;
      if (a === 'next') {
        aNext();
        return true;
      }
      if (a === 'enter') {
        aEnter('principal');
        return true;
      }
      if (a === 'another') {
        aResetAdd(A_ADD[A.scr].role);
        A.err = {};
        renderAuth();
        return true;
      }
      if (a === 'signout') {
        A.scr = 'welcome';
        ago('role');
        return true;
      }
      if (a.indexOf('back:') === 0) {
        ago(a.slice(5));
        return true;
      }
      if (a === 'resend') {
        A.rs = 30;
        A.otp = '';
        A.err = {};
        renderAuth();
        toast('New OTP sent to ' + aPhone(A.phone));
        return true;
      }
      if (a === 'pwtoggle') {
        var f = $('#f-pw'),
          show = f.type === 'password';
        f.type = show ? 'text' : 'password';
        b.setAttribute('aria-pressed', show);
        b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        b.innerHTML = ic(show ? 'eyeoff' : 'eye', 's');
        f.focus();
        return true;
      }
    }
    return false;
  }

  /* typing helpers: digits-only fields, OTP boxes, clearing errors, Enter to continue */
  function aClearErr(el) {
    if (!el) return;
    el.classList.remove('err');
    el.removeAttribute('aria-invalid');
    var fd = el.closest('.fd');
    if (fd) {
      var e = fd.querySelector('.ferr');
      if (e) e.remove();
    }
  }
  document.addEventListener('input', function (ev) {
    if (S.role) return;
    var t = ev.target;
    if (t.id === 'f-phone' || t.id === 'f-pin') t.value = t.value.replace(/\D/g, '');
    if (t.closest('.otp')) {
      var v = t.value.replace(/\D/g, '');
      if (v.length > 1) {
        aOtpFill(v);
        return;
      }
      t.value = v;
      if (v && t.nextElementSibling) t.nextElementSibling.focus();
      t.closest('.otp').classList.remove('err');
      var e = $('#e-otp');
      if (e) e.remove();
      aCollect();
      if (A.otp.length === 6 && /^\d{6}$/.test(A.otp)) aNext();
      return;
    }
    if (t.id === 'schq') {
      A.schq = t.value;
      var q = t.value.toLowerCase(),
        any = false;
      document.querySelectorAll('#schl .sch').forEach(function (r) {
        var hit = !q || r.textContent.toLowerCase().indexOf(q) > -1;
        r.hidden = !hit;
        any = any || hit;
      });
      $('#schn').hidden = any;
      $('#schn').textContent = 'No school matches “' + t.value + '”.';
      return;
    }
    if (A.err[t.dataset.k]) {
      delete A.err[t.dataset.k];
      aClearErr(t);
    }
    if (A.scr === 'login' && A.err.login) {
      delete A.err.login;
    }
  });
  function aOtpFill(v) {
    var o = document.querySelectorAll('.otp input');
    v = v.replace(/\D/g, '').slice(0, 6);
    o.forEach(function (x, i) {
      x.value = v[i] || '';
    });
    o[Math.min(v.length, 5)].focus();
    aCollect();
    if (v.length === 6) aNext();
  }
  document.addEventListener('paste', function (ev) {
    if (S.role) return;
    var t = ev.target;
    if (t.closest && t.closest('.otp')) {
      ev.preventDefault();
      aOtpFill((ev.clipboardData || window.clipboardData).getData('text'));
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (S.role) return;
    var t = ev.target;
    if (t.closest && t.closest('.otp')) {
      if (ev.key === 'Backspace' && !t.value && t.previousElementSibling) {
        t.previousElementSibling.focus();
        t.previousElementSibling.value = '';
        ev.preventDefault();
      }
      if (ev.key === 'ArrowLeft' && t.previousElementSibling) t.previousElementSibling.focus();
      if (ev.key === 'ArrowRight' && t.nextElementSibling) t.nextElementSibling.focus();
    }
    if (ev.key === 'Enter' && t.tagName === 'INPUT' && t.id !== 'schq' && !A.busy) {
      ev.preventDefault();
      aNext();
    }
  });
  document.addEventListener('change', function (ev) {
    if (S.role) return;
    var t = ev.target;
    if (t.dataset.aloc == null) return;
    var i = +t.dataset.aloc;
    A.loc[LK[i]] = t.value;
    for (var j = i + 1; j < LK.length; j++) A.loc[LK[j]] = '';
    delete A.err[LK[i]];
    renderAuth(true);
    var nx = $('#f-' + LK[i + 1]);
    if (nx && !nx.disabled && t.value) nx.focus();
  });
  setInterval(function () {
    if (S.role || A.scr !== 'p-otp' || A.rs <= 0) return;
    A.rs--;
    var e = $('#rs');
    if (e) e.innerHTML = rsHtml();
  }, 1000);
  window.addEventListener('popstate', function () {
    if (S.role) return;
    if (!aFromHash()) {
      A.scr = 'welcome';
    }
    renderAuth();
  });
  aFromHash();

  /* ============ interactions ============ */
  var tT;
  function toast(m) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = m;
    t.classList.add('show');
    clearTimeout(tT);
    tT = setTimeout(function () {
      t.classList.remove('show');
    }, 2000);
  }
  function sheet(h) {
    $('#sh').innerHTML = h;
    var b = $('#bk');
    b.hidden = false;
    requestAnimationFrame(function () {
      b.classList.add('show');
    });
  }
  function naSet(o) {
    var w = $('#na'),
      m = $('#main'),
      app = $('#app');
    if (!w) return;
    var d = $('#na-dim');
    if (!d) {
      d = document.createElement('div');
      d.id = 'na-dim';
      d.className = 'na-dim';
      app.appendChild(d);
    }
    if (o) {
      var mr = m.getBoundingClientRect(),
        br = w.getBoundingClientRect();
      m.scrollTo({ top: m.scrollTop + br.top - mr.top - 12, behavior: 'smooth' });
      var p = $('#na-pop'),
        bh = w.querySelector('.na-bar').offsetHeight;
      p.style.maxHeight = Math.max(160, m.clientHeight - bh - 40) + 'px';
    }
    w.classList.toggle('open', o);
    d.classList.toggle('show', o);
    m.style.overflowY = o ? 'hidden' : '';
    w.querySelector('.na-bar').setAttribute('aria-expanded', o);
  }
  function closeSheet() {
    var b = $('#bk');
    if (!b) return;
    b.classList.remove('show');
    setTimeout(function () {
      b.hidden = true;
    }, 220);
  }
  function go(g) {
    if (g.indexOf('tab:') === 0) {
      S.tab = g.slice(4);
      S.stack = [];
      if (S.tab === 'directory') S.dirMode = 'stu';
    } else if (g.indexOf('dir:') === 0) {
      S.dirMode = g.slice(4);
      D.q = '';
      S.stack.push('directory');
    } else {
      if (g === 'notifications') S.ntab = 'new';
      if (g === 'newgroup') gReset();
      if (g.indexOf('student:') === 0) S.stuTab = 'info';
      S.stack.push(g);
    }
    closeSheet();
    render();
  }
  function act(a) {
    if (a === 'back') {
      if (!S.stack.length) return go('tab:home');
      if (S.stack[S.stack.length - 1] === 'cred') CR = null;
      S.stack.pop();
      return render();
    }
    if (a === 'login') {
      S.role = S.pick;
      S.tab = 'home';
      S.stack = [];
      return render();
    }
    if (a.indexOf('toast:') === 0) {
      var p = a.slice(6).split('|');
      if (p[1] === 'back') {
        S.stack.pop();
        render();
      }
      closeSheet();
      return toast(p[0]);
    }
    if (a === 'close') return closeSheet();
    if (a.indexOf('clsStu:') === 0) {
      var cp1 = a.split(':');
      D.c = +cp1[1];
      D.s = cp1[2];
      D.q = '';
      S.dirMode = 'stu';
      closeSheet();
      S.stack.push('directory');
      return render();
    }
    if (a.indexOf('clsPerf:') === 0) {
      var cp2 = a.split(':');
      PF.c = +cp2[1];
      PF.s = cp2[2];
      PF.sb = 'All';
      PF.g = 'All';
      PF.band = 'All';
      closeSheet();
      S.stack.push('perf');
      return render();
    }
    if (a.indexOf('is:') === 0) return sheet(IS[+a.slice(3)]);
    if (a === 'na') return naSet(!$('#na').classList.contains('open'));
    if (a === 'addEv')
      return sheet(
        '<h2>Add event</h2><p class="sub">Shown on the school calendar.</p><input class="in" id="evt" placeholder="Event name"><input class="in" type="date" value="2026-12-01"><select class="in"><option>All students</option><option>Teachers</option><option>Selected classes</option></select><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="saveEv">Save event</button></div>',
      );
    if (a === 'saveEv') {
      var et = $('#evt');
      if (!et.value.trim()) {
        et.classList.add('err');
        return;
      }
      closeSheet();
      return toast('Event added: ' + et.value.trim());
    }
    if (a === 'editP')
      return sheet(
        '<h2>Edit name</h2><p class="sub">Shown to staff, students and parents across the app.</p><label class="lbl" for="pname">Full name</label><input class="in" id="pname" value="' +
          esc(ROLES.principal.person) +
          '" autocomplete="name"><div class="kv"><span>Registered mobile</span><b>+91 98220 41567</b></div><div class="kv"><span>Registered email</span><b>principal@vidyanjali.edu.in</b></div><p class="sub" style="margin-top:8px">The registered mobile and email are used for sign-in and can’t be changed here.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="saveP">Save</button></div>',
      );
    if (a === 'saveP') {
      var pn = $('#pname'),
        nv = pn.value.trim().replace(/\s+/g, ' ');
      if (nv.length < 3) {
        pn.classList.add('err');
        pn.focus();
        return toast('Enter the full name');
      }
      var pr = ROLES.principal,
        tt = (nv.match(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s/i) || [''])[0].trim(),
        w = nv.split(' ');
      pr.person = nv;
      pr.init = ini(nv);
      JROLES.principal.person = nv;
      pr.short = tt ? (/\.$/.test(tt) ? tt : tt + '.') + ' ' + w[w.length - 1] : w[0];
      GROUPS.forEach(function (g) {
        g.msgs.forEach(function (m) {
          if (m.me) m.by = nv;
        });
      });
      closeSheet();
      render(true);
      return toast('Name updated');
    }
    if (a.indexOf('gsend:') === 0) {
      var gi = $('#gmsg'),
        gt = gi.value.trim(),
        gg = gFind(a.slice(6));
      if (!gt) {
        gi.classList.add('err');
        gi.focus();
        return;
      }
      gg.msgs.push({
        by: ROLES.principal.person,
        me: 1,
        t: gt,
        w:
          'Today, ' +
          new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
      });
      render();
      var mm = $('#main');
      mm.scrollTop = mm.scrollHeight;
      $('#gmsg').focus();
      return toast('Sent to ' + (gCount(gg) - 1).toLocaleString('en-IN') + ' members');
    }
    if (a === 'gcreate') {
      var gn = $('#gname'),
        nm = G.n.trim();
      if (!nm) {
        gn.classList.add('err');
        gn.focus();
        return toast('Give the group a name');
      }
      if (
        GROUPS.some(function (g) {
          return g.n.toLowerCase() === nm.toLowerCase();
        })
      ) {
        gn.classList.add('err');
        gn.focus();
        return toast('A group with this name already exists');
      }
      var ks = Object.keys(G.sel);
      if (!ks.length) return toast('Select at least one member');
      var cnt = {},
        lb = {
          adm: ['admin', 'admins'],
          vp: ['vice principal', 'vice principals'],
          tch: ['teacher', 'teachers'],
          non: ['non-teaching staff', 'non-teaching staff'],
          stu: ['student', 'students'],
        };
      ks.forEach(function (k) {
        var r0 = k.split(':')[0];
        cnt[r0] = (cnt[r0] || 0) + 1;
      });
      var ng = {
        id: 'g' + Date.now(),
        n: nm,
        d: Object.keys(lb)
          .filter(function (k) {
            return cnt[k];
          })
          .map(function (k) {
            return cnt[k] + ' ' + lb[k][cnt[k] > 1 ? 1 : 0];
          })
          .join(', '),
        logo: G.img ? { img: G.img } : { i: G.logo },
        keys: ks,
        msgs: [],
      };
      GROUPS.push(ng);
      S.stack.pop();
      S.stack.push('group:' + ng.id);
      render();
      return toast('Group created with ' + (ks.length + 1) + ' members');
    }
    if (a.indexOf('rstA:') === 0) {
      var ri = +a.slice(5),
        rx = ADM[ri];
      return sheet(
        '<h2>Reset password for ' +
          esc(rx.n) +
          '?</h2><p class="sub">A new temporary password is generated. The current password stops working immediately, and ' +
          esc(rx.n.split(' ')[0]) +
          ' must set a new one at next sign-in. The old password is never shown.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="rstAY:' +
          ri +
          '">Reset password</button></div>',
      );
    }
    if (a.indexOf('rstAY:') === 0) {
      var rx2 = ADM[+a.slice(6)];
      rx2.pwAt =
        'today, ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      CR = {
        n: rx2.n,
        role: rx2.role,
        u: rx2.u,
        g: rx2.g,
        pw: aPassword(),
        r: rx2.role === 'Admin' ? 'admin' : 'vp',
        reset: 1,
      };
      closeSheet();
      S.stack.push('cred');
      return render();
    }
    if (a.indexOf('tglA:') === 0) {
      var ti2 = +a.slice(5),
        tx2 = ADM[ti2];
      if (tx2.st === 'Active' && !$('#bk.show'))
        return sheet(
          '<h2>Deactivate ' +
            esc(tx2.n) +
            '?</h2><p class="sub">They are signed out everywhere and can’t sign in until you reactivate the account.</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt dg" data-act="tglA:' +
            ti2 +
            '">Deactivate</button></div>',
        );
      tx2.st = tx2.st === 'Active' ? 'Deactivated' : 'Active';
      closeSheet();
      render(true);
      return toast(tx2.n + (tx2.st === 'Active' ? ' reactivated' : ' deactivated'));
    }
    if (a.indexOf('nagen:') === 0) {
      var nr = a.slice(6),
        nm2 = NA[nr],
        rl = nr === 'vp' ? 'Vice Principal' : 'Admin',
        ne = $('#naN');
      nm2.n = ne.value.trim();
      if (!nm2.n) {
        ne.classList.add('err');
        ne.focus();
        return toast('Enter the full name');
      }
      if (!nm2.g) return toast('Choose a gender');
      var un = admUser(rl);
      if (nr === 'vp') VP_SEQ++;
      else ADM_SEQ++;
      ADM.push({ n: nm2.n, role: rl, u: un, g: nm2.g, st: 'Active', last: 'Never signed in' });
      CR = { n: nm2.n, role: rl, u: un, g: nm2.g, pw: aPassword(), r: nr, add: nr };
      NA[nr] = { n: '', g: '' };
      S.stack[S.stack.length - 1] = 'cred';
      return render();
    }
    if (a === 'credDone') {
      CR = null;
      S.stack.pop();
      return render();
    }
    if (a === 'credMore') {
      var ar3 = CR && CR.add;
      CR = null;
      S.stack[S.stack.length - 1] = 'addacct:' + ar3;
      return render();
    }
    if (a === 'allP') {
      STUDENTS_8B.forEach(function (_, i) {
        S.att[i] = 'P';
      });
      return render(true);
    }
    if (a === 'submitAtt') {
      var ab = STUDENTS_8B.filter(function (_, i) {
          return S.att[i] === 'A';
        }),
        la = STUDENTS_8B.filter(function (_, i) {
          return S.att[i] === 'L';
        });
      return sheet(
        '<h2>Submit attendance for 8-B?</h2><p class="sub">You can edit it until 11:00 am.</p><div class="kv"><span>Absent</span><b class="bad">' +
          (ab.join(', ') || 'None') +
          '</b></div><div class="kv"><span>Late</span><b class="warn">' +
          (la.join(', ') || 'None') +
          '</b></div><div class="btns"><button class="bt ol" data-act="close">Keep editing</button><button class="bt" data-act="toast:Attendance submitted for 8-B">Submit</button></div>',
      );
    }
    if (a === 'checkin') {
      S.checkedIn = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
      render(true);
      return toast('Checked in');
    }
    if (a === 'publish') {
      var nt = $('#nt'),
        v = nt.value.trim();
      if (!v) {
        nt.classList.add('err');
        nt.focus();
        return toast('Write a title first');
      }
      NOTICES.unshift({ t: v, a: 'All', w: 'Just now', imp: $('.tg.on') ? 1 : 0 });
      S.stack.pop();
      render();
      return toast('Notice published');
    }
    if (a === 'readAll') {
      NOTIFS[S.role].forEach(function (n) {
        n.read = true;
      });
      render(true);
      return toast('All marked as read');
    }
    if (a === 'roles')
      return sheet(
        '<h2>Switch role</h2><p class="sub">For reviewing the prototype. Real accounts have one role per school.</p>' +
          Object.keys(ROLES)
            .map(function (k) {
              var r = ROLES[k];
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
    if (a.indexOf('role:') === 0) {
      closeSheet();
      S.role = a.slice(5);
      S.tab = 'home';
      S.stack = [];
      if (S.role === 'admin') {
        admMode(false);
        fsAfterLogin('admin');
      }
      return render();
    }
    if (a === 'signout') {
      S.role = null;
      S.stack = [];
      A.err = {};
      A.busy = false;
      A.scr = 'role';
      history.replaceState(null, '', '#role');
      return render();
    }
    if (a === 'dark') {
      var r = document.documentElement;
      r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
      applyScheme();
      try {
        localStorage.setItem('vps-theme', r.dataset.theme);
      } catch (_) {}
      return render(true);
    }
    if (a.indexOf('approve:') === 0) {
      var aid = a.slice(8),
        ait = APPROVALS.find(function (x) {
          return x.id === aid;
        });
      if (!ait || ait.status !== 'pending') return;
      return sheet(
        '<h2>' +
          (ait.tag === 'Leave'
            ? 'Are you sure you want to approve this leave?'
            : 'Are you sure you want to approve this request?') +
          '</h2><p class="sub">' +
          ait.type +
          ' · ' +
          ait.by +
          '<br>' +
          ait.scope +
          '</p><div class="btns"><button class="bt ol" data-act="close">Cancel</button><button class="bt" data-act="approveY:' +
          aid +
          '">Approve</button></div>',
      );
    }
    if (a.indexOf('approveY:') === 0 || a.indexOf('reject:') === 0) {
      var k = a.indexOf('approveY:') === 0 ? 'approve' : 'reject',
        id = a.slice(a.indexOf(':') + 1),
        it = APPROVALS.find(function (x) {
          return x.id === id;
        }),
        cEl = $('#apprC'),
        c = cEl ? cEl.value.trim() : '';
      if (!it) return closeSheet();
      if (it.status !== 'pending') {
        closeSheet();
        render(true);
        return toast('This request was already ' + it.status);
      }
      if (!canDecide(it)) {
        closeSheet();
        return toast('Only the Principal or Vice Principal can decide this request');
      }
      if (k === 'reject' && !c) {
        cEl.classList.add('err');
        cEl.placeholder = 'Add a comment so the requester knows why';
        cEl.focus();
        return;
      }
      if (it.chg) {
        var cr = chgDecide(it, k, c);
        if (cr.err) {
          closeSheet();
          return toast('Can’t approve: ' + cr.err + '. Reject it with this reason instead');
        }
        it = cr.it;
      }
      closeSheet();
      it.status = k === 'approve' ? 'approved' : 'rejected';
      it.decidedBy = ROLES[S.role].person;
      it.decidedRole = ROLES[S.role].name;
      it.decidedAt = nowAt();
      it.comment = c;
      if (it.fee && typeof FSST !== 'undefined') FSST[it.fee] = it.status;
      if (it.rec) it.rec.pend = it.status === 'approved' ? 0 : 'rej';
      if (S.stack.length && S.stack[S.stack.length - 1].indexOf('appr:') === 0) S.stack.pop();
      render(true);
      return toast((k === 'approve' ? 'Approved. ' : 'Rejected. ') + it.by + ' notified');
    }
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target,
      b;
    if ((b = t.closest('#bk'))) {
      if (t.id === 'bk') return closeSheet();
    }
    if ($('#na.open') && !t.closest('#na')) return naSet(false);
    if (!S.role && authClick(t)) return;
    if ((b = t.closest('[data-role]'))) {
      S.pick = b.dataset.role;
      return render();
    }
    if ((b = t.closest('[data-tab]'))) return go('tab:' + b.dataset.tab);
    if ((b = t.closest('[data-act]'))) return act(b.dataset.act);
    if ((b = t.closest('[data-go]'))) return go(b.dataset.go);
    if ((b = t.closest('[data-appr]'))) {
      S.apprFilter = b.dataset.appr;
      return render(true);
    }
    if ((b = t.closest('[data-dir]'))) {
      S.dirMode = b.dataset.dir;
      D.q = '';
      return render(true);
    }
    if ((b = t.closest('[data-sc]'))) {
      D.c = +b.dataset.sc;
      D.s = 'All';
      D.q = '';
      return render(true);
    }
    if ((b = t.closest('[data-ss]'))) {
      D.s = b.dataset.ss;
      return render(true);
    }
    if ((b = t.closest('[data-tsb]'))) {
      var tv = b.dataset.tsb;
      if (tv === '__all') D.sb = [];
      else {
        var tj = D.sb.indexOf(tv);
        if (tj > -1) D.sb.splice(tj, 1);
        else D.sb.push(tv);
      }
      return render(true);
    }
    if ((b = t.closest('[data-sp]'))) return go('student:' + b.dataset.sp);
    if ((b = t.closest('[data-tp]'))) return go('teacher:' + b.dataset.tp);
    if ((b = t.closest('[data-stab]'))) {
      S.stuTab = b.dataset.stab;
      return render(true);
    }
    if ((b = t.closest('[data-pfe]'))) {
      PF.e = +b.dataset.pfe;
      return render(true);
    }
    if ((b = t.closest('[data-pfc]'))) {
      PF.c = +b.dataset.pfc;
      PF.s = 'All';
      pfFix();
      return render(true);
    }
    if ((b = t.closest('[data-pfs]'))) {
      PF.s = b.dataset.pfs;
      pfFix();
      return render(true);
    }
    if ((b = t.closest('[data-pfsb]'))) {
      PF.sb = b.dataset.pfsb;
      return render(true);
    }
    if ((b = t.closest('[data-pfg]'))) {
      PF.g = b.dataset.pfg;
      return render(true);
    }
    if ((b = t.closest('[data-pfb]'))) {
      PF.band = b.dataset.pfb;
      return render(true);
    }
    if ((b = t.closest('[data-gm]'))) {
      var gk = b.dataset.gm;
      if (G.sel[gk]) delete G.sel[gk];
      else G.sel[gk] = 1;
      return gRefresh();
    }
    if ((b = t.closest('[data-gopen]'))) {
      var go2 = b.dataset.gopen;
      G.open[go2] = !G.open[go2];
      return gRefresh();
    }
    if ((b = t.closest('[data-gall]'))) {
      var ga = b.dataset.gall,
        RL = gRoles(),
        L =
          ga.indexOf('stu:') === 0
            ? RL[4][2].filter(function (m) {
                return m.c === +ga.slice(4);
              })
            : RL.find(function (x) {
                return x[0] === ga;
              })[2],
        all =
          L.length &&
          L.every(function (m) {
            return G.sel[m.k];
          });
      L.forEach(function (m) {
        if (all) delete G.sel[m.k];
        else G.sel[m.k] = 1;
      });
      return gRefresh();
    }
    if ((b = t.closest('[data-gclear]'))) {
      G.sel = {};
      return gRefresh();
    }
    if ((b = t.closest('[data-glogo]'))) {
      G.logo = +b.dataset.glogo;
      G.img = null;
      $('#glogos').innerHTML = gLogoGrid();
      return;
    }
    if ((b = t.closest('[data-nag]'))) {
      var nk = S.stack[S.stack.length - 1].split(':')[1],
        ne2 = $('#naN');
      if (ne2) NA[nk].n = ne2.value;
      NA[nk].g = b.dataset.nag;
      return render(true);
    }
    if ((b = t.closest('[data-pcopy]'))) {
      if (!CR || !CR.pw) return;
      return aCopy(
        b.dataset.pcopy === 'pw' ? CR.pw : CR.u,
        b.dataset.pcopy === 'pw' ? 'Password copied' : 'Username copied',
      );
    }
    if ((b = t.closest('[data-pshare]'))) return pShare(b.dataset.pshare);
    if ((b = t.closest('[data-og]'))) {
      D.open[b.dataset.og] = !D.open[b.dataset.og];
      return render(true);
    }
    if ((b = t.closest('[data-tt]'))) {
      S.ttDay = b.dataset.tt;
      return render(true);
    }
    if ((b = t.closest('[data-am]'))) {
      S.attMode = b.dataset.am;
      return render(true);
    }
    if ((b = t.closest('[data-tf]'))) {
      S.taskF = b.dataset.tf;
      return render(true);
    }
    if ((b = t.closest('[data-ntab]'))) {
      S.ntab = b.dataset.ntab;
      return render();
    }
    if ((b = t.closest('[data-nread]'))) {
      NOTIFS[S.role][+b.dataset.nread].read = true;
      return render(true);
    }
    if ((b = t.closest('[data-nf]'))) {
      S.noticeF = b.dataset.nf;
      return render(true);
    }
    if ((b = t.closest('[data-fee]'))) {
      S.seg.fee = b.dataset.fee;
      return render(true);
    }
    if ((b = t.closest('[data-sch]'))) {
      SCHN = b.dataset.sch;
      applyScheme();
      try {
        localStorage.setItem('vps-sch', SCHN);
      } catch (_) {}
      return render(true);
    }
    if ((b = t.closest('[data-noop]'))) {
      b.parentElement.querySelectorAll('[data-noop]').forEach(function (x) {
        x.classList.remove('on');
      });
      return b.classList.add('on');
    }
    if ((b = t.closest('[data-tg]'))) return b.classList.toggle('on');
    if ((b = t.closest('[data-tgc]'))) return b.classList.toggle('on');
    if ((b = t.closest('[data-cell]'))) {
      var i = +b.dataset.cell;
      S.att[i] = { P: 'A', A: 'L', L: 'P' }[S.att[i]];
      render(true);
      var c = document.querySelector('[data-cell="' + i + '"]');
      c.classList.add('pop');
      c.focus({ preventScroll: true });
      return;
    }
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset.mark != null) {
      var v = t.value.replace(/\D/g, '');
      t.value = v;
      S.mark[t.dataset.mark] = v;
      t.classList.toggle('err', v !== '' && +v > 50);
      t.title = +v > 50 ? 'Cannot be more than 50' : '';
    }
    if (t.id === 'reason') {
      $('#saveEdit').disabled = t.value.trim().length < 5;
    }
    if (t.id === 'nt') t.classList.remove('err');
    if (t.id === 'q' && $('#lst')) {
      D.q = t.value;
      $('#lst').innerHTML = { stu: dStu, tch: dTch, non: dNon }[S.dirMode]();
    }
    if (t.id === 'apprC') t.classList.remove('err');
    if (t.id === 'gname') {
      G.n = t.value;
      t.classList.remove('err');
    }
    if (t.id === 'gq') {
      G.q = t.value;
      gRefresh();
    }
    if (t.id === 'naN') {
      t.classList.remove('err');
      var nk2 = S.stack[S.stack.length - 1].split(':')[1];
      if (NA[nk2]) NA[nk2].n = t.value;
    }
    if (t.id === 'gmsg' || t.id === 'pname') t.classList.remove('err');
  });
  document.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (!S.role || ev.key !== 'Enter') return;
    if (t.id === 'gmsg') {
      ev.preventDefault();
      act('gsend:' + t.dataset.g);
    } else if (t.id === 'pname') {
      ev.preventDefault();
      act('saveP');
    }
  });
  /* fill the group-member counter once the create-group page is on screen */
  /* ---- one render for the whole app: Principal, VP and sign-in are drawn here, Admin / Teacher / Staff by the first script ---- */
  var __last = S.role,
    __jR = window.render;
  window.render = function (k) {
    var mine = !S.role || S.role === 'principal' || S.role === 'vp';
    if (!mine) {
      __last = S.role;
      return __jR(k);
    }
    if (!S.role && __last) {
      if (!aFromHash()) A.scr = 'role';
    }
    __last = S.role;
    if (S.role && ['pending', 'approved', 'rejected'].indexOf(S.apprFilter) < 0)
      S.apprFilter = 'pending';
    v2render(k);
    if ($('#gcount')) gRefresh();
    if ($('#msgs') && S.stack.length && S.stack[S.stack.length - 1].indexOf('group:') === 0 && !k) {
      var m = $('#main');
      m.scrollTop = m.scrollHeight;
    }
    try {
      sessionStorage.setItem(
        NAV_K,
        JSON.stringify(S.role ? { role: S.role, tab: S.tab, stack: S.stack, seg: S.seg } : null),
      );
    } catch (_) {}
  };
  __unpatchEL();
  render();
})();
