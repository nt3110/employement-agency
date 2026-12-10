import { byId, dto, jobCard } from '../relations.js';
import {
  audit,
  clean,
  found,
  markUpdated,
  normalize,
  notify,
  now,
  paginate,
  publicUser,
  requireCondition,
} from './helpers.js';
import { findJob } from './jobs.js';

function pendingJobs(db) {
  return db.jobs
    .filter((job) => job.status === 'pending')
    .map((job) => ({
      ...jobCard(db, job, null),
      submittedBy: byId(db.users, job.created_by)?.full_name ?? '—',
    }));
}

function companyContact(db, company) {
  const creator = byId(db.users, company.created_by);
  const firstMember = db.company_members
    .filter((member) => member.company_id === company.id)
    .sort((first, second) =>
      first.created_at.localeCompare(second.created_at),
    )[0];
  return creator ?? byId(db.users, firstMember?.user_id);
}

function pendingCompanies(db) {
  return db.companies
    .filter((company) => company.status === 'pending')
    .map((company) => {
      const owner = companyContact(db, company);
      return {
        ...dto(company),
        ownerName: owner?.full_name ?? '—',
        ownerEmail: owner?.email ?? '—',
      };
    });
}

function stats({ db }) {
  const jobs = pendingJobs(db);
  const companies = pendingCompanies(db);
  return {
    pendingJobs: jobs.length,
    pendingCompanies: companies.length,
    openJobs: db.jobs.filter((j) => j.status === 'open').length,
    users: db.users.length,
    lockedUsers: db.users.filter((user) => user.status === 'locked').length,
    latestPendingJobs: jobs.slice(0, 5),
    latestPendingCompanies: companies.slice(0, 5),
  };
}

function listUsers({ db, query }) {
  const search = normalize(query.q);
  const matching = db.users.filter(
    (user) =>
      (!search ||
        normalize(user.full_name + ' ' + user.email).includes(search)) &&
      (!query.status || user.status === query.status) &&
      (!query.role || user.role === query.role),
  );
  return paginate(
    matching.map((user) => publicUser(db, user)),
    query,
  );
}

function setUserLock({ db, currentUser, commit }, id, locked) {
  const user = found(byId(db.users, id), 'Người dùng');
  requireCondition(
    user.id !== currentUser.id,
    'FORBIDDEN',
    'Không thể tự khóa tài khoản.',
  );
  user.status = locked ? 'locked' : 'active';
  markUpdated(user, currentUser.id);
  audit(db, currentUser, locked ? 'LOCK' : 'UNLOCK', 'user', user.id);
  return commit(publicUser(db, user));
}

function review({ db, currentUser, body, commit }, id, isJob, decision) {
  const target = isJob
    ? findJob(db, id)
    : found(byId(db.companies, id), 'Công ty');
  requireCondition(
    target.status === 'pending',
    'CONFLICT',
    'Mục này không còn ở trạng thái chờ.',
  );
  const reason = clean(body.reason);
  const rejected = decision === 'reject';
  requireCondition(
    !rejected || (reason && reason.length <= 500),
    'VALIDATION',
    'Nhập lý do tối đa 500 ký tự.',
    { reason: 'Nhập lý do dài từ 1 đến 500 ký tự.' },
  );

  target.status = rejected ? 'rejected' : isJob ? 'published' : 'verified';
  target.reviewed_by = currentUser.id;
  target.reviewed_at = now();
  target.reject_reason = rejected ? reason : null;
  markUpdated(target, currentUser.id, target.reviewed_at);
  if (isJob && !rejected) target.published_at = target.reviewed_at;

  audit(
    db,
    currentUser,
    decision.toUpperCase(),
    isJob ? 'job' : 'company',
    target.id,
    { reason },
  );
  notify(
    db,
    isJob ? target.created_by : companyContact(db, target)?.id,
    'Kết quả kiểm duyệt',
    target.title ?? target.name,
    isJob ? 'employer/jobs.html' : 'employer/dashboard.html',
  );
  return commit(dto(target));
}

const adminOnly = (handler) => (context, params) => {
  context.requireRole('admin');
  return handler(context, params);
};

export const adminRoutes = {
  'GET /admin/stats': adminOnly(stats),
  'GET /admin/jobs': adminOnly(({ db }) => pendingJobs(db)),
  'GET /admin/companies': adminOnly(({ db }) => pendingCompanies(db)),
  'GET /admin/users': adminOnly(listUsers),
  'POST /admin/users/:id/lock': adminOnly((context, { id }) =>
    setUserLock(context, id, true),
  ),
  'POST /admin/users/:id/unlock': adminOnly((context, { id }) =>
    setUserLock(context, id, false),
  ),
  'POST /admin/jobs/:id/approve': adminOnly((context, { id }) =>
    review(context, id, true, 'approve'),
  ),
  'POST /admin/jobs/:id/reject': adminOnly((context, { id }) =>
    review(context, id, true, 'reject'),
  ),
  'POST /admin/companies/:id/verify': adminOnly((context, { id }) =>
    review(context, id, false, 'verify'),
  ),
  'POST /admin/companies/:id/reject': adminOnly((context, { id }) =>
    review(context, id, false, 'reject'),
  ),
};
