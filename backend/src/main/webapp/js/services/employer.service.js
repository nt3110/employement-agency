import { request } from '../data/data-source.js';
export const stats = () => request('GET', '/employer/stats');
export const listJobs = () => request('GET', '/employer/jobs');
export const createJob = (body) =>
  request('POST', '/employer/jobs', {
    body,
  });
