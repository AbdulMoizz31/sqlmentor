# SQLMentor coding guide

What to install, where code goes and the rules it must follow. The build order is in [PHASES.md](PHASES.md). If this guide and the SRS disagree, the SRS wins.

## 1. What you need

| Tool | Used for |
|---|---|
| Git | Version control |
| Docker Desktop with WSL2 | Running the backend on Linux; virtualization must be on in the BIOS |
| Node.js, current LTS | Running the frontend |
| VS Code | Editing, with the Python, Ruff, ESLint and Tailwind extensions |
| Gemini or Groq API key | The tutor only, from phase 8 |

You don't need Python on Windows to run the backend, but installing it gives better editor support.

## 2. Stack

| Part | Choice |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Frontend libraries | React Router, Zustand, Lucide icons; to add when needed: TanStack Query, Monaco, React Flow, Recharts |
| Backend | Python, FastAPI, Pydantic |
| App database | SQLite with SQLAlchemy |
| Student SQL | Python's `sqlite3`, in child processes only |
| Processes | `multiprocessing` processes and pipes, with a semaphore |
| Checks | Ruff, pytest, ESLint, Playwright |

Agree as a group before adding another library.

## 3. Where code goes

| Folder | Holds | Must not |
|---|---|---|
| `backend/app/routers/` | HTTP: read the request, call a service, return a response | Hold business logic |
| `backend/app/schemas/` | Request and response shapes | Query the database |
| `backend/app/services/` | Business logic and app database queries | Know about HTTP |
| `backend/app/runner/` | Child processes, pipes, semaphore, SQL guard | Open `app.db` |
| `backend/app/tutor/` | Prompts and the LLM client | Run SQL |
| `backend/seeds/` | Sample databases, exercises, admin script | Hold real passwords |
| `backend/data/` | `app.db`, student databases, temporary copies | Be committed |
| `frontend/src/api/` | All calls to the backend | Hold UI |
| `frontend/src/components/` | Shared UI such as buttons and tables | Call the API |
| `frontend/src/features/` | One folder per section of the app | Import from another feature's internals |
| `frontend/src/lib/` | Small helpers such as `cn` | Hold UI or call the API |
| `frontend/src/store/` | Shared browser state (Zustand) | Hold server data once `src/api/` exists |
| `frontend/src/types/` | Types used by more than one feature | Include fields students must not see |

## 4. Rules that must never be broken

1. **Student SQL runs only in `runner/`.** This includes admin test answers, challenge checks and database scripts.
2. **A child process never opens `app.db`.** It gets the path of one temporary copy and nothing else.
3. **Every route checks access on the server.** Hiding a button in React is not a check.
4. **Every query for student data filters by `user_id`.** Return 404 for another student's item.
5. **Secrets stay in `.env`.** Never commit them, log them or send them to the browser.
6. **Correct answers never reach a student's browser**, even in a field the screen doesn't show.
7. **Suggested SQL never runs by itself.**

## 5. Query runner

Follow this order for each job:

1. Wait for the lock on that student database, then for a semaphore slot.
2. Copy the database into `data/tmp/`.
3. Start a child process with a pipe.
4. Close the parent's copy of the pipe's write end, so the end of the data can be detected.
5. Read the pipe while the child runs, until the result arrives or time runs out.
6. On time-out, kill the child.
7. Always `join()` the child, including after a kill.
8. If the query changed data successfully, keep the old file for undo and move the copy into place with `os.replace()`.
9. In `finally`, delete temporary files and release the slot and the lock.

Also:

- **Lock per database.** Without it, two jobs could copy the same file and one student change would be lost.
- **Use the `spawn` start method.** Forking a server that has threads can deadlock.
- **Keep `child.py` imports small.** It must not import FastAPI, SQLAlchemy or the app settings, because it starts for every query.
- **Never block the event loop.** Do process and pipe work in a worker thread.
- **Run one Uvicorn worker.** The semaphore lives in its memory, and each extra worker would have its own.
- **Limit rows in the child.** Fetch one more than the limit to know whether the result was cut.
- **Block in SQLite.** Use `set_authorizer` with a list of allowed actions and refuse everything else. Test `ATTACH`, `DETACH`, `VACUUM INTO`, `PRAGMA` and `load_extension()`.
- **Set the memory limit in the child**, with `resource.setrlimit`, before it opens the database.
- **Read limits from settings:** slots, time, memory and rows.

