"""Starter challenges. `wrong` is a believable mistake, used for sample attempts."""

from dataclasses import dataclass


@dataclass(frozen=True)
class SeedExercise:
    title: str
    level: str
    topic: str
    task: str
    answer: str
    wrong: str
    hints: tuple[str, str, str]
    sample: str = "campus"
    ordered: bool = False
    status: str = "published"


EXERCISES = [
    SeedExercise(
        "List all physics students",
        "Beginner",
        "SELECT and WHERE",
        "List the names of all students in Physics. Its dept_id is 3.",
        "SELECT name\nFROM students\nWHERE dept_id = 3;",
        "SELECT name\nFROM students;",
        (
            "Which table holds the names of students?",
            "WHERE keeps only the rows that pass a test.",
            "Compare dept_id with 3.",
        ),
    ),
    SeedExercise(
        "Courses worth 4 credits",
        "Beginner",
        "SELECT and WHERE",
        "List the titles of all courses worth exactly 4 credits.",
        "SELECT title\nFROM courses\nWHERE credits = 4;",
        "SELECT title\nFROM courses\nWHERE credits > 4;",
        (
            "You only need one table.",
            "Which column says how many credits a course is worth?",
            "The task says exactly 4, not more than 4.",
        ),
    ),
    SeedExercise(
        "Students in each department",
        "Beginner",
        "GROUP BY",
        "Show each dept_id and the number of students in it.",
        "SELECT dept_id, COUNT(*) AS students\nFROM students\nGROUP BY dept_id;",
        "SELECT dept_id, COUNT(*) AS students\nFROM students;",
        (
            "You need one row for each department.",
            "GROUP BY puts rows with the same value in one pile.",
            "COUNT(*) counts the rows in each pile.",
        ),
    ),
    SeedExercise(
        "Each student with their department",
        "Beginner",
        "JOIN",
        "Show the name of each student and the name of their department.",
        "SELECT s.name, d.name AS department\nFROM students s\n"
        "JOIN departments d ON d.dept_id = s.dept_id;",
        "SELECT s.name, d.name AS department\nFROM students s\n"
        "JOIN departments d ON d.dept_id = s.student_id;",
        (
            "The two names are in different tables.",
            "Which column appears in both tables?",
            "Match dept_id in one table to dept_id in the other.",
        ),
    ),
    SeedExercise(
        "Students with no courses",
        "Intermediate",
        "JOIN",
        "List the names of all students who have not enrolled in any course. Sort them A to Z.",
        "SELECT s.name\nFROM students s\nLEFT JOIN enrollments e ON e.student_id = s.student_id\n"
        "WHERE e.enrollment_id IS NULL\nORDER BY s.name;",
        "SELECT s.name\nFROM students s\nJOIN enrollments e ON e.student_id = s.student_id\n"
        "WHERE e.enrollment_id IS NULL\nORDER BY s.name;",
        (
            "What does JOIN do with a student who has no matching enrollment?",
            "JOIN drops that student before WHERE ever runs. You need a join that keeps them.",
            "One kind of join keeps every row from the first table and fills the gaps with NULL.",
        ),
        ordered=True,
    ),
    SeedExercise(
        "Departments with 3 or more graded results",
        "Intermediate",
        "GROUP BY",
        "Show each department name and its number of graded enrollments. "
        "Keep only departments with 3 or more.",
        "SELECT d.name, COUNT(*) AS graded\nFROM enrollments e\n"
        "JOIN students s ON s.student_id = e.student_id\n"
        "JOIN departments d ON d.dept_id = s.dept_id\nWHERE e.grade_points IS NOT NULL\n"
        "GROUP BY d.dept_id, d.name\nHAVING COUNT(*) >= 3;",
        "SELECT d.name, COUNT(*) AS graded\nFROM enrollments e\n"
        "JOIN students s ON s.student_id = e.student_id\n"
        "JOIN departments d ON d.dept_id = s.dept_id\nGROUP BY d.dept_id, d.name\n"
        "HAVING COUNT(*) >= 3;",
        (
            "An enrollment without a grade has NULL in grade_points.",
            "Drop the rows with no grade before you group.",
            "WHERE filters rows. HAVING filters groups.",
        ),
    ),
    SeedExercise(
        "Students above the overall average",
        "Intermediate",
        "Subqueries",
        "List the names of students whose average grade is higher than the average of all grades.",
        "SELECT s.name\nFROM students s\nJOIN enrollments e ON e.student_id = s.student_id\n"
        "GROUP BY s.student_id, s.name\n"
        "HAVING AVG(e.grade_points) > (SELECT AVG(grade_points) FROM enrollments);",
        "SELECT DISTINCT s.name\nFROM students s\n"
        "JOIN enrollments e ON e.student_id = s.student_id\n"
        "WHERE e.grade_points > (SELECT AVG(grade_points) FROM enrollments);",
        (
            "Work out the average of all grades in its own query first.",
            "A query in brackets can be used like a number.",
            "Compare each student's average, not each single grade.",
        ),
    ),
    SeedExercise(
        "Highest grade in each course",
        "Advanced",
        "Subqueries",
        "Show each course title, the student with its highest grade, and that grade. "
        "If students tie, show them all.",
        "SELECT c.title, s.name, e.grade_points\nFROM enrollments e\n"
        "JOIN courses c ON c.course_id = e.course_id\n"
        "JOIN students s ON s.student_id = e.student_id\n"
        "WHERE e.grade_points = (\n  SELECT MAX(x.grade_points)\n  FROM enrollments x\n"
        "  WHERE x.course_id = e.course_id\n);",
        "SELECT c.title, s.name, e.grade_points\nFROM enrollments e\n"
        "JOIN courses c ON c.course_id = e.course_id\n"
        "JOIN students s ON s.student_id = e.student_id\n"
        "WHERE e.grade_points = (SELECT MAX(grade_points) FROM enrollments);",
        (
            "First find the highest grade in one course.",
            "The inner query has to know which course the outer row belongs to.",
            "Compare course_id inside the inner query with course_id outside it.",
        ),
    ),
    SeedExercise(
        "Students who take every course in their department",
        "Advanced",
        "Subqueries",
        "List the names of students who are enrolled in every course of their own department.",
        "SELECT s.name\nFROM students s\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM courses c\n"
        "  WHERE c.dept_id = s.dept_id\n    AND NOT EXISTS (\n      SELECT 1\n"
        "      FROM enrollments e\n      WHERE e.student_id = s.student_id\n"
        "        AND e.course_id = c.course_id\n    )\n);",
        "SELECT s.name\nFROM students s\nWHERE EXISTS (\n  SELECT 1\n  FROM courses c\n"
        "  WHERE c.dept_id = s.dept_id\n);",
        (
            "Turn it around: which students are missing a course from their department?",
            "NOT EXISTS is true when a query finds no rows.",
            "You need one NOT EXISTS inside another.",
        ),
    ),
    SeedExercise(
        "Products under 1000 rupees",
        "Beginner",
        "SELECT and WHERE",
        "Show the name and price of every product that costs less than 1000. Cheapest first.",
        "SELECT name, price\nFROM products\nWHERE price < 1000\nORDER BY price;",
        "SELECT name, price\nFROM products\nWHERE price < 1000\nORDER BY price DESC;",
        (
            "Filter the rows first, then sort them.",
            "ORDER BY sorts the result.",
            "ORDER BY goes from low to high unless you add DESC.",
        ),
        sample="shop",
        ordered=True,
    ),
    SeedExercise(
        "Orders nobody has paid for",
        "Intermediate",
        "JOIN",
        "List the order_id of every order that has no payment.",
        "SELECT o.order_id\nFROM orders o\nLEFT JOIN payments p ON p.order_id = o.order_id\n"
        "WHERE p.payment_id IS NULL;",
        "SELECT order_id\nFROM orders\nWHERE status = 'pending';",
        (
            "The status of an order does not say if it was paid.",
            "Keep every order, even when nothing matches in payments.",
            "After a LEFT JOIN, the missing side is NULL.",
        ),
        sample="shop",
    ),
    SeedExercise(
        "Total paid by each customer",
        "Intermediate",
        "GROUP BY",
        "Show the name of each customer who has paid something, and the total they have paid.",
        "SELECT c.name, SUM(p.amount) AS total\nFROM customers c\n"
        "JOIN orders o ON o.customer_id = c.customer_id\n"
        "JOIN payments p ON p.order_id = o.order_id\nGROUP BY c.customer_id, c.name;",
        "SELECT c.name, p.amount AS total\nFROM customers c\n"
        "JOIN orders o ON o.customer_id = c.customer_id\n"
        "JOIN payments p ON p.order_id = o.order_id;",
        (
            "Payments belong to orders, and orders belong to customers.",
            "You need two joins before you can add anything up.",
            "SUM adds up one column for each group.",
        ),
        sample="shop",
    ),
    SeedExercise(
        "Doctors and who they report to",
        "Intermediate",
        "JOIN",
        "Show the name of each doctor who reports to someone, and the name of that senior doctor.",
        "SELECT d.name, s.name AS senior\nFROM doctors d\n"
        "JOIN doctors s ON s.doctor_id = d.senior_id;",
        "SELECT d.name, s.name AS senior\nFROM doctors d\n"
        "JOIN doctors s ON s.senior_id = d.doctor_id;",
        (
            "Both names come from the same table.",
            "You can join a table to itself if each copy has its own alias.",
            "Match senior_id in the first copy to doctor_id in the second.",
        ),
        sample="clinic",
    ),
    SeedExercise(
        "Rank students by average grade",
        "Advanced",
        "Subqueries",
        "Show each student with a grade, their average to 2 decimals, and their rank. Best first.",
        "SELECT name, avg_gp, RANK() OVER (ORDER BY avg_gp DESC) AS place\nFROM (\n"
        "  SELECT s.name, ROUND(AVG(e.grade_points), 2) AS avg_gp\n  FROM students s\n"
        "  JOIN enrollments e ON e.student_id = s.student_id\n"
        "  WHERE e.grade_points IS NOT NULL\n  GROUP BY s.student_id, s.name\n)\n"
        "ORDER BY place, name;",
        "SELECT s.name, AVG(e.grade_points)\nFROM students s\n"
        "JOIN enrollments e ON e.student_id = s.student_id\nGROUP BY s.student_id;",
        (
            "Work out each average first, in an inner query.",
            "RANK() gives each row its place in an order.",
            "The order for RANK() goes inside OVER ( ).",
        ),
        ordered=True,
        status="draft",
    ),
]
