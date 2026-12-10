import { $, esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { btn } from './button.js';
import { modal } from './modal.js';
export function confirm(heading, text, { danger = true } = {}) {
  return new Promise((resolve) => {
    const dialog = modal(
      heading,
      `<p>
      ${esc(text)}</p>
      <div class="form-actions dialog-actions">
      ${btn(t('common.cancel'), 'secondary', 'data-close')}${btn(t('common.confirm'), danger ? 'danger' : 'primary', 'data-confirm')}</div>`,
    );
    $('[data-confirm]', dialog).onclick = () => dialog.close('ok');
    dialog.addEventListener(
      'close',
      () => resolve(dialog.returnValue === 'ok'),
      {
        once: true,
      },
    );
  });
}
