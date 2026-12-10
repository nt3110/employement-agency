import { esc, href } from '../../core/dom.js';
import { t, enumLabel } from '../../core/i18n.js';
import { icon } from '../ui/index.js';
export const routes = {
  candidate: [
    ['dashboard', 'dashboard', 'briefcase'],
    ['profile', 'profile', 'user'],
    ['cvs', 'cvs', 'inbox'],
    ['applications', 'applications', 'briefcase'],
    ['saved-jobs', 'saved', 'bookmark'],
  ],
  employer: [
    ['dashboard', 'dashboard', 'briefcase'],
    ['jobs', 'jobManagement', 'briefcase'],
    ['job-new', 'post', 'check'],
    ['applications', 'ats', 'inbox'],
  ],
  admin: [
    ['dashboard', 'dashboard', 'briefcase'],
    ['moderation', 'moderation', 'check'],
    ['users', 'users', 'user'],
  ],
};
export function sidebar(role, page) {
  return `<nav class="side-inner" aria-label="${esc(enumLabel('userRole', role))}">
      <p class="side-label">
      ${esc(enumLabel('userRole', role))}</p>
      ${(routes[role] ?? []).map(([slug, key, iconName]) => `<a class="side-link" ${page === slug ? 'aria-current="page"' : ''} href="${esc(href(role + '/' + slug + '.html'))}">${icon(iconName)}${esc(t('nav.' + key))}</a>`).join('')}</nav>`;
}
