// Sample data until the backend exists. Delete this file when the page uses src/api.
import type { BadgeVariant } from '@/components';

export const recentQueries: { name: string; example: string; result: string; variant: BadgeVariant; run: string }[] = [
  { name: 'Average grade by department', example: 'average-grade', result: '3 rows', variant: 'success', run: 'Today, 10:42' },
  { name: 'Students in each department', example: 'students-per-department', result: 'Syntax error', variant: 'danger', run: 'Today, 10:31' },
  { name: 'Courses each student takes', example: 'courses-per-student', result: '12 rows', variant: 'success', run: 'Yesterday' },
  { name: 'Move CS students up a semester', example: 'move-cs-students', result: '4 rows changed', variant: 'success', run: 'Yesterday' },
];
