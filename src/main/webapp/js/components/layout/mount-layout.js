import { $ } from '../../core/dom.js';
import { applyI18n } from '../../core/i18n.js';
import { store } from '../../core/store.js';
import { notification } from '../../services/index.js';
import { footer } from './footer.js';
import { header } from './header.js';
import { sidebar } from './sidebar.js';

/** Shared shell, used on first paint and when the visitor switches language. */
export function createLayout({ user, role, page }) {
  let unreadRequest = 0;

  async function refreshUnread() {
    if (!user) return;
    const requestId = ++unreadRequest;
    try {
      const { count } = await notification.unreadCount();
      if (requestId !== unreadRequest) return;

      store.set('unreadCount', count);
      const indicator = $('#notification-count');
      if (indicator) {
        indicator.hidden = !count;
        indicator.textContent = count > 99 ? '99+' : String(count);
      }
    } catch {
      // Notifications are optional; failure should not stop the page.
    }
  }

  function mount() {
    $('#app-header').innerHTML = header(user);
    if (role) {
      const panel = $('#app-sidebar');
      panel.classList.add('sidebar');
      panel.innerHTML = sidebar(role, page, user);
    }
    $('#app-footer').innerHTML = footer();
    applyI18n();
    void refreshUnread();
  }

  return { mount, refreshUnread };
}
