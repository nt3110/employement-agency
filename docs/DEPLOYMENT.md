# Verda Jobs – Deployment Guide

Verda Jobs is one Java web application (a WAR file with the frontend inside) plus a MySQL 8 database.
In production the WAR runs on **Apache Tomcat 10.1** (Jakarta EE 10, Java 17), behind **Nginx** for HTTPS.

```
Browser ──HTTPS──> Nginx (port 443) ──> Tomcat 10.1 (port 8080, ROOT.war) ──> MySQL 8 (port 3306)
```

## Contents

1. [Requirements](#1-requirements)
2. [Install Java, MySQL and Maven](#2-install-java-mysql-and-maven)
3. [Create the database](#3-create-the-database)
4. [Install Tomcat 10.1](#4-install-tomcat-101)
5. [Configure the app](#5-configure-the-app)
6. [Build and deploy](#6-build-and-deploy)
7. [HTTPS with Nginx and Let's Encrypt](#7-https-with-nginx-and-lets-encrypt)
8. [Update to a new version](#8-update-to-a-new-version)
9. [Database tasks](#9-database-tasks)
10. [Logs and health check](#10-logs-and-health-check)
11. [Troubleshooting](#11-troubleshooting)
12. [Before going live](#12-before-going-live)

## 1. Requirements

- A Linux server (a VPS). Ubuntu 22.04 or 24.04 is used below. 1 vCPU and 2 GB RAM are enough for the demo.
  Free options for students: Oracle Cloud Free Tier, AWS EC2 Free Tier, Azure for Students, Google Cloud credits.
- SSH access to the server, and ports 22, 80 and 443 open.
- A domain name pointing to the server's IP address (needed for HTTPS).

## 2. Install Java, MySQL and Maven

```bash
sudo apt update
sudo apt install -y openjdk-17-jdk mysql-server maven git
java -version    # must show 17 or newer
```

## 3. Create the database

Get the code, then create the database and load the demo data. `schema.sql` drops and recreates
the `verda_jobs` database.

```bash
git clone <repository-url> verda-jobs
cd verda-jobs/backend
sudo mysql < db/schema.sql
sudo mysql < db/seed.sql
```

Create a MySQL user for the app that can only use this database (do not let the app use `root`):

```bash
sudo mysql -e "CREATE USER 'verda'@'localhost' IDENTIFIED BY 'your-strong-password';
GRANT ALL PRIVILEGES ON verda_jobs.* TO 'verda'@'localhost';"
```

## 4. Install Tomcat 10.1

Download the latest **10.1** `.tar.gz` ("Core") from https://tomcat.apache.org/download-10.cgi, then:

```bash
sudo mkdir -p /opt/tomcat
sudo tar xzf apache-tomcat-10.1.*.tar.gz -C /opt/tomcat --strip-components=1
sudo rm -rf /opt/tomcat/webapps/*
```

Use Tomcat **10.1**. Tomcat 9 does not work: it uses `javax.servlet`, this app uses `jakarta.servlet`.

## 5. Configure the app

The app reads its settings from environment variables. The list is also in [`.env.example`](../.env.example).

| Variable | Required | Example |
|---|---|---|
| `DB_URL` | Yes | `jdbc:mysql://localhost:3306/verda_jobs?characterEncoding=UTF-8&connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true&allowPublicKeyRetrieval=true&useSSL=false` |
| `DB_USER` | Yes | `verda` |
| `DB_PASSWORD` | Yes | the password from step 3 |
| `APP_ZONE` | No | `Asia/Ho_Chi_Minh` (time zone for "today", used for job deadlines) |

Keep `connectionTimeZone=UTC` in `DB_URL`: the app stores every time in UTC.

Tomcat loads environment variables from `/opt/tomcat/bin/setenv.sh`. Create it:

```bash
sudo nano /opt/tomcat/bin/setenv.sh
```

```bash
export DB_URL='jdbc:mysql://localhost:3306/verda_jobs?characterEncoding=UTF-8&connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true&allowPublicKeyRetrieval=true&useSSL=false'
export DB_USER='verda'
export DB_PASSWORD='your-strong-password'
export APP_ZONE='Asia/Ho_Chi_Minh'
```

```bash
sudo chmod 750 /opt/tomcat/bin/setenv.sh
```

The real password lives only in this file on the server. It is never committed to Git.

## 6. Build and deploy

```bash
cd ~/verda-jobs/backend
mvn -B package -DskipTests
sudo cp target/ROOT.war /opt/tomcat/webapps/ROOT.war
sudo /opt/tomcat/bin/startup.sh
```

The file must be named **`ROOT.war`** so the app runs at the site root: the frontend calls `/api/v1`
from the root of the domain.

Check it (a JSON list means the app and the database both work):

```bash
curl http://localhost:8080/api/v1/categories
```

Then open `http://<server-ip>:8080/` and log in with a test account from the main README.

## 7. HTTPS with Nginx and Let's Encrypt

Login uses a session cookie, so the public site must use HTTPS. Nginx receives the traffic on
ports 80/443 and passes it to Tomcat on port 8080.

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo nano /etc/nginx/sites-available/verda
```

```nginx
server {
    listen 80;
    server_name jobs.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/verda /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d jobs.example.com
```

Certbot gets a free certificate, switches the site to HTTPS and renews it automatically.
Then block port 8080 from outside, so the app is only reached through Nginx:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

## 8. Update to a new version

```bash
cd ~/verda-jobs
git pull
cd backend
mvn -B package -DskipTests
sudo cp target/ROOT.war /opt/tomcat/webapps/ROOT.war
```

Tomcat notices the new file and redeploys it within a few seconds. The database is not touched.
If the release adds a file in `backend/db/migrations/`, run it (next section).

## 9. Database tasks

**Back up** (run daily, for example from cron, and copy the file off the server):

```bash
sudo mysqldump --single-transaction verda_jobs > backup-$(date +%F).sql
```

**Restore:**

```bash
sudo mysql verda_jobs < backup-2026-12-12.sql
```

**Run a migration** on an existing database (each file in `backend/db/migrations/` once, in number order):

```bash
sudo mysql < backend/db/migrations/006_interview_status.sql
```

**Reset to the demo data** (deletes everything):

```bash
sudo mysql < backend/db/schema.sql
sudo mysql < backend/db/seed.sql
```

## 10. Logs and health check

| What | Where |
|---|---|
| Tomcat start-up and errors | `/opt/tomcat/logs/catalina.out` |
| Application errors (HTTP 500, with the request path) | `/opt/tomcat/logs/localhost.<date>.log` |
| MySQL | `/var/log/mysql/error.log` |
| Health check | `curl -f http://localhost:8080/api/v1/categories` |

Follow a log live: `tail -f /opt/tomcat/logs/catalina.out`.

## 11. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Every API call returns `503` "Không kết nối được cơ sở dữ liệu" | Wrong `DB_URL`, `DB_USER` or `DB_PASSWORD` in `setenv.sh`, or MySQL is not running (`sudo systemctl status mysql`). Restart Tomcat after editing `setenv.sh`. |
| Every API call returns `500`, log says `No suitable driver` | The build is missing the fix in `Database.java` (`setDriverClassName`). Pull the latest code and rebuild. |
| Pages load but API calls return `404` | The WAR is not deployed as `ROOT`. Rename it to `ROOT.war`. |
| Tomcat log shows `javax.servlet` errors, app does not start | Tomcat 9 is installed; use Tomcat 10.1. |
| `Address already in use` on start | Another program uses port 8080 (`sudo lsof -i :8080`). Stop it or change Tomcat's port in `conf/server.xml`. |
| Login works, then is lost on the next page | The site is opened through two different addresses (IP and domain, or two ports). Always use one URL. |
| Changes to `schema.sql` not visible | `schema.sql` only runs when you run it. Use a migration for an existing database. |

## 12. Before going live

- [ ] Strong password for the `verda` MySQL user; none of the example values
- [ ] HTTPS works and port 8080 is not open to the outside
- [ ] Demo accounts removed or their passwords changed (all use `Verda123`)
- [ ] Daily database backup scheduled, and a restore tested once
- [ ] Live URL added to the main `README.md`
