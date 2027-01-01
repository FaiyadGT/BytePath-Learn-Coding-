# Bytepath

A coding practice platform: solve algorithm problems in the browser, run them against real test cases in Python, Java, C++ or JavaScript, and track your progress.

Live site: [https://bytepath-eight.vercel.app/](https://bytepath-eight.vercel.app/)

## Run it locally

You need Node 22 or newer, and Docker if you want to run code locally.

```sh
npm install
npm run sandbox:build            # once; builds the image that runs submitted code
echo "EXECUTOR=docker" > .env    # skip this to use Judge0 instead
npm run dev
```

Open http://localhost:5173. Without an account, visitors can take the whole first lesson at `/start` (progress stays in the browser and moves to their account when they sign up) or try the Two Sum sample at `/try`. No database setup is needed: without `DATABASE_URL`, an embedded PostgreSQL stores its data in `.data/`. Password reset emails are printed in the terminal.

All settings are described in [.env.example](.env.example).

## Where submitted code runs

**Python runs in the visitor's browser**, using [Pyodide](https://pyodide.org) in a web worker. The server builds the program, the browser runs it, and the server checks the output, so expected answers are never sent out. Each run is two requests: one with `browser: "prepare"`, then one with the output. Someone determined could send made-up output, so don't rely on these results for prizes or certificates. Pyodide is copied from `node_modules` into `public/pyodide` by `vite.config.ts` and served from this site.

**Java, C++ and JavaScript run on a server**, as does Python if a browser can't load Pyodide. User code never runs in the API process. `EXECUTOR` picks one of two backends:

| Value | What it does |
|---|---|
| `judge0` (default) | Sends code to a [Judge0](https://judge0.com) server. The default public server is shared and sometimes down, so use your own or a paid plan for anything real. API keys stay on the server. |
| `docker` | Starts a new container for each run with no network, a read-only filesystem, no privileges, and CPU, memory, process and time limits. |

Containers share the host's kernel. Before opening the Docker backend to the public, run it on a separate machine or under a stronger runtime such as gVisor.

## Deploy

```sh
npm run build
NODE_ENV=production npm start    # serves the API and the built client on PORT
```

Set `DATABASE_URL`, `APP_URL` (use `https` so cookies are marked secure), `SMTP_URL`, and `TRUST_PROXY=1` if you are behind a reverse proxy. Migrations and problem updates are applied at startup.

Vercel serves the Vite client and routes `/api/*` to the existing server through a Node.js Function. Set `DATABASE_URL` in the Vercel project to a persistent PostgreSQL database before using accounts or saved progress. Without it, the function uses in-memory PostgreSQL, and its data is cleared when that function instance restarts.

`/api/health` reports `"database": "permanent"` once a database is connected. `POSTGRES_URL` is used if `DATABASE_URL` is empty.

### Password reset emails

Set `SMTP_URL` and `MAIL_FROM` to send reset links by email. With Gmail, create an [app password](https://support.google.com/accounts/answer/185833) and use `SMTP_URL=smtps://you%40gmail.com:app-password@smtp.gmail.com` and `MAIL_FROM=Bytepath <you@gmail.com>`.

Without `SMTP_URL`, "Forgot password" passes the request to the admin page instead. An admin can create a one-time link there and send it on. `/api/health` reports `"email"` as true or false.

### Admin page

Set `ADMIN_SECRET` to at least 16 random characters and redeploy. Log in, open `/admin` and enter it once; that account is then an admin and has an Admin link in its menu. Admins see every account's name, email, join date and progress, but never passwords. They can also see at which lessons people stop, and create password reset links. To remove an admin, run `update users set is_admin = false where username = '...'`.

Rate limits and the one-run-at-a-time rule are kept in memory, so they apply per server process.

## Project layout

```
shared/             types used by both the API and the client
server/
  routes/           HTTP endpoints and input validation
  services/         accounts, problems, submissions, drafts, statistics, learning,
                    collections, achievements, profiles, interviews
  execution/        language drivers, judging, Judge0 and Docker backends
  problems/         the problem library
  content/          topic guides, study plans, interview formats
  db/               connection, migrations, problem sync
src/
  pages/            one file per screen
  components/       ui/, layout/, workspace/, problems/, stats/, interview/
  hooks/  api/  lib/
sandbox/            image for the Docker backend
tests/
```

## Add a problem

Append an entry to a list in `server/problems/`, giving the function signature, text, examples, hidden inputs and two solutions: `solve` in TypeScript, and a Python editorial. Starter code and drivers for all four languages are generated from the signature. Expected outputs come from `solve`.

A problem's number is its position in the combined list, so add new ones to the end of `techniques.ts`.

Then check it. This runs the Python editorial against every case, and compiles the starter code in each language:

```sh
npm test
npm run verify:problems
```

## Add a lesson

The course outline (Levels 0–5 and their modules) is in `server/content/curriculum/index.ts`. A module with no lessons yet is shown as "In preparation", with its topics listed. Lessons are written in files such as `level0-introduction.ts`, `level0-foundations.ts`, `level0-extensions.ts`, `level0-collections.ts`, `level1-algorithms.ts` and `level1-structures.ts`. Each lesson has:

- objectives
- sections: text, code samples with their output, step-through traces, expression steppers, playgrounds (short programs to change and run), and knowledge checks
- an exercise with visible and hidden test cases
- takeaways

Lessons open in course order. A lesson is complete once every knowledge check has been answered correctly and the exercise passes every case. The server checks the answers and runs the exercise code in the same sandbox as problem submissions. Answers and model solutions are only sent to the browser after the student has earned them.

`npm test` runs each lesson's model answer and starter code, and runs every trace and code sample in real Python, so the output a lesson shows is the output Python really produces.

## Tests

| Command | Covers |
|---|---|
| `npm test` | Judging, statistics, achievements, the problem library, and the HTTP API on in-memory PostgreSQL |
| `npm run test:sandbox` | Real code in the configured sandbox: every verdict, every lesson exercise, and network isolation |
| `npm run verify:problems` | Every problem in the configured sandbox |
| `npm run typecheck` | Types |

Set `TEST_DATABASE_URL` to an empty, disposable database to run the API tests against a PostgreSQL server.
