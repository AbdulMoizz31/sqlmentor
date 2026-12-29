// Sample data until the backend exists. Delete this file when the page uses src/api.
// Each example is one Figma screen. The mock-up can only "run" these exact queries.
import type { TutorContent } from '@/features/tutor';

export type Outcome =
  | { kind: 'rows'; summary: string; columns: { name: string; numeric?: boolean }[]; rows: (string | number)[][] }
  | { kind: 'failed'; title: string; message: string }
  | { kind: 'changed'; title: string; text: string }
  | { kind: 'waiting'; ahead: number }
  | { kind: 'plans'; title: string; now: string; indexed: string };

export interface Example {
  id: string;
  name: string;
  sql: string;
  errorLine?: number;
  outcome: Outcome;
  tutor: TutorContent;
}

const averageSql = (groupBy: string) => `SELECT d.name, COUNT(*) AS graded,
       ROUND(AVG(e.grade_points), 2) AS avg_gp
FROM enrollments e
JOIN students s ON s.student_id = e.student_id
JOIN departments d ON d.dept_id = s.dept_id
WHERE e.grade_points IS NOT NULL
GROUP BY ${groupBy}
HAVING COUNT(*) >= 3
ORDER BY avg_gp DESC;`;

const averageOutcome: Outcome = {
  kind: 'rows',
  summary: '3 rows in 4 ms',
  columns: [{ name: 'name' }, { name: 'graded', numeric: true }, { name: 'avg_gp', numeric: true }],
  rows: [
    ['Mathematics', 4, '3.67'],
    ['Computer Science', 7, '3.39'],
    ['Business', 4, '2.92'],
  ],
};

const STUDENTS_PER_DEPARTMENT_FIXED = `SELECT dept_id, COUNT(*) AS students
FROM students
GROUP BY dept_id;`;

const studentCoursesSql = (column: string) => `SELECT s.name, c.title
FROM enrollments e
JOIN students s ON s.student_id = e.student_id
JOIN courses c ON c.course_id = e.${column};`;

