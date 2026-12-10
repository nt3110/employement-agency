import { start } from '../../app.js';
import { $, href, formValues } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { JobType, JobLevel } from '../../core/enums.js';
import { catalog, job } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  title,
  input,
  select,
  entityOpts,
  empty,
  pagination,
} from '../../components/ui/index.js';
import { jobCards } from '../../components/domain/job-card.js';
const all = () => t('common.all');
async function jobs(pageContext) {
  const query = pageContext.query;
  const [industries, locations, result] = await Promise.all([
    catalog.listIndustries(),
    catalog.listLocations(),
    job.search(query),
  ]);
  pageContext.paint(
    title(
      t('public.jobs.findJobs'),
      t('public.jobs.browseAndFilterOpeningsThatSuitYou'),
    ) +
      `<div class="search-layout">
      <aside class="card sticky">
      ${btn(t('public.jobs.searchFilters'), 'secondary filter-toggle', 'data-filter-toggle aria-expanded="false" aria-controls="filters"')}
      <form id="filters" class="stack-sm">
      <h2>
      ${t('public.jobs.searchFilters')}</h2>
      ${input('keyword', t('public.jobs.keyword'), {
        value: query.keyword,
      })}${select(
        'industryId',
        t('public.jobs.industry'),
        entityOpts(industries),
        {
          value: query.industryId,
          first: all(),
        },
      )}${select('locationId', t('form.location'), entityOpts(locations), {
        value: query.locationId,
        first: all(),
      })}${select(
        'jobType',
        t('job.jobType'),
        enumOptions('jobType', JobType),
        {
          value: query.jobType,
          first: all(),
        },
      )}${select(
        'jobLevel',
        t('public.jobs.level'),
        enumOptions('jobLevel', JobLevel),
        {
          value: query.jobLevel,
          first: all(),
        },
      )}${input('salaryMin', t('public.jobs.minimumSalaryVnd'), {
        type: 'number',
        value: query.salaryMin,
        attr: 'min="0" step="1000000"',
      })}
      <div class="row">
      ${submit(t('public.jobs.applyFilters'))}${link(t('public.jobs.clear'), 'jobs.html', '')}</div>
      </form>
      </aside>
      <section class="stack">
      <div class="spread"><strong>${result.total} ${t('public.jobs.jobsFound')}</strong>
      <form id="sort">
      ${select(
        'sort',
        t('public.jobs.sortBy'),
        [
          ['newest', t('public.jobs.newest')],
          ['salary', t('public.jobs.highestSalary')],
          ['views', t('public.jobs.mostViewed')],
        ],
        {
          value: query.sort ?? 'newest',
        },
      )}</form>
      </div>
      ${result.items.length ? jobCards(result.items, 'stack job-list') : empty(t('public.jobs.noJobsFound'), t('public.jobs.tryChangingYourKeywordOrFilters'), link(t('public.jobs.clearFilters'), 'jobs.html'))}${pagination(result, 'jobs.html', query)}</section>
      </div>`,
  );
  const filterToggle = $('[data-filter-toggle]', pageContext.main);
  filterToggle.onclick = () => {
    const open = filterToggle.parentElement.classList.toggle('filters-open');
    filterToggle.setAttribute('aria-expanded', String(open));
  };
  $('#filters', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    location.assign(
      href('jobs.html', {
        ...formValues(event.currentTarget),
        sort: query.sort,
      }),
    );
  };
  $('#sort select', pageContext.main).onchange = (event) =>
    location.assign(
      href('jobs.html', {
        ...query,
        sort: event.target.value,
        page: null,
      }),
    );
}
void start(jobs);
