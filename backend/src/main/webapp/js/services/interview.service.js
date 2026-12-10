import { request } from '../data/data-source.js';
export const schedule = (id, body) =>
  request('POST', '/applications/' + Number(id) + '/interviews', {
    body,
  });