export const examples: Example[] = [
  {
    id: 'average-grade',
    name: 'Average grade by department',
    sql: averageSql('d.name'),
    outcome: averageOutcome,
    tutor: {
      askExample: 'Why HAVING and not WHERE?',
      steps: [
        { clause: 'from', title: 'FROM + JOIN', rows: '20 rows', text: 'Match each enrollment to its student, then to that student’s department.', lines: [3, 4, 5] },
        { clause: 'where', title: 'WHERE', rows: '17 rows', text: 'Drop the 3 enrollments with no grade yet.', lines: [6] },
        { clause: 'group', title: 'GROUP BY', rows: '4 groups', text: 'Put rows with the same department name in one pile.', lines: [7] },
        { clause: 'having', title: 'HAVING', rows: '3 groups', text: 'Drop piles with fewer than 3 rows. Physics had 2.', lines: [8] },
        { clause: 'select', title: 'SELECT', rows: '3 rows', text: 'Turn each pile into one row: name, count and average.', lines: [1, 2] },
        { clause: 'order', title: 'ORDER BY', rows: '3 rows', text: 'Sort by average, highest first.', lines: [9] },
      ],
      improve: {
        title: 'Group by the ID, not the name',
        before: ['If two departments ever share a name, grouping by name merges them into one row. The ID is always unique.'],
        change: { before: 'GROUP BY d.name', after: 'GROUP BY d.dept_id, d.name' },
        action: { label: 'Use this version', sql: averageSql('d.dept_id, d.name') },
      },
      plan: [
        { step: 'SCAN e', text: 'Reads all 20 enrollments. Fine for a table this small.' },
        { step: 'SEARCH s USING INTEGER PRIMARY KEY (rowid=?)', text: 'Jumps straight to each student by ID.' },
        { step: 'SEARCH d USING INTEGER PRIMARY KEY (rowid=?)', text: 'Does the same for each department.' },
        { step: 'USE TEMP B-TREE FOR GROUP BY', text: 'Sorts rows by department so each group sits together.' },
        { step: 'USE TEMP B-TREE FOR ORDER BY', text: 'Sorts the final rows by average.' },
      ],
    },
  },
  {
    id: 'average-grade-by-id',
    name: 'Average grade by department',
    sql: averageSql('d.dept_id, d.name'),
    outcome: averageOutcome,
    tutor: {
      askExample: 'Why HAVING and not WHERE?',
      explain: { title: 'Same rows, safer grouping', before: ['Each pile is now one department ID, so two departments with the same name stay apart.'] },
    },
  },
  {
    id: 'students-per-department',
    name: 'Students in each department',
    sql: 'SELECT name COUNT(*)\nFROM students\nGROUP BY dept_id;',
    errorLine: 1,
    outcome: { kind: 'failed', title: 'This query did not run', message: 'near "(": syntax error' },
    tutor: {
      askExample: 'What is an alias?',
      explain: {
        title: 'Add a comma after name',
        before: ['Columns in SELECT need commas between them. Without one, SQLite read COUNT as a new label for name, then hit a bracket it did not expect.'],
        code: 'SELECT dept_id, COUNT(*) AS students',
        after: ['Use dept_id here too. You are grouping by it, so each row can only show one department, not one name.'],
        action: { label: 'Use this fix', sql: STUDENTS_PER_DEPARTMENT_FIXED },
      },
    },
  },
  {
    id: 'students-per-department-fixed',
    name: 'Students in each department',
    sql: STUDENTS_PER_DEPARTMENT_FIXED,
    outcome: {
      kind: 'rows',
      summary: '4 rows in 2 ms',
      columns: [{ name: 'dept_id', numeric: true }, { name: 'students', numeric: true }],
      rows: [[1, 4], [2, 3], [3, 2], [4, 3]],
    },
    tutor: {
      askExample: 'What is an alias?',
      explain: { title: 'One row for each department', before: ['GROUP BY puts students with the same dept_id in one pile, then COUNT(*) counts each pile.'] },
    },
  },
  {
    id: 'student-courses-wrong',
    name: 'Every student with their courses',
    sql: studentCoursesSql('student_id'),
    errorLine: 4,
    outcome: {
      kind: 'rows',
      summary: '13 rows in 3 ms, first 5 shown',
      columns: [{ name: 'name' }, { name: 'title' }],
      rows: [
        ['Ayesha Khan', 'Databases'],
        ['Ayesha Khan', 'Databases'],
        ['Ayesha Khan', 'Databases'],
        ['Bilal Ahmed', 'Operating Systems'],
        ['Bilal Ahmed', 'Operating Systems'],
      ],
    },
    tutor: {
      askExample: 'How do I pick join columns?',
      explain: {
        title: 'It ran, but the rows are wrong',
        before: ['Line 4 matches a course ID to a student ID. Both are numbers, so SQLite does not complain. Student 1 gets course 1 every time.'],
        code: 'JOIN courses c ON c.course_id = e.course_id;',
        after: ['The clue is in the results: Ayesha appears three times with the same course. The fixed query returns 20 rows, one per enrollment.'],
        action: { label: 'Use this fix', sql: studentCoursesSql('course_id') },
      },
    },
  },
  {
    id: 'student-courses',
    name: 'Every student with their courses',
    sql: studentCoursesSql('course_id'),
    outcome: { kind: 'waiting', ahead: 2 },
    tutor: {
      askExample: 'What is a semaphore?',
      explain: {
        title: 'Why am I waiting?',
        before: [
          'Only a few queries run at once, so one busy class cannot slow the server for everyone. A semaphore counts the free slots.',
          'You can keep editing. The version you submitted is the one that runs.',
        ],
      },
    },
  },
  {
    id: 'courses-per-student',
    name: 'Courses each student takes',
    sql: `SELECT s.name,
  (SELECT COUNT(*) FROM enrollments e
   WHERE e.student_id = s.student_id) AS courses
FROM students s;`,
    outcome: {
      kind: 'plans',
      title: '12 rows in 3 ms',
      now: 'SCAN s\nCORRELATED SCALAR SUBQUERY 1\n  SCAN e',
      indexed: 'SCAN s\nCORRELATED SCALAR SUBQUERY 1\n  SEARCH e USING COVERING INDEX idx_enroll_student (student_id=?)',
    },
    tutor: {
      askExample: 'When should I add an index?',
      explain: {
        title: 'An index would save repeated reading',
        before: ['The inner query runs once per student. Each time, SCAN e reads all 20 enrollments: 12 students, 240 rows read.'],
        code: 'CREATE INDEX idx_enroll_student\nON enrollments(student_id);',
        after: ['With the index, SQLite jumps to each student’s enrollments. You will not feel it with 20 rows. With 20,000 you would.'],
        action: { label: 'Try with the index' },
      },
    },
  },
  {
    id: 'move-cs-students',
    name: 'Move CS students up a semester',
    sql: 'UPDATE students\nSET semester = semester + 1\nWHERE dept_id = 1;',
    outcome: { kind: 'changed', title: '4 rows changed', text: 'Only your copy of campus was changed.' },
    tutor: {
      askExample: 'What if I forget WHERE?',
      explain: {
        title: 'You moved 4 students up a semester',
        before: [
          'WHERE limits the update to dept_id 1, Computer Science. Without that line, all 12 students would have moved.',
          'Before an UPDATE or DELETE, run a SELECT with the same WHERE to see which rows it will touch.',
        ],
      },
    },
  },
  {
    id: 'too-long',
    name: 'Untitled query',
    sql: `SELECT COUNT(*)
FROM enrollments a, enrollments b, enrollments c,
     enrollments d, enrollments e, enrollments f,
     enrollments g, enrollments h;`,
    outcome: { kind: 'failed', title: 'Stopped after 5 seconds', message: 'The query took longer than the time limit.' },
    tutor: {
      askExample: 'What is a cross join?',
      explain: {
        title: 'This makes 25.6 billion rows',
        before: [
          'Tables listed with commas and no join condition are all multiplied together. Eight copies of a 20-row table is 20 to the power of 8.',
          'Join only the tables you need, and give each one an ON condition.',
        ],
      },
    },
  },
];

export const campusTables = [
  { name: 'departments', columns: ['dept_id PK', 'name', 'building'] },
  { name: 'students', columns: ['student_id PK', 'name', 'dept_id FK', 'semester'] },
  { name: 'courses', columns: ['course_id PK', 'title', 'dept_id FK', 'credits'] },
  { name: 'enrollments', columns: ['enrollment_id PK', 'student_id FK', 'course_id FK', 'grade_points'] },
];
