import { request } from '../data/data-source.js';
export const listMine = () => request('GET', '/saved-jobs');
export const toggle = (id, saved) =>
  request(saved ? 'DELETE' : 'POST', '/saved-jobs/' + Number(id));
