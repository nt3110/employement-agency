// Dữ liệu giả, chỉ dành cho demo cục bộ. Không nhập mật khẩu thật.
import { makeRow } from '../schema.js';
import { cvSnapshot, rowsSkills } from '../relations.js';
import { matchScore } from '../rules.js';
const MS_PER_DAY = 86400000;
const dateWithOffset = (days = 0) =>
  new Date(Date.now() + days * MS_PER_DAY).toISOString();
const jobTitles = [
  'Senior Product Designer',
  'Frontend React Engineer',
  'Product Manager (B2B SaaS)',
  'Chuyên viên Phân tích Dữ liệu',
  'Kỹ sư Backend (Node.js / Go)',
  'Thực tập sinh Marketing',
  'UX Researcher',
  'Business Analyst',
  'Content Strategist',
  'QA Engineer',
  'Data Engineer',
  'Recruitment Specialist',
  'Mobile Developer',
  'Design Intern',
  'Growth Marketing Lead',
  'Platform Engineer',
  'Product Analyst',
  'Graphic Designer',
  'Talent Partner',
  'Customer Success Specialist',
  'Software Engineer',
  'Data Analyst Intern',
  'Marketing Executive',
  'UI Designer',
  'Full Stack Developer',
  'SEO Specialist',
  'People Operations Associate',
  'Product Operations Lead',
  'React UI Engineer',
  'Visual Designer',
];
const companyNames = [
  'Lotus Digital',
  'Sage Labs',
  'Bamboo Fintech',
  'Mekong Studio',
  'GreenField',
  'Northstar',
];
function seedAudit(
  creatorId,
  creationOffset,
  editorId = creatorId,
  updateOffset = creationOffset,
) {
  return {
    created_by: creatorId,
    created_at: dateWithOffset(creationOffset),
    updated_by: editorId,
    updated_at: dateWithOffset(updateOffset),
  };
}

