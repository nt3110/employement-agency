import { start } from '../../app.js';
import { $$, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { application } from '../../services/index.js';
import { toast, confirm } from '../../components/ui/index.js';
import { applicationsFull } from '../../components/domain/application-summary.js';
const IN_PROGRESS = ['submitted', 'screening', 'interview', 'offer'];
async function applications(pageContext) {
  const rows = await application.listMine();
  const tabs = [
    ['', t('common.all'), rows],
    ['progress', t('ui.inProgress'), rows.filter((a) => IN_PROGRESS.includes(a.status))],
    ['hired', enumLabel('applicationStatus', 'hired'), rows.filter((a) => a.status === 'hired')],
    ['rejected', enumLabel('applicationStatus', 'rejected'), rows.filter((a) => a.status === 'rejected')],
    ['withdrawn', enumLabel('applicationStatus', 'withdrawn'), rows.filter((a) => a.status === 'withdrawn')],
  ];
  const current = tabs.find(([key]) => key === pageContext.query.status) ?? tabs[0];
  pageContext.paint(`<div class="stack">
      <div class="titlebar"><h1>${t('nav.applications')}</h1><p class="muted">${t('candidate.applications.trackApplicationStatusesAndInterviews')}</p></div>
      <nav class="tabs" aria-label="${t('candidate.applications.filterByStatus')}">${tabs
        .map(([key, label, list]) => `<a class="tab ${key === current[0] ? 'active' : ''}" href="${esc(href('candidate/applications.html', { status: key }))}">${esc(label)} (${list.length})</a>`)
        .join('')}</nav>
      ${applicationsFull(current[2])}</div>`);
  $$('[data-withdraw]', pageContext.main).forEach(
    (b) =>
      (b.onclick = pageContext.action(async () => {
        if (!(await confirm(t('candidate.applications.withdrawApplication'), t('candidate.applications.thisActionCannotBeUndone')))) return;
        await application.withdraw(b.dataset.withdraw);
        toast(t('candidate.applications.applicationWithdrawn'));
        await pageContext.reload();
      })),
  );
}
void start(applications);
