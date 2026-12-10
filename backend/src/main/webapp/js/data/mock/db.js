import applications from './seed/applications.js';
import audit_logs from './seed/audit-logs.js';
import candidate_profiles from './seed/candidate-profiles.js';
import categories from './seed/categories.js';
import companies from './seed/companies.js';
import company_members from './seed/company-members.js';
import cv_skills from './seed/cv-skills.js';
import cvs from './seed/cvs.js';
import interviews from './seed/interviews.js';
import job_skills from './seed/job-skills.js';
import jobs from './seed/jobs.js';
import notifications from './seed/notifications.js';
import saved_jobs from './seed/saved-jobs.js';
import skills from './seed/skills.js';
import users from './seed/users.js';
import { hasExactColumns } from './schema.js';

const fixtures = {
  applications,
  audit_logs,
  candidate_profiles,
  categories,
  companies,
  company_members,
  cv_skills,
  cvs,
  interviews,
  job_skills,
  jobs,
  notifications,
  saved_jobs,
  skills,
  users,
};
const CURRENT_REVISION = 3;
// Các bản mock cũ giữ nguyên dữ liệu, không trộn shape với v3.
const DB_KEY = 'verda_mock_db_v' + CURRENT_REVISION;

function isCurrentShape(data) {
  const tables = Object.keys(fixtures);
  return (
    data &&
    Object.keys(data).length === tables.length &&
    tables.every(
      (table) =>
        Array.isArray(data[table]) &&
        data[table].every((row) => hasExactColumns(table, row)),
    )
  );
}

export function read() {
  try {
    const data = JSON.parse(localStorage.getItem(DB_KEY));
    if (isCurrentShape(data)) return data;
  } catch {
    // Khôi phục seed nếu nội dung localStorage đã bị hỏng.
  }

  const data = structuredClone(fixtures);
  save(data);
  return data;
}

export function save(data) {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

export function reset() {
  localStorage.removeItem(DB_KEY);
}

export const nextId = (rows) => Math.max(0, ...rows.map((row) => row.id)) + 1;
