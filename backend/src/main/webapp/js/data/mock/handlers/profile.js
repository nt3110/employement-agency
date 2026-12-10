import { byId } from '../relations.js';
import {
  clean,
  found,
  markUpdated,
  now,
  numericOrNull,
  requireCondition,
} from './helpers.js';

function getProfile(context) {
  const candidate = context.requireRole('candidate');
  const profile = found(
    context.db.candidate_profiles.find(
      (record) => record.user_id === candidate.id,
    ),
    'Hồ sơ',
  );
  return {
    candidate,
    profile,
    toView: () => ({
      fullName: candidate.full_name,
      email: candidate.email,
      phone: candidate.phone,
      locationId: profile.location_id,
      isSearchable: profile.is_searchable,
      aiConsent: Boolean(profile.ai_consent_at),
    }),
  };
}

function update(context) {
  const { candidate, profile, toView } = getProfile(context);
  const { body, db, commit } = context;
  const fullName = clean(body.fullName);
  const phone = clean(body.phone);
  const locationId = numericOrNull(body.locationId);
  requireCondition(
    fullName && fullName.length <= 150,
    'VALIDATION',
    'Họ tên phải từ 1 đến 150 ký tự.',
    { fullName: 'Nhập họ tên từ 1 đến 150 ký tự.' },
  );
  requireCondition(
    !phone || (/^[+]?\d+$/.test(phone) && phone.length <= 20),
    'VALIDATION',
    'Số điện thoại không hợp lệ.',
    { phone: 'Số điện thoại không hợp lệ.' },
  );
  requireCondition(
    locationId === null || byId(db.categories, locationId)?.type === 'location',
    'VALIDATION',
    'Chọn địa điểm hợp lệ.',
    { locationId: 'Chọn địa điểm hợp lệ.' },
  );
  const timestamp = now();
  Object.assign(candidate, { full_name: fullName, phone: phone || null });
  markUpdated(candidate, candidate.id, timestamp);
  Object.assign(profile, {
    location_id: locationId,
    is_searchable: Boolean(body.isSearchable),
  });
  markUpdated(profile, candidate.id, timestamp);
  return commit(toView());
}

function setAiConsent(context) {
  const { candidate, profile, toView } = getProfile(context);
  const timestamp = now();
  profile.ai_consent_at = context.body.enabled ? timestamp : null;
  markUpdated(profile, candidate.id, timestamp);
  return context.commit(toView());
}

export const profileRoutes = {
  'GET /me': (context) => getProfile(context).toView(),
  'PATCH /me': update,
  'PUT /me/ai-consent': setAiConsent,
};
