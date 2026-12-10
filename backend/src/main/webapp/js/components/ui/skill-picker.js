import { $, $$ } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { check } from './field.js';
export function skillPicker(skills, ids = []) {
  return `<fieldset class="skill-picker"><legend>${t('common.skills')}</legend><input class="input" data-skill-search type="search" aria-label="${t('component.skillPicker.searchSkills')}" placeholder="${t('component.skillPicker.searchSkills')}">
      <div class="skill-options">
      ${skills.map((s) => check('skillIds', s.name, ids.includes(s.id), 'value="' + s.id + '"')).join('')}</div></fieldset>`;
}
export function bindSkills(form) {
  const search = $('[data-skill-search]', form);
  if (!search) return;
  search.addEventListener('input', () => {
    const keyword = search.value.trim().toLowerCase();
    $$('.skill-options label', form).forEach(
      (l) => (l.hidden = !l.textContent.trim().toLowerCase().includes(keyword)),
    );
  });
}
export const selectedSkills = (form) =>
  new FormData(form).getAll('skillIds').map(Number);
