import { start } from '../../app.js';
import { esc } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { employer } from '../../services/index.js';
import { link, title, stats, badge } from '../../components/ui/index.js';
import { interviewList } from '../../components/domain/application-summary.js';
async function dashboard(pageContext) {
  const overview = await employer.stats(),
    largest = Math.max(1, ...Object.values(overview.pipeline));
  pageContext.paint(
    title(
      t('employer.dashboard.employerOverview'),
      pageContext.user.companyName ?? pageContext.user.fullName,
      link(t('nav.post'), 'employer/job-new.html', 'primary'),
    ) +
      `<div class="stack-lg">
      <div class="row">
      ${badge('company', overview.companyStatus)}<span class="muted">${t('employer.dashboard.companyStatus')}</span>
      </div>
      ${stats([
        [t('employer.dashboard.openJobs'), overview.openJobs],
        [t('job.pendingJobs'), overview.pendingJobs],
        [t('employer.dashboard.totalApplications'), overview.totalApplications],
      ])}
      <div class="grid-2">
      <section class="card stack">
      <h2>
      ${t('employer.dashboard.candidatePipelineByStatus')}</h2>
      <div class="pipeline">
      ${Object.entries(overview.pipeline)
        .map(
          ([
            key,
            count,
          ]) => `<div class="pipeline-row"><span>${esc(enumLabel('applicationStatus', key))}</span><progress class="pipeline-bar" max="${largest}" value="${count}" aria-label="${esc(enumLabel('applicationStatus', key))}"></progress><strong>${count}</strong>
      </div>`,
        )
        .join('')}</div>
      </section>
      <section class="card stack-sm">
      <h2>
      ${t('interview.upcoming')}</h2>
      ${interviewList(overview.upcomingInterviews)}</section>
      </div>
      </div>`,
  );
}
void start(dashboard);
