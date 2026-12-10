import { $ } from '../../core/dom.js';
import { t, enumOptions } from '../../core/i18n.js';
import { InterviewMode } from '../../core/enums.js';
import { interview } from '../../services/index.js';
import {
  btn,
  submit,
  input,
  area,
  select,
  formAlert,
  bindForm,
  toast,
  modal,
} from '../ui/index.js';
export function interviewDialog(pageContext, a) {
  const dialog = modal(
    t('interview.scheduleTitle') + ' · ' + a.candidateName,
    `<form class="stack">
      ${input('scheduledAt', t('component.interviewModal.dateAndTime'), {
        type: 'datetime-local',
        attr: 'required',
      })}<div class="field"><span class="label">${t('component.interviewModal.interviewMode')}</span><div class="seg">${enumOptions('interviewMode', InterviewMode).map(([v, l], i) => `<label><input type="radio" name="mode" value="${v}" ${i === 0 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>${input(
        'locationOrLink',
        t('component.interviewModal.linkOrAddress'),
        {
          attr: 'required maxlength="500"',
        },
      )}${area('note', t('component.interviewModal.notes'), {
        attr: 'maxlength="500"',
      })}${formAlert()}
      <div class="form-actions">
      ${btn(t('common.cancel'), 'secondary', 'data-close')}${submit(t('interview.schedule'))}</div>
      </form>`,
  );
  const form = $('form', dialog);
  const update = () => {
    const field = form.elements.locationOrLink;
    const online = form.querySelector('[name=mode]:checked').value === 'online';
    field.type = online ? 'url' : 'text';
    field.placeholder = online
      ? 'https://…'
      : t('component.interviewModal.interviewAddress');
  };
  form.querySelectorAll('[name=mode]').forEach((r) => (r.onchange = update));
  update();
  bindForm(form, async (b) => {
    await interview.schedule(a.id, b);
    dialog.close();
    toast(t('component.interviewModal.interviewScheduled'));
    await pageContext.reload();
  });
}
