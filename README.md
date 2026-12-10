# Verda Jobs

A job website with 3 roles: candidate, employer, and admin.

## Tech

- Frontend: plain HTML, CSS, and JavaScript (in `backend/src/main/webapp/`)
- Backend: Java 17, Jakarta EE 10 (Servlet), JDBC
- Database: MySQL 8
- Build and run: Maven, Jetty

## Folder structure

```
backend/
  db/                  schema.sql, seed.sql (tables and sample data)
  src/main/java/       API code (vn.verda.api, vn.verda.core)
  src/main/resources/  verda.properties (database settings)
  src/main/webapp/     frontend pages + WEB-INF
ERD-USECASE/           ERD and use cases
```

## Requirements

- JDK 17 or newer
- Maven 3.9 or newer
- MySQL 8

## How to run

1. Create the database (run `schema.sql` first, then `seed.sql`):

```
cd backend
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
```

2. Edit `backend/src/main/resources/verda.properties` to match your computer
   (`db.user`, `db.password`). Do not commit your real password.
3. Start the server:

```
mvn jetty:run
```

4. Open your browser: http://localhost:8080

## Demo accounts

Password for all: `Verda123`

| Role | Email |
|---|---|
| Admin | admin@verda.test |
| Candidate | candidate@verda.test |
| Employer | employer@verda.test |
