// Sample data until the backend exists. Delete this file when the page uses src/api.
// The backend must check answers. Never send a correct answer to a student's browser.
import type { Level } from '@/types';

export type ChallengeStatus = 'Solved' | 'In progress' | 'Not started';

export interface Challenge {
  id: string;
  title: string;
  level: Level;
  topic: string;
  status: ChallengeStatus;
}

export const TOPICS = ['SELECT and WHERE', 'JOIN', 'GROUP BY', 'Subqueries'];
export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

const challenge = (title: string, level: Level, topic: string, status: ChallengeStatus): Challenge => ({
  id: title.toLowerCase().replace(/\W+/g, '-'),
  title,
  level,
  topic,
  status,
});

export const challenges: Challenge[] = [
  challenge('List all physics students', 'Beginner', 'SELECT and WHERE', 'Solved'),
  challenge('Courses worth 4 credits', 'Beginner', 'SELECT and WHERE', 'Solved'),
  challenge('Students in each department', 'Beginner', 'GROUP BY', 'Not started'),
  challenge('Each student with their department', 'Beginner', 'JOIN', 'Solved'),
  challenge('Students with no courses', 'Intermediate', 'JOIN', 'In progress'),
  challenge('Departments with 3 or more graded results', 'Intermediate', 'GROUP BY', 'Not started'),
  challenge('Students above the overall average', 'Intermediate', 'Subqueries', 'Not started'),
  challenge('Highest grade in each course', 'Advanced', 'Subqueries', 'Not started'),
  challenge('Students who take every course in their department', 'Advanced', 'Subqueries', 'Not started'),
];

const attempt = (join: string) => `SELECT s.name
FROM students s
${join} enrollments e ON e.student_id = s.student_id
WHERE e.enrollment_id IS NULL
ORDER BY s.name;`;

export const noCoursesChallenge = {
  id: 'students-with-no-courses',
  task: 'List the names of all students who have not enrolled in any course. Sort them A to Z.',
  tables: [
    { name: 'students', columns: 'student_id, name, dept_id, semester' },
    { name: 'enrollments', columns: 'enrollment_id, student_id, course_id, grade_points' },
  ],
  hints: [
    'What does JOIN do with a student who has no matching enrollment?',
    'JOIN drops that student before WHERE ever runs. You need a join that keeps them.',
    'One kind of join keeps every row from the first table and fills the gaps with NULL.',
  ],
  firstTry: attempt('JOIN'),
  solvedBy: attempt('LEFT JOIN'),
  rows: [['Ali Hassan'], ['Sana Javed']],
};
