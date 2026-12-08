import { DATA_SOURCE } from '../config.js';
import { request as mock } from './mock/mock-adapter.js';
import { request as http } from './http-adapter.js';
export const request = DATA_SOURCE === 'http' ? http : mock;
