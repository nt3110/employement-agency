import { start } from '../../app.js';
import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatSalary, timeAgo } from '../../core/format.js';
import { savedJob } from '../../services/index.js';
import { link, empty, icon } from '../../components/ui/index.js';
import { saveButton } from '../../components/domain/job-card.js';
const card = (j) => {
  const open = j.isOpen !== false;
  const skills = j.skills ?? [];
  return `<article class="card job-card ${open ? '' : 'expired'}">
    <div class="job-top"><div class="job-info"><h3><a href="${esc(href('job-detail.html', { id: j.id }))}">${esc(j.title)}</a></h3>
    <p class="company">${esc(j.companyName)} ${j.companyVerified ? `<span class="tick">${icon('checkCircle')}</span>` : ''}</p></div>${saveButton({ ...j, isSaved: true })}</div>
    <div class="job-meta"><span class="loc">${icon('location')}${esc(j.locationName)}</span><span class="salary">${esc(formatSalary(j.salaryMin, j.salaryMax, j.isNegotiable))}</span></div>
    ${open ? `<div class="chips"><span class="chip tone">${esc(enumLabel('jobType', j.jobType))}</span><span class="chip tone strong">${esc(enumLabel('jobLevel', j.jobLevel))}</span>${skills.slice(0, 2).map((s) => `<span class="chip outline">${esc(s)}</span>`).join('')}${skills.length > 2 ? `<span class="chip outline">+${skills.length - 2}</span>` : ''}</div>` : ''}
    <div class="job-foot saved-foot"><span>${esc(t('ui.savedAgo'))} ${esc(timeAgo(j.savedAt))}</span>
    ${open ? `<a class="btn primary small" href="${esc(href('job-detail.html', { id: j.id }))}">${t('common.apply')}</a>` : `<span class="badge">${esc(t('ui.noLongerAccepting'))}</span>`}</div>
  </article>`;
};
async function savedJobs(pageContext) {
  const rows = await savedJob.listMine();
  pageContext.paint(`<div class="stack"><div class="titlebar"><h1>${t('nav.saved')}</h1>
    <p class="muted">${t('candidate.savedJobs.revisitJobsYouAreInterestedIn')}</p></div>
    ${rows.length ? `<div class="grid-2">${rows.map(card).join('')}</div>` : empty(t('candidate.savedJobs.noSavedJobsYet'), t('candidate.savedJobs.bookmarkAListingToAddItHere'), link(t('nav.jobs'), 'jobs.html', 'primary'))}</div>`);
}
void start(savedJobs);
