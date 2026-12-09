/**
 * A journey's steps share state and run in order: after the first failure the rest are skipped,
 * so the report names the step that broke, not its consequences.
 */
export function journey(name: string, body: (step: typeof it) => void) {
  describe(name, () => {
    let broken = false;
    const step = ((title: string, fn: () => Promise<void> | void) =>
      it(title, async (ctx) => {
        if (broken) ctx.skip();
        try {
          await fn();
        } catch (e) {
          broken = true;
          throw e;
        }
      })) as typeof it;
    body(step);
  });
}
