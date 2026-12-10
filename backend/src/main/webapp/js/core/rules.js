import { ATS_PIPELINE, FINAL_APPLICATION_STATUSES } from './enums.js';
export const canWithdraw = (status) =>
  !FINAL_APPLICATION_STATUSES.includes(status);
export function nextStatusesFor(status) {
  const statusIndex = ATS_PIPELINE.indexOf(status);
  return !canWithdraw(status) || statusIndex < 0
    ? []
    : [...ATS_PIPELINE.slice(statusIndex + 1), 'rejected'];
}
export function matchScore(job, cv) {
  const shared = job.filter((id) => cv.includes(id)).length;
  return job.length ? Math.round((shared / job.length) * 10000) / 100 : 0;
}
