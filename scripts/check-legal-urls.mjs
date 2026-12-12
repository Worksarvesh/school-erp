// Release check (docs/play-store/AUDIT.md finding 20): the privacy policy, terms and account
// deletion pages must answer 200 at the address both apps link to. Run before every store upload:
//   node scripts/check-legal-urls.mjs            (default site)
//   $env:LEGAL_URL='https://example.com'; node scripts/check-legal-urls.mjs
// The Student App reads the same address from EXPO_PUBLIC_LEGAL_URL, staff-web from LEGAL_URL.
const base = (
  process.env.LEGAL_URL ||
  process.env.EXPO_PUBLIC_LEGAL_URL ||
  'https://school-erp-student-web.onrender.com'
).replace(/\/$/, '');
const pages = ['privacy-policy.html', 'terms.html', 'delete-account.html'];

let failed = 0;
for (const page of pages) {
  const url = `${base}/${page}`;
  try {
    // Render's free plan can take about a minute to wake up.
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(90_000) });
    const text = res.status === 200 ? await res.text() : '';
    // The site rewrites unknown paths to the app's index.html: insist on the page itself.
    const ok = res.status === 200 && text.includes('Schoolzza') && !text.includes('id="root"');
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${res.status} ${url}`);
    if (!ok) failed++;
  } catch (e) {
    console.log(`FAIL ${url} (${e.message})`);
    failed++;
  }
}
process.exitCode = failed ? 1 : 0;
