export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [
  ...root.querySelectorAll(selector),
];
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  );
export const params = () =>
  Object.fromEntries(new URLSearchParams(location.search));
export function queryUrl(path, params) {
  const searchParams = new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  );
  return path + (searchParams.size ? '?' + searchParams : '');
}
export const formValues = (form) => Object.fromEntries(new FormData(form));
export const rootUrl = new URL('../../', import.meta.url);
export const href = (path, searchParams) =>
  new URL(searchParams ? queryUrl(path, searchParams) : path, rootUrl).href;
export function safeNext(next) {
  if (!next) return null;
  try {
    const destination = new URL(next, rootUrl);
    return destination.origin === rootUrl.origin &&
      destination.pathname.startsWith(rootUrl.pathname) &&
      destination.pathname.endsWith('.html') &&
      !/\/(login|register)\.html$/.test(destination.pathname)
      ? destination.href
      : null;
  } catch {
    return null;
  }
}
export function on(root, event, selector, fn) {
  root.addEventListener(event, (event2) => {
    const node = event2.target.closest(selector);
    if (node && root.contains(node)) fn(event2, node);
  });
}
