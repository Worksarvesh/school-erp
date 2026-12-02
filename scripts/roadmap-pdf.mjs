// Builds docs/ROADMAP.pdf from docs/ROADMAP.md with headless Edge or Chrome. No dependencies.
// Run from the repo root:  node scripts/roadmap-pdf.mjs   (optional: input.md output.pdf)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const input = resolve(process.argv[2] ?? 'docs/ROADMAP.md');
const output = resolve(process.argv[3] ?? input.replace(/\.md$/i, '.pdf'));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

function toHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
      i++;
      continue;
    }
    if (line.trim().startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      out.push(
        `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>` +
          rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('') +
          '</tbody></table>',
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]))
        items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      out.push(`<ul>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`);
      continue;
    }
    if (line.startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      out.push(`<pre>${esc(code.join('\n'))}</pre>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||```|\s*[-*]\s)/.test(lines[i]))
      para.push(lines[i++]);
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

const css = `
@page{size:A4;margin:16mm 14mm}
body{font-family:"Segoe UI",system-ui,sans-serif;color:#1B2430;font-size:10.5pt;line-height:1.45}
h1{font-size:20pt;color:#1F3A5F;border-bottom:3px solid #9A6A1C;padding-bottom:6px;margin:0 0 10px}
h2{font-size:13.5pt;color:#1F3A5F;margin:18px 0 6px;break-after:avoid}
h3{font-size:11.5pt;margin:12px 0 4px}
p{margin:6px 0}
table{width:100%;border-collapse:collapse;margin:6px 0 10px;font-size:9.5pt;break-inside:auto}
tr{break-inside:avoid}
th{background:#1F3A5F;color:#fff;text-align:left;padding:5px 7px;font-weight:600}
td{border-bottom:1px solid #E4E0D8;padding:5px 7px;vertical-align:top}
tbody tr:nth-child(even) td{background:#F7F5F0}
code{font-family:Consolas,monospace;font-size:9pt;background:#F0EDE6;padding:1px 4px;border-radius:3px}
pre{background:#F0EDE6;padding:8px;border-radius:4px;font-size:9pt}
a{color:#1E6B6B}`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>School ERP Roadmap</title><style>${css}</style></head><body>${toHtml(readFileSync(input, 'utf8'))}</body></html>`;

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browser = process.env.CHROME_PATH ?? browsers.find((b) => existsSync(b));
if (!browser) {
  console.error('No Edge or Chrome found. Set CHROME_PATH to a Chromium-based browser.');
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'roadmap-pdf-'));
try {
  const page = join(dir, 'roadmap.html');
  writeFileSync(page, html);
  execFileSync(
    browser,
    [
      '--headless',
      '--disable-gpu',
      '--no-pdf-header-footer',
      `--user-data-dir=${join(dir, 'profile')}`,
      `--print-to-pdf=${output}`,
      pathToFileURL(page).href,
    ],
    { stdio: 'ignore', timeout: 60_000 },
  );
  console.log(`Wrote ${output}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
