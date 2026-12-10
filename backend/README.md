# Verda Jobs – Jakarta EE backend

Servlet 6 / Jakarta EE 10 REST API (JSON) for the Verda Jobs front end, plain JDBC on MySQL 8.
The FE is copied into `src/main/webapp`, so one WAR serves both pages and `/api/v1/*` on the same origin
(the FE uses cookie sessions, so keep them on one origin).

## Run (Windows)

1. Install JDK 17+, Maven 3.9+, MySQL 8.
2. Create the database (drops and recreates `verda_jobs`):
   ```
   mysql -u root -p < db\schema.sql
   mysql -u root -p < db\seed.sql
   ```
3. Set DB credentials (defaults: root / empty password / localhost:3306). Either edit
   `src\main\resources\verda.properties` or set env vars `DB_URL`, `DB_USER`, `DB_PASSWORD`.
4. Start it, either way:
   - `mvn jetty:run` then open http://localhost:8080/
   - `mvn package`, copy `target\ROOT.war` into Tomcat 10.1's `webapps\` (must be ROOT, Tomcat 9 will not work).

Demo accounts, password `Verda123`: `admin@verda.test`, `candidate@verda.test`, `employer@verda.test`
(verified company), `pending@verda.test` (unverified company), `locked@verda.test`.

## Layout

| Path | What |
|---|---|
| `db/schema.sql`, `db/seed.sql` | 15 tables from the ERD; seed = the FE mock data (timestamps relative to import time) |
| `core/` | `ApiServlet` (front controller, 1 transaction per request), `Router`, `Ctx` (session user, role checks), `Sql` (JDBC helper), `Support` (notifications, audit, status rules, rate limiter) |
| `api/` | One class per area: `AuthApi`, `JobApi` (+saved jobs), `ProfileApi`, `CvApi` (+AI summary), `ApplicationApi`, `NotificationApi`, `EmployerApi`, `AdminApi` |
| `webapp/` | The FE, with `js/config.js` switched to `DATA_SOURCE = 'http'` |

## API (all under `/api/v1`, errors are `{code,message,details}`)

Auth: `GET /auth/session`, `POST /auth/login|logout|register`, `GET /users/email-availability`
Public: `GET /categories`, `/skills`, `/jobs`, `/jobs/{id}`, `/jobs/{id}/similar`
Candidate: `/saved-jobs`, `/me`, `/me/ai-consent`, `/cvs`, `/ai/suggest-summary`, `/applications`, `/applications/mine`, `/applications/{id}/withdraw`
Employer: `/employer/jobs|applications|stats`, `PATCH /applications/{id}`, `POST /applications/{id}/interviews`
Admin: `/admin/stats|jobs|companies|users`, `POST /admin/jobs/{id}/approve|reject`, `/admin/companies/{id}/verify|reject`, `/admin/users/{id}/lock|unlock`
Any role: `/notifications`, `/notifications/unread-count`, `PATCH /notifications/{id}`, `POST /notifications/read-all`

## Notes / decisions

- Passwords are BCrypt (jBCrypt). Login is limited to 5 failures / 10 min per email and AI suggestions to 10 / 10 min per user, both in server memory as the ERD says.
- CV template codes are the FE's (`elegant, two_column, minimal, classic`), not the ERD's older names.
- `/ai/suggest-summary` is template-based like the FE mock; replace the block in `CvApi.suggest` to call a real model.
- Non-negotiable jobs must have both salary_min and salary_max (ERD CHECK); the mock FE allowed blanks.
- `POST /demo/reset` is not implemented (the FE only calls it in mock mode).
- The FE has no JSP; JSP is not needed because the pages are static HTML calling the JSON API.
