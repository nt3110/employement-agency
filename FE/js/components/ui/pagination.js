import { esc, href, queryUrl } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
export function pagination(result, path, query) {
  const count = Math.ceil(result.total / result.size);
  if (count < 2) return '';
  const numbers = [
    ...new Set([
      1,
      ...[result.page - 1, result.page, result.page + 1].filter(
        (n) => n >= 1 && n <= count,
      ),
      count,
    ]),
  ].sort((left, b) => left - b);
  return `<nav class="pagination" aria-label="${esc(t('component.pagination.pagination'))}">${numbers
    .map(
      (n) =>
        `<a class="btn secondary ${n === result.page ? 'active' : ''}" ${n === result.page ? 'aria-current="page"' : ''} href="${esc(
          href(
            queryUrl(path, {
              ...query,
              page: n,
            }),
          ),
        )}">${n}</a>`,
    )
    .join('')}</nav>`;
}
