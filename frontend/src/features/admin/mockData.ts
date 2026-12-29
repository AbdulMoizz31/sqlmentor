// Sample data until the backend exists. Delete this file when the page uses src/api.
import type { Level } from '@/types';

export const TOPICS = ['SELECT and WHERE', 'JOIN', 'GROUP BY', 'Subqueries'];
export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

export interface Exercise {
  id: string;
  title: string;
  level: Level;
  topic: string;
  rightAnswers: string;
  status: 'Published' | 'Draft';
}

export const exercises: Exercise[] = [
  { id: 'students-with-no-courses', title: 'Students with no courses', level: 'Intermediate', topic: 'JOIN', rightAnswers: '64%', status: 'Published' },
  { id: 'graded-departments', title: 'Departments with 3 or more graded results', level: 'Intermediate', topic: 'GROUP BY', rightAnswers: '71%', status: 'Published' },
  { id: 'above-average', title: 'Students above the overall average', level: 'Intermediate', topic: 'Subqueries', rightAnswers: '48%', status: 'Published' },
  { id: 'highest-grade', title: 'Highest grade in each course', level: 'Advanced', topic: 'Subqueries', rightAnswers: '39%', status: 'Published' },
  { id: 'student-departments', title: 'Each student with their department', level: 'Beginner', topic: 'JOIN', rightAnswers: '86%', status: 'Published' },
  { id: 'rank-students', title: 'Rank students by average grade', level: 'Advanced', topic: 'Subqueries', rightAnswers: 'None yet', status: 'Draft' },
];

export const sampleDetails = {
  id: 'students-with-no-courses',
  task: 'List the names of all students who have not enrolled in any course. Sort them A to Z.',
  hints: [
    'What does JOIN do with a student who has no matching enrollment?',
    'JOIN drops that student before WHERE ever runs. You need a join that keeps them.',
    'One kind of join keeps every row from the first table and fills the gaps with NULL.',
  ],
  answer: `SELECT s.name
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.student_id
WHERE e.enrollment_id IS NULL
ORDER BY s.name;`,
  rows: [['Ali Hassan'], ['Sana Javed']],
};
