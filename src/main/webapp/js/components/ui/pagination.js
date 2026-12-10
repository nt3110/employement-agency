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
/** Footer card: page-size select on the left, numbered pages with arrows on the right. */
export function pager(result, path, query, sizes = [10, 20, 50]) {
  const count = Math.max(1, Math.ceil(result.total / result.size));
  const url = (page, size = result.size) =>
    esc(href(queryUrl(path, { ...query, page, size })));
  const pages = [...new Set([1, result.page - 1, result.page, result.page + 1, count])]
    .filter((n) => n >= 1 && n <= count)
    .sort((a, b) => a - b);
  const arrow = (to, name, off) =>
    `<a class="page-btn ${off ? 'off' : ''}" aria-label="${name}" ${off ? 'aria-disabled="true"' : `href="${url(to)}"`}>${name === 'prev' ? '‹' : '›'}</a>`;
  return `<div class="card pager"><label class="per-page"><select data-per-page aria-label="${esc(t('ui.perPage'))}">${sizes
    .map((s) => `<option value="${s}" ${s === result.size ? 'selected' : ''}>${s} ${esc(t('ui.perPage'))}</option>`)
    .join('')}</select></label>
    <nav class="pager-pages" aria-label="${esc(t('component.pagination.pagination'))}">${arrow(result.page - 1, 'prev', result.page <= 1)}${pages
      .map((n) => `<a class="page-btn ${n === result.page ? 'active' : ''}" ${n === result.page ? 'aria-current="page"' : ''} href="${url(n)}">${n}</a>`)
      .join('')}${arrow(result.page + 1, 'next', result.page >= count)}</nav></div>`;
}
