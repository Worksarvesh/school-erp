// Platform web app: Super Admin and School Verifier review principal verification requests.
// Every value from the API goes into the page as text (h() never parses HTML): principals type
// these names and addresses.

const app = document.getElementById('app');
const who = document.getElementById('who');
const PAGE = 20;
const TABS = ['pending', 'approved', 'rejected'];
const KEY = 'platform-session';

let session = load();
let flash = null; // { kind: 'ok' | 'error', text } shown once on the next list
const cursors = []; // cursors of the pages before the current one (Previous)
let cursor = null;

function load() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}
function save(s) {
  session = s;
  if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
  else sessionStorage.removeItem(KEY);
}

/** h('p', { class: 'x', onclick }, 'text', child, ...): builds elements; strings become text. */
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
function show(...nodes) {
  app.replaceChildren(...nodes.filter(Boolean));
}

class ApiError extends Error {
  constructor(status, body) {
    const e = (body && body.error) || {};
    super((e.details && e.details[0]) || e.message || 'Something went wrong. Try again.');
    this.status = status;
    this.code = e.code;
  }
}

async function call(method, path, body, retried) {
  const headers = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (session) headers.authorization = `Bearer ${session.accessToken}`;
  let res;
  try {
    res = await fetch(`/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { error: { message: 'The server can’t be reached. Try again.' } });
  }
  if (res.status === 401 && session && !retried && path !== '/auth/refresh') {
    if (await refresh()) return call(method, path, body, true);
    signOut('Your session has ended. Sign in again.');
    throw new ApiError(401, { error: { message: 'Your session has ended. Sign in again.' } });
  }
  if (res.status === 204) return null;
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null; // not JSON (e.g. a proxy error page)
  }
  if (!res.ok) throw new ApiError(res.status, json);
  return json;
}

async function refresh() {
  try {
    const t = await call('POST', '/auth/refresh', { refreshToken: session.refreshToken }, true);
    save({ ...session, accessToken: t.accessToken, refreshToken: t.refreshToken });
    return true;
  } catch {
    return false;
  }
}

function signOut(message) {
  if (session) call('POST', '/auth/logout', undefined, true).catch(() => {});
  save(null);
  who.replaceChildren();
  flash = message ? { kind: 'error', text: message } : null;
  // Changing the hash re-renders through hashchange; on #/sign-in already, render here.
  if (location.hash !== '#/sign-in') location.hash = '#/sign-in';
  else route();
}

// ---------------------------------------------------------------------------------------------
// Sign-in

function signInScreen() {
  const error = h('p', { class: 'error', role: 'alert' });
  if (flash) {
    error.textContent = flash.text;
    flash = null;
  }
  const button = h('button', { class: 'primary', type: 'submit' }, 'Sign in');
  const form = h(
    'form',
    {
      class: 'card narrow',
      onsubmit: async (ev) => {
        ev.preventDefault();
        error.textContent = '';
        button.disabled = true;
        const data = new FormData(form);
        try {
          const t = await call('POST', '/auth/login', {
            identifier: String(data.get('identifier')).trim(),
            password: String(data.get('password')),
          });
          save({ accessToken: t.accessToken, refreshToken: t.refreshToken });
          try {
            const me = await call('GET', '/platform/me');
            save({ ...session, role: me.role });
          } catch (e) {
            if (e.status !== 403) throw e;
            signOut(
              'Not authorised. Only Company Super Admins and School Verifiers can sign in here.',
            );
            return;
          }
          location.hash = '#/requests/pending';
        } catch (e) {
          error.textContent = e.message;
        } finally {
          button.disabled = false;
        }
      },
    },
    h('h1', null, 'Platform sign in'),
    h('p', { class: 'sub' }, 'Company Super Admin and School Verifier only.'),
    h('label', { for: 'identifier' }, 'Email or phone'),
    h('input', { id: 'identifier', name: 'identifier', required: true, autocomplete: 'username' }),
    h('label', { for: 'password' }, 'Password'),
    h('input', {
      id: 'password',
      name: 'password',
      type: 'password',
      required: true,
      autocomplete: 'current-password',
    }),
    error,
    button,
  );
  show(form);
  form.querySelector('input').focus();
}

function header() {
  const role = session.role === 'super_admin' ? 'Company Super Admin' : 'School Verifier';
  who.replaceChildren(
    h('span', null, role),
    h('button', { type: 'button', onclick: () => signOut() }, 'Sign out'),
  );
}

// ---------------------------------------------------------------------------------------------
// What a request names, in one line each

function kind(r) {
  if (r.udiseCode) return 'UDISE school';
  if (r.proposedName) return 'New listing';
  return 'Platform school';
}
function schoolOf(r) {
  if (r.udiseCode) {
    const s = r.udiseSnapshot || {};
    return { name: s.name || `UDISE ${r.udiseCode}`, place: join([s.village, s.district]) };
  }
  if (r.proposedName) return { name: r.proposedName, place: r.proposedAddress };
  return { name: r.school ? r.school.name : '—', place: r.school ? r.school.city : '' };
}
function join(parts) {
  return parts.filter(Boolean).join(', ');
}
function date(iso) {
  return iso
    ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
}

// ---------------------------------------------------------------------------------------------
// Requests list

async function listScreen(status) {
  header();
  const tabs = h(
    'nav',
    { class: 'tabs', 'aria-label': 'Status' },
    TABS.map((t) =>
      h(
        'a',
        {
          href: `#/requests/${t}`,
          'aria-current': t === status ? 'page' : null,
          onclick: () => {
            cursors.length = 0;
            cursor = null;
          },
        },
        t[0].toUpperCase() + t.slice(1),
      ),
    ),
  );
  const note = flash ? h('div', { class: `msg ${flash.kind}`, role: 'status' }, flash.text) : null;
  flash = null;
  show(h('h1', null, 'Principal verification requests'), note, tabs, h('p', null, 'Loading…'));

  let page;
  try {
    const q = `status=${status}&order=newest&limit=${PAGE}${cursor ? `&cursor=${cursor}` : ''}`;
    page = await call('GET', `/platform/school-verification-requests?${q}`);
  } catch (e) {
    show(
      h('h1', null, 'Principal verification requests'),
      tabs,
      h('p', { class: 'msg error' }, e.message),
    );
    return;
  }

  const open = (r) => (location.hash = `#/request/${r.id}`);
  const rows = page.items.map((r) => {
    const s = schoolOf(r);
    return h(
      'tr',
      {
        tabindex: 0,
        onclick: () => open(r),
        onkeydown: (ev) => ev.key === 'Enter' && open(r),
      },
      h('td', null, r.principalName, h('div', { class: 'sub' }, r.principal?.fullName || '')),
      h('td', null, r.principal?.phone || '—'),
      h('td', null, s.name, h('div', { class: 'sub' }, s.place || '')),
      h('td', null, h('span', { class: 'tag' }, kind(r))),
      h('td', null, date(r.submittedAt)),
    );
  });
  const table = page.items.length
    ? h(
        'table',
        null,
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            ['Principal', 'Phone', 'School', 'Type', 'Submitted'].map((c) =>
              h('th', { scope: 'col' }, c),
            ),
          ),
        ),
        h('tbody', null, rows),
      )
    : h('p', { class: 'card' }, `No ${status} requests.`);
  const pager = h(
    'div',
    { class: 'pager' },
    h(
      'button',
      {
        type: 'button',
        disabled: cursors.length === 0,
        onclick: () => {
          cursor = cursors.pop() ?? null;
          listScreen(status);
        },
      },
      '← Newer',
    ),
    h(
      'button',
      {
        type: 'button',
        disabled: !page.nextCursor,
        onclick: () => {
          cursors.push(cursor);
          cursor = page.nextCursor;
          listScreen(status);
        },
      },
      'Older →',
    ),
  );
  show(h('h1', null, 'Principal verification requests'), note, tabs, table, pager);
}

