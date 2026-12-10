// Literal values from FE v2; no transition functions or validation.
export const UserRole = Object.freeze(['candidate', 'employer', 'admin']);
export const UserStatus = Object.freeze(['active', 'locked']);
export const CompanyStatus = Object.freeze(['pending', 'verified', 'rejected']);
export const CategoryType = Object.freeze(['industry', 'location']);
export const JobType = Object.freeze([
  'full_time',
  'part_time',
  'remote',
  'freelance',
  'internship',
]);
export const JobLevel = Object.freeze([
  'intern',
  'fresher',
  'junior',
  'middle',
  'senior',
  'manager',
]);
export const JobStatus = Object.freeze(['pending', 'published', 'rejected']);
export const ApplicationStatus = Object.freeze([
  'submitted',
  'screening',
  'interview',
  'offer',
  'hired',
  'rejected',
  'withdrawn',
]);
export const InterviewMode = Object.freeze(['online', 'onsite']);
export const CvTemplate = Object.freeze([
  'elegant',
  'two_column',
  'minimal',
  'classic',
]);
export const FINAL_APPLICATION_STATUSES = Object.freeze([
  'hired',
  'rejected',
  'withdrawn',
]);
export const ATS_PIPELINE = Object.freeze([
  'submitted',
  'screening',
  'interview',
  'offer',
  'hired',
]);
export const BADGE = Object.freeze({
  application: Object.freeze({
    submitted: 'neutral',
    screening: 'sage',
    interview: 'warning',
    offer: 'sage-dark',
    hired: 'success',
    rejected: 'danger',
    withdrawn: 'muted',
  }),
  job: Object.freeze({
    pending: 'warning',
    published: 'success',
    rejected: 'danger',
  }),
  company: Object.freeze({
    pending: 'warning',
    verified: 'success',
    rejected: 'danger',
  }),
  user: Object.freeze({
    active: 'success',
    locked: 'danger',
  }),
});