const demoUser = (id, email, fullName, role, status = 'active') => ({
  id,
  email,
  full_name: fullName,
  role,
  status,
  password_hash: 'Verda123',
  phone: null,
  ...seedAudit(1, -45),
});
const skills = [
  'Figma',
  'UI/UX',
  'Design System',
  'JavaScript',
  'React',
  'TypeScript',
  'SQL',
  'Python',
  'Product Strategy',
  'User Research',
  'Node.js',
  'Go',
  'Data Analysis',
  'SEO',
  'Copywriting',
  'Communication',
  'Git',
  'REST API',
  'HTML',
  'CSS',
  'Canva',
  'Excel',
  'Testing',
  'Agile',
  'Docker',
  'Java',
  'Accessibility',
  'Analytics',
  'Mobile',
  'Project Management',
].map((name, index) => ({
  id: index + 1,
  name,
  ...seedAudit(1, -45),
}));
const users = [
  demoUser(1, 'admin@verda.test', 'Quản trị viên', 'admin'),
  demoUser(2, 'candidate@verda.test', 'Nguyễn Minh Anh', 'candidate'),
  demoUser(3, 'employer@verda.test', 'Trần Gia Huy', 'employer'),
  demoUser(4, 'pending@verda.test', 'Lê Hoàng Linh', 'employer'),
  demoUser(5, 'locked@verda.test', 'Phạm Thu Hà', 'candidate', 'locked'),
  ...Array.from({ length: 15 }, (_, index) =>
    demoUser(
      index + 6,
      'demo' + (index + 6) + '@verda.test',
      [
        'An',
        'Bảo',
        'Chi',
        'Duy',
        'Giang',
        'Hà',
        'Khang',
        'Lan',
        'Mai',
        'Nam',
        'Phúc',
        'Quỳnh',
        'Sơn',
        'Thư',
        'Vy',
      ][index] + ' Nguyễn',
      index >= 11 ? 'employer' : 'candidate',
    ),
  ),
];
const companyCreatorIds = [3, 4, 17, 18, 19, 20];
const companies = companyNames.map((name, index) => {
  const creator = companyCreatorIds[index];
  const status =
    index === 1 || index === 4
      ? 'pending'
      : index === 5
        ? 'rejected'
        : 'verified';
  const hasReview = status !== 'pending';
  const creationOffset = -40 + index;
  const reviewOffset = -30 + index;
  return {
    id: index + 1,
    name,
    status,
    reject_reason: status === 'rejected' ? 'Cần cập nhật hồ sơ.' : null,
    reviewed_by: hasReview ? 1 : null,
    reviewed_at: hasReview ? dateWithOffset(reviewOffset) : null,
    ...seedAudit(
      creator,
      creationOffset,
      hasReview ? 1 : creator,
      hasReview ? reviewOffset : creationOffset,
    ),
  };
});
const companyMembers = companyCreatorIds.map((userId, index) => ({
  user_id: userId,
  company_id: index + 1,
  created_at: companies[index].created_at,
}));
const jobs = jobTitles.map((title, index) => {
  const companyId = index < 7 ? 1 : [1, 3, 4][index % 3];
  const creator = companyCreatorIds[companyId - 1];
  const published = index < 27;
  const reviewed = published || index === 29;
  return {
    id: index + 1,
    title,
    company_id: companyId,
    industry_id: (index % 7) + 1,
    location_id: 101 + (index % 6),
    description:
      'Tham gia một nhóm cộng tác để xây dựng sản phẩm có tác động. Bạn sẽ phối hợp với các bộ phận, chủ động đề xuất cải tiến và góp phần giao sản phẩm đúng tiến độ.',
    requirements:
      'Kỹ năng giao tiếp tốt, chủ động học hỏi và có kinh nghiệm phù hợp với vị trí. Ưu tiên ứng viên có dự án thực tế.',
    benefits:
      'Lịch làm việc linh hoạt, ngân sách học tập, bảo hiểm và lộ trình phát triển rõ ràng.',
    job_type: [
      'full_time',
      'full_time',
      'remote',
      'part_time',
      'freelance',
      'internship',
    ][index % 6],
    job_level: ['senior', 'junior', 'middle', 'junior', 'middle', 'intern'][
      index % 6
    ],
    headcount: 1 + (index % 3),
    salary_min:
      index % 7 === 6
        ? null
        : (index < 3 ? 25 + index * 5 : 8 + (index % 10) * 2) * 1000000,
    salary_max:
      index % 7 === 6
        ? null
        : (index < 3 ? 40 + index * 5 : 15 + (index % 10) * 3) * 1000000,
    is_negotiable: index % 7 === 6,
    deadline: dateWithOffset(index === 23 ? -2 : 18 + (index % 20)).slice(
      0,
      10,
    ),
    status: index >= 27 ? (index === 29 ? 'rejected' : 'pending') : 'published',
    reject_reason: index === 29 ? 'Vui lòng bổ sung yêu cầu.' : null,
    reviewed_by: reviewed ? 1 : null,
    reviewed_at: reviewed ? dateWithOffset(-index) : null,
    published_at: published ? dateWithOffset(-index) : null,
    view_count: 128 + index * 7,
    ...seedAudit(
      creator,
      -index - 1,
      reviewed ? 1 : creator,
      reviewed ? -index : -index - 1,
    ),
  };
});
const candidates = users.filter((user) => user.role === 'candidate');
const cvs = candidates.map((user, index) => ({
  id: index + 1,
  candidate_id: user.id,
  title: index === 0 ? 'Product Designer CV' : 'CV ' + user.full_name,
  template_code: ['elegant', 'two_column', 'minimal', 'classic'][index % 4],
  summary:
    index === 0
      ? 'Product Designer với kinh nghiệm Figma, xây dựng design system và tối ưu trải nghiệm người dùng.'
      : 'Ứng viên chủ động học hỏi và phát triển trong môi trường cộng tác.',
  is_default: true,
  ...seedAudit(user.id, -9, user.id, -4),
}));
cvs.push({
  id: cvs.length + 1,
  candidate_id: 2,
  title: 'UX Research CV',
  template_code: 'minimal',
  summary: 'Tập trung vào nghiên cứu người dùng và thử nghiệm thiết kế.',
  is_default: false,
  ...seedAudit(2, -5, 2, -2),
});
// Tạo bảng nối trước để seed và thao tác nộp đơn dùng chung công thức điểm.
const jobSkills = jobs.flatMap((job, index) =>
  [1, 2, 3].map((offset) => ({
    job_id: job.id,
    skill_id: 1 + ((index * 3 + offset - 1) % skills.length),
  })),
);
const cvSkills = cvs.flatMap((cv, index) => {
  const offsets = [
    [0, 1, 2],
    [0, 1, 3],
    [0, 3, 4],
  ][index % 3];
  return offsets.map((offset) => ({
    cv_id: cv.id,
    skill_id: 1 + ((index * 3 + offset) % skills.length),
  }));
});
const skillDb = { skills, job_skills: jobSkills, cv_skills: cvSkills };
const applications = Array.from({ length: 25 }, (_, index) => {
  const candidateIndex = index < 5 ? 0 : 1 + (index % (candidates.length - 1));
  const candidate = candidates[candidateIndex];
  const cv = cvs[candidateIndex];
  const job = jobs[index];
  const appliedAt = dateWithOffset(-index - 2);
  return {
    id: index + 1,
    job_id: job.id,
    cv_id: cv.id,
    cv_snapshot: cvSnapshot(skillDb, cv, candidate),
    cover_letter:
      'Tôi muốn ứng tuyển vì kinh nghiệm của tôi phù hợp với vị trí này.',
    status: [
      'interview',
      'screening',
      'offer',
      'rejected',
      'submitted',
      'hired',
      'withdrawn',
    ][index % 7],
    match_score: matchScore(
      rowsSkills(skillDb, 'job', job.id),
      rowsSkills(skillDb, 'cv', cv.id),
    ),
    hr_rating: (index % 3) + 2,
    applied_at: appliedAt,
    updated_at: appliedAt,
    updated_by: candidate.id,
  };
});
const seed = {
  users,
  companies,
  company_members: companyMembers,
  skills,
  jobs,
  cvs,
  applications,
  candidate_profiles: candidates.map((user, index) => ({
    user_id: user.id,
    location_id: 101 + (index % 6),
    is_searchable: index % 2 === 0,
    ai_consent_at: index === 0 ? dateWithOffset(-5) : null,
    updated_at: index === 0 ? dateWithOffset(-5) : user.created_at,
    updated_by: user.id,
  })),
  categories: [
    ...[
      'Thiết kế',
      'Công nghệ',
      'Sản phẩm',
      'Dữ liệu',
      'Marketing',
      'Tài chính',
      'Nhân sự',
      'Vận hành',
      'Bán hàng',
      'Chăm sóc khách hàng',
    ].map((name, index) => ({
      id: index + 1,
      name,
      type: 'industry',
      ...seedAudit(1, -45),
    })),
    ...[
      'Hồ Chí Minh',
      'Hà Nội',
      'Đà Nẵng',
      'Cần Thơ',
      'Hải Phòng',
      'Làm từ xa',
      'Bình Dương',
      'Đồng Nai',
      'Huế',
      'Nha Trang',
    ].map((name, index) => ({
      id: 101 + index,
      name,
      type: 'location',
      ...seedAudit(1, -45),
    })),
  ],
  job_skills: jobSkills,
  cv_skills: cvSkills,
  saved_jobs: Array.from({ length: 15 }, (_, index) => ({
    candidate_id: index < 2 ? 2 : candidates[index % candidates.length].id,
    job_id: 8 + index,
    saved_at: dateWithOffset(-index),
  })),
  interviews: [1, 3, 6, 8, 10, 13, 15, 17].map((application_id, index) => ({
    id: index + 1,
    application_id,
    scheduled_at: dateWithOffset(2 + index),
    mode: index % 2 ? 'onsite' : 'online',
    location_or_link:
      index % 2
        ? 'Quận 1, TP. Hồ Chí Minh'
        : 'https://example.com/interview-demo',
    note: 'Trao đổi với nhóm tuyển dụng.',
    ...seedAudit(
      jobs[applications[application_id - 1].job_id - 1].created_by,
      -1,
    ),
  })),
  notifications: Array.from({ length: 20 }, (_, index) => ({
    id: index + 1,
    user_id: index < 7 ? 2 : index < 14 ? 3 : 4,
    title: index % 2 ? 'Cập nhật hồ sơ' : 'Thông báo Verda Jobs',
    message:
      index % 2
        ? 'Có thông tin mới trong hồ sơ ứng tuyển.'
        : 'Kiểm tra trang tổng quan để xem thông tin mới.',
    link_url:
      index < 7 ? 'candidate/applications.html' : 'employer/applications.html',
    is_read: index % 3 === 0,
    created_at: dateWithOffset(-index),
  })),
  audit_logs: Array.from({ length: 15 }, (_, index) => ({
    id: index + 1,
    actor_id: 1,
    action: 'REVIEW_JOB',
    entity_type: 'job',
    entity_id: index + 1,
    detail: '{"status":"published"}',
    ip_address: null,
    created_at: dateWithOffset(-index),
  })),
};

export const fixtures = Object.fromEntries(
  Object.entries(seed).map(([table, rows]) => [
    table,
    rows.map((values) => makeRow(table, values)),
  ]),
);
