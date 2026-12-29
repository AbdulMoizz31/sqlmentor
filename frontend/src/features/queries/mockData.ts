// Sample data until the backend exists. Delete this file when the page uses src/api.
export const savedQueries = [
  { name: 'Average grade by department', saved: 'Today', example: 'average-grade' },
  { name: 'Courses each student takes', saved: 'Yesterday', example: 'courses-per-student' },
  { name: 'Every student with their courses', saved: 'Yesterday', example: 'student-courses' },
];

export const history = [
  { run: 'Today, 10:42', sql: 'SELECT d.name, COUNT(*) AS graded, ...', result: '3 rows', ok: true, time: '4 ms', example: 'average-grade' },
  { run: 'Today, 10:31', sql: 'SELECT name COUNT(*) FROM students ...', result: 'Syntax error', ok: false, time: 'None', example: 'students-per-department' },
  { run: 'Today, 10:20', sql: 'SELECT COUNT(*) FROM enrollments a, ...', result: 'Stopped', ok: false, time: '5 s', example: 'too-long' },
  { run: 'Yesterday, 16:05', sql: 'SELECT s.name, (SELECT COUNT(*) ...', result: '12 rows', ok: true, time: '3 ms', example: 'courses-per-student' },
  { run: 'Yesterday, 15:48', sql: 'UPDATE students SET semester = ...', result: '4 rows changed', ok: true, time: '5 ms', example: 'move-cs-students' },
  { run: 'Yesterday, 15:30', sql: 'SELECT s.name, c.title FROM ...', result: '20 rows', ok: true, time: '3 ms', example: 'student-courses' },
];