// ---------------------------------------------------------------------------------------------
// Request detail

function facts(pairs) {
  return h(
    'dl',
    null,
    pairs
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [h('dt', null, k), h('dd', null, v === null || v === '' ? '—' : v)]),
  );
}

async function detailScreen(id) {
  header();
  const back = h('a', { href: '#/requests/pending' }, '← Back to requests');
  show(back, h('p', null, 'Loading…'));
  let r;
  try {
    r = await call('GET', `/platform/school-verification-requests/${encodeURIComponent(id)}`);
  } catch (e) {
    show(back, h('p', { class: 'msg error' }, e.status === 404 ? 'Request not found.' : e.message));
    return;
  }
  back.setAttribute('href', `#/requests/${r.status}`);

  const principal = h(
    'section',
    { class: 'card' },
    h('h2', null, 'Principal'),
    facts([
      ['Name given', r.principalName],
      ['Account name', r.principal?.fullName],
      ['Phone', r.principal?.phone],
      ['Submitted', date(r.submittedAt)],
      ['Status', r.status],
      ['Decided', r.decidedAt ? date(r.decidedAt) : undefined],
      ['Reason', r.decisionReason ?? undefined],
      ['Resubmission of', r.previousRequestId ?? undefined],
    ]),
  );

  let school;
  if (r.udiseCode) {
    const d = r.directory;
    const s = r.udiseSnapshot || {};
    const classes =
      d && (d.classFrom || d.classTo) ? `${d.classFrom ?? '?'} to ${d.classTo ?? '?'}` : null;
    school = h(
      'section',
      { class: 'card' },
      h('h2', null, 'School (UDISE directory)'),
      d
        ? null
        : h(
            'p',
            { class: 'msg warn' },
            'This UDISE code is no longer in the directory. Showing what the principal picked.',
          ),
      facts([
        ['Name', d ? d.name : s.name],
        ['Village / locality', d ? d.village : s.village],
        ['Block', d ? d.block : undefined],
        ['District', d ? d.district : s.district],
        ['State', d ? d.state : s.state],
        ['PIN', d ? d.pincode : s.pincode],
        ['UDISE code', r.udiseCode],
        ['Management', d ? d.management : undefined],
        ['Board', d ? d.board : undefined],
        ['Classes', d ? classes : undefined],
        ['On the platform as', r.school ? `${r.school.name} (${r.school.code})` : undefined],
      ]),
    );
  } else if (r.proposedName) {
    school = h(
      'section',
      { class: 'card' },
      h('h2', null, 'School (new listing, typed by the principal)'),
      facts([
        ['Proposed name', r.proposedName],
        ['Proposed address', r.proposedAddress],
        ['Proposed PIN', r.proposedPinCode],
      ]),
    );
  } else {
    school = h(
      'section',
      { class: 'card' },
      h('h2', null, 'School (already on the platform)'),
      facts([
        ['Name', r.school?.name],
        ['Code', r.school?.code],
        ['City', r.school?.city],
      ]),
    );
  }

  const c = r.conflicts || { schoolHasPrincipal: false, otherPendingRequests: [] };
  const conflicts =
    c.schoolHasPrincipal || c.otherPendingRequests.length
      ? h(
          'section',
          { class: 'msg warn', role: 'note' },
          h('h2', null, 'Conflicts'),
          c.schoolHasPrincipal
            ? h(
                'p',
                null,
                'This school already has a verified principal. Approving will be refused.',
              )
            : null,
          c.otherPendingRequests.length
            ? h(
                'div',
                null,
                h('p', null, 'Other pending requests for the same school:'),
                h(
                  'ul',
                  null,
                  c.otherPendingRequests.map((o) =>
                    h(
                      'li',
                      null,
                      h('a', { href: `#/request/${o.id}` }, o.principalName),
                      ` · submitted ${date(o.submittedAt)}`,
                    ),
                  ),
                ),
              )
            : null,
        )
      : null;

  const actions =
    r.status === 'pending'
      ? h(
          'div',
          { class: 'actions' },
          h(
            'button',
            { class: 'approve', type: 'button', onclick: () => approveDialog(r) },
            'Approve',
          ),
          h(
            'button',
            { class: 'reject', type: 'button', onclick: () => rejectDialog(r) },
            'Reject',
          ),
        )
      : null;

  show(
    back,
    h('h1', null, `Request from ${r.principalName}`),
    conflicts,
    principal,
    school,
    actions,
  );
}

