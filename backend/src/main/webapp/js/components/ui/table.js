import { esc } from '../../core/dom.js';
export const table = (heads, rows) => `<div class="table-wrap">
      <table>
      <thead>
      <tr>
      ${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr>
      </thead>
      <tbody>
      ${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      </div>`;
