import { byId } from '../relations.js';
import { clean, requireCondition } from './helpers.js';
import { AI_KEY, recentUses } from './limits.js';

function suggestSummary({ db, body, requireRole }) {
  const candidate = requireRole('candidate');
  requireCondition(
    db.candidate_profiles.some(
      (profile) => profile.user_id === candidate.id && profile.ai_consent_at,
    ),
    'AI_CONSENT',
    'Bật đồng ý AI trong Hồ sơ cá nhân trước.',
  );
  const quota = recentUses(AI_KEY, candidate.id);
  requireCondition(
    quota.count < 10,
    'AI_LIMIT',
    'Đã dùng 10 lượt trong 10 phút. Hãy thử lại.',
  );
  const skillNames = (body.skillIds ?? [])
    .map((id) => byId(db.skills, id)?.name)
    .filter(Boolean)
    .slice(0, 5);
  const english = body.lang === 'en';
  const target =
    clean(body.title).slice(0, 150) || (english ? 'Candidate' : 'Ứng viên');
  const skills =
    skillNames.join(', ') ||
    (english ? 'communication and teamwork' : 'giao tiếp và làm việc nhóm');
  quota.add();
  return {
    suggestions: english
      ? [
          target +
            ' with a focus on ' +
            skills +
            '. I value measurable results and clear communication.',
          'I bring practical experience in ' +
            skills +
            ' and enjoy improving processes with my team.',
          'As a ' +
            target +
            ', I use ' +
            skills +
            ' to contribute to customer-focused solutions.',
        ]
      : [
          target +
            ' có thế mạnh về ' +
            skills +
            ', chú trọng kết quả và phối hợp rõ ràng.',
          'Tôi vận dụng ' +
            skills +
            ' để cải thiện quy trình và giải quyết vấn đề cùng nhóm.',
          target +
            ' chủ động học hỏi và ứng dụng ' +
            skills +
            ' để tạo ra giá trị cho khách hàng.',
        ],
  };
}

export const aiRoutes = { 'POST /ai/suggest-summary': suggestSummary };
