import { $ } from '../../core/dom.js';
export function toast(message, kind = 'success') {
  const host = $('#toast-region');
  if (!host) return;
  const item = document.createElement('div');
  item.className = 'toast ' + kind;
  item.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  item.textContent = message;
  host.append(item);
  setTimeout(() => item.remove(), 3800);
}
