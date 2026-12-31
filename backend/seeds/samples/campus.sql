-- The campus sample from the SRS: 4 departments, 12 students, 6 courses, 20 enrollments.
-- The acceptance tests depend on these exact rows.
CREATE TABLE departments (
  dept_id  INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  building TEXT NOT NULL
);

CREATE TABLE students (
  student_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  dept_id    INTEGER NOT NULL REFERENCES departments(dept_id),
  semester   INTEGER NOT NULL
);

CREATE TABLE courses (
  course_id INTEGER PRIMARY KEY,
  title     TEXT NOT NULL,
  dept_id   INTEGER NOT NULL REFERENCES departments(dept_id),
  credits   INTEGER NOT NULL
);

CREATE TABLE enrollments (
  enrollment_id INTEGER PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES students(student_id),
  course_id     INTEGER NOT NULL REFERENCES courses(course_id),
  grade_points  REAL
);

INSERT INTO departments VALUES
  (1, 'Computer Science', 'Block A'),
  (2, 'Mathematics', 'Block B'),
  (3, 'Physics', 'Block B'),
  (4, 'Business', 'Block C');

INSERT INTO students VALUES
  (1, 'Ayesha Khan', 1, 5),
  (2, 'Bilal Ahmed', 1, 5),
  (3, 'Hira Malik', 2, 3),
  (4, 'Usman Tariq', 1, 7),
  (5, 'Zainab Raza', 3, 3),
  (6, 'Hamza Iqbal', 4, 1),
  (7, 'Maryam Shah', 2, 5),
  (8, 'Saad Farooq', 4, 3),
  (9, 'Noor Fatima', 3, 1),
  (10, 'Ali Hassan', 1, 1),
  (11, 'Sana Javed', 2, 1),
  (12, 'Omar Sheikh', 4, 5);

INSERT INTO courses VALUES
  (1, 'Databases', 1, 4),
  (2, 'Operating Systems', 1, 4),
  (3, 'Linear Algebra', 2, 3),
  (4, 'Statistics', 2, 3),
  (5, 'Mechanics', 3, 4),
  (6, 'Marketing', 4, 3);

INSERT INTO enrollments VALUES
  (1, 1, 1, 4.0),
  (2, 1, 2, 3.7),
  (3, 1, 3, 3.3),
  (4, 2, 1, 3.3),
  (5, 2, 2, 3.0),
  (6, 2, 4, NULL),
  (7, 3, 3, 4.0),
  (8, 3, 4, 3.7),
  (9, 4, 1, 3.7),
  (10, 4, 2, 2.7),
  (11, 5, 5, 3.3),
  (12, 6, 6, 3.3),
  (13, 6, 4, NULL),
  (14, 7, 3, 3.7),
  (15, 7, 4, 3.3),
  (16, 8, 6, 3.0),
  (17, 8, 1, 2.7),
  (18, 9, 5, 3.0),
  (19, 12, 6, 2.7),
  (20, 12, 4, NULL);
