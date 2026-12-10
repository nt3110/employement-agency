import { request } from '../data/data-source.js';
export const apply = (body) =>
  request('POST', '/applications', {
    body,
  });
export const listMine = () => request('GET', '/applications/mine');
export const withdraw = (id) =>
  request('POST', '/applications/' + Number(id) + '/withdraw');
export const listForEmployer = (query) =>
  request('GET', '/employer/applications', {
    query,
  });
export const updateStatus = (id, status) =>
  request('PATCH', '/applications/' + Number(id), {
    body: {
      status,
    },
  });
export const rate = (id, hrRating) =>
  request('PATCH', '/applications/' + Number(id), {
    body: {
      hrRating,
    },
  });
