import { $, href } from '../../core/dom.js';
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
    host.innerHTML = `<form class="stack">
      ${select(
        'cvId',
        t('component.applyModal.chooseACv'),
        list.map((cvEntry) => [
          cvEntry.id,
          cvEntry.title + (cvEntry.isDefault ? ' ★' : ''),
        ]),
        {
          value: list.find((cvEntry) => cvEntry.isDefault)?.id ?? list[0].id,
          attr: 'required',
        },
      )}${area('coverLetter', t('application.coverLetter'), {
        attr: 'required minlength="20" maxlength="5000"',
      })}${formAlert()}
      <div class="form-actions">
      ${btn(t('common.cancel'), 'secondary', 'data-close')}${submit(t('component.applyModal.sendApplication'))}</div>
      </form>`;
    bindForm($('form', dialog), async (data) => {
      await application.apply({
        ...data,
        jobId: jobEntry.id,
        cvId: Number(data.cvId),
      });
      host.innerHTML = empty(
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
