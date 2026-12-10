import { $, esc, href } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import { cv, application } from '../../services/index.js';
import {
  btn,
  submit,
  link,
  area,
  select,
  empty,
  skeleton,
  modal,
  bindForm,
  formAlert,
  toast,
} from '../ui/index.js';
export async function applyDialog(pageContext, jobEntry) {
  if (!pageContext.user) {
    location.assign(
      href('login.html', {
        next: location.href,
      }),
    );
    return;
  }
  if (pageContext.user.role !== 'candidate') {
    toast(t('component.applyModal.onlyCandidatesCanApply'), 'error');
    return;
  }
  const dialog = modal(t('common.apply') + ': ' + jobEntry.title, skeleton());
  const host = $('.dialog-content', dialog);
  try {
    const list = await cv.list();
    if (!dialog.isConnected) return;
    if (!list.length) {
      host.innerHTML = empty(
        t('component.applyModal.youDoNotHaveACvYet'),
        t('component.applyModal.createACvBeforeApplying'),
        link(
          t('component.applyModal.createCv'),
          'candidate/cvs.html',
          'primary',
        ),
      );
      return;
    }
    const def = list.find((c) => c.isDefault)?.id ?? list[0].id;
    host.innerHTML = `<form class="stack">
      <p class="muted">${esc(jobEntry.companyName ?? '')}</p>
      <fieldset class="cv-radios"><legend>${esc(t('component.applyModal.chooseACv'))}</legend>
      ${list.map((c) => `<label class="cv-radio"><input type="radio" name="cvId" value="${Number(c.id)}" ${c.id === def ? 'checked' : ''} required><span><strong>${esc(c.title)}</strong>${c.isDefault ? ` <span class="chip tone">${esc(t('ui.default'))}</span>` : ''}<span class="small-text muted">${esc(c.template ?? '')}</span></span></label>`).join('')}
      </fieldset>
      ${area('coverLetter', t('application.coverLetter'), {
        attr: 'required minlength="20" maxlength="5000"',
      })}<div class="small-text muted counter" data-counter>0 / 5000</div>${formAlert()}
      <div class="form-actions">
      ${btn(t('common.cancel'), 'secondary', 'data-close')}${submit(t('component.applyModal.sendApplication'))}</div>
      </form>`;
    const ta = $('textarea', dialog), counter = $('[data-counter]', dialog);
    ta.oninput = () => (counter.textContent = ta.value.length + ' / 5000');
    bindForm($('form', dialog), async (data) => {
      await application.apply({
        ...data,
        jobId: jobEntry.id,
        cvId: Number(data.cvId),
      });
      host.innerHTML = '<div class="success-state"><span class="success-icon">✓</span></div>' + empty(
        t('component.applyModal.applicationSubmitted'),
        t('component.applyModal.trackYourStatusInMyApplications'),
        link(t('nav.applications'), 'candidate/applications.html', 'primary'),
      );
      const applyButton = $('[data-apply]', pageContext.main);
      if (applyButton) {
        applyButton.disabled = true;
        applyButton.textContent = t('application.applied');
      }
    });
  } catch (error) {
    host.innerHTML = empty(
      t('component.applyModal.couldNotLoadCvs'),
      errorText(error),
    );
  }
}
