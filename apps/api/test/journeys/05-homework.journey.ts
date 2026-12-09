/**
 * Journey 5: the Mathematics teacher of 8A gives homework; the class's students see it (8B does
 * not); the teacher ticks one student done; that student sees it done.
 */
import { buildWorld, day, ok, type World } from './support/world.js';
import { journey } from './support/step.js';

let w: World;
beforeAll(async () => {
  w = await buildWorld();
});
afterAll(() => w.close());

type Mine = { items: { id: string; title: string; done: boolean | null }[] };

journey('5 homework: assign -> student sees -> done', (step) => {
  let homeworkId: string;

  step('the teacher’s targets come from the timetable', async () => {
    const t = await ok<{ items: { sectionId: string; subjectId: string }[] }>(
      w.as('t1').get('/homework/targets'),
      200,
    );
    expect(t.items).toEqual([
      expect.objectContaining({ sectionId: w.ids.s8A, subjectId: w.ids.math }),
    ]);
  });

  step('the teacher assigns homework to 8A Mathematics', async () => {
    homeworkId = (
      await ok<{ id: string }>(
        w.as('t1').post('/homework', {
          sectionId: w.ids.s8A,
          subjectId: w.ids.math,
          title: 'Exercise 7',
          dueDate: day(2),
          details: 'Questions 1-10',
          maxMarks: 10,
        }),
        201,
      )
    ).id;
    await ok(
      w
        .as('t2')
        .post('/homework', {
          sectionId: w.ids.s8A,
          subjectId: w.ids.math,
          title: 'x',
          dueDate: day(2),
        }),
      403,
    );
  });

  step('students of 8A see it, not done yet; 8B does not', async () => {
    for (const s of ['s1', 's2']) {
      const mine = await ok<Mine>(w.as(s).get('/homework/mine'), 200);
      expect(mine.items).toEqual([
        expect.objectContaining({ id: homeworkId, title: 'Exercise 7' }),
      ]);
      expect(mine.items[0]!.done).toBeFalsy();
    }
    expect((await ok<Mine>(w.as('s3').get('/homework/mine'), 200)).items).toEqual([]);
  });

  step('the teacher ticks student 1 done', async () => {
    await ok(
      w.as('t1').put(`/homework/${homeworkId}/records`, {
        records: [{ studentId: w.ids.student.s1, done: true, marks: 9 }],
      }),
      200,
    );
  });

  step('student 1 sees it done with marks; student 2 still not done', async () => {
    const s1 = await ok<Mine>(w.as('s1').get('/homework/mine'), 200);
    expect(s1.items[0]).toMatchObject({ done: true, marks: 9 });
    const s2 = await ok<Mine>(w.as('s2').get('/homework/mine'), 200);
    expect(s2.items[0]!.done).toBeFalsy();
  });

  step('a student cannot read the class list or record work', async () => {
    await ok(w.as('s1').get('/homework'), 403);
    await ok(w.as('s1').put(`/homework/${homeworkId}/records`, { records: [] }), 403);
  });
});
