import { lang, t } from './i18n.js';
export function formatSalary(minimum, maximum, negotiable) {
  if (negotiable || (minimum == null && maximum == null))
    return t('format.negotiable');
  const millions = (amount) =>
    new Intl.NumberFormat(lang() === 'vi' ? 'vi-VN' : 'en', {
      maximumFractionDigits: 2,
    }).format(amount / 1000000);
  const salaryRange =
    minimum != null && maximum != null
      ? minimum === maximum
        ? millions(minimum)
        : millions(minimum) + ' – ' + millions(maximum)
      : minimum != null
        ? t('format.from') + millions(minimum)
        : t('format.upTo') + millions(maximum);
  return salaryRange + t('format.mVnd');
}
export function formatDate(value, time = false) {
  if (!value) return '—';
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value,
  );
  if (Number.isNaN(+date)) return '—';
  return new Intl.DateTimeFormat(lang() === 'vi' ? 'vi-VN' : 'en', {
    dateStyle: 'medium',
    ...(time
      ? {
          timeStyle: 'short',
        }
      : {}),
  }).format(date);
}
export const formatScore = (amount) =>
  amount == null
    ? '—'
    : Number(amount).toLocaleString(lang() === 'vi' ? 'vi-VN' : 'en', {
        maximumFractionDigits: 2,
      }) + '%';
export const initials = (name) =>
  String(name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((salaryRange) => salaryRange[0])
    .join('')
    .toUpperCase();
