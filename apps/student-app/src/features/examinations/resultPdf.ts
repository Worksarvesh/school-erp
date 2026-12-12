import { File, Paths } from 'expo-file-system';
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
  schoolName: string;
}

const esc = (s: string | number) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

type PdfKey =
  | 'name'
  | 'rollNo'
  | 'class'
  | 'totalScore'
  | 'status'
  | 'grade'
  | 'subject'
  | 'maxMarks'
  | 'obtained'
  | 'reportCard'
  | 'srNo'
  | 'percentage'
  | 'remarks';

/**
 * Printable report card for one exam result: the school's name in the header, the student's
 * details, the marks in a bordered table (subject, maximum, obtained, grade, with a total row),
 * the overall result and the school's remark.
 */
export function resultHtml(
  result: MockExamResult,
  totals: { max: number; obtained: number; percent: number },
  t: TFunction<'exams'>,
  student: ResultStudent = mockStudent,
): string {
  const p = (key: PdfKey) => esc(t(`result.pdf.${key}`));
  const rows = result.subjects
    .map(
      (s, i) =>
        `<tr><td class="c">${i + 1}</td><td>${esc(s.subject)}</td><td class="c">${esc(s.maxMarks)}</td><td class="c"><b>${esc(s.obtained)}</b></td><td class="c">${esc(s.grade)}</td></tr>`,
    )
    .join('');
  const passed = result.passed;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t('result.pdf.title', { title: result.title }))}</title>
<style>
@page{size:A4;margin:12mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Helvetica,Arial,sans-serif;color:#111827;margin:0;font-size:13px}
.page{border:2px solid #4B18AA;padding:22px 26px}
.head{text-align:center;border-bottom:3px double #4B18AA;padding-bottom:14px}
.school{margin:0;color:#3B0F8C;font-size:26px;letter-spacing:.5px;text-transform:uppercase}
.doc{display:inline-block;margin-top:10px;padding:5px 22px;background:#4B18AA;color:#fff;font-size:14px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;border-radius:4px}
.exam{margin:10px 0 2px;font-size:17px;font-weight:bold}
.muted{color:#6B7280;font-size:12px}
table{width:100%;border-collapse:collapse}
.info{margin:18px 0}
.info td{border:1px solid #9CA3AF;padding:8px 10px;width:25%}
.info .k{background:#F3EEFD;color:#3B0F8C;font-weight:bold}
.marks th{background:#4B18AA;color:#fff;border:1px solid #4B18AA;padding:9px 10px;font-size:12px;text-transform:uppercase;letter-spacing:.4px}
.marks td{border:1px solid #9CA3AF;padding:9px 10px}
.marks tbody tr:nth-child(even) td{background:#FAF8FF}
.marks tfoot td{background:#F3EEFD;font-weight:bold;border-top:2px solid #4B18AA}
.c{text-align:center}
.sum{margin:18px 0 12px}
.sum td{border:1px solid #9CA3AF;padding:10px;text-align:center;width:33.33%}
.sum .lbl{display:block;color:#6B7280;font-size:11px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px}
.sum .val{font-size:20px;font-weight:bold;color:#3B0F8C}
.pass{color:#15803D!important}
.fail{color:#DC2626!important}
.remark{border:1px solid #9CA3AF;padding:9px 10px}
</style></head><body><div class="page">
<div class="head">
<h1 class="school">${esc(student.schoolName)}</h1>
<div class="doc">${p('reportCard')}</div>
<div class="exam">${esc(result.title)}</div>
<div class="muted">${esc(t('result.pdf.academicYear', { year: result.academicYear }))}</div>
</div>
<table class="info">
<tr><td class="k">${p('name')}</td><td>${esc(student.fullName)}</td><td class="k">${p('rollNo')}</td><td>${esc(student.rollNumber)}</td></tr>
<tr><td class="k">${p('class')}</td><td colspan="3">${esc(student.className)} - ${esc(student.section)}</td></tr>
</table>
<table class="marks">
<thead><tr><th style="width:9%">${p('srNo')}</th><th style="text-align:left">${p('subject')}</th><th style="width:20%">${p('maxMarks')}</th><th style="width:20%">${p('obtained')}</th><th style="width:14%">${p('grade')}</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot><tr><td></td><td>${esc(t('result.total'))}</td><td class="c">${esc(totals.max)}</td><td class="c">${esc(totals.obtained)}</td><td class="c">${esc(result.overallGrade)}</td></tr></tfoot>
</table>
<table class="sum"><tr>
<td><span class="lbl">${p('percentage')}</span><span class="val">${esc(totals.percent)}%</span></td>
<td><span class="lbl">${p('grade')}</span><span class="val">${esc(result.overallGrade)}</span></td>
<td><span class="lbl">${p('status')}</span><span class="val ${passed ? 'pass' : 'fail'}">${esc(passed ? t('result.pass') : t('result.fail'))}</span></td>
</tr></table>
<div class="remark"><b>${p('remarks')}:</b> ${esc(result.remark)}</div></div></body></html>`;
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
  try {
    // The share sheet on some phones cannot read the print folder, so share a copy made in the
    // app's own cache folder.
    const copy = new File(Paths.cache, `report-card-${Date.now()}.pdf`);
    new File(uri).copy(copy);
    await Sharing.shareAsync(copy.uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: title,
    });
  } catch {
    // Sharing is not possible here: open the phone's print screen, which can also save a PDF.
    await Print.printAsync({ html });
  }
}
