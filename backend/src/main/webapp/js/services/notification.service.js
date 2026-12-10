import { request } from '../data/data-source.js';
export const list = () => request('GET', '/notifications');
export const unreadCount = () => request('GET', '/notifications/unread-count');
export const markRead = (id) =>
  request('PATCH', '/notifications/' + Number(id));
export const markAllRead = () => request('POST', '/notifications/read-all');
