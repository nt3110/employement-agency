import { start } from '../../app.js';
import { aiSummaryDialog } from '../../components/domain/ai-summary-panel.js';
import { $, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { formatDate } from '../../core/format.js';
import { CvTemplate } from '../../core/enums.js';
import { catalog, profile, cv } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  input,
  check,
  icon,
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
  const tpl = (code) => `<label class="tpl"><input type="radio" name="templateCode" value="${code}" ${draft.templateCode === code ? 'checked' : ''}><span class="tpl-card"><i class="tpl-art ${code}"></i><b>${esc(enumLabel('cvTemplate', code))}</b></span></label>`;
  pageContext.paint(`<div class="stack">
      <div class="titlebar"><h1>${t('nav.cvs')}</h1><p class="muted">${t('candidate.cvs.createEditAndPreviewYourCv')}</p></div>
      <div class="cv-layout">
      <aside class="card stack-sm cv-list"><h2>${t('ui.myCvs')}</h2>
      ${link(t('candidate.cvs.createNewCv'), 'candidate/cvs.html', 'primary block', { new: 1 })}
      ${rows.map((c) => `<a class="cv-item ${c.id === selected?.id ? 'active' : ''}" href="${esc(selectUrl(c))}"><span class="cv-item-top"><strong>${esc(c.title)}</strong>${c.isDefault ? `<span class="badge success">${t('ui.default')}</span>` : ''}</span><small class="muted">${esc(enumLabel('cvTemplate', c.templateCode))} ${t('ui.templateSuffix')}</small><small class="mono muted">${t('ui.updated')}: ${esc(formatDate(c.updatedAt))}</small></a>`).join('')}
      </aside>
      <form id="cv" class="card stack">
      <div class="spread"><h2>${selected ? t('candidate.cvs.editCv') : t('candidate.cvs.createNewCv')}</h2>${controls}</div>
      ${input('title', t('ui.cvName'), { value: draft.title, attr: 'required maxlength="150"' })}
      <fieldset class="tpl-group"><legend>${t('candidate.cvs.cvTemplate')}</legend><div class="tpl-row">${CvTemplate.map(tpl).join('')}</div></fieldset>
      <label class="field"><span class="spread">${t('ui.personalSummary')}<button type="button" class="chip tone ai-chip" data-ai>${icon('sparkle')}${t('ui.suggestAi')}</button></span>
      <textarea name="summary" maxlength="3000">${esc(draft.summary)}</textarea></label>
      ${skillPicker(skills, draft.skillIds)}${check('isDefault', t('candidate.cvs.setAsDefaultCv'), draft.isDefault)}${formAlert()}
      <div class="form-actions"><a class="btn secondary" href="${esc(href('candidate/cvs.html'))}">${t('ui.cancel')}</a>${submit(t('candidate.cvs.saveCv'))}</div>
      </form>
      <aside class="card stack-sm sticky"><div class="spread"><span class="muted small-text">${t('ui.livePreview')}</span><span class="badge success" id="preview-name"></span></div>
      <div id="preview"></div></aside>
      </div></div>`);
  const form = $('#cv', pageContext.main);
  bindSkills(form);
  const formModel = () => ({
    title: form.elements.title.value,
    summary: form.elements.summary.value,
    templateCode: form.elements.templateCode.value,
    skillIds: selectedSkills(form),
  });
  const preview = () => {
    $('#preview-name', pageContext.main).textContent = form.elements.title.value;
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
