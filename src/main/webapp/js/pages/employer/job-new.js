import { start } from '../../app.js';
import { $ } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { JobType, JobLevel } from '../../core/enums.js';
import { employer, catalog } from '../../services/index.js';
import {
  submit,
  link,
  title,
  input,
  area,
  select,
  check,
  entityOpts,
  empty,
  formAlert,
  bindForm,
  skillPicker,
  bindSkills,
  selectedSkills,
} from '../../components/ui/index.js';
async function jobNew(pageContext) {
  if (pageContext.user.companyStatus !== 'verified') {
    pageContext.paint(
      title(t('employer.jobNew.postAJob')) +
        empty(
          t('employer.jobNew.yourCompanyIsNotVerified'),
          t('employer.jobNew.onlyVerifiedCompaniesCanPostJobs'),
          link(t('nav.dashboard'), 'employer/dashboard.html', 'primary'),
        ),
    );
    return;
  }
  const [industries, locations, skills] = await Promise.all([
    catalog.listIndustries(),
    catalog.listLocations(),
    catalog.listSkills(),
  ]);
  const day = new Date();
  const today = new Date(day.getTime() - day.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  pageContext.paint(
    title(
      t('employer.jobNew.postAJob'),
      t('employer.jobNew.yourListingWillBeSentToAnAdministrator'),
    ) +
      `<form id="job-form" class="post-layout">
      <section class="card stack">
      <h2>${t('employer.jobNew.jobInformation')}</h2>
      <div class="form-grid">
      ${input('title', t('employer.jobNew.jobTitle'), { attr: 'required maxlength="200"', cls: 'full' })}${select('industryId', t('employer.jobNew.industry'), entityOpts(industries), { first: t('employer.jobNew.chooseIndustry'), attr: 'required' })}${select('locationId', t('form.location'), entityOpts(locations), { first: t('employer.jobNew.chooseLocation'), attr: 'required' })}${select('jobType', t('job.jobType'), enumOptions('jobType', JobType))}${select('jobLevel', t('employer.jobNew.jobLevel'), enumOptions('jobLevel', JobLevel))}${input('headcount', t('employer.jobNew.openings'), { type: 'number', value: 1, attr: 'required min="1" max="10000"' })}${input('deadline', t('job.deadline'), { type: 'date', attr: 'required min="' + today + '"' })}
      <label class="field"><span>${t('ui.minSalary')}</span><span class="suffix-input"><input name="salaryMin" type="number" min="0" step="0.1"><em>${t('format.mVnd')}</em></span></label>
      <label class="field"><span>${t('ui.maxSalary')}</span><span class="suffix-input"><input name="salaryMax" type="number" min="0" step="0.1"><em>${t('format.mVnd')}</em></span></label>
      </div>
      <label class="toggle-row"><span class="toggle-text"><strong>${t('employer.jobNew.negotiableSalary')}</strong></span><span class="switch"><input type="checkbox" name="isNegotiable"><i></i></span></label>
      ${skillPicker(skills)}
      </section>
      <section class="card stack">
      <h2>${t('job.description')}</h2>
      ${area('description', t('job.description'), { attr: 'required maxlength="6000" rows="6"' })}${area('requirements', t('job.requirements'), { attr: 'required maxlength="6000" rows="5"' })}${area('benefits', t('job.benefits'), { attr: 'required maxlength="6000" rows="4"' })}
      ${formAlert()}
      <div class="form-actions">${link(t('common.cancel'), 'employer/jobs.html')}${submit(t('employer.jobNew.submitForApproval'))}</div>
      </section>
      </form>`,
  );
  const form = $('#job-form', pageContext.main);
  bindSkills(form);
  form.elements.isNegotiable.onchange = () => {
    form.elements.salaryMin.disabled = form.elements.salaryMax.disabled =
      form.elements.isNegotiable.checked;
  };
  bindForm(form, async (formData) => {
    await employer.createJob({
      ...formData,
      skillIds: selectedSkills(form),
      salaryMin: formData.salaryMin === '' || formData.salaryMin == null ? undefined : Math.round(Number(formData.salaryMin) * 1e6),
      salaryMax: formData.salaryMax === '' || formData.salaryMax == null ? undefined : Math.round(Number(formData.salaryMax) * 1e6),
      isNegotiable: !!formData.isNegotiable,
    });
    pageContext.paint(
      title(t('employer.jobNew.jobSubmitted')) +
        empty(
          t('employer.jobNew.pendingAdminApproval'),
          t('employer.jobNew.trackItFromJobManagement'),
          link(t('nav.jobManagement'), 'employer/jobs.html', 'primary'),
        ),
    );
  });
}
void start(jobNew);
