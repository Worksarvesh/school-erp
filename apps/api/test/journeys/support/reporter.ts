import { writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Reporter, TestModule } from 'vitest/node';

/** Prints one PASS/FAIL line per journey (first failing step and file:line) and writes last-run.md. */
export default class JourneyReporter implements Reporter {
  onTestRunEnd(modules: ReadonlyArray<TestModule>) {
    const rows = [...modules]
      .sort((a, b) => a.moduleId.localeCompare(b.moduleId))
      .map((m) => {
        const file = basename(m.moduleId);
        const tests = [...m.children.allTests()];
        const passed = tests.filter((t) => t.result().state === 'passed').length;
        const failed = tests.find((t) => t.result().state === 'failed');
        const moduleError = m.errors()[0];
        if (!failed && !moduleError && passed === tests.length && tests.length > 0)
          return `| ${file} | PASS | ${passed}/${tests.length} | | | |`;
        const err = failed?.result().errors?.[0] ?? moduleError;
        const frame = err?.stacks?.find((s) => s.file.endsWith('.journey.ts')) ?? err?.stacks?.[0];
        const where = frame
          ? `${basename(frame.file)}:${frame.line}`
          : failed?.location
            ? `${file}:${failed.location.line}`
            : file;
        const message = (err?.message ?? 'no tests ran')
          .split('\n')[0]!
          .slice(0, 160)
          .replace(/\|/g, '/');
        const failures = tests.filter((t) => t.result().state === 'failed');
        // A step named "... (depends on Track A)" marks behaviour another track delivers.
        const pending = [
          ...new Set(failures.map((t) => /\(([^)]*)\)$/.exec(t.name)?.[1]).filter(Boolean)),
        ].join('; ');
        return `| ${file} | FAIL | ${passed}/${tests.length} | ${failed?.name ?? '(setup)'} @ ${where} | ${pending} | ${message} |`;
      });
    const table = [
      '| Journey | Result | Steps passed | First failing step | Failing steps marked | Error |',
      '| --- | --- | --- | --- | --- | --- |',
      ...rows,
    ].join('\n');
    const out = `# Journeys, last run ${new Date().toISOString()}\n\n${table}\n`;
    writeFileSync(join(import.meta.dirname, '..', 'last-run.md'), out);
    process.stdout.write(`\n${out}\n`);
  }
}
