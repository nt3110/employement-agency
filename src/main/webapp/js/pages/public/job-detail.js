import { start } from '../../app.js';
import { applyDialog } from '../../components/domain/apply-modal.js';
import { $, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatDate, formatSalary, initials } from '../../core/format.js';
import { job } from '../../services/index.js';
import {
  badge,
  btn,
  link,
  empty,
  icon,
  chips,
  breadcrumb,
} from '../../components/ui/index.js';
import { saveButton } from '../../components/domain/job-card.js';
async function jobDetail(pageContext) {
  const id = Number(pageContext.query.id);
  let jobEntry;
  try {
    jobEntry = await job.getDetail(id);
  } catch (error) {
    if (error.code !== 'NOT_FOUND') throw error;
    pageContext.paint(
      empty(
        t('public.jobDetail.jobPostingDoesNotExistOrHasNot'),
        '',
        link(t('nav.jobs'), 'jobs.html', 'primary'),
      ),
    );
    return;
  }
  const similar = await job.getSimilar(id);
  const info = [
    ['dollar', t('ui.salary'), formatSalary(jobEntry.salaryMin, jobEntry.salaryMax, jobEntry.isNegotiable)],
    ['location', t('ui.location'), jobEntry.locationName],
    ['layers', t('ui.industry'), jobEntry.industryName],
    ['briefcase', t('ui.jobType'), enumLabel('jobType', jobEntry.jobType)],
    ['award', t('ui.level'), enumLabel('jobLevel', jobEntry.jobLevel)],
    ['users', t('ui.openings'), jobEntry.headcount],
    ['calendar', t('ui.deadline'), formatDate(jobEntry.deadline)],
    ['eye', t('ui.views'), Number(jobEntry.viewCount).toLocaleString('en-US')],
  ];
  const section = (heading, text) =>
    `<section class="detail-section"><h2>${heading}</h2>${String(text ?? '').split(/\n+/).filter(Boolean).map((line) => `<p>${esc(line)}</p>`).join('')}</section>`;
  pageContext.paint(`<div class="stack-lg">
      ${breadcrumb([[t('nav.jobs'), 'jobs.html'], [jobEntry.title]])}
      <div class="detail-layout">
      <div class="stack">
      <section class="card stack">
      <div><h1>${esc(jobEntry.title)}</h1>
      <p class="company">${esc(jobEntry.companyName)} ${jobEntry.companyVerified ? `<span class="badge success">${icon('check')}${t('ui.verified')}</span>` : ''}</p></div>
      <dl class="info-grid">${info.map(([i, label, value]) => `<div class="info-item">${icon(i)}<div><dt>${esc(label)}</dt><dd>${esc(value || '—')}</dd></div></div>`).join('')}</dl>
      <div class="row detail-actions">
      ${btn(jobEntry.hasApplied ? t('application.applied') : !jobEntry.isOpen ? t('public.jobDetail.closed') : t('common.apply'), 'primary', 'data-apply ' + (jobEntry.hasApplied || !jobEntry.isOpen ? 'disabled' : ''))}${saveButton(jobEntry, true)}</div>
      </section>
      <section class="card">
      <div class="detail-section"><h2>${t('ui.requiredSkills')}</h2>${chips(jobEntry.skills)}</div>
      ${section(t('ui.jobDescription'), jobEntry.description)}
      ${section(t('ui.candidateRequirements'), jobEntry.requirements)}
      ${section(t('ui.benefits'), jobEntry.benefits)}
      </section>
      </div>
      <aside class="card similar">
      <h2>${t('ui.similarJobs')}</h2>
      ${similar.length ? similar.map((j) => `<a class="similar-item" href="${esc(href('job-detail.html', { id: j.id }))}"><strong>${esc(j.title)}</strong><small class="muted">${esc(j.companyName)} · ${esc(j.locationName)}</small><span class="salary">${esc(formatSalary(j.salaryMin, j.salaryMax, j.isNegotiable))}</span></a>`).join('') : empty()}
      </aside>
      </div>
      </div>`);
  $('[data-apply]', pageContext.main).onclick = () =>
    void applyDialog(pageContext, jobEntry);
}
void start(jobDetail);
