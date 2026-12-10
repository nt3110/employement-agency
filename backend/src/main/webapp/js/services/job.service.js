import { request } from '../data/data-source.js';
export const search = (query) =>
  request('GET', '/jobs', {
    query,
  });
export const getDetail = (id) => request('GET', '/jobs/' + Number(id));
export const getSimilar = (id) =>
  request('GET', '/jobs/' + Number(id) + '/similar');
