import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatDate } from '../../core/format.js';
import { canWithdraw } from '../../core/rules.js';
import { btn, link, empty, table, icon, badge } from '../ui/index.js';
const jobUrl = (a) => esc(href('job-detail.html', { id: a.jobId }));
const when = (ts) => esc(formatDate(ts, true));
const modeBadge = (mode) =>
  `<span class="badge ${mode === 'online' ? 'success' : ''}">${esc(enumLabel('interviewMode', mode))}</span>`;
const where = (i) =>
  i.mode === 'online'
    ? `<span class="where">${icon('video')}${esc(String(i.locationOrLink).replace(/^https?:\/\//, ''))}</span>`
    : `<span class="where">${icon('location')}${esc(i.locationOrLink)}</span>`;

export function interviewList(rows) {
  return rows.length
    ? rows
        .map(
          (a) => `<article class="iv-row">
      <div class="iv-who"><strong>${esc(a.jobTitle)}</strong><small class="muted">${esc(a.companyName)}</small></div>
      <div class="iv-when"><span class="mono">${when(a.nextInterview.scheduledAt)}</span>${modeBadge(a.nextInterview.mode)}${where(a.nextInterview)}</div>
      </article>`,
        )
        .join('')
    : empty(t('component.applicationSummary.noInterviewsYet'));
}

/** Dashboard summary table: Position | Company | Applied date | Status. */
export function applicationTable(rows) {
  if (!rows.length)
    return empty(
      t('component.applicationSummary.noApplicationsYet'),
      t('component.applicationSummary.findARoleAndSubmitYourApplication'),
      link(t('nav.jobs'), 'jobs.html', 'primary'),
    );
  return table(
    [t('component.applicationSummary.job'), t('component.applicationSummary.company'), t('component.applicationSummary.applied'), t('common.status')],
    rows.map((a) => [
      `<strong class="cell-title">${esc(a.jobTitle)}</strong>`,
      esc(a.companyName),
      `<span class="mono">${esc(formatDate(a.appliedAt))}</span>`,
      badge('application', a.status),
    ]),
  );
}

/** Full "My applications" table with CV used, interview and actions. */
export function applicationsFull(rows) {
  if (!rows.length)
    return empty(
      t('component.applicationSummary.noApplicationsYet'),
      t('component.applicationSummary.findARoleAndSubmitYourApplication'),
      link(t('nav.jobs'), 'jobs.html', 'primary'),
    );
  return table(
    [
      t('component.applicationSummary.job'),
      t('ui.submittedCv'),
      t('component.applicationSummary.applied'),
      t('common.status'),
      t('component.applicationSummary.interview'),
      t('common.actions'),
    ],
    rows.map((a) => [
      `<strong class="cell-title">${esc(a.jobTitle)}</strong><small class="muted block">${esc(a.companyName)}</small>`,
      esc(a.cvTitle ?? a.cvSnapshot?.title ?? '—'),
      `<span class="mono">${esc(formatDate(a.appliedAt))}</span>`,
      badge('application', a.status),
      a.nextInterview
        ? `<span class="mono small-text">${when(a.nextInterview.scheduledAt)}<br>${esc(enumLabel('interviewMode', a.nextInterview.mode))}</span>`
        : '—',
      `<div class="row-actions"><a class="link-action" href="${jobUrl(a)}">${t('ui.viewJob')}</a>${canWithdraw(a.status) ? `<button type="button" class="link-action danger" data-withdraw="${Number(a.id)}">${t('component.applicationSummary.withdraw')}</button>` : ''}</div>`,
    ]),
  );
}
