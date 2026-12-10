import { href, safeNext } from './dom.js';
export const dashboards = {
  candidate: 'candidate/dashboard.html',
  employer: 'employer/dashboard.html',
  admin: 'admin/dashboard.html',
};
export function requireRole(role, user) {
  if (!role) return true;
  if (!user) {
    location.replace(
      href('login.html', {
        next: location.href,
      }),
    );
    return false;
  }
  if (role !== user.role) {
    location.replace(href('403.html'));
    return false;
  }
  return true;
}
export function afterLogin(user, next) {
  const dest = safeNext(next);
  if (dest) {
    const role = Object.keys(dashboards).find((r) =>
      dest.includes('/' + r + '/'),
    );
    if (!role || role === user.role) return dest;
  }
  return href(dashboards[user.role] ?? 'index.html');
}
