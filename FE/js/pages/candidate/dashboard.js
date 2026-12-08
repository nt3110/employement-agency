import { start } from '../../app.js';
import { t } from '../../core/i18n.js';
import { application, savedJob } from '../../services/index.js';
import { canWithdraw } from '../../core/rules.js';
import { link, title, stats } from '../../components/ui/index.js';
import {
  applicationTable,
  interviewList,
} from '../../components/domain/application-summary.js';
async function dashboard(pageContext) {
  const [apps, saved] = await Promise.all([
    application.listMine(),
    savedJob.listMine(),
  ]);
  const upcoming = apps
    .filter(
      (applicationEntry) =>
        applicationEntry.nextInterview && canWithdraw(applicationEntry.status),
    )
    .sort((left, b) =>
      left.nextInterview.scheduledAt.localeCompare(b.nextInterview.scheduledAt),
    );
  pageContext.paint(
    title(
      t('candidate.dashboard.candidateDashboard'),
      t('candidate.dashboard.welcome') + pageContext.user.fullName,
      link(t('nav.jobs'), 'jobs.html', 'primary'),
    ) +
      `<div class="stack-lg">
      ${stats([
        [t('candidate.dashboard.applications'), apps.length],
        [
          t('candidate.dashboard.interviewing'),
          apps.filter(
            (applicationEntry) => applicationEntry.status === 'interview',
          ).length,
        ],
        [
          t('candidate.dashboard.offers'),
          apps.filter((applicationEntry) => applicationEntry.status === 'offer')
            .length,
        ],
        [t('nav.saved'), saved.length],
      ])}
      <section class="card stack-sm">
      <h2>
      ${t('interview.upcoming')}</h2>
      ${interviewList(upcoming)}</section>
      <section class="stack">
      <div class="spread">
      <h2>
      ${t('candidate.dashboard.recentApplications')}</h2>
      ${link(t('common.viewAll'), 'candidate/applications.html')}</div>
      ${applicationTable(apps.slice(0, 5))}</section>
      </div>`,
  );
}
void start(dashboard);
