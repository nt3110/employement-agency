import { byId, dto, jobCard, rowsSkills } from '../relations.js';
import {
  found,
  normalize,
  paginate,
  requireCondition,
  today,
} from './helpers.js';

export function findJob(db, id) {
  return found(byId(db.jobs, id), 'Tin tuyển dụng');
}

export function visibleJob(db, id) {
  const job = findJob(db, id);
  requireCondition(
    job.status === 'published',
    'NOT_FOUND',
    'Tin không tồn tại hoặc chưa được duyệt.',
  );
  return job;
}

export function jobOpen(job) {
  return (
    job.status === 'published' &&
    (job.deadline == null || job.deadline >= today())
  );
}

const latestFirst = (first, second) =>
  String(second.published_at ?? '').localeCompare(
    String(first.published_at ?? ''),
  );

function search({ db, currentUser, query }) {
  const keyword = normalize(query.keyword);
  const matching = db.jobs.filter((job) => {
    if (!jobOpen(job)) return false;
    if (keyword) {
      const company = byId(db.companies, job.company_id);
      const skillNames = rowsSkills(db, 'job', job.id).map(
        (id) => byId(db.skills, id)?.name,
      );
      if (
        !normalize(
          [job.title, company?.name, ...skillNames].join(' '),
        ).includes(keyword)
      )
        return false;
    }
    return (
      (!query.industryId || job.industry_id === Number(query.industryId)) &&
      (!query.locationId || job.location_id === Number(query.locationId)) &&
      (!query.jobType || String(query.jobType).split(',').includes(job.job_type)) &&
      (!query.jobLevel || String(query.jobLevel).split(',').includes(job.job_level)) &&
      (!query.salaryMin || job.salary_max >= Number(query.salaryMin))
    );
  });

  if (query.sort === 'salary') {
    matching.sort(
      (first, second) =>
        (second.salary_max ?? 0) - (first.salary_max ?? 0) ||
        latestFirst(first, second),
    );
  } else if (query.sort === 'views') {
    matching.sort(
      (first, second) =>
        second.view_count - first.view_count || latestFirst(first, second),
    );
  } else {
    matching.sort(latestFirst);
  }
  return paginate(
    matching.map((job) => jobCard(db, job, currentUser)),
    query,
  );
}

function detail({ db, currentUser, commit }, { id }) {
  const job = visibleJob(db, id);
  job.view_count++;
  // Lượt xem chỉ tăng bộ đếm, không phải chỉnh sửa tin.
  return commit({ ...jobCard(db, job, currentUser), isOpen: jobOpen(job) });
}

function similar({ db, currentUser }, { id }) {
  const job = visibleJob(db, id);
  const inSameIndustry = (candidate) =>
    Number(candidate.industry_id === job.industry_id);
  return db.jobs
    .filter((candidate) => candidate.id !== job.id && jobOpen(candidate))
    .sort(
      (first, second) =>
        inSameIndustry(second) - inSameIndustry(first) ||
        latestFirst(first, second),
    )
    .slice(0, 3)
    .map((candidate) => jobCard(db, candidate, currentUser));
}

export const jobRoutes = {
  'GET /categories': ({ db, query }) =>
    dto(
      db.categories.filter(
        (category) => !query.type || category.type === query.type,
      ),
    ),
  'GET /skills': ({ db }) => dto(db.skills),
  'GET /jobs': search,
  'GET /jobs/:id': detail,
  'GET /jobs/:id/similar': similar,
};
