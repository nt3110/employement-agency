import { $, $$, esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { check } from './field.js';
export function skillPicker(skills, ids = []) {
  return `<fieldset class="skill-picker"><legend>${t('common.skills')}</legend>
      <input class="input" data-skill-search type="search" aria-label="${t('component.skillPicker.searchSkills')}" placeholder="${t('component.skillPicker.searchSkills')}">
      <div class="skill-options" data-options hidden>
      ${skills.map((s) => check('skillIds', s.name, ids.includes(s.id), 'value="' + s.id + '"')).join('')}</div>
      <div class="chips picked" data-picked></div></fieldset>`;
}
const names = (form) =>
  $$('[name=skillIds]:checked', form).map((i) => [i.value, i.parentElement.textContent.trim()]);
function renderPicked(form) {
  $('[data-picked]', form).innerHTML = names(form)
    .map(([id, label]) => `<span class="chip tone removable">${esc(label)}<button type="button" data-unpick="${esc(id)}" aria-label="×">×</button></span>`)
    .join('');
}
export function bindSkills(form) {
  const search = $('[data-skill-search]', form);
  if (!search) return;
  const options = $('[data-options]', form);
  const filter = () => {
    const keyword = search.value.trim().toLowerCase();
    $$('.skill-options label', form).forEach(
      (l) => (l.hidden = !l.textContent.trim().toLowerCase().includes(keyword)),
    );
  };
  search.addEventListener('input', filter);
  search.addEventListener('focus', () => (options.hidden = false));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.skill-picker')) options.hidden = true;
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'skillIds') renderPicked(form);
  });
  $('[data-picked]', form).addEventListener('click', (e) => {
    const id = e.target.dataset.unpick;
    if (!id) return;
    const box = $(`[name=skillIds][value="${id}"]`, form);
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    form.dispatchEvent(new Event('input', { bubbles: true }));
  });
  renderPicked(form);
}
export const selectedSkills = (form) =>
  new FormData(form).getAll('skillIds').map(Number);
