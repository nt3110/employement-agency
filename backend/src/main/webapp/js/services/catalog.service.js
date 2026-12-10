import { request } from '../data/data-source.js';
export const listIndustries = () =>
  request('GET', '/categories', {
    query: {
      type: 'industry',
    },
  });
export const listLocations = () =>
  request('GET', '/categories', {
    query: {
      type: 'location',
    },
  });
export const listSkills = () => request('GET', '/skills');
