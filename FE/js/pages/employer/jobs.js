import { start } from '../../app.js';
import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { formatDate } from '../../core/format.js';
import { employer } from '../../services/index.js';
import { link, title, empty, table, badge } from '../../components/ui/index.js';
async function jobs(pageContext) {
  const rows = await employer.listJobs();
  pageContext.paint(
    title(
      t('employer.jobs.jobManagement'),
      t('employer.jobs.trackJobListingsAndViewApplications'),
      link(t('nav.post'), 'employer/job-new.html', 'primary'),
    ) +
      (rows.length
        ? table(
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
}
void start(jobs);
