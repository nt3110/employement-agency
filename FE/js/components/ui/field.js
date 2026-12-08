import { esc } from '../../core/dom.js';
export const input = (
  name,
  label,
  { type = 'text', value = '', attr = '', hint = '', cls = '' } = {},
) =>
  `<label class="field ${cls}"><span>${esc(label)}</span><input name="${name}" type="${type}" value="${esc(value)}" ${attr}>${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
export const area = (name, label, { value = '', attr = '', cls = '' } = {}) =>
  `<label class="field ${cls}"><span>${esc(label)}</span><textarea name="${name}" ${attr}>${esc(value)}</textarea></label>`;
export const select = (
  name,
  label,
  options,
  { value = '', first, attr = '', cls = '' } = {},
) => `<label class="field ${cls}"><span>${esc(label)}</span><select name="${name}" ${attr}>${first !== undefined ? `<option value="">${esc(first)}</option>` : ''}${options
  .map((option) => {
    const [optionValue, optionLabel] = Array.isArray(option)
      ? option
      : [option, String(option)];
    return `<option value="${esc(optionValue)}" ${String(optionValue) === String(value) ? 'selected' : ''}>${esc(optionLabel)}</option>`;
  })
  .join('')}</select>
      </label>`;
export const check = (name, label, checked = false, attr = '') =>
  `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${attr}>${esc(label)}</label>`;
export const entityOpts = (rows) => rows.map((entry) => [entry.id, entry.name]);
