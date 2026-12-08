import { byId, jobCard } from '../relations.js';
import { makeRow } from '../schema.js';
import { now } from './helpers.js';
import { visibleJob } from './jobs.js';

function list({ db, requireRole }) {
  const candidate = requireRole('candidate');
  return db.saved_jobs
    .filter((entry) => entry.candidate_id === candidate.id)
    .sort((first, second) => second.saved_at.localeCompare(first.saved_at))
    .map((entry) => byId(db.jobs, entry.job_id))
    .filter((job) => job?.status === 'published')
    .map((job) => jobCard(db, job, candidate));
}

function add({ db, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  const job = visibleJob(db, id);
  if (
    !db.saved_jobs.some(
      (entry) => entry.candidate_id === candidate.id && entry.job_id === job.id,
    )
  ) {
    db.saved_jobs.push(
      makeRow('saved_jobs', {
        candidate_id: candidate.id,
        job_id: job.id,
        saved_at: now(),
      }),
    );
  }
  return commit({ isSaved: true });
}

function remove({ db, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  db.saved_jobs = db.saved_jobs.filter(
    (entry) =>
      !(entry.candidate_id === candidate.id && entry.job_id === Number(id)),
  );
  return commit({ isSaved: false });
}

export const savedJobRoutes = {
  'GET /saved-jobs': list,
  'POST /saved-jobs/:id': add,
  'DELETE /saved-jobs/:id': remove,
};
