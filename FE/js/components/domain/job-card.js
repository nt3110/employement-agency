import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatSalary, formatDate, initials } from '../../core/format.js';
import { icon, chips } from '../ui/index.js';
export function saveButton(job) {
  return `<button class="btn icon secondary" type="button" data-save="${Number(job.id)}" aria-pressed="${!!job.isSaved}" aria-label="${esc(job.isSaved ? t('component.jobCard.unsaveJob') : t('component.jobCard.saveJob'))}" title="${esc(job.isSaved ? t('component.jobCard.unsaveJob') : t('component.jobCard.saveJob'))}">${icon('bookmark')}</button>`;
}
export function jobCard(jobEntry) {
  return `<article class="card job-card">
      <div class="job-head">
      <div class="company-logo">
      ${esc(initials(jobEntry.companyName))}</div>
      <div class="job-info">
      <h3><a href="${esc(
        href('job-detail.html', {
          id: jobEntry.id,
        }),
      )}">${esc(jobEntry.title)}</a>
      </h3>
      <p class="muted small-text">
      ${esc(jobEntry.companyName)} ${jobEntry.companyVerified ? '<span aria-label="Verified">✓</span>' : ''}</p>
      </div>
      ${saveButton(jobEntry)}</div>
      <div class="salary">
      ${esc(formatSalary(jobEntry.salaryMin, jobEntry.salaryMax, jobEntry.isNegotiable))}</div>
      <div class="row muted small-text">
      ${icon('location')} ${esc(jobEntry.locationName)} · ${esc(enumLabel('jobType', jobEntry.jobType))} · ${esc(enumLabel('jobLevel', jobEntry.jobLevel))}</div>
      ${chips(jobEntry.skills.slice(0, 3))}
      <p class="muted small-text">
      ${t('component.jobCard.deadline')}: ${esc(formatDate(jobEntry.deadline))}</p>
      </article>`;
}
export const jobCards = (rows, classes = 'grid-3') =>
  `<div class="${classes}">${rows.map(jobCard).join('')}</div>`;
