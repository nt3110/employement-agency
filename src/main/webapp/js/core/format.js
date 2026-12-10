import { lang, t } from './i18n.js';
const locale = () => (lang() === 'vi' ? 'vi-VN' : 'en-US');
const full = (amount) => new Intl.NumberFormat(locale()).format(amount);
export function formatSalary(minimum, maximum, negotiable) {
  if (negotiable || (minimum == null && maximum == null))
    return t('format.negotiable');
  const range =
    minimum != null && maximum != null
      ? minimum === maximum
        ? full(minimum)
        : full(minimum) + ' - ' + full(maximum)
      : minimum != null
        ? t('format.from') + full(minimum)
        : t('format.upTo') + full(maximum);
  return range + ' VND';
}
const toDate = (value) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value);
export function formatDate(value, time = false) {
  if (!value) return '—';
  const date = toDate(value);
  if (Number.isNaN(+date)) return '—';
  const dayPart = new Intl.DateTimeFormat(lang() === 'vi' ? 'vi-VN' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  if (!time) return dayPart;
  const clock = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  return clock + ' · ' + dayPart;
}
export function timeAgo(value) {
  if (!value) return '';
  const seconds = Math.round((Date.now() - +toDate(value)) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang() === 'vi' ? 'vi' : 'en', {
    numeric: 'auto',
  });
  for (const [unit, size] of [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]) {
    if (Math.abs(seconds) >= size)
      return rtf.format(-Math.round(seconds / size), unit);
  }
  return rtf.format(0, 'second');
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
