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
  const content = $('.dialog-content', dialog);
  async function draw() {
    const list = await notification.list();
    if (!dialog.isConnected) return;
    content.innerHTML = list.length
      ? `<div class="stack-sm">
      <div>
      ${btn(t('component.notificationPanel.markAllAsRead'), 'secondary', 'data-all')}</div>
      ${list
        .map(
          (notice) => `<div class="list-item">
      <div><strong>${esc(notice.title)}</strong> ${notice.isRead ? '' : '<span class="badge sage">●</span>'}
      <p class="muted">
      ${esc(notice.message)}</p>
      <p class="small-text muted">
      ${esc(formatDate(notice.createdAt, true))}</p>
      </div>
      ${btn(permittedLink(notice.linkUrl) ? t('component.notificationPanel.open') : t('component.notificationPanel.read'), 'secondary', 'data-open="' + Number(notice.id) + '"')}</div>`,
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
