# SQLMentor build phases

This is the order we build SQLMentor in, and how we know each phase is finished. IDs such as FR-14 and OS-3 refer to the SRS, and test numbers refer to its section 8.

Read [CODING_GUIDE.md](CODING_GUIDE.md) before writing code.

## Summary

| Phase | Result | Depends on |
|---|---|---|
| 1. Setup | Backend, frontend and app database start | None |
| 2. Query runner | SQL runs safely in child processes | 1 |
| 3. Login and roles | Students and admins can log in | 1 |
| 4. Databases | Students have private databases | 2, 3 |
| 5. Playground | Students run, save and undo queries | 4 |
| 6. Admin and practice | Admins publish challenges, students solve them | 2, 3, 4 |
| 7. Progress and Home | Students see their figures | 5, 6 |
| 8. AI tutor | Queries are explained and corrected | 5, 6 |
| 9. Finish | All acceptance tests pass | All |

Do phases 1 and 2 together as a group. The runner is the OS Lab part of the project, so every member should be able to explain it. After phase 3, work can be split between the backend, the student screens, and admin with practice.

## Phase 1: Setup

**Build**
- Backend container and a FastAPI app with `GET /api/health`
- Settings read from environment variables, and `.env.example`
- `app.db` in WAL mode, with the seven SRS tables plus `sessions`
- React, TypeScript, Vite and Tailwind, with the dark blue theme and clause colours
- pytest and the lint tools

**Done when**
- One command starts the backend, and one starts the frontend
- The frontend shows the result of the health check
- Data is still there after the container restarts

The `sessions` table is not in SRS section 6 or Figure 6. Add it to both.

## Phase 2: Query runner

**Covers:** OS-1 to OS-9, NFR-2, NFR-3, NFR-6, NFR-7, NFR-8

**Build**
- `child.py`: opens the temporary copy, runs the SQL, writes to the pipe
- `guard.py`: SQLite authorizer and memory limit
- `process.py`: starts the child, reads the pipe, enforces the time limit, waits for exit
- `manager.py`: semaphore, waiting queue and job status

**Done when**
- Tests 3, 4, 5 and 9 pass by calling the runner directly
- A slot is released after success, failure, time-out and cancellation
- No child processes remain after the tests
- A failed or killed query leaves the database file unchanged

## Phase 3: Login and roles

**Covers:** FR-1 to FR-4, FR-6, NFR-1

**Build**
- Register, log in and log out, with Argon2 hashes and server-side sessions
- `current_user` and `require_admin` checks
- A script that creates the first admin, since registration only creates students
- Log in and Create account screens, the top menu and route guards

**Done when**
- A second account with the same email is refused
- A student who calls an admin route directly gets 403
- Students land on Home and admins on the exercise list

## Phase 4: Databases

**Covers:** FR-5, FR-7 to FR-12

**Build**
- The `campus` sample: 4 departments, 12 students, 6 courses, 20 enrollments
- Private copies, and reset to the original
- Databases created from a student's script, checked before anything is saved
- Databases screen, and the Tables and relationships screen

**Done when**
- Two students have separate copies of `campus`
- One student gets 404 for another student's database
- A bad script reports its first error and creates nothing

## Phase 5: Playground

**Covers:** FR-13 to FR-19, FR-42, OS-6, NFR-5

**Build**
- `POST /api/runs` to submit a job, and `GET /api/runs/{id}` to follow it
- Monaco editor, results table, row count, run time and SQLite's error message
- Undo of the last change, saved queries and full history
- The waiting, time-out and data changed states

**Done when**
- Tests 1 and 7 pass from the browser
- Test 2 shows SQLite's error; its tutor explanation comes in phase 8
- Test 4 shows how many jobs are ahead
- A simple query shows its result within 1 second when a slot is free

## Phase 6: Admin and practice

**Covers:** FR-31 to FR-37, FR-43 to FR-46, and FR-47 (optional)

**Build**
- Exercise list and editor, with drafts and three hints
- A test run of the correct answer, which must succeed before publishing
- Challenge list with level and topic filters
- Answer checking: run both answers on fresh copies and compare the rows
- A starter set of challenges at all three levels

**Done when**
- Test 6 passes
- Row order matters only when the exercise asks for it
- An exercise with a failing answer cannot be published
- The correct answer is never sent to a student's browser

## Phase 7: Progress and Home

**Covers:** FR-38 to FR-41

**Build**
- Solved totals, success rate, topics weakest first, and challenges solved each week
- Home screen: next challenge, weakest topic, recent queries and databases

**Done when**
- Figures match a small set of attempts worked out by hand
- A new student with no attempts sees a useful empty state
- No progress figure is stored in a table

## Phase 8: AI tutor

**Covers:** FR-20 to FR-30, NFR-4, NFR-9, NFR-11

**Build**
- One LLM module, with Gemini or Groq chosen by a setting
- Explain, Improve and Query plan tabs, and the question box
- Help for syntax errors, wrong joins and slow queries
- A clear message when the service is missing, slow or over its limit

**Done when**
- Test 2 passes in full, and test 8 passes
- No suggested query runs until the student chooses to run it
- The tutor will not write the answer to an unsolved challenge
- A test shows that no name, email or password is sent to the LLM service

## Phase 9: Finish

**Covers:** NFR-10 and all acceptance tests

**Build**
- Keyboard and contrast checks on every screen
- React built into static files and served by FastAPI
- README with setup steps, and a demo script

**Done when**
- All 9 acceptance tests pass on a clean install
- The demo works without internet, apart from the tutor
- The demo shows child processes starting, waiting and being killed

A public deployment is optional. If we want one, it comes after this phase.

## Progress

- [ ] Phase 1: Setup
- [ ] Phase 2: Query runner
- [ ] Phase 3: Login and roles
- [ ] Phase 4: Databases
- [ ] Phase 5: Playground
- [ ] Phase 6: Admin and practice
- [ ] Phase 7: Progress and Home
- [ ] Phase 8: AI tutor
- [ ] Phase 9: Finish
