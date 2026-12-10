const camelKey = (text) =>
  text.replace(/_([a-z])/g, (_, char) => char.toUpperCase());

export function dto(value) {
  if (Array.isArray(value)) return value.map(dto);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, field]) => [camelKey(key), dto(field)]),
    );
  }
  return value;
}

export const byId = (rows, id) => rows.find((row) => row.id === Number(id));
export const member = (db, id) =>
  db.company_members.find((entry) => entry.user_id === id);
export const owner = (db, application) =>
  byId(db.cvs, application.cv_id)?.candidate_id;

export function rowsSkills(db, kind, id) {
  const key = kind + '_id';
  return db[kind + '_skills']
    .filter((entry) => entry[key] === id)
    .map((entry) => entry.skill_id);
}

function skillNames(db, ids) {
  return ids.map((id) => byId(db.skills, id)?.name).filter(Boolean);
}

export function jobCard(db, job, user) {
  const company = byId(db.companies, job.company_id);
  return {
    ...dto(job),
    companyName: company?.name ?? '—',
    companyVerified: company?.status === 'verified',
    industryName: byId(db.categories, job.industry_id)?.name ?? '',
    locationName: byId(db.categories, job.location_id)?.name ?? '',
    skills: skillNames(db, rowsSkills(db, 'job', job.id)),
    isSaved: db.saved_jobs.some(
      (entry) => entry.job_id === job.id && entry.candidate_id === user?.id,
    ),
    hasApplied: db.applications.some(
      (entry) => entry.job_id === job.id && owner(db, entry) === user?.id,
    ),
  };
}

export const cvView = (db, cv) => ({
  ...dto(cv),
  skillIds: rowsSkills(db, 'cv', cv.id),
});

export function cvSnapshot(db, cv, candidate) {
  return {
    full_name: candidate.full_name,
    email: candidate.email,
    phone: candidate.phone,
    title: cv.title,
    summary: cv.summary,
    template_code: cv.template_code,
    skills: skillNames(db, rowsSkills(db, 'cv', cv.id)),
  };
}

export function applicationView(db, application) {
  const job = byId(db.jobs, application.job_id);
  const candidate = byId(db.users, owner(db, application));
  const interviews = dto(
    db.interviews.filter((entry) => entry.application_id === application.id),
  ).sort((first, second) =>
    first.scheduledAt.localeCompare(second.scheduledAt),
  );
  return {
    ...dto(application),
    jobTitle: job?.title ?? '—',
    companyName: byId(db.companies, job?.company_id)?.name ?? '—',
    candidateName: application.cv_snapshot?.full_name ?? candidate?.full_name,
    candidateEmail: application.cv_snapshot?.email ?? candidate?.email,
    interviews,
    nextInterview: interviews.find(
      (entry) => new Date(entry.scheduledAt) > new Date(),
    ),
  };
}
