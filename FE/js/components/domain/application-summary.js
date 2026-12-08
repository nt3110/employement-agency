import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatDate } from '../../core/format.js';
import { canWithdraw } from '../../core/rules.js';
import { btn, link, empty, table, icon, badge } from '../ui/index.js';
const date = (timestamp) => esc(formatDate(timestamp, true));
const rowLink = (applicationEntry) =>
  `<a href="${esc(
    href('job-detail.html', {
      id: applicationEntry.jobId,
    }),
  )}">${esc(applicationEntry.jobTitle)}</a>`;
export function interviewList(rows) {
  return rows.length
    ? rows
        .map(
          (applicationEntry) => `<article class="list-item">
      <div class="date-card">
      ${icon('calendar')}</div>
      <div class="list-main"><strong>${esc(applicationEntry.jobTitle)}</strong>
      <p class="muted">
      ${esc(enumLabel('interviewMode', applicationEntry.nextInterview.mode))} · ${date(applicationEntry.nextInterview.scheduledAt)}</p>
      <p class="small-text muted">
      ${esc(applicationEntry.nextInterview.locationOrLink)}</p>
      </div>
      </article>`,
        )
        .join('')
    : empty(t('component.applicationSummary.noInterviewsYet'));
}
export function applicationTable(rows, can = false) {
  if (!rows.length)
    return empty(
      t('component.applicationSummary.noApplicationsYet'),
      t('component.applicationSummary.findARoleAndSubmitYourApplication'),
      link(t('nav.jobs'), 'jobs.html', 'primary'),
    );
  const heads = [
    t('component.applicationSummary.job'),
    t('component.applicationSummary.company'),
    t('component.applicationSummary.applied'),
    t('common.status'),
    ...(can
      ? [t('component.applicationSummary.interview'), t('common.actions')]
      : []),
  ];
  return table(
    heads,
    rows.map((applicationEntry) => [
      rowLink(applicationEntry),
      esc(applicationEntry.companyName),
      esc(formatDate(applicationEntry.appliedAt)),
      badge('application', applicationEntry.status),
      ...(can
        ? [
            applicationEntry.nextInterview
              ? date(applicationEntry.nextInterview.scheduledAt) +
                ' · ' +
                esc(
                  enumLabel(
                    'interviewMode',
                    applicationEntry.nextInterview.mode,
                  ),
                )
              : '—',
            canWithdraw(applicationEntry.status)
              ? btn(
                  t('component.applicationSummary.withdraw'),
                  'secondary small',
                  'data-withdraw="' + Number(applicationEntry.id) + '"',
                )
              : '—',
          ]
        : []),
    ]),
  );
}
