import { start } from '../../app.js';
import { reason } from '../../components/domain/reason-modal.js';
import { $$, esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { formatSalary, formatDate } from '../../core/format.js';
import { admin } from '../../services/index.js';
import {
  btn,
  link,
  title,
  empty,
  toast,
  modal,
  confirm,
  chips,
} from '../../components/ui/index.js';
async function moderation(pageContext) {
  const isJob = pageContext.query.tab !== 'companies',
    rows = await (isJob ? admin.pendingJobs() : admin.pendingCompanies());
  const heading = isJob
    ? t('admin.moderation.jobsPendingApproval')
    : t('admin.moderation.companiesPendingVerification');
  pageContext.paint(
    title(
      t('admin.moderation.contentModeration'),
      t('admin.moderation.approveOrRejectPendingItems'),
    ) +
      `<div class="stack">
      <nav class="tabs" aria-label="${t('nav.moderation')}">${link(
        t('admin.moderation.jobPostings'),
        'admin/moderation.html',
        'secondary ' + (isJob ? 'active' : ''),
        {
          tab: 'jobs',
        },
      )}${link(
        t('admin.moderation.companies'),
        'admin/moderation.html',
        'secondary ' + (!isJob ? 'active' : ''),
        {
          tab: 'companies',
        },
      )}</nav>
      <h2>
      ${heading}</h2>
      ${
        rows.length
          ? rows
              .map(
                (record) => `<section class="card moderation-card">
      <div>
      <h3>
      ${esc(isJob ? record.title : record.name)}</h3>
      <p class="muted">
      ${esc(isJob ? record.companyName : record.ownerName)} · ${esc(formatDate(record.createdAt))}</p>
      </div>
      <div class="row">
      ${btn(t('admin.moderation.details'), 'secondary', 'data-view="' + record.id + '"')}${btn(isJob ? t('admin.moderation.approve') : t('admin.moderation.verify'), 'primary', 'data-approve="' + record.id + '"')}${btn(t('admin.moderation.reject'), 'secondary', 'data-reject="' + record.id + '"')}</div>
      </section>`,
              )
              .join('')
          : empty(
              isJob
                ? t('admin.moderation.noJobsPendingApproval')
                : t('admin.moderation.noCompaniesPendingVerification'),
            )
      }</div>`,
  );
  const get = (id) => rows.find((entry) => entry.id === Number(id));
  $$('[data-view]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = () => {
        const entry = get(actionButton.dataset.view);
        const info = isJob
          ? `<div class="stack">
      <p class="salary">
      ${esc(formatSalary(entry.salaryMin, entry.salaryMax, entry.isNegotiable))}</p>
      <p>
      ${esc(entry.companyName)} · ${esc(entry.submittedBy)} · ${esc(entry.locationName)}</p>
      ${chips(entry.skills)}${[
        [t('admin.moderation.description'), entry.description],
        [t('admin.moderation.requirements'), entry.requirements],
        [t('job.benefits'), entry.benefits],
      ]
        .map(
          ([heading2, text]) =>
            `<section><h3>${heading2}</h3><p class="preline">${esc(text)}</p></section>`,
        )
        .join('')}</div>`
          : `<p>${esc(entry.ownerName)} · ${esc(entry.ownerEmail)}</p><p>${esc(formatDate(entry.createdAt))}</p>`;
        modal(isJob ? entry.title : entry.name, info);
      }),
  );
  $$('[data-approve]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = pageContext.action(async () => {
        const record = get(actionButton.dataset.approve);
        if (
          !(await confirm(
            isJob
              ? t('admin.moderation.approveJob')
              : t('admin.moderation.verifyCompany'),
            isJob ? record.title : record.name,
            {
              danger: false,
            },
          ))
        )
          return;
        if (isJob) await admin.approveJob(record.id);
        else await admin.verifyCompany(record.id);
        toast(
          isJob
            ? t('admin.moderation.jobApproved')
            : t('admin.moderation.companyVerified'),
        );
        await pageContext.reload();
      })),
  );
  $$('[data-reject]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = () =>
        reason(pageContext, isJob, get(actionButton.dataset.reject))),
  );
}
void start(moderation);
