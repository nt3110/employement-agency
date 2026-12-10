import { start } from '../../app.js';
import { $, esc, href, formValues } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { catalog, job } from '../../services/index.js';
import { icon, entityOpts, empty, link } from '../../components/ui/index.js';
import { jobCards, jobCardCompact } from '../../components/domain/job-card.js';
async function home(pageContext) {
  const [result, locations, industries] = await Promise.all([
    job.search({ size: 6 }),
    catalog.listLocations(),
    catalog.listIndustries(),
  ]);
  pageContext.paint(`<div class="stack-lg">
      <section class="card hero-card">
      <h1>${t('public.home.findTheRightJobForYou')}</h1>
      <p class="muted">${t('public.home.exploreOpportunitiesAtTrustedCompaniesAndFindA')}</p>
      <form id="hero-search" class="search-box">
        <label class="search-field">${icon('search')}<input name="keyword" placeholder="${esc(t('ui.keywordPlaceholder'))}" aria-label="${esc(t('public.home.titleOrSkill'))}"></label>
        <label class="search-field">${icon('location')}<select name="locationId" aria-label="${esc(t('form.location'))}"><option value="">${esc(t('ui.allLocations'))}</option>${entityOpts(locations).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>${icon('chevron')}</label>
        <button type="submit" class="btn primary">${icon('search')}${t('common.search')}</button>
      </form>
      <div class="featured"><span class="muted">${t('ui.featuredIndustries')}</span>
      ${industries.slice(0, 6).map((i, n) => `<a class="chip pill ${n === 0 ? 'tone' : ''}" href="${esc(href('jobs.html', { industryId: i.id }))}">${esc(i.name)}</a>`).join('')}</div>
      </section>
      <section class="stack">
      <div class="spread"><h2>${t('public.home.latestJobs')}</h2>
      <a class="btn secondary" href="${esc(href('jobs.html'))}">${t('ui.viewAllJobs')} ${icon('arrow')}</a></div>
      ${result.items.length ? jobCards(result.items, 'grid-3', jobCardCompact) : empty()}</section>
      </div>`);
  $('#hero-search', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(href('jobs.html', formValues(event.currentTarget)));
  };
}
void start(home);
