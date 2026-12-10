import { byId, dto } from '../relations.js';
import { found } from './helpers.js';

function ownedNotifications({ db, requireRole }) {
  const user = requireRole('candidate', 'employer', 'admin');
  return db.notifications.filter((entry) => entry.user_id === user.id);
}

function list(context) {
  return dto(
    ownedNotifications(context).sort((first, second) =>
      second.created_at.localeCompare(first.created_at),
    ),
  );
}

function unreadCount(context) {
  return {
    count: ownedNotifications(context).filter((entry) => !entry.is_read).length,
  };
}

function markRead(context, { id }) {
  const notification = found(
    byId(ownedNotifications(context), id),
    'Thông báo',
  );
  notification.is_read = true;
  return context.commit({ ok: true });
}

function markAllRead(context) {
  for (const notification of ownedNotifications(context))
    notification.is_read = true;
  return context.commit({ ok: true });
}

export const notificationRoutes = {
  'GET /notifications': list,
  'GET /notifications/unread-count': unreadCount,
  'PATCH /notifications/:id': markRead,
  'POST /notifications/read-all': markAllRead,
};
