import { $, esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { initials } from '../../core/format.js';
import { setSession } from '../../core/session.js';
import { auth } from '../../services/index.js';
import { icon, modal } from '../ui/index.js';
import { routes } from '../layout/sidebar.js';
const tone = { candidate: 'success', employer: 'success', admin: 'warning' };
export function account(pageContext, user) {
  const items = (routes[user.role] ?? [])
    .map(
      ([slug, key, iconName]) =>
        `<a class="menu-item" href="${esc(href(user.role + '/' + slug + '.html'))}">${icon(iconName)}${esc(t('nav.' + key))}</a>`,
    )
    .join('');
  const dialog = modal(
    '',
    `<div class="account-menu">
      <div class="account-head"><span class="avatar lg">${esc(initials(user.fullName))}</span>
      <div><strong>${esc(user.fullName)}</strong><small class="muted">${esc(user.email)}</small>
      <span class="badge ${tone[user.role]}">${esc(enumLabel('userRole', user.role))}</span></div></div>
      <nav class="menu-list">${items}</nav>
      <button type="button" class="menu-item logout" data-logout>${icon('logout')}${t('nav.logout')}</button>
      </div>`,
  );
  dialog.classList.add('menu-dialog');
  $('[data-logout]', dialog).onclick = pageContext.action(async () => {
    await auth.logout();
    setSession(null);
    location.assign(href('index.html'));
  });
}
