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
} from '../../components/ui/index.js';
import { jobCards, saveButton } from '../../components/domain/job-card.js';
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
  pageContext.paint(`<div class="stack-lg">
      <nav data-i18n-aria="common.breadcrumb"><a href="${esc(href('jobs.html'))}">${t('nav.jobs')}</a> / <span>${esc(jobEntry.title)}</span>
      </nav>
      <div class="split">
      <div class="stack">
      <section class="card stack">
      <div class="job-detail-title">
      <div class="company-logo">
      ${esc(initials(jobEntry.companyName))}</div>
      <div>
      <h1>
      ${esc(jobEntry.title)}</h1>
      <p class="muted">
      ${esc(jobEntry.companyName)} ${jobEntry.companyVerified ? badge('company', 'verified') : ''}</p>
      </div>
      </div>
      <div class="row"><strong class="salary">${esc(formatSalary(jobEntry.salaryMin, jobEntry.salaryMax, jobEntry.isNegotiable))}</strong><span class="muted">${icon('location')} ${esc(jobEntry.locationName)}</span>
      </div>
      </section>
      <section class="card stack">
      <h2>
      ${t('public.jobDetail.requiredSkills')}</h2>
      ${chips(jobEntry.skills)}</section>
      ${[
        [t('job.description'), jobEntry.description],
        [t('job.requirements'), jobEntry.requirements],
        [t('job.benefits'), jobEntry.benefits],
      ]
        .map(
          ([sectionTitle, sectionText]) =>
            `<section class="card stack-sm"><h2>${sectionTitle}</h2><p class="preline">${esc(sectionText)}</p></section>`,
        )
        .join('')}</div>
      <aside class="card stack sticky">
      <h2>
      ${t('public.jobDetail.jobOverview')}</h2>
      <p>
      ${icon('calendar')} ${t('job.deadline')}: ${esc(formatDate(jobEntry.deadline))}</p>
      <p>
      ${esc(enumLabel('jobType', jobEntry.jobType))} · ${esc(enumLabel('jobLevel', jobEntry.jobLevel))} · ${jobEntry.headcount} ${t('public.jobDetail.openings')}</p>
      <p class="muted small-text">
      ${jobEntry.viewCount} ${t('public.jobDetail.views')}</p>
      <div class="row">
      ${btn(jobEntry.hasApplied ? t('application.applied') : !jobEntry.isOpen ? t('public.jobDetail.closed') : t('common.apply'), 'primary', 'data-apply ' + (jobEntry.hasApplied || !jobEntry.isOpen ? 'disabled' : ''))}${saveButton(jobEntry)}</div>
      </aside>
      </div>
      <section class="stack">
      <h2>
      ${t('public.jobDetail.similarJobs')}</h2>
      ${similar.length ? jobCards(similar) : empty()}</section>
      </div>`);
  $('[data-apply]', pageContext.main).onclick = () =>
    void applyDialog(pageContext, jobEntry);
}
void start(jobDetail);
