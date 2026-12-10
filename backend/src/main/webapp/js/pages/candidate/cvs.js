import { start } from '../../app.js';
import { aiSummaryDialog } from '../../components/domain/ai-summary-panel.js';
import { $, esc, href } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { CvTemplate } from '../../core/enums.js';
import { catalog, profile, cv } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  title,
  input,
  area,
  select,
  check,
  formAlert,
  bindForm,
  skillPicker,
  bindSkills,
  selectedSkills,
  toast,
  confirm,
} from '../../components/ui/index.js';
import { cvPreview } from '../../components/domain/cv-preview.js';
async function cvs(pageContext) {
  const [rows, skills, profileData] = await Promise.all([
    cv.list(),
    catalog.listSkills(),
    profile.get(),
  ]);
  const currentId = Number(pageContext.query.id);
  const selected =
    rows.find((entry) => entry.id === currentId) ??
    (pageContext.query.new
      ? null
      : (rows.find((entry) => entry.isDefault) ?? rows[0]));
  const blank = {
    title: '',
    summary: '',
    templateCode: 'elegant',
    skillIds: [],
    isDefault: false,
  };
  const draft = selected ?? blank;
  const selectUrl = (entry) =>
    href('candidate/cvs.html', {
      id: entry.id,
    });
  const controls = selected
    ? `<div class="row">${!selected.isDefault ? btn(t('candidate.cvs.setAsDefault'), 'secondary', 'data-default') : ''}${btn(t('candidate.cvs.deleteCv'), 'secondary', 'data-delete')}</div>`
    : '';
  pageContext.paint(
    title(
      t('nav.cvs'),
      t('candidate.cvs.createEditAndPreviewYourCv'),
      link(t('candidate.cvs.createNewCv'), 'candidate/cvs.html', 'primary', {
        new: 1,
      }),
    ) +
      `<div class="stack">
      <nav class="tabs" aria-label="CVs">
      ${rows.map((cvEntry) => `<a class="btn secondary small ${cvEntry.id === selected?.id ? 'active' : ''}" href="${esc(selectUrl(cvEntry))}" ${cvEntry.id === selected?.id ? 'aria-current="page"' : ''}>${esc(cvEntry.title)}${cvEntry.isDefault ? ' ★' : ''}</a>`).join('')}</nav>
      <div class="split">
      <form id="cv" class="card stack">
      <div class="spread">
      <h2>
      ${selected ? t('candidate.cvs.editCv') : t('candidate.cvs.createNewCv')}</h2>
      ${controls}</div>
      ${input('title', t('cv.title'), {
        value: draft.title,
        attr: 'required maxlength="150"',
      })}${select(
        'templateCode',
        t('candidate.cvs.cvTemplate'),
        enumOptions('cvTemplate', CvTemplate),
        {
          value: draft.templateCode,
        },
      )}${area('summary', t('cv.summary'), {
        value: draft.summary,
        attr: 'maxlength="3000"',
      })}
      <div>
      ${btn(t('cv.aiSummarySuggestions'), 'secondary', 'data-ai')}</div>
      ${skillPicker(skills, draft.skillIds)}${check('isDefault', t('candidate.cvs.setAsDefaultCv'), draft.isDefault)}${formAlert()}
      <div>
      ${submit(t('candidate.cvs.saveCv'))}</div>
      </form>
      <aside class="card stack sticky">
      <h2>
      ${t('candidate.cvs.preview')}</h2>
      <div id="preview">
      </div>
      </aside>
      </div>
      </div>`,
  );
  const form = $('#cv', pageContext.main);
  bindSkills(form);
  const formModel = () => ({
    title: form.elements.title.value,
    summary: form.elements.summary.value,
    templateCode: form.elements.templateCode.value,
    skillIds: selectedSkills(form),
  });
  const preview = () => {
    $('#preview', pageContext.main).innerHTML = cvPreview(
      formModel(),
      pageContext.user,
      skills
        .filter((skill) => selectedSkills(form).includes(skill.id))
        .map((skill) => skill.name),
    );
  };
  preview();
  form.addEventListener('input', preview);
  bindForm(form, async (formData) => {
    const data = {
      ...formData,
      skillIds: selectedSkills(form),
      isDefault: !!formData.isDefault,
    };
    const saved = selected
      ? await cv.update(selected.id, data)
      : await cv.create(data);
    if (!selected) {
      history.replaceState(null, '', selectUrl(saved));
      pageContext.query.id = saved.id;
      delete pageContext.query.new;
    }
    toast(t('candidate.cvs.cvSaved'));
    await pageContext.reload();
  });
  if (selected) {
    $('[data-delete]', form).onclick = pageContext.action(async () => {
      if (
        !(await confirm(
          t('candidate.cvs.deleteCv2'),
          t('candidate.cvs.theCvWillBeDeletedIfItIs'),
        ))
      )
        return;
      await cv.remove(selected.id);
      location.assign(href('candidate/cvs.html'));
    });
    const def = $('[data-default]', form);
    if (def)
      def.onclick = pageContext.action(async () => {
        await cv.setDefault(selected.id);
        toast(t('candidate.cvs.defaultCvUpdated'));
        await pageContext.reload();
      });
  }
  $('[data-ai]', form).onclick = () =>
    void aiSummaryDialog(pageContext, {
      form,
      formModel,
      consented: profileData.aiConsent,
      refreshPreview: preview,
    });
}
void start(cvs);
