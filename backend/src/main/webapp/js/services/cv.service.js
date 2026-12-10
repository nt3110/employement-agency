import { request } from '../data/data-source.js';
export const list = () => request('GET', '/cvs');
export const get = (id) => request('GET', '/cvs/' + Number(id));
export const create = (body) =>
  request('POST', '/cvs', {
    body,
  });
export const update = (id, body) =>
  request('PUT', '/cvs/' + Number(id), {
    body,
  });
export const remove = (id) => request('DELETE', '/cvs/' + Number(id));
export const setDefault = (id) =>
  request('POST', '/cvs/' + Number(id) + '/default');
