import { start } from '../../app.js';
import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { formatDate } from '../../core/format.js';
import { employer } from '../../services/index.js';
import { $, $$ } from '../../core/dom.js';
import { link, title, empty, table, badge } from '../../components/ui/index.js';
async function jobs(pageContext) {
  const rows = await employer.listJobs();
  const tabDefs = [['all', t('common.all'), () => true], ['pending', t('job.pendingJobs'), (r) => r.status === 'pending'], ['open', t('employer.dashboard.openJobs'), (r) => r.status === 'open'], ['rejected', t('ui.rejectedJobs'), (r) => r.status === 'rejected']];
  const tabBar = '<div class="tabs" role="tablist">' + tabDefs.map(([k, label, f], i) => `<button type="button" class="tab${i ? '' : ' active'}" data-tab="${k}">${esc(label)} (${rows.filter(f).length})</button>`).join('') + '</div>';
  pageContext.paint(
    title(
      t('employer.jobs.jobManagement'),
      t('employer.jobs.trackJobListingsAndViewApplications'),
      link(t('nav.post'), 'employer/job-new.html', 'primary'),
    ) +
      (rows.length
        ? tabBar + table(
            [
              t('employer.jobs.title'),
              t('common.status'),
              t('employer.jobs.published'),
              t('job.deadline'),
              t('employer.jobs.views'),
              t('employer.jobs.applicants'),
              t('common.actions'),
            ],
            rows.map((jobEntry) => [
              `<strong>${esc(jobEntry.title)}</strong>${jobEntry.rejectReason ? `<p class="small-text muted">${esc(jobEntry.rejectReason)}</p>` : ''}`,
              badge('job', jobEntry.status),
              esc(formatDate(jobEntry.publishedAt)),
              esc(formatDate(jobEntry.deadline)),
              jobEntry.viewCount,
              jobEntry.applicationCount,
              link(
                t('nav.ats'),
                'employer/applications.html',
                'secondary small',
                {
                  jobId: jobEntry.id,
                },
              ),
            ]),
          )
        : empty(
            t('employer.jobs.youHaveNotPostedAnyJobsYet'),
            '',
            link(t('nav.post'), 'employer/job-new.html', 'primary'),
          )),
  );
  const trs = $$('tbody tr', pageContext.main);
  $$('[data-tab]', pageContext.main).forEach((b) => (b.onclick = () => {
    $$('[data-tab]', pageContext.main).forEach((x) => x.classList.toggle('active', x === b));
    const f = tabDefs.find(([k]) => k === b.dataset.tab)[2];
    trs.forEach((tr, i) => (tr.hidden = !f(rows[i])));
  }));
}
void start(jobs);