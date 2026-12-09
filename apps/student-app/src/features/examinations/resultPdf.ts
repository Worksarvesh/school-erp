import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { TFunction } from 'i18next';
import type { MockExamResult } from '@/mock/exams';
import { mockStudent } from '@/mock/student';

/** Who the report card is for. */
export interface ResultStudent {
  fullName: string;
  rollNumber: number | string;
  className: string;
  section: string;
}

const esc = (s: string | number) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

/** Printable report card for one exam result. */
export function resultHtml(
  result: MockExamResult,
  totals: { max: number; obtained: number; percent: number },
  t: TFunction<'exams'>,
  student: ResultStudent = mockStudent,
): string {
  const p = (
    key:
      | 'name'
      | 'rollNo'
      | 'class'
      | 'totalScore'
      | 'status'
      | 'grade'
      | 'subject'
      | 'maxMarks'
      | 'obtained',
  ) => esc(t(`result.pdf.${key}`));
  const rows = result.subjects
    .map(
      (s) =>
        `<tr><td>${esc(s.subject)}</td><td>${esc(s.maxMarks)}</td><td><b>${esc(s.obtained)}</b></td><td>${esc(s.grade)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t('result.pdf.title', { title: result.title }))}</title>
<style>
body{font-family:Helvetica,Arial,sans-serif;color:#111827;margin:32px}
h1{color:#5016A8;margin:0 0 4px;font-size:24px}
.muted{color:#6B7280;font-size:13px}
.info{display:flex;gap:24px;margin:16px 0;font-size:13px}
.box{border:1px solid #E4DAFB;border-radius:10px;padding:14px;margin:16px 0;display:flex;gap:32px}
.box b{display:block;font-size:22px;color:#3B0F8C}
table{width:100%;border-collapse:collapse;font-size:13px}
th{background:#7C3AED;color:#fff;text-align:left;padding:8px}
td{padding:8px;border-bottom:1px solid #F3F4F6}
tfoot td{background:#F5F3FF;font-weight:bold}
</style></head><body>
<h1>${esc(result.title)}</h1>
<div class="muted">${esc(t('result.pdf.academicYear', { year: result.academicYear }))}</div>
<div class="info"><span>${p('name')} <b>${esc(student.fullName)}</b></span><span>${p('rollNo')} <b>${esc(student.rollNumber)}</b></span></div>
<div class="info"><span>${p('class')} <b>${esc(student.className)} - ${esc(student.section)}</b></span></div>
<div class="box">
<div><span class="muted">${p('totalScore')}</span><b>${esc(totals.percent)}%</b></div>
<div><span class="muted">${p('status')}</span><b>${esc(result.passed ? t('result.pass') : t('result.fail'))}</b></div>
<div><span class="muted">${p('grade')}</span><b>${esc(result.overallGrade)}</b></div>
</div>
<table><thead><tr><th>${p('subject')}</th><th>${p('maxMarks')}</th><th>${p('obtained')}</th><th>${p('grade')}</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot><tr><td>${esc(t('result.total'))}</td><td>${esc(totals.max)}</td><td>${esc(totals.obtained)}</td><td>${esc(totals.percent)}%</td></tr></tfoot>
</table></body></html>`;
}

/**
 * Saves the result as a PDF. On phones it creates the file and opens the share sheet (Save to
 * Files, Drive, WhatsApp...). On web it opens the browser print dialog, where "Save as PDF" saves it.
 */
export async function downloadResultPdf(html: string, title: string): Promise<void> {
  if (Platform.OS === 'web') {
    // expo-print on web prints the whole app page, so print the report from a hidden iframe.
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
    document.body.appendChild(frame);
    const win = frame.contentWindow;
    if (!win) throw new Error('Print frame unavailable');
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
    setTimeout(() => frame.remove(), 1000);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: title,
  });
}