## 6. Backend

- Add type hints to every function, and use Pydantic models for every request and response.
- Use SQLAlchemy or bound parameters for the app database. Never build SQL from strings.
- Turn on `PRAGMA foreign_keys = ON` for every connection, since SQLite leaves it off by default.
- Store times in UTC, and convert them in the browser.
- Catch specific exceptions. Never use a bare `except:` or hide an error.
- Log job IDs, status and run time. Never log passwords, session IDs or keys.

**API style**

- Paths start with `/api` and use plural nouns, such as `/api/databases/{id}/reset`.
- Errors use one shape: `{"error": {"code": "query_timeout", "message": "Stopped after 5 seconds."}}`
- A student's SQL error is a normal run result, not an HTTP 500.

| Code | Use |
|---|---|
| 201, 202 | Created; job accepted |
| 401, 403 | Not logged in; not an admin |
| 404 | Missing, or belongs to someone else |
| 409 | Conflict, such as an email already in use |
| 422 | Invalid input |

**Login**

- Hash passwords with Argon2.
- Create a random session ID, store only its hash, and give it an expiry date.
- Send it in a cookie with `HttpOnly` and `SameSite=Lax`, plus `Secure` when using HTTPS.
- Use the same message for a wrong email and a wrong password.
- Registration always sets the role to `student`, whatever the request contains.

## 7. Frontend

- Use function components and TypeScript strict mode. Avoid `any`.
- Load server data with TanStack Query, not `useEffect`.
- Call the backend only through `src/api/`.
- Take colours from the theme, not from hex codes in components.
- Give every screen that loads data a loading, empty and error state.
- Follow the Figma file for layout and wording.
- Show tutor text as text or safe Markdown. Never put it in `dangerouslySetInnerHTML`.
- Use real buttons, links and labels, keep focus visible, and don't rely on colour alone.

## 8. AI tutor

- Only `tutor/client.py` talks to Gemini or Groq.
- Send only the query, table structure, error message, query plan and the student's question. Don't send table rows or account details.
- Ask for JSON and check it with Pydantic. Treat a bad reply as "tutor unavailable".
- Set a timeout, and handle usage limits without breaking the page.
- Get row counts, errors and query plans from SQLite, never from the LLM.
- During an unsolved challenge, enforce the "no full answer" rule on the server, not only in the prompt.

## 9. Naming

| Item | Style | Example |
|---|---|---|
| Python files and functions | `snake_case` | `run_query` |
| Python classes | `PascalCase` | `QueryResult` |
| React components and files | `PascalCase` | `ResultsTable.tsx` |
| Hooks | `useName` | `useRunStatus` |
| Database tables | plural `snake_case` | `saved_queries` |
| Settings | `UPPER_CASE` | `QUERY_TIMEOUT_SECONDS` |

Keep functions short and give each one a single job. Use comments to explain why, not what. In the runner, name the requirement, for example `# OS-9: wait for the child so no zombie remains`.

## 10. Settings

Every setting goes in `.env.example` with a safe example value.

| Setting | Starting value |
|---|---|
| `QUERY_SLOTS` | `3` |
| `QUERY_TIMEOUT_SECONDS` | `5` |
| `QUERY_MEMORY_MB` | `256` |
| `QUERY_ROW_LIMIT` | `500` |
| `LLM_PROVIDER` | `gemini` |
| `LLM_API_KEY` | empty |

The 5 seconds comes from the SRS. The other values are starting points to test and adjust.

## 11. Tests

- Each requirement needs at least one test. Put its ID in the test name, such as `test_os8_slot_released_after_timeout`.
- Test the runner with real child processes, not mocks.
- Use a fake LLM client, so tests need no key or internet.
- Give each test its own temporary data folder.
- For every private route, test: not logged in, wrong role, and another student's data.

## 12. Git

- Don't push to `main` directly. Use a branch such as `phase-2/query-runner` and a pull request.
- Another member reviews each pull request. For runner changes, all three should read it.
- Keep commits small, with a clear message such as `Release slot after time-out`.
- Never commit `.env`, database files or `node_modules`.

**Before opening a pull request**

- [ ] Lint and tests pass
- [ ] New behaviour has a test
- [ ] Access checks are on the server
- [ ] No secrets or student data in the changes
- [ ] The screen matches Figma and works with the keyboard
- [ ] `.env.example` and the docs are up to date
