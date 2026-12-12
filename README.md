# Verda Jobs

Verda Jobs is an employment agency web application (course topic Q). Candidates search jobs,
build CVs and apply. Employers post jobs, screen applicants and schedule interviews. Admins
verify companies, moderate job posts and manage user accounts.

![Home page](docs/screenshots/01-home.jpeg)

## Contents

1. [Team](#team)
2. [Technology stack](#technology-stack)
3. [Prerequisites](#prerequisites)
4. [Setup](#setup)
5. [Environment variables](#environment-variables)
6. [Run locally](#run-locally)
7. [Tests](#tests)
8. [Live demo and test accounts](#live-demo-and-test-accounts)
9. [Screenshots](#screenshots)
10. [Known issues and limitations](#known-issues-and-limitations)
11. [Project structure](#project-structure)
12. [Database diagram (ERD)](#database-diagram-erd)

## Team

| Member | Student ID | Role |
|---|---|---|
| Nguyễn Trần Minh Thư | ITITWE24025 | Report, slides, testing |
| Nguyễn Thùy Bích Na | ITITWE24057 | Use cases, ERD, UI design (Figma), frontend |
| Trần Khánh Huy | ITCSIU21185 | Backend, report sections 5–7 |

## Technology stack

| Layer | Technology | Version |
|---|---|---|
| Language | Java | 17 |
| Web API | Jakarta Servlet (Jakarta EE 10), JSON REST under `/api/v1` | 6.0.0 |
| Server | Tomcat 10.1 or Jetty (`mvn jetty:run`) locally; Jetty 12 on Render (`backend/render-build.sh`) | 10.1 / 12.0 |
| Database | MySQL (InnoDB, utf8mb4) | 8.0 |
| DB access | Plain JDBC + HikariCP connection pool | HikariCP 5.1.0 |
| JDBC driver | mysql-connector-j | 8.4.0 |
| JSON | Gson | 2.11.0 |
| Password hashing | jBCrypt (BCrypt, cost 10) | 0.4 |
| Logging | slf4j-simple | 2.0.13 |
| Build | Maven, WAR packaging | 3.9+ |
| Frontend | HTML, CSS, vanilla JavaScript (ES modules), no build step | – |

## Prerequisites

- JDK 17 or newer (`java -version`)
- Maven 3.9 or newer (`mvn -v`)
- MySQL 8.0 server and the `mysql` command-line client
- A current Chrome, Edge, Firefox or Safari

## Setup

1. **Get the code**

   ```bash
   git clone <repository-url>
   cd employement-agency/backend
   ```

2. **Create the database.** `schema.sql` drops and recreates the `verda_jobs` database, then
   `seed.sql` loads the demo data:

   ```bash
   mysql -u root -p < db/schema.sql
   mysql -u root -p < db/seed.sql
   ```

   On Windows PowerShell, `<` does not work. Use `cmd`, or:

   ```powershell
   Get-Content db\schema.sql -Raw | mysql -u root -p
   Get-Content db\seed.sql -Raw | mysql -u root -p
   ```

   **Upgrading a database created before the interview-status change?** Run the migration
   once instead of recreating the database:

   ```bash
   mysql -u root -p < db/migrations/interview_status.sql
   ```

3. **Point the app at your database** with the environment variables below. In Git,
   `verda.properties` has an empty `db.password`; give the password with `DB_PASSWORD`
   (environment variable or `-DDB_PASSWORD=...`), never in a committed file.

## Environment variables

Each setting is read first from a Java system property (`-DNAME=value`), then from an
environment variable, then from `backend/src/main/resources/verda.properties`.

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `DB_URL` | Yes | `jdbc:mysql://localhost:3306/verda_jobs?characterEncoding=UTF-8&connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true&allowPublicKeyRetrieval=true&useSSL=false` | JDBC URL. Keep `connectionTimeZone=UTC`: all times are stored in UTC. |
| `DB_USER` | Yes | `root` | Database user |
| `DB_PASSWORD` | Yes | – | Database password |
| `APP_ZONE` | No | `Asia/Ho_Chi_Minh` | Time zone used for "today" (job deadlines) |

## Run locally

From `backend/`:

```bash
# macOS / Linux
export DB_USER=root DB_PASSWORD='your-password'
mvn jetty:run
```

```powershell
# Windows PowerShell
$env:DB_USER="root"; $env:DB_PASSWORD="your-password"
mvn jetty:run
```

Open http://localhost:8080/. To use another port: `mvn jetty:run -Djetty.http.port=8081`.

To deploy on Tomcat 10.1 instead: `mvn package`, then copy `target/ROOT.war` into Tomcat's
`webapps/`. It must be deployed as `ROOT` (site root), because `js/config.js` sets
`API_BASE = '/api/v1'` and the frontend calls `/api/v1`
from the root of the domain. Tomcat 9 does not work (it uses `javax`, not `jakarta`).

More detail: [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Tests

There are no automated tests yet (`backend/src/test` does not exist), so `mvn test` only
compiles the code. Before a release, check these flows by hand with the test accounts:

1. Register a candidate and an employer; a duplicate email is refused.
2. Log in with a wrong password 5 times: login for that email is blocked for 10 minutes.
3. Candidate: search with filters, save a job, create a CV, apply, withdraw.
4. Employer (verified company): post a job; it waits for admin approval.
5. Admin: approve the job; it appears in the public job list.
6. Employer: move an application through the stages and schedule an interview.
7. Candidate withdraws: the interview disappears from both dashboards.
8. Admin locks a user: that user is logged out on the next request.

## Live demo and test accounts

Live demo: **https://employement-agency.onrender.com/** (Render, HTTPS). The free instance
sleeps when idle, so the first request can take about a minute.

On Render the app is built and started by `backend/render-build.sh` (JDK 17, Maven, Jetty 12,
`ROOT.war`). `DB_URL`, `DB_USER`, `DB_PASSWORD` and `APP_ZONE` are set in the Render service's
Environment page; the MySQL 8 database is hosted separately. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for a VPS setup with Tomcat 10.1 and Nginx.

All demo accounts use the password **`Verda123`** (loaded by `seed.sql`).

| Role | Email | Notes |
|---|---|---|
| Admin | `admin@verda.test` | Moderation, user management |
| Candidate | `candidate@verda.test` | Has CVs, applications and interviews |
| Employer | `employer@verda.test` | Company "Lotus Digital", verified |
| Employer | `pending@verda.test` | Company "Sage Labs", waiting for verification (cannot post jobs) |
| Candidate | `locked@verda.test` | Locked account, login is refused |

## Screenshots

| | |
|---|---|
| ![Job search](docs/screenshots/02-job-search.jpeg) Job search with filters | ![Job detail](docs/screenshots/03-job-detail.jpeg) Job detail and apply |
| ![Candidate dashboard](docs/screenshots/04-candidate-dashboard.jpeg) Candidate dashboard | ![CV builder](docs/screenshots/05-candidate-cvs.jpeg) CV builder |
| ![Employer dashboard](docs/screenshots/06-employer-dashboard.jpeg) Employer dashboard | ![Applicant screening](docs/screenshots/07-employer-applications.jpeg) Applicant screening |
| ![Admin moderation](docs/screenshots/08-admin-moderation.jpeg) Admin moderation | 

## Known issues and limitations

- No automated tests yet.
- No CSRF token; the session cookie has no `SameSite` attribute.
- Login rate limiting is per email only and kept in server memory (reset on restart).
- Employers cannot edit or delete a job after posting; there is no soft delete.
- Users cannot change their password; employers and admins have no profile page.
- Page size is fixed (default 8, max 50); only job search and the admin user list are paginated.
- The "AI summary" suggestion is template-based, not a real AI model.
- No scheduled jobs (expired jobs are hidden by date checks, not closed automatically).
- No Docker setup. The free Render instance sleeps when idle (slow first request).
- The app must be deployed at the site root (`ROOT`), because `API_BASE` is fixed to `/api/v1`.

## Project structure

```
README.md
backend/
  README.md            Backend setup and API overview
  pom.xml
  db/
    schema.sql         Creates the 15 tables
    seed.sql           Demo data
    migrations/        Upgrade scripts for existing databases
    ER-diagram.png     Database diagram (crow's foot notation)
  src/main/java/       vn.verda.core (servlet, router, JDBC), vn.verda.api (endpoints)
  src/main/resources/  verda.properties (local defaults)
  src/main/webapp/     Frontend source (HTML, CSS, JS) + WEB-INF
frontend/
  README.md            Frontend guide (the code is in backend/src/main/webapp/)
docs/
  screenshots/         Images used in this README
```

## Database diagram (ERD)

![ERD](backend/db/ER-diagram.png)

- Image: `backend/db/ER-diagram.png` (crow's foot notation, 15 tables).
- The tables, columns and constraints are defined in `backend/db/schema.sql`. After changing
  `schema.sql`, update the diagram so the two stay the same.
