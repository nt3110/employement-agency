import { esc, href } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
export function authShell(form, register = false, extra = '') {
  return `<section class="auth-card card stack">
      <header class="spread"><h1>${register ? t('ui.createAccount') : t('ui.loginTitle')}</h1>${extra}</header>
      ${form}</section>`;
}
