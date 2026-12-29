# Frontend map

Where the group's original frontend (`sql-mentor-app/`) now lives in `frontend/`, and which route shows each Figma screen in `screens/`.

To run it: `cd frontend`, `npm ci`, then `npm run dev`.

**All 23 screens are built, but everything still uses sample data.** There is no backend yet:

- Any password works. An email that starts with `admin` opens the admin screens; any other email opens the student screens.
- The playground recognises its example queries only. Other SQL shows "Not connected yet".
- Save, Undo, Reset, Ask, Publish and similar buttons say that they need the backend.

## Files

| Original, in `sql-mentor-app/` | Now, in `frontend/` |
|---|---|
| `src/App.tsx` | `src/router.tsx`, `src/features/auth/RequireRole.tsx` |
| `src/index.css` | `src/styles/index.css` |
| `src/components/ui/*`, `src/components/layout/TopNav.tsx` | `src/components/` |
| `src/pages/Login.tsx` | `src/features/auth/`: `LoginPage`, `RegisterPage`, `AuthLayout` |
| `src/pages/Home.tsx` | `src/features/home/HomePage.tsx` |
| `src/pages/Databases.tsx` | `src/features/databases/`: `DatabasesPage`, `DatabasePage`, `TableDiagram` |
| `src/pages/Playground.tsx` | `src/features/playground/`: `PlaygroundPage`, `OutcomePanel`; and `src/features/tutor/TutorPanel.tsx` |
| `src/pages/Practice.tsx` | `src/features/practice/`: `ChallengesPage`, `ChallengePage` |
| `src/pages/Progress.tsx` | `src/features/progress/ProgressPage.tsx` |
| `src/pages/MyQueries.tsx` | `src/features/queries/MyQueriesPage.tsx` |
| None | `src/features/admin/`: `ExercisesPage`, `EditExercisePage`, `AdminNav` |
| `src/store/`, `src/types/`, `src/lib/` | Same folders |

The pages were rewritten to match Figma. Each feature's sample data is in its `mockData.ts`, and the mock login and databases are in `src/store/useAppStore.ts`. `src/api/` is still empty.

## Screens

| Figma screen | How to open it |
|---|---|
| Log in | `/login` |
| Create account | `/register` |
| Home | `/` |
| Databases | `/databases` |
| Tables and relationships | `/databases/campus` |
| Playground, explain | `/playground`, then pick a step |
| Playground, improve | `/playground`, Improve tab |
| Playground, query plan | `/playground`, Query plan tab |
| Outcome: syntax error | `/playground?query=students-per-department` |
| Outcome: wrong join | `/playground?query=student-courses-wrong` |
| Outcome: slow subquery | `/playground?query=courses-per-student` |
| Outcome: data changed | `/playground?query=move-cs-students` |
| Outcome: waiting for a slot | `/playground?query=student-courses` |
| Outcome: stopped, too long | `/playground?query=too-long` |
| Challenges | `/practice` |
| Challenge, wrong answer | `/practice/students-with-no-courses`, then Check answer |
| Challenge, second hint and all hints | Same page, Show hint |
| Challenge, solved | Same page: change JOIN to LEFT JOIN, then Check answer |
| Progress | `/progress` |
| My queries | `/queries` |
| Admin: exercises | `/admin/exercises` |
| Admin: edit exercise | `/admin/exercises/students-with-no-courses` |

## Still to do

| Work | Phase |
|---|---|
| Replace the mock login and role check with the backend | 3 |
| Diagram for any database; it is drawn by hand for `campus` now | 4 |
| Records for tables other than `students` | 4 |
| Monaco inside `components/SqlEditor.tsx`; a small highlighted editor stands in for it now | 5 |
| Tasks for the other challenges and exercises | 6 |
| **Remove correct answers from the browser.** The sample data holds one so that the mock-up can check it. The backend must do this check | 6 |
| Install ESLint; `npm run lint` fails without it | 1 |
| Bundle the fonts, which load from Google now, so the demo looks right without internet | 9 |