function dialog(title, body, confirmLabel, confirmClass, onConfirm) {
  const error = h('p', { class: 'error', role: 'alert' });
  const ok = h('button', { class: confirmClass, type: 'submit' }, confirmLabel);
  const d = h(
    'dialog',
    { 'aria-label': title },
    h(
      'form',
      {
        method: 'dialog',
        onsubmit: async (ev) => {
          ev.preventDefault();
          error.textContent = '';
          ok.disabled = true;
          try {
            await onConfirm(d);
            d.close();
          } catch (e) {
            error.textContent = e.message;
          } finally {
            ok.disabled = false;
          }
        },
      },
      h('h2', null, title),
      body,
      error,
      h(
        'div',
        { class: 'actions' },
        h('button', { type: 'button', onclick: () => d.close() }, 'Cancel'),
        ok,
      ),
    ),
  );
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

function approveDialog(r) {
  const s = schoolOf(r);
  dialog(
    'Approve this request?',
    h(
      'p',
      null,
      `${r.principalName} becomes the principal of ${s.name}${s.place ? `, ${s.place}` : ''}. ` +
        'The school is created or activated now.',
    ),
    'Approve',
    'approve',
    async () => {
      await call('POST', `/platform/school-verification-requests/${r.id}/approve`);
      flash = { kind: 'ok', text: `Approved: ${r.principalName} · ${s.name}` };
      location.hash = '#/requests/pending';
    },
  );
}

function rejectDialog(r) {
  const reason = h('textarea', {
    id: 'reason',
    rows: 4,
    minlength: 10,
    maxlength: 1000,
    required: true,
  });
  dialog(
    'Reject this request?',
    h(
      'div',
      null,
      h('label', { for: 'reason' }, 'Reason (shown to the principal, at least 10 characters)'),
      reason,
    ),
    'Reject',
    'reject',
    async () => {
      const text = reason.value.trim();
      if (text.length < 10) throw new Error('Write a reason of at least 10 characters.');
      await call('POST', `/platform/school-verification-requests/${r.id}/reject`, { reason: text });
      flash = { kind: 'ok', text: `Rejected: ${r.principalName} · ${schoolOf(r).name}` };
      location.hash = '#/requests/pending';
    },
  );
}

// ---------------------------------------------------------------------------------------------
// Routing: #/sign-in, #/requests/<status>, #/request/<id>

function route() {
  const hash = location.hash.replace(/^#/, '');
  if (!session) return signInScreen();
  const detail = /^\/request\/([0-9a-fA-F-]{36})$/.exec(hash);
  if (detail) return detailScreen(detail[1]);
  const list = /^\/requests\/(pending|approved|rejected)$/.exec(hash);
  if (list) return listScreen(list[1]);
  location.hash = '#/requests/pending';
}

window.addEventListener('hashchange', () => {
  if (!/^#\/requests\//.test(location.hash)) {
    cursors.length = 0;
    cursor = null;
  }
  route();
});
route();
