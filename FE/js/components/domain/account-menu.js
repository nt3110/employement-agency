import { $, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { dashboards } from '../../core/guard.js';
import { setSession } from '../../core/session.js';
import { auth } from '../../services/index.js';
import { btn, link, modal } from '../ui/index.js';
export function account(pageContext, user) {
  const dialog = modal(
    user.fullName,
    `<div class="stack">
      <p class="muted">
      ${esc(user.email)} · ${esc(enumLabel('userRole', user.role))}</p>
      <div class="row">
      ${link(t('nav.dashboard'), dashboards[user.role])}${user.role === 'candidate' ? link(t('nav.profile'), 'candidate/profile.html') : ''}${btn(t('nav.logout'), 'primary', 'data-logout')}</div>
      </div>`,
  );
  $('[data-logout]', dialog).onclick = pageContext.action(async () => {
    await auth.logout();
    setSession(null);
    location.assign(href('index.html'));
  });
}
