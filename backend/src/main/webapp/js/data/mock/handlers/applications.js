import { InterviewMode } from '../../../core/enums.js';
import { nextId } from '../db.js';
import {
  applicationView,
  byId,
  cvSnapshot,
  dto,
  owner,
  rowsSkills,
} from '../relations.js';
import { canWithdraw, matchScore, nextStatusesFor } from '../rules.js';
import { makeRow } from '../schema.js';
import { ownedCv } from './cvs.js';
import {
  audit,
  clean,
  creationAudit,
  found,
  markUpdated,
  notify,
  now,
  requireCondition,
} from './helpers.js';
import { findJob, jobOpen, visibleJob } from './jobs.js';

export function sortedApplications(db, applications) {
  return [...applications]
    .sort((first, second) => second.applied_at.localeCompare(first.applied_at))
    .map((application) => applicationView(db, application));
}

function candidateApplications({ db, requireRole }) {
  const candidate = requireRole('candidate');
  return sortedApplications(
    db,
    db.applications.filter(
      (application) => owner(db, application) === candidate.id,
    ),
  );
}

function apply({ db, requireRole, body, commit }) {
  const candidate = requireRole('candidate');
  const job = visibleJob(db, body.jobId);
  const cv = ownedCv(db, candidate, body.cvId);
  const coverLetter = clean(body.coverLetter);
  requireCondition(jobOpen(job), 'CLOSED', 'Tin tuyển dụng đã hết hạn.');
  requireCondition(
    coverLetter.length >= 20 && coverLetter.length <= 5000,
    'VALIDATION',
    'Thư giới thiệu cần từ 20 đến 5.000 ký tự.',
    { coverLetter: 'Nhập từ 20 đến 5.000 ký tự.' },
  );
  const alreadyApplied = db.applications.some(
    (entry) => entry.job_id === job.id && owner(db, entry) === candidate.id,
  );
  requireCondition(!alreadyApplied, 'DUPLICATE', 'Bạn đã ứng tuyển tin này.');

  const timestamp = now();
  const application = makeRow('applications', {
    id: nextId(db.applications),
    job_id: job.id,
    cv_id: cv.id,
    cover_letter: coverLetter,
    cv_snapshot: cvSnapshot(db, cv, candidate),
    status: 'submitted',
    match_score: matchScore(
      rowsSkills(db, 'job', job.id),
      rowsSkills(db, 'cv', cv.id),
    ),
    applied_at: timestamp,
    updated_at: timestamp,
    updated_by: candidate.id,
  });
  db.applications.push(application);
  notify(
    db,
    job.created_by,
    'Hồ sơ ứng tuyển mới',
    'Có ứng viên mới cho tin ' + job.title + '.',
    'employer/applications.html',
  );
  return commit(applicationView(db, application));
}

function withdraw({ db, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  const application = found(byId(db.applications, id), 'Đơn');
  requireCondition(
    owner(db, application) === candidate.id,
    'FORBIDDEN',
    'Bạn không sở hữu đơn này.',
  );
  requireCondition(
    canWithdraw(application.status),
    'CONFLICT',
    'Không thể rút đơn ở trạng thái hiện tại.',
  );
  application.status = 'withdrawn';
  markUpdated(application, candidate.id);
  const job = findJob(db, application.job_id);
  notify(
    db,
    job.created_by,
    'Ứng viên đã rút đơn',
    job.title,
    'employer/applications.html',
  );
  return commit(applicationView(db, application));
}

function employerApplication({ db, employerCompany }, id) {
  const company = employerCompany();
  const application = found(byId(db.applications, id), 'Đơn');
  const job = findJob(db, application.job_id);
  requireCondition(
    job.company_id === company.id,
    'FORBIDDEN',
    'Đơn không thuộc công ty của bạn.',
  );
  return { application, job };
}

function update(context, { id }) {
  const { db, body, commit, currentUser } = context;
  const { application, job } = employerApplication(context, id);
  const changesStatus = body.status !== undefined;
  const changesRating = body.hrRating !== undefined;
  const rating = Number(body.hrRating);
  if (changesStatus) {
    requireCondition(
      nextStatusesFor(application.status).includes(body.status),
      'VALIDATION',
      'Không thể chuyển sang trạng thái này.',
    );
  }
  if (changesRating) {
    requireCondition(
      Number.isInteger(rating) && rating >= 1 && rating <= 5,
      'VALIDATION',
      'Điểm đánh giá từ 1 đến 5.',
    );
  }
  if (changesStatus) {
    application.status = body.status;
    notify(
      db,
      owner(db, application),
      'Đơn đã được cập nhật',
      job.title,
      'candidate/applications.html',
    );
  }
  if (changesRating) application.hr_rating = rating;
  if (changesStatus || changesRating) markUpdated(application, currentUser.id);
  return commit(applicationView(db, application));
}

function scheduleInterview(context, { id }) {
  const { db, currentUser, body, commit } = context;
  const { application, job } = employerApplication(context, id);
  const scheduledAt = new Date(body.scheduledAt);
  const address = clean(body.locationOrLink);
  const note = clean(body.note);
  requireCondition(
    canWithdraw(application.status),
    'VALIDATION',
    'Không thể đặt lịch ở trạng thái hiện tại.',
  );
  requireCondition(
    InterviewMode.includes(body.mode),
    'VALIDATION',
    'Chọn hình thức phỏng vấn.',
    { mode: 'Chọn hình thức phỏng vấn.' },
  );
  requireCondition(
    scheduledAt > new Date(),
    'VALIDATION',
    'Chọn thời gian phỏng vấn trong tương lai.',
    { scheduledAt: 'Chọn thời gian trong tương lai.' },
  );
  requireCondition(
    address && address.length <= 500 && note.length <= 500,
    'VALIDATION',
    'Nhập địa chỉ/link và ghi chú tối đa 500 ký tự.',
    { locationOrLink: 'Nhập địa chỉ hoặc đường dẫn tối đa 500 ký tự.' },
  );

  if (body.mode === 'online') {
    let protocol;
    try {
      protocol = new URL(address).protocol;
    } catch {
      /* báo lỗi bên dưới */
    }
    requireCondition(
      ['http:', 'https:'].includes(protocol),
      'VALIDATION',
      'Link phỏng vấn phải bắt đầu bằng https:// hoặc http://.',
      { locationOrLink: 'Dùng link http:// hoặc https://.' },
    );
  }

  const interview = makeRow('interviews', {
    id: nextId(db.interviews),
    application_id: application.id,
    scheduled_at: scheduledAt.toISOString(),
    mode: body.mode,
    location_or_link: address,
    note: note || null,
    ...creationAudit(currentUser.id),
  });
  db.interviews.push(interview);
  if (nextStatusesFor(application.status).includes('interview')) {
    application.status = 'interview';
    markUpdated(application, currentUser.id, interview.created_at);
  }
  notify(
    db,
    owner(db, application),
    'Lịch phỏng vấn mới',
    job.title,
    'candidate/applications.html',
  );
  audit(db, currentUser, 'SCHEDULE_INTERVIEW', 'interview', interview.id, {
    application_id: application.id,
  });
  return commit(dto(interview));
}

export const applicationRoutes = {
  'GET /applications/mine': candidateApplications,
  'POST /applications': apply,
  'POST /applications/:id/withdraw': withdraw,
  'PATCH /applications/:id': update,
  'POST /applications/:id/interviews': scheduleInterview,
};
