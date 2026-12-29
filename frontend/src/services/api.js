import axios from 'axios';
import { useAuth } from '../store/authStore';
import { installStorefrontRetry } from './storefrontRetry';

const baseURL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1/').replace(/\/?$/, '/');
export const publicApi = axios.create({
  baseURL,
  timeout: 15000,
  headers: { Accept: 'application/json' }
});
const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { Accept: 'application/json' }
});
api.interceptors.request.use(config => {
  const { access } = useAuth.getState();
  if (access)
    config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// Automatically retry temporary storefront connection errors
installStorefrontRetry(publicApi);

let pending = null;
api.interceptors.response.use(r => r, async (error) => {
  const config = error.config;
  if (error.response?.status !== 401 || !config || config._retry || !useAuth.getState().refresh)
    return Promise.reject(error);
  config._retry = true;
  const oldRefresh = useAuth.getState().refresh;
  if (!pending)
    pending = publicApi.post('auth/refresh/', { refresh: oldRefresh }).then(({ data }) => {
      if (useAuth.getState().refresh !== oldRefresh)
        throw new Error('Session changed');
      useAuth.getState().tokens(data.access, data.refresh || oldRefresh);
      return data.access;
    }).catch(err => {
      if (useAuth.getState().refresh === oldRefresh && (err.response?.status === 401 || err.response?.status === 400))
        useAuth.getState().clear();
      throw err;
    }).finally(() => {
      pending = null;
    });
  const access = await pending;
  config.headers.Authorization = `Bearer ${access}`;
  return api(config);
});
export function errorText(e) {
  const d = e.response?.data;
  if (typeof d === 'string')
    return d.startsWith('<') ? `Server error (${e.response.status})` : d;
  if (d && typeof d === 'object') {
    const flatten = (x, k = '') => typeof x === 'object' && x !== null ? Object.entries(x).flatMap(([a, b]) => flatten(b, Array.isArray(x) ? k : (k ? `${k}.${a}` : a))) : [`${k && k !== 'detail' ? k + ': ' : ''}${x}`];
    return flatten(d).join(' • ');
  }
  return e.message === 'Network Error' ? 'Cannot reach Django. Check the server and CORS settings.' : e.message || 'Request failed';
}
export const unpack = d => Array.isArray(d) ? {
  results: d,
  count: d.length,
  next: null,
  previous: null
} : d;
export async function all(path, params = {}) {
  let page = 1,
    rows = [];
  for (; ;) {
    const { data } = await api.get(path, { params: { ...params, page } });
    const d = unpack(data);
    rows.push(...(d.results || []));
    if (!d.next)
      return rows;
    page++;
  }
}
export default api;
