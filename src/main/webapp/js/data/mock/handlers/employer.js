import { ApplicationStatus, JobLevel, JobType } from '../../../core/enums.js';
import { nextId } from '../db.js';
import { byId, dto, owner } from '../relations.js';
import { makeRow } from '../schema.js';
import { sortedApplications } from './applications.js';
import {
  audit,
  clean,
  creationAudit,
  numericOrNull,
  requireCondition,
  today,
} from './helpers.js';
import { jobOpen } from './jobs.js';

function jobListing(db, job) {
  return {
    ...dto(job),
    applicationCount: db.applications.filter(
      (application) => application.job_id === job.id,
    ).length,
  };
}

function employerJobs(context) {
  const company = context.employerCompany();
  return context.db.jobs.filter((job) => job.company_id === company.id);
}

function employerApplications(context, jobs = employerJobs(context)) {
  const jobIds = new Set(jobs.map((job) => job.id));
  return context.db.applications.filter((application) =>
    jobIds.has(application.job_id),
  );
}

function listJobs(context) {
  return employerJobs(context)
    .sort((first, second) => second.created_at.localeCompare(first.created_at))
    .map((job) => jobListing(context.db, job));
}

function listApplications(context) {
  const { db, query } = context;
  return sortedApplications(
    db,
    employerApplications(context).filter(
      (application) =>
        (!query.jobId || application.job_id === Number(query.jobId)) &&
        (!query.status || application.status === query.status) &&
        (!query.minScore || application.match_score >= Number(query.minScore)) &&
        (!query.q ||
          (byId(db.users, owner(db, application))?.full_name ?? '')
            .toLowerCase()
            .includes(String(query.q).toLowerCase())),
    ),
  );
}

function stats(context) {
  const company = context.employerCompany();
  const jobs = employerJobs(context);
  const applications = employerApplications(context, jobs);
  return {
    companyStatus: company.status,
    openJobs: jobs.filter(jobOpen).length,
    pendingJobs: jobs.filter((job) => job.status === 'pending').length,
    totalApplications: applications.length,
    pipeline: Object.fromEntries(
      ApplicationStatus.map((status) => [
        status,
        applications.filter((application) => application.status === status)
          .length,
      ]),
    ),
    upcomingInterviews: sortedApplications(context.db, applications)
      .filter((application) => application.nextInterview)
      .sort((first, second) =>
        first.nextInterview.scheduledAt.localeCompare(
          second.nextInterview.scheduledAt,
        ),
      ),
  };
}

function createJob(context) {
  const { db, currentUser, body, commit } = context;
  const company = context.employerCompany();
  requireCondition(
    company.status === 'verified',
    'FORBIDDEN',
    'Công ty phải được xác minh trước khi đăng tin.',
  );

  const title = clean(body.title);
  const description = clean(body.description);
  const requirements = clean(body.requirements);
  const benefits = clean(body.benefits);
  const deadline = clean(body.deadline);
  const headcount = Number(body.headcount);
  const skillIds = [...new Set((body.skillIds ?? []).map(Number))];
  const industryId = Number(body.industryId);
  const locationId = Number(body.locationId);
  const minSalary = body.isNegotiable ? null : numericOrNull(body.salaryMin);
  const maxSalary = body.isNegotiable ? null : numericOrNull(body.salaryMax);

  requireCondition(
    title &&
      title.length <= 200 &&
      [description, requirements, benefits].every(
        (value) => value && value.length <= 6000,
      ),
    'VALIDATION',
    'Nhập đủ tiêu đề, mô tả, yêu cầu và quyền lợi.',
  );
  requireCondition(
    byId(db.categories, industryId)?.type === 'industry' &&
      byId(db.categories, locationId)?.type === 'location' &&
      JobType.includes(body.jobType) &&
      JobLevel.includes(body.jobLevel),
    'VALIDATION',
    'Chọn đủ danh mục, địa điểm, loại hình và cấp bậc.',
  );
  requireCondition(
    Number.isInteger(headcount) && headcount >= 1 && headcount <= 10000,
    'VALIDATION',
    'Số lượng cần từ 1 đến 10.000.',
    { headcount: 'Nhập số lượng từ 1 đến 10.000.' },
  );
  const validDeadline =
    /^\d{4}-\d{2}-\d{2}$/.test(deadline) &&
    !Number.isNaN(Date.parse(deadline)) &&
    new Date(deadline).toISOString().slice(0, 10) === deadline &&
    deadline >= today();
  requireCondition(validDeadline, 'VALIDATION', 'Hạn ứng tuyển không hợp lệ.', {
    deadline: 'Chọn ngày hợp lệ từ hôm nay.',
  });
  const validSalary = (value) =>
    value === null ||
    (Number.isSafeInteger(value) && value >= 0 && value <= 2147483647);
  requireCondition(
    validSalary(minSalary) &&
      validSalary(maxSalary) &&
      (minSalary === null || maxSalary === null || maxSalary >= minSalary),
    'VALIDATION',
    'Lương tối đa không được nhỏ hơn lương tối thiểu.',
    { salaryMax: 'Kiểm tra mức lương tối đa.' },
  );
  requireCondition(
    skillIds.every((skillId) => byId(db.skills, skillId)),
    'VALIDATION',
    'Kỹ năng không hợp lệ.',
  );

  const job = makeRow('jobs', {
    id: nextId(db.jobs),
    company_id: company.id,
    industry_id: industryId,
    location_id: locationId,
    title,
    description,
    requirements,
    benefits,
    job_type: body.jobType,
    job_level: body.jobLevel,
    headcount,
    salary_min: minSalary,
    salary_max: maxSalary,
    is_negotiable: Boolean(body.isNegotiable),
    deadline,
    status: 'pending',
    view_count: 0,
    ...creationAudit(currentUser.id),
  });
  db.jobs.push(job);
  db.job_skills.push(
    ...skillIds.map((skillId) =>
      makeRow('job_skills', { job_id: job.id, skill_id: skillId }),
    ),
  );
  audit(db, currentUser, 'POST_JOB', 'job', job.id);
  return commit(jobListing(db, job));
}

export const employerRoutes = {
  'GET /employer/jobs': listJobs,
  'GET /employer/applications': listApplications,
  'GET /employer/stats': stats,
  'POST /employer/jobs': createJob,
};
