import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatSalary, formatDate, timeAgo } from '../../core/format.js';
import { icon } from '../ui/index.js';
export function saveButton(job, withLabel = false) {
  const label = job.isSaved
    ? t('component.jobCard.unsaveJob')
    : t('component.jobCard.saveJob');
  return `<button class="${withLabel ? 'btn secondary' : 'save-btn'}" type="button" data-save="${Number(job.id)}" aria-pressed="${!!job.isSaved}" aria-label="${esc(label)}" title="${esc(label)}">${icon('bookmark')}${withLabel ? esc(t('ui.saveJob')) : ''}</button>`;
}
const verified = (job) =>
  job.companyVerified
    ? `<span class="tick" title="${esc(t('ui.verified'))}">${icon('checkCircle')}</span>`
    : '';
const titleLink = (job) =>
  `<a href="${esc(href('job-detail.html', { id: job.id }))}">${esc(job.title)}</a>`;
const salary = (job) =>
  esc(formatSalary(job.salaryMin, job.salaryMax, job.isNegotiable));

/** Search-result card (2 columns). */
export function jobCard(job) {
  const skills = job.skills ?? [];
  return `<article class="card job-card">
      <div class="job-top">
        <div class="job-info"><h3>${titleLink(job)}</h3>
        <p class="company">${esc(job.companyName)} ${verified(job)}</p></div>
        ${saveButton(job)}
      </div>
      <div class="job-meta"><span class="loc">${icon('location')}${esc(job.locationName)}</span>
        <span class="salary">${salary(job)}</span></div>
      <div class="chips"><span class="chip tone">${esc(enumLabel('jobType', job.jobType))}</span>
        <span class="chip tone strong">${esc(enumLabel('jobLevel', job.jobLevel))}</span></div>
      <div class="chips">${skills.slice(0, 3).map((s) => `<span class="chip outline">${esc(s)}</span>`).join('')}${skills.length > 3 ? `<span class="chip outline">+${skills.length - 3}</span>` : ''}</div>
      <p class="job-foot">${esc(t('ui.posted'))} ${esc(timeAgo(job.publishedAt))}</p>
    </article>`;
}

/** Compact card used on the home page and in "Similar jobs". */
export function jobCardCompact(job) {
  return `<article class="card job-card compact">
      <h3>${titleLink(job)}</h3>
      <p class="company">${esc(job.companyName)} ${verified(job)}</p>
      <p class="salary">${salary(job)}</p>
      <div class="chips"><span class="chip tone">${esc(job.locationName)}</span>
        <span class="chip tone">${esc(enumLabel('jobType', job.jobType))}</span></div>
      <p class="job-foot mono">${esc(t('ui.deadlineLabel'))}: ${esc(formatDate(job.deadline))}</p>
    </article>`;
}
export const jobCards = (rows, classes = 'grid-2', renderer = jobCard) =>
  `<div class="${classes}">${rows.map(renderer).join('')}</div>`;
