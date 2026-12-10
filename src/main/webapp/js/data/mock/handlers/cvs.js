import { CvTemplate } from '../../../core/enums.js';
import { nextId } from '../db.js';
import { byId, cvView } from '../relations.js';
import { makeRow } from '../schema.js';
import {
  clean,
  creationAudit,
  found,
  markUpdated,
  now,
  requireCondition,
} from './helpers.js';

export function ownedCv(db, candidate, id) {
  const cv = found(byId(db.cvs, id), 'CV');
  requireCondition(
    cv.candidate_id === candidate.id,
    'FORBIDDEN',
    'CV không thuộc tài khoản này.',
  );
  return cv;
}

function chooseDefault(db, candidate, preferredCv) {
  for (const cv of db.cvs.filter(
    (entry) => entry.candidate_id === candidate.id,
  )) {
    const becomesDefault = cv.id === preferredCv.id;
    if (cv.is_default !== becomesDefault) {
      cv.is_default = becomesDefault;
      markUpdated(cv, candidate.id);
    }
  }
}

function selectDefault({ db, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  const cv = ownedCv(db, candidate, id);
  chooseDefault(db, candidate, cv);
  return commit(cvView(db, cv));
}

function remove({ db, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  const cv = ownedCv(db, candidate, id);
  requireCondition(
    !db.applications.some((entry) => entry.cv_id === cv.id),
    'CV_IN_USE',
    'Không thể xóa CV đã dùng để ứng tuyển.',
  );
  db.cvs = db.cvs.filter((entry) => entry.id !== cv.id);
  db.cv_skills = db.cv_skills.filter((entry) => entry.cv_id !== cv.id);
  if (cv.is_default) {
    const replacement = db.cvs.find(
      (entry) => entry.candidate_id === candidate.id,
    );
    if (replacement) chooseDefault(db, candidate, replacement);
  }
  return commit({ ok: true });
}

function saveCv({ db, body, requireRole, commit }, { id }) {
  const candidate = requireRole('candidate');
  const hasCvs = db.cvs.some((entry) => entry.candidate_id === candidate.id);
  const timestamp = now();
  const cv = id
    ? ownedCv(db, candidate, id)
    : makeRow('cvs', {
        id: nextId(db.cvs),
        candidate_id: candidate.id,
        ...creationAudit(candidate.id, timestamp),
        is_default: false,
      });
  const title = clean(body.title);
  const summary = clean(body.summary);
  const skillIds = [...new Set((body.skillIds ?? []).map(Number))];
  requireCondition(
    title && title.length <= 150,
    'VALIDATION',
    'Nhập tên CV hợp lệ.',
    { title: 'Nhập tên CV từ 1 đến 150 ký tự.' },
  );
  requireCondition(
    CvTemplate.includes(body.templateCode),
    'VALIDATION',
    'Chọn mẫu CV hợp lệ.',
    { templateCode: 'Chọn mẫu CV hợp lệ.' },
  );
  requireCondition(
    summary.length <= 3000 &&
      skillIds.every((skillId) => byId(db.skills, skillId)),
    'VALIDATION',
    'Tóm tắt hoặc kỹ năng không hợp lệ.',
  );
  Object.assign(cv, {
    title,
    summary,
    template_code: body.templateCode,
  });
  markUpdated(cv, candidate.id, timestamp);
  if (!id) db.cvs.push(cv);
  if (body.isDefault || !hasCvs) chooseDefault(db, candidate, cv);
  db.cv_skills = db.cv_skills
    .filter((entry) => entry.cv_id !== cv.id)
    .concat(
      skillIds.map((skillId) =>
        makeRow('cv_skills', { cv_id: cv.id, skill_id: skillId }),
      ),
    );
  return commit(cvView(db, cv));
}

export const cvRoutes = {
  'GET /cvs': ({ db, requireRole }) => {
    const candidate = requireRole('candidate');
    return db.cvs
      .filter((cv) => cv.candidate_id === candidate.id)
      .map((cv) => cvView(db, cv));
  },
  'GET /cvs/:id': ({ db, requireRole }, { id }) =>
    cvView(db, ownedCv(db, requireRole('candidate'), id)),
  'POST /cvs/:id/default': selectDefault,
  'DELETE /cvs/:id': remove,
  'POST /cvs': saveCv,
  'PUT /cvs/:id': saveCv,
};
