import { start } from '../../app.js';
import { $$ } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { ApplicationStatus } from '../../core/enums.js';
import { application } from '../../services/index.js';
import { link, title, toast, confirm } from '../../components/ui/index.js';
import { applicationTable } from '../../components/domain/application-summary.js';
async function applications(pageContext) {
  const rows = await application.listMine();
  const selectedStatus = ApplicationStatus.includes(pageContext.query.status)
    ? pageContext.query.status
    : '';
  pageContext.paint(
    title(
      t('nav.applications'),
      t('candidate.applications.trackApplicationStatusesAndInterviews'),
    ) +
      `<div class="stack">
      <nav class="tabs" aria-label="${t('candidate.applications.filterByStatus')}">${[
        '',
        ...ApplicationStatus,
      ]
        .map((status) =>
          link(
            status ? enumLabel('applicationStatus', status) : t('common.all'),
            'candidate/applications.html',
            'secondary small ' + (status === selectedStatus ? 'active' : ''),
            {
              status,
            },
          ),
        )
        .join('')}</nav>
      ${applicationTable(selectedStatus ? rows.filter((applicationEntry) => applicationEntry.status === selectedStatus) : rows, true)}</div>`,
  );
  $$('[data-withdraw]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = pageContext.action(async () => {
        if (
          !(await confirm(
            t('candidate.applications.withdrawApplication'),
            t('candidate.applications.thisActionCannotBeUndone'),
          ))
        )
          return;
        await application.withdraw(actionButton.dataset.withdraw);
        toast(t('candidate.applications.applicationWithdrawn'));
        await pageContext.reload();
      })),
  );
}
void start(applications);
