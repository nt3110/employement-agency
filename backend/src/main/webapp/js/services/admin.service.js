import { request } from '../data/data-source.js';
export const stats = () => request('GET', '/admin/stats');
export const pendingJobs = () => request('GET', '/admin/jobs');
export const pendingCompanies = () => request('GET', '/admin/companies');
export const listUsers = (query) =>
  request('GET', '/admin/users', {
    query,
  });
export const approveJob = (id) =>
  request('POST', '/admin/jobs/' + Number(id) + '/approve');
export const rejectJob = (id, reason) =>
  request('POST', '/admin/jobs/' + Number(id) + '/reject', {
    body: {
      reason,
    },
  });
export const verifyCompany = (id) =>
  request('POST', '/admin/companies/' + Number(id) + '/verify');
export const rejectCompany = (id, reason) =>
  request('POST', '/admin/companies/' + Number(id) + '/reject', {
    body: {
      reason,
    },
  });
export const lockUser = (id) =>
  request('POST', '/admin/users/' + Number(id) + '/lock');
export const unlockUser = (id) =>
  request('POST', '/admin/users/' + Number(id) + '/unlock');
