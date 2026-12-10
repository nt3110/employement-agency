import { nextId } from '../db.js';
import { makeRow } from '../schema.js';
import { byId, member } from '../relations.js';
import { AppError } from '../../../core/errors.js';

export const now = () => new Date().toISOString();

export function markUpdated(row, actorId, timestamp = now()) {
  row.updated_at = timestamp;
  row.updated_by = actorId;
}

export function creationAudit(actorId, timestamp = now()) {
  return {
    created_at: timestamp,
    created_by: actorId,
    updated_at: timestamp,
    updated_by: actorId,
  };
}

export function today() {
  const date = new Date();
  return new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export const clean = (value) => String(value ?? '').trim();
export const normalize = (value) =>
  clean(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
export const numericOrNull = (value) =>
  value === '' || value == null ? null : Number(value);

export function fail(code, message, details) {
  throw new AppError(code, message, details);
}

export function requireCondition(ok, code, message, details) {
  if (!ok) fail(code, message, details);
}

export function found(value, label = 'Dữ liệu') {
  requireCondition(value, 'NOT_FOUND', label + ' không tồn tại.');
  return value;
}

export function notify(db, userId, title, message, link) {
  if (!userId) return;
  db.notifications.push(
    makeRow('notifications', {
      id: nextId(db.notifications),
      user_id: userId,
      title: title.slice(0, 180),
      message: message.slice(0, 500),
      link_url: link,
      is_read: false,
      created_at: now(),
    }),
  );
}

export function audit(db, actor, action, entityType, entityId, detail) {
  const content = detail ? JSON.stringify(detail) : null;
  db.audit_logs.push(
    makeRow('audit_logs', {
      id: nextId(db.audit_logs),
      actor_id: actor?.id ?? null,
      action,
      entity_type: entityType,
      entity_id: entityId,
      detail:
        content?.length > 500
          ? String(detail.reason ?? content).slice(0, 500)
          : content,
      // Bản demo chạy cục bộ; không thu thập địa chỉ IP của người dùng.
      ip_address: null,
      created_at: now(),
    }),
  );
}

export function publicUser(db, user) {
  const company = byId(db.companies, member(db, user.id)?.company_id);
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    status: user.status,
    companyId: company?.id,
    companyName: company?.name,
    companyStatus: company?.status,
    createdAt: user.created_at,
  };
}

export function paginate(rows, query) {
  const size = Math.min(50, Math.max(1, Math.floor(Number(query.size) || 8)));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(query.page) || 1)),
  );
  return {
    items: rows.slice((page - 1) * size, page * size),
    total: rows.length,
    page,
    size,
  };
}
