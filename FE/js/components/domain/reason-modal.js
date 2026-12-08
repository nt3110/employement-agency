import { $, esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { admin } from '../../services/index.js';
import {
  btn,
  submit,
  area,
  formAlert,
  bindForm,
  toast,
  modal,
} from '../ui/index.js';
export function reason(pageContext, isJob, row) {
  const dialog = modal(
    t('component.reasonModal.rejectionReason'),
    `<form class="stack">
      <p class="muted">
      ${esc(isJob ? row.title : row.name)}</p>
      ${area('reason', t('component.reasonModal.enterReason'), {
        attr: 'required maxlength="500"',
      })}${formAlert()}
      <div class="form-actions">
      ${btn(t('common.cancel'), 'secondary', 'data-close')}${submit(t('component.reasonModal.confirmRejection'))}</div>
      </form>`,
  );
  bindForm($('form', dialog), async (b) => {
    if (isJob) await admin.rejectJob(row.id, b.reason);
    else await admin.rejectCompany(row.id, b.reason);
    dialog.close();
    toast(t('component.reasonModal.rejected'));
    await pageContext.reload();
  });
}
