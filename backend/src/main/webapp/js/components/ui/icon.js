const paths = {
  leaf: '<path d="M20 4c-6 0-12 2-14 7a5 5 0 0 0 7 7c5-2 7-8 7-14Z"/><path d="M4 20 14 10"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18"/>',
  inbox: '<path d="M4 5h16l2 10v5H2v-5zM2 15h6l2 2h4l2-2h6"/>',
  location:
    '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
};
export const icon = (name) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${paths[name] ?? paths.briefcase}</svg>`;
