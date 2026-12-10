import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { isLive, myHomework, type HomeworkItem } from '@/core/api/live';
import { mockAssignments, type MockAssignment } from '@/mock/assignments';
import { useSubmissions, type Submission } from './submissions';

/** "2026-12-10" as that day on this phone. */
function day(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y!, m! - 1, d);
}

/**
 * The student's assignments. With the school's server: their class's work, where the teacher ticks
 * what is done (and may give marks). Without it: the sample list, submitted from the app.
 */
export function useAssignments(today: Date) {
  const sample = useSubmissions((s) => s.submissions);
  const [items, setItems] = useState<HomeworkItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (!isLive) return;
    setFailed(false);
    myHomework().then(setItems, () => setFailed(true));
  }, []);
  useFocusEffect(load);

  return useMemo(() => {
    if (!isLive) {
      return {
        live: false,
        loading: false,
        failed: false,
        retry: load,
        assignments: mockAssignments(today),
        submissions: sample,
        marks: {} as Record<string, number>,
      };
    }
    const assignments: MockAssignment[] = (items ?? []).map((h) => ({
      id: h.id,
      subject: h.subjectName,
      chapter: h.title,
      title: h.title,
      description: h.details ?? '',
      assignedOn: day(h.assignedOn),
      dueOn: day(h.dueDate),
      totalMarks: h.maxMarks,
    }));
    const submissions: Record<string, Submission> = {};
    const marks: Record<string, number> = {};
    for (const h of items ?? []) {
      if (h.doneOn) {
        submissions[h.id] = {
          assignmentId: h.id,
          answer: '',
          driveLink: '',
          submittedOn: day(h.doneOn),
        };
      }
      if (h.marks != null) marks[h.id] = h.marks;
    }
    return {
      live: true,
      loading: items === null && !failed,
      failed: items === null && failed,
      retry: load,
      assignments,
      submissions,
      marks,
    };
  }, [items, failed, load, sample, today]);
}
