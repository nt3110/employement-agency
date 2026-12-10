import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { chips } from '../ui/index.js';
export function cvPreview(data, user, skills = []) {
  const option = ['elegant', 'two_column', 'minimal', 'classic'].includes(
    data.templateCode,
  )
    ? data.templateCode
    : 'elegant';
  return `<div class="cv-preview" data-template="${option}">
      <h2>
      ${esc(user?.fullName ?? t('component.cvPreview.candidateName'))}</h2>
      <p class="muted">
      ${esc(data.title || t('cv.title'))} · ${esc(user?.email ?? '')}</p><hr>
      <h3>
      ${t('cv.summary')}</h3>
      <p class="preline">
      ${esc(data.summary || t('component.cvPreview.yourSummaryAppearsHere'))}</p><hr>
      <h3>
      ${t('common.skills')}</h3>
      ${chips(skills)}</div>`;
}
