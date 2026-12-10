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
const stars = (n = 0) => '<span class="stars" aria-label="' + n + '/5">' + [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= n ? 'on' : '') + '">★</i>').join('') + '</span>';
const scoreBar = (v) => `<span class="score"><span class="score-bar"><i style="width:${Math.max(0, Math.min(100, Number(v) || 0))}%"></i></span><span class="mono">${esc(formatScore(v))}</span></span>`;
async function applications(pageContext) {
  const query = pageContext.query,
    [rows, jobs] = await Promise.all([
      application.listForEmployer(query),
      employer.listJobs(),
    ]);
  let selectedId = rows[0]?.id ?? null;
  const get = (id) => rows.find((entry) => entry.id === Number(id));
  function detail(a) {
    if (!a) return `<aside class="card ats-detail">${empty(t('employer.applications.noMatchingApplications'))}</aside>`;
    const snap = a.cvSnapshot ?? {};
    const allowed = nextStatusesFor(a.status);
    return `<aside class="card ats-detail stack">
      <div class="spread"><div><h2>${esc(a.candidateName)}</h2><p class="muted small-text">${esc(a.candidateEmail)} · ${esc(a.jobTitle)}</p></div>
      <div class="big-score"><strong class="mono">${esc(formatScore(a.matchScore))}</strong><small class="muted">${esc(t('employer.applications.match'))}</small></div></div>
      <div class="row">${badge('application', a.status)}${starRating(a.id, a.hrRating)}</div>
      <section class="stack-sm"><h3>${esc(snap.title ?? 'CV')}</h3><p class="preline">${esc(snap.summary ?? '—')}</p>${chips(snap.skills ?? [])}</section>
      <section class="stack-sm"><h3>${t('application.coverLetter')}</h3><p class="preline">${esc(a.coverLetter)}</p></section>
      ${a.interviews?.length ? `<section class="stack-sm"><h3>${t('employer.applications.scheduledInterviews')}</h3>${a.interviews.map((i) => `<p class="small-text mono">${esc(formatDate(i.scheduledAt, true))} · ${esc(enumLabel('interviewMode', i.mode))} · ${esc(i.locationOrLink)}</p>`).join('')}</section>` : ''}
      <div class="form-actions">${allowed.length ? select('status_' + a.id, t('employer.applications.moveTo'), enumOptions('applicationStatus', allowed), { first: '—', attr: 'data-status="' + a.id + '"' }) : ''}${canWithdraw(a.status) ? btn(t('interview.schedule'), 'primary', 'data-interview="' + a.id + '"') : ''}</div>
      </aside>`;
  }
  pageContext.paint(
    title(
      t('employer.applications.candidateScreening'),
      t('employer.applications.reviewCvsRateCandidatesAndUpdateApplicationStages'),
    ) +
      `<div class="stack">
      <form id="ats" class="card ats-filters">
      ${select('jobId', t('employer.applications.job'), jobs.map((j) => [j.id, j.title]), { value: query.jobId, first: cap() })}${input('q', t('ui.candidateName'), { value: query.q })}${input('minScore', t('employer.applications.minimumMatch'), { value: query.minScore, type: 'number', attr: 'min="0" max="100" step="1"' })}${select('status', t('common.status'), enumOptions('applicationStatus', ApplicationStatus), { value: query.status, first: cap() })}
      <div>${submit(t('employer.applications.filter'))}</div>
      </form>
      ${rows.length ? `<div class="ats-layout"><div class="ats-list">${table(
        [t('employer.applications.candidate'), t('employer.applications.match'), t('employer.applications.stage'), t('common.rating'), ''],
        rows.map((a) => [
          `<strong>${esc(a.candidateName)}</strong><p class="small-text muted">${esc(a.jobTitle)}</p>`,
          scoreBar(a.matchScore),
          badge('application', a.status),
          stars(a.hrRating),
          canWithdraw(a.status) ? btn(t('interview.schedule'), 'secondary small', 'data-interview="' + a.id + '"') : '',
        ]),
      )}</div><div id="ats-detail">${detail(get(selectedId))}</div></div>` : empty(t('employer.applications.noMatchingApplications'), t('employer.applications.changeTheFiltersOrTryAgainLater'), link(t('common.clearFilters'), 'employer/applications.html'))}
      </div>`,
  );
  $('#ats', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(href('employer/applications.html', formValues(event.currentTarget)));
  };
  const trs = $$('.ats-list tbody tr', pageContext.main);
  const mark = () => trs.forEach((tr, i) => tr.classList.toggle('selected', rows[i].id === selectedId));
  const bind = () => {
    $$('[data-interview]', pageContext.main).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); interviewDialog(pageContext, get(b.dataset.interview)); }));
    $$('[data-status]', pageContext.main).forEach((element) => (element.onchange = pageContext.action(async () => {
      if (!element.value) return;
      try { await application.updateStatus(element.dataset.status, element.value); } catch (error) { element.value = ''; throw error; }
      toast(t('employer.applications.statusUpdated'));
      await pageContext.reload();
    })));
    $$('[data-rating]', pageContext.main).forEach((element) => (element.onchange = pageContext.action(async () => {
      const old = get(element.dataset.rating).hrRating;
      try { await application.rate(element.dataset.rating, Number(element.value)); } catch (error) { setStarRating(element.closest('[data-rating-group]'), old); throw error; }
      toast(t('employer.applications.ratingSaved'));
      await pageContext.reload();
    })));
  };
  trs.forEach((tr, i) => (tr.onclick = () => { selectedId = rows[i].id; $('#ats-detail', pageContext.main).innerHTML = detail(rows[i]); mark(); bind(); }));
  mark();
  bind();
}
void start(applications);
