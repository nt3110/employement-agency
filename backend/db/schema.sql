-- Verda Jobs: 15 tables, 3NF, MySQL 8 / InnoDB / utf8mb4 (from the ERD description).
-- All DATETIME values are stored in UTC.
DROP DATABASE IF EXISTS verda_jobs;
CREATE DATABASE verda_jobs CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE verda_jobs;

CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  role ENUM('candidate','employer','admin') NOT NULL,
  status ENUM('active','locked') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  CONSTRAINT fk_users_cb FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_users_ub FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('industry','location') NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  UNIQUE KEY uq_categories (type, name),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE candidate_profiles (
  user_id BIGINT PRIMARY KEY,
  location_id INT NULL,
  is_searchable BOOLEAN NOT NULL DEFAULT FALSE,
  ai_consent_at DATETIME NULL,
  updated_at DATETIME NOT NULL,
  updated_by BIGINT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (location_id) REFERENCES categories(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE companies (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  status ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  reject_reason VARCHAR(500) NULL,
  reviewed_by BIGINT NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  CONSTRAINT chk_company_reason CHECK (status <> 'rejected' OR reject_reason IS NOT NULL),
  FOREIGN KEY (reviewed_by) REFERENCES users(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE company_members (
  user_id BIGINT PRIMARY KEY,
  company_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (company_id) REFERENCES companies(id)
) ENGINE=InnoDB;

CREATE TABLE jobs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  company_id BIGINT NOT NULL,
  industry_id INT NULL,
  location_id INT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  requirements TEXT NULL,
  benefits TEXT NULL,
  job_type ENUM('full_time','part_time','remote','freelance','internship') NOT NULL,
  job_level ENUM('intern','fresher','junior','middle','senior','manager') NOT NULL,
  headcount SMALLINT NOT NULL DEFAULT 1,
  salary_min INT NULL,
  salary_max INT NULL,
  is_negotiable BOOLEAN NOT NULL DEFAULT FALSE,
  deadline DATE NULL,
  status ENUM('pending','published','rejected') NOT NULL DEFAULT 'pending',
  reject_reason VARCHAR(500) NULL,
  reviewed_by BIGINT NULL,
  reviewed_at DATETIME NULL,
  published_at DATETIME NULL,
  view_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NOT NULL,
  updated_by BIGINT NULL,
  CONSTRAINT chk_job_salary CHECK (salary_max IS NULL OR salary_min IS NULL OR salary_max >= salary_min),
  CONSTRAINT chk_job_salary_req CHECK (is_negotiable OR (salary_min IS NOT NULL AND salary_max IS NOT NULL)),
  CONSTRAINT chk_job_headcount CHECK (headcount >= 1),
  CONSTRAINT chk_job_reason CHECK (status <> 'rejected' OR reject_reason IS NOT NULL),
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (industry_id) REFERENCES categories(id),
  FOREIGN KEY (location_id) REFERENCES categories(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id),
  FULLTEXT KEY ft_jobs (title, description, requirements),
  KEY idx_jobs_status_pub (status, published_at)
) ENGINE=InnoDB;

CREATE TABLE job_skills (
  job_id BIGINT NOT NULL,
  skill_id INT NOT NULL,
  PRIMARY KEY (job_id, skill_id),
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id)
) ENGINE=InnoDB;

CREATE TABLE cvs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  candidate_id BIGINT NOT NULL,
  title VARCHAR(150) NOT NULL,
  -- FE templates: elegant, two_column, minimal, classic (validated in the API)
  template_code VARCHAR(50) NOT NULL,
  summary TEXT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidate_profiles(user_id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE cv_skills (
  cv_id BIGINT NOT NULL,
  skill_id INT NOT NULL,
  PRIMARY KEY (cv_id, skill_id),
  FOREIGN KEY (cv_id) REFERENCES cvs(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id)
) ENGINE=InnoDB;

CREATE TABLE saved_jobs (
  candidate_id BIGINT NOT NULL,
  job_id BIGINT NOT NULL,
  saved_at DATETIME NOT NULL,
  PRIMARY KEY (candidate_id, job_id),
  FOREIGN KEY (candidate_id) REFERENCES candidate_profiles(user_id),
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE applications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  job_id BIGINT NOT NULL,
  cv_id BIGINT NOT NULL,
  cover_letter TEXT NOT NULL,
  cv_snapshot JSON NOT NULL,
  status ENUM('submitted','screening','interview','offer','hired','rejected','withdrawn') NOT NULL DEFAULT 'submitted',
  match_score DECIMAL(5,2) NULL,
  hr_rating TINYINT NULL,
  applied_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  updated_by BIGINT NULL,
  CONSTRAINT chk_app_rating CHECK (hr_rating IS NULL OR hr_rating BETWEEN 1 AND 5),
  CONSTRAINT chk_app_score CHECK (match_score IS NULL OR match_score BETWEEN 0 AND 100),
  CONSTRAINT chk_app_letter CHECK (CHAR_LENGTH(cover_letter) >= 20),
  FOREIGN KEY (job_id) REFERENCES jobs(id),
  FOREIGN KEY (cv_id) REFERENCES cvs(id),
  FOREIGN KEY (updated_by) REFERENCES users(id),
  KEY idx_app_job_status (job_id, status)
) ENGINE=InnoDB;

CREATE TABLE interviews (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  application_id BIGINT NOT NULL,
  scheduled_at DATETIME NOT NULL,
  status ENUM('scheduled','cancelled') NOT NULL DEFAULT 'scheduled',
  mode ENUM('online','onsite') NOT NULL,
  location_or_link VARCHAR(500) NOT NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  created_by BIGINT NULL,
  updated_by BIGINT NULL,
  FOREIGN KEY (application_id) REFERENCES applications(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  message VARCHAR(500) NOT NULL,
  link_url VARCHAR(255) NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  KEY idx_notif (user_id, is_read, created_at)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT NULL,
  detail VARCHAR(500) NULL,
  ip_address VARCHAR(45) NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (actor_id) REFERENCES users(id),
  KEY idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB;
