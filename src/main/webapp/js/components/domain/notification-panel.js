import { $, $$, esc, rootUrl } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import { notification } from '../../services/index.js';
import { btn, empty, modal, skeleton } from '../ui/index.js';
import { formatDate } from '../../core/format.js';
function permittedLink(raw) {
  try {
    const destination = new URL(raw, rootUrl);
    return destination.origin === rootUrl.origin &&
      destination.pathname.startsWith(rootUrl.pathname) &&
      destination.pathname.endsWith('.html')
      ? destination.href
      : null;
  } catch {
    return null;
  }
}
export async function notifications(pageContext, refreshUnread) {
  const dialog = modal(t('nav.notifications'), skeleton());
  dialog.classList.add('panel-dialog');
  const content = $('.dialog-content', dialog);
  async function draw() {
    const list = await notification.list();
    if (!dialog.isConnected) return;
    const unread = list.filter((n) => !n.isRead).length;
    content.innerHTML = list.length
      ? `<div class="notice-head"><span class="muted">${unread} ${esc(t('ui.unread'))}</span>${unread ? btn(t('component.notificationPanel.markAllAsRead'), 'link small', 'data-all') : ''}</div>
      <div class="notice-list">${list
        .map(
          (notice) => `<button type="button" class="notice${notice.isRead ? '' : ' unread'}" data-open="${Number(notice.id)}">
      <span class="notice-dot" aria-hidden="true"></span>
      <span class="notice-body"><strong>${esc(notice.title)}</strong>
      <span class="muted">${esc(notice.message)}</span>
      <span class="small-text muted mono">${esc(formatDate(notice.createdAt, true))}</span></span></button>`,
        )
        .join('')}</div>`
      : empty(t('component.notificationPanel.noNotifications'));
    const all = $('[data-all]', dialog);
    if (all)
      all.onclick = pageContext.action(async () => {
        await notification.markAllRead();
        await refreshUnread();
        await draw();
      });
    $$('[data-open]', dialog).forEach(
      (actionButton) =>
        (actionButton.onclick = pageContext.action(async () => {
          const notice = list.find(
            (x) => x.id === Number(actionButton.dataset.open),
          );
          await notification.markRead(notice.id);
          const dest = permittedLink(notice.linkUrl);
          if (dest) location.assign(dest);
          else {
            await refreshUnread();
            await draw();
          }
        })),
    );
  }
  try {
    await draw();
  } catch (error) {
    content.innerHTML = empty(
      t('component.notificationPanel.couldNotLoad'),
      errorText(error),
    );
  }
}
