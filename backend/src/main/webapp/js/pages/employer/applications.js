import { start } from '../../app.js';
import { interviewDialog } from '../../components/domain/interview-modal.js';
import { $, $$, esc, href, formValues } from '../../core/dom.js';
import { t, enumLabel, enumOptions } from '../../core/i18n.js';
import { ApplicationStatus } from '../../core/enums.js';
import { canWithdraw, nextStatusesFor } from '../../core/rules.js';
import { formatDate, formatScore } from '../../core/format.js';
import { application, employer } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  title,
  input,
  select,
  empty,
  table,
  toast,
  modal,
  badge,
  chips,
  starRating,
  setStarRating,
} from '../../components/ui/index.js';
const cap = () => t('common.all');
function viewCv(pageContext, applicationEntry) {
  const snapshot = applicationEntry.cvSnapshot ?? {};
  const dialog = modal(
    applicationEntry.candidateName,
    `<div class="stack">
      <p class="muted">
      ${esc(applicationEntry.candidateEmail)} · ${esc(applicationEntry.jobTitle)}</p>
      <section class="card stack-sm">
      <h3>
      ${esc(snapshot.title ?? 'CV')}</h3>
      <p class="preline">
      ${esc(snapshot.summary ?? '—')}</p>
      ${chips(snapshot.skills ?? [])}</section>
      <section class="stack-sm">
      <h3>
      ${t('application.coverLetter')}</h3>
      <p class="preline">
      ${esc(applicationEntry.coverLetter)}</p>
      </section>
      <section class="stack-sm">
      <h3>
      ${t('employer.applications.interviewHistory')}</h3>
      ${applicationEntry.interviews?.length ? applicationEntry.interviews.map((interviewEntry) => `<p>${esc(formatDate(interviewEntry.scheduledAt, true))} · ${esc(enumLabel('interviewMode', interviewEntry.mode))} · ${esc(interviewEntry.locationOrLink)}${interviewEntry.status === 'cancelled' ? ` · ${esc(t('employer.applications.interviewCancelled'))}` : ''}</p>`).join('') : '<p>—</p>'}</section>
      ${canWithdraw(applicationEntry.status) ? `<div>${btn(t('interview.scheduleTitle'), 'primary', 'data-schedule')}</div>` : ''}</div>`,
  );
  const actionButton = $('[data-schedule]', dialog);
  if (actionButton)
    actionButton.onclick = () => {
      dialog.close();
      interviewDialog(pageContext, applicationEntry);
    };
}
async function applications(pageContext) {
  const query = pageContext.query,
    [rows, jobs] = await Promise.all([
      application.listForEmployer(query),
      employer.listJobs(),
    ]);
  pageContext.paint(
    title(
      t('employer.applications.candidateScreening'),
      t(
        'employer.applications.reviewCvsRateCandidatesAndUpdateApplicationStages',
      ),
    ) +
      `<div class="stack">
      <form id="ats" class="card ats-filters">
      ${select(
        'jobId',
        t('employer.applications.job'),
        jobs.map((j) => [j.id, j.title]),
        {
          value: query.jobId,
          first: cap(),
        },
      )}${input('minScore', t('employer.applications.minimumMatch'), {
        value: query.minScore,
        type: 'number',
        attr: 'min="0" max="100" step="1"',
      })}${select(
        'status',
        t('common.status'),
        enumOptions('applicationStatus', ApplicationStatus),
        {
          value: query.status,
          first: cap(),
        },
      )}
      <div>
      ${submit(t('employer.applications.filter'))}</div>
      </form>
      ${
        rows.length
          ? table(
              [
                t('employer.applications.candidate'),
                t('employer.applications.job2'),
                t('employer.applications.match'),
                t('employer.applications.stage'),
                t('common.rating'),
                t('common.actions'),
              ],
              rows.map((applicationEntry) => {
                const allowed = nextStatusesFor(applicationEntry.status);
                return [
                  `<strong>${esc(applicationEntry.candidateName)}</strong><p class="small-text muted">${esc(applicationEntry.candidateEmail)}</p>`,
                  esc(applicationEntry.jobTitle),
                  esc(formatScore(applicationEntry.matchScore)),
                  badge('application', applicationEntry.status) +
                    (allowed.length
                      ? select(
                          'status_' + applicationEntry.id,
                          t('employer.applications.moveTo'),
                          enumOptions('applicationStatus', allowed),
                          {
                            first: '—',
                            attr: 'data-status="' + applicationEntry.id + '"',
                          },
                        )
                      : ''),
                  starRating(applicationEntry.id, applicationEntry.hrRating),
                  `<div class="row">
      ${btn(t('employer.applications.viewCv'), 'secondary small', 'data-view="' + applicationEntry.id + '"')}${canWithdraw(applicationEntry.status) ? btn(t('interview.schedule'), 'secondary small', 'data-interview="' + applicationEntry.id + '"') : ''}</div>`,
                ];
              }),
            )
          : empty(
              t('employer.applications.noMatchingApplications'),
              t('employer.applications.changeTheFiltersOrTryAgainLater'),
              link(t('common.clearFilters'), 'employer/applications.html'),
            )
      }</div>`,
  );
  $('#ats', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(
      href('employer/applications.html', formValues(event.currentTarget)),
    );
  };
  const get = (id) => rows.find((entry) => entry.id === Number(id));
  $$('[data-view]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = () =>
        viewCv(pageContext, get(actionButton.dataset.view))),
  );
  $$('[data-interview]', pageContext.main).forEach(
    (actionButton) =>
      (actionButton.onclick = () =>
        interviewDialog(pageContext, get(actionButton.dataset.interview))),
  );
  $$('[data-status]', pageContext.main).forEach(
    (element) =>
      (element.onchange = pageContext.action(async () => {
        if (!element.value) return;
        try {
          await application.updateStatus(element.dataset.status, element.value);
        } catch (error) {
          element.value = '';
          throw error;
        }
        toast(t('employer.applications.statusUpdated'));
        await pageContext.reload();
      })),
  );
  $$('[data-rating]', pageContext.main).forEach(
    (element) =>
      (element.onchange = pageContext.action(async () => {
        const old = get(element.dataset.rating).hrRating;
        try {
          await application.rate(element.dataset.rating, Number(element.value));
        } catch (error) {
          setStarRating(element.closest('[data-rating-group]'), old);
          throw error;
        }
        toast(t('employer.applications.ratingSaved'));
        await pageContext.reload();
      })),
  );
}
void start(applications);
