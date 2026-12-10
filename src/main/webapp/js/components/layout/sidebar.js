import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { initials } from '../../core/format.js';
import { badge, icon } from '../ui/index.js';
export const routes = {
  candidate: [
    ['dashboard', 'dashboard', 'grid'],
    ['profile', 'profile', 'user'],
    ['cvs', 'cvs', 'file'],
    ['applications', 'applications', 'briefcase'],
    ['saved-jobs', 'saved', 'bookmark'],
  ],
  employer: [
    ['dashboard', 'dashboard', 'grid'],
    ['jobs', 'jobManagement', 'file'],
    ['job-new', 'post', 'plusCircle'],
    ['applications', 'ats', 'users'],
  ],
  admin: [
    ['dashboard', 'dashboard', 'grid'],
    ['moderation', 'moderation', 'shield'],
    ['users', 'users', 'users'],
  ],
};

function profileCard(role, user) {
  if (role === 'employer')
    return `<div class="side-card side-company"><strong>${esc(user?.companyName ?? '')}</strong>
      ${user?.companyStatus ? badge('company', user.companyStatus) : ''}</div>`;
  return `<div class="side-card side-profile"><span class="avatar lg">${esc(initials(user?.fullName))}</span>
    <div><strong>${esc(user?.fullName ?? '')}</strong>
    ${role === 'admin' ? `<span class="badge warning role-badge">${esc(enumLabel('userRole', 'admin'))}</span>` : `<small class="muted">${esc(user?.email ?? '')}</small>`}</div></div>`;
}

export function sidebar(role, page, user) {
  return `<div class="side-inner">${profileCard(role, user)}
    <nav class="side-card side-nav" aria-label="${esc(enumLabel('userRole', role))}">
      ${(routes[role] ?? []).map(([slug, key, iconName]) => `<a class="side-link" ${page === slug ? 'aria-current="page"' : ''} href="${esc(href(role + '/' + slug + '.html'))}">${icon(iconName)}${esc(t('nav.' + key))}</a>`).join('')}</nav></div>`;
}
