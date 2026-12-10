import { start } from '../../app.js';
import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { application, savedJob, cv } from '../../services/index.js';
import { canWithdraw } from '../../core/rules.js';
import { link, stats } from '../../components/ui/index.js';
import { applicationTable, interviewList } from '../../components/domain/application-summary.js';
async function dashboard(pageContext) {
  const [apps, saved, cvs] = await Promise.all([application.listMine(), savedJob.listMine(), cv.list()]);
  const upcoming = apps
    .filter((a) => a.nextInterview && canWithdraw(a.status))
    .sort((l, r) => l.nextInterview.scheduledAt.localeCompare(r.nextInterview.scheduledAt));
  pageContext.paint(`<div class="stack-lg">
      <div class="titlebar spread"><div><h1>${t('candidate.dashboard.candidateDashboard')}</h1>
      <p class="muted">${esc(t('candidate.dashboard.trackProgress'))}</p></div>
      ${link(t('ui.findJobsNow'), 'jobs.html', 'primary')}</div>
      ${stats([
        [t('ui.submittedApps'), apps.length, 'send'],
        [t('ui.interviews'), apps.filter((a) => a.status === 'interview').length, 'calendar'],
        [t('nav.saved'), saved.length, 'bookmark'],
        [t('ui.cvsCreated'), cvs.length, 'file'],
      ])}
      <section class="card stack-sm"><div class="spread"><h2>${t('interview.upcoming')}</h2>
      ${link(t('common.viewAll'), 'candidate/applications.html', 'link')}</div>
      ${interviewList(upcoming.slice(0, 3))}</section>
      <section class="card stack-sm"><div class="spread"><h2>${t('candidate.dashboard.recentApplications')}</h2>
      ${link(t('common.viewAll'), 'candidate/applications.html', 'link')}</div>
      ${applicationTable(apps.slice(0, 5))}</section>
      </div>`);
}
void start(dashboard);
