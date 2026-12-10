import { start } from '../../app.js';
import { $, $$, esc, href } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { JobType, JobLevel } from '../../core/enums.js';
import { catalog, job } from '../../services/index.js';
import {
  icon,
  select,
  entityOpts,
  empty,
  link,
  pager,
} from '../../components/ui/index.js';
import { jobCards } from '../../components/domain/job-card.js';
const all = () => t('common.all');
const picked = (value) => String(value ?? '').split(',').filter(Boolean);
const group = (name, label, options, selected) => `<fieldset class="filter-group">
  <legend>${esc(label)}</legend>
  ${options.map(([v, l]) => `<label class="check-line"><input type="checkbox" name="${name}" value="${esc(v)}" ${selected.includes(v) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}
</fieldset>`;
async function jobs(pageContext) {
  const query = pageContext.query;
  const size = Number(query.size) || 10;
  const [industries, locations, result] = await Promise.all([
    catalog.listIndustries(),
    catalog.listLocations(),
    job.search({ ...query, size }),
  ]);
  const million = query.salaryMin ? Number(query.salaryMin) / 1e6 : '';
  pageContext.paint(`<div class="search-layout">
      <aside class="card filter-card">
      <form id="filters" class="stack-sm">
      <h2 class="filter-title">${icon('sliders')}${t('public.jobs.searchFilters')}</h2>
      <label class="field"><span>${t('public.jobs.keyword')}</span><input name="keyword" value="${esc(query.keyword ?? '')}" placeholder="${esc(t('ui.titleSkill'))}"></label>
      ${select('locationId', t('form.location'), entityOpts(locations), { value: query.locationId, first: all() })}
      ${select('industryId', t('public.jobs.industry'), entityOpts(industries), { value: query.industryId, first: all() })}
      ${group('jobType', t('job.jobType'), enumOptions('jobType', JobType), picked(query.jobType))}
      ${group('jobLevel', t('public.jobs.level'), enumOptions('jobLevel', JobLevel), picked(query.jobLevel))}
      <label class="field"><span>${t('ui.minSalary')}</span><span class="suffix-input"><input name="salaryMin" type="number" min="0" step="1" value="${esc(million)}"><em>${t('format.mVnd')}</em></span></label>
      <div class="filter-actions"><button type="submit" class="btn primary">${t('public.jobs.applyFilters')}</button>
      <a class="btn secondary" href="${esc(href('jobs.html'))}">${t('ui.clearFilters')}</a></div>
      </form>
      </aside>
      <section class="stack">
      <div class="card results-head"><strong>${result.total.toLocaleString()} ${t('ui.matchingJobs')}</strong>
      <form id="sort">${select('sort', '', [
        ['newest', t('public.jobs.newest')],
        ['salary', t('public.jobs.highestSalary')],
        ['views', t('public.jobs.mostViewed')],
      ], { value: query.sort ?? 'newest', cls: 'inline' })}</form></div>
      ${result.items.length ? jobCards(result.items) : empty(t('public.jobs.noJobsFound'), t('public.jobs.tryChangingYourKeywordOrFilters'), link(t('public.jobs.clearFilters'), 'jobs.html'))}
      ${pager(result, 'jobs.html', query)}</section>
      </div>`);
  $('#filters', pageContext.main).onsubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = (name) => $$(`[name=${name}]:checked`, form).map((x) => x.value).join(',');
    const min = Number(form.elements.salaryMin.value);
    location.assign(
      href('jobs.html', {
        keyword: form.elements.keyword.value.trim(),
        locationId: form.elements.locationId.value,
        industryId: form.elements.industryId.value,
        jobType: values('jobType'),
        jobLevel: values('jobLevel'),
        salaryMin: min > 0 ? Math.round(min * 1e6) : '',
        sort: query.sort,
        size: query.size,
      }),
    );
  };
  $('#sort select', pageContext.main).onchange = (event) =>
    location.assign(href('jobs.html', { ...query, sort: event.target.value, page: null }));
  const perPage = $('[data-per-page]', pageContext.main);
  if (perPage)
    perPage.onchange = (event) =>
      location.assign(href('jobs.html', { ...query, size: event.target.value, page: null }));
}
void start(jobs);
