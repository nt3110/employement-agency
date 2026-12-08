import { start } from '../../app.js';
import { $, href, formValues } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { catalog, job } from '../../services/index.js';
import {
  submit,
  link,
  input,
  select,
  entityOpts,
  empty,
} from '../../components/ui/index.js';
import { jobCards } from '../../components/domain/job-card.js';
async function home(pageContext) {
  const [result, locations, industries] = await Promise.all([
    job.search({
      size: 6,
    }),
    catalog.listLocations(),
    catalog.listIndustries(),
  ]);
  pageContext.main.classList.add('home-main');
  pageContext.main.classList.remove('wrap');
  pageContext.paint(`<section class="hero">
      <div class="hero-inner"><span class="eyebrow">${t('public.home.workThatOpensDoors')}</span>
      <h1>
      ${t('public.home.findTheRightJobForYou')}</h1>
      <p>
      ${t('public.home.exploreOpportunitiesAtTrustedCompaniesAndFindA')}</p>
      <form id="hero-search" class="search-box">
      ${input('keyword', t('public.home.titleOrSkill'), {
        attr: 'placeholder="UI/UX, JavaScript…"',
      })}${select('locationId', t('form.location'), entityOpts(locations), {
        first: t('common.all'),
      })}
      <div class="self-end">
      ${submit(t('common.search'))}</div>
      </form>
      <div class="row hero-categories">
      ${industries
        .slice(0, 4)
        .map((industry) =>
          link(industry.name, 'jobs.html', 'small secondary', {
            industryId: industry.id,
          }),
        )
        .join('')}</div>
      </div>
      </section>
      <div class="wrap stack-lg home-content">
      <div class="spread">
      <h2>
      ${t('public.home.latestJobs')}</h2>
      ${link(t('common.viewAll'), 'jobs.html', 'secondary')}</div>
      ${result.items.length ? jobCards(result.items) : empty()}
      <section class="card spread">
      <div>
      <h2>
      ${t('public.home.readyForYourNextStep')}</h2>
      <p class="muted">
      ${t('public.home.saveJobsAndTrackAllYourApplicationsIn')}</p>
      </div>
      ${pageContext.user ? link(t('nav.dashboard'), pageContext.user.role + '/dashboard.html', 'primary') : link(t('nav.register'), 'register.html', 'primary')}</section>
      </div>`);
  $('#hero-search', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(href('jobs.html', formValues(event.currentTarget)));
  };
}
void start(home);
