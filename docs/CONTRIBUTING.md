# Contributing to Verda Jobs

How the team works on this repository: branches, commits, code standards and reviews.
Read the main [README](../README.md) first to run the project locally.

## Workflow

1. Create a branch from the latest `main`:

   ```bash
   git switch main
   git pull
   git switch -c feature/job-edit
   ```

   | Prefix | For | Example |
   |---|---|---|
   | `feature/` | New behaviour | `feature/job-edit` |
   | `bugfix/` | A bug fix (put the bug id in the name) | `bugfix/bug-05-duplicate-apply` |
   | `docs/` | Documentation only | `docs/api-reference` |
   | `chore/` | Build, config, tooling | `chore/update-dependencies` |

2. Make small commits, each doing one thing (see [Commits](#commits)).
3. Push the branch and open a Pull Request into `main`. Fill in the [PR checklist](#pull-request-checklist).
4. At least one other member reviews it. Fix the comments in new commits.
5. Merge when approved. `main` must always build and run; nobody pushes to `main` directly.

## Commits

Format: `type(scope): short message`, written in English, lower case, imperative ("add", not "added"),
no full stop, at most 72 characters. Add a body after a blank line when the reason is not obvious.

| Type | Use for |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `refactor` | Code change that does not change behaviour |
| `test` | Adding or changing tests |
| `chore` | Build, dependencies, config |
| `style` | Formatting only |

Scopes used in this project: `auth`, `jobs`, `cvs`, `applications`, `interviews`, `employer`,
`admin`, `notifications`, `db`, `frontend`, `readme`.

```text
feat(jobs): let employers edit a pending job
fix(applications): prevent duplicate applications on concurrent submit
docs(api): document interview scheduling endpoint
chore(deps): update mysql-connector-j to 8.4.0
```

Not accepted: `update`, `fix bug`, `wip`, `final`, or one commit that mixes several changes.

## Project layout

| Path | Contents |
|---|---|
| `backend/src/main/java/vn/verda/core/` | Framework code: `ApiServlet` (one transaction per request), `Router`, `Ctx` (request + session user), `Sql` (JDBC helper), `ApiException`, `Support` (notifications, audit, status rules, rate limiter) |
| `backend/src/main/java/vn/verda/api/` | Endpoints, one class per area (`JobApi`, `CvApi`, `ApplicationApi`, ...), plus `Views` (shared queries and validation helpers) |
| `backend/src/main/webapp/` | Frontend (HTML, CSS, JS); see [frontend/README.md](../frontend/README.md) |
| `backend/db/` | `schema.sql`, `seed.sql`, `migrations/`, ERD |
| `docs/` | API, deployment and this guide |

## Java standards

**Formatting**

- 2 spaces for indentation, no tabs; opening brace on the same line.
- New code stays within 120 characters per line.
- Run your IDE's formatter on the lines you change, not on whole files (keeps diffs reviewable).

**Naming**

- Classes `PascalCase`, methods and variables `camelCase`, constants `UPPER_SNAKE_CASE`.
- Names say what they hold: `employerCompany()`, `cancelUpcomingInterviews()`, not `get1()` or `doIt()`.
- JSON fields are camelCase. `Sql` converts database columns (`full_name`) to camelCase (`fullName`) automatically.

**Adding an endpoint**

1. Register it in the area's `register(Router r)` method, e.g. `r.add("POST", "/cvs/:id/default", ...)`.
2. Check the role first: `Row user = c.requireRole("candidate");`.
3. Check ownership for anything with an id (see `CvApi.owned`, `ApplicationApi.employerApplication`).
4. Validate every input on the server, even if the frontend already does:
   `Views.requireField(ok, message, field, fieldMessage)` for a form field,
   `Views.require(ok, code, message)` for other rules.
5. Write with `c.db.exec / insert / one / list`, always with `?` parameters.
6. For important changes, call `Support.audit(...)`; to tell another user, call `Support.notify(...)`.
7. Document it in [API.md](API.md).

**Rules**

- **Never build SQL from user input.** Values always go through `?`:

  ```java
  // Correct
  c.db.one("SELECT * FROM users WHERE email=?", email);
  // Never
  c.db.one("SELECT * FROM users WHERE email='" + email + "'");
  ```

  Only fixed names chosen by the code (a table name constant) may be concatenated.
- Report problems by throwing `ApiException` with a code from the table in [API.md](API.md#errors).
  Do not catch exceptions just to hide them; `ApiServlet` rolls back the transaction and logs unexpected ones.
- When two requests could change the same row at once, lock it first (`SELECT ... FOR UPDATE`),
  as `ApplicationApi.apply` does for the job row.
- Store and compare times in UTC (`Sql.nowUtc()`). Use `Support.today()` only for calendar dates such as deadlines.
- User-facing messages are Vietnamese, in the same tone as the existing ones.
- Public methods and non-obvious logic get a short JavaDoc or comment that explains **why**.
- No commented-out code, no `TODO` left in `main`, no `System.out.println`.
- No credentials in code or in `verda.properties`; read them from environment variables (`AppConfig`).

## Frontend standards

- 2 spaces, single quotes, semicolons, trailing commas (Prettier defaults with `singleQuote: true`).
- File names `kebab-case.js`; one page script per HTML page in `js/pages/<role>/`.
- **Escape everything** that comes from the API before putting it in HTML: `${esc(job.title)}`.
- No hard-coded UI text: add the key to **both** `js/i18n/vi.js` and `js/i18n/en.js`, then use `t('key')`.
- Call the API only through `js/services/`; never use `fetch` in a page.
- Show loading, empty and error states for every async list (see `components/ui/skeleton.js`, `empty-state.js`).
- Ask for confirmation before destructive actions (`components/ui/confirm-dialog.js`).

## Database changes

1. Write a migration `backend/db/migrations/NNN_short_name.sql` (next free number, e.g. `007_job_soft_delete.sql`).
   It must be safe to run twice and must not drop data.
2. Apply the same change to `backend/db/schema.sql` so new installs match.
3. Update `seed.sql` if new columns need demo values.
4. Regenerate the ERD (`python3 erd/generate_erd.py` in `backend/db`, then PlantUML; see the main README).
5. Follow the existing conventions: `snake_case` names, `BIGINT AUTO_INCREMENT` ids, `DATETIME` in UTC,
   `created_at / updated_at / created_by / updated_by` audit columns, a foreign key for every reference,
   `CHECK` constraints for simple rules, an index for every column you filter or join on.

## Pull request checklist

Copy this into the PR description:

```markdown
## What and why
<!-- one or two sentences -->

## How I tested it
<!-- steps you ran and the result -->

- [ ] `mvn -q package` builds without errors
- [ ] Tested the changed flow in the browser with the demo accounts (Verda123)
- [ ] Server-side validation and role checks added for new inputs/endpoints
- [ ] New UI text added to both vi.js and en.js; API values escaped with esc()
- [ ] Database change has a migration, schema.sql and the ERD are updated
- [ ] docs/API.md updated for new or changed endpoints
- [ ] No secrets, no commented-out code, no TODO
```

## Reviewing

Check, in this order: does it do what the PR says; are role and ownership checks present; is every
input validated on the server; is SQL parameterised; is output escaped; is it readable.
Comment on the code, not the person, and suggest a fix when you point out a problem.
