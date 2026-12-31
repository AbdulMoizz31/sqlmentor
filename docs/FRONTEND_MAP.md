# Frontend map

Where the group's original frontend (`sql-mentor-app/`) now lives in `frontend/`, and which route shows each Figma screen in `screens/`.

To run it: `cd frontend`, `npm ci`, then `npm run dev`.

Every screen uses the backend. No sample data is left in the frontend. The tutor panel says "Coming soon" until Sprint 3.

## Files

| Original, in `sql-mentor-app/` | Now, in `frontend/` |
|---|---|
| `src/App.tsx` | `src/router.tsx`, `src/features/auth/RequireRole.tsx` |
| `src/index.css` | `src/styles/index.css` |
| `src/components/ui/*`, `src/components/layout/TopNav.tsx` | `src/components/` |
| `src/pages/Login.tsx` | `src/features/auth/`: `LoginPage`, `RegisterPage`, `AuthLayout` |
| `src/pages/Home.tsx` | `src/features/home/HomePage.tsx` |
| `src/pages/Databases.tsx` | `src/features/databases/`: `DatabasesPage`, `DatabasePage`, `TableDiagram`, `layout.ts` (places the tables) |
| `src/pages/Playground.tsx` | `src/features/playground/`: `PlaygroundPage`; `src/components/QueryOutcome.tsx`; and `src/features/tutor/TutorPanel.tsx` |
| `src/pages/Practice.tsx` | `src/features/practice/`: `ChallengesPage`, `ChallengePage` |
| `src/pages/Progress.tsx` | `src/features/progress/ProgressPage.tsx` |
| `src/pages/MyQueries.tsx` | `src/features/queries/MyQueriesPage.tsx` |
| None | `src/features/admin/`: `ExercisesPage`, `EditExercisePage`, `AdminNav` |
| `src/store/`, `src/types/`, `src/lib/` | Same folders |

The pages were rewritten to match Figma. `src/api/` holds the calls to the backend.

## Screens

| Figma screen | How to open it |
|---|---|
| Log in | `/login` |
| Create account | `/register` |
| Home | `/` |
| Databases | `/databases` |
| Tables and relationships | `/databases/:id` |
| Playground, explain; improve; query plan | `/playground` has the editor and results. The tutor and the query plan come later |
| Outcome: syntax error | `/playground`, run `SELECT name COUNT(*) FROM students;` |
| Outcome: wrong join, slow subquery | The results show. The advice needs the tutor, in Sprint 3 |
| Outcome: data changed | `/playground`, run an `UPDATE` |
| Outcome: waiting for a slot | Run more slow queries at once than there are slots, each on a different database |
| Outcome: stopped, too long | `/playground`, join eight copies of `enrollments` |
| Challenges | `/practice` |
| Challenge, wrong answer | Open "Students with no courses", type the query with JOIN, then Check answer |
| Challenge, second hint and all hints | Same page, Show hint |
| Challenge, solved | Same page: change JOIN to LEFT JOIN, then Check answer |
| Progress | `/progress` |
| My queries | `/queries` |
| Admin: exercises | `/admin/exercises` |
| Admin: edit exercise | `/admin/exercises`, then Edit |

## Not in Figma

The sprint brief needs these, so we added them: the profile page, Rename and Delete buttons with confirm boxes, the search and filters on My queries and Challenges, and the database picker in the playground.

## Still to do

| Work | When |
|---|---|
| Tutor panel and clause order numbers in the editor | Sprint 3 |
| Query plans | Later |
| Monaco inside `components/SqlEditor.tsx`; a small highlighted editor stands in for it now | Later |
| Bundle the fonts, which load from Google now, so the demo looks right without internet | Later |
