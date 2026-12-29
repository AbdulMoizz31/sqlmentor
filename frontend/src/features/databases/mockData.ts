// Sample data until the backend exists. Delete this file when the page uses src/api.
export const campusRowCounts: Record<string, number> = { departments: 4, students: 12, courses: 6, enrollments: 20 };

export const studentRows: [number, string, number, number][] = [
  [1, 'Ayesha Khan', 1, 5],
  [2, 'Bilal Ahmed', 1, 5],
  [3, 'Hira Malik', 2, 3],
  [4, 'Usman Tariq', 1, 7],
  [5, 'Zainab Raza', 3, 3],
  [6, 'Hamza Iqbal', 4, 1],
  [7, 'Maryam Shah', 2, 5],
  [8, 'Saad Farooq', 4, 3],
  [9, 'Noor Fatima', 3, 1],
  [10, 'Ali Hassan', 1, 1],
  [11, 'Sana Javed', 2, 1],
  [12, 'Omar Sheikh', 4, 5],
];

export interface DiagramTable {
  name: string;
  x: number;
  y: number;
  columns: { name: string; key?: 'PK' | 'FK' }[];
}

export const campusDiagram: DiagramTable[] = [
  { name: 'departments', x: 36, y: 168, columns: [{ name: 'dept_id', key: 'PK' }, { name: 'name' }, { name: 'building' }] },
  { name: 'students', x: 332, y: 23, columns: [{ name: 'student_id', key: 'PK' }, { name: 'name' }, { name: 'dept_id', key: 'FK' }, { name: 'semester' }] },
  { name: 'enrollments', x: 628, y: 157, columns: [{ name: 'enrollment_id', key: 'PK' }, { name: 'student_id', key: 'FK' }, { name: 'course_id', key: 'FK' }, { name: 'grade_points' }] },
  { name: 'courses', x: 332, y: 291, columns: [{ name: 'course_id', key: 'PK' }, { name: 'title' }, { name: 'dept_id', key: 'FK' }, { name: 'credits' }] },
];

export const campusLinks = [
  { path: 'M244 192H288V88H332', labels: [{ text: 'one', x: 252, y: 184 }, { text: 'many', x: 294, y: 80 }] },
  { path: 'M244 252H288V356H332', labels: [{ text: 'one', x: 252, y: 272 }, { text: 'many', x: 294, y: 376 }] },
  { path: 'M540 88H584V192H628', labels: [{ text: 'one', x: 548, y: 80 }, { text: 'many', x: 590, y: 184 }] },
  { path: 'M540 356H584V252H628', labels: [{ text: 'one', x: 548, y: 376 }, { text: 'many', x: 590, y: 272 }] },
];
