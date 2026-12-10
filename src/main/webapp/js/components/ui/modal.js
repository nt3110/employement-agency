import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { icon } from './icon.js';
export function modal(heading, body) {
  const dialog = document.createElement('dialog');
  const previous = document.activeElement;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = `<div class="dialog-head spread">
      <h2 id="dialog-title">
      ${esc(heading)}</h2><button type="button" class="btn icon" data-close aria-label="${esc(t('common.close'))}">${icon('x')}</button>
      </div>
      <div class="dialog-content">
      ${body}</div>`;
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove();
      if (previous?.isConnected) previous.focus();
    },
    {
      once: true,
    },
  );
  return dialog;
}
