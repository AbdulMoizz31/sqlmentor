# SQLMentor sprints

We work in weekly sprints, and each week's brief is added here. This file replaces the old phase plan. IDs such as FR-14 and OS-3 refer to the SRS.

Read [CODING_GUIDE.md](CODING_GUIDE.md) before writing code. [FRONTEND_MAP.md](FRONTEND_MAP.md) lists the screens.

## How the app fits together

| Part | Where |
|---|---|
| App data: users, exercises, history | Supabase Postgres |
| Login | Supabase Auth |
| Students' practice databases | SQLite files in a private Supabase Storage bucket |
| Running student SQL | FastAPI, in child processes |
| Screens | React; it uses Supabase directly only for login |

SQLite does not run inside Supabase. FastAPI downloads a student's file, a child process runs the SQL on that copy, and a changed copy is uploaded again.

## Current sprint: core features

**Goal:** three features that work fully, from screen to backend to database. AI comes in Sprint 3.

### What the brief asks for

| Requirement | How we meet it |
|---|---|
| 5 or more related tables, with 10+ realistic records in each main one | `users`, `databases`, `saved_queries`, `query_runs`, `exercises`, `hints`, `attempts` |
| Profile, roles, private pages | Profile page to view and edit; student and admin roles |
| Feature 1: Databases | Add a sample or a script, view, rename, delete |
| Feature 2: Saved queries | Write, run, save, edit, delete |
| Feature 3: Challenges | Admins add, view, edit and delete; students view and answer |
| Search and 2+ filters | Challenges by level, topic and status; saved queries by database and date |
| Dashboard with real numbers | Home and Progress, calculated from `attempts` and `query_runs` |
| Validation and messages | Form checks; loading, success and error messages; a confirm box before every delete |

**Decided:** only admins can add, edit and delete challenges. Students view and answer them.

### Tasks

**Step 1. Foundation, together**
- [x] Tables, access rules and Storage bucket: `supabase/migrations/0001_initial.sql`
- [x] `campus`, `shop` and `clinic` sample databases
- [x] Create the Supabase project and run the migration
- [x] Sample records: 12 users, 14 exercises with hints, saved queries, runs and attempts (`backend/seeds/seed.py`)
- [x] FastAPI connected to Postgres, with login checks and the admin check
- [x] Register, log in, log out, and stay logged in after refresh

**Step 2. Query runner, together**
- [x] Child process, pipe, semaphore, time limit, memory limit and blocked commands, with tests
- [x] Load and save student files in Supabase Storage
- [x] API to run a query and save it to history

**Step 3. Features, one person each**
- [x] Profile page
- [x] Databases
- [x] Saved queries, history and the playground
- [x] Challenges, answer checking and the admin screens

**Step 4. Finish, together**
- [x] Home and Progress with real numbers
- [x] Remove every `mockData.ts` and the "not connected" messages
- [x] Show "Coming soon" in the tutor panel, since its answers are samples
- [x] Test that one student cannot open another student's data
- [ ] Trial deployment. The settings are ready: see [Deployment](CODING_GUIDE.md#deployment)

### Left for later
- Monaco and query plans

## Sprint 3: AI

- Explain, correct and improve queries, and answer questions about them (FR-20 to FR-30)
- The Figma screens have no place for the answer to a typed question, or for asking for a query in plain language. Decide how both look first.

## SRS sections to update

- **2.1, 2.3 and 6:** app data is now in Supabase Postgres. Only the practice databases use SQLite.
- **6 and NFR-1:** Supabase Auth stores the password hash, so `users` has no password column.
- **NFR-3:** the memory limit covers the memory SQLite uses, not the whole Python process.
- **NFR-6:** the slots, time limit and row limit are settings, as required.

Check the move to Supabase with the OS Lab instructor.
