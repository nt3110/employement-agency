import vi from '../i18n/vi.js';
import en from '../i18n/en.js';
import extra from '../i18n/extra.js';
const LANGUAGE_KEY = 'verda_lang';
const merge = (base, add) => {
  for (const [k, v] of Object.entries(add))
    base[k] = v && typeof v === 'object' ? merge(base[k] ?? {}, v) : v;
  return base;
};
const dictionaries = {
  vi: merge({ ...vi }, extra.vi),
  en: merge({ ...en }, extra.en),
};
export function lang() {
  return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'vi';
}
function lookup(key, locale = lang()) {
  return String(key)
    .split('.')
    .reduce((entry, segment) => entry?.[segment], dictionaries[locale]);
}
export function t(key, replacements = {}) {
  const value = lookup(key) ?? lookup(key, 'vi') ?? key;
  return String(value).replace(/\{(\w+)\}/g, (_, name) =>
    String(replacements[name] ?? ''),
  );
}
export function enumLabel(group, value) {
  if (value == null) return '—';
  const key = 'enum.' + group + '.' + value;
  return lookup(key) ?? lookup(key, 'vi') ?? String(value);
}
export function enumOptions(group, values) {
  return values.map((value) => [value, enumLabel(group, value)]);
}
export function setLang(locale) {
  localStorage.setItem(LANGUAGE_KEY, locale === 'en' ? 'en' : 'vi');
  applyI18n();
}
export function applyI18n(root = document) {
  document.documentElement.lang = lang();
  const attributes = [
    ['data-i18n', null],
    ['data-i18n-placeholder', 'placeholder'],
    ['data-i18n-aria', 'aria-label'],
  ];
  for (const [source, target] of attributes) {
    for (const element of root.querySelectorAll('[' + source + ']')) {
      const translation = t(element.getAttribute(source));
      if (target) element.setAttribute(target, translation);
      else element.textContent = translation;
    }
  }
}
export function errorText(error) {
  if (!error?.code) return t('error.UNKNOWN');
  const key = error.i18nKey ?? 'error.' + error.code;
  const translation = lookup(key);
  // An explicit localization key takes priority. Keep actionable server messages
  // as a fallback for unknown codes and detailed Vietnamese validation errors.
  if (error.i18nKey && translation) return t(key, error.params);
  if (lang() === 'vi' && error.message) return error.message;
  return translation ?? error.message ?? t('error.UNKNOWN');
}
