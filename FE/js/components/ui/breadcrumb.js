import { esc, href } from '../../core/dom.js';
export function breadcrumb(links) {
  return (
    '<nav aria-label="Breadcrumb">' +
    links
      .map(([label, path]) =>
        path
          ? '<a href="' + esc(href(path)) + '">' + esc(label) + '</a>'
          : '<span aria-current="page">' + esc(label) + '</span>',
      )
      .join(' / ') +
    '</nav>'
  );
}
