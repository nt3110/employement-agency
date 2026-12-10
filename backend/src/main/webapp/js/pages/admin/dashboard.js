import { start } from '../../app.js';
import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { admin } from '../../services/index.js';
import { link, title, empty, stats, badge } from '../../components/ui/index.js';
async function dashboard(pageContext) {
  const overview = await admin.stats();
  pageContext.paint(
    title(
      t('admin.dashboard.adminOverview'),
      t('admin.dashboard.reviewYourModerationQueuesAndUserAccounts'),
    ) +
      `<div class="stack-lg">
      ${stats([
        [t('job.pendingJobs'), overview.pendingJobs],
        [t('admin.dashboard.pendingCompanies'), overview.pendingCompanies],
        [t('nav.users'), overview.users],
        [t('admin.dashboard.lockedUsers'), overview.lockedUsers],
      ])}
      <div class="grid-2">
      <section class="card stack-sm">
      <h2>
      ${t('admin.dashboard.latestJobsPendingApproval')}</h2>
      ${overview.latestPendingJobs.length ? overview.latestPendingJobs.map((jobEntry) => `<div class="list-item"><div><strong>${esc(jobEntry.title)}</strong><p class="muted">${esc(jobEntry.companyName)}</p></div>${badge('job', 'pending')}</div>`).join('') : empty()}
      <div>
      ${link(t('nav.moderation'), 'admin/moderation.html', 'secondary', {
        tab: 'jobs',
      })}</div>
      </section>
      <section class="card stack-sm">
      <h2>
      ${t('admin.dashboard.companiesPendingVerification')}</h2>
      ${overview.latestPendingCompanies.length ? overview.latestPendingCompanies.map((company) => `<div class="list-item"><div><strong>${esc(company.name)}</strong><p class="muted">${esc(company.ownerName)}</p></div>${badge('company', 'pending')}</div>`).join('') : empty()}
      <div>
      ${link(t('nav.moderation'), 'admin/moderation.html', 'secondary', {
        tab: 'companies',
      })}</div>
      </section>
      </div>
      </div>`,
  );
}
void start(dashboard);
